import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BANK_FREEBOARD_M, BANK_MIN_FREEBOARD_M, levelsFromBanks } from './bankLevels.ts';

const flat = (nap: number, bank: number) => ({ nap, banks: Array(10).fill(bank) as number[] });

test('a ditch above its banks drops under them', () => {
  assert.deepEqual(levelsFromBanks([flat(-0.4, -1.6)], [], -0.4), [-1.6 - BANK_FREEBOARD_M]);
});

test('canals under their quays, surveyed polders and water with no relief stay', () => {
  assert.deepEqual(levelsFromBanks([flat(-0.4, 1), flat(-2.17, -3), { nap: -0.4, banks: [] }], [], -0.4), [-0.4, -2.17, -0.4]);
});

test('touching ditches with like banks share a level; a dyke between two polders keeps them apart', () => {
  const [a, b, c] = levelsFromBanks([flat(-0.4, -1.6), flat(-0.4, -1.7), flat(-0.4, -4)], [[0, 1], [1, 2]], -0.4);
  assert.equal(a, b);
  assert.ok(a <= -1.7 - BANK_MIN_FREEBOARD_M + 0.2 && c < -4);
});

test('a chain of ditches cannot drift: each stays under its own low bank', () => {
  const waters = Array.from({ length: 12 }, (_, i) => flat(-0.4, -1 - i * 0.2));
  const levels = levelsFromBanks(waters, waters.slice(1).map((_, i) => [i, i + 1] as const), -0.4);
  levels.forEach((l, i) => assert.ok(l <= waters[i].banks[0] - BANK_MIN_FREEBOARD_M + 0.01));
});

test('the extract: the ditches along the Bloemendalergouw lie below its road (-1.1 m NAP), the canal belt stays', () => {
  const { cells } = JSON.parse(readFileSync(new URL('../../../public/data/extracts/amsterdam/elevation-v1/water-levels.json', import.meta.url), 'utf8'));
  const all = (v: number | number[]) => ([] as number[]).concat(v);
  assert.ok(Math.max(...all(cells['8_4'].p)) < -1.1, 'cell 8_4');
  assert.ok(all(cells['-1_0'].p).includes(-0.4));
});
