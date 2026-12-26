import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { bikeRoomFor, bikeRoomOf, BIKE_ROOM_MAX_M, type BikeRoomRow } from './bikeRoom.js';
import type { RoadClass } from './ownGround/roadCells.js';
import { outsideProps, parkingSlant, SHOP_PROPS } from './shopProps/layout.js';

const wall = { x0: 0, y0: 0, x1: 6, y1: 0, nx: 0, ny: -1 };
/** Pavement from the wall out to `kerb`, a cycle path beyond it. */
const street = (kerb: (x: number) => number) => (x: number, y: number): RoadClass | null => (y > 0 ? null : -y <= kerb(x) ? 'foot' : 'cycle');

test('the pavement ends at the first cycle path, road or parking place, at its narrowest along the wall', () => {
  assert.ok(Math.abs(bikeRoomOf(wall, street(() => 2.4))! - 2.4) < 0.11);
  assert.ok(Math.abs(bikeRoomOf(wall, street(x => (x > 2 && x < 3 ? 1.6 : 3)))! - 1.6) < 0.11);
  assert.equal(bikeRoomOf(wall, street(() => 40)), BIKE_ROOM_MAX_M);
});

test('a crack in the survey is no kerb, a stoop at the wall is stepped over, and a wall with no pavement has no row', () => {
  const crack = (x: number, y: number): RoadClass | null => (-y > 1.02 && -y < 1.12 ? null : street(() => 3)(x, y));
  assert.ok(bikeRoomOf(wall, crack)! > 2.8);
  assert.ok(bikeRoomOf(wall, (x, y) => (-y < 0.5 ? null : street(() => 3)(x, y)))! > 2.8);
  assert.equal(bikeRoomOf(wall, () => 'carriage'), null);
  assert.equal(bikeRoomOf(wall, () => null), null);
});

const rows = (JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../../public/data/extracts/amsterdam/shop-templates.json'), 'utf8')) as { bikeRoom: Record<string, BikeRoomRow[]> }).bikeRoom;

test('Rijwielhandel Oud West: a bike fits square to both walls (the guess gave 1.7 m, cut short by the cycle path)', () => {
  const at = rows['NL.IMBAG.Pand.0363100012155455'];
  assert.equal(at.length, 2);
  for (const [lng, lat, m] of at) {
    assert.equal(bikeRoomFor(at, [lng, lat]), m);
    assert.ok(m >= 2.3, `${m} m`);
  }
  assert.equal(bikeRoomFor(at, [at[0][0] + 0.001, at[0][1]]), undefined);
  assert.equal(bikeRoomFor(undefined, [4.9, 52.37]), undefined);
});

test('a bike stands square to the wall on 2.1 m of pavement and keeps off the road there', () => {
  assert.equal(parkingSlant(2.1 - 0.15 - 0.05), 0);
  const tris = outsideProps(SHOP_PROPS.bike!, [[0, 6]], 'fiets', 2.1), ys = tris.flatMap(t => t.p.map(p => Math.abs(p[1])));
  assert.ok(ys.length > 0);
  assert.ok(Math.max(...ys) < 2.15, `reaches ${Math.max(...ys)} m`);
});
