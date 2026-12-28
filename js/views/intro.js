/* The intro page: what Swotbook is, how it works and the questions people ask. js/views/welcome.js shows it, and tools/release.mjs
   writes the website's copy of it into index.html, so a first visit has something to read straight away instead of waiting for
   the code, and search engines can read it too.
   Everything it says is true of this site: no reviews, user numbers or board logos, and the card and question counts are rounded
   down from the built-in decks (decks only ever grow). */
import { esc } from '../util.js';
import { CATALOGUE, SUBJECT_ORDER, courseName } from '../boards.js';
import { FEEDBACK_URL, SUPABASE_URL, SUPABASE_ANON_KEY } from '../config.js';

const CARDS = '3,000', QS = '650';   // 3,172 cards and 659 questions when this was written
const inClaude = () => !!globalThis.window?.claude;
const accounts = () => !!(SUPABASE_URL && SUPABASE_ANON_KEY) && !inClaude();

/* line icons, drawn like the ones in the app's menu */
const I = {
  cards:'<rect x="3" y="7.5" width="13.5" height="13" rx="2"/><path d="M7.5 7.5V5.5a2 2 0 0 1 2-2H19a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2h-2.5"/>',
  exam:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  spec:'<path d="M4 19.5V5.5A2.5 2.5 0 0 1 6.5 3H20v14H6.5A2.5 2.5 0 0 0 4 19.5zm0 0A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  plan:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  quiz:'<path d="M13.5 2 4.5 13.5h6.2L9.6 22l9.4-12.2h-6.4z"/>',
  today:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  pen:'<path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17zM14 8l3 3"/>',
  scan:'<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.5-2h4.8l1.5 2h1.6A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.4"/>',
  check:'<path d="M5 12.5l4.2 4.2L19 7"/>',
  sync:'<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4"/>',
};
export const ico = (k, cls = 'lp-ico') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;

/* the picture next to the headline: the app itself, drawn in HTML, with Pip cheering an answer */
const SHOT = () => `<div class="lp-shot" aria-hidden="true">
  <div class="lpa">
    <div class="lpa-bar"><i></i><i></i><i></i></div>
    <div class="lpa-app">
      <div class="lpa-side"><b class="lpa-brand"><img src="img/logo.png" alt="" width="18" height="18">Swotbook</b>
        ${[['today', 'Today'], ['cards', 'Flashcards'], ['exam', 'Questions'], ['spec', 'Subjects'], ['plan', 'Calendar']].map(([k, t], i) => `<span${i ? '' : ' class="on"'}>${ico(k, '')}${t}</span>`).join('')}
        <span class="lpa-streak"><b>6</b> day streak</span></div>
      <div class="lpa-main">
        <p class="lpa-eye">Good evening</p>
        <p class="lpa-h">Today</p>
        <div class="lpa-tiles"><div><b>24</b><span>cards to review</span></div><div><b>42</b><span>days to Chemistry Paper 1</span></div><div class="lpa-goal"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15"/><circle class="on" cx="18" cy="18" r="15" pathLength="100" stroke-dasharray="70 100"/></svg><span>Daily goal</span></div></div>
        <div class="lpa-q"><span class="lpa-chip"><i style="--c:var(--ma)"></i>Maths · Further differentiation</span>
          <p>What is the derivative of sin 3x?</p>
          <div class="lpa-opts"><span>−cos 3x</span><span class="ok">3 cos 3x ${ico('check', '')}</span><span>cos 3x</span></div></div>
      </div>
    </div>
  </div>
  <div class="lpa-pip"><span class="lpa-say">Nice! 3 in a row</span><span class="pip-slot" data-pip="happy" data-fidgets="hop,glance,blink"></span></div>
</div>`;

