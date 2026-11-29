import { test, expect, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { openRoute } from './helpers';

// Opt-in frames of the in-ride Settings panel and the desktop HUD key strip, for before/after review of
// Settings and HUD changes (first used for the photo-look-only removal, 2026-11-29, #405).
//   LOOK_FRAMES_OUT=artifacts/look-settings/after PW_PORT=4756 npx playwright test look-settings-frames
const OUT = process.env.LOOK_FRAMES_OUT;

async function openSettings(page: Page): Promise<void> {
  const utility = page.locator('#utility-buttons');
  await expect(async () => {
    if (await utility.evaluate(el => el.classList.contains('tucked'))) {
      if (page.viewportSize()!.width < 768) await page.touchscreen.tap(195, 260); else await page.mouse.click(400, 300);
    }
    await page.locator('#open-settings').click({ timeout: 1500 });
  }).toPass({ timeout: 15_000 });
  await expect(page.locator('#settings-panel')).toBeVisible();
}

test('frames: settings panel and HUD key strip', async ({ page }, info) => {
  test.skip(!OUT, 'set LOOK_FRAMES_OUT to take frames');
  test.setTimeout(240_000);
  const dir = `${OUT}/${info.project.name}`;
  mkdirSync(dir, { recursive: true });
  await openRoute(page, { travelMode: 'car', viewMode: 'chase', abortHeavyTiles: true, enterRacing: true });
  // The key strip shows only while the player settles in (desktop only).
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${dir}/hud.png` });
  await openSettings(page);
  const panel = page.locator('#settings-panel');
  await panel.screenshot({ path: `${dir}/settings-top.png` });
  // The rows below the zoom slider (where the building look sat), scrolled into view.
  const zoom = panel.locator('input[type=range]').last();
  await zoom.evaluate(el => el.scrollIntoView({ block: 'start' }));
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${dir}/settings-rows.png` });
});
