import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, flushFront, longBand, roofSlope, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {clipSlab, houseShells, isParty} from './canal-ensemble-kit';
import {bellGable, corniceRun, gableSeat, scrollNeckGable} from './canal-gables';
import {stoop} from './canal-front-kit';
import {bellCrestOutline, gableWall} from './shell-gable-fit';
import source from './keizersgracht-208-216-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Keizersgracht 208-216 canal row (five canal houses on five BAG pands, Rijksmonumenten 2530-2534; anchored at RM 2530,
 * BAG 0363100012172355). BAG pand index (bagId first, then extraBagIds) and address, south to north along the front:
 * 4 = #216, 3 = #214, 2 = #212, 1 = #210, 0 = #208. The front faces the canal at bearing 94; s runs from #216's south corner.
 *
 * Re-review 2026-12-09 (lane mon-oldlane-ensembles-20261209; the first pass on lane centrum-ensembles-20261208 was rejected,
 * and its "north alley return" with sash bays was a mis-aimed crop of the canal front: no street sees that wall). The canal
 * front is laid out from the Gemeente Amsterdam panorama TMX7316010203-001975_pano_0000_000216 (January 2021, leaf-off,
 * taken across the canal 26 m away, obliquity 3 deg, CC BY 4.0) rectified onto the whole 33.4 m front at 48 px/m and read
 * on a metre grid (s from #216's south corner, y from the pavement), with _000217 (same run) where a tree trunk hides #216's
 * middle bay. Door kinds, stoops and the souterrain were read from the close panorama recording_2025-06-16_04-42-37_00680.
 * The house lines in the photo fall within 0.1 m of BAG's. BAG's footprints carry the three stoops as 1.1 m full-height
 * juts: they are clipped off the house rings and drawn as stoops. Register texts read first:
 *  - #216 (s 0..11.06, RM 2534, "dubbel huis met zandstenen gevel onder rechte lijst met consoles ... deurpartij, stoep,
 *    stoeppalen en -hek empire"): five bays of dark-framed sashes on four storeys in a cream sandstone front with string
 *    courses, the door under a fanlight between pilasters and an entablature on the middle axis over the double stoop, five
 *    frieze lights and the console cornice at 14.5..16.1;
 *  - #214 (11.06..16.87, RM 2533, "pilaster-halsgevel met oeils-de-boeuf (1656); deur en snijraamhek"): a sandstone pui
 *    (two small-paned windows, the door under a light, up the stoop), three bays on two storeys with the carved festoon
 *    panels between them, the gable storey's middle window flanked by two oeils-de-boeuf, then the tall neck gable with its
 *    carved claws, window, relief panel, hoist light and segmental crown to 19.0;
 *  - #212 (16.87..22.17, RM 2532, "gevel onder gesneden verhoogde lijst (1709)"): charcoal brick, three bays on four
 *    storeys (door with fanlight in the first), white-framed sashes, the white cornice at 16.3..17.0 raised over the middle
 *    in a carved crest to 18.7;
 *  - #210 (22.17..28.29, RM 2531, "halsgevel (XVIIIa); gesneden deuromlijsting"): three bays on four storeys of thick
 *    white-framed sashes, the door in a white carved surround up its stoop, souterrain lights, and the neck gable with
 *    white claws, its window, a white cartouche and the segmental crown to 17.8;
 *  - #208 (28.29..33.43, RM 2530, "doorgaande pilasters, verbonden door bogen met blokken (1652), onder kloktop; pui"):
 *    charcoal brick with giant pilasters, the pui of two windows and a door between white pilasters with white blocks over
 *    them, two storeys of three bays, the white blocks of the arches over the second storey, three small gable-foot lights
 *    and the bell gable with its white edge and light to 16.9.
 * The north wall stands against #206 and the back walls face closed gardens no panorama reaches (an inferred sash grid, as
 * the precedents); party walls plain. Roofs: each house redrawn whole from its BAG footprint (`houseShells`), a saddle from
 * the cornice or gable shoulder, the gables standing in front. Not drawn: the gable carving and the festoons' relief (flat
 * panels and solids carry the outline), the scrolls of the stoop railings, the stoop posts, house numbers, lamp brackets, and #216's 3.4 m
 * garden shed behind its back house (one flat rear height per house; the shed is in a closed garden).
 * Kit limits: the oeils-de-boeuf of #214 are square lights in a stone surround (hand-block openings are rectangles), and the
 * curved crest of #212 is one flat segment solid.
 */