const FEATS = () => [
  ['cards', 'Flashcards that time themselves', `A deck for every topic, each card coming back just before you’d forget it. Make your own decks, or start from over ${CARDS} cards already written for your specs.`],
  ['exam', 'Exam-style questions', `Over ${QS} timed questions in the style of the papers, with mark schemes. Maths and the sciences have endless quick practice too, with every step worked out.`],
  ['spec', 'A route to your grades', 'Say what you’re aiming for. See where you are now, topic by topic, and what to work on each week to get there.'],
  ['plan', 'A plan that fits around school', 'It works around your exams, mocks and busy days. Add your timetable, and each day’s lessons get a quick recap that evening.'],
  ['quiz', 'Quick quizzes and streaks', 'Ten-question rounds, XP, levels and a daily goal' + (inClaude() ? ' make a little revision every day easy to keep up.' : '. Then send a friend the same questions and see if they can beat you.')],
  ['scan', 'Your own decks in seconds', 'Type cards, paste them in, photograph your notes, or start from a YouTube video. They work for any subject, even one that isn’t listed.'],
];
const FAQ = () => {
  const subj = SUBJECT_ORDER.map(k => `<li><b>${esc(CATALOGUE[k].name)}</b>: ${Object.entries(CATALOGUE[k].boards).map(([b, B]) => inClaude() ? esc(B.label) : `<a href="revise/${courseName(k, b).slug}/">${esc(B.label)}</a>`).join(', ')}</li>`).join('');
  return [
    ['Is Swotbook free?', '<p>Yes. Every feature is free, with no adverts.</p>'],
    ['Do I need an account?', inClaude() ? '<p>No. This copy saves your progress to your Claude account automatically.</p>'
      : accounts() ? '<p>No. Without one, your progress saves in this browser on this device. A free account backs it up and lets you carry on from your phone, laptop or a school computer.</p>'
      : '<p>No. Your progress saves in this browser on this device, and you can copy a backup from Settings at any time.</p>'],
    ['Which subjects and exam boards does it cover?', `<ul>${subj}</ul><p>Each course follows that board’s specification, topic by topic. Taking something else, such as History or Economics? Add it yourself and make your own decks for it. The quizzes, calendar and progress work just the same.</p>`],
    ['Are the exam questions from real past papers?', '<p>No. They’re written in the style of the papers, with mark schemes in the same style. Each subject also links to your board’s past papers.</p>'],
    ...(inClaude() ? [] : [['Does it work offline?', '<p>Yes. Once it has loaded, it keeps working without the internet. You can also add it to your phone’s home screen like an app.</p>']]),
    ['Is Swotbook made by an exam board?', '<p>No. Swotbook is independent and isn’t affiliated with or endorsed by AQA, Pearson Edexcel or OCR. Board names are only used to show which specification a course follows.</p>'],
  ].map(([q, a]) => `<details><summary>${q}</summary><div class="lp-a">${a}</div></details>`).join('');
};

/* Sign in (or Account, once signed in) and Get started, top right. o: {step (js/views/welcome.js), editing: changing your subjects,
   not setting up for the first time, email: who's signed in} */
export const acts = ({step = 'intro', editing, email} = {}) => (accounts() && !editing ? `<button type="button" class="ghost" data-acc="${email ? 'account' : 'signin'}">${email ? 'Account' : 'Sign in'}</button>` : '')
  + (step === 'intro' ? '<button type="button" data-start>Get started</button>' : '');
export function top(o = {}) {
  const intro = (o.step || 'intro') === 'intro';
  return `<header class="lp-top"><div class="lp-in">
    <a class="lp-brand" href="#" data-jump="top"><img src="img/logo.png" alt="" width="30" height="30"><span>Swotbook</span></a>
    ${intro ? '<nav class="lp-links" aria-label="On this page"><a href="#lp-features" data-jump="lp-features">Features</a><a href="#lp-how" data-jump="lp-how">How it works</a><a href="#lp-faq" data-jump="lp-faq">FAQ</a></nav>' : ''}
    <div class="lp-acts">${acts(o)}</div>
  </div></header>`;
}

