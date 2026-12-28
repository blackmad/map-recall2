import { expect, type Page, test } from '@playwright/test';
import { setHiddenSelect } from './helpers';

// Free Ride (src/canalRecall/game/freeRide.ts, freeRideRuntime.ts): chosen on
// the setup screen, no route and no questions, markers over nearby places, facts that open by themselves, a
// tap opens the card, Route setup (pause card, or settings on a phone) ends it.

type FreeRideGame = {
  state: number;
  freeRide?: boolean;
  quizPromptName: string;
  routePath: unknown[] | null;
  viewport: { width: number };
  canvas: HTMLCanvasElement;
  _landmarkNotice: { id: string; name: string } | null;
  _freeRideNearby?: Array<{ key: string; name: string }>;
  _freeRideMarkers?: Array<{ key: string; box: { x: number; y: number; w: number; h: number } }>;
};

const game = (page: Page) => page.evaluate(() => {
  const g = (window as unknown as { canalRecallGame: FreeRideGame }).canalRecallGame;
  return {
    state: g.state,
    freeRide: !!g.freeRide,
    quiz: g.quizPromptName,
    route: g.routePath?.length ?? 0,
    notice: g._landmarkNotice?.name ?? null,
    markers: g._freeRideMarkers?.length ?? 0,
  };
});

/** A canvas-space box's centre in page coordinates. */
async function pagePoint(page: Page, which: 'marker' | 'close'): Promise<{ x: number; y: number; name?: string } | null> {
  return page.evaluate((target) => {
    const g = (window as unknown as { canalRecallGame: FreeRideGame }).canalRecallGame;
    const rect = g.canvas.getBoundingClientRect();
    const scale = rect.width / g.viewport.width;
    if (target === 'close') {
      const b = document.querySelector('#notice-card .notice-close')?.getBoundingClientRect();
      return b ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null;
    }
    const marker = g._freeRideMarkers?.[0];
    if (!marker) return null;
    const name = g._freeRideNearby?.find(place => place.key === marker.key)?.name;
    const b = marker.box;
    return { x: rect.left + (b.x + b.w / 2) * scale, y: rect.top + (b.y + b.h / 2) * scale, name };
  }, which);
}

