/**
 * One line per failed test or check in last night's GitHub job logs, against the night before.
 *
 * Each argument is a folder of raw job logs of one nightly run (`.cache/nightly-sample/<run id>/<job>.txt`, a file
 * per job or one for the whole run, each line `job<TAB>step<TAB>timestamp message`). For every unit a job reports as failed it prints one line:
 *
 *   name  [job]  first real error line, cut at 160 characters  new | still failing | mended
 *
 * Every mark form scripts/check-canal.ts prints is read (`line`/`finish`, around lines 213 and 235): `✗ name 88.2s`,
 * the grouped `✗ step (4 units, 1 failed) 12.0s`, names with arguments (`✗ build:explorer-looks -- --check 3.0s`),
 * plus `not ok` of node:test. A skipped unit (`- name skipped`, `- step (N units, K skipped)`) is not a failure and
 * is not printed. A pass of the same name in the same form cancels an earlier failure: a retried unit whose last
 * mark is a pass is left out. The same failure in two jobs is one line (the jobs are listed together). `mended`
 * names what failed the night before and did not fail tonight.
 *
 * A failed test file inside a grouped unit is one line, not three: the innermost unit check:canal reports as failed
 * (the file, `✗ step › file 0.9s`) carries the line, and the group (`✗ step (4 units, 1 failed)`) counts only when
 * none of its parts (`step › …`) is reported as failed. Lines inside a `──── name ────` section are the unit's own
 * output, not units of their own, so a `not ok` there is no mark.
 *
 * The first real error line is the first line of the unit's own report section (`──── name ────`, printed at the end
 * of a check:canal log; for a grouped unit the section may be named after one of its parts), or, when the log has no
 * such section, the first substantive line after the failure mark. Within that stretch an Error or AssertionError
 * line is preferred over a `not ok` line, which is preferred over summaries, counts and STALE notes; see
 * `firstError`. Log noise is left out: colour codes,
 * the per-line job/step/timestamp prefix, `##[group]`/`##[warning]`/`##[error]` annotations, blank lines and banners.
 *
 *   node --import tsx scripts/gate/nightlyFailures.ts .cache/nightly-sample/51745596813 .cache/nightly-sample/51530939823
 *
 * `scripts/gate/nightlyFailures.test.ts` runs the parsers on short snippets of the real logs.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The error line is cut at this many characters. */
export const ERROR_CUT = 160;

/** One failed unit of one job. */
export interface Failure {
  name: string;
  /** The jobs that reported it, sorted; one failure in two jobs is one entry. */
  jobs: string[];
  /** The first real error line of its report, noise stripped. */
  error: string;
}

export type Status = 'new' | 'still failing' | 'mended';

/** One printed line: a failure of tonight or of the night before, with its status. */
export interface Reported extends Failure {
  status: Status;
}

/** One raw log line, with the noise prefix gone. */
export interface Line {
  job: string;
  message: string;
}

/** One unit's mark as check:canal prints it: failed or passed, and the name in the form it was printed. A skipped mark is a pass for this report: it is not a failure. */
interface Mark {
  name: string;
  /** `plain` (`✗ name 88.2s`), `grouped` (`✗ step (4 units) 1.6s`) or `tap` (`not ok 3 name`); a pass must be of the same form to cancel a failure. */
  form: 'plain' | 'grouped' | 'tap';
  failed: boolean;
}

const ANSI = /\x1b\[[0-9;]*[A-Za-z]/g;
const STAMP = /^\d{4}-\d{2}-\d{2}T[0-9:.]+Z\s+/;
const BANNER = /^─+\s*(.+?)\s*─+$/;
const PROGRESS = /^\s*(?:[✓✗✖✔…]|\.\.\.|not ok\b|ok\b)/;
// The mark forms of scripts/check-canal.ts, matched against the text after `✓`/`✗`/`-`.
const MARK = /^\s*([✗✖✓✔-])\s+(.+?)\s*$/;
const GROUPED = /^(.+?) \((\d+ units(?:, [^)]*)?)\) [\d.]+m?s$/;
const SKIPPED = /^(.+?) skipped$/;
const CACHED = /^(.+?) unchanged since it passed \([\d.]+s then\)$/;
const DURATION = /^(.+?) [\d.]+m?s$/;
const TAP = /^(not ok|ok)\s+\d+\s+-?\s*(.+?)\s*$/;

