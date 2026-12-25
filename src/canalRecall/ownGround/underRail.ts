// The street under a rail bridge (lane ground-tonight-20261218, V1; David on the Westerdokskade: "it's an opaque wall I can ride through").
//
// AHN has no ground under a deck; its interpolation climbs from the street to the railway's embankment beside it, so a
// street running flat under a wide viaduct stood on a hump of up to 2.7 m that reached into the deck: the deck's girders
// came down across the rider. Here each such street is brought back to the line between its own levels either side of the
// deck (underRailFloors.json, planned by scripts/own-ground/stage-under-rail.ts). The relief is only ever lowered, and
// beside the street it returns to the relief over FLOOR_BLEND_M.
import FLOORS from './underRailFloors.json' with { type: 'json' };
import { toLocal } from './groundStore.js';
import { emptyMesh, vertex, type MeshArrays } from './drape.js';
import type { Vec2 } from './surface.js';

/** Under a rail bridge: a street standing this far over the line between its ends is a hump, metres. */
export const HUMP_MIN_M = 0.4;
/** Joining gap between rail-covered stretches along a street (metres), default rim search window, max descending rim extension, and minimum slope (m/m) that counts as still descending an AHN hump flank. */
export const UNDER_RAIL_JOIN_M = 12, UNDER_RAIL_RIM_M = 15, UNDER_RAIL_RIM_MAX_M = 40, UNDER_RAIL_RIM_SLOPE = 0.05;

/**
 * Plans the [i0, i1] rim index spans along a 1 m-sampled street relief `z` with rail-bridge cover `under`.
 * Extends a rim past `UNDER_RAIL_RIM_M` while `z` is still descending steeply down an AHN hump flank (wide viaducts
 * or an adjacent motorway bridge such as Ringweg-Zuid on w183558810 or Dijksgracht on w1178529647/w328849644), and
 * merges consecutive runs whose rim windows meet on an unbroken hump (parallel bridges on w738245705).
 */
export function planUnderRailRuns(z: readonly number[], under: readonly boolean[]): [number, number][] {
  const n = z.length;
  const raw: [number, number][] = [];
  for (let i = 0; i < n; i++) if (under[i]) { const l = raw[raw.length - 1]; if (l && i - l[1] <= UNDER_RAIL_JOIN_M) l[1] = i; else raw.push([i, i]); }
  const findRims = (a: number, b: number): [number, number] => {
    let i0 = a, i1 = b;
    for (let i = a; i >= Math.max(0, a - UNDER_RAIL_RIM_M); i--) if (z[i] < z[i0]) i0 = i;
    for (let i = b; i <= Math.min(n - 1, b + UNDER_RAIL_RIM_M); i++) if (z[i] < z[i1]) i1 = i;
    const min0 = Math.max(0, a - UNDER_RAIL_RIM_MAX_M), max1 = Math.min(n - 1, b + UNDER_RAIL_RIM_MAX_M);
    while (i0 > min0 && !under[i0 - 1]) {
      let best = -1;
      for (let k = 1; k <= 3 && i0 - k >= min0 && !under[i0 - k]; k++) {
        if (z[i0 - k] < z[i0] - UNDER_RAIL_RIM_SLOPE * k && (best < 0 || z[i0 - k] < z[best])) best = i0 - k;
      }
      if (best < 0) break;
      i0 = best;
    }
    while (i1 < max1 && !under[i1 + 1]) {
      let best = -1;
      for (let k = 1; k <= 3 && i1 + k <= max1 && !under[i1 + k]; k++) {
        if (z[i1 + k] < z[i1] - UNDER_RAIL_RIM_SLOPE * k && (best < 0 || z[i1 + k] < z[best])) best = i1 + k;
      }
      if (best < 0) break;
      i1 = best;
    }
    return [i0, i1];
  };
  const spans = raw.map(([a, b]) => { const [i0, i1] = findRims(a, b); return { a, b, i0, i1 }; });
  const merged: typeof spans = [];
  for (const cur of spans) {
    const prev = merged[merged.length - 1];
    if (prev && (prev.i1 >= cur.i0 || cur.a - prev.b <= UNDER_RAIL_RIM_M * 2)) {
      let minGap = Infinity;
      for (let i = prev.b; i <= cur.a; i++) if (z[i] < minGap) minGap = z[i];
      if (minGap > Math.max(z[prev.i0], z[cur.i1]) + HUMP_MIN_M) {
        prev.b = cur.b;
        const [i0, i1] = findRims(prev.a, prev.b);
        prev.i0 = i0; prev.i1 = i1;
        continue;
      }
    }
    merged.push(cur);
  }
  return merged.filter(s => !(s.i0 === s.a && s.a === 0 || s.i1 === s.b && s.b === n - 1 || s.i1 - s.i0 < 3)).map(s => [s.i0, s.i1]);
}
/** The floor reaches this far past the street's half-width (a wall stands 1 m inside it), then returns to the relief over FLOOR_BLEND_M. */
export const FLOOR_PAD_M = 2.5, WALL_PAD_M = 1.5, FLOOR_BLEND_M = 2;

