import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts, type FR} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, longBand, mergeGableHalves, roofSlope, squareFrontTops, type Front, type FrontTop, type P2, type Win, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {cornice, weldTJunctions} from './canal-front-kit';
import {scrollNeckGable} from './canal-gables';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './nieuwe-herengracht-181-235-footprints.json';

/**
 * Nieuwe Herengracht 181-235 canal ensemble (7 contiguous panden anchored at Rijksmonument 1944 /
 * BAG 0363100012170616).
 *
 * Re-read on 2026-12-09 (lane rereview-ens-b) from rectified Gemeente Amsterdam panoramas (CC BY 4.0) cut per 12.6 m chord
 * (recording_2025-06-19_06-21-49_01462 / 01464 / 01467; the 01464 crop sits 2.4 m high, 01462 0.9 m, both corrected),
 * positions on the BAG pand lines along the quay (s from the south-west end):
 *  - 0-6.33: brown brick with two white string courses; a white timber zone 0.8-5.1 over three storeys with a canted box
 *    bay (erker) in the middle and a small window either side, the ground window under it, a two-light window over it;
 *  - 6.33-11.65, 11.65-16.83, 16.83-21.99, 26.7-31.48: four brick neck gables (halsgevels) with white claw pieces and
 *    segmental crowns, a window in the neck and one at its foot, three / two bays below, raised doors over stoops;
 *  - 21.99-26.7: brown brick cornice house, three bays, white attic frieze at 13.1-14.4 m;
 *  - 31.48-34.78: narrow brick house, three small upper bays, deep white box cornice with a hoist beam;
 *  - 34.78-38.04: red brick with a two-storey white timber erker over a shop front, a three-light top window.
 *  - SW wings w03-225 and w04-224: brown brick, a white string course, stacked windows (unchanged).
 * The NE side (w02-43) is blank brick in the photo: drawn plain (the previous build gave it a window grid). The old
 * rule-placed gable bars, dark erker panels and black stoop boxes are gone.
 */
const C = {
  brick: 'brick',
  red: 'red',
  charcoal: 'greyBrick',
  rail: 'copper',
  glass: 'glass',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  walnut: 'bronze',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const R1: [number, number] = [4.25, 6.95];
const R2: [number, number] = [7.60, 9.60];
const RG: [number, number] = [1.20, 3.55];
const DG: [number, number] = [1.25, 3.70];
const SOU: [number, number] = [0.20, 0.90];

const SASH = (cols = 2): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.05]});
const DOOR = (back: Col = C.walnut): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

const sash = (s: number, w: number, y: [number, number], cols = 2): Win => ({s, w, y, o: SASH(cols)});
const door = (s: number, w: number, y: [number, number]): Win => ({s, w, y, o: DOOR(C.dark)});

/** A raised stoop: a stone landing s0..s1, `h` high and `d` deep, its steps running down along the front towards `dir`, and a rail. */
function stoop(b: BuildingTools, F: FR, s0: number, s1: number, h: number, d: number, dir: -1 | 1) {
  slab(b, F.f, (s0 + s1) / 2, 0, s1 - s0, h, d, C.stone, -0.05);
  const n = Math.max(2, Math.round(h / 0.19)), rise = h / n, tread = 0.28, edge = dir > 0 ? s1 : s0;
  for (let k = 1; k < n; k++) slab(b, F.f, edge + dir * tread * (k - 0.5), 0, tread, h - k * rise, d, C.stone, -0.05);
  slab(b, F.f, (s0 + s1) / 2, h + 0.85, s1 - s0, 0.05, 0.05, C.rail, d - 0.1);
  for (const t of [s0 + 0.05, s1 - 0.05]) slab(b, F.f, t, h, 0.05, 0.85, 0.05, C.rail, d - 0.1);
}

