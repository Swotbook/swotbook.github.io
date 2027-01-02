/* The intro page: what Swotbook is, for someone who's never seen it. js/views/welcome.js shows it, and tools/release.mjs writes
   the website's copy of it into index.html, so a first visit has something to read straight away instead of waiting for the code,
   and search engines can read it too.
   It says what's there in plain sentences and lets you turn over a real flashcard. Everything it says is true of this site: no
   reviews, user numbers, board logos or made-up screens, and the card and question counts are rounded down from the built-in
   decks (decks only ever grow). */
import { esc } from '../util.js';
import { CATALOGUE, SUBJECT_ORDER, courseName } from '../boards.js';
import { show } from '../maths.js';
import { FEEDBACK_URL, SUPABASE_URL, SUPABASE_ANON_KEY } from '../config.js';

const CARDS = '3,000', QS = '650';   // 3,172 cards and 659 questions when this was written
const inClaude = () => !!globalThis.window?.claude;
const accounts = () => !!(SUPABASE_URL && SUPABASE_ANON_KEY) && !inClaude();

/* line icons, drawn like the ones in the app's menu, for the two ways to start (js/views/welcome.js) */
const I = {
  cards:'<path class="px" d="M8 2h14v2h-14zM8 4h2v2h-2zM20 4h2v12h-2zM2 6h14v2h-14zM2 8h2v12h-2zM14 8h2v8h-2zM14 16h8v2h-8zM14 18h2v2h-2zM2 20h14v2h-14z"/>',
  pen:'<path class="px" d="M16 2h4v2h-4zM14 4h8v2h-8zM12 6h2v2h-2zM16 6h6v2h-6zM10 8h2v2h-2zM18 8h2v2h-2zM8 10h2v2h-2zM16 10h2v2h-2zM6 12h2v2h-2zM14 12h2v2h-2zM4 14h2v2h-2zM12 14h2v2h-2zM2 16h2v2h-2zM10 16h2v2h-2zM2 18h4v2h-4zM8 18h2v2h-2zM2 20h6v2h-6z"/>',
};
export const ico = (k, cls = 'lp-ico') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;

/* the flashcards you can turn over here: [topic, question, answer], word for word from the decks (tools/check.mjs makes sure) */
export const TRY = {
  ma:[['Trig identities and equations', 'Solve sin x = 0.5 for 0 ≤ x < 360°.', '30° and 150°'],
    ['Quadratics', 'Solve x² − 6x + 4 = 0, giving exact answers.', 'x = 3 ± √5'],
    ['Differentiation', 'Differentiate y = 6√x + 2/x.', '3/√x − 2/x²'],
    ['Integration', 'Find the area enclosed by y = x² − 4x and the x-axis.', '32/3']],
  ph:[['Mechanics and materials', 'What is conserved in elastic and inelastic collisions?', 'Momentum always; kinetic energy only if elastic.'],
    ['Periodic motion', 'What is one radian?', 'The angle where the arc equals the radius (57°).'],
    ['Electricity', 'What is a superconductor?', 'Zero resistivity below its critical temperature.'],
    ['Waves', 'What does polarisation show?', 'The wave is transverse.']],
  ch:[['Redox', 'Oxidation and reduction in terms of electrons?', 'OIL RIG: Oxidation Is Loss, Reduction Is Gain.'],
    ['Bonding', 'What is metallic bonding?', 'Metal ions in a sea of delocalised electrons.'],
    ['Bonding', 'Why do lone pairs reduce bond angles?', 'Lone pairs repel more than bonding pairs.'],
    ['Kinetics', 'How does a catalyst increase the rate?', 'An alternative route with a lower Ea.']],
  bi:[['The immune system', 'How do cytotoxic T cells kill infected cells?', 'Perforin punches holes in the membrane.'],
    ['Cell structure', 'Why do electron microscopes have higher resolution?', 'Electrons have a much shorter wavelength than light.'],
    ['Cell structure', 'What happens in metaphase?', 'Chromosomes line up on the equator, on spindle fibres.'],
    ['Digestion and absorption', 'What do bile salts do?', 'Emulsify lipids → a bigger surface for lipase.']],
  ge:[['Tectonic processes and hazards', 'What is liquefaction?', 'Shaken wet sediment acts like a liquid; buildings sink.'],
    ['The water cycle', 'Which water store has the shortest residence time?', 'The atmosphere: about 10 days.'],
    ['Globalisation', 'What is glocalisation?', 'A global product adapted to local taste.'],
    ['Superpowers', 'What is a superpower?', 'A country that can project power anywhere in the world.']],
  ps:[['Attachment', 'What did Harlow find?', 'Cloth mother over wire mother with milk: comfort > food.'],
    ['Social influence', 'Milgram\'s baseline findings?', '65% went to 450 V; all reached 300 V.'],
    ['Clinical psychology', 'What is flooding?', 'Full exposure at once until the fear fades.'],
    ['Issues and debates', 'What is ethnocentrism?', 'Judging others by your own culture.']],
};
/* what's on each side of one of them */
export const side = (k, i, back) => { const [t, q, a] = TRY[k][i], chip = `<div class="chip"><span class="sw"></span><span>${esc(CATALOGUE[k].name)} · ${esc(t)}</span></div>`;
  return back ? `${chip}<p class="qback">${show(q, k)}</p><p class="a short" id="tryA">${show(a, k)}</p><div class="row sgo"><button type="button" data-try="next" aria-describedby="tryA">Next card</button></div>`
    : `${chip}<p class="q">${show(q, k)}</p><div class="row sgo"><button type="button" data-try="show">Show answer</button></div>`; };
