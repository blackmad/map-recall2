import type {BuildingTools} from './cultural-builders';
import {ledgeStrip, poly, roofHeightAt} from './nearbar-kit';
import {addPolys, balcony, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, frOf, frontOf, longBand, wallInfo, type Front, type P2, type Seg, type Src, type Win, type WallInfo, type Zone} from './hand-block-kit';
import {archRingOutline} from './street-front-kit';
import {roundLight, type Tri} from '../../src/canalRecall/landmarks/roundLight';

/**
 * K.P.C. de Bazel's Spaarndammerbuurt housing blocks (lane blocks-spaarndam-20261206): one model over many BAG panden on the
 * merged 3DBAG shell (block-complex-prepare.ts), every street front rebuilt from a bay list read off the rectified panoramas
 * (landmark-brief.ts --pands), the court and the short corner walls in the block's storey style.
 *
 * The vocabulary, measured on the Zaandammerplein block (1922-23; crops w01-w12 at 35-50 px/m):
 *  - a near-black footing to 0.75 m and a grey brick plinth to 3.4 m banded with dark courses (proud strips on the measured
 *    fronts, so doors and gateways may run through them; flush bands on the zoned walls);
 *  - purple-brown brick above, four storeys of white-framed windows (three lights over a transom, or two), the top storey's
 *    window heads close under a deep cream eaves box (11.75-12.3 m); the 3DBAG wall above it is the roof's foot at the
 *    wall line and is drawn in the tile colour;
 *  - staircases: a green door and three narrow small-paned windows at the half landings, flanked by round lights;
 *  - stacks of recessed loggias with cream slabs and grey bar rails;
 *  - round-arched gateways into the court;
 *  - cream gablets breaking the eaves: low and wide (the zigzag cornice of the Zaandammerplein fronts) or tall with a
 *    pedestal and an oculus (the Spaarndammerdijk and Zaandammerweg corners).
 */
export type Lv = {
  ground: [number, number]; uppers: [number, number][]; stair: [number, number][]; door: [number, number];
  rounds: number[]; loggia: [number, number][]; plinthTop: number; creamFrom: number;
  /** top of the eaves box; above it the 3DBAG wall (the roof's foot at the wall line) is drawn in the roof colour */ eavesTop: number;
};
export const LEVELS: Lv = {
  ground: [1.0, 2.55], uppers: [[4.0, 5.55], [7.0, 8.55], [10.0, 11.55]], stair: [[3.5, 4.65], [6.1, 7.5], [9.0, 10.4]],
  door: [0.1, 2.3], rounds: [2.05, 4.85, 7.8, 10.8], loggia: [[3.75, 6.35], [6.7, 9.3], [9.65, 11.65]], plinthTop: 3.4, creamFrom: 11.75, eavesTop: 12.3,
};
/**
 * Bays along a front, in metres from the crop's left edge:
 *  w  window column, all four storeys (`g`: ground storey 'win' | 'door' | 'none', `rows`: which uppers, e.g. '123')
 *  l  loggia stack over a ground window
 *  r  round-light column (`rows`: 'g123' default; 'g' the ground storey, digits the uppers)
 *  d  staircase: door and three half-landing windows
 *  a  round-arched gateway
 */
export type Bay =
  | {k: 'w'; s0: number; s1: number; g?: 'win' | 'door' | 'none'; rows?: string}
  | {k: 'l'; s0: number; s1: number}
  | {k: 'r'; s: number; rows?: string}
  | {k: 'd'; s0: number; s1: number}
  | {k: 'a'; s0: number; s1: number};
/** A gablet: centre s, base width w, rise of the triangle, pedestal (a rectangle under the triangle, 0 for the low ones). */
export type Gablet = {s: number; w: number; rise: number; ped?: number; oculus?: boolean};
export type BazelFront = {tag: string; a: P2; b: P2; n: P2; bays: Bay[]; gablets?: Gablet[]};
/** `white`: painted woodwork that is not an opening frame (dormer fronts and cheeks; 'frame' and 'white' are opening materials to the openings gate). */
export type Palette = {wall: Col; plinth: Col; dark: Col; cream: Col; frame: Col; door: Col; roof: Col; rail: Col; glass: Col; white: Col};
export const PALETTE: Palette = {wall: 'brick', plinth: 'greyBrick', dark: 'blue', cream: 'stone', frame: 'frame', door: 'green', roof: 'red', rail: 'bronze', glass: 'glass', white: 'concrete'};

