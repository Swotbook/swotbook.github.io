/* The line you type on the calculator: what each key puts in, where the cursor goes, and how it's drawn. A line is a row of pieces, as
   js/calculator/work.js reads them. */
import { esc } from '../util.js'; import { isFun, CONST, CONV } from './work.js';

/* the spaces in each piece that has them, in the order the cursor goes through */
export const SPACES = {frac:['a', 'b'], mix:['w', 'a', 'b'], root:['a'], cbrt:['a'], nroot:['n', 'a'], pow:['a'], E:['a'], logb:['b', 'a'], abs:['a'], int:['f', 'a', 'b'], diff:['f', 'a'], sum:['f', 'a', 'b']};
/* what's above and below what */
const UP = {frac:{b:'a'}, mix:{b:'a', w:'a'}, nroot:{a:'n'}, logb:{b:'a'}, int:{a:'b', f:'b'}, sum:{a:'b', f:'b'}, diff:{a:'f'}}, DOWN = {frac:{a:'b'}, mix:{a:'b', w:'b'}, nroot:{n:'a'}, logb:{a:'b'}, int:{b:'a', f:'a'}, sum:{b:'a', f:'a'}, diff:{f:'a'}};
const has = t => typeof t === 'object';
export const copy = row => row.map(t => has(t) ? Object.fromEntries(Object.entries(t).map(([k, v]) => [k, k === 't' ? v : copy(v)])) : t);
export const count = row => row.reduce((n, t) => n + 1 + (has(t) ? SPACES[t.t].reduce((m, k) => m + count(t[k]), 0) : 0), 0);
const opens = t => t === '(' || isFun(t), stops = t => typeof t === 'string' && /^([+−×÷,=]|neg|nCr|nPr)$/.test(t);
/* where a row sits: {row, i, n: the piece, k: which of its spaces} */
function home(row, r) { for (let i = 0; i < row.length; i++) { const n = row[i]; if (has(n)) for (const k of SPACES[n.t]) { if (n[k] === r) return {row, i, n, k}; const f = home(n[k], r); if (f) return f; } } return null; }

export class Line {
  constructor(row = []) { this.load(row); this.past = []; }
  load(row, end = true) { this.row = row; this.at = row; this.i = end ? row.length : 0; }
  get empty() { return !this.row.length; }
  /* before each change, so it can be undone */
  keep() { const i = [], path = r => { const h = home(this.row, r); if (h) { path(h.row); i.push(h.i, h.k); } }; path(this.at); this.past.push([copy(this.row), i, this.i]); if (this.past.length > 60) this.past.shift(); }
  undo() { const p = this.past.pop(); if (!p) return false; this.row = p[0]; this.at = this.row; for (let j = 0; j < p[1].length; j += 2) this.at = this.at[p[1][j]][p[1][j + 1]]; this.i = p[2]; return true; }
  clear() { if (!this.empty) this.keep(); this.load([]); }

