/* How an answer looks on the calculator's screen: as a row of pieces, the same kind js/calculator/work.js reads, so one drawing
   function does both and an answer can go back into a sum. Follows what the real ones do: a fraction, root or multiple of π when it's
   short enough to be worth reading, and ten figures of a decimal when it isn't.
   f is how numbers are set to show: 'N1' (standard form below 0.01), 'N2' (only below 0.000000001), 'F0' to 'F9' (that many decimal
   places) or 'S1' to 'S10' (that many figures in standard form). */
import * as X from './exact.js';

const len = a => String(a < 0n ? -a : a).length, minus = (neg, row) => neg ? ['neg', ...row] : row, digits = s => [...String(s)];

/* ---------- decimals ---------- */
/* the first n figures, rounding a 5 up, and the power of ten of the first: 0.0125 → ['125…', -2]. Calculators work to 15 figures and
   show 10, so it starts from 15: that way 1.005 to 2 places is 1.01, as on paper */
function figures(v, n) {
  const [m, e] = Math.abs(v).toExponential(14).split('e'), d = m.replace('.', ''); let x = +e; if (n >= 15) return [d, x]; if (n < 0) return ['0', x];
  let s = String(BigInt(d.slice(0, n) || '0') + (d[n] >= '5' ? 1n : 0n)).padStart(n, '0'); if (s.length > Math.max(n, 1)) { s = s.slice(0, Math.max(n, 1)); x++; } else if (!n && s === '1') x++; return [s, x];
}
const trim = s => s.includes('.') ? s.replace(/\.?0+$/, '') : s;
/* the figures with their point in place */
const place = (s, x) => x < 0 ? '0.' + '0'.repeat(-x - 1) + s : s.length > x + 1 ? s.slice(0, x + 1) + '.' + s.slice(x + 1) : s.padEnd(x + 1, '0');
const standard = (neg, m, x) => [...minus(neg, digits(m)), {t:'E', a:minus(x < 0, digits(Math.abs(x)))}];
export function decimal(v, f = 'N1') {
  const neg = v < 0, n = +f.slice(1); v = Math.abs(v);
  if (f[0] === 'S') { if (!v) return standard(false, place('0'.repeat(n), 0), 0); const [s, x] = figures(v, n); return standard(neg, place(s, 0), x); }
  if (f[0] === 'F' && v < 1e10) { if (!v) return digits(n ? '0.' + '0'.repeat(n) : '0'); const x = Math.floor(Math.log10(v) + 1e-13), k = Math.min(x + 1 + n, 15), [s, y] = figures(v, k), zero = /^0*$/.test(s), t = zero ? n ? '0.' + '0'.repeat(n) : '0' : y < 0 ? '0.' + (('0'.repeat(-y - 1) + s).padEnd(n, '0').slice(0, n)) : n ? s.padEnd(y + 1 + n, '0').slice(0, y + 1) + '.' + s.padEnd(y + 1 + n, '0').slice(y + 1, y + 1 + n) : s.slice(0, y + 1); return minus(neg && !zero, digits(t)); }
  if (!v) return ['0'];
  const [s, x] = figures(v, 10);
  if (x >= 10 || x < (f === 'N2' ? -9 : -2)) return standard(neg, trim(place(s, 0)), x);
  return minus(neg, digits(trim(x < -2 ? place(figures(v, Math.max(1, 11 + x))[0], figures(v, Math.max(1, 11 + x))[1]) : place(s, x))));
}
/* in powers of ten that go up in threes, for units like mA and kΩ. by: how many steps along from the usual one */
export function engineering(v, by = 0) { if (!v) return ['0', {t:'E', a:['0']}]; const [s, x] = figures(v, 10), to = Math.floor(x / 3) * 3 + 3 * by; if (x - to > 9 || x - to < -9) return null; return standard(v < 0, trim(place(s, x - to)), to); }
/* 2.5 → 2°30′0″ */
export function degrees(v) { if (Math.abs(v) >= 1e7) return null; let t = Math.round(Math.abs(v) * 360000); const s = t % 6000, m = (t - s) / 6000 % 60, d = (t - s - m * 6000) / 360000; return minus(v < 0 && t > 0, [...digits(d), '°', ...digits(m), '′', ...digits(s / 100), '″']); }

