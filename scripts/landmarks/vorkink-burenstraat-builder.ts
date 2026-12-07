import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {flushFaces, resetFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Seg, type Win, type Zone} from './hand-block-kit';
import type {Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {dropDoubledWalls} from './leliman-tugela-builder';
import burenSource from './vorkink-burenstraat-footprints.json';
import bourbonSource from './vorkink-bourbonstraat-footprints.json';
import doormanSource from './vorkink-doormanstraat-footprints.json';
import oostSource from './vorkink-burenstraat-oost-footprints.json';

/**
 * P. Vorkink's 1937 housing on the Anna van Burenstraat and Karel Doormanstraat (Bos en Lommer; ordekaart object 14866,
 * orde 1, 41 BAG pand parts / 37 panden in artifacts/blocks/candidates.json). Three open blocks of four-storey wings off the
 * Karel Doormanstraat, each pair of wing heads joined on the Doormanstraat by a one-storey link under a red pantile hipped roof
 * with an arched gateway into the garden court. Split per wing group on the whole complex's frame (block-complex-prepare
 * --complex --surface-pand --party=shell --foot-to-ground):
 *  - vorkink-burenstraat: the long wing on the Anna van Burenstraat (7 panden);
 *  - vorkink-bourbonstraat: the west U between the Charlotte de Bourbonstraat and the Karel Doormanstraat branch (10);
 *  - vorkink-doormanstraat: the middle block, its east wing on the Anna van Burenstraat and the stub on the court (10);
 *  - vorkink-burenstraat-oost: the east U on the Anna van Burenstraat (10).
 *
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/vorkink-*-brief.md (bottom row at the
 * street; positions in `LAYOUTS` in metres from each crop's left end, read on metre grids over the crops):
 *  - four storeys of grey-brown brick over a raised ground floor (storage below: small arched green doors and vents), a flat
 *    roof under a deep overhanging eaves with a pale soffit;
 *  - portieken: a pair of teal doors under a tall stair window, half a storey off the floors, and a second stair window rising
 *    through the top two storeys and a half;
 *  - three-light windows with a French door in the middle over a small projecting balcony on every storey, and single windows;
 *  - the wing heads on the Karel Doormanstraat and the wing ends rendered charcoal over a brick plinth;
 *  - the one-storey links: wide windows, two doors and a round-arched gateway with a fanlight gate;
 *  - the court sides: open access galleries on the upper storeys (seen through the gateways and past the wing ends);
 *  - a glazed stair tower in the corner where the Bourbonstraat wing meets the Burenstraat wing.
 */
const C = {brick: 'brick', dark: 'dark', sash: 'frame', door: 'green', soffit: 'concrete', rail: 'blue', gallery: 'stone',
  tile: 'red', flat: 'slate', glass: 'glass', render: 'sandstone', fascia: 'pink'} as const satisfies Record<string, Col>;

type Src = Shell & {complexRings: number[][][]; complexBagIds: string[]; bagId: string; extraBagIds: string[]};

/** Storey rows (sill, head): the raised ground floor and three upper storeys (w04-78 alt, 50 px/m). */
const ROWS: [number, number][] = [[2.35, 4.35], [5.3, 7.3], [8.3, 10.3], [11.3, 13.3]];
/** The stair windows: one from the ground-floor landing, one through the top two storeys (w04-78 alt). */
const STAIR: [number, number][] = [[2.45, 5.8], [6.85, 13.3]];
/** The link's openings (w04-168, w03-168: 30 px/m). */
const LINK: [number, number] = [0.75, 2.75];
const LINK_TOP = 8.5;
const WIN = (h: number, o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.2, edge: 0.07, bar: 0.05, frame: C.sash, bars: [h - 0.45], ...o});

/**
 * A front read off a crop: `a`, `b` the crop's ends (hand-block-walls.ts --union), `els` its openings left to right as
 * `<kind><centre m>`: `S` portiek (doors and stair windows), `T` three-light window with a balcony on every storey, `w` single
 * window (`wd`: over a storage door), `b` single window with a French balcony rail, `W`/`n` the link's wide and narrow
 * windows, `D` link door, `G` the arched gateway, `Gt` the glazed corner stair tower. `dark`: charcoal stretches (from, to).
 */
type Layout = {tag: string; a: P2; b: P2; els: string; dark?: [number, number][]};
const LINK45 = 'b0.5 w5.25 w7.05 b8.75 W14.5 D17.5 n19.7 G22.15 n24.8 D26.95 W29.95 b35.5 w37.3 w39.0 w43.4';
const LINK_DARK: [number, number][] = [[0, 10.8], [34.6, 45.1]];

