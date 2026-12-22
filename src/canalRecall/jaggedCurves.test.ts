import test from 'node:test';
import assert from 'node:assert/strict';
import { drawnOutline } from './threeBuildingFeatures.ts';
import { arcForChain, JAG_MAX_OFF_M, ringCrossesItself, smoothJaggedPolygons, smoothJaggedRing } from './jaggedCurves.ts';

type P = [number, number];
/** A 12 x 10 m block whose south-east corner is a quarter circle of radius 4 m, filed as a zigzag of `jag` metres. */
const block = (jag: number, r = 4): P[] => {
  const arc: P[] = Array.from({ length: 15 }, (_, i) => { const a = -Math.PI / 2 + Math.PI / 2 * i / 14, q = r + (i > 0 && i < 14 ? (i % 2 ? jag : -jag) : 0); return [12 - r + Math.cos(a) * q, r + Math.sin(a) * q]; });
  return [[0, 0], ...arc, [12, 10], [0, 10], [0, 0]];
};
const turns = (ring: readonly (readonly [number, number])[]) => ring.slice(0, -2).map((p, i) => { const q = ring[i + 1], s = ring[i + 2]; return Math.atan2((q[0] - p[0]) * (s[1] - q[1]) - (q[1] - p[1]) * (s[0] - q[0]), (q[0] - p[0]) * (s[0] - q[0]) + (q[1] - p[1]) * (s[1] - q[1])) * 180 / Math.PI; });

test('a zigzag round corner becomes an arc whose joints turn one way, under the run limit', () => {
  const raw = block(0.18), out = smoothJaggedRing(raw);
  assert.ok(turns(raw).some(t => t < -5));
  assert.ok(turns(out).every(t => t > -5 && t < 95));
  assert.ok(turns(out).filter(t => t > 5 && t < 25).length >= 4);
  for (const p of [[0, 0], [12, 10], [0, 10], [8, 0], [12, 4]]) assert.ok(out.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-9), `${p} kept`);
  for (const p of out) assert.ok(Math.min(...raw.map(q => Math.hypot(p[0] - q[0], p[1] - q[1]))) < 1.2 + JAG_MAX_OFF_M);
});

test('a clean curve, a square block with jogs and a small canted bay stay as filed', () => {
  const clean = block(0);
  assert.equal(smoothJaggedRing(clean), clean);
  const jogs: P[] = [[0, 0], [5, 0], [5, 0.4], [6, 0.4], [6, 0], [7, 0], [7, 0.4], [8, 0.4], [8, 0], [12, 0], [12, 10], [0, 10], [0, 0]];
  assert.equal(smoothJaggedRing(jogs), jogs);
  // Pand 0363100012142666: a stepped bay about 3.5 m wide.
  assert.equal(arcForChain([[0, 0], [0.4, -0.1], [1.4, 0.6], [2.4, 0.3], [2.9, -0.8], [3.3, -0.9], [3.4, -0.5]]), null);
});

test('polygons in degrees: untouched points are the same numbers, untouched pands the same array', () => {
  const deg = (r: P[]) => [[r.map(([x, y]) => [4.85 + x / 67950, 52.37 + y / 111320])]];
  const a = deg(block(0.18)), out = smoothJaggedPolygons(a);
  assert.notEqual(out, a);
  assert.ok(out[0][0].some(p => p[0] === a[0][0][16][0] && p[1] === a[0][0][16][1]));
  const b = deg(block(0));
  assert.equal(smoothJaggedPolygons(b), b);
});

test('a corner a neighbour stands on stays as filed, so no gap opens in the party wall', () => {
  const deg = (r: P[]) => [[r.map(([x, y]) => [4.85 + x / 67950, 52.37 + y / 111320])]];
  const raw = block(0.18), a = deg(raw), corner = raw.slice(1, 16).reverse();
  const touching = deg([...corner, [20, 0], [20, 4], corner[0]] as P[]), away = deg([[20, 0], [24, 0], [24, 4], [20, 0]]);
  assert.equal(smoothJaggedPolygons(a, () => [touching]), a);
  assert.notEqual(smoothJaggedPolygons(a, () => [away]), a);
});

test('a ring that crosses itself is seen, one that only touches at vertices is not', () => {
  assert.equal(ringCrossesItself([[0, 0], [4, 4], [4, 0], [0, 4], [0, 0]]), true);
  assert.equal(ringCrossesItself(block(0.18)), false);
});

test('a house a street survey names keeps its filed outline, so its surveyed front still matches', () => {
  const coordinates = [block(0.18).map(([x, y]) => [4.85 + x / 67950, 52.37 + y / 111320])];
  const f = { type: 'Feature', properties: { id: 'a', height: 12 }, geometry: { type: 'Polygon', coordinates } } as never;
  const survey = [{ id: 's', frontages: [{ buildingId: 'a', recipeIndex: 0 }] }] as never;
  assert.notDeepEqual(drawnOutline(f, []), [coordinates]);
  assert.deepEqual(drawnOutline(f, [], survey), [coordinates]);
});
