import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR, OpenOpts} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, longBand, retailBay, squareFrontTops, type P2, type Win} from './hand-block-kit';
/** An open retail bay from s0 to s1 (live retail, 2D sweep 2026-12-17): one void per shop, its lights and the pui piers
 *  between them gone; pui cornices and house doors stay. */
const bay = (s0: number, s1: number, top: number): Win => retailBay((s0 + s1) / 2, s1 - s0, [0.1, top]);
import {doorLeaf, ribbon} from './quay-row-kit';
import {houseShells, isParty} from './canal-ensemble-kit';
import {gableWall, type BellCrestSpec, type V2} from './shell-gable-fit';
import {along, bell, cells, cornice, dormer, faceWindow, footScroll, front, gableEndsOn, line, nearestRing, onFront, pair, stripesBetween,
  windowKinds, type Line} from './canal-monument-row-kit';
import source from './prins-hendrikkade-96-107-footprints.json';

/**
 * Prins Hendrikkade 96-107 (monument ensemble 7, Geldersekade / Prins Hendrikkade, row 1; lane mon-geldersekade-20261212): the
 * eleven monument panden of the quay row between the Schreierstoren and Kromme Waal, the front of the ensemble a rider sees
 * most. Two street fronts, measured on rectified crops (heights from the pavement, BAG's lines; s left to right as seen):
 *  - north, to the Prins Hendrikkade and the Schreierstoren (96's long side, 97, 98, 99): recording_2025-06-17_08-04-10_03845
 *    (19 m, shade) for heights, recording_2025-06-30_05-16-46_01900 (morning sun) for the brick, _01896 for 96's side;
 *  - east, to the Prins Hendrikkade and the Oosterdok (99's side, 100, 101, 102, 103; 104 is not a monument and is left to the
 *    city; 105, 106, 107): recording_2025-06-17_08-04-10_03855 (23 m) and _03863 (34 m); 103 and 105 behind street trees
 *    there, read from the January 2025 boat run (b_20250108_1041_Track08_Sphere_00108, _00111);
 *  - 96's front to the Geldersekade: recording_2025-06-17_08-04-10_03727 (7 m) and b_20250108_1349_Track19_Sphere_00453 (46 m).
 * House by house (register texts, RCE / Gemeente Amsterdam):
 *  - 96 / Geldersekade 1 (rm 1126, "klokgevel, derde kwart achttiende eeuw"): the bell on the Geldersekade front with its scroll
 *    blocks and hoist beam, three bays (BAG turns the left one 1.7 m to the north-west: drawn on BAG's two edges), the white pui;
 *    the long side on the Prins Hendrikkade: three storeys, a deep white cornice, a black-glazed pantile roof with two dormers;
 *  - 97 (rm 4149, "gevel onder rechte lijst, XIX A"): three bays, four storeys, the tall plain cream lijst;
 *  - 98 (gm 200274, 1890 Hollandse Renaissance): three bays, stone speklagen at the window heads, the stepped gable with its
 *    stone copings, the window across its foot under a blind half-round niche;
 *  - 99 (rm 4150, "hoekhuis vanwege de 17e eeuwse oeils-de-boeuf in de voorgevel"): the bell with its white outline, the two
 *    oeils-de-boeuf beside the gable window, the hoist beam; its east side four bays under a white cornice, a slate roof with a
 *    three-light dormer and a tall chimney;
 *  - 100 (rm 4151, "gepleisterd, onder rechte lijst met consoles XIXc"): the white stucco front, five bays, six consoles, the
 *    orange pantile roof with its dormer, the four-part shop pui;
 *  - 101 (rm 4153, "trapgevel, versierd met kleine blokjes en voorzien van een gevelsteen, XVIIa"): red brick, white block
 *    quoins and arches, white bands, the stepped gable, the tripled window, the gevelsteen over the pui;
 *  - 102 (rm 4154, "herbouwde gevel onder de oorspronkelijke gesneden rechte lijst met consoles, laat XVIIId"): five storeys,
 *    three bays of segmental-headed windows, the deep white cornice on four consoles;
 *  - 103 (gm 200275, 1938 front by C. de Geus under the old cornice on consoles): dark brick, three narrow bays, five storeys;
 *  - 105 (rm 4155, "lisenengevel, versierd met grote boogblokken (XVIIb) onder rollagentop (XIX A); pui XIX A"): the brick
 *    pilasters between three bays, the white arch blocks, the pointed top under a crown block, the white pui with pilasters;
 *  - 106 (rm 4156, "rechte lijst met consoles, XIXc"): painted near-black, three bays, the white cornice on four consoles;
 *  - 107 (rm 4157, "rechte lijst, XIX A"): three bays, the white entablature with its block frieze, the attic dormer, the
 *    banded brick ground storey with its segmental arches. Its long side on Kromme Waal was seen only at 35-40 deg: the kit's
 *    inferred grid there.
 * Roofs: houseShells for every pand (3DBAG's eaves and ridges per house; 96's saddle along the quay, 98, 99, 101 and 105 across
 * under their gables, the cornice fronts flat-decked); 96's and 99's fronts squared to their gable feet so the bells stand on a
 * level wall (squareFrontTops, keepRoof).
 * Not drawn: the shop signs and awnings (temporary), the wall anchors and house numbers (too small), the carving of the
 * consoles and 98's niche (plain blocks), 100's stucco rustication lines, the sculpted vases on 99's shoulders (blocks).
 */
const C = {
  h96: 'copper', h97: 'greyBrick', h98: 'bronze', h99: 'brick', h100: 'stone', h101: 'pink', h102: 'ochre', h103: 'sandstone',
  h105: 'gold', h106: 'blue', h107: 'green',
  // the white trim and plaster on the stone slot: the audit reads a `white` material as window joinery
  white: 'stone', stone: 'stone', frame: 'frame', dark: 'dark', slate: 'slate', pantile: 'red', fascia: 'concrete',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]};
