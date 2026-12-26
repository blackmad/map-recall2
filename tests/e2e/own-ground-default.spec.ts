import { test, expect } from '@playwright/test';
import { openRoute } from './helpers';

// The own ground is the ground (default since 2026-10-14, user). Its switches, `?ownGround=0` and
// `window.__canalRecallOwnGround = false`, uncovered the MapLibre map underneath, and that map was deleted on
// 2026-11-27 (b3a1ca88a7): an old link that carries either must still ride on a ground, not on nothing.
const cases: Array<{ name: string; query: string; global?: boolean }> = [
  { name: '(default)', query: '' },
  { name: '?ownGround=0 with the window global off', query: '?ownGround=0', global: true },
];
for (const { name, query, global } of cases) {
  test(`the own ground is drawn for "${name}"`, async ({ page }) => {
    test.setTimeout(180_000);
    if (global) await page.addInitScript(() => { (window as any).__canalRecallOwnGround = false; });
    await openRoute(page, { query, travelMode: 'car', viewMode: 'chase' });
    await expect.poll(() => page.evaluate(() => {
      const status = (window as any).canalRecallGame.vectorMap.ownGroundStatus();
      return { enabled: status.enabled, ready: status.ready, visible: status.visible, drawn: status.triangles > 0 };
    }), { timeout: 120_000 }).toEqual({ enabled: true, ready: true, visible: true, drawn: true });
  });
}
