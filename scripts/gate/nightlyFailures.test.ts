import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanLine, compareNights, dedupe, ERROR_CUT, firstError, formatLine, parseLog, parseMark, readNight, substantive, type Failure } from './nightlyFailures.ts';

// Short snippets of the real logs in .cache/nightly-sample/51745596813 (tonight) and .../51530939823 (the night before).
const TONIGHT = [
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:27:54.4417621Z   … 12.0 min, running: check:floating-parts 139s, test:look-e2e 18s; 370 waiting',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:27:29.3697301Z   ✓ test:blank-walls (4 units) 1.6s',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:27:51.3557099Z   ✗ check:blank-walls 88.2s',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:27:52.6782960Z   ✓ test:landmark-triage 1.3s',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:27:36.8623928Z   ✓ build:explorer-looks -- --check 3.0s',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:35:39.2444957Z ',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:35:39.2450283Z ──── check:blank-walls ────',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:35:39.2452958Z 1714 models, 6576 plain patches, 2690 seen from a street and not against a neighbour, on 664 models; 221 confirmed blank on a photo, 2469 not (memory off)',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:35:39.2455278Z BLANK WALL artis-library: 73 m2 of plain wall seen from the street without a photo saying so, a model without an entry may have none',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:35:39.2457461Z      10.8 x 6.8 m from 0 m, faces 299.6, seen from Plantage Middenlaan @ 52.365717,4.914417',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:35:39.2517811Z 835 passed, 1 failed in 19.7 min: check:blank-walls (logs in /tmp/check-canal-Xh19TA)',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:35:40.0000000Z ##[error]Process completed with exit code 1.',
].join('\n');

const NIGHT_BEFORE = [
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-24T07:05:06.1362910Z   ✗ check:window-stickers 36.3s',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-24T07:06:58.2792010Z   ✗ check:blank-walls 111.5s',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-24T07:12:49.7026740Z ──── check:window-stickers ────',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-24T07:12:49.7030302Z STALE bergstraat-5-11: sticker share 0 < baseline 0.067 (lower with --write)',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-24T07:12:49.7036454Z FAIL carrousel-casino: sticker share 1 > 0.2 for a model without a baseline entry (set its windows into the wall: set-in-parts.ts)',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-24T07:12:49.7038778Z FAIL de-papegaai: sticker share 0.5 > baseline 0',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-24T07:12:49.7065402Z 1055 models: 1041 ok, 2 over, 12 stale',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-24T07:12:49.7065877Z ──── check:blank-walls ────',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-24T07:12:49.7068136Z BLANK WALL nieuwe-achtergracht-129: 431 m2 of plain wall seen from the street without a photo saying so, allowed 96',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-24T07:12:49.7205331Z 779 passed, 2 failed in 15.3 min: check:window-stickers, check:blank-walls (logs in /tmp/check-canal-dQemhJ)',
].join('\n');

test('cleanLine strips the BOM, colour codes and the job/step/timestamp prefix', () => {
  assert.deepEqual(cleanLine('﻿check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:13:52.5966601Z Current runner version: \'2.338.2\''),
    { job: 'check:canal (rest)', message: 'Current runner version: \'2.338.2\'' });
  assert.deepEqual(cleanLine('\u001b[91mcheck:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:27:51.3557099Z   ✗ check:blank-walls 88.2s\u001b[0m'),
    { job: 'check:canal (rest)', message: '✗ check:blank-walls 88.2s' });
  assert.deepEqual(cleanLine('a bare line without tabs'), { job: '', message: 'a bare line without tabs' });
  // A leading tab is a prefix with an empty job; a single tab means there is no prefix at all.
  assert.deepEqual(cleanLine('\tJOB\t2026-12-25T07:00:00.0000000Z hello'), { job: '', message: 'hello' });
  assert.deepEqual(cleanLine('one-tab\tonly'), { job: '', message: 'one-tab\tonly' });
});

