/* "Your valley" on Progress: what your level has built and which animals have moved in, each drawn from the painted valley, with the next
   two and how to get them. The rest stay as shadows until you ask to see them all. */
import { $ } from '../util.js';
import { HOME, ANIMALS, daysOf, nextBuild, nextAnimal } from '../world/home.js';
import { art } from '../world/world.js';
import { stamp } from '../world/paint.js';
import { fmt } from '../xp.js';

const WIDE = 100, HIGH = 76, LOW = 58, kept = {}; let all = false, was = '', pics = null, now = null;
/* as big as fits, in whole pixels: a robin four times its size, a lighthouse as it is, and the tower room at half */
function drawIn() {
  if (!pics) return art().then(a => { pics = a; drawIn(); }).catch(() => {});      // no pictures without the painted valley: the names are still there
  for (const c of document.querySelectorAll('#valBox canvas:not([data-in])')) {
    const k = c.dataset.val, s = kept[k] ||= stamp(pics, k), h = c.closest('.val-n') ? HIGH : LOW, z = s.w > WIDE || s.h > h ? .5 : Math.max(1, Math.min(s.w < 13 ? 4 : 3, Math.floor(WIDE / s.w), Math.floor(h / s.h)));
    c.width = s.w; c.height = s.h; c.style.width = s.w * z + 'px'; c.style.height = s.h * z + 'px'; c.dataset.in = ''; if (z < 1) c.style.imageRendering = 'auto'; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(s.px.buffer.slice(0)), s.w, s.h), 0, 0);
  }
}
export function renderValley(s = now) {
  now = s; const days = daysOf(s.m), L = [...HOME.map(x => ({...x, got:s.lv >= x.at, need:`Level ${x.at}`})), ...ANIMALS.map(x => ({...x, got:days >= x.at, need:`${x.at} days`}))], got = L.filter(x => x.got), b = nextBuild(s.lv), a = nextAnimal(days);
  const pic = x => `<span class="val-p"><canvas data-val="${x.pic}"></canvas></span>`, left = a ? a.at - days : 0;
  const next = [b && [b, `${b.at === s.lv + 1 ? `${fmt(s.to - s.total)} XP to go` : `At level ${b.at}`}`], a && [a, left === 1 ? 'The next day you revise' : `After ${left} more days of revising`]].filter(Boolean);
  const html = `${next.length ? `<ul class="val-n">${next.map(([x, t]) => `<li class="off">${pic(x)}<span class="t"><b>Next: ${x.name.toLowerCase()}</b><small>${t}</small></span></li>`).join('')}</ul>` : ''}
    <ul class="val-l">${(all ? [...got, ...L.filter(x => !x.got)] : got).map(x => `<li${x.got ? '' : ' class="off"'}>${pic(x)}<b>${x.name}</b>${x.got ? '' : `<small>${x.need}</small>`}</li>`).join('')}</ul>`;
  $('valCount').textContent = `${got.length} of ${L.length}`; $('valAll').textContent = all ? 'Show fewer' : `Show all ${L.length}`; $('valAll').setAttribute('aria-expanded', all); $('valAll').hidden = got.length === L.length;
  if (html !== was) { $('valBox').innerHTML = was = html; } if (!$('p-progress').hidden) drawIn();
}
export function initValley() { $('valAll').addEventListener('click', () => { all = !all; renderValley(); }); }
export const showValley = drawIn;
