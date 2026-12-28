import test from 'node:test';
import assert from 'node:assert/strict';
import { applyStreetLevelEvidence, UNVALIDATED_CONFIDENCE, wallMaterialOf, type StreetLevelInput } from './streetLevelEvidence.ts';
import { CANAL_HOUSE_FIELDS, unobservedHouse } from './houseRecord.ts';
import type { FacadeMeasurement } from './measure.ts';
import type { PanoramaView } from './sources.ts';

assert.equal(UNVALIDATED_CONFIDENCE, 0.4);

const view = (over: Partial<PanoramaView> = {}): PanoramaView => ({
  panoramaId: 'pano-1',
  lngLat: [4.9, 52.37],
  cameraHeight: 1.7,
  headingDeg: 90,
  pitchDeg: 0,
  rollDeg: 0,
  capturedAt: '2023-05-04T12:34:56Z',
  imageUrl: 'https://example.test/pano.jpg',
  previewUrl: null,
  missionYear: '2023',
  ...over,
});

const measurement = (over: Partial<FacadeMeasurement> = {}): FacadeMeasurement => ({
  openings: [],
  storeys: [{ centreM: 3, openings: 2 }, { centreM: 6, openings: 2 }],
  bays: 2,
  bayOffsetsM: [2, 4],
  storeyHeightsM: [3],
  groundOpenings: [{ xM: 1, yM: 0, widthM: 1, heightM: 2.5, darkness: 40 }],
  ...over,
});

const input = (over: Partial<StreetLevelInput> = {}): StreetLevelInput => ({
  view: view(),
  standoffM: 10,
  obliquityDeg: 0,
  measurement: measurement(),
  wallRgb: [156, 75, 57],
  wallWidthM: 6,
  ...over,
});

