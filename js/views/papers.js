/* Past papers, the other half of the Questions tab: every paper your exam board has set, ticked off as you do them. The front
   shows them in a grid, summer by summer, with your marks and how they've changed. Opening one lets you time it, add your
   mark, and say which topics cost you marks, so your plan brings those up first (suggestions in focus.js). A paper also shows
   what each grade took that year (js/bounds.js), and works yours out from your mark. Papers from
   anywhere else, such as a school mock, go in a list of their own. Which papers there are, and how a result is kept, is in
   js/papers.js. The pages open over the front the same way as a topic's do (js/views/questionbank.js, which calls this). */
import { $, esc, T0, emit } from '../util.js';
import { SUBJ, PAST, PMT, splitByYear, yearNow, topicRef } from '../course.js';
import { S, put, refresh, topicLabel } from '../store.js';
import { questionsFor } from '../questions.js';
import { seriesOf, seriesName, papersOf, paperOf, short, about, minsOf, long, paperTopics, results, goes, unmarked, pct, paperName, average, averageGrade, gradeOf, dayOf } from '../papers.js';
import { GOT, marksFor, gradeAt, usual, an } from '../bounds.js';
import { logSession } from './today.js';
import { startFocus, carryOn, timing, timerRun } from './focus.js';
import { plural } from './deckpage.js';
import { xpNow, gain, celebrate, notice } from '../xp.js';
import { nowOf, aimOf, rank } from '../journey.js';
import { graded, boundsLink, boardOf } from './goals.js';
import { sfx } from '../sound.js';

