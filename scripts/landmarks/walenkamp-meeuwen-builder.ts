import type {BuildingTools} from './cultural-builders';
import {poly, roofHeightAt, slab, type Frame} from './nearbar-kit';
import {flushFaces, resetFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, stripDormer, type Front, type P2, type Win} from './hand-block-kit';
import {outerRuns, type Run, type Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {pandSpans} from './gratama-haga-builder';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {cantedBayOn} from './canted-bay-kit';
import meeuwenSource from './walenkamp-meeuwenlaan-footprints.json';
import mezenSource from './walenkamp-mezenstraat-footprints.json';
import ganzenSource from './walenkamp-ganzenweg-footprints.json';

/**
 * H.J.M. Walenkamp's 1921 housing round the court between the Meeuwenlaan, the Kievitstraat, the Mezenstraat and the
 * Ganzenweg (Vogelbuurt, Amsterdam-Noord; ordekaart object 14002, orde 1, 77 BAG panden in artifacts/blocks/candidates.json:
 * 44 houses of two flats each and 33 garden sheds in the court, which stay with the building tiles). The 44 houses are split
 * in three on the whole frame (block-complex-prepare --complex --surface-pand --party=shell --foot-to-ground):
 *  - walenkamp-meeuwenlaan: Meeuwenlaan 187-225 with the Ganzenweg 2 corner, and Kievitstraat 1 (21 panden);
 *  - walenkamp-mezenstraat: Mezenstraat 2-76 and Kievitstraat 3 (19);
 *  - walenkamp-ganzenweg: Ganzenweg 4-18 (4).
 *
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/walenkamp-{meeuwenlaan,mezenstraat,
 * ganzenweg}-brief.md (50 px per metre, 44.7 on the long Mezenstraat crop; the crop's bottom row at the street, its eaves at
 * the 3DBAG wall tops, 7.55 m), positions in `LAYOUTS` in metres from each crop's left end:
 *  - two storeys of red-brown brick under a white boxed eaves on close white brackets at 7.55 m, dark grey pantile saddle
 *    roofs to 11.7 m, hipped at the street corners; orange-red brick courses at 3.35, 4.2, 6.45 and 6.95 m;
 *  - one module, mirrored: groups of four dark green doors with top lights under one cream lintel (two flats per house, the
 *    upstairs flat's door beside the downstairs one), a narrow window over each door pair, and two wide three-light windows
 *    between the groups, ground and first floor, small-paned top lights; a white dormer of two lights over each door group,
 *    a wide dormer of four over the window pairs;
 *  - in place of the window pairs, at intervals, a pair of steep wall gables rising through the eaves: white bargeboards
 *    with a kicked foot, a white-boarded top with a short post at the apex, a two-light window in the brick under the
 *    boarding, and a cream canted wooden oriel on two curved brackets on the first floor under each gable (3DBAG draws the
 *    gables; oriels, windows, bargeboards and boarding by hand);
 *  - on the Kievitstraat a door pair under a single window, and gables without oriels.
 * Fronts no crop was read for (court sides, short returns) take the module per pand; the court walls a plain grid.
 * Not modelled: the small panes of the top lights (a transom bar only), downpipes, the iron lamp brackets, house numbers,
 * the chimneys (3DBAG has none), the rounded Kievitstraat/Mezenstraat corner (3DBAG's facets kept), the garden sheds.
 */
const C = {brick: 'brick', white: 'stone', sash: 'frame', door: 'green', tile: 'red', flat: 'slate', glass: 'glass',
  course: 'pink', lintel: 'concrete'} as const satisfies Record<string, Col>;

type Src = Shell & {complexRings: number[][][]; complexBagIds: string[]; bagId: string; extraBagIds: string[]};

/** Storey rows: ground windows, first-floor windows, door openings, the gable windows (w01-350, w01-243). */
const GROUND: [number, number] = [1.0, 2.95], FIRST: [number, number] = [4.3, 6.0], DOOR: [number, number] = [0.25, 2.95];
const GABLE_WIN: [number, number] = [7.75, 8.75];
/** The orange-red courses (w01-350 at 44.7 px/m). */
const COURSES = [3.35, 4.2, 6.45, 6.95];
/** the eaves; a wall piece rising 1.5 m over it is a gable */
const EAVES = 7.55, GABLE_TOP = EAVES + 1.5;
const SASH = (h: number, o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.2, edge: 0.07, bar: 0.05, frame: C.sash, bars: [h - 0.55], ...o});

/** An explicit front read off a rectified crop (hand-block-walls.ts --union gives a / b): elements `kind:s`, s in metres from
 * a. W3: wide three-light windows, ground and first floor; W2: a three-light ground window under a two-light first-floor
 * window; G: W3 under a gable; GO: an oriel on the first floor over a three-light ground window, under a gable; D4: four
 * doors under one lintel and a window over each pair; D2: a door pair under one window. d1 / d2 / d4: dormers of 1, 2, 4
 * lights. */
type Layout = {a: P2; b: P2; els: string};