const {SASH, DOOR, SHOP} = windowKinds(C.frame, C.dark);
/** The windows the street sees: a broad white box frame (kozijn) with the sashes set in it. `DARKT` dark sashes, two lights and
 *  a transom at `t` of the height (96, 97, 102, 103, 105, 107); `WHITET` white throughout, one light over two (106). */
const BOX = {depth: 0.2, edge: 0.13, bar: 0.075};
const DARKT = (h: number, t = 0.66, more: Partial<OpenOpts> = {}): OpenOpts => ({...BOX, frame: C.frame, barCol: C.dark, cols: 2, bars: [h * t], ...more});
const WHITET = (h: number, t = 0.66): OpenOpts => ({...BOX, frame: C.frame, cols: 2, bars: [h * t], colsTop: h * t});
/** a grid of box-frame windows whose transom follows each row's own height */
const boxes = (cols: number[], w: number, ys: [number, number][], kind: (h: number) => OpenOpts, head?: number): Win[] => ys.flatMap(y => cells(cols, w, [y], kind(y[1] - y[0]), head));
const FD = {frame: C.frame, dark: C.dark};
/** a double door with a glazed light over each leaf: the leaves up to `head`, the lights from there to `top` */
const doubleDoor = (s: number, w: number, head: number, top: number, frame: Col): Win[] => [
  {s, w, y: [0.1, head], o: {depth: 0.2, edge: 0.1, bar: 0.1, frame, back: C.dark, cols: 2}},
  {s, w, y: [head + 0.06, top], o: {depth: 0.2, edge: 0.08, bar: 0.1, frame, cols: 2}}];
/** a gabled roof dormer whose window is cut into its front: glass 10 cm back, a white box frame, dark bars (two lights, three
 *  panes high) */
function litDormer(b: BuildingTools, F: FR, s: number, y0: number, w: number, h: number, back: number) {
  const s0 = s - w / 2, s1 = s + w / 2, gw = w - 0.5, y: [number, number] = [y0 + 0.28, y0 + h - 0.17], gh = y[1] - y[0];
  gableWall(b, F.f, [[s0, y0], [s1, y0], [s1, y0 + h], [s0, y0 + h]], 0.2, C.white, 0, [{s, w: gw, y, back: 'glass', depth: 0.1}]);
  slab(b, F.f, s, y0, w, h, back - 0.2, C.white, -back);
  poly(b, F.f, s, y0 + h, [[-w / 2 - 0.08, 0], [w / 2 + 0.08, 0], [0, Math.min(0.6, w * 0.4)]], back + 0.2, C.white, -back - 0.05);
  slab(b, F.f, s, y[0], 0.06, gh, 0.05, C.dark, -0.1);
  for (const k of [1, 2]) slab(b, F.f, s, y[0] + gh * k / 3 - 0.03, gw, 0.06, 0.05, C.dark, -0.1);
}
/** the part of a front line from s0 to s1 */
const sub = (L: Line, s0: number, s1: number): Line => line(along(L, s0), along(L, s1));
/** distance along a line of a point */
const sOn = (L: Line, p: P2) => (p[0] - L.A[0]) * L.U[0] + (p[1] - L.A[1]) * L.U[1];
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});

/** a stepped gable from its foot `foot` (s0..s1 wide) up symmetric steps about `axis`: each [half width, top] */
function steppedOutline(s0: number, s1: number, foot: number, axis: number, steps: [number, number][]): V2[] {
  const right: V2[] = [[s1, foot]], left: V2[] = [[s0, foot]];
  let y = foot;
  for (const [h, top] of steps) {
    right.push([axis + h, y], [axis + h, top]);
    left.push([axis - h, y], [axis - h, top]);
    y = top;
  }
  const clean = (p: V2[]) => p.filter((q, k) => k === 0 || Math.hypot(q[0] - p[k - 1][0], q[1] - p[k - 1][1]) > 1e-6);
  return [[s0, foot], ...clean(right), ...clean(left).reverse().slice(0, -1)];
}
/** stone copings on the treads of a stepped gable and its top */
function stepCopings(b: BuildingTools, F: FR, axis: number, steps: [number, number][], col: Col) {
  steps.forEach(([h, top], k) => {
    const inner = k + 1 < steps.length ? steps[k + 1][0] : 0;
    if (k + 1 === steps.length) { slab(b, F.f, axis, top, 2 * h + 0.1, 0.12, 0.47, col, -0.37); return; }
    for (const sg of [-1, 1]) slab(b, F.f, axis + sg * (h + inner) / 2, top, h - inner + 0.1, 0.12, 0.47, col, -0.37);
  });
}
/** a relieving arch of `n` white blocks from spring to spring: each block stands square to the arch, brick shows between them */
function blockArch(b: BuildingTools, F: FR, s: number, w: number, spring: number, rise: number, n: number, col: Col, from = 0) {
  const R = (w * w / 4 + rise * rise) / (2 * rise), cy = spring + rise - R, a0 = Math.asin(Math.min(1, w / 2 / R));
  for (let k = 0; k < n; k++) {
    const a = -a0 + 2 * a0 * k / (n - 1), sn = Math.sin(a), cs = Math.cos(a), at2 = (u: number, v: number): V2 => [u * cs + v * sn, v * cs - u * sn];
    poly(b, F.f, s + R * sn, cy + R * cs, [at2(-0.075, -0.1), at2(0.075, -0.1), at2(0.085, 0.1), at2(-0.085, 0.1)], 0.045, col, from);
  }
}
/** alternating long and short quoin blocks up a wall edge at `s` (`side` -1 left edge, 1 right edge) */
function quoins(b: BuildingTools, F: FR, s: number, side: -1 | 1, y0: number, y1: number, col: Col, pitch = 0.34) {
  for (let y = y0, k = 0; y + 0.17 <= y1; y += pitch, k++) {
    const w = k % 2 ? 0.24 : 0.38;
    slab(b, F.f, s - side * w / 2, y, w, 0.17, 0.045, col, 0);
  }
}
/** a three-light dormer with a flat lid standing on the eaves line, its front on the wall plane */
function flatDormer(b: BuildingTools, F: FR, s0: number, s1: number, y0: number, y1: number, back: number, lights: number, col: Col) {
  const s = (s0 + s1) / 2, w = s1 - s0, lw = (w - 0.2) / lights;
  gableWall(b, F.f, [[s0, y0], [s1, y0], [s1, y1], [s0, y1]], 0.12, col, 0,
    Array.from({length: lights}, (_, k) => ({s: s0 + 0.1 + lw * (k + 0.5), w: lw - 0.14, y: [y0 + 0.2, y1 - 0.16] as [number, number], back: 'glass' as Col, depth: -0.03})));
  slab(b, F.f, s, y0, w, y1 - y0, back - 0.16, col, -back);
  slab(b, F.f, s, y1, w + 0.16, 0.12, back + 0.1, col, -back);
}

