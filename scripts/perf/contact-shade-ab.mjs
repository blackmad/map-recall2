// What the ribbed-wall rule costs the contact shade (rendererShared/contactAo.ts RELIEF_M): one standing view, redrawn as
// before / fixed / fixed / before over and over in one page, so that whatever else the machine does falls on both.
//
//   node --import tsx scripts/perf/contact-shade-ab.mjs [out.json] [--at lat,lng,heading]... [--n 480] [--dpr 2] [--warm 45]
//
// It serves this checkout itself (ORIGIN=<url>: another server).
// passGpuMs is the shade's own time on the graphics card, frameMs a whole frame until its picture is read back. On David's
// Mac: pause our other jobs first; about 1.5 minutes a place. A software renderer (the cloud) only shows that it works.
import { existsSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { serveSite } from '../frame/site.ts';

const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const out = argv[0]?.startsWith('--') ? null : argv[0], n = Number(opt('n', '480')), given = argv.flatMap((a, i) => a === '--at' ? [argv[i + 1]] : []);
// The ribbed hall, a wide brick front (Jan Evertsenstraat) and a canal street full of detail.
const places = given.length ? given : ['52.394578,4.876535,358', '52.370339,4.852393,0.5', '52.36028,4.88865,308'];
const site = process.env.ORIGIN ? null : await serveSite(process.cwd()), origin = process.env.ORIGIN ?? site.url;
const MAC = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', mac = existsSync(MAC), exe = mac ? MAC : process.env.PW_CHROME;
const browser = await chromium.launch({ headless: true, ...(exe ? { executablePath: exe } : {}), args: mac ? ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const results = [];
for (const at of places) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: Number(opt('dpr', '2')) });
  await page.route(/sentry\.io|google-analytics|googletagmanager/, r => r.fulfill({ status: 200, body: '{}' }));
  await page.goto(`${origin}/canal-drive/?at=${at}&cam=fps&tier=high&governor=0&detailNotch=0&contactAo=1`);
  await page.waitForFunction(() => { const g = window.canalRecallGame; return g?.player && g.vectorMap?._sharedFrame?.contactAo && g.state >= 3; }, null, { timeout: 600_000, polling: 1000 });
  await page.waitForTimeout(Number(opt('warm', '45')) * 1000);
  results.push({ at, ...await page.evaluate(async count => {
    const game = window.canalRecallGame, host = game.vectorMap.host, ao = game.vectorMap._sharedFrame.contactAo, own = ao.draw.bind(ao), gl = host.renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    const pass = { before: [], fixed: [] }, frame = { before: [], fixed: [] }, waiting = [], px = new Uint8Array(4), read = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    let mode = 'before', drawn = 0;
    ao.draw = (g, a, b, o) => {
      const q = ext && g.createQuery(); if (q) g.beginQuery(ext.TIME_ELAPSED_EXT, q);
      const ok = own(g, a, b, { ...o, relief: mode === 'fixed' });
      if (q) { g.endQuery(ext.TIME_ELAPSED_EXT); waiting.push({ q, mode }); }
      if (ok) drawn++;
      return ok;
    };
    for (let i = 0; i < count; i++) {
      mode = ['before', 'fixed', 'fixed', 'before'][i % 4]; read();
      const t = performance.now(), had = drawn; host.redraw(); read();
      if (i >= 8 && drawn > had) frame[mode].push(performance.now() - t);
      await new Promise(r => setTimeout(r, 8));
    }
    ao.draw = own;
    for (let k = 0; k < 100 && waiting.some(w => !w.done); k++) {
      await new Promise(r => setTimeout(r, 30));
      for (const w of waiting) if (!w.done && gl.getQueryParameter(w.q, gl.QUERY_RESULT_AVAILABLE)) { w.done = true; if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) pass[w.mode].push(gl.getQueryParameter(w.q, gl.QUERY_RESULT) / 1e6); }
    }
    const at = (a, f) => a.length ? +[...a].sort((x, y) => x - y)[Math.floor(a.length * f)].toFixed(3) : null;
    const both = t => ({ n: t.fixed.length, before: at(t.before, 0.5), fixed: at(t.fixed, 0.5), p25: [at(t.before, 0.25), at(t.fixed, 0.25)], costMedian: t.before.length && t.fixed.length ? +(at(t.fixed, 0.5) - at(t.before, 0.5)).toFixed(3) : null });
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return { renderer: gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER), size: [gl.drawingBufferWidth, gl.drawingBufferHeight], passGpuMs: both(pass), frameMs: both(frame) };
  }, n) });
  console.log(JSON.stringify(results.at(-1), null, 1));
  await page.close();
}
if (out) writeFileSync(out, `${JSON.stringify(results, null, 1)}\n`);
await browser.close();
site?.close();
