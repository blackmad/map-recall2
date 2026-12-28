// What golden hour and night (`?time=`, look/timeOfDay.ts) cost a frame against the Bright day: the same standing view
// redrawn, one page after another (the time is read once a page), day first and last so a drifting machine shows.
//
//   node --import tsx scripts/perf/time-of-day-cost.ts [out.json] [--at lat,lng,heading]... [--times day,golden,night,day] [--n 300] [--dpr 2] [--warm 20]
//
// On David's Mac: pause our other jobs first; about 1.5 minutes a page. A software renderer (the cloud) only shows that
// the script works.
import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { serveSite } from '../frame/site.ts';

const argv = process.argv.slice(2), opt = (k: string, d: string): string => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const out = argv[0]?.startsWith('--') ? undefined : argv[0], given = argv.flatMap((a, i) => a === '--at' ? [argv[i + 1]] : []);
// A shop street with modelled rooms, and lamps, water and far houses on the Amstel.
const places = given.length ? given : ['52.382723,4.887094,132', '52.363643,4.902690,200'], times = opt('times', 'day,golden,night,day').split(',');
const MAC = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', mac = existsSync(MAC), exe = mac ? MAC : process.env.PW_CHROME;
const site = await serveSite(path.join(import.meta.dirname, '../..'));
const browser = await chromium.launch({ headless: true, ...(exe ? { executablePath: exe } : {}), args: mac ? ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const results: object[] = [];
for (const at of places) for (const time of times) {
  const page = await browser.newPage({ viewport: { width: 1512, height: 900 }, deviceScaleFactor: Number(opt('dpr', '2')) });
  await page.addInitScript('globalThis.__name = f => f');
  await page.route(u => u.origin !== site.url, r => r.abort());
  await page.goto(`${site.url}/canal-drive/?at=${at}&tier=high&governor=0&detailNotch=0&cam=fps${time === 'day' ? '' : `&time=${time}`}`);
  await page.waitForFunction(() => { const g = (window as any).canalRecallGame; return g?.player && g.state >= 3 && g.vectorMap.worldSettled?.().settled; }, null, { timeout: 600_000, polling: 1000 });
  await page.waitForTimeout(Number(opt('warm', '20')) * 1000);
  results.push({ at, time, ...await page.evaluate(async count => {
    const vm = (window as any).canalRecallGame.vectorMap, host = vm.host, gl = host.renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    const cpu: number[] = [], gpu: number[] = [], waiting: { q: WebGLQuery; done?: boolean }[] = [], next = (ms: number) => new Promise(r => setTimeout(r, ms));
    for (let i = 0; i < count; i++) {
      const q = ext && gl.createQuery(); if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
      const t = performance.now(); host.redraw(); cpu.push(performance.now() - t);
      if (q) { gl.endQuery(ext.TIME_ELAPSED_EXT); waiting.push({ q }); }
      await next(8);
    }
    for (let k = 0; k < 100 && waiting.some(w => !w.done); k++) {
      await next(30);
      for (const w of waiting) if (!w.done && gl.getQueryParameter(w.q, gl.QUERY_RESULT_AVAILABLE)) { w.done = true; if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) gpu.push(gl.getQueryParameter(w.q, gl.QUERY_RESULT) / 1e6); }
    }
    const of = (a: number[]) => { const s = [...a].sort((x, y) => x - y), f = (p: number) => s.length ? +s[Math.floor(s.length * p)].toFixed(2) : null; return { p25: f(0.25), median: f(0.5), p95: f(0.95), samples: s.length }; };
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return { lamps: vm._sharedFrame.streetLights?.stats ?? null, renderer: gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER), cpuMs: of(cpu), gpuMs: of(gpu) };
  }, Number(opt('n', '300'))) });
  console.log(JSON.stringify(results.at(-1)));
  await page.close();
}
if (out) writeFileSync(out, `${JSON.stringify(results, null, 1)}\n`);
await browser.close(); site.close();
