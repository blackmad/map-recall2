/**
 * Street-depth poses (lane depth-poses, 2026-12-11; docs/handoffs/depth-and-row-colour-plan-20261211.md Step 0).
 *
 * The game's own first-person camera (engine/fpsCamera.ts: eye 1.8 m, 65 deg lens, 5 deg look-down; the eye-clearance
 * and yaw smoothing are the game's, nothing is overridden) at the two pinned Brederodestraat poses
 * (scripts/perf/framePoses.ts DEPTH_POSES), world settled, HUD hidden, dpr 2. Per pose it writes, into
 * `artifacts/depth/<DEPTH_OUT>/<pose>/`:
 *   frame.png           the settled frame, as played (shadows as the engine has them)
 *   frame-noshadow.png  the same frame with the shared frame's shadows switched off at run time
 *   bare.png            the same, shadows off and the streamed buildings and landmarks hidden: the facade mask is
 *                       what changes between frame-noshadow.png and bare.png (both shadowless, so no cast shadow
 *                       leaks into the mask)
 *   engine.json         what the engine was doing (tier, notch, pixel ratio, camera, shadow state and caster count)
 *
 *   DEPTH_FLAGS='wallRuns=1&glassView=1'  query string appended to the URL (later lanes pass their flags here)
 *   DEPTH_OUT=baseline                    folder under artifacts/depth/ (default `run`)
 *   DEPTH_POSES=brederode-25-wsw          comma list of poses, or `all`: a pose takes minutes without a graphics card, so a plain
 *                                         run (the nightly checks) takes the two Brederodestraat ones
 *   PW_PORT=4731 bash /tmp/canal-pw.sh npx playwright test tests/e2e/street-depth.spec.ts --project=desktop --workers=1
 *
 * Headless Chromium at dpr 2 draws in software: the pixels are right, the frame times are not. Never read timings here.
 * `shadows=0` in DEPTH_FLAGS turns the shared frame's shadows off from the start (the baseline's second run).
 */
import { test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openRoute, settleForShot } from './helpers';
import { DEPTH_POSES } from '../../scripts/perf/framePoses';

const OUT = join('artifacts', 'depth', process.env.DEPTH_OUT || 'run');
const FLAGS = (process.env.DEPTH_FLAGS || '').replace(/^[?&]/, '');
const ONLY = (process.env.DEPTH_POSES || '').split(',').filter(Boolean);
const POSES = ONLY.includes('all') ? DEPTH_POSES : DEPTH_POSES.filter(p => ONLY.length ? ONLY.includes(p.name) : p.name.startsWith('brederode-'));

test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });

/** The rider at the pose, stopped and deaf to input; the game's first-person camera does the rest (house-frames setPose). */
async function setPose(page: Page, lngLat: readonly [number, number], headingDeg: number): Promise<void> {
  await page.evaluate(({ lngLat, headingDeg }) => {
    const g = (window as any).canalRecallGame, l = g.osmLoader;
    const mLng = 111320 * Math.cos(l._lastCenterLat * Math.PI / 180), ppm = 3;
    g.player.x = l._lastOffsetX + (lngLat[0] - l._lastCenterLng) * mLng * ppm;
    g.player.y = l._lastOffsetY - (lngLat[1] - l._lastCenterLat) * 111320 * ppm;
    g.player.angle = (headingDeg - 90) * Math.PI / 180;
    Object.assign(g.player, { speed: 0, vx: 0, vy: 0 });
    g.player.handleInput = () => {};
    g._updateCanalQuiz = () => {}; g._updateBridgeQuiz = () => {};
    g.state = 4;
  }, { lngLat, headingDeg });
}

/** What the engine is doing right now: the tier, the notch, the pixel ratio, the camera and the shadow state. */
async function engineState(page: Page) {
  return page.evaluate(() => {
    const w = window as any, vm = w.canalRecallGame.vectorMap, sf = vm._sharedFrame, perf = w.__canalPerf ?? {};
    const canvas = document.querySelector('#vector-map canvas') as HTMLCanvasElement | null;
    // Casters counted from the scene, as the shadow pass sees them (sharedFrame.stats.shadowCasters is declared and never written).
    let meshes = 0, casters = 0, castersVisible = 0, castTriangles = 0;
    sf?.scene?.traverse?.((o: any) => {
      if (!o.isMesh) return;
      meshes++;
      if (!o.castShadow) return;
      casters++;
      let v = o.visible; for (let p = o.parent; v && p; p = p.parent) v = p.visible;
      if (!v) return;
      castersVisible++;
      const g = o.geometry, n = g ? Math.floor(Math.min(g.index ? g.index.count : g.attributes?.position?.count ?? 0, g.drawRange?.count ?? Infinity) / 3) : 0;
      castTriangles += n * (o.isInstancedMesh ? o.count : 1);
    });
    const rg = vm._renderGovernor, dg = vm._detailGovernor, fps = vm._lastFps;
    return {
      tier: perf.tier ?? null, tierReasons: perf.tierReasons ?? null, tierSettings: perf.tierSettings ?? null, tierHistory: perf.tierHistory ?? null,
      notch: vm.detailNotch ?? null, notchHistory: perf.notchHistory ?? null, detailGovernorOn: !!dg,
      renderGovernor: rg ? { pixelRatio: rg.pixelRatio, shadows: rg.shadows, steps: rg.steps } : null,
      pixelRatio: vm.host?.getPixelRatio?.() ?? null, devicePixelRatio: devicePixelRatio, canvas: canvas ? { buffer: [canvas.width, canvas.height], css: [canvas.clientWidth, canvas.clientHeight] } : null,
      camera: { zoom: vm.camera?.zoom?.() ?? null, pitch: vm.camera?.pitch?.() ?? null, bearing: vm.camera?.bearing?.() ?? null, center: vm.camera?.center?.() ?? null },
      fps: fps ? { backM: fps.backM, stuckId: fps.stuckId, eyeHeightM: fps.pose?.eye?.heightM, fovDeg: fps.pose?.fovDeg, pitch: fps.pose?.pitch, zoom: fps.pose?.zoom, bearing: fps.pose?.bearing } : null,
      fpsOn: vm.fpsCameraOn?.() ?? null,
      shadows: sf ? {
        requestedByFlag: sf.rig?.options?.shadows ?? null, shadowsOn: sf.shadowsOn ?? null, sunShadowIntensity: sf.rig?.sun?.shadow?.intensity ?? null,
        rigShadowIntensityOption: sf.rig?.options?.shadowIntensity ?? null, mapEnabled: sf.renderer?.shadowMap?.enabled ?? null, mapSize: sf.rig?.sun?.shadow?.mapSize ? [sf.rig.sun.shadow.mapSize.x, sf.rig.sun.shadow.mapSize.y] : null,
        redraws: sf.shadowRedraws ?? null, lastShadow: sf.lastShadow ?? null, casterDistanceM: sf.shadowCasterM ?? null,
        statsShadowCasters: sf.stats?.shadowCasters ?? null, meshes, casters, castersVisible, castTriangles,
        mainFrameTriangles: sf.stats?.main?.triangles ?? null, mainFrameCalls: sf.stats?.main?.calls ?? null,
      } : null,
      search: location.search,
    };
  });
}

