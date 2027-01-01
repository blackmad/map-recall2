// Gebrouwen, Jan Pieter Heijestraat 119D (feedback 1965242d): the shop stopped at its corner, the side street was a plain wall.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bayFronts } from './mesh.ts';
import { M_PER_DEG_LAT, bayLengthM, mPerDegLng } from './frame.ts';
import { SIDE_BAY_OUT_M, joinSides, sideBayOf, wallOutM, wallLine } from './sideBays.ts';
import type { RetailBay } from './types.ts';

const origin = { lng: 4.8643, lat: 52.3625 }, kx = mPerDegLng(origin.lat);
const ll = (x: number, y: number): [number, number] => [origin.lng + x / kx, origin.lat + y / M_PER_DEG_LAT];
const front = (x0: number, x1: number): RetailBay => ({ pandId: 'p', model: 'm', mode: 'open', a: ll(x0, 0), b: ll(x1, 0), y0: 0.1, y1: 3.4, depthM: 4, paint: '#222222', clearM: 3 });
// The front faces south; the side street runs along the east wall, x = 12.
const side = sideBayOf({ pandId: 'p', a: ll(12, 0), b: ll(12, 8), n: [1, 0], bearingDeg: 90 }, front(1, 11), kx, M_PER_DEG_LAT);

test('a side bay has the front bay\'s height and paint, stands out of its wall and has neither door nor room', () => {
  assert.equal(side.y1, 3.4); assert.equal(side.paint, '#222222'); assert.equal(side.door, false); assert.equal(side.clearM, 0);
  assert.ok(Math.abs(bayLengthM(side) - 8) < 0.02);
  assert.ok(Math.abs((side.a[0] - origin.lng) * kx - 12 - SIDE_BAY_OUT_M) < 0.01);
});

test('touching pieces of one wall are one side, a step or a corner keeps them apart', () => {
  const n: [number, number] = [0, 1], P = (x0: number, x1: number, y = 0) => ({ a: [x0, y] as [number, number], b: [x1, y] as [number, number], n });
  assert.deepEqual(joinSides([P(0, 3), P(5, 8), P(3.05, 5)]).map(s => [s.a[0], s.b[0]]), [[0, 8]]);
  assert.equal(joinSides([P(0, 3), P(3, 5, 0.6)]).length, 2);
});

test('of two shops in one building the side street is the one at the corner', () => {
  const units = [{ s: [...ll(1, 0), ...ll(5, 0)], template: 'cafe', word: 'WEST' }, { s: [...ll(6, 0), ...ll(11, 0)], template: 'bakery', word: 'EAST' }];
  const pieces = bayFronts([front(1, 11), side], { template: 'cafe', word: 'WEST', at: ll(3, 0), units } as unknown as Parameters<typeof bayFronts>[1], origin);
  const s = pieces.filter(p => p.pandBay === 1);
  assert.equal(s.length, 1);
  assert.equal(s[0].front.template, 'bakery');
  assert.equal(s[0].front.word, 'EAST', 'the name stands on the side street too');
});

test('a wall that stands out of the register\'s line carries its shop front with it (Leidsestraat 2, 0.37 m: the glass was hidden)', () => {
  assert.equal(wallOutM([...Array(100).fill(0.37), 0.55, 0.55, -3]), 0.37);
  assert.equal(wallOutM([2, 2, 2, 2, 2, 2]), 0);
  const far = sideBayOf({ pandId: 'p', a: ll(12, 0), b: ll(12, 8), n: [1, 0], bearingDeg: 90, wallM: 0.37 }, front(1, 11), kx, M_PER_DEG_LAT);
  assert.ok(Math.abs((far.a[0] - origin.lng) * kx - 12.37 - SIDE_BAY_OUT_M) < 0.01);
});

test('a wall askew of the line is met at both ends, a straight one with one number', () => {
  const reads = (at: (s: number) => number) => Array.from({ length: 48 }, (_, i): [number, number] => [(i + 0.5) / 48, at((i + 0.5) / 48)]);
  assert.equal(wallLine(reads(() => 0.1)), 0.1);
  const [a, b] = wallLine(reads(s => 0.3 - 0.2 * s)) as [number, number];
  assert.ok(Math.abs(a - 0.3) < 0.01 && Math.abs(b - 0.1) < 0.01);
});

test('a side wall the model opened itself takes no roomless side bay (Xenos, Bilderdijkstraat)', async () => {
  const { sideAlreadyOpen } = await import('./sideBays.ts');
  const kx = mPerDegLng(52.3675), ky = M_PER_DEG_LAT, at = (x: number, y: number): [number, number] => [4.872 + x / kx, 52.3675 + y / ky];
  // A wall running north, 20 m long, facing west.
  const side = { a: at(0, 0), b: at(0, 20), n: [-1, 0] as [number, number] };
  assert.equal(sideAlreadyOpen(side, [{ a: at(-0.2, 9), b: at(-0.2, 19) }], kx, ky), true, 'an open bay along the wall');
  assert.equal(sideAlreadyOpen(side, [{ a: at(0, 0), b: at(-8, 0) }], kx, ky), false, 'the front round the corner');
  assert.equal(sideAlreadyOpen(side, [{ a: at(-3, 5), b: at(-3, 15) }], kx, ky), false, 'a bay 3 m out is not on this wall');
  assert.equal(sideAlreadyOpen(side, [{ a: at(0, 25), b: at(0, 30) }], kx, ky), false, 'past the end of the side');
});
