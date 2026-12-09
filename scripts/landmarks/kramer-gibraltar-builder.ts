import pc, {type MultiPolygon, type Polygon} from 'polygon-clipping';
import type {BuildingTools} from './cultural-builders';
import {ledgeStrip, roofHeightAt, slab, type Frame} from './nearbar-kit';
import {flushFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, stripDormer, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {mansardRoof} from './mansard-roof';
import {quad} from './shell-prisms';
import type {Surf} from './canal-front-kit';
import kijkSource from './kramer-kijkduinstraat-footprints.json';
import livWestSource from './kramer-livornostraat-west-footprints.json';
import livOostSource from './kramer-livornostraat-oost-footprints.json';
import solSource from './kramer-solebaystraat-footprints.json';

/**
 * P.L. Kramer's 1937 housing between the Haarlemmerweg and the Gibraltarstraat (Bos en Lommer, Landlust-Zuid; ordekaart object
 * 14862, orde Basis; 181 BAG panden in artifacts/blocks/candidates.json, 95 with an address, drawn; the 86 unaddressed court
 * sheds stay with the tiles). Two closed blocks either side of the Livornostraat, the west one between the Kijkduinstraat and
 * the Livornostraat, the east one between the Livornostraat and the Solebaystraat with a cross wing (Livornostraat 22 /
 * Solebaystraat 77) through its middle. Split per street front on the whole complex's frame (block-complex-prepare --complex
 * --surface-pand --party=shell --foot-to-ground; 3DBAG gives heights only, see `kramerShell`):
 *  - kramer-kijkduinstraat: Kijkduinstraat 64-102 and Haarlemmerweg 545-551 (24 panden);
 *  - kramer-livornostraat-west: Livornostraat 1-39 and Gibraltarstraat 16-22 (24);
 *  - kramer-livornostraat-oost: Livornostraat 2-42 with the cross wing, Haarlemmerweg 535-541 (24);
 *  - kramer-solebaystraat: Solebaystraat 55-101 and Gibraltarstraat 2-10 (23).
 *
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/kramer-*-brief.md (heights on the
 * Haarlemmerweg crop lo w06-359, 2025_09_26_05_36_39_00331, and the Gibraltarstraat crop lw w03-179, _00807, both 50 px/m):
 *  - red-brown brick under a pantile roof: three storeys on the Livornostraat and the Gibraltarstraat (eaves 9.85 m), four on the
 *    Kijkduinstraat, Solebaystraat and Haarlemmerweg and on the corner houses (eaves 12.6 m); a white concrete gutter over an
 *    orange-red brick course, a small white dormer over every three-light window;
 *  - one rule along every street: the party lines alternate between a portiek (four green doors in a pale stone surround under a
 *    dark brick hood, two singles over it on every storey) and a grey downpipe, with a three-light window 2.45 m either side of
 *    the pipe on every storey (`longFront`, `headFront`); three-storey windows are wide and low (2.56 x 1.62 m), four-storey ones
 *    narrower and taller (2.1 x 2.0 m);
 *  - every corner of both blocks carries a stack of cantilevered balconies with pale parapets round the rounded corner, with a
 *    door pair, single and upper three-light window in the house next to it, shops under the Solebaystraat corners;
 *  - a pale stone plinth; the court sides (no panorama reaches them) are the plain grid.
 */
const C = {brick: 'brick', sash: 'frame', door: 'green', stone: 'stone', hood: 'bronze', cornice: 'pink', course: 'red',
  slab: 'concrete', pipe: 'blue', tile: 'ochre', glass: 'glass'} as const satisfies Record<string, Col>;

type Src = {surfaces: Surf[]; surfacePand: number[]; nativeRing: number[][]; nativeRings: number[][][]; complexRings: number[][][];
  complexBagIds: string[]; bagId: string; extraBagIds: string[]};

/** The two storey types: window sills, the three-light (T) and single (w) sizes, the portiek singles' offset, balcony floors. */
type Prof = {sills: number[]; tw: number; th: number; sw: number; sh: number; sUp: number; pOff: number; floors: number[]; eaves: number; top: number};
/** Three storeys (lw w03-179, 50 px/m): eaves 9.85 m, 3DBAG ridge 11.8 m. */
const LOW: Prof = {sills: [0.74, 3.77, 6.8], tw: 2.56, th: 1.62, sw: 1.35, sh: 1.62, sUp: 0, pOff: 1.25, floors: [2.95, 5.98], eaves: 9.85, top: 11.8};
/** Four storeys (lo w06-359, 50 px/m): eaves 12.6 m, 3DBAG ridge 14.85 m; singles 0.3 m higher-silled than the triples. */
const HIGH: Prof = {sills: [0.66, 3.61, 6.56, 9.51], tw: 2.1, th: 2.0, sw: 1.3, sh: 1.46, sUp: 0.3, pOff: 1.05, floors: [2.8, 5.75, 8.7], eaves: 12.6, top: 14.85};
const SLOPE = 4.5, BAL_D = 1.3;
const WIN = (o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.15, edge: 0.07, bar: 0.05, frame: C.sash, sill: C.cornice, ...o});

// ---------------------------------------------------------------------------------------------------------------------------
// The shell: 3DBAG drew these panden as flat boxes at the ridge height with walls jogging up to a metre off the BAG line; the
// photos show flat fronts on the BAG line under pitched roofs. Walls are the BAG outlines' edges per height class (one wall per
// straight run), the roofs one mansard per class (slopes from every outer edge to the 3DBAG ridge height, a narrow deck).

