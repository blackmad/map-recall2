import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {poly, put, roofHeightAt, slab, type Frame} from './nearbar-kit';
import {addPolys, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, chevronOutline, longBand, roofSlope, type Front, type P2, type Seg, type Win, type Zone} from './hand-block-kit';
import {outerRuns, type Run, type Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {fitOn} from './gratama-haga-builder';
import {cantedBayOn} from './canted-bay-kit';
import {mansardShell} from './mansard-roof';
import {courtOf} from './epen-bertelman-builder';
import israelsSource from './lippits-israelskade-footprints.json';
import ruysdaelSource from './lippits-ruysdaelkade-footprints.json';
import hilligaertSource from './lippits-hilligaert-footprints.json';
import goghNoordSource from './lippits-vangogh-noord-footprints.json';
import goghZuidSource from './lippits-vangogh-zuid-footprints.json';

/**
 * M.J.E. Lippits and N.H.W. Scholte's housing complex between the Jozef Israëlskade (Amstelkanaal), the Ruysdaelkade, the Van
 * Hilligaertstraat and the Pienemanstraat, Amsterdam-Zuid (1922; ordekaart object 10727, orde 1, 128 BAG panden in
 * artifacts/blocks/candidates.json). An outer ring of four-storey portiek houses round one court, and inside it a C of
 * three-storey houses round the dead-end Vincent van Goghstraat, which opens onto the Pienemanstraat. Split per front on the
 * whole complex's frame (block-complex-prepare --complex --surface-pand --party=shell), the 52 court sheds left with the tiles:
 *  - lippits-israelskade: the kade front, Jozef Israëlskade 6-20, and the Pienemanstraat 68-86 corner (15 panden);
 *  - lippits-ruysdaelkade: Ruysdaelkade 255-271 and the chamfered Jozef Israëlskade 1-5 corner (14);
 *  - lippits-hilligaert: Van Hilligaertstraat 4-42 and Pienemanstraat 2-12 (21);
 *  - lippits-vangogh-noord / -zuid: the Vincent van Goghstraat's odd (11) and even (15) sides with their Pienemanstraat corners.
 * J. Stuyt's blocks east of the Pienemanstraat (stuyt-israels-builder.ts) are not touched.
 *
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0, 50 px/m) recording_2025-07-15_12-19-22 (brief crops
 * lippits-israelskade w02-185 _00739, w03-185 _00742, w10-183 _00731; lippits-ruysdaelkade w06-275, w12-275; lippits-hilligaert
 * w02-95; lippits-vangogh-noord w14-185), heights scaled to the 3DBAG eaves:
 *  - outer ring: red-brown brick, four storeys of white three-light windows 2.6 m wide (ground 1.0-2.7, then 3.95-5.65,
 *    7.0-8.7, 9.9-11.65 m), a band of darker patterned brick under a deep white eaves box at 12.6 m, an anthracite pantile roof
 *    with flat white roof boxes over the window pairs;
 *  - the portiek, every second pand seam (the houses mirrored in pairs; 3DBAG draws it as a shallow V on the front): a double
 *    brick stair rising from both sides to a platform at 2.75 m with a brick parapet, two dark green doors under the platform, a pair of canted oriels side by side on corbels from 5.8 m to the eaves over it, an upright hexagonal
 *    stair light under each oriel;
 *  - inner street: three storeys (ground 1.15-2.75, 4.1-5.7, 7.05-8.75 m) under the white eaves at 9.6 m and a pitched pantile
 *    roof with white dormers; the stair risalits rise a storey higher, hexagonal lights at the half landings.
 * Not modelled: the upper door on the platform (it stands in the apex of 3DBAG's V, where no one wall can host it), the dentil pattern (a flat dark band), the iron hoist rods of the roof boxes, the parapet's square holes,
 * downpipes, house numbers, letterboxes, ivy, the court sides (no public view: a plain grid).
 */
const C = {brick: 'brick', band: 'greyBrick', concrete: 'concrete', frame: 'frame', door: 'dark', eaves: 'stone', roof: 'slate', flat: 'blue', glass: 'glass'} as const satisfies Record<string, Col>;
const WIN = (o: Partial<OpenOpts>): OpenOpts => ({depth: 0.16, edge: 0.07, bar: 0.06, frame: C.frame, ...o});

type Style = {name: 'outer' | 'inner'; ground: [number, number]; rows: [number, number][]; eaves: number};
const OUTER: Style = {name: 'outer', ground: [1.0, 2.7], rows: [[3.95, 5.65], [7.0, 8.7], [9.9, 11.65]], eaves: 12.6};
const INNER: Style = {name: 'inner', ground: [1.15, 2.75], rows: [[4.1, 5.7], [7.05, 8.75]], eaves: 9.6};
/** The portiek group about its axis: platform, door heights, oriels. */
const PORCH = {platform: 2.75, parapet: 0.85, platW: 3.0, platD: 1.3, flight: [1.5, 3.9] as [number, number], oriel: {at: 0.85, base: 1.6, front: 0.9, out: 0.45, y0: 5.8}};
const WIDE = 2.6;

type Extra = (b: BuildingTools, F: FR) => void;
const unit = (r: Run): P2 => [(r.b[0] - r.a[0]) / r.len, (r.b[1] - r.a[1]) / r.len];
const dot = (a: P2, b: P2) => a[0] * b[0] + a[1] * b[1];

/**
 * The portiek axes: the apex of every shallow V on the front (two runs of 0.9-1.9 m meeting at a point, each turned 4-25 degrees
 * off the runs either side of the V, which are parallel), with the front's normal and tangent there.
 */
export function porchAxes(runs: Run[]): {p: P2; n: P2; t: P2}[] {
  const out: {p: P2; n: P2; t: P2}[] = [];
  const short = (r: Run) => r.len >= 0.9 && r.len <= 1.9;
  const near = (p: P2, q: P2) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.12;
  for (const L of runs) {
    if (!short(L)) continue;
    const R = runs.find(r => r !== L && short(r) && near(L.b, r.a));
    if (!R) continue;
    const before = runs.find(r => r !== L && r.len >= 2 && near(r.b, L.a)), after = runs.find(r => r !== R && r.len >= 2 && near(R.b, r.a));
    if (!before || !after || dot(before.n, after.n) < 0.995) continue;
    const dl = dot(L.n, before.n), dr = dot(R.n, before.n);
    if (dl > 0.9976 || dr > 0.9976 || dl < 0.9 || dr < 0.9) continue;
    out.push({p: L.b, n: before.n, t: unit(before)});
  }
  return out;
}

/**
 * Window axes along a flat run of `len` m: wide windows on a 3.5 m pitch centred in what is left once `clear0`/`clear1` m are
 * kept at the ends (a portiek's stair flight and oriel stand there); one centred window when only one fits; none under 2.9 m.
 */
export function slabAxes(len: number, clear0: number, clear1: number, pitch = 3.5, w = WIDE): number[] {
  const room = len - clear0 - clear1;
  if (room < w + 0.3) return [];
  const n = Math.max(1, Math.floor((room - w) / pitch) + 1), c = clear0 + room / 2;
  return Array.from({length: n}, (_, k) => c + (k - (n - 1) / 2) * pitch);
}

/** The upright hexagonal stair light: a set-in pane in a white hexagon frame 6 cm proud. */
function hexLight(wins: Win[], extras: Extra[], s: number, yc: number, W = 0.6, H = 0.8) {
  wins.push({s, w: 0.34, y: [yc - 0.24, yc + 0.24], o: {depth: 0.18, frame: C.frame, edge: 0, back: C.glass}});
  extras.push((b, F) => {
    const sh = new T.Shape(chevronOutline(W, H, 0.2).map(([x, y]) => new T.Vector2(x, y)));
    sh.holes.push(new T.Path([[-0.17, -0.24], [0.17, -0.24], [0.17, 0.24], [-0.17, 0.24]].map(([x, y]) => new T.Vector2(x, y)).reverse()));
    put(b, F.f, new T.ExtrudeGeometry(sh, {depth: 0.06, bevelEnabled: false}), s, yc, 0, C.frame);
  });
}

/** A flat white roof box (dakopbouw) over a window pair: front `out` behind the wall plane, cheeks and a flat cap back into the roof. */
function roofBox(b: BuildingTools, F: FR, src: Shell, t: number, w: number) {
  const o0 = -1.2, o1 = -3.4, at = (o: number) => [F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * o, F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * o];
  const yF = roofHeightAt(src.surfaces as never, at(o0)[0], at(o0)[1]), yB = roofHeightAt(src.surfaces as never, at(o1)[0], at(o1)[1]);
  if (yF === null || yB === null || yB - yF < 1.95) return;
  // only where the roof is one plane across the box's width (not over a hip, where its front ran through the next roof face)
  const hAt = (dt: number, o: number) => roofHeightAt(src.surfaces as never, F.f.origin[0] + F.f.tangent[0] * (t + dt) + F.f.n[0] * o, F.f.origin[1] + F.f.tangent[1] * (t + dt) + F.f.n[1] * o);
  for (const [o, y] of [[o0, yF], [o1, yB]] as const) for (const dt of [-w / 2 - 0.1, w / 2 + 0.1]) { const h = hAt(dt, o); if (h === null || Math.abs(h - y) > 0.2) return; }
  const y0 = yF - 0.2, y1 = yF + 1.6, t0 = t - w / 2, t1 = t + w / 2, g0 = t0 + 0.2, g1 = t1 - 0.2, gy0 = y0 + 0.4, gy1 = y1 - 0.2, oG = o0 - 0.08;
  addPolys(b, F.f, [
    {pts: [[t0, y0, o0], [t1, y0, o0], [t1, gy0, o0], [t0, gy0, o0]]},
    {pts: [[t0, gy0, o0], [g0, gy0, o0], [g0, gy1, o0], [t0, gy1, o0]]},
    {pts: [[g1, gy0, o0], [t1, gy0, o0], [t1, gy1, o0], [g1, gy1, o0]]},
    {pts: [[t0, gy1, o0], [t1, gy1, o0], [t1, y1, o0], [t0, y1, o0]]},
    {pts: [[t0, y0, o1], [t0, y0, o0], [t0, y1, o0], [t0, y1, o1]]},
    {pts: [[t1, y0, o0], [t1, y0, o1], [t1, y1, o1], [t1, y1, o0]]},
    {pts: [[t0 - 0.06, y1, o0 + 0.1], [t1 + 0.06, y1, o0 + 0.1], [t1 + 0.06, y1, o1], [t0 - 0.06, y1, o1]].map(p => [p[0], p[1] + 0.12, p[2]]) as [number, number, number][]},
    {pts: [[t0 - 0.06, y1, o0 + 0.1], [t1 + 0.06, y1, o0 + 0.1], [t1 + 0.06, y1 + 0.12, o0 + 0.1], [t0 - 0.06, y1 + 0.12, o0 + 0.1]]},
    {pts: [[g0, gy0, oG], [g0, gy0, o0], [g0, gy1, o0], [g0, gy1, oG]]},
    {pts: [[g1, gy0, o0], [g1, gy0, oG], [g1, gy1, oG], [g1, gy1, o0]]},
    {pts: [[g0, gy0, o0], [g0, gy0, oG], [g1, gy0, oG], [g1, gy0, o0]]},
    {pts: [[g0, gy1, oG], [g0, gy1, o0], [g1, gy1, o0], [g1, gy1, oG]]},
  ], C.eaves);
  addPolys(b, F.f, [{pts: [[g0, gy0, oG], [g1, gy0, oG], [g1, gy1, oG], [g0, gy1, oG]]}], C.glass);
  for (const x of [t - w / 6, t + w / 6]) slab(b, F.f, x, gy0, 0.06, gy1 - gy0, 0.05, C.eaves, oG - 0.0);
}

/** The portiek group drawn in the front frame at its axis (t = 0): platform, parapet, stair flights, oriels on corbels. */
function porchGroup(b: BuildingTools, f: Frame, st: Style) {
  const P = PORCH, top = P.platform;
  slab(b, f, 0, top - 0.3, P.platW, 0.3, P.platD, C.concrete);
  slab(b, f, 0, top, P.platW, P.parapet, 0.25, C.brick, P.platD - 0.25);
  for (const sg of [-1, 1]) {
    // the flight: a brick mass under its sloping parapet, from the pavement at the outer end to the platform
    const [a, c] = P.flight;
    poly(b, f, 0, 0, (sg > 0 ? [[a, 0], [c, 0], [c, P.parapet], [a, top + P.parapet]] : [[-c, 0], [-a, 0], [-a, top + P.parapet], [-c, P.parapet]]) as [number, number][], 1.35, C.brick, -0.25);
    slab(b, f, sg * (P.platW / 2 - 0.15), 0, 0.3, top - 0.3, P.platD, C.brick);
    // the light concrete coping along the flight's sloping parapet
    poly(b, f, 0, 0, (sg > 0 ? [[a, top + P.parapet], [c, P.parapet], [c, P.parapet + 0.1], [a, top + P.parapet + 0.1]] : [[-c, P.parapet], [-a, top + P.parapet], [-a, top + P.parapet + 0.1], [-c, P.parapet + 0.1]]) as [number, number][], 0.34, C.concrete, 0.8);
  }
  for (const sg of [-1, 1]) cantedBayOn(b, f, {plan: {t: sg * P.oriel.at, base: P.oriel.base, front: P.oriel.front, out: P.oriel.out}, body: [P.oriel.y0, st.eaves - 0.35],
    windows: st.rows.slice(1).map(([y0, y1]) => ({y0, y1, cols: 2, rows: 1, margin: 0.14, out: 0.02})),
    corbel: {y0: P.oriel.y0 - 0.45, foot: 0.3, colour: C.concrete}, colours: {wall: C.brick, trim: C.concrete, glass: C.glass, frame: C.frame}});
}

type Made = {F: Front; boxes: number[]};
function front(st: Style, i: number, e: Run, axes: number[], ends: [boolean, boolean], wideV = false): Made {
  const u = unit(e);
  const pieces = (e.pieces ?? []).map(([p, q, h]) => {
    const [s0, s1] = [p, q].map(v => (v[0] - e.a[0]) * u[0] + (v[1] - e.a[1]) * u[1]).sort((x, y) => x - y);
    return {p: s0, q: s1, h};
  }).filter(pc => pc.q - pc.p >= 0.3).sort((x, y) => x.p - y.p);
  const wins: Win[] = [], extras: Extra[] = [], boxes: number[] = [];
  const L = e.len, top = pieces.length ? Math.min(...pieces.map(pc => pc.h)) : st.eaves;
  const putWin = (s: number, w: number, y: [number, number], o: OpenOpts, slide = 0.4) => {
    const f = fitOn(pieces, s, w, slide);
    if (!f || y[1] > pieces[f.k].h - 0.3) return null;
    if (wins.some(o2 => Math.abs(o2.s - f.s) < (o2.w + w) / 2 + 0.05 && o2.y[0] < y[1] && o2.y[1] > y[0])) return null;
    wins.push({s: f.s, w, y, o});
    return f.s;
  };
  if ((L < 1.9 || (wideV && L < 2.6)) && axes.length) {
    // a half of a portiek's V: a ground door under the platform
    putWin(axes[0], 0.9, [0.05, 2.2], {depth: 0.25, edge: 0.07, frame: C.frame, back: C.door, bars: [1.75]}, 0.2);
    const hw: Win[] = [], he: Extra[] = [];
    hexLight(hw, he, axes[0], 4.95);
    if (putWin(hw[0].s, hw[0].w, hw[0].y, hw[0].o!, 0.15) !== null) extras.push(...he.map((x): Extra => (b, F) => x(b, F)));
  } else if (st.name === 'outer' && L >= 3) {
    const c0 = ends[0] ? PORCH.flight[1] - 1.3 : 0.5, c1 = ends[1] ? PORCH.flight[1] - 1.3 : 0.5;
    for (const s of slabAxes(L, c0, c1)) {
      const at = putWin(s, WIDE, st.ground, WIN({cols: 3}));
      for (const y of st.rows) putWin(s, WIDE, y, WIN({cols: 3, bars: [0.7 * (y[1] - y[0])]}));
      if (at !== null) boxes.push(at);
    }
  } else if (st.name === 'inner' && L >= 2.2) {
    // wide and narrow windows alternating on a 2.6 m half pitch (w14-185: 2.65 and 1.2 m)
    const n = Math.max(1, Math.round((L - 0.6) / 2.6));
    for (let k = 0; k < n; k++) {
      const s = (k + 0.5) * L / n, w = k % 2 === 0 && L / n >= 2.9 ? WIDE : 1.2;
      putWin(s, w, st.ground, WIN({cols: w > 2 ? 3 : 2}));
      for (const y of st.rows) putWin(s, w, y, WIN({cols: w > 2 ? 3 : 2, bars: [0.7 * (y[1] - y[0])]}));
      if (k % 2 === 0 && L >= 4 && s > 2.5 && s < L - 2.5 && top < 10.5) boxes.push(s);
    }
  } else if (L >= 1.4) {
    const s = L / 2;
    for (const y of [st.ground, ...st.rows]) putWin(s, Math.min(1.0, L - 0.4), y, WIN({cols: 1}));
  }
  // inner street: the 3DBAG walls stop at many heights (stair risalits, dormer cheeks, steps of 0.5-1.5 m between runs); a box on
  // each run's own top read as white crenellations in game (2026-12-07 frame). The eaves box goes on the main eaves line
  // (9.2-10.1 m) and the four-storey corners (12.2 m and up) only, and only on runs of 3 m and more: on the canted faces of the
  // stair bays (1.5-2.5 m) it stood as short white blocks along the street (2026-12-07 frame); the photos show plain brick there.
  const eavesHere = st.name === 'outer' || (((top >= 9.2 && top <= 10.1) || top >= 12.2) && L >= 3);
  if (eavesHere) extras.push((b, F) => {
    longBand(b, F, 0.02, L - 0.02, top - 0.75, top - 0.4, 0.1, C.band);  // the patterned brick band under the eaves (10 cm proud: at 5 cm it lay in the plane of a duplicate 3DBAG wall 5 cm ahead, Van Hilligaertstraat 4)
    longBand(b, F, 0.02, L - 0.02, top - 0.4, top + 0.04, 0.7, C.eaves);  // the deep white eaves box
  });
  const segs: Seg[] = [{s: [0, L], bands: [[99, C.brick]], wins}];
  return {F: {tag: `l${i + 1}`, a: e.a, b: e.b, n: e.n, ownEdge: true, segs, extra: (b, F) => extras.forEach(x => x(b, F))}, boxes};
}

/** Court sides (gardens and sheds, no public view): a plain grid on the style's storeys. */
const court = (st: Style, yt: number): Zone => ({
  bands: [[99, C.brick]],
  rows: [st.ground, ...st.rows].filter(y => y[1] < yt - 0.4).map(y => ({y, pitch: 3.0, w: 1.4, o: {depth: 0.16, frame: C.frame, edge: 0.06, cols: 2}})),
});

type Src = Shell & {complexRings: number[][][]; complexBagIds: string[]; bagId: string; extraBagIds: string[]};
function inRing(ring: number[][], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}
function segDist(x: number, z: number, a: number[], b: number[]) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
  return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
}