const CHEV = '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path class="px" d="M8 4h4v2h-4zM10 6h4v2h-4zM12 8h4v2h-4zM14 10h4v4h-4zM12 14h4v2h-4zM10 16h4v2h-4zM8 18h4v2h-4z"/></svg>';
const PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="px" d="M10 4h4v6h-4zM4 10h16v4h-16zM10 14h4v6h-4z"/></svg>';
export const GRADES = ['A*', 'A', 'B', 'C', 'D', 'E', 'U'];
const extra = () => S.prefs.timer === 'extra';
const away = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)} ↗</a>`;
let X = {};   // {open(page), close(), redraw(), top(), sub()}, from the Questions tab

/* ---------- your marks over time ---------- */
/* evenly spaced, in the order you did them: papers come in bursts, so a line drawn to scale would bunch up */
/* what the grade you're aiming for took on a paper you've done, as a percentage: null if nobody can say */
const took = (s, g) => { const m = g && s.pp?.e && marksFor(paperOf(s.pp.e), s.pp.y); return m?.own ? m.at[GOT.indexOf(g)] / m.of * 100 : null; };
function chart(k, L) {
  const P = L.slice(0, 20).reverse(), v = P.map(pct), n = P.length, aim = aimOf(k), A = P.map(s => took(s, aim)), on = A.some(a => a != null), low = Math.min(...v, ...A.filter(a => a != null)), lo = low < 30 ? 0 : low < 50 ? 25 : 50, y = p => 100 - (p - lo) / (100 - lo) * 100, x = i => n > 1 ? i / (n - 1) * 100 : 50;
  const ticks = lo === 0 ? [0, 50, 100] : lo === 25 ? [25, 50, 75, 100] : [50, 75, 100];
  return `<section class="panel pp-c" aria-labelledby="ppcT"><h3 id="ppcT">Your marks, paper by paper</h3>${on ? `<p class="pp-key"><span><i></i>Your mark</span><span><s></s>What ${an(aim)} ${esc(aim)} took</span></p>` : ''}
    <div class="pp-plot" role="img" aria-label="${esc(P.map((s, i) => `${paperName(s) || 'Past paper'} ${pct(s)}%${A[i] != null ? `, where ${an(aim)} ${aim} took ${Math.round(A[i])}%` : ''}`).join('. '))}">
      ${ticks.map(t => `<span class="pp-tick" style="top:${y(t)}%"><small>${t}%</small></span>`).join('')}
      <div class="pp-in"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${v.map((p, i) => `${x(i).toFixed(2)},${y(p).toFixed(2)}`).join(' ')}"/></svg>
        ${A.map((a, i) => a == null ? '' : `<s style="left:${x(i)}%;top:${y(a)}%"></s>`).join('')}${v.map((p, i) => `<i style="left:${x(i)}%;top:${y(p)}%" data-pt="${i}"></i>`).join('')}<b style="top:${y(v[n - 1])}%">${v[n - 1]}%</b>
        <div class="hm-tip" hidden></div></div></div>
    <div class="pp-ends" aria-hidden="true"><span>${dayOf(P[0].date)}</span><span>${dayOf(P[n - 1].date)}</span></div></section>`;
}

/* ---------- the front: the grid of papers ---------- */
function cell(e, y) {
  const r = goes(e.id, y)[0], g = r && gradeOf(r), w = !r && unmarked(e.id, y), name = `${short(e)}, ${seriesName(y)}`;
  return `<td><button type="button" data-pp="${esc(e.id)}|${y}" class="pp-b${r ? ' done' : w ? ' wait' : ''}" aria-label="${esc(name)}: ${r ? `${g ? `about ${an(g)} ${g}, ` : ''}${pct(r)}%` : w ? 'timed, add your mark' : 'not done yet'}">${r ? `<b>${g ? `<em>${esc(g)}</em>` : ''}${pct(r)}%</b><span aria-hidden="true"><i style="width:${pct(r)}%"></i></span>` : w ? 'Add mark' : PLUS}</button></td>`;
}
const otherRow = s => `<li><button type="button" class="dkrow" data-pid="${esc(s.id)}"><span class="dk-t">${esc(paperName(s) || topicLabel(s.topic) || 'Past paper')}<em>${dayOf(s.date)}${gradeOf(s) ? ` · ${esc(gradeOf(s))}` : ''}</em></span><span class="dk-m">${s.outOf > 0 ? `${+s.score}/${+s.outOf} · <b>${pct(s)}%</b>` : 'Add your mark'}</span>${CHEV}</button></li>`;
export function papersFront(k) {
  const E = papersOf(k), rows = seriesOf(k), ids = new Set(E.map(e => e.id)), all = results(k), other = S.sess.filter(s => s.subj === k && (s.outOf > 0 || s.pp?.n || s.pp?.e) && !ids.has(s.pp?.e)).sort((a, b) => b.date.localeCompare(a.date) || (b.at || 0) - (a.at || 0));
  const done = E.length ? rows.reduce((n, y) => n + E.filter(e => goes(e.id, y).length).length, 0) : 0, own = SUBJ[k].own;
  const links = [[PAST[k], SUBJ[k].board.split(' ')[0]], [PMT[k], 'Physics & Maths Tutor']].filter(x => x[0]);
  const early = splitByYear(k) && yearNow() === 1, g = averageGrade(all), avg = `${average(all)}% average${g ? `, about ${an(g)} ${g}` : ''}`, aim = aimOf(k) || 'A', u = usual(k), need = u ? ` ${an(aim) === 'an' ? 'An' : 'A'} ${aim} has taken about ${Math.round(u[GOT.indexOf(aim)] * 100)}% since 2023.` : '';
  return `<div class="dk-sum"><p class="note">${E.length && (done || !all.length) ? done ? `${done} of ${E.length * rows.length} done · ${avg}.` : 'Tick off the real papers as you do them.' : all.length ? `${plural(all.length, 'paper')} · ${avg}.` : 'Keep every paper and its mark here.'}${E.length ? need : ''}</p></div>
    ${all.length > 2 ? chart(k, all) : ''}
    ${E.length ? `<div class="panel pp-g"><table class="pp-t${E.length > 3 ? ' many' : ''}"><thead><tr><td></td>${E.map(e => `<th scope="col"${about(e) ? ` title="${esc(about(e))}"` : ''}>${esc(short(e)).replace('Paper ', '<span>Paper </span>')}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(y => `<tr><th scope="row">${seriesName(y).replace(/ (\d)/, ' <b>$1').replace(/(\d)$/, '$1</b>')}</th>${E.map(e => cell(e, y)).join('')}</tr>`).join('')}</tbody></table></div>` : own ? `<div class="panel qb-none"><p>Say how many papers ${esc(SUBJ[k].name)} has in Exams, under Edit dates, and a grid of them appears here.</p><button type="button" class="ghost" data-go="exams">Open Exams</button></div>` : ''}
    <div class="pp-help">${links.length ? `<p>Find them, with their mark schemes, at ${links.map(([u, t]) => away(u, t)).join(' or ')}. The newest are often kept for mocks at first, so ask your teacher.</p>` : ''}${E.length ? `<p>${early ? 'These cover both years, so most people start them in Year 2. ' : ''}Start with the older ones and save the last two or three for just before your exams.</p>` : ''}</div>
    <div class="secthead qg-h"><h3>Other papers</h3>${other.length ? '<button type="button" class="ghost x" data-pnew>Add one</button>' : ''}</div>
    ${other.length ? `<ul class="dk-list qb-rows">${other.map(otherRow).join('')}</ul>` : '<ul class="dk-list qb-rows"><li><button type="button" class="dkrow" data-pnew><span class="dk-t">Add a school mock or another paper</span>' + CHEV + '</button></li></ul>'}`;
}