const toPoly = (r: number[][]): Polygon => [r.map(p => [p[0], p[1]] as [number, number])];
function inRing(r: number[][], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const a = r[i], b = r[j];
    if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
const inMp = (mp: MultiPolygon, x: number, z: number) => mp.some(poly => inRing(poly[0], x, z) && !poly.slice(1).some(h => inRing(h, x, z)));

type Status = 'out' | 'seam' | 'junction';
type Cls = {eaves: number; top: number; prof: Prof | null};
const ringArea = (r: number[][]) => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a) / 2; };
/** `mp` grown by about `g` m: a rectangle round every edge, run on `g` past its ends. */
function grow(mp: MultiPolygon, g: number): MultiPolygon {
  const bands: Polygon[] = [];
  for (const poly of mp) for (const ring of poly) for (let i = 0; i + 1 < ring.length; i++) {
    const a = ring[i], b = ring[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 1e-3) continue;
    const u = [(b[0] - a[0]) / L * g, (b[1] - a[1]) / L * g], n = [-u[1], u[0]];
    bands.push([[[a[0] - u[0] - n[0], a[1] - u[1] - n[1]], [b[0] + u[0] - n[0], b[1] + u[1] - n[1]], [b[0] + u[0] + n[0], b[1] + u[1] + n[1]], [a[0] - u[0] + n[0], a[1] - u[1] + n[1]], [a[0] - u[0] - n[0], a[1] - u[1] - n[1]]]]);
  }
  return pc.union(mp, ...bands) as MultiPolygon;
}

/**
 * The height classes of the plan. 3DBAG cut every wing into two flat halves for its pitched roof (street half at the ridge,
 * court half at the eaves): 14.8 / 12.7 m on the four-storey Kijkduinstraat, Solebaystraat and Haarlemmerweg wings, 11.8 / 9.6 m
 * on the three-storey Livornostraat and Gibraltarstraat wings, 1.5 m over the cross wing's middle (a low link). Each class is the
 * BAG plan within 1 m of its roof halves (3DBAG's walls stand up to a metre inside the BAG line); taller classes first, the
 * three-storey class takes the rest; slivers under 2 m2 join the four-storey class.
 */
export function heightClasses(src: Src): {cls: Cls; plan: MultiPolygon}[] {
  const ownPlan = pc.union([], ...src.nativeRings.map(toPoly)) as MultiPolygon;
  const roofs = src.surfaces.filter(s => s.type === 'RoofSurface').map(s => ({h: Math.max(...s.rings[0].map(p => p[1])), poly: [s.rings[0].map(p => [p[0], p[2]] as [number, number])] as Polygon}));
  const of = (f: (h: number) => boolean) => { const ps = roofs.filter(r => f(r.h)).map(r => r.poly); return ps.length ? pc.union([], ...ps) as MultiPolygon : []; };
  const tallR = of(h => h > 12.2), lowerR = of(h => h <= 8);
  let tall = tallR.length ? pc.intersection(ownPlan, grow(tallR, 1.0)) as MultiPolygon : [];
  const lowerH = Math.max(0, ...roofs.filter(r => r.h <= 8).map(r => r.h));
  let lower = lowerR.length ? pc.difference(pc.intersection(ownPlan, grow(lowerR, 1.0)), tall) as MultiPolygon : [];
  let low = pc.difference(ownPlan, tall, lower) as MultiPolygon;
  const small = (mp: MultiPolygon) => mp.filter(p => ringArea(p[0]) < 2);
  const big = (mp: MultiPolygon) => mp.filter(p => ringArea(p[0]) >= 2);
  const crumbs = [...small(low), ...small(lower)];
  if (crumbs.length && tall.length) tall = pc.union(tall, ...crumbs) as MultiPolygon;
  low = big(low); lower = big(lower);
  return [
    {cls: {eaves: HIGH.eaves, top: HIGH.top, prof: HIGH}, plan: tall},
    {cls: {eaves: LOW.eaves, top: LOW.top, prof: LOW}, plan: low},
    {cls: {eaves: lowerH, top: lowerH, prof: null}, plan: lower},
  ].filter(c => c.plan.length);
}

