import type {BuildingTools} from './cultural-builders';
import type {Col, FR, OpenOpts} from './modern-front-kit';
import {poly, ringSlab, slab} from './nearbar-kit';
import {buildHandBlock, drawHoistBeam, longBand, type Front, type Win} from './hand-block-kit';
import {houseShells, isParty, type HouseShell} from './canal-ensemble-kit';
import {along, faceWindow, front, gableEndsOn, nearestRing, onFront, proud, windowKinds, type Line} from './canal-monument-row-kit';
import {bellGable, gableFace, gableSeat, scrollNeckGable, type GableLight} from './canal-gables';
import {clipRing, lumps, stoop} from './canal-front-kit';
import type {NeckGableSpec} from './neck-gable';

/**
 * A row of canal houses, one entry a house: the numbers read off its street photo (`front-photo.ts --street`, one grid per front)
 * and the finished parts it wears. The row does what every builder did by hand: the shell of each house, the seat a gable stands
 * on, windows whole across a neighbour's roof corner, party walls plain. Metres from the front's left end (seen from the street)
 * and from the pavement. Written for the Singel flower-market row (2026-12-22); no Node imports.
 */
type GableOutline = Omit<NeckGableSpec, 'thick' | 'x0' | 'x1'> & {/** the gable covers only this part of the front (default all of it) */ x0?: number; x1?: number};
export type HouseGable = GableOutline & {
  /** the brick of the wall below ends here, under the sill of the lowest light (default 5 cm under the shoulder) */ footY?: number;
  /** a hoist beam at this height */ hoist?: number;
} & ({bell: Omit<Parameters<typeof bellGable>[4], 'brick' | 'stone' | 'flush' | 'footY'>} | {neck: Omit<Parameters<typeof scrollNeckGable>[4], 'brick' | 'stone' | 'flush' | 'footY'>}
  | {/** a crowstep gable: each step's half width and top, from the widest up; `coping` the height of its cap stones */ step: {steps: [number, number][]; /** the steps are points of one swept outline instead: the plain bell of a small house */ swept?: boolean; coping?: number; lights?: {s: number; w: number; y: [number, number]}[]; /** lights cut through the gable, their glass set back */ cut?: GableLight[]}});
export type CanalHouse = {
  /** index of the house's outline in the footprints file; a second front of one outline names it again, with `shell: null` */ k: number;
  tag: string; at: Line; wall: Col;
  /** what the ground storey is made of, up to this height */ pui?: [number, Col];
  /** or the whole front in layers, from the pavement up: each one's top and its colour (`wall` above the last): an attic storey over the lijst */ layers?: [number, Col][];
  wins: Win[];
  shell: Partial<HouseShell> & {ridge: number; eaves?: number; depth?: number} | null;
  /** a gabled house; without it `cornice` */ gable?: HouseGable;
  cornice?: CorniceSpec;
  /** its own roof tiles, where they differ from the row's */ roof?: Col;
  extra?: (b: BuildingTools, F: FR) => void;
};
export type CorniceSpec = {
  /** foot of the frieze, foot of the crown, top */ y: [number, number, number]; proj?: number; colour?: Col; t?: [number, number];
  /** a dentil course under the crown, one tooth every so many metres */ dentils?: number;
  /** brackets from the frieze's foot to the crown, at these places */ consoles?: number[];
};
/** A canal house's lijst: architrave, frieze, dentils or brackets, and a crown in two steps. */
export function lijst(b: BuildingTools, F: FR, c: CorniceSpec, stone: Col) {
  const [y0, y1, y2] = c.y, col = c.colour ?? stone, proj = c.proj ?? 0.5, [t0, t1] = c.t ?? [0, F.len], h = y2 - y1;
  longBand(b, F, t0, t1, y0, y0 + 0.14, 0.12, col);
  longBand(b, F, t0, t1, y0 + 0.14, y1, 0.06, col);
  if (c.dentils) { const n = Math.max(2, Math.round((t1 - t0) / c.dentils)), p = (t1 - t0) / n; for (let k = 0; k < n; k++) slab(b, F.f, t0 + p * (k + 0.5), y1 - 0.17, p * 0.55, 0.17, 0.2, col, 0); }
  for (const s of c.consoles ?? []) { slab(b, F.f, s, y0 + 0.18, 0.17, y1 - y0 - 0.18, 0.2, col, 0); slab(b, F.f, s, y1 - 0.3, 0.17, 0.3, proj * 0.6, col, 0); }
  longBand(b, F, t0, t1, y1, y1 + h * 0.4, proj * 0.66, col);
  longBand(b, F, t0, t1, y1 + h * 0.4, y2, proj, col);
}
/** Two or more classical posts of a pui with their little capitals, from the pavement to `top`. */
export function puiPosts(b: BuildingTools, F: FR, at: [number, number][], y0: number, top: number, col: Col, d = 0.14) {
  for (const [s, w] of at) { slab(b, F.f, s, y0, w, top - y0, d, col, 0); slab(b, F.f, s, top - 0.16, w + 0.08, 0.16, d + 0.05, col, 0); slab(b, F.f, s, y0, w + 0.05, 0.22, d + 0.03, col, 0); }
}
/** Curled wall anchors (sierankers), small dark crosses on the piers. */
export function anchors(b: BuildingTools, F: FR, at: [number, number][], col: Col) {
  for (const [s, y] of at) { slab(b, F.f, s, y - 0.2, 0.05, 0.4, 0.05, col, 0); slab(b, F.f, s, y - 0.03, 0.2, 0.05, 0.06, col, 0); }
}
/** A low iron rail before a window: top and bottom bar and uprights; `rings` puts a row of circles under the top bar. */
export function windowRail(b: BuildingTools, F: FR, s: number, w: number, y0: number, h: number, col: Col, o: {out?: number; bars?: number; rings?: boolean} = {}) {
  const out = o.out ?? 0.16, n = o.bars ?? Math.round(w / 0.16);
  for (const y of [y0, y0 + h]) slab(b, F.f, s, y, w, 0.035, 0.035, col, out);
  for (const e of [-1, 1]) for (const y of [y0, y0 + h]) slab(b, F.f, s + e * (w / 2 - 0.02), y, 0.035, 0.035, out, col, 0);
  for (let k = 0; k <= n; k++) slab(b, F.f, s - w / 2 + 0.02 + (w - 0.04) * k / n, y0, 0.022, h, 0.022, col, out + 0.006);
  if (o.rings) for (let k = 0; k < Math.round(w / 0.2); k++) ringSlab(b, F.f, s - w / 2 + 0.1 + 0.2 * k, y0 + 0.12, 0.05, 0.075, 0.02, col, out + 0.01, 8);
}

