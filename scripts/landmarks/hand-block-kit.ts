import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {poly, put, roofHeightAt, slab, type Frame} from './nearbar-kit';
import {addPolys, band, face, flushFaces, opening, resetFaces, sub, type Col, type Face, type FR, type OpenOpts} from './modern-front-kit';
import {runGrid, type PlaneRunOptions} from '../../src/canalRecall/landmarks/planeRuns';
import {cutGable, type GableOpening} from './shell-gable-fit';
import {shutterLeaves, type ShutterOptions} from '../../src/canalRecall/landmarks/shutterLeaves';
import {hoistBeamParts, type HoistBeamOptions} from '../../src/canalRecall/landmarks/hoistBeam';
import * as T from 'three';
import {RETAIL_BAY_DEFAULT_DEPTH_M, type BayGlass, type SignSlots} from '../../src/canalRecall/retailBays/types';

/**
 * Shared machinery for hand-modelled multi-front housing blocks on a 3DBAG LoD2.2 shell (lane hand-blocks-a-20261121),
 * lifted from valkenburgerstraat-69-builder.ts (which keeps its own copy, unchanged): every vertical rectangular wall of the
 * shell is rebuilt as a holed face; a wall on a measured front (`Front`: the crop's wall line from hand-block-walls.ts, in
 * native metres) gets that front's colour bands and openings, `s` metres from the viewer's left of the rectified crop;
 * every other wall (courtyards, walls without a panorama, set-back storeys) gets an inferred window grid. The rest of the
 * shell (roofs, non-rectangular walls) is drawn as it is.
 */
export type P2 = [number, number];
export type Win = {s: number; w: number; y: [number, number]; o?: OpenOpts;
  /** A pointed head: the opening is cut to its apex y[1] and closed down to the arch from `spring` (lane gap-fronts3-20261208,
   * Roodenburgh's portieken). Absent: the rectangular opening as before. Dropped when a wall edge clips the opening. */
  head?: PointedHead;
  /** The opening runs on across a wall piece's end (a recess or portiek on a party line, lane gap-fronts3-20261208): no 8 cm
   * margin at the piece ends, each piece cuts its part to the end. A pointed `head` implies it. Absent: as before. */
  across?: boolean;
  /** The opening runs on up through the wall's top into a gable solid standing on it (a bell or neck gable's window across its
   * foot, lane mon-gable-cut-20261211): the wall's part is cut open at the top up to the wall's top, the frame is drawn to y[1],
   * and the gable carries the rest of the cut (`gableWall` openings, the same s, w and y). Absent: an opening past the
   * wall's top is dropped as before. */
  gable?: boolean;
  /** Shutter leaves hinged on the opening's jambs (lane mon-herengracht-155-165-20261211: Herengracht 157's loading doors,
   * their pale pairs folded back flat on the brick): `shutterLeaves` lays them out, `c` their colour. An opening split by a wall
   * piece's end hangs both leaves once, from the piece holding its middle. Absent: no leaves, as before. */
  shutters?: Shutters;
  /** An open retail bay (`retailBay()`, live retail plan 2026-12-17): the opening is a lined void the live shop layer fills,
   * and the cut is registered for the model's retail-bays sidecar. Absent: an ordinary opening, as before. */
  bay?: RetailBayOpts};
/** Shutter leaves at an opening: the layout options (`shutterLeaves`), their colour and, on a gable solid standing proud of
 * the wall, how far the hinge line stands out (`out`, default 0: the wall face). */
export type Shutters = ShutterOptions & {c: Col; out?: number};
/** Draws the shutter leaves at an opening `w` wide centred at `t` on frame `F`, spanning `y` (see `shutterLeaves`). */
export function drawShutters(b: BuildingTools, F: FR, t: number, w: number, y: [number, number], sh: Shutters) {
  const out = sh.out ?? 0;
  for (const leaf of shutterLeaves(t, w, y, sh)) {
    // a leaf with a rounded top corner (`roundTop`) is its outline extruded through the leaf's thickness; else the box
    const g = (leaf.outline
      ? new T.ExtrudeGeometry(new T.Shape(leaf.outline.map(p => new T.Vector2(p[0], p[1] - leaf.y0))), {depth: leaf.z[1] - leaf.z[0], bevelEnabled: false}).translate(0, 0, leaf.z[0])
      : new T.BoxGeometry(leaf.x[1] - leaf.x[0], leaf.y1 - leaf.y0, leaf.z[1] - leaf.z[0])
        .translate((leaf.x[0] + leaf.x[1]) / 2, (leaf.y1 - leaf.y0) / 2, (leaf.z[0] + leaf.z[1]) / 2)).rotateY(leaf.rotY);
    // put() turns local +z onto the frame's normal: a pre-turned leaf is turned once more by the frame's own angle
    put(b, F.f, g, leaf.hinge, leaf.y0, out, sh.c);
    for (const r of leaf.rails) slab(b, F.f, r.t, r.y, r.w, r.h, r.d, sh.c, out + r.o);
  }
}
/** A hoist beam (hijsbalk, lane mon-herengracht-pass2-20261212): the beam's colour `c`, its hood's `hoodC` (default `c`) and
 * hook's `hookC` (default `c`), and how far its root stands off the wall face (`out`, default 0) on a gable solid standing
 * proud; the layout is `hoistBeamParts`. */
export type HoistBeam = HoistBeamOptions & {c: Col; hoodC?: Col; hookC?: Col; out?: number};
/** Draws a hoist beam with its underside at `y`, centred at `t` on frame `F` (see `hoistBeamParts`). */
export function drawHoistBeam(b: BuildingTools, F: FR, t: number, y: number, hb: HoistBeam) {
  const out = hb.out ?? 0;
  for (const p of hoistBeamParts(t, y, hb)) {
    const g = new T.BoxGeometry(p.w, p.h, p.d);
    if (p.tilt) g.rotateZ(p.tilt);
    g.translate(0, 0, p.d / 2);
    put(b, F.f, g, p.t, p.y + p.h / 2, out + p.o, p.part === 'hood' ? hb.hoodC ?? hb.c : p.part === 'hook' ? hb.hookC ?? hb.c : hb.c);
  }
}
/** A pointed (two-centred) arch head over an opening: springs at `spring`, apex at the opening's top; `seg` arc segments a
 * side (default 6); `ring`, a proud ring `th` wide standing `out` off the wall in colour `c`. */
export type PointedHead = {spring: number; seg?: number; ring?: {th: number; out: number; c: Col;
  /** Voussoirs in two colours (lane blocks-looy-reigersbergen-20261209: Van Looy's 1903 Van Houweningenstraat arches, yellow
   * springers and crown blocks between red-brown ones): the ring's front faces alternate from each foot towards the crown, `c`
   * at the feet, `alt` next (ringVoussoirColours). Absent: one colour as before. */
  alt?: Col};
  /** A segmental head (one centre below the apex, the arcs meeting level at the apex) instead of the two-centred point (lane
   * blocks-eldering-dacosta-20261209: Eldering's 1905 Da Costaplein windows under shallow brick arches). Absent: pointed as before. */
  segmental?: boolean;
  /** An arched window's own woodwork (2026-12-22): a frame `w` wide (default 7 cm) following the arch inside the reveal, and
   * `fan` bars fanning out from the middle of the spring line. Absent: the rectangular frame alone, its corners hidden behind
   * the spandrels, as before. */
  sash?: {c: Col; w?: number; fan?: number};
  /** An oval light (oeil-de-boeuf, 2026-12-22): the opening closed down to the ellipse that fills it, a `frame` round the
   * glass and, with `ring`, a flat surround that wide in `ringC` (default the frame's colour). `spring` is not read; give
   * the opening `edge: 0`. */
  oval?: {frame: Col; ring?: number; ringC?: Col};
  /** Set by the kit when a wall piece's end splits the opening: the whole opening's centre (in the piece's t) and width; the
   * head is drawn for the whole opening and clipped to this piece's part. */
  whole?: {t: number; w: number}};
export type Seg = {s: [number, number]; bands: [number, Col][]; wins: Win[]};
export type Front = {tag: string; a: P2; b: P2; n: P2; segs: Seg[]; extra?: (b: BuildingTools, F: FR) => void;
  /** The front draws its own roof edge in `extra`: the kit's coping is left off its walls (a second band on a wall piece standing
   * a few cm proud of the run line lies in the plane of the front's own coping and z-fights it). Absent: the coping as before. */
  ownEdge?: boolean;
  /** The least cosine between a wall's outward normal and `n` for the wall to belong to this front (lane
   * blocks-staalk-hoofdweg-20261209: Staal-Kropholler's Orteliusstraat bays are canted only 13-14 deg off the main front, so
   * at the default 0.97 a facet and the flat wall beside it each matched the other's front). Absent: 0.97 as before. */
  facing?: number;
  /** Measured openings crossing a band line are cut through every band face they cross (`facesCrossed`, lane
   * model-fixes-20261212; before, they were dropped without a word). `false` keeps the old drop for a front whose newly cut
   * openings still fail the openings gate and wait for a photo check (named in the lane's hand-back). Absent: cut.
   * `false` also leaves an opening that sticks out of its wall undrawn instead of trimming it (`trimToWall`). */
  bandCut?: boolean;
  /** An opening split at a wall piece's end keeps one window's joinery: no jambs at the split, the bars at the whole window's places
   * (the default since 2026-12-25: David saw the white strip inside the windows of Prins Hendrikkade 101). `false`: each piece draws
   * its own frame, two jambs side by side at the split. */
  joinSplit?: boolean};
export type Src = {surfaces: Surface[]; nativeRing: number[][]; /** building index of every surface, in a block of several */ surfacePand?: number[]};

export const rows = (s: number, w: number, ys: [number, number][], o?: OpenOpts): Win[] => ys.map(y => ({s, w, y, o}));
/** Openings at each of `ss` (centres), one per row in `ys`. */
export const grid = (ss: number[], w: number, ys: [number, number][], o?: OpenOpts): Win[] => ss.flatMap(s => rows(s, w, ys, o));
/** Storey rows: n rows from sill y0, pitch p, each h tall. */
export const storeys = (y0: number, p: number, n: number, h: number): [number, number][] => Array.from({length: n}, (_, k) => [y0 + k * p, y0 + k * p + h]);
/** A ribbon from s0 to s1 cut into pieces of at most three panes each (pane about `pane` metres). */
export const ribbon = (s0: number, s1: number, y: [number, number], pane = 1.3, o?: OpenOpts): Win[] => {
  const panes = Math.max(1, Math.round((s1 - s0) / pane)), pieces = Math.ceil(panes / 3), w = (s1 - s0) / pieces;
  return Array.from({length: pieces}, (_, k) => {
    const n = Math.round(panes * (k + 1) / pieces) - Math.round(panes * k / pieces);
    return {s: s0 + w * (k + 0.5), w: w - 0.16, y, o: {cols: n, ...o}};
  });
};
export const shop = (s: number, w: number, y: [number, number] = [0.15, 2.95], frame: Col = 'dark'): Win =>
  ({s, w, y, o: {depth: 0.3, cols: Math.min(3, Math.max(1, Math.round(w / 1.6))), frame, edge: 0.08}});
