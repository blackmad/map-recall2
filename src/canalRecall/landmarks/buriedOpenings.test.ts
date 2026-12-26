import assert from 'node:assert/strict';
import test from 'node:test';
import {buriedOpenings} from './buriedOpenings';
import type {ResolverSoup, V3} from './faceGeometry';

const MATERIALS = [{name: 'stone'}, {name: 'glass', opening: true}];
/** Quads facing +z when `out`, else -z. */
function soup(quads: {m: number; x: [number, number]; y: [number, number]; z: number; out: boolean}[]): ResolverSoup {
  const positions: number[] = [], indices: number[] = [], triMaterial: number[] = [];
  for (const {m, x: [x0, x1], y: [y0, y1], z, out} of quads) {
    const b = positions.length / 3;
    positions.push(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z);
    indices.push(...(out ? [b, b + 1, b + 2, b, b + 2, b + 3] : [b, b + 2, b + 1, b, b + 3, b + 2])); triMaterial.push(m, m);
  }
  return {positions, indices, triMaterial, materials: MATERIALS};
}
const pane = (z: number, out: boolean) => ({m: 1, x: [2, 7] as [number, number], y: [2, 6] as [number, number], z, out});
/** A closed-off room: the wall at z = 0 shows only from +z, because a second wall stands behind it. */
const room = (out: boolean) => [{m: 0, x: [0, 20] as [number, number], y: [0, 10] as [number, number], z: 0, out}, {m: 0, x: [-30, 50] as [number, number], y: [-20, 40] as [number, number], z: -1, out: false}];
const mirrored = (s: ResolverSoup, u: ReturnType<typeof buriedOpenings>): number[] => [...u.mirror].map(([v, {n, d}]) => {
  const q = [0, 1, 2].map(k => s.positions[v * 3 + k]) as V3, h = n[0] * q[0] + n[1] * q[1] + n[2] * q[2] - d;
  return +(q[2] - 2 * h * n[2]).toFixed(4);
});

test('a window behind a wall comes out in front of it', () => {
  const s = soup([...room(true), pane(-0.02, true)]), u = buriedOpenings(s, [true, true]);
  assert.equal(Math.round(u.area), 20);
  assert.deepEqual(mirrored(s, u), [0.02, 0.02, 0.02, 0.02]);
  assert.equal(u.flip.has(0), false, 'the wall already faces out');
  assert.equal(u.flip.has(4), false, 'so does the pane');
});

test('a wall wound inside out is turned round, and its window goes to the side that shows', () => {
  const s = soup([...room(false), pane(-0.028, false)]), u = buriedOpenings(s, [true, true]);
  assert.deepEqual(mirrored(s, u), [0.028, 0.028, 0.028, 0.028]);
  assert.deepEqual([0, 1, 4, 5].map(t => u.flip.has(t)), [true, true, true, true]);
});

test('a wall that is drawn from one side only is never turned', () => {
  const u = buriedOpenings(soup([...room(false), pane(-0.028, false)]), [false, true]);
  assert.equal(u.flip.has(0), false);
});

test('a window that shows, or stands deeper than the reach, stays', () => {
  assert.equal(buriedOpenings(soup([...room(true), pane(0.02, true)]), [true, true]).flip.size, 0);
  assert.equal(buriedOpenings(soup([...room(true), pane(-0.2, true)]), [true, true]).mirror.size, 0);
});
