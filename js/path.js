/* The steps to each grade. Every topic is one stop or several (js/parts.js), and a stop has up to three steps, which tick themselves
   off from what you do anywhere in Swotbook:
     learn     every flashcard remembered the last time it came up
     practise  the kinds of question it has, right first time twice running: most of them, or nearly all for an A* (share)
     quiz      instead, where a topic has no sums: a round with enough right for your grade
     exam      up to three exam questions, each marked at the grade you're aiming for
   The marks that takes are the real ones: what share of the paper that grade has needed since 2023 (usual in js/bounds.js), and a bit
   more, because you'll have just revised it. If you know a stop already, a good quiz ticks the first two.
   A finished stop is written down in S.prefs.lv, {stop: {at: when, re: when it had to be done again, no: 1 if it was too small for points}},
   and stays finished. When every stop in
   a topic is, the topic turns green; rating a topic green yourself finishes its stops too. If it's later rated lower, its stops open again
   (reopen), and only what you do after that counts.
   Nothing here downloads the questions: what each topic has is listed in js/data/stock.js. The screens are in js/views/steps.js. */
import { iso, parseISO, addDays, T0 } from './util.js';
import { S, putPrefs } from './store.js';
import { topicRef } from './course.js';
import { stopsOf, stopBy, allStops, kindStops, questionStop } from './parts.js';
import { deck, cardMins } from './srs.js';
import { listed, topicOf, timeFor } from './questions.js';
import { usual, GOT } from './bounds.js';
import { aimOf, rate, isGreen, examTopics } from './journey.js';
import { KINDS } from './data/stock.js';

/* what each grade takes, from A* to E: the share of a topic's kinds of practice, and of a quiz's questions */
const PRACTICE = [.8, .7, .6, .5, .5, .5], QUIZ = [.9, .8, .7, .6, .5, .5], ROUGHLY = [.8, .7, .6, .5, .4, .3];   // the last is for a subject with no grade boundaries
/* the grade a subject's steps are for: your goal, or an A until you've set one */
export const goalOf = k => aimOf(k) || 'A';
const place = k => Math.max(0, GOT.indexOf(goalOf(k)));
/* the marks out of m that are at your goal's standard. lv: it's marked by level, where the grade's own share is asking enough */
export function markFor(k, m, lv) {
  const v = Math.min(.9, (usual(k) || ROUGHLY)[place(k)] + (lv ? 0 : .1));
  return m < 3 && v >= .75 ? m : Math.max(1, Math.floor(v * m + .35));
}

/* ---------- what you've done ---------- */
/* gone through once for everything that asks at the same moment */
let now = null;
function seen() {
  if (now) return now; queueMicrotask(() => { now = null; });
  const kinds = {}, quiz = {}, exam = {}, at = z => z.at || Date.parse(z.d + 'T12:00') || 0;
  for (const z of S.qz.slice().sort((a, b) => at(a) - at(b))) {
    if (z.g === 'drill') for (const [id, v] of z.r || []) (kinds[id] ||= []).push({v, at:at(z)});
    else if (!z.g && z.fin && z.n) (quiz[z.sc] ||= []).push({n:z.n, ok:z.ok, at:at(z)});
  }
  for (const a of S.exq) { const t = topicRef(a.topic) ? a.topic : topicOf(a.q), L = t && topicRef(t) ? stopsOf(t) : []; if (L.length) (exam[questionStop(L, a.q).id] ||= []).push({q:a.q, s:a.s, m:a.m, at:at(a)}); }
  return now = {kinds, quiz, exam, ids:{}, qs:{}};
}
/* a stop's flashcards, kinds of practice and exam questions */
const idsOf = s => s.cards || (seen().ids[s.topic] ||= deck(s.topic).cards.filter(c => c.mine || S.prefs.ready !== 'off').map(c => c.id));
export const cardsOf = s => s.cards ? deck(s.topic).cards.filter(c => s.cards.includes(c.id)) : deck(s.topic).cards;
export function kindsOf(s) {
  const r = topicRef(s.topic), v = r.own ? '' : KINDS[s.k]?.[S.prefs.course?.[s.k]]?.[s.topic.slice(3)] || '', L = stopsOf(s.topic);
  return (typeof v === 'string' ? v : v[S.prefs.choice?.[s.k + '-' + r.t]] || '').split(' ').filter(x => x && kindStops(L, x).some(y => y.id === s.id));
}
export const questionsOf = s => seen().qs[s.id] ||= (L => listed(s.topic).filter(q => (!q.mine || L.length === 1) && questionStop(L, q.id).id === s.id))(stopsOf(s.topic));
/* the name for it in a flashcard session or a quiz (scIds in js/srs.js) */
export const scopeOf = s => s.of > 1 ? 'p:' + s.id : 't:' + s.topic;

