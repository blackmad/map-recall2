// rail-levels-v1 (levels step 1, lane levels-step1-20261218): every railway way inside the A10 ring with its id and
// the tags that order it vertically, from the archived OSM extract (no network). A tooling layer the default game
// never reads: rail-v1 (build-rail-tracks.ts) keeps only a bridge yes/no per track and drops tunnels, underground and
// covered track, and keeps no way ids, so the levels audit (scripts/own-ground/levels-audit.ts) could not order rail.
// rail-v1 and its builder are untouched: the drawing is byte-identical.
//
//   npx tsx scripts/own-ground/build-rail-levels.ts [--pbf .cache/osm-source/Amsterdam.osm.pbf]
//   # staged: artifacts/own-ground/staging/rail-levels-v1/{cells/<key>.json.gz, cells.json, report.json}
//
// Per cell: { version, key, ways: [{ id, tags, g: [[lng, lat], ...] }] }; a way goes to every ring cell its 25 m
// samples touch (as rail-v1 does). Kept tags: KEPT_RAIL_LEVEL_TAGS (and their `:` subkeys, so bridge:structure).
// The report compares rail-v1's ring cells (before) with these (after), per kind and vertical class, in ways and km.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { cellKey, lngLatToLocal } from '../../src/canalRecall/elevation/elevationData.ts';
import { decodeRail, RAIL_EXTRACT, railOf, type RailCell } from '../../src/canalRecall/ownGround/railTracks.ts';
import { elevationIndex } from './game-cells.ts';
import { ringCells } from './levels/ringCells.ts';

export const RAIL_LEVELS_EXTRACT = 'rail-levels-v1';
export const KEPT_RAIL_LEVEL_TAGS = ['railway', 'service', 'usage', 'name', 'bridge', 'tunnel', 'layer', 'covered', 'location', 'level', 'embankment', 'cutting'];
export interface RailLevelsWay { id: number; tags: Record<string, string>; g: [number, number][] }
export interface RailLevelsCell { version: 1; key: string; ways: RailLevelsWay[] }

const argOf = (k: string) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : undefined; };
const PBF = argOf('--pbf') ?? '.cache/osm-source/Amsterdam.osm.pbf';
const OUT = `artifacts/own-ground/staging/${RAIL_LEVELS_EXTRACT}`;
const ROOT = 'public/data/extracts/amsterdam';
const KX = 111320 * Math.cos((52.37 * Math.PI) / 180), KY = 110540;
const lenLL = (g: readonly [number, number][]) => g.slice(1).reduce((s, p, i) => s + Math.hypot((p[0] - g[i][0]) * KX, (p[1] - g[i][1]) * KY), 0);

/** The vertical class the report counts: tunnel (tunnel, underground, layer < 0 off a bridge), bridge, covered, ground. */
export function railVerticalClass(t: Record<string, string>): 'tunnel' | 'bridge' | 'covered' | 'ground' {
  const bridge = !!t.bridge && t.bridge !== 'no';
  if ((t.tunnel && t.tunnel !== 'no') || t.location === 'underground' || (!bridge && Number(t.layer ?? 0) < 0)) return 'tunnel';
  if (bridge) return 'bridge';
  if (t.covered && t.covered !== 'no') return 'covered';
  return 'ground';
}

