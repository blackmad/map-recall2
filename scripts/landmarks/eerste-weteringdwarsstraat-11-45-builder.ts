import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './eerste-weteringdwarsstraat-11-45-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawCorniceAt,
  drawGableTrimAt,
  drawPortalAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareEnsembleShell,
  R1,
  SASH,
  slab,
  withSink,
  type MultiPandSrc,
} from './ah03-nw-kit';

/**
 * Eerste Weteringdwarsstraat 11-45 — Grill's Hofje (1721, Rijksmonument 6345, 10 pands):
 * Nine historic brown-brick bell gables (#11-43) symmetrically flanking the central sandstone
 * poortgebouw (#19), paired raised triple-door stoops with souterrain basement windows, and #45
 * brown-brick townhouse on the east end.
 */
export function buildEersteWeteringdwarsstraat1145(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fEerste: Front = {
    tag: 'w01-193',
    a: [-2.91, 3.69],
    b: [38.19, 13.11],
    n: norm2(-(13.11 - 3.69), 38.19 - (-2.91)),
    ownEdge: true,
    segs: [
      // #11 (p0, s 0..4.23, yt=11.80) - left gable of pair 1
      {
        s: [0, 4.23],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.50, w: 1.05, y: [0.20, 1.30], o: {...SASH(2)}},
          {s: 1.50, w: 1.10, y: [1.65, 3.85], o: {...SASH(3)}},
          {s: 1.50, w: 1.10, y: [4.55, 6.65], o: {...SASH(3)}},
          {s: 3.55, w: 0.90, y: [1.45, 3.55], o: DOOR(C.dark, true)},
          {s: 3.55, w: 0.90, y: [4.55, 6.45], o: {...SASH(2)}},
          {s: 2.11, w: 0.90, y: [7.60, 8.60], o: DOOR(C.dark)},
          {s: 2.11, w: 0.75, y: [9.10, 9.80], o: {...SASH(2)}},
        ],
      },
      // #13 (p1, s 4.23..8.42, yt=11.89) - right gable of pair 1
      {
        s: [4.23, 8.42],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 4.95, w: 0.90, y: [1.45, 3.55], o: DOOR(C.dark, true)},
          {s: 4.95, w: 0.90, y: [4.55, 6.45], o: {...SASH(2)}},
          {s: 6.95, w: 1.05, y: [0.20, 1.30], o: {...SASH(2)}},
          {s: 6.95, w: 1.10, y: [1.65, 3.85], o: {...SASH(3)}},
          {s: 6.95, w: 1.10, y: [4.55, 6.65], o: {...SASH(3)}},
          {s: 6.32, w: 0.90, y: [7.60, 8.60], o: DOOR(C.dark)},
          {s: 6.32, w: 0.75, y: [9.10, 9.80], o: {...SASH(2)}},
        ],
      },
      // #15 (p2, s 8.42..12.60, yt=11.77) - left gable of pair 2
      {
        s: [8.42, 12.60],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 9.85, w: 1.05, y: [0.20, 1.30], o: {...SASH(2)}},
          {s: 9.85, w: 1.10, y: [1.65, 3.85], o: {...SASH(3)}},
          {s: 9.85, w: 1.10, y: [4.55, 6.65], o: {...SASH(3)}},
          {s: 11.95, w: 0.90, y: [1.45, 3.55], o: DOOR(C.dark, true)},
          {s: 11.95, w: 0.90, y: [4.55, 6.45], o: {...SASH(2)}},
          {s: 10.51, w: 0.90, y: [7.60, 8.60], o: DOOR(C.dark)},
          {s: 10.51, w: 0.75, y: [9.10, 9.80], o: {...SASH(2)}},
        ],
      },
      // #17 (p3, s 12.60..16.86, yt=11.70) - right gable of pair 2
      {
        s: [12.60, 16.86],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 13.30, w: 0.90, y: [1.45, 3.55], o: DOOR(C.dark, true)},
          {s: 13.30, w: 0.90, y: [4.55, 6.45], o: {...SASH(2)}},
          {s: 15.35, w: 1.05, y: [0.20, 1.30], o: {...SASH(2)}},
          {s: 15.35, w: 1.10, y: [1.65, 3.85], o: {...SASH(3)}},
          {s: 15.35, w: 1.10, y: [4.55, 6.65], o: {...SASH(3)}},
          {s: 14.73, w: 0.90, y: [7.60, 8.60], o: DOOR(C.dark)},
          {s: 14.73, w: 0.75, y: [9.10, 9.80], o: {...SASH(2)}},
        ],
      },
      // #19 Grill's Hofje central poortgebouw (p4, s 16.86..21.04, yt=11.72)
      {
        s: [16.86, 21.04],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 18.95, w: 1.85, y: [0.20, 3.15], o: DOOR(C.dark, true)},
          {s: 18.95, w: 1.65, y: [4.35, 6.65], o: {...SASH(3)}},
          {s: 18.95, w: 0.90, y: [7.60, 8.60], o: DOOR(C.dark)},
          {s: 18.95, w: 0.75, y: [9.10, 9.80], o: {...SASH(2)}},
        ],
      },
      // #37 (p5, s 21.04..25.26, yt=11.65) - left gable of pair 3
      {
        s: [21.04, 25.26],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 22.50, w: 1.05, y: [0.20, 1.30], o: {...SASH(2)}},
          {s: 22.50, w: 1.10, y: [1.65, 3.85], o: {...SASH(3)}},
          {s: 22.50, w: 1.10, y: [4.55, 6.65], o: {...SASH(3)}},
          {s: 24.55, w: 0.90, y: [1.45, 3.55], o: DOOR(C.dark, true)},
          {s: 24.55, w: 0.90, y: [4.55, 6.45], o: {...SASH(2)}},
          {s: 23.15, w: 0.90, y: [7.60, 8.60], o: DOOR(C.dark)},
          {s: 23.15, w: 0.75, y: [9.10, 9.80], o: {...SASH(2)}},
        ],
      },
      // #39 (p6, s 25.26..29.42, yt=11.82) - right gable of pair 3
      {
        s: [25.26, 29.42],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 25.95, w: 0.90, y: [1.45, 3.55], o: DOOR(C.dark, true)},
          {s: 25.95, w: 0.90, y: [4.55, 6.45], o: {...SASH(2)}},
          {s: 27.95, w: 1.05, y: [0.20, 1.30], o: {...SASH(2)}},
          {s: 27.95, w: 1.10, y: [1.65, 3.85], o: {...SASH(3)}},
          {s: 27.95, w: 1.10, y: [4.55, 6.65], o: {...SASH(3)}},
          {s: 27.34, w: 0.90, y: [7.60, 8.60], o: DOOR(C.dark)},
          {s: 27.34, w: 0.75, y: [9.10, 9.80], o: {...SASH(2)}},
        ],
      },
      // #41 (p7, s 29.42..33.66, yt=11.60) - left gable of pair 4
      {
        s: [29.42, 33.66],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 30.85, w: 0.95, y: [0.30, 1.25], o: {...SASH(2), depth: 0.10, bars: [0.45]}},
          {s: 30.85, w: 1.10, y: [1.65, 3.85], o: {...SASH(3)}},
          {s: 30.85, w: 1.10, y: [4.55, 6.65], o: {...SASH(3)}},
          {s: 32.95, w: 0.90, y: [1.45, 3.55], o: DOOR(C.dark, true)},
          {s: 32.95, w: 0.90, y: [4.55, 6.45], o: {...SASH(2)}},
          {s: 31.54, w: 0.90, y: [7.60, 8.60], o: DOOR(C.dark)},
          {s: 31.54, w: 0.75, y: [9.10, 9.80], o: {...SASH(2)}},
        ],
      },
      // #43 (p8, s 33.66..37.96, yt=11.60) - right gable of pair 4
      {
        s: [33.66, 37.96],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 34.35, w: 0.90, y: [1.45, 3.55], o: DOOR(C.dark, true)},
          {s: 34.35, w: 0.90, y: [4.55, 6.45], o: {...SASH(2)}},
          {s: 36.45, w: 1.05, y: [0.20, 1.30], o: {...SASH(2)}},
          {s: 36.45, w: 1.10, y: [1.65, 3.85], o: {...SASH(3)}},
          {s: 36.45, w: 1.10, y: [4.55, 6.65], o: {...SASH(3)}},
          {s: 35.81, w: 0.90, y: [7.60, 8.60], o: DOOR(C.dark)},
          {s: 35.81, w: 0.75, y: [9.10, 9.80], o: {...SASH(2)}},
        ],
      },
      // #45 (p9, s 37.96..42.17, yt=9.99) - east 3-storey townhouse
      houseSeg(37.96, 42.17, [[1.05, C.plinth], [99, C.brick]], [R1, [6.90, 8.80]], {
        nBays: 2, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.25, 3.15], winW: 0.92,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fEerste);
      withSink(0.24, () => {
        // Nine 1721 bell-gable sandstone coping trim & hoist beams (existing 3DBAG brick gables, no brick overlay)
        const gables: [number, number, number][] = [
          [2.11, 8.50, 11.75],
          [6.32, 8.55, 11.82],
          [10.51, 8.50, 11.70],
          [14.73, 8.50, 11.65],
          [18.95, 8.55, 11.68],
          [23.15, 8.48, 11.60],
          [27.34, 8.50, 11.75],
          [31.54, 8.40, 11.55],
          [35.81, 8.42, 11.55],
        ];
        for (const [sg, yb, yp] of gables) {
          drawGableTrimAt(tools, F, sg, yb, 3.95, yp, C.stone, false, fl(sg));
          // Hoist beam & bell-scroll shoulders
          slab(tools, F.f, sg, yp - 0.30, 0.16, 0.16, 0.55, C.stone, fl(sg) + 0.10);
        }
        // Central Grill's Hofje sandstone portal (#19) & upper framed window
        drawPortalAt(tools, F, 18.95, 0.25, 3.85, 2.55, C.stone, fl(18.95) + 0.05);
        slab(tools, F.f, 18.95, 3.55, 2.75, 0.52, 0.22, C.stone, fl(18.95) + 0.01);
        drawPortalAt(tools, F, 18.95, 4.15, 6.85, 2.10, C.stone, fl(18.95) + 0.05);
        // Four shared triple-door white portico stoops at seams between paired houses
        for (const sm of [4.23, 12.60, 25.26, 33.66]) {
          drawStoopAt(tools, F, sm, 2.25, 1.35, 0.90, true, fl(sm));
          drawPortalAt(tools, F, sm, 1.35, 3.80, 2.45, C.stone, fl(sm));
        }
        // #45 east cornice
        drawCorniceAt(tools, F, 38.10, 41.95, 9.25, 9.85, C.stone, 3, undefined, fl(40.0));
      });
    },
  };

  // Unused helper import check: keep clean
  void bayRow;

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fEerste]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
