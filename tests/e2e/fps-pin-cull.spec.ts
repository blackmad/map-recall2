import { test, expect, type Page } from '@playwright/test';
import { useEngine } from './helpers';

// Named regression (feedback 6297869b, David 2026-11-28 on Van Baerlestraat 70, first person: "in fps mode, it's
// showing pins for things behind me"). The Free Ride pins for the Stedelijk, the Concertgebouw, the Van Gogh Museum and
// the Ravensbrück memorial were printed on the shopfronts across the street. In first person a pin is drawn only for a
// place in front of the eye (game/offView.ts), on screen (freeRide.ts layoutMarkers) and not behind a nearer building
// (game/fpsPinCull.ts, the engine's POI sightline test). `?fpsPinCull=0` keeps the sightline rule off.
//
//   BUNDLES_DIR=<scratch bundles> PW_PORT=<port> /tmp/canal-pw.sh npx playwright test tests/e2e/fps-pin-cull.spec.ts --project=desktop --workers=1

/** The note's eye: Van Baerlestraat 70, looking south-west across the street (context.player, angle -10.18 rad). */
const POSE = { lng: 4.879327, lat: 52.357132, bearing: 226.6 };
/** Concertgebouwplein looking north-east: the Concertgebouw's side wall in plain sight, 63 m. */
const OPEN = { lng: 4.8783, lat: 52.35545, bearing: 40 };
/** The places the note named: none stands in clear sight from the pose. */
const BEHIND = ['Stedelijk Museum Amsterdam', 'Concertgebouw', 'Van Gogh Museum', 'Ravensbrück memorial'];

async function openPose(page: Page, query: string, pose: { lng: number; lat: number; bearing: number } = POSE): Promise<void> {
  await page.addInitScript(() => {
    try { const k = 'canalRecall.preferences.v1', p = JSON.parse(localStorage.getItem(k) || '{}'); localStorage.setItem(k, JSON.stringify({ ...p, travelMode: 'car', cameraTilt: 15, buildingLook: 'storybook' })); } catch { /* storage off */ }
    let s = 0x5eed1234; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
  });
  await page.route(/ingest\.(us\.)?sentry\.io/, r => r.fulfill({ status: 200, body: '{}' }));
  await useEngine(page);
  await page.goto(`/canal-drive/?engine=own&ride=free${query}`);
  await page.waitForFunction(() => { const g = (window as any).canalRecallGame; return g?.state === 4 && g.camera?.introOverview === 0 && g.freeRide; }, null, { timeout: 240_000 });
  const place = () => page.evaluate(({ lng, lat, bearing }) => {
    const g = (window as any).canalRecallGame, l = g.osmLoader, ppm = (0, eval)('PIXELS_PER_METER') as number;
    const w = l.latLngToWorld?.(lat, lng);
    g.player.x = w ? w.x : l._lastOffsetX + (lng - l._lastCenterLng) * 111320 * Math.cos(l._lastCenterLat * Math.PI / 180) * ppm;
    g.player.y = w ? w.y : l._lastOffsetY - (lat - l._lastCenterLat) * 111320 * ppm;
    g.player.angle = (bearing - 90) * Math.PI / 180;
    g.player.update = function () { this.speed = 0; this.vx = 0; this.vy = 0; };
    g.camera.viewMode = 'chase';
    g.camera.resetForRide?.(g.player);
    return [l._lastCenterLng, l._lastCenterLat];
  }, pose);
  let at = await place();
  for (let r = 0; r < 4; r++) {
    await page.waitForTimeout(3000);
    const now = await page.evaluate(() => { const l = (window as any).canalRecallGame.osmLoader; return [l._lastCenterLng, l._lastCenterLat]; });
    if (now.every((v, i) => v === at[i])) break;
    at = await place();
  }
  await page.evaluate(() => (window as any).canalRecallGame.vectorMap.setFpsCamera(true));
  await expect.poll(() => page.evaluate(() => (window as any).canalRecallGame.vectorMap.fpsActive()), { timeout: 30_000 }).toBe(true);
  await page.waitForFunction(() => { const s = (window as any).canalRecallGame.vectorMap.worldSettled?.(); return !s || s.settled !== false; }, null, { timeout: 90_000, polling: 250 }).catch(() => {});
  await page.waitForTimeout(4000);
}

/** Free Ride pins drawn now (the layout's winners), by place name. */
const drawnPins = (page: Page) => page.evaluate(() => {
  const g = (window as any).canalRecallGame;
  const names = new Map(((g._freeRideNearby || []) as any[]).map(p => [p.key, p.name]));
  return ((g._freeRideMarkers || []) as any[]).map(m => String(names.get(m.key) ?? m.key));
});

test('first person at Van Baerlestraat 70 draws no pin for a place behind the eye or behind the buildings', async ({ page }) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1352, height: 761 });
  await openPose(page, '');
  const pins = await drawnPins(page);
  const out = process.env.FPS_PIN_OUT;
  if (out) await page.screenshot({ path: `${out}/after.png` });
  console.log('pins (cull on)', JSON.stringify(pins));
  for (const name of BEHIND) expect(pins, `${name} is not in sight`).not.toContain(name);
});

test('the off-switch ?fpsPinCull=0 draws the pins behind the buildings again', async ({ page }) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1352, height: 761 });
  await openPose(page, '&fpsPinCull=0');
  const pins = await drawnPins(page);
  const out = process.env.FPS_PIN_OUT;
  if (out) await page.screenshot({ path: `${out}/before.png` });
  console.log('pins (cull off)', JSON.stringify(pins));
  expect(pins.some(name => BEHIND.includes(name)), `some of ${BEHIND.join(', ')} drawn with the switch off: ${pins.join(', ')}`).toBe(true);
});

test('first person keeps the pins of places in plain sight (the Concertgebouw from Concertgebouwplein)', async ({ page }) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1352, height: 761 });
  await openPose(page, '', OPEN);
  const pins = await drawnPins(page);
  const out = process.env.FPS_PIN_OUT;
  if (out) await page.screenshot({ path: `${out}/open.png` });
  console.log('pins (open view)', JSON.stringify(pins));
  expect(pins, 'its side wall faces the eye in clear sight').toContain('Concertgebouw');
});
