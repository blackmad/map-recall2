import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';

// Buurt coverage map (coverage.html): click a buurt, explore its kits.
//   PW_PORT=4555 npx playwright test coverage-page --project=desktop --project=iphone
// COVERAGE_SHOTS=<dir> also writes light/dark screenshots of the three regression buurten per project.

const ready = (page: Page) => page.waitForFunction(() => (window as any).coveragePage?.ready === true, undefined, { timeout: 30_000 });
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const SHOTS = process.env.COVERAGE_SHOTS;

// Regression buurten: EQ01 Da Costabuurt-Noord (lots), MM06 Tuindorp Amstelstation (building types; FK05 Osdorp left with the A10-ring limit, 2026-12-08), NC03 Terrasdorp (nothing).

test('coverage map: buurt panels list faces, types, designs, or say there is nothing', async ({ page }, info) => {
  await page.goto('/canal-drive/coverage.html?buurt=EQ01');
  await ready(page);
  expect(await page.evaluate(() => (window as any).coveragePage.errors)).toEqual([]);
  const panel = page.locator('#panel');
  await expect(panel.locator('h2')).toHaveText('Da Costabuurt-Noord');
  // Installed block face with its photo/model thumbnails and a chunk link.
  const face = panel.locator('#face-bilder-081118-155417');
  await expect(face.locator('.badge.installed')).toHaveText('In the game');
  await expect(face.locator('a[href^="street-chunks.html?only=chunk-face-bilder-081118-155417"]')).toBeVisible();
  for (const img of await face.locator('img').all()) await img.scrollIntoViewIfNeeded(), await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(50);
  // Type libraries with measured swatches and kit keys.
  const types = panel.locator('#sec-types article');
  expect(await types.count()).toBeGreaterThanOrEqual(5);
  await expect(types.first().locator('.pal .sw').first()).toBeVisible();
  await expect(types.first().locator('.chips .chip').first()).toBeVisible();
  // Chunks already shown under their face are not repeated as models.
  await expect(panel.locator('#sec-models')).not.toContainText('chunk-face-bilder-081118-155417');
  // Placed models: per-house recipes link to their street-survey entry; any shipped photo decodes.
  await expect(panel.locator('#sec-models a[href="street-surveys.html#ordinary-0363100012081118"]')).toHaveCount(1);
  await expect(panel.locator('#sec-models .ph')).toHaveCount(0);
  await expect(panel.locator('#sec-models .cell').first()).toHaveCSS('background-image', /coverage-v1\/models\/.+\.webp/);
  const modelImgs = panel.locator('#sec-models img');
  for (const img of await modelImgs.all()) await img.scrollIntoViewIfNeeded(), await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(50);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  if (SHOTS) await shots(page, info.project.name, 'da-costabuurt-noord');

  // Building-type designs with counts and a 3D preview.
  await page.evaluate(() => (window as any).coveragePage.select('MM06'));
  await expect(panel.locator('h2')).toHaveText('Tuindorp Amstelstation');
  const rows = panel.locator('#sec-designs article.row');
  expect(await rows.count()).toBeGreaterThanOrEqual(3);
  await expect(rows.first().locator('a[href^="model-compare.html?"]')).toBeVisible();
  await rows.first().locator('button.prev').click();
  await expect(rows.first().locator('iframe')).toHaveAttribute('src', /building-types%2F.+\.glb/);
  await rows.first().locator('button.prev').click();
  if (SHOTS) await shots(page, info.project.name, 'tuindorp-amstelstation');

  // A buurt with nothing says so and names the next generator candidate; search by name reaches it.
  await page.locator('#search').fill('Westlandgrachtbuurt (KA01)');
  await page.locator('#search').dispatchEvent('change');
  await expect(panel.locator('h2')).toHaveText('Westlandgrachtbuurt');
  await expect(panel.locator('.empty')).toContainText('Nothing yet');
  await expect(panel.locator('.empty .cand')).toContainText(/Next suggested repeat group: \d+–\d+ m wide × \d+–\d+ m high, built \d{4}–\d{4}: \d+ buildings/);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  if (SHOTS) await shots(page, info.project.name, 'westlandgracht');

  // Clicking (or tapping, on the phone) the map selects the buurt under the pointer: the city centre, not the Westlandgracht
  const map = page.locator('#map');
  await map.scrollIntoViewIfNeeded();
  const box = (await map.boundingBox())!;
  const at = { x: box.width / 2, y: box.height / 2 };
  if (info.project.name === 'iphone') await map.tap({ position: at }); else await map.click({ position: at });
  await expect.poll(() => page.evaluate(() => (window as any).coveragePage.selected)).not.toBe('KA01');
});

