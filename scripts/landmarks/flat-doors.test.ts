import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {flatDarkPatches, type PatchScene} from './flatDarkPatches';
import {dressPatch} from './dressFlatDoors';
import {panelRects} from './street-door-kit';

const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).toNonIndexed();
const scene = (parts: Array<{g: T.BufferGeometry; dark?: boolean; slot?: string}>): PatchScene => ({
  materials: parts.map(p => ({name: p.dark ? 'dark' : 'brick', baseColor: p.dark ? [0.02, 0.02, 0.02, 1] : [0.3, 0.2, 0.15, 1], extras: {materialSlot: p.slot ?? (p.dark ? 'door' : 'brick')}})),
  primitives: parts.map((p, material) => { const positions = p.g.getAttribute('position').array; return {positions, indices: Array.from({length: positions.length / 3}, (_, i) => i), material}; }),
});
const house = {g: box(-4, 4, 0, 8, -6, 0)};

test('finds a dark plate at street level, once, with its size and facing', () => {
  const found = flatDarkPatches(scene([house, {g: box(-0.5, 0.5, 0.05, 2.45, 0, 0.02), dark: true}]));
  assert.equal(found.length, 1);
  assert.equal(found[0].kind, 'door');
  assert.equal(found[0].bearing, 180);
  assert.ok(Math.abs(found[0].w - 1) < 0.15);
  assert.ok(Math.abs(found[0].z - 0.02) < 0.005);
});
test('still counts a door with one rail across it, and leaves dark paint and high windows alone', () => {
  const plate = {g: box(-0.5, 0.5, 0.05, 2.45, 0, 0.02), dark: true};
  assert.equal(flatDarkPatches(scene([house, plate, {g: box(-0.5, 0.5, 1.2, 1.28, 0.02, 0.06)}])).length, 1);
  assert.equal(flatDarkPatches(scene([house, {...plate, slot: 'paint'}])).length, 0);
  assert.equal(flatDarkPatches(scene([house, {...plate, slot: 'paint'}]), true).length, 1);
  assert.equal(flatDarkPatches(scene([house, {g: box(-0.5, 0.5, 4, 6, 0, 0.02), dark: true}])).length, 0);
});
test('is content once the door has its panels, and those stay inside the patch', () => {
  const plate = {g: box(-0.9, 0.9, 0.05, 2.45, 0, 0.02), dark: true}, base = [house, plate], [p] = flatDarkPatches(scene(base));
  const pieces = dressPatch(p, 'panels');
  assert.equal(flatDarkPatches(scene([...base, ...pieces.map(d => ({g: d.g}))])).length, 0);
  for (const {g} of pieces) { g.computeBoundingBox(); const b = g.boundingBox!; assert.ok(b.min.x > -0.95); assert.ok(b.max.x < 0.95); assert.ok(b.min.y > 0.04); assert.ok(b.max.y < 2.5); assert.ok(b.min.z > 0.019); }
});
test('lays panels side by side without overlap', () => {
  const rects = panelRects(0, 0, 1.8, 2.4, 2, [0.4, 0.6]);
  assert.equal(rects.length, 4);
  assert.ok(rects[0][0] + rects[0][2] / 2 < rects[2][0] - rects[2][2] / 2);
  assert.ok(rects[0][1] + rects[0][3] < rects[1][1]);
});
