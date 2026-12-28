/**
 * The street fronts of post-war flats read off photos, given to every flat of the same design close by, for the game
 * (postwarKit/readStreet.ts).
 *
 *   node --import tsx scripts/postwar-fronts/street-reads.ts [--publish]
 *
 * From artifacts/postwar-fronts/: street-walls-*.jsonl (street-walls-list.ts), street-photos-boxes-*.jsonl (the windows,
 * end-wall-model.py --photos) and flats/ (cuts.json: the photos; blocks.json: their year and height; set-*\/answers-agy.json: balconies and stair glass as Antigravity
 * read them). Fronts measured by eye (street-fronts.json) go first; street-ground.json tells garage doors and entrances from windows.
 * Writes street-reads.json there, `{fronts: {pand: text}, unsure: {pand: why}, served: {pand: flats that get its front}}`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { READ_FRONTS_FILE, isReadFrontsTable } from '../../src/canalRecall/houseLine/readFronts.ts';
import { formatReadStreet, mirrorStreet, parseReadStreet, type StreetFronts } from '../../src/canalRecall/postwarKit/readStreet.ts';
import { agreement, type FoundBox } from './endReads.ts';
import { doubt, fillRows, footHidden, groundParts, isEndWall, readGround, squeeze, squeezed, stairEntrance, streetBalconies, streetFront, streetOpenings, streetStairs, withoutCanopies, withStreetDoor, type CutAnswer, type StreetCut } from './streetPhoto.ts';
import { postwarStoreys } from '../../src/canalRecall/look/postwarWindows.ts';
import { frontWall, isMirrored, streetTwin } from './streetTwins.ts';
import type { StreetWall } from './street-walls-list.ts';

const OUT = path.resolve(import.meta.dirname, '../../artifacts/postwar-fronts');
const json = <T>(file: string) => JSON.parse(fs.readFileSync(file, 'utf8')) as T;
const lines = <T>(pattern: RegExp) => fs.readdirSync(OUT).filter(f => pattern.test(f)).sort().flatMap(f => fs.readFileSync(path.join(OUT, f), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l) as T));

const pands = new Map<string, StreetWall[]>();
for (const w of lines<StreetWall>(/^street-walls-\d+\.jsonl$/)) {
  const walls = pands.get(w.id) ?? [];
  // A building on two tiles is listed on each.
  if (walls.some(o => o.bearingDeg === w.bearingDeg && Math.hypot(o.left.x - w.left.x, o.left.y - w.left.y) < 0.1)) continue;
  walls.push(w); pands.set(w.id, walls);
}

const fronts = new Map<string, { wall: StreetWall; text: string; end?: boolean }>(), unsure: Record<string, string> = {}, tally: Record<string, number> = {};
const canopies: string[] = [];
const doubtful = (pand: string, why: string) => { unsure[pand] = why; tally[why] = (tally[why] ?? 0) + 1; };
for (const { pand, front } of json<{ fronts: { pand: string; front: string }[] }>(path.join(import.meta.dirname, 'street-fronts.json')).fronts) {
  const lenM = parseReadStreet(front.replace(' ', '@0 '))?.lenM, walls = pands.get(pand), wall = lenM && walls ? frontWall(walls, lenM) : null;
  if (!wall) throw new Error(`${pand}: no wall for its front`);
  fronts.set(pand, { wall, text: front });
}

type Cut = StreetCut & { of: string; a: { x: number; y: number }; b: { x: number; y: number } };
const flats = path.join(OUT, 'flats'), ground = json<{ garages: { pand: string; at: number; hex: string }[]; entrances: { pand: string; at: number }[] }>(path.join(import.meta.dirname, 'street-ground.json'));
const boxes = new Map(lines<{ id: string; boxes: FoundBox[] }>(/^street-photos(-\d+)?-boxes-\d+\.jsonl$/).map(b => [b.id, b.boxes])), answers = new Map<string, CutAnswer>();
for (const set of fs.readdirSync(flats).filter(f => fs.existsSync(path.join(flats, f, 'answers-agy.json')))) for (const [key, a] of Object.entries(json<Record<string, CutAnswer>>(path.join(flats, set, 'answers-agy.json')))) answers.set(key, a);
const photos = new Map<string, Cut[]>();
for (const cut of json<Cut[]>(path.join(flats, 'cuts.json'))) photos.set(cut.of, [...(photos.get(cut.of) ?? []), cut]);
/** Looked at by eye: next to nothing of the front shows, or the photo looks along a wall that is not the drawn one. */
const UNUSABLE = new Map([['0363100012105902', 'behind trees'], ['0363100012110533', 'behind trees'], ['0363100012140255', 'behind trees'], ['0363100012111237', 'a wall seen aslant']]);
/** The photographed wall is the drawn one when their middles are this close (m). */
const SAME_PLACE_M = 1.5, FRONT_MIN_M = 5;
const facts = json<Record<string, { block: string; year: number; heightM: number }>>(path.join(flats, 'blocks.json'));
for (const [pand, cuts] of photos) {
  if (fronts.has(pand)) continue;
  const bad = UNUSABLE.get(pand);
  if (bad) { doubtful(pand, bad); continue; }
  if (!cuts.every(c => answers.has(c.key))) { doubtful(pand, 'balconies not read'); continue; }
  const { a, b, front: lenM } = cuts[0], x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
  const off = (w: StreetWall) => Math.hypot((w.left.x + w.right.x) / 2 - x, (w.left.y + w.right.y) / 2 - y);
  const own = (pands.get(pand) ?? []).filter(w => off(w) < SAME_PLACE_M && Math.abs(w.lenM - lenM) < 0.7).sort((p, q) => off(p) - off(q))[0];
  // A flat the game draws otherwise (a shop below, a front in steps) still shows what its neighbours look like.
  const wall = own ?? (facts[pand] && lenM >= FRONT_MIN_M ? { id: pand, block: facts[pand].block, year: facts[pand].year, storeys: postwarStoreys(facts[pand].heightM), left: a, right: b, lenM, topM: facts[pand].heightM, bearingDeg: 0, streetM: null } : null);
  if (!wall) { doubtful(pand, 'a wall too narrow for a front'); continue; }
  const seen = streetOpenings(cuts, key => boxes.get(key));
  if (typeof seen === 'string') { doubtful(pand, seen); continue; }
  const stairs = streetStairs(cuts, answers), mine = (l: { pand: string }) => l.pand === pand;
  const sides = cuts.map(c => answers.get(c.key)!.side);
  if (sides.includes('covered')) { doubtful(pand, 'covered'); continue; }
  const low = readGround(fillRows(seen), cuts, answers), parts = low ?? groundParts(fillRows(seen), { garages: ground.garages.filter(mine), entrances: ground.entrances.filter(mine) });
  const why = doubt(parts.openings, wall.topM, cuts.flatMap(c => answers.get(c.key)!.hidden ?? []));
  if (why) { doubtful(pand, why); continue; }
  const k = squeeze(parts.openings, wall.topM);
  if (k === null) { doubtful(pand, 'lower in the game'); continue; }
  const found = streetBalconies(cuts, answers), balconies = low ? withoutCanopies(found, low.openings) : found, end = sides.some(q => q === 'end' || q === 'back') || isEndWall(parts.openings, balconies, lenM);
  if (balconies.length < found.length) canopies.push(pand);
  // Homes on both sides of a stair have more than this.
  if (stairs.length && isEndWall(parts.openings, balconies, lenM)) { doubtful(pand, 'windows missed'); continue; }
  // Where doors were read, one more is only given to a front whose foot is hidden: raised doors and blank walls are real.
  const settled = !!low && cuts.some(c => answers.get(c.key)!.doors!.length) || !!low && !footHidden(cuts.flatMap(c => answers.get(c.key)!.hidden ?? []));
  const openings = low ? parts.openings : stairEntrance(parts.openings, stairs), read = streetFront(lenM, end ? parts.openings : settled ? openings : withStreetDoor(openings, stairs, lenM, parts.garages), balconies, stairs, parts.garages);
  const text = formatReadStreet(squeezed(read, k));
  if (!parseReadStreet(text)) { doubtful(pand, 'nothing that can be drawn'); continue; }
  fronts.set(pand, { wall, text: text.replace('@0', ''), end });
}
console.log(`${fronts.size} fronts read, ${[...fronts.values()].filter(f => f.end).length} of them end walls; not used:`, tally);
if (canopies.length) console.log(`${canopies.length} fronts with a canopy that was read as a balcony: ${canopies.slice(0, 12).join(' ')}`);

