import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {poly, put, roofHeightAt, slab, type Frame} from './nearbar-kit';
import {flushFaces, resetFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, stripDormer, type Front, type P2, type Seg, type Win, type Zone} from './hand-block-kit';
import {outerRuns, type Run, type Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands} from './multi-pand-shell-prepare';
import {cantedBayOn} from './canted-bay-kit';
import {timberWindow} from './wallen-more-kit';
import tasmanSource from './walenkamp-tasmanstraat-footprints.json';
import bontekoeSource from './walenkamp-bontekoestraat-footprints.json';
import zemblaSource from './walenkamp-nova-zemblastraat-footprints.json';

/**
 * H.J.M. Walenkamp's housing for woningbouwvereniging Het Westen between the Tasmanstraat and the Nova Zemblastraat,
 * Spaarndammerbuurt (1913-16; gemeentelijk monument 223020; ordekaart object 14373, orde 1, 46 BAG panden in
 * artifacts/blocks/candidates.json). Split per front on the whole complex's frame (block-complex-prepare --complex
 * --surface-pand --party=shell --foot-to-ground; the Tasmanstraat is on the old IJ dike, 3DBAG lifts its west end 0.9 m):
 *  - walenkamp-tasmanstraat: Tasmanstraat 17-51, the long front to the IJ (17 panden);
 *  - walenkamp-bontekoestraat: Bontekoestraat 1-13 and the Nova Zemblastraat 234-256 corner (10);
 *  - walenkamp-nova-zemblastraat: Nova Zemblastraat 14-232 (19), two rows either side of Nova Zemblastraat 128-152 (not
 *    part of the object, left to the tiles).
 *
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0) 2025_09_29_07_20_07_00498/_00506 (Tasmanstraat w02-13,
 * w04-12), 2025_10_02_09_32_34_00146 (Bontekoestraat w01-282), 2025_09_29_07_20_07_00350/_00344 (Nova Zemblastraat w01-192,
 * w04-192), heights scaled to the 3DBAG gable bases (the crops read 1.14x short), and the register text (223020):
 *  - three storeys of red-brown brick (ground, first, second) and a white rendered third storey under white gables;
 *  - the fronts alternate per house between a forward bay ending in a steep white gable (paired two by two round a stair bay)
 *    and a set-back bay; the gables carry a round light in a ring of sunken dots and deep white bargeboards; a larger,
 *    higher gable in the middle of the long fronts; one wide three-light window per storey under each gable, narrow
 *    upright windows in the set-back and stair bays;
 *  - a row of yellow brick squares under the first-floor sills, orange-red brick courses at the storey lines;
 *  - pairs of round-arched brick portals in the set-back bays (dark green doors);
 *  - on the Tasmanstraat and the Nova Zemblastraat the set-back bays' third storey sits in the orange pantile roof slope
 *    over a white cornice; on the Bontekoestraat it is rendered white like the gabled bays;
 *  - white-framed canted glazed oriels from the first floor to the gable base: under the gables nearest the block ends
 *    and under the middle gable (two on the Tasmanstraat, one on the Bontekoestraat).
 * Lane gap-vogelbuurt-20261207: the Tasmanstraat set-back bays' third storey as a pantile mansard slope with one dormer of
 * two lights (`mansard`, where 3DBAG draws a vertical wall), and the white attic dormers over the set-back and stair bays
 * (`atticDormer`) on the Tasmanstraat fronts.
 * Not modelled: the bargeboards' brackets (a plain board), the hipped tops of some Bontekoestraat gables, the attic
 * dormers on the Bontekoestraat and Nova Zemblastraat (3DBAG roof kept), the corner erkers' wrap round the corner (the corner bays take the front rows),
 * downpipes, house numbers, street signs, the court sides (no public view: a plain grid).
 */
const C = {brick: 'brick', render: 'stone', tile: 'red', line: 'pink', square: 'ochre', frame: 'frame', door: 'dark', panel: 'slate', sill: 'concrete', glass: 'glass', flat: 'blue'} as const satisfies Record<string, Col>;
const WIN = (o: Partial<OpenOpts>): OpenOpts => ({depth: 0.16, edge: 0.07, bar: 0.06, frame: C.frame, sill: C.sill, ...o});