/** Options of an open retail bay (`retailBay`). */
export type RetailBayOpts = {
  /** Depth of the lined void behind the wall plane (m; default RETAIL_BAY_DEFAULT_DEPTH_M), clamped to stay inside the shell. */
  depth?: number;
  /** Measured pui paint (#rrggbb) for the sidecar; absent: the hex of the wall band the bay is cut in. */
  paint?: string;
  /** The lining's colour (default `voidLining`: slate's matt dark grey, tagged `canalhouseSurface: 'void'` by build-manual-landmarks;
   *  the void's sides, ceiling, floor and back). Not `dark`: the openings gate classes `dark` as glazing, and a 4 m deep lining then
   *  reads as an opening past its wall's silhouette. */
  lining?: Col;
  storeys?: 1 | 2;
  /** Underside of a rigid canopy over the bay (m above ground). */
  canopySoffitM?: number;
  /** Where the tenant's signs go on this building (retailBays/types.ts SignSlots); heights over the ground, `outM` from the bay's
   *  own plane (on a set-back front: the set-back plus how far the beam stands out). Absent: the front letters its own
   *  fascia; empty: no sign and no fascia here (the shop's name hangs on another bay). */
  signs?: SignSlots;
  /** How far the shopfront stands behind the pand's outline (an arcade): its business is then looked for that much further out. */
  setbackM?: number; pavementM?: number;
  /** How the photo divides the glass (retailBays/types.ts BayGlass). */
  glass?: BayGlass;
  door?: false;
};
/** The bay's default void depth (m); the contract's RETAIL_BAY_DEFAULT_DEPTH_M (src/canalRecall/retailBays/types.ts). */
export const RETAIL_BAY_DEPTH_M = RETAIL_BAY_DEFAULT_DEPTH_M;
/**
 * An open retail bay (live retail plan 2026-12-17): `shop()`'s cut with no glass, frame or bars, a void lined matt dark
 * `depth` deep (clamped inside the shell), registered for the model's `<id>-retail-bays.json` sidecar (takeRetailBays) so
 * the live shop layer can draw the tenant's front into it. Use it where the ground storey is an ordinary shopfront; keep
 * `shop()` (or the measured openings) where the pui is architecture. A bay split by a wall piece's end is cut in parts that
 * run on to the piece end (`across`), each registered; the sidecar joins them.
 */
export const retailBay = (s: number, w: number, y: [number, number] = [0.15, 2.95], opts: RetailBayOpts = {}): Win => {
  const lining = opts.lining ?? 'voidLining';
  // `across`: a shopfront the 3DBAG cuts over two wall pieces stays one void (no pier at the piece end); the sidecar joins
  // the parts back into one bay (retail-bay-sidecar.ts joinBayParts)
  return {s, w, y, o: {depth: opts.depth ?? RETAIL_BAY_DEPTH_M, cols: 1, edge: 0, back: lining, reveal: lining, sill: false}, across: true, bay: opts};
};
/** A retail bay as cut, in the model's native frame (x, z metres; y up from the model's ground). */
export type CutRetailBay = {
  /** The front's tag, or null for a wall styled by a `Zone`. */
  front: string | null;
  /** The bay's ends along its front (`s`, front metres from the viewer's left) or, on a zoned wall, along the wall piece. */
  s: [number, number];
  /** Viewer's left and right end on the wall plane, and the wall's outward normal. */
  a: P2; b: P2; n: P2;
  y0: number; y1: number;
  /** The void's depth as cut (after the clamp) and as asked. */
  depthM: number; askedDepthM: number;
  /** The colour of the wall band the bay is cut in (the pui paint the model draws around it). */
  wallCol: Col;
  paint?: string; storeys?: 1 | 2; canopySoffitM?: number; signs?: SignSlots; setbackM?: number; /** The pavement before the bay over the model's zero (retailBays/types.ts). */ pavementM?: number; glass?: BayGlass; /** The photos show glass and no way in (retailBays/types.ts). */ door?: false;
  /** The pand whose tenant is drawn in the bay, where that is not the pand the bay stands in (one business over two houses). */
  tenantPand?: string;
};
let RETAIL_BAYS: CutRetailBay[] = [];
/** The bays cut since the last call, in cut order; clears the collector (one model per build). */
export function takeRetailBays(): CutRetailBay[] { const out = RETAIL_BAYS; RETAIL_BAYS = []; return out; }
/**
 * Registers a bay a builder cut itself (a bespoke builder that neither uses `buildHandBlock` nor a modern-front-kit `Face`,
 * e.g. raadhuisstraat-galerij-builder.ts, whose front is one swept curve): the caller has left the void open and lined it
 * `voidLining`; this only adds the record the `<id>-retail-bays.json` sidecar is written from (takeRetailBays).
 */
export function declareRetailBay(bay: CutRetailBay): CutRetailBay { RETAIL_BAYS.push(bay); return bay; }
/**
 * An open retail bay cut straight into a modern-front-kit `Face` (a builder that draws its fronts with that kit rather than
 * `buildHandBlock`, e.g. kinkerstraat-89-builder.ts): `retailBay()`'s cut (no glass, frame or bars; lined `voidLining`,
 * `RETAIL_BAY_DEPTH_M` deep unless asked) from t0 to t1 along the face, registered for the `<id>-retail-bays.json` sidecar like
 * a hand-block bay. No shell here to clamp against: `obstacles` (plan segments the void must stop short of) are the caller's.
 */
export function faceRetailBay(b: BuildingTools, F: Face, t0: number, t1: number, y: [number, number] = [0.15, 2.95],
  opts: RetailBayOpts & {front?: string | null; obstacles?: {p: P2; q: P2; y0: number; y1: number}[]} = {}): CutRetailBay {
  const w = t1 - t0, t = (t0 + t1) / 2, asked = opts.depth ?? RETAIL_BAY_DEPTH_M, lining = opts.lining ?? 'voidLining';
  const a = at(F, t0, 0, 0), c = at(F, t1, 0, 0), A: P2 = [a[0], a[2]], B: P2 = [c[0], c[2]], n: P2 = [F.f.n[0], F.f.n[1]];
  const depth = opts.obstacles?.length ? clampBayDepth(A, B, n, y[0], y[1], asked, opts.obstacles) : asked;
  opening(b, F, t, y[0], w, y[1] - y[0], {depth, cols: 1, edge: 0, back: lining, reveal: lining, sill: false});
  const bay: CutRetailBay = {
    front: opts.front ?? null, s: [t0, t1], a: A, b: B, n, y0: y[0], y1: y[1], depthM: +depth.toFixed(3), askedDepthM: asked, wallCol: F.c,
    ...(opts.paint ? {paint: opts.paint} : {}), ...(opts.storeys ? {storeys: opts.storeys} : {}),
    ...(opts.canopySoffitM !== undefined ? {canopySoffitM: opts.canopySoffitM} : {}),
    ...(opts.signs ? {signs: opts.signs} : {}),
    ...(opts.setbackM ? {setbackM: opts.setbackM} : {}), ...(opts.pavementM ? {pavementM: opts.pavementM} : {}),
    ...(opts.glass ? {glass: opts.glass} : {}),
    ...(opts.door === false ? {door: opts.door} : {}),
  };
  RETAIL_BAYS.push(bay);
  return bay;
}
/** Plan segments (x, z) a bay's void must not cross: the shell's walls, with their height span, and voids already cut. */
type Obstacle = {p: P2; q: P2; y0: number; y1: number;
  /** The bay whose void this is: the other parts of the same bay (split by a wall piece's end) are not obstacles to it. */
  owner?: RetailBayOpts};
let BAY_OBSTACLES: Obstacle[] = [];
let BAY_FRONT: string | null = null;
/** Distance along the ray from `o` in direction `d` to segment pq (Infinity when it misses). */
export function rayToSegment(o: P2, d: P2, p: P2, q: P2): number {
  const e: P2 = [q[0] - p[0], q[1] - p[1]], den = d[0] * e[1] - d[1] * e[0];
  if (Math.abs(den) < 1e-9) return Infinity;
  const w: P2 = [p[0] - o[0], p[1] - o[1]], t = (w[0] * e[1] - w[1] * e[0]) / den, u = (w[0] * d[1] - w[1] * d[0]) / den;
  return t > 0 && u >= -1e-6 && u <= 1 + 1e-6 ? t : Infinity;
}
/**
 * The void's depth behind a wall piece from `a` to `b` (outward normal `n`) between y0 and y1: `asked`, or less where a ray
 * cast inward from along the bay meets an obstacle (a wall of the shell, another void) first, 30 cm short of it; never
 * under 0.3 m. Obstacles within 15 cm of the wall plane (the wall itself, party walls at its ends) are ignored.
 */
export function clampBayDepth(a: P2, b: P2, n: P2, y0: number, y1: number, asked: number, obstacles: Obstacle[]): number {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(2, Math.ceil(L / 0.5)), d: P2 = [-n[0], -n[1]];
  let hit = Infinity;
  for (let i = 0; i <= k; i++) {
    const f = 0.04 + 0.92 * i / k, o: P2 = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    for (const ob of obstacles) {
      if (ob.y1 <= y0 + 0.05 || ob.y0 >= y1 - 0.05) continue;
      const t = rayToSegment(o, d, ob.p, ob.q);
      if (t > 0.15 && t < hit) hit = t;
    }
  }
  return Math.max(0.3, Math.min(asked, hit - 0.3));
}
/** Shell walls as plan segments with their height span (the bay depth clamp's obstacles). */
function wallObstacles(surfaces: Surface[]): Obstacle[] {
  const out: Obstacle[] = [];
  for (const s of surfaces) {
    if (s.type !== 'WallSurface') continue;
    const r = s.rings[0];
    if (r.length < 3) continue;
    // the two plan points furthest apart: the wall's foot line
    let best = -1, p = r[0], q = r[1];
    for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) {
      const dd = (r[i][0] - r[j][0]) ** 2 + (r[i][2] - r[j][2]) ** 2;
      if (dd > best) { best = dd; p = r[i]; q = r[j]; }
    }
    if (best < 1e-4) continue;
    const ys = r.map(v => v[1]);
    out.push({p: [p[0], p[2]], q: [q[0], q[2]], y0: Math.min(...ys), y1: Math.max(...ys)});
  }
  return out;
}
export const door = (s: number, w: number, back: Col, h = 2.4): Win => ({s, w, y: [0.05, h], o: {depth: 0.25, back, frame: 'frame'}});

export type BlockOpts = {
  src: Src; fronts: Front[];
  /** shell colour of unmeasured walls and the grid walls */ wall: Col; roof: Col; ledge: Col;
  /** walls whose foot is above this height (m) are set-back storeys: glazed grid in `setbackColour` */ setbackAbove: number;
  setbackColour?: Col;
  /** inferred grid: storey pitch, first upper sill, window width */ storey?: number; firstSill?: number; gridWin?: number;
  /** opening defaults for measured fronts */ defaults?: OpenOpts;
  /** opening defaults for the inferred grid (absent: the opening's own defaults, a 6 cm frame) */ gridDefaults?: OpenOpts;
  /** Shell colour by wall, in place of `wall` (and of the front's colour on walls a front owns): for a block of several
   * buildings whose unmeasured walls (courtyard, party lines) each take their building's brick. Rebuilt front walls keep their
   * segments' bands; set-back walls keep `setbackColour`. Absent: as before. */
  wallFor?: (w: WallGeom) => Col;
  /** A building's side walls take the colour of its own measured front, not the block's `wall` (sideColours below): the
   * corner house of a row has one brick round the corner (note f047e3ca, the Kruidvat block on the Kinkerstraat). Needs
   * `src.surfacePand`. Rear walls keep `wall`. Absent: as before. */
  sidesFollowFront?: boolean;
  /** Shell colour by roof surface, in place of `roof` (lane blocks-gratama-olympia-20261206: the red pantiles of a broken
   * saddle roof beside the grey flat roofs of one block; `roofSlope` gives a roof polygon's pitch). Absent: as before. */
  roofFor?: (s: Surface) => Col;
  /** Colour of a 3DBAG wall left in the shell (not redrawn), ahead of `wallFor` and the owner front; undefined: as before.
   * For the short step walls between roof shards, which read as roof from above, not as facade. */
  shellWallFor?: (s: Surface) => Col | undefined;
  /** walls left plain (no inferred grid): party walls against a neighbour, blank ends. `n` the outward normal (x, z). */
  plain?: (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) => boolean;
  /** A storey style by height for walls without a measured front, in place of the inferred grid (absent or null: the grid).
   * For curved or faceted fronts cut into many short 3DBAG walls that share one design (a podium of shop glass, a sign band,
   * a glazed storey and a fascia): bands and rows of openings in absolute heights, spaced evenly along each wall. */
  zoned?: (w: WallGeom) => Zone | null;
  /**
   * One column grid per straight wall instead of per 3DBAG wall piece (planeRuns.ts, lane regrid-modern-20261206): the
   * inferred grid and zoned rows of coplanar, touching pieces (and pieces stacked on one plane) share one fixed bay, shifted
   * clear of the seams between pieces; a column still on a seam is drawn as its part on each piece (a thicker bar at the seam).
   * Absent: every piece centres its own `floor(len / bay)` columns, as before.
   * `bay` is the inferred grid's pitch (default 2.7); zoned rows keep their own `pitch` as the bay.
   */
  runGrid?: {bay?: number; endClear?: number; seamClear?: number; run?: Partial<PlaneRunOptions>;
    /** A column clipped at a seam or a wall end is kept when at least this share of it is on the wall (default: 0.45 m or 60 %, the smaller). */
    minShare?: number};
};
/** Run-grid columns for one wall: every column of `bay`/`width` on the wall's plane run that touches it, clipped to it
 * (`t` in the wall's own t, `w` its width, `share` of the full width; `BlockOpts.runGrid`). */
