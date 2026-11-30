import assert from 'node:assert/strict';
import test from 'node:test';
import { crossersFinder } from './crossLines';
import { toLocal } from './groundStore';
import { RoadIndex } from './roadSurfaces';

test('lazy crossers: the same lines, in the same order, as converting every way up front', () => {
  let s = 99;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
  const ways = Array.from({ length: 300 }, () => {
    const lng = 4.85 + rnd() * 0.1, lat = 52.34 + rnd() * 0.06, n = 1 + Math.floor(rnd() * 8);
    return { g: Array.from({ length: n }, () => [lng + (rnd() - 0.5) * 0.004, lat + (rnd() - 0.5) * 0.003]) };
  });
  ways.push({ g: [] });
  const lazy = crossersFinder(ways, toLocal), eager = crossersFinder(ways, toLocal, false);
  for (let i = 0; i < 200; i++) {
    const [x, y] = toLocal(4.85 + rnd() * 0.1, 52.34 + rnd() * 0.06), w = rnd() * 400;
    const box = [x - w, y - w, x + w, y + w];
    assert.deepEqual(lazy(box), eager(box));
  }
  const box = [-1e9, -1e9, 1e9, 1e9];
  assert.equal(lazy(box).length, 300, 'every way with points, none without');
  assert.equal(lazy(box)[0], lazy(box)[0], 'a line is converted once and handed out as the same array');
});

test('fine index steps: the same paced road index, more places to stop', async () => {
  const cells = [null, { version: 3, surfaces: Array.from({ length: 50 }, (_, i) => ({ c: 'road', r: [[i * 1000, 0, 500, 0, 0, 500, -500, 0]] })) }] as unknown as Parameters<typeof RoadIndex.paced>[0];
  let coarse = 0, fine = 0;
  const a = await RoadIndex.paced(cells, undefined, async () => { coarse++; });
  const b = await RoadIndex.paced(cells, undefined, async () => { fine++; }, true);
  assert.ok(a.size > 0, "the polygons are indexed"); assert.equal(a.size, b.size);
  for (let k = 0; k < a.size; k++) assert.deepEqual(a.boxOf(k), b.boxOf(k));
  assert.ok(fine > coarse, `${fine} > ${coarse}`);
});
