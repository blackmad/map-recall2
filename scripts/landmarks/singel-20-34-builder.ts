import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './singel-20-34-footprints.json';

/**
 * Singel 20-34 & Brouwersgracht 3 corner ensemble (6 panden, 4 Rijksmonumenten RM 5255, 5258,
 * 5259, 5260, 5261, 5263, 5264, 5265 anchored at BAG 0363100012171101).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/singel-20-34-brief.md:
 *  - Singel SE curved canal bend (Singel 28-34 + w03-124 + w04-125 + w05-123, ~59 m):
 *     * #34-#28: brown brick house, #30 charcoal brick with bold red loft shutters & red door on
 *       double stone stoop, and #28 grey-brown brick with deep white console cornice;
 *     * w03-124 (s 0..17.6): red-brick house with red shutters & white halsgevel, charcoal 3-bay
 *       halsgevel with double stoop, and dark charcoal house with grey ashlar plinth & triglyph
 *       cornice + sandstone attic crest;
 *     * w04-125 (s 0..14.8): dark brown-brick 3-bay house with wrought-iron Juliet railings & deep
 *       console cornice beside grey-brown brick 3-bay house with stone stoop;
 *     * w05-123 (s 0.3..11.2, RM 5255): grand 6-bay charcoal-brick corner mansion under hipped roof
 *       with cream ashlar souterrain, double stoop, carved white doorway with globe transom & deep cornice.
 *  - Brouwersgracht N canal front (w01-20, 29.0 m): corner return + double white-plastered pakhuis
 *    (gepleisterde trapeziumgevel) with French balcony doors + red-brick warehouse house.
 *  - Roomolenstraat SW side (w07-212, w08-302, w09-302, w10-212).
 */
