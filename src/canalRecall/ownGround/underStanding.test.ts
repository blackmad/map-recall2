import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptyMesh, vertex, type MeshArrays } from './drape.js';
import { cutAbove, fallsAway, MEET_M, meetDecks, onRailway } from './underStanding.js';

/** A slope of 10 by 4 m that rises 0.4 m a metre along x, in two triangles. */
const slope = (colours = false): MeshArrays => {
  const m = emptyMesh(colours);
  for (const [x, y] of [[0, 0], [10, 0], [10, 4], [0, 4]]) vertex(m, x, y, 0.4 * x, colours ? [x / 10, 0, 0] : undefined);
  m.indices.push(0, 1, 2, 0, 2, 3);
  return m;
};
const area = (m: MeshArrays) => { let a = 0; const p = m.positions; for (let t = 0; t < m.indices.length; t += 3) { const [i, j, k] = [0, 1, 2].map(e => m.indices[t + e] * 3); a += ((p[j] - p[i]) * (p[k + 1] - p[i + 1]) - (p[k] - p[i]) * (p[j + 1] - p[i + 1])) / 2; } return a; };

test('cutAbove: a slope under a flat deck ends in a straight line where it reaches it', () => {
  const { mesh, cutM2 } = cutAbove(slope(), () => 2);
  assert.ok(Math.abs(area(mesh) - 20) < 1e-6, `${area(mesh)} m2 left`);
  assert.ok(Math.abs(cutM2 - 20) < 1e-6);
  for (let i = 2; i < mesh.positions.length; i += 3) assert.ok(mesh.positions[i] <= 2 + 1e-9);
});

test('cutAbove: nothing goes where there is no deck', () => {
  const { mesh, cutM2 } = cutAbove(slope(), () => NaN);
  assert.equal(cutM2, 0);
  assert.ok(Math.abs(area(mesh) - 40) < 1e-6);
});

test('cutAbove: colours follow', () => {
  const { mesh } = cutAbove(slope(true), () => 2);
  assert.equal(mesh.colors!.length, mesh.positions.length);
  for (let v = 0; v < mesh.positions.length / 3; v++) assert.ok(Math.abs(mesh.colors![v * 3] - mesh.positions[v * 3] / 10) < 1e-6);
});

test('onRailway: a path between two tracks of a bridge, on no deck of its own', () => {
  const rail = (y: number, bridge = true) => ({ kind: 'rail' as const, bridge, service: false, points: [[0, y], [100, y]] as [number, number][] });
  const strip = [10, 1, 60, 1, 60, 2, 10, 2], tris = [0, 1, 2, 0, 2, 3], none = () => false;
  const all = () => true;
  assert.equal(onRailway([rail(0), rail(4)])(strip, tris, none, all), true);
  assert.equal(onRailway([rail(0, false)])(strip, tris, none, all), false, 'a track on the ground');
  assert.equal(onRailway([rail(20)])(strip, tris, none, all), false, 'a bridge further off');
  assert.equal(onRailway([rail(0)])(strip, tris, none, none), false, 'over land');
  assert.equal(onRailway([rail(0)])(strip, tris, () => true, all), false, 'a road deck carries it');
});

const deckRing: [number, number][] = [[0, 0], [20, 0], [20, 6], [0, 6]];

test('meetDecks: the street rises to the deck it runs on to, and stays put at a wall', () => {
  const at = (deckZ: number) => meetDecks(() => 1, () => [0], () => [deckRing], () => deckZ);
  const z = at(1.2);
  assert.ok(Math.abs(z(0, 3) - 1.2) < 1e-9 && Math.abs(z(-MEET_M / 2, 3) - 1.1) < 1e-9 && z(-MEET_M, 3) === 1);
  assert.equal(at(3)(0, 3), 1, 'a wall');
  assert.equal(at(0.9)(0, 3), 1, 'a deck that lies lower');
  assert.equal(at(NaN)(0, 3), 1, 'nothing carries the deck there');
});

test('fallsAway: a deck polygon that drops at its end has a pit, a ramp has none', () => {
  const inside = (x: number, y: number) => x > 0 && x < 20 && y > 0 && y < 6;
  assert.equal(fallsAway(x => (x < 1.5 ? 0 : 1), inside, [deckRing]), true);
  assert.equal(fallsAway(x => 0.1 * x, inside, [deckRing]), false);
  assert.equal(fallsAway(() => NaN, inside, [deckRing]), false, 'nothing carries it');
});
