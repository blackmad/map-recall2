// Free-ride hitches (lane r25-f, 2026-11-29). David, live build 78cb35a, desktop Chrome on his Mac, chase camera, Free
// Ride north on Ferdinand Bolstraat near Ceintuurbaan: "even at this lower rez, right now, I'm getting major frame
// hitches". desktop-power.mjs's warm rails route (Geldersekade <-> Nieuwmarkt) read 0 frames over 33 ms. This rides a
// route that enters COLD areas, at David's settings, and says what happened in every slow frame.
//
// Headless Chrome on the Mac GPU (ANGLE Metal), dpr 2, 1512 x 900, rAF paced to 120 Hz in the page (desktop-power's
// pump), `?ride=free`, the chase camera, the rider teleported to the route's start, the world settled there, then on
// rails at a steady speed (default the bike's own top speed) through the waypoints (road-network routes between them).
// For every animation-frame interval over --hitch ms (25) it records what overlapped it:
//   - the own engine's frame phases (`?framePhases=1`, every frame's phases, not only the worst 12);
//   - long-animation-frame entries (scripts by source and function);
//   - main-thread worker `message` handlers over 2 ms (cell / chunk / ground installs land there), by message kind;
//   - pixel-ratio changes (FrameHost.setPixelRatio), detail-notch steps (__canalPerf.notchHistory), landmark arrivals;
//   - with ?glCounters=1 (default on; --no-gl leaves it off): shader compiles / program links and large uploads, by owner;
//   - with --calls: the streaming participants' method calls over 1.5 ms (baked.refreshShellBases, buildings.setFeatures ...);
//   - with --trace: the CDP trace's main-thread GC, long tasks and GPU-process tasks over 2 ms (clock-synced).
// Each hitch gets one cause (the first that fits): pixel-ratio step, notch step, shader compile, GC, worker install
// <kind>, phase <name>, script <fn>, gpu <task>, else unattributed; the summary counts hitches per minute and ms by cause.
//
//   PORT=4831 node scripts/perf/free-ride-hitches.mjs <out.json> [--route pijp|kinker|pijp-kinker|centre] [--speed max|<px/s>]
//     [--dpr 2] [--w 1512] [--h 900] [--hz 120] [--hitch 25] [--settle 60] [--max 240] [--qs 'a=1'] [--cpu 4] [--aerial] [--aerial-zoom 0.12] [--no-gl] [--trace] [--calls] [--raw] [--profile (CPU profile of the ride, <out>.cpuprofile)]
//     [--tilt 20 | --tilt 0,20 [--tilt-period 4]] [--zoom 1.43]
//     [--mem [--kit-hz 4]]
//     [--legacy-pose] [--from-spawn] [--stops 45:5] [--tree-probe] [--dumps <dir>]
// Default pose (since lane real-pose-ranking 2026-11-30; `--real` before): David's recorded ride (see REAL below): ride5
// path from the spawn, landing included, his window and camera pose. --legacy-pose rides the pose every figure before
// 2026-11-30 was taken at (pijp-kinker, teleport + settle, chase pitch 60 at zoom 0.65, 1512 x 900).
// Every recorder poll also saves the in-game dump (`__canalHitch.dump(20)`, the H key's format) to --dumps (default
// <out>.dumps/), so `decode-hitch-dump.ts <dir>/*.txt --union` reads the harness exactly as David's presses are read.
// log.reach: arrival work (landmark/chunk add, parse, level, chunk stage/install, baked/far install) and GLB bytes by
// distance from the eye at the time (freeRideHitches.ts reachSummary), with the landmark reach in force; to compare
// reaches, add the game's own flag: --qs landmarkReach=1000.
// It logs log.treeFromLoad / treeRide / treeWindows (tree-rebuild marks by id from page load, as his dumps are read),
// treeTop (largest tree marks), treeResident (placed trees, instances, zoom, pitch), treeZoomCrossings (z18) and
// treeProbe (every cells sync and idle slice, below the recorder's 0.5 ms store threshold too).
// --tilt (lane hitch-aerial-trees 2026-11-30): the chase camera's tilt (vectorMap.setCameraTilt, degrees above the chase
// pitch; the in-game tilt keys) for the ride. One value holds it (20: the chase eye at ~70 deg, from the air: David's
// ride 3 was 96 % aerial); a list cycles through it every --tilt-period s (0,20 crosses the aerial threshold back and
// forth). Every frame's drawn tree crowns and the aerial flag are logged: log.trees.vanishes lists the frames where the
// drawn crowns fell under 2 % of the frame before (freeRideHitches.ts treeVanishes), log.trees.aerialShare the air.
// --mem (2026-12-25, pages that crash): once a second from page load one JSON line to <out>.mem.ndjson, written at once so a crash
// leaves it: the page's and every worker's JS heap and array buffers, three.js's geometry and texture counts, the shop rooms' stats
// (roomKit/layer.ts) and the sizes of this harness's own logs. --kit-hz N lets the shop rooms update at most N times a second.
// ORIGIN=https://rideamsterdam.nl GAME_PATH=/ride measures the deployed game. BUNDLES_DIR=<dir> serves *.bundle.js from a
// scratch build. Timing numbers: run it in the exclusive slot (CANAL_PW_TIMING=1 /tmp/canal-pw.sh node ...).
import { chromium } from 'playwright';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { modelArrivals, poseIsReal, placeOfMark, reachSummary, aerialShare, aerialShareRows, crossings, durationStats, groundArrivalSummary, groundStartSummary, markStats, residentSummary, roadsSummary, summariseHitches, treeMarksByWindow, treeResident, treeVanishes } from './freeRideHitches.ts';
import { classifyHitches } from '../../src/canalRecall/engine/hitchClassify.ts';

const argv = process.argv.slice(2);
const out = argv[0];
if (!out || out.startsWith('--')) { console.error('usage: free-ride-hitches.mjs <out.json> [options]'); process.exit(2); }
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const has = k => argv.includes(`--${k}`);
// --real (alias --trees-like-david; lane harness-real-trees 2026-11-30): ride the way David's recorded rides do, so the
// tree load his dumps show is reproduced: his ride 5 path (route `ride5`), from the Free Ride spawn with no teleport and
// no settle wait (the start-of-ride landing and the first cell hand-off are measured, from page load), his window
// (1352 x 761 at dpr 2), his cruise (v 88 m/s game = 264 px/s) with a short stop every 45 s, and his camera: the
// street-level chase pose, pitch 75 (tilt +15, the maximum) at zoom multiplier 1.43, the eye ~25 m up and ~99 m behind
// the view centre. That pose is what makes his tree load: the view reaches the horizon, so ~6x the trees are placed
// (pitch 60 at zoom 0.65, the default the harness rode before, holds ~800). Each piece is its own option too
// (--from-spawn, --stops 45:5, --route ride5, --w/--h, --speed, --max, --tilt, --zoom); an explicit option wins over
// the default. With --legacy-pose nothing changes from the harness before 2026-11-30, so older runs stay comparable.
// Since lane real-pose-ranking (2026-11-30) this pose is the default; --legacy-pose turns it off (freeRideHitches.ts poseIsReal).
let REAL;
try { REAL = poseIsReal(argv); } catch (e) { console.error(String(e.message ?? e)); process.exit(2); }
const optR = (k, real, d) => opt(k, REAL ? real : d);
const FROM_SPAWN = REAL || has('from-spawn') || has('cold-start');
const COLD_START = has('cold-start');
const VIEW_MODE = opt('view', null);
// --zoom m: the chase camera's zoom multiplier (game.camera.zoom, the mouse-wheel zoom) from the start of riding. David's
// dumps put the eye ~75-100 m (horizontal) from the view centre (eye swing over the bearing while parked, recorder ex/ey);
// log.treeSamples[].eyeM is the same reading here. Rides 5, 4 and 2 read 99, 74 and 92 m, flat through each ride (no wheel
// zoom); with pitch 75, 99 m is zoom multiplier 1.43 (map zoom 19.0), which --real takes.
const CAM_ZOOM = optR('zoom', '1.43', null) != null ? Number(optR('zoom', '1.43', null)) : null;
const STOPS = optR('stops', '45:5', null)?.split(':').map(Number) ?? null;
const DPR = Number(opt('dpr', '2')), W = Number(optR('w', '1352', '1512')), H = Number(optR('h', '761', '900')), HZ = Number(opt('hz', '120'));
const HITCH = Number(opt('hitch', '25')), SETTLE = Number(opt('settle', '60')), MAX = Number(optR('max', '330', '240'));
const GL = !has('no-gl'), TRACE = has('trace'), CALLS = has('calls');
// --threads (lane real-pose-ranking 2026-11-30, David's ride 7: the load stretch is the worst, steal p90 9.9 ms with
// every lane paused): a CDP trace from before page load that keeps only each renderer/GPU thread's top-level task time
// in 250 ms bins (log.threads: main, every DedicatedWorker, GPU), so worker busy time can be set against the recorder's
// main-thread steal. Not with --trace (one trace per target).
const THREADS = has('threads');
if (THREADS && TRACE) { console.error('--threads and --trace cannot be combined'); process.exit(2); }
const origin = process.env.ORIGIN || `http://127.0.0.1:${process.env.PORT || 4831}`;
const T0 = Date.now(), say = m => console.error(`[${((Date.now() - T0) / 1000).toFixed(0)}s] ${m}`);
setTimeout(() => { console.error('watchdog: giving up'); process.exit(3); }, Number(opt('watchdog', '900')) * 1000).unref();
const la = () => os.loadavg().map(v => +v.toFixed(1));

