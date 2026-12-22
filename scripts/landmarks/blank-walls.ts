/**
 * Blank walls a rider can see, on every model the game places (David 2026-12-22: "should we have a more general
 * double-check pass for overly windowless walls in GLBs?").
 *
 *   node --import tsx scripts/landmarks/blank-walls.ts                    # the gate: every model, exit 1 on a new blank wall
 *   node --import tsx scripts/landmarks/blank-walls.ts --id=nieuwe-kerk   # one or more models (comma list), with their patches
 *   node --import tsx scripts/landmarks/blank-walls.ts --out=<file.json>  # the ranked list, worst first
 *
 * The patches come from src/canalRecall/landmarks/blankElevation.ts. A patch counts when at least SEEN_MIN metres of
 * street or path within REACH_M look at it over the neighbouring roofs, and when no neighbour stands against it (a party
 * wall above a lower house). Rank = area x metres of street that see it.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {allSpecs, buildingsIn, readJson, ROOT} from '../lib/placedFootprints';
import {loadMaterialSoup} from './material-soup';
import {placementFor, type SignatureModelSpec} from '../../src/canalRecall/landmarks/signaturePlacement';
import {blankPatches, CLASS_CODE, surfaceClass, type BlankPatch, type ElevationSoup} from '../../src/canalRecall/landmarks/blankElevation';

export const REACH_M = 60, SEEN_MIN = 8, EYE_M = 1.7, STEP_ALONG_M = 4;
type LngLat = readonly [number, number];
const KY = 110_574, kx = (lat: number) => 111_320 * Math.cos(lat * Math.PI / 180);

/** A model's triangles in east/up/south metres round its anchor, as the game places it. */
export async function placedSoup(spec: SignatureModelSpec, file: string): Promise<{soup: ElevationSoup; anchor: LngLat; place: {deg: number; scale: number; origin: number[]; mirror: boolean} | null}> {
  const m = await loadMaterialSoup(file), P = m.positions, cls = m.materials.map(x => CLASS_CODE[surfaceClass(x)]);
  const triClass = Uint8Array.from(m.triMaterial, i => cls[i] ?? CLASS_CODE.wall), out = new Float32Array(P.length), mir = spec.mirror ? -1 : 1;
  let anchor: LngLat, deg: number, k = 1, c = [0, 0, 0], basis = spec.surveyed?.horizontalBasis;
  if (spec.surveyed) { anchor = spec.surveyed.anchor as LngLat; deg = spec.surveyed.northOffsetDegrees ?? 0; }
  else {
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < P.length; i++) { const a = i % 3; min[a] = Math.min(min[a], P[i]); max[a] = Math.max(max[a], P[i]); }
    const p = placementFor(spec, {min: min as never, max: max as never});
    anchor = p.anchor as LngLat; deg = p.modelRotationDegrees - 90; k = p.scale; c = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2]; basis = undefined;
  }
  const r = deg * Math.PI / 180, xv = basis ? basis.x : [Math.cos(r), Math.sin(r)], zv = basis ? [-basis.y[0], -basis.y[1]] : [-Math.sin(r), Math.cos(r)];
  for (let i = 0; i < P.length; i += 3) {
    const x = (P[i] - c[0]) * k * mir, y = (P[i + 1] - c[1]) * k, z = (P[i + 2] - c[2]) * k;
    out[i] = xv[0] * x + zv[0] * z; out[i + 1] = y; out[i + 2] = xv[1] * x + zv[1] * z;
  }
  return {soup: {positions: out, indices: m.indices, triClass}, anchor, place: basis ? null : {deg, scale: k, origin: c, mirror: !!spec.mirror}};
}

// Points every STEP_ALONG_M along everything a rider can ride or look from, on a 50 m grid (local metres round the Dam).
const O: LngLat = [4.8926, 52.3731], KX = kx(O[1]);
const xy = (p: LngLat): [number, number] => [(p[0] - O[0]) * KX, (O[1] - p[1]) * KY];
const NOT_RIDDEN = /^(motorway|trunk|busway)/;
let streetGrid: Map<string, {x: number; y: number; name: string}[]> | undefined;
function streets() {
  if (streetGrid) return streetGrid;
  streetGrid = new Map();
  for (const s of readJson(`${ROOT}/public/data/extracts/amsterdam/streets-routing.json`) as {name: string; highway: string; path: [number, number][]}[]) {
    if (NOT_RIDDEN.test(s.highway)) continue;
    let left = 0;
    for (let i = 0; i + 1 < s.path.length; i++) {
      const [ax, ay] = xy([s.path[i][1], s.path[i][0]]), [bx, by] = xy([s.path[i + 1][1], s.path[i + 1][0]]), l = Math.hypot(bx - ax, by - ay);
      let d = left;
      for (; d < l; d += STEP_ALONG_M) { const x = ax + (bx - ax) * d / l, y = ay + (by - ay) * d / l, k = `${Math.floor(x / 50)},${Math.floor(y / 50)}`; (streetGrid.get(k) ?? streetGrid.set(k, []).get(k)!).push({x, y, name: s.name}); }
      left = d - l;
    }
  }
  return streetGrid;
}

interface Block {id: string; h: number; rings: [number, number][][]; box: [number, number, number, number]}
const inRing = (x: number, y: number, r: [number, number][]) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const inside = (x: number, y: number, b: Block) => x >= b.box[0] && x <= b.box[2] && y >= b.box[1] && y <= b.box[3] && b.rings.some(r => inRing(x, y, r));

