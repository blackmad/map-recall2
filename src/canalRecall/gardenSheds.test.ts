import assert from 'node:assert/strict';
import test from 'node:test';
import { CABIN_DOORS, CABIN_GLASS, allotmentHouseTriangles, cabinHeights } from './allotmentHouses.ts';
import { HOLIDAY_PARKS, isHolidayCabin, SHED_DEFAULT_HEIGHT_M, SHED_LID_HEX, SHED_WALL_HEXES, eavesOf, isGardenShed, isShedSized, isStreetShed, ringAreaM2, shedHeightM, shedWallHex, streetWithin, shedEavesEnabled } from './gardenSheds.ts';
import { SegmentGrid } from './streetFronts.ts';
import { ORIGIN, buildFeatureChunk, meshBuildingFor, type Feature } from './threeBuildingFeatures.ts';

const KX = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), KY = 110_540;
/** A footprint of w x d metres whose south-west corner is x, y metres from the origin. */
const box = (x: number, y: number, w: number, d: number): number[][] => [[x, y], [x + w, y], [x + w, y + d], [x, y + d], [x, y]].map(([a, b]) => [ORIGIN.lng + a / KX, ORIGIN.lat + b / KY]);
const feature = (id: string, ring: number[][], properties: Record<string, unknown> = {}): Feature => ({ type: 'Feature', properties: { id, height: 2.4, minHeight: 0, ...properties }, geometry: { type: 'Polygon', coordinates: [ring] } }) as Feature;
/** A street running east-west at y = 0 from x = -100 to 100. */
const street = new SegmentGrid(Float32Array.from([-100, 0, 100, 0]), 25);

test('shed size: under 25 m2, or under 40 m2 with low eaves', () => {
  assert.equal(isShedSized({ areaM2: 6, eavesM: 2.4 }), true);
  assert.equal(isShedSized({ areaM2: 24.9, eavesM: 9 }), true, 'small is small, however tall');
  assert.equal(isShedSized({ areaM2: 32, eavesM: 3.0 }), true);
  assert.equal(isShedSized({ areaM2: 32, eavesM: 3.4 }), false);
  assert.equal(isShedSized({ areaM2: 32, eavesM: null }), false);
  assert.equal(isShedSized({ areaM2: 41, eavesM: 2.5 }), false);
  assert.ok(Math.abs(ringAreaM2(box(0, 0, 3, 2)) - 6) < 0.05);
  assert.equal(eavesOf({ eaves: 2.2, height: 2.9 }), 2.2);
  assert.equal(eavesOf({ height: 2.9 }), 2.9);
  assert.equal(eavesOf({}), null);
});

test('a small pand is a shed only away from the street: 6 m reach from any footprint edge', () => {
  const garden = feature('garden', box(0, 20, 2.5, 2.5)), kiosk = feature('kiosk', box(0, 4, 2.5, 2.5));
  assert.equal(isGardenShed(garden, street, ORIGIN), true);
  assert.equal(isGardenShed(kiosk, street, ORIGIN), false, '4 m from the street: it stands on it');
  assert.equal(isGardenShed(feature('edge-in', box(0, 5.8, 2.5, 2.5)), street, ORIGIN), false, 'the south edge is 5.8 m from the street: within the 6 m reach');
  assert.equal(isGardenShed(feature('edge-out', box(0, 6.3, 2.5, 2.5)), street, ORIGIN), true, '6.3 m: clear of the street');
  assert.equal(isGardenShed(garden, null, ORIGIN), false, 'no streets known: nothing is classified');
  assert.equal(streetWithin(box(0, 0, 3, 3).slice(0, -1).map(([lng, lat]) => [(lng - ORIGIN.lng) * KX, (lat - ORIGIN.lat) * KY] as [number, number]), street), true, 'a footprint on the street');
});