const LAYOUTS: Record<'meeuwen' | 'mezen' | 'ganzen', Layout[]> = {
  meeuwen: [
    /** w02-163 (recording_2025-09-04_06-44-53_00226; the 2024 alt for the gables), west to east; the tree hides 22-33 m. */
    {a: [-46.43, 32.98], b: [-14.44, 22.95], els: 'W2:1.2 D4:4.4 GO:8.25 GO:12.0 D4:16.3 GO:19.8 GO:23.5 D4:27.6 W3:31.6 d2:4.4 d2:16.2 d2:27.6 d2:31.6'},
    /** w04-166 (_00221 and its 2024 alt): window pairs either side of a door group; 12-20 m behind leaves (the module). */
    {a: [-14.71, 22.39], b: [4.59, 17.73], els: 'W3:1.5 D4:5.3 W3:9.2 W3:13.0 D4:17.0 d1:1.6 d2:5.3 d2:10.4 d2:16.8'},
    /** w07-167 (_00216, 2024 alt): door group, a window pair under a wide dormer, door group. */
    {a: [11.07, 16.11], b: [26.82, 12.43], els: 'D4:1.8 W3:5.5 W3:9.6 D4:13.3 d2:1.7 d4:7.4 d2:12.9'},
    /** w06-167 (_00212, 2024 alt). */
    {a: [32.68, 11.02], b: [49.12, 7.12], els: 'D4:2.4 W3:6.2 W3:9.95 D4:13.7 d2:2.4 d4:8.1 d2:13.7'},
    /** w05-77 (TMX7316060226-000500_pano_0000_000326, 2020): the Kievitstraat, Meeuwenlaan corner to Kievitstraat 1. */
    {a: [62.35, 2.97], b: [58.44, -13.52], els: 'W2:1.7 G:4.9 W3:8.1 D2:11.45 GO:14.6 d2:7.95 d1:11.0'},
    /** w08-243 (recording_2025-09-04_07-46-10_01483): the Ganzenweg end, Ganzenweg 2 and Meeuwenlaan 187. */
    {a: [-52.9, 22.15], b: [-47.59, 32.42], els: 'W2:3.3 G:6.6 W2:10.05 d2:3.1'},
  ],
  mezen: [
    /** w01-350 (recording_2025-09-04_07-46-10_01724, 44.7 px/m), Kievitstraat corner to the Ganzenweg; 0-5 m and 68-74 m
     * behind trees (the module). */
    {a: [53.51, -30.69], b: [-19.21, -18.36], els: 'W3:2.6 GO:6.7 D4:11.3 W3:15.0 W3:19.0 D4:22.8 GO:26.5 GO:30.0 D4:33.9 W3:37.65 W3:42.0 D4:45.3 GO:49.1 GO:52.7 D4:56.2 W3:60.0 W3:63.6 D4:67.2 W3:71.2 d2:12.1 d4:17.9 d2:23.0 d2:34.1 d4:40.6 d2:44.9 d2:56.2 d4:61.3 d2:67.2'},
    /** w03-77 (TMX7316010203-000886_pano_0000_001397, 2018): the Kievitstraat, Kievitstraat 3 to the Mezenstraat corner. */
    {a: [58.44, -13.52], b: [54.53, -30.01], els: 'GO:1.8 D2:4.7 W3:8.25 G:11.75 W2:15.0 d1:4.75 d2:8.15'},
  ],
  ganzen: [
    /** w01-243 (recording_2025-09-04_07-46-10_01481): the Ganzenweg, south to north. */
    {a: [-60.83, 6.85], b: [-52.9, 22.15], els: 'G:1.8 D4:5.75 GO:9.5 GO:13.4 D2:16.2 d2:5.85 d1:16.4'},
  ],
};

function inRing(ring: number[][], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}
/** A street wall: nothing of the complex in front of it within 40 m (the court walls see the other rows across the gardens). */
function facesStreet(rings: number[][][], m: P2, n: P2): boolean {
  for (let d = 1; d <= 40; d += 0.5) if (rings.some(r => inRing(r, m[0] + n[0] * d, m[1] + n[1] * d))) return false;
  return true;
}

/** A front line: collinear-ish runs (normals within 3 deg, planes within 1.2 m, gaps under 3 m). */
type Line = {a: P2; b: P2; n: P2; u: P2; len: number; runs: Run[]};
function streetLines(runs: Run[]): Line[] {
  const out: Line[] = [], used = new Set<Run>();
  for (const seed of runs.slice().sort((p, q) => q.len - p.len)) {
    if (used.has(seed)) continue;
    const n = seed.n, u: P2 = [n[1], -n[0]], off = (r: Run) => ((r.a[0] + r.b[0]) / 2) * n[0] + ((r.a[1] + r.b[1]) / 2) * n[1];
    const o0 = off(seed);
    const mine = runs.filter(r => !used.has(r) && r.n[0] * n[0] + r.n[1] * n[1] > 0.9986 && Math.abs(off(r) - o0) < 1.2);
    const along = (p: P2) => p[0] * u[0] + p[1] * u[1];
    const span = (r: Run) => [Math.min(along(r.a), along(r.b)), Math.max(along(r.a), along(r.b))];
    let [lo, hi] = span(seed);
    const group = [seed];
    for (let grew = true; grew;) {
      grew = false;
      for (const r of mine) {
        if (group.includes(r)) continue;
        const [p, q] = span(r);
        if (p < hi + 3 && q > lo - 3) { group.push(r); lo = Math.min(lo, p); hi = Math.max(hi, q); grew = true; }
      }
    }
    group.forEach(r => used.add(r));
    // the plane of most of the front's length (the seed's), not the most proud: 3DBAG stands the gable bays forward
    const main = group.filter(r => Math.abs(off(r) - o0) < 0.25), o = main.reduce((t, r) => t + off(r) * r.len, 0) / main.reduce((t, r) => t + r.len, 0);
    const at = (s: number): P2 => [u[0] * s + n[0] * o, u[1] * s + n[1] * o];
    out.push({a: at(lo), b: at(hi), n, u, len: hi - lo, runs: group});
  }
  return out.filter(L => L.len >= 2.0);
}

/**
 * The bends of the Meeuwenlaan: 3DBAG draws the gable pairs where the street curves as chains of 0.3-0.9 m facets, which no
 * straight line takes. Chains of touching street runs left over (ends within 0.6 m: 3DBAG drops facets under 0.3 m), 2.5 m or longer end to end, become one
 * line on their chord, facing the runs' side: the facets within 14 deg of it carry its openings, the rest stay brick.
 */
