// The gate's result cache (scripts/gate/results.ts): what a trace means, and when a stored green still answers.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { ABSENT } from './lintKey.ts';
import { DIRECTORY, MAX_AGE_MS, Results, Tree, baseOf, classify, emptyTrace, envNames, locate, manifestOf, readTrace, stale, type Place, type Trace } from './results.ts';

const root = realpathSync(mkdtempSync(join(tmpdir(), 'gate-results-')));
after(() => rmSync(root, { recursive: true, force: true }));
const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
let edits = 0;
const put = (path: string, body: string, old = true) => {
  mkdirSync(join(root, path, '..'), { recursive: true });
  writeFileSync(join(root, path), body);
  // Older than the tree's snapshot, as a file in a real checkout is; never the same time twice, as an edit never is
  // (git, and so the tree, tells a changed file of the same size by its time).
  const when = new Date(Date.now() - 3_600_000 + (edits += 2000));
  if (old) utimesSync(join(root, path), when, when);
};
const settle = (path: string) => { const when = new Date(Date.now() - 3_600_000 + (edits += 2000)); utimesSync(join(root, path), when, when); git('update-index', '--refresh'); };
git('init', '-q');
put('src/a.ts', 'export const a = 1;\n');
put('src/b.ts', 'export const b = new Date();\n');
put('src/times.ts', 'export const t = (s: { mtimeMs: number }) => s.mtimeMs;\n');
put('data/x.json', '{"x":1}\n');
put('data/cells/1.bin', 'one');
put('data/cells/2.bin', 'two');
put('.gitignore', 'artifacts/\n');
git('add', '-A');
git('-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-qm', 'base');

const where: Place = { root, packages: [join(root, 'node_modules')], scratch: ['/tmp', '/private/tmp', realpathSync(tmpdir())], home: '/home/someone' };
const trace = (fill: (trace: Trace) => void): Trace => { const made = emptyTrace(); made.processes = 1; fill(made); return made; };
const abs = (path: string) => join(root, path);

test('locate: the checkout, what never matters, and what is outside', () => {
  assert.deepEqual(locate(abs('src/a.ts'), where), { repo: 'src/a.ts' });
  assert.equal(locate(abs('node_modules/three/index.js'), where), 'ignore');
  assert.equal(locate('/elsewhere/node_modules/x/index.js', where), 'ignore');
  assert.equal(locate('/eLSEWHERE/NODE_MODULES/TYPESCRIPT/LIB/TYPESCRIPT.JS', where), 'ignore', 'TypeScript asks for its own file case-swapped');
  assert.equal(locate('/elsewhere/not_modules/x/index.js', where), 'outside');
  assert.equal(locate('/tmp/scratch/file', where), 'ignore');
  assert.equal(locate('/usr/share/zoneinfo/UTC', where), 'ignore');
  assert.equal(locate(join(root, '..', 'package.json'), where), 'ignore', 'resolution walking up');
  assert.equal(locate(join(root, '..'), where), 'ignore');
  assert.equal(locate('/home/someone/.npmrc', where), 'ignore');
  assert.equal(locate(abs('.git'), where), 'ignore');
  assert.equal(locate(root.replace(/[a-z]/gi, letter => (letter === letter.toLowerCase() ? letter.toUpperCase() : letter.toLowerCase())), where), 'ignore', 'the case-swapped probe of the root');
  assert.equal(locate('/home/someone/Code/other-checkout/src/a.ts', where), 'outside');
});

test('Tree: blob ids from the index, hashed when dirty or untracked, absent, directory', () => {
  const tree = new Tree(root);
  assert.equal(tree.state('src/a.ts'), git('rev-parse', 'HEAD:src/a.ts').trim());
  assert.equal(tree.state('data'), DIRECTORY);
  assert.equal(tree.state('data/none.json'), ABSENT);
  put('data/x.json', '{"x":2}\n');
  put('data/new.json', '{}\n');
  const now = new Tree(root);
  assert.equal(now.state('data/x.json'), git('hash-object', 'data/x.json').trim());
  assert.notEqual(now.state('data/x.json'), git('rev-parse', 'HEAD:data/x.json').trim());
  assert.equal(now.state('data/new.json'), git('hash-object', 'data/new.json').trim());
  git('checkout', '--', 'data/x.json');
  settle('data/x.json');
  rmSync(abs('data/new.json'));
});

