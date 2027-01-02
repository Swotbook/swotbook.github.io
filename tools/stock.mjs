/* Writes js/data/stock.js: a short list of what there is to do in each topic (its kinds of quick practice and its exam questions), so
   the path can show each stop's steps without downloading the questions themselves. Run by tools/release.mjs, which writes it again
   whenever a question's been added. */
import './nodom.mjs';
const J = '../js/', { S } = await import(J + 'store.js'), { CATALOGUE } = await import(J + 'boards.js'), C = await import(J + 'course.js'), { deck } = await import(J + 'srs.js'), P = await import(J + 'practice.js');
const BANK = {ma:'maths', ph:'physics', ge:'geography', ch:'chemistry', bi:'biology', ps:'psychology'};
const q = s => `'${s.replace(/\\/g, '\\\\').replace(/'/g, '\\\'')}'`, key = s => /^[a-z_]\w*$/i.test(s) ? s : q(s);

export async function stock() {
  const was = S.prefs, kinds = [], papers = [];
  for (const [k, K] of Object.entries(CATALOGUE)) {
    /* quick practice: {board: {topic: 'kind kind'}}, or {option: 'kind kind'} where you choose one. A board that's nearly the same as the
       home one only says what's different */
    if (P.hasPractice(k)) {
      const B = {}; await P.loadPractice(k);
      for (const b of Object.keys(K.boards).sort((a, c) => !!K.boards[c].home - !!K.boards[a].home)) {
        S.prefs = {...was, course:{[k]:b}, year:2027, split:'ma', opts:'later', choice:{}}; await C.setCourse(S.prefs.course); const T = B[b] = {};
        for (const id of C.topicGroups(k).flatMap(g => g.ids)) {
          const ids = () => P.kindsFor(id).map(x => x.id).join(' '), r = C.topicRef(id), opts = C.HOME[k] ? deck(id).choices || [] : []; let v = ids();
          if (opts.length) { const o = {}; for (const c of opts) { S.prefs.choice = {[k + '-' + r.t]:c}; o[c] = ids(); } S.prefs.choice = {}; if (Object.values(o).some(x => x !== v)) v = o; }
          if (v) T[id.slice(3)] = v;
        }
      }
      const [home, ...rest] = Object.keys(B), one = T => Object.entries(T).map(([t, v]) => `    ${key(t)}:${typeof v === 'string' ? q(v) : `{${Object.entries(v).filter(x => x[1]).map(([o, x]) => `${key(o)}:${q(x)}`).join(', ')}}`}`).join(',\n');
      const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), n = b => { const D = Object.fromEntries(Object.entries(B[b]).filter(([t, v]) => !same(v, B[home][t]))), gone = Object.keys(B[home]).filter(t => !(t in B[b])); return !gone.length && Object.keys(D).length < 12 ? `{...${k}, ${Object.keys(D).length ? `\n${one(D)}` : ''}}` : `{\n${one(B[b])}}`; };
      kinds.push([k, `const ${k} = {\n${one(B[home])}};`, `  ${k}:{${key(home)}:${k}, ${rest.map(b => `${key(b)}:${n(b)}`).join(', ')}}`]);
    }
    /* exam questions: the marks for each, in order. * marked by level · x taken out · a, b, c the option it's on */
    const F = (await import(`${J}data/questions-${BANK[k]}.js`)).default, L = [];
    for (const [t, Q] of Object.entries(F)) {
      const opts = [...new Set(Q.map(x => x.v).filter(Boolean))], s = Q.map(x => `${x.m}${x.lv ? '*' : ''}${x.v ? 'abcdefghijkl'[opts.indexOf(x.v)] : ''}${x.x ? 'x' : ''}`).join(' ');
      L.push(`  ${q(t)}:${opts.length ? `[${q(s)}, ${opts.map(q).join(', ')}]` : q(s)}`);
    }
    papers.push(L.join(',\n'));
  }
  S.prefs = was;
  return `/* Written by tools/release.mjs (tools/stock.mjs): change the questions, not this.
   What there is to do in each topic, so the path can show a stop's steps before any questions have been downloaded.
     KINDS   {subject: {board: {topic: its kinds of quick practice}}}, or {option: kinds} where you choose one
     PAPERS  {topic in the bank: the marks for each exam question}: * marked by level · x taken out · a, b, c the option it's on, listed after */
${kinds.map(x => x[1]).join('\n')}
export const KINDS = {
${kinds.map(x => x[2]).join(',\n')}
};
export const PAPERS = {
${papers.join(',\n')}
};
`;
}
