/* Starts the page: wires up each tab, draws everything, then connects saved data. */
import './faults.js';   // first, so that it hears about anything that goes wrong in the rest
import { S, onRefresh, migrateKnown, connect, setAfterReplace, refresh, watchTabs, trouble, onTrouble } from './store.js';
import { KEYS } from './course.js';
import { go, initRouter, setGate, moved, readdress } from './router.js';
import { applyCourse } from './setup.js';
import { renderWelcome, initWelcome, changing, take } from './views/welcome.js';
import { animateCounts } from './motion.js';
import { initPaper } from './paper.js';
import { renderHeader, renderToday, topicOpts, initToday } from './views/today.js';
import { renderSubjects, initSubjects } from './views/subjects.js';
import { initStudy } from './views/study.js';
import { initExam, lastStarted, openQuestion } from './views/exam.js';
import { initQuiz } from './views/quiz.js';
import { initPractice } from './views/practice.js';
import { initFormulae } from './views/formulae.js';
import { initOpeners } from './views/openers.js';
import { initMatch } from './views/match.js';
import { initMock, mockOn, resumeMock } from './views/mock.js';
import { renderHw, initHomework } from './views/homework.js';
import { renderExams, initExams } from './views/exams.js';
import { told, initSteps } from './views/steps.js';
import { settle } from './path.js';
import { initGoals } from './views/goals.js';
import { initBeat } from './views/beat.js';
import { renderProgress, initProgress } from './views/progress.js';
import { renderPrefs, initSettings } from './views/settings.js';
import { initOptions } from './views/options.js';
import { initYears } from './views/years.js';
import { renderCloud, initCloud } from './views/cloud.js';
import { initAccount } from './views/account.js';
import { renderTimer, initFocus } from './views/focus.js';
import { renderDay, initDay } from './views/dayplan.js';
import { $, T0 } from './util.js';
import { startCloud, cloud, onCloud, configured } from './sync/cloud.js';
import { keepWeek } from './journey.js';
import { bar, unbar } from './bar.js';
import { initXP, notice } from './xp.js';
import { initAI } from './ai.js';
import { applyLook, initLook, renderLook } from './look.js';
import { renderCards, initCards } from './views/flashcards.js';
import { renderQs, initQs } from './views/questionbank.js';
import { renderPlan, initPlan } from './views/timetable.js';
import { renderCal, initCal } from './views/calendar.js';
import { initAdd } from './views/add.js';
import { initLessons } from './views/lessons.js';
import { renderPrep, initPrep } from './views/prep.js';
import { renderFeatBtn, initFeatures } from './views/features.js';
import { renderBuddy, initBuddy } from './views/buddy.js';
import { initShared } from './views/shared.js';
import { initOffline } from './offline.js';
import { arrive, initMoved } from './moved.js';
import { initPost } from './post.js';
import { initReport } from './views/report.js';
import { initWorld } from './world/world.js';

/* inside another site's page (js/look-boot.js): go no further */
if (document.documentElement.hasAttribute('data-framed')) {
  document.body.innerHTML = '<main class="framed"><p>Swotbook opens in a tab of its own.</p><p><a href="./" target="_blank" rel="noopener">Open Swotbook</a></p></main>';
  await new Promise(() => {});
}
await arrive();   // from the site's old address, with what was saved there
onRefresh(() => { if (!KEYS.length) return; told(settle()); renderHeader(); renderDay(); renderToday(); renderTimer(); renderPlan(); renderCal(); renderCards(); renderQs(); renderSubjects(); renderHw(); renderExams(); renderPrep(); renderProgress(); renderPrefs(); renderLook(); applyLook(); renderFeatBtn(); renderBuddy(); topicOpts(); renderCloud(); animateCounts(); });

/* no subjects chosen yet: every tab leads to the welcome screen */
setGate(t => S.prefs.course || t === 'quiz' ? t : 'welcome');   // a friend's challenge needs nothing set up
/* restoring a backup (or the Claude copy loading saved data) can change the subjects */
setAfterReplace(async () => { await applyCourse(); renderWelcome(); if (!S.prefs.course) go('welcome'); else if (!document.getElementById('p-welcome').hidden && !changing()) go('today'); });

initPaper(); initRouter(); initWelcome(); initDay(); initToday(); initSubjects(); initStudy(); initExam(); initQuiz(); initPractice(); initFormulae(); initOpeners(); initMatch(); initMock(); initHomework(); initExams(); initSteps(); initGoals(); initProgress(); initSettings(); initOptions(); initYears(); initLook(); initCloud(); initAccount(); initFocus(); initCards(); initQs(); initPlan(); initAdd(); initLessons(); initCal(); initPrep(); initFeatures();
migrateKnown();
const h0 = location.hash.slice(1);
await applyCourse();
initXP(); watchTabs(); initWorld();
const taken = !moved() && take(h0);
renderWelcome();
go(moved() ? document.body.dataset.tab : taken || h0, false);
if (taken && S.prefs.course) readdress('#' + (taken === 'welcome' ? 'today' : taken));
initBuddy(); initShared(); initBeat();
/* the page was closed, or a phone dropped the tab, part way through an answer: offer the way back to it */
const at = [mockOn(), lastStarted()].filter(x => x?.open && Date.now() - x.at < 72e5).sort((a, b) => b.at - a.at)[0];
if (at) notice(at.id ? 'You were part way through a question.' : 'You were part way through a mini mock.', () => at.id ? openQuestion(at.id, at.from, true) : resumeMock('questions'), 'Carry on');
/* this browser isn't keeping your progress: say so, and what would */
function saving() {
  if (!trouble) return unbar('save');
  const out = configured && !cloud.email, acc = out ? [['Sign in', () => document.getElementById('acctBtn').click()]] : [];
  bar('save', (trouble === 'full' ? 'This device has no room left to save your progress' : 'This browser isn’t saving your progress, so it goes when you close the page. You may be in a private window') + (window.claude ? '.' : out ? '. Sign in, and it’s kept in your account instead.' : cloud.email ? ', but it’s still backing up to your account.' : '.'), acc);
}
onTrouble(saving); onCloud(saving); onCloud(keepWeek); saving();
connect().catch(() => {});
initAI().then(() => { if (document.body.classList.contains('ai-img') && KEYS.length) refresh(); }).catch(() => {});
startCloud().catch(() => {});
/* ask the browser not to clear what's saved here when the device runs short of room. Firefox stops to ask you, so it's left out */
if (S.prefs.course && !window.claude && !navigator.userAgent.includes('Firefox/')) navigator.storage?.persist?.().catch(() => {});
/* left open: the page moves on with the time. A new day redraws everything. Later the same day it's only Today, as its
   greeting, lessons and recap go by the clock (every half hour, and never while you've got a list open in it) */
const half = () => Math.floor(Date.now() / 18e5);
let shown = T0(), part = half();
const moveOn = () => {
  if (document.hidden || shown === T0() && (part === half() || !KEYS.length || document.activeElement?.matches('#dayPlan select'))) return;
  part = half();
  if (shown === T0()) { renderDay(); renderToday(); } else { shown = T0(); $('sDate').value = shown; refresh(); }
};
document.addEventListener('visibilitychange', moveOn); addEventListener('focus', moveOn); setInterval(moveOn, 60000);
/* a sign-in link opened in a tab that was already showing the site: reload so it can be read */
window.addEventListener('hashchange', () => { if (/access_token=|error_description=/.test(location.hash)) location.reload(); });
initReport(); initPost(); initOffline(); initMoved();
document.dispatchEvent(new Event('swot-ready'));   // js/look-boot.js
