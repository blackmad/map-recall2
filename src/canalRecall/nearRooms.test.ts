// Lane shop-interiors-20261211: the near-room tier (nearRooms.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { nearRoomTiles, PANE_SUFFIX, ROOM_LEAVE_M, ROOM_NEAR_M, roomTileDistM, roomTileOf, roomTileOfFeature } from './nearRooms.js';
import { groundFloorFrontTris, retailFrontTris } from './retailFront.js';
import { hostGroundFloor } from './groundFloor/synth.js';
import { buildChunk } from './threeBuildingMesh.js';

const g = globalThis as { __canalRecallShop3dInteriors?: boolean; __canalRecallNearRooms?: boolean };
const with3d = <T>(fn: () => T): T => { g.__canalRecallShop3dInteriors = true; try { return fn(); } finally { delete g.__canalRecallShop3dInteriors; } };

test('room tiles: every z18 tile within ROOM_NEAR_M; one already wanted stays to ROOM_LEAVE_M', () => {
  const at: [number, number] = [4.89187, 52.36985]; // Kalverstraat
  const wanted = nearRoomTiles(at);
  assert.ok(wanted.has(roomTileOf(...at)));
  for (const k of wanted) assert.ok(roomTileDistM(at, k) <= ROOM_NEAR_M);
  assert.ok(wanted.size >= 2 && wanted.size <= 9, `${wanted.size} tiles`);
  // Ride north: a tile now between NEAR and LEAVE stays, one past LEAVE goes.
  let held = 0;
  for (let m = 10; m <= 150; m += 10) {
    const moved: [number, number] = [at[0], at[1] + m / 110_540];
    const kept = nearRoomTiles(moved, wanted), fresh = nearRoomTiles(moved);
    for (const k of kept) assert.ok(roomTileDistM(moved, k) <= ROOM_LEAVE_M);
    for (const k of fresh) assert.ok(kept.has(k));
    held += [...kept].filter(k => !fresh.has(k)).length;
  }
  assert.ok(held > 0, 'hysteresis keeps a tile a fresh pick would not');
});

test('a shop is grouped by its shop point, else its first footprint vertex', () => {
  assert.equal(roomTileOfFeature({ properties: { shopTemplate: ['ah', 4.87073, 52.37037] }, geometry: null }), roomTileOf(4.87073, 52.37037));
  assert.equal(roomTileOfFeature({ properties: {}, geometry: { type: 'Polygon', coordinates: [[[4.9, 52.37], [4.9001, 52.37]]] } }), roomTileOf(4.9, 52.37));
});

const e = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 };
const front = (roomTier?: 'walls' | 'rooms') => retailFrontTris({ template: 'laundry', seed: 'NL.IMBAG.Pand.test', word: 'WASH', rooms: [0, 1], ...(roomTier ? { roomTier } : {}) } as never, e, 0.3, 6.3, 0, 3.6);

test('roomTier: the walls chunk draws the pane (tagged), the rooms chunk only the room, together the in-place front', () => with3d(() => {
  // The dark back panel this counts is the `?roomBackstop=0` form; the backstop box has its own test (roomBackstop.test.ts).
  const h = globalThis as { __canalRecallRoomBackstop?: boolean };
  h.__canalRecallRoomBackstop = false;
  try {
  const inPlace = front(), walls = front('walls'), rooms = front('rooms');
  const room = inPlace.filter(t => t.tag === 'room');
  assert.ok(room.length > 100, `${room.length} room tris`);
  assert.equal(rooms.length, room.length);
  assert.ok(rooms.every(t => t.tag === 'room'));
  assert.ok(!walls.some(t => t.tag === 'room'));
  assert.ok(walls.some(t => t.tag === 'pane'), 'the bay keeps a pane in the walls chunk');
  // Everything but the room bay is the same in both: the walls front is the in-place one less its room, plus the pane,
  // plus (lane storefront-20261217, `?paneGlass`) each room bay's dark back behind the room's space, 2 triangles.
  const backs = walls.filter(t => !t.tag && t.hex === '#1c1a18' && t.p.every(q => q[1] > 1)).length;
  assert.ok(backs > 0 && backs % 2 === 0, `${backs} back triangles`);
  assert.equal(walls.filter(t => !t.tag).length - backs, inPlace.filter(t => !t.tag).length);
  assert.ok(!walls.some(t => t.tag === 'pane' && t.layer !== undefined), 'no flat picture on a room bay\'s pane');
  } finally { delete h.__canalRecallRoomBackstop; }
}));

const origin = { lng: 4.89, lat: 52.355 }, kx = 111320 * Math.cos(origin.lat * Math.PI / 180);
const pt = (x: number, y: number): [number, number] => [origin.lng + x / kx, origin.lat + y / 110540];
const shop = { id: 'NL.IMBAG.Pand.0363100012233514', polygons: [[[pt(0, 0), pt(0, 10), pt(7, 10), pt(7, 0), pt(0, 0)]]], heightM: 12, minHeightM: 0, style: 'c19', wallHex: '#c5a883', plainLayer: 1,
  lid: { hex: '#555555', flatLayer: 2 }, retailFront: { template: 'laundry', at: pt(3.5, 0.3), word: 'WASH' } } as unknown as Parameters<typeof buildChunk>[0][number];
const streets = Float32Array.from([-20, -3, 30, -3]);