type Part = {
  /** outward normals of the street fronts (native x east, z south) */ streets: P2[];
  /** the set-back bays' third storey in the roof slope over a white cornice */ mansard: boolean;
  /** the middle gable's oriels: two flanking a narrow column, or one on the axis */ big: 'twin' | 'single';
  /** gables (counted from each end of a front of four gables or more) with an oriel */ endOriels: number;
  /** block-end gables with an oriel, by a native point near them (within 7 m) */ orielAt?: P2[];
};
const PARTS: Record<string, Part> = {
  tasman: {streets: [[0.215, -0.977], [-0.976, -0.216]], mansard: true, big: 'twin', endOriels: 2},
  bontekoe: {streets: [[-0.976, -0.216], [-0.212, 0.977]], mansard: false, big: 'single', endOriels: 0, orielAt: [[-66, 17]]},
  zembla: {streets: [[-0.212, 0.977]], mansard: false, big: 'twin', endOriels: 0, orielAt: [[91, 46]]},
};

/** Storey rows at a gable base of 13.5 m (Tasmanstraat), scaled by the part's own gable base. */
const ROWS = {ground: [0.45, 2.5], f1: [4.0, 6.0], f2: [7.25, 9.25], f3: [10.6, 12.6], white: 10.0, cornice: 10.75, mansardWin: [11.05, 12.5],
  lines: [3.2, 3.8, 6.45, 9.7], squares: 3.42, door: [0.05, 2.95], spring: 2.2, oriel: 3.5} as const;

type Src = Shell & {complexRings: number[][][]; complexBagIds: string[]; bagId: string; extraBagIds: string[]};
type Extra = (b: BuildingTools) => void;
const dot = (a: P2, b: P2) => a[0] * b[0] + a[1] * b[1];
const unit = (r: Run): P2 => [(r.b[0] - r.a[0]) / r.len, (r.b[1] - r.a[1]) / r.len];
function inRing(ring: number[][], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}

function prepare(raw: Src): Shell {
  const feet = raw.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const m = mergeGableHalves(feet as never, raw.surfacePand);
  const surfaces = snapAcrossPands(m.surfaces as never, m.pands!, 0.08);
  return {...raw, surfacePand: m.pands!, surfaces: weldTJunctions(surfaces as never) as never, groundsNAP: undefined};
}

type Gable = {s0: number; s1: number; apex: number; base: number; off: number; big?: boolean};
type Line = {N: P2; u: P2; off: number; smin: number; smax: number; runs: Run[]};

/** The street front lines: runs facing a street normal, on the outermost line (light-well walls stand 10 m back). */
function streetLines(runs: Run[], part: Part): Line[] {
  const out: Line[] = [];
  for (const N of part.streets) {
    const mine = runs.filter(r => dot(r.n, N) > 0.95);
    if (!mine.length) continue;
    const offOf = (r: Run) => dot([(r.a[0] + r.b[0]) / 2, (r.a[1] + r.b[1]) / 2], N);
    const u: P2 = [N[1], -N[0]], along = (p: P2) => dot(p, u);
    // one line per row of runs within 1.2 m of each other's offset (a front may be two rows apart: none here)
    const top = Math.max(...mine.map(offOf));
    const row = mine.filter(r => offOf(r) > top - 1.2);
    // split at gaps over 3 m (Nova Zemblastraat 128-152 between the two rows)
    row.sort((p, q) => Math.min(along(p.a), along(p.b)) - Math.min(along(q.a), along(q.b)));
    let cur: Run[] = [];
    const flush = () => {
      if (!cur.length) return;
      const ss = cur.flatMap(r => [along(r.a), along(r.b)]);
      out.push({N, u, off: Math.max(...cur.map(offOf)), smin: Math.min(...ss), smax: Math.max(...ss), runs: cur});
      cur = [];
    };
    for (const r of row) {
      const s0 = Math.min(along(r.a), along(r.b));
      if (cur.length && s0 > Math.max(...cur.flatMap(c => [along(c.a), along(c.b)])) + 3) flush();
      cur.push(r);
    }
    flush();
  }
  return out;
}

