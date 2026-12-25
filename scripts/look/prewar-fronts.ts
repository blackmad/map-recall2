/**
 * Bay windows, balconies and brick of the 1870-1944 homes, from eye readings of street photos.
 *
 *   node --import tsx scripts/look/prewar-fronts.ts --list=1000 [--from=1906 --to=1944]   the complexes to photograph, biggest first
 *   node --import tsx scripts/look/prewar-fronts.ts --readings=r.txt          add readings of the photo sheets
 *   node --import tsx scripts/look/prewar-fronts.ts --publish                 spread them over their rows, into read-fronts.json and prewar-walls.json
 *
 * Photograph a list with scripts/industrial/front-photos.ts --ids=<list> --shard=i/3 --out=artifacts/industrial-fronts/prewar-<i>.
 * Readings: per line `<shard>/<sheet>` and a pair per cell. First the wall: B brown, R red, Y yellow, D dark brick, P paint.
 * Then what the front carries: E bay window, B balcony, M both, n neither; a small letter when the outlined house has
 * none but others in its row do. `--` where nothing shows. Kept per photographed house in prewar-front-readings.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import { packIds } from '../../src/canalRecall/look/packedIds.ts';
import { isReadFrontsTable, type ReadRows } from '../../src/canalRecall/houseLine/readFronts.ts';
import { complexes, EXTRACT, homes, middleHome } from './complexes.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const READINGS = 'scripts/look/prewar-front-readings.json';
/** Rows of one year stand shoulder to shoulder; a street of 1890 changes builder every few houses. */
const SAME = { m: 25, heightM: 1.5 };
/** How far a read house speaks for an unread one, a year of age counting as 2 m. */
const NEAREST_M = 100;

const covers = JSON.parse(fs.readFileSync('public/canal-drive/models/covers.json', 'utf8')) as { models: Record<string, { p: string[] }>; buildingTypes: string[] };
/** A hand-made model or a building type draws its own front. */
const covered = new Set([...Object.values(covers.models).flatMap(m => m.p), ...covers.buildingTypes].map(id => String(id).slice(-16)));
const readings: Record<string, string> = fs.existsSync(READINGS) ? JSON.parse(fs.readFileSync(READINGS, 'utf8')) : {};

if (arg('readings')) {
  for (const line of fs.readFileSync(arg('readings')!, 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('#'))) {
    const [sheet, ...codes] = line.trim().split(/\s+/), [shard, n] = sheet.split('/');
    // `b0/003`: sheet 3 of the second list's first shard.
    const pands = fs.readFileSync(`artifacts/industrial-fronts/prewar${shard.replace(/^(\D*)/, '$1-')}/sheets/${n}.txt`, 'utf8').trim().split('\n');
    if (codes.length !== pands.length) throw new Error(`${sheet}: ${codes.length} codes for ${pands.length} houses`);
    codes.forEach((code, i) => {
      if (code !== '--' && !/^[BRYDP][EBMnebm]$/.test(code)) throw new Error(`${sheet} cell ${i + 1}: ${code} is not a code`);
      readings[pands[i]] = code;
    });
  }
  fs.writeFileSync(READINGS, `${JSON.stringify(Object.fromEntries(Object.entries(readings).sort(([a], [b]) => a.localeCompare(b))))}\n`);
}

const all = homes(Number(arg('from') ?? 1870), Number(arg('to') ?? 1944)).filter(h => !covered.has(h.id));
const groups = complexes(all, SAME).sort((a, b) => b.length - a.length || a[0].id.localeCompare(b[0].id));
if (arg('list')) {
  const unread = groups.filter(c => !c.some(h => readings[h.id])).slice(0, Number(arg('list')));
  console.error(`${all.length} homes in ${groups.length} complexes; the list stands for ${unread.reduce((s, c) => s + c.length, 0)}`);
  console.log(unread.map(c => middleHome(c).id).join(','));
}
if (process.argv.includes('--publish')) {
  const rows: Record<keyof ReadRows, string[]> = { bays: [], balconies: [], both: [], bare: [] }, KIND: Record<string, keyof ReadRows> = { E: 'bays', B: 'balconies', M: 'both', n: 'bare' };
  for (const row of groups) {
    const seen = row.find(h => readings[h.id] && readings[h.id] !== '--');
    if (!seen) continue;
    const mark = readings[seen.id][1], some = mark !== 'n' && mark === mark.toLowerCase();
    // Some of the row: every other house along it, never the one seen without.
    const along = [...row].sort((a, b) => a.x + a.y - b.x - b.y), at = along.indexOf(seen);
    along.forEach((h, i) => rows[some && (i - at) % 2 === 0 ? 'bare' : KIND[some ? mark.toUpperCase() : mark]].push(h.id));
  }
  // One row of 1906-1944 is one builder's brick; older rows change house by house, so there the family is spread, not the
  // swatch, and a yellow or dark front speaks for itself alone. Paint says nothing about the neighbours either.
  const walls = new Map<string, string[]>(), add = (code: string, id: string) => walls.set(code, [...walls.get(code) ?? [], id]);
  for (const row of groups) for (const h of row.filter(h => /^[BRYD]/.test(readings[h.id] ?? ''))) {
    const wall = readings[h.id][0], one = h.year >= 1906;
    for (const n of one || wall === 'B' || wall === 'R' ? row : [h]) if (n === h || !readings[n.id]) add(one ? `${wall}${Number(h.id.slice(-6)) % 8}` : wall, n.id);
  }
  // A row nobody could read takes the family of the nearest read house of about its age: right for 66 % of 4,327 read
  // houses tried that way, where the draw by chance was right for 70 of 212 others (2026-12-23). Never its bays or balconies.
  const read = all.filter(h => /^[BRYD]/.test(readings[h.id] ?? ''));
  let near = 0;
  for (const row of groups) {
    if (row.some(h => /^[BRYDP]/.test(readings[h.id] ?? ''))) continue;
    const h = middleHome(row), away = (n: (typeof read)[number]) => Math.hypot(n.x - h.x, n.y - h.y) + 2 * Math.abs(n.year - h.year);
    const beside = read.reduce((a, b) => away(b) < away(a) ? b : a);
    if (away(beside) > NEAREST_M) continue;
    for (const n of row) add(h.year >= 1906 ? `${readings[beside.id][0]}${Number(h.id.slice(-6)) % 8}` : readings[beside.id][0], n.id);
    near += row.length;
  }
  console.log(`${near} unread homes take the nearest read house's brick`);
  fs.writeFileSync('src/canalRecall/look/prewar-walls.json', `${JSON.stringify({ walls: Object.fromEntries([...walls].sort(([a], [b]) => a.localeCompare(b)).map(([k, ids]) => [k, packIds([...new Set(ids)])])) })}\n`);
  console.log(Object.fromEntries([...'BRYD'].map(f => [f, [...walls].filter(([k]) => k[0] === f).reduce((s, [, v]) => s + v.length, 0)])));
  const file = path.join(EXTRACT, 'read-fronts.json'), table: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!isReadFrontsTable(table)) throw new Error(`${file} is not a table`);
  table.rows = { bays: packIds(rows.bays), balconies: packIds(rows.balconies), both: packIds(rows.both), bare: packIds(rows.bare) };
  fs.writeFileSync(file, JSON.stringify(table));
  console.log(Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, v.length])), `of ${all.length} homes`);
}