test('chunks: walls carry the pane as `<id>:pane`, rooms only the room, shells neither', () => with3d(() => {
  const walls = buildChunk([shop], origin, 'walls', streets), rooms = buildChunk([shop], origin, 'rooms', streets), shell = buildChunk([shop], origin, 'shell', streets);
  const pane = walls.ranges.find(r => r.id === shop.id + PANE_SUFFIX);
  assert.ok(pane && pane.count > 0, 'pane range');
  assert.deepEqual(rooms.ranges.map(r => r.id), [shop.id]);
  assert.ok(rooms.vertexCount > 300, `${rooms.vertexCount} room vertices`);
  assert.ok(!shell.ranges.some(r => r.id.endsWith(PANE_SUFFIX)));
  // `?nearRooms=0`: the room is drawn in place in the walls chunk (round 1), no pane range.
  g.__canalRecallNearRooms = false;
  try {
    const inPlace = buildChunk([shop], origin, 'walls', streets);
    assert.ok(!inPlace.ranges.some(r => r.id.endsWith(PANE_SUFFIX)));
    assert.ok(inPlace.vertexCount > walls.vertexCount);
  } finally { delete g.__canalRecallNearRooms; }
}));

test('shop3dInteriors off: no rooms chunk content and no pane range (byte-identical walls)', () => {
  g.__canalRecallShop3dInteriors = false;
  try {
    const walls = buildChunk([shop], origin, 'walls', streets), rooms = buildChunk([shop], origin, 'rooms', streets);
    assert.ok(!walls.ranges.some(r => r.id.endsWith(PANE_SUFFIX)));
    assert.equal(rooms.vertexCount, 0);
  } finally { delete g.__canalRecallShop3dInteriors; }
});

// With the shared kit on, only a building whose installed walls show a waiting pane builds a rooms chunk: none here.
test('the layer groups the shops of detailed tiles near the rider into rooms chunks (`?roomKit=0`), and none without the flag', async t => {
  const kit = globalThis as { __canalRecallRoomKit?: boolean }; kit.__canalRecallRoomKit = false; t.after(() => { delete kit.__canalRecallRoomKit; });
  const { ORIGIN } = await import('./threeBuildingFeatures.js');
  const { ThreeBuildings } = await import('./threeBuildingsBrowser.js');
  const kx = 111320 * Math.cos(ORIGIN.lat * Math.PI / 180), ll = (x: number, y: number): [number, number] => [ORIGIN.lng + x / kx, ORIGIN.lat + y / 110540];
  const box = (id: string, x: number, y: number, shop: boolean) => ({ type: 'Feature', properties: { id, height: 12, ...(shop ? { shopTemplate: ['laundry', ...ll(x + 4, y)] } : {}) },
    geometry: { type: 'Polygon', coordinates: [[ll(x, y), ll(x + 8, y), ll(x + 8, y + 10), ll(x, y + 10), ll(x, y)]] } });
  const features: ReturnType<typeof box>[] = [];
  for (let i = 0; i < 30; i++) for (let j = 0; j < 30; j++) features.push(box(`way/${i}-${j}`, i * 20 - 300, j * 20 - 300, (i + j) % 3 === 0));
  const run = (on: boolean) => {
    g.__canalRecallShop3dInteriors = on;
    try {
      const tb = new ThreeBuildings({ getZoom: () => 17, triggerRepaint() {}, getCanvas: () => ({}) } as never, {} as never, 'photo', { detail: 'full' }) as any;
      tb.pump = () => {};
      tb.setFeatures(features as never);
      tb.setDetailCentre(...ll(0, 0));
      return [...tb.sourceGroups as Map<string, { properties: { id: string; shopTemplate?: unknown } }[]>].filter(([k]) => k.startsWith('rooms:'));
    } finally { delete g.__canalRecallShop3dInteriors; }
  };
  const rooms = run(true);
  assert.ok(rooms.length >= 2, `${rooms.length} rooms chunks`);
  for (const [k, list] of rooms) {
    // Beside its shops a list carries layout-only neighbours (roomLayout.ts: touching rings, and since 2026-12-22 every
    // building within STREET_REACH_M, note 536f9c62); they draw nothing.
    assert.ok(list.every(f => f.properties.shopTemplate || (f.properties as Record<string, unknown>).roomLayoutOnly), 'only shops and layout-only neighbours');
    assert.ok(list.some(f => f.properties.shopTemplate && !(f.properties as Record<string, unknown>).roomLayoutOnly), 'a shop');
    assert.ok(roomTileDistM(ll(0, 0), k.slice('rooms:'.length)) <= ROOM_NEAR_M);
  }
  assert.equal(run(false).length, 0);
  kit.__canalRecallRoomKit = true; assert.equal(run(true).length, 0, 'the kit: no shop waits for a room');
});

test('a ground-floor front (the cut storey) tiers its shop openings the same way; off it is unchanged', () => {
  const gf = hostGroundFloor({ runM: 12, groundM: 3.8, seed: 'hema' })!;
  const E = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 } as never;
  const draw = (extra: object) => groundFloorFrontTris({ template: 'hema', seed: 's', word: 'HEMA', hostLook: true, ...extra } as never, gf, E, 0, 12, 0, 3.8);
  g.__canalRecallShop3dInteriors = false;
  try { assert.deepEqual(draw({ gfRooms: true }), draw({}), 'gfRooms without shop3dInteriors is byte-identical'); } finally { delete g.__canalRecallShop3dInteriors; }
  with3d(() => {
    const inPlace = draw({ gfRooms: true }), walls = draw({ gfRooms: true, roomTier: 'walls' }), rooms = draw({ gfRooms: true, roomTier: 'rooms' });
    assert.ok(inPlace.filter(t => t.tag === 'room').length > 100);
    assert.ok(rooms.length > 100 && rooms.every(t => t.tag === 'room'));
    assert.ok(walls.some(t => t.tag === 'pane') && !walls.some(t => t.tag === 'room'));
  });
});
