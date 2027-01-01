/* The things that make a site look like nobody wrote it: frosted glass, pulsing dots, purple gradients, cream backgrounds, confetti,
   emojis, long dashes, "no this and no that", two-word sentences. This finds any that creep back into the styles, the code or the
   pages. tools/check.mjs runs it as "look". */

/* every piece of text in a file of code, with its line. A gap where the code fills something in is \u0002 */
export function texts(src) {
  const out = []; let i = 0, line = 1, last = ''; const at = n => { for (; i < n; i++) if (src[i] === '\n') line++; };
  /* a / starts a pattern unless it comes after something you could divide */
  const pattern = () => !last || /[(,=:[!&|?{};+\-*%~^<>]$/.test(last) || /(?:^|[^\w$.])(?:return|typeof|case|in|of|void|delete|await|yield|else|do)$/.test(last);
  const template = () => {
    const from = line; let t = ''; at(i + 1);
    while (i < src.length && src[i] !== '`') {
      if (src[i] === '\\') { t += src[i + 1] === 'n' ? '\n' : src[i + 1] ?? ''; at(i + 2); }
      else if (src[i] === '$' && src[i + 1] === '{') { t += '\u0002'; at(i + 2); last = '{'; code(true); }
      else { t += src[i]; at(i + 1); }
    }
    at(i + 1); out.push([from, t]); last = '`';
  };
  const code = inside => {
    for (let deep = 0; i < src.length;) {
      const c = src[i];
      if (c === '/' && src[i + 1] === '/') { const n = src.indexOf('\n', i); at(n < 0 ? src.length : n); }
      else if (c === '/' && src[i + 1] === '*') { const n = src.indexOf('*/', i + 2); at(n < 0 ? src.length : n + 2); }
      else if (c === '\'' || c === '"') {
        const from = line; let t = ''; at(i + 1);
        while (i < src.length && src[i] !== c) if (src[i] === '\\') {
          const u = /^\\u(?:\{([0-9a-f]+)\}|([0-9a-f]{4}))/i.exec(src.slice(i, i + 12)); t += u ? String.fromCodePoint(parseInt(u[1] || u[2], 16)) : src[i + 1] === 'n' ? '\n' : src[i + 1] ?? ''; at(i + (u ? u[0].length : 2));
        } else { t += src[i]; at(i + 1); }
        at(i + 1); out.push([from, t]); last = c;
      }
      else if (c === '`') template();
      else if (c === '/' && pattern()) { let set = false; at(i + 1); while (i < src.length && (set || src[i] !== '/')) { if (src[i] === '\\') at(i + 1); else if (src[i] === '[') set = true; else if (src[i] === ']') set = false; at(i + 1); } at(i + 1); last = '/x'; }
      else { if (inside && c === '{') deep++; if (inside && c === '}' && !deep--) { at(i + 1); return; } if (!/\s/.test(c)) last = (last + c).slice(-12); else if (/\w$/.test(last) && /[\w$]/.test(src[i + 1] || '')) last += ' '; at(i + 1); }
    }
  };
  code(false); return out;
}
/* what a page says: its words, and the text kept in its labels. Tags end a sentence, apart from the ones used inside one */
const said = html => { const t = html.replace(/<(script|style|code|pre)\b[\s\S]*?<\/\1>/g, ' ').replace(/<!--[\s\S]*?-->/g, ' ');
  return [t.replace(/<\/?(?:b|i|em|strong|a|sub|sup)\b[^>]*>/g, '').replace(/<[^>]*>/g, '\u0001').replace(/&nbsp;/g, ' ').replace(/&rsquo;|&#39;/g, '’').replace(/&amp;/g, '&').replace(/&#10;/g, '\n'), ...[...t.matchAll(/\b(?:placeholder|title|aria-label|alt|content)="([^"]*)"/g)].map(m => m[1])]; };

const WORDS = [
  [/—/, 'a long dash'],
  [/[A-Za-z’)] – [A-Za-z(“‘]/, 'a dash used like a long one'],
  [/[\u{1F000}-\u{1FAFF}\u2705\u274C\u2728\u2B50\u26A1]|\p{Emoji}\uFE0F/u, 'an emoji'],
  [/\bquiet/i, 'the word “quiet”'],
  [/\bno (?!longer|more|matter|one\b)[a-z-]+(?: [a-z-]+){0,3}(?:,| and| or|\.)\s*(?:and |or )?no (?!longer|more|matter|one\b)[a-z-]+/i, '“no this and no that”'],
  [/\b(?:sparkl|seamless|effortless|supercharg|elevate your|empower|game.?chang|delightful|curated|unleash|unlock|next.level|revolution(?!ary (?:war|period)))/i, 'a word off the advert list'],
];
const PAIR = /(?:^|[\u0001\n]|[.!?]\s)\s*[“‘"']?([A-Z][^\s.!?\u0001\u0002]*\s[^\s.!?\u0001\u0002]+[.!?])(?=\s|$|\u0001|[”’"'])/;

/* read(f) gives a file's text, code the app's own files of code, pages the web pages. Says each thing it finds. (Viruses really do
   have no cell wall and no ribosomes, so the decks may say so) */
export function look({read, code, sheets, pages, say}) {
  let n = 0; const check = (f, line, t, fact) => { n++; for (const [r, what] of WORDS) if (r.test(t) && !(fact && /advert|no this/.test(what))) say(`${f}:${line} has ${what}: ${t.slice(Math.max(0, t.search(r) - 40), t.search(r) + 60).replace(/\s+/g, ' ').trim()}`);
    /* a flashcard's answer can be two words long. A sentence the site says to you isn't */
    const p = !fact && PAIR.exec(t); if (p) say(`${f}:${line} has a two-word sentence: ${p[1]}`); };
  for (const f of code) for (const [line, t] of texts(read(f))) {
    /* what Claude is asked, and patterns for reading what someone pastes, are never shown to anyone */
    if (f === 'js/ai.js' && (t.length > 130 || /\n|without em dashes/.test(t)) || /\\[sdb]/.test(t) || t === '—') continue;
    for (const x of said(t)) check(f, line, x, f.startsWith('js/data/'));
  }
  for (const f of pages) said(read(f)).forEach((x, i) => check(f, i ? 'a label' : 1, i ? x : x.replace(/[ \t]+/g, ' '), f.startsWith('revise/')));

  for (const sheet of sheets) {
  const css = read(sheet).replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')), where = i => `${sheet}:${css.slice(0, i).split('\n').length}`;
  for (const [r, what] of [[/backdrop-filter/g, 'frosted glass'], [/animation[^;}]*\binfinite\b/g, 'something that never stops moving'], [/@keyframes\s+(?:pulse|glow|shimmer|blink|float)\w*/g, 'a pulse or a glow'], [/background-clip:\s*text/g, 'text filled with a gradient'], [/hanging-punctuation\s*:/g, 'hanging-punctuation, which prints over the brackets in sums on iPhones']])
    for (const m of css.matchAll(r)) say(`${where(m.index)} has ${what}`);
  /* a gradient here is only ever stripes, a fade at an edge or a line that fills up. One made of purple isn't any of those */
  const hue = h => { const [r, g, b] = [0, 2, 4].map(i => parseInt((h.length < 6 ? h.replace(/./g, '$&$&') : h).slice(i, i + 2), 16) / 255), hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo; return {h:d ? (hi === r ? (g - b) / d + 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 % 360 : 0, l:(hi + lo) / 2, s:d}; };
  for (const m of css.matchAll(/gradient\([^;}]*/g)) for (const [, h] of m[0].matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi)) { const c = hue(h); if (c.s > .15 && c.h > 240 && c.h < 320) say(`${where(m.index)} has a purple gradient`); }
  /* the page, the cards and the boxes are white or grey. (The colours you can pick for yourself in Settings are up to you) */
  const root = /:root\s*\{[^}]*\}/.exec(css); for (const [, name, h] of (root?.[0] || '').matchAll(/--(bg|card2?|field|side|rule2?):#([0-9a-f]{6}|[0-9a-f]{3})\b/gi)) { const c = hue(h); if (c.l > .85 && c.s > .015 && c.h > 20 && c.h < 75) say(`${where(root.index)} --${name} is cream`); }
  }
  for (const f of [...code, ...sheets, 'index.html']) if (!f.startsWith('js/data/')) read(f).split('\n').forEach((l, i) => { const m = /confetti|sparkle/i.exec(l.replace(/https?:\S+/g, '')); if (m) say(`${f}:${i + 1} has ${m[0]}`); });
  return `${n.toLocaleString('en-GB')} pieces of text, and the styles`;
}