/** A white timber box bay (erker) on the front: posts, a floor band per storey, glazed front and canted sides. */
function erker(b: BuildingTools, F: FR, s: number, w: number, ys: number[], d: number) {
  const y0 = ys[0], y1 = ys[ys.length - 1];
  for (const t of [s - w / 2 + 0.08, s + w / 2 - 0.08]) slab(b, F.f, t, y0, 0.16, y1 - y0, d + 0.05, C.stone, -0.05);
  for (let k = 0; k < ys.length; k++) {
    const y = ys[k], h = k === 0 || k === ys.length - 1 ? 0.35 : 0.5;
    slab(b, F.f, s, k === ys.length - 1 ? y - h : y, w + 0.12, h, d + 0.12, C.stone, -0.05);
  }
  for (let k = 0; k + 1 < ys.length; k++) {
    const lo = ys[k] + (k === 0 ? 0.35 : 0.5), hi = ys[k + 1] - (k + 1 === ys.length - 1 ? 0.35 : 0);
    slab(b, F.f, s, lo, w - 0.32, hi - lo, d - 0.08, C.glass, -0.05);
    for (const t of [s - w / 6, s + w / 6]) slab(b, F.f, t, lo, 0.1, hi - lo, d + 0.01, C.stone, -0.05);
    slab(b, F.f, s, lo + (hi - lo) * 0.62, w - 0.32, 0.08, d + 0.01, C.stone, -0.05);
  }
}

