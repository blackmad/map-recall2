import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { openRoute, settleWorld } from './helpers';
import { frameSharpness, type Rect } from '../../src/canalRecall/look/sharpness';
import { CRISP_SPOTS } from '../../scripts/look/crispSpots';

// The baked coarse fabric pin (lane R4-A follow-up, #243): at the user's Da Costakade pose (zoom 17.8, pitch 75) with
// the game's sync held, as the crisp spec held it, the baked tier drew no house at all. Its cells' dissolves were
// stepped only from the sync, so every cell stayed at the start of its dissolve, invisible, while its buildings were
// already out of the runtime coarse chunks (a live ride at the pose was fine). The facade layer now steps them with
// the drawn frame, and held-camera specs settle with settleWorld. Here the pose is framed with the tier on and off,
// after a 3 s hold with no settle ticks: every baked cell must be drawn, and the facade band's sharpness
// (look/sharpness.ts) must be within 10 % of the flag-off frame.
//   PW_PORT=4663 BUNDLES_DIR=<scratch> /tmp/canal-pw.sh npx playwright test baked-fabric --project=desktop --workers=1
const SPOT = CRISP_SPOTS.find(s => s.name === 'da-costakade-user')!;
const OUT = 'artifacts/baked-fabric';
// The detailed tier (`near:` and `extras:` chunks) follows the rider, not the camera: its block is wherever the last live
// `sync` (or a late pending aim) put it before the camera was held, and that varies with load (observed centres
// 2026-12-12: the route start, and two points over a kilometre from it). Round 48's gate got it at this pose in the
// flag-off frame only: dormers, chimneys and trims over the mid-field, flag-off sharpness 1860 against 1334, ratio 0.73
// with nothing wrong in either tier. So both frames park the block 3 km behind the camera, where no tile of it (2x2 z16
// tiles, 150 m lead, 320 m ahead) can reach the frame, and the comparison is the baked tier against the runtime coarse
// tier alone.
const BACK = ((SPOT.bearing ?? 0) + 180) * Math.PI / 180;
const DETAIL_PARK: [number, number] = [SPOT.center[0] + 3000 * Math.sin(BACK) / (111320 * Math.cos(SPOT.center[1] * Math.PI / 180)), SPOT.center[1] + 3000 * Math.cos(BACK) / 111320];
test.use({ viewport: { width: SPOT.viewport![0], height: SPOT.viewport![1] } });

async function frame(page: Page, baked: boolean) {
  await openRoute(page, { travelMode: 'car', viewMode: 'chase', enterRacing: true, query: `?engine=own&tier=high&governor=0&bakedCoarse=${baked ? 1 : 0}` });
  // The pin runs the engine world view by its own query flag, not the ENGINE=own environment the lane set by hand.
  expect(await page.evaluate(() => (window as any).canalRecallGame.vectorMap.engine), 'the engine world view is in charge').toBe('own');
  const jump = () => page.evaluate((pose) => {
    const vm = (window as any).canalRecallGame.vectorMap;
    vm.sync = () => {}; vm.aimAtWorld = () => {};
    // A pending aim is applied when the engine or its building layer comes up late (applyPendingAim), which would move
    // the camera and the block after the hold; the route's next stretch would add its tiles to the block.
    vm.pendingAim = null;
    const tb = vm._threeBuildings;
    tb?.setRoute?.(null); tb?.setDetailCentre?.(pose.park[0], pose.park[1]);
    const g = vm._ownGround;
    vm.jumpToLngLat({ center: pose.center, zoom: pose.zoom, bearing: pose.bearing, pitch: pose.pitch, elevation: g?.ready ? g.heightAt(pose.center) : 0 });
  }, { center: SPOT.center, zoom: SPOT.zoom, bearing: SPOT.bearing, pitch: SPOT.pitch, park: DETAIL_PARK });
  await jump(); await settleWorld(page, 'baked-fabric first jump'); await jump(); await settleWorld(page, 'baked-fabric second jump');
  await page.waitForTimeout(3000);
  const state = await page.evaluate(() => (window as any).canalRecallGame.vectorMap._bakedCoarse?.stats?.() ?? null);
  // Why the tier is off, when it is (ownWorldView.bakedCoarseOff: flag, no-shel, layer-table, look), for the failure log.
  const off = await page.evaluate(() => { const vm = (window as any).canalRecallGame.vectorMap; return { on: vm.bakedCoarseOn ?? null, off: vm.bakedCoarseOff ?? null, world: vm.worldSettled?.() ?? null }; });
  // Where the detailed tier is, for the log and the tripwire below: its tiles, its centre, and which tier owns the pose.
  const detail = await page.evaluate((c) => {
    const tb = (window as any).canalRecallGame.vectorMap._threeBuildings;
    return { tiles: tb?.detailTiles ? [...tb.detailTiles].sort() : [], centre: tb?.rider ?? null, atPose: tb?.tierAt ? tb.tierAt(c[0], c[1]).owner : null };
  }, SPOT.center);
  const url: string = await page.evaluate(() => (window as any).canalRecallGame.vectorMap.captureFrame().then((c: HTMLCanvasElement | null) => c?.toDataURL('image/png') ?? ''));
  const png = Buffer.from(url.split(',')[1], 'base64');
  writeFileSync(`${OUT}/${baked ? 'baked' : 'off'}.png`, png);
  const { data, info } = await sharp(png).raw().toBuffer({ resolveWithObject: true });
  return { state, off, detail, sharpness: frameSharpness(data, info.width, info.height, info.channels, SPOT.band as Rect) };
}

test('baked fabric: the houses at da-costakade-user draw with the baked tier on (sync held)', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'the baked tier is a desktop tier');
  // The CI runner's software GL took over four minutes per frame here (the far tier never settled in 90 s), then the test
  // timeout and a retry ran it twice and the job hit its 45-minute limit (2026-11-07 night). The pin is a local-gate
  // spec: check:canal runs it on a Mac with a real GPU, where it takes under a minute.
  test.skip(!!process.env.CI, 'needs a real GPU: the baked tier uploads ~100 MB and the far tier must settle');
  // A cloud container without a graphics card takes 9.7 to 11.1 minutes alone (2026-12-31).
  test.setTimeout(1_200_000);
  mkdirSync(OUT, { recursive: true });
  const on = await frame(page, true), off = await frame(page, false);
  const ratio = on.sharpness.laplacianVar / off.sharpness.laplacianVar;
  writeFileSync(`${OUT}/result.json`, JSON.stringify({ on, off, ratio }, null, 1));
  console.log('baked-fabric', JSON.stringify({ on: on.sharpness, off: off.sharpness, ratio: +ratio.toFixed(3), baked: on.state, why: on.off, detail: { on: on.detail, off: off.detail } }));
  expect(on.state, 'the baked tier ran').not.toBeNull();
  expect([on.detail.atPose, off.detail.atPose], 'the detailed tier is parked away from the pose in both frames').not.toContain('facade');
  expect(on.state.cells, 'baked cells resident').toBeGreaterThan(0);
  expect(on.state.fading, 'no baked cell stuck in its dissolve').toBe(0);
  expect(on.state.drawn, 'every resident baked cell drawn').toBe(on.state.cells);
  expect(ratio, 'facade band sharpness against the flag-off frame').toBeGreaterThan(0.9);
});
