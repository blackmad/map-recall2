// Find the walls that close an alley between two houses, city-wide, and put them into ground-extras-v1.
//   node --import tsx scripts/own-ground/build-alley-gates.ts           find them, write alley-gates.json and the cells
//   node --import tsx scripts/own-ground/build-alley-gates.ts --cells   only put the list into the cells again
// Source: BGT scheiding (Kadaster, CC0 1.0), as archived for the plazas on 2026-11-10.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { cellKey, lngLatToLocal } from '../../src/canalRecall/elevation/elevationData.ts';
import { fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import type { GroundExtrasCell } from '../../src/canalRecall/ownGround/groundExtras.ts';
import { encodeLine } from '../../src/canalRecall/ownGround/parks.ts';
import type { Vec2 } from '../../src/canalRecall/ownGround/surface.ts';
import { ALLEY_GATES_FILE, closesAlley, readAlleyGates, Segments, type AlleyGate } from './alley-gates.ts';
import { elevationIndex } from './game-cells.ts';

const ROOT = 'public/data/extracts/amsterdam';
const gz = (f: string) => JSON.parse(gunzipSync(readFileSync(f)).toString('utf8'));
const local = ([lng, lat]: [number, number]): Vec2 => toLocal(lng, lat) as Vec2;

if (!process.argv.includes('--cells')) {
  const source = process.env.BGT_SCHEIDING_DIR || `${process.env.MAP_RECALL_SOURCE_DATA || '/Users/blackmad/Code/map-recall2-source-data'}/datasets/bgt-plazas-20261110/scheiding`;
  const houses = new Segments(), ways = new Segments(), seen = new Set<string>();
  for (const x of readdirSync(join(ROOT, 'building-tiles/14'))) for (const y of readdirSync(join(ROOT, 'building-tiles/14', x)).filter(f => f.endsWith('.geojson.gz'))) {
    for (const f of gz(join(ROOT, 'building-tiles/14', x, y)).features) {
      const id = String(f.properties.id);
      if (seen.has(id) || Number(f.properties.minHeight ?? 0) > 2) continue;
      seen.add(id);
      for (const poly of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) for (const ring of poly) { const r = ring.map(local); for (let i = 1; i < r.length; i++) houses.add(r[i - 1], r[i], id); }
    }
  }
  const paths = [...JSON.parse(readFileSync(join(ROOT, 'streets-routing.json'), 'utf8')), ...JSON.parse(readFileSync(join(ROOT, 'alleys-v1.json'), 'utf8')).ways] as { id: string; path: [number, number][] }[];
  for (const w of paths) { const r = w.path.map(([lat, lng]) => local([lng, lat])); for (let i = 1; i < r.length; i++) ways.add(r[i - 1], r[i], w.id); }
  const gates: AlleyGate[] = [], why: Record<string, number> = {}, done = new Set<string>();
  for (const f of readdirSync(source).filter(f => f.endsWith('.json.gz'))) for (const w of gz(join(source, f)).features as { id: string; type: string; h: number; lines: [number, number][][] }[]) {
    if (done.has(w.id) || w.h !== 0 || (w.type !== 'muur' && w.type !== 'hek')) continue;
    done.add(w.id);
    for (const l of w.lines) {
      const no = closesAlley(l.map(local), houses, ways);
      if (no) { why[no] = (why[no] ?? 0) + 1; continue; }
      gates.push({ id: w.id, k: w.type === 'muur' ? 'gate' : 'bars', line: [l[0], l[l.length - 1]] });
    }
  }
  gates.sort((a, b) => a.id < b.id ? -1 : 1);
  writeFileSync(ALLEY_GATES_FILE, `{"source":"BGT scheiding 2026-11-10 (Kadaster, CC0 1.0)","gates":[\n${gates.map(g => JSON.stringify(g)).join(',\n')}\n]}\n`);
  console.log(`${gates.length} closed alleys (${gates.filter(g => g.k === 'bars').length} with bars); not taken:`, why);
}

const index = elevationIndex(), byCell = new Map<string, GroundExtrasCell['lines']>();
for (const g of readAlleyGates()) {
  const l = g.line.map(local), [lng, lat] = fromLocal(l[0][0], l[0][1]), [x, y] = lngLatToLocal(index, lng, lat), key = cellKey(Math.floor(x / index.cellSizeM), Math.floor(y / index.cellSizeM));
  byCell.set(key, [...byCell.get(key) ?? [], { k: g.k, g: encodeLine(l), id: g.id }]);
}
const manifestFile = join(ROOT, 'ground-extras-v1/cells.json'), manifest = JSON.parse(readFileSync(manifestFile, 'utf8')) as { cells: string[] };
let changed = 0;
for (const key of new Set([...manifest.cells, ...byCell.keys()])) {
  const file = join(ROOT, 'ground-extras-v1/cells', `${key}.json.gz`);
  const cell: GroundExtrasCell = existsSync(file) ? gz(file) : { version: 1, key, areas: [], lines: [] }, before = JSON.stringify(cell);
  cell.lines = [...cell.lines.filter(l => l.k !== 'gate' && l.k !== 'bars'), ...byCell.get(key) ?? []].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  if (JSON.stringify(cell) === before) continue;
  writeFileSync(file, gzipSync(JSON.stringify(cell), { level: 9 })); changed++;
}
manifest.cells = [...new Set([...manifest.cells, ...byCell.keys()])].sort();
writeFileSync(manifestFile, JSON.stringify(manifest, null, 1));
console.log(`${changed} cells written`);