/**
 * Gables on a line: front walls rising 1.2 m over their sides' tops with the apex near the middle (merged halves); and the
 * larger middle gable, which 3DBAG draws as two halves rising to the ends of a taller middle piece: every front piece over
 * the ordinary apexes by 1.2 m, touching pieces joined into one gable.
 */
function gablesOn(src: Shell, L: Line): Gable[] {
  type W = Gable & {mid: boolean};
  const ws: W[] = [];
  for (const sf of src.surfaces) {
    if (sf.type !== 'WallSurface') continue;
    const r = sf.rings[0], ys = r.map(p => p[1]);
    const s = r.map(p => p[0] * L.u[0] + p[2] * L.u[1]), o = r.map(p => p[0] * L.N[0] + p[2] * L.N[1]);
    if (Math.max(...o) - Math.min(...o) > 0.1 || Math.abs(o[0] - L.off) > 1.2) continue;
    const s0 = Math.min(...s), s1 = Math.max(...s);
    if (s1 < L.smin - 0.1 || s0 > L.smax + 0.1 || s1 - s0 < 0.8 || Math.min(...ys) > 1) continue;
    const at = (t: number) => Math.max(...r.filter((_, k) => Math.abs(s[k] - t) < 0.05).map(p => p[1]));
    const apex = Math.max(...ys), sa = s[ys.indexOf(apex)];
    ws.push({s0, s1, apex, base: Math.min(at(s0), at(s1)), off: o[0], mid: apex >= Math.min(at(s0), at(s1)) + 1.2 && s1 - s0 >= 2 && Math.abs(sa - (s0 + s1) / 2) < 0.35 * (s1 - s0)});
  }
  const ord = ws.filter(w => w.mid).map(w => w.apex).sort((p, q) => p - q), usual = ord[Math.floor(ord.length / 2)] ?? 99;
  const tall = ws.filter(w => w.apex > usual + 1.2).sort((p, q) => p.s0 - q.s0);
  const out: Gable[] = ws.filter(w => w.mid && w.apex <= usual + 1.2).map(({mid: _m, ...g}) => g);
  for (const w of tall) {
    const prev = out.find(g => g.big && w.s0 < g.s1 + 0.3 && w.s1 > g.s0 - 0.3);
    if (prev) { prev.s0 = Math.min(prev.s0, w.s0); prev.s1 = Math.max(prev.s1, w.s1); if (w.apex > prev.apex) prev.off = w.off; prev.apex = Math.max(prev.apex, w.apex); prev.base = Math.min(prev.base, w.base); continue; }
    out.push({s0: w.s0, s1: w.s1, apex: w.apex, base: w.base, off: w.off, big: true});
  }
  return out.sort((p, q) => p.s0 - q.s0);
}

/** The round gable light: dark glass in a white ring 8 cm proud, a cross bar, and a ring of sunken grey dots round it. */
function oculus(b: BuildingTools, f: Frame, s: number, y: number, r: number) {
  const disc = new T.Shape(); disc.absarc(0, 0, r - 0.09, 0, Math.PI * 2, false);
  put(b, f, new T.ExtrudeGeometry(disc, {depth: 0.17, bevelEnabled: false, curveSegments: 6}), s, y, -0.05, C.glass);
  const ring = new T.Shape(); ring.absarc(0, 0, r, 0, Math.PI * 2, false);
  const hole = new T.Path(); hole.absarc(0, 0, r - 0.09, 0, Math.PI * 2, true); ring.holes.push(hole);
  put(b, f, new T.ExtrudeGeometry(ring, {depth: 0.26, bevelEnabled: false, curveSegments: 6}), s, y, -0.05, C.frame);
  slab(b, f, s, y - 0.03, 2 * r - 0.16, 0.06, 0.1, C.frame);
  slab(b, f, s, y - r + 0.08, 0.06, 2 * r - 0.16, 0.1, C.frame);
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; slab(b, f, s + Math.cos(a) * (r + 0.2), y + Math.sin(a) * (r + 0.2) - 0.05, 0.1, 0.1, 0.07, C.sill); }
}