test('substantive leaves out blank lines, ## annotations and ──── banners', () => {
  assert.equal(substantive(' '), false);
  assert.equal(substantive('##[error]Process completed with exit code 1.'), false);
  assert.equal(substantive('──── check:blank-walls ────'), false);
  assert.equal(substantive('BLANK WALL artis-library: 73 m2 of plain wall'), true);
});

test('parseMark reads every mark form scripts/check-canal.ts prints', () => {
  assert.deepEqual(parseMark('✗ check:blank-walls 88.2s'), { name: 'check:blank-walls', form: 'plain', failed: true });
  assert.deepEqual(parseMark('✓ test:engine (84 units) 63.6s'), { name: 'test:engine', form: 'grouped', failed: false });
  assert.deepEqual(parseMark('✗ test:blank-walls (4 units, 1 failed) 1.6s'), { name: 'test:blank-walls', form: 'grouped', failed: true });
  assert.deepEqual(parseMark('✓ build:explorer-looks -- --check 3.0s'), { name: 'build:explorer-looks -- --check', form: 'plain', failed: false });
  assert.deepEqual(parseMark('- check:window-stickers skipped'), { name: 'check:window-stickers', form: 'plain', failed: false });
  assert.deepEqual(parseMark('- test:trees (4 units, 4 skipped) 0.1s'), { name: 'test:trees', form: 'grouped', failed: false });
  assert.deepEqual(parseMark('✓ check:tunnels unchanged since it passed (693s then)'), { name: 'check:tunnels', form: 'plain', failed: false });
  assert.deepEqual(parseMark('not ok 3 swapComplement swaps the complement'), { name: 'swapComplement swaps the complement', form: 'tap', failed: true });
  // A plain mark without a duration keeps its whole name.
  assert.deepEqual(parseMark('✗ some-unit'), { name: 'some-unit', form: 'plain', failed: true });
  assert.equal(parseMark('… 12.0 min, running: check:tunnels 660s; 389 waiting'), undefined);
  assert.equal(parseMark('835 passed, 1 failed in 19.7 min: check:blank-walls (logs in /tmp/x)'), undefined);
  assert.equal(parseMark('- a bullet of some output, not a mark'), undefined);
});

test('parseLog reads tonight\'s log: one failure, and its error is the first BLANK WALL finding, not the summary', () => {
  const failures = parseLog(TONIGHT);
  assert.equal(failures.length, 1);
  assert.equal(failures[0].name, 'check:blank-walls');
  assert.deepEqual(failures[0].jobs, ['check:canal (rest)']);
  assert.match(failures[0].error, /^BLANK WALL artis-library: 73 m2 of plain wall/);
});

test('parseLog reads the night before: FAIL beats the STALE notes, BLANK WALL beats the counts', () => {
  const failures = parseLog(NIGHT_BEFORE);
  assert.deepEqual(failures.map(f => f.name), ['check:window-stickers', 'check:blank-walls']);
  assert.match(failures.find(f => f.name === 'check:window-stickers')!.error, /^FAIL carrousel-casino: sticker share 1 > 0\.2/);
  assert.match(failures.find(f => f.name === 'check:blank-walls')!.error, /^BLANK WALL nieuwe-achtergracht-129: 431 m2/);
});

// Made up: the real log has `  ✓ test:blank-walls (4 units) 1.6s` here; flipping the ✓ to ✗ is the case to cover.
// As in a real log, the `──── ────` section prints after every mark.
const GROUP_MARKS = [
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:27:29.3697301Z   ✗ test:blank-walls (4 units) 1.6s',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:27:32.7727212Z   ✓ test:landmark-lod (6 units) 3.4s',
].join('\n');
const GROUP_SECTION = [
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:35:39.2450283Z ──── check:blank-walls ────',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:35:39.2455278Z BLANK WALL artis-library: 73 m2 of plain wall seen from the street',
].join('\n');
const FLIPPED_GROUP = `${GROUP_MARKS}\n${GROUP_SECTION}`;

test('a grouped unit that failed is named, even when no ──── section carries its name', () => {
  const failures = parseLog(FLIPPED_GROUP);
  assert.deepEqual(failures.map(f => f.name), ['test:blank-walls']);
});