/** A raking bracket under a balcony or oriel, its top at `y`: three steps running out from the wall. */
function bracket(b: BuildingTools, F: FR, s: number, y: number, h: number, d: number, col: Col) {
  for (let k = 0; k < 3; k++) slab(b, F.f, s, y - h * (k + 1) / 3, 0.13, h / 3, d * (1 - k / 3), col, 0);
}
/** One balcony: a canted slab on a moulded foot, its rail round three sides. `d` how far it stands out. */
export function cantedBalcony(b: BuildingTools, F: FR, s: number, w: number, y: number, d: number, c: {slab: Col; rail: Col}, o: {foot?: number; h?: number; bars?: number} = {}) {
  const foot = o.foot ?? 0.35, h = o.h ?? 0.9, cut = Math.min(0.45, d * 0.6);
  slab(b, F.f, s, y - 0.14, w, 0.14, d - cut, c.slab, 0); slab(b, F.f, s, y - 0.14, w - 2 * cut, 0.14, cut, c.slab, d - cut);
  slab(b, F.f, s, y - 0.24, w - cut, 0.1, d * 0.7, c.slab, 0); for (const e of [-1, 1]) bracket(b, F, s + e * (w / 2 - cut - 0.1), y - 0.24, foot, d * 0.75, c.slab);
  windowRail(b, F, s, w - 2 * cut, y + 0.06, h - 0.1, c.rail, {out: d - 0.08, bars: o.bars ?? Math.round((w - 2 * cut) / 0.16)});
  for (const e of [-1, 1]) { const n = Math.max(2, Math.round(d / 0.2)); for (let k = 0; k < n; k++) slab(b, F.f, s + e * (w / 2 - 0.04 - (k > n - 3 ? cut * (k - n + 3) / 3 : 0)), y, 0.022, h, 0.022, c.rail, 0.03 + (d - 0.14) * k / n); slab(b, F.f, s + e * (w / 2 - 0.04), y + h - 0.04, 0.035, 0.035, d - cut, c.rail, 0); }
}
/** A wooden oriel over one storey: a foot, a panelled breast, `n` lights between posts, a lid. */
export function oriel(b: BuildingTools, F: FR, s: number, w: number, y: [number, number], d: number, c: {wood: Col; frame: Col; dark: Col}, o: {breast?: number; n?: number; foot?: number} = {}) {
  const breast = o.breast ?? 0.7, n = o.n ?? 3, foot = o.foot ?? 0.5, y0 = y[0] - breast, p = w / n;
  slab(b, F.f, s, y0 - 0.12, w - 0.16, 0.12, d - 0.1, c.wood, 0); for (const e of [-1, 1]) bracket(b, F, s + e * (w / 2 - 0.35), y0 - 0.12, foot, d * 0.75, c.wood);
  slab(b, F.f, s, y0, w, breast, d, c.wood, 0); slab(b, F.f, s, y[0], w - 0.12, y[1] - y[0], d - 0.08, c.dark, 0);
  for (let k = 0; k <= n; k++) slab(b, F.f, s - w / 2 + 0.05 + (w - 0.1) * k / n, y[0], 0.1, y[1] - y[0], d, c.frame, 0);
  if (n > 1) for (let k = 0; k < n; k++) slab(b, F.f, s - w / 2 + p * (k + 0.5), y[0] + (y[1] - y[0]) * 0.7, p - 0.1, 0.06, d - 0.03, c.frame, 0);
  slab(b, F.f, s, y[1], w + 0.16, 0.16, d + 0.1, c.wood, 0);
}
/** A round-headed opening drawn on the wall: the dark mouth and its ring of stone or brick, `r` its half width, springing at `y`. */
export function archMouth(b: BuildingTools, F: FR, s: number, y0: number, y: number, r: number, c: {ring: Col; dark: Col}, o: {band?: number; out?: number} = {}) {
  const band = o.band ?? 0.2, out = o.out ?? 0.07, half = (q: number, n = 12) => Array.from({length: n + 1}, (_, i): [number, number] => [q * Math.cos(Math.PI * i / n), q * Math.sin(Math.PI * i / n)]);
  poly(b, F.f, s, y, [[r, y0 - y], ...half(r), [-r, y0 - y]], 0.04, c.dark, 0);
  poly(b, F.f, s, y, [...half(r + band), ...half(r).reverse()], out, c.ring, 0);
}