/**
 * A line that says something failed, preferred over summaries, counts and STALE notes as the error line: a
 * FAIL / not ok / ✗ / ✖ line (the vocabulary of scripts/gate/record.ts's `failingLines`).
 */
const FAILED_LINE = /^(?:✗|✖|FAIL\b|not ok\b)/;
/** An Error line (`Error: …`, `TypeError: …`, `AssertionError: …`), preferred over a bare `not ok` line. */
const ERROR_LINE = /\b\w*Error\s*:/;
/** A finding named in capitals (`BLANK WALL artis-library: …`), but not a STALE note: a baseline going down is not a failure. */
const FINDING = /^[A-Z]{2,}(?: [A-Z]{2,})*\s+\S/;
const NOTE = /^STALE\b/;

/** A raw log line without BOM, colour codes, and the `job<TAB>step<TAB>timestamp ` prefix. */
export function cleanLine(raw: string): Line {
  const text = raw.replace(/\uFEFF/g, '').replace(ANSI, '').replace(/\r$/, '');
  const first = text.indexOf('\t');
  if (first < 0) return { job: '', message: text };
  const second = text.indexOf('\t', first + 1);
  if (second < 0) return { job: '', message: text };
  return { job: text.slice(0, first), message: text.slice(second + 1).replace(STAMP, '') };
}

/** Whether a cleaned message carries content, not noise: not blank, not an annotation, not a banner. */
export function substantive(message: string): boolean {
  const text = message.trim();
  return text !== '' && !text.startsWith('##[') && !BANNER.test(text);
}

/** The unit's mark on a cleaned message, or undefined when the line is no mark. */
export function parseMark(message: string): Mark | undefined {
  const tap = message.match(TAP);
  if (tap) return { name: tap[2], form: 'tap', failed: tap[1] === 'not ok' };
  const mark = message.match(MARK);
  if (!mark) return undefined;
  const [, sign, rest] = mark;
  const grouped = rest.match(GROUPED);
  const skipped = rest.match(SKIPPED);
  // `-` marks a skipped unit, which is not a failure; any other `-` line is not a mark.
  if (sign === '-' && !grouped && !skipped) return undefined;
  // finish() prints `-` for a group only when nothing in it failed, only skipped, so `-` is not a failure either.
  if (grouped) return { name: grouped[1], form: 'grouped', failed: sign === '✗' || sign === '✖' };
  if (skipped) return { name: skipped[1], form: 'plain', failed: false };
  const cached = rest.match(CACHED);
  if (cached) return { name: cached[1], form: 'plain', failed: false };
  const plain = rest.match(DURATION);
  return { name: plain ? plain[1] : rest, form: 'plain', failed: sign === '✗' || sign === '✖' };
}

/**
 * The first real error line of a unit's report: its `──── name ────` section when the log has one (for a grouped unit
 * the section may be named after one of its parts, so a mark whose name has no section falls back to the lines after
 * the mark), bounded by the next section. Within the stretch, in order of preference: an Error or AssertionError
 * line, then a line that says something failed (`FAILED_LINE`), then a finding named in capitals (`FINDING`, not a
 * STALE note), then the first substantive line — summaries and counts never beat a real error, but answer when
 * nothing better is there.
 */
export function firstError(lines: readonly Line[], name: string, from: number): string {
  let start = -1;
  for (let i = 0; i < lines.length; i++) {
    const banner = lines[i].message.trim().match(BANNER);
    if (banner && banner[1] === name) { start = i + 1; break; }
  }
  const hadSection = start >= 0;
  if (!hadSection) start = from + 1;
  let end = lines.length;
  for (let i = start; i < lines.length; i++) if (BANNER.test(lines[i].message.trim())) { end = i; break; }
  const candidates: string[] = [];
  for (let i = start; i < end; i++) {
    const message = lines[i].message;
    if (!substantive(message)) continue;
    if (!hadSection && PROGRESS.test(message)) continue;
    candidates.push(message.trim());
  }
  return candidates.find(line => ERROR_LINE.test(line))
    ?? candidates.find(line => FAILED_LINE.test(line))
    ?? candidates.find(line => FINDING.test(line) && !NOTE.test(line))
    ?? candidates[0] ?? '';
}

