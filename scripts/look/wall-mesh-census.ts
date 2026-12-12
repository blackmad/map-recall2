/**
 * Wall mesh defects census (lane F, depth round 2026-12-11): three faults in the generated walls chunk, measured on the
 * same code path the game draws (buildFeatureChunk, photo look, walls mode, with the tile's streets, profiles and
 * context), per pand.
 *
 *   uv kink    two coplanar wall triangles that share an edge and its uv, but whose affine uv maps disagree: a painted
 *              line bends on the shared diagonal. Measured as the distance on the wall (cm) between where the far
 *              vertex of one triangle sits and where the other triangle's map puts its uv.
 *   crack      a T-junction on a wall: a vertex of one wall triangle lying inside an edge of another wall triangle of
 *              the same pand (within 2 mm of the edge line, both ends away from it), so the rasteriser leaves pinholes
 *              along the edge. Also a near-miss: two wall vertices 0.5 mm to 5 cm apart at a footprint corner.
 *   head       (see wallMeshDefects.ts headCovered) the eaves/parapet band against the top storey's painted heads.
 *
 *   node --import tsx scripts/look/wall-mesh-census.ts --pands 0363100012157681,0363100012237230 [--json out.json]
 *   node --import tsx scripts/look/wall-mesh-census.ts --tiles 20 [--per-tile 400] [--json out.json]
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import path from 'node:path';
import { PreviewSession } from '../house-preview/preview.ts';
import { shellStreets, shellProfiles } from '../world/shellBake.ts';
import { EXTRACT, type Feature } from '../world/pipeline.ts';
import { buildFeatureChunk, asPolygons, ORIGIN } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { BuildingContextIndex } from '../../src/canalRecall/buildingContextIndex.ts';
import { wallMeshDefects, type WallMeshDefects } from '../../src/canalRecall/wallMeshDefects.ts';
import { THIN_CLASS } from '../../src/canalRecall/look/thinFade.ts';
import type { Chunk } from '../../src/canalRecall/threeBuildingMesh.ts';
import { drapeRange, frontBase } from '../../src/canalRecall/ownGround/placement.ts';
import { GroundStore, maybeGunzip, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';

const REPO_ROOT = new URL('../../', import.meta.url).pathname;
const argv = process.argv.slice(2);
const opt = (k: string) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
const short = (id: unknown) => String(id).replace(/^NL\.IMBAG\.Pand\./, '');
const boxOf = (f: Feature): [number, number, number, number] => {
  const b: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of asPolygons(f.geometry).flat(2)) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
  return b;
};

const session = new PreviewSession('photo');
// `--drape`: stand each pand on the own ground as the page does (threeBuildingsBrowser applyGroundLift): lifted to its
// frontBase, wall feet draped to the relief (placement.ts drapeRange), before the measurements.
const drape = argv.includes('--drape');
const store = drape ? new GroundStore((async (p: string) => maybeGunzip(new Uint8Array(await fs.promises.readFile(path.join(EXTRACT, p))))) as never, { parks: false, roads: false, rails: false, courtyards: false, openGround: false, piers: false, moorings: false }) : null;
if (store) await store.init();
async function standOnGround(f: Feature, ch: Chunk, start: number, count: number): Promise<{ base: number; draped: number; dropM: number; underV: Record<string, number> } | null> {
  if (!store) return null;
  const ring = asPolygons(f.geometry)[0]?.[0] ?? [];
  const local = ring.map(([lng, lat]) => toLocal(lng, lat));
  if (!local.length) return null;
  const xs = local.map(p => p[0]), ys = local.map(p => p[1]);
  await store.ensureRelief([Math.min(...xs) - 4, Math.min(...ys) - 4, Math.max(...xs) + 4, Math.max(...ys) + 4] as never);
  if (!store.reliefCovered(local[0][0], local[0][1]) || !local.every(p => store.hasRelief(p[0], p[1]))) return null;
  const ground = store.surface.ground.bind(store.surface);
  const base = frontBase(local, ground).base;
  const foot = (x: number, y: number) => store.hasRelief(x, y) ? ground(x, y) : NaN;
  const before = ch.positions.slice(start * 3, (start + count) * 3), vBefore = ch.uvs.slice(start * 2, (start + count) * 2);
  // `--no-uv`: the drape as it was before lane F (positions only; the feet keep their v).
  const draped = drapeRange(ch.positions, start, count, 0, base, foot, 1, [0, 0], argv.includes('--no-uv') ? null : ch.uvs);
  let dropM = 0;
  // Feet whose v the drape took below 0 (the cell repeats in v, so the painted layer shows its top row there), by layer.
  const underV: Record<string, number> = {};
  for (let v = 0; v < count; v++) {
    dropM = Math.max(dropM, before[v * 3 + 2] + base - ch.positions[(start + v) * 3 + 2]);
    if (ch.uvs[(start + v) * 2 + 1] < -1e-4 && vBefore[v * 2 + 1] >= -1e-4) { const k = String(ch.layers[start + v]); underV[k] = (underV[k] ?? 0) + 1; }
  }
  return { base, draped, dropM, underV };
}
const profiles = shellProfiles(REPO_ROOT);

type PandResult = WallMeshDefects & { id: string; tile: string; triangles: number; drape?: { base: number; draped: number; dropM: number; underV: Record<string, number> } | null };
async function meshPand(tile: string, f: Feature, ctx: BuildingContextIndex<Feature>): Promise<PandResult> {
  const context = ctx.neighbors([f], g => g.properties.id === f.properties.id);
  const streets = shellStreets(REPO_ROOT, [f] as never);
  const ch = buildFeatureChunk([f] as never, 'photo', 'walls', streets, profiles, context as never) as unknown as Chunk;
  const id = short(f.properties.id);
  const range = ch.ranges.find(r => short(r.id) === id) ?? { start: 0, count: ch.vertexCount };
  const lifted = await standOnGround(f, ch, range.start, range.count);
  const kx = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180);
  const footprint = asPolygons(f.geometry).flatMap(poly => poly.flatMap(ring => ring.slice(0, -1).map(([lng, lat], i) => {
    const [lng1, lat1] = ring[i + 1];
    return { x0: (lng - ORIGIN.lng) * kx, y0: (lat - ORIGIN.lat) * 110_540, x1: (lng1 - ORIGIN.lng) * kx, y1: (lat1 - ORIGIN.lat) * 110_540 };
  })));
  return { id, tile, triangles: ch.indices.length / 3, ...(drape ? { drape: lifted } : {}), ...wallMeshDefects(ch, range.start, range.start + range.count, footprint, argv.includes('--frontage') ? [THIN_CLASS.frontage] : undefined) };
}


/**
 * An end gap is covered when another building's footprint stands just either side of the missing stretch (a party
 * wall or a neighbour's front: the wall behind it is hidden), else it is a slit into the building.
 */
