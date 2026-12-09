import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './keizersgracht-557-565-footprints.json';

/**
 * Keizersgracht 557-565 canal row (4 contiguous Rijksmonumenten: RM 2381, 2382, 2383, 2384, 2385
 * anchored at BAG 0363100012176757).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/keizersgracht-557-565-brief.md:
 *  - Keizersgracht S canal front (w01-193 extended across all 4 panden, 33.5 m):
 *     * #557 (s 0..3.75): 3-bay brown-brick house with white doorway surround and crowning cornice;
 *     * #559 (s 3.75..8.41): 3-bay brown-brick house with left half of shared double stoop & sandstone
 *       halsgevel;
 *     * #561 (s 8.41..13.58): 3-bay brick house with right half of shared double stoop & bell gable;
 *     * #563 (s 13.58..18.67): 3-bay brick house with crisp white console-bracketed puibalk frieze
 *       over ground floor and sandstone-scrolled bell gable;
 *     * #565-567 (s 18.67..33.53, RM 2385): narrow 1-bay overbuilt carriage passage (wide dark carriage
 *       doors in white surround + 3 tiers of slate-blue shutters) beside grand 4-bay patrician house
 *       with balustered stone stoop, diamond transom and deep white cornice.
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

const R1: [number, number] = [4.35, 6.75];
const R2: [number, number] = [7.45, 9.55];
const R3: [number, number] = [10.25, 11.85];
const RG: [number, number] = [1.30, 3.85];

const SASH = (cols = 2): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.05]});
const DOOR = (back: Col = C.walnut): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.15], back});
const SHOP = (cols = 3): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: [2.15]});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildKeizersgracht557565(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  const fCanal: Front = {
    tag: 'w01-193',
    a: [-27.50, 1.93],
    b: [8.80, 10.20],
    n: norm2(-0.2232, 0.9748),
    ownEdge: true,
    segs: [
      // #557 (pand 3, s 0..3.75)
      {
        s: [0, 3.75],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 0.65, w: 0.80, y: RG, o: SASH(2)},
          {s: 1.85, w: 0.80, y: RG, o: SASH(2)},
          {s: 3.05, w: 0.85, y: [1.15, 3.85], o: DOOR(C.dark)},
          ...[0.65, 1.85, 3.05].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.80, y, o: SASH(2)}))),
        ],
      },
      // #559 (pand 2, s 3.75..8.41; splits at 5.22 and 6.17)
      {
        s: [3.75, 8.41],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 4.50, w: 0.92, y: RG, o: SASH(2)},
          {s: 5.70, w: 0.78, y: RG, o: SASH(2)},
          {s: 7.30, w: 1.05, y: [1.20, 3.90], o: DOOR(C.dark)},
          {s: 7.30, w: 0.95, y: [0.15, 0.95], o: SASH(2)},
          ...[4.50, 7.30].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
          ...[R1, R2, R3].map(y => ({s: 5.70, w: 0.78, y, o: SASH(2)})),
        ],
      },
      // #561 & #563 (pand 1, s 8.41..18.67; walls at 8.41..10.02, 12.61..13.58, 16.15..18.67)
      {
        s: [8.41, 18.67],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 9.20, w: 1.05, y: [1.20, 3.90], o: DOOR(C.dark)},
          {s: 9.20, w: 0.95, y: [0.15, 0.95], o: SASH(2)},
          {s: 13.10, w: 0.78, y: RG, o: SASH(2)},
          {s: 16.85, w: 0.95, y: RG, o: SASH(2)},
          {s: 18.00, w: 0.95, y: RG, o: SASH(2)},
          ...[9.20, 16.85, 18.00].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
          ...[R1, R2, R3].map(y => ({s: 13.10, w: 0.78, y, o: SASH(2)})),
        ],
      },
      // #565-567 coachway (pand 0 left, s 18.92..22.50)
      {
        s: [18.67, 22.50],
        bands: [[1.05, C.plinth], [99, C.brick]],
        wins: [
          {s: 20.71, w: 2.25, y: [0.20, 3.10], o: DOOR(C.dark)},
          ...[R1, R2, R3].map(y => ({s: 20.71, w: 1.35, y, o: SASH(2)})),
        ],
      },
      // #565-567 4-bay patrician house (pand 0 right, s 22.50..33.53)
      {
        s: [22.50, 33.53],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 24.10, w: 1.35, y: [1.45, 4.15], o: DOOR(C.dark)},
          {s: 24.10, w: 1.30, y: [0.18, 1.05], o: SASH(2)},
          ...[26.70, 29.40, 32.00].map(s => ({s, w: 1.35, y: [1.50, 4.10] as [number, number], o: SASH(2)})),
          ...[26.70, 29.40, 32.00].map(s => ({s, w: 1.25, y: [0.20, 1.05] as [number, number], o: SASH(2)})),
          ...[24.10, 26.70, 29.40, 32.00].flatMap(s =>
            [[4.85, 7.35], [8.15, 10.35], [10.95, 12.25]].map(y => ({s, w: 1.30, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
    ],
    extra: (tools, F) => {
      // #557 white doorway surround & crowning cornice
      slab(tools, F.f, 3.05, 3.85, 1.35, 0.35, 0.36, C.stone, -0.22);
      longBand(tools, F, 0.0, 3.75, 13.60, 14.35, 0.28, C.stone);
      // Shared symmetrical double stone stoop at #559-#561 (s 6.8..10.1)
      slab(tools, F.f, 8.40, 0, 3.40, 1.25, 1.35, C.plinth, -0.24);
      slab(tools, F.f, 8.40, 1.25, 3.45, 0.14, 1.40, C.stone, -0.24);
      // #563 white console-bracketed puibalk frieze (s 13.5..18.67, y 3.7..4.3)
      longBand(tools, F, 13.58, 18.67, 3.75, 4.30, 0.28, C.stone);
      for (const sc of [14.1, 15.6, 17.1, 18.3]) slab(tools, F.f, sc, 3.45, 0.24, 0.45, 0.34, C.stone, -0.22);
      // Halsgevel / klokgevel sandstone volute scrolls & pediments (#559, #561, #563)
      for (const [sg, yb, wg, yp] of [[5.70, 13.00, 2.35, 14.70], [11.40, 13.00, 2.50, 18.20], [17.40, 13.55, 2.50, 18.40]] as const) {
        slab(tools, F.f, sg - wg * 0.45, yb, 0.50, (yp - yb) * 0.55, 0.24, C.stone, -0.18);
        slab(tools, F.f, sg + wg * 0.45, yb, 0.50, (yp - yb) * 0.55, 0.24, C.stone, -0.18);
        slab(tools, F.f, sg, yp - 0.50, 1.65, 0.55, 0.24, C.stone, -0.18);
        slab(tools, F.f, sg, yb + 0.65, 0.90, 1.35, 0.12, C.charcoal, -0.02);
        slab(tools, F.f, sg, yp + 0.12, 0.16, 0.16, 0.95, C.walnut, -0.18);
      }
      // #565 coachway: white stone surround + 3 tiers of bold slate-blue shutters + cornice
      slab(tools, F.f, 20.71, 3.15, 2.75, 0.35, 0.32, C.stone, -0.22);
      for (const ySh of [4.45, 7.50, 10.25]) {
        slab(tools, F.f, 19.65, ySh, 0.62, 1.95, 0.24, C.charcoal, -0.18);
        slab(tools, F.f, 21.77, ySh, 0.62, 1.95, 0.24, C.charcoal, -0.18);
      }
      longBand(tools, F, 18.92, 22.50, 13.10, 13.75, 0.28, C.stone);
      // #565-567 patrician house: grand balustered stone stoop (s 24.1) + deep white crowning cornice
      slab(tools, F.f, 24.60, 0, 3.20, 1.45, 1.55, C.plinth, -0.26);
      slab(tools, F.f, 24.60, 1.45, 3.25, 0.16, 1.60, C.stone, -0.26);
      for (const sb of [23.2, 23.8, 24.4, 25.0, 25.6, 26.0]) {
        slab(tools, F.f, sb, 1.61, 0.14, 0.85, 0.14, C.walnut, 1.25);
      }
      slab(tools, F.f, 24.60, 2.42, 3.10, 0.10, 0.16, C.walnut, 1.25);
      longBand(tools, F, 22.50, 33.53, 12.70, 13.65, 0.36, C.stone);
    },
  };

  // East courtyard return of #565 (len 13.06 m)
  const fEast: Front = {
    tag: 'w05-279',
    a: [5.31, 8.88],
    b: [8.12, -3.87],
    n: norm2(0.976, 0.216),
    ownEdge: true,
    segs: [{
      s: [0, 13.06],
      bands: [[1.15, C.plinth], [99, C.brick]],
      wins: [
        ...[2.2, 5.2, 8.4, 11.2].map(s => ({s, w: 1.20, y: [1.35, 3.85] as [number, number], o: SASH(2)})),
        ...[2.2, 5.2, 8.4, 11.2].flatMap(s => [R1, R2].map(y => ({s, w: 1.15, y, o: SASH(2)}))),
      ],
    }],
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 2.2 || w.yt - w.yb < 3.0 || Math.abs(w.cx + 23.66) < 1.5;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.15, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.8, w: 1.10, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal, fEast],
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