async function main(): Promise<void> {
  if (!existsSync(PBF)) throw new Error(`no OSM extract at ${PBF}`);
  const work = join(tmpdir(), `rail-levels-${process.pid}`);
  mkdirSync(work, { recursive: true });
  const filtered = join(work, 'rail.osm.pbf'), seq = join(work, 'rail.geojsonseq');
  execFileSync('osmium', ['tags-filter', '--overwrite', '-o', filtered, PBF, 'w/railway=rail,light_rail,subway,narrow_gauge,tram']);
  execFileSync('osmium', ['export', '--overwrite', '-a', 'id', '-f', 'geojsonseq', '-x', 'print_record_separator=false', '-o', seq, filtered]);
  const index = elevationIndex(), ring = new Set(ringCells());
  const cellOf = (lng: number, lat: number) => { const [x, y] = lngLatToLocal(index, lng, lat); return cellKey(Math.floor(x / index.cellSizeM), Math.floor(y / index.cellSizeM)); };
  const byCell = new Map<string, RailLevelsWay[]>();
  const after: Record<string, { ways: number; km: number }> = {};
  let bridgeStructure = 0;
  const keptBefore: Record<string, { ways: number; km: number }> = {};
  for (const line of readFileSync(seq, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const f = JSON.parse(line) as { geometry: { type: string; coordinates: [number, number][] }; properties: Record<string, string> & { '@id'?: number } };
    if (f.geometry?.type !== 'LineString') continue;
    const tags: Record<string, string> = {};
    for (const [k, v] of Object.entries(f.properties)) if (KEPT_RAIL_LEVEL_TAGS.some(p => k === p || k.startsWith(`${p}:`))) tags[k] = String(v);
    const g = f.geometry.coordinates.map(([lng, lat]) => [Math.round(lng * 1e7) / 1e7, Math.round(lat * 1e7) / 1e7] as [number, number]);
    const way: RailLevelsWay = { id: Number(f.properties['@id']), tags, g };
    const keys = new Set<string>();
    for (let i = 0; i + 1 < g.length; i++) {
      const [a, b] = [g[i], g[i + 1]], n = Math.max(1, Math.ceil(Math.hypot((b[0] - a[0]) * KX, (b[1] - a[1]) * KY) / 25));
      for (let k = 0; k <= n; k++) keys.add(cellOf(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n));
    }
    let inside = false;
    for (const key of keys) if (ring.has(key)) { (byCell.get(key) ?? byCell.set(key, []).get(key)!).push(way); inside = true; }
    if (!inside) continue;
    const label = `${tags.railway}:${railVerticalClass(tags)}`;
    const e = (after[label] ??= { ways: 0, km: 0 }); e.ways++; e.km += lenLL(g) / 1000;
    if (tags['bridge:structure']) bridgeStructure++;
    // What rail-v1's rule (railTracks.ts railOf) keeps of the same way: the per-way before (its tram on-street dedupe aside).
    const kept = railOf(tags);
    if (kept) { const b = (keptBefore[`${tags.railway}:${kept.bridge ? 'bridge' : 'ground'}`] ??= { ways: 0, km: 0 }); b.ways++; b.km += lenLL(g) / 1000; }
  }
  // Before: rail-v1's own tracks in the same cells (a way spanning cells is in each; counted per cell, as rail-v1 stores it).
  const before: Record<string, { ways: number; km: number }> = {};
  for (const key of ring) {
    const file = join(ROOT, RAIL_EXTRACT, 'cells', `${key}.json.gz`);
    if (!existsSync(file)) continue;
    for (const w of decodeRail(JSON.parse(gunzipSync(readFileSync(file)).toString()) as RailCell)) {
      const label = `${w.kind}:${w.bridge ? 'bridge' : 'ground'}`;
      const e = (before[label] ??= { ways: 0, km: 0 }); e.ways++; e.km += w.points.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - w.points[i][0], p[1] - w.points[i][1]), 0) / 1000;
    }
  }
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(join(OUT, 'cells'), { recursive: true });
  let bytes = 0;
  const cells = [...byCell.keys()].sort();
  for (const key of cells) {
    const cell: RailLevelsCell = { version: 1, key, ways: byCell.get(key)!.sort((a, b) => a.id - b.id) };
    const gz = gzipSync(JSON.stringify(cell), { level: 9 });
    bytes += gz.byteLength;
    writeFileSync(join(OUT, 'cells', `${key}.json.gz`), gz);
  }
  writeFileSync(join(OUT, 'cells.json'), JSON.stringify({ version: 1, cells, source: `OpenStreetMap ${PBF.split('/').pop()} (osmium tags-filter)`, attribution: '© OpenStreetMap contributors (ODbL)' }));
  const round = (o: Record<string, { ways: number; km: number }>) => Object.fromEntries(Object.entries(o).sort().map(([k, v]) => [k, { ways: v.ways, km: Math.round(v.km * 10) / 10 }]));
  const report = { ringCells: ring.size, cells: cells.length, bytesGz: bytes, bridgeStructure, before: { note: 'per way: what rail-v1 railOf keeps of the same ways (no ids, no layer, tunnels dropped; its tram on-street dedupe not applied)', ...round(keptBefore) }, publishedRailV1: { note: 'rail-v1 as published, per cell copy (a way in 2 cells counts twice)', ...round(before) }, after: { note: 'per way (once)', ...round(after) } };
  writeFileSync(join(OUT, 'report.json'), JSON.stringify(report, null, 1));
  console.log(JSON.stringify(report, null, 1));
  rmSync(work, { recursive: true, force: true });
}

if (process.argv[1]?.endsWith('build-rail-levels.ts')) main().catch(e => { console.error(e); process.exit(1); });
