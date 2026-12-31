// The gate runner (scripts/check-canal.ts) runs every leaf command the `core && rail && rest && joins` chain ran
// (2026-11-29), and its step list stays well formed.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { CHAIN_REF, chainLeaves, leaves, runnerLeaves } from './coverage.ts';
import { BROWSER, PARTS, steps } from './steps.ts';
import { pixelSpecs, readsPixels } from '../../tests/e2e/pixelSpecs.ts';

const scripts = (JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> }).scripts;
const haveRef = (() => { try { execFileSync('git', ['cat-file', '-e', `${CHAIN_REF}^{commit}`], { stdio: 'ignore' }); return true; } catch { return false; } })();

test('every leaf of the old chain is in the runner', { skip: !haveRef && `${CHAIN_REF} not in this clone` }, () => {
  const chain = chainLeaves(CHAIN_REF, scripts), runner = runnerLeaves(scripts);
  assert.ok(chain.size > 800, `${chain.size} leaves in the chain`);
  assert.deepEqual([...chain].filter(leaf => !runner.has(leaf)), []);
});

test('the proof is live: a step left out shows up missing', { skip: !haveRef && `${CHAIN_REF} not in this clone` }, () => {
  const chain = chainLeaves(CHAIN_REF, scripts);
  const without = new Set(steps(PARTS, { jobs: 8 }).filter(step => step.script !== 'check:ground-spots')
    .flatMap(step => leaves(`npm run ${step.script}${step.args ? ` -- ${step.args.join(' ')}` : ''}`, scripts)));
  assert.deepEqual([...chain].filter(leaf => leaf.includes('check-ground-spots') && !without.has(leaf)).length, 1);
});

test('steps name real scripts, once each, and every part has some', () => {
  const all = steps(PARTS, { jobs: 8 });
  for (const step of all) assert.ok(scripts[step.script] !== undefined, `${step.script}: no such script`);
  assert.equal(new Set(all.map(step => step.name)).size, all.length);
  for (const part of PARTS) assert.ok(steps([part], { jobs: 8 }).length > 0, part);
  assert.equal(steps(['rail'], { jobs: 8 }).filter(step => step.script === 'check:bridge-gaps').length, 6);
  assert.equal(steps(['joins'], { jobs: 1 })[0].args, undefined, 'one slot: rail-joins unsharded');
});

test('every Playwright leaf is a browser step (one at a time, private port)', () => {
  for (const step of steps(PARTS, { jobs: 8 })) {
    const plays = leaves(`npm run ${step.script}`, scripts).some(leaf => /\bplaywright test\b|quick-counts|pop-in/.test(leaf));
    assert.equal(plays, BROWSER.has(step.script), step.name);
  }
});

test('a spec that reads pixels never runs with drawing off, and the core rides do', () => {
  const pixels = pixelSpecs('tests/e2e');
  for (const name of ['shadow-fill.spec.ts', 'baked-fabric.spec.ts', 'frame-counts.spec.ts']) assert.ok(pixels.includes(name), name);
  assert.ok(!pixels.includes('canal-recall.spec.ts'), 'the gate runs it with NO_DRAW=1, which would skip it');
  assert.ok(readsPixels("await expect(page).toHaveScreenshot('a.png')"));
  assert.ok(readsPixels('const png = await page.screenshot()'));
  assert.ok(!readsPixels("await page.screenshot({ path: 'artifacts/a.png' })"), 'a saved picture is for a person');
});

test('build-all.mjs names real package.json scripts, once each', async () => {
  const { PRE_VITE_SCRIPTS } = await import('../build-all.mjs');
  assert.equal(PRE_VITE_SCRIPTS.length, 55);
  assert.equal(new Set(PRE_VITE_SCRIPTS).size, PRE_VITE_SCRIPTS.length);
  for (const name of PRE_VITE_SCRIPTS) assert.ok(scripts[name] !== undefined, `${name}: no such script`);
});

test('pre-push hook skips test:e2e:smoke only when gate:land passed for clean HEAD pushed to main', () => {
  const dir = mkdtempSync(join(tmpdir(), 'git-hooks-test-'));
  const repo = join(dir, 'repo');
  mkdirSync(repo);
  try {
    execFileSync('git', ['init', '-q'], { cwd: repo });
    writeFileSync(join(repo, 'a.txt'), '1\n');
    execFileSync('git', ['add', 'a.txt'], { cwd: repo });
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-qm', 'init'], { cwd: repo });
    const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repo, encoding: 'utf8' }).trim();
    execFileSync(process.execPath, [resolve('scripts/install-git-hooks.mjs')], { cwd: repo, stdio: 'ignore' });

    const bin = join(dir, 'bin');
    mkdirSync(bin);
    const log = join(dir, 'npm.log');
    const fakeNpm = join(bin, 'npm');
    writeFileSync(fakeNpm, `#!/bin/sh\necho "$*" >> "${log}"\nif [ "${'$'}FAKE_LAND_FAIL" = 1 ] && echo "$*" | grep -q "gate:land"; then exit 1; fi\nexit 0\n`, { mode: 0o755 });
    chmodSync(fakeNpm, 0o755);

    const runHook = (stdin: string, extraEnv: Record<string, string> = {}) => {
      writeFileSync(log, '');
      const res = spawnSync(join(repo, '.git/hooks/pre-push'), [], {
        cwd: repo,
        input: stdin,
        encoding: 'utf8',
        env: { ...process.env, PATH: `${bin}:/usr/bin:/bin`, ...extraEnv },
      });
      return { status: res.status, calls: readFileSync(log, 'utf8').trim().split('\n').filter(Boolean) };
    };

    // Clean HEAD pushed to refs/heads/main: gate:land + lint run, redundant smoke skipped.
    const cleanMain = runHook(`refs/heads/main ${head} refs/heads/main 0000000\n`);
    assert.equal(cleanMain.status, 0);
    assert.deepEqual(cleanMain.calls, [`run --silent gate:land -- --commit=${head}`, 'run lint']);

    // Feature branch push: lint + smoke run.
    const feature = runHook(`refs/heads/lane/x ${head} refs/heads/lane/x 0000000\n`);
    assert.equal(feature.status, 0);
    assert.deepEqual(feature.calls, ['run lint', 'run test:e2e:smoke']);

    // Dirty worktree pushed to main: gate:land + lint + smoke all run.
    writeFileSync(join(repo, 'dirty.txt'), 'untracked\n');
    const dirtyMain = runHook(`refs/heads/main ${head} refs/heads/main 0000000\n`);
    assert.equal(dirtyMain.status, 0);
    assert.deepEqual(dirtyMain.calls, [`run --silent gate:land -- --commit=${head}`, 'run lint', 'run test:e2e:smoke']);
    rmSync(join(repo, 'dirty.txt'));

    // gate:land failure blocks main push immediately.
    const blocked = runHook(`refs/heads/main ${head} refs/heads/main 0000000\n`, { FAKE_LAND_FAIL: '1' });
    assert.equal(blocked.status, 1);
    assert.deepEqual(blocked.calls, [`run --silent gate:land -- --commit=${head}`]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
