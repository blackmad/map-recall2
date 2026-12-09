import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './keizersgracht-208-216-footprints.json';

/**
 * Keizersgracht 208-216 canal row (5 contiguous panden, 4 Rijksmonumenten RM 2530, 2531, 2532, 2534
 * anchored at BAG 0363100012172355).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/keizersgracht-208-216-brief.md:
 *  - Keizersgracht E canal front (w05-94 + w04-94 extended across all 5 panden, 33.5 m, left=S, right=N):
 *     * #216 (s 0.1..11.2, RM 2534): 5-bay cream sandstone double house with central fluted-pilaster
 *       doorway, grand stone stoop with circular-ring iron balustrade, and deep console cornice;
 *     * #214 (s 11.2..17.0): warm red-brown brick 3-bay house with stone ground floor, double stoop,
 *       horizontal sculpted festoon frieze, brick pilasters and scrolled sandstone halsgevel;
 *     * #212 (s 17.0..22.3, RM 2532): tall charcoal-brick 3-bay house with double stone stoop, dark
 *       iron railing and elevated curved white cornice (1709);
 *     * #210 (s 22.3..28.4, RM 2531): warm brown brick 3-bay house with carved white sandstone doorway
 *       surround, stone stoop and scrolled sandstone halsgevel;
 *     * #208 (s 28.4..33.5, RM 2530): dark charcoal-brick 3-bay 1652 house with giant brick pilasters,
 *       white sandstone arch blocks and scrolled bell gable.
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

const R1: [number, number] = [5.15, 7.85];
const R2: [number, number] = [8.65, 10.75];
const R3: [number, number] = [11.45, 13.05];

const SASH = (cols = 2): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.05]});
const DOOR = (back: Col = C.walnut): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.15], back});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildKeizersgracht208216(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  // Keizersgracht E canal front (left=S #216 .. right=N #208, len 33.55 m)
  const fCanal: Front = {
    tag: 'w05-94',
    a: [8.40, 30.78],
    b: [10.60, -2.70],
    n: norm2(0.9977, 0.067),
    ownEdge: true,
    segs: [
      // #216 double sandstone house (pand 4, s 0.09..11.15; splits at 4.25 and 6.73)
      {
        s: [0, 11.15],
        bands: [[1.45, C.plinth], [99, C.stone]],
        wins: [
          ...[1.25, 3.20, 7.80, 9.90].map(s => ({s, w: 1.30, y: [1.75, 4.55] as [number, number], o: SASH(2)})),
          {s: 5.50, w: 1.45, y: [1.75, 4.65], o: DOOR(C.dark)},
          ...[1.25, 3.20, 7.80, 9.90].map(s => ({s, w: 1.15, y: [0.25, 1.15] as [number, number], o: SASH(2)})),
          ...[1.25, 3.20, 5.50, 7.80, 9.90].flatMap(s =>
            [[5.45, 7.85], [8.55, 10.65], [11.35, 12.85], [13.55, 14.85]].map(y => ({s, w: 1.25, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // #214 red-brick festoon halsgevel (pand 3, s 11.15..16.97; splits at 13.38, 15.16)
      {
        s: [11.15, 16.97],
        bands: [[4.30, C.stone], [99, C.red]],
        wins: [
          {s: 12.25, w: 1.20, y: [1.55, 4.05], o: SASH(2)},
          {s: 14.27, w: 1.15, y: [1.55, 4.05], o: SASH(2)},
          {s: 12.25, w: 1.10, y: [4.75, 7.45], o: SASH(2)},
          {s: 14.27, w: 1.10, y: [4.75, 7.45], o: SASH(2)},
          {s: 12.25, w: 1.10, y: [8.35, 10.35], o: SASH(2)},
          {s: 14.27, w: 1.10, y: [8.35, 10.35], o: SASH(2)},
          {s: 14.27, w: 1.05, y: [11.20, 12.90], o: SASH(2)},
        ],
      },
      // #212 charcoal brick house (pand 2, s 16.96..22.26; splits at 18.57, 19.61, 20.60)
      {
        s: [16.96, 22.26],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 17.75, w: 1.15, y: [1.60, 4.30], o: DOOR(C.dark)},
          {s: 19.10, w: 0.78, y: [1.60, 4.30], o: SASH(2)},
          {s: 21.42, w: 1.15, y: [1.60, 4.30], o: SASH(2)},
          ...[17.75, 21.42].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.10, y, o: SASH(2)}))),
          ...[R1, R2, R3].map(y => ({s: 19.10, w: 0.78, y, o: SASH(2)})),
        ],
      },
      // #210 brown brick halsgevel (pand 1, s 22.25..28.37; splits at 24.93, 25.23)
      {
        s: [22.25, 28.37],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 23.25, w: 1.15, y: [1.55, 4.25], o: DOOR(C.dark)},
          {s: 24.40, w: 0.85, y: [1.55, 4.25], o: SASH(2)},
          {s: 26.80, w: 1.25, y: [1.55, 4.25], o: SASH(2)},
          ...[23.25, 26.80].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.15, y, o: SASH(2)}))),
          ...[R1, R2, R3].map(y => ({s: 24.40, w: 0.82, y, o: SASH(2)})),
        ],
      },
      // #208 1652 pilaster-arcade house (pand 0, s 28.37..33.51)
      {
        s: [28.37, 33.51],
        bands: [[3.65, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 29.35, w: 1.05, y: [0.85, 3.35], o: SASH(2)},
          {s: 30.94, w: 1.05, y: [0.85, 3.35], o: SASH(2)},
          {s: 32.53, w: 1.05, y: [0.85, 3.35], o: DOOR(C.dark)},
          ...[29.35, 30.94, 32.53].flatMap(s =>
            [[4.30, 6.75], [7.55, 9.75], [10.35, 11.75]].map(y => ({s, w: 1.00, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
    ],
    extra: (tools, F) => {
      // #216 double sandstone house: grand stoop + ornate circular-ring railing + central doorway pediment + console cornice
      slab(tools, F.f, 4.20, 0, 4.20, 1.55, 1.65, C.plinth, -0.24);
      slab(tools, F.f, 4.20, 1.55, 4.25, 0.16, 1.70, C.stone, -0.24);
      for (const sb of [2.3, 3.0, 3.8, 4.6, 5.4, 6.1]) slab(tools, F.f, sb, 1.71, 0.12, 0.85, 0.12, C.walnut, 1.32);
      slab(tools, F.f, 4.20, 2.52, 4.10, 0.10, 0.16, C.walnut, 1.32);
      slab(tools, F.f, 5.50, 4.65, 2.15, 0.55, 0.42, C.stone, -0.22);
      longBand(tools, F, 0.10, 11.15, 15.60, 16.75, 0.36, C.stone);
      // #214 double stone stoop + horizontal festoon frieze + sandstone halsgevel scrolls
      slab(tools, F.f, 15.80, 0, 2.80, 1.35, 1.45, C.plinth, -0.24);
      slab(tools, F.f, 15.80, 1.35, 2.85, 0.14, 1.50, C.stone, -0.24);
      longBand(tools, F, 11.15, 16.95, 4.05, 4.45, 0.24, C.stone);
      for (const sf of [12.25, 14.27, 16.0]) slab(tools, F.f, sf, 7.65, 1.15, 0.42, 0.22, C.stone, -0.18);
      slab(tools, F.f, 12.60, 13.60, 0.60, 2.80, 0.24, C.stone, -0.18);
      slab(tools, F.f, 15.55, 13.60, 0.60, 2.80, 0.24, C.stone, -0.18);
      slab(tools, F.f, 14.08, 17.50, 2.10, 0.60, 0.26, C.stone, -0.18);
      // #212 double stone stoop + elevated curved white cornice
      slab(tools, F.f, 18.60, 0, 2.60, 1.35, 1.45, C.plinth, -0.24);
      slab(tools, F.f, 18.60, 1.35, 2.65, 0.14, 1.50, C.stone, -0.24);
      longBand(tools, F, 16.96, 22.26, 13.40, 14.25, 0.30, C.stone);
      slab(tools, F.f, 19.61, 14.25, 2.30, 0.75, 0.30, C.stone, -0.18);
      // #210 carved white doorway surround + stone stoop + scrolled sandstone halsgevel
      slab(tools, F.f, 23.25, 0, 2.20, 1.25, 1.35, C.plinth, -0.24);
      slab(tools, F.f, 23.25, 4.25, 1.65, 0.45, 0.36, C.stone, -0.22);
      slab(tools, F.f, 23.60, 12.60, 0.55, 2.20, 0.24, C.stone, -0.18);
      slab(tools, F.f, 27.00, 12.60, 0.55, 2.20, 0.24, C.stone, -0.18);
      slab(tools, F.f, 25.30, 15.80, 1.90, 0.55, 0.26, C.stone, -0.18);
      // #208 giant pilasters with white sandstone blocks & kloktop scrolls
      for (const sp of [28.60, 30.15, 31.73, 33.28]) {
        slab(tools, F.f, sp, 3.65, 0.32, 8.20, 0.18, C.charcoal, -0.12);
        for (const yb of [4.2, 7.2, 10.2, 11.7]) slab(tools, F.f, sp, yb, 0.36, 0.30, 0.22, C.stone, -0.12);
      }
      slab(tools, F.f, 29.70, 12.50, 0.55, 2.20, 0.24, C.stone, -0.18);
      slab(tools, F.f, 32.15, 12.50, 0.55, 2.20, 0.24, C.stone, -0.18);
    },
  };

  // North alley wall of #208 (w02-3, len 14.15 + 4.26 + 5.36)
  const fNorth: Front = {
    tag: 'w02-3',
    a: [10.28, -2.68],
    b: [-14.49, -4.17],
    n: norm2(0.0572, -0.9984),
    ownEdge: true,
    segs: [{
      s: [0, 24.80],
      bands: [[1.35, C.plinth], [99, C.brick]],
      wins: [
        ...[2.2, 5.2, 8.2, 11.4, 15.8, 21.0].map(s => ({s, w: 1.10, y: [1.55, 4.15] as [number, number], o: SASH(2)})),
        ...[2.2, 5.2, 8.2, 11.4, 15.8, 21.0].flatMap(s => [R1, R2].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
      ],
    }],
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 2.2 || w.yt - w.yb < 3.0 || (w.cz > 27 && w.cx < -10);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.10, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.5) rows.push({y: R2, pitch: 2.8, w: 1.05, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal, fNorth],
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