/* ---------- the steps ---------- */
const rec = s => S.prefs.lv?.[s.id], ended = r => !!r && !(r.re > r.at);
export const isDone = s => isGreen(s.topic) || ended(rec(s));
/* when it was finished, if that's been written down */
export const doneAt = s => ended(rec(s)) ? rec(s).at : 0;
/* the day a flashcard was last answered */
const lastDay = x => iso(addDays(parseISO(x.d), -(x.i || 0))), time = d => d === T0() ? Date.now() : Date.parse(d + 'T12:00');
/* the time by which n of them had been done: the nth smallest */
const nth = (L, n) => L.slice().sort((a, b) => a - b)[n - 1] || 0;
/* [{id, done, have, of, at: when it was finished, mins: about how long is left, best: the best quiz so far, kinds: the ones still to do}] */
export function stepsOf(s) {
  const E = seen(), r = rec(s), since = r && !ended(r) ? r.re : 0, i = place(s.k), ids = idsOf(s), K = kindsOf(s), Q = questionsOf(s), out = [];
  const size = Math.min(6, ids.length), rounds = ids.length >= 4 ? (E.quiz[scopeOf(s)] || []).filter(z => z.at > since && z.n >= size) : [], good = z => z.ok / z.n >= QUIZ[i] - 1e-9, knew = rounds.find(good);
  const quiz = {id:'quiz', done:!!knew, have:knew ? 1 : 0, of:1, at:knew?.at || 0, mins:3, share:QUIZ[i], best:rounds.reduce((b, z) => !b || z.ok / z.n > b.ok / b.n ? z : b, null)};
  if (since) { if (ids.length >= 4) out.push(quiz); }   // you've learned it before: a quiz says what's gone
  else if (ids.length) {
    const on = ids.filter(id => S.srs[id]?.i >= 1), nw = ids.filter(id => !S.srs[id]).length;
    out.push({id:'learn', done:on.length === ids.length || !!knew, have:knew ? ids.length : on.length, of:ids.length, mins:cardMins(ids.length - on.length - nw, nw), nw, at:on.length === ids.length ? time(on.map(id => lastDay(S.srs[id])).sort().at(-1)) : knew?.at || 0});
  }
  if (K.length) {
    const firm = K.map(id => { const L = (E.kinds[id] || []).filter(x => x.at > since), j = L.findIndex((x, n) => n && x.v === 2 && L[n - 1].v === 2); return j < 0 ? 0 : L[j].at; }), of = Math.ceil(PRACTICE[i] * K.length - 1e-9), have = firm.filter(Boolean).length, pass = !!knew && !since;
    out.push({id:'practise', done:have >= of || pass, have:pass ? of : Math.min(have, of), of, at:have >= of ? nth(firm.filter(Boolean), of) : pass ? knew.at : 0, mins:Math.max(0, of - have) * 3, kinds:K.filter((x, n) => !firm[n])});
  } else if (!since && ids.length >= 4) out.push(quiz);
  if (Q.length) {
    const byId = Object.fromEntries(Q.map(q => [q.id, q])), first = {};
    for (const a of (E.exam[s.id] || []).slice().sort((a, b) => a.at - b.at)) if (a.at > since && byId[a.q] && !first[a.q] && a.s >= markFor(s.k, a.m, byId[a.q].lv)) first[a.q] = a.at;
    const of = since ? 1 : Math.min(3, Q.length), have = Object.keys(first).length, rest = Q.filter(q => !first[q.id]).map(q => q.m).sort((a, b) => a - b).slice(0, Math.max(0, of - have));
    out.push({id:'exam', done:have >= of, have:Math.min(have, of), of, at:have >= of ? nth(Object.values(first), of) : 0, grade:goalOf(s.k), mins:rest.length ? Math.round(timeFor([{m:rest.reduce((a, m) => a + m, 0), k:s.k, topic:s.topic}]) / 60) : 0, got:first});
  }
  return out;
}
/* a topic where you choose one of several, and haven't yet */
export const unchosen = s => { const d = deck(s.topic); return !!d.choices?.length && !d.variant; };
/* everything about a stop at once: {s, steps, done, n: how many steps are, next: the first that isn't, begun} */
export function stateOf(s) {
  const done = isDone(s), steps = stepsOf(s), L = done ? steps.map(x => ({...x, done:true})) : steps;
  return {s, steps:L, done, n:L.filter(x => x.done).length, next:L.find(x => !x.done) || null, begun:!done && L.some(x => x.have > 0)};
}
export const minsLeft = st => st.steps.reduce((a, x) => a + (x.done ? 0 : x.mins), 0);
/* the next exam question: one you haven't tried, then the one you did worst on, from the ones not at the standard yet */
export function nextQuestion(s, not = []) {
  const x = stepsOf(s).find(y => y.id === 'exam'), A = seen().exam[s.id] || [], best = q => Math.max(-1, ...A.filter(a => a.q === q.id).map(a => a.s / a.m)), long = q => q.m >= 3 && q.m <= 12 ? 0 : 1;
  const L = questionsOf(s).filter(q => !x?.got[q.id]), M = L.filter(q => !not.includes(q.id));
  return (M.length ? M : L).map(q => ({q, b:best(q), r:Math.random()})).sort((a, b) => (a.b >= 0) - (b.b >= 0) || long(a.q) - long(b.q) || a.b - b.b || a.r - b.r)[0]?.q || null;
}

