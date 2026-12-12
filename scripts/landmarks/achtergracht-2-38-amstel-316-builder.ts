import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front, type Seg, type Win} from './hand-block-kit';
import {slab} from './nearbar-kit';
import source from './achtergracht-2-38-amstel-316-footprints.json';
import {
  bayRow,
  C,
  defaultFrederikspleinZone,
  DOOR,
  drawCorniceAt,
  drawDormerRowAt,
  drawGableTrimAt,
  drawPortalAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareFrederikspleinShell,
  R1,
  R2,
  RG_STOOP,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ah08-east-kit';

/**
 * Achtergracht 2-38 & Amstel 316 (6 BAG pands):
 * - Achtergracht 2-26D ("De Maanden", 1723, RM 143-155): row of 12 brown-brick warehouses with pointed gables,
 *   central square loading doors with stone lintels, narrow flanking slits, muurankers, hoist beams, and the
 *   cream-plastered 3-oculus ground portal at Juli beside a recessed passage
 * - Achtergracht 28-34 (RM 156-159, 1730-1822): quartet of 4 m brown-brick canal houses with stoops & sandstone gable trims
 * - Achtergracht 36-38 / Amstel 316 (RM 160, 1750): corner canal house with white eaves cornice & east Amstel gable.
 */
export function buildAchtergracht238Amstel316(_w: number, _d: number, b: BuildingTools) {
  const src = prepareFrederikspleinShell(source as unknown as MultiPandSrc, true);

  // Build warehouse bay openings over an open segment [s0, s1] of Pakhuizen De Maanden
  const pakhuisBays = (s0: number, s1: number, isJuli = false, isPassage = false): Win[] => {
    const sc = (s0 + s1) / 2;
    const w = s1 - s0;
    const wins: Win[] = [];
    if (isJuli) {
      wins.push({s: sc, w: 2.35, y: [0.18, 2.75], o: DOOR(C.dark)});
      for (const dx of [-1.45, 0, 1.45]) {
        if (Math.abs(dx) < w * 0.42) wins.push({s: sc + dx, w: 0.72, y: [2.85, 3.55], o: SASH(2, C.dark)});
      }
    } else if (isPassage) {
      wins.push({s: sc, w: Math.min(2.75, w - 0.6), y: [0.10, 3.35], o: DOOR(C.dark)});
    } else {
      wins.push({s: sc, w: 1.55, y: [0.20, 2.95], o: SHOP(2, C.dark)});
      if (w > 4.2) {
        wins.push({s: s0 + 0.72, w: 0.58, y: [0.65, 2.45], o: SASH(1, C.dark)});
        wins.push({s: s1 - 0.72, w: 0.58, y: [0.65, 2.45], o: SASH(1, C.dark)});
      }
    }
    for (const [y0, y1] of [[4.25, 6.25], [7.25, 9.15], [10.15, 11.95]] as [number, number][]) {
      wins.push({s: sc, w: 1.55, y: [y0, y1], o: SASH(2, C.dark)});
      if (w > 4.2) {
        wins.push({s: s0 + 0.72, w: 0.58, y: [y0 + 0.15, y1 - 0.15], o: SASH(1, C.dark)});
        wins.push({s: s1 - 0.72, w: 0.58, y: [y0 + 0.15, y1 - 0.15], o: SASH(1, C.dark)});
      }
    }
    return wins;
  };

  const pakhuisSeg = (s0: number, s1: number, isJuli = false, isPassage = false): Seg => ({
    s: [s0, s1],
    bands: isJuli ? [[3.75, C.stone], [99, C.brick]] : [[0.75, C.plinth], [99, C.brick]],
    wins: pakhuisBays(s0, s1, isJuli, isPassage),
  });

  const gableCenters = [30.27, 35.60, 46.80, 52.40, 56.95, 64.38, 69.05, 74.70, 85.60];

  const fAchter: Front = {
    tag: 'w01-343',
    a: [64.51, -32.79],
    b: [-30.78, -4.00],
    n: norm2(-0.2892, -0.9573),
    ownEdge: true,
    segs: [
      // Achtergracht 36-38 / Amstel 316 (p5, s 0.85..11.54, yt=9.35)
      houseSeg(0.85, 11.54, [[1.05, C.stone], [99, C.brick]], [R1], {
        nBays: 4, doorIdx: 1, groundY: [1.10, 3.15], doorY: [0.30, 3.05], winW: 1.05,
      }),
      // Achtergracht 34 (p4, s 11.54..15.58, step=8.62)
      houseSeg(11.54, 15.58, [[1.15, C.plinth], [99, C.brick]], [R1], {
        nBays: 3, doorIdx: 0, groundY: RG_STOOP, doorY: [1.15, 3.65], winW: 0.80,
      }),
      // Achtergracht 32 (p3, s 15.58..19.56, step=9.97)
      houseSeg(15.58, 19.56, [[1.15, C.plinth], [99, C.charcoal]], [R1, [7.25, 9.15]], {
        nBays: 3, doorIdx: 2, groundY: RG_STOOP, doorY: [1.15, 3.65], winW: 0.80,
      }),
      // Achtergracht 30 (p2, s 19.56..23.54, step=9.66)
      houseSeg(19.56, 23.54, [[1.15, C.plinth], [99, C.brick]], [R1, [7.25, 9.05]], {
        nBays: 3, doorIdx: 0, groundY: RG_STOOP, doorY: [1.15, 3.65], winW: 0.80,
      }),
      // Achtergracht 28 (p1, s 23.53..27.59, yt=12.96)
      houseSeg(23.54, 27.59, [[1.15, C.plinth], [99, C.brick]], [R1, R2, [9.95, 11.45]], {
        nBays: 3, doorIdx: 2, groundY: RG_STOOP, doorY: [1.15, 3.65], winW: 0.80,
      }),
      // Pakhuizen De Maanden (p0, s 27.59..99.55)
      pakhuisSeg(27.59, 32.96),
      pakhuisSeg(32.96, 38.22),
      {s: [38.22, 44.05], bands: [[99, C.brick]], wins: []},
      pakhuisSeg(44.05, 49.58),
      pakhuisSeg(49.58, 55.13),
      pakhuisSeg(55.13, 58.82, false, true),
      {s: [58.82, 62.57], bands: [[99, C.brick]], wins: []},
      pakhuisSeg(62.57, 66.20, true, false),
      pakhuisSeg(66.20, 71.73),
      pakhuisSeg(71.73, 77.31),
      {s: [77.31, 82.82], bands: [[99, C.brick]], wins: []},
      pakhuisSeg(82.82, 88.36),
      {s: [88.36, 99.55], bands: [[99, C.brick]], wins: []},
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fAchter);
      drawCorniceAt(tools, F, 0.95, 11.45, 8.70, 9.25, C.stone, 0, undefined, fl(6.0));
      drawStoopAt(tools, F, 12.25, 1.50, 1.10, 1.05, true, fl(12.25));
      drawGableTrimAt(tools, F, 13.56, 8.65, 3.10, 11.75, C.stone, true, fl(13.56));
      drawStoopAt(tools, F, 18.85, 1.50, 1.10, 1.05, true, fl(18.85));
      drawPortalAt(tools, F, 18.85, 1.15, 3.75, 1.05, C.stone, fl(18.85));
      drawGableTrimAt(tools, F, 17.57, 10.00, 3.10, 12.85, C.stone, true, fl(17.57));
      drawStoopAt(tools, F, 20.25, 1.50, 1.10, 1.05, true, fl(20.25));
      drawPortalAt(tools, F, 20.25, 1.15, 3.75, 1.05, C.stone, fl(20.25));
      drawGableTrimAt(tools, F, 21.55, 9.70, 3.10, 12.90, C.stone, true, fl(21.55));
      drawStoopAt(tools, F, 26.85, 1.50, 1.10, 1.05, true, fl(26.85));
      drawCorniceAt(tools, F, 23.60, 27.50, 12.10, 12.75, C.stone, 3, 25.56, fl(25.56));
      // Pakhuis stone sills, muurankers, loft shutters and hoist beams
      for (const sc of gableCenters) {
        const off = fl(sc);
        for (const y of [4.15, 7.15, 10.05]) {
          slab(tools, F.f, sc, y, 1.75, 0.14, 0.18, C.stone, off - 0.02);
        }
        slab(tools, F.f, sc, 13.45, 1.15, 1.35, 0.16, C.charcoal, off + 0.01);
        slab(tools, F.f, sc, 16.75, 0.16, 0.16, 0.95, C.walnut, off - 0.04);
      }
      for (const y of [3.75, 6.75, 9.65, 12.45]) {
        for (let sx = 28.6; sx < 88.0; sx += 2.75) {
          slab(tools, F.f, sx, y, 0.09, 0.52, 0.08, C.charcoal, fl(sx) - 0.01);
        }
      }
    },
  };

  const fWest: Front = {
    tag: 'w03-256',
    a: [-30.65, -3.27],
    b: [-23.24, 27.71],
    n: norm2(-0.9725, 0.2328),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 31.86],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          ...bayRow(0.8, 30.8, 7, [[0.85, 2.35], [3.65, 5.75], [9.45, 11.45]], {winW: 1.05, sashO: SASH(2, C.dark)}),
          ...bayRow(1.5, 29.0, 3, [[6.55, 8.65]], {winW: 1.05, sashO: SASH(2, C.dark)}),
          {s: 29.8, w: 1.75, y: [0.15, 2.65], o: DOOR(C.dark)},
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fWest);
      drawCorniceAt(tools, F, 0.15, 31.70, 11.95, 12.48, C.stone, 0, undefined, fl(16.0));
      for (const y of [3.15, 6.05, 8.95, 11.65]) {
        for (let sx = 1.6; sx < 30.8; sx += 2.2) {
          slab(tools, F.f, sx, y, 0.09, 0.55, 0.08, C.charcoal, fl(sx) - 0.01);
        }
      }
      drawDormerRowAt(tools, F, 2.5, 28.5, 4, 12.65, fl, 1.35, 1.30);
    },
  };

  const fAmstel: Front = {
    tag: 'w04-74',
    a: [66.35, -26.37],
    b: [64.32, -33.42],
    n: norm2(0.9609, -0.2769),
    ownEdge: true,
    segs: [
      {
        s: [1.38, 6.02],
        bands: [[1.05, C.stone], [99, C.brick]],
        wins: bayRow(1.45, 5.95, 2, [[1.15, 3.15], R1, R2], {winW: 1.05}),
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fAmstel);
      drawGableTrimAt(tools, F, 3.70, 10.85, 3.40, 13.70, C.stone, true, fl(3.70));
    },
  };

  const {isPlain, zoneForWall} = defaultFrederikspleinZone(src, {
    extraPlain: w =>
      (w.n[0] > 0.85 && w.cx > 40 && w.cz < -6) || // seam with amstel-320-338
      (w.n[1] > 0.85 && w.cz < -18 && w.cx > 48) || // south seam with amstel-320-338
      (w.n[1] > 0.85 && w.cx > 40 && w.cz > 4 && w.cz < 10), // south seam with M.J. Kosterstraat
  });

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fAchter, fWest, fAmstel]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 13.6,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
