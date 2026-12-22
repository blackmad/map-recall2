// One cold (or --warm) load of the ride against load-lab/server.mjs, reported as milestones, bytes by kind before each
// milestone, long tasks and (--profile) where the main thread's time went.
//   node scripts/perf/load-lab/run.mjs --port 4871 --out <dir> [--device desktop|phone] [--mbps 50] [--rtt 30]
//     [--null-gpu]  draw calls cost nothing (ANGLE's null device): stands in for a real GPU on a machine without one;
//                   without it SwiftShader draws on the CPU and holds every start to its cap. Pictures are blank.
//     [--gpu]       the machine's own graphics card, in a visible window (a real desktop).
//     [--cpu 1] [--dpr 1] [--secs 60] [--qs a=1] [--profile] [--shots] [--runs 1] [--warm]
import { chromium, devices } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const argv = process.argv.slice(2), has = k => argv.includes(`--${k}`);
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const port = Number(opt('port', '4871')), out = opt('out', path.join(os.tmpdir(), 'load-lab/out')), device = opt('device', 'desktop');
const secs = Number(opt('secs', '60')), cpu = Number(opt('cpu', '1')), origin = `https://127.0.0.1:${port}`;
fs.mkdirSync(out, { recursive: true });
const spki = fs.readFileSync(path.join(os.tmpdir(), 'load-lab/spki'), 'utf8');
const hash = opt('hash', '#race=52.37665,4.90115,52.37665,4.90115,52.37265,4.90035');
const url = `${origin}/ride?travel=car${opt('qs', '') ? `&${opt('qs', '')}` : ''}${hash}`;
const dpr = Number(opt('dpr', '1'));
const ctxOpts = device === 'phone' ? { ...devices['iPhone 13'], deviceScaleFactor: dpr } : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: dpr };
export const kindOf = u => {
  const p = u.replace(/\?.*/, '');
  if (/\.(m?js)$/.test(p)) return /worker/.test(p) ? 'js-worker' : 'js';
  if (/\.glb$/.test(p)) return 'glb';
  if (/\/world-v1\//.test(p)) return 'world';
  if (/ground|elevation|relief|roads-v|levels|piers|rail/.test(p)) return 'ground';
  if (/building-tiles/.test(p)) return 'building-tiles';
  if (/tree/.test(p)) return 'trees';
  if (/\.(png|jpe?g|webp|svg|avif)$/.test(p)) return 'images';
  if (/\/data\//.test(p)) return `data`;
  return 'other';
};
const init = () => {
  const L = window.__lab = { long: [], marks: {}, frames: [] };
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) L.long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch { /* old */ }
  const mark = n => { if (!(n in L.marks)) L.marks[n] = Math.round(performance.now()); };
  addEventListener('DOMContentLoaded', () => mark('domContentLoaded'));
  setInterval(() => {
    const g = window.canalRecallGame; if (!g) return; mark('gameBuilt');
    L.state = g.state; if (g.state === 4) mark('racing');
    const m = document.querySelector('#route-modal, .route-setup'); if (m && m.offsetParent) mark('setupVisible');
// What the view still waits for, before the reveal and after it: `partDone` keeps when each part was last pending.
    try {
      const p = g._startHoldTicking || L.marks.racing ? g.vectorMap.pendingWork() : null, t = Math.round(performance.now());
      if (p) { (L.pending = L.pending || []).push([t, p.join(',')]); for (const k of p) (L.partDone = L.partDone || {})[k] = t; if (!p.length && !L.marks.streetDone) mark('streetDone'); if (p.length) delete L.marks.streetDone; }
    } catch { /* shape */ }
    // The wall and window pictures: no house is drawn before them.
    const tb = g.vectorMap?._threeBuildings;
    if (tb?.ready) { mark('facadesReady'); L.atlas = tb.atlasSource; }
    if (!L.marks.racing) return;
    const v = g.vectorMap, og = v?._ownGround;
    try { if (og && og.pending?.size === 0) mark('groundIdle'); } catch { /* shape */ }
  }, 50);
};
async function once(browser, label) {
  const ctx = await browser.newContext({ ...ctxOpts, ignoreHTTPSErrors: false });
  await ctx.addInitScript(init);
  let page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  const go = async () => { await ctx.request.get(`${origin}/__reset?mbps=${opt('mbps', '50')}&rtt=${opt('rtt', '30')}`, { ignoreHTTPSErrors: true }); await page.goto(url, { waitUntil: 'commit' }); };
  if (has('warm')) { await go(); await page.waitForFunction(() => window.__lab?.marks.racing, null, { timeout: 180000 }); await page.waitForTimeout(8000); await page.close(); page = await ctx.newPage(); }
  const cdp = await ctx.newCDPSession(page);
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  // A trace, not Profiler: it samples the workers too, and shows the native tasks a CPU profile calls "(program)".
  if (has('profile')) await browser.startTracing(page, { path: path.join(out, `${label}.trace.json`), screenshots: false, categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-v8.cpu_profiler', 'v8', 'blink.user_timing', '__metadata'] });
  const t0 = Date.now(); await go();
  let n = 0, racingAt = 0;
  const after = Number(opt('after', '0')) * 1000;
  while (Date.now() - t0 < secs * 1000) {
    await page.waitForTimeout(500);
    if (has('shots') && n++ % 2 === 0) await page.screenshot({ path: path.join(out, `${label}-${String(Date.now() - t0).padStart(6, '0')}.jpg`), type: 'jpeg', quality: 70, timeout: 8000 }).catch(() => {});
    const done = await page.evaluate(() => window.__lab?.marks.racing).catch(() => 0);
    if (done && !racingAt) racingAt = Date.now();
    if (racingAt && Date.now() - racingAt >= after) break;
  }
  const lab = await page.evaluate(() => ({ ...window.__lab, steps: window.__canalRecallLoadSteps, paint: performance.getEntriesByType('paint').map(e => [e.name, Math.round(e.startTime)]), census: window.canalRecallGame?.vectorMap?.lastStartCensus, hold: window.canalRecallGame?._lastHold, ground: window.canalRecallGame?.vectorMap?._ownGround?.startup }));
  if (has('profile')) await browser.stopTracing();
  const log = await (await ctx.request.get(`${origin}/__log`, { ignoreHTTPSErrors: true })).json();
  await ctx.close();
  const racing = lab.marks.racing ?? Infinity, by = {}, seen = new Map();
  for (const e of log) { if (e.at > racing) continue; const k = kindOf(e.url), b = by[k] ??= { n: 0, kB: 0 }; b.n++; b.kB += e.bytes / 1024; seen.set(e.url, (seen.get(e.url) || 0) + 1); }
  for (const b of Object.values(by)) b.kB = Math.round(b.kB);
  const long = lab.long.filter(([s]) => s < racing);
  const pend = []; for (const [t, p] of lab.pending ?? []) if (!pend.length || pend.at(-1)[1] !== p) pend.push([t, p]);
  const r = { label, pend, partDone: lab.partDone, paint: Object.fromEntries(lab.paint), marks: lab.marks, steps: lab.steps, longMs: long.reduce((s, [, d]) => s + d, 0), longTop: [...long].sort((a, b) => b[1] - a[1]).slice(0, 8), before: by, kBTotal: Math.round(log.filter(e => e.at <= racing).reduce((s, e) => s + e.bytes, 0) / 1024), requests: log.filter(e => e.at <= racing).length, repeats: [...seen].filter(([, c]) => c > 1).length, errors };
  fs.writeFileSync(path.join(out, `${label}.json`), JSON.stringify({ ...r, lab, log }, null, 1));
  return r;
}
// The cloud image ships one Chromium at a fixed path; PW_CHROME overrides it.
const chrome = process.env.PW_CHROME || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : '');
const browser = await chromium.launch({ headless: !has('gpu'), ...(chrome ? { executablePath: chrome } : {}), args: [...(has('gpu') ? [] : has('null-gpu') ? ['--use-gl=angle', '--use-angle=null'] : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']), '--ignore-gpu-blocklist', `--ignore-certificate-errors-spki-list=${spki}`, '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', '--no-proxy-server'] });
const all = [];
for (let i = 0; i < Number(opt('runs', '1')); i++) { const r = await once(browser, `${opt('label', device)}-${i}`); all.push(r); console.log(JSON.stringify(r)); }
if (all.length > 1) { const med = f => { const v = all.map(f).filter(Number.isFinite).sort((a, b) => a - b); return v[v.length >> 1]; }; console.log('median', JSON.stringify({ fcp: med(r => r.paint['first-contentful-paint']), gameBuilt: med(r => r.marks.gameBuilt), racing: med(r => r.marks.racing), longMs: med(r => r.longMs), kB: med(r => r.kBTotal) })); }
await browser.close();