test('free ride: ride without questions, tap a marker for its card, close it, leave from the pause card', async ({ page }) => {
  await page.addInitScript(() => {
    let seed = 0x5eed1234;
    Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 0x100000000; };
  });
  await page.route(/3dbag|cesium3dtiles/i, route => route.abort());
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(String(error)));

  await page.goto('/canal-drive/');
  await expect.poll(() => page.evaluate(() => Boolean((window as unknown as { canalRecallGame?: unknown }).canalRecallGame))).toBe(true);
  await expect(page.locator('#route-card')).toBeVisible();
  await setHiddenSelect(page, 'travel-mode', 'car');
  await setHiddenSelect(page, 'view-mode', 'north');
  // The visible control, as a rider picks it.
  await page.locator('[data-choice="route:free"]').click();
  await expect(page.locator('#route-start')).toHaveText(/free ride/i);
  await page.locator('#route-card').evaluate((form: HTMLFormElement) => form.requestSubmit());
  await expect.poll(async () => (await game(page)).state, { timeout: 90_000 }).toBe(4);

  const started = await game(page);
  expect(started.freeRide).toBe(true);
  expect(started.route).toBe(0);
  await expect(page.locator('#free-ride-bar, #free-ride-exit')).toHaveCount(0);

  // Ride a few seconds. Nothing is asked, however many streets go by.
  await page.locator('#gameCanvas').focus();
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(3000);
  await page.keyboard.up('ArrowUp');
  expect((await game(page)).quiz).toBe('');
  await expect(page.locator('#canal-prompt')).toBeHidden();

  // The start is a random hand-picked landmark, some with nothing else
  // nearby; put the bike on the street beside the Westerkerk so the markers
  // are deterministic.
  await page.evaluate(() => {
    const g = (window as unknown as { canalRecallGame: any }).canalRecallGame;
    const church = g.landmarks.find((l: { name: string }) => /^westerkerk$/i.test(l.name));
    if (!church) return;
    const road = g.track.getNearestRoad(church.x, church.y + 120);
    if (!road) return;
    g.player.x = road.x; g.player.y = road.y; g.player.speed = 0; g.player.vx = 0; g.player.vy = 0;
    g.player.angle = road.angle;
    g.camera.resetForRide?.(g.player);
  });

  // A marker over a nearby place; tap it and its card opens.
  // Markers are laid out per frame (one can step aside for the vehicle), so
  // take the point from the same read that found it.
  let marker: Awaited<ReturnType<typeof pagePoint>> = null;
  await expect.poll(async () => (marker = await pagePoint(page, 'marker')) !== null, { timeout: 20_000 }).toBe(true);
  await page.mouse.click(marker!.x, marker!.y);
  // A fact card may be up already by itself; the tapped place takes its spot.
  await expect.poll(async () => (await game(page)).notice?.toLowerCase() ?? '', { timeout: 5_000 }).toContain(marker!.name!.toLowerCase().slice(0, 6));

  // Its close corner puts it away.
  await expect.poll(() => pagePoint(page, 'close')).not.toBeNull();
  const close = await pagePoint(page, 'close');
  await page.mouse.click(close!.x, close!.y);
  await expect.poll(async () => (await game(page)).notice).toBeNull();

  // Two ways out, as on any ride. A phone has no P key: a tap on the map brings the gear, and settings has Route setup.
  if (test.info().project.name === 'desktop') {
    await page.keyboard.press('KeyP');
    await page.locator('#pause-card [data-pause-action="route"]').click();
  } else {
    // The gear goes away again after a few seconds, which a loaded test machine can miss: then tap once more, as a rider would.
    await expect(async () => {
      await page.touchscreen.tap(page.viewportSize()!.width / 2, page.viewportSize()!.height * 0.35);
      await page.locator('#open-settings').click({ timeout: 4_000 });
    }).toPass({ timeout: 60_000 });
    await page.locator('#settings-panel').getByRole('button', { name: 'Route setup' }).click();
  }
  await expect(page.locator('#route-card')).toBeVisible();
  const after = await game(page);
  expect(after.freeRide).toBe(false);
  expect(errors).toEqual([]);
});

