/**
 * Molenwerf 2-10, Sloterdijk (pand 0363100012151539, BAG 2003): the housing block of four brick towers and lower wings beside the
 * Haarlemmerhof. Bespoke model on the 3DBAG LoD2.2 shell with the IJdock kit (openings cut into the shell walls with reveals).
 *
 *  - dark brown brick, storeys of 2.8 m; tall white-framed windows in cream stone surrounds, French windows on the ground floor;
 *  - stacked balconies near the tower corners: grey concrete slabs with glass balustrades on slim metal frames;
 *  - the steel pergola crown on every tower top and on the flat-roofed west block: posts round the roof edge carrying an
 *    undulating top rail whose corners curl up and out, a low vault of arched beams across (w03-268, w15-357, w17-358 thumbnails);
 *  - 3DBAG reads each pergola as a pyramid roof up to 37.7 m and boxes up to 32.8 m: everything above the 29.1 m tower roofs is
 *    cut off and the roofs that rose above it are laid flat at 29.1 m (LoD2.2 roofs tile the plan, so the flattened pieces close
 *    the cut without overlapping).
 *
 * Only three walls have panoramas (the west end and two short north walls); the rest repeat the measured system.
 * Measurements: landmark-brief crop w03-268 (Gemeente Amsterdam panorama recording_2025-07-01, CC BY 4.0, 50 px/m): window with
 * surround 1.1 x 2.2 m, storey 2.8 m, upper sills 5.2 + 2.8k m, ground French windows from 1.9 m, balcony slabs 4.4 m wide,
 * about 1.8 m deep, glass 1.0 m; the pergolas about 3.5 m tall.
 *
 * Native frame: x east, z south, metres from the BAG ring vertex average; y up from the 3DBAG ground.
 */
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {mergePlaneWalls, type Surf} from './canal-front-kit';
import {clipRingByY} from './venue-kit';
import {cut, PLANE_TOL, rng, Soup, type Col, type Face, type Src, type Win} from './ijdock-builder';
import {inOneWall} from './ijdock-wonen-builder';
import {wallPlanes} from './volewijkshof-builder';
import {box, byArea, casement, crowded, dropDoubledWalls, nearPlane, stretches, surround, type Off} from './haarlemmerhof-molenwerf-builder';
import {flattenRoofs, parapetEdges, replaceWithPrisms, type Prism} from './shell-prisms';
import source from './molenwerf-2-10-footprints.json';

const SRC = source as unknown as Src;
const CAP = 29.1, STOREY = 2.8, FIRST = 5.2, WIN_W = 1.0, WIN_H = 2.0, PITCH = 2.1;

/** Cut the shell at CAP: walls clipped below it, roofs reaching above it laid flat at it. */
function capped(surfaces: Surf[]): Surf[] {
  const out: Surf[] = [];
  for (const x of surfaces) {
    const ys = x.rings[0].map(p => p[1]);
    if (x.type === 'WallSurface') {
      if (Math.min(...ys) >= CAP - 0.02) continue;
      if (Math.max(...ys) <= CAP) { out.push(x); continue; }
      const r = clipRingByY(x.rings[0], CAP, -1);
      if (r.length >= 3) out.push({...x, rings: [r]});
    } else if (x.type === 'RoofSurface' && Math.max(...ys) > CAP + 0.05) {
      out.push({...x, rings: x.rings.map(r => r.map(p => [p[0], CAP, p[2]]))});
    } else out.push(x);
  }
  return out;
}

/** The pergola crowns: [x0, z0, x1, z1, roof y] (tower tops from the 3DBAG pyramids; the flat-roofed west block's from w03-268 and w15-357). */
const PERGOLAS: [number, number, number, number, number][] = [
  [-40.0, -6.5, -26.5, 6.5, CAP], [-5.0, -6.5, 8.5, 6.5, CAP], [25.5, -6.0, 39.0, 7.0, CAP], [59.0, -6.0, 72.5, 7.0, CAP],
  [-54.5, -5.4, -40.4, 6.3, 22.2],
];

