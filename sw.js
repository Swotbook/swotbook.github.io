/* Keeps the site's own files on the device, so it opens at once and works with no internet.
   Every release is one complete set of files, each with a fingerprint. A new one gets ready in the background: files that haven't
   changed are taken from the last one, and only the rest are downloaded. It only takes over once every file is here and matches its
   fingerprint, so you never get a mix of two versions.
   What one subject needs is only kept once you take it (js/offline.js says which you do).
   Requests to Supabase (your data) are never kept here.
   The list is written by tools/release.mjs, which has to be run whenever any of these files changes. */
/* list */
const CACHE = 'revision-v49-f9cbf1';
const CORE = {
  'index.html':'1dce5e11fc9e9ef6',
  'manifest.json':'a70f4cf35f7f6a6a',
  'css/style.css':'789bd2df2e47fd8f',
  'img/logo.png':'4b40721ae4b62bd8',
  'fonts/inter-greek.woff2':'3200c2fa36ae1ea9',
  'fonts/inter-latin.woff2':'7607354f1c7c3aff',
  'fonts/source-serif-4-latin.woff2':'f2ea9c12d2fe9bd3',
  'fonts/stix-two-text-greek.woff2':'ffbb9cc7cb5ac55f',
  'fonts/stix-two-text-italic-greek.woff2':'2442e5c29decba37',
  'fonts/stix-two-text-italic-latin.woff2':'cc3847053e99bb9c',
  'fonts/stix-two-text-latin.woff2':'204888e44da6eecf',
  'js/ai.js':'9f5f9749086fbaea',
  'js/backup.js':'94fd2dc5613c2e48',
  'js/bar.js':'f791d49c8864c187',
  'js/boards.js':'eba416b3b7626461',
  'js/calc.js':'ceb25cffb287dd19',
  'js/clean.js':'57f2f093e720b400',
  'js/config.js':'8870d092c5d1784b',
  'js/course.js':'4fa8babe4aeba65e',
  'js/data/formulae.js':'d95b83b41c1f5fd9',
  'js/data/lend-questions.js':'124ca5209807d0f2',
  'js/decks.js':'b5e52ecf2cdc8380',
  'js/derive.js':'9c9db5568995e91e',
  'js/events.js':'02b12aa72f89286f',
  'js/examdates.js':'95473bf0b8121bea',
  'js/faults.js':'9f2810b2f11b185c',
  'js/files.js':'f6be8be2e13fe590',
  'js/gen.js':'1c83023d0b86a454',
  'js/inside.js':'e0a380d7ffdd36ce',
  'js/journey.js':'2a866af0c1e462fd',
  'js/layout.js':'9bcf6b4f30cb8079',
  'js/lessons.js':'770eae5dc31955f7',
  'js/local.js':'ef392ad9d684e6be',
  'js/look-boot.js':'43ffc3697a82ce3b',
  'js/look.js':'7309582e8312354d',
  'js/main.js':'cd9b32ee35fdddf3',
  'js/maths.js':'169bc842a53b3dc0',
  'js/merge.js':'50b14c5ea748dc0b',
  'js/motion.js':'766be6aaace59c27',
  'js/moved.js':'cf3626cfec3bc48d',
  'js/notes.js':'96e6238ba7667353',
  'js/ocr.js':'816d83c832823fba',
  'js/offline.js':'c7613a6d340c38ce',
  'js/paper.js':'af56dc07855c384b',
  'js/papers.js':'0cef59d22a1538f6',
  'js/parsecards.js':'3cfc5dc5e8784550',
  'js/pet/colours.js':'1de4330680309aef',
  'js/pet/gl.js':'4efaa2e3dd483804',
  'js/pet/kit.js':'b7cd3f5baac804be',
  'js/pet/models.js':'3162ef2eef4fb9ca',
  'js/pet/puppet.js':'cbfd3314994a91c2',
  'js/pet/shape.js':'e87c72a84e5773d7',
  'js/pet/walk.js':'bfedfb415a0b83a9',
  'js/pip.js':'f23a4e2a4316ed49',
  'js/post.js':'a84ca4f27bc4d221',
  'js/practice.js':'113324d2d664f5c2',
  'js/prep.js':'069b7754b7908e64',
  'js/questions.js':'6785be2ac32a36bf',
  'js/readpdf.js':'8669eac369c19a95',
  'js/router.js':'69a84be36e0879e6',
  'js/setup.js':'2713318e16dbc1d1',
  'js/share.js':'9e6aac4d07508c41',
  'js/sound.js':'ddb4c2f1c285665d',
  'js/srs.js':'e20e0393345176cc',
  'js/store.js':'ad0cb60c29f218a4',
  'js/sync/cloud.js':'e9cc4a7b9e6fd060',
  'js/sync/items.js':'f27d10baf05b2b50',
  'js/tidyphoto.js':'74b7f734c9f6625c',
  'js/typed.js':'8e1a7790b8402f55',
  'js/util.js':'d4cfc4bdddec3353',
  'js/views/account.js':'6d3eee8d481de002',
  'js/views/add.js':'dc360c8a8830dbf2',
  'js/views/beat.js':'b431af0d8d71c09d',
  'js/views/buddy.js':'61847975d3f05105',
  'js/views/calendar.js':'064bdd287b6df6ee',
  'js/views/cloud.js':'1c0e23e3132b83bf',
  'js/views/dayplan.js':'4714157993a11609',
  'js/views/deckpage.js':'7a7b242829de577e',
  'js/views/exam.js':'026efc2a06e0e224',
  'js/views/exams.js':'2dee0f561b118adb',
  'js/views/features.js':'8a2f7415ef547150',
  'js/views/filldates.js':'97853360534fb41d',
  'js/views/flashcards.js':'1be20d9d888da004',
  'js/views/focus.js':'a06fa49470801c5e',
  'js/views/formulae.js':'1056862cd0c2e97a',
  'js/views/goals.js':'731ff8eb01203f48',
  'js/views/homework.js':'30472022140c6bdd',
  'js/views/importer.js':'540b2587463587e0',
  'js/views/intro.js':'4e09c40c9d4e9060',
  'js/views/lessons.js':'d0340488083aba8a',
  'js/views/lookback.js':'6bf7d363f2612ff4',
  'js/views/maker.js':'ae0c5640b8fb7d27',
  'js/views/match.js':'f589112e88ab5df8',
  'js/views/mock.js':'98562118a5e46778',
  'js/views/options.js':'94bc99900f8b1f0c',
  'js/views/papers.js':'6bd8722096905fd5',
  'js/views/practice.js':'bca783f3848020eb',
  'js/views/prep.js':'4cf616553f3a2207',
  'js/views/progress.js':'34aeea361a8341ce',
  'js/views/questionbank.js':'3b71f08d4c90f303',
  'js/views/quiz.js':'c46c5db39759a6a2',
  'js/views/report.js':'f336615d2d09a814',
  'js/views/settings.js':'dbdaad02f181b9bc',
  'js/views/shared.js':'c2eba9a800c76b08',
  'js/views/study.js':'c784ca826b5242c7',
  'js/views/subjects.js':'01efe0f8d402453a',
  'js/views/timetable.js':'c070594e0717b62c',
  'js/views/today.js':'1959f7078943dd56',
  'js/views/video.js':'6531d02e07e2e78b',
  'js/views/welcome.js':'b49531c86bfb5d7a',
  'js/views/years.js':'57fd24b3d519b368',
  'js/whichdeck.js':'8452be93ae34b3a4',
  'js/wrong.js':'50623ea9d78909ca',
  'js/xp.js':'124979d3f18fb5fa'
};
const MORE = {
  'fonts/inter-latin-ext.woff2':'8bfb02595f5ea5b0',
  'fonts/source-serif-4-greek.woff2':'d69b8909cbccf594',
  'fonts/source-serif-4-latin-ext.woff2':'155f6e701097cc26',
  'fonts/space-grotesk-latin-ext.woff2':'952dddb45d2f96f7',
  'fonts/space-grotesk-latin.woff2':'0640890476fc1198',
  'fonts/stix-two-text-italic-latin-ext.woff2':'1adc001ec405bcf4',
  'fonts/stix-two-text-latin-ext.woff2':'6e0e2770abbf3e44',
  'img/pet-cat.webp':'7b5782956078b976',
  'img/pet-dragon.webp':'a4c14996a1178fa9',
  'img/pet-pip.webp':'2bd6168f7fb02188',
  'js/data/cards-biology.js':'207c6cae7cbd2336',
  'js/data/cards-chemistry.js':'1c8f41995d8e69fd',
  'js/data/cards-geography.js':'d38bc08c03c234ea',
  'js/data/cards-maths.js':'691cb207cc72eb92',
  'js/data/cards-physics.js':'f56eb5b44b413d75',
  'js/data/cards-psychology.js':'b69e50e9212f70ef',
  'js/data/practice-biology.js':'9f2f7cdda6a1fa6c',
  'js/data/practice-chemistry.js':'b01dabbe5e6657ab',
  'js/data/practice-maths.js':'eddbcbcdc214dc5b',
  'js/data/practice-physics.js':'fdf7d55e6c5ff487',
  'js/data/questions-biology.js':'2d5e2315d07f6191',
  'js/data/questions-chemistry.js':'3d134c143f524926',
  'js/data/questions-geography.js':'71a797d309fae02a',
  'js/data/questions-maths.js':'25a5ac1ed07f7cf9',
  'js/data/questions-physics.js':'e761b61c7f7ccaed',
  'js/data/questions-psychology.js':'cfac951a40705ec5',
  'js/data/wrong-biology.js':'7cc92b3754596d48',
  'js/data/wrong-chemistry.js':'5c82afe48f08b324',
  'js/data/wrong-geography.js':'b651a127a2abd9a6',
  'js/data/wrong-physics.js':'175c91857765c341',
  'js/data/wrong-psychology.js':'df97b2771ef00d6a',
  'js/lib/supabase.js':'41d8bb734a812c41'
};
/* end of list */
/* another site whose files are worth keeping: the pinned readers for PDFs and photos */
const LIBS = 'swotbook-libs', KEEP = ['cdn.jsdelivr.net'];
const ROOT = new URL('./', location.href).pathname;

