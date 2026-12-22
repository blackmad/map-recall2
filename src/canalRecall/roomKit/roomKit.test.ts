import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { layoutRoom, recipeFor } from './layout.js';
import { MODULES } from './modules.js';
import { PLANS, type Kind } from './plans.js';
import { decodePack } from './pack.js';
import { collectSlots, recordSlot, roomsOfSlots, type RoomSlot } from './slots.js';
import { kitSlot } from './shopSlot.js';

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
  for (const trade of KINDS) for (const W of [1.2, 2.4, 5.6, 11]) for (const D of [1.5, 2.4, 4.5]) for (const H of [2.2, 3.4]) {
    const room = { W, D, H, sill: 0.4, bays: [[-W / 2 + 0.05, W / 2 - 0.05]] as Array<[number, number]> }, items = layoutRoom(trade, room, 7);
    assert.deepEqual(items, layoutRoom(trade, room, 7));
    for (const i of items) { assert.ok(ids.has(i.id), i.id); assert.ok(Math.abs(i.x) <= W / 2 + 1e-6 && i.y >= -1e-6 && i.y <= D, `${i.id} at ${i.x},${i.y} in ${W}x${D}`); assert.ok(i.z <= H); }
  }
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