test('Tree: a file edited after the snapshot is hashed, not taken from the index', () => {
  const tree = new Tree(root);
  put('src/a.ts', 'export const a = 2;\n', false);
  assert.equal(tree.state('src/a.ts'), git('hash-object', 'src/a.ts').trim());
  git('checkout', '--', 'src/a.ts');
  settle('src/a.ts');
});

test('classify: modules and reads are inputs; a probe that found nothing is one too', () => {
  const reading = classify(trace(t => { t.modules.add(abs('src/a.ts')); t.reads.set(abs('data/x.json'), 5); t.reads.set(abs('data/none.json'), 6); t.reads.set(abs('node_modules/x/y.js'), 7); t.lists.set(abs('data/cells'), false); }), where);
  assert.equal(reading.reason, undefined);
  assert.deepEqual(reading.inputs, ['data/none.json', 'data/x.json', 'src/a.ts']);
  assert.deepEqual(reading.lists, [['data/cells', false]]);
  assert.equal(reading.today, false);
});

test('classify: what it wrote first is its own product and an output; artifacts writes do not bust other worktrees; read-then-rewrite is not cacheable', () => {
  const own = classify(trace(t => { t.writes.set(abs('out/made.json'), 10); t.reads.set(abs('out/made.json'), 20); t.reads.set(abs('src/a.ts'), 1); }), where);
  assert.deepEqual([own.reason, own.inputs, own.outputs], [undefined, ['src/a.ts'], ['out/made.json']]);
  const diag = classify(trace(t => { t.writes.set(abs('artifacts/viaducts/report.json'), 10); t.reads.set(abs('artifacts/viaducts/report.json'), 20); t.reads.set(abs('src/a.ts'), 1); }), where);
  assert.deepEqual([diag.reason, diag.inputs, diag.outputs], [undefined, ['src/a.ts'], []], 'gitignored artifacts/ diagnostics are neither inputs nor required outputs');
  const readArtifact = classify(trace(t => { t.reads.set(abs('artifacts/staged.json'), 5); }), where);
  assert.deepEqual([readArtifact.reason, readArtifact.inputs, readArtifact.outputs], [undefined, ['artifacts/staged.json'], []]);
  assert.match(classify(trace(t => { t.reads.set(abs('artifacts/staged.json'), 10); t.writes.set(abs('artifacts/staged.json'), 20); }), where).reason ?? '', /rewrites a file it read: artifacts\/staged\.json/);
  assert.match(classify(trace(t => { t.reads.set(abs('data/x.json'), 10); t.writes.set(abs('data/x.json'), 20); }), where).reason ?? '', /rewrites a file it read: data\/x\.json/);
});