type RunCols = (bay: number, width: number) => {t: number; w: number; share: number}[];
/** Glazing bars of a clipped run-grid column: its share of the full opening's columns (as frontWall clips a window at a wall end). */
const shareCols = (o: OpenOpts | undefined, share: number): OpenOpts | undefined => (o?.cols && share < 1 - 1e-9 ? {...o, cols: Math.max(1, Math.round(o.cols * share))} : o);
export type WallGeom = {n: P2; cx: number; cz: number; len: number; yb: number; yt: number};
/** One row of openings in a `Zone`: `pitch` the target spacing, `w` the opening width (or `gap`: the pier between openings,
 * width = spacing - gap, for continuous glazing); openings outside the wall's height are skipped as everywhere. */
export type ZoneRow = {y: [number, number]; pitch: number; w?: number; gap?: number; o?: OpenOpts;
  /** The back of opening k is `backs[k % backs.length]` (absent: `o.back`): drawn blinds or curtains closed in some panes
   * and open in others, counted from each wall's own first opening (lane hand-blocks-e-20261123). */
  backs?: (Col | null)[]};
/** `wins`: openings at given places along the wall (`s` its centre in the wall's own t, from its start), cut before the rows
 * (a row's opening touching one is dropped): doors and the windows beside them read off a crop (lane gap-gap-r37-20261209).
 * Absent: as before. */
export type Zone = {bands: [number, Col][]; rows: ZoneRow[]; wins?: Win[]; extra?: (b: BuildingTools, F: FR, w: WallGeom) => void};

export type WallInfo = {i: number; f: Frame; len: number; yb: number; yt: number; cx: number; cz: number; rect: boolean; stepTop?: number; stepped?: boolean};
/** `measured`: a wall a measured front claims may lean 8 cm at its ends (5 otherwise) and carry a vertex part-way up an end. */
export function wallInfo(src: Src, s: Surface, i: number, measured = false): WallInfo | null {
  const r = s.rings[0], ys = r.map(p => p[1]), yt = Math.max(...ys), yb = Math.min(...ys);
  let nx = 0, nz = 0;
  for (let k = 0; k < r.length; k++) { const a = r[k], c = r[(k + 1) % r.length]; nx += (a[1] - c[1]) * (a[2] + c[2]); nz += (a[0] - c[0]) * (a[1] + c[1]); }
  const nl = Math.hypot(nx, nz);
  if (nl < 1e-6) return null;
  let n: P2 = [nx / nl, nz / nl];
  const cx = r.reduce((a, p) => a + p[0], 0) / r.length, cz = r.reduce((a, p) => a + p[2], 0) / r.length;
  const front = roofHeightAt(src.surfaces, cx + n[0] * 0.5, cz + n[1] * 0.5) ?? -1, back = roofHeightAt(src.surfaces, cx - n[0] * 0.5, cz - n[1] * 0.5) ?? -1;
  if (front > back) n = [-n[0], -n[1]];
  const tangent: P2 = [n[1], -n[0]];
  const ts = r.map(p => p[0] * tangent[0] + p[2] * tangent[1]), t0 = Math.min(...ts), t1 = Math.max(...ts), len = t1 - t0;
  const off = cx * n[0] + cz * n[1];
  const f: Frame = {origin: [tangent[0] * t0 + n[0] * off, tangent[1] * t0 + n[1] * off], tangent, n};
  let area = 0;
  for (let k = 0; k < r.length; k++) { const c = (k + 1) % r.length; area += ts[k] * r[c][1] - ts[c] * r[k][1]; }
  // extra vertices along a level top (where 3DBAG's roof pieces meet) leave a rectangle a rectangle: until 2026-12-22 such a wall stayed
  // plain shell, without its windows and door (diamantbuurt-israelskade i42)
  const lean = measured ? 0.08 : 0.05;
  const rect = r.every((p, k) => Math.abs(ts[k] - t0) < lean || Math.abs(ts[k] - t1) < lean || yt - p[1] < 0.02)
    && Math.abs(area / 2) > 0.985 * len * (yt - yb) && r.every(p => Math.abs(p[0] * n[0] + p[2] * n[1] - off) < 0.08);
  // a stepped or sloped top over a flat foot spanning the whole wall: the rectangle up to the lowest top vertex is rebuilt,
  // the rest of the ring above it is drawn as shell (the Valkenburgerstraat fix, generalised)
  let stepTop: number | undefined;
  if (!rect && r.every(p => Math.abs(p[0] * n[0] + p[2] * n[1] - off) < 0.08)) {
    const foot = r.map((p, k) => (p[1] < yb + 0.05 ? ts[k] : null)).filter((t): t is number => t !== null);
    // a vertex part-way up a wall's end (a lower neighbour's roof meets it there) is no top: only the end's highest counts
    const partWay = (k: number) => measured && r.some((q, j) => Math.abs(ts[j] - ts[k]) < 0.05 && q[1] > r[k][1] + 0.05) && (Math.abs(ts[k] - t0) < 0.05 || Math.abs(ts[k] - t1) < 0.05);
    const tops = r.filter((p, k) => p[1] >= yb + 0.05 && !partWay(k)).map(p => p[1]);
    if (foot.length >= 2 && Math.min(...foot) < t0 + 0.05 && Math.max(...foot) > t1 - 0.05 && tops.length && Math.min(...tops) - yb > 2.5
      && risesAtBothEnds(r.map((p, k): P2 => [ts[k], p[1]]), t0, t1, yb)) stepTop = Math.min(...tops);
  }
  return {i, f, len, yb, yt, cx, cz, rect, stepTop};
}

/**
 * A stepped wall's rectangle (foot to lowest top vertex) lies inside its ring only when the ring rises at both ends: a
 * top vertex within 5 cm of each end of the foot. A wall that rises from one end only (a 3DBAG triangle under a roof
 * sloping down to its foot: Westerdok 4's court tower, wall 163, 9.93 m foot, 20.78 m apex at one end) is no step: the
 * rectangle drawn to its apex stood clear of the sloped roof edge and left a 42 m open loop. Such a wall stays shell.
 * `pts` are (t along the wall, y) per ring vertex. Every stepped wall of the other hand-block models rises at both ends.
 */
export function risesAtBothEnds(pts: P2[], t0: number, t1: number, yb: number): boolean {
  const up = pts.filter(([, y]) => y >= yb + 0.05).map(([t]) => t);
  return up.some(t => t < t0 + 0.05) && up.some(t => t > t1 - 0.05);
}

/** The front a wall belongs to: facing the same way (within ~14 deg), its plane within 1.2 m of the crop's wall line. */
export function frontOf(fronts: Front[], w: WallInfo): {F: Front; s0: number} | null {
  for (const F of fronts) {
    if (w.f.n[0] * F.n[0] + w.f.n[1] * F.n[1] < (F.facing ?? 0.97)) continue;
    const L = Math.hypot(F.b[0] - F.a[0], F.b[1] - F.a[1]), u: P2 = [(F.b[0] - F.a[0]) / L, (F.b[1] - F.a[1]) / L];
    const d = (w.cx - F.a[0]) * F.n[0] + (w.cz - F.a[1]) * F.n[1];
    if (Math.abs(d) > 1.2) continue;
    const s0 = (w.f.origin[0] - F.a[0]) * u[0] + (w.f.origin[1] - F.a[1]) * u[1];
    if (s0 + w.len < 0.3 || s0 > L - 0.3) continue;
    return {F, s0};
  }
  return null;
}
/** Native point at s along front F's frame, `o` out of it, height y. */
/** Pitch of a roof polygon in degrees (0 flat, 90 vertical), from its outer ring's Newell normal. */
export function roofSlope(s: Surface): number {
  const r = s.rings[0];
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < r.length; i++) {
    const a = r[i], c = r[(i + 1) % r.length];
    nx += (a[1] - c[1]) * (a[2] + c[2]); ny += (a[2] - c[2]) * (a[0] + c[0]); nz += (a[0] - c[0]) * (a[1] + c[1]);
  }
  const L = Math.hypot(nx, ny, nz);
  return L ? Math.acos(Math.min(1, Math.abs(ny) / L)) * 180 / Math.PI : 0;
}

export const at = (F: FR, s: number, o: number, y: number): [number, number, number] =>
  [F.f.origin[0] + F.f.tangent[0] * s + F.f.n[0] * o, y, F.f.origin[1] + F.f.tangent[1] * s + F.f.n[1] * o];

export const frOf = (w: WallInfo): FR => ({f: w.f, len: w.len});
function bandFaces(w: WallInfo, t0: number, t1: number, cuts: [number, Col][]): (y: number) => Face {
  const F = sub(frOf(w), t0, t1 - t0), faces: Face[] = [];
  let y = w.yb;
  for (const [top, c] of cuts) {
    const y1 = Math.min(top, w.yt);
    if (y1 - y > 0.02) faces.push(face(F, y, y1, c));
    y = Math.max(y, y1);
    if (y >= w.yt - 1e-6) break;
  }
  if (w.yt - y > 0.02) faces.push(face(F, y, w.yt, cuts[cuts.length - 1][1]));
  return yy => faces.find(f => yy >= f.y0 - 1e-6 && yy < f.y1 - 1e-6) ?? faces[faces.length - 1];
}
/** Band faces a measured opening from y0 to y1 runs through, from the one holding its foot up (lane model-fixes-20261212: a door
 * rising from a plinth band into the wall above, Nieuwe Spiegelstraat 6's entrance and Westermarkt 17's portiek, used to be
 * dropped without a word). Null when it runs past the wall's last face (above the wall top). Pure. */
export function facesCrossed<Fc extends {y0: number; y1: number}>(faceAt: (y: number) => Fc, y0: number, y1: number): Fc[] | null {
  const out = [faceAt(y0 + 0.01)];
  for (let G = out[0]; y1 > G.y1 - 0.05 + 1e-6;) {
    const next = faceAt(G.y1 + 0.01);
    if (next === G || next.y0 > G.y1 + 1e-6) return null;
    // an opening ending within 2 cm over a band line stops at it (a sliver of hole in the face above would be dropped by holedWall)
    if (y1 <= G.y1 + 0.02) break;
    out.push(G = next);
  }
  return out;
}
/**
 * An opening trimmed to the wall it stands in: its foot rises to 5 cm over the face's foot (3DBAG's uneven ground lifts a wall's foot
 * over a door's, or a band line falls just under a sill) and its top comes down to 5 cm under the wall's top. At most 0.5 m off the
 * foot, 0.3 m off the top and 30 % of its height goes; an opening further out is no part of this wall and stays as it was, for `cut` to refuse. Until
 * 2026-12-23 every such door and window was dropped without a word. Pure.
 */
