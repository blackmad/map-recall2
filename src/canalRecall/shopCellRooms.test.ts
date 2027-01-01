// Lane shop-interiors-20261211: a template pand's painted shop cells become glass with rooms (shopCellRooms.ts).
// Regression: note 816c73b2, HEMA Kinkerstraat 313 at Jan Pieter Heijestraat, pand 0363100012093995.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cellPaneBase, CELL_GLASS_MIN_M, CELL_PANE_SUFFIX, CELL_ROOM_LEAVE_M, CELL_ROOM_NEAR_M, cellGlassSpans, cellGlassZ, cellRoomTileBox, clearOfDoors, cellRoomTileOf, cellRoomTileOfFeature, nearCellRoomTiles, roomDepthIn } from './shopCellRooms.js';
import { buildChunk } from './threeBuildingMesh.js';
import { PANE_SUFFIX } from './nearRooms.js';

test('cell glass: the whole panes inside a ground quad, in metres along the edge', () => {
  // Three cells of 3 m over a 9 m edge: three panes, each 90 % of its cell, centred.
  const spans = cellGlassSpans(0, 3, 0, 1, 9, 0.9);
  assert.equal(spans.length, 3);
  assert.ok(Math.abs(spans[0][0] - 0.15) < 1e-9 && Math.abs(spans[0][1] - 2.85) < 1e-9);
  // A quad cut part-way through a cell keeps only the panes wholly inside it (the rule off) ...
  assert.equal(cellGlassSpans(0.5, 2.5, 0, 1, 6, 0.9, false).length, 1);
  // ... and with cellCutPanes (note ccd27292, Club 204 Overtoom) each cut cell's glass inside the quad too: the first
  // and last panes run to the quad's ends (3 m cells, the quad from half-way through cell 0 to half-way through cell 2).
  const cut = cellGlassSpans(0.5, 2.5, 0, 1, 6, 0.9, true);
  assert.deepEqual(cut.map(([a, b]) => [+a.toFixed(2), +b.toFixed(2)]), [[0, 1.35], [1.65, 4.35], [4.65, 6]]);
  // A cut piece under CELL_GLASS_MIN_M of glass stays painted.
  assert.equal(cellGlassSpans(0.9, 2, 0, 1, 3.3, 0.9, true).length, 1);
  // A pane under CELL_GLASS_MIN_M stays painted.
  assert.equal(cellGlassSpans(0, 1, 0, 1, CELL_GLASS_MIN_M * 0.9, 0.9).length, 0);
  const [z0, z1] = cellGlassZ(0, 4, 0.15, 0.24);
  assert.ok(Math.abs(z0 - 0.6) < 1e-9 && Math.abs(z1 - 3.04) < 1e-9);
});

