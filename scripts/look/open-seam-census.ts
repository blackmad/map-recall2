/**
 * Census of open seams (lane party-seams, 2026-12-12; src/canalRecall/partySeams.ts): footprint edges of a tile's pands
 * where the walls chunk has no vertical surface and no neighbour stands behind, so the eye sees into the block (David's
 * notes 12d40e24 AH | Mendoza and 65294b6d Damstraat). Each tile is built as one walls chunk on the game's path
 * (buildFeatureChunk, photo look, the tile's streets and profiles, neighbours as context); landmark-covered pands are
 * not counted (their model draws them).
 *
 *   node --import tsx scripts/look/open-seam-census.ts --tiles 8414/5384,8413/5384 [--json out.json] [--list]
 *   node --import tsx scripts/look/open-seam-census.ts --spread 20      # 20 building tiles spread over the city
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import path from 'node:path';
import { PreviewSession } from '../house-preview/preview.ts';
import { SegmentGrid } from '../../src/canalRecall/streetFronts.ts';
import { shellStreets, shellProfiles } from '../world/shellBake.ts';
import { EXTRACT, type Feature } from '../world/pipeline.ts';
import { buildFeatureChunk, asPolygons, drawnOutline, withoutPieceSteps, ORIGIN } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { BuildingContextIndex } from '../../src/canalRecall/buildingContextIndex.ts';
import { unpackRoofParts } from '../../src/canalRecall/roofParts.ts';
import { takesRoofParts } from '../../src/canalRecall/roofPartsMesh.ts';
import { cutLowJuts } from '../../src/canalRecall/lowJuts/table.ts';
import { lowJutsOf } from '../../src/canalRecall/lowJuts/draw.ts';
import { openSeams, type SeamFootprint, type OpenSeam } from '../../src/canalRecall/partySeams.ts';

const REPO_ROOT = new URL('../../', import.meta.url).pathname;
const args = process.argv.slice(2), opt = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const short = (id: unknown) => String(id).replace(/^.*\./, '');
export const boxOf = (f: Feature) => { const b = [Infinity, Infinity, -Infinity, -Infinity] as [number, number, number, number]; for (const [x, y] of asPolygons(f.geometry).flat(2)) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return b; };
const KX = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), KY = 110_540;

const grids = new WeakMap<Float32Array, SegmentGrid>();
const gridOf = (streets: Float32Array) => { let g = grids.get(streets); if (!g) grids.set(streets, g = new SegmentGrid(streets)); return g; };
/** The outlines a feature draws with (round corners as arcs, front steps cut off, `pool` its neighbours, `streets` those of its chunk) in chunk metres, one SeamFootprint per polygon. */
export function seamFootprints(f: Feature, pool: readonly Feature[], streets?: Float32Array): SeamFootprint[] {
  const p = f.properties as Record<string, unknown>;
  const minM = Number(p.minHeight ?? 0) || 0, topM = Number(p.height ?? 0) || 0, eaves = p.roofPlanned ? Number(p.roofEavesHeightM) : 0;
  // A building with separate roof parts is one volume per part: a wall over a lower part starts at that part's roof.
  // The main part keeps its pitched roof, with the eaves as far under its own top (roofPartsMesh.ts withRoofParts).
  const filed = asPolygons(f.geometry as never), parts = takesRoofParts(p) ? unpackRoofParts(p.roofParts, filed[0]?.[0]?.[0]) : null, grid = streets?.length ? gridOf(streets) : null;
  // Low juts and front steps come off the pieces as they do in the game; what stands low before the front needs no wall at its full height.
  const juts = parts ? lowJutsOf(p, filed) : [];
  const pieces = parts && withoutPieceSteps(parts.map(q => ({ ...q, polygons: cutLowJuts(q.polygons, juts) })) as never, f as never, pool as never, grid) as unknown as typeof parts;
  const volumes = pieces ? pieces.flatMap((q, i) => q.polygons.map(poly => ({ poly, top: q.heightM ?? topM, eaves: i ? 0 : eaves && eaves + (q.heightM ?? topM) - topM }))) : drawnOutline(f as never, pool as never, shellProfiles(REPO_ROOT), grid).map(poly => ({ poly, top: topM, eaves }));
  return volumes.map(({ poly, top, eaves: from }) => ({ id: String(p.id), minM, topM: top, ...(from > minM ? { eavesM: from } : {}), rings: poly.map(ring => ring.map(([lng, lat]) => [(lng - ORIGIN.lng) * KX, (lat - ORIGIN.lat) * KY] as [number, number])) }));
}
/** Landmark-covered pand and OSM part ids (covers.json `p`, `o`): their model draws them. */
export function coveredPands(): Set<string> {
  const covers = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/canal-drive/models/covers.json'), 'utf8'));
  return new Set(Object.values(covers.models as Record<string, { p?: string[]; o?: string[] }>).flatMap(m => [...(m.p ?? []), ...((m as { o?: string[] }).o ?? []).map(short)]));
}
/** One tile as one walls chunk: its open seams. */
export async function tileSeams(session: PreviewSession, tile: string, covered = coveredPands()): Promise<{ seams: OpenSeam[]; pands: number; ms: number }> {
  const t0 = Date.now();
  const rows = await session.rows(tile), styled = rows.map(r => r.styled as Feature).filter(f => f?.geometry);
  const ctx = new BuildingContextIndex(styled, boxOf);
  const context = ctx.neighbors(styled, () => false);
  const streets = shellStreets(REPO_ROOT, styled as never);
  const ch = buildFeatureChunk(styled as never, 'photo', 'walls', streets, shellProfiles(REPO_ROOT), context as never);
  const drawn = new Set(ch.ranges.filter(r => r.count > 0).map(r => String(r.id)));
  const seams = openSeams(ch, styled.flatMap(f => seamFootprints(f, styled, streets)), f => drawn.has(f.id) && !covered.has(short(f.id)));
  return { seams, pands: drawn.size, ms: Date.now() - t0 };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let tiles = (opt('--tiles') ?? '').split(',').filter(Boolean);
  if (!tiles.length) {
    const root = path.join(EXTRACT, 'building-tiles/14'), all: string[] = [];
    for (const x of fs.readdirSync(root).sort()) for (const f of fs.readdirSync(path.join(root, x)).sort()) all.push(`${x}/${f.split('.')[0]}`);
    const n = Number(opt('--spread') ?? 10), step = all.length / n;
    tiles = Array.from({ length: n }, (_, i) => all[Math.floor(i * step + step / 2)]);
  }
  const session = new PreviewSession('photo'), covered = coveredPands(), report: Record<string, unknown> = {};
  let total = 0, pands = 0;
  for (const tile of tiles) {
    const r = await tileSeams(session, tile, covered);
    total += r.seams.length; pands += r.pands;
    const byLen = { under10cm: r.seams.filter(s => s.lenM < 0.1).length, under30cm: r.seams.filter(s => s.lenM >= 0.1 && s.lenM < 0.3).length, longer: r.seams.filter(s => s.lenM >= 0.3).length };
    console.log(`${tile}: ${r.seams.length} open seams over ${r.pands} drawn pands (${JSON.stringify(byLen)}) ${(r.ms / 1000).toFixed(1)} s`);
    if (args.includes('--list')) for (const s of r.seams) console.log(`  ${short(s.id)} ring ${s.ring} edge ${s.edge} ${(s.lenM * 100).toFixed(1)} cm at ${s.at.map(v => v.toFixed(2)).join(',')}`);
    report[tile] = { pands: r.pands, ...byLen, seams: r.seams.map(s => ({ id: short(s.id), ring: s.ring, edge: s.edge, cm: +(s.lenM * 100).toFixed(1), at: s.at.map(v => +v.toFixed(3)) })) };
  }
  console.log(`total: ${total} open seams over ${pands} pands in ${tiles.length} tiles`);
  if (opt('--json')) fs.writeFileSync(opt('--json')!, JSON.stringify({ tiles, total, pands, report }, null, 1));
}