export function trimToWall(y: [number, number], foot: number, top: number): [number, number] {
  const room = Math.min(0.5, 0.3 * (y[1] - y[0])), lo = Math.max(y[0], foot + 0.05), hi = Math.min(y[1], top - 0.05);
  return lo - y[0] + (y[1] - hi) <= room + 1e-6 && y[1] - hi <= 0.3 + 1e-6 ? [lo, hi] : y;
}
function cut(b: BuildingTools, faceAt: (y: number) => Face, t: number, asked: Win, defaults: OpenOpts, straddle = false): boolean {
  const fitted = !straddle ? asked.y : trimToWall(asked.y, faceAt(asked.y[0] + 0.01).y0, asked.gable ? Infinity : faceAt(Infinity).y1);
  const win = fitted[0] === asked.y[0] && fitted[1] === asked.y[1] ? asked : {...asked, y: fitted};
  const F = faceAt(win.y[0] + 0.01), w = win.w, edge = win.head || win.across ? -1e-6 : 0.05;
  if (win.y[0] < F.y0 + 0.05 - 1e-6 || t - w / 2 < edge || t + w / 2 > F.len - edge) return false;
  // an opening over its foot face's top: a gable window (the gable carries the rest), a measured opening crossing a band line
  // (cut through every face it crosses), or dropped (a grid or zoned row)
  const span = win.gable || win.y[1] <= F.y1 - 0.05 + 1e-6 ? [F] : straddle ? facesCrossed(faceAt, win.y[0], win.y[1]) : null;
  if (!span) return false;
  // the first opening listed wins where two would touch
  if (span.some(G => G.holes.some(h => h.t0 < t + w / 2 + 0.05 && t - w / 2 - 0.05 < h.t1 && h.y0 < win.y[1] + 0.05 && win.y[0] - 0.05 < h.y1))) return false;
  const o: OpenOpts = {depth: 0.18, frame: 'frame', sill: false, ...defaults, ...win.o};
  if (win.bay) registerBay(F, t, win, o);
  if (process.env.RETAIL_BAY_SURVEY && win.y[0] < 1.6 && win.y[1] - win.y[0] >= 1.5) surveyLog(F, t, win, o);
  opening(b, F, t, win.y[0], w, win.y[1] - win.y[0], o);
  // the faces above take the same hole (holedWall clips it to each face; no reveal where it runs on into the next face)
  for (const G of span.slice(1)) G.holes.push({...F.holes[F.holes.length - 1]});
  if (span.length > 1 && process.env.HAND_BLOCK_STRADDLE_LOG) console.log(`hand-block straddle: opening t ${t.toFixed(2)} w ${w.toFixed(2)} y ${win.y[0]}-${win.y[1]} across ${span.length} band faces (${span.map(G => `${G.y0.toFixed(2)}-${G.y1.toFixed(2)}`).join(" ")}, face len ${F.len.toFixed(2)}, at ${[0, 1].map(k => (F.f.origin[k] + F.f.tangent[k] * t).toFixed(2))}, n ${F.f.n.map(v => v.toFixed(3))})`);
  if (win.head) {
    const whole = win.head.whole ?? {t, w};
    if (win.head.oval) ovalHead(b, F, t, w, win.y, o.depth ?? 0.2, F.c, o.reveal ?? F.c, win.head.oval);
    else pointedHead(b, F, whole.t, whole.w, win.head.spring, win.y[1], o.depth ?? 0.2, F.c, o.reveal ?? F.c, win.head, [t - w / 2, t + w / 2]);
  }
  if (win.shutters) drawShutters(b, F, t, w, win.y, win.shutters);
  return true;
}
/** `RETAIL_BAY_SURVEY=1`: one JSON line per ground-floor opening cut (front tag, s, width, y, native ends and normal, whether
 *  it is a bay), read by scripts/retail-bays/survey.ts to tell which pand each shop window lies on. Off: nothing. */
function surveyLog(F: Face, t: number, win: Win, o: OpenOpts) {
  const a = at(F, t - win.w / 2, 0, 0), c = at(F, t + win.w / 2, 0, 0);
  console.log('RETAIL_BAY_SURVEY ' + JSON.stringify({front: BAY_FRONT, s: +win.s.toFixed(3), w: +win.w.toFixed(3), y: win.y, a: [a[0], a[2]], b: [c[0], c[2]],
    n: [F.f.n[0], F.f.n[1]], bay: !!win.bay, glass: null, cols: o.cols ?? null}));
}
/** Clamps an open retail bay's depth inside the shell (`o.depth` is set to the clamped depth) and records the cut. */
function registerBay(F: Face, t: number, win: Win, o: OpenOpts) {
  const bay = win.bay!, w = win.w, asked = o.depth ?? RETAIL_BAY_DEPTH_M;
  const a = at(F, t - w / 2, 0, 0), c = at(F, t + w / 2, 0, 0), A: P2 = [a[0], a[2]], B: P2 = [c[0], c[2]], n: P2 = [F.f.n[0], F.f.n[1]];
  const depth = clampBayDepth(A, B, n, win.y[0], win.y[1], asked, BAY_OBSTACLES.filter(ob => ob.owner !== bay));
  o.depth = depth;
  // the void's sides and back are obstacles to the bays cut after it (a corner shop's two fronts)
  const back = (p: P2): P2 => [p[0] - n[0] * depth, p[1] - n[1] * depth];
  for (const [p, q] of [[A, back(A)], [back(A), back(B)], [B, back(B)]] as [P2, P2][]) BAY_OBSTACLES.push({p, q, y0: win.y[0], y1: win.y[1], owner: bay});
  RETAIL_BAYS.push({
    front: BAY_FRONT, s: [win.s - w / 2, win.s + w / 2], a: A, b: B, n, y0: win.y[0], y1: win.y[1],
    depthM: +depth.toFixed(3), askedDepthM: asked, wallCol: F.c,
    ...(bay.paint ? {paint: bay.paint} : {}), ...(bay.storeys ? {storeys: bay.storeys} : {}),
    ...(bay.canopySoffitM !== undefined ? {canopySoffitM: bay.canopySoffitM} : {}),
    ...(bay.signs ? {signs: bay.signs} : {}),
    ...(bay.setbackM ? {setbackM: bay.setbackM} : {}), ...(bay.pavementM ? {pavementM: bay.pavementM} : {}),
    ...(bay.glass ? {glass: bay.glass} : {}), ...(bay.door === false ? {door: bay.door} : {}),
  });
}
/**
 * The two arcs of a pointed arch `w` wide springing at y = `spring` with its apex at `apex`, centred on t = 0, each centred on
 * the spring line (t = -c for the right arc, +c for the left); `grow` widens both radii (a ring's extrados). Returns the left
 * arc from its foot to the apex and the right arc from the apex to its foot, `seg` segments each. A rise under w/2 gives a
 * drop arch (centres inside the opposite half) and still meets in a point.
 */
export function pointedArc(w: number, spring: number, apex: number, seg = 6, grow = 0, segmental = false): {left: P2[]; right: P2[]} {
  if (segmental) return segmentalArc(w, spring, apex, seg, grow);
  const hw = w / 2, h = apex - spring, c = (h * h - hw * hw) / (2 * hw), R = hw + c + grow;
  const a0 = Math.acos(Math.max(-1, Math.min(1, -c / R)));
  const left: P2[] = Array.from({length: seg + 1}, (_, k) => { const a = Math.PI + (a0 - Math.PI) * k / seg; return [c + R * Math.cos(a), spring + R * Math.sin(a)]; });
  left[seg][0] = 0;
  return {left, right: left.map(([x, y]) => [-x, y] as P2).reverse()};
}
/**
 * The two halves of a segmental arch `w` wide springing at `spring` with its crown at `apex` (rise at most w/2): one centre on
 * the axis below the crown, radius (rise^2 + (w/2)^2) / (2 rise); `grow` widens the radius (a ring's extrados, its feet on the
 * spring line's normal through the centre). Same shape of result as `pointedArc`: the left half foot to crown, the right half
 * crown to foot; the halves meet level at the crown.
 */
export function segmentalArc(w: number, spring: number, apex: number, seg = 6, grow = 0): {left: P2[]; right: P2[]} {
  const hw = w / 2, h = Math.min(hw, Math.max(1e-3, apex - spring)), R = (h * h + hw * hw) / (2 * h), cy = spring + h - R, a0 = Math.atan2(spring - cy || 0, -hw); // a half-round's -0 would turn the arc over
  const left: P2[] = Array.from({length: seg + 1}, (_, k) => { const a = a0 + (Math.PI / 2 - a0) * k / seg; return [(R + grow) * Math.cos(a), cy + (R + grow) * Math.sin(a)]; });
  left[seg][0] = 0;
  return {left, right: left.map(([x, y]) => [-x, y] as P2).reverse()};
}
/**
 * The colours of a ring's `n` voussoirs, left foot to right foot: alternating from each foot towards the crown, `c` at the
 * feet, so the two halves mirror (an even `n` puts a pair of like blocks at the crown, a keystone pair).
 */
export function ringVoussoirColours<C>(n: number, c: C, alt: C): C[] {
  return Array.from({length: n}, (_, i) => (Math.min(i, n - 1 - i) % 2 === 0 ? c : alt));
}
/** Clips a convex polygon in frame coordinates (t, y, o) to t0 <= t <= t1 (Sutherland-Hodgman on t). */
export function clipToT(pts: [number, number, number][], t0: number, t1: number): [number, number, number][] {
  let out = pts;
  for (const [lim, keep] of [[t0, (t: number) => t >= t0 - 1e-9], [t1, (t: number) => t <= t1 + 1e-9]] as [number, (t: number) => boolean][]) {
    const next: [number, number, number][] = [];
    for (let i = 0; i < out.length; i++) {
      const a = out[i], c = out[(i + 1) % out.length], ia = keep(a[0]), ic = keep(c[0]);
      if (ia) next.push(a);
      if (ia !== ic) { const k = (lim - a[0]) / (c[0] - a[0]); next.push([lim, a[1] + (c[1] - a[1]) * k, a[2] + (c[2] - a[2]) * k]); }
    }
    out = next;
  }
  return out;
}
const addClipped = (b: BuildingTools, f: FR['f'], ps: {pts: [number, number, number][]}[], c: Col, clip?: [number, number]) =>
  addPolys(b, f, clip ? ps.map(p => ({pts: clipToT(p.pts, clip[0], clip[1])})).filter(p => p.pts.length >= 3) : ps, c);
/**
 * Closes a rectangular opening's top down to a pointed arch: wall-coloured spandrels in the wall plane, the arch's soffit
 * `depth` deep in the reveal colour, and an optional proud ring (`head.ring`) with its edges. The opening must already be cut
 * from `spring` to `apex`, `w` wide, centred at t. `clip`: draw only the part over t0..t1 (a piece of a split opening).
 */
