import { expect, test } from '@playwright/test';

// The delivery round behind ?delivery=1 (design rethink 2026-12-17; src/canalRecall/game/deliveryRuntime.ts):
// a ticket of four addresses, an order ridden with no questions, no route line and the door hidden beyond 40 m,
// the help steps in order, and a round card after the fourth door. Doors are reached by moving the rider.
test('a delivery round: ticket, an order with help, four doors and the round card', async ({ page }) => {
  test.setTimeout(600_000);
  await page.route(/3dbag|cesium3dtiles/i, route => route.abort());
  // Free Ride saved as the ride type must not turn an order into a ride with no door (2026-12-18).
  await page.goto('/canal-drive/?ride=free');
  await page.waitForFunction(() => (window as any).canalRecallGame?.state === 4, null, { timeout: 150_000 });
  await page.goto('/canal-drive/?delivery=1&deliverySeed=3');
  const card = page.locator('#arrival-card.delivery');
  await expect(card).toBeVisible({ timeout: 150_000 });
  const orders = card.locator('[data-arrival-action^="delivery:ride:"]');
  await expect(orders).toHaveCount(4);

  for (let leg = 0; leg < 4; leg++) {
    await card.locator('[data-arrival-action^="delivery:ride:"]').first().click();
    await page.waitForFunction(() => (window as any).canalRecallGame.state === 4, null, { timeout: 150_000 });
    await page.waitForFunction(() => (window as any).canalRecallGame._delivery?.shortestM > 0, null, { timeout: 30_000 });
    const riding = await page.evaluate(() => {
      const g = (window as any).canalRecallGame;
      return { line: g.routeOptions.line, doorHidden: g._deliveryHidesDoor(), budget: g._askBudgetPerMinute(), bag: g._deliveryDistanceText() };
    });
    expect(riding.line, 'no route line before Show me').toBe(false);
    expect(riding.budget, 'nothing is asked on a round').toBe(0);
    expect(riding.bag).toMatch(/HOT/);
    expect(await page.evaluate(() => (window as any).canalRecallGame.freeRide), 'an order is never a free ride').toBeFalsy();
    await expect(page.locator('.ride-goal .street-sign'), 'the address stays on screen, once').toHaveCount(1);
    await expect(page.locator('.ride-notes'), 'nothing is counted on an order').toHaveCount(0);
    if (riding.doorHidden === false) console.log(`leg ${leg}: the door was already within 40 m`);
    if (leg === 0) {
      const help = page.locator('.ride-goal-help');
      // An address given by its neighbourhood skips the first step.
      if (await help.getAttribute('data-delivery-help') === 'buurt') await help.click();
      await expect(help).toHaveAttribute('data-delivery-help', 'ask');
      await help.click();
      await expect(page.locator('.ride-goal-line')).toContainText('“');
      await expect(help).toHaveAttribute('data-delivery-help', 'show');
      await help.click();
      expect(await page.evaluate(() => (window as any).canalRecallGame.routeOptions.line), 'Show me draws the route').toBe(true);
    }
    await page.evaluate(() => {
      const g = (window as any).canalRecallGame;
      g.player.x = g.track.finishPoint.x; g.player.y = g.track.finishPoint.y; g.player.speed = 0;
    });
    await page.waitForFunction(() => (window as any).canalRecallGame.state === 5, null, { timeout: 60_000 });
    await expect(card).toBeVisible();
  }
  const results = await page.evaluate(() => (window as any).canalRecallGame._delivery.results.map((r: any) => ({ warmth: r.warmth, grade: r.grade })));
  expect(results).toHaveLength(4);
  expect(results[0], 'Show me delivers cold').toEqual({ warmth: 'cold', grade: 'exposure' });
  await expect(card.locator('[data-arrival-action="delivery:again"]')).toBeVisible();
  await card.locator('[data-arrival-action="delivery:end"]').click();
  await page.waitForFunction(() => !(window as any).canalRecallGame._delivery, null, { timeout: 10_000 });
});
