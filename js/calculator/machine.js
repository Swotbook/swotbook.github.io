/* The calculator without its picture: what each key does, and what's on the screen. js/views/calculator.js draws the keys and passes on
   what's pressed. It works the way the calculators students take into the exam do: the same keys, the same order of working out, the
   same way of giving an answer, and = again and again to repeat a sum with Ans in it.
   There's a screen for each job (a sum, a list to choose from, boxes to fill in, a grid of numbers, some results). Each has press(key)
   and html(). The top one gets the keys; AC goes back a screen. */
import { esc } from '../util.js'; import { Line, copy, draw, SPACES } from './field.js'; import { read, work, solve, isFun, CONST, CONV, LETTERS, Oops } from './work.js';
import { answer, decimal, engineering, degrees, primes, shown, text } from './show.js'; import * as M from './modes.js'; import * as X from './exact.js';

/* what goes straight into the line, and which of those carry on from the last answer */
const TYPED = new Set([...'0123456789.+−×÷(),=π°!%', 'e', '²', '³', '⁻¹', 'nCr', 'nPr', 'neg', 'Ans', 'Pre', 'Ran#', ...LETTERS]), JOINS = new Set([...'+−×÷!%', '²', '³', '⁻¹', 'nCr', 'nPr', 'pow', 'ten']);
const putsIn = k => TYPED.has(k) || isFun(k) || k in SPACES || k === 'ten' || k === '10^' || k === 'e^' || /^[kv]:/.test(k);
function type(L, k, near) {
  if (k === '10^') { L.add('1'); L.add('0'); L.add('pow'); } else if (k === 'e^') { L.add('e'); L.add('pow'); } else if (putsIn(k)) L.add(k);
  else if (k === 'left' || k === 'right') L[k](); else if (k === 'up' || k === 'down') return L.climb(k === 'up', near); else if (k === 'del') L.del(); else if (k === 'undo') L.undo(); else return false; return true;
}
const DEG = {D:'degrees', R:'radians', G:'gradians'}, num = row => row ? draw(row) : '', plain = (v, m) => draw(decimal(v, m.f));
/* every letter in a tree that stands for something (the x inside an integral or a sum doesn't) */
function letters(n, L = new Set(), not = '') { if (!n || typeof n !== 'object') return L; if (n.o === 'v') { if (n.v !== not) L.add(n.v); return L; } const own = ['int', 'sum', 'diff'].includes(n.o); for (const k of ['a', 'b', 'w', 'n', 'f']) if (n[k]?.o) letters(n[k], L, own && k === 'f' ? 'x' : not); return L; }
const some = (n, f) => !!n && typeof n === 'object' && (f(n) || ['a', 'b', 'w', 'n', 'f'].some(k => n[k]?.o && some(n[k], f)));
const trig = n => n.o === 'f' && /^(sin|cos|tan)$/.test(n.f);
/* a word about the angle setting, when a sum looks as if it wants the other one */
function remark(n, deg) {
  if (deg !== 'R' && some(n, t => (t.o === 'int' || t.o === 'diff') && some(t.f, trig))) return 'Calculus needs radians';
  if (deg === 'D' && some(n, t => trig(t) && some(t.a, a => a.o === 'n' && a.x?.length === 1 && a.x[0][3] === 1))) return 'Is this angle in radians?';
  if (deg === 'R' && some(n, t => trig(t) && t.a.o === 'n' && t.a.x && X.whole(t.a.x) !== null && X.whole(t.a.x) >= 10n)) return 'Is this angle in degrees?'; return '';
}
const head = (t, back = true) => `<p class="lc-h"><span>${t}</span>${back ? '<small>AC to go back</small>' : ''}</p>`;