/** The white edging that follows a swept gable's sides, `side` from the shoulder to the neck's top, half widths off the axis `m`. */
export function sweptEdge(t: BuildingTools, f: FR, m: number, side: [number, number][], col: Col) {
  for (const e of [-1, 1]) for (let k = 0; k < side.length - 1; k++) {
    const [x, y] = side[k], [u, v] = side[k + 1], l = Math.hypot(u - x, v - y), nx = (v - y) / l * 0.1, ny = (x - u) / l * 0.1, q: [number, number][] = [[e * x, y], [e * (x + nx), y + ny], [e * (u + nx), v + ny], [e * u, v]];
    poly(t, f.f, m, 0, e > 0 ? q : q.reverse(), 0.53, col, -0.46);
  }
}

/** The door of a canal house in its white frame: posts, an entablature in two steps, the ring in its light, a stoop. */
export function framedDoor(t: BuildingTools, f: FR, s: number, w: number, foot: number, top: number, side: -1 | 1, c: {stone: Col; hard: Col; iron: Col}, ring?: number) {
  puiPosts(t, f, [[s - w / 2 - 0.14, 0.24], [s + w / 2 + 0.14, 0.24]], foot - 0.05, top, c.stone, 0.14); longBand(t, f, Math.max(0, s - w / 2 - 0.3), s + w / 2 + 0.3, top, top + 0.18, 0.2, c.stone); longBand(t, f, Math.max(0, s - w / 2 - 0.38), s + w / 2 + 0.38, top + 0.18, top + 0.32, 0.36, c.stone);
  if (ring) ringSlab(t, f.f, s, ring, 0.27, 0.33, 0.04, c.iron, -0.14);
  stoop(t, f.f, {t0: Math.max(0.05, s - w / 2 - 0.35), t1: s + w / 2 + 0.35, top: foot - 0.1, depth: 1.15, flights: [{t: side > 0 ? s + w / 2 + 0.35 : s - w / 2 - 0.35, dir: side, n: 6}], stone: c.hard, rail: c.iron});
}

type Surface = {type: string; rings: number[][][]};
export type RowSource = {surfaces: Surface[]; nativeRings: number[][][]; surfacePand: number[]};
/** A solid box standing on the front's line, front face `out` m out and `depth` deep, with its lights cut in and the glass set back: a dormer, a loft window, an attic. */
export function litBox(b: BuildingTools, F: FR, [s0, s1]: [number, number], [y0, y1]: [number, number], out: number, depth: number, c: {wall: Col; frame: Col}, lights: GableLight[]) {
  gableFace(b, proud(F.f, out), [[s0, y0], [s1, y0], [s1, y1], [s0, y1]], depth, c.wall, 0, lights, c.frame);
}

