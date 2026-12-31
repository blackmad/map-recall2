// How early things appear on a phone ride, in under a minute, with no graphics card.
//   npm run perf:popin [-- --root <checkout>] [--mps 40] [--secs 20] [--device desktop] [--mbit 20] [--qs 'roomGate=0'] [--out file.json]
//   --houses 1 keeps the house chunks of the ride as ready-made files (finishedHouses/, not in git); then --qs finishedHouses=1 rides with them.
// A phone-sized page rides the phone test's line through the eyes, at the speed a rider has there (40 m/s), with every
// draw a no-op (no-draw.js). It logs each building chunk, model and room that arrives: how far away, how long it was
// waited for, whether it dissolved in. The metres at which detail is ready depend on the processor: compare two versions
// on one machine. popInBudget.ts judges only what does not.
import { chromium, devices } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { ARGS, CHROME, gameServer, init } from './quickPage';
import { writeHouses, type Recorded } from '../houses/packHouses';
import { judgePopIn, tiers, type Ride } from './popInBudget';

const opt = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d; };
const mps = Number(opt('mps', '40')), secs = Number(opt('secs', '20')), phone = opt('device', 'phone') === 'phone', houses = opt('houses', ''), qs = [opt('qs', ''), houses && 'finishedHouses=record&poolWorkers=3'].filter(Boolean).join('&'), out = opt('out', '');
const root = path.resolve(opt('root', path.join(import.meta.dirname, '../..'))), server = gameServer(root);
await new Promise<void>(r => server.listen(0, '127.0.0.1', r));
const { port } = server.address() as { port: number };
const browser = await chromium.launch({ ...(CHROME ? { executablePath: CHROME } : {}), args: ARGS });
const page = await (await browser.newContext(phone ? devices['iPhone 13'] : { viewport: { width: 1512, height: 982 }, deviceScaleFactor: 1 })).newPage();
page.setDefaultTimeout(90_000);
const errors: string[] = []; page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
await page.addInitScript('globalThis.__name = f => f'); // tsx names its functions with this helper
await page.addInitScript({ path: path.join(import.meta.dirname, 'no-draw.js') });
await page.addInitScript(init);
await page.addInitScript(() => {
  const jobs: unknown[] = (window as any).__jobs = [], signs = new Map<string, string>(), kept: Map<string, any> = (window as any).__kept = new Map();
  const keep = (d: any) => { const arrays: any = {}, rest: any = {}; for (const [k, v] of Object.entries<any>(d.chunk)) if (ArrayBuffer.isView(v)) arrays[k] = [v.constructor.name, new Uint8Array(v.buffer as ArrayBuffer, v.byteOffset, v.byteLength).slice()]; else rest[k] = v; kept.set(d.key, { sign: signs.get(`${d.key}#${d.gen}`), ms: d.ms, rest: JSON.stringify(rest), arrays }); };
  (window as any).Worker = class extends Worker { constructor(...a: any[]) { super(...(a as [any])); this.addEventListener('message', (e: any) => { const d = e.data; if (typeof d?.key === 'string' && d.chunk && d.ms != null) jobs.push({ key: d.key, ms: Math.round(d.ms), vertices: d.chunk.vertexCount ?? 0 }); if (signs.has(`${d?.key}#${d?.gen}`) && d.chunk) keep(d); }); }
    postMessage(m: any, ...r: any[]) { if (m?.sign) signs.set(`${m.key}#${m.gen}`, m.sign); return (super.postMessage as any)(m, ...r); } };
});
await page.route(u => !/^(127\.0\.0\.1|localhost)$/.test(u.hostname) && /^http/.test(u.protocol), r => r.abort());
// The phone test's line (src/canalRecall/phoneTest/ride.ts WAYPOINTS).
const LINE = [[52.37437, 4.88373], [52.36413, 4.88262], [52.36626, 4.8966], [52.36752, 4.9025], [52.37272, 4.90032]];
await page.goto(`http://127.0.0.1:${port}/ride?travel=car&governor=0&glCounters=1&cam=fps${phone ? '' : '&tier=high'}${qs ? `&${qs}` : ''}#race=${LINE[0]},${LINE[0]},${LINE[1]}`);
await page.waitForFunction(() => { const g = (window as any).canalRecallGame; return g?.player?.x && g.state === 4 && !g.camera?.introOverview && g.vectorMap._threeBuildings?.ready; });
await page.evaluate(([line, mps]: any) => {
  const w = window as any, g = w.canalRecallGame, p = g.player, l = g.osmLoader, vm = g.vectorMap, sf = vm._sharedFrame, T = sf.THREE, PPM = (0, eval)('PIXELS_PER_METER');
  g._quizFreezesRide = () => false; p.handleInput = () => {};
  g.viewMode = g.camera.viewMode = 'chase'; g.camera.northUp = false; vm.setDetailedBuildingsVisible?.(true);
  const pts: any[] = []; let from = { x: p.x, y: p.y };
  for (const [lat, lng] of line.slice(1)) { const to = l.latLngToWorld(lat, lng), leg = g.track.findRoute(from, to); pts.push(...(leg.length > 1 ? leg : [from, to])); from = to; }
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const R = w.__ride = { go: false, m: 0, arrivals: [] as any[], askedM: [] as number[] }; let last = 0;
  p.update = function () {
    const now = performance.now(), dt = last ? Math.min(0.5, (now - last) / 1000) : 0; last = now;
    if (R.go) R.m = Math.min(cum[cum.length - 1] / PPM, R.m + mps * dt);
    let k = 1; while (k < pts.length - 1 && cum[k] < R.m * PPM) k++;
    const a = pts[k - 1], b = pts[k], f = (R.m * PPM - cum[k - 1]) / Math.max(1e-6, cum[k] - cum[k - 1]);
    let d = Math.atan2(b.y - a.y, b.x - a.x) - this.angle; d = Math.atan2(Math.sin(d), Math.cos(d));
    this.x = a.x + (b.x - a.x) * f; this.y = a.y + (b.y - a.y) * f; this.angle += d * 0.1; this.speed = R.go ? mps * PPM : 0; this.vx = Math.cos(this.angle) * this.speed; this.vy = Math.sin(this.angle) * this.speed;
  };
  const v = new T.Vector3(), v4 = new T.Vector4(), pend: any[] = [];
  const seen = (r: number) => { const m = Math.max(0, v.length() - r); v4.set(v.x, v.y, v.z, 1).applyMatrix4(sf.camera.projectionMatrix); return { m: Math.round(m), on: v4.w > -r && Math.abs(v4.x) < (1.05 * Math.abs(v4.w) + r * Math.abs(sf.camera.projectionMatrix.elements[0])) }; };
  const mesh = (o: any) => { const s = o.geometry.boundingSphere; o.updateWorldMatrix(true, false); v.copy(s.center).applyMatrix4(o.matrixWorld); return seen(s.radius); };
  const model = (s: any) => { const at = s?.surveyed?.anchor || s?.footprint?.centre; if (!at) return { m: null, on: false }; v.set((at[0] + 180) / 360, (180 - (180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + at[1] * Math.PI / 360))) / 360, 0).applyMatrix4(sf.worldFromMercatorM); return seen(Math.hypot(s.footprint?.lengthMetres || 0, s.footprint?.widthMetres || 0) / 2); };
  // Placed on the next drawn frame: the camera has moved on by then, as the rider sees it.
  const log = (tier: string, faded: unknown, waitedSince: number | undefined, where: () => any) => { if (R.go) pend.push({ tier, faded: !!faded, waitMs: waitedSince === undefined ? null : Math.round(performance.now() - waitedSince), where }); };
  vm.host.on('render', () => { for (const { where, ...e } of pend.splice(0)) R.arrivals.push({ ...e, ...where() }); });
  const wrap = (o: any, n: string, f: (b: any, a: any[], self: any) => any) => { const b = o[n]; if (typeof b !== 'function') throw new Error(`pop-in: no ${n} to watch`); o[n] = function (...a: any[]) { return f(b, a, this); }; };
  const tb = vm._threeBuildings, sl = vm._signatureLandmarks, wanted = new Map<string, number>(), asked = new Map<string, number>();
  wrap(tb, 'setDetailCentre', (b, a, self) => {
    const r = b.apply(self, a), n = 2 ** self.detailZoom;
    for (const k of wanted.keys()) if (!self.detailTiles.has(k)) wanted.delete(k);
    for (const k of self.detailTiles) if (!wanted.has(k)) {
      wanted.set(k, performance.now());
      if (!R.go) continue;
      const [x, y] = k.split('/').map(Number), mx = (a[0] + 180) / 360 * n, my = (1 - Math.asinh(Math.tan(a[1] * Math.PI / 180)) / Math.PI) / 2 * n, tileM = 40075016 * Math.cos(a[1] * Math.PI / 180) / n;
      R.askedM.push(Math.round(tileM * Math.hypot(Math.max(x - mx, 0, mx - x - 1), Math.max(y - my, 0, my - y - 1))));
    }
    return r;
  });
  wrap(tb, 'install', (b, a, self) => { const key = String(a[0]), was = self.chunks.get(key)?.mesh, r = b.apply(self, a), m = self.chunks.get(key)?.mesh; if (m && !was) log(key.split(':')[0], self.fading?.has(key), /^(near|extras):/.test(key) ? wanted.get(key.replace(/^\w+:/, '')) : undefined, () => mesh(m)); return r; });
  wrap(sl, '_logRequest', (b, a, self) => { asked.set(a[0].id, performance.now()); return b.apply(self, a); });
  wrap(sl, '_add', (b, a, self) => { const r = b.apply(self, a), e = self._entries.find((x: any) => x.spec.id === a[0].id); log('landmark', e && self._levelFades?.has(e), asked.get(a[0].id), () => model(a[0])); return r; });
}, [LINE, mps]);
if (opt('mbit', '')) { // a phone's connection from here on: --mbit 20, 60 ms a request
  const net = await page.context().newCDPSession(page); await net.send('Network.enable');
  await net.send('Network.emulateNetworkConditions', { offline: false, latency: 60, downloadThroughput: Number(opt('mbit', '')) * 125_000, uploadThroughput: 1e6 });
}
await page.waitForTimeout(6000);
await page.evaluate(() => { const w = window as any; w.__long.length = 0; w.__jobs.length = 0; w.__geo = 0; setInterval(() => { w.__geo = Math.max(w.__geo, w.canalRecallGame.vectorMap._threeBuildings.stats().geometryMB); }, 1000); w.__ride.go = true; });
await page.waitForTimeout(secs * 1000);
const got = await page.evaluate(() => { const w = window as any; return { arrivals: w.__ride.arrivals, askedM: w.__ride.askedM, rodeM: w.__ride.m, jobs: w.__jobs, long: w.__long, geometryMB: w.__geo, fin: w.canalRecallGame.vectorMap._threeBuildings.finishedHouses?.stats }; });
if (houses) {
  const recorded: Recorded[] = [];
  for (const key of await page.evaluate(() => [...(window as any).__kept].filter(([, d]) => d.arrays.positions[1].length).map(([k]) => k as string))) recorded.push(await page.evaluate(key => {
    const d = (window as any).__kept.get(key), b64 = (u: Uint8Array) => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
    return { ...d, key, arrays: Object.fromEntries(Object.entries<any>(d.arrays).map(([k, [t, u]]) => [k, [t, b64(u)]])) };
  }, key));
  console.log(await writeHouses(root, recorded));
}
await browser.close(); server.close();
if (out) fs.writeFileSync(out, JSON.stringify(got));