/* ---------- a sum ---------- */
class Sum {
  constructor(m) { this.m = m; this.line = new Line(); this.done = null; this.err = null; this.h = null; }
  get busy() { return !this.line.empty || !!this.done; }
  press(k, near) {
    const m = this.m, L = this.line;
    if (this.err) { const at = this.err.at; this.err = null; if (k === 'ac') { L.clear(); return; } if (at) L.go(at.row, at.i); else L.load(L.row); if (['left', 'right', 'run', 'del'].includes(k)) return; }
    if (this.done) switch (k) {
      case 'sd': { const d = this.done; d.way = d.way ? '' : 'dec'; return; }
      case 'mixed': m.mixed = !m.mixed; this.done.way = ''; return;
      case 'eng': case 'engback': { const d = this.done, by = (d.way === 'eng' ? d.by : k === 'eng' ? 1 : 0) + (k === 'eng' ? -1 : 1); if (engineering(d.a.v, by)) { d.way = 'eng'; d.by = by; } return; }
      case '°': this.done.way = this.done.way === 'dms' || !degrees(this.done.a.v) ? '' : 'dms'; return;
      case 'primes': this.done.way = this.done.way === 'primes' || !primes(this.done.a) ? '' : 'primes'; return;
      case 'left': case 'del': this.done = null; L.load(L.row); return; case 'right': this.done = null; L.load(L.row, false); return;
      case 'up': case 'down': this.look(k === 'up' ? -1 : 1); return;
      case 'run': if (this.done.again) { this.done.again(); return; } break;
      case 'ac': this.done = null; L.load([]); this.h = null; return;
      default: if (putsIn(k)) { this.done = null; this.h = null; L.load(JOINS.has(k) ? ['Ans'] : []); L.past = []; }
    }
    switch (k) {
      case 'ac': L.clear(); this.h = null; return; case 'run': case 'approx': this.run(k === 'approx' ? 'dec' : ''); return;
      case 'calc': this.fill(); return; case 'solve': this.find(); return;
      case 'm+': case 'm-': if (this.run('')) { const a = this.done.a, b = m.mem.M || {x:X.ZERO, v:0}, by = k === 'm+' ? a : {x:X.neg(a.x), v:-a.v}, x = X.add(b.x, by.x); m.mem.M = {x, v:x ? X.number(x) : b.v + by.v}; m.say = k === 'm+' ? 'Added to M' : 'Taken from M'; } return;
      case 'up': case 'down': if (!L.empty && L.climb(k === 'up', near)) return; if (L.empty || this.h !== null) this.look(k === 'up' ? -1 : 1); return;
      default: if (L.empty && JOINS.has(k) && k !== '−' && m.ans) L.load(['Ans']); type(L, k, near);
    }
  }
  /* works it out. Gives true if it could */
  run(way, n) {
    const m = this.m, L = this.line; if (L.empty && !n) return false;
    try { n ||= read(L.row); const a = work(n, m.env); m.keep(a); if (a.pair) { m.mem.x = a.pair[0][1]; m.mem.y = a.pair[1][1]; } this.show(a, way, {note:remark(n, m.deg)}); m.past.push({row:copy(L.row), a:{x:a.x, v:a.v}, deg:m.deg}); if (m.past.length > 40) m.past.shift(); this.h = null; return true; }
    catch (e) { this.fail(e); return false; }
  }
  show(a, way = '', more = {}) { this.done = {a, way, ...more}; this.err = null; }
  fail(e) { if (!(e instanceof Oops)) throw e; this.err = e; this.done = null; }
  /* back and forward through the sums you've done */
  look(by) { const P = this.m.past, h = (this.h ?? (this.done ? P.length - 1 : P.length)) + by; if (!P[h]) return; this.h = h; this.line.load(copy(P[h].row)); this.show(P[h].a); }
  /* CALC: the same sum with different numbers for the letters */
  fill() {
    try { const row = this.line.row, n = read(row, {eq:true}), side = n.o === '=' ? n.b : n, L = [...letters(side)]; if (!L.length) { this.run(''); return; }
      this.m.open(new Form(this.m, 'Put in the numbers', L.map(l => ({label:l + ' =', now:this.m.mem[l]})), V => { V.forEach((v, i) => { this.m.mem[L[i]] = v; }); this.m.back(); if (this.run('', side)) this.done.again = () => this.fill(); })); } catch (e) { this.fail(e); }
  }
  /* SOLVE: closes in on the letter that makes both sides equal */
  find() {
    try { const n = read(this.line.row, {eq:true}), L = [...letters(n)]; if (!L.length) throw new Oops('Syntax ERROR', 'SOLVE needs a letter in the equation, such as x.'); const v = L.includes('x') ? 'x' : L.at(-1), others = L.filter(l => l !== v);
      this.m.open(new Form(this.m, `Solve for ${v}`, [...others.map(l => ({label:l + ' =', now:this.m.mem[l]})), {label:`Start near ${v} =`, now:this.m.mem[v] || {x:X.ZERO, v:0}}], V => { others.forEach((l, i) => { this.m.mem[l] = V[i]; }); this.m.back(); try { const a = solve(n, v, V.at(-1).v, this.m.env); this.m.mem[v] = {x:a.x, v:a.v}; this.m.keep(a); this.show(a, a.x ? '' : 'dec', {name:v, off:a.off, again:() => this.find()}); } catch (e) { this.fail(e); } })); } catch (e) { this.fail(e); }
  }
  /* what's showing as the answer, as a row */
  get out() { const d = this.done; if (!d) return null; return d.way === 'eng' ? engineering(d.a.v, d.by) : d.way === 'dms' ? degrees(d.a.v) : d.way === 'primes' ? primes(d.a) : answer(d.a, {f:this.m.f, mixed:this.m.mixed, dec:d.way === 'dec'})[0]; }
  html(rows) {
    const d = this.done, e = this.err, L = this.line, top = `<div class="lc-in">${draw(L.row, {line:d || e ? null : L, rows})}</div>`;
    if (e) return `${top}<div class="lc-err"><strong>${esc(e.kind)}</strong><span>${esc(e.say)}</span></div>`; if (!d) return top;
    const show = a => num(answer(a, {f:this.m.f, mixed:this.m.mixed, dec:d.way === 'dec'})[0]);
    return `${top}<div class="lc-out"><div>${d.a.pair ? d.a.pair.map(([n, a]) => `<span class="lc-pair"><i>${n}</i> = ${show(a)}</span>`).join('') : `${d.name ? `<span class="lc-pair"><i>${d.name}</i> = ${num(this.out)}</span><small>${d.off ? `The two sides differ by ${plain(Math.abs(d.off), this.m)}` : 'Both sides are equal'}</small>` : num(this.out)}`}</div></div>`;
  }
  get note() { return this.done?.note || ''; }
  get said() { return this.err ? `${this.err.kind}. ${this.err.say}` : this.done ? this.done.a.pair ? this.done.a.pair.map(([n, a]) => `${n} = ${text(answer(a, {f:this.m.f})[0])}`).join(', ') : text(this.out) : ''; }
}

