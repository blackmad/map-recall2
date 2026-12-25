import assert from 'node:assert/strict';
import test from 'node:test';
import type {BufferGeometry} from 'three';
import type {BuildingTools} from './cultural-builders';
import {beginParts, buildMass, endParts, mirror, slice, type Design, type P2} from './newbuild-kit';

/** Every triangle a builder adds, by material. */
function record(draw: (b: BuildingTools) => void) {
  const parts: {g: BufferGeometry; c: string}[] = [];
  beginParts();
  const b = {add: (g: BufferGeometry, c: string) => { parts.push({g: g.index ? g.toNonIndexed() : g, c}); }} as unknown as BuildingTools;
  draw(b); endParts(b);
  return (colour: string) => parts.filter(p => p.c === colour).flatMap(({g}) => {
    const a = g.getAttribute('position');
    return Array.from({length: a.count / 3}, (_, i) => [0, 1, 2].map(k => [a.getX(i * 3 + k), a.getY(i * 3 + k), a.getZ(i * 3 + k)]));
  });
}
/** Area of the triangles lying in the plane z = `z` (x to the right, y up). */
const areaAt = (tris: number[][][], z: number) => tris.filter(t => t.every(p => Math.abs(p[2] - z) < 1e-6))
  .reduce((s, [p, q, r]) => s + Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1])) / 2, 0);
const at = (p: P2): P2 => [p[0], -p[1]];
const SQUARE: P2[] = [[0, 0], [10, 0], [10, 8], [0, 8]];
const design = (items: Design['items']): Design => ({wall: 'brick', floors: [0], cols: [], items} as Design);

/** Runs `f` and returns what the kit warned about. */
function warnings(f: () => void): string[] {
  const out: string[] = [], old = console.warn; console.warn = (...a: unknown[]) => { out.push(a.join(' ')); };
  try { f(); } finally { console.warn = old; }
  return out;
}

test('a window is cut out of its wall and gets glass behind the face', () => {
  const tris = record(b => buildMass(b, at, {ring: SQUARE, top: 6, c: 'brick', walls: [design([{t: 5, w: 2, y: [1, 3]}]), 'plain', 'plain', 'plain']}));
  assert.ok(Math.abs(areaAt(tris('brick'), 0) - (60 - 4)) < 0.05, `front brick ${areaAt(tris('brick'), 0)}`);
  assert.ok(tris('glass').length > 0);
});

test('an opening past the end of its wall is named, not lost in silence', () => {
  const out = warnings(() => record(b => buildMass(b, at, {ring: SQUARE, top: 6, c: 'brick', walls: [design([{t: 9.8, w: 2, y: [1, 3]}]), 'plain', 'plain', 'plain']})));
  assert.ok(out.some(w => w.includes('newbuild-kit DROPPED')), out.join('\n'));
});

test('a window across the cut of a slice is named; one inside it moves along', () => {
  const d = design([{t: 5, w: 2, y: [1, 3]}, {t: 8, w: 1, y: [1, 3]}]);
  let right: Design | undefined;
  assert.ok(warnings(() => { right = slice(d, 5, 10); }).some(w => w.includes('across a seam')));
  assert.deepEqual(right!.items!.map(i => i.t), [3]);
});

test('mirror turns a design round and twice gives it back', () => {
  const d = design([{t: 2, w: 1, y: [1, 3]}]);
  assert.equal(mirror(d, 10).items![0].t, 8);
  assert.equal(mirror(mirror(d, 10), 10).items![0].t, 2);
});

test('a passage leaves both walls open up to its height', () => {
  const tris = record(b => buildMass(b, at, {ring: SQUARE, top: 6, c: 'brick', walls: [design([]), 'plain', design([]), 'plain'],
    passage: {i: 0, t: [3, 7], j: 2, s: [3, 7], h: 4, side: 'stone', ceiling: 'white'}}));
  for (const z of [0, -8]) assert.ok(Math.abs(areaAt(tris('brick'), z) - (60 - 16)) < 0.05, `wall at ${z}: ${areaAt(tris('brick'), z)}`);
  assert.ok(tris('stone').length >= 4 && tris('white').length >= 2);
});