export function kramerShell(src: Src): Surf[] {
  const own = new Set([src.bagId, ...src.extraBagIds].map(String));
  const others = src.complexRings.filter((_, i) => !own.has(String(src.complexBagIds[i])));
  const classes = heightClasses(src);
  const out: Surf[] = [], gables: Surf[] = [];
  for (const {cls, plan} of classes) {
    const rest = classes.filter(c => c.plan !== plan);
    const status = (x: number, z: number): {s: Status; below?: number} => {
      const nb = rest.find(c => inMp(c.plan, x, z));
      if (nb) return {s: 'junction', below: nb.cls.eaves};
      return {s: others.some(r => inRing(r, x, z)) ? 'seam' : 'out'};
    };
    for (const poly of plan) for (const ring of poly) {
      const r = ring.slice(0, -1) as number[][];
      for (let i = 0; i < r.length; i++) {
        const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L < 0.01) continue;
        const u: P2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
        let n: P2 = [u[1], -u[0]];
        const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        if (inMp(plan, mx + n[0] * 0.05, mz + n[1] * 0.05)) n = [-n[0], -n[1]];
        // sampled every 0.25 m just outside: a long edge can run partly along another class or another part
        const k = Math.max(1, Math.round(L / 0.25)), st = Array.from({length: k}, (_, j) => { const t = (j + 0.5) / k; return status(a[0] + u[0] * L * t + n[0] * 0.3, a[1] + u[1] * L * t + n[1] * 0.3); });
        const key = (x: {s: Status; below?: number}) => `${x.s}${x.below ?? ''}`;
        let j0 = 0;
        for (let j = 1; j <= k; j++) {
          if (j < k && key(st[j]) === key(st[j0])) continue;
          const p0 = [a[0] + u[0] * L * j0 / k, a[1] + u[1] * L * j0 / k], p1 = [a[0] + u[0] * L * j / k, a[1] + u[1] * L * j / k], x = st[j0];
          // against a lower class the wall stands from that class's eaves (its roof slopes up from the foot of this one)
          if (x.s === 'junction') { if (x.below! < cls.eaves - 0.05) out.push(quad(p0, p1, x.below!, cls.eaves, n)); }
          else if (cls.eaves > 0.3) out.push(quad(p0, p1, 0, cls.eaves, n));
          j0 = j;
        }
      }
    }
    const isSeam = (a: number[], b: number[]) => {
      const mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2, L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
      const n: P2 = [(b[2] - a[2]) / L, -(b[0] - a[0]) / L];
      return [1, -1].some(sg => others.some(r => inRing(r, mx + sg * n[0] * 0.3, mz + sg * n[1] * 0.3)));
    };
    const roof = mansardRoof(plan, {eaves: cls.eaves, top: cls.top, depth: cls.top > cls.eaves ? SLOPE : 0.01, isSeam});
    out.push(...roof);
    // where a seam edge meets an outer wall the roof stands at full height over that wall's end (the cross wing's end on
    // Solebaystraat): close every open roof edge above the eaves on the outline with a gable piece, unless it faces a seam
    const key = (p: number[]) => `${p[0].toFixed(2)},${p[1].toFixed(2)},${p[2].toFixed(2)}`, edges = new Map<string, number[][]>();
    for (const r of roof) { const g = r.rings[0]; for (let i = 0; i < g.length; i++) { const a = g[i], b = g[(i + 1) % g.length], k = [key(a), key(b)].sort().join('|'); if (edges.has(k)) edges.delete(k); else edges.set(k, [a, b]); } }
    for (const [a, b] of edges.values()) {
      if (Math.max(a[1], b[1]) < cls.eaves + 0.05 || isSeam(a, b)) continue;
      const L = Math.hypot(b[0] - a[0], b[2] - a[2]);
      if (L < 0.05) continue;
      let n: P2 = [(b[2] - a[2]) / L, -(b[0] - a[0]) / L];
      const mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2;
      if (inMp(plan, mx + n[0] * 0.05, mz + n[1] * 0.05)) n = [-n[0], -n[1]];
      if (inMp(plan, mx + n[0] * 0.05, mz + n[1] * 0.05) || status(mx + n[0] * 0.3, mz + n[1] * 0.3).s !== 'out') continue;
      const r = [[a[0], a[1], a[2]], [a[0], cls.eaves, a[2]], [b[0], cls.eaves, b[2]], [b[0], b[1], b[2]]].filter((q, i, all) => i === 0 || Math.hypot(q[0] - all[i - 1][0], q[1] - all[i - 1][1], q[2] - all[i - 1][2]) > 0.01);
      if (r.length < 3) continue;
      // same winding rule as shell-prisms' quad (Newell normal against n)
      let nx = 0, nz = 0;
      for (let i = 0; i < r.length; i++) { const p = r[i], c = r[(i + 1) % r.length]; nx += (p[1] - c[1]) * (p[2] + c[2]); nz += (p[0] - c[0]) * (p[1] + c[1]); }
      gables.push({type: 'WallSurface', rings: [nx * n[0] + nz * n[1] < 0 ? r.reverse() : r]} as Surf);
    }
  }
  return [...mergeCollinear(out), ...gables];
}

