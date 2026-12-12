// Lane shop-interiors-20261211: a template pand's painted shop cells become glass with rooms (shopCellRooms.ts).
// Regression: note 816c73b2, HEMA Kinkerstraat 313 at Jan Pieter Heijestraat, pand 0363100012093995.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CELL_GLASS_MIN_M, CELL_PANE_SUFFIX, CELL_ROOM_LEAVE_M, CELL_ROOM_NEAR_M, cellGlassSpans, cellGlassZ, cellRoomTileBox, cellRoomTileOf, cellRoomTileOfFeature, nearCellRoomTiles } from './shopCellRooms.js';
import { buildChunk } from './threeBuildingMesh.js';
import { PANE_SUFFIX } from './nearRooms.js';

test('cell glass: the whole panes inside a ground quad, in metres along the edge', () => {
  // Three cells of 3 m over a 9 m edge: three panes, each 90 % of its cell, centred.
  const spans = cellGlassSpans(0, 3, 0, 1, 9, 0.9);
  assert.equal(spans.length, 3);
  assert.ok(Math.abs(spans[0][0] - 0.15) < 1e-9 && Math.abs(spans[0][1] - 2.85) < 1e-9);
  // A quad cut part-way through a cell keeps only the panes wholly inside it.
  assert.equal(cellGlassSpans(0.5, 2.5, 0, 1, 6, 0.9).length, 1);
  // A pane under CELL_GLASS_MIN_M stays painted.
  assert.equal(cellGlassSpans(0, 1, 0, 1, CELL_GLASS_MIN_M * 0.9, 0.9).length, 0);
  const [z0, z1] = cellGlassZ(0, 4, 0.15, 0.24);
  assert.ok(Math.abs(z0 - 0.6) < 1e-9 && Math.abs(z1 - 3.04) < 1e-9);
});

const g = globalThis as { __canalRecallShopCellRooms?: boolean; __canalRecallShop3dInteriors?: boolean; __canalRecallShopCornerWrap?: boolean };
const origin = { lng: 4.863, lat: 52.3646 }, kx = 111320 * Math.cos(origin.lat * Math.PI / 180);
const local = (lng: number, lat: number): [number, number] => [(lng - origin.lng) * kx, (lat - origin.lat) * 110540];
const HEMA_RING: Array<[number, number]> = [[4.862891, 52.364721], [4.863111, 52.364376], [4.863668, 52.36451], [4.863662, 52.364519], [4.86381, 52.364554], [4.863753, 52.364643], [4.86355, 52.364594], [4.863505, 52.364663], [4.863501, 52.364662], [4.863367, 52.364869], [4.86292, 52.364761], [4.862939, 52.364732], [4.862891, 52.364721]];
// The pand's own bay look: c19 storeys over shop-window cells (bayLook layer 70), as the game styles it.
const hema = { id: 'NL.IMBAG.Pand.0363100012093995', polygons: [[HEMA_RING]], heightM: 15.3, minHeightM: 0, style: 'c19', wallHex: '#6b5040', plainLayer: 1, accentHex: '#1f4d3a',
  layers: { upper: 82, ground: 70, door: 84 }, lid: { hex: '#555555', flatLayer: 2 }, retailFront: { template: 'hema', at: [4.862965, 52.364772] } } as unknown as Parameters<typeof buildChunk>[0][number];
const [k0, k1] = [local(4.8636, 52.36495), local(4.8624, 52.36466)], [j0, j1] = [local(4.86272, 52.36475), local(4.86296, 52.36437)];
const streets = Float32Array.from([...k0, ...k1, ...j0, ...j1]);
const build = (mode: 'walls' | 'rooms' | 'cellRooms', cells: boolean) => {
  g.__canalRecallShopCellRooms = cells; g.__canalRecallShop3dInteriors = true; g.__canalRecallShopCornerWrap = true;
  try { return buildChunk([hema], origin, mode, streets); } finally { delete g.__canalRecallShopCellRooms; delete g.__canalRecallShop3dInteriors; delete g.__canalRecallShopCornerWrap; }
};
/** Vertices within 6 m of the Jan Pieter Heijestraat face, beyond the corner wrap's 9 m. */
function pastWrap(positions: ArrayLike<number>, n: number): number {
  const [ax, ay] = local(...HEMA_RING[0]), [bx, by] = local(...HEMA_RING[1]), len = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / len, uy = (by - ay) / len;
  let count = 0;
  for (let i = 0; i < n; i++) {
    const x = positions[i * 3] - ax, y = positions[i * 3 + 1] - ay, along = x * ux + y * uy;
    if (Math.abs(x * uy - y * ux) < 6 && along > 10.5 && along < len) count++;
  }
  return count;
}

