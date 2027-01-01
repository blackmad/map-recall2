import test from 'node:test';
import assert from 'node:assert/strict';
import { FlatTops, type Point2 } from './coplanarSurfaces.js';
import { SegmentGrid } from './streetFronts.js';
import { withRoofParts } from './roofPartsMesh.js';

const dice = (seed: number) => () => { seed = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x6d2b79f5 | 0; return (seed >>> 1) / 2 ** 31; };

test('the grid lists each segment near a box once, and a ray finds the nearest of all segments', () => {
  const r = dice(7), segs: number[] = [], owners: number[] = [];
  for (let i = 0; i < 400; i++) { const x = r() * 300 - 150, y = r() * 300 - 150; segs.push(x, y, x + r() * 80 - 40, y + r() * 80 - 40); owners.push(i % 9); }
  const grid = new SegmentGrid(segs, 25, owners), whole = new SegmentGrid(segs, 1e6, owners);
  for (let i = 0; i < 200; i++) {
    const x = r() * 300 - 150, y = r() * 300 - 150, a = r() * 7, near = grid.near(x - 30, y - 5, x + 30, y + 5);
    assert.equal(new Set(near).size, near.length);
    for (let s = 0; s < 400; s++) if (Math.max(segs[s * 4], segs[s * 4 + 2]) >= x - 30 && Math.min(segs[s * 4], segs[s * 4 + 2]) <= x + 30 && Math.max(segs[s * 4 + 1], segs[s * 4 + 3]) >= y - 5 && Math.min(segs[s * 4 + 1], segs[s * 4 + 3]) <= y + 5) assert.ok(near.includes(s));
    assert.equal(grid.firstHit(x, y, Math.cos(a), Math.sin(a), 70, i % 9), whole.firstHit(x, y, Math.cos(a), Math.sin(a), 70, i % 9));
  }
});

test('flat tops: those at one height whose boxes overlap, each once', () => {
  const r = dice(3), tops = new FlatTops(), all: { z: number; tri: Point2[]; box: number[] }[] = [];
  for (let i = 0; i < 300; i++) {
    const x = r() * 200 - 100, y = r() * 200 - 100, z = 9 + Math.floor(r() * 6) * 0.0015, box = [x, y, x + r() * 60, y + r() * 60], tri: Point2[] = [[i, i], [i, 0], [0, i]];
    const want = all.filter(o => Math.abs(o.z - z) <= 0.002 && box[0] < o.box[2] && box[2] > o.box[0] && box[1] < o.box[3] && box[3] > o.box[1]).map(o => o.tri);
    const got = tops.over(z, box).map(o => o.tri);
    assert.equal(got.length, want.length);
    assert.deepEqual(new Set(got), new Set(want));
    tops.add(z, tri, box); all.push({ z, tri, box });
  }
});

test('a building without parts is handed back as it is', () => {
  const b = { id: 'x' } as unknown as Parameters<typeof withRoofParts>[0];
  assert.deepEqual(withRoofParts(b, undefined), [b]);
});
