/** The Shopfronts gallery's preview draws fronts with the game's own code: a chain and generic ones, no page error, not blank. */
import { expect, test } from '@playwright/test';
import { useBundlesDir } from './helpers';

test('gallery previews draw the front and its room', async ({ page }, info) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(String(e)));
  await useBundlesDir(page);
  await page.goto('/canal-drive/shopfronts.html');
  const picture = () => page.evaluate(() => (document.getElementById('mcanvas') as HTMLCanvasElement).toDataURL('image/jpeg', 0.5));
  for (const [tab, k] of [['chain', 'chain:ah'], ['template', 'template:brownBar'], ['template', 'template:florist']]) {
    await page.click(`[data-tab=${tab}]`);
    await page.click(`button[data-preview="${k}"]`);
    await expect(page.locator('#mcanvas')).toHaveAttribute('data-drawn', k, { timeout: 60_000 });
    const first = await picture();
    expect(first.length).toBeGreaterThan(8_000);
    await page.click('[data-width="14"]');
    await expect.poll(picture, { timeout: 60_000 }).not.toBe(first);
    await info.attach(k, { body: await page.screenshot(), contentType: 'image/png' });
    await page.click('[data-width="7"]');
    await page.keyboard.press('Escape');
  }
  expect(errors).toEqual([]);
});
