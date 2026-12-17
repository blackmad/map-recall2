// Party-wall gap audit (lane faces-20261217; src/canalRecall/partyWallGaps.ts): for every pair of footprints that share an
// edge, the drawn near-tier walls (scripts/world/pipeline.ts loadTile + buildFeatureChunk 'walls', the tile's features as
// context, as extras-census.ts builds them) must meet within 5 cm near each end of the shared run, at every storey cut
// both buildings reach. Prints the count of run ends over 5 cm, the split by cause, and the worst.
//   npx tsx scripts/feedback/party-wall-gaps.ts [--tiles=8413/5384,...|--at=lng,lat] [--json=out.json] [--top=20]
//     [--pin=<idA>|<idB>,...]   named regressions: exit 1 when a pinned pair has a run end over 5 cm (any cause)
//   npm run check:party-wall-gaps   the feedback pins (db01db2e Kinkerstraat, 5f6f820c Prinsengracht; its second pair,
//   173855 | 253893, is a jagged boundary of sub-1.5 m edges the sliver seams do not reach)
// Causes: `data` (the footprints themselves stand apart by more than 5 cm, BAG), `drawn` (the footprints touch, the
// mesh does not). Landmark-drawn buildings (GLB) are not in the walls chunk: a run with one is not judged.
import '../world/useBrowserMath.js';
import fs from 'node:fs';
import path from 'node:path';
import { EXTRACT, ROOT, gameChain, loadTile, type Feature } from '../world/pipeline.js';
import { shellProfiles, shellStreets } from '../world/shellBake.js';
import { ORIGIN, buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.js';
import { GAP_M, partyWallGaps, sharedRuns, sliceAt, type Segment, type XY } from '../../src/canalRecall/partyWallGaps.js';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const tileOf = (lng: number, lat: number) => {
  const n = 2 ** 14, r = lat * Math.PI / 180;
  return `${Math.floor((lng + 180) / 360 * n)}/${Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n)}`;
};
const dir = path.join(EXTRACT, 'building-tiles/14');
const at = arg('at')?.split(',').map(Number);
const tiles = arg('tiles')?.split(',') ?? (at ? [tileOf(at[0], at[1])] : fs.readdirSync(dir).flatMap(x => fs.readdirSync(path.join(dir, x)).map(y => `${x}/${y.replace(/\.geojson\.gz$/, '')}`)));
const KX = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), KY = 110_540;
const toLocal = ([lng, lat]: number[]): XY => [(lng - ORIGIN.lng) * KX, (lat - ORIGIN.lat) * KY];
const toLngLat = ([x, y]: XY) => [+(ORIGIN.lng + x / KX).toFixed(6), +(ORIGIN.lat + y / KY).toFixed(6)];
const baseId = (rangeId: string) => /^(NL\.IMBAG\.Pand\.\d+|[wr]\d+)/.exec(rangeId)?.[1] ?? rangeId;

