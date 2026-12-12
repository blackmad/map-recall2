import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {houseShells, isParty} from './canal-ensemble-kit';
import {neckGable} from './neck-gable';
import {frontFlightSteps, stoop, stoopFront} from './canal-front-kit';
import type {Frame} from './nearbar-kit';
import source from './prins-hendrikkade-142-152-footprints.json';

/**
 * Prins Hendrikkade 142-152, the quay front between the Schippersstraat and the Kalkmarkt facing the Oosterdok (eleven
 * contiguous panden of the Binnenkant / Prins Hendrikkade monument ensemble). BAG addresses per pand (api.data.amsterdam.nl
 * verblijfsobjecten): 0 = #152 (0363100012170244), 1 = #151 (…243), 2 = #150 (…242), 3 = #149 (…241), 4 = #148 (…248),
 * 5 = #147 (…247, not a monument), 6 = #146 (…249), 7 = #145 (…245), 8 = #144 (…246), 9 = #143 (…512), 10 = #142 (…513).
 *
 * Laid out from rectified Gemeente Amsterdam panoramas (CC BY 4.0) of THIS front on a metre grid: the January 2025 leaf-off
 * run b_20250108_1041_Track08_Sphere_00184 / _00181 / _00178 / _00175 / _00173 (18 m out on the quay, obliquity 0-11 deg),
 * checked against the June 2025 recording_2025-06-17_08-04-10_03930 / _03922. s runs along the front from its SE end (the
 * Kalkmarkt side; #153 starts at s 3.5, #152 at 6.89), the viewer's left; y from the street. House order checked against BAG:
 * the crop's party lines fall within 0.2 m of the BAG ones. Register texts (RCE 4178-4186, gemeentelijk 202060) read per house.
 *  - #152 (6.89..12.57): brown brick over a white stucco pui with three round-arched openings (door on the right), three bays
 *    on three storeys, white cornice 12.3..13.85, a pointed slate dormer with its light and hoist hood (register: rechte lijst
 *    met dakvoorschot, hardstenen pui);
 *  - #151 (12.57..17.26): a white shop pui to 5.0 in three bays, brown brick above with three bays on two storeys and the
 *    tripartite light on the top storey, the white entablature it shares with #150, a flat-topped roof;
 *  - #150 (17.26..21.99): brown brick, three bays, the door up the right with its fanlight, basement lights, white sashes on four
 *    storeys, the entablature to 14.45 and a pointed dormer (register: gesneden deur, kalf, snijraamhek);
 *  - #149 (21.99..26.76): A.D. van Oort's 1916 red brick front (gemeentelijk 202060: three axes, three storeys, the door at
 *    the left party wall up two steps), cream stone bands, small-paned upper lights, the plaque, a segmental crest;
 *  - #148 (26.76..31.47): brown brick, three bays on four storeys, the raised white cornice (verhoogde lijst) with its arched
 *    middle and lunette;
 *  - #147 (31.47..37.69, not a monument; closes the row): grey-white stucco, the wide four-light ground window, the door with
 *    three slit lights over it, two storeys of three bays, an attic with two humped ends each with an oculus;
 *  - #146 (37.69..43.99): near-black brick, three wide bays of small-paned sashes, the two shop windows and the door, two
 *    octagonal windows flanking the middle light, a bell-shaped gable with a brick-coped segmental top (register: rollagentop)
 *    and the hoist beam;
 *  - #145 (43.99..50.27): near-black brick, three bays on four storeys, the white door case with its fanlight (empire
 *    deurpartij), the string course, the white entablature 14.95..16.6;
 *  - #144 (50.27..56.52): near-black brick, the richly carved neck gable with white wing pieces (vleugelstukken) and vases,
 *    the neck light, the white door case with the ornamented fanlight over its stoop;
 *  - #143 (56.52..62.7): sandstone front, three bays on four storeys, the attic lights between four carved consoles under the
 *    straight cornice, the empire door with its fanlight up the stoop, a hipped roof;
 *  - #142 (62.7..75.2): Suys' 1828 four-axis front (register 4178): cream stucco over a grey plinth, the door with its stoop,
 *    the balcony on consoles with its railing across the front, the tall French windows, the lettered band, the top storey and
 *    the carved frieze with consoles under the cornice.
 * Roofs: each house whole from its BAG footprint (`houseShells`): saddles behind the cornices, gable-fronted saddles behind
 * #146's and #144's gables (`across`), flat-topped roofs on #151, #149 and #142, rear wings flat at their 3DBAG heights.
 * The end walls stand against #153 and #141 (both left to the tiles). Not drawn: the carving of #144's gable and #142's frieze,
 * the lettering of #142's band (the band is drawn plain), shop signs, the hotel sign on #145's roof, the roof terrace rail.
 */