// Waypoints [lat, lng] (streets-routing.json junctions). pijp: Ferdinand Bolstraat from Stadhouderskade south past Albert
// Cuypstraat and Ceintuurbaan to its end, back north to Ceintuurbaan (David's direction), Ceintuurbaan east, Van
// Woustraat north to Stadhouderskade. kinker: Kinkerstraat east to west. pijp-kinker: both, joined by the road network.
const ROUTES = {
  pijp: [[52.357978, 4.890836], [52.354966, 4.890347], [52.35279, 4.891131], [52.348265, 4.891382], [52.35279, 4.891131], [52.354893, 4.901126], [52.357865, 4.899282]],
  kinker: [[52.368422, 4.876731], [52.366, 4.869], [52.364575, 4.860126]],
};
ROUTES['pijp-kinker'] = [...ROUTES.pijp, ...ROUTES.kinker];
// centre (lane hitch-tiles-publish 2026-11-30): David's dumps ride from the default Free Ride spawn in the centre and hold
// ~20-36 k resident buildings; the cold routes above hold ~3 k. Dam, Westermarkt, Leidseplein, Rembrandtplein,
// Waterlooplein, Nieuwmarkt, Centraal, Dam: the canal belt and the old centre, crossing the z14 tiles the centre spans.
ROUTES.centre = [[52.37306, 4.89263], [52.37466, 4.88382], [52.36413, 4.88262], [52.36626, 4.89660], [52.36752, 4.90250], [52.37272, 4.90032], [52.37791, 4.89950], [52.37306, 4.89263]];
// ride5 (lane harness-real-trees 2026-11-30): David's fifth recorded ride (dumps 0cfa1e9e..b19b73c7, the recorder's eye
// positions every ~3 s while moving, backtracks from camera swings dropped): Kattenburg, Plantage, Oost, the Amstel, the
// Pijp, Zuid, Hoofddorpplein, Overtoomse Veld; cold, tree-lined streets the whole way. With --from-spawn the first leg
// runs from wherever the spawn put the rider.
ROUTES.ride5 = [[52.37476, 4.91202], [52.37218, 4.91070], [52.37194, 4.90989], [52.37179, 4.91806], [52.36998, 4.91297], [52.36895, 4.90911],
  [52.36732, 4.90936], [52.36640, 4.91211], [52.36515, 4.91537], [52.36386, 4.91860], [52.36182, 4.91780], [52.36131, 4.91434], [52.36041, 4.91084],
  [52.35955, 4.90736], [52.35790, 4.88944], [52.35601, 4.89054], [52.34609, 4.86813], [52.34662, 4.86585], [52.34775, 4.86259], [52.34861, 4.85499],
  [52.35042, 4.85465], [52.35085, 4.85133], [52.35875, 4.84136], [52.35975, 4.83887]];
// vondel (lane ground-tears-20261218): Vossiusstraat by the Vondelpark through the Museumkwartier and back west, four
// ground cells, for the seam-skirts A/B (`--qs seamSkirts=0`).
ROUTES.vondel = [[52.35952, 4.87576], [52.35800, 4.87900], [52.36150, 4.88350], [52.36300, 4.87700], [52.36000, 4.86800]];
const routeName = optR('route', 'ride5', 'pijp-kinker'), WAYPOINTS = ROUTES[routeName];
if (!WAYPOINTS) { console.error(`unknown route ${routeName}`); process.exit(2); }
const qsExtra = opt('qs', '');
// --aerial (lane hitch-aerial-ground 2026-11-30): ride zoomed out to the air (rendererShared/aerialView.ts), as David's
// third H ride (97 % of its frames had the recorder's aerial flag). The camera's zoom multiplier: 0.15 and below read
// aerial at 1512 x 900 (0.2 did not); log.aerialShare says what share of the ride's rows actually were.
const AERIAL = has('aerial') ? Number(opt('aerial-zoom', '0.12')) : null;
const TILTS = optR('tilt', '15', null)?.split(',').map(Number) ?? null, TILT_PERIOD_S = Number(opt('tilt-period', '4'));
const log = { at: new Date().toISOString(), aerialZoom: AERIAL, tilt: TILTS, tiltPeriodS: TILTS && TILTS.length > 1 ? TILT_PERIOD_S : null, origin, gamePath: process.env.GAME_PATH ?? '/canal-drive/', route: routeName, real: REAL, fromSpawn: FROM_SPAWN, stops: STOPS, camZoom: CAM_ZOOM, dpr: DPR, viewport: [W, H], hz: HZ, hitchMs: HITCH, gl: GL, trace: TRACE, calls: CALLS, qs: qsExtra, bundles: process.env.BUNDLES_DIR ?? null, loadAtStart: la() };

// PW_CHROME=<path> PW_ANGLE=null: a machine without a graphics card (drawing costs nothing; only the main thread's own work is real).
const args = [`--use-angle=${process.env.PW_ANGLE || 'metal'}`, ...(process.env.PW_ANGLE ? ['--use-gl=angle', '--no-sandbox', ...(process.env.LAB === '1' ? [] : ['--ignore-certificate-errors'])] : []), '--ignore-gpu-blocklist', '--enable-gpu', '--enable-precise-memory-info'];
// LAB=1: ORIGIN is load-lab/server.mjs, and the browser keeps files as a player's does (a bypassed certificate or a routed page keeps none).
const LAB = process.env.LAB === '1';
if (LAB) args.push(`--ignore-certificate-errors-spki-list=${fs.readFileSync(path.join(os.tmpdir(), 'load-lab/spki'), 'utf8')}`, '--host-resolver-rules=MAP *.sentry.io ~NOTFOUND,MAP *.google-analytics.com ~NOTFOUND,MAP *.googletagmanager.com ~NOTFOUND');
if (HZ > 0) args.push('--disable-gpu-vsync', '--disable-frame-rate-limit');
const browser = await chromium.launch({ headless: true, executablePath: process.env.PW_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args });
const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR });
if (!LAB) await context.route(/ingest\.(us\.)?sentry\.io|google-analytics|googletagmanager/, r => r.fulfill({ status: 200, body: '{}' }));
if (process.env.BUNDLES_DIR) await context.route(/\/canal-drive\/js\/([\w-]+\.bundle\.js)(\?.*)?$/, route => {
  const file = path.join(process.env.BUNDLES_DIR, /\/([\w-]+\.bundle\.js)/.exec(route.request().url())[1]);
  return fs.existsSync(file) ? route.fulfill({ body: fs.readFileSync(file), contentType: 'application/javascript' }) : route.continue();
});
// The roads sampler (roads-sampler.js, freeRideHitches.ts roadsSummary): page-clock rows from navigation.
await context.addInitScript({ path: new URL('./roads-sampler.js', import.meta.url).pathname });
// NO_DRAW=1: draws do nothing (no-draw.js), so a machine without a graphics card streams and builds at a fair speed; frame times mean nothing then.
if (process.env.NO_DRAW === '1') await context.addInitScript({ path: new URL('./no-draw.js', import.meta.url).pathname });
await context.addInitScript(({ hz }) => {
  let s = 0x5eed1234; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
  try { const k = 'canalRecall.preferences.v1', p = JSON.parse(localStorage.getItem(k) || '{}'); localStorage.setItem(k, JSON.stringify({ ...p, travelMode: 'car' })); } catch { /* storage off */ }
  if (hz > 0) {
    // desktop-power.mjs's vsync clock on timers (a ProMotion display at `hz`); a late frame skips the vsyncs it missed.
    const period = 1000 / hz;
    let queue = new Map(), next = 1, armed = false, tick = 0;
    const fire = () => {
      armed = false;
      const now = performance.now();
      tick = Math.max(tick + period, now);
      const q = queue; queue = new Map();
      for (const cb of q.values()) { try { cb(tick); } catch (e) { setTimeout(() => { throw e; }); } }
      if (queue.size) arm();
    };
    const arm = () => {
      if (armed) return; armed = true;
      const now = performance.now();
      let at = tick + period; while (at < now) at += period;
      setTimeout(fire, Math.max(0, at - now - 0.3));
    };
    window.requestAnimationFrame = cb => { const id = next++; queue.set(id, cb); arm(); return id; };
    window.cancelAnimationFrame = id => { queue.delete(id); };
  }
  window.__canalRecallLandmarkRequests = [];
  const R = window.__hz = { on: false, phases: [], loaf: [], worker: [], pr: [], landmarks: [], res: [] };
  // Main-thread worker message handlers: the installs that follow a worker's build.
  const kindOf = d => { try { return String(d?.type ?? d?.kind ?? d?.mode ?? (d && typeof d === 'object' ? Object.keys(d).slice(0, 2).join(',') : typeof d)); } catch { return '?'; } };
  const timed = fn => function (ev) {
    if (!R.on) return fn.call(this, ev);
    const t = performance.now();
    try { return fn.call(this, ev); } finally { const ms = performance.now() - t; if (ms > 2) R.worker.push({ t, ms, kind: kindOf(ev?.data), url: (this.__url || '').split('/').pop() }); }
  };
  const OrigWorker = window.Worker;
  window.__workersMade = [];
  window.Worker = function (url, o) { const w = new OrigWorker(url, o); w.__url = String(url); window.__workersMade.push({ t: performance.now(), url: String(url).split('/').pop().replace(/\?.*/, '') }); return w; };
  window.Worker.prototype = OrigWorker.prototype;
  // Jobs sent to each kind of worker so far, by worker file, mode and the key's prefix (--mem writes them out).
  const post = OrigWorker.prototype.postMessage; window.__workerJobs = {}; window.__workerKeys = [];
  OrigWorker.prototype.postMessage = function (d, ...rest) {
    const k = `${(this.__url || '').split('/').pop().replace(/[?#].*/, '')}:${kindOf(d?.key ? { type: `${d.mode ?? d.special ?? 'walls'}/${String(d.key).split(':')[0].slice(0, 12)}` } : d)}`;
    window.__workerJobs[k] = (window.__workerJobs[k] ?? 0) + 1;
    if (d?.features) { let h = 0; for (const f of d.features) for (const c of String(f.properties.id)) h = (h * 31 + c.charCodeAt(0)) | 0; let g = 0; for (const f of d.contextFeatures ?? []) for (const c of String(f.properties.id)) g = (g * 31 + c.charCodeAt(0)) | 0; window.__workerKeys.push([Math.round(performance.now()), d.key, d.gen, d.features.length, d.contextFeatures?.length ?? 0, h, g]); }
    return post.call(this, d, ...rest);
  };
  const ael = OrigWorker.prototype.addEventListener;
  const wrapped = new WeakMap();
  OrigWorker.prototype.addEventListener = function (type, fn, ...rest) {
    if (type === 'message' && typeof fn === 'function') { let w = wrapped.get(fn); if (!w) { w = timed(fn); wrapped.set(fn, w); } return ael.call(this, type, w, ...rest); }
    return ael.call(this, type, fn, ...rest);
  };
  const rel = OrigWorker.prototype.removeEventListener;
  OrigWorker.prototype.removeEventListener = function (type, fn, ...rest) { return rel.call(this, type, (type === 'message' && wrapped.get(fn)) || fn, ...rest); };
  const desc = Object.getOwnPropertyDescriptor(OrigWorker.prototype, 'onmessage');
  if (desc?.set) Object.defineProperty(OrigWorker.prototype, 'onmessage', { configurable: true, get() { return desc.get.call(this); }, set(fn) { desc.set.call(this, typeof fn === 'function' ? timed(fn) : fn); } });
  try {
    new PerformanceObserver(l => { if (R.on) for (const e of l.getEntries()) R.loaf.push({ t: e.startTime, ms: e.duration, blocking: e.blockingDuration, render: e.renderStart ? e.startTime + e.duration - e.renderStart : 0, scripts: (e.scripts || []).filter(x => x.duration > 2).map(x => ({ ms: Math.round(x.duration), inv: x.invokerType, fn: `${x.sourceFunctionName || '(anon)'} ${String(x.sourceURL || '').split('/').pop().replace(/\?.*/, '')}`, invoker: String(x.invoker || '').slice(0, 80) })) }); }).observe({ type: 'long-animation-frame', buffered: false });
  } catch { /* no LoAF */ }
  try { new PerformanceObserver(l => { if (R.on) for (const e of l.getEntries()) R.res.push({ t: e.responseEnd, start: e.startTime, name: e.name.replace(/^https?:\/\/[^/]+/, '').slice(0, 140), kb: Math.round((e.transferSize || e.encodedBodySize || 0) / 1024) }); }).observe({ type: 'resource', buffered: false }); } catch { /* none */ }
  // Every frame's phases (framePhases.ts keeps only the worst 12): wrap the recorder's end().
  const hook = setInterval(() => {
    const rec = globalThis.__canalRecallFramePhaseRecorder;
    if (!rec) return;
    clearInterval(hook);
    const end = rec.end.bind(rec);
    rec.end = ms => { if (R.on && ms > 6) R.phases.push({ t: performance.now(), ms, phases: { ...rec.current } }); return end(ms); };
  }, 20);
}, { hz: HZ });

