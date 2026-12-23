import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {upwardRoofPlane} from './house-geometry';
import {Front, rect, roof, type Col, type Hole, type P2} from './masonry-front-kit';
import source from './tweede-hugo-de-grootstraat-43-footprints.json';

/**
 * TWEEDE HUGO DE GROOTSTRAAT 43 (BAG pand 0363100012148379, 1995): a Dirk van den Broek supermarket in a two-storey podium of faceted
 * bulges, under four storeys of housing. Plan and heights are the 3DBAG LoD2.2 shell (podium 5.5 and 8.25 m, housing eave 16.4 m, set-back
 * top storey 19 m); the fronts are placed by hand from Gemeente Amsterdam panoramas (north and south 22 March 2021, colours June 2025,
 * west end January 2021 and April 2019):
 *  - podium: buff brick plinth and sign band, shop glass in navy frames with a red strip, a glazed storey with blinds, a raked zinc hood;
 *  - north: open galleries behind navy posts, three glazed stair towers between round pale columns, round holes in the oversailing roof;
 *  - south: brick piers with pairs of small windows between bays of splayed glass and rounded balconies under a deep eave;
 *  - ends: plain brick heads with large and small windows, the west one on round columns.
 */
const BRICK: Col = 'brick', PODIUM: Col = 'greyBrick', NAVY: Col = 'frame', ZINC: Col = 'concrete', PALE: Col = 'stone', SOFFIT: Col = 'ochre', BLIND: Col = 'gold';
const CURTAIN: Col = 'blue', FOIL: Col = 'pink', RAIL: Col = 'copper', ROOF: Col = 'slate', RED: Col = 'red', WOOD: Col = 'bronze', STEEL: Col = 'green';
const LOW = 5.55, HIGH = 8.25, EAVE = 16.1, STOREY = 2.7, FLOORS = [5.55, 8.25, 10.95, 13.65];

/** Podium outlines, each running left to right as seen from outside. */
const BIG: P2[] = [[-16.08, 5.85], [-18.84, 12.7], [-19.15, 14.44], [-16.59, 16.52], [-12.71, 18.26], [-9.45, 18.78], [-7.97, 16.98], [-3.42, 19.03], [-3.8, 21.34], [-1.24, 23.41], [2.4, 25.05],
  [5.65, 25.57], [7.13, 23.78], [11.67, 25.81], [11.14, 29.16], [13.69, 31.23], [20.88, 34.47], [24.15, 34.99], [28.69, 29.42], [30.87, 24.58], [35.26, 14.83], [36.4, 7.71], [33.85, 5.64], [26.66, 2.39], [23.42, 1.87], [20.07, 6]];
const EAST_BULGE: P2[] = [[16.41, 4.36], [17.07, 0.13], [14.54, -1.97], [10.95, -3.59], [7.66, -4.1], [4.94, -0.8]];
const MID_BULGE: P2[] = [[1.28, -2.44], [1.83, -5.64], [-0.73, -7.72], [-4.84, -9.58], [-8.07, -10.1], [-10.12, -7.58]];
const WEST_BULGE: P2[] = [[-13.78, -9.24], [-13.43, -11.4], [-15.99, -13.48], [-18.89, -14.79], [-22.15, -15.32], [-24.25, -12.75]];
const WEST_LOW: P2[] = [[-31.38, -0.92], [-34.01, 7.71], [-31.44, 9.83], [-27.54, 11.58], [-24.31, 12.1], [-22.92, 10.45], [-18.77, 12.3]];
/** Housing: the long fronts, then the bent end walls. */
const NE: P2 = [32.58, 12.625], SW: P2 = [-31.38, -0.92], SE: P2 = [27.67, 25.22], SE2: P2 = [28.46, 25.06], N_END: P2 = [-21.56, -12.29];
const WEST: P2[] = [N_END, [-24.25, -12.75], [-27.05, -13.67], [-28.97, -9.6], [-30.28, -8.65], [-32.97, -2.65], SW];
/** Penthouse outline (its two stair bumps on the north side are boxes of their own). */
const TOP: P2[] = [[-11.06, -2.74], [-15.79, -4.88], [-16.99, -5.42], [-20.11, 0.94], [1.84, 10.61], [3.96, 6.96], [3.81, 3.99], [2.33, 3.32], [0.03, 2.28]];

type Prof = P2[];
/** Normals out of a path that runs left to right seen from outside. */
const normal = (a: P2, c: P2): P2 => { const L = Math.hypot(c[0] - a[0], c[1] - a[1]); return [-(c[1] - a[1]) / L, (c[0] - a[0]) / L]; };
function mitres(path: P2[], closed: boolean): P2[] {
  return path.map((p, i) => {
    const prev = path[(i - 1 + path.length) % path.length], next = path[(i + 1) % path.length];
    const n0 = i > 0 || closed ? normal(prev, p) : null, n1 = i < path.length - 1 || closed ? normal(p, next) : null;
    if (!n0 || !n1) return (n0 ?? n1)!;
    const k = 1 / Math.max(0.45, 1 + n0[0] * n1[0] + n0[1] * n1[1]); return [(n0[0] + n1[0]) * k, (n0[1] + n1[1]) * k] as P2;
  });
}
/** A ring pushed out by its own distance on every edge (edge i runs from point i to i + 1). */
function pushed(ring: P2[], d: number[]): P2[] {
  return ring.map((p, i) => {
    const j = (i - 1 + ring.length) % ring.length, n0 = normal(ring[j], p), n1 = normal(p, ring[(i + 1) % ring.length]), det = n0[0] * n1[1] - n0[1] * n1[0];
    if (Math.abs(det) < 0.05) return [p[0] + n1[0] * d[i], p[1] + n1[1] * d[i]] as P2;
    return [p[0] + (d[j] * n1[1] - d[i] * n0[1]) / det, p[1] + (n0[0] * d[i] - n1[0] * d[j]) / det] as P2;
  });
}