test('classify: anything the tracer cannot follow means not cached', () => {
  const spawn = (file: string, extra = {}) => ({ via: 'spawn', file, args: [] as string[], shell: false, untraced: false, ...extra });
  const reason = (fill: (trace: Trace) => void) => classify(trace(fill), where).reason;
  assert.equal(classify(emptyTrace(), where).reason, 'left no trace');
  assert.equal(reason(t => { t.spawns.push(spawn('git')); }), 'starts git');
  assert.equal(reason(t => { t.spawns.push(spawn('/opt/x/node_modules/@esbuild/darwin-arm64/bin/esbuild', { args: ['--service=0.25.0'] })); }), 'starts esbuild');
  assert.equal(reason(t => { t.spawns.push(spawn('/opt/x/node_modules/tsx/node_modules/@esbuild/darwin-arm64/bin/esbuild', { args: ['--service=0.25.0', '--ping'] })); }), undefined);
  assert.equal(reason(t => { t.spawns.push(spawn(process.execPath)); t.spawns.push(spawn('tsx')); }), undefined);
  assert.equal(reason(t => { t.spawns.push(spawn('node', { untraced: true })); }), 'starts node with an environment of its own');
  assert.equal(reason(t => { t.spawns.push(spawn('node scripts/x.js', { shell: true })); }), 'starts a shell: node scripts/x.js');
  assert.equal(reason(t => { t.flags.add('network: example.org:443'); }), 'network: example.org:443');
  assert.equal(reason(t => { t.flags.add('native addon: /x/node_modules/sharp/build/Release/sharp.node'); }), 'native addon: /x/node_modules/sharp/build/Release/sharp.node');
  assert.equal(reason(t => { t.flags.add('native addon: /x/node_modules/fsevents/fsevents.node'); }), undefined);
  assert.match(reason(t => { t.reads.set('/home/someone/Code/other/data.json', 1); }) ?? '', /reads outside the checkout/);
  assert.match(reason(t => { t.reads.set(abs('.cache/tiles/1.png'), 1); }) ?? '', /reads the shared cache/);
  // Per-item results (derived.ts) are functions of what the unit read to make their keys: not inputs, not a refusal.
  assert.equal(reason(t => { t.reads.set(abs('.cache/gate/derived/landmark-abutters/ab/abc.json'), 1); t.writes.set(abs('.cache/gate/derived/landmark-abutters/cd/cde.json'), 2); }), undefined);
  assert.match(reason(t => { t.reads.set(abs('.cache/gate/results/abc.json'), 1); }) ?? '', /reads the shared cache/);
  assert.match(reason(t => { t.modules.add(abs('src/times.ts')); }) ?? '', /reads file times: src\/times\.ts/);
});

test('classify: a source that asks for today\'s date binds the verdict to the day', () => {
  assert.equal(classify(trace(t => { t.modules.add(abs('src/b.ts')); }), where).today, true);
});

test('readTrace merges every process, earliest read and write per path', () => {
  const dir = mkdtempSync(join(tmpdir(), 'gate-trace-'));
  writeFileSync(join(dir, '1-0-a.jsonl'), [{ h: {} }, { m: '/r/src/a.ts' }, { r: '/r/data/x', t: 30 }, { w: '/r/out', t: 40 }, { l: '/r/data', rec: false }, { s: { via: 'spawn', file: 'git', args: [], shell: false, untraced: false } }].map(record => JSON.stringify(record)).join('\n'));
  writeFileSync(join(dir, '2-1-b.jsonl'), `${[{ r: '/r/data/x', t: 10 }, { w: '/r/out', t: 50 }, { l: '/r/data', rec: true }, { f: 'network: h:1' }, { g: ['*.ts', '/r'] }].map(record => JSON.stringify(record)).join('\n')}\n{"r":"/r/cut`);
  const merged = readTrace(dir);
  rmSync(dir, { recursive: true, force: true });
  assert.equal(merged.processes, 2);
  assert.deepEqual([...merged.modules], ['/r/src/a.ts']);
  assert.equal(merged.reads.get('/r/data/x'), 10);
  assert.equal(merged.writes.get('/r/out'), 40);
  assert.equal(merged.lists.get('/r/data'), true);
  assert.deepEqual(merged.globs, [['*.ts', '/r']]);
  assert.equal(merged.spawns[0].file, 'git');
  assert.deepEqual([...merged.flags].sort(), ['a trace record was cut short', 'network: h:1']);
});