// Made up: a short snippet of .cache/nightly-sample/made-up-grouped/x.txt, the real log of 51745596813 with the
// group `test:blank-walls` flipped to failed (its real mark is `✓ test:blank-walls (4 units) 1.6s`).
// As in a real log, the `──── ────` sections print after every mark.
const MADE_UP_MARKS = [
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:27:29.3697301Z   ✗ test:blank-walls › src/a/x.test.ts 0.9s',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:27:29.3697301Z   ✗ test:blank-walls (4 units, 1 failed) 1.6s',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:27:29.3697301Z   - check:needs-build skipped',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:27:51.3557099Z   ✗ check:blank-walls 88.2s',
].join('\n');
const MADE_UP_SECTIONS = [
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:27:29.3697301Z ──── test:blank-walls › src/a/x.test.ts ────',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:27:29.3697301Z TAP version 13',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:27:29.3697301Z not ok 1 - the wall is plain',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:27:29.3697301Z AssertionError: expected 3 to equal 4',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:35:39.2450283Z ──── check:blank-walls ────',
  'check:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:35:39.2455278Z BLANK WALL artis-library: 73 m2 of plain wall seen from the street without a photo saying so',
].join('\n');
const MADE_UP_GROUPED = `${MADE_UP_MARKS}\n${MADE_UP_SECTIONS}`;

test('made-up grouped log: one line for the failed file, not for the group, the test inside its section, or the skipped check', () => {
  const failures = parseLog(MADE_UP_GROUPED);
  assert.deepEqual(failures.map(f => f.name), ['test:blank-walls › src/a/x.test.ts', 'check:blank-walls']);
  // The file's own section carries the error, and the AssertionError beats the `not ok` line before it.
  assert.equal(failures[0].error, 'AssertionError: expected 3 to equal 4');
  assert.match(failures[1].error, /^BLANK WALL artis-library: 73 m2 of plain wall/);
});

test('the group line counts when none of its parts is reported as failed: a retry that passed cancels the part', () => {
  const partRetried = `${MADE_UP_MARKS}\ncheck:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:40:00.0000000Z   ✓ test:blank-walls › src/a/x.test.ts 1.0s\n${MADE_UP_SECTIONS}`;
  assert.deepEqual(parseLog(partRetried).map(f => f.name), ['test:blank-walls', 'check:blank-walls']);
  // A pass of the group cancels the group; a pass of the part does not cancel the group's own failure.
  const groupRetried = `${MADE_UP_MARKS}\ncheck:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:40:00.0000000Z   ✓ test:blank-walls (4 units) 0.9s\n${MADE_UP_SECTIONS}`;
  assert.deepEqual(parseLog(groupRetried).map(f => f.name), ['test:blank-walls › src/a/x.test.ts', 'check:blank-walls']);
});

test('a skipped check is not a failure, in the plain and the grouped form', () => {
  const skipped = [
    'job\tS\t2026-12-25T07:00:00.0000000Z   - check:needs-build skipped',
    'job\tS\t2026-12-25T07:01:00.0000000Z   - test:trees (4 units, 4 skipped) 0.1s',
    'job\tS\t2026-12-25T07:02:00.0000000Z   ✓ test:steady 2.0s',
  ].join('\n');
  assert.deepEqual(parseLog(skipped), []);
});

test('parseLog takes the job from the failure\'s own line, not from the first line of the log', () => {
  const twoJobs = [
    'job-a\tS\t2026-12-25T07:00:00.0000000Z   ✓ check:fine 1.0s',
    'job-b\tS\t2026-12-25T07:00:01.0000000Z   ✗ check:broken 2.0s',
    'job-b\tS\t2026-12-25T07:00:02.0000000Z FAIL broke in job-b',
  ].join('\n');
  const failures = parseLog(twoJobs);
  assert.deepEqual(failures.map(f => [f.name, f.jobs, f.error]), [['check:broken', ['job-b'], 'FAIL broke in job-b']]);
});