const page = await context.newPage();
const errors = [];
page.on('pageerror', e => errors.push(String(e).slice(0, 300)));
page.on('console', m => { const t = m.text(); if (/detail budget step|quality tier re-probe|governor/i.test(t)) log.consoleSteps = [...(log.consoleSteps ?? []), { at: (Date.now() - T0) / 1000, t: t.slice(0, 200) }]; });
const cdp = await context.newCDPSession(page);

// --mem: see the header. Workers answer through the page's own session (Target messages), as Playwright gives them none.
const MEM = has('mem'), KIT_HZ = Number(opt('kit-hz', '0'));
let memTimer = null;
page.on('crash', () => { say('PAGE CRASHED'); if (MEM) fs.appendFileSync(`${out}.mem.ndjson`, `${JSON.stringify({ at: (Date.now() - T0) / 1000, crashed: true })}\n`); });
if (MEM) {
  const file = `${out}.mem.ndjson`, workers = new Map(), waiting = new Map(), mb = v => +(v / 1048576).toFixed(1); let id = 0, busy = false;
  fs.writeFileSync(file, '');
  cdp.on('Target.attachedToTarget', e => { if (e.targetInfo.type === 'worker') workers.set(e.sessionId, e.targetInfo.url.split('/').pop().replace(/[?#].*/, '').slice(0, 40)); });
  cdp.on('Target.detachedFromTarget', e => workers.delete(e.sessionId));
  cdp.on('Target.receivedMessageFromTarget', e => { const m = JSON.parse(e.message); waiting.get(m.id)?.(m.result); waiting.delete(m.id); });
  await cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false });
  const heapOf = u => u ? { used: mb(u.usedSize), total: mb(u.totalSize), backing: mb(u.backingStorageSize ?? 0), embedder: mb(u.embedderHeapUsedSize ?? 0) } : null;
  const workerHeap = sessionId => new Promise(done => { const n = ++id; waiting.set(n, done); setTimeout(() => { waiting.delete(n); done(null); }, 900); cdp.send('Target.sendMessageToTarget', { sessionId, message: JSON.stringify({ id: n, method: 'Runtime.getHeapUsage' }) }).catch(() => done(null)); });
  memTimer = setInterval(async () => {
    if (busy) return; busy = true;
    try {
      const [main, inPage, ...ws] = await Promise.all([
        cdp.send('Runtime.getHeapUsage'),
        page.evaluate(hz => {
          const v = window.canalRecallGame?.vectorMap, info = v?.host?.renderer?.info, kit = v?._threeBuildings?.roomKit, H = window.__hz ?? {};
          if (kit && hz && !kit.__slowed) { kit.__slowed = true; const update = kit.update.bind(kit); let at = -Infinity; kit.update = (...a) => { const now = performance.now(); if (now - at < 1000 / hz) return; at = now; update(...a); }; }
          return { t: Math.round(performance.now()), riddenM: Math.round((H.ridden ?? 0) / 3), geometries: info?.memory.geometries, textures: info?.memory.textures, programs: info?.programs?.length,
            kit: kit ? { ...kit.stats, batches: kit.batches.size, chunks: kit.rooms.size } : null,
            chunks: v?._threeBuildings?.chunks?.size, jobs: { ...window.__workerJobs }, keys: window.__workerKeys.splice(0), harness: Object.fromEntries(Object.entries(H).filter(([, a]) => Array.isArray(a)).map(([k, a]) => [k, a.length])) };
        }, KIT_HZ),
        ...[...workers].map(async ([s, name]) => ({ name, ...heapOf(await workerHeap(s)) }))]);
      fs.appendFileSync(file, `${JSON.stringify({ at: (Date.now() - T0) / 1000, main: heapOf(main), workers: ws, ...inPage })}\n`);
    } catch { /* between pages, or gone */ } finally { busy = false; }
  }, 1000);
}

// The in-page flight recorder (engine/hitchRecorder.ts, P-A): its rings hold ~68 s, so it is read every 15 s and merged.
const recorder = { rafs: [], marks: [], loaf: [], canary: [], heap: [], lastT: -Infinity, lastM: -Infinity, lastL: -Infinity, period: null, on: true };
const machineLoad = async () => { try { const r = await fetch(`${origin}/api/machine-load`); return r.ok ? await r.json() : null; } catch { return null; } };
const DUMPS = opt('dumps', out.replace(/\.json$/, '') + '.dumps');
fs.mkdirSync(DUMPS, { recursive: true });
let dumpN = 0;
const saveDump = async () => {
  const d = await page.evaluate(() => window.__canalHitch?.dump?.(20) ?? null).catch(() => null);
  if (typeof d === 'string' && d.startsWith('hr1:')) fs.writeFileSync(path.join(DUMPS, `${String(++dumpN).padStart(3, '0')}.txt`), d);
};
const pollRecorder = async () => {
  if (!recorder.on) return;
  await saveDump();
  const ev = await page.evaluate(() => window.__canalHitch?.evidence?.(20) ?? null).catch(() => null);
  if (!ev) { if (recorder.armed) recorder.on = false; return; }
  for (const r of ev.rafs) if (r.t > recorder.lastT) { recorder.rafs.push(r); recorder.lastT = r.t; }
  for (const m of ev.marks) if (m.t > recorder.lastM) recorder.marks.push(m);
  if (ev.marks.length) recorder.lastM = Math.max(recorder.lastM, ...ev.marks.map(m => m.t));
  for (const l of ev.loaf ?? []) if (l.t > recorder.lastL) recorder.loaf.push(l);
  if (ev.loaf?.length) recorder.lastL = Math.max(recorder.lastL, ...ev.loaf.map(l => l.t));
  for (const c of ev.canary ?? []) if (!recorder.canary.includes(c)) recorder.canary.push(c);
  recorder.period = ev.period ?? recorder.period;
};
const qs = `?ride=free&travel=car&framePhases=1${GL ? '&glCounters=1' : ''}${qsExtra ? `&${qsExtra.replace(/^[?&]/, '')}` : ''}`;
// --threads: per-thread top-level task ms in 250 ms bins from before load (see THREADS above).
const threadBins = new Map(), threadNames = new Map(); let threadSync = null, threadsDone = null;
if (THREADS) {
  cdp.on('Tracing.dataCollected', e => {
    for (const ev of e.value) {
      if (ev.ph === 'M' && ev.name === 'thread_name') { threadNames.set(`${ev.pid}:${ev.tid}`, ev.args?.name); continue; }
      if (ev.name === 'TimeStamp' && ev.args?.data?.message === 'hitch-sync') { threadSync = ev.ts / 1000; continue; }
      if (ev.ph !== 'X' || ev.dur == null || !String(ev.cat).includes('toplevel')) continue;
      const k = `${ev.pid}:${ev.tid}`; let bins = threadBins.get(k); if (!bins) threadBins.set(k, bins = new Map());
      // Split the task over the 250 ms bins it spans.
      let a = ev.ts / 1000; const b = a + ev.dur / 1000;
      while (a < b) { const bin = Math.floor(a / 250), end = Math.min(b, (bin + 1) * 250); bins.set(bin, (bins.get(bin) ?? 0) + end - a); a = end; }
    }
  });
  threadsDone = new Promise(r => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['toplevel', 'devtools.timeline'] } });
}
const tLoad = Date.now();
await page.goto(`${origin}${process.env.GAME_PATH ?? '/canal-drive/'}${qs}`, { waitUntil: 'commit' });
// --from-spawn: the recorder is read from page load (its rings hold ~68 s; read every 15 s), and the ride is armed as soon
// as Free Ride starts, the landing flight included; else the ride waits for the flight to end and the teleport below.
const earlyTimer = FROM_SPAWN ? setInterval(() => { void pollRecorder(); }, 15000) : null;
await page.waitForFunction(fromSpawn => { const g = window.canalRecallGame; return g?.state === 4 && g.freeRide && (fromSpawn || !g.camera || !g.camera.introOverview); }, FROM_SPAWN, { timeout: 240_000, polling: 250 });
if (earlyTimer) { clearInterval(earlyTimer); await pollRecorder(); }
log.rideStartS = (Date.now() - tLoad) / 1000;
// The ground's catch-up from the reveal (David 11-30: "roads take a while to pop in and I see water first"): every 100 ms
// for 30 s, the rider's cell and its wanted 3x3 installed, the cells asked; `teleport` stamps when the harness moved the rider.
await page.evaluate(() => {
  const S = window.__groundStart = { t0: performance.now(), rows: [], teleports: [] };
  const id = setInterval(() => {
    const og = window.canalRecallGame?.vectorMap?._ownGround, t = performance.now() - S.t0;
    if (t > 30000) { clearInterval(id); return; }
    try {
      if (!og?.centre || !og.ready) { S.rows.push([t, -1, -1, -1]); return; }
      const key = og.store.cellAt(og.centre[0], og.centre[1]), on = k => og.resident.has(k) && !og.fading.has(k);
      const block = og.store.constructor.neighbours(key).filter(k => og.wantedKeys?.has(k));
      S.rows.push([t, on(key) ? 1 : 0, block.filter(k => !on(k)).length, og.pending.size]);
    } catch { S.rows.push([t, -1, -1, -1]); }
  }, 100);
});
say(`free ride started after ${log.rideStartS} s`);

if (!FROM_SPAWN) {
// Teleport to the first waypoint, parked; the loader may rebuild its roads around the rider, so place again until it stops.
const place = () => page.evaluate(([a, b, aerial]) => {
  const g = window.canalRecallGame, l = g.osmLoader;
  const p = l.latLngToWorld(a[0], a[1]), q = l.latLngToWorld(b[0], b[1]);
  g._quizFreezesRide = () => false; g.player.handleInput = () => {};
  g.player.x = p.x; g.player.y = p.y; g.player.angle = Math.atan2(q.y - p.y, q.x - p.x);
  g.player.update = function () { this.speed = 0; this.vx = 0; this.vy = 0; };
  g.camera.viewMode = 'chase';
  g.camera.resetForRide?.(g.player);
  if (aerial != null) g.camera.zoom = aerial;
  return `${l._lastCenterLat},${l._lastCenterLng},${l._lastOffsetX},${l._lastOffsetY}`;
}, [WAYPOINTS[0], WAYPOINTS[1], AERIAL]);
const stampTeleport = () => page.evaluate(() => { window.__groundStart?.teleports.push(performance.now() - window.__groundStart.t0); window.__roads?.teleports.push(performance.now()); });
await stampTeleport();
let at = await place();
for (let r = 0; r < 5; r++) {
  await page.waitForTimeout(3000);
  const now = await page.evaluate(() => { const l = window.canalRecallGame.osmLoader; return `${l._lastCenterLat},${l._lastCenterLng},${l._lastOffsetX},${l._lastOffsetY}`; });
  if (now === at) break;
  await stampTeleport();
  at = await place();
}
const tSettle = Date.now();
await page.waitForFunction(() => { const s = window.canalRecallGame.vectorMap.worldSettled?.(); return !s || s.settled; }, null, { timeout: SETTLE * 1000, polling: 250 }).catch(() => say('start pose did not settle in time; riding anyway'));
log.startSettleS = (Date.now() - tSettle) / 1000;
await page.waitForTimeout(3000);
say(`start settled after ${log.startSettleS} s`);
} else {
  log.spawn = await page.evaluate(viewMode => { const g = window.canalRecallGame, l = g.osmLoader, p = g.player; g._quizFreezesRide = () => false; p.handleInput = () => {}; if (viewMode) g.camera.viewMode = viewMode; const ll = l.worldToLatLng?.(p.x, p.y) ?? null; return { viewMode: g.camera.viewMode, intro: !!g.camera.introOverview, zoom: g.camera.zoom, ll }; }, VIEW_MODE);
  say(`riding from the spawn: ${JSON.stringify(log.spawn)}`);
}

// Rails through the waypoints: the road network's route between consecutive ones, a straight line where it has none.
// --from-spawn: the first leg starts where the spawn put the rider, who stays parked until the landing flight ends and 3 s
// after (David's rides start moving a few seconds after the reveal). --stops a:b: a b-second stop every a seconds of riding.
// A road reload re-projects the world (osmLoader's centre and offset): the rails follow it (log.rails.reprojections).
log.rails = await page.evaluate(({ wps, speedOpt, fromSpawn, stops, zoom, viewMode }) => {
  const g = window.canalRecallGame, l = g.osmLoader, p = g.player;
  const pts = [];
  const legs = [];
  const ends = wps.map(w => l.latLngToWorld(w[0], w[1]));
  if (fromSpawn) ends.unshift({ x: p.x, y: p.y });
  for (let i = 0; i + 1 < ends.length; i++) {
    const a = ends[i], b = ends[i + 1];
    let r = null;
    try { r = g.track.findRoute(a, b); } catch (_) { r = null; }
    const ok = r && r.length >= 2;
    legs.push(ok ? r.length : 0);
    for (const q of ok ? r : [a, b]) { const last = pts[pts.length - 1]; if (!last || Math.hypot(q.x - last.x, q.y - last.y) > 0.5) pts.push({ x: q.x, y: q.y }); }
  }
  const cum = [0]; for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y));
  const total = cum[cum.length - 1];
  const v = speedOpt === 'max' ? (p.maxSpeed || 260) : Number(speedOpt);
  let along = 0, seg = 1;
  const R = window.__hz;
  R.ridden = 0; R.done = false; R.reprojections = 0; R.goAt = null; R.moving = 0;
  // The world frame the rails were built in; a change re-projects every point (game world -> lng/lat -> world).
  const frame = () => [l._lastCenterLat, l._lastCenterLng, l._lastOffsetX, l._lastOffsetY];
  let built = frame();
  const reproject = () => {
    const now = frame();
    if (now.every((x, k) => x === built[k])) return;
    const [lat0, lng0, ox, oy] = built, mLat = 111_320, mLng = 111_320 * Math.cos(lat0 * Math.PI / 180), ppm = 3;
    const move = q => { const lng = lng0 + (q.x - ox) / (mLng * ppm), lat = lat0 - (q.y - oy) / (mLat * ppm); const w = l.latLngToWorld(lat, lng); q.x = w.x; q.y = w.y; };
    for (const q of pts) move(q);
    built = now; R.reprojections++;
  };
  if (!fromSpawn) { p.x = pts[0].x; p.y = pts[0].y; }
  let rode = 0;
  p.update = function (dt) {
    reproject();
    const park = () => { this.speed = 0; this.vx = 0; this.vy = 0; };
    if (R.done) return park();
    if (fromSpawn && R.goAt == null) { if (!g.camera.introOverview) R.goAt = performance.now() + 3000; return park(); }
    if (R.goAt != null && performance.now() < R.goAt) return park();
    if (R.goAt != null && R.goAt > 0) { R.goAt = -performance.now(); const wantView = viewMode || 'chase'; if (g.camera.viewMode !== wantView) g.camera.viewMode = wantView; if (zoom != null && wantView === 'chase') g.camera.zoom = zoom; }
    rode += dt;
    if (stops && rode % stops[0] > stops[0] - stops[1]) return park();
    R.moving += dt;
    along += v * dt; R.ridden = along;
    if (along >= total) { along = total; R.done = true; }
    while (seg < pts.length - 1 && cum[seg] < along) seg++;
    const s = pts[seg - 1], e = pts[seg], f = (along - cum[seg - 1]) / Math.max(1e-6, cum[seg] - cum[seg - 1]);
    let d = Math.atan2(e.y - s.y, e.x - s.x) - this.angle; d = Math.atan2(Math.sin(d), Math.cos(d));
    this.x = s.x + (e.x - s.x) * f; this.y = s.y + (e.y - s.y) * f; this.angle += d * Math.min(1, dt * 6);
    this.speed = v; this.vx = Math.cos(this.angle) * v; this.vy = Math.sin(this.angle) * v;
  };
  const ppm = (0, eval)('PIXELS_PER_METER');
  return { points: pts.length, legs, failedLegs: legs.filter(n => !n).length, lengthM: Math.round(total / ppm), speedPxS: v, speedMS: +(v / ppm).toFixed(1), seconds: +(total / v).toFixed(1) };
}, { wps: WAYPOINTS, speedOpt: optR('speed', '264', 'max'), fromSpawn: FROM_SPAWN, stops: STOPS, zoom: CAM_ZOOM, viewMode: VIEW_MODE });
say(`rails: ${JSON.stringify(log.rails)}`);

