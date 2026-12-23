import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {ledgeStrip, put, slab, type Frame} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, type Front, type P2, type WallGeom, type Win, type Zone} from './hand-block-kit';
import {toRing} from './multi-pand-shell-prepare';
import type {Surface} from './worship-shell';
import {eaves, facetWindow, healShell, isBayFacet, outerRuns, type Run, type Shell} from './harmoniehof-builder';
import westSource from './harmoniehof-west-footprints.json';
import coenenSource from './harmoniehof-coenen-footprints.json';
import staalSource from './harmoniehof-staal-footprints.json';

/**
 * The flat-roofed blocks that close the Harmoniehof court on the west and north-west (Amsterdam-Zuid), each a merged 3DBAG
 * LoD2.2 shell of its ordekaart object's BAG panden (multi-pand-shell-prepare.ts, healed as harmoniehof-builder.ts heals the
 * north and south blocks):
 *  - harmoniehof-west (ordekaart 10108, rijksmonument 527817; J.C. van Epen with M.J.E. Lippits, 1922-23; 20 panden): five
 *    storeys in brown brick under a flat roof, the top one an attic of small square windows paired with six-sided windows;
 *    wide four-light windows on a 4 m pitch; paired black doors under tall slender stair lights with pointed ends; hoist
 *    beams under the slightly projecting roof edge; a low dark plinth (register 527817, verbatim in hw0-brief.md).
 *  - harmoniehof-coenen (ordekaart 10109, rijksmonument 527816; B. van den Nieuwen Amstel jr., 1925-26; 9 panden): the "red
 *    block", four storeys of orange-red brick; wide four-light windows on a 4.25 m pitch, dark-framed basement windows; the
 *    dark-brick canted stair towers with stacked oriels and a glazed lantern above the roof over the entrances.
 *  - harmoniehof-staal (ordekaart 10121, rijksmonument 505677; J.F. Staal jr., 1922-24; 15 panden): four storeys in light
 *    brown brick over a dark ground storey (register: "beganegronds donker gekleurd; de verdiepingen lichtbruin"), a modular
 *    grid of small two-light windows on a 1.6 m pitch, round stair towers corbelled out over the entrances on the Joh. M.
 *    Coenenstraat and rising above the roof, the block stair lights (cementijzer and wired glass) on the court side.
 * Heights are read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0, 50 px/m) as fractions of the eaves, so they
 * follow each pand's 3DBAG wall top: hw2 w01-326 (recording_2025-09-29_08-09-56_00252), hw0 (recording_2025-07-30_09-27-21_00029),
 * hc0 w01-56 (recording_2025-07-30_09-09-11_00341), hc1 w01-234 (_00313), hs0 w01-326 (recording_2025-09-29_08-09-56_00175),
 * hs2 w01-326, hs1 w01-146 (recording_2025-07-30_09-09-11_00326).
 * Not modelled: the rounded and chamfered corners beyond what the 3DBAG outline has, Coenen's second brick colour on the
 * set-back parts, Staal's concave wall round the stair lights and its "rolled-up" dark corner, ivy, downpipes.
 */
export type Row = [number, number];
export type Tower = {pand: number; bearing: number; frac: number; kind: 'poly' | 'round' | 'box'; len?: number;
  /** the tower's foot in plan (native x, z), in place of `frac` along the pand's wall */ at?: P2};
