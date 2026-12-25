// The dike houses of Zwanenburg stood as flat-topped city blocks (random city ride, 2026-12-23).
import test from 'node:test';
import assert from 'node:assert/strict';
import { isSaddle, saddleRiseM } from './measuredSaddle.ts';
import { applyRidgeAxes } from './ridgeFacts.ts';
import { decorateRoof, roofPlanForFeature } from '../roofMesh.ts';

const LAT = 52.377, KX = 111320 * Math.cos(LAT * Math.PI / 180), KY = 110540;
const house = (over: Record<string, unknown> = {}, w = 9, d = 7) => ({ type: 'Feature' as const, geometry: { type: 'Polygon', coordinates: [[[0, 0], [w, 0], [w, d], [0, d], [0, 0]].map(([x, y]) => [4.754 + x / KX, LAT + y / KY])] },
  properties: { id: 'NL.IMBAG.Pand.0394100000207629', facade: 'x', facadeStyle: 'modern', height: 5.36, minHeight: 0, constructionYear: 1960, roofRidgeDeg: 0, roofSaddle: [2.6, 7.1], ...over } as Record<string, unknown> });

test('isSaddle: a plain saddle, not the slate slope with a flat top, not a shallow lid', () => {
  assert.ok(isSaddle(2.6, 7.1, 5.36, 1960));
  assert.ok(!isSaddle(9, 12, 11.9, 1900), 'a flat top at the ridge');
  assert.ok(!isSaddle(2.5, 7, 6.5, 1900), 'the same share before 1945 may be a mansard');
  assert.ok(isSaddle(2.5, 7, 6.5, 1970), 'a low kitchen under the eaves');
  assert.ok(!isSaddle(6, 7, 6.7, 1960));
});

test('saddleRiseM: the measured rise, within the pitches houses have', () => {
  assert.equal(saddleRiseM(2.6, 7.1, 9), 4.5);
  assert.ok(saddleRiseM(2, 9, 8)! < 5.2, 'eaves of a porch');
  assert.equal(saddleRiseM(3, 9, 30), null, 'a hall');
});

test('a modern house takes its measured saddle, ridge at the measured height', () => {
  const f = decorateRoof(house()), p = f.properties;
  assert.equal(p.roofShape, 'pitched'); assert.equal(p.height, 7.1); assert.ok(Math.abs(Number(p.roofEavesHeightM) - 2.6) < 0.05);
  const plan = roofPlanForFeature(f)!;
  assert.equal(plan.kind, 'pitched'); assert.ok(Math.abs(plan.riseM - 4.5) < 0.05);
  // Turned: the ridge runs along the short side, over a span of 9 m.
  assert.ok(Math.abs(roofPlanForFeature(decorateRoof(house({ roofRidgeDeg: 90 })))!.pieces![0].rect.wid - 9) < 0.05);
});

test('what is described, mapped or built otherwise keeps its roof', () => {
  for (const over of [{ roofShape: 'flat' }, { rowSeries: 'x' }, { industrial: 'shed' }, { kitWall: 'flat' }, { minHeight: 3 }, { roofSaddle: undefined }]) {
    const p = decorateRoof(house(over)).properties;
    assert.ok(!p.roofSaddleDrawn, JSON.stringify(over)); assert.equal(p.height, 5.36);
  }
  assert.ok(!decorateRoof(house({}, 5, 6)).properties.roofSaddleDrawn, 'a shed');
});

test('a flat of 1945 or later without a measured saddle keeps its wall up to its height', () => {
  const flats = (year: number, height = 13.52, over: Record<string, unknown> = {}) => Array.from({ length: 200 }, (_, i) =>
    decorateRoof(house({ id: `NL.IMBAG.Pand.03631000121${String(i).padStart(5, '0')}`, facadeStyle: 'postwar', constructionYear: year, height, roofSaddle: undefined, ...over }, 30, 11)).properties);
  const steep = (list: Record<string, unknown>[]) => list.filter(p => p.roofShape === 'pitched' || p.roofShape === 'hipped').length;
  assert.equal(steep(flats(1957)), 0);
  assert.ok(steep(flats(1957, 10)) > 0, 'a low house still draws one');
  assert.equal(steep(flats(1957, 13.52, { roofShape: 'hipped' })), 200, 'a mapped roof stays');
});

test('ridge tiles stamp the heights in the order of their ridges', () => {
  const at = (id: string): { properties: Record<string, unknown> } => ({ properties: { id: `NL.IMBAG.Pand.${id}` } }), a = at('0363100000000001'), b = at('0394100000000002');
  applyRidgeAxes([a, b], { '0363100000000001': 10, '0394100000000002': 20 }, { eaves: [0, 26], top: [0, 71] });
  assert.equal(a.properties.roofSaddle, undefined); assert.deepEqual(b.properties.roofSaddle, [2.6, 7.1]);
});