/* ---------- one paper ---------- */
/* p: {t:'paper', e, y} one of the board's, or {t:'paper', id} a result of any other, or {t:'paper', fresh:true} a new one.
   While you're filling in its form, p.f = {id: the result being changed or '', n, s, m, d, g, w (minutes), c (count the time)};
   p.pick: choosing the topics that cost you marks */
const subjOf = p => p.e ? paperOf(p.e)?.k : p.id ? S.sess.find(s => s.id === p.id)?.subj : p.k;
const mine = p => p.e ? goes(p.e, p.y) : S.sess.filter(s => s.id === p.id && s.outOf > 0);
const waiting = p => p.e ? unmarked(p.e, p.y) : S.sess.find(s => s.id === p.id && !(s.outOf > 0));
const nameOf = p => p.e ? paperName({pp:{e:p.e, y:p.y}}) : p.id ? (s => paperName(s) || topicLabel(s?.topic) || 'Past paper')(S.sess.find(s => s.id === p.id)) : 'Add a paper';

/* a form for a new result, or for changing one. A paper you've timed has its minutes already */
function blank(p) {
  const e = p.e && paperOf(p.e), w = waiting(p), last = !e && S.sess.filter(s => s.subj === p.k && s.outOf > 0 && s.pp?.n).at(-1);
  const m = e ? minsOf(e, p.y, extra()) : 0, busy = S.sess.some(s => s.date === T0() && s.subj && s.kind === 'Past paper' && +s.mins > 0);
  return {id:w ? w.id : '', n:w ? paperName(w) : '', s:'', m:e?.m || last?.outOf || S.sess.filter(s => s.pp?.e === p.e && s.outOf > 0).at(-1)?.outOf || '', d:w ? w.date : T0(), g:'', w:w ? w.mins : '', c:!w && m > 0 && !busy};
}
const filled = s => ({id:s.id, n:s.pp?.n || '', s:s.score, m:s.outOf, d:s.date, g:s.g || '', w:+s.mins || '', c:+s.mins > 0});
const formOn = p => !!p.f || !mine(p).length;
/* ---------- what each grade took ---------- */
const late = (e, m, y) => `${boardOf(e.k)}’s marks for ${seriesName(y)} aren’t here yet, so these are ${seriesName(m.y)}’s.`;
/* the marks for each grade along a bar, and yours on it once you have one */
function grades(p, e, r) {
  const m = marksFor(e, p.y); if (!m) return ''; const aim = aimOf(e.k), mark = r ? r.score / r.outOf * m.of : null, got = r && gradeAt(m.at, mark), at = v => +(v / m.of * 100).toFixed(2), want = aim && m.at[GOT.indexOf(aim)], A = aim || 'A';
  const say = !r ? want ? `Aim for <b>${want}</b>. That got ${an(aim)} ${aim} in ${seriesName(m.y)}.` : `What each grade took in ${seriesName(m.y)}.`
    : `${m.own ? 'That’s' : 'That would have been'} about ${an(got.g)} <b>${got.g}</b>${got.next ? `, and ${got.more === 1 ? 'one more mark' : `${got.more} more marks`} would have been ${an(got.next)} ${got.next}` : ''}.`;
  return `<div class="gr" style="--c:var(--${e.k})"><p class="gr-s">${say}</p><div class="gr-p" role="img" aria-label="${GOT.map((g, i) => `${g} ${m.at[i]}`).join(', ')}, out of ${m.of}${r ? `. You got ${+mark.toFixed(1)}` : ''}">
      <span class="gr-b">${r ? `<i style="width:${at(mark)}%"></i>` : ''}${m.at.map(v => `<s style="left:${at(v)}%"></s>`).join('')}${r ? `<b style="left:${at(mark)}%"></b>` : ''}</span>
      <span class="gr-l">${GOT.map((g, i) => `<span class="${g === A && aim ? 'aim' : ''}" style="left:${at(m.at[i])}%"><b>${g}</b>${m.at[i]}</span>`).join('')}</span></div>
    ${m.own ? '' : `<p class="note">${late(e, m, p.y)}</p>`}</div>`;
}
/* the grade a mark you're typing would get: what the form's Grade box says until you choose one yourself */
const worth = (p, F) => { const e = p.e && paperOf(p.e), m = e && marksFor(e, p.y), s = parseFloat(F.s), o = parseFloat(F.m); return !m?.own ? 'Not sure' : s >= 0 && o > 0 && s <= o ? `About ${an(gradeAt(m.at, s / o * m.of).g)} ${gradeAt(m.at, s / o * m.of).g}` : 'Automatic'; };
function form(p) {
  const F = p.f ||= blank(p), was = F.id && S.sess.find(s => s.id === F.id), timed = was?.kind === 'Focus timer', e = p.e && paperOf(p.e), len = e ? minsOf(e, p.y, extra()) : 0, edit = was?.outOf > 0, name = !p.e && (!was || was.pp?.n || !was.pp);
  return `<form class="panel qa pp-f" id="fP" autocomplete="off" novalidate><h3>${edit ? 'Change this result' : timed ? 'Now mark it' : 'Add your mark'}</h3>
    ${timed && !edit ? `<p class="note full">You took ${long(+was.mins)}. Mark it with the paper’s mark scheme, then add your total.</p>` : ''}
    ${name ? `<label class="full">What was it?<input id="pfN" data-f="n" maxlength="60" placeholder="e.g. November mock, Paper 1" value="${esc(F.n)}"></label>` : ''}
    <label>Your mark<input id="pfS" data-f="s" type="number" inputmode="decimal" min="0" step="any" value="${esc(F.s)}"></label>
    <label>Out of<input id="pfM" data-f="m" type="number" inputmode="numeric" min="1" step="any" value="${esc(F.m)}"></label>
    <label>Grade${e && marksFor(e, p.y)?.own ? '' : ' (optional)'}<select id="pfG" data-f="g"><option value="">${worth(p, F)}</option>${GRADES.map(g => `<option${F.g === g ? ' selected' : ''}>${g}</option>`).join('')}</select></label>
    <label>Date<input id="pfD" data-f="d" type="date" max="${T0()}" value="${esc(F.d)}"></label>
    ${timed ? '' : len ? `<label class="lchk full"><input type="checkbox" id="pfC" ${F.c ? 'checked' : ''}><span>Add its ${long(len)} to my revision time</span></label>` : `<label>Minutes (optional)<input id="pfW" data-f="w" type="number" inputmode="numeric" min="0" max="600" value="${esc(F.w)}"></label>`}
    ${e && !e.old && !marksFor(e, p.y)?.own && boundsLink(e.k) ? `<p class="note full">${p.y === 's' ? 'Nobody sat this one, so it never had grade boundaries.' : `Not sure of the grade? Look up ${boundsLink(e.k)}`}</p>` : ''}
    <p class="note full pp-err" id="pfE" role="alert">${esc(p.err || '')}</p>
    <div class="row full"><button type="submit">Save</button>${timed && !edit && len > +was.mins && was.date === T0() ? '<button type="button" class="ghost" data-pc="carry">Carry on timing</button>' : ''}${p.f.shown ? '<button type="button" class="ghost" data-pc="stop">Cancel</button>' : ''}${edit ? '<button type="button" class="ghost dk-del" data-pc="del">Delete</button>' : ''}</div></form>`;
}
export function paperTop(p) {
  const k = subjOf(p) || p.k, e = p.e && paperOf(p.e), len = e ? minsOf(e, p.y, extra()) : 0, L = mine(p), r = L[0], on = !!p.e && timing(p), f = formOn(p), find = e && PAST[k];
  const facts = e ? [len && long(len) + (extra() ? ' with extra time' : ''), e.m && `${e.m} marks`].filter(Boolean).join(' · ') : '';
  return `<button type="button" class="ghost x dk-back" id="qbBack"><span aria-hidden="true">←</span> Past papers</button>
    <div class="panel dk-head pp-h"><div class="dk-name"><h2 id="qgTitle" tabindex="-1">${esc(nameOf(p))}</h2></div>
      <p class="dk-sub"><span class="sw"></span>${esc([SUBJ[k]?.name, e && about(e), facts].filter(Boolean).join(' · '))}</p>
      ${on ? timerRun() : `${r && !f ? `<div class="pp-r"><b class="big">${esc(gradeOf(r)) || pct(r) + '%'}</b><p><b>${+r.score} out of ${+r.outOf}${gradeOf(r) && +r.outOf !== 100 ? `, ${pct(r)}%` : ''}</b><span>${dayOf(r.date)}${+r.mins ? ` · ${long(+r.mins)}` : ''}</span></p></div>` : ''}${e ? grades(p, e, f ? null : r) : ''}
      <div class="row">${r && !f ? `<button type="button" class="ghost" data-pc="again">Do it again</button><button type="button" class="ghost" data-pc="edit" data-v="${esc(r.id)}">Change</button>` : len && !waiting(p) ? `<button type="button" data-pc="time">Time yourself, ${long(len)}</button>` : ''}${find && (f || !r) ? `<a class="pill" href="${esc(find)}" target="_blank" rel="noopener">Find the paper ↗</a>` : ''}</div>`}</div>`;
}
export function paperBody(p) {
  if (p.e && timing(p)) return `<p class="note pp-tip">Work through it as if it’s the real thing, with your notes and phone put away. If you finish early, your time is kept.</p>`;
  if (formOn(p)) return form(p);
  const L = mine(p), r = L[0];
  return topics(p, r) + (L.length > 1 ? `<div class="secthead qg-h"><h3>Each time you’ve done it</h3></div><ul class="dk-list qb-rows">${L.map(s => `<li><button type="button" class="dkrow" data-pc="edit" data-v="${esc(s.id)}"><span class="dk-t">${dayOf(s.date)}</span><span class="dk-m">${+s.score}/${+s.outOf} · <b>${pct(s)}%</b></span>${CHEV}</button></li>`).join('')}</ul>` : '');
}
/* which topics cost you marks: pick them, then go over them */
function topics(p, r) {
  const e = p.e ? paperOf(p.e) : {k:r.subj, p:'synoptic'}, G = SUBJ[e.k] && !e.old ? paperTopics(e) : [], lost = (r.lost || []).filter(topicRef); if (!G.length) return '';
  if (p.pick ?? !lost.length) return `<section class="panel pp-w"><h3>Which topics cost you marks?</h3><p class="note">Tap them and they’ll come up first in your plan.</p>
      ${G.map(g => `${G.length > 1 ? `<h4>${esc(g.p)}</h4>` : ''}<div class="nw-pills">${g.ids.map(id => `<button type="button" data-lost="${esc(id)}" aria-pressed="${lost.includes(id)}">${esc(topicLabel(id))}</button>`).join('')}</div>`).join('')}
      <div class="row"><button type="button" data-pc="picked"${lost.length ? '' : ' class="ghost"'}>${lost.length ? 'Done' : 'None of them'}</button></div></section>`;
  return `<div class="secthead qg-h"><h3>Go over these</h3><button type="button" class="ghost x" data-pc="pick">Change topics</button></div>
    ${lost.length ? `<ul class="dk-list qb-rows">${lost.map(id => { const n = questionsFor(id).length; return `<li><button type="button" class="dkrow" data-qt="${esc(id)}"><span class="dk-t">${esc(topicLabel(id))}</span><span class="dk-m">${n ? plural(n, 'question') : ''}</span>${CHEV}</button></li>`; }).join('')}</ul>` : '<p class="note">Nothing chosen for this paper.</p>'}`;
}