/** A crowstep gable in one outline, cap stones on its steps, its lights on the face. */
function stepGable(b: BuildingTools, F: FR, brick: Col, axis: number, foot: number, g: Extract<HouseGable, {step: unknown}>['step'], c: {stone: Col; dark: Col; frame?: Col}) {
  const right = g.swept ? [[g.steps[0][0], foot], ...g.steps] as [number, number][] : g.steps.flatMap(([w, y], i): [number, number][] => [[w, i ? g.steps[i - 1][1] : foot], [w, y]]), cap = g.coping ?? 0.12;
  const outline = [...right, ...[...right].reverse().map(([x, y]): [number, number] => [-x, y])];
  if (g.cut) gableFace(b, F.f, outline.map(([x, y]): [number, number] => [x + axis, y]), 0.45, brick, 0, g.cut, c.frame ?? c.stone); else poly(b, F.f, axis, 0, outline, 0.45, brick, -0.45);
  g.steps.forEach(([w, y], i) => {
    const next = g.steps[i + 1]?.[0];
    if (next === undefined) slab(b, F.f, axis, y, 2 * w + 0.12, cap, 0.57, c.stone, -0.51);
    else if (!g.swept) for (const e of [-1, 1]) slab(b, F.f, axis + e * (w + next + 0.06) / 2, y, w - next + 0.06, cap, 0.57, c.stone, -0.51);
  });
  for (const l of g.lights ?? []) faceWindow(b, F, l.s, l.y[0], l.w, l.y[1] - l.y[0], 0, {frame: c.frame ?? c.stone, dark: c.dark});
}
/**
 * Readings off one photo's metre grid as metres on the front: `ds` along it and `dy` up, where the grid stands off the house (a boat's
 * camera height drifts, a car stands nearer than published). `g.p` is one storey's window, foot and head.
 */
export const photoGrid = (ds: number, dy: number) => {
  const r = (v: number) => Math.round(v * 100) / 100;
  return {s: (v: number) => r(v + ds), y: (v: number) => Math.max(0.06, r(v + dy)), p: (a: number, z: number): [number, number] => [Math.max(0.06, r(a + dy)), r(z + dy)], ss: (...v: number[]) => v.map(x => r(x + ds))};
};
/** An oval light in its carved cartouche, as beside the attic window of a neck gable. */
export function ovalLight(b: BuildingTools, F: FR, s: number, y: number, c: {stone: Col; dark: Col}, h = 0.8, proud = 0.02) {
  const w = h * 0.68;
  poly(b, F.f, s, y, [[-0.36, -0.5], [0.36, -0.5], [0.5, -0.3], [0.42, 0], [0.5, 0.32], [0.3, 0.5], [-0.3, 0.5], [-0.5, 0.32], [-0.42, 0], [-0.5, -0.3]].map(([x, v]): [number, number] => [x * w, v * h]), 0.07, c.stone, 0);
  poly(b, F.f, s, y, Array.from({length: 14}, (_, i): [number, number] => [0.23 * w * Math.cos(Math.PI * i / 7), 0.27 * h * Math.sin(Math.PI * i / 7)]), proud, c.dark, 0.07);
  ringSlab(b, F.f, s, y - 0.42 * h, 0.04, 0.08, 0.04, c.stone, 0.07, 8);
}
/** The gable that stands on a house's cut-down front. */
function standGable(b: BuildingTools, F: FR, h: CanalHouse, g: HouseGable, c: {stone: Col; dark: Col; frame?: Col}) {
  const spec = {x0: g.x0 ?? 0.02, x1: g.x1 ?? F.len - 0.02, thick: 0.45, axis: g.axis, neckHalf: g.neckHalf, shoulderY: g.shoulderY, clawTopY: g.clawTopY, corniceY: g.corniceY, corniceH: g.corniceH, corniceHalf: g.corniceHalf, apexY: g.apexY, crown: g.crown};
  const dress = {flush: true, brick: h.wall, stone: c.stone, footY: g.footY ?? g.shoulderY - 0.05};
  if ('bell' in g) bellGable(b, F.f, spec, {...dress, ...g.bell}); else if ('step' in g) stepGable(b, F, h.wall, g.axis, dress.footY, g.step, c); else scrollNeckGable(b, F.f, spec, {...dress, ...g.neck});
  if (g.hoist !== undefined) drawHoistBeam(b, F, g.axis, g.hoist, {c: c.stone, hookC: c.dark, hood: {}, hook: {}});
}
/**
 * The tools with the backs of applied parts left off: a triangle that faces into the wall, on or behind the front's plane (to 35 cm) and no higher than
 * `top`, is never seen; `but`: colours left whole (the audits read a window's own parts). A slab is a whole box, so a front of pilasters and bands carried a second brick wall, back to front, behind its own.
 */
