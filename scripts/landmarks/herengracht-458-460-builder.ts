import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, type Front, type P2, type Win} from './hand-block-kit';
import {houseShells, isParty} from './canal-ensemble-kit';
import {stoop} from './canal-front-kit';
import source from './herengracht-458-460-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Herengracht 458 and 460, two double houses on the Golden Bend west of Sweerts de Landas (462, modelled as `sweederijck`)
 * (lane mon-nieuwe-spiegelstraat-2-18-20261211, monument ensembles). Each front laid out from a rectified panorama across the
 * canal (b_20241203_0939_Track01_Sphere_00172 for 460, _00175 for 458, December 2024, 41 m, leaf-off; artifacts/ns/rect.mts)
 * with the 2023 quay view (TMX7316010203-002970_pano_0009_000034) for the colours and the window railings:
 *  - pand 0 0363100012176238 Herengracht 460 (rm 1858): double house (17th c., rebuilt 18th and early 19th c.), brown brick
 *    front with corner lisenes and a middle risalit under a straight cornice with an attic; empire basement pui, stoop, door and
 *    window surrounds and window railings (register). Five axes: the stone door case with its transom, the round-headed window
 *    in a stone surround above it, white-framed sashes, the white entablature and the panelled attic, two end chimneys.
 *  - pand 1 0363100012176236 Herengracht 458 (rm 1857): double house with an 1875 front in traditional style, sandstone corner
 *    risalits and middle part with a fronton (register), very dark brick between. Five axes: festoons under the second-floor
 *    windows of the outer axes, a segmental hood over the door, the cornice, the segmental fronton over the middle part with two
 *    urns, a balustrade either side of it, attic panels with two small lights at the ends.
 * Heights: crop metres less each pand's ground above the crop's assumed 0.4 m NAP (460 +0.11 m, 458 -0.13 m); roofs from 3DBAG
 * (460 deck 19.6 m, 458 deck 18.5 m behind the attic and 20.8 m from 8.4 m back).
 * Not drawn: the festoons' and the fronton's carving (flat swags and a plain tympanum), the stoop railings, the door's fanlight
 * tracery (a plain transom).
 */
const C = {
  b460: 'greyBrick',
  b458: 'red',
  sand: 'sandstone',
  stone: 'stone',
  hard: 'concrete',
  door: 'ochre',
  frame: 'frame',
  dark: 'dark',
  slate: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (frame: Col, cols = 2, rows = 2, more: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.18, edge: 0.07, bar: 0.045, frame, cols, rows, ...slimSash(cols, rows), ...more});
const DOOR = (transom?: number, frame: Col = C.dark): OpenOpts =>
  ({depth: 0.24, edge: 0.08, bar: 0.06, frame, cols: 1, bars: transom === undefined ? [] : [transom], back: C.dark});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts, head?: number): Win[] =>
  ys.flatMap(y => cols.map(s => ({s, w, y, o, ...(head ? {head: {spring: y[1] - head, segmental: true}} : {})})));
