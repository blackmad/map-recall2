import assert from 'node:assert/strict';
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { Derived, canonical, codeKey, derivedMode } from './derived.ts';
import { prune } from './derivedPrune.ts';
import { FILE_TIMES, TODAY } from './results.ts';

const scratch = () => mkdtempSync(join(tmpdir(), 'derived-'));
const files = (root: string, tree: Record<string, string>) => { for (const [name, text] of Object.entries(tree)) { mkdirSync(dirname(join(root, name)), { recursive: true }); writeFileSync(join(root, name), text); } };

test('canonical: one text per value, whatever the key order; maps and sets by content', () => {
  assert.equal(canonical({ b: 1, a: [2, { d: 3, c: 4 }] }), canonical({ a: [2, { c: 4, d: 3 }], b: 1 }));
  assert.equal(canonical({ a: 1, gone: undefined }), canonical({ a: 1 }));
  assert.equal(canonical(new Set(['b', 'a'])), canonical(new Set(['a', 'b'])));
  assert.equal(canonical(new Map([['x', 1], ['y', 2]])), canonical(new Map([['y', 2], ['x', 1]])));
  assert.notEqual(canonical([1, 2]), canonical([2, 1]), 'an array keeps its order');
  assert.notEqual(canonical(0), canonical(-0));
  assert.notEqual(canonical(NaN), canonical(null));
  assert.notEqual(canonical('1'), canonical(1));
  assert.notEqual(canonical(new Float32Array([1, 2])), canonical(new Float32Array([1, 3])));
  assert.throws(() => canonical(() => 1));
});

test('a result is computed once per input, and a different input or different code computes again', async () => {
  const dir = scratch();
  let runs = 0;
  const score = (n: number) => () => { runs += 1; return { n, list: [n, undefined, n * 2], skip: undefined }; };
  const first = new Derived<unknown>('scores', 'code-1', { dir, mode: 'on' });
  const fresh = await first.through({ id: 'a', n: 2 }, score(2));
  const again = await first.through({ n: 2, id: 'a' }, score(2));
  assert.deepEqual(fresh, again);
  assert.deepEqual(fresh, { n: 2, list: [2, null, 4] }, 'a fresh result has made the same JSON round trip as a remembered one');
  assert.equal(runs, 1);
  await first.through({ id: 'a', n: 3 }, score(3));
  assert.equal(runs, 2);
  assert.equal(first.summary(), '1 remembered, 2 computed');
  // Another process, same code: remembered. Other code: computed.
  await new Derived<unknown>('scores', 'code-1', { dir, mode: 'on' }).through({ id: 'a', n: 2 }, score(2));
  assert.equal(runs, 2);
  await new Derived<unknown>('scores', 'code-2', { dir, mode: 'on' }).through({ id: 'a', n: 2 }, score(2));
  assert.equal(runs, 3);
  await new Derived<unknown>('other', 'code-1', { dir, mode: 'on' }).through({ id: 'a', n: 2 }, score(2));
  assert.equal(runs, 4);
  assert.deepEqual(readdirSync(join(dir, 'scores')).length, 2, 'one file per kind and code, however many results');
});

test('a torn line is skipped, and what follows it is still remembered', async () => {
  const dir = scratch();
  const memo = new Derived<number>('k', 'c', { dir, mode: 'on' });
  await memo.through('a', () => 1);
  const [file] = readdirSync(join(dir, 'k'));
  appendFileSync(join(dir, 'k', file), 'half a line with no newline at the en');
  appendFileSync(join(dir, 'k', file), `\n${'f'.repeat(64)} {"not": "closed"\n`);
  await new Derived<number>('k', 'c', { dir, mode: 'on' }).through('b', () => 2);
  let runs = 0;
  const later = new Derived<number>('k', 'c', { dir, mode: 'on' });
  assert.equal(await later.through('a', () => { runs += 1; return 9; }), 1);
  assert.equal(await later.through('b', () => { runs += 1; return 9; }), 2);
  assert.equal(runs, 0);
});

test('inputs given as a function are gathered only when the memory is on', async () => {
  const dir = scratch();
  let gathered = 0;
  const inputs = () => { gathered += 1; return ['a', 1]; };
  assert.equal(await new Derived<number>('k', 'c', { dir, mode: 'off' }).through(inputs, () => 5), 5);
  assert.equal(gathered, 0);
  assert.equal(await new Derived<number>('k', 'c', { dir, mode: 'on' }).through(inputs, () => 5), 5);
  assert.equal(await new Derived<number>('k', 'c', { dir, mode: 'on' }).through(['a', 1], () => 9), 5, 'the same key as the plain value');
  assert.equal(gathered, 1);
});