function bendLines(runs: Run[], used: Set<Run>): Line[] {
  const left = runs.filter(r => !used.has(r)), out: Line[] = [], seen = new Set<Run>();
  const near = (p: P2, q: P2) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.6;
  for (const r0 of left) {
    if (seen.has(r0)) continue;
    const chain = [r0]; seen.add(r0);
    for (let grew = true; grew;) {
      grew = false;
      for (const r of left) if (!seen.has(r) && (near(r.a, chain[chain.length - 1].b) || near(r.b, chain[0].a))) {
        if (near(r.a, chain[chain.length - 1].b)) chain.push(r); else chain.unshift(r);
        seen.add(r); grew = true;
      }
    }
    const a = chain[0].a, b = chain[chain.length - 1].b, len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 2.5) continue;
    const nx = chain.reduce((t, r) => t + r.n[0] * r.len, 0), nz = chain.reduce((t, r) => t + r.n[1] * r.len, 0);
    let n: P2 = [(b[1] - a[1]) / len, -(b[0] - a[0]) / len];
    if (n[0] * nx + n[1] * nz < 0) n = [-n[0], -n[1]];
    const u: P2 = [n[1], -n[0]], off = Math.max(...chain.flatMap(r => [r.a, r.b]).map(p => p[0] * n[0] + p[1] * n[1]));
    const ss = chain.flatMap(r => [r.a, r.b]).map(p => p[0] * u[0] + p[1] * u[1]), lo = Math.min(...ss), hi = Math.max(...ss);
    const at = (t: number): P2 => [u[0] * t + n[0] * off, u[1] * t + n[1] * off];
    out.push({a: at(lo), b: at(hi), n, u, len: hi - lo, runs: chain});
  }
  return out;
}

/**
 * The facets of a bend (every run of a bend line) and the short facets a straight line took in (under 1.2 m) are moved onto
 * the line's plane, with every vertex of the shell standing on their feet (the roof's eaves corners), so the rebuilt walls are
 * one plane that carries windows and oriels (the bends move by up to 1 m: 3DBAG facets the gable pairs there into canted bays
 * the panoramas do not show).
 */
function flattenFacets(surfaces: {type: string; rings: number[][][]}[], lines: Line[], nStraight: number) {
  const move = new Map<string, P2>(), key = (x: number, z: number) => `${Math.round(x * 20)},${Math.round(z * 20)}`;
  lines.forEach((L, i) => {
    const off = L.a[0] * L.n[0] + L.a[1] * L.n[1];
    for (const r of L.runs) {
      const dm = ((r.a[0] + r.b[0]) / 2) * L.n[0] + ((r.a[1] + r.b[1]) / 2) * L.n[1] - off;
      // on a straight line: short facets, the fronts of the bays 3DBAG stands 0.25-1.2 m proud of it, and (lane
      // gap-vogelbuurt-20261207) the runs it stands within 0.15 m of: 3DBAG alternates the pands 4-12 cm either side of the
      // line, and an opening or oriel across such a step was dropped (Mezenstraat 24, 54.6, 81 m; Meeuwenlaan 8.2 m)
      if (i < nStraight && r.len >= 1.2 && !(Math.abs(dm) > 0.25 && r.len < 5) && Math.abs(dm) > 0.15) continue;
      for (const p of [r.a, r.b, ...(r.pieces ?? []).flatMap(q => [q[0], q[1]])]) {
        const d = p[0] * L.n[0] + p[1] * L.n[1] - off;
        if (Math.abs(d) > 1.2) continue;
        move.set(key(p[0], p[1]), [p[0] - L.n[0] * d, p[1] - L.n[1] * d]);
      }
    }
  });
  // the runs follow their walls, so what is placed by a run's offset (oriels) stands on the flattened wall
  for (const L of lines) for (const r of L.runs) { r.a = move.get(key(r.a[0], r.a[1])) ?? r.a; r.b = move.get(key(r.b[0], r.b[1])) ?? r.b; }
  let moved = 0;
  const lineOf = new Map<string, Line>();
  lines.forEach(L => { const off = L.a[0] * L.n[0] + L.a[1] * L.n[1]; for (const r of L.runs) for (const p of [r.a, r.b]) if (Math.abs(p[0] * L.n[0] + p[1] * L.n[1] - off) <= 1.2) lineOf.set(key(p[0], p[1]), L); });
  for (const sf of surfaces) {
    let L: Line | undefined;
    for (const ring of sf.rings) for (const v of ring) {
      const k = key(v[0], v[2]), m = move.get(k);
      if (m) { L ??= lineOf.get(k); v[0] = m[0]; v[2] = m[1]; moved++; }
    }
    // a wall whose foot moved: its other vertices off the plane (the bay's apex, a welded midpoint) follow it
    if (sf.type !== 'WallSurface' || !L) continue;
    const off = L.a[0] * L.n[0] + L.a[1] * L.n[1];
    for (const ring of sf.rings) for (const v of ring) {
      const d = v[0] * L.n[0] + v[2] * L.n[1] - off;
      if (Math.abs(d) > 1e-4 && Math.abs(d) <= 1.2) { v[0] -= L.n[0] * d; v[2] -= L.n[1] * d; moved++; }
    }
  }
  if (process.env.WALENKAMP_DEBUG) console.log('flatten', move.size, 'keys', moved, 'vertices', [...move.keys()].slice(0, 12).join(' '));
}