/** Consecutive coplanar wall quads of one height merged (the BAG outlines keep a vertex at every party line). */
function mergeCollinear(surfs: Surf[]): Surf[] {
  const walls = surfs.filter(s => s.type === 'WallSurface'), rest = surfs.filter(s => s.type !== 'WallSurface');
  type Q = {a: number[]; b: number[]; y0: number; y1: number; n: P2};
  const qs: Q[] = walls.map(s => {
    const r = s.rings[0], ys = r.map(p => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const foot = r.filter(p => p[1] === y0);
    const A = [foot[0][0], foot[0][2]], B = [foot[1][0], foot[1][2]];
    // the quad's outward normal from its winding (as `quad` wrote it)
    const w = s.rings[0];
    let nx = 0, nz = 0;
    for (let i = 0; i < w.length; i++) { const p = w[i], c = w[(i + 1) % w.length]; nx += (p[1] - c[1]) * (p[2] + c[2]); nz += (p[0] - c[0]) * (p[1] + c[1]); }
    const l = Math.hypot(nx, nz) || 1;
    return {a: A, b: B, y0, y1, n: [nx / l, nz / l] as P2};
  });
  const used = new Set<number>(), outQ: Q[] = [];
  for (let i = 0; i < qs.length; i++) {
    if (used.has(i)) continue;
    used.add(i);
    let q = {...qs[i]}, grown = true;
    while (grown) {
      grown = false;
      for (let j = 0; j < qs.length; j++) {
        if (used.has(j)) continue;
        const o = qs[j];
        if (Math.abs(o.y0 - q.y0) > 1e-3 || Math.abs(o.y1 - q.y1) > 1e-3 || o.n[0] * q.n[0] + o.n[1] * q.n[1] < 0.99995) continue;
        const off = (p: number[]) => Math.abs((p[0] - q.a[0]) * q.n[0] + (p[1] - q.a[1]) * q.n[1]);
        if (off(o.a) > 0.01 || off(o.b) > 0.01) continue;
        const eq = (p: number[], r: number[]) => Math.hypot(p[0] - r[0], p[1] - r[1]) < 1e-3;
        const ends = [q.a, q.b], oe = [o.a, o.b];
        const shared = ends.flatMap((e, ei) => oe.map((f, fi) => (eq(e, f) ? [ei, fi] : null))).find(x => x);
        if (!shared) continue;
        const keep = ends[1 - shared[0]], far = oe[1 - shared[1]];
        q = {...q, a: keep, b: far};
        used.add(j); grown = true;
      }
    }
    outQ.push(q);
  }
  return [...outQ.map(q => quad(q.a, q.b, q.y0, q.y1, q.n)), ...rest];
}

// ---------------------------------------------------------------------------------------------------------------------------
// The fronts. Elements by kind at `s` (metres from the front's `a`):
//  P portiek (four doors, stone surround, brick hood; singles at +-pOff over it), D door pair, p downpipe, T three-light window on
//  every storey, U on the upper storeys, w single on every storey, u on the upper storeys, g on the ground storey, S shop window,
//  B a balcony stack from `s` to `s1` (`wrap`: round the corner past `a` or `b`; `adj`: the corner's other side, trimmed to it).

type El = {k: string; s: number; s1?: number; wrap?: boolean; shop?: boolean};
type Line = {tag: string; a: P2; b: P2; els: El[]};

/**
 * A long street front: party-line `seams` (3DBAG / BAG), alternating downpipe and portiek; the seam next to each corner house
 * (`endA` / `endB`) is a door-pair seam. Read on lw w01-89 (_00419), lo w01-269 (_00425), sol w01-89 (_00338), kij w01-269
 * (_00386): a three-light window 2.45 m either side of each pipe; beside the door-pair seam the house next to the corner has the
 * door pair 0.5 m in, a three-light window on the upper storeys 2.0 m in and a ground single 3.3 m in; the corner house a single
 * on the upper storeys 0.8 m out from the seam and the balcony stack from 2.0 m out to the corner.
 */
function longFront(len: number, seams: number[], endA: boolean, endB: boolean, shopA = false, shopB = false): El[] {
  // seams[0] is a portiek or door-pair seam on every line
  const els: El[] = [], role = seams.map((_, i) => (i % 2 === 0 ? 'P' : 'p'));
  if (endA) role[0] = 'D';
  if (endB) role[role.length - 1] = 'D';
  seams.forEach((s, i) => { if (role[i] !== 'D') els.push({k: role[i], s}); });
  for (let i = 0; i + 1 < seams.length; i++) {
    const [s0, s1] = [seams[i], seams[i + 1]], [r0, r1] = [role[i], role[i + 1]];
    if (r0 === 'p') els.push({k: 'T', s: s0 + 2.45});
    if (r1 === 'p') els.push({k: 'T', s: s1 - 2.45});
    for (const [d, r, sg] of [[s0, r0, 1], [s1, r1, -1]] as [number, string, number][]) {
      if (r !== 'D') continue;
      els.push({k: 'D', s: d + sg * 0.5}, {k: 'U', s: d + sg * 2.0}, {k: 'g', s: d + sg * 3.3});
    }
  }
  const corner = (d: number, end: number, sg: number, shop: boolean) => {
    els.push({k: 'u', s: d + sg * 0.8});
    const b0 = d + sg * 2.0;
    els.push({k: 'B', s: Math.min(b0, end), s1: Math.max(b0, end), wrap: true});
    if (shop) els.push({k: 'S', s: (b0 + end) / 2, s1: Math.abs(end - b0) - 0.4});
    else for (const g of [1.6, 4.3]) if (g < Math.abs(end - b0) - 0.5) els.push({k: 'g', s: end - sg * g});
  };
  if (endA) corner(seams[0], 0, -1, shopA);
  if (endB) corner(seams[seams.length - 1], len, 1, shopB);
  return els;
}

/**
 * A head front on the Haarlemmerweg or the Gibraltarstraat (five houses, `seams` its four party lines), read on lo w06-359
 * (_00331), kij w03-359 (recording_2025-06-18_07-44-47_00962), lw w03-179 (_00807) and sol w05-179 (_00353): from its `a` end a
 * single over a door pair, pipe, portiek, pipe as on the long fronts, then at the last seam a single over a door pair and a single
 * on every storey, a pipe, and the corner's balcony stack to `b`.
 */
function headFront(len: number, seams: number[], shop = false): El[] {
  const [q0, q1, q2, q3] = seams, d0 = Math.max(0.75, q0 - 6.0);
  const els: El[] = [{k: 'u', s: d0}, {k: 'D', s: d0 + 0.1},
    {k: 'T', s: q0 - 2.45}, {k: 'p', s: q0}, {k: 'T', s: q0 + 2.45}, {k: 'P', s: q1}, {k: 'T', s: q2 - 2.45}, {k: 'p', s: q2}, {k: 'T', s: q2 + 2.45},
    {k: 'D', s: q3 - 1.3}, {k: 'u', s: q3 - 1.1}, {k: shop ? 'u' : 'w', s: q3 + 1.1}, {k: 'p', s: q3 + 2.6},
    {k: 'B', s: q3 + 2.75, s1: len}];
  if (shop) els.push({k: 'S', s: (q3 + 0.4 + len) / 2, s1: len - q3 - 0.8});
  return els;
}

/** The corner house's short side (6.3 m; the ends crops lw w05-358, kij w05-179, lo w10-179, sol w07-359): the balcony stack from
 * the corner (`a`), a pipe, a single on every storey; a ground single under the balconies, or the corner shop's window. */
function sideFront(len: number, shop = false): El[] {
  // the balcony stack round the corner, then a window either side of the downpipe (Solebaystraat 101 head, pano 2025)
  return [{k: 'B', s: 0, s1: 2.4}, {k: 'u', s: 2.95}, {k: 'p', s: 3.75}, {k: 'w', s: Math.min(len - 0.9, 4.55)}, shop ? {k: 'S', s: 1.5, s1: 2.6} : {k: 'g', s: 1.3}];
}

const L4 = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]);
type Part = 'kijk' | 'livw' | 'livo' | 'sol';
/** Ends from hand-block-walls.ts --union [--all-pieces]; seams from the BAG outlines (party lines along each line). */
function lines(part: Part): Line[] {
  const ln = (tag: string, a: P2, b: P2, f: (len: number) => El[]): Line => ({tag, a, b, els: f(L4(a, b))});
  const seq = (s0: number, n: number) => Array.from({length: n}, (_, k) => +(s0 + 6.1 * k).toFixed(2));
  switch (part) {
    case 'kijk': return [
      ln('w01-269', [-53.49, -64.62], [-50.98, 66.36], L => longFront(L, [8.57, ...seq(16.82, 17), 122.61], true, true)),
      ln('w03-359', [-16.98, -66.24], [-52.93, -65.51], L => headFront(L, [7.6, 14.95, 22.34, 29.72])),
      ln('w05-179', [-50.17, 67.04], [-43.9, 66.97], L => sideFront(L)),
    ];
    case 'livw': return [
      ln('w01-89', [-7.46, 65.35], [-9.97, -65.74], L => longFront(L, [8.22, ...seq(16.41, 17), 122.26], true, true)),
      ln('w03-179', [-43.9, 66.97], [-8.22, 66.23], L => headFront(L, [7.15, 14.52, 21.9, 29.27])),
      ln('w05-358', [-10.72, -66.42], [-16.98, -66.24], L => sideFront(L)),
    ];
    case 'livo': return [
      // w02-269 (north, _00425 too) and w01-269 run on one straight BAG line: one front from the Haarlemmerweg corner
      ln('w02-269+w01-269', [8.48, -65.83], [10.99, 65.15], L => longFront(L, [8.56, ...seq(16.82, 17), 122.61], true, true)),
      ln('w06-359', [44.99, -67.45], [9.17, -66.83], L => headFront(L, [7.59, 14.95, 22.34, 29.72])),
      ln('w10-179', [11.66, 65.82], [18.06, 65.76], L => sideFront(L)),
      // the cross wing's Solebaystraat end (Solebaystraat 77; lo w11-89, _00331): an upper three-light and a single, door pairs
      ln('w11-89', [53.28, -1.3], [53.12, -7.42], () => [{k: 'U', s: 2.4}, {k: 'u', s: 5.0}, {k: 'D', s: 0.75}, {k: 'g', s: 2.4}, {k: 'D', s: 5.2}]),
    ];
    case 'sol': return [
      ln('w01-89', [54.5, 64.25], [53.28, -1.3], L => longFront(L, [8.34, ...seq(16.54, 9)], true, false, true)),
      ln('w02-89', [53.12, -7.42], [51.99, -66.62], L => longFront(L, [-0.24, ...seq(5.86, 7), 50.68], false, true, false, true)),
      ln('w05-179', [18.06, 65.76], [53.68, 65.02], L => headFront(L, [7.2, 14.57, 21.95, 29.32], true)),
      ln('w07-359', [51.52, -67.52], [44.99, -67.45], L => sideFront(L, true)),
    ];
  }
}

