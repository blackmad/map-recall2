import test from 'node:test';
import assert from 'node:assert/strict';
import { formatReadStreet, mirrorStreet, parseReadStreet, streetFrontText, streetOnRun } from './readStreet.ts';

const TEXT = '138@88 2.25.21.39 d62.71.0.21 s62.72.25.110 bo15.36.16#4c8f5c.26.35.36 bP98.120.45#e4e2da g98.122.21#7d8a90';
test('a street front reads and writes the same text', () => {
  const read = parseReadStreet(TEXT)!;
  assert.equal(formatReadStreet(read), TEXT);
  assert.equal(read.bearingDeg, 88);
  assert.deepEqual(read.stairs, [{ a0: 6.2, a1: 7.2, footM: 2.5, headM: 11 }]);
  assert.deepEqual(read.balconies.map(b => [b.front, !!b.framed, b.door?.headM]), [['bars', false, 3.6], ['panel', true, undefined]]);
  assert.deepEqual(read.garages, [{ a0: 9.8, a1: 12.2, headM: 2.1, hex: '#7d8a90' }]);
  for (const bad of ['', '138@88 g98.122.21', '138 2.25.21.39', '138@88 s72.62.25.110', '138@88 bo15.36.16', '138@88 bx15.36.16#4c8f5c']) assert.equal(parseReadStreet(bad), null, bad);
});

test('the published table gives a pand its design, its bearing and its hand', () => {
  const table = { designs: ['138 2.25.21.39 s62.72.25.110'], pands: { a: '0@88', b: '0@268m' } };
  assert.equal(streetFrontText(table, 'a'), '138@88 2.25.21.39 s62.72.25.110');
  assert.equal(streetFrontText(table, 'c'), undefined);
  const plain = parseReadStreet(streetFrontText(table, 'a')!)!, other = parseReadStreet(streetFrontText(table, 'b')!)!;
  assert.deepEqual(formatReadStreet(other), formatReadStreet({ ...mirrorStreet(plain), bearingDeg: 268 }));
});

test('a front stands on the wall it was read on, not on the back or a shorter wall', () => {
  const read = parseReadStreet(TEXT)!, wall = { lenM: 13.8, topM: 13.6, nx: 1, ny: 0, ltr: true };
  const there = streetOnRun(read, wall)!;
  assert.equal(there.openings.length, 2);
  assert.equal(streetOnRun(read, { ...wall, nx: -1 }), null);
  assert.equal(streetOnRun(read, { ...wall, lenM: 10 }), null);
  const back = streetOnRun(read, { ...wall, ltr: false })!;
  assert.ok(Math.abs(back.stairs[0].a0 - (13.8 - there.stairs[0].a1)) < 1e-9);
  // A lower building keeps the parts that fit under its top.
  assert.equal(streetOnRun(read, { ...wall, topM: 5 })!.balconies.length, 1);
});

test('a balcony read up to the end of the front stays inside the wall, also seen the other way', () => {
  const read = parseReadStreet('130@90 20.40.10.25 bO0.22.15#9aa39e bO88.130.15#9aa39e')!;
  for (const ltr of [true, false]) for (const b of streetOnRun(read, { lenM: 12.95, topM: 14, nx: 1, ny: 0, ltr })!.balconies) assert.ok(b.a0 >= 0.05 && b.a1 <= 12.9 && b.a1 - b.a0 > 2);
});

test('a balcony with nothing behind it gets a door, one with a window behind it does not', () => {
  const read = parseReadStreet('130@90 20.40.40.55 bO15.45.30#9aa39e bO80.110.30#9aa39e')!, [window, bare] = streetOnRun(read, { lenM: 13, topM: 14, nx: 1, ny: 0, ltr: true })!.balconies;
  assert.equal(window.door, undefined);
  assert.ok(Math.abs(bare.door!.a0 - 9.05) < 1e-6 && Math.abs(bare.door!.headM - 5.2) < 1e-6);
});
