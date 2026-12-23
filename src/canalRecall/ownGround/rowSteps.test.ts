// The measured check for stepped canopies and sign bands (rowSteps.ts, scripts/row-levels/check-steps.ts).
//   node --import tsx --test src/canalRecall/ownGround/rowSteps.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { judge, streetLines } from '../../../scripts/row-levels/check-steps.js';
import { canopyEdges, rowSteps, type LineRun, type StepPrimitive } from './rowSteps.js';

const root = path.resolve(import.meta.dirname, '../../..');
const box = (x0: number, x1: number, y0: number, y1: number, z1: number): number[] => [x0, y0, 0, x1, y0, z1, x1, y1, z1, x0, y0, 0, x1, y1, z1, x0, y1, z1];
const prim = (...pands: number[][]): StepPrimitive => {
  const positions = pands.flat(), pandRanges: [number, number, number][] = [];
  let t = 0;
  pands.forEach((p, i) => { pandRanges.push([i, t, p.length / 9]); t += p.length / 9; });
  return { positions, indices: positions.slice(0, positions.length / 3).map((_, i) => i), pandRanges };
};

test('Jan Evertsenstraat 7-41: its canopies and signs step with every house on its own ground, and not as the game draws them', async () => {
  const only = (m: string) => m === 'chunk-face-evertsen-7-41';
  const before = rowSteps(await streetLines(root, { levelled: false, only })), now = rowSteps(await streetLines(root, { only }));
  assert.ok(before.steps.filter(s => s.line === 'canopy').length >= 5 && before.steps.some(s => s.line === 'sign band'), JSON.stringify(before.steps));
  assert.ok(now.pairs >= 20, 'the row is measured');
  assert.deepEqual(now.steps, []);
});

test('a canopy is what hangs over most of a front at shop height; a door hood, a tall box window and a flat front are not', () => {
  const fronts = [0, 6, 12, 18].map(x => ({ x0: x, x1: x + 6, z: 0 }));
  const [canopy, hood, bay, flat] = canopyEdges([prim(box(0, 6, 3, 3.4, 2), box(8, 9.5, 2.6, 2.8, 0.8), box(12, 18, 3, 7, 0.9), box(18, 24, 0, 4, 0.1))], fronts);
  assert.ok(canopy && Math.abs(canopy.top0 - 3.4) < 0.01 && canopy.x0 === 0 && canopy.x1 === 6);
  assert.deepEqual([hood, bay, flat], [null, null, null]);
});

test('only lines that meet are compared, each with its own kind', () => {
  const run = (pand: string, x: number, z: number, o: Partial<LineRun> = {}): LineRun => ({ pand, model: 'm', line: 'canopy', a: [x, 0], b: [x + 6, 0], za: z, zb: z, ...o });
  assert.deepEqual(rowSteps([run('a', 0, 3), run('b', 6, 3.2)]).steps.map(s => [s.pands, s.stepM]), [[['a', 'b'], 0.2]]);
  assert.equal(rowSteps([run('a', 0, 3), run('b', 6, 3.03)]).steps.length, 0, 'under the threshold');
  assert.equal(rowSteps([run('a', 0, 3), run('b', 7, 3.2)]).pairs, 0, 'a gap between two canopies');
  assert.equal(rowSteps([run('a', 0, 3, { line: 'sign band' }), run('b', 7, 3.2, { line: 'sign band' })]).steps.length, 1, 'signs over a pier still read as one band');
  assert.equal(rowSteps([run('a', 0, 3), run('b', 6, 3.2, { a: [6, 0], b: [6, 6] })]).pairs, 0, 'round a corner');
});

test('a step marked real is not counted, and a mark that no longer steps is reported', () => {
  const step = { pands: ['b', 'a'] as [string, string], models: ['m', 'm'] as [string, string], line: 'canopy' as const, stepM: 0.4 };
  const ledger = { max: 0, real: [{ pands: ['a', 'b'] as [string, string], evidence: 'photo' }] };
  assert.deepEqual(judge([step], ledger), { open: [], stale: [] });
  assert.deepEqual(judge([], ledger), { open: [], stale: ['a|b'] });
});