function classifyGaps(rs: PandResult[], styled: readonly Feature[]): void {
  const kx = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180);
  const rings = styled.map(f => ({ id: short(f.properties.id), rings: asPolygons(f.geometry).flatMap(poly => poly.map(ring => ring.map(([lng, lat]) => [(lng - ORIGIN.lng) * kx, (lat - ORIGIN.lat) * 110_540] as const))) }));
  const inside = (x: number, y: number, ring: ReadonlyArray<readonly [number, number]>) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  for (const r of rs) for (const g of r.endGaps) {
    const along = g.mm / 2000, mx = g.at[0] + g.dir[0] * along, my = g.at[1] + g.dir[1] * along;
    const pts = [[mx - g.dir[1] * 0.05, my + g.dir[0] * 0.05], [mx + g.dir[1] * 0.05, my - g.dir[0] * 0.05]];
    (g as { covered?: boolean }).covered = rings.some(o => o.id !== r.id && o.rings.some(ring => pts.some(([x, y]) => inside(x, y, ring))));
  }
}

const results: PandResult[] = [];
const pandArg = opt('--pands');
if (pandArg) {
  for (const id of pandArg.split(',')) {
    const tile = session.tileOf(id), rows = await session.rows(tile), styled = rows.map(r => r.styled);
    const ctx = new BuildingContextIndex(styled, boxOf);
    const f = styled.find(g => short(g.properties.id) === id);
    if (!f) { console.log(`${id}: not in tile ${tile}`); continue; }
    const r = await meshPand(tile, f, ctx);
    classifyGaps([r], styled); results.push(r);
    console.log(`${id} (tile ${tile}): ${r.triangles} tris; uv kinks ${r.kinks.length}${r.kinks.length ? ` worst ${r.kinks[0].cm.toFixed(1)} cm` : ''}; T-junctions ${r.tjunctions.length}${r.tjunctions.length ? ` worst gap ${r.tjunctions[0].mm.toFixed(2)} mm over ${r.tjunctions[0].spanM.toFixed(2)} m` : ''}; near-miss corners ${r.nearMiss.length}; end gaps ${r.endGaps.length}${r.endGaps.length ? ` worst ${r.endGaps[0].mm.toFixed(1)} mm` : ''}`);
    if (argv.includes('--verbose')) console.log(JSON.stringify({ kinks: r.kinks.slice(0, 8), tjunctions: r.tjunctions.slice(0, 8), nearMiss: r.nearMiss.slice(0, 8), endGaps: r.endGaps.slice(0, 8) }, null, 1));
  }
} else {
  // A spread sample of z14 building tiles: sorted by x/y, every n-th.
  const root = path.join(EXTRACT, 'building-tiles/14');
  const all = fs.readdirSync(root).flatMap(x => fs.readdirSync(path.join(root, x)).map(f => `${x}/${f.split('.')[0]}`)).sort();
  const want = Number(opt('--tiles') ?? 20), perTile = Number(opt('--per-tile') ?? 400);
  const only = opt('--tile-list')?.split(',');
  const tiles = only ?? all.filter((_, i) => i % Math.max(1, Math.floor(all.length / want)) === 0).slice(0, want);
  console.log(`${tiles.length} of ${all.length} tiles: ${tiles.join(' ')}`);
  for (const tile of tiles) {
    const rows = await session.rows(tile), styled = rows.map(r => r.styled);
    const ctx = new BuildingContextIndex(styled, boxOf);
    const picked = styled.filter((_, i) => i % Math.max(1, Math.ceil(styled.length / perTile)) === 0);
    let n = 0;
    for (const f of picked) {
      try { results.push(await meshPand(tile, f, ctx)); n++; } catch (e) { console.log(`${short(f.properties.id)}: ${(e as Error).message}`); }
    }
    const here = results.filter(r => r.tile === tile);
    classifyGaps(here, styled);
    console.log(`${tile}: ${n} pands, ${here.reduce((a, r) => a + r.triangles, 0)} triangles; kinks in ${here.filter(r => r.kinks.length).length}, T-junctions in ${here.filter(r => r.tjunctions.length).length}, near-miss in ${here.filter(r => r.nearMiss.length).length}, end gaps in ${here.filter(r => r.endGaps.length).length}`);
  }
}