/* ---------- a list to choose from ---------- */
class List {
  /* items: [what it says, what it does, a note, whether it's the one in use] */
  constructor(m, title, items, o = {}) { this.m = m; this.title = title; this.items = items; this.on = Math.max(0, items.findIndex(i => i[3])); this.o = o; }
  press(k) {
    const n = this.items.length; if (k === 'ac') this.m.back(); else if (k === 'down') this.on = (this.on + 1) % n; else if (k === 'up') this.on = (this.on + n - 1) % n; else if (k === 'run') this.pick(this.on);
    else if (n <= 9 && /^[1-9]$/.test(k) && +k <= n) this.pick(+k - 1);
  }
  pick(i) { const it = this.items[i]; if (!it) return; this.on = i; it[1](); }
  html() { return `${head(esc(this.title))}<ol class="lc-l${this.o.two ? ' two' : ''}">${this.items.map(([t, , note, now], i) => `<li><button type="button" data-pick="${i}"${i === this.on ? ' class="on"' : ''}${now ? ' aria-current="true"' : ''}>${this.items.length <= 9 ? `<b>${i + 1}</b>` : ''}<span>${t}</span>${note ? `<small>${note}</small>` : ''}</button></li>`).join('')}</ol>`; }
  get said() { return ''; }
}

/* ---------- boxes to fill in ---------- */
class Form {
  /* fields: [{label, now: a number to start with, row: or what's typed in it, none: it can be left empty, sum: it's a function of x, kept as typed}] */
  constructor(m, title, fields, done) { this.m = m; this.title = title; this.fields = fields.map(f => ({...f, line:new Line(f.row ? copy(f.row) : [])})); this.done = done; this.on = 0; this.err = null; }
  get line() { return this.fields[this.on].line; }
  press(k, near) {
    const F = this.fields, n = F.length, L = this.line; this.err = null;
    if (k === 'ac') { if (L.empty) this.m.back(); else L.clear(); return; } if (k === 'run' || k === 'approx') { this.next(); return; }
    if (k === 'up' || k === 'down') { if (!L.climb(k === 'up', near)) this.to((this.on + (k === 'up' ? n - 1 : 1)) % n); return; } if (L.empty && !F[this.on].sum && JOINS.has(k) && k !== '−' && this.m.ans) L.load(['Ans']); type(L, k, near);
  }
  to(i) { if (this.take(this.on) === false && i > this.on) return; this.on = i; this.line.load(this.line.row); }
  /* reads a box: its value, null if it's empty and that's allowed, or false (and it says what's wrong) */
  take(i) {
    const f = this.fields[i]; if (f.line.empty) { if (f.now || f.none) return f.now || null; this.err = new Oops('Something’s missing', `Put a number in for ${f.label.replace(/ =$/, '')}.`); return false; }
    try { const n = read(f.line.row); if (f.sum) { work(n, {...this.m.env, mem:{...this.m.mem, x:{x:null, v:1.2345}}}); return n; } const a = work(n, this.m.env); f.now = {x:a.x, v:a.v}; return f.now; } catch (e) { if (!(e instanceof Oops)) throw e; if (f.sum && e.kind === 'Math ERROR') return read(f.line.row); this.err = e; if (e.at) f.line.go(e.at.row, e.at.i); return false; }
  }
  next() { if (this.take(this.on) === false) return; if (this.on < this.fields.length - 1) { this.on++; this.line.load(this.line.row); return; } const V = []; for (let i = 0; i < this.fields.length; i++) { const v = this.take(i); if (v === false) { this.on = i; return; } V.push(v); } try { this.done(V, this.fields.map(f => copy(f.line.row))); this.on = 0; for (const f of this.fields) if (!f.sum) f.line.load([]); } catch (e) { if (!(e instanceof Oops)) throw e; this.err = e; } }
  html(rows) {
    return `${head(esc(this.title))}<div class="lc-f">${this.fields.map((f, i) => { const on = i === this.on; return `<div class="lc-r${on ? ' on' : ''}" data-field="${i}"><span>${f.html || esc(f.label).replace(/^([a-zA-Z]) =$/, '<i>$1</i> =')}</span><div class="lc-v">${f.line.empty && !on ? f.now ? plainly(f.now, this.m) : f.none ? '<small>leave empty if there isn’t one</small>' : '' : draw(f.line.row, {line:on ? f.line : null, rows:on ? rows : undefined})}${on && f.line.empty && f.now ? `<small class="was">now ${plainly(f.now, this.m)}</small>` : ''}</div></div>`; }).join('')}</div>${this.err ? `<p class="lc-n bad">${esc(this.err.say)}</p>` : ''}`;
  }
  get said() { return this.err ? this.err.say : ''; }
}
const plainly = (a, m) => num(answer(a, {f:m.f})[0]);

