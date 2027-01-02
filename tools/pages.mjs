/* The pages people find with a search engine: one for each subject and exam board, in revise/, a list of them all, sitemap.xml and
   robots.txt. Everything on them comes from the app's own data, so they're never out of step with it. tools/release.mjs writes them.
     node tools/pages.mjs     prints the cards and question picked for each page, to read through */
import './nodom.mjs';
import { pathToFileURL } from 'node:url';
import { CATALOGUE, SUBJECT_ORDER, courseName } from '../js/boards.js';
import { S } from '../js/store.js';
import { setCourse, topicGroups, topicIds, topicRef } from '../js/course.js';
import { deckCards, optionTopics } from '../js/srs.js';
import { loadBank, questionsFor } from '../js/questions.js';
import { show, lines, passage, around } from '../js/maths.js';
import { esc, plain } from '../js/util.js';

/* the site's address. If it changes, change it here and in index.html, privacy.html and 404.html */
export const SITE = 'https://swotbook.github.io/';

export const COURSES = SUBJECT_ORDER.flatMap(k => Object.entries(CATALOGUE[k].boards).map(([b, B]) => ({k, b, B, ...courseName(k, b)})));
const nb = n => n.toLocaleString('en-GB'), many = (n, one, more = one + 's') => `${nb(n)} ${n === 1 ? one : more}`;

/* ---------- what's on a page ---------- */
/* a line with a fraction or a root in it reads oddly in a search result, so it's not picked */
const flat = (t, k) => !/<m-[fr]\b/.test(show(t, k));
/* a flashcard that makes sense to someone who hasn't seen the deck. ALONE: the ones that don't */
const ALONE = ['b:ch-rate-equations:1', 'b:ge-nea-question-and-plan:1', 'p:ma-numerical-methods:0', 'b:ps-review-of-studies:9'];
const good = c => { if (ALONE.includes(c.id)) return false; const q = plain(c.q), a = plain(c.s || c.a); return q.length >= 18 && q.length <= 78 && a.length >= 6 && a.length <= 84 && !/^(this|it|they|another|both|the other)\b/i.test(q) && !/\n/.test(c.q + (c.s || c.a)) && flat(c.q, c.k) && flat(c.s || c.a, c.k); };
/* eight from across the course. used: the ones on this subject's other pages, so that no two are alike */
function cardsFor(T, used, turn) {
  const L = T.map(t => deckCards([t]).filter(c => good(c) && !used.has(c.id))).filter(x => x.length), n = Math.min(8, L.length), out = [];
  for (let i = 0; i < n; i++) { const D = L[Math.floor((i + (turn % 3) / 3) * L.length / n) % L.length], c = D.find((_, j) => j >= (turn * 3 + i) % D.length && !used.has(D[j].id)) || D.find(c => !used.has(c.id)); if (c) { used.add(c.id); out.push(c); } }
  return out;
}
/* one exam question, short enough to read here */
function questionOf(T, used, turn) {
  const L = T.flatMap(t => questionsFor(t)).filter(q => !q.d && !q.lv && q.m >= 3 && q.m <= 5 && q.model && q.q.length < 330 && !used.has(q.id)).sort((a, b) => Math.abs(a.m - 4) - Math.abs(b.m - 4));
  const q = L[Math.min(L.length - 1, turn * 5 + 1)]; if (q) used.add(q.id); return q;
}

/* everything about one course */
async function about(c, used, turn) {
  const {k, b} = c; S.prefs = {course:{[k]:b}, split:'ma', opts:'later', diag:'skip', choice:{}}; await setCourse(S.prefs.course); await loadBank(k);
  const T = topicIds(k), first = cardsFor(T, used, turn), q = questionOf(T, used, turn), all = new Set(deckCards(T).map(x => x.id)), per = {};
  for (const o of optionTopics()) { per[o.id] = []; for (const v of o.choices) { S.prefs.choice = {[o.key]:v}; const L = deckCards([o.id]); L.forEach(x => all.add(x.id)); per[o.id].push([v, L.length]); } }
  S.prefs.choice = {};
  const groups = topicGroups(k).map(g => ({p:g.p, d:g.d, t:g.ids.map((id, i) => ({id, n:g.t[i], cards:deckCards([id]).length, opts:per[id], qs:questionsFor(id).length}))}));
  return {...c, groups, qt:q && topicRef(T.find(t => questionsFor(t).some(x => x.id === q.id))).t, topics:T.length, cards:all.size, qs:new Set(T.flatMap(t => questionsFor(t).map(x => x.id))).size, first, q};
}

