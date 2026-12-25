#!/usr/bin/env tsx
/**
 * Measures every inventory tree's height and crown width in the national height survey (AHN DSM 0.5 m and DTM, CC0, from the
 * PDOK WCS) and keeps the verdicts in .cache/tree-crowns/<block>.json, one file per 500 m of the Dutch grid, so a stopped
 * run goes on where it was. The rasters themselves are not kept (4 GB for the city).
 *
 *   npx tsx scripts/trees/measure-crowns.ts [--block=119000,485000] [--jobs=4]     measure
 *   npx tsx scripts/trees/size-trees.ts                                            write the sizes into the tiles
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync, inflateSync } from 'node:zlib';
import { lngLatToRd } from '../../src/canalRecall/facade/rdNew.ts';
import { readGeoTiff, type Raster } from '../../src/canalRecall/ownGround/geotiff.ts';
import { measureCrowns, type Canopy } from '../../src/canalRecall/trees/crownMeasure.ts';

const R = 'public/data/extracts/amsterdam', OUT = '.cache/tree-crowns', BLOCK = 500, MARGIN = 20, CELL = 0.5, GROUND = 5;
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const gz = (f: string) => JSON.parse(gunzipSync(readFileSync(f)).toString());

async function wcs(coverage: 'dsm_05m' | 'dtm_05m', x0: number, y0: number, size: number, res: number): Promise<Raster> {
  const url = 'https://service.pdok.nl/rws/ahn/wcs/v1_0?' + new URLSearchParams({ SERVICE: 'WCS', VERSION: '1.0.0', REQUEST: 'GetCoverage', COVERAGE: coverage, CRS: 'EPSG:28992', BBOX: [x0, y0, x0 + size, y0 + size].join(','), RESX: String(res), RESY: String(res), FORMAT: 'GEOTIFF' });
  for (let attempt = 0; ; attempt++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(90_000) });
      if (r.ok && (r.headers.get('content-type') ?? '').includes('tiff')) return readGeoTiff(new Uint8Array(await r.arrayBuffer()), b => inflateSync(b));
      throw new Error(`HTTP ${r.status}`);
    } catch (e) { if (attempt >= 4) throw e; await new Promise(res => setTimeout(res, 2000 * 2 ** attempt)); }
  }
}
const good = (v: number) => v > -20 && v < 400;

interface Tree { id: string; x: number; y: number }
const blocks = new Map<string, Tree[]>(), keyOf = (x: number, y: number) => `${Math.floor(x / BLOCK) * BLOCK},${Math.floor(y / BLOCK) * BLOCK}`;
for (const f of readdirSync(`${R}/municipal-trees/tiles`)) for (const t of gz(`${R}/municipal-trees/tiles/${f}`).trees) {
  const { x, y } = lngLatToRd([t.lng, t.lat]), k = keyOf(x, y), l = blocks.get(k); if (l) l.push({ id: t.id, x, y }); else blocks.set(k, [{ id: t.id, x, y }]);
}
type Ring = [number, number][];
const roofs = new Map<string, Ring[][]>();
for (const f of readdirSync(`${R}/bag-tiles/14`, { recursive: true }) as string[]) if (f.endsWith('.gz')) for (const e of gz(`${R}/bag-tiles/14/${f}`).features) {
  const polys = (e.geometry.type === 'Polygon' ? [e.geometry.coordinates] : e.geometry.type === 'MultiPolygon' ? e.geometry.coordinates : []) as Ring[][];
  for (const p of polys) {
    const rd = p.map(ring => ring.map(([a, b]): [number, number] => { const o = lngLatToRd([a, b]); return [o.x, o.y]; })), ks = new Set<string>();
    for (const [x, y] of rd[0]) for (const dx of [-MARGIN, MARGIN]) for (const dy of [-MARGIN, MARGIN]) ks.add(keyOf(x + dx, y + dy));
    for (const k of ks) { const l = roofs.get(k); if (l) l.push(rd); else roofs.set(k, [rd]); }
  }
}

/** Marks the cells inside the outlines, one cell wider: a roof edge falls between cells. */
function buildings(k: string, x0: number, y0: number, n: number): Uint8Array {
  const raw = new Uint8Array(n * n), out = new Uint8Array(n * n);
  for (const p of roofs.get(k) ?? []) {
    let lo = Infinity, hi = -Infinity; for (const [, y] of p[0]) { lo = Math.min(lo, y); hi = Math.max(hi, y); }
    for (let r = Math.max(0, Math.floor((lo - y0) / CELL)); r <= Math.min(n - 1, Math.floor((hi - y0) / CELL)); r++) {
      const y = y0 + (r + 0.5) * CELL, xs: number[] = [];
      for (const ring of p) for (let i = 0; i + 1 < ring.length; i++) { const [ax, ay] = ring[i], [bx, by] = ring[i + 1]; if (ay > y !== by > y) xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax)); }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let q = Math.max(0, Math.round((xs[i] - x0) / CELL)); q < Math.min(n, Math.round((xs[i + 1] - x0) / CELL)); q++) raw[r * n + q] = 1;
    }
  }
  for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) if (raw[r * n + q]) for (let a = Math.max(0, r - 1); a <= Math.min(n - 1, r + 1); a++) for (let b = Math.max(0, q - 1); b <= Math.min(n - 1, q + 1); b++) out[a * n + b] = 1;
  return out;
}

