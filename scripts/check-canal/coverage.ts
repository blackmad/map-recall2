/**
 * What the gate runs, as leaf commands: every `npm run` expanded through package.json, every `&&` split, every
 * `node --test` file list (globs expanded) split into one leaf per file, shard and job arguments dropped. Used to
 * prove that the parallel runner (2026-11-29) runs every leaf the old `core && rail && rest && joins` chain ran.
 *
 *   node --import tsx scripts/check-canal/coverage.ts [--ref=a6ae05baa5]   lists the leaves the runner lost (exit 1)
 */
import { execFileSync } from 'node:child_process';
import { globSync, readFileSync } from 'node:fs';
import { BUILDS, PARTS, steps } from './steps.ts';

/** The last commit whose check:canal was the `&&` chain of the four parts. */
export const CHAIN_REF = 'a6ae05baa5';

type Scripts = Record<string, string>;

const NPM_RUN = /^npm run (?:-s |--silent )?(\S+)(?: -- (.*))?$/;

/** Leaves of a shell command, `npm run` resolved through `scripts`, `runner` expanding the gate's own runner. */
export function leaves(command: string, scripts: Scripts, runner: (command: string) => string[] | undefined = () => undefined): string[] {
  const out: string[] = [];
  for (const part of command.split('&&').map(value => value.trim()).filter(Boolean)) {
    const npm = NPM_RUN.exec(part);
    if (npm) {
      const body = scripts[npm[1]];
      if (body === undefined) throw new Error(`npm run ${npm[1]}: no such script`);
      out.push(...leaves(npm[2] ? `${body} ${npm[2]}` : body, scripts, runner));
      continue;
    }
    const expanded = runner(part);
    if (expanded) { for (const inner of expanded) out.push(...leaves(inner, scripts, runner)); continue; }
    out.push(...normalise(part));
  }
  return out;
}

/** One leaf per test file; shard/job arguments dropped (a sharded step covers the same leaf). */
function normalise(command: string): string[] {
  const words = command.split(/\s+/).filter(word => !/^--(shard|jobs)=/.test(word));
  const at = words.indexOf('--test');
  if (at < 0) return [words.join(' ')];
  const head = words.slice(0, at + 1), files: string[] = [], flags: string[] = [];
  for (const word of words.slice(at + 1)) {
    if (word.startsWith('-')) flags.push(word);
    else if (word.includes('*')) files.push(...globSync(word).sort());
    else files.push(word);
  }
  return files.map(file => [...head, ...flags, file].join(' '));
}

/** Leaves of the runner's steps for every part (lint and the builds included). */
export function runnerLeaves(scripts: Scripts): Set<string> {
  const names = ['lint', ...BUILDS].map(name => `npm run ${name}`);
  for (const step of steps(PARTS, { jobs: 8 })) names.push(`npm run ${step.script}${step.args ? ` -- ${step.args.join(' ')}` : ''}`);
  return new Set(names.flatMap(name => leaves(name, scripts)));
}

const quoted = (source: string, array: string) => {
  const body = new RegExp(`const ${array} = \\[([\\s\\S]*?)\\];`).exec(source)?.[1];
  if (!body) throw new Error(`${array}: not found in the old runner`);
  return [...body.replace(/\/\/.*$/gm, '').matchAll(/'([^']+)'/g)].map(match => match[1]);
};

/** Leaves of `npm run check:canal` at `ref`: its chain from that commit; the scripts it names as they are now. */
export function chainLeaves(ref: string, scripts: Scripts): Set<string> {
  const show = (path: string) => execFileSync('git', ['show', `${ref}:${path}`], { encoding: 'utf8', maxBuffer: 64 << 20 });
  const old = (JSON.parse(show('package.json')) as { scripts: Scripts }).scripts;
  const runner = show('scripts/check-canal.ts');
  const core = ['lint', ...quoted(runner, 'BUILDS'), ...quoted(runner, 'CHECKS'), 'build-storybook'].map(name => `npm run ${name}`);
  // The gate's own scripts as they were; everything they call as it is now (the question is the gate's shape).
  const merged: Scripts = { ...scripts };
  for (const [name, body] of Object.entries(old)) if (name.startsWith('check:canal')) merged[name] = body;
  return new Set(leaves('npm run check:canal', merged, command => (command === 'tsx scripts/check-canal.ts' ? core : undefined)));
}

export function compare(ref = CHAIN_REF): { chain: Set<string>; runner: Set<string>; missing: string[]; added: string[] } {
  const scripts = (JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Scripts }).scripts;
  const chain = chainLeaves(ref, scripts), runner = runnerLeaves(scripts);
  return { chain, runner, missing: [...chain].filter(leaf => !runner.has(leaf)), added: [...runner].filter(leaf => !chain.has(leaf)) };
}

if (process.argv[1]?.endsWith('coverage.ts')) {
  const ref = process.argv.find(value => value.startsWith('--ref='))?.slice(6) ?? CHAIN_REF;
  const { chain, runner, missing, added } = compare(ref);
  console.log(`chain at ${ref}: ${chain.size} leaf commands; runner: ${runner.size}`);
  if (process.argv.includes('--print')) for (const leaf of [...chain].sort()) console.log(`  ${runner.has(leaf) ? 'kept   ' : 'MISSING'} ${leaf}`);
  for (const leaf of added) console.log(`  added   ${leaf}`);
  for (const leaf of missing) console.log(`  MISSING ${leaf}`);
  console.log(missing.length ? `${missing.length} leaves of the chain are not in the runner` : 'every leaf of the chain is in the runner');
  if (missing.length) process.exitCode = 1;
}