/* ---------- drawing them ---------- */
const head = ({title, desc, url, up, data}) => `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#f5f5f6">
<script src="${up}js/look-boot.js"></script>
<meta name="color-scheme" content="light">
<link rel="canonical" href="${SITE}${url}">
<link rel="icon" href="${up}img/logo.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="${up}img/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Swotbook">
<meta property="og:locale" content="en_GB">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${url}">
<meta property="og:image" content="${SITE}img/preview.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="${up}css/style.css">
<link rel="stylesheet" href="${up}css/game.css">
${data ? `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
<body class="doc">
<header class="lp-top"><div class="lp-in"><a class="lp-brand" href="${up}"><img src="${up}img/logo.png" alt="" width="32" height="32"><span>Swotbook</span></a><div class="lp-acts"><a class="btn" href="${up}">Open the app</a></div></div></header>
`;
const foot = up => `<footer class="lp-foot"><div class="lp-in"><span class="lp-brand"><img src="${up}img/logo.png" alt="" width="32" height="32"><span>Swotbook</span></span><p>Free A level revision, made by a student. Swotbook isn’t affiliated with any exam board.</p><nav aria-label="Footer"><a href="${up}revise/">All subjects</a><a href="${up}privacy.html">Privacy</a><a href="${up}privacy.html#contact">Send a message</a></nav></div></footer>
</body>
</html>
`;
const trail = L => ({'@type':'BreadcrumbList', itemListElement:L.map(([name, url], i) => ({'@type':'ListItem', position:i + 1, name, item:SITE + url}))});

function coursePage(c, all) {
  const {k, b, B, full, slug, first, q} = c, up = '../../', url = `revise/${slug}/`, go = `<a class="btn" href="${up}#take=${k}-${b}">Start revising</a>`, name = CATALOGUE[k].name;
  const desc = `Free ${full} (${B.code}) revision: ${many(c.cards, 'flashcard')} and ${many(c.qs, 'exam-style question')} with mark schemes, sorted into ${c.topics} topics. You don’t need an account.`;
  const said = x => plain(show(x, k)).replace(/\s+/g, ' ').trim(), V = q && around(q.q, k), same = all.filter(x => x.k === k && x !== c), mine = all.filter(x => x.board === c.board && x.k !== k);
  const data = {'@context':'https://schema.org', '@graph':[trail([['Swotbook', ''], ['All subjects', 'revise/'], [full, url]]),
    {'@type':'Quiz', name:`${full} flashcards`, about:{'@type':'Thing', name:`A level ${name}`}, educationalLevel:'A level', inLanguage:'en-GB', hasPart:first.map(x => ({'@type':'Question', eduQuestionType:'Flashcard', text:said(x.q), acceptedAnswer:{'@type':'Answer', text:said(x.s || x.a)}}))}]};
  const topic = t => `<li><span>${esc(t.n)}</span><span class="rv-n">${t.opts ? '' : t.cards ? many(t.cards, 'card') : 'make your own cards'}${t.qs ? `${t.opts ? '' : ' · '}${many(t.qs, 'question')}` : ''}</span>${t.opts ? `<ul>${t.opts.map(([n, x]) => `<li><span>${esc(n)}</span><span class="rv-n">${many(x, 'card')}</span></li>`).join('')}</ul>` : ''}</li>`;
  return head({title:`${full} revision: flashcards and exam questions`, desc, url, up, data}) + `<main class="lp-in doc-in rv" style="--c:var(--${k})">
<p class="rv-crumb"><a href="../">All subjects</a></p>
<h1><span class="sw"></span>${esc(full)} revision</h1>
<p class="lp-lede">There are ${many(c.cards, 'flashcard')} and ${many(c.qs, 'exam-style question')} for this course, sorted into ${c.topics} topics that follow specification ${esc(B.code)}. Each flashcard comes back just before you’d forget it, and every question has a mark scheme and a model answer.</p>
<p class="rv-go">${go}<span>It’s free, and you don’t need an account.</span></p>

