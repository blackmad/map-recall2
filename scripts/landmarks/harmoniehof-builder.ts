import type {BuildingTools} from './cultural-builders';
import {ledgeStrip, slab} from './nearbar-kit';
import {band, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {boxBand, buildHandBlock, longBand, type Front, type P2, type Seg, type Src, type Win, type Zone} from './hand-block-kit';
import {weldTJunctions} from './canal-front-kit';
import {levelToCommonGround, snapAcrossPands} from './multi-pand-shell-prepare';
import noordSource from './harmoniehof-noord-footprints.json';
import zuidSource from './harmoniehof-zuid-footprints.json';

/**
 * HARMONIEHOF, Amsterdam-Zuid (J.C. van Epen with M.J.E. Lippits, 1920-23; rijksmonumenten, e.g. 527814 for the north
 * block): the two long closed blocks either side of the Harmoniehof garden court, each of 24 BAG panden (ordekaart objects
 * 10110 and 10107, artifacts/blocks/candidates.json), merged by multi-pand-shell-prepare.ts on their 3DBAG LoD2.2 shells.
 * Each block is a ring of three-storey houses round private back gardens; one row faces the court, the other the outer
 * street (Gerard Terborgstraat on the north, Reijnier Vinkeleskade on the south).
 *
 * The register text (RCE 527814, verbatim in scripts/landmarks/harmoniehof-noord-brief.md): three storeys, an overhanging
 * hipped roof of red pantiles, squat brick chimneys on the ridge, a simple projecting gutter cornice, symmetric red-brown brick
 * fronts, rectangular windows under a brick header course with a bevelled tiled sill, a high plinth of dark brick, hoist
 * beams between the first and second floor, paired entrance doors with a small brick stoop, panelled doors with barred
 * fanlights; tapering buttresses with a stone cap at the block corners.
 *
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0, 50 px/m, crop foot at the pavement):
 * recording_2025-07-30_09-09-11_00276 (court front of pand 133960), _00363 (Gerard Terborgstraat front of pand 118973),
 * _00379 (the east corner), recording_2025-07-30_09-27-21_00111 and _00107 (south block). Each pand front of about 16 m is
 * one symmetric module of five bays, wide / narrow / wide / narrow / wide: the wide bays carry a three-light window on the
 * ground floor, a three-light window with a white flower shelf on the first and a four-light window on the second; the
 * narrow bays carry the paired black doors in a white surround on the ground floor and two-light windows above. Heights:
 * ground windows 1.45-3.0 m, doors 0.3-3.0 m, first floor 4.9-6.4 m, second 7.9-9.2 m, the white soffit of the eaves at the
 * 3DBAG wall top (9.2-9.8 m). Shorter fronts take three bays (wide / narrow / wide), longer ones seven.
 * Colours from the crops: the brick reads #a79389 sunlit and #74726f in the shade of the eaves (brick and pale mortar
 * together); white frames, eaves and shelves; black doors.
 * The register's "erkers" are the shallow full-height bays at every pand seam (0.75 m proud, chamfered cheeks, ~2.8 m face),
 * which the 3DBAG outline has: each carries one wide window stack; the recessed middle between them carries door / wide /
 * door. Garden walls take a plain window grid (no photograph reaches the gardens); walls under 8.8 m are left blank.
 * Not modelled: the tapering corner buttresses, window bars in the fanlights, the grey gutter, downpipes, the ivy, and one
 * first-floor light (GATE_HOLDOUTS).
 */
export type Shell = Src & {nativeRings: number[][][]; facadeRings: number[][][]; surfacePand: number[]; groundsNAP?: number[]};

/** The merged shell on one ground with its T-junctions welded, so neighbouring panden share their seam edges. */
export function healShell(src: Shell): Shell {
  const level = src.groundsNAP ? levelToCommonGround(src.surfaces, src.surfacePand, src.groundsNAP) : src.surfaces;
  return {...src, surfaces: weldTJunctions(snapAcrossPands(level, src.surfacePand) as never) as never};
}

const BRICK: Col = 'brick', PLINTH: Col = 'greyBrick', WHITE: Col = 'stone', FRAME: Col = 'frame', TILE: Col = 'red', ZINC: Col = 'slate', DOOR: Col = 'dark';
const PLINTH_TOP = 0.9;
/** Opening heights (m above the pavement), from the court crop. */
const G: [number, number] = [1.45, 3.0], DOORS: [number, number] = [0.3, 3.0], F1: [number, number] = [4.9, 6.4], F2: [number, number] = [7.9, 9.15];
const WIN: OpenOpts = {depth: 0.16, frame: FRAME, edge: 0.09, bar: 0.08, sill: ZINC};
/**
 * Openings left out (native x, z, a height inside the opening): the south block's 15.5 m Reijnier Vinkeleskade wall of pand
 * 0363100012109891 exports as faces a fraction of a degree apart, and the openings gate cannot host this one first-floor
 * light on any of them. Every other opening of the module stands.
 */
const GATE_HOLDOUTS: [number, number, number][] = [[87.67, 46.18, 5.65]];

/** Distance from (x, z) to a closed ring's outline. */
function toRing(ring: number[][], x: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length], dx = c[0] - a[0], dz = c[1] - a[1], L2 = dx * dx + dz * dz || 1e-9;
    const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
    best = Math.min(best, Math.hypot(x - a[0] - u * dx, z - a[1] - u * dz));
  }
  return best;
}
function inRing(ring: number[][], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}