/** The outer ring's roof drawn whole (mansard-roof.ts): one eaves line, an anthracite slope 3.2 m deep up to a deck at 16.2 m (smoothed 2.5 m, so the court-side jogs do not raise hips). */
const OUTER_ROOF = {eaves: 12.6, top: 16.2, depth: 3.2, smooth: 2.5};

/**
 * Walls 3DBAG leaves out (shell frame x, y, z rings, by the part's first pand, with the member index): on lippits-vangogh-zuid
 * the 5.9 m side of Vincent van Goghstraat 12-14 (pand 0363100012073888) between its two corner columns, which the party drop
 * took for the wall against no. 16 though no. 16's outline stops short of it: a full-height open slit, 30.8 m round
 * (audit:glb holes). Closed with the wall the two columns bound.
 */
const MISSING_WALLS: Record<string, {pand: string; ring: number[][]}[]> = {
  [String((goghZuidSource as {bagId: string}).bagId)]: [{pand: '0363100012073888', ring: [[-15.56, -0.1, 20.78], [-15.04, -0.1, 14.9], [-15.04, 12.5, 14.9], [-15.56, 12.4, 20.78]]}],
};

/**
 * Door niches 3DBAG cuts full height into the kade front (by the part's first pand): at Jozef Israëlskade 7 (pand
 * 0363100012081378, 0.35 m deep at the seam with no. 6) and no. 9 (0363100012064284, 1 m deep with a slanted back). The
 * rectified crops (lippits-jiwest w01-185, lippits-jinegen w01-185) show a flat front there with the door pair at the
 * pavement and windows over it: the niche's ground-floor walls go, a wall closes its mouth on the front line and a cap
 * (removed with the other upper roofs) carries the mansard across it.
 */
