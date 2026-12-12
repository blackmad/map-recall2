/**
 * Test files the gate never runs.
 *
 * A `*.test.ts` that no gate step runs breaks without anyone hearing of it: on 2026-12-12, 259 of the checkout's
 * 1,103 test files were run by no step of check:canal (148 of them named by no npm script at all), and lanes kept
 * finding such tests already red on their base. This lists them and holds the line: a test file is either run by
 * a gate step or named in `unrun-tests.txt`, and that list only shrinks.
 *
 *   npm run check:unrun-tests              the verdict (exit 1 on a new unrun test, or on a stale line of the list)
 *   npm run check:unrun-tests -- --list    every unrun test, with the npm script that names it, if one does
 *   npm run check:unrun-tests -- --prune   drop the list's stale lines (tests now run, or gone); never adds one
 *
 * `scripts/check-canal/unrunTests.test.ts` runs the verdict inside the gate (test:check-canal).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, globSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runnerLeaves } from './coverage.ts';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
/** One path a line; `#` starts a comment. A test that must stay out of the gate goes here with its reason. */
export const LIST = 'scripts/check-canal/unrun-tests.txt';
const TEST_FILE = /\.test\.[cm]?[jt]sx?$/;
const PATTERNS = ['*.test.ts', '*.test.tsx', '*.test.mts', '*.test.cts', '*.test.js', '*.test.jsx', '*.test.mjs', '*.test.cjs'];

type Scripts = Record<string, string>;

/** The test files a set of commands names: a word that is one, or a glob that matches some. */
export function testFilesIn(commands: Iterable<string>, root = ROOT): Set<string> {
  const out = new Set<string>();
  for (const command of commands) for (const raw of command.split(/\s+/)) {
    const word = raw.replace(/^["']|["']$/g, '').replace(/^\.\//, '');
    if (!TEST_FILE.test(word)) continue;
    if (word.includes('*')) for (const file of globSync(word, { cwd: root })) out.add(file);
    else out.add(word);
  }
  return out;
}

/** Test files a gate step runs. */
export const testsRun = (scripts: Scripts, root = ROOT): Set<string> => testFilesIn(runnerLeaves(scripts), root);

/** Every test file of the checkout that git tracks or would add (untracked and not ignored), sorted. */
export function testsPresent(root = ROOT): string[] {
  const out = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '--', ...PATTERNS], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
  return [...new Set(out.split('\n').filter(Boolean))].filter(file => existsSync(join(root, file))).sort();
}

/** The paths of the list's text. */
export const listed = (text: string): string[] => text.split('\n').map(line => line.replace(/#.*$/, '').trim()).filter(Boolean);

export interface Verdict {
  /** Present and run by no gate step. */
  unrun: string[];
  /** Unrun and not on the list: the failure a new test file causes. */
  fresh: string[];
  /** On the list but run by the gate now, or no longer in the checkout: the list must lose the line. */
  stale: string[];
}

export function judge(present: readonly string[], run: ReadonlySet<string>, list: readonly string[]): Verdict {
  const unrun = present.filter(file => !run.has(file)), unrunSet = new Set(unrun), listSet = new Set(list);
  return { unrun, fresh: unrun.filter(file => !listSet.has(file)), stale: [...listSet].filter(file => !unrunSet.has(file)).sort() };
}

/** The verdict on this checkout. */
export function verdict(root = ROOT): Verdict {
  const scripts = (JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { scripts: Scripts }).scripts;
  return judge(testsPresent(root), testsRun(scripts, root), listed(readFileSync(join(root, LIST), 'utf8')));
}

/** What to tell whoever caused it; empty when the checkout is clean. */
export function complaint({ fresh, stale }: Verdict): string {
  const lines: string[] = [];
  if (fresh.length) {
    lines.push(`${fresh.length} test file${fresh.length === 1 ? ' is' : 's are'} run by no step of check:canal:`, ...fresh.map(file => `  ${file}`),
      'Add each to the npm script that runs its neighbours (`npm run check:canal -- --list` shows the steps). If one must',
      `stay out of the gate, add it to ${LIST} with a comment saying why.`);
  }
  if (stale.length) {
    lines.push(`${stale.length} line${stale.length === 1 ? '' : 's'} of ${LIST} name${stale.length === 1 ? 's' : ''} a test the gate now runs, or one that is gone:`, ...stale.map(file => `  ${file}`),
      'Remove them: `npm run check:unrun-tests -- --prune`.');
  }
  return lines.join('\n');
}

/** The list's text without the lines that name `stale` paths; comments and order kept. */
export function pruned(text: string, stale: readonly string[]): string {
  const gone = new Set(stale);
  return text.split('\n').filter(line => !gone.has(line.replace(/#.*$/, '').trim())).join('\n');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const result = verdict();
  if (process.argv.includes('--prune')) {
    const file = join(ROOT, LIST);
    writeFileSync(file, pruned(readFileSync(file, 'utf8'), result.stale));
    process.stdout.write(`unrun tests: ${result.stale.length} stale line${result.stale.length === 1 ? '' : 's'} removed from ${LIST}\n`);
    result.stale = [];
  }
  if (process.argv.includes('--list')) {
    const scripts = (JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as { scripts: Scripts }).scripts;
    const namedBy = new Map<string, string>();
    for (const [name, body] of Object.entries(scripts)) for (const file of testFilesIn([body])) if (!namedBy.has(file)) namedBy.set(file, name);
    for (const file of result.unrun) process.stdout.write(`${(namedBy.get(file) ?? '(no npm script)').padEnd(34)} ${file}\n`);
  }
  const said = complaint(result);
  if (said) process.stderr.write(`${said}\n`);
  process.stdout.write(`unrun tests: ${result.unrun.length} test files are run by no gate step; ${result.fresh.length} of them new, ${result.stale.length} stale line${result.stale.length === 1 ? '' : 's'} in the list\n`);
  process.exitCode = said ? 1 : 0;
}
