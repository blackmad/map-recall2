import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './prinsengracht-821-843-footprints.json';
import {C, DOOR, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

function corniceO(b: BuildingTools, F: Front, s0: number, s1: number, y0: number, y1: number, o: number, col: string, consoles = 0, hoistS?: number) {
  const cx = (s0 + s1) / 2;
  const w = s1 - s0 - 0.08;
  const h = y1 - y0;
  slab(b, F.f, cx, y0, w, h * 0.48, 0.24, col, o);
  slab(b, F.f, cx, y0 + h * 0.48, w + 0.04, h * 0.52, 0.36, col, o);
  for (let i = 0; i < consoles; i++) {
    const cs = s0 + (w * (i + 0.5)) / consoles;
    slab(b, F.f, cs, y0 - 0.22, 0.16, 0.20, 0.24, col, o);
  }
  if (hoistS !== undefined) slab(b, F.f, hoistS, y1 - 0.16, 0.14, 0.16, 0.55, C.walnut, o);
}

function gableO(b: BuildingTools, F: Front, sg: number, yb: number, wg: number, yp: number, o: number, col: string) {
  const h = yp - yb;
  slab(b, F.f, sg, yb - 0.12, wg + 0.22, 0.22, 0.30, col, o);
  slab(b, F.f, sg - wg * 0.48, yb + 0.10, 0.22, h * 0.62, 0.24, col, o);
  slab(b, F.f, sg + wg * 0.48, yb + 0.10, 0.22, h * 0.62, 0.24, col, o);
  slab(b, F.f, sg, yp - 0.32, wg * 0.72, 0.32, 0.28, col, o);
  slab(b, F.f, sg, yp - 0.42, 0.14, 0.16, 0.55, C.walnut, o);
}

/**
 * Prinsengracht 821-843 canal row (12 contiguous panden anchored at BAG 0363100012171286).
 *
 * Read from rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/prinsengracht-821-843-brief.md & span crops:
 *  - Prinsengracht N canal front (53.41 m, W->E from #821 at s=0 to #843 at s=53.41):
 *     * #821 (pand 0, s 0..5.56): brown brick 3-bay with white shop/ground door & cornice;
 *     * #823 (pand 1, s 5.56..9.87): dark charcoal 2-bay with stone stoop portico & cornice;
 *     * #825 (pand 2, s 9.87..14.03): brown brick 2-bay with red door & sandstone neck gable;
 *     * #827 (pand 3, s 14.03..18.18): brown brick 2-bay with white shopframe & neck gable;
 *     * #829-#837 (pands 4-8, s 18.18..39.14): alternating brown (#829, #833, #835, #837) and charcoal (#831) 2-bay canal houses with stone stoops & sandstone scrolled neck gables;
 *     * #839 (pand 9, s 39.14..43.34): dark charcoal 2-bay with stone stoop, classical doorway & neck gable;
 *     * #841 (pand 10, s 43.34..48.37): dark charcoal 3-bay with continuous grey-blue stone ground floor & deep cornice;
 *     * #843 (pand 11, s 48.37..53.41): brown brick 3-bay with white shopbase & deep cornice.
 */
export function buildPrinsengracht821843(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fPrins: Front = {
    tag: 'w03-193',
    a: [-3.81, 6.92],
    b: [48.28, 18.72],
    n: norm2(-0.2208, 0.9753),
    ownEdge: true,
    segs: [
      {
        s: [0, 5.56],
        bands: [[0.12, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.15, w: 0.85, y: [0.15, 3.15], o: DOOR(C.dark)},
          {s: 3.45, w: 1.75, y: [0.40, 3.10], o: SHOP(2)},
          ...[1.15, 2.85, 4.45].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      {
        s: [5.56, 9.87],
        bands: [[0.12, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 6.42, w: 0.85, y: [0.15, 2.75], o: DOOR(C.dark)},
          {s: 8.75, w: 0.90, y: RG, o: SASH(2)},
          {s: 8.75, w: 0.90, y: R1, o: SASH(2)},
          {s: 8.75, w: 0.85, y: [7.15, 8.20], o: SASH(2)},
        ],
      },
      {
        s: [9.87, 14.03],
        bands: [[0.12, C.plinth], [99, C.brick]],
        wins: [
          {s: 10.95, w: 0.85, y: [0.15, 3.15], o: DOOR(C.red)},
          {s: 12.95, w: 0.95, y: RG, o: SASH(2)},
          ...[10.95, 12.95].flatMap(s => [R1, [7.20, 8.85] as [number, number]].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
          {s: 11.95, w: 0.85, y: [9.25, 10.65], o: DOOR(C.dark)},
        ],
      },
      {
        s: [14.03, 18.18],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 16.10, w: 2.35, y: [0.35, 3.05], o: SHOP(3)},
          ...[15.05, 17.15].flatMap(s => [R1, [7.25, 8.95] as [number, number]].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
          {s: 15.65, w: 0.85, y: [9.40, 10.75], o: SASH(1)},
        ],
      },
      {
        s: [18.18, 22.37],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 19.00, w: 0.85, y: [1.65, 3.90], o: DOOR(C.dark)},
          {s: 21.25, w: 0.95, y: RG, o: SASH(2)},
          {s: 21.25, w: 0.90, y: R1, o: SASH(2)},
          {s: 21.25, w: 0.85, y: [7.25, 8.75], o: SASH(2)},
          {s: 21.25, w: 0.80, y: [9.40, 10.75], o: SASH(1)},
        ],
      },
      {
        s: [22.37, 26.59],
        bands: [[0.12, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 23.45, w: 0.85, y: [0.15, 3.15], o: DOOR(C.dark)},
          {s: 25.45, w: 0.95, y: RG, o: SASH(2)},
          ...[23.45, 25.45].flatMap(s => [R1, [7.25, 8.85] as [number, number]].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
          {s: 24.48, w: 0.85, y: [9.40, 10.75], o: SASH(1)},
        ],
      },
      {
        s: [26.59, 34.96],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          ...[27.55, 34.20].map(s => ({s, w: 0.70, y: [1.35, 3.85] as [number, number], o: DOOR(C.dark)})),
          ...[29.45, 32.15].map(s => ({s, w: 0.95, y: RG, o: SASH(2)})),
          ...[29.45, 32.15].flatMap(s => [R1, [7.25, 8.80] as [number, number]].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
          ...[29.45, 32.15].map(s => ({s, w: 0.80, y: [9.40, 10.75] as [number, number], o: SASH(1)})),
        ],
      },
      {
        s: [34.96, 39.14],
        bands: [[0.12, C.plinth], [99, C.brick]],
        wins: [
          {s: 36.05, w: 0.85, y: [0.15, 3.15], o: DOOR(C.dark)},
          {s: 38.05, w: 0.95, y: RG, o: SASH(2)},
          ...[36.05, 38.05].flatMap(s => [R1, [7.25, 8.80] as [number, number]].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
          {s: 37.05, w: 0.85, y: [9.40, 10.75], o: SASH(1)},
        ],
      },
      {
        s: [39.14, 43.34],
        bands: [[1.20, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 42.38, w: 0.80, y: [1.35, 3.85], o: DOOR(C.dark)},
          {s: 40.35, w: 0.95, y: RG, o: SASH(2)},
          {s: 40.35, w: 0.90, y: R1, o: SASH(2)},
          {s: 40.35, w: 0.85, y: [7.20, 8.65], o: SASH(2)},
          {s: 40.45, w: 0.80, y: [9.40, 10.75], o: SASH(1)},
        ],
      },
      {
        s: [43.34, 48.37],
        bands: [[3.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 44.50, w: 0.90, y: [0.15, 3.10], o: DOOR(C.dark)},
          {s: 46.85, w: 1.95, y: [0.40, 3.10], o: SHOP(3)},
          ...[44.45, 45.85, 47.25].flatMap(s => [R1, [7.20, 8.85] as [number, number]].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      {
        s: [48.37, 53.41],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 52.25, w: 0.90, y: [0.15, 3.10], o: DOOR(C.dark)},
          {s: 49.95, w: 1.95, y: [0.40, 3.10], o: SHOP(3)},
          ...[49.45, 50.85, 52.25].flatMap(s => [R1, [7.15, 8.70] as [number, number]].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      const off = (F.f.origin[0] - fPrins.a[0]) * fPrins.n[0] + (F.f.origin[1] - fPrins.a[1]) * fPrins.n[1];
      const oAt = (d: number) => d - off - 0.08;
      // #821 cornice (d=-0.28)
      corniceO(tools, F, 0, 5.56, 11.25, 11.95, oAt(-0.28), C.stone, 3, 2.78);
      // #823 stoop & cornice (d=-0.38, stoop d=0.91)
      slab(tools, F.f, 6.42, 0, 1.45, 0.25, 0.22, C.stone, oAt(0.91));
      corniceO(tools, F, 7.63, 9.87, 8.20, 8.85, oAt(-0.38), C.stone, 2);
      // #825, #827, #829, #831, #833, #835, #837, #839 neck gables & cornices
      gableO(tools, F, 11.95, 9.05, 2.25, 12.15, oAt(-0.37), C.stone);
      gableO(tools, F, 15.65, 9.85, 2.25, 12.65, oAt(-0.28), C.stone);
      corniceO(tools, F, 20.18, 22.37, 8.95, 9.45, oAt(-0.33), C.stone, 1, 21.25);
      gableO(tools, F, 24.48, 9.35, 2.25, 12.15, oAt(-0.30), C.stone);
      corniceO(tools, F, 28.07, 30.77, 8.80, 9.25, oAt(-0.30), C.stone, 2, 29.42);
      corniceO(tools, F, 30.77, 33.49, 8.80, 9.25, oAt(-0.32), C.stone, 2, 32.13);
      gableO(tools, F, 37.05, 9.30, 2.25, 12.70, oAt(-0.29), C.stone);
      corniceO(tools, F, 39.13, 41.74, 8.65, 9.08, oAt(-0.26), C.stone, 2, 40.45);
      // #841 & #843 deep cornices
      corniceO(tools, F, 43.34, 48.37, 9.15, 9.85, oAt(-0.21), C.stone, 3, 45.85);
      corniceO(tools, F, 48.37, 53.41, 8.85, 9.55, oAt(-0.25), C.stone, 3, 50.89);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: RG, pitch: 2.6, w: 0.90, o: {...SASH(2), depth: 0.16}},
      {y: R1, pitch: 2.6, w: 0.90, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.6, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fPrins],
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