const table: StreetFronts = { designs: [], pands: {} }, designs = new Map<string, number>(), counts = { stairs: 0, balconies: 0 };
const design = (text: string) => designs.get(text) ?? (designs.set(text, table.designs.push(text) - 1), designs.get(text)!);
// An end wall or a garden side is one flat's own: a flat like it elsewhere may have its front there.
const same: number[] = [], reads = [...fronts.values()].filter(f => !f.end).map(f => f.wall), all = [...pands.values()].flat();
const hand = (read: StreetWall, wall: StreetWall) => { const near = all.filter(w => Math.hypot(w.left.x - wall.left.x, w.left.y - wall.left.y) < 80 || Math.hypot(w.left.x - read.left.x, w.left.y - read.left.y) < 80); return isMirrored(read, wall, near); };
const served: Record<string, number> = {};
const parsed = (id: string) => parseReadStreet(fronts.get(id)!.text.replace(' ', '@0 '))!;
for (const [id, walls] of pands) {
  const own = fronts.get(id)?.wall, twin = streetTwin(walls, reads), flipped = !!twin && hand(twin.read, twin.wall);
  // How far two photographed flats of one design agree: what a flat without a photo may expect.
  if (own && twin && twin.wall.bearingDeg === own.bearingDeg) { const other = parsed(twin.read.id); same.push(agreement(parsed(id), flipped ? mirrorStreet(other) : other)); }
  const wall = own?.streetM !== null && own ? own : twin?.wall;
  if (!wall) continue;
  const mine = wall === own, text = fronts.get(mine ? id : twin!.read.id)!.text;
  table.pands[id] = `${design(text)}@${wall.bearingDeg}${!mine && flipped ? 'm' : ''}`;
  const from = mine ? id : twin!.read.id; served[from] = (served[from] ?? 0) + 1;
  if (/ s\d/.test(text)) counts.stairs++;
  if (/ b[opOP]/.test(text)) counts.balconies++;
}
console.log(`${Object.keys(table.pands).length} flats get a front, ${counts.balconies} with balconies, ${counts.stairs} with stair glass; ${same.length} read twins agree on ${Math.round(100 * same.reduce((s, v) => s + v, 0) / Math.max(1, same.length))} % of their openings`);
fs.writeFileSync(path.join(OUT, 'street-reads.json'), JSON.stringify({ fronts: Object.fromEntries([...fronts].map(([id, f]) => [id, f.text])), unsure, served }));
if (process.argv.includes('--publish')) {
  const file = path.resolve(import.meta.dirname, '../../public/data/extracts/amsterdam', READ_FRONTS_FILE), published: unknown = json(file);
  if (!isReadFrontsTable(published)) throw new Error(`${file} is not a read-fronts table`);
  published.streets = { designs: table.designs, pands: Object.fromEntries(Object.entries(table.pands).sort(([p], [q]) => (p < q ? -1 : 1))) };
  fs.writeFileSync(file, JSON.stringify(published));
  console.log(`published in ${file}`);
}