/** The street gables 3DBAG draws on a line: wall pieces within 1.3 m of its plane rising over GABLE_TOP to one apex. */
type Gable = {s0: number; s1: number; apex: number; y: number; off: number; faceted?: boolean};
function gablesOn(L: Line, surfaces: {type: string; rings: number[][][]}[]): Gable[] {
  const out: Gable[] = [];
  for (const sf of surfaces) {
    if (sf.type !== 'WallSurface') continue;
    const r = sf.rings[0], off = r.map(p => (p[0] - L.a[0]) * L.n[0] + (p[2] - L.a[1]) * L.n[1]);
    if (off.some(o => Math.abs(o) > 1.3)) continue;
    const ys = r.map(p => p[1]), top = Math.max(...ys);
    if (top <= GABLE_TOP || Math.min(...ys) > 1) continue;
    const ss = r.map(p => (p[0] - L.a[0]) * L.u[0] + (p[2] - L.a[1]) * L.u[1]), s0 = Math.min(...ss), s1 = Math.max(...ss);
    if (s1 < 0 || s0 > L.len || s1 - s0 < 0.3) continue;
    const hi = r.map((p, k) => (p[1] > top - 0.05 ? ss[k] : null)).filter((v): v is number => v !== null);
    if (Math.max(...hi) - Math.min(...hi) > 0.6) continue;
    const apex = hi.reduce((a, v) => a + v, 0) / hi.length, o = off.reduce((a, v) => a + v, 0) / off.length;
    // halves of one gable overlap or meet at the apex; two gables of a pair meet at the valley (apexes 3 m apart)
    const g = out.find(q => s0 < q.s1 + 0.1 && s1 > q.s0 - 0.1 && Math.abs(q.apex - (hi.reduce((a, v) => a + v, 0) / hi.length)) < 1.0);
    if (g) { g.s0 = Math.min(g.s0, s0); g.s1 = Math.max(g.s1, s1); if (top > g.y) { g.y = top; g.apex = apex; g.off = o; } }
    else out.push({s0, s1, apex, y: top, off: o});
  }
  // a gable 3DBAG faceted round a bend keeps only its top facets over GABLE_TOP: drawn at the street's usual 3.7 m width
  for (const g of out) if (g.s1 - g.s0 < 3.0) { g.s0 = g.apex - 1.85; g.s1 = g.apex + 1.85; g.faceted = true; }
  return out.filter(g => g.s1 - g.s0 > 1.2 && g.y - EAVES > 2.0).sort((a, b) => a.s0 - b.s0);
}

type El = {k: string; s: number};
type Made = {F: Front; line: Line; dormers: {s: number; n: number}[]; gables: Gable[]; oriels: number[]; gwins: number[]; lintels: [number, number][]};

const w3 = (s: number, y: [number, number]): Win => ({s, w: 2.1, y, o: SASH(y[1] - y[0], {cols: 3})});
const single = (s: number): Win => ({s, w: 0.78, y: FIRST, o: SASH(FIRST[1] - FIRST[0])});
const door = (s: number): Win => ({s, w: 0.72, y: DOOR, o: {depth: 0.22, edge: 0.07, bar: 0.06, frame: C.sash, bars: [DOOR[1] - DOOR[0] - 0.5], back: C.door}});

/** Openings, oriel centres, dormers and lintels of a list of elements on the line (positions already on the line's s). */
function draw(els: El[], wins: Win[], made: Pick<Made, 'dormers' | 'oriels' | 'gwins' | 'lintels'>) {
  for (const {k, s} of els) {
    if (k === 'W3' || k === 'G') { wins.push(w3(s, GROUND), w3(s, FIRST)); if (k === 'G') made.gwins.push(s); }
    else if (k === 'W2') wins.push(w3(s, GROUND), {s, w: 1.3, y: FIRST, o: SASH(FIRST[1] - FIRST[0], {cols: 2})});
    else if (k === 'GO') { wins.push(w3(s, GROUND)); made.oriels.push(s); made.gwins.push(s); }
    else if (k === 'D4') { for (const d of [-1.4, -0.52, 0.52, 1.4]) wins.push(door(s + d)); wins.push(single(s - 0.95), single(s + 0.95)); made.lintels.push([s - 1.9, s + 1.9]); }
    else if (k === 'D2') { for (const d of [-0.45, 0.45]) wins.push(door(s + d)); wins.push(single(s)); made.lintels.push([s - 0.95, s + 0.95]); }
    else if (k[0] === 'd') made.dormers.push({s, n: Number(k.slice(1))});
  }
}

