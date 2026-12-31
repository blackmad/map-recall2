import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, longBand, roofSlope, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {houseShells, isParty} from './canal-ensemble-kit';
import {bellGable, gableSeat, scrollNeckGable} from './canal-gables';
import source from './brouwersgracht-48-56-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Brouwersgracht 46-56 canal row (six canal houses, Rijksmonumenten 759-763 and Brouwersgracht 46; anchored at RM 759,
 * BAG 0363100012175131). BAG addresses per pand: 6 = #56 (corner of the Binnen Wieringerstraat), 7 = #54, 5 = #52, 3 = #50,
 * 0 = #48, 1 = #46 with Binnen Vissersstraat 28-30 behind it.
 *
 * Re-review 2026-12-09 (lane mon-oldlane-ensembles-20261209; the first pass on lane centrum-ensembles-20261208 was rejected):
 * the canal front laid out from the Gemeente Amsterdam panorama b_20241203_0939_Track01_Sphere_00505 (December 2024,
 * leaf-off, CC BY 4.0) rectified onto the whole 30.8 m front at 50 px/m, read on a metre grid; s runs along the front from
 * #56's corner, y from the pavement. The house lines fall within 0.2 m of BAG's except #56, whose front the photo shows
 * 1 m narrower than its 6.9 m lot: its openings are spread over the lot (x1.15). Register texts (RCE 759-763) read first:
 *  - #56 (s 0..6.9, RM 763, 1744): near-black brick over a white timber pui (three windows and a door), three bays on four
 *    storeys (the top middle one a loading door), a neck gable with white sandstone claws, the neck window and a tall
 *    scrolled crown to 18 m ("rijk gebeeldhouwde ingezwenkte halsgevel ... gelobde volutenafdekking");
 *  - #54 (6.9..12.6, RM 762): red-brown brick, white pui with two doors (one under a diamond transom) and two windows, three
 *    bays on three storeys, an ingezwenkte neck gable with small white claws, the neck window and hoist beam to 16.2;
 *  - #52 (12.6..16.8, RM 761, 1749): white pui with a window pair and two doors under oval lights, the gevelsteen over its
 *    middle, two bays on two storeys and a window pair on the third, a low neck gable to 14.3;
 *  - #50 (16.8..21.0, RM 760): white pui with two doors and a wide window ("houten pui met twee deuren"), two bays on three
 *    storeys, a neck gable with white claw scrolls to 14.6;
 *  - #48 (21.0..25.9, RM 759): red-brown brick to the pavement, a souterrain light, the tall door and tall window of the
 *    ground storey ("deurkalven en snijramen"), two bays on two storeys, the sandstone dolphin neck gable to 14.8;
 *  - #46 (25.9..30.8): charcoal brick over a white pui (door between two windows), two windows on the first floor, a
 *    three-light window on the second, a white sandstone bell gable with a two-light window to 12.4.
 * The side streets were only seen obliquely (Binnen Wieringerstraat, panorama recording_2025-06-16_03-46-32_01265: #56's white
 * rusticated ground storey and three window columns; Binnen Vissersstraat, b_20241121_1354_Track01_Sphere_00427: #46's
 * charcoal side and the white small-paned mezzanine pui of 28-30). Binnen Wieringerstraat 25 (pand 4) and Binnen
 * Vissersstraat 26 (pand 2), behind the row and not readable in any panorama, are left to the tiles.
 * Roofs: each house redrawn whole from its BAG footprint (`houseShells`), a saddle running back from its gable (`canal-gables.ts`).
 * Not drawn: #48's dolphins as such, #52's red gable shutters, shop lettering, lamp brackets.
 */
const C = {
  brick: 'brick',
  red: 'red',
  umber: 'pink',
  charcoal: 'greyBrick',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  door: 'bronze',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

/** the pands behind the row (Binnen Wieringerstraat 25, Binnen Vissersstraat 26): no panorama reads them, the tiles draw them */
export const BROUWERSGRACHT_TILE_PANDS = [4, 2];

const SASH = (cols = 2, rows = 2): OpenOpts => ({depth: 0.17, edge: 0.08, bar: 0.05, frame: C.frame, cols, rows, ...slimSash(cols, rows)});
const DOOR = (transom = 2.3, back: Col = C.dark): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [transom], back});
const PUI = (cols = 2, transom = 2.3): OpenOpts => ({depth: 0.22, edge: 0.08, bar: 0.05, frame: C.frame, cols, rows: 2, bars: [transom]});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts): Win[] => ys.flatMap(y => cols.map(s => ({s, w, y, o})));
/** #56's front is 1 m narrower in the photo than its lot: photo s (from the crop) onto the lot */
const m56 = (s: number) => Math.round((s - 1.0) * 1.15 * 100) / 100;

