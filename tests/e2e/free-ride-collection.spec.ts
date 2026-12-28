import { expect, type Page, test } from '@playwright/test';

// Free Ride's collection (G4, #274; src/canalRecall/game/freeRideCollection.ts):
// a neighbourhood's checklist on the plaque, the discovery token on the
// nearest unopened landmark (≤ 24 px, never over the corridor), opening every
// place stamps the neighbourhood in the passport. Since 2026-11-09 (user: "no
// gameplay element in free ride"; F1 #311, featureFlags.ts) all of it is
// opt-in with ?collection=1, and the default is the Free Ride of before:
// markers (fading with distance) and stories, no checklist, coin or stamps.

type Pt = { x: number; y: number };
/** Set G4_SHOTS=<dir> to save the strip's frames. */
const SHOTS = process.env.G4_SHOTS || '';

async function startFreeRide(page: Page, query = '') {
  await page.route(/3dbag|cesium3dtiles/i, route => route.abort());
  await page.goto(`/canal-drive/?ride=free${query}`);
  await expect.poll(() => page.evaluate(() => (window as any).canalRecallGame?.state), { timeout: 120_000 }).toBe(4);
}

/** Put the bike at a world point (on the nearest road), still, facing `angle`. */
async function placeRider(page: Page, at: Pt, angle?: number) {
  await page.evaluate(({ at, angle }) => {
    const g = (window as any).canalRecallGame;
    const road = g.track.getNearestRoad(at.x, at.y);
    const p = road ? { x: road.x, y: road.y } : at;
    g.player.x = p.x; g.player.y = p.y; g.player.speed = 0; g.player.vx = 0; g.player.vy = 0;
    g.player.angle = angle ?? road?.angle ?? 0;
    g.camera.resetForRide?.(g.player);
    g._freeRideRefresh = 0;
  }, { at, angle });
}

/** The smallest neighbourhood list (fastest to finish), with its places. */
async function pickList(page: Page) {
  return page.evaluate(() => {
    const g = (window as any).canalRecallGame;
    const lists = [...g._freeRideChecklists().values()] as Array<{ hood: string; places: Array<{ key: string; name: string; x: number; y: number }> }>;
    const marine = lists.find(l => /marineterrein/i.test(l.hood));
    const list = marine ?? lists.sort((a, b) => a.places.length - b.places.length || a.hood.localeCompare(b.hood))[0];
    return { hood: list.hood, places: list.places.map(p => ({ key: p.key, name: p.name, x: p.x, y: p.y })), lists: lists.length };
  });
}

const tokenState = (page: Page) => page.evaluate(() => {
  const g = (window as any).canalRecallGame;
  const c = g._freeRideCollection;
  const t = c?.tokenScreen;
  const corridor = c?.corridor;
  let clearance = Infinity;
  if (t && corridor) {
    for (let i = 1; i < corridor.path.length; i++) {
      const a = corridor.path[i - 1], b = corridor.path[i];
      const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
      const u = l2 ? Math.max(0, Math.min(1, ((t.x - a.x) * dx + (t.y - a.y) * dy) / l2)) : 0;
      clearance = Math.min(clearance, Math.hypot(t.x - (a.x + dx * u), t.y - (a.y + dy * u)) - corridor.halfWidth - t.size / 2);
    }
  }
  const rect = g.canvas.getBoundingClientRect();
  const scale = rect.width / g.viewport.width;
  return {
    token: c?.token ? { key: c.token.key, distanceM: c.token.distance / 3 } : null,
    screen: t ? { ...t, pageX: rect.left + t.x * scale, pageY: rect.top + t.y * scale, cssSize: t.size * scale } : null,
    clearance,
    hidden: c?.tokenHidden ?? null,
  };
});

