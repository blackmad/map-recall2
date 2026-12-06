import assert from 'node:assert/strict';
import {test} from 'node:test';
import type {Surf} from './canal-front-kit';
import {flattenRoofs, parapetEdges, replaceWithPrisms} from './shell-prisms';

/** A 10 x 10 m block 12 m tall: four walls and a flat roof (the shell's conventions: roofs of negative plan area). */
function block(): Surf[] {
  const c = [[0, 0], [10, 0], [10, 10], [0, 10]];
  const walls = c.map((a, i) => {
    const b = c[(i + 1) % 4];
    return {type: 'WallSurface', rings: [[[a[0], 12, a[1]], [a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], 12, b[1]]]]} as Surf;
  });
  return [...walls, {type: 'RoofSurface', rings: [[[0, 12, 0], [0, 12, 10], [10, 12, 10], [10, 12, 0]]]} as Surf];
}
const area = (r: number[][]) => Math.abs(r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + p[0] * q[2] - q[0] * p[2]; }, 0) / 2);

test('no prisms: the shell comes back as is', () => {
  const s = block();
  assert.equal(replaceWithPrisms(s, []), s);
});

test('a lower prism over the west half: roof cut, walls inside dropped, riser up to the old roof', () => {
  const out = replaceWithPrisms(block(), [{ring: [[-0.5, -0.5], [4, -0.5], [4, 10.5], [-0.5, 10.5]], top: 8}]);
  const roofs = out.filter(s => s.type === 'RoofSurface');
  const old = roofs.filter(r => r.rings[0][0][1] === 12), top = roofs.filter(r => r.rings[0][0][1] === 8);
  // the old roof keeps only x 4-10
  assert.equal(old.length, 1);
  assert.ok(Math.abs(area(old[0].rings[0]) - 60) < 1e-6);
  assert.equal(top.length, 1);
  // the west wall (x 0, inside the prism) is gone
  assert.ok(!out.some(s => s.type === 'WallSurface' && s.rings[0].every(p => p[0] === 0)));
  // a riser along x 4 from 8 to 12, facing west (into the lower prism's roof)
  const riser = out.find(s => s.type === 'WallSurface' && s.rings[0].every(p => Math.abs(p[0] - 4) < 1e-9) && Math.min(...s.rings[0].map(p => p[1])) === 8);
  assert.ok(riser);
  assert.equal(Math.max(...riser!.rings[0].map(p => p[1])), 12);
  // the prism's west front stands from the ground
  assert.ok(out.some(s => s.type === 'WallSurface' && s.rings[0].every(p => Math.abs(p[0] + 0.5) < 1e-9) && Math.min(...s.rings[0].map(p => p[1])) === 0));
});

test('flattenRoofs lays a roof at its level and drops a wall that collapses onto it', () => {
  const s: Surf[] = [
    {type: 'RoofSurface', rings: [[[0, 28.6, 0], [0, 28.9, 5], [5, 28.9, 5], [5, 28.6, 0]]]} as Surf,
    {type: 'WallSurface', rings: [[[0, 28.9, 5], [0, 28.6, 5], [5, 28.6, 5], [5, 28.9, 5]]]} as Surf,
    {type: 'WallSurface', rings: [[[0, 28.6, 0], [0, 4.3, 0], [5, 4.3, 0], [5, 28.6, 0]]]} as Surf,
  ];
  const out = flattenRoofs(s, y => (y > 23 ? 29.1 : y));
  assert.equal(out.length, 2);
  assert.ok(out[0].rings[0].every(p => p[1] === 29.1));
  assert.deepEqual(out[1].rings[0].map(p => p[1]), [29.1, 4.3, 4.3, 29.1]);
});

test('parapetEdges finds the roof-edge tops of a block', () => {
  const e = parapetEdges(block());
  assert.equal(e.length, 4);
  assert.ok(e.every(x => x.y === 12));
});