export type Run = {a: P2; b: P2; n: P2; len: number; top?: number; pieces?: [P2, P2, number][]};
/** A point in the enclosed back gardens: rays in sixteen directions all meet a pand of the block within 80 m. */
export function enclosed(rings: number[][][], x: number, z: number): boolean {
  for (let k = 0; k < 16; k++) {
    const c = Math.cos(k * Math.PI / 8), sn = Math.sin(k * Math.PI / 8);
    let hit = false;
    for (let d = 0.5; d <= 80 && !hit; d += 0.5) hit = rings.some(g => inRing(g, x + c * d, z + sn * d));
    if (!hit) return false;
  }
  return true;
}
/**
 * The outer fronts of the block as runs of the 3DBAG walls standing on the ground: walls are grouped where they are collinear
 * (normals within 6 degrees, planes within 0.1 m) and touch end to end, across pand seams. A run whose foot looks onto a point
 * enclosed by the block (`enclosed`) faces the back gardens and is left out, as are the party walls (every vertex
 * on another pand's outline). The runs are the erker faces (two half-faces of ~1.4 m on either side of a pand seam, 0.75 m
 * proud, with chamfered cheeks), the recessed middles of ~8.2 m between them, and the plain ends of the blocks.
 * `isCourt` (lane blocks-gratama-olympia-20261206) replaces the `enclosed` test: a block whose inner streets pass under gate
 * buildings encloses its streets as much as its courts. Absent: `enclosed` on the shell's rings, as before.
 */