const ride: Ride = { ...got, wantedM: mps * secs }, v = judgePopIn(ride), show = (n: number | null, unit: string) => (n === null ? '-' : `${n} ${unit}`).padStart(8);
console.log(`${phone ? 'phone' : 'desktop'}, ${Math.round(got.rodeM)} m at ${mps} m/s; house detail asked for ${v.askedM ?? '-'} m ahead (middle of ${got.askedM.length})`);
for (const t of tiers(ride)) console.log(`  ${t.tier.padEnd(10)} ${String(t.shown).padStart(3)} on screen, ready at ${show(t.readyM, 'm')}, waited ${show(t.waitS, 's')}`);
console.log(`  building worker ${(got.jobs.reduce((s: number, j: any) => s + j.ms, 0) / 1000).toFixed(1)} s over ${got.jobs.length} jobs, ${v.emptyRooms} of ${v.roomJobs} room jobs empty; ${v.hard} jumped in; ${got.long.length} long tasks, ${got.long.reduce((s: number, e: number[]) => s + e[1], 0)} ms; building shapes at most ${Math.round(got.geometryMB)} MB`);
if (got.fin?.used) console.log(`  ready-made: ${got.fin.used} used, ${got.fin.otherSign} made of other buildings than asked, ${got.fin.noFile} not there, ${got.fin.failed} failed`);
if (errors.length) console.log(`page errors: ${errors.join(' | ')}`);
for (const f of v.faults) console.log(`FAIL ${f}`);
// A slow recording ride with three workers is not what is judged.
if (!houses) process.exitCode = v.faults.length || errors.length ? 1 : 0;
