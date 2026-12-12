import type {BuildingTools} from './cultural-builders';
import source from './pieter-pauwstraat-6-22-footprints.json';
import {
  bayCentre,
  buildAh08Ensemble,
  C,
  DOOR,
  drawCornice,
  drawPedimentDormer,
  drawPilasters,
  drawShopFascia,
  drawStoop,
  houseSeg,
  norm2,
  prepareEnsembleShell,
  SASH,
  SHOP,
  slab,
  type Front,
  type MultiPandSrc,
} from './ah08-west-kit';

/**
 * Pieter Pauwstraat 6-22 ensemble (8 contiguous pands, Gemeentelijk monument 215047
 * designed in 1891 by W.J. Nijman as a symmetrical 9-house complex).
 */
export function buildPieterPauwstraat622(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Main east street front S->N from #22 at s=0 (z=26.31) to #6 at s=50.77 (z=-24.46)
  const fEast: Front = {
    tag: 'w01-90',
    a: [5.37, 26.31],
    b: [5.51, -24.46],
    n: norm2(1, 0.0028),
    ownEdge: true,
    segs: [
      // #22 (pand 7754, s 0.00..5.64): south 4-storey risalit with twin doorway surround
      {
        s: [0.00, 5.64],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 1.30, w: 0.88, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 2.82, w: 1.55, y: [0.45, 2.85], o: SASH(2)},
          {s: 4.35, w: 0.88, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...[1.30, 2.82, 4.35].flatMap(s => [
            {s, w: 1.05, y: [4.25, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.25, 9.35] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [10.05, 11.95] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [12.55, 13.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #20 (pand 7755, s 5.64..11.27): 3 storeys + dormer
      houseSeg(5.64, 11.27, {bays: 3, doorBay: 2, wallCol: C.brick, souterrainH: 0.90, rows: [[4.30, 6.50], [7.30, 9.40], [10.15, 11.85]], doorBack: C.walnut}),
      // #18 (pand 8863, s 11.27..16.90): 3 storeys + dormer
      houseSeg(11.27, 16.90, {bays: 3, doorBay: 0, wallCol: C.red, souterrainH: 0.90, rows: [[4.30, 6.50], [7.30, 9.40], [10.15, 11.85]], doorBack: C.walnut}),
      // #16 (pand 1224 south half, s 16.90..22.52): 3 storeys + dormer
      houseSeg(16.90, 22.52, {bays: 3, doorBay: 2, wallCol: C.brick, souterrainH: 0.90, rows: [[4.30, 6.50], [7.30, 9.40], [10.15, 11.85]], doorBack: C.walnut}),
      // #14 (pand 1224 north half, s 22.52..28.22): central 4-storey risalit with white wooden shopfront
      {
        s: [22.52, 28.22],
        bands: [[3.65, C.stone], [99, C.brick]],
        wins: [
          {s: 23.45, w: 0.85, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 25.37, w: 2.15, y: [0.45, 2.85], o: SHOP(3)},
          {s: 27.30, w: 0.85, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...[23.75, 25.37, 27.00].flatMap(s => [
            {s, w: 1.05, y: [4.35, 6.55] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.35, 9.45] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [10.15, 12.05] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [12.75, 13.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #12 (pand 7764, s 28.22..33.84): 3 storeys + dormer
      houseSeg(28.22, 33.84, {bays: 3, doorBay: 0, wallCol: C.red, souterrainH: 0.90, rows: [[4.30, 6.50], [7.30, 9.40], [10.15, 11.85]], doorBack: C.walnut}),
      // #10 (pand 7757, s 33.84..39.47): 3 storeys + dormer
      houseSeg(33.84, 39.47, {bays: 3, doorBay: 2, wallCol: C.brick, souterrainH: 0.90, rows: [[4.30, 6.50], [7.30, 9.40], [10.15, 11.85]], doorBack: C.walnut}),
      // #8 (pand 7765, s 39.47..45.08): 3 storeys + dormer
      houseSeg(39.47, 45.08, {bays: 3, doorBay: 0, wallCol: C.red, souterrainH: 0.90, rows: [[4.30, 6.50], [7.30, 9.40], [10.15, 11.85]], doorBack: C.walnut}),
      // #6 (pand 7758, s 45.08..50.77): north 4-storey risalit with white wooden shopfront
      {
        s: [45.08, 50.77],
        bands: [[3.65, C.stone], [99, C.brick]],
        wins: [
          {s: 46.00, w: 0.85, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 47.92, w: 2.15, y: [0.45, 2.85], o: SHOP(3)},
          {s: 49.85, w: 0.85, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...[46.30, 47.92, 49.55].flatMap(s => [
            {s, w: 1.05, y: [4.35, 6.55] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.35, 9.45] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [10.15, 12.05] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [12.75, 13.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // Stoops on residential bays (#20, #18, #16, #12, #10, #8)
      const stoops: [number, number, number][] = [
        [5.64, 11.27, 2],
        [11.27, 16.90, 0],
        [16.90, 22.52, 2],
        [28.22, 33.84, 0],
        [33.84, 39.47, 2],
        [39.47, 45.08, 0],
      ];
      for (const [s0, s1, bay] of stoops) {
        drawStoop(tools, F, bayCentre(s0, s1, 3, bay), 1.30, 0.85, 0.75, true);
      }
      // Classical white wooden shopfront pilasters & fascias on #22, #14, #6
      for (const [s0, s1] of [[0.08, 5.56], [22.60, 28.14], [45.16, 50.69]]) {
        drawShopFascia(tools, F, s0, s1, 3.45, C.stone, undefined, 0.0);
        drawPilasters(tools, F, [s0 + 0.14, s0 + 1.65, s1 - 1.65, s1 - 0.14], 0.15, 3.45, 0.22, C.stone, 0.0);
      }
      // Risalit cornices + hoist beams (#22, #14, #6)
      drawCornice(tools, F, 0.04, 5.60, 13.80, 14.40, C.stone, 3, 2.82, 0.0);
      drawCornice(tools, F, 22.56, 28.18, 14.15, 14.80, C.stone, 3, 25.37, 0.0);
      drawCornice(tools, F, 45.12, 50.73, 14.25, 14.90, C.stone, 3, 47.92, 0.0);
      // Lower row cornices + central pedimented hoist dormers (#16-20 and #8-12)
      drawCornice(tools, F, 5.68, 22.48, 12.15, 12.75, C.stone, 9, undefined, 0.0);
      drawCornice(tools, F, 28.26, 45.04, 12.15, 12.75, C.stone, 9, undefined, 0.0);
      for (const ds of [8.45, 14.08, 19.71, 31.03, 36.65, 42.27]) {
        drawPedimentDormer(tools, F, ds, 12.80, 1.35, 1.45, -0.85, C.stone, C.flatRoof);
        slab(tools, F.f, ds, 14.40, 0.14, 0.14, 0.85, C.walnut, -0.65);
      }
    },
  };

  // South white party wall of #22 above Nicolaas Witsenkade 38's 1-storey terrace (w03-186)
  const fSouthParty: Front = {
    tag: 'w03-186',
    a: [-7.57, 24.99],
    b: [5.37, 26.31],
    n: norm2(-0.101, 0.9949),
    segs: [{s: [0, 13.1], bands: [[99, C.stone]], wins: []}],
  };

  // North party wall of #6 against Pieter Pauwstraat 4 (w04-5)
  const fNorthParty: Front = {
    tag: 'w04-5',
    a: [5.51, -24.46],
    b: [-7.19, -25.65],
    n: norm2(0.094, -0.9956),
    segs: [{s: [0, 12.8], bands: [[99, C.brick]], wins: []}],
  };

  buildAh08Ensemble(b, src, [fEast, fSouthParty, fNorthParty], {
    wall: C.brick,
    wallFor: w => (w.yb > 11.0 ? C.stone : C.brick),
  });
}
