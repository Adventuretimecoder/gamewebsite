// Makoria renderer: WebGL2, instanced parts, soft shadows, procedural materials, sky, water, bloom.
import { REG, build } from './mesh.js';
import { persp, ortho, look, m4, norm, add, mul, sub, cross, dot, len, clamp, mix3, hex } from './math.js';
export const MATS = ['smooth', 'tiles', 'wood', 'planks', 'brick', 'grass', 'stone', 'metal', 'neon', 'glass', 'ice', 'sand', 'marble', 'fabric', 'lava', 'forcefield', 'cobble', 'diamond'];
export const MI = Object.fromEntries(MATS.map((m, i) => [m, i]));
export const SHAPES = ['box', 'ball', 'cyl', 'wedge', 'cone', 'rbox', 'pyramid', 'torus', 'tube', 'capsule', 'dome', 'bowl', 'frustum', 'vase', 'hex', 'octagon', 'star', 'heart', 'gear', 'arch', 'crescent', 'corner', 'bolt', 'cross', 'steps', 'gem', 'egg', 'coil'];
const STR = 20;
const COMMON = `
vec3 tm(vec3 c){c*=.62;return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);}
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}
uniform vec3 uSun,uSunC,uSkyT,uSkyH,uGnd;uniform float uTime,uNight,uCloud;
vec3 sky(vec3 d,float detail){
 float t=pow(clamp(d.y,0.,1.),.55);vec3 c=mix(uSkyH,uSkyT,t);
 if(d.y<0.)c=mix(uSkyH,uGnd,clamp(-d.y*3.,0.,1.));
 float s=max(dot(d,uSun),0.);c+=uSunC*(pow(s,350.)*2.5+pow(s,12.)*.18);
 if(detail>.5&&d.y>.02){vec2 p=d.xz/(d.y+.12)*1.4+uTime*.008;float n=fbm(p*1.6)*.7+fbm(p*4.)*.3;float cl=smoothstep(1.-uCloud*.75,1.05-uCloud*.35,n+.12)*smoothstep(.02,.25,d.y);
  c=mix(c,mix(vec3(.12,.13,.2),mix(uSkyH,vec3(1.),.75),1.-uNight)+uSunC*pow(s,6.)*.3,cl*.85);
  if(uNight>.05){vec2 q=d.xz/(d.y+.4)*70.;float st=step(.985,h1(floor(q)))*smoothstep(.45,.0,length(fract(q)-.5));c+=st*uNight*(1.-cl)*(.6+.4*sin(uTime*3.+h1(floor(q))*60.));}
 }return c;}`;
