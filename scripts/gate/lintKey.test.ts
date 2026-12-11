import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { ABSENT, blobId, holds, parseIndex, parseStatus, splitListing, treeKey, type Green } from './lintKey.ts';

const text = (value: string) => new TextEncoder().encode(value);

test('blobId is git\'s own blob id, so a dirty file and its committed copy share a state', () => {
  const body = 'export const a = 1;\n';
  const git = execFileSync('git', ['hash-object', '--stdin'], { input: body, encoding: 'utf8' }).trim();
  assert.equal(blobId(text(body)), git);
  assert.equal(blobId(text('')), 'e69de29bb2d1d6434b8b29ae775ad8c2e48c5391');
});

test('parseIndex reads `git ls-files -s -z`, paths with spaces and tabs included', () => {
  const out = '100644 aaa 0\tsrc/a.ts\x00100644 bbb 0\tsrc/dir with space/b.ts\x00100755 ccc 0\tsrc/tab\there.ts\x00';
  assert.deepEqual([...parseIndex(out)], [['src/a.ts', 'aaa'], ['src/dir with space/b.ts', 'bbb'], ['src/tab\there.ts', 'ccc']]);
});

test('parseIndex keeps every stage of an unmerged path, so a conflict never looks like a clean tree', () => {
  const out = '100644 base 1\tsrc/a.ts\x00100644 ours 2\tsrc/a.ts\x00100644 theirs 3\tsrc/a.ts\x00';
  assert.equal(parseIndex(out).get('src/a.ts'), '1:base+2:ours+3:theirs');
});

test('parseStatus lists every path the working tree may differ on', () => {
  const out = ' M src/a.ts\x00M  src/b.ts\x00?? src/new file.ts\x00 D src/gone.ts\x00AM src/c.ts\x00';
  assert.deepEqual(parseStatus(out), ['src/a.ts', 'src/b.ts', 'src/new file.ts', 'src/gone.ts', 'src/c.ts']);
  assert.deepEqual(parseStatus(''), []);
});

test('treeKey ignores order and changes with any file, the compiler or the packages', () => {
  const files = new Map([['src/a.ts', '1'], ['src/b.ts', '2']]);
  const base = treeKey({ typescript: '5.8.3', packages: 'p', files });
  assert.equal(treeKey({ typescript: '5.8.3', packages: 'p', files: new Map([...files].reverse()) }), base);
  assert.notEqual(treeKey({ typescript: '5.8.3', packages: 'p', files: new Map([...files, ['src/c.ts', '3']]) }), base);
  assert.notEqual(treeKey({ typescript: '5.8.3', packages: 'p', files: new Map([['src/a.ts', '1'], ['src/b.ts', '9']]) }), base);
  assert.notEqual(treeKey({ typescript: '5.8.3', packages: 'p', files: new Map([['src/a.ts', '1']]) }), base);
  assert.notEqual(treeKey({ typescript: '5.9.0', packages: 'p', files }), base);
  assert.notEqual(treeKey({ typescript: '5.8.3', packages: 'q', files }), base);
});

test('treeKey does not confuse a path with its neighbour\'s state', () => {
  const a = treeKey({ typescript: 't', packages: 'p', files: new Map([['src/a', 'b'], ['src/c', 'd']]) });
  const b = treeKey({ typescript: 't', packages: 'p', files: new Map([['src/a', 'b\0src/c'], ['d', '']]) });
  assert.notEqual(a, b);
});

test('a green holds only while every file it read outside src is unchanged', () => {
  const green: Green = { at: '2026-12-11T12:00:00.000Z', seconds: 30, externals: { 'scripts/x.ts': 'x1', 'data/y.json': 'y1' } };
  const now: Record<string, string> = { 'scripts/x.ts': 'x1', 'data/y.json': 'y1' };
  assert.equal(holds(green, path => now[path] ?? ABSENT), true);
  assert.equal(holds(green, path => (path === 'data/y.json' ? 'y2' : now[path])), false);
  assert.equal(holds(green, path => (path === 'scripts/x.ts' ? ABSENT : now[path])), false);
  assert.equal(holds({ ...green, externals: {} }, () => ABSENT), true);
});

test('splitListing separates the program\'s outside files from the diagnostics', () => {
  const root = '/repo/worktrees/lane';
  const { externals, shown } = splitListing([
    '/repo/main/node_modules/typescript/lib/lib.es5.d.ts',
    '/repo/worktrees/lane/src/a.ts',
    '/repo/worktrees/lane/scripts/landmarks/builder.ts',
    '/repo/worktrees/lane/data/crossings/named.json',
    '/repo/worktrees/lane/node_modules/three/index.d.ts',
    '/repo/worktrees/lane-other/scripts/not-ours.ts',
    'src/a.ts(3,7): error TS2322: Type \'string\' is not assignable to type \'number\'.',
    '\u001b[96msrc/a.ts\u001b[0m:\u001b[93m3\u001b[0m - \u001b[91merror\u001b[0m',
    '',
  ], root);
  assert.deepEqual(externals, ['scripts/landmarks/builder.ts', 'data/crossings/named.json']);
  assert.equal(shown.length, 3);
  assert.match(shown[0], /error TS2322/);
});