const tryOne = () => `<div class="lp-try" style="--c:var(--ma)">
  <div class="lp-try-t"><p>Try one of the flashcards</p><span class="pip-slot" data-pip="smile" data-fidgets="glance,blink,tilt" aria-hidden="true"></span></div>
  <div class="flip"><div class="fcard"><div class="qcard face front">${side('ma', 0)}</div><div class="qcard face back" inert>${side('ma', 0, true)}</div></div></div>
  <div class="lp-try-s" role="group" aria-label="Subject">${SUBJECT_ORDER.map((k, i) => `<button type="button" data-try="${k}" aria-pressed="${!i}">${esc(CATALOGUE[k].name)}</button>`).join('')}</div>
</div>`;

/* which exam boards there are for each subject, in the same order all the way down */
const boardsOf = k => { const L = Object.entries(CATALOGUE[k].boards).map(([b, B]) => [B.label.split(' ')[0], B.label.replace(/ \(.*\)$/, ''), b]);
  return ['AQA', 'Edexcel', 'OCR'].map(x => `<span>${L.filter(([co]) => co === x).map(([, l, b]) => inClaude() ? esc(l) : `<a href="revise/${courseName(k, b).slug}/" aria-label="${esc(l)} A level ${esc(CATALOGUE[k].name)}">${esc(l)}</a>`).join('<br>')}</span>`).join(''); };

const DOES = () => [
  ['Flashcards', 'Each card comes back just before you’d forget it, so your time goes on the ones you don’t know yet. Use the ready-made decks, or make your own by typing them, pasting them in, photographing your notes or starting from a YouTube video.'],
  ['Exam questions', 'They’re written in the style of the papers, with a mark scheme and a model answer for each one. Maths, Physics, Chemistry and Biology also have quick practice with new numbers every time and the working shown.'],
  ['A plan for each day', 'Add your exam dates, your school timetable and the days you’re busy. Swotbook then picks what to revise each evening, starting with your weakest topics.'],
  ['Grades to aim for', 'Say what you’re hoping for in each subject. You’ll see where you are now, and which topics to work on each week to get there.'],
  ['Quizzes', inClaude() ? 'They’re ten questions long and made from your flashcards.' : 'They’re ten questions long and made from your flashcards. You can send a friend the same ten and see who does better.'],
];
const FAQ = () => [
  ['Is it free?', 'Yes, all of it is free and there are no adverts.'],
  ['Do I need an account?', inClaude() ? 'No, this copy saves your progress to your Claude account by itself.'
    : accounts() ? 'No, your progress saves on the device you’re using. If you <button type="button" class="lk" data-acc="signup">create a free account</button>, it’s backed up too, and you can carry on from your phone, your laptop or a school computer.'
    : 'No, your progress saves on the device you’re using, and you can copy a backup from Settings at any time.'],
  ['Are the exam questions from real past papers?', 'No, they’re written for Swotbook in the same style. Each subject also has links to your board’s past papers.'],
  ...(inClaude() ? [] : [['Does it work without the internet?', 'Yes, once you’ve opened it for the first time. You can add it to your phone’s home screen like an app as well.']]),
  ['Who makes it?', 'A student makes it, not a company or an exam board. It isn’t affiliated with or endorsed by AQA, Pearson Edexcel or OCR, and their names are only used to show which specification a course follows.'],
];

