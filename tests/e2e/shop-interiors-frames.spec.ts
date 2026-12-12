/**
 * Shop-interior regression frames (lane shop-interiors-20261211): first person 72 deg, 1440 x 900, dpr 2, at the poses
 * scripts/shop-interiors/frames.ts prep wrote, once per job variant (today, with the lane's flags), settleWorld before
 * each, plus a 3 s frame-time read and the renderer's draw calls and triangles.
 *
 *   npx tsx scripts/shop-interiors/frames.ts prep
 *   PW_PORT=4494 BUNDLES_DIR=<dir> SHOP_FRAMES_JOB=<out>/job.json SHOP_TEMPLATES_STAGED=<merged extract> \
 *     bash /tmp/canal-pw.sh npx playwright test tests/e2e/shop-interiors-frames.spec.ts --project=desktop --workers=1
 */
import { devices, test, type Page, type BrowserContext } from '@playwright/test';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { openRoute, settleWorld } from './helpers';

const JOB = process.env.SHOP_FRAMES_JOB;
/** The shop-templates extract with the staged `refine` map (build-shop-refine.ts) merged in, served in its place. */
const STAGED = process.env.SHOP_TEMPLATES_STAGED ?? '';
type Pose = { key: string; lngLat: [number, number]; headingDeg: number; fps: Record<string, unknown> };

async function routeData(ctx: BrowserContext): Promise<void> {
  if (STAGED && existsSync(STAGED)) await ctx.route(/\/data\/extracts\/amsterdam\/shop-templates\.json(\?.*)?$/, route => route.fulfill({ path: STAGED, contentType: 'application/json' }));
}

async function setPose(page: Page, pose: Pick<Pose, 'lngLat' | 'headingDeg' | 'fps'>): Promise<void> {
  await page.evaluate(({ lngLat, headingDeg, fps }) => {
    const w = window as any, g = w.canalRecallGame, l = g.osmLoader;
    const mLng = 111320 * Math.cos(l._lastCenterLat * Math.PI / 180), ppm = 3;
    g.player.x = l._lastOffsetX + (lngLat[0] - l._lastCenterLng) * mLng * ppm;
    g.player.y = l._lastOffsetY - (lngLat[1] - l._lastCenterLat) * 111320 * ppm;
    g.player.angle = (headingDeg - 90) * Math.PI / 180;
    Object.assign(g.player, { speed: 0, vx: 0, vy: 0 });
    w.__shopFramesPose = fps;
    g.state = 4;
  }, pose);
}

async function perf(page: Page): Promise<Record<string, unknown>> {
  return page.evaluate(async () => {
    // With `?glCounters=1` (engine/glCounters.ts): per-frame draws and triangles over every pass (shadows included),
    // the context's resident GPU memory and the triangle share by owner, over the 3 s window; plus the resident
    // building geometry (ThreeBuildings stats).
    const w = window as any, gl = w.__canalPerf?.gl;
    gl?.markWarm?.();
    const times: number[] = [];
    await new Promise<void>(done => { let last = performance.now(); const t0 = last; const f = (now: number) => { times.push(now - last); last = now; if (now - t0 < 3000) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
    times.sort((a, b) => a - b);
    const r = gl?.report?.(), tb = w.canalRecallGame?.vectorMap?._threeBuildings, st = tb?.stats?.();
    let roomChunks = 0, roomTris = 0, cellRoomTris = 0;
    if (tb?.chunks) for (const [key, e] of tb.chunks) if (/^(cell)?rooms:/.test(String(key)) && e?.mesh) { roomChunks++; const n = (e.mesh.geometry.index?.count ?? 0) / 3; roomTris += n; if (String(key).startsWith('cellrooms:')) cellRoomTris += n; }
    return { frames: times.length, p50: +times[Math.floor(times.length / 2)].toFixed(1), p95: +times[Math.floor(times.length * 0.95)].toFixed(1),
      calls: r?.frames?.draws?.p50 ?? null, triangles: r?.frames?.triangles?.p50 ?? null, gpuMB: r?.resident?.totalMB ?? null, bufferMB: r?.resident?.bufferMB ?? null,
      byOwner: r?.byOwner?.slice(0, 6) ?? null, roomChunks, roomTris, cellRoomTris, chunkVerts: tb?.chunks ? Object.fromEntries([...tb.chunks].map(([k, e]: [string, { info?: { vertexCount?: number } }]) => [k, e?.info?.vertexCount ?? 0])) : null,
      buildingVertices: st?.vertices ?? null, buildingChunks: st?.chunks ?? null, buildingGeometryMB: st?.geometryMB != null ? +st.geometryMB.toFixed(1) : null };
  });
}

test('shop interior frames', async ({ browser }, info) => {
  test.skip(!JOB, 'set SHOP_FRAMES_JOB (scripts/shop-interiors/frames.ts prep)');
  const job = JSON.parse(readFileSync(JOB!, 'utf8'));
  test.setTimeout(300_000 + job.poses.length * 180_000);
  const out = job.out as string, results: Record<string, unknown> = {};
  for (const variant of Object.keys(job.variants)) {
    // On the iphone project the page is the phone's (iPhone 13 viewport, dpr 3, touch), for the interiors' phone cost.
    const ctx = await browser.newContext(info.project.name === 'iphone' ? { ...devices['iPhone 13'] } : { viewport: { width: job.width, height: job.height }, deviceScaleFactor: job.dpr });
    await routeData(ctx);
    const page = await ctx.newPage();
    try {
      await openRoute(page, { travelMode: 'car', query: `?engine=own&cam=fps${job.variants[variant]}`, abortHeavyTiles: true });
      await page.evaluate(() => {
        const g = (window as any).canalRecallGame, vm = g.vectorMap;
        g.player.handleInput = () => {};
        if (!vm.fpsCameraOn()) vm.setFpsCamera(true);
        vm.solveFps = function solveFpsShopFrames(this: any) { const p = (window as any).__shopFramesPose; this._lastFps = { pose: p, backM: 0, stuckId: null, elevation: 0 }; return p; };
      });
      await page.addStyleTag({ content: `body > *:not(#vector-map) { visibility: hidden !important; } .maplibregl-control-container { display: none !important; }` });
      for (const pose of job.poses as Pose[]) {
        await setPose(page, pose); await page.waitForTimeout(1500); await setPose(page, pose);
        const settle = await settleWorld(page, `${pose.key} ${variant}`, 60_000);
        await setPose(page, pose); await page.waitForTimeout(1200);
        await page.screenshot({ path: `${out}/${pose.key}-${variant}${info.project.name === 'iphone' ? '-iphone' : ''}.png` });
        results[`${pose.key}-${variant}`] = { settle, perf: await perf(page) };
      }
    } finally { await ctx.close(); }
  }
  writeFileSync(`${out}/results${info.project.name === 'iphone' ? '-iphone' : ''}.json`, JSON.stringify(results, null, 1));
});