test('HEMA Kinkerstraat 313 (note 816c73b2): the cells along Jan Pieter Heijestraat are glass with rooms behind', () => {
  const off = build('cellRooms', false), on = build('cellRooms', true);
  assert.equal(off.vertexCount, 0, 'without the flag there is no cell room');
  assert.ok(pastWrap(on.positions, on.vertexCount) > 1000, `${pastWrap(on.positions, on.vertexCount)} room vertices along the block`);
  assert.equal(on.ranges.length, 1, 'the cellrooms chunk is the store\'s one range');
  // The template rooms chunk does not carry the cell rooms (they have their own nearer tier).
  const rooms = build('rooms', true), roomsOff = build('rooms', false);
  assert.deepEqual(Array.from(rooms.positions), Array.from(roomsOff.positions));
  // The walls chunk draws plain glass in the cells as its own range, apart from the template bays' panes.
  const walls = build('walls', true), wallsOff = build('walls', false);
  const range = (c: typeof walls, id: string) => c.ranges.find(r => r.id === id)?.count ?? 0;
  assert.ok(range(walls, hema.id + CELL_PANE_SUFFIX) > 0, 'the cells draw plain glass in the walls chunk');
  assert.equal(range(walls, hema.id + PANE_SUFFIX), range(wallsOff, hema.id + PANE_SUFFIX), 'the template panes are unchanged');
});

test('the cell-room tier: z20 tiles within CELL_ROOM_NEAR_M, held to CELL_ROOM_LEAVE_M; a store by its footprint centre', () => {
  const at: [number, number] = [4.863034, 52.364536], kxm = 111320 * Math.cos(at[1] * Math.PI / 180);
  const near = nearCellRoomTiles(at);
  assert.ok(near.has(cellRoomTileOf(...at)));
  const dist = (k: string) => { const [w, s2, e, n] = cellRoomTileBox(k); return Math.hypot(Math.max(w - at[0], 0, at[0] - e) * kxm, Math.max(s2 - at[1], 0, at[1] - n) * 110540); };
  for (const k of near) assert.ok(dist(k) <= CELL_ROOM_NEAR_M);
  // A tile 30 m off is not wanted from here, but one already wanted stays until CELL_ROOM_LEAVE_M.
  const off30 = cellRoomTileOf(at[0] + (CELL_ROOM_NEAR_M + 8) / kxm, at[1]);
  assert.ok(!near.has(off30) && nearCellRoomTiles(at, new Set([off30])).has(off30));
  const far = cellRoomTileOf(at[0] + (CELL_ROOM_LEAVE_M + 30) / kxm, at[1]);
  assert.ok(!nearCellRoomTiles(at, new Set([far])).has(far));
  assert.equal(nearCellRoomTiles(at, new Set(), { near: 0, leave: 0 }).size, 0, '?cellRoomM=0: plain glass everywhere');
  const centre = HEMA_RING.reduce((a, p) => [a[0] + p[0] / HEMA_RING.length, a[1] + p[1] / HEMA_RING.length], [0, 0]);
  assert.equal(cellRoomTileOfFeature({ geometry: { type: 'Polygon', coordinates: [HEMA_RING] } }), cellRoomTileOf(centre[0], centre[1]));
});

test('shopCellRooms off is byte-identical; a pand with no template front is untouched', () => {
  const a = build('walls', false);
  g.__canalRecallShop3dInteriors = true; g.__canalRecallShopCornerWrap = true;
  try {
    const b = buildChunk([hema], origin, 'walls', streets);
    g.__canalRecallShopCellRooms = false;
    const c = buildChunk([hema], origin, 'walls', streets);
    assert.deepEqual(Array.from(a.positions), Array.from(c.positions));
    assert.ok(b.vertexCount !== c.vertexCount, 'on by default');
    const plain = { ...hema, retailFront: undefined } as typeof hema;
    g.__canalRecallShopCellRooms = true; const p1 = buildChunk([plain], origin, 'walls', streets);
    g.__canalRecallShopCellRooms = false; const p0 = buildChunk([plain], origin, 'walls', streets);
    assert.deepEqual(Array.from(p1.positions), Array.from(p0.positions));
    assert.deepEqual(Array.from(p1.tints), Array.from(p0.tints));
  } finally { delete g.__canalRecallShopCellRooms; delete g.__canalRecallShop3dInteriors; delete g.__canalRecallShopCornerWrap; }
});
