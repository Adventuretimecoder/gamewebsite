// MakoScript: a small Luau-flavoured language. Interpreted, so a creator's code can only
// reach the values we hand it - never the page, the network or anyone's account.
const KW = new Set('and break continue do else elseif end false for function if in local nil not or repeat return then true until while'.split(' '));
export class LErr extends Error { constructor(m, line) { super(m); this.line = line; } }
export class LTable {
  constructor(a) { this.a = a || []; this.h = new Map(); this.mt = null; }
  get(k) { if (typeof k === 'number' && k >= 1 && k <= this.a.length && k % 1 === 0) return this.a[k - 1]; const v = this.h.get(k); return v === undefined ? null : v; }
  set(k, v) {
    if (k === null || k !== k) throw new LErr('table index is nil');
    const n = this.a.length;
    if (typeof k === 'number' && k % 1 === 0 && k >= 1 && k <= n + 1) {
      if (k === n + 1) { if (v === null) { this.h.delete(k); return; } this.a.push(v); this.h.delete(k); let j = n + 2; while (this.h.size && this.h.has(j)) { this.a.push(this.h.get(j)); this.h.delete(j); j++; } return; }
      if (v === null && k === n) { this.a.pop(); return; }
      if (v === null) { const rest = this.a.splice(k - 1); for (let i = 1; i < rest.length; i++) this.h.set(k + i, rest[i]); return; }
      this.a[k - 1] = v; return;
    }
    if (v === null) this.h.delete(k); else this.h.set(k, v);
  }
  keys() { const o = []; for (let i = 1; i <= this.a.length; i++) o.push(i); for (const k of this.h.keys()) o.push(k); return o; }
}
export class Host { get type() { return 'Object'; } get(k) { throw new LErr(`${k} is not a member of ${this.type}`); } set(k) { throw new LErr(`${k} cannot be set on ${this.type}`); } str() { return this.type; } }
class Co extends Host { constructor(f) { super(); this.f = f; this.gen = null; this.st = 'suspended'; } get type() { return 'thread'; } }
class LFunc { constructor(p, va, body, env, name) { this.p = p; this.va = va; this.b = body; this.e = env; this.n = name; } }
class Env { constructor(p) { this.p = p; this.v = new Map(); } find(k) { let e = this; while (e) { if (e.v.has(k)) return e; e = e.p; } return null; } }