export interface UnderRailFloor { id: string; pts: [number, number][]; /** Metres NAP at each point. */ nap: number[]; half: number;
  /** How far the floor reaches left and right of each point, metres: past the street's edge, or on to the water or the next street under the same deck. */ l: number[]; r: number[];
  /** How wide the bank left and right of each point slopes back to the relief, metres (stage-under-rail.ts: 45 degrees where there is room); absent: FLOOR_BLEND_M. */ bl?: number[]; br?: number[];
  /** The panorama that shows a brick wall where this floor ends at the embankment. Without one no wall is drawn. */ pano?: string;
  /** Foot and top of those walls, metres NAP. */ walls?: { pts: [number, number][]; lo: number[]; hi: number[] }[] }
/** An end of a floor on another floor of the same street, this much over it or more, is a point of the hump, not the street (joinFloorEnds), metres. */
export const JOIN_STEP_M = 0.3, JOIN_REACH_M = 1;
/**
 * Two floors of one street that meet under wide decks each take their level from the lowest ground near their own end. Where
 * one ends on the other while still up the hump, it held a bank beside the street the other had levelled (Hoogoorddreef,
 * the footway w1066645308: 1.2 m higher, 45 cm of slope into the path). Such an end takes the other floor's level, the
 * floor runs straight to it (only ever lower), and the foot of its walls goes down with it.
 */
export function joinFloorEnds(floors: readonly UnderRailFloor[]): UnderRailFloor[] {
  const street = (f: UnderRailFloor) => f.id.split('@')[0], local = floors.map(f => f.pts.map(p => toLocal(p[0], p[1]) as Vec2));
  /** The level of floor `k` beside a point, and how far off its line that is. */
  const level = (k: number, nap: readonly number[], [x, y]: Vec2): { d: number; nap: number } => {
    let best = { d: Infinity, nap: 0 };
    for (let i = 0; i + 1 < local[k].length; i++) {
      const [ax, ay] = local[k][i], bx = local[k][i + 1][0] - ax, by = local[k][i + 1][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1e-9))), d = Math.hypot(ax + bx * t - x, ay + by * t - y);
      if (d < best.d) best = { d, nap: nap[i] + (nap[i + 1] - nap[i]) * t };
    }
    return best;
  };
  return floors.map((f, k) => {
    const n = f.pts.length - 1, ends = [0, n].map(e => {
      const on = floors.flatMap((g, j) => { if (j === k || street(g) !== street(f)) return []; const q = level(j, g.nap, local[k][e]); return q.d < JOIN_REACH_M ? [q.nap] : []; });
      const low = Math.min(...on);
      return f.nap[e] - low >= JOIN_STEP_M ? low : f.nap[e];
    });
    if (ends[0] === f.nap[0] && ends[1] === f.nap[n]) return f;
    const run = [0]; for (let i = 1; i <= n; i++) run.push(run[i - 1] + Math.hypot(local[k][i][0] - local[k][i - 1][0], local[k][i][1] - local[k][i - 1][1]));
    const nap = f.nap.map((v, i) => Math.min(v, +(ends[0] + (ends[1] - ends[0]) * run[i] / run[n]).toFixed(2)));
    return { ...f, nap, ...(f.walls ? { walls: f.walls.map(w => ({ ...w, lo: w.lo.map((v, i) => Math.min(v, +level(k, nap, toLocal(w.pts[i][0], w.pts[i][1]) as Vec2).nap.toFixed(2))) })) } : {}) };
  });
}
interface Placed { pts: Vec2[]; z: number[]; l: number[]; r: number[]; bl?: number[]; br?: number[]; box: [number, number, number, number] }

