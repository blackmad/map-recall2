// The gate runner (scripts/check-canal.ts) runs every leaf command the `core && rail && rest && joins` chain ran
// (2026-11-29), and its step list stays well formed.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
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
    const plays = leaves(`npm run ${step.script}`, scripts).some(leaf => /\bplaywright test\b|quick-counts/.test(leaf));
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
