import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {flatDarkPatches, type PatchScene} from './flatDarkPatches';
import {clearOfDetail, dressPatch, openPatches} from './dressFlatDoors';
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
test('sees a leaf far along a row that turns a third of a degree, but not a black one', () => {
  // the dark back of the first house sets the group's plane; the second door stands 20 m on, its front turned by 0.3 degrees
  const turn = (g: T.BufferGeometry) => g.rotateY(0.3 * Math.PI / 180), first = {g: box(-0.5, 0.5, 0.05, 2.45, 0, 0.02), dark: true}, wall = {g: turn(box(16, 24, 0, 8, -6, 0))};
  const back = {g: turn(box(19.5, 20.5, 0.05, 2.45, 0, 0.02)), dark: true}, leaf = () => turn(box(19.6, 20.4, 0.1, 2.3, 0.02, 0.08)), at20 = (parts: Parameters<typeof scene>[0]) => flatDarkPatches(scene([house, first, wall, ...parts])).filter(p => p.x > 10).length;
  assert.equal(at20([back]), 1);
  assert.equal(at20([back, {g: leaf()}]), 0);
  assert.equal(at20([back, {g: leaf(), dark: true, slot: 'paint'}]), 1);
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
test('a shop window gets its panes and a garage door its slats, inside the patch and clear of it by 3.5 cm', () => {
  const g = box(-1.3, 1.3, 0.05, 2.95, 0, 0.02), [p] = flatDarkPatches(scene([house, {g, dark: true}]));
  for (const [look, n] of [['window', 4], ['slats', 10]] as const) {
    const pieces = dressPatch(p, look);
    assert.equal(pieces.length, n);
    for (const {g: q} of pieces) {
      q.computeBoundingBox(); const b = q.boundingBox!;
      assert.ok(b.min.x > -1.33 && b.max.x < 1.33 && b.min.y > 0 && b.max.y < 3, look);
      assert.ok(b.max.z > 0.055, look);
    }
    assert.equal(flatDarkPatches(scene([house, {g, dark: true}, ...pieces.map(q => ({g: q.g}))])).length, 0, look);
  }
});
test('the count leaves out what a photo showed to be dark, and keeps what nobody has looked at', () => {
  const p = flatDarkPatches(scene([house, {g: box(-0.5, 0.5, 0.05, 2.45, 0, 0.02), dark: true}]));
  assert.equal(openPatches('x', p, undefined).length, 1);
  assert.equal(openPatches('x', p, {doors: 'leave', basements: 'bars'}).length, 0);
  assert.equal(openPatches('x', p, {doors: 'open', basements: 'bars'}).length, 1);
  assert.equal(openPatches('x', p, {doors: 'leave', basements: 'bars', as: [{at: [0, 0], look: 'open'}]}).length, 1);
});
test('every piece faces the street: its corners turn the way its normal points, whatever way the wall looks', () => {
  for (const n of [[0, -1], [1, 0], [0.6, 0.8]] as Array<[number, number]>) for (const look of ['panels', 'glass', 'window', 'slats', 'bars'] as const) for (const {g} of dressPatch({kind: 'door', x: 0, y: 0, z: 0, w: 1.4, h: 2.4, bearing: 0, n}, look)) {
    const p = g.getAttribute('position'), nor = g.getAttribute('normal'), v = (i: number) => new T.Vector3().fromBufferAttribute(p, i);
    for (let i = 0; i < p.count; i += 3) assert.ok(v(i + 1).sub(v(i)).cross(v(i + 2).sub(v(i))).dot(new T.Vector3().fromBufferAttribute(nor, i)) > 0, `${look} ${n}`);
  }
});
test('framed: the patch stays the glass, with bars enough across it to read as a window', () => {
  for (const look of ['window', 'bars'] as const) for (const [w, h] of [[0.6, 0.72], [0.9, 0.5], [1.2, 1.2], [1.2, 2.6]]) {
    const plate = {g: box(-w / 2, w / 2, 0.9, 0.9 + h, 0, 0.02), dark: true}, [patch] = flatDarkPatches(scene([house, plate]));
    const pieces = dressPatch(patch, look, undefined, true);
    assert.ok(pieces.every(p => p.kind !== 'glass'));
    assert.equal(flatDarkPatches(scene([house, plate, ...pieces.map(p => ({g: p.g, dark: p.kind === 'bar'}))])).length, 0, `${look} ${w} x ${h}`);
  }
});
test('a pane the builder drew in a door stays in sight: the panel over it is left out, the ones beside it are kept', () => {
  const parts = [house, {g: box(-0.5, 0.5, 0.05, 2.45, 0, 0.02), dark: true}, {g: box(-0.3, 0.3, 1.6, 2.2, 0.02, 0.026)}], [patch] = flatDarkPatches(scene(parts));
  const all = dressPatch(patch, 'panels'), kept = clearOfDetail(patch, all, scene(parts));
  assert.equal(clearOfDetail(patch, all, scene(parts.slice(0, 2))).length, all.length);
  assert.ok(kept.length < all.length && kept.some(p => p.kind === 'panel'));
});
