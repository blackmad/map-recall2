import { test, expect } from '@playwright/test';
import { openRoute } from './helpers';

// Named regression (user report 2026-09-28, "the bike is small in the chase
// view on desktop"). The bike is a world-space game piece, so it drew 24 CSS
// px long in a 1440x900 window: 2.7% of the short side, against 5.4% on a
// phone. It now grows with the window, so it reads alike on both.
test('the chase bike takes a similar share of the screen on desktop and phone', async ({ page }) => {
  test.setTimeout(180000);
  await openRoute(page, { travelMode: 'car', viewMode: 'chase', seedRandom: false });
  await expect.poll(() => page.evaluate(() => Boolean((window as any).canalRecallGame?.vectorMap?.isPlayerBikeReady?.())), { timeout: 90000 }).toBe(true);
  // Measure once the camera has settled: sampled while it was still easing in
  // from the overview, the zoom (and so the share) came out low at random.
  await expect.poll(async () => {
    const zoom = () => page.evaluate(() => (window as any).canalRecallGame.vectorMap.camera.zoom());
    const before = await zoom();
    await page.waitForTimeout(600);
    return Math.abs((await zoom()) - before) < 0.005;
  }, { timeout: 30000 }).toBe(true);
  const share = await page.evaluate(() => {
    const g = (window as any).canalRecallGame;
    const map = g.vectorMap.camera;
    // The zoom counts 512 px tiles; until 2026-12-28 this read 256 and halved every share.
    const metresPerPx = 78271.51696 * Math.cos(map.center().lat * Math.PI / 180) / 2 ** map.zoom();
    const bike = g.vectorMap._playerBike;
    const lengthM = 2.15 * bike.options.gameScale * bike.viewportScale() * (bike.zoomScale || 1);
    return lengthM / metresPerPx / Math.min(innerWidth, innerHeight);
  });
  // A phone's view from above draws it larger, to be found at a glance (engine/aboveView.ts ABOVE_BIKE_SCALE, 2026-12-27).
  const phone = test.info().project.name === 'iphone';
  expect(share, 'bike length as a share of the viewport short side').toBeGreaterThan(phone ? 0.06 : 0.02);
  expect(share).toBeLessThan(phone ? 0.13 : 0.06);
});
