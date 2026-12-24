// Runs a game by itself for a few seconds, without drawing it, and presses and touches everything. Used by reviewers and before publishing.
import { World } from './world.js'; import { snd } from './sound.js';
export async function tryGame(data, o = {}) {
  const errs = new Map(), said = new Set(), btn = new Map(), on = snd.on; let w = null, T = 0; const quiet = f => { snd.on = false; try { return f(); } finally { snd.on = on; } };
  const log = (k, t) => { if (k !== 'error') return; const m = /^(.*?):(\d+): ([\s\S]*)$/.exec(t) || /^(.*?): ([\s\S]*)$/.exec(t) || [0, '?', t]; const e = m.length > 3 ? { s: m[1], line: +m[2], m: m[3] } : { s: m[1], line: 0, m: m[2] }, key = e.s + e.line + e.m; const x = errs.get(key); if (x) x.n++; else if (errs.size < 40) errs.set(key, { ...e, n: 1 }); };
  const say = t => { t = String(t ?? '').trim(); if (t && said.size < 200) said.add(t); }; const ui = { stats() { }, msg: say, tools() { }, win: say, el: (id, k, s) => { say(s.text); if (k === 'Button') btn.set(id, s.click); }, rm: id => btn.delete(id) };
  const rest = () => new Promise(r => setTimeout(r)); const t0 = performance.now(), secs = o.secs || 15; let crash = '';
  try {
    quiet(() => { w = new World(JSON.parse(JSON.stringify(data)), { name: 'Tester', save: {}, log, ui }); }); const me = w.h(w.me), step = async s => { for (let i = 0; i < s * 30; i++) { quiet(() => w.update(1 / 30)); T += 1 / 30; for (const c of w.chars) if (c.npc && c.bub) say(`${c.name}: ${c.bub}`); if (performance.now() - t0 > (o.max || 9000)) return false; if (i % 10 === 9) await rest(); } return true; };
    if (await step(2)) { for (let r = 0; r < 2; r++) { quiet(() => { for (const p of w.parts.slice()) if (p.ev) for (const k of ['Touched', 'Clicked']) w.fire(p, k, me); for (const c of w.chars.slice()) if (c.npc && c.ev) for (const k of ['Clicked', 'Touched']) w.fire(c, k, me); for (const f of [...btn.values()]) try { f(); } catch { } if (w.me.hp <= 0) w.me.hp = w.me.maxHp; }); if (!await step(secs / 2)) break; } }
  } catch (e) { crash = e.message || 'It stopped working'; }
  return { errs: [...errs.values()], said: [...said], crash, secs: Math.round(T), slow: performance.now() - t0 > (o.max || 9000) };
}
