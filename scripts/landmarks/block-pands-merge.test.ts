import {test} from 'node:test';
import assert from 'node:assert/strict';
import {clipRingAbove, mergePandShells, toRing, type PandShell, type Surf} from './block-pands-merge';

/** A flat-roofed box pand x0..x1 by 0..10 (native, anchor at RD (ax, 0)), `h` tall over its own ground. */
function box(id: string, ax: number, w: number, h: number, ground: number): PandShell {
  const r: [number, number][] = [[0, 0], [w, 0], [w, 10], [0, 10]];
  const wall = (a: number[], c: number[]): Surf => ({type: 'WallSurface', rings: [[[a[0], 0, a[1]], [c[0], 0, c[1]], [c[0], h, c[1]], [a[0], h, a[1]]]]});
  return {
    bagId: id, anchorRD: [ax, 0], groundNAP: ground, nativeRing: r,
    surfaces: [
      {type: 'GroundSurface', rings: [r.map(([x, z]) => [x, 0, z])]},
      {type: 'RoofSurface', rings: [r.map(([x, z]) => [x, h, z])]},
      ...r.map((p, k) => wall(p, r[(k + 1) % 4])),
    ],
  };
}

test('toRing and clipRingAbove', () => {
  assert.equal(toRing([[0, 0], [10, 0], [10, 10], [0, 10]], 5, 2), 2);
  const clipped = clipRingAbove([[0, 0, 0], [4, 0, 0], [4, 10, 0], [0, 10, 0]], 6);
  assert.deepEqual(clipped.map(p => p[1]).sort((a, b) => a - b), [6, 6, 10, 10]);
});

test('equal neighbours lose both party walls; a taller neighbour keeps the part above the lower roof', () => {
  const m = mergePandShells([box('a', 0, 6, 12, 0.3), box('b', 6, 6, 12, 0.3), box('c', 12, 6, 18, 0.3)], {anchorRD: [0, 0]});
  const walls = m.surfaces.filter(s => s.type === 'WallSurface');
  // 12 walls: a|b both dropped, b|c: b's dropped (c's roof is higher), c's clipped to 12..18
  assert.equal(m.stats.partyDropped, 3);
  assert.equal(m.stats.partyClipped, 1);
  assert.equal(walls.length, 9);
  const party = walls.find(w => w.rings[0].every(p => Math.abs(p[0] - 12) < 1e-6))!;
  assert.deepEqual([...new Set(party.rings[0].map(p => p[1]))].sort((a, b) => a - b), [12, 18]);
});

test('heights keep their NAP level over the median ground; wall feet sit on the datum', () => {
  const m = mergePandShells([box('a', 0, 6, 12, 0.2), box('b', 20, 6, 12, 0.4), box('c', 40, 6, 12, 0.6)], {anchorRD: [0, 0]});
  assert.equal(m.groundNAP, 0.4);
  const roofs = m.surfaces.filter(s => s.type === 'RoofSurface').map(s => s.rings[0][0][1]);
  assert.deepEqual(roofs, [11.8, 12, 12.2]);
  for (const s of m.surfaces) if (s.type !== 'RoofSurface') assert.equal(Math.min(...s.rings[0].map(p => p[1])), 0);
  // the second pand is moved 20 m east in the shared frame
  assert.equal(m.nativeRings[1][0][0], 20);
});
