import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './prinsengracht-853-915-footprints.json';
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
 * Prinsengracht 853-915 canal row (11 contiguous panden anchored at BAG 0363100012176065,
 * including the monumental 1695 Deutzenhofje at #855-899).
 *
 * Read from rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/prinsengracht-853-915-brief.md & span crops:
 *  - Prinsengracht N canal front (71.16 m, W->E from #853 at s=0 to #915 at s=71.16):
 *     * #853 (pand 0, s 0..6.31): brown brick 3-bay with grey stone ground base, dark louvered shutters & white cornice;
 *     * #855 (pand 1, s 6.31..17.40): 5-bay brown brick wing of Deutzenhofje with central classical doorway portico & cornice;
 *     * #857-897 (pand 2, s 17.40..26.76): monumental carved sandstone Deutzenhofje gatehouse with Corinthian pilasters, arched fanlight & cartouche crest;
 *     * #899 (pand 3, s 26.76..37.84): 5-bay brown brick wing of Deutzenhofje with classical doorway portico & cornice;
 *     * #901-#905 (pands 4-6, s 37.84..50.39): matching trio of 1756 brown brick 3-bay canal houses over grey souterrains with stone stoops & sandstone scrolled neck gables;
 *     * #907-#909 (pands 7-8, s 50.39..58.70): dark charcoal 3-bay house with white double-arched ground arcade, balcony & dentil cornice;
 *     * #911-915 (pands 9-10, s 58.70..71.16): wide red-brown brick Neo-Renaissance apartment house with twin hooded stone doorways, arched lintels & corbelled eaves frieze.
 */
export function buildPrinsengracht853915(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fPrins: Front = {
    tag: 'w05-192',
    a: [-4.60, 6.67],
    b: [64.67, 22.97],
    n: norm2(-0.2291, 0.9734),
    ownEdge: true,
    segs: [
      {
        s: [0, 6.31],
        bands: [[3.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.25, w: 0.90, y: [0.15, 3.10], o: DOOR(C.dark)},
          ...[3.25, 5.05].map(s => ({s, w: 1.00, y: [0.65, 3.05] as [number, number], o: SASH(2)})),
          ...[1.25, 3.25, 5.05].flatMap(s => [R1, [7.20, 8.85] as [number, number]].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      {
        s: [6.31, 17.40],
        bands: [[0.12, C.plinth], [99, C.brick]],
        wins: [
          {s: 12.14, w: 1.05, y: [0.15, 3.20], o: DOOR(C.dark)},
          ...[8.05, 10.15, 14.15, 16.15].map(s => ({s, w: 0.95, y: RG, o: SASH(2)})),
          ...[8.05, 10.15, 14.15, 16.15].flatMap(s => [R1, [7.15, 8.75] as [number, number]].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
          {s: 12.14, w: 0.95, y: R1, o: SASH(2)},
        ],
      },
      {
        s: [17.40, 26.76],
        bands: [[0.12, C.plinth], [99, C.brick]],
        wins: [
          {s: 22.80, w: 1.65, y: [0.15, 3.55], o: DOOR(C.dark)},
          ...[19.15, 25.60].flatMap(s => [RG, R1, [7.10, 8.65] as [number, number]].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
          {s: 22.80, w: 1.05, y: [4.65, 6.75], o: SASH(2)},
          {s: 22.80, w: 1.05, y: [7.65, 9.65], o: SASH(2)},
        ],
      },
      {
        s: [26.76, 37.84],
        bands: [[0.12, C.plinth], [99, C.brick]],
        wins: [
          {s: 32.03, w: 1.05, y: [0.15, 3.20], o: DOOR(C.dark)},
          ...[28.15, 30.15, 34.15, 36.25].map(s => ({s, w: 0.95, y: RG, o: SASH(2)})),
          ...[28.15, 30.15, 34.15, 36.25].flatMap(s => [R1, [7.15, 8.75] as [number, number]].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
          {s: 32.03, w: 0.95, y: R1, o: SASH(2)},
        ],
      },
      {
        s: [37.84, 50.39],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          ...[38.60, 44.85, 46.98].map(s => ({s, w: 0.90, y: [1.35, 3.85] as [number, number], o: DOOR(C.dark)})),
          ...[40.65, 43.25, 48.95].map(s => ({s, w: 0.95, y: RG, o: SASH(2)})),
          ...[40.65, 43.25, 45.25, 48.95].flatMap(s => [R1, [7.25, 8.85] as [number, number]].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
          ...[40.75, 44.25, 48.95].map(s => ({s, w: 0.80, y: [9.55, 11.15] as [number, number], o: DOOR(C.dark)})),
        ],
      },
      {
        s: [50.39, 58.70],
        bands: [[3.45, C.stone], [99, C.charcoal]],
        wins: [
          {s: 52.75, w: 1.95, y: [0.25, 3.10], o: SHOP(3)},
          {s: 56.55, w: 1.95, y: [0.25, 3.10], o: DOOR(C.dark)},
          ...[52.85, 55.55, 57.55].flatMap(s => [R1, R2].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      {
        s: [58.70, 71.16],
        bands: [[0.12, C.plinth], [99, C.red]],
        wins: [
          ...[59.75, 69.85].map(s => ({s, w: 1.05, y: [0.15, 3.30] as [number, number], o: DOOR(C.dark)})),
          ...[62.25, 64.95, 67.45].map(s => ({s, w: 1.15, y: RG, o: SASH(2)})),
          ...[59.75, 62.25, 64.95, 67.45, 69.85].flatMap(s => [R1, R2, [9.95, 11.55] as [number, number]].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      const off = (F.f.origin[0] - fPrins.a[0]) * fPrins.n[0] + (F.f.origin[1] - fPrins.a[1]) * fPrins.n[1];
      const oAt = (d: number) => d - off - 0.08;
      // #853 shutters & cornice (d=-0.02)
      for (const s of [1.25, 3.25, 5.05]) {
        slab(tools, F.f, s - 0.70, R1[0], 0.22, R1[1] - R1[0], 0.16, C.walnut, oAt(-0.02));
        slab(tools, F.f, s + 0.70, R1[0], 0.22, R1[1] - R1[0], 0.16, C.walnut, oAt(-0.02));
      }
      corniceO(tools, F, 0, 6.31, 9.00, 9.65, oAt(-0.02), C.stone, 3);
      // #855 classical doorway surround (portico p=1 d=1.17) + wing cornice (d=-0.09)
      slab(tools, F.f, 12.14, 3.40, 1.55, 0.42, 0.28, C.stone, oAt(1.17));
      corniceO(tools, F, 6.87, 11.28, 8.95, 9.55, oAt(-0.09), C.stone, 3);
      corniceO(tools, F, 13.00, 17.40, 8.95, 9.55, oAt(-0.09), C.stone, 3);
      // #857-897 Monumental Deutzenhofje gatehouse sandstone portico (d=0.04)
      slab(tools, F.f, 21.65, 0.0, 0.45, 8.60, 0.34, C.stone, oAt(0.04));
      slab(tools, F.f, 23.95, 0.0, 0.45, 8.60, 0.34, C.stone, oAt(0.04));
      slab(tools, F.f, 22.80, 3.65, 2.85, 0.55, 0.38, C.stone, oAt(0.04));
      slab(tools, F.f, 22.80, 9.85, 3.20, 1.35, 0.38, C.stone, oAt(0.04));
      corniceO(tools, F, 17.40, 21.10, 8.60, 9.15, oAt(0.06), C.stone, 2);
      corniceO(tools, F, 24.53, 26.76, 8.60, 9.15, oAt(0.03), C.stone, 1);
      // #899 doorway surround (d=1.04) + wing cornices (d=-0.13)
      slab(tools, F.f, 32.03, 3.40, 1.55, 0.42, 0.28, C.stone, oAt(1.04));
      corniceO(tools, F, 26.76, 31.17, 8.85, 9.45, oAt(-0.13), C.stone, 3);
      corniceO(tools, F, 32.89, 37.84, 8.85, 9.45, oAt(-0.13), C.stone, 3);
      // #901-#905 matching trio scrolled neck gables (main walls d=-0.20, -0.26, -0.33)
      gableO(tools, F, 40.75, 9.40, 2.25, 12.65, oAt(-0.20), C.stone);
      gableO(tools, F, 44.25, 9.25, 2.25, 12.50, oAt(-0.26), C.stone);
      gableO(tools, F, 48.95, 9.35, 2.25, 12.60, oAt(-0.33), C.stone);
      // #907-#909 balcony rail & dentil cornice (d=-0.38)
      slab(tools, F.f, 56.55, 3.55, 2.25, 0.65, 0.26, C.walnut, oAt(-0.38));
      corniceO(tools, F, 51.41, 58.70, 10.70, 11.40, oAt(-0.38), C.stone, 4, 54.53);
      // #911-915 twin hooded stone doorways & corbelled eaves frieze (d=-0.40)
      slab(tools, F.f, 59.75, 3.35, 1.45, 0.48, 0.30, C.stone, oAt(-0.40));
      slab(tools, F.f, 69.85, 3.35, 1.45, 0.48, 0.30, C.stone, oAt(-0.40));
      corniceO(tools, F, 58.70, 71.16, 11.80, 12.55, oAt(-0.40), C.stone, 8);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w, 4.5, 3.0) || w.yb > 0.5;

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