/**
 * Every unit a job's log reports as failed. The last mark of a name in a form wins: a `✗` followed by a `✓` of the
 * same form was a retry that passed and is left out. Lines inside a `──── name ────` section are the unit's own
 * output, not marks, so they are not read as units. A grouped unit (`step (N units, …)`) is left out when one of
 * its parts (`step › …`) is reported as failed: the file carries the line, not the group. A log that holds several
 * jobs (`gh run view --log` of a whole run) is read job by job, so one job's report section never hides the next job.
 */
export function parseLog(text: string): Failure[] {
  const byJob = new Map<string, Line[]>();
  for (const line of text.split('\n').map(cleanLine)) {
    const lines = byJob.get(line.job);
    if (lines) lines.push(line);
    else byJob.set(line.job, [line]);
  }
  return [...byJob.values()].flatMap(parseJob);
}

/** The failed units of one job's lines. */
function parseJob(lines: readonly Line[]): Failure[] {
  const lastMark = new Map<string, { failed: boolean; at: number; job: string }>();
  let inSection = false;
  for (let i = 0; i < lines.length; i++) {
    if (BANNER.test(lines[i].message.trim())) { inSection = true; continue; }
    if (inSection) continue;
    const mark = parseMark(lines[i].message);
    if (!mark) continue;
    lastMark.set(`${mark.form}\0${mark.name}`, { failed: mark.failed, at: i, job: lines[i].job });
  }
  const failed = [...lastMark].filter(([, mark]) => mark.failed);
  const failedNames = new Set(failed.map(([key]) => key.split('\0')[1]));
  return failed.filter(([key]) => {
    const [form, name] = key.split('\0');
    return form !== 'grouped' || ![...failedNames].some(other => other.startsWith(`${name} › `));
  }).map(([key, mark]) => ({ name: key.split('\0')[1], jobs: [mark.job].filter(Boolean), error: firstError(lines, key.split('\0')[1], mark.at) }));
}

/** One list of failures per job: the same failure in two jobs becomes one entry. */
export function dedupe(groups: readonly Failure[][]): Failure[] {
  const byName = new Map<string, Failure>();
  for (const group of groups) for (const failure of group) {
    const seen = byName.get(failure.name);
    if (!seen) byName.set(failure.name, { ...failure, jobs: [...failure.jobs] });
    else for (const job of failure.jobs) if (!seen.jobs.includes(job)) seen.jobs.push(job);
  }
  return [...byName.values()].map(failure => ({ ...failure, jobs: [...failure.jobs].sort() }));
}

/** Every failure of one night: every file of the folder parsed, deduped across jobs. */
export function readNight(dir: string): Failure[] {
  const groups: Failure[][] = [];
  for (const name of readdirSync(dir).sort()) {
    const file = join(dir, name);
    if (!statSync(file).isFile()) continue;
    groups.push(parseLog(readFileSync(file, 'utf8')));
  }
  return dedupe(groups);
}

/** Tonight's failures against the night before: the union by name, each new, still failing, or mended. */
export function compareNights(tonight: readonly Failure[], before: readonly Failure[]): Reported[] {
  const beforeByName = new Map(before.map(failure => [failure.name, failure]));
  const tonightByName = new Map(tonight.map(failure => [failure.name, failure]));
  const names = [...new Set([...tonightByName.keys(), ...beforeByName.keys()])].sort();
  return names.map(name => {
    const now = tonightByName.get(name), then = beforeByName.get(name);
    const status: Status = now ? (then ? 'still failing' : 'new') : 'mended';
    const source = now ?? then;
    return { ...source!, status };
  });
}

/** One printed line: name, job, the error cut at 160 characters, and the status. */
export function formatLine(reported: Reported, nameWidth = 0): string {
  const name = reported.name.padEnd(nameWidth || reported.name.length);
  const jobs = `[${reported.jobs.join(', ')}]`;
  const error = reported.error.slice(0, ERROR_CUT);
  return `${name}  ${jobs}  ${error}  ${reported.status}`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [tonightDir, beforeDir] = process.argv.slice(2);
  if (!tonightDir || !beforeDir) {
    process.stderr.write('usage: node --import tsx scripts/gate/nightlyFailures.ts <tonight-dir> <night-before-dir>\n');
    process.exit(2);
  }
  const report = compareNights(readNight(tonightDir), readNight(beforeDir));
  const width = Math.max(0, ...report.map(line => line.name.length));
  for (const line of report) process.stdout.write(`${formatLine(line, width)}\n`);
}