const C = {
  brick: 'brick',
  red: 'red',
  charcoal: 'greyBrick',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  walnut: 'bronze',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const R1: [number, number] = [4.95, 7.55];
const R2: [number, number] = [8.25, 10.35];
const R3: [number, number] = [11.05, 12.65];

const SASH = (cols = 2, back?: Col): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.05], ...(back ? {back} : {})});
const DOOR = (back: Col = C.walnut): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.15], back});
const SHOP = (cols = 3, back?: Col): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: [2.15], ...(back ? {back} : {})});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildSingel2034(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  // Singel 28-34 SE canal front (pands 2, 1, 3: s 0..15.65)
  const fSingel28: Front = {
    tag: 'singel-28-34',
    a: [-11.57, 39.65],
    b: [-5.95, 31.25],
    n: norm2(0.838, 0.545),
    ownEdge: true,
    segs: [
      // #34 (pand 2, s 0..2.96)
      {
        s: [0, 3.90],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          ...[0.85, 2.15].map(s => ({s, w: 0.85, y: [1.45, 4.05] as [number, number], o: SASH(2)})),
          ...[0.85, 2.15].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.82, y, o: SASH(2)}))),
        ],
      },
      // #30 charcoal brick with red door & red shutters (pand 1, s 4.01..10.11)
      {
        s: [3.90, 10.11],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 5.15, w: 1.15, y: [1.55, 4.25], o: DOOR(C.red)},
          {s: 7.05, w: 1.25, y: [1.55, 4.25], o: SASH(3)},
          {s: 8.95, w: 1.25, y: [1.55, 4.25], o: SASH(3)},
          {s: 7.05, w: 1.15, y: [0.15, 1.05], o: DOOR(C.red)},
          ...[5.15, 7.05, 8.95].flatMap(s =>
            [[4.95, 7.55], [8.25, 10.35], [11.05, 12.85], [13.45, 14.65]].map(y => ({s, w: 1.15, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // #28 grey-brown brick with deep white console cornice (pand 3, s 10.11..15.65)
      {
        s: [10.11, 15.65],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 11.15, w: 1.15, y: [1.55, 4.25], o: DOOR(C.dark)},
          {s: 12.88, w: 1.25, y: [1.55, 4.25], o: SASH(2)},
          {s: 14.60, w: 1.25, y: [1.55, 4.25], o: SASH(2)},
          {s: 14.60, w: 1.15, y: [0.15, 1.05], o: DOOR(C.dark)},
          ...[11.15, 12.88, 14.60].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.15, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // #30 stone stoop, red loft shutters flanking central bay & deep white cornice
      slab(tools, F.f, 5.15, 0, 2.20, 1.35, 1.35, C.plinth, -0.24);
      slab(tools, F.f, 5.15, 1.35, 2.25, 0.14, 1.40, C.stone, -0.24);
      for (const ySh of [11.05, 13.45]) {
        slab(tools, F.f, 6.20, ySh, 0.55, 1.65, 0.24, C.red, -0.16);
        slab(tools, F.f, 7.90, ySh, 0.55, 1.65, 0.24, C.red, -0.16);
      }
      longBand(tools, F, 4.01, 10.11, 15.10, 16.30, 0.34, C.stone);
      // #28 stone stoop & deep white console cornice
      slab(tools, F.f, 11.15, 0, 2.10, 1.35, 1.35, C.plinth, -0.24);
      longBand(tools, F, 10.11, 15.65, 13.60, 15.20, 0.34, C.stone);
    },
  };

  // w03-124 SE Singel canal bend (pand 4 + pand 0 left, s 0..17.61)
  const fSingelSouth: Front = {
    tag: 'w03-124',
    a: [-2.73, 26.34],
    b: [7.24, 11.83],
    n: norm2(0.8242, 0.5663),
    ownEdge: true,
    segs: [
      // Red-brick house with red shutters & oval fanlight (pand 4, s -0.33..5.32)
      {
        s: [-0.4, 5.32],
        bands: [[1.25, C.plinth], [99, C.red]],
        wins: [
          {s: 0.95, w: 1.05, y: [1.45, 4.05], o: SASH(2)},
          {s: 2.55, w: 1.05, y: [1.45, 4.05], o: SASH(2)},
          {s: 4.15, w: 1.05, y: [1.45, 4.20], o: DOOR(C.dark)},
          ...[0.95, 2.55, 4.15].flatMap(s =>
            [[4.75, 7.25], [7.95, 10.05]].map(y => ({s, w: 1.00, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // Charcoal-brick 3-bay halsgevel with white doorway surround (pand 0, s 5.32..10.75; split at 8.73)
      {
        s: [5.32, 10.80],
        bands: [[1.25, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 6.15, w: 1.15, y: [1.45, 4.20], o: DOOR(C.dark)},
          {s: 7.55, w: 1.15, y: [1.45, 4.10], o: SASH(2)},
          {s: 9.75, w: 1.15, y: [1.45, 4.10], o: SASH(2)},
          ...[6.15, 7.55].flatMap(s => [R1, R2].map(y => ({s, w: 1.08, y, o: SASH(2)}))),
          ...[R1, R2].map(y => ({s: 9.75, w: 1.08, y, o: SASH(2)})),
        ],
      },
      // Dark charcoal house with grey ashlar ground floor & triglyph attic (pand 0, s 11.07..15.94)
      {
        s: [10.80, 17.61],
        bands: [[3.95, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 12.15, w: 1.25, y: [0.65, 3.25], o: SHOP(2)},
          {s: 13.55, w: 1.25, y: [0.65, 3.25], o: SHOP(2)},
          {s: 15.05, w: 1.15, y: [0.65, 3.25], o: DOOR(C.dark)},
          ...[12.15, 13.55, 15.05].flatMap(s =>
            [[4.75, 7.75], [8.55, 10.85], [11.65, 13.45]].map(y => ({s, w: 1.12, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
    ],
    extra: (tools, F) => {
      // Stoops + red shutters + halsgevel scrolls + triglyph cornice & sandstone attic
      slab(tools, F.f, 5.15, 0, 3.20, 1.35, 1.35, C.plinth, -0.24);
      slab(tools, F.f, 6.15, 4.20, 1.55, 0.45, 0.34, C.stone, -0.20);
      for (const sr of [1.8, 3.3]) slab(tools, F.f, sr, 11.45, 0.55, 1.85, 0.24, C.red, -0.16);
      slab(tools, F.f, 6.90, 11.45, 0.50, 2.20, 0.24, C.stone, -0.18);
      slab(tools, F.f, 9.20, 11.45, 0.50, 2.20, 0.24, C.stone, -0.18);
      longBand(tools, F, 11.07, 15.94, 14.30, 15.30, 0.32, C.stone);
      slab(tools, F.f, 13.50, 15.30, 2.85, 1.25, 0.26, C.stone, -0.16);
    },
  };

  // w04-125 SE Singel canal bend (pand 5 s 3.51..14.47 + pand 0 s -0.32..3.51)
  const fSingelMid: Front = {
    tag: 'w04-125',
    a: [8.27, 10.28],
    b: [16.8, -1.79],
    n: norm2(0.8166, 0.5771),
    ownEdge: true,
    segs: [
      {
        s: [-0.4, 3.51],
        bands: [[3.85, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 1.55, w: 1.25, y: [0.65, 3.25], o: SASH(2)},
          ...[R1, R2, R3].map(y => ({s: 1.55, w: 1.15, y, o: SASH(2)})),
        ],
      },
      // Dark brown brick 3-bay house with Juliet balconies (pand 5, s 3.51..8.34)
      {
        s: [3.51, 8.50],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 4.55, w: 1.05, y: [1.55, 4.15], o: SASH(2)},
          {s: 5.95, w: 1.05, y: [1.55, 4.15], o: SASH(2)},
          {s: 7.35, w: 1.05, y: [1.55, 4.25], o: DOOR(C.dark)},
          ...[4.55, 5.95, 7.35].flatMap(s =>
            [[4.85, 7.45], [8.15, 9.95], [10.45, 11.75]].map(y => ({s, w: 1.02, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // Grey-brown brick 3-bay house (pand 5, s 8.68..14.47)
      {
        s: [8.50, 14.55],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 9.75, w: 1.20, y: [1.55, 4.25], o: SASH(2)},
          {s: 11.55, w: 1.20, y: [1.55, 4.25], o: SASH(2)},
          {s: 13.35, w: 1.15, y: [1.55, 4.30], o: DOOR(C.dark)},
          ...[9.75, 11.55, 13.35].flatMap(s =>
            [[4.90, 7.25], [7.95, 9.75]].map(y => ({s, w: 1.12, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
    ],
    extra: (tools, F) => {
      // Stoops + Juliet balcony rails + white console cornices
      slab(tools, F.f, 7.35, 0, 2.00, 1.35, 1.30, C.plinth, -0.24);
      slab(tools, F.f, 13.35, 0, 2.10, 1.35, 1.30, C.plinth, -0.24);
      for (const yBal of [4.85, 8.15]) slab(tools, F.f, 5.95, yBal, 4.10, 0.75, 0.14, C.dark, 0.04);
      longBand(tools, F, 3.51, 8.34, 11.80, 12.75, 0.34, C.stone);
      longBand(tools, F, 8.68, 14.47, 10.15, 11.10, 0.34, C.stone);
    },
  };

  // w05-123 Singel 20 grand corner mansion (pand 0, s 0.29..11.15, RM 5255)
  const fSingelCorner: Front = {
    tag: 'w05-123',
    a: [16.8, -1.79],
    b: [23.06, -11.43],
    n: norm2(0.8387, 0.5446),
    ownEdge: true,
    segs: [{
      s: [0, 11.49],
      bands: [[1.65, C.stone], [99, C.charcoal]],
      wins: [
        ...[1.35, 2.95, 6.45, 8.15, 9.85].map(s => ({s, w: 1.15, y: [1.85, 4.65] as [number, number], o: SASH(2)})),
        {s: 4.65, w: 1.25, y: [1.85, 4.75], o: DOOR(C.dark)},
        ...[1.35, 2.95, 6.45, 8.15, 9.85].flatMap(s =>
          [[5.45, 8.15], [8.85, 11.05], [11.75, 13.45]].map(y => ({s, w: 1.10, y: y as [number, number], o: SASH(2)})),
        ),
        ...[5.45, 8.15].map(y0 => ({s: 4.65, w: 1.10, y: [y0, y0 === 5.45 ? 8.15 : 11.05] as [number, number], o: SASH(2)})),
        {s: 4.65, w: 1.10, y: [11.75, 13.45], o: SASH(2)},
      ],
    }],
    extra: (tools, F) => {
      slab(tools, F.f, 4.65, 0, 2.80, 1.55, 1.50, C.plinth, -0.24);
      slab(tools, F.f, 4.65, 1.55, 2.85, 0.14, 1.55, C.stone, -0.24);
      slab(tools, F.f, 4.65, 4.75, 1.85, 0.55, 0.42, C.stone, -0.22);
      longBand(tools, F, 0.29, 11.15, 14.55, 15.95, 0.36, C.stone);
    },
  };

  // w01-20 Brouwersgracht N canal front (pand 0, 29.01 m)
  const fBrouwersN: Front = {
    tag: 'w01-20',
    a: [23.06, -11.43],
    b: [-4.18, -21.4],
    n: norm2(0.3437, -0.9391),
    ownEdge: true,
    segs: [
      // Corner mansion return (s 0.10..6.34)
      {
        s: [0, 6.40],
        bands: [[1.65, C.stone], [99, C.charcoal]],
        wins: [
          ...[1.55, 3.35, 5.15].map(s => ({s, w: 1.15, y: [1.85, 4.65] as [number, number], o: SASH(2)})),
          ...[1.55, 3.35, 5.15].flatMap(s =>
            [[5.45, 8.15], [8.85, 11.05], [11.75, 13.45]].map(y => ({s, w: 1.10, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // White plastered double pakhuis (s 6.54..23.94; splits at 8.35, 10.39, 12.47, 19.33, 21.60)
      {
        s: [6.40, 23.94],
        bands: [[99, C.stone]],
        wins: [
          {s: 7.45, w: 1.15, y: [1.45, 3.65], o: SASH(2)},
          {s: 11.40, w: 1.35, y: [1.45, 3.65], o: SASH(2)},
          {s: 14.20, w: 1.15, y: [1.45, 3.65], o: SASH(2)},
          {s: 16.50, w: 1.15, y: [1.45, 3.65], o: SASH(2)},
          {s: 18.40, w: 1.35, y: [1.45, 3.65], o: SASH(2)},
          {s: 20.45, w: 1.15, y: [1.45, 3.65], o: SASH(2)},
          ...[7.45, 11.40, 14.20, 16.50, 18.40, 20.45].flatMap(s =>
            [[4.45, 6.75], [7.55, 9.75], [10.45, 12.15]].map(y => ({s, w: 1.10, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // Red-brown brick right house (s 23.94..28.68)
      {
        s: [23.94, 29.01],
        bands: [[99, C.red]],
        wins: [
          {s: 26.30, w: 3.10, y: [1.45, 3.75], o: SHOP(3)},
          ...[4.55, 7.65, 10.65].map(y0 => ({s: 26.30, w: 3.10, y: [y0, y0 + 2.20] as [number, number], o: SASH(3)})),
        ],
      },
    ],
    extra: (tools, F) => {
      longBand(tools, F, 0.41, 6.03, 14.55, 15.95, 0.36, C.stone);
    },
  };

  // Roomolenstraat W/SW sides (w08-302, w09-302, w07-212)
  const fRoomolen8: Front = {
    tag: 'w08-302',
    a: [-24.68, -0.85],
    b: [-27.71, 4.03],
    n: norm2(-0.8496, -0.5275),
    ownEdge: true,
    segs: [{
      s: [0, 5.97],
      bands: [[99, C.brick]],
      wins: [
        {s: 2.10, w: 1.75, y: [0.45, 2.85], o: SASH(2)},
        {s: 4.55, w: 1.05, y: [0.35, 2.85], o: DOOR(C.walnut)},
      ],
    }],
  };

  const fRoomolen9: Front = {
    tag: 'w09-302',
    a: [-22.29, 7.42],
    b: [-25.31, 12.17],
    n: norm2(-0.8441, -0.5362),
    ownEdge: true,
    segs: [{
      s: [0, 5.90],
      bands: [[99, C.brick]],
      wins: [
        {s: 2.15, w: 1.15, y: [0.35, 2.85], o: DOOR(C.walnut)},
        {s: 4.35, w: 1.85, y: [0.55, 2.85], o: SASH(2)},
        ...[2.15, 4.35].flatMap(s => [[3.95, 6.55], [7.25, 9.25]].map(y => ({s, w: 1.10, y: y as [number, number], o: SASH(2)}))),
      ],
    }],
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 2.2 || w.yt - w.yb < 3.0 || (w.cx > 5 && w.cx < 15 && w.cz > -10 && w.cz < 2);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.10, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.5) rows.push({y: R2, pitch: 2.8, w: 1.05, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fSingel28, fSingelSouth, fSingelMid, fSingelCorner, fBrouwersN, fRoomolen8, fRoomolen9],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