export function outerRuns(src: Shell, isCourt?: (x: number, z: number) => boolean): Run[] {
  const rings = src.nativeRings, pieces: Run[] = [];
  for (const sf of src.surfaces) {
    if (sf.type !== 'WallSurface') continue;
    const r = sf.rings[0], foot = r.filter(p => p[1] < 1);
    if (foot.length < 2 || Math.max(...r.map(p => p[1])) < 3) continue;
    let p = foot[0], q = foot[1], best = 0;
    for (const u of foot) for (const v of foot) { const l = Math.hypot(u[0] - v[0], u[2] - v[2]); if (l > best) { best = l; p = u; q = v; } }
    if (best < 0.3) continue;
    const t: P2 = [(q[0] - p[0]) / best, (q[2] - p[2]) / best], mx = (p[0] + q[0]) / 2, mz = (p[2] + q[2]) / 2;
    let n: P2 = [t[1], -t[0]];
    if (rings.some(g => inRing(g, mx + n[0] * 0.3, mz + n[1] * 0.3))) n = [-n[0], -n[1]];
    if (rings.some(g => inRing(g, mx + n[0] * 0.3, mz + n[1] * 0.3))) continue;          // inside on both sides
    if (rings.filter(g => toRing(g, mx, mz) < 0.3).length > 1) continue;                    // party wall: its middle on two outlines
    if ((isCourt ?? ((x: number, z: number) => enclosed(rings, x, z)))(mx + n[0] * 1.5, mz + n[1] * 1.5)) continue;
    const fwd = t[0] * n[1] - t[1] * n[0] > 0;
    pieces.push({a: fwd ? [p[0], p[2]] : [q[0], q[2]], b: fwd ? [q[0], q[2]] : [p[0], p[2]], n, len: best, top: Math.min(...r.filter(v => v[1] > 1).map(v => v[1]))});
  }
  // chain pieces: b of one meets a of the next on the same plane
  const used = new Set<number>(), runs: Run[] = [];
  const same = (u: Run, v: Run) => u.n[0] * v.n[0] + u.n[1] * v.n[1] > 0.9998 && Math.abs((v.a[0] - u.a[0]) * u.n[0] + (v.a[1] - u.a[1]) * u.n[1]) < 0.05;
  pieces.forEach((pc, i) => {
    if (used.has(i)) return;
    used.add(i);
    let run: Run = {...pc, pieces: [[pc.a, pc.b, pc.top!]]}, grew = true;
    while (grew) {
      grew = false;
      pieces.forEach((o, j) => {
        if (used.has(j) || !same(run, o)) return;
        if (Math.hypot(o.a[0] - run.b[0], o.a[1] - run.b[1]) < 0.1) { run = {...run, b: o.b, pieces: [...run.pieces!, [o.a, o.b, o.top!]]}; used.add(j); grew = true; }
        else if (Math.hypot(o.b[0] - run.a[0], o.b[1] - run.a[1]) < 0.1) { run = {...run, a: o.a, pieces: [...run.pieces!, [o.a, o.b, o.top!]]}; used.add(j); grew = true; }
      });
    }
    run.len = Math.hypot(run.b[0] - run.a[0], run.b[1] - run.a[1]);
    runs.push(run);
  });
  return runs.filter(r => r.len >= 0.5);
}

/**
 * True for a facet of a bay window (erker): the 0.85-2.6 m middle face or slanted cheek of a canted bay. It meets another short
 * run at an outside corner of 20-70 degrees, or across the 0.2 m sliver 3DBAG draws at some of these corners. A cut-off block corner does not count: both its neighbours are long fronts.
 */
export function isBayFacet(runs: Run[], i: number): boolean {
  const e = runs[i];
  if (e.len < 0.85 || e.len > 2.6) return false;
  return runs.some((o, j) => {
    if (j === i || o.len > 2.6) return false;
    const c = e.n[0] * o.n[0] + e.n[1] * o.n[1];
    if (c > Math.cos(20 * Math.PI / 180) || c < Math.cos(70 * Math.PI / 180)) return false;
    return ([[e.a, o.a, o.b], [e.a, o.b, o.a], [e.b, o.a, o.b], [e.b, o.b, o.a]] as P2[][]).some(([p, q, far]) =>
      Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3 && (far[0] - q[0]) * e.n[0] + (far[1] - q[1]) * e.n[1] < -0.05);
  });
}

/** The window of a bay facet: 0.17 m of brick either side, two lights from 1 m wide. */
export const facetWindow = (len: number): {w: number; cols: number} => ({w: Math.min(1.9, len - 0.34), cols: len - 0.34 >= 1 ? 2 : 1});

/**
 * Bays of a run. An erker face (2-5.5 m) carries one wide bay, centred. A recessed middle or a plain front (5.5-12 m): door
 * bay, wide bay, door bay, the doors 27 % of the run from its ends (court crop: just inside the erker cheeks). Longer
 * runs: the five-bay module of the court crop (wide / narrow / wide / narrow / wide, or seven), centred.
 */
export function bays(len: number): {s: number; wide: boolean}[] {
  if (len < 2) return [];
  if (len < 5.5) return [{s: len / 2, wide: true}];
  if (len <= 12) return [{s: Math.max(1.3, 0.27 * len), wide: false}, {s: len / 2, wide: true}, {s: len - Math.max(1.3, 0.27 * len), wide: false}];
  const k = Math.max(1, Math.round((len - 3.5) / 6.25)), n = 2 * k + 1, p = Math.min(3.25, (len - 0.6) / n), s0 = (len - n * p) / 2;
  return Array.from({length: n}, (_, i) => ({s: s0 + (i + 0.5) * p, wide: i % 2 === 0}));
}

