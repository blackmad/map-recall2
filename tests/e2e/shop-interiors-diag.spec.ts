/**
 * Lane shop-interiors-20261211 diagnostic: with the lane's flags on, what the page stamps on the ride-note pands
 * (decorateShopfront -> shopTemplate) and which worker URL (with forwarded flags) the page loaded.
 *   PW_PORT=4494 SHOP_TEMPLATES_STAGED=<merged extract> bash /tmp/canal-pw.sh npx playwright test tests/e2e/shop-interiors-diag.spec.ts --project=desktop --workers=1
 */
import { test } from '@playwright/test';
import { existsSync, writeFileSync } from 'node:fs';
import { openRoute } from './helpers';

const STAGED = process.env.SHOP_TEMPLATES_STAGED ?? '';
const PANDS = ['0363100012157068', '0363100012163045', '0363100012233514', '0363100012164223', '0363100012113896', '0363100012104660'].map(p => `NL.IMBAG.Pand.${p}`);

test('shop interiors diag', async ({ page }) => {
  test.setTimeout(240_000);
  const seen: string[] = [];
  page.on('request', r => { if (/shop-templates|worker\.bundle/.test(r.url())) seen.push(r.url()); });
  if (STAGED && existsSync(STAGED)) await page.route(/\/data\/extracts\/amsterdam\/shop-templates\.json(\?.*)?$/, route => route.fulfill({ path: STAGED, contentType: 'application/json' }));
  await openRoute(page, { travelMode: 'car', query: '?engine=own&cam=fps&shopRooms2=1&shopKinds2=1&queerFlags=1&shop3dInteriors=1', abortHeavyTiles: true });
  await page.waitForTimeout(15_000);
  const out = await page.evaluate((pands) => {
    const api = (window as any).CanalRecallThreeBuildings;
    return { search: location.search, apiKeys: api ? Object.keys(api).filter(k => /shop|retail/i.test(k)) : null,
      stamped: pands.map(id => { const f = api?.decorateShopfront?.({ type: 'Feature', properties: { id }, geometry: null }); return [id, f?.properties?.shopTemplate ?? null, f?.properties?.shopKind ?? null]; }) };
  }, PANDS);
  writeFileSync(process.env.SHOP_DIAG_OUT ?? 'shop-diag.json', JSON.stringify({ ...out, seen }, null, 1));
});
