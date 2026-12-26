// The pavement runs on to the stone edge beside a bridge (David's note 8aaf01b7, Reguliersgracht at the Keizersgracht).
import test from 'node:test';
import assert from 'node:assert/strict';
import type { CopingPiece } from './bridgeWings';
import { CORNER_REACH_M, cornerPaving } from './cornerPaving';

const CAP = 0.35;
/** A quay along +x with its land to the south, the stone at 1 m; the pavement begins `off` metres in and lies at 0.9 m. */
const quay: CopingPiece[] = Array.from({ length: 30 }, (_, k) => ({ a: [k, 0, 1], b: [k + 1, 0, 1], in: [0, -1] }));
const strip = (off: number, of: 'paving' | 'grass' = 'paving') => cornerPaving(quay, [[0, 0]], CAP, (_x, y) => (y <= -off ? of : null), () => 0.9);

test('the strip between the stone and the pavement is paved, near the bridge only', () => {
  const m = strip(1.5).paving!, xs = m.positions.filter((_, i) => i % 3 === 0), ys = m.positions.filter((_, i) => i % 3 === 1), zs = m.positions.filter((_, i) => i % 3 === 2);
  assert.ok(Math.min(...xs) === 0 && Math.max(...xs) <= CORNER_REACH_M + 1);
  assert.ok(Math.max(...ys) > -CAP && Math.min(...ys) < -1.5, 'from under the stone to over the pavement');
  assert.ok(Math.max(...zs) <= 1 && Math.min(...zs) >= 0.9, 'never over the stone, never under the land');
  for (let t = 0; t < m.indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map(k => m.indices[t + k] * 3), P = m.positions;
    assert.ok((P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[b + 1] - P[a + 1]) * (P[c] - P[a]) > 0, 'faces up');
  }
});

test('nothing where the pavement lies against the stone, is grass, or is far off', () => {
  assert.deepEqual(strip(0.2), {});
  assert.deepEqual(strip(1.5, 'grass'), {});
  assert.deepEqual(strip(5), {});
});