export type Style = {
  tag: string; brick: Col; plinth: Col; frame: Col; groundFrame: Col; trim: Col; roof: Col;
  /** column pitch, window width and lights of the storey windows; ground-row width */ pitch: number; winW: number; cols: number; groundW: number;
  /** storey rows as fractions of the eaves height, the ground row first */ rows: Row[];
  /** the attic row of small windows (fraction), every other one six-sided */ attic?: Row;
  /** a door bay (paired doors and a stair light above) every `doorEvery`-th column, counted from 1 */ doorEvery?: number;
  /** dark brick to this height (m) over the whole ground storey; absent: a 0.6 m plinth only */ groundBand?: number;
  /** the proud plinth band's height (m), capped under the run's ground-window sills; absent: 0.6 m, 8 cm proud */ plinthBand?: number;
  /** the facets of the canted bays (isBayFacet) carry one window a storey, on the storey rows: `true` in place of whatever the
   * style lays there, absent only on a facet the style leaves blank, `false` never */
  bayFacets?: boolean;
  towers: Tower[];
  /** 3DBAG wall pieces left without openings (end points in plan). Staal: one top light that pierces a lower roof, and a 3.1 m
   * piece standing 20 cm proud of its row whose single window column splits its brick into two 1.07 m strips (more than the
   * openings gate's 0.6 m split gap apart): the gate hosts the windows on the row plane behind, where they read as outside.
   * The two plain 7 m pieces held here before host their windows since the fronts dropped the kit coping and the 3.3 m band. */ holdOn?: [P2, P2][];
  /** the small grid windows: no transom bar or tiled sill drawn (Staal's 1.6 m grid, for the triangle budget) */ lean?: boolean;
  /** a column whose window would straddle a 3DBAG wall seam slides up to this far (m) along the run to clear it, keeping a 0.3 m
   * pier to its neighbours, instead of being dropped (Staal's dense grid lost a third of its columns to seams); absent: dropped */
  nudge?: number;
  /** windows also on run pieces under 0.6 of the eaves (a lower wing in the run's plane): the rows that fit under their top;
   * absent: such pieces stay blank */
  lowPieces?: boolean;
  /** storey windows: reveal depth and frame width (absent: 16 cm and 8 cm) */ winDepth?: number; winEdge?: number;
  /** a stone canopy over the tower doors (Staal: the white luifel at the head of the ground storey): width, height of its top */
  canopy?: [number, number];
  /** On a run carrying a canted or round tower: the window columns stand symmetric about the tower, the first `first` m from its
   * axis, then every `pitch` m, `w` wide with `cols` lights (Coenen hc0: three three-light windows a storey either side). Absent:
   * the run's own centred grid with the columns near the tower dropped. */
  towerGrid?: {pitch: number; w: number; first: number; cols: number};
  /** shortest run (a facet of a curved front) that takes one window, of its length less 0.6 m (absent: 1.9 m) */
  facetMin?: number;
  /** how far (m) a shell wall may stand proud of its run before it counts as something in front of the run's windows (default
   * 0.03); Dunnebier's Geuzenhof: 3DBAG's straight fronts stand 4-7 cm off the BAG outline across a 23 m run. */
  frontClear?: number;
  /** the ground windows on their own pitch along the run, clear of the doors and towers, `w` wide with frames in `frame` and a
   * transom (Coenen hc0: a row of tall dark sashes); absent: one ground window under each storey column */
  groundGrid?: {pitch: number; w: number; frame: Col};
  /** the tower door's width and how far it may slide onto a 3DBAG wall piece, in a stone surround (jambs and lintel, 0.25 m,
   * 0.1 m proud; Coenen hc0: the white stone doorway with a dark door); its foot at 0.2 m, clear of the 0.1 m plinth band (a
   * door from 0.1 m crosses the band edge and the openings kit drops it); absent: the 1.5 m paired door, unmoved, no surround */
  towerDoor?: {w: number; nudge: number; back?: Col};
  /** the canted tower's brick (absent: greyBrick) */
  towerBrick?: Col;
  /** the storey windows' transom (fraction of the window height) and mullion width (absent: 0.72 and 7 cm; West hw2: the
   * white casements' top lights are shallower and their bars broader) */
  transom?: number; mullion?: number;
  /** how far a door bay may slide along the run so its 1.5 m paired doors clear a 3DBAG wall seam; set, the doors stand from
   * 0.2 m (clear of the 0.1 m plinth band, which the openings kit needs 5 cm under an opening) in a 12 cm white frame. Absent:
   * unmoved doors from 0.1 m, which the kit drops (West hw2 w01-326 had no doors; Staal's tower doors are still missing) */
  doorNudge?: number;
  /**
   * Lane blocks-epen-diamant-20261206 (Van Epen's Diamantbuurt blocks; every field absent: the Harmoniehof drawing, unchanged).
   * absRows: storey rows in metres instead of fractions of the eaves: the ground row, then `first` repeated every `pitch` m while
   * its head stays `clear` m under the run's eaves (a four- and a five-storey run of one block take their own row counts).
   */
  absRows?: {ground: Row; first: Row; pitch: number; clear: number};
  /** the openings of a door column's stair bay above the door, in place of the slender stair light (and its pointed ends and
   * hoist beam): Van Epen's twin stair lights or stacked hexagon landing lights */
  stairBay?: (c: number, top: number, rows: Row[]) => Win[];
  /** the entrance door: width, glazing columns, door colour, sill and head (absent: 1.5 m, 2, 'dark', 0.1-2.3 m) */
  door?: {w: number; cols: number; back: Col; y?: Row};
  /** extra parts drawn on each front after the kit's (porches, crowns, hoist beams, hexagon surrounds), on the front's frame */
  /** outlines of the other parts of a complex split into several models: walls on them are drawn plain (no front) */
  seam?: number[][][];
  /** an opening may straddle the seam between two wall pieces of its run (3DBAG cuts these fronts into 1.5-5 m pieces; the
   * kit cuts the opening on each piece, the seam reads as a mullion) as long as pieces tall enough cover its whole width;
   * `false`: an opening stands on one piece, 0.12 m clear of its ends, and a window that meets a seam is dropped. On by default since
   * 2026-12-22: the dropped columns left some 300 blank strips on these blocks where the street photos show windows */
  straddle?: boolean;
  /** window and door columns of a run from its pand seams (`seams`: where the BAG outlines of the panden meet along the run,
   * interior only, metres from its start; `i` the run's index), in place of the centred `pitch` grid with a door every
   * `doorEvery`-th column; null: the grid */
  /** a second design on some fronts (by the run's facing and length): fields that replace the style's on that run; null: the
   * style as it is */
  variant?: (e: Run) => Partial<Style> | null;
  /** roof colour per 3DBAG roof surface (absent: `roof` on every roof) */
  roofFor?: (s: Surface) => Col;
  /** colour of a 3DBAG wall left in the shell (hand-block-kit shellWallFor); absent: as before */
  shellWallFor?: (s: Surface) => Col | undefined;
  layout?: (e: Run, seams: number[], i: number) => {cols: number[]; doors: number[]} | null;
  /** Lane blocks-epen-bertelman-20261207: the court test for the walls (outerRuns' isCourt). A part of a ring block split per
   * front has no court of its own; with the whole complex's rings its court side reads as court, not as a street front. Absent:
   * the part's own rings (enclosed), unchanged. */
  isCourt?: (x: number, z: number) => boolean;
  decor?: (b: BuildingTools, F: FR, at: {len: number; top: number; rows: Row[]; doors: number[]; cols: number[]; kept: Set<number>}) => void;
  /** Lane blocks-epen-bertelman2-20261207: a shell wall whose centre (plan x, z) passes is drawn plain, no court windows (Van Epen's
   * 1921 Bernard Kochstraat corner: a lower roof piece leans on a court wall and its top window pierced it). Absent: unchanged. */
  plainAt?: (x: number, z: number) => boolean;
  /** Same lane: the storey windows' sill colour when not `lean` (absent: 'slate'), and the court walls' window row (pitch, width
   * and opening options per storey row; absent: 1.4 m lights every 3.6 m with a thin frame). Van Epen's 1926 block: cream
   * casements with a transom and a dark brick sill on both sides of the block. */
  sill?: Col;
  /** the brick step's width under each door (absent: 2.0 m; the 1926 block's paired single doors stand 1.2 m apart) */
  stepW?: number;
  gardenRow?: {pitch: number; w: number; o: (y: Row) => Partial<OpenOpts>};
  /** Lane blocks-epen-lippits-hart-20261207: per window column of a run (not a door column), its storey window's width and
   * lights, the ground window's width, and extra openings over it (Van Epen's Roelof Hartstraat: a three-light window, a coupled
   * pair of two-light windows and a three-light window per bay; the attic's small windows). Absent or undefined: the style's. */
  column?: (c: number, e: Run, top: number) => {w?: number; cols?: number; gw?: number; extra?: Win[]; upper?: boolean} | undefined;
  /** Same lane: a door column's own door (width, lights, colour, sill and head), in place of `door` (the Roelof Hartstraat's red
   * house doors, the gate under its arch, the single doors under the outside stairs). Absent or undefined: `door`. */
  doorAt?: (d: number, e: Run) => {w: number; cols: number; back: Col; y: Row} | undefined;
  /** Same lane: the coping's top over the run's eaves (absent: 0.02 m). At 2 cm it lay in the plane of a 3DBAG roof piece 2 cm over
   * the run's median top (epen-roelof-hartstraat, coplanar overlap). */
  copingTop?: number;
  /** Lane blocks-peters-amstelveenseweg-20261207: openings of a run laid out explicitly from a rectified crop (heights in metres),
   * added to the column grid's and filtered by the same fits (L. Peters' Stadionbuurt fronts: storey windows that follow no one
   * pitch, the glazed band, the attic's small squares). Absent: none. */
  runWins?: (e: Run, top: number) => Win[];
  /** Same lane: the run's colour bands (y tops, bottom up) in place of the plinth and brick (the cream glazed band's piers, a
   * dark shop storey). Absent or undefined: as before. */
  bandsFor?: (e: Run, top: number) => [number, Col][] | undefined;
  /** Same lane: openings on a shell wall that no run owns (a set-back attic storey over a terrace): its zone, the wall then not
   * drawn plain. Absent or null: as before. */
  riserZone?: (w: WallGeom) => Zone | null;
  /** Same lane: walls whose foot stands over this height (m) belong to no run's front (hand-block-kit setbackAbove), so a set-back
   * attic within 1.2 m of the front plane takes `riserZone` instead of the run's openings. Absent: 99, as before. */
  setbackAbove?: number;
};