function makeFront(L: Line, lays: Layout[], i: number, rings: number[][][], surfaces: {type: string; rings: number[][][]}[], street: boolean): Made {
  const mine = lays.filter(lay => {
    const m: P2 = [(lay.a[0] + lay.b[0]) / 2, (lay.a[1] + lay.b[1]) / 2], v = [lay.b[0] - lay.a[0], lay.b[1] - lay.a[1]], len = Math.hypot(v[0], v[1]);
    const t = (m[0] - L.a[0]) * L.u[0] + (m[1] - L.a[1]) * L.u[1];
    return Math.abs((m[0] - L.a[0]) * L.n[0] + (m[1] - L.a[1]) * L.n[1]) < 1.5 && Math.abs((v[0] * L.u[0] + v[1] * L.u[1]) / len) > 0.98 && t > 0 && t < L.len;
  });
  const sOf = (lay: Layout, s: number) => {
    const len = Math.hypot(lay.b[0] - lay.a[0], lay.b[1] - lay.a[1]);
    const p: P2 = [lay.a[0] + (lay.b[0] - lay.a[0]) * s / len, lay.a[1] + (lay.b[1] - lay.a[1]) * s / len];
    return (p[0] - L.a[0]) * L.u[0] + (p[1] - L.a[1]) * L.u[1];
  };
  const made = {dormers: [] as {s: number; n: number}[], oriels: [] as number[], gwins: [] as number[], lintels: [] as [number, number][]};
  const wins: Win[] = [];
  for (const lay of mine) draw(lay.els.split(/\s+/).map(e => { const [k, v] = e.split(':'); return {k, s: sOf(lay, Number(v))}; }), wins, made);
  const covered = mine.map(lay => [sOf(lay, 0), sOf(lay, Math.hypot(lay.b[0] - lay.a[0], lay.b[1] - lay.a[1]))].sort((x, y) => x - y));
  const free = (s: number) => !covered.some(([p, q]) => s > p - 0.6 && s < q + 0.6);
  const gables = gablesOn(L, surfaces);
  if (street) {
    // fronts no crop was read for: a gabled pair on each 3DBAG gable (oriel and gable window), the module per pand between
    const els: El[] = [];
    for (const g of gables) if (free(g.apex)) els.push({k: 'GO', s: g.apex});
    const inGable = (s: number, w: number) => gables.some(g => s + w / 2 > g.s0 - 0.2 && s - w / 2 < g.s1 + 0.2);
    for (const [p, q] of pandSpans({a: L.a, b: L.b, n: L.n, len: L.len} as Run, rings)) {
      const len = q - p, m = (p + q) / 2;
      const put = (k: string, s: number, w: number) => { if (free(s) && !inGable(s, w) && s - w / 2 > 0.15 && s + w / 2 < L.len - 0.15) els.push({k, s}); };
      const dm = L.len >= 8;
      if (len >= 5.6) { put('W3', p + 1.5, 2.1); put('D2', q - 1.3, 1.9); if (dm) put('d2', p + 1.5, 2.1); }
      else if (len >= 2.6) { put('W3', m, 2.1); if (dm) put('d2', m, 2.1); }
      else if (len >= 1.6) put('W2', m, 1.3);
    }
    draw(els, wins, made);
  }
  const spans = L.runs.map(r => [r.a, r.b].map(v => (v[0] - L.a[0]) * L.u[0] + (v[1] - L.a[1]) * L.u[1]).sort((x, y) => x - y));
  const joined: number[][] = [];
  for (const [p, q] of spans.sort((x, y) => x[0] - y[0])) { const t = joined[joined.length - 1]; if (t && p < t[1] + 0.7) t[1] = Math.max(t[1], q); else joined.push([p, q]); }
  for (let j = wins.length - 1; j >= 0; j--) { const x = wins[j]; if (!joined.some(([p, q]) => x.s - x.w / 2 > p + 0.1 && x.s + x.w / 2 < q - 0.1)) wins.splice(j, 1); }
  // an opening straddling a run that stands forward of the one it is cut in is buried by it: dropped
  const runOff = L.runs.map(r => ({s: [r.a, r.b].map(v => (v[0] - L.a[0]) * L.u[0] + (v[1] - L.a[1]) * L.u[1]).sort((x, y) => x - y), o: ((r.a[0] + r.b[0]) / 2 - L.a[0]) * L.n[0] + ((r.a[1] + r.b[1]) / 2 - L.a[1]) * L.n[1]}));
  for (let j = wins.length - 1; j >= 0; j--) {
    const x = wins[j], over = runOff.filter(r => x.s + x.w / 2 > r.s[0] + 0.02 && x.s - x.w / 2 < r.s[1] - 0.02);
    if (over.length > 1 && Math.max(...over.map(r => r.o)) - Math.min(...over.map(r => r.o)) > 0.04) wins.splice(j, 1);
  }
  const ends = joined.length ? [Math.min(...joined.map(j => j[0])), Math.max(...joined.map(j => j[1]))] : [0, L.len];
  const overhangs = (x: number) => x - 1.15 < ends[0] - 0.05 || x + 1.15 > ends[1] + 0.05;
  // (an oriel overhanging the line's end stands on the line's plane, its overhanging facet buried in the bend's corner)
  made.oriels = made.oriels.filter(x => { if (overhangs(x)) return true; const over = runOff.filter(r => x + 1.15 > r.s[0] + 0.02 && x - 1.15 < r.s[1] - 0.02); return over.length < 2 || Math.max(...over.map(r => r.o)) - Math.min(...over.map(r => r.o)) <= 0.04; });
  // (lane gap-vogelbuurt-20261207) an oriel may overhang the line's end by up to half a metre: the second gable of the
  // Meeuwenlaan bend pair stands at the start of the straight line after the bend, its oriel's left facet over the bend's corner
  made.oriels = made.oriels.filter(x => joined.some(([p, q]) => x - 1.15 > p - 0.5 && x + 1.15 < q + 0.5));
  const F: Front = {tag: `m${i}`, a: L.a, b: L.b, n: L.n, ownEdge: true, segs: [{s: [0, L.len], bands: [[99, C.brick]], wins}], extra: (b, FF) => {
    if (!street) return;
    // the courses follow each wall run on its own plane (3DBAG stands runs a few cm off the line: one band on the line
    // would sink into some and hover off others)
    for (const r of L.runs) {
      if (r.len < 0.3) continue;
      const t: P2 = [r.n[1], -r.n[0]], sa = r.a[0] * t[0] + r.a[1] * t[1], sb = r.b[0] * t[0] + r.b[1] * t[1];
      const o: P2 = sa <= sb ? r.a : r.b, RF: FR = {f: {origin: o, tangent: t, n: r.n}, len: Math.abs(sb - sa)};
      // (7 cm proud: a run whose end vertex the flattening moved leans up to 2 cm off its old plane, lane gap-vogelbuurt-20261207)
      for (const y of COURSES) longBand(b, RF, 0.01, RF.len - 0.01, y, y + 0.07, 0.07, C.course);
    }
    for (const [t0, t1] of made.lintels) slab(b, FF.f, (t0 + t1) / 2, DOOR[1] + 0.03, t1 - t0, 0.3, 0.16, C.lintel);
  }};
  if (process.env.WALENKAMP_DEBUG) console.log(`m${i}`, wins.map(w => `${w.s.toFixed(1)}/${w.w}/${w.y[0]}`).sort().join(' '));
  return {F, line: L, gables, ...made};
}