const line = (a: P2, b: P2) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), U = norm2(b[0] - a[0], b[1] - a[1]); return {A: a, U, N: [-U[1], U[0]] as P2, L}; };
/** a segmental arc outline of chord w and rise r, `th` thick, its springing at 0 */
const arcBand = (w: number, r: number, th: number): [number, number][] => {
  const R = (w * w / 4 + r * r) / (2 * r), n = 10, outer: [number, number][] = [], inner: [number, number][] = [];
  for (let k = 0; k <= n; k++) {
    const x = -w / 2 + k * w / n, y = r - R + Math.sqrt(R * R - x * x);
    outer.push([x, y + th]); inner.push([x, y]);
  }
  return [...outer, ...inner.reverse()];
};
/** a solid segmental fronton: base w, rise r */
const arcSolid = (w: number, r: number): [number, number][] => {
  const R = (w * w / 4 + r * r) / (2 * r), n = 12, pts: [number, number][] = [];
  for (let k = 0; k <= n; k++) { const x = -w / 2 + k * w / n; pts.push([x, r - R + Math.sqrt(R * R - x * x)]); }
  return [[w / 2, 0], [-w / 2, 0], ...pts.slice(1, -1)];
};
/** a hanging festoon: a shallow crescent between two knots */
const SWAG: [number, number][] = [[-0.55, 0.4], [-0.4, 0.12], [-0.2, 0.02], [0, 0], [0.2, 0.02], [0.4, 0.12], [0.55, 0.4], [0.35, 0.28], [0, 0.18], [-0.35, 0.28]];
const URN: [number, number][] = [[-0.12, 0], [0.12, 0], [0.12, 0.08], [0.06, 0.14], [0.22, 0.3], [0.24, 0.48], [0.14, 0.66], [0.08, 0.72], [0.08, 0.82], [-0.08, 0.82], [-0.08, 0.72], [-0.14, 0.66], [-0.24, 0.48], [-0.22, 0.3], [-0.06, 0.14], [-0.12, 0.08]];
function balustrade(b: BuildingTools, F: FR, s0: number, s1: number, y0: number, y1: number, c: Col, pitch = 0.3, out = -0.3) {
  slab(b, F.f, (s0 + s1) / 2, y0, s1 - s0, 0.2, 0.3, c, out);
  slab(b, F.f, (s0 + s1) / 2, y1 - 0.18, s1 - s0, 0.18, 0.3, c, out);
  const n = Math.max(1, Math.round((s1 - s0) / pitch));
  for (let k = 0; k < n; k++) slab(b, F.f, s0 + (k + 0.5) * (s1 - s0) / n, y0 + 0.2, 0.12, y1 - y0 - 0.38, 0.12, c, out + 0.09);
}