/* ---------- saving ---------- */
const drop = id => { const i = S.sess.findIndex(s => s.id === id), s = S.sess[i]; if (!s) return null; S.sess = S.sess.filter(x => x !== s); put('s-' + id, null); return () => { S.sess.splice(i, 0, s); put('s-' + id, s); refresh(); }; };
function save(p, btn) {
  const F = p.f, e = p.e && paperOf(p.e), was = F.id && S.sess.find(s => s.id === F.id), s = parseFloat(F.s), m = parseFloat(F.m), k = was?.subj || subjOf(p) || p.k;
  const bad = !p.e && (!was || was.pp?.n) && !String(F.n).trim() ? ['Give it a name, like November mock.', 'pfN'] : !(s >= 0) ? ['Add your mark.', 'pfS'] : !(m > 0) ? ['Add how many marks it’s out of.', 'pfM'] : s > m ? [`Your mark is more than ${m}. Check them both.`, 'pfS'] : !/^\d{4}-\d\d-\d\d$/.test(F.d) || F.d > T0() ? ['Choose the day you did it.', 'pfD'] : null;
  if (bad) { p.err = bad[0]; $('pfE').textContent = bad[0]; const el = $(bad[1]); el?.focus(); return; }
  const had = nowOf(k)?.g, b = xpNow(), len = e ? minsOf(e, p.y, extra()) : 0, timed = was?.kind === 'Focus timer', mins = timed ? +was.mins : len ? (F.c ? (+was?.mins || len) : 0) : Math.max(0, Math.round(+F.w || 0));
  const o = {score:s, outOf:m, date:F.d, mins, g:F.g || undefined, pp:p.e ? {e:p.e, y:p.y} : String(F.n).trim() ? {n:String(F.n).trim().slice(0, 60)} : was?.pp};
  let r;
  if (was) { r = {...was, ...o}; S.sess = S.sess.map(x => x === was ? r : x); put('s-' + r.id, r); }
  else r = logSession({subj:k, topic:'', kind:'Past paper', ...o});
  const first = !was || !(was.outOf > 0);
  p.f = null; p.err = ''; p.pick = undefined; if (!p.e) { p.id = r.id; p.fresh = false; }
  refresh(); X.redraw(); scrollTo({top:0, behavior:'instant'}); $('qgTitle')?.focus({preventScroll:true});
  const at = $('p-questions').querySelector('.pp-r .big'), up = graded(k, had), g = gradeOf(r), aim = aimOf(k);   // has your grade gone up?
  if (first && !up.length && aim && g && rank(g) >= rank(aim)) up.push(['goal', `That paper’s ${an(g)} ${g}${g === aim ? ', the grade you’re aiming for' : ', past the grade you’re aiming for'}.`]);
  if (!first) celebrate(up); else { gain(b, at || btn, up); emit('mock-done', {pct:pct(r), paper:true}); }
}
const change = (r, o) => { const n = {...r, ...o}; S.sess = S.sess.map(x => x === r ? n : x); put('s-' + n.id, n); return n; };

