import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, squareFrontTops, type Front, type P2, type Win} from './hand-block-kit';
import {houseShells, isParty} from './canal-ensemble-kit';
import {neckGable} from './neck-gable';
import source from './keizersgracht-529-537-footprints.json';
import {stoop} from './canal-front-kit';

/**
 * Keizersgracht 529, 535 and 537 (monument ensembles, lane mon-keizersgracht-529-537-20261211), on the inner side of the
 * Keizersgracht between the Nieuwe Spiegelstraat and the Vijzelstraat, fronts to the south-west. 531-533 between them (no
 * monument, the tall mansard house) stays to the tiles. Each front laid out from a rectified panorama across the canal
 * (b_20241203_0939_Track09_Sphere_00401..00403, December 2024, 45 m, leaf-off; artifacts/ns/rect.mts):
 *  - pand 0 0363100012176167 Keizersgracht 529 (rm 2378: "pand met gevel onder triglyfenlijst (XVIIIc). Deur,
 *    deuromlijsting, snijraam en -hek XIXa"): brown brick, three bays of white-framed sashes on a souterrain, bel-etage and two
 *    floors, the door in the right bay with its surround, fanlight and stoop, the white triglyph frieze and cornice, two white
 *    dormers on the roof.
 *  - pand 1 0363100012176164 Keizersgracht 535 (rm 2379: "pand met halsgeveltje (XVIIIa). Deuromlijsting XVIII") and pand 2
 *    0363100012176163 Keizersgracht 537 (rm 2380: "pand met halsgeveltje (XVIIIa). Snijraamhek XIX A"): a mirrored pair of
 *    narrow brown-brick neck gables, two windows a floor, the door on the outer side (535 left, 537 right), the neck with its
 *    hoist window and small oculus under a bell-shaped crown with white edging, claws on the shoulders.
 * Heights: crop metres less each pand's ground under the crop's assumed 0.4 m NAP (+0.15 m); roofs from 3DBAG (529 a saddle to
 * 16.7 m behind the cornice, 535/537 saddles running back from the neck, the low back wings).
 * Not drawn: the triglyph carving (plain blocks on the frieze), the fanlight tracery and its railing, the stoop railings, the
 * claws' carving.
 */
const C = {
  b529: 'brick',
  b535: 'red',
  stone: 'stone',
  hard: 'concrete',
  frame: 'frame',
  dark: 'dark',
  slate: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (frame: Col, cols = 2, rows = 2, more: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.16, edge: 0.07, bar: 0.045, frame, cols, rows, ...more});
const DOOR = (transom?: number): OpenOpts =>
  ({depth: 0.22, edge: 0.08, bar: 0.06, frame: C.frame, cols: 1, bars: transom === undefined ? [] : [transom], back: C.dark});
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts): Win[] => ys.flatMap(y => cols.map(s => ({s, w, y, o})));
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

/** a white dormer standing on the roof just behind the cornice: body, curved cap, the light in its face */
function dormer(b: BuildingTools, F: FR, s: number, y: number, w: number, h: number) {
  const set = 0.35, back = 1.2;
  slab(b, F.f, s, y, w, h, back, C.stone, -set - back);
  const cap: [number, number][] = [[-w / 2 - 0.08, 0], [w / 2 + 0.08, 0]];
  for (let k = 0; k <= 8; k++) cap.push([(w / 2 + 0.08) * Math.cos(k * Math.PI / 8), 0.3 * Math.sin(k * Math.PI / 8)]);
  poly(b, F.f, s, y + h, cap.slice(2), back + 0.1, C.stone, -set - back - 0.05);
  slab(b, F.f, s, y + 0.2, w * 0.6, h - 0.45, 0.06, C.dark, -set - 0.01);
}