const C = {
  brick: 'brick',
  red: 'red',
  black: 'greyBrick',
  stone: 'stone',
  stucco: 'pink',
  cream: 'ochre',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  door: 'bronze',
  roof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (cols = 2, rows = 2): OpenOpts => ({depth: 0.17, edge: 0.08, bar: 0.05, frame: C.frame, cols, rows});
/** A door; `transom` is the transom bar's height above the door's foot. */
const DOOR = (back: Col = C.dark, transom?: number, cols = 1): OpenOpts =>
  ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: transom === undefined ? [] : [transom], back});
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts): Win[] => ys.flatMap(y => cols.map(s => ({s, w, y, o})));
/** A round-ish head: a segmental arch springing `rise` under the opening's top (kept under half the width). */
const arched = (w: Win, rise: number): Win => ({...w, head: {spring: w.y[1] - Math.min(rise, w.w / 2 - 0.05), segmental: true}});
/**
 * #144's first column stands on the cut houseShells makes in its front at s 51.50 (the wall pieces are not one plane for
 * the openings gate there): the window as its two lights either side of the cut, the cut reading as the middle post.
 */
const pair = (w: Win, at = 51.5): Win[] => [
  {...w, s: (w.s - w.w / 2 + at - 0.08) / 2, w: at - 0.08 - (w.s - w.w / 2), no: true},
  {...w, s: (at + 0.08 + w.s + w.w / 2) / 2, w: w.s + w.w / 2 - at - 0.08, no: true},
] as Win[];
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

/** A light on a gable, dormer or entablature solid: frame bars round a dark pane, `mull` mullions. */
function gableLight(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, out: number, mull = 0) {
  const e = 0.08;
  slab(b, F.f, s, y0 + e, w - 2 * e, y1 - y0 - 2 * e, 0.06, C.dark, out);
  for (const t of [s - w / 2 + e / 2, s + w / 2 - e / 2]) slab(b, F.f, t, y0, e, y1 - y0, 0.1, C.frame, out);
  for (const y of [y0, y1 - e]) slab(b, F.f, s, y, w - 2 * e, e, 0.1, C.frame, out);
  for (let k = 1; k <= mull; k++) slab(b, F.f, s - w / 2 + (w * k) / (mull + 1), y0 + e, 0.06, y1 - y0 - 2 * e, 0.1, C.frame, out);
}

/** A segment of a circle over [-half, half] rising `rise` (a crest, a hump or a lunette head), `n` steps. */
const segment = (half: number, rise: number, n = 10): [number, number][] => {
  const R = (half * half + rise * rise) / (2 * rise);
  const pts: [number, number][] = [[-half, 0]];
  for (let k = 1; k < n; k++) { const x = -half + (2 * half * k) / n; pts.push([x, rise - R + Math.sqrt(R * R - x * x)]); }
  pts.push([half, 0]);
  return pts;
};
/** A regular octagon of circumradius r centred on (0, 0). */
const octagon = (r: number): [number, number][] => Array.from({length: 8}, (_, k) => {
  const a = Math.PI / 8 + (k * Math.PI) / 4; return [r * Math.cos(a), r * Math.sin(a)];
});

/**
 * The BAG front pressed onto the one street line: every vertex within `tol` of it (either side) snapped onto it, and the
 * vertices left between two on-line neighbours removed (one straight front wall per house, so a window is not split).
 */
function onStreet(ring: number[][], a: P2, n: P2, tol = 0.4): number[][] {
  const off = (p: number[]) => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1];
  const snapped = ring.map(p => { const o = off(p); return o > -tol ? [p[0] - n[0] * o, p[1] - n[1] * o] : p; })
    .filter((p, i, r) => { const q = r[(i + r.length - 1) % r.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-3; });
  const on = (p: number[]) => Math.abs(off(p)) < 1e-6;
  return snapped.filter((p, i) => !(on(p) && on(snapped[(i + snapped.length - 1) % snapped.length]) && on(snapped[(i + 1) % snapped.length])));
}

