import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { openRoute, settleForShot, teleportRider, useBundlesDir } from './helpers';

// Walk-the-bike footbridges (walkBridges.ts, #405 q3, lane r24-b 2026-11-29). Named regression: feedback bdbf1bf2
// ("got stuck, couldn't drive past here", build eb7e2b0) at the west end of the Jan Wilsbrug approach, facing the
// Kleine Jan Wilsbrug (OSM 27302446, highway=footway). Held forward from the note's pose the rider now walks over the
// footbridge: at walking pace, with the plaque's "walk your bike" line, and reaches the island landing.
// `?walkBridges=0` keeps the old stop. Geometry pins: scripts/check-canal-car.ts and the reachability audit.
// WB_FRAMES=1 [WB_OUT=dir] also writes the before/after frames (desktop and phone).

const POSE = { lng: 4.851012, lat: 52.344424, bearing: 255 };
/** The Kleine Jan Wilsbrug's west (island) landing. */
const WEST_LANDING = { lat: 52.3443595, lng: 4.8505187 };
const OUT = process.env.WB_OUT || 'artifacts/walk-bridges';

type Sample = { t: number; metresToLanding: number; speed: number; walking: boolean; note: string; cap: number };

/**
 * Teleport to the note's pose and hold forward for `seconds`, sampling every animation frame in the page (a phone
 * project's evaluate round trip is too slow to see the walk). `stopWithin`: stop (and halt the bike) on the first
 * walking frame within that many metres of the landing, for a frame on the deck.
 */
async function holdForward(page: Page, seconds: number, stopWithin: number | null = null): Promise<{ samples: Sample[]; shot: boolean }> {
  await teleportRider(page, POSE);
  await page.evaluate(({ landing, seconds, stopWithin }) => {
    const g = (window as any).canalRecallGame, p = g.player;
    // A question card would freeze the ride mid-crossing; this checks riding, not the quiz.
    g._quizFreezesRide = () => false;
    Object.assign(p, { controlMode: 'relative', _streetButtons: null, _cruiseFraction: null, _headingTarget: null, steerInput: 0, brake: 0, throttle: 1 });
    const w = g.osmLoader.latLngToWorld(landing.lat, landing.lng);
    const ppm = (0, eval)('PIXELS_PER_METER') as number;
    const S = (window as any).CanalRecallRoadSurface;
    const cap = S.walkSpeedCap(260 * 1.35);
    const run = { samples: [] as any[], done: false, shot: false };
    (window as any).__walkRun = run;
    const start = performance.now();
    const tick = () => {
      p.throttle = 1;
      const s = { t: performance.now() - start, metresToLanding: Math.hypot(p.x - w.x, p.y - w.y) / ppm, speed: Math.abs(p.speed),
        walking: !!p.walkingBike, note: g._plaqueNotes?.().restrictionNote ?? '', cap };
      run.samples.push(s);
      if (stopWithin !== null && s.walking && s.metresToLanding < stopWithin) { p.throttle = 0; p.speed = 0; p.vx = 0; p.vy = 0; run.shot = true; run.done = true; return; }
      if (s.t > seconds * 1000) { p.throttle = 0; run.done = true; return; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, { landing: WEST_LANDING, seconds, stopWithin });
  await page.waitForFunction(() => (window as any).__walkRun?.done, null, { timeout: (seconds + 30) * 1000, polling: 250 });
  return page.evaluate(() => { const r = (window as any).__walkRun; return { samples: r.samples, shot: r.shot }; });
}

/** For a frame: the route's opening question card covers the phone's lower half; the ride does not wait on it here. */
async function hideQuestionCard(page: Page) {
  await page.evaluate(() => { const g = (window as any).canalRecallGame; if (g._prompt) g._prompt.style.display = 'none'; });
}

async function open(page: Page, query: string) {
  await useBundlesDir(page);
  await openRoute(page, { travelMode: 'car', viewMode: 'chase', query: `?engine=own${query}`, abortHeavyTiles: false, playerTimeoutMs: 120_000 });
  await page.evaluate(() => { const g = (window as any).canalRecallGame; if (g.camera) g.camera.introOverview = 0; g._intro = null; });
}

test('bdbf1bf2: the rider walks the bike over the Kleine Jan Wilsbrug', async ({ page }, info) => {
  test.setTimeout(600_000);
  await open(page, '');
  const loaded = await page.evaluate(() => (window as any).canalRecallGame.track.segments.filter((s: any) => s.walkBike).length);
  expect(loaded, 'walk links are loaded').toBeGreaterThan(50);
  const frames = !!process.env.WB_FRAMES;
  const { samples } = await holdForward(page, 30, frames ? 12 : null);
  const walking = samples.filter(s => s.walking);
  const closest = Math.min(...samples.map(s => s.metresToLanding));
  const cap = samples[0].cap;
  console.log(`${info.project.name}: closest ${closest.toFixed(1)} m, ${walking.length}/${samples.length} samples walking, top on the link ${Math.max(0, ...walking.map(s => s.speed)).toFixed(1)} px/s (cap ${cap.toFixed(1)})`);
  // Timed, not counted in frames: at walking pace the deck takes about 5 s whatever the machine draws.
  expect(walking.length ? walking.at(-1)!.t - walking[0].t : 0, 'the bike walks on the footbridge (ms)').toBeGreaterThan(frames ? 500 : 3000);
  for (const s of walking) expect(s.speed, 'never faster than walking pace on the link').toBeLessThanOrEqual(cap + 0.5);
  expect(walking.some(s => s.note === 'Footbridge: walk your bike'), 'the plaque says to walk the bike').toBe(true);
  // The corridor guard lets the bike drift a few metres off the drawn centreline; 5 m is the landing, not the
  // cycleway end (22.5 m away, where ?walkBridges=0 stops).
  expect(closest, 'it walks over the footbridge to the island landing').toBeLessThan(frames ? 12 : 5);
  if (frames) {
    mkdirSync(OUT, { recursive: true });
    await hideQuestionCard(page);
    const world = await settleForShot(page, 'walk-bridges after');
    await page.screenshot({ path: `${OUT}/${info.project.name}-after.png` });
    writeFileSync(`${OUT}/${info.project.name}-after.json`, JSON.stringify({ world, closest, note: walking.at(-1)?.note }, null, 1));
  }
});

test('bdbf1bf2 with ?walkBridges=0: the old stop at the footbridge', async ({ page }, info) => {
  test.setTimeout(600_000);
  await open(page, '&walkBridges=0');
  expect(await page.evaluate(() => (window as any).canalRecallGame.track.segments.filter((s: any) => s.walkBike).length)).toBe(0);
  const { samples } = await holdForward(page, 6);
  const closest = Math.min(...samples.map(s => s.metresToLanding));
  console.log(`${info.project.name} off: closest ${closest.toFixed(1)} m`);
  expect(samples.some(s => s.walking)).toBe(false);
  expect(closest, 'the bike stops before the footbridge').toBeGreaterThan(10);
  if (process.env.WB_FRAMES) {
    // The before frame: held into the footbridge for 1.2 s (before the dead-end turn-round), stopped at the corridor edge.
    await holdForward(page, 1.2);
    await page.evaluate(() => { const p = (window as any).canalRecallGame.player; p.throttle = 0; p.speed = 0; });
    mkdirSync(OUT, { recursive: true });
    await hideQuestionCard(page);
    const world = await settleForShot(page, 'walk-bridges before');
    await page.screenshot({ path: `${OUT}/${info.project.name}-before.png` });
    writeFileSync(`${OUT}/${info.project.name}-before.json`, JSON.stringify({ world, closest }, null, 1));
  }
});
