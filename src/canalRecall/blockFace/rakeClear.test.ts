/**
 * RoofIntent.rakeClear (2026-11-01, #152): a saddle pitched to a point gable's rake ran 3 cm plumb (2.1 cm square at
 * 45 degrees) under the crown wall's raking top face, a 0.5-0.8 m2 brick/roof-tile coplanar overlap per gable that the
 * GLB audit fails as zfight-tight (Retiefstraat 69C-73A, Pretoriusstraat 79-87, Paardekraalstraat 13-15,
 * Transvaalstraat 42-46). With the flag the roof stays RAKE_CLEAR_M under the rake, square to the slope. Since the
 * face-fronts audit (2026-12-12) a saddle parallel to a rake inside the band clears it without the flag; others are unchanged.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {RAKE_CLEAR_M, saddleUnderProfile} from './recipeRoof.ts';
import {validateIntent} from '../buildingRecipe/intent.ts';

// Transvaalstraat 42 (071217): a 6.2 m front, cornice 13.4 m, point gable to 16.6 m (rake about 45.6 degrees).
const W = 6.2, E = 13.4, TOP = 16.6, point: [number, number][] = [[0, E], [W / 2, TOP], [W, E]];

test('rakeClear absent: a saddle under a crown with no parallel rake keeps the 3 cm plumb margin, byte-identical', () => {
  // A low crown (rakes at 27 and 9 degrees) under a saddle at the 30 degree minimum: no rake runs with the roof.
  const low: [number, number][] = [[0, E], [1, E + 0.5], [W / 2, E + 1], [W - 1, E + 0.5], [W, E]];
  const a = saddleUnderProfile(low, W, E)!, b = saddleUnderProfile(low, W, E, {clearM: 0})!;
  assert.deepEqual(a, b);
  assert.equal(a.ridgeM, +(E + 1 - 0.03).toFixed(3));
});

test('rakeClear absent: a saddle parallel to a point gable rake clears it anyway (hooft-67-99, bilder-161259-236206)', () => {
  const tanOf = (f: {pitchDeg: number}) => Math.tan(f.pitchDeg * Math.PI / 180);
  const auto = saddleUnderProfile(point, W, E)!, forced = saddleUnderProfile(point, W, E, {clearM: RAKE_CLEAR_M})!;
  assert.deepEqual(auto, forced);
  assert.ok((TOP - auto.ridgeM) / Math.sqrt(1 + tanOf(auto) ** 2) >= RAKE_CLEAR_M - 0.001, 'square gap past the zfight-tight band');
  // Pitched off the rake (a measured pitch 4 degrees steeper): no clearance, the old plumb margin.
  const steep = saddleUnderProfile(point, W, E, {pitchDeg: 50})!;
  assert.equal(steep.ridgeM, +(TOP - 0.03).toFixed(3));
});

test('rakeClear: the saddle under a point gable keeps its pitch and drops to RAKE_CLEAR_M square to the rake', () => {
  const a = saddleUnderProfile(point, W, E, {clearM: 0})!, b = saddleUnderProfile(point, W, E, {clearM: RAKE_CLEAR_M})!;
  assert.equal(b.pitchDeg, a.pitchDeg, 'the pitch follows the rake either way');
  const tan = Math.tan(a.pitchDeg * Math.PI / 180), square = (m: number) => m / Math.sqrt(1 + tan * tan);
  // Plumb gap under the rake = TOP - ridge; square to the slope it is that times cos(pitch).
  assert.ok(square(TOP - a.ridgeM) < 0.03, `the old fit sits inside the 2-3 cm zfight-tight band (${square(TOP - a.ridgeM).toFixed(3)} m)`);
  assert.ok(square(TOP - b.ridgeM) >= RAKE_CLEAR_M - 0.001, `square gap ${square(TOP - b.ridgeM).toFixed(3)} m`);
  assert.ok(b.sideEavesM < a.sideEavesM && b.sideEavesM > E - 1, 'the side eaves drop a few cm, never past the 1 m limit');
});

test('rakeClear: a clearance already under the plumb margin changes nothing', () => {
  assert.deepEqual(saddleUnderProfile(point, W, E, {clearM: 0.01}), saddleUnderProfile(point, W, E, {clearM: 0}));
});

test('rakeClear: the intent takes true or nothing', () => {
  const base = {schemaVersion: 1, kind: 'canal-house', sources: [{id: 'strip', kind: 'street-panorama', capturedAt: '2023-01-02'}], id: 'rake-test', pandId: '0363100012071217', fronts: [{id: 'front0', street: 'Transvaalstraat', basement: 'none', cornice: 'simple', hoist: false, gable: 'point', storeys: 4, bays: 3, doorBay: 0, windows: 't-window'}], palette: {brick: '#6a4a3e', frame: 'white', door: '#3a2a24', stone: 'cream'}};
  assert.doesNotThrow(() => validateIntent({...base, roof: {material: 'red-tile', rakeClear: true}}));
  assert.throws(() => validateIntent({...base, roof: {material: 'red-tile', rakeClear: 1}}), /rakeClear/);
});
