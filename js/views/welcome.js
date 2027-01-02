/* First visit: the intro page (its words are in intro.js), then pick your subjects, exam boards and exam year, and add any
   subject that isn't listed. Then start from the ready-made decks (choosing any options your school picked) or from your own.
   The same picker opens from Settings. */
import { $, esc } from '../util.js';
import { CATALOGUE, SUBJECT_ORDER } from '../boards.js';
import { S, putPrefs, refresh } from '../store.js';
import { optionTopics } from '../srs.js';
import { go } from '../router.js';
import { applyCourse } from '../setup.js';
import { reduced } from '../motion.js';
import { configured, cloud, onCloud } from '../sync/cloud.js';
import { mountPets } from '../pet.js';
import { intro, top, acts, ico, side, TRY } from './intro.js';
import { unset, optionMenu } from './options.js';
import { knownSubject, ownSubject, absorb } from '../decks.js';
import { openCards, OTHERS } from './flashcards.js';
import { arrive, coming } from './shared.js';
import { sfx } from '../sound.js';
import { inside, usual, copyLink } from '../inside.js';
import { openSubject } from './subjects.js';

/* step: 'intro', 'pick', 'start' (ready-made decks or your own) or 'opts' · draft: the subjects you're picking · typed: what's in the
   box for another subject, and why it can't be added as it is */
let step = 'intro', draft = {}, year = 0, editing = false, back = 'prefs', typed = '', why = '', copied = null;

/* exams are in May and June: from September onwards the next sitting is next summer */
const years = () => { const d = new Date(), y = d.getFullYear() + (d.getMonth() >= 7 ? 1 : 0); return [y, y + 1, y + 2]; };
const short = l => l.replace(/ \(.*\)$/, '');
const now = () => ({step, editing, email:cloud.email});

export function openPicker(to) {
  editing = !!S.prefs.course; step = 'pick'; back = typeof to === 'string' ? to : 'prefs';
  draft = {...(S.prefs.course || {})}; year = +S.prefs.year || 0; typed = why = '';
  renderWelcome(); go('welcome');
  $('wlc').querySelector('h2')?.focus();
}

/* "Start revising" on a subject's own page (revise/) comes here with that subject and board in the address: #take=ph-aqa. Someone new
   finds it picked already. Someone who takes it goes to it in Subjects, and anyone else's subjects open with it added, to save or not */
export function take(hash) {
  const [, k, b] = /^take=([a-z]{2})-([a-z-]+)$/.exec(hash) || [], C = Object.hasOwn(CATALOGUE, k || '') && CATALOGUE[k]; if (!C || !Object.hasOwn(C.boards, b)) return '';
  const has = S.prefs.course; if (has?.[k]) { openSubject(k); return 'subjects'; }
  editing = !!has; back = 'today'; step = 'pick'; draft = {...(has || {}), [k]:b}; year = +S.prefs.year || 0; typed = why = ''; return 'welcome';
}

/* the options step on its own. to: the tab to go back to */
export function openOptions(to) {
  editing = true; step = 'opts'; back = to || 'prefs';
  renderWelcome(); go('welcome'); $('wlc').querySelector('h2')?.focus();
}
/* the subjects in the draft with ready-made decks. With none, there's nothing to choose between */
const made = () => Object.keys(draft).filter(k => CATALOGUE[k]);
/* the first thing to decide: whose flashcards. The other kind is always there too, so neither is a door closing */
const start = () => { const n = made().length, one = n === 1 ? CATALOGUE[made()[0]].name : ''; return `<button type="button" class="lp-back" id="wBack2">Back</button>
    <div class="ground"></div><h2 tabindex="-1" role="heading" aria-level="1">How do you want to start?</h2>
    <p class="note" style="margin:0 0 18px">You can use both, and change your mind whenever you like.</p>
    <div class="w-ways"><button type="button" data-from="own">${ico('pen')}<span><b>With my own decks</b><em>Type them, or make them from your notes or a YouTube video. The ready-made ones stay out of your way until you want them.</em></span></button>
      <button type="button" data-from="made">${ico('cards')}<span><b>With ready-made decks</b><em>${one ? `One for every ${esc(one)} topic` : `One for every topic in your ${n} subjects`}, written for your exam board. Add your own any time.</em></span></button></div>`; };