const normalOf = (a: P2, b: P2): P2 => { const L = L4(a, b); return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; };

type Piece = {s0: number; s1: number; top: number};
function piecesOn(a: P2, n: P2, u: P2, surfaces: Surf[]): Piece[] {
  const pcs: Piece[] = [];
  for (const sf of surfaces) {
    if (sf.type !== 'WallSurface') continue;
    const r = sf.rings[0], os = r.map(p => (p[0] - a[0]) * n[0] + (p[2] - a[1]) * n[1]);
    if (os.some(o => Math.abs(o) > 0.6)) continue;
    const ss = r.map(p => (p[0] - a[0]) * u[0] + (p[2] - a[1]) * u[1]), s0 = Math.min(...ss), s1 = Math.max(...ss);
    if (s1 - s0 < 0.3 || Math.min(...r.map(p => p[1])) > 1) continue;
    pcs.push({s0, s1, top: Math.max(...r.map(p => p[1]))});
  }
  return pcs;
}
const topOf = (pcs: Piece[]) => (s: number) => Math.max(0, ...pcs.filter(p => s >= p.s0 - 0.05 && s <= p.s1 + 0.05).map(p => p.top));
const profAt = (top: number): Prof | null => (top > 11 ? HIGH : top > 8 ? LOW : null);