const VS = `#version 300 es
precision highp float;
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;
layout(location=2)in vec4 i0;layout(location=3)in vec4 i1;layout(location=4)in vec4 i2;layout(location=5)in vec4 iC;layout(location=6)in vec4 iM;
uniform mat4 uVP,uSM;out vec3 vW,vN,vO,vON,vU;out vec4 vS;flat out vec4 vC,vM;out float vD;
void main(){mat3 m=mat3(i0.xyz,i1.xyz,i2.xyz);vec3 s=vec3(length(m[0]),length(m[1]),length(m[2]));vec3 w=m*aP+vec3(i0.w,i1.w,i2.w);
vW=w;vN=normalize(m*(aN/(s*s)));vO=aP*s;vU=aP;vON=normalize(aN/s);vC=iC;vM=iM;vS=uSM*vec4(w+vN*.09,1.);gl_Position=uVP*vec4(w,1.);vD=gl_Position.w;}`;
const FS = `#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 vW,vN,vO,vON,vU;uniform float uSkin;uniform sampler2D uSkT;uniform vec4 uRc[6];in vec4 vS;flat in vec4 vC,vM;in float vD;layout(location=0)out vec4 o;
uniform vec3 uCam,uAmb,uFogC;uniform vec2 uFog;uniform float uShadow,uTer;uniform sampler2DShadow uSh;uniform vec4 uLP[8];uniform vec3 uLC[8];uniform int uLN;uniform vec4 uTC[4];uniform float uDet;
${COMMON}
float shadow(float nl){if(uShadow<.5)return 1.;vec3 p=vS.xyz/vS.w*.5+.5;if(p.x<.01||p.y<.01||p.x>.99||p.y>.99||p.z>1.)return 1.;float b=.0006+.0012*(1.-nl);float s=0.;float e=1./2048.;
for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)s+=texture(uSh,vec3(p.xy+vec2(x,y)*e*1.2,p.z-b));s/=9.;vec2 q=abs(p.xy-.5)*2.;return mix(s,1.,smoothstep(.8,.98,max(q.x,q.y)));}
void main(){vec3 N=normalize(vN),V=normalize(uCam-vW),A=vC.rgb;float al=vC.a,gl=vM.y,sp=.18,sh=24.,re=0.;int M=int(vM.x+.5);
if(uSkin>.5){vec3 q=abs(vON);vec4 r;vec2 t;if(q.z>=q.x&&q.z>=q.y){r=vON.z>0.?uRc[4]:uRc[5];t=vec2(vON.z>0.?vU.x+.5:.5-vU.x,.5-vU.y);}else if(q.x>=q.y){r=vON.x>0.?uRc[0]:uRc[1];t=vec2(vON.x>0.?.5-vU.z:vU.z+.5,.5-vU.y);}else{r=vON.y>0.?uRc[2]:uRc[3];t=vec2(vU.x+.5,vON.y>0.?vU.z+.5:.5-vU.z);}t=clamp(t,.012,.988);vec4 k=texture(uSkT,r.xy+t*r.zw);A=mix(A,k.rgb,k.a);}
A=pow(A,vec3(2.2));
vec3 an=abs(vON);vec2 u=an.y>an.x&&an.y>an.z?vO.xz:(an.x>an.z?vO.zy:vO.xy);
float fd=1.-smoothstep(60.,220.,vD);
if(uTer>.5){float sl=N.y;float n=fbm(vW.xz*.35),n2=vn(vW.xz*.06);vec3 g=mix(uTC[0].rgb,uTC[1].rgb,n2*.6+n*.4);float hh=vW.y+n*2.;g=mix(uTC[2].rgb,g,smoothstep(uTC[2].w-1.,uTC[2].w+1.5,hh));g=mix(uTC[3].rgb,g,smoothstep(.62,.8,sl+n*.08));g=mix(g,vec3(.93,.95,1.),smoothstep(uTC[3].w,uTC[3].w+6.,hh)*smoothstep(.55,.75,sl));A=g*(.82+.3*vn(vW.xz*3.)*fd+.0);sp=.03;}
else if(M==1){vec2 f=fract(u/2.);float l=min(min(f.x,1.-f.x),min(f.y,1.-f.y));A*=mix(1.,.72+.28*smoothstep(.01,.05,l),fd);A*=.96+.08*h1(floor(u/2.));sp=.3;}
else if(M==2){float n=fbm(vec2(u.x*3.+fbm(u*.7)*2.,u.y*.35));A*=.68+.55*n;sp=.1;}
else if(M==3){float r=floor(u.y);float f=fract(u.y);float x=u.x*.18+h1(vec2(r,3.));float e=min(min(f,1.-f),min(fract(x),1.-fract(x))*4.);A*=(.75+.35*h1(vec2(r,floor(x))))*(.82+.35*fbm(vec2(u.x*.5,u.y*5.)))*mix(1.,.5+.5*smoothstep(.0,.06,e),fd);sp=.12;}
else if(M==4){vec2 b=vec2(u.x*.5,u.y);b.x+=mod(floor(b.y),2.)*.5;vec2 f=fract(b);float e=min(min(f.x,1.-f.x)*2.,min(f.y,1.-f.y));float k=smoothstep(.04,.09,e);A=mix(vec3(.45,.43,.4)*.7,A*(.75+.45*h1(floor(b)))*(.85+.3*vn(u*6.)),mix(1.,k,fd));sp=.05;}
else if(M==5){float n=fbm(u*.6);A*=.7+.6*n;A*=1.+(.35*h1(floor(u*9.))-.17)*fd;sp=.02;}
else if(M==6){float n=fbm(u*.8);A*=.65+.6*n;A*=1.-.25*smoothstep(.06,.0,abs(vn(u*.9+4.)-.5))*fd;sp=.08;}
else if(M==7){A*=.85+.18*vn(vec2(u.x*.6,u.y*24.))*fd;sp=1.1;sh=60.;re=.42;}
else if(M==8){gl=max(gl,1.);}
else if(M==9){sp=1.5;sh=160.;re=.35;}
else if(M==10){A*=.8+.35*fbm(u*.5);A+=.12*smoothstep(.04,.0,abs(vn(u*.7)-.5));sp=1.2;sh=90.;re=.25;}
else if(M==11){A*=.86+.2*fbm(u*.5)+.12*h1(floor(u*14.))*fd;sp=.03;}
else if(M==12){float n=fbm(u*.5);float v=smoothstep(.09,.0,abs(sin(u.x*.6+n*7.))*.5);A*=1.-.45*v;A*=.92+.12*n;sp=.8;sh=70.;re=.12;}
else if(M==13){A*=.8+.22*(sin(u.x*28.)*sin(u.y*28.))*fd+.1*vn(u*3.);sp=.02;}
else if(M==14){float n=fbm(u*.45+vec2(uTime*.12,uTime*.07));float k=smoothstep(.35,.7,n);A=mix(vec3(.12,.02,.01),mix(vec3(1.,.18,.01),vec3(1.,.75,.15),smoothstep(.55,.8,n)),k);gl=max(gl,k);}
else if(M==15){float f=pow(1.-abs(dot(N,V)),2.);float w=.5+.5*sin(u.y*4.-uTime*4.);A*=1.2;al=clamp(al*(.18+f*.8+w*.12),0.,1.);gl=max(gl,.7);}
else if(M==16){vec2 p=u*.9,i=floor(p);float d=9.,id=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){vec2 g=i+vec2(x,y);vec2 c=g+.5+.35*(vec2(h1(g),h1(g+9.))-.5)*2.;float e=length(p-c);if(e<d){d=e;id=h1(g+3.);}}A*=mix(.9,(.6+.5*id)*(1.-.7*smoothstep(.42,.62,d)),fd);sp=.1;}
else if(M==17){vec2 f=abs(fract(mat2(.707,-.707,.707,.707)*u*1.2)-.5);float k=smoothstep(.06,.1,min(f.x,f.y));A*=mix(1.,.8+.35*(1.-k),fd);sp=.9;sh=50.;re=.25;}
float nl=max(dot(N,uSun),0.);float s=nl>0.?shadow(nl):0.;vec3 H=normalize(V+uSun);
vec3 hemi=mix(uGnd*.55,mix(uSkyH,uSkyT,.4),N.y*.5+.5);vec3 L=uAmb*(.35+.65*hemi)+uSunC*nl*s;
vec3 S=uSunC*pow(max(dot(N,H),0.),sh)*sp*s*step(0.,nl);
for(int i=0;i<uLN;i++){vec3 d=uLP[i].xyz-vW;float q=length(d);float at=clamp(1.-q/uLP[i].w,0.,1.);at*=at;vec3 ld=d/max(q,.001);L+=uLC[i]*at*(max(dot(N,ld),0.)*1.6+.25);S+=uLC[i]*at*pow(max(dot(N,normalize(ld+V)),0.),sh)*sp;}
vec3 c=A*L;if(re>0.){vec3 R=reflect(-V,N);float f=re+(1.-re)*pow(1.-max(dot(N,V),0.),4.)*.8;c=mix(c,sky(R,0.)*mix(vec3(1.),A,M==7||M==17?.8:.15),f*.75);if(M==9)al=clamp(al+f*.35,0.,1.);}
c+=S;if(gl>0.)c=mix(c,A*(1.25+gl*.5)+.06*gl,clamp(gl,0.,1.));
float rim=pow(1.-max(dot(N,V),0.),3.)*.12*(1.-gl);c+=rim*uSkyH*uAmb;
float fg=smoothstep(uFog.x,uFog.y,vD);vec3 fc=uFogC;c=mix(c,fc,fg);gl*=1.-fg;
c=tm(c);o=vec4(pow(max(c,0.),vec3(1./2.2)),al);
#ifndef TRANS
o.a=clamp(gl*.8,0.,1.);
#endif
}`;
const SVS = `#version 300 es
layout(location=0)in vec3 aP;layout(location=2)in vec4 i0;layout(location=3)in vec4 i1;layout(location=4)in vec4 i2;uniform mat4 uVP;
void main(){gl_Position=uVP*vec4(mat3(i0.xyz,i1.xyz,i2.xyz)*aP+vec3(i0.w,i1.w,i2.w),1.);}`;
const FQ = `#version 300 es
out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,1.,1.);}`;
const SKF = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform vec3 uX,uY,uZ;uniform float uDet;${COMMON}
void main(){vec3 d=normalize(uZ+uX*(v.x*2.-1.)+uY*(v.y*2.-1.));vec3 c=sky(d,uDet);c=tm(c);float s=max(dot(d,uSun),0.);o=vec4(pow(max(c,0.),vec3(1./2.2)),smoothstep(.9975,.9995,s)*.9*step(0.,d.y));}`;
const WVS = `#version 300 es
precision highp float;layout(location=0)in vec3 aP;uniform mat4 uVP;uniform vec4 uW;uniform vec2 uC;uniform float uTime;out vec3 w;out float d;
void main(){w=vec3(aP.x*uW.y+uC.x,uW.x,aP.z*uW.y+uC.y);w.y+=sin(w.x*.12+uTime*1.1)*.12+sin(w.z*.17+uTime*.8)*.12;gl_Position=uVP*vec4(w,1.);d=gl_Position.w;}`;
const WFS = `#version 300 es
precision highp float;in vec3 w;in float d;out vec4 o;uniform vec3 uCam,uFogC,uWC;uniform vec2 uFog;${COMMON}
void main(){vec2 p=w.xz;float t=uTime;float fd=1.-smoothstep(40.,260.,d);vec2 e=vec2(.25,0.);
#define H(q) (vn(q*.35+t*.35)+.5*vn(q*.9-t*.5))
float h=H(p);vec3 N=normalize(vec3((h-H(p+e.xy))*.5*fd,1.,(h-H(p+e.yx))*.5*fd));vec3 V=normalize(uCam-w);float f=.04+.96*pow(1.-max(dot(N,V),0.),5.);
vec3 rf=reflect(-V,N);rf.y=abs(rf.y)+.03;vec3 b=pow(uWC,vec3(2.2))*(.35+.65*max(uSun.y,.12))*(1.-uNight*.7);vec3 c=mix(b,sky(rf,0.),clamp(f,0.,.8));c+=uSunC*pow(max(dot(N,normalize(V+uSun)),0.),220.)*1.6;c+=.05*smoothstep(1.15,1.4,h)*fd;
c=mix(c,uFogC,smoothstep(uFog.x,uFog.y,d));c=tm(c);o=vec4(pow(max(c,0.),vec3(1./2.2)),mix(.78,.97,f));}`;
const TVS = `#version 300 es
layout(location=0)in vec3 aP;uniform mat4 uVP;uniform vec3 uO,uX,uY;out vec2 v;void main(){v=vec2(aP.x+.5,.5-aP.y);gl_Position=uVP*vec4(uO+uX*aP.x+uY*aP.y,1.);}`;
const TFS = `#version 300 es
precision mediump float;in vec2 v;uniform sampler2D uT;uniform vec4 uTint;out vec4 o;void main(){o=texture(uT,v)*uTint;if(o.a<.02)discard;}`;
const PVS = `#version 300 es
layout(location=0)in vec3 aP;layout(location=2)in vec4 iP;layout(location=3)in vec4 iC;uniform mat4 uVP;uniform vec3 uR,uU;out vec2 v;out vec4 c;
void main(){v=aP.xy*2.;c=iC;gl_Position=uVP*vec4(iP.xyz+(uR*aP.x+uU*aP.y)*iP.w,1.);}`;
const PFS = `#version 300 es
precision mediump float;in vec2 v;in vec4 c;out vec4 o;void main(){float d=dot(v,v);if(d>1.)discard;float a=1.-d;o=vec4(c.rgb,c.a*a);}`;
const BLF = `#version 300 es
precision mediump float;in vec2 v;out vec4 o;uniform sampler2D uT;uniform vec2 uD;uniform float uB;void main(){if(uB>.5){vec4 c=texture(uT,v);float l=max(c.r,max(c.g,c.b));o=vec4(c.rgb*max(c.a,smoothstep(.93,1.,l)*.25),1.);return;}
vec3 s=texture(uT,v).rgb*.227;s+=(texture(uT,v+uD*1.385).rgb+texture(uT,v-uD*1.385).rgb)*.316;s+=(texture(uT,v+uD*3.231).rgb+texture(uT,v-uD*3.231).rgb)*.07;o=vec4(s,1.);}`;
const CMF = `#version 300 es
precision mediump float;in vec2 v;out vec4 o;uniform sampler2D uT,uB;uniform float uK;uniform vec3 uTint;uniform float uTA;void main(){vec3 c=texture(uT,v).rgb+texture(uB,v).rgb*uK;vec2 q=v-.5;c*=1.-dot(q,q)*.32;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.08);c=mix(c,uTint,uTA);o=vec4(c,1.);}`;

function geo() {
  const G = {}; const mk = () => ({ v: [], i: [] });
  const quad = (g, a, b, c, d, n) => { const k = g.v.length / 6; const N = n || norm(cross(sub(b, a), sub(c, a))); for (const p of [a, b, c, d]) g.v.push(...p, ...N); g.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const tri = (g, a, b, c) => { const k = g.v.length / 6, N = norm(cross(sub(b, a), sub(c, a))); for (const p of [a, b, c]) g.v.push(...p, ...N); g.i.push(k, k + 1, k + 2); };
  const h = .5; let g = G.box = mk();
  quad(g, [-h, -h, h], [h, -h, h], [h, h, h], [-h, h, h]); quad(g, [h, -h, -h], [-h, -h, -h], [-h, h, -h], [h, h, -h]); quad(g, [h, -h, h], [h, -h, -h], [h, h, -h], [h, h, h]); quad(g, [-h, -h, -h], [-h, -h, h], [-h, h, h], [-h, h, -h]); quad(g, [-h, h, h], [h, h, h], [h, h, -h], [-h, h, -h]); quad(g, [-h, -h, -h], [h, -h, -h], [h, -h, h], [-h, -h, h]);
  g = G.wedge = mk(); quad(g, [-h, -h, -h], [h, -h, -h], [h, -h, h], [-h, -h, h]); quad(g, [h, -h, -h], [-h, -h, -h], [-h, h, -h], [h, h, -h]); quad(g, [-h, -h, h], [h, -h, h], [h, h, -h], [-h, h, -h]); tri(g, [-h, -h, -h], [-h, -h, h], [-h, h, -h]); tri(g, [h, -h, h], [h, -h, -h], [h, h, -h]);
  g = G.pyramid = mk(); quad(g, [-h, -h, -h], [h, -h, -h], [h, -h, h], [-h, -h, h]); const a = [0, h, 0]; tri(g, [-h, -h, h], [h, -h, h], a); tri(g, [h, -h, h], [h, -h, -h], a); tri(g, [h, -h, -h], [-h, -h, -h], a); tri(g, [-h, -h, -h], [-h, -h, h], a);
  g = G.ball = mk(); const U = 28, W = 18; for (let y = 0; y <= W; y++) for (let x = 0; x <= U; x++) { const t = y / W * Math.PI, p = x / U * Math.PI * 2, n = [Math.sin(t) * Math.cos(p), Math.cos(t), Math.sin(t) * Math.sin(p)]; g.v.push(...mul(n, h), ...n); } for (let y = 0; y < W; y++) for (let x = 0; x < U; x++) { const k = y * (U + 1) + x; g.i.push(k, k + 1, k + U + 1, k + 1, k + U + 2, k + U + 1); }
  const round = (top) => { const g = mk(), n = 28; for (let i = 0; i < n; i++) { const A = i / n * Math.PI * 2, B = (i + 1) / n * Math.PI * 2, ca = Math.cos(A), sa = Math.sin(A), cb = Math.cos(B), sb = Math.sin(B); const k = g.v.length / 6, ny = top ? 0 : .447, nr = top ? 1 : .894; const t = top ? h : 0; g.v.push(ca * h, -h, sa * h, ca * nr, ny, sa * nr, cb * h, -h, sb * h, cb * nr, ny, sb * nr, cb * t, h, sb * t, cb * nr, ny, sb * nr, ca * t, h, sa * t, ca * nr, ny, sa * nr); g.i.push(k, k + 2, k + 1, k, k + 3, k + 2); tri(g, [0, -h, 0], [ca * h, -h, sa * h], [cb * h, -h, sb * h]); if (top) tri(g, [0, h, 0], [cb * h, h, sb * h], [ca * h, h, sa * h]); } return g; };
  G.cyl = round(true); G.cone = round(false);
  g = G.rbox = mk(); const S = 5, r = .16; // rounded cube: cube grid pushed onto a rounded shell
  const face = (o, du, dv) => { const k = g.v.length / 6, n = S * 2 + 1; const T = []; for (let i = 0; i <= S; i++) T.push(-h + r * i / S); for (let i = 0; i <= S; i++) T.push(h - r + r * i / S); const m = T.length; for (const a of T) for (const b of T) { const p = add(o, add(mul(du, a), mul(dv, b))); const c = p.map(x => clamp(x, -h + r, h - r)); const N = norm(sub(p, c)); g.v.push(...add(c, mul(N, r)), ...N); } for (let i = 0; i < m - 1; i++) for (let j = 0; j < m - 1; j++) { const q = k + i * m + j; g.i.push(q, q + m, q + m + 1, q, q + m + 1, q + 1); } };
  face([0, 0, h], [1, 0, 0], [0, 1, 0]); face([0, 0, -h], [-1, 0, 0], [0, 1, 0]); face([h, 0, 0], [0, 0, -1], [0, 1, 0]); face([-h, 0, 0], [0, 0, 1], [0, 1, 0]); face([0, h, 0], [1, 0, 0], [0, 0, -1]); face([0, -h, 0], [1, 0, 0], [0, 0, 1]);
  return G;
}
export class Renderer {
  constructor(cv, opt = {}) {
    this.cv = cv; const gl = this.gl = cv.getContext('webgl2', { antialias: !!opt.simple, alpha: !!opt.alpha, preserveDrawingBuffer: !!opt.keep, powerPreference: 'high-performance' });
    if (!gl) throw new Error('This device or browser does not support WebGL2, which the Makoria engine needs.');
    this.simple = !!opt.simple; this.q = opt.quality ?? 2; this.scale = 1; this.fbo = null;
    this.P = {}; const p = (n, v, f, d) => this.P[n] = this.prog(v, f, d); p('main', VS, FS); p('trans', VS, FS, 'TRANS'); p('sh', SVS, `#version 300 es\nprecision mediump float;void main(){}`); p('sky', FQ, SKF); p('water', WVS, WFS); p('tex', TVS, TFS); p('part', PVS, PFS); p('blur', FQ, BLF); p('comp', FQ, CMF);
    this.M = {}; const G = geo(); this.ib = gl.createBuffer(); this.cap = 0; for (const k in G) this.M[k] = this.mesh(new Float32Array(G[k].v), new Uint16Array(G[k].i), true);
    const n = 24, wv = [], wi = []; for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) wv.push(x / n - .5, 0, y / n - .5, 0, 1, 0); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = y * (n + 1) + x; wi.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); } this.wm = this.mesh(new Float32Array(wv), new Uint16Array(wi));
    this.qm = this.mesh(new Float32Array([-.5, -.5, 0, 0, 0, 1, .5, -.5, 0, 0, 0, 1, .5, .5, 0, 0, 0, 1, -.5, .5, 0, 0, 0, 1]), new Uint16Array([0, 1, 2, 0, 2, 3]));
    this.pb = gl.createBuffer(); this.pv = gl.createVertexArray(); gl.bindVertexArray(this.pv); gl.bindBuffer(gl.ARRAY_BUFFER, this.qm.vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.qm.eb); gl.bindBuffer(gl.ARRAY_BUFFER, this.pb); for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(2 + i, 1); }
    this.ev = gl.createVertexArray(); gl.bindVertexArray(null);
    this.sh = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.sh); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 2048); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    this.sf = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.sh, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.tx = new Map(); this.buf = new Float32Array(4096 * STR); this.stats = { parts: 0, calls: 0 };
  }
  prog(v, f, d) { const gl = this.gl; if (d) f = f.replace('#version 300 es', '#version 300 es\n#define ' + d); const s = (t, x) => { const o = gl.createShader(t); gl.shaderSource(o, x); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('shader: ' + gl.getShaderInfoLog(o)); return o; }; const p = gl.createProgram(); gl.attachShader(p, s(gl.VERTEX_SHADER, v)); gl.attachShader(p, s(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('link: ' + gl.getProgramInfoLog(p)); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); } return { p, u }; }
  mesh(v, i, inst) {
    const gl = this.gl, va = gl.createVertexArray(), vb = gl.createBuffer(), eb = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.STATIC_DRAW);
    if (inst) { gl.bindBuffer(gl.ARRAY_BUFFER, this.ib); for (let k = 0; k < 5; k++) { gl.enableVertexAttribArray(2 + k); gl.vertexAttribDivisor(2 + k, 1); } }
    gl.bindVertexArray(null); return { va, vb, eb, n: i.length, t: i instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
  }
  free(m) { const gl = this.gl; gl.deleteVertexArray(m.va); gl.deleteBuffer(m.vb); gl.deleteBuffer(m.eb); }
  size() {
    const gl = this.gl, c = this.cv, w = c.width, h = c.height; if (this.simple || (this.fbo && this.fw === w && this.fh === h && this.fq === this.q)) return; this.fw = w; this.fh = h; this.fq = this.q;
    if (this.fbo) { for (const f of this.fbo.f) gl.deleteFramebuffer(f); for (const t of this.fbo.t) gl.deleteTexture(t); for (const r of this.fbo.r) gl.deleteRenderbuffer(r); }
    const F = this.fbo = { f: [], t: [], r: [] }; const tex = (w, h) => { const t = gl.createTexture(); F.t.push(t); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); for (const a of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, a, gl.LINEAR); for (const a of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, a, gl.CLAMP_TO_EDGE); const f = gl.createFramebuffer(); F.f.push(f); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
    const s = this.q >= 1 ? Math.min(4, gl.getParameter(gl.MAX_SAMPLES)) : 0; F.main = tex(w, h); const rb = (fmt) => { const r = gl.createRenderbuffer(); F.r.push(r); gl.bindRenderbuffer(gl.RENDERBUFFER, r); if (s) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, fmt, w, h); else gl.renderbufferStorage(gl.RENDERBUFFER, fmt, w, h); return r; };
    if (s) { F.ms = gl.createFramebuffer(); F.f.push(F.ms); const c = rb(gl.RGBA8), d = rb(gl.DEPTH_COMPONENT24); gl.bindFramebuffer(gl.FRAMEBUFFER, F.ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); }
    else { const d = rb(gl.DEPTH_COMPONENT24); gl.bindFramebuffer(gl.FRAMEBUFFER, F.main.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); }
    const bw = Math.max(1, w >> 2), bh = Math.max(1, h >> 2); F.a = tex(bw, bh); F.b = tex(bw, bh); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  fit(max = 1.6) { const c = this.cv, d = Math.min(window.devicePixelRatio || 1, max) * this.scale; const w = Math.max(2, Math.round(c.clientWidth * d)), h = Math.max(2, Math.round(c.clientHeight * d)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }
  texture(key, src) { let t = this.tx.get(key); if (t) return t; const gl = this.gl; t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); this.tx.set(key, t); return t; }
  retex(key, src) { const t = this.tx.get(key); if (!t) return this.texture(key, src); const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); }
  untex(key) { const t = this.tx.get(key); if (t) { this.gl.deleteTexture(t); this.tx.delete(key); } }
  // env: sun direction and colours for a time of day
  static env(w) {
    const t = ((w.time ?? 14) % 24 + 24) % 24, a = (t - 6) / 12 * Math.PI; let s = norm([Math.cos(a) * .8, Math.sin(a), .45]); const day = clamp(s[1] * 3.2 + .35, 0, 1), night = 1 - day; if (s[1] < -.02) s = norm([-s[0], -s[1], s[2]]); s[1] = Math.max(s[1], .12); s = norm(s);
    const gold = clamp(1 - Math.abs(Math.sin(a)) * 2.6, 0, 1) * (Math.sin(a) > -.35 ? 1 : 0); const T = mix3(mix3([.008, .012, .045], [.09, .28, .72], day), [.12, .16, .42], gold * .7), H = mix3(mix3([.02, .03, .09], [.52, .72, .95], day), [1, .42, .16], gold * .75);
    const tint = w.sky ? hex(w.sky).map(x => Math.pow(x, 2.2)) : null; const sk = tint ? mix3(T, tint, .8) : T, sh = tint ? mix3(H, tint.map(x => x * .6 + .3 * day), .6) : H;
    return { sun: s, sunC: mix3(mix3([.12, .16, .3], [1.25, 1.15, .98], day), [1.35, .62, .28], gold * .8), top: sk, hor: sh, gnd: mix3([.03, .03, .05], [.3, .29, .25], day), amb: mul([1, 1, 1], lerp1(.3, .85, day) * (w.ambient ?? 1)), night, fogC: w.fogC ? hex(w.fogC).map(x => Math.pow(x, 2.2)) : sh };
  }
  draw(S) {
    // S: {cam:{p,d,up,fov}, world, inst:{shape:[part...]}, terrain, decals, particles, lights, focus, time, tint}
    const gl = this.gl; if (gl.isContextLost()) return; this.size(); const w = this.cv.width, h = this.cv.height, asp = w / h, W = S.world, E = Renderer.env(W); this.stats.parts = 0; this.stats.calls = 0;
    const far = Math.max(300, (W.fog || 600) * 1.15 + 50), V = look(S.cam.p, S.cam.d, S.cam.up || [0, 1, 0]), Pm = persp(S.cam.fov || 1.15, asp, .15, far), VP = m4(Pm, V); this.VP = VP; const cd = norm(S.cam.d), tn = Math.tan((S.cam.fov || 1.15) / 2), cr = [V[0], V[4], V[8]], cu = [V[1], V[5], V[9]];
    // cull and split
    const op = {}, tr = [], shd = {}, sk = []; const R = this.q >= 2 ? 70 : 48, f = S.focus || S.cam.p; const cA = Math.sqrt(1 + tn * tn), cB = Math.sqrt(1 + tn * tn * asp * asp);
    for (const p of S.parts) { const m = p.im; const dx = m[3] - S.cam.p[0], dy = m[7] - S.cam.p[1], dz = m[11] - S.cam.p[2], r = p.rad, z = dx * cd[0] + dy * cd[1] + dz * cd[2]; const sh = p.shape; if (m[15] > .35 && !this.simple) { const ex = Math.abs(m[3] - f[0]), ez = Math.abs(m[11] - f[2]); if (ex < R + r && ez < R + r && !p.noShadow) (shd[sh] ||= []).push(m); } if (z < -r || z - r > far) continue; const x = Math.abs(dx * cr[0] + dy * cr[1] + dz * cr[2]), y = Math.abs(dx * cu[0] + dy * cu[1] + dz * cu[2]); if (x > z * tn * asp + r * cB || y > z * tn + r * cA) continue; if (z > 40 && r / z < .0018) continue; this.stats.parts++; if (m[15] < .995 || m[16] === 9 || m[16] === 15) { tr.push([z, p]); } else if (p.skin) sk.push(p); else (op[sh] ||= []).push(m); }
    // shadow pass
    let SM = VP; const shOn = this.q >= 1 && !this.simple && W.shadows !== false;
    if (shOn) { const px = R * 2 / 2048; const L = look([0, 0, 0], mul(E.sun, -1), [0, 1, 0]); const lp = [L[0] * f[0] + L[4] * f[1] + L[8] * f[2], L[1] * f[0] + L[5] * f[1] + L[9] * f[2], L[2] * f[0] + L[6] * f[1] + L[10] * f[2]]; L[12] = -Math.round(lp[0] / px) * px; L[13] = -Math.round(lp[1] / px) * px; L[14] = -lp[2]; SM = m4(ortho(R, R, -260, 260), L); gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf); gl.viewport(0, 0, 2048, 2048); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); const P = this.P.sh; gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, SM); for (const k in shd) this.inst(k, shd[k]); if (S.terrain) this.ident(S.terrain); gl.disable(gl.POLYGON_OFFSET_FILL); }
    const F = this.fbo; gl.bindFramebuffer(gl.FRAMEBUFFER, this.simple ? null : F.ms || F.main.f); gl.viewport(0, 0, w, h); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.disable(gl.BLEND);
    const fogB = W.fog || 600, com = (u) => { gl.uniform3fv(u.uSun, E.sun); gl.uniform3fv(u.uSunC, E.sunC); gl.uniform3fv(u.uSkyT, E.top); gl.uniform3fv(u.uSkyH, E.hor); gl.uniform3fv(u.uGnd, E.gnd); gl.uniform1f(u.uTime, S.time % 3600); gl.uniform1f(u.uNight, E.night); if (u.uCloud) gl.uniform1f(u.uCloud, W.clouds ?? .45); if (u.uFogC) gl.uniform3fv(u.uFogC, E.fogC); if (u.uFog) gl.uniform2f(u.uFog, fogB * .35, fogB); if (u.uCam) gl.uniform3fv(u.uCam, S.cam.p); if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, VP); };
    const LI = (S.lights || []).map(l => ({ l, d: len(sub(l.p, f)) - l.r })).sort((a, b) => a.d - b.d).slice(0, this.q >= 1 ? 8 : 4); const lp = new Float32Array(32), lc = new Float32Array(24); LI.forEach(({ l }, i) => { lp.set([...l.p, l.r], i * 4); lc.set(l.c.map(x => Math.pow(x, 2.2) * (l.i ?? 1)), i * 3); });
    const setMain = (P) => { gl.useProgram(P.p); com(P.u); gl.uniformMatrix4fv(P.u.uSM, false, SM); gl.uniform3fv(P.u.uAmb, E.amb); gl.uniform1f(P.u.uShadow, shOn ? 1 : 0); gl.uniform1f(P.u.uTer, 0); gl.uniform1i(P.u.uLN, LI.length); if (LI.length) { gl.uniform4fv(P.u.uLP, lp); gl.uniform3fv(P.u.uLC, lc); } gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.sh); gl.uniform1i(P.u.uSh, 0); gl.uniform1i(P.u.uSkT, 2); gl.uniform1f(P.u.uSkin, 0); };
    let P = this.simple ? this.P.trans : this.P.main; setMain(P); for (const k in op) this.inst(k, op[k]); if (sk.length) { gl.uniform1f(P.u.uSkin, 1); gl.activeTexture(gl.TEXTURE2); for (const p of sk) { gl.bindTexture(gl.TEXTURE_2D, this.texture(p.skin.key, p.skin.cv)); gl.uniform4fv(P.u.uRc, p.skin.rc); this.inst(p.shape, [p.im]); } gl.uniform1f(P.u.uSkin, 0); gl.activeTexture(gl.TEXTURE0); }
    if (S.terrain) { gl.uniform1f(P.u.uTer, 1); gl.uniform4fv(P.u.uTC, S.terrain.col); this.ident(S.terrain); gl.uniform1f(P.u.uTer, 0); }
    if (!S.noSky) { P = this.P.sky; gl.useProgram(P.p); com(P.u); gl.uniform1f(P.u.uDet, this.q >= 1 ? 1 : 0); gl.uniform3fv(P.u.uX, mul(cr, tn * asp)); gl.uniform3fv(P.u.uY, mul(cu, tn)); gl.uniform3fv(P.u.uZ, cd); gl.bindVertexArray(this.ev); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.CULL_FACE); }
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, this.simple ? gl.ONE : gl.ZERO, this.simple ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE); if (this.simple) { gl.colorMask(true, true, true, true); }
    if (S.decals && S.decals.length) { P = this.P.tex; gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, VP); gl.uniform1i(P.u.uT, 0); gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(this.qm.va); gl.disable(gl.CULL_FACE); for (const d of S.decals) { gl.depthMask(false); if (d.top) gl.disable(gl.DEPTH_TEST); gl.bindTexture(gl.TEXTURE_2D, d.tex); let X = d.x, Y = d.y; if (d.bb) { X = mul(cr, d.w); Y = mul(cu, d.h); } gl.uniform3fv(P.u.uO, d.o); gl.uniform3fv(P.u.uX, X); gl.uniform3fv(P.u.uY, Y); const b = d.lit ? clamp(.35 + E.amb[0] * .75, 0, 1) : 1; gl.uniform4f(P.u.uTint, b, b, b, d.a ?? 1); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0); if (d.top) gl.enable(gl.DEPTH_TEST); } gl.enable(gl.CULL_FACE); }
    if (W.water != null && !this.simple) { P = this.P.water; gl.useProgram(P.p); com(P.u); gl.uniform4f(P.u.uW, W.water, far * 2.2, 0, 0); gl.uniform2f(P.u.uC, Math.round(S.cam.p[0] / 20) * 20, Math.round(S.cam.p[2] / 20) * 20); gl.uniform3fv(P.u.uWC, hex(W.waterC || '#1b6f9c')); gl.bindVertexArray(this.wm.va); gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.drawElements(gl.TRIANGLES, this.wm.n, this.wm.t, 0); gl.enable(gl.CULL_FACE); }
    if (tr.length) { tr.sort((a, b) => b[0] - a[0]); setMain(this.P.trans); gl.depthMask(false); for (let i = 0; i < tr.length;) { const k = tr[i][1].shape, L = []; while (i < tr.length && tr[i][1].shape === k) L.push(tr[i++][1].im); this.inst(k, L); } }
    if (S.particles && S.particles.n) { P = this.P.part; gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, VP); gl.uniform3fv(P.u.uR, cr); gl.uniform3fv(P.u.uU, cu); gl.bindVertexArray(this.pv); gl.bindBuffer(gl.ARRAY_BUFFER, this.pb); gl.bufferData(gl.ARRAY_BUFFER, S.particles.d.subarray(0, S.particles.n * 8), gl.DYNAMIC_DRAW); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.SRC_ALPHA, gl.ONE); gl.drawElementsInstanced(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0, S.particles.n); gl.enable(gl.CULL_FACE); }
    if (S.overlay && S.overlay.length) { gl.disable(gl.BLEND); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); setMain(this.P.main); gl.uniform1f(this.P.main.u.uShadow, 0); gl.uniform2f(this.P.main.u.uFog, 1e5, 2e5); const g = {}; for (const p of S.overlay) (g[p.shape] ||= []).push(p.im); for (const k in g) this.inst(k, g[k]); }
    gl.disable(gl.BLEND); gl.depthMask(true); gl.bindVertexArray(null); if (this.simple) return;
    if (F.ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, F.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, F.main.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.ev); gl.activeTexture(gl.TEXTURE0); const bl = this.q >= 1;
    if (bl) { P = this.P.blur; gl.useProgram(P.p); gl.uniform1i(P.u.uT, 0); gl.viewport(0, 0, F.a.w, F.a.h); const pass = (src, dst, x, y, b) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform2f(P.u.uD, x, y); gl.uniform1f(P.u.uB, b); gl.drawArrays(gl.TRIANGLES, 0, 3); }; const X = 1 / F.a.w, Y = 1 / F.a.h; pass(F.main, F.a, 0, 0, 1); pass(F.a, F.b, X, 0, 0); pass(F.b, F.a, 0, Y, 0); pass(F.a, F.b, X * 2.2, 0, 0); pass(F.b, F.a, 0, Y * 2.2, 0); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); P = this.P.comp; gl.useProgram(P.p); gl.uniform1i(P.u.uT, 0); gl.uniform1i(P.u.uB, 1); gl.uniform1f(P.u.uK, bl ? (W.bloom ?? 1) : 0); const tc = S.tint || [0, 0, 0, 0]; gl.uniform3f(P.u.uTint, tc[0], tc[1], tc[2]); gl.uniform1f(P.u.uTA, tc[3]); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, F.a.t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, F.main.t); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
  }
  inst(k, L) {
    let m = this.M[k]; if (!m && REG[k]) { const b = build(REG[k]); m = this.M[k] = this.mesh(b.v, b.i, true); } m ||= this.M.box; const gl = this.gl, n = L.length; if (!n) return; if (n * STR > this.buf.length) this.buf = new Float32Array(Math.ceil(n * 1.5) * STR); const b = this.buf; for (let i = 0; i < n; i++) b.set(L[i], i * STR);
    gl.bindVertexArray(m.va); gl.bindBuffer(gl.ARRAY_BUFFER, this.ib); gl.bufferData(gl.ARRAY_BUFFER, b.subarray(0, n * STR), gl.STREAM_DRAW); for (let j = 0; j < 5; j++) gl.vertexAttribPointer(2 + j, 4, gl.FLOAT, false, STR * 4, j * 16); gl.drawElementsInstanced(gl.TRIANGLES, m.n, m.t, 0, n); this.stats.calls++;
  }
  ident(t) { const gl = this.gl; gl.bindVertexArray(t.mesh.va); gl.vertexAttrib4f(2, 1, 0, 0, 0); gl.vertexAttrib4f(3, 0, 1, 0, 0); gl.vertexAttrib4f(4, 0, 0, 1, 0); gl.vertexAttrib4f(5, 1, 1, 1, 1); gl.vertexAttrib4f(6, 0, 0, 0, 0); gl.drawElements(gl.TRIANGLES, t.mesh.n, t.mesh.t, 0); this.stats.calls++; }
}
const lerp1 = (a, b, t) => a + (b - a) * t;
// instance record: 3 rotation-scale columns with position in w, colour+alpha, material params
export function im(p, R, s, c, a, mat, glow, out) { const o = out || new Float32Array(STR); o[0] = R[0] * s[0]; o[1] = R[1] * s[0]; o[2] = R[2] * s[0]; o[3] = p[0]; o[4] = R[3] * s[1]; o[5] = R[4] * s[1]; o[6] = R[5] * s[1]; o[7] = p[1]; o[8] = R[6] * s[2]; o[9] = R[7] * s[2]; o[10] = R[8] * s[2]; o[11] = p[2]; o[12] = c[0]; o[13] = c[1]; o[14] = c[2]; o[15] = a; o[16] = mat; o[17] = glow || 0; return o; }