test('one log of a whole run: a job whose report section comes first does not hide the next job\'s failure', () => {
  const line = (job: string, message: string) => `${job}\tUNKNOWN STEP\t2026-12-25T07:00:00.0000000Z ${message}`;
  const run = [
    line('ground', '  ✗ check:kerbs 3.0s'), line('ground', '──── check:kerbs ────'), line('ground', 'FAIL kerb 1'),
    line('rest', '  ✗ check:birds 2.0s'), line('rest', '──── check:birds ────'), line('rest', 'FAIL bird 7'),
  ].join('\n');
  assert.deepEqual(parseLog(run), [
    { name: 'check:kerbs', jobs: ['ground'], error: 'FAIL kerb 1' },
    { name: 'check:birds', jobs: ['rest'], error: 'FAIL bird 7' },
  ]);
});

test('a grouped unit stays when only a longer name failed: "test:blank" is not "test:blank-walls › …"', () => {
  const log = [
    'j\tS\t2026-12-25T07:00:00.0000000Z   ✗ test:blank (2 units, 1 failed) 1.0s',
    'j\tS\t2026-12-25T07:00:01.0000000Z   ✗ test:blank-walls › src/a/x.test.ts 0.9s',
    'j\tS\t2026-12-25T07:00:02.0000000Z AssertionError: expected 3 to equal 4',
  ].join('\n');
  const failures = parseLog(log);
  assert.deepEqual(failures.map(f => f.name).sort(), ['test:blank', 'test:blank-walls › src/a/x.test.ts']);
  assert.equal(failures.find(f => f.name === 'test:blank-walls › src/a/x.test.ts')!.error, 'AssertionError: expected 3 to equal 4');
});

test('a pass of the same name in the same form cancels an earlier failure (a grouped unit retried green)', () => {
  const retried = `${GROUP_MARKS}\ncheck:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:40:00.0000000Z   ✓ test:blank-walls (4 units) 0.9s\n${GROUP_SECTION}`;
  assert.deepEqual(parseLog(retried), []);
  // …but a pass in another form does not: the plain mark is a different unit line.
  const otherForm = `${GROUP_MARKS}\ncheck:canal (rest)\tUNKNOWN STEP\t2026-12-25T07:40:00.0000000Z   ✓ test:blank-walls 5.0s\n${GROUP_SECTION}`;
  assert.deepEqual(parseLog(otherForm).map(f => f.name), ['test:blank-walls']);
  // A plain retry that passed is left out, and a plain failure after a pass stands.
  const plain = [
    'job\tS\t2026-12-25T07:00:00.0000000Z   ✗ test:flaky 1.0s',
    'job\tS\t2026-12-25T07:01:00.0000000Z   ✓ test:flaky 0.9s',
    'job\tS\t2026-12-25T07:02:00.0000000Z   ✓ test:steady 2.0s',
    'job\tS\t2026-12-25T07:03:00.0000000Z   ✗ test:broken 3.0s',
  ].join('\n');
  assert.deepEqual(parseLog(plain).map(f => f.name), ['test:broken']);
});

test('parseLog reads a node:test not ok line, and firstError falls back to the line after the mark without a section', () => {
  const tap = [
    'test:engine\tUNKNOWN STEP\t2026-12-25T08:00:00.0000000Z not ok 3 swapComplement swaps the complement',
    'test:engine\tUNKNOWN STEP\t2026-12-25T08:00:01.0000000Z AssertionError: expected 1 to equal 2',
    'test:engine\tUNKNOWN STEP\t2026-12-25T08:00:02.0000000Z ok 4 the other one',
  ].join('\n');
  const failures = parseLog(tap);
  assert.equal(failures.length, 1);
  assert.equal(failures[0].name, 'swapComplement swaps the complement');
  assert.equal(failures[0].error, 'AssertionError: expected 1 to equal 2');
});

test('dedupe: the same failure in two jobs is one entry, jobs listed together', () => {
  const a: Failure = { name: 'check:blank-walls', jobs: ['check:canal (rest)'], error: 'BLANK WALL x' };
  const b: Failure = { name: 'check:blank-walls', jobs: ['check:canal (more)'], error: 'BLANK WALL y' };
  const merged = dedupe([[a], [b]]);
  assert.equal(merged.length, 1);
  assert.deepEqual(merged[0].jobs, ['check:canal (more)', 'check:canal (rest)']);
  assert.equal(merged[0].error, 'BLANK WALL x');
});