test('a homes\' door beside a shop cell narrows its glass, it does not take the room (Wax Bar, Van Baerlestraat)', () => {
  const near = (got: Array<[number, number]>) => got.map(([a, b]) => [+a.toFixed(2), +b.toFixed(2)]);
  assert.deepEqual(near(clearOfDoors([[8.06, 11.9]], [[6.96, 8.5]])), [[8.6, 11.9]]);
  assert.deepEqual(near(clearOfDoors([[2, 6]], [[3.5, 4.4]])), [[2, 3.4], [4.5, 6]]);
  assert.deepEqual(clearOfDoors([[2, 3]], [[2.4, 3.4]]), [], 'a sliver stays painted');
  const panes: Array<[number, number]> = [[1, 2], [3, 4]];
  assert.equal(clearOfDoors(panes, []), panes);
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
  const cellPanes = (c: typeof walls) => c.ranges.filter(r => cellPaneBase(r.id) === hema.id).reduce((n, r) => n + r.count, 0);
  assert.ok(cellPanes(walls) > 0, 'the cells draw plain glass in the walls chunk');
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

// Lane shopfront-feedback-20261212 (note ccd27292 "why flat?", Overtoom): Club 204 (pand 0363100012153778), the bike
// template front 9 m round its point on a 19.8 m run, so the house's painted shop cells stand on either side. The cell
// its front's end cuts (4.2-7.5 m along the run) and the one past its far end kept painted shelves (no whole pane), a
// flat poster between the corner's cell room and the store. With `cellCutPanes` both are glass with rooms.
const CLUB_RING: Array<[number, number]> = [[4.86009, 52.359222], [4.860143, 52.359141], [4.860168, 52.359134], [4.860283, 52.359164], [4.860282, 52.359166], [4.860436, 52.359205], [4.86028, 52.359428], [4.860232, 52.359416], [4.860268, 52.359363], [4.860187, 52.359343], [4.860211, 52.359307], [4.860193, 52.359302], [4.860224, 52.359254], [4.86009, 52.359222]];
const club = { id: 'NL.IMBAG.Pand.0363100012153778', polygons: [[CLUB_RING]], heightM: 11.3, minHeightM: 0, style: 'c19', wallHex: '#63493e', accentHex: '#22313a', groundHex: '#2f4a3a', plainLayer: 75,
  layers: { upper: 88, ground: 74, door: 90 }, lid: { hex: '#6e7074', flatLayer: 194 }, shopfront: true, retailFront: { template: 'bike', at: [4.860313, 52.359202], word: 'CLUB 204', bike: { cls: 'premium' } } } as unknown as Parameters<typeof buildChunk>[0][number];
// Overtoom 9 m south of the front, the side street 8 m west of the corner face.
const [o0, o1] = [local(4.8597, 52.358965), local(4.8612, 52.359355)], [w0, w1] = [local(4.85996, 52.35940), local(4.86004, 52.35900)];
const clubStreets = Float32Array.from([...o0, ...o1, ...w0, ...w1]);
const buildClub = (mode: 'walls' | 'cellRooms', cut: boolean) => {
  const g2 = g as typeof g & { __canalRecallCellCutPanes?: boolean };
  g2.__canalRecallShopCellRooms = true; g2.__canalRecallShop3dInteriors = true; g2.__canalRecallCellCutPanes = cut;
  try { return buildChunk([club], origin, mode, clubStreets); } finally { delete g2.__canalRecallShopCellRooms; delete g2.__canalRecallShop3dInteriors; delete g2.__canalRecallCellCutPanes; }
};

/** Metres of painted shop cell (layer 74) at eye height along the Overtoom front, wider than a pier. */
function flatShelfM(c: ReturnType<typeof buildClub>): number {
  const [ax, ay] = local(...CLUB_RING[2]), [bx, by] = local(...CLUB_RING[5]), len = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / len, uy = (by - ay) / len;
  const wide = new Set<string>();
  let m = 0;
  for (let t = 0; t < c.indices.length; t += 3) {
    const v = [0, 1, 2].map(k => c.indices[t + k]);
    if (!v.every(i => Math.round(c.layers[i]) === 74 && Math.abs((c.positions[i * 3] - ax) * uy - (c.positions[i * 3 + 1] - ay) * ux) < 1.2)) continue;
    const along = v.map(i => (c.positions[i * 3] - ax) * ux + (c.positions[i * 3 + 1] - ay) * uy), z = v.map(i => c.positions[i * 3 + 2]), a0 = Math.min(...along), a1 = Math.max(...along);
    const key = `${a0.toFixed(1)}-${a1.toFixed(1)}`;
    if (a0 < -0.5 || a1 > len + 0.5 || a1 - a0 < 0.8 || Math.min(...z) > 1 || Math.max(...z) < 2.5 || wide.has(key)) continue;
    wide.add(key); m += a1 - a0;
  }
  return m;
}

test('Club 204, Overtoom (note ccd27292): the painted cells the front cuts are glass with rooms, not flat shelves', () => {
  const panes = (c: ReturnType<typeof buildClub>) => c.ranges.filter(r => cellPaneBase(r.id) === club.id).reduce((n, r) => n + r.count, 0);
  const w = globalThis as { __canalRecallWholeFront?: boolean };
  // A front that stops at its trade's width cuts a painted cell.
  w.__canalRecallWholeFront = false;
  try {
    const off = buildClub('walls', false), on = buildClub('walls', true);
    assert.ok(panes(off) > 0, 'the whole cells already draw panes');
    assert.ok(panes(on) > panes(off), `cut cells add panes: ${panes(off)} -> ${panes(on)}`);
    assert.ok(flatShelfM(off) > 3, `the cut cell was a flat poster (${flatShelfM(off).toFixed(1)} m)`);
    assert.equal(flatShelfM(on), 0);
    const roomsOff = buildClub('cellRooms', false), roomsOn = buildClub('cellRooms', true);
    assert.ok(roomsOn.vertexCount > roomsOff.vertexCount, `cut cells add rooms: ${roomsOff.vertexCount} -> ${roomsOn.vertexCount}`);
  } finally { delete w.__canalRecallWholeFront; }
  // A front over the whole wall (wholeFront.ts, the game's default) cuts none: what is left along the Overtoom is still glass with rooms.
  const whole = buildClub('walls', true);
  assert.ok(panes(whole) > 0);
  assert.equal(flatShelfM(whole), 0);
  assert.ok(buildClub('cellRooms', true).vertexCount > 20000);
});

test('roomDepthIn: a 14 cm facade step jog (G-Star, P.C. Hooftstraat 26-28) does not collapse room depth to 0', () => {
  // Stepped front along y=0..0.14 with a 14 cm perpendicular jog at x=7; back wall at y=-6.5.
  const ring = [
    { x0: 0, y0: -0.14, x1: 7.0, y1: -0.14 },
    { x0: 7.0, y0: -0.14, x1: 7.01, y1: 0.0 },
    { x0: 7.01, y0: 0.0, x1: 15.1, y1: 0.0 },
    { x0: 15.1, y0: 0.0, x1: 15.1, y1: -6.5 },
    { x0: 15.1, y0: -6.5, x1: 0, y1: -6.5 },
    { x0: 0, y0: -6.5, x1: 0, y1: -0.14 },
  ];
  const edge = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: 1 };
  assert.equal(roomDepthIn(edge, 6.8, 14.8, ring, 2.4), 2.4);
});
