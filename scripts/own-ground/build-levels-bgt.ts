// levels-bgt-v1 (levels step 1, lane levels-step1-20261218): the BGT surfaces the vertical-level cross-check needs that
// the published extracts throw away, per A10-ring own-ground cell. A tooling layer the default game never reads.
//
//   below  wegdeel with relatieve_hoogteligging < 0 (roads-v1, build-bgt-roads.ts, drops them: tunnel roads and the
//          rail beds in the metro and the IJ/Coen tunnels)
//   decks  overbruggingsdeel (the bridge-deck parts: dek, landhoofd, pijler, ...), any hoogteligging; no extract had them
//
//   npx tsx scripts/own-ground/fetch-bgt-roads.ts --collection overbruggingsdeel --ring   # the decks' raw cache
//   npx tsx scripts/own-ground/build-levels-bgt.ts [--wegdeel-dir <raw cells dir>]
//   # staged: artifacts/own-ground/staging/levels-bgt-v1/{cells/<key>.json.gz, cells.json, report.json}
//
// A polygon belongs to the cell of its outer ring's bbox centre (the raw cells are padded 30 m, so one polygon is in
// up to four files). Rings are [lng, lat] at 1e-7°. Source: BGT, Kadaster via PDOK OGC API, CC0 1.0.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { cellKey, lngLatToLocal } from '../../src/canalRecall/elevation/elevationData.ts';
import { cachePathOf, type RawRoadsCell } from './fetch-bgt-roads.ts';
import { elevationIndex } from './game-cells.ts';
import { ringCells } from './levels/ringCells.ts';

export const LEVELS_BGT_EXTRACT = 'levels-bgt-v1';
/** One BGT polygon: lokaal_id, relatieve hoogteligging, functie (wegdeel) or `type/bridge type` (overbruggingsdeel), rings. */
export interface LevelsBgtPoly { id: string; h: number; f: string; r: [number, number][][] }
export interface LevelsBgtCell { version: 1; key: string; below: LevelsBgtPoly[]; decks: LevelsBgtPoly[] }

const argOf = (k: string) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : undefined; };
const WEGDEEL_DIR = argOf('--wegdeel-dir') ?? '/Users/blackmad/Code/map-recall2-source-data/datasets/bgt-roads-20261016/cells';
const OUT = `artifacts/own-ground/staging/${LEVELS_BGT_EXTRACT}`;
const KX = 111320 * Math.cos((52.37 * Math.PI) / 180), KY = 110540;

const ringArea = (r: readonly [number, number][]) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] * r[i][1] - r[i][0] * r[j][1]) * KX * KY; return Math.abs(a / 2); };
const polyArea = (rings: readonly [number, number][][]) => ringArea(rings[0]) - rings.slice(1).reduce((s, h) => s + ringArea(h), 0);

function readRaw(file: string): RawRoadsCell | null { return existsSync(file) ? JSON.parse(gunzipSync(readFileSync(file)).toString()) as RawRoadsCell : null; }

function main(): void {
  const index = elevationIndex(), ring = ringCells();
  const cellOf = (rings: [number, number][][]) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [lng, lat] of rings[0]) { x0 = Math.min(x0, lng); x1 = Math.max(x1, lng); y0 = Math.min(y0, lat); y1 = Math.max(y1, lat); }
    const [x, y] = lngLatToLocal(index, (x0 + x1) / 2, (y0 + y1) / 2);
    return cellKey(Math.floor(x / index.cellSizeM), Math.floor(y / index.cellSizeM));
  };
  const cells = new Map<string, LevelsBgtCell>(ring.map(k => [k, { version: 1, key: k, below: [], decks: [] }]));
  const tally: Record<string, { n: number; m2: number }> = {};
  const add = (kind: 'below' | 'decks', label: string, p: LevelsBgtPoly) => {
    const c = cells.get(cellOf(p.r)); if (!c) return false;
    c[kind].push(p);
    const t = (tally[`${kind}:${label}`] ??= { n: 0, m2: 0 }); t.n++; t.m2 += polyArea(p.r);
    return true;
  };
  const seen = new Set<string>();
  let missingWegdeel = 0, missingDecks = 0;
  for (const key of ring) {
    const weg = readRaw(join(WEGDEEL_DIR, `${key}.json.gz`));
    if (!weg) missingWegdeel++;
    for (const f of weg?.features ?? []) {
      if (f.eind || (f.status && f.status !== 'bestaand') || f.h >= 0) continue;
      for (const [i, g] of f.g.entries()) { const id = `${f.id}#${i}`; if (seen.has(id)) continue; if (add('below', `h${f.h}:${f.functie}`, { id: f.id, h: f.h, f: f.functie, r: g })) seen.add(id); }
    }
    const ob = readRaw(cachePathOf(key, 'overbruggingsdeel'));
    if (!ob) missingDecks++;
    for (const f of ob?.features ?? []) {
      if (f.eind || (f.status && f.status !== 'bestaand')) continue;
      for (const [i, g] of f.g.entries()) { const id = `${f.id}#${i}`; if (seen.has(id)) continue; if (add('decks', `h${f.h}:${f.functie.split('/')[0]}`, { id: f.id, h: f.h, f: f.functie, r: g })) seen.add(id); }
    }
  }
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(join(OUT, 'cells'), { recursive: true });
  let bytes = 0;
  const written: string[] = [];
  for (const [key, c] of [...cells].sort()) {
    if (!c.below.length && !c.decks.length) continue;
    const gz = gzipSync(JSON.stringify(c), { level: 9 });
    bytes += gz.byteLength; written.push(key);
    writeFileSync(join(OUT, 'cells', `${key}.json.gz`), gz);
  }
  writeFileSync(join(OUT, 'cells.json'), JSON.stringify({ version: 1, cells: written, source: 'BGT wegdeel (2026-10-16 archive) and overbruggingsdeel (PDOK OGC API) per ring cell', attribution: 'BGT, Kadaster via PDOK (CC0 1.0)' }));
  const report = {
    ringCells: ring.length, cells: written.length, bytesGz: bytes, missingWegdeel, missingDecks,
    before: { note: 'published extracts: roads-v1 keeps wegdeel at h >= 0 only; no extract carries overbruggingsdeel', below: 0, decks: 0 },
    after: Object.fromEntries(Object.entries(tally).sort().map(([k, v]) => [k, { n: v.n, m2: Math.round(v.m2) }])),
  };
  writeFileSync(join(OUT, 'report.json'), JSON.stringify(report, null, 1));
  console.log(JSON.stringify(report, null, 1));
}

if (process.argv[1]?.endsWith('build-levels-bgt.ts')) main();