const C = {
  brick: 'brick',
  red: 'red',
  charcoal: 'greyBrick',
  charcoal208: 'pink',
  sandstone: 'blue',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  frame216: 'green',
  frame214: 'copper',
  dark: 'dark',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (cols = 2, rows = 3, frame: Col = C.frame): OpenOpts => ({depth: 0.17, edge: 0.08, bar: 0.05, frame, cols, rows, ...slimSash(cols, rows)});
/** a door; `bars` are transom heights over its foot */
const DOOR = (bars: number[] = [], back: Col = C.dark, frame: Col = C.frame): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame, bars, back});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts): Win[] => ys.flatMap(y => cols.map(s => ({s, w, y, o})));

/** the canal front line: from #216's south corner to #208's north corner (s runs from A) */
const A: P2 = [7.91, 30.67], B: P2 = [10.27, -2.67];
const U = norm2(B[0] - A[0], B[1] - A[1]);
const N: P2 = [-U[1], U[0]];
const LEN = 33.43;

/** A light on a gable solid (it stands before the wall plane): frame bars round a dark pane. */
function gableLight(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, out = 0, mull = 0, frame: Col = C.frame) {
  const e = 0.08;
  slab(b, F.f, s, y0 + e, w - 2 * e, y1 - y0 - 2 * e, 0.06, C.dark, out);
  for (const t of [s - w / 2 + e / 2, s + w / 2 - e / 2]) slab(b, F.f, t, y0, e, y1 - y0, 0.1, frame, out);
  for (const y of [y0, y1 - e]) slab(b, F.f, s, y, w - 2 * e, e, 0.1, frame, out);
  for (let k = 1; k <= mull; k++) slab(b, F.f, s - w / 2 + (w * k) / (mull + 1), y0 + e, 0.06, y1 - y0 - 2 * e, 0.1, frame, out);
}

/** A stone surround round an opening (four slabs standing proud of the wall). */
function surround(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, e: number, c: Col, d = 0.1) {
  for (const t of [s - w / 2 - e / 2, s + w / 2 + e / 2]) slab(b, F.f, t, y0 - e, e, y1 - y0 + 2 * e, d, c, 0);
  for (const y of [y0 - e, y1]) slab(b, F.f, s, y, w, e, d, c, 0);
}

