import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { settleForShot, useEngine } from './helpers';
import { FRAME_POSES, type FramePose } from '../../scripts/perf/framePoses';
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
// FRAME_POSES=westerkerk,belt-36s picks poses; FRAME_COUNTS_REPORT_ONLY=1 writes results without failing (pinning).
const OUT = 'artifacts/frame-counts';
const BUDGET: FrameBudget = JSON.parse(readFileSync('tests/perf/frame-budget.json', 'utf8'));
const FRAMES = BUDGET.frames;
const PICK = (process.env.FRAME_POSES ?? '').split(',').filter(Boolean);
const POSES = PICK.length ? FRAME_POSES.filter(p => PICK.includes(p.name)) : FRAME_POSES;
const REPORT_ONLY = !!process.env.FRAME_COUNTS_REPORT_ONLY;
// Wall-clock allowance multiplier for slow GL (CI's software GL takes ~10 s a frame at the desktop pose's 3024 x 1964
// drawing buffer, so a 150 s settle saw three polls and gave up on a settled world, run 33999be021).
// FRAME_COUNTS_TIME_SCALE=6 stretches every wait and the test timeout; the counts and the criteria are unchanged.
const TIME_SCALE = Math.max(1, Number(process.env.FRAME_COUNTS_TIME_SCALE) || 1);
const ms = (base: number) => Math.round(base * TIME_SCALE);
// FRAME_COUNTS_SETTLE_DPR=1: the world streams in (first jump, ground re-plan) at this pixel ratio, then the device's
// ratio is restored before the second jump's settle and the counted frames. On CI's software GL a desktop frame at
// DPR 2 took ~18 s (trace of run 46233441781), so landmark installs (one per frame) never finished in 900 s; at DPR 1
// a frame fills a quarter of the pixels. The counted frames are always at the device's ratio.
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
// The wall clock the page sees (Date only; timers and rAF run): a fixed Thursday noon in Amsterdam, so nothing that
// reads the date (market days) changes the frame from one day to the next. FRAME_COUNTS_CLOCK=0 leaves the clock alone.
const FIXED_CLOCK = process.env.FRAME_COUNTS_CLOCK === '0' ? null : new Date('2026-06-18T10:00:00Z');
let SHA: string | null = null;
try { SHA = execFileSync('git', ['rev-parse', '--short=10', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { SHA = null; }

let context: BrowserContext | null = null;
test.afterEach(async () => { await context?.close(); context = null; });
test.beforeEach(({}, info) => { test.skip(info.project.name !== 'desktop' && info.project.name !== 'iphone', 'desktop and iphone profiles only'); });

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
    if (FIXED_CLOCK) await page.clock.setFixedTime(FIXED_CLOCK);
    await page.addInitScript(() => { let seed = 0x5eed1234; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 0x100000000; }; });
    await page.route(/3dbag|cesium3dtiles/i, route => route.abort());
    await page.route(/ingest\.(us\.)?sentry\.io|google-analytics|googletagmanager/, route => route.fulfill({ status: 200, body: '{}' }));
    await useEngine(page);
    const [lng, lat] = pose.rider, face = pose.face;
    const query = ['engine=own', 'travel=car', 'governor=0', 'glCounters=1', profile === 'desktop' ? 'tier=high' : '', EXTRA_QS].filter(Boolean).join('&');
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
    const deviceRatio: number | null = SETTLE_DPR ? await page.evaluate((r: number) => { const h = (window as any).canalRecallGame.vectorMap.host, d = h.getPixelRatio(); h.setPixelRatio(r); return d; }, SETTLE_DPR) : null;
    await holdPose(page, pose);
    await settleForShot(page, `${pose.name} first jump`, ms(150_000));
    await page.evaluate(() => { const g = (window as any).canalRecallGame.vectorMap._ownGround; if (g?.centre && g.ready) { g.residencyAt = null; g.updateResidency(); } });
    await settleForShot(page, `${pose.name} ground re-planned`, ms(120_000));
    if (deviceRatio !== null) await page.evaluate((d: number) => (window as any).canalRecallGame.vectorMap.host.setPixelRatio(d), deviceRatio);
    const camera = await holdPose(page, pose);
    const world = await settleForShot(page, `${pose.name} second jump`, ms(150_000));
    // FRAMES forced frames, each counted alone (engine/glCounters.ts totals before and after one host render).
    const measured = await page.evaluate(async ({ n, hash }: { n: number; hash: boolean }) => {
      const vm = (window as any).canalRecallGame.vectorMap, perf = (window as any).__canalPerf, gl = perf?.gl;
      if (!gl) return null;
      gl.markWarm();
      const frames: { triangles: number; draws: number }[] = [];
      let pixelHash: string | null = null;
      // FNV-1a over every 7th byte of the drawn buffer, read inside the render event (before it is composited).
      const hashFrame = () => {
        const c = vm.host.renderer.getContext(), w = c.drawingBufferWidth, h = c.drawingBufferHeight, px = new Uint8Array(w * h * 4);
        c.readPixels(0, 0, w, h, c.RGBA, c.UNSIGNED_BYTE, px);
        let x = 0x811c9dc5; for (let i = 0; i < px.length; i += 7) { x ^= px[i]; x = Math.imul(x, 0x01000193) >>> 0; }
        return `${w}x${h}:${x.toString(16)}`;
      };
      for (let k = 0; k < n; k++) {
        const a = gl.report().total;
        await new Promise<void>(r => { vm.host.once('render', () => { if (hash && k === 0) pixelHash = hashFrame(); r(); }); vm.host.triggerRepaint(); });
        const b = gl.report().total;
        frames.push({ triangles: Math.round(b.triangles - a.triangles), draws: b.draws - a.draws });
      }
      const rep = gl.report();
      return { frames, programs: vm.host.renderer.info.programs?.length ?? null, gpuMB: rep.resident.totalMB, tier: perf.tier ?? null, pixelRatio: vm.host.getPixelRatio?.() ?? null, byOwner: rep.byOwner.slice(0, 12), compiles: rep.sinceWarm.compiles, pixelHash, notch: vm.detailNotch ?? null };
    }, { n: FRAMES, hash: HASH });
    const result: PoseResult & Record<string, unknown> = {
      pose: pose.name, profile, settled: !!(world.settled && measured), unsettled: world.settled ? (measured ? undefined : 'glCounters missing') : world,
      frames: measured?.frames ?? [], programs: measured?.programs ?? null, gpuMB: measured?.gpuMB ?? null,
      tier: measured?.tier ?? null, pixelRatio: measured?.pixelRatio ?? null, sha: SHA, at: new Date().toISOString(),
      camera, byOwner: measured?.byOwner ?? null, compilesDuringFrames: measured?.compiles ?? null, errors: errors.slice(0, 5),
      pixelHash: measured?.pixelHash ?? null, notch: measured?.notch ?? null, query,
    };
    mkdirSync(`${OUT}/${profile}`, { recursive: true });
    writeFileSync(`${OUT}/${profile}/${pose.name}.json`, JSON.stringify(result, null, 1));
    console.log(`frame-counts ${profile} ${pose.name}: ${JSON.stringify({ settled: result.settled, frames: result.frames, programs: result.programs, gpuMB: result.gpuMB, tier: result.tier, pr: result.pixelRatio })}`);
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
