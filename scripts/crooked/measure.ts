/**
 * Bent old houses (src/canalRecall/crooked/crooked.ts) over whole tiles, straight against bent, on the game's own path:
 * how many are bent and how far, what it adds (triangles, bytes, build time), and whether the eye can see between two
 * neighbours where it could not before. Rays go from the street at both ends of each bent front, up and down the seam, from
 * the left, straight on and from the right; a ray that met a wall facing it when straight and meets none when bent is a hole.
 *
 *   node --import tsx scripts/crooked/measure.ts --tiles 8414/5383 [--near lat,lng,metres] [--amount 1]
 */
import fs from 'node:fs';
import '../world/useBrowserMath.ts';
import { PreviewSession } from '../house-preview/preview.ts';
import { shellStreets, shellProfiles } from '../world/shellBake.ts';
import type { Feature } from '../world/pipeline.ts';
import { buildFeatureChunk, crookedIn } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { BuildingContextIndex } from '../../src/canalRecall/buildingContextIndex.ts';
import { boxOf, coveredPands } from '../look/open-seam-census.ts';
import { SegmentGrid } from '../../src/canalRecall/streetFronts.ts';
import { setModelled, withModelled } from '../../src/canalRecall/crooked/modelled.ts';
import { bent, type Crooked } from '../../src/canalRecall/crooked/crooked.ts';

const ROOT = new URL('../../', import.meta.url).pathname;
const opt = (k: string): string | undefined => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
type Arrays = { positions: Float32Array; indices: Uint32Array };

/** Nearest front-facing hit along a ray, metres, or Infinity. Triangles by a 2 m grid of the map. */
function caster({ positions: p, indices }: Arrays): (o: readonly number[], d: readonly number[], far: number) => number {
  const cells = new Map<string, number[]>(), C = 2;
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [indices[t] * 3, indices[t + 1] * 3, indices[t + 2] * 3];
    const x0 = Math.min(p[a], p[b], p[c]), x1 = Math.max(p[a], p[b], p[c]), y0 = Math.min(p[a + 1], p[b + 1], p[c + 1]), y1 = Math.max(p[a + 1], p[b + 1], p[c + 1]);
    for (let i = Math.floor(x0 / C); i <= Math.floor(x1 / C); i++) for (let j = Math.floor(y0 / C); j <= Math.floor(y1 / C); j++) { const k = `${i},${j}`; (cells.get(k) ?? cells.set(k, []).get(k)!).push(t); }
  }
  return (o, d, far) => {
    let best = Infinity;
    const seen = new Set<string>();
    for (let s = 0; s <= far; s += 0.5) {
      const k = `${Math.floor((o[0] + d[0] * s) / C)},${Math.floor((o[1] + d[1] * s) / C)}`;
      if (seen.has(k)) continue; seen.add(k);
      for (const t of cells.get(k) ?? []) {
        const [a, b, c] = [indices[t] * 3, indices[t + 1] * 3, indices[t + 2] * 3];
        const e1 = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], e2 = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]];
        const h = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]], det = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2];
        if (det < 1e-9) continue;
        const q = [o[0] - p[a], o[1] - p[a + 1], o[2] - p[a + 2]], u = (q[0] * h[0] + q[1] * h[1] + q[2] * h[2]) / det;
        if (u < 0 || u > 1) continue;
        const r = [q[1] * e1[2] - q[2] * e1[1], q[2] * e1[0] - q[0] * e1[2], q[0] * e1[1] - q[1] * e1[0]], v = (d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / det;
        if (v < 0 || u + v > 1) continue;
        const w = (e2[0] * r[0] + e2[1] * r[1] + e2[2] * r[2]) / det;
        if (w > 0 && w < best) best = w;
      }
    }
    return best;
  };
}