test('a green answers until an input, a listing or an output changes, or it ages out; missing artifacts/ diagnostics do not invalidate it', () => {
  const store = new Results(join(root, 'artifacts/results'), 'base');
  const reading = classify(trace(t => {
    t.modules.add(abs('src/a.ts')); t.reads.set(abs('data/x.json'), 5); t.reads.set(abs('data/none.json'), 6);
    t.lists.set(abs('data/cells'), false); t.writes.set(abs('out/made.json'), 7); t.writes.set(abs('artifacts/diag.json'), 8);
  }), where);
  put('out/made.json', 'made');
  const manifest = manifestOf(reading, new Tree(root), 12)!;
  assert.deepEqual(Object.keys(manifest.files), ['data/none.json', 'data/x.json', 'src/a.ts']);
  assert.deepEqual(Object.keys(manifest.outputs), ['out/made.json']);
  assert.equal(manifest.files['data/none.json'], ABSENT);
  store.store('tsx check.ts', 'check', manifest);
  const look = () => store.lookup('tsx check.ts', new Tree(root));
  assert.ok('hit' in look(), 'hits even though artifacts/diag.json does not exist in this worktree');
  assert.deepEqual(store.lookup('tsx other.ts', new Tree(root)), { miss: 'has not passed here before' });
  assert.deepEqual(new Results(join(root, 'artifacts/results'), 'another base').lookup('tsx check.ts', new Tree(root)), { miss: 'has not passed here before' });

  put('data/x.json', '{"x":3}\n');
  assert.deepEqual(look(), { miss: 'changed: data/x.json' });
  git('checkout', '--', 'data/x.json');
  settle('data/x.json');
  assert.ok('hit' in look(), 'the same content again is the same state');

  put('data/none.json', '{}');
  assert.deepEqual(look(), { miss: 'changed: data/none.json' });
  rmSync(abs('data/none.json'));

  put('data/cells/3.bin', 'three');
  assert.deepEqual(look(), { miss: 'entries changed in data/cells/' });
  rmSync(abs('data/cells/3.bin'));

  rmSync(abs('out/made.json'));
  assert.deepEqual(look(), { miss: 'its output is missing or changed: out/made.json' });
  put('out/made.json', 'made');
  assert.ok('hit' in look());

  assert.equal(stale(manifest, new Tree(root), Date.now() + MAX_AGE_MS + 60_000), 'last passed more than 7 days ago');
  rmSync(abs('out'), { recursive: true, force: true });
});

test('a second green with other inputs is kept beside the first; a date-bound one lasts the day', () => {
  const store = new Results(join(root, 'artifacts/results'), 'base');
  const reading = classify(trace(t => { t.modules.add(abs('src/b.ts')); }), where);
  const first = manifestOf(reading, new Tree(root), 1)!;
  assert.equal(typeof first.day, 'string');
  store.store('tsx dated.ts', 'dated', first);
  put('src/b.ts', 'export const b = new Date(); // edited\n');
  store.store('tsx dated.ts', 'dated', manifestOf(reading, new Tree(root), 1)!);
  assert.ok('hit' in store.lookup('tsx dated.ts', new Tree(root)));
  git('checkout', '--', 'src/b.ts');
  settle('src/b.ts');
  assert.ok('hit' in store.lookup('tsx dated.ts', new Tree(root)), 'the earlier green still answers for the earlier tree');
  assert.match(stale(first, new Tree(root), Date.now() + 86_400_000) ?? '', /date-bound/);
});

test('no manifest when an input was modified while the unit ran', () => {
  const reading = classify(trace(t => { t.reads.set(abs('data/x.json'), 5); }), where);
  put('data/x.json', '{"x":1}\n', false);
  assert.equal(manifestOf(reading, new Tree(root), 30), undefined);
  settle('data/x.json');
  assert.notEqual(manifestOf(reading, new Tree(root), 30), undefined);
});

test('baseOf changes with a named environment variable, and only a named one', () => {
  const base = baseOf(root, {}, ['CI', 'HOUSE_SPECS']);
  assert.equal(baseOf(root, { UNNAMED: '1' }, ['CI', 'HOUSE_SPECS']), base);
  assert.notEqual(baseOf(root, { CI: 'true' }, ['CI', 'HOUSE_SPECS']), base);
  assert.notEqual(baseOf(root, { HOUSE_SPECS: '0' }, ['CI', 'HOUSE_SPECS']), base);
});

test('the proxy a container happens to have is no part of the key', () => {
  put('proxy.ts', 'export const at = [process.env.HTTPS_PROXY, process.env.http_proxy, process.env.PROXY_LOOK];\n');
  git('add', 'proxy.ts');
  const names = envNames(root);
  assert.ok(names.includes('PROXY_LOOK'));
  assert.ok(!names.includes('HTTPS_PROXY') && !names.includes('http_proxy'));
  assert.equal(baseOf(root, { HTTPS_PROXY: 'http://127.0.0.1:39031' }), baseOf(root, { HTTPS_PROXY: 'http://127.0.0.1:40512' }));
});
