/* Keeps the site's own files on the device, so it opens at once and works with no internet.
   Every release is one complete set of files, each with a fingerprint. A new one gets ready in the background: files that haven't
   changed are taken from the last one, and only the rest are downloaded. It only takes over once every file is here and matches its
   fingerprint, so you never get a mix of two versions.
   What one subject needs is only kept once you take it (js/offline.js says which you do).
   Requests to Supabase (your data) are never kept here.
   The list is written by tools/release.mjs, which has to be run whenever any of these files changes. */
/* list */
const CACHE = 'revision-v59-f4740f';
const CORE = {
  'index.html':'194aedf8ea8c52a5',
  'manifest.json':'70d178964c1c8796',
  'css/calculator.css':'8967fe13005253e4',
  'css/game.css':'30ab87391a96caf1',
  'css/style.css':'2200ddb932d32b59',
  'img/logo.png':'1cd370d68dec0c14',
  'img/icons.png':'2b246601d4485fcb',
  'fonts/inter-greek.woff2':'3200c2fa36ae1ea9',
  'fonts/inter-latin.woff2':'7607354f1c7c3aff',
  'fonts/source-serif-4-latin.woff2':'f2ea9c12d2fe9bd3',
  'fonts/stix-two-text-greek.woff2':'ffbb9cc7cb5ac55f',
  'fonts/stix-two-text-italic-greek.woff2':'2442e5c29decba37',
  'fonts/stix-two-text-italic-latin.woff2':'cc3847053e99bb9c',
  'fonts/stix-two-text-latin.woff2':'204888e44da6eecf',
  'fonts/swot-pixel-fine.woff2':'e72fb12c5a1d738a',
  'fonts/swot-pixel.woff2':'d1f4cfa06dda440e',
  'js/ai.js':'3e8b20f50ee7fda1',
  'js/backup.js':'94fd2dc5613c2e48',
  'js/bar.js':'f0036ee41612fe65',
  'js/boards.js':'eba416b3b7626461',
  'js/bounds.js':'509f9c683d278fae',
  'js/calc.js':'43abf3c9ed9da536',
  'js/calculator/exact.js':'037227a504087b09',
  'js/calculator/field.js':'955e95a18ce12371',
  'js/calculator/keys.js':'055c454e02058a9d',
  'js/calculator/machine.js':'67fa348a2aa3fb58',
  'js/calculator/modes.js':'2329fa22e73ef059',
  'js/calculator/show.js':'cc58eb75eb1589f8',
  'js/calculator/work.js':'e9ed68f171ba57e6',
  'js/clean.js':'a909b1430923134e',
  'js/config.js':'de05ec5a8ffb33ae',
  'js/course.js':'9565b2a5c092d22c',
  'js/data/formulae.js':'d95b83b41c1f5fd9',
  'js/data/lend-questions.js':'124ca5209807d0f2',
  'js/data/stock.js':'395bd5d3e9736c13',
  'js/decks.js':'b5e52ecf2cdc8380',
  'js/derive.js':'9c9db5568995e91e',
  'js/events.js':'02b12aa72f89286f',
  'js/examdates.js':'95473bf0b8121bea',
  'js/faults.js':'9d6ce2dadc1ed0ec',
  'js/files.js':'f6be8be2e13fe590',
  'js/gen.js':'1c83023d0b86a454',
  'js/inside.js':'e0a380d7ffdd36ce',
  'js/journey.js':'d3e1e8238cd5e4d9',
  'js/layout.js':'9bcf6b4f30cb8079',
  'js/lessons.js':'770eae5dc31955f7',
  'js/local.js':'ef392ad9d684e6be',
  'js/look-boot.js':'d032c81d3400dae0',
  'js/look.js':'67b387a8a8ab20b5',
  'js/main.js':'76f4a7252741c02d',
  'js/maths.js':'169bc842a53b3dc0',
  'js/merge.js':'50b14c5ea748dc0b',
  'js/motion.js':'dc61bfb0b2a8501e',
  'js/moved.js':'7f90709896235cd4',
  'js/notes.js':'96e6238ba7667353',
  'js/ocr.js':'165c70805275a0bb',
  'js/offline.js':'373e0017bf9e87c7',
  'js/paper.js':'af56dc07855c384b',
  'js/papers.js':'d17e025b2c60d692',
  'js/parsecards.js':'3cfc5dc5e8784550',
  'js/parts.js':'611038400532e507',
  'js/path.js':'494544392f88940c',
  'js/pet.js':'2dfcaab3fe13a559',
  'js/pet/art.js':'628e452d0a48c670',
  'js/pet/draw.js':'339d48715cf94d82',
  'js/post.js':'5639f881bcfc5c84',
  'js/practice.js':'33b11ec525a497b9',
  'js/prep.js':'069b7754b7908e64',
  'js/questions.js':'6e9864e8215c574d',
  'js/readpdf.js':'b93e517706af2cc4',
  'js/router.js':'966ef9647fd21085',
  'js/same.js':'e03eb529b9295796',
  'js/setup.js':'2713318e16dbc1d1',
  'js/share.js':'9e6aac4d07508c41',
  'js/sound.js':'9fbb95cb78b2aa74',
  'js/srs.js':'80284714a3b45d39',
  'js/store.js':'ad0cb60c29f218a4',
  'js/sync/cloud.js':'a8402f60f5167380',
  'js/sync/items.js':'afa40d62ecda8ce0',
  'js/tidyphoto.js':'74b7f734c9f6625c',
  'js/typed.js':'8e1a7790b8402f55',
  'js/util.js':'c122fb5589c7c30e',
  'js/views/account.js':'2c103728e500fb57',
  'js/views/add.js':'1ccc3b94c76923cb',
  'js/views/beat.js':'ca0ce1e4b3462fb6',
  'js/views/buddy.js':'7a66a5b63ac20c3a',
  'js/views/calculator.js':'685d42782a434fea',
  'js/views/calendar.js':'3ecbbb68f543448e',
  'js/views/cloud.js':'6de414c3ec49abc1',
  'js/views/dayplan.js':'db1153c439553710',
  'js/views/deckpage.js':'fe679576d3175d59',
  'js/views/exam.js':'fd8e5e4bc1184fa6',
  'js/views/exams.js':'3c56ccbff9e7afbc',
  'js/views/features.js':'9e6dc92f2f755344',
  'js/views/filldates.js':'97853360534fb41d',
  'js/views/flashcards.js':'ed17f68764f6a806',
  'js/views/focus.js':'49079dd72f3041e1',
  'js/views/formulae.js':'2da24f1212e37b41',
  'js/views/goals.js':'9e89a0df4a0bf12a',
  'js/views/homework.js':'11e82d427ba4fcd5',
  'js/views/importer.js':'3850dbab7b8656c4',
  'js/views/intro.js':'d452f0b2607b868a',
  'js/views/lessons.js':'0c0fe1d5132b73bb',
  'js/views/lookback.js':'5da6253040df84e8',
  'js/views/maker.js':'d0ae8176f2201d0b',
  'js/views/match.js':'82e00c610af837b6',
  'js/views/mock.js':'e884859b0ecf5fd7',
  'js/views/openers.js':'b1a9013425b70a8c',
  'js/views/options.js':'94bc99900f8b1f0c',
  'js/views/papers.js':'c86de404cf9e55db',
  'js/views/practice.js':'c719dd30ac7af81f',
  'js/views/prep.js':'002ef0c0a7ab28f0',
  'js/views/progress.js':'5a1b817efce7ce4b',
  'js/views/questionbank.js':'206fff7b67ab1b71',
  'js/views/quiz.js':'39daf3fe5832f50b',
  'js/views/report.js':'41a6496ae2284e98',
  'js/views/settings.js':'b401e9379c7a5b3e',
  'js/views/shared.js':'fe729d98216626f4',
  'js/views/steps.js':'a04ba2bc37dc64fd',
  'js/views/study.js':'1c54f2a203b42039',
  'js/views/subjects.js':'634ef0dd6ec62fe1',
  'js/views/timetable.js':'3c850a33f0d5d962',
  'js/views/today.js':'5fc2ceeeeecc6a7e',
  'js/views/valley.js':'c8569dcbcfcccca0',
  'js/views/video.js':'8b5737fc13008a97',
  'js/views/welcome.js':'601f9134a01b3030',
  'js/views/years.js':'382634e3240f4e4c',
  'js/whichdeck.js':'8452be93ae34b3a4',
  'js/world/home.js':'4ae3b33db2162d4b',
  'js/world/list.js':'8ab499206ac9f8b8',
  'js/world/paint.js':'37714b6ad85d4078',
  'js/world/valley.js':'90da43ad8e8db904',
  'js/world/world.js':'249038f3abf1852a',
  'js/wrong.js':'50623ea9d78909ca',
  'js/xp.js':'8e7a917749762d0c'
};
const MORE = {
  'fonts/inter-latin-ext.woff2':'8bfb02595f5ea5b0',
  'fonts/source-serif-4-greek.woff2':'d69b8909cbccf594',
  'fonts/source-serif-4-latin-ext.woff2':'155f6e701097cc26',
  'fonts/space-grotesk-latin-ext.woff2':'952dddb45d2f96f7',
  'fonts/space-grotesk-latin.woff2':'0640890476fc1198',
  'fonts/stix-two-text-italic-latin-ext.woff2':'1adc001ec405bcf4',
  'fonts/stix-two-text-latin-ext.woff2':'6e0e2770abbf3e44',
  'js/data/cards-biology.js':'207c6cae7cbd2336',
  'js/data/cards-chemistry.js':'1c8f41995d8e69fd',
  'js/data/cards-geography.js':'d38bc08c03c234ea',
  'js/data/cards-maths.js':'691cb207cc72eb92',
  'js/data/cards-physics.js':'1cdf3dc56fbc16dc',
  'js/data/cards-psychology.js':'b69e50e9212f70ef',
  'js/data/practice-biology.js':'9f2f7cdda6a1fa6c',
  'js/data/practice-chemistry.js':'b01dabbe5e6657ab',
  'js/data/practice-maths.js':'eddbcbcdc214dc5b',
  'js/data/practice-physics.js':'fdf7d55e6c5ff487',
  'js/data/questions-biology.js':'2d5e2315d07f6191',
  'js/data/questions-chemistry.js':'3d134c143f524926',
  'js/data/questions-geography.js':'015333f227997055',
  'js/data/questions-maths.js':'25a5ac1ed07f7cf9',
  'js/data/questions-physics.js':'e761b61c7f7ccaed',
  'js/data/questions-psychology.js':'cfac951a40705ec5',
  'js/data/weak.js':'cd7cdead17b6be52',
  'js/data/wrong-biology.js':'7cc92b3754596d48',
  'js/data/wrong-chemistry.js':'5c82afe48f08b324',
  'js/data/wrong-geography.js':'cbdea5aa40a86ae2',
  'js/data/wrong-physics.js':'57db588911b8834f',
  'js/data/wrong-psychology.js':'2d0313e96db49c38',
  'js/lib/supabase.js':'41d8bb734a812c41',
  'js/weak.js':'00abf0fd3fbdecb2',
  'js/lib/pdf/pdf.js':'246b088f41435963',
  'js/lib/pdf/worker.js':'88b29a656ecf0b10',
  'js/lib/photo/eng.traineddata.gz':'45b4cb346724ac17',
  'js/lib/photo/tesseract-core-lstm.wasm.js':'eef5f8b2f8e20e15',
  'js/lib/photo/tesseract-core-relaxedsimd-lstm.wasm.js':'861a536cf9ef8e63',
  'js/lib/photo/tesseract-core-simd-lstm.wasm.js':'c58b46a4c796c0b8',
  'js/lib/photo/tesseract.js':'000c27d9cd0def65',
  'js/lib/photo/worker.js':'576b7df7e3393e13'
};
/* end of list */
const ROOT = new URL('./', location.href).pathname;