/** Front segments: plinth band to 0.9 m, except over the door bays (1.85 m doors from 0.3 m), where it stops under the stoop. */
function segments(len: number, bs: {s: number; wide: boolean}[], wins: Win[]): Seg[] {
  const cuts: number[] = [0];
  for (const {s, wide} of bs) if (!wide) cuts.push(s - 1.0, s + 1.0);
  cuts.push(len);
  const out: Seg[] = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const s0 = cuts[i], s1 = cuts[i + 1], door = i % 2 === 1;
    out.push({s: [s0, s1], bands: [[door ? 0.2 : PLINTH_TOP, PLINTH], [99, BRICK]], wins: wins.filter(w => w.s >= s0 && w.s < s1)});
  }
  return out;
}

/** Wide-bay window widths (ground/first, second floor) that keep 0.3 m of brick to the narrow bays and the run ends. */
function wideWidths(len: number, bs: {s: number; wide: boolean}[]): [number, number] {
  let room = len - 0.6;
  for (const b of bs) if (b.wide) for (const o of bs) if (!o.wide) room = Math.min(room, 2 * (Math.abs(o.s - b.s) - 0.6 - 0.3));
  return [Math.min(2.1, room), Math.min(2.9, room)];
}

function front(tag: string, e: Run, top: number, facet = false): Front {
  const wins: Win[] = [], bs = bays(e.len), [ww, w2] = wideWidths(e.len, bs);
  if (facet) {
    const {w, cols} = facetWindow(e.len);
    for (const y of [G, F1, F2]) wins.push({s: e.len / 2, w, y, o: {...WIN, cols}});
  }
  for (const {s, wide} of bs) {
    if (wide) {
      const w = ww;
      wins.push({s, w, y: G, o: {...WIN, cols: 3}}, {s, w, y: F1, o: {...WIN, cols: 3, sill: false}}, {s, w: w2, y: F2, o: {...WIN, cols: 4}});
    } else {
      wins.push({s, w: 1.85, y: DOORS, o: {depth: 0.25, frame: WHITE, edge: 0.1, back: DOOR, cols: 2, bar: 0.14, bars: [2.25]}});
      wins.push({s, w: 1.05, y: F1, o: {...WIN, cols: 2}}, {s, w: 1.15, y: F2, o: {...WIN, cols: 2}});
    }
  }
  // an opening stands on one 3DBAG wall piece, 0.12 m clear of its ends: the pieces of a run lie a few centimetres and a
  // fraction of a degree apart, and an opening across a seam is judged against neither (openings gate, outside)
  const u: P2 = [(e.b[0] - e.a[0]) / e.len, (e.b[1] - e.a[1]) / e.len];
  // pieces lower than 8.8 m (the 8.5 m walls at some block ends) are left blank: their 3DBAG faces split into planes the
  // openings gate cannot host an opening on
  const spans = (e.pieces ?? []).filter(pc => pc[2] >= (facet ? 7.9 : 8.8)).map(([p, q]) => [p, q].map(v => (v[0] - e.a[0]) * u[0] + (v[1] - e.a[1]) * u[1]).sort((x, y) => x - y));
  const fits = (w: Win) => spans.some(([p, q]) => w.s - w.w / 2 >= p + 0.12 && w.s + w.w / 2 <= q - 0.12);
  // a wide bay on the seam of two houses is their entrance bay (panorama recording_2025-07-30_09-09-11, both blocks): each house's
  // door against the seam, and over the doors one window a storey, coupled at the seam
  const atSeam = new Set<number>();
  for (const {s, wide} of bs) {
    const seam = wide && !fits({s, w: ww, y: F1}) ? spans.map(([, q]) => q).find(q => Math.abs(q - s) < ww / 2 && spans.some(([p]) => Math.abs(p - q) < 0.1)) : undefined;
    if (seam === undefined) continue;
    // brick free on the tighter side of the seam; under 0.7 m the seam is too near a corner for a pair: one window a storey, slid off it
    const room = Math.min(...[-1, 1].map(sg => { let w = 0; while (w < w2 / 2 && fits({s: seam + sg * (0.14 + (w + 0.05) / 2), w: w + 0.05, y: F2})) w += 0.05; return w; }));
    if (room < 0.7) {
      for (const w of wins) if (w.s === s) {
        for (let d = 0.05; d <= 1.6 && !fits(w); d += 0.05) w.s = [s - d, s + d].find(x => x - w.w / 2 > 0.3 && x + w.w / 2 < e.len - 0.3 && fits({...w, s: x})) ?? w.s;
        // no wall piece holds the whole window (a 3 m front beside a bay): as wide as the longest piece takes, in its middle
        if (!fits(w)) {
          const [p, q] = spans.reduce((m, v) => (Math.min(v[1], e.len) - v[0] > m[1] - m[0] ? v : m));
          const room = q - p - 0.5;
          if (room >= 1.0 && bs.length === 1) { w.s = (p + q) / 2; w.w = Math.min(w.w, room); w.o = {...w.o, cols: room > 1.8 ? 3 : 2}; }
        }
      }
      continue;
    }
    atSeam.add(s);
    for (let i = wins.length - 1; i >= 0; i--) if (wins[i].s === s) wins.splice(i, 1);
    const h1 = Math.min(ww / 2, room), h2 = Math.min(w2 / 2, room), door = Math.min(1.0, room);
    for (const sg of [-1, 1]) {
      const at = (w: number) => seam + sg * (0.14 + w / 2);
      wins.push({s: at(door), w: door, y: DOORS, o: {depth: 0.25, frame: WHITE, edge: 0.1, back: DOOR, cols: 1, bar: 0.14, bars: [2.25]}});
      wins.push({s: at(h1), w: h1, y: F1, o: {...WIN, cols: 1, sill: false}}, {s: at(h2), w: h2, y: F2, o: {...WIN, cols: h2 > 1.1 ? 2 : 1}});
    }
  }
  const dropped = (w: Win) => tag.startsWith('z') && GATE_HOLDOUTS.some(([x, z, y]) => Math.hypot(e.a[0] + u[0] * w.s - x, e.a[1] + u[1] * w.s - z) < 0.6 && w.y[0] < y && w.y[1] > y);
  for (let i = wins.length - 1; i >= 0; i--) if (!fits(wins[i]) || dropped(wins[i])) wins.splice(i, 1);
  return {
    tag, a: e.a, b: e.b, n: e.n,
    // an opening is cut in one band: the door bays take the plinth only under the stoop, the rest of the front to 0.9 m
    segs: [{s: [0, e.len], bands: [[0.2, PLINTH], [99, BRICK]], wins}],
    extra: (b: BuildingTools, F: FR) => {
      // the dark plinth to 0.9 m, 9 cm proud (clear of the z-fight range), broken at the doors
      let p0 = 0;
      for (const {s, wide} of [...bs, {s: e.len + 1, wide: false}]) if (!wide || atSeam.has(s)) { const p1 = Math.min(e.len, s - (wide ? 1.3 : 0.95)); if (p1 - p0 > 0.2) longBand(b, F, p0, p1, 0.2, PLINTH_TOP, 0.09, PLINTH); p0 = s + (wide ? 1.3 : 0.95); }
      for (const {s, wide} of bs) {
        if (wide && wins.some(w => w.y === F1 && Math.abs(w.s - s) < ww / 2)) slab(b, F.f, s, F1[0] - 0.18, ww + 0.3, 0.12, 0.32, WHITE);         // the white flower shelf
        if (!wide || atSeam.has(s)) slab(b, F.f, s, 0, wide ? 2.5 : 2.1, DOORS[0], 0.55, PLINTH);                         // the brick stoop
        // the brick header course over each first- and second-floor window
        ledgeStrip(b, F.f, s, F1[1] + 0.02, (wide ? ww : 1.05) + 0.16, 0.12, 0.05, BRICK);
        ledgeStrip(b, F.f, s, F2[1] + 0.02, (wide ? w2 : 1.15) + 0.16, 0.12, 0.05, BRICK);
      }
      // the hoist beam over the middle bay, between the first and second floor, under its grey hood
      if (bs.length >= 3) slab(b, F.f, bs[(bs.length - 1) / 2].s, 7.05, 0.14, 0.16, 0.65, ZINC);
      // the deep white eaves soffit along the wall top (the grey gutter is left to its colour on the eave: a separate band z-fought the next run)
      band(b, F, 0, F.len, top - 0.3, top - 0.01, 0.75, WHITE);   // open at the back: a closed back z-fights the wall
    },
  };
}

