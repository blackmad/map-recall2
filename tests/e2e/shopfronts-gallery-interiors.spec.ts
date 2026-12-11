/**
 * Lane shop-interiors-20261211: the Shopfronts gallery's 3D preview builds its interior from the game's typed recipes
 * (shopProps/archetypes via CanalRecallThreeBuildings.shop*). Opens previews (a chain and generic templates) and
 * fails on any page error; screenshots go to SHOP_GALLERY_OUT.
 */
import { expect, test } from '@playwright/test';
import { useBundlesDir } from './helpers';

const OUT = process.env.SHOP_GALLERY_OUT ?? 'test-results/shopfronts-gallery';

test('gallery 3D previews render from the shared interior recipes', async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await useBundlesDir(page);
  await page.setViewportSize({ width: 1400, height: 900 });
  for (const tab of ['', '#generic']) {
    await page.goto(`/canal-drive/shopfronts.html${tab}`);
    await page.waitForSelector('button[data-preview]', { timeout: 60_000 });
    const keys = await page.$$eval('button[data-preview]', bs => bs.map(b => (b as HTMLElement).dataset.preview!));
    for (const k of keys.filter((_, i) => i % Math.max(1, Math.floor(keys.length / 4)) === 0).slice(0, 4)) {
      await page.click(`button[data-preview="${k}"]`);
      await page.waitForTimeout(2500);
      await page.screenshot({ path: `${OUT}/${k.replace(/[^\w-]+/g, '_')}.png` });
      expect(await page.evaluate(() => typeof (window as any).CanalRecallThreeBuildings?.shopInteriorToThree)).toBe('function');
      await page.keyboard.press('Escape');
    }
  }
  expect(errors.filter(e => !/favicon|Failed to load resource/.test(e))).toEqual([]);
});