self.addEventListener('install', e => e.waitUntil(ready().then(() => self.skipWaiting())));
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => {
  if (Array.isArray(e.data?.keep)) e.waitUntil(also(e.data.keep).catch(() => {}));
  if (e.data === 'where') e.waitUntil(where().catch(() => '').then(x => e.ports[0]?.postMessage(x)));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method === 'GET' && url.origin === location.origin) e.respondWith(own(req, url));
});

/* a few at a time, so it doesn't get in the way of the page */
async function each(list, f, at = 6) { const L = [...list]; await Promise.all(Array.from({length:at}, async () => { while (L.length) await f(L.shift()); })); }
const print = async body => [...new Uint8Array(await crypto.subtle.digest('SHA-256', body))].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
/* one file, if it's the right version: the page has often just downloaded it, so the browser's own copy is tried first */
async function get(file, want) {
  for (const cache of ['default', 'reload']) {
    const res = await fetch(file, {cache}); if (!res.ok) throw new Error(`${file}: ${res.status}`);
    if (await print(await res.clone().arrayBuffer()) === want) return res;
  }
  throw new Error(file + ' isn’t this release’s');   // the site is still being updated: the browser tries again later
}
/* everything this release needs. If it's cut off part way, what's here already doesn't have to come again */
async function ready() {
  const now = await caches.open(CACHE), old = await Promise.all((await caches.keys()).filter(k => k.startsWith('revision-') && k !== CACHE).map(k => caches.open(k)));
  const had = async file => { for (const c of old) { const r = await c.match(file); if (r) return r; } };
  const list = Object.entries(CORE); for (const x of Object.entries(MORE)) if (await had(x[0])) list.push(x);
  await fill(now, list, async (file, want) => { const r = await had(file); return r && await print(await r.clone().arrayBuffer()) === want ? r : get(file, want); });
}
/* Keeps these, and goes round again until every one of them is really there. If a time before was cut off, Safari can be left with a
   damaged copy of a file: it says there isn't one, and goes on saying so however often it's saved, unless it's deleted first. The site
   would have opened with no internet, but without its styles */