export function buildHerengracht458460(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  // the canal fronts, east end to west end (s from 460's party line with 462)
  const K0 = line([12.28, -2.29], [1.45, -12.43]);
  const K1 = line([1.45, -12.43], [-9.41, -22.58]);
  const rings = raw0.nativeRings;
  const shells = houseShells(feet, raw0.surfacePand, rings, {a: K0.A, n: K0.N}, {
    // 460: 3DBAG's deck at 19.6 m; across the canal only the chimneys show over the attic, so the slope rises over 6 m
    0: {depth: 16, eaves: 17.0, ridge: 19.6, run: 6, rear: 11.9},
    // 458: a flat deck at 18.5 m behind the attic (3DBAG), the 20.8 m back part from 8.4 m behind the front
    1: {depth: 8.4, eaves: 15.35, ridge: 18.5, run: 3.2, rear: 20.8},
  });
  const partyWall = isParty(shells.party);
  const src: Src = {...raw0, surfacePand: shells.pands, surfaces: shells.surfaces};
  const white = (cols = 2, rows = 3, more: Partial<OpenOpts> = {}) => SASH(C.frame, cols, rows, more);

  // ---- 460: brown brick, five axes, the stone middle risalit -------------------------------------------------------------
  const ax0 = [1.55, 4.4, 7.35, 10.45, 13.4], out0 = [1.55, 4.4, 10.45, 13.4];
  const f460: Front = {
    tag: 'w01-43', a: K0.A, b: [K0.A[0] + K0.U[0] * K0.L, K0.A[1] + K0.U[1] * K0.L], n: K0.N, ownEdge: true,
    segs: [{
      s: [0, K0.L],
      bands: [[2.0, C.hard], [14.2, C.b460], [99, C.stone]],
      wins: [
        ...cells(out0, 1.2, [[0.3, 1.5]], {...white(2, 1), back: C.dark}),
        ...cells(out0, 1.35, [[2.2, 5.2]], white(2, 3)),
        {s: 7.35, w: 1.0, y: [0.05, 1.8], o: DOOR()},
        {s: 7.35, w: 1.6, y: [2.1, 4.8], o: {...DOOR(undefined, C.door), back: C.door}},
        {s: 7.35, w: 1.6, y: [5.05, 5.75], o: SASH(C.frame, 2, 1)},
        ...cells(out0, 1.35, [[7.5, 10.2]], white(2, 3)),
        {s: 7.35, w: 1.5, y: [7.5, 10.9], o: white(2, 3), head: {spring: 10.3, segmental: true}},
        ...cells(ax0, 1.3, [[11.8, 13.3]], white(2, 2)),
      ],
    }],
    extra: (t, F) => {
      // corner lisenes, the window railings of the bel-etage
      for (const s of [0.25, K0.L - 0.25]) slab(t, F.f, s, 2.0, 0.5, 12.2, 0.07, C.b460, 0);
      for (const s of out0) for (const y of [2.3, 2.85]) slab(t, F.f, s, y, 1.35, 0.04, 0.1, C.dark, 0);
      // the stone door case: pilasters, entablature; the round-headed window's surround and cornice
      for (const s of [5.7, 9.0]) slab(t, F.f, s, 2.0, 0.75, 4.6, 0.14, C.stone, 0);
      slab(t, F.f, 7.35, 6.6, 4.2, 0.45, 0.3, C.stone, 0);
      for (const s of [6.25, 8.45]) slab(t, F.f, s, 7.05, 0.5, 4.4, 0.1, C.stone, 0);
      poly(t, F.f, 7.35, 10.35, arcBand(2.7, 0.55, 0.3), 0.1, C.stone, 0);
      slab(t, F.f, 7.35, 11.45, 3.0, 0.3, 0.22, C.stone, 0);
      // the double stoop: the landing before the door on its hardstone cheeks, the cellar door under it, a flight down each side
      // along the front, the scrolled iron railing (b_20241203_0939_Track01_Sphere_00904, December 2024)
      stoop(t, F.f, {t0: 5.65, t1: 9.05, top: 2.05, depth: 1.6, flights: [{t: 5.65, dir: -1, n: 7}, {t: 9.05, dir: 1, n: 7}], stone: C.hard, rail: C.slate});
      // entablature: frieze and cornice; the attic's panels; chimneys
      longBand(t, F, 0, K0.L, 14.2, 14.85, 0.08, C.stone);
      longBand(t, F, 0, K0.L, 14.85, 15.4, 0.5, C.stone);
      for (const s of ax0) slab(t, F.f, s, 15.75, 1.6, 0.9, 0.05, C.stone, 0);
      longBand(t, F, 0, K0.L, 16.8, 17.0, 0.12, C.stone);
      for (const s of [1.0, 13.7]) slab(t, F.f, s, 17.0, 0.6, 1.3, 0.6, C.stone, -1.2);
    },
  };

  // ---- 458: sandstone corner risalits and middle part, very dark brick between, the fronton ------------------------------
  const L1 = K1.L;
  const brick = [[2.4, C.sand], [99, C.b458]] as [number, Col][];
  const sandAll = [[99, C.sand]] as [number, Col][];
  const f458: Front = {
    tag: 'w01-43', a: K1.A, b: [K1.A[0] + K1.U[0] * L1, K1.A[1] + K1.U[1] * L1], n: K1.N, ownEdge: true,
    segs: [
      {s: [0, 0.7], bands: sandAll, wins: []},
      {s: [0.7, 5.0], bands: brick, wins: [
        ...cells([1.85, 3.95], 1.3, [[0.35, 1.9]], {...white(2, 1), back: C.dark}),
        ...cells([1.85, 3.95], 1.25, [[3.4, 6.9], [8.1, 11.6]], white(2, 3)),
        ...cells([1.85, 3.95], 1.25, [[12.4, 14.1]], white(2, 2)),
      ]},
      {s: [5.0, 9.81], bands: sandAll, wins: [
        {s: 7.4, w: 1.0, y: [0.05, 2.0], o: DOOR()},
        {s: 7.4, w: 1.5, y: [2.45, 6.0], o: DOOR(2.85)},
        {s: 7.4, w: 1.6, y: [8.1, 11.7], o: white(2, 3)},
        {s: 7.4, w: 1.3, y: [12.4, 14.1], o: white(2, 2)},
      ]},
      {s: [9.81, 14.15], bands: brick, wins: [
        ...cells([10.85, 12.95], 1.3, [[0.35, 1.9]], {...white(2, 1), back: C.dark}),
        ...cells([10.85, 12.95], 1.25, [[3.4, 6.9], [8.1, 11.6]], white(2, 3)),
        ...cells([10.85, 12.95], 1.25, [[12.4, 14.1]], white(2, 2)),
      ]},
      {s: [14.15, L1], bands: sandAll, wins: []},
    ],
    extra: (t, F) => {
      // rustication courses on the corner risalits and the middle part, either side of its door and window column
      for (const [a, c] of [[0, 0.7], [5.0, 6.2], [8.6, 9.81], [14.15, L1]]) for (let y = 2.4; y < 14.3; y += 0.9) longBand(t, F, a, c, y, y + 0.08, 0.03, C.sand);
      // festoons under the outer second-floor windows, sills
      for (const s of [1.85, 3.95, 10.85, 12.95]) { poly(t, F.f, s, 7.2, SWAG, 0.06, C.stone, 0); slab(t, F.f, s, 3.25, 1.45, 0.12, 0.1, C.sand, 0); }
      // the door: surround and segmental hood; the middle window's frame
      for (const s of [6.45, 8.35]) slab(t, F.f, s, 2.4, 0.4, 3.7, 0.12, C.sand, 0);
      poly(t, F.f, 7.4, 6.4, arcBand(2.4, 0.45, 0.25), 0.3, C.sand, 0);
      for (const s of [6.4, 8.4]) slab(t, F.f, s, 8.0, 0.35, 3.8, 0.1, C.sand, 0);
      slab(t, F.f, 7.4, 11.8, 2.4, 0.25, 0.2, C.sand, 0);
      // the double stoop with the cellar door under its landing, a flight down each side, iron rails on stone posts
      // (b_20241203_0939_Track01_Sphere_00901, December 2024)
      stoop(t, F.f, {t0: 5.7, t1: 9.1, top: 2.4, depth: 1.7, flights: [{t: 5.7, dir: -1, n: 8}, {t: 9.1, dir: 1, n: 8}], stone: C.hard, rail: C.slate});
      // cornice
      longBand(t, F, 0, L1, 14.45, 14.9, 0.1, C.sand);
      longBand(t, F, 0, L1, 14.9, 15.35, 0.5, C.sand);
      // attic: solid panels at the ends with a small light each, balustrades either side of the fronton
      for (const [a, c] of [[0, 3.1], [11.71, L1]]) slab(t, F.f, (a + c) / 2, 15.35, c - a, 1.25, 0.35, C.sand, -0.35);
      for (const s of [1.6, 13.3]) slab(t, F.f, s, 15.55, 1.0, 0.85, 0.06, C.dark, -0.01);
      balustrade(t, F, 3.1, 5.0, 15.35, 16.4, C.sand);
      balustrade(t, F, 9.81, 11.71, 15.35, 16.4, C.sand);
      // the segmental fronton over the middle part, two urns at its feet
      slab(t, F.f, 7.4, 15.35, 4.81, 0.35, 0.5, C.sand, -0.5);
      poly(t, F.f, 7.4, 15.7, arcSolid(4.81, 1.3), 0.5, C.sand, -0.5);
      poly(t, F.f, 7.4, 15.7, arcBand(5.0, 1.35, 0.22), 0.2, C.sand, 0);
      for (const s of [5.3, 9.5]) poly(t, F.f, s, 16.4, URN, 0.4, C.sand, -0.3);
    },
  };

  const pandCol: Col[] = [C.b460, C.b458];
  const near = (x: number, z: number) => {
    let best = 0, bd = Infinity;
    rings.forEach((r, i) => r.forEach((p, k) => {
      const q = r[(k + 1) % r.length], dx = q[0] - p[0], dz = q[1] - p[1], L2 = dx * dx + dz * dz || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / L2)), d = Math.hypot(x - p[0] - t * dx, z - p[1] - t * dz);
      if (d < bd) { bd = d; best = i; }
    }));
    return best;
  };
  const fronts = [f460, f458];
  const lines = [K0, K1];
  const exposed = (w: {n: P2; cx: number; cz: number}) => lines.some(F => w.n[0] * F.N[0] + w.n[1] * F.N[1] > 0.95 && Math.abs((w.cx - F.A[0]) * F.N[0] + (w.cz - F.A[1]) * F.N[1]) < 0.6);
  buildHandBlock(b, {
    src: src as never,
    fronts,
    wall: C.b460,
    roof: C.slate,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.b460,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: () => C.slate,
    wallFor: w => pandCol[near(w.cx, w.cz)],
    plain: w => partyWall(w) || !exposed(w) || w.len < 2.5,
  });
}