/** The white boxed eaves on close brackets along a street line, cut where the gables rise through it. */
function eaves(b: BuildingTools, L: Line, gables: Gable[], top: (s: number) => number) {
  const f: Frame = {origin: L.a, tangent: L.u, n: L.n};
  const runs: [number, number][] = [[-0.45, L.len + 0.45]];
  for (const g of gables) for (let r = runs.length - 1; r >= 0; r--) {
    const [u, v] = runs[r]; if (g.s1 + 0.25 <= u || g.s0 - 0.25 >= v) continue;
    runs.splice(r, 1, ...([[u, g.s0 - 0.25], [g.s1 + 0.25, v]] as [number, number][]).filter(([x, y]) => y - x > 0.3));
  }
  for (const [u, v] of runs) for (let a = u; a < v - 0.01; a += 12) {
    const c1 = Math.min(v, a + 12), w = c1 - a, c = (a + c1) / 2, y = top(Math.max(0, Math.min(L.len, c)));
    slab(b, f, c, y - 0.12, w, 0.32, 0.75, C.white, -0.2);
    for (let t = a + 0.3; t < c1 - 0.15; t += 0.55) slab(b, f, t, y - 0.36, 0.09, 0.26, 0.45, C.white, 0);
  }
}

/**
 * A gable's dress (on the gable's own plane): deep white bargeboards along both rakes from a kicked foot 0.35 m past the wall
 * to the apex, the white boarded top over the gable window, a short post at the apex; and the gable window itself in the
 * brick under the boarding (frame and bars over dark glass), where the triangle holds it.
 */
function gableDress(b: BuildingTools, L: Line, G: Gable, base: number, win: boolean) {
  const f: Frame = {origin: [L.a[0] + L.n[0] * G.off, L.a[1] + L.n[1] * G.off], tangent: L.u, n: L.n};
  const h = G.y - base, hl = G.apex - G.s0, hr = G.s1 - G.apex;
  for (const [sg, half] of [[-1, hl], [1, hr]] as const) {
    const k = h / half, x0 = sg * (half + 0.35), y0 = -0.35 * k;
    const pts: [number, number][] = [[x0, y0], [0, h + 0.05], [0, h + 0.33], [x0 - sg * 0.02, y0 + 0.28]];
    poly(b, f, G.apex, base, sg < 0 ? pts : pts.slice().reverse(), 0.3, C.white, 0.02);
    // the kick: a short flat foot at the eaves line
    slab(b, f, G.apex + sg * (half + 0.12), base - 0.42, 0.5, 0.2, 0.32, C.white, 0.02);
  }
  // the boarded top: a white triangle from 0.2 m over the window head to the apex
  const yb = Math.max(GABLE_WIN[1] + 0.2, base + 0.9), r = (G.y - yb) / h;
  // (4 cm off the gable's mean plane: the flattened fronts leave some gable pieces 2 cm proud of it, lane gap-vogelbuurt-20261207)
  if (r > 0.1) poly(b, f, G.apex, yb, [[-hl * r, 0], [hr * r, 0], [0, G.y - yb]], 0.04, C.white, 0.04);
  // the post at the apex
  slab(b, f, G.apex, G.y - 0.6, 0.12, 1.25, 0.14, C.white, 0.3);
  // a faceted gable's true triangle is unknown below its top facets: no window drawn on it
  if (!win || G.faceted) return;
  const [y0, y1] = GABLE_WIN, w = 1.3, at = Math.min(hl, hr) * (G.y - y1) / h;
  if (at < w / 2 + 0.35) return;
  slab(b, f, G.apex, y0, w - 0.1, y1 - y0, 0.02, C.glass, 0.04);
  for (const d of [-1, 0, 1]) slab(b, f, G.apex + d * (w / 2 - 0.04), y0, 0.08, y1 - y0, 0.06, C.sash, 0.04);
  for (const y of [y0, y1 - 0.08]) slab(b, f, G.apex, y, w, 0.08, 0.06, C.sash, 0.04);
  slab(b, f, G.apex, y0 - 0.1, w + 0.12, 0.1, 0.12, C.sash, 0);
}

/** The cream canted oriel on the first floor, on two curved brackets, under a zinc-capped cornice. */
function oriel(b: BuildingTools, L: Line, s: number, off: number) {
  const f: Frame = {origin: [L.a[0] + L.u[0] * s + L.n[0] * off, L.a[1] + L.u[1] * s + L.n[1] * off], tangent: L.u, n: L.n};
  const body: [number, number] = [3.15, 6.15];
  cantedBayOn(b, f, {plan: {t: 0, base: 2.3, front: 1.4, out: 0.6}, body,
    windows: [{y0: 4.35, y1: 5.95, cols: 2, rows: 1, margin: 0.12, sideCols: 1, out: 0.02}],
    bands: [{y: 6.15, h: 0.16, d: 0.1, colour: C.white}, {y: 3.15, h: 0.1, d: 0.04, colour: C.white}],
    colours: {wall: C.white, trim: C.white, glass: C.glass, frame: C.sash}});
  // the two brackets: quarter-curved struts in planes square to the wall
  for (const t of [-0.8, 0.8]) {
    const g: Frame = {origin: [f.origin[0] + L.u[0] * t, f.origin[1] + L.u[1] * t], tangent: [L.n[0], L.n[1]], n: [-L.u[0], -L.u[1]]};
    const pts: [number, number][] = [[0, 0], [0.12, 0]];
    for (let k = 1; k <= 4; k++) { const a = (k / 4) * Math.PI / 2; pts.push([0.12 + 0.43 * Math.sin(a), 0.6 - 0.6 * Math.cos(a)]); }
    pts.push([0.55, 0.72], [0, 0.72]);
    poly(b, g, 0, body[0] - 0.72, pts, 0.1, C.white, -0.05);
  }
}

