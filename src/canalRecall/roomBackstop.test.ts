// See-through bays (notes 8caeed2e Kinki/Sleutelkoning, Haarlemmerdijk, pand 0363100012167796; 75698eb8): a cell pane the
// walls chunk hides while a room chunk draws must keep something behind its wall cut, or a missing room opens the street
// through the hollow shell. The walls chunk's backstop (retailFront.ts roomBackstop) is that something.
import test from 'node:test';
import assert from 'node:assert/strict';
import { shopCellFillTris, ROOM_BACKSTOP_GAP_M } from './retailFront.js';

const E = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: 1 };
type T = { p: [number, number, number][]; tag?: string };
/** The nearest triangle a ray from the street at (a, z) straight into the wall meets, front faces only, or Infinity. */
function depthBehind(tris: readonly T[], a: number, z: number): number {
  let best = Infinity;
  for (const { p } of tris) {
    const [A, B, C] = p, e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (n[1] <= 0) continue; // seen from the street (+y) only
    const yy = A[1] - ((a - A[0]) * n[0] + (z - A[2]) * n[2]) / n[1];
    const inside = (P: number[], Q: number[], R: number[]) => { const s = (u: number[], v: number[]) => (v[0] - u[0]) * (z - u[2]) - (v[2] - u[2]) * (a - u[0]); const d1 = s(P, Q), d2 = s(Q, R), d3 = s(R, P); return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)); };
    if (inside(A, B, C) && -yy < best) best = -yy;
  }
  return best;
}

test('a hidden cell pane keeps a backstop in the walls chunk, a room\'s depth behind the glass', () => {
  const input = { template: 'hairdresser', seed: 'NL.IMBAG.Pand.0363100012167796', word: '@kinki', roomTier: 'walls' } as const;
  const tris = shopCellFillTris(input as never, E, 9.72, 11.71, 0, 0.4, 2.9, 3) as T[];
  const kept = tris.filter(t => t.tag !== 'cellpane');
  assert.ok(kept.length >= 8, 'back, two sides, ceiling and floor stay when the pane hides');
  const d = depthBehind(kept, 10.7, 1.4);
  assert.ok(Number.isFinite(d) && d > 0.45 && d < 4, `the backstop closes the cut a room's depth in (${d})`);
  for (const a of [9.75, 11.68]) assert.ok(Number.isFinite(depthBehind(kept, a, 1.4)), `closed at the cut's edge ${a}`);
  // Never coplanar with the room's own faces: it stands ROOM_BACKSTOP_GAP_M outside them.
  assert.ok(ROOM_BACKSTOP_GAP_M >= 0.02);
  const g = globalThis as { __canalRecallRoomBackstop?: boolean };
  g.__canalRecallRoomBackstop = false;
  try {
    const off = (shopCellFillTris(input as never, E, 9.72, 11.71, 0, 0.4, 2.9, 3) as T[]).filter(t => t.tag !== 'cellpane');
    assert.equal(off.length, 0, '?roomBackstop=0 keeps the old walls chunk byte for byte');
  } finally { delete g.__canalRecallRoomBackstop; }
});