test('compareNights marks tonight\'s failures still failing, new, or mended against the night before', () => {
  const report = compareNights(parseLog(TONIGHT), parseLog(NIGHT_BEFORE));
  assert.deepEqual(report.map(r => [r.name, r.status]), [['check:blank-walls', 'still failing'], ['check:window-stickers', 'mended']]);
  const flipped = compareNights(parseLog(NIGHT_BEFORE), parseLog(TONIGHT));
  assert.deepEqual(flipped.map(r => [r.name, r.status]), [['check:blank-walls', 'still failing'], ['check:window-stickers', 'new']]);
  const withGroup = compareNights(parseLog(FLIPPED_GROUP), []);
  assert.deepEqual(withGroup.map(r => [r.name, r.status]), [['test:blank-walls', 'new']]);
});

test('a check that still fails reports tonight\'s error and jobs, not the night before\'s', () => {
  const tonight: Failure[] = [{ name: 'check:x', jobs: ['job-new'], error: 'FAIL tonight' }];
  const before: Failure[] = [{ name: 'check:x', jobs: ['job-old'], error: 'FAIL before' }];
  assert.deepEqual(compareNights(tonight, before),
    [{ name: 'check:x', jobs: ['job-new'], error: 'FAIL tonight', status: 'still failing' }]);
});

test('formatLine prints name, job, the error cut at 160 characters, and the status', () => {
  const long = 'x'.repeat(200);
  const line = formatLine({ name: 'check:blank-walls', jobs: ['check:canal (rest)'], error: long, status: 'new' }, 18);
  assert.equal(line, `${'check:blank-walls'.padEnd(18)}  [check:canal (rest)]  ${'x'.repeat(ERROR_CUT)}  new`);
  assert.equal(ERROR_CUT, 160);
  assert.equal(firstError([], 'nothing', 0), '');
});

test('firstError reads a section that starts on the first line, and stops it at the next banner', () => {
  const lines = [
    { job: '', message: '──── x ────' },
    { job: '', message: 'BLANK WALL w: 1 m2' },
    { job: '', message: '──── y ────' },
    { job: '', message: 'AssertionError: e' },
    { job: '', message: '──── x ────' },
    { job: '', message: 'FAIL q' },
  ];
  // The first `──── x ────` wins, and the section ends at `──── y ────`, not at a later banner.
  assert.equal(firstError(lines, 'x', 3), 'BLANK WALL w: 1 m2');
  assert.equal(firstError([{ job: '', message: '──── x ────' }, { job: '', message: 'BLANK WALL w: 1 m2' }], 'x', 0), 'BLANK WALL w: 1 m2');
  // With nothing better in the section, the first substantive line answers.
  assert.equal(firstError([{ job: '', message: '──── x ────' }, { job: '', message: '13 models are under their entry' }], 'x', 0),
    '13 models are under their entry');
});

test('firstError leaves out blank and ## lines inside the section, and progress lines after a mark without one', () => {
  const noisy = [
    { job: '', message: '──── x ────' },
    { job: '', message: '##[error]Process completed with exit code 1.' },
    { job: '', message: '   ' },
  ];
  assert.equal(firstError(noisy, 'x', 0), '');
  const progress = [
    { job: '', message: '✗ x 1.0s' },
    { job: '', message: 'ok 2 all fine' },
  ];
  assert.equal(firstError(progress, 'x', 0), '');
  // Inside a section a `not ok` line is the unit's own output and is kept.
  assert.equal(firstError([{ job: '', message: '──── x ────' }, { job: '', message: 'not ok 1 - the wall is plain' }], 'x', 0),
    'not ok 1 - the wall is plain');
});

