import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, longBand, retailBay, roofSlope, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {houseShells, isParty} from './canal-ensemble-kit';
import {bellGable, gableSeat} from './canal-gables';
import source from './herengracht-411-435-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Herengracht 411-435 / Leidsegracht block (4 panden anchored at Rijksmonument 518489 / BAG 0363100012171743).
 *
 * Re-review 2026-12-09 (lane rereview-ens-a-20261209): the Herengracht front w01-223 laid out from the rectified Gemeente
 * Amsterdam panorama (CC BY 4.0) recording_2025-06-16_06-42-40_00548 on a metre grid (s from the NW end at the Leidsegracht
 * corner, y from the pavement), cross-checked on TMX7316010203-002951_pano_0017_000299 (2022). Four houses on their BAG lots:
 *  - pand 3 (s 0..3.2): the corner house, dark brick over a white ground storey, one bay to the Herengracht, its roof hipped
 *    toward the canal under red pantiles, its long side on the Leidsegracht;
 *  - pand 2 (3.2..9.7, Johannes): brown brick, three bays, tall first-floor windows, a white crowning cornice at 16 m, the
 *    restaurant's green awning over the ground floor;
 *  - pand 0 (9.7..16.1, the 1898 house): red-brown brick over a grey ashlar basement with three iron-grilled openings, three
 *    mullioned windows on two storeys under light diaper-filled relieving arches between sandstone bands, a stepped gable
 *    from 13.6 m with a two-light window and stone copings;
 *  - pand 1 (16.1..22.4): brown brick over a white stucco souterrain, three bays on three storeys, a neck gable from 13.3 m
 *    with a two-light window.
 * The first pass laid the front out by rule (one window grid at shared rows) and drew a 5-bay black front with a stone base on
 * the corner house's Leidsegracht side. The side and rear walls' crops (w02, w05-w08) are close-ups of doorcases or a
 * scaffold wrap and cannot place a window: those walls take an inferred grid in dark brick over a white ground band, as the
 * Leidsegracht houses' close-ups show; walls standing against another listed house stay plain.
 * Roofs: each house redrawn whole from its BAG footprint (`houseShells`): saddles behind the gables, the corner house's ridge
 * along the Leidsegracht, Johannes flat behind its cornice, rear wings flat. Not drawn: the iron wall anchors, the arched
 * heads of the 1898 windows (square heads under the arch panels), the awning's lettering.
 */
const C = {
  brick: 'brick',
  red: 'red',
  charcoal: 'greyBrick',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  awning: 'bronze',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (cols = 2, rows = 2, bars: number[] = []): OpenOpts => ({depth: 0.17, edge: 0.08, bar: 0.05, frame: C.frame, cols, rows, ...slimSash(cols, rows), bars});
const DOOR = (back: Col = C.dark, transom = 2.3): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [transom], back});
const GRILLE = (cols: number): OpenOpts => ({depth: 0.26, edge: 0.08, bar: 0.05, frame: C.dark, cols, rows: 3, back: C.dark});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts): Win[] => ys.flatMap(y => cols.map(s => ({s, w, y, o})));

/** A gable light on a gable solid (it stands before the wall plane): frame bars round a dark pane, `mull` mullions. */
function gableLight(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, out: number, mull = 0) {
  const e = 0.08;
  slab(b, F.f, s, y0 + e, w - 2 * e, y1 - y0 - 2 * e, 0.06, C.dark, out);
  for (const t of [s - w / 2 + e / 2, s + w / 2 - e / 2]) slab(b, F.f, t, y0, e, y1 - y0, 0.1, C.frame, out);
  for (const y of [y0, y1 - e]) slab(b, F.f, s, y, w - 2 * e, e, 0.1, C.frame, out);
  for (let k = 1; k <= mull; k++) slab(b, F.f, s - w / 2 + (w * k) / (mull + 1), y0 + e, 0.06, y1 - y0 - 2 * e, 0.1, C.frame, out);
}

