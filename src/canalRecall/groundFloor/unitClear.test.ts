import assert from 'node:assert/strict';
import test from 'node:test';
import { stretchHitsUnits } from './unitClear.js';

const line = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 };

test('a unit on the same line overlapping the stretch is hit; a seam is not', () => {
  assert.equal(stretchHitsUnits(line, 0, 6, [[5, 0, 10, 0]]), true);
  assert.equal(stretchHitsUnits(line, 0, 5.2, [[5, 0, 10, 0]]), false, '0.2 m is a seam');
  assert.equal(stretchHitsUnits(line, 0, 6, [[10, 0, 5, 0]]), true, 'either direction');
});

test('a unit on another wall (over 3 m off the line) is not hit', () => {
  assert.equal(stretchHitsUnits(line, 0, 10, [[2, 4, 8, 4]]), false);
  assert.equal(stretchHitsUnits(line, 0, 10, [[2, 0.5, 8, 0.6]]), true, 'a stepped piece of the same run');
});

test('no units: nothing hit', () => {
  assert.equal(stretchHitsUnits(line, 0, 10, []), false);
});

test('freeStretch: the piece holding the point, else the widest, never under minM', async () => {
  const { freeStretch } = await import('./unitClear.js');
  // 178060 Pancakes shape: the row's 9 m box [16.4, 25.4] over Hendriks' unit [9, 25.4]: nothing free.
  assert.equal(freeStretch(line, 16.4, 25.4, 24, [[9, 0, 25.4, 0]], 2.5), null);
  assert.deepEqual(freeStretch(line, 0, 10, 2, [[4, 0, 6, 0]], 2.5), [0, 4.3]);
  assert.deepEqual(freeStretch(line, 0, 10, 5, [[3, 0, 5, 0]], 2.5), [4.7, 10], 'the point under a unit: the widest piece');
  assert.deepEqual(freeStretch(line, 0, 10, 5, [], 2.5), [0, 10]);
});

test('snapToSteps: a unit end just past a jog goes to the jog (081240 Panache)', async () => {
  const { snapToSteps } = await import('./unitClear.js');
  const parts = [{ t0: 0, t1: 7.12 }, { t0: 7.08, t1: 12.74 }, { t0: 12.68, t1: 29.32 }];
  assert.deepEqual(snapToSteps(parts, 12.68, 20.99), [12.74, 20.99]);
  assert.deepEqual(snapToSteps(parts, 0.3, 7.12), [0.3, 7.08]);
  assert.deepEqual(snapToSteps(parts, 2, 10), [2, 10], 'ends far from a step stay');
});

test('distinctUnits: one front per business (STING twice, H M beside @h-and-m, UNIQLO beside @uniqlo, two unnamed tobacco)', async () => {
  const { distinctUnits } = await import('./unitClear.js');
  const u = (template: string, word?: string) => ({ template, ...(word !== undefined ? { word } : {}) });
  assert.deepEqual(distinctUnits(u('hema', ''), [u('boutique', 'STING'), u('boutique', 'KOSIUKO'), u('boutique', 'STING')]).map(x => x.word), ['STING', 'KOSIUKO']);
  assert.deepEqual(distinctUnits(u('clothes', '@h-and-m'), [u('boutique', 'H M'), u('boutique', 'RALPH LAUREN')]).map(x => x.word), ['RALPH LAUREN']);
  assert.deepEqual(distinctUnits(u('clothes', '@uniqlo'), [u('boutique', 'UNIQLO'), u('boutique', 'PULL BEAR')]).map(x => x.word), ['PULL BEAR']);
  assert.deepEqual(distinctUnits(u('tobacco', ''), [u('tobacco', '')]), []);
  assert.deepEqual(distinctUnits(u('ah', ''), [u('cheese', '')]).length, 1, 'two unnamed units of different trades are two businesses');
  assert.deepEqual(distinctUnits(u('boutique', 'G STAR RAW'), [u('boutique', 'G STAR')]), [], 'one name starting the other');
  assert.deepEqual(distinctUnits(u('coffeeBar', 'ROSTI'), [u('coffeeBar', 'ROSTIC')]).length, 1, 'a short shared start is not enough');
});

test('unitsNotRowedElsewhere: a unit another pand near holds as its row goes (Mesut beside Odin, 143235)', async () => {
  const { unitsNotRowedElsewhere, unitNameKey } = await import('./unitClear.js');
  const s = (lng: number, lat: number) => [lng, lat, lng + 0.00005, lat] as const;
  const units = [{ template: 'supermarket', word: '@odin', s: s(4.87018, 52.37072) }, { template: 'doner', word: 'MESUT', s: s(4.8699, 52.37073) }, { template: 'tailor', word: 'PAKKEND', s: s(4.87018, 52.3707) }, { template: 'souvenir', word: '', s: s(4.8701, 52.3707) }];
  const rows = [{ id: 'B', key: 'w:MESUT', lng: 4.8696, lat: 52.37075 }, { id: 'A', key: 'w:ODIN', lng: 4.87018, lat: 52.37072 }, { id: 'C', key: 'w:PAKKEND', lng: 4.880, lat: 52.37 }];
  assert.deepEqual(unitsNotRowedElsewhere('A', units, rows, unitNameKey(units[0])).map(u => u.word), ['@odin', 'PAKKEND', ''], 'Pakkend\'s other row is 650 m off');
});
