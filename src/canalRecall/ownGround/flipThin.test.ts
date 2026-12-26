// Rounder triangles for ear-clipped ground at a bridge (flipThin.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import earcut from 'earcut';
import { flipThin, RAIL_FLIPS } from './flipThin.js';

const area = (p: number[], a: number, b: number, c: number) => ((p[b * 2] - p[a * 2]) * (p[c * 2 + 1] - p[a * 2 + 1]) - (p[b * 2 + 1] - p[a * 2 + 1]) * (p[c * 2] - p[a * 2])) / 2;
const total = (p: number[], t: ArrayLike<number>) => { let s = 0; for (let i = 0; i < t.length; i += 3) s += Math.abs(area(p, t[i], t[i + 1], t[i + 2])); return s; };
/** Area in triangles under 0.5 m high and over 20 in aspect, as groundAudit.ts counts them. */
const thin = (p: number[], t: ArrayLike<number>) => { let s = 0; for (let i = 0; i < t.length; i += 3) { const v = [t[i], t[i + 1], t[i + 2]], a = Math.abs(area(p, v[0], v[1], v[2])), l = Math.max(...v.map((q, k) => Math.hypot(p[q * 2] - p[v[(k + 1) % 3] * 2], p[q * 2 + 1] - p[v[(k + 1) % 3] * 2 + 1]))); if (l * l / (2 * a || 1e-9) > 20 && 2 * a / l < 0.5) s += a; } return s; };
/** The outline: the directed edges no neighbour answers. */
const outline = (n: number, t: ArrayLike<number>) => { const e = new Set<number>(); for (let i = 0; i < t.length; i += 3) for (let k = 0; k < 3; k++) e.add(t[i + k] * n + t[i + (k + 1) % 3]); return [...e].filter(k => !e.has((k % n) * n + Math.floor(k / n))).sort((a, b) => a - b); };

/** A road's bend, 7 m wide, a corner every metre along both edges. */
const bend = (() => { const p: number[] = [], N = 30; for (let i = 0; i <= N; i++) { const a = i / N; p.push(40 * Math.cos(a), 40 * Math.sin(a)); } for (let i = N; i >= 0; i--) { const a = i / N; p.push(33 * Math.cos(a), 33 * Math.sin(a)); } return p; })();

test('a bend loses its thin fans and keeps its corners, its outline and its area', () => {
  const before = earcut(bend), after = flipThin(bend, before), n = bend.length / 2;
  assert.ok(thin(bend, before) > 20, `${thin(bend, before)}`);
  assert.ok(thin(bend, after) < thin(bend, before) / 10, `${thin(bend, after)}`);
  assert.equal(after.length, before.length);
  assert.ok(Math.abs(total(bend, after) - total(bend, before)) < 1e-9);
  for (let i = 0; i < after.length; i += 3) assert.ok(area(bend, after[i], after[i + 1], after[i + 2]) >= 0);
  // The ring runs counter-clockwise: every side of it, once, that way round.
  assert.deepEqual(outline(n, after), Array.from({ length: n }, (_, i) => i * n + (i + 1) % n).sort((x, y) => x - y));
});

test('a hole stays a hole, and the result does not depend on where the polygon lies', () => {
  const ring = (cx: number, r: number, n: number) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(i / n * 2 * Math.PI), r * Math.sin(i / n * 2 * Math.PI)]).flat();
  const p = [...ring(0, 20, 40), ...ring(2, 6, 16)], before = earcut(p, [40]), after = flipThin(p, before);
  assert.ok(Math.abs(total(p, after) - total(p, before)) < 1e-6);
  for (let i = 0; i < after.length; i += 3) { const x = (p[after[i] * 2] + p[after[i + 1] * 2] + p[after[i + 2] * 2]) / 3, y = (p[after[i] * 2 + 1] + p[after[i + 1] * 2 + 1] + p[after[i + 2] * 2 + 1]) / 3; assert.ok(Math.hypot(x - 2, y) > 5, 'a triangle in the hole'); }
  const far = p.map((v, i) => v + (i % 2 ? -4304 : 8009));
  assert.ok(Math.abs(thin(far, flipThin(far, before)) - thin(p, after)) < 1e-3);
});

test('a corner on another level keeps the triangles it had: no fin of road against a bridge', () => {
  const before = earcut(bend), up = 12, height = (x: number, y: number) => (Math.hypot(x - bend[up * 2], y - bend[up * 2 + 1]) < 1e-6 ? 4 : 0);
  const touching = (t: ArrayLike<number>) => { let s = 0; for (let i = 0; i < t.length; i += 3) if (t[i] === up || t[i + 1] === up || t[i + 2] === up) s += Math.abs(area(bend, t[i], t[i + 1], t[i + 2])); return s; };
  const after = flipThin(bend, before, height);
  assert.ok(touching(after) <= touching(before) + 1e-9, `${touching(before)} -> ${touching(after)}`);
  assert.ok(thin(bend, after) < thin(bend, before) / 2, 'the rest of the bend is still turned');
  // A road on an even slope is flat in this sense.
  assert.deepEqual(flipThin(bend, before, (x, y) => 0.08 * x - 0.05 * y), flipThin(bend, before));
});

test('no turn makes a triangle steeper than LEVEL', () => {
  // The bend as a bank: 1 in 3 across it. Nothing may turn.
  const before = earcut(bend), bank = (x: number, y: number) => (Math.hypot(x, y) - 33) / 3, tri = (t: ArrayLike<number>) => Array.from({ length: t.length / 3 }, (_, i) => [t[i * 3], t[i * 3 + 1], t[i * 3 + 2]].sort((a, b) => a - b).join()).sort();
  assert.deepEqual(tri(flipThin(bend, before, bank)), tri(before));
});

test('a street that dips under a railway is still turned with its own limits', () => {
  // The bend climbs 1 in 5 along x: past LEVEL, within RAIL_FLIPS.
  const before = earcut(bend), climb = (x: number, _y: number) => x / 5;
  assert.ok(Math.abs(thin(bend, flipThin(bend, before, climb)) - thin(bend, before)) < 1e-9);
  assert.ok(thin(bend, flipThin(bend, before, climb, RAIL_FLIPS)) < thin(bend, before) / 2);
});

test('the second round leaves no more needles than the first', () => {
  // Two long sides a metre apart with corners out of step: the rounder pair is not always the smaller needle.
  const p: number[] = [];
  for (let x = 0; x <= 90; x += 15) p.push(x, 0);
  for (let x = 83; x >= 8; x -= 25) p.push(x, 0.9);
  const needles = (t: ArrayLike<number>) => { let s = 0; for (let i = 0; i < t.length; i += 3) { const l = Math.max(...[[0, 1], [1, 2], [2, 0]].map(([a, b]) => Math.hypot(p[t[i + a] * 2] - p[t[i + b] * 2], p[t[i + a] * 2 + 1] - p[t[i + b] * 2 + 1]))), a = Math.abs(area(p, t[i], t[i + 1], t[i + 2])); if (2 * a / l < 0.5 && l * l > 40 * a) s += a; } return s; };
  const before = earcut(p), flat = () => 0, once = flipThin(p, before, flat, { ...RAIL_FLIPS, needle: undefined }), twice = flipThin(p, before, flat, RAIL_FLIPS);
  assert.ok(Math.abs(total(p, twice) - total(p, before)) < 1e-9);
  assert.ok(needles(twice) <= needles(once) + 1e-9, `${needles(once)} -> ${needles(twice)}`);
});