/* ---------- a grid of numbers ---------- */
class Grid {
  /* cols: the column names. cells: the numbers, [[a, …], …]. o: {names: of the rows, grow: more rows as you go, across: = goes along instead of down, top: html above it, empty: what an empty box counts as, done(cells), ways: [[name, what it does]]} */
  constructor(m, title, cols, cells, o) { this.m = m; this.title = title; this.cols = cols; this.cells = cells; this.o = o; this.r = 0; this.c = 0; this.line = new Line(); this.err = null; }
  get rows() { return this.cells.length; }
  press(k, near) {
    const L = this.line, C = this.cells, {grow, across} = this.o; this.err = null;
    if (k === 'ac') { if (L.empty) this.m.back(); else L.clear(); return; }
    if (k === 'run' || k === 'approx') {
      if (L.empty && !C[this.r][this.c]) { if (this.o.empty && !grow) C[this.r][this.c] = this.o.empty; else { /* = on an empty row: on to the next column, or the answers */ if (this.r && this.c < this.cols.length - 1 && !C.every(r => r[this.c + 1])) { this.c++; this.r = 0; return; } this.finish(); return; } }
      if (!this.put()) return; if (across) { if (this.c < this.cols.length - 1) this.c++; else if (this.r < this.rows - 1) { this.r++; this.c = 0; } else this.finish(); } else { this.r++; if (this.r >= C.length) { if (grow && C.length < 160) C.push(this.cols.map(() => null)); else this.finish(); } } return;
    }
    if (L.empty && ['up', 'down', 'left', 'right'].includes(k)) { if (k === 'up') this.r = Math.max(0, this.r - 1); else if (k === 'down') this.r = Math.min(this.rows - 1, this.r + 1); else if (k === 'left') this.c = Math.max(0, this.c - 1); else this.c = Math.min(this.cols.length - 1, this.c + 1); return; }
    if (k === 'up' || k === 'down') { if (!L.climb(k === 'up', near) && this.put()) this.press(k); return; }
    if (k === 'del' && L.empty) { if (grow && C[this.r].some(a => a) && C.length > 1) { C.splice(this.r, 1); if (!C.at(-1).every(a => !a)) C.push(this.cols.map(() => null)); this.r = Math.min(this.r, C.length - 1); } else C[this.r][this.c] = null; return; } if (k === 'optn') { this.finish(); return; } type(L, k, near);
  }
  /* puts what's typed in its box */
  put() { const L = this.line; if (L.empty) return true; try { const a = work(read(L.row), this.m.env); this.cells[this.r][this.c] = {x:a.x, v:a.v}; L.load([]); return true; } catch (e) { if (!(e instanceof Oops)) throw e; this.err = e; if (e.at) L.go(e.at.row, e.at.i); return false; } }
  go(r, c) { if (!this.put()) return; this.r = r; this.c = c; }
  finish() { if (!this.put()) return; try { this.o.done(this.cells); } catch (e) { if (!(e instanceof Oops)) throw e; this.err = e; } }
  html(rows) {
    const now = this.cells[this.r]?.[this.c];
    return `${head(esc(this.title))}${this.o.top || ''}<div class="lc-g"><table><thead><tr><td></td>${this.cols.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${this.cells.map((r, i) => `<tr><th scope="row">${this.o.names ? this.o.names[i] : i + 1}</th>${r.map((a, j) => `<td data-cell="${i},${j}"${i === this.r && j === this.c ? ' class="on"' : ''}>${a ? draw(decimal(a.v, this.m.f)) : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <div class="lc-e">${this.line.empty && now ? plainly(now, this.m) : draw(this.line.row, {line:this.line, rows})}</div>${this.err ? `<p class="lc-n bad">${esc(this.err.say)}</p>` : ''}<p class="lc-b"><button type="button" data-press="optn">${this.o.go || 'Work it out'}</button></p>`;
  }
  get said() { return this.err ? this.err.say : ''; }
}

/* ---------- some results ---------- */
class Results {
  /* L: [[name, a number or {text}]]. o: {ways: more to do from here, [[name, what]], top, again: what = does} */
  constructor(m, title, L, o = {}) { this.m = m; this.title = title; this.L = L; this.o = o; this.on = 0; this.dec = !!o.dec; this.set(); }
  get now() { const a = this.L[this.on]?.[1]; return a && a.v !== undefined ? a : null; }
  set() { if (this.now) this.m.keep(this.now, false); }
  press(k) { const n = this.L.length; if (k === 'ac') this.m.back(); else if (k === 'up' || k === 'down') { this.on = (this.on + (k === 'up' ? n - 1 : 1)) % n; this.set(); } else if (k === 'sd') this.dec = !this.dec; else if (k === 'run') (this.o.again || (() => this.m.back()))(); else if (k === 'optn' && this.o.ways) this.m.open(new List(this.m, this.title, this.o.ways)); else if (putsIn(k) || k === 'calc') { this.m.home(); this.m.top.press(k); } }
  pick(i) { this.on = i; this.set(); }
  html() { return `${head(esc(this.title))}${this.o.top || ''}<div class="lc-s">${this.L.map(([n, a], i) => `<button type="button" data-pick="${i}"${i === this.on ? ' class="on"' : ''}><span>${n}</span><b>${a === null || a === undefined ? 'none' : a.text !== undefined ? esc(a.text) : a.im ? complex(a, this.m, this.dec) : num(answer(a, {f:this.m.f, mixed:this.m.mixed, dec:this.dec})[0])}</b></button>`).join('')}</div>${this.o.ways ? `<p class="lc-b">${this.o.ways.map(([t], i) => `<button type="button" data-way="${i}">${t}</button>`).join('')}</p>` : ''}`; }
  get out() { return this.now && answer(this.now, {f:this.m.f, mixed:this.m.mixed, dec:this.dec})[0]; }
  get said() { const r = this.L[this.on]; return r?.[1] ? `${r[0].replace(/<[^>]+>/g, '')} ${r[1].text ?? (this.out ? text(this.out) : '')}` : ''; }
}
/* a row as text with each √ of it spelt out is too long for a narrow screen, so a + bi goes on one line */
function complex(z, m, dec) { const o = {f:m.f, dec}, size = {x:z.im.v < 0 ? X.neg(z.im.x) : z.im.x, v:Math.abs(z.im.v)}, one = size.v === 1; return `${z.re.v === 0 ? z.im.v < 0 ? '−' : '' : `${num(answer(z.re, o)[0])} ${z.im.v < 0 ? '−' : '+'} `}${one ? '' : num(answer(size, o)[0])}<i>i</i>`; }

/* ---------- a table of values to look down ---------- */
class Table {
  /* f: how each column's numbers show, if it isn't the usual way. The one you're on shows in full underneath */
  constructor(m, title, cols, rows, f = []) { this.m = m; this.title = title; this.cols = cols; this.rows = rows; this.f = f; this.r = 0; this.c = 1; this.set(); }
  get now() { return this.rows[this.r]?.[this.c] || null; }
  set() { if (this.now) this.m.keep(this.now, false); }
  press(k) { const n = this.rows.length; if (k === 'ac' || k === 'run') { this.m.back(); return; } if (k === 'up') this.r = (this.r + n - 1) % n; else if (k === 'down') this.r = (this.r + 1) % n; else if (k === 'left') this.c = Math.max(0, this.c - 1); else if (k === 'right') this.c = Math.min(this.cols.length - 1, this.c + 1); else return; this.set(); }
  go(r, c) { this.r = r; this.c = c; this.set(); }
  html() { return `${head(esc(this.title))}<div class="lc-g see"><table><thead><tr>${this.cols.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${this.rows.map((r, i) => `<tr>${r.map((a, j) => `<td data-cell="${i},${j}"${i === this.r && j === this.c ? ' class="on"' : ''}>${a ? draw(decimal(a.v, this.f[j] || this.m.f)) : '<small>none</small>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="lc-e">${this.now ? plainly(this.now, this.m) : ''}</div>`; }
  get out() { return this.now && answer(this.now, {f:this.m.f})[0]; } get said() { return this.out ? text(this.out) : ''; }
}

/* ---------- the whole thing ---------- */
const packed = a => a && {v:a.v, ...a.x ? {x:a.x.map(p => [String(p[0]), String(p[1]), String(p[2]), p[3]])} : {}}, unpacked = a => a && Number.isFinite(a.v) ? {v:a.v, x:Array.isArray(a.x) ? a.x.map(p => [BigInt(p[0]), BigInt(p[1]), BigInt(p[2]), p[3]]) : null} : null;
const SETS = [['N1', 'Standard form below 0.01'], ['N2', 'Standard form only for very small numbers'], ['F', 'A set number of decimal places'], ['S', 'Standard form, with a set number of figures']];
export class Machine {
  constructor(saved = {}) {
    this.deg = DEG[saved.deg] ? saved.deg : 'D'; this.f = /^(N[12]|F\d|S\d|S10)$/.test(saved.f) ? saved.f : 'N1'; this.mixed = !!saved.mixed; this.mem = {}; this.ans = null; this.pre = null; this.past = []; this.shift = this.alpha = false; this.storing = false; this.say = ''; this.data = saved.data && typeof saved.data === 'object' ? saved.data : {};
    try { for (const l of LETTERS) { const a = unpacked(saved.mem?.[l]); if (a) this.mem[l] = a; } this.ans = unpacked(saved.ans); this.pre = unpacked(saved.pre); for (const p of saved.past || []) { read(p.row); this.past.push({row:p.row, a:unpacked(p.a)}); } } catch (e) { this.past = []; }
    this.stack = [new Sum(this)];
  }
  /* what to keep for next time */
  get saved() { return {deg:this.deg, f:this.f, ...this.mixed ? {mixed:true} : {}, mem:Object.fromEntries(Object.entries(this.mem).map(([l, a]) => [l, packed(a)])), ans:packed(this.ans), pre:packed(this.pre), past:this.past.slice(-20).map(p => ({row:p.row, a:packed(p.a)})), data:this.data}; }
  get env() { return {deg:this.deg, mem:this.mem, ans:this.ans, pre:this.pre, round:a => shown(a, this.f)}; }
  get top() { return this.stack.at(-1); }
  get sum() { return this.stack[0]; }
  /* the last answer, which is what Ans means. After a sum, the one before it becomes PreAns */
  keep(a, on = true) { if (on) this.pre = this.ans; this.ans = {x:a.x, v:a.v}; }
  open(s) { this.stack.push(s); } back() { if (this.stack.length > 1) this.stack.pop(); } home() { this.stack.length = 1; }

  /* k: a key's own job, or what it does with SHIFT or ALPHA (js/calculator/keys.js has the list). near: see Line.climb */
  press(k, near) {
    this.say = '';
    if (k === 'shift') { this.shift = !this.shift; this.alpha = false; return; } if (k === 'alpha') { this.alpha = !this.alpha; this.shift = false; return; } this.shift = this.alpha = false;
    if (this.storing) { this.storing = false; if (LETTERS.includes(k)) { this.store(k); return; } if (k === 'ac' || k === 'sto') return; }
    switch (k) {
      case 'sto': if (this.stack.length === 1 && !this.sum.done && !this.sum.line.empty && !this.sum.run('')) return; if (!this.ans) return; this.storing = true; return;
      case 'menu': this.menu(); return; case 'setup': this.setup(); return; case 'const': this.choose('Constants', CONST, 'k:', c => `<i>${c.s.replace(/_(.+)$/, '<sub>$1</sub>')}</i>`, c => c.n); return;
      case 'conv': this.choose('Change the units', CONV, 'v:', c => esc(c.s), () => ''); return; case 'recall': this.recall(); return; case 'deg': this.deg = {D:'R', R:'G', G:'D'}[this.deg]; this.say = `Angles are in ${DEG[this.deg]}`; this.fresh(); return;
      case 'reset': this.open(new List(this, 'What should it clear?', [['Keep everything', () => this.back()], ['Clear the letters, Ans and the sums you’ve done', () => { this.mem = {}; this.ans = this.pre = null; this.past = []; this.data = {}; this.home(); this.sum.press('ac'); this.say = 'Cleared'; }]])); return;
      case 'optn': if (this.stack.length === 1) { this.more(); return; }
    }
    this.top.press(k, near);
  }
  /* after changing a setting, an answer that's showing is worked out again with it */
  fresh() { const s = this.sum; if (this.stack.length === 1 && s.done && !s.done.name && !s.line.empty) { const ans = this.ans, pre = this.pre; this.ans = this.pre; this.past.pop(); s.run(s.done.way); if (s.err) { this.ans = ans; this.pre = pre; } } }
  store(l) { this.mem[l] = this.ans; this.say = `${text(answer(this.ans, {f:this.f})[0])} is kept in ${l}`; }
  /* a piece chosen from a list goes into the sum that was being typed */
  insert(t) { this.back(); const s = this.top; if (s.line || s instanceof Sum) s.press(t); else { this.home(); this.sum.press(t); } }
  choose(title, all, mark, name, note) { this.open(new List(this, title, Object.entries(all).map(([id, c]) => [name(c), () => this.insert(mark + id), note(c)]), {})); }
  recall() { const L = LETTERS.filter(l => this.mem[l]); this.open(new List(this, L.length ? 'What’s in each letter' : 'Nothing’s kept in a letter yet', L.length ? L.map(l => [`<i>${l}</i>`, () => this.insert(l), plainly(this.mem[l], this)]) : [['Back', () => this.back()], ['How do I keep a number?', () => { this.back(); this.say = 'Press STO, then a key with a letter on it'; }]])); }
  more() { const f = (t, k = t) => [esc(t), () => this.insert(k)]; this.open(new List(this, 'More', [['sinh, cosh and tanh', () => { this.back(); this.open(new List(this, 'sinh, cosh and tanh', [f('sinh', 'sinh('), f('cosh', 'cosh('), f('tanh', 'tanh('), f('sinh⁻¹', 'asinh('), f('cosh⁻¹', 'acosh('), f('tanh⁻¹', 'atanh(')])); }], ['Highest common factor', () => this.insert('GCD('), 'GCD'], ['Lowest common multiple', () => this.insert('LCM('), 'LCM'], ['Just the whole number part', () => this.insert('Int('), 'Int'], ['A random whole number', () => this.insert('RanInt('), 'RanInt'], ['Constants', () => { this.back(); this.press('const'); }], ['Change the units', () => { this.back(); this.press('conv'); }]])); }

  menu() {
    this.home(); this.open(new List(this, 'Menu', [['Calculate', () => this.home(), 'sums, calculus, SOLVE', this.stack.length === 1], ['Statistics', () => this.stats(), 'mean, σ, best fit'], ['Distributions', () => this.dists(), 'normal, binomial'], ['Equations', () => this.equations(), 'and simultaneous'], ['Table', () => this.table(), 'values of f(x)'], ['Settings', () => this.setup(), `angles in ${DEG[this.deg]}`]], {two:true}));
  }
  setup() {
    const ask = (t, most, go) => this.open(new Form(this, t, [{label:'How many'}], ([n]) => { if (!Number.isInteger(n.v) || n.v < (most === 10 ? 1 : 0) || n.v > most) throw new Oops('', `Pick a whole number from ${most === 10 ? 1 : 0} to ${most}.`); go(n.v); })), set = f => { this.f = f; this.home(); this.fresh(); this.say = 'Answers will show that way'; };
    this.open(new List(this, 'Settings', [...Object.entries(DEG).map(([d, n]) => [`Angles in ${n}`, () => { this.deg = d; this.home(); this.fresh(); this.say = `Angles are in ${n}`; }, d, this.deg === d]), ...SETS.map(([f, n]) => [n, () => f === 'F' ? ask(n, 9, k => set('F' + k)) : f === 'S' ? ask(n, 10, k => set('S' + k)) : set(f), {N1:'Norm 1', N2:'Norm 2', F:'Fix', S:'Sci'}[f], f[0] === 'N' ? this.f === f : this.f[0] === f]), [this.mixed ? 'Fractions as 5/2' : 'Fractions as 2 1/2', () => { this.mixed = !this.mixed; this.home(); }, '']]));
  }

  /* ---------- statistics ---------- */
  stats() {
    const go = (kind, cols, title) => { const D = this.data.stats?.[cols.length + (kind === 'f' ? 'f' : '')] || [], blank = () => cols.map(() => null), cells = D.map(r => r.map(a => unpacked(a))); cells.push(blank());
      const g = new Grid(this, title, cols, cells, {grow:true, done:C => { const L = C.filter(r => r[0] && (kind === 'x' || kind === 'f' || r[1])); if (kind !== 'x' && kind !== 'f' && C.some(r => !r[0] !== !r[1])) throw new Oops('', 'Every x needs a y beside it.'); (this.data.stats ||= {})[cols.length + (kind === 'f' ? 'f' : '')] = L.map(r => r.map(a => packed(a))); this[kind === 'x' || kind === 'f' ? 'one' : 'two'](L, kind); }}); g.r = cells.length - 1; this.open(g); };
    this.open(new List(this, 'Statistics', [['One list of numbers', () => go('x', ['<i>x</i>'], 'One list of numbers'), 'x̄, σ, quartiles'], ['Numbers and frequencies', () => go('f', ['<i>x</i>', '<i>f</i>'], 'Numbers and frequencies'), 'x̄, σ, quartiles'], ['<i>y</i> = <i>a</i> + <i>bx</i>', () => go('line', ['<i>x</i>', '<i>y</i>'], 'Pairs of numbers'), 'line of best fit, r'], ['<i>y</i> = <i>ab<sup>x</sup></i>', () => go('expo', ['<i>x</i>', '<i>y</i>'], 'Pairs of numbers')], ['<i>y</i> = <i>ax<sup>b</sup></i>', () => go('power', ['<i>x</i>', '<i>y</i>'], 'Pairs of numbers')], ['<i>y</i> = <i>a</i> + <i>bx</i> + <i>cx</i>²', () => go('quad', ['<i>x</i>', '<i>y</i>'], 'Pairs of numbers')]]));
  }
  one(L) { const s = M.oneVar(L.map(([x, f]) => [x.v, f ? f.v : 1])), n = v => v === null || v === undefined ? null : M.num(v); this.open(new Results(this, 'Your numbers', [['Mean <i>x̄</i>', n(s.mean)], ['Standard deviation σ', n(s.sd)], ['Sample standard deviation <i>s</i>', n(s.s)], ['Variance σ²', n(s.var)], ['<i>n</i>', n(s.n)], ['Σ<i>x</i>', n(s.sx)], ['Σ<i>x</i>²', n(s.sxx)], ['Smallest', n(s.min)], ['Lower quartile Q₁', n(s.q1)], ['Median', n(s.med)], ['Upper quartile Q₃', n(s.q3)], ['Biggest', n(s.max)]], {dec:true})); }
  two(L, kind) {
    const P = L.map(([x, y]) => [x.v, y.v]), t = M.twoVar(P), f = M.fit(P, kind), n = v => v === null || v === undefined ? null : M.num(v);
    const from = (title, label, go) => this.open(new Form(this, title, [{label}], ([a]) => { const v = go(a.v); if (!Number.isFinite(v)) throw new Oops('', 'There’s no value for that.'); this.back(); this.open(new Results(this, title, [[label === 'x =' ? '<i>y</i>' : '<i>x</i>', n(v)]], {dec:true})); }));
    this.open(new Results(this, {line:'Line of best fit', expo:'Curve of best fit', power:'Curve of best fit', quad:'Curve of best fit'}[kind], [['<i>a</i>', n(f.a)], ['<i>b</i>', n(f.b)], ...kind === 'quad' ? [['<i>c</i>', n(f.c)]] : [['Correlation <i>r</i>', n(f.r)]], ['Mean of <i>x</i>', n(t.mx)], ['Mean of <i>y</i>', n(t.my)], ['σ of <i>x</i>', n(t.sdx)], ['σ of <i>y</i>', n(t.sdy)], ['<i>s</i> of <i>x</i>', n(t.ssx)], ['<i>s</i> of <i>y</i>', n(t.ssy)], ['<i>n</i>', n(t.n)], ['Σ<i>x</i>', n(t.sx)], ['Σ<i>x</i>²', n(t.sxx)], ['Σ<i>y</i>', n(t.sy)], ['Σ<i>y</i>²', n(t.syy)], ['Σ<i>xy</i>', n(t.sxy)], ['<i>S<sub>xx</sub></i>', n(t.Sxx)], ['<i>S<sub>yy</sub></i>', n(t.Syy)], ['<i>S<sub>xy</sub></i>', n(t.Sxy)]], {dec:true, ways:[['<i>y</i> from <i>x</i>', () => from('Find y from x', 'x =', f.y)], ...f.x ? [['<i>x</i> from <i>y</i>', () => from('Find x from y', 'y =', f.x)]] : []]}));
  }

  /* ---------- distributions ---------- */
  dists() {
    const D = this.data.dist ||= {}, was = (k, l) => unpacked(D[k]?.[l]) || undefined, one = M.num(1), nil = M.num(0);
    const ask = (k, title, fields, name, go) => { const first = F => this.open(new Form(this, title, F, V => { D[k] = Object.fromEntries(V.map((v, i) => [fields[i][0], packed(v)])); const v = go(...V.map(a => a.v)); this.open(new Results(this, title, [[name, {x:null, v}]], {dec:true})); })); first(fields.map(([l, d, h]) => ({label:l + ' =', html:h && h + ' =', now:was(k, l) || d}))); };
    const whole = (n, p) => { if (!Number.isInteger(n) || n < 1) throw new Oops('', 'n has to be a whole number.'); if (!(p >= 0 && p <= 1)) throw new Oops('', 'p has to be between 0 and 1.'); if (n > 400) throw new Oops('', 'That’s too many rows. Use P(a ≤ X ≤ b) instead.'); };
    this.open(new List(this, 'Distributions', [
      ['Normal: P(<i>a</i> &lt; <i>X</i> &lt; <i>b</i>)', () => ask('ncd', 'Normal', [['a', undefined, 'Lower <i>a</i>'], ['b', undefined, 'Upper <i>b</i>'], ['σ', one], ['μ', nil]], 'P', (a, b, s, m) => M.normalCD(a, b, m, s)), 'Normal CD'],
      ['Normal: <i>x</i> from the area', () => ask('inv', 'Inverse normal', [['Area'], ['σ', one], ['μ', nil]], '<i>x</i>', (p, s, m) => M.normalInv(p, m, s)), 'Inverse'],
      ['Binomial: P(<i>X</i> = <i>x</i>)', () => ask('bpd', 'Binomial', [['x', undefined, '<i>x</i>'], ['n', undefined, '<i>n</i>'], ['p', undefined, '<i>p</i>']], 'P', (x, n, p) => M.binomPD(x, n, p)), 'Binomial PD'],
      ['Binomial: P(<i>a</i> ≤ <i>X</i> ≤ <i>b</i>)', () => ask('bcd', 'Binomial', [['a', nil, 'Lower <i>a</i>'], ['b', undefined, 'Upper <i>b</i>'], ['n', undefined, '<i>n</i>'], ['p', undefined, '<i>p</i>']], 'P', (a, b, n, p) => M.binomCD(a, b, n, p)), 'Binomial CD'],
      ['Binomial: a table of them all', () => this.open(new Form(this, 'Binomial table', [{label:'n =', html:'<i>n</i> =', now:was('bcd', 'n')}, {label:'p =', html:'<i>p</i> =', now:was('bcd', 'p')}], ([n, p]) => { whole(n.v, p.v); let t = 0; this.open(new Table(this, `B(${n.v}, ${text(answer(p, {f:this.f, dec:true})[0])})`, ['<i>x</i>', 'P(<i>X</i> = <i>x</i>)', 'P(<i>X</i> ≤ <i>x</i>)'], Array.from({length:n.v + 1}, (_, x) => { const q = M.binomPD(x, n.v, p.v); t = x === n.v ? 1 : M.binomCD(0, x, n.v, p.v); return [M.num(x), {x:null, v:q}, {x:null, v:t}]; }), ['', 'F4', 'F4'])); })), 'critical regions'],
      ['Poisson: P(<i>X</i> = <i>x</i>)', () => ask('ppd', 'Poisson', [['x', undefined, '<i>x</i>'], ['λ']], 'P', (x, l) => M.poissonPD(x, l)), 'Poisson PD'],
      ['Poisson: P(<i>a</i> ≤ <i>X</i> ≤ <i>b</i>)', () => ask('pcd', 'Poisson', [['a', nil, 'Lower <i>a</i>'], ['b', undefined, 'Upper <i>b</i>'], ['λ']], 'P', (a, b, l) => M.poissonCD(a, b, l)), 'Poisson CD'],
      ['Normal: height of the curve', () => ask('npd', 'Normal', [['x', undefined, '<i>x</i>'], ['σ', one], ['μ', nil]], 'Height', (x, s, m) => M.normalPD(x, m, s)), 'Normal PD']]));
  }

  /* ---------- equations ---------- */
  equations() {
    const sim = n => { const V = ['x', 'y', 'z', 't'].slice(0, n); this.open(new Grid(this, `${n} unknowns`, [...V.map(v => `<i>${v}</i>`), '='], V.map(() => Array(n + 1).fill(null)), {across:true, empty:M.num(0), names:V.map((_, i) => i + 1), go:'Solve', done:C => { const r = M.linear(C.map(r => r.map(a => a || M.num(0)))); this.open(new Results(this, `${n} unknowns`, r.v ? r.v.map((a, i) => [`<i>${V[i]}</i>`, a]) : [['', {text:r.none ? 'There’s no answer that fits them all.' : 'There are infinitely many answers.'}]])); }})); };
    const pol = n => { const V = ['a', 'b', 'c', 'd', 'e'].slice(0, n + 1), up = ['', '', '²', '³', '⁴'], eq = V.map((v, i) => `<i>${v}</i>${n - i ? `<i>x</i>${up[n - i]}` : ''}`).join(' + ') + ' = 0';
      this.open(new Grid(this, {2:'Quadratic', 3:'Cubic', 4:'Quartic'}[n], V.map(v => `<i>${v}</i>`), [Array(n + 1).fill(null)], {across:true, empty:M.num(0), names:[''], go:'Solve', top:`<p class="lc-q">${eq}</p>`, done:([c]) => { c = c.map(a => a || M.num(0)); const r = M.poly(c), L = []; r.forEach((a, i) => { if (!r.slice(0, i).some(b => !a.im && !b.im && Math.abs(a.v - b.v) < 1e-12 * Math.max(1, Math.abs(a.v)))) L.push(a); }); const t = n === 2 && M.turning(c);
        this.open(new Results(this, {2:'Quadratic', 3:'Cubic', 4:'Quartic'}[n], [...L.map((a, i) => [L.length > 1 ? `<i>x</i><sub>${i + 1}</sub>` : `<i>x</i> (${n} times over)`, a]), ...t ? [[`<i>x</i> at the ${t.low ? 'minimum' : 'maximum'}`, t.x], [`<i>y</i> at the ${t.low ? 'minimum' : 'maximum'}`, t.y]] : []])); }})); };
    this.open(new List(this, 'Equations', [['<i>ax</i>² + <i>bx</i> + <i>c</i> = 0', () => pol(2), 'quadratic'], ['<i>ax</i>³ + <i>bx</i>² + <i>cx</i> + <i>d</i> = 0', () => pol(3), 'cubic'], ['<i>ax</i>⁴ + <i>bx</i>³ + … = 0', () => pol(4), 'quartic'], ['Two unknowns', () => sim(2), 'simultaneous'], ['Three unknowns', () => sim(3), 'simultaneous'], ['Four unknowns', () => sim(4), 'simultaneous']]));
  }

  /* ---------- a table of a function ---------- */
  table() {
    const D = this.data.table ||= {}, row = r => { try { if (r?.length) read(r); return r; } catch (e) { return []; } };
    this.open(new Form(this, 'Table', [{label:'f(x) =', html:'<i>f</i>(<i>x</i>) =', row:row(D.f), sum:true}, {label:'g(x) =', html:'<i>g</i>(<i>x</i>) =', row:row(D.g), sum:true, none:true}, {label:'Start', now:unpacked(D.from) || M.num(1)}, {label:'End', now:unpacked(D.to) || M.num(5)}, {label:'Step', now:unpacked(D.by) || M.num(1)}], ([f, g, a, b, s], R) => {
      const xs = M.steps(a, b, s), at = (n, x) => { try { const v = work(n, {...this.env, mem:{...this.mem, x}}); return {x:v.x, v:v.v}; } catch (e) { if (e instanceof Oops) return null; throw e; } };
      Object.assign(D, {f:R[0], g:R[1], from:packed(a), to:packed(b), by:packed(s)}); this.open(new Table(this, 'Table', ['<i>x</i>', '<i>f</i>(<i>x</i>)', ...g ? ['<i>g</i>(<i>x</i>)'] : []], xs.map(x => [x, at(f, x), ...g ? [at(g, x)] : []]))); }));
  }
}