test('collection (?collection=1 opt-in): checklist on the plaque, token ≤ 24 px off the corridor, all places opened stamps the neighbourhood', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(String(error)));
  await startFreeRide(page, '&collection=1');

  const list = await pickList(page);
  expect(list.lists).toBeGreaterThan(10);
  expect(list.places.length).toBeGreaterThanOrEqual(2);
  expect(list.places.length).toBeLessThanOrEqual(9);

  // Every landmark but the list's first counts as opened for now, so the token can only be on it.
  await page.evaluate((key) => {
    const g = (window as any).canalRecallGame;
    for (const l of g.landmarks) if (l.id !== key) g._freeRideCollection.opened.add(l.id);
  }, list.places[0].key);

  // Stand ~200 m from the first place: the token is on it, small and faint, off the corridor.
  const first = list.places[0];
  // 200 m short of it, heading 25° to one side: in view, off the corridor.
  await page.evaluate((p) => {
    const g = (window as any).canalRecallGame;
    const d = 200 * 3;
    g.player.x = p.x - d; g.player.y = p.y; g.player.angle = -25 * Math.PI / 180;
    g.player.speed = 0; g.player.vx = 0; g.player.vy = 0;
    g.camera.resetForRide?.(g.player);
    g._freeRideRefresh = 0;
  }, first);
  await page.waitForTimeout(600);
  await expect.poll(async () => (await tokenState(page)).token !== null, { timeout: 15_000 }).toBe(true);
  const far = await tokenState(page);
  console.log('G4 far token', JSON.stringify(far));
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/token-far.png` });
  expect(far.token!.distanceM).toBeGreaterThan(120);
  expect(far.screen ? 'drawn' : far.hidden).not.toBe('corridor');
  if (far.screen) {
    expect(far.screen.cssSize).toBeLessThanOrEqual(20); // 22 px up close
    expect(far.screen.alpha).toBeLessThan(1);
    expect(far.clearance).toBeGreaterThan(0);
  }

  // Face the token's place from 40 m: it is straight ahead, on the corridor, so it is not drawn.
  const target = far.token!;
  const tp = list.places.find(p => p.key === target.key) ?? await page.evaluate((key) => {
    const l = (window as any).canalRecallGame.landmarks.find((m: { id: string }) => m.id === key);
    return { key, name: l.name, x: l.x, y: l.y };
  }, target.key);
  // The spot is on a street: off the streets the game moves the rider aside, and the place is no longer straight ahead.
  await page.evaluate(({ tp }) => {
    const g = (window as any).canalRecallGame;
    let best: { x: number; y: number; off: number } | null = null;
    for (let turn = 0; turn < Math.PI * 2; turn += Math.PI / 18) {
      const road = g.track.getNearestRoad(tp.x - Math.cos(turn) * 40 * 3, tp.y - Math.sin(turn) * 40 * 3);
      if (!road) continue;
      const off = Math.abs(Math.hypot(tp.x - road.x, tp.y - road.y) - 40 * 3);
      if (!best || off < best.off) best = { x: road.x, y: road.y, off };
    }
    if (!best) throw new Error('no street near the place');
    g.player.x = best.x; g.player.y = best.y; g.player.angle = Math.atan2(tp.y - best.y, tp.x - best.x); g.player.speed = 0; g.player.vx = 0; g.player.vy = 0;
    g.camera.resetForRide?.(g.player);
    g._freeRideRefresh = 0;
  }, { tp });
  await page.waitForTimeout(800);
  const ahead = await tokenState(page);
  console.log('G4 ahead token', JSON.stringify(ahead));
  // Straight ahead: never drawn on the corridor.
  expect(ahead.screen).toBeNull();
  // A phone looks down on the bike and may be turned aside of the way ahead, so 40 m on can lie past its edge.
  if (test.info().project.name === 'iphone') expect(['corridor', 'offscreen']).toContain(ahead.hidden);
  else expect(ahead.hidden).toBe('corridor');

  // The rest of the list back to unopened: the token leads round it.
  await page.evaluate((keys) => {
    const g = (window as any).canalRecallGame;
    for (const key of keys) g._freeRideCollection.opened.delete(key);
  }, list.places.map(p => p.key));

  // One card at a time: from here on, sample every frame for a landmark card and a postcard up together.
  await page.evaluate(() => {
    const w = window as any;
    w.__g4TwoCards = 0;
    const tick = () => {
      const g = w.canalRecallGame;
      if (g._landmarkNotice && g._neighborhoodNotice && g._neighborhoodNoticeTimer > 0) w.__g4TwoCards++;
      // What the plaque counts while the stamp is fresh: seconds, which a slow machine has used up before the test looks.
      if (g._freeRideCollection.stampMoment) w.__g4StampTally ??= g._freeRideTally();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const compact = await page.evaluate(() => (window as any).canalRecallGame.viewport?.mode === 'compact');

  // Walk the token round the list: ~60 m beside each place, tap the token if drawn, else ride through it.
  await page.evaluate(() => { (window as any).canalRecallGame._freeRideOpened = new Set(); });
  let rode = 0;
  let tapped = 0;
  for (const place of list.places) {
    await placeRider(page, { x: place.x, y: place.y + 60 * 3 });
    await expect.poll(async () => (await tokenState(page)).token?.key ?? null, { timeout: 10_000 }).not.toBeNull();
    const state = await tokenState(page);
    if (state.token?.key === place.key && state.screen) {
      expect(state.screen.cssSize).toBeLessThanOrEqual(24);
      expect(state.clearance).toBeGreaterThan(0);
      if (SHOTS && tapped === 0) await page.screenshot({ path: `${SHOTS}/token-near.png` });
      await page.mouse.click(state.screen.pageX, state.screen.pageY);
      tapped++;
    } else {
      // Ride through it.
      await page.evaluate((p) => {
        const g = (window as any).canalRecallGame;
        g._clearLandmarkNotice?.();
        g.player.x = p.x; g.player.y = p.y; g.player.speed = 0;
      }, place);
      rode++;
    }
    await expect.poll(() => page.evaluate((key) => (window as any).canalRecallGame._freeRideCollection.opened.has(key), place.key), { timeout: 10_000 }).toBe(true);
    if (!(state.token?.key === place.key && state.screen)) {
      // Desktop: riding through opens the card. Phone: it collects the place, no card pops up.
      const notice = await page.evaluate(() => (window as any).canalRecallGame._landmarkNotice?.id ?? null);
      // The card a phone may show here is the one for the place ahead (drive-by), never one the collecting opened.
      const opened = await page.evaluate(() => { const g = (window as any).canalRecallGame; return !!g._landmarkNotice && g._landmarkNoticeSource === 'click'; });
      if (compact) expect(opened).toBe(false);
      else expect(notice).toBe(place.key);
    }
    await page.evaluate(() => (window as any).canalRecallGame._clearLandmarkNotice?.());
  }
  console.log('G4 list', list.hood, list.places.length, 'tapped', tapped, 'rode', rode);
  expect(tapped).toBeGreaterThan(0);
  // Stand on the last place, inside the neighbourhood, card closed: the stamped postcard comes up (phone too, #286).
  const last = list.places[list.places.length - 1];
  await page.evaluate((p) => {
    const g = (window as any).canalRecallGame;
    g.player.x = p.x; g.player.y = p.y + 3; g.player.speed = 0;
  }, last);
  await page.waitForTimeout(800);
  await page.evaluate(() => (window as any).canalRecallGame._clearLandmarkNotice?.());
  {
    await page.waitForTimeout(300);
    console.log('G4 stamp state', JSON.stringify(await page.evaluate(() => { const g = (window as any).canalRecallGame; return { hood: g.currentNeighborhood, pending: g._postcardPending, stamp: g._freeRideCollection.stampPostcard, notice: g._neighborhoodNotice?.name, timer: g._neighborhoodNoticeTimer, card: g._landmarkNotice?.name ?? null, compact: g.viewport?.mode }; })));
    await expect.poll(() => page.evaluate(() => !!(window as any).canalRecallGame._neighborhoodNotice?.stamped), { timeout: 10_000 }).toBe(true);
  }
  if (SHOTS) { await page.waitForTimeout(400); await page.screenshot({ path: `${SHOTS}/stamped.png` }); }

  const done = await page.evaluate((hood) => {
    const g = (window as any).canalRecallGame;
    return {
      passport: JSON.parse(localStorage.getItem('canalRecall.neighborhoodPassport.v1') || '{"stamped":[]}').stamped as string[],
      collection: JSON.parse(localStorage.getItem('canalRecall.freeRideCollection.v1') || '{}'),
      session: (window as any).__canalRecallSession,
      progress: g._freeRideChecklistProgress(hood),
      tally: (window as any).__g4StampTally,
      postcard: g._neighborhoodNotice,
    };
  }, list.hood);
  expect(done.progress.done).toBe(true);
  expect(done.passport).toContain(list.hood);
  expect(done.collection.stamps.map((s: { hood: string }) => s.hood)).toContain(list.hood);
  expect(done.session.stampsEarned).toBe(1);
  expect(done.session.placesOpened).toBeGreaterThanOrEqual(list.places.length);
  expect(done.tally).toBe('Stamped in your passport');
  // The postcard carries the stamp on every screen: on a phone it is the once-per-buurt reward (#286).
  expect(done.postcard?.stamped).toBe(true);
  // Never a landmark card and a postcard up together.
  expect(await page.evaluate(() => (window as any).__g4TwoCards)).toBe(0);

  // Back in the neighbourhood the plaque reads "all N places".
  await page.evaluate((hood) => {
    const g = (window as any).canalRecallGame;
    g._freeRideCollection.stampMoment = null;
    g.currentNeighborhood = hood;
  }, list.hood);
  expect(await page.evaluate(() => (window as any).canalRecallGame._freeRideTally())).toBe(`all ${list.places.length} places`);
  expect(errors).toEqual([]);
});

test('by default Free Ride has no gameplay: no token, the places-opened tally, no stamps, no quiz toggle (F1)', async ({ page }) => {
  test.setTimeout(180_000);
  const passportBefore = { stamped: ['Jordaan'], dates: { Jordaan: '2026-11-01' } };
  await page.addInitScript((passport) => {
    if (sessionStorage.getItem('f1-seeded')) return; sessionStorage.setItem('f1-seeded', '1');
    localStorage.setItem('canalRecall.neighborhoodPassport.v1', JSON.stringify(passport));
    // A rider who had switched "Quiz me on landmarks" on keeps the preference; Free Ride ignores it.
    const prefs = JSON.parse(localStorage.getItem('canalRecall.preferences.v1') || '{}');
    localStorage.setItem('canalRecall.preferences.v1', JSON.stringify({ ...prefs, landmarkQuiz: true }));
  }, passportBefore);
  await startFreeRide(page);
  const list = await pickList(page);
  // Stand at a list's place and open every place on it: nothing is stamped.
  await placeRider(page, list.places[0]);
  await page.waitForTimeout(800);
  const state = await page.evaluate((keys) => {
    const g = (window as any).canalRecallGame;
    for (const key of keys) g._noteFreeRideOpened(key);
    return {
      collection: g._freeRideCollection, tally: g._freeRideTally(), radar: g._freeRideRadarPlaces().length,
      caption: g._freeRideChecklistCaption(g.currentNeighborhood || ''),
      anchors: g._freeRidePlaceAnchors(g.player.x, g.player.y).length,
      questions: g._landmarkQuestionsOn(),
      passport: localStorage.getItem('canalRecall.neighborhoodPassport.v1'),
      prefs: JSON.parse(localStorage.getItem('canalRecall.preferences.v1') || '{}').landmarkQuiz,
    };
  }, list.places.map(p => p.key));
  expect(state.collection).toBeNull();
  expect(state.tally).toBe(list.places.length === 1 ? '1 place opened' : `${list.places.length} places opened`);
  expect(state.radar).toBe(0);
  expect(state.caption).toBe('');
  // The placeBuurt rule for the plaque stays (#284): the list's places still anchor the buurt.
  expect(state.anchors).toBeGreaterThan(0);
  expect(state.questions).toBe(false);
  expect(state.prefs).toBe(true);
  // Stamps earned before stay; none is added.
  expect(JSON.parse(state.passport!)).toEqual(passportBefore);
  // Route setup does not offer "Quiz me on landmarks".
  expect(await page.locator('#free-ride-landmark-quiz').count()).toBe(0);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/default-no-collection.png` });
});