const BUCKET = 64, key = (i: number, j: number) => (i + 4096) * 8192 + (j + 4096);

/** With the crossing register's decks drawn (groundStore floorCapsOn), a record sets the street's level under its own deck: a floor this near its zone stands down, metres. */
export const RECORD_NEAR_M = 10;
/** Records whose own deck edges or street get worse with a floor beside them (check:viaducts), so the floors near them stand down. */
export const FLOORS_OFF: ReadonlySet<string> = new Set([
  // The street's floor lowers the ground at the zone's edge, where the record's slope down starts (2026-12-20, after #472).
  'auto-rail-5501-2163', 'auto-rail-service-6385-2701',
  // With the citywide floors (#498): their deck edges, and the Hederabrug's own road, got worse.
  'auto-hederabrug-1496-2394', 'auto-nieuwe-leeuwarderweg-2827-4392', 'auto-ringweg-noord-4895-1427', 'auto-van-der-madeweg-2717-4506',
  'auto-footway-bridge-viaduct-layer-1-3522-4534',
  'auto-nieuwe-haagseweg-5326-3466',
  'auto-rail-1116-2460',
  'auto-rail-1258-1837',
  'auto-rail-1466-658',
  'auto-rail-2069-1037',
  'auto-rail-2079-1063',
  'auto-rail-2088-977',
  'auto-rail-2096-734',
  'auto-rail-2133-978',
  'auto-rail-2158-978',
  'auto-rail-2177-979',
  'auto-rail-2197-222',
  'auto-rail-2236-260',
  'auto-rail-2248-53',
  'auto-rail-2293-4860',
  'auto-rail-289-823',
  'auto-rail-308-855',
  'auto-rail-3094-4786',
  'auto-rail-3096-4800',
  'auto-rail-3344-2095',
  'auto-rail-3730-4441',
  'auto-rail-3736-4451',
  'auto-rail-4467-2680',
  'auto-rail-5326-3477',
  'auto-rail-5912-3534',
  'auto-rail-service-4289-2368',
  'auto-subway-1136-2455',
  'auto-subway-1294-2906',
  'auto-subway-2090-4508',
  'auto-subway-2311-4850',
  'auto-subway-3519-4528',
  'auto-subway-3533-4554',
  'auto-tram-5331-1356',
  'delflandlaan-under-cornelis-lelylaan',
  'europaboulevard-ring-decks',
  'jan-van-galenstraat-ring-rail',
  'kabelweg-ring-rail',
  'piet-kranenbergpad-ring-decks',
  'solitudolaan-rail',
]);
export const UNDER_RAIL_FLOORS: readonly UnderRailFloor[] = FLOORS as unknown as UnderRailFloor[];
/** The floors no record owns (`zones`: the drawn records' zones, scene metres). One in the zone of a record left as the default draws it (`asDefault`, levelsOff) stays. */
export function floorsOffRecords(zones: readonly (readonly Vec2[])[], floors: readonly UnderRailFloor[] = UNDER_RAIL_FLOORS, asDefault: readonly (readonly Vec2[])[] = []): UnderRailFloor[] {
  const near = (zone: readonly Vec2[], [x, y]: Vec2): boolean => {
    let inside = false;
    for (let i = 0, j = zone.length - 1; i < zone.length; j = i++) {
      const [ax, ay] = zone[j], [bx, by] = zone[i], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1e-9)));
      if (Math.hypot(ax + dx * t - x, ay + dy * t - y) <= RECORD_NEAR_M) return true;
      if ((by > y) !== (ay > y) && x < ((ax - bx) * (y - by)) / (ay - by) + bx) inside = !inside;
    }
    return inside;
  };
  const meets = (f: UnderRailFloor, rings: readonly (readonly Vec2[])[]) => f.pts.some(p => { const q = toLocal(p[0], p[1]) as Vec2; return rings.some(z => near(z, q)); });
  return floors.filter(f => !meets(f, zones) || meets(f, asDefault));
}

