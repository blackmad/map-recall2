import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { fitRoom, type DepthSpan } from './fit.js';
import { layoutRoom, recipeFor } from './layout.js';
import { MODULES } from './modules.js';
import { PLANS, type Kind } from './plans.js';
import { decodePack } from './pack.js';
import { BAY_MERGE_GAP_M, HALL_DEPTH_M, KIT_DEPTH_M, collectSlots, recordSlot, roomDepthOf, roomsOfSlots, type RoomSlot } from './slots.js';
import { kitSlot } from './shopSlot.js';
import { retailFrontTris, shopCellFillTris } from '../retailFront.js';

const TRADES = [...new Set(MODULES.map(m => m.trade))].filter(t => t !== 'any'), KINDS = Object.keys(PLANS) as Kind[];
const slot = (o: Partial<RoomSlot> = {}): RoomSlot => ({ id: 'a', key: 'x', trade: 'shoes', seed: 'a', e: { x0: 10, y0: 5, ux: 1, uy: 0, nx: 0, ny: -1 }, c0: 0, c1: 2, r0: 0, r1: 2, z0: 0, z1: 2.6, depth: 4, sill: 0.4, ...o });

test('the shipped packs hold every module at three levels, inside its box', () => {
  for (const trade of [...TRADES, 'any'] as const) {
    const file = fs.readFileSync(`public/canal-drive/room-kit/${trade}.bin`), pack = decodePack(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
    assert.deepEqual(pack.modules.map(m => m.id), MODULES.filter(m => m.trade === trade).map(m => m.id), `${trade}: run scripts/room-kit/build.ts`);
    for (const m of pack.modules) { assert.equal(m.levels.length, 3); assert.ok(m.levels[2].in <= m.levels[0].in * 2 && m.levels[2].in > 0, m.id); for (const l of m.levels) for (const i of new Uint16Array(pack.buffer, l.i, l.in)) if (i >= l.vn) assert.fail(`${m.id}: index past its vertices`); }
  }
});

test('a room is filled from modules that exist, inside its walls, the same on every visit', () => {
  const ids = new Set(MODULES.map(m => m.id));
  for (const trade of KINDS) for (const W of [1.2, 2.4, 5.6, 11]) for (const D of [0.6, 1, 1.5, 2.4, 4.5]) for (const H of [2.2, 3.4]) {
    const room = { W, D, H, sill: 0.4, bays: [[-W / 2 + 0.05, W / 2 - 0.05]] as Array<[number, number]> }, items = layoutRoom(trade, room, 7);
    assert.deepEqual(items, layoutRoom(trade, room, 7));
    for (const i of items) { assert.ok(ids.has(i.id), i.id); assert.ok(Math.abs(i.x) <= W / 2 + 1e-6 && i.y >= -1e-6 && i.y <= D, `${i.id} at ${i.x},${i.y} in ${W}x${D}`); assert.ok(i.z <= H); }
  }
});

test('a slanted plot keeps a deep room and lets its side wall follow the slant', () => {
  const plot = (depthAt: (a: number) => number, W: number): DepthSpan[] => Array.from({ length: Math.round(W / 0.15) }, (_, i) => [i * 0.15, (i + 1) * 0.15, Math.min(depthAt(i * 0.15), depthAt((i + 1) * 0.15))]);
  assert.deepEqual(fitRoom([[0, 5, 9]], 0, 5, 4.5), { depth: 4.5, tl: 0, tr: 0 });
  assert.deepEqual(fitRoom([[0, 5, 2]], 0, 5, 4.5), { depth: 2, tl: 0, tr: 0 });
  assert.equal(fitRoom([[0, 5, 0.5]], 0, 5, 4.5), null, 'too shallow all along');
  // The right wall leaves the glass at 72 degrees: 0.3 m deep at the corner, 4.5 m at 1.3 m from it.
  const spans = plot(a => Math.min(4.5, 0.3 + (6 - a) * 3.1), 6), fit = fitRoom(spans, 0, 6, 4.5)!;
  assert.equal(fit.tl, 0); assert.ok(fit.depth >= 4 && fit.tr > 0.9 && fit.tr < 1.7, JSON.stringify(fit));
  for (const [a0, , d] of spans) { const y = a0 <= 6 - fit.tr ? fit.depth : fit.depth * (6 - a0) / fit.tr; assert.ok(y <= d + 0.5, `${a0}: ${y} in ${d}`); }
  // Its goods stay inside the slanted walls.
  for (const kind of KINDS) for (const [tl, tr] of [[1.4, 0], [0, 1.4], [0.8, 1.2]]) for (const W of [2.6, 4, 7.8]) {
    const D = 4.2, items = layoutRoom(kind, { W, D, H: 2.6, sill: 0.4, bays: [[-W / 2 + 0.05, W / 2 - 0.05]], tl, tr }, 7);
    for (const i of items) { const k = 1 - i.y / D; assert.ok(i.x >= -W / 2 + tl * k - 1e-6 && i.x <= W / 2 - tr * k + 1e-6, `${kind} ${W}: ${i.id} at ${i.x},${i.y}`); }
  }
  // Mirrored with the wall's direction: the shallow end stays the shallow end.
  const [room] = roomsOfSlots([slot({ c1: 6, r1: 6, spans })]), [flipped] = roomsOfSlots([slot({ e: { x0: 16, y0: 5, ux: -1, uy: 0, nx: 0, ny: -1 }, c1: 6, r1: 6, spans })]);
  assert.ok(((room.tl ?? 0) > 0) !== ((room.tr ?? 0) > 0)); assert.equal(room.tl, flipped.tr); assert.equal(room.tr, flipped.tl);
});

test('two shops of a trade differ; a named shop keeps its look', () => {
  assert.equal(new Set([1, 2, 3, 4, 5, 6].map(s => recipeFor('shoes', 'some-shop', s).palette.join())).size > 1, true);
  assert.deepEqual(recipeFor('shoes', 'timberland', 1), recipeFor('shoes', 'timberland', 99));
});

test('bays of one front share a room; other walls, shops and repeats do not', () => {
  const rooms = roomsOfSlots([slot(), slot(), slot({ c0: 3, c1: 5, r0: 3, r1: 5, depth: 3 }), slot({ c0: 12, c1: 14, r0: 12, r1: 14 }), slot({ id: 'b' }), slot({ e: { x0: 10, y0: 5, ux: 0, uy: 1, nx: 1, ny: 0 } })]);
  assert.equal(rooms.length, 4);
  const [first] = rooms;
  assert.equal(first.W, 5); assert.equal(first.D, 3); assert.equal(first.bays.length, 2);
  // The back wall stands inside the building, D behind the glass; the axes make a right-handed room.
  assert.deepEqual(first.at, [12.5, 8]); assert.equal(first.ax[0] * first.ay[1] - first.ax[1] * first.ay[0], 1);
});

test('a bay goes to the kit only with the switch on, in a chunk build, for a trade it has', () => {
  const g = globalThis as { __canalRecallRoomKit?: boolean }, e = slot().e;
  const ask = (template: string, tier: 'walls' | 'rooms' = 'walls') => collectSlots(() => kitSlot({ template, seed: 'p', roomTier: tier } as never, e, 0, 3, 0, 2.6, undefined, 4));
  try {
    g.__canalRecallRoomKit = false; assert.deepEqual(ask('shoes'), { value: false, slots: [] });
    g.__canalRecallRoomKit = true;
    assert.equal(ask('shoes').value, true); assert.equal(ask('shoes').slots.length, 1);
    assert.equal(ask('shoes', 'rooms').value, true, 'the rooms chunk leaves it out too'); assert.equal(ask('shoes', 'rooms').slots.length, 0);
    assert.equal(kitSlot({ template: 'shoes', seed: 'p', roomTier: 'walls' } as never, e, 0, 3, 0, 2.6, undefined, 4), false, 'nobody collects: the bay keeps its triangles');
    assert.equal(ask('no-such-trade').value, false);
  } finally { delete g.__canalRecallRoomKit; }
  recordSlot(slot());
});

test('a shop shows through its door: the room that reaches past it, else an aisle behind the leaf', () => {
  const door = (c0: number, c1: number) => slot({ c0, c1, r0: c0, r1: c1, depth: 4.5, door: { recess: 0.6, tl: 0, tr: 0 } });
  assert.equal(roomsOfSlots([slot(), door(2.1, 3.1), slot({ c0: 3.2, c1: 5, r0: 3.2, r1: 5 })]).length, 1, 'between two windows of one room');
  // A door at the end of the windows is part of the room too, and nothing stands on the floor behind it.
  const [room, ...none] = roomsOfSlots([slot(), door(2.1, 3.1), door(2.1, 3.1)]);
  assert.equal(none.length, 0); assert.equal(room.aisle, undefined); assert.equal(room.bays.length, 1); assert.equal(room.doors?.length, 1);
  for (const kind of KINDS) for (let seed = 0; seed < 8; seed++) for (const i of layoutRoom(kind, room, seed)) if (i.shadow && i.y + i.shadow[1] * 2 > room.D - 0.9) for (const [a, b] of room.doors!) assert.ok(i.x + i.shadow[0] <= a + 0.051 || i.x - i.shadow[0] >= b - 0.051, `${kind}: ${i.id} stands in the way in`);
  // Beside a slanted party wall no room is that wide: an aisle of its own behind the leaf.
  const slant = { ...door(2.1, 3.1), door: { recess: 0.6, tl: 0.4, tr: 0 } }, aisle = roomsOfSlots([slot(), slant]).find(r => r.aisle)!;
  assert.ok(Math.abs(aisle.D - 3.9) < 1e-9 && Math.abs(aisle.W - 1) < 1e-9); assert.deepEqual(aisle.at.map(v => +v.toFixed(3)), [12.6, 9.5]);
  for (const kind of KINDS) for (const i of layoutRoom(kind, aisle, 7)) assert.ok(Math.abs(i.x) <= 0.5 && i.y <= 3.9);
});

test('a hand-made building: one room behind a shop\'s bays however wide the pier, never past another shop', () => {
  const at = (c0: number, c1: number, o: Partial<RoomSlot> = {}): RoomSlot => slot({ id: 'b:bay', c0, c1, r0: c0, r1: c1, ...o });
  const [room, ...none] = roomsOfSlots([at(0, 2), at(6, 8), at(9, 11)]);
  assert.equal(none.length, 0); assert.equal(room.W, 11); assert.equal(room.bays.length, 3);
  assert.equal(roomsOfSlots([at(0, 2), at(3, 5, { key: 'other' }), at(6, 8)]).length, 3);
  assert.equal(roomsOfSlots([at(0, 2), at(2 + BAY_MERGE_GAP_M + 1, 2 + BAY_MERGE_GAP_M + 5)]).length, 2);
  // De Opgang's MediaMarkt: window bays, and entrances 0.62 m further in between them. One room, starting at the inner line.
  const e = slot().e, back = (d: number): RoomSlot['e'] => ({ ...e, x0: e.x0 - e.nx * d, y0: e.y0 - e.ny * d });
  const [one, ...others] = roomsOfSlots([at(0, 4), at(5, 7, { e: back(0.62) }), at(8, 12), at(13, 15, { e: back(0.62) })]), [flat] = roomsOfSlots([at(0, 4), at(5, 15)]);
  assert.equal(others.length, 0); assert.equal(one.W, 15); assert.equal(one.bays.length, 4);
  assert.ok(Math.abs(flat.D - one.D - 0.62) < 1e-9, 'the back wall stays where it was');
  assert.equal(roomsOfSlots([at(0, 4), at(5, 7, { e: back(1.4) })]).length, 2, 'a wall further back is another front');
  // HEMA, Ferdinand Bolstraat 93: windows either side of its own entrances, which stand 1.5 m back. A room past them would hang in the porch.
  assert.equal(roomsOfSlots([at(0, 4), at(5, 7, { e: back(1.5) }), at(8, 12)]).length, 3);
});

test('a painted cell\'s window shallow at one end still gets its room (The Barberhood; 129 of 135 flat windows in the centre)', () => {
  const g = globalThis as { __canalRecallRoomKit?: boolean }, before = g.__canalRecallRoomKit, e = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 };
  g.__canalRecallRoomKit = true;
  try {
    const roomDepthM = (a: number) => a < 0.6 ? 0.3 : 4.5, ask = (extra: object) => collectSlots(() => shopCellFillTris({ template: 'shoes', seed: 'p', roomTier: 'walls', ...extra } as never, e, 0, 6, 0, 0.5, 2.6, 0, undefined, 0.3)).slots.length;
    assert.equal(ask({ roomDepthM }), 1);
    assert.equal(ask({}), 0, 'without the depths along the glass it reads as shallow all along');
  } finally { g.__canalRecallRoomKit = before; }
});