test('?collection=0 still forces the collection off', async ({ page }) => {
  await startFreeRide(page, '&collection=0');
  const state = await page.evaluate(() => {
    const g = (window as any).canalRecallGame;
    return { collection: g._freeRideCollection, tally: g._freeRideTally(), radar: g._freeRideRadarPlaces().length };
  });
  expect(state.collection).toBeNull();
  expect(state.tally).toBe('Tap a marker or a building');
  expect(state.radar).toBe(0);
});

// F1 (#311), integrator's acceptance cases (desktop and iphone): a Free Ride start shows no checklist line, no
// postcard count, no coin and no quiz toggle; the album keeps a stamp earned earlier in Free Ride and says
// stamps are now earned on quiz rides.
test('F1: a Free Ride start has no checklist line, postcard count, coin or quiz toggle', async ({ page }) => {
  test.setTimeout(180_000);
  await page.addInitScript(() => {
    if (sessionStorage.getItem('f1-start')) return; sessionStorage.setItem('f1-start', '1');
    const prefs = JSON.parse(localStorage.getItem('canalRecall.preferences.v1') || '{}');
    localStorage.setItem('canalRecall.preferences.v1', JSON.stringify({ ...prefs, routePattern: 'free', landmarkQuiz: true }));
  });
  // Route setup with Free Ride chosen: no "Quiz me on landmarks".
  await page.goto('/canal-drive/');
  await expect(page.locator('#route-card')).toBeVisible({ timeout: 90_000 });
  await expect(page.locator('#free-ride-landmark-quiz')).toHaveCount(0);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/f1-setup-free-${test.info().project.name}.png` });

  await startFreeRide(page);
  const list = await pickList(page);
  // Ride into a buurt that has a list: its postcard comes up, with no count on it.
  await placeRider(page, list.places[0]);
  await page.evaluate((hood) => { (window as any).canalRecallGame.currentNeighborhood = hood; }, list.hood);
  await page.waitForTimeout(1500);
  const state = await page.evaluate((hood) => {
    const g = (window as any).canalRecallGame;
    return {
      tally: g._freeRideTally() as string,
      caption: g._freeRideChecklistCaption(hood) as string,
      collection: g._freeRideCollection,
      radar: g._freeRideRadarPlaces().length,
      notice: g._neighborhoodNotice ? { name: g._neighborhoodNotice.name, checklist: g._neighborhoodNotice.checklist ?? '' } : null,
    };
  }, list.hood);
  console.log('F1 start', JSON.stringify(state));
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/f1-free-ride-start-${test.info().project.name}.png` });
  expect(state.tally).not.toMatch(/\bof \d+ places\b|all \d+ places/);
  expect(state.caption).toBe('');
  expect(state.notice?.checklist ?? '').toBe('');
  expect(state.collection).toBeNull();
  expect(state.radar).toBe(0);
});