const closeTo = (actual: number, expected: number) =>
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} != ${expected}`);

const storeysConfidenceAt = (standoffM: number, obliquityDeg: number): number => {
  const house = unobservedHouse('p');
  applyStreetLevelEvidence(house, input({ standoffM, obliquityDeg }), null);
  return house.storeys.confidence;
};

test('every applied field is capped at UNVALIDATED_CONFIDENCE and carries the panorama observation', () => {
  const house = unobservedHouse('pand-1');
  const out = applyStreetLevelEvidence(house, input(), 'CC BY 4.0');
  assert.deepEqual(out.applied, ['storeys', 'bays', 'bayOffsetsM', 'doorPositionM', 'brick']);
  for (const f of CANAL_HOUSE_FIELDS) assert.ok(house[f].confidence <= UNVALIDATED_CONFIDENCE, `${f} over the cap`);
  // Best view: standoff 10 m → 1250/10 = 125 px/m, resolution clamps to 1; obliquity 0 → squareness 1;
  // quality = 0.6·1 + 0.4·1 = 1, so confidence = min(0.4, 1) = 0.4 exactly for scale-1 fields.
  assert.equal(house.storeys.confidence, UNVALIDATED_CONFIDENCE);
  assert.equal(house.bays.confidence, UNVALIDATED_CONFIDENCE);
  assert.equal(house.bayOffsetsM.confidence, UNVALIDATED_CONFIDENCE);
  assert.equal(house.brick.confidence, UNVALIDATED_CONFIDENCE);
  assert.deepEqual(house.storeys, {
    value: 2,
    source: 'streetlevel-measured',
    confidence: 0.4,
    observationId: 'amsterdam-panorama:pano-1',
    measuredAt: '2023-05-04',
  });
  closeTo(house.doorPositionM.confidence, 0.32); // 0.4 · 0.8
  assert.equal(house.doorPositionM.value, 1.5);  // xM 1 + widthM 1 / 2
  assert.deepEqual(out.observations, [{
    id: 'amsterdam-panorama:pano-1',
    pandId: 'pand-1',
    kind: 'street-panorama',
    elevation: 'front',
    capturedAt: '2023-05-04', // the timestamp is sliced to a day: the ledger dates by day
    sourceUrl: 'https://example.test/pano.jpg',
    license: 'CC BY 4.0',
  }]);
});

test('obliquity: 25° zeroes the squareness, 24° leaves a little, beyond 25 stays zero', () => {
  // standoff 20 m → 1250/20 = 62.5 px/m → resolution (62.5 − 22)/60 = 0.675; quality = 0.6·squareness + 0.4·0.675.
  closeTo(storeysConfidenceAt(20, 24), 0.294); // 0.6·0.04 + 0.27 = 0.024 + 0.27
  closeTo(storeysConfidenceAt(20, 25), 0.27);  // squareness exactly 0
  closeTo(storeysConfidenceAt(20, 26), 0.27);  // clamped at 0
});

test('standoff: resolution clamps to 1 at/below 1250/82 ≈ 15.24 m, to 0 at/above 1250/22 ≈ 56.82 m; quality floors at 0.15', () => {
  // obliquity 24 → squareness 0.04 → 0.6·0.04 = 0.024.
  assert.equal(storeysConfidenceAt(15, 24), UNVALIDATED_CONFIDENCE); // res = min(1, (83.33 − 22)/60) = 1 → 0.424, capped
  closeTo(storeysConfidenceAt(16, 24), 0.3981666666666667); // res = (78.125 − 22)/60 = 56.125/60 → 0.024 + 0.4·56.125/60
  assert.equal(storeysConfidenceAt(100, 25), 0.15); // 12.5 px/m < 22 → res 0, sq 0 → max(0.15, 0) = 0.15
});

test('storeys: one band is not enough — withheld with a note; two bands are applied', () => {
  const one = unobservedHouse('p');
  const out1 = applyStreetLevelEvidence(one, input({ measurement: measurement({ storeys: [{ centreM: 3, openings: 2 }] }) }), null);
  assert.equal(one.storeys.source, 'default');
  assert.ok(!out1.applied.includes('storeys'));
  assert.deepEqual(out1.notes, [
    'fewer than two storey bands found; storeys left as they were',
    '1 floor-to-floor intervals measured (3.00 m); storeyHeights needs one per storey and is withheld',
  ]);
  const two = unobservedHouse('p');
  const out2 = applyStreetLevelEvidence(two, input(), null);
  assert.equal(two.storeys.value, 2);
  assert.ok(out2.applied.includes('storeys'));
});

test('storeyHeightsM is never applied — n bands give n−1 intervals — and the note says so', () => {
  const house = unobservedHouse('p');
  const out = applyStreetLevelEvidence(house, input({ measurement: measurement({ storeyHeightsM: [3, 2.8] }) }), null);
  assert.equal(house.storeyHeights.source, 'default');
  assert.ok(!out.applied.includes('storeyHeights'));
  assert.deepEqual(out.notes, ['2 floor-to-floor intervals measured (3.00, 2.80 m); storeyHeights needs one per storey and is withheld']);
  const none = applyStreetLevelEvidence(unobservedHouse('p'), input({ measurement: measurement({ storeyHeightsM: [] }) }), null);
  assert.deepEqual(none.notes, [], 'no intervals measured: no note');
});

test('bay offsets within the ±0.3 m plot margin are applied; outside are withheld with a note', () => {
  const on = unobservedHouse('p');
  const outOn = applyStreetLevelEvidence(on, input({ wallWidthM: 6, measurement: measurement({ bayOffsetsM: [2, 6.3] }) }), null);
  assert.deepEqual(on.bayOffsetsM.value, [2, 6.3], '6.3 = 6 + 0.3 is exactly on the margin');
  assert.ok(outOn.applied.includes('bayOffsetsM'));
  assert.equal(on.bays.value, 2);

  const over = unobservedHouse('p');
  const outOver = applyStreetLevelEvidence(over, input({ wallWidthM: 6, measurement: measurement({ bayOffsetsM: [2, 6.31] }) }), null);
  assert.equal(over.bayOffsetsM.source, 'default');
  assert.ok(!outOver.applied.includes('bayOffsetsM'));
  assert.equal(over.bays.value, 2, 'bays itself is still applied');
  assert.deepEqual(outOver.notes.filter(n => n.includes('bay offsets')), ['1 bay offsets fell outside the 6.0 m frontage; offsets withheld']);

  const under = unobservedHouse('p');
  applyStreetLevelEvidence(under, input({ wallWidthM: 6, measurement: measurement({ bayOffsetsM: [-0.3, 4] }) }), null);
  assert.deepEqual(under.bayOffsetsM.value, [-0.3, 4], '−0.3 is exactly on the margin');
  const out = unobservedHouse('p');
  applyStreetLevelEvidence(out, input({ wallWidthM: 6, measurement: measurement({ bayOffsetsM: [-0.31, 4] }) }), null);
  assert.equal(out.bayOffsetsM.source, 'default');

  const noBays = unobservedHouse('p');
  const outNone = applyStreetLevelEvidence(noBays, input({ measurement: measurement({ bays: 0, bayOffsetsM: [] }) }), null);
  assert.ok(!outNone.applied.includes('bays') && !outNone.applied.includes('bayOffsetsM'), 'no bays: neither field, no note');

  const one = unobservedHouse('p');
  applyStreetLevelEvidence(one, input({ measurement: measurement({ bays: 1, bayOffsetsM: [2] }) }), null);
  assert.equal(one.bays.value, 1, 'a single bay is enough');
  assert.deepEqual(one.bayOffsetsM.value, [2]);
});

test('door position: exactly one ground opening is applied at 0.8 scale; more are ambiguous and withheld', () => {
  const one = unobservedHouse('p');
  applyStreetLevelEvidence(one, input(), null);
  assert.equal(one.doorPositionM.value, 1.5);
  closeTo(one.doorPositionM.confidence, 0.32); // 0.4 · 0.8

  const two = unobservedHouse('p');
  const out2 = applyStreetLevelEvidence(two, input({ measurement: measurement({ groundOpenings: [
    { xM: 0, yM: 0, widthM: 1, heightM: 2.5, darkness: 40 },
    { xM: 3, yM: 0, widthM: 1, heightM: 2.5, darkness: 40 },
  ] }) }), null);
  assert.equal(two.doorPositionM.source, 'default');
  assert.ok(!out2.applied.includes('doorPositionM'));
  assert.deepEqual(out2.notes.filter(n => n.includes('ground')), ['2 openings reach the ground; door position is ambiguous and withheld']);

  const zero = unobservedHouse('p');
  const out0 = applyStreetLevelEvidence(zero, input({ measurement: measurement({ groundOpenings: [] }) }), null);
  assert.equal(zero.doorPositionM.source, 'default');
  assert.deepEqual(out0.notes.filter(n => n.includes('ground')), [], 'no ground opening: no note, no field');
});

test('wall colour: an exact palette colour fits at the cap; distance exactly 45 is not far, just over is', () => {
  const exact = unobservedHouse('p');
  applyStreetLevelEvidence(exact, input({ wallRgb: [156, 75, 57] }), null); // #9c4b39 = brick-red, distance 0
  assert.deepEqual(exact.brick.value, { bond: 'unknown', colourHex: '#9c4b39', painted: false, pointing: 'unknown' });
  assert.equal(exact.brick.confidence, UNVALIDATED_CONFIDENCE);

  // [186, 60, 42]: same sum and same g−b as brick-red, r−g off by exactly 45 → distance exactly 45 → full scale.
  const on = unobservedHouse('p');
  const outOn = applyStreetLevelEvidence(on, input({ wallRgb: [186, 60, 42] }), null);
  assert.equal(on.brick.value.colourHex, '#ba3c2a');
  assert.equal(on.brick.confidence, UNVALIDATED_CONFIDENCE);
  assert.ok(!outOn.notes.some(n => n.includes('low-confidence')), 'no low-confidence note at exactly 45');

  const over = unobservedHouse('p');
  const outOver = applyStreetLevelEvidence(over, input({ wallRgb: [187, 60, 42] }), null); // distance ≈ 46 > 45
  closeTo(over.brick.confidence, 0.2); // 0.4 · 0.5
  assert.ok(outOver.notes.some(n => n === 'wall colour #bb3c2a is 46 from the nearest brick material (brick-red); low-confidence fit'),
    JSON.stringify(outOver.notes));

  const under = unobservedHouse('p');
  applyStreetLevelEvidence(under, input({ wallRgb: [185, 60, 42] }), null); // distance ≈ 44 < 45
  assert.equal(under.brick.confidence, UNVALIDATED_CONFIDENCE);
});

test('wall colour: the hex is rounded, not floored, per channel', () => {
  const house = unobservedHouse('p');
  const out = applyStreetLevelEvidence(house, input({ wallRgb: [186.6, 60.2, 42.4] }), null);
  // round(186.6) = 187 = 0xbb, round(60.2) = 60 = 0x3c, round(42.4) = 42 = 0x2a; distance ≈ 45.4 > 45 → half scale.
  assert.equal(house.brick.value.colourHex, '#bb3c2a');
  closeTo(house.brick.confidence, 0.2);
  assert.ok(out.notes.some(n => n.includes('low-confidence fit')));
});

test('wall colour: a pale neutral reads as paint; a null sample leaves brick untouched', () => {
  const paint = unobservedHouse('p');
  applyStreetLevelEvidence(paint, input({ wallRgb: [229, 226, 217] }), null); // #e5e2d9 = painted-white
  assert.equal(paint.brick.value.painted, true);
  assert.equal(paint.brick.value.colourHex, '#e5e2d9');

  const none = unobservedHouse('p');
  const out = applyStreetLevelEvidence(none, input({ wallRgb: null }), null);
  assert.equal(none.brick.source, 'default');
  assert.ok(!out.applied.includes('brick'));
});

test('the observation dates by day and carries the license; an empty image url becomes null', () => {
  const house = unobservedHouse('pand-9');
  const out = applyStreetLevelEvidence(house, input({ view: view({ capturedAt: '2024-01-02T03:04:05Z', imageUrl: '' }) }), 'CC0');
  assert.equal(out.observations[0].capturedAt, '2024-01-02');
  assert.equal(out.observations[0].sourceUrl, null);
  assert.equal(out.observations[0].license, 'CC0');
  assert.equal(out.observations[0].pandId, 'pand-9');
});

test('wallMaterialOf: a defaulted record resolves to the default brick; a measured colour to its named material', () => {
  assert.deepEqual(wallMaterialOf(unobservedHouse('p')), { id: 'brick-red-brown', source: 'default' });
  const house = unobservedHouse('p');
  applyStreetLevelEvidence(house, input({ wallRgb: [156, 75, 57] }), null);
  assert.deepEqual(wallMaterialOf(house), { id: 'brick-red', source: 'streetlevel-measured' });
  const painted = unobservedHouse('p');
  applyStreetLevelEvidence(painted, input({ wallRgb: [229, 226, 217] }), null); // #e5e2d9
  assert.deepEqual(wallMaterialOf(painted), { id: 'painted-white', source: 'streetlevel-measured' });
});