export function pointedHead(b: BuildingTools, F: FR, t: number, w: number, spring: number, apex: number, depth: number, wall: Col, reveal: Col, head: PointedHead,
  clip?: [number, number]) {
  const seg = head.seg ?? 6, hw = w / 2, {left, right} = pointedArc(w, spring, apex, seg, 0, head.segmental);
  const addPolys = (bb: BuildingTools, f: FR['f'], ps: {pts: [number, number, number][]}[], c: Col) => addClipped(bb, f, ps, c, clip);
  const P = (q: P2, o: number): [number, number, number] => [t + q[0], q[1], o];
  const tris: {pts: [number, number, number][]}[] = [];
  for (const [arc, corner] of [[left, [-hw, apex]], [right, [hw, apex]]] as [P2[], P2][]) for (let i = 0; i < seg; i++) tris.push({pts: [P(corner, 0.002), P(arc[i], 0.002), P(arc[i + 1], 0.002)]});
  addPolys(b, F.f, tris, wall);
  const arch = [...left, ...right.slice(1)];
  /** the strip between o0 > o1 along `pts` (left to right), facing away from the arch's centres (`out`) or into them */
  const strip = (pts: P2[], o0: number, o1: number, out: boolean) => pts.slice(1).map((q, i) => {
    const a = pts[i], quad = [P(a, o0), P(q, o0), P(q, o1), P(a, o1)];
    return {pts: out ? quad : quad.reverse()};
  });
  addPolys(b, F.f, strip(arch, 0.002, -depth, false), reveal);
  if (head.sash) {
    const {c, w: fw = 0.07, fan = 0} = head.sash, o1 = -depth + Math.min(0.1, depth - 0.02), cy = Math.min(spring, apex - 0.1);
    const inner = arch.map(([x, y]): P2 => { const L = Math.hypot(x, y - cy) || 1; return [x * (1 - fw / L), cy + (y - cy) * (1 - fw / L)]; });
    addPolys(b, F.f, [...arch.slice(1).map((q, i) => ({pts: [P(inner[i], o1), P(inner[i + 1], o1), P(q, o1), P(arch[i], o1)]})), ...strip(inner, o1, -depth, false)], c);
    for (let k = 1; k <= (clip && (clip[0] > t || clip[1] <= t) ? 0 : fan); k++) {
      // a bar from the middle of the spring line to the frame, stopping at the arch
      const a = Math.PI * k / (fan + 1), d: P2 = [Math.cos(a), Math.sin(a)], n: P2 = [-d[1] * 0.02, d[0] * 0.02];
      let r = 0;
      for (let i = 0; i + 1 < inner.length; i++) { const e: P2 = [inner[i + 1][0] - inner[i][0], inner[i + 1][1] - inner[i][1]], q: P2 = [inner[i][0], inner[i][1] - spring], den = d[0] * e[1] - d[1] * e[0]; if (Math.abs(den) < 1e-9) continue; const m = (q[0] * e[1] - q[1] * e[0]) / den, v = (q[0] * d[1] - q[1] * d[0]) / den; if (m > 0 && v >= -1e-6 && v <= 1 + 1e-6) r = Math.max(r, m); }
      if (r < 0.1) continue;
      const bar: P2[] = [[n[0], spring + n[1]], [-n[0], spring - n[1]], [d[0] * r - n[0], spring + d[1] * r - n[1]], [d[0] * r + n[0], spring + d[1] * r + n[1]]];
      poly(b, F.f, t, 0, bar, 0.07, c, -depth);
    }
  }
  if (head.ring) {
    const {th, out, c} = head.ring, ext = pointedArc(w, spring, apex, seg, th, head.segmental), extA = [...ext.left, ...ext.right.slice(1)], fr: {pts: [number, number, number][]}[] = [];
    for (let i = 0; i + 1 < arch.length; i++) fr.push({pts: [P(arch[i], out), P(arch[i + 1], out), P(extA[i + 1], out), P(extA[i], out)]});
    const footL: P2[] = [extA[0], arch[0]], footR: P2[] = [arch[arch.length - 1], extA[extA.length - 1]];
    if (head.ring.alt) {
      const cols = ringVoussoirColours(fr.length, c, head.ring.alt);
      addPolys(b, F.f, fr.filter((_, i) => cols[i] === head.ring!.alt), head.ring.alt);
      addPolys(b, F.f, [...fr.filter((_, i) => cols[i] !== head.ring!.alt), ...strip(extA, out, 0, true), ...strip(arch, out, 0.002, false),
        ...strip(footL, out, 0, false), ...strip(footR, out, 0, false)], c);
    } else addPolys(b, F.f, [...fr, ...strip(extA, out, 0, true), ...strip(arch, out, 0.002, false), ...strip(footL, out, 0, false), ...strip(footR, out, 0, false)], c);
  }
}
/** Closes a rectangular opening down to the ellipse that fills it, with its soffit, a frame round the glass and a surround (`PointedHead.oval`). */
export function ovalHead(b: BuildingTools, F: FR, t: number, w: number, y: [number, number], depth: number, wall: Col, reveal: Col, o: NonNullable<PointedHead['oval']>, n = 20) {
  const cy = (y[0] + y[1]) / 2, hh = (y[1] - y[0]) / 2, hw = w / 2;
  const ell = (g: number): P2[] => Array.from({length: n}, (_, i) => { const a = 2 * Math.PI * i / n; return [(hw + g) * Math.cos(a), cy + (hh + g) * Math.sin(a)]; });
  const E = ell(0), P = (q: P2, d: number): [number, number, number] => [t + q[0], q[1], d];
  addPolys(b, F.f, E.map((q, i) => { const r = E[(i + 1) % n], c: P2 = [Math.sign(q[0] + r[0]) * hw, cy + Math.sign(q[1] + r[1] - 2 * cy) * hh]; return {pts: [P(c, 0.002), P(r, 0.002), P(q, 0.002)]}; }), wall);
  addPolys(b, F.f, E.map((q, i) => { const r = E[(i + 1) % n]; return {pts: [P(q, -depth), P(r, -depth), P(r, 0.002), P(q, 0.002)]}; }), reveal);
  poly(b, F.f, t, 0, E, 0.1, o.frame, -depth, [ell(-0.06)]);
  if (o.ring) poly(b, F.f, t, 0, ell(o.ring), 0.08, o.ringC ?? o.frame, -0.03, [ell(0.005)]);
}
/**
 * An elongated hexagon W wide and H tall, centred, its pointed ends tapering over H/2 (Van Epen's landing lights in the
 * Diamantbuurt, lane blocks-epen-diamant-20261206): six (x, y) points counter-clockwise from the left point. A hexagon
 * narrower than H comes back as a diamond (the tapers meet).
 */
export function hexOutline(W: number, H: number): [number, number][] {
  const t = Math.min(H / 2, W / 2), hw = W / 2, hh = H / 2;
  return [[-hw, 0], [-hw + t, -hh], [hw - t, -hh], [hw, 0], [hw - t, hh], [-hw + t, hh]];
}
/**
 * An upright hexagon W wide and H tall with chevron ends `c` deep (lane blocks-gulden-pijp-20261207, Gulden & Geldmaker's
 * stair lights, the register's "kepervormige onder- en bovenzijde"; crop
 * w01-258: 0.6 x 1.25 m, chevrons ~0.3 m): six (x, y) points counter-clockwise from the bottom point. hexOutline tapers over
 * H/2 and turns a narrow light into a diamond.
 */
export function chevronOutline(W: number, H: number, c: number): [number, number][] {
  const w = W / 2, h = H / 2;
  return [[0, -h], [w, -h + c], [w, h - c], [0, h], [-w, h - c], [-w, -h + c]];
}

/**
 * A long flat-roofed dormer on a pitched roof (lane blocks-gulden-aurikel-20261207, the boarded dormer strips of Gulden &
 * Geldmaker's Aurikelstraat houses): a front from t0 to t1 and y0 to y1 standing `out` m (negative: behind the wall plane) in
 * frame F, `lights` cut into it as set-in openings (`opening`: reveals, frames and bars inside), two cheeks running `depth` m
 * back into the roof, and a flat cap 12 cm thick overhanging the front by 12 cm and the cheeks by 8 cm. The front is a `face`:
 * the caller runs it between `resetFaces` and `flushFaces`. y0 should lie a little under the roof at the front and the roof at
 * `out - depth` above y1, so the open bottom and back are buried. `lights[].s` (centres) run along F like t0 / t1.
 * `cheek` (lane blocks-leliman-koekoeksplein-20261207, Leliman's cream dormer fronts between mint-green boarded cheeks): the
 * cheeks' colour; absent, the wall's, as before.
 */
export type StripDormer = {t0: number; t1: number; y0: number; y1: number; out: number; depth: number; wall: Col; cap: Col; lights: Win[]; cheek?: Col};
export function stripDormer(b: BuildingTools, F: FR, d: StripDormer) {
  const {t0, t1, y0, y1, out, depth} = d, oB = out - depth, oFr = out + 0.12, yt = y1 + 0.12, c0 = t0 - 0.08, c1 = t1 + 0.08;
  const fc = face(sub(F, t0, t1 - t0, out), y0, y1, d.wall);
  for (const w of d.lights) opening(b, fc, w.s - t0, w.y[0], w.w, w.y[1] - w.y[0], {sill: false, ...w.o});
  addPolys(b, F.f, [
    {pts: [[t0, y0, oB], [t0, y0, out], [t0, y1, out], [t0, y1, oB]]},
    {pts: [[t1, y0, out], [t1, y0, oB], [t1, y1, oB], [t1, y1, out]]},
  ], d.cheek ?? d.wall);
  addPolys(b, F.f, [
    {pts: [[c0, yt, oFr], [c1, yt, oFr], [c1, yt, oB], [c0, yt, oB]]},
    {pts: [[c0, y1, oFr], [c1, y1, oFr], [c1, yt, oFr], [c0, yt, oFr]]},
    {pts: [[c0, y1, out], [c1, y1, out], [c1, y1, oFr], [c0, y1, oFr]]},
    {pts: [[c0, y1, oB], [c0, y1, oFr], [c0, yt, oFr], [c0, yt, oB]]},
    {pts: [[c1, y1, oFr], [c1, y1, oB], [c1, yt, oB], [c1, yt, oFr]]},
  ], d.cap);
}

/** `band` closed at the back too (a box), so it leaves no open boundary loop for the GLB audit. */
export function boxBand(b: BuildingTools, F: FR, t0: number, t1: number, y0: number, y1: number, proj: number, c: Col) {
  band(b, F, t0, t1, y0, y1, proj, c);
  addPolys(b, F.f, [{pts: [[t1, y0, 0], [t0, y0, 0], [t0, y1, 0], [t1, y1, 0]]}], c);
}
/** `boxBand` cut into pieces of at most 12 m (long projecting bands: eaves, fascias, copings). */
export function longBand(b: BuildingTools, F: FR, t0: number, t1: number, y0: number, y1: number, proj: number, c: Col) {
  const n = Math.max(1, Math.ceil((t1 - t0) / 12)), step = (t1 - t0) / n;
  for (let k = 0; k < n; k++) boxBand(b, F, t0 + k * step, t0 + (k + 1) * step, y0, y1, proj, c);
}
/**
 * A canted oriel stack on the facet runs 3DBAG already gives it (its front and two cheeks are walls of their own): per storey a
 * stone zone round the window, the window nearly filling the facet so the zone reads as the corner piers, sill and lintel, and
 * field-coloured spandrels between the storeys; a proud ledge at each zone's head and foot carries the canted form round the
 * oriel. Lane gap-oriels-20261207 (Baanders' Rooseveltlaan oriels read as narrow windows between dark brick strips).
 */