/** Dark courses in the plinth: above the ground-storey heads (unbroken but for doors), and between the openings. */
const COURSES_HIGH = [2.72, 2.97, 3.22], COURSES_MID = [1.1, 1.45, 1.8, 2.15], COURSE_H = 0.07, STRIP_PROUD = 0.04;
const ROUND = 0.56, LOGGIA_DEPTH = 1.2, ARCH_DEPTH = 1.0, EAVES_PROJ = 1.0;
const win = (w: number, h: number, frame: Col): OpenOpts => ({depth: 0.2, frame, edge: 0.07, cols: w >= 1.75 ? 3 : w >= 1.15 ? 2 : 1, bars: [h * 0.74]});
const rowsOf = (spec: string | undefined, all: string) => spec ?? all;

/** The hand-block front of a bay list: bands, and every opening the wall cuts. */
export function bazelFront(F: BazelFront, P: Palette = PALETTE, L: Lv = LEVELS): Front {
  const wins: Win[] = [];
  const add = (s: number, w: number, y: [number, number], o: OpenOpts) => wins.push({s, w, y, o});
  for (const bay of F.bays) {
    if (bay.k === 'w') {
      const w = bay.s1 - bay.s0, s = (bay.s0 + bay.s1) / 2;
      const g = bay.g ?? 'win';
      if (g === 'win') add(s, w, L.ground, win(w, L.ground[1] - L.ground[0], P.frame));
      if (g === 'door') add(s, Math.min(w, 1.1), L.door, {depth: 0.3, frame: P.frame, edge: 0.08, back: P.door});
      L.uppers.forEach((y, k) => { if (rowsOf(bay.rows, '123').includes(String(k + 1))) add(s, w, y, win(w, y[1] - y[0], P.frame)); });
    } else if (bay.k === 'l') {
      const w = bay.s1 - bay.s0, s = (bay.s0 + bay.s1) / 2;
      add(s, w - 0.2, L.ground, win(w - 0.2, L.ground[1] - L.ground[0], P.frame));
      for (const y of L.loggia) add(s, w, y, {depth: LOGGIA_DEPTH, frame: P.frame, edge: 0.08, cols: 2, back: P.glass, bars: [2.05], reveal: P.cream});
    } else if (bay.k === 'r') {
      const rows = rowsOf(bay.rows, 'g123');
      L.rounds.forEach((y, k) => { if (rows.includes(k ? String(k) : 'g')) add(bay.s, ROUND, [y - ROUND / 2, y + ROUND / 2], {depth: 0.24, frame: P.frame, edge: 0, back: P.glass}); });
    } else if (bay.k === 'd') {
      const s = (bay.s0 + bay.s1) / 2, w = Math.min(1.1, bay.s1 - bay.s0);
      add(s, Math.min(w, 1.0), L.door, {depth: 0.3, frame: P.frame, edge: 0.08, back: P.door});
      for (const y of L.stair) add(s, w, y, {depth: 0.2, frame: P.frame, edge: 0.06, cols: 2, rows: 3});
    } else {
      const s = (bay.s0 + bay.s1) / 2, w = bay.s1 - bay.s0;
      add(s, w, [0.1, L.plinthTop - 0.1], {depth: ARCH_DEPTH, frame: P.dark, edge: 0, back: P.dark});
    }
  }
  // One segment: the footing and the dark courses are proud strips (bazelDetails), as doors and gateways run through them and
  // an opening may not cross a band. Cutting the front into segments round every bay to keep them flush split the wall
  // into faces the openings gate no longer saw as the openings' wall (lane blocks-spaarndam-20261206).
  const segs: Seg[] = [{s: [-50, 500], bands: [[L.plinthTop, P.plinth], [L.creamFrom, P.wall], [L.eavesTop, P.cream], [99, P.roof]], wins}];
  return {tag: F.tag, a: F.a, b: F.b, n: F.n, segs};
}