/** The gable's deep white bargeboards along both rakes, 0.3 m past the eaves, and a white ledge across its base. */
function bargeboards(b: BuildingTools, f: Frame, G: Gable) {
  const sm = (G.s0 + G.s1) / 2, hw = (G.s1 - G.s0) / 2, h = G.apex - G.base, k = 0.3 / hw;
  for (const sg of [-1, 1]) {
    const x0 = sg * (hw + 0.3), y0 = -h * k, x1 = 0, y1 = h;
    const pts: [number, number][] = [[x0, y0], [x1, y1], [x1, y1 + 0.28], [x0, y0 + 0.28]];
    poly(b, f, sm, G.base, sg < 0 ? pts : pts.map(([x, y]) => [x, y] as [number, number]).reverse(), 0.42, C.render);
  }
  longBand(b, {f, len: 0}, G.s0, G.s1, G.base - 0.22, G.base + 0.02, 0.28, C.render);
}

/** A round-arched brick portal: a rectangular hole to the crown with brick spandrels filling its upper corners. */
function portal(wins: Win[], extras: Extra[], f: () => Frame, s: number, w: number, yd: [number, number], spring: number) {
  wins.push({s, w, y: yd, o: {depth: 0.36, edge: 0.06, frame: C.frame, back: C.door, sill: false}});
  extras.push(b => {
    const r = w / 2, crown = yd[1], sp = Math.min(spring, crown - r);
    for (const sg of [-1, 1]) {
      const pts: [number, number][] = [[sg * r, sp], [sg * r, crown]];
      for (let k = 0; k <= 6; k++) { const a = (k / 6) * Math.PI / 2; pts.push([sg * r * Math.sin(a), sp + r * Math.cos(a) + (crown - sp - r)]); }
      const ring = sg < 0 ? pts : pts.slice().reverse();
      poly(b, f(), s, 0, ring, 0.34, C.brick, -0.34);
    }
    // the orange-red rowlock arch round the head, 6 cm proud
    const arch = new T.Shape();
    for (let j = 0; j <= 8; j++) { const a = Math.PI * j / 8, R = r + 0.14; if (j === 0) arch.moveTo(R * Math.cos(a), R * Math.sin(a)); else arch.lineTo(R * Math.cos(a), R * Math.sin(a)); }
    for (let j = 8; j >= 0; j--) { const a = Math.PI * j / 8; arch.lineTo(r * Math.cos(a), r * Math.sin(a)); }
    put(b, f(), new T.ExtrudeGeometry(arch, {depth: 0.06, bevelEnabled: false}), s, crown - r, 0, C.line);
  });
}

/**
 * The set-back bays' mansard storey on the Tasmanstraat (lane gap-vogelbuurt-20261207, w02-13 / w04-12): 3DBAG draws it as
 * the vertical wall up to the roof (13.1 m); in the photos it is a steep pantile slope from the white cornice, 0.55 m out at
 * its foot to the wall plane at its top, with one tile-cheeked dormer of two lights per bay under a white cap. The slope is
 * a tile wedge in front of the wall on [r0, r1] (frame f on the wall plane), the dormer a box through it.
 */