export type OrielFacetStack = {
  /** The storeys' window heights, bottom up. */
  wins: [number, number][];
  /** Zone below and above each window (m). */
  pad: [number, number];
  /** The zone's colour (piers, sills, lintels) and the spandrels' colour. */
  zone: Col; field: Col;
  /** Bands under the first zone (e.g. a stone base to 2.75 m): a zone that starts inside the base extends it. */
  base?: [number, Col][];
  /** The zone left either side of a window: the corner piers (m). */
  pier: number;
  /** Ledges at each zone's head and foot: height, projection; a zone starting at a base band of its own colour has no foot ledge. */
  ledge?: {h: number; d: number};
};
/** The facet run's bands, bottom up, in the flats kit's [top, colour] form. */
export function orielFacetBands(st: OrielFacetStack): [number, Col][] {
  const out: [number, Col][] = (st.base ?? []).map(([y, c]) => [y, c]);
  for (const [y0, y1] of st.wins) {
    const z0 = y0 - st.pad[0], z1 = y1 + st.pad[1], last = out.at(-1);
    if (last && z0 <= last[0] + 1e-6) { if (last[1] === st.zone) last[0] = Math.max(last[0], z1); else out.push([z1, st.zone]); continue; }
    out.push([z0, st.field], [z1, st.zone]);
  }
  out.push([99, st.field]);
  return out;
}
/** The facet's windows: centred, `pier` short of each end, one per storey (`o(h)` gives each its sash). */
export function orielFacetWins(len: number, st: OrielFacetStack, o: (h: number) => OpenOpts): Win[] {
  const w = len - 2 * st.pier;
  if (w < 0.25) return [];
  return st.wins.map((y): Win => ({s: len / 2, w, y, o: o(y[1] - y[0])}));
}
/** The ledges round the facet at each zone's head and foot (none at a zone's foot inside the base). */
export function orielFacetLedges(b: BuildingTools, F: FR, st: OrielFacetStack) {
  if (!st.ledge) return;
  const {h, d} = st.ledge, baseTop = st.base?.at(-1)?.[0] ?? -1;
  for (const [y0, y1] of st.wins) {
    const z0 = y0 - st.pad[0], z1 = Math.max(y1 + st.pad[1], z0 <= baseTop ? baseTop : -1);
    if (z0 > baseTop + 1e-6) longBand(b, F, 0, F.len, z0 - h, z0, d, st.zone);
    longBand(b, F, 0, F.len, z1, z1 + h, d, st.zone);
  }
}
/** Proud-panel edges: side and top/bottom returns `proj` out in the panel colour, so a flush colour field reads as a panel. */
export function panelEdges(b: BuildingTools, F: FR, s0: number, s1: number, y0: number, y1: number, c: Col, proj = 0.3) {
  boxBand(b, F, s0, s0 + 0.18, y0 + 0.12, y1 - 0.12, proj, c);
  boxBand(b, F, s1 - 0.18, s1, y0 + 0.12, y1 - 0.12, proj, c);
  longBand(b, F, s0, s1, y1 - 0.12, y1, proj, c);
  longBand(b, F, s0, s1, y0, y0 + 0.12, proj, c);
}
/** Coping band on a rebuilt wall: its top lifted 5 cm over the 3DBAG roof line so it never z-fights the roof. */
const coping = (b: BuildingTools, w: WallInfo, c: Col) => { if (!w.stepped && w.yt - w.yb > 2) longBand(b, frOf(w), 0, w.len, w.yt - 0.2, w.yt + 0.05, 0.08, c); };

/** A cut opening a rider could walk through: foot under 1.8 m (a stoop's top), at least 1.9 m tall (a door, a portiek, a shop pui). */
export const isEntrance = (win: Pick<Win, 'y'>) => win.y[0] <= 1.8 && win.y[1] - win.y[0] >= 1.9;
/** A door at the top of a stoop: a narrow, tall opening on a door's own colour, its foot above `isEntrance`'s 1.8 m. */
export const isStoopDoor = (win: Pick<Win, 'y' | 'w' | 'o'>) => win.y[0] > 1.8 && win.y[0] <= 3.3 && win.y[1] - win.y[0] >= 1.9 && win.w <= 1.7 && ['dark', 'bronze', 'green'].includes(win.o?.back as string);
/** Front segments that got an entrance in this build (HAND_BLOCK_DOORLESS_LOG audit, lane model-fixes-20261212). */
const ENTERED = new Set<Seg>();
function frontWall(b: BuildingTools, w: WallInfo, F: Front, s0: number, o: BlockOpts) {
  BAY_FRONT = F.tag;
  for (const seg of F.segs) {
    const p0 = Math.max(0, seg.s[0] - s0), p1 = Math.min(w.len, seg.s[1] - s0);
    if (p1 - p0 < 0.05) continue;
    const faceAt = bandFaces(w, p0, p1, seg.bands);
    const lo = s0 + p0 + 0.08, hi = s0 + p1 - 0.08;
    for (const win of seg.wins) {
      // a pointed opening runs on across a wall piece's end (a portiek on a party line), its head split with it
      const runOn = !!(win.head || win.across), m = runOn ? 0.08 : 0;
      const a = Math.max(lo - m, win.s - win.w / 2), c = Math.min(hi + m, win.s + win.w / 2);
      if (c - a < Math.min(runOn ? 0.05 : 0.45, win.w * 0.6)) continue;
      const share = (c - a) / win.w, cols = win.o?.cols ? Math.max(1, Math.round(win.o.cols * share)) : undefined;
      const head = win.head && c - a < win.w - 1e-6 ? {head: {...win.head, whole: {t: win.s - s0 - p0, w: win.w}}} : {};
      // an opening split by a wall piece's end (an across gable's front takes a vertex under its ridge): the piece holding its
      // middle hangs both leaves at the whole opening's jambs, the other pieces none
      const split = win.shutters && c - a < win.w - 1e-6 ? {shutters: undefined} : {};
      const part = F.joinSplit !== false && c - a < win.w - 1e-6 ? {part: {ends: [a > win.s - win.w / 2 + 1e-6, c < win.s + win.w / 2 - 1e-6] as [boolean, boolean], t: win.s - s0 - p0, w: win.w}} : undefined;
      const made = cut(b, faceAt, (a + c) / 2 - s0 - p0, {...win, s: (a + c) / 2, w: c - a, o: {...win.o, ...(part ?? (cols ? {cols} : {}))}, ...head, ...split}, o.defaults ?? {}, F.bandCut !== false);
      if (made && (isEntrance(win) || isStoopDoor(win))) ENTERED.add(seg);
      if (win.shutters && 'shutters' in split && a <= win.s && win.s < c) drawShutters(b, faceAt(win.y[0] + 0.01), win.s - s0 - p0, win.w, win.y, win.shutters);
    }
  }
  const L = Math.hypot(F.b[0] - F.a[0], F.b[1] - F.a[1]);
  if (s0 < 0) bandFaces(w, 0, Math.min(w.len, -s0), F.segs[0].bands);
  if (s0 + w.len > L) bandFaces(w, Math.max(0, L - s0), w.len, F.segs[F.segs.length - 1].bands);
  if (!F.ownEdge) coping(b, w, o.ledge);
}

/** The block's options with another colour for the walls that would take `wall`, in the grid and in a zone's bands. */
function withWall(o: BlockOpts, colour: Col): BlockOpts {
  const zoned = o.zoned && ((g: WallGeom): Zone | null => {
    const z = o.zoned!(g);
    return z && {...z, bands: z.bands.map(([top, c]): [number, Col] => [top, c === o.wall ? colour : c])};
  });
  return {...o, wall: colour, wallFor: undefined, ...(zoned ? {zoned} : {})};
}

function gridWall(b: BuildingTools, w: WallInfo, o: BlockOpts, runCols?: RunCols) {
  const setback = w.yb > o.setbackAbove, storey = o.storey ?? 2.9, first = o.firstSill ?? 3.9;
  if (o.zoned && !o.plain?.({n: w.f.n, cx: w.cx, cz: w.cz, len: w.len, yb: w.yb, yt: w.yt})) {
    const zone = o.zoned({n: w.f.n, cx: w.cx, cz: w.cz, len: w.len, yb: w.yb, yt: w.yt});
    if (zone) { zonedWall(b, w, zone, o, runCols); return; }
  }
  const faceAt = bandFaces(w, 0, w.len, [[99, setback ? (o.setbackColour ?? o.wall) : (o.wallFor?.({n: w.f.n, cx: w.cx, cz: w.cz, len: w.len, yb: w.yb, yt: w.yt}) ?? o.wall)]]);
  if (w.len < 2.2) return;
  if (o.plain?.({n: w.f.n, cx: w.cx, cz: w.cz, len: w.len, yb: w.yb, yt: w.yt})) { coping(b, w, o.ledge); return; }
  const n = Math.max(1, Math.floor(w.len / 2.7)), pitch = w.len / n;
  const floors = setback ? [w.yb + 0.1] : [0.6, ...Array.from({length: 12}, (_, k) => first + storey * k)];
  // run grid: one fixed bay along the wall's plane run (the width as the per-piece grid would give at that bay)
  const bay = o.runGrid?.bay ?? 2.7, runW = Math.min(setback ? 2.0 : (o.gridWin ?? 1.5), bay - 0.6), ts = runCols?.(bay, runW);
  for (const f of floors) {
    const y0 = setback ? f + 1.0 : f < 1 ? 0.6 : f, y1 = setback ? Math.min(w.yt - 0.3, f + 2.5) : f < 1 ? 2.8 : f + 1.5;
    if (y1 - y0 < 0.8 || y1 > w.yt - 0.4 || y0 < w.yb + 0.1) continue;
    if (ts) { for (const c of ts) cut(b, faceAt, c.t, {s: 0, w: c.w, y: [y0, y1], o: shareCols({cols: setback ? 2 : 1}, c.share)}, o.gridDefaults ?? {}); continue; }
    for (let k = 0; k < n; k++) cut(b, faceAt, (k + 0.5) * pitch, {s: 0, w: Math.min(setback ? 2.0 : (o.gridWin ?? 1.5), pitch - 0.6), y: [y0, y1], o: {cols: setback ? 2 : 1}}, o.gridDefaults ?? {});
  }
  coping(b, w, o.ledge);
}

/** A wall in a `Zone` style: its bands, then each row's openings spaced evenly (the wall's own length over the pitch). */
function zonedWall(b: BuildingTools, w: WallInfo, z: Zone, o: BlockOpts, runCols?: RunCols) {
  const faceAt = bandFaces(w, 0, w.len, z.bands);
  BAY_FRONT = null;
  // a zoned wall's bay keeps its own s (along the wall piece) for the sidecar record; the cut itself is at t = x.s as before
  for (const x of z.wins ?? []) cut(b, faceAt, x.s, {...x, s: x.bay ? x.s : 0}, o.gridDefaults ?? {});
  for (const r of z.rows) {
    if (runCols) {
      // run grid: the row's pitch is the bay along the whole plane run
      const ow = r.gap !== undefined ? r.pitch - r.gap : Math.min(r.w ?? 1.2, r.pitch - 0.3);
      if (ow < 0.4) continue;
      runCols(r.pitch, ow).forEach((c, k) => cut(b, faceAt, c.t, {s: 0, w: c.w, y: r.y, o: shareCols(r.backs?.length ? {...r.o, back: r.backs[k % r.backs.length]} : r.o, c.share)}, o.gridDefaults ?? {}));
      continue;
    }
    const n = Math.max(1, Math.round(w.len / r.pitch)), p = w.len / n, ow = r.gap !== undefined ? p - r.gap : Math.min(r.w ?? 1.2, p - 0.3);
    if (ow < 0.4) continue;
    for (let k = 0; k < n; k++) cut(b, faceAt, (k + 0.5) * p, {s: 0, w: ow, y: r.y, o: r.backs?.length ? {...r.o, back: r.backs[k % r.backs.length]} : r.o}, o.gridDefaults ?? {});
  }
  z.extra?.(b, frOf(w), {n: w.f.n, cx: w.cx, cz: w.cz, len: w.len, yb: w.yb, yt: w.yt});
  coping(b, w, o.ledge);
}