/**
 * Columns slid clear of the wall seams, left to right: each centre in `cols` moves by the smallest step of 0.05 m up to `max` at
 * which its `w`-wide window fits (`fit`) and keeps `pier` of brick to the previous kept column, so a slide can push the next
 * column on (a seam a third of a bay off a column moves two columns, not one). A column that cannot is returned unmoved and
 * does not constrain the next one (the caller drops it).
 */
export function nudgeColumns(cols: number[], w: number, max: number, fit: (s: number) => boolean, pier = 0.25): number[] {
  const out: number[] = [];
  let prev = -Infinity;
  for (const c of cols) {
    let hit: number | undefined;
    for (let step = 0; step * 0.05 <= max + 1e-9 && hit === undefined; step++) {
      hit = (step ? [c - step * 0.05, c + step * 0.05] : [c]).find(s => fit(s) && s - prev >= w + pier - 1e-9);
    }
    out.push(hit ?? c);
    if (hit !== undefined) prev = hit;
  }
  return out;
}

/** Storey rows in metres (Style.absRows): the ground row, then `first` every `pitch` m while its head is `clear` m under `top`. */
export function absRows(r: {ground: Row; first: Row; pitch: number; clear: number}, top: number): Row[] {
  const out: Row[] = [r.ground];
  for (let k = 0; r.first[1] + k * r.pitch <= top - r.clear + 1e-9 && k < 12; k++) out.push([r.first[0] + k * r.pitch, r.first[1] + k * r.pitch]);
  return out;
}

const WIN = (o: Partial<OpenOpts>): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.07, ...o});

/**
 * A point `frac` along the longest wall of pand `k` whose outward bearing is within 12 deg of `bearing`, from the viewer's left.
 * Consecutive ring edges in one line (0.3 m, over steps under 0.4 m) count as one wall; with `len` (the brief's wall length) the
 * single edge or chain closest to it is taken instead of the longest.
 */
export function towerPoint(rings: number[][][], k: number, bearing: number, frac: number, len?: number): {p: P2; n: P2} | null {
  const ring = rings[k];
  let area = 0;
  for (let i = 0; i < ring.length; i++) { const a = ring[i], c = ring[(i + 1) % ring.length]; area += a[0] * c[1] - c[0] * a[1]; }
  const outward = (a: number[], c: number[]): P2 => { const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz) || 1; return area > 0 ? [dz / L, -dx / L] : [-dz / L, dx / L]; };
  const bearingOf = (n: P2) => (Math.atan2(n[0], -n[1]) * 180 / Math.PI + 360) % 360;
  const near = (n: P2, b: number, tol: number) => Math.abs(((bearingOf(n) - b + 540) % 360) - 180) <= tol;
  let best: {p: P2; n: P2; len: number} | null = null;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length];
    if (Math.hypot(c[0] - a[0], c[1] - a[1]) < 0.5) continue;
    const n = outward(a, c);
    if (!near(n, bearing, 12)) continue;
    // grow the wall forward over short steps and collinear edges
    let j = i + 1, end = c;
    for (let g = 0; g < ring.length; g++) {
      const p = ring[j % ring.length], q = ring[(j + 1) % ring.length], off = Math.abs((q[0] - a[0]) * n[0] + (q[1] - a[1]) * n[1]);
      if (off > 0.3 && !(Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.4)) break;
      if (off > 0.3) { j++; continue; }
      end = q; j++;
    }
    for (const e of [c, end]) {
      const L = Math.hypot(e[0] - a[0], e[1] - a[1]), score = len ? -Math.abs(L - len) : L;
      if (best && best.len >= score) continue;
      const t: P2 = [-n[1], n[0]], left = (a[0] - e[0]) * t[0] + (a[1] - e[1]) * t[1] > 0 ? a : e, right = left === a ? e : a;
      best = {p: [left[0] + (right[0] - left[0]) * frac, left[1] + (right[1] - left[1]) * frac], n, len: score};
    }
  }
  return best && {p: best.p, n: best.n};
}

/** A run's eaves: the length-weighted median of its wall pieces' tops (a flat-roofed front stands at one height; the lowest
 * top, as on the hipped north and south blocks, picks a porch or a stepped corner piece). */
export function runTop(e: Run): number | null {
  const ps = (e.pieces ?? []).map(([p, q, h]) => ({h, l: Math.hypot(q[0] - p[0], q[1] - p[1])})).sort((x, y) => x.h - y.h);
  const L = ps.reduce((a, v) => a + v.l, 0);
  let acc = 0;
  for (const v of ps) { acc += v.l; if (acc >= L / 2) return v.h; }
  return null;
}

/** The tower's run: the outer run nearest its point (within 0.6 m of the plane, up to 1.5 m past an end; the longest on a tie). */
function runOf(runs: Run[], t: {p: P2; n: P2}): {i: number; s: number} | null {
  let best: {i: number; s: number; d: number; len: number} | null = null;
  runs.forEach((e, i) => {
    if (t.n[0] * e.n[0] + t.n[1] * e.n[1] < 0.97) return;
    const u: P2 = [(e.b[0] - e.a[0]) / e.len, (e.b[1] - e.a[1]) / e.len];
    const s = (t.p[0] - e.a[0]) * u[0] + (t.p[1] - e.a[1]) * u[1], d = Math.abs((t.p[0] - e.a[0]) * e.n[0] + (t.p[1] - e.a[1]) * e.n[1]);
    if (d > 0.6 || s < -1.5 || s > e.len + 1.5 || e.len < 3) return;
    if (!best || e.len > best.len) best = {i, s: Math.max(0.8, Math.min(e.len - 0.8, s)), d, len: e.len};
  });
  return best && {i: (best as {i: number}).i, s: (best as {s: number}).s};
}

/** Column centres of a run: as many `pitch` bays as fit with 0.3 m of brick at the ends, centred. */
export function columns(len: number, pitch: number, w: number, facetMin = 1.9): number[] {
  if (len < w + 0.6) return len >= facetMin ? [len / 2] : [];   // a facet of a curved front: one narrower window (front() narrows it)
  const n = Math.max(1, Math.floor((len - 0.6 - w) / pitch) + 1), s0 = (len - (n - 1) * pitch) / 2;
  return Array.from({length: n}, (_, k) => s0 + k * pitch);
}

