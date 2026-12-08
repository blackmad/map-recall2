import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './herengracht-448-460-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  drawBalconyAt,
  drawCorniceAt,
  drawPortalAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  type MultiPandSrc,
} from './ag04-north-kit';

/**
 * Herengracht 448-460 (3 pands):
 * #460 1905 dark charcoal brick with white rusticated quoins & triangular pediment portal,
 * #458 sandstone ashlar & brown brick mansion with carved double oak portal door & fanlight,
 * #448-#456 59m Golden Bend canal complex with rusticated stone souterrain, projecting portico,
 * balcony, double-flight stoop, and dentil cornices.
 */
export function buildHerengracht448460(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fHer: Front = {
    tag: 'w01-43',
    a: [49.45, 24.50],
    b: [-15.46, -36.52],
    n: norm2(0.6849, -0.7286),
    ownEdge: true,
    segs: [
      // #460 (s 0..14.83): dark charcoal brick + stone souterrain
      {
        s: [0, 14.83],
        bands: [[2.95, C.plinth], [99, C.charcoal]],
        wins: bayRow(0, 14.83, 5, [[0.55, 2.25], [3.55, 7.15], [8.05, 11.15], [12.05, 14.45]], {doorIdx: 2, margin: 0.70, winW: 1.25}),
      },
      // #458 (s 14.83..29.70): sandstone ashlar & brown brick
      {
        s: [14.83, 29.70],
        bands: [[2.95, C.stone], [99, C.brick]],
        wins: [
          ...bayRow(14.83, 18.35, 1, [[0.55, 2.25], [3.55, 7.15], [8.05, 11.15], [12.05, 14.45]], {margin: 0.50, winW: 1.20}),
          ...bayRow(18.35, 26.60, 3, [[0.55, 2.25], [3.55, 7.15], [8.05, 11.15], [12.05, 14.25]], {doorIdx: 1, margin: 0.55, winW: 1.20, doorCol: C.walnut}),
          ...bayRow(26.60, 29.70, 1, [[0.55, 2.25], [3.55, 7.15], [8.05, 11.15], [12.05, 14.45]], {margin: 0.45, winW: 1.15}),
        ],
      },
      // #456 (s 29.70..44.58): warm brown brick over stone souterrain
      {
        s: [29.70, 44.58],
        bands: [[2.95, C.plinth], [99, C.brick]],
        wins: bayRow(29.70, 44.58, 5, [[0.55, 2.25], [3.55, 7.15], [8.05, 11.15], [12.05, 14.45]], {doorIdx: 2, margin: 0.70, winW: 1.25}),
      },
      // #452-#454 (s 44.82..59.25): cream/stone facade over rusticated base
      {
        s: [44.82, 59.25],
        bands: [[2.95, C.plinth], [99, C.stone]],
        wins: bayRow(44.82, 59.25, 4, [[0.55, 2.25], [3.55, 7.15], [8.05, 11.15], [12.05, 14.45]], {doorIdx: 1, margin: 0.75, winW: 1.30}),
      },
      // #450 (s 59.25..77.20): tall central 22.4m palace pavilion
      {
        s: [59.25, 77.20],
        bands: [[3.15, C.plinth], [99, C.brick]],
        wins: bayRow(59.25, 77.20, 5, [[0.65, 2.45], [3.85, 7.65], [8.65, 12.15], [13.15, 16.25], [17.15, 19.65]], {doorIdx: 2, margin: 0.85, winW: 1.35, doorCol: C.walnut}),
      },
      // #448 (s 78.21..89.08): brown brick wing
      {
        s: [78.21, 89.08],
        bands: [[2.95, C.plinth], [99, C.brick]],
        wins: bayRow(78.21, 89.08, 3, [[0.55, 2.25], [3.55, 7.15], [8.05, 11.15], [12.05, 14.65]], {doorIdx: 1, margin: 0.65, winW: 1.25}),
      },
    ],
    extra: (tools, F) => {
      const off = frontOutFn(src, fHer);
      // #460 rusticated white corner quoins, pediment portal, stoop & cornice
      for (let yq = 3.2; yq < 14.8; yq += 0.95) {
        slab(tools, F.f, 0.35, yq, 0.55, 0.45, 0.16, C.stone, off(0.35) - 0.06);
        slab(tools, F.f, 14.45, yq, 0.55, 0.45, 0.16, C.stone, off(14.45) - 0.06);
      }
      drawStoopAt(tools, F, 7.4, 2.6, 1.45, 1.55, true, off(7.4));
      drawPortalAt(tools, F, 7.4, 2.95, 7.25, 2.15, C.stone, off(7.4));
      drawCorniceAt(tools, F, 0.1, 14.75, 15.2, 16.0, C.stone, 8, undefined, off(7.4));
      // #458 oak portal & cornice
      drawStoopAt(tools, F, 22.5, 2.6, 1.45, 1.55, true, off(22.5));
      drawPortalAt(tools, F, 22.5, 2.95, 7.25, 2.25, C.stone, off(22.5));
      drawCorniceAt(tools, F, 14.9, 29.6, 15.2, 16.0, C.stone, 8, undefined, off(22.5));
      // #456 & #452-#454 stoops & cornices
      drawStoopAt(tools, F, 37.1, 2.6, 1.45, 1.55, true, off(37.1));
      drawCorniceAt(tools, F, 29.8, 44.5, 15.5, 16.4, C.stone, 8, undefined, off(37.1));
      drawStoopAt(tools, F, 50.2, 2.6, 1.45, 1.55, true, off(50.2));
      drawCorniceAt(tools, F, 44.9, 59.15, 15.5, 16.4, C.stone, 7, undefined, off(52.0));
      // #450 central palace portico, balcony, double-flight stoop & grand cornice
      drawStoopAt(tools, F, 68.2, 5.2, 1.65, 2.10, true, off(68.2));
      drawPortalAt(tools, F, 68.2, 3.15, 7.85, 3.60, C.stone, off(68.2));
      drawBalconyAt(tools, F, 68.2, 7.95, 3.80, 1.25, C.stone, C.stone, off(68.2));
      drawCorniceAt(tools, F, 59.35, 77.10, 20.8, 21.8, C.stone, 10, undefined, off(68.2));
      // #448 cornice
      drawStoopAt(tools, F, 83.6, 2.4, 1.45, 1.55, true, off(83.6));
      drawCorniceAt(tools, F, 78.3, 89.0, 16.5, 17.4, C.stone, 6, undefined, off(83.6));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fHer],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 21.5,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