self.addEventListener('install', e => e.waitUntil(ready().then(() => self.skipWaiting())));
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== LIBS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => {
  if (Array.isArray(e.data?.keep)) e.waitUntil(also(e.data.keep).catch(() => {}));
  if (e.data === 'where') e.waitUntil(where().catch(() => '').then(x => e.ports[0]?.postMessage(x)));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (url.origin === location.origin) e.respondWith(own(req, url));
  else if (KEEP.includes(url.hostname)) e.respondWith(lib(req));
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
  await each(list, async ([file, want]) => {
    if (await now.match(file)) return;
    const r = await had(file);
    await now.put(file, r && await print(await r.clone().arrayBuffer()) === want ? r : await get(file, want));
  });
}
/* and what your subjects need */
async function also(files) {
  const c = await caches.open(CACHE);
  await each(files.filter(f => Object.hasOwn(MORE, f)), async f => { if (!await c.match(f)) await c.put(f, await get(f, MORE[f])); }, 3);
}
/* the site's own files: this release's copy. Anything that isn't in it comes from the network */
async function own(req, url) {
  const file = url.pathname.startsWith(ROOT) ? url.pathname.slice(ROOT.length) || 'index.html' : '', cache = await caches.open(CACHE);
  const hit = file && await cache.match(file); if (hit) return hit;
  if (Object.hasOwn(MORE, file)) try { const res = await get(file, MORE[file]); await cache.put(file, res.clone()).catch(() => {}); return res; } catch (e) {}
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
/* pinned files from other sites: kept between releases */
async function lib(req) {
  const cache = await caches.open(LIBS), hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
  return res;
}
