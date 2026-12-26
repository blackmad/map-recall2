/**
 * The street fronts of post-war flats read off photos, given to every flat of the same block and size, for the game
 * (postwarKit/readStreet.ts).
 *
 *   node --import tsx scripts/postwar-fronts/street-reads.ts [--publish]
 *
 * From artifacts/postwar-fronts/: street-walls-*.jsonl (street-walls-list.ts), street-photos-boxes-*.jsonl (the windows,
 * end-wall-model.py --photos) and flats/ (cuts.json: the photos; set-*\/answers-agy.json: balconies and stair glass as Antigravity
 * read them). Fronts measured by eye (street-fronts.json) go first; street-ground.json tells garage doors and entrances from windows.
 * Writes street-reads.json there, `{fronts: {pand: text}, unsure: {pand: why}}`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { READ_FRONTS_FILE, isReadFrontsTable } from '../../src/canalRecall/houseLine/readFronts.ts';
import { formatReadStreet, mirrorStreet, parseReadStreet, type StreetFronts } from '../../src/canalRecall/postwarKit/readStreet.ts';
import { agreement, type FoundBox } from './endReads.ts';
import { doubt, fillRows, groundParts, streetBalconies, streetFront, streetOpenings, streetStairs, withStreetDoor, type CutAnswer, type StreetCut } from './streetPhoto.ts';
import { frontWall, isMirrored, streetTwins } from './streetTwins.ts';
import type { StreetWall } from './street-walls-list.ts';

const OUT = path.resolve(import.meta.dirname, '../../artifacts/postwar-fronts');
const json = <T>(file: string) => JSON.parse(fs.readFileSync(file, 'utf8')) as T;
const lines = <T>(pattern: RegExp) => fs.readdirSync(OUT).filter(f => pattern.test(f)).sort().flatMap(f => fs.readFileSync(path.join(OUT, f), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l) as T));

const pands = new Map<string, StreetWall[]>(), blocks = new Map<string, Map<string, StreetWall[]>>();
for (const w of lines<StreetWall>(/^street-walls-\d+\.jsonl$/)) {
  const walls = pands.get(w.id) ?? [];
  // A building on two tiles is listed on each.
  if (walls.some(o => o.bearingDeg === w.bearingDeg && Math.hypot(o.left.x - w.left.x, o.left.y - w.left.y) < 0.1)) continue;
  walls.push(w); pands.set(w.id, walls);
  const block = blocks.get(w.block) ?? new Map<string, StreetWall[]>(); block.set(w.id, walls); blocks.set(w.block, block);
}

const fronts = new Map<string, { wall: StreetWall; text: string }>(), unsure: Record<string, string> = {}, tally: Record<string, number> = {};
const doubtful = (pand: string, why: string) => { unsure[pand] = why; tally[why] = (tally[why] ?? 0) + 1; };
for (const { pand, front } of json<{ fronts: { pand: string; front: string }[] }>(path.join(import.meta.dirname, 'street-fronts.json')).fronts) {
  const lenM = parseReadStreet(front.replace(' ', '@0 '))?.lenM, walls = pands.get(pand), wall = lenM && walls ? frontWall(walls, lenM) : null;
  if (!wall) throw new Error(`${pand}: no wall for its front`);
  fronts.set(pand, { wall, text: front });
}

type Cut = StreetCut & { of: string; a: { x: number; y: number }; b: { x: number; y: number } };
const flats = path.join(OUT, 'flats'), ground = json<{ garages: { pand: string; at: number; hex: string }[]; entrances: { pand: string; at: number }[] }>(path.join(import.meta.dirname, 'street-ground.json'));
const boxes = new Map(lines<{ id: string; boxes: FoundBox[] }>(/^street-photos-boxes-\d+\.jsonl$/).map(b => [b.id, b.boxes])), answers = new Map<string, CutAnswer>();
for (const set of fs.readdirSync(flats).filter(f => fs.existsSync(path.join(flats, f, 'answers-agy.json')))) for (const [key, a] of Object.entries(json<Record<string, CutAnswer>>(path.join(flats, set, 'answers-agy.json')))) answers.set(key, a);
const photos = new Map<string, Cut[]>();
for (const cut of json<Cut[]>(path.join(flats, 'cuts.json'))) photos.set(cut.of, [...(photos.get(cut.of) ?? []), cut]);
/** The photographed wall is the drawn one when their middles are this close (m). */
const SAME_PLACE_M = 1.5;
for (const [pand, cuts] of photos) {
  if (fronts.has(pand)) continue;
  if (!cuts.every(c => answers.has(c.key))) { doubtful(pand, 'balconies not read'); continue; }
  const { a, b, front: lenM } = cuts[0], x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
  const off = (w: StreetWall) => Math.hypot((w.left.x + w.right.x) / 2 - x, (w.left.y + w.right.y) / 2 - y);
  const wall = (pands.get(pand) ?? []).filter(w => off(w) < SAME_PLACE_M && Math.abs(w.lenM - lenM) < 0.7).sort((p, q) => off(p) - off(q))[0];
  if (!wall) { doubtful(pand, 'another wall in the game'); continue; }
  const seen = streetOpenings(cuts, key => boxes.get(key), wall.topM);
  if (typeof seen === 'string') { doubtful(pand, seen); continue; }
  const stairs = streetStairs(cuts, answers), mine = (l: { pand: string }) => l.pand === pand;
  const parts = groundParts(fillRows(seen), { garages: ground.garages.filter(mine), entrances: ground.entrances.filter(mine) });
  const why = doubt(parts.openings, wall.topM, cuts.flatMap(c => answers.get(c.key)!.hidden ?? []));
  if (why) { doubtful(pand, why); continue; }
  const read = streetFront(lenM, withStreetDoor(parts.openings, stairs, lenM, parts.garages), streetBalconies(cuts, answers), stairs, parts.garages);
  fronts.set(pand, { wall, text: formatReadStreet(read).replace('@0', '') });
}
console.log(`${fronts.size} fronts read; not used:`, tally);