/** The relief with every floor applied: the same function where none lies. */
export function underRailRelief(relief: (x: number, y: number) => number, datumNAP: number, floors: readonly UnderRailFloor[] = FLOORS as unknown as UnderRailFloor[]): (x: number, y: number) => number {
  if (!floors.length) return relief;
  const buckets = new Map<number, Placed[]>();
  for (const f of floors) {
    const pts = f.pts.map(p => toLocal(p[0], p[1]) as Vec2), r = Math.max(...f.l, ...f.r) + Math.max(FLOOR_BLEND_M, ...(f.bl ?? []), ...(f.br ?? [])), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const placed: Placed = { pts, z: f.nap.map(v => v - datumNAP), l: f.l, r: f.r, ...(f.bl && f.br ? { bl: f.bl, br: f.br } : {}), box: [Math.min(...xs) - r, Math.min(...ys) - r, Math.max(...xs) + r, Math.max(...ys) + r] };
    for (let i = Math.floor(placed.box[0] / BUCKET); i <= Math.floor(placed.box[2] / BUCKET); i++) for (let j = Math.floor(placed.box[1] / BUCKET); j <= Math.floor(placed.box[3] / BUCKET); j++) (buckets.get(key(i, j)) ?? buckets.set(key(i, j), []).get(key(i, j))!).push(placed);
  }
  return (x, y) => {
    const r = relief(x, y), list = buckets.get(key(Math.floor(x / BUCKET), Math.floor(y / BUCKET)));
    if (!list) return r;
    let z = r;
    for (const f of list) {
      if (x < f.box[0] || x > f.box[2] || y < f.box[1] || y > f.box[3]) continue;
      let d = Infinity, lz = 0, reach = 0, past = false, blend = FLOOR_BLEND_M, over = 0;
      for (let i = 0; i + 1 < f.pts.length; i++) {
        const [ax, ay] = f.pts[i], bx = f.pts[i + 1][0] - ax, by = f.pts[i + 1][1] - ay, t0 = ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1e-9), t = Math.max(0, Math.min(1, t0));
        const e = Math.hypot(ax + bx * t - x, ay + by * t - y);
        if (e < d) { d = e; lz = f.z[i] + (f.z[i + 1] - f.z[i]) * t; const side = bx * (y - ay) - by * (x - ax) >= 0 ? f.l : f.r; reach = side[i] + (side[i + 1] - side[i]) * t; past = (i === 0 && t0 < 0) || (i === f.pts.length - 2 && t0 > 1); over = past ? (t0 < 0 ? -t0 : t0 - 1) * Math.hypot(bx, by) : 0; if (f.bl && f.br) { const b = side === f.l ? f.bl : f.br; blend = b[i] + (b[i + 1] - b[i]) * t; } }
      }
      // Smoothly ramp out past the floor's ends over `blend` (FLOOR_BLEND_M when bl/br are absent) so draped ground
      // surfaces beside retaining-wall ends never cross a vertical cliff (w37746966).
      if (!(r > lz)) continue;
      const w = Math.max(0, Math.min(1, 1 - (d - reach) / blend)), e = past ? Math.max(0, 1 - over / blend) : 1, v = r + (lz - r) * (w * w * (3 - 2 * w)) * (e * e * (3 - 2 * e));
      if (v < z) z = v;
    }
    return z;
  };
}

/**
 * Does a street dip's fill (streetDips.ts) stand on ground a floor has since lowered? The fills are planned on AHN's own
 * relief: at Muiderpoort a station path's, 0.4 m deep up on the embankment, stood as a 6 m block in the Oosterspoorplein
 * under the tracks (2026-12-19). `drop`: how far the floors lowered the relief at a point (surface.ts floorDrop).
 */
