/**
 * Lane blank-walls pass 4 (`?narrowFacetWindows`): a byte hash of the wall meshes of one tile's pands, to show the flag
 * off draws exactly what the tree drew before it, and that described houses draw the same on and off.
 *
 *   node --import tsx scripts/look/narrow-facet-hash.ts --tile 8413/5385 [--limit 1500] [--described] [--diff]
 *     --diff: mesh each pand off and on in one process and list the pands that differ (vertex and triangle change, and
 *     the MeshBuilding fields that mark it described)
 *
 * Each pand (BAG id, not model-covered; the generic route, or with --described only the described ones: HouseSpec
 * specRecipe, row front/series, recipe, design unit, plain kit wall) is meshed alone on the game's path
 * (buildFeatureChunk, photo look, walls mode, the tile's street fronts, profiles and resident context, as
 * blank-walls-census.ts does). The hash is SHA-256 over every typed array of every chunk, in tile order, with each
 * array's key and length. Prints the hash, the pand count, and the vertex and triangle totals.
 */
import '../world/useBrowserMath.ts';
import crypto from 'node:crypto';
import { PreviewSession } from '../house-preview/preview.ts';
import { shellStreets, shellProfiles } from '../world/shellBake.ts';
import type { Feature } from '../world/pipeline.ts';
import { buildFeatureChunk, asPolygons, meshBuildingFor } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { BuildingContextIndex } from '../../src/canalRecall/buildingContextIndex.ts';
import { modelCoveredIds } from './modelCovered.ts';
import { resetNarrowFacetWindows } from '../../src/canalRecall/bentFrontFacets.ts';

const REPO_ROOT = new URL('../../', import.meta.url).pathname;
const argv = process.argv.slice(2), opt = (k: string) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
const tile = opt('--tile') ?? '8413/5385', limit = Number(opt('--limit') ?? 1500), described = argv.includes('--described');
const boxOf = (f: Feature): [number, number, number, number] => {
  const b: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of asPolygons(f.geometry).flat(2)) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
  return b;
};
const isDescribed = (p: Record<string, unknown>, b: NonNullable<ReturnType<typeof meshBuildingFor>>) =>
  !!(p.specRecipe || p.houseSpec || typeof p.rowFront === 'string' || typeof p.rowSeries === 'string' || b.recipe || b.designSlice || b.plainWalls || b.rowSeries || p.designUnit);
const session = new PreviewSession('photo'), profiles = shellProfiles(REPO_ROOT), covered = modelCoveredIds();
const styled = (await session.rows(tile)).map(r => r.styled), ctx = new BuildingContextIndex(styled, boxOf);
const h = crypto.createHash('sha256');
let n = 0, verts = 0, tris = 0;
for (const f of styled) {
  if (n >= limit) break;
  const p = f.properties as Record<string, unknown>, id = String(p.id).replace(/^NL\.IMBAG\.Pand\./, '');
  if (!/^\d{16}$/.test(id) || covered.has(id)) continue;
  const b = meshBuildingFor(f as never, 'photo');
  if (!b || isDescribed(p, b) !== described) continue;
  const mesh = () => buildFeatureChunk([f] as never, 'photo', 'walls', shellStreets(REPO_ROOT, [f] as never), profiles, ctx.neighbors([f], g => g.properties.id === f.properties.id) as never) as unknown as Record<string, unknown>;
  if (argv.includes('--diff')) {
    resetNarrowFacetWindows(false); const a = mesh(); resetNarrowFacetWindows(true); const c = mesh(); resetNarrowFacetWindows();
    const same = Object.keys(a).every(k => JSON.stringify(ArrayBuffer.isView(a[k]) ? Array.from(a[k] as Float32Array) : a[k]) === JSON.stringify(ArrayBuffer.isView(c[k]) ? Array.from(c[k] as Float32Array) : c[k]));
    if (!same) console.log(JSON.stringify({ id, dVerts: ((c.positions as ArrayLike<number>).length - (a.positions as ArrayLike<number>).length) / 3, dTris: ((c.indices as ArrayLike<number>).length - (a.indices as ArrayLike<number>).length) / 3,
      marks: { specRecipe: !!b.specRecipe, houseSpec: !!p.houseSpec, rowFront: typeof p.rowFront, rowSeries: b.rowSeries ?? null, recipe: !!b.recipe, designSlice: !!b.designSlice, plainWalls: !!b.plainWalls, designUnit: !!p.designUnit } }));
    n++; continue;
  }
  const ch = mesh();
  h.update(id);
  for (const k of Object.keys(ch).sort()) {
    const v = ch[k];
    if (ArrayBuffer.isView(v)) { h.update(`${k}:${(v as Uint8Array).byteLength}`); h.update(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)); }
    else if (Array.isArray(v) || (v && typeof v === 'object')) h.update(`${k}=${JSON.stringify(v)}`);
    else h.update(`${k}=${String(v)}`);
  }
  verts += Number((ch.positions as ArrayLike<number>).length) / 3; tris += Number((ch.indices as ArrayLike<number>).length) / 3; n++;
}
console.log(JSON.stringify({ tile, described, pands: n, vertices: verts, triangles: tris, narrowFacetWindows: process.env.NARROW_FACET_WINDOWS ?? '(unset)', sha256: h.digest('hex') }));
