import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyMesh, vertex, type MeshArrays } from './drape.js';
import { inWay, pillarMesh, packOutline, placePillars, undersides, unpackOutline, PILLAR_FOOT_M, PILLAR_HEAD_M } from './viaductPillars.js';
import type { Vec2 } from './surface.js';

/** A slab over 20 by 10 m, `under` its underside, rising `rise` over its length; the top face looks up. */
function slab(under: number, rise = 0): MeshArrays {
  const m = emptyMesh(true);
  for (const [z, down] of [[under, true], [under + 1, false]] as const) {
    const v = ([[0, 0], [20, 0], [20, 10], [0, 10]] as Vec2[]).map(([x, y]) => vertex(m, x, y, z + rise * x / 20));
    m.indices.push(...(down ? [v[0], v[2], v[1], v[0], v[3], v[2]] : [v[0], v[1], v[2], v[0], v[2], v[3]]));
  }
  return m;
}
const same = (p: Vec2): Vec2 => p;
const square = (x: number, y: number, h = 0.5) => [x - h, y - h, x - h, y + h, x + h, y + h, x + h, y - h];
const zs = (m: MeshArrays) => m.positions.filter((_, i) => i % 3 === 2);

test('the underside is the face that looks down, not the road on top', () => {
  assert.deepEqual(undersides(slab(5))(11, 5), [5]);
  assert.deepEqual(undersides(slab(5))(25, 5), []);
});

test('a pillar runs from under the ground into the underside of a sloping deck', () => {
  const { mesh, drawn } = pillarMesh(placePillars([square(10, 5)], same), undersides(slab(5, 2)), () => 1);
  assert.equal(drawn.length, 1);
  assert.equal(Math.min(...zs(mesh)), 1 - PILLAR_FOOT_M);
  assert.ok(Math.abs(Math.max(...zs(mesh)) - (5 + 2 * 10.5 / 20 + PILLAR_HEAD_M)) < 1e-6);
});

test('its walls look outwards, whichever way the survey drew the outline', () => {
  for (const g of [square(10, 5), [9.5, 4.5, 10.5, 4.5, 10.5, 5.5, 9.5, 5.5]]) {
    const { mesh: { positions: p, indices } } = pillarMesh(placePillars([g], same), undersides(slab(5)), () => 0);
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map(k => 3 * indices[i + k]);
      const nx = (p[b + 1] - p[a + 1]) * (p[c + 2] - p[a + 2]) - (p[b + 2] - p[a + 2]) * (p[c + 1] - p[a + 1]), ny = (p[b + 2] - p[a + 2]) * (p[c] - p[a]) - (p[b] - p[a]) * (p[c + 2] - p[a + 2]);
      assert.ok(nx * ((p[a] + p[b] + p[c]) / 3 - 10) + ny * ((p[a + 1] + p[b + 1] + p[c + 1]) / 3 - 5) > 0);
    }
  }
});

test('nothing where no deck is over it, nor under one that lies on the ground', () => {
  assert.equal(pillarMesh(placePillars([square(30, 5)], same), undersides(slab(5)), () => 0).drawn.length, 0);
  assert.equal(pillarMesh(placePillars([square(10, 5)], same), undersides(slab(0.5)), () => 0).drawn.length, 0);
});

test('under two decks it ends at the lower one', () => {
  const low = undersides(slab(4)), high = undersides(slab(9));
  const { mesh } = pillarMesh(placePillars([square(10, 5)], same), (x, y) => [...low(x, y), ...high(x, y)], () => 0);
  assert.equal(Math.max(...zs(mesh)), 4 + PILLAR_HEAD_M);
});

test('one that stands half out past the deck has a head to see', () => {
  const inside = pillarMesh(placePillars([square(10, 5)], same), undersides(slab(5)), () => 0).mesh, edge = pillarMesh(placePillars([square(10, 0.2)], same), undersides(slab(5)), () => 0).mesh;
  assert.equal(inside.indices.length, 24); assert.equal(edge.indices.length, 30);
});

test('an outline comes back from the extract as it went in', () => {
  const flat = [4.9, 52.3, 4.9000123, 52.3, 4.9000123, 52.3000045];
  assert.deepEqual(unpackOutline(packOutline(flat)), flat);
});

test('a pillar in a path is told from one beside it, by its whole outline', () => {
  const path: Vec2[][] = [[[0, 0], [10, 0], [10, 10]]], at = (g: number[]) => inWay(path, placePillars([g], same)[0]);
  assert.ok(at(square(5, 1.1))); assert.ok(at(square(10.3, 9)));
  assert.ok(!at(square(5, 1.3))); assert.ok(!at(square(11.3, 5)));
  // A wall of 6 m that the path runs through, 2 m from its middle; and a path that lies wholly inside a pillar.
  assert.ok(at([4.8, -1, 4.8, 5, 5.2, 5, 5.2, -1]));
  assert.ok(inWay([[[4.9, 5], [5.1, 5]]], placePillars([square(5, 5, 2)], same)[0]));
});