export function fillOnFloor(f: { pts: readonly Vec2[]; z: readonly number[]; depth: number }, relief: (x: number, y: number) => number, drop: (x: number, y: number) => number): boolean {
  return f.pts.some(([x, y], i) => {
    const d = drop(x, y), over = f.z[i] - relief(x, y);
    if (d > HUMP_MIN_M && over > f.depth + HUMP_MIN_M) return true;
    // A fill whose endpoint stood on the embankment hump now floats above the lowered floor (w739107380, w161975536).
    return (i === 0 || i === f.pts.length - 1) && d > 0.35 && over > f.depth;
  });
}

/** Whether a point lies between a street and a wall drawn beside it (underRailWalls). */
export function beforeWalls(floors: readonly UnderRailFloor[] = FLOORS as unknown as UnderRailFloor[]): (x: number, y: number) => boolean {
  const near = (line: readonly Vec2[], x: number, y: number) => {
    let d = Infinity, p: Vec2 = line[0], end = true;
    for (let i = 0; i + 1 < line.length; i++) {
      const [ax, ay] = line[i], bx = line[i + 1][0] - ax, by = line[i + 1][1] - ay, t0 = ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1e-9), t = Math.max(0, Math.min(1, t0)), q: Vec2 = [ax + bx * t, ay + by * t], e = Math.hypot(q[0] - x, q[1] - y);
      if (e < d) { d = e; p = q; end = (i === 0 && t0 < 0) || (i === line.length - 2 && t0 > 1); }
    }
    return { d, p, end };
  };
  const walls = floors.flatMap(f => (f.pano ? f.walls ?? [] : []).map(w => ({ street: f.pts.map(q => toLocal(q[0], q[1]) as Vec2), wall: w.pts.map(q => toLocal(q[0], q[1]) as Vec2) })));
  return (x, y) => walls.some(({ street, wall }) => {
    if (Math.hypot(wall[0][0] - x, wall[0][1] - y) > 150) return false;
    const w = near(wall, x, y); if (w.end) return false;
    const wide = near(street, w.p[0], w.p[1]).d;
    return w.d <= wide && near(street, x, y).d < wide;
  });
}

/** Concrete, as the panoramas show the Westerdokskade's bank (TMX7316010203-002924_pano_0001_000041: grey panels from the road deck's abutment on; b_20241211_1256_Track14_Sphere_00119: painted over). It was brick red until 2026-12-19. */
const CONCRETE: [number, number, number] = [0.64, 0.62, 0.59], CONCRETE_END: [number, number, number] = [0.54, 0.52, 0.49], COPING: [number, number, number] = [0.70, 0.68, 0.64];
/** Solid retaining-wall depth behind the front face (metres): spans the foot buffer and tucks solidly into the rising embankment behind the wall. */
export const WALL_DEPTH_M = 2.5;
/** How far below street level a retaining wall's foot is buried so paving slopes never expose a gap at its base (metres). */
const WALL_FOOT_M = 0.8;

/** Outward unit vector from the street polyline `street` through wall point `q` (points into the embankment). */
function wallOutward(street: readonly Vec2[], q: Vec2): Vec2 {
  let best = Infinity, sx = street[0][0], sy = street[0][1];
  for (let i = 0; i + 1 < street.length; i++) {
    const [ax, ay] = street[i], bx = street[i + 1][0] - ax, by = street[i + 1][1] - ay;
    const t = Math.max(0, Math.min(1, ((q[0] - ax) * bx + (q[1] - ay) * by) / (bx * bx + by * by || 1e-9)));
    const cx = ax + bx * t, cy = ay + by * t, d = Math.hypot(q[0] - cx, q[1] - cy);
    if (d < best) { best = d; sx = cx; sy = cy; }
  }
  const dx = q[0] - sx, dy = q[1] - sy, l = Math.hypot(dx, dy) || 1;
  return [dx / l, dy / l];
}

