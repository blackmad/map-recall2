// Near-coplanar facade parts (lane faces-20261217, flicker notes 9a61e03a / c75f2445 Oudezijds Voorburgwal, 7f9ec75c
// Buiten Oranjestraat): extras (facadeExtras.ts components, the near tier's extras chunk) whose faces lie parallel to
// and within a few centimetres in front of their own building's wall (the walls chunk), overlapping it. At riding
// distance the depth buffer cannot hold such a pair apart and the two flicker as the camera moves.
//   npx tsx scripts/feedback/near-coplanar.ts --at=lng,lat [--r=60] [--max=0.03]
// Prints, per component, the overlapping area (m²) by offset band, the buildings and the nearest offset.
import '../world/useBrowserMath.js';
import { ROOT, gameChain, loadTile, type Feature } from '../world/pipeline.js';
import { shellProfiles, shellStreets } from '../world/shellBake.js';
import { ORIGIN, buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.js';
import { extraUsage, type FlatTri } from '../../src/canalRecall/facadeExtras.js';
import { polygonArea, subtractConvex, type Point2 } from '../../src/canalRecall/coplanarSurfaces.js';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const [lng, lat] = arg('at')!.split(',').map(Number);
const R = Number(arg('r') ?? 60), MAX = Number(arg('max') ?? 0.03);
const n14 = 2 ** 14, rl = lat * Math.PI / 180;
const tile = `${Math.floor((lng + 180) / 360 * n14)}/${Math.floor((1 - Math.log(Math.tan(rl) + 1 / Math.cos(rl)) / Math.PI) / 2 * n14)}`;
const KX = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), KY = 110_540;
const cx = (lng - ORIGIN.lng) * KX, cy = (lat - ORIGIN.lat) * KY;

const features = (await loadTile(tile, gameChain())).map(r => r.styled) as Feature[];
const walls = buildFeatureChunk(features, 'photo', 'walls', shellStreets(ROOT, features), shellProfiles(ROOT), features);
type Built = { comp: string; tris: FlatTri[] };
let pending: Built[] = [];
const byBuilding = new Map<string, Built[]>();
extraUsage.built = (comp, _g, tris) => { pending.push({ comp, tris: tris.map(t => ({ ...t, p: t.p.map(v => [...v]) as any })) }); };
extraUsage.record = c => { if (pending.length) { (byBuilding.get(c.id) ?? byBuilding.set(c.id, []).get(c.id)!).push(...pending); pending = []; } };
buildFeatureChunk(features, 'photo', 'extras', shellStreets(ROOT, features), shellProfiles(ROOT), features);
extraUsage.built = null; extraUsage.record = null;

// Wall triangles per building near the point (vertical faces of the walls chunk).
type Tri = { p: number[][]; n: number[]; d: number };
const tri = (p: number[][]): Tri | null => {
  const u = [0, 1, 2].map(k => p[1][k] - p[0][k]), v = [0, 1, 2].map(k => p[2][k] - p[0][k]);
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(...n); if (l < 1e-8) return null; n = n.map(x => x / l);
  return { p, n, d: n[0] * p[0][0] + n[1] * p[0][1] + n[2] * p[0][2] };
};
const owner = new Array<string>(walls.vertexCount);
for (const r of walls.ranges) owner.fill(/^(NL\.IMBAG\.Pand\.\d+|[wr]\d+)/.exec(r.id)?.[1] ?? r.id, r.start, r.start + r.count);
const wallTris = new Map<string, Tri[]>();
for (let i = 0; i < walls.indices.length; i += 3) {
  const ids = [walls.indices[i], walls.indices[i + 1], walls.indices[i + 2]];
  const p = ids.map(v => [walls.positions[v * 3], walls.positions[v * 3 + 1], walls.positions[v * 3 + 2]]);
  if (Math.hypot(p[0][0] - cx, p[0][1] - cy) > R) continue;
  const t = tri(p); if (!t || Math.abs(t.n[2]) > 0.05) continue;
  (wallTris.get(owner[ids[0]]) ?? wallTris.set(owner[ids[0]], []).get(owner[ids[0]])!).push(t);
}
// In-plane 2D coordinates of a point on a vertical plane with normal n.
const to2 = (n: number[], q: number[]): Point2 => [q[0] * -n[1] + q[1] * n[0], q[2]];
const ccw = (poly: Point2[]) => ((poly[1][0] - poly[0][0]) * (poly[2][1] - poly[0][1]) - (poly[1][1] - poly[0][1]) * (poly[2][0] - poly[0][0]) < 0 ? poly.toReversed() : poly);
const tally = new Map<string, { area: number; bands: Record<string, number>; ids: Set<string>; min: number }>();
for (const [id, list] of byBuilding) {
  const own = wallTris.get(id); if (!own) continue;
  for (const b of list) for (const ft of b.tris) {
    const t = tri(ft.p as unknown as number[][]); if (!t || Math.abs(t.n[2]) > 0.05) continue;
    for (const w of own) {
      if (t.n[0] * w.n[0] + t.n[1] * w.n[1] < 0.9995) continue; // facing the same way
      const off = t.d - w.d; // in front of the wall by
      if (off < -1e-4 || off > MAX) continue;
      const a = ccw(t.p.map(q => to2(w.n, q))), c = ccw(w.p.map(q => to2(w.n, q)));
      const area = polygonArea(a) - subtractConvex(a, c).reduce((s, q) => s + polygonArea(q), 0);
      if (area < 1e-4) continue;
      const band = off < 0.001 ? '<1mm' : off < 0.005 ? '1-5mm' : off < 0.015 ? '5-15mm' : '15-30mm';
      const e = tally.get(b.comp) ?? tally.set(b.comp, { area: 0, bands: {}, ids: new Set(), min: Infinity }).get(b.comp)!;
      e.area += area; e.bands[band] = (e.bands[band] ?? 0) + area; e.ids.add(id); e.min = Math.min(e.min, off);
    }
  }
}
console.log(`tile ${tile}, ${wallTris.size} buildings within ${R} m; extras faces within ${MAX * 100} cm in front of their own wall:`);
for (const [comp, e] of [...tally].sort((p, q) => q[1].area - p[1].area)) console.log(`  ${comp}: ${e.area.toFixed(2)} m² on ${e.ids.size} buildings, nearest ${(e.min * 1000).toFixed(1)} mm, ${Object.entries(e.bands).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ')}  ${[...e.ids].slice(0, 3).join(' ')}`);