/* ---------- finishing a stop ---------- */
export const STOP_XP = 50;
/* what finishing one earned: nothing for a second time, or for a tiny deck */
export const stopXP = s => (r => r && !r.no && !r.re ? STOP_XP : 0)(rec(s));
/* writes down the stops you've finished since it last looked, and turns a topic green once all of its are. What you did before there
   were stops, or on another day, is written down without a word. Gives back today's: [{s, xp, green: it turned its topic green}].
   A deck of a few cards, with nothing else to do on it, earns no points */
export function settle() {
  const lv = {...S.prefs.lv}, out = [], start = Date.parse(T0() + 'T00:00'); let n = 0;
  for (const s of allStops()) {
    if (ended(lv[s.id])) continue; const L = stepsOf(s); if (!L.length || L.some(x => !x.done)) continue;
    const at = Math.max(...L.map(x => x.at)) || Date.now(), had = lv[s.id], no = had ? had.no : L.length < 2 && L[0].id === 'learn' && L[0].of < 5; lv[s.id] = {...had, at, ...(no && {no:1})}; n++; if (at >= start) out.push({s, xp:no || had ? 0 : STOP_XP, green:false});
  }
  if (!n) return out;
  S.prefs.lv = lv; putPrefs();
  for (const t of new Set(out.map(x => x.s.topic))) if (!isGreen(t) && stopsOf(t).every(s => ended(lv[s.id]))) { rate({[t]:3}); out.filter(x => x.s.topic === t).at(-1).green = true; }
  return out;
}
/* a topic that was green isn't any more, so its stops have to be done again */
export function reopen(topic) {
  const L = stopsOf(topic).filter(s => ended(rec(s))); if (!L.length) return;
  const lv = {...S.prefs.lv}, re = Date.now(); for (const s of L) lv[s.id] = {...lv[s.id], at:Math.min(lv[s.id].at, re - 1), re}; S.prefs.lv = lv; putPrefs();
}
/* the days they were finished on, for the points */
export const stopDays = () => Object.values(S.prefs.lv || {}).filter(r => !r.no).map(r => iso(new Date(r.at)));

/* ---------- a topic's stops, and everyone's ---------- */
export const stopsDone = topic => stopsOf(topic).filter(isDone).length;
/* the one to do next in a topic */
export const openStop = topic => stopsOf(topic).find(s => !isDone(s)) || null;
/* every stop your exams ask about */
export const examStops = (T = examTopics()) => allStops(T);
export { stopsOf, stopBy };
