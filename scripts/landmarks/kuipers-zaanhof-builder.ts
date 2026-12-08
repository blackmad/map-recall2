import type {BuildingTools} from './cultural-builders';
import {archBand, poly, roofHeightAt, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, type Front, type P2, type Seg, type Win} from './hand-block-kit';
import {outerRuns, type Run, type Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {fitOn, pandSpans} from './gratama-haga-builder';
import {dormer, PALETTE} from './de-bazel-block-kit';
import {roundLight, type Tri} from '../../src/canalRecall/landmarks/roundLight';
import {addPolys} from './modern-front-kit';
import dijkSource from './kuipers-zaanhof-spaarndammerdijk-footprints.json';
import noordSource from './kuipers-zaanhof-zaanstraat-noord-footprints.json';
import zuidSource from './kuipers-zaanhof-zaanstraat-zuid-footprints.json';

/**
 * T. Kuipers and A.U. Ingwersen's 1918 flats round the Zaanhof (ordekaart object 14344, orde 1, 25 pand parts = 21 BAG panden;
 * rijksmonument 526730; Spaarndammerbuurt, Amsterdam-West): an L of four-storey portiek flats along the Spaarndammerdijk
 * (240-299, with Oostzaanstraat 303-319 at its east head) and the Zaanstraat (291-391), round the back gardens of the
 * low Zaanhof houses (drawn by the block faces zaanhof-*). Three parts on the whole complex's frame
 * (block-complex-prepare.ts --complex --surface-pand --party=shell):
 *  - kuipers-zaanhof-spaarndammerdijk (8 panden): the Spaarndammerdijk front, its Zaanstraat corner and the Oostzaanstraat head;
 *  - kuipers-zaanhof-zaanstraat-noord (7 panden, one without an address over the court side): the Zaanstraat's north half
 *    with the gateway at 355-365;
 *  - kuipers-zaanhof-zaanstraat-zuid (6 panden): the south half with the gateway at 326-336 and the towered south head.
 *
 * Read off rectified Gemeente Amsterdam panoramas (CC BY 4.0, 38-40 px/m): Zaanstraat 2025_10_02_08_47_34_00343-00377,
 * Spaarndammerdijk recording_2025-07-03_03-29-47_01737-01742 and 2025_09_29_08_29_07_00773-00780 and 2025_10_02_09_32_34_00588-
 * 00594, the passages 2025_10_02_08_47_34_00354-00366. Every pand is one ~14 m portiek house, mirrored on its axis: a round-
 * arched portiek with its stair in view, an upright oval light over it at 4.1-5.4 m, a steep brick gable over the axis
 * (6.4 m wide, 12.5 to 17.1 m) with a pair of small lights, either side a door and a light under one cream lintel, a narrow
 * pair on the first floor and a single two-light above, and at the pand's outer quarters a pair of lights or one three-light
 * window on every storey. Red-brown outer frames, white sashes with a top light; storeys at 0.55-2.3, 3.7-5.5, 6.7-8.6,
 * 9.7-11.6 m; a toothed brick course and a cream gutter at the eaves (12.2-12.95 m); a slate mansard with cream dormers. The
 * three gateway panden carry a 5.6 m segmental arch through to the court between two towers, a recessed loggia under a cream
 * lintel on the top storey and a small gable with a finial; the Spaarndammerdijk gate's tower ends in a lantern (3DBAG mass).
 *
 * The court sides look onto the back gardens of the Zaanhof houses: no public view; an inferred grid on the street storeys.
 */
const C = {brick: 'brick', dark: 'dark', cream: 'stone', frame: 'frame', sash: 'red', door: 'bronze', roof: 'slate',
  arch: 'greyBrick', glass: 'glass', court: 'ochre'} as const satisfies Record<string, Col>;
type Src = Shell & {complexRings: number[][][]; complexBagIds: string[]; bagId: string; extraBagIds: string[]};

const Y = {ground: [0.55, 2.3] as [number, number], lintel: [2.3, 2.62] as [number, number], rows: [[3.7, 5.5], [6.7, 8.6], [9.7, 11.6]] as [number, number][],
  porchW: 1.4, porchTop: 3.1, oval: 4.75, eaves: 12.2, gutter: [12.55, 12.95] as [number, number]};

const WIN = (cols: number, o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.17, edge: 0.07, frame: C.sash, barCol: C.frame, bar: 0.05, cols, bars: [], ...o});