export function buildBrouwersgracht4856(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const keep = raw0.surfaces.map((_, i) => !BROUWERSGRACHT_TILE_PANDS.includes(raw0.surfacePand[i]));
  const feet = raw0.surfaces.filter((_, i) => keep[i]).map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const pandOf = raw0.surfacePand.filter((_, i) => keep[i]);
  const street = {a: [-23.62, -3.51] as P2, n: norm2(-0.358, 0.934)};
  const U = norm2(28.77, 10.89);
  // each house whole from its BAG footprint: a saddle from the gable shoulder, its end closed by the gable
  const on = (s: number): P2 => [street.a[0] + U[0] * s, street.a[1] + U[1] * s];
  /** a bell-gabled house: its saddle runs back from the street, starting behind the gable's foot at `y` */
  const bell = (s0: number, s1: number, eaves: number, ridge: number, y: number) => ({eaves, ridge, across: true, acrossOnFront: true, steps: [gableSeat(on(s0 - 0.3), on(s1 + 0.3), y)]});
  const roofs = houseShells(feet, pandOf, raw0.nativeRings, street, {
    6: {depth: 99, ...bell(0, 6.9, 13.85, 16.8, 13.85)},
    7: {depth: 99, ...bell(6.9, 12.63, 12.95, 15.3, 12.8)},
    5: {depth: 99, ...bell(12.63, 16.84, 12.0, 13.7, 11.85)},
    3: {depth: 99, ...bell(16.84, 21.01, 12.2, 14.0, 11.95)},
    0: {depth: 99, ...bell(21.01, 25.95, 11.25, 13.7, 11.25)},
    1: {depth: 9, ...bell(25.95, 30.8, 9.3, 11.5, 9.05), rear: 9.0},
  });
  const partyWall = isParty(roofs.party);
  const src: Src = {...raw0, surfacePand: roofs.pands, surfaces: roofs.surfaces};

  const fCanal: Front = {
    tag: 'w01-201',
    a: [-23.62, -3.51],
    b: [5.15, 7.38],
    n: norm2(-0.358, 0.934),
    ownEdge: true,
    segs: [
      { // #56: white timber pui, three bays on four storeys
        s: [0, 6.9],
        bands: [[4.5, C.stone], [99, C.umber]],
        wins: [
          {s: m56(2.05), w: 1.25, y: [0.9, 4.0], o: PUI(2, 2.1)},
          {s: m56(3.35), w: 0.8, y: [0.3, 3.9], o: DOOR(2.7)},
          {s: m56(4.7), w: 1.15, y: [0.9, 4.0], o: PUI(2, 2.1)},
          {s: m56(6.0), w: 1.15, y: [0.9, 4.0], o: PUI(2, 2.1)},
          ...cells([m56(2.1), m56(4.0), m56(5.85)], 1.2, [[4.7, 6.6], [7.3, 9.3], [9.8, 11.6]], SASH(2, 3)),
          ...cells([m56(2.1), m56(5.85)], 1.2, [[12.35, 13.65]], SASH(2, 2)),
          {s: m56(4.0), w: 1.2, y: [12.35, 13.65], o: {...DOOR(1.0, C.door), bars: []}},
        ],
      },
      { // #54: white pui (window, door with a light over it, window, door under a diamond transom), three bays on three storeys
        s: [6.9, 12.63],
        bands: [[4.5, C.stone], [99, C.red]],
        wins: [
          {s: 8.3, w: 1.2, y: [1.3, 4.1], o: PUI(2, 1.8)},
          {s: 9.65, w: 0.7, y: [0.3, 4.1], o: DOOR(2.2)},
          {s: 10.75, w: 0.7, y: [1.3, 4.1], o: PUI(1, 1.8)},
          {s: 11.75, w: 0.75, y: [0.3, 4.1], o: DOOR(3.1)},
          ...cells([8.15, 9.85, 11.6], 1.2, [[5.2, 7.1], [8.0, 10.0]], SASH(2, 3)),
          ...cells([8.15, 9.85, 11.6], 1.2, [[10.8, 12.4]], SASH(2, 2)),
        ],
      },
      { // #52: white pui (window pair, two doors under oval lights), two bays on two storeys, a window pair on the third
        s: [12.63, 16.84],
        bands: [[4.3, C.stone], [99, C.brick]],
        wins: [
          {s: 13.35, w: 1.1, y: [1.0, 3.9], o: PUI(2, 2.0)},
          {s: 14.35, w: 0.55, y: [1.0, 3.9], o: PUI(1, 2.0)},
          {s: 15.58, w: 0.65, y: [0.5, 3.9], o: DOOR(2.6)},
          {s: 16.3, w: 0.65, y: [0.5, 3.9], o: DOOR(2.6)},
          ...cells([13.8, 15.9], 1.3, [[4.7, 6.4], [7.1, 8.9]], SASH(2, 3)),
          {s: 14.62, w: 2.1, y: [9.9, 11.2], o: SASH(6, 3)},
        ],
      },
      { // #50: white pui (two doors, a wide window), two bays on three storeys
        s: [16.84, 21.01],
        bands: [[4.3, C.stone], [99, C.brick]],
        wins: [
          {s: 17.65, w: 0.7, y: [0.6, 4.0], o: DOOR(2.4)},
          {s: 18.5, w: 0.75, y: [0.6, 4.0], o: DOOR(2.4)},
          {s: 19.95, w: 1.6, y: [0.6, 4.0], o: PUI(2, 2.4)},
          ...cells([18.2, 19.85], 1.15, [[4.6, 6.8], [7.3, 9.1]], SASH(2, 3)),
          ...cells([18.2, 19.85], 1.15, [[9.8, 11.4]], SASH(2, 2)),
        ],
      },
      { // #48: red-brown brick to the pavement, souterrain light, tall door and tall window, two bays on two storeys
        s: [21.01, 25.95],
        bands: [[0.75, C.plinth], [99, C.red]],
        wins: [
          {s: 24.7, w: 1.4, y: [0.1, 0.7], o: SASH(3, 1)},
          {s: 22.35, w: 1.7, y: [1.1, 5.6], o: {...DOOR(3.4), cols: 2}},
          {s: 24.75, w: 1.45, y: [1.7, 5.6], o: SASH(2, 4)},
          ...cells([22.55, 24.75], 1.45, [[6.4, 8.3], [8.9, 10.6]], SASH(2, 3)),
        ],
      },
      { // #46: charcoal brick over a white pui (window, door, window), two windows, a three-light window
        s: [25.95, 30.8],
        bands: [[3.9, C.stone], [99, C.charcoal]],
        wins: [
          {s: 27.3, w: 1.2, y: [0.8, 3.6], o: PUI(2, 2.0)},
          {s: 28.55, w: 0.9, y: [0.3, 3.5], o: DOOR(2.6)},
          {s: 29.9, w: 1.2, y: [0.8, 3.6], o: PUI(2, 2.0)},
          ...cells([27.6, 29.7], 1.5, [[4.2, 6.0]], SASH(2, 2)),
          {s: 28.7, w: 3.5, y: [6.7, 8.1], o: SASH(3, 1)},
        ],
      },
    ],
    extra: (tools, F) => {
      // pui cornices
      longBand(tools, F, 0, 6.9, 4.25, 4.55, 0.18, C.stone);
      longBand(tools, F, 6.9, 12.63, 4.2, 4.5, 0.15, C.stone);
      longBand(tools, F, 12.63, 21.01, 4.0, 4.3, 0.15, C.stone);
      longBand(tools, F, 25.95, 30.8, 3.6, 3.9, 0.15, C.stone);
      // #52's gevelsteen over the pui
      slab(tools, F.f, 14.9, 4.4, 0.6, 0.55, 0.14, C.stone, 0);
      // the gables, read off the leaf-off panorama TMX7316010203-001054_pano_0000_006563 (2019-01-15, 25 m off) laid flat beside the
      // model (front-pair.ts); #56 spread over its lot as its windows are
      const hoist = (s: number, y: number) => drawHoistBeam(tools, F, s, y, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
      const dress = (brick: Col) => ({flush: true, brick, stone: C.stone, frame: C.frame});
      // #56: the tall bell, carved blocks on its shoulders, a palmette on the round head
      bellGable(tools, F.f, {x0: 0.02, x1: 6.88, axis: 3.35, neckHalf: 1.42, shoulderY: 13.85, clawTopY: 15.75, corniceY: 16.4, corniceH: 0.28, corniceHalf: 1.68, apexY: 17.75, thick: 0.45},
        {...dress(C.umber), feet: {kind: 'carved', w: 1.6, h: 1.0}, crest: {kind: 'palmette', h: 0.55}, lights: [{s: 3.35, w: 1.0, y: [14.85, 15.9], cols: 1}]});
      hoist(3.35, 16.6);
      // #54
      bellGable(tools, F.f, {x0: 6.92, x1: 12.61, axis: 9.75, neckHalf: 1.12, shoulderY: 12.95, clawTopY: 14.55, corniceY: 15.1, corniceH: 0.24, corniceHalf: 1.35, apexY: 16.05, thick: 0.45},
        {...dress(C.red), footY: 12.8, feet: {kind: 'carved', w: 0.95, h: 0.6}, crest: {kind: 'palmette', h: 0.5}, lights: [{s: 9.75, w: 0.95, y: [13.05, 14.25], cols: 2, sill: C.stone}]});
      hoist(9.75, 14.95);
      // #52: the low bell without a crest, its light standing on the shoulder line
      bellGable(tools, F.f, {x0: 12.65, x1: 16.82, axis: 14.6, neckHalf: 0.86, shoulderY: 12.0, clawTopY: 13.35, corniceY: 13.75, corniceH: 0.18, corniceHalf: 1.02, apexY: 14.5, thick: 0.45},
        {...dress(C.brick), footY: 11.85, band: 0.17, headIn: 0.16, feet: {kind: 'carved', w: 0.75, h: 0.5}, lights: [{s: 14.6, w: 0.95, y: [12.05, 13.1], cols: 3, rows: 3}]});
      hoist(14.6, 13.55);
      // #50: the slender one, its feet rolled up at the party lines
      bellGable(tools, F.f, {x0: 16.86, x1: 20.99, axis: 18.88, neckHalf: 0.72, shoulderY: 12.2, clawTopY: 13.75, corniceY: 14.1, corniceH: 0.17, corniceHalf: 0.9, apexY: 14.7, thick: 0.45},
        {...dress(C.brick), footY: 11.95, band: 0.17, headIn: 0.16, feet: {kind: 'scroll', r: 0.24}, crest: {kind: 'palmette', h: 0.36}, lights: [{s: 18.88, w: 0.8, y: [12.15, 13.05]}]});
      hoist(18.88, 13.5);
      // #48: the straight neck between carved wings (its dolphins drawn as the kit's scrolls and leaves), an arched crown with a shell
      scrollNeckGable(tools, F.f, {x0: 21.03, x1: 25.93, axis: 23.25, neckHalf: 1.2, shoulderY: 11.25, clawTopY: 13.95, corniceY: 14.1, corniceH: 0.25, corniceHalf: 1.42, apexY: 15.05, crown: 'segment', thick: 0.45},
        {...dress(C.red), scroll: 0.3, wingTop: 0.24, crownHalf: 0.85, shell: true, lights: [{s: 23.25, w: 0.8, y: [11.45, 12.55], sill: C.stone}]});
      hoist(23.25, 13.25);
      // #46: the wide white bell over the window-head band, big rolled feet, a vase of leaves on top
      longBand(tools, F, 25.95, 30.8, 8.7, 9.0, 0.12, C.stone);
      bellGable(tools, F.f, {x0: 25.97, x1: 30.78, axis: 28.4, neckHalf: 1.3, shoulderY: 9.1, clawTopY: 10.75, corniceY: 11.25, corniceH: 0.24, corniceHalf: 1.55, apexY: 12.15, thick: 0.45},
        {...dress(C.charcoal), footY: 9.05, band: 0.26, feet: {kind: 'scroll', r: 0.36}, crest: {kind: 'palmette', h: 0.55}, lights: [{s: 28.4, w: 1.1, y: [9.2, 10.55], cols: 2}]});
    },
  };

  // Binnen Wieringerstraat: #56's side, s from its north end (panorama recording_2025-06-16_03-46-32_01265, 41 deg oblique,
  // rectified; its 10.5 m visible run spread over the 13.35 m wall): a white rusticated ground storey with the wide
  // restaurant window at the north end, two windows and a door; three window columns on three storeys above
  const fWieringer: Front = {
    tag: 'w04-300',
    a: [-16.94, -15.06],
    b: [-23.62, -3.51],
    n: norm2(-0.866, -0.5),
    segs: [{
      s: [0, 13.35],
      bands: [[4.5, C.stone], [99, C.umber]],
      wins: [
        {s: 1.6, w: 2.2, y: [0.6, 3.9], o: PUI(2, 2.4)},
        ...cells([5.4, 9.4], 1.3, [[0.9, 3.9]], PUI(2, 2.1)),
        {s: 12.2, w: 0.9, y: [0.2, 3.6], o: DOOR(2.6)},
        ...cells([5.1, 9.3, 11.95], 1.2, [[4.9, 6.8], [7.3, 9.3], [9.8, 11.6]], SASH(2, 3)),
      ],
    }],
    extra: (tools, F) => longBand(tools, F, 0, 13.35, 4.25, 4.55, 0.18, C.stone),
  };

  // Binnen Vissersstraat: #46's charcoal side, then 28-30 (brown brick over a white small-paned mezzanine pui)
  const fVissers: Front = {
    tag: 'w03-119',
    a: [5.15, 7.38],
    b: [10.76, -2.62],
    n: norm2(0.874, 0.486),
    facing: 0.95,
    segs: [
      {
        s: [0, 3.75],
        bands: [[3.9, C.stone], [99, C.charcoal]],
        wins: [
          {s: 1.9, w: 1.2, y: [0.8, 3.6], o: PUI(2, 2.0)},
          ...cells([1.9], 1.2, [[4.2, 6.0], [6.7, 8.1]], SASH(2, 2)),
        ],
      },
      {
        s: [3.75, 11.5],
        bands: [[4.2, C.stone], [99, C.brick]],
        wins: [
          // the 2.2 m stair bay standing 1 m proud (s 3.74..5.91), then 28-30's own wall
          {s: 4.8, w: 1.0, y: [0.2, 3.6], o: DOOR(2.4)},
          ...cells([6.5, 7.6, 8.7, 9.8, 10.9], 0.85, [[0.6, 1.9]], SASH(1, 1)),
          ...cells([6.4, 7.3, 8.2, 9.1, 10.0, 10.9], 0.7, [[2.4, 3.9]], SASH(2, 2)),
          ...cells([4.8], 1.1, [[4.8, 6.6], [7.3, 9.0]], SASH(2, 3)),
          ...cells([7.0, 8.8, 10.6], 1.2, [[4.8, 6.6], [7.3, 9.0]], SASH(2, 3)),
        ],
      },
    ],
  };

  // the row's back walls against the court; walls against the next house or a tile pand: plain
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    partyWall(w) || w.len < 3.4 || w.yt - w.yb < 3.4;
  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows = ([[3.9, 5.9], [6.8, 8.7], [9.6, 11.3]] as [number, number][]).filter(y => y[1] < w.yt - 0.6);
    return {bands: [[99, C.brick]], rows: rows.map(y => ({y, pitch: 2.6, w: 1.05, o: {...SASH(2), depth: 0.10}}))};
  };

  // houseShells splits a front wall at its neighbours' roof corners: an opening across such a split is one window cut on both pieces
  const fronts = [fCanal, fWieringer, fVissers].map((F): Front => ({...F, joinSplit: true, segs: F.segs.map(g => ({...g, wins: g.wins.map(w => ({...w, across: true}))}))}));
  buildHandBlock(b, {
    src: src as never,
    fronts,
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
