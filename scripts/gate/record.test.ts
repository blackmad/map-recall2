import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { Part } from '../check-canal/steps.ts';
import { failingLines, judge, mergePasses, readRecords, sharedDir, syncResults, writeRecord, type Failure, type PartRecord } from './record.ts';

const record = (part: Part, failures: Failure[] = [], extra: Partial<PartRecord> = {}): PartRecord => ({
  tree: 't', commit: 'c', part, at: '2026-12-22T10:00:00.000Z', host: 'h', node: 'v24', minutes: 1, units: 2, unchanged: 0, failures, ...extra,
});
const PARTS: Part[] = ['core', 'rest'];
const failed = (unit: string, ...lines: string[]): Failure => ({ unit, lines });

test('a landing needs every part, and a green main allows nothing', () => {
  assert.deepEqual(judge(PARTS, [record('core')], [record('core'), record('rest')]).missing, ['rest']);
  assert.equal(judge(PARTS, [record('core'), record('rest')], []).ok, true);
  assert.equal(judge(PARTS, [record('core', [failed('a')]), record('rest')], [record('core'), record('rest')]).ok, false);
  assert.equal(judge(PARTS, [record('core', [failed('a')]), record('rest')], []).ok, false, 'main without a record allows nothing');
});

test('only a failure main has too is let through, down to the failing test', () => {
  const main = [record('core', [failed('a', 'one', 'two'), { unit: 'late', skipped: true, lines: [] }])];
  const land = (...failures: Failure[]) => judge(['core'], [record('core', failures)], main);
  assert.equal(land(failed('a', 'one')).ok, true);
  assert.deepEqual(land(failed('a', 'one', 'three')).fresh, [failed('a', 'three')]);
  assert.equal(land(failed('a')).ok, false, 'no failing test named: it may be another failure');
  assert.equal(land(failed('late')).ok, false, 'main never ran it');
  assert.equal(land({ unit: 'late', skipped: true, lines: [] }).ok, true);
});

test('the newest record of a part counts, and records survive the folder', () => {
  const dir = mkdtempSync(join(tmpdir(), 'gate-record-'));
  writeRecord(dir, record('core', [failed('a')]));
  writeRecord(dir, record('core', [], { at: '2026-12-22T11:00:00.000Z' }));
  const read = readRecords(dir, 't');
  assert.equal(read.length, 2);
  assert.equal(judge(['core'], read, []).ok, true);
  assert.deepEqual(readRecords(dir, 'other'), []);
});

test('failing lines: test names and FAIL lines, without their timings', () => {
  const output = '✔ fine (1.2ms)\n  ✖ inner breaks (3.4ms)\n✖ failing tests:\n✖ inner breaks (3.4ms)\nFAIL bridge 12 0.31 m\n  ✗ look 4.2s\n    not ok 7 - sinks # comment\n';
  assert.deepEqual(failingLines(output), ['inner breaks', 'FAIL bridge 12 0.31 m', '✗ look', 'sinks # comment']);
});

test('an empty GATE_SHARED keeps records on this machine', () => {
  assert.equal(sharedDir({ GATE_SHARED: '' }), undefined);
  assert.equal(sharedDir({ GATE_SHARED: '/x' }), '/x');
});

test('results fetched from the shared folder are not sent back, and an old one never replaces a newer one', async () => {
  const shared = mkdtempSync(join(tmpdir(), 'shared-')), here = mkdtempSync(join(tmpdir(), 'here-'));
  const put = (dir: string, name: string, text: string, at: number) => { writeFileSync(join(dir, name), text); utimesSync(join(dir, name), at, at); };
  for (let i = 0; i < 60; i++) put(shared, `${i}.json`, 'theirs', 1000.123456 + i);
  assert.equal(await syncResults(shared, here), 60);
  assert.equal(await syncResults(here, shared), 0, 'nothing new here');
  assert.equal(await syncResults(shared, here), 0, 'nothing new there');
  put(here, '7.json', 'ours', 5000);
  put(shared, '8.json', 'newer', 5000);
  assert.equal(await syncResults(here, shared), 1);
  assert.equal(readFileSync(join(shared, '7.json'), 'utf8'), 'ours');
  assert.equal(readFileSync(join(shared, '8.json'), 'utf8'), 'newer');
  assert.equal(await syncResults(join(shared, 'none'), here), 0);
});

const pass = (at: string, state: string, seconds = 1) => ({ at, seconds, files: { 'a.ts': state }, lists: [], globs: [], outputs: {} });
const stored = (...greens: ReturnType<typeof pass>[]) => `${JSON.stringify({ name: 'u', command: 'c', greens })}\n`;
const states = (text: string) => (JSON.parse(text) as { greens: ReturnType<typeof pass>[] }).greens.map(green => green.files['a.ts']);

test('merging passes keeps both machines\' own, newest first, one for each state, eight at most', () => {
  const mine = stored(pass('2026-12-26T03:00', 'x'), pass('2026-12-25T10:00', 'old')), theirs = stored(pass('2026-12-26T04:00', 'y'), pass('2026-12-25T12:00', 'old', 9));
  assert.deepEqual(states(mergePasses(theirs, mine)), ['y', 'x', 'old']);
  assert.match(mergePasses(theirs, mine), /"at":"2026-12-25T12:00","seconds":9/, 'the later of two passes on one state');
  assert.equal(mergePasses(theirs, stored(pass('2026-12-25T12:00', 'old', 9))), theirs, 'nothing to add: the same bytes');
  assert.equal(states(mergePasses(stored(...'abcdef'.split('').map((s, i) => pass(`2026-12-26T1${i}`, s))), stored(...'ghijkl'.split('').map((s, i) => pass(`2026-12-26T0${i}`, s))))).length, 8);
  assert.equal(mergePasses('half a fi', mine), 'half a fi');
  assert.equal(mergePasses(theirs, 'half a fi'), theirs);
});

test('a machine that never saw a pass does not wipe it from the shared folder', async () => {
  const dirs = ['shared-', 'one-', 'two-'].map(name => mkdtempSync(join(tmpdir(), name))), [shared, one, two] = dirs;
  const put = (dir: string, text: string, at: number) => { writeFileSync(join(dir, 'u.json'), text); utimesSync(join(dir, 'u.json'), at, at); };
  put(shared, stored(pass('2026-12-26T03:00', 'one')), 3000);
  put(two, stored(pass('2026-12-26T04:00', 'two')), 4000);
  assert.equal(await syncResults(two, shared), 1);
  assert.deepEqual(states(readFileSync(join(shared, 'u.json'), 'utf8')), ['two', 'one']);
  put(one, stored(pass('2026-12-26T02:00', 'only here')), 2000);
  assert.equal(await syncResults(shared, one), 1);
  assert.equal(await syncResults(one, shared), 1, 'what the merge added travels back');
  for (const dir of [shared, one]) assert.deepEqual(states(readFileSync(join(dir, 'u.json'), 'utf8')), ['two', 'one', 'only here']);
  assert.equal(await syncResults(one, shared), 0);
  // Dated ahead of this machine's clock, as another machine's file may be.
  const ahead = Date.now() / 1000 + 3600;
  put(shared, stored(pass('2026-12-26T05:00', 'ahead')), ahead);
  put(one, stored(pass('2026-12-26T02:00', 'only here')), 2000);
  assert.equal(await syncResults(shared, one), 1);
  assert.equal(await syncResults(one, shared), 1, 'also when the shared file is dated ahead');
  assert.deepEqual(states(readFileSync(join(shared, 'u.json'), 'utf8')), ['ahead', 'only here']);
});