export function withoutBacks(b: BuildingTools, F: FR, top: number, but: Col[] = []): BuildingTools {
  const {origin: O, tangent: U, n: N} = F.f;
  return {...b, add: (g, ...rest) => {
    if (rest.length > 1 || but.includes(rest[0] as Col)) return b.add(g, ...rest);
    const p = g.getAttribute('position'), idx = g.getIndex(), n = idx ? idx.count : p.count, keep: number[] = [];
    const local = (i: number) => { const x = p.getX(i) - O[0], z = p.getZ(i) - O[1]; return [x * U[0] + z * U[1], p.getY(i), x * N[0] + z * N[1]]; };
    for (let k = 0; k < n; k += 3) {
      const t = [k, k + 1, k + 2].map(q => (idx ? idx.getX(q) : q)), v = t.map(local);
      const flat = Math.max(...v.map(q => q[2])) - Math.min(...v.map(q => q[2])) < 1e-3;
      const buried = flat && v.every(q => q[2] < 0.015 && q[2] > -0.35 && q[1] < top && q[0] > -0.01 && q[0] < F.len + 0.01);
      const w = t.map(i => [p.getX(i), p.getY(i), p.getZ(i)]);
      const a = w[1].map((q, i) => q - w[0][i]), c = w[2].map((q, i) => q - w[0][i]), nx = a[1] * c[2] - a[2] * c[1], nz = a[0] * c[1] - a[1] * c[0];
      if (buried && nx * N[0] + nz * N[1] < 0) continue;
      keep.push(...t);
    }
    if (!keep.length) return;
    if (keep.length < n) g.setIndex(keep);
    b.add(g, ...rest);
  }};
}

/** Builds the row. `street`: the line most fronts share. */
export function canalRow(b: BuildingTools, source: RowSource, houses: CanalHouse[],
  c: {stone: Col; frame: Col; dark: Col; roof: Col}) {
  const rings = source.nativeRings;
  const feet = source.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const shell: Record<number, HouseShell> = {};
  houses.forEach((h, i) => {
    if (!h.shell) return;
    const g = h.gable, foot = g ? g.footY ?? g.shoulderY - 0.05 : 0;
    // neighbours' depths differ by a few centimetres: two party walls of one length would lie in one plane
    shell[h.k] = {depth: 11 + (i % 3) * 0.2, eaves: g ? g.shoulderY : h.cornice?.y[2] ?? 0, street: {a: h.at.A, n: h.at.N}, jog: {a: h.at.A, n: h.at.N},
      ...(g ? {across: true, acrossOnFront: true, steps: [gableSeat(along(h.at, -0.3), along(h.at, h.at.L + 0.3), foot)]} : {}), ...h.shell};
  });
  const shells = houseShells(feet, source.surfacePand, rings, {a: houses[0].at.A, n: houses[0].at.N}, shell), partyWall = isParty(shells.party);
  const fronts: Front[] = houses.map(h => ({...front(h.tag, h.at, [...(h.layers ?? (h.pui ? [h.pui] : [])), [99, h.wall]], h.wins.map(w => ({...w, across: true})), (tools, F) => {
    const t = withoutBacks(tools, F, Math.max(0, h.cornice?.y[0] ?? 0, h.gable ? h.gable.footY ?? 0 : h.shell?.eaves ?? 0, ...h.wins.map(w => w.y[1])), [c.dark, c.frame, 'glass']);
    if (h.cornice) lijst(t, F, h.cornice, c.stone);
    if (h.gable) standGable(t, F, h, h.gable, c);
    h.extra?.(t, F);
  }), joinSplit: true}));
  const lines = houses.map(h => h.at), exposed = onFront(lines), wall = (k: number) => houses.find(h => h.k === k)!.wall;
  buildHandBlock(b, {
    src: {...source, surfacePand: shells.pands, surfaces: shells.surfaces} as never, fronts, wall: houses[0].wall, roof: c.roof, ledge: c.stone,
    ...(houses.some(h => h.roof) ? {roofFor: (q: {rings: number[][][]}) => { const r = q.rings[0], n = r.length; return houses.find(h => h.roof && h.k === nearestRing(rings, r.reduce((v, p) => v + p[0], 0) / n, r.reduce((v, p) => v + p[2], 0) / n))?.roof ?? c.roof; }} : {}),
    setbackAbove: 99, setbackColour: houses[0].wall, gridDefaults: {depth: 0.15, edge: 0.07, frame: c.frame},
    wallFor: w => wall(nearestRing(rings, w.cx, w.cz)), shellWallFor: gableEndsOn(lines, c.roof),
    plain: w => partyWall(w) || !exposed(w) || w.len < 1.2,
  });
}

