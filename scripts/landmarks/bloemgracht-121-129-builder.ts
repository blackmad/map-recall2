import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {flushFaces, resetFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './bloemgracht-121-129-footprints.json';

/**
 * Bloemgracht 121-129 / Tweede Leliedwarsstraat / Bloemstraat 146-150 corner ensemble (Centrum / Jordaan; 5 contiguous
 * BAG panden anchored at Rijksmonument 541 / BAG 0363100012167950).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/bloemgracht-121-129-brief.md:
 *  - Bloemgracht 127 & 121 corner (pand 0, w05-340, w03-69, w08-249): deep charcoal-black painted brick (#323538), steep
 *    pointed brick gable (punttop to 21.8 m) with cream raking bargeboards and lofty attic windows; signature left-hand
 *    cream rusticated stone arched entrance bay (no. 127) with V-joint rustication, wedge keystone, dark sculpted corbels
 *    and continuous cream belt cornice at 3.8 m; tall 6-pane cream-boxed sash windows with slender dark glazing bars;
 *  - Bloemstraat 146-150 south curve (pand 1, w02-160, w09-159, w10-249): smooth warm slate-grey / pale-blue stucco ground
 *    shopfront base (#868b90 / #b9c6d0) with crisp white timber pilasters, cornice fascia, mahogany paneled doors and wide
 *    shop glazing, under warm purple-brown brick upper storeys (#7a5a4e) with 6-pane white-framed sashes and boxed eaves;
 *  - East Tweede Leliedwarsstraat wings (pands 2, 3, 4; w01-69, w04-249, w06-70, w12-159): warm terracotta-red (#945d4a)
 *    and brown (#7a5a4e) brick above cream timber shopfront cornices and moss-green carriage doors (#4b543b).
 */
const C = {
  brick: 'brick',
  redBrick: 'red',
  blackBrick: 'greyBrick',
  cream: 'stone',
  greyStucco: 'sandstone',
  blueStucco: 'concrete',
  frame: 'frame',
  greenDoor: 'green',
  woodDoor: 'bronze',
  tile: 'ochre',
  flat: 'slate',
  glass: 'glass',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const R_G: [number, number] = [0.65, 3.15];
const R_1: [number, number] = [4.15, 6.35];
const R_2: [number, number] = [7.15, 9.15];
const R_3: [number, number] = [10.05, 11.75];
const DOOR_G: [number, number] = [0.05, 3.05];

const SASH6 = (h: number): OpenOpts => ({
  depth: 0.18,
  edge: 0.08,
  bar: 0.05,
  frame: C.frame,
  cols: 2,
  bars: [h * 0.34, h * 0.68],
});

const SHOP_WIN = (): OpenOpts => ({
  depth: 0.20,
  edge: 0.09,
  bar: 0.06,
  frame: C.frame,
  cols: 2,
  bars: [1.95],
});

const DOOR = (back: Col = C.woodDoor): OpenOpts => ({
  depth: 0.24,
  edge: 0.08,
  bar: 0.06,
  frame: C.frame,
  bars: [2.25],
  back,
});

const norm2 = (x: number, z: number): P2 => {
  const L = Math.hypot(x, z) || 1;
  return [x / L, z / L];
};

function makeWindows(xs: number[], rows: [number, number][]): Win[] {
  const wins: Win[] = [];
  for (const s of xs) for (const y of rows) {
    wins.push({s, w: 1.24, y, o: SASH6(y[1] - y[0])});
  }
  return wins;
}

export function buildBloemgracht121129(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  // w05-340: Bloemgracht 125-127 canal front (len 10.41 m, n=[-0.3469, -0.9379])
  // Note: left-to-right from camera is a -> b: left bay (s ~ 1.8) is the cream stone archway 127 + rusticated upper bay;
  // right bays (s = 4.55, 6.85, 9.05) are charcoal-black brick with 6-pane cream-boxed windows + pointed gable!
  const w05Wins: Win[] = [
    // Archway opening + tall upper rusticated-bay windows (s ~ 1.85)
    {s: 1.85, w: 1.85, y: [0.05, 3.10], o: {depth: 0.45, edge: 0.14, frame: C.cream, back: C.greenDoor}},
    ...makeWindows([1.85], [R_1, R_2, R_3]),
    // Charcoal-black brick upper & ground windows (s = 4.55, 6.85, 9.05)
    ...makeWindows([4.55, 6.85, 9.05], [R_G, R_1, R_2, R_3]),
  ];
  const frontW05: Front = {
    tag: 'w05-340',
    a: [3.61, -11.32],
    b: [-6.15, -7.71],
    n: norm2(-0.3469, -0.9379),
    ownEdge: true,
    segs: [
      {s: [0, 3.45], bands: [[99, C.cream]], wins: w05Wins.filter(w => w.s < 3.45)},
      {s: [3.45, 10.41], bands: [[99, C.blackBrick]], wins: w05Wins.filter(w => w.s >= 3.45)},
    ],
    extra: (tools, F) => {
      const f = F.f;
      // Continuous cream belt cornice at y = 3.70..3.94
      longBand(tools, F, 0, 10.41, 3.70, 3.94, 0.14, C.cream);
      // Cream rustication V-joint score bands & archway keystone around s = 1.85
      for (const yJ of [1.2, 2.3, 4.9, 5.9]) slab(tools, f, 1.72, yJ, 3.35, 0.04, 0.04, C.greyStucco, 0.03);
      // Trapezoid cream keystone + hood crown above arch (s = 1.85, y = 3.10..3.72)
      slab(tools, f, 1.85, 3.10, 0.56, 0.62, 0.18, C.cream, 0.06);
      // Carved dark foliate corbels under cornice at brickwork bays (w05-340.jpg)
      for (const s of [3.75, 5.70, 8.00]) slab(tools, f, s, 3.32, 0.22, 0.36, 0.10, C.blackBrick, 0.04);
      // Cream sills beneath main windows
      for (const s of [4.55, 6.85, 9.05]) for (const y of [R_G[0] - 0.08, R_1[0] - 0.08, R_2[0] - 0.08]) {
        slab(tools, f, s, y, 1.38, 0.09, 0.12, C.cream, 0.02);
      }
      // Pointed gable attic sash lights & hoist shutters in 13..18 m punttop silhouette
      for (const [s, y0, y1] of [[5.2, 13.0, 14.5], [7.8, 13.0, 14.5], [6.5, 15.6, 17.2]] as [number, number, number][]) {
        slab(tools, f, s, y0, 1.05, y1 - y0, 0.04, C.glass, 0.03);
        for (const side of [-1, 1]) slab(tools, f, s + side * 0.52, y0, 0.08, y1 - y0, 0.08, C.frame, 0.04);
        for (const yBar of [y0, y1 - 0.08]) slab(tools, f, s, yBar, 1.12, 0.08, 0.08, C.frame, 0.04);
      }
    },
  };

  // w02-160: Bloemstraat 146-150 (len 17.31 m, n=[0.3338, 0.9426])
  const frontW02: Front = {
    tag: 'w02-160',
    a: [-16.85, 31.93],
    b: [-0.53, 26.15],
    n: norm2(0.3338, 0.9426),
    ownEdge: true,
    segs: [{
      s: [0, 17.31],
      bands: [[3.65, C.greyStucco], [99, C.brick]],
      wins: [
        // Shopfront doors (mahogany) and shop windows on ground storey (w02-160.alt.jpg)
        {s: 2.3, w: 1.05, y: DOOR_G, o: DOOR(C.woodDoor)},
        {s: 4.5, w: 2.15, y: R_G, o: SHOP_WIN()},
        {s: 7.4, w: 1.05, y: DOOR_G, o: DOOR(C.woodDoor)},
        {s: 9.8, w: 2.15, y: R_G, o: SHOP_WIN()},
        {s: 12.7, w: 1.05, y: DOOR_G, o: DOOR(C.woodDoor)},
        {s: 15.1, w: 2.15, y: R_G, o: SHOP_WIN()},
        // Upper 2 storeys of 6 crisp white-framed 6-pane sash windows
        ...makeWindows([2.1, 4.7, 7.3, 10.1, 12.7, 15.3], [R_1, R_2]),
      ],
    }],
    extra: (tools, F) => {
      // Crisp cream string-course belt above stucco base + overhanging deep cream eaves cornice
      longBand(tools, F, 0, 17.31, 3.55, 3.74, 0.12, C.cream);
      slab(tools, F.f, 8.65, 10.18, 17.6, 0.34, 0.45, C.cream, -0.05);
      // White shopfront lintel framing groups
      for (const s of [3.4, 8.6, 13.9]) slab(tools, F.f, s, 3.12, 3.4, 0.22, 0.12, C.cream, 0.03);
    },
  };

  // w03-69: Tweede Leliedwarsstraat west/north corner flank (Bloemgracht 121-125, len 16.12 m, charcoal brick)
  const frontW03: Front = {
    tag: 'w03-69',
    a: [-1.87, 3.55],
    b: [-7.62, -11.51],
    n: norm2(0.9342, -0.3567),
    ownEdge: true,
    segs: [{
      s: [0, 16.12],
      bands: [[3.50, C.cream], [99, C.blackBrick]],
      wins: [
        {s: 2.3, w: 2.1, y: R_G, o: SHOP_WIN()},
        {s: 5.5, w: 1.2, y: DOOR_G, o: DOOR(C.greenDoor)},
        {s: 8.8, w: 2.1, y: R_G, o: SHOP_WIN()},
        {s: 12.2, w: 1.2, y: DOOR_G, o: DOOR(C.greenDoor)},
        {s: 14.5, w: 1.2, y: DOOR_G, o: DOOR(C.greenDoor)},
        ...makeWindows([2.3, 5.5, 8.8, 12.2, 14.5], [R_1, R_2, R_3]),
      ],
    }],
    extra: (tools, F) => {
      longBand(tools, F, 0, 16.12, 3.42, 3.62, 0.12, C.cream);
      for (const s of [2.3, 5.5, 8.8, 12.2, 14.5]) for (const y of [R_1[0] - 0.08, R_2[0] - 0.08]) {
        slab(tools, F.f, s, y, 1.36, 0.09, 0.12, C.cream, 0.02);
      }
    },
  };

  // w01-69: East Tweede Leliedwarsstraat long wing (len 33.49 m, cream shopfront base under warm terracotta brick)
  const w01Xs = [2.2, 5.0, 8.0, 11.0, 14.0, 17.0, 20.0, 23.0, 26.0, 29.0, 31.6];
  const frontW01: Front = {
    tag: 'w01-69',
    a: [15.38, 20.03],
    b: [3.61, -11.32],
    n: norm2(0.9362, -0.3515),
    ownEdge: true,
    segs: [{
      s: [0, 33.49],
      bands: [[3.60, C.cream], [99, C.redBrick]],
      wins: [
        ...w01Xs.map((s, idx) =>
          idx % 3 === 1
            ? {s, w: 1.10, y: DOOR_G, o: DOOR(C.woodDoor)}
            : {s, w: 1.85, y: R_G, o: SHOP_WIN()},
        ),
        ...makeWindows(w01Xs, [R_1, R_2, R_3]),
      ],
    }],
    extra: (tools, F) => {
      longBand(tools, F, 0, 33.49, 3.50, 3.72, 0.14, C.cream);
      slab(tools, F.f, 16.75, 13.7, 33.6, 0.30, 0.38, C.cream, -0.04);
    },
  };

  // w04-249: West terracotta return (len 12.05 m)
  const frontW04: Front = {
    tag: 'w04-249',
    a: [-6.15, -7.71],
    b: [-1.87, 3.55],
    n: norm2(-0.9348, 0.3553),
    ownEdge: true,
    segs: [{
      s: [0, 12.05],
      bands: [[3.55, C.cream], [99, C.redBrick]],
      wins: [
        {s: 2.2, w: 1.05, y: DOOR_G, o: DOOR(C.woodDoor)},
        {s: 5.0, w: 1.05, y: DOOR_G, o: DOOR(C.woodDoor)},
        {s: 8.5, w: 2.0, y: R_G, o: SHOP_WIN()},
        ...makeWindows([2.2, 5.2, 8.2, 10.6], [R_1, R_2, R_3]),
      ],
    }],
    extra: (tools, F) => longBand(tools, F, 0, 12.05, 3.48, 3.68, 0.12, C.cream),
  };

  // w06-70 (9.04 m) & w12-159 (5.49 m): warm brown brick + moss-green carriage doors
  const frontW06: Front = {
    tag: 'w06-70',
    a: [-11.41, 13.72],
    b: [-14.51, 5.23],
    n: norm2(0.9392, -0.3433),
    ownEdge: true,
    segs: [{
      s: [0, 9.04],
      bands: [[99, C.brick]],
      wins: [
        {s: 3.2, w: 2.8, y: [0.05, 3.15], o: {depth: 0.24, edge: 0.10, frame: C.cream, cols: 2, back: C.greenDoor}},
        {s: 7.2, w: 1.9, y: R_G, o: SHOP_WIN()},
        ...makeWindows([2.2, 4.8, 7.2], [R_1, R_2]),
      ],
    }],
    extra: (tools, F) => slab(tools, F.f, 3.2, 3.16, 3.2, 0.20, 0.14, C.cream, 0.03),
  };

  const frontW08: Front = {
    tag: 'w08-249',
    a: [-7.20, 5.63],
    b: [-4.46, 12.77],
    n: norm2(-0.9336, 0.3583),
    ownEdge: true,
    segs: [{
      s: [0, 7.65],
      bands: [[3.45, C.cream], [99, C.blackBrick]],
      wins: [
        {s: 1.8, w: 1.05, y: DOOR_G, o: DOOR(C.greenDoor)},
        {s: 4.8, w: 2.5, y: R_G, o: SHOP_WIN()},
        ...makeWindows([1.8, 4.4, 6.4], [R_1, R_2]),
      ],
    }],
    extra: (tools, F) => longBand(tools, F, 0, 7.65, 3.38, 3.58, 0.12, C.cream),
  };

  const frontW09: Front = {
    tag: 'w09-159',
    a: [-13.48, 8.03],
    b: [-7.20, 5.63],
    n: norm2(0.357, 0.9341),
    ownEdge: true,
    segs: [{
      s: [0, 6.72],
      bands: [[3.55, C.blueStucco], [99, C.brick]],
      wins: [
        {s: 1.9, w: 1.65, y: R_G, o: SHOP_WIN()},
        {s: 4.5, w: 1.05, y: DOOR_G, o: DOOR(C.greenDoor)},
        ...makeWindows([2.0, 4.8], [R_1, R_2]),
      ],
    }],
    extra: (tools, F) => longBand(tools, F, 0, 6.72, 3.48, 3.70, 0.12, C.greyStucco),
  };

  // Fallback per-wall zoning for outer exposed walls (excluding tight interior court pocket around x 4..10, z -24..-12)
  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (w.len < 3.6 || w.yt - w.yb < 3.2) return null;
    if (w.cx > 3.5 && w.cx < 10.5 && w.cz < -11.5) return null;
    // Northern Bloemgracht corner walls stay charcoal-black brick
    const baseWall: Col = w.cz < -2 && w.cx < 4 ? C.blackBrick : w.cx > 2 ? C.redBrick : C.brick;
    return {
      bands: [[3.55, w.cz > 15 ? C.greyStucco : C.cream], [99, baseWall]],
      rows: [
        {y: R_G, pitch: 2.8, w: 1.35, o: SHOP_WIN()},
        {y: R_1, pitch: 2.7, w: 1.20, o: SASH6(R_1[1] - R_1[0])},
        {y: R_2, pitch: 2.7, w: 1.20, o: SASH6(R_2[1] - R_2[0])},
        ...(w.yt > 12 ? [{y: R_3, pitch: 2.7, w: 1.15, o: SASH6(R_3[1] - R_3[0])}] : []),
      ],
      extra: (tools, F) => {
        if (w.yb < 0.8) longBand(tools, F, 0, w.len, 3.45, 3.65, 0.10, C.cream);
      },
    };
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [frontW05, frontW02, frontW03, frontW01, frontW04, frontW06, frontW08, frontW09],
    wall: C.brick,
    roof: C.tile,
    ledge: C.cream,
    setbackAbove: 99,
    setbackColour: C.blackBrick,
    gridDefaults: {depth: 0.18, edge: 0.08, frame: C.frame},
    roofFor: s => {
      const mY = Math.max(...s.rings[0].map(p => p[1]));
      return roofSlope(s) > 12 ? (mY > 14 ? C.flat : C.tile) : C.flat;
    },
    shellWallFor: s => {
      const ys = s.rings[0].map(p => p[1]);
      const xs = s.rings[0].map(p => p[0]);
      const zs = s.rings[0].map(p => p[2]);
      const cz = zs.reduce((a, v) => a + v, 0) / zs.length;
      const cx = xs.reduce((a, v) => a + v, 0) / xs.length;
      if (Math.max(...ys) > 14 && cz < -2 && cx < 4) return C.blackBrick;
      return cx > 2 ? C.redBrick : undefined;
    },
    zoned: zoneForWall,
    runGrid: {endClear: 0.9},
    plain: w => w.len < 1.2 || w.yt - w.yb < 2.2 || (w.cx > 3.5 && w.cx < 10.5 && w.cz < -11.5),
  });
}
