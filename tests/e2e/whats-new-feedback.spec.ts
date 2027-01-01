import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';

// A feedback button on every What's New entry, photo and model card (David, 2026-12-25). No Firebase: cloud.js is a stub.
async function openPage(page: Page) {
  await page.route('**/js/feedback/cloud.js', route => route.fulfill({ contentType: 'text/javascript', body: `
    export function userLabel() { return 'Reviewer'; }
    export async function signIn() {}
    export async function list() { return []; }
    export async function save(id, payload) { (window.saved ??= []).push(payload); }` }));
  const picture = await sharp({ create: { width: 640, height: 400, channels: 3, background: '#b4552d' } }).jpeg().toBuffer();
  await page.route('https://raw.githubusercontent.com/**', route => route.fulfill({ contentType: 'image/jpeg', headers: { 'access-control-allow-origin': '*' }, body: picture }));
  await page.goto('/canal-drive/whats-new.html');
  await page.waitForFunction(() => (window as any).whatsNew?.ready === true, undefined, { timeout: 30_000 });
}
async function send(page: Page, text: string) {
  await page.locator('#cf-text').fill(text);
  await page.locator('.cf-save').click();
  await expect(page.locator('.cf-dialog')).not.toBeVisible();
  await page.waitForFunction(t => (window as any).saved?.some((n: any) => n.text === t), text);
  return page.evaluate(t => (window as any).saved.find((n: any) => n.text === t), text);
}

test('every entry, photo and model card has one feedback button', async ({ page }) => {
  await openPage(page);
  const entries = page.locator('#changes .changes > li');
  await expect(page.locator('#changes .entry-fb')).toHaveCount(await entries.count());
  await expect(page.locator('#changes .shots .fb')).toHaveCount(await page.locator('#changes .shots > li').count());
  await expect(page.locator('#feed article .fb')).toHaveCount(await page.locator('#feed article').count());
  await expect(page.locator('.cf-note')).toHaveCount(0);
  const small = await page.locator('.fb').evaluateAll(bs => bs.filter(b => b.getBoundingClientRect().height < 44).length);
  expect(small).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test('notes say which entry, photo or model they are about', async ({ page }) => {
  await openPage(page);
  const entry = page.locator('#changes .changes > li', { has: page.locator('.shots') }).first();
  const title = await entry.locator('b').textContent();

  await entry.locator('.entry-fb').click();
  await expect(page.locator('.cf-target')).toContainText(title!);
  const whole = await send(page, 'about the entry');
  expect(whole.target.id).toMatch(/^whats-new:/);
  expect(whole.screenshot).toBe('');

  const photo = entry.locator('.shots > li').first();
  await photo.scrollIntoViewIfNeeded();
  await expect.poll(() => photo.locator('img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  await photo.locator('.fb').click();
  await page.locator('.cf-preview').click({ position: { x: 40, y: 40 } });
  const one = await send(page, 'about the photo');
  expect(one.target.id).toMatch(/^whats-new-photo:whats-new\//);
  expect(one.target.anchor.x).toBeGreaterThan(0);
  expect(one.screenshot).toMatch(/^data:image\/jpeg;base64,/);
  expect(one.context.whatsNew.title).toBe(title);

  // Opened large: the button is about the photo shown, and closing the form leaves the photo open.
  await photo.locator('a').click();
  await page.getByRole('button', { name: 'Next image' }).click();
  await page.getByRole('button', { name: 'Feedback on this photo' }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.cf-dialog')).not.toBeVisible();
  await expect(page.locator('.wn-lb')).toBeVisible();
  await page.getByRole('button', { name: 'Feedback on this photo' }).click();
  const second = await send(page, 'about the second photo');
  expect(second.target.id).toMatch(/^whats-new-photo:/);
  expect(second.target.id).not.toBe(one.target.id);
  await page.getByRole('button', { name: 'Close', exact: true }).click();

  const card = page.locator('#feed article').first();
  await card.locator('.fb').click();
  const model = await send(page, 'about the model');
  expect(model.target.id).toMatch(/^whats-new-model:/);
  expect(model.subject.kind).toBe('model');
});