<h2>Try some flashcards</h2>
<p>Say the answer to yourself, then tap to check.</p>
<div class="rv-cards">
${first.map(x => `<details><summary><span>${show(x.q, k)}</span></summary><p>${show(x.s || x.a, k)}</p>${x.s && x.s !== x.a ? `<p class="rv-w">${lines(x.a, k)}</p>` : ''}</details>`).join('\n')}
</div>
${q ? `
<h2>Try an exam-style question</h2>
<div class="rv-q"><p class="rv-m">${esc(c.qt)} · ${many(q.m, 'mark')}</p>
<p class="qtext">${lines(q.q, k)}</p>
<details class="more"><summary>Mark scheme</summary><ul class="rv-ms">${q.ms.map(([m, t]) => `<li><b>${esc(m)}</b><span>${lines(t, k, V)}</span></li>`).join('')}</ul></details>
<details class="more"><summary>Model answer</summary>${passage(q.model, k, V)}</details></div>
` : ''}
<h2>The exams</h2>
<div class="rv-tw"><table><thead><tr><th scope="col">Paper</th><th scope="col">Time</th><th scope="col">Marks</th></tr></thead><tbody>${B.exams.map(([p, t, m]) => `<tr><td>${esc(p)}</td><td>${esc(t)}</td><td>${m}</td></tr>`).join('')}</tbody></table></div>
${B.sum ? `<p>${esc(B.sum)}</p>` : ''}
<p class="note">Your exam board has the final word: check its <a href="${esc(B.spec)}" rel="noopener">page for ${esc(B.code)}</a> for changes and dates.</p>

<h2>Every topic</h2>
${c.groups.map(g => `<h3>${esc(g.p)}</h3>${g.d ? `<p class="note">${esc(g.d)}</p>` : ''}
<ul class="rv-t">${g.t.map(topic).join('')}</ul>`).join('\n')}
<p class="rv-go">${go}<span>It’s free, and you don’t need an account.</span></p>

<h2>More subjects</h2>
<p>${same.length ? `A level ${esc(name)} with another board: ${same.map(x => `<a href="../${x.slug}/">${esc(x.full)}</a>`).join(', ')}. ` : ''}Also from ${esc(c.board)}: ${mine.map(x => `<a href="../${x.slug}/">${esc(x.full.replace(/^\w+ A level /, ''))}</a>`).join(', ')}.</p>
<p class="note">Swotbook is made by a student and isn’t affiliated with or endorsed by ${esc({Edexcel:'Pearson Edexcel'}[c.board] || c.board)}. The questions are written in the style of the exam, and aren’t from past papers.</p>
</main>
` + foot(up);
}

function indexPage(L) {
  const up = '../', total = SUBJECT_ORDER.length;
  return head({title:'A level revision by subject and exam board: AQA, Edexcel and OCR', desc:`Free A level flashcards and exam-style questions for Maths, Physics, Chemistry, Biology, Geography and Psychology, set out for your exam board: AQA, Edexcel or OCR.`, url:'revise/', up, data:{'@context':'https://schema.org', '@graph':[trail([['Swotbook', ''], ['All subjects', 'revise/']])]}}) + `<main class="lp-in doc-in rv">
<h1>A level revision by subject</h1>
<p class="lp-lede">Pick your subject and exam board to see its topics, try some flashcards and have a go at an exam-style question. All of it is free.</p>
${SUBJECT_ORDER.map(k => `<section style="--c:var(--${k})"><h2><span class="sw"></span>${esc(CATALOGUE[k].name)}</h2>
<ul class="rv-t">${L.filter(c => c.k === k).map(c => `<li><a href="${c.slug}/">${esc(c.full)}</a><span class="rv-n">${many(c.cards, 'card')} · ${many(c.qs, 'question')}</span></li>`).join('')}</ul></section>`).join('\n')}
<h2>Taking something else?</h2>
<p>Add any other subject yourself, such as History or Economics, and make your own decks for it by typing, pasting or taking a photo of your notes. The quizzes, calendar and progress work just the same.</p>
<p class="rv-go"><a class="btn" href="${up}">Open Swotbook</a><span>You don’t need an account.</span></p>
</main>
` + foot(up);
}

/* every file, by its path */
export async function pages() {
  const L = []; let used, k; for (const c of COURSES) { if (c.k !== k) { used = new Set(); k = c.k; } L.push(await about(c, used, Object.keys(CATALOGUE[k].boards).indexOf(c.b))); }
  const out = new Map([['revise/index.html', indexPage(L)], ...L.map(c => [`revise/${c.slug}/index.html`, coursePage(c, L)])]);
  out.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', 'revise/', ...L.map(c => `revise/${c.slug}/`), 'privacy.html'].map(u => `<url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  out.set('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
  return Object.assign(out, {L});
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const {L} = await pages();
  for (const c of L) console.log(`\n${c.full} (${c.B.code}) · ${c.slug} · ${c.cards} cards, ${c.qs} questions, ${c.topics} topics\n${c.first.map(x => `  ${x.q} → ${x.s || x.a}   [${x.id}]`).join('\n')}\n  ? ${c.q ? `${c.q.q.replace(/\n/g, ' / ')} (${c.q.m}) [${c.q.id}]` : 'no question'}`);
}