/**
 * A front the map draws with a porch, a stoop or a shallow jog, which the photo shows as one plane: every corner of outline `k` that stands within
 * `tol` metres of its line is laid on it.
 */
export function onOnePlane(src: RowSource, fronts: {k: number; at: Line; tol?: number}[]): RowSource {
  const fix = (k: number, x: number, z: number): [number, number] => {
    for (const {k: own, at: F, tol = 0.45} of fronts) {
      if (own !== k) continue;
      const s = (x - F.A[0]) * F.U[0] + (z - F.A[1]) * F.U[1], out = (x - F.A[0]) * F.N[0] + (z - F.A[1]) * F.N[1];
      if (s > -0.3 && s < F.L + 0.3 && Math.abs(out) < tol) return along(F, Math.min(F.L, Math.max(0, s)));
    }
    return [x, z];
  };
  return {...src, nativeRings: src.nativeRings.map((r, k) => r.map(([x, z]) => fix(k, x, z))),
    surfaces: src.surfaces.map((q, i) => ({...q, rings: q.rings.map(r => r.map(([x, y, z]) => { const [a, c] = fix(src.surfacePand[i], x, z); return [a, y, c]; }))}))};
}

/** White casings round openings whose sashes are painted dark: two posts and a lintel on the wall's face, 6 cm proud. */
export function casings(b: BuildingTools, F: FR, wins: Win[], col: Col, w = 0.12, d = 0.06) {
  for (const o of wins) {
    for (const e of [-1, 1]) slab(b, F.f, o.s + e * (o.w + w) / 2, o.y[0], w, o.y[1] - o.y[0], d, col, 0);
    slab(b, F.f, o.s, o.y[1], o.w + 2 * w, w, d, col, 0);
  }
}
/** A dormer standing on the lijst under a round lid, its hatch or window on the front, a hoist beam in the lid; `foot` its curled sides. */
export function lidDormer(b: BuildingTools, F: FR, s: number, y: number, w: number, h: number, c: {stone: Col; fill: Col; dark: Col}, o: {out?: number; back?: number; rise?: number; foot?: number; bars?: [number, number]; beam?: number} = {}) {
  const out = o.out ?? -0.05, back = o.back ?? 2, r = w / 2 + 0.16, rise = o.rise ?? 0.42, foot = o.foot ?? 0.3, iw = w - 0.36, ih = h - 0.3;
  slab(b, F.f, s, y, w, h, back, c.stone, out - back);
  poly(b, F.f, s, y + h, [[r, 0], [r, 0.12], ...Array.from({length: 9}, (_, i): [number, number] => [r * Math.cos(Math.PI * (i + 0.5) / 9), 0.12 + rise * Math.sin(Math.PI * (i + 0.5) / 9)]), [-r, 0.12], [-r, 0]], back + 0.14, c.stone, out - back - 0.02);
  slab(b, F.f, s, y + 0.14, iw, ih, 0.04, c.fill, out);
  const [nx, ny] = o.bars ?? [2, 1], bar = nx * ny >= 6 ? 0.03 : 0.045;
  for (let k = 1; k < nx; k++) slab(b, F.f, s - iw / 2 + iw * k / nx, y + 0.14, bar, ih, 0.035, c.stone, out + 0.04);
  for (let k = 1; k < ny; k++) slab(b, F.f, s, y + 0.14 + ih * k / ny, iw, bar, 0.045, c.stone, out + 0.04);
  for (const e of [-1, 1]) poly(b, F.f, s + e * (w / 2 - 0.01), y, ([[0, 0], [foot, 0], [foot * 0.95, 0.2], [foot * 0.45, h * 0.35], [foot * 0.25, h * 0.7], [0, h * 0.85]] as [number, number][]).map(([x, v]): [number, number] => [e * x, v]), 0.14, c.stone, out - 0.16);
  if (o.beam) drawHoistBeam(b, F, s, y + h + rise * 0.55, {c: c.stone, hookC: c.dark, reach: o.beam, out: out + 0.1, hook: {}});
}
/** Amsterdam's arms: the red shield with its black pale and three white crosses between two lions, under the crown. `h` over all. */
export function cityArms(b: BuildingTools, F: FR, s: number, y: number, h: number, out: number, c: {red: Col; pale: Col; white: Col; gold: Col}) {
  const sw = h * 0.3, sh = h * 0.6;
  poly(b, F.f, s, y + h * 0.1, [[-sw / 2, sh], [-sw / 2, sh * 0.25], [0, 0], [sw / 2, sh * 0.25], [sw / 2, sh]], 0.1, c.red, out);
  slab(b, F.f, s, y + h * 0.16, sw * 0.46, sh * 0.89, 0.05, c.pale, out + 0.1);
  for (let k = 0; k < 3; k++) for (const e of [-1, 1]) { const a = sw * 0.16, t = sw * 0.045; poly(b, F.f, s, y + h * (0.28 + 0.155 * k), ([[-a - t, -a + t], [-a + t, -a - t], [a + t, a - t], [a - t, a + t]] as [number, number][]).map(([x, v]): [number, number] => [e * x, v]).sort(() => 0), 0.04, c.white, out + 0.15); }
  slab(b, F.f, s, y + h * 0.71, sw * 0.95, h * 0.06, 0.16, c.gold, out);
  for (const x of [-0.36, 0, 0.36]) poly(b, F.f, s + x * sw, y + h * 0.77, [[-sw * 0.15, 0], [sw * 0.15, 0], [0, h * 0.13]], 0.12, c.gold, out);
  // the lions stand on their hind legs, a paw on the shield, tails out
  for (const e of [-1, 1]) lumps(b, F.f, s + e * h * 0.3, y, out, [[0, h * 0.36, h * 0.12, 0.8, 1.7, 0.6], [-e * h * 0.03, h * 0.62, h * 0.09, 1, 1, 0.8], [-e * h * 0.1, h * 0.46, h * 0.045, 1.9, 0.8, 0.8], [e * h * 0.03, h * 0.12, h * 0.07, 0.9, 1.7, 0.7], [-e * h * 0.06, h * 0.08, h * 0.05, 1, 1.7, 0.7], [e * h * 0.13, h * 0.3, h * 0.035, 0.8, 3.2, 0.8]], c.gold);
}
/** One outline the map draws round several houses, cut at these places along its front (square to it): a ring per house, every ring with all the outline's surfaces. */
export function cutOutline(src: RowSource, k: number, F: Line, cuts: number[]): RowSource {
  const s = (p: number[]) => (p[0] - F.A[0]) * F.U[0] + (p[1] - F.A[1]) * F.U[1], ends = [-1e3, ...cuts, 1e3], own = src.surfaces.filter((_, i) => src.surfacePand[i] === k);
  const rings = ends.slice(1).map((z, i) => { const left = i ? clipRing(src.nativeRings[k], p => s(p) - ends[i]) : src.nativeRings[k]; return z < 1e3 ? clipRing(left, p => z - s(p)) : left; });
  return {nativeRings: rings, surfaces: rings.flatMap(() => own), surfacePand: rings.flatMap((_, r) => own.map(() => r))};
}
/** The stretch `s0..s1` of a front as a front of its own. */
export const stretch = (F: Line, s0: number, s1: number): Line => ({...F, A: along(F, s0), L: s1 - s0});

