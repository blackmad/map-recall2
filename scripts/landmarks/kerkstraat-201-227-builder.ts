import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './kerkstraat-201-227-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Kerkstraat 201-227 (10 contiguous panden, North side of Kerkstraat between Nieuwe Spiegelstraat & Vijzelstraat).
 *
 * Read from Gemeente Amsterdam panoramas (w01-193..w10-103 2022-2025):
 *  - #201 (p=0, s=0..2.25): narrow dark charcoal (C.charcoal) 1-bay house + puntgevel.
 *  - #203 (p=1, s=2.25..7.10, yt=13.33): slate-grey painted brick (C.plinth) 2-bay over cream shop/base + cornice.
 *  - #205 (p=2, s=8.60..11.20, yt=16.28): dark brown brick (C.brick) 2-bay over white shopfront + gable.
 *  - #207-209 (p=3, s=12.90..22.85, stepTop=12.01..12.70): 1988 modern dark grey-brown brick (C.brick) with
 *    white ground window strip & twin projecting charcoal-framed glazed balcony bays.
 *  - #211 (p=4, s=22.85..34.40, yt=14.11..17.37): 1905 monumental red-brown brick (C.red, GM 213044) with
 *    stone plinth, left arched portal & 3 recessed arcade bays under corbelled eaves.
 *  - #215 (p=5, s=34.40..38.20, yt=11.44): dark brown/charcoal 2-bay over cream/green doorway + gable.
 *  - #217 (p=6, s=38.20..41.90, yt=9.23): dark charcoal (C.charcoal) 2-bay + sandstone neck gable + shutter.
 *  - #219 (p=7, s=41.90..45.70, yt=9.21): brown brick (C.brick) 2-bay + gable.
 *  - #221 (p=8, s=45.70..51.30, yt=11.63): warm brown brick (C.brick) with white Ionic carriage portal +
 *    20-pane transom & tall sashes + neck gable.
 *  - #223-227 (p=9, s=51.30..55.45, yt=12.29): brown brick (C.brick) with twin doors & white cornice.
 */