// Trace (optional): main-thread and GPU-process slices over 2 ms and every GC slice, kept as they stream in.
const traceSlices = [];
let traceDone = null, threads = new Map();
if (TRACE) {
  cdp.on('Tracing.dataCollected', e => {
    for (const ev of e.value) {
      if (ev.ph === 'M' && ev.name === 'thread_name') { threads.set(`${ev.pid}:${ev.tid}`, ev.args?.name); continue; }
      if (ev.name === 'TimeStamp' && ev.args?.data?.message === 'hitch-sync') { traceSlices.push({ sync: ev.ts / 1000 }); continue; }
      if (ev.ph !== 'X' || ev.dur == null) continue;
      const gc = /GC|Scavenge|MarkCompact|Sweep/i.test(ev.name);
      if (!gc && ev.dur < 2000) continue;
      traceSlices.push({ k: `${ev.pid}:${ev.tid}`, name: ev.name, ts: ev.ts / 1000, ms: ev.dur / 1000, data: ev.args?.data?.url ? String(ev.args.data.url).split('/').pop().slice(0, 60) : (ev.args?.data?.functionName ?? undefined) });
    }
  });
  traceDone = new Promise(r => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['toplevel', 'devtools.timeline', 'disabled-by-default-v8.gc', 'v8', 'gpu'] } });
}