test('off computes every time and remembers nothing; verify computes and refuses a result that differs', async () => {
  const dir = scratch();
  let runs = 0;
  const off = new Derived<number>('k', 'c', { dir, mode: 'off' });
  await off.through(1, () => { runs += 1; return 7; });
  await off.through(1, () => { runs += 1; return 7; });
  assert.equal(runs, 2);
  assert.deepEqual(readdirSync(dir), [], 'nothing written');

  await new Derived<number>('k', 'c', { dir, mode: 'on' }).through(1, () => 7);
  const verify = new Derived<number>('k', 'c', { dir, mode: 'verify' });
  assert.equal(await verify.through(1, () => { runs += 1; return 7; }), 7);
  assert.equal(runs, 3, 'verify computes even when it remembers');
  await assert.rejects(verify.through(1, () => 8, 'item one'), /item one.*remembered result differs/s);
  assert.equal(await new Derived<number>('k', 'c', { dir, mode: 'on' }).through(1, () => 9), 7, 'a refused result did not replace the remembered one');
});

test('the mode: on by default, off on CI, and what GATE_DERIVED says', () => {
  assert.equal(derivedMode({}), 'on');
  assert.equal(derivedMode({ CI: 'true' }), 'off');
  assert.equal(derivedMode({ CI: 'true', GATE_DERIVED: 'on' }), 'on');
  assert.equal(derivedMode({ GATE_DERIVED: 'verify' }), 'verify');
  assert.throws(() => derivedMode({ GATE_DERIVED: 'yes' }));
});

test('the code key covers the named files and everything the closures import, and changes with any of them', () => {
  const root = scratch();
  files(root, {
    'scripts/check.ts': `import { score } from '../src/score';\nimport { MODELS } from '../src/models';`,
    'src/score.ts': `import { area } from './geometry.js';\nimport limits from './limits.json';\nimport type { Model } from './models';\nexport interface Row { look?: import('./unrelated').Look; model: Model }`,
    'src/geometry.ts': `export const area = 1;`, 'src/limits.json': '{"min": 1}',
    'src/models.ts': `import data from './catalogue.json';`, 'src/catalogue.json': '[]', 'src/unrelated.ts': '',
  });
  const code = { files: ['scripts/check.ts'], closures: ['src/score.ts'] };
  const before = codeKey(code, root);
  assert.deepEqual(before.files, ['scripts/check.ts', 'src/geometry.ts', 'src/limits.json', 'src/score.ts'], 'the registry the check imports is not in the closure of the computation');
  assert.equal(codeKey(code, root).key, before.key);
  const changed = (name: string, text: string) => { writeFileSync(join(root, name), text); return codeKey(code, root).key; };
  assert.equal(changed('src/catalogue.json', '[1]'), before.key, 'data outside the closure does not forget anything');
  assert.equal(changed('src/unrelated.ts', 'export {}'), before.key);
  const keys = new Set([before.key, changed('src/geometry.ts', 'export const area = 2;'), changed('src/limits.json', '{"min": 2}'), changed('scripts/check.ts', '// edited')]);
  assert.equal(keys.size, 4, 'each edit to covered code gives a new key');
  assert.throws(() => codeKey({ closures: ['src/missing.ts'] }, root), /cannot be read/);
});

test('prune forgets the code versions nobody has asked lately, and a hit counts as asking', async () => {
  const dir = scratch();
  await new Derived<number>('k', 'old-code', { dir, mode: 'on' }).through('a', () => 1);
  await new Derived<number>('k', 'code-in-use', { dir, mode: 'on' }).through('a', () => 2);
  const all = readdirSync(join(dir, 'k')).map(name => join(dir, 'k', name));
  assert.equal(all.length, 2);
  const longAgo = new Date(Date.now() - 40 * 86_400_000);
  for (const file of all) utimesSync(file, longAgo, longAgo);
  assert.equal(await new Derived<number>('k', 'code-in-use', { dir, mode: 'on' }).through('a', () => 99), 2);
  assert.equal(prune(7, dir), 1);
  let runs = 0;
  await new Derived<number>('k', 'code-in-use', { dir, mode: 'on' }).through('a', () => { runs += 1; return 2; });
  await new Derived<number>('k', 'old-code', { dir, mode: 'on' }).through('a', () => { runs += 1; return 1; });
  assert.equal(runs, 1, 'only the pruned one is computed again');
});

// The gate does not cache a unit that loads code reading file times, and keeps one that reads today's date for the
// day only (results.ts). The two landmark audits load these modules; with either pattern in one of them the audits
// would run in every gate (2026-12-12: `prune` was in derived.ts, and both audits were refused).
test('the modules the audits load for their memory read neither file times nor today\'s date', () => {
  for (const file of ['scripts/gate/derived.ts', 'scripts/gate/replay.ts', 'scripts/lib/tileIndex.ts', 'scripts/lib/glbSoup.ts', 'scripts/lib/placedFootprints.ts',
    'scripts/lib/landmarkAbutterCandidates.ts', 'scripts/check-osm-under-models.ts', 'scripts/check-landmark-abutters.ts']) {
    const text = readFileSync(file, 'utf8');
    assert.doesNotMatch(text, FILE_TIMES, `${file} reads file times: the gate would not cache the audits`);
    assert.doesNotMatch(text, TODAY, `${file} reads today's date: the gate would run the audits again every day`);
  }
});