// David 2026-12-23: "free ride should show trivia". Facts, never questions; the clock is stepped because software
// graphics ride at a crawl.
test('free ride tells the street\'s name and the place ahead by itself, and lets a card go once left behind', async ({ page }) => {
  await page.route(/3dbag|cesium3dtiles/i, route => route.abort());
  await page.goto('/canal-drive/');
  await page.waitForFunction(() => !!(window as any).canalRecallGame?._overlay && !!document.querySelector('#route-card'));
  await page.evaluate(() => {
    const g = (window as any).canalRecallGame;
    g._overlay.store.patchPrefs({ travelMode: 'car', viewMode: 'chase' }, g._overlayZoom());
    g._jumpToPlace({ name: 'Prinsengracht', lat: 52.3741, lng: 4.8840 });
  });
  await expect.poll(async () => (await game(page)).state, { timeout: 90_000 }).toBe(4);
  const ride = (dx: number, dy: number) => page.evaluate(([x, y]) => {
    const g = (window as any).canalRecallGame;
    const road = g.track.getNearestRoad(g.player.x + x, g.player.y + y);
    Object.assign(g.player, { x: road.x, y: road.y, speed: 0 });
  }, [dx, dy]);
  const pass = (seconds: number) => page.evaluate(limit => {
    const g = (window as any).canalRecallGame, seen: Array<string | null> = [], lines: string[] = [];
    let together = false;
    for (let t = 0; t < limit; t += 0.1) {
      g.raceTime += 0.1; g._updateLandmarks(0.1);
      // What every frame does after it, for the line under the sign.
      const line = g._streetStoryLine = g._streetStory(g._lastPlaqueName, g._teachingGate());
      if (line && lines.at(-1) !== line) lines.push(line);
      together ||= !!line && !!g._landmarkNotice;
      const now = g._landmarkNotice ? `${g._landmarkNoticeSource}:${g._landmarkNotice.name}` : null;
      if (seen.at(-1) !== now) seen.push(now);
    }
    return { seen, lines, together, quiz: g.quizPromptName as string };
  }, seconds);
  // On the Prinsengracht, 50 m short of the Westerkerk.
  await page.evaluate(() => {
    const g = (window as any).canalRecallGame;
    const church = g.landmarks.find((l: { name: string }) => /^westerkerk$/i.test(l.name));
    const road = g.track.getNearestRoad(church.x - 60, church.y + 200);
    const ahead = Math.cos(road.angle) * (church.x - road.x) + Math.sin(road.angle) * (church.y - road.y) >= 0;
    const angle = ahead ? road.angle : road.angle + Math.PI;
    Object.assign(g.player, { x: road.x, y: road.y, speed: 0, angle, _headingTarget: angle });
  });
  await expect.poll(() => page.evaluate(() => (window as any).canalRecallGame._lastPlaqueName)).toBe('Prinsengracht');
  // The names arrive once the ride has begun (rideText.ts).
  await expect.poll(() => page.evaluate(() => (window as any).canalRecallGame._rideTextReady), { timeout: 60_000 }).toBe(true);
  // Why it is called that stands under the sign, and leaves the card to the buildings (David, 2026-12-26).
  const phone = test.info().project.name === 'iphone';
  // The church is in view from here, and would have the card first.
  await page.evaluate(() => { const g = (window as any).canalRecallGame; g.__seen = new Set(g._seenLandmarks); for (const l of g.landmarks) g._seenLandmarks.add(l.id); g._clearLandmarkNotice(); g._lastDriveByAt = null; });
  const street = await pass(4);
  expect(street.lines.join()).toContain('Princes of Orange');
  const note = page.locator('.ride-notes [data-ride-note="story"]');
  await expect(note).toContainText('Princes of Orange');
  await page.screenshot({ path: `artifacts/street-story/free-ride-${test.info().project.name}.png` });
  const later = await pass(phone ? 20 : 6);
  if (phone) expect(street.together || later.together, 'one text at a time on a phone').toBe(false);
  expect([...street.seen, ...later.seen], 'the article has the card').toContain('street:Prinsengracht');
  const card = page.locator('#notice-card');
  await expect(card).toBeVisible();
  await expect(card, 'the origin is told once').not.toContainText('Princes of Orange');
  await expect(card.locator('[data-notice-action]')).toHaveCount(0);
  // The yellow card grows upwards with a long fact (David, 2026-12-27), as far as the bike and no further.
  if (phone) {
    const bikeBottom = await page.evaluate(() => {
      const g = (window as any).canalRecallGame, at = g.camera.worldToScreen(g.player.x, g.player.y), canvas = g.canvas.getBoundingClientRect();
      return canvas.top + at.y * canvas.height / g.viewport.height + 20;
    });
    expect((await card.boundingBox())!.y, 'the card stays clear of the bike').toBeGreaterThan(bikeBottom);
  }
  await page.evaluate(() => {
    const g = (window as any).canalRecallGame;
    Object.assign(g.player, { x: g.player.x + Math.cos(g.player.angle) * 60, y: g.player.y + Math.sin(g.player.angle) * 60 });
  });
  await page.evaluate(() => { const g = (window as any).canalRecallGame; g._seenLandmarks = g.__seen; });
  // The church has to be in view: the camera follows, and the city around it is there.
  await expect.poll(() => page.evaluate(() => {
    const g = (window as any).canalRecallGame, church = g.landmarks.find((l: { name: string }) => /^westerkerk$/i.test(l.name));
    return g.vectorMap.pinSightBlocked('test', church.ownX, church.ownY, g.osmLoader);
  }), { timeout: 60_000 }).not.toBeNull();
  const place = await pass(20);
  // Its tower is a landmark of its own, and stands nearer the street.
  expect(place.seen.join()).toMatch(/drive-by:Wester(kerk|toren)/);
  expect(place.quiz).toBe('');
  // Standing there keeps it; riding away closes it, and the next street has its turn.
  await page.evaluate(() => { const g = (window as any).canalRecallGame; for (const l of g.landmarks) g._seenLandmarks.add(l.id); });
  expect((await pass(60)).seen).toEqual([place.seen.at(-1)]);
  await ride(-1500, 300);
  await expect.poll(() => page.evaluate(() => (window as any).canalRecallGame._lastPlaqueName)).not.toBe('Prinsengracht');
  const next = (await pass(20)).seen;
  expect(next).toContain(null);
  expect(next.at(-1)).toMatch(/^street:(?!Prinsengracht)/);
});

