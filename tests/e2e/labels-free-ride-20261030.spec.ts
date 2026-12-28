import { expect, test, type Page } from '@playwright/test';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { setHiddenSelect } from './helpers';

// Issue #122, user 2026-10-30, Free Ride in the pitched 3D city:
//  1. labels popped in and out with no fade;
//  2. Klimmuur Centraal alternated between the plaque label and the place pill;
//  3. street names drew over the Oosterdok buildings;
//  4. street names sat across Kattenburg / Kadijksplein at odd angles.
//   LABELS_OUT=<dir> LABELS_TAG=after PW_PORT=4512 npx playwright test labels-free-ride-20261030
const OUT = process.env.LABELS_OUT || 'artifacts/labels-20261030';
const TAG = process.env.LABELS_TAG || 'run';

type Spot = { name: string; at: [number, number]; face: [number, number] };
// De Ruijterkade east of Centraal, looking along Oosterdok towards Klimmuur Centraal.
const OOSTERDOK: Spot = { name: 'oosterdok', at: [4.90560, 52.37840], face: [4.91150, 52.37660] };
// Just beyond Free Ride's marker radius (320 m) of Klimmuur Centraal, looking at it: the overlay names it.
const KLIMMUUR: Spot = { name: 'klimmuur', at: [4.90680, 52.37760], face: [4.91158, 52.37663] };
// Kadijksplein, looking south down the Schippersgracht / Laagte Kadijk.
const KATTENBURG: Spot = { name: 'kattenburg', at: [4.91380, 52.37150], face: [4.91050, 52.36900] };

async function openFreeRide(page: Page) {
  await page.addInitScript(() => {
    let seed = 0x5eed1234;
    Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 0x100000000; };
  });
  await page.route(/3dbag|cesium3dtiles/i, route => route.abort());
  // Before shots: LABELS_BEFORE_DIR holds the pre-#122 scripts (git show HEAD:…), served in place of these.
  const before = process.env.LABELS_BEFORE_DIR;
  if (before) {
    await page.route(/\/canal-drive\/js\/(road-network\.js|vector-map\.js|game-presentation\.bundle\.js|orientation-pois\.bundle\.js)(\?|$)/, route => {
      const file = `${before}/${new URL(route.request().url()).pathname.split('/').pop()}`;
      return existsSync(file) ? route.fulfill({ path: file, contentType: 'application/javascript' }) : route.continue();
    });
  }
  await page.goto('/canal-drive/');
  await expect.poll(() => page.evaluate(() => Boolean((window as any).canalRecallGame))).toBe(true);
  await expect(page.locator('#route-card')).toBeVisible();
  await setHiddenSelect(page, 'travel-mode', 'car');
  await setHiddenSelect(page, 'view-mode', 'chase');
  await page.locator('[data-choice="route:free"]').click();
  await page.locator('#route-card').evaluate((form: HTMLFormElement) => form.requestSubmit());
  await expect.poll(() => page.evaluate(() => (window as any).canalRecallGame.state), { timeout: 120_000 }).toBe(4);
}

/** Park the rider at `at`, facing `face`; `speedPx` > 0 rides straight on. */
async function park(page: Page, spot: Spot, speedPx = 0) {
  await page.evaluate(({ at, face, speedPx }) => {
    const g = (window as any).canalRecallGame, L = g.osmLoader;
    const k = 111320 * Math.cos(L._lastCenterLat * Math.PI / 180) * PIXELS_PER_METER;
    const toWorld = ([lng, lat]: number[]) => ({ x: L._lastOffsetX + (lng - L._lastCenterLng) * k, y: L._lastOffsetY - (lat - L._lastCenterLat) * 111320 * PIXELS_PER_METER });
    const a = toWorld(at), b = toWorld(face);
    g.player.x = a.x; g.player.y = a.y; g.player.angle = Math.atan2(b.y - a.y, b.x - a.x);
    g.player.speed = speedPx; g.player.vx = 0; g.player.vy = 0;
  }, { ...spot, speedPx });
}

/** The sightline test over 60 frames: a name is asked about again only now and then, so one frame's count is often nought. */
async function sightlines(page: Page) {
  return page.evaluate(async () => {
    const o = (window as any).canalRecallGame._streetLabelOcclusion;
    const hidden = new Set<string>();
    let tested = 0;
    for (let i = 0; i < 60 && o; i++) {
      await new Promise(r => requestAnimationFrame(r));
      tested += o.stats.tested;
      for (const name of o.lastHidden) hidden.add(name);
    }
    return o ? { tested, hidden: [...hidden], ready: o.index.ready } : null;
  });
}

