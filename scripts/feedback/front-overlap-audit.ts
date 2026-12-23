// Surfaces of the near city that lie in one plane, overlap and differ in colour: they flicker as the rider moves
// (notes 9a61e03a, c75f2445, 3d969bc6). Works on the finished chunk, so it sees what the per-front check
// (shopProps/coplanar.ts) cannot: a shop front against its own wall, and one shop's front against its neighbour's.
//   npx tsx scripts/feedback/front-overlap-audit.ts --at=lng,lat [--r=150] [--list=20]
import '../world/useBrowserMath.js';
import { ROOT, gameChain, loadTile, type Feature } from '../world/pipeline.js';
import { shellProfiles, shellStreets } from '../world/shellBake.js';
import { ORIGIN, buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.js';
import { polygonArea, subtractConvex, type Point2 } from '../../src/canalRecall/coplanarSurfaces.js';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const [lng, lat] = arg('at')!.split(',').map(Number), R = Number(arg('r') ?? 150);
const n14 = 2 ** 14, rl = lat * Math.PI / 180;
const tile = `${Math.floor((lng + 180) / 360 * n14)}/${Math.floor((1 - Math.log(Math.tan(rl) + 1 / Math.cos(rl)) / Math.PI) / 2 * n14)}`;
const cx = (lng - ORIGIN.lng) * 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), cy = (lat - ORIGIN.lat) * 110_540;
const all = (await loadTile(tile, gameChain())).map(r => r.styled) as Feature[];
const near = all.filter(f => { let c: any = f.geometry.coordinates; while (Array.isArray(c[0])) c = c[0]; return Math.hypot((c[0] - ORIGIN.lng) * 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180) - cx, (c[1] - ORIGIN.lat) * 110_540 - cy) < R; });
type Tri = { id: string; part: string; n: number[]; d: number; p: number[][]; ink: string };
const planes = new Map<string, Tri[]>();
for (const mode of ['walls', 'extras'] as const) {
  const c: any = buildFeatureChunk(near, 'photo', mode, shellStreets(ROOT, all), shellProfiles(ROOT), all);
  const owner = new Array<string>(c.vertexCount);
  for (const r of c.ranges) owner.fill(r.id.replace('NL.IMBAG.Pand.', ''), r.start, r.start + r.count);
  if (process.argv.includes('--keys')) console.log(mode, Object.keys(c).join(' '));
  const layers = c.layers ?? c.layer, tints = c.tints ?? c.tint, stride = tints ? tints.length / c.vertexCount : 0;
  for (let i = 0; i < c.indices.length; i += 3) {
    const v = [c.indices[i], c.indices[i + 1], c.indices[i + 2]], p = v.map(k => [c.positions[k * 3], c.positions[k * 3 + 1], c.positions[k * 3 + 2]]);
    const u = [0, 1, 2].map(k => p[1][k] - p[0][k]), w = [0, 1, 2].map(k => p[2][k] - p[0][k]);
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...n); if (l < 1e-6) continue; n = n.map(x => x / l);
    if (Math.abs(n[2]) > 0.05) continue;
    const t: Tri = { id: owner[v[0]], part: `${mode}:${layers?.[v[0]]}`, n, d: n[0] * p[0][0] + n[1] * p[0][1], p, ink: `${layers?.[v[0]]}/${[0, 1, 2].map(k => Math.round((tints?.[v[0] * stride + k] ?? 0) * 50))}` };
    const key = `${Math.round(Math.atan2(n[1], n[0]) * 60)}`;
    (planes.get(key) ?? planes.set(key, []).get(key)!).push(t);
  }
}
const ccw = (q: Point2[]) => ((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) < 0 ? q.toReversed() : q);
const kinds = new Map<string, { m2: number; pairs: Set<string> }>(), worst = new Map<string, number>(), at = new Map<string, string>();
for (const list of planes.values()) {
  list.sort((a, b) => a.d - b.d);
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length && list[j].d - list[i].d < 0.03; j++) {
    const a = list[i], b = list[j];
    if (a.ink === b.ink || a.n[0] * b.n[0] + a.n[1] * b.n[1] < 0.9998) continue;
    const mid = b.p[0], off = a.n[0] * mid[0] + a.n[1] * mid[1] - a.d; // at the place itself: origins are kilometres away
    if (Math.abs(off) > 0.0015) continue;
    const to2 = (q: number[]): Point2 => [q[1] * a.n[0] - q[0] * a.n[1], q[2]];
    const A = a.p.map(to2), B = b.p.map(to2);
    if (Math.max(...A.map(q => q[0])) <= Math.min(...B.map(q => q[0])) || Math.max(...B.map(q => q[0])) <= Math.min(...A.map(q => q[0])) || Math.max(...A.map(q => q[1])) <= Math.min(...B.map(q => q[1])) || Math.max(...B.map(q => q[1])) <= Math.min(...A.map(q => q[1]))) continue;
    const ca = ccw(A), area = polygonArea(ca) - subtractConvex(ca, ccw(B)).reduce((s, q) => s + polygonArea(q), 0);
    if (area < 1e-3) continue;
    const kind = `${a.id === b.id ? 'same pand' : 'neighbours'}  ${[a.part, b.part].sort().join(' + ')}`, who = [...new Set([a.id, b.id])].sort().join(' + ');
    const e = kinds.get(kind) ?? kinds.set(kind, { m2: 0, pairs: new Set() }).get(kind)!;
    e.m2 += area; e.pairs.add(who);
    const key = `${who}  ${kind}`, spot = `${(ORIGIN.lng + mid[0] / (111_320 * Math.cos(ORIGIN.lat * Math.PI / 180))).toFixed(6)},${(ORIGIN.lat + mid[1] / 110_540).toFixed(6)} z ${mid[2].toFixed(1)}, facing ${Math.round(Math.atan2(a.n[0], a.n[1]) * 180 / Math.PI)}°`;
    if (!at.has(key)) at.set(key, spot); worst.set(`${who}  ${kind}`, (worst.get(`${who}  ${kind}`) ?? 0) + area);
  }
}
const sum = [...kinds.values()].reduce((s, e) => s + e.m2, 0);
console.log(`${tile}, ${near.length} buildings within ${R} m of ${lng},${lat}: ${sum.toFixed(1)} m2 of overlapping surfaces in one plane`);
for (const [k, e] of [...kinds].sort((a, b) => b[1].m2 - a[1].m2).slice(0, 12)) console.log(`  ${e.m2.toFixed(2)} m2  ${e.pairs.size} places  ${k}`);
for (const [k, m] of [...worst].sort((a, b) => b[1] - a[1]).slice(0, Number(arg('list') ?? 6))) console.log(`     ${m.toFixed(2)}  ${k}  at ${at.get(k)}`);