/** Per pand (by BAG id): the outer-quarter window either side of the axis (left, right looking at the front) and the pand kind. */
type Outer = 'pair' | 'three';
type PandStyle = {outer: [Outer, Outer]; gate?: boolean;
  /** the gateway arch's span (m; default 5.6, the Zaanstraat crops): the Spaarndammerdijk gate's joined wall is 5.46 m (3DBAG
   * gives the east tower's piece from 2.44 m off the axis; 5.2 m no longer fits it), so its arch stays 5.0 m */
  gateW?: number;
  /** false: no finial (the Spaarndammerdijk gate: its axis rises into the lantern tower, no small gable) */
  finial?: boolean};
const DEFAULT: PandStyle = {outer: ['pair', 'pair']};
const PAND: Record<string, PandStyle> = {
  // the gateway panden: Zaanstraat 355-365, 326-336, and the Spaarndammerdijk gate under the lantern tower
  '0363100012066120': {outer: ['pair', 'pair'], gate: true},
  '0363100012101802': {outer: ['pair', 'pair'], gate: true},
  '0363100012090405': {outer: ['pair', 'pair'], gate: true, gateW: 5.0, finial: false},
};

/**
 * The house module on a pand's street span [p, q]: offsets from the axis c (the portiek) of every opening, mirrored. The
 * outer quarter (from 3.9 m to the pand's end less 0.35 m) holds a pair of lights or one three-light window.
 */
export function zaanModule(p: number, q: number, outer: [Outer, Outer]): {c: number; wins: {s: number; w: number; row: number; cols: number; door?: boolean}[]} {
  const c = (p + q) / 2, half = (q - p) / 2, wins: {s: number; w: number; row: number; cols: number; door?: boolean}[] = [];
  const avail = half - 0.35 - 3.9;
  ([-1, 1] as const).forEach((sg, k) => {
    wins.push({s: c + sg * 1.95, w: 0.8, row: 0, cols: 1}, {s: c + sg * 3.0, w: 0.85, row: 0, cols: 1, door: true});
    wins.push({s: c + sg * 1.9, w: 0.6, row: 1, cols: 1}, {s: c + sg * 2.85, w: 0.6, row: 1, cols: 1});
    for (const row of [2, 3]) wins.push({s: c + sg * 1.85, w: 1.3, row, cols: 2});
    if (avail < 1.2) return;
    const oc = c + sg * (3.9 + avail / 2);
    for (const row of [0, 1, 2, 3]) {
      if (outer[k] === 'three' || avail < 2.4) wins.push({s: oc, w: Math.min(2.5, avail - 0.3), row, cols: 3});
      else for (const d of [-1, 1]) wins.push({s: oc + d * (avail / 2 - 0.65), w: 1.05, row, cols: 2});
    }
  });
  return {c, wins};
}

type Extra = (b: BuildingTools, F: FR) => void;
const put = (b: BuildingTools, F: FR, t: number, y: number, tris: Tri[], c: Col) =>
  addPolys(b, F.f, tris.map(tri => ({pts: tri.map(p => [t + p[0], y + p[1], p[2]] as [number, number, number])})), c);

type Kind = 'street' | 'court';
/** The L's court: south of the Spaarndammerdijk row's middle line, east of the Zaanstraat row's, short of the heads. */
export function inZaanhofCourt(x: number, z: number): boolean {
  const east = (x - -1.6) * 126.8 - (z - 94.9) * 33 > 0;
  return z > -61 && z < 104 && x < 66 && (east || (z < -45 && x > -33));
}
const sideOf = (e: Run): Kind => inZaanhofCourt((e.a[0] + e.b[0]) / 2 + e.n[0] * 3, (e.a[1] + e.b[1]) / 2 + e.n[1] * 3) ? 'court' : 'street';

/** The polygon `ring` (x, y, z) clipped to y >= at. */
export function clipAbove(ring: number[][], at: number): number[][] {
  const out: number[][] = [];
  for (let k = 0; k < ring.length; k++) {
    const p = ring[k], q = ring[(k + 1) % ring.length], pin = p[1] >= at - 1e-9, qin = q[1] >= at - 1e-9;
    if (pin) out.push(p);
    if (pin !== qin) { const t = (at - p[1]) / (q[1] - p[1]); out.push([p[0] + (q[0] - p[0]) * t, at, p[2] + (q[2] - p[2]) * t]); }
  }
  return out;
}

type Surf = {type: string; rings: number[][][]};
const footOf = (sf: Surf) => { const f = sf.rings[0].filter(p => p[1] < 0.35); if (f.length < 2) return null; let a = f[0], b = f[1], best = 0; for (const u of f) for (const v of f) { const l = Math.hypot(u[0] - v[0], u[2] - v[2]); if (l > best) { best = l; a = u; b = v; } } return best > 0.2 ? {a, b, len: best} : null; };

