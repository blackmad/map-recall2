import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './amstel-130-136-rembrandtplein-27-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawAwningAt,
  drawCorniceAt,
  drawDormerAt,
  drawGableTrimAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStepGableAt,
  drawStoopAt,
  drawTurretAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  RG,
  RIBBON,
  safeBayRow,
  SHOP,
  type MultiPandSrc,
} from './ag03-north-kit';

/**
 * Amstel 130-136 & Rembrandtplein 27 / Amstelstraat 5 (6 pands):
 * Ornate red-brick and stone-banded Rembrandtplein 27 corner with copper-capped turret
 * and red terrace awnings, historic Amstel 130-136 & Bakkersstraat gable row (RM 207-293),
 * and 1985 brown-brick Amstelstraat 5-7 / Paardenstraat office wings.
 */
export function buildAmstel130136Rembrandtplein27(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as MultiPandSrc;
  const cloned = structuredClone(raw);
  // Prevent wallInfo from flattening 3DBAG courtyard walls whose top edge slopes > 4 cm across the span
  for (const s of cloned.surfaces) {
    if (s.type !== 'WallSurface' || s.rings[0].length !== 4) continue;
    const r = s.rings[0], ys = r.map(p => p[1]), yb = Math.min(...ys), yt = Math.max(...ys);
    const tops = r.map((p, k) => (p[1] >= yb + 0.05 ? k : -1)).filter(k => k >= 0);
    if (tops.length === 2 && Math.abs(r[tops[0]][1] - r[tops[1]][1]) > 0.04 && yt - yb > 3) {
      const a = r[tops[0]], c = r[tops[1]], mid = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2];
      if (tops[0] === 0 && tops[1] === 3) r.push(mid);
      else r.splice(Math.max(tops[0], tops[1]), 0, mid);
    }
  }
  const src = prepareEnsembleShell(cloned, false);
  // Restore Amstel 132 west party wall (raw[657], y=0..17.6m) dropped by dropDoubledWalls above Amstel 130 (14.1m)
  if (raw.surfaces[657]) {
    src.surfaces.push(structuredClone(raw.surfaces[657]));
    src.surfacePand.push(raw.surfacePand[657]);
  }

  const fAmstel: Front = {
    tag: 'w02-6',
    a: [43.23, -34.99],
    b: [-14.35, -41.16],
    n: norm2(0.1065, -0.9943),
    segs: [
      // Amstel 134-136 (177697, s=0..9.54, step=13.83, yt=20.74): monumental brown brick canal mansion
      {
        s: [0, 9.54],
        bands: [[3.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 2.35, w: 1.45, y: [0.40, 2.95], o: DOOR(C.dark)},
          {s: 7.20, w: 1.45, y: [0.40, 2.95], o: DOOR(C.dark)},
          ...safeBayRow(3.40, 6.20, 2, [RG], 3.35, {margin: 0.35, winW: 0.90, sashCols: 2}),
          ...safeBayRow(0.18, 9.54, 5, [R1, R2, R3], 13.70, {margin: 0.55, winW: 1.00, sashCols: 2}),
        ],
      },
      // Amstel 132 (177698, s=9.54..14.56, yt=15.85): 1970 red-brick infill
      {
        s: [9.54, 14.56],
        bands: [[3.25, C.plinth], [99, C.red]],
        wins: [
          {s: 12.05, w: 3.40, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(9.54, 14.56, 3, [R1, R2, R3], 15.60, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
      // Amstel 130 (171135, s=14.56..20.53, yt=17.22)
      {
        s: [14.56, 20.53],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 16.05, w: 1.45, y: [0.40, 2.95], o: DOOR(C.dark)},
          ...safeBayRow(17.10, 20.28, 2, [RG], 3.35, {margin: 0.35, winW: 0.90, sashCols: 2}),
          ...safeBayRow(14.56, 20.28, 3, [R1, R2, R3], 16.85, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
      // Amstel mid terrace (171135, s=20.53..26.53, step=13.21..13.28, yt=15.74)
      {
        s: [20.53, 26.53],
        bands: [[3.25, C.plinth], [99, C.red]],
        wins: [
          {s: 23.53, w: 3.80, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(20.53, 26.29, 3, [R1, R2, R3], 13.15, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
      // Amstel 130 tall gable pavilion (171135, s=26.53..34.36, step=15.76..16.03, yt=20.12)
      {
        s: [26.53, 34.36],
        bands: [[3.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 30.45, w: 4.80, y: [0.25, 2.95], o: SHOP(4)},
          ...safeBayRow(26.53, 34.36, 4, [R1, R2, R3, R4], 15.65, {margin: 0.55, winW: 1.00, sashCols: 2}),
        ],
      },
      // Amstel step-down (171135, s=34.36..41.20, yt=14.61)
      {
        s: [34.36, 41.20],
        bands: [[3.25, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 37.78, w: 4.40, y: [0.25, 2.85], o: SHOP(4)},
          ...safeBayRow(35.03, 41.20, 3, [R1, R2, R3], 14.40, {margin: 0.50, winW: 0.95, sashCols: 2}),
        ],
      },
      // Amstel/Bakkersstraat stepped section (171135, s=41.20..49.05, step=13.41..16.20, yt=17.78)
      {
        s: [41.20, 49.05],
        bands: [[3.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 45.12, w: 4.60, y: [0.25, 2.85], o: SHOP(4)},
          ...safeBayRow(41.20, 49.05, 4, [R1, R2, R3], 13.30, {margin: 0.55, winW: 0.95, sashCols: 2}),
        ],
      },
      // Bakkersstraat corner brick wing (171135, s=49.05..57.91, yt=14.02..14.40)
      {
        s: [49.05, 57.91],
        bands: [[3.25, C.charcoal], [99, C.red]],
        wins: [
          {s: 53.48, w: 5.20, y: [0.25, 2.85], o: SHOP(4)},
          ...safeBayRow(49.05, 57.91, 4, [R1, R2, R3], 13.85, {margin: 0.60, winW: 1.00, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fa = frontOutFn(src, fAmstel);
      drawStoopAt(tools, F, 2.35, 1.75, 0.85, 1.35, true, fa(2.35));
      drawPortalAt(tools, F, 2.35, 0.20, 3.05, 1.55, C.stone, fa(2.35));
      drawStoopAt(tools, F, 7.20, 1.75, 0.85, 1.35, true, fa(7.20));
      drawPortalAt(tools, F, 7.20, 0.20, 3.05, 1.55, C.stone, fa(7.20));
      drawCorniceAt(tools, F, 0.20, 9.45, 13.20, 13.75, C.stone, 5, undefined, fa(4.80));
      drawStoopAt(tools, F, 16.05, 1.75, 0.85, 1.35, true, fa(16.05));
      drawGableTrimAt(tools, F, 23.40, 13.25, 3.90, 15.65, C.stone, true, fa(23.40));
      drawStepGableAt(tools, F, 30.45, 15.80, 6.40, 20.00, C.stone, 4, fa(30.45));
      drawGableTrimAt(tools, F, 45.10, 14.70, 5.20, 17.65, C.stone, true, fa(45.10));
      drawCorniceAt(tools, F, 49.15, 57.80, 13.35, 13.95, C.stone, 4, undefined, fa(53.48));
    },
  };

  const fRembrandtplein27: Front = {
    tag: 'w05-272',
    a: [-17.83, -0.79],
    b: [-18.51, 19.12],
    n: norm2(-0.9994, -0.0341),
    segs: [
      // Corner turret bay (s=0..2.50): keep upper s=0..2.4 window-free behind turret shaft
      {
        s: [0, 2.50],
        bands: [[3.65, C.charcoal], [99, C.red]],
        wins: [],
      },
      // Ornate Rembrandtplein 27 red-brick & sandstone banded terrace facade (yt=20.66)
      {
        s: [2.50, 19.92],
        bands: [[3.65, C.charcoal], [99, C.red]],
        wins: [
          {s: 4.80, w: 3.60, y: [0.25, 3.25], o: SHOP(3, C.dark)},
          {s: 9.20, w: 3.60, y: [0.25, 3.25], o: SHOP(3, C.dark)},
          {s: 13.60, w: 3.60, y: [0.25, 3.25], o: SHOP(3, C.dark)},
          {s: 17.75, w: 2.80, y: [0.25, 3.25], o: SHOP(2, C.dark)},
          ...safeBayRow(2.50, 19.92, 8, [R1, R2, R3], 18.80, {margin: 0.65, winW: 1.05, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fr = frontOutFn(src, fRembrandtplein27);
      drawTurretAt(tools, F, 1.35, 3.80, 19.30, 1.90, C.stone, 'copper', fr(1.35));
      drawSpeklagenAt(tools, F, 2.50, 19.80, [4.3, 7.3, 10.3, 13.3, 16.3, 18.5], C.stone, fr(11.0));
      drawAwningAt(tools, F, 11.20, 3.65, 16.40, 0.95, C.red, fr(11.20));
      drawCorniceAt(tools, F, 2.50, 19.85, 20.05, 20.72, C.stone, 8, undefined, fr(11.0));
      drawDormerAt(tools, F, 6.20, 20.75, 1.50, 1.40, 0.85, C.stone, C.flatRoof, fr(6.20) - 0.10);
      drawDormerAt(tools, F, 11.20, 20.75, 1.50, 1.40, 0.85, C.stone, C.flatRoof, fr(11.20) - 0.10);
      drawDormerAt(tools, F, 16.20, 20.75, 1.50, 1.40, 0.85, C.stone, C.flatRoof, fr(16.20) - 0.10);
    },
  };

  const fBakkersstraat: Front = {
    tag: 'w03-275',
    a: [-14.35, -41.16],
    b: [-17.83, -0.79],
    n: norm2(-0.9963, -0.0859),
    ownEdge: true,
    segs: [
      // Amstel 130 flank (s=0..20.37, yt=12.23..8.19)
      {
        s: [0, 20.37],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 6.50, w: 4.50, y: [0.25, 2.85], o: SHOP(4)},
          {s: 14.50, w: 4.50, y: [0.25, 2.85], o: SHOP(4)},
          ...safeBayRow(0.30, 18.50, 7, [R1, R2], 12.10, {margin: 0.70, winW: 0.95, sashCols: 2}),
        ],
      },
      // Historic Bakkersstraat RM 289-293 gable row (s=20.37..36.84)
      {
        s: [20.37, 28.04],
        bands: [[3.25, C.charcoal], [99, C.red]],
        wins: [
          {s: 24.20, w: 4.60, y: [0.25, 2.85], o: SHOP(4)},
          ...safeBayRow(20.37, 28.04, 4, [R1], 7.75, {margin: 0.50, winW: 0.90, sashCols: 2}),
        ],
      },
      {
        s: [28.04, 32.00],
        bands: [[3.25, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 30.00, w: 2.60, y: [0.25, 2.85], o: SHOP(2)},
          ...safeBayRow(28.04, 32.00, 2, [R1], 8.20, {margin: 0.40, winW: 0.90, sashCols: 2}),
        ],
      },
      {
        s: [32.00, 36.84],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 34.42, w: 3.40, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(32.09, 36.84, 3, [R1, R2, R3], 13.25, {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
      // Corner return to Rembrandtplein 27 (s=36.84..40.52)
      {
        s: [36.84, 40.52],
        bands: [[3.65, C.charcoal], [99, C.red]],
        wins: [
          {s: 38.10, w: 1.80, y: [0.25, 3.15], o: SHOP(2, C.dark)},
        ],
      },
    ],
    extra: (tools, F) => {
      const fb = frontOutFn(src, fBakkersstraat);
      drawStepGableAt(tools, F, 24.20, 7.90, 5.20, 12.40, C.stone, 4, fb(24.20));
      drawGableTrimAt(tools, F, 30.00, 8.35, 3.40, 11.15, C.stone, true, fb(30.00));
      drawGableTrimAt(tools, F, 34.45, 13.45, 4.10, 16.80, C.stone, true, fb(34.45));
      drawSpeklagenAt(tools, F, 36.84, 40.40, [4.3, 7.3, 10.3, 13.3, 16.3], C.stone, fb(38.5));
    },
  };

  const fAmstelstraat: Front = {
    tag: 'w04-185',
    a: [2.66, 32.17],
    b: [30.09, 34.80],
    n: norm2(-0.0954, 0.9954),
    ownEdge: true,
    segs: [
      {
        s: [0, 27.56],
        bands: [[3.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 6.50, w: 7.20, y: [0.25, 3.05], o: SHOP(5)},
          {s: 20.50, w: 7.20, y: [0.25, 3.05], o: SHOP(5)},
          ...([R1, R2, R3, R4] as [number, number][]).flatMap(ry => [
            {s: 6.80, w: 9.80, y: ry, o: RIBBON(5, 1)},
            {s: 20.50, w: 9.80, y: ry, o: RIBBON(5, 1)},
          ]),
        ],
      },
    ],
  };

  const fCorner1985: Front = {
    tag: 'w06-276',
    a: [4.03, 19.94],
    b: [2.66, 32.17],
    n: norm2(-0.9938, -0.1113),
    ownEdge: true,
    segs: [
      {
        s: [0, 12.31],
        bands: [[3.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 6.15, w: 7.80, y: [0.25, 3.05], o: SHOP(5)},
          ...([R1, R2, R3, R4] as [number, number][]).map(ry => ({
            s: 6.15,
            w: 8.80,
            y: ry,
            o: RIBBON(5, 1),
          })),
        ],
      },
    ],
  };

  const fPaardenstraat: Front = {
    tag: 'w01-101',
    a: [30.09, 34.80],
    b: [43.23, -34.99],
    n: norm2(0.9827, 0.185),
    segs: [
      {
        s: [0, 16.47],
        bands: [[3.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 8.20, w: 9.80, y: [0.25, 3.05], o: SHOP(6)},
          ...([R1, R2, R3, R4] as [number, number][]).map(ry => ({
            s: 8.20,
            w: 11.40,
            y: ry,
            o: RIBBON(6, 1),
          })),
        ],
      },
      {
        s: [16.47, 48.31],
        bands: [[3.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 24.50, w: 7.40, y: [0.25, 2.95], o: SHOP(5)},
          {s: 40.50, w: 7.40, y: [0.25, 2.95], o: SHOP(5)},
          ...safeBayRow(16.60, 48.00, 12, [R1, R2, R3], 12.25, {margin: 0.90, winW: 1.05, sashCols: 2}),
        ],
      },
      {
        s: [48.31, 52.94],
        bands: [[3.25, C.charcoal], [99, C.red]],
        wins: [
          {s: 50.62, w: 3.10, y: [0.25, 2.85], o: SHOP(2)},
          ...safeBayRow(48.31, 52.94, 2, [R1, R2], 12.00, {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
      {
        s: [52.94, 71.02],
        bands: [[3.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 61.50, w: 9.20, y: [0.25, 2.95], o: SHOP(6)},
          ...safeBayRow(53.00, 70.78, 7, [R1, R2, R3], 14.10, {margin: 0.85, winW: 1.05, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fp = frontOutFn(src, fPaardenstraat);
      drawGableTrimAt(tools, F, 50.62, 12.15, 3.80, 15.80, C.stone, true, fp(50.62));
      drawCorniceAt(tools, F, 53.05, 70.70, 13.60, 14.15, C.stone, 7, undefined, fp(61.80));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fAmstel, fRembrandtplein27, fBakkersstraat, fAmstelstraat, fCorner1985, fPaardenstraat],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