/** Half a disc on the front, `r` its half width and `h` its rise, for `poly`. */
export const dome = (r: number, h: number, n = 12): [number, number][] => Array.from({length: n + 1}, (_, i): [number, number] => [r * Math.cos(Math.PI * i / n), h * Math.sin(Math.PI * i / n)]);
/** A panelled door leaf in its opening: the leaf and two raised panels. */
export const leafDoor = (b: BuildingTools, F: FR, s: number, w: number, y: [number, number], col: Col, /** how much narrower the leaf is than its opening */ inset = 0.14) => {
  slab(b, F.f, s, y[0] + 0.05, w - inset, y[1] - y[0] - 0.14, 0.04, col, -0.15); const raised: BuildingTools = {...b, add: (g, ...rest) => { g.userData.leafPanel = true; b.add(g, ...rest); }}; // a shade lighter than the leaf at export, or a black door reads as a hole
  for (const [u, v] of [[0.08, 0.34], [0.5, 0.42]]) slab(raised, F.f, s, y[0] + (y[1] - y[0]) * u, w * 0.55, (y[1] - y[0]) * v, 0.035, col, -0.115);
};
/** The stoop of one door, its flight to the `side`, kept inside the front. */
export const doorSteps = (b: BuildingTools, F: FR, s: number, w: number, top: number, side: -1 | 1, c: {hard: Col; iron: Col}) => {
  const t0 = Math.max(0.05, s - w / 2 - 0.3), t1 = Math.min(F.len - 0.05, s + w / 2 + 0.3);
  stoop(b, F.f, {t0, t1, top, depth: 1.15, flights: [{t: side > 0 ? t1 : t0, dir: side, n: 5}], stone: c.hard, rail: c.iron});
};