/* a subject that isn't listed */
function addTyped(own) {
  const n = typed.trim(); if (!n) return $('wOther').focus();
  const k = knownSubject(n);
  if (k && !own) { why = k; renderWelcome(); $('wlc').querySelector(`[data-k="${k}"]`).scrollIntoView({block:'center', behavior:reduced() ? 'auto' : 'smooth'}); return; }
  const x = ownSubject(k ? CATALOGUE[k].name : n, draft); if (!draft[x.k]) draft[x.k] = x.v;
  typed = why = ''; renderWelcome(); $('wOther').focus({preventScroll:true});
}
function options() {
  const L = optionTopics();
  return `<div class="ground"></div><h2 tabindex="-1" role="heading" aria-level="1">Your options</h2>
    <p class="note" style="margin:0 0 14px">Schools choose one of several options for ${L.length === 1 ? 'this topic' : 'these topics'}. Pick yours, so your flashcards, questions and mini mocks match what you’re taught. Not sure yet? Leave it and set it later in Settings.</p>
    <div class="subjects">${[...new Set(L.map(o => o.k))].map(k => `<div class="srow on optr" style="--c:var(--${k})"><span class="sname"><span class="sw"></span>${esc(CATALOGUE[k].name)}</span>
      ${L.filter(o => o.k === k).map(o => `<label class="ms-opt"><span>${esc(o.t)}</span>${optionMenu(o)}</label>`).join('')}</div>`).join('')}</div>
    <div class="row" style="margin-top:22px"><button type="button" id="wOpt">${editing ? 'Done' : 'Start revising'}</button></div>`;
}

function warnings() {
  const out = [];
  for (const [k, b] of Object.entries(draft)) {
    const B = CATALOGUE[k]?.boards[b];
    if (B?.last && year > B.last) out.push(`${CATALOGUE[k].name} ${B.label} ${B.code} is examined for the last time in ${B.last}. Check with your teacher which specification you’re on.`);
  }
  return out;
}

/* in the browser inside another app: it's best to move before there's anything to lose. copied: whether the link was, once asked for */
const elsewhere = () => `<div class="w-app"><p role="status">${copied ? `Copied. Now open ${usual}, and paste it where the address goes.` : copied === false ? `Open ${usual} and go to <b>${esc(location.host)}</b>.` :
  `You’re inside ${inside}. What you save here won’t be in ${usual} when you come back, so it’s best to open it there first.`}</p>${copied === null ? '<button type="button" class="ghost" id="wCopy">Copy the link</button>' : ''}</div>`;