test('firstError matches the section name exactly: "check:blank" does not read the "check:blank-walls" section', () => {
  const lines = [
    { job: '', message: '✗ check:blank 1.0s' },
    { job: '', message: 'FAIL its own error' },
    { job: '', message: '──── check:blank-walls ────' },
    { job: '', message: 'AssertionError: the other unit' },
  ];
  // No section is named exactly "check:blank", so the error is the line after the mark, not the other unit's section.
  assert.equal(firstError(lines, 'check:blank', 0), 'FAIL its own error');
});

test('dedupe does not list a job twice when two logs report the same failure', () => {
  const a: Failure = { name: 'check:x', jobs: ['j'], error: 'e' };
  const b: Failure = { name: 'check:x', jobs: ['j'], error: 'f' };
  const merged = dedupe([[a], [b]]);
  assert.equal(merged.length, 1);
  assert.deepEqual(merged[0].jobs, ['j']);
});

test('readNight reads every log file of the folder, skips subdirectories, and dedupes across files', () => {
  const dir = mkdtempSync(join(tmpdir(), 'nightly-failures-'));
  try {
    writeFileSync(join(dir, 'a.txt'),
      'j\tS\t2026-12-25T07:00:00.0000000Z   ✗ check:x 1.0s\nj\tS\t2026-12-25T07:00:01.0000000Z AssertionError: boom\n');
    writeFileSync(join(dir, 'b.txt'), 'j\tS\t2026-12-25T07:00:00.0000000Z   ✗ check:x 2.0s\n');
    mkdirSync(join(dir, 'logs'));
    const failures = readNight(dir);
    assert.deepEqual(failures.map(f => [f.name, f.jobs]), [['check:x', ['j']]]);
    assert.equal(failures[0].error, 'AssertionError: boom');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the command prints one line per failure with tonight first, and usage with exit 2 without arguments', () => {
  const dir = mkdtempSync(join(tmpdir(), 'nightly-cli-'));
  try {
    const tonight = join(dir, 'tonight'), before = join(dir, 'before');
    mkdirSync(tonight);
    mkdirSync(before);
    writeFileSync(join(tonight, 'a.txt'),
      'job-a\tS\t2026-12-25T07:00:00.0000000Z   ✗ check:tonight 1.0s\njob-a\tS\t2026-12-25T07:00:01.0000000Z FAIL tonight broke\n');
    writeFileSync(join(before, 'b.txt'),
      'job-b\tS\t2026-12-24T07:00:00.0000000Z   ✗ check:before 2.0s\njob-b\tS\t2026-12-24T07:00:01.0000000Z AssertionError: before broke\n');
    const module = fileURLToPath(new URL('./nightlyFailures.ts', import.meta.url));
    const linesOf = (out: string) => out.split('\n').filter(Boolean);
    const run = spawnSync(process.execPath, ['--import', 'tsx', module, tonight, before], { encoding: 'utf8' });
    assert.equal(run.status, 0);
    assert.deepEqual(linesOf(run.stdout), [
      'check:before   [job-b]  AssertionError: before broke  mended',
      'check:tonight  [job-a]  FAIL tonight broke  new',
    ]);
    // The first argument is tonight: swapping the folders swaps new and mended.
    const swapped = spawnSync(process.execPath, ['--import', 'tsx', module, before, tonight], { encoding: 'utf8' });
    assert.equal(swapped.status, 0);
    assert.deepEqual(linesOf(swapped.stdout), [
      'check:before   [job-b]  AssertionError: before broke  new',
      'check:tonight  [job-a]  FAIL tonight broke  mended',
    ]);
    const usage = spawnSync(process.execPath, ['--import', 'tsx', module], { encoding: 'utf8' });
    assert.equal(usage.status, 2);
    assert.match(usage.stderr, /usage: node --import tsx scripts\/gate\/nightlyFailures\.ts/);
    // One folder alone is not enough either.
    const half = spawnSync(process.execPath, ['--import', 'tsx', module, tonight], { encoding: 'utf8' });
    assert.equal(half.status, 2);
    assert.match(half.stderr, /usage: node --import tsx scripts\/gate\/nightlyFailures\.ts/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
