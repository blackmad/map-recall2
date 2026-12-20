// Smoothed car carriageways (levels step 2, lane levels-step1-20261218; David 2026-12-18: "Yes, smooth car roads").
// Pure, no DOM. Behind `?levels=1` and its own switch `?levelsSmooth=1` (off by default since blind v2, 2026-12-18).
//
// The relief under a carriageway carries the scan's ripples and spikes (parked cars, kerbs and trees the DTM kept,
// interpolation seams). A car road is built smooth along its length and flat across: inside a BGT carriageway polygon at
// ground level (roads-v1 class `carriage`, h 0) the ground takes the long profile of the nearest car way (OSM, level 0)
// at the point's projection onto it, a moving average of the relief along the way over SMOOTH_RADIUS_M either side
// (the window shrinks symmetrically at the way's own ends, so every junction keeps the relief's level). Pavements, paths
// and everything else keep the relief. The kerb absorbs the difference up to KERB_CAP_M: the delta is clamped there,
// and `over` counts where the profile and the relief part by more (reported by levels-ripple.ts).
import type { Vec2 } from './levels.js';
import { ChunkNodes } from './chunks.js';

export const SMOOTH_RADIUS_M = 12;
export const SMOOTH_STEP_M = 2;
/** The most a smoothed carriageway stands off the relief (the kerb takes it), metres. */
export const KERB_CAP_M = 0.15;
/** A carriageway point farther than this from every car way keeps the relief, metres. */
export const CAR_WAY_REACH_M = 25;
/**
 * The land this close to a carriageway takes its smoothing too, at most BESIDE_CAP_M off the relief, metres. The land is a grid (2.5 m
 * where it is split): with only the nodes inside a carriageway smoothed, the surface bent along every kerb between a smoothed node and
 * a raw one, and the road and pavement on it were split into slivers (Oudezijds Voorburgwal, 2026-12-20).
 */
export const SMOOTH_BESIDE_M = 2.5, BESIDE_CAP_M = 0.05;
/** Its eight neighbours on the land's finest grid (the smoother is asked at the land grid's nodes, so each answer is kept and asked once). */
const RING: readonly Vec2[] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
/** highway values whose carriageways are smoothed. */
export const CAR_HIGHWAYS: ReadonlySet<string> = new Set(['motorway', 'motorway_link', 'trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link', 'unclassified', 'residential', 'living_street', 'service', 'busway']);

export interface CarWay { id: number; tags: Readonly<Record<string, string>>; points: readonly Vec2[] }

/** A car way at ground level (no bridge, no tunnel, no covered, no layer off 0). */
export function isGroundCarWay(tags: Readonly<Record<string, string>>): boolean {
  if (!tags.highway || !CAR_HIGHWAYS.has(tags.highway) || tags.area === 'yes') return false;
  const off = (v: string | undefined) => !!v && v !== 'no';
  return !off(tags.bridge) && !off(tags.tunnel) && !off(tags.covered) && Number(tags.layer ?? 0) === 0;
}

/** Stations every `step` along a polyline, the last point included, with their distance along it. */
export function profileStations(points: readonly Vec2[], step = SMOOTH_STEP_M): { p: Vec2; s: number }[] {
  const out: { p: Vec2; s: number }[] = [];
  let s0 = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / step));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) out.push({ p: [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], s: s0 + l * k / n });
    s0 += l;
  }
  return out;
}

/** The moving average over `radius` either side, the window shrinking symmetrically at the ends (ends keep their value). */
export function smoothProfile(z: readonly number[], s: readonly number[], radius = SMOOTH_RADIUS_M): number[] {
  const out: number[] = [];
  const n = z.length;
  for (let i = 0; i < n; i++) {
    const r = Math.min(radius, s[i] - s[0], s[n - 1] - s[i]);
    let sum = 0, k = 0;
    for (let j = i; j >= 0 && s[i] - s[j] <= r; j--) if (z[j] === z[j]) { sum += z[j]; k++; }
    for (let j = i + 1; j < n && s[j] - s[i] <= r; j++) if (z[j] === z[j]) { sum += z[j]; k++; }
    out.push(k ? sum / k : z[i]);
  }
  return out;
}

/** RMS of the second difference of a profile (metres), the ripple measure. */
export function rippleRms(z: readonly number[]): number {
  let sum = 0, n = 0;
  for (let i = 1; i + 1 < z.length; i++) { const d = z[i - 1] - 2 * z[i] + z[i + 1]; if (d === d) { sum += d * d; n++; } }
  return n ? Math.sqrt(sum / n) : 0;
}

export interface CarriageSmoother {
  /** The smoothed carriageway's offset from the relief at (x, y), clamped to ±KERB_CAP_M (±BESIDE_CAP_M within SMOOTH_BESIDE_M of one); 0 away from every carriageway. */
  delta(x: number, y: number): number;
  /** Queries where the profile stood more than KERB_CAP_M off the relief (the kerb could not take it all). */
  over: number;
  queries: number;
}

/**
 * The smoother for one build: `inCarriage` says whether a point lies in a ground-level carriageway polygon, `ground` is
 * the relief, `window` the box whose stations are sampled (a cell and its reach: the profile there depends only on the
 * way and the relief, so neighbouring cells agree where both sample).
 */
