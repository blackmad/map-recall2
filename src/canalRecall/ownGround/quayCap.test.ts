import assert from 'node:assert/strict';
import test from 'node:test';
import type { MeshArrays } from './drape.js';
import { buriedCoping, copingBase } from './quayCap.js';
import { drawnOver } from './decks.js';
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