test('a supermarket is one deep hall with its way in open (David 2026-12-25)', () => {
  assert.equal(roomDepthOf('albertHeijn', 40), HALL_DEPTH_M); assert.equal(roomDepthOf('albertHeijn', 10), 5.5); assert.equal(roomDepthOf('albertHeijn', 3), 3); assert.equal(roomDepthOf('cafe', 40), KIT_DEPTH_M);
  const ah = (o: Partial<RoomSlot>): RoomSlot => slot({ trade: 'albertHeijn', key: 'ah', depth: HALL_DEPTH_M, ...o }), door = ah({ c0: 0, c1: 1.8, r0: 0, r1: 1.8, z0: 0.02, door: { recess: 0.14, tl: 0, tr: 0 } }), glass = ah({ c0: 1.86, c1: 7, r0: 1.86, r1: 7 });
  const [room, ...more] = roomsOfSlots([door, glass]);
  assert.equal(more.length, 0, 'no closet behind the door'); assert.equal(room.W, 7); assert.equal(room.D, HALL_DEPTH_M); assert.equal(room.bays.length, 1); assert.equal(room.doors?.length, 1);
  const [[d0, d1]] = room.doors!;
  for (const kind of ['albertHeijn', 'supermarket', 'discounter', 'organicShop'] as const) for (const i of layoutRoom(kind, room, 7)) if (i.id !== 'super-strip' && i.y > 1 && Math.abs(i.yaw) < 0.1) assert.ok(i.x + 0.42 <= d0 + 0.45 || i.x - 0.42 >= d1 - 1e-6, `${kind}: ${i.id} at ${i.x} before the door ${d0}..${d1}`);
  assert.ok(layoutRoom('albertHeijn', room, 7).some(i => i.id === 'super-end-bonus'));
  // Windows round the corner: the hall stops before the room behind them.
  const side = ah({ e: { x0: 10, y0: 9, ux: 0, uy: 1, nx: -1, ny: 0 }, c0: 0, c1: 3, r0: 0, r1: 3, depth: KIT_DEPTH_M }), [hall] = roomsOfSlots([door, glass, side]);
  assert.ok(hall.D >= KIT_DEPTH_M && hall.D <= 4.5, String(hall.D));
});