/** Footing, plinth with its dark courses, wall, cream soffit band. `mid`: also the courses through the ground storey. */
export function plinthBands(P: Palette = PALETTE, L: Lv = LEVELS, mid = false): [number, Col][] {
  const out: [number, Col][] = [[0.75, P.dark]];
  for (const y of [...(mid ? COURSES_MID : []), ...COURSES_HIGH]) out.push([y, P.plinth], [y + COURSE_H, P.dark]);
  out.push([L.plinthTop, P.plinth], [L.creamFrom, P.wall], [L.eavesTop, P.cream], [99, P.roof]);
  return out;
}

/** The storey style of a wall without a measured front (court, short corner walls). */
export function bazelZone(P: Palette = PALETTE, L: Lv = LEVELS, pitch = 2.8): Zone {
  return {
    bands: plinthBands(P, L, false),
    rows: [L.ground, ...L.uppers].map(y => ({y, pitch, w: 1.5, o: win(1.5, y[1] - y[0], P.frame)})),
  };
}

const put = (b: BuildingTools, F: FR, t: number, y: number, tris: Tri[], c: Col) =>
  addPolys(b, F.f, tris.map(tri => ({pts: tri.map(p => [t + p[0], y + p[1], p[2]] as [number, number, number])})), c);

/** A gablet on a wall frame: the cream front (pentagon) standing on the eaves at o = proj, its tiled roof running back. */
export function gablet(b: BuildingTools, F: FR, g: Gablet, yBase: number, proj: number, P: Palette = PALETTE) {
  const h = g.w / 2, ped = g.ped ?? 0, yt = yBase + ped, yp = yt + g.rise, back = proj - 3.0;
  // a closed prism (open shells left 35 m boundary loops for the audit): pentagon front and back, soffit, pedestal sides,
  // and the two tiled roof planes running back into the main roof
  const pent = (o: number): [number, number, number][] => [[g.s - h, yBase, o], [g.s + h, yBase, o], [g.s + h, yt, o], [g.s, yp, o], [g.s - h, yt, o]];
  const f = pent(proj), k = pent(back);
  const quad = (a: number, c: number) => ({pts: [f[a], f[c], k[c], k[a]] as [number, number, number][]});
  addPolys(b, F.f, [{pts: f}, {pts: k.slice().reverse()}, quad(1, 0), ...(ped > 0 ? [quad(0, 4), quad(2, 1)] : [])], P.cream);
  addPolys(b, F.f, [quad(4, 3), quad(3, 2)], P.roof);
  // the rake boards, 12 cm proud of the front: a front and its edges back to the gablet face, so the boards touch the
  // gablet (boards floating 12 cm off it were separate parts, and far outside the main body for the audit)
  const e = 0.18, o1 = proj + 0.12;
  for (const sd of [-1, 1]) {
    const lo: [number, number] = [g.s + sd * (h + e), yt - 0.05], hi: [number, number] = [g.s, yp + 0.22], li: [number, number] = [g.s + sd * h, yt - 0.05], pi: [number, number] = [g.s, yp];
    const at = (q: [number, number], o: number): [number, number, number] => [q[0], q[1], o];
    const front = sd < 0 ? [at(lo, o1), at(li, o1), at(pi, o1), at(hi, o1)] : [at(li, o1), at(lo, o1), at(hi, o1), at(pi, o1)];
    const edges = [[lo, hi], [li, lo], [pi, li]].map(([a, c]) => (sd < 0 ? {pts: [at(a, proj), at(a, o1), at(c, o1), at(c, proj)]} : {pts: [at(c, proj), at(c, o1), at(a, o1), at(a, proj)]}));
    addPolys(b, F.f, [{pts: front}, ...edges], P.cream);
  }
  if (g.oculus) {
    // a dark round light standing 10 cm out of the tympanum (a frame ring on it z-fought the front)
    const oct = (r: number): P2[] => Array.from({length: 8}, (_, j) => [r * Math.cos(Math.PI / 8 + j * Math.PI / 4), r * Math.sin(Math.PI / 8 + j * Math.PI / 4)]);
    poly(b, F.f, g.s, yt + g.rise * 0.32, oct(0.24), 0.1, P.dark, proj);
  }
}

