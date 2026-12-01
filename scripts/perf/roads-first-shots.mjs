// Roads-first start shots (lane roads-first 2026-11-30, David: "I really want us to page in the road faster"; "roads take a
// while to pop in and I see water first"). A cold Free Ride load at the default spawn, the chase camera (or --aerial
// <zoom multiplier>, set at the reveal), screenshots at fixed times after the reveal, and the roads sampler's rows (the
// same sampler as free-ride-hitches.mjs, freeRideHitches.ts roadsSummary). Run it with and without the flag under test
// (--qs 'roadsFirst=0'), interleaved, for comparable before/after frames at the same pose and time after load.
//
//   PORT=4487 node scripts/perf/roads-first-shots.mjs <outdir> <label> [--qs 'a=1'] [--aerial 0.12] [--teleport lat,lng,lat2,lng2] [--at 500,1000,2000,3000] [--dpr 2] [--w 1512] [--h 900] [--zoom 1.43] [--tilt 15]
// Timing numbers: CANAL_PW_TIMING=1 /tmp/canal-pw.sh node scripts/perf/roads-first-shots.mjs ...
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { roadsSummary } from './freeRideHitches.ts';

const argv = process.argv.slice(2);
const [outDir, label] = argv;
if (!outDir || !label) { console.error('usage: roads-first-shots.mjs <outdir> <label> [options]'); process.exit(2); }
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const DPR = Number(opt('dpr', '2')), W = Number(opt('w', '1512')), H = Number(opt('h', '900'));
const AERIAL = opt('aerial', null) == null ? null : Number(opt('aerial'));
const AT = opt('at', '500,1000,2000,3000,5000').split(',').map(Number);
const origin = process.env.ORIGIN || `http://127.0.0.1:${process.env.PORT || 4487}`;
setTimeout(() => { console.error('watchdog: giving up'); process.exit(3); }, 300_000).unref();
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] });
const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR });
// No context.route: a routed context runs with the HTTP cache off (playwright-route-disables-cache); analytics are blocked by the qs.
const sampler = fs.readFileSync(new URL('./roads-sampler.js', import.meta.url), 'utf8');
await context.addInitScript(`${sampler}\n;(${(aerial => {
  let s = 0x5eed1234; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
  try { const k = 'canalRecall.preferences.v1', p = JSON.parse(localStorage.getItem(k) || '{}'); localStorage.setItem(k, JSON.stringify({ ...p, travelMode: 'car' })); } catch { /* storage off */ }
  // From the air: the camera zoom set as soon as the ride is revealed (the harness's --aerial), before any shot.
  if (aerial != null) { const id = setInterval(() => { const g = window.canalRecallGame; if (g?.state === 4 && g.freeRide && g.camera && !g.camera.introOverview) { g.camera.zoom = aerial; window.__roads.aerialAt = performance.now(); clearInterval(id); } }, 20); }
}).toString()})(${JSON.stringify(AERIAL)});`);
const page = await context.newPage();
const errors = [];
page.on('pageerror', e => errors.push(String(e).slice(0, 300)));
const qs = `?ride=free&travel=car&engine=own&noAnalytics=1${opt('qs', '') ? `&${opt('qs', '').replace(/^[?&]/, '')}` : ''}`;
await page.goto(`${origin}${process.env.GAME_PATH ?? '/canal-drive/'}${qs}`, { waitUntil: 'commit' });
await page.waitForFunction(() => window.__roads?.reveal != null, null, { timeout: 240_000, polling: 50 });
let reveal = await page.evaluate(() => window.__roads.reveal);
// --zoom m / --tilt deg (lane load-stretch 2026-12-01): David's street pose (free-ride-hitches.mjs --real: zoom
// multiplier 1.43, tilt +15), set at the reveal, before any shot.
const ZOOM = opt('zoom', null), TILT = opt('tilt', null);
if (ZOOM != null || TILT != null) await page.evaluate(([z, t]) => { const g = window.canalRecallGame; if (z != null) g.camera.zoom = z; if (t != null) g.vectorMap.setCameraTilt?.(t); }, [ZOOM == null ? null : Number(ZOOM), TILT == null ? null : Number(TILT)]);
// --teleport lat,lng[,lat2,lng2]: after the start has settled (6 s), the rider jumps to a cold spot (heading at the
// second point, as free-ride-hitches.mjs places it); shot times then count from the jump.
const TP = opt('teleport', null)?.split(',').map(Number) ?? null;
const kind = TP ? (AERIAL != null ? 'jumpair' : 'jump') : AERIAL != null ? 'aerial' : 'start';
if (TP) {
  await page.waitForTimeout(6000);
  reveal = await page.evaluate(([a, b, aerial]) => {
    const g = window.canalRecallGame, l = g.osmLoader, p = l.latLngToWorld(a[0], a[1]), q = l.latLngToWorld(b[0], b[1]);
    g._quizFreezesRide = () => false; g.player.handleInput = () => {};
    window.__roads.teleports.push(performance.now());
    g.player.x = p.x; g.player.y = p.y; g.player.angle = Math.atan2(q.y - p.y, q.x - p.x);
    g.player.update = function () { this.speed = 0; this.vx = 0; this.vy = 0; };
    g.camera.viewMode = 'chase'; g.camera.resetForRide?.(g.player);
    if (aerial != null) g.camera.zoom = aerial;
    return performance.now();
  }, [[TP[0], TP[1]], [TP[2] ?? TP[0] + 0.001, TP[3] ?? TP[1]], AERIAL]);
}
const shots = [];
for (const at of AT) {
  const wait = await page.evaluate(([r, a]) => r + a - performance.now(), [reveal, at]);
  if (wait > 0) await page.waitForTimeout(wait);
  const t = await page.evaluate(() => performance.now());
  const file = path.join(outDir, `${label}-${kind}-${String(at).padStart(5, '0')}ms.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 82 });
  shots.push({ at, tookAt: Math.round(t - reveal), file });
}
await page.waitForTimeout(Math.max(0, 8000 - AT[AT.length - 1]));
const cap = await page.evaluate(() => { const og = window.canalRecallGame?.vectorMap?._ownGround, s = og?.startup ?? {}; return { ...window.__roads, startup: { loadAt: s.loadAt, storeReadyAt: s.storeReadyAt, workerPostedAt: s.workerPostedAt, workerReadyAt: s.workerReadyAt, prefetchAt: s.prefetchAt, firstInstallAt: s.firstInstallAt }, cells: s.cells ?? [], roadsFirst: og?.roadsFirstStats?.() ?? null }; });
const summary = roadsSummary(cap);
const out = { label, qs, kind, aerial: AERIAL, reveal: Math.round(reveal), shots, summary, roadsFirst: cap.roadsFirst, errors: errors.slice(0, 5) };
fs.writeFileSync(path.join(outDir, `${label}-${kind}.json`), JSON.stringify({ ...out, rows: cap.rows, cells: cap.cells }, null, 0));
console.log(JSON.stringify(out, null, 1));
await browser.close();
