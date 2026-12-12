import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import {slab} from './nearbar-kit';
import source from './amstel-320-338-footprints.json';
import {
  bayRow,
  C,
  defaultFrederikspleinZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawOrielAt,
  drawPilastersAt,
  drawPortalAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareFrederikspleinShell,
  R1,
  R2,
  R3,
  RG_STOOP,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ah08-east-kit';

/**
 * Amstel 320-338 (10 BAG pands):
 * - Amstel 338 (RM 260, 1717): warm red brick, raised stoop, classical white cornice & twin attic oculi
 * - Amstel 336 (RM 259, 1718): dark charcoal brick, shared stoop, sandstone bell gable & twin oculi
 * - Amstel 334 (RM 258, 1717): brown brick, shared stoop, sandstone bell gable & twin oculi
 * - Amstel 332 (RM 34248, 1717): deep charcoal brick, raised stoop, ornate white-sandstone neck/bell gable
 * - Amstel 330 (1787/1905): red-brown Eclectic house with tiled-apron 1st-floor oriel, 2nd-floor balcony & stepped piers
 * - Amstel 328 (RM 257, 1725): dark charcoal brick with raised stoop & white eaves cornice
 * - Amstel 326 (RM 256, 1750): brown brick with signature full-width cream-white timber parlour bay & stoop
 * - Amstel 320 (RM 255, 1770/1905): brown brick with stone plinth & straight triglyph cornice.
 */
export function buildAmstel320338(_w: number, _d: number, b: BuildingTools) {
  const src = prepareFrederikspleinShell(source as unknown as MultiPandSrc, true);

  const fAmstel: Front = {
    tag: 'w01-73',
    a: [18.71, 38.85],
    b: [6.01, -4.40],
    n: norm2(0.9595, -0.2818),
    ownEdge: true,
    segs: [
      // #338 (p9, s 0..5.55, step=9.78, yt=14.61): red brick
      houseSeg(0.00, 5.55, [[1.20, C.plinth], [99, C.red]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: RG_STOOP, doorY: [1.20, 3.65], winW: 1.05,
        extraWins: [{s: 2.78, w: 1.05, y: [10.05, 11.45], o: SASH(2)}],
      }),
      // #336 (p8, s 5.55..11.06, step=9.75, yt=14.53): charcoal bell gable + twin oculi
      houseSeg(5.55, 11.06, [[1.20, C.plinth], [99, C.charcoal]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: RG_STOOP, doorY: [1.20, 3.65], winW: 1.05,
        extraWins: [
          {s: 8.30, w: 1.05, y: [10.05, 11.45], o: SASH(2)},
          {s: 6.55, w: 0.72, y: [9.75, 10.55], o: SASH(2)},
          {s: 10.05, w: 0.72, y: [9.75, 10.55], o: SASH(2)},
        ],
      }),
      // #334 (p7, s 11.06..16.61, step=9.68, yt=14.50): brown brick bell gable + twin oculi
      houseSeg(11.06, 16.61, [[1.20, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: RG_STOOP, doorY: [1.20, 3.65], winW: 1.05,
        extraWins: [
          {s: 13.84, w: 1.05, y: [10.05, 11.45], o: SASH(2)},
          {s: 12.08, w: 0.72, y: [9.75, 10.55], o: SASH(2)},
          {s: 15.60, w: 0.72, y: [9.75, 10.55], o: SASH(2)},
        ],
      }),
      // #332 (p6, s 16.61..22.13, step=9.57, yt=14.57): deep charcoal neck gable + twin oculi
      houseSeg(16.61, 22.13, [[1.20, C.plinth], [99, C.charcoal]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: RG_STOOP, doorY: [1.20, 3.65], winW: 1.05,
        extraWins: [
          {s: 19.37, w: 1.05, y: [10.05, 11.45], o: SASH(2)},
          {s: 17.62, w: 0.72, y: [9.75, 10.55], o: SASH(2)},
          {s: 21.12, w: 0.72, y: [9.75, 10.55], o: SASH(2)},
        ],
      }),
      // #330 (p5, s 22.13..28.03, yt=14.71): red-brown Eclectic with oriel & balcony
      {
        s: [22.13, 28.03],
        bands: [[1.05, C.plinth], [99, C.red]],
        wins: [
          {s: 22.95, w: 1.00, y: [0.30, 3.15], o: DOOR(C.walnut)},
          {s: 25.65, w: 3.10, y: [1.15, 3.35], o: SHOP(3, C.frame)},
          {s: 22.95, w: 1.05, y: [4.35, 6.75], o: SASH(2, C.dark)},
          {s: 25.65, w: 1.75, y: [7.65, 9.85], o: DOOR(C.dark)},
          {s: 22.95, w: 1.05, y: [7.65, 9.75], o: SASH(2, C.dark)},
          {s: 22.95, w: 1.05, y: [10.55, 12.25], o: SASH(2, C.dark)},
          {s: 25.65, w: 2.55, y: [10.55, 12.25], o: SHOP(3, C.dark)},
        ],
      },
      // #328 (p4, s 28.03..33.73, yt=13.58): dark charcoal 3-bay
      houseSeg(28.03, 33.73, [[1.20, C.plinth], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: RG_STOOP, doorY: [1.20, 3.65], winW: 1.05,
      }),
      // #326 (p1, s 33.73..39.57, yt=14.62): white timber parlour bay over souterrain
      {
        s: [33.73, 39.57],
        bands: [[1.25, C.stone], [3.95, C.stone], [99, C.brick]],
        wins: [
          {s: 34.65, w: 1.05, y: [1.45, 3.65], o: DOOR(C.dark)},
          {s: 36.25, w: 1.45, y: [1.45, 3.65], o: SASH(2)},
          {s: 38.25, w: 1.45, y: [1.45, 3.65], o: SASH(2)},
          {s: 36.25, w: 1.25, y: [0.15, 1.10], o: SASH(2, C.dark)},
          {s: 38.25, w: 1.25, y: [0.15, 1.10], o: DOOR(C.dark)},
          ...bayRow(33.73, 39.57, 3, [R1, R2, [10.35, 12.05]], {winW: 1.10}),
        ],
      },
      // #320 (p0, s 39.57..45.08, yt=14.24): brown brick with stone plinth & triglyph cornice
      {
        s: [39.57, 45.08],
        bands: [[1.40, C.stone], [99, C.brick]],
        wins: [
          {s: 41.20, w: 1.35, y: [1.65, 3.85], o: SASH(2, C.dark)},
          {s: 43.55, w: 1.35, y: [1.65, 3.85], o: SASH(2, C.dark)},
          {s: 41.20, w: 1.15, y: [0.15, 1.25], o: SASH(2, C.dark)},
          ...bayRow(40.15, 45.00, 2, [R1, R2, [10.35, 12.05]], {winW: 1.15, sashO: SASH(2, C.dark)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fAmstel);
      drawStoopAt(tools, F, 0.90, 1.75, 1.15, 1.20, true, fl(0.90));
      drawPortalAt(tools, F, 0.90, 1.20, 3.80, 1.25, C.stone, fl(0.90));
      drawCorniceAt(tools, F, 0.10, 5.45, 11.65, 12.25, C.stone, 4, undefined, fl(2.75));
      drawStoopAt(tools, F, 11.06, 2.95, 1.15, 1.20, true, fl(11.06));
      drawPortalAt(tools, F, 10.10, 1.20, 3.80, 1.25, C.stone, fl(10.10));
      drawPortalAt(tools, F, 11.95, 1.20, 3.80, 1.25, C.stone, fl(11.95));
      drawGableTrimAt(tools, F, 8.30, 9.85, 3.60, 14.35, C.stone, true, fl(8.30));
      drawGableTrimAt(tools, F, 13.84, 9.80, 3.60, 14.35, C.stone, true, fl(13.84));
      drawStoopAt(tools, F, 21.15, 1.75, 1.15, 1.20, true, fl(21.15));
      drawPortalAt(tools, F, 21.15, 1.20, 3.80, 1.25, C.stone, fl(21.15));
      drawGableTrimAt(tools, F, 19.37, 9.70, 3.60, 14.40, C.stone, true, fl(19.37));
      // #330 projecting oriel with tiled apron + balcony + parapet piers
      const off330 = fl(25.65);
      drawOrielAt(tools, F, 25.65, 3.95, 7.25, 3.10, 0.90, C.stone, C.flatRoof, off330);
      slab(tools, F.f, 25.65, 3.55, 3.16, 0.55, 0.94, C.tile, off330 - 0.06);
      drawBalconyAt(tools, F, 25.65, 7.30, 3.10, 0.95, C.stone, C.charcoal, off330);
      slab(tools, F.f, 23.0, 13.65, 0.85, 1.10, 0.24, C.red, fl(23.0) - 0.04);
      slab(tools, F.f, 27.1, 13.65, 0.85, 1.10, 0.24, C.red, fl(27.1) - 0.04);
      // #328 stoop & cornice
      drawStoopAt(tools, F, 33.00, 2.25, 1.15, 1.20, true, fl(33.00));
      drawCorniceAt(tools, F, 28.10, 33.65, 12.85, 13.45, C.stone, 5, undefined, fl(30.9));
      // #326 white timber bay pilasters & stoop & cornice
      drawStoopAt(tools, F, 34.65, 1.65, 1.15, 1.15, true, fl(34.65));
      drawPilastersAt(tools, F, [33.90, 35.35, 37.25, 39.35], 1.25, 3.95, 0.22, C.stone, fl(36.6), 0.16);
      slab(tools, F.f, 36.65, 3.85, 5.75, 0.26, 0.28, C.stone, fl(36.65) - 0.04);
      drawCorniceAt(tools, F, 33.80, 39.50, 13.85, 14.50, C.stone, 5, undefined, fl(36.65));
      // #320 triglyph cornice (RM 255)
      drawCorniceAt(tools, F, 40.30, 45.00, 13.45, 14.15, C.stone, 7, undefined, fl(42.65));
    },
  };

  const {isPlain, zoneForWall} = defaultFrederikspleinZone(src, {
    extraPlain: w =>
      (w.n[1] < -0.85 && w.cx < 6.5 && w.cz < 2.0) || // north seam with achtergracht-2-38-amstel-316 (#320)
      (w.n[0] < -0.85 && w.cx < -16 && w.cz > 10 && w.cz < 16) || // west seam of #324
      (w.n[1] > 0.85 && w.cz > 38), // south seam with M.J. Kosterstraat 22 / Amstel 340
  });

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fAmstel]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 13.8,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