type Niche = {pand: string; box: [number, number, number, number]; mouth: [P2, P2]; cap: P2[]};
const NICHES: Record<string, Niche[]> = {
  [String((israelsSource as {bagId: string}).bagId)]: [
    {pand: '0363100012081378', box: [-34.78, -33.65, 50.44, 50.94], mouth: [[-34.76, 50.83], [-33.671, 50.925]],
      cap: [[-34.76, 50.83], [-33.671, 50.925], [-33.67, 50.58], [-33.75, 50.58], [-34.73, 50.46], [-34.76, 50.46]]},
    {pand: '0363100012064284', box: [-13.66, -11.94, 51.72, 52.88], mouth: [[-13.64, 52.73], [-12.12, 52.86]],
      cap: [[-13.64, 52.73], [-12.12, 52.86], [-11.96, 52.56], [-12.99, 51.77], [-13.48, 51.74], [-13.64, 51.74]]},
  ],
};

function prepare(raw0: Src, st: Style): Shell {
  const ids = [raw0.bagId, ...raw0.extraBagIds], add = MISSING_WALLS[raw0.bagId] ?? [], niches = NICHES[raw0.bagId] ?? [];
  let raw: Src = add.length ? {...raw0, surfaces: [...raw0.surfaces, ...add.map(w => ({type: 'WallSurface', rings: [w.ring]}))] as never, surfacePand: [...raw0.surfacePand, ...add.map(w => ids.indexOf(w.pand))]} : raw0;
  if (niches.length) {
    const inNiche = (f: Shell['surfaces'][number]) => f.type === 'WallSurface' && Math.min(...f.rings[0].map(p => p[1])) < 1 &&
      niches.some(({box: [x0, x1, z0, z1]}) => f.rings[0].every(p => p[0] >= x0 && p[0] <= x1 && p[2] >= z0 && p[2] <= z1));
    const keep = raw.surfaces.map(f => !inNiche(f));
    const extra = niches.flatMap(({pand, mouth: [[ax, az], [bx, bz]], cap}) => [
      {s: {type: 'WallSurface', rings: [[[ax, 13, az], [ax, -0.05, az], [bx, -0.05, bz], [bx, 13, bz]]]}, p: ids.indexOf(pand)},
      {s: {type: 'RoofSurface', rings: [cap.map(([x, z]) => [x, 13, z])]}, p: ids.indexOf(pand)},
    ]);
    raw = {...raw, surfaces: [...raw.surfaces.filter((_, i) => keep[i]), ...extra.map(e => e.s)] as never, surfacePand: [...raw.surfacePand.filter((_, i) => keep[i]), ...extra.map(e => e.p)]};
  }
  const feet = raw.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const split = feet.map(f => splitSteppedWalls([f] as never)), pandOf = split.flatMap((l, i) => l.map(() => raw.surfacePand[i]));
  // Vincent van Goghstraat even side: 3DBAG leaves slits between panden up to 0.2 m wide (a 30.8 m open loop at 0.08 m), as on
  // kuipers-vlietstraat
  let surfaces = snapAcrossPands(split.flat() as never, pandOf, raw === (goghZuidSource as unknown) ? 0.22 : 0.08) as Shell['surfaces'], pands = pandOf;
  if (st.name === 'outer') {
    const own = new Set([raw.bagId, ...raw.extraBagIds]);
    const segs = raw.complexRings.filter((_, k) => !own.has(raw.complexBagIds[k])).flatMap(r => r.map((p, i) => [p, r[(i + 1) % r.length]]));
    const isSeam = (a: number[], b: number[]) => segs.some(([p, q]) => segDist(a[0], a[2], p, q) < 0.3 && segDist(b[0], b[2], p, q) < 0.3);
    const r = mansardShell(surfaces as never, pands, {...OUTER_ROOF, isSeam});
    surfaces = r.surfaces as never; pands = r.pands;
  }
  return {...raw, surfacePand: pands, surfaces: weldTJunctions(surfaces as never) as never, groundsNAP: undefined};
}