/** A stone landing with its steps straight out to the pavement and no railing (as #147 and #142 have). */
function plainSteps(b: BuildingTools, F: Frame, t: number, w: number, top: number, depth: number, n: number, col: Col) {
  slab(b, F, t, 0, w, top, depth, col, 0);
  for (const st of frontFlightSteps(top, depth, n)) slab(b, F, t, 0, w, st.top, st.run + 0.01, col, st.out);
}

export function buildPrinsHendrikkade142152(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  // the street line: the BAG front runs 0.02 m behind (at #152) to 0.23 m in front (at #142) of the SE-NW chord
  const U0 = norm2(-0.7355, -0.6776);
  const N0: P2 = [-U0[1], U0[0]];
  const T0: P2 = [14.843, -2.663];
  const A: P2 = [T0[0] - N0[0] * 0.045, T0[1] - N0[1] * 0.045];
  const B: P2 = [T0[0] + U0[0] * 75.2 + N0[0] * 0.23, T0[1] + U0[1] * 75.2 + N0[1] * 0.23];
  const U = norm2(B[0] - A[0], B[1] - A[1]);
  const N: P2 = [-U[1], U[0]];
  const street = {a: A, n: N};
  const rings = raw0.nativeRings.map(r => onStreet(r, A, N));
  const roofs = houseShells(feet, raw0.surfacePand, rings, street, {
    0: {depth: 15, eaves: 13.85, ridge: 16.6, rear: 8.0},
    1: {depth: 15, eaves: 14.45, ridge: 15.3, run: 1.2, rear: 7.7},
    2: {depth: 15, eaves: 14.45, ridge: 16.4, rear: 12.0},
    3: {depth: 21, eaves: 13.3, ridge: 13.6, run: 0.4, rear: 9.0},
    4: {depth: 15, eaves: 15.0, ridge: 16.7, rear: 11.0},
    5: {depth: 21, eaves: 13.9, ridge: 15.3, rear: 12.5},
    6: {depth: 20, eaves: 14.0, ridge: 18.4, across: true, rear: 5.0},
    7: {depth: 21, eaves: 16.6, ridge: 18.5, rear: 12.0},
    8: {depth: 21, eaves: 14.95, ridge: 18.9, run: 2.5, rear: 14.0},
    9: {depth: 27, eaves: 18.1, ridge: 20.4, rear: 6.0},
    10: {depth: 24, eaves: 22.2, ridge: 22.4, run: 0.4, rear: 16.5},
  });
  const partyWall = isParty(roofs.party);
  // houseShells cuts each front at the creases of its roof: every opening runs on across a piece's end, so a window on a
  // cut is drawn whole, not as two narrowed halves
  // houseShells leaves a zero-area roof sliver in #144's front plane (its footprint's skewed front corner): dropped
  const area = (r: number[][]) => {
    let x = 0, y = 0, z = 0;
    for (let i = 0; i < r.length; i++) {
      const a = r[i], c = r[(i + 1) % r.length];
      x += (a[1] - c[1]) * (a[2] + c[2]); y += (a[2] - c[2]) * (a[0] + c[0]); z += (a[0] - c[0]) * (a[1] + c[1]);
    }
    return Math.hypot(x, y, z) / 2;
  };
  const keep = roofs.surfaces.map(f => area(f.rings[0]) > 1e-4);
  const src: Src = {...raw0, surfacePand: roofs.pands.filter((_, i) => keep[i]), surfaces: roofs.surfaces.filter((_, i) => keep[i])};

  const front: Front = {
    tag: 'w01-42',
    a: A,
    b: B,
    n: N,
    ownEdge: true,
    segs: [
      { // #152: white stucco pui with three round-arched openings, brown brick above, three bays on three storeys
        s: [6.89, 12.57],
        bands: [[3.95, C.stone], [99, C.brick]],
        wins: [
          arched({s: 7.92, w: 1.15, y: [0.6, 3.2], o: SASH(2, 2)}, 0.5),
          arched({s: 9.67, w: 1.15, y: [0.6, 3.2], o: SASH(2, 2)}, 0.5),
          arched({s: 11.42, w: 1.1, y: [0.05, 3.2], o: DOOR(C.dark, 2.15)}, 0.5),
          ...cells([7.85, 9.66, 11.43], 1.2, [[4.15, 7.0]], SASH(2, 3)),
          ...cells([7.85, 9.66, 11.43], 1.2, [[7.5, 9.5], [10.1, 11.8]], SASH(2, 2)),
        ],
      },
      { // #151: the white shop pui in three bays, brown brick above, the tripartite light on the top storey
        s: [12.57, 17.26],
        bands: [[5.0, C.stone], [99, C.brick]],
        wins: [
          ...cells([13.4, 16.4], 0.95, [[0.6, 2.0]], SASH(2, 1)),
          {s: 14.9, w: 1.2, y: [0.05, 2.0], o: DOOR(C.dark)},
          ...cells([13.4, 16.4], 0.95, [[2.5, 4.5]], SASH(2, 2)),
          {s: 14.9, w: 1.25, y: [2.5, 4.5], o: SASH(2, 2)},
          ...cells([13.42, 14.89, 16.36], 1.05, [[5.6, 7.6], [8.25, 10.0]], SASH(2, 2)),
          {s: 14.87, w: 2.27, y: [10.65, 12.3], o: {...SASH(3, 2), colsAt: [0.55, 1.72]}},
        ],
      },
      { // #150: brown brick, two windows and the door with its fanlight, basement lights, three bays on three storeys
        s: [17.26, 21.99],
        bands: [[99, C.brick]],
        wins: [
          ...cells([18.12, 19.62], 1.05, [[1.3, 4.7]], SASH(2, 3)),
          ...cells([18.12, 19.62], 0.9, [[0.3, 0.9]], SASH(2, 1)),
          {s: 21.15, w: 1.0, y: [0.05, 2.85], o: DOOR(C.dark)},
          arched({s: 21.15, w: 1.05, y: [3.05, 4.7], o: SASH(2, 1)}, 0.3),
          ...cells([18.12, 19.62, 21.15], 1.05, [[5.75, 7.95], [8.2, 10.4]], SASH(2, 3)),
          ...cells([18.12, 19.62, 21.15], 1.05, [[11.25, 12.45]], SASH(2, 2)),
        ],
      },
      { // #149: Van Oort's red brick front, the round-arched door at the left party wall, small-paned upper lights
        s: [21.99, 26.76],
        bands: [[99, C.red]],
        wins: [
          arched({s: 22.88, w: 1.0, y: [0.75, 2.95], o: DOOR(C.door)}, 0.45),
          ...cells([24.34, 25.79], 1.13, [[1.4, 3.1]], SASH(3, 2)),
          ...cells([22.88, 24.34, 25.79], 1.13, [[3.35, 4.25]], SASH(3, 1)),
          ...cells([22.88, 24.34, 25.79], 1.13, [[5.65, 8.35]], {...SASH(2, 1), bars: [1.85]}),
          ...cells([22.88, 24.34, 25.79], 1.13, [[10.2, 12.0]], SASH(3, 2)),
        ],
      },
      { // #148: brown brick, three bays on four storeys, the door on the right with its transom light, basement lights
        s: [26.76, 31.47],
        bands: [[99, C.brick]],
        wins: [
          ...cells([27.54, 29.08], 1.08, [[1.2, 3.8]], SASH(2, 2)),
          ...cells([27.54, 29.08], 0.9, [[0.1, 0.55]], SASH(2, 1)),
          {s: 30.6, w: 0.95, y: [0.65, 3.0], o: DOOR(C.door)},
          {s: 30.6, w: 0.95, y: [3.2, 3.8], o: SASH(1, 1)},
          ...cells([27.54, 29.08, 30.6], 1.08, [[4.75, 7.2], [8.4, 10.3], [11.6, 13.2]], SASH(2, 2)),
        ],
      },
      { // #147: grey-white stucco over a grey basement, the four-light ground window, the door with its slit lights
        s: [31.47, 37.69],
        bands: [[1.1, C.plinth], [99, C.stucco]],
        wins: [
          {s: 33.6, w: 3.15, y: [1.8, 4.6], o: {...SASH(4, 1), bars: [2.05]}},
          {s: 33.0, w: 0.9, y: [0.15, 0.85], o: SASH(2, 1)},
          arched({s: 36.66, w: 1.0, y: [1.15, 3.5], o: DOOR(C.dark)}, 0.45),
          {s: 36.66, w: 1.1, y: [3.9, 4.75], o: SASH(3, 1)},
          ...cells([32.58, 34.6, 36.66], 1.12, [[6.2, 8.3], [9.4, 11.67]], SASH(2, 2)),
        ],
      },
      { // #146: near-black brick, the door and two shop windows, three wide bays of small-paned sashes, the middle light
        s: [37.69, 43.99],
        bands: [[99, C.black]],
        wins: [
          {s: 38.78, w: 1.2, y: [0.95, 3.3], o: DOOR(C.dark)},
          {s: 38.78, w: 1.45, y: [3.5, 5.95], o: SASH(3, 2)},
          ...cells([40.75, 42.74], 1.48, [[1.7, 5.95]], {...SASH(3, 1), bars: [2.25]}),
          {s: 40.75, w: 1.3, y: [0.05, 0.75], o: SASH(2, 1)},
          ...cells([38.78, 40.75, 42.74], 1.47, [[6.4, 8.75], [9.3, 11.6]], SASH(3, 3)),
          {s: 40.75, w: 1.5, y: [12.0, 14.1], o: SASH(3, 3)},
        ],
      },
      { // #145: near-black brick, the empire door case with its fanlight, three bays on four storeys
        s: [43.99, 50.27],
        bands: [[99, C.black]],
        wins: [
          ...cells([45.13, 47.13], 1.37, [[1.95, 5.95]], {...SASH(2, 2), bars: [2.5]}),
          ...cells([45.13, 47.13], 1.2, [[0.15, 1.2]], SASH(2, 1)),
          {s: 49.13, w: 1.2, y: [1.2, 3.75], o: DOOR(C.dark)},
          {s: 49.13, w: 1.2, y: [3.95, 5.95], o: SASH(2, 2)},
          ...cells([45.13, 47.13, 49.13], 1.37, [[6.5, 8.95]], SASH(2, 3)),
          ...cells([45.13, 47.13, 49.13], 1.37, [[9.75, 11.85], [12.6, 14.2]], SASH(2, 2)),
        ],
      },
      { // #144: near-black brick, two tall ground windows, the door with its ornamented fanlight, three bays on three storeys
        s: [50.27, 56.52],
        bands: [[99, C.black]],
        wins: [
          ...pair({s: 51.32, w: 1.36, y: [2.1, 5.9], o: {...SASH(1, 2), bars: [2.55]}}), // top 0.3 m short: the openings gate reads the full height past the cut's silhouette
          {s: 53.28, w: 1.36, y: [2.1, 6.2], o: {...SASH(2, 2), bars: [2.55]}},
          ...pair({s: 51.32, w: 1.1, y: [0.1, 0.95], o: SASH(1, 1)}),
          {s: 53.28, w: 1.1, y: [0.1, 0.95], o: SASH(2, 1)},
          {s: 55.23, w: 1.13, y: [1.25, 4.05], o: DOOR(C.dark)},
          {s: 55.23, w: 1.13, y: [4.25, 6.2], o: SASH(2, 2)},
          ...[[7.2, 9.45], [10.1, 12.2]].flatMap(y => pair({s: 51.32, w: 1.36, y: y as [number, number], o: SASH(1, 3)})),
          ...cells([53.28, 55.23], 1.36, [[7.2, 9.45], [10.1, 12.2]], SASH(2, 3)),
          ...pair({s: 51.32, w: 1.36, y: [12.95, 14.3], o: SASH(1, 2)}),
          ...cells([53.28, 55.23], 1.36, [[12.95, 14.3]], SASH(2, 2)),
        ],
      },
      { // #143: sandstone front over a grey basement, the empire door up the stoop, three bays on four storeys, attic lights
        s: [56.52, 62.7],
        bands: [[1.45, C.plinth], [99, C.stucco]],
        wins: [
          {s: 57.65, w: 1.2, y: [1.5, 4.3], o: DOOR(C.dark)},
          {s: 57.65, w: 1.2, y: [4.6, 6.4], o: SASH(2, 2)},
          ...cells([59.56, 61.52], 1.33, [[2.4, 6.4]], {...SASH(2, 2), bars: [2.0]}),
          {s: 61.52, w: 1.1, y: [0.15, 1.1], o: SASH(2, 1)},
          ...cells([57.65, 59.56, 61.52], 1.34, [[7.1, 9.65], [10.35, 12.35], [13.0, 15.05]], SASH(2, 3)),
          ...cells([57.65, 61.52], 1.3, [[16.1, 17.05]], SASH(2, 1)),
          {s: 59.56, w: 1.3, y: [15.45, 17.05], o: SASH(2, 2)},
        ],
      },
      { // #142: cream stucco over the grey plinth, four axes: the door, the French windows, the top storey
        s: [62.7, 75.2],
        bands: [[1.15, C.plinth], [99, C.cream]],
        wins: [
          ...cells([64.45, 70.62, 73.42], 1.6, [[2.1, 5.75]], SASH(2, 3)),
          ...cells([64.45, 70.62, 73.42], 1.2, [[0.2, 1.1]], SASH(2, 1)),
          {s: 67.6, w: 1.6, y: [1.2, 4.65], o: DOOR(C.dark, undefined, 2)},
          {s: 67.6, w: 1.6, y: [4.75, 5.75], o: SASH(2, 1)},
          ...cells([64.45, 67.6, 70.62, 73.42], 1.65, [[6.75, 11.0]], SASH(2, 4)),
          ...cells([64.45, 67.6, 70.62, 73.42], 1.65, [[15.15, 19.15]], SASH(2, 3)),
        ],
      },
    ],
    extra: (t, F) => {
      // #152: the white cornice, the pointed slate dormer with its light and hoist hood
      longBand(t, F, 6.89, 12.57, 3.8, 3.95, 0.1, C.stone);
      longBand(t, F, 6.89, 12.57, 12.3, 13.55, 0.12, C.stone);
      longBand(t, F, 6.89, 12.57, 13.55, 13.85, 0.35, C.stone);
      poly(t, F.f, 9.85, 13.85, [[-1.75, 0], [1.75, 0], [0, 1.85]], 0.5, C.roof, -0.5);
      gableLight(t, F, 9.85, 1.15, 13.9, 14.75, 0, 1);
      slab(t, F.f, 9.85, 15.55, 0.35, 1.05, 0.9, C.roof, -0.55);
      // #151 and #150: the shared white entablature; #150's pointed dormer and hoist
      longBand(t, F, 12.57, 21.99, 12.75, 14.1, 0.12, C.stone);
      longBand(t, F, 12.57, 21.99, 14.1, 14.45, 0.38, C.stone);
      longBand(t, F, 12.57, 17.26, 4.85, 5.0, 0.12, C.stone);
      poly(t, F.f, 19.68, 14.45, [[-0.7, 0], [0.7, 0], [0, 0.95]], 0.5, C.roof, -0.6);
      slab(t, F.f, 19.68, 15.0, 0.3, 0.5, 0.8, C.roof, -0.55);
      // #149: the cream stone bands, the plaque, the stoop, the segmental crest with its coping
      for (const [y0, y1] of [[4.4, 4.6], [5.4, 5.6], [8.5, 8.7], [12.15, 12.4]]) longBand(t, F, 21.99, 26.76, y0, y1, 0.06, C.stone);
      slab(t, F.f, 24.34, 4.65, 0.75, 0.55, 0.06, C.stone, 0);
      // two steps straight out before the arched door, a rail each side (recording_2025-06-17_08-04-10_04081, June 2025)
      stoopFront(t, F.f, {t: 22.88, w: 1.4, top: 0.75, depth: 0.5, n: 2, stone: C.plinth, rail: C.roof});
      poly(t, F.f, 24.375, 13.3, segment(2.385, 0.5), 0.35, C.red, -0.35);
      poly(t, F.f, 24.375, 13.3, segment(2.385, 0.5).map(([x, y]) => [x, y + 0.1] as [number, number]), 0.1, C.stone, 0);
      // #148: the raised white cornice with its arched middle, the lunette, the crowning ornament; the stoop
      longBand(t, F, 26.76, 31.47, 13.85, 14.7, 0.12, C.stone);
      longBand(t, F, 26.76, 31.47, 14.7, 15.0, 0.35, C.stone);
      poly(t, F.f, 29.08, 15.0, segment(0.9, 0.8), 0.3, C.stone, 0);
      gableLight(t, F, 29.08, 1.0, 13.9, 14.7, 0.12, 0);
      slab(t, F.f, 29.08, 15.8, 0.3, 0.35, 0.3, C.stone, 0);
      // the low railed stoop straight out between the basement light wells (04081)
      stoopFront(t, F.f, {t: 30.6, w: 1.25, top: 0.65, depth: 0.6, n: 2, stone: C.plinth, rail: C.roof});
      // #147: the head moulding of the ground window, the cornice, the attic coping and its two humps with oculi; the stoop
      longBand(t, F, 31.47, 35.6, 1.1, 1.75, 0.1, C.plinth);
      longBand(t, F, 31.6, 35.4, 4.75, 4.95, 0.1, C.stone);
      longBand(t, F, 31.47, 37.69, 12.75, 13.0, 0.15, C.stone);
      longBand(t, F, 31.47, 37.69, 13.75, 13.9, 0.12, C.stone);
      for (const s of [32.45, 36.6]) {
        poly(t, F.f, s, 13.9, segment(0.95, 0.8), 0.3, C.stucco, -0.3);
        poly(t, F.f, s, 14.25, octagon(0.2), 0.05, C.dark, 0);
      }
      // the stone landing with its steps straight out, no railing (04079)
      plainSteps(t, F.f, 36.66, 1.5, 1.15, 0.4, 3, C.plinth);
      // #146: the lintels of the middle column, the octagonal windows, the bell gable (neck gable stand-in, brick-coped
      // segmental top), its light and the hoist beam; the stoop
      for (const y of [8.95, 11.65]) slab(t, F.f, 40.75, y, 1.55, 0.35, 0.06, C.stone, 0);
      for (const s of [38.71, 42.75]) {
        poly(t, F.f, s, 13.1, octagon(0.6), 0.06, C.frame, 0);
        poly(t, F.f, s, 13.1, octagon(0.5), 0.12, C.dark, 0);
      }
      neckGable(t, F.f, {x0: 37.72, x1: 43.96, axis: 40.75, neckHalf: 1.0, shoulderY: 14.0, clawTopY: 17.1, corniceY: 18.0, corniceH: 0.12,
        corniceHalf: 1.12, apexY: 18.6, crown: 'segment', thick: 0.4, footScroll: false}, {wall: C.black, trim: C.black});
      gableLight(t, F, 40.75, 0.85, 14.95, 16.1, 0, 1);
      slab(t, F.f, 40.75, 17.2, 0.18, 0.18, 0.7, C.dark, 0);
      // the railed landing, its flight down east along the front over the basement light well (04079)
      stoop(t, F.f, {t0: 38.1, t1: 39.45, top: 0.95, depth: 1.0, flights: [{t: 39.45, dir: 1, n: 3}], stone: C.plinth, rail: C.roof});
      // #145: the empire door case, the string course, the white entablature
      for (const s of [48.43, 49.83]) slab(t, F.f, s, 1.2, 0.18, 4.85, 0.12, C.stone, 0);
      slab(t, F.f, 49.13, 6.0, 1.6, 0.25, 0.2, C.stone, 0);
      longBand(t, F, 43.99, 50.27, 6.3, 6.45, 0.08, C.stone);
      longBand(t, F, 43.99, 50.27, 14.95, 15.95, 0.12, C.stone);
      longBand(t, F, 43.99, 50.27, 15.95, 16.6, 0.4, C.stone);
      // the railed landing, its flight down west along the front (04076)
      stoop(t, F.f, {t0: 48.45, t1: 49.85, top: 1.2, depth: 1.1, flights: [{t: 48.45, dir: -1, n: 4}], stone: C.plinth, rail: C.roof});
      // #144: the white door case, the stoop, the carved neck gable with white wing pieces, the neck light, the vases
      for (const s of [54.3, 56.15]) slab(t, F.f, s, 1.2, 0.3, 5.4, 0.15, C.stone, 0);
      slab(t, F.f, 55.23, 6.55, 2.2, 0.2, 0.25, C.stone, 0);
      // the hotel's landing, its red-carpeted flight down west along the front, rails (04076)
      stoop(t, F.f, {t0: 54.55, t1: 55.75, top: 1.2, depth: 1.1, flights: [{t: 54.55, dir: -1, n: 4}], stone: C.plinth, rail: C.roof});
      neckGable(t, F.f, {x0: 50.3, x1: 56.49, axis: 53.28, neckHalf: 1.55, shoulderY: 14.95, clawTopY: 16.9, corniceY: 19.05, corniceH: 0.15,
        corniceHalf: 1.75, apexY: 19.95, crown: 'segment', thick: 0.4, footScroll: false}, {wall: C.stone, trim: C.stone, neck: C.black});
      gableLight(t, F, 53.28, 1.27, 15.05, 16.3, 0, 1);
      for (const s of [50.75, 55.8]) slab(t, F.f, s, 15.5, 0.3, 0.9, 0.3, C.stone, 0);
      // #143: the stoop, the four carved consoles, the attic sill and the straight cornice
      // the landing before the empire door, its flight down west along the front, rails (04073, under scaffolding)
      stoop(t, F.f, {t0: 57.1, t1: 58.45, top: 1.45, depth: 1.2, flights: [{t: 57.1, dir: -1, n: 4}], stone: C.plinth, rail: C.roof});
      for (const s of [56.75, 58.6, 60.53, 62.45]) slab(t, F.f, s, 15.75, 0.45, 1.75, 0.3, C.stone, 0);
      longBand(t, F, 56.52, 62.7, 15.45, 15.6, 0.1, C.stone);
      longBand(t, F, 56.52, 62.7, 17.5, 18.1, 0.5, C.stone);
      // #142: the stoop, the balcony on consoles with its railing, the lettered band, the frieze with consoles, the cornice
      // the wide stone steps straight out, no railing (04073)
      plainSteps(t, F.f, 67.6, 2.6, 1.1, 0.7, 3, C.plinth);
      longBand(t, F, 62.7, 66.75, 1.15, 1.85, 0.1, C.plinth);
      longBand(t, F, 68.45, 75.2, 1.15, 1.85, 0.1, C.plinth);
      slab(t, F.f, 68.95, 6.3, 12.4, 0.4, 0.9, C.stone, 0);
      for (const s of [63.1, 66.1, 69.1, 72.0, 74.85]) slab(t, F.f, s, 5.75, 0.3, 0.55, 0.7, C.stone, 0);
      slab(t, F.f, 68.95, 7.62, 12.3, 0.06, 0.06, C.dark, 0.8);
      slab(t, F.f, 68.95, 6.82, 12.3, 0.05, 0.05, C.dark, 0.8);
      for (let k = 0; k <= 20; k++) slab(t, F.f, 62.85 + (12.2 * k) / 20, 6.7, 0.04, 0.95, 0.04, C.dark, 0.8);
      slab(t, F.f, 69.15, 12.75, 9.9, 0.9, 0.05, C.plinth, 0);
      longBand(t, F, 62.7, 75.2, 20.0, 21.7, 0.18, C.stone);
      for (const s of [63.0, 66.0, 69.1, 72.1, 74.9]) slab(t, F.f, s, 19.75, 0.55, 1.95, 0.4, C.stone, 0);
      longBand(t, F, 62.7, 75.2, 21.7, 22.2, 0.6, C.stone);
    },
  };

  for (const seg of front.segs) seg.wins = seg.wins.map(w => ('no' in w ? (({no: _n, ...r}) => r)(w as Win & {no: boolean}) : {...w, across: true}));

  // the row's end walls (against #153 at the SE, #141 at the NW) and the walls against the next house: plain
  const tOf = (w: {cx: number; cz: number}) => (w.cx - A[0]) * U[0] + (w.cz - A[1]) * U[1];
  const isEnd = (w: {n: P2; cx: number; cz: number}) => Math.abs(w.n[0] * U[0] + w.n[1] * U[1]) > 0.9 && (tOf(w) < 7.5 || tOf(w) > 74.6);
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    partyWall(w) || isEnd(w) || w.len < 2.5 || w.yt - w.yb < 3.0;

  // each house's own brick or render on its side and rear walls (the gable-fronted roofs' triangles included)
  const houseColour = (t: number): Col =>
    t < 21.99 ? C.brick : t < 26.76 ? C.red : t < 31.47 ? C.brick : t < 37.69 ? C.stucco : t < 56.52 ? C.black : t < 62.7 ? C.stucco : C.cream;

  // the rear walls (towards the Binnenkant lots): an inferred sash grid in the house's brick
  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows = ([[1.2, 2.9], [4.2, 6.0], [7.2, 9.0], [10.2, 12.0], [13.2, 15.0], [16.2, 18.0], [19.2, 21.0]] as [number, number][])
      .filter(y => y[0] >= w.yb + 0.3 && y[1] < w.yt - 0.6);
    return {bands: [[99, houseColour(tOf(w))]], rows: rows.map(y => ({y, pitch: 2.4, w: 1.05, o: {...SASH(2), depth: 0.15}}))};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [front],
    wall: C.brick,
    roof: C.roof,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    wallFor: w => houseColour(tOf(w)),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