/** A ring of `sides` sides (outer radius r, band width wb) in a face's plane: the white six-sided window surround. */
function polyRing(sides: number, r: number, wb: number, depth: number): T.BufferGeometry {
  const pt = (rr: number, k: number) => new T.Vector2(rr * Math.sin(k * 2 * Math.PI / sides), rr * Math.cos(k * 2 * Math.PI / sides));
  const outer = new T.Shape(Array.from({length: sides}, (_, k) => pt(r, k)));
  outer.holes.push(new T.Path(Array.from({length: sides}, (_, k) => pt(r - wb, sides - k))));
  return new T.ExtrudeGeometry(outer, {depth, bevelEnabled: false});
}

/** A tower's top: `want`, or 0.4 m over a 3DBAG roof behind it that stands within 0.4 m of it (a tower top 3 cm under the roof of a
 * taller pand part z-fights it). */
export function towerTop(want: number, roof: number): number {
  return Math.abs(roof - want) < 0.4 ? roof + 0.4 : want;
}

/** Highest 3DBAG roof over plan point (x, z): the roof surfaces whose plan outline holds it, at their plane's height there. */
export function roofAt(src: Shell, x: number, z: number): number {
  let best = -Infinity;
  for (const sf of src.surfaces) {
    if (sf.type !== 'RoofSurface') continue;
    const r = sf.rings[0];
    let inside = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      if ((r[i][2] > z) !== (r[j][2] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][2]) / (r[j][2] - r[i][2]) + r[i][0]) inside = !inside;
    }
    if (!inside) continue;
    // the plane through the ring (Newell normal), evaluated at (x, z)
    let nx = 0, ny = 0, nz = 0, cx = 0, cy = 0, cz = 0;
    for (let i = 0; i < r.length; i++) {
      const a = r[i], c = r[(i + 1) % r.length];
      nx += (a[1] - c[1]) * (a[2] + c[2]); ny += (a[2] - c[2]) * (a[0] + c[0]); nz += (a[0] - c[0]) * (a[1] + c[1]);
      cx += a[0] / r.length; cy += a[1] / r.length; cz += a[2] / r.length;
    }
    if (Math.abs(ny) < 1e-9) continue;
    best = Math.max(best, cy - (nx * (x - cx) + nz * (z - cz)) / ny);
  }
  return best;
}

/** Column centres symmetric about the towers at `axes` on a run of length `len`: `first` m from each axis, then every `pitch` m,
 * kept where a `w`-wide window stands 0.3 m inside the run and `first - w / 2` clear of every axis (towerGrid). */
export function towerColumns(len: number, axes: number[], g: {pitch: number; w: number; first: number}): number[] {
  const out: number[] = [];
  for (const t of axes) for (const sg of [-1, 1]) for (let s = t + sg * g.first; s - g.w / 2 >= 0.3 && s + g.w / 2 <= len - 0.3; s += sg * g.pitch) {
    if (axes.some(a => Math.abs(s - a) < g.first - 1e-6) || out.some(o => Math.abs(o - s) < g.w + 0.3)) break;
    out.push(s);
  }
  return out.sort((x, y) => x - y);
}

/** The canted stair tower (Coenen): a half-hexagon prism of dark brick, oriel lights per storey, a glazed lantern above the roof. */
function polyTower(b: BuildingTools, F: Frame, s: number, top: number, y0: number, st: Style, rows: Row[], roof = -Infinity) {
  const W = 1.8, D = 0.85, h = towerTop(top + 2.6, roof) - y0, sh = (pts: [number, number][]) => new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z)));
  const prism = (pts: [number, number][], hh: number) => new T.ExtrudeGeometry(sh(pts), {depth: hh, bevelEnabled: false}).rotateX(-Math.PI / 2);
  // the front face has a groove the lights stand in, set back 0.16 m from the brick that fills it between them
  const G = 0.62, R = 0.16, B = 0.7, brick = st.towerBrick ?? 'greyBrick';
  put(b, F, prism([[-W / 2 - D, 0], [-W / 2, D], [-G, D], [-G, D - B], [G, D - B], [G, D], [W / 2, D], [W / 2 + D, 0], [W / 2 + D, -0.25], [-W / 2 - D, -0.25]], h), s, y0, 0, brick);
  const lights = [...rows.slice(1).map(([a, c]): Row => [a * top, c * top]), [top + 0.9, top + 2.2] as Row];
  let from = y0;
  for (const [f0, f1] of [...lights, [y0 + h, y0 + h] as Row]) { if (f0 - from > 0.02) slab(b, F, s, from, 2 * G, f0 - from, B, brick, D - B); from = f1; }
  slab(b, F, s, y0 - 0.22, W + 2 * D + 0.2, 0.22, D + 0.12, 'stone');                    // the white soffit the tower stands on
  slab(b, F, s, y0 + h, W + 2 * D + 0.1, 0.14, D + 0.06, 'slate');                        // its coping
  // oriel lights on the front face, one per storey, and the lantern band under the coping, set back in the groove
  for (const [f0, f1] of lights) {
    slab(b, F, s, f0, 2 * G, f1 - f0, B - R + 0.03, 'glass', D - B);
    for (const y of [f0, f1 - 0.08]) ledgeStrip(b, F, s, y, 2 * G, 0.08, 0.09, st.frame, D - R);
    for (const x of [0.04 - G, G - 0.04]) ledgeStrip(b, F, s + x, f0 + 0.08, 0.08, f1 - f0 - 0.16, 0.09, st.frame, D - R);
    ledgeStrip(b, F, s, f0 + 0.08, 0.06, f1 - f0 - 0.16, 0.08, st.frame, D - R);
    ledgeStrip(b, F, s, f0 + (f1 - f0) * 0.72, 2 * G - 0.16, 0.06, 0.07, st.frame, D - R);
  }
}

/** Staal's round stair tower: corbelled out over the entrance from the first floor and rising above the roof, a slit of glass. */
function roundTower(b: BuildingTools, F: Frame, s: number, top: number, y0: number, st: Style, roof = -Infinity) {
  const r = 1.35, z = 0.25, h = towerTop(top + 2.9, roof) - y0;
  put(b, F, new T.CylinderGeometry(r, r, h, 20, 1, false).translate(0, h / 2, z), s, y0, 0, st.brick);
  put(b, F, new T.CylinderGeometry(r + 0.12, r + 0.12, 0.2, 20).translate(0, -0.1, z), s, y0, 0, 'stone');   // the white base ring
  put(b, F, new T.CylinderGeometry(r + 0.04, r + 0.04, 0.12, 20).translate(0, h + 0.06, z), s, y0, 0, 'slate');
  // the tall slit of glass on the tower's right flank, 5 cm proud of the curve
  const a = Math.PI * 0.32, gx = Math.sin(a) * (r + 0.02), gz = z + Math.cos(a) * (r + 0.02);
  put(b, F, new T.BoxGeometry(0.28, h - 1.6, 0.06).rotateY(a).translate(gx, (h - 1.6) / 2 + 0.9, gz), s, y0, 0, 'glass');
}