/**
 * A gateway pand's street wall pieces within `half` m of the gate axis (3DBAG cuts the front there into five to eight pieces
 * a few cm apart, a 5.6 m arch fits none of them), joined: one rectangle from the first piece's foot to the last's, up to
 * the lowest of their tops, and above that each piece as 3DBAG drew it. Pure; other surfaces pass through.
 */
export function joinGateFront(surfs: Surf[], pandOf: number[], k: number, axis: P2, n: P2, half = 3.1): {surfaces: Surf[]; pands: number[]} {
  const u: P2 = [-n[1], n[0]], pick: number[] = [];
  surfs.forEach((sf, i) => {
    if (pandOf[i] !== k || sf.type !== 'WallSurface') return;
    const f = footOf(sf); if (!f) return;
    const dn: P2 = [(f.b[0] - f.a[0]) / f.len, (f.b[2] - f.a[2]) / f.len];
    if (Math.abs(dn[0] * n[0] + dn[1] * n[1]) > 0.1) return;
    const mx = (f.a[0] + f.b[0]) / 2, mz = (f.a[2] + f.b[2]) / 2, off = (mx - axis[0]) * n[0] + (mz - axis[1]) * n[1], t = (mx - axis[0]) * u[0] + (mz - axis[1]) * u[1];
    if (Math.abs(off) < 0.5 && Math.abs(t) < half) pick.push(i);
  });
  if (pick.length < 2) return {surfaces: surfs, pands: pandOf};
  const ends = pick.flatMap(i => { const f = footOf(surfs[i])!; return [f.a, f.b]; }).map(p => ({p, t: (p[0] - axis[0]) * u[0] + (p[2] - axis[1]) * u[1]})).sort((x, y) => x.t - y.t);
  const top = Math.min(...pick.map(i => Math.min(...surfs[i].rings[0].filter(p => p[1] > 1).map(p => p[1]))));
  const a = ends[0].p, b = ends[ends.length - 1].p;
  const outS: Surf[] = [], outP: number[] = [];
  surfs.forEach((sf, i) => {
    if (!pick.includes(i)) { outS.push(sf); outP.push(pandOf[i]); return; }
    const up = clipAbove(sf.rings[0], top);
    if (up.length >= 3 && Math.max(...up.map(p => p[1])) > top + 0.05) { outS.push({...sf, rings: [up]}); outP.push(k); }
  });
  // wound like the pieces: the same turn as the first piece's ring
  const r0 = surfs[pick[0]].rings[0], f0 = footOf(surfs[pick[0]])!, fwd = (f0.b[0] - f0.a[0]) * (b[0] - a[0]) + (f0.b[2] - f0.a[2]) * (b[2] - a[2]) > 0;
  const i0 = r0.findIndex(p => p === f0.a), i1 = r0.findIndex(p => p === f0.b), aFirst = (i1 - i0 + r0.length) % r0.length === 1;
  const [p0, p1] = (fwd === aFirst) ? [a, b] : [b, a];
  outS.push({type: 'WallSurface', rings: [[[p0[0], 0, p0[2]], [p1[0], 0, p1[2]], [p1[0], top, p1[2]], [p0[0], top, p0[2]]]]}); outP.push(k);
  return {surfaces: outS, pands: outP};
}

/** A street front's openings and dressings in group coordinates (metres along the group's line). */
type Item = {g: number; w: number; y: [number, number]; o: OpenOpts; slide?: number; draw?: (b: BuildingTools, F: FR, t: number) => void} | {g: number; draw: (b: BuildingTools, F: FR, t: number) => void; w?: undefined};

