import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './kerkstraat-257-279-footprints.json';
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
  if (hoistS !== undefined) slab(b, F.f, hoistS, y1 - 0.16, 0.14, 0.16, 0.58, C.walnut, o);
}

function stoopO(b: BuildingTools, F: Front, s: number, o: number, w = 1.90, h = 1.15, d = 1.25) {
  slab(b, F.f, s, 0, w, h * 0.85, d, C.plinth, o);
  slab(b, F.f, s, h * 0.85, w + 0.10, 0.14, d + 0.08, C.stone, o);
  slab(b, F.f, s - w * 0.44, h, 0.06, 0.78, d, C.dark, o);
  slab(b, F.f, s + w * 0.44, h, 0.06, 0.78, d, C.dark, o);
}

/**
 * Kerkstraat 257-279 street row (11 contiguous panden anchored at BAG 0363100012180086).
 *
 * Read from rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/kerkstraat-257-279-brief.md & span crops:
 *  - Kerkstraat N street front (89.33 m, W->E from #257 at s=0 to #279 at s=89.33):
 *     * #257 (pand 0, s 0..14.92): 1910 brown brick 5-bay over arched ground base, cream diamond frieze bands, central stepped gable & arched loft doorway;
 *     * #259 (pand 1, s 14.92..29.79): 1906 brown brick 5-bay, central rusticated cream stone portico, twin/triple arched carriage doors, upper louvered shutters;
 *     * #261 (pand 2, s 29.79..44.64): 4-storey red-brown brick 5-bay with arched twin carriage doors, cornice & central dormer;
 *     * #263-#267 (pands 3-5, s 44.64..59.57): matching trio of 1837 brown brick 2-bay houses with stone stoops, white attic colonnade & wrought-iron Juliet rails;
 *     * #269 (pand 6, s 59.57..63.78): low 3-storey brown 2-bay with stone stoop, diamond transom door & cornice;
 *     * #271 (pand 7, s 63.78..70.26): brown brick 3-bay with white shopframe ground floor, dentil cornice & hoist;
 *     * #273 (pand 8, s 70.26..74.45): cream stuccoed 2-bay warehouse/garage with bright red carriage door & upper loft shutters;
 *     * #275-277 (pand 9, s 74.45..83.33): tall 4-storey red-brown brick 3-bay with white shopbase & deep cornice;
 *     * #279 (pand 10, s 83.33..89.33): 4-storey brown brick 3-bay with white ground fascia & cornice.
 */
