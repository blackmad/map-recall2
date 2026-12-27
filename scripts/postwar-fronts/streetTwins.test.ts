import test from 'node:test';
import assert from 'node:assert/strict';
import { frontWall, isMirrored, streetTwin } from './streetTwins.ts';
import type { StreetWall } from './street-walls-list.ts';

/** A row of three along x that looks south (left end west), its back 40 m from a street, its front 9 m. */
const wall = (id: string, x: number, lenM = 12, streetM: number | null = 9, bearingDeg = 180): StreetWall => ({ id, block: 'b', year: 1951, storeys: 4, left: bearingDeg === 180 ? { x, y: 0 } : { x: x + lenM, y: 10 }, right: bearingDeg === 180 ? { x: x + lenM, y: 0 } : { x, y: 10 }, lenM, topM: 13.6, bearingDeg, streetM });
const pand = (id: string, x: number, lenM = 12) => [wall(id, x, lenM), wall(id, x, lenM, 40, 0)];

test('the front is the wall of that length nearest its street', () => {
  assert.equal(frontWall([wall('a', 0, 12, 40, 0), wall('a', 0)], 12)?.bearingDeg, 180);
  assert.equal(frontWall([wall('a', 0, 12, null)], 12), null);
});

test('flats of the same size share a front, the other end of the row mirrored', () => {
  const [west, mid, east] = [pand('west', 0), pand('mid', 12, 14), pand('east', 26)], all = [...west, ...mid, ...east], reads = [west[0]];
  assert.equal(streetTwin(mid, reads), null);
  const twin = streetTwin(east, reads)!;
  assert.deepEqual([twin.wall.id, twin.wall.bearingDeg, twin.read.id], ['east', 180, 'west']);
  assert.equal(isMirrored(twin.read, twin.wall, all), true);
  assert.equal(streetTwin(east.map(w => ({ ...w, year: 1960 })), reads), null);
});
