import assert from 'node:assert/strict';
import { test } from 'node:test';
import { codeKey, runtimeImports } from '../gate/derived.ts';
import { abutterGeometry, footprintHull, WALL_PROBES_M } from '../../src/canalRecall/landmarks/landmarkAbutters.ts';
import { ringsFootprint, unsuppressedUnder, type Ring, type TileBuilding } from '../../src/canalRecall/landmarks/osmUnderModels.ts';
import { ABUTTER_CODE, ABUTTER_DATA, SEARCH_MARGIN_M } from './landmarkAbutterCandidates.ts';
import { FOOTPRINT_CODE, FOOTPRINT_DATA, UNDER_CODE, touching } from './placedFootprints.ts';

// The landmark audits remember each model's result by the values it was computed from and by the text of the code
// that computes it (scripts/gate/derived.ts). A module that code imports must therefore be one of two things: code,
// inside the key, or data whose values go into each key. A new import is neither until someone says which, and
// this test fails until they do.
const HELPER = 'scripts/gate/derived.ts';

for (const [name, code, data] of [
  ['model footprints', FOOTPRINT_CODE, FOOTPRINT_DATA],
  ['check:osm-under-models', UNDER_CODE, FOOTPRINT_DATA],
  ['check:landmark-abutters', ABUTTER_CODE, [...FOOTPRINT_DATA, ...ABUTTER_DATA]],
] as const) {
  test(`${name}: every module the remembered computation imports is in its code key, or is named as data`, () => {
    const covered = new Set(codeKey(code).files);
    for (const file of code.files) {
      for (const imported of runtimeImports(file)) {
        const isData = data.some(entry => imported.replace(/\.[cm]?[jt]sx?$/, '') === entry);
        assert.ok(covered.has(imported) || isData || imported === HELPER, `${file} imports ${imported}: add it to the code key (it computes) or to the data list (its values are in every key)`);
      }
    }
    // The key stays narrow: a model list or a building recipe inside it would forget every result on every merge.
    assert.ok(covered.size <= 16, `the code key covers ${covered.size} files: ${[...covered].join(', ')}`);
    for (const file of covered) assert.doesNotMatch(file, /(?:manualModels|signatureModels|placedModels|ordinaryModels|ordinaryChunks)\.ts$|Catalogue|\.gen\.ts$/, `${file} is a model list, not code`);
  });
}

// A model's key holds the buildings whose box touches its (grown) bounds, not every building of the tiles the
// audits hand to their tests. That is sound only while a building clear of the bounds cannot change a result.
// These pin that on the real tests, so a change to their reach fails here and not as a stale remembered verdict.
const M = 1 / 111_320; // a metre of latitude, in degrees
const square = (lng: number, lat: number, sideM: number): Ring => { const d = sideM * M; return [[lng, lat], [lng + d * 1.64, lat], [lng + d * 1.64, lat + d], [lng, lat + d], [lng, lat]]; };
const building = (id: string, ring: Ring): TileBuilding => ({ id, height: 9, rings: [ring] });
const model = ringsFootprint([square(4.9, 52.37, 30)]);
const b = model.bounds;
const grown = (m: number) => ({ w: b.w - m * M * 1.64, e: b.e + m * M * 1.64, s: b.s - m * M, n: b.n + m * M });

test('touching: the buildings whose box meets the bounds, whatever else the tile holds', () => {
  const inside = building('inside', square(4.9 + 5 * M, 52.37 + 5 * M, 8));
  const across = building('across the edge', square(b.e - 2 * M, 52.37 + 5 * M, 8));
  const far = building('far', square(b.e + 40 * M, 52.37, 8));
  const split: TileBuilding = { id: 'two rings, one near', height: 5, rings: [square(b.e + 60 * M, 52.37, 8), square(4.9 + 10 * M, 52.37 + 10 * M, 4)] };
  assert.deepEqual(touching([inside, across, far, split], b).map(found => found.id), ['inside', 'across the edge', 'two rings, one near']);
});

test('a building clear of the bounds is never under a model, so leaving it out of the key cannot change the hits', () => {
  const near = [building('inside', square(4.9 + 5 * M, 52.37 + 5 * M, 8)), building('half in', square(b.e - 6 * M * 1.64, 52.37 + 5 * M, 8))];
  const beyond = [1, 5, 50, 400].flatMap(m => [building(`east ${m}`, square(b.e + m * M * 1.64, 52.37, 12)), building(`north ${m}`, square(4.9, b.n + m * M, 12)), building(`south-west ${m}`, square(b.w - (m + 12) * M * 1.64, b.s - (m + 12) * M, 12))]);
  assert.deepEqual(touching([...near, ...beyond], b).map(found => found.id), ['inside', 'half in']);
  assert.deepEqual(unsuppressedUnder(model, [...near, ...beyond], new Set()), unsuppressedUnder(model, near, new Set()));
  assert.deepEqual(unsuppressedUnder(model, beyond, new Set()), []);
});

test('a building clear of the bounds grown by the search margin is in no abutter category', () => {
  assert.ok(Math.max(...WALL_PROBES_M) <= SEARCH_MARGIN_M, 'the longest wall probe is inside the search margin');
  const hull = footprintHull(model);
  const wide = grown(SEARCH_MARGIN_M);
  for (const m of [SEARCH_MARGIN_M + 0.5, 10, 80]) {
    for (const ring of [square(b.e + m * M * 1.64, 52.37, 12), square(4.9, b.n + m * M, 12), square(b.w - (m + 12) * M * 1.64, 52.37 + 3 * M, 12)]) {
      assert.deepEqual(touching([building('x', ring)], wide), [], `${m} m away is outside the key`);
      assert.deepEqual(abutterGeometry([ring], model, hull).categories, [], `${m} m away has no category`);
    }
  }
  // And one that stands against the wall is both in the key and a candidate: the test above is not vacuous.
  const against = square(b.e + 0.2 * M * 1.64, 52.37 + 5 * M, 10);
  assert.equal(touching([building('against', against)], wide).length, 1);
  assert.deepEqual(abutterGeometry([against], model, hull).categories, ['wall']);
});
