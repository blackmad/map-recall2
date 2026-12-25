// What the borrowed models (birds, clutter: engine/cityLifeLayer.ts) cost a frame: the same standing view redrawn in
// alternating blocks with the layer on and off, main-thread time and, where the browser offers a timer, graphics time.
// The rule for switching them on for computers: no more than 0.5 ms a frame at a busy canal (2026-12-25).
//
//   ORIGIN=http://127.0.0.1:4633 node scripts/perf/city-life-ab.mjs [out.json] [--at lat,lng,heading]... [--n 400] [--dpr 2]
//
// On David's Mac: pause our other jobs first; it takes about 2 minutes a place. A software renderer (the cloud) only
// shows that the script works.
import { existsSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const out = argv[0]?.startsWith('--') ? null : argv[0], n = Number(opt('n', '400')), given = argv.flatMap((a, i) => a === '--at' ? [argv[i + 1]] : []);
// The two busiest canal places near the middle of town: 32 and 36 things, 30,000 triangles.
const places = given.length ? given : ['52.378958,4.886585,0', '52.374202,4.906676,0'], origin = process.env.ORIGIN ?? 'http://127.0.0.1:4633';
const MAC = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', mac = existsSync(MAC), exe = mac ? MAC : process.env.PW_CHROME;
const browser = await chromium.launch({ headless: true, ...(exe ? { executablePath: exe } : {}), args: mac ? ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const results = [];
for (const at of places) {
  const page = await browser.newPage({ viewport: { width: 1512, height: 900 }, deviceScaleFactor: Number(opt('dpr', '2')) });
  await page.route(/sentry\.io|google-analytics|googletagmanager/, r => r.fulfill({ status: 200, body: '{}' }));
  await page.goto(`${origin}/canal-drive/?at=${at}&cityLife=1&tier=high&governor=0`);
  await page.waitForFunction(() => window.__canalCityLife?.debug.drawn > 0, null, { timeout: 600_000, polling: 1000 });
  await page.waitForTimeout(Number(opt('warm', '25')) * 1000);
  results.push({ at, ...await page.evaluate(async count => {
    const layer = window.__canalCityLife, host = window.canalRecallGame.vectorMap.host, gl = host.renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), BLOCK = 10, SKIP = 3;
    const cpu = { on: [], off: [] }, gpu = { on: [], off: [] }, waiting = [], next = () => new Promise(r => setTimeout(r, 8));
    for (let i = 0; i < count; i++) {
      const mode = Math.floor(i / BLOCK) % 2 ? 'off' : 'on'; layer.setSuspended(mode === 'off'); layer.scene.visible = mode === 'on';
      if (i % BLOCK < SKIP) { host.redraw(); await next(); continue; }
      const q = ext && gl.createQuery(); if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
      const t = performance.now(); host.redraw(); cpu[mode].push(performance.now() - t);
      if (q) { gl.endQuery(ext.TIME_ELAPSED_EXT); waiting.push({ q, mode }); }
      await next();
    }
    layer.setSuspended(false); layer.scene.visible = true;
    for (let k = 0; k < 100 && waiting.some(w => !w.done); k++) {
      await new Promise(r => setTimeout(r, 30));
      for (const w of waiting) if (!w.done && gl.getQueryParameter(w.q, gl.QUERY_RESULT_AVAILABLE)) { w.done = true; if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) gpu[w.mode].push(gl.getQueryParameter(w.q, gl.QUERY_RESULT) / 1e6); }
    }
    const at = (a, f) => a.length ? +[...a].sort((x, y) => x - y)[Math.floor(a.length * f)].toFixed(3) : null, both = t => ({ on: at(t.on, 0.5), off: at(t.off, 0.5), costMedian: t.on.length && t.off.length ? +(at(t.on, 0.5) - at(t.off, 0.5)).toFixed(3) : null, costP25: t.on.length && t.off.length ? +(at(t.on, 0.25) - at(t.off, 0.25)).toFixed(3) : null, samples: t.on.length });
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return { drawn: layer.debug.drawn, triangles: layer.debug.triangles, renderer: gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER), cpuMs: both(cpu), gpuMs: both(gpu) };
  }, n) });
  console.log(JSON.stringify(results.at(-1), null, 1));
  await page.close();
}
if (out) writeFileSync(out, `${JSON.stringify(results, null, 1)}\n`);
await browser.close();
