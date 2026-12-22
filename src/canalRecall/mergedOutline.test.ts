import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { FootprintGeometry, Ring } from './buildingGeometry';
import { gainsGround, netAreaM2 } from './mergedOutline';

const LNG = 4.88, LAT = 52.37, KX = 111_320 * Math.cos(LAT * Math.PI / 180), KY = 111_320;
/** A rectangle in metres from a corner in Amsterdam. */
const box = (x0: number, y0: number, x1: number, y1: number): Ring => ([[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]] as const).map(([x, y]) => [LNG + x / KX, LAT + y / KY]);
const poly = (...rings: Ring[]): FootprintGeometry => ({ type: 'Polygon', coordinates: rings });

test('holes are not ground', () => {
  assert.ok(Math.abs(netAreaM2([[box(0, 0, 20, 20), box(5, 5, 15, 15)]]) - 300) < 2);
});

test('an outline with a courtyard cut out of the same plot is kept', () => {
  assert.equal(gainsGround(poly(box(0, 0, 20, 20), box(5, 5, 15, 15)), poly(box(0, 0, 20, 20))), false);
});

test('an ensemble outline, courtyard and all, is not one house of it (Prinsengracht 328-332)', () => {
  assert.equal(gainsGround(poly(box(0, 0, 28, 18), box(2, 2, 6, 6)), poly(box(0, 6, 24, 12))), true);
});

test('a small mapping difference is not a neighbour', () => {
  assert.equal(gainsGround(poly(box(0, 0, 6.5, 12)), poly(box(0, 0, 6, 11))), false);
  assert.equal(gainsGround(poly(box(0, 0, 5, 5)), poly(box(0, 0, 3, 3))), false);
});
