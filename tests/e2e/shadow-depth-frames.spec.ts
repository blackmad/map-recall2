/**
 * Shadow depth frames (lane depth-shadow, 2026-12-17): the same places in the three rider cameras under one light
 * variant per run, for the owner's choice of how dark a cast shadow reads (rendererShared/shadowDepth.ts,
 * rendererShared/lightHierarchy.ts). One page load per variant; the rider and the camera move in-page.
 *
 * Per place and camera it writes into `<SD_OUT>/<place>-<cam>/`:
 *   on.png        the settled frame, shadows as the variant draws them
 *   off.png       (SD_OFF=1) the same frame with the shared frame's shadows switched off at run time: the cast-shadow
 *                 mask is what changes between off.png and on.png
 *   bare.png      (SD_BARE=1) shadows off and the streamed buildings and landmarks hidden: the wall mask is what
 *                 changes between off.png and bare.png
 *   engine.json   tier, shadow state (sun.shadow.intensity, the rig's option, map size, redraws), camera, settle
 *
 *   SD_FRAMES=1 SD_QS='lightHier=1' SD_OUT=artifacts/shadow-depth/hier SD_OFF=1 PW_PORT=4392 \
 *     PW_CHROME=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome \
 *     npx playwright test tests/e2e/shadow-depth-frames.spec.ts --project=desktop --workers=1 --trace off
 *   SD_INPAGE=0.7,0.85              also on-0.7.png, on-0.85.png: the rig's shadow depth changed in this load (pixel-exact)
 *   SD_PLACES=helmers SD_CAMS=fps   fewer frames (first check: do tier high and shadows draw here at all)
 *
 * The page asks for `tier=high&governor=0`: sun shadows only exist on the high and mid tiers, and a governor that
 * judged software GL slow would drop them mid-run. Pixels are right in software GL; timings are not.
 */
import { test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openRoute, settleForShot } from './helpers';

test.skip(!process.env.SD_FRAMES, 'set SD_FRAMES=1');

const OUT = process.env.SD_OUT || 'artifacts/shadow-depth/run';
const QS = (process.env.SD_QS || '').replace(/^[?&]/, '');

/** Rider positions [lat, lng, heading°] as `?at=` takes them. */
export const SHADOW_DEPTH_PLACES: { id: string; at: [number, number, number]; note: string }[] = [
  { id: 'helmers', at: [52.36105, 4.86618, 250], note: 'Eerste Helmersstraat, the owner’s ?at= link' },
  { id: 'helmers-square', at: [52.36047, 4.86355, 250], note: '190 m further along the same heading' },
  { id: 'bloemgracht-80', at: [52.3744, 4.8790, 70], note: 'Bloemgracht north quay (routing_4755), east-north-east toward no. 80' },
  { id: 'calandlaan', at: [52.35455, 4.81230, 72], note: 'Pieter Calandlaan by the rowhouse-g pose (building-types-runtime)' },
];
const CAMS = (process.env.SD_CAMS || 'chase,close,fps').split(',').filter(Boolean);
const ONLY = (process.env.SD_PLACES || '').split(',').filter(Boolean);
const PLACES = ONLY.length ? SHADOW_DEPTH_PLACES.filter(p => ONLY.includes(p.id)) : SHADOW_DEPTH_PLACES;

test.use({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });

async function setPose(page: Page, at: [number, number, number]): Promise<void> {
  await page.evaluate(([lat, lng, headingDeg]) => {
    const g = (window as any).canalRecallGame, l = g.osmLoader;
    const mLng = 111320 * Math.cos(l._lastCenterLat * Math.PI / 180), ppm = 3;
    g.player.x = l._lastOffsetX + (lng - l._lastCenterLng) * mLng * ppm;
    g.player.y = l._lastOffsetY - (lat - l._lastCenterLat) * 111320 * ppm;
    g.player.angle = (headingDeg - 90) * Math.PI / 180;
    Object.assign(g.player, { speed: 0, vx: 0, vy: 0 });
    g.state = 4;
  }, at);
}

async function engineState(page: Page) {
  return page.evaluate(() => {
    const w = window as any, vm = w.canalRecallGame.vectorMap, sf = vm._sharedFrame, perf = w.__canalPerf ?? {};
    return {
      tier: perf.tier ?? null, tierReasons: perf.tierReasons ?? null, camView: vm.camViewNow?.() ?? null,
      camera: { zoom: vm.camera?.zoom?.() ?? null, pitch: vm.camera?.pitch?.() ?? null, bearing: vm.camera?.bearing?.() ?? null },
      shadows: sf ? {
        rigShadows: sf.rig?.options?.shadows ?? null, shadowsOn: sf.shadowsOn ?? null, sunShadowIntensity: sf.rig?.sun?.shadow?.intensity ?? null,
        rigShadowIntensityOption: sf.rig?.options?.shadowIntensity ?? null, sunIntensity: sf.rig?.sun?.intensity ?? null, skyIntensity: sf.rig?.sky?.intensity ?? null,
        mapEnabled: sf.renderer?.shadowMap?.enabled ?? null, mapSize: sf.rig?.sun?.shadow?.mapSize ? [sf.rig.sun.shadow.mapSize.x, sf.rig.sun.shadow.mapSize.y] : null,
        redraws: sf.shadowRedraws ?? null, lastShadow: sf.lastShadow ?? null,
      } : null,
      search: location.search,
    };
  });
}

