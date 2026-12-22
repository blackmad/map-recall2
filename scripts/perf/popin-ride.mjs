// Room pop-in timing ride (store lane, 2026-12-22). Run from a map-recall2 checkout of origin/main:
//   node scripts/perf/popin-ride.mjs [port]   (EXTRA_QS='&poolWorkers=6' to compare pool sizes)
// Serves public/ on the port, rides Kalverstraat at 5 m/s in a headed Chromium (real GPU), and prints per-chunk timings:
// wanted (sourceGroups key) -> posted to a worker -> back -> installed (chunks key with a mesh).
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const PORT = Number(process.argv[2] || 4479);
const PATH = [[52.368959, 4.8910249], [52.3692863, 4.8910262], [52.3707781, 4.8917248]].map(([la, lo]) => [lo, la]);
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: 'public', stdio: 'ignore' });
await new Promise(r => setTimeout(r, 1500));
const browser = await chromium.launch({ headless: process.env.HEADLESS === '1', ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}) });
try {
  const page = await (await browser.newContext({ viewport: { width: 1326, height: 761 } })).newPage();
  // Ride the bike, not the boat: free ride otherwise starts in the boat, with the camera under the street (2026-12-22).
  await page.addInitScript(() => { try { const k = 'canalRecall.preferences.v1', p = JSON.parse(localStorage.getItem(k) || '{}'); localStorage.setItem(k, JSON.stringify({ ...p, travelMode: 'car' })); } catch { /* */ } });
  await page.addInitScript(() => {
    const t = window.__pop = { sent: {}, back: {}, busy: 0, frames: 0 }, post = Worker.prototype.postMessage;
    const tick = () => { t.frames++; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    Worker.prototype.postMessage = function (m, ...r) {
      if (!this.__popL) { this.__popL = true; this.addEventListener('message', e => { const k = e.data?.key; if (k && !(k in t.back)) { t.back[k] = performance.now(); if (k in t.sent) t.busy += t.back[k] - t.sent[k]; } }); }
      const k = m?.key; if (k && !(k in t.sent)) t.sent[k] = performance.now();
      return post.call(this, m, ...r);
    };
  });
  await page.goto(`http://127.0.0.1:${PORT}/canal-drive/?engine=own&ride=free&cam=fps${process.env.EXTRA_QS ?? ""}`);
  await page.waitForFunction(() => window.canalRecallGame?.state === 4 && window.canalRecallGame.camera?.introOverview === 0 && window.canalRecallGame.freeRide, null, { timeout: 240000 });
  await page.evaluate(() => {
    const g = canalRecallGame; g.player.update = function () { this.speed = 0; this.vx = 0; this.vy = 0; };
    const car = window.CanalRecallCar; if (car) { const guard = car.constrainCarToRoad; window.CanalRecallCar = { ...car, constrainCarToRoad: (...a) => (g.__freePose ? 'on-road' : guard(...a)) }; }
    g.__freePose = true;
    window.__place = (lng, lat, ang) => {
      const l = g.osmLoader, ppm = (0, eval)('PIXELS_PER_METER'), kx = 111320 * Math.cos(l._lastCenterLat * Math.PI / 180) * ppm, ky = 111320 * ppm;
      const w = l.latLngToWorld?.(lat, lng); const [x, y] = w ? [w.x, w.y] : [l._lastOffsetX + (lng - l._lastCenterLng) * kx, l._lastOffsetY - (lat - l._lastCenterLat) * ky];
      g.player.x = x; g.player.y = y; g.player.angle = ang;
    };
    window.__want = {}; window.__got = {};
    window.__poll = () => {
      const tb = g.vectorMap._threeBuildings, now = performance.now();
      for (const k of tb.sourceGroups.keys()) if (!(k in __want)) __want[k] = now;
      for (const [k, e] of tb.chunks) if (e.mesh && !(k in __got)) __got[k] = now;
    };
  });
  const kx = 111320 * Math.cos(52.37 * Math.PI / 180), segs = [];
  let L = 0; for (let i = 1; i < PATH.length; i++) { const d = Math.hypot((PATH[i][0] - PATH[i - 1][0]) * kx, (PATH[i][1] - PATH[i - 1][1]) * 110540); segs.push([L, d, i]); L += d; }
  const at = s => { const [s0, d, i] = segs.find(([a, d]) => s <= a + d) ?? segs[segs.length - 1], f = Math.min(1, (s - s0) / d), A = PATH[i - 1], B = PATH[i];
    return [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, Math.atan2(-(B[1] - A[1]) * 110540, (B[0] - A[0]) * kx)]; };
  await page.evaluate(p => __place(...p), at(0));
  const tStart = Date.now(); let startReady = null;
  while (Date.now() - tStart < 60000) { await page.waitForTimeout(250); await page.evaluate(() => __poll());
    const ok = await page.evaluate(() => { const w = Object.keys(__want); return w.length > 0 && w.every(k => k in __got); });
    if (ok && startReady == null && Date.now() - tStart > 1000) { startReady = (Date.now() - tStart) / 1000; break; } }
  console.log(`start: every wanted chunk at the first pose drawn after ${startReady ?? '>60'} s`);
  await page.waitForTimeout(5000);
  await page.evaluate(() => { __want = {}; __got = {}; __pop.sent = {}; __pop.back = {}; const tb = canalRecallGame.vectorMap._threeBuildings; for (const k of tb.sourceGroups.keys()) __want[k] = -1; for (const [k, e] of tb.chunks) if (e.mesh) __got[k] = -1; });
  const t0 = Date.now(); await page.evaluate(() => { __pop.busy = 0; __pop.frames = 0; });
  for (;;) { const s = (Date.now() - t0) / 1000 * 5; if (s > L) break; await page.evaluate(p => { __place(...p); __poll(); }, at(s)); await page.waitForTimeout(50); }
  for (let i = 0; i < 300; i++) { await page.evaluate(() => __poll()); await page.waitForTimeout(50); }
  const rideS = (Date.now() - t0) / 1000;
  const d = await page.evaluate(() => ({ busy: __pop.busy, frames: __pop.frames, heap: performance.memory?.usedJSHeapSize, want: __want, got: __got, sent: __pop.sent, back: __pop.back, gpu: (() => { const c = document.createElement('canvas').getContext('webgl'); const x = c?.getExtension('WEBGL_debug_renderer_info'); return x ? c.getParameter(x.UNMASKED_RENDERER_WEBGL) : '?'; })() }));
  fs.writeFileSync('popin-ride.json', JSON.stringify(d));
  const rows = [];
  for (const [k, w] of Object.entries(d.want)) { if (w < 0 || !(k in d.got)) continue; const s = d.sent[k], b = d.back[k]; rows.push({ k, room: k.startsWith('rooms:'), q: s != null ? (s - w) / 1000 : NaN, wk: s != null && b != null ? (b - s) / 1000 : NaN, inst: b != null ? (d.got[k] - b) / 1000 : NaN, tot: (d.got[k] - w) / 1000 }); }
  const med = a => { a = a.filter(Number.isFinite).sort((x, y) => x - y); return a.length ? `${a[a.length >> 1].toFixed(1)} s (n ${a.length}, max ${a[a.length - 1].toFixed(1)})` : 'none'; };
  for (const [name, f] of [['rooms', r => r.room], ['all chunks', () => true]]) { const r = rows.filter(f); console.log(`${name}: total ${med(r.map(x => x.tot))} | queue ${med(r.map(x => x.q))} | worker ${med(r.map(x => x.wk))} | install ${med(r.map(x => x.inst))}`); }
  const missed = Object.entries(d.want).filter(([k, w]) => w >= 0 && k.startsWith('rooms:') && !(k in d.got)).length;
  const { execSync } = await import('node:child_process');
  const rss = execSync("ps -eo rss,comm | awk '/chrom/ {s+=$1} END {print s}'").toString().trim();
  const pool = await page.evaluate(() => { try { return new URLSearchParams(location.search).get('poolWorkers') ?? 'default'; } catch { return '?'; } });
  console.log(`workers ${pool}: ${(d.frames / rideS).toFixed(1)} fps over ${rideS.toFixed(0)} s; worker busy ${(d.busy / 1000).toFixed(1)} s total; chromium RSS ${(rss / 1024).toFixed(0)} MB; page heap ${((d.heap ?? 0) / 1048576).toFixed(0)} MB; cores ${(await import('node:os')).cpus().length}`);
  console.log(`ride ${L.toFixed(0)} m at 5 m/s; room chunks wanted but never drawn: ${missed}; GPU ${d.gpu}`);
} finally { await browser.close(); srv.kill(); }
