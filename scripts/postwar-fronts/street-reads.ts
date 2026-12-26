/**
 * The street fronts of post-war flats read off photos (street-fronts.json), given to every flat of the same block and size
 * (street-walls-list.ts), for the game (postwarKit/readStreet.ts).
 *
 *   node --import tsx scripts/postwar-fronts/street-reads.ts [--publish]
 */
import fs from 'node:fs';
import path from 'node:path';
import { READ_FRONTS_FILE, isReadFrontsTable } from '../../src/canalRecall/houseLine/readFronts.ts';
import { parseReadStreet, type StreetFronts } from '../../src/canalRecall/postwarKit/readStreet.ts';
import { frontWall, streetTwins } from './streetTwins.ts';
import type { StreetWall } from './street-walls-list.ts';

const OUT = path.resolve(import.meta.dirname, '../../artifacts/postwar-fronts');
const read = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'street-fronts.json'), 'utf8')) as { fronts: { pand: string; front: string }[] };
const pands = new Map<string, StreetWall[]>(), blocks = new Map<string, Map<string, StreetWall[]>>();
for (const file of fs.readdirSync(OUT).filter(f => /^street-walls-\d+\.jsonl$/.test(f)).sort()) for (const line of fs.readFileSync(path.join(OUT, file), 'utf8').split('\n').filter(Boolean)) {
  const w = JSON.parse(line) as StreetWall, walls = pands.get(w.id) ?? [];
  // A building on two tiles is listed on each.
  if (walls.some(o => o.bearingDeg === w.bearingDeg && Math.hypot(o.left.x - w.left.x, o.left.y - w.left.y) < 0.1)) continue;
  walls.push(w); pands.set(w.id, walls);
  const block = blocks.get(w.block) ?? new Map<string, StreetWall[]>(); block.set(w.id, walls); blocks.set(w.block, block);
}
const table: StreetFronts = { designs: [], pands: {} };
for (const { pand, front } of read.fronts) {
  const lenM = parseReadStreet(front.replace(' ', '@0 '))?.lenM, walls = pands.get(pand), wall = lenM && walls ? frontWall(walls, lenM) : null;
  if (!wall) { console.error(`${pand}: no wall for its front`); process.exitCode = 1; continue; }
  const n = table.designs.push(front) - 1;
  let given = 0;
  for (const { wall: w, mirrored } of streetTwins(wall, blocks.get(wall.block)!)) if (!table.pands[w.id] || w.id === pand) { table.pands[w.id] = `${n}@${w.bearingDeg}${mirrored ? 'm' : ''}`; given++; }
  console.log(`${pand}: ${given} flats`);
}
if (process.argv.includes('--publish')) {
  const file = path.resolve(import.meta.dirname, '../../public/data/extracts/amsterdam', READ_FRONTS_FILE), fronts: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!isReadFrontsTable(fronts)) throw new Error(`${file} is not a read-fronts table`);
  fronts.streets = { designs: table.designs, pands: Object.fromEntries(Object.entries(table.pands).sort(([p], [q]) => (p < q ? -1 : 1))) };
  fs.writeFileSync(file, JSON.stringify(fronts));
  console.log(`published ${Object.keys(table.pands).length} flats in ${file}`);
}