/** Staal's block stair light: a cementijzer box of small wired panes standing out of the wall over the entrance. */
function stairBox(b: BuildingTools, F: Frame, s: number, top: number, y0: number, st: Style) {
  const w = 1.3, d = 0.45, h = 0.9 * top - y0;
  slab(b, F, s, y0, w, h, d, 'glass');
  slab(b, F, s, y0 - 0.15, w + 0.2, 0.15, d + 0.1, st.trim);
  slab(b, F, s, y0 + h, w + 0.2, 0.15, d + 0.1, st.trim);
  for (let k = 1; k < 3; k++) ledgeStrip(b, F, s - w / 2 + k * w / 3, y0, 0.06, h, 0.03, st.trim, d);
  for (let k = 1; k * 0.55 < h; k++) ledgeStrip(b, F, s, y0 + k * 0.55, w, 0.05, 0.03, st.trim, d);
}

/** Interior pand seams along run `e`: the ends of each pand outline's stretch on the run line (within 0.6 m), metres from its start. */
export function runSeams(rings: number[][][], e: Run): number[] {
  const u: P2 = [(e.b[0] - e.a[0]) / e.len, (e.b[1] - e.a[1]) / e.len], out: number[] = [];
  for (const r of rings) {
    const on = r.filter(p => Math.abs((p[0] - e.a[0]) * e.n[0] + (p[1] - e.a[1]) * e.n[1]) < 0.6).map(p => (p[0] - e.a[0]) * u[0] + (p[1] - e.a[1]) * u[1]).filter(v => v > -0.5 && v < e.len + 0.5);
    if (on.length >= 2) for (const v of [Math.min(...on), Math.max(...on)]) if (v > 1 && v < e.len - 1 && !out.some(o => Math.abs(o - v) < 0.5)) out.push(v);
  }
  return out.sort((x, y) => x - y);
}