/* you're changing your subjects, not setting up for the first time */
export const changing = () => editing;
export function renderWelcome() {
  const W = $('wlc');
  /* the website's page comes with the intro already in it (index.html): that stays, so nothing jumps while you're reading it */
  if (step === 'intro') { if (W.hasAttribute('data-ready') && !cloud.email) W.removeAttribute('data-ready'); else W.innerHTML = intro(now()); mountPets(W); return; }
  W.removeAttribute('data-ready');
  if (step === 'start') { W.innerHTML = `${top(now())}<div class="lp-in"><div class="picker">${start()}</div></div>`; return; }
  if (step === 'opts') { W.innerHTML = `${top(now())}<div class="lp-in"><div class="picker">${options()}</div></div>`; return; }
  const n = Object.keys(draft).length, w = warnings(), a = document.activeElement, at = a?.id === 'wOther' && [a.selectionStart, a.selectionEnd];   // it can be drawn again while you're typing, when your other device's changes arrive
  W.innerHTML = `${top(now())}<div class="lp-in"><div class="picker">
    ${editing ? '' : '<button type="button" class="lp-back" id="wBack">Back</button>'}${inside && !editing && !cloud.email ? elsewhere() : ''}
    <div class="ground"></div><h2 tabindex="-1" role="heading" aria-level="1">${editing ? 'Your subjects' : 'Pick your subjects'}</h2>
    <p class="note" style="margin:0 0 14px">Tap the exam board for each subject you take. Not sure which board? It’s on your specification, or ask your teacher.</p>
    ${coming() ? `<p class="w-deck">Then <b>${esc(coming())}</b> goes in your decks.</p>` : ''}
    <div class="subjects">${SUBJECT_ORDER.map(k => {
      const C = CATALOGUE[k], on = draft[k];
      return `<div class="srow${on ? ' on' : ''}${why === k ? ' look' : ''}" style="--c:var(--${k})"><span class="sname"><span class="sw"></span>${C.name}</span>
        <span class="seg" role="group" aria-label="${C.name} exam board">${Object.entries(C.boards).map(([b, B]) =>
          `<button type="button" data-k="${k}" data-b="${b}" aria-pressed="${on === b}" title="${esc(B.label + ' ' + B.code)}">${esc(short(B.label))}</button>`).join('')}</span></div>`;
    }).join('')}${Object.entries(draft).filter(([, v]) => v?.n).map(([k, v]) => `<div class="srow on" style="--c:var(--own${v.c || 1})"><span class="sname"><span class="sw"></span>${esc(v.n)}</span><span class="srow-own">Your own decks<button type="button" class="ghost x" data-rmx="${esc(k)}" aria-label="Take off ${esc(v.n)}">Remove</button></span></div>`).join('')}
      <div class="srow srow-add"><label for="wOther" class="sname">Another subject</label><span class="w-add"><input id="wOther" list="wOthers" maxlength="40" value="${esc(typed)}" placeholder="e.g. History" autocomplete="off" enterkeyhint="done"><datalist id="wOthers">${OTHERS.map(o => `<option value="${o}">`).join('')}</datalist><button type="button" class="ghost" id="wAdd">Add</button></span>
        ${why ? `<p class="note" role="status">${esc(CATALOGUE[why].name)} is in the list above: tap your exam board. Or <button type="button" class="ghost x" id="wAddOwn">add it with only my own decks</button></p>` : ''}</div></div>
    <h3 class="yh" aria-level="2">When do you sit your exams? <span class="note">(summer)</span></h3>
    <div class="seg years" role="group" aria-label="Exam year">${years().map(y => `<button type="button" data-y="${y}" aria-pressed="${year === y}">${y}</button>`).join('')}</div>
    ${w.length ? `<p class="warn" role="status">${w.map(esc).join('<br>')}</p>` : ''}
    <div class="row wz-go"><button type="button" id="wGo" ${n && year ? '' : 'disabled'}>${editing ? 'Save' : 'Next'}</button>${editing ? '<button type="button" class="ghost" id="wCancel">Cancel</button>' : ''}
      <span class="note" style="margin:0">${n ? `${n} subject${n === 1 ? '' : 's'}` : 'Pick at least one subject'}${n && !year ? ' · pick your exam year' : ''}</span></div>
    ${editing ? '<p class="note">Removing a subject hides it but keeps its progress, so you can add it back.</p>' : `<p class="privacy">${configured ? 'Your progress saves on this device. Sign in to back it up and use it on your other devices.' : 'Your progress is saved on this device only. Nothing is uploaded.'}</p>`}</div></div>`;
  if (at) { $('wOther').focus({preventScroll:true}); $('wOther').setSelectionRange(...at); }
}

