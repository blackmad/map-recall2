/**
 * What shop rooms cost on the Kalverstraat, today's (`?roomKit=0`) against the kit's, for the shops the kit furnishes:
 * worker time, triangles and graphics memory, the wait until each room draws at the start and during a ride, and how near
 * the rider was by then. A third run (`all`) furnishes every
 * shop from the four trades there are: the load and the drawing once all trades are in the kit. node scripts/room-kit/cost.mjs [desktop|phone] [runs]
 * Without a graphics card the frame rate means nothing, so headless runs skip the drawing itself and time only the loading.
 * HEADED=1 on a real machine draws and gives frame rates.
 */
import { chromium, devices } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const device = process.argv[2] ?? 'desktop', runs = Number(process.argv[3] ?? 1), port = Number(process.env.PORT ?? 4493), headed = process.env.HEADED === '1';
const RIDE = [[4.8911, 52.3681], [4.89085, 52.36896], [4.8910262, 52.3692863], [4.8917248, 52.3707781]], SPEED = 5;
const server = spawn('python3', ['-m', 'http.server', String(port)], { cwd: 'public', stdio: 'ignore' });
await new Promise(r => setTimeout(r, 1200));
const browser = await chromium.launch({ headless: !headed, ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}), args: headed ? [] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const median = a => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? +s[s.length >> 1].toFixed(2) : null; };