/** A white dormer on the street slope: white front with n lights, white cheeks and a flat cap. */
function dormer(b: BuildingTools, src: Shell, L: Line, s: number, n: number, top: number) {
  const FR: FR = {f: {origin: L.a, tangent: L.u, n: L.n}, len: L.len};
  const roofAt = (t: number, o: number) => roofHeightAt(src.surfaces as never, L.a[0] + L.u[0] * t + L.n[0] * o, L.a[1] + L.u[1] * t + L.n[1] * o);
  const lw = 0.62, w = n * lw + 0.5, out = -0.9, depth = 1.8, t0 = s - w / 2, t1 = s + w / 2;
  const yF = roofAt(s, out), yB = roofAt(s, out - depth);
  if (yF === null || yB === null || yF < top - 0.3 || yF > top + 1.8 || yB < yF + 1.0) return;
  const ok = [t0 + 0.1, s, t1 - 0.1].every(t => { const p = roofAt(t, out), k = roofAt(t, out - depth); return p !== null && k !== null && Math.abs(p - yF) < 0.35 && k > yF + 0.9; });
  if (!ok) return;
  const y0 = yF - 0.1, y1 = Math.max(yF + 1.15, 9.0);
  const lights: Win[] = [{s, w: n * lw, y: [y0 + 0.3, y1 - 0.2], o: {depth: 0.1, edge: 0.06, frame: C.sash, cols: n}}];
  stripDormer(b, FR, {t0, t1, y0, y1, out, depth, wall: C.white, cap: C.white, lights});
}

/** A brick chimney stack with a white cap on the ridge behind s (the highest roof point within 9 m back of the line). */
function chimney(b: BuildingTools, src: Shell, L: Line, s: number) {
  let best: [number, number] | null = null;
  for (let o = -1; o >= -9; o -= 0.25) {
    const y = roofHeightAt(src.surfaces as never, L.a[0] + L.u[0] * s + L.n[0] * o, L.a[1] + L.u[1] * s + L.n[1] * o);
    if (y !== null && (!best || y > best[1] + 0.01)) best = [o, y];
  }
  if (!best || best[1] < EAVES + 2) return;
  const f: Frame = {origin: L.a, tangent: L.u, n: L.n};
  slab(b, f, s, best[1] - 0.6, 0.55, 1.45, 0.8, C.brick, best[0] - 0.4);
  slab(b, f, s, best[1] + 0.85, 0.7, 0.12, 0.95, C.white, best[0] - 0.475);
}

