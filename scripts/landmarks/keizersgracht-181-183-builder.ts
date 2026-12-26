import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {cornice, oculus, stoop} from './canal-front-kit';
import {houseShells, isParty, type HouseShell} from './canal-ensemble-kit';
import {frontOnLine} from './herengracht-174-184-builder';
import {steppedGable} from '../../src/canalRecall/landmarks/steppedGable';
import source from './keizersgracht-181-183-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Keizersgracht 181-183 (2 BAG panden, Rijksmonumenten 2272 and 2273; anchored at BAG 0363100012169574, no. 183), the east
 * bank of the Keizersgracht just north of the Raadhuisstraat (monument ensembles pilot, lane mon-herengracht-178-20261209).
 * Order checked against BAG: 181 (pand 1) north, 183 (pand 0) south.
 *
 * The front read off rectified Gemeente Amsterdam panoramas (CC BY 4.0): the upper storeys and the gable from
 * b_20241121_1354_Track03_Sphere_00794 / b_20241203_0939_Track05_Sphere_00040 (November-December 2024, leaf-off, across
 * the canal, 46 m, 3-4 deg; their crops stand 1.6 m above the street, matched on the ground storey of the close view), the
 * ground storey from TMX7316010203-002976_pano_0011_000036 (2023, 5 m). s runs from no. 181's north corner.
 *  - 181 (s 0-5.65): brown brick, three bays of white sashes, tall ground-floor windows, the door in the south bay under a
 *    fanlight with a white saltire, French balconies on the first floor, a white cornice to 14.9 (register: gevel onder
 *    rechte lijst, XIX A);
 *  - 183 (5.65-11.45): white stucco, three bays of dark-framed windows, the door in the north bay under a star-panel
 *    fanlight, a band at 12 m, a crow-stepped gable of two treads a side over the band with one window, a round light and a
 *    scroll crest to 14.8 (register: gepleisterde trapgevel, XVII).
 * Roofs: one roof per house from its BAG lot (`houseShells`): 181 flat-topped behind its cornice, 183 a saddle behind the
 * stepped gable.
 */