// User 2026-10-16: "are there any buurts that have their own look/style? could we highlight those and see some examples
// in coverage.html?buurt=KD02?" Own look = drawn from kit made for that district (house types, measured faces,
// Nieuw-West building types). EP02 Bellamybuurt-Zuid (house types), MM06 Tuindorp Amstelstation (designs), KD02 (none).
test('own look: map scheme, list, filter, and examples with kit render, photo, 3D view and ride', async ({ page }, info) => {
  await page.goto('/canal-drive/coverage.html?buurt=EP02&colour=look');
  await ready(page);
  expect(await page.evaluate(() => (window as any).coveragePage.errors)).toEqual([]);
  const panel = page.locator('#panel');
  await expect(panel.locator('h2')).toHaveText('Bellamybuurt-Zuid');
  const look = panel.locator('#sec-look');
  await expect(look.locator('.badge.own.drawn')).toHaveText('Own style');
  await expect(look).toContainText(/\d+ of [\d,]+ buildings \([\d.]+%\) are drawn from Bellamybuurt house types/);
  const cards = look.locator('.look-card');
  expect(await cards.count()).toBeGreaterThanOrEqual(3);
  const first = cards.first();
  expect(await first.locator('img.look').count()).toBe(2);
  for (const img of await first.locator('img.look').all()) await img.scrollIntoViewIfNeeded(), await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(100);
  await expect(first.locator('figcaption').nth(1)).toContainText('CC BY 4.0');
  await expect(first.locator('a[href^="street-chunks.html?only=chunk-face-"]')).toBeVisible();
  await expect(first.locator('a', { hasText: 'Ride past it' })).toHaveAttribute('href', /^\.\/index\.html\?travel=car#race=(-?\d+\.\d{6},){5}-?\d+\.\d{6}$/);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  if (SHOTS) await shots(page, info.project.name, 'own-look-bellamybuurt-zuid');

  // The list names every drawn buurt, long names included, and a row opens that buurt.
  const list = page.locator('#own-list');
  const drawn = await page.evaluate(() => (window as any).coveragePage.ownList() as string[]);
  expect(drawn.length).toBeGreaterThanOrEqual(20);
  expect(drawn).toContain('MM06');
  await expect(list.locator('.own-rows').first().locator('button.own-row')).toHaveCount(drawn.length);
  await list.locator('button.own-row[data-code="MM06"]').click();
  await expect(panel.locator('h2')).toHaveText('Tuindorp Amstelstation');
  const design = panel.locator('#sec-look .look-card').first();
  await expect(design.locator('h4')).toHaveText(/^oo-ta-/);
  await expect(design.locator('a[href^="model-compare.html?"]')).toBeVisible();
  await expect(design.locator('a', { hasText: 'Ride past it' })).toBeVisible();
  for (const img of await design.locator('img.look').all()) await img.scrollIntoViewIfNeeded(), await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(100);
  if (SHOTS) await shots(page, info.project.name, 'own-look-tuindorp-amstelstation');

  // The filter keeps only own-look buurten coloured and is kept in the URL.
  await page.locator('#own-only').check();
  await expect(page).toHaveURL(/[?&]own=1/);

  // AB02 has no own look and says where to find buurten that do.
  await page.evaluate(() => (window as any).coveragePage.select('AB02'));
  await expect(panel.locator('h2')).toHaveText('Driehoekbuurt');
  await expect(panel.locator('#sec-look .badge.own.none')).toHaveText('No own style');
  await expect(panel.locator('#sec-look a[href="#own-list"]')).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  if (SHOTS) await shots(page, info.project.name, 'own-look-ab02');
});

test('own look: a missing thumbnail becomes a placeholder, not a gap', async ({ page }) => {
  // EP02's first card is a Bellamy house type (kit render + photo); the photos fail.
  await page.route('**/coverage-v1/look/*-photo.jpg', route => route.abort());
  await page.goto('/canal-drive/coverage.html?buurt=EP02');
  await ready(page);
  const card = page.locator('#sec-look .look-card').first();
  await card.scrollIntoViewIfNeeded();
  await expect(card.locator('.ph.look')).toHaveText('Image unavailable');
  await expect(card.locator('img.look')).toHaveCount(1);
});

test('scoreboard, gametime summary, and interactive BAG footprints mode', async ({ page }) => {
  await page.goto('/canal-drive/coverage.html?buurt=EQ01');
  await ready(page);
  expect(await page.evaluate(() => (window as any).coveragePage.errors)).toEqual([]);

  // Today's count, inside the ring and for the whole city.
  await expect(page.locator('#now h2')).toHaveText(['Inside the A10', 'Whole city']);
  await expect(page.locator('#now .now-main').first()).toHaveText(/^\d+(\.\d)?% covered: [\d,]+ of [\d,]+$/);

  // Scoreboard shows headline coverage numbers, denominator toggle, and collapsible gametime explainer.
  const sb = page.locator('#scoreboard');
  await expect(sb).toBeVisible();
  await expect(sb.locator('.sb-kpi.primary b')).toContainText('%');
  await sb.getByRole('button', { name: 'All buildings (BAG register)' }).click();
  await expect(sb.locator('.sb-kpi.primary span')).toHaveText(/^A model or recorded details \([\d,]+ \/ 1\d\d,\d{3}\)$/);
  await sb.getByRole('button', { name: 'Main buildings' }).click();
  await sb.locator('details.how-drawn summary').click();
  await expect(sb.locator('.how-row')).toHaveCount(9);

  // Clicking "Inspect outlines" zooms into EQ01 and streams live z14 BAG outline tiles.
  await page.locator('#panel button.inspect-fp').click();
  await expect(page).toHaveURL(/[?&]footprints=1/);
  await expect(page.locator('#fp-status')).toContainText(/Building outlines \(BAG register\) · [\d,]+ buildings in view/, { timeout: 15_000 });
  expect(await page.evaluate(() => (window as any).coveragePage.errors)).toEqual([]);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

async function shots(page: Page, project: string, slug: string) {
  mkdirSync(SHOTS!, { recursive: true });
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.evaluate(() => { window.scrollTo(0, 0); document.getElementById('panel')!.scrollTop = 0; });
    await page.waitForTimeout(150);
    await page.screenshot({ path: `${SHOTS}/${slug}-${project}-${scheme}.png` });
    // On the phone the panel sits under the map: a second viewport shot from the panel's top, then one further down.
    if (project === 'iphone') {
      await page.evaluate(() => document.getElementById('panel')!.scrollIntoView({ block: 'start' }));
      await page.screenshot({ path: `${SHOTS}/${slug}-${project}-${scheme}-panel.png` });
      await page.evaluate(() => window.scrollBy(0, window.innerHeight * 0.9));
      await page.screenshot({ path: `${SHOTS}/${slug}-${project}-${scheme}-panel2.png` });
    }
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  }
  await page.emulateMedia({ colorScheme: 'light' });
}

