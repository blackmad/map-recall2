import test from 'node:test';
import assert from 'node:assert/strict';
import { outlinesApart, sharedOutlines, undrawnM2, type OutlineFeature } from './sharedOutlines.ts';
import { pointInRing, type Ring } from './landmarks/osmUnderModels.ts';

const box = (x: number, w: number): Ring => [[4.88 + x, 52.37], [4.88 + x + w, 52.37], [4.88 + x + w, 52.3701], [4.88 + x, 52.3701], [4.88 + x, 52.37]] as unknown as Ring;
const pand = (n: number, ring: Ring): OutlineFeature => ({ properties: { id: `NL.IMBAG.Pand.036310001225389${n}` }, geometry: { type: 'Polygon', coordinates: [ring] } });

test('three houses under one outline are a group (Prinsengracht 330); neighbours with their own are not', () => {
  const merged = box(0, 0.0003);
  assert.deepEqual(sharedOutlines([pand(1, merged), pand(2, merged), pand(3, merged), pand(4, box(0.0003, 0.0001))]).map(g => g.length), [3]);
  assert.deepEqual(sharedOutlines([pand(1, box(0, 0.0001)), pand(2, box(0.0001, 0.0001))]), []);
  assert.deepEqual(sharedOutlines([pand(1, merged), pand(1, merged)]), [], 'one pand in two tiles');
});
test('a group is split only where the register draws the houses side by side', () => {
  assert.equal(outlinesApart([[box(0, 0.0001)], [box(0.0001, 0.0001)], [box(0.0002, 0.0001)]]), true);
  assert.equal(outlinesApart([[box(0, 0.0003)], [box(0.0001, 0.0001)]]), false, 'one inside the other');
  assert.equal(outlinesApart([[box(0, 0.0001)]]), false);
});
test('a house a model hides and does not stand on is measured; a survey sliver is not', () => {
  const merged = box(0, 0.0003), model = [box(0, 0.0001), box(0.0002, 0.0001)]; // two of three houses drawn, about 6.8 × 11 m each
  const gap = undrawnM2([merged], p => model.some(r => pointInRing(p, r)));
  assert.ok(gap > 60 && gap < 90, `${gap} m²`);
  assert.equal(undrawnM2([merged], p => pointInRing(p, box(0.00002, 0.00028))), 0, 'a 1.4 m strip');
});
