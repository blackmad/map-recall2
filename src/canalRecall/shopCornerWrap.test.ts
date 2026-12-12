// Lane shop-interiors-20261211: the corner wrap (shopCornerWrap.ts). Regression: note 816c73b2 ("hema interior is
// bad"), HEMA Kinkerstraat 313 at Jan Pieter Heijestraat, pand 0363100012093995.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildChunk } from './threeBuildingMesh.js';
import { WRAP_MAX_M } from './shopCornerWrap.js';

const g = globalThis as { __canalRecallShopCornerWrap?: boolean; __canalRecallShop3dInteriors?: boolean; __canalRecallFrontGround?: boolean };
const origin = { lng: 4.863, lat: 52.3646 }, kx = 111320 * Math.cos(origin.lat * Math.PI / 180);
const local = (lng: number, lat: number): [number, number] => [(lng - origin.lng) * kx, (lat - origin.lat) * 110540];
// The pand's footprint as the building tile has it: the Kinkerstraat face (33 m) meets the Jan Pieter Heijestraat face
// (41 m) through a recessed corner of two 3.5 m edges.
const HEMA_RING: Array<[number, number]> = [[4.862891, 52.364721], [4.863111, 52.364376], [4.863668, 52.36451], [4.863662, 52.364519], [4.86381, 52.364554], [4.863753, 52.364643], [4.86355, 52.364594], [4.863505, 52.364663], [4.863501, 52.364662], [4.863367, 52.364869], [4.86292, 52.364761], [4.862939, 52.364732], [4.862891, 52.364721]];
const HEMA_AT: [number, number] = [4.862965, 52.364772]; // the OSM point, on the Kinkerstraat face 3.3 m from the corner
const hema = { id: 'NL.IMBAG.Pand.0363100012093995', polygons: [[HEMA_RING]], heightM: 15.3, minHeightM: 0, style: 'c19', wallHex: '#6b5040', plainLayer: 1,
  lid: { hex: '#555555', flatLayer: 2 }, retailFront: { template: 'hema', at: HEMA_AT } } as unknown as Parameters<typeof buildChunk>[0][number];
// Kinkerstraat to the north-west of the Kinkerstraat face, Jan Pieter Heijestraat to the south-west of the other.
const [k0, k1] = [local(4.8636, 52.36495), local(4.8624, 52.36466)], [j0, j1] = [local(4.86272, 52.36475), local(4.86296, 52.36437)];
const streets = Float32Array.from([...k0, ...k1, ...j0, ...j1]);

/** Room vertices' distance (m) from the Jan Pieter Heijestraat face's line, and along it from the corner. */
function onJph(positions: ArrayLike<number>, n: number): number {
  const [ax, ay] = local(...HEMA_RING[0]), [bx, by] = local(...HEMA_RING[1]), len = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / len, uy = (by - ay) / len;
  let count = 0;
  for (let i = 0; i < n; i++) {
    const x = positions[i * 3] - ax, y = positions[i * 3 + 1] - ay, along = x * ux + y * uy, off = Math.abs(x * uy - y * ux);
    if (off < 6 && along > -0.5 && along < WRAP_MAX_M + 1) count++;
  }
  return count;
}
const rooms = (wrap: boolean) => {
  g.__canalRecallShopCornerWrap = wrap; g.__canalRecallShop3dInteriors = true;
  try { return buildChunk([hema], origin, 'rooms', streets); } finally { delete g.__canalRecallShopCornerWrap; delete g.__canalRecallShop3dInteriors; }
};

test('HEMA Kinkerstraat 313 (note 816c73b2): the corner store fronts Jan Pieter Heijestraat too, with its rooms', () => {
  const off = rooms(false), on = rooms(true);
  assert.ok(off.vertexCount > 300, 'the Kinkerstraat front has rooms');
  assert.equal(onJph(off.positions, off.vertexCount), 0, 'without the wrap no room stands on Jan Pieter Heijestraat');
  assert.ok(on.vertexCount > off.vertexCount * 1.5, `${off.vertexCount} -> ${on.vertexCount} room vertices`);
  assert.ok(onJph(on.positions, on.vertexCount) > 300, 'the wrap stands rooms on Jan Pieter Heijestraat, from the corner');
});

test('the wrap leaves the walls chunk with a pane range and off is unchanged', () => {
  g.__canalRecallShop3dInteriors = true;
  try {
    g.__canalRecallShopCornerWrap = false;
    const a = buildChunk([hema], origin, 'walls', streets), b = buildChunk([hema], origin, 'walls', streets);
    assert.deepEqual(Array.from(a.positions), Array.from(b.positions));
    g.__canalRecallShopCornerWrap = true;
    const w = buildChunk([hema], origin, 'walls', streets);
    assert.ok(w.vertexCount > a.vertexCount);
    assert.ok(w.ranges.some(r => r.id.endsWith(':pane')));
  } finally { delete g.__canalRecallShopCornerWrap; delete g.__canalRecallShop3dInteriors; }
});

const narrow = () => {
  const pt = (x: number, y: number): [number, number] => [origin.lng + x / kx, origin.lat + y / 110540];
  const ring = [pt(0, 0), pt(0, 10), pt(7, 10), pt(7, 0), pt(0, 0)];
  return { shop: { ...hema, id: 'corner-house', polygons: [[ring]], retailFront: { template: 'hema', at: pt(0.5, -0.2) } } as typeof hema, s: Float32Array.from([-20, -3, 30, -3, -3, -20, -3, 30]) };
};
const narrowRooms = (wrap: boolean, frontGround: boolean) => {
  const { shop, s } = narrow();
  g.__canalRecallShop3dInteriors = true; g.__canalRecallShopCornerWrap = wrap; g.__canalRecallFrontGround = frontGround;
  try { return buildChunk([shop], origin, 'rooms', s); } finally { delete g.__canalRecallShopCornerWrap; delete g.__canalRecallShop3dInteriors; delete g.__canalRecallFrontGround; }
};

test('without frontGround a narrow corner shop whose front fills its run does not wrap', () => {
  const off = narrowRooms(false, false), on = narrowRooms(true, false);
  assert.ok(off.vertexCount > 0);
  assert.equal(on.vertexCount, off.vertexCount);
});

test('note 838bed6c (Koffie Salon, pand 0363100012162951): with frontGround a shop filling its short run owns it and wraps the corner', () => {
  const off = narrowRooms(false, true), on = narrowRooms(true, true);
  assert.ok(on.vertexCount > off.vertexCount * 1.3, `${off.vertexCount} -> ${on.vertexCount} room vertices`);
});
