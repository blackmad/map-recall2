#!/usr/bin/env tsx
/**
 * Measures every hedge of planting-v1 in the national height survey (AHN, CC0, PDOK WCS) and writes its height back into
 * the cells. Run it after build-planting.ts. About 4 minutes; verdicts stay in .cache/hedges, so a stopped run goes on.
 *
 *   NODE_USE_ENV_PROXY=1 npx tsx scripts/planting/measure-hedges.ts
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync, inflateSync } from 'node:zlib';
import { lngLatToRd } from '../../src/canalRecall/facade/rdNew.ts';
import { fromLocal } from '../../src/canalRecall/ownGround/gameFrame.ts';
import { readGeoTiff, type Raster } from '../../src/canalRecall/ownGround/geotiff.ts';
import { inRings } from '../../src/canalRecall/ownGround/parks.ts';
import { hedgeDecimetres, hedgeHeight } from '../../src/canalRecall/planting/hedgeHeight.ts';
import { PLANT_KINDS, decodeArea, type EncodedArea, type PlantingCell, type Pt } from '../../src/canalRecall/planting/plantingData.ts';

const CELLS = 'public/data/extracts/amsterdam/planting-v1/cells', OUT = '.cache/hedges', RES = 0.5;
/** The ground beside a hedge: the middle of the terrain cells this many cells around. */
const AROUND = 5;
const HEDGE = PLANT_KINDS.indexOf('hedge');
type Box = [number, number, number, number];
const good = (v: number | undefined): v is number => v !== undefined && v > -20 && v < 400;
/** A hedge by where its outline starts, which build-planting.ts repeats. */
const idOf = (a: EncodedArea) => `${a[2][0]},${a[2][1]}`;

async function wcs(coverage: 'dsm_05m' | 'dtm_05m', box: Box): Promise<Raster> {
  const url = 'https://service.pdok.nl/rws/ahn/wcs/v1_0?' + new URLSearchParams({ SERVICE: 'WCS', VERSION: '1.0.0', REQUEST: 'GetCoverage', COVERAGE: coverage, CRS: 'EPSG:28992', BBOX: box.join(','), RESX: String(RES), RESY: String(RES), FORMAT: 'GEOTIFF' });
  for (let attempt = 0; ; attempt++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(90_000) });
      if (r.ok && (r.headers.get('content-type') ?? '').includes('tiff')) return readGeoTiff(new Uint8Array(await r.arrayBuffer()), b => inflateSync(b));
      throw new Error(`HTTP ${r.status}`);
    } catch (e) { if (attempt >= 4) throw e; await new Promise(res => setTimeout(res, 2000 * 2 ** attempt)); }
  }
}
function boxOf(rings: Pt[][]): Box {
  const b: Box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of rings[0]) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
  return b;
}

async function measure(areas: EncodedArea[]): Promise<Record<string, number | null>> {
  const hedges = areas.filter(a => a[0] === HEDGE).map(a => ({ id: idOf(a), rings: decodeArea(a).rings.map(r => r.map((p): Pt => { const o = lngLatToRd(fromLocal(p[0], p[1])); return [o.x, o.y]; })) }));
  const out: Record<string, number | null> = {};
  if (!hedges.length) return out;
  const all = boxOf([hedges.flatMap(h => h.rings[0])]), x0 = Math.floor(all[0]) - 4, y1 = Math.ceil(all[3]) + 4, box: Box = [x0, Math.floor(all[1]) - 4, Math.ceil(all[2]) + 4, y1];
  const [dsm, dtm] = await Promise.all([wcs('dsm_05m', box), wcs('dtm_05m', box)]), w = dsm.width, n = dsm.height;
  for (const h of hedges) {
    const b = boxOf(h.rings), above: number[] = [];
    for (let r = Math.floor((y1 - b[3]) / RES); r <= (y1 - b[1]) / RES; r++) for (let q = Math.floor((b[0] - x0) / RES); q <= (b[2] - x0) / RES; q++) {
      const top = dsm.data[r * w + q];
      if (!good(top) || !inRings(h.rings, x0 + (q + 0.5) * RES, y1 - (r + 0.5) * RES)) continue;
      const g: number[] = [];
      for (let a = Math.max(0, r - AROUND); a <= Math.min(n - 1, r + AROUND); a++) for (let c = Math.max(0, q - AROUND); c <= Math.min(w - 1, q + AROUND); c++) { const v = dtm.data[a * w + c]; if (good(v)) g.push(v); }
      if (g.length > 10) above.push(top - g.sort((s, t) => s - t)[g.length >> 1]);
    }
    out[h.id] = hedgeHeight(above);
  }
  return out;
}

mkdirSync(OUT, { recursive: true });
const files = readdirSync(CELLS).sort(), todo = files.slice(), read = (f: string) => JSON.parse(gunzipSync(readFileSync(`${CELLS}/${f}`)).toString()) as PlantingCell;
let failed = 0; const count = { hedges: 0, measured: 0, register: 0, unknown: 0 };
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let f = todo.shift(); f; f = todo.shift()) {
    const cell = read(f), memo = `${OUT}/${f.replace('.json.gz', '.json')}`;
    let got: Record<string, number | null>;
    try {
      got = existsSync(memo) ? JSON.parse(readFileSync(memo, 'utf8')) : await measure(cell.areas);
      writeFileSync(memo, JSON.stringify(got));
    } catch (e) { failed++; console.log(`${f}: ${(e as Error).message}`); continue; }
    let changed = false;
    for (const a of cell.areas) if (a[0] === HEDGE) {
      const m = got[idOf(a)] ?? null, dm = hedgeDecimetres(m, a[1]);
      count.hedges++; count[m !== null ? 'measured' : dm ? 'register' : 'unknown']++;
      if (dm !== a[1]) { a[1] = dm; changed = true; }
    }
    if (changed) writeFileSync(`${CELLS}/${f}`, gzipSync(JSON.stringify(cell), { level: 9 }));
  }
}));
console.log(count);
if (failed) { console.log(`${failed} cells failed; run again`); process.exitCode = 1; }
