import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, roofSlope, type Front, type P2, type Win} from './hand-block-kit';
import {houseShells, isParty} from './canal-ensemble-kit';
import source from './brouwersgracht-158-160-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Brouwersgracht 158-160 with the corner warehouse Korte Prinsengracht 103-111 (monument ensembles, lane
 * mon-korte-prinsengracht-20261209): three BAG panden where the Brouwersgracht meets the Korte Prinsengracht. Pand 0 =
 * Korte Prinsengracht 103-111 (rijksmonument 4698, "De Twee Stokvissen", 1772: point gables with scrolls and curved copings
 * on the canal front and on the side, the canal gable with a 'kool' crown), pand 1 = Brouwersgracht 160 "Tromsoe", pand 2 =
 * Brouwersgracht 158 "Hammerfest" (gemeentelijk monument 211001: A. Smit & Zoon's double warehouse of 1891-92, brick with
 * yellow bands, small round-arched windows round a hoist column, 160 under a wide overhang on consoles with a mansard, the
 * higher 158 under the same overhang raked round its hipped roof).
 *
 * Laid out from rectified Gemeente Amsterdam panoramas (CC BY 4.0) on a metre grid:
 *  - the Brouwersgracht front from across the canal, recording_2025-06-16_03-46-32_00310 (the corner house and 160) and the
 *    leaf-off b_20241203_0939_Track06_Sphere_00393 (158 behind the canal tree), checked on the close
 *    recording_2025-06-16_03-46-32_02113; these captures carry no camera height, so heights were calibrated on the corner
 *    house's own floors against its side (y = 1.06 x label + 0.95) and widths on the BAG corner (the 160/158 party line
 *    reads 0.55 m nearer the corner than BAG puts it: the photo wins, the BAG ring is moved);
 *  - the Korte Prinsengracht side of the corner warehouse from TMX7316010203-002989_pano_0001_000141 (2023-03-06, leaf-off,
 *    published camera height; heights = NAP - 1.21 m, this pand's ground), cross-checked on b_20241121_1354_Track01_Sphere_00537.
 * s runs from each front's left end as seen from the street: the canal front from the corner, the side from Korte
 * Prinsengracht 101.
 * Roofs: one per house (`houseShells`): the corner warehouse a saddle along the Korte Prinsengracht whose canal end is the
 * point gable (its wedge behind the 160 party flat at 15 m, as 3DBAG has it), 160 a mansard behind the overhang, 158 a hipped
 * roof (`across`, a flat top) over its raked front.
 * Not drawn: the faded painted names TROMSOE / HAMMERFEST (only partly legible, register 211001), the shop's lettering board
 * text, lamps and the street sign.
 */
const C = {
  corner: 'brick', // KP 103-111, the canal gable
  side: 'greyBrick', // KP 103-111, the dark-painted side
  smit: 'red', // 158-160 brick
  yellow: 'ochre', // yellow facing-brick bands
  stone: 'stone',
  hard: 'concrete', // hardsteen piers and sills
  frame: 'frame',
  dark: 'dark',
  green: 'green', // dark green shopfronts, loading doors, the overhang
  slate: 'slate',
  tile: 'copper',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (cols = 2, rows = 4): OpenOpts => ({depth: 0.17, edge: 0.07, bar: 0.04, frame: C.frame, cols, rows, ...slimSash(cols, rows)});
const DARK = (cols = 1, rows = 2): OpenOpts => ({depth: 0.2, edge: 0.07, bar: 0.05, frame: C.green, cols, rows, sill: C.hard});
const DOOR = (back: Col = C.green, transom?: number, cols = 1, frame: Col = C.frame): OpenOpts =>
  ({depth: 0.24, edge: 0.08, bar: 0.06, frame, cols, bars: transom === undefined ? [] : [transom], back});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts): Win[] => ys.flatMap(y => cols.map(s => ({s, w, y, o})));
/** a round-arched opening (segmental head, rise a hair under half the width: the kit's arc flips at exactly w/2) */
const arched = (s: number, w: number, y: [number, number], o: OpenOpts): Win => ({s, w, y, o, head: {spring: y[1] - w * 0.48, seg: 6, segmental: true}});
/** a dormer light on a box face at `out`: the dark pane, white bars round it standing 6 cm proud (no coplanar faces) */
function light(b: BuildingTools, F: FR, s: number, y0: number, w: number, h: number, out: number) {
  const e = 0.08;
  slab(b, F.f, s, y0 + e, w - 2 * e, h - 2 * e, 0.09, C.dark, out);
  for (const t of [s - w / 2 + e / 2, s + w / 2 - e / 2]) slab(b, F.f, t, y0, e, h, 0.16, C.frame, out);
  for (const y of [y0, y0 + h - e]) slab(b, F.f, s, y, w - 2 * e, e, 0.16, C.frame, out);
}
/** canal-front heights: the uncalibrated panorama label to model metres (see the header) */
const yB = (label: number) => Math.round((1.06 * label + 0.95) * 100) / 100;

export function buildBrouwersgracht158160(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  // the canal front: from the corner (-7.26, 7.76) to Brouwersgracht 156 (4.88, 19.06); the side: from KP 101 to the corner
  const A: P2 = [-7.26, 7.76];
  const U = norm2(12.14, 11.3);
  const N: P2 = [-U[1], U[0]];
  const AK: P2 = [1.28, -7.02];
  const UK = norm2(-8.54, 14.78);
  const NK: P2 = [-UK[1], UK[0]];
  const at = (s: number): P2 => [A[0] + U[0] * s, A[1] + U[1] * s];
  // the 160/158 party line meets the canal front at s 10.45 (photo), not BAG's 11.0
  const party = at(10.45);
  const rings = raw0.nativeRings.map(r => r.flatMap(p => (Math.hypot(p[0] - 0.7, p[1] - 15.27) < 0.1 ? [party] : [[p[0], p[1]] as P2]))
    .filter((p, i, all) => i === 0 || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 1e-6));
  const roofs = houseShells(feet, raw0.surfacePand, rings, {a: A, n: N}, {
    0: {depth: 5.2, eaves: 13.9, ridge: 18.7, rear: 15.0, street: {a: AK, n: NK}},
    1: {depth: 12, eaves: 13.55, ridge: 15.9, run: 0.8},
    2: {depth: 12, eaves: 14.9, ridge: 16.8, run: 1.35, across: true},
  });
  const partyWall = isParty(roofs.party);
  const src: Src = {...raw0, surfacePand: roofs.pands, surfaces: roofs.surfaces};

  // Brouwersgracht 160 and 158: three columns round the hoist column, the same rows (158 has a fourth)
  const c160 = [6.4, 7.85, 9.3], c158 = [11.85, 13.5, 15.15];
  const smitRows: [number, number][] = [[4.8, 6.1], [8.0, 9.4], [10.9, 12.3]];
  const hoistRows: [number, number][] = [[3.95, 6.4], [7.3, 9.45], [10.2, 12.4]];
  const yellowAt = [4.66, 5.72, 7.2, 8.05, 9.0, 10.17, 10.9, 11.87, 12.72];
  const fCanal: Front = {
    tag: 'w02-222',
    a: A,
    b: at(16.58),
    n: N,
    ownEdge: true,
    segs: [
      { // KP 103-111, the canal gable: three bays, the door under its fanlight in the middle
        s: [0, 5.3],
        bands: [[99, C.corner]],
        wins: [
          ...cells([1.1, 4.26], 1.12, [[1.05, 3.65]], SASH(2, 4)),
          {s: 2.67, w: 1.12, y: [0.15, 2.7], o: DOOR(C.green)},
          {s: 2.67, w: 1.12, y: [2.75, 3.65], o: {...SASH(1, 1), back: C.dark}, head: {spring: 3.1, seg: 6, segmental: true}},
          ...cells([1.1, 2.67, 4.26], 1.12, [[4.67, 6.54], [7.6, 9.48], [10.49, 12.38]], SASH(2, 4)),
          {s: 2.67, w: 0.65, y: [14.12, 15.15], o: SASH(2, 3)},
          {s: 2.67, w: 0.65, y: [16.64, 17.68], o: SASH(2, 3)},
        ],
      },
      { // 160: the shop in a dark green front, the small arched windows, the hoist column of arched doors
        s: [5.3, 10.45],
        bands: [[99, C.smit]],
        wins: [
          {s: 6.15, w: 0.9, y: [0.1, 3.5], o: DOOR(C.dark, 2.75, 1, C.green)},
          {s: 7.85, w: 1.55, y: [0.1, 3.5], o: DOOR(C.dark, 2.75, 2, C.green)},
          {s: 9.55, w: 0.9, y: [0.1, 3.5], o: DOOR(C.dark, 2.75, 1, C.green)},
          ...[c160[0], c160[2]].flatMap(s => smitRows.map(y => arched(s, 0.68, y, DARK(1, 2)))),
          ...hoistRows.map(y => arched(c160[1], 1.26, y, DARK(2, 3))),
        ],
      },
      { // 158: the hardsteen shop pui, the same rows and a fourth under the raked overhang
        s: [10.45, 16.58],
        bands: [[99, C.smit]],
        wins: [
          {s: 11.25, w: 0.75, y: [1.0, 3.2], o: DARK(1, 2)},
          {s: 13.3, w: 2.3, y: [0.1, 3.3], o: DOOR(C.dark, 2.6, 3, C.green)},
          {s: 15.35, w: 0.95, y: [0.15, 3.0], o: DOOR(C.green, 2.3)},
          ...[c158[0], c158[2]].flatMap(s => [...smitRows, [13.75, 14.8] as [number, number]].map(y => arched(s, 0.68, y, DARK(1, 2)))),
          ...[...hoistRows, [13.3, 15.25] as [number, number]].map(y => arched(c158[1], 1.26, y, DARK(2, 3))),
        ],
      },
    ],
    extra: (tools, F) => {
      // the corner gable: white scrolls at the shoulders, white curved copings, the 'kool' crown and hoist hood, two oculi
      const ax = 2.67, top = 18.7;
      for (const d of [-1, 1]) {
        const x0 = ax + d * 2.65, x1 = ax + d * 1.9;
        // the coping: a white strip along the gable edge from the shoulder to the crown, slightly hollow (two pieces)
        const mid: [number, number] = [ax + d * 1.1, 17.0];
        for (const [p, q] of [[[x1, 15.25], mid], [mid, [ax + d * 0.45, 18.35]]] as [[number, number], [number, number]][]) {
          const L = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / L * 0.22 * -d, ny = (q[0] - p[0]) / L * 0.22 * -d;
          const pts: [number, number][] = [[p[0] - ax, p[1] - 13.0], [q[0] - ax, q[1] - 13.0], [q[0] - ax + nx, q[1] - 13.0 + ny], [p[0] - ax + nx, p[1] - 13.0 + ny]];
          poly(tools, F.f, ax, 13.0, d > 0 ? pts.slice().reverse() : pts, 0.32, C.stone, 0.02);
        }
        // the scroll block at the shoulder
        slab(tools, F.f, (x0 + x1) / 2, 15.1, Math.abs(x0 - x1), 0.35, 0.4, C.stone, 0);
        const roll = Array.from({length: 10}, (_, k) => { const a = 2 * Math.PI * k / 10; return [0.33 * Math.cos(a), 0.4 + 0.33 * Math.sin(a)] as [number, number]; });
        poly(tools, F.f, (x0 + x1) / 2, 15.4, roll, 0.4, C.stone, 0);
        // an oculus each side of the lower gable window
        const ring = Array.from({length: 10}, (_, k) => { const a = 2 * Math.PI * k / 10; return [0.2 * Math.cos(a), 0.2 + 0.2 * Math.sin(a)] as [number, number]; });
        poly(tools, F.f, ax + d * 1.6, 14.25, ring, 0.05, C.dark, 0.01);
      }
      // the crown: a white pedestal and a round 'kool' over the apex, the hoist hood under it
      slab(tools, F.f, ax, top - 0.25, 1.2, 0.5, 0.5, C.stone, -0.05);
      const kool = Array.from({length: 13}, (_, k) => { const a = Math.PI * k / 12; return [0.7 * Math.cos(a), 0.95 * Math.sin(a)] as [number, number]; });
      poly(tools, F.f, ax, top + 0.25, kool, 0.5, C.stone, -0.05);
      slab(tools, F.f, ax, 17.95, 0.5, 0.18, 0.5, C.stone, 0);
      // the window heads: shallow brick relieving arches read as dark headers over the sashes
      for (const s of [1.1, 2.67, 4.26]) for (const y of [6.54, 9.48, 12.38]) slab(tools, F.f, s, y + 0.06, 1.3, 0.2, 0.04, C.side, 0);
      // a stone step before the door
      slab(tools, F.f, 2.67, 0, 1.5, 0.15, 0.5, C.hard, 0);

      // 160 and 158: yellow bands, the dotted sill courses, the shop beams and hardsteen piers
      for (const y of yellowAt) longBand(tools, F, 5.3, 16.58, y, y + (y === 7.2 || y === 10.17 ? 0.18 : 0.1), 0.05, C.yellow);
      longBand(tools, F, 10.45, 16.58, 13.2, 13.34, 0.05, C.yellow);
      longBand(tools, F, 5.3, 10.45, 3.5, 3.9, 0.12, C.green);
      longBand(tools, F, 10.45, 16.58, 3.3, 3.9, 0.12, C.green);
      for (const [s, w] of [[10.62, 0.34], [12.0, 0.25], [14.6, 0.25], [16.35, 0.46]] as [number, number][]) slab(tools, F.f, s, 0, w, 3.27, 0.14, C.hard, 0);
      slab(tools, F.f, 5.48, 0, 0.36, 3.47, 0.1, C.hard, 0);
      // 160: the wide dark overhang on consoles, the mansard dormer with its railing
      slab(tools, F.f, 7.88, 13.2, 5.15, 0.36, 0.7, C.green, 0);
      for (let t = 5.55; t < 10.3; t += 0.78) slab(tools, F.f, t, 12.6, 0.16, 0.6, 0.45, C.green, 0);
      slab(tools, F.f, 7.9, 13.56, 1.7, 1.75, 0.9, C.slate, -1.0);
      light(tools, F, 7.9, 13.95, 1.5, 1.3, -0.1);
      slab(tools, F.f, 7.9, 15.31, 1.85, 0.12, 1.1, C.slate, -1.05);
      for (let t = 7.2; t <= 8.61; t += 0.12) slab(tools, F.f, t, 13.56, 0.025, 0.9, 0.025, C.green, 0.25);
      slab(tools, F.f, 7.9, 14.42, 1.5, 0.04, 0.04, C.green, 0.25);
      // 158: the overhang raked round its top (vertical to 14.9 at the party walls, flat at 16.8 between s 11.8 and 15.2)
      const o158: [number, number][] = [[10.45, 14.9], [11.8, 16.8], [15.2, 16.8], [16.58, 14.9]];
      for (let k = 0; k < 3; k++) {
        const [p, q] = [o158[k], o158[k + 1]], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const nx = -(q[1] - p[1]) / L * 0.24, ny = (q[0] - p[0]) / L * 0.24;
        const base = Math.min(p[1], q[1]);
        poly(tools, F.f, 0, base, [[p[0], p[1] - base], [q[0], q[1] - base], [q[0] + nx, q[1] - base + ny], [p[0] + nx, p[1] - base + ny]], 0.5, C.green, 0);
      }
      slab(tools, F.f, 10.53, 13.2, 0.16, 1.7, 0.5, C.green, 0);
      slab(tools, F.f, 16.5, 13.2, 0.16, 1.7, 0.5, C.green, 0);
    },
  };

  // the Korte Prinsengracht side of the corner warehouse (s from KP 101): dark-painted, small windows, the hoist column under
  // the side point gable (its claws, curved copings and arched crown), white cornices left and right of the gable
  const ky = (label: number) => Math.round((label - 0.88) * 100) / 100;
  const kCols = [0.9, 4.6, 7.8, 10.3];
  const fSide: Front = {
    tag: 'w01-300',
    a: AK,
    b: [AK[0] + UK[0] * 17.07, AK[1] + UK[1] * 17.07],
    n: NK,
    ownEdge: true,
    segs: [{
      s: [0, 17.07],
      bands: [[99, C.side]],
      wins: [
        ...cells(kCols, 0.7, [[ky(6.8), ky(7.8)], [ky(9.4), ky(10.4)], [ky(12.1), ky(13.1)]], SASH(2, 3)),
        ...cells([4.6, 7.8], 0.7, [[ky(3.9), ky(4.9)]], SASH(2, 3)),
        ...cells([15.7], 1.1, [[ky(6.0), ky(7.7)], [ky(9.0), ky(10.5)], [ky(11.7), ky(13.3)]], SASH(2, 4)),
        {s: 2.45, w: 1.5, y: [ky(2.0), ky(4.7)], o: DOOR(C.dark, ky(4.0) - ky(2.0))},
        {s: 6.2, w: 1.4, y: [ky(2.0), ky(4.9)], o: DOOR(C.green, undefined, 2)},
        ...[[5.9, 7.7], [8.3, 10.45], [11.1, 13.2]].map(([y0, y1]) => ({s: 6.2, w: 1.4, y: [ky(y0), ky(y1)] as [number, number], o: DOOR(C.dark, undefined, 2)})),
        {s: 6.2, w: 1.3, y: [ky(14.7), ky(15.7)], o: SASH(2, 2)},
        {s: 6.2, w: 0.65, y: [ky(16.4), ky(17.4)], o: SASH(2, 2)},
      ],
    }],
    extra: (tools, F) => {
      // the white cornices either side of the gable
      longBand(tools, F, 0, 3.75, ky(14.6), ky(15.0), 0.3, C.stone);
      longBand(tools, F, 8.75, 17.07, ky(14.6), ky(15.0), 0.3, C.stone);
      // the side gable: a plate standing before the roof slope, from the cornice to the apex, with white copings and claws
      const ax = 6.2, sh = ky(16.0), apex = ky(19.3);
      poly(tools, F.f, ax, ky(14.6), [[-2.45, 0], [2.45, 0], [2.45, sh - ky(14.6)], [0.55, apex - ky(14.6)], [-0.55, apex - ky(14.6)], [-2.45, sh - ky(14.6)]], 0.4, C.side, -0.02);
      for (const d of [-1, 1]) {
        const p: [number, number] = [d * 1.85, sh - apex], q: [number, number] = [d * 0.4, 0];
        const L = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / L * 0.2 * -d, ny = (q[0] - p[0]) / L * 0.2 * -d;
        const pts: [number, number][] = [p, q, [q[0] + nx, q[1] + ny], [p[0] + nx, p[1] + ny]];
        poly(tools, F.f, ax, apex, d > 0 ? pts.slice().reverse() : pts, 0.42, C.stone, 0.01);
        slab(tools, F.f, ax + d * 2.15, sh - 0.2, 0.6, 0.3, 0.45, C.stone, 0);
        const roll = Array.from({length: 10}, (_, k) => { const a = 2 * Math.PI * k / 10; return [0.3 * Math.cos(a), 0.35 + 0.3 * Math.sin(a)] as [number, number]; });
        poly(tools, F.f, ax + d * 2.15, sh + 0.05, roll, 0.45, C.stone, 0);
      }
      const arch = Array.from({length: 13}, (_, k) => { const a = Math.PI * k / 12; return [0.75 * Math.cos(a), 0.9 * Math.sin(a)] as [number, number]; });
      poly(tools, F.f, ax, apex - 0.1, arch, 0.42, C.stone, -0.02);
      // small white-framed dormers in the roof slope over the cornices, the roof lights
      for (const s of [0.9, 10.3, 15.7]) {
        slab(tools, F.f, s, 14.2, 0.95, 1.35, 1.1, C.slate, -1.4);
        light(tools, F, s, 14.5, 0.8, 1.0, -0.3);
        slab(tools, F.f, s, 15.55, 1.0, 0.1, 1.2, C.slate, -1.4);
      }
      // a stone step at the side door
      slab(tools, F.f, 2.45, 0, 1.7, 0.15, 0.4, C.hard, 0);
    },
  };

  const exposed = (w: {n: P2; cx: number; cz: number}) =>
    [[N, A], [NK, AK]].some(([n, p]) => w.n[0] * n[0] + w.n[1] * n[1] > 0.95 && Math.abs((w.cx - p[0]) * n[0] + (w.cz - p[1]) * n[1]) < 0.5);
  // houseShells splits a front wall at its neighbours' roof corners: an opening across such a split is cut on both pieces
  for (const F of [fCanal, fSide]) for (const seg of F.segs) seg.wins = seg.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal, fSide],
    wall: C.smit,
    roof: C.slate,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.smit,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 40 && Math.max(...s.rings[0].map(q => q[1])) < 17.2 ? C.tile : C.slate),
    plain: w => partyWall(w) || !exposed(w) || w.len < 2.5,
  });
}
