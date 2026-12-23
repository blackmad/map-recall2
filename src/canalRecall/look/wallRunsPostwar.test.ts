// Runs (`?wallRuns=1`) leave every post-1945 pand as today: its wall comes from the modern vocabulary / contemporary
// family / post-war kit, never a run draw, so neither its family nor its tone may move under the flag, in a run or not.
// Pre-1945 pands in no run are byte-identical too. Regression for the postwar-row pose (Theodorus Dobbestraat 1953 blocks
// and their 14–19 m² garages, which changed tone by up to 12 % under the flag before the fix).
import '../testing/wallSurfaceOff.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { meshBuildingFor, type Feature } from '../threeBuildingFeatures.js';
import { decorateFacade } from '../genericFacades.js';
import { decorateBuildingFeature } from '../buildingTilesBrowser.js';
import { resetWallRunsFlag } from './wallFamilies.ts';

const AT: readonly [number, number] = [4.833002, 52.379227];
const kx = 111320 * Math.cos(AT[1] * Math.PI / 180), ky = 110540;
const ll = (x: number, y: number): [number, number] => [AT[0] + x / kx, AT[1] + y / ky];

/** One synthetic pand: a footprint w x d metres at offset (x, y), with BAG-like year, height and use. */
function pand(i: number, year: number | null, heightM: number, w: number, d: number, buildingType: string | null, run: string | null): Feature {
  const x = (i % 20) * 14, y = Math.floor(i / 20) * 30;
  const properties: Record<string, unknown> = { id: `NL.IMBAG.Pand.03631000120${String(60000 + i).padStart(5, '0')}`, height: heightM, minHeight: 0 };
  if (year !== null) properties.constructionYear = year;
  if (buildingType) properties.buildingType = buildingType;
  if (run) properties.wallRun = run;
  const f = { type: 'Feature', geometry: { type: 'Polygon', coordinates: [[ll(x, y), ll(x + w, y), ll(x + w, y + d), ll(x, y + d), ll(x, y)]] }, properties };
  return decorateFacade(decorateBuildingFeature(f as never, new Map()) as never) as Feature;
}

/** The sample: every post-war year band x a garage, a low block, a gallery block and a tower, each with and without a run stamp. */
function sample(): Array<{ f: Feature; year: number | null; run: boolean }> {
  const out: Array<{ f: Feature; year: number | null; run: boolean }> = [];
  const shapes: Array<[number, number, number, string | null]> = [[2.6, 3, 5, null], [3.5, 4, 5, null], [8.4, 12, 16, 'woonfunctie'], [15, 10, 9, 'woonfunctie'], [30, 20, 20, 'kantoorfunctie']];
  let i = 0;
  for (let year = 1945; year <= 2023; year += 3) for (const [h, w, d, use] of shapes) for (const run of [null, `run${year}`]) {
    out.push({ f: pand(i++, year, h, w, d, use, run), year, run: !!run });
  }
  return out;
}

const mesh = (f: Feature) => JSON.stringify(meshBuildingFor(f, 'photo'));

test('post-1945 pands, in a run or not, draw byte-identically with ?wallRuns on and off', () => {
  const pands = sample();
  assert.ok(pands.length > 250);
  resetWallRunsFlag(false); const off = pands.map(p => mesh(p.f));
  resetWallRunsFlag(true); const on = pands.map(p => mesh(p.f));
  resetWallRunsFlag();
  const changed = pands.filter((_, k) => off[k] !== on[k]).map(p => `${p.year}${p.run ? ' (run)' : ''}`);
  assert.deepEqual(changed, []);
  for (const s of on) assert.ok(!s.includes('"wallRun"'), 'no post-war pand carries the run tone');
});

test('pre-1945 pands in no run draw byte-identically; in a run they take the run (the test is not vacuous)', () => {
  const years = [1620, 1700, 1780, 1850, 1870, 1890, 1905, 1920, 1930, 1940, 1944];
  const solo = years.map((y, i) => pand(500 + i, y, 12, 6, 10, 'woonfunctie', null));
  const inRun = years.map((y, i) => pand(600 + i, y, 12, 6, 10, 'woonfunctie', 'run:test'));
  // The brick refit draws a house in no run as a run of one (look/wallFit.ts), so this holds for `?wallFit=0`.
  const w = globalThis as { __canalRecallWallFit?: boolean };
  w.__canalRecallWallFit = false;
  resetWallRunsFlag(false); const off = solo.map(mesh), offRun = inRun.map(mesh);
  resetWallRunsFlag(true); const on = solo.map(mesh), onRun = inRun.map(mesh);
  resetWallRunsFlag();
  delete w.__canalRecallWallFit;
  assert.deepEqual(on, off);
  assert.ok(onRun.filter((s, k) => s !== offRun[k] && s.includes('"wallRun":"run:test"')).length >= years.length - 1,
    'a pre-1945 pand with a run stamp takes the run seed under the flag');
});

test('a house with its own spec wall keeps drawing it in a run, byte-identically', () => {
  const years = [1700, 1880, 1905, 1930];
  const spec = years.map((y, i) => { const f = pand(700 + i, y, 12, 6, 10, 'woonfunctie', 'run:test'); (f.properties as Record<string, unknown>).specRecipe = { wallHex: '#7a4535' }; return f; });
  resetWallRunsFlag(false); const off = spec.map(mesh);
  resetWallRunsFlag(true); const on = spec.map(mesh);
  resetWallRunsFlag();
  assert.deepEqual(on, off);
});

test("a run's measured wall reaches the mesher in the tiles' encoding (#rrggbb:<family index>)", () => {
  const withIdx = pand(800, 1902, 12, 6, 10, 'woonfunctie', 'run:measured'), bare = pand(800, 1902, 12, 6, 10, 'woonfunctie', 'run:measured'), none = pand(800, 1902, 12, 6, 10, 'woonfunctie', 'run:measured');
  (withIdx.properties as Record<string, unknown>).wallRunHex = '#5f5141:2';
  (bare.properties as Record<string, unknown>).wallRunHex = '#5f5141';
  resetWallRunsFlag(true);
  const [a, b, c] = [withIdx, bare, none].map(f => meshBuildingFor(f, 'photo')!.wallHex);
  resetWallRunsFlag();
  assert.equal(a, b);
  assert.notEqual(a, c, 'the measured wall replaces the run draw');
});
