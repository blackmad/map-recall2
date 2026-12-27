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

const pand = (n: string) => `NL.IMBAG.Pand.0363100012${n}`;

test('a vacant row is skipped even under a covering model', () => {
  const buildings = { [pand('000001')]: [1, 0, 0, 'EMPTY'], [pand('000002')]: [0, 0, 0, 'SHOP'] };
  const models = [{ id: 'model-a', suppressOsmIds: [pand('000001'), pand('000002')] }];
  const hidden = hiddenShops(buildings, ['famGoods', 'vacant'], models, new Set());
  assert.deepEqual(hidden, [{ model: 'model-a', pand: pand('000002'), template: 'famGoods', word: 'SHOP' }]);
});

test('a pand with a bay is not hidden, by full id or by the short number', () => {
  const buildings = { [pand('000001')]: [0, 0, 0, 'NO BAY'], [pand('000002')]: [0, 0, 0, 'FULL ID'], [pand('000003')]: [0, 0, 0, 'SHORT'] };
  const models = [{ id: 'model-a', suppressOsmIds: [pand('000001'), pand('000002'), pand('000003')] }];
  const hidden = hiddenShops(buildings, ['famGoods'], models, new Set([pand('000002'), '0363100012000003']));
  assert.deepEqual(hidden, [{ model: 'model-a', pand: pand('000001'), template: 'famGoods', word: 'NO BAY' }]);
});

test('a published retail fit counts as shown', () => {
  const buildings = { [pand('000001')]: [0, 0, 0, 'HIRSCH'] };
  const models = [{ id: 'hirschgebouw', suppressOsmIds: [pand('000001')] }];
  assert.deepEqual(hiddenShops(buildings, ['famGoods'], models, new Set(), new Set(['hirschgebouw'])), []);
});

test('baked-room block faces are left out; other chunk-, ordinary- and hand-made models are named under their own id', () => {
  const buildings = {
    [pand('000001')]: [0, 0, 0, 'HOOFT'], [pand('000002')]: [0, 0, 0, 'BAERLE'], [pand('000003')]: [0, 0, 0, 'SCHUYT'],
    [pand('000004')]: [0, 0, 0, 'CHUNK'], [pand('000005')]: [0, 0, 0, 'ORDINARY'], [pand('000006')]: [0, 0, 0, 'HAND'],
  };
  const models = [
    { id: 'chunk-face-hooft-30-78', chunkPands: [{ buildingId: pand('000001') }] },
    { id: 'chunk-face-baerle-12-14', suppressOsmIds: [pand('000002')] },
    { id: 'chunk-face-schuyt-3-5', suppressOsmIds: [pand('000003')] },
    { id: 'chunk-freaky-9', chunkPands: [{ buildingId: pand('000004') }] },
    { id: 'ordinary-0363100012000005', suppressOsmIds: [pand('000005')] },
    { id: 'handmade-corner', suppressOsmIds: [pand('000006')] },
  ];
  const hidden = hiddenShops(buildings, ['famGoods'], models, new Set());
  assert.deepEqual(hidden.map(h => `${h.model} ${h.pand}`), [
    `chunk-freaky-9 ${pand('000004')}`,
    `handmade-corner ${pand('000006')}`,
    `ordinary-0363100012000005 ${pand('000005')}`,
  ]);
});

test('the first model that covers a pand is the one named', () => {
  const buildings = { [pand('000001')]: [0, 0, 0, 'TWICE'] };
  const models = [
    { id: 'first-model', suppressOsmIds: [pand('000001')] },
    { id: 'second-model', suppressOsmIds: [pand('000001')], chunkPands: [{ buildingId: pand('000001') }] },
  ];
  const hidden = hiddenShops(buildings, ['famGoods'], models, new Set());
  assert.deepEqual(hidden, [{ model: 'first-model', pand: pand('000001'), template: 'famGoods', word: 'TWICE' }]);
});

test('ids that are not NL.IMBAG.Pand. are ignored in suppressOsmIds', () => {
  const buildings = { w123: [0, 0, 0, 'OSM WAY'], [pand('000001')]: [0, 0, 0, 'PAND'] };
  const models = [{ id: 'model-a', suppressOsmIds: ['w123', pand('000001')] }];
  const hidden = hiddenShops(buildings, ['famGoods'], models, new Set());
  assert.deepEqual(hidden, [{ model: 'model-a', pand: pand('000001'), template: 'famGoods', word: 'PAND' }]);
});

test("a missing or non-text word becomes ''", () => {
  const buildings = { [pand('000001')]: [0, 0, 0], [pand('000002')]: [0, 0, 0, 42], [pand('000003')]: [0, 0, 0, null] };
  const models = [{ id: 'model-a', suppressOsmIds: [pand('000001'), pand('000002'), pand('000003')] }];
  const hidden = hiddenShops(buildings, ['famGoods'], models, new Set());
  assert.deepEqual(hidden.map(h => h.word), ['', '', '']);
});

test('an unknown template number reports an empty template', () => {
  const buildings = { [pand('000001')]: [9, 0, 0, 'GHOST'] };
  const models = [{ id: 'model-a', suppressOsmIds: [pand('000001')] }];
  const hidden = hiddenShops(buildings, ['famGoods'], models, new Set());
  assert.deepEqual(hidden, [{ model: 'model-a', pand: pand('000001'), template: '', word: 'GHOST' }]);
});

test('results sort by model, then by pand', () => {
  const buildings = { [pand('000003')]: [0, 0, 0, 'C'], [pand('000002')]: [0, 0, 0, 'B'], [pand('000001')]: [0, 0, 0, 'A'] };
  const models = [
    { id: 'b-model', suppressOsmIds: [pand('000002')] },
    { id: 'a-model', suppressOsmIds: [pand('000001'), pand('000003')] },
  ];
  const hidden = hiddenShops(buildings, ['famGoods'], models, new Set());
  assert.deepEqual(hidden.map(h => `${h.model}/${h.pand.slice(-6)}`), ['a-model/000001', 'a-model/000003', 'b-model/000002']);
});

test('an office on record as a shop hides nothing', () => {
  const buildings = { [pand('000001')]: [0, 0, 0, 'KANTOOR'], [pand('000002')]: [0, 0, 0, 'SHOP'] };
  const models = [{ id: 'a-model', suppressOsmIds: [pand('000001'), pand('000002')] }];
  const hidden = hiddenShops(buildings, ['famServices'], models, new Set(), new Set(), new Set([pand('000001').slice('NL.IMBAG.Pand.'.length)]));
  assert.deepEqual(hidden.map(h => h.word), ['SHOP']);
});
