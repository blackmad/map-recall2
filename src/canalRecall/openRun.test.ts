import assert from 'node:assert/strict';
import test from 'node:test';
import { openRun } from './retailHosting.js';

const origin = { lng: 4.89, lat: 52.37 };
const at = (x: number, y = 0): [number, number] => [origin.lng + x / (111_320 * Math.cos(origin.lat * Math.PI / 180)), origin.lat + y / 110_540];
const run = (shut?: Array<[number, number]>) => ({ x0: 0, y0: 0, ux: 1, uy: 0, len: 7.4, parts: [{ e: { shut }, t0: 0, t1: 7.4 }] });

test('Gravenstraat 24: a front stops where the neighbour\'s own wall stands over its footprint', () => {
  const r = openRun(run([[3.4, 7.4]]), at(5), origin);
  assert.equal(r.len, 3.4);
  assert.equal(r.x0, 0);
});

test('the open stretch by the shop\'s point wins, and the parts keep their place on the edge', () => {
  const r = openRun(run([[3, 4]]), at(6), origin);
  assert.ok(Math.abs(r.x0 - 4) < 1e-9 && Math.abs(r.len - 3.4) < 1e-9);
  assert.equal(r.parts[0].t0, -4);
});

test('an open run, and one with no room left, stay as they were', () => {
  const open = run(), full = run([[0.5, 7]]);
  assert.equal(openRun(open, at(1), origin), open);
  assert.equal(openRun(full, at(1), origin), full);
});