  /* puts in a piece at the cursor. Ones with spaces leave the cursor in the first to fill in, and a fraction takes what's just before it as its top */
  add(t) {
    if (count(this.row) > 250) return; this.keep(); if (t === 'ten') t = {t:'E', a:[]}; if (!has(t) && (t === 'E' || !(t in SPACES)))      // on its own, E is the letter
      { this.at.splice(this.i++, 0, t); return; }
    const n = has(t) ? t : {t, ...Object.fromEntries(SPACES[t].map(k => [k, []]))};
    if (t === 'frac') { let j = this.i, deep = 0; while (j) { const b = this.at[j - 1]; if (b === ')') deep++; else if (opens(b)) { if (!deep) break; deep--; } else if (!deep && stops(b)) break; j--; } n.a = this.at.splice(j, this.i - j); this.i = j; }
    this.at.splice(this.i, 0, n); const k = SPACES[n.t].find(k => !n[k].length); if (k) { this.at = n[k]; this.i = 0; } else this.i++;
  }
  /* rubs out what's before the cursor. Just after a fraction or a root it goes inside, and at the very start of one it takes the outside away and keeps what's in it */
  del() {
    const r = this.at;
    if (this.i) { const t = r[this.i - 1]; if (has(t) && SPACES[t.t].some(k => t[k].length)) { const k = SPACES[t.t].at(-1); this.at = t[k]; this.i = t[k].length; return; } this.keep(); r.splice(--this.i, 1); return; }
    const h = home(this.row, r); if (!h) return; const L = SPACES[h.n.t], j = L.indexOf(h.k), full = k => h.n[k].length;
    if (r.length && (j || h.n.t === 'pow' || h.n.t === 'E') || !r.length && j && L.slice(j).every(k => !full(k)) && L.length > 2 && full(L[j - 1])) { this.left(); return; }
    this.keep(); const inside = h.n.t === 'int' || h.n.t === 'sum' || h.n.t === 'diff' ? h.n.f : L.flatMap(k => h.n[k]); let before = 0; for (const k of L.slice(0, j)) before += h.n[k].length; h.row.splice(h.i, 1, ...inside); this.at = h.row; this.i = h.i + Math.min(before, inside.length);
  }
  left() {
    if (this.i) { const t = this.at[this.i - 1]; if (has(t)) { const k = SPACES[t.t].at(-1); this.at = t[k]; this.i = t[k].length; } else this.i--; return; }
    const h = home(this.row, this.at); if (!h) { this.i = this.row.length; return; } const L = SPACES[h.n.t], j = L.indexOf(h.k); if (j) { this.at = h.n[L[j - 1]]; this.i = this.at.length; } else { this.at = h.row; this.i = h.i; }
  }
  right() {
    if (this.i < this.at.length) { const t = this.at[this.i]; if (has(t)) { this.at = t[SPACES[t.t][0]]; this.i = 0; } else this.i++; return; }
    const h = home(this.row, this.at); if (!h) { this.i = 0; return; } const L = SPACES[h.n.t], k = L[L.indexOf(h.k) + 1]; if (k) { this.at = h.n[k]; this.i = 0; } else { this.at = h.row; this.i = h.i + 1; }
  }
  /* up or down. near(row) says which place in that row is closest to the cursor on the screen. False if there's nothing there to go to */
  climb(up, near = r => r.length) {
    const to = r => { const i = near(r); this.at = r; this.i = i; return true; }, way = up ? UP : DOWN, by = this.at[this.i - 1];
    for (let r = this.at, h; (h = home(this.row, r)); r = h.row) { const k = way[h.n.t]?.[h.k]; if (k) return to(h.n[k]); if (!up && (h.n.t === 'pow' || h.n.t === 'E')) { this.at = h.row; this.i = h.i + 1; return true; } }
    if (has(by)) { if (up && (by.t === 'pow' || by.t === 'E')) return to(by.a); const k = by.t === 'frac' || by.t === 'mix' ? up ? 'a' : 'b' : null; if (k) return to(by[k]); } return false;
  }
  /* puts the cursor at a place in a row (from a tap, or where a mistake is) */
  go(row, i) { if (row !== this.row && !home(this.row, row)) return; this.at = row; this.i = Math.max(0, Math.min(i, row.length)); }
}

