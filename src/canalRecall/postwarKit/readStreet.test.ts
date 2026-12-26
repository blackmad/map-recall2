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