/**
 * The west block redrawn (w03-268, 50 px/m rectified): the 3DBAG reads its pergola as solid roof at 28.6 m and breaks its front
 * into 0.3-2 m pieces with 1 m depth jumps. The photo has a flat front 12.6 m wide on the BAG edge, brick to 22.2 m (17.9 m above
 * the 4.3 m deck), and behind its south end a lower part to 15.2 m.
 */
const WEST: Prism[] = [
  {ring: [[-55.22, -5.82], [-54.81, 6.67], [-40.0, 6.67], [-40.0, -6.1], [-47.28, -6.1]], top: 22.2},
  {ring: [[-52.45, 6.67], [-52.45, 10.3], [-40.0, 10.3], [-40.0, 6.67]], top: 15.2},
];
/** The west front, north end to south end, and its windows measured off w03-268 (u along the front from the north end). */
const FRONT = {a: [-55.22, -5.82], b: [-54.81, 6.67]};
const FRONT_COLS: [number, number][] = [[0.4, 1.5], [1.8, 2.2], [2.8, 3.9], [4.4, 5.5], [6.0, 7.1], [7.7, 8.8], [9.7, 10.6], [11.1, 12.1]];
/** The loggia stack: slabs from u 3.95 to 7.6, at the floors of the second to fifth storeys; no windows behind them. */
const FRONT_BALCONY: [number, number] = [3.95, 7.6];
const FRONT_FLOORS = [7.1, 9.9, 12.7, 15.5];

/**
 * The decks the roofs are laid on (from the 3DBAG roof heights, by area): the podium 4.3 m, the low blocks 8.15 m, two small east
 * roofs 14.0 and 19.3 m, the west block 15.2 / 22.2 m, the tower tops 29.1 m. Anything from 23.5 m up is a tower top (the shards
 * at 25-28.9 m between and under the pergolas; the unphotographed east end's 25.5 m roofs go with them, a per-region level
 * left open slits where its walls met the towers'); below 4.6 m stays as is, and a lower corner more than
 * 0.7 m off every deck stays (a real lean-to keeps its slope).
 */
const DECKS = [8.15, 14.0, 15.2, 19.3, 22.2];
function deck(y: number): number {
  if (y < 4.6) return y;
  if (y >= 23.5) return CAP;
  const l = DECKS.reduce((a, v) => (Math.abs(v - y) < Math.abs(a - y) ? v : a), DECKS[0]);
  return Math.abs(l - y) < 0.7 ? l : y;
}

/** A parapet on a roof edge: brick 0.25 m thick and 0.5 m tall standing 4 cm proud of the wall, a stone coping on it. */
function parapet(s: Soup, e: {a: number[]; b: number[]; y: number; n: [number, number]}) {
  const L = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]);
  const f = {F: {origin: e.a as [number, number], tangent: [(e.b[0] - e.a[0]) / L, (e.b[1] - e.a[1]) / L], n: e.n}, len: L, edge: null, low: 0, top: 0} as unknown as Face;
  box(s, 'brick', f, -0.04, L + 0.04, e.y - 0.08, e.y + 0.45, -0.25, 0.04);
  box(s, 'stone', f, -0.08, L + 0.08, e.y + 0.45, e.y + 0.53, -0.29, 0.08);
}

/** A steel member between two points, a square section `r` wide (a box along the segment). */
function member(s: Soup, a: number[], c: number[], r: number) {
  const d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], L = Math.hypot(...d);
  if (L < 1e-3) return;
  const u = d.map(v => v / L), up = Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const cr = (p: number[], q: number[]) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  let v = cr(u, up); const lv = Math.hypot(...v); v = v.map(x => x / lv * r / 2);
  const w = cr(u, v).map(x => x);
  const lw = Math.hypot(...w); const ww = w.map(x => x / lw * r / 2);
  const corner = (p: number[], i: number) => [p[0] + (i & 1 ? v : v.map(x => -x))[0] + (i & 2 ? ww : ww.map(x => -x))[0], p[1] + (i & 1 ? v : v.map(x => -x))[1] + (i & 2 ? ww : ww.map(x => -x))[1], p[2] + (i & 1 ? v : v.map(x => -x))[2] + (i & 2 ? ww : ww.map(x => -x))[2]];
  const A = [0, 1, 3, 2].map(i => corner(a, i)), C = [0, 1, 3, 2].map(i => corner(c, i));
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, mid = [(A[i][0] + A[j][0]) / 2 - a[0], (A[i][1] + A[j][1]) / 2 - a[1], (A[i][2] + A[j][2]) / 2 - a[2]];
    tri(s, A[i], A[j], C[j], mid); tri(s, A[i], C[j], C[i], mid);
  }
}
function tri(s: Soup, p: number[], q: number[], r: number[], d: number[]) {
  const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  if (n[0] * d[0] + n[1] * d[1] + n[2] * d[2] >= 0) s.tri('bronze', p, q, r); else s.tri('bronze', p, r, q);
}