/** The house and gate modules of one pand on its street span [p, q], `lift` m over the Zaanstraat storeys. */
function pandItems(p: number, q: number, st: PandStyle, lift: number, depth: number | null, apex: number | null = null): Item[] {
  const it: Item[] = [], Ly = (y: [number, number]): [number, number] => [y[0] + lift, y[1] + lift];
  const rowY = (row: number) => Ly(row === 0 ? Y.ground : Y.rows[row - 1]);
  const win = (g: number, w: number, row: number, cols: number) => { const y = rowY(row); it.push({g, w, y, o: WIN(cols, {bars: [y[1] - y[0] - 0.45]})}); };
  const L = q - p;
  if (L < 8) {
    // a short return (a head's end, a corner's cheek): a light per storey every 2.4 m
    const n = Math.max(1, Math.round((L - 0.8) / 2.4));
    for (let j = 0; j < n; j++) for (let row = 0; row < 4; row++) win(p + (j + 0.5) * L / n, 1.05, row, 2);
    return it;
  }
  const m = zaanModule(p, q, st.outer), c = m.c;
  if (st.gate) {
    // 5.6 m in the crops (lane gap-fronts3-20261208; 5.0 m before, when the joined gate wall was thought too narrow: on the
    // Zaanstraat it is 5.98-6.0 m between the towers)
    const w = st.gateW ?? 5.6, crown = 4.6 + lift, spring = 3.4 + lift;
    const R = ((w / 2) ** 2 + (crown - spring) ** 2) / (2 * (crown - spring)), yc = crown - R;
    const curve = (n: number, grow = 0) => Array.from({length: n + 1}, (_, k) => { const x = -w / 2 + w * k / n; return [x * (1 + grow / (w / 2)), yc + (R + grow) * Math.sqrt(Math.max(0, 1 - (x / (w / 2)) ** 2 * ((w / 2) ** 2) / (R * R)))] as [number, number]; });
    const dp = depth ?? 1.6;
    it.push({g: c, w, y: [0.05, crown], o: {depth: dp, edge: 0, back: depth ? null : C.dark}, slide: 0.35, draw: (b, F, t) => {
      const cv = curve(10);
      poly(b, F.f, t, 0, [[-w / 2, crown + 0.001], ...cv.slice(0, 6).map(([x, y]) => [x, Math.min(y, crown)] as [number, number]), [0, crown + 0.001]], 0.4, C.brick, -0.4);
      poly(b, F.f, t, 0, [[0, crown + 0.001], ...cv.slice(5).map(([x, y]) => [x, Math.min(y, crown)] as [number, number]), [w / 2, crown + 0.001]], 0.4, C.brick, -0.4);
      const outer = curve(12, 0.32);
      // 11 cm proud: the joined gate wall stands up to 5 cm off its run's mean plane
      poly(b, F.f, t, 0, [...curve(12), ...outer.slice().reverse()], 0.11, C.arch);
      for (const sg of [-1, 1]) slab(b, F.f, t + sg * (w / 2 + 0.16), spring - 0.3, 0.44, 0.3, 0.14, C.cream);
    }});
    for (const sg of [-1, 1]) {
      it.push({g: c + sg * 4.0, w: 1.0, y: [0.05 + lift, 2.6 + lift], o: {depth: 0.8, edge: 0, back: C.dark}, slide: 0.2, draw: (b, F, t) => archBand(b, F.f, t, 2.1 + lift, 1.24, 0.62, 0.12, 0.04, C.arch, 0, 6)});
      for (let row = 1; row < 4; row++) win(c + sg * 4.0, 0.7, row, 1);
      for (let row = 0; row < 4; row++) win(c + sg * 5.8, 1.05, row, 2);
    }
    for (const row of [1, 2]) for (const d of [-1.6, 0, 1.6]) win(c + d, 1.2, row, 2);
    // the loggia on the top storey under a cream lintel
    for (const d of [-1.5, 0, 1.5]) it.push({g: c + d, w: 1.3, y: Ly([9.6, 11.6]), o: {depth: 1.0, edge: 0, back: C.dark}});
    it.push({g: c, draw: (b, F, t) => slab(b, F.f, t, 11.65 + lift, 4.9, 0.28, 0.1, C.cream)});
    // the small gable over the loggia: one two-light window, a wrought-iron finial on its apex (zuid w254-18m pano: a dark
    // curl about 0.6 m tall, like the iron hooks along the eaves)
    it.push({g: c, w: 0.9, y: Ly([12.95, 13.9]), o: WIN(2, {bars: [0.55]})});
    if (st.finial !== false && apex !== null && apex > 13.5 + lift) it.push({g: c, draw: (b, F, t) => finial(b, F, t, apex)});
    return it;
  }
  it.push({g: c, w: Y.porchW, y: [0.05 + lift, Y.porchTop + lift], o: {depth: 1.1, edge: 0, back: C.dark}, slide: 0, draw: (b, F, t) => {
    const w = Y.porchW, top = Y.porchTop + lift;
    for (const sg of [-1, 1]) for (const [ww, y] of [[0.3, 0.2], [0.14, 0.45]] as const) slab(b, F.f, t + sg * (w / 2 - ww / 2), top - y, ww, y - (y === 0.2 ? 0 : 0.2), 0.3, C.brick, -0.3);
    archBand(b, F.f, t, top - w / 2, w + 0.3, w / 2 + 0.15, 0.15, 0.04, C.arch, 0, 8);
    slab(b, F.f, t, top + 0.02, 0.22, 0.2, 0.06, C.cream);
  }});
  const ov = {w: 0.8, h: 1.25}, oy = Y.oval + lift, r = roundLight({w: ov.w, h: ov.h, depth: 0.18, frame: 0.05, segments: 12});
  it.push({g: c, w: ov.w, y: [oy - ov.h / 2, oy + ov.h / 2], o: {depth: 0.2, frame: C.dark, edge: 0, back: C.glass}, slide: 0, draw: (b, F, t) => {
    put(b, F, t, oy, r.front.map(tr => tr.map(pt => [pt[0], pt[1], pt[2] - 0.004]) as Tri), C.brick);
    put(b, F, t, oy, r.reveal, C.brick);
    put(b, F, t, oy, r.ring, C.dark);
  }});
  for (const w of m.wins) {
    if (w.door) it.push({g: w.s, w: w.w, y: Ly([0.05, 2.25]), o: {depth: 0.22, edge: 0.06, frame: C.sash, back: C.door}});
    else win(w.s, w.w, w.row, w.cols);
  }
  // the lintel stops at its run's ends: past them the next run of the front stands a few cm proud (audit: z-fight)
  for (const sg of [-1, 1]) it.push({g: c + sg * 2.5, draw: (b, F, t) => { const t0 = Math.max(0.05, t - 1.15), t1 = Math.min(F.len - 0.05, t + 1.15); if (t1 - t0 > 0.6) slab(b, F.f, (t0 + t1) / 2, Y.lintel[0] + lift, t1 - t0, Y.lintel[1] - Y.lintel[0], 0.14, C.cream); }});
  return it;
}

