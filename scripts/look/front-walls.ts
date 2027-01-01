/**
 * The wall colours of the rule-drawn buildings riders see most, one reading a building (src/canalRecall/look/frontWalls.ts).
 *
 *   npm run check:building-coverage -- --rides                        what riders see of every building
 *   node --import tsx scripts/look/front-walls.ts --list=4000         the most-seen rule-drawn buildings nobody read
 *   node --import tsx scripts/look/front-walls.ts --readings=r.txt    add readings of the photo sheets
 *   node --import tsx scripts/look/front-walls.ts --publish           write src/canalRecall/look/front-walls.json
 *
 * Photograph the list with scripts/industrial/front-photos.ts --ids=<list> --shard=i/3 --out=artifacts/industrial-fronts/seen-<i>;
 * how to read a sheet: scripts/look/front-walls.md. Readings are kept in front-wall-readings.json, those that change
 * nothing (`L` glass, `X` another colour, `-` not to be seen) with the rest, so no building is read twice.
 */
import fs from 'node:fs';
import { packIds } from '../../src/canalRecall/look/packedIds.ts';
import { isFrontCode } from '../../src/canalRecall/look/frontWalls.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const READINGS = 'scripts/look/front-wall-readings.json', TABLE = 'src/canalRecall/look/front-walls.json';
const readings: Record<string, string> = fs.existsSync(READINGS) ? JSON.parse(fs.readFileSync(READINGS, 'utf8')) as Record<string, string> : {};

if (arg('list')) {
  const seen = JSON.parse(fs.readFileSync('artifacts/coverage/ride-buildings.json', 'utf8')) as { id: string; evidence: string; ride: number }[];
  console.log(seen.filter(b => b.evidence === 'generic' && !readings[b.id.slice(-16)]).sort((a, b) => b.ride - a.ride).slice(0, Number(arg('list'))).map(b => b.id.slice(-16)).join(','));
}
if (arg('readings')) {
  for (const line of fs.readFileSync(arg('readings')!, 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('#'))) {
    const [sheet, ...codes] = line.trim().split(/\s+/), [shard, n] = sheet.split('/');
    // `rows/<name>/<n>`: a photo of scripts/look/row-photos.ts, several numbered houses on one picture.
    const row = sheet.startsWith('rows/') ? sheet.split('/') : null;
    const pands = row ? fs.readFileSync(`artifacts/row-photos/${row[1]}/${row[2]}.txt`, 'utf8').trim().split('\n').map(l => l.split(' ')[1]) : fs.readFileSync(`artifacts/industrial-fronts/seen-${shard}/sheets/${n}.txt`, 'utf8').trim().split('\n');
    if (codes.length !== pands.length) throw new Error(`${sheet}: ${codes.length} codes for ${pands.length} buildings`);
    codes.forEach((code, i) => {
      // A building drawn from OpenStreetMap has no city number, and the table can't hold it.
      if (!pands[i].startsWith('0363')) return;
      if (!isFrontCode(code) && !['L', 'X', '-'].includes(code)) throw new Error(`${sheet} photo ${i + 1}: ${code} is not a code`);
      // A row photo outranks a photo of the house alone, which on a narrow house shows little but its white shopfront, or its back.
      if (!row || code !== '-' || !readings[pands[i]]) readings[pands[i]] = code;
    });
  }
  fs.writeFileSync(READINGS, `${JSON.stringify(Object.fromEntries(Object.entries(readings).sort(([a], [b]) => a.localeCompare(b))))}\n`);
}
if (process.argv.includes('--publish')) {
  const walls: Record<string, string[]> = {};
  // Red or brown is a matter of light: a house whose row was already read as brick off its own photo keeps that brick.
  const rowRead = JSON.parse(fs.readFileSync('scripts/look/prewar-front-readings.json', 'utf8')) as Record<string, string>;
  // Very dark brick is no matter of light: it stands.
  const settled = (id: string, code: string) => /^[BRY]$/.test(code) && /^[BRYD]/.test(rowRead[id] ?? '');
  for (const [id, code] of Object.entries(readings)) if (isFrontCode(code) && !settled(id, code)) (walls[code] ??= []).push(id);
  fs.writeFileSync(TABLE, `${JSON.stringify({ walls: Object.fromEntries(Object.keys(walls).sort().map(k => [k, packIds(walls[k])])) })}\n`);
  console.log(Object.fromEntries(Object.entries(walls).map(([k, v]) => [k, v.length])), `of ${Object.keys(readings).length} read`);
}
