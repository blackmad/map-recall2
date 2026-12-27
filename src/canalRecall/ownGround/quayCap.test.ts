import assert from 'node:assert/strict';
import test from 'node:test';
import type { MeshArrays } from './drape.js';
import { buriedCoping, copingBase } from './quayCap.js';
import { drawnOver } from './decks.js';
import { RED_OFFSET } from './gameGround.js';
import type { Vec2 } from './surface.js';
import { quayWallMesh } from './water.js';

// The quay runs west along y = 0 with the water south of it (on its left), the bank to the north.
const shore: Vec2[] = [[40, 0], [0, 0]], WATER = -1.77, CAP = 0.35, relief = () => 0.5;
const flat = (x0: number, x1: number, y0: number, y1: number, z: number): MeshArrays => ({ positions: [x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z], uvs: [0, 0, 0, 0, 0, 0, 0, 0], indices: [0, 1, 2, 0, 2, 3] });
const land = flat(-5, 45, 0, 10, 0.5), paving = flat(10, 25, 0, 10, 0.72), grass = flat(30, 45, 0, 10, 0.6);
const base = copingBase([land, paving], [grass], [shore], relief);
const quay = (b?: typeof base) => { const m = quayWallMesh({ polygons: [], shores: [shore] }, relief, WATER, 4, CAP, undefined, undefined, undefined, b); return drawnOver([m], [-5, -5, 45, 10]); };

test('the coping of a quay lies on the pavement beside it (Weteringschans 52.358156, 4.898509)', () => {
  const was = buriedCoping([shore], quay(), base, CAP), now = buriedCoping([shore], quay(base), base, CAP);
  assert.ok(was.buriedM > 14 && was.buriedM < 16, `before: ${was.buriedM} m buried of the 15 m with pavement`);
  assert.equal(now.buriedM, 0);
  assert.ok(Math.abs(quay(base)(17, 0.17) - 0.732) < 1e-6, 'a centimetre over the pavement');
  assert.ok(Math.abs(quay(base)(4, 0.17) - 0.512) < 1e-6, 'beside it, a centimetre over the land');
});

test('a bank that ends in grass keeps its soft edge, and nothing high lifts the coping', () => {
  assert.ok(quay(base)(38, 0.17) < 0.6);
  const track = copingBase([land, flat(10, 25, 0, 10, 5)], [], [shore], relief);
  assert.ok(quay(track)(17, 0.17) < 0.52);
});

test('one pavement beside a long quay cuts the stone edge where it begins and ends, not every half metre', () => {
  // One coping cap (two triangles facing up) per piece of the shore.
  const long: Vec2[] = [[40, 0], [0, 0]], m = quayWallMesh({ polygons: [], shores: [long] }, relief, WATER, 8, CAP, undefined, undefined, undefined, base);
  const xs = new Set(m.positions.filter((_, i) => i % 3 === 0));
  assert.ok(xs.size > 6 && xs.size <= 16, `${xs.size} stations`);
  assert.equal(buriedCoping([long], drawnOver([m], [-5, -5, 45, 10]), base, CAP).buriedM, 0);
});

/** The inland corners of every coping piece: per piece the two points where its cap ends on the bank. */
const inlandCorners = (m: MeshArrays): [Vec2, Vec2][] => {
  const out: [Vec2, Vec2][] = [], P = m.positions, at = (i: number): Vec2 => [P[i * 3], P[i * 3 + 1]];
  // A cap is c0 c2 c1, c0 c3 c2: the only triangles facing up.
  for (let t = 0; t < m.indices.length; t += 6) {
    const [c0, c2, c1, , c3] = [0, 1, 2, 3, 4].map(e => m.indices[t + e]), [a, b, c] = [at(c0), at(c2), at(c1)];
    if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) > 1e-6) out.push([at(c3), at(c2)]);
  }
  return out;
};

test('the pieces of the stone meet at a bend of the quay (Prinsengracht 52.37535, 4.88392, David 2026-12-25)', () => {
  const bent: Vec2[] = [[40, 0], [25, 0], [12, 1.5], [0, 6]], wide = flat(-5, 45, 0, 30, 0.5);
  const caps = inlandCorners(quayWallMesh({ polygons: [], shores: [bent] }, relief, WATER, 8, CAP, undefined, undefined, undefined, copingBase([wide], [], [bent], relief)));
  assert.ok(caps.length >= 3);
  for (let i = 0; i + 1 < caps.length; i++) assert.ok(Math.hypot(caps[i][1][0] - caps[i + 1][0][0], caps[i][1][1] - caps[i + 1][0][1]) < 1e-9, `piece ${i} ends where the next begins`);
  // As wide everywhere as beside a straight quay: 35 cm across the first bend's own piece.
  assert.ok(Math.abs(caps[0][0][1] - CAP) < 1e-9);
});

test('the stone goes down under a lawn that lies on it, and is drawn over the pavement and its kerb', () => {
  assert.ok(quay(base)(38, 0.34) < 0.4, 'its inland edge is under the grass');
  assert.ok(quay(base)(4, 0.34) > 0.5, 'beside the land it is level');
  for (const layer of ['land', 'klinker', 'asphalt', 'paving', 'pavingTile', 'kerb'] as const) assert.ok(RED_OFFSET.quay! >= (RED_OFFSET[layer] ?? 0), layer);
});

test('a quay that only slopes is one piece; one with a hump is cut where it bends, and follows it', () => {
  const wall = (ground: (x: number, y: number) => number) => quayWallMesh({ polygons: [], shores: [[[0, 0], [16, 0]]] }, ground, -1.77, 16, 0.35);
  const slope = wall(x => 0.5 + x * 0.02), hump = wall(x => 0.5 + Math.max(0, 0.4 - Math.abs(x - 8) * 0.1));
  const xs = (m: { positions: number[] }) => [...new Set(m.positions.filter((_, i) => i % 3 === 0).map(x => +x.toFixed(3)))].sort((a, b) => a - b);
  assert.deepEqual(xs(slope), [0, 16], 'a slope of 32 cm over 16 m');
  assert.deepEqual(xs(hump), [0, 4, 8, 12, 16], 'the foot, the top and the foot of the hump');
});