type Cam = { pitch: number; bearing: number; zoom: number };
const camNow = (page: Page): Promise<Cam> => page.evaluate(() => { const c = (window as any).canalRecallGame.vectorMap.camera; return { pitch: c.pitch(), bearing: c.bearing(), zoom: c.zoom() }; });
const sameCam = (a: Cam, b: Cam) => Math.abs(a.pitch - b.pitch) < 0.05 && Math.abs(a.bearing - b.bearing) < 0.05 && Math.abs(a.zoom - b.zoom) < 0.005;

/**
 * Settle, then shoot. With `ref`, wait (up to 12 ticks) until the camera is back at that pose: a parked close chase
 * camera swings between two pitches from one tick to the next (seen 2026-12-17 at every close pose), so the frames of
 * one shot would otherwise not line up pixel for pixel. Returns the camera the frame was taken at.
 */
async function shot(page: Page, file: string, ref?: Cam): Promise<Cam> {
  await page.evaluate(() => { const vm = (window as any).canalRecallGame.vectorMap; for (let k = 0; k < 3; k++) (vm.settleTick ? vm.settleTick() : vm.host?.triggerRepaint?.()); });
  await page.waitForTimeout(1200);
  let cam = await camNow(page);
  for (let k = 0; ref && !sameCam(cam, ref) && k < 12; k++) {
    await page.evaluate(() => { const vm = (window as any).canalRecallGame.vectorMap; vm.settleTick ? vm.settleTick() : vm.host?.triggerRepaint?.(); });
    await page.waitForTimeout(400);
    cam = await camNow(page);
  }
  if (ref && !sameCam(cam, ref)) console.warn(`${file}: camera did not return to the reference pose`, JSON.stringify({ cam, ref }));
  await page.screenshot({ path: file, type: 'png' });
  return cam;
}

test('shadow depth: places x cameras under one light variant', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one viewport is enough');
  test.setTimeout(3_600_000);
  const query = `?engine=own&tier=high&governor=0&cam=${CAMS[0]}${QS ? `&${QS}` : ''}`;
  await openRoute(page, { travelMode: 'car', query, abortHeavyTiles: true });
  await page.evaluate(() => {
    const g = (window as any).canalRecallGame;
    g.player.handleInput = () => {};
    g.player.update = function () { this.speed = 0; this.vx = 0; this.vy = 0; };
    g._updateCanalQuiz = () => {}; g._updateBridgeQuiz = () => {};
  });
  await page.addStyleTag({ content: `body > *:not(#vector-map) { visibility: hidden !important; } .maplibregl-control-container { display: none !important; }` });
  for (const place of PLACES) {
    for (const cam of CAMS) {
      const dir = join(OUT, `${place.id}-${cam}`);
      mkdirSync(dir, { recursive: true });
      await page.evaluate(c => (window as any).canalRecallGame.vectorMap.setCamView(c), cam);
      await setPose(page, place.at);
      await page.waitForTimeout(3000);
      await setPose(page, place.at);
      const settle = await settleForShot(page, `${place.id}-${cam}`, 240_000);
      await page.waitForTimeout(2000);
      const state = await engineState(page);
      const ref = await shot(page, join(dir, 'on.png'));
      const cams: Record<string, Cam> = { on: ref };
      // In-page shadow depths (SD_INPAGE=0.7,0.85): the same load, pose and world with the rig's shadow depth changed
      // at run time (the shared frame copies rig.options.shadowIntensity into sun.shadow.intensity every main pass,
      // which is why writing sun.shadow.intensity alone never showed). Pixel-exact against on.png.
      for (const depth of (process.env.SD_INPAGE || '').split(',').filter(Boolean).map(Number)) {
        const was = await page.evaluate(d => { const o = (window as any).canalRecallGame.vectorMap._sharedFrame.rig.options, w = o.shadowIntensity; o.shadowIntensity = d; return w; }, depth);
        cams[`on-${depth}`] = await shot(page, join(dir, `on-${depth}.png`), ref);
        await page.evaluate(w => { (window as any).canalRecallGame.vectorMap._sharedFrame.rig.options.shadowIntensity = w; }, was);
      }
      if (process.env.SD_OFF || process.env.SD_BARE) {
        await page.evaluate(() => (window as any).canalRecallGame.vectorMap._sharedFrame.setShadows(false));
        await page.waitForTimeout(800);
        cams.off = await shot(page, join(dir, 'off.png'), ref);
        if (process.env.SD_BARE) {
          await page.evaluate(() => {
            const vm = (window as any).canalRecallGame.vectorMap;
            vm._threeBuildings?.setVisible(false); vm.__sdLandmarks = vm._signatureLandmarks?.enabled;
            if (vm._signatureLandmarks) vm._signatureLandmarks.enabled = false;
          });
          await page.waitForTimeout(800);
          cams.bare = await shot(page, join(dir, 'bare.png'), ref);
          await page.evaluate(() => {
            const vm = (window as any).canalRecallGame.vectorMap;
            vm._threeBuildings?.setVisible(true);
            if (vm._signatureLandmarks) vm._signatureLandmarks.enabled = vm.__sdLandmarks;
          });
        }
        await page.evaluate(() => (window as any).canalRecallGame.vectorMap._sharedFrame.setShadows(true));
      }
      writeFileSync(join(dir, 'engine.json'), JSON.stringify({ place, cam, flags: QS, settle, state, cams }, null, 1));
      console.log(place.id, cam, JSON.stringify({ tier: state.tier, shadows: state.shadows, settled: settle.settled, buildings: settle.buildings }));
    }
  }
});