async function shotPng(page: Page): Promise<Buffer> {
  await page.evaluate(() => { const vm = (window as any).canalRecallGame.vectorMap; for (let k = 0; k < 3; k++) (vm.settleTick ? vm.settleTick() : vm.host?.triggerRepaint?.()); });
  await page.waitForTimeout(1200);
  return page.screenshot({ type: 'png' });
}

test('street depth: pinned first-person poses', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one viewport is enough');
  test.setTimeout(1_500_000);
  const query = `?engine=own&cam=fps${FLAGS ? `&${FLAGS}` : ''}`;
  await openRoute(page, { travelMode: 'car', query, abortHeavyTiles: true });
  await page.evaluate(() => {
    const g = (window as any).canalRecallGame, vm = g.vectorMap;
    g.player.handleInput = () => {};
    if (typeof vm.setFpsCamera !== 'function') throw new Error(`no first-person camera on this world view (engine ${vm.engine})`);
    if (!vm.fpsCameraOn()) vm.setFpsCamera(true);
  });
  // HUD off: the legacy canvas (route line, pins, readouts) and every DOM layer over the map.
  await page.addStyleTag({ content: `body > *:not(#vector-map) { visibility: hidden !important; } .maplibregl-control-container { display: none !important; }` });

  for (const pose of POSES) {
    const dir = join(OUT, pose.name);
    mkdirSync(dir, { recursive: true });
    const at = pose.rider;
    await setPose(page, at, pose.bearing);
    await page.waitForTimeout(3000);
    await setPose(page, at, pose.bearing);
    const settle = await settleForShot(page, `${pose.name}`, 180_000);
    await setPose(page, at, pose.bearing);
    await page.waitForTimeout(2500);

    const asPlayed = await engineState(page);
    writeFileSync(join(dir, 'frame.png'), await shotPng(page));
    const afterShot = await engineState(page);

    // Shadows off at run time (the flag run `shadows=0` is the cross-check), same pose, same world.
    await page.evaluate(() => (window as any).canalRecallGame.vectorMap._sharedFrame.setShadows(false));
    await page.waitForTimeout(800);
    writeFileSync(join(dir, 'frame-noshadow.png'), await shotPng(page));
    const noShadow = await engineState(page);

    // Buildings and landmarks hidden: the pixels that change are the facade (and roof) pixels.
    await page.evaluate(() => {
      const vm = (window as any).canalRecallGame.vectorMap;
      vm._threeBuildings?.setVisible(false); vm.__depthLandmarks = vm._signatureLandmarks?.enabled;
      if (vm._signatureLandmarks) vm._signatureLandmarks.enabled = false;
      vm.host?.triggerRepaint?.();
    });
    await page.waitForTimeout(800);
    writeFileSync(join(dir, 'bare.png'), await shotPng(page));
    await page.evaluate((on: boolean) => {
      const vm = (window as any).canalRecallGame.vectorMap;
      vm._threeBuildings?.setVisible(true);
      if (vm._signatureLandmarks) vm._signatureLandmarks.enabled = vm.__depthLandmarks;
      vm._sharedFrame.setShadows(on);
      vm.host?.triggerRepaint?.();
    }, true);

    writeFileSync(join(dir, 'engine.json'), JSON.stringify({ pose: pose.name, rider: pose.rider, headingDeg: pose.bearing, flags: FLAGS, settle, asPlayed, afterShot, noShadow }, null, 1));
    console.log(pose.name, JSON.stringify({ tier: asPlayed.tier, notch: asPlayed.notch, pixelRatio: asPlayed.pixelRatio, shadows: asPlayed.shadows, settled: settle.settled, buildings: settle.buildings }));
  }
});