/** The sign's letters as strokes on a cell one x-width wide; ascenders reach 1, small letters 0.72. */
const GLYPH: Record<string, P2[][]> = {
  D: [[[0, 0], [0, 1], [0.6, 1], [1, 0.75], [1, 0.25], [0.6, 0], [0, 0]]], B: [[[0, 0], [0, 1], [0.75, 1], [0.95, 0.77], [0.7, 0.53], [0, 0.53]], [[0.7, 0.53], [1, 0.27], [0.75, 0], [0, 0]]],
  i: [[[0.5, 0], [0.5, 0.7]], [[0.5, 0.88], [0.5, 1]]], r: [[[0.15, 0], [0.15, 0.7]], [[0.15, 0.5], [0.45, 0.7], [0.9, 0.7]]], k: [[[0.05, 0], [0.05, 1]], [[0.95, 0.7], [0.05, 0.32]], [[0.35, 0.45], [1, 0]]],
  v: [[[0, 0.7], [0.5, 0], [1, 0.7]]], a: [[[0.1, 0.7], [0.75, 0.7], [0.95, 0.55], [0.95, 0]], [[0.95, 0.4], [0.2, 0.4], [0, 0.2], [0.2, 0], [0.95, 0]]], n: [[[0.05, 0], [0.05, 0.7]], [[0.05, 0.55], [0.4, 0.7], [0.75, 0.7], [0.95, 0.5], [0.95, 0]]],
  d: [[[0.95, 1], [0.95, 0], [0.25, 0], [0.02, 0.2], [0.02, 0.5], [0.25, 0.7], [0.95, 0.7]]], e: [[[0.05, 0.36], [0.97, 0.36], [0.97, 0.52], [0.75, 0.7], [0.25, 0.7], [0.03, 0.5], [0.03, 0.2], [0.25, 0], [0.9, 0]]],
  o: [[[0.25, 0], [0.03, 0.2], [0.03, 0.5], [0.25, 0.7], [0.75, 0.7], [0.97, 0.5], [0.97, 0.2], [0.75, 0], [0.25, 0]]],
};

