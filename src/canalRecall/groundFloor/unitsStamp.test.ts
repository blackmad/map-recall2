import assert from 'node:assert/strict';
import test from 'node:test';
import { decorateShopTemplate, setShopTemplates, type ShopTemplateExtract } from '../shopfronts.js';

// Lane shop-host-fit: the template extract's `units` reach the feature as `shopUnits` on a multi-unit pand with `shopHost`
// (default on) or `chainUnits`; with both off, not at all.
const ID = 'NL.IMBAG.Pand.0363100012092757';
const extract: ShopTemplateExtract = {
  version: 1, templates: ['hairdresser', 'coffeeBar'],
  buildings: { [ID]: [0, 4.8633, 52.3639, 'JPHAIRSTYLING'] },
  units: { [ID]: [[0, 4.8632, 52.3642, 4.8634, 52.3639, 'JPHAIRSTYLING'], [1, 4.8634, 52.3639, 4.86344, 52.36385, 'MARACUYA']] },
};
const feature = () => ({ type: 'Feature' as const, properties: { id: ID } as Record<string, unknown>, geometry: null });
const g = globalThis as { __canalRecallShopHost?: boolean; __canalRecallChainUnits?: boolean };

test('shopHost and chainUnits off: no shopUnits, the row as before', () => {
  g.__canalRecallShopHost = false; g.__canalRecallChainUnits = false; setShopTemplates(extract);
  const p = decorateShopTemplate(feature()).properties;
  assert.equal(p.shopUnits, undefined);
  assert.deepEqual(p.shopTemplate, ['hairdresser', 4.8633, 52.3639, 'JPHAIRSTYLING']);
});

test('shopHost on (chainUnits off): each unit with its template name, wall piece and word', () => {
  g.__canalRecallShopHost = true; g.__canalRecallChainUnits = false; setShopTemplates(extract);
  const p = decorateShopTemplate(feature()).properties;
  assert.deepEqual(p.shopUnits, [['hairdresser', 4.8632, 52.3642, 4.8634, 52.3639, 'JPHAIRSTYLING'], ['coffeeBar', 4.8634, 52.3639, 4.86344, 52.36385, 'MARACUYA']]);
  delete g.__canalRecallShopHost; delete g.__canalRecallChainUnits; setShopTemplates(null);
});