/** The part of a vertical ring at or above height y (Sutherland-Hodgman against one horizontal plane). */
function clipAbove(ring: number[][], y: number): number[][] {
  const out: number[][] = [];
  for (let k = 0; k < ring.length; k++) {
    const p = ring[k], q = ring[(k + 1) % ring.length], pin = p[1] >= y - 1e-9, qin = q[1] >= y - 1e-9;
    if (pin) out.push(p);
    if (pin !== qin) { const t = (y - p[1]) / (q[1] - p[1]); out.push([p[0] + (q[0] - p[0]) * t, y, p[2] + (q[2] - p[2]) * t]); }
  }
  return out;
}

/**
 * A stepped wall's shell part above its rebuilt rectangle (`ring`, foot at `w.yt`), notched where `gable` openings of its
 * front run on up through the rectangle's top (lane mon-gable-cut-20261211): the shell gable-end triangle behind a bell or
 * neck gable is cut with the gable solid and the wall below, one opening. The notch points lie on the ring's foot edge and
 * its plane; the ring is unchanged when no gable opening reaches it.
 */
export function notchShellRing(ring: number[][], w: WallInfo, own: {F: Front; s0: number} | null | undefined): number[][] {
  const wins = (own?.F.segs ?? []).flatMap(g => g.wins).filter(x => x.gable && x.y[1] > w.yt + 0.01 && x.y[0] < w.yt);
  if (!wins.length || !own) return ring;
  const T0 = w.f.origin, tg = w.f.tangent;
  const tOf = (p: number[]) => (p[0] - T0[0]) * tg[0] + (p[2] - T0[1]) * tg[1];
  const flat = ring.map((p): P2 => [tOf(p), p[1]]), back = new Map(flat.map((q, k) => [q, ring[k]]));
  const ops: GableOpening[] = wins.map(x => ({s: x.s - own.s0, w: x.w, y: x.y}));
  const cut = cutGable(flat, ops).outline;
  if (cut.length === flat.length) return ring;
  const foot = Math.min(...flat.map(q => q[1]));
  // a new point: on the foot edge whose t span holds it, at its own height
  const edges = flat.map((a, k) => [a, flat[(k + 1) % flat.length]]).filter(([a, c]) => Math.abs(a[1] - foot) < 1e-6 && Math.abs(c[1] - foot) < 1e-6);
  return cut.map(q => {
    const known = back.get(q);
    if (known) return known;
    const [a, c] = edges.find(([a, c]) => Math.min(a[0], c[0]) - 1e-6 <= q[0] && q[0] <= Math.max(a[0], c[0]) + 1e-6) ?? edges[0];
    const A = back.get(a)!, C = back.get(c)!, k = (q[0] - a[0]) / (c[0] - a[0] || 1);
    return [A[0] + (C[0] - A[0]) * k, q[1], A[2] + (C[2] - A[2]) * k];
  });
}

/**
 * A front whose a and b run against its walls. Seen from the street the walls run left to right (a front's `s` does too),
 * so its ends are swapped and its `s` kept. Two blocks (Kloveniersburgwal 29-39, Bloemgracht 63-87) had all their 23 fronts
 * this way round: the wall started at `s` = its own length, so the kit dropped every window and door past its end unsaid.
 */
export function turnedFront(F: Front): Front {
  // a wall's own direction is (n.z, -n.x): wallInfo
  return (F.b[0] - F.a[0]) * F.n[1] - (F.b[1] - F.a[1]) * F.n[0] < 0 ? {...F, a: F.b, b: F.a} : F;
}
/**
 * The colour of a building's own front for each of its side walls (`BlockOpts.sidesFollowFront`), by surface index. Starts at
 * the building's measured front walls and walks along its walls from corner to corner; a wall that looks away from the front
 * (a rear wall) is left out and ends the walk. The front's colour is the one its bands have at 6 m, by length.
 */
export function sideColours(infos: (WallInfo | null)[], owner: Map<number, {F: Front; s0: number} | null>, pandOf: number[]): Map<number, Col> {
  const byPand = new Map<number, WallInfo[]>(), out = new Map<number, Col>();
  for (const w of infos) if (w) { const l = byPand.get(pandOf[w.i]) ?? []; l.push(w); byPand.set(pandOf[w.i], l); }
  const ends = (w: WallInfo): P2[] => { const {origin: o, tangent: t} = w.f; return [[o[0], o[1]], [o[0] + t[0] * w.len, o[1] + t[1] * w.len]]; };
  const touch = (a: WallInfo, c: WallInfo) => a.yb < c.yt && c.yb < a.yt && ends(a).some(p => ends(c).some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.25));
  for (const walls of byPand.values()) {
    const lengths = new Map<Col, number>(), fronts = walls.filter(w => owner.get(w.i));
    for (const w of fronts) {
      const {F, s0} = owner.get(w.i)!;
      for (const seg of F.segs) {
        const l = Math.min(w.len, seg.s[1] - s0) - Math.max(0, seg.s[0] - s0);
        if (l < 0.5) continue;
        const y = Math.min(6, w.yt - 1), c = (seg.bands.find(q => y < q[0]) ?? seg.bands[seg.bands.length - 1])[1];
        lengths.set(c, (lengths.get(c) ?? 0) + l);
      }
    }
    const colour = [...lengths].sort((a, c) => c[1] - a[1])[0]?.[0];
    if (!colour) continue;
    const seen = new Set(fronts.map(w => w.i)), queue = fronts.map(w => ({w, n: owner.get(w.i)!.F.n}));
    for (let q = queue.shift(); q; q = queue.shift()) for (const w of walls) {
      if (seen.has(w.i) || owner.get(w.i) || !touch(q.w, w)) continue;
      if (w.f.n[0] * q.n[0] + w.f.n[1] * q.n[1] < -0.5) continue;
      seen.add(w.i); out.set(w.i, colour); queue.push({w, n: q.n});
    }
  }
  return out;
}

export function buildHandBlock(b: BuildingTools, o: BlockOpts) {
  const fronts = o.fronts.map(turnedFront);
  const raw = o.src.surfaces.map((s, i) => {
    const w = s.type === 'WallSurface' ? wallInfo(o.src, s, i) : null;
    // a measured front's wall that is no rectangle and no step was left as blank shell, its openings dropped
    return w && !w.rect && w.stepTop === undefined && frontOf(fronts, w) ? wallInfo(o.src, s, i, true) : w;
  });
  // stepped walls: the shell keeps only the ring above the lowest top; the rectangle below is rebuilt (and, under a gable
  // opening running on through its top, notched: notchShellRing)
  const surfaces = o.src.surfaces.map((s, i) => {
    const w = raw[i];
    if (w?.stepTop === undefined) return s;
    const up = clipAbove(s.rings[0], w.stepTop), stepped = {...w, yt: w.stepTop};
    return {...s, rings: [notchShellRing(up, stepped, frontOf(fronts, stepped))]};
  });
  const src: Src = {...o.src, surfaces};
  BAY_OBSTACLES = wallObstacles(o.src.surfaces);
  const infos = raw.map(w => (w?.stepTop !== undefined ? {...w, yt: w.stepTop, rect: true, stepped: true} : w));
  const rebuilt = new Set(infos.filter((w): w is WallInfo => !!w && w.rect && w.len > 0.3).map(w => w.i));
  const drawnInShell = (i: number) => rebuilt.has(i) && infos[i]?.stepped !== true;
  const owner = new Map<number, {F: Front; s0: number} | null>(infos.filter((w): w is WallInfo => !!w).map(w => [w.i, frontOf(fronts, w)]));
  const sides = o.sidesFollowFront && o.src.surfacePand ? sideColours(infos, owner, o.src.surfacePand) : undefined;
  addShell(b, src as never, {
    wall: o.wall as string, roof: o.roof as string,
    skip: (_s, i) => drawnInShell(i),
    ...(o.roofFor ? {roofFor: (s: Surface) => o.roofFor!(s) as string} : {}),
    wallFor: (s, i) => {
      const own = o.shellWallFor?.(s);
      if (own !== undefined) return own as string;
      const w = infos[i], side = sides?.get(i);
      if (side !== undefined) return side as string;
      if (o.wallFor && w) return o.wallFor({n: w.f.n, cx: w.cx, cz: w.cz, len: w.len, yb: w.yb, yt: w.yt}) as string;
      const ow = owner.get(i);
      return (ow ? ow.F.segs[0].bands[ow.F.segs[0].bands.length - 1][1] : o.wall) as string;
    },
  });
  resetFaces();
  const planes = new Map<Front, {sum: number; area: number}>();
  // run grid (opt-in): the walls drawn by gridWall, grouped into plane runs; plain walls take no windows and join no run
  let runColsOf: ((w: WallInfo) => RunCols) | undefined;
  if (o.runGrid) {
    const rg = o.runGrid, geom = (w: WallInfo) => ({n: w.f.n, cx: w.cx, cz: w.cz, len: w.len, yb: w.yb, yt: w.yt});
    const gridded = infos.filter((w): w is WallInfo => !!w && rebuilt.has(w.i) && !(owner.get(w.i) && w.yb < o.setbackAbove) && !o.plain?.(geom(w)));
    const cols = runGrid(gridded.map(w => ({id: w.i, n: w.f.n, origin: w.f.origin, tangent: w.f.tangent, len: w.len})),
      {run: rg.run, endClear: rg.endClear ?? 0.6, seamClear: rg.seamClear, minWidth: rg.minShare !== undefined ? width => width * rg.minShare! : undefined});
    runColsOf = w => (bay, width) => cols(w.i, bay, width);
  }
  for (const w of infos) {
    if (!w || !rebuilt.has(w.i)) continue;
    const ow = owner.get(w.i);
    if (ow && w.yb < o.setbackAbove) {
      frontWall(b, w, ow.F, ow.s0, o);
      const d = (w.cx - ow.F.a[0]) * ow.F.n[0] + (w.cz - ow.F.a[1]) * ow.F.n[1], area = w.len * (w.yt - w.yb), p = planes.get(ow.F) ?? {sum: 0, area: 0};
      planes.set(ow.F, {sum: p.sum + d * area, area: p.area + area});
    } else {
      const side = sides?.get(w.i);
      gridWall(b, w, side === undefined || side === o.wall ? o : withWall(o, side), runColsOf?.(w));
    }
  }
  flushFaces(b);
  for (const F of fronts) {
    const p = planes.get(F);
    if (!F.extra || !p) continue;
    const off = p.sum / p.area, L = Math.hypot(F.b[0] - F.a[0], F.b[1] - F.a[1]), u: P2 = [(F.b[0] - F.a[0]) / L, (F.b[1] - F.a[1]) / L];
    F.extra(b, {f: {origin: [F.a[0] + F.n[0] * off, F.a[1] + F.n[1] * off], tangent: u, n: F.n}, len: L});
  }
  // audit: a measured segment of 3 m or more with openings but no entrance cut (a house front with no door on this street)
  if (process.env.HAND_BLOCK_DOORLESS_LOG) for (const F of fronts) for (const seg of F.segs) {
    if (seg.s[1] - seg.s[0] >= 3 && seg.wins.length && !ENTERED.has(seg)) console.log(`hand-block doorless: front ${F.tag} s ${seg.s[0]}-${seg.s[1]} (${seg.wins.length} openings, none an entrance)`);
  }
  ENTERED.clear();
}

/**
 * The two halves 3DBAG cuts a street gable into at its apex, joined into one wall (lane blocks-walenkamp-tasman-20261207):
 * two coplanar wall quads sharing a vertical edge that is the higher edge of both (the apex), standing on one foot line on
 * opposite sides of it. Walenkamp's Tasmanstraat fronts carry one wide three-light window per storey under every gable,
 * centred on the apex: drawn on the halves, each window was cut in two with a thick bar down the middle. The pentagon is a
 * stepped wall to `wallInfo` (the rectangle to the eaves is rebuilt, the gable triangle stays shell). `pandOf` (one member
 * index per surface) loses the second half's entry. Surfaces that are not such a pair pass through unchanged.
 */
