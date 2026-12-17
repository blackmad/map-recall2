import { test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { openRoute, settleWorld } from './helpers';

// Window recess (look/windowRecess.ts, 2026-12-17): street frames with the flag off and on, for the owner's yes on a
// citywide look change. The frozen rider of default-look-frames.spec.ts under the
// first-person camera (`cam=fps`). Opt-in:
//   WR_FRAMES=1 WR_QS=windowRecess=0 WR_OUT=dir/off BUNDLES_DIR=<scratch bundles> PW_PORT=4388 \
//     npx playwright test tests/e2e/window-recess-frames.spec.ts --project=desktop --project=iphone --workers=1
// then WR_QS=windowRecess=1 WR_OUT=dir/on, and set the pairs side by side.
test.skip(!process.env.WR_FRAMES, 'set WR_FRAMES=1');

const OUT = process.env.WR_OUT || 'artifacts/window-recess-frames';
const QS = process.env.WR_QS ? `&${process.env.WR_QS}` : '';

// Street poses (eye, then the point the chase camera faces): a brick row, brick canal fronts, a smooth post-war street.
const VIEWS = (process.env.WR_VIEWS ? JSON.parse(process.env.WR_VIEWS) : [
  { id: 'helmers-241', eye: [4.8664679, 52.3612299], target: [4.8663669, 52.3611639] },
  { id: 'anthonisz-160204', eye: [4.8857247, 52.3538397], target: [4.885619, 52.3537765] },
  { id: 'steyn-145744', eye: [4.9161774, 52.3512008], target: [4.9161723, 52.3511104] },
]) as { id: string; eye: number[]; target: number[] }[];

async function parkAt(page: Page, at: number[], face: number[]) {
  await page.evaluate(({ at, face }) => {
    const g = (window as any).canalRecallGame, L = g.osmLoader, ppm = (0, eval)('PIXELS_PER_METER') as number;
    const k = 111320 * Math.cos(L._lastCenterLat * Math.PI / 180) * ppm;
    const toWorld = ([lng, lat]: number[]) => ({ x: L._lastOffsetX + (lng - L._lastCenterLng) * k, y: L._lastOffsetY - (lat - L._lastCenterLat) * 111320 * ppm });
    const a = toWorld(at), b = toWorld(face);
    g.player.x = a.x; g.player.y = a.y; g.player.angle = Math.atan2(b.y - a.y, b.x - a.x);
    Object.assign(g.player, { speed: 0, vx: 0, vy: 0 });
    g.camera.zoom = g.camera.maxZoom;
  }, { at, face });
}

test('window recess: street frames', async ({ page }, info) => {
  test.setTimeout(900_000);
  const out = `${OUT}/${info.project.name}`;
  mkdirSync(out, { recursive: true });
  // As house-frames.spec.ts opens its first-person frames: a car route (no vehicle drawn under the first-person camera).
  await openRoute(page, { travelMode: 'car', query: `?engine=own&cam=fps${QS}`, abortHeavyTiles: true });
  await page.waitForFunction(() => (window as any).canalRecallGame?.vectorMap?._ownGround?.ready, null, { timeout: 240_000 });
  await page.evaluate(() => { (window as any).canalRecallGame.player.handleInput = () => {}; });
  await page.evaluate(() => { const g = (window as any).canalRecallGame; g.player.update = function () { this.speed = 0; this.vx = 0; this.vy = 0; }; });
  // The own engine's first-person camera (engine/fpsCamera.ts) behind the frozen rider; HUD hidden.
  await page.evaluate(() => { const vm = (window as any).canalRecallGame.vectorMap; if (typeof vm.setFpsCamera === 'function' && !vm.fpsCameraOn()) vm.setFpsCamera(true); });
  await page.addStyleTag({ content: `body > *:not(#vector-map) { visibility: hidden !important; } .maplibregl-control-container { display: none !important; }` });
  for (const v of VIEWS) {
    await parkAt(page, v.eye, v.target);
    await settleWorld(page, v.id);
    await page.waitForTimeout(4000);
    await settleWorld(page, `${v.id} again`);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/${v.id}.png` });
  }
});