export function intro(o) {
  const boards = [...new Set(SUBJECT_ORDER.flatMap(k => Object.values(CATALOGUE[k].boards).map(B => B.label.split(' ')[0])))].sort();
  return `${top(o)}<div class="lp">
  <section class="lp-hero"><div class="lp-in">
    <div class="lp-copy">
      <p class="lp-eye">Free A level revision</p>
      <h1 tabindex="-1">Revise for your A levels, one topic at a time.</h1>
      <p class="lp-lede">Flashcards that come back just before you’d forget them, exam-style questions with mark schemes, and a revision calendar that plans itself. All built around your exam board’s specification.</p>
      <div class="lp-btns"><button type="button" class="big-btn" id="wStart" data-start>Get started, it’s free</button><a class="lp-more" href="#lp-how" data-jump="lp-how">See how it works</a></div>
      <ul class="lp-ticks">${['No adverts', inClaude() ? 'Saves to your Claude account' : accounts() ? 'No account needed' : 'No sign-up', inClaude() ? 'Every feature included' : 'Works offline'].map(t => `<li>${ico('check', '')}${t}</li>`).join('')}</ul>
    </div>
    ${SHOT()}
  </div></section>

  <section class="lp-strip" aria-label="What’s included"><div class="lp-in">
    <dl class="lp-nums"><div><dt>Flashcards ready to go</dt><dd>${CARDS}+</dd></div><div><dt>Exam-style questions</dt><dd>${QS}+</dd></div><div><dt>Subjects</dt><dd>${SUBJECT_ORDER.length}</dd></div><div><dt>Exam boards</dt><dd>${boards.length}</dd></div></dl>
    <p class="lp-subj">${SUBJECT_ORDER.map(k => `<span><i style="--c:var(--${k})"></i>${esc(CATALOGUE[k].name)}</span>`).join('')}<span class="lp-boards">${boards.map(esc).join(' · ')} specifications</span></p>
  </div></section>

  <section class="lp-sec" id="lp-features"><div class="lp-in">
    <p class="lp-eye">Features</p>
    <h2>Everything you need to revise, in one place</h2>
    <div class="lp-grid">${FEATS().map(([k, t, d]) => `<div class="lp-feat"><span class="lp-fi">${ico(k)}</span><h3>${t}</h3><p>${d}</p></div>`).join('')}</div>
  </div></section>

  <section class="lp-sec lp-bud" id="lp-buddy"><div class="lp-in"><div class="lp-pets">
    <div class="lp-pets-t"><p class="lp-eye">Your study buddy</p><h2>Someone in your corner</h2>
      <p>Pick Pip the sprout, Biscuit the cat or Fig the dragon. Your buddy cheers your right answers, grows up as you revise and wins outfits when you level up.</p></div>
    <div class="lp-pets-r">${[['pip', 'Pip', 4, '', 'wave,glance,hop'], ['cat', 'Biscuit', 3, '', 'tilt,glance,shake,yawn'], ['dragon', 'Fig', 3, 'phones', 'glance,hop,tilt']].map(([k, n, st, w, f]) => `<button type="button" class="lp-pet" data-lpet aria-label="${n}: say hello"><span class="pip-slot" data-pip="${k === 'cat' ? 'idle' : 'smile'}" data-pet="${k}" data-stage="${st}"${w ? ` data-wear="${w}"` : ''} data-fidgets="${f}"></span><b>${n}</b></button>`).join('')}</div>
  </div></div></section>

  <section class="lp-sec lp-how" id="lp-how"><div class="lp-in">
    <p class="lp-eye">How it works</p>
    <h2>Up and running in a minute</h2>
    <ol class="lp-steps">
      <li><h3>Pick your subjects</h3><p>Choose each subject’s exam board, or add one of your own. Then use the ready-made decks or make yours: you can mix them however you like.</p></li>
      <li><h3>See where you stand</h3><p>Rate your topics, or take a two-minute check quiz that rates them for you.</p></li>
      <li><h3>Revise a little every day</h3><p>Today shows what’s due and suggests what to do next. Ten minutes still counts.</p></li>
    </ol>
  </div></section>

  ${accounts() || inClaude() ? `<section class="lp-sec lp-sync"><div class="lp-in"><div class="lp-card">
    <span class="lp-fi">${ico('sync')}</span>
    <div><h2>Your progress, on every device</h2>
    <p>${inClaude() ? 'This copy saves your progress to your Claude account, so it’s there whenever you open it.' : 'Create a free account to back up your progress and carry on from your phone, laptop or a school computer. Or don’t: Swotbook works without one.'}</p></div>
    ${inClaude() ? '' : '<div class="lp-btns"><button type="button" data-acc="signup">Create a free account</button><button type="button" class="ghost" data-acc="signin">Sign in</button></div>'}
  </div></div></section>` : ''}

  <section class="lp-sec" id="lp-faq"><div class="lp-in lp-faq">
    <div><p class="lp-eye">Questions</p><h2>Things people ask</h2></div>
    <div class="lp-qs">${FAQ()}</div>
  </div></section>

  <section class="lp-end"><div class="lp-in">
    <h2>Your next exam is closer than it looks.</h2>
    <p>Pick your subjects and start your first review in under a minute.</p>
    <button type="button" class="big-btn" data-start>Get started, it’s free</button>
  </div></section>

  <footer class="lp-foot"><div class="lp-in">
    <span class="lp-brand"><img src="img/logo.png" alt="" width="24" height="24"><span>Swotbook</span></span>
    <p>Free A level revision. Not affiliated with any exam board.</p>
    <nav aria-label="Footer"><a href="#lp-features" data-jump="lp-features">Features</a><a href="#lp-faq" data-jump="lp-faq">FAQ</a>${accounts() ? '<a href="privacy.html#contact" data-feedback>Send a message</a>' : `<a href="${esc(FEEDBACK_URL)}" target="_blank" rel="noopener">Suggest a feature</a>`}${inClaude() ? '' : '<a href="revise/">All subjects</a><a href="privacy.html">Privacy</a>'}</nav>
  </div></footer>
  </div>`;
}

