import { expect, test, type Page } from '@playwright/test';

// Teach first and start at once (src/canalRecall/game/teachFirst.ts): `?teach=1&ride=go` rides without route
// setup to a named place, shows the sign of every street never met, asks nothing on the first ride, and arrives
// on a card with the streets met and no grade. The rider is moved along the planned route: a cloud browser
// is too slow to ride it.
const SHOTS = process.env.TEACH_SHOTS || '';
const shot = async (page: Page, name: string) => {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${test.info().project.name}-${name}.png` });
};
const racing = (page: Page) => page.waitForFunction(() => {
  const g = (window as any).canalRecallGame;
  return g?.state === 4 && !g._intro;
}, null, { timeout: 240_000 });

/** Walk the route in 6 m steps with the quiz loop ticking, and note what the ride did. */
const walk = (page: Page) => page.evaluate(() => {
  const g = (window as any).canalRecallGame;
  const asked: string[] = [], hiddenNew: string[] = [], taught: string[] = [];
  const path = g.routePath, step = 18;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y);
    for (let d = 0; d < len; d += step) {
      const from = { x: g.player.x, y: g.player.y };
      g.player.x = a.x + (b.x - a.x) * (d / len); g.player.y = a.y + (b.y - a.y) * (d / len);
      g.player.angle = Math.atan2(b.y - a.y, b.x - a.x); g.player.speed = 60; g.raceTime += 0.3;
      const name = g._routeQuestionRoadName(g.player.angle);
      const unmet = !!name && g._teachesFirstMeeting(name);
      for (let k = 0; k < 4; k++) g._updateCanalQuiz(0.1);
      g._updateBridgeQuiz(from);
      if (g.quizPromptName) { asked.push(g.quizPromptName); return { asked, hiddenNew, taught }; }
      if (unmet && !g._teachesFirstMeeting(name) && !g.revealedNames.has(name)) hiddenNew.push(name);
    }
  }
  taught.push(...(g._teachRide?.metNames ?? []));
  return { asked, hiddenNew, taught };
});

test('the first ride starts at once, shows every sign and asks nothing', async ({ page }) => {
  test.setTimeout(600_000);
  await page.route(/3dbag|cesium3dtiles/i, route => route.abort());
  await page.goto(`/canal-drive/?teach=1&ride=go${SHOTS ? '&tier=high&governor=0&detailNotch=0' : ''}`);
  await racing(page);
  await expect(page.locator('#route-setup')).toBeHidden();
  const start = await page.evaluate(() => {
    const g = (window as any).canalRecallGame;
    return { mode: g.travelMode, to: g._destinationLabel(), first: g._teachRide?.firstRide, line: g.quizFeedback, url: location.search };
  });
  expect(start.mode).toBe('car');
  expect(start.first).toBe(true);
  expect(start.to.length).toBeGreaterThan(2);
  expect(start.to).not.toContain('mystery');
  expect(start.url, 'a reload is not a second quick start').not.toContain('ride=go');
  console.log('start', JSON.stringify(start));
  await shot(page, 'start');

  const ride = await walk(page);
  console.log('ride', JSON.stringify(ride));
  expect(ride.asked, 'the first ride asks nothing').toEqual([]);
  expect(ride.hiddenNew).toEqual([]);
  expect(ride.taught.length).toBeGreaterThan(1);

  await page.evaluate(() => {
    const g = (window as any).canalRecallGame;
    g.player.x = g.track.finishPoint.x; g.player.y = g.track.finishPoint.y; g.player.speed = 0;
  });
  const card = page.locator('#arrival-card');
  await expect(card).toBeVisible({ timeout: 60_000 });
  await expect(card.locator('#arrival-met .enamel-sign').first()).toBeVisible();
  await card.locator('.arrival-details-toggle').click();
  await expect(card).not.toContainText('%');
  await shot(page, 'arrival');

  // The next ride is not a first ride: what it shows as new is still only what was never met.
  const met = ride.taught[0];
  await card.locator('[data-arrival-action="again"]').click();
  await racing(page);
  const next = await page.evaluate(name => {
    const g = (window as any).canalRecallGame;
    return { first: g._teachRide?.firstRide, met: g._hasMetName(name), line: g.quizFeedback };
  }, met);
  console.log('next', JSON.stringify(next));
  expect(next.first).toBe(false);
  expect(next.met).toBe(true);
});

test('settings are one key away once riding', async ({ page }) => {
  test.setTimeout(400_000);
  await page.route(/3dbag|cesium3dtiles/i, route => route.abort());
  await page.goto('/canal-drive/?teach=1&ride=go');
  await racing(page);
  await page.keyboard.press('g');
  await expect(page.locator('#settings-panel')).toBeVisible();
  await shot(page, 'settings');
  await page.locator('#settings-panel button', { hasText: 'Route setup' }).click();
  await expect(page.locator('#route-setup')).toBeVisible();
});
