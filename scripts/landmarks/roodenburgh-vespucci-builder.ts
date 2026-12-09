import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {flushFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {boxBand, buildHandBlock, type Front, type P2, type Seg, type Win} from './hand-block-kit';
import type {Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {dropDoubledWalls} from './leliman-tugela-builder';
import zuidSource from './roodenburgh-vespuccistraat-zuid-footprints.json';
import noordSource from './roodenburgh-vespuccistraat-noord-footprints.json';

/**
 * J.R. Roodenburgh's 1925-26 row on the Vespuccistraat (De Baarsjes, Mercatorbuurt; ordekaart object 14963, orde 1;
 * gemeentelijk monument 200064; 45 BAG panden, Vespuccistraat 44-134 even, one 6 m pand per number). One straight 272 m
 * four-storey row facing WSW onto the street, its back on the gardens towards the Shackletonstraat. Two models on the whole
 * row's frame (block-complex-prepare --complex --surface-pand --party=shell --foot-to-ground):
 *  - roodenburgh-vespuccistraat-zuid: Vespuccistraat 44-88 (22 panden; 56-58 is one pand);
 *  - roodenburgh-vespuccistraat-noord: Vespuccistraat 90-134 (23 panden).
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/roodenburgh-vespuccistraat-*-brief.md
 * (2025_09_26_09_12_44_00534, _00638, _00644 for the south half; _00595, _00597, _00604, _00617 for the north half), heights
 * on the direct crops (about 49 px/m):
 *  - the long flat stretches: 12 m bays between round-arched portieken on every second party line; over each portiek a
 *    1.2 m ladder strip of projecting brick courses the full height of the front; per pand and upper storey one wide
 *    white-framed four-light window (3.8 m, sills 3.5 / 6.6 / 9.7 m, 1.5 m tall), a three-light window under it in the ground
 *    storey; a dark three-course brick band through the top-storey windows; a grey cap over a toothed brick course on the
 *    12.8 m parapet of the flat roof;
 *  - two set-pieces (Vespuccistraat 52-64 and 112-124): a front recessed 1.6 m between two five-storey stair towers (15.8 m).
 *    The south recess carries three window groups per storey, the north one a long six-light ribbon; both have portieken at
 *    their ends and dark brick bands under every upper sill. Each tower: the stair bay on its outer side with columns of vent
 *    slits and a portiek under a concrete canopy slab, one window group per storey and a small attic window over it.
 * The garden side (no panorama reaches it) takes the kit's inferred grid.
 */
const C = {brick: 'brick', band: 'greyBrick', sash: 'frame', white: 'concrete', cap: 'stone', door: 'green', roof: 'slate',
  glass: 'glass', dark: 'dark'} as const satisfies Record<string, Col>;
type Src = Shell & {complexRings: number[][][]; complexBagIds: string[]; bagId: string; extraBagIds: string[]};
type Surf = {type: string; rings: number[][][]};
type Part = 'zuid' | 'noord';

/** The row axis in the native frame: s runs north along the street from the south end of no. 44, `off` out to the street (WSW). */
const A0: P2 = [33.9, 133.5], U: P2 = [-0.2633, -0.9647], N: P2 = [-0.9647, 0.2633];
const P = (s: number, off: number): P2 => [A0[0] + U[0] * s + N[0] * off, A0[1] + U[1] * s + N[1] * off];
/** the street front's plane drifts from +1.43 (no. 44) to +1.82 (no. 134) on this axis */
const sOf = (x: number, z: number) => (x - A0[0]) * U[0] + (z - A0[1]) * U[1];
const mainOff = (s: number) => 1.43 + 0.00144 * (s - 2.4);

/** Window rows over the pavement (m). */
const G: [number, number] = [0.6, 2.05];
const UP: [number, number][] = [[3.5, 5.0], [6.6, 8.1], [9.7, 11.2]];
const ATTIC: [number, number] = [13.35, 14.2];
const GROUP_W = 3.8, LADDER_W = 1.25;
const WIN = (o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.16, edge: 0.07, bar: 0.05, frame: C.sash, ...o});
/** the four-light window: two casement pairs under top lights */
const GROUP = (h: number, cols = 4) => WIN({cols, bars: [h - 0.42]});
/** Round-arched portiek (the crops: 2.1 m wide, apex ~2.5 m, a rowlock ring): a semicircle is the kit's pointed head with
 * its rise equal to its half width. */
const PORTIEK = {w: 2.1, y: [0.05, 2.5] as [number, number], ring: 0.22};
const portiekWin = (t: number, depth = 0.5, w = PORTIEK.w): Win => ({s: t, w, y: PORTIEK.y, o: {depth, edge: 0, back: C.dark, reveal: C.brick},
  head: {spring: PORTIEK.y[1] - w / 2, seg: 6, ring: {th: PORTIEK.ring, out: 0.05, c: C.brick}}});

type Zone =
  /** a flat 12 m bay (or a shorter end bay): `groups` window centres, `portiek` at its party lines */
  | {k: 'bay'; s0: number; s1: number; groups: number[]}
  /** a stair tower: the stair bay [stair0, stair1], one window group at `group`, optional narrow windows at `narrow` */
  | {k: 'tower'; s0: number; s1: number; stair: [number, number]; group: number; w?: number; narrow?: number}
  /** a recessed stretch: window groups of width `w` (cols lights), ground windows and doors, portieken */
  | {k: 'recess'; s0: number; s1: number; groups: number[]; w: number; cols: number; ground: number[]; groundW: number; doors: number[]};
type Line = {tag: string; s0: number; s1: number; off: number; zones: Zone[]; portieken: number[]; ladders: number[];
  /** brick stacks on the parapet (the crops: over every second ladder strip, two on the north recess) */ chimneys?: number[]};

/** Portieken (under a ladder strip) on the flat stretches: every second party line, mirrored about each set-piece. */
const Z_LADDERS = [8.47, 74.7, 86.7, 98.7, 110.7, 122.7];
const N_LADDERS = [134.7, 146.7, 158.7, 170.7, 182.5, 194.7, 256.35];
/** the portiek in the one-storey porch block at the south end of the north recess (2.5 m wide): narrower */
const PORCH = 216.16;
const bays = (cuts: number[]): Zone[] => cuts.slice(0, -1).map((s0, i) => {
  const s1 = cuts[i + 1], m = (s0 + s1) / 2;
  return {k: 'bay', s0, s1, groups: s1 - s0 > 9 ? [m - 2.5, m + 2.5] : [m]};
});

const LINES: Record<Part, Line[]> = {
  zuid: [
    {tag: 'z-main', s0: 2.4, s1: 134.7, off: 0, portieken: [...Z_LADDERS, 21.9, 61.35, 134.7], ladders: Z_LADDERS, chimneys: [86.7, 110.7], zones: [
      ...bays([2.42, 8.47, 20.55]),
      {k: 'tower', s0: 20.55, s1: 29.0, stair: [20.55, 23.25], group: 26.1, narrow: 30.3},
      {k: 'tower', s0: 51.87, s1: 62.7, stair: [60.0, 62.7], group: 56.4, narrow: 52.4},
      ...bays([62.7, 74.7, 86.7, 98.7, 110.7, 122.7, 134.7]),
    ]},
    {tag: 'z-rec', s0: 31.33, s1: 51.87, off: -0.15, portieken: [33.75, 49.45], ladders: [], zones: [
      {k: 'recess', s0: 31.33, s1: 51.87, groups: [36.3, 41.6, 46.9], w: 3.9, cols: 5, ground: [36.5, 41.6, 46.7], groundW: 2.6, doors: [38.9, 43.7]},
    ]},
  ],
  noord: [
    {tag: 'n-main', s0: 134.7, s1: 274.1, off: 0, portieken: [...N_LADDERS, 207.6, 241.6, PORCH], ladders: N_LADDERS, chimneys: [146.7, 170.7, 194.7], zones: [
      ...bays([134.7, 146.7, 158.7, 170.7, 182.5, 194.7, 206.27]),
      {k: 'tower', s0: 206.27, s1: 214.9, stair: [206.27, 208.9], group: 210.8, w: 3.5},
      {k: 'tower', s0: 234.16, s1: 242.98, stair: [240.6, 242.98], group: 238.7, w: 3.5},
      ...bays([242.98, 256.35, 266.98, 273.0]),
    ]},
    {tag: 'n-rec', s0: 214.9, s1: 234.4, off: 0.16, portieken: [229.1], ladders: [], chimneys: [217.4, 225.3], zones: [
      {k: 'recess', s0: 215.3, s1: 230.74, groups: [223.6], w: 8.4, cols: 6, ground: [220.5, 226.2], groundW: 2.0, doors: []},
      {k: 'bay', s0: 230.74, s1: 234.16, groups: []},
    ]},
  ],
};

type Piece = {s0: number; s1: number; top: number; off: number};
/** Street-facing shell wall pieces near a line's plane (within `tol`, foot on the ground), in s along the row axis. */
function piecesNear(off0: (s: number) => number, surfaces: Surf[], tol = 1.0): Piece[] {
  const pcs: Piece[] = [];
  for (const sf of surfaces) {
    if (sf.type !== 'WallSurface') continue;
    const r = sf.rings[0], ss = r.map(p => (p[0] - A0[0]) * U[0] + (p[2] - A0[1]) * U[1]), os = r.map(p => (p[0] - A0[0]) * N[0] + (p[2] - A0[1]) * N[1]);
    const s0 = Math.min(...ss), s1 = Math.max(...ss), om = os.reduce((x, y) => x + y, 0) / os.length;
    if (s1 - s0 < 0.3 || os.some(o => Math.abs(o - om) > 0.15) || Math.abs(om - off0((s0 + s1) / 2)) > tol || Math.min(...r.map(p => p[1])) > 2) continue;
    const ys = r.map(p => p[1]).sort((x, y) => y - x);
    pcs.push({s0, s1, top: r.length > 4 ? ys[2] : ys[0], off: om});
  }
  return pcs;
}
const covering = (pcs: Piece[], s: number) => pcs.filter(p => s >= p.s0 - 0.05 && s <= p.s1 + 0.05).sort((x, y) => y.top - x.top);
const topAt = (pcs: Piece[], s: number) => covering(pcs, s)[0]?.top ?? 0;

/** The line's frame (kit convention: runs north to south so the kit's normal faces the street); t = s1 - s. */
function frameOf(l: Line): {a: P2; b: P2; offOf: (s: number) => number} {
  const offOf = (s: number) => (l.off ? l.off : mainOff(s));
  return {a: P(l.s1, offOf(l.s1)), b: P(l.s0, offOf(l.s0)), offOf};
}

/** Openings of a zone, in s (converted to t by the caller). */
function zoneWins(z: Zone, pcs: Piece[]): Win[] {
  const out: Win[] = [];
  // a ribbon longer than a pand runs on across the pand seams (the north recess: one 8.4 m six-light ribbon per storey)
  const group = (s: number, w = GROUP_W, cols = 4) => { for (const y of UP) out.push({s, w, y, o: GROUP(y[1] - y[0], cols), ...(w > 5 ? {across: true} : {})}); };
  switch (z.k) {
    case 'bay':
      for (const g of z.groups) { group(g); out.push({s: g, w: 2.4, y: G, o: GROUP(G[1] - G[0], 3)}); }
      if (!z.groups.length) for (const y of UP) out.push({s: (z.s0 + z.s1) / 2, w: 0.8, y, o: WIN()});
      return out;
    case 'tower': {
      group(z.group, z.w);
      out.push({s: z.group, w: 2.4, y: G, o: GROUP(G[1] - G[0], 3)});
      if (topAt(pcs, z.group) > 14.5) out.push({s: z.group, w: 1.9, y: ATTIC, o: WIN({cols: 3})});
      const c = (z.stair[0] + z.stair[1]) / 2;
      // two columns of vent slits up the stair bay
      for (const e of [-0.55, 0.55]) for (let y = 4.0; y < 14.0; y += 1.15) out.push({s: c + e, w: 0.14, y: [y, y + 0.3], o: {depth: 0.12, edge: 0, back: C.dark}});
      if (z.narrow !== undefined) for (const y of UP) out.push({s: z.narrow, w: 0.8, y, o: WIN()});
      return out;
    }
    case 'recess':
      for (const g of z.groups) group(g, z.w, z.cols);
      for (const g of z.ground) out.push({s: g, w: z.groundW, y: G, o: GROUP(G[1] - G[0], 3)});
      for (const d of z.doors) out.push({s: d, w: 0.95, y: [0.05, 2.3], o: {depth: 0.2, edge: 0.07, frame: C.sash, back: C.door, bars: [1.85]}});
      return out;
  }
}

/** A band `proj` out across [s0, s1] at [y0, y1], broken at the given s-spans (windows, ladder strips). */
function brokenBand(b: BuildingTools, F: FR, tOf: (s: number) => number, s0: number, s1: number, holes: [number, number][], y0: number, y1: number, proj: number, c: Col) {
  const hs = holes.filter(([a, e]) => e > s0 && a < s1).sort((x, y) => x[0] - y[0]);
  let at = s0;
  const run = (a: number, e: number) => { if (e - a > 0.15) boxBand(b, F, tOf(e), tOf(a), y0, y1, proj, c); };
  for (const [a, e] of hs) { run(at, a); at = Math.max(at, e); }
  run(at, s1);
}
/** The parapet: a grey cap over a toothed course (headers standing proud every 0.3 m), per wall piece at its own top. */
function parapet(b: BuildingTools, F: FR, tOf: (s: number) => number, p: Piece, s0: number, s1: number, offOf: (s: number) => number) {
  const a = Math.max(s0, p.s0) + 0.02, e = Math.min(s1, p.s1) - 0.02;
  if (e - a < 0.3) return;
  const H = shifted(F, p.off - offOf((a + e) / 2));
  boxBand(b, H, tOf(e), tOf(a), p.top - 0.09, p.top + 0.03, 0.08, C.cap);
  const n = Math.floor((e - a) / 0.3);
  for (let k = 0; k < n; k++) slab(b, H.f, tOf(a + 0.15 + k * 0.3), p.top - 0.42, 0.11, 0.13, 0.05, C.brick, 0);
}
const shifted = (F: FR, o: number): FR => ({len: F.len, f: {...F.f, origin: [F.f.origin[0] + F.f.n[0] * o, F.f.origin[1] + F.f.n[1] * o]}});

function zoneExtra(b: BuildingTools, F: FR, tOf: (s: number) => number, z: Zone, wins: Win[]) {
  const holes = wins.filter(w => w.w > 0.5).map(w => [w.s - w.w / 2 - 0.08, w.s + w.w / 2 + 0.08] as [number, number]);
  const bandAt = (y0: number, y1: number, extra: [number, number][] = []) => brokenBand(b, F, tOf, z.s0 + 0.03, z.s1 - 0.03, [...holes, ...extra], y0, y1, 0.05, C.band);
  switch (z.k) {
    case 'bay': bandAt(10.25, 10.55); return;
    case 'tower': {
      bandAt(10.25, 10.55, [z.stair]);
      // the concrete canopy over the stair bay's portiek
      const c = (z.stair[0] + z.stair[1]) / 2;
      slab(b, F.f, tOf(c), 2.72, z.stair[1] - z.stair[0] - 0.1, 0.16, 0.85, C.white, 0);
      return;
    }
    case 'recess':
      for (const [y0] of UP) bandAt(y0 - 0.45, y0 - 0.17);
      for (const [, y1] of UP.slice(0, 2)) boxBand(b, F, tOf(z.s1 - 0.03), tOf(z.s0 + 0.03), y1 + 0.12, y1 + 0.2, 0.04, C.cap);
      bandAt(10.3, 10.6);
      return;
  }
}

function makeFront(l: Line, surfaces: Surf[]): Front {
  const {a, b, offOf} = frameOf(l), tOf = (s: number) => l.s1 - s, pcs = piecesNear(offOf, surfaces);
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n: P2 = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
  const zw = l.zones.map(z => zoneWins(z, pcs));
  const toT = (w: Win): Win => ({...w, s: tOf(w.s)});
  // one segment for the whole line: portieken sit on the zones' party lines
  const segs: Seg[] = [{s: [0, L], bands: [[99, C.brick]], wins: [...zw.flat().map(toT), ...l.portieken.map(p => (p === PORCH ? portiekWin(tOf(p), 0.5, 1.7) : portiekWin(tOf(p))))]}];
  return {tag: l.tag, a, b, n, ownEdge: true, segs, extra: (bb, F0) => {
    const F: FR = {len: L, f: {...F0.f, origin: [a[0], a[1]]}};
    for (const [i, z] of l.zones.entries()) zoneExtra(bb, F, tOf, z, zw[i]);
    // the ladder strips over the portieken: projecting brick courses from the arch to under the parapet
    for (const p of l.ladders) {
      const top = topAt(pcs, p) - 0.75;
      for (let y = 3.05; y + 0.2 < top; y += 0.42) slab(bb, F.f, tOf(p), y, LADDER_W, 0.2, 0.12, C.brick, 0);
    }
    for (const pc of pcs) parapet(bb, F, tOf, pc, l.s0, l.s1, offOf);
    for (const p of l.chimneys ?? []) slab(bb, F.f, tOf(p), topAt(pcs, p) - 0.1, 0.9, 1.7, 0.6, C.brick, -0.9);
  }};
}

/** The street-front planes a wall piece may be snapped onto: the long front (drifting `mainOff`) and the two recesses. */
const PLANES: {s0: number; s1: number; off: (s: number) => number}[] = [
  {s0: -1, s1: 276, off: mainOff}, {s0: 31, s1: 52.2, off: () => -0.15}, {s0: 214.8, s1: 234.5, off: () => 0.16},
];
/**
 * 3DBAG stands the 45 pand fronts 1-3 cm off one plane (and turned a few hundredths of a degree), so the openings audit's
 * greedy wall clustering cut the street front into odd column planes and judged whole windows as outside them. Every vertex of a
 * wall piece lying within 6 cm of a street-front plane is moved onto it, and the same move is applied to every other surface's
 * vertex at that point, so the roofs stay closed.
 */
function snapFronts(surfaces: Surf[]): Surf[] {
  const key = (x: number, z: number) => `${x.toFixed(3)},${z.toFixed(3)}`, moved = new Map<string, [number, number]>();
  for (const sf of surfaces) {
    if (sf.type !== 'WallSurface') continue;
    const r = sf.rings[0], ss = r.map(p => sOf(p[0], p[2])), os = r.map(p => (p[0] - A0[0]) * N[0] + (p[2] - A0[1]) * N[1]);
    const pl = PLANES.find(q => ss.every(x => x >= q.s0 && x <= q.s1) && os.every((o, i) => Math.abs(o - q.off(ss[i])) < 0.06));
    if (!pl || Math.max(...ss) - Math.min(...ss) < 0.3) continue;
    r.forEach((p, i) => moved.set(key(p[0], p[2]), P(ss[i], pl.off(ss[i]))));
  }
  return surfaces.map(sf => ({...sf, rings: sf.rings.map(r => r.map(p => { const m = moved.get(key(p[0], p[2])); return m ? [m[0], p[1], m[1]] : p; }))}));
}

function build(b: BuildingTools, raw: Src, part: Part) {
  const dd = dropDoubledWalls(raw.surfaces as Surf[], raw.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const split = feet.map(f => splitSteppedWalls([f as never])), pandOf = split.flatMap((l, i) => l.map(() => dd.pands[i]));
  const src: Shell = {...raw, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};
  src.surfaces = snapFronts(src.surfaces as Surf[]) as never;
  const fronts: Front[] = LINES[part].map(l => makeFront(l, src.surfaces as Surf[]));
  buildHandBlock(b, {
    src, fronts, wall: C.brick, roof: C.roof, ledge: C.cap, setbackAbove: 99, setbackColour: C.brick,
    storey: 3.1, firstSill: 3.5, gridWin: 1.6,
    gridDefaults: {depth: 0.16, edge: 0.06, frame: C.sash},
    // short pieces, upper roof pieces, low annexes; and the side walls of the stacks and steps along the row (square to the
    // street, away from its two ends), which are party or return walls
    plain: w => w.len < 2.2 || w.yb > 2 || w.yt < 5 || (Math.abs(w.n[0] * N[0] + w.n[1] * N[1]) < 0.3 && sOf(w.cx, w.cz) > 4 && sOf(w.cx, w.cz) < 266),
  });
  flushFaces(b);
}

export const ROODENBURGH_VESPUCCI_IDS = ['roodenburgh-vespuccistraat-zuid', 'roodenburgh-vespuccistraat-noord'] as const;
const SOURCES: Record<(typeof ROODENBURGH_VESPUCCI_IDS)[number], [unknown, Part]> = {
  'roodenburgh-vespuccistraat-zuid': [zuidSource, 'zuid'], 'roodenburgh-vespuccistraat-noord': [noordSource, 'noord'],
};
export const buildRoodenburghVespucci = (id: string) => (_w: number, _d: number, b: BuildingTools) => {
  const [s, p] = SOURCES[id as (typeof ROODENBURGH_VESPUCCI_IDS)[number]];
  build(b, s as Src, p);
};
