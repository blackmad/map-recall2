import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {disc, poly, put, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {buildHandBlock, longBand, retailBay, type Front, type P2, type Win} from './hand-block-kit';
import {houseShells, isParty, type HouseShell} from './canal-ensemble-kit';
import {faceWindow, gableEndsOn, line, nearestRing, onFront, type Line} from './canal-monument-row-kit';

/**
 * Parts the quay houses of the Prins Hendrikkade and Binnenkant share (monument rows, 2026-12-22): the deep nineteenth-century
 * entablature with its dentils and frieze lights, white stone blocks at window jambs, the hardstone plinth and stoop.
 * Every part is a finished piece of geometry placed at measured metres; colours come from the builder.
 */

/** A deep entablature: architrave moulding, plain frieze, dentil course, projecting crown. `y` = underside, frieze top, crown top. */
export function entablature(b: BuildingTools, F: FR, y: [number, number, number], col: Col, o: {proj?: number; dentils?: number; t0?: number; t1?: number; shade?: Col} = {}) {
  const [y0, y1, y2] = y, proj = o.proj ?? 0.5, t0 = o.t0 ?? 0, t1 = o.t1 ?? F.len;
  longBand(b, F, t0, t1, y0, y0 + 0.16, 0.12, col);
  longBand(b, F, t0, t1, y0 + 0.16, y1, 0.06, col);
  if (o.dentils) {
    const n = Math.max(2, Math.round((t1 - t0) / o.dentils)), p = (t1 - t0) / n;
    longBand(b, F, t0, t1, y1, y1 + 0.18, 0.1, o.shade ?? col);
    for (let k = 0; k < n; k++) slab(b, F.f, t0 + p * (k + 0.5), y1 + 0.02, p * 0.52, 0.15, 0.24, col, 0);
  }
  const y3 = y1 + (o.dentils ? 0.18 : 0);
  longBand(b, F, t0, t1, y3, y3 + (y2 - y3) * 0.45, proj * 0.68, col);
  longBand(b, F, t0, t1, y3 + (y2 - y3) * 0.45, y2, proj, col);
}
/** A round frieze light (oeil-de-boeuf): a moulded ring and a dark disc on the frieze's face at `out`. */
export function friezeLight(b: BuildingTools, F: FR, s: number, y: number, r: number, c: {ring: Col; dark: Col}, out = 0.06) {
  disc(b, F.f, s, y, r, 0.05, c.dark, out);
  ringSlab(b, F.f, s, y, r, r + 0.13, 0.1, c.ring, out);
}
/** White stone blocks either side of an opening, at each height in `ys` (the blocks' undersides). */
export function jambBlocks(b: BuildingTools, F: FR, s: number, w: number, ys: number[], col: Col, size: [number, number] = [0.26, 0.17]) {
  for (const y of ys) for (const sg of [-1, 1]) slab(b, F.f, s + sg * (w / 2 + size[0] / 2 + 0.02), y, size[0], size[1], 0.05, col, 0);
}
/**
 * A stoop: the landing at the door sill `y`, `w` wide at `s`, and a flight of steps to one side (-1 the viewer's left, 1 the
 * right) or straight out (0), with a thin iron rail when `rail` is given.
 */
export function stoop(b: BuildingTools, F: FR, s: number, y: number, w: number, side: -1 | 0 | 1, c: {stone: Col; rail?: Col}, depth = 1.0) {
  const n = Math.max(2, Math.round(y / 0.19)), rise = y / n, going = 0.27;
  slab(b, F.f, s, 0, w, y, depth, c.stone, 0);
  for (let k = 1; k < n; k++) {
    const h = y - rise * k;
    if (side) slab(b, F.f, s + side * (w / 2 + going * (k - 0.5)), 0, going, h, depth - 0.04, c.stone, 0);
    else slab(b, F.f, s, 0, w - 0.06 * k, h, going, c.stone, depth + going * (k - 1));
  }
  if (!c.rail) return;
  const post = (t: number, foot: number, out: number) => slab(b, F.f, t, foot, 0.045, 0.9, 0.045, c.rail!, out);
  if (side) {
    const o = depth - 0.12, far = s + side * (w / 2 + going * (n - 1.5)), near = s - side * (w / 2 - 0.08), turn = s + side * w / 2;
    post(near, y, o); post(turn, y, o); post(far, rise, o);
    slab(b, F.f, (near + turn) / 2, y + 0.9, Math.abs(turn - near) + 0.045, 0.05, 0.05, c.rail, o);
    const dx = far - turn, dy = rise - y, L = Math.hypot(dx, dy);
    const g = new T.BoxGeometry(L, 0.05, 0.05).rotateZ(Math.atan2(dy, dx) + (dx < 0 ? Math.PI : 0)).translate(0, 0, 0.025);
    put(b, F.f, g, (far + turn) / 2, (y + rise) / 2 + 0.92, o, c.rail);
  } else for (const sg of [-1, 1]) {
    const t = s + sg * (w / 2 - 0.08);
    post(t, y, depth - 0.1);
    slab(b, F.f, t, y + 0.9, 0.05, 0.05, depth - 0.05, c.rail, 0);
  }
}
type V2 = [number, number];
const ccw = (r: V2[]): V2[] => (r.reduce((m, p, i) => { const n = r[(i + 1) % r.length]; return m + p[0] * n[1] - n[0] * p[1]; }, 0) < 0 ? r.slice().reverse() : r);
/** A moulding `w` wide (measured to the left of the way the points run) along a line of points, `d` deep, its back at `out`. */
export function ribbon(b: BuildingTools, F: FR, pts: V2[], w: number, d: number, col: Col, out = 0) {
  const side = pts.map((p, k): V2 => {
    const a = pts[Math.max(0, k - 1)], c = pts[Math.min(pts.length - 1, k + 1)], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    return [p[0] - (c[1] - a[1]) / L * w, p[1] + (c[0] - a[0]) / L * w];
  });
  poly(b, F.f, 0, 0, ccw([...pts, ...side.reverse()]), d, col, out);
}
/** A turned stone vase or ball finial standing on `y`, `h` high and `r` at its widest, centred `out` m from the wall. */
export function urn(b: BuildingTools, F: FR, s: number, y: number, h: number, r: number, col: Col, out = 0) {
  const P: V2[] = [[0, 0], [0.75, 0], [0.75, 0.12], [0.35, 0.2], [1, 0.48], [0.95, 0.6], [0.4, 0.72], [0.55, 0.82], [0.3, 0.95], [0, 1]];
  put(b, F.f, new T.LatheGeometry(P.map(p => new T.Vector2(p[0] * r, p[1] * h)), 8), s, y, out, col);
}
export type ScrollGable = {
  /** the axis, the house's edges, the gable's foot (inside the wall), the shoulder line and the shoulder blocks' [width, height] */
  axis: number; x0: number; x1: number; footY: number; shoulderY: number; block: V2;
  /** half the neck at its top, that height, the cap stones' half width, the round head's half width and rise */
  neckHalf: number; neckTopY: number; capHalf: number; headHalf: number; headRise: number;
};
/**
 * A bell gable with a stone edge: brick shoulders that swing up into a neck, a stone moulding along the swing, a carved block
 * with a finial on each shoulder, two cap stones at the neck's top and a round head under its own moulding
 * (Prins Hendrikkade 139 and 135).
 */
export function scrollGable(b: BuildingTools, F: FR, g: ScrollGable, c: {wall: Col; trim: Col}, o: {out?: number; rim?: number; finial?: number} = {}) {
  const out = o.out ?? 0.05, rim = o.rim ?? 0.12, N = 9;
  const swing = (sg: -1 | 1): V2[] => {
    const e = (sg < 0 ? g.x0 : g.x1) - sg * (g.block[0] - 0.12), n = g.axis + sg * g.neckHalf;
    return Array.from({length: N + 1}, (_, k): V2 => { const u = k / N * Math.PI / 2; return [e + (n - e) * Math.sin(u), g.shoulderY + (g.neckTopY - g.shoulderY) * (1 - Math.cos(u))]; });
  };
  const head = Array.from({length: 11}, (_, k): V2 => [g.axis + g.headHalf * Math.cos(Math.PI * k / 10), g.neckTopY + 0.16 + g.headRise * Math.sin(Math.PI * k / 10)]);
  const L = swing(-1), R = swing(1);
  poly(b, F.f, 0, 0, ccw([[g.x0, g.footY], [g.x1, g.footY], [g.x1, g.shoulderY], ...R, [g.axis + g.headHalf, g.neckTopY], ...head, [g.axis - g.headHalf, g.neckTopY], ...L.slice().reverse(), [g.x0, g.shoulderY]]), 0.35 + out, c.wall, -0.35);
  ribbon(b, F, L, rim, 0.3, c.trim, out - 0.2);
  ribbon(b, F, R.slice().reverse(), rim, 0.3, c.trim, out - 0.2);
  ribbon(b, F, head.slice().reverse(), rim, 0.36, c.trim, out - 0.2);
  for (const sg of [-1, 1]) {
    slab(b, F.f, g.axis + sg * (g.capHalf + g.headHalf) / 2, g.neckTopY, g.capHalf - g.headHalf + 0.12, 0.2, 0.42, c.trim, out - 0.24);
    const [bw, bh] = g.block, s = (sg < 0 ? g.x0 : g.x1) - sg * bw / 2;
    slab(b, F.f, s, g.shoulderY - 0.12, bw, 0.14, 0.3, c.trim, out - 0.2);
    slab(b, F.f, s + sg * bw * 0.06, g.shoulderY + 0.02, bw * 0.8, bh * 0.55, 0.24, c.trim, out - 0.18);
    disc(b, F.f, s + sg * bw * 0.08, g.shoulderY + bh * 0.62, bw * 0.34, 0.28, c.trim, out - 0.18);
    if (o.finial) urn(b, F, s + sg * bw * 0.1, g.shoulderY + bh * 0.9, o.finial, bw * 0.2, c.trim, out - 0.05);
  }
}

export type RowSource = {surfaces: {type: string; rings: number[][][]}[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]};
/**
 * One straight row of houses in a model's own frame: its front line from `a` (the viewer's left) to `c`, `P(s, d)` a point `s` m
 * along it and `d` m before it, `house` a house's front on its own outline's plane, and `settle`, which cleans an outline:
 * BAG's stubs of a few cm at the front's corners go, and so do stoops standing over 60 cm before it (the builder draws those).
 * houseShells keeps whole millimetres and clips a front 0.1 mm behind its line, so a front whose two rounded ends lie further
 * apart than that gets a stray corner and the windows over it are drawn in two halves: `settle` moves the ends a few mm to
 * where they agree.
 */
export function quayRow(raw: RowSource, a: P2, c: P2) {
  const L0 = line(a, c);
  const sOf = (p: number[]) => (p[0] - L0.A[0]) * L0.U[0] + (p[1] - L0.A[1]) * L0.U[1];
  const dOf = (p: number[]) => (p[0] - L0.A[0]) * L0.N[0] + (p[1] - L0.A[1]) * L0.N[1];
  const P = (s: number, d: number): P2 => [L0.A[0] + L0.U[0] * s + L0.N[0] * d, L0.A[1] + L0.U[1] * s + L0.N[1] * d];
  const mm = (p: P2): P2 => [Math.round(p[0] * 1000) / 1000, Math.round(p[1] * 1000) / 1000];
  const settle = (ring: number[][]): number[][] => {
    const f = ring.filter(p => dOf(p) > -0.5 && dOf(p) < 0.6), s = f.map(sOf);
    const p0 = f[s.indexOf(Math.min(...s))], p1 = f[s.indexOf(Math.max(...s))], d = (dOf(p0) + dOf(p1)) / 2;
    let best: [P2, P2] = [mm(P(sOf(p0), d)), mm(P(sOf(p1), d))], gap = Infinity;
    for (let k = 0; k < 60 && gap > 0.00005; k++) for (let j = 0; j < 8; j++) {
      const q: [P2, P2] = [mm(P(sOf(p0), d + k * 0.0005)), mm(P(sOf(p1) - j * 0.0007, d + k * 0.0005))], g = Math.abs(dOf(q[0]) - dOf(q[1]));
      if (g < gap) { gap = g; best = q; }
    }
    return ring.filter(p => dOf(p) <= -0.5 || p === p0 || p === p1).map(p => (p === p0 ? best[0] : p === p1 ? best[1] : p));
  };
  const house = (ring: number[][], s0: number, s1: number) => {
    const fd = ring.map(dOf).filter(d => d > -0.5), d = fd.reduce((m, v) => m + v, 0) / fd.length;
    return {L: line(P(s0, d), P(s1, d)), len: s1 - s0, e: (s: number) => s - s0};
  };
  return {L0, P, house, rings: raw.nativeRings.map(settle), settle};
}
/**
 * The houses' outlines with every party wall on one line: in `order` (left to right) each house's front starts at the very point along the
 * street where the house before it ends. `settle` moves front corners by a few millimetres, enough to leave two party walls overlapping.
 */
export function joinRow(q: ReturnType<typeof quayRow>, rings: number[][][], order: number[]) {
  const {A, U, N} = q.L0, sOf = (p: number[]) => (p[0] - A[0]) * U[0] + (p[1] - A[1]) * U[1], dOf = (p: number[]) => (p[0] - A[0]) * N[0] + (p[1] - A[1]) * N[1];
  const isFront = (p: number[]) => dOf(p) > -0.5 && dOf(p) < 0.6;
  let end: number | undefined;
  for (const i of order) {
    const s = rings[i].filter(isFront).map(sOf), s0 = Math.min(...s);
    if (end !== undefined && Math.abs(s0 - end) < 0.05) rings[i] = q.settle(rings[i].map(p => (isFront(p) && sOf(p) === s0 ? q.P(end!, dOf(p)) : p)));
    end = Math.max(...rings[i].filter(isFront).map(sOf));
  }
}
/**
 * A panelled leaf in a door opening made with `windowKinds().DOOR`: a tall field over a low one, so a street door reads as a door and
 * not as a black hole. It stands between the opening's back and its bars, from the sill to the transom (`bars` counts from the opening's foot).
 */
export function doorLeaf(b: BuildingTools, F: FR, w: Win, col: Col, proud = 0.03, fields = true) {
  const y0 = w.y[0] + 0.06, y1 = (w.o?.bars?.length ? w.y[0] + w.o.bars[0] : w.y[1]) - 0.06, lw = w.w - 0.2, h = y1 - y0, leaves = w.w > 1.35 ? 2 : 1;
  for (let k = 0; k < leaves; k++) {
    const pw = lw / leaves - (leaves > 1 ? 0.02 : 0), s = w.s + (k - (leaves - 1) / 2) * (lw / leaves);
    slab(b, F.f, s, y0, pw, h, 0.045, col, -0.205);
    if (fields) slab(b, F.f, s, y0 + 0.14, pw - 0.26, h * 0.3, proud, col, -0.16); if (fields) slab(b, F.f, s, y0 + 0.14 + h * 0.3 + 0.13, pw - 0.26, h * 0.7 - 0.41, proud, col, -0.16);
  }
}
/** A front's street doors: openings `windowKinds().DOOR` made (one pane, a list of bars, a dark back), 0.6 to 1.9 m wide. */
const isDoor = (w: Win) => !w.bay && w.o?.cols === 1 && w.o.bars !== undefined && w.o.rows === undefined && w.o.back !== undefined && w.w >= 0.6 && w.w <= 1.9 && w.y[1] - w.y[0] > 1.7;
/** Raises a row: one roof a house (`houseShells`), the measured `fronts` cut into the walls that stand on `lines`, an inferred window grid on the rear walls. */
export function raiseRow(b: BuildingTools, raw: RowSource, q: ReturnType<typeof quayRow>, rings: number[][][], houses: Record<number, HouseShell>,
  c: {walls: Col[]; roof: Col; ledge: Col; frame: Col; doors?: (Col | null)[]; /** near-black doors get their panels, lighter than the leaf, from dressFlatDoors.ts */ plainLeaves?: boolean}, fronts: Front[], lines: Line[]) {
  const shells = houseShells(raw.surfaces, raw.surfacePand, rings, {a: q.L0.A, n: q.L0.N}, houses), partyWall = isParty(shells.party);
  for (const F of fronts) for (const sg of F.segs) sg.wins = sg.wins.map(w => ({...w, across: true}));
  // each house's door takes the next colour of `doors` (null: the house draws its own leaves)
  if (c.doors) fronts = fronts.map((F, k) => { const ds = F.segs.flatMap(sg => sg.wins).filter(isDoor), col = c.doors![k % c.doors!.length]; return ds.length && col ? {...F, extra: (t: BuildingTools, f: FR) => { F.extra?.(t, f); for (const w of ds) doorLeaf(t, f, w, col, 0.03, !c.plainLeaves); }} : F; });
  const rear = (w: {n: P2}) => w.n[0] * q.L0.N[0] + w.n[1] * q.L0.N[1] < -0.9, exposed = onFront(lines);
  buildHandBlock(b, {
    src: {...raw, surfacePand: shells.pands, surfaces: shells.surfaces} as never, fronts, wall: c.walls[0], roof: c.roof, ledge: c.ledge, setbackAbove: 99, setbackColour: c.walls[0],
    gridDefaults: {depth: 0.15, edge: 0.07, frame: c.frame},
    wallFor: w => c.walls[nearestRing(rings, w.cx, w.cz)],
    shellWallFor: gableEndsOn(lines, c.roof),
    plain: w => partyWall(w) || (!exposed(w) && !rear(w)) || w.len < 1.0,
  });
}
/** A flat arch of brick over an opening whose head is at `y`, `h` high. */
export function fan(b: BuildingTools, F: FR, s: number, y: number, w: number, col: Col, h = 0.26, out = 0) {
  ribbon(b, F, [[s - w / 2 - 0.08, y - 0.02], [s - w * 0.25, y + 0.09], [s, y + 0.13], [s + w * 0.25, y + 0.09], [s + w / 2 + 0.08, y - 0.02]], h, 0.05, col, out);
}
/** A round or segmental arch of brick, `w` wide between its springers at `y` and `rise` high, `h` deep. */
export function archBand(b: BuildingTools, F: FR, s: number, y: number, w: number, rise: number, col: Col, h = 0.24, d = 0.06, out = 0) {
  ribbon(b, F, Array.from({length: 9}, (_, k): V2 => [s - w / 2 * Math.cos(k * Math.PI / 8), y + rise * Math.sin(k * Math.PI / 8)]), h, d, col, out);
}
/** A white dormer on the roof just behind the cornice: its front `out` m from the wall, a pediment, a round or a flat top, one light or `lights`. */
export function dormer(b: BuildingTools, F: FR, s: number, y: number, w: number, h: number, c: {trim: Col; frame: Col; dark: Col}, o: {round?: boolean; flat?: boolean; deep?: number; out?: number; lights?: number} = {}) {
  const out = o.out ?? -0.3, deep = o.deep ?? 1.3, n = o.lights ?? 1;
  slab(b, F.f, s, y, w, h, deep, c.trim, out - deep);
  if (o.round) poly(b, F.f, s, y + h, Array.from({length: 9}, (_, k): V2 => [w / 2 * 1.06 * Math.cos(k * Math.PI / 8), w * 0.4 * Math.sin(k * Math.PI / 8)]), deep + 0.05, c.trim, out - deep);
  else if (o.flat) slab(b, F.f, s, y + h, w + 0.2, 0.14, deep + 0.15, c.trim, out - deep);
  else poly(b, F.f, s, y + h, [[-w * 0.62, 0], [w * 0.62, 0], [0, w * 0.34]], deep + 0.15, c.trim, out - deep);
  for (let k = 0; k < n; k++) faceWindow(b, F, s + (k - (n - 1) / 2) * (w - 0.24) / n, y + 0.14, (w - 0.24) / n - (n > 1 ? 0.12 : 0.1), h - 0.2, out, {frame: c.frame, dark: c.dark});
}
/**
 * The frame of a shop floor (pui) round a live bay: piers from the pavement to the fascia, the fascia board between `y[0]` and
 * `y[1]`, and the cornice over it up to `y[2]`. The shop itself, its name and its room come from the live layer (`retailBay`).
 */
export function shopFrame(b: BuildingTools, F: FR, y: [number, number, number], piers: [number, number][], c: {pier: Col; fascia: Col; cornice: Col}, o: {x0?: number; x1?: number; proj?: number} = {}) {
  const x0 = o.x0 ?? 0, x1 = o.x1 ?? F.len, p = o.proj ?? 0.32, mid = (x0 + x1) / 2, w = x1 - x0;
  for (const [s, pw] of piers) { slab(b, F.f, s, 0.02, pw + 0.06, 0.45, 0.13, c.pier, 0); slab(b, F.f, s, 0.47, pw, y[0] - 0.47, 0.09, c.pier, 0); }
  slab(b, F.f, mid, y[0], w, y[1] - y[0], 0.1, c.fascia, 0);
  slab(b, F.f, mid, y[1], w, (y[2] - y[1]) * 0.45, p * 0.6, c.cornice, 0); slab(b, F.f, mid, y[1] + (y[2] - y[1]) * 0.45, w, (y[2] - y[1]) * 0.55, p, c.cornice, 0);
}

/** One opening of a front: `w` wide at `s`, between the heights `y`, made by `windowKinds`. */
export const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
/** A live shop bay from `s0` to `s1`; with `sign`, the tenant's name hangs on the front's own fascia between those heights, `out` m from the wall; 'model' = the model letters the name itself. */
export const shopBay = (s0: number, s1: number, y: [number, number], sign?: [number, number] | 'model', out = 0.12): Win =>
  retailBay((s0 + s1) / 2, s1 - s0, y, sign === 'model' ? {signs: {}} : sign ? {signs: {main: {y0: sign[0], y1: sign[1], outM: out}}} : {});
/** Flat brick heads and stone sills over a grid of windows. */
export function headsAndSills(b: BuildingTools, F: FR, cols: number[], w: number, ys: [number, number][], head: Col, sill: Col) {
  for (const s of cols) for (const [y0, y1] of ys) { fan(b, F, s, y1, w, head, 0.24); slab(b, F.f, s, y0 - 0.1, w + 0.12, 0.1, 0.11, sill, 0); }
}
/** A flat painted surround round an opening: jambs and head 10 cm wide, a sill that stands out. */
export function surround(b: BuildingTools, F: FR, s: number, w: number, [y0, y1]: [number, number], col: Col) {
  for (const sg of [-1, 1]) slab(b, F.f, s + sg * (w / 2 + 0.05), y0, 0.1, y1 - y0, 0.05, col, 0);
  slab(b, F.f, s, y1, w + 0.2, 0.1, 0.05, col, 0); slab(b, F.f, s, y0 - 0.12, w + 0.24, 0.12, 0.12, col, 0);
}
/** Straight wall anchors, `h` high, their feet at the listed [s, y]. */
export function wallAnchors(b: BuildingTools, F: FR, at: [number, number][], col: Col, h = 0.6) { for (const [s, y] of at) slab(b, F.f, s, y, 0.05, h, 0.06, col, 0); }
/** An iron rail `h` high, `out` m before the wall: two flat bars and uprights every 17 cm. */
export function ironRail(b: BuildingTools, F: FR, s: number, w: number, y: number, h: number, col: Col, out = 0.12) {
  for (const dy of [0, h]) slab(b, F.f, s, y + dy, w, 0.05, 0.06, col, out);
  const n = Math.max(2, Math.round(w / 0.17));
  for (let k = 0; k <= n; k++) slab(b, F.f, s - w / 2 + k * w / n, y, 0.03, h, 0.04, col, out + 0.01);
}
/** A row of `n` flat lights over a shop or in a window's top, each in its own frame. */
export function lightRow(b: BuildingTools, F: FR, s0: number, s1: number, y0: number, y1: number, n: number, c: {frame: Col; light: Col}, out = 0) {
  const w = (s1 - s0) / n;
  for (let k = 0; k < n; k++) { slab(b, F.f, s0 + (k + 0.5) * w, y0, w - 0.03, y1 - y0, 0.05, c.frame, out); slab(b, F.f, s0 + (k + 0.5) * w, y0 + 0.06, w - 0.16, y1 - y0 - 0.12, 0.1, c.light, out); }
}
/** A shell in a round arch: the arch's stone field, a rim and ribs that spread from its foot. */
export function shellArch(b: BuildingTools, F: FR, s: number, y: number, r: number, c: {field: Col; rib: Col}, out = 0) {
  const arc = (q: number): V2[] => Array.from({length: 9}, (_, k): V2 => [q * Math.cos(k * Math.PI / 8), q * Math.sin(k * Math.PI / 8)]);
  poly(b, F.f, s, y, arc(r), 0.06, c.field, out); archBand(b, F, s, y, 2 * r, r, c.rib, 0.1, 0.14, out);
  for (let k = 1; k < 6; k++) { const a = k * Math.PI / 6, u: V2 = [Math.cos(a), Math.sin(a)]; poly(b, F.f, s, y, ccw([[u[0] * 0.12 - u[1] * 0.015, u[1] * 0.12 + u[0] * 0.015], [u[0] * 0.12 + u[1] * 0.015, u[1] * 0.12 - u[0] * 0.015], [u[0] * r * 0.93 + u[1] * 0.05, u[1] * r * 0.93 - u[0] * 0.05], [u[0] * r * 0.93 - u[1] * 0.05, u[1] * r * 0.93 + u[0] * 0.05]]), 0.11, c.rib, out); }
}
/** A small carved leaf standing on `y` over a window head. */
export const leafOver = (b: BuildingTools, F: FR, s: number, y: number, col: Col) => poly(b, F.f, s, y, [[-0.05, 0], [0.05, 0], [0.13, 0.08], [0.1, 0.18], [0.17, 0.26], [0.06, 0.32], [0, 0.42], [-0.06, 0.32], [-0.17, 0.26], [-0.1, 0.18], [-0.13, 0.08]], 0.1, col, 0);