export function buildTweedeHugoDeGrootstraat43(_w: number, _d: number, b: BuildingTools) {
  const shape = (pts: P2[]) => new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  const plane = (pts: P2[], y: number, c: Col, down = false, holes: P2[][] = []) => {
    const s = shape(pts); s.holes = holes.map(h => new T.Path(h.map(p => new T.Vector2(p[0], p[1]))));
    const g = upwardRoofPlane(s, y);
    if (down) { const x = g.index!; for (let i = 0; i < x.count; i += 3) { const k = x.getX(i + 1); x.setX(i + 1, x.getX(i + 2)); x.setX(i + 2, k); } g.computeVertexNormals(); }
    b.add(g, c);
  };
  /** A moulding carried round a path with mitred corners: profile points [out, up], from the underside up. */
  const sweep = (path: P2[], prof: Prof, c: Col, closed = false) => {
    const m = mitres(path, closed), at = (i: number, k: number) => [path[i][0] + m[i][0] * prof[k][0], prof[k][1], path[i][1] + m[i][1] * prof[k][0]], f: number[] = [];
    for (let i = 0; i < path.length - (closed ? 0 : 1); i++) { const j = (i + 1) % path.length; for (let k = 1; k < prof.length; k++) { const [p, q, r, s] = [at(i, k - 1), at(j, k - 1), at(j, k), at(i, k)]; f.push(...p, ...q, ...r, ...p, ...r, ...s); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f, 3)); g.computeVertexNormals(); b.add(g, c);
  };
  /** Repeatable picks for blinds and curtains. */
  let seed = 7; const dice = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;

  /** Where a recessed sheet starts and ends at depth o, mitred into its neighbours; [0, 0] is square. */
  type Skew = [number, number];
  const skews = (path: P2[]): Skew[] => { const m = mitres(path, false); return path.slice(1).map((q, i) => { const p = path[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]), u: P2 = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; return [m[i][0] * u[0] + m[i][1] * u[1], m[i + 1][0] * u[0] + m[i + 1][1] * u[1]] as Skew; }); };
  const ledges = (f: Front, y0: number, y1: number, o: number, sk: Skew) => {
    const L = f.len, a = sk[0] * o, c = L + sk[1] * o;
    f.quad([0, y0, 0], [L, y0, 0], [c, y0, o], [a, y0, o], STEEL); f.quad([a, y1, o], [c, y1, o], [L, y1, 0], [0, y1, 0], STEEL);
  };

  /** Shop storey between two heights: navy posts, lights of about 1.4 m, clerestory lights over a transom, foil, red strip. */
  const shop = (f: Front, y0: number, y1: number, foil: number, doors: [number, number, 'glass' | 'plant' | 'open'][] = [], sk: Skew = [0, 0]) => {
    const L = f.len, o = -0.12, tr = y1 - 0.72;
    { let t = sk[0] * o; for (const [d0, d1] of doors) { f.patch(t, d0, y0, y1, o, 'glass'); f.patch(d0, d1, 2.68, y1, o, 'glass'); t = d1; } f.patch(t, L + sk[1] * o, y0, y1, o, 'glass'); }
    const inDoor = (t: number) => doors.some(d => t > d[0] - 0.05 && t < d[1] + 0.05);
    const n = Math.max(1, Math.round(L / 1.45)), cuts = [0.1, ...Array.from({length: n - 1}, (_, i) => L * (i + 1) / n).filter(t => !doors.some(d => t > d[0] - 0.45 && t < d[1] + 0.45)), ...doors.flatMap(d => [d[0], d[1]]), L - 0.1].sort((p, q) => p - q);
    for (let i = 1; i < cuts.length; i++) {
      const [t0, t1] = [cuts[i - 1], cuts[i]]; if (inDoor((t0 + t1) / 2)) continue;
      f.patch(t0, t1, y0 + 0.05, y0 + 0.36, o + 0.05, RED); f.patch(t0, t1, y0 + 0.36, foil, o + 0.05, FOIL);
    }
    cuts.forEach((t, i) => { const end = i === 0 || i === cuts.length - 1, w = end ? 0.09 : 0.045; if (end) f.box(i ? L - 0.18 : 0, i ? L : 0.18, y0, y1, -0.05, 0, STEEL); else f.box(t - w, t + w, y0 + 0.07, y1 - 0.09, o, 0, NAVY); });
    f.box(0.18, L - 0.18, tr - 0.04, tr + 0.04, o, -0.035, NAVY); f.box(0.18, L - 0.18, y0, y0 + 0.07, o, -0.01, NAVY); f.box(0.18, L - 0.18, y1 - 0.09, y1, o, -0.01, NAVY);
    ledges(f, y0, y1, o, sk);
  };
  /** A door leaf set through the plinth; the plinth carries the matching cut. */
  const door = (f: Front, t0: number, t1: number, y1: number, kind: 'glass' | 'plant' | 'open') => {
    const h: Hole = {t: (t0 + t1) / 2, w: t1 - t0 - 0.1, y0: 0.1, y1};
    if (kind === 'plant') {
      f.patch(t0, t1, 0.06, y1, -0.05, STEEL);
      for (let y = 1.05; y < y1 - 0.4; y += 0.3) f.box(t0 + 0.12, t1 - 0.12, y, y + 0.06, -0.05, -0.01, FOIL);
    } else {
      f.glaze(h, {frame: NAVY, depth: 0.12, lights: kind === 'open' ? 4 : Math.max(1, Math.round(h.w / 1.1)), bar: 0.08}, 0);
      if (kind === 'glass') f.patch(t0 + 0.14, t0 + 0.14 + Math.min(1, h.w - 0.2), 0.2, 0.55, -0.01, RED);
    }
  };
  /** The storey with blinds: groups of two or three lights between broad posts, a transom, blinds and curtains. */
  const blinds = (f: Front, y0: number, y1: number, sunny: boolean, sk: Skew = [0, 0]) => {
    const L = f.len, o = -0.16, groups = Math.max(1, Math.round(L / 3)), g = L / groups, tr = y0 + (y1 - y0) * 0.68;
    f.patch(sk[0] * o, L + sk[1] * o, y0, y1, o, 'glass');
    // lights stop short of the corner by the depth they lose there
    const in0 = Math.max(0.1, sk[0] * o + 0.06), in1 = Math.max(0.1, -sk[1] * o + 0.06);
    for (let i = 0; i < groups; i++) {
      const a = i * g + (i ? 0.17 : in0), c = (i + 1) * g - (i < groups - 1 ? 0.17 : in1), roll = dice(), n = Math.max(1, Math.round((c - a) / 1.05));
      if (i) f.box(i * g - 0.17, i * g + 0.17, y0, y1, o, 0.01, NAVY);
      if (sunny && roll < 0.45) {
        const foot = roll < 0.25 ? y0 + 0.13 : tr - 0.35; f.box(a, c, foot, y1 - 0.08, o, -0.04, BLIND); f.box(a, c, foot - 0.05, foot, o, -0.01, PALE);
        if (foot > tr - 0.5) for (let k = 1; k < n; k++) { const t = a + (c - a) * k / n; f.box(t - 0.035, t + 0.035, y0 + 0.08, foot - 0.05, o, -0.02, NAVY); }
        continue;
      }
      for (let k = 0; k < n; k++) if (dice() < 0.42) { const w = (c - a) / n; f.patch(a + k * w, a + (k + (dice() < 0.5 ? 0.45 : 1)) * w, y0 + 0.09, y1 - 0.09, o + 0.05, CURTAIN); }
      for (let k = 1; k < n; k++) { const t = a + (c - a) * k / n; f.box(t - 0.035, t + 0.035, y0 + 0.08, y1 - 0.08, o, -0.02, NAVY); }
      f.box(a, c, tr - 0.035, tr + 0.035, o, -0.065, NAVY);
    }
    for (const [p, q] of [[0, 0.09], [L - 0.09, L]]) f.box(p, q, y0, y1, -0.05, 0, STEEL);
    f.box(in0, L - in1, y0, y0 + 0.08, o, -0.005, NAVY); f.box(in0, L - in1, y1 - 0.08, y1, o, 0, NAVY);
    ledges(f, y0, y1, o, sk);
  };
  const sign = (f: Front, t0: number, width: number, y: number) => {
    const text = 'Dirk van den Broek', cap = 0.8, adv = width / text.length, w = adv * 0.74, th = 0.09;
    f.box(t0 - 0.1, t0 + width, y - 0.2, y - 0.1, 0.03, 0.12, RED);
    [...text].forEach((ch, k) => {
      for (const line of GLYPH[ch] ?? []) for (let i = 1; i < line.length; i++) {
        const [p, q] = [line[i - 1], line[i]].map(([u, v]) => [t0 + k * adv + u * w, y + v * cap]), L = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / L * th, dy = (q[1] - p[1]) / L * th;
        f.face([[p[0] - dx + dy, p[1] - dy - dx], [q[0] + dx + dy, q[1] + dy - dx], [q[0] + dx - dy, q[1] + dy + dx], [p[0] - dx - dy, p[1] - dy + dx]], [], 0.1, RED);
      }
    });
  };

  type Doors = Record<number, [number, number, 'glass' | 'plant' | 'open'][]>;
  /** A two-storey podium run: plinth, shop, brick band, glazed storey, raked zinc hood. */
  const podium = (path: P2[], from: number, foil: (i: number) => number, sunny: (i: number) => boolean, doors: Doors = {}, solid: number[] = []) => {
    const sk = skews(path);
    for (let i = from; i < path.length - 1; i++) {
      const f = new Front(b, path[i], path[i + 1]), dd = doors[i] ?? [];
      let t = 0; for (const [d0, d1, kind] of dd) { if (d0 - t > 0.02) f.face(rect(t, d0, 0, 0.8), [], 0, PODIUM); f.box(d0, d1, 0, 0.08, -0.12, 0, PALE); for (const s of [[d0, d0 + 0.02], [d1 - 0.02, d1]]) f.box(s[0], s[1], 0.08, 0.8, -0.12, 0, NAVY); door(f, d0, d1, 2.68, kind); t = d1; }
      if (f.len - t > 0.02) f.face(rect(t, f.len, 0, 0.8), [], 0, PODIUM);
      shop(f, 0.8, 3.55, foil(i), dd, sk[i]);
      f.face(rect(0, f.len, 3.55, 5), [], 0, PODIUM);
      if (solid.includes(i)) { // short returns: windows between brick jambs
        const h: Hole = {t: f.len / 2, w: f.len - 0.5, y0: 5.05, y1: 7.35}; f.wall(rect(0, f.len, 5, 8.25), [h], PODIUM, 0, 0.14); f.glaze(h, {frame: NAVY, depth: 0.14, lights: Math.max(2, Math.round(h.w / 1.05)), transoms: [6.6], bar: 0.08});
      } else { blinds(f, 5, 7.4, sunny(i), sk[i]); f.face(rect(0, f.len, 7.4, 8.25), [], 0, PODIUM); }
    }
    const p = path.slice(from);
    sweep(p, [[0, 3.55], [0.07, 3.55], [0.07, 3.68], [0, 3.68]], ZINC);
    sweep(p, [[0, 4.88], [0.06, 4.88], [0.06, 5], [0, 5]], STEEL);
    sweep(p, [[0, 7.4], [0.42, 7.4], [0.42, 7.62], [0.12, 8.32], [-0.2, 8.32], [-0.2, 8.2]], ZINC);
    ribs(p, 0.42, 7.62, 0.12, 8.32);
  };
  /** Standing seams on a raked zinc hood. */
  const ribs = (path: P2[], o0: number, y0: number, o1: number, y1: number) => {
    for (let i = 0; i < path.length - 1; i++) {
      const f = new Front(b, path[i], path[i + 1]), n = Math.round(f.len / 0.85), dy = (o0 - o1) * 0.05, dz = (y1 - y0) * 0.045;
      for (let k = 1; k < n; k++) { const t = f.len * k / n; f.quad([t - 0.025, y0, o0 + dz], [t + 0.025, y0, o0 + dz], [t + 0.025, y1 + dy, o1 + dz], [t - 0.025, y1 + dy, o1 + dz], PALE); }
    }
  };
  /** The one-storey west podium: brick base, tall glass, zinc hood. */
  const lowPodium = (path: P2[], base: number, garage = -1) => {
    const sk = skews(path);
    for (let i = 0; i < path.length - 1; i++) {
      const f = new Front(b, path[i], path[i + 1]);
      if (i === garage) { const h: Hole = {t: f.len / 2, w: 2.9, y0: 0.05, y1: 1.7}; f.wall(rect(0, f.len, 0, base), [h], PODIUM, 0, 0.3); f.patch(h.t - 1.45, h.t + 1.45, 0.05, 1.7, -0.3, NAVY); for (const y of [0.45, 0.85, 1.25]) f.box(h.t - 1.4, h.t + 1.4, y, y + 0.04, -0.3, -0.26, FOIL); }
      else f.face(rect(0, f.len, 0, base), [], 0, PODIUM);
      if (i === path.length - 2 || (garage >= 0 && f.len < 3.4)) { const h: Hole = {t: f.len / 2, w: f.len - 0.5, y0: base + 0.05, y1: 4.6}; f.wall(rect(0, f.len, base, LOW), [h], PODIUM, 0, 0.14); f.glaze(h, {frame: NAVY, depth: 0.14, lights: Math.round(h.w / 1.05), transoms: [3.6], bar: 0.08}); }
      else { blinds(f, base, 4.65, false, sk[i]); f.face(rect(0, f.len, 4.65, LOW), [], 0, PODIUM); }
    }
    sweep(path, [[0, base - 0.12], [0.08, base - 0.12], [0.08, base], [0, base]], PALE);
    sweep(path, [[0, 4.65], [0.42, 4.65], [0.42, 4.85], [0.12, 5.6], [-0.2, 5.6], [-0.2, 5.5]], ZINC); ribs(path, 0.42, 4.85, 0.12, 5.6);
  };

  // ---------------------------------------------------------------- podium
  const NORTH = 2, SOUTH = 3.55 - 0.72;
  podium(BIG, 1, i => i < 16 ? SOUTH : NORTH, i => i < 21, {3: [[0.5, 1.5, 'glass'], [1.55, 3.9, 'plant']], 15: [[2.6, 3.9, 'plant'], [4.4, 5.4, 'glass']], 19: [[4.6, 7.6, 'glass'], [8.1, 9.1, 'glass']], 21: [[0.35, 2.95, 'open']]}, [7, 12, 24]);
  podium(EAST_BULGE, 0, () => NORTH, () => false, {2: [[1.2, 3.0, 'glass']]}, [0, 4]);
  podium(MID_BULGE, 0, () => NORTH, () => false, {}, [0, 4]);
  lowPodium(WEST_BULGE, 1.35); lowPodium(WEST_LOW, 2.2, 3);
  { // the taller podium's flank over the low roof
    const f = new Front(b, BIG[0], BIG[1]), h: Hole = {t: 4.6, w: 2.1, y0: 5.75, y1: 7.1};
    f.wall(rect(0, f.len, LOW - 0.05, 7.4), [h], PODIUM, 0, 0.16); f.glaze(h, {frame: NAVY, depth: 0.16, lights: 2, bar: 0.07});
    sweep([BIG[0], BIG[1]], [[0, 7.4], [0.42, 7.4], [0.42, 7.62], [0.12, 8.32], [-0.2, 8.32]], ZINC);
  }
  for (const s of source.surfaces.filter(x => x.type === 'RoofSurface')) {
    const ys = s.rings[0].map(p => p[1]), top = Math.max(...ys); if (top > 9) continue;
    plane(s.rings[0].map(p => [p[0], p[2]] as P2), top < 6 ? LOW : HIGH, ROOF);
  }
  sign(new Front(b, BIG[22], BIG[23]), 0.9, 6.2, 3.88); sign(new Front(b, BIG[20], BIG[21]), 0.6, 6, 3.88); sign(new Front(b, MID_BULGE[2], MID_BULGE[3]), 0.2, 4.1, 3.88);
  { // corner steps
    const f = new Front(b, BIG[21], BIG[22]);
    const step = (d: number, y0: number, y1: number) => { const e = 0.5 + d * 0.5, pts: P2[] = [[-e, 0], [-e * 0.6, d * 0.75], [0.3, d], [f.len - 0.3, d], [f.len + e * 0.6, d * 0.75], [f.len + e, 0]], w = pts.map(p => f.at(p[0], p[1])); plane(w, y1, PALE); sweep(w, [[0, y0], [0, y1]], PALE); };
    step(2, 0, 0.09); step(1.5, 0.09, 0.18);
  }
  { // loading platform on the south side
    const f = new Front(b, BIG[3], BIG[4]);
    f.box(0.3, 4.1, 0, 0.75, 0.05, 1.9, PODIUM); f.box(0.25, 4.15, 0.75, 0.85, 0.05, 1.95, PALE);
    for (let k = 0; k < 4; k++) f.box(-0.9 + 0.3 * k, -0.6 + 0.3 * k, 0, 0.2 * (k + 1), 0.5, 1.7, PALE);
    for (const y of [1.3, 1.75]) f.box(1.7, 4.1, y, y + 0.05, 1.85, 1.9, RAIL);
    for (const t of [1.7, 2.9, 4.05]) f.box(t, t + 0.05, 0.85, 1.8, 1.85, 1.9, RAIL);
  }

  // ---------------------------------------------------------------- housing, north
  const N = new Front(b, NE, N_END), tOf = (p: P2) => { const u: P2 = [(N.e[0] - N.a[0]) / N.len, (N.e[1] - N.a[1]) / N.len]; return (p[0] - N.a[0]) * u[0] + (p[1] - N.a[1]) * u[1]; };
  const TOWERS: [number, number][] = [[[19.96, 5.97], [16.46, 4.38]], [[4.84, -0.84], [1.35, -2.43]], [[-10.24, -7.65], [-13.71, -9.21]]].map(([p, q]) => [tOf(p as P2), tOf(q as P2)] as [number, number]);
  const DEEP = -1.5;
  /** Windows in a brick head: big ones with a pale lintel and sill, small square ones, glass-block squares. */
  const headWindows = (f: Front, y0: number, cells: [number, 'big' | 'mid' | 'slim' | 'small' | 'block'][], floors: number[]) => {
    const size = {big: [1.75, 0.75, 2.25], mid: [1.25, 0.75, 2.25], slim: [0.8, 0.85, 2.25], small: [0.62, 1.35, 2.05], block: [0.7, 1.35, 2.05]} as const, holes: Hole[] = [], kinds: string[] = [];
    for (const y of floors) for (const [t, k] of cells) { const [w, a, c] = size[k]; holes.push({t, w, y0: y + a, y1: y + c}); kinds.push(k); }
    f.wall(rect(0, f.len, y0, EAVE + 0.02), holes, BRICK, 0, 0.14);
    holes.forEach((h, i) => {
      const k = kinds[i]; f.glaze(h, {frame: k === 'block' ? PALE : RAIL, glass: k === 'block' ? CURTAIN : 'glass', depth: 0.14, lights: k === 'big' || k === 'mid' || k === 'block' ? 2 : 1, transoms: k === 'block' ? [(h.y0 + h.y1) / 2] : [], bar: 0.07});
      if (k === 'big' || k === 'mid') { f.patch(h.t - h.w / 2 + 0.08, h.t - h.w * 0.1, h.y0 + 0.08, h.y1 - 0.08, -0.095, CURTAIN); f.band(h.t - h.w / 2 - 0.12, h.t + h.w / 2 + 0.12, h.y1, h.y1 + 0.14, 0.05, PALE); }
      f.band(h.t - h.w / 2 - 0.06, h.t + h.w / 2 + 0.06, h.y0 - 0.08, h.y0, 0.07, PALE);
    });
  };
  const barRail = (f: Front, t0: number, t1: number, y: number, o: number) => {
    f.box(t0, t1, y + 1, y + 1.05, o - 0.025, o + 0.025, STEEL); f.box(t0, t1, y + 0.1, y + 0.14, o - 0.02, o + 0.02, STEEL);
    const n = Math.round((t1 - t0) / 0.22); for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n; f.patch(t - 0.014, t + 0.014, y, y + 1, o, STEEL); }
  };
  /** An open gallery bay: brick back wall with doors and windows, slabs with a pale edge, bar rails, navy posts. */
  const HOLES: P2[][] = [];
  const gallery = (t0: number, t1: number, floors: number[]) => {
    const W = t1 - t0, back = new Front(b, N.at(t0, DEEP), N.at(t1, DEEP)), holes: Hole[] = [], doorAt: boolean[] = [];
    const cells: [number, number, boolean][] = W > 11 ? [[0.12, 2.1, false], [0.27, 0.95, true], [0.4, 1.7, false], [0.6, 1.7, false], [0.73, 0.95, true], [0.88, 2.1, false]] : [[0.16, 2.1, false], [0.36, 0.95, true], [0.58, 1.5, false], [0.83, 2.1, false]];
    for (const y of floors) for (const [u, w, isDoor] of cells) { holes.push({t: u * W, w, y0: y + (isDoor ? 0.05 : 0.3), y1: y + 2.25}); doorAt.push(isDoor); }
    back.wall(rect(0, W, floors[0] - 0.05, EAVE + 0.02), holes, PODIUM, 0, 0.1);
    holes.forEach((h, i) => {
      if (doorAt[i]) { back.glaze(h, {frame: NAVY, depth: 0.1, lights: 1, bar: 0.12}); back.patch(h.t - 0.36, h.t + 0.36, h.y0 + 0.12, h.y0 + 1.1, -0.02, NAVY); }
      else { back.glaze(h, {frame: NAVY, depth: 0.1, lights: 2, transoms: [h.y0 + 0.62], bar: 0.08}); back.patch(h.t - h.w / 2 + 0.08, h.t + h.w / 2 - 0.08, h.y0 + 0.08, h.y0 + 0.58, 0.02, BLIND); }
    });
    // pale cheeks where the bay ends against a brick head or a stair tower
    N.quad([t0, floors[0], DEEP], [t0, floors[0], 0], [t0, EAVE, 0], [t0, EAVE, DEEP], PODIUM); N.quad([t1, floors[0], 0], [t1, floors[0], DEEP], [t1, EAVE, DEEP], [t1, EAVE, 0], PODIUM);
    floors.forEach((y, i) => { if (i) N.box(t0, t1, y - 0.24, y, DEEP + 0.001, 0.12, PALE); barRail(N, t0 + 0.05, t1 - 0.05, y, 0.03); });
    const posts = W > 11 ? 3 : 2; for (let k = 1; k <= posts; k++) N.column(t0 + W * k / (posts + 1), 0.24, floors[0], EAVE + 0.02, 0.075, STEEL);
    for (const u of W > 11 ? [0.3, 0.7] : [0.5]) HOLES.push(Array.from({length: 16}, (_, k) => { const a = k * Math.PI / 8; return N.at(t0 + W * u + 0.62 * Math.cos(a), -0.62 + 0.42 * Math.sin(a)); }));
  };
  const headE = 4.4, headW = N.len;
  gallery(headE, TOWERS[0][0], FLOORS.slice(1)); gallery(TOWERS[0][1], TOWERS[1][0], FLOORS.slice(1)); gallery(TOWERS[1][1], TOWERS[2][0], FLOORS.slice(1)); gallery(TOWERS[2][1], headW, FLOORS);
  headWindows(new Front(b, NE, N.at(headE)), HIGH, [[1.55, 'big'], [3.45, 'small']], FLOORS.slice(1));

  // stair towers: glass between two round columns, a raked glass canopy over the recessed entrance
  for (const [t0, t1] of TOWERS) {
    const o = 0.45, W = t1 - t0, f = new Front(b, N.at(t0, o), N.at(t1, o)), foot = 3.95;
    f.face(rect(0, W, foot, EAVE), [], -0.1, 'glass');
    for (let i = 0; i <= 5; i++) { const t = 0.2 + (W - 0.4) * i / 5; f.box(t - 0.03, t + 0.03, foot, EAVE, -0.1, 0.02, NAVY); }
    for (const y of [foot, 5.55, 8.25, 10.95, 13.65, EAVE - 0.1]) f.box(0.17, W - 0.17, y - 0.05, y + 0.05, -0.1, -0.02, NAVY);
    for (const y of FLOORS.slice(1)) f.patch(0.24, W - 0.24, y - 0.3, y - 0.07, -0.05, BLIND);
    for (const s of [-1, 1]) { const t = s < 0 ? 0 : W; f.column(t, -0.05, 0, EAVE + 0.02, 0.2, PALE, 12); f.quad(...(s < 0 ? [[t, 0, -2], [t, 0, 0], [t, EAVE, 0], [t, EAVE, -2]] : [[t, 0, 0], [t, 0, -2], [t, EAVE, -2], [t, EAVE, 0]]) as [[number, number, number], [number, number, number], [number, number, number], [number, number, number]], PODIUM); }
    // entrance
    const e = new Front(b, f.at(0.02, -1.1), f.at(W - 0.02, -1.1)); e.glaze({t: e.len / 2, w: e.len, y0: 0.1, y1: foot}, {frame: NAVY, depth: 0, lights: 4, transoms: [2.5], bar: 0.09});
    for (const k of [0, 3]) e.box(e.len * k / 4 + 0.1, e.len * (k + 1) / 4 - 0.1, 0.12, 2.1, 0, 0.12, WOOD);
    f.quad([0, foot, -1.1], [W, foot, -1.1], [W, foot, 0], [0, foot, 0], SOFFIT); f.box(0, W, 0, 0.12, -1.1, 0.35, PALE);
    f.slab(rect(-0.35, W + 0.35, foot - 0.02, foot + 0.05), 1.15, 1.2, NAVY);
    f.quad([-0.3, foot, 1.18], [W + 0.3, foot, 1.18], [W + 0.3, foot + 0.55, 0.05], [-0.3, foot + 0.55, 0.05], CURTAIN); f.quad([W + 0.3, foot - 0.03, 1.18], [-0.3, foot - 0.03, 1.18], [-0.3, foot + 0.52, 0.05], [W + 0.3, foot + 0.52, 0.05], CURTAIN);
    for (let i = 0; i <= 4; i++) { const t = -0.3 + (W + 0.6) * i / 4; f.quad([t - 0.03, foot + 0.05, 1.19], [t + 0.03, foot + 0.05, 1.19], [t + 0.03, foot + 0.6, 0.06], [t - 0.03, foot + 0.6, 0.06], NAVY); }
  }

  // ---------------------------------------------------------------- housing, ends
  headWindows(new Front(b, SE2, NE), HIGH, [[2.3, 'big'], [5.2, 'slim'], [7.3, 'block'], [10.4, 'mid']], FLOORS.slice(1));
  headWindows(new Front(b, SE, SE2), HIGH, [], []);
  const cellsW: [number, 'big' | 'mid' | 'slim' | 'small' | 'block'][][] = [[[1.2, 'small']], [[1.5, 'big']], [[1.6, 'mid'], [3.4, 'block']], [[0.85, 'slim']], [[3.4, 'big']], []];
  const OVER = 4.75;
  WEST.slice(0, -1).forEach((p, i) => headWindows(new Front(b, p, WEST[i + 1]), i ? OVER : LOW - 0.05, cellsW[i], FLOORS));
  { // the west head stands on round columns over a set-back glazed ground floor
    const under = WEST.slice(1), IN = pushed(under, [-1.5, -1.9, -1.9, -1.9, -0.05, 0]), inner: P2[] = [under[0], IN[1], IN[2], IN[3], IN[4], SW];
    plane(under, OVER, SOFFIT, true);
    for (let i = 0; i < inner.length - 1; i++) { const f = new Front(b, inner[i], inner[i + 1]), sk = skews(inner)[i]; f.face(rect(0, f.len, 0, 0.9), [], 0, PODIUM); f.face(rect(0, f.len, 4.3, OVER), [], 0, PODIUM); blinds(f, 0.9, 4.3, false, sk); }
    const col = (p: P2, q: P2, t: number) => { const f = new Front(b, p, q); f.column(t, -0.35, 0, OVER, 0.22, PALE, 12); };
    col(under[1], under[2], 0.4); col(under[1], under[2], 4.1); col(under[3], under[4], 1.5); col(under[3], under[4], 6.1); col(under[0], under[1], 0.4);
  }

  // ---------------------------------------------------------------- housing, south
  const S = new Front(b, SW, SE), END = 2.9, PIER = 5, BAY = (S.len - 2 * END - 3 * PIER) / 4;
  const pier = (t0: number, t1: number, cells: [number, 'big' | 'mid' | 'slim' | 'small' | 'block'][], floors: number[]) => headWindows(new Front(b, S.at(t0), S.at(t1)), floors[0] - 0.05, cells, floors);
  pier(0, END, [[1.45, 'mid']], FLOORS); pier(S.len - END, S.len, [[1.45, 'big']], FLOORS.slice(1));
  const louvred = (f: Front, h: Hole) => f.box(h.t - h.w / 2 + 0.03, h.t + h.w / 2 - 0.03, (h.y0 + h.y1) / 2 - 0.03, (h.y0 + h.y1) / 2 + 0.03, -0.08, 0.02, PALE);
  for (let k = 0; k < 3; k++) {
    const t0 = END + BAY + k * (PIER + BAY), floors = k ? FLOORS.slice(1) : FLOORS; pier(t0, t0 + PIER, [[1.15, 'small'], [3.85, 'small']], floors);
    const f = new Front(b, S.at(t0), S.at(t0 + PIER)); for (const y of floors) for (const t of [1.15, 3.85]) louvred(f, {t, w: 0.62, y0: y + 1.35, y1: y + 2.05});
  }
  /** Bay: glass splayed back from the piers to a glazed wall, a floor with a rounded balcony, panelled rail. */
  const DEPTH = 1.35, SPLAY = 2.1;
  const bay = (t0: number, floors: number[]) => {
    const t1 = t0 + BAY, a = S.at(t0), c = S.at(t0 + SPLAY, -DEPTH), d = S.at(t1 - SPLAY, -DEPTH), e = S.at(t1);
    const left = new Front(b, a, c), mid = new Front(b, c, d), right = new Front(b, d, e);
    floors.forEach((y, i) => {
      const y1 = (floors[i + 1] ?? EAVE + 0.22) - 0.22, lo = y + 0.01;
      for (const f of [left, right]) {
        const L = f.len; f.face(rect(0, L, lo, y1), [], -0.06, 'glass'); f.box(0, L, lo, y + 0.9, -0.06, 0, BLIND); f.box(0, L, y1 - 0.14, y1, -0.06, 0, BLIND);
        f.patch(0.06, L * 0.48, y + 1, y1 - 0.16, -0.015, CURTAIN); f.patch(L * 0.62, L - 0.06, y + 1, y1 - 0.16, -0.015, CURTAIN);
        for (const t of [0.04, L / 2, L - 0.04]) f.box(t - 0.04, t + 0.04, lo, y1, -0.06, 0.05, NAVY); f.box(0.08, L - 0.08, y + 0.9, y + 0.98, -0.06, 0.025, NAVY);
      }
      mid.glaze({t: mid.len / 2, w: mid.len, y0: lo, y1}, {frame: NAVY, depth: 0, lights: 6, transoms: [y + 1.95], bar: 0.09}, -0.06);
      for (const [u, w] of [[0.02, 0.13], [0.34, 0.1], [0.55, 0.11], [0.86, 0.12]]) mid.patch(mid.len * u + 0.06, mid.len * (u + w), y + 0.1, y1 - 0.1, -0.024, CURTAIN);
      // balcony: a flat curve with rounded ends
      const m = (t0 + t1) / 2, half = BAY / 2 - 0.95, out = 1.45, arc: P2[] = Array.from({length: 17}, (_, k) => { const u = -1 + k / 8, s = Math.sin(u * Math.PI / 2); return [m + half * s, out * Math.pow(1 - Math.pow(Math.abs(s), 3), 0.55)]; });
      const edge = arc.map(p => S.at(p[0], p[1])), floor: P2[] = [a, ...edge, e, d, c];
      if (i) { plane(floor, y, PALE); plane(floor, y - 0.22, SOFFIT, true); sweep([a, edge[0]], [[0, y - 0.22], [0, y]], PALE); sweep([edge[16], e], [[0, y - 0.22], [0, y]], PALE); sweep(edge, [[0, y - 0.22], [0, y]], PALE); }
      sweep(edge, [[-0.05, y + 0.08], [-0.05, y + 0.95]], RAIL); sweep([...edge].reverse(), [[0.09, y + 0.08], [0.09, y + 0.95]], RAIL);
      sweep(edge, [[-0.12, y + 0.95], [0, y + 0.95], [0, y + 1.02], [-0.12, y + 1.02]], STEEL);
      for (let k = 0; k <= 16; k += 2) { const q = arc[k]; S.box(q[0] - 0.025, q[0] + 0.025, y, y + 0.95, Math.max(0.02, q[1] - 0.15), Math.max(0.06, q[1] - 0.1), STEEL); }
    });
  };
  for (let k = 0; k < 4; k++) bay(END + k * (BAY + PIER), k ? FLOORS.slice(1) : FLOORS);

  // ---------------------------------------------------------------- roofs
  const HOUSE: P2[] = [NE, ...WEST, SE, SE2], over = [0.75, 0.6, 0.6, 0.6, 0.6, 0.6, 0.8, 1.5, 0.7, 0.7], eave = pushed(HOUSE, over);
  plane(eave, EAVE, SOFFIT, true, HOLES); plane(eave, EAVE + 0.32, ROOF, false, HOLES); sweep(eave, [[0, EAVE], [0.03, EAVE + 0.1], [0.03, EAVE + 0.32], [0, EAVE + 0.32]], ZINC, true);
  for (const h of HOLES) sweep(h, [[0, EAVE + 0.32], [0, EAVE]], PALE, true);
  // penthouse
  const y0 = EAVE + 0.3;
  TOP.forEach((p, i) => {
    const f = new Front(b, p, TOP[(i + 1) % TOP.length]), n = f.len > 6 ? Math.floor(f.len / 2.7) : 0, holes: Hole[] = Array.from({length: n}, (_, k) => ({t: f.len * (k + 0.5) / n, w: 1.9, y0: y0 + 0.35, y1: 18.45}));
    f.wall(rect(0, f.len, y0, 18.72), holes, BRICK, 0, 0.12); for (const h of holes) f.glaze(h, {frame: NAVY, depth: 0.12, lights: 2, bar: 0.08});
  });
  const lid = pushed(TOP, TOP.map((_, i) => i === 3 ? 1 : 0.55)); plane(lid, 18.7, SOFFIT, true); plane(lid, 18.98, ROOF); sweep(lid, [[0, 18.7], [0, 18.98]], ZINC, true);
  { const g = new T.CylinderGeometry(0.75, 0.75, 0.55, 14); g.translate(-13, 19.2, -1.2); b.add(g.toNonIndexed(), ZINC); }
  const bump = (ring: P2[], y: number) => { ring.forEach((p, i) => { const f = new Front(b, p, ring[(i + 1) % ring.length]); f.face(rect(0, f.len, y0, y), [], 0, BRICK); }); roof(b, ring.map(p => [p[0], y, p[1]]), ROOF); };
  bump([[-11.7, -4.1], [-12.26, -6.53], [-13.84, -6.94], [-15.2, -5.4]], 17.5); bump([[6.07, 7.72], [6.77, 5.33], [3.9, 4.05], [4.05, 6.9]], 17.5);
}
