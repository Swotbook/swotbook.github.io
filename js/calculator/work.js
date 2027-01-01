/* Reads a sum set out the way it is on the calculator's screen, and works it out.
   A sum is a row: a list of pieces. Most are short words: '7', '.', '+', '×', '(', 'π', 'x', 'Ans', 'sin(', '²'. The ones with spaces to
   fill in are objects, and each space is a row of its own:
     {t:'frac', a, b}  {t:'mix', w, a, b}  {t:'root', a}  {t:'cbrt', a}  {t:'nroot', n, a}  {t:'pow', a}  {t:'E', a} (×10 to the a)
     {t:'logb', b, a}  {t:'abs', a}  {t:'int', f, a, b}  {t:'diff', f, a}  {t:'sum', f, a, b}
   read(row) gives a tree, and work(tree, E) its value: {v: the decimal, x: the exact number if there is one (js/calculator/exact.js)}.
   Neither ever runs what was typed as code. E is what the calculator knows: {deg: 'D', 'R' or 'G', ans, pre, mem: {A, B, … x, y, z, M}}.
   Anything that can't be worked out throws an Oops, with what to say about it. What goes before what follows the real ones: 1 ÷ 2π is
   1 ÷ (2π), and −3² is −9. */
import * as X from './exact.js';

export class Oops extends Error { constructor(kind, say, at) { super(say); this.kind = kind; this.say = say; this.at = at; } }
const no = say => { throw new Oops('Math ERROR', say); };

/* ---------- things it can name ---------- */
/* constants, from CODATA 2018. s: how it's written, with _ before what goes below the line */
export const CONST = {
  c:{s:'c', n:'Speed of light in a vacuum', v:'299792458', u:'m s⁻¹'}, h:{s:'h', n:'The Planck constant', v:'6.62607015e-34', u:'J s'}, qe:{s:'e', n:'Charge on a proton (size of an electron’s)', v:'1.602176634e-19', u:'C'},
  me:{s:'m_e', n:'Mass of an electron', v:'9.1093837015e-31', u:'kg'}, mp:{s:'m_p', n:'Mass of a proton', v:'1.67262192369e-27', u:'kg'}, mn:{s:'m_n', n:'Mass of a neutron', v:'1.67492749804e-27', u:'kg'}, u:{s:'u', n:'Atomic mass unit', v:'1.6605390666e-27', u:'kg'},
  g:{s:'g', n:'Acceleration of free fall', v:'9.80665', u:'m s⁻²'}, G:{s:'G', n:'Gravitational constant', v:'6.6743e-11', u:'N m² kg⁻²'}, e0:{s:'ε_0', n:'Permittivity of free space', v:'8.8541878128e-12', u:'F m⁻¹'}, m0:{s:'μ_0', n:'Permeability of free space', v:'1.25663706212e-6', u:'H m⁻¹'},
  NA:{s:'N_A', n:'The Avogadro constant', v:'6.02214076e23', u:'mol⁻¹'}, R:{s:'R', n:'Molar gas constant', v:'8.314462618', u:'J K⁻¹ mol⁻¹'}, k:{s:'k', n:'The Boltzmann constant', v:'1.380649e-23', u:'J K⁻¹'}, F:{s:'F', n:'The Faraday constant', v:'96485.33212', u:'C mol⁻¹'},
  sb:{s:'σ', n:'The Stefan constant', v:'5.670374419e-8', u:'W m⁻² K⁻⁴'}, wien:{s:'b', n:'The Wien constant', v:'2.897771955e-3', u:'m K'},
};
/* changing units. by: what to multiply by. [what it says, what it's for, by] */
const J = ['1.602176634', -19], pair = (s, a, b, by) => [[`${a}▸${b}`, `${s}: ${a} to ${b}`, by, 1], [`${b}▸${a}`, `${s}: ${b} to ${a}`, by, -1]];
export const CONV = Object.fromEntries([...pair('Speed', 'km/h', 'm/s', ['1', 0, '3.6']), ...pair('Energy', 'eV', 'J', J), ...pair('Energy', 'kWh', 'J', ['3.6', 6]), ...pair('Mass', 'u', 'kg', ['1.6605390666', -27]), ...pair('Distance', 'ly', 'm', ['9.4607304725808', 15]), ...pair('Distance', 'pc', 'm', ['3.0856775814913673', 16]), ...pair('Distance', 'AU', 'm', ['1.495978707', 11]), ...pair('Time', 'day', 's', ['8.64', 4])].map(([s, n, by, way], i) => ['c' + i, {s, n, by, way}]));
export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'M', 'x', 'y', 'z'];
const isLetter = t => LETTERS.includes(t), digit = t => typeof t === 'string' && /^[\d.]$/.test(t);
const FUN = {'sin(':1, 'cos(':1, 'tan(':1, 'asin(':1, 'acos(':1, 'atan(':1, 'sinh(':1, 'cosh(':1, 'tanh(':1, 'asinh(':1, 'acosh(':1, 'atanh(':1, 'ln(':1, 'log(':2, 'Int(':1, 'Rnd(':1, 'GCD(':2, 'LCM(':2, 'RanInt(':2, 'Pol(':2, 'Rec(':2};
export const isFun = t => typeof t === 'string' && t in FUN;
const AFTER = {'²':2, '³':3, '⁻¹':-1};