/** Everything a ray passes, back faces too, in the front's own frame: along it, out of it, up. */
function why(o: number[], d: number[], c: Crooked, at: object, { positions: p, indices, ranges }: Arrays & { ranges: { id: string; start: number; count: number }[] }): void {
  const met: [number, string][] = [], f = c.front;
  for (const r of ranges) for (let t = 0; t < indices.length; t += 3) {
    if (indices[t] < r.start || indices[t] >= r.start + r.count) continue;
    const [A, B, C] = [0, 1, 2].map(i => [0, 1, 2].map(k => p[indices[t + i] * 3 + k])), sub = (u: number[], v: number[]) => u.map((x, i) => x - v[i]), cross = (u: number[], v: number[]) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], dot = (u: number[], v: number[]) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    const e1 = sub(B, A), e2 = sub(C, A), h = cross(d, e2), det = dot(e1, h); if (Math.abs(det) < 1e-9) continue;
    const q = sub(o, A), u = dot(q, h) / det, k = cross(q, e1), v = dot(d, k) / det, w = dot(e2, k) / det;
    if (u < 0 || v < 0 || u + v > 1 || w < 0 || w > 30) continue;
    const x = o[0] + d[0] * w - f.x, y = o[1] + d[1] * w - f.y;
    met.push([w, `${r.id.slice(-6)} ${det > 0 ? 'front' : 'back'} (${(x * f.ux + y * f.uy).toFixed(2)}, ${(x * f.nx + y * f.ny).toFixed(2)}, ${(o[2] + d[2] * w).toFixed(2)})`]);
  }
  console.log(JSON.stringify(at), met.sort((a, b) => a[0] - b[0]).slice(0, 5).map(m => m[1]).join(' | ') || 'nothing');
}