export interface SeenPatch extends BlankPatch {id: string; at: LngLat; seenM: number; street: string; party: boolean; rank: number}

/** Which patches of a placed model are seen, from how much street, and whether a neighbour stands against them. */
export function seen(spec: SignatureModelSpec, anchor: LngLat, patches: BlankPatch[]): SeenPatch[] {
  const own = new Set(spec.suppressOsmIds ?? []), m = kx(anchor[1]), [ax, ay] = xy(anchor);
  return patches.map(p => {
    const cx = ax + p.centre[0], cy = ay + p.centre[2], r = p.bearingDeg * Math.PI / 180, nx = Math.sin(r), ny = -Math.cos(r), tx = -ny, ty = nx;
    const at: LngLat = [anchor[0] + p.centre[0] / m, anchor[1] - p.centre[2] / KY], pad = (REACH_M + p.widthM) / 60_000;
    const blocks: Block[] = buildingsIn({w: at[0] - pad, e: at[0] + pad, s: at[1] - pad, n: at[1] + pad}).filter(b => !own.has(b.id)).map(b => {
      const rings = b.rings.map(q => q.map(v => xy(v as unknown as LngLat))), f = rings.flat();
      return {id: b.id, h: b.height ?? 8, rings, box: [Math.min(...f.map(v => v[0])), Math.min(...f.map(v => v[1])), Math.max(...f.map(v => v[0])), Math.max(...f.map(v => v[1]))] as [number, number, number, number]};
    }).filter(b => Math.hypot(Math.max(b.box[0] - cx, 0, cx - b.box[2]), Math.max(b.box[1] - cy, 0, cy - b.box[3])) < REACH_M);
    const along = [-0.35, 0, 0.35].map(k => [cx + tx * p.widthM * k, cy + ty * p.widthM * k] as const);
    const party = along.filter(([x, y]) => blocks.some(b => inside(x + nx * 0.8, y + ny * 0.8, b))).length >= 2;
    let seenN = 0; const names = new Map<string, number>(), R = Math.ceil((REACH_M + 10) / 50), gx = Math.floor(cx / 50), gy = Math.floor(cy / 50);
    for (let i = gx - R; i <= gx + R; i++) for (let j = gy - R; j <= gy + R; j++) for (const q of streets().get(`${i},${j}`) ?? []) {
      const dx = q.x - cx, dy = q.y - cy, d = Math.hypot(dx, dy), front = dx * nx + dy * ny;
      if (d > REACH_M || front < 1 || front / d < 0.34) continue; // flatter than 20 degrees along the wall: not read as a wall
      // Seen when the sight line to at least two of three points clears every roof between.
      let clear = 0;
      for (const [x, y] of along) {
        const l = Math.hypot(q.x - x, q.y - y), n = Math.ceil(l / 1.5); let ok = true;
        for (let s = 1; s < n && ok; s++) { const f = s / n, z = EYE_M + (p.centre[1] - EYE_M) * f, sx = q.x + (x + nx * 0.4 - q.x) * f, sy = q.y + (y + ny * 0.4 - q.y) * f; ok = !blocks.some(b => b.h > z && inside(sx, sy, b)); }
        if (ok) clear++;
      }
      if (clear >= 2) { seenN++; names.set(q.name, (names.get(q.name) ?? 0) + 1); }
    }
    const seenM = seenN * STEP_ALONG_M;
    return {...p, id: spec.id, at: [+at[0].toFixed(6), +at[1].toFixed(6)] as LngLat, seenM, street: [...names].filter(n => n[0]).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '', party, rank: Math.round(p.areaM2 * seenM / 10)};
  });
}

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);

async function main() {
  const ids = arg('id')?.split(','), [k, n] = (arg('shard') ?? '0/1').split('/').map(Number);
  const specs = allSpecs().filter(s => !ids || ids.includes(s.id)).filter((_, i) => i % n === k), rows: SeenPatch[] = [];
  let models = 0;
  for (const s of specs) {
    const file = path.join(ROOT, 'public/canal-drive', s.modelUrl.replace(/^\.\//, '').replace(/\?.*$/, ''));
    if (!fs.existsSync(file)) continue;
    models++;
    const t = Date.now(), {soup, anchor} = await placedSoup(s, file), patches = seen(s, anchor, blankPatches(soup));
    rows.push(...patches);
    if (Date.now() - t > 5000) console.error(`${s.id}: ${Date.now() - t} ms`);
  }
  rows.sort((a, b) => b.rank - a.rank);
  if (arg('out')) fs.writeFileSync(arg('out')!, JSON.stringify({models, rows}, null, 0));
  const live = rows.filter(r => !r.party && r.seenM >= SEEN_MIN);
  console.log(`${models} models, ${rows.length} plain patches, ${live.length} seen from a street and not against a neighbour, on ${new Set(live.map(r => r.id)).size} models`);
  for (const r of ids ? rows : live.slice(0, 40)) console.log(`${r.id.padEnd(34)} ${r.widthM}x${r.heightM} m from ${r.bottomM} m, faces ${r.bearingDeg}, seen ${r.seenM} m ${r.street}${r.party ? ' PARTY' : ''} @ ${r.at[1]},${r.at[0]}`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