/** What the label layers drew this frame. */
async function probe(page: Page) {
  const occlusion = await sightlines(page);
  return page.evaluate((occlusion) => {
    const g = (window as any).canalRecallGame, vm = g.vectorMap;
    return {
      viewMode: g.viewMode, freeRide: !!g.freeRide,
      pitch: (vm?.map ?? vm?.cameraMap)?.getPitch?.(),
      occlusion,
      streets: (g.track.lastDrawnLabels || []).map((r: any) => ({ text: r.text, x: Math.round(r.x), y: Math.round(r.y), angle: r.angle, screenAngle: r.screenAngle, alpha: r.alpha })),
      // The engine's own place labels, and the places a pill names (one look per place).
      labels: (vm?._labels?.drawn || []).filter((l: any) => l.kind === 'poi' && l.alpha === 1).map((l: any) => l.text),
      pills: (g._freeRideMarkers || []).map((m: any) => (g._freeRideNearby || []).find((p: any) => p.key === m.key)?.name).filter(Boolean),
      nearby: (g._freeRideNearby || []).map((p: any) => p.name),
    };
  }, occlusion);
}

/**
 * Label churn while the rider rides on, sampled every animation frame. Each
 * painted street name, place pill and map label has a strength (alpha);
 * a "snap" is a jump of more than half its strength in one frame (a pop, the
 * user's complaint) that the 300 ms fade could not have made in the time that
 * frame took (a machine without a graphics card has frames of 200 ms); a "flip" is a crossing of half strength either way.
 */
async function flipsPerSecond(page: Page, seconds: number) {
  return page.evaluate((seconds) => new Promise<any>(resolve => {
    const g = (window as any).canalRecallGame;
    let prev = new Map<string, number>();
    let flips = 0, snaps = 0, frames = 0, first = true;
    const kinds = { street: { flips: 0, snaps: 0 }, place: { flips: 0, snaps: 0 } } as Record<string, { flips: number; snaps: number }>;
    const t0 = performance.now();
    let last = t0;
    const popped: string[] = [];
    const tick = () => {
      const now = new Map<string, number>(), at = performance.now(), frameMs = at - last, couldFade = 1.5 * frameMs / 300; // 1.5: an eased fade's steepest part
      last = at;
      const painted = g.track.lastPaintedLabels || g.track.lastDrawnLabels || [];
      for (const r of painted) {
        const key = `street:${r.text}@${Math.round(r.wx)},${Math.round(r.wy)}`;
        now.set(key, Math.max(now.get(key) ?? 0, r.alpha ?? 1));
      }
      for (const l of g.vectorMap?._labels?.drawn || []) now.set(`${l.kind === 'poi' ? 'place' : 'street'}:map:${l.id}`, Math.max(now.get(`${l.kind === 'poi' ? 'place' : 'street'}:map:${l.id}`) ?? 0, l.alpha));
      const fade = g._freeRideMarkerFade;
      // Every pill the fade still draws: a pill that lost its place is held, then fades, and is in neither the placed
      // markers nor the fade's leftovers meanwhile.
      for (const key of fade ? fade.states.keys() : []) now.set(`place:pill:${key}`, fade.alpha(key));
      if (!first) {
        for (const key of new Set([...now.keys(), ...prev.keys()])) {
          const a = prev.get(key) ?? 0, b = now.get(key) ?? 0;
          const kind = kinds[key.split(':')[0]];
          if (Math.abs(b - a) > Math.max(0.5, couldFade)) { snaps++; kind.snaps++; popped.push(`${key} ${a.toFixed(2)} -> ${b.toFixed(2)} in ${Math.round(frameMs)} ms`); }
          if ((a >= 0.5) !== (b >= 0.5)) { flips++; kind.flips++; }
        }
      }
      first = false; prev = now; frames++;
      if (performance.now() - t0 < seconds * 1000) requestAnimationFrame(tick);
      else {
        const per = (n: number) => +(n / seconds).toFixed(2);
        resolve({ seconds, frames, flipsPerS: per(flips), snapsPerS: per(snaps), popped,
          street: { flipsPerS: per(kinds.street.flips), snapsPerS: per(kinds.street.snaps) },
          place: { flipsPerS: per(kinds.place.flips), snapsPerS: per(kinds.place.snaps) } });
      }
    };
    requestAnimationFrame(tick);
  }), seconds);
}