/* ---------- exact ---------- */
const over = (a, b) => ({t:'frac', a, b});
/* a fraction, if it has few enough figures to read: 10 with its line */
function fraction(p, q, mixed, room = 10) {
  const neg = p < 0n; if (neg) p = -p; if (q === 1n) return p < 10000000000n ? minus(neg, digits(p)) : null;
  if (mixed && p > q) { const w = p / q, r = p % q; if (len(w) + len(r) + len(q) + 2 <= room) return minus(neg, [{t:'mix', w:digits(w), a:digits(r), b:digits(q)}]); }
  return len(p) + len(q) + 1 <= room ? minus(neg, [over(digits(p), digits(q))]) : null;
}
/* the exact answer as it's written, or null if it's too long to be any use (or isn't known). o: {mixed: 2½ rather than 5/2} */
export function exactly(x, o = {}) {
  if (!x) return null; if (!x.length) return ['0']; const r = X.ratio(x); if (r) return fraction(r[0], r[1], o.mixed);
  if (x.length === 1 && x[0][3] === 1 && x[0][2] === 1n) { const [p, q] = x[0], neg = p < 0n, a = neg ? -p : p; if (q === 1n) return a < 1000000n ? minus(neg, [...a === 1n ? [] : digits(a), 'π']) : null; const f = fraction(a, q, o.mixed, 9); return f && minus(neg, [...f, 'π']); }
  if (x.length > 2 || x.some(p => p[3] !== 0)) return null;
  const low = x.reduce((s, p) => s * p[1] / X.gcd(s, p[1]), 1n), L = x.map(([p, q, n]) => [p * (low / q), n]); if (low > 99n || L.some(([c, n]) => n > 999n || (c < 0n ? -c : c) > (n === 1n ? 999n : 99n))) return null;
  /* with the whole number first, and then one that isn't negative if there's a choice: −1 + √2, but √2 − √3 the other way round too */
  const one = ([c, n]) => { const a = c < 0n ? -c : c; return [...a === 1n && n !== 1n ? [] : digits(a), ...n === 1n ? [] : [{t:'root', a:digits(n)}]]; };
  if (L.length === 1) return minus(L[0][0] < 0n, low === 1n ? one(L[0]) : [over(one(L[0]), digits(low))]);
  const top = [...minus(L[0][0] < 0n, one(L[0])), L[1][0] < 0n ? '−' : '+', ...one(L[1])]; return low === 1n ? top : [over(top, digits(low))];
}

/* ---------- an answer, whichever way suits ---------- */
/* a: {x, v}. o: {f, mixed, dec: as a decimal}. Gives [the row, whether that's the exact one] */
export function answer(a, o = {}) { const x = o.dec ? null : exactly(a.x || (a.v && X.near(a.v, 9999, 1e-14)), o); return x ? [x, true] : [decimal(a.v, o.f || 'N1'), false]; }
/* the number itself, rounded to what shows on the screen: what Rnd( does */
export function shown(a, f) { const row = decimal(a.v, f), s = row.map(t => typeof t === 'object' ? 'e' + t.a.map(c => c === 'neg' ? '-' : c).join('') : t === 'neg' ? '-' : t).join(''), [m, e = '0'] = s.split('e'), x = X.mul(X.typed(m.replace('-', '')), X.power(X.frac(10), +e)); return {x:m[0] === '-' ? X.neg(x) : x, v:+s}; }
/* whole numbers as primes multiplied together: 1014 → 2 × 3 × 13² */
export function primes(a) {
  let n = X.whole(a.x) ?? null; if (n === null || n < 2n || n > 9999999999n) return null; n = Number(n); const L = [];
  for (let d = 2; d * d <= n; d += d === 2 ? 1 : 2) { let c = 0; while (n % d === 0) { n /= d; c++; } if (c) L.push([d, c]); } if (n > 1) L.push([n, 1]);
  return L.flatMap(([p, c], i) => [...i ? ['×'] : [], ...digits(p), ...c > 1 ? [{t:'pow', a:digits(c)}] : []]);
}

/* ---------- in words ---------- */
/* a row as plain text, for copying, for an answer box and for anyone having it read out */
const NAME = {'neg':'−', 'Pre':'PreAns', 'asin(':'sin⁻¹(', 'acos(':'cos⁻¹(', 'atan(':'tan⁻¹(', 'asinh(':'sinh⁻¹(', 'acosh(':'cosh⁻¹(', 'atanh(':'tanh⁻¹(', 'nCr':'C', 'nPr':'P'}, UP = {'0':'⁰', '1':'¹', '2':'²', '3':'³', '4':'⁴', '5':'⁵', '6':'⁶', '7':'⁷', '8':'⁸', '9':'⁹', '−':'⁻'};
const wrap = s => /^(−?[\d.]+|[a-zπ])$/i.test(s) ? s : `(${s})`, part = s => /^[\d.]*√[\d.]+$/.test(s) ? s : wrap(s), raise = s => /^−?\d+$/.test(s) ? s.replace(/./g, c => UP[c]) : '^' + wrap(s);
export function text(row) {
  return row.map((t, i) => {
    if (typeof t === 'string') return NAME[t] || (t.startsWith('k:') ? t.slice(2) : /^[+−×÷=]$/.test(t) && i ? ` ${t} ` : t); const s = k => text(t[k]);
    switch (t.t) {
      case 'frac': { const before = i && typeof row[i - 1] === 'string' && /[\d)]/.test(row[i - 1]), q = `${part(s('a'))}/${wrap(s('b'))}`; return before || row[i + 1] && typeof row[i + 1] !== 'object' && !/^[+−×÷),=]$/.test(row[i + 1]) ? `(${q})` : q; }
      case 'mix': return `${s('w')} ${s('a')}/${s('b')}`; case 'root': return `√${wrap(s('a'))}`; case 'cbrt': return `∛${wrap(s('a'))}`; case 'nroot': return `(${s('n')})√${wrap(s('a'))}`;
      case 'pow': return raise(s('a')); case 'E': return ` × 10${raise(s('a'))}`; case 'logb': return `log base ${s('b')} of (${s('a')})`; case 'abs': return `|${s('a')}|`;
      case 'int': return `∫ from ${s('a')} to ${s('b')} of (${s('f')}) dx`; case 'diff': return `d/dx (${s('f')}) at x = ${s('a')}`; case 'sum': return `the sum of (${s('f')}) from x = ${s('a')} to ${s('b')}`;
    }
  }).join('').replace(/ {2,}/g, ' ').trim();
}