/* ---------- drawing ---------- */
/* how far a row goes above and below the middle of the line, in letter heights, so brackets can be as tall as what's in them */
function reach(row) { let u = .5, d = .5; for (const t of row) if (has(t)) { const R = k => reach(t[k]), all = k => { const [a, b] = R(k); return (a + b) * .9; }; const [a, b] = t.t === 'frac' ? [all('a'), all('b')] : t.t === 'mix' ? [all('a'), all('b')] : t.t === 'root' || t.t === 'cbrt' || t.t === 'nroot' ? (([a, b]) => [a + .15, b])(R('a')) : t.t === 'pow' || t.t === 'E' ? [.45 + all('a') * .6, .5] : t.t === 'int' || t.t === 'sum' ? [1.1, 1.1] : t.t === 'abs' ? R('a') : t.t === 'logb' ? [.5, .8] : t.t === 'diff' ? [.9, .9] : [.5, .5]; u = Math.max(u, a); d = Math.max(d, b); } return [u, d]; }
const tall = row => { const [u, d] = reach(row), h = 2 * Math.max(u, d); return h > 3.4 ? ' h4' : h > 2.5 ? ' h3' : h > 1.55 ? ' h2' : ''; };
const SIGN = {neg:'−', Pre:'PreAns'}, INV = {'asin(':'sin', 'acos(':'cos', 'atan(':'tan', 'asinh(':'sinh', 'acosh(':'cosh', 'atanh(':'tanh'};
const below = s => esc(s).replace(/_(.+)$/, '<sub>$1</sub>'), RADIX = '<svg class="cv" viewBox="0 0 10 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0 12.5 2.4 11 5.2 19 9.9.6"/></svg>';
/* o: {line: show its cursor, rows: gets each row in the order they're drawn, so a tap can be matched to one} */
export function draw(row, o = {}) {
  const rows = o.rows || [], r = rows.push(row) - 1, on = o.line?.at === row, caret = '<i class="cc"></i>', sub = n => draw(n, {...o, rows}), out = [];
  /* each bracket is as tall as what's between it and the one that closes it */
  const size = new Map(), open = []; row.forEach((t, i) => { if (opens(t)) open.push(i); else if (t === ')') { const j = open.pop(), h = tall(row.slice(j === undefined ? 0 : j + 1, i)); size.set(i, h); if (j !== undefined) size.set(j, h); } }); for (const j of open) size.set(j, tall(row.slice(j + 1)));
  const par = (c, i) => `<b class="cb${size.get(i) || ''}">${c}</b>`;
  /* a power goes as high as what it's on is tall */
  const high = i => { const b = row[i - 1]; return (b === ')' ? size.get(i - 1) || '' : has(b) && b.t !== 'pow' && b.t !== 'E' ? tall([b]) : '').replace('h', 'u'); };
  row.forEach((t, i) => {
    if (on && o.line.i === i) out.push(caret); const put = (c, h) => out.push(`<span class="${c}" data-i="${i}">${h}</span>`);
    if (has(t)) switch (t.t) {
      case 'frac': put('ct cf', sub(t.a) + sub(t.b)); break;
      case 'mix': put('ct cm', sub(t.w) + `<span class="cf">${sub(t.a)}${sub(t.b)}</span>`); break;
      case 'root': put('ct cq', RADIX + sub(t.a)); break;
      case 'cbrt': put('ct cx', `<small class="${tall(t.a).replace('h', 'u')}">3</small><span class="cq">${RADIX}${sub(t.a)}</span>`); break;
      case 'nroot': put('ct cx', `<small class="${tall(t.a).replace('h', 'u')}">${sub(t.n)}</small><span class="cq">${RADIX}${sub(t.a)}</span>`); break;
      case 'pow': put('ct cpw' + high(i), sub(t.a)); break;
      case 'E': put('ct ce', `<u>×10</u><span class="cpw">${sub(t.a)}</span>`); break;
      case 'logb': put('ct cl', `log<span class="cd">${sub(t.b)}</span><b class="cb${tall(t.a)}">(</b>${sub(t.a)}<b class="cb${tall(t.a)}">)</b>`); break;
      case 'abs': put('ct ca', sub(t.a)); break;
      case 'int': put('ct ci', `<span class="cy"><em>∫</em><span class="cz">${sub(t.b)}${sub(t.a)}</span></span>${sub(t.f)}<u> d<i>x</i></u>`); break;
      case 'diff': put('ct ci', `<span class="cf cu"><span>d</span><span>d<i>x</i></span></span><b class="cb${tall(t.f)}">(</b>${sub(t.f)}<b class="cb${tall(t.f)}">)</b><span class="cwh"><u><i>x</i> = </u>${sub(t.a)}</span>`); break;
      case 'sum': put('ct ci', `<span class="cs">${sub(t.b)}<em>∑</em><span><u><i>x</i> = </u>${sub(t.a)}</span></span><b class="cb${tall(t.f)}">(</b>${sub(t.f)}<b class="cb${tall(t.f)}">)</b>`); break;
    }
    else if (/^[\d.]$/.test(t)) put('ct', t);
    else if (/^[+−×÷=]$/.test(t)) put('ct co', t);
    else if (t === '(' || t === ')') put('ct', par(t, i));
    else if (INV[t]) put('ct', `${INV[t]}<sup>−1</sup>${par('(', i)}`);
    else if (isFun(t)) put('ct', esc(t.slice(0, -1)) + par('(', i));
    else if (t === 'nCr' || t === 'nPr') put('ct co', `<strong>${t[1]}</strong>`);
    else if (t === '⁻¹' || t === '²' || t === '³') put('ct ch' + high(i), `<sup>${{'⁻¹':'−1', '²':'2', '³':'3'}[t]}</sup>`);
    else if (t.startsWith('k:')) put('ct ck', below(CONST[t.slice(2)].s));
    else if (t.startsWith('v:')) put('ct cg', esc(CONV[t.slice(2)].s));
    else if (/^[a-zA-Z]$/.test(t)) put('ct ck', t);
    else put(t === ',' ? 'ct cj' : 'ct', esc(SIGN[t] || t));
  });
  if (on && o.line.i >= row.length) out.push(row.length || r === 0 ? caret : '<i class="cc"></i>'); return `<span class="cr${row.length ? '' : ' c0'}" data-r="${r}">${out.join('')}</span>`;
}