/** The openings of a line's elements, each on the storeys of the wall it stands on. */
function openings(els: El[], len: number, top: (s: number) => number): Win[] {
  const wins: Win[] = [];
  const T = (pr: Prof, s: number, y0: number): Win => ({s, w: pr.tw, y: [y0, y0 + pr.th], o: WIN({colsAt: [0.42, pr.tw - 0.42], bars: [pr.th - 0.36]})});
  const S1 = (pr: Prof, s: number, y0: number, h: number): Win => ({s, w: pr.sw, y: [y0, y0 + h], o: WIN({bars: [h - 0.36]})});
  for (const e of els) {
    if (e.s < -1.5 || e.s > len + 1.5) continue;
    const pr = profAt(top(Math.min(len - 0.1, Math.max(0.1, e.s))));
    if (!pr) continue;
    const ups = pr.sills.slice(1);
    switch (e.k) {
      case 'P':
        wins.push({s: e.s, w: 3.0, y: [0.2, 2.35], o: {depth: 0.3, edge: 0.07, frame: C.sash, cols: 4, bars: [1.95], back: C.door}});
        for (const d of [-pr.pOff, pr.pOff]) for (const y of ups) wins.push(S1(pr, e.s + d, y + pr.sUp, pr.sh));
        break;
      case 'D': wins.push({s: e.s, w: 1.55, y: [0.2, 2.35], o: {depth: 0.3, edge: 0.07, frame: C.sash, cols: 2, bars: [1.95], back: C.door}}); break;
      case 'T': for (const y of pr.sills) wins.push(T(pr, e.s, y)); break;
      case 'U': for (const y of ups) wins.push(T(pr, e.s, y)); break;
      case 'w': wins.push(S1(pr, e.s, pr.sills[0], 1.4)); for (const y of ups) wins.push(S1(pr, e.s, y + pr.sUp, pr.sh)); break;
      case 'u': for (const y of ups) wins.push(S1(pr, e.s, y + pr.sUp, pr.sh)); break;
      case 'g': wins.push(S1(pr, e.s, pr.sills[0], 1.4)); break;
      case 'S': wins.push({s: e.s, w: e.s1!, y: [0.5, 2.95], o: WIN({cols: Math.max(2, Math.round(e.s1! / 1.2)), bars: [2.35], sill: false})}); break;
      case 'B': {
        // behind each balcony: a glazed door by the inner end and a window (two on the long stacks)
        const lo = Math.max(e.s, 0), hi = Math.min(e.s1!, len), inner = e.wrap ? (e.s1! >= len - 0.01 ? lo : hi) : lo, sg = inner === lo ? 1 : -1;
        if (hi - lo < 1.6) break;
        for (const f of pr.floors) {
          wins.push({s: inner + sg * 0.75, w: 0.9, y: [f + 0.05, f + 2.15], o: WIN({bars: [1.75], sill: false})});
          if (hi - lo > 3.4) wins.push({s: inner + sg * 2.4, w: pr.sw, y: [f + 0.85, f + 0.85 + pr.sh], o: WIN({bars: [pr.sh - 0.36]})});
          if (hi - lo > 5.2) wins.push({s: inner + sg * 4.1, w: pr.sw, y: [f + 0.85, f + 0.85 + pr.sh], o: WIN({bars: [pr.sh - 0.36]})});
        }
        break;
      }
      case 'p': break;
      default: throw new Error(`kramer: unknown element ${e.k}`);
    }
  }
  return wins;
}

/** A balcony stack on F from s0 to s1 (`ext` metres past an end: round the corner), floors per storey; a concrete slab with a
 * white open railing on its front (gap round 37: the corner crops, lo w10-179 and w06-359, show bar railings with a white top
 * rail, not solid parapets) and pale solid panels on its free ends. `roundA` / `roundB`: the end wraps the corner (s0 = -BAL_D or
 * s1 = len + BAL_D); its railing turns the corner in a quarter round of the balcony depth about the wall's corner, as the
 * photos' rounded fronts (the slab under it stays square, see below). */
