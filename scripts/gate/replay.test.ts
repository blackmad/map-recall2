import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chain, importsOf, kindOf, parseNameStatus, replay, touched, type Seen } from './replay.ts';

const unit = (name: string, seconds: number, files: string[], lists: Array<[string, boolean]> = []): Seen => ({ name, seconds, files: new Set(files), lists });

test('a unit runs again for a path it read, and for a file added to a directory it listed', () => {
  const ground = unit('ground', 100, ['src/ground.ts', 'data/cells/1_2.bin']);
  const lister = unit('lister', 10, ['scripts/list.ts'], [['data/cells', false], ['models', true]]);
  assert.equal(touched(ground, parseNameStatus('M\tsrc/ground.ts\n')), 'src/ground.ts');
  assert.equal(touched(ground, parseNameStatus('M\tsrc/other.ts\nA\tdata/cells/9_9.bin\n')), undefined, 'a new file it never listed or read');
  assert.match(touched(lister, parseNameStatus('A\tdata/cells/9_9.bin\n')) ?? '', /^data\/cells\//);
  assert.equal(touched(lister, parseNameStatus('M\tdata/cells/1_2.bin\n')), undefined, 'a listing holds names, not contents');
  assert.equal(touched(lister, parseNameStatus('A\tdata/cells/deep/x.bin\n')), undefined, 'not recursive');
  assert.match(touched(lister, parseNameStatus('D\tmodels/a/b/c.glb\n')) ?? '', /^models\//);
});

test('replay: the work each commit repeats, and the units that account for it', () => {
  const units = [unit('audit', 500, ['models/a.glb', 'models/b.glb', 'catalogue.json']), unit('ground', 2000, ['src/ground.ts']), unit('small', 1, ['src/ground.ts', 'catalogue.json'])];
  const result = replay(units, [
    { sha: 'one', changes: parseNameStatus('A\tmodels/c.glb\nM\tcatalogue.json\n') },
    { sha: 'two', changes: parseNameStatus('M\tmodels/a.glb\n') },
    { sha: 'three', changes: parseNameStatus('M\tREADME.md\n') },
    { sha: 'four', changes: parseNameStatus('M\tsrc/ground.ts\n') },
  ]);
  assert.equal(result.full, 2501);
  assert.deepEqual(result.commits.map(commit => [commit.sha, commit.units, commit.seconds]), [['one', 2, 501], ['two', 1, 500], ['three', 0, 0], ['four', 2, 2001]]);
  assert.deepEqual(result.units.map(entry => [entry.name, entry.commits, entry.total]), [['ground', 1, 2000], ['audit', 2, 1000], ['small', 2, 2]]);
  assert.deepEqual(result.units[1].causes, [['catalogue.json', 1], ['models/<id>.glb', 1]]);
});

test('causes are grouped by kind: one landmark, one cell', () => {
  assert.equal(kindOf('scripts/landmarks/singel-184-208-footprints.json'), 'scripts/landmarks/<id>-footprints.json');
  assert.equal(kindOf('public/canal-drive/models/abn-amro.glb'), 'public/canal-drive/models/<id>.glb');
  assert.equal(kindOf('public/data/extracts/amsterdam/world-v1/cells/-1_0.bin'), 'public/data/extracts/amsterdam/world-v1/cells/<cell>.bin');
  assert.equal(kindOf('src/canalRecall/look/palette.ts'), 'src/canalRecall/look/palette.ts');
});

test('why: the shortest chain of relative imports from the entry to the file', () => {
  const sources: Record<string, string> = {
    'scripts/check.ts': `import { a } from '../src/a';\nimport fs from 'node:fs';\nimport { far } from '../src/long1.ts';`,
    'src/a.ts': `export { b } from './b.js';\nconst lazy = await import('./data.json');`,
    'src/b.ts': `import type { T } from './hub';\nimport { hub } from './hub';`,
    'src/long1.ts': `import './long2';`, 'src/long2.ts': `import './b';`,
    'src/hub/index.ts': `export const hub = 1;`, 'src/data.json': '{}', 'src/unrelated.ts': `import './hub';`,
  };
  const known = new Set(Object.keys(sources));
  assert.deepEqual(importsOf('src/a.ts', sources['src/a.ts'], known), ['src/b.ts', 'src/data.json']);
  const read = (file: string) => sources[file];
  assert.deepEqual(chain(['scripts/check.ts'], 'src/hub/index.ts', known, read), ['scripts/check.ts', 'src/a.ts', 'src/b.ts', 'src/hub/index.ts']);
  assert.deepEqual(chain(['scripts/check.ts'], 'src/data.json', known, read), ['scripts/check.ts', 'src/a.ts', 'src/data.json']);
  assert.equal(chain(['scripts/check.ts'], 'src/unrelated.ts', known, read), undefined);
});