/**
 * Walls left plain (a native x, z point within 0.8 m of the wall, by the part's first pand): on lippits-vangogh-noord the west
 * end behind Vincent van Goghstraat 3, where two 3DBAG faces stand a few centimetres apart on two planes and the openings
 * gate reads the upper windows' frames as behind the wall. It faces the court garden (w01-185), not the street.
 */
const PLAIN_HOLDOUTS: Record<string, [number, number][]> = {[String((goghNoordSource as {bagId: string}).bagId)]: [[-7.8, -9.5], [-7.42, -7.07]]};

/**
 * A front drawn from an explicit layout read off its rectified crops, in place of the generic runs it spans (native x along the
 * BAG front line a -> b, west to east). `cols`: a window column at x, w wide, on the style's rows (0 the ground floor), `lights`
 * panes; `doors`: door leaves at the pavement; `hex`: stair lights on rows; `towers`: the raised stair tower (2.4 m) over x;
 * `risalit`: the stair risalit (pilaster block, pointed gable, canted stair bay on corbels over a through passage); `boxes`:
 * roof boxes over x.
 */
type Layout = {a: P2; b: P2; cols: {x: number; w: number; rows: number[]; lights?: number}[]; doors?: number[]; hex?: {x: number; rows: number[]}[];
  towers?: number[]; risalit?: {x0: number; x1: number; axis: number; passage: [number, number]}; boxes?: number[];
  /** positions are native z (`z`) or metres along the line from a (`s`) instead of native x */
  along?: 'z' | 's';
  /** gabled fronts and stair towers: w wide at position x, d deep, 0.3 m proud, a window `win` wide across the eaves line */
  gables?: {x: number; w: number; d: number; win: number}[]};