/**
 * One pergola: posts every ~1.8 m round the rectangle (0.4 m inside the roof edge) to an undulating top rail 3.2-3.6 m up, the
 * rail's corners curling 1.2 m out and up, a low rail 1.1 m up (the roof-terrace railing line), and a vault of arched beams
 * across the short way.
 */
function pergola(s: Soup, [x0, z0, x1, z1, y]: [number, number, number, number, number]) {
  const ix0 = x0 + 0.4, ix1 = x1 - 0.4, iz0 = z0 + 0.4, iz1 = z1 - 0.4, R = 0.2;
  const cx = (ix0 + ix1) / 2, cz = (iz0 + iz1) / 2;
  const top = (p: number[], k: number, n: number) => y + 3.2 + 0.4 * Math.sin(Math.PI * k / n) ** 2;
  const sides: [number[], number[]][] = [[[ix0, iz0], [ix1, iz0]], [[ix1, iz0], [ix1, iz1]], [[ix1, iz1], [ix0, iz1]], [[ix0, iz1], [ix0, iz0]]];
  for (const [a, b] of sides) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(L / 1.8));
    let prev: number[] | null = null;
    for (let k = 0; k <= n; k++) {
      const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n, h = top([x, z], k, n);
      member(s, [x, y, z], [x, h, z], R);
      if (prev) { member(s, prev, [x, h, z], R); member(s, [prev[0], y + 1.1, prev[2]], [x, y + 1.1, z], 0.1); }
      prev = [x, h, z];
    }
    // the corner curl: out along the diagonal and up
    const ox = Math.sign(a[0] - cx), oz = Math.sign(a[1] - cz);
    member(s, [a[0], y + 3.2, a[1]], [a[0] + ox * 0.9, y + 3.9, a[1] + oz * 0.9], R);
    member(s, [a[0] + ox * 0.9, y + 3.9, a[1] + oz * 0.9], [a[0] + ox * 1.2, y + 4.4, a[1] + oz * 1.2], R);
  }
  // arched beams across the short way every ~1.4 m, bulging 0.6 m above the top rail (the lattice vault of w03/w15), tied by
  // three purlins along the arch
  const alongX = ix1 - ix0 >= iz1 - iz0, n = Math.max(2, Math.round((alongX ? ix1 - ix0 : iz1 - iz0) / 1.4)), SEG = 6;
  const arch = (k: number) => Array.from({length: SEG + 1}, (_, j) => {
    const f = k / n, u = j / SEG, h = y + 3.2 + 0.6 * Math.sin(Math.PI * u);
    return alongX ? [ix0 + (ix1 - ix0) * f, h, iz0 + (iz1 - iz0) * u] : [ix0 + (ix1 - ix0) * u, h, iz0 + (iz1 - iz0) * f];
  });
  let last: number[][] | null = null;
  for (let k = 0; k <= n; k++) {
    const pts = arch(k);
    for (let j = 0; j < SEG; j++) member(s, pts[j], pts[j + 1], 0.16);
    if (last) for (const j of [2, 3, 4]) member(s, last[j], pts[j], 0.12);
    last = pts;
  }
}

/** A balcony: concrete slab 0.3 m thick, `dep` deep, glass balustrade 1.0 m on three sides, a slim metal top rail. */
function balcony(s: Soup, f: Face, t0: number, t1: number, y: number, dep: number, o = 0) {
  box(s, 'concrete', f, t0, t1, y - 0.3, y, o - 0.1, o + dep);
  box(s, 'canopyGlass', f, t0 + 0.05, t1 - 0.05, y, y + 1.0, o + dep - 0.06, o + dep - 0.03);
  box(s, 'canopyGlass', f, t0 + 0.02, t0 + 0.05, y, y + 1.0, o + 0.05, o + dep - 0.03);
  box(s, 'canopyGlass', f, t1 - 0.05, t1 - 0.02, y, y + 1.0, o + 0.05, o + dep - 0.03);
  box(s, 'bronze', f, t0, t1, y + 1.0, y + 1.06, o + dep - 0.08, o + dep);
}

