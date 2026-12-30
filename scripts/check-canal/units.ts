/**
 * The gate's steps as units: one process tree each, so a runner slot is one busy process.
 *
 * Why (2026-12-11): the runner gave every step one slot, but 38 steps are `node --test` over many files (113, 90,
 * 78, 69…), and Node runs `cores − 1` test files at once per step. Eleven slots were up to 140 processes; with two
 * gates and thirty type-checks beside them the load average passed 70 and the machine swapped.
 *
 * A step's npm script is expanded the way scripts/check-canal/coverage.ts expands it for the coverage proof:
 * `npm run` resolved through package.json, `&&` split, and a `node --test` over several files split into one command
 * per file. The parts of an `&&` chain keep their order (a part starts when the one before it passed); the files of
 * one `node --test` part run side by side. A command the expansion cannot vouch for (a pipe, quotes, a head other
 * than `node` or `tsx`) keeps its step whole, run through `npm run` as before. A command two steps share runs once.
 */
import { globSync } from 'node:fs';
import type { Part, Step } from './steps.ts';

export type Scripts = Record<string, string>;

export interface Unit {
  /** Unique. A step's only unit has the step's name; otherwise `step › file` or `step › command`. */
  name: string;
  /** The step (steps.ts) that first asked for it. */
  step: string;
  part: Part;
  /** A shell command, run from the repository root with node_modules/.bin on PATH, as `npm run` runs it. */
  command: string;
  /** A Playwright spec: one at a time, private port, through the browser queue. */
  browser?: boolean;
  /** A browser step that binds its own port 0 static server (perf:quick): needs no exclusive PW_PORT lock locally. */
  ownPort?: boolean;
  /** May start while lint and the builds run. */
  early?: boolean;
  /** Runner slots it takes (a step that runs its own shard processes). */
  slots?: number;
  /** Units that must pass first: the earlier parts of its step's `&&` chain. */
  after: string[];
}