const hit = (cast: ReturnType<typeof caster>, [o, d]: [number[], number[]]): number => cast(o, d, 16);
setModelled(JSON.parse(fs.readFileSync(`${ROOT}public/canal-drive/models/covers.json`, 'utf8')));
const session = new PreviewSession(), covered = coveredPands(), amount = Number(opt('--amount') ?? 1);
const set = (v: number): void => { (globalThis as { __canalRecallCrooked?: number }).__canalRecallCrooked = v; };
for (const tile of (opt('--tiles') ?? '8414/5383').split(',')) {
  const all = (await session.rows(tile)).map(r => r.styled && withModelled(r.styled as Feature & { properties: Record<string, unknown> }) as Feature).filter(f => f?.geometry);
  const near = opt('--near')?.split(',').map(Number), within = (f: Feature) => { const [x0, y0, x1, y1] = boxOf(f); return !near || Math.hypot(((x0 + x1) / 2 - near[1]) * 67_960, ((y0 + y1) / 2 - near[0]) * 111_320) < (near[2] ?? 200); };
  const styled = all.filter(f => within(f) && !covered.has(String(f.properties.id).replace(/^.*\./, '')));
  const context = new BuildingContextIndex(all, boxOf).neighbors(styled, () => false), streets = shellStreets(ROOT, all as never), profiles = shellProfiles(ROOT);
  const build = (v: number) => { set(v); const t = performance.now(); return { chunk: buildFeatureChunk(styled as never, 'photo', 'walls', streets, profiles, context as never), ms: performance.now() - t }; };
  build(0);
  const straight = build(0), crook = build(amount), again = [build(0).ms, build(amount).ms];
  set(amount);
  const houses = [...crookedIn(styled as never, [...styled, ...context] as never, new SegmentGrid(streets))] as [string, Crooked][];
  const over = (what: (c: Crooked) => number, m: number) => houses.filter(([, c]) => what(c) >= m).length;
  console.log(`${tile}: ${styled.length} houses drawn by rule (${all.filter(f => within(f) && covered.has(String(f.properties.id).replace(/^.*\./, ''))).length} more have a hand-made model), ${houses.length} bent`);
  console.log(`  top out over the street 10 cm or more: ${over(c => c.forward * c.heightM, 0.1)}, 30 cm: ${over(c => c.forward * c.heightM, 0.3)}; a floor 3 cm or more off level: ${over(c => c.slope * c.front.w, 0.03)}, 8 cm: ${over(c => c.slope * c.front.w, 0.08)}`);
  const n = (c: { indices: Uint32Array }) => c.indices.length / 3, added = n(crook.chunk) - n(straight.chunk);
  console.log(`  triangles ${n(straight.chunk)} -> ${n(crook.chunk)} (+${(added / n(straight.chunk) * 100).toFixed(1)} %), vertices ${straight.chunk.vertexCount} -> ${crook.chunk.vertexCount}; build ${Math.min(straight.ms, again[0]).toFixed(0)} -> ${Math.min(crook.ms, again[1]).toFixed(0)} ms`);
  if (opt('--show')) for (const [id, c] of houses) if (opt('--show')!.split(',').some(k => id.includes(k))) console.log(`  ${id.replace(/^.*\./, '')} year ${all.find(f => f.properties.id === id)?.properties.constructionYear}: top ${(c.forward * c.heightM * 100).toFixed(0)} cm out, floors ${(c.slope * c.front.w * 100).toFixed(0)}-${(c.slopeTop * c.front.w * 100).toFixed(0)} cm off level, side walls ${c.aside.map(a => (a * c.heightM * 100).toFixed(0)).join(' and ')} cm`);
  const before = caster(straight.chunk), after = caster(crook.chunk), holes: string[] = [];
  let rays = 0, chance = 0;
  const every = Math.max(1, Math.floor(houses.length / 250));
  for (const [id, c] of houses.filter((_, i) => i % every === 0)) for (const end of [0, c.front.w]) for (let z = 4; z < c.heightM - 0.3; z += 0.5) for (const side of [-1.5, -0.5, 0, 0.5, 1.5]) for (const off of [-0.06, -0.003, 0.003, 0.06]) {
    const f = c.front, at = [f.x + f.ux * (end + off), f.y + f.uy * (end + off)], ray = (q: readonly number[]): [number[], number[]] => {
      const o = [at[0] + f.nx * 4 + f.ux * side * 4, at[1] + f.ny * 4 + f.uy * side * 4, 1.8], d = [q[0] - o[0], q[1] - o[1], q[2] - o[2]], l = Math.hypot(...d as [number, number, number]);
      return [o, d.map(v => v / l)];
    };
    const [o, d] = ray([...at, z]), a = before(o, d, 16);
    // A seam has wall on both sides of it: the free end of a house, or the sky over a lower one, is none.
    const solid = (by: number) => Math.abs(hit(before, ray([at[0] + f.ux * by, at[1] + f.uy * by, z + 0.1])) - a) < 1;
    if (a === Infinity || !solid(-0.2) || !solid(0.2)) continue;
    rays++;
    // The same ray a finger higher on the straight house: what the grid of rays misses by chance (edges of triangles).
    const [o1, d1] = ray([at[0], at[1], z + 0.02]);
    if (before(o1, d1, 16) === Infinity) chance++;
    const [o2, d2] = ray(bent(c, at[0], at[1], z));
    // With no wall a hand to either side it is the sky over a roof that sank, not a slit.
    if (after(o2, d2, 16) === Infinity && [-0.3, 0.3].some(by => after(...ray(bent(c, at[0] + f.ux * by, at[1] + f.uy * by, z)), 16) === Infinity)) continue;
    if (after(o2, d2, 16) === Infinity && process.argv.includes('--why') && id.endsWith(opt('--why')!)) why(o2, d2, c, { end: +end.toFixed(2), z, side, off, d: +a.toFixed(2) }, crook.chunk as never);
    if (after(o2, d2, 16) === Infinity) holes.push(`${id.replace(/^.*\./, '')} ${end ? 'end' : 'start'} ${z.toFixed(1)} m`);
  }
  const by = new Map<string, number>(); for (const h of holes) { const k = h.replace(/ \S+ m$/, ''); by.set(k, (by.get(k) ?? 0) + 1); }
  console.log(`  seen through at seams: ${holes.length} of ${rays} rays (${chance} by chance on straight houses), ${by.size} house ends; one house in ${every} looked at`);
  for (const [k, v] of [...by].sort((a, b) => b[1] - a[1]).slice(0, 12)) console.log(`    ${k}: ${v}, ${holes.filter(h => h.startsWith(k)).slice(0, 3).map(h => h.split(' ').slice(2).join(' ')).join(', ')}`);
}
process.exit(0);