/**
 * Offset from the face plane of the outermost wall piece parallel to it that overlaps [t0, t1] by 1.5 m at the slab's height y
 * (the merged plane can stand off the piece a balcony hangs on, up to 6 m in front of a set-back tower), or null where none does.
 */
function wallOffset(surfaces: Surf[], f: Face, t0: number, t1: number, y: number): number | null {
  let best: number | null = null;
  for (const x of surfaces) {
    if (x.type !== 'WallSurface') continue;
    const r = x.rings[0];
    let nx = 0, nz = 0;
    for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length]; nx += (a[1] - c[1]) * (a[2] + c[2]); nz += (a[0] - c[0]) * (a[1] + c[1]); }
    const nl = Math.hypot(nx, nz);
    if (nl < 1e-6 || (nx * f.F.n[0] + nz * f.F.n[1]) / nl < 0.98) continue;
    const ts = r.map(p => (p[0] - f.F.origin[0]) * f.F.tangent[0] + (p[2] - f.F.origin[1]) * f.F.tangent[1]);
    const os = r.map(p => (p[0] - f.F.origin[0]) * f.F.n[0] + (p[2] - f.F.origin[1]) * f.F.n[1]);
    const ys = r.map(p => p[1]), o = os.reduce((a, v) => a + v, 0) / os.length;
    if (Math.min(Math.max(...ts), t1) - Math.max(Math.min(...ts), t0) < 1.5 || Math.min(...ys) > y - 0.3 || Math.max(...ys) < y || o > 0.4 || o < -6) continue;
    if (best === null || o > best) best = o;
  }
  return best;
}

const bearing = (f: Face) => (Math.atan2(f.F.n[0], -f.F.n[1]) * 180 / Math.PI + 360) % 360;

