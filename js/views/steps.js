/* A stop's steps, as they're shown: on the path (js/views/exams.js), on a topic's page (js/views/subjects.js) and on Today
   (js/views/dayplan.js), and at the end of whatever you did for one. Which steps there are and when they're done is in js/path.js.
   A button with data-st (the stop), data-sx (the step) and data-sf (the tab to come back to) starts one, wherever it is. */
import { esc, nb } from '../util.js';
import { SUBJ, topicRef } from '../course.js';
import { refresh, topicLabel } from '../store.js';
import { stateOf, isDone, doneAt, scopeOf, cardsOf, kindsOf, nextQuestion, markFor, goalOf, settle, unchosen, stopsOf, stopBy, openStop, stopXP } from '../path.js';
import { questionStop } from '../parts.js';
import { batch, newCards, cardMins, optionTopics } from '../srs.js';
import { isGreen, thisWeek } from '../journey.js';
import { optionMenu } from './options.js';
import { startLearn, startSession } from './study.js';
import { startQuiz } from './quiz.js';
import { startPractice } from './practice.js';
import { openQuestion } from './exam.js';
import { nextButton } from './dayplan.js';
import { xpNow, gain, levelOf } from '../xp.js';
import { cheer } from '../sound.js';

const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="px" d="M20 4h2v2h-2zM18 6h4v2h-4zM16 8h4v2h-4zM2 10h2v2h-2zM14 10h4v2h-4zM2 12h4v2h-4zM12 12h4v2h-4zM4 14h4v2h-4zM10 14h4v2h-4zM6 16h6v2h-6zM8 18h2v2h-2z"/></svg>';
const DOWN = '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path class="px" d="M4 8h2v2h-2zM18 8h2v2h-2zM4 10h4v2h-4zM16 10h4v2h-4zM6 12h4v2h-4zM14 12h4v2h-4zM8 14h8v2h-8zM10 16h4v2h-4z"/></svg>';
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/* a stop's name, and where it is: a part of a big topic says which */
export const stopName = s => s.of > 1 ? s.n : topicLabel(s.topic);
export const stopPlace = s => [SUBJ[s.k].name, s.of > 1 && topicLabel(s.topic)].filter(Boolean).join(' · ');
/* a square for each step, filled in as they're done */
export const pips = st => st.steps.length ? `<span class="pips" aria-hidden="true">${st.steps.map(x => `<i class="${x.done ? 'on' : x === st.next ? 'now' : ''}"></i>`).join('')}</span><span class="sr">${st.done ? 'finished' : `${st.n} of ${plural(st.steps.length, 'step')} done`}</span>` : '';

/* ---------- what each step says ---------- */
const round = s => Math.min(10, cardsOf(s).length), pass = (s, x) => Math.ceil(x.share * round(s) - 1e-9);
/* [what it is, how it's going, the button that starts it] */
export function words(s, x) {
  const {id, done, have, of, mins, grade} = x, about = mins ? `about ${mins} min` : '';
  if (id === 'learn') { const nw = x.nw ?? 0, n = batch(nw); return ['Learn the flashcards', done ? `All ${of} remembered` : have ? `${have} of ${of} remembered` : `${plural(of, 'card')}, ${about}`, nw ? `Learn ${plural(n, 'card')}` : `Go over ${plural(of - have, 'card')}`]; }
  if (id === 'practise') return ['Quick practice', done ? 'Right first time, twice running' : have ? `${have} of ${of} types of question secure` : `Get ${of === 1 ? 'it' : `${of} types of question`} right first time, twice running`, 'Practise'];
  if (id === 'quiz') return [`Get ${pass(s, x)} out of ${round(s)} in a quiz`, done ? 'You did it' : x.best ? `Best so far: ${x.best.ok} out of ${x.best.n}` : `Multiple choice, ${about}`, 'Start the quiz'];
  return [`${of === 1 ? 'An exam question' : `${of} exam questions`} at ${grade} standard`, done ? 'Marked and done' : have ? `${have} of ${of} so far` : `Timed, then marked, ${about}`, have ? 'Next question' : 'Try a question'];
}
const attrs = (s, x, from) => `data-st="${esc(s.id)}" data-sx="${x}" data-sf="${from}"`;
/* the button for the step to do next, with about how long one go takes. How long an exam question is depends on which comes up */
const goMins = x => x.id === 'learn' ? x.nw ? cardMins(0, batch(x.nw)) : x.mins : x.id === 'practise' ? 5 : x.id === 'quiz' ? x.mins : 0;
const label = st => { const [, , b] = words(st.s, st.next), m = goMins(st.next); return [b, m ? nb(`· ${m} min`) : '']; };
export const goLabel = st => label(st).join(' ').trim();
/* where there isn't room for them, the minutes wrap out of sight */
export const goButton = (st, from) => { if (!st.next) return ''; const [b, m] = label(st); return `<button type="button" class="st-go" ${attrs(st.s, st.next.id, from)}>${m ? `<span class="st-gl"><span>${b}</span> <span>${m}</span></span>` : b}</button>`; };