const MANSARD = {cornice: 0.62, foot: 0.55, dormerW: 2.0, dormerOut: 0.64} as const;
function mansard(b: BuildingTools, f: Frame, r0: number, r1: number, y0: number, top: number) {
  const yt = top - 0.03, h = yt - y0;
  if (h < 1.2 || r1 - r0 < 1.0) return;
  // the wedge: its section (out, up) extruded along the bay, from the bay's far end back to r0
  const g: Frame = {origin: [f.origin[0] + f.tangent[0] * r1, f.origin[1] + f.tangent[1] * r1], tangent: f.n, n: [-f.tangent[0], -f.tangent[1]]};
  poly(b, g, 0, y0, [[-0.1, 0], [MANSARD.foot, 0], [0.02, h], [-0.1, h]], r1 - r0 - 0.02, C.tile, 0.01);
  // the dormer: a tile box from the wall to its front, the two-light window set in it, a white cap
  const sm = (r0 + r1) / 2, w = Math.min(MANSARD.dormerW, r1 - r0 - 0.8), d0 = y0 + 0.2, d1 = yt - 0.12;
  if (w < 1.0) return;
  slab(b, f, sm, d0, w, d1 - d0, MANSARD.dormerOut, C.tile);
  const ff: Frame = {origin: [f.origin[0] + f.n[0] * MANSARD.dormerOut, f.origin[1] + f.n[1] * MANSARD.dormerOut], tangent: f.tangent, n: f.n};
  timberWindow(b, ff, sm, d0 + 0.12, w - 0.24, d1 - d0 - 0.24, {cols: 2, rows: 2, rowWeights: [0.7, 0.3], frame: C.frame, glass: C.glass, sill: null, out: 0.02});
  slab(b, f, sm, d1, w + 0.16, 0.12, MANSARD.dormerOut + 0.1, C.render);
}
/** The rearmost street wall (offset along the frame's normal) over the front's columns t0..t1, within 1.5 m of its plane. */
function wallBackAt(src: Shell, f: Frame, t0: number, t1: number) {
  let back = 0;
  for (const sf of src.surfaces as {type: string; rings: number[][][]}[]) {
    if (sf.type !== 'WallSurface') continue;
    const r = sf.rings[0].map(p => [(p[0] - f.origin[0]) * f.tangent[0] + (p[2] - f.origin[1]) * f.tangent[1], (p[0] - f.origin[0]) * f.n[0] + (p[2] - f.origin[1]) * f.n[1]]);
    if (r.some(p => Math.abs(p[1]) > 1.5) || Math.max(...r.map(p => p[0])) < t0 || Math.min(...r.map(p => p[0])) > t1) continue;
    back = Math.min(back, ...r.map(p => p[1]));
  }
  return back;
}

/**
 * An attic dormer in the upper roof over a bay (w02-13: a white dormer of two lights over each set-back bay, one light over
 * each stair bay): its front 0.9 m behind the wall (at least 0.85 m behind every wall piece under it), 1.2 m of lights, cheeks 1.5 m back.
 * Needs the slope to rise from the front and bury the back at both cheeks; otherwise left off.
 */
function atticDormer(b: BuildingTools, src: Shell, f: Frame, s: number, w: number, n: number) {
  if (w < 0.7) return;
  const roofAt = (t: number, o: number) => roofHeightAt(src.surfaces as never, f.origin[0] + f.tangent[0] * t + f.n[0] * o, f.origin[1] + f.tangent[1] * t + f.n[1] * o);
  // (the front stands 0.85 m behind every wall under it: nearer, the front wall below would read as its host)
  const t0 = s - w / 2, t1 = s + w / 2, out = Math.min(-0.9, wallBackAt(src, f, t0, t1) - 0.85), depth = 1.5;
  const yF = roofAt(s, out), yB = roofAt(s, out - depth);
  if (yF === null || yB === null || yB < yF + 1.5) return;
  const y0 = yF - 0.12, y1 = yF + 1.15;
  const ok = [t0 + 0.08, s, t1 - 0.08].every(t => { const p = roofAt(t, out), k = roofAt(t, out - depth); return p !== null && k !== null && Math.abs(p - yF) < 0.2 && k > y1 + 0.15; });
  if (!ok) return;
  const lights: Win[] = [{s, w: w - 0.3, y: [y0 + 0.3, y1 - 0.18], o: {depth: 0.1, edge: 0.06, frame: C.frame, cols: n, bars: [0.62 * (y1 - y0 - 0.48)]}}];
  stripDormer(b, {f, len: 0}, {t0, t1, y0, y1, out, depth, wall: C.render, cap: C.render, lights});
}

