import { expect, test } from '@playwright/test';
import { openRoute } from './helpers';

// The pause card (overlay/PauseCard.tsx, 2026-12-22; #319 before it, "ugly and uncentered"): centred, one copper action,
// nothing past its edge, the buttons work, and no "0 of 0 named" in Free Ride or before the first question.
for (const language of ['en', 'nl']) {
  for (const ride of ['quiz', 'free'] as const) {
    test(`pause card (${language}, ${ride})`, async ({ page }, testInfo) => {
      test.setTimeout(240_000);
      await page.addInitScript(lang => { try { localStorage.setItem('canalRecall.language.v1', lang); } catch { /* */ } }, language);
      if (ride === 'free') {
        await page.goto('/canal-drive/?ride=free');
        await expect.poll(() => page.evaluate(() => (window as any).canalRecallGame?.state), { timeout: 120_000 }).toBe(4);
      } else await openRoute(page, { travelMode: 'car', viewMode: 'chase', enterRacing: false });
      // The ride itself: the loader puts the state back to riding when it finishes.
      await expect.poll(() => page.evaluate(() => { const g = (window as any).canalRecallGame; return g.state === 4 && !g._intro; }), { timeout: 120_000 }).toBe(true);
      await page.evaluate(() => { const g = (window as any).canalRecallGame; g._shareUrl ||= 'https://example.invalid/r'; g.state = 6; });
      const card = page.locator('#pause-card');
      await expect(card).toBeVisible();
      const box = (await card.boundingBox())!, view = page.viewportSize()!;
      expect(Math.abs(box.x + box.width / 2 - view.width / 2), 'centred across').toBeLessThanOrEqual(1);
      expect(Math.abs(box.y + box.height / 2 - view.height / 2), 'centred down').toBeLessThanOrEqual(1);
      expect(await card.evaluate(el => el.scrollWidth <= el.clientWidth), 'nothing past the edge').toBe(true);
      await expect(card.locator('.ui-button.primary')).toHaveCount(1);
      await expect(card.locator('[data-pause-action]')).toHaveCount(3);
      for (const button of await card.locator('.ui-button').all()) expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      if (testInfo.project.name === 'iphone') await expect(card.locator('kbd')).toHaveCount(0);
      const stats = await card.locator('.ui-numbers').innerText();
      expect(stats).toMatch(/km/);
      expect(stats).not.toMatch(/0 (of|van) 0/);
      await card.locator('[data-pause-action="resume"]').click();
      await expect(card).toHaveCount(0);
      expect(await page.evaluate(() => (window as any).canalRecallGame.state)).toBe(4);
    });
  }
}
