// The gate's units (scripts/check-canal/units.ts): one process tree per slot, `&&` order kept, nothing lost.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { leaves } from './coverage.ts';
import { PARTS, steps, type Step } from './steps.ts';
import { decide, stagesOf, unitsOf, type Board, type Unit } from './units.ts';

const real = (JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> }).scripts;
const step = (name: string, extra: Partial<Step> = {}): Step => ({ name, script: name, part: 'core', ...extra });

test('a node --test over several files is one command per file, side by side', () => {
  assert.deepEqual(stagesOf('node --import tsx --test a.test.ts b.test.ts', {}), [['node --import tsx --test a.test.ts', 'node --import tsx --test b.test.ts']]);
  assert.deepEqual(stagesOf('node --import tsx --test a.test.ts', {}), [['node --import tsx --test a.test.ts']]);
});

test('a glob after --test is expanded; one that matches nothing stays, so the command still fails', () => {
  const [stage] = stagesOf('node --import tsx --test scripts/check-canal/*.test.ts', {})!;
  assert.ok(stage.includes('node --import tsx --test scripts/check-canal/units.test.ts') && stage.length >= 2, stage.join(', '));
  assert.deepEqual(stagesOf('node --import tsx --test scripts/no-such-dir/*.test.ts', {}), [['node --import tsx --test scripts/no-such-dir/*.test.ts']]);
});

test('npm run is resolved, && keeps its order, and arguments land on the last part', () => {
  const scripts = { a: 'tsx one.ts', b: 'npm run a && node two.js', c: 'npm run -s b && node --import tsx --test x.test.ts y.test.ts' };
  assert.deepEqual(stagesOf('npm run c', scripts), [['tsx one.ts'], ['node two.js'], ['node --import tsx --test x.test.ts', 'node --import tsx --test y.test.ts']]);
  assert.deepEqual(stagesOf('npm run b -- --check', scripts), [['tsx one.ts'], ['node two.js --check']]);
});

test('anything the expansion cannot vouch for keeps its step whole', () => {
  for (const command of [
    'esbuild a.ts --bundle | node', 'playwright test x.spec.ts -g "a|b"', 'esbuild a.ts --bundle', 'storybook build', 'FOO=1 node a.js',
    'node a.js; node b.js', 'node a.js || true', 'node $(which x)', 'node scripts/*.ts', 'npm run missing', 'node a.js > out.txt',
  ]) assert.equal(stagesOf(command, {}), undefined, command);
  assert.equal(stagesOf('npm run loop', { loop: 'npm run loop' }), undefined);
});

test('units: names, order within a chain, a shared command once, flags carried, browser steps whole', () => {
  const scripts = {
    'test:a': 'node --import tsx --test x.test.ts y.test.ts',
    'test:b': 'node --import tsx --test y.test.ts z.test.ts && tsx after.ts',
    'check:c': 'tsx c.ts',
    'test:e2e': 'playwright test e.spec.ts',
    'check:wide': 'tsx wide.ts',
  };
  const { units, owned } = unitsOf([step('test:a'), step('test:b', { early: true }), step('check:c'), step('test:e2e', { browser: true }), step('check:wide', { args: ['--jobs=4'], slots: 4, name: 'check:wide [4 shards]' })], scripts);
  assert.deepEqual(units.map(unit => unit.name), ['test:a › x.test.ts', 'test:a › y.test.ts', 'test:b › z.test.ts', 'test:b › tsx after.ts', 'check:c', 'test:e2e', 'check:wide [4 shards]']);
  const by = new Map(units.map(unit => [unit.name, unit] as const));
  assert.deepEqual(by.get('test:b › tsx after.ts')!.after, ['test:a › y.test.ts', 'test:b › z.test.ts'], 'waits for the whole stage before it, the shared file included');
  assert.deepEqual(owned.get('test:b'), ['test:b › z.test.ts', 'test:b › tsx after.ts']);
  assert.equal(by.get('test:b › z.test.ts')!.early, true);
  assert.equal(by.get('check:c')!.command, 'tsx c.ts');
  assert.deepEqual([by.get('test:e2e')!.command, by.get('test:e2e')!.browser], ['npm run --silent test:e2e', true]);
  assert.deepEqual([by.get('check:wide [4 shards]')!.command, by.get('check:wide [4 shards]')!.slots], ['tsx wide.ts --jobs=4', 4]);
});

