import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { openRoute, settleWorld } from './helpers';

// The rider's own bike in first person (engine/bikeHud.ts, lane bike-hud-20261211):
//   PW_PORT=<port> /tmp/canal-pw.sh npx playwright test bike-hud.spec --project=desktop --workers=1   (and --project=iphone)
// Always: drawn only in first person (2 draw calls), gone in chase and close chase, `?bikeHud=0` draws nothing;
// the bars turn with the steer input and stay on the heading when the head looks around.
// BIKE_HUD_FRAMES=1 writes before (`bikeHud=0`) / after frames at three poses to $BIKE_HUD_OUT.
const OUT = process.env.BIKE_HUD_OUT || 'artifacts/bike-hud';

interface StreetPose { name: string; street: string; frac: number; near?: [number, number]; steer?: number }
const POSES: StreetPose[] = [
  { name: 'canal-prinsengracht', street: 'Prinsengracht', frac: 0.5, near: [4.88395, 52.37335] },
  { name: 'shopping-leidsestraat', street: 'Leidsestraat', frac: 0.4 },
  { name: 'turn-hartenstraat', street: 'Hartenstraat', frac: 0.2, steer: 1 },
];
const KX = 111_320 * Math.cos(52.37 * Math.PI / 180), KY = 110_540;

async function goTo(page: Page, p: StreetPose): Promise<void> {
  const r = await page.evaluate(({ street, near, KX, KY }) => {
    const d = (window as any).canalRecallGame.vectorMap._labels.data;
    const pieces = d.streets.filter((s: any) => s.name === street);
    const len = (pts: number[][]) => pts.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0);
    const nl = near ? [(near[0] - 4.9) * KX, (near[1] - 52.37) * KY] : null;
    const dist = (pts: number[][]) => nl ? Math.min(...pts.map(q => Math.hypot(q[0] - nl[0], q[1] - nl[1]))) : 0;
    pieces.sort((a: any, b: any) => (nl ? dist(a.points) - dist(b.points) : len(b.points) - len(a.points)));
    return pieces[0]?.points as number[][] | undefined;
  }, { street: p.street, near: p.near ?? null, KX, KY });
  if (!r) throw new Error(`no overview street ${p.street}`);
  const cum = [0];
  for (let i = 1; i < r.length; i++) cum.push(cum[i - 1] + Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]));
  const at = cum[cum.length - 1] * p.frac;
  let i = 1;
  while (i < r.length - 1 && cum[i] < at) i++;
  const a = r[i - 1], b = r[i], t = (at - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
  const lng = 4.9 + (a[0] + (b[0] - a[0]) * t) / KX, lat = 52.37 + (a[1] + (b[1] - a[1]) * t) / KY;
  const bearing = (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI + 360) % 360;
  const teleport = () => page.evaluate(({ lng, lat, bearing, steer }) => {
    const g = (window as any).canalRecallGame, l = g.osmLoader, ppm = (0, eval)('PIXELS_PER_METER') as number;
    const br = bearing * Math.PI / 180;
    g.player.x = l._lastOffsetX + (lng - l._lastCenterLng) * 111320 * Math.cos(l._lastCenterLat * Math.PI / 180) * ppm;
    g.player.y = l._lastOffsetY - (lat - l._lastCenterLat) * 111320 * ppm;
    g.player.angle = Math.atan2(-Math.cos(br), Math.sin(br));
    Object.assign(g.player, { speed: 0, vx: 0, vy: 0, steerInput: steer });
    g.player.handleInput = () => {};
  }, { lng, lat, bearing, steer: p.steer ?? 0 });
  await teleport();
  await page.waitForTimeout(2500);
  await teleport();
  await page.waitForTimeout(1500);
  await settleWorld(page, p.name, 20_000);
  await page.waitForTimeout(800);
}

const hud = (page: Page) => page.evaluate(() => {
  const v = (window as any).canalRecallGame.vectorMap;
  return { view: v.camViewNow(), fps: v.fpsActive(), frame: v.bikeHudFrame, last: v._bikeHud?.last ?? null, made: !!v._bikeHud };
});

async function open(page: Page, query: string): Promise<void> {
  await openRoute(page, { travelMode: 'car', viewMode: 'chase', abortHeavyTiles: true, query: `?engine=own${query}` });
  await page.evaluate(() => (window as any).canalRecallGame.vectorMap.setFpsCamera(true));
  await expect.poll(() => page.evaluate(() => !!(window as any).canalRecallGame.vectorMap._ownGround?.ready), { timeout: 60_000, intervals: [500] }).toBe(true);
}

