import assert from 'node:assert/strict';
import test from 'node:test';
import type * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {anchors, archMouth, cantedBalcony, lijst, oriel, ovalLight, photoGrid, puiPosts, windowRail} from './canal-house';
import type {FR} from './modern-front-kit';

/** A front along x, facing +z; every part's box, and how many edges the whole drawing leaves open. */
const F = {f: {origin: [0, 0], tangent: [1, 0], n: [0, 1]}, len: 6} as unknown as FR;
type Part = {c: string; lo: number[]; hi: number[]};
const openEdges = (ps: Part[] & {edges?: Map<string, number>}) => [...ps.edges!.values()].filter(x => x !== 0).length;
function drawn(draw: (b: BuildingTools) => void): Part[] {
  const n = new Map<string, number>(), parts = Object.assign([] as Part[], {edges: n});
  draw({add: (g: T.BufferGeometry, c: string) => {
    const p = (g.index ? g.toNonIndexed() : g).getAttribute('position'), v = Array.from({length: p.count}, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]);
    const key = (q: number[]) => q.map(x => Math.round(x * 1e4)).join(',');
    for (let i = 0; i < v.length; i += 3) for (let k = 0; k < 3; k++) {
      const a = key(v[i + k]), z = key(v[i + (k + 1) % 3]);
      if (a !== z) { n.set(`${a}|${z}`, (n.get(`${a}|${z}`) ?? 0) + 1); n.set(`${z}|${a}`, (n.get(`${z}|${a}`) ?? 0) - 1); }
    }
    parts.push({c, lo: [0, 1, 2].map(k => Math.min(...v.map(q => q[k]))), hi: [0, 1, 2].map(k => Math.max(...v.map(q => q[k])))});
  }} as unknown as BuildingTools);
  return parts;
}
const box = (ps: Part[]) => ({lo: [0, 1, 2].map(k => Math.min(...ps.map(p => p.lo[k]))), hi: [0, 1, 2].map(k => Math.max(...ps.map(p => p.hi[k])))});
const near = (a: number, b: number, e = 0.02) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);

test('every part of a front is made of closed solids that stay on the street side of the wall', () => {
  const parts: Record<string, Part[]> = {
    lijst: drawn(b => lijst(b, F, {y: [10, 10.6, 11], dentils: 0.3, consoles: [0.5, 5.5]}, 'stone')),
    posts: drawn(b => puiPosts(b, F, [[0.2, 0.3]], 0, 3, 'stone')),
    anchors: drawn(b => anchors(b, F, [[1, 5]], 'gold')),
    rail: drawn(b => windowRail(b, F, 3, 1.2, 5, 0.8, 'gold', {rings: true})),
    balcony: drawn(b => cantedBalcony(b, F, 3, 2.4, 5, 0.9, {slab: 'stone', rail: 'gold'})),
    oriel: drawn(b => oriel(b, F, 3, 2.2, [5, 7], 0.8, {wood: 'stone', frame: 'frame', dark: 'dark'})),
    arch: drawn(b => archMouth(b, F, 3, 0.1, 2.3, 0.7, {ring: 'brick', dark: 'dark'})),
    oval: drawn(b => ovalLight(b, F, 3, 9, {stone: 'stone', dark: 'dark'})),
  };
  for (const [name, ps] of Object.entries(parts)) {
    assert.ok(ps.length, `${name} drew nothing`);
    assert.equal(openEdges(ps), 0, `${name}: open edges`);
    assert.ok(box(ps).lo[2] > -0.05, `${name} reaches into the wall: ${box(ps).lo[2]}`);
  }
});
test('a lijst runs over the whole front, or the stretch it is given, from its frieze to its crown', () => {
  const all = box(drawn(b => lijst(b, F, {y: [10, 10.6, 11], proj: 0.5}, 'stone')));
  near(all.lo[0], 0, 0.6); near(all.hi[0], 6, 0.6); near(all.lo[1], 10); near(all.hi[1], 11); near(all.hi[2], 0.5, 0.06);
  const part = box(drawn(b => lijst(b, F, {y: [10, 10.6, 11], t: [1, 3]}, 'stone')));
  assert.ok(part.lo[0] > 0.4 && part.hi[0] < 3.6);
});
test('a balcony stands out as far as asked, its rail above the slab and its brackets below', () => {
  const ps = drawn(b => cantedBalcony(b, F, 3, 2.4, 5, 0.9, {slab: 'stone', rail: 'gold'}, {h: 1, foot: 0.4})), slab = box(ps.filter(p => p.c === 'stone')), rail = box(ps.filter(p => p.c === 'gold'));
  near(slab.hi[1], 5); near(slab.lo[1], 5 - 0.24 - 0.4); near(slab.hi[2], 0.9); near(slab.lo[0], 1.8); near(slab.hi[0], 4.2);
  assert.ok(rail.lo[1] >= 5 - 1e-6 && rail.hi[1] < 6.1 && rail.hi[2] <= 0.95);
});
test('an oriel hides its glass behind its posts and keeps its lights between breast and lid', () => {
  const ps = drawn(b => oriel(b, F, 3, 2.2, [5, 7], 0.8, {wood: 'stone', frame: 'frame', dark: 'dark'}, {breast: 0.6, n: 3})), glass = box(ps.filter(p => p.c === 'dark')), posts = ps.filter(p => p.c === 'frame' && p.hi[1] - p.lo[1] > 1.5);
  near(glass.lo[1], 5); near(glass.hi[1], 7); assert.equal(posts.length, 4);
  assert.ok(glass.hi[2] < box(posts).hi[2]);
});
test('a photo reading moves by the grid offset, never under the pavement', () => {
  const g = photoGrid(0.3, 0.45);
  assert.deepEqual([g.s(1), g.y(2), g.p(3, 4.5), g.ss(1, 2)], [1.3, 2.45, [3.45, 4.95], [1.3, 2.3]]);
  assert.equal(photoGrid(0, -1).y(0.5), 0.06);
});