/* all of a stop's steps, with a button for the next one. side: html to go beside the button · links: more, under it */
export function stepPanel(s, from, {side = '', links = ''} = {}) {
  const st = stateOf(s), opt = unchosen(s) && optionTopics().find(o => o.id === s.topic);
  if (opt) return `<div class="st-p"><p class="note">Schools choose one of these. Pick yours and its steps show up here.</p><label class="st-o">${esc(opt.t)}${optionMenu(opt)}</label>${links ? `<p class="st-x">${links}</p>` : ''}</div>`;
  if (!st.steps.length) return st.done ? '' : `<div class="st-p"><p class="note">There’s nothing on this here yet. Add your own flashcards, or revise it your way and mark it green when you know it.</p><div class="row"><button type="button" class="ghost x" data-green="${esc(s.topic)}"><span class="dot r3"></span>Mark it green</button>${side}</div>${links ? `<p class="st-x">${links}</p>` : ''}</div>`;
  const row = (x, i) => { const [t, sub] = words(s, x); return `<li class="st${x.done ? ' on' : x === st.next ? ' now' : ''}"><button type="button" class="st-b" ${attrs(s, x.id, from)}><span class="st-n" aria-hidden="true">${x.done ? TICK : i + 1}</span><span class="st-t">${t}<small>${sub}</small></span>${x.done ? '<span class="sr">Done. Do it again</span>' : ''}</button></li>`; };
  const skip = !st.done && st.next.id === 'learn' && st.steps.some(x => x.id === 'practise' || x.id === 'exam') && cardsOf(s).length >= 6, more = (skip ? `<button type="button" class="lk" ${attrs(s, 'check', from)}>I know this already</button>` : '') + links;
  return `<div class="st-p"><ol class="st-l">${st.steps.map(row).join('')}</ol>${st.done ? '' : `<div class="row">${goButton(st, from)}${side}</div>`}${more ? `<p class="st-x">${more}</p>` : ''}</div>`;
}

/* a stop in a list: its name and squares, with its steps under it while it's open. A button with data-jt opens and closes it.
   place: false when they're all in one topic · side, links: as above */
export function stopRow(s, on, from, {place = true, ...o} = {}) {
  const st = stateOf(s);
  return `<li class="${on ? 'open' : ''}" style="--c:var(--${s.k})"><button type="button" class="sl-b${st.done ? ' on' : ''}" data-jt="${esc(s.id)}" aria-expanded="${on}"><span class="sl-c" aria-hidden="true">${st.done ? TICK : ''}</span><span class="sl-t">${esc(stopName(s))}${place ? `<small>${esc(stopPlace(s))}</small>` : ''}</span>${st.done ? '<span class="sr">finished</span>' : pips(st) || (unchosen(s) ? '<span class="sl-o">Choose yours</span>' : '')}${DOWN}</button>${on ? `<div class="sl-p">${stepPanel(s, from, o)}</div>` : ''}</li>`;
}

/* the step to do now, on one line, for Today */
export const stepLine = st => { const [t, sub] = words(st.s, st.next); return `<p class="st-now">${pips(st)}<span><b>${t}</b> ${sub}</span></p>`; };

/* ---------- starting one ---------- */
export function startStep(s, id, from = 'today') {
  const sc = scopeOf(s), x = stateOf(s).steps.find(y => y.id === id);
  if (id === 'learn') { if (!x?.done && newCards(sc).length) startLearn(sc, from); else startSession(s.of > 1 ? sc : 'd:' + s.topic, from); }
  else if (id === 'practise') startPractice({ids:[s.topic], kinds:x?.done || !x ? kindsOf(s) : x.kinds, name:stopName(s), stop:s.id, from});
  else if (id === 'exam') { const q = nextQuestion(s); if (q) openQuestion(q.id, from, 'go'); }
  else startQuiz(sc, from);
}