/** The back-garden walls (no photograph reaches them): brick over the plinth, one plain window per 4 m and storey. */
const garden = (yt: number): Zone => ({
  bands: [[PLINTH_TOP, PLINTH], [99, BRICK]],
  rows: [G, F1, F2].filter(y => y[1] < yt - 0.2).map(y => ({y, pitch: 4.0, w: 1.4, o: {depth: 0.12, frame: FRAME, edge: 0.05}})),
});

/** The eaves height of a front: the lowest top among the shell walls standing on its line (the soffit runs level). */
export function eaves(src: Shell, e: {a: P2; n: P2; len: number}): number {
  const t: P2 = [e.n[1], -e.n[0]];
  const tops = src.surfaces.filter(s => s.type === 'WallSurface').map(s => s.rings[0]).filter(r => {
    const cx = r.reduce((a, p) => a + p[0], 0) / r.length, cz = r.reduce((a, p) => a + p[2], 0) / r.length;
    const d = (cx - e.a[0]) * e.n[0] + (cz - e.a[1]) * e.n[1], s = (cx - e.a[0]) * t[0] + (cz - e.a[1]) * t[1];
    return Math.abs(d) < 0.8 && s > 0 && s < e.len && Math.min(...r.map(p => p[1])) < 1;
  }).map(r => Math.max(...r.map(p => p[1])));
  return tops.length ? Math.min(...tops) : 9.25;
}

