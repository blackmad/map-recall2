// The dike houses of Zwanenburg stood as flat-topped city blocks (random city ride, 2026-12-23).
import test from 'node:test';
import assert from 'node:assert/strict';
import { chimneyShare, drawnEavesM, isSaddle, saddleReachM, saddleRiseM } from './measuredSaddle.ts';
import { layoutWall } from '../facadeLayout.ts';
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
  near(drawnEavesM(2.9, 9.4, 9.3, [94, 0, 40, 40, -41, 41]), 5.5);
  // Its neighbours really are that steep.
  near(drawnEavesM(3.1, 8.8, 9.6, [87, 0, 50, 50, -42, 42]), 3.08);
  // Three metres of kitchen behind the house: the wall ends where the slope does, not where the kitchen does.
  near(drawnEavesM(2.8, 9, 11, [90, -15, 35, 35, -49, 19]), 9 - 4 * Math.tan(35 * Math.PI / 180));
  // A long and a short side: a wall that one of the two has.
  // The same house with its street on the low side, then on the high side.
  near(drawnEavesM(2.8, 9, 11, [90, -15, 35, 35, -49, 49, 200, 1]), 9 - 7 * Math.tan(35 * Math.PI / 180)); near(drawnEavesM(2.8, 9, 11, [90, -15, 35, 35, -49, 49, 200, -1]), 9 - 4 * Math.tan(35 * Math.PI / 180));
  near(drawnEavesM(3, 9, 8, [90, 10, 27, 50, -34, 34]), 9 - 3 * Math.tan(50 * Math.PI / 180));
  // No reading, or one of another roof: the kitchen's eaves, but no steeper than a house is built.
  near(drawnEavesM(2, 9, 8), 9 - 4 * Math.tan(52 * Math.PI / 180)); near(drawnEavesM(2, 9, 8, [140, 0, 30, 30, -34, 34]), drawnEavesM(2, 9, 8));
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

test('the saddle stands on the house and not on the kitchen behind it', () => {
  assert.equal(saddleReachM(9, 8, [90, 0, 35, 35, -34, 34]), null, 'the whole outline');
  assert.deepEqual(saddleReachM(9, 11, [90, -15, 35, 35, -49, 19]), [-5.5, 2.5]);
  // 9 m deep, the ridge along the 7 m street front, 3 m of kitchen on the north side.
  const plan = roofPlanForFeature(decorateRoof(house({ roofSaddle: [4.5, 7.1, -3.5, 0.5] })))!, { rect } = plan.pieces![0];
  assert.ok(Math.abs(rect.wid - 4) < 0.01 && Math.abs(rect.cy - 2) < 0.05 && Math.abs(rect.len - 9) < 0.05, JSON.stringify(rect));
  assert.equal(plan.keepLid, true); assert.ok(Math.abs(plan.riseM - 2.6) < 0.01);
  assert.equal(roofPlanForFeature(decorateRoof(house()))!.keepLid, undefined);
});

test('a house gets a chimney as often as the laser sees one on its decade', () => {
  assert.equal(chimneyShare(1955), 0.62); assert.equal(chimneyShare(1986), 0.17); assert.equal(chimneyShare(2015), 0.11);
  const share = (year: number) => { let n = 0; for (let i = 0; i < 400; i++) if (roofPlanForFeature(decorateRoof(house({ id: `NL.IMBAG.Pand.0363100012${100000 + i}`, constructionYear: year })))!.chimney !== false) n++; return n / 400; };
  assert.ok(Math.abs(share(1925) - 0.38) < 0.09, String(share(1925))); assert.ok(share(2015) < 0.2, String(share(2015)));
});

test('ridge tiles stamp the heights in the order of their ridges', () => {
  const at = (id: string): { properties: Record<string, unknown> } => ({ properties: { id: `NL.IMBAG.Pand.${id}` } }), a = at('0363100000000001'), b = at('0394100000000002');
  applyRidgeAxes([a, b], { '0363100000000001': 10, '0394100000000002': 20 }, { eaves: [0, 26], top: [0, 71] });
  assert.equal(a.properties.roofSaddle, undefined); assert.deepEqual(b.properties.roofSaddle, [2.6, 7.1]);
  applyRidgeAxes([b], { '0363100000000001': 10, '0394100000000002': 20 }, { eaves: [0, 26], top: [0, 71], from: [0, -35], to: [0, 5] });
  assert.deepEqual(b.properties.roofSaddle, [2.6, 7.1, -3.5, 0.5]);
});

test('a wall of five and a half metres has two floors, a wall of three and a half one', () => {
  const home = { bay: 1, storey: 1, ground: 1, home: true } as const;
  const two = layoutWall('modern', 6, 5.5, 0.3, true, home)!, one = layoutWall('modern', 6, 3.5, 0.3, true, home)!;
  assert.equal(two.storeys, 1); assert.ok(two.groundM > 2.6 && two.groundM < 3.2, String(two.groundM)); assert.ok(two.storeyM > 2.4);
  assert.equal(one.storeys, 0); assert.equal(one.groundM, 3.5);
  assert.equal(layoutWall('modern', 40, 5.5, 0.3)!.storeys, 0, 'a hall stays one floor');
});

test('a flat of 1945 or later without a measured saddle keeps its wall up to its height', () => {
  const flats = (year: number, height = 13.52, over: Record<string, unknown> = {}) => Array.from({ length: 200 }, (_, i) =>
    decorateRoof(house({ id: `NL.IMBAG.Pand.03631000121${String(i).padStart(5, '0')}`, facadeStyle: 'postwar', constructionYear: year, height, roofSaddle: undefined, ...over }, 30, 11)).properties);
  const steep = (list: Record<string, unknown>[]) => list.filter(p => p.roofShape === 'pitched' || p.roofShape === 'hipped').length;
  assert.equal(steep(flats(1957)), 0);
  assert.ok(steep(flats(1957, 10)) > 0, 'a low house still draws one');
  assert.equal(steep(flats(1957, 13.52, { roofShape: 'hipped' })), 200, 'a mapped roof stays');
});

