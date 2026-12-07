import assert from 'node:assert/strict';
import test from 'node:test';
import { loadSliceParts } from './loadSlice';
import { liftRanges } from './bakedCoarse';
import { stepScan } from './liftRestart';

test('?loadSlice: default bases, ground, trees, publish and regroup, =all every part, =0 none, a list the listed parts, the window switch when the URL is silent', () => {
  assert.deepEqual([...loadSliceParts('')].sort(), ['bases', 'ground', 'publish', 'regroup', 'trees']);
  assert.deepEqual([...loadSliceParts('?loadSlice=1')].sort(), ['bases', 'ground', 'publish', 'regroup', 'trees']);
  assert.deepEqual([...loadSliceParts('?loadSlice=all')].sort(), ['bases', 'ground', 'publish', 'regroup', 'trees']);
  assert.equal(loadSliceParts('?a=1&loadSlice=0').size, 0);
  assert.equal(loadSliceParts('?loadSlice=off').size, 0);
  assert.deepEqual([...loadSliceParts('?loadSlice=ground,trees')].sort(), ['ground', 'trees']);
  assert.deepEqual([...loadSliceParts('?loadSlice=bases,nope')], ['bases']);
  assert.equal(loadSliceParts('', false).size, 0);
  assert.deepEqual([...loadSliceParts('', 'trees')], ['trees']);
  assert.equal(loadSliceParts('?loadSlice=all', false).size, 5, 'the URL wins');
});

test('liftRanges with checkMask 3 stops within 4 slow bases of the deadline and ends where an unbounded lift does', () => {
  const n = 64, positions = new Float32Array(n * 3), ranges = new Map<string, { start: number; count: number }>();
  for (let i = 0; i < n; i++) ranges.set(`b${i}`, { start: i, count: 1 });
  const base = (id: string) => Number(id.slice(1)) / 10;
  let clock = 0;
  const now = () => clock;
  const slow = (id: string) => { clock += 1; return base(id); }; // each base costs 1 ms
  const run = (mask: number) => {
    const pos = positions.slice(), pending = [...ranges.keys()], applied = new Map<string, number>();
    const first = liftRanges(pos, ranges, pending, applied, slow, clock + 2, now, 1, null, mask);
    let slices = 1;
    while (pending.length) { liftRanges(pos, ranges, pending, applied, slow, clock + 2, now, 1, null, mask); slices++; }
    return { first: first.done, slices, pos };
  };
  const coarse = run(31), fine = run(3);
  assert.equal(coarse.first, 31);
  assert.equal(fine.first, 3);
  assert.ok(fine.slices > coarse.slices);
  assert.deepEqual(fine.pos, coarse.pos);
});

test('stepScan with checkMask 3 reads the clock every 4 boxes', () => {
  const ids = Array.from({ length: 40 }, (_, i) => `b${i}`), boxes = new Float64Array(40 * 4);
  let clock = 0;
  const scan = { since: 0, cursor: 0, queued: 0, changed: false, pending: new Set<string>() } as any;
  const done = stepScan(scan, ids, boxes, () => { clock += 1; return false; }, () => {}, 2, () => clock, 3);
  assert.equal(done, false);
  assert.equal(scan.cursor, 3);
});