function build(b: BuildingTools, raw0: Src, part: 'meeuwen' | 'mezen' | 'ganzen') {
  const dd = dropDoubledWalls(raw0.surfaces as {type: string; rings: number[][][]}[], raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never])), pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Shell = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};
  const all = raw0.complexRings, own = new Set([raw0.bagId, ...raw0.extraBagIds]);
  const inOther = (x: number, z: number) => all.some((r, k) => !own.has(raw0.complexBagIds[k]) && inRing(r, x, z));
  const runs = outerRuns({...src, nativeRings: all, surfaces: split.flat()} as never, () => false)
    .filter(e => e.len >= 0.25 && !inOther((e.a[0] + e.b[0]) / 2 + e.n[0] * 0.3, (e.a[1] + e.b[1]) / 2 + e.n[1] * 0.3));
  const isStreet = (e: Run) => facesStreet(all, [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2], e.n);
  const street = runs.filter(isStreet);
  const straight = streetLines(street.filter(e => e.len >= 1.2));
  const lines = [...straight, ...bendLines(street, new Set(straight.flatMap(L => L.runs)))];
  // the canted facets of the gable bays at the bends: adopted by the straight line they stand within 1.2 m of, then flattened onto it
  const taken = new Set(lines.flatMap(L => L.runs));
  for (const r of street) if (!taken.has(r)) {
    const m: P2 = [(r.a[0] + r.b[0]) / 2, (r.a[1] + r.b[1]) / 2];
    const L = straight.find(L => {
      const t = (m[0] - L.a[0]) * L.u[0] + (m[1] - L.a[1]) * L.u[1], d = (m[0] - L.a[0]) * L.n[0] + (m[1] - L.a[1]) * L.n[1];
      return t > 0 && t < L.len && Math.abs(d) < 1.2 && r.n[0] * L.n[0] + r.n[1] * L.n[1] > 0.6;
    });
    if (L) { L.runs.push(r); taken.add(r); }
  }
  flattenFacets(src.surfaces as never, lines, straight.length);
  if (process.env.WALENKAMP_BOX) { const [x0, x1, z0, z1] = process.env.WALENKAMP_BOX.split(',').map(Number);
    for (const r of street) { const m = [(r.a[0] + r.b[0]) / 2, (r.a[1] + r.b[1]) / 2]; if (m[0] > x0 && m[0] < x1 && m[1] > z0 && m[1] < z1) console.log('run', r.a.map(v => v.toFixed(2)).join(','), r.b.map(v => v.toFixed(2)).join(','), r.len.toFixed(2), 'line', lines.findIndex(L => L.runs.includes(r))); }
    for (const sf of src.surfaces) if (sf.type === 'WallSurface') { const f = sf.rings[0].filter(p => p[1] < 0.3); if (f.length && f.every(p => p[0] > x0 && p[0] < x1 && p[2] > z0 && p[2] < z1)) console.log('wall', f.map(p => `${p[0].toFixed(2)},${p[2].toFixed(2)}`).join(' ')); } }
  const made = lines.map((L, i) => makeFront(L, LAYOUTS[part], i, raw0.nativeRings, src.surfaces as never, true));
  // a gable two lines both see (the bend pair's second gable, past the bend line's end and at the start of the next line) is
  // dressed once, by the line it stands within (lane gap-vogelbuurt-20261207: it was dressed twice, 0.8 m apart)
  const apexAt = (m: Made, G: Gable): P2 => [m.line.a[0] + m.line.u[0] * G.apex + m.line.n[0] * G.off, m.line.a[1] + m.line.u[1] * G.apex + m.line.n[1] * G.off];
  for (const m of made) m.gables = m.gables.filter(G => G.apex >= 0 && G.apex <= m.line.len || !made.some(o => o !== m && o.gables.some(H => H.apex >= 0 && H.apex <= o.line.len && Math.hypot(apexAt(o, H)[0] - apexAt(m, G)[0], apexAt(o, H)[1] - apexAt(m, G)[1]) < 1.2)));
  if (process.env.WALENKAMP_DEBUG) made.forEach(m => console.log(part, m.F.tag, m.line.len.toFixed(1), 'a', m.line.a.map(v => v.toFixed(2)).join(','), 'b', m.line.b.map(v => v.toFixed(2)).join(','), 'gables', m.gables.map(g => `${g.s0.toFixed(1)}-${g.s1.toFixed(1)}@${g.apex.toFixed(1)}/${g.y.toFixed(1)}`).join(' ')));
  // court sides: a plain grid on the module's pitch, two storeys
  const court = () => ({bands: [[99, C.brick]] as [number, Col][], rows: [GROUND, FIRST].map(y => ({y, pitch: 2.6, w: 1.3, o: SASH(y[1] - y[0], {cols: 2})}))});
  buildHandBlock(b, {
    src, fronts: made.map(m => m.F), wall: C.brick, roof: C.tile, ledge: C.brick, setbackAbove: 99, setbackColour: C.brick,
    gridDefaults: {depth: 0.2, edge: 0.07, frame: C.sash},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flat),
    shellWallFor: s => (Math.min(...s.rings[0].map(p => p[1])) > EAVES - 0.3 ? C.brick : undefined),
    zoned: w => (w.yt - w.yb > 5 && w.len > 2.4 && w.yb < 1 ? court() : null),
    runGrid: {endClear: 0.5},
    plain: w => w.yt - w.yb < 2.6 || w.len < 1.8 || inOther(w.cx + w.n[0] * 0.3, w.cz + w.n[1] * 0.3),
  });
  resetFaces();
  for (const m of made) {
    const L = m.line;
    const pcs = L.runs.flatMap(r => r.pieces ?? []).map(([p, q, h]) => {
      const [s0, s1] = [p, q].map(v => (v[0] - L.a[0]) * L.u[0] + (v[1] - L.a[1]) * L.u[1]).sort((x, y) => x - y);
      return {s0, s1, h};
    }).filter(pc => pc.s1 - pc.s0 > 0.3);
    const top = (s: number) => Math.min(pcs.find(p => s >= p.s0 - 0.05 && s <= p.s1 + 0.05 && p.h < GABLE_TOP)?.h ?? EAVES, EAVES + 0.4);
    // an oriel stands on the most forward run under its 2.3 m base, so no wall piece buries its windows
    const offAt = (s: number) => {
      const rs = L.runs.filter(q => { const [p0, p1] = [q.a, q.b].map(v => (v[0] - L.a[0]) * L.u[0] + (v[1] - L.a[1]) * L.u[1]).sort((x, y) => x - y); return s + 1.15 >= p0 + 0.05 && s - 1.15 <= p1 - 0.05; });
      return rs.length ? Math.max(...rs.map(r => ((r.a[0] + r.b[0]) / 2 - L.a[0]) * L.n[0] + ((r.a[1] + r.b[1]) / 2 - L.a[1]) * L.n[1])) : 0;
    };
    eaves(b, L, m.gables, top);
    for (const G of m.gables) gableDress(b, L, G, top(G.s0 - 0.4) > 0 ? Math.min(top(G.s0 - 0.4), top(G.s1 + 0.4)) : EAVES, m.gwins.some(s => Math.abs(s - G.apex) < 1.0));
    for (const s of m.oriels) oriel(b, L, s, s - 1.15 < -0.05 || s + 1.15 > L.len + 0.05 ? 0 : offAt(s));
    for (const d of m.dormers) dormer(b, src, L, d.s, d.n, top(d.s));
    for (const [t0, t1] of m.lintels) chimney(b, src, L, (t0 + t1) / 2);
  }
  flushFaces(b);
}

export const WALENKAMP_MEEUWEN_IDS = ['walenkamp-meeuwenlaan', 'walenkamp-mezenstraat', 'walenkamp-ganzenweg'] as const;
export const buildWalenkampMeeuwen = (id: string) => (_w: number, _d: number, b: BuildingTools) =>
  build(b, (id === 'walenkamp-meeuwenlaan' ? meeuwenSource : id === 'walenkamp-mezenstraat' ? mezenSource : ganzenSource) as unknown as Src,
    id === 'walenkamp-meeuwenlaan' ? 'meeuwen' : id === 'walenkamp-mezenstraat' ? 'mezen' : 'ganzen');
