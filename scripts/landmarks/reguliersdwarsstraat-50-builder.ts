import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, longBand, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './reguliersdwarsstraat-50-footprints.json';
import {C, DOOR, isBlockedAlongWall, norm2, prepareEnsembleShell, RIBBON, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Reguliersdwarsstraat 50 (BAG 0363100012175172, 1969 commercial/parking block stretching 59.4 m along
 * Reguliersdwarsstraat S). Crisp white concrete floor bands framing dark bronze/charcoal window modules
 * and an open 1st-floor deck gallery above glazed commercial storefronts.
 */
export function buildReguliersdwarsstraat50(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const mods: number[] = [];
  for (let s = 1.8; s < 58.0; s += 2.6) mods.push(+s.toFixed(2));
  const rearMods: number[] = [];
  for (let s = 1.8; s < 44.5; s += 2.6) rearMods.push(+s.toFixed(2));

  const fStreet: Front = {
    tag: 'w01-14',
    a: [16.27, -9.65],
    b: [-41.32, -24.26],
    n: norm2(14.61, -57.59),
    ownEdge: true,
    segs: [
      {
        s: [0, 59.41],
        bands: [[3.75, C.charcoal], [7.35, C.charcoal], [99, C.charcoal]],
        wins: [
          // Ground floor shopfronts & entrances
          ...[3.5, 9.5, 16.5, 23.5, 30.5, 37.5, 44.5, 51.0, 56.5].map(s => ({
            s, w: 4.10, y: [0.25, 3.25] as [number, number], o: SHOP(3),
          })),
          ...[6.5, 13.0, 20.0, 27.0, 34.0, 41.0, 47.8].map(s => ({
            s, w: 1.15, y: [0.15, 3.15] as [number, number], o: DOOR(C.dark),
          })),
          // 1st-floor open deck gallery bays
          ...mods.map(s => ({s, w: 2.15, y: [4.55, 6.75] as [number, number], o: {...RIBBON(2, 1), back: C.dark, frame: C.walnut}})),
          // 2nd & 3rd-floor continuous ribbon windows
          ...mods.flatMap(s => [
            {s, w: 2.15, y: [7.85, 10.55] as [number, number], o: {...RIBBON(2, 1), frame: C.walnut}},
            {s, w: 2.15, y: [11.65, 14.45] as [number, number], o: {...RIBBON(2, 1), frame: C.walnut}},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // Continuous projecting white horizontal floor bands & roof fascia
      for (const [y0, y1] of [[3.55, 4.15], [7.00, 7.60], [10.85, 11.40], [14.75, 15.65]]) {
        longBand(tools, F, 0.1, 59.3, y0, y1, 0.26, C.stone);
      }
      // Structural steel columns along 1st-floor deck
      for (let s = 4.0; s < 57.0; s += 7.4) {
        slab(tools, F.f, s, 4.15, 0.28, 2.85, 0.22, C.walnut, -0.04);
      }
    },
  };

  const fRear: Front = {
    tag: 'w02-194',
    a: [-45.43, -7.99],
    b: [-1.17, 3.26],
    n: norm2(-11.25, 44.26),
    ownEdge: true,
    segs: [
      {
        s: [0, 45.67],
        bands: [[3.75, C.charcoal], [99, C.charcoal]],
        wins: rearMods.flatMap(s => [
          {s, w: 2.10, y: [0.55, 3.15] as [number, number], o: {...RIBBON(2, 1), frame: C.walnut}},
          {s, w: 2.10, y: [4.35, 6.75] as [number, number], o: {...RIBBON(2, 1), frame: C.walnut}},
          {s, w: 2.10, y: [7.85, 10.55] as [number, number], o: {...RIBBON(2, 1), frame: C.walnut}},
          {s, w: 2.10, y: [11.65, 14.45] as [number, number], o: {...RIBBON(2, 1), frame: C.walnut}},
        ]),
      },
    ],
    extra: (tools, F) => {
      for (const [y0, y1] of [[3.55, 4.15], [7.00, 7.60], [10.85, 11.40], [14.75, 15.65]]) {
        longBand(tools, F, 0.1, 45.5, y0, y1, 0.22, C.stone);
      }
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: [4.35, 6.75], pitch: 2.6, w: 2.0, o: {...RIBBON(2, 1), frame: C.walnut, depth: 0.16}},
      {y: [7.85, 10.55], pitch: 2.6, w: 2.0, o: {...RIBBON(2, 1), frame: C.walnut, depth: 0.16}},
      {y: [11.65, 14.45], pitch: 2.6, w: 2.0, o: {...RIBBON(2, 1), frame: C.walnut, depth: 0.16}},
    ];
    return {bands: [[99, C.charcoal]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fStreet, fRear],
    wall: C.charcoal,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.charcoal,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.walnut},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
