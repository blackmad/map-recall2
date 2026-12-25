/**
 * The windows and doors on end walls, from the detector's boxes (end-wall-model.py) on the straightened photos (end-wall-photos.ts).
 *
 *   node --import tsx scripts/postwar-fronts/end-wall-reads.ts [--publish]
 *
 * Writes artifacts/postwar-fronts/end-reads.json, `{ends: {pand: text}, unsure: {pand: why}}` (text: postwarKit/endWalls.ts
 * parseReadEnd); --publish puts the reads in the published read-fronts.json. A wall whose photo cannot be trusted is left
 * out, and keeps the drawn share.
 */
import fs from 'node:fs';
import path from 'node:path';
import { formatReadEnd, type EndOpening } from '../../src/canalRecall/postwarKit/endWalls.ts';
import { READ_FRONTS_FILE, isReadFrontsTable } from '../../src/canalRecall/houseLine/readFronts.ts';
import { cleanOpenings, type FoundBox, type WallPhoto } from './endReads.ts';

const OUT = path.resolve(import.meta.dirname, '../../artifacts/postwar-fronts');
const lines = <T>(file: string): T[] => fs.readFileSync(path.join(OUT, file), 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l) as T);
const photos = new Map(lines<WallPhoto & { none?: string }>('end-photos.jsonl').filter(p => !p.none).map(p => [p.id, p]));
const ends: Record<string, string> = {}, unsure: Record<string, string> = {}, tally: Record<string, number> = {};
const count = (k: string) => { tally[k] = (tally[k] ?? 0) + 1; };
for (const file of fs.readdirSync(OUT).filter(f => /^end-boxes-\d+\.jsonl$/.test(f)).sort()) for (const { id, boxes } of lines<{ id: string; boxes: FoundBox[] }>(file)) {
  const photo = photos.get(id);
  if (!photo || ends[id] || unsure[id]) continue;
  const read: EndOpening[] | string = cleanOpenings(photo, boxes);
  if (typeof read === 'string') { unsure[id] = read; count(`unsure: ${read}`); continue; }
  ends[id] = formatReadEnd({ lenM: photo.lenM, openings: read });
  count(read.length ? 'with openings' : 'blank');
}
fs.writeFileSync(path.join(OUT, 'end-reads.json'), JSON.stringify({ ends, unsure }));
console.log(`${Object.keys(ends).length} walls read`, tally);
if (process.argv.includes('--publish')) {
  const file = path.resolve(import.meta.dirname, '../../public/data/extracts/amsterdam', READ_FRONTS_FILE), table: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!isReadFrontsTable(table)) throw new Error(`${file} is not a read-fronts table`);
  table.ends = Object.fromEntries(Object.entries(ends).sort(([p], [q]) => (p < q ? -1 : 1)));
  fs.writeFileSync(file, JSON.stringify(table));
  console.log(`published ${file}`);
}
