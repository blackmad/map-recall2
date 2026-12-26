/**
 * Every wall of the generated post-war flats that a street front could stand on, for street-reads.ts: one line per wall in
 * artifacts/postwar-fronts/street-walls-<part>.jsonl.
 *
 *   node --import tsx scripts/postwar-fronts/street-walls-list.ts [--part=i/n]
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import path from 'node:path';
import { PreviewSession } from '../house-preview/preview.ts';
import { shellStreets } from '../world/shellBake.ts';
import { lngLatToRd } from '../pand-reference/core.ts';
import { meshBuildingFor, ORIGIN } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { buildChunk, layoutProbe, type MeshBuilding } from '../../src/canalRecall/threeBuildingMesh.ts';

export type StreetWall = { /** 16-digit pand. */ id: string; block: string; year: number; storeys: number; /** RD metres, as seen from outside. */ left: { x: number; y: number }; right: { x: number; y: number }; lenM: number; topM: number; bearingDeg: number; /** To the street it looks on; null: none in reach. */ streetM: number | null };
const [part, parts] = (process.argv.find(a => a.startsWith('--part='))?.slice(7) ?? '0/1').split('/').map(Number);
const root = path.resolve(import.meta.dirname, '../..'), dir = path.join(root, 'public/data/extracts/amsterdam/building-tiles/14');
const tiles = fs.readdirSync(dir).flatMap(x => fs.readdirSync(path.join(dir, x)).map(f => `${x}/${f.split('.')[0]}`)).sort().filter((_, i) => i % parts === part);
const kx = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180);
const rd = ([x, y]: [number, number]) => { const p = lngLatToRd([ORIGIN.lng + x / kx, ORIGIN.lat + y / 110_540]); return { x: +p.x.toFixed(2), y: +p.y.toFixed(2) }; };
/** Shorter walls carry no front (m), fewer storeys make a house, not a flat. */
const FRONT_MIN_M = 5, FLAT_STOREYS = 3;
const session = new PreviewSession('photo'), out: string[] = [];
for (const tile of tiles) {
  const built = new Map<string, MeshBuilding>(), years = new Map<string, number>(), features = [];
  for (const { styled } of await session.rows(tile)) {
    const b = meshBuildingFor(styled as never, 'photo');
    if (!b) continue;
    built.set(b.id, b); features.push(styled); years.set(b.id, Number((styled as { properties: { constructionYear?: unknown } }).properties.constructionYear));
  }
  layoutProbe.sink = (id, run) => {
    const b = built.get(id), w = run.wall;
    if (!b?.postwarGrid || b.postwarGrid.old || b.described || b.shop || b.shopfront || b.notHome || !w || run.base > 0.5 || run.lengthM < FRONT_MIN_M || run.storeys + 1 < FLAT_STOREYS) return;
    out.push(JSON.stringify({ id: id.slice(-16), block: b.postwarGrid.seed, year: years.get(id)!, storeys: run.storeys + 1, left: rd(w.left), right: rd(w.right), lenM: +run.lengthM.toFixed(2), topM: +w.topM.toFixed(2), bearingDeg: Math.round(w.bearingDeg), streetM: Number.isFinite(w.streetM) ? +w.streetM.toFixed(1) : null } satisfies StreetWall));
  };
  buildChunk([...built.values()], ORIGIN, 'walls', shellStreets(root, features as never));
  layoutProbe.sink = undefined;
}
fs.writeFileSync(path.join(root, `artifacts/postwar-fronts/street-walls-${part}.jsonl`), out.join('\n') + '\n');
console.log(`${out.length} walls on ${tiles.length} tiles`);
