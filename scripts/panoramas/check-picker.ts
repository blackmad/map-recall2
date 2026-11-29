/**
 * check:pano-picker (lane r25-e): every file under scripts/ and src/ that calls the Gemeente Amsterdam panorama API or
 * orders captures by their date goes through the shared picker (src/canalRecall/panoramas/recency.ts and
 * scripts/panoramas/pick.ts), or is on scripts/panoramas/allow-list.json with a one-line reason.
 *
 *   node --import tsx scripts/panoramas/check-picker.ts         exit 1 on a violation or a stale allow-list entry
 *   node --import tsx scripts/panoramas/check-picker.ts --list  print every finding, allowed or not
 *
 * Rules (code files: .ts .tsx .mts .cts .js .mjs .cjs .py):
 *   api   a literal panorama API list query (panoramas/?...), an API-chosen thumbnail (thumbnail/?lat=&lon=: the API
 *         picks the capture), or a bare endpoint base a query is appended to: build it with panoramaListUrl, list with
 *         listPanoramas / listPanosNear / pand-reference listPanos. A chosen capture's record (panoramas/<id>/) or
 *         aimed thumbnail (thumbnail/<id>/?heading=...) is not a pick and is not flagged; comment lines are skipped.
 *   sort  in a file that mentions panoramas, a .sort( / sorted( comparator that reads a capture date (timestamp,
 *         mission_year, missionYear, capturedAt, captureDate): order with orderRecencyFirst / pickRecencyFirst /
 *         recencyComparator / newestFirst.
 * A stale allow-list entry (the file is gone, or no longer breaks the rule it is allowed for) fails too, so the list
 * only shrinks.
 */
import fs from 'node:fs';
import path from 'node:path';

export type Rule = 'api' | 'sort';
export type Finding = { file: string; rule: Rule; line: number; text: string };
export type AllowList = Record<string, { rules: Rule[]; why: string }>;

/** The shared picker itself (and its tests and fixtures). */
export const SHARED = ['src/canalRecall/panoramas/', 'scripts/panoramas/'];
const CODE = /\.(ts|tsx|mts|cts|js|mjs|cjs|py)$/;
/** A list query, an API-chosen thumbnail (thumbnail/?lat=&lon=), or a bare endpoint base that a query is appended to.
 *  A capture's own record (panoramas/<id>/) or its aimed thumbnail (thumbnail/<id>/?...) only fetches a chosen capture. */
const API = /api\.data\.amsterdam\.nl\/panorama\/(panoramas|thumbnail)\/(\?|['"`])/;
const COMMENT = /^\s*(\/\/|\*|\/\*|#)/;
const PANO = /pano/i;
const DATE_FIELD = /\b(timestamp|mission_year|missionYear|capturedAt|captureDate)\b/;
const SORT = /\.sort\(|\bsorted\(/g;

/** The comparator text of the sort call starting at `i` (to its matching paren, at most 600 chars). */
function sortArgs(src: string, i: number): string {
  const open = src.indexOf('(', i);
  let depth = 0;
  for (let j = open; j < src.length && j < open + 600; j++) {
    if (src[j] === '(') depth++;
    else if (src[j] === ')' && --depth === 0) return src.slice(open + 1, j);
  }
  return src.slice(open + 1, open + 600);
}

export function scanSource(file: string, src: string): Finding[] {
  const out: Finding[] = [];
  const lineOf = (i: number) => src.slice(0, i).split('\n').length;
  const lines = src.split('\n');
  lines.forEach((l, k) => { if (API.test(l) && !COMMENT.test(l)) out.push({ file, rule: 'api', line: k + 1, text: l.trim().slice(0, 160) }); });
  if (!PANO.test(src)) return out;
  for (const m of src.matchAll(SORT)) {
    const args = sortArgs(src, m.index!);
    if (DATE_FIELD.test(args)) { const ln = lineOf(m.index!); out.push({ file, rule: 'sort', line: ln, text: lines[ln - 1].trim().slice(0, 160) }); }
  }
  return out;
}

function walk(dir: string, root: string, acc: string[]) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, root, acc);
    else if (CODE.test(e.name)) acc.push(path.relative(root, p).split(path.sep).join('/'));
  }
}

export function findings(root: string, dirs = ['scripts', 'src']): Finding[] {
  const files: string[] = [];
  for (const d of dirs) if (fs.existsSync(path.join(root, d))) walk(path.join(root, d), root, files);
  return files.filter(f => !SHARED.some(s => f.startsWith(s))).sort().flatMap(f => scanSource(f, fs.readFileSync(path.join(root, f), 'utf8')));
}

export type Report = { violations: Finding[]; stale: string[]; allowed: Finding[] };
export function check(root: string, allow: AllowList, dirs?: string[]): Report {
  const all = findings(root, dirs);
  const violations = all.filter(f => !allow[f.file]?.rules.includes(f.rule));
  const allowed = all.filter(f => allow[f.file]?.rules.includes(f.rule));
  const stale = Object.entries(allow).flatMap(([file, a]) => {
    if (!a.why?.trim()) return [`${file}: no reason given`];
    if (!fs.existsSync(path.join(root, file))) return [`${file}: file is gone`];
    return a.rules.filter(r => !all.some(f => f.file === file && f.rule === r)).map(r => `${file}: allowed '${r}' but no longer breaks it (drop it from the allow-list)`);
  });
  return { violations, stale, allowed };
}

export const ALLOW_FILE = 'scripts/panoramas/allow-list.json';
export const loadAllow = (root: string): AllowList => JSON.parse(fs.readFileSync(path.join(root, ALLOW_FILE), 'utf8')).files;

if (process.argv[1]?.endsWith('check-picker.ts')) {
  const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
  const r = check(root, loadAllow(root));
  if (process.argv.includes('--list')) for (const f of [...r.allowed, ...r.violations]) console.log(`${r.violations.includes(f) ? 'VIOLATION' : 'allowed  '} ${f.rule} ${f.file}:${f.line}  ${f.text}`);
  for (const v of r.violations) console.error(`${v.file}:${v.line}: ${v.rule === 'api' ? 'calls the panorama API' : 'sorts captures by date'} outside scripts/panoramas/pick.ts (use the shared picker, or add the file to ${ALLOW_FILE} with a reason)\n    ${v.text}`);
  for (const s of r.stale) console.error(`stale allow-list entry: ${s}`);
  const files = new Set(r.allowed.map(f => f.file));
  console.log(`check:pano-picker: ${r.violations.length} violation(s), ${r.stale.length} stale allow-list entr${r.stale.length === 1 ? 'y' : 'ies'}; ${files.size} allow-listed file(s)`);
  process.exit(r.violations.length || r.stale.length ? 1 : 0);
}