test('houses, minHeight parts, shops, landmarks and allotment huts are never sheds', () => {
  assert.equal(isGardenShed(feature('house', box(0, 20, 8, 10)), street, ORIGIN), false);
  assert.equal(isGardenShed(feature('part', box(0, 20, 2.5, 2.5), { minHeight: 3 }), street, ORIGIN), false);
  assert.equal(isGardenShed(feature('shop', box(0, 20, 2.5, 2.5), { shopSignature: [0, 0] }), street, ORIGIN), false);
  assert.equal(isGardenShed(feature('kit', box(0, 20, 2.5, 2.5), { kitWall: 'plain' }), street, ORIGIN), false);
  assert.equal(isGardenShed(feature('hut', box(0, 20, 2.5, 2.5), { allotmentHouse: 'garden-house-v1' }), street, ORIGIN), false);
});

test('a shed with no height is 2.6 m, not the 5 m storey default', () => {
  assert.equal(shedHeightM({}), SHED_DEFAULT_HEIGHT_M);
  assert.equal(shedHeightM({ height: 2.31 }), 2.31);
});

test('the mesh draws a shed as a bare muted box at its own height, and drops it below the near tier', () => {
  const shed = feature('NL.IMBAG.Pand.0363100012183198', box(0, 20, 2.5, 2.5), { height: 2.31, sideColour: '#ff00ff', gardenShed: true });
  const building = meshBuildingFor(shed, 'photo')!;
  assert.equal(building.heightM, 2.31, 'the 3DBAG height, untouched');
  assert.equal(building.bare, true);
  assert.ok(SHED_WALL_HEXES.includes(building.wallHex) && building.wallHex === shedWallHex(shed.properties.id as string), 'a muted shed colour, not the random prior');
  assert.equal(building.lid?.hex, SHED_LID_HEX);
  assert.equal(building.extras, false);
  assert.equal(building.roof, undefined, 'flat roof');
  const plain = feature('a-house', box(0, 20, 8, 10), { height: 12 }), unmarked = feature(shed.properties.id as string, box(0, 20, 2.5, 2.5), { height: 2.31 });
  const near = buildFeatureChunk([unmarked, plain], 'photo', 'walls', Float32Array.from([-100, 0, 100, 0]));
  const far = buildFeatureChunk([unmarked, plain], 'photo', 'coarse', Float32Array.from([-100, 0, 100, 0]));
  assert.equal(near.buildingCount, 2);
  assert.equal(far.buildingCount, 1, 'the shed is not drawn beyond the near tier');
  assert.equal(buildFeatureChunk([unmarked, plain], 'photo', 'coarse').buildingCount, 2, 'with no streets nothing is dropped');
});

test('shedEaves (feedback a31904f5, stair tower 0363100012218959): a tall small pand is a shed only with the flag off (default on)', () => {
  const g = globalThis as { __canalRecallShedEaves?: boolean };
  const tower = feature('tower', box(0, 20, 3.8, 3.8), { height: 11.51, roofEavesHeightM: 10.7 });
  const shed = feature('shed', box(10, 20, 2.5, 2.5), { height: 2.4 });
  const prev = g.__canalRecallShedEaves;
  try {
    g.__canalRecallShedEaves = false;
    assert.equal(isGardenShed(tower, street, ORIGIN), true, 'flag off: unchanged, the 14 m2 tower is a shed');
    g.__canalRecallShedEaves = true;
    assert.equal(isGardenShed(tower, street, ORIGIN), false, 'eaves 10.7 m > 4.5 m: not a shed');
    assert.equal(isGardenShed(shed, street, ORIGIN), true, 'a real 2.4 m shed still is');
  } finally { g.__canalRecallShedEaves = prev; }
  assert.equal(shedEavesEnabled('?a=1&shedEaves=1', null), true);
  assert.equal(shedEavesEnabled(null, null), true, 'default on');
  assert.equal(shedEavesEnabled('?shedEaves=0', null), false);
  assert.equal(shedEavesEnabled(null, '0'), false);
});