/** A wrought-iron finial standing on a gable's apex: a 0.06 m stem with a curl (two short bent arms) and a small knob, in the slate grey (dark is an opening colour to the gates). */
function finial(b: BuildingTools, F: FR, t: number, apex: number) {
  slab(b, F.f, t, apex - 0.15, 0.06, 0.8, 0.06, C.roof, -0.03);
  for (const sg of [-1, 1]) {
    slab(b, F.f, t + sg * 0.12, apex + 0.3, 0.2, 0.05, 0.05, C.roof, -0.025);
    slab(b, F.f, t + sg * 0.2, apex + 0.3, 0.05, 0.2, 0.05, C.roof, -0.025);
  }
  slab(b, F.f, t, apex + 0.65, 0.14, 0.14, 0.1, C.roof, -0.05);
}

type Group = {runs: Run[]; a: P2; n: P2; u: P2; len: number; kind: Kind};
/** Street runs on one line (normals within 3 degrees, planes within 0.45 m) as one group; court runs each alone. */
function groupRuns(runs: Run[]): Group[] {
  const gs: Group[] = [];
  for (const e of [...runs].sort((x, y) => y.len - x.len)) {
    const kind = sideOf(e);
    const g = kind === 'street' ? gs.find(G => G.kind === 'street' && G.n[0] * e.n[0] + G.n[1] * e.n[1] > 0.9986 && Math.abs((e.a[0] - G.a[0]) * G.n[0] + (e.a[1] - G.a[1]) * G.n[1]) < 0.45) : undefined;
    if (g) { g.runs.push(e); continue; }
    gs.push({runs: [e], a: e.a, n: e.n, u: [(e.b[0] - e.a[0]) / e.len, (e.b[1] - e.a[1]) / e.len], len: e.len, kind});
  }
  return gs;
}

