import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './prinsengracht-808b-840-footprints.json';
import {
  bayRow,
  C,
  canalBays,
  defaultCanalZone,
  DOOR,
  drawCorniceAt,
  drawGableTrimAt,
  drawJulietRailAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  RIBBON,
  SASH,
  SHOP,
  shopBay,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Prinsengracht 808B-840 (12 pands):
 * - #840-#836 (p11-p9, RM 4682/4681/4680): 18th-c. brown brick neck-gable canal houses with raised stone stoops
 * - #830 (p8, 1984): twin brown brick apartment houses with cream portico ground, wide ribbon windows & attic strip
 * - #828 (p7): dark charcoal 4-storey house with bracketed cornice
 * - #826 (p6, RM 4679): warm brown brick 3-bay house with white cornice & sunken souterrain entry
 * - #822 (p5): 4-bay brown brick house with heavy bracketed white cornice & hoist
 * - #820 (p4): red brick 2-bay house with sandstone bands & neck gable
 * - #818-#816 (p3-p2, RM 4675/4674): brown & charcoal 3-bay canal houses with white cornices & hotel shopfront
 * - #814 (p1, 1989): pale stone-grey apartment house with central recessed loggia bay & deep cornice
 * - #808B-812 (p0, Hotel Prinsenhof): charcoal 3-bay over cream stone base & stoop; plus Utrechtsestraat 123-125 wrap (Zwartjes van 1883).
 */
export function buildPrinsengracht808b840(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const RG_STOOP: [number, number] = [1.40, 3.85];
  const RG_ST: [number, number] = [0.40, 2.85];

  const fPrinsen: Front = {
    tag: 'w04-343',
    a: [79.57, -37.41],
    b: [5.16, -15.71],
    n: norm2(-0.280, -0.960),
    ownEdge: true,
    segs: [
      // #840 (p11, s 0..5.14, step=12.57, yt=16.65)
      {
        s: [0, 5.14],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: canalBays(0, 5.14, 1.55, [RG_STOOP, R1, R2, [12.35, 13.75]], {
          doorIdx: 0,
          yGroundDoor: [1.35, 3.85],
          sashCols: 2,
          winW: 0.92,
        }),
      },
      // #838 (p10, s 5.14..10.28, step=12.29, yt=16.46)
      {
        s: [5.14, 10.28],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: canalBays(5.14, 10.28, 1.55, [RG_STOOP, R1, R2, [12.35, 13.75]], {
          doorIdx: 2,
          yGroundDoor: [1.35, 3.85],
          sashCols: 2,
          winW: 0.92,
        }),
      },
      // #836 (p9, s 10.28..15.46, step=12.42, yt=16.39)
      {
        s: [10.28, 15.46],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: canalBays(10.28, 15.46, 1.55, [RG_STOOP, R1, R2, [12.35, 13.75]], {
          doorIdx: 2,
          yGroundDoor: [1.35, 3.85],
          sashCols: 2,
          winW: 0.92,
        }),
      },
      // #830 (p8, s 15.46..29.06, yt=16.17): twin 1984 brown-brick apartment houses
      {
        s: [15.46, 29.06],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 19.00, w: 4.50, y: [0.35, 2.75], o: SHOP(3)},
          {s: 22.45, w: 1.45, y: [0.15, 2.95], o: DOOR(C.dark)},
          {s: 26.20, w: 3.40, y: [0.35, 2.75], o: SHOP(2)},
          ...[17.55, 20.65, 24.15, 27.35].flatMap(s => [
            {s, w: 1.55, y: [4.25, 6.55] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.55, y: [7.45, 9.65] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.55, y: [10.45, 12.65] as [number, number], o: RIBBON(2, 1)},
          ]),
          {s: 19.10, w: 5.20, y: [13.55, 15.25], o: RIBBON(4, 1)},
          {s: 25.75, w: 5.20, y: [13.55, 15.25], o: RIBBON(4, 1)},
        ],
      },
      // #828 (p7, s 29.06..32.40, step=14.55, yt=16.82)
      {
        s: [29.06, 32.40],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: bayRow(29.06, 32.40, 2, [RG_STOOP, R1, R2, R3], {
          doorIdx: 0,
          yGroundDoor: [1.35, 3.85],
          winW: 0.90,
        }),
      },
      // #826 (p6, s 32.40..39.54, yt=14.29): warm brown brick 3-bay house
      {
        s: [32.40, 39.54],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: bayRow(33.15, 39.54, 3, [RG_ST, R1, R2, [10.25, 12.15]], {
          doorIdx: 0,
          yGroundDoor: [0.20, 2.85],
          winW: 1.15,
        }),
      },
      // #822 (p5, s 39.54..48.48, step=14.65, yt=18.42)
      {
        s: [39.54, 48.48],
        bands: [[3.45, C.plinth], [99, C.brick]],
        wins: bayRow(39.54, 48.48, 4, [RG_ST, R1, R2, R3], {
          doorIdx: 3,
          yGroundDoor: [0.30, 3.00],
          winW: 1.05,
        }),
      },
      // #820 (p4, s 48.48..53.30, step=13.00, yt=16.86): red brick with sandstone bands
      {
        s: [48.48, 53.30],
        bands: [[3.25, C.stone], [99, C.red]],
        wins: bayRow(48.48, 53.30, 2, [RG_ST, R1, R2], {
          doorIdx: 1,
          yGroundDoor: [0.20, 2.85],
          winW: 1.15,
        }),
      },
      // #818 (p3, s 53.30..57.99, yt=13.00)
      {
        s: [53.30, 57.99],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: bayRow(53.30, 57.99, 3, [RG_ST, R1, R2], {
          doorIdx: 2,
          yGroundDoor: [0.20, 2.85],
          winW: 0.92,
        }),
      },
      // #816 (p2, s 57.99..62.68, yt=12.72): dark charcoal with white shop/hotel base
      {
        s: [57.99, 62.68],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: shopBay(57.99, 62.68, [R1, R2], {
          nUpper: 2,
          shopY: [0.25, 2.95],
          shopCols: 3,
          winW: 1.05,
        }),
      },
      // #814 (p1, s 62.68..70.72, yt=17.33): pale stone-grey 1989 apartments with central loggia
      {
        s: [62.68, 70.72],
        bands: [[3.65, C.stone], [99, C.plinth]],
        wins: [
          {s: 64.95, w: 1.55, y: [0.35, 3.15], o: SHOP(2)},
          {s: 67.06, w: 1.45, y: [0.15, 3.15], o: DOOR(C.dark)},
          {s: 69.15, w: 1.55, y: [0.35, 3.15], o: SHOP(2)},
          ...[64.95, 69.15].flatMap(s => [
            {s, w: 1.45, y: [4.25, 6.75] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.45, y: [7.45, 9.85] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.45, y: [10.45, 12.75] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.45, y: [13.45, 15.55] as [number, number], o: RIBBON(2, 1)},
          ]),
          ...[4.25, 7.45, 10.45, 13.45].map(y0 => ({
            s: 67.06,
            w: 1.50,
            y: [y0, y0 + 2.10] as [number, number],
            o: DOOR(C.dark),
          })),
        ],
      },
      // #808B-812 (p0, s 70.72..77.51, yt=15.37): Hotel Prinsenhof
      {
        s: [70.72, 77.51],
        bands: [[3.85, C.stone], [99, C.charcoal]],
        wins: bayRow(70.72, 77.51, 3, [RG_STOOP, R1, R2, [10.45, 12.25]], {
          doorIdx: 0,
          yGroundDoor: [1.35, 3.85],
          winW: 1.05,
        }),
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fPrinsen);
      // #840, #838, #836 stoops + sandstone neck gables
      drawStoopAt(tools, F, 1.30, 1.9, 1.20, 1.25, true, fl(1.30));
      drawGableTrimAt(tools, F, 2.57, 12.45, 3.80, 16.35, C.stone, true, fl(2.57));
      drawStoopAt(tools, F, 8.95, 2.2, 1.25, 1.30, true, fl(8.95));
      drawGableTrimAt(tools, F, 7.71, 12.30, 3.80, 16.25, C.stone, true, fl(7.71));
      drawStoopAt(tools, F, 13.85, 1.9, 1.20, 1.25, true, fl(13.85));
      drawGableTrimAt(tools, F, 12.87, 12.35, 3.80, 16.20, C.stone, true, fl(12.87));
      // #830 projecting roof eaves & twin hoist beams
      drawCorniceAt(tools, F, 15.95, 22.10, 15.45, 16.05, C.stone, 0, 19.10, fl(19.10));
      drawCorniceAt(tools, F, 22.70, 29.00, 15.45, 16.05, C.stone, 0, 25.75, fl(25.75));
      // #828 cornice
      drawCorniceAt(tools, F, 29.10, 32.35, 13.85, 14.45, C.stone, 2, undefined, fl(30.73));
      // #826, #822 bracketed cornices + hoist
      drawCorniceAt(tools, F, 33.20, 39.48, 13.35, 14.15, C.stone, 4, 36.35, fl(36.35));
      drawCorniceAt(tools, F, 39.60, 48.42, 13.85, 14.65, C.stone, 6, 44.01, fl(44.01));
      // #820 sandstone speklagen & neck gable
      drawSpeklagenAt(tools, F, 48.55, 53.20, [4.20, 6.80, 7.50, 9.80], C.stone, fl(50.89));
      drawGableTrimAt(tools, F, 50.89, 10.60, 3.60, 14.45, C.stone, true, fl(50.89));
      // #818, #816 cornices + hoist
      drawCorniceAt(tools, F, 53.35, 57.92, 12.15, 12.90, C.stone, 3, 55.65, fl(55.65));
      drawCorniceAt(tools, F, 58.05, 62.60, 11.95, 12.65, C.stone, 3, 60.33, fl(60.33));
      // #814 central loggia deck slabs & deep top cornice
      for (const yB of [3.95, 7.15, 10.15, 13.15]) {
        slab(tools, F.f, 67.06, yB, 1.90, 0.22, 0.28, C.stone, fl(67.06) - 0.08);
      }
      drawCorniceAt(tools, F, 63.45, 70.65, 16.05, 17.10, C.stone, 4, undefined, fl(67.06));
      // #808B stoop + cornice
      drawStoopAt(tools, F, 72.10, 2.1, 1.25, 1.35, true, fl(72.10));
      drawCorniceAt(tools, F, 70.80, 77.45, 13.55, 14.35, C.stone, 4, undefined, fl(74.11));
    },
  };

  // Utrechtsestraat 123-125 west facade (p0 wrap: Zwartjes van 1883)
  const fUtrecht123: Front = {
    tag: 'w01-257',
    a: [-12.17, -3.36],
    b: [-8.43, 12.55],
    n: norm2(-0.9734, 0.2291),
    ownEdge: true,
    segs: [
      {
        s: [0, 5.40],
        bands: [[3.55, C.walnut], [99, C.brick]],
        wins: shopBay(0, 5.40, [R1, R2, R3], {nUpper: 2, shopY: [0.25, 3.00], shopCols: 2, winW: 1.10}),
      },
      {
        s: [5.40, 11.60],
        bands: [[5.25, C.walnut], [99, C.red]],
        wins: [
          {s: 9.00, w: 3.60, y: [0.30, 3.00], o: SHOP(3)},
          {s: 9.00, w: 3.40, y: [3.40, 5.05], o: RIBBON(3, 1)},
          ...[7.35, 9.00, 10.65].flatMap(s => [
            {s, w: 1.05, y: [6.15, 8.65] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [9.55, 11.75] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [12.35, 13.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        s: [11.60, 16.34],
        bands: [[3.45, C.walnut], [99, C.brick]],
        wins: shopBay(12.00, 16.34, [R1, R2], {nUpper: 2, shopY: [0.25, 3.00], shopCols: 2, winW: 1.05}),
      },
    ],
    extra: (tools, F) => {
      drawCorniceAt(tools, F, 0.10, 5.30, 14.65, 15.35, C.stone, 3);
      drawPortalAt(tools, F, 9.00, 3.30, 5.20, 4.10, C.stone);
      drawBalconyAtProxy(tools, F, 9.00, 5.30, 2.20);
      drawCorniceAt(tools, F, 6.45, 11.55, 14.85, 15.65, C.stone, 4);
      drawCorniceAt(tools, F, 12.05, 16.25, 12.15, 12.75, C.stone, 2);
      drawJulietRailAt(tools, F, 9.00, 6.20, 2.20, C.charcoal);
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fPrinsen, fUtrecht123],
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

function drawBalconyAtProxy(tools: BuildingTools, F: {f: Parameters<typeof slab>[1]}, s: number, y: number, w: number) {
  slab(tools, F.f, s, y, w, 0.18, 0.65, C.stone, -0.08);
  slab(tools, F.f, s, y + 0.18, w - 0.08, 0.72, 0.08, C.charcoal, 0.48);
}
