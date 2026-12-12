// Every test file is run by a gate step or named in unrun-tests.txt, and that list only shrinks
// (scripts/check-canal/unrunTests.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { complaint, judge, listed, pruned, testFilesIn, verdict } from './unrunTests.ts';

test('the test files a command names: plain words, quoted words and globs', () => {
  const found = testFilesIn([
    'node --import tsx --test scripts/check-canal/units.test.ts',
    'node --test "./scripts/check-canal/coverage.test.ts" --test-reporter=dot',
    'node --import tsx --test scripts/check-canal/unrun*.test.ts',
    'node --import tsx scripts/check-canal.ts --part=core',
  ]);
  assert.deepEqual([...found].sort(), ['scripts/check-canal/coverage.test.ts', 'scripts/check-canal/units.test.ts', 'scripts/check-canal/unrunTests.test.ts']);
});

test('the list: one path a line, comments and blank lines aside', () => {
  assert.deepEqual(listed('# why\nsrc/a.test.ts\n\n  src/b.test.ts   # needs the archive\n#src/c.test.ts\n'), ['src/a.test.ts', 'src/b.test.ts']);
});

test('a new unrun test is fresh; a listed one that is now run, or gone, is stale', () => {
  const present = ['src/listed.test.ts', 'src/new.test.ts', 'src/run.test.ts', 'src/wired.test.ts'];
  const run = new Set(['src/run.test.ts', 'src/wired.test.ts']);
  const result = judge(present, run, ['src/listed.test.ts', 'src/wired.test.ts', 'src/deleted.test.ts']);
  assert.deepEqual(result, { unrun: ['src/listed.test.ts', 'src/new.test.ts'], fresh: ['src/new.test.ts'], stale: ['src/deleted.test.ts', 'src/wired.test.ts'] });
  const said = complaint(result);
  assert.match(said, /1 test file is run by no step of check:canal:\n {2}src\/new\.test\.ts/);
  assert.match(said, /2 lines of .*unrun-tests\.txt name a test the gate now runs, or one that is gone/);
  assert.equal(complaint(judge(present, run, ['src/listed.test.ts', 'src/new.test.ts'])), '');
});

test('prune drops only the stale lines', () => {
  const text = '# header\nsrc/a.test.ts\nsrc/b.test.ts # reason\nsrc/c.test.ts\n';
  assert.equal(pruned(text, ['src/b.test.ts']), '# header\nsrc/a.test.ts\nsrc/c.test.ts\n');
  assert.equal(pruned(text, []), text);
});

test('this checkout: no test file outside the gate that the list does not name, and no stale line in the list', () => {
  const result = verdict();
  assert.ok(result.unrun.length < 1000 && result.unrun.every(file => /\.test\./.test(file)));
  assert.equal(complaint(result), '', complaint(result));
});