test('F1: the album keeps a stamp earned earlier in Free Ride, with the quiz-ride copy', async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => {
    if (sessionStorage.getItem('f1-album')) return; sessionStorage.setItem('f1-album', '1');
    localStorage.setItem('canalRecall.returningPlayer.v1', '1');
    localStorage.setItem('canalRecall.freeRideCollection.v1', JSON.stringify({ opened: ['x'], stamps: [{ hood: 'Marineterrein', at: '2026-11-08' }] }));
  });
  await page.goto('/canal-drive/');
  await expect(page.locator('#knowledge-button')).toBeVisible({ timeout: 60_000 });
  await page.locator('#knowledge-button').click();
  const album = page.getByTestId('stamp-album');
  await expect(album).toBeVisible();
  await expect(album).toContainText('earned on a quiz ride');
  await expect(album).toContainText('Stamps from Free Ride stay');
  await album.locator('.stamp-album-more').click().catch(() => {});
  const stamp = album.locator('.stamp', { has: page.locator('strong[title="Marineterrein"]') });
  await expect(stamp).toHaveAttribute('data-earned', 'true');
  expect(Number(await album.getAttribute('data-earned'))).toBeGreaterThanOrEqual(1);
  if (SHOTS) await album.screenshot({ path: `${SHOTS}/f1-album-${test.info().project.name}.png` });
});
