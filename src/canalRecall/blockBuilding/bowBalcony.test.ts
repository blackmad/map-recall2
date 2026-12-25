import assert from 'node:assert/strict';
import test from 'node:test';
import {BOW_BALCONY, bowArc, bowBalconyProblems, drawBowBalconies, fitBowBalconies} from './bowBalcony.ts';

type V3 = [number, number, number];
/** A flat stand-in for the panel context: u along x, height y, depth z. */
function ctx() {
  const tris: {slot: string; p: V3[]; n: V3}[] = [];
  const tri = (slot: string, a: V3, b: V3, c: V3, _part: unknown, n: V3) => tris.push({slot, p: [a, b, c], n});
  const quad = (slot: string, a: V3, b: V3, c: V3, d: V3, part: unknown, n: V3) => { tri(slot, a, b, c, part, n); tri(slot, a, c, d, part, n); };
  let k = 0;
  return {tris, c: {p: {uMin: 0, uMax: 30, vMin: 0, vMax: 12}, part: () => k++, P: (u: number, v: number, d: number): V3 => [u, v, d], mesh: {tri, quad}} as never};
}
const slots = {slot: 'stone', railSlot: 'rail', wallSlot: 'brick'};
const levels = [0, 3.6, 6.5, 9.4, 12.3];

test('the bow stands out of the wall, `out` deep in the middle', () => {
  const arc = bowArc(-2, 3, 1.8);
  assert.equal(arc.length, BOW_BALCONY.segments + 1);
  assert.ok(Math.abs(Math.max(...arc.map(p => p[1])) - 1.8) < 1e-9 && Math.min(...arc.map(p => p[1])) > 0);
  assert.ok(Math.abs(arc[0][0] - 1) < 1e-9 && Math.abs(arc.at(-1)![0] + 5) < 1e-9);
});

test('a stack draws closed solids at each floor line, with its roof, column and brick skirt', () => {
  const {tris, c} = ctx();
  assert.equal(drawBowBalconies(c, levels, fitBowBalconies({at: -0.08, w: 0.2, storeys: [2, 1, 3], roof: true, post: true, skirt: 0.25, back: 0.4}, slots)), 3);
  // every edge is shared by an even number of triangles: nothing is open
  const edges = new Map<string, number>(), key = (p: V3) => p.map(x => x.toFixed(4)).join(',');
  for (const t of tris) for (let k = 0; k < 3; k++) { const e = [key(t.p[k]), key(t.p[(k + 1) % 3])].sort().join('|'); edges.set(e, (edges.get(e) ?? 0) + 1); }
  assert.deepEqual([...edges.values()].filter(n => n % 2), []);
  const ys = (slot: string) => tris.filter(t => t.slot === slot).flatMap(t => t.p.map(p => p[1]));
  assert.ok(Math.abs(Math.max(...ys('stone')) - (9.4 + 2.9)) < 1e-9); // the canopy, one storey over the top balcony
  assert.ok(Math.min(...ys('brick')) < 3.6 - BOW_BALCONY.slabM && Math.min(...ys('brick')) > 2);
  assert.ok(Math.abs(Math.max(...ys('rail')) - 10.4) < 1e-9);
});

test('floor lines the wall does not have draw nothing; the intent is checked', () => {
  const {tris, c} = ctx();
  assert.equal(drawBowBalconies(c, levels, fitBowBalconies({at: 0.5, w: 0.2, storeys: [9]}, slots)), 0);
  assert.equal(tris.length, 0);
  assert.deepEqual(bowBalconyProblems({at: -0.075, w: 0.18, storeys: [1, 2, 3, 4]}, 'x', 4), []);
  assert.equal(bowBalconyProblems({at: 4, w: 0.18, storeys: [0], spare: 1, rail: 'grey'}, 'x', 4).length, 4);
});