const NPM_RUN = /^npm run (?:-s |--silent )?(\S+)(?: -- (.*))?$/;
/** Shell syntax beyond words and `&&`, or an environment prefix: the expansion does not read these. */
const SHELL = /[;|`$<>()'"\\*?[\]{}~#!]|^\w+=/;
const HEADS = new Set(['node', 'tsx']);

/** One command per test file of a `node … --test a b c*`; the command itself when it is not one, or has one file. */
function perTestFile(command: string): string[] {
  const words = command.split(/\s+/);
  const at = words.indexOf('--test');
  if (at < 0) return [command];
  const head = words.slice(0, at + 1), flags: string[] = [], files: string[] = [];
  for (const word of words.slice(at + 1)) {
    if (word.startsWith('-')) flags.push(word);
    // A glob that matches nothing stays as written, so the command fails as it would under the shell.
    else if (word.includes('*')) { const found = globSync(word).sort(); files.push(...(found.length ? found : [word])); }
    else files.push(word);
  }
  return files.length > 1 ? files.map(file => [...head, ...flags, file].join(' ')) : [command];
}

/**
 * The stages of a command: each stage is a list of commands that may run side by side; a stage starts when the one
 * before it passed. `undefined` when some part is not plain enough to run outside `npm run`.
 */
export function stagesOf(command: string, scripts: Scripts, depth = 0): string[][] | undefined {
  if (depth > 12) return undefined;
  const out: string[][] = [];
  for (const part of command.split('&&').map(value => value.trim()).filter(Boolean)) {
    const npm = NPM_RUN.exec(part);
    if (npm) {
      const body = scripts[npm[1]];
      if (body === undefined) return undefined;
      const inner = stagesOf(npm[2] ? `${body} ${npm[2]}` : body, scripts, depth + 1);
      if (!inner) return undefined;
      out.push(...inner);
      continue;
    }
    // Globs are fine after --test (expanded here); anywhere else the shell would expand them, so stay whole.
    const words = part.split(/\s+/), at = words.indexOf('--test');
    const plain = (at < 0 ? words : [...words.slice(0, at + 1), ...words.slice(at + 1).map(word => word.replaceAll('*', ''))]).join(' ');
    if (SHELL.test(plain) || !HEADS.has(words[0])) return undefined;
    out.push(perTestFile(part));
  }
  return out.length ? out : undefined;
}

/** Every unit of the given steps, in step order; `owned` lists each step's own units (a shared one belongs to the first). */
export function unitsOf(steps: readonly Step[], scripts: Scripts): { units: Unit[]; owned: Map<string, string[]> } {
  const units: Unit[] = [], byCommand = new Map<string, Unit>(), owned = new Map<string, string[]>();
  for (const step of steps) {
    const mine: string[] = [];
    owned.set(step.name, mine);
    const whole = `npm run --silent ${step.script}${step.args ? ` -- ${step.args.join(' ')}` : ''}`;
    const body = scripts[step.script];
    // A browser step stays whole: the queue wraps one command, and its spec list is one Playwright run.
    const stages = step.browser || body === undefined ? undefined : stagesOf(`${body}${step.args ? ` ${step.args.join(' ')}` : ''}`, scripts);
    const flags = { ...(step.browser ? { browser: true } : {}), ...(step.ownPort ? { ownPort: true } : {}), ...(step.early ? { early: true } : {}), ...(step.slots ? { slots: step.slots } : {}) };
    const single = !stages || (stages.length === 1 && stages[0].length === 1);
    let before: string[] = [];
    for (const stage of stages ?? [[whole]]) {
      const names: string[] = [];
      for (const command of stage) {
        let unit = byCommand.get(command);
        if (!unit) {
          const label = single ? step.name : `${step.name} › ${command.split(/\s+/).at(-1)?.includes('.test.') ? command.split(/\s+/).at(-1) : command}`;
          unit = { name: label, step: step.name, part: step.part, command, ...flags, after: before };
          byCommand.set(command, unit);
          units.push(unit);
          mine.push(unit.name);
        }
        names.push(unit.name);
      }
      before = names;
    }
  }
  const names = new Set<string>();
  for (const unit of units) { if (names.has(unit.name)) throw new Error(`gate units: two units named ${unit.name}`); names.add(unit.name); }
  return { units, owned };
}

/** What the runner knows when it looks at the next unit in its queue. */
export interface Board {
  /** Free slots, and the runner's total (a unit is never wider than the total). */
  free: number;
  jobs: number;
  /** Lint and the builds: units that are not `early` wait for 'ok' and are skipped on 'failed'. */
  builds: 'running' | 'ok' | 'failed';
  browserBusy: boolean;
  /** Finished units: true passed, false failed or skipped. */
  outcome: ReadonlyMap<string, boolean>;
  /** The units of this run (`--only` may leave out a unit another waits on: that wait is dropped). */
  chosen: ReadonlySet<string>;
  /** Memory left for another unit, and what this one is expected to take, MB. */
  memory?: number;
  needs?: number;
  /** Running on CI: keep even own-port browser steps serialized so 4-core runners are not over-contended. */
  ci?: boolean;
}

/** Whether a browser unit must take the exclusive PW_PORT browser lock. */
export function sharesBrowserPort(unit: Pick<Unit, 'browser' | 'ownPort'>, jobs: number, ci = false): boolean {
  return Boolean(unit.browser && !(unit.ownPort && jobs >= 4 && !ci));
}

/**
 * The runner's verdict on one queued unit:
 *   skip-build / skip-chain  it can never run (report it skipped, look again from the top);
 *   stop                     nothing more can start now (no slot free, or this wide unit keeps what frees up);
 *   wait                     not yet (builds running, browser busy, an earlier part unfinished): try the next unit;
 *   start                    run it.
 */
export function decide(unit: Unit, board: Board): 'skip-build' | 'skip-chain' | 'stop' | 'wait' | 'start' {
  const waits = unit.after.filter(name => board.chosen.has(name));
  if (board.builds === 'failed' && !unit.early) return 'skip-build';
  if (waits.some(name => board.outcome.get(name) === false)) return 'skip-chain';
  if (board.free <= 0) return 'stop';
  if ((!unit.early && board.builds !== 'ok') || (sharesBrowserPort(unit, board.jobs, board.ci) && board.browserBusy) || waits.some(name => !board.outcome.has(name))) return 'wait';
  // Too big beside what runs now: smaller ones may go first, and it starts at the latest when it is alone.
  if ((board.needs ?? 0) > (board.memory ?? Infinity)) return 'wait';
  // A wide unit next in line keeps the slots that free up: narrower ones behind it would starve it (first timed
  // run, 2026-11-29: check:rail-joins waited 7 min while one-slot steps took every freed slot).
  if (Math.min(unit.slots ?? 1, board.jobs) > board.free) return 'stop';
  return 'start';
}
