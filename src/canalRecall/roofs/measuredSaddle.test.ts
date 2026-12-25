// The dike houses of Zwanenburg stood as flat-topped city blocks (random city ride, 2026-12-23).
import test from 'node:test';
import assert from 'node:assert/strict';
import { drawnEavesM, isSaddle, saddleRiseM } from './measuredSaddle.ts';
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
  assert.equal(saddleRiseM(3, 9, 30), null, 'a hall');
});

test('drawnEavesM: the slopes the laser read, not the eaves of a kitchen', () => {
  const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.06, `${a} is not ${b}`);
  // Gaasperdam 1986, David 2026-12-25: 3DBAG's eaves are 2.9 m, the slopes 40 degrees, the walls two storeys.
  near(drawnEavesM(2.9, 9.4, 9.3, [94, 0, 40, 40]), 5.5);
  // Its neighbours really are that steep.
  near(drawnEavesM(3.1, 8.8, 9.6, [87, 0, 50, 50]), 3.08);
  // A long and a short side: between the two eaves.
  near(drawnEavesM(3, 9, 8, [90, 10, 27, 50]), 9 - (Math.tan(27 * Math.PI / 180) * 5 + Math.tan(50 * Math.PI / 180) * 3) / 2);
  // No reading, or one of another roof: the kitchen's eaves, but no steeper than a house is built.
  near(drawnEavesM(2, 9, 8), 9 - 4 * Math.tan(52 * Math.PI / 180)); near(drawnEavesM(2, 9, 8, [140, 0, 30, 30]), drawnEavesM(2, 9, 8));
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

test('ridge tiles stamp the heights in the order of their ridges', () => {
  const at = (id: string): { properties: Record<string, unknown> } => ({ properties: { id: `NL.IMBAG.Pand.${id}` } }), a = at('0363100000000001'), b = at('0394100000000002');
  applyRidgeAxes([a, b], { '0363100000000001': 10, '0394100000000002': 20 }, { eaves: [0, 26], top: [0, 71] });
  assert.equal(a.properties.roofSaddle, undefined); assert.deepEqual(b.properties.roofSaddle, [2.6, 7.1]);
});
