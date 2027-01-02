import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {arcPoints, Ribbon} from './ribbon';

const collect = () => {
  const parts: T.BufferGeometry[] = [];
  return {parts, b: {add: (g: T.BufferGeometry) => { parts.push(g); }} as unknown as BuildingTools};
};

test('arcPoints keeps the radius and both ends', () => {
  const p = arcPoints([2, -1], 3, 90, 0);
  assert.ok(p.every(([x, z]) => Math.abs(Math.hypot(x - 2, z + 1) - 3) < 1e-9));
  assert.ok(Math.hypot(p[0][0] - 2, p[0][1] - 2) < 1e-9);
  assert.ok(Math.hypot(p.at(-1)![0] - 5, p.at(-1)![1] + 1) < 1e-9);
});

test('a ribbon measures along the line and steps out of the wall at a mitre', () => {
  const {b} = collect(), r = new Ribbon(b, [[0, 0], [4, 0], [4, -3]]);
  assert.equal(r.len, 7);
  assert.equal(+r.ground(2, 0.5)[1].toFixed(6), 0.5); // along a wall the offset line stays parallel to it
  assert.deepEqual(r.ground(4, 0.5).map(v => +v.toFixed(6)), [4.5, 0.5]); // the corner itself, half a metre out of both walls
});

test('a sheet looks out of the wall and a box is closed', () => {
  const {b, parts} = collect(), r = new Ribbon(b, [[0, 0], [4, 0], [4, -3]]);
  r.sheet(0, r.len, 0, 2, 0, 'brick'); r.box(1, 6, 1, 1.2, 0, 0.1, 'brick');
  const n = parts[0].getAttribute('normal');
  for (let i = 0; i < n.count; i++) assert.ok(n.getX(i) + n.getZ(i) > 0.99);
  // every edge of a closed body is walked once each way
  const p = parts[1].getAttribute('position'), edges = new Map<string, number>(), at = (i: number) => [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(5)).join();
  for (let i = 0; i < p.count; i += 3) for (const [u, v] of [[i, i + 1], [i + 1, i + 2], [i + 2, i]]) { const k = `${at(u)}>${at(v)}`, back = `${at(v)}>${at(u)}`; if (edges.has(back)) edges.delete(back); else edges.set(k, 1); }
  assert.equal(edges.size, 0);
});
