/* Uses Swotbook the way a student would, in a real browser, on a phone, a small phone and a laptop:
     node tools/test/walk.mjs               everything, in a minute or two
     node tools/test/walk.mjs phone new     only a size (phone, small or laptop) or a part (new, back, study, share or offline)
   It needs Playwright (npm install -g playwright, then npx playwright install chromium). The site is served from this folder and
   everything else is blocked, so nothing here touches the real site, its database or its count of visitors. */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { execSync } from 'node:child_process';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), need = createRequire(import.meta.url), asked = process.argv.slice(2);
let pw; for (const from of ['playwright', () => path.join(execSync('npm root -g').toString().trim(), 'playwright')]) try { pw ||= need(typeof from === 'string' ? from : from()); } catch (e) {}
if (!pw) { console.error('This needs Playwright: npm install -g playwright, then npx playwright install chromium'); process.exit(2); }

const TYPES = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.txt':'text/plain', '.xml':'application/xml'};
const server = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, body) => { r.writeHead(e ? 404 : 200, {'content-type':TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control':'no-cache'}); r.end(e ? '' : body); }); });
await new Promise(ok => server.listen(0, '127.0.0.1', ok)); const SITE = `http://localhost:${server.address().port}/`;

let bad = 0, done = 0; const sleep = ms => new Promise(r => setTimeout(r, ms));
const day = n => { const d = new Date(Date.now() + n * 864e5); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-'); };
/* someone three weeks in */
const student = () => ({hw:[{id:'h1', subj:'bi', title:'Membranes worksheet', due:day(1), done:false}, {id:'h2', subj:'ph', title:'Practical write-up', due:day(-1), done:false}], ev:[{id:'e1', t:'mock', title:'Biology mock', d:day(12), k:'bi'}],
  sess:[0, 1, 2, 4].map(i => ({id:'s' + i, date:day(-i), subj:['bi', 'ph', 'ma'][i % 3], topic:['bi-cell-structure', 'ph-electricity', 'ma-integration'][i % 3], mins:30, kind:'Flashcards'})), conf:{'bi-cell-structure':3, 'ph-electricity':1}, known:{}, my:[{id:'m1', topic:'my-one', q:'What does the RER do?', a:'Makes and folds proteins'}], decks:[{id:'my-one', n:'My own deck', k:'bi', at:Date.now()}],
  srs:Object.fromEntries(['bi-cell-structure', 'bi-biological-molecules'].flatMap(t => Array.from({length:9}, (_, i) => [`b:${t}:${i}`, {i:i % 5, e:2.3, r:3, l:0, d:day(i % 5 - 2)}]))), stats:{days:Object.fromEntries(Array.from({length:18}, (_, i) => [day(-i), {n:12 + i % 7, ok:9, nw:3}]))},
  prefs:{course:{ma:'edexcel', ph:'aqa', bi:'aqa', ge:'edexcel'}, year:new Date().getFullYear() + 1, split:'ma', opts:'later', diag:'skip'}, exq:[], myq:[], qz:[]});

/* runs in the page: words, buttons and pictures that go past the edge of the screen, or of a box that hides what sticks out; words
   too wide for their button; and words split over two lines. The page never scrolls sideways (overflow-x:clip in css/style.css), so its width doesn't say. Things you can scroll to are fine */
const cutOff = () => {
  const W = document.documentElement.clientWidth, found = new Set(), within = [...document.querySelectorAll('dialog[open]')].at(-1) || document.body, up = function* (e) { for (; e && e !== document.documentElement; e = e.parentElement) yield [e, getComputedStyle(e)]; };
  const hidden = e => { for (const [x, s] of up(e)) if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0 || x.getAttribute('aria-hidden') === 'true' || /inset\(50%|rect\(0/.test(s.clipPath + s.clip)) return true; return false; };
  const boxes = new Map(), box = (e, own) => { const at = own ? e : e.parentElement; if (!boxes.has(at)) boxes.set(at, find(at)); return boxes.get(at); };
  const find = at => { for (const [x, s] of up(at)) { if (x === document.body) return null; if (/auto|scroll/.test(s.overflowX) && x.scrollWidth > x.clientWidth + 1) return 'scrolls'; if (/hidden|clip/.test(s.overflowX)) return s.textOverflow === 'ellipsis' || s.webkitLineClamp !== 'none' ? 'scrolls' : x.getBoundingClientRect(); if (s.position === 'fixed') return null; } return null; };
  const look = (e, r, words, own) => {
    if (r.width < 1 || r.height < 1) return; const b = box(e, own); if (b === 'scrolls') return; const off = r.right > W + 1.5 || r.left < -1.5;
    if (off ? b && (b.left >= W || b.right <= 0) : !b || r.right <= b.right + 2 && r.left >= b.left - 2 || r.right < b.left || r.left > b.right || r.bottom < b.top || r.top > b.bottom) return; if (!hidden(e)) found.add(words.replace(/\s+/g, ' ').trim().slice(0, 60) || e.tagName);
  };
  const T = document.createTreeWalker(within, NodeFilter.SHOW_TEXT), range = document.createRange();
  for (let n; (n = T.nextNode());) {
    const e = n.parentElement; if (!n.data.trim() || /^(SCRIPT|STYLE|NOSCRIPT|OPTION|TEXTAREA)$/.test(e.tagName) || !e.checkVisibility()) continue;
    range.selectNodeContents(n); const b = e.closest('button')?.getBoundingClientRect();
    for (const r of range.getClientRects()) { look(e, r, n.data, true); if (b && r.width > 1 && (r.right > b.right + 1 || r.left < b.left - 1) && !hidden(e)) found.add('too wide for its button: ' + n.data.trim()); }
    if (range.getClientRects().length > 1) for (const m of n.data.matchAll(/[A-Za-z’]{3,}/g)) { range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length); const L = [...range.getClientRects()].filter(r => r.width > 1); if (L.length > 1 && L.at(-1).top > L[0].bottom - 4 && !hidden(e)) found.add('split over two lines: ' + m[0]); }
  }
  for (const e of within.querySelectorAll('button,input,select,textarea,a[href],img,iframe,summary')) if (e.checkVisibility()) look(e, e.getBoundingClientRect(), e.getAttribute('aria-label') || e.textContent || '');
  return [...found];
};

const PARTS = {
  /* the first visit: the intro, picking subjects, the first deck */
  async new({open, ok, fits}) {
    const p = await open(); ok(await p.tab() === 'welcome', 'a first visit shows the intro', await p.tab()); await fits(p, 'the intro');
    await p.click('#wStart'); await p.click('[data-k=ph][data-b=aqa]'); await p.click('[data-k=ma]'); await p.click('[data-y]'); await p.click('#wGo'); await p.click('[data-from=made]'); await sleep(500);
    if (await p.locator('#wOpt').count()) await p.click('#wOpt'); await p.waitForFunction(() => document.body.dataset.tab === 'today', null, {timeout:6000}).catch(() => {}); ok(await p.tab() === 'today', 'picking subjects leads to Today', await p.tab()); await fits(p, 'Today');
    await p.reload(); await p.started(); ok(await p.tab() === 'today', 'and it’s remembered', await p.tab());
  },
  /* every page, with three weeks of work saved */
  async back({open, ok, fits}) {
    const p = await open(student()); ok(await p.tab() === 'today', 'coming back opens Today', await p.tab());
    for (const t of ['today', 'cards', 'questions', 'subjects', 'plan', 'homework', 'exams', 'progress', 'prefs']) { await p.go(t); ok(await p.tab() === t, `${t} opens`, await p.tab()); await fits(p, t); if (t === 'plan') { await p.evaluate(() => { if (document.querySelector('#ttSet').hidden || !document.querySelector('#ttSet').offsetHeight) document.querySelector('#ttEdit').click(); }); await sleep(250); ok(await p.locator('#ttOff button').first().isVisible(), 'the calendar’s times open'); await fits(p, 'the calendar’s times'); } }
    await p.evaluate(() => document.querySelectorAll('#p-prefs details').forEach(d => { d.open = true; })); await fits(p, 'Settings with everything open');
    await p.keyboard.press('/'); await sleep(300); await p.keyboard.type('photosynthesis'); await sleep(500); ok(await p.locator('dialog[open]').count() && /photosynthesis/i.test(await p.textContent('dialog[open]')), 'search finds a topic');
  },
  /* the things students spend their time on */
  async study({open, ok, fits}) {
    const p = await open(student());
    await p.run('js/views/study.js', 'startSession', 'a:bi-cell-structure', 'cards'); const left = async () => parseInt(await p.textContent('#sLeft')), before = await left();
    for (let i = 0; i < 9; i++) { const b = await p.evaluate(() => { const on = e => { const r = e.getBoundingClientRect(), h = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.width && h && e.contains(h); }; return ['#sNext', '#sReveal', '#r3', '#sPick [data-o]'].find(s => { const e = document.querySelector(s); return e && on(e); }); }); if (b) await p.click(b); await sleep(450); }
    ok(await left() < before, 'flashcards turn over and get rated', [before, await left()]); await fits(p, 'a flashcard');
    await p.run('js/views/quiz.js', 'startQuiz', 'bi', 'cards'); await p.click('.qzopts button >> nth=0'); await sleep(300); ok(await p.locator('.qzopts .right, .qzopts [class*=right]').count(), 'a quiz marks the answer'); await fits(p, 'a quiz');
    await p.evaluate(async () => (await import('/js/views/practice.js')).startPractice({ids:(await import('/js/course.js')).topicIds('ma'), from:'cards'})); await sleep(900); ok((await p.innerText('#p-practice')).length > 60, 'quick practice makes a question'); await fits(p, 'quick practice');
    await p.evaluate(async () => { const q = await import('/js/questions.js'); await q.loadBank('ph'); const L = (await import('/js/course.js')).topicIds('ph').flatMap(t => q.questionsFor(t)); (await import('/js/views/exam.js')).openQuestion(L[3].id, 'questions'); }); await sleep(600); ok(await p.tab() === 'exam', 'an exam question opens', await p.tab()); await fits(p, 'an exam question');
    await p.run('js/views/formulae.js', 'openFormulae', {k:'ph'}); ok((await p.innerText('dialog[open]')).length > 300, 'the formula sheet opens'); await fits(p, 'the formula sheet'); await p.evaluate(() => document.querySelector('dialog[open]').close());
    await p.run('js/views/account.js', 'openAccount', 'signup'); ok(/13 or over/.test(await p.innerText('dialog[open]')), 'the sign-up sheet opens'); await fits(p, 'the sign-up sheet'); await p.evaluate(() => document.querySelector('dialog[open]').close());
    const was = await p.evaluate(async () => { const {S, saveLocal} = await import('/js/store.js'); saveLocal(); return S.stats.days; }); await p.reload(); await p.started(); ok(JSON.stringify(await p.evaluate(async () => (await import('/js/store.js')).S.stats.days)) === JSON.stringify(was), 'and all of it is still there after closing the page');
  },
  /* a deck sent to a friend, and a link with rubbish in it */
  async share({open, ok}) {
    const p = await open(student()), link = await p.evaluate(async () => { const m = await import('/js/share.js'); return m.deckLink ? m.deckLink('my-one') : ''; });
    if (link) { const q = await open(); await q.goto(SITE + new URL(link).hash); await sleep(1500); ok(/My own deck/.test(await q.innerText('body')), 'a friend’s deck opens from its link', link.slice(0, 80)); }
    const r = await open(student()); await r.goto(SITE + '?x#deck=z<script>alert(1)</script>%00'); await r.started(); await sleep(500); ok(await r.tab(), 'a broken link still opens the app', await r.tab());
  },
  /* no internet at all */
  async offline({open, ok, context}) {
    const p = await open(student()); const ready = await p.evaluate(() => Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise(r => setTimeout(r, 30000, false))]));
    if (!ready) return ok(false, 'there’s no offline copy after half a minute. If you’ve changed a file, run node tools/release.mjs <number> first');
    await p.waitForFunction(async () => { let n = 0; for (const k of await caches.keys()) n += (await (await caches.open(k)).keys()).length; return n > 110; }, null, {timeout:30000, polling:500}).catch(() => {});
    await context().setOffline(true); await p.goto(SITE + '?later#cards'); await p.started(); ok(await p.tab() === 'cards', 'opens with no internet', await p.tab()); ok((await p.innerText('#p-cards')).length > 200, 'with its decks'); await context().setOffline(false);
  },
};

const SIZES = {phone:[390, 844], small:[320, 640], laptop:[1280, 860]}, browser = await pw.chromium.launch(), only = names => { const L = names.filter(n => asked.includes(n)); return L.length ? L : names; };
for (const size of only(Object.keys(SIZES))) for (const part of only(Object.keys(PARTS))) {
  const [width, height] = SIZES[size], ok = (yes, what, seen) => { done++; if (!yes) { bad++; console.log(`✗ ${size}, ${part}: ${what}${seen === undefined ? '' : ' ' + JSON.stringify(seen).slice(0, 300)}`); } }, made = [], errors = [];
  const open = async data => {
    const c = await browser.newContext({viewport:{width, height}, hasTouch:size !== 'laptop', locale:'en-GB'}), p = await c.newPage(); made.push(c); p.setDefaultTimeout(8000);
    await c.route(u => u.origin !== new URL(SITE).origin, r => r.abort()); p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load resource/.test(m.text())) errors.push(m.text()); });
    p.started = () => p.waitForFunction(() => document.body?.dataset.tab, null, {timeout:15000}); p.tab = () => p.evaluate(() => document.body.dataset.tab); p.go = async t => { await p.evaluate(t => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); location.hash = t; }, t); await sleep(350); };
    p.run = async (file, name, ...args) => { await p.evaluate(async ([f, n, a]) => { (await import('/' + f))[n](...a); }, [file, name, args]); await sleep(700); };
    await c.addInitScript(d => { if (!localStorage.getItem('swotbook-count')) { localStorage.setItem('swotbook-count', 'off'); localStorage.setItem('swotbook-buddy', JSON.stringify({intro:1, greet:'2099-01-01'})); if (d) localStorage.setItem('alevel-revision-v1', d); } }, data ? JSON.stringify(data) : '');
    await p.goto(SITE); await p.started(); await sleep(700); return p;
  };
  const fits = async (p, what) => { const L = await p.evaluate(cutOff); ok(!L.length, `${what}: cut off at the edge`, L); };
  try { await PARTS[part]({open, ok, fits, context:() => made.at(-1)}); } catch (e) { ok(false, 'stopped: ' + e.message.split('\n')[0]); }
  ok(!errors.length, 'errors', errors); for (const c of made) await c.close();
}
await browser.close(); server.close(); console.log(bad ? `${bad} of ${done} went wrong` : `All ${done} went right`); process.exit(bad ? 1 : 0);