function front(st: Style, i: number, e: Run, top: number, towers: {s: number; kind: Tower['kind']}[], blocked: (w: Win) => boolean, seams: number[] = [], bayFacet = false): Front {
  const wins: Win[] = [], rows = st.absRows ? absRows(st.absRows, top) : st.rows.map(([a, c]): Row => [a * top, c * top]);
  const tg = st.towerGrid && towers.some(t => t.kind !== 'box') ? st.towerGrid : undefined;
  const runW = tg ? tg.w : st.winW;
  const facet = e.len < runW + 0.6, winW = facet ? Math.min(runW, e.len - 0.6) : runW, groundW = Math.min(st.groundW, winW);
  // an opening stands on one 3DBAG wall piece 0.12 m clear of its ends, as on the north and south blocks
  const u: P2 = [(e.b[0] - e.a[0]) / e.len, (e.b[1] - e.a[1]) / e.len];
  const spans = (e.pieces ?? []).filter(pc => st.lowPieces || pc[2] >= 0.6 * top).map(([p, q, h]) => [...[p, q].map(v => (v[0] - e.a[0]) * u[0] + (v[1] - e.a[1]) * u[1]).sort((x, y) => x - y), h]);
  const fits = (w: Win) => st.straddle !== false ? covered(spans, w.s - w.w / 2, w.s + w.w / 2, w.y[1] + 0.25) : spans.some(([p, q, h]) => w.s - w.w / 2 >= p + 0.12 && w.s + w.w / 2 <= q - 0.12 && w.y[1] <= h - 0.25);
  const lay = st.layout?.(e, seams, i) ?? null;
  const grid = lay ? lay.cols : tg ? towerColumns(e.len, towers.filter(t => t.kind !== 'box').map(t => t.s), tg) : columns(e.len, st.pitch, st.winW, st.facetMin), placedCols = st.nudge ? nudgeColumns(grid, st.winW, st.nudge, s => fits({s, w: st.winW, y: rows[rows.length - 1]})) : grid;
  const cols = placedCols.filter(c => (tg || towers.every(t => Math.abs(c - t.s) > (t.kind === 'round' ? 1.9 : t.kind === 'poly' ? 2.2 : 1.3) + st.winW / 2)) && !blocked({s: c, w: st.winW, y: [-1, -1]}));
  const doors: number[] = [], roundDoors: number[] = [];
  cols.forEach((c, k) => {
    const door = lay ? lay.doors.includes(c) : !!st.doorEvery && cols.length >= st.doorEvery && k % st.doorEvery === st.doorEvery - 1;
    if (door) {
      // the door bay slides (stair light with it) until its paired doors stand on one wall piece (doorNudge)
      const cd = st.doorNudge ? nudgeColumns([c], 1.5, st.doorNudge, x => fits({s: x, w: 1.5, y: [0.2, 2.3]}), 0)[0] : c;
      doors.push(cd);
      if (st.stairBay) wins.push(...st.stairBay(cd, top, rows));
      else wins.push({s: cd, w: 0.6, y: [0.25 * top, 0.8 * top], o: WIN({frame: st.frame, rows: 8, depth: 0.14})});     // the stair light
      return;
    }
    const cw = st.column?.(c, e, top);
    if (!st.groundGrid) wins.push({s: c, w: cw?.gw ?? groundW, y: rows[0], o: WIN({frame: st.groundFrame, ...(st.winDepth ? {depth: st.winDepth} : {}), ...(st.winEdge ? {edge: st.winEdge} : {}), cols: Math.max(1, (cw?.cols ?? st.cols) - 1)})});
    if (cw?.upper !== false) for (const y of rows.slice(1)) wins.push({s: c, w: cw?.w ?? winW, y, o: WIN({frame: st.frame, ...(st.winDepth ? {depth: st.winDepth} : {}), ...(st.winEdge ? {edge: st.winEdge} : {}), cols: cw?.cols ?? (facet ? Math.max(1, (tg?.cols ?? st.cols) - 2) : (tg?.cols ?? st.cols)), ...(st.mullion ? {bar: st.mullion} : {}), ...(st.lean ? {} : {bars: [(st.transom ?? 0.72) * (y[1] - y[0])], sill: (st.sill ?? 'slate') as Col})})});
    if (cw?.extra) wins.push(...cw.extra);
    if (st.attic) wins.push({s: c + (k % 2 ? 0.45 : -0.45), w: 0.45, y: [st.attic[0] * top, st.attic[1] * top], o: WIN({frame: st.frame, depth: 0.16})});
  });
  for (const t of towers) {
    if (t.kind === 'box') continue;
    // the door under a tower at a run's end slides inward (up to 1 m) onto the wall piece (Staal hs0: the tower stands on the step)
    const dw = st.towerDoor?.w ?? 1.5, door = (w: number) => ({s: w, w: dw, y: [st.towerDoor ? 0.2 : 0.1, 2.3] as Row});
    const at = st.towerDoor ? nudgeColumns([t.s], dw, st.towerDoor.nudge, x => fits(door(x)), 0)[0] : st.nudge ? nudgeColumns([t.s], 1.5, 1.0, x => fits(door(x)), 0)[0] : t.s;
    doors.push(at);
    roundDoors.push(...(t.kind === 'round' ? [at] : []));
  }
  const dw = st.door?.w ?? 1.5;
  const towerDoors = new Set(doors.slice(doors.length - towers.filter(t => t.kind !== 'box').length));
  for (const d of doors) wins.push(st.towerDoor && towerDoors.has(d) ? {s: d, w: st.towerDoor.w, y: [0.2, 2.3], o: {depth: 0.25, frame: 'stone', edge: 0.08, back: st.towerDoor.back ?? 'dark', cols: 1, bar: 0.12, bars: [1.75]}}
    : st.doorNudge !== undefined ? {s: d, w: 1.5, y: [0.2, 2.3], o: {depth: 0.25, frame: 'stone', edge: 0.12, back: 'dark', cols: 2, bar: 0.14}}
      : ((dd = st.doorAt?.(d, e)) => ({s: d, w: dd?.w ?? dw, y: dd?.y ?? st.door?.y ?? [0.1, 2.3], o: {depth: 0.25, frame: 'stone', edge: 0.1, back: dd?.back ?? st.door?.back ?? 'dark', cols: dd?.cols ?? st.door?.cols ?? 2, bar: 0.12}}))());
  // the ground row on its own pitch (groundGrid), clear of the doors and the towers
  if (st.groundGrid) {
    const gg = st.groundGrid, n = Math.floor((e.len - 0.6) / gg.pitch);
    for (let k = 0; k < n; k++) {
      const s = (e.len - n * gg.pitch) / 2 + (k + 0.5) * gg.pitch;
      if (doors.some(d => Math.abs(s - d) < 1.3 + gg.w / 2) || towers.some(t => Math.abs(s - t.s) < 1.3 + gg.w / 2)) continue;
      wins.push({s, w: gg.w, y: rows[0], o: WIN({frame: gg.frame, cols: 1, bars: [0.7 * (rows[0][1] - rows[0][0])]})});
    }
  }
  const facetWins = (): Win[] => {
    const {w, cols: lights} = facetWindow(e.len);
    return rows.map(y => ({s: e.len / 2, w, y, o: WIN({frame: st.frame, ...(st.winEdge ? {edge: st.winEdge} : {}), cols: lights})}));
  };
  if (bayFacet && st.bayFacets) wins.splice(0, wins.length, ...facetWins());
  if (st.runWins) wins.push(...st.runWins(e, top));
  for (let k = wins.length - 1; k >= 0; k--) if (!fits(wins[k]) || wins[k].y[1] > top - 0.25 || blocked(wins[k])) wins.splice(k, 1);
  if (bayFacet && !wins.length) wins.push(...facetWins().filter(w => fits(w) && w.y[1] <= top - 0.25 && !blocked(w)));
  const kept = new Set(wins.map(w => Math.round(w.s * 100)));
  return {
    tag: `${st.tag}${i + 1}`, a: e.a, b: e.b, n: e.n, ownEdge: true,
    segs: [{s: [0, e.len], bands: st.bandsFor?.(e, top) ?? (st.groundBand ? [[st.groundBand, st.plinth], [99, st.brick]] : [[0.1, st.plinth], [99, st.brick]]), wins}],
    extra: (b: BuildingTools, F: FR) => {
      if (!st.groundBand && e.len >= 5) {   // the low dark plinth, 8 cm proud, broken at the doors (not on short facets and returns)
        // ends 10 cm short of the run's ends: a band end in a neighbouring front's plane z-fights it at an inside corner
        let p0 = 0.1;
        // (Staal: to just under the ground-window sills, the dark brick of the register's ground storey)
        const ph = st.plinthBand ? Math.min(st.plinthBand, rows[0][0] - 0.05) : 0.6, pp = 0.08;
        for (const d of [...doors.filter(d => kept.has(Math.round(d * 100))).sort((x, y) => x - y), e.len + 1]) { const p1 = Math.min(e.len - 0.1, d - 0.85); if (p1 - p0 > 0.2 && ph > 0.3) longBand(b, F, p0, p1, 0.1, ph, pp, st.plinth); p0 = d + 0.85; }
      }
      for (const d of doors) if (kept.has(Math.round(d * 100))) slab(b, F.f, d, 0, st.stepW ?? 2.0, 0.1, 0.45, st.plinth);   // the brick step
      // the white stone doorway round a tower door: jambs and a lintel 0.25 m wide, 0.1 m proud
      if (st.towerDoor) for (const d of towerDoors) if (kept.has(Math.round(d * 100))) {
        const hw = st.towerDoor.w / 2;
        for (const sg of [-1, 1]) slab(b, F.f, d + sg * (hw + 0.125), 0.1, 0.25, 2.2, 0.1, 'stone');
        slab(b, F.f, d, 2.3, 2 * hw + 0.5, 0.3, 0.1, 'stone');
      }
      // the white canopy over each tower door, offset to the tower's left as in hs0 (from 0.7 of its width left of the door)
      if (st.canopy) for (const d of roundDoors) if (kept.has(Math.round(d * 100))) {
        const [cw, cy] = st.canopy, c0 = Math.max(0.2, d - 0.7 * cw), c1 = Math.min(e.len - 0.2, c0 + cw);
        slab(b, F.f, (c0 + c1) / 2, cy - 0.16, c1 - c0, 0.16, 0.32, st.trim);
      }
      // the attic's six-sided windows: a white surround round every other small window (west)
      if (st.attic) cols.forEach((c, k) => {
        const s = c + (k % 2 ? 0.45 : -0.45), y = (st.attic![0] + st.attic![1]) / 2 * top;
        if (!kept.has(Math.round(s * 100)) || k % 2) return;
        put(b, F.f, polyRing(6, 0.5, 0.11, 0.05), s, y, 0, 'stone');
      });
      // hoist beams under the roof edge over the door bays (west: 25 in all)
      if (st.doorEvery && !st.stairBay) for (const d of doors) slab(b, F.f, d, top - 0.75, 0.16, 0.18, 0.7, 'slate');
      // the stair light's pointed white ends (west)
      if (st.doorEvery && !st.stairBay) for (const d of doors) for (const y of [0.25 * top - 0.3, 0.8 * top]) if (kept.has(Math.round(d * 100))) put(b, F.f, new T.BoxGeometry(0.42, 0.42, 0.06).rotateZ(Math.PI / 4).translate(0, 0.15, 0.03), d, y, 0, 'stone');
      // the slightly projecting roof edge: a brick soldier course and the grey coping
      // closed boxes in pieces of at most 12 m (longBand): open-backed bands share their end caps and chain into one boundary loop
      if (F.len > 0.5) {
        longBand(b, F, 0.1, F.len - 0.1, top - 0.45, top - 0.2, 0.08, st.brick);
        longBand(b, F, 0.1, F.len - 0.1, top - 0.2, top + (st.copingTop ?? 0.02), 0.14, 'slate');
      }
      st.decor?.(b, F, {len: e.len, top, rows, doors, cols, kept});
    },
  };
}

