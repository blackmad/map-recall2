import { test, expect, type Page } from '@playwright/test';
import { useBundlesDir } from './helpers';

// `?at=lat,lng[,headingDeg]` (game-route.js `_startAtLink`): a testing aid so ride lists can link straight to a
// place. The rider must spawn on the street at the point, in street (bike) mode, on a fresh profile (onboarding
// up) and with an open run that would otherwise resume; other query flags stay in the address.
// Also the #race share link with `travel=bike` (2026-12-17): `bike` was not a recognised travel value, so a fresh
// profile rode the default boat and the street points were swapped for Rijksmuseum → Bijbels Museum.
//   PW_PORT=4615 npx playwright test tests/e2e/ride-at-param.spec.ts --project=desktop --workers=1

const POINT = { lat: 52.37313, lng: 4.83281 };

async function spawned(page: Page) {
  await expect.poll(() => page.evaluate(() => Boolean((window as any).canalRecallGame?.player?.x)), { timeout: 180_000 }).toBe(true);
  return page.evaluate(({ lat, lng }) => {
    const g = (window as any).canalRecallGame, w = g.osmLoader.latLngToWorld(lat, lng);
    // PIXELS_PER_METER = 3 (constants.js).
    return { travel: g.travelMode as string, from: g.routeFrom?.name as string, to: g.routeTo?.name as string, distM: Math.hypot(g.player.x - w.x, g.player.y - w.y) / 3, url: location.href };
  }, POINT);
}

test.beforeEach(async ({ page }) => {
  await page.route(/3dbag|cesium3dtiles/i, route => route.abort());
  await useBundlesDir(page);
});

test('?at= spawns a fresh profile on the street at the point, flags kept', async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto(`/canal-drive/?engine=own&dryWayDecks=registered&at=${POINT.lat},${POINT.lng},90`);
  const ride = await spawned(page);
  console.log(JSON.stringify({ case: 'fresh', ...ride }));
  expect(ride.travel).toBe('car');
  expect(ride.distM).toBeLessThan(30);
  const url = new URL(ride.url);
  expect(url.searchParams.get('dryWayDecks')).toBe('registered');
  expect(url.searchParams.get('engine')).toBe('own');
});

test('?at= wins over an open run that would resume', async ({ page }) => {
  test.setTimeout(240_000);
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    const now = Date.now();
    const from = { id: 'rijksmuseum', name: 'Rijksmuseum', lat: 52.360119, lng: 4.88654 };
    const to = { id: 'lm-extract_landmarks_625563851', name: 'Bijbels Museum', lat: 52.36861, lng: 4.88639 };
    localStorage.setItem('canalRecall.openRun.v1', JSON.stringify({
      version: 1, startedAt: now - 60_000, lastActiveAt: now, stopCount: 1, points: 0, bestStreak: 0, names: [],
      stops: [{ id: from.id, name: from.name, fromName: 'Dam', points: 0, bestStreak: 0, names: [], calm: false, lat: from.lat, lng: from.lng, area: null, at: now }],
      nextLeg: { from, to },
    }));
  });
  await page.goto(`/canal-drive/?ride=daily&at=${POINT.lat},${POINT.lng}`);
  const ride = await spawned(page);
  console.log(JSON.stringify({ case: 'run', ...ride }));
  expect(ride.from).not.toBe('Rijksmuseum');
  expect(ride.travel).toBe('car');
  expect(ride.distM).toBeLessThan(30);
});

test('#race with travel=bike rides the street from its own start', async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto(`/canal-drive/?engine=own&travel=bike&dryWayDecks=registered#race=${POINT.lat},4.83541,${POINT.lat},${POINT.lng},${POINT.lat},4.83801`);
  const ride = await spawned(page);
  console.log(JSON.stringify({ case: 'race-bike', ...ride }));
  expect(ride.travel).toBe('car');
  expect(ride.distM).toBeLessThan(30);
});