export function buildKerkstraat257279(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fKerk: Front = {
    tag: 'w01-193',
    a: [-9.71, 7.37],
    b: [77.52, 26.62],
    n: norm2(-0.2155, 0.9765),
    ownEdge: true,
    segs: [
      {
        s: [0, 14.92],
        bands: [[0.12, C.plinth], [99, C.brick]],
        wins: [
          ...[1.75, 4.52, 10.65, 13.05].map(s => ({s, w: 1.00, y: [0.40, 3.05] as [number, number], o: SASH(2)})),
          {s: 6.32, w: 1.15, y: [0.15, 3.15], o: DOOR(C.dark)},
          {s: 8.15, w: 1.15, y: [0.15, 3.15], o: DOOR(C.dark)},
          ...[1.75, 4.52, 6.32, 8.60, 10.65, 13.05].flatMap(s => [R1, [7.25, 9.05] as [number, number]].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
          {s: 5.30, w: 1.15, y: [9.80, 12.15], o: DOOR(C.dark)},
        ],
      },
      {
        s: [14.92, 29.79],
        bands: [[0.12, C.plinth], [99, C.brick]],
        wins: [
          ...[16.65, 19.35, 25.30, 28.00].map(s => ({s, w: 1.15, y: [0.45, 3.20] as [number, number], o: SHOP(2)})),
          {s: 22.35, w: 1.75, y: [0.15, 3.30], o: DOOR(C.dark)},
          ...[16.65, 19.35, 22.35, 25.30, 28.00].flatMap(s => [R1, R2].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
      {
        s: [29.79, 44.64],
        bands: [[0.12, C.plinth], [99, C.red]],
        wins: [
          ...[31.70, 34.45, 40.15, 42.90].map(s => ({s, w: 1.15, y: [0.40, 3.15] as [number, number], o: SHOP(2)})),
          {s: 37.25, w: 1.85, y: [0.15, 3.25], o: DOOR(C.dark)},
          ...[31.70, 34.45, 37.25, 40.15, 42.90].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.00, y, o: SASH(2)}))),
        ],
      },
      {
        s: [44.64, 59.57],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          ...[45.75, 53.45, 55.70].map(s => ({s, w: 0.90, y: [1.35, 3.85] as [number, number], o: DOOR(C.dark)})),
          ...[48.20, 50.85, 58.25].map(s => ({s, w: 0.95, y: RG, o: SASH(2)})),
          ...[45.75, 48.20, 50.85, 53.45, 55.70, 58.25].flatMap(s => [[0.15, 1.05] as [number, number], R1, R2].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
      {
        s: [59.57, 63.78],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 62.65, w: 0.85, y: [1.30, 3.85], o: DOOR(C.dark)},
          {s: 60.75, w: 0.90, y: RG, o: SASH(2)},
          ...[60.75, 62.65].flatMap(s => [[0.15, 1.00] as [number, number], R1, [7.25, 8.85] as [number, number]].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      {
        s: [63.78, 70.26],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 65.00, w: 1.05, y: [0.15, 3.10], o: DOOR(C.dark)},
          {s: 67.10, w: 1.80, y: [0.45, 3.10], o: SHOP(3)},
          {s: 69.10, w: 0.95, y: [0.15, 3.10], o: DOOR(C.dark)},
          ...[65.00, 67.10, 69.10].flatMap(s => [R1, R2].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      {
        s: [70.26, 74.45],
        bands: [[99, C.stone]],
        wins: [
          {s: 72.35, w: 1.80, y: [0.15, 3.30], o: DOOR(C.red)},
          {s: 72.35, w: 1.25, y: [4.15, 6.45], o: DOOR(C.red)},
        ],
      },
      {
        s: [74.45, 83.33],
        bands: [[3.45, C.stone], [99, C.red]],
        wins: [
          {s: 76.00, w: 1.05, y: [0.15, 3.15], o: DOOR(C.dark)},
          ...[78.90, 81.80].map(s => ({s, w: 1.80, y: [0.45, 3.15] as [number, number], o: SHOP(3)})),
          ...[75.95, 78.90, 81.80].flatMap(s => [R1, R2].map(y => ({s, w: 1.00, y, o: SASH(2)}))),
          ...[78.90, 81.80].flatMap(s => [R3, [12.40, 14.35] as [number, number]].map(y => ({s, w: 1.00, y, o: SASH(2)}))),
        ],
      },
      {
        s: [83.33, 89.33],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 84.55, w: 1.00, y: [0.15, 3.10], o: DOOR(C.dark)},
          {s: 87.35, w: 2.15, y: [0.45, 3.10], o: SHOP(3)},
          ...[84.55, 86.35, 88.15].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      const off = (F.f.origin[0] - fKerk.a[0]) * fKerk.n[0] + (F.f.origin[1] - fKerk.a[1]) * fKerk.n[1];
      const oAt = (d: number) => d - off - 0.08;
      // #257 stone frieze bands + stepped loft gable (main wall at d=-0.39)
      slab(tools, F.f, 7.46, 3.35, 14.70, 0.34, 0.18, C.stone, oAt(-0.39));
      slab(tools, F.f, 7.46, 8.95, 14.70, 0.32, 0.18, C.stone, oAt(-0.39));
      slab(tools, F.f, 5.30, 9.45, 3.20, 1.35, 0.24, C.brick, oAt(-0.39));
      slab(tools, F.f, 5.30, 10.80, 2.30, 1.15, 0.24, C.brick, oAt(-0.39));
      slab(tools, F.f, 5.30, 11.95, 1.45, 0.85, 0.24, C.stone, oAt(-0.39));
      // #259 central cream rusticated portico & upper shutters (d=-0.23)
      slab(tools, F.f, 22.35, 3.45, 4.40, 0.42, 0.32, C.stone, oAt(-0.23));
      slab(tools, F.f, 20.45, 0.0, 0.42, 3.45, 0.26, C.stone, oAt(-0.23));
      slab(tools, F.f, 24.25, 0.0, 0.42, 3.45, 0.26, C.stone, oAt(-0.23));
      corniceO(tools, F, 14.92, 29.79, 10.30, 10.95, oAt(-0.23), C.stone, 5, 22.35);
      // #261 deep cornice & attic dormer (d=-0.06)
      corniceO(tools, F, 29.79, 44.19, 12.65, 13.45, oAt(-0.06), C.stone, 5, 37.25);
      // #263-#267 stoops, attic colonnade pilasters & Juliet rails (d=0.05)
      stoopO(tools, F, 45.75, oAt(0.00));
      stoopO(tools, F, 53.45, oAt(0.08));
      stoopO(tools, F, 55.70, oAt(0.08));
      for (const [s, d] of [[44.85, 0], [47.00, 0], [49.55, 0.05], [52.10, 0.08], [54.60, 0.08], [57.00, 0.07], [59.35, 0.07]] as const) {
        slab(tools, F.f, s, 9.55, 0.24, 1.15, 0.20, C.stone, oAt(d));
      }
      corniceO(tools, F, 44.64, 59.57, 10.75, 11.30, oAt(0.05), C.stone, 6);
      // #269 stoop & cornice (d=0.07)
      stoopO(tools, F, 62.65, oAt(0.07), 1.75, 1.15, 1.15);
      corniceO(tools, F, 59.57, 63.78, 8.85, 9.42, oAt(0.07), C.stone, 2, 61.68);
      // #271 dentil cornice & hoist (d=0.17)
      corniceO(tools, F, 63.78, 70.26, 9.40, 10.00, oAt(0.17), C.stone, 4, 67.02);
      // #273 red loft shutters, balcony rail & cornice (d=0.16)
      slab(tools, F.f, 72.35, 4.05, 1.60, 0.60, 0.22, C.walnut, oAt(0.16));
      for (const s of [71.30, 73.40]) slab(tools, F.f, s, 7.15, 0.72, 1.15, 0.16, C.red, oAt(0.16));
      corniceO(tools, F, 70.26, 74.45, 8.70, 9.25, oAt(0.16), C.stone, 0, 72.35);
      // #275-277 cornice on tall step section s=[77.36..83.33] (d=0.20)
      corniceO(tools, F, 77.36, 83.33, 14.70, 15.55, oAt(0.20), C.stone, 4, 80.35);
      // #279 cornice (d=0.22)
      corniceO(tools, F, 83.33, 89.33, 12.40, 13.15, oAt(0.22), C.stone, 3, 86.33);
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
    fronts: [fKerk],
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