type Part = 'buren' | 'bourbon' | 'doorman' | 'oost';
const LAYOUTS: Record<Part, Layout[]> = {
  buren: [
    /** w01-314 (2025_09_26_07_41_39_00088, overcast, 39.2 px/m): the Anna van Burenstraat front, north-east to south-west. */
    {tag: 'w01-314', a: [-10.26, -70.61], b: [-61.79, -16.8],
      els: 'T1.85 S5.3 w7.7 T10.9 T15.4 wd18.45 S20.8 T24.6 T29.0 S32.6 wd35.05 T38.1 T42.5 wd45.55 S47.95 T51.4 T55.7 S59.4 wd61.6 T64.7 T68.9 w72.1'},
    /** w03-257 (_00098): the south-west end, brick. */
    {tag: 'w03-257', a: [-61.79, -16.8], b: [-60.47, -10.89], els: 'S1.25 w3.5 wd5.4'},
  ],
  bourbon: [
    /** w01-78 (_00005, 42 px/m; alt 2024 Track18_Sphere_00135 for the north end): the Karel Doormanstraat branch, south to
     * north, ending in the glazed stair tower at the Burenstraat corner. */
    {tag: 'w01-78', a: [-36.41, 51.48], b: [-50.32, -12.04],
      els: 'T2.2 S5.85 wd8.35 T11.5 T15.85 wd18.9 S21.25 T24.8 T29.15 S32.7 wd35.0 T37.95 T42.2 wd45.1 S47.4 T51.1 T55.4 Gt59.9'},
    /** w03-258 (_00110, 48.5 px/m): the Charlotte de Bourbonstraat front, north to south. */
    {tag: 'w03-258', a: [-90.88, 13.48], b: [-80.4, 61.06],
      els: 'T2.25 w5.4 w7.05 T10.2 wd13.3 S15.7 T19.4 T23.8 S27.5 wd29.9 T33.0 T37.45 wd40.55 S43.05 T46.7'},
    /** w04-168 (_01_39_00995): the Karel Doormanstraat: two charcoal wing heads and the link. */
    {tag: 'w04-168', a: [-80.4, 61.06], b: [-36.41, 51.48], els: LINK45, dark: LINK_DARK},
    /** The court side of the east wing at its north end (pand 0363100012123100, 0-12.3 m of the inferred w02-258), seen
     * continuing the burenstraat w03-257 corner in its crop and thumb (_00098): a three-light window with balconies and a
     * single window over the garden fence, not galleries; past 6 m the street module is assumed (inferred). */
    {tag: 'w02-258n', a: [-60.47, -10.89], b: [-57.85, 1.12], els: 'T1.8 w4.6 w7.0 T10.2'},
    /** w07-348 (_00101): the charcoal north end of the west wing. */
    {tag: 'w07-348', a: [-80.92, 11.32], b: [-90.88, 13.48], els: 'w1.4 S5.05 wd7.1 w9.0', dark: [[0, 10.2]]},
  ],
  doorman: [
    /** w01-78 (_00057, 40 px/m): the Anna van Burenstraat, south to north. */
    {tag: 'w01-78', a: [31.93, 36.4], b: [16.64, -33.59],
      els: 'T2.5 S6.1 wd8.5 T11.65 T15.9 wd19.0 S21.3 T24.9 T29.2 S32.5 wd35.1 T37.9 T42.4 wd45.4 S47.6 T51.2 T55.5 S59.1 w61.3 T64.3 w67.6 w69.3'},
    /** w03-168 (_00020): the Karel Doormanstraat, the stub head, the link and the east wing head. */
    {tag: 'w03-168', a: [-12.06, 46.1], b: [31.93, 36.4], els: LINK45, dark: LINK_DARK},
    /** w05-258 (_00009): the stub's west front on the Karel Doormanstraat branch, north to south. */
    {tag: 'w05-258', a: [-16.48, 25.81], b: [-12.06, 46.1], els: 'T2.4 S5.75 T9.15 wd12.3 S14.65 T18.3'},
    /** w06-314 (TMX7316010203-002850_pano_0017_000005, 2022, 33 deg): the head on the Anna van Burenstraat. */
    {tag: 'w06-314', a: [15.3, -46.84], b: [5.56, -36.78], els: 'T2.6 w6.9 w9.25 w11.5 w13.3'},
    /** w09-133 (_00061): the short return at the north end. */
    {tag: 'w09-133', a: [16.64, -33.59], b: [19.45, -36.57], els: 'S0.8 wd3.3'},
  ],
  oost: [
    /** w01-258 (_00056, 44 px/m): the Anna van Burenstraat, north to south. */
    {tag: 'w01-258', a: [43.95, -25.93], b: [56.34, 31.02],
      els: 'w1.4 wd3.1 w5.0 T8.1 S11.7 T15.3 T19.8 wd22.95 S25.4 T29.05 T33.5 S37.25 wd39.6 T42.7 T47.15 wd50.35 S52.8 T56.3'},
    /** w03-168 (_00034): the Karel Doormanstraat, two charcoal heads and the link. */
    {tag: 'w03-168', a: [56.34, 31.02], b: [100.33, 21.43], els: LINK45, dark: LINK_DARK},
    /** w04-78 (recording_2025-06-17_08-04-10_01799; 2024 Track23_Sphere_00087 alt, leaf-off): the east front, south to north. */
    {tag: 'w04-78', a: [100.33, 21.43], b: [93.54, -9.77], els: 'T2.55 S6.1 wd8.4 T11.5 T15.8 wd18.9 S21.2 T24.8 w28.3 w30.25'},
    /** w05-314 (_00067): the head on the Anna van Burenstraat corner. */
    {tag: 'w05-314', a: [59.53, -42.29], b: [43.95, -25.93], els: 'w1.6 w3.2 S5.85 wd8.35 T11.4 T15.75 wd18.85 S21.15'},
    /** w08-44 (recording_2025-06-17_11-17-15_01795): the charcoal north-east end behind the shop pavilion (0-7 m, pand 6). */
    {tag: 'w08-44', a: [72.11, -30.29], b: [59.53, -42.29], els: 'b8.4 w10.2 w12.85', dark: [[7.0, 17.4]]},
    /** w12-348 (_01789): the charcoal north end of the east wing, French-balconied windows (half hidden by trees). */
    {tag: 'w12-348', a: [89.01, -14.03], b: [82.19, -12.52], els: 'w1.9 b4.9', dark: [[0, 7.0]]},
  ],
};

