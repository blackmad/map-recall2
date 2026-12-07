import type {BuildingTools} from './cultural-builders';
import {poly, slab, type Frame} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './groenburgwal-45-73-footprints.json';

/**
 * Groenburgwal 45-73 / Staalstraat corner block (Zuiderkerkbuurt; 7 contiguous panden anchored at
 * municipal monument Groenburgwal 49, BAG 0363100012169335).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/groenburgwal-45-73-brief.md:
 *  - Canal quay NW 300° (w02-300, w01-300, w05-299 along continuous line [-5..33 m]):
 *     * North brown warehouse (s -5..4.3): warm medium-brown brick, twin carriage/entry openings, 6-pane sashes;
 *     * Groenburgwal 49 (s 6.1..12.0): black-brick clock/neck gable with white sandstone 18e-c volutes & crest,
 *       hoist beam, twin doors over stoep, souterrain entry;
 *     * Groenburgwal 51-53 (s 12.0..24.4): red-brown brick over basement hatch & cream fascia (s 12..15), lower
 *       shop link, then tall #53 brick house on smooth pale stone base with 9-pane sashes & stepped top;
 *     * South canal corner w05-299 (s 27.2..32.9): brown canal house over white classical timber shopfront.
 *  - SW Staalstraat alley corner (w03-210): crisp white fluted shopfront pilasters & entablature fascia under brown brick.
 *  - SE lane (w04-121): slate-grey upper band with ribbon glazing above storefront bays.
 */
const C = {
  brick: 'brick',
  red: 'red',
  charcoal: 'greyBrick',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  crimson: 'bronze',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const R1: [number, number] = [3.65, 6.15];
const R2: [number, number] = [6.80, 8.95];
const R3: [number, number] = [9.75, 11.75];
const RG: [number, number] = [0.65, 2.95];
const DG: [number, number] = [0.10, 2.80];

const SASH = (cols = 2): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [0.95]});
const DOOR = (back: Col = C.crimson, h = 2.70): OpenOpts => ({depth: 0.22, edge: 0.08, bar: 0.06, frame: C.frame, bars: [Math.min(2.1, h * 0.72)], back});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

function addClockVolutes(b: BuildingTools, f: Frame, sCenter: number, yBase: number, halfW: number, height: number) {
  const neckW = halfW * 0.48;
  // Projecting 18e-c sandstone scroll volutes, crest and hoist beam standing proud of the 3DBAG clock gable
  poly(b, f, sCenter, yBase, [[-halfW - 0.08, 0], [-neckW, 0], [-neckW, height * 0.45], [-halfW - 0.08, 0.28]], 0.16, C.stone, 0.03);
  poly(b, f, sCenter, yBase, [[neckW, 0], [halfW + 0.08, 0], [halfW + 0.08, 0.28], [neckW, height * 0.45]], 0.16, C.stone, 0.03);
  poly(b, f, sCenter, yBase + height * 0.78, [[-neckW - 0.08, 0], [neckW + 0.08, 0], [neckW, height * 0.22], [0, height * 0.30], [-neckW, height * 0.22]], 0.16, C.stone, 0.03);
  slab(b, f, sCenter, yBase + height * 0.44, Math.min(1.00, neckW * 1.15), Math.min(1.05, height * 0.36), 0.12, C.frame, 0.04);
  slab(b, f, sCenter, yBase + height * 0.82, 0.16, 0.16, 0.65, C.crimson, 0.04);
}

