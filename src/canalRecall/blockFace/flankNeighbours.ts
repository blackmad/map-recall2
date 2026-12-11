/**
 * Exposed flank walls of block-face chunks (lane bare-walls-20261211, feedback eb79eb08 / 57364199, Kinkerstraat 76-84
 * at the Bilderdijkstraat corner): a face models only the street front, and its inferred rear grid (rear.ts) took only
 * edges facing away from the street, so a corner pand's side-street flank stood as one blank brick plane above its shops.
 *
 * `KIT_FLANKS=1` (compile time, Node): rear.ts also grids side edges, upper storeys only. A flank can be a party wall
 * with a building outside the face, which the face's own facts do not know, so this module hands rear.ts every BAG
 * footprint near the pand (the game's building tiles) as RD rings; a window whose span touches one, or whose outside
 * lies inside one, is not placed. Off (the default), nothing here runs and every chunk compiles byte-identical.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { lngLatToRd, NSGI_ALIGNMENT_M, rdToLngLat } from '../facade/rdNew.ts';
import type { BuildingFacts } from '../buildingRecipe/facts.ts';

export const kitFlanksOn = (): boolean => typeof process !== 'undefined' && process.env?.KIT_FLANKS === '1';

const TILE_ROOT = 'public/data/extracts/amsterdam/building-tiles/14';
const tileCache = new Map<string, { id: string; rings: number[][][] }[]>();

const tileXY = (lng: number, lat: number): [number, number] => [
  Math.floor((lng + 180) / 360 * 2 ** 14),
  Math.floor((1 - Math.log(Math.tan(lat * Math.PI / 180) + 1 / Math.cos(lat * Math.PI / 180)) / Math.PI) / 2 * 2 ** 14),
];

function tile(x: number, y: number, root: string): { id: string; rings: number[][][] }[] {
  const key = `${root}/${x}/${y}`;
  let rows = tileCache.get(key);
  if (rows) return rows;
  const file = path.join(root, String(x), `${y}.geojson.gz`);
  rows = [];
  if (fs.existsSync(file)) {
    for (const f of JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString()).features as { properties: { id?: unknown }; geometry: { type: string; coordinates: unknown } }[]) {
      const polys = f.geometry?.type === 'Polygon' ? [f.geometry.coordinates as number[][][]] : f.geometry?.type === 'MultiPolygon' ? f.geometry.coordinates as number[][][][] : [];
      // The tiles were reprojected without rdNew's NSGI alignment: their rings sit 0.183 m east and 0.234 m north of the
      // facts' RD (streetChunks/chunkDatum.ts), enough to cover a corner pand's side wall. Back onto the facts' datum.
      rows.push({ id: String(f.properties?.id ?? ''), rings: polys.map(p => p[0].map(([lng, lat]) => { const r = lngLatToRd([lng, lat]); return [r.x - NSGI_ALIGNMENT_M.east, r.y - NSGI_ALIGNMENT_M.north]; })) });
    }
  }
  tileCache.set(key, rows);
  return rows;
}

/** Footprint rings (RD) of every building within `reachM` of the pand that is not one of `faceIds` (the face's own pands). */
export function outsideRings(facts: BuildingFacts, faceIds: ReadonlySet<string>, reachM = 30, root = TILE_ROOT): number[][][] {
  const ring = facts.surveyFootprintPolygonsRD[0]?.[0] ?? [];
  if (!ring.length) return [];
  const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
  const box = [Math.min(...xs) - reachM, Math.min(...ys) - reachM, Math.max(...xs) + reachM, Math.max(...ys) + reachM];
  const corners = [[box[0], box[1]], [box[2], box[3]]].map(([x, y]) => tileXY(...rdToLngLat({ x, y }) as [number, number]));
  const out: number[][][] = [];
  const short = (id: string) => id.replace(/^NL\.IMBAG\.Pand\./, '');
  for (let x = Math.min(corners[0][0], corners[1][0]); x <= Math.max(corners[0][0], corners[1][0]); x++)
    for (let y = Math.min(corners[0][1], corners[1][1]); y <= Math.max(corners[0][1], corners[1][1]); y++)
      for (const row of tile(x, y, root)) {
        if (faceIds.has(short(row.id))) continue;
        for (const r of row.rings) if (r.some(p => p[0] >= box[0] && p[0] <= box[2] && p[1] >= box[1] && p[1] <= box[3])) out.push(r);
      }
  return out;
}

/** The rear.ts options a face pand compiles with: `{}` with the flag off (byte-identical), else flanks and outside rings. */
export function flankOptions(facts: BuildingFacts, faceFacts: readonly BuildingFacts[]): { flanks?: { outside: number[][][] } } {
  if (!kitFlanksOn()) return {};
  return { flanks: { outside: outsideRings(facts, new Set(faceFacts.map(f => f.pandId))) } };
}