const esc1 = (s, j) => { const e = s[j]; let m; if (e === 'x' && (m = /^[0-9a-f]{2}/i.exec(s.slice(j + 1, j + 3)))) return [String.fromCharCode(parseInt(m[0], 16)), j + 3]; if (e === 'u' && (m = /^\{([0-9a-f]{1,6})\}/i.exec(s.slice(j + 1, j + 9)))) return [String.fromCodePoint(Math.min(0x10ffff, parseInt(m[1], 16))), j + 1 + m[0].length]; if (m = /^\d{1,3}/.exec(s.slice(j, j + 3))) return [String.fromCharCode(+m[0]), j + m[0].length]; return [{ n: '\n', t: '\t', r: '\r' }[e] ?? e, j + 1]; };
function lex(src) {
  const T = []; let i = 0, line = 1; const n = src.length;
  const push = (t, v) => T.push({ t, v, line });
  while (i < n) {
    const c = src[i];
    if (c === '\n') { line++; i++; continue; }
    if (c <= ' ' || c === '\u00a0') { i++; continue; }
    if (c === '-' && src[i + 1] === '-') {
      if (src.startsWith('[[', i + 2)) { let j = src.indexOf(']]', i); if (j < 0) j = n; for (let k = i; k < j; k++) if (src[k] === '\n') line++; i = j + 2; }
      else { while (i < n && src[i] !== '\n') i++; }
      continue;
    }
    if (/[A-Za-z_]/.test(c)) { let j = i + 1; while (j < n && /\w/.test(src[j])) j++; const w = src.slice(i, j); push(KW.has(w) ? w : 'id', w); i = j; continue; }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      const m = /^(0[xX][0-9a-fA-F]+|[0-9_]*\.?[0-9]+(?:[eE][+-]?\d+)?|[0-9_]+\.?)/.exec(src.slice(i, i + 40)); let s = m[0];
      if (s.endsWith('.') && src[i + s.length] === '.') s = s.slice(0, -1);
      push('num', Number(s.replace(/_/g, ''))); i += s.length; continue;
    }
    if (c === '"' || c === "'") {
      let s = '', j = i + 1; const l0 = line;
      while (j < n && src[j] !== c) {
        if (src[j] === '\n') throw new LErr('unfinished string', l0);
        if (src[j] === '\\') { const [x, k] = esc1(src, j + 1); s += x; j = k; } else s += src[j++];
      }
      if (j >= n) throw new LErr('unfinished string', l0);
      push('str', s); i = j + 1; continue;
    }
    if (c === '`') { /* text with values inside: `You have {coins} coins` */
      const P = ['']; let j = i + 1; const l0 = line; while (j < n && src[j] !== '`') { if (src[j] === '\n') line++; if (src[j] === '\\') { const [x, k] = esc1(src, j + 1); P[P.length - 1] += x; j = k; } else if (src[j] === '{') { let d = 1, k = j + 1; while (k < n && d) { if (src[k] === '{') d++; else if (src[k] === '}') d--; k++; } if (d) throw new LErr("'{' is never closed in this text", l0); P.push({ s: src.slice(j + 1, k - 1), l: line }, ''); j = k; } else P[P.length - 1] += src[j++]; }
      if (j >= n) throw new LErr('unfinished string', l0); T.push({ t: 'istr', v: P, line: l0 }); i = j + 1; continue;
    }
    if (src.startsWith('[[', i)) { let j = src.indexOf(']]', i); if (j < 0) throw new LErr('unfinished long string', line); const s = src.slice(i + 2, j).replace(/^\n/, ''); push('str', s); for (let k = i; k < j; k++) if (src[k] === '\n') line++; i = j + 2; continue; }
    const o3 = src.slice(i, i + 3), o2 = src.slice(i, i + 2);
    if (o3 === '...' || o3 === '..=') { push(o3, o3); i += 3; continue; }
    if (o3 === '//=') { push('//=', o3); i += 3; continue; }
    if (['==', '~=', '!=', '<=', '>=', '..', '+=', '-=', '*=', '/=', '%=', '^=', '//', '->', '::'].includes(o2)) { push(o2 === '!=' ? '~=' : o2, o2); i += 2; continue; }
    if ('+-*/%^#<>=(){}[];:,.?|&'.includes(c)) { push(c, c); i++; continue; }
    throw new LErr(`unexpected character '${c}'`, line);
  }
  push('eof', 'end of script'); return T;
}
const PREC = { or: [1, 1], and: [2, 2], '<': [3, 3], '>': [3, 3], '<=': [3, 3], '>=': [3, 3], '~=': [3, 3], '==': [3, 3], '..': [9, 8], '+': [10, 10], '-': [10, 10], '*': [11, 11], '/': [11, 11], '%': [11, 11], '//': [11, 11], '^': [14, 13] };
export function parse(src) {
  const T = lex(src); let i = 0, depth = 0;
  const pk = () => T[i].t, nx = () => T[i++];
  const ck = t => T[i].t === t ? T[i++] : null;
  const ex = (t, why) => { if (T[i].t !== t) throw new LErr(`expected '${t}'${why ? ' ' + why : ''} near '${T[i].v}'`, T[i].line); return T[i++]; };
  const N = (k, o, line) => { o.k = k; o.line = line ?? T[i].line; return o; };
  const block = () => { const b = []; if (++depth > 120) throw new LErr('blocks nested too deeply', T[i].line); while (!['end', 'else', 'elseif', 'until', 'eof'].includes(pk())) { const s = stat(); if (s) b.push(s); if (s && s.k === 'Ret') break; } depth--; return b; };
  const skip = (o, c) => { let d = 0; do { const t = pk(); if (t === 'eof') ex(c); if (t === o) d++; if (t === c) d--; i++; } while (d); };
  const type = () => { for (;;) { if (pk() === '{') skip('{', '}'); else if (pk() === '(') { skip('(', ')'); if (ck('->')) { type(); } } else if (!ck('nil') && !ck('str') && !ck('true') && !ck('false')) { ex('id'); while (ck('.')) ex('id'); if (pk() === '<') skip('<', '>'); } ck('?'); if (!ck('|') && !ck('&')) return; } };
  const nm1 = () => { const v = ex('id').v; if (ck(':')) type(); return v; }; const names = () => { const a = [nm1()]; while (ck(',')) a.push(nm1()); return a; };
  const elist = () => { const a = [expr(0)]; while (ck(',')) a.push(expr(0)); return a; };
  function fbody(self, name) {
    const line = T[i].line; ex('('); const p = self ? ['self'] : []; let va = false;
    if (!ck(')')) { do { if (ck('...')) { va = true; if (ck(':')) type(); break; } p.push(nm1()); } while (ck(',')); ex(')'); }
    if (ck(':')) type(); const b = block(); ex('end', `to close function at line ${line}`); return N('Fn', { p, va, b, n: name || 'function' }, line);
  }
  function stat() {
    const line = T[i].line;
    if (ck(';')) return null;
    if (ck('if')) { const cs = []; let c = expr(0); ex('then'); cs.push([c, block()]); let el = null; for (;;) { if (ck('elseif')) { c = expr(0); ex('then'); cs.push([c, block()]); } else if (ck('else')) { el = block(); ex('end', `to close 'if' at line ${line}`); break; } else { ex('end', `to close 'if' at line ${line}`); break; } } return N('If', { cs, el }, line); }
    if (ck('while')) { const c = expr(0); ex('do'); const b = block(); ex('end', `to close 'while' at line ${line}`); return N('While', { c, b }, line); }
    if (ck('do')) { const b = block(); ex('end'); return N('Do', { b }, line); }
    if (ck('repeat')) { const b = block(); ex('until', `to close 'repeat' at line ${line}`); return N('Rep', { b, c: expr(0) }, line); }
    if (ck('for')) {
      const v = names();
      if (v.length === 1 && ck('=')) { const a = expr(0); ex(','); const b = expr(0); const c = ck(',') ? expr(0) : null; ex('do'); const bd = block(); ex('end', `to close 'for' at line ${line}`); return N('ForN', { v: v[0], a, b, c, bd }, line); }
      ex('in'); const e = elist(); ex('do'); const bd = block(); ex('end', `to close 'for' at line ${line}`); return N('ForI', { v, e, bd }, line);
    }
    if (ck('function')) { let nm = ex('id').v, t = N('Id', { v: nm }, line), self = false; while (pk() === '.' || pk() === ':') { const m = nx().t === ':'; const k = ex('id').v; nm += '.' + k; t = N('Idx', { o: t, i: N('Str', { v: k }, line) }, line); if (m) { self = true; break; } } return N('Set', { t: [t], e: [fbody(self, nm)] }, line); }
    if (ck('local')) { if (ck('function')) { const nm = ex('id').v; return N('LFn', { n: nm, f: fbody(false, nm) }, line); } const v = names(); const e = ck('=') ? elist() : []; return N('Loc', { v, e }, line); }
    if (ck('return')) { const e = ['end', 'else', 'elseif', 'until', 'eof', ';'].includes(pk()) ? [] : elist(); ck(';'); return N('Ret', { e }, line); }
    if (pk() === 'id' && ((T[i].v === 'type' && T[i + 1].t === 'id') || (T[i].v === 'export' && T[i + 1].v === 'type'))) { if (nx().v === 'export') nx(); ex('id'); if (pk() === '<') skip('<', '>'); ex('='); type(); return null; }
    if (ck('break')) return N('Brk', {}, line);
    if (ck('continue')) return N('Cont', {}, line);
    const e = suffixed();
    if (pk() === '=' || pk() === ',') { const t = [e]; while (ck(',')) t.push(suffixed()); ex('='); for (const x of t) if (x.k !== 'Id' && x.k !== 'Idx') throw new LErr('cannot assign to this', line); return N('Set', { t, e: elist() }, line); }
    if (['+=', '-=', '*=', '/=', '..=', '//=', '%=', '^='].includes(pk())) { const op = nx().t.slice(0, -1); return N('Aug', { t: e, op, e: expr(0) }, line); }
    if (e.k !== 'Call' && e.k !== 'MCall') throw new LErr(`incomplete statement near '${T[i].v}'`, line);
    return N('Ex', { e }, line);
  }
  function suffixed() {
    const line = T[i].line; let e;
    if (ck('(')) { e = N('Par', { e: expr(0) }, line); ex(')'); } else if (pk() === 'id') e = N('Id', { v: nx().v }, line); else throw new LErr(`unexpected '${T[i].v}'`, line);
    for (;;) {
      const l = T[i].line;
      if (ck('.')) { const k = T[i]; if (k.t !== 'id' && !KW.has(k.t)) ex('id'); i++; e = N('Idx', { o: e, i: N('Str', { v: k.v }, l) }, l); }
      else if (ck('[')) { const x = expr(0); ex(']'); e = N('Idx', { o: e, i: x }, l); }
      else if (ck(':')) { const m = ex('id').v; e = N('MCall', { o: e, m, a: args() }, l); }
      else if (ck('::')) type(); else if (pk() === '(' || pk() === 'str' || pk() === 'istr' || pk() === '{') e = N('Call', { f: e, a: args() }, l);
      else return e;
    }
  }
  function args() { if (pk() === 'str') return [N('Str', { v: nx().v })]; if (pk() === 'istr') return [expr(20)]; if (pk() === '{') return [table()]; ex('('); if (ck(')')) return []; const a = elist(); ex(')'); return a; }
  function table() { const line = T[i].line; ex('{'); const a = [], h = []; while (!ck('}')) { if (ck('[')) { const k = expr(0); ex(']'); ex('='); h.push([k, expr(0)]); } else if (pk() === 'id' && T[i + 1].t === '=') { const k = nx().v; i++; h.push([N('Str', { v: k }), expr(0)]); } else a.push(expr(0)); if (!ck(',') && !ck(';')) { ex('}', `to close table at line ${line}`); break; } } return N('Tab', { a, h }, line); }
  function expr(min) {
    if (++depth > 180) throw new LErr('expression too complex', T[i].line);
    const line = T[i].line, t = pk(); let l;
    if (t === 'not' || t === '-' || t === '#') { nx(); l = N('Un', { op: t, e: expr(12) }, line); }
    else if (t === 'num') l = N('Num', { v: nx().v }, line); else if (t === 'str') { const v = nx().v; l = N('Str', { v }, line); }
    else if (t === 'nil' || t === 'true' || t === 'false') { nx(); l = N('Lit', { v: t === 'nil' ? null : t === 'true' }, line); }
    else if (t === 'istr') { const v = nx().v; l = N('Int', { p: v.map(x => { if (typeof x === 'string') return x; let a; try { a = parse('return ' + x.s); } catch (e) { throw new LErr(e.message, x.l); } if (a.length !== 1 || a[0].k !== 'Ret' || a[0].e.length !== 1) throw new LErr('put one value between { and }', x.l); return a[0].e[0]; }) }, line); }
    else if (t === '...') { nx(); l = N('Va', {}, line); } else if (t === '{') l = table(); else if (ck('function')) l = fbody(false);
    else if (ck('if')) { const c = expr(0); ex('then'); const a = expr(0); ex('else'); l = N('Cond', { c, a, b: expr(0) }, line); }
    else l = suffixed();
    for (;;) { const op = pk(), p = PREC[op]; if (!p || p[0] <= min) break; nx(); l = N('Bin', { op, a: l, b: expr(p[1]) }, line); }
    depth--; return l;
  }
  const b = block(); if (pk() !== 'eof') throw new LErr(`unexpected '${T[i].v}'`, T[i].line); return b;
}
export const truthy = v => v !== null && v !== false && v !== undefined;
export function typeOf(v) { if (v === null || v === undefined) return 'nil'; const t = typeof v; if (t === 'number' || t === 'string' || t === 'boolean') return t; if (v instanceof LTable) return 'table'; if (v instanceof LFunc || t === 'function') return 'function'; return v instanceof Host ? v.type : 'userdata'; }
export function tostr(v) { if (v === null || v === undefined) return 'nil'; if (typeof v === 'number') { if (v % 1 === 0 && Math.abs(v) < 1e15) return String(v); if (!isFinite(v)) return v !== v ? 'nan' : v > 0 ? 'inf' : '-inf'; return String(+v.toPrecision(14)); } if (typeof v === 'string') return v; if (typeof v === 'boolean') return String(v); if (v instanceof LTable) return 'table'; if (v instanceof Host) return v.str(); return 'function'; }
function num(v, l) { if (typeof v === 'number') return v; if (typeof v === 'string' && v.trim() !== '' && !isNaN(+v)) return +v; throw new LErr(`expected a number but got ${typeOf(v)}`, l); }
function bin(op, a, b, l) {
  if (op === '==') return a === b || (a instanceof Host && b instanceof Host && a.eq ? !!a.eq(b) : false);
  if (op === '~=') return !bin('==', a, b, l);
  if (op === '..') { if (a === null || b === null || a instanceof LTable || b instanceof LTable) throw new LErr(`cannot join ${typeOf(a)} with ${typeOf(b)}`, l); const s = tostr(a) + tostr(b); if (s.length > 100000) throw new LErr('string is too long', l); return s; }
  if (a instanceof Host && a.arith || b instanceof Host && b.arith) { const r = (a instanceof Host && a.arith ? a : b).arith(op, a, b); if (r !== undefined) return r; throw new LErr(`cannot use ${op} on ${typeOf(a)} and ${typeOf(b)}`, l); }
  if (op === '<' || op === '>' || op === '<=' || op === '>=') { if (typeof a !== typeof b || (typeof a !== 'number' && typeof a !== 'string')) throw new LErr(`cannot compare ${typeOf(a)} with ${typeOf(b)}`, l); return op === '<' ? a < b : op === '>' ? a > b : op === '<=' ? a <= b : a >= b; }
  if (typeof a !== 'number') { if (a === null) throw new LErr(`tried to use '${op}' on nil`, l); a = num(a, l); } if (typeof b !== 'number') { if (b === null) throw new LErr(`tried to use '${op}' on nil`, l); b = num(b, l); }
  switch (op) { case '+': return a + b; case '-': return a - b; case '*': return a * b; case '/': return a / b; case '//': return Math.floor(a / b); case '%': return a - Math.floor(a / b) * b; case '^': return Math.pow(a, b); }
}
const META = { '+': '__add', '-': '__sub', '*': '__mul', '/': '__div', '//': '__idiv', '%': '__mod', '^': '__pow', '..': '__concat', '<': '__lt', '>': '__lt', '<=': '__le', '>=': '__le' };
const BRK = { s: 1 }, CONT = { s: 2 };
export const strLib = {};
export class VM {
  constructor(onError) { this.g = new Env(null); this.threads = []; this.onError = onError || (() => { }); this.now = 0; this.steps = 0; this.depth = 0; this.maxSteps = 250000; this.cur = null; this.frame = 0; }
  def(k, v) { this.g.v.set(k, v); }
  load(src, name, extra) { const ast = parse(src); const e = new Env(this.g); if (extra) for (const k in extra) e.v.set(k, extra[k]); return this.spawnGen(this.block(ast, e), name); }
  *module(src, name) { let ast; try { ast = parse(src); } catch (e) { throw new LErr(`${name}, line ${e.line}: ${e.message}`); } const r = yield* this.block(ast, new Env(this.g)); return r && r.r ? r.r : []; }
  spawnGen(gen, name) { if (this.threads.length > 1500) throw new LErr('too many running threads'); const t = { gen, name, wake: 0, dead: false }; this.threads.push(t); this.resume(t, null); return t; }
  spawn(f, args, name) { const n = name || (this.cur && this.cur.name) || 'script'; return this.spawnGen(this.call(f, args || [], 0), n); }
  later(f, t, args) { const vm = this; return this.spawnGen((function* () { yield { wait: t }; return yield* vm.call(f, args || [], 0); })(), this.cur && this.cur.name); }
  resume(t, v) {
    if (t.dead) return; const pc = this.cur, ps = this.steps, pd = this.depth; this.cur = t; this.steps = 0; this.depth = 0;
    try { const r = t.gen.next(v); if (r.done) t.dead = true; else { t.t0 = this.now; t.wake = this.now + Math.max(0, r.value.wait || 0); t.fr = this.frame; } }
    catch (e) { t.dead = true; if (e instanceof LErr) this.onError(t.name, e.line, e.message); else if (e instanceof RangeError) this.onError(t.name, 0, 'stack overflow'); else { this.onError(t.name, 0, 'internal error: ' + e.message); console.error(e); } }
    this.cur = pc; this.steps = ps; this.depth = pd;
  }
  tick(now) { this.now = now; this.frame++; const L = this.threads; for (let i = 0, n = L.length; i < n; i++) { const t = L[i]; if (!t.dead && t.wake <= now && t.fr !== this.frame) this.resume(t, now - t.t0); } let j = 0; for (let i = 0; i < L.length; i++) if (!L[i].dead) L[j++] = L[i]; L.length = j; }
  kill(name) { for (const t of this.threads) if (t.name === name) t.dead = true; }
  index(o, k, l) {
    if (o instanceof LTable) return o.get(k);
    if (typeof k === 'string' && k in Object.prototype) return null;
    if (o instanceof Host) { try { const v = o.get(k); return v === undefined ? null : v; } catch (e) { if (e instanceof LErr && !e.line) e.line = l; throw e; } }
    if (typeof o === 'string') { return Object.prototype.hasOwnProperty.call(strLib, k) ? strLib[k] : null; }
    throw new LErr(`tried to read '${tostr(k)}' from ${typeOf(o)}`, l);
  }
  *idx(o, k, l) { for (let n = 0; n < 60; n++) { if (!(o instanceof LTable)) return this.index(o, k, l); const v = o.get(k); if (v !== null || !o.mt) return v; const h = o.mt.get('__index'); if (h === null) return null; if (h instanceof LFunc || typeof h === 'function') { const r = yield* this.call(h, [o, k], l); return r[0] ?? null; } o = h; } throw new LErr('__index goes round in circles', l); }
  *sidx(o, k, v, l) { for (let n = 0; n < 60; n++) { if (!(o instanceof LTable) || !o.mt || o.get(k) !== null) return this.setIndex(o, k, v, l); const h = o.mt.get('__newindex'); if (h === null) return this.setIndex(o, k, v, l); if (h instanceof LFunc || typeof h === 'function') { yield* this.call(h, [o, k, v], l); return; } o = h; } throw new LErr('__newindex goes round in circles', l); }
  *op(op, a, b, l) { if ((a instanceof LTable && a.mt) || (b instanceof LTable && b.mt)) { const f = (x, k) => x instanceof LTable && x.mt ? x.mt.get(k) : null, sw = op === '>' || op === '>=' , nm = META[op]; if (op === '==' || op === '~=') { if (a !== b && a instanceof LTable && b instanceof LTable) { const h = f(a, '__eq') ?? f(b, '__eq'); if (h !== null) { const r = truthy((yield* this.call(h, [a, b], l))[0]); return op === '==' ? r : !r; } } } else if (nm) { const h = f(a, nm) ?? f(b, nm); if (h !== null) { const r = (yield* this.call(h, sw ? [b, a] : [a, b], l))[0] ?? null; return '<>'.includes(op[0]) ? truthy(r) : r; } } } return bin(op, a, b, l); }
  *str(v, l) { if (v instanceof LTable && v.mt) { const h = v.mt.get('__tostring'); if (h !== null) return tostr((yield* this.call(h, [v], l))[0]); } return tostr(v); }
  setIndex(o, k, v, l) {
    if (o instanceof LTable) { try { o.set(k, v); } catch (e) { e.line = l; throw e; } return; }
    if (o instanceof Host) { if (typeof k !== 'string' || k in Object.prototype) throw new LErr('that name cannot be set', l); try { o.set(k, v); } catch (e) { if (e instanceof LErr && !e.line) e.line = l; throw e; } return; }
    throw new LErr(`tried to set '${tostr(k)}' on ${typeOf(o)}`, l);
  }
  *call(f, a, l) {
    if (f instanceof LFunc) {
      if (++this.depth > 160) throw new LErr('functions called too deeply (endless recursion?)', l);
      const e = new Env(f.e); for (let i = 0; i < f.p.length; i++) e.v.set(f.p[i], a[i] === undefined ? null : a[i]); if (f.va) e.v.set('...', a.slice(f.p.length));
      const r = yield* this.block(f.b, e); this.depth--; return r && r.r ? r.r : [];
    }
    if (typeof f === 'function') {
      try { const r = f.gen ? yield* f.gen(a, this) : f(a, this); return Array.isArray(r) ? r : [r === undefined ? null : r]; } catch (e) { if (e instanceof LErr && !e.line) e.line = l; throw e; }
    }
    if (f instanceof LTable && f.mt && f.mt.get('__call') !== null) return yield* this.call(f.mt.get('__call'), [f, ...a], l);
    throw new LErr(`tried to call ${typeOf(f)}`, l);
  }
  tickStep(l) { if (++this.steps > this.maxSteps) throw new LErr('script ran too long without wait() - add task.wait() inside the loop', l); }
  *block(b, env) {
    for (let i = 0; i < b.length; i++) {
      const s = b[i]; this.tickStep(s.line);
      switch (s.k) {
        case 'Ex': yield* this.multi(s.e, env); break;
        case 'Loc': { const v = yield* this.list(s.e, env); for (let j = 0; j < s.v.length; j++) env.v.set(s.v[j], v[j] === undefined ? null : v[j]); break; }
        case 'LFn': env.v.set(s.n, null); env.v.set(s.n, new LFunc(s.f.p, s.f.va, s.f.b, env, s.n)); break;
        case 'Set': {
          const v = yield* this.list(s.e, env);
          for (let j = 0; j < s.t.length; j++) { const t = s.t[j], x = v[j] === undefined ? null : v[j]; if (t.k === 'Id') { const e = env.find(t.v); (e && e !== this.g ? e : (e || this.topOf(env))).v.set(t.v, x); } else { const o = yield* this.ev(t.o, env); const k = yield* this.ev(t.i, env); if (o instanceof LTable && o.mt) yield* this.sidx(o, k, x, t.line); else this.setIndex(o, k, x, t.line); } } break;
        }
        case 'Aug': { const t = s.t; if (t.k === 'Id') { const v = yield* this.op(s.op, this.look(t.v, env), yield* this.ev(s.e, env), s.line); (env.find(t.v) || this.topOf(env)).v.set(t.v, v); } else if (t.k === 'Idx') { const o = yield* this.ev(t.o, env), k = yield* this.ev(t.i, env); yield* this.sidx(o, k, yield* this.op(s.op, yield* this.idx(o, k, t.line), yield* this.ev(s.e, env), s.line), t.line); } break; }
        case 'If': { let done = false; for (const [c, bd] of s.cs) if (truthy(yield* this.ev(c, env))) { const r = yield* this.block(bd, new Env(env)); if (r) return r; done = true; break; } if (!done && s.el) { const r = yield* this.block(s.el, new Env(env)); if (r) return r; } break; }
        case 'Do': { const r = yield* this.block(s.b, new Env(env)); if (r) return r; break; }
        case 'While': while (truthy(yield* this.ev(s.c, env))) { this.tickStep(s.line); const r = yield* this.block(s.b, new Env(env)); if (r === BRK) break; if (r && r !== CONT) return r; } break;
        case 'Rep': for (;;) { this.tickStep(s.line); const e = new Env(env); const r = yield* this.block(s.b, e); if (r === BRK) break; if (r && r !== CONT) return r; if (truthy(yield* this.ev(s.c, e))) break; } break;
        case 'ForN': { const a = num(yield* this.ev(s.a, env), s.line), z = num(yield* this.ev(s.b, env), s.line), st = s.c ? num(yield* this.ev(s.c, env), s.line) : 1; if (st === 0) throw new LErr("'for' step is zero", s.line); for (let x = a; st > 0 ? x <= z : x >= z; x += st) { this.tickStep(s.line); const e = new Env(env); e.v.set(s.v, x); const r = yield* this.block(s.bd, e); if (r === BRK) break; if (r && r !== CONT) return r; } break; }
        case 'ForI': {
          const L = yield* this.list(s.e, env); let it = L[0], keys = null, tb = null;
          if (it instanceof LTable) { tb = it; keys = tb.keys(); } else if (it && it.pairs) { tb = it.pairs; keys = it.ip ? null : tb.keys(); }
          let idx = 0, st = L[1] ?? null, ctl = L[2] ?? null;
          for (;;) {
            this.tickStep(s.line); let vs;
            if (tb) { if (keys) { if (idx >= keys.length) break; const k = keys[idx++]; const v = tb.get(k); if (v === null) continue; vs = [k, v]; } else { const v = tb.get(++idx); if (v === null) break; vs = [idx, v]; } }
            else { vs = yield* this.call(it, [st, ctl], s.line); if (vs[0] === null || vs[0] === undefined) break; ctl = vs[0]; }
            const e = new Env(env); for (let j = 0; j < s.v.length; j++) e.v.set(s.v[j], vs[j] === undefined ? null : vs[j]);
            const r = yield* this.block(s.bd, e); if (r === BRK) break; if (r && r !== CONT) return r;
          } break;
        }
        case 'Ret': return { r: yield* this.list(s.e, env) };
        case 'Brk': return BRK; case 'Cont': return CONT;
      }
    }
    return null;
  }
  topOf(env) { while (env.p && env.p !== this.g) env = env.p; return env; }
  look(k, env) { const e = env.find(k); return e ? e.v.get(k) : null; }
  *list(es, env) { const o = []; for (let i = 0; i < es.length; i++) { if (i === es.length - 1) { const r = yield* this.multi(es[i], env); for (const x of r) o.push(x); } else o.push(yield* this.ev(es[i], env)); } return o; }
  *multi(n, env) {
    if (n.k === 'Call') { const f = yield* this.ev(n.f, env); if (f === null) { const nm = n.f.k === 'Id' ? n.f.v : n.f.k === 'Idx' && n.f.i.k === 'Str' ? n.f.i.v : 'value'; throw new LErr(`'${nm}' does not exist, so it can't be called`, n.line); } const a = yield* this.list(n.a, env); this.tickStep(n.line); return yield* this.call(f, a, n.line); }
    if (n.k === 'MCall') { const o = yield* this.ev(n.o, env); const f = o instanceof LTable && o.mt ? yield* this.idx(o, n.m, n.line) : this.index(o, n.m, n.line); if (f === null) throw new LErr(`'${n.m}' is not a function of ${typeOf(o)}`, n.line); const a = yield* this.list(n.a, env); a.unshift(o); this.tickStep(n.line); return yield* this.call(f, a, n.line); }
    if (n.k === 'Va') return env.find('...') ? this.look('...', env) : [];
    return [yield* this.ev(n, env)];
  }
  *ev(n, env) {
    switch (n.k) {
      case 'Num': case 'Str': case 'Lit': return n.v;
      case 'Id': return this.look(n.v, env);
      case 'Idx': { const o = n.o.k === 'Id' ? this.look(n.o.v, env) : yield* this.ev(n.o, env); if (o === null && n.o.k === 'Id') throw new LErr(`'${n.o.v}' is nil, so '${n.i.k === 'Str' ? n.i.v : '?'}' can't be read from it`, n.line); const k = n.i.k === 'Str' ? n.i.v : yield* this.ev(n.i, env); return o instanceof LTable && o.mt ? yield* this.idx(o, k, n.line) : this.index(o, k, n.line); }
      case 'Bin': { const a = yield* this.ev(n.a, env); if (n.op === 'and') return truthy(a) ? yield* this.ev(n.b, env) : a; if (n.op === 'or') return truthy(a) ? a : yield* this.ev(n.b, env); const b = yield* this.ev(n.b, env); return a instanceof LTable || b instanceof LTable ? yield* this.op(n.op, a, b, n.line) : bin(n.op, a, b, n.line); }
      case 'Int': { let o = ''; for (const x of n.p) o += typeof x === 'string' ? x : yield* this.str(yield* this.ev(x, env), n.line); if (o.length > 100000) throw new LErr('string is too long', n.line); return o; }
      case 'Un': { const v = yield* this.ev(n.e, env); if (n.op === 'not') return !truthy(v); if (n.op === '#') { if (typeof v === 'string') return v.length; if (v instanceof LTable) { const h = v.mt && v.mt.get('__len'); return h ? (yield* this.call(h, [v], n.line))[0] : v.a.length; } throw new LErr(`cannot get length of ${typeOf(v)}`, n.line); } if (v instanceof Host && v.arith) return v.arith('*', v, -1); if (v instanceof LTable && v.mt && v.mt.get('__unm') !== null) return (yield* this.call(v.mt.get('__unm'), [v], n.line))[0] ?? null; return -num(v, n.line); }
      case 'Call': case 'MCall': case 'Va': { const r = yield* this.multi(n, env); return r.length ? r[0] : null; }
      case 'Par': return yield* this.ev(n.e, env);
      case 'Fn': return new LFunc(n.p, n.va, n.b, env, n.n);
      case 'Cond': return truthy(yield* this.ev(n.c, env)) ? yield* this.ev(n.a, env) : yield* this.ev(n.b, env);
      case 'Tab': { const t = new LTable(yield* this.list(n.a, env)); while (t.a.length && t.a[t.a.length - 1] === null) t.a.pop(); for (const [k, v] of n.h) { const kk = yield* this.ev(k, env); t.set(kk, yield* this.ev(v, env)); } return t; }
    }
    throw new LErr('unknown expression', n.line);
  }
}
/* Lua text patterns, like "%a+" and "(%d+)-(%d+)" */
function lpat(S, P, from) {
  const anc = P[0] === '^'; let st = 0; const cls = (c, k) => { const l = k.toLowerCase(); let r; switch (l) { case 'a': r = /[a-z]/i.test(c); break; case 'd': r = /\d/.test(c); break; case 'l': r = /[a-z]/.test(c); break; case 's': r = /\s/.test(c); break; case 'u': r = /[A-Z]/.test(c); break; case 'w': r = /[a-z0-9]/i.test(c); break; case 'x': r = /[0-9a-f]/i.test(c); break; case 'p': r = /[!-\/:-@[-`{-~]/.test(c); break; case 'c': r = c < ' '; break; default: return k === c; } return l === k ? r : !r; };
  const end = p => { if (P[p] === '%') { if (p + 1 >= P.length) throw new LErr("the pattern ends with '%'"); return p + 2; } if (P[p] === '[') { let q = p + 1; if (P[q] === '^') q++; do { if (q >= P.length) throw new LErr("the pattern is missing a ']'"); if (P[q++] === '%') q++; } while (P[q] !== ']'); return q + 1; } return p + 1; };
  const one = (s, p, e) => { if (s >= S.length) return false; const c = S[s]; if (P[p] === '.') return true; if (P[p] === '%') return cls(c, P[p + 1]); if (P[p] === '[') { let q = p + 1, neg = false; if (P[q] === '^') { neg = true; q++; } for (; q < e - 1; q++) { if (P[q] === '%') { if (cls(c, P[++q])) return !neg; } else if (P[q + 1] === '-' && q + 2 < e - 1) { if (P[q] <= c && c <= P[q + 2]) return !neg; q += 2; } else if (P[q] === c) return !neg; } return neg; } return P[p] === c; };
  const C = []; const go = (s, p) => { if (++st > 60000) throw new LErr('this pattern is too slow'); if (p >= P.length) return s; if (P[p] === '(') { if (P[p + 1] === ')') { C.push([s, -2]); const r = go(s, p + 2); if (r < 0) C.pop(); return r; } C.push([s, -1]); const r = go(s, p + 1); if (r < 0) C.pop(); return r; } if (P[p] === ')') { let i = C.length - 1; while (i >= 0 && C[i][1] !== -1) i--; if (i < 0) throw new LErr("the pattern has an extra ')'"); C[i][1] = s; const r = go(s, p + 1); if (r < 0) C[i][1] = -1; return r; } if (P[p] === '$' && p + 1 === P.length) return s === S.length ? s : -1; const e = end(p), x = P[e]; if (x === '?') { if (one(s, p, e)) { const r = go(s + 1, e + 1); if (r >= 0) return r; } return go(s, e + 1); } if (x === '*' || x === '+') { let i = 0; while (one(s + i, p, e)) i++; for (const m = x === '+' ? 1 : 0; i >= m; i--) { const r = go(s + i, e + 1); if (r >= 0) return r; } return -1; } if (x === '-') { for (let i = s; ; i++) { const r = go(i, e + 1); if (r >= 0) return r; if (!one(i, p, e)) return -1; } } return one(s, p, e) ? go(s + 1, e) : -1; };
  for (let i = Math.max(0, from); i <= S.length; i++) { C.length = 0; const e = go(i, anc ? 1 : 0); if (e >= 0) return { a: i, b: e, c: C.map(([a, b]) => b === -2 ? a + 1 : S.slice(a, b)) }; if (anc) break; } return null;
}
export function stdlib(vm, print) {
  const T = o => { const t = new LTable(); for (const k in o) t.h.set(k, o[k]); return t; };
  const n = (a, i, d) => a[i] === undefined || a[i] === null ? (d !== undefined ? d : num(null)) : num(a[i]);
  const s = (a, i) => { if (a[i] === null || a[i] === undefined) throw new LErr('expected text but got nil'); return tostr(a[i]); };
  const tb = (a, i) => { if (!(a[i] instanceof LTable)) throw new LErr(`expected a table but got ${typeOf(a[i])}`); return a[i]; };
  const G = f => { const o = () => { }; o.gen = f; return o; }; const show = p => G(function* (a, v) { const o = []; for (const x of a) o.push(yield* v.str(x, 0)); print(p + o.join(' ')); }); vm.def('print', show('')); vm.def('warn', show('⚠ '));
  vm.def('tostring', G(function* (a, v) { return [yield* v.str(a[0] ?? null, 0)]; })); vm.def('tonumber', a => { const v = a[0]; if (typeof v === 'number') return v; if (typeof v !== 'string' || v.trim() === '' || isNaN(+v)) return null; return +v; });
  vm.def('type', a => typeOf(a[0])); vm.def('typeof', a => typeOf(a[0]));
  vm.def('error', a => { throw new LErr(tostr(a[0])); }); vm.def('assert', a => { if (!truthy(a[0])) throw new LErr(a[1] ? tostr(a[1]) : 'assertion failed'); return a; });
  vm.def('pairs', a => ({ pairs: tb(a, 0) })); vm.def('ipairs', a => ({ pairs: tb(a, 0), ip: 1 }));
  const pcall = () => { }; pcall.gen = function* (a, v) { const d = v.depth; try { const r = yield* v.call(a[0], a.slice(1), 0); return [true, ...r]; } catch (e) { if (!(e instanceof LErr) || /ran too long/.test(e.message)) throw e; v.depth = d; return [false, e.message]; } }; vm.def('pcall', pcall);
  vm.def('setmetatable', a => { const t = tb(a, 0); if (t.mt && t.mt.get('__metatable') !== null) throw new LErr('this metatable is locked'); t.mt = a[1] == null ? null : tb(a, 1); return t; }); vm.def('getmetatable', a => a[0] instanceof LTable && a[0].mt ? a[0].mt.get('__metatable') ?? a[0].mt : null);
  vm.def('rawget', a => tb(a, 0).get(a[1])); vm.def('rawset', a => { tb(a, 0).set(a[1], a[2] ?? null); return a[0]; }); vm.def('rawequal', a => a[0] === a[1]); vm.def('rawlen', a => tb(a, 0).a.length); vm.def('next', a => { const t = tb(a, 0), K = t.keys(); let i = a[1] == null ? 0 : K.indexOf(a[1]) + 1; for (; i < K.length; i++) { const v = t.get(K[i]); if (v !== null) return [K[i], v]; } return null; });
  vm.def('select', a => { if (a[0] === '#') return a.length - 1; const i = n(a, 0); return i < 0 ? a.slice(i) : a.slice(i); }); vm.def('unpack', a => tb(a, 0).a.slice());
  vm.def('xpcall', G(function* (a, v) { const d = v.depth; try { return [true, ...yield* v.call(a[0], a.slice(2), 0)]; } catch (e) { if (!(e instanceof LErr) || /ran too long/.test(e.message)) throw e; v.depth = d; return [false, ...yield* v.call(a[1], [e.message], 0)]; } }));
  /* coroutines: waiting inside one makes whoever resumed it wait too */
  const co = a => { if (!(a[0] instanceof Co)) throw new LErr('expected a coroutine'); return a[0]; }, mkco = f => { if (!(f instanceof LFunc) && typeof f !== 'function') throw new LErr('a coroutine needs a function'); return new Co(f); };
  const run = function* (c, a, v) { if (c.st !== 'suspended') return [false, `cannot resume a ${c.st} coroutine`]; const p = v.co, d = v.depth; c.st = 'running'; v.co = c; v.depth = 0; try { if (!c.gen) c.gen = v.call(c.f, a, 0); let r = c.gen.next(a); for (;;) { if (r.done) { c.st = 'dead'; return [true, ...(r.value || [])]; } if (r.value.co) { c.st = 'suspended'; return [true, ...r.value.co]; } const q = v.co; v.co = p; const x = yield r.value; v.co = q; r = c.gen.next(x); } } catch (e) { c.st = 'dead'; if (!(e instanceof LErr) || /ran too long/.test(e.message)) throw e; return [false, e.message]; } finally { v.co = p; v.depth = d; } };
  vm.def('coroutine', T({ create: a => mkco(a[0]), resume: G(function* (a, v) { return yield* run(co(a), a.slice(1), v); }), yield: G(function* (a) { const r = yield { co: a }; return Array.isArray(r) ? r : []; }), status: a => co(a).st, isyieldable: (a, v) => !!v.co, running: (a, v) => v.co || null, close: a => { co(a).st = 'dead'; return true; }, wrap: a => { const c = mkco(a[0]); return G(function* (b, v) { const r = yield* run(c, b, v); if (!r[0]) throw new LErr(r[1]); return r.slice(1); }); } }));
  const wait = () => { }; wait.gen = function* (a) { const t = a[0] === undefined || a[0] === null ? 0 : num(a[0]); return [yield { wait: t }]; }; vm.def('wait', wait);
  const spawn = (a, v) => { v.spawn(a[0], a.slice(1)); }; const delay = (a, v) => { v.later(a[1], num(a[0]), a.slice(2)); };
  vm.def('spawn', spawn); vm.def('delay', delay); vm.def('task', T({ wait, spawn, delay, defer: spawn })); vm.def('tick', () => vm.now); vm.def('time', () => vm.now); vm.def('os', T({ clock: () => vm.now, time: () => Math.floor(Date.now() / 1000), date: a => { const d = new Date(a[1] == null ? Date.now() : n(a, 1) * 1000), f = a[0] == null ? '%Y-%m-%d %H:%M' : s(a, 0), z = x => String(x).padStart(2, '0'); return f.replace(/%([YmdHMSAB])/g, (_, k) => ({ Y: d.getFullYear(), m: z(d.getMonth() + 1), d: z(d.getDate()), H: z(d.getHours()), M: z(d.getMinutes()), S: z(d.getSeconds()), A: d.toLocaleDateString('en', { weekday: 'long' }), B: d.toLocaleDateString('en', { month: 'long' }) })[k]); } }));
  const B = f => a => (a.length ? a.slice(1).reduce((x, y) => f(x, num(y)), num(a[0])) : 0) >>> 0; vm.def('bit32', T({ band: B((x, y) => x & y), bor: B((x, y) => x | y), bxor: B((x, y) => x ^ y), bnot: a => ~n(a, 0) >>> 0, lshift: a => n(a, 1) > 31 ? 0 : (n(a, 0) << n(a, 1)) >>> 0, rshift: a => n(a, 1) > 31 ? 0 : (n(a, 0) >>> n(a, 1)) >>> 0 }));
  vm.def('json', T({ encode: a => { const go = (v, d) => { if (d > 20) throw new LErr('this table is nested too deeply for json'); if (v === null || typeof v === 'boolean' || typeof v === 'string') return v; if (typeof v === 'number') return Number.isFinite(v) ? v : 0; if (!(v instanceof LTable)) throw new LErr(`json can't store a ${typeOf(v)}`); if (!v.h.size) return v.a.map(x => go(x, d + 1)); const o = {}; for (const k of v.keys()) if (!(String(k) in Object.prototype)) o[tostr(k)] = go(v.get(k), d + 1); return o; }; const r = JSON.stringify(go(a[0] ?? null, 0)); if (r.length > 100000) throw new LErr('that is too big for json'); return r; }, decode: a => { let j; try { j = JSON.parse(s(a, 0)); } catch { throw new LErr('that is not valid json'); } const go = v => { if (Array.isArray(v)) return new LTable(v.map(go)); if (v && typeof v === 'object') { const t = new LTable(); for (const k in v) t.set(k, go(v[k])); return t; } return v; }; return go(j); } }));
  vm.def('Random', T({ new: a => { let q = (a[0] == null ? Math.random() * 4294967296 : n(a, 0)) >>> 0; const nx = () => { q = (q + 0x6D2B79F5) >>> 0; let t = q; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; return T({ NextNumber: b => b[1] == null ? nx() : n(b, 1) + nx() * (n(b, 2) - n(b, 1)), NextInteger: b => Math.floor(nx() * (n(b, 2) - n(b, 1) + 1)) + n(b, 1), Shuffle: b => { const L = tb(b, 1).a; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(nx() * (i + 1));[L[i], L[j]] = [L[j], L[i]]; } } }); } }));
  const M = { pi: Math.PI, huge: Infinity }; for (const f of ['abs', 'floor', 'ceil', 'sqrt', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'exp', 'sign']) M[f] = a => Math[f](n(a, 0));
  Object.assign(M, { round: a => Math.floor(n(a, 0) + .5), log: a => a[1] ? Math.log(n(a, 0)) / Math.log(n(a, 1)) : Math.log(n(a, 0)), atan2: a => Math.atan2(n(a, 0), n(a, 1)), pow: a => Math.pow(n(a, 0), n(a, 1)), rad: a => n(a, 0) * Math.PI / 180, deg: a => n(a, 0) * 180 / Math.PI, min: a => Math.min(...a.map(x => num(x))), max: a => Math.max(...a.map(x => num(x))), clamp: a => Math.min(n(a, 2), Math.max(n(a, 1), n(a, 0))), random: a => { if (a[0] == null) return Math.random(); let l = 1, h = n(a, 0); if (a[1] != null) { l = h; h = n(a, 1); } return Math.floor(Math.random() * (h - l + 1)) + l; }, fmod: a => n(a, 0) % n(a, 1), modf: a => { const x = n(a, 0), i = Math.trunc(x); return [i, x - i]; }, sinh: a => Math.sinh(n(a, 0)), cosh: a => Math.cosh(n(a, 0)), tanh: a => Math.tanh(n(a, 0)), map: a => n(a, 3) + (n(a, 0) - n(a, 1)) * (n(a, 4) - n(a, 3)) / (n(a, 2) - n(a, 1)), smoothstep: a => { const x = Math.min(1, Math.max(0, (n(a, 0) - n(a, 1)) / (n(a, 2) - n(a, 1)))); return x * x * (3 - 2 * x); }, lerp: a => n(a, 0) + (n(a, 1) - n(a, 0)) * n(a, 2), noise: a => { const P = [n(a, 0), n(a, 1, 0), n(a, 2, 0)], I = P.map(Math.floor), F = P.map((x, i) => x - I[i]), S = F.map(x => x * x * x * (x * (x * 6 - 15) + 10)); const g = (x, y, z) => { const h = Math.sin((I[0] + x) * 127.1 + (I[1] + y) * 311.7 + (I[2] + z) * 74.7) * 43758.5453, q = Math.floor((h - Math.floor(h)) * 12), X = F[0] - x, Y = F[1] - y, Z = F[2] - z; const u = q < 8 ? X : Y, v = q < 4 ? Y : q === 8 || q === 10 ? X : Z; return (q & 1 ? -u : u) + (q & 2 ? -v : v); }, L = (p, q, t) => p + (q - p) * t; return L(L(L(g(0, 0, 0), g(1, 0, 0), S[0]), L(g(0, 1, 0), g(1, 1, 0), S[0]), S[1]), L(L(g(0, 0, 1), g(1, 0, 1), S[0]), L(g(0, 1, 1), g(1, 1, 1), S[0]), S[1]), S[2]) * .7; } });
  vm.def('math', T(M));
  const S = { upper: a => s(a, 0).toUpperCase(), lower: a => s(a, 0).toLowerCase(), len: a => s(a, 0).length, reverse: a => [...s(a, 0)].reverse().join(''), rep: a => { const x = s(a, 0), c = Math.max(0, n(a, 1) | 0); if (x.length * c > 100000) throw new LErr('string is too long'); return x.repeat(c); }, sub: a => { const x = s(a, 0), L = x.length; let i = n(a, 1, 1), j = n(a, 2, -1); if (i < 0) i = Math.max(1, L + i + 1); if (i < 1) i = 1; if (j < 0) j = L + j + 1; return x.slice(i - 1, Math.max(i - 1, j)); }, find: a => { const x = s(a, 0), q = s(a, 1); let i = n(a, 2, 1); if (i < 0) i = Math.max(1, x.length + i + 1); if (truthy(a[3]) || !/[\^$*+?.([%-]/.test(q)) { const k = x.indexOf(q, i - 1); return k < 0 ? null : [k + 1, k + q.length]; } const m = lpat(x, q, i - 1); return m ? [m.a + 1, m.b, ...m.c] : null; }, match: a => { const m = lpat(s(a, 0), s(a, 1), n(a, 2, 1) - 1); return m ? m.c.length ? m.c : s(a, 0).slice(m.a, m.b) : null; }, gmatch: a => { const x = s(a, 0), q = s(a, 1); let i = 0; return () => { if (i > x.length) return null; const m = lpat(x, q, i); if (!m) { i = x.length + 1; return null; } i = m.b > m.a ? m.b : m.b + 1; return m.c.length ? m.c : x.slice(m.a, m.b); }; }, gsub: G(function* (a, v) { const x = s(a, 0), q = s(a, 1), R = a[2], max = n(a, 3, 1e9); let i = 0, o = '', c = 0; while (c < max && i <= x.length) { v.tickStep(0); const m = lpat(x, q, i); if (!m) break; o += x.slice(i, m.a); const w = x.slice(m.a, m.b), k = m.c.length ? m.c : [w]; let r; if (typeof R === 'string' || typeof R === 'number') r = tostr(R).replace(/%(.)/g, (_, d) => d === '0' ? w : /\d/.test(d) ? tostr(k[d - 1] ?? '') : d); else { r = R instanceof LTable ? R.get(k[0]) : (yield* v.call(R, k, 0))[0]; r = r === null || r === undefined || r === false ? w : tostr(r); } o += r; c++; if (m.b > m.a) i = m.b; else { o += x[m.b] ?? ''; i = m.b + 1; } if (o.length > 100000) throw new LErr('string is too long'); } return [o + x.slice(i), c]; }), trim: a => s(a, 0).trim(), startswith: a => s(a, 0).startsWith(s(a, 1)), endswith: a => s(a, 0).endsWith(s(a, 1)), split: a => new LTable(s(a, 0).split(a[1] == null ? ',' : s(a, 1))), replace: a => { const r = s(a, 0).split(s(a, 1)).join(s(a, 2)); if (r.length > 100000) throw new LErr('string is too long'); return r; }, byte: a => s(a, 0).charCodeAt(n(a, 1, 1) - 1) || null, char: a => String.fromCharCode(...a.map(x => num(x))), format: a => { let i = 1; return s(a, 0).replace(/%(0?)(\d*)(?:\.(\d+))?([dsfx%])/g, (_, z, w, p, c) => { if (c === '%') return '%'; const v = a[i++]; let o = c === 'd' ? String(Math.floor(num(v))) : c === 'f' ? num(v).toFixed(p === undefined ? 6 : Math.min(20, +p)) : c === 'x' ? Math.floor(num(v)).toString(16) : tostr(v); return o.padStart(Math.min(200, +w || 0), z ? '0' : ' '); }); } };
  Object.assign(strLib, S); vm.def('string', T(S));
  const sort = () => { }; sort.gen = function* (a, v) { const t = tb(a, 0), f = a[1]; const ms = function* (x) { if (x.length < 2) return x; const m = x.length >> 1, l = yield* ms(x.slice(0, m)), r = yield* ms(x.slice(m)), o = []; let i = 0, j = 0; while (i < l.length && j < r.length) { v.tickStep(0); const less = f ? truthy((yield* v.call(f, [r[j], l[i]], 0))[0]) : bin('<', r[j], l[i], 0); o.push(less ? r[j++] : l[i++]); } while (i < l.length) o.push(l[i++]); while (j < r.length) o.push(r[j++]); return o; }; t.a = yield* ms(t.a); return []; };
  vm.def('table', T({ insert: a => { const t = tb(a, 0); if (t.a.length > 200000) throw new LErr('table is too big'); if (a.length > 2) t.a.splice(n(a, 1) - 1, 0, a[2]); else if (a[1] != null) t.a.push(a[1]); }, remove: a => { const t = tb(a, 0); const i = n(a, 1, t.a.length); if (i < 1 || i > t.a.length) return null; return t.a.splice(i - 1, 1)[0]; }, concat: a => { const r = tb(a, 0).a.map(tostr).join(a[1] == null ? '' : s(a, 1)); if (r.length > 100000) throw new LErr('string is too long'); return r; }, find: a => { const i = tb(a, 0).a.indexOf(a[1]); return i < 0 ? null : i + 1; }, clear: a => { const t = tb(a, 0); t.a.length = 0; t.h.clear(); }, unpack: a => tb(a, 0).a.slice(), create: a => new LTable(Array(Math.min(100000, Math.max(0, n(a, 0) | 0))).fill(a[1] ?? null)), move: a => { const t = tb(a, 0), o = a[4] == null ? t : tb(a, 4), L = t.a.slice(n(a, 1) - 1, n(a, 2)); L.forEach((v, i) => o.set(n(a, 3) + i, v)); return o; }, pack: a => new LTable(a.slice()), keys: a => new LTable(tb(a, 0).keys()), foreach: G(function* (a, v) { const t = tb(a, 0); for (const k of t.keys()) yield* v.call(a[1], [k, t.get(k)], 0); }), freeze: a => tb(a, 0), clone: a => { const t = tb(a, 0), r = new LTable(t.a.slice()); for (const [k, v] of t.h) r.h.set(k, v); return r; }, sort }));
}
export { num };
