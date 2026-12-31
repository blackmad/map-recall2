import test from 'node:test';
import assert from 'node:assert/strict';
import { fitRect, roofPiecesForOutline, roofTrianglesForOutline, type RoofPlan } from '../roofMesh.ts';
import { saddleOnWall, seatedOn, streetWalls, wholeWalls } from './frontSaddle.ts';

const O = { lng: 4.9, lat: 52.37 }, KX = 111_320 * Math.cos(O.lat * Math.PI / 180), KY = 110_540, dims = { bayM: 5, storeyM: 3.1, cellM: 1.2 };
type P = [number, number];
/** Brouwersgracht 0363100012173304: a 5.1 m front (the last wall but one) on a plot that widens to 9.6 m, metres. */
const wedge: P[] = [[0, 0], [-8.9, -3.3], [-6.6, -10], [1.5, -15.6], [4, -11.2], [0, 0]];
const front = { a: [1.5, -15.6] as P, b: [4, -11.2] as P };
const facing = (w: { nx: number; ny: number }) => w.nx > 0.7 && w.ny < 0 ? 5 : Infinity;
const deg = (r: P[]) => r.map(([x, y]) => [O.lng + x / KX, O.lat + y / KY]);
const plan = (extra: Partial<RoofPlan>): RoofPlan => {
  const rect = fitRect(wedge.slice(0, -1), 40)!, p: RoofPlan = { kind: 'pitched', gable: 'cornice', riseM: 3.4, dormers: false, material: 'tile', tone: 0.5, seed: 's', chimney: false, accents: true, ...extra };
  return { ...p, clipToOutline: true, pieces: [{ rect, plan: p }] };
};
/** Heights of the roof just behind the front wall, from one end to the other. */
const profile = (p: RoofPlan): number[] => {
  const tris = roofTrianglesForOutline(deg(wedge), O, p, 0, dims, KX, facing), n = [0.87, -0.49];
  return [0.12, 0.3, 0.5, 0.7, 0.88].map(t => {
    const x = front.a[0] + (front.b[0] - front.a[0]) * t - n[0] * 0.5, y = front.a[1] + (front.b[1] - front.a[1]) * t - n[1] * 0.5;
    return Math.max(0, ...tris.flatMap(({ p: [a, b, c] }) => {
      const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      if (Math.abs(d) < 1e-6) return [];
      const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d, v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d;
      return u < 0 || v < 0 || u + v > 1 ? [] : [a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2])];
    }));
  });
};

test('a wedge-shaped house: the point stands over the middle of the front, both sides alike', () => {
  const h = profile(plan({ kind: 'gable', gable: 'plain' }));
  assert.ok(h[2] > h[0] + 1 && h[2] > h[4] + 1 && Math.abs(h[0] - h[4]) < 0.7, h.map(z => z.toFixed(1)).join(' '));
});

test('an undescribed house wears a level cornice there', () => {
  const pieces = roofPiecesForOutline(deg(wedge), O, plan({ undescribed: true }), KX, facing);
  assert.deepEqual(pieces.map(p => [p.plan.kind, p.plan.gable, p.plan.streetEnds]), [['gable', 'cornice', [false, true]]]);
});

test('the saddle holds the whole plan; a wing beside the front stays outside and asks for a lid', () => {
  const rect = fitRect(wedge.slice(0, -1), 40)!, [wall] = streetWalls(wedge, rect, facing).ahead;
  assert.ok(Math.abs(wall.len - Math.hypot(2.5, 4.4)) < 1e-6 && !seatedOn(rect, wall));
  assert.equal(saddleOnWall(wedge, wall)!.lid, false);
  const wing: P[] = [[0, 0], [5, 0], [5, 6], [14, 6], [14, 12], [0, 12], [0, 0]], down = { a: [0, 0] as P, b: [5, 0] as P, nx: 0, ny: -1, len: 5, end: 1 as const };
  assert.equal(saddleOnWall(wing, down)!.lid, true);
  assert.equal(saddleOnWall([[0, 0], [5, 0], [5, 4], [0, 4], [0, 0]], down), null);
});

test('a front filed in two pieces is one wall: the cornice runs from corner to corner, low over the windows, and nothing runs down the corners', () => {
  // Prinsengracht 0363100012172427: 0.7 m of the 6.6 m front turns a few degrees.
  const house: P[] = [[0, 0], [0.7, -0.05], [6.6, 0], [6.6, 14], [0, 14], [0, 0]], down = (w: { nx: number; ny: number }) => w.ny < -0.9 ? 5 : Infinity;
  for (const ring of [house, house.slice().reverse()]) {
    assert.ok(wholeWalls(ring.slice(0, -1)).some(([a, b]) => Math.abs(Math.abs(a[0] - b[0]) - 6.6) < 1e-6));
    const rect = { cx: 3.3, cy: 7, ux: 0, uy: 1, len: 14, wid: 6.6, coverage: 1, maxDev: 0 }, p = plan({ kind: 'gable', gable: 'cornice' });
    // A piece's box is in metres about the ring's first point.
    const tris = roofTrianglesForOutline(deg(ring), O, { ...p, clipToOutline: undefined, pieces: [{ rect, plan: { ...p, pieces: undefined, clipToOutline: undefined } }] }, 10, dims, KX, down);
    const white = tris.filter(t => (t.part === 'trim' || t.part === 'decal') && t.n[1] < -0.9).flatMap(t => t.p);
    const xs = white.map(q => q[0]), zs = white.map(q => q[2]);
    assert.ok(Math.min(...xs) < 0.01 && Math.min(...xs) > -0.15 && Math.max(...xs) > 6.59 && Math.max(...xs) < 6.75, `${Math.min(...xs)} ${Math.max(...xs)}`);
    assert.ok(Math.min(...zs) > 9.7 && Math.max(...zs) < 10.7, `${Math.min(...zs)} ${Math.max(...zs)}`);
  }
});
