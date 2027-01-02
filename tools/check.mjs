/* Quick checks to run before putting anything live:
     node tools/check.mjs           everything, in a few seconds
     node tools/check.mjs cards     only the parts named: code, look, cards, questions, practice, stops, marking, bounds, release
   Nothing to install, and nothing leaves this computer. It reads all the code, every card, every exam question and every kind of
   practice question, marks a pile of answers, and says what's wrong. tools/test/walk.mjs is the one that needs a browser. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFile, execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import './nodom.mjs'; import { look } from './look.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const SUBJECTS = {ma:'maths', ph:'physics', ch:'chemistry', bi:'biology', ge:'geography', ps:'psychology'}, load = f => import(`../js/${f}.js`);
const walk = dir => fs.readdirSync(path.join(ROOT, dir), {withFileTypes:true}).flatMap(d => d.isDirectory() ? walk(`${dir}/${d.name}`) : [`${dir}/${d.name}`]);
const wrong = [], say = (part, m) => wrong.push(`${part}: ${m}`);

const CHECKS = {
  /* it all runs, in every browser that's likely to turn up, and gives nothing away */
  async code() {
    const files = [...['js', 'tools', 'move', 'supabase', 'Swotbook'].flatMap(walk), 'sw.js'].filter(f => /\.m?js$/.test(f) && !f.startsWith('js/lib/')), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'check-')), left = [...files];
    await Promise.all(Array.from({length:4}, async (_, i) => { while (left.length) { const f = left.pop(), copy = path.join(tmp, i + '.mjs'); fs.writeFileSync(copy, read(f)); await new Promise(done => execFile(process.execPath, ['--check', copy], (e, _o, err) => { if (e) say('code', `${f} doesn’t run: ${/^\w*Error: .*/m.exec(err)?.[0]}`); done(); })); } }));
    fs.rmSync(tmp, {recursive:true});
    /* Safari before 16.4 can't read a pattern that looks behind itself, and stops the whole page */
    for (const f of files) if (!f.startsWith('tools/')) read(f).split('\n').forEach((l, i) => { if (/\(\?<[!=]/.test(l)) say('code', `${f}:${i + 1} has a pattern that looks behind, which older iPhones can’t read`); });
    for (const f of [...files, 'index.html', 'privacy.html', '404.html', 'README.md', ...walk('supabase'), ...walk('docs'), ...walk('move')]) {
      const t = read(f); if (/sb_secret_\w{8}|-----BEGIN [A-Z ]*PRIVATE KEY|\beyJ[\w-]{20,}\.eyJ/.test(t)) say('code', `${f} has a SECRET KEY in it. Take it out, and make a new one: this repository is public`);
      const mail = /[\w.+-]+@[\w-]+\.(?!example\b)[a-z]{2,}/i.exec(t.replace(/@[\w-]+\/[\w-]+|[\w.+-]+@(example|you)\.\w+/g, '')); if (mail && !/^you@|\.js$/.test(mail[0])) say('code', `${f} has an email address in it`);
    }
    /* typed.js uses maths.js as it loads, so maths.js must never lead to it, however far round */
    const seen = new Set(); (function follow(f) { if (seen.has(f)) return; seen.add(f); for (const m of read(f).matchAll(/^(?:import|export)\b(?:[^;'"]*?\bfrom)?\s*['"](\.[^'"]+\.js)['"]/gm)) follow(path.posix.normalize(path.posix.join(path.posix.dirname(f), m[1]))); })('js/maths.js');
    if (seen.has('js/typed.js')) say('code', 'js/maths.js leads to js/typed.js, which would then load first and stop the page');
    return `${files.length} files of code`;
  },

  /* nothing on it that makes a site look like nobody wrote it (tools/look.mjs), and the intro page's flashcards are real ones */
  async look() {
    const code = walk('js').filter(f => f.endsWith('.js') && !f.startsWith('js/lib/')), pages = ['index.html', 'privacy.html', '404.html', ...['supabase', 'move', 'Swotbook', 'revise'].flatMap(walk).filter(f => f.endsWith('.html'))];
    const what = look({read, code, sheets:walk('css'), pages, say:m => say('look', m)}), { TRY } = await load('views/intro');
    for (const [k, L] of Object.entries(TRY)) {
      const all = new Set(); (function every(x) { if (Array.isArray(x)) { if (typeof x[0] === 'string') all.add(x.filter(v => typeof v === 'string').join('\n')); x.forEach(every); } else if (x && typeof x === 'object') { if (typeof x.q === 'string') all.add(Object.values(x).filter(v => typeof v === 'string').join('\n')); Object.values(x).forEach(every); } })(Object.values(await load(`data/cards-${SUBJECTS[k]}`)));
      for (const [, q, a] of L) if (![...all].some(t => { const p = t.split('\n'); return p[0] === q && p.includes(a); })) say('look', `the intro page has a ${SUBJECTS[k]} card that isn’t in the decks: ${q}`);
    }
    return what;
  },

  /* three different wrong answers each, nothing asked twice in a topic, and every board's lists point at cards that are there */
  async cards() {
    const { CATALOGUE } = await load('boards'), { slug } = await load('util'), same = s => String(s).replace(/[\s.]+/g, ' ').trim(); let n = 0;
    for (const [k, name] of Object.entries(SUBJECTS)) {
      const C = await load(`data/cards-${name}`), W = k === 'ma' ? {} : (await load(`data/wrong-${name}`)).default, text = {};
      for (const [t, d] of Object.entries(C.default)) for (const [key, L] of d.v ? Object.entries(d.v).map(([o, x]) => [`${t}:${slug(o)}`, x.c]) : [[t, d.c || []]]) {
        const seen = new Set(); n += L.length;
        L.forEach(([q, a], i) => {
          if (!q || !a) say('cards', `${key} ${i} is half empty`); if (seen.has(same(q))) say('cards', `${key} asks twice: ${q}`); seen.add(same(q)); text[`${key}:${i}`] = q; if (k === 'ma') return;
          const w = W[key]?.[i]; if (w?.length !== 3) return say('cards', `${key} ${i} needs three wrong answers, and has ${w?.length || 0}`);
          if (new Set([a, ...w].map(same)).size !== 4) say('cards', `${key} ${i} has the same answer twice: ${[a, ...w].join(' | ')}`);
        });
      }
      for (const [b, board] of Object.entries(CATALOGUE[k].boards)) { const topics = board.groups.flatMap(g => g.t.map(x => Array.isArray(x) ? x[1] : `${k}-${slug(x)}`)); if (new Set(topics).size !== topics.length) say('cards', `${name}, ${b}: a topic is in the list twice`); for (const id of Object.keys(C.alias?.[b] || {})) if (!topics.includes(id)) say('cards', `${name}, ${b}: cards are lent to ${id}, which isn’t one of its topics`); }
    }
    return `${n.toLocaleString('en-GB')} cards written out, besides the ones made from lists`;
  },

  /* the marks add up, the levels meet, and the model answer gets full marks from the app's own marker */
  async questions() {
    const { spotted, marksOf } = await load('questions'); let n = 0;
    for (const name of Object.values(SUBJECTS)) for (const [t, L] of Object.entries((await load(`data/questions-${name}`)).default)) L.forEach((q, i) => {
      if (q.x) return; n++; const no = m => say('questions', `${t} ${i} ${m}`); for (const f of ['m', 'q', 'ms', 'model', 'tip']) if (q[f] == null || q[f] === '') return no(`has no ${f}`);
      const worth = L => L.reduce((a, p) => a + marksOf(p[0]), 0), got = q.ms.filter(p => spotted(p, q.model)), missed = q.ms.find(p => !got.includes(p))?.[1].slice(0, 80);
      if (q.lv) {
        if (q.lv[0][2] !== q.m || q.lv.at(-1)[1] !== 1 || q.lv.some((l, j) => l[1] > l[2] || j && l[2] !== q.lv[j - 1][1] - 1)) no('has levels that don’t meet');
        if (got.length < q.ms.length * .7) no(`: the model answer only makes ${got.length} of the ${q.ms.length} points`);
      } else if (worth(q.ms) < q.m) no(`is out of ${q.m}, but its points only add up to ${worth(q.ms)}`);
      else if (worth(got) < q.m) no(`: the model answer only gets ${worth(got)} out of ${q.m}. It misses “${missed}”`);
    });
    return `${n} exam questions`;
  },

  /* makes 25 of every kind. Typed the way a student would, its own answer has to be right and the slips it looks for wrong */
  async practice() {
    const { S } = await load('store'), P = await load('practice'), SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ˣⁿᵗʸᵏ', plain = s => s.replace(new RegExp(`[${SUP}]+`, 'g'), r => `^(${[...r].map(c => '0123456789+-xntyk'[SUP.indexOf(c)]).join('')})`).replace(/−/g, '-').replace(/×/g, '*').replace(/√/g, 'sqrt').replace(/π/g, 'pi');
    const type = (b, keys) => { const f = keys ? plain : s => s; return b.t === 'p' ? b.v : b.t === 'l' ? b.L.map(x => f(x.s)).join(', ') : f(b.s) + (b.c ? ' + c' : '') + (b.u && keys ? ' ' + b.u : ''); }; let kinds = 0, n = 0;
    for (const k of ['ma', 'ph', 'ch', 'bi']) {
      S.prefs = {course:{[k]:k === 'ma' ? 'edexcel' : 'aqa'}}; await P.loadPractice(k); const ids = new Set();
      for (const kind of Object.values((await load(`data/practice-${SUBJECTS[k]}`)).default).flat()) {
        if (ids.has(kind.id)) say('practice', `two kinds are called ${kind.id}`); ids.add(kind.id); kinds++; let told = 0; const no = (q, m) => { if (!told++) say('practice', `${kind.id}: ${m} (${q.q.slice(0, 90)})`); };
        for (let i = 0; i < 25; i++) {
          const q = P.make(kind, 7919 * i + 13, k); n++;
          for (const keys of [false, true]) { const x = q.a.map(b => type(b, keys)), r = P.mark(q, x); if (r.st !== 'right') no(q, `its own answer ${JSON.stringify(x)} is marked ${r.st}`); }
          for (const [a] of q.t || []) {
            if (Array.isArray(a) && a.some(v => v !== null && !Number.isFinite(v))) continue;
            const x = typeof a === 'string' ? [plain(a) + (q.a[0].c ? '+c' : '')] : Array.isArray(a) ? q.a.map((b, j) => b.t === 'p' ? a[j] ?? b.v : a[j] == null ? type(b, true) : String(+a[j].toPrecision(6))) : [type(a, true)];
            const r = P.mark(q, x); if (r.st === 'right') no(q, `a slip, ${JSON.stringify(x)}, is marked right`); if (r.st === 'what' || r.st === 'blank') no(q, `can’t read one of its own slips, ${JSON.stringify(x)}`);
          }
        }
      }
    }
    return `${kinds} kinds of practice question, ${n.toLocaleString('en-GB')} made and marked`;
  },

  /* the parts big topics are cut into (js/parts.js): every card, question and kind of practice has a part, no card or question has two,
     and on every board a topic's stops hold all of its cards between them */
  async stops() {
    const { _parts, _index, stopsOf } = await load('parts'), { CATALOGUE } = await load('boards'), { S } = await load('store'), C = await load('course'), R = await load('srs'), P = await load('practice'), was = S.prefs; let n = 0;
    for (const [k, T] of Object.entries(_parts)) {
      const D = (await load('data/cards-' + SUBJECTS[k])).default, Q = (await load('data/questions-' + SUBJECTS[k])).default, I = _index(k), lists = new Set(Object.keys(I.cards).map(id => id.replace(/:\d+$/, ''))), slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), no = m => say('stops', `${SUBJECTS[k]}: ${m}`);
      const real = Object.entries(D).flatMap(([t, d]) => [...(d.c || []).map((_, i) => `b:${t}:${i}`), ...Object.entries(d.v || {}).flatMap(([v, x]) => x.c.map((_, i) => `b:${t}:${slug(v)}:${i}`))]), there = new Set(real);
      for (const id of real) if (lists.has(id.replace(/:\d+$/, '')) && !I.cards[id]) no(`${id} isn’t in a part. Add it to one in js/parts.js`);
      const count = {}; for (const [key, [name, cards, , qs]] of Object.entries(T)) { if (!name || !/^[a-z]+$/.test(key)) no(`the part ${key} needs a name`); const L = cards.split(', ').map(x => { const i = x.indexOf(' '); return [x.slice(0, i), x.slice(i)]; }), each = s => s.split(' ').filter(Boolean).flatMap(x => { const [a, b = a] = x.split('-').map(Number); return Array.from({length:b - a + 1}, (_, i) => a + i); }); for (const [d, s] of L) for (const i of each(s)) { const id = `b:${k}-${d}:${i}`; count[id] = (count[id] || 0) + 1; if (!there.has(id)) no(`${key} has ${id}, which isn’t there`); } for (const i of each(qs)) { const id = `q:${k}-${L[0][0].split(':')[0]}:${i}`; count[id] = (count[id] || 0) + 1; } }
      for (const [id, x] of Object.entries(count)) if (x > 1) no(`${id} is in ${x} parts`);
      const home = new Set([...lists].map(x => x.split(':')[1])); for (const t of home) (Q[t] || []).forEach((_, i) => { if (!count[`q:${t}:${i}`]) no(`question q:${t}:${i} isn’t in a part`); }); for (const id in count) if (id.startsWith('q:') && !Q[id.split(':')[1]]?.[+id.split(':')[2]]) no(`${id} isn’t there`);
      const prac = P.hasPractice(k) ? new Set() : null;
      for (const b of Object.keys(CATALOGUE[k].boards)) {
        S.prefs = {...was, course:{[k]:b}, year:2027, split:'ma', opts:'later', choice:{}}; await C.setCourse(S.prefs.course); if (prac) await P.loadPractice(k);
        for (const id of C.topicGroups(k).flatMap(g => g.ids)) for (const o of R.deck(id).choices || ['']) {
          S.prefs.choice = o ? {[k + '-' + C.topicRef(id).t]:o} : {}; const L = stopsOf(id), all = R.deck(id).cards.map(c => c.id); n++; if (!L.length) no(`${id} on ${b} has no stops`);
          if (prac && C.HOME[k] && home.has(id)) for (const x of P.kindsFor(id)) if (!I.kinds[x.id]) no(`practice ${x.id} isn’t in a part`);
          if (L.length > 1) { const got = L.flatMap(s => s.cards); if (got.length !== all.length || new Set(got).size !== got.length) no(`${id}${o ? ` (${o})` : ''} on ${b}: its stops have ${got.length} cards and it has ${all.length}`); for (const s of L) if (s.cards.length < 5) no(`${s.id} on ${b} has only ${s.cards.length} cards`); }
        }
      }
    }
    S.prefs = was; return `${Object.values(_parts).reduce((a, T) => a + Object.keys(T).length, 0)} parts of big topics, on every board`;
  },

  /* answers and sums the way students really type them (tools/test/), which have caught the marker out before */
  async marking() {
    const files = ['practice', 'numbers', 'own', 'answers', 'typing', 'calculator', 'keys'], said = await Promise.all(files.map(f => new Promise(done => execFile(process.execPath, [path.join(ROOT, `tools/test/${f}.mjs`)], {maxBuffer:1e8}, (e, out, err) => {
      if (e) for (const l of out.split('\n').filter(l => l.startsWith('WRONG')).slice(0, 20).concat(/WRONG/.test(out) ? [] : [err.slice(0, 300)])) say('marking', `${f}: ${l.replace(/^WRONG,? /, '')}`); done(parseInt(/(\d+) (?:checks|lines|points), /.exec(out)?.[1]) || 0);
    }))));
    return `${said.reduce((a, b) => a + b).toLocaleString('en-GB')} typed answers and sums`;
  },

  /* the grade boundaries in js/bounds.js: every series and every paper, each grade below the one above it, adding up to the whole A level */
  async bounds() {
    const { _table, gradeAt, placeOf, gradeOfPlace } = await load('bounds'), { CATALOGUE } = await load('boards'), T = _table(), last = new Date().getFullYear() - (new Date().getMonth() < 8 ? 1 : 0), away = {}; let n = 0;
    const down = (L, top) => L.length === 6 && L.every((v, i) => v > 0 && v < (i ? L[i - 1] : top));
    for (const [k, K] of Object.entries(CATALOGUE)) for (const B of Object.values(K.boards)) {
      const P = B.exams.map(e => e[2]), of = P.reduce((a, b) => a + b), name = `${B.label} ${SUBJECTS[k]}`;
      for (let y = K.from || 2018; y <= last; y++) {
        const r = T[B.code]?.[y]; if (!r) { (away[`${B.label} ${y}`] ||= []).push(SUBJECTS[k]); continue; } n++; const no = m => say('bounds', `${name} ${y}: ${m}`);
        if (!down(r.all, r.of)) no(`its grades don’t go down in order: ${r.all}`); if (r.p.length !== P.length) no(`it has ${r.p.length} papers, and there should be ${P.length}`); else r.p.forEach((p, i) => { if (!down(p, P[i])) no(`Paper ${i + 1}’s grades don’t go down in order: ${p}`); });
        if (B.code !== '9PS0') r.all.forEach((v, i) => { const gap = v - r.p.reduce((a, p) => a + p[i], 0); if (gap < -3 || gap > Math.max(0, r.of - of) + 3) no(`its papers don’t add up to the whole A level (${r.all})`); });      // Edexcel Psychology's papers are scaled
        r.p.forEach((p, i) => p.forEach((v, j) => { const g = gradeAt(p, v).g, at = placeOf({at:p, of:P[i]}, v); if (g !== 'A*ABCDE'.match(/A\*|./g)[j] || gradeOfPlace(at) !== g || gradeAt(p, v - 1).more !== 1) no(`${v} on Paper ${i + 1} should be just enough for its grade`); }));
      }
    }
    const gone = Object.entries(away).map(([w, L]) => `${w} (${L.length} ${L.length === 1 ? 'subject' : 'subjects'})`); return `the grade marks for ${n} series${gone.length ? `. Not here yet: ${gone.join(', ')}` : ''}`;
  },

  /* the offline list, the intro page and the pages for search engines match the code */
  async release() {
    try { return execFileSync(process.execPath, [path.join(ROOT, 'tools/release.mjs'), '--check'], {encoding:'utf8', stdio:['ignore', 'pipe', 'inherit']}).trim(); }
    catch (e) { say('release', String(e.stdout).trim()); return 'the list of files'; }
  },
};

const asked = process.argv.slice(2), odd = asked.find(x => !Object.hasOwn(CHECKS, x)); if (odd) { console.error(`There’s no check called ${odd}. There’s ${Object.keys(CHECKS).join(', ')}`); process.exit(2); }
for (const name of asked.length ? asked : Object.keys(CHECKS)) { const before = wrong.length, what = await CHECKS[name](); console.log(`${wrong.length > before ? '✗' : '✓'} ${name}: ${what}`); }
for (const w of wrong.slice(0, 60)) console.log('  ' + w); if (wrong.length > 60) console.log(`  and ${wrong.length - 60} more`);
console.log(wrong.length ? `${wrong.length} to put right` : 'All good'); process.exit(wrong.length ? 1 : 0);