/**
 * Jozef Israëlskade 6-10 (lane follow-up 2026-12-07; rectified crops lippits-jisix w01-184 _00749, lippits-jiwest w01-185 _00747,
 * lippits-jinegen w01-185 _00745, lippits-jitien w02-185 _00743, measured on a 1 m grid). No. 6 and no. 9: three columns of
 * narrow sash windows (1.0, 1.2, 1.0 m) under a raised stair tower, the door pair at one end; nos. 7-8: two wings of wide
 * three-lights round the stair risalit over the passage to the court, a door pair and a column of hexagonal stair lights at
 * each outer end; no. 10: one wide three-light per storey under a roof box, then the portiek it shares with no. 11 (3DBAG
 * draws no V there: `axes`, on the BAG seam, 14 m from the next portiek like every other pair).
 */
const LAYOUTS: Record<string, {fronts: Layout[]; axes: {p: P2; n: P2; t: P2}[]}> = {
  [String((israelsSource as {bagId: string}).bagId)]: {
    fronts: [
      {a: [-41.47, 50.23], b: [-11.64, 52.91],
        cols: [
          {x: -40.29, w: 0.96, rows: [1, 2, 3]}, {x: -38.3, w: 1.18, rows: [0, 1, 2, 3]}, {x: -36.2, w: 0.97, rows: [0, 1, 2, 3]},
          {x: -31.12, w: WIDE, rows: [0, 1, 2, 3], lights: 3}, {x: -22.28, w: WIDE, rows: [0, 1, 2, 3], lights: 3},
          {x: -17.08, w: 0.98, rows: [0, 1, 2, 3]}, {x: -15.0, w: 1.2, rows: [1, 2, 3]}, {x: -14.95, w: 0.9, rows: [0]}, {x: -13.06, w: 0.96, rows: [1, 2, 3]},
        ],
        doors: [-40.45, -39.7, -34.31, -33.25, -20.0, -19.16, -13.22, -12.6],
        hex: [{x: -34.24, rows: [1, 2, 3]}, {x: -19.56, rows: [1, 2, 3]}],
        towers: [-38.31, -15.04],
        risalit: {x0: -29.32, x1: -24.06, axis: -26.66, passage: [-28.06, -25.36]}},
      {a: [-11.55, 51.91], b: [-7.06, 52.32], cols: [{x: -10.18, w: WIDE, rows: [0, 1, 2, 3], lights: 3}], boxes: [-10.0]},
    ],
    axes: [{p: [-4.77, 52.5], n: [-0.0909, 0.9959], t: [0.9959, 0.0909]}],
  },
  /**
   * Ruysdaelkade (positions in metres from each run's north end; rectified crops lippits-ruysdaelkade w13-275, w12-275,
   * w05-273, w06-275, w10-275, w07-231): the houses either side of the portieken carry one wide three-light per storey
   * under a roof box, no. 263's narrow stair column rises into a gabled tower, no. 265 has a narrow column over its door
   * pair, no. 269 is a tower house like Jozef Israëlskade 9, and the chamfered Jozef Israëlskade 1-5 corner is two gabled
   * fronts round a portiek. The portiek at the seam of nos. 257/259 (3DBAG's V halves 0.25 m apart, under porchAxes' 0.12 m)
   * and the corner's (3DBAG has none: one 14.35 m wall) are explicit axes, on the seams.
   */
  [String((ruysdaelSource as {bagId: string}).bagId)]: {
    fronts: [
      {a: [-66.64, -34.68], b: [-67.18, -29.10], along: 's', cols: [{x: 1.9, w: WIDE, rows: [0, 1, 2, 3], lights: 3}], boxes: [1.9]},
      {a: [-67.38, -26.45], b: [-67.89, -20.83], along: 's', cols: [{x: 4.17, w: WIDE, rows: [0, 1, 2, 3], lights: 3}], boxes: [4.17]},
      {a: [-68.53, -13.72], b: [-69.04, -8.14], along: 's', cols: [{x: 1.34, w: 1.0, rows: [0, 1, 2, 3]}, {x: 4.14, w: WIDE, rows: [0, 1, 2, 3], lights: 3}],
        gables: [{x: 1.39, w: 2.5, d: 1.4, win: 0.8}], boxes: [4.14]},
      {a: [-69.28, -5.49], b: [-69.98, 2.34], along: 's', cols: [{x: 2.84, w: WIDE, rows: [0, 1, 2, 3], lights: 3}, {x: 5.66, w: 0.94, rows: [1, 2, 3]}],
        doors: [5.19, 6.07], boxes: [2.84]},
      {a: [-71.41, 6.91], b: [-72.01, 13.65], along: 's',
        cols: [{x: 1.55, w: 0.94, rows: [0, 1, 2, 3]}, {x: 3.58, w: 1.2, rows: [1, 2, 3]}, {x: 3.63, w: 1.14, rows: [0]}, {x: 5.66, w: 0.96, rows: [1, 2, 3]}],
        doors: [5.2, 6.18], towers: [3.58]},
      {a: [-65.69, 30.01], b: [-56.5, 41.03], along: 's',
        cols: [{x: 1.9, w: WIDE, rows: [0, 1, 2, 3], lights: 3}, {x: 12.45, w: WIDE, rows: [0, 1, 2, 3], lights: 3}],
        doors: [6.47, 7.87], hex: [{x: 6.47, rows: [1]}, {x: 7.87, rows: [1]}],
        gables: [{x: 1.99, w: 3.86, d: 1.6, win: 1.7}, {x: 12.36, w: 3.86, d: 1.6, win: 1.7}]},
    ],
    axes: [{p: [-67.52, -27.9], n: [-0.9954, -0.0957], t: [-0.0957, 0.9954]}, {p: [-61.1, 35.52], n: [-0.768, 0.6405], t: [0.6405, 0.768]}],
  },
};
const lineOf = (L: Layout) => { const len = Math.hypot(L.b[0] - L.a[0], L.b[1] - L.a[1]), u: P2 = [(L.b[0] - L.a[0]) / len, (L.b[1] - L.a[1]) / len]; return {len, u, n: [-u[1], u[0]] as P2, s: L.along === 's' ? (x: number) => x : L.along === 'z' ? (z: number) => (z - L.a[1]) / u[1] : (x: number) => (x - L.a[0]) / u[0]}; };
/** A run the layout replaces: its middle within the layout's x span and 0.6 m of its line. */
function inSpan(L: Layout, e: Run) {
  const mx = (e.a[0] + e.b[0]) / 2, mz = (e.a[1] + e.b[1]) / 2, {n} = lineOf(L);
  if (L.along) { const {u, len} = lineOf(L), t = (mx - L.a[0]) * u[0] + (mz - L.a[1]) * u[1]; return t > -0.2 && t < len + 0.2 && Math.abs((mx - L.a[0]) * n[0] + (mz - L.a[1]) * n[1]) < 0.6; }
  return mx > L.a[0] - 0.2 && mx < L.b[0] + 0.2 && Math.abs((mx - L.a[0]) * n[0] + (mz - L.a[1]) * n[1]) < 0.6;
}