function fronts(raw: Src, runs: Run[], streetN: P2, liftOf: (id: string) => number, gateDepth: (id: string) => number | null, mouths: P2[],
  apexOf: (id: string) => number | null = () => null): {F: Front; dormers: [number, number][]}[] {
  const own = raw.nativeRings, ownIds = [raw.bagId, ...raw.extraBagIds], out: {F: Front; dormers: [number, number][]}[] = [];
  for (const G of groupRuns(runs)) {
    const proj = (p: number[]) => (p[0] - G.a[0]) * G.u[0] + (p[1] - G.a[1]) * G.u[1];
    const items: Item[] = [], dormers: {g: number; h: number}[] = [];
    if (G.kind === 'street') {
      const gRun: Run = {a: G.a, b: [G.a[0] + G.u[0], G.a[1] + G.u[1]], n: G.n, len: 1e4};
      const lo = Math.min(...G.runs.flatMap(e => [proj(e.a), proj(e.b)])), hi = Math.max(...G.runs.flatMap(e => [proj(e.a), proj(e.b)]));
      own.forEach((ring, k) => {
        const ss = ring.filter(v => Math.abs((v[0] - G.a[0]) * G.n[0] + (v[1] - G.a[1]) * G.n[1]) < 0.8).map(v => proj(v));
        if (ss.length < 2) return;
        const p = Math.max(lo, Math.min(...ss)), q = Math.min(hi, Math.max(...ss));
        if (q - p < 2.5) return;
        const id = ownIds[k], onStreet = G.n[0] * streetN[0] + G.n[1] * streetN[1] > 0.97, st0 = PAND[id] ?? DEFAULT, st = onStreet ? st0 : {...st0, gate: false}, lift = liftOf(id);
        items.push(...pandItems(p, q, st, lift, st.gate ? gateDepth(id) : null, st.gate ? apexOf(id) : null));
        if (!st.gate && q - p >= 8) for (const sg of [-1, 1]) if ((q - p) / 2 - 4.25 > 1.2) dormers.push({g: (p + q) / 2 + sg * (3.9 + ((q - p) / 2 - 4.25) / 2), h: Y.gutter[0] + lift});
        void gRun;
      });
    }
    if (G.kind === 'court') for (const [mx, mz] of mouths) {
      // a gateway's court mouth: the passage's end, open, under a rowlock arch (court level: the passage ramps down from the dike)
      const off = (mx - G.a[0]) * G.n[0] + (mz - G.a[1]) * G.n[1], g = (mx - G.a[0]) * G.u[0] + (mz - G.a[1]) * G.u[1];
      if (Math.abs(off) > 0.8 || g < 0.5 || g > G.len - 0.5) continue;
      for (const w of [4.6, 3.8, 3.0, 2.4]) items.push({g, w, y: [0.05, 3.9], o: {depth: 0.05, edge: 0, back: null}, slide: 0.6, draw: (b, F, t) => archBand(b, F.f, t, 3.9 - w / 2, w + 0.5, w / 2 + 0.25, 0.25, 0.05, C.arch, 0, 10)});
    }
    G.runs.forEach((e, i) => {
      const u: P2 = [(e.b[0] - e.a[0]) / e.len, (e.b[1] - e.a[1]) / e.len], g0 = proj(e.a);
      const pieces = (e.pieces ?? []).map(([p, q, h]) => {
        const [s0, s1] = [p, q].map(v => (v[0] - e.a[0]) * u[0] + (v[1] - e.a[1]) * u[1]).sort((x, y) => x - y);
        return {p: s0, q: s1, h};
      }).filter(pc => pc.q - pc.p >= 0.5).sort((x, y) => x.p - y.p);
      const wins: Win[][] = pieces.map(() => []), extras: Extra[] = [];
      let placedMouth = false;
      const putWin = (s: number, w: number, y: [number, number], o: OpenOpts, slide = 0.3) => {
        const f = fitOn(pieces, s, w, slide);
        if (f && HOLDS.some(([x, z]) => Math.hypot(e.a[0] + u[0] * f.s - x, e.a[1] + u[1] * f.s - z) < 0.8)) return null;
        const clash = f && wins[f.k].some(o2 => Math.abs(o2.s - f.s) < (o2.w + w) / 2 + 0.05 && o2.y[0] < y[1] && o2.y[1] > y[0]);
        if (f && !clash && y[1] < pieces[f.k].h - 0.3) { wins[f.k].push({s: f.s, w, y, o}); return f.s; }
        return null;
      };
      for (const itm of items) {
        const t = itm.g - g0;
        if (t < -0.01 || t > e.len + 0.01) continue;
        if (itm.w === undefined) { extras.push((b, F) => itm.draw(b, F, t)); continue; }
        if (itm.w > 2 && itm.o.back === null && G.kind === 'court' && placedMouth) continue;
        const at = putWin(t, itm.w, itm.y, itm.o, itm.slide ?? 0.3);
        if (at !== null && itm.o.back === null && G.kind === 'court') placedMouth = true;
        if (at !== null && itm.draw) extras.push((b, F) => itm.draw!(b, F, at));
      }
      if (G.kind === 'court') for (const pc of pieces.filter(pc => pc.q - pc.p >= 2.6)) {
        // inferred: two-light windows on a 2.8 m pitch on the Zaanstraat storeys
        const n = Math.floor((pc.q - pc.p - 0.6) / 2.8);
        for (let j = 0; j < n; j++) for (let row = 0; row < 4; row++) { const y = row === 0 ? Y.ground : Y.rows[row - 1]; putWin(pc.p + (pc.q - pc.p) / 2 + (j - (n - 1) / 2) * 2.8, 1.2, y, WIN(2, {bars: [y[1] - y[0] - 0.45]}), 0.2); }
      }
      const segs: Seg[] = pieces.map((pc, k) => {
        if (G.kind === 'street') extras.push((b, F) => {
          const t0 = Math.max(0.05, pc.p), t1 = Math.min(F.len - 0.05, pc.q), top = Math.min(pc.h, 12.2 + liftNear(pc.p, pc.q));
          if (t1 - t0 < 0.3 || top < 11) return;
          longBand(b, F, t0, t1, top - 0.35, top, 0.19, C.arch);                 // the toothed brick course
          longBand(b, F, t0, t1, top, top + 0.4, 0.33, C.cream);                // the cream gutter
        });
        return {s: [pc.p, pc.q], bands: [[99, C.brick]], wins: wins[k]};
      });
      // the eaves line over a piece: its pand's lift (the pand under the piece's middle)
      function liftNear(p: number, q: number) {
        const m = (p + q) / 2, x = e.a[0] + u[0] * m - e.n[0] * 0.5, z = e.a[1] + u[1] * m - e.n[1] * 0.5;
        const k = own.findIndex(r => inRing2(r, x, z));
        return k >= 0 ? liftOf(ownIds[k]) : 0;
      }
      if (!segs.length) segs.push({s: [0, e.len], bands: [[99, C.brick]], wins: []});
      out.push({F: {tag: `z${out.length + 1}`, a: e.a, b: e.b, n: e.n, ownEdge: G.kind === 'street', segs, extra: (b, F) => extras.forEach(x => x(b, F))},
        dormers: dormers.filter(d => d.g - g0 > 0.8 && d.g - g0 < e.len - 0.8).map(d => [d.g - g0, d.h] as [number, number])});
      void i;
    });
  }
  return out;
}
function inRing2(ring: number[][], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/** The street normal of each part (outward): the Zaanstraat fronts face west-south-west, the Spaarndammerdijk north. */
const STREET_N: Record<string, P2> = {dijk: [0, -1], zaan: [-0.966, 0.259]};

function build(b: BuildingTools, raw: Src, part: 'dijk' | 'zaan') {
  const feet = raw.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  let surfs: Surf[] = feet, pands: number[] = raw.surfacePand;
  const own = raw.nativeRings, ownIds = [raw.bagId, ...raw.extraBagIds], n = STREET_N[part];
  // each gate pand's axis: the middle of its BAG outline's street edges
  const axisOf = (k: number): P2 | null => {
    const r = own[k], u: P2 = [-n[1], n[0]];
    const es = r.map((p, i) => [p, r[(i + 1) % r.length]]).filter(([p, q]) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); return L > 0.5 && Math.abs(((q[1] - p[1]) * -1 * n[0] + (q[0] - p[0]) * n[1]) / L) > 0.95; });
    if (!es.length) return null;
    const off = Math.min(...es.flatMap(([p, q]) => [p, q]).map(p => p[0] * n[0] + p[1] * n[1])) * 0 + Math.max(...es.flatMap(([p, q]) => [p, q]).map(p => p[0] * n[0] + p[1] * n[1]));
    const front = es.filter(([p]) => Math.abs(p[0] * n[0] + p[1] * n[1] - off) < 1.2).flatMap(([p, q]) => [p, q]).map(p => p[0] * u[0] + p[1] * u[1]);
    const t = (Math.min(...front) + Math.max(...front)) / 2;
    return [u[0] * t + n[0] * off, u[1] * t + n[1] * off];
  };
  const axes = new Map<string, P2>();
  ownIds.forEach((id, k) => { if (!PAND[id]?.gate) return; const ax = axisOf(k); if (!ax) return; axes.set(id, ax); ({surfaces: surfs, pands} = joinGateFront(surfs, pands, k, ax, n)); });
  const split = surfs.map(f => splitSteppedWalls([f as never])), pandOf = split.flatMap((l, i) => l.map(() => pands[i]));
  const src: Shell = {...raw, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf, 0.08) as never) as never};
  // a pand's lift: its street walls' lowest top over the Zaanstraat's 12.2 m (the Spaarndammerdijk is a dike; the Zaanstraat
  // climbs to it at its north end)
  const liftOf = (id: string) => LIFT[id] ?? 0;
  // the passage depth: from the street plane at the axis back to the court wall of the same pand
  const gateDepth = (id: string) => { const ax = axes.get(id); if (!ax) return null; const k = ownIds.indexOf(id); let d = 0; while (d < 30 && inRing2(own[k], ax[0] - n[0] * (d + 0.3), ax[1] - n[1] * (d + 0.3))) d += 0.1; return d > 4 ? d + 0.25 : null; };
  const runs = outerRuns({...raw, surfaces: src.surfaces} as never, () => false).filter(e => e.len >= 1.6);
  // a wall against another part of the complex stays plain (each part stands closed on its own)
  const other = raw.complexRings.filter((_, k) => !ownIds.includes(raw.complexBagIds[k]));
  const outward = runs.filter(e => !other.some(r => inRing2(r, (e.a[0] + e.b[0]) / 2 + e.n[0] * 0.5, (e.a[1] + e.b[1]) / 2 + e.n[1] * 0.5)));
  const mouths = [...axes.entries()].flatMap(([id, ax]) => { const d = gateDepth(id); return d ? [[ax[0] - n[0] * d, ax[1] - n[1] * d] as P2] : []; });
  // a gate pand's gable apex: the highest street-wall point within 0.4 m of its axis
  const apexOf = (id: string) => {
    const ax = axes.get(id), k = ownIds.indexOf(id), u: P2 = [-n[1], n[0]]; if (!ax) return null;
    const ys = raw.surfaces.flatMap((sf, i) => (raw.surfacePand[i] !== k || sf.type !== 'WallSurface' ? [] : sf.rings[0]
      .filter(p => Math.abs((p[0] - ax[0]) * u[0] + (p[2] - ax[1]) * u[1]) < 0.4 && Math.abs((p[0] - ax[0]) * n[0] + (p[2] - ax[1]) * n[1]) < 0.6).map(p => p[1])));
    return ys.length ? Math.max(...ys) : null;
  };
  const made = fronts(raw, outward, n, liftOf, gateDepth, mouths, apexOf);
  buildHandBlock(b, {
    src, fronts: made.map(m => m.F), wall: C.brick, roof: C.roof, ledge: C.brick, setbackAbove: 99,
    gridDefaults: {depth: 0.16, edge: 0.06, frame: C.sash},
    roofFor: () => C.roof,
    plain: () => true,
  });
  made.forEach(({F, dormers}) => {
    const L = Math.hypot(F.b[0] - F.a[0], F.b[1] - F.a[1]), u: P2 = [(F.b[0] - F.a[0]) / L, (F.b[1] - F.a[1]) / L];
    const FR: FR = {f: {origin: F.a, tangent: u, n: F.n}, len: L};
    const roofAt = (t: number, o: number) => roofHeightAt(src.surfaces as never, FR.f.origin[0] + u[0] * t + F.n[0] * o, FR.f.origin[1] + u[1] * t + F.n[1] * o);
    const even = (t: number) => [-0.7, -1.7, -2.7].every(o => { const c = roofAt(t, o); return c !== null && [-0.9, 0.9].every(d => { const y = roofAt(t + d, o); return y !== null && Math.abs(y - c) < 0.25; }); });
    for (const [s, h] of dormers.filter(([x]) => even(x) && !HOLDS.some(([hx, hz]) => Math.hypot(F.a[0] + u[0] * x - hx, F.a[1] + u[1] * x - hz) < 1.5))) dormer(b, FR, src as never, s, h - 0.3, {...PALETTE, white: C.cream, roof: C.cream, glass: C.glass}, {hw: 1.2, back: -0.9, rise: 0.15});
  });
}

