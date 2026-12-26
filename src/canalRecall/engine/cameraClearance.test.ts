import assert from 'node:assert/strict';
import test from 'node:test';
import { blockingFeature, featureBox, sightlineBlocker } from './cameraClearance';

type Pt = readonly [number, number];
/** The rule in its plain form: every metre from the camera, every building over it, the first in the list that is taller. */
function plainWalk(from: Pt, center: Pt, altitude: number, resident: readonly any[]) {
  const mLat = 111320, mLng = 111320 * Math.cos(center[1] * Math.PI / 180);
  const east = (center[0] - from[0]) * mLng, north = (center[1] - from[1]) * mLat, distance = Math.hypot(east, north);
  for (let travelled = 1; travelled < distance - 2; travelled++) {
    const t = travelled / distance, point: Pt = [from[0] + east * t / mLng, from[1] + north * t / mLat];
    const blocker = blockingFeature(point, altitude * (1 - t), resident.filter(f => { const b = featureBox(f)!; return point[0] >= b[0] && point[0] <= b[2] && point[1] >= b[1] && point[1] <= b[3]; }));
    if (blocker) return blocker;
  }
  return null;
}

test('the sightline finds the same building as a walk over every metre', () => {
  let seed = 5; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const center: Pt = [4.88373, 52.37437], m = (e: number, n: number): Pt => [center[0] + e / 67900, center[1] + n / 111320];
  let blocked = 0;
  for (let round = 0; round < 120; round++) {
    const houses = Array.from({ length: 150 }, (_, id) => {
      const x = (rnd() - 0.5) * 700, y = (rnd() - 0.5) * 700, w = 4 + rnd() * 30, d = 4 + rnd() * 30, a = rnd() * 3, c = Math.cos(a), s = Math.sin(a);
      const ring = [[-w, -d], [w, -d], [w, d], [-w, d], [-w, -d]].map(([p, q]) => m(x + (p * c - q * s) / 2, y + (p * s + q * c) / 2));
      return { properties: { id, ...(rnd() < 0.9 ? { height: 3 + rnd() * 40 } : {}) }, geometry: { type: 'Polygon', coordinates: [ring] } };
    });
    const turn = round % 8 === 0 ? 0 : rnd() * 6.3, back = 5 + rnd() * 600, up = 1 + rnd() * (round % 2 ? 340 : 30);
    const from = m(back * Math.sin(turn), back * Math.cos(turn)), want = plainWalk(from, center, up, houses);
    if (want) blocked++;
    assert.equal(sightlineBlocker(from, center, up, houses as any), want, `round ${round}`);
    assert.equal(sightlineBlocker(from, center, up, houses as any, 0), want, `round ${round}, through the grid`);
  }
  assert.ok(blocked > 20 && blocked < 115, `both answers occur (${blocked})`);
});