/** Every exposed wall of the part (hand-block-walls.ts --union, read and inferred): a shell wall on none of them stands against
 * another part or a neighbouring complex and is drawn plain. */
const EXPOSED: Record<Part, [P2, P2][]> = {
  buren: [[[-10.26, -70.61], [-61.79, -16.8]], [[-50.71, -13.71], [-2.89, -63.66]], [[-61.79, -16.8], [-60.47, -10.89]]],
  bourbon: [[[-36.41, 51.48], [-50.32, -12.04]], [[-60.47, -10.89], [-47.88, 46.61]], [[-90.88, 13.48], [-80.4, 61.06]],
    [[-80.4, 61.06], [-36.41, 51.48]], [[-72.03, 52], [-80.92, 11.32]], [[-47.88, 46.61], [-72.03, 52]], [[-80.92, 11.32], [-90.88, 13.48]]],
  doorman: [[[31.93, 36.4], [16.64, -33.59]], [[5.56, -36.78], [20.52, 31.65]], [[-12.06, 46.1], [31.93, 36.4]], [[20.52, 31.65], [-3.62, 36.92]],
    [[-16.48, 25.81], [-12.06, 46.1]], [[15.3, -46.84], [5.56, -36.78]], [[-3.62, 36.92], [-6.52, 23.66]], [[20.19, -35.9], [23.35, -39.1]],
    [[16.64, -33.59], [19.45, -36.57]]],
  oost: [[[43.95, -25.93], [56.34, 31.02]], [[64.78, 21.95], [54.96, -22.85]], [[56.34, 31.02], [100.33, 21.43]], [[100.33, 21.43], [93.54, -9.77]],
    [[59.53, -42.29], [43.95, -25.93]], [[86.47, 17.1], [64.78, 21.95]], [[84.64, -2.94], [88.86, 16.68]], [[72.11, -30.29], [59.53, -42.29]],
    [[54.96, -22.85], [63.7, -31.9]], [[82.19, -12.52], [84.64, -2.94]], [[63.7, -31.9], [68.88, -26.86]], [[89.01, -14.03], [82.19, -12.52]],
    [[90.06, -9.02], [89.01, -14.03]], [[68.88, -26.86], [72.11, -30.29]]],
};

/** Short street walls without a usable crop that are not court sides (oost w11-224, w13-78: brick fronts half hidden by trees
 * and a lamp): the plain window grid, not galleries. */
