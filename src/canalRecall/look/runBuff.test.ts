// `?runBuff=0`: an unmeasured run never draws buff brick; every run that did not land on buff keeps today's wall.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RUN_BUFF_DEFAULT, resetRunBuffFlag, runBuffEnabled, runFamilyDraw, type WallFamilyTable } from './wallFamilies.ts';
import { withWorkerFlags } from '../engine/workerPool.ts';

const T: WallFamilyTable = {
  v: 1, source: 'test',
  grid: { lng0: 4.8, lat0: 52.3, dLng: 0.01, dLat: 0.01, cells: { '8,7': 0 } },
  strata: { 'belt|pre1900': { 'red-brick': 0.4, 'brown-brick': 0.3, 'dark-brick': 0.15, 'buff-brick': 0.15 }, 'belt|1900-1944': { 'buff-brick': 1 } },
  swatches: { 'red-brick': ['#a0503a', '#b05a40'], 'brown-brick': ['#7a5040', '#86583f'], 'dark-brick': ['#54372a'], 'buff-brick': ['#b58b56', '#c09a60'] },
  pands: {},
} as unknown as WallFamilyTable;
const AT = [4.885, 52.375] as const;
const seeds = Array.from({ length: 4000 }, (_, i) => `run:${(i * 2654435761 >>> 0).toString(36)}`);

test('flag: off by default (no dice buff); ?runBuff=1, RUN_BUFF=1 or the global set true bring the dice draw back', () => {
  assert.equal(RUN_BUFF_DEFAULT, false);
  assert.equal(runBuffEnabled('', null), false);
  assert.equal(runBuffEnabled(null, null), false);
  assert.equal(runBuffEnabled('?runBuff=1', '0'), true);
  assert.equal(runBuffEnabled('?runBuff=0', '1'), false);
  assert.equal(runBuffEnabled(null, '1'), true);
  const g = globalThis as { __canalRecallRunBuff?: boolean };
  g.__canalRecallRunBuff = true;
  try { assert.equal(runBuffEnabled(), true); assert.equal(runBuffEnabled('?runBuff=0'), false); } finally { delete g.__canalRecallRunBuff; }
  assert.equal(runBuffEnabled(), false);
  assert.match(withWorkerFlags('worker.js', '?runBuff=1'), /runBuff=1/);
  assert.doesNotMatch(withWorkerFlags('worker.js', ''), /runBuff/);
});

test('on (?runBuff=1): the draw includes buff at about its share', () => {
  resetRunBuffFlag(true);
  try {
    const buff = seeds.filter(s => runFamilyDraw(s, 1890, 'c19', AT, T)!.family === 'buff-brick').length;
    assert.ok(buff > 0.11 * seeds.length && buff < 0.19 * seeds.length, `buff share ${buff / seeds.length}`);
  } finally { resetRunBuffFlag(); }
});

test('off: no run draws buff; a run that did not land on buff is byte-identical; the redraw follows the other shares', () => {
  resetRunBuffFlag(true);
  const on = seeds.map(s => runFamilyDraw(s, 1890, 'c19', AT, T)!);
  resetRunBuffFlag(false);
  try {
    const off = seeds.map(s => runFamilyDraw(s, 1890, 'c19', AT, T)!);
    const redrawn: Record<string, number> = {};
    off.forEach((d, i) => {
      assert.notEqual(d.family, 'buff-brick');
      if (on[i].family !== 'buff-brick') assert.deepEqual(d, on[i]);
      else redrawn[d.family] = (redrawn[d.family] ?? 0) + 1;
    });
    const n = Object.values(redrawn).reduce((a, b) => a + b, 0);
    assert.ok(n > 400, 'the fixture redraws a few hundred runs');
    // shares 0.4 : 0.3 : 0.15 among the rest
    assert.ok(Math.abs(redrawn['red-brick'] / n - 0.4 / 0.85) < 0.08, `red ${redrawn['red-brick'] / n}`);
    assert.ok(Math.abs(redrawn['brown-brick'] / n - 0.3 / 0.85) < 0.08, `brown ${redrawn['brown-brick'] / n}`);
    assert.ok(redrawn['dark-brick'] > 0);
  } finally { resetRunBuffFlag(); }
});

test('off, in a stratum with nothing but buff: the run keeps buff (never an empty draw)', () => {
  resetRunBuffFlag(false);
  try { assert.equal(runFamilyDraw('run:x', 1925, 'c19', AT, T)!.family, 'buff-brick'); } finally { resetRunBuffFlag(); }
});
