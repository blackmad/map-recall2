import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './amstel-127-135-footprints.json';

/**
 * Amstel 127-135 riverfront ensemble next to Royal Theatre Carre (6 contiguous panden, 4
 * Rijksmonumenten anchored at BAG 0363100012182166).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/amstel-127-135-brief.md:
 *  - Amstel WSW riverfront (w01-253, 53.6 m):
 *     * North charcoal brick canal houses (s 0..19.7) with crisp curved white doorway pediments,
 *       window sills, deep white cornices and loft hoist beams;
 *     * Intercodam showroom (s 19.7..34.3): black brick with white string course, horizontal white
 *       corbel-tooth frieze, keystone entrance and right gabled attic loggia turret;
 *     * Modernist white stucco apartment wing (s 34.3..53.6) with glazed showroom plinth and 3
 *       stacked tiers of crisp white cantilevered concrete balconies.
 *  - East coach-house rear lane w02-74: charcoal brick with wide arched carriage openings;
 *  - North alley side w10-71: charcoal brick with three bold red service doors.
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

const R1: [number, number] = [4.05, 6.75];
const R2: [number, number] = [7.45, 9.75];
const R3: [number, number] = [10.45, 12.15];
const RG: [number, number] = [0.75, 3.15];
const DG: [number, number] = [0.35, 3.25];

const SASH = (cols = 2): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.05]});
const DOOR = (back: Col = C.walnut): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.15], back});
const SHOP = (cols = 3): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: [2.15]});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildAmstel127135(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  const fAmstel: Front = {
    tag: 'w01-253',
    a: [-17.01, -12.25],
    b: [-1.52, 39.04],
    n: norm2(-0.96, 0.29),
    ownEdge: true,
    segs: [
      // North low twin charcoal canal houses (s 0.04..10.19, stepTop 8.7..9.0)
      {
        s: [0, 10.2],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: [
          ...[1.3, 3.1, 5.2, 7.1, 9.0].map(s => ({s, w: 0.95, y: [1.20, 3.35] as [number, number], o: SASH(2)})),
          ...[1.3, 3.1, 5.2, 7.1, 9.0].map(s => ({s, w: 0.92, y: R1, o: SASH(2)})),
        ],
      },
      // High 4-storey charcoal twin townhouses (s 10.19..19.69, splits 12.53, 13.97, 16.14, 17.67)
      {
        s: [10.2, 19.7],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 11.35, w: 1.05, y: [1.15, 3.55], o: DOOR(C.dark)},
          {s: 13.25, w: 0.85, y: [1.15, 3.45], o: SASH(2)},
          {s: 15.05, w: 1.05, y: [1.15, 3.45], o: SASH(2)},
          {s: 16.90, w: 0.85, y: [1.15, 3.45], o: SASH(2)},
          {s: 18.68, w: 1.05, y: [1.15, 3.55], o: DOOR(C.dark)},
          ...[11.35, 13.25, 15.05, 16.90, 18.68].flatMap(s => [R1, R2].map(y => ({s, w: 0.88, y, o: SASH(2)}))),
          ...[11.35, 15.05].map(s => ({s, w: 0.88, y: [10.05, 11.30] as [number, number], o: SASH(2)})),
        ],
      },
      // Intercodam flagship black-brick showroom + right turret bay (s 19.69..34.26, splits 27.06, 30.94)
      {
        s: [19.7, 34.3],
        bands: [[99, C.charcoal]],
        wins: [
          ...[21.3, 23.4, 25.5].map(s => ({s, w: 1.45, y: [0.55, 3.25] as [number, number], o: SASH(2)})),
          {s: 29.0, w: 1.25, y: DG, o: DOOR(C.dark)},
          {s: 32.6, w: 1.45, y: [0.55, 3.25], o: SASH(2)},
          ...[21.0, 22.9, 24.8, 26.5, 29.0, 32.6].flatMap(s =>
            [[4.15, 6.75], [7.55, 10.15]].map(y => ({s, w: 1.15, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // White modernist cantilevered-balcony apartment wing (s 34.26..53.59, single wall)
      {
        s: [34.3, 53.6],
        bands: [[99, C.stone]],
        wins: [
          ...[36.5, 41.5, 46.5, 51.0].map(s => ({s, w: 3.10, y: [0.40, 3.15] as [number, number], o: SHOP(3)})),
          ...[36.5, 41.5, 46.5, 51.0].flatMap(s =>
            [R1, R2, R3, [12.75, 14.45] as [number, number]].map(y => ({s, w: 2.65, y, o: SASH(3)})),
          ),
        ],
      },
    ],
    extra: (tools, F) => {
      // North cornice bands + curved doorway pediments + hoist beams (anchored 30cm into masonry)
      slab(tools, F.f, 5.15, 8.15, 10.0, 0.75, 0.56, C.stone, -0.30);
      for (const sPed of [11.35, 18.68]) {
        slab(tools, F.f, sPed, 3.55, 1.50, 0.45, 0.54, C.stone, -0.30);
        slab(tools, F.f, sPed, 0, 1.65, 1.10, 1.25, C.plinth, -0.30);
      }
      slab(tools, F.f, 14.95, 11.45, 9.40, 0.65, 0.54, C.stone, -0.30);
      slab(tools, F.f, 13.0, 14.40, 0.16, 0.16, 1.15, C.walnut, -0.30);
      slab(tools, F.f, 17.5, 14.40, 0.16, 0.16, 1.15, C.walnut, -0.30);
      // Intercodam horizontal string course + corbel-tooth top frieze + keystone frame + loggia turret balustrade
      slab(tools, F.f, 27.0, 7.00, 14.5, 0.35, 0.48, C.stone, -0.30);
      slab(tools, F.f, 25.3, 11.20, 11.1, 0.85, 0.58, C.stone, -0.30);
      slab(tools, F.f, 29.0, 3.25, 1.75, 0.45, 0.52, C.stone, -0.30);
      slab(tools, F.f, 32.6, 11.40, 2.40, 0.95, 0.75, C.stone, -0.30);
      // 3 stacked rows of crisp cantilevered concrete balcony trays on white modernist wing
      for (const sBal of [38.2, 43.8, 49.4]) {
        for (const yBal of [3.55, 6.85, 10.15]) {
          slab(tools, F.f, sBal, yBal, 3.80, 0.95, 1.75, C.stone, -0.30);
        }
      }
    },
  };

  // East rear coach-house lane w02-74 (s 0..39.8 along REAR_74, f=24.1)
  const fRear: Front = {
    tag: 'w02-74',
    a: [33.70, 28.60],
    b: [22.60, -9.60],
    n: norm2(0.96, -0.29),
    ownEdge: true,
    segs: [{
      s: [0, 39.8],
      bands: [[99, C.charcoal]],
      wins: [
        ...[14.5, 20.0, 25.5, 31.0].map(s => ({s, w: 2.35, y: [0.40, 3.25] as [number, number], o: SHOP(3)})),
        ...[4.0, 9.5, 14.5, 20.0, 25.5, 31.0, 36.2].flatMap(s =>
          [[4.25, 6.35], [7.55, 10.35]].map(y => ({s, w: 1.50, y: y as [number, number], o: SASH(2)})),
        ),
      ],
    }],
    extra: (tools, F) => {
      slab(tools, F.f, 23.2, 3.55, 22.0, 0.30, 0.48, C.stone, -0.32);
      slab(tools, F.f, 23.2, 11.20, 22.0, 0.75, 0.56, C.stone, -0.32);
    },
  };

  // South modern curved cross-street wing w03-163
  const fSideS: Front = {
    tag: 'w03-163',
    a: [7.80, 36.60],
    b: [28.40, 30.40],
    n: norm2(0.29, 0.96),
    ownEdge: true,
    segs: [{
      s: [0, 21.47],
      bands: [[99, C.stone]],
      wins: [
        ...[3.5, 9.5, 15.5].map(s => ({s, w: 4.10, y: [0.40, 3.15] as [number, number], o: SHOP(4)})),
        ...[3.5, 9.5, 15.5].flatMap(s => [R1, R2, R3].map(y => ({s, w: 3.10, y, o: SASH(3)}))),
      ],
    }],
  };

  // North alley side wall w10-71 with 3 bold red service doors
  const fSideN: Front = {
    tag: 'w10-71',
    a: [-4.50, -7.50],
    b: [-14.60, -4.30],
    n: norm2(-0.29, -0.96),
    ownEdge: true,
    segs: [{
      s: [0, 10.60],
      bands: [[99, C.charcoal]],
      wins: [
        ...[2.0, 5.2, 8.4].map(s => ({s, w: 1.35, y: DG, o: DOOR(C.red)})),
        ...[2.0, 5.2, 8.4].flatMap(s => [R1, R2].map(y => ({s, w: 1.25, y, o: SASH(2)}))),
      ],
    }],
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 3.4 || w.yt - w.yb < 3.4 || (w.cx > -14 && w.cx < 30 && w.cz > -10 && w.cz < 32);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.20, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.8, w: 1.12, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.charcoal]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fAmstel, fRear, fSideS, fSideN],
    wall: C.charcoal,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.charcoal,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