/** A box standing proud of the front with one set-in window (the raised stair tower), cap left to the caller. */
function lightBox(b: BuildingTools, F: FR, t: number, w: number, y0: number, y1: number, o0: number, o1: number, g: {w: number; y: [number, number]}) {
  const t0 = t - w / 2, t1 = t + w / 2, g0 = t - g.w / 2, g1 = t + g.w / 2, [gy0, gy1] = g.y, oG = o0 - 0.14;
  addPolys(b, F.f, [
    {pts: [[t0, y0, o0], [t1, y0, o0], [t1, gy0, o0], [t0, gy0, o0]]},
    {pts: [[t0, gy0, o0], [g0, gy0, o0], [g0, gy1, o0], [t0, gy1, o0]]},
    {pts: [[g1, gy0, o0], [t1, gy0, o0], [t1, gy1, o0], [g1, gy1, o0]]},
    {pts: [[t0, gy1, o0], [t1, gy1, o0], [t1, y1, o0], [t0, y1, o0]]},
    {pts: [[t0, y0, o1], [t0, y0, o0], [t0, y1, o0], [t0, y1, o1]]},
    {pts: [[t1, y0, o0], [t1, y0, o1], [t1, y1, o1], [t1, y1, o0]]},
  ], C.brick);
  addPolys(b, F.f, [
    {pts: [[g0, gy0, oG], [g0, gy0, o0], [g0, gy1, o0], [g0, gy1, oG]]},
    {pts: [[g1, gy0, o0], [g1, gy0, oG], [g1, gy1, oG], [g1, gy1, o0]]},
    {pts: [[g0, gy0, o0], [g0, gy0, oG], [g1, gy0, oG], [g1, gy0, o0]]},
    {pts: [[g0, gy1, oG], [g0, gy1, o0], [g1, gy1, o0], [g1, gy1, oG]]},
  ], C.frame);
  addPolys(b, F.f, [{pts: [[g0, gy0, oG], [g1, gy0, oG], [g1, gy1, oG], [g0, gy1, oG]]}], C.glass);
  slab(b, F.f, t, gy0 + 0.7 * (gy1 - gy0), g.w, 0.06, 0.05, C.frame, oG);
}