function balconies(b: BuildingTools, F: FR, s0: number, s1: number, floors: number[], capA: boolean, capB: boolean, roundA = false, roundB = false) {
  const D = BAL_D, N = 6, cA = s0 + D, cB = s1 - D;
  // the front line in (t, o): straight between the corners, quarter rounds at the wrapped ends
  const arc = (c: number, sg: number, r: number): [number, number][] => Array.from({length: N + 1}, (_, k) => {
    const a = (Math.PI / 2) * k / N;
    return [c + sg * r * Math.sin(a), r * Math.cos(a)];
  });
  const front = (r: number): [number, number][] => [
    ...(roundA ? arc(cA, -1, r).reverse() : [[s0, r] as [number, number]]),
    ...(roundB ? arc(cB, 1, r) : [[s1, r] as [number, number]]),
  ];
  const W = (t: number, o: number): [number, number] => [F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * o, F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * o];
  const rail = front(D - 0.05);
  for (const y of floors) {
    // the slab stays square round the wrapped corner: a rounded slab there left a window of the side front past its wall's
    // silhouette (openings gate, kramer-livornostraat-west Gibraltarstraat corner), which the square slab's corner covers
    slab(b, F.f, (s0 + s1) / 2, y - 0.22, s1 - s0, 0.22, D, C.slab, 0);
    // the railing: a white top rail and bars 0.2 m apart along each piece of the front line, a bottom rail on the slab
    for (let k = 0; k + 1 < rail.length; k++) {
      const [p, q] = [rail[k], rail[k + 1]], P = W(p[0], p[1]), Q = W(q[0], q[1]), L = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
      if (L < 0.02) continue;
      const tg: [number, number] = [(Q[0] - P[0]) / L, (Q[1] - P[1]) / L], f: Frame = {origin: P, tangent: tg, n: [-tg[1], tg[0]]};
      // traversed with the wall's tangent, [-tg.z, tg.x] is the wall's outward n on the straight and points out of the rounds
      slab(b, f, L / 2, y + 0.88, L + 0.03, 0.07, 0.08, C.cornice, -0.04);
      ledgeStrip(b, f, L / 2, y, L, 0.08, 0.05, C.cornice, -0.025);
      const nb = Math.max(1, Math.round(L / 0.2));
      for (let j = 0; j < nb; j++) ledgeStrip(b, f, (j + 0.5) * L / nb, y + 0.08, 0.025, 0.8, 0.025, C.cornice, -0.0125);
    }
    if (capA && !roundA) slab(b, F.f, s0 + 0.035, y, 0.07, 0.95, D - 0.09, C.cornice, 0.02);
    if (capB && !roundB) slab(b, F.f, s1 - 0.035, y, 0.07, 0.95, D - 0.09, C.cornice, 0.02);
  }
}

type Ext = {line: Line; end: 'a' | 'b'; pts: P2[]};
function makeFront(line: Line, surfaces: Surf[], exts: Ext[]): Front {
  const {a, b} = line, n = normalOf(a, b), len = L4(a, b), u: P2 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const pcs = piecesOn(a, n, u, surfaces), top = topOf(pcs);
  const wins = openings(line.els, len, top);
  return {tag: line.tag, a, b, n, ownEdge: true, segs: [{s: [0, len], bands: [[99, C.brick]], wins}], extra: (bb, F) => {
    const at = (s: number) => top(Math.min(len - 0.1, Math.max(0.1, s)));
    // gutter and brick course along each wall run, plinth with gaps at the doors
    const runs = pcs.filter(p => p.top > 8).sort((x, y) => x.s0 - y.s0);
    for (const p of runs) {
      const s0 = Math.max(0, p.s0), s1 = Math.min(len, p.s1), w = s1 - s0, m = (s0 + s1) / 2;
      if (w < 0.3) continue;
      slab(bb, F.f, m, p.top - 0.2, w, 0.26, 0.34, C.cornice, -0.04);
      slab(bb, F.f, m, p.top - 0.62, w, 0.2, 0.07, C.course, 0);
    }
    const gaps = line.els.filter(e => e.k === 'P' || e.k === 'D' || e.k === 'S').map(e => (e.k === 'P' ? [e.s - 1.9, e.s + 1.9] : e.k === 'D' ? [e.s - 1.05, e.s + 1.05] : [e.s - e.s1! / 2 - 0.1, e.s + e.s1! / 2 + 0.1]))
      .sort((x, y) => x[0] - y[0]);
    // 9 cm proud (a thinner plinth z-fights the brick at range), only on this line's own wall runs, 2 cm short of their ends
    for (const p of runs) {
      let c = Math.max(0, p.s0) + 0.02;
      const e1 = Math.min(len, p.s1) - 0.02;
      for (const [g0, g1] of [...gaps.filter(g => g[1] > c && g[0] < e1), [e1, e1 + 9]]) {
        const r = Math.min(g0, e1);
        if (r - c > 0.3) slab(bb, F.f, (c + r) / 2, 0, r - c, 0.55, 0.09, C.stone, 0);
        c = Math.max(c, g1);
      }
    }
    for (const e of line.els) {
      if (e.s < -0.5 || e.s > len + 0.5) continue;
      const pr = profAt(at(e.s));
      if (!pr) continue;
      const tp = at(e.s);
      if (e.k === 'P' || e.k === 'D') {
        const w = e.k === 'P' ? 3.0 : 1.55;
        for (const sg of [-1, 1]) slab(bb, F.f, e.s + sg * (w / 2 + 0.17), 0, 0.3, 2.45, 0.09, C.stone, 0);
        slab(bb, F.f, e.s, 2.45, w + 0.7, 0.3, 0.3, C.hood, 0);
      }
      if (e.k === 'p') slab(bb, F.f, e.s, 0.12, 0.1, tp - 0.75, 0.1, C.pipe, 0.03);
      // a dormer only where the roof runs up from the eaves behind it (not on a hip or valley by a jog in the outline)
      const roofAt = (o: number) => { const x = F.f.origin[0] + F.f.tangent[0] * e.s + F.f.n[0] * o, z = F.f.origin[1] + F.f.tangent[1] * e.s + F.f.n[1] * o; return roofHeightAt(surfaces as never, x, z) ?? -1; };
      if (e.k === 'T' && e.s > 0.6 && e.s < len - 0.6 && roofAt(-0.45) < tp + 0.3 && roofAt(-3.05) > tp + 1.02 && roofAt(-1.5) < tp + 1.0) {
        stripDormer(bb, F, {t0: e.s - 0.5, t1: e.s + 0.5, y0: tp + 0.06, y1: tp + 1.0, out: -0.45, depth: 2.6, wall: C.cornice, cap: C.cornice,
          lights: [{s: e.s, w: 0.62, y: [tp + 0.3, tp + 0.88], o: {depth: 0.12, edge: 0.05, frame: C.sash}}]});
      }
      if (e.k === 'B') {
        let s0 = e.s, s1 = e.s1!;
        // the wrap: on past the corner end by the balcony depth; the other side of the corner stops where the wrap ends
        const ea = s0 <= 0.01, eb = s1 >= len - 0.01;
        if (e.wrap) { if (ea) s0 = -BAL_D; if (eb) s1 = len + BAL_D; }
        else for (const x of exts) {
          if (x.line === line) continue;
          const ps = x.pts.map(p => ({s: (p[0] - F.f.origin[0]) * F.f.tangent[0] + (p[1] - F.f.origin[1]) * F.f.tangent[1], o: (p[0] - F.f.origin[0]) * F.f.n[0] + (p[1] - F.f.origin[1]) * F.f.n[1]}));
          if (!ps.some(p => p.o > -0.2 && p.o < BAL_D + 0.2 && p.s > -3 && p.s < len + 3)) continue;
          if (ea && ps.every(p => p.s < 3)) s0 = Math.max(s0, ...ps.map(p => p.s)) + 0.02;
          if (eb && ps.every(p => p.s > len - 3)) s1 = Math.min(s1, ...ps.map(p => p.s)) - 0.02;
        }
        balconies(bb, F, s0, s1, pr.floors, !(ea && !e.wrap), !(eb && !e.wrap), !!e.wrap && ea, !!e.wrap && eb);
      }
    }
  }};
}