export function buildHerengracht411435(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const street = {a: [-16.33, 5.29] as P2, n: norm2(-0.6805, 0.7327)};
  // each house whole from its BAG footprint; the corner house's ridge runs along the Leidsegracht
  // a gable stands on its house's cut-down front, 0.3 m past the party lines; the roof runs back from it
  const seat = {across: true, acrossOnFront: true, steps: [gableSeat([street.a[0] + street.n[1] * 15.8, street.a[1] - street.n[0] * 15.8], [street.a[0] + street.n[1] * 22.7, street.a[1] - street.n[0] * 22.7], 11.95)]};
  const roofs = houseShells(feet, raw0.surfacePand, raw0.nativeRings, street, {
    3: {depth: 99, eaves: 11.4, ridge: 12.5, street: {a: [-16.3, 5.2], n: norm2(-0.811, -0.585)}},
    2: {depth: 14, eaves: 16.4, ridge: 16.4, rear: 12.0},
    0: {depth: 11, eaves: 13.6, ridge: 17.0, rear: 12.0},
    1: {depth: 12.2, eaves: 12.55, ridge: 15.8, rear: 11.5, ...seat},
  });
  const partyWall = isParty(roofs.party);
  const src: Src = {...raw0, surfacePand: roofs.pands, surfaces: roofs.surfaces};

  const fW01: Front = {
    tag: 'w01-223',
    a: [-16.33, 5.29],
    b: [0.10, 20.56],
    n: norm2(-0.6805, 0.7327),
    ownEdge: true, joinSplit: true,
    segs: [
      { // pand 3, the corner house: white ground storey with its door, one bay of windows in dark brick
        s: [0, 3.2],
        bands: [[4.2, C.stone], [99, C.charcoal]],
        wins: [
          {s: 1.6, w: 1.0, y: [0.2, 3.4], o: DOOR(C.dark, 2.6)},
          ...cells([1.6], 1.0, [[5.5, 7.0], [8.0, 9.6]], SASH(2, 2)),
        ],
      },
      { // pand 2, Johannes: door and two restaurant windows under the awning, three bays on three storeys
        s: [3.2, 9.7],
        bands: [[0.3, C.plinth], [99, C.brick]],
        wins: [
          {s: 3.85, w: 0.8, y: [0.3, 3.2], o: DOOR(C.dark, 2.5)},
          // the restaurant's two windows: open retail bays (live retail, 2D sweep 2026-12-18)
          retailBay(5.2, 1.5, [0.5, 3.2]),
          retailBay(7.35, 1.5, [0.5, 3.2]),
          ...cells([4.48, 6.54, 8.51], 1.1, [[4.2, 8.0]], SASH(2, 1, [2.7])),
          ...cells([4.48, 6.54, 8.51], 1.1, [[9.4, 11.8], [12.9, 14.9]], SASH(2, 2)),
        ],
      },
      { // pand 0, the 1898 house: ashlar basement with three grilled openings, three mullioned windows on two storeys
        s: [9.7, 16.1],
        bands: [[3.25, C.plinth], [99, C.red]],
        wins: [
          {s: 10.95, w: 0.75, y: [0.3, 2.4], o: GRILLE(2)},
          {s: 12.75, w: 1.35, y: [0.3, 2.4], o: GRILLE(3)},
          {s: 14.45, w: 0.7, y: [0.3, 2.4], o: GRILLE(2)},
          ...cells([11.3, 13.0, 14.68], 1.25, [[3.6, 7.4]], SASH(2, 1, [2.6, 3.2])),
          ...cells([11.3, 13.0, 14.68], 1.25, [[8.9, 12.0]], SASH(2, 1, [2.2])),
        ],
      },
      { // pand 1: white stucco souterrain with basement lights, three bays on three storeys, the door in the right bay
        // storeys and the bell gable read off TMX7316010203-001975_pano_0000_000539 (January 2021)
        s: [16.1, 22.4],
        bands: [[2.3, C.stone], [99, C.brick]],
        wins: [
          ...cells([17.36, 19.46, 21.56], 1.0, [[0.5, 1.7]], SASH(2, 1)),
          ...cells([17.36, 19.46], 1.3, [[2.75, 5.0]], SASH(3, 3)),
          {s: 21.56, w: 1.1, y: [2.4, 5.0], o: DOOR(C.dark, 1.9)},
          ...cells([17.36, 19.46, 21.56], 1.3, [[5.8, 8.2], [8.95, 11.0]], SASH(3, 3)),
        ],
      },
    ],
    extra: (tools, F) => {
      // pand 3: white cornice over the ground storey
      longBand(tools, F, 0, 3.2, 4.0, 4.25, 0.12, C.stone);
      // pand 2: the green awning, the white crowning cornice
      slab(tools, F.f, 6.2, 3.3, 6.2, 0.7, 1.2, C.awning, -0.1);
      longBand(tools, F, 3.2, 9.7, 15.8, 16.4, 0.35, C.stone);
      // pand 0: the basement cornice, sandstone bands, light diaper panels in the relieving arches over each window
      longBand(tools, F, 9.7, 16.1, 3.2, 3.5, 0.25, C.stone);
      for (const [y0, y1] of [[7.45, 7.6], [8.6, 8.8], [12.05, 12.2], [13.25, 13.6]]) longBand(tools, F, 9.7, 16.1, y0, y1, 0.08, C.stone);
      for (const s of [11.3, 13.0, 14.68]) for (const y of [7.75, 12.35]) slab(tools, F.f, s, y, 1.3, 0.65, 0.1, C.stone, -0.05);
      // pand 0: stepped gable, four tiers with stone copings, a two-light window
      const tiers: [number, number, number, number][] = [[9.8, 16.0, 13.6, 14.6], [10.3, 15.5, 14.6, 15.5], [10.9, 14.9, 15.5, 16.4], [11.6, 14.4, 16.4, 17.3]];
      tiers.forEach(([s0, s1, y0, y1], k) => {
        slab(tools, F.f, (s0 + s1) / 2, y0, s1 - s0, y1 - y0, 0.4, C.red, -0.4);
        // copings on the step treads only (the next tier stands on the middle)
        const next = tiers[k + 1], treads: [number, number][] = next ? [[s0 - 0.05, next[0]], [next[1], s1 + 0.05]] : [[s0 - 0.05, s1 + 0.05]];
        for (const [t0, t1] of treads) slab(tools, F.f, (t0 + t1) / 2, y1 - 0.04, t1 - t0, 0.16, 0.52, C.stone, -0.45);
      });
      gableLight(tools, F, 13.0, 1.3, 13.9, 15.1, 0.03, 1);
      // pand 1: white stucco cornice over the souterrain, neck gable with a two-light window
      longBand(tools, F, 16.1, 22.4, 2.2, 2.4, 0.12, C.stone);
      bellGable(tools, F.f, {x0: 16.13, x1: 22.37, axis: 19.46, neckHalf: 1.32, shoulderY: 12.55, clawTopY: 15.4, corniceY: 16.1, corniceH: 0.3, corniceHalf: 1.42, apexY: 17.0, thick: 0.45},
        {flush: true, brick: C.brick, stone: C.stone, frame: C.frame, footY: 11.95, feet: {kind: 'carved', w: 0.8, h: 0.5}, lights: [{s: 19.46, w: 1.35, y: [12.05, 13.3], cols: 3, rows: 3, sill: C.stone}, {s: 19.46, w: 0.7, y: [14.35, 15.05], cols: 1}]});
      drawHoistBeam(tools, F, 19.46, 15.75, {c: C.stone, hookC: C.dark, hook: {}});
    },
  };

  // the row's SE end against #417 within the front houses' depth: a party wall, plain (the NW end is the Leidsegracht side)
  const along: P2 = norm2(0.10 + 16.33, 20.56 - 5.29);
  const depthOf = (w: {cx: number; cz: number}) => -((w.cx + 16.33) * street.n[0] + (w.cz - 5.29) * street.n[1]);
  const isSeEnd = (w: {n: P2; cx: number; cz: number}) => w.n[0] * along[0] + w.n[1] * along[1] > 0.9 && depthOf(w) < 14;
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    partyWall(w) || isSeEnd(w) || w.len < 3.0 || w.yt - w.yb < 3.4;

  // the Leidsegracht side and rear walls: dark brick over a white ground band, window rows on the storeys (inferred)
  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows = ([[3.7, 5.9], [6.8, 8.9], [9.7, 11.6], [12.4, 14.2]] as [number, number][]).filter(y => y[1] < w.yt - 0.5);
    return {
      bands: w.yb < 0.5 ? [[3.2, C.stone], [99, C.charcoal]] : [[99, C.charcoal]],
      rows: rows.map(y => ({y, pitch: 2.5, w: 1.1, o: {...SASH(2), depth: 0.15}})),
    };
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fW01],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