/** The explicit front: openings on the walls it owns, eaves gapped round towers and risalit, towers, risalit group. */
function layoutFront(st: Style, L: Layout): Made {
  const ln = lineOf(L), ys = [st.ground, ...st.rows], top = st.eaves, wins: Win[] = [], extras: Extra[] = [];
  for (const c of L.cols) for (const r of c.rows) {
    const y = ys[r], wide = (c.lights ?? 1) > 1;
    wins.push({s: ln.s(c.x), w: c.w, y, o: WIN({cols: c.lights ?? 1, bars: [0.7 * (y[1] - y[0])], ...(wide ? {} : {edge: 0.08})})});
  }
  for (const x of L.doors ?? []) wins.push({s: ln.s(x), w: 0.62, y: [0.05, 2.7], o: {depth: 0.25, edge: 0.07, frame: C.frame, back: C.door, bars: [2.05]}});
  for (const h of L.hex ?? []) for (const r of h.rows) hexLight(wins, extras, ln.s(h.x), (ys[r][0] + ys[r][1]) / 2);
  const gaps: [number, number][] = [...(L.towers ?? []).map(x => [ln.s(x) - 1.2, ln.s(x) + 1.2] as [number, number]), ...(L.gables ?? []).map(g => [ln.s(g.x) - g.w / 2, ln.s(g.x) + g.w / 2] as [number, number])];
  const R = L.risalit;
  if (R) {
    gaps.push([ln.s(R.x0), ln.s(R.x1)]);
    const [p0, p1] = R.passage.map(ln.s);
    wins.push({s: (p0 + p1) / 2, w: p1 - p0, y: [0.05, 3.3], o: {depth: 1.2, edge: 0.1, frame: C.concrete, back: C.flat}});
  }
  gaps.sort((g, h) => g[0] - h[0]);
  extras.push((b, F) => {
    // the band and eaves box between the gaps
    let s0 = 0.02;
    for (const [g0, g1] of [...gaps, [ln.len - 0.02, ln.len] as [number, number]]) {
      if (g0 - s0 > 0.1) { longBand(b, F, s0, g0, top - 0.75, top - 0.4, 0.1, C.band); longBand(b, F, s0, g0, top - 0.4, top + 0.04, 0.7, C.eaves); }
      s0 = g1;
    }
    // stair towers: 0.3 m proud, 2.2 m over the eaves, a sash window across the eaves line (in front of the roof), a concrete cap
    // gabled fronts and gabled stair towers: a proud brick front to 0.9 m over the eaves with its window, a brick gable on it
    for (const g of L.gables ?? []) {
      const s = ln.s(g.x);
      lightBox(b, F, s, g.w, top - 0.8, top + 0.9, 0.3, -g.d, {w: g.win, y: [top - 0.1, top + 0.8]});
      poly(b, F.f, s, top + 0.9, [[-g.w / 2, 0], [g.w / 2, 0], [0, 0.55 * g.w]], g.d + 0.3, C.brick, -g.d);
      for (const sg of [-1, 1]) poly(b, F.f, s, top + 0.9, (sg < 0 ? [[-g.w / 2 - 0.08, -0.04], [0, 0.55 * g.w - 0.04], [0, 0.55 * g.w + 0.12], [-g.w / 2 - 0.08, 0.12]] : [[0, 0.55 * g.w - 0.04], [g.w / 2 + 0.08, -0.04], [g.w / 2 + 0.08, 0.12], [0, 0.55 * g.w + 0.12]]) as [number, number][], g.d + 0.4, C.band, -g.d);
    }
    for (const x of L.towers ?? []) {
      const s = ln.s(x);
      lightBox(b, F, s, 2.4, top - 0.8, top + 2.2, 0.3, -1.4, {w: 0.84, y: [top - 0.2, top + 1.1]});
      slab(b, F.f, s, top + 2.17, 2.6, 0.18, 1.95, C.concrete, -1.5);
    }
    if (R) {
      const [r0, r1] = [R.x0, R.x1].map(ln.s), sm = (r0 + r1) / 2, sb = ln.s(R.axis), [p0, p1] = R.passage.map(ln.s);
      // the risalit's parapet block with white shoulder caps, the pointed gable with its white coping
      slab(b, F.f, sm, top - 0.8, r1 - r0, 1.6, 0.6, C.brick, -0.5);
      slab(b, F.f, sm, top + 0.78, r1 - r0 + 0.1, 0.12, 0.7, C.eaves, -0.55);
      poly(b, F.f, sb, top + 0.8, [[-1.45, 0], [1.45, 0], [0, 2.4]], 0.45, C.brick, -0.35);
      for (const sg of [-1, 1]) poly(b, F.f, sb, top + 0.8, (sg < 0 ? [[-1.55, -0.02], [0, 2.38], [0, 2.56], [-1.55, 0.16]] : [[0, 2.38], [1.55, -0.02], [1.55, 0.16], [0, 2.56]]) as [number, number][], 0.55, C.eaves, -0.4);
      // the passage's concrete surround: two jambs and a deep lintel
      slab(b, F.f, p0 - 0.2, 0, 0.4, 3.7, 0.12, C.concrete);
      slab(b, F.f, p1 + 0.2, 0, 0.4, 3.7, 0.12, C.concrete);
      slab(b, F.f, (p0 + p1) / 2, 3.3, p1 - p0 + 0.8, 0.55, 0.14, C.concrete);
      // the canted stair bay over the passage, its windows at the half landings, on a concrete corbel
      cantedBayOn(b, F.f, {plan: {t: sb, base: 2.0, front: 1.2, out: 0.5}, body: [4.3, top + 0.6],
        windows: [[4.65, 6.6], [7.85, 10.1], [10.95, 12.9]].map(([y0, y1]) => ({y0, y1, cols: 2, rows: 1, margin: 0.14, out: 0.02})),
        corbel: {y0: 3.85, foot: 0.3, colour: C.concrete}, colours: {wall: C.brick, trim: C.concrete, glass: C.glass, frame: C.frame}});
    }
  });
  const segs: Seg[] = [{s: [0, ln.len], bands: [[99, C.brick]], wins}];
  return {F: {tag: `x${L.a[0]}`, a: L.a, b: L.b, n: ln.n, ownEdge: true, segs, extra: (b, F) => extras.forEach(x => x(b, F))}, boxes: (L.boxes ?? []).map(ln.s)};
}

