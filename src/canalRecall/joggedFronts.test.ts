import test from 'node:test';
import assert from 'node:assert/strict';
import { straightenJoggedPolygons, straightenJoggedRing } from './joggedFronts.ts';
import { fitRect, planOnOutline, roofTrianglesForOutline, type RoofPlan } from './roofMesh.ts';

type P = [number, number];
/** A 5.5 x 12 m house whose front (y = 0) is filed as pieces that step 13 cm out and back, as Prinsengracht 126's is. */
const jogged: P[] = [[0, 0], [1.9, 0], [1.9, -0.13], [2.8, -0.13], [2.8, 0], [4.4, 0], [4.4, -0.13], [5.2, -0.13], [5.2, 0], [5.5, 0], [5.5, 12], [0, 12], [0, 0]];
const deg = (r: P[]) => [[r.map(([x, y]) => [4.88 + x / 67950, 52.376 + y / 111320])]];

test('a front filed as short stepped pieces draws as one straight wall, its corners kept', () => {
  const out = straightenJoggedRing(jogged);
  assert.equal(out.length, 5);
  for (const corner of [[0, 0], [5.5, 0], [5.5, 12], [0, 12]]) assert.ok(out.some(p => p[0] === corner[0] && p[1] === corner[1]), `${corner}`);
});

test('where the ring starts makes no difference', () => {
  const open = jogged.slice(0, -1);
  for (let s = 0; s < open.length; s++) {
    const turned = [...open.slice(s), ...open.slice(0, s)];
    assert.equal(straightenJoggedRing([...turned, turned[0]]).length, 5, `start ${s}`);
  }
});

test('a front with a piece wide enough for a window, a deep step and a single step stay as filed', () => {
  const wide: P[] = [[0, 0], [2.6, 0], [2.6, -0.13], [5.3, -0.13], [5.3, 0], [8, 0], [8, 12], [0, 12], [0, 0]];
  assert.equal(straightenJoggedRing(wide), wide);
  const deep = jogged.map(([x, y]): P => [x, y < 0 ? -0.5 : y]);
  assert.equal(straightenJoggedRing(deep), deep);
  const one: P[] = [[0, 0], [1.9, 0], [3.7, 0.1], [5.5, 0], [5.5, 12], [0, 12], [0, 0]];
  assert.equal(straightenJoggedRing(one), one);
});

test('a front a neighbour stands against stays as filed; untouched points are the same numbers', () => {
  const a = deg(jogged), against = deg([[0, -0.13], [5.5, -0.13], [5.5, -9], [0, -9], [0, -0.13]]), beside = deg([[5.5, 0], [11, 0], [11, 12], [5.5, 12], [5.5, 0]]);
  assert.equal(straightenJoggedPolygons(a, () => [against]), a);
  const out = straightenJoggedPolygons(a, () => [beside]);
  assert.equal(out[0][0].length, 5);
  assert.ok(out[0][0].every(p => a[0][0].includes(p)));
});

test('the roof stays on the house whichever point of the front the outline starts at', () => {
  const kx = 111_320 * Math.cos(52.376 * Math.PI / 180), origin = { lng: 4.88, lat: 52.376 }, dims = { bayM: 2, storeyM: 3, cellM: 4 };
  const open = jogged.slice(0, -1);
  for (let s = 0; s < open.length; s++) {
    const turned = [...open.slice(s), ...open.slice(0, s), open[s]], filed = [[turned.map(([x, y]) => [4.88 + x / kx, 52.376 + y / 110_540])]];
    const drawn = straightenJoggedPolygons(filed), base: RoofPlan = { kind: 'gable', gable: 'cornice', riseM: 2, dormers: false, material: 'slate', tone: 0.3, seed: 'x', accents: true };
    const plan: RoofPlan = { ...base, clipToOutline: true, pieces: [{ rect: fitRect(turned.map(([x, y]): P => [x - turned[0][0], y - turned[0][1]]))!, plan: base }] };
    const xs = roofTrianglesForOutline(drawn[0][0], origin, planOnOutline(plan, filed[0][0][0], drawn[0][0][0]), 10, dims, kx).flatMap(t => t.p.map(q => q[1]));
    assert.ok(xs.length && Math.min(...xs) < 0.2 && Math.max(...xs) > 11.8, `start ${s}: the roof runs from ${Math.min(...xs)} to ${Math.max(...xs)}`);
  }
});