export function mergeGableHalves(surfs: Surface[], pandOf?: number[]): {surfaces: Surface[]; pands?: number[]; merged: number} {
  type E = {lo: number[]; hi: number[]};
  const vEdges = (r: number[][]): E[] | null => {
    if (r.length !== 4) return null;
    const out: E[] = [];
    for (let a = 0; a < 4; a++) for (let c = a + 1; c < 4; c++) {
      if (Math.hypot(r[a][0] - r[c][0], r[a][2] - r[c][2]) > 0.01) continue;
      out.push(r[a][1] < r[c][1] ? {lo: r[a], hi: r[c]} : {lo: r[c], hi: r[a]});
    }
    return out.length === 2 ? out : null;
  };
  const newell = (r: number[][]) => {
    let nx = 0, nz = 0;
    for (let k = 0; k < r.length; k++) { const a = r[k], c = r[(k + 1) % r.length]; nx += (a[1] - c[1]) * (a[2] + c[2]); nz += (a[0] - c[0]) * (a[1] + c[1]); }
    return [nx, nz];
  };
  const list = surfs.slice(), pands = pandOf?.slice();
  let merged = 0, again = true;
  while (again) {
    again = false;
    outer: for (let p = 0; p < list.length; p++) {
      if (list[p].type !== 'WallSurface') continue;
      const eA = vEdges(list[p].rings[0]);
      if (!eA) continue;
      for (let q = p + 1; q < list.length; q++) {
        if (list[q].type !== 'WallSurface') continue;
        const eB = vEdges(list[q].rings[0]);
        if (!eB) continue;
        for (const [ka, ea] of eA.entries()) for (const [kb, eb] of eB.entries()) {
          if (Math.hypot(ea.lo[0] - eb.lo[0], ea.lo[2] - eb.lo[2]) > 0.03 || Math.abs(ea.lo[1] - eb.lo[1]) > 0.25 || Math.abs(ea.hi[1] - eb.hi[1]) > 0.05) continue;
          const fa = eA[1 - ka], fb = eB[1 - kb];
          if (ea.hi[1] < fa.hi[1] + 0.5 || eb.hi[1] < fb.hi[1] + 0.5) continue;
          const L = Math.hypot(fb.lo[0] - fa.lo[0], fb.lo[2] - fa.lo[2]);
          if (L < 0.5) continue;
          const u = ((ea.lo[0] - fa.lo[0]) * (fb.lo[0] - fa.lo[0]) + (ea.lo[2] - fa.lo[2]) * (fb.lo[2] - fa.lo[2])) / (L * L);
          const off = Math.abs((ea.lo[0] - fa.lo[0]) * (fb.lo[2] - fa.lo[2]) - (ea.lo[2] - fa.lo[2]) * (fb.lo[0] - fa.lo[0])) / L;
          if (u <= 0.05 || u >= 0.95 || off > 0.03) continue;
          let ring = [fa.lo, fa.hi, ea.hi, fb.hi, fb.lo].map(v => v.slice());
          const [ax, az] = newell(list[p].rings[0]), [rx, rz] = newell(ring);
          if (ax * rx + az * rz < 0) ring = ring.reverse();
          list[p] = {type: 'WallSurface', rings: [ring]} as Surface;
          list.splice(q, 1);
          pands?.splice(q, 1);
          merged++; again = true;
          break outer;
        }
      }
    }
  }
  return {surfaces: list, ...(pands ? {pands} : {}), merged};
}

/** A run of a street front whose wall tops are square at `top` (m): a cornice or parapet line, `s0..s1` along the front.
 * `lift`: the roof's front-edge vertices in the run are raised to `top` as well as lowered (the roof starts behind the parapet
 * at its top, so a 3DBAG eave lower than the top storey's windows no longer crosses them). */
/**
 * One run of a squared front: s0..s1 along the line, the level top; `lift` also raises roof corners on the line to it;
 * `keepRoof` leaves the roof alone (a neck gable's saddle roof keeps its ridge: the gable solids drawn over the shoulder
 * line close the front, and pulling the ridge end down to the shoulder made a pyramid of every roof).
 */
export type FrontTop = {s0: number; s1: number; top: number; lift?: boolean; keepRoof?: boolean};
/**
 * Square the tops of the shell's walls on a street front (lane rereview-ens-b-20261209). 3DBAG draws a canal house under a
 * saddle roof whose ridge runs back from the street as a triangle-topped front wall, but the photo's cornice (lijstgevel) or
 * gable shoulder is level: every wall piece lying on the front line `L` (every vertex within `tol` m of it) is cut at each
 * run's ends and redrawn there as a rectangle from its foot to the run's `top` (raised as a free-standing parapet where the
 * roof is lower, lowered where 3DBAG's gable rose higher); the roof vertices on the front line inside a run that stand above
 * its top come down to it, so no roof pokes through the parapet. Wall parts outside every run, walls off the line and the
 * other surfaces pass through unchanged and in order; with no runs the input is returned as is.
 */
export function squareFrontTops<S extends {type: string; rings: number[][][]}>(surfs: S[], L: {a: P2; b: P2}, runs: FrontTop[], tol = 0.35): S[] {
  if (!runs.length) return surfs;
  const len = Math.hypot(L.b[0] - L.a[0], L.b[1] - L.a[1]), u: P2 = [(L.b[0] - L.a[0]) / len, (L.b[1] - L.a[1]) / len];
  const sOf = (p: number[]) => (p[0] - L.a[0]) * u[0] + (p[2] - L.a[1]) * u[1];
  const oOf = (p: number[]) => (p[0] - L.a[0]) * -u[1] + (p[2] - L.a[1]) * u[0];
  const runAt = (s: number) => runs.find(r => s >= r.s0 - 1e-6 && s <= r.s1 + 1e-6);
  const newell = (r: number[][]) => {
    let nx = 0, nz = 0;
    for (let k = 0; k < r.length; k++) { const a = r[k], c = r[(k + 1) % r.length]; nx += (a[1] - c[1]) * (a[2] + c[2]); nz += (a[0] - c[0]) * (a[1] + c[1]); }
    return [nx, nz];
  };
  const clip = (r: number[][], f: (p: number[]) => number) => {
    const out: number[][] = [];
    for (let i = 0; i < r.length; i++) {
      const a = r[i], b = r[(i + 1) % r.length], da = f(a), db = f(b);
      if (da >= 0) out.push(a);
      if ((da >= 0) !== (db >= 0)) { const k = da / (da - db); out.push(a.map((v, j) => v + (b[j] - v) * k)); }
    }
    return out;
  };
  const out: S[] = [];
  for (const sf of surfs) {
    const r = sf.rings[0];
    if (sf.type === 'RoofSurface') {
      // a vertex on a run end belongs to the run the roof itself lies over (its ring's mean s), not to the neighbour's
      const mid = r.reduce((a, p) => a + sOf(p), 0) / r.length;
      const runOf = (p: number[]) => {
        if (Math.abs(oOf(p)) >= tol) return undefined;
        const near = runs.filter(q => sOf(p) >= q.s0 - 0.05 && sOf(p) <= q.s1 + 0.05);
        const run = near.find(q => mid >= q.s0 && mid <= q.s1) ?? runAt(sOf(p));
        return run?.keepRoof ? undefined : run;
      };
      const moved = (p: number[]) => { const run = runOf(p); return !!run && (p[1] > run.top || (!!run.lift && p[1] < run.top)); };
      out.push(r.some(moved) ? {...sf, rings: [r.map(p => (moved(p) ? [p[0], runOf(p)!.top, p[2]] : p)), ...sf.rings.slice(1)]} : sf);
      continue;
    }
    if (sf.type !== 'WallSurface' || sf.rings.length > 1 || !r.every(p => Math.abs(oOf(p)) < tol)) { out.push(sf); continue; }
    const ss = r.map(sOf), lo = Math.min(...ss), hi = Math.max(...ss);
    const hits = runs.filter(q => q.s1 > lo + 0.01 && q.s0 < hi - 0.01);
    if (!hits.length || hi - lo < 0.05) { out.push(sf); continue; }
    const [nx, nz] = newell(r), y0 = Math.min(...r.map(p => p[1]));
    const pt = (s: number): number[] => { const k = (s - lo) / (hi - lo), A = r[ss.indexOf(lo)], B = r[ss.indexOf(hi)]; return [A[0] + (B[0] - A[0]) * k, A[2] + (B[2] - A[2]) * k]; };
    // the parts outside every run keep their own outline
    const cuts = [lo, ...hits.flatMap(q => [Math.max(lo, q.s0), Math.min(hi, q.s1)]), hi];
    for (let k = 0; k + 1 < cuts.length; k += 2) {
      if (cuts[k + 1] - cuts[k] < 0.01) continue;
      const part = clip(clip(r, p => sOf(p) - cuts[k]), p => cuts[k + 1] - sOf(p));
      if (part.length >= 3) out.push({...sf, rings: [part]});
    }
    for (const q of hits) {
      const s0 = Math.max(lo, q.s0), s1 = Math.min(hi, q.s1), A = pt(s0), B = pt(s1);
      let ring = [[A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], q.top, B[1]], [A[0], q.top, A[1]]];
      const [mx, mz] = newell(ring);
      if (mx * nx + mz * nz < 0) ring = ring.reverse();
      out.push({...sf, rings: [ring]});
    }
  }
  return out;
}

/**
 * Lay a front's wall pieces on one plane. 3DBAG draws a terrace front as pieces a few centimetres in front of or behind each
 * other; a front's `extra` stands on their area-weighted mean plane, so a band or slab drawn on it lands exactly on a piece
 * standing proud by its depth and z-fights (amstel-127-135's Intercodam, 2026-12-09). Every vertex of every surface within
 * `tol` of the line a-b (in plan) and between s0 and s1 along it moves onto the line, so shared corners stay shared and the
 * shell stays closed; a surface left with no area (the short step wall between two pieces) is dropped. Other vertices and
 * surfaces are unchanged; with no span (s1 <= s0) the input is returned as is.
 */
export function flushFront<S extends {type: string; rings: number[][][]}>(surfs: S[], L: {a: P2; b: P2}, s0: number, s1: number, tol = 0.15): S[] {
  if (!(s1 > s0)) return surfs;
  const len = Math.hypot(L.b[0] - L.a[0], L.b[1] - L.a[1]), u: P2 = [(L.b[0] - L.a[0]) / len, (L.b[1] - L.a[1]) / len], n: P2 = [-u[1], u[0]];
  const move = (p: number[]): number[] => {
    const dx = p[0] - L.a[0], dz = p[2] - L.a[1], s = dx * u[0] + dz * u[1], d = dx * n[0] + dz * n[1];
    if (Math.abs(d) > tol || d === 0 || s < s0 - 1e-3 || s > s1 + 1e-3) return p;
    return [p[0] - d * n[0], p[1], p[2] - d * n[1], ...p.slice(3)];
  };
  const area = (r: number[][]) => {
    let x = 0, y = 0, z = 0;
    for (let k = 0; k < r.length; k++) { const a = r[k], c = r[(k + 1) % r.length]; x += (a[1] - c[1]) * (a[2] + c[2]); y += (a[2] - c[2]) * (a[0] + c[0]); z += (a[0] - c[0]) * (a[1] + c[1]); }
    return Math.hypot(x, y, z) / 2;
  };
  const out: S[] = [];
  for (const f of surfs) {
    let moved = false;
    const rings = f.rings.map(r => r.map(p => { const q = move(p); if (q !== p) moved = true; return q; }));
    if (!moved) { out.push(f); continue; }
    if (area(rings[0]) < 1e-3) continue;
    out.push({...f, rings});
  }
  return out;
}