/**
 * True when another shell wall stands 3 cm to 1.2 m in front of run `e` across the opening (a lower porch or shop piece the run
 * passes behind): an opening cut there would hide behind it (openings gate: poke).
 */
export function inFront(src: Shell, e: Run, w: Win, clear = 0.03): boolean {
  const u: P2 = [(e.b[0] - e.a[0]) / e.len, (e.b[1] - e.a[1]) / e.len];
  return src.surfaces.some(sf => {
    if (sf.type !== 'WallSurface') return false;
    const r = sf.rings[0], ds = r.map(p => (p[0] - e.a[0]) * e.n[0] + (p[2] - e.a[1]) * e.n[1]), ss = r.map(p => (p[0] - e.a[0]) * u[0] + (p[2] - e.a[1]) * u[1]);
    const d = ds.reduce((a, v) => a + v, 0) / ds.length, ys = r.map(p => p[1]);
    return d > clear && d < 1.2 && Math.max(...ds) - Math.min(...ds) < 1.3 && Math.min(...ss) < w.s + w.w / 2 && Math.max(...ss) > w.s - w.w / 2
      && Math.min(...ys) < w.y[1] && Math.max(...ys) > w.y[0];
  });
}

const garden = (st: Style, yt: number): Zone => ({
  bands: [[0.6, st.plinth], [99, st.brick]],
  rows: (st.absRows ? absRows(st.absRows, yt) : st.rows.map(([a, c]): Row => [a * yt, c * yt])).slice(1).filter(y => y[1] < yt - 0.3).map(y => (st.gardenRow ? {y, pitch: st.gardenRow.pitch, w: st.gardenRow.w, o: {depth: 0.16, frame: st.frame, edge: 0.05, ...st.gardenRow.o(y)}} : {y, pitch: 3.6, w: 1.4, o: {depth: 0.16, frame: st.frame, edge: 0.05}})),
});

/** True when pieces `spans` ([s0, s1, top] along the run) at least `minTop` tall cover [a, b] with gaps under 5 cm and `end` m
 * clear of the outermost pieces' ends (Style.straddle). */
export function covered(spans: number[][], a: number, b: number, minTop: number, end = 0.12): boolean {
  const ps = spans.filter(([, , h]) => h >= minTop).sort((x, y) => x[0] - y[0]);
  let at = a - end, started = false;
  for (const [p, q] of ps) {
    if (q <= at) continue;
    if (p > at + (started ? 0.05 : 0)) return false;
    started = true; at = Math.max(at, q);
    if (at >= b + end) return true;
  }
  return false;
}