export function carriageSmoother(ways: readonly CarWay[], inCarriage: (x: number, y: number) => boolean, ground: (x: number, y: number) => number, window: readonly [number, number, number, number]): CarriageSmoother {
  const inWin = (p: Vec2) => p[0] >= window[0] && p[0] <= window[2] && p[1] >= window[1] && p[1] <= window[3];
  type Prof = { pts: Vec2[]; z: number[] };
  const profs: Prof[] = [];
  const CELL = 32, grid = new Map<number, { pr: number; i: number }[]>();
  for (const w of [...ways].sort((a, b) => a.id - b.id)) {
    if (!isGroundCarWay(w.tags) || w.points.length < 2 || !w.points.some(inWin)) continue;
    const st = profileStations(w.points);
    const z = st.map(q => (inWin(q.p) ? ground(q.p[0], q.p[1]) : NaN));
    const sm = smoothProfile(z, st.map(q => q.s));
    const pr = profs.length;
    profs.push({ pts: st.map(q => q.p), z: sm });
    for (let i = 0; i + 1 < st.length; i++) {
      const a = st[i].p, b = st[i + 1].p;
      for (let gx = Math.floor((Math.min(a[0], b[0]) - CAR_WAY_REACH_M) / CELL); gx <= Math.floor((Math.max(a[0], b[0]) + CAR_WAY_REACH_M) / CELL); gx++)
        for (let gy = Math.floor((Math.min(a[1], b[1]) - CAR_WAY_REACH_M) / CELL); gy <= Math.floor((Math.max(a[1], b[1]) + CAR_WAY_REACH_M) / CELL); gy++) {
          const k = gx * 100003 + gy;
          (grid.get(k) ?? grid.set(k, []).get(k)!).push({ pr, i });
        }
    }
  }
  const S = SMOOTH_BESIDE_M, asked = new ChunkNodes(1);
  const onNode = (i: number, j: number): boolean => { if (asked.find(i, j)) return asked.v[asked.o] === 1; const { v, o } = asked, on = inCarriage(i * S, j * S); v[o] = on ? 1 : 0; return on; };
  const onRoad = (x: number, y: number): boolean => { const i = Math.round(x / S), j = Math.round(y / S); return i * S === x && j * S === y ? onNode(i, j) : inCarriage(x, y); };
  const out: CarriageSmoother = {
    over: 0, queries: 0,
    delta(x, y) {
      if (!profs.length) return 0;
      let best = CAR_WAY_REACH_M, zp = NaN;
      for (const { pr, i } of grid.get(Math.floor(x / CELL) * 100003 + Math.floor(y / CELL)) ?? []) {
        const P = profs[pr], a = P.pts[i], b = P.pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1e-9;
        const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)), ex = a[0] + dx * t - x, ey = a[1] + dy * t - y;
        if (ex * ex + ey * ey > best * best * 1.000001) continue; // hypot is the slow part
        const d = Math.hypot(ex, ey);
        if (d < best) { const z = P.z[i] + (P.z[i + 1] - P.z[i]) * t; if (z === z) { best = d; zp = z; } }
      }
      if (zp !== zp) return 0;
      // Asked after the way's reach: most land is near no car way.
      const on = onRoad(x, y);
      if (!on && !RING.some(([i, j]) => onRoad(x + i * S, y + j * S))) return 0;
      const g = ground(x, y);
      if (g !== g) return 0;
      out.queries++;
      const dz = zp - g;
      if (!on) return Math.max(-BESIDE_CAP_M, Math.min(BESIDE_CAP_M, dz));
      if (Math.abs(dz) > KERB_CAP_M) out.over++;
      return Math.max(-KERB_CAP_M, Math.min(KERB_CAP_M, dz));
    },
  };
  return out;
}

/** The smoothing is off within SMOOTH_OFF_M of a deck or a record's ring and full from SMOOTH_FULL_M: deck ends and approaches keep the relief they were fitted to, metres. */
export const SMOOTH_OFF_M = 35, SMOOTH_FULL_M = 65;

/** 0 near the given lines, 1 away from them, smooth between: how much of the smoothing applies at (x, y). */
export function smoothFade(lines: readonly (readonly Vec2[])[], window: readonly [number, number, number, number]): (x: number, y: number) => number {
  const G = 4, pts = new Map<number, Vec2[]>(), B = SMOOTH_FULL_M, key = (i: number, j: number) => (i + 5000) * 20011 + (j + 5000);
  for (const l of lines) for (let i = 0; i < l.length; i++) {
    const a = l[i], b = l[Math.min(i + 1, l.length - 1)], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / G));
    for (let k = 0; k < n; k++) {
      const p: Vec2 = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n];
      if (p[0] < window[0] - B || p[0] > window[2] + B || p[1] < window[1] - B || p[1] > window[3] + B) continue;
      const q = key(Math.floor(p[0] / B), Math.floor(p[1] / B)); (pts.get(q) ?? pts.set(q, []).get(q)!).push(p);
    }
  }
  if (!pts.size) return () => 1;
  return (x, y) => {
    let d = SMOOTH_FULL_M;
    const i = Math.floor(x / B), j = Math.floor(y / B);
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const p of pts.get(key(a, b)) ?? []) { const e = Math.hypot(p[0] - x, p[1] - y); if (e < d) { d = e; if (d <= SMOOTH_OFF_M) return 0; } }
    const t = (d - SMOOTH_OFF_M) / (SMOOTH_FULL_M - SMOOTH_OFF_M);
    return t * t * (3 - 2 * t);
  };
}
