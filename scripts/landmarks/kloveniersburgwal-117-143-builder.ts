import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, longBand, mergeGableHalves, retailBay, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {houseShells, isParty, scaleRows} from './canal-ensemble-kit';
import {bellGable, gableSeat, scrollNeckGable} from './canal-gables';
import source from './kloveniersburgwal-117-143-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Kloveniersburgwal 117-143 + Staalstraat corner block (9 panden anchored at Rijksmonument 3008 / BAG 0363100012171159).
 *
 * Re-review 2026-12-09 (lane rereview-ens-a-20261209): every front laid out from rectified Gemeente Amsterdam panoramas
 * (CC BY 4.0) of the builder's own chords, read on a metre grid: the canal front from recording_2025-07-03_03-29-47_03498
 * (24.6 m, one crop), the Staalstraat side from TMX7316010203-002973_pano_0000_000249 (2023, 30.4 m chord from the cafe
 * corner to the two bell gables). Rows read in crop metres are scaled per house onto 3DBAG's eaves (`scaleRows`).
 *  - canal: house A (s 0..5.2) three bays, raised ground floor, big white cornice; B (5.2..9.2) two bays, attic hatch with
 *    open shutters in the cornice, white door surround; C (9.2..13.0) two bays over a glazed ground bay with oval light and
 *    a door, dentil cornice; D (13.2..16.4) two bays with balconettes, white door surround, console cornice; Cafe de Doelen
 *    (16.8..24.6) brown-red brick, four bays on three storeys, stone keystones, grey stone shop base under a burgundy awning,
 *    console cornice;
 *  - Staalstraat: the cafe return; the charcoal townhouse (three bays, door under an arched white hood, console frieze,
 *    round-headed dormer); the red neck-gable house (two bays, glazed first-floor band over a shop, neck gable with a
 *    segmental cap drawn over 3DBAG's flat wall top); two charcoal bell-gable houses over shops (a bay pair and a gable light
 *    each, bell outline with white cornice and arched cap).
 * Shop windows (Cafe de Doelen's four, the three Staalstraat shops) are open retail bays (live retail, 2D sweep 2026-12-17).
 * The rule-placed stone bars and boxes on the bell gables are gone. Roofs (second pass, after the gallery-card review): each
 * house redrawn whole from its BAG footprint (`houseShells`): a front house under its own saddle, ridge parallel to its street,
 * from its cornice or gable-foot line, the rest of the lot flat behind it, the cafe flat; no 3DBAG shards or lumps remain.
 */
const C = {
  brick: 'brick',
  awning: 'red',
  charcoal: 'greyBrick',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  walnut: 'bronze',
  rail: 'pink',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (cols: number, rows: number, sill: Col | false = false): OpenOpts => ({depth: 0.17, edge: 0.07, bar: 0.045, frame: C.frame, cols, rows, ...slimSash(cols, rows), sill});
const DOOR = (back: Col = C.dark, transom?: number): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, back, ...(transom ? {bars: [transom]} : {})});
const SHOP = (cols = 3, frame: Col = C.frame): OpenOpts => ({depth: 0.26, edge: 0.08, bar: 0.06, frame, cols, bars: [2.3]});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cells = (cols: number[], w: number, ys: [number, number][], o: (row: number) => OpenOpts): Win[] =>
  ys.flatMap((y, r) => cols.map(s => ({s, w, y, o: o(r)})));

/**
 * A white console cornice: frieze, consoles every `pitch` m, projecting lid. Every piece reaches 0.2 m behind the front's
 * mean plane, so a house wall standing a few cm behind it (3DBAG pieces off the run line) still carries it.
 */
const SINK = 0.2;
function bar(b: BuildingTools, F: FR, t0: number, t1: number, y0: number, y1: number, proj: number, c: Col) {
  const n = Math.max(1, Math.ceil((t1 - t0) / 12)), step = (t1 - t0) / n;
  for (let k = 0; k < n; k++) slab(b, F.f, t0 + step * (k + 0.5), y0, step, y1 - y0, proj + SINK, c, -SINK);
}
function cornice(b: BuildingTools, F: FR, t0: number, t1: number, y: number, h: number, lid: number, pitch = 0.8, fp = 0.13) {
  bar(b, F, t0, t1, y, y + h * 0.65, fp, C.stone);
  for (let t = t0 + pitch / 2; t < t1 - 0.2; t += pitch) slab(b, F.f, t, y + h * 0.2, 0.14, h * 0.6, lid * 0.75, C.stone, 0.13);
  bar(b, F, t0 - 0.04, t1 + 0.04, y + h * 0.82, y + h, lid, C.stone);
}

