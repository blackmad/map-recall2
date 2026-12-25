// Puts the outlines without a register number into the industrial table: a year for each and, for halls and offices, their
// kind (src/canalRecall/industrial/osmShapeRegister.ts), from scripts/data/osm-shape-register.json. Offline; rows already
// in the table stay, and running it twice gives the same file. After --publish: a world compile.
//   node --import tsx scripts/industrial/extend-from-osm-shapes.ts [--publish]
import type { HallLook } from '../../src/canalRecall/industrial/hallLook.js';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { multiPolygonAreaM2 } from '../../src/canalRecall/buildingPassages.ts';
import { INDUSTRIAL_FILE, type IndustrialTable } from '../../src/canalRecall/industrial/industrialTable.ts';
import { osmShapeId, osmShapeKind, type RegisterRow } from '../../src/canalRecall/industrial/osmShapeRegister.ts';

const ROOT = path.resolve(import.meta.dirname, '../..'), EXTRACT = path.join(ROOT, 'public/data/extracts/amsterdam'), TILES = path.join(EXTRACT, 'building-tiles/14');
const rows = (JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/data/osm-shape-register.json'), 'utf8')) as { shapes: Record<string, RegisterRow> }).shapes;
const table = JSON.parse(fs.readFileSync(path.join(EXTRACT, INDUSTRIAL_FILE), 'utf8')) as IndustrialTable;
const pieces = new Map<string, Array<{ id: string; heightM: number; minHeightM: number; areaM2: number }>>();
for (const f of (fs.readdirSync(TILES, { recursive: true }) as string[]).filter(n => n.endsWith('.geojson.gz'))) {
  for (const { properties: p, geometry: g } of JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(TILES, f))).toString()).features) {
    const shape = osmShapeId(p.id);
    if (!shape || !rows[shape]) continue;
    (pieces.get(shape) ?? pieces.set(shape, []).get(shape)!).push({ id: String(p.id), heightM: Number(p.height) || 0, minHeightM: Number(p.minHeight) || 0, areaM2: multiPolygonAreaM2(g.type === 'Polygon' ? [g.coordinates] : g.coordinates) });
  }
}
const ids = { ...table.ids }, years: Record<string, number> = {}, counts: Record<string, number> = {};
for (const [shape, all] of [...pieces].sort(([a], [b]) => (a < b ? -1 : 1))) {
  years[shape] = rows[shape].year;
  const kind = osmShapeKind(rows[shape], { areaM2: all.reduce((s, p) => s + p.areaM2, 0), heightM: Math.max(...all.map(p => p.heightM)), minHeightM: Math.min(...all.map(p => p.minHeightM)) });
  if (kind) for (const p of all) if (!table.ids[p.id]) { ids[p.id] = kind; counts[kind] = (counts[kind] ?? 0) + 1; }
}
const note = ' + scripts/industrial/extend-from-osm-shapes.ts: BAG WFS pand by place';
// Halls a street photo was read for (scripts/data/hall-looks.json) draw as halls, whatever the register calls them.
const looks = (JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/data/hall-looks.json'), 'utf8')) as { looks: Record<string, HallLook> }).looks;
for (const id of Object.keys(looks)) ids[id] = 'shed';
const next: IndustrialTable = { version: 1, source: table.source.includes(note) ? table.source : table.source + note, ids, years, looks };
const out = process.argv.includes('--publish') ? path.join(EXTRACT, INDUSTRIAL_FILE) : path.join(ROOT, 'artifacts/industrial/staging', INDUSTRIAL_FILE);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(next));
console.log(`${Object.keys(years).length} outlines with a year; added`, counts, 'wrote', path.relative(ROOT, out));