async function measure(k: string): Promise<void> {
  const [bx, by] = k.split(',').map(Number), x0 = bx - MARGIN, y0 = by - MARGIN, size = BLOCK + 2 * MARGIN, n = size / CELL, m = size / GROUND;
  const [dsm, dtm] = await Promise.all([wcs('dsm_05m', x0, y0, size, CELL), wcs('dtm_05m', x0, y0, size, GROUND)]);
  if (dsm.width !== n || dtm.width !== m) throw new Error(`${k}: raster ${dsm.width}/${dtm.width}`);
  // The ground, holes (buildings, water) filled from the nearest known cells ring by ring.
  const g = Array.from(dtm.data, v => (good(v) ? v : NaN));
  for (let pass = 0; pass < m && g.some(Number.isNaN); pass++) {
    const old = g.slice();
    for (let i = 0; i < g.length; i++) if (Number.isNaN(old[i])) {
      let s = 0, c = 0; const r = Math.floor(i / m), q = i % m;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const v = r + a >= 0 && r + a < m && q + b >= 0 && q + b < m ? old[(r + a) * m + q + b] : NaN; if (!Number.isNaN(v)) { s += v; c++; } }
      if (c) g[i] = s / c;
    }
  }
  const canopy: Canopy = { width: n, height: n, cell: CELL, above: new Float32Array(n * n).fill(NaN), building: buildings(k, x0, y0, n) };
  for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) {
    const v = dsm.data[(n - 1 - r) * n + q], ground = g[Math.floor(((n - 1 - r) * CELL) / GROUND) * m + Math.floor((q * CELL) / GROUND)];
    if (good(v) && ground !== undefined && !canopy.building[r * n + q]) canopy.above[r * n + q] = Math.min(45, v - ground);
  }
  // Trees of the margin take part as neighbours only.
  const stems: Tree[] = [];
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const t of blocks.get(`${bx + dx * BLOCK},${by + dy * BLOCK}`) ?? []) if (t.x > x0 && t.y > y0 && t.x < x0 + size && t.y < y0 + size) stems.push(t);
  const got = measureCrowns(canopy, stems.map(t => ({ x: t.x - x0, y: t.y - y0 }))), own = new Set(blocks.get(k)), out: Record<string, [number, number | null] | null> = {};
  stems.forEach((t, i) => { const c = got[i]; if (own.has(t)) out[t.id] = c && [+c.h.toFixed(1), c.w === null ? null : +c.w.toFixed(1)]; });
  writeFileSync(`${OUT}/${k}.json`, JSON.stringify(out));
}

mkdirSync(OUT, { recursive: true });
const only = arg('block'), todo = (only ? [only] : [...blocks.keys()].sort((a, b) => blocks.get(b)!.length - blocks.get(a)!.length)).filter(k => only || !existsSync(`${OUT}/${k}.json`));
console.log(`${blocks.size} blocks, ${todo.length} to measure`);
let done = 0, failed = 0;
await Promise.all(Array.from({ length: Number(arg('jobs') ?? 4) }, async () => {
  for (let k = todo.shift(); k; k = todo.shift()) {
    try { await measure(k); } catch (e) { failed++; console.log(`${k}: ${(e as Error).message}`); }
    if (++done % 25 === 0) console.log(`${done} done, ${todo.length} left`);
  }
}));
if (failed) { console.log(`${failed} blocks failed; run again`); process.exitCode = 1; }