const MODES = { today: '&roomKit=0', kit: '&roomKit=1', all: '&roomKit=all' };
async function measure(mode) {
  const kit = mode !== 'today';
  const shape = device === 'phone' ? { ...devices['iPhone 13'], defaultBrowserType: undefined, deviceScaleFactor: headed ? 3 : 1 } : { viewport: headed ? { width: 1440, height: 900 } : { width: 640, height: 400 } };
  const page = await (await browser.newContext(shape)).newPage();
  await page.addInitScript(() => {
    try { const k = 'canalRecall.preferences.v1'; localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k) || '{}'), travelMode: 'car' })); } catch { /* a fresh profile */ }
    const t = window.__cost = { ms: {}, frames: 0, times: [] }, post = Worker.prototype.postMessage;
    let last = 0; const tick = now => { t.frames++; if (last) t.times.push(now - last); last = now; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    Worker.prototype.postMessage = function (m, ...r) {
      if (!this.__seen) { this.__seen = true; this.addEventListener('message', e => { const d = e.data; if (d?.key && d.chunk) t.ms[d.key] = d.ms; }); }
      return post.call(this, m, ...r);
    };
  });
  if (!headed) await page.addInitScript(() => { for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) if (C) for (const f of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) if (C.prototype[f]) C.prototype[f] = () => {}; });
  await page.goto(`http://127.0.0.1:${port}/canal-drive/?engine=own&ride=free&cam=fps&tier=high&governor=0&detailNotch=0${MODES[mode]}#start=${RIDE[0][1]},${RIDE[0][0]}`);
  await page.waitForFunction(() => window.canalRecallGame?.state === 4 && window.canalRecallGame.camera?.introOverview === 0 && window.canalRecallGame.freeRide, null, { timeout: 200000, polling: 250 });
  const loaded = await page.evaluate(kit => {
    const g = canalRecallGame; g.player.update = function () { this.speed = 0; this.vx = 0; this.vy = 0; };
    const car = window.CanalRecallCar; if (car) { const guard = car.constrainCarToRoad; window.CanalRecallCar = { ...car, constrainCarToRoad: (...a) => (g.__free ? 'on-road' : guard(...a)) }; } g.__free = true;
    window.__place = (lng, lat, ang) => { const l = g.osmLoader, ppm = (0, eval)('PIXELS_PER_METER'), kx = 111320 * Math.cos(l._lastCenterLat * Math.PI / 180) * ppm, w = l.latLngToWorld?.(lat, lng); [g.player.x, g.player.y] = w ? [w.x, w.y] : [l._lastOffsetX + (lng - l._lastCenterLng) * kx, l._lastOffsetY - (lat - l._lastCenterLat) * 111320 * ppm]; g.player.angle = ang; };
    window.__drawn = {}; window.__walls = {}; window.__at = null;
    // A shop's inside shows once its detailed wall is in (the far shell has no window) and its room: today a rooms chunk of its own, with the kit the wall's.
    window.__poll = () => { const tb = g.vectorMap._threeBuildings, now = performance.now(); let n = 0;
      for (const [key, e] of tb.chunks) if (key.startsWith('near:') && e.mesh) for (const id of e.ranges.keys()) __walls[id.replace(/:.*$/, '')] ??= { t: now, at: __at };
      for (const [key, e] of tb.chunks) if (kit ? false : /^(cell)?rooms:/.test(key) && e.mesh) for (const id of e.ranges.keys()) __drawn[id.replace(/:.*$/, '')] ??= { t: now, at: __at };
      if (kit && tb.roomKit) for (const list of tb.roomKit.rooms.values()) for (const p of list) if (typeof tb.roomKit.packs.get(p.room.trade) === 'object') { (window.__rooms ??= {})[p.room.id + '/' + p.room.key] ??= { ...p.room, z: p.z }; __drawn[p.room.id] ??= { t: now, at: __at }; n++; }
      const k = tb.roomKit?.stats; if (k && (window.__peak?.triangles ?? -1) < k.triangles) window.__peak = { ...k };
      return n; };
    return performance.now();
  }, kit);
  const kx = 111320 * Math.cos(52.37 * Math.PI / 180), segs = []; let L = 0;
  for (let i = 1; i < RIDE.length; i++) { const d = Math.hypot((RIDE[i][0] - RIDE[i - 1][0]) * kx, (RIDE[i][1] - RIDE[i - 1][1]) * 110540); segs.push([L, d, i]); L += d; }
  const at = s => { const [s0, d, i] = segs.find(([a, l]) => s <= a + l) ?? segs.at(-1), f = Math.min(1, (s - s0) / d), A = RIDE[i - 1], B = RIDE[i]; return [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, Math.atan2(-(B[1] - A[1]) * 110540, (B[0] - A[0]) * kx)]; };
  const step = s => page.evaluate(p => { __at = [p[0], p[1]]; __place(...p); __poll(); }, at(s));
  const t0 = Date.now(); while (Date.now() - t0 < Number(process.env.START_S ?? 45) * 1000) { await step(0); await page.waitForTimeout(200); }
  const t1 = Date.now(), f1 = await page.evaluate(() => { __cost.times = []; return [__cost.frames, performance.now()]; });
  for (;;) { const s = (Date.now() - t1) / 1000 * SPEED; if (s > L) break; await step(s); await page.waitForTimeout(60); }
  const out = await page.evaluate(([f, t]) => {
    const tb = canalRecallGame.vectorMap._threeBuildings, rooms = window.__rooms ?? {}, sum = (re, f) => [...tb.chunks].filter(([k]) => re.test(k)).reduce((s, [, e]) => s + f(e), 0);
    const ts = __cost.times.sort((a, b) => a - b), q = p => +(ts[Math.floor((ts.length - 1) * p)] ?? 0).toFixed(1);
    const gl = document.createElement('canvas').getContext('webgl'), ext = gl?.getExtension('WEBGL_debug_renderer_info');
    return { frameMs: { median: q(0.5), p95: q(0.95), p99: q(0.99), worst: q(1) }, gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null, fps: (__cost.frames - f) / (performance.now() - t) * 1000, rideStart: t, drawn: Object.fromEntries(Object.entries(__drawn).filter(([id]) => __walls[id]).map(([id, d]) => [id, __walls[id].t > d.t ? __walls[id] : d])), ms: __cost.ms, kit: tb.roomKit ? { ...tb.roomKit.stats, peak: window.__peak } : null, rooms, heldRoomTriangles: sum(/^(cell)?rooms:/, e => e.mesh ? [...e.ranges.values()].reduce((n, r) => n + r.count, 0) / 3 : 0) };
  }, f1);
  await page.close();
  const roomMs = Object.entries(out.ms).filter(([k]) => /^(cell)?rooms:/.test(k)), wallMs = Object.entries(out.ms).filter(([k]) => k.startsWith('near:'));
  return { loaded, ...out, stats: out.kit, kit, mode, ms: undefined, roomJobs: roomMs.length, roomMs: Math.round(roomMs.reduce((s, [, v]) => s + v, 0)), wallJobs: wallMs.length, wallMs: Math.round(wallMs.reduce((s, [, v]) => s + v, 0)) };
}
try {
  const all = []; for (let i = 0; i < runs; i++) for (const mode of Object.keys(MODES)) { const r = await measure(mode); all.push(r); console.log(mode.padEnd(5), JSON.stringify({ ...r, drawn: Object.keys(r.drawn).length, rooms: Object.keys(r.rooms).length })); }
  fs.mkdirSync('artifacts/room-kit', { recursive: true }); fs.writeFileSync(`artifacts/room-kit/cost-${device}.json`, JSON.stringify(all));
  // The same shops in both: those the kit furnishes. When each room drew, and how far off the rider was then.
  const kitRun = all.find(r => r.mode === 'kit'), where = new Map(Object.values(kitRun.rooms).map(r => [r.id, r.at])), kx = 111320 * Math.cos(52.37 * Math.PI / 180);
  const ids = Object.keys(kitRun.drawn).filter(id => all.every(r => r.drawn[id])), off = (at, id) => { const [x, y] = where.get(id); return Math.hypot(x - (at[0] - 4.9) * kx, y - (at[1] - 52.37) * 110540); };
  const start = ids.filter(id => off(RIDE[0], id) < 60);
  for (const mode of Object.keys(MODES)) {
    const mine = all.filter(r => r.mode === mode), rode = mine.flatMap(r => ids.filter(id => r.drawn[id].t > r.rideStart).map(id => off(r.drawn[id].at, id)));
    console.log(mode.padEnd(5), `${median(mine.map(r => r.fps))} fps, frame ${JSON.stringify(mine.map(r => r.frameMs))}; at the start: ${start.length} shops within 60 m, drawn ${median(mine.flatMap(r => start.map(id => (r.drawn[id].t - r.loaded) / 1000)))} s after the ride appears (median); riding: ${rode.length} rooms, the rider ${median(rode)} m off when they drew (median)`);
  }
} finally { await browser.close(); server.kill(); }