export function buildGroenburgwal4573(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  // Continuous NW Groenburgwal quay front (w02-300 + w01-300 + w05-299, origin at s=0 [2.47, -14.48])
  const uCanal = norm2(-0.5016, 0.8651);
  const aCanal: P2 = [2.47 - uCanal[0] * 5.2, -14.48 - uCanal[1] * 5.2];
  const bCanal: P2 = [-13.79, 14.13];
  const fCanal: Front = {
    tag: 'w01-300',
    a: aCanal,
    b: bCanal,
    n: norm2(-0.8651, -0.5016),
    ownEdge: true,
    segs: [
      {
        s: [0, 10.5],
        bands: [[99, C.brick]],
        wins: [
          {s: 2.2, w: 1.15, y: DG, o: DOOR(C.dark)},
          {s: 4.5, w: 2.05, y: DG, o: DOOR(C.dark)},
          {s: 7.4, w: 1.55, y: RG, o: SASH(2)},
          ...[2.0, 4.4, 6.8, 8.8].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
      {
        s: [10.5, 17.2],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 12.6, w: 1.20, y: DG, o: DOOR(C.dark)},
          {s: 15.2, w: 1.35, y: RG, o: SASH(2)},
          ...[12.5, 14.3, 15.9].map(s => ({s, w: 1.05, y: R1, o: SASH(3)})),
        ],
      },
      {
        s: [17.2, 20.3],
        bands: [[99, C.red]],
        wins: [
          {s: 18.2, w: 1.05, y: DG, o: DOOR(C.crimson)},
          {s: 19.6, w: 0.95, y: RG, o: SASH(2)},
          ...[18.0, 19.6].flatMap(s => [R1, R2].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      {
        s: [20.3, 25.9],
        bands: [[99, C.brick]],
        wins: [
          {s: 21.8, w: 1.15, y: RG, o: SASH(2)},
          {s: 24.1, w: 1.35, y: RG, o: SASH(2)},
          ...[21.7, 23.6, 25.1].flatMap(s => [R1, R2].map(y => ({s, w: 1.00, y, o: SASH(2)}))),
        ],
      },
      {
        s: [25.9, 29.8],
        bands: [[3.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 27.1, w: 1.25, y: RG, o: SASH(2)},
          {s: 28.8, w: 1.25, y: RG, o: SASH(2)},
          ...[27.0, 28.8].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.12, y, o: SASH(2)}))),
        ],
      },
      {
        s: [29.8, 38.2],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 34.0, w: 1.15, y: DG, o: DOOR(C.dark)},
          {s: 36.4, w: 1.75, y: RG, o: SASH(2)},
          ...[33.8, 35.6, 37.2].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.02, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      slab(tools, F.f, 18.75, 9.55, 2.95, 0.42, 0.16, C.stone, 0.03);
      longBand(tools, F, 29.8, 38.2, 3.35, 3.60, 0.16, C.stone);
      addClockVolutes(tools, F.f, 14.3, 9.20, 2.35, 3.60);
    },
  };

  // SW Staalstraat corner & alley fronts (w03-210)
  const fSWa: Front = {
    tag: 'w03-210-a',
    a: [-13.79, 14.13],
    b: [-5.83, 17.66],
    n: norm2(-0.405, 0.914),
    ownEdge: true,
    segs: [{
      s: [0, 8.71],
      bands: [[3.55, C.stone], [99, C.brick]],
      wins: [
        {s: 1.9, w: 2.10, y: RG, o: {depth: 0.22, edge: 0.08, frame: C.frame, cols: 2}},
        {s: 5.5, w: 1.15, y: DG, o: DOOR(C.dark)},
        {s: 7.4, w: 1.65, y: RG, o: {depth: 0.20, edge: 0.08, frame: C.frame, cols: 2}},
        ...[1.8, 4.3, 6.9].flatMap(s => [R1, R2].map(y => ({s, w: 1.12, y, o: SASH(2)}))),
      ],
    }],
    extra: (tools, F) => longBand(tools, F, 0, 8.71, 3.45, 3.72, 0.16, C.stone),
  };

  const fSWb: Front = {
    tag: 'w03-210-b',
    a: [-10.33, 9.65],
    b: [-3.73, 13.95],
    n: norm2(-0.545, 0.838),
    ownEdge: true,
    segs: [{
      s: [0, 7.88],
      bands: [[3.55, C.stone], [99, C.brick]],
      wins: [
        {s: 2.2, w: 2.40, y: RG, o: {depth: 0.22, edge: 0.08, frame: C.frame, cols: 2}},
        {s: 5.6, w: 2.40, y: RG, o: {depth: 0.22, edge: 0.08, frame: C.frame, cols: 2}},
        ...[2.0, 4.2, 6.2].flatMap(s => [R1, R2].map(y => ({s, w: 1.10, y, o: SASH(2)}))),
      ],
    }],
    extra: (tools, F) => longBand(tools, F, 0, 7.88, 3.45, 3.72, 0.16, C.stone),
  };

  // NE brick return w06-31 & SE slate shopfront wing w04-121
  const fNE: Front = {
    tag: 'w06-31',
    a: [-0.72, 7.73],
    b: [-7.82, 3.50],
    n: norm2(0.513, -0.858),
    ownEdge: true,
    segs: [{
      s: [0, 8.26],
      bands: [[99, C.brick]],
      wins: [2.0, 4.3, 6.5].flatMap(s => [RG, R1, R2].map(y => ({s, w: 1.08, y, o: SASH(2)}))),
    }],
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 3.6 || w.yt - w.yb < 3.4 || (w.cx > -2 && w.cx < 14 && w.cz > -12 && w.cz < 5);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const isDarkSide = w.n[0] > 0.65 && w.yt < 13.0;
    const rows = [R1, ...(w.yt > 9.6 ? [R2] : []), ...(w.yt > 12.6 ? [R3] : [])];
    return {
      bands: isDarkSide ? [[3.4, C.stone], [99, C.flatRoof]] : [[99, C.brick]],
      rows: rows.map(y => ({y, pitch: 2.7, w: 1.05, o: {...SASH(2), depth: 0.10}})),
    };
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal, fSWa, fSWb, fNE],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: s => {
      const mY = Math.max(...s.rings[0].map(p => p[1]));
      return roofSlope(s) > 12 ? (mY < 19.0 ? C.tile : C.flatRoof) : C.flatRoof;
    },
    shellWallFor: s => {
      const xs = s.rings[0].map(p => p[0]), zs = s.rings[0].map(p => p[2]);
      const cx = xs.reduce((a, v) => a + v, 0) / xs.length, cz = zs.reduce((a, v) => a + v, 0) / zs.length;
      return cx < -0.2 && cz > -10 && cz < -3.5 ? C.charcoal : C.brick;
    },
    zoned: zoneForWall,
    plain: isPlain,
  });
}