export function buildKeizersgracht529537(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  // the canal front line (south-west face), s from 529's party line with 527
  const A: P2 = [-6.12, 0.87];
  const U = norm2(0.7245, 0.6893);
  const N: P2 = [-U[1], U[0]];
  const L = 22.34;
  const rings = raw0.nativeRings;
  const shells = houseShells(feet, raw0.surfacePand, rings, {a: A, n: N}, {
    0: {depth: 14.5, eaves: 14.0, ridge: 16.7, run: 3, backEaves: 12},
    1: {depth: 8.5, eaves: 10.9, ridge: 14.0, across: true, rear: 3.0},
    2: {depth: 8.5, eaves: 10.9, ridge: 14.0, across: true, rear: 3.0},
  });
  const partyWall = isParty(shells.party);
  // the necks: their wall squared to the crown's cornice, the shoulders either side following the roof
  const n535 = 16.74, n537 = 20.47, half = 1.0;
  const squared = squareFrontTops(shells.surfaces, {a: A, b: [A[0] + U[0] * L, A[1] + U[1] * L]},
    [{s0: n535 - half, s1: n535 + half, top: 13.35}, {s0: n537 - half, s1: n537 + half, top: 13.35}]);
  const src: Src = {...raw0, surfacePand: shells.pands, surfaces: squared};
  const white = (cols = 2, rows = 3, more: Partial<OpenOpts> = {}) => SASH(C.frame, cols, rows, more);

  // ---- 529: three bays, the door in the right one ----------------------------------------------------------------------
  const ax = [1.45, 3.85, 6.25];
  const seg529 = {
    s: [0, 7.41] as [number, number],
    bands: [[1.75, C.hard], [99, C.b529]] as [number, Col][],
    wins: [
      ...cells(ax.slice(0, 2), 1.05, [[0.4, 1.5]], {...white(2, 1), back: C.dark}),
      ...cells(ax.slice(0, 2), 1.3, [[2.05, 4.55]], white(2, 3)),
      {s: 6.2, w: 1.2, y: [0.05, 1.6], o: DOOR()},
      {s: 6.2, w: 1.0, y: [2.05, 4.45], o: DOOR()},
      {s: 6.2, w: 1.0, y: [4.6, 5.3], o: SASH(C.frame, 3, 1)},
      ...cells(ax, 1.3, [[7.05, 9.55]], white(2, 3)),
      ...cells(ax, 1.3, [[10.55, 12.15]], white(2, 2)),
    ],
  };
  // ---- 535 / 537: the mirrored neck-gable pair -------------------------------------------------------------------------
  const pair = (s0: number, s1: number, mid: number, doorLeft: boolean) => {
    const dS = doorLeft ? mid - 1.25 : mid + 1.25, wS = doorLeft ? mid + 0.55 : mid - 0.55;
    return {
      s: [s0, s1] as [number, number],
      // the brick runs down to a low plinth; the cellar door under the stoop's landing (recording_2025-06-16_06-21-55_00390)
      bands: [[0.25, C.hard], [99, C.b535]] as [number, Col][],
      wins: [
        {s: dS, w: 0.75, y: [0.05, 1.5] as [number, number], o: DOOR()},
        {s: wS + (doorLeft ? 0.15 : -0.15), w: 1.1, y: [0.3, 1.5] as [number, number], o: {...white(3, 2), back: C.dark}},
        {s: dS, w: 0.9, y: [2.0, 4.75] as [number, number], o: DOOR(2.1)},
        {s: wS, w: 1.4, y: [2.3, 4.6] as [number, number], o: white(2, 3)},
        ...cells([mid - 0.85, mid + 0.85], 1.15, [[6.1, 7.75], [8.45, 10.05]], white(2, 3)),
      ],
    };
  };
  const front: Front = {
    tag: 'w01-44', a: A, b: [A[0] + U[0] * L, A[1] + U[1] * L], n: N, ownEdge: true,
    segs: [seg529, pair(14.88, 18.6, n535, true), pair(18.6, L, n537, false)],
    extra: (t, F) => {
      // 529: door surround with its cornice, stoop, sills, the triglyph frieze and cornice, dormers
      for (const s of [5.55, 6.85]) slab(t, F.f, s, 1.75, 0.25, 3.65, 0.1, C.stone, 0);
      slab(t, F.f, 6.2, 5.4, 1.65, 0.25, 0.2, C.stone, 0);
      // the landing over the double cellar door, its flight down south with the scrolled rail (06-21-55_00393, June 2025)
      stoop(t, F.f, {t0: 5.3, t1: 7.1, top: 1.85, depth: 1.3, flights: [{t: 5.3, dir: -1, n: 6}], stone: C.hard, rail: C.slate});
      for (const s of ax) for (const y of [6.95, 10.45]) slab(t, F.f, s, y, 1.45, 0.08, 0.1, C.stone, 0);
      longBand(t, F, 0, 7.41, 12.65, 13.45, 0.06, C.stone);
      for (let s = 0.45; s < 7.2; s += 0.9) slab(t, F.f, s, 12.75, 0.3, 0.6, 0.05, C.stone, 0.06);
      longBand(t, F, 0, 7.41, 13.45, 14.05, 0.4, C.stone);
      for (const s of [1.45, 6.25]) dormer(t, F, s, 14.05, 1.6, 1.35);
      // 535 / 537: stoops, the shoulder ledge, the necks with claws and bell crowns, the oculus, white edging
      for (const [mid, doorLeft] of [[n535, true], [n537, false]] as [number, boolean][]) {
        const dS = doorLeft ? mid - 1.25 : mid + 1.25;
        // the flights of the pair descend towards each other, in front of the souterrain windows (06-21-55_00390)
        const t0 = Math.max(doorLeft ? 14.93 : 18.65, dS - 0.6), t1 = Math.min(doorLeft ? 18.55 : L - 0.05, dS + 0.6);
        stoop(t, F.f, {t0, t1, top: 1.95, depth: 1.2, flights: [doorLeft ? {t: t1, dir: 1, n: 5} : {t: t0, dir: -1, n: 5}], stone: C.hard, rail: C.slate});
        for (const s of [dS - 0.53, dS + 0.53]) slab(t, F.f, s, 1.95, 0.16, 2.9, 0.08, C.stone, 0);
        const x0 = doorLeft ? 14.88 : 18.6, x1 = doorLeft ? 18.6 : L;
        longBand(t, F, x0, x1, 10.75, 10.9, 0.08, C.stone);
        neckGable(t, F.f, {x0: x0 + 0.05, x1: x1 - 0.05, axis: mid, neckHalf: half, shoulderY: 10.9, clawTopY: 11.9,
          corniceY: 13.2, corniceH: 0.15, corniceHalf: 1.12, apexY: 14.3, crown: 'segment', thick: 0.35, footScroll: false},
        {wall: C.b535, trim: C.stone, neck: C.b535});
        // the hoist window and the oculus on the crown (the neck stands proud of the wall plane, the crown 15 cm further)
        slab(t, F.f, mid, 11.5, 0.95, 1.35, 0.05, C.frame, 0);
        slab(t, F.f, mid, 11.6, 0.75, 1.15, 0.1, C.dark, 0);
        slab(t, F.f, mid, 13.5, 0.36, 0.36, 0.05, C.stone, 0.15);
        slab(t, F.f, mid, 13.54, 0.28, 0.28, 0.1, C.dark, 0.15);
      }
    },
  };

  const pandCol: Col[] = [C.b529, C.b535, C.b535];
  const near = (x: number, z: number) => {
    let best = 0, bd = Infinity;
    rings.forEach((r, i) => r.forEach((p, k) => {
      const q = r[(k + 1) % r.length], dx = q[0] - p[0], dz = q[1] - p[1], L2 = dx * dx + dz * dz || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / L2)), d = Math.hypot(x - p[0] - t * dx, z - p[1] - t * dz);
      if (d < bd) { bd = d; best = i; }
    }));
    return best;
  };
  const exposed = (w: {n: P2; cx: number; cz: number}) => w.n[0] * N[0] + w.n[1] * N[1] > 0.95 && Math.abs((w.cx - A[0]) * N[0] + (w.cz - A[1]) * N[1]) < 0.6;
  // houseShells splits a front wall at its neighbours' roof corners: an opening across such a split is cut on both pieces
  for (const seg of front.segs) seg.wins = seg.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts: [front],
    wall: C.b529,
    roof: C.slate,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.b529,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: () => C.slate,
    wallFor: w => pandCol[near(w.cx, w.cz)],
    plain: w => partyWall(w) || !exposed(w) || w.len < 1.2,
  });
}
