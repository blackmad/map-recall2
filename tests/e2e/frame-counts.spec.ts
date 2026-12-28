// no-draw: it counts what a frame asks for, and the game's own counter (engine/glCounters.ts) sits above the switched-off drawing.
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { settleForShot, settleWorld, useEngine, type ShotWorld } from './helpers';
import { DEPTH_POSES, FRAME_POSES, type FramePose } from '../../scripts/perf/framePoses';
import { evaluateFrameBudget, formatFrameGate, type FrameBudget, type PoseResult, type Profile } from '../../scripts/perf/frameBudgetGate';

// Frame counts at the pinned poses (perf end-game lane 1, 2026-11-28; plan docs/handoffs/perf-endgame-plan-20261128.md
// §3): triangles and draws per frame (every pass, shadow included), GL programs and resident GPU MB, at each pose of
// scripts/perf/framePoses.ts, against the FIXED ceilings in tests/perf/frame-budget.json. Counts, not timing: they do
// not depend on machine load, so they hold on the shared Mac and on CI's software GL.
//   rm -rf artifacts/frame-counts; PW_PORT=<port> BUNDLES_DIR=<scratch> /tmp/canal-pw.sh npx playwright test tests/e2e/frame-counts.spec.ts --workers=1
//   npx tsx scripts/perf/frame-budget-gate.ts      # the gate over what this wrote (exits 1 when over or not measured)
// Each pose is a fresh page: `?tier=high&governor=0&glCounters=1` (desktop; the iPhone project keeps its own touch
// tier), Math.random seeded, the rider parked and deaf to input, the world camera held (`sync` stubbed) at the pose,
// the world settled (settleForShot: tiers, landmark GLBs, facades within 800 m, building count steady), the ground
// re-planned at the pose and the camera jumped again (world-v1-ab.spec.ts fixedShot), the wall clock fixed, then
// FRAME_COUNT_FRAMES (5) frames forced and counted. A pose that does not settle is "not measured" and fails.
// FRAME_POSES=westerkerk,belt-36s picks poses (DEPTH_POSES names too, ungated); FRAME_COUNTS_REPORT_ONLY=1 writes results without failing (pinning).
const OUT = 'artifacts/frame-counts';
const DIAG = 'artifacts/frame-counts-diag';
const BUDGET: FrameBudget = JSON.parse(readFileSync('tests/perf/frame-budget.json', 'utf8'));
const FRAMES = BUDGET.frames;
const PICK = (process.env.FRAME_POSES ?? '').split(',').filter(Boolean);
// A picked name may also be a street-depth pose (DEPTH_POSES): counted and written, never gated (no frame-budget.json row).
const POSES = PICK.length ? [...FRAME_POSES, ...DEPTH_POSES].filter(p => PICK.includes(p.name)) : FRAME_POSES;
const REPORT_ONLY = !!process.env.FRAME_COUNTS_REPORT_ONLY;
// Wall-clock allowance multiplier for slow GL (CI's software GL takes ~10 s a frame at the desktop pose's 3024 x 1964
// drawing buffer, so a 150 s settle saw three polls and gave up on a settled world, run 33999be021).
// FRAME_COUNTS_TIME_SCALE=6 stretches every wait and the test timeout; the counts and the criteria are unchanged.
const TIME_SCALE = Math.max(1, Number(process.env.FRAME_COUNTS_TIME_SCALE) || 1);
const ms = (base: number) => Math.round(base * TIME_SCALE);
// FRAME_COUNTS_SETTLE_DPR=1: the world streams in (first jump, ground re-plan) at this pixel ratio, then the device's
// ratio is restored before the second jump's settle and the counted frames. On CI's software GL a desktop frame at
// DPR 2 took ~18 s (trace of run 46233441781), so landmark installs (one per frame) never finished in 900 s; at DPR 1
// a frame fills a quarter of the pixels. The counted frames are always at the device's ratio. The ratio is set as soon
// as the frame host exists (the start's own landmark loads stream at it too; CI's belt-36s took 513 s to reach the
// buildings at DPR 2). Lane r25-b: at DPR 1 CI still installed a landmark pair every ~20 s (each precompile and upload
// waits behind the queued software-GL frames), 135 of belt-36s's ~250 after 40 min; CI's workflow streams at 0.25.
// The Mac at 0.25 counts the same triangles and draws as at 2 at westerkerk, nassaukade, s3-slab-user and belt-36s.
const SETTLE_DPR = Number(process.env.FRAME_COUNTS_SETTLE_DPR) || 0;
// Frame budget notches (perf end-game lane 2, engine/frameBudget.ts): FRAME_NOTCHES=0,1,2,3,4 re-counts the settled pose at
// each notch in the same page (`__canalPerf.detail.set(n)`, settled again, the shadow map redrawn so every notch counts
// its shadow pass) with the census's far share and weighted count, into artifacts/frame-counts-notches/<profile>/.
// FRAME_COUNTS_QS=<a=b&c=d> adds query parameters (`frameBudget=0` for the A side of the notch-0 identity check);
// FRAME_COUNTS_HASH=1 records a hash of the drawn pixels of the first counted frame (and of each notch's).
// An entry `a` is notch 0 with the §2 "always" far levels (`?farLevels=1`); FRAME_COUNTS_SHOTS=<dir> screenshots each one.
const NOTCHES = (process.env.FRAME_NOTCHES ?? '').split(',').filter(Boolean).map(v => (v === 'a' ? 'a' : Number(v))).filter(n => n === 'a' || (Number.isInteger(n) && n >= 0)) as (number | 'a')[];
const SHOTS = process.env.FRAME_COUNTS_SHOTS ?? '';
const EXTRA_QS = process.env.FRAME_COUNTS_QS ?? '';
const HASH = !!process.env.FRAME_COUNTS_HASH;
const NOTCH_OUT = process.env.FRAME_NOTCHES_OUT ?? 'artifacts/frame-counts-notches';
// The detail block's look-ahead never reads a slow frame as a stall (see the init script); FRAME_COUNTS_STALLS=1 lets it.
const NO_STALLS = process.env.FRAME_COUNTS_STALLS !== '1';
// The wall clock the page sees: a Thursday noon in Amsterdam, so nothing that reads the date (market days and hours)
// changes the frame from one day to the next. Date alone, starting at that instant and running at wall-clock speed;
// timers, rAF and performance.now are the browser's own. Not page.clock.setFixedTime: that installs Playwright's fake
// timers, and its Date never advances. SharedFrame.compileAsync (rendererShared/sharedFrame.ts) ends its program poll
// on Date.now() + 2 s, so under the fake clock a landmark's precompile only ended when the fake setTimeout chain came
// round, about once a frame: on CI's software GL (frames of seconds) landmark installs, two at a time, ran past the
// 900 s settle and belt-36s / s3-slab-user sat on pending ["landmarks"] (lane r25-b: 11 s open with every program
// ready, locally under SwiftShader). FRAME_COUNTS_CLOCK=0 leaves the clock alone.
const FIXED_CLOCK = process.env.FRAME_COUNTS_CLOCK === '0' ? null : new Date('2026-06-18T10:00:00Z');
let SHA: string | null = null;
try { SHA = execFileSync('git', ['rev-parse', '--short=10', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { SHA = null; }

let context: BrowserContext | null = null;
test.afterEach(async () => { await context?.close(); context = null; });
test.beforeEach(({}, info) => { test.skip(info.project.name !== 'desktop' && info.project.name !== 'iphone', 'desktop and iphone profiles only'); });

// Diagnostics (lane r25-b): what the page's world is made of at each settle step, written to
// artifacts/frame-counts-diag/<pose>.<profile>.diag.json (outside the gate's results dir and its */<profile>/*.json copy) so a CI pose that differs from
// the Mac or never settles says why: GL renderer, the facade detail block and its chunks, landmark loads in flight.
async function probeWorld(page: Page): Promise<unknown> {
  return page.evaluate(() => {
    const w = window as any, vm = w.canalRecallGame?.vectorMap, tb = vm?._threeBuildings, s = vm?._signatureLandmarks;
    let gpu: string | null = null, parallel: boolean | null = null;
    try { const gl = vm.host.renderer.getContext(), d = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String(gl.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); parallel = !!gl.getExtension('KHR_parallel_shader_compile'); } catch { /* diagnostics only */ }
    const chunks: unknown[] = [];
    if (tb?.chunks) for (const [key, c] of tb.chunks) if (/^(near|extras):/.test(key)) chunks.push({ key, n: c?.source?.length ?? null, idx: c?.mesh?.geometry?.index?.count ?? c?.mesh?.geometry?.attributes?.position?.count ?? null });
    const specOf = (id: string) => s?.models?.find((m: any) => m.id === id);
    return {
      t: Math.round(performance.now()), gpu, parallel, pixelRatio: vm?.host?.getPixelRatio?.() ?? null,
      detail: tb ? { tiles: [...(tb.detailTiles ?? [])], block: tb.detailBlockState ?? null, speed: tb.motion?.speed ?? null, rider: tb.rider ?? null, features: tb.lastFeatures?.length ?? null, chunks } : null,
      landmarks: s ? { pending: [...(s._pending?.keys?.() ?? [])].map((id: string) => { const m = specOf(id); return { id, name: m?.name ?? null, factory: !!m?.sceneFactory, shared: !!m?.sharedModel }; }), shown: s.shown?.size ?? null, failed: [...(s._failed ?? [])].slice(0, 20), suspended: !!s._suspended, requests: (w.__canalRecallLandmarkRequests ?? []).slice(-12), compiles: w.__frameCountsCompiles ? { started: w.__frameCountsCompiles.started, resolved: w.__frameCountsCompiles.resolved, dateNow: Date.now(), open: w.__frameCountsCompiles.open.map((rec: any) => {
        const r = vm._sharedFrame?.renderer, notReady: unknown[] = [];
        for (const m of rec.mats ?? []) { let st: unknown; try { const prog = r.properties.get(m)?.currentProgram; st = prog ? prog.isReady?.() : 'no program'; if (st !== true) notReady.push({ m: m.type, name: m.name, st, prog: prog?.name ?? null }); } catch (e) { notReady.push({ m: m?.type, err: String(e).slice(0, 80) }); } }
        return { name: rec.name, at: rec.at, dateAt: rec.dateAt, mats: rec.mats?.length ?? null, notReady: notReady.slice(0, 6) };
      }) } : null, loads: w.__frameCountsLoads ?? null } : null,
      host: vm?.host?.stats ? { ...vm.host.stats } : null,
      pendingWork: vm?.pendingWork?.() ?? null, detailCalls: w.__frameCountsDetailCalls ?? null,
    };
  });
}

// Landmarks without frames (lane r25-b). On CI's software GL a frame at s3-slab-user takes ~4 s even at DPR 0.25 (5 M
// triangles of vertex work), and every step of a landmark's load (fetch, decode, precompile, place) waits behind the
// queued frames: ~10 s a landmark, two in flight, so s3-slab-user had 214 of its landmarks after 30 min and the test
// timed out. While the only pending work is landmarks, this stops the frame host, lets the loads run, and starts it
// again the moment anything else is pending, the loads are done, or they stop moving for 15 s (a step that needs a
// frame then gets 3 s of frames). A real hang still fails: settleForShot afterwards, with frames, must see no pending
// work. FRAME_COUNTS_DRAIN=0 turns it off.
const DRAIN = process.env.FRAME_COUNTS_DRAIN !== '0';
async function drainLandmarks(page: Page, timeoutMs: number): Promise<{ pausedMs: number; polls: number }> {
  const start = Date.now();
  let paused = false, pausedAt = 0, pausedMs = 0, polls = 0, lastKey = '', lastMove = Date.now();
  const host = (run: boolean) => page.evaluate((on: boolean) => { const h = (window as any).canalRecallGame.vectorMap.host; if (on) { h.start(); h.triggerRepaint(); } else h.stop(); }, run);
  try {
    while (Date.now() - start < timeoutMs) {
      polls++;
      const now = await page.evaluate(() => {
        const vm = (window as any).canalRecallGame.vectorMap, s = vm._signatureLandmarks;
        return { pending: (vm.pendingWork?.() ?? []) as string[], key: `${s?.shown?.size ?? 0}|${[...(s?._pending?.keys?.() ?? [])].join(',')}` };
      });
      if (now.key !== lastKey) { lastKey = now.key; lastMove = Date.now(); }
      const onlyLandmarks = now.pending.length === 1 && now.pending[0] === 'landmarks';
      if (!onlyLandmarks) break;
      if (!paused && Date.now() - lastMove < 15_000) { await host(false); paused = true; pausedAt = Date.now(); }
      else if (paused && Date.now() - lastMove >= 15_000) {
        await host(true); paused = false; pausedMs += Date.now() - pausedAt;
        await page.waitForTimeout(3_000);
        lastMove = Date.now();
        continue;
      }
      await page.waitForTimeout(500);
    }
  } finally {
    if (paused) { pausedMs += Date.now() - pausedAt; await host(true); }
  }
  return { pausedMs, polls };
}

async function holdPose(page: Page, pose: FramePose): Promise<{ center: number[]; zoom: number; bearing: number; pitch: number }> {
  return page.evaluate((pose: any) => {
    const vm = (window as any).canalRecallGame.vectorMap, cm = vm.cameraMap, g = vm._ownGround;
    let cam: { center: number[]; zoom: number; bearing: number; pitch: number };
    if (pose.kind === 'eye') {
      const [lng, lat, alt] = pose.eye, ground = g?.ready ? g.heightAt([lng, lat]) : 0;
      const run = alt * Math.tan(pose.pitch * Math.PI / 180), b = pose.bearing * Math.PI / 180;
      const to = [lng + run * Math.sin(b) / (111320 * Math.cos(lat * Math.PI / 180)), lat + run * Math.cos(b) / 111132];
      const o = cm.calculateCameraOptionsFromTo([lng, lat], alt + ground, to, ground);
      cam = { center: o.center, zoom: o.zoom, bearing: o.bearing, pitch: o.pitch };
    } else cam = { center: pose.center, zoom: pose.zoom, bearing: pose.bearing, pitch: pose.kind === 'chase' ? vm.pitchForViewMode('chase') : pose.pitch };
    vm.sync = () => {}; vm.aimAtWorld = () => {};
    vm.jumpToLngLat({ ...cam, elevation: g?.ready ? g.heightAt(cam.center) : 0 });
    return cam;
  }, pose as any);
}

for (const pose of POSES) {
  test(`frame counts: ${pose.name}`, async ({ browser, baseURL }, info) => {
    test.setTimeout(ms(420_000));
    const profile = info.project.name as Profile;
    // Desktop: David's 14-inch MacBook Pro frame (tests/perf/budgets.json _desktopPerfViewport: 1512 x 982 CSS px at
    // DPR 2). iPhone: the project's device (iPhone 13, touch).
    const { viewport, deviceScaleFactor, isMobile, hasTouch, userAgent } = info.project.use as any;
    context = await browser.newContext(profile === 'desktop'
      ? { baseURL, viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 }
      : { baseURL, viewport, deviceScaleFactor, isMobile, hasTouch, userAgent });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(String(e.message).slice(0, 300)));
    if (FIXED_CLOCK) await page.addInitScript((base: number) => {
      const Real = Date, start = performance.now(), now = () => Math.floor(base + performance.now() - start);
      const Shifted = function (this: unknown, ...args: unknown[]) {
        if (!new.target) return new Real(now()).toString();
        return args.length ? new (Real as any)(...args) : new Real(now());
      } as unknown as DateConstructor;
      Object.setPrototypeOf(Shifted, Real);
      (Shifted as any).prototype = Real.prototype;
      (Shifted as any).now = now;
      (window as any).Date = Shifted;
    }, FIXED_CLOCK.getTime());
    await page.addInitScript(() => { let seed = 0x5eed1234; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 0x100000000; }; });
    await page.route(/3dbag|cesium3dtiles/i, route => route.abort());
    await page.route(/ingest\.(us\.)?sentry\.io|google-analytics|googletagmanager/, route => route.fulfill({ status: 200, body: '{}' }));
    await page.addInitScript(({ noStalls, settleDpr }: { noStalls: boolean; settleDpr: number }) => {
      const w = window as any;
      if (settleDpr) {
        const early = setInterval(() => {
          const host = w.canalRecallGame?.vectorMap?.host;
          if (!host?.setPixelRatio) return;
          clearInterval(early);
          w.__frameCountsDeviceRatio = host.getPixelRatio();
          host.setPixelRatio(settleDpr);
        }, 0);
      }
      w.__canalRecallLandmarkRequests = [];
      // The detail block's history (diagnostics): every setDetailCentre call until the harness holds the pose.
      const calls: unknown[] = w.__frameCountsDetailCalls = [];
      const hook = setInterval(() => {
        const tb = w.canalRecallGame?.vectorMap?._threeBuildings;
        if (!tb?.setDetailCentre) return;
        clearInterval(hook);
        // No stalls (FRAME_COUNTS_STALLS=1 off): the facade detail block's look-ahead (streamingLookAhead.ts
        // MotionEstimate) reads a gap over 2 s between frames as a stall and forgets the rider's motion. The start's
        // subject jitter (westerkerk: rider, 21 m north, rider) leads the block south on the Mac (frames ~1 s apart),
        // and the hysteresis then keeps that half (the rider stands at 0.45 of the z16 tile, inside the 0.12 band). On
        // CI's software GL the start frames are > 2 s apart, the jitter read as stalls, the block took the north half:
        // +107k extras and +53k near-facade triangles (319k / 177k vs 212k / 125k), westerkerk 1.6 % over its ceiling.
        // The estimate here sees at most 1999 ms between updates, so the same positions give the same block as on a
        // machine whose frames are not stalls. A no-op on the Mac (its gaps are under 2 s).
        const m = tb.motion;
        if (noStalls && m?.update) {
          const update = m.update.bind(m);
          let lastReal: number | null = null, virtual = 0;
          m.update = (lng: number, lat: number, t: number) => {
            virtual += lastReal === null ? 0 : Math.min(Math.max(0, t - lastReal), 1999);
            lastReal = t;
            update(lng, lat, virtual);
          };
        }
        const orig = tb.setDetailCentre.bind(tb);
        tb.setDetailCentre = (lng: number, lat: number) => {
          orig(lng, lat);
          const b = tb.detailBlockState, last = calls[calls.length - 1] as any;
          const rec = { t: Math.round(performance.now()), lng: +lng.toFixed(6), lat: +lat.toFixed(6), v: +(tb.motion?.speed ?? 0).toFixed(2), b: b ? `${b.x}/${b.y} ${b.dx},${b.dy} n${b.keys.length}` : null, n: 1 };
          if (last && last.lng === rec.lng && last.lat === rec.lat && last.b === rec.b) last.n++; else if (calls.length < 400) calls.push(rec);
        };
      }, 0);
    }, { noStalls: NO_STALLS, settleDpr: SETTLE_DPR });
    await useEngine(page);
    const [lng, lat] = pose.rider, face = pose.face;
    const query = ['engine=own', 'travel=car', 'governor=0', 'glCounters=1', profile === 'desktop' ? 'tier=high' : 'above=0', EXTRA_QS].filter(Boolean).join('&');
    await page.goto(`/canal-drive/?${query}#race=${lat},${lng},${lat},${lng},${face[1]},${face[0]}`);
    await expect.poll(() => page.evaluate(() => Boolean((window as any).canalRecallGame?.player?.x)), { timeout: ms(150_000) }).toBe(true);
    await page.evaluate(() => {
      const g = (window as any).canalRecallGame;
      g.state = 4; g._quizFreezesRide = () => false; g.player.handleInput = () => {};
      g.player.update = function () { this.speed = 0; this.vx = 0; this.vy = 0; };
    });
    await expect.poll(() => page.evaluate(() => { const vm = (window as any).canalRecallGame.vectorMap; return vm.engine === 'own' && !!vm._threeBuildings?.ready; }), { timeout: ms(180_000) }).toBe(true);
    // Hold, settle, re-plan the ground at the pose (its ring LOD depends on the path that led there), settle, jump
    // again over the landed ground, settle for a shot (world-v1-ab.spec.ts fixedShot's sequence).
    await page.evaluate(() => {
      const w = window as any, vm = w.canalRecallGame.vectorMap, sf = vm._sharedFrame, s = vm._signatureLandmarks;
      const c = w.__frameCountsCompiles = { started: 0, resolved: 0, open: [] as unknown[] };
      if (sf?.compileAsync) { const orig = sf.compileAsync.bind(sf); sf.compileAsync = (o: any, ...rest: any[]) => {
        c.started++;
        const rec: any = { name: o?.name ?? o?.type ?? '?', at: Math.round(performance.now()), dateAt: Date.now() };
        const r = sf.renderer, rc = r?.compile;
        // The materials this compile waits on, so a probe can say which program never reports ready.
        if (rc) r.compile = (...a: any[]) => { const out = rc.apply(r, a); rec.mats = out ? [...out] : []; return out; };
        let p: Promise<void>;
        try { p = orig(o, ...rest); } finally { if (rc) r.compile = rc; }
        c.open.push(rec);
        return p.finally(() => { c.resolved++; c.open.splice(c.open.indexOf(rec), 1); });
      }; }
      const l = w.__frameCountsLoads = { started: 0, done: 0, failed: 0, open: [] as string[] };
      const loader = s?._loader;
      if (loader?.load) { const orig = loader.load.bind(loader); loader.load = (url: string, ok: any, progress: any, fail: any) => { l.started++; l.open.push(url); const end = () => l.open.splice(l.open.indexOf(url), 1); return orig(url, (g: any) => { l.done++; end(); ok?.(g); }, progress, (e: any) => { l.failed++; end(); fail?.(e); }); }; }
    });
    const diag: unknown[] = [];
    const writeDiag = async (step: string) => {
      try { diag.push({ step, ...(await probeWorld(page) as object) }); } catch (e) { diag.push({ step, error: String(e).slice(0, 200) }); }
      mkdirSync(DIAG, { recursive: true });
      writeFileSync(`${DIAG}/${pose.name}.${profile}.diag.json`, JSON.stringify(diag, null, 1));
    };
    await writeDiag('ready');
    // One settle step: the streaming tiers with frames, the landmark loads without them (drainLandmarks), then the shot
    // check with frames, all inside the step's allowance.
    const drained: unknown[] = [];
    const settleStep = async (where: string, budgetMs: number): Promise<ShotWorld> => {
      const t0 = Date.now();
      if (DRAIN) {
        await settleWorld(page, where, budgetMs);
        drained.push({ where, ...(await drainLandmarks(page, Math.max(0, budgetMs - (Date.now() - t0)))) });
      }
      return settleForShot(page, where, Math.max(ms(30_000), budgetMs - (Date.now() - t0)));
    };
    const deviceRatio: number | null = SETTLE_DPR ? await page.evaluate((r: number) => { const w = window as any, h = w.canalRecallGame.vectorMap.host, d = w.__frameCountsDeviceRatio ?? h.getPixelRatio(); h.setPixelRatio(r); return d; }, SETTLE_DPR) : null;
    await holdPose(page, pose);
    await settleStep(`${pose.name} first jump`, ms(150_000));
    await writeDiag('first jump');
    await page.evaluate(() => { const g = (window as any).canalRecallGame.vectorMap._ownGround; if (g?.centre && g.ready) { g.residencyAt = null; g.updateResidency(); } });
    await settleStep(`${pose.name} ground re-planned`, ms(120_000));
    await writeDiag('ground re-planned');
    if (deviceRatio !== null) await page.evaluate((d: number) => (window as any).canalRecallGame.vectorMap.host.setPixelRatio(d), deviceRatio);
    const camera = await holdPose(page, pose);
    const world = await settleStep(`${pose.name} second jump`, ms(150_000));
    await writeDiag('second jump');
    // FRAMES forced frames, each counted alone (engine/glCounters.ts totals before and after one host render).
    const measured = await page.evaluate(async ({ n, hash }: { n: number; hash: boolean }) => {
      const vm = (window as any).canalRecallGame.vectorMap, perf = (window as any).__canalPerf, gl = perf?.gl;
      if (!gl) return null;
      gl.markWarm();
      // The shadow map's age refresh (sharedFrame.ts: redrawn every shadowRefreshFrames = 120 main passes even when
      // nothing moved) lands on a counted frame by chance: the Mac's runs counted at age 101-105, CI's belt-36s caught
      // one (frame 2 of 5: 4.36 M vs 2.46 M triangles, "forced frames disagree by 43.56 %"). The ceilings are the
      // steady frame's, so the age restarts here and five frames never reach it; a redraw for a real change (the
      // box or the casters moved) still lands in the counts and fails the spread check.
      if (vm._sharedFrame && typeof vm._sharedFrame.shadowAge === 'number') vm._sharedFrame.shadowAge = 0;
      const frames: { triangles: number; draws: number }[] = [], shadows: { age: number | null; redraw: number }[] = [];
      let pixelHash: string | null = null;
      // FNV-1a over every 7th byte of the drawn buffer, read inside the render event (before it is composited).
      const hashFrame = () => {
        const c = vm.host.renderer.getContext(), w = c.drawingBufferWidth, h = c.drawingBufferHeight, px = new Uint8Array(w * h * 4);
        c.readPixels(0, 0, w, h, c.RGBA, c.UNSIGNED_BYTE, px);
        let x = 0x811c9dc5; for (let i = 0; i < px.length; i += 7) { x ^= px[i]; x = Math.imul(x, 0x01000193) >>> 0; }
        return `${w}x${h}:${x.toString(16)}`;
      };
      const sf = vm._sharedFrame;
      for (let k = 0; k < n; k++) {
        const a = gl.report().total, age = sf?.shadowAge ?? null, r0 = sf?.shadowRedraws ?? 0;
        await new Promise<void>(r => { vm.host.once('render', () => { if (hash && k === 0) pixelHash = hashFrame(); r(); }); vm.host.triggerRepaint(); });
        const b = gl.report().total;
        frames.push({ triangles: Math.round(b.triangles - a.triangles), draws: b.draws - a.draws });
        shadows.push({ age, redraw: (sf?.shadowRedraws ?? 0) - r0 });
      }
      const rep = gl.report();
      const tb = vm._threeBuildings;
      const detail = tb ? { tiles: [...(tb.detailTiles ?? [])], block: tb.detailBlockState ?? null, speed: tb.motion?.speed ?? null, rider: tb.rider ?? null, installs: tb.detailInstalls ?? null } : null;
      return { detail, shadows, frames, programs: vm.host.renderer.info.programs?.length ?? null, gpuMB: rep.resident.totalMB, tier: perf.tier ?? null, pixelRatio: vm.host.getPixelRatio?.() ?? null, byOwner: rep.byOwner.slice(0, 12), gpuDecodedMB: rep.resident.totalDecodedMB, residentByOwner: rep.resident.byOwner?.slice(0, 60) ?? null, compiles: rep.sinceWarm.compiles, pixelHash, notch: vm.detailNotch ?? null };
    }, { n: FRAMES, hash: HASH });
    const result: PoseResult & Record<string, unknown> = {
      pose: pose.name, profile, settled: !!(world.settled && measured), unsettled: world.settled ? (measured ? undefined : 'glCounters missing') : world,
      frames: measured?.frames ?? [], programs: measured?.programs ?? null, gpuMB: measured?.gpuMB ?? null,
      tier: measured?.tier ?? null, pixelRatio: measured?.pixelRatio ?? null, sha: SHA, at: new Date().toISOString(),
      camera, drained, detail: measured?.detail ?? null, shadows: measured?.shadows ?? null, byOwner: measured?.byOwner ?? null, gpuDecodedMB: measured?.gpuDecodedMB ?? null, residentByOwner: measured?.residentByOwner ?? null, compilesDuringFrames: measured?.compiles ?? null, errors: errors.slice(0, 5),
      pixelHash: measured?.pixelHash ?? null, notch: measured?.notch ?? null, query,
    };
    mkdirSync(`${OUT}/${profile}`, { recursive: true });
    writeFileSync(`${OUT}/${profile}/${pose.name}.json`, JSON.stringify(result, null, 1));
    console.log(`frame-counts ${profile} ${pose.name}: ${JSON.stringify({ settled: result.settled, frames: result.frames, programs: result.programs, gpuMB: result.gpuMB, tier: result.tier, pr: result.pixelRatio })}`);
    // Who holds the resident MB (glCounters resident.byOwner, 4-byte texels as the gate counts them): the job log is
    // readable where the artifacts are not, so a gpuMB rise can be attributed from CI alone (2026-12-18 overrun hunt).
    if (measured?.residentByOwner) console.log(`frame-counts ${profile} ${pose.name} resident (decoded ${measured.gpuDecodedMB} MB): ${measured.residentByOwner.slice(0, 15).map(o => `${o.owner} ${o.MB}`).join(' | ')}`);
    if (NOTCHES.length && result.settled) {
      const rows: Record<string, unknown>[] = [];
      for (const notch of NOTCHES) {
        await page.evaluate((n: number | 'a') => (window as any).__canalPerf.detail.set(n === 'a' ? 0 : n, n === 'a'), notch);
        // The levers' work: detail regroups, landmark level loads, the tree rebuild, the far hand-over, the dissolves.
        await expect.poll(() => page.evaluate(() => { const s = (window as any).canalRecallGame.vectorMap.extras?.signature; return !s || !s._entries?.some((e: any) => e.levelLoading) && !(s._lodLoads > 0); }), { timeout: 60_000 }).toBe(true);
        const w = await settleForShot(page, `${pose.name} notch ${notch}`, 120_000);
        await page.waitForTimeout(1500);
        const row = await page.evaluate(async ({ n, hash }: { n: number; hash: boolean }) => {
          const vm = (window as any).canalRecallGame.vectorMap, gl = (window as any).__canalPerf.gl;
          vm._sharedFrame.frameCensus(); // installs the shadow pass counter
          vm._sharedFrame.invalidateShadows();
          const frames: { triangles: number; draws: number }[] = [];
          let pixelHash: string | null = null, census: any = null;
          for (let k = 0; k < n; k++) {
            const a = gl.report().total;
            await new Promise<void>(r => { vm.host.once('render', () => {
              if (hash && k === n - 1) { const c = vm.host.renderer.getContext(), W = c.drawingBufferWidth, H = c.drawingBufferHeight, px = new Uint8Array(W * H * 4); c.readPixels(0, 0, W, H, c.RGBA, c.UNSIGNED_BYTE, px); let x = 0x811c9dc5; for (let i = 0; i < px.length; i += 7) { x ^= px[i]; x = Math.imul(x, 0x01000193) >>> 0; } pixelHash = `${W}x${H}:${x.toString(16)}`; }
              r();
            }); vm.host.triggerRepaint(); });
            const b = gl.report().total;
            frames.push({ triangles: Math.round(b.triangles - a.triangles), draws: b.draws - a.draws });
            if (k === 0) census = vm.frameCensus();
          }
          const tb = vm._threeBuildings, bc = vm._bakedCoarse?.stats?.(), trees = vm.extras?.trees;
          const lm = vm.extras?.signature?._entries ?? [];
          return {
            notch: vm.detailNotch, frames, census, pixelHash, gpuMB: gl.report().resident.totalMB,
            detailTiles: tb?.detailTiles?.size ?? null, bakedReleased: bc?.released ?? null, bakedDrawn: bc?.drawn ?? null,
            trees: trees?.debugTrees ?? null, landmarkLevels: lm.reduce((o: any, e: any) => { o[e.level] = (o[e.level] ?? 0) + 1; return o; }, {}),
            shadowHidden: census?.shadowHidden ?? null,
            bakedCells: (() => { const b = vm._bakedCoarse as any; if (!b) return null; const fs = vm._farShells as any, tbh = tb?.farShellHost?.(); return [...(b.covered ?? [])].map((k: string) => ({ k, drawn: b.drawn(k), released: b.released?.has(k), farReady: !!fs?.ready?.(k), nearIn: !!tbh?.nearInCell?.(k), eye: b.eye, lift: b.liftOn, sr: b.streetReleaseM })); })(),
          };
        }, { n: FRAMES, hash: HASH });
        if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: `${SHOTS}/${pose.name}-${profile}-n${notch}.png` }); }
        rows.push({ ...row, label: String(notch), settled: w.settled, maxTriangles: Math.max(...row.frames.map(f => f.triangles)), maxDraws: Math.max(...row.frames.map(f => f.draws)) });
        console.log(`frame-counts ${profile} ${pose.name} notch ${notch}: ${JSON.stringify({ settled: w.settled, tris: rows[rows.length - 1].maxTriangles, draws: rows[rows.length - 1].maxDraws, weighted: row.census?.weighted, far: row.census?.farTriangles, hash: row.pixelHash })}`);
      }
      mkdirSync(`${NOTCH_OUT}/${profile}`, { recursive: true });
      writeFileSync(`${NOTCH_OUT}/${profile}/${pose.name}.json`, JSON.stringify({ pose: pose.name, profile, sha: SHA, query, base: { frames: result.frames, pixelHash: result.pixelHash }, notches: rows }, null, 1));
    }
    if (profile === 'desktop') expect(result.tier, 'the high tier is forced').toBe('high');
    expect(world.settled, `the world settled at ${pose.name} (not measured otherwise): ${JSON.stringify(world).slice(0, 300)}`).toBe(true);
    if (REPORT_ONLY || !BUDGET.poses[pose.name]) return;
    const v = evaluateFrameBudget({ ...BUDGET, poses: { [pose.name]: BUDGET.poses[pose.name] } }, [result], [profile]);
    expect(v.exitCode, formatFrameGate(v.rows)).toBe(0);
  });
}
