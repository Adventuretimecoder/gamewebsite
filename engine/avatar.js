import { eul, mm, mv, add, hex } from './math.js';
import { im, MI } from './gl.js';
import { track } from './motion.js';
import { register } from './mesh.js';
export const FACES = ['smile', 'grin', 'cool', 'wow', 'angry', 'sleepy', 'cat', 'robot', 'wink', 'plain'];
const fc = {};
export function faceCanvas(k) {
  if (fc[k]) return fc[k]; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = '#1c1722'; g.lineWidth = 11;
  const eye = (x, y, r = 15, h = 24) => { g.beginPath(); g.ellipse(x, y, r, h, 0, 0, 7); g.fill(); g.save(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 4, y - 9, 5.5, 0, 7); g.fill(); g.restore(); };
  const arc = (x, y, r, a, b, ry) => { g.beginPath(); g.ellipse(x, y, r, ry || r, 0, a, b); g.stroke(); }; const ln = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  if (k === 'smile') { eye(86, 108); eye(170, 108); arc(128, 138, 42, .35, Math.PI - .35); }
  else if (k === 'grin') { eye(86, 104); eye(170, 104); g.beginPath(); g.moveTo(80, 146); g.quadraticCurveTo(128, 156, 176, 146); g.quadraticCurveTo(168, 204, 128, 204); g.quadraticCurveTo(88, 204, 80, 146); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(92, 153); g.quadraticCurveTo(128, 162, 164, 153); g.lineTo(160, 168); g.quadraticCurveTo(128, 174, 96, 168); g.fill(); }
  else if (k === 'cool') { g.beginPath(); g.roundRect(44, 82, 76, 48, 14); g.roundRect(136, 82, 76, 48, 14); g.fill(); ln(40, 90, 216, 90); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 7; ln(62, 118, 84, 94); ln(154, 118, 176, 94); g.strokeStyle = '#1c1722'; g.lineWidth = 11; ln(106, 176, 146, 176, 162, 166); }
  else if (k === 'wow') { eye(84, 104, 17, 26); eye(172, 104, 17, 26); g.beginPath(); g.ellipse(128, 178, 19, 25, 0, 0, 7); g.fill(); ln(62, 62, 98, 56); ln(158, 56, 194, 62); }
  else if (k === 'angry') { eye(88, 116); eye(168, 116); ln(58, 74, 108, 92); ln(198, 74, 148, 92); arc(128, 200, 36, Math.PI + .5, -.5); }
  else if (k === 'sleepy') { arc(86, 104, 20, .2, Math.PI - .2); arc(170, 104, 20, .2, Math.PI - .2); g.beginPath(); g.ellipse(128, 170, 13, 10, 0, 0, 7); g.fill(); }
  else if (k === 'cat') { eye(82, 104, 15, 22); eye(174, 104, 15, 22); g.fillStyle = '#e0607e'; g.beginPath(); g.moveTo(116, 142); g.lineTo(140, 142); g.lineTo(128, 155); g.fill(); arc(112, 158, 16, 0, Math.PI); arc(144, 158, 16, 0, Math.PI); g.lineWidth = 5; ln(24, 140, 66, 146); ln(24, 168, 66, 160); ln(232, 140, 190, 146); ln(232, 168, 190, 160); }
  else if (k === 'robot') { g.fillStyle = '#29e0ff'; g.shadowColor = '#29e0ff'; g.shadowBlur = 16; g.fillRect(64, 84, 44, 44); g.fillRect(148, 84, 44, 44); for (let i = 0; i < 5; i++) g.fillRect(72 + i * 24, 164, 15, 22); }
  else if (k === 'wink') { eye(86, 108); arc(170, 110, 20, Math.PI + .2, -.2); arc(128, 140, 40, .2, Math.PI - .7); }
  else { eye(90, 110, 11, 15); eye(166, 110, 11, 15); ln(104, 172, 152, 172); }
  return fc[k] = c;
}
export const DEFAULT_AV = { body: { head: '#d9a07a', torso: '#ff7a45', arms: '#d9a07a', legs: '#4a4f7a' }, face: 'smile', items: [{ paint: { arms: '#ff7a45' }, parts: [{ b: 'torso', t: 'box', p: [0, .1, .53], s: [.3, 1.7, .06], c: '#fff1dc' }, { b: 'head', t: 'rbox', p: [0, .55, -.12], s: [1.68, .62, 1.6], c: '#3a2a4d' }, { b: 'head', t: 'rbox', p: [0, .1, -.62], s: [1.66, 1.1, .5], c: '#3a2a4d' }, { b: 'head', t: 'wedge', p: [.35, .98, .1], r: [0, 90, 0], s: [.9, .45, 1], c: '#4a3563' }] }] };
const H = Math.PI;
// Clothing sheet, 512x320. Shirts paint the torso and arms, pants paint the torso (waist) and legs.
export const SHEET = { w: 512, h: 320, r: { tf: [0, 0, 128, 128, 'Front'], tb: [128, 0, 128, 128, 'Back'], tl: [256, 0, 64, 128, 'Left side'], tr: [320, 0, 64, 128, 'Right side'], tt: [384, 0, 128, 64, 'Shoulders'], tu: [384, 64, 128, 64, 'Bottom'], lf: [0, 128, 64, 128, 'Front'], lb: [64, 128, 64, 128, 'Back'], lo: [128, 128, 64, 128, 'Outside'], li: [192, 128, 64, 128, 'Inside'], rf: [256, 128, 64, 128, 'Front'], rb: [320, 128, 64, 128, 'Back'], ro: [384, 128, 64, 128, 'Outside'], ri: [448, 128, 64, 128, 'Inside'], lt: [0, 256, 64, 64, 'Top'], lu: [64, 256, 64, 64, 'End'], rt: [128, 256, 64, 64, 'Top'], ru: [192, 256, 64, 64, 'End'] } };
// face order: +x, -x, +y, -y, +z, -z
export const FACEMAP = { torso: ['tr', 'tl', 'tt', 'tu', 'tf', 'tb'], la: ['li', 'lo', 'lt', 'lu', 'lf', 'lb'], ra: ['ro', 'ri', 'rt', 'ru', 'rf', 'rb'] }; FACEMAP.ll = FACEMAP.la; FACEMAP.rl = FACEMAP.ra;
const RC = {}; for (const k in FACEMAP) RC[k] = new Float32Array(FACEMAP[k].flatMap(f => { const r = SHEET.r[f]; return [r[0] / 512, r[1] / 320, r[2] / 512, r[3] / 320]; }));
const IM = new Map(); export function clothImage(u) { let e = IM.get(u); if (!e) { e = { ok: false }; e.p = new Promise(r => { const i = new Image(); i.onload = () => { e.ok = true; e.i = i; r(); }; i.onerror = () => r(); i.src = u; }); IM.set(u, e); } return e; }
const turl = t => typeof t === 'string' ? (/^[\w.]+\.png$/.test(t) ? 'media/' + t : /^data:image\/png/.test(t) ? t : /^held:[\w.]+$/.test(t) ? '?p=held&f=' + t.slice(5) : '') : '';
export const clothReady = cfg => Promise.all((cfg.items || []).filter(i => i && i.tex && turl(i.tex)).map(i => clothImage(turl(i.tex)).p)); let SK = 1;
export class Avatar {
  constructor(cfg) { this.set(cfg || DEFAULT_AV); this.t = Math.random() * 9; this.w = 0; }
  set(cfg) {
    cfg = { ...DEFAULT_AV, ...cfg }; const b = { ...DEFAULT_AV.body, ...cfg.body }; this.face = cfg.face || 'smile'; this.cloth = {}; for (const it of cfg.items || []) { if (it.meshes) register(it.meshes); if (it.tex) { if (typeof it.tex === 'string') this.cloth[it.kind === 'pants' ? 'p' : 's'] = turl(it.tex); else this.cloth[it.kind === 'pants' ? 'pc' : 'sc'] = it.tex; } } this.skins = null; const paint = { torso: b.torso, arms: b.arms, legs: b.legs }; let pm = 0;
    for (const it of cfg.items || []) { if (it.paint) for (const k of ['torso', 'arms', 'legs']) if (it.paint[k]) paint[k] = it.paint[k]; if (it.face) this.face = it.face; if (it.mat) pm = MI[it.mat] || 0; }
    const P = this.pieces = []; const pc = (bone, shape, lp, r, s, c, m, a, g) => P.push({ bone, shape, lp, R: eul(r || [0, 0, 0]), s, c: hex(c), m: m || 0, a: a ?? 1, g: g || 0, o: { shape, im: new Float32Array(20), rad: Math.hypot(...s) / 2 } });
    pc('head', 'rbox', [0, 0, 0], 0, [1.5, 1.4, 1.4], b.head); pc('torso', 'rbox', [0, 0, 0], 0, [2, 2, 1.05], paint.torso, pm); pc('la', 'rbox', [0, 0, 0], 0, [.92, 2, .95], paint.arms, 0); pc('ra', 'rbox', [0, 0, 0], 0, [.92, 2, .95], paint.arms, 0); pc('la', 'rbox', [0, -.86, 0], 0, [.86, .5, .9], b.arms); pc('ra', 'rbox', [0, -.86, 0], 0, [.86, .5, .9], b.arms); pc('ll', 'rbox', [0, 0, 0], 0, [.98, 2, 1], paint.legs); pc('rl', 'rbox', [0, 0, 0], 0, [.98, 2, 1], paint.legs);
    P[1].cl = 'a'; P[2].cl = P[3].cl = 'a'; P[6].cl = P[7].cl = 'b'; const sc = cfg.scale || 1; this.scale = sc;
    for (const it of cfg.items || []) for (const q of it.parts || []) { const bone = { head: 'head', torso: 'torso', la: 'la', ra: 'ra', ll: 'll', rl: 'rl' }[q.b] || 'head'; pc(bone, q.t === 'mesh' ? q.me : q.t || 'box', q.p || [0, 0, 0], q.r, q.s || [1, 1, 1], q.c || '#ffffff', MI[q.m] || 0, q.a, q.g); }
    this.h = 5.4 * sc;
  }
  // builds the two cloth textures once the pictures have loaded
  dress(R) {
    const c = this.cloth, s = c.sc || (c.s && clothImage(c.s)), p = c.pc || (c.p && clothImage(c.p)); if (!s && !p) return null; if (this.skins) { if (this.live && R) { this.live = false; this.paint(s, p); R.retex(this.skins.a.key, this.skins.a.cv); R.retex(this.skins.b.key, this.skins.b.cv); } return this.skins; }
    if ((s && !s.getContext && !s.ok) || (p && !p.getContext && !p.ok)) return null; const mk = () => { const v = document.createElement('canvas'); v.width = 512; v.height = 320; return { cv: v, key: 'sk' + SK++ }; }; this.skins = { a: mk(), b: mk() }; this.paint(s, p); return this.skins;
  }
  paint(s, p) { const g = q => q && (q.getContext ? q : q.i), A = this.skins.a.cv.getContext('2d'), B = this.skins.b.cv.getContext('2d'); A.clearRect(0, 0, 512, 320); B.clearRect(0, 0, 512, 320); if (g(p)) { A.drawImage(g(p), 0, 0, 512, 128, 0, 0, 512, 128); B.drawImage(g(p), 0, 0, 512, 320); } if (g(s)) A.drawImage(g(s), 0, 0, 512, 320); }
  // anim: {move 0..1+, air, swing 0..1, sit, dead, swim, wave}
  pose(p, yaw, an, dt) {
    this.t += dt; const mv0 = an.move || 0; this.w += dt * (6 + mv0 * 5) * (mv0 > .05 ? 1 : 0); const k = Math.min(1, mv0), sw = Math.sin(this.w) * .85 * k, br = Math.sin(this.t * 2) * .02, sc = this.scale; const D = 180 / H;
    let la = -sw, ra = sw, ll = sw, rl = -sw, laz = -.05, raz = .05, hx = Math.sin(this.t * .9) * .03, bob = Math.abs(Math.cos(this.w)) * .12 * k, tx = k * .06;
    if (an.air) { la = ra = -2.6; laz = -.25; raz = .25; ll = .35; rl = -.3; tx = 0; } if (an.swim) { la = Math.sin(this.t * 6) * 1.2 - 1.2; ra = -Math.sin(this.t * 6) * 1.2 - 1.2; ll = Math.sin(this.t * 9) * .5; rl = -ll; tx = .5 * k; }
    if (an.sit) { ll = rl = -1.5; la = ra = -.5; } if (an.hands) { la = ra = -2.75; laz = -.3; raz = .3; } if (an.hold) ra = -1.45; if (an.swing > 0) ra = -2.7 + (1 - an.swing) * 2.6; if (an.wave) { ra = -2.8; raz = .3 + Math.sin(this.t * 9) * .35; } if (an.zombie) { la = ra = -1.5 + Math.sin(this.t * 3) * .08; }
    if (an.dance) { const q = this.t * 7; bob = Math.abs(Math.sin(q)) * .35; la = -1.6 + Math.sin(q) * 1.2; ra = -1.6 - Math.sin(q) * 1.2; ll = Math.sin(q) * .4; rl = -ll; }
    /* an animation made in Studio replaces the usual movement of the pieces it uses */
    const C = an.clip, cw = C ? C.w * C.w * (3 - 2 * C.w) : 0, cl = (k, d) => { const q = C && track(C.A.tr[k], C.t); return q ? d.map((v, i) => v + (q[i] - v) * cw) : d; }, rt = cl('root', [0, 0, 0, 0, 0, 0]), to = cl('torso', [tx * D, 0, 0, 0, 0, 0]), hd = cl('head', [(hx + (an.look || 0)) * D, 0, 0, 0, 0, 0]); if (C && C.A.tr.root) bob *= 1 - cw;
    const Y = an.R || eul([0, yaw * D, 0]); let Y2 = C ? mm(Y, eul(rt.slice(0, 3))) : Y; const T = mm(Y2, eul(to.slice(0, 3))), up = an.R ? [an.R[3], an.R[4], an.R[5]] : null, base = [p[0], p[1] + (bob - (an.sit ? 1.1 : 0)) * sc, p[2]]; if (up) { const h = (bob - (an.sit ? 1.1 : 0)) * sc; for (let i = 0; i < 3; i++) base[i] = p[i] + up[i] * h; }  if (C && C.A.tr.root) { const o = mv(Y, [rt[3] * sc, rt[4] * sc, rt[5] * sc]), pv = [0, 2.6 * sc, 0], q = mv(Y2, pv), z = mv(Y, pv); for (let i = 0; i < 3; i++) base[i] += o[i] + z[i] - q[i]; } if (an.dead) { const T2 = mm(Y, eul([-88, 0, 0])); T.splice(0, 9, ...T2); Y2 = T2; base[1] += .5 * sc; }
    const hip = add(base, mv(Y2, [to[3] * sc, (2 + to[4]) * sc, to[5] * sc])), root = v => add(hip, mv(T, [v[0] * sc, (v[1] - 2) * sc, v[2] * sc]));
    const lim = (k, px, py, rx, rz, leg) => { const q = cl(k, [rx * D, 0, rz * D, 0, 0, 0]), M = leg ? Y2 : T, R = mm(M, eul(q.slice(0, 3))), o = [(px + q[3]) * sc, (py + q[4]) * sc, q[5] * sc]; return { R, p: add(leg ? add(base, mv(Y2, o)) : root([px + q[3], py + q[4], q[5]]), mv(R, [0, -.85 * sc, 0])) }; };
    const B = this.B = { torso: { R: T, p: root([0, 3 + br, 0]) }, head: { R: mm(T, eul(hd.slice(0, 3))), p: root([hd[3], 4.72 + br * 2 + hd[4], hd[5]]) }, la: lim('la', -1.48, 3.8, la, laz), ra: lim('ra', 1.48, 3.8, ra, raz), ll: lim('ll', -.5, 1.85, ll, 0, 1), rl: lim('rl', .5, 1.85, rl, 0, 1) };
    for (const q of this.pieces) { const b = B[q.bone]; im(add(b.p, mv(b.R, [q.lp[0] * sc, q.lp[1] * sc, q.lp[2] * sc])), mm(b.R, q.R), [q.s[0] * sc, q.s[1] * sc, q.s[2] * sc], an.flash ? [1, .35, .35] : q.c, q.a * (an.fade ?? 1), q.m, q.g, q.o.im); }
  }
  emit(parts, decals, R) { const S = this.dress(R); for (const q of this.pieces) { q.o.skin = S && q.cl ? { key: S[q.cl].key, cv: S[q.cl].cv, rc: RC[q.bone] } : null; parts.push(q.o); } const h = this.B.head, s = this.scale; decals.push({ tex: R.texture('face:' + this.face, faceCanvas(this.face)), o: add(h.p, mv(h.R, [0, 0, .715 * s])), x: mv(h.R, [1.16 * s, 0, 0]), y: mv(h.R, [0, 1.16 * s, 0]), lit: 1 }); }
}
