// The table of petrol station roofs the game draws (src/canalRecall/fuelStations.ts): the outlines and looks in
// scripts/data/fuel-stations/canopies.json (its note says where they come from), their height from AHN, and the tile
// features they replace.
//
//   node --import tsx scripts/build-fuel-stations.ts            # check: the table is what the sources give (offline: heights are kept)
//   node --import tsx scripts/build-fuel-stations.ts --write    # measure the heights and write the table
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { ahnCellsForRings } from './lib/ahnFootprint.ts';
import { coveredShare, pandAreaM2 } from '../src/canalRecall/bagGaps.ts';
import { outlineRings, type OutlineFeature } from '../src/canalRecall/sharedOutlines.ts';
import { FUEL_STATIONS_FILE, LIVERIES, stationParts, type FuelStation, type FuelStationTable, type Pt } from '../src/canalRecall/fuelStations.ts';
import type { Ring } from '../src/canalRecall/landmarks/osmUnderModels.ts';

const ROOT = path.resolve(import.meta.dirname, '..'), EXTRACT = path.join(ROOT, 'public/data/extracts/amsterdam'), OUT = path.join(EXTRACT, FUEL_STATIONS_FILE);
const src = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/data/fuel-stations/canopies.json'), 'utf8')) as { stations: Array<{ id: string; bgt: string; name: string; look: string; ring: Pt[]; /** A landmark model draws this station, roof and all: no generated one. */ modelled?: string }> };
const write = process.argv.includes('--write'), old = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) as FuelStationTable : null;
const median = (v: number[]) => { const s = v.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };
const tileOf = ([lng, lat]: Pt) => { const n = 2 ** 14, r = (lat * Math.PI) / 180; return `${Math.floor(((lng + 180) / 360) * n)}/${Math.floor(((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2) * n)}`; };
/** A roof AHN did not see (built after the 2020 flight) or saw through gets the usual height. */
const USUAL_M = 5.1, LOW = 4, HIGH = 8;

const tiles: Record<string, FuelStation[]> = {}, problems: string[] = [];
let measured = 0;
const known = new Map(Object.values(old?.tiles ?? {}).flat().map(s => [s.id, s]));
for (const s of src.stations) {
  if (s.modelled) { console.log(`drawn by the model ${s.modelled}: ${s.name} ${s.id}`); continue; }
  const id = s.bgt.split('.').at(-1)!, tile = tileOf([s.ring.reduce((a, p) => a + p[0], 0) / s.ring.length, s.ring.reduce((a, p) => a + p[1], 0) / s.ring.length]);
  const file = path.join(EXTRACT, 'building-tiles/14', `${tile}.geojson.gz`);
  if (!fs.existsSync(file)) { console.log(`outside the city's tiles: ${s.name} ${s.id}`); continue; }
  if (!LIVERIES[s.look]) problems.push(`${s.name}: no look "${s.look}"`);
  let top = known.get(id)?.top;
  if (write || top === undefined) {
    const { roof, ground } = await ahnCellsForRings([[...s.ring, s.ring[0]] as unknown as Ring]), g = median(ground), high = roof.map(c => c[2] - g).filter(h => h > 3);
    const h = median(high), seen = high.length > roof.length * 0.5 && h >= LOW && h <= HIGH;
    if (seen) measured++;
    top = seen ? +h.toFixed(2) : USUAL_M;
    console.log(`${s.name || s.id}: ${seen ? `${top} m` : `not in AHN (${Number.isFinite(h) ? h.toFixed(1) : '-'} m over ${high.length}/${roof.length} cells), ${USUAL_M} m`}`);
  }
  const features = (JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString()) as { features: OutlineFeature[] }).features, ring = [...s.ring, s.ring[0]] as unknown as Ring;
  // The same roof already in the tiles, as OSM's slab or as a register pand drawn as a closed block.
  const replaces = features.filter(f => { const r = outlineRings(f.geometry); return pandAreaM2(r) < 1.6 * pandAreaM2([ring]) && coveredShare(r, [ring]) > 0.8 && coveredShare([ring], r) > 0.6; }).map(f => String(f.properties.id));
  const kx = 111_320 * Math.cos((s.ring[0][1] * Math.PI) / 180), parts = stationParts(s.ring.map(p => [(p[0] - s.ring[0][0]) * kx, (p[1] - s.ring[0][1]) * 111_320] as Pt), top, s.look);
  if (!parts.some(p => p.kind === 'post')) problems.push(`${s.name} ${s.id}: a roof without posts`);
  (tiles[tile] ??= []).push({ id, look: s.look, ring: s.ring, top, ...(replaces.length ? { replaces } : {}) });
}
const table: FuelStationTable = { version: 1, source: 'Outlines: BGT (CC0). Stations: OpenStreetMap (ODbL). Heights: AHN4 (CC0). Looks: read from the city street panoramas.', tiles: Object.fromEntries(Object.entries(tiles).sort()) };
const text = `${JSON.stringify(table)}\n`, all = Object.values(tiles).flat();
if (write) fs.writeFileSync(OUT, text); else if (!old || fs.readFileSync(OUT, 'utf8') !== text) problems.push(`${FUEL_STATIONS_FILE} is not what the sources give: run --write`);
console.log(`${all.length} petrol station roofs on ${Object.keys(tiles).length} tiles${write ? `, ${measured} heights measured` : ''}; ${all.filter(s => s.replaces).length} replace a feature`);
for (const p of problems) console.log(`FAIL ${p}`);
if (problems.length) process.exitCode = 1;
