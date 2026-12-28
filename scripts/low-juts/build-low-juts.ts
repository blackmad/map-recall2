// Which small street-side juts are low: public/data/extracts/amsterdam/low-juts.json, from the laser heights read-laser.ts wrote.
//
//   node --import tsx scripts/low-juts/build-low-juts.ts [--write]      then a world compile
//
// A 0.5 m laser cell over a metre-deep jut holds a bit of the wall behind it as well, so one low cell proves nothing. Read on
// 100 street photos (photos.ts, 2026-12-27): where 60 % of a jut's cells are under 3.4 m and under half the wall behind, 34 of
// 38 are porches, entrances, sheds or steps; under that a third are real bays.
import fs from 'node:fs';
import path from 'node:path';
import { rdToLngLat } from '../../src/canalRecall/rdCoordinates.ts';
import { LOW_JUTS_FILE, packLowJuts, type LowJut, type LowJutTable } from '../../src/canalRecall/lowJuts/table.ts';
import { EXTRACT, readGz } from './buildings.ts';

const LOW_M = 3.4, SHARE = 0.6, MIN_DEPTH_M = 0.8, SHALLOW_SHARE = 0.95, SHALLOW_M = 0.5, MIN_WALL_M = 4.5;
/** Under this the laser saw the pavement, a plant bed or a doorstep. */
const NOTHING_M = 1;
/** Front steps of an older house: not drawn as a block; its door has the steps the game draws at doors. */
const STEPS = { topM: 1.9, wideM: 3.2, deepM: 1.9, before: 1930 };
/** Low by the laser, but still raised with the house: cut off, a strip of 1.1 m stays beside a height step, too narrow for a window
 *  (check-bare-fronts.ts stepWalls, whose count may not rise). Listed in TODO "Low porches". */
const LEFT_ALONE = new Set(['0363100012253832']);

interface Row { id: string; polygon: number; from: number; corners: number; tile: string; widthM: number; depthM: number; outline: [number, number][]; cells: number[]; behindM: number | null }
const WORK = path.resolve(import.meta.dirname, '../../artifacts/low-juts'), rows = new Map<string, Row[]>();
let read = 0;
for (const name of fs.readdirSync(WORK).filter(n => /^laser-\d+\.jsonl$/.test(n)).sort()) for (const line of fs.readFileSync(path.join(WORK, name), 'utf8').split('\n')) {
  if (!line) continue;
  const r = JSON.parse(line) as Row;
  read++;
  if (LEFT_ALONE.has(r.id.replace('NL.IMBAG.Pand.', ''))) continue;
  if (r.cells.length < 2 || r.behindM === null || r.behindM < MIN_WALL_M) continue;
  const lim = Math.min(LOW_M, r.behindM / 2), share = r.cells.filter(c => c <= lim).length / r.cells.length;
  if (r.depthM >= MIN_DEPTH_M ? share >= SHARE : r.depthM >= SHALLOW_M && share >= SHALLOW_SHARE) (rows.get(r.tile) ?? rows.set(r.tile, []).get(r.tile)!).push(r);
}
const table: LowJutTable = { version: 1, source: 'AHN 0.5 m height raster (Rijkswaterstaat, CC0) over the BAG outlines', buildings: {} };
const count = { low: 0, off: 0, steps: 0 };
for (const [tile, list] of [...rows].sort(([a], [b]) => (a < b ? -1 : 1))) {
  const features = new Map((readGz(path.join(EXTRACT, 'building-tiles/14', `${tile}.geojson.gz`)).features as { properties: { id: string }; geometry: { type: string; coordinates: any } }[]).map(f => [f.properties.id, f]));
  const years = new Map((readGz(path.join(EXTRACT, 'bag-tiles/14', `${tile}.geojson.gz`)).features as { properties: { id: string; year?: number } }[]).map(f => [f.properties.id, Number(f.properties.year) || null]));
  for (const id of [...new Set(list.map(r => r.id))].sort()) {
    const f = features.get(id)!, polygons: number[][][][] = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates, year = years.get(id) ?? null;
    const juts = list.filter(r => r.id === id).map((r): LowJut => {
      const ring = polygons[r.polygon][0].slice(0, -1), low = r.cells.filter(c => c <= Math.min(LOW_M, r.behindM! / 2)), topM = low[low.length >> 1];
      const steps = topM >= NOTHING_M && topM <= STEPS.topM && year !== null && year < STEPS.before && r.widthM <= STEPS.wideM && r.depthM <= STEPS.deepM;
      count[topM < NOTHING_M ? 'off' : steps ? 'steps' : 'low']++;
      const ends = [r.outline[0], r.outline[r.outline.length - 1]].map(p => rdToLngLat(p[0], p[1]));
      return { heightM: topM < NOTHING_M || steps ? 0 : Math.round(topM * 10) / 10, outline: [ends[0], ...Array.from({ length: r.corners }, (_, k) => ring[(r.from + k) % ring.length]), ends[1]] };
    });
    table.buildings[id.replace('NL.IMBAG.Pand.', '')] = packLowJuts(juts, polygons[0][0][0]);
  }
}
console.log(`${read} juts read; ${count.low} low on ${Object.keys(table.buildings).length} buildings with ${count.steps} flights of steps and ${count.off} with nothing standing there`);
if (process.argv.includes('--write')) fs.writeFileSync(path.join(EXTRACT, LOW_JUTS_FILE), JSON.stringify({ ...table, buildings: Object.fromEntries(Object.entries(table.buildings).sort(([a], [b]) => (a < b ? -1 : 1))) }) + '\n');