/** The small parts every front of a row wears, in the row's own colours; `Y` turns a height read off the photo into metres above the pavement. */
export function rowParts(Y: (y: number) => number, C: {stone: Col; hard: Col; iron: Col; door: Col}) {
  /** a sill under each window */
  const sill = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col = C.stone) => { for (const y of ys) for (const s of c) slab(t, f.f, s, Y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };
  /** the hardstone band over the foot of the wall */
  const cap = (t: BuildingTools, f: FR, a: number, z: number, y: number) => longBand(t, f, a, z, y, y + 0.18, 0.12, C.hard);
  /** white casings round dark sashes */
  const cased = (t: BuildingTools, f: FR, c: number[], w: number, ys: [number, number][]) => { for (const [a, z] of ys) for (const s of c) for (const e of [-1, 1]) slab(t, f.f, s + e * (w / 2 + 0.06), a, 0.12, z - a, 0.06, C.stone, 0); };
  /** a door in its white case: posts, frieze and lid from `foot` to `top`, the leaf up to `leaf`, and its stoop */
  const doorcase = (t: BuildingTools, f: FR, s: number, w: number, foot: number, leaf: number, top: number, /** the side the stairs go down; 0: straight to the street */ side: -1 | 0 | 1) => {
    puiPosts(t, f, [[s - w / 2 - 0.26, 0.42], [s + w / 2 + 0.26, 0.42]], foot - 0.05, top, C.stone, 0.2); slab(t, f.f, s, top, w + 1.0, 0.32, 0.24, C.stone, 0); slab(t, f.f, s, top + 0.32, w + 1.3, 0.16, 0.46, C.stone, 0);
    slab(t, f.f, s, leaf, w + 0.1, 0.18, 0.08, C.stone, 0); leafDoor(t, f, s, w, [foot, leaf], C.door, 0.22);
    if (side) doorSteps(t, f, s, w + 0.5, foot - 0.05, side, C);
    else { const n = Math.max(2, Math.round(foot / 0.19)), h = (foot - 0.05) / n; for (let k = 0; k < n; k++) slab(t, f.f, s, h * k, w + 0.6, h, 0.45 + (n - 1 - k) * 0.22, C.hard, 0); }
  };
  return {sill, cap, cased, doorcase};
}

/** Neighbours' shared corners, which the map gives a millimetre apart, made one: such a gap can leave a party wall drawn twice. */
export function weldCorners(source: RowSource, tol = 0.02): RowSource {
  const seen: number[][] = [];
  return {...source, nativeRings: source.nativeRings.map(r => r.map(p => { const q = seen.find(s => Math.hypot(s[0] - p[0], s[1] - p[1]) < tol); if (!q) seen.push(p); return q ?? p; }))};
}

/** Outlines without the little piers and porches the map draws along a front: every corner within `tol` metres of a house's own front line and between its ends goes. */
export function plainFronts(source: RowSource, fronts: {k: number; at: Line}[], tol = 0.5): RowSource {
  return {...source, nativeRings: source.nativeRings.map((r, k) => r.filter(p => !fronts.some(({k: own, at: F}) => {
    const x = p[0] - F.A[0], z = p[1] - F.A[1], s = x * F.U[0] + z * F.U[1];
    return own === k && s > 0.12 && s < F.L - 0.12 && Math.abs(x * F.N[0] + z * F.N[1]) < tol;
  })))};
}

/** Curled leaves that stand out along either claw of a neck gable, from the shoulder up to the head. */
export function clawLeaves(b: BuildingTools, F: FR, q: HouseGable, n: number, col: Col) {
  const H = q.clawTopY - q.shoulderY;
  for (const e of [-1, 1]) for (let k = 0; k < n; k++) {
    const v = (k + 0.5) / n, out = 0.16 + (1 - v) ** 2.2 * 0.95;
    lumps(b, F.f, q.axis + e * (q.neckHalf + out), q.shoulderY + 0.1 + v * (H - 0.2), -0.12, [[0, 0, 0.12, 1.25, 0.8, 1.1]], col);
  }
}

/**
 * The window kinds of these rows, with the thin bars the flat street photos show (2026-12-25): where a sash has six small panes or more its
 * bars are 3 cm, or 3.5 cm at most when a builder states one up to 6 cm. A wider bar stated is a real mullion and stays, as do big lights.
 */
export const paneKinds = (frame: Col, dark: Col) => {
  const kinds = windowKinds(frame, dark);
  return {...kinds, SASH: (cols = 2, rows = 2, more: Partial<OpenOpts> = {}): OpenOpts => kinds.SASH(cols, rows, cols < 2 || rows < 2 || cols * rows < 6 || (more.bar ?? 0) > 0.06 ? more : {...more, bar: Math.min(more.bar ?? 0.03, 0.035)})};
};