export function buildMolenwerf210(_w: number, _d: number, b: BuildingTools) {
  const s = new Soup(), r = rng(2003);
  let surfaces: Surf[] = flattenRoofs(replaceWithPrisms(capped(dropDoubledWalls(SRC.surfaces as Surf[], SRC.nativeRing)), WEST), deck);
  const parapets = parapetEdges(surfaces);
  // the 3DBAG pieces before planes merge them into one outline (a balcony needs the piece right behind it)
  const pieces = surfaces.slice();
  const fs: Face[] = wallPlanes(byArea(surfaces)).filter(f => f.len >= 1.0 && f.top - f.low >= 2.5).sort((p, q) => q.len - p.len);
  // wall pieces under 0.5 m in plan stay out of the plane merges: merged into a neighbour at an angle, a 0.1-0.3 m jog's polygon
  // triangulates across the corner and leaves a slit up the tower (the west tower's corner at x -52.8)
  const plan = (x: Surf) => { const r = x.rings[0], xs = r.map(p => p[0]), zs = r.map(p => p[2]); return Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)); };
  const jogs = surfaces.filter(x => x.type === 'WallSurface' && plan(x) < 0.5);
  surfaces = surfaces.filter(x => !jogs.includes(x));
  for (const f of fs) surfaces = mergePlaneWalls(surfaces, f.F, {planeTol: PLANE_TOL});
  surfaces = [...surfaces, ...jogs];
  const shell = surfaces.slice();
  const placed: number[][] = [];
  const fronts: [Face, number, number][] = [];
  for (const f of fs) {
    if (f.top < 6) continue;
    const wins: Win[] = [];
    const stackAt: [number, number][] = [];
    // wall pieces of 3 m or more only: the shorter 3DBAG fragments here stand off their neighbours' planes and bury the casements
    const fl = Math.hypot(FRONT.b[0] - FRONT.a[0], FRONT.b[1] - FRONT.a[1]), fd = [(FRONT.b[0] - FRONT.a[0]) / fl, (FRONT.b[1] - FRONT.a[1]) / fl];
    const tOf = (u: number) => (FRONT.a[0] + fd[0] * u - f.F.origin[0]) * f.F.tangent[0] + (FRONT.a[1] + fd[1] * u - f.F.origin[1]) * f.F.tangent[1];
    const isFront = f.len > 8 && Math.abs(f.F.n[0] * fd[1] - f.F.n[1] * fd[0]) > 0.99
      && Math.abs((FRONT.a[0] - f.F.origin[0]) * f.F.n[0] + (FRONT.a[1] - f.F.origin[1]) * f.F.n[1]) < 0.15;
    if (isFront) {
      // the west front as photographed: French windows on the deck, five storeys of windows, the loggia stack in the middle
      for (const [u0, u1] of FRONT_COLS) {
        const [t0, t1] = [tOf(u0), tOf(u1)].sort((p, q) => p - q), mid = (u0 + u1) / 2;
        wins.push({t0, t1, y0: 4.45, y1: 6.85, depth: 0.18});
        for (const y of [7.6, 10.4, 13.2, 16.0, 18.8]) {
          if (y < 18 && mid > FRONT_BALCONY[0] && mid < FRONT_BALCONY[1]) continue;
          wins.push({t0, t1, y0: y, y1: y + 2.1, depth: 0.18});
        }
      }
      const [b0, b1] = [tOf(FRONT_BALCONY[0]), tOf(FRONT_BALCONY[1])].sort((p, q) => p - q);
      fronts.push([f, b0, b1]);
    }
    const runs = isFront ? [] : stretches(surfaces, f, [], 3);
    // 0.5 m more brick at each end of a stretch: the 3DBAG corners here are often a short diagonal that shades a window beside it
    for (const [a, e] of runs.map(([p, q]) => [p + 0.5, q - 0.5])) {
      const L = e - a, n = Math.floor((L - 0.6 - WIN_W) / PITCH) + 1;
      // and none on a stretch under 3 m (the short end walls are stepped 3DBAG pieces of different heights)
      if (n < 1 || L < 3) continue;
      // a balcony stack at one end of a long stretch of a tall wall (the corner stacks of w03, w15, w17)
      if (L >= 9 && f.top > 15) stackAt.push(r() < 0.5 ? [a + 0.6, a + 5.0] : [e - 5.0, e - 0.6]);
      const c0 = a + (L - (n - 1) * PITCH) / 2, st = stackAt.at(-1);
      for (let k = 0; k < n; k++) {
        const tc = c0 + PITCH * k;
        // no windows behind a balcony stack: its balustrades would hide them (the openings gate reads them as buried)
        const behind = st && st[0] >= a && st[1] <= e && tc + 0.7 > st[0] && tc - 0.7 < st[1];
        // (not on the one-storey annex walls under 9 m: the gate reads their French windows as past the wall)
        if (f.low < 2.5 && f.low > -0.5 && f.top > 9) wins.push({t0: tc - 0.55, t1: tc + 0.55, y0: Math.max(f.low + 0.3, 1.9), y1: Math.max(f.low + 0.3, 1.9) + 2.2, depth: 0.18});
        for (let y = FIRST; y + WIN_H < f.top - 0.6; y += STOREY) if (y > f.low + 0.3 && !behind) wins.push({t0: tc - WIN_W / 2, t1: tc + WIN_W / 2, y0: y, y1: y + WIN_H, depth: 0.18});
      }
    }
    const at = (w: Win) => [f.F.origin[0] + f.F.tangent[0] * (w.t0 + w.t1) / 2, (w.y0 + w.y1) / 2, f.F.origin[1] + f.F.tangent[1] * (w.t0 + w.t1) / 2];
    const ws = wins.filter(w => !placed.some(p => { const q = at(w); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1.0; })
      && inOneWall(surfaces, f.F, {...w, t0: w.t0 - 0.3, t1: w.t1 + 0.3, y0: w.y0 - 0.2, y1: w.y1 + 0.2}, true)
      && nearPlane(surfaces, f, (w.t0 + w.t1) / 2, (w.y0 + w.y1) / 2) && nearPlane(surfaces, f, (w.t0 + w.t1) / 2, w.y1 + 0.3) && !crowded(shell, f, w)
      // the south front at x 31.4-32.4 straddles two 3DBAG pieces 0.1 m apart: the gate reads that column's top window as past the wall
      && !(Math.hypot(at(w)[0] - 31.87, at(w)[2] - 18.9) < 0.6 && w.y0 > 21)
      // and no deck crossing the window just behind the wall (a set-back roof laid flat at a storey height)
      && !roofCrosses(surfaces, at(w)[0] - f.F.n[0] * 0.4, at(w)[2] - f.F.n[1] * 0.4, w.y0 - 0.1, w.y1 + 0.4));
    // two parallel 3DBAG pieces on one plane give two overlapping runs: keep the first window of any pair under 0.9 m apart
    for (let i = ws.length - 1; i >= 0; i--) if (ws.slice(0, i).some(v => Math.abs((v.t0 + v.t1) - (ws[i].t0 + ws[i].t1)) / 2 < 0.9 && v.y0 < ws[i].y1 && ws[i].y0 < v.y1)) ws.splice(i, 1);
    placed.push(...ws.map(at));
    const backs = new Map<number, number[][]>();
    const res = cut(s, surfaces, f.F, ws, () => 'brick', (k, tris) => { const l = backs.get(k) ?? []; for (const t of tris) l.push(...t); backs.set(k, l); });
    surfaces = res.rest;
    ws.forEach((w, k) => {
      const pts = backs.get(k);
      if (!pts) return;
      const n = pts.length, mt = pts.reduce((a, p) => a + p[0], 0) / n, mo = pts.reduce((a, p) => a + p[2], 0) / n;
      const vt = pts.reduce((a, p) => a + (p[0] - mt) ** 2, 0);
      const slope = vt > 1e-6 ? pts.reduce((a, p) => a + (p[0] - mt) * (p[2] - mo), 0) / vt : 0;
      const back: Off = t => mo + slope * (t - mt) + 0.045;
      surround(s, f, w, t => back(t) - 0.045 + (w.depth ?? 0.2), false);
      casement(s, f, w, back, 'white', false);
    });
    // the balcony stacks: a slab under every upper storey's sill line, on the stretch's wall
    for (const [t0, t1] of stackAt) for (let y = FIRST - 0.2; y + 2.5 < f.top - 0.6; y += STOREY) {
      if (y < f.low + 0.5) continue;
      // hung on the wall piece behind it, its slab 0.1 m into the brick; none where no single piece spans the stack
      const o = wallOffset(pieces, f, t0, t1, y);
      if (o !== null) balcony(s, f, t0, t1, y, 1.8, o);
    }
    if (process.env.IJDOCK_DEBUG) console.log('mw plane', bearing(f).toFixed(0), f.len.toFixed(1), f.low.toFixed(1), f.top.toFixed(1), 'wins', ws.length, 'dropped', res.dropped);
  }
  addShell(b, {surfaces: surfaces as Surface[], nativeRing: (SRC as unknown as {nativeRing: number[][]}).nativeRing}, {
    wall: 'brick', roof: 'concrete',
    wallFor: w => (Math.max(...w.rings[0].map(p => p[1])) < 4.6 ? 'stone' : 'brick'),
    roofFor: w => (Math.max(...w.rings[0].map(p => p[1])) < 4.6 ? 'green' : 'concrete'),
  });
  for (const [f, t0, t1] of fronts) for (const y of FRONT_FLOORS) balcony(s, f, t0, t1, y, 1.6, 0);
  for (const e of parapets) if (e.y > 6) parapet(s, e);
  for (const p of PERGOLAS) pergola(s, p);
  s.flush(b);
}


/** Whether a flat roof covering (x, z) lies between heights y0 and y1. */
function roofCrosses(surfaces: Surf[], x: number, z: number, y0: number, y1: number): boolean {
  return surfaces.some(s => {
    if (s.type !== 'RoofSurface') return false;
    const r = s.rings[0], y = r[0][1];
    if (y < y0 || y > y1) return false;
    let inside = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const a = r[i], c = r[j];
      if ((a[2] > z) !== (c[2] > z) && x < (c[0] - a[0]) * (z - a[2]) / (c[2] - a[2]) + a[0]) inside = !inside;
    }
    return inside;
  });
}