type Row = { tile: string; a: string; b: string; at: number[]; z: number; gapM: number; sep: number; cause: 'data' | 'drawn' };
const rows: Row[] = [];
let runEnds = 0, judged = 0;
const chain = gameChain();
for (const tile of tiles) {
  const features = (await loadTile(tile, chain)).map(r => r.styled) as Feature[];
  if (!features.length) continue;
  const chunk = buildFeatureChunk(features, 'photo', 'walls', shellStreets(ROOT, features), shellProfiles(ROOT), features);
  // Triangles per building (the chunk's ranges are vertex ranges; triangles index inside their building's range).
  const owner = new Int32Array(chunk.vertexCount).fill(-1);
  const index = new Map<string, number>();
  const ids = features.map(f => String((f.properties as any)?.id ?? ''));
  ids.forEach((id, i) => index.set(id, i));
  for (const r of chunk.ranges) { const i = index.get(baseId(r.id)); if (i !== undefined) owner.fill(i, r.start, r.start + r.count); }
  const trisOf = new Map<number, number[]>();
  for (let t = 0; t + 2 < chunk.indices.length; t += 3) {
    const o = owner[chunk.indices[t]];
    if (o < 0) continue;
    // Walls only (a face within ~6 deg of vertical): above the eaves a pitched roof recedes from the front by design.
    const P = chunk.positions, [i0, i1, i2] = [chunk.indices[t], chunk.indices[t + 1], chunk.indices[t + 2]];
    const ux = P[i1 * 3] - P[i0 * 3], uy = P[i1 * 3 + 1] - P[i0 * 3 + 1], uz = P[i1 * 3 + 2] - P[i0 * 3 + 2];
    const vx = P[i2 * 3] - P[i0 * 3], vy = P[i2 * 3 + 1] - P[i0 * 3 + 1], vz = P[i2 * 3 + 2] - P[i0 * 3 + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.hypot(nx, ny, nz);
    if (!nl || Math.abs(nz) / nl > 0.1) continue;
    (trisOf.get(o) ?? trisOf.set(o, []).get(o)!).push(chunk.indices[t], chunk.indices[t + 1], chunk.indices[t + 2]);
  }
  const zRange = new Map<number, [number, number]>();
  for (const [i, tris] of trisOf) { let lo = Infinity, hi = -Infinity; for (const v of tris) { const z = chunk.positions[v * 3 + 2]; if (z < lo) lo = z; if (z > hi) hi = z; } zRange.set(i, [lo, hi]); }
  // Outer rings in local metres (the first polygon of a multipolygon too: each part is its own ring here).
  const rings: XY[][] = [], ringOwner: number[] = [];
  features.forEach((f, i) => {
    const g: any = f.geometry;
    const polys = g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : [];
    for (const p of polys) { rings.push(p[0].map(toLocal)); ringOwner.push(i); }
  });
  // Candidate pairs from a 20 m grid over the rings' boxes.
  const cell = 20, grid = new Map<string, number[]>();
  rings.forEach((r, k) => {
    const xs = r.map(p => p[0]), ys = r.map(p => p[1]);
    for (let gx = Math.floor(Math.min(...xs) / cell); gx <= Math.floor(Math.max(...xs) / cell); gx++)
      for (let gy = Math.floor(Math.min(...ys) / cell); gy <= Math.floor(Math.max(...ys) / cell); gy++) { const key = `${gx},${gy}`; (grid.get(key) ?? grid.set(key, []).get(key)!).push(k); }
  });
  const pairs = new Set<string>();
  for (const list of grid.values()) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (ringOwner[list[i]] !== ringOwner[list[j]]) pairs.add(list[i] < list[j] ? `${list[i]},${list[j]}` : `${list[j]},${list[i]}`);
  const runs = sharedRuns(rings, [...pairs].map(s => s.split(',').map(Number) as [number, number]))
    .map(r => ({ ...r, a: ringOwner[r.a], b: ringOwner[r.b] }));
  const cache = new Map<string, Segment[]>();
  const cuts = (i: number, z: number) => { const k = `${i}@${z}`; let s = cache.get(k); if (!s) cache.set(k, s = sliceAt(chunk.positions, trisOf.get(i) ?? [], z)); return s; };
  const heights = (a: number, b: number) => {
    const ra = zRange.get(a), rb = zRange.get(b);
    if (!ra || !rb) return [];
    // Storey walls only: up to 60 % of the lower building's height. Above, a neck or step gable narrows inside its lot
    // by design and shows sky beside it (the first run counted those, 2 m 'gaps' on every canal row).
    const h = (i: number) => Number((features[i].properties as any)?.height) || (zRange.get(i)![1] - zRange.get(i)![0]);
    const lo = Math.max(ra[0], rb[0]), hi = Math.min(lo + 0.6 * Math.min(h(a), h(b)), Math.min(ra[1], rb[1]) - 1);
    const out: number[] = [];
    for (let z = lo + 1.5; z <= hi; z += 2) out.push(+z.toFixed(2));
    return out;
  };
  runEnds += runs.length * 2;
  const found = partyWallGaps(runs, cuts, heights);
  judged += found.length;
  for (const g of found) if (g.gapM > GAP_M) rows.push({ tile, a: ids[g.a], b: ids[g.b], at: toLngLat(g.at), z: g.z, gapM: +g.gapM.toFixed(3), sep: +g.sep.toFixed(3), cause: g.sep > GAP_M ? 'data' : 'drawn' });
  if (tiles.length > 1) process.stderr.write(`${tile}: ${runs.length} runs, ${rows.length} gaps so far\n`);
}
const by = (c: string) => rows.filter(r => r.cause === c);
console.log(`party-wall run ends ${runEnds}, judged (both drawn) ${judged}, over ${GAP_M * 100} cm ${rows.length}: data ${by('data').length}, drawn ${by('drawn').length}`);
const top = Number(arg('top') ?? 20);
for (const r of [...rows].sort((p, q) => q.gapM - p.gapM).slice(0, top)) console.log(`  ${r.cause} ${r.gapM} m (footprints ${r.sep} m) z ${r.z} at ${r.at.join(',')} ${r.a} | ${r.b}`);
const pins = (arg('pin') ?? '').split(',').filter(Boolean).map(p => p.split('|').map(id => (id.startsWith('NL.') || /^[wr]\d/.test(id) ? id : `NL.IMBAG.Pand.${id}`)));
let failed = 0;
for (const [a, b] of pins) {
  const hit = rows.filter(r => (r.a === a && r.b === b) || (r.a === b && r.b === a));
  console.log(`pin ${a} | ${b}: ${hit.length ? `FAIL ${hit.map(r => `${r.gapM} m at z ${r.z}`).join(', ')}` : 'meets within 5 cm'}`);
  if (hit.length) failed++;
}
if (arg('json')) fs.writeFileSync(arg('json')!, JSON.stringify(rows, null, 1));
if (failed) process.exit(1);