export function buildPrinsHendrikkade96107(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const rings = raw0.nativeRings;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  // BAG panden: 0 96, 1 97, 2 98, 3 99, 4 100, 5 101, 6 102, 7 103, 8 105, 9 106, 10 107
  // the north front (99 at its east end, 97 at its west), the east front (103 at its south end, 99 at its north), 105-107 on
  // the east front's line beyond 104, and 96's Geldersekade front with BAG's turned corner and its long quay side
  const LN = line([23.55, 7.64], [7.21, 0.18]), LE = line([16.05, 42.61], [23.55, 7.64]), LC = line([9.21, 74.54], [14.02, 52.42]);
  const L96w = line([-4.63, -4.19], [-6.11, 0.29]), L96c = line([-3.06, -4.79], [-4.63, -4.19]), L96n = line([7.26, 0.07], [-3.06, -4.79]);
  const L99n = sub(LN, 0, 5.73), L98 = sub(LN, 5.73, 11.8), L97 = sub(LN, 11.8, LN.L);
  const e = (p: P2) => sOn(LE, p);
  const L103 = sub(LE, 0, e([16.99, 38.34])), L102 = sub(LE, e([17.25, 37.02]), e([18.37, 32.19])), L101 = sub(LE, e([18.38, 32.08]), e([19.26, 27.81]));
  const L100 = sub(LE, e([19.26, 27.81]), e([21.41, 17.85])), L99e = sub(LE, e([21.34, 17.77]), LE.L);
  const c = (p: P2) => sOn(LC, p);
  const L107 = sub(LC, 0, c([10.89, 67.19])), L106 = sub(LC, c([10.89, 67.19]), c([12.35, 59.77])), L105 = sub(LC, c([12.35, 59.77]), LC.L);
  const st = (L: Line) => ({a: L.A, n: L.N});

  const shells = houseShells(feet, raw0.surfacePand, rings, st(LE), {
    0: {street: st(L96n), depth: 6.0, eaves: 11.6, ridge: 15.5, backEaves: 11.0, rear: 11.0},
    1: {street: st(LN), depth: 11, eaves: 15.2, ridge: 15.4, run: 1.0, rear: 14.0},
    2: {street: st(LN), depth: 11, eaves: 12.6, ridge: 14.85, across: true, acrossOnFront: true, rear: 12.0},
    3: {street: st(LN), depth: 10.5, eaves: 13.3, ridge: 16.7, across: true, acrossOnFront: true, rear: 13.3},
    4: {depth: 11, eaves: 13.45, ridge: 16.2, run: 4.0, rear: 13.0},
    5: {depth: 10, eaves: 10.1, ridge: 14.3, across: true, acrossOnFront: true, rear: 11.0},
    6: {depth: 10, eaves: 18.6, ridge: 18.8, run: 1.0, rear: 15.0},
    7: {depth: 12, eaves: 15.0, ridge: 15.25, run: 1.0, rear: 13.0},
    8: {street: st(LC), depth: 13, eaves: 12.3, ridge: 15.0, across: true, acrossOnFront: true, rear: 13.0},
    9: {street: st(LC), depth: 12, eaves: 14.3, ridge: 14.45, run: 1.0, rear: 13.0},
    10: {street: st(LC), depth: 12, eaves: 14.0, ridge: 16.8, run: 3.0, rear: 14.0},
  });
  const partyWall = isParty(shells.party);
  // the bells stand on a level wall: 96's Geldersekade front (and its turned bay) and 99's quay front squared to the gable feet
  let surfaces = squareFrontTops(shells.surfaces, {a: L96w.A, b: along(L96w, L96w.L)}, [{s0: 0, s1: 3.3, top: 13.4, keepRoof: true}, {s0: 3.3, s1: L96w.L + 2, top: 13.4, lift: true}]);
  surfaces = squareFrontTops(surfaces, {a: L96c.A, b: along(L96c, L96c.L)}, [{s0: 0, s1: L96c.L, top: 13.4, keepRoof: true}]);
  surfaces = squareFrontTops(surfaces, {a: L99n.A, b: along(L99n, L99n.L)}, [{s0: 0, s1: L99n.L, top: 14.4, keepRoof: true}]);
  // squareFrontTops keeps the surfaces in order, one for one unless a wall is cut at a run's end (the runs here span whole
  // walls); should it ever cut one, each surface takes the pand nearest its centre
  const pandOf = (s: Surface) => { const r = s.rings[0]; return nearestRing(rings, r.reduce((m, p) => m + p[0], 0) / r.length, r.reduce((m, p) => m + p[2], 0) / r.length); };
  if (surfaces.length !== shells.pands.length) console.warn(`prins-hendrikkade-96-107: squareFrontTops ${shells.pands.length} -> ${surfaces.length} surfaces`);
  const src: Src = {...raw0, surfacePand: surfaces.length === shells.pands.length ? shells.pands : surfaces.map(s => pandOf(s as Surface)), surfaces: surfaces as Surface[]};

  // ---- 96: the bell on the Geldersekade, the turned bay, the long quay side ----------------------------------------------------
  const r96: [number, number][] = [[4.8, 7.0], [7.9, 10.1], [11.0, 12.64]];
  const g96: BellCrestSpec = {axis: 1.62, half: 1.6, neckHalf: 1.25, footY: 13.4, shoulderY: 16.0, neckTopY: 16.3, headRise: 0.5};
  const f96w = front('w09-289', L96w, [[4.5, C.white], [99, C.h96]], [
    ...boxes([1.62, 3.52], 1.3, r96, h => DARKT(h)),
    bay(0.47, 2.07, 3.6),
    at(3.82, 0.9, [0.1, 3.6], DOOR(2.9)),
  ], (t, F) => {
    bell(t, F, g96, C.h96, {rollaag: {width: 0.12, colour: C.white}});
    faceWindow(t, F, 1.62, 13.5, 1.0, 1.1, 0.05, FD);
    longBand(t, F, 0, F.len, 13.2, 13.4, 0.12, C.white);
    footScroll(t, F, 4.2, 13.4, 0.55, 0.9, C.white);
    drawHoistBeam(t, F, 1.62, 15.6, {c: C.white, reach: 0.8, out: 0.05, hood: {pitch: 40, half: 0.28}});
    cornice(t, F, 4.25, 4.5, 0.15, 0.25, C.white);
  });
  const f96c = front('w09-289', L96c, [[4.5, C.white], [99, C.h96]], [
    ...boxes([0.84], 1.2, r96.slice(0, 2), h => DARKT(h)),
    bay(0.24, 1.44, 3.6),
  ], (t, F) => {
    ringSlab(t, F.f, 0.84, 12.1, 0.22, 0.34, 0.06, C.white, 0);
    longBand(t, F, 0, F.len, 13.2, 13.4, 0.12, C.white);
    footScroll(t, F, 0.35, 13.4, 0.55, 0.9, C.white);
    cornice(t, F, 4.25, 4.5, 0.15, 0.25, C.white);
  });
  const f96n = front('w02-25', L96n, [[3.8, C.white], [99, C.h96]], [
    ...boxes([1.17, 3.63], 1.4, [pair(4.44, 6.8), pair(7.56, 9.9)], h => DARKT(h, 0.7)),
    ...cells([7.26], 1.0, [pair(5.3, 6.8), pair(8.54, 10.04)], {...BOX, frame: C.frame, barCol: C.dark, cols: 2, rows: 3, bar: 0.055}),
    bay(0.35, 9.6, 3.2), at(10.5, 0.95, [0.1, 3.2], DOOR(2.6)), // La Gouch: the three lights one shop
  ], (t, F) => {
    cornice(t, F, 3.55, 3.8, 0.15, 0.25, C.white);
    cornice(t, F, 10.4, 11.1, 0.5, 0.45, C.white);
    litDormer(t, F, 2.25, 11.6, 1.4, 1.75, 1.6);
    litDormer(t, F, 7.4, 11.6, 1.5, 1.9, 1.8);
    slab(t, F.f, 1.25, 13.0, 0.5, 1.6, 0.6, C.h96, -3.0);
  });

  // ---- 97: the tall plain lijst ----------------------------------------------------------------------------------------------
  const b97 = [1.31, 3.19, 5.1];
  const f97 = front('w02-25', L97, [[3.46, C.white], [99, C.h97]], [
    ...boxes(b97, 1.42, [pair(4.08, 6.15), pair(6.77, 9.0), pair(9.62, 11.31)], h => DARKT(h)),
    ...cells(b97, 1.42, [pair(12.18, 13.26)], {...BOX, frame: C.frame, barCol: C.dark, cols: 2}),
    bay(0.4, 4.0, 2.8), at(4.6, 0.9, [0.1, 2.8], DOOR()), at(5.65, 0.8, [0.1, 2.8], DOOR()),
  ], (t, F) => {
    slab(t, F.f, F.len / 2, 2.85, F.len - 0.3, 0.55, 0.12, C.fascia, 0);
    longBand(t, F, 0, F.len, 13.85, 15.1, 0.06, C.white);
    longBand(t, F, 0, F.len, 15.1, 15.38, 0.3, C.white);
  });

  // ---- 98: the stepped gable of 1890, stone speklagen ----------------------------------------------------------------------
  const b98 = [1.15, 2.98, 4.82];
  const s98: [number, number][] = [[1.7, 14.08], [1.12, 14.77], [0.42, 15.38]];
  const o98 = steppedOutline(0, L98.L, 12.6, 3.02, s98);
  const w98: Win[] = [
    ...boxes(b98, 1.23, [pair(3.85, 5.85), pair(6.6, 8.6), pair(9.23, 11.08)], h => ({...BOX, frame: C.frame, bars: [h * 0.6]})),
    at(3.02, 1.3, [11.77, 13.4], SASH(2, 2), {gable: true}),
    at(0.6, 0.75, [0.1, 2.9], DOOR(2.3)), bay(1.35, 5.65, 2.9),
  ];
  const f98 = front('w02-25', L98, [[3.46, C.white], [99, C.h98]], w98, (t, F) => {
    gableWall(t, F.f, o98, 0.35, C.h98, 0.05, [{s: 3.02, w: 1.3, y: [11.77, 13.4]}]);
    stepCopings(t, F, 3.02, [[L98.L / 2, 12.6], ...s98], C.stone);
    // the blind half-round niche over the gable window
    const arc = (r: number, a0: number, a1: number) => Array.from({length: 13}, (_, k): [number, number] => { const a = a0 + (a1 - a0) * k / 12; return [r * Math.cos(a), r * Math.sin(a)]; });
    poly(t, F.f, 3.02, 13.42, [...arc(0.72, 0, Math.PI), ...arc(0.58, Math.PI, 0)], 0.06, C.stone, 0);
    stripesBetween(t, F, [[6.05, 6.25], [8.72, 8.9], [11.25, 11.45], [3.85, 3.95], [6.6, 6.68], [9.23, 9.31]], w98, C.stone);
    slab(t, F.f, F.len / 2, 2.95, F.len - 0.2, 0.5, 0.12, C.fascia, 0);
  });

  // ---- 99: the bell with its oeils-de-boeuf; the east side under its cornice and slate roof -----------------------------------
  // white casements under a fixed light, each leaf in two panes
  const W99: OpenOpts = {...BOX, edge: 0.1, frame: C.frame, cols: 2, rows: 3};
  const b99 = [1.07, 2.8, 4.55];
  const g99: BellCrestSpec = {axis: 2.83, half: 2.45, neckHalf: 1.3, footY: 14.4, shoulderY: 16.9, neckTopY: 16.95, headRise: 0.88};
  const f99n = front('w02-25', L99n, [[99, C.h99]], [
    ...cells(b99, 1.2, [pair(4.19, 6.19), pair(7.16, 9.23), pair(10.19, 12.25)], W99),
    at(2.8, 1.16, [13.38, 14.6], SASH(2, 2), {gable: true}),
    at(1.38, 0.4, [13.8, 14.3], SASH(1, 1)), at(4.17, 0.4, [13.8, 14.3], SASH(1, 1)),
    at(0.95, 0.85, [0.1, 2.6], DOOR(2.1)), at(3.4, 3.6, [0.6, 2.9], SHOP(3)),
  ], (t, F) => {
    bell(t, F, g99, C.h99, {openings: [{s: 2.8, w: 1.16, y: [13.38, 14.6]}], rollaag: {width: 0.14, colour: C.white}});
    for (const s of [1.38, 4.17]) {
      ringSlab(t, F.f, s, 14.05, 0.3, 0.42, 0.07, C.white, 0);
    }
    footScroll(t, F, 0.25, 14.4, 0.5, 0.45, C.white);
    footScroll(t, F, 5.45, 14.4, 0.5, 0.45, C.white);
    drawHoistBeam(t, F, 2.75, 15.3, {c: C.white, reach: 0.8, out: 0.05, hood: {pitch: 40, half: 0.28}});
    slab(t, F.f, F.len / 2, 3.0, F.len - 0.2, 0.6, 0.12, C.fascia, 0);
  });
  const k99 = L99e.L / 10.07, e99 = (p: number) => (p - 25.7) * k99;
  const f99e = front('w01-102', L99e, [[99, C.h99]], [
    ...cells([26.56, 28.3, 30.07, 34.52].map(e99), 1.24, [pair(4.0, 6.03), pair(6.97, 9.03), pair(10.0, 12.03)], W99),
    at(e99(26.5), 0.95, [0.1, 2.9], DOOR(2.4)), retailBay(e99(29.05), 2.7, [0.6, 2.75], {signs: {main: {y0: 2.96, y1: 3.34, outM: 0.13}}}), at(e99(31.25), 1.0, [0.1, 2.75], DOOR(2.3)), retailBay(e99(33.6), 3.2, [0.6, 2.75], {signs: {}}),
  ], (t, F) => {
    for (const [p, w, y] of [[26.5, 0.95, 2.4], [31.25, 1.0, 2.3]]) doorLeaf(t, F, at(e99(p), w, [0.1, 2.9], DOOR(y)), C.h106);
    slab(t, F.f, e99(31.2), 2.9, 9.0, 0.5, 0.12, C.fascia, 0);
    cornice(t, F, 12.71, 12.95, 0.34, 0.35, C.white);
    flatDormer(t, F, e99(27.64), e99(30.86), 13.3, 14.64, 1.6, 3, C.white);
    slab(t, F.f, e99(30.6), 13.2, 1.36, 3.55, 0.7, C.h99, -3.3);
  });

  // ---- 100: the white stucco front, five bays, consoles, the orange pantile roof ---------------------------------------------
  const k100 = L100.L / 10.5, e100 = (p: number) => (p - 15.21) * k100;
  const b100 = [16.3, 18.35, 20.35, 22.39, 24.43].map(e100);
  const f100 = front('w01-102', L100, [[99, C.h100]], [
    // big dark sashes straight in the white plaster: two lights under a transom
    ...boxes(b100, 1.32, [pair(4.17, 6.36), pair(7.14, 9.14), pair(9.71, 11.47)], h => ({depth: 0.18, edge: 0.07, bar: 0.07, frame: C.dark, cols: 2, bars: [h * 0.68]})),
    retailBay(e100(17.2), 3.2, [0.8, 3.3], {signs: {main: {y0: 3.74, y1: 4.08, outM: 0.1}}}), at(e100(19.7), 0.85, [0.1, 3.0], DOOR(2.5)), at(e100(21.0), 0.85, [0.1, 3.0], DOOR(2.5)),
    at(e100(22.2), 1.0, [0.1, 3.0], DOOR(2.5)), retailBay(e100(24.2), 1.75, [0.8, 3.3], {signs: {}}),
  ], (t, F) => {
    for (const p of [19.7, 21.0, 22.2]) doorLeaf(t, F, at(e100(p), p > 22 ? 1.0 : 0.85, [0.1, 3.0], DOOR(2.5)), C.h106);
    cornice(t, F, 3.43, 3.66, 0.2, 0.2, C.white);
    longBand(t, F, 0, F.len, 12.29, 13.29, 0.06, C.white);
    for (const p of [15.35, 17.35, 19.35, 21.35, 23.4, 25.4]) slab(t, F.f, Math.min(F.len - 0.12, Math.max(0.12, e100(p))), 12.4, 0.22, 0.9, 0.3, C.white, 0);
    longBand(t, F, 0, F.len, 13.29, 13.57, 0.45, C.white);
    litDormer(t, F, e100(22.0), 13.57, 1.8, 1.5, 1.8);
    slab(t, F.f, e100(16.9), 13.3, 0.8, 1.5, 0.6, C.h101, -2.5);
  });

  // ---- 101: the stepped gable of the early seventeenth century, white blocks and bands -------------------------------------
  const a101 = 2.3, s101: [number, number][] = [[1.55, 13.25], [1.08, 14.25], [0.62, 15.2], [0.22, 15.72]];
  // the gable starts at the second band; its first step is at 11.35 m, from there it stands 0.4 m in, up to the band at 12.3 m
  const w0 = 0.4, w1 = 2 * a101 - w0, o101: V2[] = [[0, 10.1], [L101.L, 10.1], [L101.L, 11.35], ...steppedOutline(0, L101.L, 11.35, a101, [[a101 - w0, 12.3], ...s101]).slice(2), [0, 11.35]];
  // its three lights: a shuttered one under a round head between two small sashes
  const lights: [number, number, number, number][] = [[1.72, 0.5, 10.32, 11.46], [2.42, 0.62, 10.24, 11.6], [3.12, 0.5, 10.32, 11.46]];
  const w101: Win[] = [
    ...cells([0.93, 2.07], 1.0, [pair(0.64, 3.43)], DARKT(2.79, 0.68), 0.18),
    ...doubleDoor(3.45, 1.35, 2.5, 3.43, C.frame),
    ...cells([1.45, 3.43], 1.37, [pair(4.5, 6.36)], {...BOX, edge: 0.11, frame: C.frame, barCol: C.dark, cols: 2, bars: [1.05]}),
    ...cells([1.45, 3.43], 1.37, [pair(7.29, 9.11)], {...BOX, edge: 0.11, bar: 0.05, frame: C.frame, barCol: C.dark, cols: 4, rows: 3}),
  ];
  const f101 = front('w01-102', L101, [[3.86, C.white], [99, C.h101]], w101, (t, F) => {
    const G = 0.13; // how far the gable stands before the wall
    const S = (q: number, y: number, w: number, h: number, d = 0.045, out = 0) => slab(t, F.f, q, y, w, h, d, C.white, out);
    gableWall(t, F.f, o101, 0.35, C.h101, G, lights.map(([q, w, y0, y1]) => ({s: q, w, y: [y0, y1] as [number, number], back: 'glass' as Col, depth: -0.03})));
    lights.forEach(([q, w, y0, y1], k) => {
      for (const g of [-1, 1]) S(q + g * (w / 2 + 0.05), y0 - 0.08, 0.1, y1 - y0 + 0.16, 0.05, G);
      S(q, y0 - 0.08, w, 0.08, 0.05, G); S(q, y1, w, 0.08, 0.05, G);
      if (k === 1) { ribbon(t, F, Array.from({length: 9}, (_, i): V2 => [q - 0.4 + i * 0.1, y1 + 0.04 + 0.1 * Math.sin(i * Math.PI / 8)]), 0.12, 0.06, C.white, G); return; }
      slab(t, F.f, q, y0, 0.05, y1 - y0, 0.04, C.frame, G - 0.04); for (const h of [0.36, 0.52, 0.76]) slab(t, F.f, q, y0 + h * (y1 - y0), w, 0.045, 0.04, C.frame, G - 0.04);
    });
    for (const [a, c] of [[-0.03, w0], [w1, F.len + 0.03]]) if (c - a > 0.1) slab(t, F.f, (a + c) / 2, 11.35, c - a, 0.12, 0.47, C.white, -0.37);
    stepCopings(t, F, a101, s101, C.white);
    // bands: the two of the storeys, the one under the second floor's windows, the pieces beside the three lights
    longBand(t, F, 0, F.len, 3.86, 4.0, 0.1, C.white); longBand(t, F, 0, F.len, 7.12, 7.26, 0.09, C.white); longBand(t, F, 0, F.len, 9.95, 10.17, 0.1, C.white); longBand(t, F, w0, w1, 12.24, 12.38, 0.14, C.white);
    stripesBetween(t, F, [[4.36, 4.48]], w101, C.white);
    for (const [a, c, y] of [[0, 1.36, 10.86], [3.48, F.len, 10.86], [w0, 1.36, 11.5], [3.48, w1, 11.5]]) S((a + c) / 2, y, c - a, 0.12, 0.045, G);
    // white blocks in brick: arches over the second floor's windows and the three lights, the corner up the left, the pier between
    for (const q of [1.45, 3.36]) blockArch(t, F, q, 1.8, 9.38, 0.44, 8, C.white);
    blockArch(t, F, a101 + 0.12, 2.0, 11.74, 0.37, 8, C.white, G);
    quoins(t, F, 0.0, -1, 4.56, 7.1, C.white); quoins(t, F, 0.0, -1, 7.42, 9.9, C.white); for (const y of [10.36, 11.1]) S(0.16, y, 0.32, 0.16, 0.045, G); S(w0 + 0.15, 11.86, 0.3, 0.16, 0.045, G);
    [4.62, 5.02, 5.42, 5.86, 6.26, 6.68].forEach((y, k) => S(2.44, y, k % 2 ? 0.52 : 0.28, 0.16));
    for (const g of [-1, 1]) for (const [q, y] of [[1.4, 12.72], [0.94, 13.72], [0.48, 14.66]]) S(a101 + g * q, y, 0.28, 0.16, 0.045, G);
    // the attic's hatch under its white head, the beam over it
    faceWindow(t, F, a101 + 0.02, 12.5, 0.56, 0.86, G, FD); S(a101, 13.42, 1.9, 0.12, 0.05, G); S(a101, 13.5, 0.62, 0.16, 0.09, G);
    for (const g of [-1, 1]) poly(t, F.f, a101 + g * 0.42, 13.54, [[-0.07, 0], [0.07, 0], [0.09 + g * 0.05, 0.2], [-0.05 + g * 0.05, 0.2]], 0.045, C.white, G);
    drawHoistBeam(t, F, a101, 14.0, {c: C.white, reach: 0.7, out: G});
    // the gevelsteen over the pui, the lion's head at the corner, the two black doors
    slab(t, F.f, 2.45, 4.02, 0.62, 0.34, 0.07, C.stone, 0); slab(t, F.f, 0.2, 4.04, 0.26, 0.32, 0.09, C.stone, 0);
    for (const g of [-1, 1]) doorLeaf(t, F, at(3.45 + g * 0.31, 0.74, [0.1, 2.5], {}), C.h106);
  });

  // ---- 102: five storeys under the deep cornice on four consoles -------------------------------------------------------------
  const f102 = front('w01-102', L102, [[4.6, C.white], [99, C.h102]], [
    ...boxes([1.0, 2.53, 4.06], 1.28, [pair(5.5, 7.63), pair(8.44, 10.44), pair(11.25, 13.25), pair(14.13, 16.06)], h => DARKT(h, 0.62), 0.2),
    at(0.95, 0.75, [0.1, 3.3], DOOR(2.6)), at(1.85, 0.85, [0.1, 3.3], DOOR(2.6)), bay(2.55, 4.65, 3.8),
  ], (t, F) => {
    for (const [q, w] of [[0.95, 0.75], [1.85, 0.85]]) doorLeaf(t, F, at(q, w, [0.1, 3.3], DOOR(2.6)), C.h106);
    cornice(t, F, 4.6, 4.75, 0.15, 0.25, C.white);
    longBand(t, F, 0, F.len, 16.6, 18.0, 0.06, C.white);
    for (const s of [0.15, 1.65, 3.15, 4.65]) slab(t, F.f, Math.min(F.len - 0.15, s), 16.7, 0.3, 1.3, 0.4, C.white, 0);
    longBand(t, F, 0, F.len, 18.0, 18.7, 0.5, C.white);
  });

  // ---- 103: C. de Geus' 1938 front under the old cornice -------------------------------------------------------------------
  const f103 = front('w10-102', L103, [[3.1, C.white], [99, C.h103]], [
    ...boxes([0.82, 2.15, 3.5], 0.98, [pair(3.4, 5.4), pair(6.4, 8.4), pair(9.44, 11.4), pair(12.16, 13.4)], h => DARKT(h, 0.66, {edge: 0.11})),
    bay(0.2, 2.6, 2.8), at(3.4, 0.9, [0.1, 2.8], DOOR()),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 13.7, 14.6, 0.06, C.white);
    for (const s of [0.2, 1.5, 2.85, 4.17]) slab(t, F.f, s, 13.75, 0.22, 0.8, 0.3, C.white, 0);
    longBand(t, F, 0, F.len, 14.6, 15.1, 0.45, C.white);
  });

  // ---- 105: the pilasters, the white arch blocks, the pointed top under its crown ---------------------------------------------
  const a105 = L105.L / 2;
  // the rollagentop: in- and outswung sides from the cornice corners into the crown (BellCrestSpec.shoulder 'ogee')
  const g105: BellCrestSpec = {axis: a105, half: a105, neckHalf: 1.0, footY: 12.3, shoulderY: 15.4, neckTopY: 15.5, headRise: 0.3, shoulder: 'ogee'};
  const b105 = [1.55, 3.8, 6.12];
  const f105 = front('w05-102', L105, [[5.0, C.white], [99, C.h105]], [
    ...boxes(b105, 1.5, [pair(5.21, 7.29), pair(8.07, 9.93)], h => DARKT(h)),
    at(3.87, 2.1, [11.2, 12.15], SASH(3, 2)),
    at(1.75, 1.75, [0.1, 4.35], DOOR(3.2)), at(4.25, 1.6, [1.05, 4.35], SHOP(2, [2.4])), at(6.05, 1.5, [1.05, 4.35], SHOP(2, [2.4])),
  ], (t, F) => {
    bell(t, F, g105, C.h105, {rollaag: {width: 0.14, colour: C.h105}});
    slab(t, F.f, a105, 15.8, 2.7, 0.55, 0.5, C.white, -0.35);
    faceWindow(t, F, 3.8, 12.8, 0.9, 0.6, 0.05, FD);
    // (pilasters run 30 cm into the wall: their backs on the wall plane read to the sticker check as a wall behind the glass)
    // the pui's pilasters and entablature, the brick pilasters (lisenen) above, the white string course and arch blocks
    for (const [s, w] of [[0.25, 0.4], [3.05, 0.3], [5.15, 0.14], [7.27, 0.4]]) slab(t, F.f, s, 0, w, 4.43, 0.38, C.white, -0.3);
    cornice(t, F, 4.43, 4.85, 0.29, 0.22, C.white);
    for (const s of [0.25, 2.68, 4.97, 7.27]) slab(t, F.f, s, 5.14, 0.45, 5.79, 0.36, C.h105, -0.3);
    longBand(t, F, 0, F.len, 10.93, 11.07, 0.06, C.white);
    for (const s of b105) {
      slab(t, F.f, s, 9.95, 0.32, 0.5, 0.05, C.white, 0);
      for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.86, 9.9, 0.28, 0.26, 0.05, C.white, 0);
      slab(t, F.f, s, 7.3, 0.3, 0.42, 0.05, C.white, 0);
    }
  });

  // ---- 106: near-black paint, the cornice on four consoles ------------------------------------------------------------------
  const b106 = [1.6, 3.8, 6.0];
  const f106 = front('w05-102', L106, [[99, C.h106]], [
    ...boxes(b106, 1.62, [pair(4.42, 6.7), pair(7.5, 9.8), pair(10.53, 12.58)], h => WHITET(h, 0.68)),
    ...doubleDoor(1.5, 1.8, 2.5, 3.35, C.h106),
    ...cells(b106.slice(1), 1.62, [pair(1.08, 3.58)], {...BOX, frame: C.frame, bars: [1.65]}),
  ], (t, F) => {
    for (const s of [0.42, 2.58]) slab(t, F.f, s, 0, 0.3, 3.5, 0.12, C.h106, 0);
    slab(t, F.f, 1.5, 3.5, 2.5, 0.35, 0.14, C.h106, 0);
    slab(t, F.f, 1.5, 3.85, 2.8, 0.14, 0.34, C.h106, 0);
    longBand(t, F, 0, F.len, 13.1, 13.9, 0.06, C.white);
    for (const s of [0.22, 2.64, 4.88, 7.27]) slab(t, F.f, Math.min(F.len - 0.12, s), 13.0, 0.24, 0.9, 0.32, C.white, 0);
    longBand(t, F, 0, F.len, 13.9, 14.45, 0.4, C.white);
  });

  // ---- 107: the entablature with its block frieze, the attic dormer, the banded ground storey ----------------------------------
  const b107 = [1.52, 3.79, 6.05];
  const w107: Win[] = [
    ...boxes(b107, 1.52, [pair(4.25, 6.47), pair(6.95, 9.0), pair(10.08, 11.8)], h => DARKT(h)),
    // the ground storey: two windows and, beside 106, the double door, each under a white arched panel
    ...b107.slice(0, 2).map(s => at(s, 1.4, [0.35, 2.85], {depth: 0.2, edge: 0.09, bar: 0.08, frame: C.dark, bars: [1.75]})),
    ...doubleDoor(b107[2], 1.6, 2.1, 2.85, C.frame),
  ];
  const f107 = front('w05-102', L107, [[99, C.h107]], w107, (t, F) => {
    stripesBetween(t, F, [[1.1, 1.3], [1.9, 2.1], [2.7, 2.9]], w107, C.white);
    b107.forEach((s, k) => {
      const w = k === 2 ? 1.6 : 1.4, rise = 0.42, R = (w * w / 4 + rise * rise) / (2 * rise), a0 = Math.asin(w / 2 / R);
      const arc = Array.from({length: 11}, (_, i): [number, number] => { const a = a0 - 2 * a0 * i / 10; return [R * Math.sin(a), rise - R + R * Math.cos(a) + 0.1]; });
      poly(t, F.f, s, 2.85, [[-w / 2, 0], [w / 2, 0], ...arc], 0.05, C.white, 0);
      slab(t, F.f, s, 3.38, 0.2, 0.4, 0.08, C.white, 0);
    });
    longBand(t, F, 0, F.len, 3.95, 4.08, 0.06, C.white);
    longBand(t, F, 0, F.len, 12.0, 12.67, 0.06, C.white);
    longBand(t, F, 0, F.len, 12.67, 13.42, 0.12, C.white);
    for (let s = 0.3; s < F.len - 0.1; s += 0.55) slab(t, F.f, s, 13.3, 0.18, 0.14, 0.2, C.white, 0);
    longBand(t, F, 0, F.len, 13.42, 14.0, 0.45, C.white);
    litDormer(t, F, 3.75, 14.0, 2.0, 1.7, 1.8);
    slab(t, F.f, 0.8, 13.9, 0.65, 1.6, 0.6, C.h107, -2.0);
  });

  const pandCol: Col[] = [C.h96, C.h97, C.h98, C.h99, C.h100, C.h101, C.h102, C.h103, C.h105, C.h106, C.h107];
  const fronts = [f96w, f96c, f96n, f97, f98, f99n, f99e, f100, f101, f102, f103, f105, f106, f107];
  const lines: Line[] = [L96w, L96c, L96n, LN, LE, LC];
  const exposed = onFront(lines);
  for (const F of fronts) for (const sg of F.segs) sg.wins = sg.wins.map(w => ({...w, across: true}));
  // 107's long side on Kromme Waal (seen only obliquely): the inferred grid; the other walls off the fronts stand against
  // neighbours or above lower roofs and stay plain
  const side107 = (w: {n: P2; cx: number; cz: number}) => w.n[0] < -0.4 && w.n[1] > 0.6 && w.cz > 62;
  buildHandBlock(b, {
    src: src as never,
    fronts,
    wall: C.h97,
    roof: C.slate,
    ledge: C.white,
    setbackAbove: 99,
    setbackColour: C.h97,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    wallFor: w => pandCol[nearestRing(rings, w.cx, w.cz)],
    roofFor: s => { const r = s.rings[0], x = r.reduce((m, p) => m + p[0], 0) / r.length, z = r.reduce((m, p) => m + p[2], 0) / r.length;
      return nearestRing(rings, x, z) === 4 ? C.pantile : C.slate; },
    shellWallFor: gableEndsOn(lines, C.slate),
    plain: w => partyWall(w) || (!exposed(w) && !side107(w)) || w.len < 1.0,
  });
}
