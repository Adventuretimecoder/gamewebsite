/* Makoria live servers. This runs on Cloudflare. The website uploads it from Staff panel, Servers.
   Room: one game server. Hub: the list of running servers and how much of the daily allowance is used.
   Nobody gets in without a pass signed by the website, and only the website can send staff commands. */
import { DurableObject } from 'cloudflare:workers';
/*GUARD*/
const VER = 3;
const E = new TextEncoder(), D = new TextDecoder(), KC = new Map();
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function key(k) { if (!KC.has(k)) KC.set(k, await crypto.subtle.importKey('raw', E.encode(k), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify', 'sign'])); return KC.get(k); }
async function open(t, k) { try { const [a, m] = String(t).split('.'); if (!await crypto.subtle.verify('HMAC', await key(k), unb(m), E.encode(a))) return null; const d = JSON.parse(D.decode(unb(a))); return d.exp > Date.now() / 1000 ? d : null; } catch { return null; } }
const J = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' } });
/* Replies go back through a browser, so they are signed too. The website only believes a reply to the exact command it asked for. */
const b64s = s => { const u = E.encode(s); let o = ''; for (let i = 0; i < u.length; i += 8192) o += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(o).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
async function seal(r, d, k) { const a = b64s(JSON.stringify({ r, d, exp: Math.floor(Date.now() / 1000) + 120 })); return new Response(a + '.' + b64(await crypto.subtle.sign('HMAC', await key(k), E.encode(a))), { headers: { 'content-type': 'text/plain', 'access-control-allow-origin': '*', 'cache-control': 'no-store' } }); }
/* The exploit log has names in it and travels through a player's browser, so it's locked as well as signed. */
async function lockup(d, k) { const h = await crypto.subtle.digest('SHA-256', E.encode(k + '|log')), K = await crypto.subtle.importKey('raw', h, 'AES-GCM', false, ['encrypt']), iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, K, E.encode(JSON.stringify(d)))), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); let t = ''; for (let i = 0; i < o.length; i += 8192) t += String.fromCharCode(...o.subarray(i, i + 8192)); return btoa(t); }
const day = () => Math.floor(Date.now() / 864e5), num = (x, a, b) => Number.isFinite(x) ? Math.max(a, Math.min(b, x)) : 0, r2 = x => Math.round(x * 100) / 100;

export default {
  async fetch(q, env) {
    const u = new URL(q.url), m = u.pathname.match(/^\/s\/([a-z0-9]{12})$/); if (m && q.headers.get('upgrade') === 'websocket') return env.ROOM.get(env.ROOM.idFromName(m[1])).fetch(q);
    if (u.pathname === '/x' && q.method === 'POST') {
      const t = await open(await q.text(), env.KEY); if (!t || t.k !== 'x') return J({ error: 'refused' }, 403); if (t.c === 'ping') return seal(t.r, { ok: 1, v: VER }, env.KEY); if (t.c === 'cheats') return seal(t.r, { ok: 1, x: await lockup(await env.HUB.get(env.HUB.idFromName('hub')).cheats(+(t.a && t.a.seen) || 0), env.KEY) }, env.KEY); if (t.c === 'list') return seal(t.r, await env.HUB.get(env.HUB.idFromName('hub')).list(), env.KEY);
      const o = {}; await Promise.all((t.s || []).slice(0, 40).map(async s => { try { o[s] = await env.ROOM.get(env.ROOM.idFromName(s)).cmd(s, t.c, t.a || {}); } catch (e) { o[s] = { error: String(e.message || e).slice(0, 120) }; } })); return seal(t.r, { ok: 1, r: o }, env.KEY);
    }
    return new Response('Makoria game servers');
  }
};

export class Hub extends DurableObject {
  constructor(c, env) { super(c, env); this.r = new Map(); c.blockConcurrencyWhile(async () => { this.u = await c.storage.get('u') || { d: day(), q: 0, s: 0 }; this.sv = Date.now(); this.x = await c.storage.get('x') || { i: 0, L: [] }; }); }
  /* the exploit log waits here until the website has collected it */
  async flag(e) { const o = this.x.L.find(o => o.key === e.key && !o.kick); if (o) { Object.assign(o, e, { id: ++this.x.i }); } else { this.x.L.push({ ...e, id: ++this.x.i }); if (this.x.L.length > 300) this.x.L.shift(); } await this.ctx.storage.put('x', this.x); }
  async cheats(seen) { const n = this.x.L.length; this.x.L = this.x.L.filter(o => o.id > seen); if (this.x.L.length !== n) await this.ctx.storage.put('x', this.x); return this.x.L; }
  roll() { if (this.u.d !== day()) this.u = { d: day(), q: 0, s: 0 }; }
  async push(id, i, q, s) { this.roll(); this.u.q += q + 1; this.u.s += s; if (i) this.r.set(id, { ...i, at: Date.now() }); else this.r.delete(id); if (Date.now() - this.sv > 60000 || !i) { this.sv = Date.now(); await this.ctx.storage.put('u', this.u); } }
  list() { this.roll(); this.u.q++; const n = Date.now(); for (const [k, v] of this.r) if (n - v.at > 100000) this.r.delete(k); return { ok: 1, v: VER, u: this.u, r: Object.fromEntries(this.r) }; }
}

const TICK = 125, KEEP = 120; // 120 frames, half a second apart: one minute
export class Room extends DurableObject {
  constructor(c, env) { super(c, env); this.env = env; this.P = new Map(); this.W = new Set(); this.n = 0; this.q = 0; this.t0 = Date.now(); this.lp = Date.now(); this.ring = []; this.past = new Map(); this.log = []; this.vars = {}; this.host = 0; this.lag = 0; c.blockConcurrencyWhile(async () => { this.c = await c.storage.get('c') || { max: 12, lock: 0, ban: {}, mute: {}, start: 0, shut: 0 }; }); }
  save() { return this.ctx.storage.put('c', this.c); }
  async fetch(q) {
    this.id = new URL(q.url).pathname.slice(3); const [a, b] = Object.values(new WebSocketPair()); b.accept(); this.q += 20; const c = { ws: b, ok: 0, t: Date.now(), n: 0 }; setTimeout(() => { if (!c.ok) this.shut(b, 'late'); }, 8000);
    b.addEventListener('message', e => { try { this.msg(c, e.data); } catch (x) { console.log(x); } }); const end = () => this.gone(c); b.addEventListener('close', end); b.addEventListener('error', end); return new Response(null, { status: 101, webSocket: a });
  }
  shut(ws, why) { try { ws.close(4000, why); } catch { } }
  tx(c, m) { try { c.ws.send(typeof m === 'string' ? m : JSON.stringify(m)); } catch { } }
  all(m, not, watch = true) { const s = JSON.stringify(m); for (const c of this.P.values()) if (c !== not) this.tx(c, s); if (watch) for (const c of this.W) this.tx(c, s); }
  pub(c) { return { id: c.id, u: c.u, n: c.nm, un: c.un, av: c.av, s: c.s, st: c.st }; }
  now() { return (Date.now() - this.c.start) / 1000; }
  async msg(c, raw) {
    this.q++; const n = Date.now(); if (n - c.t > 1000) { c.t = n; c.n = 0; } if (++c.n > 45) { if (c.n > 200) this.kick(c, 'Your game was sending too much.', 'flood'); return; } if (typeof raw !== 'string' || raw.length > (c.wt ? 450000 : 30000)) return; let m; try { m = JSON.parse(raw); } catch { return; } if (!Array.isArray(m)) return;
    if (!c.ok) { if (m[0] !== 'j' || c.jn) return; c.jn = 1; const t = await open(m[1], this.env.KEY); if (!t || t.s !== this.id || !['p', 'w'].includes(t.k)) return this.shut(c.ws, 'pass'); if (t.k === 'w') return this.watch(c, t); return this.join(c, t); }
    if (c.w) { if (m[0] === 'w') this.aim(c, m[1] | 0); else if (m[0] === 'shot' && c.on) { const p = this.P.get(c.on); if (p) this.tx(p, ['shot', c.wid]); } return; }
    switch (m[0]) {
      case 's': { const a = m[1]; if (!Array.isArray(a) || a.length > 24 || !a.every(Number.isFinite)) return; if (a.length < 10 || c.fz) return; if (c.g) { if (c.bk && n - c.bk < 900 && Math.hypot(a[0] - c.g.p[0], a[1] - c.g.p[1], a[2] - c.g.p[2]) > 9) { c.g.t = n; return; } c.bk = 0; const b = GUARD.move(c.g, a, n); if (b && this.caught(c, b, n)) return; } c.s = a.map(x => r2(num(x, -1e5, 1e5))); c.sa = n; c.ch = 1; break; }
      case 'e': if (c.fz) return; if (raw.length < 400) { this.all(['e', c.id, m[1]], c); this.note(['e', c.id, m[1]]); } break;
      case 'n': if (c.id === this.host && Array.isArray(m[1]) && raw.length < 16000) { this.npc = m[1]; this.all(['n', m[1]], c); } break;
      case 'h': if (c.id === this.host) { const p = this.P.get(m[1] | 0); if (p) this.tx(p, ['h', num(+m[2], 0, (this.gd && this.gd.dm) || 1e4)]); } break;
      case 'o': if (c.id === this.host) { const p = this.P.get(m[1] | 0); if (p) this.tx(p, ['o']); } break;
      case 't': if (m[1] && typeof m[1] === 'object' && !Array.isArray(m[1]) && raw.length < 900) { if (c.g) { const b = GUARD.stats(c.g, m[1], n); if (b && this.caught(c, b, n)) return; } c.st = m[1]; this.all(['t', c.id, m[1]], c); } break;
      case 'v': if (raw.length < 600) this.all(['v', c.id, String(m[1]).slice(0, 40), this.val(m[2])], c); break;
      case 'q': { const k = String(m[1]).slice(0, 40), v = this.val(m[2]); if (['__proto__', 'constructor', 'prototype'].includes(k) || (!(k in this.vars) && Object.keys(this.vars).length >= 100)) return; if (v === null) delete this.vars[k]; else this.vars[k] = v; this.all(['q', k, v], c); break; }
      case 'c': { const t = await open(m[1], this.env.KEY); if (!t || t.k !== 'c' || t.s !== this.id || t.u !== c.u || t.i <= (c.lc || 0)) return; c.lc = t.i; if (this.c.mute[c.u]) return this.tx(c, ['a', 'You\'re muted on this server.']); const x = ['c', { id: c.id, u: c.u, n: c.nm, b: t.b, i: t.i }]; this.log.push({ ...x[1], at: n }); if (this.log.length > 80) this.log.shift(); this.all(x); this.note(x); break; }
      case 'd': case 'x': if (c.wt) { if (m[0] === 'd') c.d = m[1]; for (const w of this.W) if (w.on === c.id) this.tx(w, [m[0], c.id, m[1]]); } break;
      case 'p': for (const w of this.W) if (w.wid === m[1] && w.on === c.id) this.tx(w, ['p', c.id, m[2]]); break;
    }
  }
  /* Something didn't add up. Others never see it, the player is put back, and it's written down. Returns true to ignore what they sent. */
  caught(c, b, n) {
    c.odd = (c.odd || 0) + 1; const out = GUARD.mark(c.g, b, n), key = this.id + ':' + c.id + ':' + b.k, L = c.cx ||= {}, e = L[b.k] ||= { n: 0, at: n, last: 0 }; e.n++; const kick = out && !c.stf; if (kick || n - e.last > 20000) { e.last = n; this.ctx.waitUntil(this.env.HUB.get(this.env.HUB.idFromName('hub')).flag({ key, s: this.id, g: this.g, u: c.u, k: b.k, d: b.d, n: e.n, at: e.at, last: n, kick: kick ? 1 : 0, soft: b.soft ? 1 : 0, stf: c.stf ? 1 : 0 }).catch(() => { })); }
    if (c.stf || b.soft) { if (b.back) c.g.p = null; return false; } if (kick) { this.kick(c, 'Our checks found something in your game that isn\'t allowed here. If your connection is bad, try again. If you think this is a mistake, contact support.', 'guard'); return true; } if (b.back) { c.bk = n; this.tx(c, ['b', ...b.back.map(r2)]); } else if (b.k === 'god') this.tx(c, ['r']); return true;
  }
  val(v) { return typeof v === 'string' ? v.slice(0, 200) : typeof v === 'number' ? (Number.isFinite(v) ? v : 0) : typeof v === 'boolean' ? v : null; }
  note(x) { const f = this.ring[this.ring.length - 1]; if (f && f.e.length < 40) f.e.push(x); }
  join(c, t) {
    const no = (w, k) => { this.tx(c, ['k', w, k]); this.shut(c.ws, k); }; const b = this.c.ban[t.u]; if (b && (b === 1 || b > Date.now())) return no('You\'re banned from this server.', 'ban'); if (this.c.shut) return no('This server is closing.', 'closing'); const old = [...this.P.values()].find(p => p.u === t.u); if (this.c.lock && !old) return no('This server is locked.', 'lock'); if (this.P.size >= this.c.max && !old && !t.st) return no('This server is full.', 'full');
    if (old) { this.tx(old, ['k', 'You opened this game somewhere else.', 'twice']); this.shut(old.ws, 'twice'); this.gone(old); } if (!this.c.start) { this.c.start = Date.now(); this.c.max = num(t.max, 1, 30) || 12; this.g = t.g; this.ver = t.v; this.save(); } this.g = t.g; this.ver = t.v; this.begin();
    Object.assign(c, { ok: 1, id: ++this.n, u: t.u, nm: t.n, un: t.un, av: t.av, at: Date.now(), dev: t.dev, st: {}, stf: t.st ? 1 : 0, g: t.gd ? GUARD.make(t.gd, Date.now()) : null }); if (t.gd) this.gd = t.gd; this.P.set(c.id, c); if (!this.P.has(this.host)) this.host = c.id;
    this.tx(c, ['hi', { id: c.id, host: this.host, t: this.now(), max: this.c.max, mute: !!this.c.mute[c.u], vars: this.vars, npc: this.npc || null, players: [...this.P.values()].filter(p => p !== c).map(p => this.pub(p)) }]); this.all(['+', this.pub(c)], c); this.report(2000);
  }
  watch(c, t) { Object.assign(c, { ok: 1, w: 1, wid: ++this.n, u: t.u, wn: t.id }); this.W.add(c); this.begin(); this.tx(c, ['hi', { w: 1, t: this.now(), max: this.c.max, npc: this.npc || null, vars: this.vars, players: [...this.P.values()].map(p => this.pub(p)), log: this.log }]); if (t.t) { const p = [...this.P.values()].find(p => p.u === t.t); if (p) this.aim(c, p.id); } }
  aim(w, id) { const o = w.on; w.on = this.P.has(id) ? id : 0; for (const k of new Set([o, w.on])) { const p = this.P.get(k); if (!p) continue; const y = [...this.W].some(x => x.on === k); if (y !== !!p.wt || (y && k === w.on)) { p.wt = y ? 1 : 0; this.tx(p, ['w', p.wt]); } } this.tx(w, ['on', w.on]); }
  gone(c) { if (c.end) return; c.end = 1; if (c.w) { this.W.delete(c); if (c.on) { const p = this.P.get(c.on); if (p && ![...this.W].some(x => x.on === c.on)) { p.wt = 0; this.tx(p, ['w', 0]); } } } else if (c.id && this.P.get(c.id) === c) { this.P.delete(c.id); this.past.set(c.id, { u: c.u, n: c.nm, un: c.un, av: c.av, at: Date.now() }); for (const [k, v] of this.past) if (Date.now() - v.at > 70000) this.past.delete(k); this.all(['-', c.id]); if (this.host === c.id) { this.host = this.P.keys().next().value || 0; if (this.host) this.all(['H', this.host]); } this.report(500); } if (!this.P.size) this.rest(); }
  begin() { if (this.iv) return; this.lp = Date.now(); let k = 0, e = Date.now(); this.iv = setInterval(() => { const n = Date.now(); this.lag = this.lag * .95 + Math.max(0, n - e - TICK) * .05; e = n; const S = []; for (const c of this.P.values()) if (c.ch) { c.ch = 0; S.push([c.id, ...c.s]); } if (S.length) this.all(['S', S]); if (++k % 4 === 0 && this.P.size) { this.ring.push({ t: r2(this.now()), s: [...this.P.values()].filter(c => c.s).map(c => [c.id, ...c.s]), n: this.npc ? this.npc.slice(0, 24) : 0, e: [] }); if (this.ring.length > KEEP) this.ring.shift(); } if (k % 240 === 0) this.report(0); }, TICK); }
  rest() { if (!this.iv && !this.c.start) return; for (const w of this.W) this.shut(w.ws, 'empty'); this.W.clear(); clearInterval(this.iv); this.iv = 0; this.flush(null); if (this.c.start) { this.c.start = 0; this.c.shut = 0; this.vars = {}; this.npc = null; this.ring = []; this.log = []; this.past.clear(); this.save(); } }
  report(ms) { if (ms) { clearTimeout(this.rt); this.rt = setTimeout(() => this.report(0), ms); return; } if (this.P.size) this.flush(this.info()); }
  flush(i) { clearTimeout(this.rt); const n = Date.now(), s = (n - this.lp) / 1000, q = Math.ceil(this.q / 20); this.lp = n; this.q = 0; this.ctx.waitUntil(this.env.HUB.get(this.env.HUB.idFromName('hub')).push(this.id, i, q, s).catch(() => { })); }
  info(full) { const o = { g: this.g, v: this.ver, n: this.P.size, max: this.c.max, lock: this.c.lock, up: Math.round(this.now()), lag: Math.round(this.lag), shut: this.c.shut }; if (full) Object.assign(o, { players: [...this.P.values()].map(c => ({ id: c.id, u: c.u, n: c.nm, un: c.un, on: Math.round((Date.now() - c.at) / 1000), hp: c.s ? c.s[7] : 0, p: c.s ? c.s.slice(0, 3) : 0, st: c.st, fz: c.fz ? 1 : 0, mute: this.c.mute[c.u] ? 1 : 0, odd: c.odd || 0, dev: c.dev })), log: this.log, ban: Object.keys(this.c.ban).map(Number), eyes: this.W.size }); return o; }
  kick(c, why, code) { this.tx(c, ['k', why, code]); this.shut(c.ws, code); this.gone(c); }
  /* Staff commands. The website has already checked who is asking. */
  async cmd(id, c, a) {
    this.id = id; const p = a.u ? [...this.P.values()].find(x => x.u === a.u) : null, need = () => { if (!p) throw new Error('That player isn\'t on this server now.'); };
    switch (c) {
      case 'info': return this.info(1);
      case 'kick': need(); this.kick(p, a.why || 'You were removed from this server.', 'kick'); break;
      case 'ban': this.c.ban[a.u] = a.until ? a.until * 1000 : 1; await this.save(); if (p) this.kick(p, a.why || 'You were banned from this server.', 'ban'); break;
      case 'unban': delete this.c.ban[a.u]; await this.save(); break;
      case 'mute': if (a.on) this.c.mute[a.u] = 1; else delete this.c.mute[a.u]; await this.save(); if (p) this.tx(p, ['m', a.on ? 1 : 0]); break;
      case 'freeze': need(); p.fz = a.on ? 1 : 0; this.tx(p, ['f', p.fz]); break;
      case 'spawn': need(); this.tx(p, ['r']); break;
      case 'say': if (a.u) { need(); this.tx(p, ['a', a.b, 1]); } else this.all(['a', a.b]); break;
      case 'unsay': this.log = this.log.filter(x => x.i !== a.i); this.all(['u', a.i]); break;
      case 'lock': this.c.lock = a.on ? 1 : 0; await this.save(); this.report(500); break;
      case 'max': this.c.max = num(a.n, 1, 30); await this.save(); this.report(500); break;
      case 'shut': { if (!this.P.size) { this.rest(); return { ok: 1, n: 0 }; } const s = num(a.in, 0, 600); this.c.shut = Date.now() + s * 1000; await this.save(); this.all(['z', s, a.why || '', a.again ? 1 : 0]); clearTimeout(this.st); this.st = setTimeout(() => { for (const x of [...this.P.values()]) this.kick(x, a.why || 'This server was shut down.', a.again ? 'move' : 'shut'); }, s * 1000 + 300); this.report(500); return { ok: 1, n: this.P.size }; }
      case 'unshut': clearTimeout(this.st); this.c.shut = 0; await this.save(); this.all(['z', -1]); this.report(500); break;
      case 'replay': return { ok: 1, g: this.g, v: this.ver, to: r2(this.now()), players: Object.fromEntries([...this.past, ...[...this.P.values()].map(x => [x.id, { u: x.u, n: x.nm, un: x.un, av: x.av }])]), f: this.ring, log: this.log };
      default: throw new Error('Unknown command.');
    } return { ok: 1 };
  }
}