function buildPart(b: BuildingTools, raw: Src, part: Part) {
  const src = prepare(raw);
  const all = raw.complexRings, own = new Set([raw.bagId, ...raw.extraBagIds]);
  const inOther = (x: number, z: number) => all.some((r, k) => !own.has(raw.complexBagIds[k]) && inRing(r, x, z));
  const runs = outerRuns({...src, nativeRings: all} as never, () => false).filter(e => e.len >= 0.5);
  const lines = streetLines(runs, part);
  const fronts: Front[] = [];
  const extras: Extra[] = [];
  const allGables = lines.map(L => gablesOn(src, L));
  const bases = allGables.flat().map(g => g.base).sort((p, q) => p - q);
  const k = (bases[Math.floor(bases.length / 2)] ?? 13.5) / 13.5;
  const Y = (v: number) => Math.round(v * k * 100) / 100;
  const Yr = (r: readonly [number, number]): [number, number] => [Y(r[0]), Y(r[1])];
  const ground = Yr(ROWS.ground), f1 = Yr(ROWS.f1), f2 = Yr(ROWS.f2), f3 = Yr(ROWS.f3), uppers = [f1, f2, f3];

  lines.forEach((L, li) => {
    const gs = allGables[li];
    const a: P2 = [L.N[0] * L.off + L.u[0] * L.smin, L.N[1] * L.off + L.u[1] * L.smin];
    const len = L.smax - L.smin, sOf = (sAbs: number) => sAbs - L.smin;
    const frameAt = (sOff: number): Frame => ({origin: [a[0] + L.N[0] * sOff, a[1] + L.N[1] * sOff], tangent: L.u, n: L.N});
    const wins: Win[] = [], segs: Seg[] = [];
    const mansardSpans: [number, number][] = [];
    const brickBands: [number, Col][] = [[Y(ROWS.white), C.brick], [99, C.render]];
    const narrowCol = (s: number, rows: [number, number][], w = 0.95) => { for (const y of rows) wins.push({s, w, y, o: WIN({bars: [0.68 * (y[1] - y[0])]})}); };
    const wideCol = (s: number, rows: [number, number][], w: number) => { for (const y of rows) wins.push({s, w, y, o: WIN({cols: 3, bars: [0.68 * (y[1] - y[0])]})}); };
    const oriels: {s: number; G: Gable}[] = [];
    const ord = gs.filter(g => !g.big);
    gs.forEach(G => {
      const s0 = sOf(G.s0), s1 = sOf(G.s1), sm = (s0 + s1) / 2, w = s1 - s0, rank = ord.indexOf(G);
      const big = !!G.big;
      if (big && part.big === 'twin') {
        for (const sg of [-1, 1]) { const s = sm + sg * (w / 2 - 2.2); wideCol(s, [ground], 2.6); oriels.push({s, G}); }
        narrowCol(sm, [ground, ...uppers]);
      } else if (big) {
        oriels.push({s: sm, G}); wideCol(sm, [ground], 2.4);
        for (const sg of [-1, 1]) narrowCol(sm + sg * (w / 2 - 0.9), [ground, ...uppers]);
      } else {
        const gp: P2 = [L.N[0] * G.off + L.u[0] * (G.s0 + G.s1) / 2, L.N[1] * G.off + L.u[1] * (G.s0 + G.s1) / 2];
        const end = (ord.length >= 4 && rank >= 0 && (rank < part.endOriels || rank >= ord.length - part.endOriels))
          || (part.orielAt ?? []).some(q => Math.hypot(q[0] - gp[0], q[1] - gp[1]) < 7);
        // a corner bay standing 0.3 m or more proud beside the gable leaves no room for the oriel's side facet (Tasmanstraat 17)
        const crowded = L.runs.some(r => {
          const ro = dot([(r.a[0] + r.b[0]) / 2, (r.a[1] + r.b[1]) / 2], L.N), [p, q] = [dot(r.a, L.u), dot(r.b, L.u)].sort((x, y) => x - y);
          return ro > G.off + 0.3 && q > G.s0 - 1.5 && p < G.s1 + 1.5;
        });
        if (end && !crowded) { oriels.push({s: sm, G}); wideCol(sm, [ground], Math.min(2.6, w - 1.0)); } else wideCol(sm, [ground, ...uppers], Math.min(2.6, w - 1.0));
      }
      extras.push(bb => {
        const f = frameAt(G.off - L.off);
        bargeboards(bb, {...f, origin: [f.origin[0] + L.u[0] * 0, f.origin[1] + L.u[1] * 0]}, {...G, s0, s1});
        oculus(bb, f, sm, G.base + 0.22 * (G.apex - G.base), Math.min(0.5, 0.11 * w));
      });
    });
    // the bays between the gables (and from the front's ends to the first and last gable)
    const edges = [0, ...gs.flatMap(G => [sOf(G.s0), sOf(G.s1)]), len];
    for (let i = 0; i + 1 < edges.length; i += 2) {
      const g0 = edges[i], g1 = edges[i + 1], w = g1 - g0, sm = (g0 + g1) / 2;
      if (w < 1.2) continue;
      const set = w >= 3.0;
      if (!set) {
        narrowCol(sm, [ground, f1, f2, part.mansard && w >= 3 ? Yr(ROWS.mansardWin) : f3], Math.min(1.0, w - 0.4));
        if (part.mansard) extras.push(bb => atticDormer(bb, src, frameAt(0), sm, Math.min(1.0, w - 0.5), 1));
        continue;
      }
      if (part.mansard) extras.push(bb => atticDormer(bb, src, frameAt(0), sm, Math.min(1.5, w - 1.2), 2));
      const n = Math.max(2, Math.round(w / 2.2)), pitch = w / n;
      const cols = Array.from({length: n}, (_, j) => g0 + pitch * (j + 0.5));
      for (const s of cols) {
        narrowCol(s, [f1, f2]);
        if (!part.mansard) narrowCol(s, [f3]);
      }
      // the portal pair (an inner pair of a wide bay; the outer columns keep ground windows)
      const pair = n === 2 ? cols : [cols[Math.floor(n / 2) - 1], cols[Math.floor(n / 2)]];
      for (const s of cols) if (!pair.includes(s)) narrowCol(s, [ground]);
      for (const s of pair) portal(wins, extras, () => frameAt(0), s, Math.min(1.45, pitch - 0.5), Yr(ROWS.door), Y(ROWS.spring));
      if (part.mansard) mansardSpans.push([g0, g1]);
    }
    // an opening stands on one run of the front (a notch at a block end has none at the line)
    const spans = L.runs.map(r => [sOf(dot(r.a, L.u)), sOf(dot(r.b, L.u))].sort((p, q) => p - q));
    const onRun = (x: Win) => spans.some(([p, q]) => x.s - x.w / 2 > p - 0.05 && x.s + x.w / 2 < q + 0.05);
    for (let j = wins.length - 1; j >= 0; j--) if (!onRun(wins[j])) wins.splice(j, 1);
    // segments: the set-back bays of mansard fronts take render to the cornice and tile above it
    const cuts = [0, ...mansardSpans.flat(), len];
    for (let i = 0; i + 1 < cuts.length; i++) {
      const s: [number, number] = [cuts[i], cuts[i + 1]], m = mansardSpans.some(([p, q]) => Math.abs(p - s[0]) < 1e-6 && Math.abs(q - s[1]) < 1e-6);
      if (s[1] - s[0] < 1e-6) continue;
      segs.push({s, bands: m ? [[Y(ROWS.white), C.brick], [Y(ROWS.cornice), C.render], [99, C.tile]] : brickBands, wins: wins.filter(x => x.s >= s[0] && x.s < s[1])});
    }
    // ornament on every run at its own plane (the fronts jog 0.1-0.2 m between bays)
    for (const r of L.runs) {
      const sa = sOf(dot(r.a, L.u)), sb = sOf(dot(r.b, L.u)), r0 = Math.min(sa, sb), r1 = Math.max(sa, sb);
      const ro = dot([(r.a[0] + r.b[0]) / 2, (r.a[1] + r.b[1]) / 2], L.N) - L.off, top = r.top ?? 12;
      if (top < Y(ROWS.white) + 0.5 || r1 - r0 < 0.4) continue;
      extras.push(bb => {
        const F: FR = {f: frameAt(ro), len: 0};
        for (const y of ROWS.lines) longBand(bb, F, r0 + 0.01, r1 - 0.01, Y(y), Y(y) + 0.08, 0.12, C.line);
        const n = Math.max(1, Math.floor((r1 - r0 - 0.2) / 0.62)), p = (r1 - r0) / n;
        for (let j = 0; j < n; j++) slab(bb, F.f, r0 + p * (j + 0.5), Y(ROWS.squares), 0.24, 0.24, 0.13, C.square);
        const inGable = gs.some(G => sOf(G.s0) < (r0 + r1) / 2 && sOf(G.s1) > (r0 + r1) / 2);
        const mans = mansardSpans.some(([p0, p1]) => p0 < (r0 + r1) / 2 && p1 > (r0 + r1) / 2);
        if (mans) { longBand(bb, F, r0 + 0.01, r1 - 0.01, Y(ROWS.cornice) - 0.22, Y(ROWS.cornice) + 0.02, MANSARD.cornice, C.render); mansard(bb, F.f, r0, r1, Y(ROWS.cornice) + 0.02, top); }
        else if (!inGable) longBand(bb, F, r0 + 0.01, r1 - 0.01, top - 0.25, top + 0.02, 0.4, C.render);
      });
    }
    for (const {s, G} of oriels) extras.push(bb => {
      const f = frameAt(G.off - L.off), body: [number, number] = [Y(ROWS.oriel), G.base - 0.25];
      cantedBayOn(bb, {...f, origin: [f.origin[0] + L.u[0] * s, f.origin[1] + L.u[1] * s]}, {plan: {t: 0, base: 2.6, front: 1.5, out: 0.5}, body,
        windows: uppers.map(([y0, y1]) => ({y0, y1: Math.min(y1, body[1] - 0.2), cols: 2, rows: 1, margin: 0.16, sideCols: 1, out: 0.02})),
        bands: uppers.flatMap(([y0, y1]) => [{y: y0 - 0.14, h: 0.12, d: 0.07, colour: C.frame}, {y: Math.min(y1, body[1] - 0.2) + 0.02, h: 0.12, d: 0.07, colour: C.frame}]),
        corbel: {y0: body[0] - 0.5, foot: 0.25, colour: C.render}, colours: {wall: C.panel, trim: C.render, glass: C.glass, frame: C.frame}});
      slab(bb, f, s, body[1], 2.9, 0.16, 0.78, C.render);
    });
    fronts.push({tag: `w${li}`, a, b: [a[0] + L.u[0] * len, a[1] + L.u[1] * len], n: L.N, ownEdge: true, segs, extra: () => {}});
  });

  const streetN = part.streets;
  const court = (yb: number, yt: number): Zone => ({
    bands: [[99, C.brick]],
    rows: [ground, f1, f2].filter(y => y[1] < yt - 0.4 && y[0] > yb + 0.1).map(y => ({y, pitch: 3.0, w: 1.2, o: {depth: 0.16, frame: C.frame, edge: 0.06, cols: 2}})),
  });
  buildHandBlock(b, {
    src, fronts, wall: C.brick, roof: C.tile, ledge: C.brick, setbackAbove: 99, setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.06, frame: C.frame},
    roofFor: s => (roofSlope(s) < 10 ? C.flat : C.tile),
    // 3DBAG walls left in the shell: the gable triangles and upper remnants white, walls from the ground brick (the owner
    // front's first band was tile on a front that starts with a set-back bay, which turned a corner gable orange)
    shellWallFor: s => (Math.min(...s.rings[0].map(p => p[1])) > 9 ? C.render : C.brick),
    zoned: w => (w.yt - w.yb > 5 && w.len > 3.0 && w.yb < 1 && streetN.some(N => dot(w.n, N) < -0.9) ? court(w.yb, w.yt) : null),
    // light-well walls (10 m behind the street line, facing the street) stay plain
    plain: w => lines.some(L => dot(w.n, L.N) > 0.9 && w.cx * L.N[0] + w.cz * L.N[1] < L.off - 2) || w.yt - w.yb < 2.5 || w.len < 2.2 || inOther(w.cx + w.n[0] * 0.3, w.cz + w.n[1] * 0.3) || !streetN.some(N => Math.abs(dot(w.n, N)) > 0.9),
  });
  // (the attic dormers' fronts are faces: flushed after the extras, on the mansard fronts only)
  if (part.mansard) resetFaces();
  for (const x of extras) x(b);
  if (part.mansard) flushFaces(b);
}

const part = (s: unknown) => s as Src;
export const buildWalenkampTasmanstraat = (_w: number, _d: number, b: BuildingTools) => buildPart(b, part(tasmanSource), PARTS.tasman);
export const buildWalenkampBontekoestraat = (_w: number, _d: number, b: BuildingTools) => buildPart(b, part(bontekoeSource), PARTS.bontekoe);
export const buildWalenkampNovaZemblastraat = (_w: number, _d: number, b: BuildingTools) => buildPart(b, part(zemblaSource), PARTS.zembla);