test('the real gate: the units run exactly the leaf commands of the steps', () => {
  const all = steps(PARTS, { jobs: 8 });
  const wanted = new Set(all.flatMap(one => leaves(`npm run ${one.script}${one.args ? ` -- ${one.args.join(' ')}` : ''}`, real)));
  const { units } = unitsOf(all, real);
  const run = new Set(units.flatMap(unit => leaves(unit.command, real)));
  assert.deepEqual([...wanted].filter(leaf => !run.has(leaf)), [], 'leaves no unit runs');
  assert.deepEqual([...run].filter(leaf => !wanted.has(leaf)), [], 'leaves no step asked for');
  assert.ok(units.length > 800, `${units.length} units`);
  // No unit hides a node --test over several files: that is what over-filled the slots.
  assert.deepEqual(units.filter(unit => leaves(unit.command, real).filter(leaf => leaf.includes(' --test ')).length > 1).map(unit => unit.name), []);
});

test('decide: builds, chains, slots, the browser and wide units', () => {
  const unit = (extra: Partial<Unit> = {}): Unit => ({ name: 'u', step: 's', part: 'core', command: 'tsx u.ts', after: [], ...extra });
  const board = (extra: Partial<Board> = {}): Board => ({ free: 4, jobs: 8, builds: 'ok', browserBusy: false, outcome: new Map(), chosen: new Set(['a', 'b', 'u']), ...extra });
  assert.equal(decide(unit(), board()), 'start');
  assert.equal(decide(unit(), board({ builds: 'running' })), 'wait');
  assert.equal(decide(unit({ early: true }), board({ builds: 'running' })), 'start');
  assert.equal(decide(unit(), board({ builds: 'failed' })), 'skip-build');
  assert.equal(decide(unit({ early: true }), board({ builds: 'failed' })), 'start');
  assert.equal(decide(unit({ after: ['a', 'b'] }), board({ outcome: new Map([['a', true]]) })), 'wait');
  assert.equal(decide(unit({ after: ['a', 'b'] }), board({ outcome: new Map([['a', true], ['b', true]]) })), 'start');
  assert.equal(decide(unit({ after: ['a', 'b'] }), board({ outcome: new Map([['a', true], ['b', false]]) })), 'skip-chain');
  assert.equal(decide(unit({ after: ['a'] }), board({ free: 0, outcome: new Map([['a', false]]) })), 'skip-chain', 'a skip needs no slot');
  assert.equal(decide(unit({ after: ['left-out'] }), board()), 'start', '--only left the earlier part out');
  assert.equal(decide(unit(), board({ free: 0 })), 'stop');
  assert.equal(decide(unit({ browser: true }), board({ browserBusy: true })), 'wait');
  assert.equal(decide(unit({ browser: true, ownPort: true }), board({ browserBusy: true, jobs: 8 })), 'start', 'own-port perf:quick overlaps PW_PORT specs locally when jobs >= 4');
  assert.equal(decide(unit({ browser: true, ownPort: true }), board({ browserBusy: true, jobs: 3 })), 'wait', 'serialized on < 4 slots');
  assert.equal(decide(unit({ browser: true, ownPort: true }), board({ browserBusy: true, jobs: 8, ci: true })), 'wait', 'serialized on CI');
  assert.equal(decide(unit(), board({ memory: 2000, needs: 4000 })), 'wait', 'too big beside what runs');
  assert.equal(decide(unit({ slots: 4 }), board({ free: 3 })), 'stop', 'a wide unit keeps the slots that free up');
  assert.equal(decide(unit({ slots: 4 }), board({ free: 2, jobs: 2 })), 'start', 'never wider than the runner');
});

test('Playwright does not fetch the base commit: its --depth=1 made the whole CI clone shallow and failed check:landmark-inventory on every pull request (2026-12-22)', async () => {
  const config = (await import('../../playwright.config.ts')).default;
  assert.equal(config.captureGitInfo?.diff, false);
});