const C = {
  brick: 'brick',
  white: 'white',
  stucco: 'stone',
  frame: 'frame',
  dark: 'dark',
  door: 'green',
  iron: 'bronze',
  plinth: 'concrete',
  tile: 'copper',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const SASH = (cols = 2, rows = 3, frame: Col = C.frame): OpenOpts => ({depth: 0.18, edge: 0.07, bar: 0.045, frame, cols, rows, ...slimSash(cols, rows)});
const DOOR = (back: Col = C.door): OpenOpts => ({depth: 0.26, edge: 0.07, bar: 0.05, frame: C.frame, back});
const cells = (ss: number[], w: number, ys: [number, number][], o: OpenOpts): Win[] => ys.flatMap(y => ss.map(s => ({s, w, y, o})));

export function buildKeizersgracht181183(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.45 ? [p[0], 0, p[2]] : p)))}));
  const A: P2 = [-11.87, -11.85], B: P2 = [-13.07, -0.46];
  const u = norm2(B[0] - A[0], B[1] - A[1]), n: P2 = [-u[1], u[0]];
  const HOUSES: Record<number, HouseShell> = {
    1: {depth: 16, eaves: 14.9, ridge: 15.1, run: 0.5, rear: 13.0},
    0: {depth: 16, eaves: 12.0, ridge: 14.9, run: 2.8, rear: 12.0},
  };
  const rings = raw0.nativeRings.map(r => frontOnLine(r, A, B, 0.3));
  const shells = houseShells(feet, raw0.surfacePand, rings, {a: A, n}, HOUSES);
  const party = isParty(shells.party);
  const src: Src = {...raw0, surfacePand: shells.pands, surfaces: shells.surfaces};

  const C181 = [0.9, 2.5, 4.1], C183 = [6.6, 8.3, 10.0];
  const gable = steppedGable({width: 4.45, y0: 12.0, stepsPerSide: 2, rise: [0.85, 0.75, 0.75], run: [0.475, 0.5]});
  const front: Front = {
    tag: 'keizersgracht', a: A, b: B, n, ownEdge: true,
    segs: [
      {s: [0, 5.65], bands: [[99, C.brick]], wins: [
        ...cells([0.9, 2.5], 1.0, [[1.4, 4.9]], SASH(2, 4)),
        {s: 4.1, w: 1.0, y: [0.75, 3.4], o: DOOR()},
        {s: 4.1, w: 1.0, y: [3.5, 4.9], o: SASH(1, 1)},
        ...cells(C181, 1.0, [[5.6, 8.6]], SASH(2, 3)),
        ...cells(C181, 1.0, [[9.4, 10.95]], SASH(2, 2)),
        ...cells(C181, 0.95, [[11.7, 12.9]], SASH(2, 2)),
      ]},
      {s: [5.65, 11.45], bands: [[99, C.stucco]], wins: [
        {s: 6.6, w: 1.0, y: [0.75, 3.25], o: DOOR(C.dark)},
        ...cells([8.3, 10.0], 1.1, [[1.5, 4.4]], {...SASH(2, 4, C.dark), bars: [2.1]}),
        ...cells(C183, 1.1, [[5.6, 8.5]], SASH(2, 3, C.dark)),
        ...cells(C183, 1.1, [[9.3, 10.75]], SASH(2, 2, C.dark)),
      ]},
    ],
    extra: (t, F) => {
      // 181: the saltire fanlight, French balconies, the cornice; a low stoop
      for (const k of [-1, 1]) {
        poly(t, F.f, 4.1, 3.5, ([[-0.43, 0.05], [-0.37, 0.05], [0.43, 1.35], [0.37, 1.35]] as [number, number][]).map(([x, y]) => [x * k, y] as [number, number]), 0.06, C.white, -0.1);
      }
      for (const s of C181) {
        slab(t, F.f, s, 5.6, 1.15, 0.06, 0.3, C.iron, 0);
        slab(t, F.f, s, 6.25, 1.15, 0.05, 0.3, C.iron, 0);
        for (let k = 0; k <= 6; k++) slab(t, F.f, s - 0.55 + k * 0.183, 5.66, 0.025, 0.6, 0.025, C.iron, 0.27);
      }
      cornice(t, F.f, 0, 5.65, 13.35, {h: 1.4, proj: 0.55, col: C.white});
      stoop(t, F.f, {t0: 3.45, t1: 4.75, top: 0.75, depth: 0.9, flights: [{t: 3.3, dir: -1, n: 2}], stone: C.plinth, rail: C.iron});
      // 183: the star-panel fanlight, the band at 12 m, the stepped gable with its window, round light and scroll crest
      slab(t, F.f, 6.6, 3.35, 1.1, 1.05, 0.1, C.dark, 0);
      poly(t, F.f, 6.6, 3.88, Array.from({length: 16}, (_, k) => { const r = k % 2 ? 0.12 : 0.36, a = k * Math.PI / 8; return [Math.sin(a) * r, Math.cos(a) * r] as [number, number]; }), 0.04, C.white, 0.1);
      slab(t, F.f, 8.55, 11.5, 5.8, 0.5, 0.2, C.stucco, 0);
      const cx = 8.55, th = 0.45;
      for (const tr of gable.tiers) slab(t, F.f, cx + (tr.t0 + tr.t1) / 2, tr.y0, tr.t1 - tr.t0, tr.y1 - tr.y0, th, C.stucco, -th);
      for (const cp of gable.copings) slab(t, F.f, cx + (cp.t0 + cp.t1) / 2, cp.y, cp.t1 - cp.t0, cp.h, th + 0.08, C.stucco, -th - 0.02);
      const e = 0.07, wy0 = 12.25, wy1 = 13.3;
      slab(t, F.f, cx, wy0 + e, 0.95, wy1 - wy0 - 2 * e, 0.04, C.dark, 0);
      for (const k of [-1, 1]) slab(t, F.f, cx + k * 0.51, wy0, e, wy1 - wy0, 0.07, C.frame, 0);
      for (const y of [wy0, (wy0 + wy1) / 2, wy1 - e]) slab(t, F.f, cx, y, 1.02, e, 0.07, C.frame, 0);
      oculus(t, F.f, cx, 13.85, 0.2, {ring: C.white, frame: C.frame, out: 0.02});
      poly(t, F.f, cx, gable.top, [[-0.55, 0], [0.55, 0], [0.4, 0.2], [0.15, 0.25], [0.1, 0.5], [-0.1, 0.5], [-0.15, 0.25], [-0.4, 0.2]], 0.3, C.stucco, -0.35);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    party(w) || w.len < 3.4 || w.yt - w.yb < 3.4 || Math.abs(w.n[0] * n[0] + w.n[1] * n[1]) < 0.5;
  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows = ([[2.0, 4.2], [5.2, 7.4], [8.4, 10.2], [11.0, 12.6]] as [number, number][]).filter(y => y[1] < w.yt - 0.6);
    return {bands: [[99, C.brick]], rows: rows.map(y => ({y, pitch: 2.4, w: 1.1, o: {...SASH(2, 2), depth: 0.12}}))};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [front],
    wall: C.brick,
    roof: C.tile,
    ledge: C.white,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
