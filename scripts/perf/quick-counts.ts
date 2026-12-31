// Quick performance counts: what each pinned view costs to draw, in about a minute, with no graphics card.
//   npm run perf:quick [-- --root <checkout>] [--views 'desktop westerkerk,phone belt-36s'] [--out file.json] [--record "<why>"]
//   --probe <file.js> evaluates one expression in the settled page and keeps its answer in --out.
// The slow gate (tests/e2e/frame-counts.spec.ts) needs 20-80 minutes a pose because software GL really draws each
// frame. Counts do not need pixels: here every draw, clear and blit is a no-op UNDER engine/glCounters.ts, which still
// counts it, so the page streams as fast as its own JavaScript allows. Shaders still compile and buffers still upload.
import { chromium, devices, type Browser } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { FRAME_POSES, type FramePose } from './framePoses';
import { judge, record, table, type Counts, type Recorded } from './quickBudget';

const argv = process.argv.slice(2);
const opt = (k: string, d: string) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const root = path.resolve(opt('root', path.join(import.meta.dirname, '../..')));
const defaultJobs = process.env.CI ? '2' : String(Math.min(4, Math.max(2, Math.floor(os.availableParallelism() / 3))));
const views = opt('views', 'desktop westerkerk,phone westerkerk,desktop belt-36s,phone belt-36s'), jobs = Number(opt('jobs', defaultJobs)), out = opt('out', ''), probe = opt('probe', '') && fs.readFileSync(opt('probe', ''), 'utf8');
const CHROME = [process.env.PW_CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/opt/pw-browsers/chromium'].find(p => p && fs.existsSync(p));

const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent((req.url ?? '/').replace(/\?.*/, ''));
  const rel = p === '/ride' ? 'canal-drive/index.html' : p.startsWith('/data/') || p.startsWith('/canal-drive/') ? p.slice(1) : `canal-drive${p}`;
  const f = path.join(root, 'public', path.normalize(rel));
  if (!f.startsWith(path.join(root, 'public')) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream', 'content-length': fs.statSync(f).size });
  fs.createReadStream(f).pipe(res);
});

/** Runs in the page before the game, after no-draw.js: the date and the dice are fixed, shader links are told apart. */
const init = () => {
  const P = WebGL2RenderingContext.prototype as any;
  // A program linked while three.js is drawing stalls that frame; one linked ahead of its first draw does not.
  const links = (window as any).__links = { ahead: 0, inFrame: 0, late: new Map<WebGLProgram, number>() }, link = P.linkProgram;
  P.linkProgram = function (p: WebGLProgram) {
    const lim = (Error as any).stackTraceLimit; (Error as any).stackTraceLimit = 60;
    const inFrame = /renderBufferDirect/.test(new Error().stack ?? ''); (Error as any).stackTraceLimit = lim;
    if (inFrame) { links.inFrame++; links.late.set(p, Math.round(performance.now())); } else links.ahead++;
    return link.call(this, p);
  };
  let seed = 0x5eed1234; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 0x100000000; };
  const Real = Date, start = performance.now(), base = Date.UTC(2026, 5, 18, 10), now = () => Math.floor(base + performance.now() - start);
  const Shifted: any = function (...a: any[]) { return new.target ? (a.length ? new (Real as any)(...a) : new Real(now())) : new Real(now()).toString(); };
  Object.setPrototypeOf(Shifted, Real); Shifted.prototype = Real.prototype; Shifted.now = now; (window as any).Date = Shifted;
  const long: number[][] = (window as any).__long = [];
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch { /* no long tasks */ }
};

