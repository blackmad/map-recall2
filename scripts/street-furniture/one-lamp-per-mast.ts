/**
 * Drops the doubled lamps of streetFurniture/parkLamps.ts from the two published extracts, in place. Run it after
 * scripts/own-ground/fetch-bgt-parks.ts or scripts/street-furniture/build.ts --publish; a second run changes nothing.
 *
 *   npx tsx scripts/street-furniture/one-lamp-per-mast.ts
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { toLocal } from '../../src/canalRecall/ownGround/gameFrame.ts';
import type { ParksCell } from '../../src/canalRecall/ownGround/parks.ts';
import type { FurnitureRecord } from '../../src/canalRecall/streetFurniture/extract.ts';
import { doubledLamps, type Point } from '../../src/canalRecall/streetFurniture/parkLamps.ts';

const R = 'public/data/extracts/amsterdam', PARKS = `${R}/parks-v1/cells`, FURNITURE = `${R}/street-furniture`;
const read = <T>(f: string): T => JSON.parse(gunzipSync(readFileSync(f)).toString()) as T;
const cells = readdirSync(PARKS).sort().map(f => ({ f: `${PARKS}/${f}`, data: read<ParksCell>(`${PARKS}/${f}`) }));
const tiles = readdirSync(`${FURNITURE}/tiles`).sort().map(f => ({ f: `${FURNITURE}/tiles/${f}`, data: read<{ items: FurnitureRecord[] }>(`${FURNITURE}/tiles/${f}`) }));
const park = cells.flatMap(c => c.data.points.filter(p => p.k === 'lamp').map(p => ({ c, p }))), street = tiles.flatMap(t => t.data.items.filter(i => i.kind === 'lamp').map(i => ({ t, i })));
const d = doubledLamps(park.map(({ p }) => [p.p[0] / 10, p.p[1] / 10] as Point), street.map(({ i }) => ({ p: toLocal(i.lng, i.lat) as Point, road: i.road })));

const goneP = new Set<unknown>([...d.park].map(i => park[i].p)), goneS = new Set<unknown>([...d.street].map(i => street[i].i));
for (const c of new Set([...d.park].map(i => park[i].c))) { c.data.points = c.data.points.filter(p => !goneP.has(p)); writeFileSync(c.f, gzipSync(JSON.stringify(c.data), { level: 9 })); }
const index = JSON.parse(readFileSync(`${FURNITURE}/index.json`, 'utf8')) as { total: number; counts: Record<string, Record<string, number>>; tiles: { key: string; count: number; bytes: number }[] };
for (const t of new Set([...d.street].map(i => street[i].t))) {
  for (const i of t.data.items) if (goneS.has(i)) { index.total--; index.counts.lamp[i.subtype as string]--; }
  t.data.items = t.data.items.filter(i => !goneS.has(i));
  const z = gzipSync(JSON.stringify(t.data), { level: 9 }), e = index.tiles.find(e => t.f.endsWith(`${e.key.replaceAll('/', '-')}.json.gz`))!;
  writeFileSync(t.f, z); e.count = t.data.items.length; e.bytes = z.length;
}
if (d.street.size) writeFileSync(`${FURNITURE}/index.json`, JSON.stringify(index, null, 2) + '\n');
console.log(`${d.park.size + d.street.size} doubled masts: ${d.street.size} street poles and ${d.park.size} park lamps dropped`);
