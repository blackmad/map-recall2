// Census of street-furniture overlaps and what streetFurniture/clearance.ts moves (lane street-leftovers-20261211):
//   npx tsx scripts/street-furniture/clearance-census.ts
// Every published tile, as the ride places it (alignContainerRows + instancesOf), one tile at a time as the ride does.
// 2026-12-11: 444 tiles, 136,037 instances; 165 duplicates dropped (162 lamp poles, 3 lanterns), 177 rack hoops moved
// clear, 361 overlapping pairs found, 97 of them fixed against fixed (a lamp on a container plate: left as mapped).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { alignContainerRows, instancesOf, type FurnitureInstance } from '../../src/canalRecall/streetFurniture/placement.ts';
import { clearFurniture, type ClearanceStats } from '../../src/canalRecall/streetFurniture/clearance.ts';

const DIR = 'public/data/extracts/amsterdam/street-furniture/tiles';
const total: ClearanceStats = { overlaps: 0, moved: 0, fixedPairs: 0, duplicates: 0 };
let instances = 0, tiles = 0;
const byModel: Record<string, number> = {};
for (const f of readdirSync(DIR).filter(f => f.endsWith('.json.gz')).sort()) {
  const data = JSON.parse(gunzipSync(readFileSync(join(DIR, f))).toString());
  const list: FurnitureInstance[] = [];
  for (const r of alignContainerRows(data.items)) for (const i of instancesOf(r)) list.push(i);
  const before = list, after = clearFurniture(list, total);
  const kept = new Set(after); for (const a of after) if (!before.includes(a)) byModel[a.model] = (byModel[a.model] ?? 0) + 1;
  for (const b of before) if (!kept.has(b) && !after.some(a => a.id === b.id)) byModel[`${b.model} dropped`] = (byModel[`${b.model} dropped`] ?? 0) + 1;
  instances += list.length; tiles++;
}
console.log(JSON.stringify({ tiles, instances, ...total, movedByModel: byModel }));