const table: StreetFronts = { designs: [], pands: {} }, designs = new Map<string, number>(), counts = { stairs: 0, balconies: 0 };
const design = (text: string) => designs.get(text) ?? (designs.set(text, table.designs.push(text) - 1), designs.get(text)!);
const same: number[] = [];
for (const block of blocks.values()) {
  const reads = [...block.keys()].flatMap(id => fronts.get(id)?.wall ?? []), all = [...block.values()].flat();
  if (!reads.length) continue;
  for (const { wall, read, mirrored } of streetTwins(reads, block)) {
    const { text } = fronts.get(read.id)!;
    table.pands[wall.id] = `${design(text)}@${wall.bearingDeg}${mirrored ? 'm' : ''}`;
    if (/ s\d/.test(text)) counts.stairs++;
    if (/ b[opOP]/.test(text)) counts.balconies++;
  }
  // How far two photographed flats of one size agree: what a flat without a photo may expect.
  for (const r of reads) {
    const [twin] = streetTwins(reads.filter(q => q.id !== r.id), new Map([[r.id, block.get(r.id)!]]));
    if (!twin) continue;
    const of = (id: string) => parseReadStreet(fronts.get(id)!.text.replace(' ', '@0 '))!, other = of(twin.read.id);
    same.push(agreement(of(r.id), isMirrored(twin.read, r, all) ? mirrorStreet(other) : other));
  }
}
console.log(`${Object.keys(table.pands).length} flats get a front, ${counts.balconies} with balconies, ${counts.stairs} with stair glass; ${same.length} read twins agree on ${Math.round(100 * same.reduce((s, v) => s + v, 0) / Math.max(1, same.length))} % of their openings`);
fs.writeFileSync(path.join(OUT, 'street-reads.json'), JSON.stringify({ fronts: Object.fromEntries([...fronts].map(([id, f]) => [id, f.text])), unsure }));
if (process.argv.includes('--publish')) {
  const file = path.resolve(import.meta.dirname, '../../public/data/extracts/amsterdam', READ_FRONTS_FILE), published: unknown = json(file);
  if (!isReadFrontsTable(published)) throw new Error(`${file} is not a read-fronts table`);
  published.streets = { designs: table.designs, pands: Object.fromEntries(Object.entries(table.pands).sort(([p], [q]) => (p < q ? -1 : 1))) };
  fs.writeFileSync(file, JSON.stringify(published));
  console.log(`published in ${file}`);
}