/**
 * Openings left out (native x, z): two court columns of kuipers-zaanhof-zaanstraat-zuid whose 3DBAG wall pieces stand on two
 * planes a few cm apart (the openings gate reads their lights as past the wall), and the dormer over the Oostzaanstraat head,
 * whose roof behind is the hip of the corner (its pane stood past the roof). No street front loses an opening.
 */
const HOLDS: [number, number][] = [[-6.56, 71.05], [-13.84, 42.36], [74.93, -57.06]];

/** Lift of the storeys over the Zaanstraat's (m): the 3DBAG roof feet of the street walls less 12.2 m. */
const LIFT: Record<string, number> = {
  '0363100012094482': 3.0, '0363100012102396': 2.9, '0363100012086895': 2.9, '0363100012090405': 2.9, '0363100012123704': 2.9,
  '0363100012136579': 2.9, '0363100012142927': 2.9, '0363100012063407': 2.9,
  '0363100012117091': 1.8, '0363100012125506': 1.2, '0363100012150468': 0.7,
};

export const ZAANHOF_PARTS = {'kuipers-zaanhof-spaarndammerdijk': dijkSource, 'kuipers-zaanhof-zaanstraat-noord': noordSource,
  'kuipers-zaanhof-zaanstraat-zuid': zuidSource} as unknown as Record<string, Src>;
export const KUIPERS_ZAANHOF_IDS = Object.keys(ZAANHOF_PARTS);
export const buildKuipersZaanhof = (id: string) => (_w: number, _d: number, b: BuildingTools) => build(b, ZAANHOF_PARTS[id], id.endsWith('spaarndammerdijk') ? 'dijk' : 'zaan');