/* ---------- at the end of a round ---------- */
/* the stop a flashcard session or a quiz was for, if it was all for one */
export function stopOf(sc) {
  if (sc?.startsWith('p:')) return stopBy(sc.slice(2)); const t = /^[dtr]:([^,]+)$/.exec(sc || '')?.[1];
  const L = t && topicRef(t) ? stopsOf(t) : []; return L.length === 1 ? L[0] : null;
}
export const stopOfQuestion = q => { const L = topicRef(q.topic) ? stopsOf(q.topic) : []; return L.length ? questionStop(L, q.id) : null; };
/* the one to go on to: in the same topic, or the next on this week's list */
function after(s) { const w = thisWeek(), L = w?.kind === 'topics' ? w.t.map(stopBy).filter(x => x && !isDone(x)) : []; return L.find(x => x.topic === s.topic) || openStop(s.topic) || L[0] || null; }
/* how far that's got you: the squares, what's just been done and a button for what's next. Nothing if the stop was finished before.
   kind: what you've just done, 'learn' | 'practise' | 'quiz' | 'exam' */
export function stepEnd(s, kind, from) {
  if (!s) return ''; settle(); const st = stateOf(s), fresh = doneAt(s) > Date.now() - 12e4; if (!st.steps.length || st.done && !fresh) return '';
  const big = `<span class="pips big" aria-hidden="true">${st.steps.map(x => `<i class="${x.done ? 'on' : x === st.next ? 'now' : ''}">${x.done ? TICK : ''}</i>`).join('')}</span>`, box = (t, sub, b) => `<section class="st-end${st.done ? ' fin' : ''}" style="--c:var(--${s.k})">${big}<div><b>${t}</b><p>${sub}</p></div>${b}</section>`, won = stopXP(s);
  if (st.done) {
    const nx = after(s), on = from === 'today' ? nextButton() : '', b = on.startsWith('<button') ? on : nx && from !== 'today' ? goButton(stateOf(nx), from) : `<button type="button" class="st-go" data-go="exams">See your path</button>`;
    return box(`${esc(stopName(s))} is finished${won ? `<span class="st-xp">+${won} XP</span>` : ''}`, [isGreen(s.topic) && s.of > 1 && `That’s all of ${esc(topicLabel(s.topic))}, so it’s green.`, nx && from !== 'today' && `Next: ${esc(stopName(nx))}`].filter(Boolean).join(' ') || 'Every step is done.', b);
  }
  const i = st.steps.findIndex(x => x.id === kind), x = st.steps[i], both = kind === 'quiz' && i < 0 && st.steps.filter(y => y.done).length, [t, sub] = words(s, x || st.next);
  return box(x?.done ? `Step ${i + 1} of ${st.steps.length} done` : both ? `${both} of ${plural(st.steps.length, 'step')} done` : x ? `Step ${i + 1} of ${st.steps.length}: ${sub.charAt(0).toLowerCase() + sub.slice(1)}` : `Step ${st.n + 1} of ${st.steps.length}`, x && !x.done ? t : `Next: ${words(s, st.next)[0].replace(/^(?!A\*)./, c => c.toLowerCase())}`, goButton(st, from));
}
/* what the standard is for a question, once it's been marked */
export function standard(q, a) {
  const g = goalOf(q.k), need = markFor(q.k, a.m, !!q.lv), more = need - a.s;
  return more <= 0 ? `That’s ${g} standard.` : `${g} standard here is ${need} out of ${a.m}, ${more === 1 ? 'one more mark' : `${more} more marks`} than you got.`;
}

/* what to say about the stops that have just been finished (settle in js/path.js), for gain() in js/xp.js. but: the one the finish
   screen is about, which says so itself */
export function news(L, but) {
  const M = L.filter(x => x.s.id !== but?.id), x = M.at(-1); if (!x) return [];
  return [['topics', M.length > 1 ? `That’s ${M.length} stops finished.` : x.green && x.s.of > 1 ? `That’s all of ${topicLabel(x.s.topic)} finished, so it’s green.` : `${stopName(x.s)} is finished.`]];
}
/* after a round that may have finished some: its points, and what to say. b, at: as for gain() in js/xp.js · s: the stop the finish
   screen is about. Gives back its name if it's just been finished, for your buddy to say */
export function earned(b, at, L, s) { const on = !!s && L.some(x => x.s.id === s.id); gain(b, at, news(L, s)); if (on) cheer('goal'); return on ? stopName(s) : ''; }
/* the same, for any finished somewhere without a finish screen */
export function told(L) { if (!L.length) return; const b = xpNow(), n = L.reduce((a, x) => a + x.xp, 0); gain({...b, total:b.total - n, today:b.today - n, lv:levelOf(b.total - n)}, null, news(L)); }

export function initSteps() {
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-st]'); if (!b) return; const s = stopBy(b.dataset.st); if (!s) return refresh();
    startStep(s, b.dataset.sx, b.dataset.sf);
  });
}
