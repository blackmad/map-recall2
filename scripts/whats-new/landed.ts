/**
 * Works out when each What's New note landed on main, for the page's order and headings (src/canalRecall/whatsNewLanded.ts).
 *
 *   node --import tsx scripts/whats-new/landed.ts [--write] [--ref HEAD] [--all]
 *
 * The site's deploys run it with --write just before the build, on the commit they publish: it goes on from the commit
 * the committed file ends at (`through`), one landing (first parent) at a time, and fetches the history it needs, which a
 * deploy's checkout does not have. So a pull request never touches whats-new-landed.json. Committing a newer one now and
 * then only shortens the walk. --all starts over from the first note. Without --write it prints the newest landings.
 *
 * It must not hold up a release: when the history cannot be read, notes without a time get the published commit's.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { addLanding, type LandedFile, type LandedNote } from '../../src/canalRecall/whatsNewLanded.ts';

const NOTES = 'public/canal-drive/whats-new-notes.json', FILE = 'public/canal-drive/whats-new-landed.json';
const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : undefined; }, has = (n: string) => process.argv.includes(`--${n}`);
const git = (...a: string[]) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const known = (commit: string) => { try { git('cat-file', '-e', `${commit}^{commit}`); return true; } catch { return false; } };

const ref = git('rev-parse', arg('ref') ?? 'HEAD');
const file: LandedFile = !has('all') && existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : { through: '', landings: [], notes: {} };
const iso = (seconds: string) => new Date(Number(seconds) * 1000).toISOString().replace('.000Z', 'Z');
const parse = (text: string): LandedNote[] => (JSON.parse(text) as { notes: LandedNote[] }).notes.filter(n => n?.date && n.title);

/** A deploy's checkout holds one commit: get the commits back to `through` without the files of each. */
function history(): void {
  if (!file.through || git('rev-parse', '--is-shallow-repository') !== 'true') return;
  for (const depth of [100, 1000, 10000]) {
    if (known(file.through)) break;
    git('fetch', '--no-tags', '--filter=blob:none', `--depth=${depth}`, 'origin', ref);
  }
}

function walk(): void {
  history();
  if (file.through && !known(file.through)) throw new Error(`${file.through} is not in the history`);
  const range = file.through ? `${file.through}..${ref}` : ref;
  const landings = git('log', '--first-parent', '--reverse', '--format=%H %ct', range, '--', NOTES).split('\n').filter(Boolean).map(l => l.split(' '));
  if (!landings.length) return;
  const first = file.through || undefined;
  // One request for every version of the notes; a partial clone would otherwise ask for them one by one.
  const blobs = [...new Set([...(first ? [first] : []), ...landings.map(l => l[0])].map(c => git('rev-parse', `${c}:${NOTES}`)))];
  try { git('fetch', '--no-tags', '--no-write-fetch-head', '--filter=blob:none', 'origin', ...blobs); } catch { /* here already, or read one by one below */ }
  let before = first ? parse(git('show', `${first}:${NOTES}`)) : [];
  for (const [commit, seconds] of landings) {
    let after: LandedNote[];
    // A landing whose file does not parse (it happened on 9 December) shows no notes; the one that repairs it does.
    try { after = parse(git('show', `${commit}:${NOTES}`)); } catch { continue; }
    addLanding(file, commit, iso(seconds), before, after);
    before = after;
  }
}

try { walk(); } catch (error) {
  console.warn(`::warning::What's New landing times: ${String(error).split('\n')[0]}; new notes get the published commit's time`);
}
const [commit, seconds] = git('log', '-1', '--format=%H %ct', ref).split(' ');
addLanding(file, commit, iso(seconds), [], parse(git('show', `${ref}:${NOTES}`)));

const count = new Map<number, number>();
for (const place of Object.values(file.notes)) count.set(place, (count.get(place) ?? 0) + 1);
console.log(`${Object.keys(file.notes).length} notes in ${file.landings.length} landings, through ${file.through.slice(0, 10)}`);
file.landings.map((at, i) => `  ${at}  ${count.get(i) ?? 0} notes`).slice(-8).reverse().forEach(l => console.log(l));
if (has('write')) writeFileSync(FILE, `${JSON.stringify(file)}\n`);
