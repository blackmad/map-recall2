/**
 * The windows and doors on end walls, from the detector's boxes (end-wall-model.py) on the straightened photos (end-wall-photos.ts).
 *
 *   node --import tsx scripts/postwar-fronts/end-wall-reads.ts [--publish]
 *
 * Writes artifacts/postwar-fronts/end-reads.json, `{ends: {pand: text}, copied: {pand: text}, unsure: {pand: why}}` (text: postwarKit/endWalls.ts
 * parseReadEnd); --publish puts them in the published read-fronts.json. A wall without a photo to trust takes the reading of
 * its nearest twin, a wall of the same size and year within 150 m, mirrored when it looks the other way; one without a twin
 * is left out and keeps the drawn share. Prints how often a read wall and its twin agree, beside the drawn share.
 */
import fs from 'node:fs';
import path from 'node:path';
import { endLook, formatReadEnd, parseReadEnd, type EndOpening, type ReadEnd } from '../../src/canalRecall/postwarKit/endWalls.ts';
import { READ_FRONTS_FILE, isReadFrontsTable } from '../../src/canalRecall/houseLine/readFronts.ts';
import { agreement, cleanOpenings, mirror, twinOf, type FoundBox, type PlacedWall, type WallPhoto } from './endReads.ts';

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
const walls = new Map(fs.readdirSync(OUT).filter(f => /^end-list-\d+\.json$/.test(f)).flatMap(f => JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')) as PlacedWall[]).map(w => [w.id.slice(-16), w]));
const reads = new Map(Object.entries(ends).map(([id, text]) => [id, parseReadEnd(text)!])), readWalls = [...reads.keys()].flatMap(id => walls.get(id) ?? []);
const twinRead = (w: PlacedWall): ReadEnd | null => { const t = twinOf(w, readWalls); if (!t) return null; const r = reads.get(t.twin.id.slice(-16))!; return t.mirrored ? mirror(r) : r; };
/** What the drawn share would give a wall, as openings, to compare. */
const drawn = (w: PlacedWall): ReadEnd => {
  const storeys = Math.max(1, Math.round(w.topM / 3.15)), look = endLook(w.lenM, storeys, w.id);
  return { lenM: w.lenM, openings: look.at.flatMap(at => Array.from({ length: look.groundOnly ? 1 : storeys }, (_, i) => ({ a0: at - look.cellM * 0.35, a1: at + look.cellM * 0.35, sillM: i * 3 + 1, headM: i * 3 + 2.4 }))) };
};
const pairs = readWalls.flatMap(w => { const t = twinRead(w), own = reads.get(w.id.slice(-16))!; return t ? [[agreement(own, t), agreement(own, drawn(w))]] : []; });
const mean = (i: number) => (pairs.reduce((s, p) => s + p[i], 0) / Math.max(1, pairs.length)).toFixed(2);
console.log(`${pairs.length} read walls have a read twin: ${mean(0)} of their openings agree, ${mean(1)} with the drawn share`);
const copied: Record<string, string> = {};
for (const [id, w] of walls) if (!ends[id]) { const t = twinRead(w); if (t) copied[id] = formatReadEnd(t); }
console.log(`${Object.keys(copied).length} walls take their twin's reading, ${walls.size - Object.keys(ends).length - Object.keys(copied).length} keep the drawn share`);
fs.writeFileSync(path.join(OUT, 'end-reads.json'), JSON.stringify({ ends, copied, unsure }));
console.log(`${Object.keys(ends).length} walls read`, tally);
if (process.argv.includes('--publish')) {
  const file = path.resolve(import.meta.dirname, '../../public/data/extracts/amsterdam', READ_FRONTS_FILE), table: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!isReadFrontsTable(table)) throw new Error(`${file} is not a read-fronts table`);
  table.ends = Object.fromEntries(Object.entries({ ...copied, ...ends }).sort(([p], [q]) => (p < q ? -1 : 1)));
  fs.writeFileSync(file, JSON.stringify(table));
  console.log(`published ${file}`);
}
