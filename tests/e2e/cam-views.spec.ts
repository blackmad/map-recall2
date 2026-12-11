import { test, expect, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { openRoute, settleWorld } from './helpers';

// V cycles the rider camera: chase → close chase → first person → chase (David 2026-12-11, engine/fpsCamera.ts CamView).
//   PW_PORT=<port> /tmp/canal-pw.sh npx playwright test cam-views.spec --project=desktop --workers=1
// CAM_FRAMES=1 writes one frame per view to $CAM_OUT (artifacts/cam-views).
const OUT = process.env.CAM_OUT || 'artifacts/cam-views';

const camState = (page: Page) => page.evaluate(() => {
  const v = (window as any).canalRecallGame.vectorMap, c = v.cameraMap.camera, e = c.eye();
  const g = (window as any).canalRecallGame;
  return { view: v.camViewNow(), fps: v.fpsCameraOn(), eyeM: c.frame().eye[2] - c.elevation, pitch: c.pitch, stored: localStorage.getItem('canalRecallCam'), eye: [e.lng, e.lat], zoom: c.zoom, detached: !!g.camera.detached };
});

test('V cycles chase, close chase and first person; close chase sits lower and nearer than chase', async ({ page }) => {
  test.setTimeout(180_000);
  await openRoute(page, { travelMode: 'car', viewMode: 'chase', abortHeavyTiles: true, query: '?engine=own&cam=chase' });
  await page.evaluate(() => { const g = (window as any).canalRecallGame; Object.assign(g.player, { speed: 0, vx: 0, vy: 0 }); g.player.handleInput = () => {}; });
  await settleWorld(page, 'cam-views start', 30_000);
  const frames = process.env.CAM_FRAMES === '1';
  if (frames) mkdirSync(OUT, { recursive: true });
  const seen: Record<string, Awaited<ReturnType<typeof camState>>> = {};
  for (const want of ['chase', 'close', 'fps', 'chase'] as const) {
    if (Object.keys(seen).length) { await page.keyboard.press('KeyV'); }
    await page.waitForTimeout(2500);
    if (frames && !(want in seen)) await settleWorld(page, `cam-views ${want}`, 20_000);
    const s = await camState(page);
    expect(s.view).toBe(want);
    expect(s.stored === want || (want === 'chase' && Object.keys(seen).length === 0)).toBe(true);
    if (frames && !(want in seen)) await page.screenshot({ path: `${OUT}/${want}.png` });
    if (!(want in seen)) seen[want] = s;
  }
  console.log(JSON.stringify(seen));
  expect(seen.fps.fps).toBe(true);
  expect(seen.close.eyeM).toBeLessThan(seen.chase.eyeM * 0.7);
  expect(seen.close.eyeM).toBeGreaterThan(seen.fps.eyeM);
});
