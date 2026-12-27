/**
 * Put the one-sentence lines (`scripts/data/street-name-lines-amsterdam.json`)
 * into `street-name-origins.json`: `line`, `lineNl` (at most 90 characters, the
 * sentence under the street sign) and `interest` (as in `factTypes.ts`).
 *
 * Runs after `publish:street-name-origins` and `add:dutch-street-origins`. A
 * line whose register text has changed since is left out and listed: the name
 * then keeps its shortened origin. Safe to repeat; `--check` writes nothing.
 *
 * Usage: npm run add:street-name-lines [-- --check]
 */
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const MAX_LINE = 90;
interface Line { src: string; line: string; lineNl: string; interest: 1 | 2 | 3; en?: string; drop?: undefined }
/** An origin that belongs to another name: it leaves the extract. */
interface Dropped { drop: string }
interface Origin { name: string; kind: string; en: string; nl?: string; line?: string; lineNl?: string; interest?: number }

const check = process.argv.includes('--check');
const target = 'public/data/extracts/amsterdam/street-name-origins.json';
const { lines } = JSON.parse(await readFile('scripts/data/street-name-lines-amsterdam.json', 'utf8')) as { lines: Record<string, Line | Dropped> };
const before = await readFile(target, 'utf8');
const file = JSON.parse(before) as { origins: Origin[] };
const hash = (en: string, nl = '') => createHash('sha1').update(`${en}\u0000${nl}`).digest('hex').slice(0, 10);
const problems: string[] = [];
let added = 0, without = 0;
file.origins = file.origins.filter((origin) => !lines[`${origin.kind}:${origin.name}`]?.drop);
for (const origin of file.origins) {
  const entry = lines[`${origin.kind}:${origin.name}`];
  delete origin.line; delete origin.lineNl; delete origin.interest;
  if (!entry || entry.drop !== undefined) { without++; continue; }
  if (hash(origin.en, origin.nl) !== entry.src && !(entry.en && origin.en === entry.en)) {
    problems.push(`${origin.kind} ${origin.name}: its register text has changed since the line was written`);
    continue;
  }
  for (const line of [entry.line, entry.lineNl]) {
    if (line.length > MAX_LINE || !/[.!?]['"’”)]?$/.test(line)) problems.push(`${origin.name}: not one sentence of at most ${MAX_LINE} characters: ${line}`);
  }
  Object.assign(origin, entry.en ? { en: entry.en } : {}, { line: entry.line, lineNl: entry.lineNl, interest: entry.interest });
  added++;
}
const after = `${JSON.stringify(file)}\n`;
console.log(`${added} names with a line, ${without} without, ${problems.length} refused`);
if (check && after !== before) problems.push('street-name-origins.json is not what the lines make of it');
if (problems.length) console.error(problems.slice(0, 30).join('\n'));
if (!check) await writeFile(target, after);
if (check && problems.length) process.exit(1);
