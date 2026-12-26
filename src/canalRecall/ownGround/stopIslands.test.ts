import assert from 'node:assert/strict';
import { test } from 'node:test';
import { encodeLine } from './parks';
import type { RoadCell } from './roadCells';
import { RoadIndex } from './roadSurfaces';
import { STOP_DRAPE_TOL_M, STOP_TOP_M, stopIslandMeshes } from './stopIslands';
import { LIFT } from './streets';
import type { Vec2 } from './surface';

const island: Vec2[] = [[0, 0], [2, 0], [2, 24], [0, 24]];
const indexOf = () => {
  const cell: RoadCell = { version: 1, key: '0_0', surfaces: [{ c: 'island', k: 'paving', h: 0, r: [encodeLine(island)] }], kerbs: [], coverWays: [] };
  return new RoadIndex([cell]);
};

test('a tram stop beside a bridge ramp follows the bend at its foot (Erasmusgracht, 52.375359, 4.847547)', () => {
  // Flat street, then 1 in 10 up to the bridge: an undivided 8 m triangle stood up to 0.4 m over the street.
  const street = (_x: number, y: number) => Math.max(0, y - 13) * 0.1;
  const { paving, kerb } = stopIslandMeshes(indexOf(), [0], [], street);
  const top = LIFT.carriageway + STOP_TOP_M, p = paving.positions, ix = paving.indices;
  assert.ok(ix.length > 0 && kerb.indices.length > 0);
  for (let t = 0; t < ix.length; t += 3) {
    const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3];
    const y = (p[a + 1] + p[b + 1] + p[c + 1]) / 3, z = (p[a + 2] + p[b + 2] + p[c + 2]) / 3;
    assert.ok(Math.abs(z - top - street(0, y)) <= STOP_DRAPE_TOL_M + 0.02, `${z.toFixed(2)} at ${y.toFixed(1)} m`);
  }
});

test('on a flat street a platform stays a handful of triangles', () => {
  assert.ok(stopIslandMeshes(indexOf(), [0], [], () => 0).paving.indices.length / 3 <= 32, String(stopIslandMeshes(indexOf(), [0], [], () => 0).paving.indices.length / 3));
});

test('a platform\'s kerb faces the street all round, whichever way its ring runs, and its white line lies on the slab (David, 2026-12-25)', () => {
  for (const ring of [island, [...island].reverse()]) {
    const cell: RoadCell = { version: 1, key: '0_0', surfaces: [{ c: 'island', k: 'paving', h: 0, r: [encodeLine(ring)] }], kerbs: [], coverWays: [] };
    const track: Vec2[] = [[-1.5, -5], [-1.5, 30]], { kerb, paint } = stopIslandMeshes(new RoadIndex([cell]), [0], [track], () => 0, [{ k: 'n', tram: true, pts: [[1, 12]] }]);
    const p = kerb.positions, ix = kerb.indices;
    for (let t = 0; t < ix.length; t += 3) {
      const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3], u = [0, 1, 2].map(k => p[b + k] - p[a + k]), w = [0, 1, 2].map(k => p[c + k] - p[a + k]);
      const nx = u[1] * w[2] - u[2] * w[1], ny = u[2] * w[0] - u[0] * w[2], cx = (p[a] + p[b] + p[c]) / 3 - 1, cy = (p[a + 1] + p[b + 1] + p[c + 1]) / 3 - 12;
      // Out of the middle: along x on the long sides, along y on the short ones.
      assert.ok(Math.abs(nx) > Math.abs(ny) ? nx * cx > 0 : ny * cy > 0, `face at ${cx.toFixed(1)}, ${cy.toFixed(1)} looks inwards`);
    }
    assert.ok(paint.positions.length > 0, 'a stop has its white line');
    for (let i = 0; i < paint.positions.length; i += 3) assert.ok(paint.positions[i] >= 0 && paint.positions[i] <= 2, `white line at x = ${paint.positions[i]}`);
  }
});
