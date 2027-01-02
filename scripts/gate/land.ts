/**
 * May this land on main? (`npm run gate:land`; the rule is `judge` in scripts/gate/record.ts)
 *
 *   npm run gate:land                      the commit checked out here
 *   npm run gate:land -- --pr=618          the head of a pull request
 *   npm run gate:land -- --pr=618 --merge  merge it if it may land, and check that main got the tree that was judged
 *   npm run gate:land -- --commit=<sha>    any commit; the pre-push hook asks this for a push to main
 *
 * The head must contain main as it is now. Then the merge changes no file and the record of the head is the record of
 * what main becomes; without that, two branches that each pass can break main together.
 */
import { execFileSync } from 'node:child_process';
import { PARTS } from '../check-canal/steps.ts';
import { failedBuild, type BuildRun } from './houseFiles.ts';
import { judge, newest, readRecords, recordsDir, type Failure } from './record.ts';

const argument = (name: string) => process.argv.find(value => value.startsWith(`--${name}=`))?.slice(name.length + 3);
const run = (file: string, ...words: string[]) => execFileSync(file, words, { encoding: 'utf8', maxBuffer: 1 << 28 }).trim();
const git = (...words: string[]) => run('git', ...words);
const say = (text: string) => process.stdout.write(`${text}\n`);
const no = (text: string): never => { say(`NO: ${text}`); process.exit(1); };

const pr = argument('pr');
if (process.argv.includes('--merge') && !pr) throw new Error('--merge needs --pr=<number>');
git('fetch', '--quiet', 'origin', 'main');
const main = git('rev-parse', 'FETCH_HEAD');
let commit: string;
const slug = git('remote', 'get-url', 'origin').replace(/\.git$/, '').split(/[/:]/).slice(-2).join('/');
if (pr) {
  const found = JSON.parse(run('gh', 'api', `repos/${slug}/pulls/${pr}`)) as { state: string; draft: boolean; head: { sha: string }; base: { ref: string } };
  if (found.state !== 'open' || found.draft || found.base.ref !== 'main') no(`PR ${pr} is ${found.draft ? 'a draft' : found.state}, into ${found.base.ref}`);
  commit = found.head.sha;
  git('fetch', '--quiet', 'origin', commit);
} else commit = git('rev-parse', `${argument('commit') ?? 'HEAD'}^{commit}`);

try { git('merge-base', '--is-ancestor', main, commit); } catch { no(`${commit.slice(0, 9)} does not contain main (${main.slice(0, 9)}). Merge main into it and run the gate on the result.`); }
const treeOf = (id: string) => git('rev-parse', `${id}^{tree}`);
const tree = treeOf(commit), dir = recordsDir();
const mine = readRecords(dir, tree), mains = readRecords(dir, treeOf(main));
const verdict = judge(PARTS, mine, mains);
const show = (failure: Failure) => `  ${failure.unit}${failure.skipped ? ' (not run)' : ''}${failure.lines.slice(0, 5).map(line => `\n      ${line}`).join('')}`;

for (const [what, workflow] of [['ready-made houses', 'finished-houses'], ['ready-made ground', 'finished-ground']]) {
  try {
    const text = failedBuild(what, (JSON.parse(run('gh', 'api', `repos/${slug}/actions/workflows/${workflow}.yml/runs?branch=main&per_page=10`)) as { workflow_runs: BuildRun[] }).workflow_runs);
    if (text) say(text);
  } catch { say(`(could not ask GitHub about the last build of the ${what})`); }
}
for (const [part, record] of newest(mine)) say(`${part.padEnd(7)}${record.failures.length ? `${record.failures.length} failed` : 'passed'}, ${record.units} units, ${record.at}`);
if (verdict.inherited.length) say(`main fails these too:\n${verdict.inherited.map(show).join('\n')}`);
if (!mains.length) say('main itself has no record, so no failure is allowed');
if (verdict.missing.length) say(`not run on this tree: ${verdict.missing.join(', ')} (npm run gate -- --part=${verdict.missing.join(',')})`);
if (verdict.fresh.length) say(`main does not fail these:\n${verdict.fresh.map(show).join('\n')}`);
if (!verdict.ok) no(`${commit.slice(0, 9)} may not land`);
say(`YES: ${commit.slice(0, 9)} may land on ${main.slice(0, 9)}${verdict.inherited.length ? '' : ', all green'}`);

if (process.argv.includes('--merge')) {
  run('gh', 'api', '-X', 'PUT', `repos/${slug}/pulls/${pr}/merge`, '-f', 'merge_method=merge', '-f', `sha=${commit}`);
  git('fetch', '--quiet', 'origin', 'main');
  const now = git('rev-parse', 'FETCH_HEAD');
  if (treeOf(now) !== tree) no(`merged as ${now.slice(0, 9)}, but main is not the tree that was judged (something else landed in between): run the gate on main now`);
  say(`merged as ${now.slice(0, 9)}; the record is main's record now`);
}
