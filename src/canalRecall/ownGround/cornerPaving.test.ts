// The pavement runs on to the stone edge beside a bridge (David's note 8aaf01b7, Reguliersgracht at the Keizersgracht).
import test from 'node:test';
import assert from 'node:assert/strict';
import type { CopingPiece } from './bridgeWings';
import { CORNER_REACH_M, cornerPaving } from './cornerPaving';

const CAP = 0.35;
/** A quay along +x with its land to the south, the stone at 1 m; the pavement begins `off` metres in and lies at 0.9 m. */
const quay: CopingPiece[] = Array.from({ length: 30 }, (_, k) => ({ a: [k, 0, 1], b: [k + 1, 0, 1], in: [0, -1] }));
const strip = (off: number, of: 'paving' | 'grass' = 'paving') => cornerPaving(quay, [[0, 0]], CAP, (_x, y) => (y <= -off ? of : null), () => 0.9);

test('the strip between the stone and the pavement is paved, closely near the bridge and in long pieces further on', () => {
  const m = strip(1.4).paving!, xs = m.positions.filter((_, i) => i % 3 === 0), ys = m.positions.filter((_, i) => i % 3 === 1), zs = m.positions.filter((_, i) => i % 3 === 2);
  assert.ok(Math.min(...xs) === 0 && Math.max(...xs) === 30, 'to the end of the quay: it stopped in a slit 14 m from the bridge (note 2b3657f8)');
  const past = xs.filter(x => x > CORNER_REACH_M + 1).length, close = xs.length - past;
  assert.ok(past * 1.8 < close, `${past} vertices past the reach, ${close} within`);
  assert.ok(Math.max(...ys) > -CAP && Math.min(...ys) < -1.4, 'from under the stone to over the pavement');
  assert.ok(Math.max(...zs) <= 1 && Math.min(...zs) >= 0.89, 'never over the stone, never under the land');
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

test('a corner of the pavement between two feet leaves no tear: the strip follows a ragged edge', () => {
  // The pavement reaches 1 m further out in a tooth between x = 3.1 and 3.4, where no half-metre foot stands.
  const edge = (x: number) => (x > 3.1 && x < 3.4 ? 0.7 : 1.7), m = cornerPaving(quay, [[0, 0]], CAP, (x, y) => (y <= -edge(x) ? 'paving' : null), () => 0.9).paving!, P = m.positions;
  const covers = (x: number, y: number) => { for (let t = 0; t < m.indices.length; t += 3) { const [a, b, c] = [0, 1, 2].map(k => m.indices[t + k] * 3), side = (p: number, q: number) => (P[q] - P[p]) * (y - P[p + 1]) - (P[q + 1] - P[p + 1]) * (x - P[p]); if (side(a, b) >= -1e-9 && side(b, c) >= -1e-9 && side(c, a) >= -1e-9) return true; } return false; };
  const deepest = (x: number) => { let y = -CAP; while (covers(x, y - 0.01)) y -= 0.01; return -y; };
  for (const x of [2.3, 2.9, 3.6, 4.2]) assert.ok(deepest(x) >= 1.7, `bare land at x ${x}: paved to ${deepest(x).toFixed(2)} m`);
  assert.ok(deepest(3.25) < 0.9, 'over the tooth it stops at the tooth');
});

test('a bank is not paved, also where its foot runs out; beside a cycle path the strip is pavement', () => {
  const at = (h: (x: number) => number, of: 'paving' | 'cycle' = 'paving') => cornerPaving(quay, [[0, 0]], CAP, (_x, y) => (y <= -1.5 ? of : null), x => h(x));
  assert.deepEqual(at(x => 1.2 + 0.05 * x), {});
  assert.ok(at(() => 1.6).paving, 'a wedge of 0.6 m is');
  assert.deepEqual(Object.keys(at(() => 1, 'cycle')), ['paving']);
});

test('a bank far along the quay does not take the paving from the rest of it', () => {
  const m = cornerPaving(quay, [[0, 0]], CAP, (_x, y) => (y <= -1.4 ? 'paving' : null), x => (x > 28 ? 2 : 0.9)).paving!, xs = m.positions.filter((_, i) => i % 3 === 0);
  assert.ok(Math.min(...xs) === 0 && Math.max(...xs) > 20 && Math.max(...xs) < 28);
});

test('the tip of a kerb between two parking bays leaves no tongue of pavement in the bricks (Reguliersgracht, note 2b3657f8)', () => {
  const at = (w: number) => Object.keys(cornerPaving([{ a: [0, 0, 1], b: [3, 0, 1], in: [0, -1] }], [[0, 0]], CAP, (x, y) => (y > -1.5 ? null : x > 1.3 && x < 1.3 + w ? 'paving' : 'klinker'), () => 0.9));
  assert.deepEqual(at(0.2), ['klinker']);
  assert.deepEqual(at(0.8).sort(), ['klinker', 'paving']);
});

test('along a quay away from the bridges a lawn and a wide gap stay as they are', () => {
  const xs = (d: number, green?: (x: number, y: number) => boolean) => cornerPaving(quay, [[0, 0]], CAP, (_x, y) => (y <= -d ? 'paving' : null), () => 0.9, green).paving!.positions.filter((_, i) => i % 3 === 0);
  assert.ok(Math.max(...xs(2.5)) < CORNER_REACH_M + 2, 'a gap of 2.5 m is paved beside the bridge only');
  const lawn = xs(1, x => x > 20);
  assert.ok(Math.max(...lawn) > CORNER_REACH_M + 2 && Math.max(...lawn) < 23, 'the strip lay under the lawn, its edges coming through');
  const bricks = (seen: boolean) => Object.keys(cornerPaving(quay.slice(16), [[0, 0]], CAP, (_x, y) => (y <= -1 ? 'klinker' : null), () => 0.9, undefined, () => seen));
  assert.deepEqual([bricks(true), bricks(false)], [['paving'], ['klinker']], 'pavement where pavement is what is seen');
});

test('no crumbs of paving away from the bridges, where one short piece is all there is', () => {
  const to = (x1: number) => cornerPaving(quay, [[0, 0]], CAP, (x, y) => (y <= -1 && x > 20.05 && x < x1 ? 'paving' : null), () => 0.9);
  assert.deepEqual(to(21.4), {});
  assert.ok(to(26).paving);
});