const GRID_ONLY: Record<Part, [P2, P2][]> = {buren: [], bourbon: [], doorman: [],
  oost: [[[63.7, -31.9], [68.88, -26.86]], [[90.06, -9.02], [89.01, -14.03]]]};

/** The one-storey shop pavilion at the north-east corner of the east U (pand 0363100012078047, under 5 m; oost w08-44 photo):
 * white render, shop windows and a red fascia band. Its plan box in the complex frame. */
const PAVILION: Record<Part, [number, number, number, number] | null> = {buren: null, bourbon: null, doorman: null, oost: [62.5, -35.5, 72.5, -26.5]};

/** Outward normal of a wall line a -> b: the viewer stands in front of the crop, so the normal is to the right of a -> b
 * turned outwards, (dz, -dx) / len in the x east, z south frame. */
const normalOf = (a: P2, b: P2): P2 => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; };

function onLine(a: P2, b: P2, n: P2, cx: number, cz: number, wn: P2): boolean {
  if (wn[0] * n[0] + wn[1] * n[1] < 0.97) return false;
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u: P2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
  const d = (cx - a[0]) * n[0] + (cz - a[1]) * n[1], s = (cx - a[0]) * u[0] + (cz - a[1]) * u[1];
  return Math.abs(d) < 1.3 && s > -0.5 && s < L + 0.5;
}

type El = {k: string; s: number};
const parse = (els: string): El[] => els.split(/\s+/).filter(Boolean).map(t => { const m = /^([A-Za-z]+)([\d.]+)$/.exec(t)!; return {k: m[1], s: Number(m[2])}; });

/** Balcony and rail marks of a front, drawn by its `extra`: [s, sill, slab?]. */
type Mark = {s: number; y: number; slab: boolean; w: number};

function openings(lay: Layout, len: number, tall: (s: number) => boolean): {wins: Win[]; marks: Mark[]} {
  const wins: Win[] = [], marks: Mark[] = [];
  const row = (s: number, w: number, o: (h: number) => OpenOpts, r0 = 0) => ROWS.slice(r0).forEach(y => wins.push({s, w, y, o: o(y[1] - y[0])}));
  for (const {k, s} of parse(lay.els)) {
    if (s < -0.5 || s > len + 0.5) continue;
    const high = tall(s);
    switch (k) {
      case 'S':
        wins.push({s, w: 1.5, y: [0.15, 2.3], o: {depth: 0.3, edge: 0.07, frame: C.sash, colsAt: [0.22, 1.28], bars: [1.75], back: C.door}});
        if (high) STAIR.forEach(y => wins.push({s, w: 1.3, y, o: {depth: 0.2, edge: 0.07, bar: 0.05, frame: C.sash, cols: 2, rows: Math.round((y[1] - y[0]) / 0.82)}}));
        break;
      case 'T':
        if (!high) break;
        row(s, 3.7, h => WIN(h, {colsAt: [1.15, 1.2, 2.5, 2.55]}));
        ROWS.forEach(y => marks.push({s, y: y[0], slab: true, w: 1.6}));
        break;
      case 'w': case 'wd':
        if (high) row(s, 1.2, WIN);
        if (k === 'wd') wins.push({s, w: 0.9, y: [0.1, 1.8], o: {depth: 0.22, edge: 0.06, frame: C.sash, back: C.door}});
        break;
      case 'b':
        if (!high) break;
        row(s, 1.2, h => WIN(h, {cols: 2}));
        ROWS.slice(1).forEach(y => marks.push({s, y: y[0], slab: false, w: 1.3}));
        break;
      case 'W': wins.push({s, w: 3.55, y: LINK, o: WIN(2, {cols: 3})}); break;
      case 'n': wins.push({s, w: 1.2, y: LINK, o: WIN(2)}); break;
      case 'D': wins.push({s, w: 1.0, y: [0.1, 2.75], o: {depth: 0.2, edge: 0.07, frame: C.sash, bars: [2.3], back: C.door}}); break;
      case 'G': wins.push({s, w: 1.7, y: [0.05, 2.75], o: {depth: 0.35, edge: 0.07, frame: C.door, cols: 5, bars: [2.2], back: null}}); break;
      case 'Gt': wins.push({s, w: 3.4, y: [2.0, 13.5], o: {depth: 0.15, edge: 0.08, bar: 0.06, frame: C.sash, cols: 3, rows: 12}}); break;
      default: throw new Error(`vorkink: unknown element ${k}${s} on ${lay.tag}`);
    }
  }
  return {wins, marks};
}