async function measure(browser: Browser, pose: FramePose, device: string) {
  const t0 = Date.now(), log: string[] = [];
  const phone = device === 'phone';
  const ctx = await browser.newContext(phone ? devices['iPhone 13'] : { viewport: { width: 1512, height: 982 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage(); page.setDefaultTimeout(150_000);
  const errors: string[] = []; page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  await page.addInitScript('globalThis.__name = f => f'); // tsx names its functions with this helper
  await page.addInitScript({ path: path.join(import.meta.dirname, 'no-draw.js') });
  await page.addInitScript(init);
  const bytes: Record<string, number> = {};
  page.on('response', r => { const k = path.extname(new URL(r.url()).pathname) || 'other'; bytes[k] = (bytes[k] ?? 0) + Number(r.headers()['content-length'] ?? 0); });
  await page.route(u => !/^(127\.0\.0\.1|localhost)$/.test(u.hostname) && /^http/.test(u.protocol), r => r.abort());
  const { port } = server.address() as { port: number }, [lng, lat] = pose.rider, stamp = (s: string) => log.push(`${s} ${((Date.now() - t0) / 1000).toFixed(1)}`);
  // The pinned chase poses are the old high view: a phone's own chase frames itself (engine/aboveView.ts).
  await page.goto(`http://127.0.0.1:${port}/ride?travel=car&governor=0&glCounters=1${phone ? '&above=0' : '&tier=high'}#race=${lat},${lng},${lat},${lng},${pose.face[1]},${pose.face[0]}`);
  await page.waitForFunction(() => (window as any).canalRecallGame?.player?.x); stamp('player');
  await page.evaluate(() => { const g = (window as any).canalRecallGame; g.state = 4; g._quizFreezesRide = () => false; g.player.handleInput = () => {}; g.player.update = function () { this.speed = this.vx = this.vy = 0; }; });
  await page.waitForFunction(() => (window as any).canalRecallGame.vectorMap._threeBuildings?.ready); stamp('buildings');
  const hold = () => page.evaluate((pose: any) => {
    const vm = (window as any).canalRecallGame.vectorMap, cm = vm.cameraMap, g = vm._ownGround; let cam: any;
    if (pose.kind === 'eye') {
      const [lng, lat, alt] = pose.eye, ground = g?.ready ? g.heightAt([lng, lat]) : 0, run = alt * Math.tan(pose.pitch * Math.PI / 180), b = pose.bearing * Math.PI / 180;
      const o = cm.calculateCameraOptionsFromTo([lng, lat], alt + ground, [lng + run * Math.sin(b) / (111320 * Math.cos(lat * Math.PI / 180)), lat + run * Math.cos(b) / 111132], ground);
      cam = { center: o.center, zoom: o.zoom, bearing: o.bearing, pitch: o.pitch };
    } else cam = { center: pose.center, zoom: pose.zoom, bearing: pose.bearing, pitch: pose.kind === 'chase' ? vm.pitchForViewMode('chase') : pose.pitch };
    vm.sync = () => {}; vm.aimAtWorld = () => {}; vm.jumpToLngLat({ ...cam, elevation: g?.ready ? g.heightAt(cam.center) : 0 });
  }, pose as any);
  let last = '';
  const settle = async (what: string) => {
    const end = Date.now() + 150_000; let prev = '', stable = 0;
    while (Date.now() < end) {
      last = await page.evaluate(() => { const vm = (window as any).canalRecallGame.vectorMap; vm.settleTick?.(); const p = [...(vm.pendingWork?.() ?? [])]; if (vm._inventoryTrees?.busy?.()) p.push('trees'); return JSON.stringify([vm.worldSettled?.(), p, vm._threeBuildings?.stats?.()?.buildings, vm._signatureLandmarks?.shown?.size]); });
      const [w, p] = JSON.parse(last); stable = w.settled && !p.length && last === prev ? stable + 1 : 0; prev = last;
      if (stable >= 5) { stamp(what); return true; }
      await page.waitForTimeout(200);
    }
    stamp(`${what} TIMEOUT ${last.slice(0, 400)}`); return false;
  };
  await hold(); await settle('first');
  // House cells just outside the view's own set stay when they are there already, so two runs that streamed in another order
  // drew another set (3.62 and 3.81 M triangles at belt-36s, 26 Dec). Counted is the set this view asks for.
  await page.evaluate(() => { const b = (window as any).canalRecallGame.vectorMap._bakedCoarse; if (b) { b.keepM = -Infinity; if (b.replan()) b.host.coverageChanged(); } });
  await page.evaluate(() => { const g = (window as any).canalRecallGame.vectorMap._ownGround; if (g?.ready) { g.residencyAt = null; g.updateResidency(); } });
  await hold(); const settled = await settle('second');
  // Settled says that nothing is on its way that the game counts. A gate once measured 7 % more triangles than the same tree gave right after,
  // so the count itself has to hold still too: the same steady frame twice, two seconds apart.
  let before = '', steady = false;
  for (let k = 0; k < 15 && !steady; k++) {
    if (k) await page.waitForTimeout(k === 1 ? 500 : 1500);
    const now = await page.evaluate(async () => {
      const vm = (window as any).canalRecallGame.vectorMap, gl = (window as any).__canalPerf.gl, seen: number[][] = [];
      for (let i = 0; i < 5; i++) { const a = gl.report().total; await new Promise<void>(r => { vm.host.once('render', () => r()); vm.host.triggerRepaint(); }); const b = gl.report().total; seen.push([b.triangles - a.triangles, b.draws - a.draws]); }
      return String(seen.sort((a, b) => a[0] - b[0])[0]);
    });
    steady = now === before;
    if (before && !steady) stamp(`changed ${before} to ${now}`);
    before = now;
  }
  stamp(steady ? 'steady' : 'NEVER STEADY');
  const m = await page.evaluate(async (probe: string) => {
    const vm = (window as any).canalRecallGame.vectorMap, gl = (window as any).__canalPerf.gl, sf = vm._sharedFrame;
    const frame = async () => { const a = gl.report().total; await new Promise<void>(r => { vm.host.once('render', () => r()); vm.host.triggerRepaint(); }); const b = gl.report().total; return [b.triangles - a.triangles, b.draws - a.draws]; };
    gl.markWarm(); if (sf) sf.shadowAge = 0;
    const frames: number[][] = []; for (let k = 0; k < 5; k++) frames.push(await frame());
    frames.sort((a, b) => a[0] - b[0]); // the lowest is the steady frame: another one may redraw the shadow map as well
    const rep = gl.report(), progs = (vm.host.renderer.info.programs ?? []).map((p: any) => ({ name: p.name, used: p.usedTimes, key: p.cacheKey, late: (window as any).__links.late.get(p.program) ?? 0 }));
    return { frames, rep, progs, cells: [...(vm._bakedCoarse?.residents?.keys() ?? [])].sort().join(' '), heapMB: Math.round(((performance as any).memory?.usedJSHeapSize ?? 0) / 1e6), long: (window as any).__long, links: { ahead: (window as any).__links.ahead, inFrame: (window as any).__links.inFrame }, probe: probe ? (0, eval)(probe) : undefined };
  }, probe);
  await ctx.close();
  return { pose: pose.name, device, settled: settled && steady, triangles: m.frames[0][0], draws: m.frames[0][1], frames: m.frames, programs: m.progs.length, linksInFrame: m.links.inFrame, linksAhead: m.links.ahead, gpuMB: m.rep.resident.totalDecodedMB, gateMB: m.rep.resident.totalMB, loadMB: Math.round(Object.values(bytes).reduce((a, b) => a + b, 0) / 1e5) / 10, bytes, heapMB: m.heapMB, longMs: m.long.reduce((s: number, e: number[]) => s + e[1], 0), owners: m.rep.byOwner, resident: m.rep.resident.byOwner, progs: m.progs, probe: m.probe, cells: m.cells, errors, log, secs: Math.round((Date.now() - t0) / 1000) };
}

await new Promise<void>(r => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ ...(CHROME ? { executablePath: CHROME } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
const todo = views.split(',').map(v => { const [device, name] = v.split(' '), pose = FRAME_POSES.find(p => p.name === name); if (!pose || !/^(desktop|phone)$/.test(device)) throw new Error(`no view "${v}": desktop or phone, then a pose of framePoses.ts`); return { view: v, device, pose }; });
const counts: Record<string, Counts | null> = {}, rows: Record<string, unknown>[] = [];
for (const { view } of todo) counts[view] = null; // not measured until it is
await Promise.all(Array.from({ length: jobs }, async () => { for (let v; (v = todo.shift());) {
  // One more try: a page that fails to start says nothing about the change. Counts that are too high are never retried.
  for (let k = 0; k < 2 && !counts[v.view]; k++) {
    const r = await measure(browser, v.pose, v.device).catch(e => ({ error: String(e).slice(0, 500) }));
    if ('error' in r) { console.log(`${v.view}: ${r.error}`); continue; }
    rows.push({ view: v.view, ...r });
    if (r.settled) counts[v.view] = { triangles: r.triangles, draws: r.draws, programs: r.programs, linksInFrame: r.linksInFrame, gpuMB: r.gpuMB, loadMB: r.loadMB };
    console.log(`${v.view}: ${r.settled ? 'measured' : 'NOT SETTLED'} in ${r.secs} s (${r.log.join(', ')}); JS heap ${r.heapMB} MB${r.errors.length ? `; page errors: ${r.errors.join(' | ')}` : ''}`);
  }
} }));
await browser.close(); server.close();
if (out) fs.writeFileSync(out, JSON.stringify(rows, null, 1));

const file = path.join(import.meta.dirname, '../../tests/perf/quick-counts.json');
const recorded: Recorded | null = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
const why = opt('record', '');
if (why) {
  const measured = Object.fromEntries(Object.entries(counts).filter((e): e is [string, Counts] => !!e[1]));
  if (Object.keys(measured).length < Object.keys(counts).length) { console.error('Not recorded: a view was not measured.'); process.exit(1); }
  fs.writeFileSync(file, `${JSON.stringify(record(recorded, measured, why, new Date().toISOString().slice(0, 10)), null, 1)}\n`);
  console.log(`Recorded in ${path.relative(process.cwd(), file)}.`);
} else {
  const v = judge(recorded ?? { views: {}, history: [] }, counts);
  console.log(table(v.rows));
  for (const view of v.missing) console.log(`FAIL ${view}: ${counts[view] ? 'never recorded' : 'not measured'}`);
  if (!v.ok) {
    const detail = out || path.join(os.tmpdir(), `quick-counts-${process.pid}.json`);
    if (!out) fs.writeFileSync(detail, JSON.stringify(rows, null, 1));
    console.log(`A view got heavier than recorded. What it drew: ${detail} (owners, resident, progs). Worth it? npm run perf:quick -- --record "<why>"`);
  }
  process.exitCode = v.ok ? 0 : 1;
}
