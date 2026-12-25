/* Staff panel, Test the checks. Feeds made-up players to the same code the game servers use (guard.js).
   Nothing here talks to a server, a game or anyone's save. */
var GTEST = (() => {
  const base = { sp: 16, jp: 26, g: 60, m: 1, bk: 1, mv: 0, bn: 0, vy: -60, hi: 40, spots: [], kill: [], lim: 8, stats: { Coins: { max: 100000, step: 10 } } };
  const S = (x, y, z, f = 1, hp = 100, tool = 0, vi) => { const a = [x, y, z, 0, 0, 0, 0, hp, f, tool]; if (vi !== undefined) a.push(vi); return a; };
  /* f(t) gives where the made-up player is at t seconds. gap(i) is the time between messages. */
  const walk = (R, sec, f, gap = () => .1) => { const g = GUARD.make({ ...base, ...R }, 0); let t = 0, i = 0, n = 0, first = null, out = false; while (t <= sec) { const b = GUARD.move(g, f(t), t * 1000); if (b) { n++; first ||= b; if (GUARD.mark(g, b, t * 1000)) { out = true; break; } } t += gap(i++); } return { n, first, out }; };
  const num = (R, L) => { const g = GUARD.make({ ...base, ...R }, 0); let n = 0, first = null, out = false; for (const [t, o] of L) { const b = GUARD.stats(g, o, t * 1000); if (b) { n++; first ||= b; if (GUARD.mark(g, b, t * 1000)) out = true; } } return { n, first, out }; };
  const hop = (t, v, g) => { const T = 2 * v / g, q = t % (T + .1); return q < T ? v * q - g * q * q / 2 : 0; };
  const BAD = [
    ['Running four times too fast', () => walk({}, 12, t => S(t * 64, 0, 0))],
    ['Running twice too fast', () => walk({}, 25, t => S(t * 36, 0, 0))],
    ['Flying up into the sky', () => walk({}, 12, t => S(0, t * 9, 0, 0))],
    ['Hovering in the air', () => walk({}, 15, t => S(t * 5, Math.min(12, t * 12), 0, 0))],
    ['Jumping across the map', () => walk({}, 12, t => S(Math.floor(t / 2) * 150, 0, 0))],
    ['Saying it is on the ground while climbing the sky', () => walk({}, 14, t => S(0, t * 20, 0, 1))],
    ['Reporting 5000% health', () => walk({}, 3, () => S(0, 0, 0, 1, 5000))],
    ['Standing in lava without dying', () => walk({ kill: [[-20, -1, -20, 20, 1, 20]] }, 12, () => S(0, 0, 0))],
    ['Staying alive below the world', () => walk({}, 16, t => S(0, Math.max(-90, -t * 40), 0, 0))],
    ['Coins going from 10 to 90,000', () => num({}, [[0, { Coins: 10 }], [2, { Coins: 90000 }]])],
    ['More coins than the game has', () => num({}, [[0, { Coins: 10 }], [2, { Coins: 5000000 }]])],
    ['A stat that is not a real number', () => num({}, [[0, { Coins: Infinity }]])],
    ['Very fast car in a game with slow cars', () => walk({ top: 50 }, 14, t => S(t * 220, 0, 0, 0, 100, 0, 0))]
  ], GOOD = [
    ['Walking around', () => walk({}, 40, t => S(Math.cos(t / 3) * 48, 0, Math.sin(t / 3) * 48))],
    ['Jumping while running', () => walk({}, 30, t => { const y = hop(t, 26, 60); return S(t * 16, y, 0, y > 0 ? 0 : 1); })],
    ['Trampolines', () => walk({ bn: 60 }, 30, t => { const y = hop(t, 60, 60); return S(t * 8, y, 0, y > 0 ? 0 : 1); })],
    ['A speed pad that makes players run faster', () => walk({ bk: 2.5 }, 30, t => S(t * 40, 0, 0))],
    ['A long fall', () => walk({ hi: 200 }, 4, t => S(t * 10, Math.max(0, 180 - 30 * t * t), 0, 180 - 30 * t * t > 0 ? 0 : 1))],
    ['Jetpack', () => walk({ jet: 1 }, 20, t => S(t * 14, Math.min(60, t * 12), 0, 0, 100, 4))],
    ['Driving a car', () => walk({ top: 90 }, 30, t => S(t * 88, 0, 0, 0, 100, 0, 0))],
    ['Flying a plane', () => walk({ top: 140, pl: 1 }, 40, t => S(t * 135, Math.min(300, t * 20), 0, 0, 100, 0, 0))],
    ['Riding a coaster', () => walk({ rail: 105, hi: 130 }, 40, t => S(Math.cos(t) * 100, 60 + Math.sin(t * 1.3) * 55, Math.sin(t) * 100, 512, 100, 0, -2))],
    ['Stepping on a teleporter', () => walk({ spots: [[300, 0, 300, 4]] }, 20, t => t < 8 ? S(t * 10, 0, 0) : S(300 + (t - 8) * 10, 0, 300))],
    ['A script teleporting a player', () => walk({ tp: 1 }, 30, t => S(Math.floor(t / 7) * 400, 0, 0))],
    ['Dying and coming back', () => walk({}, 20, t => t < 6 ? S(t * 16, 0, 0) : t < 8 ? S(96, 0, 0, 5, 0) : S(-200 + (t - 8) * 10, 0, 0))],
    ['A slow, stuttering connection', () => walk({}, 60, t => S(t * 16, 0, 0), i => [.05, .1, 1.4, .02, .02, .7, .3][i % 7])],
    ['Collecting coins', () => num({}, Array.from({ length: 60 }, (_, i) => [i, { Coins: i * 10 }]))],
    ['Winning a big prize a script gives', () => num({ stats: {} }, [[0, { Coins: 100 }], [5, { Coins: 1500 }], [9, { Coins: 4000 }]])]
  ];
  return () => [...BAD.map(([n, f]) => ({ n, want: 1, r: f() })), ...GOOD.map(([n, f]) => ({ n, want: 0, r: f() }))].map(x => ({ ...x, ok: x.want ? x.r.n > 0 : x.r.n === 0 }));
})();
if (typeof document !== 'undefined' && document.getElementById('xgo')) document.getElementById('xgo').onclick = () => {
  const L = GTEST().map(x => [x.n, x.want ? 'Caught' : 'Allowed', x.r.n ? (x.r.out ? 'Caught and removed' : 'Caught, moved back') : 'Allowed', x.r.first ? x.r.first.d : '', x.ok]).concat((window.XSAVE || []).map(r => ['Save: ' + r[0], r[1] ? 'Refused' : 'Allowed', r[2] ? 'Refused' : 'Allowed', r[3], r[1] === r[2]]));
  const good = L.filter(x => x[4]).length, el = (t, s, c) => { const e = document.createElement(t); if (s !== undefined) e.textContent = s; if (c) e.className = c; return e; }, T = el('table', undefined, 'g'), hd = el('tr'); for (const h of ['Made-up player', 'Should be', 'Result', 'What the check said', '']) hd.append(el('th', h)); T.append(hd); for (const x of L) { const r = el('tr'); x.slice(0, 4).forEach(v => r.append(el('td', v))); r.append(el('td', x[4] ? 'OK' : 'Problem', x[4] ? 'ok' : 'bad')); T.append(r); }
  document.getElementById('xsum').textContent = good === L.length ? `All ${L.length} checks worked.` : `${good} of ${L.length} worked. Look at the rows marked Problem.`; document.getElementById('xout').replaceChildren(T);
};
if (typeof module !== 'undefined') module.exports = GTEST;