type Surf = {type: string; rings: number[][][]};
/** Top of the shell walls on a line at s (the 3DBAG wall pieces within 1.3 m of its plane). */
function topsOn(a: P2, n: P2, u: P2, surfaces: Surf[]): (s: number) => number {
  const pcs: {s0: number; s1: number; top: number}[] = [];
  for (const sf of surfaces) {
    if (sf.type !== 'WallSurface') continue;
    const r = sf.rings[0];
    if (r.some(p => Math.abs((p[0] - a[0]) * n[0] + (p[2] - a[1]) * n[1]) > 1.3)) continue;
    const ss = r.map(p => (p[0] - a[0]) * u[0] + (p[2] - a[1]) * u[1]), s0 = Math.min(...ss), s1 = Math.max(...ss);
    if (s1 - s0 < 0.3 || Math.min(...r.map(p => p[1])) > 1) continue;
    pcs.push({s0, s1, top: Math.max(...r.map(p => p[1]))});
  }
  return s => Math.max(0, ...pcs.filter(p => s >= p.s0 - 0.05 && s <= p.s1 + 0.05).map(p => p.top));
}

/** Small projecting balcony: a concrete slab and a solid grey-green rail panel round three sides (`slab` false: a French
 * rail only, 12 cm proud). */
function balconyMark(b: BuildingTools, F: FR, m: Mark) {
  if (m.slab) {
    const y = m.y - 0.6, d = 0.6;
    slab(b, F.f, m.s, y - 0.12, m.w + 0.1, 0.12, d, C.soffit);
    slab(b, F.f, m.s, y, m.w, 0.85, 0.03, C.rail, d - 0.03);
    for (const e of [-1, 1]) slab(b, F.f, m.s + e * (m.w / 2 - 0.015), y, 0.03, 0.85, d - 0.03, C.rail);
  } else slab(b, F.f, m.s, m.y - 0.1, m.w, 0.7, 0.03, C.rail, 0.1);
}

/** The deep eaves: a pale box 0.32 m tall to 0.95 m out, its top 13 cm over the roof edge (flush with the
 * 3DBAG roof it z-fought the deck; its back 12 cm inside the wall, which it z-fought at the plane). */
const eaves = (b: BuildingTools, F: FR, s0: number, s1: number, top: number) => slab(b, F.f, (s0 + s1) / 2, top - 0.19, s1 - s0, 0.32, 1.07, C.soffit, -0.12);

function makeFront(lay: Layout, surfaces: Surf[]): Front {
  const a = lay.a, b = lay.b, n = normalOf(a, b), len = Math.hypot(b[0] - a[0], b[1] - a[1]), u: P2 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const top = topsOn(a, n, u, surfaces), tall = (s: number) => top(s) > LINK_TOP;
  const {wins, marks} = openings(lay, len, tall);
  const dark = lay.dark ?? [];
  const cuts = [...new Set([0, len, ...dark.flat().map(v => Math.max(0, Math.min(len, v)))])].sort((x, y) => x - y);
  const segs: Seg[] = [];
  for (let k = 0; k + 1 < cuts.length; k++) {
    const [p, q] = [cuts[k], cuts[k + 1]], m = (p + q) / 2;
    if (q - p < 0.01) continue;
    const isDark = dark.some(([x, y]) => m > x && m < y);
    segs.push({s: [p, q], bands: isDark ? [[1.45, C.brick], [99, C.dark]] : [[99, C.brick]], wins: wins.filter(w => w.s >= p && w.s < q)});
  }
  return {tag: lay.tag, a, b, n, ownEdge: true, segs, extra: (bb, F) => {
    for (const m of marks) balconyMark(bb, F, m);
    // eaves along the tall pieces; a white gutter board along the link
    const step = 0.5;
    let run: [number, number, number] | null = null;
    const flush = () => { if (run) { if (run[2] > LINK_TOP) eaves(bb, F, run[0], run[1], run[2]); else if (run[2] > 2) slab(bb, F.f, (run[0] + run[1]) / 2, run[2] - 0.22, run[1] - run[0], 0.22, 0.45, C.soffit, 0); } run = null; };
    for (let s = 0; s < len; s += step) {
      const s1 = Math.min(len, s + step), h = top((s + s1) / 2);
      if (run && Math.abs(run[2] - h) < 0.25) run[1] = s1; else { flush(); if (h > 0) run = [s, s1, h]; }
    }
    flush();
  }};
}