/** The walls under the decks whose stretches this cell owns (solid retaining walls with a top coping cap and closed end returns into the bank). */
export function underRailWalls(owns: (x: number, y: number) => boolean, datumNAP: number, floors: readonly UnderRailFloor[] = FLOORS as unknown as UnderRailFloor[]): MeshArrays {
  const m = emptyMesh(true);
  const quad = (a: [number, number, number], b: [number, number, number], c: [number, number, number], d: [number, number, number], col: [number, number, number]) => {
    const v = [vertex(m, a[0], a[1], a[2], col), vertex(m, b[0], b[1], b[2], col), vertex(m, c[0], c[1], c[2], col), vertex(m, d[0], d[1], d[2], col)];
    m.indices.push(v[0], v[1], v[2], v[0], v[2], v[3]);
  };
  const upright = (p0: Vec2, p1: Vec2, l0: number, l1: number, h0: number, h1: number, body = CONCRETE) => {
    const c0 = Math.max(l0, h0 - 0.25), c1 = Math.max(l1, h1 - 0.25);
    quad([p0[0], p0[1], l0], [p1[0], p1[1], l1], [p1[0], p1[1], c1], [p0[0], p0[1], c0], body);
    quad([p0[0], p0[1], c0], [p1[0], p1[1], c1], [p1[0], p1[1], h1], [p0[0], p0[1], h0], COPING);
  };
  for (const f of floors) {
    const street = f.pts.map(q => toLocal(q[0], q[1]) as Vec2);
    for (const w of f.pano ? f.walls ?? [] : []) {
      const p = w.pts.map(q => toLocal(q[0], q[1]) as Vec2);
      if (p.length < 2) continue;
      const bk = p.map(q => { const o = wallOutward(street, q); return [q[0] + o[0] * WALL_DEPTH_M, q[1] + o[1] * WALL_DEPTH_M] as Vec2; });
      const lo = w.lo.map(v => v - datumNAP - WALL_FOOT_M), hi = w.hi.map(v => v - datumNAP);
      // Determine winding so outward normals face away from the solid block.
      const t0x = p[1][0] - p[0][0], t0y = p[1][1] - p[0][1], bx0 = bk[0][0] - p[0][0], by0 = bk[0][1] - p[0][1];
      const bankLeft = t0x * by0 - t0y * bx0 > 0;
      for (let i = 0; i + 1 < p.length; i++) {
        if (!owns((p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2)) continue;
        // Front face (towards street) and back face (into embankment).
        if (bankLeft) {
          upright(p[i], p[i + 1], lo[i], lo[i + 1], hi[i], hi[i + 1]);
          upright(bk[i + 1], bk[i], lo[i + 1], lo[i], hi[i + 1], hi[i]);
          quad([p[i][0], p[i][1], hi[i]], [p[i + 1][0], p[i + 1][1], hi[i + 1]], [bk[i + 1][0], bk[i + 1][1], hi[i + 1]], [bk[i][0], bk[i][1], hi[i]], COPING);
        } else {
          upright(p[i + 1], p[i], lo[i + 1], lo[i], hi[i + 1], hi[i]);
          upright(bk[i], bk[i + 1], lo[i], lo[i + 1], hi[i], hi[i + 1]);
          quad([p[i][0], p[i][1], hi[i]], [bk[i][0], bk[i][1], hi[i]], [bk[i + 1][0], bk[i + 1][1], hi[i + 1]], [p[i + 1][0], p[i + 1][1], hi[i + 1]], COPING);
        }
      }
      // Closed end return walls tucking both ends of the wall into the embankment.
      const last = p.length - 1;
      if (owns(p[0][0], p[0][1])) {
        if (bankLeft) upright(bk[0], p[0], lo[0], lo[0], hi[0], hi[0], CONCRETE_END);
        else upright(p[0], bk[0], lo[0], lo[0], hi[0], hi[0], CONCRETE_END);
      }
      if (owns(p[last][0], p[last][1])) {
        if (bankLeft) upright(p[last], bk[last], lo[last], lo[last], hi[last], hi[last], CONCRETE_END);
        else upright(bk[last], p[last], lo[last], lo[last], hi[last], hi[last], CONCRETE_END);
      }
    }
  }
  return m;
}