export function buildKerkstraat201227(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  const fKerk: Front = {
    tag: 'w01-193',
    a: [-2.11, 7.60],
    b: [51.92, 19.93],
    n: norm2(-0.2252, 0.9743),
    ownEdge: true,
    segs: [
      {
        // #201 (p=0, yt=4.92 lower)
        s: [0, 2.30],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 1.15, w: 0.95, y: [0.35, 3.15], o: DOOR(C.dark)},
        ],
      },
      {
        // #203 (p=1, yt=13.33)
        s: [2.30, 7.15],
        bands: [[3.15, C.stone], [99, C.plinth]],
        wins: [
          {s: 3.45, w: 0.95, y: [0.30, 2.85], o: DOOR(C.dark)},
          {s: 5.55, w: 1.55, y: [0.45, 2.85], o: SHOP(2)},
          ...[3.55, 5.75].map(s => ({s, w: 1.05, y: [3.85, 6.25] as [number, number], o: SASH(2)})),
          ...[3.55, 5.75].map(s => ({s, w: 1.00, y: [7.15, 9.35] as [number, number], o: SASH(2)})),
          ...[3.55, 5.75].map(s => ({s, w: 0.95, y: [10.15, 11.75] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #205 (p=2, yt=16.28)
        s: [7.15, 12.90],
        bands: [[3.15, C.stone], [99, C.brick]],
        wins: [
          {s: 10.05, w: 1.15, y: [0.45, 2.90], o: SHOP(2)},
          {s: 10.05, w: 1.00, y: [3.85, 6.25], o: SASH(2)},
          {s: 10.05, w: 1.00, y: [7.15, 9.35], o: SASH(2)},
          {s: 10.05, w: 0.95, y: [10.25, 12.15], o: SASH(2)},
        ],
      },
      {
        // #207-209 (p=3, split cleanly inside 12.90..19.00 & 19.00..22.85 seams)
        s: [12.90, 22.85],
        bands: [[3.10, C.stone], [99, C.brick]],
        wins: [
          {s: 14.20, w: 1.35, y: [0.35, 2.85], o: DOOR(C.dark)},
          ...[16.20, 18.00, 21.15].map(s => ({s, w: 1.40, y: [0.55, 2.75] as [number, number], o: SHOP(2)})),
          ...[14.20, 16.20, 18.00, 21.15].map(s => ({s, w: 1.40, y: [3.85, 6.25] as [number, number], o: SASH(2)})),
          ...[14.20, 16.20, 18.00, 21.15].map(s => ({s, w: 1.40, y: [7.05, 9.25] as [number, number], o: SASH(2)})),
          ...[14.20, 16.20, 18.00, 21.15].map(s => ({s, w: 1.35, y: [9.95, 11.45] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #211 portal bay (no plinth seam crossing door)
        s: [22.85, 25.70],
        bands: [[99, C.red]],
        wins: [
          {s: 24.45, w: 1.35, y: [0.35, 3.45], o: DOOR(C.dark)},
          {s: 24.45, w: 1.50, y: [4.35, 7.25], o: SASH(2)},
          {s: 24.45, w: 1.45, y: [8.25, 10.95], o: SASH(2)},
          {s: 24.45, w: 1.35, y: [11.75, 13.45], o: SASH(2)},
        ],
      },
      {
        // #211 arcade bays (ground windows raised above 1.15 plinth)
        s: [25.70, 34.40],
        bands: [[1.15, C.plinth], [99, C.red]],
        wins: [
          ...[27.25, 29.90, 32.55].map(s => ({s, w: 1.55, y: [1.30, 3.55] as [number, number], o: SASH(2)})),
          ...[27.25, 29.90, 32.55].map(s => ({s, w: 1.55, y: [4.35, 7.25] as [number, number], o: SASH(2)})),
          ...[27.25, 29.90, 32.55].map(s => ({s, w: 1.50, y: [8.25, 10.95] as [number, number], o: SASH(2)})),
          ...[27.25, 29.90, 32.55].map(s => ({s, w: 1.40, y: [11.75, 13.45] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #215 (p=5, yt=11.44)
        s: [34.40, 38.20],
        bands: [[3.15, C.stone], [99, C.brick]],
        wins: [
          {s: 35.40, w: 0.90, y: [0.25, 2.95], o: DOOR(C.dark)},
          {s: 37.05, w: 1.15, y: [0.45, 2.85], o: SASH(2)},
          ...[35.40, 37.10].map(s => ({s, w: 0.95, y: [3.85, 6.25] as [number, number], o: SASH(2)})),
          ...[35.40, 37.10].map(s => ({s, w: 0.90, y: [7.05, 9.05] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #217 (p=6, yt=9.23)
        s: [38.20, 41.90],
        bands: [[0.85, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 39.25, w: 0.90, y: [0.35, 2.95], o: DOOR(C.dark)},
          {s: 40.85, w: 1.05, y: [0.65, 2.85], o: SASH(2)},
          ...[39.25, 40.85].map(s => ({s, w: 0.95, y: [3.85, 6.05] as [number, number], o: SASH(2)})),
          {s: 40.05, w: 0.95, y: [6.65, 8.25], o: DOOR(C.red)},
        ],
      },
      {
        // #219 (p=7, yt=9.21)
        s: [41.90, 45.70],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 42.90, w: 0.90, y: [0.35, 2.95], o: DOOR(C.dark)},
          {s: 44.55, w: 1.05, y: [0.65, 2.85], o: SASH(2)},
          ...[42.90, 44.55].map(s => ({s, w: 0.95, y: [3.85, 6.05] as [number, number], o: SASH(2)})),
          ...[42.90, 44.55].map(s => ({s, w: 0.90, y: [6.75, 8.35] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #221 (p=8, yt=11.63)
        s: [45.70, 51.30],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 47.45, w: 2.35, y: [0.25, 3.20], o: DOOR(C.dark)},
          {s: 49.95, w: 1.05, y: [0.25, 3.15], o: DOOR(C.dark)},
          ...[46.85, 48.65, 50.35].map(s => ({s, w: 1.05, y: [4.10, 6.75] as [number, number], o: SASH(3)})),
          ...[46.85, 48.65, 50.35].map(s => ({s, w: 1.00, y: [7.65, 9.85] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #223-227 (p=9, yt=12.29, inside 52.75..55.45)
        s: [51.30, 55.45],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 53.35, w: 1.00, y: [0.95, 3.05], o: DOOR(C.dark)},
          {s: 54.80, w: 0.95, y: [0.95, 3.05], o: SASH(2)},
          ...[53.35, 54.80].map(s => ({s, w: 0.95, y: [3.95, 6.45] as [number, number], o: SASH(2)})),
          ...[53.35, 54.80].map(s => ({s, w: 0.90, y: [7.35, 9.65] as [number, number], o: SASH(2)})),
        ],
      },
    ],
    extra: (tools, F) => {
      const off = (F.f.origin[0] - fKerk.a[0]) * fKerk.n[0] + (F.f.origin[1] - fKerk.a[1]) * fKerk.n[1];
      const oAt = (d: number) => d - off - 0.08;
      // #203 cornice
      drawCornice(tools, F, 2.30, 7.15, 12.60, 13.30, C.stone, 3);
      // #207-209 twin projecting glazed bay balcony sills
      for (const bs of [16.20, 21.15]) {
        slab(tools, F.f, bs, 6.72, 1.85, 0.18, 0.45, C.stone, oAt(0));
      }
      // #211 stone archway hood + arcade pilasters + corbelled eaves
      slab(tools, F.f, 24.55, 3.50, 1.85, 0.35, 0.25, C.stone, oAt(0));
      for (const ps of [26.05, 28.60, 31.20, 33.80]) slab(tools, F.f, ps, 1.15, 0.28, 12.40, 0.14, C.red, oAt(0));
      drawCornice(tools, F, 22.85, 34.40, 13.50, 14.08, C.stone, 8);
      // #215, #217, #219 gables/cornices
      drawGableTrim(tools, F, 36.30, 9.45, 3.50, 11.40, C.stone, true);
      drawGableTrim(tools, F, 40.05, 7.65, 3.40, 9.20, C.stone, true);
      drawCornice(tools, F, 41.90, 45.70, 8.65, 9.20, C.stone, 3);
      // #221 Ionic pilasters & portal entablature + cornice
      for (const ps of [46.15, 48.75, 50.65]) slab(tools, F.f, ps, 0, 0.26, 3.45, 0.20, C.stone, oAt(0));
      slab(tools, F.f, 48.50, 3.45, 5.20, 0.30, 0.22, C.stone, oAt(0));
      drawCornice(tools, F, 45.70, 51.30, 10.95, 11.60, C.stone, 4);
      drawStoop(tools, F, 52.50, 1.55, 0.45, 0.90, false);
      drawCornice(tools, F, 51.30, 55.45, 11.55, 12.25, C.stone, 3);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || w.yb > 0.5 || w.len < 2.8 || w.yt < 5.0;

  const colorAtX = (cx: number) =>
    cx < 1.2 ? C.charcoal
    : cx < 6.5 ? C.plinth
    : cx < 20.5 ? C.brick
    : cx < 31.4 ? C.red
    : cx < 38.8 ? C.charcoal
    : C.brick;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: [0.8, 3.0], pitch: 2.7, w: 1.00, o: {...SASH(2), depth: 0.16}},
      {y: [3.8, 6.2], pitch: 2.7, w: 1.00, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 9.4) rows.push({y: [7.0, 9.0], pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, colorAtX(w.cx)]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fKerk],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    wallFor: w => colorAtX(w.cx),
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