test('the landing page Free ride link (?ride=free) starts Free Ride without the setup card', async ({ page }) => {
  await page.route(/3dbag|cesium3dtiles/i, route => route.abort());
  await page.goto('/canal-drive/?ride=free');
  await expect.poll(async () => (await game(page)).state, { timeout: 90_000 }).toBe(4);
  expect((await game(page)).freeRide).toBe(true);
});

// User 2026-12-12: Free Ride starts where the rider is when location is already shared (no prompt), and otherwise
// rotates through a few places instead of opening on the same square (game/freeRideStart.ts).
test('free ride starts at the rider when location is already shared', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 52.36578, longitude: 4.88316 }); // Leidsegracht
  await page.route(/3dbag|cesium3dtiles/i, route => route.abort());
  await page.goto('/canal-drive/?ride=free');
  await expect.poll(async () => (await game(page)).state, { timeout: 90_000 }).toBe(4);
  expect(await page.evaluate(() => (window as any).canalRecallGame.routeFrom?.id)).toBe('here');
});

test('without location, consecutive free rides start at different places', async ({ page }) => {
  await page.route(/3dbag|cesium3dtiles/i, route => route.abort());
  await page.addInitScript(() => { try { localStorage.removeItem('canalRecall.freeRideStart.v1'); } catch { /* fresh profile */ } });
  await page.goto('/canal-drive/?ride=free');
  await expect.poll(async () => (await game(page)).state, { timeout: 90_000 }).toBe(4);
  const first = await page.evaluate(() => (window as any).canalRecallGame.routeFrom?.id);
  const second = await page.evaluate(async () => {
    const g = (window as any).canalRecallGame;
    const start = await g._freeRideStart(g._curatedRoutePois());
    return start?.id;
  });
  // A re-roll after an unreachable start also advances the rotation, so only the order is fixed.
  const rotation = ['central', 'westerkerk', 'rijksmuseum', 'rembrandt', 'maritime', 'mint'];
  expect(rotation).toContain(first);
  expect(second).toBe(rotation[(rotation.indexOf(first) + 1) % rotation.length]);
});

// User 2026-12-12: Cmd/Ctrl-K jumps to a building, business or area with autocomplete (game/placeJump.ts).
test('Cmd-K finds a place by part of its name and starts a Free Ride there', async ({ page }) => {
  await page.route(/3dbag|cesium3dtiles/i, route => route.abort());
  await page.goto('/canal-drive/?ride=free');
  await expect.poll(async () => (await game(page)).state, { timeout: 90_000 }).toBe(4);
  await page.keyboard.press('ControlOrMeta+k');
  const box = page.locator('.pj-input');
  await expect(box).toBeFocused();
  await box.fill('rijksmus');
  await expect(page.locator('.pj-item').first()).toContainText('Rijksmuseum');
  await page.screenshot({ path: `artifacts/place-jump/palette-${test.info().project.name}.png` });
  await box.press('Enter');
  await expect(page.locator('.pj-dialog')).not.toBeVisible();
  await expect.poll(() => page.evaluate(() => {
    const g = (window as any).canalRecallGame;
    return g.state === 4 && g.routeFrom?.id === 'jump' ? g.routeFrom.name : null;
  }), { timeout: 90_000 }).toBe('Rijksmuseum');
  expect((await game(page)).freeRide).toBe(true);
});
