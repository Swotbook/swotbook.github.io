/* Reading the words in a PDF, on this device. Nothing is uploaded: the file stays in the browser.
   The reader is pdf.js 5.4.624 (by Mozilla, open source), which is kept with the site's own files and fetched the first time you
   choose a PDF. The part that takes the file apart runs in a worker of its own. It can't see the page or anything you've saved, so a
   PDF that's been made to cause trouble has nothing to get at, and a long one doesn't freeze the page. */
import { layout, prose } from './layout.js';
import { bring } from './util.js';

/* The worker, or null where a browser can't have one like this: then the page reads the file itself. It's started from a line of code
   rather than from its file, so that it's held to the page's own rules about what it may load and where it may connect */
const worker = () => new Promise(ok => {
  let w, url; const end = x => { clearTimeout(t); URL.revokeObjectURL(url); if (!x) w?.terminate(); ok(x); }, t = setTimeout(() => end(null), 20000);
  try {
    url = URL.createObjectURL(new Blob([`import ${JSON.stringify(new URL('./lib/pdf/worker.js', import.meta.url).href)};`], {type:'text/javascript'}));
    w = new Worker(url, {type:'module'}); w.addEventListener('message', () => end(w), {once:true}); w.addEventListener('error', e => { e.preventDefault(); end(null); }, {once:true});
  } catch (e) { end(null); }
});
async function open(file, signal) {
  const [L, w] = await Promise.all([bring('pdf', 'lib/pdf').catch(() => { throw new Error('reader'); }), worker()]);
  if (!w) await bring('worker', 'lib/pdf').catch(() => { throw new Error('reader'); });
  const own = w && new L.PDFWorker({port:w}); let doc; const close = () => { w?.terminate(); doc?.destroy().catch(() => {}); };
  try { doc = await soon(L.getDocument({data:new Uint8Array(await file.arrayBuffer()), ...(own && {worker:own}), isEvalSupported:false, disableFontFace:true, verbosity:0}).promise, signal); }
  catch (e) { close(); throw e; }
  return {L, doc, close};
}

/* waits for one thing to be done, unless you stop it or it's taking far too long: there are files made to unpack to something enormous */
const LONG = 30000;
function soon(work, signal) {
  let t, stop; return Promise.race([work, new Promise((_, no) => { t = setTimeout(() => no(new Error('slow')), LONG); stop = () => no({code:'cancelled'}); signal?.addEventListener('abort', stop); if (signal?.aborted) stop(); })])
    .finally(() => { clearTimeout(t); signal?.removeEventListener('abort', stop); });
}
/* → {lines, rows (see js/layout.js), prose: the words as notes, empty: no words in it, so it's a scan, pages, pics(n) the first pages as pictures, close()} */
export async function readPdf(file, {onStep, signal, max = 40} = {}) {
  const {L, doc, close} = await open(file, signal), n = Math.min(doc.numPages, max), pages = [];
  try {
    for (let p = 1; p <= n; p++) {
      onStep?.({i:p - 1, n});
      const page = await soon(doc.getPage(p), signal), vt = page.getViewport({scale:1}).transform, words = [];
      for (const t of (await soon(page.getTextContent(), signal)).items) {
        const s = t.str?.trim(); if (!s) continue;
        const m = L.Util.transform(vt, t.transform); if (Math.abs(m[1]) > Math.abs(m[0])) continue;   // words up the side
        const lead = /^\s*/.exec(t.str)[0].length, one = t.width / t.str.length;
        words.push({s, x:m[4] + one * lead, w:one * s.length, y:m[5], h:Math.hypot(m[2], m[3]) || t.height || 10, sp:lead > 0});
      }
      pages.push(words); page.cleanup();
    }
  } catch (e) { close(); throw e; }
  const pics = async k => {
    const out = [];
    for (let p = 1; p <= Math.min(doc.numPages, k); p++) {
      const page = await soon(doc.getPage(p), signal), v0 = page.getViewport({scale:1}), viewport = page.getViewport({scale:Math.min(3, 2200 / Math.max(v0.width, v0.height))}), canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width); canvas.height = Math.round(viewport.height);
      await soon(page.render({canvas, viewport}).promise, signal);
      out.push(await new Promise(ok => canvas.toBlob(ok, 'image/jpeg', .92)));
    }
    return out.filter(Boolean);
  };
  return {...layout(pages), prose:prose(pages), empty:pages.flat().reduce((a, w) => a + w.s.length, 0) < 20, pages:doc.numPages, pics, close};
}
/* what to tell someone when it doesn't work */
export const pdfMsg = e => e?.name === 'PasswordException' ? 'That PDF has a password on it. Open it, then copy and paste the text instead.'
  : e?.name === 'InvalidPDFException' ? 'That file wouldn’t open as a PDF. Try downloading it again, or take a photo of it.'
  : e?.message === 'slow' ? 'That PDF is taking too long to read. Try a shorter one, or copy and paste the text instead.'
  : 'Couldn’t open that PDF. Check your connection (the reader downloads the first time), or copy and paste the text instead.';
