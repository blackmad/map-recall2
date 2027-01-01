import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {buildHandBlock, longBand, type BlockOpts, type Front, type P2} from './hand-block-kit';
import {line, type Line} from './canal-monument-row-kit';

/**
 * Canal buildings, alone or in a row, under a hipped, mansard, saddle or gable roof (Nieuwe Herengracht 14, 18 and 20, 2026-12-23): each body is a
 * rectangle in metres along (`s`) and before (`d`) the front line, with a roof that steps inwards level by level. Its four walls
 * are straight, so measured fronts can be cut into every side; 3DBAG's own walls jog 10 cm at each pilaster.
 */
type V2 = [number, number];
export type HipBox = {
  /** the left and right wall, and the front and rear wall (rear the smaller number) */
  s: V2; d: V2;
  /**
   * the walls' top, then every roof corner line above it: its height and how far it lies inside each wall [front, right, rear, left].
   * A line at an earlier line's place is an upright wall (the court of number 18). The last line is closed with a flat deck.
   */
  levels: {y: number; in: [number, number, number, number]}[];
};
type Surf = {type: string; rings: number[][][]};
/** The walls and roof faces of `boxes`, closed but for their floors, every face turned outwards. */
export function hipBoxes(P: (s: number, d: number) => P2, boxes: HipBox[]): {surfaces: Surf[]; pands: number[]; rings: number[][][]} {
  const surfaces: Surf[] = [], pands: number[] = [], rings: number[][][] = [], r3 = (v: number) => Math.round(v * 1000) / 1000;
  boxes.forEach((B, i) => {
    const corners = (y: number, [f, r, k, l]: [number, number, number, number]) => ([[B.s[0] + l, B.d[0] - f], [B.s[1] - r, B.d[0] - f], [B.s[1] - r, B.d[1] + k], [B.s[0] + l, B.d[1] + k]] as V2[]).map(([s, d]) => { const p = P(s, d); return [r3(p[0]), y, r3(p[1])]; });
    const add = (ring: number[][], type: string) => {
      const open = ring.filter((p, k) => { const n = ring[(k + 1) % ring.length]; return Math.hypot(p[0] - n[0], p[1] - n[1], p[2] - n[2]) > 0.004; });
      let nx = 0, ny = 0, nz = 0; open.forEach((p, k) => { const q = open[(k + 1) % open.length]; nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]); });
      if (open.length >= 3 && Math.hypot(nx, ny, nz) > 0.002) { surfaces.push({type, rings: [open]}); pands.push(i); }
    };
    const lines = [corners(0, B.levels[0].in), ...B.levels.map(v => corners(v.y, v.in))];
    for (let k = 0; k + 1 < lines.length; k++) for (let e = 0; e < 4; e++) {
      const [a, b] = [lines[k], lines[k + 1]], n = (e + 1) % 4, upright = Math.hypot(a[e][0] - b[e][0], a[e][2] - b[e][2]) < 0.004;
      add([a[e], a[n], b[n], b[e]], upright ? 'WallSurface' : 'RoofSurface');
    }
    add(lines[lines.length - 1], 'RoofSurface');
    rings.push(lines[0].map(p => [p[0], p[2]]));
  });
  return {surfaces, pands, rings};
}
/** Upright bodies under flat roofs from outlines [x, z] that run along the front from the left, then round the back: for a rounded or chamfered corner. */
export function prisms(bodies: {ring: P2[]; y: number}[]): ReturnType<typeof hipBoxes> {
  const surfaces: Surf[] = [], pands: number[] = [];
  bodies.forEach(({ring, y}, i) => {
    ring.forEach((p, k) => { const q = ring[(k + 1) % ring.length]; surfaces.push({type: 'WallSurface', rings: [[[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], y, q[1]], [p[0], y, p[1]]]]}); });
    surfaces.push({type: 'RoofSurface', rings: [ring.map(p => [p[0], y, p[1]])]}); for (let k = 0; k <= ring.length; k++) pands.push(i);
  });
  return {surfaces, pands, rings: bodies.map(v => v.ring.map(p => [p[0], p[1]]))};
}
/** One prism with a hipped roof, for a chamfered corner house: above `eaves` every edge leans in by `in[k]` m (0 at a party wall) up to a flat deck at `top`. */
export function hippedPrism(ring: P2[], eaves: number, top: number, inset: number[]): ReturnType<typeof hipBoxes> {
  const n = ring.length, area = ring.reduce((v, p, k) => { const q = ring[(k + 1) % n]; return v + p[0] * q[1] - q[0] * p[1]; }, 0), turn = Math.sign(area);
  const edges = ring.map((p, k) => { const q = ring[(k + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u: P2 = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return {u, o: [p[0] - turn * u[1] * inset[k], p[1] + turn * u[0] * inset[k]] as P2}; });
  const deck = edges.map((e, k): P2 => { const d = edges[(k + n - 1) % n], c = d.u[0] * e.u[1] - d.u[1] * e.u[0], t = ((e.o[0] - d.o[0]) * e.u[1] - (e.o[1] - d.o[1]) * e.u[0]) / c; return [d.o[0] + d.u[0] * t, d.o[1] + d.u[1] * t]; });
  const shell = prisms([{ring, y: eaves}]); shell.surfaces.pop(); shell.pands.pop();
  for (let k = 0; k < n; k++) { const m = (k + 1) % n; shell.surfaces.push({type: inset[k] ? 'RoofSurface' : 'WallSurface', rings: [[[ring[k][0], eaves, ring[k][1]], [ring[m][0], eaves, ring[m][1]], [deck[m][0], top, deck[m][1]], [deck[k][0], top, deck[k][1]]]]}); shell.pands.push(0); }
  shell.surfaces.push({type: 'RoofSurface', rings: [deck.map(p => [p[0], top, p[1]])]}); shell.pands.push(0);
  return shell;
}
/** Several shells as one, in order: rows with a corner house, or with a house on the street round the corner. */
export function joinShells(...shells: ReturnType<typeof hipBoxes>[]): ReturnType<typeof hipBoxes> {
  let n = 0; const out: ReturnType<typeof hipBoxes> = {surfaces: [], pands: [], rings: []};
  for (const v of shells) { out.surfaces.push(...v.surfaces); out.pands.push(...v.pands.map(p => p + n)); out.rings.push(...v.rings); n += v.rings.length; }
  return out;
}
/** A box's four walls as front lines, each from the left as seen from outside: front, right, rear, left. */
export const sides = (P: (s: number, d: number) => P2, {s, d}: HipBox): [Line, Line, Line, Line] => [line(P(s[0], d[0]), P(s[1], d[0])), line(P(s[1], d[0]), P(s[1], d[1])), line(P(s[1], d[1]), P(s[0], d[1])), line(P(s[0], d[1]), P(s[0], d[0]))];
/** Whether a ring holds a point (x, z). */
const holds = (r: number[][], x: number, z: number) => r.reduce((inside, p, k) => { const q = r[(k + 1) % r.length]; return p[1] > z !== q[1] > z && x < p[0] + (z - p[1]) / (q[1] - p[1]) * (q[0] - p[0]) ? !inside : inside; }, false);
/** Roof lines of a row house: a saddle with its ridge along the street, `run` m behind both walls (a flat strip between when the house is deeper). */
export const saddle = (eaves: number, ridge: number, run: number): HipBox['levels'] => [{y: eaves, in: [0, 0, 0, 0]}, {y: ridge, in: [run, 0, run, 0]}];
/** Roof lines of a house `w` wide behind its own gable: the walls stop at the gable's foot, 45 cm of ledge carries it, the ridge runs back. */
export const behindGable = (foot: number, ridge: number, w: number): HipBox['levels'] => [{y: foot, in: [0, 0, 0, 0]}, {y: foot, in: [0.45, 0, 0, 0]}, {y: ridge, in: [0.45, w / 2, 0, w / 2]}];
/** `walls` and `roofs` give each box its own colours, for a row of houses. Raises the boxes with the measured fronts cut in; the other walls take the inferred window grid unless `plain` says no. */
export function raiseBoxes(b: BuildingTools, raw: object, shell: ReturnType<typeof hipBoxes>, fronts: Front[], c: {wall: Col; roof: Col; ledge: Col; frame: Col; walls?: Col[]; roofs?: Col[]}, plain: BlockOpts['plain'] = () => false) {
  for (const F of fronts) for (const sg of F.segs) sg.wins = sg.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {src: {...raw, nativeRing: shell.rings[0], nativeRings: shell.rings, surfaces: shell.surfaces, surfacePand: shell.pands} as never, fronts, wall: c.wall, roof: c.roof, ledge: c.ledge, setbackAbove: 99, setbackColour: c.wall, gridDefaults: {depth: 0.15, edge: 0.07, frame: c.frame}, plain,
    ...(c.roofs ? {roofFor: (q: {rings: number[][][]}) => { const r = q.rings[0], m = [0, 2].map(k => r.reduce((v, p) => v + p[k], 0) / r.length); return c.roofs![Math.max(0, shell.rings.findIndex(g => holds(g, m[0], m[1])))]; }} : {}),
    ...(c.walls ? {wallFor: (w: {n: P2; cx: number; cz: number}) => c.walls![Math.max(0, shell.rings.findIndex(r => holds(r, w.cx - w.n[0] * 0.2, w.cz - w.n[1] * 0.2)))]} : {})});
}
/** An eaves cornice between `y0` and `y1`: a moulding, a plain frieze and a crown `proj` m out, run `over` m past both ends to close a corner. */
export function eaves(b: BuildingTools, F: FR, y0: number, y1: number, proj: number, col: Col, over = 0) {
  const h = y1 - y0, t0 = -over, t1 = F.len + over;
  longBand(b, F, Math.min(0, t0 / 4), F.len + over / 4, y0, y0 + h * 0.12, 0.11, col); longBand(b, F, Math.min(0, t0 / 8), F.len + over / 8, y0 + h * 0.12, y0 + h * 0.62, 0.06, col);
  longBand(b, F, t0 * 0.6, F.len + over * 0.6, y0 + h * 0.62, y0 + h * 0.8, proj * 0.6, col); longBand(b, F, t0, t1, y0 + h * 0.8, y1, proj, col);
}
/** A chimney centred `back` m behind the front, from inside the roof at `y0` up to `y1`, a stone cap and, with `pot`, a pointed cowl on it. */
export function chimney(b: BuildingTools, F: FR, s: number, back: number, y: V2, w: number, deep: number, c: {brick: Col; cap: Col}, pot = 0) {
  slab(b, F.f, s, y[0], w, y[1] - y[0], deep, c.brick, -back - deep / 2);
  slab(b, F.f, s, y[1], w + 0.24, 0.16, deep + 0.24, c.cap, -back - deep / 2 - 0.12); slab(b, F.f, s, y[1] + 0.16, w + 0.36, 0.14, deep + 0.36, c.cap, -back - deep / 2 - 0.18);
  if (pot) { slab(b, F.f, s, y[1] + 0.3, w * 0.42, pot * 0.7, w * 0.42, c.brick, -back - w * 0.21); poly(b, F.f, s, y[1] + 0.3 + pot * 0.7, [[-w * 0.3, 0], [w * 0.3, 0], [0, pot * 0.35]], w * 0.42, c.cap, -back - w * 0.21); }
}
/** Rusticated corner or pilaster strip: blocks `h` high with a groove between them, `d` m out, over a backing 5 cm less deep. */
export function rusticated(b: BuildingTools, F: FR, s: number, w: number, [y0, y1]: V2, h: number, d: number, col: Col, joint: Col = col) {
  const n = Math.max(1, Math.round((y1 - y0) / h)), p = (y1 - y0) / n;
  slab(b, F.f, s, y0, w - 0.02, y1 - y0, d - 0.045, joint, 0);
  for (let k = 0; k < n; k++) slab(b, F.f, s, y0 + p * k, w, p - 0.06, d, col, 0);
}
/** Stairs up to a landing from both sides, iron rails, and a dark cellar door under the landing. */
export function doubleStoop(b: BuildingTools, F: FR, s: number, y: number, w: number, c: {stone: Col; rail: Col; dark: Col}, o: {deep?: number; going?: number; cellar?: number} = {}) {
  const deep = o.deep ?? 1.25, going = o.going ?? 0.3, n = Math.max(2, Math.round(y / 0.2)), rise = y / n, run = going * (n - 1);
  slab(b, F.f, s, 0, w, y - 0.14, deep, c.stone, 0); slab(b, F.f, s, y - 0.14, w + 0.06, 0.14, deep + 0.08, c.stone, 0);
  if (o.cellar) slab(b, F.f, s, 0.05, o.cellar, y - 0.42, 0.05, c.dark, deep);
  for (const sg of [-1, 1]) {
    for (let k = 1; k < n; k++) slab(b, F.f, s + sg * (w / 2 + going * (k - 0.5)), 0, going, y - rise * k, deep - 0.05, c.stone, 0);
    const a: V2 = [s + sg * (w / 2 - 0.05), y], e: V2 = [s + sg * (w / 2 + run - 0.1), rise];
    for (const [t, f] of [a, e, [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2] as V2]) slab(b, F.f, t, f, 0.06, 0.95, 0.06, c.rail, deep - 0.13);
    for (const up of [0.45, 0.9]) { const q: V2[] = [[a[0], a[1] + up], [e[0], e[1] + up], [e[0], e[1] + up + 0.06], [a[0], a[1] + up + 0.06]]; poly(b, F.f, 0, 0, sg > 0 ? q : q.slice().reverse(), 0.05, c.rail, deep - 0.125); }
  }
}
/** Glazing bars before a dormer's light (`dormer` of quay-row-kit draws one dark pane): `cols` by `rows` panes. */
export function dormerBars(b: BuildingTools, F: FR, s: number, y: number, w: number, h: number, out: number, cols: number, rows: number, col: Col) {
  const iw = w - 0.34, ih = h - 0.36, y0 = y + 0.22;
  for (let k = 1; k < cols; k++) slab(b, F.f, s - iw / 2 + k * iw / cols, y0, 0.05, ih, 0.04, col, out + 0.1);
  for (let k = 1; k < rows; k++) slab(b, F.f, s, y0 + k * ih / rows - 0.02, iw, 0.05, 0.045, col, out + 0.1);
}
/** A rounded lump of carving: an ellipse `rx` by `ry` about (s, y), `d` m thick. */
export const lump = (b: BuildingTools, F: FR, s: number, y: number, rx: number, ry: number, d: number, col: Col, out = 0, turn = 0) => poly(b, F.f, s, y, Array.from({length: 10}, (_, k): V2 => { const a = k * Math.PI / 5, x = rx * Math.cos(a), z = ry * Math.sin(a); return [x * Math.cos(turn) - z * Math.sin(turn), x * Math.sin(turn) + z * Math.cos(turn)]; }), d, col, out);