const sum = (f: (r: PandResult) => number) => results.reduce((s, r) => s + f(r), 0);
const worst = (xs: number[]) => xs.length ? Math.max(...xs) : 0;
const kinkCm = results.flatMap(r => r.kinks.map(k => k.cm)), tjMm = results.flatMap(r => r.tjunctions.map(t => t.mm)), nmMm = results.flatMap(r => r.nearMiss.map(t => t.mm));
const pct = (xs: number[], p: number) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
console.log(`\n${results.length} pands, ${sum(r => r.triangles)} triangles`);
console.log(`uv kinks: ${kinkCm.length} triangle pairs (>= 1 cm on the wall) in ${results.filter(r => r.kinks.length).length} pands; median ${pct(kinkCm, .5).toFixed(1)} cm, p90 ${pct(kinkCm, .9).toFixed(1)} cm, worst ${worst(kinkCm).toFixed(1)} cm`);
console.log(`  by quad kind: ${JSON.stringify(results.flatMap(r => r.kinks).reduce((m, k) => (m[k.why] = (m[k.why] ?? 0) + 1, m), {} as Record<string, number>))}`);
if (drape) { const d = results.filter(r => r.drape?.draped); const drops = d.map(r => r.drape!.dropM); console.log(`drape: ${results.filter(r => r.drape).length} pands on relief, ${d.length} with draped feet (worst drop ${worst(drops).toFixed(2)} m, median ${pct(drops, .5).toFixed(2)} m); kinks in ${d.filter(r => r.kinks.length).length} of them`)
  // How far the draped feet drop below the base (the stretch the wall's own cell now carries down), and where the worst are.
  console.log(`  draped feet by drop: over 0.5 m ${drops.filter(x => x > 0.5).length}, over 1 m ${drops.filter(x => x > 1).length}, over 2 m ${drops.filter(x => x > 2).length} of ${drops.length}; worst: ${[...d].sort((a, b) => b.drape!.dropM - a.drape!.dropM).slice(0, 8).map(r => `${r.id} ${r.drape!.dropM.toFixed(2)} m`).join(', ')}`); }
if (drape) { const u: Record<string, number> = {}; for (const r of results) for (const [k, n] of Object.entries(r.drape?.underV ?? {})) u[k] = (u[k] ?? 0) + n; console.log(`  draped feet taken below v 0, by layer: ${JSON.stringify(u)} in ${results.filter(r => Object.keys(r.drape?.underV ?? {}).length).length} pands`); }
console.log(`T-junctions: ${tjMm.length} in ${results.filter(r => r.tjunctions.length).length} pands; worst off-line ${worst(tjMm).toFixed(2)} mm`);
const egMm = results.flatMap(r => r.endGaps.map(g => g.mm));
console.log(`end gaps (a drawn wall stopping short of its footprint vertex): ${egMm.length} in ${results.filter(r => r.endGaps.length).length} pands; median ${pct(egMm, .5).toFixed(1)} mm, worst ${worst(egMm).toFixed(1)} mm`);
{ const gs = results.flatMap(r => r.endGaps.map(g => ({ id: r.id, mm: g.mm, covered: (g as { covered?: boolean }).covered }))); const slits = gs.filter(g => !g.covered);
  console.log(`  of them covered by a neighbour: ${gs.length - slits.length}; slits (open air either side): ${slits.length} in ${new Set(slits.map(g => g.id)).size} pands${slits.length ? `: ${slits.slice(0, 12).map(g => `${g.id} ${g.mm.toFixed(0)} mm`).join(', ')}` : ''}`); }
console.log(`near-miss corner vertices: ${nmMm.length} in ${results.filter(r => r.nearMiss.length).length} pands; worst ${worst(nmMm).toFixed(1)} mm`);
const json = opt('--json');
if (json) fs.writeFileSync(json, JSON.stringify(results.filter(r => r.kinks.length || r.nearMiss.length || r.endGaps.length).map(r => ({ ...r, tjunctions: r.tjunctions.length })), null, 1));