function build(b: BuildingTools, raw0: Src, part: Part) {
  const dd = dropDoubledWalls(raw0.surfaces as Surf[], raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const split = feet.map(f => splitSteppedWalls([f as never])), pandOf = split.flatMap((l, i) => l.map(() => dd.pands[i]));
  const src: Shell = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};
  const fronts = LAYOUTS[part].map(lay => makeFront(lay, src.surfaces as Surf[]));
  const exposed = EXPOSED[part].map(([a, c]) => ({a, c, n: normalOf(a, c)}));
  const isExposed = (w: {n: P2; cx: number; cz: number}) => exposed.some(e => onLine(e.a, e.c, e.n, w.cx, w.cz, w.n));
  const pv = PAVILION[part];
  const inPavilion = (w: {cx: number; cz: number; yt: number}) => !!pv && w.yt < 5 && w.cx > pv[0] && w.cx < pv[2] && w.cz > pv[1] && w.cz < pv[3];
  const gridOnly = (w: {n: P2; cx: number; cz: number}) => GRID_ONLY[part].some(([a, c]) => onLine(a, c, normalOf(a, c), w.cx, w.cz, w.n));
  const gallery = (): Zone => ({bands: [[99, C.brick]], rows: ROWS.map((y, r) => ({y: r === 0 ? y : [y[0] - 0.9, y[1]] as [number, number], pitch: 3.6, w: r === 0 ? 1.6 : 2.4,
      o: WIN(r === 0 ? 2 : 2.9, r === 0 ? {} : {colsAt: [0.9, 0.95], bars: [2.45]})})),
    extra: (bb, F, w) => {
      // the access galleries on the three upper floors: a concrete deck 1.4 m out with a pale balustrade
      for (let r = 1; r < ROWS.length; r++) {
        const y = ROWS[r][0] - 0.9;
        slab(bb, F.f, F.len / 2, y - 0.16, F.len, 0.16, 1.4, C.soffit);
        slab(bb, F.f, F.len / 2, y, F.len, 1.0, 0.05, C.gallery, 1.35);
      }
      eaves(bb, F, 0, F.len, w.yt);
    }});
  const plainGrid = (h: number): Zone => ({bands: [[99, C.brick]], rows: h > LINK_TOP ? ROWS.map(y => ({y, pitch: 2.8, w: 1.2, o: WIN(y[1] - y[0])}))
    : [{y: LINK, pitch: 3.4, w: 1.2, o: WIN(2)}], extra: (bb, F, w) => { if (w.yt > LINK_TOP) eaves(bb, F, 0, F.len, w.yt); }});
  buildHandBlock(b, {
    src, fronts, wall: C.brick, roof: C.flat, ledge: C.soffit, setbackAbove: 99, setbackColour: C.brick,
    gridDefaults: {depth: 0.2, edge: 0.07, frame: C.sash},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flat),
    zoned: w => {
      if (inPavilion(w) && w.len > 1.5)
        return {bands: [[99, C.render]], rows: [{y: [0.45, 2.75], pitch: 3.2, w: 2.5, o: {depth: 0.15, edge: 0.07, frame: C.render, bars: [2.0]}}],
          extra: (bb, F) => slab(bb, F.f, F.len / 2, 2.95, F.len, 0.35, 0.12, C.fascia)};
      if (!isExposed(w) || w.yb > 1 || w.len < 2.2) return null;
      if (w.yt > LINK_TOP && w.len >= 4 && !gridOnly(w)) return gallery();
      return plainGrid(w.yt);
    },
    plain: w => (!isExposed(w) && !inPavilion(w)) || w.yt - w.yb < 2.6 || w.len < 2.2,
  });
  resetFaces();
  flushFaces(b);
}

export const VORKINK_IDS = ['vorkink-burenstraat', 'vorkink-bourbonstraat', 'vorkink-doormanstraat', 'vorkink-burenstraat-oost'] as const;
const SOURCES: Record<(typeof VORKINK_IDS)[number], [unknown, Part]> = {
  'vorkink-burenstraat': [burenSource, 'buren'], 'vorkink-bourbonstraat': [bourbonSource, 'bourbon'],
  'vorkink-doormanstraat': [doormanSource, 'doorman'], 'vorkink-burenstraat-oost': [oostSource, 'oost'],
};
export const buildVorkink = (id: string) => (_w: number, _d: number, b: BuildingTools) => {
  const [s, p] = SOURCES[id as (typeof VORKINK_IDS)[number]];
  build(b, s as Src, p);
};