/* Sign in (or Account, once signed in) and Get started, top right. o: {step (js/views/welcome.js), editing: changing your subjects,
   not setting up for the first time, email: who's signed in} */
export const acts = ({step = 'intro', editing, email} = {}) => (accounts() && !editing ? `<button type="button" class="ghost" data-acc="${email ? 'account' : 'signin'}">${email ? 'Account' : 'Sign in'}</button>` : '')
  + (step === 'intro' ? '<button type="button" data-start>Get started</button>' : '');
export const top = (o = {}) => `<header class="lp-top"><div class="lp-in">
    <a class="lp-brand" href="#" data-jump="top"><img src="img/logo.png" alt="" width="32" height="32"><span>Swotbook</span></a>
    <div class="lp-acts">${acts(o)}</div>
  </div></header>`;

export function intro(o) {
  const names = SUBJECT_ORDER.map(k => CATALOGUE[k].name), list = names.slice(0, -1).join(', ') + ' and ' + names.at(-1);
  return `${top(o)}<div class="lp">
  <section class="lp-hero"><div class="ground"></div><div class="lp-in">
    <div class="lp-copy">
      <h1 tabindex="-1">Free A level flashcards and exam questions</h1>
      <p class="lp-lede">There are over ${CARDS} flashcards and ${QS} exam-style questions for ${esc(list)}, sorted by exam board and topic. Swotbook keeps track of what you know and plans what to revise next.</p>
      <div class="lp-btns"><button type="button" class="big-btn" id="wStart" data-start>Get started</button><span>${inClaude() ? 'Your progress saves to your Claude account.' : 'You don’t need an account.'}</span></div>
    </div>
    ${tryOne()}
  </div></section>

  <section class="lp-sec" id="lp-subjects"><div class="lp-in lp-two">
    <div><h2>Subjects and exam boards</h2><p>Each course follows that board’s specification, topic by topic. If you take something else, such as History or Economics, you can add it and make your own decks for it.</p></div>
    <ul class="lp-subj">${SUBJECT_ORDER.map(k => `<li style="--c:var(--${k})"><b><i class="sw"></i>${esc(CATALOGUE[k].name)}</b>${boardsOf(k)}</li>`).join('')}</ul>
  </div></section>

  <section class="lp-sec" id="lp-features"><div class="lp-in lp-two">
    <h2>What you can do with it</h2>
    <dl class="lp-does">${DOES().map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>
  </div></section>

  <section class="lp-sec" id="lp-buddy"><div class="lp-in lp-two">
    <div><h2>Pick a study buddy</h2><p>Ember the fox, Pebble the otter or Moss the frog sits in the corner while you revise. Your buddy reacts to your answers and grows up as you put the work in, and you can turn it off in Settings.</p></div>
    <div class="lp-pets">${[['otter', 'Pebble', 3, '', 'tilt,glance,clap,yawn'], ['fox', 'Ember', 4, '', 'wave,glance,tail,hop'], ['frog', 'Moss', 3, 'phones', 'glance,tail,tilt']].map(([k, n, st, w, f]) => `<button type="button" class="lp-pet" data-lpet aria-label="${n}: say hello"><span class="pip-slot" data-pip="${k === 'otter' ? 'idle' : 'smile'}" data-q="4" data-pet="${k}" data-stage="${st}"${w ? ` data-wear="${w}"` : ''} data-fidgets="${f}"></span><b>${n}</b></button>`).join('')}</div>
  </div></section>

  <section class="lp-sec" id="lp-faq"><div class="lp-in lp-two">
    <h2>Questions</h2>
    <dl class="lp-does">${FAQ().map(([q, a]) => `<div><dt>${q}</dt><dd>${a}</dd></div>`).join('')}</dl>
  </div></section>

  <footer class="lp-foot"><div class="lp-in">
    <span class="lp-brand"><img src="img/logo.png" alt="" width="32" height="32"><span>Swotbook</span></span>
    <p>Free A level revision, made by a student.</p>
    <nav aria-label="Footer">${inClaude() ? '' : '<a href="revise/">All subjects</a><a href="privacy.html">Privacy</a>'}${accounts() ? '<a href="privacy.html#contact" data-feedback>Send a message</a>' : `<a href="${esc(FEEDBACK_URL)}" target="_blank" rel="noopener">Suggest a feature</a>`}</nav>
  </div></footer>
  </div>`;
}