type Owned = {w: WallInfo; F: BazelFront; s0: number};
/**
 * The per-wall details the hand-block pass cannot draw: footing and plinth courses, the eaves box, round-light masks,
 * loggia balconies, gateway arches and the gablets, each on the plane of the 3DBAG wall it stands on.
 */
export function bazelDetails(b: BuildingTools, src: Src, fronts: BazelFront[], hand: Front[], setbackAbove: number, P: Palette = PALETTE, L: Lv = LEVELS, seam?: WallTest) {
  const walls: WallInfo[] = [];
  src.surfaces.forEach((s, i) => {
    if (s.type !== 'WallSurface') return;
    const w = wallInfo(src, s, i);
    if (!w || !(w.rect && w.len > 0.3) && w.stepTop === undefined) return;
    walls.push(w.stepTop !== undefined ? {...w, yt: w.stepTop} : w);
  });
  const owned: Owned[] = [];
  for (const w of walls) {
    if (w.yb > setbackAbove || w.yt - w.yb < 4 || seam?.({n: w.f.n, cx: w.cx, cz: w.cz, len: w.len})) continue;
    const ow = frontOf(hand, w), F = ow ? fronts.find(f => f.tag === ow.F.tag) : undefined;
    const FR = frOf(w);
    // gaps in the footing and courses: doors and gateways
    const gaps: [number, number][] = [];
    if (ow && F) {
      owned.push({w, F, s0: ow.s0});
      for (const bay of F.bays) {
        if (bay.k === 'd') { const s = (bay.s0 + bay.s1) / 2, h = Math.min(1.0, bay.s1 - bay.s0) / 2; gaps.push([s - h - ow.s0, s + h - ow.s0]); }
        if (bay.k === 'w' && bay.g === 'door') { const s = (bay.s0 + bay.s1) / 2, h = Math.min(1.1, bay.s1 - bay.s0) / 2; gaps.push([s - h - ow.s0, s + h - ow.s0]); }
        if (bay.k === 'a') gaps.push([bay.s0 - ow.s0, bay.s1 - ow.s0]);
      }
      // 4 cm proud: under 3 cm the audit counts the strips as z-fighting the plinth face
      for (const [t0, t1] of clear(0, w.len, gaps)) {
        if (t1 - t0 < 0.1) continue;
        ledgeStrip(b, FR.f, (t0 + t1) / 2, w.yb, t1 - t0, Math.max(0.1, 0.75 - w.yb), STRIP_PROUD + 0.01, P.dark);
        for (const y of COURSES_HIGH) ledgeStrip(b, FR.f, (t0 + t1) / 2, y, t1 - t0, COURSE_H, STRIP_PROUD, P.dark);
      }
      // the courses between the ground-storey openings
      const ground: [number, number][] = [...gaps];
      for (const bay of F.bays) {
        if (bay.k === 'w' && (bay.g ?? 'win') === 'win' || bay.k === 'l') ground.push([bay.s0 - ow.s0 - 0.05, bay.s1 - ow.s0 + 0.05]);
        if (bay.k === 'r' && rowsOf(bay.rows, 'g123').includes('g')) ground.push([bay.s - ROUND / 2 - ow.s0 - 0.05, bay.s + ROUND / 2 - ow.s0 + 0.05]);
      }
      for (const [t0, t1] of clear(0, w.len, ground)) if (t1 - t0 > 0.15) for (const y of COURSES_MID) ledgeStrip(b, FR.f, (t0 + t1) / 2, y, t1 - t0, COURSE_H, STRIP_PROUD, P.dark);
    }
    if (w.yt > L.eavesTop - 0.1) longBand(b, FR, 0, w.len, L.creamFrom, Math.min(w.yt, L.eavesTop), EAVES_PROJ, P.cream);
  }
  for (const {w, F, s0} of owned) {
    const FR = frOf(w), inW = (s: number, m = 0) => s - s0 > m && s - s0 < w.len - m;
    for (const bay of F.bays) {
      if (bay.k === 'r' && inW(bay.s, ROUND / 2)) {
        const r = roundLight({w: ROUND, h: ROUND, depth: 0.2, frame: 0.05});
        const rows = rowsOf(bay.rows, 'g123');
        L.rounds.forEach((y, k) => {
          if (!rows.includes(k ? String(k) : 'g')) return;
          put(b, FR, bay.s - s0, y, r.front.map(t => t.map(p => [p[0], p[1], p[2] - 0.004]) as Tri), y < L.plinthTop ? P.plinth : P.wall);
          put(b, FR, bay.s - s0, y, r.reveal, y < L.plinthTop ? P.plinth : P.wall);
          put(b, FR, bay.s - s0, y, r.ring, P.frame);
        });
      }
      if (bay.k === 'l' && inW((bay.s0 + bay.s1) / 2, 0.5)) {
        const t0 = Math.max(0.05, bay.s0 - s0 - 0.1), t1 = Math.min(w.len - 0.05, bay.s1 - s0 + 0.1);
        for (const [y0] of L.loggia) balcony(b, FR, t0, t1 - t0, 0.55, y0, {slab: P.cream, rail: P.rail, slabT: 0.16, railH: 1.0, sides: true, barSpacing: 0.3});
      }
      if (bay.k === 'a' && inW((bay.s0 + bay.s1) / 2, 0.5)) {
        const wA = bay.s1 - bay.s0, sc = (bay.s0 + bay.s1) / 2 - s0, ys = L.plinthTop - 0.1 - wA / 2;
        // spandrels filling the hole's top corners at the wall plane, then the dark rowlock ring
        const ring = archRingOutline(wA, wA / 2, 0.001, 8).slice(0, 9);
        for (const sd of [-1, 1]) {
          const arc = ring.filter(p => sd * p[0] >= -1e-9).map(([x, y]) => [x, y] as P2);
          const pts: P2[] = [[sd * wA / 2, wA / 2], ...arc.sort((p, q) => sd * (q[0] - p[0]))];
          poly(b, FR.f, sc, ys, sd > 0 ? pts : pts.slice().reverse(), 0.004, P.plinth, -0.006);
        }
        poly(b, FR.f, sc, ys, archRingOutline(wA, wA / 2, 0.28, 8), 0.04, P.dark);
      }
    }
    // dormers over the window and loggia axes the gablets leave free
    for (const bay of F.bays) {
      if (bay.k !== 'w' && bay.k !== 'l' || bay.s1 - bay.s0 < 1.4) continue;
      const s = (bay.s0 + bay.s1) / 2;
      if (!inW(s, 0.9) || (F.gablets ?? []).some(g => Math.abs(g.s - s) < g.w / 2 + 0.9)) continue;
      dormer(b, FR, src, s - s0, w.yt, P);
    }
    for (const g of F.gablets ?? []) {
      if (!inW(g.s)) continue;
      gablet(b, FR, {...g, s: g.s - s0}, Math.min(w.yt, L.eavesTop), EAVES_PROJ, P);
    }
  }
}

