import assert from 'node:assert/strict';
import { test } from 'node:test';
import { judge, record, type Counts } from './quickBudget';

const at = (o: Partial<Counts> = {}): Counts => ({ triangles: 3_000_000, draws: 350, programs: 78, linksInFrame: 39, gpuMB: 600, loadMB: 230, ...o });
const base = record(null, { 'desktop westerkerk': at() }, 'first record of the check', '2026-12-25');

test('two runs of one version pass: the measured spread is inside the slack', () => {
  assert.equal(judge(base, { 'desktop westerkerk': at({ triangles: 3_006_000, draws: 351, gpuMB: 625 }) }).ok, true);
});
test('the wasted precompile of 22 December fails on both of its counts', () => {
  const v = judge(base, { 'desktop westerkerk': at({ programs: 103, linksInFrame: 64 }) });
  assert.deepEqual(v.rows.filter(r => r.over).map(r => r.measure), ['programs', 'linksInFrame']);
});
test('getting lighter passes, and needs no record', () => {
  assert.equal(judge(base, { 'desktop westerkerk': at({ triangles: 1_000_000, draws: 100 }) }).ok, true);
});
test('a view that did not settle or was never recorded is a failure, not a pass', () => {
  assert.deepEqual(judge(base, { 'desktop westerkerk': null, 'phone westerkerk': at() }).missing, ['desktop westerkerk', 'phone westerkerk']);
  assert.equal(judge(base, { 'desktop westerkerk': null }).ok, false);
});
test('a record needs a reason, keeps the other views and the history', () => {
  assert.throws(() => record(base, { 'desktop westerkerk': at() }, 'ok', '2026-12-26'), /say why/);
  const next = record(base, { 'phone westerkerk': at({ draws: 290 }) }, 'phones joined the check', '2026-12-26');
  assert.deepEqual(Object.keys(next.views), ['desktop westerkerk', 'phone westerkerk']);
  assert.equal(next.history.length, 2);
});
