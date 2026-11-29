/**
 * Review frames, not a regression (lane kit-feedback-20261129: player notes on ordinary buildings). One page, many
 * poses: each view parks the rider `standM` metres from `centre` on bearing `standDeg`, looking back at it, snaps the
 * chase (or cockpit) camera behind the rider and shoots once the world has settled (helpers.ts settleForShot).
 *
 *   KF_VIEWS=<views.json> KF_OUT=<dir> [KF_QUERY='?x=0'] [KF_LOOK=storybook] [BUNDLES_DIR=<scratch bundles>] PW_PORT=4444 \
 *     bash /tmp/canal-pw.sh npx playwright test tests/e2e/kit-feedback-frames.spec.ts --project=desktop --workers=1
 * views.json: [{ id, centre: [lng, lat], standDeg, standM, view?: 'chase' | 'cockpit', camZoom? }]
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from '@playwright/test';
import { openRoute, settleForShot, standpoint, teleportRider } from './helpers';

type View = { id: string; centre: [number, number]; standDeg: number; standM: number; view?: 'chase' | 'cockpit'; camZoom?: number };
const views: View[] = process.env.KF_VIEWS ? JSON.parse(readFileSync(process.env.KF_VIEWS, 'utf8')) : [];
const OUT = process.env.KF_OUT || 'artifacts/kit-feedback/frames';

test('kit feedback: frames', async ({ page }, info) => {
  test.skip(!views.length || info.project.name !== 'desktop', 'set KF_VIEWS=<views.json>');
  test.setTimeout(180_000 + views.length * 120_000);
  mkdirSync(OUT, { recursive: true });
  // KF_LOOK: the building look the player had (report context buildingLook), saved as the Settings control saves it.
  if (process.env.KF_LOOK) await page.addInitScript(look => {
    try { localStorage.setItem('canalRecall.preferences.v1', JSON.stringify({ ...JSON.parse(localStorage.getItem('canalRecall.preferences.v1') || '{}'), buildingLook: look })); } catch { /* private window */ }
  }, process.env.KF_LOOK);
  await openRoute(page, { travelMode: 'car', query: process.env.KF_QUERY ?? '', abortHeavyTiles: true });
  await page.addStyleTag({ content: 'body > *:not(#vector-map) { visibility: hidden !important; }' });
  const log: unknown[] = [];
  for (const v of views) {
    await page.evaluate(view => { const g = (window as any).canalRecallGame; g.viewMode = view; g.camera.viewMode = view; g.camera.northUp = false; }, v.view ?? 'chase');
    const p = standpoint(v);
    await teleportRider(page, p);
    await page.waitForTimeout(1500);
    await teleportRider(page, p);
    await page.evaluate(z => { const g = (window as any).canalRecallGame; if (z) { g.camera.zoom = z; g._zoomTouchedByPlayer = true; } g.camera.resetForRide(g.player); }, v.camZoom ?? 0);
    const world = await settleForShot(page, v.id, 90_000);
    await page.screenshot({ path: join(OUT, `${v.id}.png`) });
    log.push({ ...v, at: p, world });
    console.log(`${v.id}: settled ${world.settled}, buildings ${world.buildings}`);
  }
  writeFileSync(join(OUT, 'views.json'), JSON.stringify(log, null, 1));
});