/** The wrap rectangles of the long fronts' corner balconies, in plan, so the other side of each corner can stop at them. */
function wrapExts(ls: Line[]): Ext[] {
  const out: Ext[] = [];
  for (const line of ls) for (const e of line.els) {
    if (e.k !== 'B' || !e.wrap) continue;
    const {a, b} = line, len = L4(a, b), u: P2 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], n = normalOf(a, b);
    const end = e.s <= 0.01 ? 'a' : 'b', s0 = end === 'a' ? -BAL_D : len, s1 = end === 'a' ? 0 : len + BAL_D;
    const P = (s: number, o: number): P2 => [a[0] + u[0] * s + n[0] * o, a[1] + u[1] * s + n[1] * o];
    out.push({line, end, pts: [P(s0, 0), P(s1, 0), P(s1, BAL_D), P(s0, BAL_D)]});
  }
  return out;
}

function build(b: BuildingTools, src: Src, part: Part) {
  const surfaces = kramerShell(src);
  const ls = lines(part), exts = wrapExts(ls);
  // the outward normal of a hand-block-walls line points to the viewer's side; check it against the outline
  const fronts = ls.map(l => makeFront(l, surfaces, exts));
  const court = (w: {yt: number}): Zone => {
    const pr = w.yt > 11 ? HIGH : LOW;
    return {bands: [[99, C.brick]], rows: pr.sills.map(y => ({y: [y + pr.sUp, y + pr.sUp + pr.sh] as [number, number], pitch: 3.0, w: pr.sw, o: WIN({bars: [pr.sh - 0.36]})})),
      extra: (bb, F, g) => slab(bb, F.f, F.len / 2, g.yt - 0.2, F.len, 0.26, 0.34, C.cornice, -0.04)};
  };
  buildHandBlock(b, {
    src: {surfaces: surfaces as never, nativeRing: src.nativeRing}, fronts, wall: C.brick, roof: C.tile, ledge: C.cornice, setbackAbove: 99,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.sash},
    zoned: w => (w.yb > 1 || w.len < 2.2 || w.yt < 8 ? null : court(w)),
    plain: w => w.yb > 1 || w.len < 2.2 || w.yt < 8 || isSeamWall(src, w),
  });
  // the dormer fronts are faces added by the fronts' extras, after the kit's own flush
  flushFaces(b);
}

/** A wall standing against another part of the complex (drawn plain; the neighbour model draws that party line's front). */
function isSeamWall(src: Src, w: {n: P2; cx: number; cz: number}): boolean {
  const own = new Set([src.bagId, ...src.extraBagIds].map(String));
  return src.complexRings.some((r, i) => !own.has(String(src.complexBagIds[i])) && inRing(r, w.cx + w.n[0] * 0.3, w.cz + w.n[1] * 0.3));
}

export const KRAMER_GIBRALTAR_IDS = ['kramer-kijkduinstraat', 'kramer-livornostraat-west', 'kramer-livornostraat-oost', 'kramer-solebaystraat'] as const;
const SOURCES: Record<(typeof KRAMER_GIBRALTAR_IDS)[number], [unknown, Part]> = {
  'kramer-kijkduinstraat': [kijkSource, 'kijk'], 'kramer-livornostraat-west': [livWestSource, 'livw'],
  'kramer-livornostraat-oost': [livOostSource, 'livo'], 'kramer-solebaystraat': [solSource, 'sol'],
};
export const buildKramerGibraltar = (id: string) => (_w: number, _d: number, b: BuildingTools) => {
  const [s, p] = SOURCES[id as (typeof KRAMER_GIBRALTAR_IDS)[number]];
  build(b, s as Src, p);
};