test('the bike is drawn in first person only, turns with the steer and holds the heading under a head turn', async ({ page }) => {
  test.setTimeout(180_000);
  await open(page, '');
  await goTo(page, POSES[0]);
  const on = await hud(page);
  expect(on.fps && on.made, JSON.stringify(on)).toBe(true);
  expect(on.last.calls, `2 draw calls ${JSON.stringify(on.last)}`).toBe(2);
  expect(on.last.triangles).toBeLessThan(1000);
  // Steer right: the bars turn (negative about the steering axis), bounded.
  // Pinned through a property: the touch controls write player.steerInput on the phone every frame.
  await page.evaluate(() => { const w = window as any; w.__bikeHudSteer = 1; Object.defineProperty(w.canalRecallGame.player, 'steerInput', { get: () => w.__bikeHudSteer, set: () => {}, configurable: true }); });
  await expect.poll(async () => (await hud(page)).frame?.steer ?? 0, { timeout: 30_000 }).toBeLessThan(-0.25);
  await page.evaluate(() => { (window as any).__bikeHudSteer = 0; });
  await expect.poll(async () => (await hud(page)).frame?.steer ?? 1, { timeout: 30_000 }).toBe(0);
  // A head turn turns the camera; the body bearing (the bars) stays.
  const before = (await hud(page)).frame;
  await page.evaluate(() => (window as any).canalRecallGame.vectorMap.fpsLookBy(-160, 0));
  await page.waitForTimeout(300);
  const looking = (await hud(page)).frame;
  expect(Math.abs(looking.lookYawDeg), JSON.stringify(looking)).toBeGreaterThan(20);
  expect(Math.abs(looking.bodyBearingDeg - before.bodyBearingDeg), 'the bars hold the heading').toBeLessThan(1);
  await page.evaluate(() => (window as any).canalRecallGame.vectorMap.fpsLookRelease());
  // Chase and close chase: no bike frame.
  await page.evaluate(() => (window as any).canalRecallGame.vectorMap.setCamView('chase'));
  await page.waitForTimeout(800);
  expect((await hud(page)).frame).toBeNull();
  await page.evaluate(() => (window as any).canalRecallGame.vectorMap.setCamView('close'));
  await page.waitForTimeout(800);
  expect((await hud(page)).frame).toBeNull();
});

test('?bikeHud=0 draws nothing', async ({ page }) => {
  test.setTimeout(150_000);
  await open(page, '&bikeHud=0');
  await goTo(page, POSES[0]);
  const off = await hud(page);
  expect(off.fps, JSON.stringify(off)).toBe(true);
  expect(off.frame).toBeNull();
  expect(off.made).toBe(false);
});

test('before/after first-person frames', async ({ page }, info) => {
  test.skip(process.env.BIKE_HUD_FRAMES !== '1', 'BIKE_HUD_FRAMES=1 writes frames');
  test.setTimeout(400_000);
  const dir = `${OUT}/${info.project.name}`;
  mkdirSync(dir, { recursive: true });
  const stats: Record<string, unknown> = {};
  for (const [tag, q] of [['before', '&bikeHud=0'], ['after', '']] as const) {
    await open(page, q);
    for (const p of POSES) {
      await goTo(page, p);
      // The world's draw calls and frame time, then the bike's own.
      const s = await page.evaluate(async () => {
        const v = (window as any).canalRecallGame.vectorMap, host = v.host, f = v._sharedFrame;
        const times: number[] = [];
        for (let i = 0; i < 40; i++) { host.triggerRepaint(); const t = performance.now(); await new Promise(r => requestAnimationFrame(r)); times.push(performance.now() - t); }
        times.sort((a, b) => a - b);
        return { worldCalls: f.stats.main.calls + f.stats.overlay.calls, renderMs: host.stats.renderMs, rafMedianMs: times[20], hud: v._bikeHud?.last ?? null };
      });
      stats[`${tag}/${p.name}`] = s;
      await page.screenshot({ path: `${dir}/${p.name}-${tag}.png` });
      // The world canvas alone (no HUD cards over it), drawn and read in one task.
      const bare = await page.evaluate(() => { const v = (window as any).canalRecallGame.vectorMap; v.host._render(); return v.host.renderer.domElement.toDataURL('image/png'); });
      writeFileSync(`${dir}/${p.name}-${tag}-bare.png`, Buffer.from(bare.split(',')[1], 'base64'));
      if (tag === 'after' && p.name === POSES[0].name) {
        await page.evaluate(() => (window as any).canalRecallGame.vectorMap.fpsLookBy(-200, 0));
        await page.waitForTimeout(400);
        await page.screenshot({ path: `${dir}/${p.name}-look-right.png` });
        await page.evaluate(() => (window as any).canalRecallGame.vectorMap.fpsLookRelease());
        await page.waitForTimeout(1500);
      }
    }
  }
  writeFileSync(`${dir}/stats.json`, JSON.stringify(stats, null, 2));
  console.log('bike hud stats', JSON.stringify(stats));
});
