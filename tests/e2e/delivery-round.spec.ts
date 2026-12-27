import { expect, test } from '@playwright/test';

// The delivery shift behind ?delivery=1 (gameplay pass 3, 2026-12-22; src/canalRecall/game/deliveryRuntime.ts):
// straight into the street with a bag, one ticket with a local's directions, help in steps, and four doors ridden
// without a card or a reload between them. Doors are reached by moving the rider.
test('a delivery shift: into the street, directions, help in steps, four doors and one card', async ({ page }) => {
  test.setTimeout(600_000);
  await page.route(/3dbag|cesium3dtiles/i, route => route.abort());
  await page.goto('/canal-drive/?delivery=1&deliverySeed=3');
  const game = (read: string) => page.evaluate(expression => new Function('g', `return ${expression}`)((window as any).canalRecallGame), read);
  await page.waitForFunction(() => (window as any).canalRecallGame?._delivery?.phase === 'riding', null, { timeout: 200_000 });
  await expect(page.locator('#arrival-card'), 'no dispatch card').toHaveCount(0);

  const ticket = page.locator('.ride-goal[data-ride-goal="delivery"]');
  const line = page.locator('.ride-goal-line');
  const help = page.locator('[data-delivery-help]');
  await expect(ticket).toHaveCount(1);
  const directions = await line.textContent();
  expect(directions!.length).toBeGreaterThan(10);
  // Three named turns and the street to look along; long Dutch names are not cut.
  expect(directions!.length).toBeLessThanOrEqual(200);
  expect(await game('[g.routeOptions.line, g.routeOptions.arrow, g._deliveryHidesDoor(), g._askBudgetPerMinute()]'), 'no route, no needle, no door, no questions')
    .toEqual([false, false, true, 0]);
  expect(await game(`(() => { const [a, b] = g.routePath, d = Math.atan2(b.y - a.y, b.x - a.x) - g.player.angle; return Math.cos(d); })()`),
    'the bike faces the way the ticket sends it').toBeGreaterThan(0.7);
  await game(`g._openQuizPrompt({ kind: 'crossing-water', name: 'Amstel', subject: 'canal', question: 'Which waterway?', context: '' })`);
  expect(await game('[g.quizPromptKind, g._quizFreezesRide()]'), 'a bridge asks nothing and never stops the bike').not.toEqual(['crossing-water', true]);

  await help.click();
  await expect(line, 'the answer takes the directions\' place').not.toHaveText(directions!);
  expect(await game('g._deliveryArea()')).toBeNull();
  await help.click();
  expect(await game('!!g._deliveryArea() && !g.routeOptions.arrow'), 'the area is lit before the needle').toBe(true);
  await help.click();
  await page.waitForFunction(() => (window as any).canalRecallGame.routeOptions.arrow === true, null, { timeout: 30_000 });
  await expect(help, 'help never runs out').toBeVisible();

  const track = await page.evaluateHandle(() => (window as any).canalRecallGame.track);
  for (let door = 1; door <= 4; door++) {
    const before = await game('g._delivery.current.id');
    await page.evaluate(() => {
      const g = (window as any).canalRecallGame;
      Object.assign(g.player, g.track.finishPoint, { speed: 0 });
    });
    await page.waitForFunction(() => (window as any).canalRecallGame._delivery.phase === 'door', null, { timeout: 60_000 });
    expect(await game('[g.state, g._delivery.results.length]'), 'the ride goes on at the door').toEqual([4, door]);
    await expect(line).toContainText('“');
    expect(await game('g.vectorMap.extras.delivery.debug.stage'), 'someone takes the bag').toBe('took');
    if (door === 1) expect((await line.textContent())!.length, 'a line about the street, not only a thank-you').toBeGreaterThan(40);
    // The rider moves on when they have read it; the last bag ends the shift.
    await expect(help).toHaveText(door === 4 ? /Finish the shift/ : /Next bag/);
    await help.click();
    if (door === 4) break;
    await page.waitForFunction(id => { const d = (window as any).canalRecallGame._delivery; return d.phase === 'riding' && d.current.id !== id; }, before, { timeout: 60_000 });
    expect(await page.evaluate(first => first === (window as any).canalRecallGame.track, track), 'nothing reloads between doors').toBe(true);
    expect(await game('g.routeOptions.arrow || !!g._deliveryArea()'), 'each bag starts without help').toBe(false);
  }

  const card = page.locator('#arrival-card.delivery');
  await expect(card).toBeVisible({ timeout: 60_000 });
  await expect(ticket).toHaveCount(0);
  expect(await game('g._delivery.results.map(r => r.grade)'), 'the needle earns no sign, the other three do').toEqual(['exposure', 'hard', 'hard', 'hard']);
  await expect(card.locator('.arrival-sign-strip .street-sign')).toHaveCount(3);
  await card.locator('[data-arrival-action="delivery:end"]').click();
  await page.waitForFunction(() => !(window as any).canalRecallGame._delivery, null, { timeout: 10_000 });
});
