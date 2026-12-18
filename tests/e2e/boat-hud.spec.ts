import { test, expect, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { openRoute, settleWorld } from './helpers';

// The skipper's boat in first person (engine/boatHud.ts):
//   PW_PORT=<port> npx playwright test boat-hud.spec --project=desktop --workers=1   (and --project=iphone)
// Always: in boat mode's first person the layer draws the boat (2 draw calls, no bike), the wheel turns with the
// steer, chase draws nothing, `?boatHud=0` draws nothing. BOAT_HUD_FRAMES=1 writes before/after frames to $BOAT_HUD_OUT.
const OUT = process.env.BOAT_HUD_OUT || 'artifacts/boat-hud';

const hud = (page: Page) => page.evaluate(() => {
  const v = (window as any).canalRecallGame.vectorMap;
  return { fps: v.fpsActive(), frame: v.bikeHudFrame, last: v._bikeHud?.last ?? null, made: !!v._bikeHud };
});

async function open(page: Page, query: string): Promise<void> {
  await openRoute(page, { travelMode: 'boat', viewMode: 'chase', abortHeavyTiles: true, query: `?engine=own${query}` });
  await page.evaluate(() => {
    const g = (window as any).canalRecallGame;
    Object.assign(g.player, { speed: 0, vx: 0, vy: 0, steerInput: 0 });
    g.player.handleInput = () => {};
    g.vectorMap.setFpsCamera(true);
  });
  await expect.poll(() => page.evaluate(() => !!(window as any).canalRecallGame.vectorMap._ownGround?.ready), { timeout: 60_000, intervals: [500] }).toBe(true);
  await page.waitForTimeout(2000);
  await settleWorld(page, 'boat-hud', 30_000);
  await page.waitForTimeout(800);
}

const pinSteer = (page: Page, steer: number) => page.evaluate(s => {
  const w = window as any; w.__boatHudSteer = s;
  Object.defineProperty(w.canalRecallGame.player, 'steerInput', { get: () => w.__boatHudSteer, set: () => {}, configurable: true });
}, steer);

test('the boat is drawn in boat first person, its wheel turns with the steer, chase draws nothing', async ({ page }) => {
  test.setTimeout(180_000);
  await open(page, '');
  const on = await hud(page);
  expect(on.fps && on.made && on.frame?.kind === 'boat', JSON.stringify(on)).toBe(true);
  expect(on.last.calls, `2 draw calls ${JSON.stringify(on.last)}`).toBe(2);
  expect(on.last.triangles).toBeLessThan(1500);
  expect(on.frame.lean).toBe(0);
  await pinSteer(page, 1);
  await expect.poll(async () => (await hud(page)).frame?.steer ?? 0, { timeout: 5_000 }).toBeLessThan(-0.25);
  await page.evaluate(() => { (window as any).__boatHudSteer = 0; });
  await page.evaluate(() => (window as any).canalRecallGame.vectorMap.setCamView('chase'));
  await page.waitForTimeout(800);
  expect((await hud(page)).frame).toBeNull();
});

test('?boatHud=0 draws nothing', async ({ page }) => {
  test.setTimeout(150_000);
  await open(page, '&boatHud=0');
  const off = await hud(page);
  expect(off.fps, JSON.stringify(off)).toBe(true);
  expect(off.frame).toBeNull();
  expect(off.made).toBe(false);
});

test('before/after first-person boat frames', async ({ page }, info) => {
  test.skip(process.env.BOAT_HUD_FRAMES !== '1', 'BOAT_HUD_FRAMES=1 writes frames');
  test.setTimeout(300_000);
  const dir = `${OUT}/${info.project.name}`;
  mkdirSync(dir, { recursive: true });
  for (const [tag, q] of [['before', '&boatHud=0'], ['after', '']] as const) {
    await open(page, q);
    await page.screenshot({ path: `${dir}/start-${tag}.png` });
    if (tag === 'after') {
      await pinSteer(page, 1);
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${dir}/start-steer-right.png` });
      await page.evaluate(() => { (window as any).__boatHudSteer = 0; });
      await page.evaluate(() => (window as any).canalRecallGame.vectorMap.fpsLookBy(0, 120));
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${dir}/start-look-down.png` });
    }
  }
});
