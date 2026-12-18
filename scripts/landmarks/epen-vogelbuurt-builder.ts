import type {BuildingTools} from './cultural-builders';
import {roofHeightAt, slab} from './nearbar-kit';
import {flushFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, mergeGableHalves, retailBay, roofSlope, stripDormer, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {type Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {dropDoubledWalls} from './leliman-tugela-builder';
import havikslaan from './epen-havikslaan-footprints.json';
import zwaluwstraat from './epen-zwaluwstraat-footprints.json';

/**
 * J.C. van Epen's 1920 housing block for the Algemeene Woningbouwvereniging between the Havikslaan, Eksterstraat, Zwaluwstraat
 * and Leeuwerikstraat (Vogelbuurt, Amsterdam-Noord; ordekaart object 14228, orde 1; the southern of the two blocks of
 * gemeentelijk monument 200715). 42 BAG panden: the 28 addressed houses are modelled as two parts on the complex frame
 * (block-complex-prepare --complex --surface-pand --party=shell --foot-to-ground); the 14 court sheds (no address) stay with the
 * building tiles.
 *  - epen-havikslaan (12 panden): Havikslaan 9-35, Eksterstraat 2 and Leeuwerikstraat 43-45;
 *  - epen-zwaluwstraat (16 panden): Zwaluwstraat 2-44, Eksterstraat 4-8 and Leeuwerikstraat 47.
 *
 * Register (200715): two storeys under hipped roofs with a broad overhang, chamfered street corners, three-sided oriels running
 * the full facade height up to the overhang, brown brick in Flemish bond, a plinth with a header course, the upper storey
 * corbelled out slightly, single, paired and fourfold entrances, a small shop with its entrance in the chamfered corner of the
 * Eksterstraat and Havikslaan, renewed red pantiles and (non-original) dormers; at the Leeuwerikstraat a gateway to the court
 * flanked by polygonal towers and tall chimneys.
 *
 * Fronts read off rectified Gemeente Amsterdam panoramas (CC BY 4.0, 2025-09-04, 50 px per metre, the crop's bottom row at the
 * street): the two long fronts from 12 m segment crops along the stated front line (artifacts/landmark-briefs/<id>/hav-*.jpg,
 * zw-*.jpg), the ends from the brief's crops (w08-311, w04-134, w17-134 of epen-havikslaan; w07-311, w08-134 of
 * epen-zwaluwstraat). Positions in `LAYOUTS` in metres from each front's left end as seen from the street.
 *  - White outer frames with red-brown sashes set in: two-light windows on both storeys, single lights beside the doors, the
 *    ground [1.3, 2.9] and upper [4.45, 6.0] rows; dark green doors with a white frame, single, paired or in fours.
 *  - The oriels: 3DBAG draws each as three facets 0.73 m proud (front 1.72 m, cheeks 1.03 m at 45 deg) to 6.4 m. The front facet
 *    takes a large light with a top light on each storey, each cheek a narrow light (zone `cheek`).
 *  - The broad white boxed eaves with a grey gutter on every street front; white flat-roofed dormers of two to four lights.
 *  - The corbel course over the ground floor and the header-course plinth: brick bands 4 cm proud.
 *  - Chimneys on the ridge (the register: ochre paint, the 2025 crops read brown brick).
 * The rows' roofs as 3DBAG measures them away from the dormers (probe across both rows): 45 deg from the 7.25 m street eaves to
 * an 11.35 m ridge 4.1 m in, then 0.95 m per metre down to the 8.6-8.7 m court eaves. 3DBAG's dormer and chimney lumps on the
 * slopes are brought down onto that profile (`clampLumps`) and drawn by hand; the gate's towers and tall chimneys (GATE) keep
 * their 3DBAG mass.
 * Not modelled: the round-arched gateway (no crop shows it: the 2025 views are behind a bush), the doors' lozenge lights and
 * wrought-iron hinges, the small panes, skylights, downpipes, the court elevations' back-houses and balconies (a plain two-storey
 * grid), the white overhang on the court side.
 */
const C = {brick: 'brick', dark: 'greyBrick', board: 'stone', frame: 'frame', sash: 'red', door: 'green', tile: 'copper',
  flat: 'slate', glass: 'glass', mural: 'blue'} as const satisfies Record<string, Col>;

type Src = Shell & {bagId: string; extraBagIds: string[]};

const GROUND: [number, number] = [1.3, 2.9], UPPER: [number, number] = [4.45, 6.0], DOOR: [number, number] = [0.3, 2.9];
const SASH = (h: number, cols = 2, o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.18, edge: 0.09, bar: 0.05, frame: C.frame, barCol: C.sash, cols, bars: [h * 0.72], ...o});
const win = (s: number, y: [number, number], cols: number): Win => ({s, w: cols === 1 ? 0.7 : cols === 2 ? 1.32 : cols === 3 ? 2.0 : 2.6, y, o: SASH(y[1] - y[0], cols)});
const door = (s: number): Win => ({s, w: 0.82, y: DOOR, o: {depth: 0.2, edge: 0.09, bar: 0.06, frame: C.frame, bars: [DOOR[1] - DOOR[0] - 0.45], back: C.door}});

/** Complex frame: u along the Havikslaan (north-west to south-east), n out to the south-west. */
const U: P2 = [0.7578, 0.6525], N: P2 = [-0.6525, 0.7578];
const at = (s: number, o: number): P2 => [s * U[0] + o * N[0], s * U[1] + o * N[1]];
/** The street lines: Havikslaan front o = 21.25 (s -42.65 to 41.0), Zwaluwstraat front o = -17.35 (s 42.64 to -42.72). */
const HAV_A = at(-42.65, 21.25), HAV_B = at(41.0, 21.25), ZW_A = at(42.64, -17.35), ZW_B = at(-42.72, -17.35);

/**
 * An explicit front: `a`, `b` its ends (left to right from the street), elements `kind:s` with s in metres from a.
 * W1/W2/W3: a window of 1/2/3 lights on both storeys; g1/g2/g3: ground only; u1/u2/u3: upper only; D: a door under a single
 * light; d: a door; S: a shop window; G: a dark board door (the corner shop's yard door); M: the painted board in the old shop
 * window; T: a short three-light upper window; dormers k2/k3/k4: white dormers of 2/3/4 lights; c: a chimney on the ridge.
 */
type Layout = {tag: string; a: P2; b: P2; els: string; eaves?: boolean; oriels?: boolean};
const LAYOUTS: Layout[] = [
  /** Havikslaan 9-35 (hav-00..06, recording_2025-09-04_06-44-53_01913 to _02426): the shop at the Eksterstraat corner, then
   * oriel pairs between door groups, mirrored at the Leeuwerikstraat end. */
  {tag: 'hav', a: HAV_A, b: HAV_B, eaves: true, oriels: true, els:
    'SB:1.87 u2:1.95 D:4.5 W2:6.35 D:8.0 W2:9.65 u2:12.05 d:11.5 d:12.6 ' +
    'd:21.0 d:22.0 d:23.3 d:24.3 u2:21.5 u2:23.6 d:32.7 d:33.7 u2:33.2 ' +
    'd:38.6 d:39.6 u2:39.1 W2:41.4 d:43.2 d:44.1 u2:43.7 d:49.1 d:50.05 u2:49.6 ' +
    'd:58.5 d:59.5 d:60.8 d:61.8 u2:59.0 u2:61.3 d:70.1 d:71.0 u2:70.5 ' +
    'W2:72.6 D:74.6 W2:76.3 D:78.05 W2:80.6 ' +
    'k3:6.35 k2:9.6 k4:40.0 k2:73.4 k3:76.8 ' +
    'c:4.4 c:9.4 c:12.3 c:17.3 c:28.4 c:33.3 c:36.2 c:49.4 c:54.2 c:66.5 c:79.0'},
  /** Zwaluwstraat 2-44 (zw-00..06, recording_2025-09-04_07-46-10_01455 to _01441), from the Leeuwerikstraat corner. */
  {tag: 'zw', a: ZW_A, b: ZW_B, eaves: true, oriels: true, els:
    'W2:2.75 D:5.45 W2:7.2 D:9.0 W2:10.7 u2:12.9 d:12.4 d:13.4 ' +
    'd:22.45 d:23.45 d:24.3 d:25.25 u2:23.0 u2:25.2 d:34.3 d:35.2 u2:34.75 ' +
    'd:40.4 d:41.4 u2:40.9 W2:42.8 d:45.0 d:46.0 u2:45.4 d:50.8 d:51.8 u2:51.3 ' +
    'd:60.0 d:60.9 d:62.3 d:63.4 u2:61.2 u2:63.4 d:72.7 d:73.65 u2:72.9 ' +
    'W2:75.7 D:77.4 W2:78.9 D:80.8 W2:83.2 ' +
    'k3:7.2 k2:10.5 k4:42.6 k2:75.2 k3:78.6 ' +
    'c:5.5 c:10.5 c:13.0 c:17.9 c:30.6 c:34.9 c:39.6 c:52.2 c:56.5 c:67.9 c:72.4 c:75.2 c:80.0'},
  /** Eksterstraat 2 (w08-311, _01326): the yard door, the dark board door and the painted board of the old shop window. */
  {tag: 'eks-h', a: [-39.75, -20.78], b: [-46.13, -13.37], eaves: true, els: 'u2:1.55 G:1.55 u3:4.25 M2:4.25 u2:8.1 M:8.1 k2:1.6 k3:4.3 c:3.3 c:6.4'},
  /** the chamfered corner of the Eksterstraat and Havikslaan: the shop door in the chamfer */
  {tag: 'cut-h', a: at(-43.65, 20.25), b: at(-42.65, 21.28), eaves: true, els: 'd:0.72 u1:0.72'},
  /** Eksterstraat 4-8 (w07-311, _01332). */
  {tag: 'eks-z', a: [-22.33, -41.03], b: [-28.64, -33.73], eaves: true, els: 'W2:2.0 W3:5.5 u2:8.5 d:8.1 g1:9.0 k3:5.5 k2:8.6 c:3.6 c:7.1'},
  /** the chamfered corners of the Zwaluwstraat (eaves only; a single light on each storey) */
  {tag: 'cut-zw', a: at(-42.72, -17.31), b: at(-43.70, -16.28), eaves: true, els: 'W1:0.7'},
  {tag: 'cut-ze', a: at(43.04, -16.39), b: at(42.10, -17.40), eaves: true, els: 'W1:0.7'},
  /** Leeuwerikstraat 43-45 (w04-134, _01406). */
  {tag: 'lw-h', a: [18.12, 41.9], b: [27.1, 32.51], eaves: true, els: 'u2:1.75 g3:1.6 u3:5.6 g2:5.4 u2:8.1 d:7.9 u2:10.2 d:10.4 k3:5.4 k2:8.0 c:2.6 c:7.0'},
  /** the low piece by the gate (w17-134): a short three-light upper window */
  {tag: 'lw-g', a: [29.36, 30.18], b: [32.24, 27.2], els: 'T:0.9'},
  /** Leeuwerikstraat 47 (w08-134, _01401): the tall stack between the dormers drawn as a chimney. */
  {tag: 'lw-z', a: [36.97, 22.22], b: [43.48, 15.48], eaves: true, els: 'u2:0.8 d:1.2 u3:3.8 g3:3.8 u2:7.25 g2:7.25 k2:0.6 k3:3.8 c:2.1'},
];

/** The gate's towers and tall chimneys keep their 3DBAG mass (complex frame). */
const inGate = (x: number, z: number) => x > 25.5 && x < 37 && z > 19 && z < 33.5;

type El = {k: string; s: number};
type Made = {F: Front; L: Layout; len: number; u: P2; dormers: {s: number; n: number}[]; chimneys: number[]};

function makeFront(L: Layout): Made {
  const len = Math.hypot(L.b[0] - L.a[0], L.b[1] - L.a[1]), u: P2 = [(L.b[0] - L.a[0]) / len, (L.b[1] - L.a[1]) / len];
  const n: P2 = [-u[1], u[0]];
  const els: El[] = L.els.split(/\s+/).filter(Boolean).map(e => { const [k, v] = e.split(':'); return {k, s: Number(v)}; });
  const wins: Win[] = [], m = {dormers: [] as {s: number; n: number}[], chimneys: [] as number[]};
  for (const {k, s} of els) {
    const cols = Number(k.slice(1)) || 1;
    if (k[0] === 'W') wins.push(win(s, GROUND, cols), win(s, UPPER, cols));
    else if (k[0] === 'g') wins.push(win(s, GROUND, cols));
    else if (k[0] === 'u') wins.push(win(s, UPPER, cols));
    else if (k === 'D') wins.push(door(s), win(s, UPPER, 1));
    else if (k === 'd') wins.push(door(s));
    else if (k === 'S') wins.push({s, w: 2.25, y: [0.75, 2.9], o: SASH(2.15, 3, {bars: []})});
    // SB: the shop window as an open retail bay (live retail, 2D sweep 2026-12-18)
    else if (k === 'SB') wins.push(retailBay(s, 2.25, [0.75, 2.9]));
    else if (k === 'G') wins.push({s, w: 1.35, y: [0.05, 2.8], o: {depth: 0.25, edge: 0.08, frame: C.frame, back: C.door}});
    else if (k === 'M2') wins.push({s, w: 2.1, y: [0.2, 2.9], o: {depth: 0.1, edge: 0.06, frame: C.frame, back: C.door}});
    else if (k === 'M') wins.push({s, w: 2.25, y: [0.6, 2.8], o: {depth: 0.08, edge: 0.06, frame: C.frame, back: C.mural}});
    else if (k === 'T') wins.push({s, w: 1.5, y: [4.95, 5.85], o: SASH(0.9, 3, {bars: []})});
    else if (k[0] === 'k') m.dormers.push({s, n: cols});
    else if (k === 'c') m.chimneys.push(s);
  }
  const F: Front = {tag: L.tag, a: L.a, b: L.b, n, ownEdge: true, segs: [{s: [0, len], bands: [[99, C.brick]], wins}]};
  return {F, L, len, u, ...m};
}

/** The oriels on a front: its wall pieces standing 0.55-0.95 m proud, 1.0-2.0 m long, topped under 6.9 m (the front facets). */
function oriels(src: Shell, M: Made): [number, number][] {
  const out: [number, number][] = [];
  for (const sf of src.surfaces) {
    if (sf.type !== 'WallSurface') continue;
    const r = sf.rings[0], foot = r.filter(p => p[1] < 0.4);
    if (foot.length < 2) continue;
    const off = foot.map(p => (p[0] - M.L.a[0]) * M.F.n[0] + (p[2] - M.L.a[1]) * M.F.n[1]);
    if (off.some(o => o < 0.55 || o > 0.95)) continue;
    const ss = foot.map(p => (p[0] - M.L.a[0]) * M.u[0] + (p[2] - M.L.a[1]) * M.u[1]), s0 = Math.min(...ss), s1 = Math.max(...ss);
    const top = Math.max(...r.map(p => p[1]));
    if (s1 - s0 < 1.0 || s1 - s0 > 2.0 || top > 6.9 || s1 < 0 || s0 > M.len) continue;
    out.push([s0, s1]);
  }
  return out;
}

/** The broad white boxed eaves (0.95 m out over the oriels), the tile edge on it and the grey gutter, in runs of 12 m. */
function eaves(b: BuildingTools, FF: FR, len: number) {
  for (let a = -0.2; a < len + 0.2 - 0.01; a += 12) {
    const c1 = Math.min(len + 0.2, a + 12), w = c1 - a, t = (a + c1) / 2;
    slab(b, FF.f, t, 6.62, w, 0.3, 1.1, C.board, -0.1);
    slab(b, FF.f, t, 6.92, w, 0.22, 1.12, C.tile, -0.1);
    slab(b, FF.f, t, 6.8, w, 0.16, 0.12, C.flat, 1.02);
  }
}

/** A white flat-roofed dormer of `n` lights on the street slope, its front 1.35 m behind the wall line (nearer, the openings gate takes the wall below for its host where a front stands back). */
function dormer(b: BuildingTools, src: Shell, FF: FR, s: number, n: number) {
  const roofAt = (t: number, o: number) => roofHeightAt(src.surfaces as never, FF.f.origin[0] + FF.f.tangent[0] * t + FF.f.n[0] * o, FF.f.origin[1] + FF.f.tangent[1] * t + FF.f.n[1] * o);
  const w = n === 2 ? 1.9 : n === 3 ? 2.5 : 3.9, out = -1.35, depth = 2.1, t0 = s - w / 2, t1 = s + w / 2;
  // the roof under the dormer's whole front (a pand seam or a hip line under one end lifts it): the highest of both ends and the middle
  const fr = [t0 + 0.1, s, t1 - 0.1].map(t => roofAt(t, out)), yB = roofAt(s, out - depth);
  if (fr.some(y => y === null) || yB === null) return;
  const yF = Math.max(...(fr as number[]));
  if (yF < 7.9 || yF > 9.7 || yB < yF + 1.0 || Math.max(...(fr as number[])) - Math.min(...(fr as number[])) > 0.6) return;
  const y0 = yF - 0.1, y1 = yF + 1.45;
  const lights: Win[] = [{s, w: w - 0.5, y: [y0 + 0.28, y1 - 0.18], o: {depth: 0.1, edge: 0.08, frame: C.frame, barCol: C.sash, cols: n, bars: []}}];
  stripDormer(b, {f: FF.f, len: FF.len}, {t0, t1, y0, y1, out, depth, wall: C.board, cap: C.board, cheek: C.board, lights});
}

/** A chimney on the ridge (4.1 m behind the street line): dark brick, 0.6 by 0.9 m, 1.9 m over the ridge, a cap. */
function chimney(b: BuildingTools, src: Shell, FF: FR, s: number) {
  const o = -4.1, y = roofHeightAt(src.surfaces as never, FF.f.origin[0] + FF.f.tangent[0] * s + FF.f.n[0] * o, FF.f.origin[1] + FF.f.tangent[1] * s + FF.f.n[1] * o);
  if (y === null || y < 9.5) return;
  slab(b, FF.f, s, y - 0.6, 0.6, 2.5, 0.9, C.dark, o - 0.45);
  slab(b, FF.f, s, y + 1.9, 0.7, 0.12, 1.0, C.dark, o - 0.5);
}

function segDist(x: number, z: number, a: P2, c: P2): number {
  const dx = c[0] - a[0], dz = c[1] - a[1], L2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
  return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
}
/**
 * The rows' roof profile (module doc): every roof corner and every wall standing on the roof (foot over 5 m) above it is
 * brought down onto it and every wall standing on the roof goes; the gate (GATE) is kept as 3DBAG draws it.
 */
export function clampLumps<S extends {type: string; rings: number[][][]}>(surfs: S[], pands: number[]): {surfaces: S[]; pands: number[]} {
  const lines = LAYOUTS.filter(L => L.eaves).map(L => [L.a, L.b] as [P2, P2]);
  const profile = (x: number, z: number) => {
    const d = Math.min(...lines.map(([a, c]) => segDist(x, z, a, c)));
    return d <= 4.1 ? 7.25 + d : Math.max(8.6, 11.35 - 0.95 * (d - 4.1));
  };
  const out: S[] = [], po: number[] = [];
  surfs.forEach((sf, i) => {
    const r0 = sf.rings[0], cx = r0.reduce((t, p) => t + p[0], 0) / r0.length, cz = r0.reduce((t, p) => t + p[2], 0) / r0.length;
    const lump = sf.type === 'RoofSurface' || Math.min(...r0.map(p => p[1])) > 5;
    if (!lump || inGate(cx, cz)) { out.push(sf); po.push(pands[i]); return; }
    // a wall standing on the roof (3DBAG's dormer fronts and cheeks, chimney sides) goes: clamped it left slivers on the slope
    // that the openings gate took for the hand dormers' host walls
    if (sf.type === 'WallSurface') return;
    const rings = sf.rings.map(r => r.map(p => [p[0], Math.min(p[1], profile(p[0], p[2]) + 0.03), p[2]]));
    out.push({...sf, rings}); po.push(pands[i]);
  });
  return {surfaces: out, pands: po};
}

function build(b: BuildingTools, raw0: Src) {
  const cl = clampLumps(raw0.surfaces as {type: string; rings: number[][][]}[], raw0.surfacePand);
  const dd = dropDoubledWalls(cl.surfaces, cl.pands);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never])), pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Shell = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};
  const made = LAYOUTS.map(makeFront);
  for (const M of made) {
    if (!M.L.oriels) continue;
    for (const [s0, s1] of oriels(src, M)) {
      const s = (s0 + s1) / 2, w = Math.min(1.3, s1 - s0 - 0.4);
      for (const y of [GROUND, UPPER]) M.F.segs[0].wins.push({s, w, y, o: SASH(y[1] - y[0], 1)});
      // a three-light dormer over each oriel (hav-*, zw-*)
      if (!M.dormers.some(d => Math.abs(d.s - s) < 2)) M.dormers.push({s, n: 3});
    }
  }
  for (const M of made) {
    M.F.extra = (bb, FF) => {
      // the corbel course over the ground floor and the header course over the plinth
      slab(bb, FF.f, M.len / 2, 3.3, M.len, 0.14, 0.04, C.brick);
      slab(bb, FF.f, M.len / 2, 0.55, M.len, 0.12, 0.04, C.dark);
      if (M.L.eaves) eaves(bb, FF, M.len);
      for (const d of M.dormers) dormer(bb, src, FF, d.s, d.n);
      for (const c of M.chimneys) chimney(bb, src, FF, c);
    };
  }
  /** The oriels' cheeks and the court walls: a narrow light per storey on a cheek, a two-storey grid on the court. */
  const cheek = (): Zone => ({bands: [[99, C.brick]], rows: [GROUND, UPPER].map(y => ({y, pitch: 1.0, w: 0.5, o: SASH(y[1] - y[0], 1)}))});
  /** The gate's polygonal towers (w04-134 thumbnail, w07-41 2017): a light on each of three storeys on every face. */
  const tower = (): Zone => ({bands: [[99, C.brick]], rows: [GROUND, UPPER, [7.4, 8.6] as [number, number]].map(y => ({y, pitch: 1.2, w: 0.6, o: SASH(y[1] - y[0], 1)}))});
  const court = (): Zone => ({bands: [[99, C.brick]], rows: [GROUND, UPPER].map(y => ({y, pitch: 2.8, w: 1.32, o: SASH(y[1] - y[0], 2)}))});
  buildHandBlock(b, {
    src, fronts: made.map(m => m.F), wall: C.brick, roof: C.tile, ledge: C.brick, setbackAbove: 99, setbackColour: C.brick,
    gridDefaults: {depth: 0.18, edge: 0.09, frame: C.frame, barCol: C.sash},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flat),
    shellWallFor: s => (Math.min(...s.rings[0].map(p => p[1])) > 5.0 ? C.brick : undefined),
    zoned: w => (w.yb > 1 ? null : inGate(w.cx, w.cz) && w.yt > 8.6 && w.len >= 0.9 && w.len < 3.2 ? tower()
      : w.len >= 0.85 && w.len <= 1.3 && w.yt < 7.8 ? cheek() : w.len > 2.4 && w.yt - w.yb > 5 ? court() : null),
    runGrid: {endClear: 0.22},
    plain: w => w.yt - w.yb < 2.6 || w.len < 0.85,
  });
  flushFaces(b);
}

export const EPEN_VOGELBUURT_IDS = ['epen-havikslaan', 'epen-zwaluwstraat'] as const;
export const buildEpenVogelbuurt = (id: string) => (_w: number, _d: number, b: BuildingTools) =>
  build(b, (id === 'epen-havikslaan' ? havikslaan : zwaluwstraat) as unknown as Src);