async function settle(page: Page) {
  await page.waitForFunction(() => ((window as any).canalRecallGame._streetLabelOcclusion?.stats.features ?? 0) > 500, null, { timeout: 90_000, polling: 500 }).catch(() => {});
  await page.waitForTimeout(5000);
}

test('labels 2026-10-30: Oosterdok and Kattenburg in pitched Free Ride', async ({ page }, info) => {
  test.setTimeout(400_000);
  const dir = `${OUT}/${info.project.name}`;
  mkdirSync(dir, { recursive: true });
  await openFreeRide(page);
  const report: Record<string, unknown> = {};
  for (const spot of [OOSTERDOK, KLIMMUUR, KATTENBURG]) {
    await park(page, spot);
    await settle(page);
    report[spot.name] = await probe(page);
    await page.screenshot({ path: `${dir}/${spot.name}-${TAG}.png` });
  }
  // A scripted ride along De Ruijterkade: label churn per second.
  // 3. North-up / heading-up tilt the map 14°: the sightline test runs there too.
  await page.evaluate(() => { const g = (window as any).canalRecallGame; g.viewMode = 'heading'; g.camera.viewMode = 'heading'; });
  await park(page, OOSTERDOK);
  await settle(page);
  const heading = await sightlines(page);
  report.headingOcclusion = { pitch: await page.evaluate(() => (window as any).canalRecallGame.vectorMap.camera.pitch()), ...heading, active: !!heading?.ready && heading.tested + heading.hidden.length > 0 };
  await page.screenshot({ path: `${dir}/oosterdok-heading-${TAG}.png` });
  await page.evaluate(() => { const g = (window as any).canalRecallGame; g.viewMode = 'chase'; g.camera.viewMode = 'chase'; });
  // Ride east along De Ruijterkade / Piet Heinkade with the throttle held.
  await park(page, { name: 'ride', at: OOSTERDOK.at, face: [4.91500, 52.38000] });
  await page.locator('#gameCanvas').focus();
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(800);
  report.ride = await flipsPerSecond(page, 10);
  await page.keyboard.up('ArrowUp');
  writeFileSync(`${dir}/report-${TAG}.json`, JSON.stringify(report, null, 1));
  console.log(info.project.name, JSON.stringify(report.ride));
  const oosterdok = report.oosterdok as any, kattenburg = report.kattenburg as any, klimmuur = report.klimmuur as any;
  expect(oosterdok.freeRide).toBe(true);
  if (process.env.LABELS_PROBE || process.env.LABELS_BEFORE_DIR) return;
  // 1. Labels fade: almost no label pops in or out in one frame.
  expect((report.ride as any).snapsPerS, `label pops per second on the ride: ${(report.ride as any).popped.join('; ')}`).toBeLessThan(0.5);
  // 2. One look per place: no map label for a place Free Ride marks with a pill (Klimmuur Centraal had both).
  // A phone's narrower view can miss them at one spot, never at all three.
  expect([oosterdok, klimmuur, kattenburg].flatMap(view => view.pills).length, 'the views have pills to compare with').toBeGreaterThan(0);
  for (const view of [oosterdok, klimmuur, kattenburg]) {
    expect(view.labels.filter((name: string) => view.pills.includes(name)), 'places with a pill and a label').toEqual([]);
  }
  // 3. The occlusion test runs in pitched Free Ride and hides names behind the Oosterdok buildings,
  //    and in the 14° heading-up view as well.
  expect(oosterdok.occlusion?.ready, 'sightline index ready').toBe(true);
  // A phone looks down on a few streets round the bike, where hardly a house stands before a name: there it only has to run.
  if (info.project.name === 'iphone') expect([oosterdok, klimmuur, kattenburg].reduce((sum, view) => sum + view.occlusion.tested, 0), 'names tested').toBeGreaterThan(0);
  else expect(oosterdok.occlusion?.hidden.length, 'names behind Oosterdokseiland hidden').toBeGreaterThan(0);
  expect((report.headingOcclusion as any).active, `occlusion runs in heading-up ${JSON.stringify(report.headingOcclusion)}`).toBe(true);
  // 4. Every street name follows its street's on-screen direction and stays upright.
  for (const view of [oosterdok, kattenburg]) {
    for (const s of view.streets) {
      expect(Math.abs(s.screenAngle), `${s.text} upright`).toBeLessThanOrEqual(Math.PI / 2 + 1e-6);
    }
  }
});
