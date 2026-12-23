/**
 * Merges eye readings of the photo sheets (front-photos.ts) into src/canalRecall/industrial/office-fronts.json.
 *
 *   node --import tsx scripts/industrial/office-fronts.ts --readings=readings.txt --sheets=artifacts/industrial-fronts/office-
 *
 * Sheds and workshops: `--sheets=artifacts/industrial-fronts/` and `shed-0/003` for the sheet.
 *
 * One line per sheet: `<shard>/<sheet>` and a code per cell in reading order (officeFronts.ts has the codes), `-` for a
 * cell that shows no wall. The sheet's .txt gives the building in each cell. A new reading replaces an older one.
 */
import fs from 'node:fs';
import { frontOf } from '../../src/canalRecall/industrial/officeFronts.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const FILE = 'src/canalRecall/industrial/office-fronts.json', SHEETS = arg('sheets') ?? 'artifacts/industrial-fronts/office-';
const table = JSON.parse(fs.readFileSync(FILE, 'utf8')) as { fronts: Record<string, string> };
let read = 0, blind = 0;
for (const line of fs.readFileSync(arg('readings')!, 'utf8').split('\n').filter(l => l.trim())) {
  const [sheet, ...codes] = line.trim().split(/\s+/), [shard, n] = sheet.split('/');
  const pands = fs.readFileSync(`${SHEETS}${shard}/sheets/${n}.txt`, 'utf8').trim().split('\n');
  if (codes.length !== pands.length) throw new Error(`${sheet}: ${codes.length} codes for ${pands.length} buildings`);
  codes.forEach((code, i) => {
    if (code === '-') { blind++; return; }
    if (!frontOf(code)) throw new Error(`${sheet} cell ${i + 1}: ${code} is not a code`);
    table.fronts[pands[i]] = code; read++;
  });
}
table.fronts = Object.fromEntries(Object.entries(table.fronts).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(FILE, `${JSON.stringify(table)}\n`);
console.log(`${read} read, ${blind} without a visible wall, ${Object.keys(table.fronts).length} in the table`);