export function buildNieuweHerengracht181235(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  // Ground pand[2] (s -18.7..-12.4) whose ground surface sits at y=0.8 so facades meet the sidewalk cleanly
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.95 ? [p[0], 0, p[2]] : p)))}));
  const CANAL0 = {a: [-6.91, 19.13] as P2, b: [19.03, -8.67] as P2};
  const TOPS0: FrontTop[] = [
    {s0: 6.33, s1: 11.65, top: 11.55, keepRoof: true}, {s0: 11.65, s1: 16.83, top: 11.3, keepRoof: true}, {s0: 16.83, s1: 21.99, top: 11.3, keepRoof: true},
    {s0: 21.99, s1: 26.7, top: 14.4, lift: true}, {s0: 26.7, s1: 31.48, top: 11.2, keepRoof: true}, {s0: 31.48, s1: 34.78, top: 14.1, lift: true},
  ];
  const sq = feet.map(f => squareFrontTops([f], CANAL0, TOPS0, 0.6));
  const mg = mergeGableHalves(sq.flat() as never, sq.flatMap((l, i) => l.map(() => dd.pands[i])));
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  // the photo's cornice / gable-shoulder lines (TOPS0 above; the necks and crowns are drawn by neckGable on top of them)
  const CANAL = CANAL0;
  const F1: [number, number] = [5.7, 7.9], F2: [number, number] = [8.7, 10.7], GR: [number, number] = [2.0, 4.6];
  const fCanal: Front = {
    tag: 'w01-133',
    a: CANAL.a,
    b: CANAL.b,
    n: norm2(0.731, 0.682),
    ownEdge: true, joinSplit: true,
    segs: [
      // A: brown brick, the white timber zone with the erker (drawn in extra) and a window either side of it
      {s: [0, 0.8], bands: [[99, C.brick]], wins: []},
      {s: [0.8, 5.1], bands: [[3.3, C.brick], [12.8, C.stone], [99, C.brick]], wins: [
        ...[1.25, 4.6].flatMap(t => [[4.4, 5.9], [7.1, 8.5], [9.9, 11.2]].map(y => sash(t, 0.8, y as [number, number], 1))),
        sash(2.9, 2.0, [1.5, 3.0], 2), sash(2.9, 1.4, [12.9, 13.9], 2),
      ]},
      {s: [5.1, 6.33], bands: [[99, C.brick]], wins: []},
      // B: neck gable, three bays, door on the right
      {s: [6.33, 11.65], bands: [[1.2, C.plinth], [99, C.brick]], wins: [
        ...[7.2, 10.45].flatMap(t => [F1, F2].map(y => sash(t, 0.75, y, 1))), ...[F1, F2].map(y => sash(8.85, 1.2, y)),
        sash(7.2, 1.1, GR), sash(8.85, 1.2, GR), door(10.5, 0.8, [1.5, 3.8]), sash(10.5, 0.8, [3.95, 4.6], 1),
        ...[7.2, 8.85].map(t => sash(t, 1.0, [0.25, 0.95])),
      ]},
      // C: neck gable, two bays, door on the left
      {s: [11.65, 16.83], bands: [[1.2, C.plinth], [99, C.brick]], wins: [
        ...[13.05, 15.5].flatMap(t => [F1, F2].map(y => sash(t, 1.4, y))),
        door(12.35, 0.8, [1.5, 3.8]), sash(12.35, 0.8, [3.95, 4.6], 1), sash(15.0, 2.4, [1.9, 4.7], 3),
      ]},
      // D: neck gable, three bays, door on the right
      {s: [16.83, 21.99], bands: [[1.2, C.plinth], [99, C.brick]], wins: [
        ...[17.75, 21.05].flatMap(t => [F1, F2].map(y => sash(t, 0.8, y, 1))), ...[F1, F2].map(y => sash(19.35, 1.4, y)),
        sash(18.65, 2.7, [2.1, 4.7], 3), door(21.0, 0.8, [1.5, 3.8]), sash(21.0, 0.8, [3.95, 4.6], 1),
      ]},
      // E: cornice house, three bays, white attic
      {s: [21.99, 26.7], bands: [[1.2, C.plinth], [13.1, C.brick], [99, C.stone]], wins: [
        ...[22.85, 24.35, 25.85].flatMap(t => [F1, F2, [11.2, 12.85] as [number, number]].map(y => sash(t, 1.1, y))),
        sash(22.85, 1.4, [2.2, 4.8]), sash(25.85, 1.1, [2.2, 4.8]), door(24.4, 0.9, [1.3, 3.9]), sash(24.4, 0.9, [4.05, 4.8], 1),
      ]},
      // F: neck gable, two bays, door on the right
      {s: [26.7, 31.48], bands: [[1.1, C.plinth], [99, C.brick]], wins: [
        ...[27.95, 29.95].flatMap(t => [[5.4, 7.8], [8.4, 10.2]].map(y => sash(t, 1.3, y as [number, number]))),
        sash(28.3, 2.4, [2.0, 4.6], 3), door(30.55, 0.8, [1.45, 3.6]), sash(30.55, 0.8, [3.75, 4.6], 1),
        sash(27.8, 1.2, [0.2, 0.9]),
      ]},
      // G: narrow cornice house
      {s: [31.48, 34.78], bands: [[1.1, C.plinth], [12.2, C.brick], [99, C.stone]], wins: [
        door(32.1, 0.75, [1.45, 3.6]), sash(32.1, 0.75, [3.75, 4.5], 1), sash(33.35, 1.6, [2.1, 4.9]),
        ...[32.2, 33.7].map(t => sash(t, 1.1, [5.9, 7.7])),
        ...[31.95, 32.95, 33.95].flatMap(t => [[8.6, 9.8], [10.6, 11.7]].map(y => sash(t, 0.6, y as [number, number], 1))),
      ]},
      // H: red brick, shop front, the erker (extra), the three-light top window
      {s: [34.78, 38.04], bands: [[3.4, C.stone], [99, C.red]], wins: [
        {s: 35.6, w: 1.4, y: [0.2, 3.1], o: {depth: 0.2, edge: 0.06, bar: 0.05, frame: C.frame, cols: 2}}, door(37.1, 0.8, [0.1, 3.0]),
        sash(36.1, 1.9, [10.7, 12.0], 3),
      ]},
    ],
    extra: (t, F) => {
      // A: string courses and the erker
      for (const y of [3.3, 11.6]) slab(t, F.f, 3.165, y, 6.33, 0.3, 0.08, C.stone, 0);
      erker(t, F, 2.9, 2.4, [3.5, 6.4, 9.6, 12.74], 0.7);
      // the neck gables: claw pieces, neck and segmental crown over each shoulder line; a window in each neck
// read off the panorama of 22 January 2021: garlands down each neck, a light in the neck, the wider one across the ledge
      scrollNeckGable(t, F.f, {x0: 6.35, x1: 11.63, axis: 8.85, neckHalf: 1.27, shoulderY: 12.6, clawTopY: 15.3, corniceY: 15.8, corniceH: 0.26, corniceHalf: 1.5, apexY: 16.9, crown: 'segment', thick: 0.45},
        {flush: true, brick: C.brick, stone: C.stone, frame: C.frame, footY: 11.55, wings: 'garland', wingTop: 0.26, ledge: true, tympanum: C.stone, lights: [{s: 8.85, w: 1.2, y: [11.65, 13.02], cols: 2, rows: 1, sill: C.stone}, {s: 8.85, w: 0.75, y: [13.27, 13.88], cols: 1, sill: C.stone}]});
      drawHoistBeam(t, F, 8.85, 15.25, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
      scrollNeckGable(t, F.f, {x0: 11.67, x1: 16.81, axis: 14.2, neckHalf: 1.27, shoulderY: 12.5, clawTopY: 15.2, corniceY: 15.7, corniceH: 0.26, corniceHalf: 1.5, apexY: 16.75, crown: 'segment', thick: 0.45},
        {flush: true, brick: C.brick, stone: C.stone, frame: C.frame, footY: 11.30, wings: 'garland', wingTop: 0.26, ledge: true, tympanum: C.stone, lights: [{s: 14.2, w: 1.2, y: [11.4, 12.92], cols: 2, rows: 1, sill: C.stone}, {s: 14.2, w: 0.75, y: [13.4, 14.35], cols: 1, sill: C.stone}]});
      drawHoistBeam(t, F, 14.2, 15.15, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
      scrollNeckGable(t, F.f, {x0: 16.85, x1: 21.97, axis: 19.35, neckHalf: 1.27, shoulderY: 12.6, clawTopY: 15.2, corniceY: 15.7, corniceH: 0.26, corniceHalf: 1.5, apexY: 16.7, crown: 'segment', thick: 0.45},
        {flush: true, brick: C.brick, stone: C.stone, frame: C.frame, footY: 11.30, wings: 'garland', wingTop: 0.26, ledge: true, tympanum: C.stone, lights: [{s: 19.35, w: 1.2, y: [11.4, 13.02], cols: 2, rows: 1, sill: C.stone}, {s: 19.35, w: 0.85, y: [13.45, 14.4], cols: 1, sill: C.stone}]});
      drawHoistBeam(t, F, 19.35, 15.15, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
      scrollNeckGable(t, F.f, {x0: 26.72, x1: 31.46, axis: 29.1, neckHalf: 1.27, shoulderY: 12.6, clawTopY: 15.0, corniceY: 15.5, corniceH: 0.26, corniceHalf: 1.5, apexY: 16.5, crown: 'segment', thick: 0.45},
        {flush: true, brick: C.brick, stone: C.stone, frame: C.frame, footY: 11.20, wings: 'garland', wingTop: 0.26, ledge: true, tympanum: C.stone, lights: [{s: 29.1, w: 1.2, y: [11.3, 13.02], cols: 2, rows: 1, sill: C.stone}, {s: 29.1, w: 0.75, y: [13.35, 14.25], cols: 1, sill: C.stone}]});
      drawHoistBeam(t, F, 29.1, 14.95, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
      // E: cornice over the white attic; G: the deep box cornice and its hoist beam
      cornice(t, F.f, 21.99, 26.7, 14.0, {h: 0.4, proj: 0.4, col: C.stone});
      for (let k = 0; k < 6; k++) slab(t, F.f, 22.6 + k * 0.8, 13.45, 0.18, 0.18, 0.06, C.dark, 0);
      cornice(t, F.f, 31.48, 34.78, 13.3, {h: 0.8, proj: 0.7, col: C.stone});
      slab(t, F.f, 33.1, 12.7, 0.16, 0.16, 1.2, C.walnut, -0.2);
      // H: white shop-front posts and fascia, the two-storey erker, the brick corbel band
      for (const s0 of [34.92, 36.62, 37.9]) slab(t, F.f, s0, 0, 0.2, 3.4, 0.1, C.stone, 0);
      erker(t, F, 36.1, 2.4, [3.6, 6.9, 10.3], 0.75);
      slab(t, F.f, 36.41, 12.4, 3.26, 0.7, 0.12, C.red, 0);
      // stoops
      stoop(t, F, 9.95, 12.85, 1.5, 1.25, 1);
      stoop(t, F, 20.4, 21.8, 1.5, 1.25, -1);
      stoop(t, F, 23.9, 24.9, 1.3, 1.1, 1);
      stoop(t, F, 29.95, 32.4, 1.45, 1.25, -1);
    },
  };

  // SW brick rear residential wing (w04-224, 10.32 m)
  const fSW10: Front = {
    tag: 'w04-224',
    a: [-14.47, 11.99],
    b: [-6.97, 19.08],
    n: norm2(-0.682, 0.731),
    ownEdge: true, joinSplit: true,
    segs: [{
      s: [0, 10.32],
      bands: [[99, C.brick]],
      wins: [
        {s: 4.5, w: 1.55, y: [0.25, 2.85], o: DOOR(C.dark)},
        ...[3.1, 3.1, 3.1].map((s, k) => ({s, w: 1.45, y: [[4.05, 6.25], [7.25, 9.45], [10.45, 12.40]][k] as [number, number], o: SASH(2)})),
      ],
    }],
    extra: (tools, F) => longBand(tools, F, 0, 10.32, 3.05, 3.32, 0.14, C.stone),
  };

  // SW furthest apartment block wing (w03-225, 9.55 m)
  const fSW12: Front = {
    tag: 'w03-225',
    a: [-25.40, 5.40],
    b: [-18.50, 12.00],
    n: norm2(-0.682, 0.731),
    ownEdge: true, joinSplit: true,
    segs: [{
      s: [0, 9.55],
      bands: [[99, C.brick]],
      wins: [
        {s: 6.2, w: 1.15, y: [0.35, 2.85], o: DOOR(C.dark)},
        ...[1.3, 6.8].flatMap(s => [[4.05, 6.25], [7.25, 9.45], [10.40, 12.20]].map(y => ({s, w: 1.35, y: y as [number, number], o: SASH(2)}))),
      ],
    }],
    extra: (tools, F) => longBand(tools, F, 0, 9.55, 3.05, 3.30, 0.14, C.stone),
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 3.4 || w.yt - w.yb < 3.4
    // the NE side on the Nieuwe Herengracht corner is blank brick in the photo (w02-43)
    || (w.n[0] > 0.5 && w.n[1] < -0.5)
    || (w.cz < -10 && w.yt < 8.5)
    || (w.cx > -10 && w.cx < 12 && w.cz > -11 && w.cz < 7 && Math.abs(w.cx * 0.731 + w.cz * 0.682) < 6.5);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    // White plastered NE/NW courtyard walls (w02-43, w07-313) vs charcoal band wall (w09-312)
    const isRearPlaster = w.n[0] < -0.5 && w.n[1] < -0.5 && w.cx > -9 && w.cz > -9;
    const isCharcoalBand = w.n[0] < -0.5 && w.n[1] < -0.5 && w.cx <= -9;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.22, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.8, w: 1.15, o: {...SASH(2), depth: 0.16}});
    return {
      bands: isCharcoalBand ? [[3.2, C.charcoal], [3.5, C.stone], [99, C.brick]] : [[99, isRearPlaster ? C.stone : C.brick]],
      rows,
    };
  };

  // houseShells splits a front wall at its neighbours' roof corners: an opening across such a split is one window cut on both pieces
  for (const f of [fCanal]) for (const g of f.segs) g.wins = g.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal, fSW10, fSW12],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => {
      const mY = Math.max(...s.rings[0].map(p => p[1]));
      return roofSlope(s) > 12 ? (mY < 16.5 ? C.tile : C.flatRoof) : C.flatRoof;
    },
    zoned: zoneForWall,
    plain: isPlain,
  });
}
