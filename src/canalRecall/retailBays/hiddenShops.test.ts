import test from 'node:test';
import assert from 'node:assert/strict';
import { hiddenShops } from './hiddenShops.ts';

test('a shop under a model without a bay is hidden; bays, baked rooms and empty units are not', () => {
  const P = (n: string) => `NL.IMBAG.Pand.0363100012${n}`;
  const buildings = { [P('000001')]: [0, 0, 0, 'MISTER B'], [P('000002')]: [0, 0, 0, 'BAYED'], [P('000003')]: [1, 0, 0, ''], [P('000004')]: [0, 0, 0, 'HOOFT'], [P('000005')]: [0, 0, 0, 'FREE'] };
  const models = [
    { id: 'prinsengracht-186-192', suppressOsmIds: [P('000001'), P('000002'), P('000003'), 'w123'] },
    { id: 'chunk-face-hooft-30-78', chunkPands: [{ buildingId: P('000004') }] },
  ];
  const hidden = hiddenShops(buildings, ['famGoods', 'vacant'], models, new Set(['0363100012000002']));
  assert.deepEqual(hidden, [{ model: 'prinsengracht-186-192', pand: P('000001'), template: 'famGoods', word: 'MISTER B' }]);
  assert.deepEqual(hiddenShops(buildings, ['famGoods', 'vacant'], models, new Set(), new Set(['prinsengracht-186-192'])).length, 0, 'a hand-fitted landmark shows its shops');
});
