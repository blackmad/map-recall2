// AHN4 0.5 m DSM (2020, CC0) from the PDOK WCS in 200 m tiles on a fixed RD grid, cached in
// .cache/bag-gaps-ahn by request URL: the same tiles and cache key as
// scripts/buurt-generators/measure-roofs.ts, so either lane's download serves the other.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createHash } from 'node:crypto';
import { readGeoTiff, type Raster } from '../../src/canalRecall/ownGround/geotiff.ts';

const WCS = 'https://service.pdok.nl/rws/ahn/wcs/v1_0', TILE = 200, AHN_CACHE = '.cache/bag-gaps-ahn';
export const AHN_TILE_M = TILE;
export const ahnStats = { fetchedBytes: 0, fetched: 0, cached: 0 };
const rasters = new Map<string, Promise<Raster>>();

export function ahnTile(tx: number, ty: number, coverage: 'dsm_05m' | 'dtm_05m' = 'dsm_05m'): Promise<Raster> {
  const key = `${coverage}:${tx}:${ty}`;
  if (!rasters.has(key)) rasters.set(key, (async () => {
    const bbox = [tx * TILE, ty * TILE, (tx + 1) * TILE, (ty + 1) * TILE];
    const url = `${WCS}?` + new URLSearchParams({ SERVICE: 'WCS', VERSION: '1.0.0', REQUEST: 'GetCoverage', COVERAGE: coverage, CRS: 'EPSG:28992', BBOX: bbox.join(','), RESX: '0.5', RESY: '0.5', FORMAT: 'GEOTIFF' });
    const file = path.join(AHN_CACHE, `${createHash('sha1').update(url).digest('hex')}.tif`);
    if (!fs.existsSync(file)) {
      for (let attempt = 0; ; attempt++) {
        try {
          const r = await fetch(url, { headers: { 'User-Agent': 'MapRecall/1.0' }, signal: AbortSignal.timeout(90_000) });
          if (r.ok && (r.headers.get('content-type') ?? '').includes('tiff')) {
            const b = Buffer.from(await r.arrayBuffer()); ahnStats.fetchedBytes += b.length; ahnStats.fetched++;
            fs.mkdirSync(AHN_CACHE, { recursive: true }); fs.writeFileSync(file, b); break;
          }
          if (attempt >= 4) throw new Error(`HTTP ${r.status} ${url}`);
        } catch (e) { if (attempt >= 4) throw e; }
        await new Promise(res => setTimeout(res, 1500 * (attempt + 1)));
      }
    } else ahnStats.cached++;
    return readGeoTiff(fs.readFileSync(file), b => zlib.inflateSync(b));
  })());
  return rasters.get(key)!;
}

/** The DSM at an RD point (NAP m), NaN where AHN has no return (open water) or outside the tile. */
export function sampleRaster(r: Raster, x: number, y: number): number {
  const col = Math.floor((x - r.originX) / r.pixelX), row = Math.floor((r.originY - y) / Math.abs(r.pixelY));
  if (col < 0 || row < 0 || col >= r.width || row >= r.height) return NaN;
  const v = r.data[row * r.width + col]; return v > 1e30 || v < -1000 ? NaN : v;
}

/** A synchronous sampler over every tile the RD bbox touches (tiles fetched first). */
export async function dsmSampler(bbox: [number, number, number, number]): Promise<(x: number, y: number) => number> {
  const tiles = new Map<string, Raster>();
  for (let tx = Math.floor(bbox[0] / TILE); tx <= Math.floor(bbox[2] / TILE); tx++)
    for (let ty = Math.floor(bbox[1] / TILE); ty <= Math.floor(bbox[3] / TILE); ty++) tiles.set(`${tx}:${ty}`, await ahnTile(tx, ty));
  return (x, y) => { const r = tiles.get(`${Math.floor(x / TILE)}:${Math.floor(y / TILE)}`); return r ? sampleRaster(r, x, y) : NaN; };
}
