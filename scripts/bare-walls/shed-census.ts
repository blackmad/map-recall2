/**
 * Lane bare-walls: city-wide counts for the small-pand rules (gardenSheds.ts), from the building tiles (raw properties,
 * footprint area, eaves = eavesOf). Upper bounds: the shed rule also needs the pand to stand more than 6 m from a
 * street, which the chunk builder decides with its streets; this counts the size part only.
 *   node --import tsx scripts/bare-walls/shed-census.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { eavesOf, ringAreaM2, SHED_MAX_AREA_M2, SHED_MAX_EAVES_M } from '../../src/canalRecall/gardenSheds.ts';

const root = 'public/data/extracts/amsterdam/building-tiles/14';
let total = 0, smallTall = 0, kioskSized = 0;
const tallRows: string[] = [];
for (const x of fs.readdirSync(root)) for (const f of fs.readdirSync(path.join(root, x))) {
  for (const ft of JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root, x, f))).toString()).features) {
    total++;
    const g = ft.geometry, ring = g?.type === 'Polygon' ? g.coordinates[0] : g?.type === 'MultiPolygon' ? g.coordinates[0][0] : null;
    if (!ring || Number(ft.properties.minHeight) > 0.5) continue;
    const a = ringAreaM2(ring), e = eavesOf(ft.properties) ?? 0;
    if (a < SHED_MAX_AREA_M2 && e > SHED_MAX_EAVES_M) { smallTall++; if (tallRows.length < 12) tallRows.push(`${ft.properties.id} ${a.toFixed(0)}m2 ${e.toFixed(1)}m`); }
    if (a < 25 && e > 0 && e < 4) kioskSized++;
  }
}
console.log(JSON.stringify({ total, smallUnder25m2TallerThan4_5m: smallTall, under25m2Under4m: kioskSized, sample: tallRows }, null, 1));