function build(b: BuildingTools, raw: Src, st: Style) {
  const holds = PLAIN_HOLDOUTS[raw.bagId] ?? [];
  const src = prepare(raw, st);
  const all = raw.complexRings, ownIds = new Set([raw.bagId, ...raw.extraBagIds]);
  const isCourt = courtOf(all);
  const inOther = (x: number, z: number) => all.some((r, k) => !ownIds.has(raw.complexBagIds[k]) && inRing(r, x, z));
  const runs = outerRuns({...src, nativeRings: all} as never, isCourt).filter(e => e.len >= 0.8 && !inOther((e.a[0] + e.b[0]) / 2 + e.n[0] * 0.3, (e.a[1] + e.b[1]) / 2 + e.n[1] * 0.3) && !holds.some(([hx, hz]) => segDist(hx, hz, e.a, e.b) < 0.8));
  const lay = LAYOUTS[raw.bagId], laid = (e: Run) => !!lay && lay.fronts.some(L => inSpan(L, e));
  const extraAxes = (lay?.axes ?? []).map(x => ({...x, extra: true}));
  const axes: {p: P2; n: P2; t: P2; extra?: boolean}[] = st.name === 'outer' ? [...porchAxes(runs).filter(a => !lay || !lay.fronts.some(L => a.p[0] > L.a[0] && a.p[0] < L.b[0])), ...extraAxes] : [];
  const near = (p: P2) => axes.some(a => Math.hypot(a.p[0] - p[0], a.p[1] - p[1]) < 1.6);
  const made = runs.map((e, i) => {
    const at = (a: {p: P2; extra?: boolean}, q: P2) => Math.hypot(a.p[0] - q[0], a.p[1] - q[1]) < (a.extra ? 0.4 : 0.15);
    const u = unit(e), mine = axes.filter(a => at(a, e.a) || at(a, e.b)), local = mine
      .map(a => { const s = (a.p[0] - e.a[0]) * u[0] + (a.p[1] - e.a[1]) * u[1]; return s < e.len / 2 ? Math.max(0.6, s + 0.7) : Math.min(e.len - 0.6, s - 0.7); });
    return front(st, i, e, local, [near(e.a), near(e.b)], mine.some(a => a.extra));
  }).filter((_, i) => !laid(runs[i]));
  const laidOut = (lay?.fronts ?? []).map(L => layoutFront(st, L));
  buildHandBlock(b, {
    src, fronts: [...laidOut.map(m => m.F), ...made.map(m => m.F)], wall: C.brick, roof: C.roof, ledge: C.brick, setbackAbove: 99, setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.06, frame: C.frame},
    roofFor: s => (roofSlope(s) < 0.1 ? C.flat : C.roof),
    // every wall no front owns (court sides, risalit cheeks, ends) takes the style's own storeys, never the kit's inferred grid
    zoned: w => (w.yt - w.yb > 5 && w.len > 3.0 && w.yb < 1 ? court(st, w.yt) : null),
    plain: w => w.yt - w.yb < 2.5 || w.len < 2.2 || holds.some(([hx, hz]) => segDist(hx, hz, [w.cx + w.n[1] * w.len / 2, w.cz - w.n[0] * w.len / 2], [w.cx - w.n[1] * w.len / 2, w.cz + w.n[0] * w.len / 2]) < 0.8) || inOther(w.cx + w.n[0] * 0.3, w.cz + w.n[1] * 0.3),
  });
  for (const a of axes) porchGroup(b, {origin: a.p, tangent: a.t, n: a.n}, st);
  [...laidOut, ...made].forEach(({F, boxes}) => {
    const L = Math.hypot(F.b[0] - F.a[0], F.b[1] - F.a[1]), u: P2 = [(F.b[0] - F.a[0]) / L, (F.b[1] - F.a[1]) / L];
    const FR: FR = {f: {origin: F.a, tangent: u, n: F.n}, len: L};
    for (const s of boxes) roofBox(b, FR, src, s, st.name === 'outer' ? 2.5 : 1.4);
  });
}

const part = (s: unknown) => s as Src;
export const buildLippitsIsraelskade = (_w: number, _d: number, b: BuildingTools) => build(b, part(israelsSource), OUTER);
export const buildLippitsRuysdaelkade = (_w: number, _d: number, b: BuildingTools) => build(b, part(ruysdaelSource), OUTER);
export const buildLippitsHilligaert = (_w: number, _d: number, b: BuildingTools) => build(b, part(hilligaertSource), OUTER);
export const buildLippitsVangoghNoord = (_w: number, _d: number, b: BuildingTools) => build(b, part(goghNoordSource), INNER);
export const buildLippitsVangoghZuid = (_w: number, _d: number, b: BuildingTools) => build(b, part(goghZuidSource), INNER);