/**
 * A box dormer in the tiled roof over a window axis: its white front 1.6 m behind the wall plane (the eaves box stands in
 * front of the roof's foot), standing on the 3DBAG roof there, with white cheeks, a set-back pane and a pitched tiled roof
 * running back into the slope. Skipped where the roof there is missing or flat (no slope to stand in).
 */
export function dormer(b: BuildingTools, F: FR, src: Src, t: number, wallTop: number, P: Palette = PALETTE) {
  const oF = -1.6, oB = -3.6, hw = 0.65;
  const p = (o: number) => [F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * o, F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * o];
  const yF = roofHeightAt(src.surfaces, p(oF)[0], p(oF)[1]), yB = roofHeightAt(src.surfaces, p(oB)[0], p(oB)[1]);
  if (yF === null || yB === null || yF < wallTop - 0.3 || yB - yF < 1.2) return;
  const y0 = yF - 0.15, y1 = yF + 1.25, yr = y1 + 0.45;
  // the white front round a set-in pane (a pane on the front z-fought it), the cheeks, the pane's reveals
  const g0 = t - 0.42, g1 = t + 0.42, gy0 = y0 + 0.35, gy1 = y1 - 0.15, oG = oF - 0.1;
  addPolys(b, F.f, [
    {pts: [[t - hw, y0, oF], [t + hw, y0, oF], [t + hw, gy0, oF], [t - hw, gy0, oF]]},
    {pts: [[t - hw, gy0, oF], [g0, gy0, oF], [g0, gy1, oF], [t - hw, gy1, oF]]},
    {pts: [[g1, gy0, oF], [t + hw, gy0, oF], [t + hw, gy1, oF], [g1, gy1, oF]]},
    {pts: [[t - hw, gy1, oF], [t + hw, gy1, oF], [t + hw, y1, oF], [t, yr, oF], [t - hw, y1, oF]]},
    {pts: [[t - hw, y0, oB], [t - hw, y0, oF], [t - hw, y1, oF], [t - hw, y1, oB]]},
    {pts: [[t + hw, y0, oF], [t + hw, y0, oB], [t + hw, y1, oB], [t + hw, y1, oF]]},
    {pts: [[g0, gy0, oG], [g0, gy0, oF], [g0, gy1, oF], [g0, gy1, oG]]},
    {pts: [[g1, gy0, oF], [g1, gy0, oG], [g1, gy1, oG], [g1, gy1, oF]]},
    {pts: [[g0, gy0, oF], [g0, gy0, oG], [g1, gy0, oG], [g1, gy0, oF]]},
    {pts: [[g0, gy1, oG], [g0, gy1, oF], [g1, gy1, oF], [g1, gy1, oG]]},
  ], P.white);
  addPolys(b, F.f, [{pts: [[g0, gy0, oG], [g1, gy0, oG], [g1, gy1, oG], [g0, gy1, oG]]}], P.glass);
  addPolys(b, F.f, [
    {pts: [[t - hw - 0.1, y1 - 0.05, oF + 0.15], [t, yr + 0.08, oF + 0.15], [t, yr + 0.08, oB], [t - hw - 0.1, y1 - 0.05, oB]]},
    {pts: [[t + hw + 0.1, y1 - 0.05, oF + 0.15], [t + hw + 0.1, y1 - 0.05, oB], [t, yr + 0.08, oB], [t, yr + 0.08, oF + 0.15]]},
  ], P.roof);
}