/* wired once by the Questions tab */
export function initPapers(o) {
  X = o; const P = $('p-questions');
  P.addEventListener('click', ev => {
    const b = ev.target.closest('button'), D = b?.dataset; if (!b) return; const p = o.top();
    if (D.pp) { const [e, y] = D.pp.split('|'); o.open({t:'paper', e, y}); return; }
    if (D.pid) { o.open({t:'paper', id:D.pid}); return; }
    if (D.pnew != null) { o.open({t:'paper', fresh:true, k:o.sub()}); return; }
    if (p?.t !== 'paper') return;
    if (D.lost) {
      const r = mine(p)[0], L = r.lost || [], id = D.lost, at = b.getBoundingClientRect().top; p.pick = true; change(r, {lost:L.includes(id) ? L.filter(x => x !== id) : [...L, id]}); refresh(); o.redraw();
      const n = [...P.querySelectorAll('[data-lost]')].find(x => x.dataset.lost === id); n?.focus({preventScroll:true}); if (n) scrollBy(0, n.getBoundingClientRect().top - at); return;
    }
    const a = D.pc; if (!a) return;
    if (a === 'time') { startFocus(subjOf(p), '', minsOf(paperOf(p.e), p.y, extra()), {e:p.e, y:p.y}); p.f = null; o.redraw(); scrollTo({top:0, behavior:'instant'}); $('qgTitle')?.focus({preventScroll:true}); }
    else if (a === 'carry') { const w = S.sess.find(s => s.id === p.f?.id); if (!w) return; p.f = null; p.err = ''; carryOn(w, minsOf(paperOf(p.e), p.y, extra())); o.redraw(); scrollTo({top:0, behavior:'instant'}); $('qgTitle')?.focus({preventScroll:true}); }
    else if (a === 'again') { p.f = {...blank(p), shown:true}; o.redraw(); $('pfS')?.focus({preventScroll:true}); }
    else if (a === 'edit') { p.f = {...filled(S.sess.find(s => s.id === D.v)), shown:true}; o.redraw(); $('pfS')?.focus({preventScroll:true}); $('fP').scrollIntoView({block:'nearest'}); }
    else if (a === 'stop') { p.f = null; p.err = ''; o.redraw(); $('qgTitle')?.focus({preventScroll:true}); }
    else if (a === 'pick') { p.pick = true; o.redraw(); P.querySelector('[data-lost]')?.focus({preventScroll:true}); }
    else if (a === 'picked') { p.pick = false; o.redraw(); $('qgTitle')?.focus({preventScroll:true}); }
    else if (a === 'del') { const id = p.f.id, n = nameOf(p), undo = drop(id); p.f = null; p.err = ''; if (!undo) return; if (!mine(p).length && !p.e) o.close(); refresh(); o.redraw(); sfx('off'); notice(`${n} deleted.`, undo); }
  });
  const keep = ev => { const p = o.top(), f = ev.target.dataset?.f; if (p?.t !== 'paper' || !p.f) return; if (f) p.f[f] = ev.target.value; else if (ev.target.id === 'pfC') p.f.c = ev.target.checked; if (p.err) { p.err = ''; $('pfE').textContent = ''; } const G = $('pfG'); if (f && G) G.options[0].textContent = worth(p, p.f); };
  P.addEventListener('input', keep); P.addEventListener('change', keep);
  P.addEventListener('submit', ev => { if (ev.target.id !== 'fP') return; ev.preventDefault(); save(o.top(), ev.submitter); });
  /* the paper under the pointer, on the chart */
  P.addEventListener('pointermove', ev => {
    const box = ev.target.closest?.('.pp-in'); if (!box) { P.querySelectorAll('.pp-in .hm-tip:not([hidden])').forEach(t => { t.hidden = true; }); P.querySelectorAll('.pp-in i.on').forEach(i => i.classList.remove('on')); return; }
    const L = results(o.sub()).slice(0, 20).reverse(), aim = aimOf(o.sub()), r = box.getBoundingClientRect(), i = Math.max(0, Math.min(L.length - 1, Math.round((ev.clientX - r.left) / r.width * (L.length - 1)))), s = L[i], tip = box.querySelector('.hm-tip'), dots = box.querySelectorAll('i'); if (!s) return;
    dots.forEach((d, j) => d.classList.toggle('on', j === i)); tip.innerHTML = '<b></b><span></span>'; tip.firstChild.textContent = `${pct(s)}%`; tip.lastChild.textContent = `${paperName(s) || topicLabel(s.topic) || 'Past paper'} · ${dayOf(s.date)}${took(s, aim) != null ? ` · ${an(aim)} ${aim} took ${Math.round(took(s, aim))}%` : ''}`; tip.hidden = false;
    const z = box.offsetWidth / r.width || 1, x = dots[i].offsetLeft, y = dots[i].offsetTop;
    tip.style.left = Math.max(-8, Math.min(box.offsetWidth - tip.offsetWidth + 8, x - tip.offsetWidth / 2)) + 'px'; tip.style.top = (y - tip.offsetHeight - 14 < -20 ? y + 14 : y - tip.offsetHeight - 14) + 'px';
  });
  P.addEventListener('pointerleave', () => P.querySelectorAll('.pp-in .hm-tip').forEach(t => { t.hidden = true; }));
}
