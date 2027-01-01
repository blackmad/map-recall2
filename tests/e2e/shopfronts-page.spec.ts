import { expect, test } from '@playwright/test';
import os from 'node:os';
import path from 'node:path';

const shots = process.env.SHOPFRONT_SHOTS ?? path.join(os.tmpdir(), 'shopfront-shots');

for (const [name, size] of [['desktop', { width: 1280, height: 900 }], ['phone', { width: 390, height: 844 }]] as const) {
  test(`shopfronts page loads at ${name} width`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/canal-drive/shopfronts.html');
    await page.waitForFunction(() => (window as unknown as { shopfrontsPage: { ready: boolean } }).shopfrontsPage.ready);
    await expect(page.locator('article').first()).toBeVisible();
    expect(await page.locator('article').count()).toBeGreaterThan(100);
    await page.locator('#q').fill('lidl');
    await expect(page.locator('article h2')).toContainText(['Lidl']);
    await expect(page.locator('article a', { hasText: 'See it in the game' }).first()).toHaveAttribute('href', /index\.html\?travel=car#race=/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.locator('#q').fill('');
    await page.locator('[data-tab=template]').click();
    await expect(page.locator('article h2').first()).toBeVisible();
    await page.waitForFunction(() => [...document.images].slice(0, 1).every(i => i.complete));
    await page.screenshot({ path: path.join(shots, `shopfronts-${name}.jpg`), type: 'jpeg', quality: 80 });
  });
}

test('whats-new Shopfronts button opens the gallery', async ({ page }) => {
  await page.goto('/canal-drive/whats-new.html');
  await page.locator('.seg button[data-kind=shopfronts]').click();
  await expect(page).toHaveURL(/shopfronts\.html$/);
});

type ShopfrontsPage = { ready: boolean; renderThumb(i: number): Promise<string | null> };
test('a card whose stored picture is missing is drawn on the page; renderThumb leaves the preview alone', async ({ page, hasTouch }) => {
  test.skip(!!hasTouch, 'a touch device keeps the stored pictures');
  test.setTimeout(120_000);
  await page.route(/\/3d\/|local-shopfronts-thumbs/, r => r.abort());
  await page.goto('/canal-drive/shopfronts.html');
  await page.waitForFunction(() => (window as unknown as { shopfrontsPage: ShopfrontsPage }).shopfrontsPage.ready);
  await page.waitForFunction(() => { const i = document.querySelector('article img') as HTMLImageElement; return i.complete && i.naturalWidth === 960 && i.src.startsWith('data:'); }, null, { timeout: 90_000 });
  const png = await page.evaluate(() => (window as unknown as { shopfrontsPage: ShopfrontsPage }).shopfrontsPage.renderThumb(0));
  expect(png).toMatch(/^data:image\/png;base64,/);
  const dims = await page.evaluate(async (u: string) => { const i = new Image(); i.src = u; await i.decode(); return [i.width, i.height]; }, png!);
  expect(dims).toEqual([960, 594]);
  await page.locator('button[data-preview]').first().click();
  await expect(page.locator('#mcanvas')).toHaveAttribute('data-drawn', /./, { timeout: 60_000 });
  expect(await page.evaluate(() => { const c = document.getElementById('mcanvas') as HTMLCanvasElement; return c.width !== 960 || c.height !== 594; })).toBe(true);
});