/** Squat brick chimneys on the ridge: two per pand, at a quarter and three quarters of its ridge line. */
function chimneys(b: BuildingTools, src: Shell) {
  src.nativeRings.forEach((_, k) => {
    const pts = src.surfaces.filter((s, i) => src.surfacePand[i] === k && s.type === 'RoofSurface').flatMap(s => s.rings[0]);
    if (!pts.length) return;
    const top = Math.max(...pts.map(p => p[1])), ridge = pts.filter(p => p[1] > top - 0.15);
    let best = [ridge[0], ridge[0]], bl = 0;
    for (const p of ridge) for (const q of ridge) { const l = Math.hypot(p[0] - q[0], p[2] - q[2]); if (l > bl) { bl = l; best = [p, q]; } }
    if (bl < 2) return;
    const ang = Math.atan2(-(best[1][2] - best[0][2]), best[1][0] - best[0][0]);
    for (const f of [0.25, 0.75]) {
      const x = best[0][0] + (best[1][0] - best[0][0]) * f, z = best[0][2] + (best[1][2] - best[0][2]) * f;
      b.box(x, top - 1.6, z, 1.5, 2.5, 0.7, BRICK, ang);
      b.box(x, top + 0.9, z, 1.7, 0.12, 0.9, WHITE, ang);
    }
  });
}

function buildHarmoniehof(b: BuildingTools, raw: Shell, tag: string) {
  const src = healShell(raw);
  const runs = outerRuns(src), fronts = runs.map((e, i) => front(`${tag}${i + 1}`, e, eaves(src, e), isBayFacet(runs, i)));
  buildHandBlock(b, {
    src, fronts, wall: BRICK, roof: TILE, ledge: BRICK, setbackAbove: 9.0, setbackColour: BRICK,
    gridDefaults: {depth: 0.12, edge: 0.05, frame: FRAME},
    zoned: w => (w.yt - w.yb > 2.5 && w.len > 2.0 && w.yt >= 8.8 ? garden(w.yt) : null),
    plain: w => w.yt < 8.8 || w.len < 2.0,
  });
  chimneys(b, src);
}

export const buildHarmoniehofNoord = (_w: number, _d: number, b: BuildingTools) => buildHarmoniehof(b, noordSource as unknown as Shell, 'n');
export const buildHarmoniehofZuid = (_w: number, _d: number, b: BuildingTools) => buildHarmoniehof(b, zuidSource as unknown as Shell, 'z');