test('a shed on a street takes the brick of the house it stands free of, one with none near a weathered colour', () => {
  const guess = { height: 2.7, sideColour: '#2f6b4a', wallAppearanceStyleSource: 'citywide-identity-palette-v3-not-measured' };
  const house = feature('house', box(0, 14, 6, 9), { height: 8, sideColour: '#8a4b3a', facade: 'postwar-priorBrickRed', facadeStyle: 'postwar', constructionYear: 1978 });
  const shed = feature('shed', box(0, 3, 3, 3), guess), lone = feature('lone', box(70, 3, 3, 3), guess);
  assert.equal(isGardenShed(shed, street, ORIGIN), false, 'on a street: not a garden shed');
  assert.equal(isStreetShed(shed, street), true);
  assert.equal(isStreetShed(feature('kiosk', box(0, 3, 3, 3), { ...guess, shopKind: 'kiosk' }), street), false);
  assert.equal(isStreetShed(feature('read', box(0, 3, 3, 3), { height: 2.7, sideColour: '#2f6b4a' }), street), false, 'a measured wall stays');
  assert.equal(isStreetShed(feature('era', box(0, 3, 3, 3), { ...guess, facade: 'postwar-priorBrickRed', facadeStyle: 'postwar' }), street), true, 'a facade guessed from the year is no reading');
  assert.equal(isStreetShed(feature('tall', box(0, 3, 3, 3), { ...guess, height: 6 }), street), false);
  const chunk = buildFeatureChunk([house, shed, lone], 'photo', 'walls', Float32Array.from([-100, 0, 100, 0]));
  const hexes = (id: string) => new Set(chunk.ranges.filter(r => r.id === id).flatMap(r => Array.from({ length: r.count }, (_, i) => Array.from(chunk.tints.slice((r.start + i) * 4, (r.start + i) * 4 + 3)).join())));
  const own = hexes('house');
  assert.ok([...hexes('shed')].some(h => own.has(h)), 'the house\'s wall');
  assert.ok(![...hexes('lone')].some(h => own.has(h)), 'too far from it');
});

test('a holiday cabin draws as a small house with its own roof height, a hut and a shed do not (Uitdammerdijk)', () => {
  const [w, s] = HOLIDAY_PARKS[0].box, at = (lng: number, lat: number, width: number, depth: number) => box((lng - ORIGIN.lng) * KX, (lat - ORIGIN.lat) * KY, width, depth);
  const cabin = feature('cabin', at(w + 0.001, s + 0.001, 4, 6), { height: 3.68, eaves: 2.9, ridge: 4, roof: 3 }), small = feature('small', at(w + 0.001, s + 0.001, 2, 3));
  assert.equal(isGardenShed(cabin, street, ORIGIN), false);
  assert.equal(isStreetShed(cabin, street), false);
  assert.equal(isHolidayCabin(small), false, 'a 6 m2 box in the park is still a shed');
  assert.equal(isHolidayCabin(feature('elsewhere', box(0, 20, 4, 6), { height: 3 })), false);
  const full = allotmentHouseTriangles(cabin, ORIGIN), coarse = allotmentHouseTriangles(cabin, ORIGIN, true);
  assert.ok(Math.abs(Math.max(...full.flatMap(t => t.p.map(p => p[2]))) - 4) < 0.02, 'the measured ridge');
  assert.ok(full.some(t => t.hex === CABIN_GLASS) && full.some(t => CABIN_DOORS.includes(t.hex)) && !coarse.some(t => t.hex === CABIN_GLASS));
  assert.deepEqual(cabinHeights({ height: 3, roof: 1 }), { eaves: 3, ridge: 3 });
  const chunk = buildFeatureChunk([cabin], 'photo', 'walls', Float32Array.from([-100, 0, 100, 0]));
  assert.equal(chunk.ranges.filter(r => r.id === 'cabin').length, 1, 'one owner');
  assert.equal(buildFeatureChunk([cabin], 'photo', 'extras', Float32Array.from([-100, 0, 100, 0])).vertexCount, 0);
});