export function initWelcome() {
  $('wlc').addEventListener('input', e => { if (e.target.id === 'wOther') { typed = e.target.value; if (why && knownSubject(typed) !== why) { why = ''; $('wlc').querySelector('.srow-add .note')?.remove(); $('wlc').querySelector('.srow.look')?.classList.remove('look'); } } });
  $('wlc').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'wOther') { e.preventDefault(); addTyped(); } });
  onCloud(() => { const a = $('wlc').querySelector('.lp-acts'), h = acts(now()); if (a && a._h !== h) { a._h = h; a.innerHTML = h; } });
  $('wlc').addEventListener('click', async e => {
    const j = e.target.closest('[data-jump]');
    if (j) { e.preventDefault(); const to = j.dataset.jump === 'top' ? null : $(j.dataset.jump); if (to) to.scrollIntoView({behavior:reduced() ? 'auto' : 'smooth'}); else window.scrollTo({top:0, behavior:reduced() ? 'auto' : 'smooth'}); return; }
    const t = e.target.closest('button'); if (!t) return;
    /* the buddies on the intro page: tap one and it shows off */
    if (t.dataset.lpet != null) { const r = t.querySelector('.pip-slot')?._rig, a = [['jump'], ['wave'], ['flip'], ['giggle', 'heart']], n = t._n = (t._n ?? Math.floor(Math.random() * 4)) + 1; if (r) { r.feel(n % 4 === 1 ? 'hi' : 'cheer', 1700); a[n % 4].forEach(x => r.do(x)); } return; }
    if (t.dataset.try) return tryCard(t.dataset.try);
    if (t.dataset.start != null) { step = 'pick'; renderWelcome(); window.scrollTo({top:0}); $('wlc').querySelector('h2').focus(); return; }
    if (t.id === 'wBack2') { step = 'pick'; renderWelcome(); window.scrollTo({top:0}); $('wlc').querySelector('h2').focus(); return; }
    if (t.id === 'wBack') { step = 'intro'; renderWelcome(); window.scrollTo({top:0}); $('wlc').querySelector('h1').focus(); return; }
    if (t.id === 'wCopy') { copied = await copyLink(); renderWelcome(); return; }
    if (t.id === 'wAdd') return addTyped();
    if (t.id === 'wAddOwn') return addTyped(true);
    if (t.dataset.rmx) { delete draft[t.dataset.rmx]; renderWelcome(); $('wOther').focus({preventScroll:true}); return; }
    if (t.dataset.b) { const {k, b} = t.dataset; if (draft[k] === b) delete draft[k]; else draft[k] = b; if (why === k) why = typed = ''; renderWelcome(); keepFocus(`[data-k="${k}"][data-b="${b}"]`); return; }
    if (t.dataset.y) { year = +t.dataset.y; renderWelcome(); keepFocus(`[data-y="${year}"]`); return; }
    if (t.id === 'wCancel') { go(back); return; }
    if (t.id === 'wGo' && Object.keys(draft).length && year) {
      if (typed.trim() && !why) { addTyped(); if (why) return; }   // typed another subject, but didn't press Add
      if (editing) return save();
      if (made().length) { step = 'start'; renderWelcome(); window.scrollTo({top:0}); $('wlc').querySelector('h2').focus(); return; }
      await save('own');
    }
    if (t.dataset.from) await save(t.dataset.from);
    if (t.id === 'wOpt') { if (unset().length) { S.prefs.opts = 'later'; putPrefs(); } if (!arrive()) go(editing ? back : 'today'); }
  });
}
/* saves what you picked and takes you on. from: whose flashcards a new user starts with */
async function save(from) {
  const was = S.prefs.course || {};
  S.prefs.course = absorb({...draft}); S.prefs.year = year; if (from === 'own' && made().length) S.prefs.ready = 'off';
  putPrefs(); await applyCourse(); sfx(editing ? 'tick' : 'goal');
  if (from === 'own') { if (unset().length) { S.prefs.opts = 'later'; putPrefs(); refresh(); } return arrive() || openCards('new'); }
  /* options are asked for only after picking a new subject or exam board */
  if (unset().some(o => was[o.k] !== draft[o.k])) { step = 'opts'; renderWelcome(); window.scrollTo({top:0}); $('wlc').querySelector('h2').focus(); return; }
  if (!arrive()) go(editing ? back : 'today');
}
const keepFocus = sel => $('wlc').querySelector(sel)?.focus();

/* the flashcard on the intro page. what: 'show' turns it over, 'next' brings the next one, or a subject's cards */
let tryK = 'ma', tryI = 0;
function tryCard(what) {
  const box = $('wlc').querySelector('.lp-try'), flip = box.querySelector('.flip'), [front, back] = box.querySelectorAll('.face'), pal = box.querySelector('.pip-slot')._rig;
  const over = on => { flip.classList.toggle('flipped', on); front.inert = on; back.inert = !on; };
  if (what === 'show') { over(true); back.querySelector('button').focus({preventScroll:true}); sfx('flip'); pal?.feel('happy', 1700).do('hop'); return; }
  const was = flip.classList.contains('flipped');
  if (what === 'next') tryI = (tryI + 1) % TRY[tryK].length;
  else { if (what === tryK && !was) return; tryK = what; tryI = 0; box.querySelectorAll('.lp-try-s button').forEach(b => b.setAttribute('aria-pressed', b.dataset.try === what)); }
  /* the old answer stays on the back until it's out of sight */
  const put = () => { back.innerHTML = side(tryK, tryI, true); }, half = parseFloat(getComputedStyle(flip.firstElementChild).transitionDuration) * 500;
  box.style.setProperty('--c', `var(--${tryK})`); front.innerHTML = side(tryK, tryI); over(false); if (was && half > 1) setTimeout(put, half); else put();
  if (what === 'next') { front.querySelector('button').focus({preventScroll:true}); sfx('next'); } pal?.do('glance');
}