/** [t0, t1] minus the gaps. */
export function clear(t0: number, t1: number, gaps: [number, number][]): [number, number][] {
  const out: [number, number][] = [];
  let t = t0;
  for (const [a, c] of gaps.filter(([a, c]) => c > t0 && a < t1).sort((p, q) => p[0] - q[0])) {
    if (a > t) out.push([t, Math.min(a, t1)]);
    t = Math.max(t, c);
  }
  if (t < t1) out.push([t, t1]);
  return out;
}

type WallTest = (w: {n: P2; cx: number; cz: number; len: number}) => boolean;
/** `court`: a wall facing the court (sparser grid); `seam`: a wall against another part of a split complex (drawn plain, no details). */
export type BazelBlock = {src: Src; fronts: BazelFront[]; court?: WallTest; seam?: WallTest; palette?: Palette; levels?: Lv};
export function buildBazelBlock(b: BuildingTools, o: BazelBlock) {
  const P = o.palette ?? PALETTE, L = o.levels ?? LEVELS, setbackAbove = 9;
  const hand = o.fronts.map(F => bazelFront(F, P, L));
  const street = bazelZone(P, L, 2.8), court = bazelZone(P, L, 3.3);
  buildHandBlock(b, {
    src: o.src, fronts: hand, wall: P.wall, roof: P.roof, ledge: P.roof, setbackAbove, setbackColour: P.wall,
    gridDefaults: {depth: 0.2, edge: 0.07, frame: P.frame},
    zoned: w => (w.yt - w.yb < 6 || w.len < 2.2 || o.seam?.(w) ? null : o.court?.(w) ? court : street),
    plain: w => w.yt - w.yb < 6 || !!o.seam?.(w),
    runGrid: {bay: 2.8},
  });
  bazelDetails(b, o.src, o.fronts, hand, setbackAbove, P, L, o.seam);
}
