import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './kerkstraat-2-22-footprints.json';
import {C, DOOR, drawCornice, isBlockedAlongWall, norm2, prepareEnsembleShell, RIBBON, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Kerkstraat 2-22 (8 panden, 1804-2014):
 * Continuous 1900-1904 brown brick carriage-house & workshop terrace + 1976 infill (#20-22).
 */
export function buildKerkstraat222(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Kerkstraat 22-4 (NE, deg=46, L=63.33): p=7 (#20-22) .. p=1 (#4)
  const fKerk: Front = {
    tag: 'w01-46',
    a: [48.20, 45.92],
    b: [4.08, 0.49],
    n: norm2(0.7175, -0.6966),
    ownEdge: true,
    segs: [
      {
        // #20-22 (p=7, s=0..19.25, yt=11.26): 1976 brick 6-bay apartment facade
        s: [0, 19.25],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 3.10, w: 1.05, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 9.60, w: 1.05, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 16.10, w: 1.05, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...[1.35, 5.25, 7.65, 11.75, 14.15, 17.95].map(s => ({s, w: 1.55, y: [0.85, 2.95] as [number, number], o: SASH(2)})),
          ...[1.55, 4.75, 7.95, 11.15, 14.35, 17.55].flatMap(s => [
            {s, w: 1.65, y: [3.85, 6.25] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.65, y: [7.15, 9.55] as [number, number], o: RIBBON(2, 1)},
          ]),
        ],
      },
      {
        // #18 (p=6, s=19.24..25.54, yt=15.80): tall 4-storey brown brick with stone carriage surround
        s: [19.24, 25.54],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 21.15, w: 2.35, y: [0.20, 3.05], o: DOOR(C.dark)},
          {s: 24.15, w: 0.90, y: [0.20, 2.95], o: DOOR(C.dark)},
          ...[20.85, 23.95].flatMap(s => [
            {s, w: 1.45, y: [4.35, 7.15] as [number, number], o: SASH(2)},
            {s, w: 1.40, y: [8.15, 10.75] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [11.75, 14.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #16, #14, #12, #6-10 (p=5..2, s=25.54..57.03, yt~12.6..12.9): unified 3-storey workshop/carriage terrace
      ...[
        {s0: 25.54, s1: 31.84, bandY: 3.55, upperWide: false},
        {s0: 31.84, s1: 38.14, bandY: 3.55, upperWide: true},
        {s0: 38.14, s1: 44.44, bandY: 3.55, upperWide: false},
        {s0: 44.43, s1: 50.73, bandY: 3.55, upperWide: true},
        {s0: 50.73, s1: 57.03, bandY: 3.55, upperWide: false},
      ].map(h => {
        const w = h.s1 - h.s0, c = (h.s0 + h.s1) / 2;
        return {
          s: [h.s0, h.s1] as [number, number],
          bands: [[h.bandY, C.stone], [99, C.brick]] as [number, typeof C.brick][],
          wins: [
            {s: c, w: 2.45, y: [0.20, 3.05] as [number, number], o: DOOR(C.dark)},
            {s: h.s0 + 0.90, w: 0.80, y: [0.20, 2.95] as [number, number], o: DOOR(C.dark)},
            {s: h.s1 - 0.90, w: 0.80, y: [0.20, 2.95] as [number, number], o: SHOP(1)},
            ...(h.upperWide
              ? [
                  {s: c, w: 4.10, y: [4.35, 7.15] as [number, number], o: RIBBON(4, 1)},
                  {s: c, w: 3.60, y: [8.15, 10.65] as [number, number], o: RIBBON(3, 1)},
                ]
              : [
                  ...[h.s0 + 0.28 * w, h.s0 + 0.72 * w].flatMap(s => [
                    {s, w: 1.45, y: [4.35, 7.15] as [number, number], o: SASH(2)},
                    {s, w: 1.40, y: [8.15, 10.65] as [number, number], o: SASH(2)},
                  ]),
                ]),
          ],
        };
      }),
      {
        // #4 (p=1, s=57.03..63.33, yt=12.50): white wooden pui & curved brown brick upper
        s: [57.03, 63.33],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 58.15, w: 0.90, y: [0.25, 2.95], o: DOOR(C.dark)},
          {s: 60.85, w: 2.80, y: [0.35, 2.95], o: SHOP(3)},
          ...[58.45, 61.55].flatMap(s => [
            {s, w: 1.55, y: [4.35, 7.15] as [number, number], o: SASH(2)},
            {s, w: 1.50, y: [8.15, 10.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 19.25, 10.75, 11.25, C.stone, 10);
      drawCornice(tools, F, 19.24, 25.54, 15.10, 15.75, C.stone, 5, 22.35);
      for (const s0 of [25.54, 31.84, 38.14, 44.43, 50.73, 57.03]) {
        slab(tools, F.f, s0 + 3.15, 3.60, 5.90, 0.25, 0.18, C.stone);
        if (s0 === 31.84 || s0 === 44.43) slab(tools, F.f, s0 + 3.15, 8.15, 2.60, 0.55, 0.14, C.dark);
        drawCornice(tools, F, s0, s0 + 6.30, 11.95, 12.55, C.stone, 4);
      }
    },
  };

  // Kerkstraat 2 side/Leidsegracht corner (NW, deg=315, L=9.06): p=0 (#2)
  const fTwo: Front = {
    tag: 'w05-316',
    a: [1.08, -3.47],
    b: [-5.30, 2.96],
    n: norm2(-0.7096, -0.7046),
    ownEdge: true,
    segs: [{
      s: [0, 9.06],
      bands: [[3.45, C.stone], [99, C.charcoal]],
      wins: [
        {s: 1.55, w: 1.05, y: [0.25, 2.95], o: DOOR(C.dark)},
        ...[4.35, 7.25].map(s => ({s, w: 1.95, y: [0.35, 3.05] as [number, number], o: SHOP(2)})),
        ...[1.85, 4.55, 7.25].flatMap(s => [
          {s, w: 1.35, y: [4.25, 6.95] as [number, number], o: SASH(2)},
          {s, w: 1.30, y: [7.85, 10.15] as [number, number], o: SASH(2)},
        ]),
      ],
    }],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 9.06, 10.35, 10.90, C.stone, 5);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || w.yb > 0.5 || w.len < 2.8 || w.yt < 5.0;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: [0.8, 3.2], pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}},
      {y: [4.2, 6.8], pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.2) rows.push({y: [7.8, 9.8], pitch: 2.8, w: 0.95, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fKerk, fTwo],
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