async function fill(cache, list, bring, at) {
  for (let go = 0; go < 4; go++) {
    let kept = 0; await each(list, async ([file, want]) => { if (!await cache.match(file)) { kept++; const r = await bring(file, want); await cache.delete(file); await cache.put(file, r); } }, at);
    if (!kept) return;
  }
  throw new Error('Some files weren’t kept');
}
/* and what your subjects need */
async function also(files) {
  await fill(await caches.open(CACHE), files.filter(f => Object.hasOwn(MORE, f)).map(f => [f, MORE[f]]), get, 3);
}
/* the site's own files: this release's copy. Anything that isn't in it comes from the network */
async function own(req, url) {
  const file = url.pathname.startsWith(ROOT) ? url.pathname.slice(ROOT.length) || 'index.html' : '', cache = await caches.open(CACHE);
  const hit = file && await cache.match(file); if (hit) return hit;
  const want = Object.hasOwn(CORE, file) ? CORE[file] : Object.hasOwn(MORE, file) && MORE[file];
  if (want) try { const res = await get(file, want); await cache.put(file, res.clone()).catch(() => {}); return res; } catch (e) {}
  try { return await fetch(req); }
  catch (err) { if (req.mode === 'navigate' && file !== 'index.html' && await cache.match('index.html')) return Response.redirect(ROOT); throw err; }   // no internet, and a page that isn't kept: open the app instead
}
/* Where the site is now (js/moved.js): GitHub sends every request on if it has been given an address of its own. The page can't find out
   itself, because its content policy only lets it talk to the address it's at. The answer has to be Swotbook's own file, over https: a school
   that blocks the site sends people to a page of its own, and a new address takes a while to be ready */
async function where() {
  const r = await fetch('move/here.txt', {cache:'no-store'}), at = new URL('../', r.url);
  return r.ok && (at.protocol === 'https:' || at.hostname === 'localhost') && (await r.text()).trim() === 'Swotbook is here.' ? at.href : '';
}
