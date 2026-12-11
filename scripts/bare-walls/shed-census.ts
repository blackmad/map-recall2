/**
 * Lane bare-walls: city-wide counts for the small-pand rules (gardenSheds.ts), from the building tiles (raw properties,
 * footprint area, eaves = eavesOf). The 6 m street test uses the shell's street grids (scripts/world/shellBake.ts);
 * the browser's chunk streets may differ slightly.
 *   node --import tsx scripts/bare-walls/shed-census.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { eavesOf, ringAreaM2, SHED_MAX_AREA_M2, SHED_MAX_EAVES_M, streetWithin } from '../../src/canalRecall/gardenSheds.ts';
import { ORIGIN } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { shellStreetGrids } from '../world/shellBake.ts';
const grids = shellStreetGrids(process.cwd()), kx = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), ky = 110_540;
let tallSheds = 0;

const root = 'public/data/extracts/amsterdam/building-tiles/14';
let total = 0, smallTall = 0, kioskSized = 0;
const tallRows: string[] = [];
for (const x of fs.readdirSync(root)) for (const f of fs.readdirSync(path.join(root, x))) {
  for (const ft of JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root, x, f))).toString()).features) {
    total++;
    const g = ft.geometry, ring = g?.type === 'Polygon' ? g.coordinates[0] : g?.type === 'MultiPolygon' ? g.coordinates[0][0] : null;
    if (!ring || Number(ft.properties.minHeight) > 0.5) continue;
    const a = ringAreaM2(ring), e = eavesOf(ft.properties) ?? 0;
    if (a < SHED_MAX_AREA_M2 && e > SHED_MAX_EAVES_M) { smallTall++; if (!grids.some(g => streetWithin(ring.map(([lng, lat]: number[]) => [(lng - ORIGIN.lng) * kx, (lat - ORIGIN.lat) * ky] as [number, number]), g))) tallSheds++; if (tallRows.length < 12) tallRows.push(`${ft.properties.id} ${a.toFixed(0)}m2 ${e.toFixed(1)}m`); }
    if (a < 25 && e > 0 && e < 4) kioskSized++;
  }
}
console.log(JSON.stringify({ total, smallUnder25m2TallerThan4_5m: smallTall, ofThoseAwayFromStreets_drawnAsSheds: tallSheds, under25m2Under4m: kioskSized, sample: tallRows }, null, 1));
