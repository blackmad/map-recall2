import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BENCH_CLEAR_M, clearBenches, duplicateLines, type ClearLine } from './benchClearance.js';
import type { Vec2 } from './surface.js';

// Feedback 9a4d3e2c: the planter by the Brede School De Kinkerbuurt (parks-v1 -3_-1), a `wall` ring with ten OSM
// benches on its vertices. Metres in the game's local frame (cell decimetres / 10).
const PLANTER: Vec2[] = [[-2193.8, -807.3], [-2196.5, -808.4], [-2199.3, -807.3], [-2199.9, -806.6], [-2200.5, -804.5], [-2199.3, -801.7], [-2196.8, -800.6], [-2196.5, -800.6], [-2193.8, -801.7], [-2192.6, -804.5], [-2193.8, -807.3]];
const ON_PLANTER: Vec2[] = [[-2193.8, -807.3], [-2196.5, -808.4], [-2199.3, -807.3], [-2200.5, -804.5], [-2192.6, -804.5], [-2199.3, -801.7], [-2193.8, -801.7], [-2196.8, -800.6]];

function dist(line: readonly Vec2[], [x, y]: Vec2): number {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
    best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return best;
}
function inside(ring: readonly Vec2[], [x, y]: Vec2): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if ((ring[i][1] > y) !== (ring[j][1] > y) && x < ((ring[j][0] - ring[i][0]) * (y - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) c = !c;
  return c;
}

test('9a4d3e2c: benches on the planter ring stand outside it, clear of the wall, backs to it', () => {
  const lines: ClearLine[] = [{ pts: PLANTER, closed: true }];
  const out = clearBenches(ON_PLANTER.map(p => ({ p, a: 0.414 })), lines);
  assert.equal(out.length, ON_PLANTER.length);
  const cx = -2196.5, cy = -804.5;
  for (const b of out) {
    assert.ok(dist(PLANTER, b.p) >= BENCH_CLEAR_M - 0.02, `bench at ${b.p} is ${dist(PLANTER, b.p).toFixed(2)} m from the wall`);
    assert.ok(!inside(PLANTER, b.p), `bench at ${b.p} inside the planter`);
    // Facing away from the planter's centre (the sitter's back to the wall).
    const out = [b.p[0] - cx, b.p[1] - cy], f = [Math.cos(b.a), Math.sin(b.a)];
    assert.ok(out[0] * f[0] + out[1] * f[1] > 0, `bench at ${b.p} faces the planter`);
  }
});

test('a bench clear of every line is the same object (byte-identical cells)', () => {
  const b = { p: [10, 10] as Vec2, a: 1 };
  const out = clearBenches([b], [{ pts: PLANTER, closed: true }, { pts: [[0, 0], [5, 0]], closed: false }]);
  assert.equal(out[0], b);
  assert.deepEqual(clearBenches([b], []), [b]);
});

test('open line: a bench keeps its side; one exactly on the line goes the way it faces', () => {
  const fence: ClearLine = { pts: [[0, 0], [10, 0]], closed: false };
  const [left] = clearBenches([{ p: [5, 0.2], a: 0 }], [fence]);
  assert.ok(Math.abs(left.p[0] - 5) < 1e-9 && Math.abs(left.p[1] - BENCH_CLEAR_M) < 1e-9);
  assert.ok(Math.abs(left.a - Math.PI / 2) < 1e-9);
  const [on] = clearBenches([{ p: [5, 0], a: -Math.PI / 2 }], [fence]);
  assert.ok(Math.abs(on.p[1] + BENCH_CLEAR_M) < 1e-9);
});

test('a bench inside a hedge block leaves by the nearest edge', () => {
  const hedge: ClearLine = { pts: [[0, 0], [10, 0], [10, 4], [0, 4], [0, 0]], closed: true };
  const [b] = clearBenches([{ p: [5, 1], a: 0 }], [hedge]);
  assert.ok(Math.abs(b.p[0] - 5) < 1e-9 && Math.abs(b.p[1] + BENCH_CLEAR_M) < 1e-9, `${b.p}`);
});

test('duplicate lines: the planter ring twice (other start, other direction) is one ring; another kind is not a duplicate', () => {
  const again = [...PLANTER.slice(4, -1), ...PLANTER.slice(0, 5)].reverse();
  const dup = duplicateLines([{ k: 'wall', pts: PLANTER }, { k: 'fence', pts: PLANTER }, { k: 'wall', pts: again }, { k: 'wall', pts: [[0, 0], [1, 1]] }]);
  assert.deepEqual([...dup], [2]);
});
