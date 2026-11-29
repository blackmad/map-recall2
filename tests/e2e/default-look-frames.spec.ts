import { test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { settleWorld, useBundlesDir } from './helpers';

// Lane no-cartoon 2026-11-28: the default look's frames at three street poses, so a look deletion can prove the
// player's view is unchanged (shoot before and after, then compare the PNGs byte for byte or by pixel). Opt-in:
//   DL_FRAMES=1 DL_OUT=dir PW_PORT=4601 \
//     bash /tmp/canal-pw.sh npx playwright test tests/e2e/default-look-frames.spec.ts --project=desktop --workers=1
// The game runs with no look flags and an empty localStorage (`?ride=free` only skips the setup screen): what a new
// player sees. The rider is frozen; shoot the before twice to measure run-to-run noise.
test.skip(!process.env.DL_FRAMES, 'set DL_FRAMES=1');

const OUT = process.env.DL_OUT || 'artifacts/default-look-frames';

// Street poses (eye, then the point the chase camera faces): rows on three kinds of street.
const VIEWS = [
  { id: 'helmers-241', eye: [4.8664679, 52.3612299], target: [4.8663669, 52.3611639] },
  { id: 'anthonisz-160204', eye: [4.8857247, 52.3538397], target: [4.885619, 52.3537765] },
  { id: 'steyn-145744', eye: [4.9161774, 52.3512008], target: [4.9161723, 52.3511104] },
];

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

test('default look: chase frames at three street poses', async ({ page }, info) => {
  test.setTimeout(900_000);
  const out = `${OUT}/${info.project.name}`;
  mkdirSync(out, { recursive: true });
  await useBundlesDir(page);
  await page.goto('/canal-drive/?ride=free');
  await page.waitForFunction(() => { const g = (window as any).canalRecallGame; return g?.state === 4 && g.camera?.introOverview === 0 && g.vectorMap?._ownGround?.ready; }, null, { timeout: 240_000 });
  await page.evaluate(() => { const g = (window as any).canalRecallGame; g.player.update = function () { this.speed = 0; this.vx = 0; this.vy = 0; }; });
  for (const v of VIEWS) {
    await parkAt(page, v.eye, v.target);
    // A fixed street-level camera (the chase follow eases, so two runs drift by sub-pixels): low, looking along the row.
    const bearing = Math.atan2((v.target[0] - v.eye[0]) * Math.cos(v.eye[1] * Math.PI / 180), v.target[1] - v.eye[1]) * 180 / Math.PI;
    const pose = { center: v.eye, zoom: 19.6, pitch: 72, bearing };
    const jump = () => page.evaluate((p) => {
      const vm = (window as any).canalRecallGame.vectorMap, g = vm._ownGround;
      vm.__held ??= { sync: vm.sync, aimAtWorld: vm.aimAtWorld };
      vm.sync = () => {}; vm.aimAtWorld = () => {};
      vm.jumpToLngLat({ center: p.center, zoom: p.zoom, pitch: p.pitch, bearing: p.bearing, elevation: g?.ready ? g.heightAt(p.center) : 0 });
    }, pose);
    await jump();
    await settleWorld(page, v.id);
    await page.waitForTimeout(4000);
    await jump();
    await settleWorld(page, `${v.id} again`);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/${v.id}.png` });
    await page.evaluate(() => { const vm = (window as any).canalRecallGame.vectorMap; if (vm.__held) { vm.sync = vm.__held.sync; vm.aimAtWorld = vm.__held.aimAtWorld; vm.__held = null; } });
  }
});