// --cpu N: CDP CPU throttling for the ride only (after load and settle), to read the main thread as a loaded Mac or a
// slower machine sees it (David's 11-29 ride read label-place ~4x this harness's unthrottled figures).
const CPU = Number(opt('cpu', '1'));
log.cpuThrottle = CPU;
if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
// Ride.
await page.evaluate(({ callsOn, tilts, tiltPeriodMs, treeProbe }) => {
  const R = window.__hz;
  R.callsOn = callsOn;
  R.frames = []; R.on = true; R.t0 = performance.now();
  // Baked shell lifts (bakedCoarse.ts liftStats) and the own ground's revision at the start: log.bakedLift is the ride's delta.
  { const g = canalRecallGame.vectorMap._ownGround; R.lift0 = { lift: canalRecallGame.vectorMap._bakedCoarse?.liftStats?.() ?? null, revision: g?.surfaceRevision ?? null, memo: g?.baseMemoStats ? { ...g.baseMemoStats } : null, cuts: g?.store?.surface?.cutVersion ?? 0, field: g?.store?.field?.version ?? 0 }; }
  { const v = canalRecallGame.vectorMap; R.labels0 = JSON.parse(JSON.stringify({ occlusion: v.labelOcclusion?.stats ?? null, slicing: v.labelOcclusion?.slicing ?? null, layer: v._labels?.stats ?? null })); }
  console.timeStamp('hitch-sync'); R.sync = performance.now();
  if (window.__roads) window.__roads.rideAt = R.sync;
  if (window.__canalPerf?.gl?.markWarm) window.__canalPerf.gl.markWarm();
  const vm = canalRecallGame.vectorMap, h = vm.host;
  const spr = h.setPixelRatio.bind(h);
  h.setPixelRatio = r => { const from = h.getPixelRatio(); const t = performance.now(); try { return spr(r); } finally { R.pr.push({ t, from, to: r, ms: +(performance.now() - t).toFixed(1) }); } };
  const sl = vm._signatureLandmarks;
  if (sl?._add) { const add = sl._add; sl._add = function (spec, ...rest) { const t = performance.now(); try { return add.call(this, spec, ...rest); } finally { R.landmarks.push({ t, id: spec?.id, ms: +(performance.now() - t).toFixed(1) }); } }; }
  R.drawn = []; let lastR = 0; h.on('render', () => { const n = performance.now(); if (R.on && lastR) R.drawn.push([n, n - lastR]); lastR = n; });
  let last = performance.now();
  // Drawn tree crowns this frame (trunks apart; a handed-off set still on screen counts; leaving meshes, dissolving, apart) and the aerial flag.
  R.treeFrames = [];
  const treeRow = now => { const t = canalRecallGame.vectorMap.extras?.trees; if (!t) return; let drawn = 0, leaving = 0; for (const m of t.meshes ?? []) if (!m.userData?.wood && !m.userData?.leaving) drawn += m.count; for (const l of t.leaving ?? []) if (!l.mesh.userData?.wood) leaving += l.mesh.count; for (const m of t.handoff?.meshes ?? []) if (!m.userData?.wood && m.layers?.isEnabled?.(0) && !m.userData?.shadowTwin) drawn += m.count; let air = 0; try { air = t.aerial() ? 1 : 0; } catch { air = 0; } R.treeFrames.push([Math.round(now), drawn, leaving, air]); };
  const tick = n => { const now = performance.now(); R.frames.push([now, now - last]); last = now; treeRow(now); if (R.on) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  // Method timing on the streaming participants (every method of their prototype chain, own instance wrappers): calls
  // over 1.5 ms, by participant.method, so a phase like `sync: far shells` says which of its slices took the frame.
  if (tilts) { let k = 0; const v = canalRecallGame.vectorMap; v.setCameraTilt(tilts[0]); if (tilts.length > 1) R.tiltTimer = setInterval(() => { k = (k + 1) % tilts.length; v.setCameraTilt(tilts[k]); }, tiltPeriodMs); }
  R.calls = []; R.depth = 0;
  // Phase totals at the ride start (framePhases.ts, ?framePhases=1): the ride's per-frame means are the end minus these.
  R.phases0 = window.__canalRecallFramePhases?.() ?? null;
  const wrapAll = (name, o) => {
    if (!o || typeof o !== 'object' || o.__hzWrapped) return;
    o.__hzWrapped = true;
    const names = new Set();
    for (let p = Object.getPrototypeOf(o); p && p !== Object.prototype; p = Object.getPrototypeOf(p)) for (const k of Object.getOwnPropertyNames(p)) names.add(k);
    for (const k of names) {
      if (k === 'constructor') continue;
      const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(o), k) ?? (() => { for (let p = Object.getPrototypeOf(o); p; p = Object.getPrototypeOf(p)) { const x = Object.getOwnPropertyDescriptor(p, k); if (x) return x; } return null; })();
      if (!d || typeof d.value !== 'function') continue;
      const f = d.value;
      // Timed at the outer two levels only: a hot helper (groupOf, ~36,000 calls a setFeatures) passes straight through.
      o[k] = function (...a) {
        if (R.depth >= 2) { R.depth++; try { return f.apply(this, a); } finally { R.depth--; } }
        R.depth++; const t = performance.now();
        try { return f.apply(this, a); } finally { R.depth--; const ms = performance.now() - t; if (R.on && ms > 1.5) R.calls.push({ t, ms, name: `${name}.${k}` }); }
      };
    }
  };
  R.wrapStreaming = () => {
    const v = canalRecallGame.vectorMap;
    wrapAll('baked', v._bakedCoarse); wrapAll('farShells', v._farShells); wrapAll('buildings', v._threeBuildings); wrapAll('ground', v._ownGround);
    wrapAll('landmarks', v._signatureLandmarks); wrapAll('city', v._completeCity); wrapAll('trees', v.extras?.trees); wrapAll('extras', v.extras); wrapAll('labels', v._labels ?? v.labels);
  };
  if (R.callsOn) { R.wrapStreaming(); R.wrapTimer = setInterval(R.wrapStreaming, 2000); }
  // Tree probe (lane harness-real-trees, on with --real or --tree-probe): every per-frame cells sync and every idle cell
  // slice timed, below the recorder's 0.5 ms store threshold too, with the idle deadline each slice was handed: the
  // recorder counts only slices >= 0.5 ms, so a short idle budget (0.3 ms) hides real work from the counts.
  if (treeProbe) {
    const t = canalRecallGame.vectorMap.extras?.trees;
    if (t?.syncCells && t?.cellIdle) {
      const P = R.treeProbe = { sync: [], idle: [], deadline: [] };
      const sc = t.syncCells.bind(t), ci = t.cellIdle.bind(t);
      t.syncCells = function (planes = null) { if (!planes || !R.on) return sc(planes); const a = performance.now(); try { return sc(planes); } finally { P.sync.push(performance.now() - a); } };
      t.cellIdle = function (d) { if (!R.on) return ci(d); P.deadline.push(d?.timeRemaining?.() ?? -1); const a = performance.now(); try { return ci(d); } finally { P.idle.push(performance.now() - a); } };
    }
  }
  R.glEvents = [];
  R.glPoll = setInterval(() => { const rep = window.__canalPerf?.gl?.report?.(); if (rep) for (const e of [...rep.programs, ...rep.largeUploads]) R.glEvents.push(e); }, 1000);
}, { callsOn: has('calls'), tilts: TILTS, tiltPeriodMs: TILT_PERIOD_S * 1000, treeProbe: REAL || has('tree-probe') });
log.loadAtRide = la();
recorder.armed = true;
log.machineAtRide = await machineLoad();
await pollRecorder();
// Placed trees by eye distance band (lane tree-reach): the median of the per-second samples while riding, per band.
function treeReachSummary(samples) {
  const rs = samples.map(x => x.reach).filter(Boolean);
  if (!rs.length) return null;
  const med = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const n = rs[0].trees.length, out = { bands: rs[0].bands, eyeZ: med(rs.map(r => r.eyeZ)), cells: [], trees: [], instances: [] };
  for (let b = 0; b < n; b++) for (const k of ['cells', 'trees', 'instances']) out[k].push(med(rs.map(r => r[k][b])));
  return out;
}
const recorderTimer = setInterval(() => { void pollRecorder(); }, 15000);
if (has('profile')) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); await cdp.send('Profiler.start'); }
const tRide = Date.now();
let lastSay = 0;
// The resident building set each second (the facade layer's list): the publish costs scale with it (log.resident).
const residentSamples = [];
// The own ground's arrival each second (freeRideHitches.ts groundArrivalSummary): the rider's cell installed, its 3x3.
const groundSamples = [];
for (;;) {
  await page.waitForTimeout(1000);
  const st = await page.evaluate(() => {
    const v = window.canalRecallGame?.vectorMap, tb = v?._threeBuildings, city = v?._completeCity;
    const og = v?._ownGround;
    let ground = null;
    try {
      if (og?.centre && og.ready) {
        const key = og.store.cellAt(og.centre[0], og.centre[1]), on = k => og.resident.has(k) && !og.fading.has(k);
        const block = og.store.constructor.neighbours(key).filter(k => og.wantedKeys?.has(k));
        ground = { riderIn: on(key), blockMissing: block.filter(k => !on(k)).length, pending: og.pending.size, queued: og.installQueue.length };
      }
    } catch { ground = null; }
    // The trees layer each second (lane hitch-street-trees): resident tiles, placed trees and instances, the camera.
    let trees = null;
    try { const t = v?.extras?.trees; if (t) { const cam = t.camera; trees = { tiles: t.tiles.size, pending: t.pending.size, queued: t.cellQueue.length + (t.cellJob ? 1 : 0), placed: t.debugTrees ?? 0, instances: t.cellSet?.instances ?? 0, zoom: +cam.zoom().toFixed(2), pitch: +cam.pitch().toFixed(1), cells: !!t.cellsActive, camZoom: +(window.canalRecallGame.camera.zoom ?? 0).toFixed(3) }; try { const c = v.cameraMap.camera, e = c.frame().eye; trees.eyeM = Math.round(Math.hypot(e[0], e[1])); trees.eyeH = Math.round(c.eye().altitudeM); } catch { /* no frame */ } try { const r = t.debugReach?.(); if (r) trees.reach = r; } catch { /* no reach */ } } } catch { trees = null; }
    // Far reach (lane real-pose-ranking): the camera eye on the ground, the resident landmark/chunk models and the reach,
    // and with ?glCounters=1 the resident GPU MB and the cumulative triangles drawn (log.reachSamples).
    let reach = null;
    try {
      const e = v.cameraMap.camera.eye(), sl = v._signatureLandmarks, gl = window.__canalPerf?.gl?.report?.();
      reach = { eye: [+e.lng.toFixed(6), +e.lat.toFixed(6)], eyeH: Math.round(e.altitudeM), models: sl?._entries?.length ?? null, reachM: sl?.reachM ?? null,
        gpuMB: gl ? +gl.resident.totalMB.toFixed(1) : null, tris: gl ? gl.total.triangles : null, draws: gl ? gl.total.draws : null, frames: window.__hz.frames?.length ?? 0,
        lastTris: v.host?.renderer?.info?.render?.triangles ?? null };
    } catch { reach = null; }
    return { done: window.__hz.done, ridden: window.__hz.ridden, t: performance.now(), buildings: tb?.lastFeatures?.length ?? 0, tiles: city?.cache?.size ?? 0, ground, trees, reach };
  });
  if (st.ground) groundSamples.push({ t: st.t, ...st.ground });
  residentSamples.push({ t: st.t, buildings: st.buildings, tiles: st.tiles });
  if (st.trees) (log.treeSamples ??= []).push({ t: Math.round(st.t), ...st.trees });
  if (st.reach) (log.reachSamples ??= []).push({ t: Math.round(st.t), ...st.reach });
  const s = (Date.now() - tRide) / 1000;
  if (s - lastSay >= 15) { lastSay = s; say(`riding ${s.toFixed(0)} s, ${Math.round(st.ridden / 3)} m`); }
  if (st.done || s > MAX) break;
}
await page.waitForTimeout(1500);
clearInterval(recorderTimer);
await pollRecorder();
// The facade regroup's phase log (threeBuildingsBrowser.ts regroupLog, lane regroup-slice 2026-12-01): calls and slices over 4 ms.
log.regroupLog = await page.evaluate(() => window.canalRecallGame?.vectorMap?._threeBuildings?.regroupLog ?? null).catch(() => null);
clearInterval(memTimer);
const raw = await page.evaluate(() => {
  const R = window.__hz; R.on = false; clearInterval(R.glPoll); clearInterval(R.wrapTimer); clearInterval(R.tiltTimer);
  const rep = window.__canalPerf?.gl?.report?.(); if (rep) for (const e of [...rep.programs, ...rep.largeUploads]) R.glEvents.push(e);
  const seen = new Set(), gl = R.glEvents.filter(e => { const k = `${e.kind}|${e.at}|${e.fn}|${e.bytes}`; if (seen.has(k)) return false; seen.add(k); return true; });
  const perf = window.__canalPerf ?? {};
  return { treeProbe: R.treeProbe ?? null, railsRun: { reprojections: R.reprojections ?? 0, goAtS: R.goAt != null ? +(Math.abs(R.goAt) / 1000).toFixed(1) : null, movingS: +(R.moving ?? 0).toFixed(1), riddenM: Math.round((R.ridden ?? 0) / 3), done: !!R.done }, t0: R.t0, sync: R.sync, frames: R.frames.slice(1), treeFrames: R.treeFrames, drawn: R.drawn, phases: R.phases, loaf: R.loaf, worker: R.worker, pr: R.pr, calls: R.calls, landmarks: R.landmarks, res: R.res, gl,
    // Label placement and its occlusion grid over the ride (engine/overlays/labelLayer.ts, engine/labelOcclusion.ts): start and end counters.
    bakedLift: (() => { const v = canalRecallGame.vectorMap, z = v._bakedCoarse?.liftStats?.(), a = R.lift0?.lift; if (!z) return null; const o = {}; for (const k of Object.keys(z)) o[k] = typeof z[k] === 'number' ? +(z[k] - (a?.[k] ?? 0)).toFixed(1) : z[k]; const g = v._ownGround; o.groundRevisions = (g?.surfaceRevision ?? 0) - (R.lift0?.revision ?? 0); o.cutVersions = (g?.store?.surface?.cutVersion ?? 0) - (R.lift0?.cuts ?? 0); o.fieldVersions = (g?.store?.field?.version ?? 0) - (R.lift0?.field ?? 0); if (g?.baseMemoStats) o.memo = { hits: g.baseMemoStats.hits - (R.lift0?.memo?.hits ?? 0), misses: g.baseMemoStats.misses - (R.lift0?.memo?.misses ?? 0) }; return o; })(),
    labels: { start: R.labels0 ?? null, end: (() => { const v = canalRecallGame.vectorMap; return JSON.parse(JSON.stringify({ occlusion: v.labelOcclusion?.stats ?? null, slicing: v.labelOcclusion?.slicing ?? null, layer: v._labels?.stats ?? null })); })() },
    notches: (perf.notchHistory ?? []).filter(n => n.at >= R.t0), tiers: perf.tierHistory ?? [], tier: perf.tier ?? null, pixelRatio: canalRecallGame.vectorMap.host.getPixelRatio(),
    governor: (() => { const g = perf.detail?.governor?.(); return g ? { notch: g.notch, locked: g.locked, steps: g.steps, stats: g.stats } : null; })(),
    // Per-frame mean ms of each `beforeRender <participant>` phase over the ride (end totals minus start totals).
    beforeRender: (() => { const a = R.phases0, z = window.__canalRecallFramePhases?.(); if (!a || !z) return null; const n = z.frames - a.frames, o = { frames: n }; for (const [k, v] of Object.entries(z.totals)) if (k.startsWith('beforeRender ')) o[k.slice(13)] = +((v - (a.totals[k] ?? 0)) / Math.max(1, n)).toFixed(3); return o; })(),
    // The inventory trees at the end: rebuilds by reason (rebuildCoalescer.ts), trees and instances built, the street grid reach.
    trees: (() => { const t = canalRecallGame.vectorMap.extras?.trees; if (!t) return null; return { byReason: { ...(t.rebuilds?.byReason ?? {}) }, stats: { ...(t.rebuilds?.stats ?? {}) }, trees: t.debugTrees, tiles: t.debugTiles, instances: (t.meshes ?? []).reduce((n, m) => n + (m.userData?.leaving ? 0 : (t.culls?.find(c => c.mesh === m)?.stats?.instances ?? m.count)), 0), kept: (t.culls ?? []).reduce((n, c) => n + (c.stats?.kept ?? 0), 0), gridReachM: t.debugGridReach ?? null, grid: !!t.gridOn, liftSkips: t.debugLiftSkips ?? null, tileSkips: t.debugTileSkips ?? null, incremental: t.incremental,
      // The layer's per-frame beforeRender hook over the ride (rendererShared/treeHook.ts, lane hitch-street-trees).
      hook: t.debugHook?.stats?.(R.t0, (performance.now() - R.t0) / 60000) ?? null, hookSync: t.debugHookSync?.stats?.(R.t0, (performance.now() - R.t0) / 60000) ?? null, hookCull: t.debugHookCull?.stats?.(R.t0, (performance.now() - R.t0) / 60000) ?? null, hookFromLoad: t.debugHook?.stats?.(0, performance.now() / 60000) ?? null, hookMarks: (t.debugHookMarks ?? []).slice(-200), cells: t.debugCells ? { ...t.debugCells } : null, cullUploads: (t.culls ?? []).reduce((n, c) => n + (c.stats?.uploads ?? 0), 0) }; })() };
});
log.wallS = (Date.now() - tRide) / 1000;
if (has('profile')) { const { profile } = await cdp.send('Profiler.stop'); fs.writeFileSync(out.replace(/\.json$/, '.cpuprofile'), JSON.stringify(profile)); }
log.loadAtEnd = la();
if (TRACE) {
  await cdp.send('Tracing.end'); await traceDone;
  const sync = traceSlices.find(s => s.sync != null)?.sync;
  const offset = sync != null ? sync - raw.sync : null;
  const mainKey = [...threads].find(([, n]) => n === 'CrRendererMain')?.[0];
  const gpuKeys = new Set([...threads].filter(([, n]) => n === 'CrGpuMain' || n === 'VizCompositorThread').map(([k]) => k));
  raw.trace = offset == null ? null : traceSlices.filter(s => s.sync == null && (s.k === mainKey || gpuKeys.has(s.k))).map(s => ({ t: s.ts - offset, ms: s.ms, name: s.name, data: s.data, where: s.k === mainKey ? 'main' : threads.get(s.k) }));
  log.traceSynced = offset != null;
}
if (raw.trees) { const v = treeVanishes(raw.treeFrames ?? []); Object.assign(raw.trees, { aerialShare: aerialShare(raw.treeFrames ?? []), vanishCount: v.length, vanishFrames: v.reduce((a, x) => a + x.frames, 0), vanishes: v.slice(0, 20) }); }
Object.assign(log.rails, raw.railsRun);
if (raw.treeProbe) { const min = (raw.frames.at(-1)?.[0] - raw.t0) / 60000; log.treeProbe = { sync: durationStats(raw.treeProbe.sync, min), idle: durationStats(raw.treeProbe.idle, min), idleDeadline: durationStats(raw.treeProbe.deadline.filter(x => x >= 0), min) }; }
Object.assign(log, { bakedLift: raw.bakedLift, labels: raw.labels, trees: raw.trees, beforeRender: raw.beforeRender, tier: raw.tier, pixelRatioEnd: raw.pixelRatio, governor: raw.governor, notches: raw.notches, tiers: raw.tiers, pixelRatioSteps: raw.pr });
log.summary = summariseHitches(raw, { hitchMs: HITCH, period: HZ > 0 ? 1000 / HZ : null });
// The recorder's reading of the same ride (riding rows only, from the measurement start), by the same classifier.
if (recorder.rafs.length) {
  const rafs = recorder.rafs.filter(r => r.t >= raw.t0).sort((a, b) => a.t - b.t);
  const ev = { t0: raw.t0, period: HZ > 0 ? 1000 / HZ : recorder.period, rafs, marks: recorder.marks.filter(m => m.t >= raw.t0 - 1000).sort((a, b) => a.t - b.t), loaf: recorder.loaf, canary: recorder.canary, trace: raw.trace ?? null };
  const rs = classifyHitches(ev, { hitchMs: HITCH });
  log.recorder = { ...rs, hitchList: rs.hitchList.slice(0, 40) };
  // Mark statistics (p50/p90/max per kind, tiles-publish by step) and the building-tile publish's share of long-frame ms.
  log.markStats = markStats(ev.marks, raw.t0, rs.minutes);
  // Tree work by reason id (inventory-trees-source.js: cells, cells-idle, cells-reset, view, tile, ground ...), its share of long-frame ms.
  log.treeMarks = Object.fromEntries(Object.entries(markStats(ev.marks.filter(m => m.kind === 'tree-rebuild'), raw.t0, rs.minutes, new Set(['tree-rebuild']))).sort((a, b) => b[1].sum - a[1].sum));
  const treeLong = rs.byKindLong['tree-rebuild'] ?? 0;
  // Ride 3's "unmarked" tree work: long-animation-frame script time in inventory-trees.bundle.js in frames >= 50 ms,
  // against the tree-rebuild marks inside those frames (equal: the script time is the marked work, not more of it).
  { const lf = raw.loaf.filter(l => l.ms >= 50), tm = ev.marks.filter(m => m.kind === 'tree-rebuild'); let ms = 0, frames = 0, marked = 0;
    for (const l of lf) { const s = l.scripts.filter(x => x.fn.includes('inventory-trees')); if (!s.length) continue; frames++; ms += s.reduce((a, x) => a + x.ms, 0); marked += tm.filter(m => m.t >= l.t && m.t < l.t + l.ms).reduce((a, m) => a + m.ms, 0); }
    log.treeLoaf = { frames, scriptMs: Math.round(ms), markedMs: Math.round(marked) }; }
  log.treeLong = { ms: Math.round(treeLong), perMin: rs.minutes > 0 ? Math.round(treeLong / rs.minutes) : 0, share: rs.longMs > 0 ? +(treeLong / rs.longMs).toFixed(4) : 0 };
  const pub = ['features-set', 'detail-regroup', 'tiles-publish'].reduce((a, k) => a + (rs.byKindLong[k] ?? 0), 0);
  log.publishLong = { ms: Math.round(pub), perMin: rs.minutes > 0 ? Math.round(pub / rs.minutes) : 0, share: rs.longMs > 0 ? +(pub / rs.longMs).toFixed(4) : 0 };
  const h = log.summary, r = rs;
  log.agreement = { harness: { minutes: h.minutes, perMin: h.perMin, counts: h.counts, longestMs: h.longestMs, cadenceBreaks: h.cadenceBreaks }, recorder: { minutes: r.minutes, perMin: r.perMin, counts: r.counts, longestMs: r.longestMs, cadenceBreaks: r.cadenceBreaks, slotOverruns: r.slotOverruns, byClass: r.byClass.slice(0, 6) } };
  // Lane 0 per-run counters: frame-time tails, upload max/frame, GPU-idle stall ms, label-place max/p99, cold/settled windows.
  const windowMetrics = (rows, marksSlice) => {
    let over20 = 0, over33 = 0, over50 = 0, over100 = 0, uploadMaxB = 0;
    for (let i = 1; i < rows.length; i++) {
      const dt = rows[i].t - rows[i - 1].t;
      if (dt > 1000) continue;
      if (dt > 20) over20++;
      if (dt > 33.3) over33++;
      if (dt > 50) over50++;
      if (dt > 100) over100++;
      const upB = (rows[i].upKB ?? 0) * 1024;
      if (upB > uploadMaxB) uploadMaxB = upB;
    }
    const lp = marksSlice.filter(m => m.kind === 'label-place').map(m => m.ms).sort((a, b) => a - b);
    const labelPlace = lp.length ? { count: lp.length, p99: +lp[Math.min(lp.length - 1, Math.floor(lp.length * 0.99))].toFixed(1), max: +lp[lp.length - 1].toFixed(1) } : { count: 0, p99: 0, max: 0 };
    return { frames: rows.length, over20, over33, over50, over100, uploadBytesMaxPerFrame: uploadMaxB, labelPlace };
  };
  const gpuPresentEntry = rs.byClass.find(x => x.class === 'gpu present');
  log.lane0 = {
    ...windowMetrics(rafs, ev.marks),
    gpuIdleStallMs: gpuPresentEntry ? Math.round(gpuPresentEntry.ms) : 0,
    notchTransitions: raw.notches.length,
    dprTransitions: raw.pr.length,
  };
  if (COLD_START || FROM_SPAWN) {
    const tStart = rafs[0]?.t ?? raw.t0;
    log.lane0.coldWindow = windowMetrics(rafs.filter(x => x.t - tStart <= 60_000), ev.marks.filter(m => m.t - tStart <= 60_000));
    log.lane0.settledWindow = windowMetrics(rafs.filter(x => x.t - tStart >= 15_000 && x.t - tStart <= 75_000), ev.marks.filter(m => m.t - tStart >= 15_000 && m.t - tStart <= 75_000));
  }
  if (has('raw')) raw.recorder = ev;
}
log.resident = residentSummary(residentSamples);
// Tree work read as David's dumps are (lane harness-real-trees): every stored tree-rebuild mark from page load, per minute
// and by id, the whole load and the ride alone, the largest marks (a landing hand-off shows as cells marks of tens of ms
// ~15 s in), the resident trees and the z18 crossings (cells-redetail) of the camera.
if (recorder.marks.length) {
  const end = Math.max(recorder.lastT, ...recorder.marks.map(m => m.t));
  log.treeWindows = treeMarksByWindow(recorder.marks, { from: 0, to: end });
  log.treeFromLoad = treeMarksByWindow(recorder.marks, { from: 0, to: end, bucketMs: end })[0];
  log.treeRide = treeMarksByWindow(recorder.marks, { from: raw.t0, to: end, bucketMs: end - raw.t0 })[0];
  log.treeTop = recorder.marks.filter(m => m.kind === 'tree-rebuild').sort((a, b) => b.ms - a.ms).slice(0, 12).map(m => ({ atS: +(m.t / 1000).toFixed(1), ms: +m.ms.toFixed(1), id: m.id }));
}
log.treeResident = treeResident(log.treeSamples ?? []);
log.treeZoomCrossings = crossings((log.treeSamples ?? []).map(s => s.zoom), 18);
log.groundStart = groundStartSummary(await page.evaluate(() => window.__groundStart ?? null).catch(() => null));
{
  const cells = await page.evaluate(() => window.canalRecallGame?.vectorMap?._ownGround?.startup?.cells ?? []).catch(() => []);
  log.groundArrival = groundArrivalSummary(groundSamples, cells, raw.t0);
  log.groundCells = cells.filter(c => c.installedAt >= raw.t0).slice(-80);
}
{
  // Roads arrival (freeRideHitches.ts roadsSummary): page-clock rows from navigation, the ground's startup clock and every install's split.
  const roads = await page.evaluate(() => { const og = window.canalRecallGame?.vectorMap?._ownGround, s = og?.startup ?? {}; return { ...(window.__roads ?? {}), startup: { loadAt: s.loadAt, storeReadyAt: s.storeReadyAt, workerPostedAt: s.workerPostedAt, workerReadyAt: s.workerReadyAt, prefetchAt: s.prefetchAt, firstInstallAt: s.firstInstallAt }, cells: s.cells ?? [], roadsFirst: og?.roadsFirstStats?.() ?? null }; }).catch(() => null);
  if (roads?.rows) { log.roads = roadsSummary(roads); if (has('raw')) raw.roads = roads; }
}
if (recorder.rafs.length) log.aerialShare = aerialShareRows(recorder.rafs.filter(r => r.t >= raw.t0));
// Far reach (lane real-pose-ranking 2026-11-30): arrival work and GLB bytes over the ride by distance from the eye at the
// time (freeRideHitches.ts reachSummary). Anchors and model URLs come from the landmark source's whole model list.
if (recorder.marks.length && log.reachSamples?.length) {
  const cat = await page.evaluate(() => {
    const sl = canalRecallGame.vectorMap._signatureLandmarks;
    const models = (sl?.models ?? []).map(s => ({ id: s.id, anchor: s.surveyed?.anchor ?? s.footprint?.centre ?? null, url: typeof s.modelUrl === 'string' ? s.modelUrl : null, chunk: s.buildingCategory ?? null }));
    const gl = window.__canalPerf?.gl?.report?.();
    return { models, reachM: sl?.reachM ?? null, requests: (window.__canalRecallLandmarkRequests ?? []).map(r => ({ t: r.t, id: r.id })), gl: gl ? { residentMB: gl.resident.totalMB, byOwner: gl.byOwner?.slice(0, 12) ?? null } : null };
  }).catch(() => null);
  if (cat) {
    const anchors = new Map(cat.models.filter(m => Array.isArray(m.anchor)).map(m => [m.id, m.anchor]));
    const stems = new Map(cat.models.filter(m => m.url).map(m => [m.url.split('/').pop().replace(/\.[^.]*$/, '').replace(/\?.*/, ''), m.id]));
    const resourceId = name => { if (!/\.glb(\?|$)/.test(name)) return null; const b = name.split('/').pop().replace(/\?.*/, '').replace(/\.glb$/, ''); for (const [stem, id] of stems) if (stem && b.startsWith(stem)) return id; return null; };
    const end = Math.max(recorder.lastT, ...recorder.marks.map(m => m.t));
    const kinds = new Set(['landmark-parse', 'landmark-add', 'landmark-level', 'chunk-stage', 'chunk-install', 'baked-install', 'far-install']);
    const eyes = log.reachSamples.map(r => ({ t: r.t, lng: r.eye[0], lat: r.eye[1] }));
    log.reach = { reachM: cat.reachM, models: cat.models.length, anchored: anchors.size,
      ...reachSummary(recorder.marks, eyes, (k, id) => placeOfMark(k, id, anchors), { from: raw.t0, to: end, kinds, resources: raw.res, requests: cat.requests, resourceId }),
      glbKbRide: Math.round(raw.res.filter(r => r.t >= raw.t0 && /\.glb(\?|$)/.test(r.name)).reduce((a, r) => a + r.kb, 0)),
      gpuMBEnd: cat.gl?.residentMB ?? null, glByOwner: cat.gl?.byOwner ?? null };
    log.modelArrivals = modelArrivals(cat.requests, raw.res, recorder.marks, eyes, anchors, resourceId, new Map(cat.models.map(m => [m.id, m.chunk])), raw.t0);
    const rs = log.reachSamples.filter(r => r.t >= raw.t0), med = a => { const x = a.filter(v => v != null).sort((p, q) => p - q); return x.length ? x[Math.floor(x.length / 2)] : null; };
    // Triangles a frame: the cumulative GL counter's step between samples over the frames between them (glCounters only).
    const perFrame = []; for (let i = 1; i < rs.length; i++) { const a = rs[i - 1], b = rs[i]; if (a.tris != null && b.tris != null && b.frames > a.frames) perFrame.push((b.tris - a.tris) / (b.frames - a.frames)); }
    Object.assign(log.reach, { modelsP50: med(rs.map(r => r.models)), modelsMax: Math.max(0, ...rs.map(r => r.models ?? 0)), gpuMBP50: med(rs.map(r => r.gpuMB)), gpuMBMax: Math.max(0, ...rs.map(r => r.gpuMB ?? 0)), trisPerFrameP50: perFrame.length ? Math.round(med(perFrame)) : null, lastPassTrisP50: med(rs.map(r => r.lastTris)) });
  }
}
if (THREADS) {
  const sync = await page.evaluate(() => window.__hz.sync).catch(() => null);
  await cdp.send('Tracing.end'); await threadsDone;
  log.workersMade = await page.evaluate(() => window.__workersMade ?? []).catch(() => []);
  // Trace ms -> page ms: the ride-start timeStamp ('hitch-sync') against R.sync.
  const offset = threadSync != null && sync != null ? threadSync - sync : null;
  const rows = [];
  for (const [k, bins] of threadBins) {
    const name = threadNames.get(k) ?? '?';
    if (!/CrRendererMain|DedicatedWorker|CrGpuMain|VizCompositor|Compositor/.test(name)) continue;
    rows.push({ thread: name, key: k, bins: [...bins].sort((a, b) => a[0] - b[0]).map(([bin, ms]) => [offset == null ? null : Math.round(bin * 250 - offset), +ms.toFixed(1)]) });
  }
  log.threads = { offset, binMs: 250, rows };
}
log.machineAtEnd = await machineLoad();
log.hitches = log.summary.hitchList;
delete log.summary.hitchList;
log.errors = errors.slice(0, 5);
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
// --stale (lane hitch-bases-baked 2026-11-30, `?basesIdleSkip`): after the ride, let the baked lifts finish, then compare
// every applied shell base with what the ground says now (|diff| > 2 cm: a shell floating or sunk), and screenshot the pose.
if (has('stale')) {
  log.bakedStale = await page.evaluate(async () => {
    const v = window.canalRecallGame?.vectorMap, b = v?._bakedCoarse;
    if (!b) return null;
    for (let i = 0; i < 400; i++) { const budget = { ms: 50 }; b.refreshShellBases(budget); if (budget.done) break; await new Promise(r => setTimeout(r, 0)); }
    let checked = 0, stale = 0, pending = 0, worst = 0; const examples = [];
    for (const r of b.residents.values()) {
      if (!r.lift) continue;
      pending += r.lift.pending.length;
      const waiting = new Set(r.lift.pending);
      for (const [id, z] of r.lift.applied) {
        if (waiting.has(id)) continue;
        const now = b.host.groundBase(id);
        if (now === undefined) continue;
        checked++;
        const d = Math.abs((now ?? 0) - z);
        if (d > 0.02) { stale++; worst = Math.max(worst, d); if (examples.length < 10) examples.push({ cell: r.key, id, applied: +z.toFixed(3), now: now == null ? now : +now.toFixed(3) }); }
      }
    }
    return { checked, stale, pending, worstM: +worst.toFixed(3), examples, lift: b.liftStats?.() ?? null };
  });
  await page.screenshot({ path: out.replace(/\.json$/, '.end.png') });
  say(`stale check: ${JSON.stringify(log.bakedStale && { checked: log.bakedStale.checked, stale: log.bakedStale.stale, worstM: log.bakedStale.worstM })}`);
}
fs.writeFileSync(out, JSON.stringify(log, null, 1));
if (has('raw')) fs.writeFileSync(out.replace(/\.json$/, '.raw.json'), JSON.stringify(raw));
console.log(JSON.stringify({ route: routeName, view: VIEW_MODE ?? 'chase', origin, rails: log.rails, tier: log.tier, pr: log.pixelRatioEnd, notches: log.notches.length, lane0: log.lane0 ?? null, ...log.summary, agreement: log.agreement ?? null, resident: log.resident, aerialShareRows: log.aerialShare ?? null, groundStart: log.groundStart, groundArrival: log.groundArrival, roads: log.roads ? { start: log.roads.starts, ride: log.roads.ride, cells: log.roads.cells } : null, publishLong: log.publishLong ?? null, treeLong: log.treeLong ?? null, treeLoaf: log.treeLoaf ?? null, treeRebuild: log.markStats?.['tree-rebuild'] ?? null, treeHook: log.trees?.hook ?? null, treeHookSync: log.trees?.hookSync ? { ...log.trees.hookSync, top: log.trees.hookSync.top.slice(0, 4) } : null, treeHookCull: log.trees?.hookCull ? { ...log.trees.hookCull, top: log.trees.hookCull.top.slice(0, 4) } : null, treeReach: treeReachSummary(log.treeSamples ?? []), treeHookFromLoad: log.trees?.hookFromLoad ? { ...log.trees.hookFromLoad, top: log.trees.hookFromLoad.top.slice(0, 6) } : null, treeVanishes: log.trees?.vanishCount ?? null, treeFromLoad: log.treeFromLoad ?? null, treeRide: log.treeRide ?? null, treeTop: log.treeTop?.slice(0, 6) ?? null, treeResident: log.treeResident, treeZoomCrossings: log.treeZoomCrossings, treeCells: log.trees?.cells ?? null, treeCullUploads: log.trees?.cullUploads ?? null, treeProbe: log.treeProbe ?? null, reach: log.reach ? { ...log.reach, glByOwner: undefined } : null, dumps: dumpN, spawn: log.spawn ?? null, aerialShare: log.trees?.aerialShare ?? null, longMsPerMin: log.recorder ? Math.round(log.recorder.longMs / Math.max(1e-9, log.recorder.minutes)) : null, load: [log.loadAtRide[0], log.loadAtEnd[0]], quiet: [log.machineAtRide?.quiet ?? null, log.machineAtEnd?.quiet ?? null] }, null, 1));
await browser.close();