test('a shop door stands on a doorstep as high as the floor of the room behind it (ride note 08727ce5)', () => {
  const g = globalThis as { __canalRecallRoomKit?: boolean; __canalRecallShop3dInteriors?: boolean }, e = slot().e;
  const draw = (rooms?: number[]) => collectSlots(() => retailFrontTris({ template: 'shoes', seed: 'p', word: 'SHOES', ...(rooms ? { rooms } : {}), roomTier: 'walls', roomDepthM: () => 4.5, door: { a0: 2.4, a1: 3.4, depthM: 0.5 } } as never, e, 0.3, 6.3, 0, 3.6));
  try {
    g.__canalRecallRoomKit = true; g.__canalRecallShop3dInteriors = true;
    const { value: tris, slots } = draw([0, 1]);
    const windows = slots.filter(s => !s.door), doors = slots.filter(s => s.door);
    assert.ok(windows.length > 0, 'the windows have rooms'); assert.equal(doors.length, 1);
    const floor = Math.max(...windows.map(s => s.z0));
    assert.ok(floor > 0.1, `the room stands a hand over the pavement (${floor})`);
    // Nothing of the floor shows before the leaf's foot: the step's top covers it, by no more than a threshold.
    assert.ok(doors[0].z0 >= floor && doors[0].z0 <= floor + 0.03, `step ${doors[0].z0}, floor ${floor}`);
    // ...and the step's face goes down to the pavement across the doorway.
    const face = tris.filter(t => t.hex === '#77736b').flatMap(t => t.p.map(q => q[2]));
    assert.ok(face.length > 0); assert.equal(Math.min(...face), 0); assert.ok(Math.abs(Math.max(...face) - doors[0].z0) < 1e-6);
  } finally { delete g.__canalRecallRoomKit; delete g.__canalRecallShop3dInteriors; }
});