export function buildKeizersgracht208216(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  // BAG's footprints carry the stoops of #216, #214 and #210 as 1.1 m juts: dropped (drawn as stoops). Each house's front is
  // then one edge between its two end corners, and its own street line runs exactly through them: houseShells rounds snapped
  // corners to the millimetre, and a front a fraction of a millimetre off its line gets cut into two walls by the body clip
  const outOf = (p: [number, number]) => (p[0] - A[0]) * N[0] + (p[1] - A[1]) * N[1];
  const sOf = (p: [number, number]) => (p[0] - A[0]) * U[0] + (p[1] - A[1]) * U[1];
  const r3 = (v: number) => Math.round(v * 1000) / 1000;
  const streets: {a: P2; n: P2}[] = [];
  const rings = raw0.nativeRings.map((r0, k) => {
    const r = r0.map(p => [r3(p[0]), r3(p[1])] as [number, number]).filter(p => outOf(p) < 0.3);
    const front = r.filter(p => Math.abs(outOf(p)) < 0.1);
    const lo = front.reduce((m, p) => (sOf(p) < sOf(m) ? p : m)), hi = front.reduce((m, p) => (sOf(p) > sOf(m) ? p : m));
    const u = norm2(hi[0] - lo[0], hi[1] - lo[1]);
    streets[k] = {a: lo, n: [-u[1], u[0]]};
    const kept = r.filter(p => p === lo || p === hi || Math.abs(outOf(p)) >= 0.1);
    // #216's garden shed (3DBAG 3.4 m) past its 16 m back house is left off: one flat rear height cannot hold both
    return k === 4 ? clipSlab(kept, p => -outOf(p), -1, 24.6)[0][0] : kept;
  });
  const street = {a: A, n: N};
  // a gable stands on its house's cut-down front, 0.3 m past the party lines; the roof runs back from it
  const at = (s: number): P2 => [A[0] + U[0] * s + N[0] * 0.3, A[1] + U[1] * s + N[1] * 0.3];
  const seat = (s0: number, s1: number, y: number) => ({across: true, acrossOnFront: true, steps: [gableSeat(at(s0 - 0.3), at(s1 + 0.3), y, 0.75)]});
  const roofs = houseShells(feet, raw0.surfacePand, rings, street, {
    0: {depth: 13.0, eaves: 13.9, ridge: 16.4, rear: 12.5, street: streets[0]},
    1: {depth: 13.0, eaves: 13.2, ridge: 16.0, rear: 12.0, street: streets[1], ...seat(22.17, 28.29, 13.1)},
    2: {depth: 13.5, eaves: 17.0, ridge: 19.6, rear: 13.2, street: streets[2]},
    3: {depth: 8.0, eaves: 15.0, ridge: 17.6, rear: 14.0, street: streets[3], ...seat(11.06, 16.87, 14.95)},
    4: {depth: 13.5, eaves: 16.1, ridge: 17.3, rear: 15.9, street: streets[4]},
  });
  const partyWall = isParty(roofs.party);
  const src: Src = {...raw0, surfacePand: roofs.pands, surfaces: flushFront(roofs.surfaces, {a: A, b: B}, 0, LEN, 0.2)};

  const C216 = [1.3, 3.4, 5.55, 7.75, 9.85];
  const C210 = [23.25, 25.2, 27.15];
  const C208 = [29.3, 30.85, 32.45];
  const fCanal: Front = {
    tag: 'w04-94',
    a: A,
    b: B,
    n: N,
    ownEdge: true, joinSplit: true,
    segs: [
      { // #216: five bays of dark-framed sashes on four storeys, the door on the middle axis, the frieze lights
        s: [0, 11.06],
        // the hardstone plinth holds the souterrain: a door under the first bay, a window under the last, the cellar door with
        // its side lights under the stoop's landing (recording_2025-06-16_04-42-37_00685, June 2025)
        bands: [[1.8, C.plinth], [99, C.sandstone]],
        wins: [
          {s: 1.3, w: 1.1, y: [0.05, 1.6], o: DOOR()},
          {s: 9.85, w: 1.1, y: [0.3, 1.55], o: SASH(2, 2)},
          {s: 5.55, w: 1.2, y: [0.05, 1.6], o: DOOR()},
          ...cells(C216.filter(s => s !== 5.55), 1.25, [[2.4, 5.7]], SASH(2, 4, C.frame216)),
          {s: 5.55, w: 1.1, y: [1.85, 5.65], o: DOOR([2.4], C.dark, C.frame216)},
          ...cells(C216, 1.25, [[6.95, 9.2]], SASH(2, 3, C.frame216)),
          ...cells(C216, 1.25, [[10.45, 12.1]], SASH(2, 3, C.frame216)),
          ...cells(C216, 1.25, [[13.0, 14.2]], SASH(2, 2, C.frame216)),
          ...cells(C216, 0.9, [[14.95, 15.35]], SASH(2, 1, C.frame216)),
        ],
      },
      { // #214: the sandstone pui (two windows, the door up the stoop), three bays on two storeys, the gable storey
        s: [11.06, 16.87],
        bands: [[1.65, C.plinth], [6.2, C.sandstone], [99, C.red]],
        wins: [
          {s: 12.3, w: 1.3, y: [2.4, 5.3], o: SASH(2, 4, C.frame214)},
          {s: 14.1, w: 1.35, y: [2.4, 5.3], o: SASH(3, 4, C.frame214)},
          {s: 16.0, w: 0.95, y: [1.7, 5.3], o: DOOR([2.05], C.dark, C.frame214)},
          // the souterrain in the hardstone plinth: a big window and a small one, the cellar door under the landing (00683)
          {s: 12.3, w: 1.3, y: [0.2, 1.45], o: SASH(2, 2, C.frame214)},
          {s: 14.1, w: 0.8, y: [0.85, 1.45], o: SASH(2, 1, C.frame214)},
          {s: 16.0, w: 0.75, y: [0.05, 1.45], o: DOOR()},
          {s: 12.35, w: 1.2, y: [6.45, 8.9], o: SASH(2, 3, C.frame214)},
          {s: 14.1, w: 1.4, y: [6.45, 8.9], o: SASH(2, 3, C.frame214)},
          {s: 15.75, w: 1.15, y: [6.45, 8.9], o: SASH(2, 3, C.frame214)},
          {s: 12.35, w: 1.2, y: [10.0, 11.95], o: SASH(2, 3, C.frame214)},
          {s: 14.1, w: 1.4, y: [10.0, 11.95], o: SASH(2, 3, C.frame214)},
          {s: 15.75, w: 1.15, y: [10.0, 11.95], o: SASH(2, 3, C.frame214)},
          {s: 14.1, w: 1.35, y: [12.9, 14.3], o: SASH(2, 2, C.frame214)},
          ...cells([12.25, 15.95], 0.6, [[13.35, 14.15]], SASH(1, 1, C.frame214)),
        ],
      },
      { // #212: three bays on four storeys, the door with its fanlight in the first
        s: [16.87, 22.17],
        bands: [[1.6, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 17.95, w: 1.05, y: [1.8, 5.0], o: DOOR([2.05])},
          {s: 19.55, w: 1.0, y: [1.8, 4.9], o: SASH(2, 3)},
          {s: 21.15, w: 1.1, y: [1.8, 4.9], o: SASH(2, 3)},
          ...cells([17.95, 21.15], 1.1, [[5.9, 8.5], [9.8, 11.6]], SASH(2, 3)),
          ...cells([19.55], 1.0, [[5.9, 8.5], [9.8, 11.6]], SASH(2, 3)),
          ...cells([17.95, 21.15], 1.1, [[12.7, 14.4]], SASH(2, 2)),
          ...cells([19.55], 1.0, [[12.7, 14.4]], SASH(2, 2)),
        ],
      },
      { // #210: three bays of thick white frames on four storeys, the door up its stoop, the souterrain lights
        s: [22.17, 28.29],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 23.25, w: 0.75, y: [0.05, 1.25], o: DOOR()},
          {s: 23.25, w: 1.05, y: [1.4, 4.35], o: DOOR([1.9])},
          ...cells([25.2, 27.15], 1.3, [[1.65, 4.5]], SASH(2, 3)),
          ...cells([25.2, 27.15], 1.1, [[0.3, 1.15]], {...SASH(3, 1), back: C.dark}),
          ...cells(C210, 1.3, [[5.3, 7.7], [8.3, 10.2]], {...SASH(2, 3), edge: 0.1}),
          ...cells(C210, 1.3, [[10.75, 12.45]], {...SASH(2, 2), edge: 0.1}),
        ],
      },
      { // #208: the pui (two windows and the door), two storeys of three bays, the three gable-foot lights
        s: [28.29, LEN],
        bands: [[1.5, C.plinth], [99, C.charcoal208]],
        wins: [
          ...cells([29.2, 30.8], 0.9, [[0.3, 1.3]], SASH(2, 1)),
          {s: 29.2, w: 1.15, y: [1.7, 5.0], o: {...SASH(2, 3), bars: [1.85]}},
          {s: 30.8, w: 1.05, y: [1.7, 5.0], o: {...SASH(2, 3), bars: [1.85]}},
          {s: 32.4, w: 1.15, y: [1.6, 5.0], o: DOOR([1.95])},
          ...cells(C208, 1.15, [[6.25, 8.7], [9.35, 11.3]], SASH(2, 3)),
          ...cells([29.65, 32.2], 0.6, [[12.65, 13.55]], SASH(1, 2)),
          {s: 30.9, w: 0.85, y: [12.65, 13.6], o: SASH(2, 2)},
        ],
      },
    ],
    extra: (tools, F) => {
      // #216: string courses, the door pilasters and entablature, the double stoop, the frieze and console cornice
      for (const y of [6.75, 10.3, 12.75]) longBand(tools, F, 0, 11.06, y, y + 0.14, 0.06, C.sandstone);
      for (const t of [4.8, 6.3]) slab(tools, F.f, t, 1.85, 0.28, 4.0, 0.14, C.sandstone, 0);
      slab(tools, F.f, 5.55, 5.85, 3.1, 0.5, 0.32, C.sandstone, 0);
      // the double stoop: a flight down each side along the front, the scrolled iron railing (00685)
      stoop(tools, F.f, {t0: 4.15, t1: 6.95, top: 1.85, depth: 1.2, flights: [{t: 4.15, dir: -1, n: 7}, {t: 6.95, dir: 1, n: 7}], stone: C.plinth, rail: C.flatRoof});
      longBand(tools, F, 0, 11.06, 14.5, 14.7, 0.12, C.sandstone);
      for (const t of [0.2, 2.35, 4.47, 6.65, 8.8, 10.86]) slab(tools, F.f, t, 14.7, 0.26, 0.9, 0.42, C.sandstone, 0);
      longBand(tools, F, 0, 11.06, 15.6, 16.1, 0.55, C.sandstone);
      // #214: the pui cornice, the festoon panels, the oeil-de-boeuf surrounds, the stoop, the neck gable and its parts
      longBand(tools, F, 11.06, 16.87, 5.95, 6.25, 0.22, C.sandstone);
      for (const [s, w] of [[12.35, 1.1], [14.1, 1.3], [15.75, 1.05]]) slab(tools, F.f, s, 9.2, w, 0.6, 0.08, C.plinth, 0);
      for (const s of [12.25, 15.95]) surround(tools, F, s, 0.6, 13.35, 14.15, 0.18, C.plinth);
      stoop(tools, F.f, {t0: 15.3, t1: 16.82, top: 1.7, depth: 1.1, flights: [{t: 15.3, dir: -1, n: 5}], stone: C.plinth, rail: C.flatRoof}); // flight down south (00683)
      bellGable(tools, F.f, {x0: 11.08, x1: 16.85, axis: 14.1, neckHalf: 1.12, shoulderY: 15.1, clawTopY: 16.9, corniceY: 18.25, corniceH: 0.3, corniceHalf: 1.38, apexY: 19.05, thick: 0.45},
        {flush: true, brick: C.red, stone: C.plinth, frame: C.frame214, footY: 14.95, band: 0.22, feet: {kind: 'scroll', r: 0.24}, lights: [{s: 14.1, w: 1.4, y: [15.6, 16.75], cols: 2, sill: C.plinth}]});
      corniceRun(tools, F.f, 13.0, 15.2, 18.25, 0.3, 0.26, C.plinth);
      drawHoistBeam(tools, F, 14.1, 17.5, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
      slab(tools, F.f, 14.1, 14.65, 1.3, 0.8, 0.06, C.plinth, 0);
      // #212: the stoop, the white cornice and its raised crest
      stoop(tools, F.f, {t0: 17.1, t1: 18.85, top: 1.75, depth: 1.1, flights: [{t: 18.85, dir: 1, n: 5}], stone: C.plinth, rail: C.flatRoof}); // flight down north (00681)
      longBand(tools, F, 16.87, 22.17, 16.3, 17.0, 0.45, C.stone);
      const crest: [number, number][] = [];
      for (let i = 0; i <= 10; i++) { const a = Math.PI * (i / 10); crest.push([19.55 + 1.85 * Math.cos(a), 17.0 + 1.7 * Math.sin(a)]); }
      poly(tools, F.f, 0, 0, crest.reverse(), 0.5, C.stone, -0.3);
      // #210: the carved white door surround, the stoop, the neck gable with white claws, its light and cartouche
      for (const t of [22.45, 24.05]) slab(tools, F.f, t, 1.4, 0.3, 3.25, 0.14, C.stone, 0);
      slab(tools, F.f, 23.25, 4.65, 2.0, 0.38, 0.2, C.stone, 0);
      stoop(tools, F.f, {t0: 22.3, t1: 24.1, top: 1.4, depth: 1.1, flights: [{t: 24.1, dir: 1, n: 4}], stone: C.plinth, rail: C.flatRoof}); // flight down north, the cellar door under (00681)
      scrollNeckGable(tools, F.f, {x0: 22.19, x1: 28.27, axis: 25.25, neckHalf: 1.28, shoulderY: 13.2, clawTopY: 15.8, corniceY: 16.6, corniceH: 0.32, corniceHalf: 1.58, apexY: 17.75, crown: 'segment', thick: 0.45},
        {flush: true, brick: C.brick, stone: C.stone, frame: C.frame, footY: 13.1, scroll: 0.36, wingTop: 0.28, crownHalf: 1.1, shell: true, lights: [{s: 25.25, w: 1.2, y: [13.25, 14.5], depth: 0.06, cols: 2, rows: 2, sill: C.stone}]});
      drawHoistBeam(tools, F, 25.25, 15.75, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
      // #208: the pui pilasters and their white blocks, the stoop, the giant pilasters, the arch blocks, the bell gable
      for (const [t, w] of [[28.45, 0.3], [30.02, 0.4], [31.58, 0.4], [33.27, 0.3]]) {
        slab(tools, F.f, t, 1.5, w, 3.7, 0.1, C.stone, 0);
        slab(tools, F.f, t, 5.2, w + 0.12, 0.6, 0.16, C.stone, 0);
      }
      for (const [t, w] of [[28.45, 0.3], [30.07, 0.36], [31.645, 0.4], [33.27, 0.3]]) {
        slab(tools, F.f, t, 5.8, w, 6.1, 0.1, C.charcoal208, 0);
        slab(tools, F.f, t, 11.9, w + 0.1, 0.6, 0.14, C.stone, 0);
      }
      for (const t of C208) slab(tools, F.f, t, 11.85, 0.4, 0.6, 0.12, C.stone, 0);
      for (const t of [28.45, 33.27]) slab(tools, F.f, t, 13.6, 0.4, 0.3, 0.14, C.stone, 0);
      stoop(tools, F.f, {t0: 31.65, t1: 33.38, top: 1.55, depth: 1.1, flights: [{t: 31.65, dir: -1, n: 5}], stone: C.plinth, rail: C.flatRoof}); // flight down south (00679)
      const bell = {axis: 30.9, half: 2.0, neckHalf: 0.95, footY: 13.9, shoulderY: 15.4, neckTopY: 15.9};
      gableWall(tools, F.f, bellCrestOutline({...bell, half: bell.half + 0.14, neckHalf: bell.neckHalf + 0.14}), 0.3, C.stone, -0.1);
      gableWall(tools, F.f, bellCrestOutline(bell), 0.4, C.charcoal208, 0);
      slab(tools, F.f, 30.9, 16.75, 0.5, 0.3, 0.2, C.stone, -0.05);
      gableLight(tools, F, 30.9, 0.8, 13.95, 14.85, 0, 1);
    },
  };

  // the back walls on the closed gardens (no panorama): an inferred sash grid; party walls, side walls and slivers plain
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    partyWall(w) || w.len < 3.0 || w.yt - w.yb < 3.4 || Math.abs(w.n[0] * U[0] + w.n[1] * U[1]) > 0.9;
  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows = ([[3.0, 5.0], [6.6, 8.4], [9.2, 11.0], [11.8, 13.4]] as [number, number][]).filter(y => y[1] < w.yt - 0.6);
    return {bands: [[99, C.brick]], rows: rows.map(y => ({y, pitch: 2.6, w: 1.05, o: {...SASH(2, 2), depth: 0.10}}))};
  };

  // houseShells splits a front wall at its neighbours' roof corners: an opening across such a split is one window cut on both pieces
  for (const f of [fCanal]) for (const g of f.segs) g.wins = g.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