/* ---------- reading ---------- */
/* o: {eq: it may have an = in it (for SOLVE)} */
export function read(row, o = {}) {
  let p = 0; const at = () => row[p], bad = (say, i = p) => { throw new Oops('Syntax ERROR', say, {row, i:Math.max(0, Math.min(i, row.length))}); };
  const space = (r, what) => { if (!r.length) throw new Oops('Syntax ERROR', what || 'There’s an empty box to fill in.', {row:r, i:0}); return read(r); };
  const starts = t => t !== undefined && (typeof t === 'object' ? t.t !== 'pow' && t.t !== 'E' : /^[\d.(]$/.test(t) || t === 'π' || t === 'e' || t === 'Ans' || t === 'Pre' || t === 'Ran#' || t.startsWith('k:') || isLetter(t) || isFun(t));
  function sum() { let a = product(); while (at() === '+' || at() === '−') { const o = row[p++]; a = {o, a, b:product()}; } return a; }
  function product() { let a = ways(); while (at() === '×' || at() === '÷') { const o = row[p++]; a = {o, a, b:ways()}; } return a; }
  function ways() { let a = beside(); while (at() === 'nCr' || at() === 'nPr') { const o = row[p++]; a = {o, a, b:beside()}; } return a; }
  function beside() { let a = minus(); while (starts(at())) a = {o:'×', a, b:after(), near:true}; return a; }
  function minus() { let n = 0; while (at() === 'neg' || at() === '−' || at() === '+') if (row[p++] !== '+') n++; const a = after(); return n % 2 ? {o:'neg', a} : a; }
  function after() {
    let a = one();
    for (;;) { const t = at(); if (t in AFTER) { p++; a = {o:'^', a, b:{o:'n', x:X.frac(AFTER[t])}}; } else if (t === '!') { p++; a = {o:'!', a}; } else if (typeof t === 'string' && t.startsWith('v:')) { p++; a = {o:'unit', a, u:t.slice(2)}; } else if (t === '%') { p++; a = {o:'÷', a, b:{o:'n', x:X.frac(100)}}; } else if (t?.t === 'pow') { p++; a = {o:'^', a, b:space(t.a, 'Put the power in the small box.')}; } else if (t?.t === 'E') { p++; a = {o:'E', a, b:space(t.a, 'Put the power of ten in the small box.')}; } else return a; }
  }
  function digits() { let s = ''; const i = p; while (digit(at())) s += row[p++]; const x = X.typed(s); if (!x) bad(s === '.' ? 'There’s a point with no number.' : 'That number has two decimal points.', i); return x; }
  function one() {
    const t = at(); if (t === undefined) bad(p ? 'There’s something missing at the end.' : 'There’s nothing to work out yet.');
    if (digit(t)) {
      let n = {o:'n', x:digits()};
      if (at() === '°') { const L = [n.x]; p++; while (L.length < 3 && digit(at())) { L.push(digits()); if (at() !== '°') bad('Put ° after the minutes and the seconds too.'); p++; } n = {o:'n', x:L.reduceRight((s, x) => X.add(x, X.div(s, X.frac(60))), X.ZERO)}; }
      if (at()?.t === 'E') { const e = row[p++]; n = {o:'E', a:n, b:space(e.a, 'Put the power of ten in the small box.')}; }
      return n;
    }
    p++;
    if (typeof t === 'object') switch (t.t) {
      case 'frac': return {o:'÷', a:space(t.a), b:space(t.b), frac:true};
      case 'mix': return {o:'mix', w:space(t.w), a:space(t.a), b:space(t.b)};
      case 'root': return {o:'root', a:space(t.a), n:{o:'n', x:X.frac(2)}};
      case 'cbrt': return {o:'root', a:space(t.a), n:{o:'n', x:X.frac(3)}};
      case 'nroot': return {o:'root', a:space(t.a), n:space(t.n)};
      case 'logb': return {o:'log', a:space(t.a), b:space(t.b)};
      case 'abs': return {o:'abs', a:space(t.a)};
      case 'E': return {o:'E', a:{o:'n', x:X.ONE}, b:space(t.a, 'Put the power of ten in the small box.')};
      case 'int': case 'sum': return {o:t.t, f:space(t.f), a:space(t.a), b:space(t.b)};
      case 'diff': return {o:'diff', f:space(t.f), a:space(t.a)};
      default: p--; bad('Something needs to come before that power.');
    }
    if (t === '(') { const a = sum(); if (at() === ')') p++; else if (at() !== undefined) bad('That bracket isn’t closed.'); return a; }
    if (t === 'π') return {o:'n', x:X.PI}; if (t === 'e') return {o:'e'}; if (t === 'Ans') return {o:'ans'}; if (t === 'Pre') return {o:'pre'}; if (t === 'Ran#') return {o:'ran'};
    if (t.startsWith('k:')) return {o:'k', k:t.slice(2)};
    if (isLetter(t)) return {o:'v', v:t};
    if (isFun(t)) { const L = [sum()]; while (at() === ',') { p++; L.push(sum()); } if (at() === ')') p++; else if (at() !== undefined) bad('That bracket isn’t closed.'); const f = t.slice(0, -1), n = FUN[t]; if (L.length > n || n === 2 && f !== 'log' && L.length < 2) bad(n === 2 ? `${f} needs two numbers with a comma between them.` : 'There’s a comma that shouldn’t be there.'); return f === 'log' ? {o:'log', a:L.at(-1), b:L.length > 1 ? L[0] : null} : {o:'f', f, a:L[0], b:L[1]}; }
    p--; bad(t === ')' ? 'There’s a closing bracket with nothing opened.' : t === '=' ? 'There’s an equals sign here. Use SOLVE for an equation.' : p ? 'Two signs are next to each other, or there’s a number missing.' : 'It can’t start like that.');
  }
  const a = sum(); if (o.eq && at() === '=') { p++; const b = sum(); if (p < row.length) bad('There’s something extra at the end.'); return {o:'=', a, b}; }
  if (p < row.length) bad(at() === ')' ? 'There’s one closing bracket too many.' : at() === ',' ? 'There’s a comma that shouldn’t be there.' : at() === '=' ? 'There’s an equals sign here. Use SOLVE for an equation.' : 'It can’t make sense of this bit.');
  return a;
}
/* does a tree use this letter? */
export const uses = (n, v) => !!n && (n.o === 'v' && n.v === v || ['a', 'b', 'f', 'n', 'w'].some(k => n[k]?.o && uses(n[k], v)));

/* ---------- working out ---------- */
export const exact = x => { const v = X.number(x); if (Math.abs(v) >= 1e100) no('That’s too big to show.'); return {x, v}; };
/* a decimal. Adding and taking away can leave a speck that should be nought, so that's cleared (big: what went in) */
export function dec(v, big = 0) { if (Number.isNaN(v)) no('That can’t be worked out.'); if (Math.abs(v) >= 1e100) no('That’s too big to show.'); return {x:null, v:Math.abs(v) < 1e-99 || Math.abs(v) < big * 4e-15 ? 0 : v}; }
const of = x => ({x, v:X.number(x)}), int = a => { const w = a.x && X.whole(a.x); if (w !== null && w !== undefined && w !== false) return Number(w); return Math.abs(a.v - Math.round(a.v)) < 1e-11 * Math.max(1, Math.abs(a.v)) ? Math.round(a.v) : NaN; };

/* sin of 0°, 15°, 30° … 345°, exactly */
const r = (a, b) => X.sqrt(X.frac(a, b)), Q = [X.ZERO, X.div(X.sub(r(6), r(2)), X.frac(4)), X.frac(1, 2), r(1, 2), r(3, 4), X.div(X.add(r(6), r(2)), X.frac(4)), X.ONE];
const SIN = i => { i = (i % 24 + 24) % 24; return i > 12 ? X.neg(SIN(i - 12)) : Q[i > 6 ? 12 - i : i]; };
/* how many lots of 15° an angle is, if it's a whole number of them */
function steps(a, deg) {
  if (!a.x) return null; if (X.isZero(a.x)) return 0; let p, q;
  if (deg === 'R') { if (a.x.length > 1 || a.x[0][2] !== 1n || a.x[0][3] !== 1) return null; [p, q] = a.x[0]; p *= 12n; }
  else { const r = X.ratio(a.x); if (!r) return null; [p, q] = r; if (deg === 'D') q *= 15n; else { p *= 3n; q *= 50n; } }
  return p % q ? null : Number(p / q % 24n);
}
const RAD = {D:Math.PI / 180, R:1, G:Math.PI / 200}, TURN = {D:360n, G:400n};
function radians(a, deg) { const r = deg !== 'R' && a.x && X.ratio(a.x); return (r ? X.over(r[0] % (TURN[deg] * r[1]), r[1]) : a.v) * RAD[deg]; }
function trig(f, a, E) {
  const i = steps(a, E.deg);
  if (i !== null) { const s = SIN(i), c = SIN(i + 6); if (f !== 'tan') return of(f === 'sin' ? s : c); if (X.isZero(c)) no('tan has no value at 90°, or anywhere a half turn from it.'); return of(X.div(s, c)); }
  const t = radians(a, E.deg); return dec(Math[f](t), f === 'tan' ? 0 : .025);
}
function arc(f, a, E) {
  if (f !== 'atan' && Math.abs(a.v) > 1) no(`${f.slice(1)}⁻¹ only takes numbers from −1 to 1.`);
  const t = Math[f](a.v), i = Math.round(t / (Math.PI / 12));
  if (a.x && Math.abs(t - i * Math.PI / 12) < 1e-9) { const is = f === 'asin' ? SIN(i) : f === 'acos' ? SIN(i + 6) : X.div(SIN(i), SIN(i + 6)); if (is && X.same(is, a.x)) return of(E.deg === 'R' ? X.mul(X.PI, X.frac(i, 12)) : E.deg === 'D' ? X.frac(i * 15) : X.frac(i * 50, 3)); }
  return dec(t / RAD[E.deg]);
}
/* log of a, to base b: exact when one is a simple power of the other */
function log(a, b) {
  if (a.v <= 0) no('You can only take the log of a number above 0.'); if (b.v <= 0 || b.v === 1) no('The base of a log has to be above 0, and not 1.');
  const v = b.v === 10 ? Math.log10(a.v) : b.v === 2 ? Math.log2(a.v) : Math.log(a.v) / Math.log(b.v), ra = a.x && (X.ratio(a.x) ? a.x : X.mul(a.x, a.x)), half = a.x && !X.ratio(a.x) ? 2 : 1;
  if (ra && X.ratio(ra) && b.x && X.ratio(b.x)) for (const q of [1, 2, 3, 4, 5, 6]) { const n = Math.round(v * half * q); if (Math.abs(v * half * q - n) < 1e-10 && Math.abs(n) < 330) { const l = X.power(ra, q), m = X.power(b.x, n); if (l && m && X.same(l, m)) return of(X.frac(n, q * half)); } }
  return dec(v);
}
function power(a, b) {
  if (a.v === 0) { if (b.v > 0) return of(X.ZERO); no(b.v === 0 ? '0 to the power 0 has no value.' : 'You can’t divide by 0.'); }
  const e = b.x && X.ratio(b.x);
  if (e && a.x) { const [n, q] = e; if (q <= 24n && n < 4000n && n > -4000n) { if (a.v < 0 && q % 2n === 0n) no('A negative number has no real root like that.'); const base = q === 1n ? a.x : X.root(a.x, Number(q)), x = base && X.power(base, Number(n)); if (x) return exact(x); } }
  if (a.v < 0) { if (e ? e[1] % 2n === 0n : int(b) !== int(b)) no('A negative number can’t have a power like that.'); const odd = e ? e[0] % 2n !== 0n : int(b) % 2 !== 0; return dec((odd ? -1 : 1) * (-a.v) ** b.v); }
  return dec(a.v ** b.v);
}
function root(a, n) { const k = int(n); if (n.v === 0) no('There’s no 0th root.'); if (a.v < 0 && k % 2 === 0) no(k === 2 ? 'There’s no square root of a negative number.' : 'A negative number has no real root like that.'); if (k > 0 && k < 25 && a.x) { const x = X.root(a.x, k); if (x) return exact(x); } if (a.v < 0) return k % 2 ? dec(-((-a.v) ** (1 / k))) : no('A negative number has no real root like that.'); return dec(k === 2 ? Math.sqrt(a.v) : k === 3 ? Math.cbrt(a.v) : a.v ** (1 / n.v)); }
function choose(a, b, order) {
  const n = int(a), r = int(b); if (!(n >= 0 && r >= 0 && r <= n && n < 1e10)) no('Both have to be whole numbers, and the second can’t be bigger than the first.');
  const N = BigInt(n), k = BigInt(order ? r : Math.min(r, n - r)); let t = 1n; for (let i = 0n; i < k; i++) { t *= N - i; if (!order) t /= i + 1n; if (t > 10n ** 100n) no('That’s too big to show.'); } return exact(X.frac(t));
}
export const FACT = n => { let t = 1n; for (let i = 2n; i <= BigInt(n); i++) t *= i; return t; };

const two = (o, a, b) => {
  switch (o) {
    case '+': { const x = X.add(a.x, b.x); return x ? exact(x) : dec(a.v + b.v, Math.max(Math.abs(a.v), Math.abs(b.v))); }
    case '−': { const x = X.sub(a.x, b.x); return x ? exact(x) : dec(a.v - b.v, Math.max(Math.abs(a.v), Math.abs(b.v))); }
    case '×': { const x = X.mul(a.x, b.x); return x ? exact(x) : dec(a.v * b.v); }
    default: { if (b.v === 0) no('You can’t divide by 0.'); const x = X.div(a.x, b.x); return x ? exact(x) : dec(a.v / b.v); }
  }
};
export function work(n, E) {
  const w = m => work(m, E);
  switch (n.o) {
    case 'n': return n.val ||= exact(n.x);
    case 'e': return {x:null, v:Math.E};
    case 'k': return CONST[n.k].val ||= (([m, e = '0']) => exact(X.mul(X.typed(m), X.power(X.frac(10), +e))))(CONST[n.k].v.split('e'));
    case 'v': return E.mem[n.v] || of(X.ZERO);
    case 'ans': return E.ans || of(X.ZERO);
    case 'pre': return E.pre || of(X.ZERO);
    case 'ran': return of(X.frac(Math.floor(Math.random() * 1000), 1000));
    case 'neg': { const a = w(n.a); return {x:X.neg(a.x), v:-a.v || 0}; }
    case '+': case '−': case '×': case '÷': return two(n.o, w(n.a), w(n.b));
    case 'mix': { const a = w(n.w), f = two('÷', w(n.a), w(n.b)); return two(a.v < 0 ? '−' : '+', a, f); }
    case 'E': return two('×', w(n.a), power(of(X.frac(10)), w(n.b)));
    case '^': { const b = w(n.b); return n.a.o !== 'e' ? power(w(n.a), b) : b.v ? dec(Math.exp(b.v)) : of(X.ONE); }
    case 'root': return root(w(n.a), w(n.n));
    case 'log': return log(w(n.a), n.b ? w(n.b) : of(X.frac(10)));
    case 'abs': { const a = w(n.a); return a.v < 0 ? {x:X.neg(a.x), v:-a.v} : a; }
    case '!': { const k = int(w(n.a)); if (!(k >= 0)) no('Factorials are only for whole numbers from 0 up.'); if (k > 69) no('Factorials over 69! are too big to show.'); return exact(X.frac(FACT(k))); }
    case 'unit': { const {by:[m, e, d = '1'], way} = CONV[n.u], k = exact(X.mul(X.div(X.typed(m), X.typed(d)), X.power(X.frac(10), e))); return two(way > 0 ? '×' : '÷', w(n.a), k); }
    case 'nCr': case 'nPr': return choose(w(n.a), w(n.b), n.o === 'nPr');
    case 'int': return integral(n.f, w(n.a), w(n.b), E);
    case 'diff': return gradient(n.f, w(n.a), E);
    case 'sum': return total(n.f, w(n.a), w(n.b), E);
    case 'f': {
      const a = w(n.a), b = n.b && w(n.b);
      switch (n.f) {
        case 'sin': case 'cos': case 'tan': return trig(n.f, a, E);
        case 'asin': case 'acos': case 'atan': return arc(n.f, a, E);
        case 'ln': if (a.v <= 0) no('You can only take the log of a number above 0.'); return a.v === 1 ? of(X.ZERO) : dec(n.a.o === '^' && n.a.a.o === 'e' ? w(n.a.b).v : Math.log(a.v));
        case 'acosh': if (a.v < 1) no('cosh⁻¹ only takes numbers from 1 up.'); return dec(Math.acosh(a.v));
        case 'atanh': if (Math.abs(a.v) >= 1) no('tanh⁻¹ only takes numbers between −1 and 1.'); return dec(Math.atanh(a.v));
        case 'sinh': case 'cosh': case 'tanh': case 'asinh': return dec(Math[n.f](a.v));
        case 'Int': return of(X.frac(BigInt(Math.trunc(a.v + Math.sign(a.v) * 1e-12))));
        case 'Rnd': return E.round ? E.round(a) : a;
        case 'GCD': case 'LCM': { const p = int(a), q = int(b); if (!Number.isInteger(p) || !Number.isInteger(q)) no('These have to be whole numbers.'); const g = X.gcd(BigInt(p), BigInt(q)); return exact(X.frac(n.f === 'GCD' ? g : g ? (x => x < 0n ? -x : x)(BigInt(p) * BigInt(q) / g) : 0n)); }
        case 'RanInt': { const p = int(a), q = int(b); if (!(q > p)) no('These have to be whole numbers, the smaller one first.'); return of(X.frac(p + Math.floor(Math.random() * (q - p + 1)))); }
        case 'Pol': { const R = root(two('+', two('×', a, a), two('×', b, b)), of(X.frac(2))); let t = Math.atan2(b.v, a.v); const e = b.v === 0 ? of(a.v < 0 ? E.deg === 'R' ? X.PI : X.frac(E.deg === 'D' ? 180 : 200) : X.ZERO) : a.v > 0 ? arc('atan', two('÷', b, a), E) : dec(t / RAD[E.deg]); return {...R, pair:[['r', R], ['θ', e]]}; }
        case 'Rec': { const x = two('×', a, trig('cos', b, E)), y = two('×', a, trig('sin', b, E)); return {...x, pair:[['x', x], ['y', y]]}; }
      }
    }
  }
  no('That can’t be worked out.');
}

/* ---------- calculus and sums, all in x ---------- */
/* a tree as an ordinary function of x. Quick, because only decimals are needed: each part is turned into a function once */
export function curve(n, E, letter = 'x') {
  const c = m => curve(m, E, letter);
  if (!uses(n, letter)) { const v = work(n, E).v; return () => v; }
  switch (n.o) {
    case 'v': return x => x;
    case 'neg': { const a = c(n.a); return x => -a(x); }
    case '+': { const a = c(n.a), b = c(n.b); return x => a(x) + b(x); }
    case '−': { const a = c(n.a), b = c(n.b); return x => a(x) - b(x); }
    case '×': { const a = c(n.a), b = c(n.b); return x => a(x) * b(x); }
    case '÷': { const a = c(n.a), b = c(n.b); return x => a(x) / b(x); }
    case '^': { const e = n.b, whole = !uses(e, letter) && work(e, E), b = c(e); if (n.a.o === 'e') return x => Math.exp(b(x)); const a = c(n.a), q = whole && whole.x && X.ratio(whole.x); if (q && q[1] % 2n === 1n) { const s = q[0] % 2n === 0n ? 1 : -1; return x => { const t = a(x); return t < 0 ? s * (-t) ** whole.v : t ** whole.v; }; } return x => a(x) ** b(x); }
    case 'root': { const a = c(n.a), k = uses(n.n, letter) ? NaN : work(n.n, E).v; if (k === 2) return x => Math.sqrt(a(x)); if (k === 3) return x => Math.cbrt(a(x)); const b = c(n.n); return x => a(x) ** (1 / b(x)); }
    case 'log': { const a = c(n.a), b = n.b ? c(n.b) : () => 10; return x => Math.log(a(x)) / Math.log(b(x)); }
    case 'abs': { const a = c(n.a); return x => Math.abs(a(x)); }
    case 'f': { const a = c(n.a), k = RAD[E.deg]; if (/^(sin|cos|tan)$/.test(n.f)) return x => Math[n.f](a(x) * k); if (/^a(sin|cos|tan)$/.test(n.f)) return x => Math[n.f](a(x)) / k; if (n.f === 'ln') return x => Math.log(a(x)); if (/h$/.test(n.f)) return x => Math[n.f](a(x)); } // falls through
    default: return x => work(n, {...E, mem:{...E.mem, [letter]:{x:null, v:x}}}).v;
  }
}
/* when an answer worked out by steps comes this close to a simple fraction, or one of π, that's what it is */
const meant = v => { const f = v && X.near(v) || v && (p => p && X.mul(p, X.PI))(X.near(v / Math.PI, 99)); return f ? of(f) : dec(v); };

/* Gauss and Kronrod's way of finding an area, halving wherever it isn't yet sure */
const GK = [[.9914553711208126, .0229353220105292, 0], [.9491079123427585, .0630920926299786, .1294849661688697], [.8648644233597691, .1047900103222502, 0], [.7415311855993945, .1406532597155259, .2797053914892767], [.5860872354676911, .1690047266392679, 0], [.4058451513773972, .1903505780647854, .3818300505051189], [.2077849550078985, .2044329400752989, 0]], GK0 = [.2094821410847278, .4179591836734694];
function strip(f, a, b) { const m = (a + b) / 2, h = (b - a) / 2, y = f(m); let k = GK0[0] * y, g = GK0[1] * y, big = Math.abs(y); for (const [x, wk, wg] of GK) { const u = f(m - h * x), v = f(m + h * x); k += wk * (u + v); g += wg * (u + v); big += wk * (Math.abs(u) + Math.abs(v)); } return [k * h, Math.abs(k - g) * Math.abs(h), big * Math.abs(h)]; }
export function area(f, a, b) {
  if (a === b) return 0; let L = [[a, b, ...strip(f, a, b)]], left = 1500;
  for (;;) { let t = 0, err = 0, big = 0, worst = 0; L.forEach((s, i) => { t += s[2]; err += s[3]; big += s[4]; if (s[3] > L[worst][3]) worst = i; }); if (Number.isNaN(t)) no('The curve has no value somewhere in that range.'); if (err <= 1e-14 * big || !left-- || !Number.isFinite(t)) { if (!Number.isFinite(t) || err > 1e-6 * Math.max(big, 1e-12)) no('It can’t find that area. The curve may go off to infinity in that range.'); return Math.abs(t) < big * 1e-15 ? 0 : t; } const [p, q] = L[worst], m = (p + q) / 2; if (m === p || m === q) { L[worst][3] = 0; continue; } L[worst] = [p, m, ...strip(f, p, m)]; L.push([m, q, ...strip(f, m, q)]); }
}
function integral(f, a, b, E) { const t = area(curve(f, E), a.v, b.v); return meant(t); }

/* the gradient at a point, by the rules (each part gives its value and its gradient) where there's a rule for it, and by closing in on it where there isn't */
function slope(n, x, E) {
  const s = m => slope(m, x, E); if (!uses(n, 'x')) return [work(n, E).v, 0];
  switch (n.o) {
    case 'v': return [x, 1];
    case 'neg': { const [a, p] = s(n.a); return [-a, -p]; }
    case '+': { const [a, p] = s(n.a), [b, q] = s(n.b); return [a + b, p + q]; }
    case '−': { const [a, p] = s(n.a), [b, q] = s(n.b); return [a - b, p - q]; }
    case '×': { const [a, p] = s(n.a), [b, q] = s(n.b); return [a * b, p * b + a * q]; }
    case '÷': { const [a, p] = s(n.a), [b, q] = s(n.b); if (b === 0) no('The curve has no value there.'); return [a / b, (p * b - a * q) / (b * b)]; }
    case '^': { const y = curve(n, E)(x); if (n.a.o === 'e') { const [, q] = s(n.b); return [y, y * q]; } const [a, p] = s(n.a), [b, q] = s(n.b); if (!q) return [y, b === 0 ? 0 : a === 0 ? b === 1 ? p : b > 1 ? 0 : NaN : y * b * p / a]; return [y, y * (q * Math.log(a) + b * p / a)]; }
    case 'root': { const y = curve(n, E)(x), [a, p] = s(n.a), k = work(n.n, E).v; return [y, y * p / (k * a)]; }
    case 'log': { const [a, p] = s(n.a), b = n.b ? work(n.b, E).v : 10; return [Math.log(a) / Math.log(b), p / (a * Math.log(b))]; }
    case 'abs': { const [a, p] = s(n.a); return [Math.abs(a), a === 0 ? NaN : Math.sign(a) * p]; }
    case 'f': { const [a, p] = s(n.a), k = RAD[E.deg], t = a * k; switch (n.f) {
      case 'sin': return [Math.sin(t), Math.cos(t) * k * p]; case 'cos': return [Math.cos(t), -Math.sin(t) * k * p]; case 'tan': return [Math.tan(t), k * p / Math.cos(t) ** 2];
      case 'asin': return [Math.asin(a) / k, p / Math.sqrt(1 - a * a) / k]; case 'acos': return [Math.acos(a) / k, -p / Math.sqrt(1 - a * a) / k]; case 'atan': return [Math.atan(a) / k, p / (1 + a * a) / k];
      case 'ln': return [Math.log(a), a > 0 ? p / a : NaN]; case 'sinh': return [Math.sinh(a), Math.cosh(a) * p]; case 'cosh': return [Math.cosh(a), Math.sinh(a) * p]; case 'tanh': return [Math.tanh(a), p / Math.cosh(a) ** 2]; } }
  }
  const f = curve(n, E); let h = Math.max(1e-3, Math.abs(x) * 1e-3), T = [], best = NaN, err = Infinity;
  for (let i = 0; i < 9; i++, h /= 1.6) { T[i] = [(f(x + h) - f(x - h)) / (2 * h)]; for (let j = 1, c = 2.56; j <= i; j++, c *= 2.56) { T[i][j] = (T[i][j - 1] * c - T[i - 1][j - 1]) / (c - 1); const e = Math.max(Math.abs(T[i][j] - T[i][j - 1]), Math.abs(T[i][j] - T[i - 1][j - 1])); if (e <= err) { err = e; best = T[i][j]; } } } return [f(x), best];
}
export function gradient(f, a, E) { const [v, d] = slope(f, a.v, {...E, mem:{...E.mem, x:a}}); if (!Number.isFinite(d) || Number.isNaN(v)) no('The curve has no gradient there.'); return meant(Math.abs(d) < 1e-15 ? 0 : d); }

function total(f, a, b, E) {
  const p = int(a), q = int(b); if (!Number.isInteger(p) || !Number.isInteger(q)) no('The start and end have to be whole numbers.'); if (q < p) no('The end has to be bigger than the start.'); if (q - p > 2e5) no('That’s too many to add up.');
  if (q - p <= 400) { let t = of(X.ZERO); for (let i = p; i <= q; i++) t = two('+', t, work(f, {...E, mem:{...E.mem, x:of(X.frac(i))}})); return t; }
  const g = curve(f, E); let t = 0, c = 0; for (let i = p; i <= q; i++) { const y = g(i) - c, u = t + y; c = u - t - y; t = u; } return dec(t);
}

/* ---------- solving for a letter, starting from a guess ---------- */
/* what gives a zero: one side take away the other */
export function solve(n, letter, guess, E) {
  const m = n.o === '=' ? {o:'−', a:n.a, b:n.b} : n; if (!uses(m, letter)) no(`There’s no ${letter} in it to solve for.`);
  const f = curve(m, E, letter), size = Math.max(1, Math.abs(guess)), good = x => Number.isFinite(f(x));
  const close = (a, b) => { let fa = f(a), fb = f(b); for (let i = 0; i < 200 && Math.abs(b - a) > 1e-16 * Math.max(Math.abs(a), Math.abs(b), 1e-300); i++) { const c = (a + b) / 2, fc = f(c); if (!Number.isFinite(fc)) return null; if (fc === 0) return c; if (fa * fc < 0) { b = c; fb = fc; } else { a = c; fa = fc; } } const x = Math.abs(fa) < Math.abs(fb) ? a : b; return Math.abs(f(x)) < 1e-6 * Math.max(1, Math.abs(f(x + size * .1)), Math.abs(f(x - size * .1))) ? x : null; };
  const newton = x => { for (let i = 0; i < 80; i++) { const y = f(x); if (!Number.isFinite(y)) return null; if (y === 0) return x; const h = Math.max(1e-7, Math.abs(x) * 1e-7), d = (f(x + h) - f(x - h)) / (2 * h); if (!d || !Number.isFinite(d)) return null; const z = x - y / d; if (Math.abs(z - x) <= 2e-16 * Math.max(Math.abs(z), 1e-12) || i > 40 && Math.abs(z - x) < 1e-13 * Math.max(1, Math.abs(z))) return z; x = z; } return null; };
  /* the nearest place either side of the guess where it changes sign, and failing that, rolling down to it */
  let x = good(guess) && f(guess) === 0 ? guess : newton(guess);
  if (x === null || !good(x) || Math.abs(x - guess) > 50 * size) for (let w = size / 64; w < 1e7 * size && (x === null || !good(x) || Math.abs(x - guess) > w * 3); w *= 1.35) { let hit = null; for (const s of [1, -1]) { const a = guess + s * w / 1.35, b = guess + s * w; if (good(a) && good(b) && f(a) * f(b) <= 0) { hit = close(Math.min(a, b), Math.max(a, b)); if (hit !== null) break; } } if (hit !== null) { x = hit; break; } }
  if (x === null || !good(x)) throw new Oops('Can’t solve', 'It didn’t find an answer from there. Try a different starting number.');
  for (let i = 0; i < 3; i++) { const z = newton(x); if (z !== null && Math.abs(z - x) < 1e-6 * Math.max(1, Math.abs(x))) x = z; }
  const e = X.near(x, 999, 1e-13) || X.near(x, 999, 1e-12), t = e && of(e); if (t) { try { const y = work(m, {...E, mem:{...E.mem, [letter]:t}}); if (y.x ? X.isZero(y.x) : Math.abs(y.v) <= 1e-12 * Math.max(1, Math.abs(f(x + .1 * size)))) return {...t, off:0}; } catch (e) {} }
  return {...dec(x), off:f(x)};
}
