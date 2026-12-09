import type {BuildingTools} from './cultural-builders';
import source from './fokke-simonszstraat-61-73-footprints.json';
import {
  bayCentre,
  buildAh03Ensemble,
  C,
  DOOR,
  drawCornice,
  drawGableTrim,
  drawSpeklagen,
  drawStoop,
  houseSeg,
  isBlockedAlongWall,
  norm2,
  prepareEnsembleShell,
  SASH,
  SHOP,
  slab,
  type Front,
  type MultiPandSrc,
  type P2,
} from './ah03-se-kit';

/**
 * Fokke Simonszstraat 61-73 & Nieuwe Looiersstraat 120-144 ensemble (11 contiguous pands, RM 3619).
 */
export function buildFokkeSimonszstraat6173(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Fokke Simonszstraat south frontage (W->E from #61 at s=0 to #73 at s=67.08)
  const fFokke: Front = {
    tag: 'w03-189',
    a: [-21.45, -1.09],
    b: [44.78, 9.51],
    n: norm2(-10.60, 66.23),
    ownEdge: true,
    segs: [
      // #61 (pand 0, s 0..44.18, 16 vertical brick piers separated by 0.28m grooves, yt=13.3)
      ...Array.from({length: 16}, (_, k) => {
        const s0 = 0.64 + k * 2.714;
        const s1 = Math.min(43.70, s0 + 2.39);
        const sc = (s0 + s1) / 2;
        return {
          s: [s0 - 0.05, s1 + 0.05] as [number, number],
          bands: [[3.25, C.charcoal], [99, C.plinth]] as [number, typeof C[keyof typeof C]][],
          wins: [
            k % 4 === 1
              ? {s: sc, w: 1.45, y: [0.25, 2.85] as [number, number], o: DOOR(C.dark)}
              : {s: sc, w: 1.75, y: [0.35, 2.85] as [number, number], o: SHOP(2)},
            {s: sc, w: 1.55, y: [3.95, 6.25] as [number, number], o: SASH(2)},
            {s: sc, w: 1.55, y: [6.95, 9.15] as [number, number], o: SASH(2)},
            {s: sc, w: 1.55, y: [9.85, 11.95] as [number, number], o: SASH(2)},
          ],
        };
      }),
      // #65 (pand 2, s 44.18..48.55, yt=12.1)
      houseSeg(44.18, 48.55, {bays: 2, doorBay: 0, wallCol: C.brick, baseCol: C.stone, baseH: 3.25, ground: 'residential', rows: [[4.05, 6.45], [7.25, 9.45], [10.15, 11.65]]}),
      // #67 (pand 4, s 48.55..52.58, yt=12.2..13.8): split at 50.23/51.35
      {
        s: [48.55, 52.58],
        bands: [[3.25, C.red], [99, C.red]],
        wins: [
          {s: 49.38, w: 0.90, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 51.96, w: 0.90, y: [0.45, 2.75], o: SASH(2)},
          {s: 49.38, w: 1.00, y: [4.05, 6.45], o: SASH(2)},
          {s: 51.96, w: 0.90, y: [4.05, 6.45], o: SASH(2)},
          {s: 49.38, w: 1.00, y: [7.25, 9.45], o: SASH(2)},
          {s: 51.96, w: 0.90, y: [7.25, 9.45], o: SASH(2)},
          {s: 49.38, w: 1.00, y: [10.15, 11.65], o: SASH(2)},
        ],
      },
      // #69 (pand 6, s 52.87..57.08, yt=12.3): split at 54.12
      {
        s: [52.87, 57.08],
        bands: [[3.25, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 53.49, w: 0.85, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 55.60, w: 1.85, y: [0.45, 2.75], o: SASH(2)},
          ...[53.49, 55.60].flatMap((s, idx) => [
            {s, w: idx === 0 ? 0.85 : 1.45, y: [4.05, 6.45] as [number, number], o: SASH(2)},
            {s, w: idx === 0 ? 0.85 : 1.45, y: [7.25, 9.45] as [number, number], o: SASH(2)},
            {s, w: idx === 0 ? 0.85 : 1.45, y: [10.15, 11.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #71 (pand 7, s 57.29..61.65, step=11.7): split at 59.51
      houseSeg(57.29, 59.51, {bays: 1, doorBay: 0, wallCol: C.red, baseCol: C.red, rows: [[4.05, 6.45], [7.25, 9.45], [10.05, 11.35]]}),
      houseSeg(59.51, 61.65, {bays: 1, doorBay: 0, wallCol: C.red, baseCol: C.red, ground: 'residential', rows: [[4.05, 6.45], [7.25, 9.45], [10.05, 11.35]]}),
      // #73 (pand 9, s 61.65..67.08, yt=13.1): charcoal brick with yellow/stone speklagen & arched entrance
      {
        s: [61.65, 67.08],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 63.65, w: 2.05, y: [0.25, 2.85], o: SHOP(3)},
          {s: 65.85, w: 0.95, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...[62.65, 64.35, 66.05].flatMap(s => [
            {s, w: 1.05, y: [4.15, 6.55] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.35, 9.65] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [10.35, 12.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.5, 43.8, 12.45, 12.95, C.stone, 0);
      drawCornice(tools, F, 44.25, 48.45, 11.4, 11.9, C.stone, 3);
      drawCornice(tools, F, 48.65, 52.45, 11.5, 12.0, C.stone, 3);
      drawSpeklagen(tools, F, 52.95, 57.0, [3.65, 6.85, 9.85], C.stone, 0.16, 0.16);
      drawCornice(tools, F, 52.95, 57.0, 11.6, 12.1, C.stone, 3);
      drawSpeklagen(tools, F, 57.35, 61.55, [3.65, 6.85, 9.85], C.stone, 0.16, 0.09);
      drawCornice(tools, F, 57.35, 61.55, 11.20, 11.65, C.stone, 3);
      // #73 warm stone/ochre speklagen & deep cornice (between window rows)
      drawSpeklagen(tools, F, 61.75, 67.0, [3.55, 6.85, 10.05], C.stone, 0.14, 0.06);
      drawCornice(tools, F, 61.75, 67.0, 12.30, 12.85, C.stone, 4);
    },
  };

  // Nieuwe Looiersstraat north frontage (E->W from #144 at s=0 to #120 at s=66.23)
  const fLooiers: Front = {
    tag: 'w04-101',
    a: [47.87, -9.24],
    b: [-18.60, -15.82],
    n: norm2(0.19, -0.98),
    ownEdge: true,
    segs: [
      // #144 (pand 10, s 0..4.89, yt=8.5) & #142 (pand 8, s 4.86..10.39, yt=8.5): white-stuccoed weaver-street row
      houseSeg(0, 4.89, {bays: 2, doorBay: 1, wallCol: C.stone, souterrainH: 0.95, rows: [[4.15, 6.45]]}),
      houseSeg(4.86, 10.39, {bays: 3, doorBay: 0, wallCol: C.stone, souterrainH: 0.95, rows: [[4.15, 6.45]]}),
      // #126-128 (pand 5, s 10.36..18.28): red-brown brick carriage/balcony warehouse (w02-11.jpg)
      {
        s: [10.36, 14.25],
        bands: [[1.05, C.plinth], [99, C.red]],
        wins: [
          {s: 12.30, w: 2.35, y: [0.20, 2.75], o: {...DOOR(C.dark), cols: 2, bars: [2.05]}},
          {s: 12.30, w: 2.15, y: [3.85, 6.45], o: SASH(3)},
          {s: 12.30, w: 2.15, y: [7.25, 9.45], o: SASH(3)},
        ],
      },
      {
        s: [14.24, 18.28],
        bands: [[1.05, C.plinth], [99, C.red]],
        wins: [
          {s: 14.95, w: 0.85, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 16.05, w: 0.95, y: [0.45, 2.75], o: SASH(1)},
          {s: 17.25, w: 0.85, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...[15.25, 17.25].flatMap(s => [
            {s, w: 1.05, y: [3.85, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.25, 9.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #124 (pand 3, s 18.27..22.43, step=10.8, RM 3619 neck gable)
      houseSeg(18.27, 22.21, {bays: 2, doorBay: 0, wallCol: C.brick, souterrainH: 1.05, rows: [[4.15, 6.55], [7.35, 9.65]]}),
      // #120-122 flat bay segments (pand 1, s 26.55..32.99, 40.94..47.35, 55.30..61.74, yt=14.5)
      ...[26.55, 40.94, 55.30].map(s0 =>
        houseSeg(s0, s0 + 6.42, {bays: 3, doorBay: 1, wallCol: C.stone, baseCol: C.charcoal, baseH: 0.85, groundY: [1.05, 3.25], rows: [[4.05, 6.35], [7.15, 9.45], [10.25, 12.45]]}),
      ),
    ],
    extra: (tools, F) => {
      // #142-144 stoops & white eaves cornice
      drawStoop(tools, F, bayCentre(0, 4.89, 2, 1), 1.5, 0.95, 0.85);
      drawStoop(tools, F, bayCentre(4.86, 10.39, 3, 0), 1.5, 0.95, 0.85);
      drawCornice(tools, F, 0.1, 10.3, 8.05, 8.55, C.stone, 0);
      // #126-128 central iron balconies, stone lintel bands & gable trim (p=5 stands at off=+0.16)
      for (const yb of [3.65, 7.05]) {
        slab(tools, F.f, 12.30, yb, 2.25, 0.14, 0.75, C.stone, 0.14);
        slab(tools, F.f, 12.30, yb + 0.14, 2.25, 0.85, 0.08, C.walnut, 0.79);
      }
      drawSpeklagen(tools, F, 10.45, 18.2, [3.45, 6.85, 9.75], C.stone, 0.18, 0.16);
      drawGableTrim(tools, F, 12.30, 10.35, 3.6, 13.75, C.stone, true, 0.16);
      // #124 stoop & neck gable (p=3 stands at off=+0.18)
      drawStoop(tools, F, bayCentre(18.27, 22.21, 2, 0), 1.5, 1.0, 0.85);
      drawGableTrim(tools, F, 20.24, 10.65, 3.5, 13.75, C.stone, true, 0.18);
      // #120-122 dark horizontal courses & roof eaves (p=1 stands at off=+0.15)
      for (const s0 of [26.55, 40.94, 55.30]) {
        drawSpeklagen(tools, F, s0 + 0.1, s0 + 6.3, [3.65, 6.75, 9.85], C.charcoal, 0.14, 0.15);
        drawCornice(tools, F, s0 + 0.1, s0 + 6.3, 13.65, 14.20, C.stone, 0);
      }
    },
  };

  buildAh03Ensemble(b, src, [fFokke, fLooiers], {
    wallFor: w => (w.len < 1.0 && w.yt > 13.5 ? C.stone : C.brick),
    plain: w => w.cx > 4 && w.cx < 18 && w.cz > -12 && w.cz < -8.5,
  });
}