export function build(b: BuildingTools, raw: Shell, st: Style) {
  const src = healShell(raw);
  const pts = st.towers.map(t => ({...(t.at ? {p: t.at, n: [Math.sin(t.bearing * Math.PI / 180), -Math.cos(t.bearing * Math.PI / 180)] as P2} : towerPoint(src.nativeRings, t.pand, t.bearing, t.frac, t.len)!), kind: t.kind})).filter(t => t.p);
  const placed: {F: Frame; s: number; top: number; kind: Tower['kind']}[] = [];
  const seamAt = (x: number, z: number) => !!st.seam?.some(r => toRing(r, x, z) < 0.3);
  const runs = st.seam ? outerRuns(src, st.isCourt).filter(e => !seamAt((e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2)) : outerRuns(src, st.isCourt), owners = pts.map(t => runOf(runs, t));
  const fronts = runs.map((e, i) => {
    const top = runTop(e) ?? eaves(src, e), on = pts.flatMap((t, k) => (owners[k]?.i === i ? [{s: owners[k]!.s, kind: t.kind}] : []));
    const u: P2 = [(e.b[0] - e.a[0]) / e.len, (e.b[1] - e.a[1]) / e.len];
    for (const t of on) placed.push({F: {origin: e.a, tangent: u, n: e.n}, s: t.s, top, kind: t.kind});
    const nearHeld = (w: Win) => (st.holdOn ?? []).some(([p, q]) => {
      const x = e.a[0] + u[0] * w.s, z = e.a[1] + u[1] * w.s, L = Math.hypot(q[0] - p[0], q[1] - p[1]), f = ((x - p[0]) * (q[0] - p[0]) + (z - p[1]) * (q[1] - p[1])) / (L * L);
      return f > -0.15 && f < 1.15 && Math.abs((x - p[0]) * (q[1] - p[1]) - (z - p[1]) * (q[0] - p[0])) / L < 0.5;
    });
    // a column within reach of a tower standing on a neighbouring run goes too (its cylinder or prism would bury it)
    const nearTower = (w: Win) => pts.some((t, k) => owners[k] && owners[k]!.i !== i && Math.hypot(e.a[0] + u[0] * w.s - t.p[0], e.a[1] + u[1] * w.s - t.p[1]) < (t.kind === 'round' ? 1.9 : t.kind === 'poly' ? 2.2 : 1.3) + w.w / 2);
    return front(st.variant ? {...st, ...st.variant(e)} : st, i, e, top, on, w => (w.y[0] >= 0 && inFront(src, e, w, st.frontClear)) || nearHeld(w) || nearTower(w), st.layout ? runSeams(src.nativeRings, e) : [], st.bayFacets !== false && isBayFacet(runs, i));
  });
  buildHandBlock(b, {
    src, fronts, wall: st.brick, roof: st.roof, ...(st.roofFor ? {roofFor: st.roofFor} : {}), ...(st.shellWallFor ? {shellWallFor: st.shellWallFor} : {}), ledge: st.brick, setbackAbove: st.setbackAbove ?? 99, setbackColour: st.brick,
    // 16 cm reveals: at 12 cm the frame face stands 3 cm behind the brick, in the audit's tight z-fight band
    gridDefaults: {depth: 0.16, edge: 0.05, frame: st.frame},
    zoned: w => st.riserZone?.(w) ?? (w.yt - w.yb > 6 && w.len > 2.0 ? garden(st, w.yt) : null),
    plain: w => !st.riserZone?.(w) && (w.yt - w.yb < 6 || w.len < 2.0 || (!!st.seam && seamAt(w.cx, w.cz)) || !!st.plainAt?.(w.cx, w.cz)),
  });
  const rows = st.rows;
  for (const t of placed) {
    // the roof just behind the tower (0.5 m in from the wall)
    const roof = roofAt(src, t.F.origin[0] + t.F.tangent[0] * t.s - t.F.n[0] * 0.5, t.F.origin[1] + t.F.tangent[1] * t.s - t.F.n[1] * 0.5);
    if (t.kind === 'poly') polyTower(b, t.F, t.s, t.top, rows[1][0] * t.top - 0.6, st, rows, roof);
    else if (t.kind === 'round') roundTower(b, t.F, t.s, t.top, rows[1][0] * t.top - 0.4, st, roof);
    else stairBox(b, t.F, t.s, t.top, rows[1][0] * t.top - 0.5, st);
  }
}

const WEST: Style = {
  tag: 'w', brick: 'brick', plinth: 'greyBrick', frame: 'frame', groundFrame: 'frame', trim: 'stone', roof: 'slate',
  pitch: 4.0, winW: 2.0, cols: 4, groundW: 2.0, doorEvery: 3,
  // hw2 w01-326 (integrator photo review 2026-12-06): white casements with shallow top lights and broad white bars
  winEdge: 0.11, transom: 0.83, mullion: 0.09, doorNudge: 1.0,
  // the canted bays (Joh.M. Coenenstraat and court, recording_2025-07-30_09-59-09_00811): a window on each of the three facets
  bayFacets: true,
  rows: [[0.073, 0.168], [0.267, 0.369], [0.471, 0.571], [0.675, 0.773]], attic: [0.868, 0.912], towers: [],
};
const COENEN: Style = {
  tag: 'c', brick: 'brick', plinth: 'greyBrick', frame: 'frame', groundFrame: 'dark', trim: 'stone', roof: 'slate',
  pitch: 4.25, winW: 2.6, cols: 4, groundW: 1.2,
  rows: [[0.08, 0.215], [0.293, 0.41], [0.53, 0.645], [0.77, 0.885]],
  // hc0 (integrator photo review 2026-12-06): three three-light windows a storey either side of the tower on a 3.4 m pitch, a
  // row of tall dark sashes on the ground storey, the white stone doorway at the tower foot, the tower in a darker red brick
  towerGrid: {pitch: 3.4, w: 2.1, first: 3.2, cols: 3}, facetMin: 1.6, groundGrid: {pitch: 1.7, w: 1.0, frame: 'dark'}, towerDoor: {w: 1.1, nudge: 0.5}, towerBrick: 'red',
  // hc0: pand 070818's Gerard Terborgstraat front (NE, 0.44 of 15.8 m); hc1: pand 149357's court front (SW, 0.30 of 15 m)
  towers: [{pand: 0, bearing: 56, frac: 0.44, kind: 'poly', len: 15.8}, {pand: 8, bearing: 234, frac: 0.3, kind: 'poly', len: 15},
    // and three more on the Joh.M. Coenenstraat (recording_2025-07-30_09-59-09): two on the long front, one by the corner
    {pand: 3, bearing: 326, frac: 0, kind: 'poly', at: [-35.7, -16.4]}, {pand: 5, bearing: 326, frac: 0, kind: 'poly', at: [-48.0, -8.05]},
    {pand: 7, bearing: 56, frac: 0, kind: 'poly', at: [-9.4, -24.0]}],
};
const STAAL: Style = {
  tag: 's', brick: 'brick', plinth: 'greyBrick', frame: 'frame', groundFrame: 'frame', trim: 'stone', roof: 'slate',
  pitch: 1.6, winW: 1.0, cols: 2, groundW: 1.0, plinthBand: 0.95, lean: true, nudge: 0.7, winDepth: 0.13, winEdge: 0.1, canopy: [6.5, 2.95],
  // the tower doors from 0.2 m (lane gap-hoofdweg-20261208): from 0.1 m their foot met the plinth band's edge and the openings
  // kit dropped both. One wide red-brown door (2024-11-06 panorama b_20241106_1111_Track24_Sphere_00208)
  // (hs2, pand 112467: its tower's door is held. At the tower's foot 3DBAG draws the 3.1 m return twice, 20 cm apart, and the
  // door cut in one stands wholly outside the other's silhouette: openings gate)
  door: {w: 1.25, cols: 1, back: 'red', y: [0.2, 2.3]}, holdOn: [[[84.1, -19.19], [84.26, -19.29]], [[39.4, -33.45], [40.3, -34.05]]],
  // the 3.1 m piece 20 cm proud of its row (14.8 m to its 13.0 m neighbours): two columns of the row's 1.6 m grid on the row's
  // storey heights, 0.4 m strips between (one centred column left 1.07 m strips, and the gate hosted it on the row plane
  // behind; at 0.77 / 2.36 the first column still read as outside)
  variant: e => (Math.hypot(e.a[0] - 27.03, e.a[1] + 25.35) < 0.3 && Math.hypot(e.b[0] - 24.44, e.b[1] + 23.59) < 0.3
    ? {absRows: {ground: [1.02, 2.61], first: [4.13, 5.72], pitch: 3.08, clear: 1.0}, layout: () => ({cols: [0.9, 2.25], doors: []})} : null),
  rows: [[0.078, 0.2], [0.317, 0.439], [0.545, 0.675], [0.789, 0.92]],
  // hs0 / hs2: the round towers over the entrances of panden 065812 and 112467 (NW, 0.53 of 17.3 m); hs1: the stair light of
  // pand 134792's court front (SE, 0.6 of 19.5 m)
  towers: [{pand: 0, bearing: 326, frac: 0.53, kind: 'round', len: 17.3}, {pand: 10, bearing: 326, frac: 0.55, kind: 'round', len: 17.3}, {pand: 12, bearing: 146, frac: 0.6, kind: 'box', len: 19.5}],
};

export const buildHarmoniehofWest = (_w: number, _d: number, b: BuildingTools) => build(b, westSource as unknown as Shell, WEST);
export const buildHarmoniehofCoenen = (_w: number, _d: number, b: BuildingTools) => build(b, coenenSource as unknown as Shell, COENEN);
export const buildHarmoniehofStaal = (_w: number, _d: number, b: BuildingTools) => build(b, staalSource as unknown as Shell, STAAL);
/** The three Harmoniehof styles, for the kit tests (lane blocks-epen-lippits-hart-20261207). */
export const FLATS_STYLES = {west: WEST, coenen: COENEN, staal: STAAL};