// canal rows (crop metres)
const RA = scaleRows([[12.4, 13.8], [9.6, 11.5], [6.6, 9.0]], 1);
const RB = scaleRows([[10.0, 11.6], [7.5, 9.4], [4.9, 6.9]], 0.93);
const RC: [number, number][] = [[10.3, 11.7], [7.7, 9.5], [5.1, 7.0]];
const RD = scaleRows([[11.1, 12.5], [8.2, 10.2], [5.4, 7.7]], 0.97);
const RCAFE = scaleRows([[12.4, 14.0], [9.1, 11.1], [6.0, 7.9]], 1.05);
// Staalstraat townhouse rows
const RT = scaleRows([[9.1, 11.2], [6.1, 8.3]], 0.94);

export function buildKloveniersburgwal117143(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const snapped = snapAcrossPands(split.flat() as never, pandOf) as unknown as Surface[];
  // each house redrawn whole from its BAG footprint (houseShells): a front house under a saddle roof with its ridge parallel to
  // its street at its front eaves (the cornice or gable-foot line), the rest of the lot behind it flat at 3DBAG's height;
  // the cafe (pand 7) flat at 18.1 m as 3DBAG drew it
  const staal = {a: [-7.68, 8.56] as P2, n: norm2(-0.103, 0.995)};
  const ES: P2 = [0.09, 9.25], EU = norm2(11.91 - 0.09, 10.59 - 9.25);
  // a gable stands on its house's cut-down front, 0.3 m past the party lines; the roof runs back from it
  const seat = (s0: number, s1: number, y: number) => ({across: true, acrossOnFront: true, steps: [gableSeat([ES[0] + EU[0] * (s0 - 0.3), ES[1] + EU[1] * (s0 - 0.3)], [ES[0] + EU[0] * (s1 + 0.3), ES[1] + EU[1] * (s1 + 0.3)], y)]});
  // the red house's front, which BAG draws in seven short jogs, is one flat wall
  const rings = raw0.nativeRings.map((r, i) => (i === 2 ? r.filter(p => p[1] < 9.2 || p[0] < -0.1 || p[0] > 4.19) : r));
  const roofs = houseShells(snapped, pandOf, rings, {a: [-6.65, -15.70], n: norm2(-0.875, -0.485)}, {
    0: {depth: 11, eaves: 16.2, ridge: 19.2},
    1: {depth: 10, eaves: 13.5, ridge: 16.0},
    3: {depth: 10, eaves: 14.6, ridge: 17.0},
    4: {depth: 10, eaves: 13.5, ridge: 16.0},
    5: {depth: 6, eaves: 13.0, ridge: 15.2, street: staal},
    2: {depth: 9, eaves: 13.0, ridge: 15.8, street: staal, ...seat(0, 4.1, 11.75)},
    6: {depth: 9, eaves: 8.05, ridge: 10.2, street: staal, ...seat(4.1, 8.4, 7.65)},
    8: {depth: 9, eaves: 8.05, ridge: 10.2, street: staal, ...seat(8.4, 11.9, 7.65)},
    7: {depth: 99, eaves: 18.1, ridge: 18.1},
  });
  const partyWall = isParty(roofs.party);
  const src: Src = {...raw0, surfacePand: roofs.pands, surfaces: weldTJunctions(roofs.surfaces as never) as never};

  const fCanal: Front = {
    tag: 'w01-299',
    a: [-6.65, -15.70],
    b: [-18.53, 5.74],
    n: norm2(-0.875, -0.485),
    ownEdge: true, joinSplit: true,
    segs: [
      { // A: three bays, raised ground floor over a basement
        s: [0, 5.2],
        bands: [[2.55, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 1.2, w: 0.95, y: [2.62, 5.70], o: DOOR(C.dark, 2.2)},
          ...cells([2.8, 4.45], 0.95, [[2.80, 5.70]], () => SASH(2, 3)),
          ...cells([1.2, 2.8, 4.45], 0.95, RA, r => SASH(2, r === 2 ? 3 : 2)),
          ...cells([2.8, 4.45], 0.9, [[0.4, 2.2]], () => SASH(2, 2)),
        ],
      },
      { // B: two bays, door in a white surround, attic hatch in the cornice
        s: [5.2, 9.2],
        bands: [[1.0, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 6.35, w: 1.05, y: [1.95, 4.00], o: SASH(2, 2)},
          {s: 8.25, w: 1.0, y: [1.10, 4.10], o: DOOR(C.dark, 2.3)},
          ...cells([6.35, 8.2], 1.1, RB, () => SASH(2, 2)),
          {s: 6.9, w: 0.9, y: [11.9, 12.85], o: SASH(2, 1)},
        ],
      },
      { // C: glazed ground bay with an oval light, door, two bays above, dentil cornice
        s: [9.2, 13.0],
        bands: [[1.55, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 10.0, w: 0.9, y: [1.62, 4.40], o: DOOR(C.dark, 2.0)},
          {s: 11.85, w: 2.1, y: [1.70, 4.40], o: SHOP(3)},
          {s: 11.85, w: 1.9, y: [0.10, 1.45], o: SASH(3, 1)},
          ...cells([10.4, 12.1], 1.05, RC, () => SASH(2, 2)),
        ],
      },
      { // D: two bays with balconettes, door in a white surround
        s: [13.2, 16.4],
        bands: [[1.55, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 14.2, w: 1.25, y: [2.15, 4.45], o: SASH(2, 2)},
          {s: 15.75, w: 0.85, y: [1.62, 4.45], o: DOOR(C.dark, 2.1)},
          ...cells([14.1, 15.65], 1.05, RD, () => SASH(2, 2)),
        ],
      },
      { // Cafe de Doelen: grey stone shop base, brown-red brick, four bays on three storeys
        s: [16.8, 24.6],
        bands: [[5.1, C.plinth], [99, C.brick]],
        wins: [
          retailBay(18.1, 2.0, [0.45, 4.55]),
          {s: 20.35, w: 1.3, y: [0.20, 4.55], o: DOOR(C.dark, 2.6)},
          retailBay(22.6, 2.4, [0.45, 4.55]),
          ...cells([17.6, 19.4, 21.3, 23.1], 1.15, RCAFE, () => SASH(2, 2)),
        ],
      },
    ],
    extra: (tools, F) => {
      cornice(tools, F, 0, 5.2, 14.9, 1.2, 0.7);
      cornice(tools, F, 5.2, 9.2, 12.95, 0.47, 0.55);
      // B's attic hatch: open white shutters either side
      for (const s of [6.2, 7.6]) slab(tools, F.f, s, 11.85, 0.45, 1.05, 0.06 + SINK, C.stone, -SINK);
      cornice(tools, F, 9.2, 13.0, 12.1, 1.32, 0.45, 0.45);
      cornice(tools, F, 13.2, 16.4, 12.35, 1.07, 0.5);
      cornice(tools, F, 16.8, 24.6, 15.6, 1.6, 0.6);
      // white door surrounds (B, C bay, D) and C's bay head
      for (const [s, w, y1] of [[8.25, 1.5, 4.5], [15.75, 1.3, 4.85]] as const) {
        slab(tools, F.f, s - w / 2 + 0.1, 1.0, 0.2, y1 - 1.0, 0.12 + SINK, C.stone, -SINK);
        slab(tools, F.f, s + w / 2 - 0.1, 1.0, 0.2, y1 - 1.0, 0.12 + SINK, C.stone, -SINK);
        slab(tools, F.f, s, y1, w + 0.15, 0.3, 0.18 + SINK, C.stone, -SINK);
      }
      bar(tools, F, 9.3, 12.9, 4.5, 4.75, 0.15, C.stone);
      // D's wrought-iron balconettes under the second and third storeys
      for (const s of [14.1, 15.65]) for (const y of [RD[1][0], RD[2][0]]) {
        slab(tools, F.f, s, y + 0.55, 1.1, 0.04, 0.04, C.rail, 0.22);
        slab(tools, F.f, s, y, 1.1, 0.04, 0.24, C.rail, 0);
      }
      // cafe: stone keystones over the upper windows, string courses, burgundy awning over the shop
      for (const s of [17.6, 19.4, 21.3, 23.1]) for (const y of RCAFE.slice(1)) slab(tools, F.f, s, y[1] + 0.05, 0.3, 0.35, 0.1, C.stone, 0);
      for (const y of [RCAFE[1][0] - 0.2, RCAFE[2][0] - 0.2]) longBand(tools, F, 16.85, 24.55, y, y + 0.12, 0.12, C.stone);
      longBand(tools, F, 16.9, 24.5, 4.75, 5.1, 0.9, C.awning);
    },
  };

  // Cafe de Doelen's Staalstraat return, run on to the corner pier (s 9.3)
  const fDoelenS: Front = {
    tag: 'w05-187',
    a: [-18.10, 7.20],
    b: [-7.87, 8.41],
    n: norm2(-0.12, 0.993),
    ownEdge: true, joinSplit: true,
    segs: [{
      s: [0, 10.3],
      bands: [[5.1, C.plinth], [99, C.brick]],
      wins: [
        retailBay(2.9, 1.6, [0.45, 4.55]),
        retailBay(6.15, 1.3, [0.45, 4.55]),
        ...cells([0.9, 5.4, 9.3], 1.05, RCAFE, () => SASH(2, 2)),
      ],
    }],
    extra: (tools, F) => {
      longBand(tools, F, 0.2, 7.6, 4.75, 5.1, 0.9, C.awning);
      cornice(tools, F, 0.1, 10.15, 15.6, 1.6, 0.6, 0.7, 0.24);
    },
  };

  // Staalstraat charcoal townhouse: three bays, door under an arched white hood, console frieze, round-headed dormer
  const fMidS: Front = {
    tag: 'w04-186',
    a: [-7.68, 8.56],
    b: [-0.21, 9.33],
    n: norm2(-0.103, 0.995),
    ownEdge: true, joinSplit: true,
    segs: [{
      s: [0, 7.51],
      bands: [[1.0, C.plinth], [99, C.charcoal]],
      wins: [
        ...cells([1.5, 3.6], 1.3, [[2.10, 4.95]], () => SASH(2, 3)),
        {s: 6.0, w: 1.05, y: [1.10, 4.30], o: DOOR(C.dark, 2.4)},
        ...cells([1.5, 3.6, 6.0], 1.3, RT, () => SASH(2, 2)),
      ],
    }],
    extra: (tools, F) => {
      cornice(tools, F, 0, 7.51, 10.9, 2.02, 0.45, 1.25);
      slab(tools, F.f, 6.0, 4.35, 1.5, 0.45, 0.2, C.stone, 0);
      // round-headed white dormer on the roof behind the cornice
      slab(tools, F.f, 3.6, 13.0, 1.6, 1.6, 0.9, C.stone, -0.6);
      slab(tools, F.f, 3.6, 13.25, 1.0, 1.1, 0.05, C.dark, 0.32);
    },
  };

  // Staalstraat: the red neck-gable house (s 0..4.1) and two charcoal bell-gable houses over shops (4.1..8.4, 8.4..11.9)
  const fEastS: Front = {
    tag: 'w02-185',
    a: [0.09, 9.25],
    b: [11.91, 10.59],
    n: norm2(-0.09, 0.996),
    ownEdge: true, joinSplit: true,
    segs: [
      {
        s: [0, 4.1],
        bands: [[3.75, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.0, w: 1.0, y: [0.15, 3.45], o: DOOR(C.dark, 2.4)},
          retailBay(2.8, 2.0, [0.35, 3.45]),
          {s: 2.05, w: 3.5, y: [3.95, 5.55], o: SASH(4, 1)},
          ...cells([1.2, 3.0], 1.15, [[9.3, 11.0], [6.7, 8.5]], () => SASH(2, 2)),
        ],
      },
      {
        s: [4.1, 8.4],
        bands: [[3.8, C.plinth], [99, C.charcoal]],
        wins: [
          retailBay(5.3, 1.9, [0.35, 3.45]),
          {s: 7.4, w: 1.0, y: [0.15, 3.45], o: DOOR(C.dark, 2.4)},
          ...cells([5.5, 7.5], 1.2, [[4.6, 6.6]], () => SASH(2, 2)),
        ],
      },
      {
        s: [8.4, 11.9],
        bands: [[3.8, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 9.4, w: 1.0, y: [0.15, 3.45], o: DOOR(C.dark, 2.4)},
          retailBay(11.0, 1.3, [0.35, 3.45]),
          ...cells([9.45, 10.9], 1.05, [[4.6, 6.6]], () => SASH(2, 2)),
        ],
      },
    ],
    extra: (tools, F) => {
      // the neck-gable house's white cornice at the gable foot; Mario Smartshop's red fascia
      bar(tools, F, 4.3, 6.4, 2.95, 3.6, 0.18, C.awning);
      // the three gables (Staalstraat, TMX7316010203-002365_pano_0000_000083 and -001051_pano_0002_002047/2048, their heights taken in 4 %
      // for the near, leaning camera): the red bell with its light, and the two charcoal ones, the second with a shell in its crown
      bellGable(tools, F.f, {x0: 0.02, x1: 4.08, axis: 2.35, neckHalf: 1.02, shoulderY: 13.1, clawTopY: 15.4, corniceY: 16.35, corniceH: 0.24, corniceHalf: 1.24, apexY: 17.15, thick: 0.45},
        {flush: true, brick: C.brick, stone: C.stone, frame: C.frame, footY: 11.75, band: 0.17, headIn: 0.16, feet: {kind: 'scroll', r: 0.24}, crest: {kind: 'palmette', h: 0.6}, lights: [{s: 2.35, w: 1.3, y: [11.9, 13.45], cols: 2, sill: C.stone}]});
      drawHoistBeam(tools, F, 2.35, 16.1, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
      bellGable(tools, F.f, {x0: 4.12, x1: 8.38, axis: 6.45, neckHalf: 0.92, shoulderY: 8.05, clawTopY: 9.6, corniceY: 10.0, corniceH: 0.2, corniceHalf: 1.14, apexY: 10.8, thick: 0.45},
        {flush: true, brick: C.charcoal, stone: C.stone, frame: C.frame, footY: 7.65, band: 0.2, feet: {kind: 'carved', w: 1.05, h: 0.5}, lights: [{s: 6.45, w: 1.0, y: [7.8, 8.95], cols: 2, rows: 2, sill: C.stone}]});
      drawHoistBeam(tools, F, 6.45, 9.6, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
      scrollNeckGable(tools, F.f, {x0: 8.42, x1: 11.88, axis: 10.15, neckHalf: 0.86, shoulderY: 8.05, clawTopY: 9.8, corniceY: 10.05, corniceH: 0.2, corniceHalf: 1.05, apexY: 10.8, crown: 'segment', thick: 0.45},
        {flush: true, brick: C.charcoal, stone: C.stone, frame: C.frame, footY: 7.65, scroll: 0.22, wingTop: 0.16, crownHalf: 0.75, shell: true, lights: [{s: 10.15, w: 0.95, y: [7.8, 8.9], cols: 2, rows: 1, sill: C.stone}]});
      drawHoistBeam(tools, F, 10.15, 9.35, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    partyWall(w) || w.len < 3.4 || w.yt - w.yb < 3.4
    || (w.cz < 5.0 && w.n[1] > 0.5)
    || (Math.abs(w.cx) < 8 && Math.abs(w.cz) < 8);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows = ([[4.0, 6.2], [7.0, 9.0], [10.0, 11.8]] as [number, number][]).filter(y => y[1] < w.yt - 0.6);
    return {bands: [[99, C.charcoal]], rows: rows.map(y => ({y, pitch: 2.6, w: 1.1, o: SASH(2, 2)}))};
  };

  // houseShells splits a front wall at its neighbours' roof corners: an opening across such a split is one window cut on both pieces
  for (const f of [fEastS]) for (const g of f.segs) g.wins = g.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal, fDoelenS, fMidS, fEastS],
    wall: C.charcoal,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.charcoal,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    // shell parts above the rebuilt fronts (gable tops) take their own house's brick: the neck-gable house and the cafe return
    // red-brown, the bell gables and the rest charcoal
    wallFor: w => (w.n[1] > 0.9 && w.cz > 6 && ((w.cx > -0.5 && w.cx < 4.0) || w.cx < -8.0) ? C.brick : C.charcoal),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
