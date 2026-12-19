// Room look-ahead (nearRooms.ts ROOM_LEAD_M): how far from a shop its room tile is first asked for on a straight
// approach, rider-centred vs led, over many shop positions and headings. Request distance only (worker meshing comes on top).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CELL_ROOM_LEAD_M, ledPoint, nearRoomTiles, ROOM_LEAD_M, roomTileOf } from './nearRooms.js';
import { cellRoomTileOf, nearCellRoomTiles, CELL_ROOM_NEAR_M, CELL_ROOM_LEAVE_M } from './shopCellRooms.js';

const LAT = 52.37, LNG = 4.89, mLng = 111_320 * Math.cos(LAT * Math.PI / 180), mLat = 110_540;
const at = (x: number, y: number): [number, number] => [LNG + x / mLng, LAT + y / mLat];

/** Median metres between rider and shop when the shop's tile first joins the wanted set, approaching from 200 m. */
function requestDistance(tier: 'rooms' | 'cells', leadM: number): number {
  const out: number[] = [];
  let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  for (let i = 0; i < 300; i++) {
    const shop: [number, number] = [rnd() * 400, rnd() * 400], h = rnd() * 2 * Math.PI, dir: [number, number] = [Math.cos(h), Math.sin(h)];
    const side = 8; // the shop front stands 8 m off the rider's line (pavement + half a street)
    const key = tier === 'rooms' ? roomTileOf(...at(...shop)) : cellRoomTileOf(...at(...shop));
    let prev = new Set<string>();
    for (let s = -200; s <= 0; s += 1) {
      const r: [number, number] = [shop[0] + dir[0] * s - dir[1] * side, shop[1] + dir[1] * s + dir[0] * side];
      const c = ledPoint(at(...r), leadM ? dir : null, leadM);
      prev = tier === 'rooms' ? nearRoomTiles(c, prev) : nearCellRoomTiles(c, prev, { near: CELL_ROOM_NEAR_M, leave: CELL_ROOM_LEAVE_M });
      if (prev.has(key)) { out.push(Math.hypot(-s, side)); break; }
    }
  }
  out.sort((a, b) => a - b);
  return out[out.length >> 1];
}

test('room look-ahead asks for rooms ahead earlier, by about the lead', () => {
  const rooms0 = requestDistance('rooms', 0), rooms1 = requestDistance('rooms', ROOM_LEAD_M);
  const cells0 = requestDistance('cells', 0), cells1 = requestDistance('cells', CELL_ROOM_LEAD_M);
  console.log(`median request distance: template rooms ${rooms0.toFixed(0)} -> ${rooms1.toFixed(0)} m, cell rooms ${cells0.toFixed(0)} -> ${cells1.toFixed(0)} m`);
  assert.ok(rooms1 >= rooms0 + ROOM_LEAD_M * 0.8, `${rooms0} -> ${rooms1}`);
  assert.ok(cells1 >= cells0 + CELL_ROOM_LEAD_M * 0.8, `${cells0} -> ${cells1}`);
});

test('a led point with no heading is the rider', () => {
  assert.deepEqual(ledPoint([4.9, 52.3], null, 30), [4.9, 52.3]);
});
