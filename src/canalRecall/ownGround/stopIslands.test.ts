import assert from 'node:assert/strict';
import { test } from 'node:test';
import { encodeLine } from './parks';
import type { RoadCell } from './roadCells';
import { RoadIndex } from './roadSurfaces';
import { findStopIslands, STOP_DRAPE_TOL_M, STOP_TOP_M, stopIslandMeshes } from './stopIslands';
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

// A strip of pavement 2 m wide beside a tram line at x = -2, with a road on the track's side and `right` on the other.
const strip = (right: 'carriage' | 'foot' | null, turned = false) => {
  const own = turned ? [...island].reverse() : island, box = (x0: number, x1: number): Vec2[] => [[x0, 0], [x1, 0], [x1, 24], [x0, 24]];
  const cell: RoadCell = { version: 1, key: '0_0', kerbs: [], coverWays: [], surfaces: [
    { c: 'foot', k: 'paving', h: 0, r: [encodeLine(own)] }, { c: 'carriage', k: 'asphalt', h: 0, r: [encodeLine(box(-6, 0))] },
    ...(right ? [{ c: right, k: right === 'foot' ? 'paving' as const : 'asphalt' as const, h: 0, r: [encodeLine(box(2, 8))] }] : []),
  ] };
  return findStopIslands(new RoadIndex([cell]), [[[-2, -10], [-2, 40]]]);
};

test('a stop island has road on both sides, whichever way its outline runs', () => {
  assert.deepEqual(strip('carriage'), [0]);
  assert.deepEqual(strip('carriage', true), [0]);
});

test('no island: pavement beside more pavement, and the pavement along houses (Park Centraal, 52.36157, 4.88320)', () => {
  for (const turned of [false, true]) { assert.deepEqual(strip('foot', turned), []); assert.deepEqual(strip(null, turned), []); }
});

test('the kerb of a platform faces the street', () => {
  const { kerb } = stopIslandMeshes(indexOf(), [0], [], () => 0), p = kerb.positions, ix = kerb.indices;
  for (let t = 0; t < ix.length; t += 3) {
    const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3], u = [0, 1, 2].map(k => p[b + k] - p[a + k]), v = [0, 1, 2].map(k => p[c + k] - p[a + k]);
    const nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], mx = (p[a] + p[b] + p[c]) / 3 - 1, my = (p[a + 1] + p[b + 1] + p[c + 1]) / 3 - 12;
    if (Math.abs(nx) > Math.abs(ny)) assert.ok(nx * mx > 0); else if (Math.abs(my) > 11) assert.ok(ny * my > 0);
  }
});
