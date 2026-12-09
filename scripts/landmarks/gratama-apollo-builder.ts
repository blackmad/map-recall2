import type {BuildingTools} from './cultural-builders';
import {ledgeStrip, slab} from './nearbar-kit';
import {addPolys, flushFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {boxBand, buildHandBlock, chevronOutline, mergeGableHalves, roofSlope, wallInfo, type WallGeom, type Win, type Zone} from './hand-block-kit';
import type {Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {dropDoubledWalls} from './leliman-tugela-builder';
import apolloSource from './gratama-apollolaan-footprints.json';
import mozartSource from './gratama-mozartkade-footprints.json';
import apolloInv from './gratama-apollolaan-inventory.json';
import mozartInv from './gratama-mozartkade-inventory.json';

/**
 * J. Gratama's 1926 villa park on the Apollolaan and the Mozartkade (Apollobuurt, Plan Zuid; ordekaart object 10365, orde 1,
 * 42 BAG panden, one or more per house number): short rows, pairs and detached villas of two brick storeys under steep
 * pantile roofs, eaves about 6.4 m, ridges 11.5-13.5 m (3DBAG). Two models on the whole complex's frame
 * (block-complex-prepare --complex --surface-pand --party=shell --foot-to-ground):
 *  - gratama-apollolaan: Apollolaan 20-50 (even) and Stadionweg 2 (19 panden, the Apollolaan 48 garage row included);
 *  - gratama-mozartkade: Mozartkade 1-17 (23 panden, the garage rows by Mozartkade 12 and 15 included).
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/gratama-*-brief.md (50 px/m), heights
 * on gratama-apollolaan w02-231 (recording_2025-07-15_11-16-59_01719, Apollolaan 32-38) against 3DBAG's 6.4 m eaves:
 *  - one language on every front: dark purple-brown brick; ground windows of three lights under a band of small transom
 *    panes, white frames and a white lintel; a white sill course at 4.2 m; upper casements in pairs (1.4 m at a 2.42 m pitch)
 *    with small-paned top lights; a deep white boxed eaves at 6.4 m that runs round the rows' rounded corners;
 *  - over the eaves the steep pantile roof carries long white wall dormers with a dense row of small casements (3DBAG draws
 *    them as walls with their foot at the eaves; on the rounded three-storey corners they stand flush on the front);
 *  - bell gables at the row and villa ends: the brick gable under a broad white bargeboard, an elongated six-sided attic light;
 *  - one-storey garage rows under hipped pantile roofs: dark doors, each with a tall white diamond.
 * Walls with no panorama (the gardens) take the same storey style: the design is one language all round.
 */
const C = {brick: 'brick', sash: 'frame', white: 'concrete', door: 'green', tile: 'ochre', flat: 'slate', glass: 'glass', dark: 'dark'} as const satisfies Record<string, Col>;
type Src = Shell & {complexRings: number[][][]; bagId: string; extraBagIds: string[]; nativeRings: number[][][]};
type Surf = {type: string; rings: number[][][]};
type V3 = [number, number, number];

/** Heights (m over the pavement). */
const EAVES = 6.4, SILL = 4.2;
const Y = {g: [0.85, 2.8] as [number, number], u: [4.3, 5.9] as [number, number], u2: [7.0, 8.2] as [number, number]};
const WIN = (o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.15, edge: 0.07, bar: 0.05, frame: C.sash, ...o});
/** upper casement pair: two lights under a top light 0.45 m deep, three small panes in it (drawn as the transom bar) */
const UP = WIN({cols: 2, bars: [Y.u[1] - Y.u[0] - 0.45]});
const GROUND = WIN({cols: 3, bars: [Y.g[1] - Y.g[0] - 0.45]});
/** the wall dormers: a dense row of small casements */
const DORMER = WIN({depth: 0.1, edge: 0.05, cols: 1});

/** Wall pieces drawn plain (x, z in the complex frame), as Stuyt's PLAIN_HOLDOUTS: two 3DBAG pieces 0.1 m apart and partly
 * overlapping at Mozartkade 7 (a ground window on one stood behind the other: audit poke), and the short flush piece under the
 * Mozartkade 17 roof whose dormer row pierced 3DBAG's roof. */
const PLAIN_AT: Record<string, [number, number][]> = {'gratama-mozartkade': [[35.81, -2.85], [-61.98, -42.25]]};

/**
 * The front doors, read off the inventory's rectified crops (50 px/m; metres from the crop's left edge, lane gap-gap-r37-20261209).
 * `pair`: two mirrored doors either side of a party line under one white canopy (gratama-apollolaan w02-231: canopy 6.95-12.65,
 * doors 8.1-9.0 and 10.8-11.7 with side lights, a band of small transom panes over the canopy up to the 2.85 m window head);
 * snapped to the nearest pand seam within 1.6 m. `single`: one door with side lights under a short canopy (villa ends, corner
 * houses). The crop's line is placed from the inventory wall's centre, bearing and length (about 0.5 m off 3DBAG at worst).
 * Walls hidden by hedges and trees (apollolaan w03-231 left half, mozartkade w03-51, w08-52, w12-321) are not read.
 */
type DoorRead = {tag: string; at: number; kind: 'pair' | 'single'};
const DOORS: Record<string, DoorRead[]> = {
  'gratama-apollolaan': [
    {tag: 'w01-232', at: 9.5, kind: 'pair'}, {tag: 'w01-232', at: 24.1, kind: 'pair'},
    {tag: 'w02-231', at: 9.8, kind: 'pair'}, {tag: 'w02-231', at: 24.5, kind: 'pair'},
    {tag: 'w03-231', at: 11.6, kind: 'pair'}, {tag: 'w06-231', at: 7.0, kind: 'pair'},
    {tag: 'w11-51', at: 9.6, kind: 'single'}, {tag: 'w20-231', at: 5.1, kind: 'single'},
    {tag: 'w27-52', at: 1.0, kind: 'single'}, {tag: 'w36-322', at: 2.6, kind: 'single'},
  ],
  'gratama-mozartkade': [
    {tag: 'w01-17', at: 17.2, kind: 'pair'}, {tag: 'w02-51', at: 14.0, kind: 'pair'}, {tag: 'w04-17', at: 12.0, kind: 'single'},
    {tag: 'w05-17', at: 9.9, kind: 'pair'}, {tag: 'w13-321', at: 9.3, kind: 'pair'},
  ],
};
type InvWall = {tag: string; bearing: number; lengthM: number; centre: number[]};
const INV: Record<string, {walls: InvWall[]}> = {'gratama-apollolaan': apolloInv as never, 'gratama-mozartkade': mozartInv as never};
/** A door read as a point in the complex frame (x east, z south from the anchor) and the outward normal of its wall. */
type DoorPt = {x: number; z: number; n: [number, number]; kind: 'pair' | 'single'};
function doorPoints(id: string, anchor: number[]): DoorPt[] {
  const k = Math.cos(anchor[1] * Math.PI / 180);
  return (DOORS[id] ?? []).flatMap(d => {
    const w = INV[id].walls.find(v => v.tag === d.tag);
    if (!w) return [];
    // r: left to right for someone facing the wall (the kit's tangent, [n.z, -n.x])
    const B = w.bearing * Math.PI / 180, n: [number, number] = [Math.sin(B), -Math.cos(B)], r: [number, number] = [n[1], -n[0]];
    const cx = (w.centre[0] - anchor[0]) * 111320 * k, cz = -(w.centre[1] - anchor[1]) * 110574, s = d.at - w.lengthM / 2;
    return [{x: cx + r[0] * s, z: cz + r[1] * s, n, kind: d.kind}];
  });
}
/** Door group geometry along a wall (t from its start): door centre offsets and widths from the group axis. */
const PAIR_HALF = 2.55, SINGLE_HALF = 1.25;
const DOOR = (s: number): Win => ({s, w: 0.9, y: [0.05, 2.3], o: {depth: 0.2, edge: 0.07, back: C.door, frame: C.sash, bars: [1.6]}});
const SIDE = (s: number): Win => ({s, w: 0.3, y: [0.9, 2.3], o: WIN({cols: 1})});
const TRANSOM = (s: number, w: number): Win => ({s, w, y: [2.48, 2.8], o: WIN({cols: Math.max(2, Math.round(w / 0.3)), depth: 0.1})});
type Ground = {wins: Win[]; lintels: [number, number][]; canopies: [number, number][]};
/** The ground storey of a wall piece carrying read doors: the door groups, then a three-light window centred in each free
 * stretch (two where it holds two houses' windows, 5 m apart), white lintels over the windows and canopies over the doors. */
function groundWith(w: WallGeom, doors: DoorPt[], seams: [number, number][], blocked: (x: number, z: number) => boolean): Ground | null {
  const tan: [number, number] = [w.n[1], -w.n[0]], tOf = (x: number, z: number) => w.len / 2 + (x - w.cx) * tan[0] + (z - w.cz) * tan[1];
  const groups: {t: number; kind: 'pair' | 'single'}[] = [];
  for (const d of doors) {
    if (d.n[0] * w.n[0] + d.n[1] * w.n[1] < 0.9 || Math.abs((d.x - w.cx) * w.n[0] + (d.z - w.cz) * w.n[1]) > 1.5) continue;
    let p: [number, number] = [d.x, d.z];
    if (d.kind === 'pair') {
      const near = seams.map(q => ({q, dd: Math.hypot(q[0] - d.x, q[1] - d.z)})).filter(o => o.dd < 1.6).sort((a, c) => a.dd - c.dd)[0];
      if (near) p = near.q;
    }
    const t = tOf(p[0], p[1]), half = d.kind === 'pair' ? PAIR_HALF : SINGLE_HALF;
    if (t + half > 0.3 && t - half < w.len - 0.3) groups.push({t, kind: d.kind});
  }
  if (!groups.length) return null;
  const g: Ground = {wins: [], lintels: [], canopies: []};
  for (const {t, kind} of groups) {
    if (kind === 'single') {
      g.wins.push(DOOR(t), SIDE(t - 0.7), SIDE(t + 0.7), TRANSOM(t, 1.75));
      g.canopies.push([t - SINGLE_HALF, t + SINGLE_HALF]);
    } else {
      for (const sg of [-1, 1]) g.wins.push(DOOR(t + sg * 1.45), SIDE(t + sg * 0.75), SIDE(t + sg * 2.15), TRANSOM(t + sg * 1.45, 1.75));
      g.canopies.push([t - PAIR_HALF, t + PAIR_HALF]);
    }
  }
  // free stretches between the groups (0.45 m of brick kept to each group and wall end)
  const busy = groups.map(({t, kind}) => [t - (kind === 'pair' ? PAIR_HALF : SINGLE_HALF) - 0.45, t + (kind === 'pair' ? PAIR_HALF : SINGLE_HALF) + 0.45]).sort((a, c) => a[0] - c[0]);
  let from = 0.5;
  for (const [a, c] of [...busy, [w.len - 0.5, w.len + 1]]) {
    const span = a - from;
    if (span >= 1.4) {
      const n = Math.max(1, Math.round(span / 5.0)), p = span / n, ww = Math.min(3.3, p - 0.6);
      // a window the openings gate puts past its wall's silhouette is left out (mozartkade w04-17 beside the garage row, at
      // (-43.5, -45.1): the 3DBAG piece stands there to 8.8 m, the cause is not found; the photo has a 2.2 m window there)
      const free = (s: number) => !blocked(w.cx + tan[0] * (s - w.len / 2), w.cz + tan[1] * (s - w.len / 2));
      if (ww >= 0.9) for (let k = 0; k < n; k++) { const s = from + (k + 0.5) * p; if (!free(s)) continue; g.wins.push({s, w: ww, y: Y.g, o: {...GROUND, cols: ww > 2 ? 3 : ww > 1.4 ? 2 : 1}}); g.lintels.push([s, ww]); }
    }
    from = Math.max(from, c);
  }
  return g;
}

/** Ground windows of `groundWith` left out (x, z of the window's centre on its wall). */
const NO_GROUND_WIN: Record<string, [number, number][]> = {'gratama-mozartkade': [[-43.48, -45.1]]};

/** BAG suffixes of the one-storey garage rows (5.5-5.9 m ridges). */
const GARAGES = new Set(['127416', '062183', '105814', '134083', '073138', '141643', '097867', '130046']);

const inRing = (r: number[][], x: number, z: number) => {
  let yes = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) yes = !yes;
  return yes;
};
/** Distance from (x, z) to a wall's foot segment. */
const segDist = (x: number, z: number, w: WallGeom) => {
  const tx = w.n[1], tz = -w.n[0], t = Math.max(-w.len / 2, Math.min(w.len / 2, (x - w.cx) * tx + (z - w.cz) * tz));
  return Math.hypot(x - w.cx - tx * t, z - w.cz - tz * t);
};
const both = (b: BuildingTools, F: FR, q: V3[], c: Col) => addPolys(b, F.f, [{pts: q}, {pts: [...q].reverse()}], c);
/** Opening centres a zoned row puts on a wall (the kit's even spacing). */
const centres = (len: number, pitch: number) => { const n = Math.max(1, Math.round(len / pitch)), p = len / n; return {p, at: Array.from({length: n}, (_, k) => (k + 0.5) * p)}; };

function brickZone(w: WallGeom, gable = false, ground: Ground | null = null): Zone {
  const top = w.yt, gw = Math.min(2.9, centres(w.len, 4.85).p - 1.0), uw = Math.min(1.4, centres(w.len, 2.42).p - 0.9);
  const dormerFlush = !gable && top > EAVES + 1.0, dy: [number, number] = [EAVES + 0.75, Math.min(top - 0.35, EAVES + 2.0)];
  return {
    bands: [[dormerFlush ? EAVES + 0.3 : 99, C.brick], [99, C.white]],
    // the openings keep 0.5 m of brick to each end of a short wall piece (rounded corners, bays): the audit's silhouette
    rows: [
      ...(gw >= 0.9 && !ground ? [{y: Y.g, pitch: 4.85, w: gw, o: GROUND}] : []),
      ...(uw >= 0.7 ? [{y: Y.u, pitch: 2.42, w: uw, o: UP}] : []),
      ...(dormerFlush && dy[1] - dy[0] > 0.5 ? [{y: dy, pitch: 0.95, gap: 0.3, o: DORMER}] : []),
    ],
    ...(ground ? {wins: ground.wins} : {}),
    extra: (b, F) => {
      const len = F.len;
      // white lintel over every ground light, the sill course, the boxed eaves
      if (ground) {
        for (const [s, ww] of ground.lintels) slab(b, F.f, s, Y.g[1] + 0.02, ww + 0.3, 0.2, 0.12, C.white, 0);
        // the door canopies: a thin white roof 0.6 m out at 2.32 m, and the white head over the transom panes
        for (const [t0, t1] of ground.canopies) {
          const a = Math.max(0.02, t0), c = Math.min(len - 0.02, t1);
          if (c - a < 0.3) continue;
          slab(b, F.f, (a + c) / 2, 2.32, c - a, 0.12, 0.6, C.white, 0);
          slab(b, F.f, (a + c) / 2, Y.g[1] + 0.02, c - a, 0.2, 0.12, C.white, 0);
        }
      } else if (gw >= 0.9) for (const s of centres(len, 4.85).at) slab(b, F.f, s, Y.g[1] + 0.02, gw + 0.3, 0.2, 0.12, C.white, 0);
      if (top > SILL + 0.5) ledgeStrip(b, F.f, len / 2, SILL - 0.08, len + 0.02, 0.12, 0.07, C.white, 0);
      if (top > EAVES - 0.4) {
        const y = gable ? EAVES + 0.05 : Math.min(top, EAVES + 0.05);
        boxBand(b, F, -0.02, len + 0.02, y - 0.32, y, dormerFlush ? 0.25 : 0.55, C.white);
        if (dormerFlush) boxBand(b, F, 0, len, top - 0.18, top + 0.02, 0.2, C.white);
      }
    },
  };
}
function dormerZone(w: WallGeom): Zone {
  const y0 = w.yb + 0.3, y1 = Math.min(w.yt - 0.3, w.yb + 1.6);
  return {bands: [[99, C.white]], rows: y1 - y0 > 0.5 ? [{y: [y0, y1], pitch: 0.95, gap: 0.3, o: DORMER}] : [],
    extra: (b, F) => { if (w.yt - w.yb > 0.8) boxBand(b, F, 0, F.len, w.yt - 0.16, w.yt + 0.02, 0.18, C.white); }};
}
function garageZone(w: WallGeom): Zone {
  return {bands: [[99, C.brick]], rows: w.len >= 2.6 && w.yt > 2.6 ? [{y: [0.05, 2.25], pitch: 2.9, w: 2.25, o: {depth: 0.12, edge: 0.06, frame: C.white, back: C.door}}] : [],
    extra: (b, F) => {
      if (w.len < 2.6 || w.yt <= 2.6) return;
      // the tall white diamond on each door
      for (const s of centres(F.len, 2.9).at) both(b, F, [[s, 0.35, -0.07], [s + 0.32, 1.15, -0.07], [s, 2.0, -0.07], [s - 0.32, 1.15, -0.07]], C.white);
      // its top 5 cm under the roof edge (flush with 3DBAG's flat garage roofs it z-fought)
      boxBand(b, F, 0, F.len, w.yt - 0.27, w.yt - 0.05, 0.35, C.white);
    }};
}

/** The bell gables: a broad white bargeboard along every sloping top edge of a wall standing over the eaves, and the
 * elongated six-sided attic light under the apex. */
function gables(b: BuildingTools, src: Shell) {
  src.surfaces.forEach((s, i) => {
    if (s.type !== 'WallSurface') return;
    const w = wallInfo(src as never, s as never, i);
    if (!w || w.len < 3.5) return;
    const r = s.rings[0], ys = r.map(p => p[1]), apex = Math.max(...ys);
    if (apex < EAVES + 2.5 || w.stepTop === undefined) return;
    const F: FR = {f: w.f, len: w.len};
    const loc = r.map(p => { const dx = p[0] - w.f.origin[0], dz = p[2] - w.f.origin[1]; return [dx * w.f.tangent[0] + dz * w.f.tangent[1], p[1]] as [number, number]; });
    for (let k = 0; k < loc.length; k++) {
      let a = loc[k], c = loc[(k + 1) % loc.length];
      // a half gable (3DBAG split at the apex): stop the board 0.3 m short of the apex at the wall's end, where the other
      // half's board meets it in nearly the same plane
      const atEnd = (p: [number, number]) => p[1] > apex - 0.05 && (p[0] < 0.3 || p[0] > w.len - 0.3);
      const short = (p: [number, number], q: [number, number]): [number, number] => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), k2 = Math.min(0.3, L / 3) / L; return [p[0] + (q[0] - p[0]) * k2, p[1] + (q[1] - p[1]) * k2]; };
      if (atEnd(a)) a = short(a, c);
      if (atEnd(c)) c = short(c, a);
      // sloping edges only: not the flat ones, not the vertical steps 3DBAG leaves in a gable's outline
      if (Math.min(a[1], c[1]) < w.stepTop - 0.05 || Math.abs(c[1] - a[1]) < 0.25 || Math.abs(c[0] - a[0]) < 0.35 * Math.abs(c[1] - a[1])) continue;
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]), nx = -(c[1] - a[1]) / L, ny = (c[0] - a[0]) / L, sgn = ny > 0 ? -1 : 1, th = 0.45;
      // the board hangs down from the edge (inward, into the wall), 0.12 m proud, its top edge a little over the roof line
      const ox = nx * sgn * th, oy = ny * sgn * th, up = 0.06;
      const q: V3[] = [[a[0] - nx * sgn * up, a[1] - ny * sgn * up, 0.12], [c[0] - nx * sgn * up, c[1] - ny * sgn * up, 0.12], [c[0] + ox, c[1] + oy, 0.12], [a[0] + ox, a[1] + oy, 0.12]];
      both(b, F, q, C.white);
      both(b, F, [[q[0][0], q[0][1], 0], [q[1][0], q[1][1], 0], [q[1][0], q[1][1], 0.12], [q[0][0], q[0][1], 0.12]], C.white);
      both(b, F, [[q[3][0], q[3][1], 0], [q[2][0], q[2][1], 0], [q[2][0], q[2][1], 0.12], [q[3][0], q[3][1], 0.12]], C.white);
    }
    const top = loc.reduce((m, p) => (p[1] > m[1] ? p : m), loc[0]);
    // only on a whole gable (apex inside the wall): a half that 3DBAG split at the apex would hang it over the other half
    if (apex - w.stepTop > 3.2 && top[0] > 1.2 && top[0] < w.len - 1.2) {
      const y = Math.min(apex - 1.9, w.stepTop + 2.6), outer = chevronOutline(1.9, 0.62, 0.32), inner = chevronOutline(1.7, 0.44, 0.24);
      // a white frame ring 6 cm out, closed to the wall, round the dark light 4.5 cm out (the ring leaves the light uncovered: no doubled face)
      const P = ([x, h]: [number, number], o: number): V3 => [top[0] + x, y + h, o];
      for (let k = 0; k < outer.length; k++) {
        const k1 = (k + 1) % outer.length;
        addPolys(b, F.f, [{pts: [P(outer[k], 0.06), P(outer[k1], 0.06), P(inner[k1], 0.06), P(inner[k], 0.06)]}], C.white);
        both(b, F, [P(outer[k], 0), P(outer[k1], 0), P(outer[k1], 0.06), P(outer[k], 0.06)], C.white);
      }
      addPolys(b, F.f, [{pts: inner.map(q => P(q, 0.045))}], C.glass);
    }
  });
}

/** Lean of the mansard's steep lower slope (deg from horizontal). */
const LEAN = 72, FLUSH_TOP = 10.0;
/**
 * 3DBAG draws the steep lower slope of the rows' roofs as the front wall carried up from the 6.4 m eaves to 7.6-9 m (the panoramas:
 * pantiles from the eaves box up to the set-back wall dormers, gratama-apollolaan w02-231). A ground-standing wall quad whose
 * flat top lies between eaves + 1 m and 9 m is cut at the eaves; the part above becomes a pantile slope leaning back at 72 deg
 * to the old top line, under 3DBAG's roof edge. Higher walls are the flush three-storey corner fronts and stay walls.
 */
function leanMansards(src: Shell): Shell {
  const out: Surf[] = [], pands: number[] = [];
  src.surfaces.forEach((s, i) => {
    const r = s.rings[0], keep = () => { out.push(s as Surf); pands.push(src.surfacePand![i]); };
    if (s.type !== 'WallSurface') return keep();
    const ys = r.map(p => p[1]), lo = Math.min(...ys), hi = Math.max(...ys), tops = r.filter(p => p[1] > lo + 0.5);
    if (lo > 0.35 || hi <= EAVES + 1.0 || hi > FLUSH_TOP || tops.length < 2 || hi - Math.min(...tops.map(p => p[1])) > 0.15) return keep();
    const w = wallInfo(src as never, s as never, i);
    if (!w || !w.rect || w.len < 1.0) return keep();
    const d = (hi - EAVES) / Math.tan(LEAN * Math.PI / 180), cut = (p: number[]) => (p[1] > lo + 0.5 ? [p[0], EAVES, p[2]] : p);
    out.push({type: 'WallSurface', rings: [r.map(cut)]}); pands.push(src.surfacePand![i]);
    out.push({type: 'RoofSurface', rings: [r.map(p => (p[1] > lo + 0.5 ? [p[0] - w.f.n[0] * d, p[1], p[2] - w.f.n[1] * d] : [p[0], EAVES, p[2]]))]}); pands.push(src.surfacePand![i]);
  });
  return {...src, surfaces: out as never, surfacePand: pands};
}

function build(b: BuildingTools, raw: Src, id: string) {
  const ids = [raw.bagId, ...raw.extraBagIds];
  const dd = dropDoubledWalls(raw.surfaces as Surf[], raw.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const split = feet.map(f => splitSteppedWalls([f as never])), pandOf = split.flatMap((l, i) => l.map(() => dd.pands[i]));
  const mg = mergeGableHalves(split.flat() as never, pandOf);
  const pands = mg.pands ?? pandOf;
  const welded: Shell = {...raw, surfacePand: pands, surfaces: weldTJunctions(snapAcrossPands(mg.surfaces as never, pands) as never) as never};
  const src = leanMansards(welded);
  // the gables' rebuilt rectangles (brick to their stepped top, the eaves box across them at 6.4 m)
  const key = (x: number, z: number) => `${Math.round(x * 10)},${Math.round(z * 10)}`;
  const gableKeys = new Set(src.surfaces.flatMap((s, i) => {
    if (s.type !== 'WallSurface') return [];
    const w = wallInfo(src as never, s as never, i);
    return w && w.stepTop !== undefined && Math.max(...s.rings[0].map(p => p[1])) > w.stepTop + 1.5 ? [key(w.cx, w.cz)] : [];
  }));
  // pand seams on the ground-standing fronts: an end of one pand's wall touching an end of another pand's coplanar wall
  const feetOf = src.surfaces.flatMap((s, i) => {
    if (s.type !== 'WallSurface') return [];
    const w = wallInfo(src as never, s as never, i);
    if (!w || w.yb > 0.35 || w.len < 1.0) return [];
    const e = (t: number): [number, number] => [w.f.origin[0] + w.f.tangent[0] * t, w.f.origin[1] + w.f.tangent[1] * t];
    return [{p: src.surfacePand![i], n: w.f.n, ends: [e(0), e(w.len)]}];
  });
  const seams: [number, number][] = [];
  for (const a of feetOf) for (const c of feetOf) {
    if (a.p >= c.p || a.n[0] * c.n[0] + a.n[1] * c.n[1] < 0.95) continue;
    for (const q of a.ends) if (c.ends.some(r => Math.hypot(r[0] - q[0], r[1] - q[1]) < 0.2)) seams.push(q);
  }
  const doors = doorPoints(id, raw.anchor as unknown as number[]);
  const garageAt = (x: number, z: number) => raw.nativeRings.some((r, k) => GARAGES.has(ids[k].slice(-6)) && inRing(r, x, z));
  buildHandBlock(b, {
    src, fronts: [], wall: C.brick, roof: C.tile, ledge: C.white, setbackAbove: 99, setbackColour: C.white,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.sash},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flat),
    // the walls over the eaves (dormer fronts and cheeks) are white boarding
    // (a gable's triangle over its rebuilt rectangle also starts at the eaves, but rises more than 2.6 m: brick)
    // (gap round 37: only a dormer front, a flat-topped quad; the triangles and sloped-top pieces 3DBAG stands in the hips and
    // valleys and on the dormer cheeks read as the pantile roof in the photos, so they take the roof's colour)
    shellWallFor: s => {
      const ys = s.rings[0].map(p => p[1]), lo = Math.min(...ys), hi = Math.max(...ys);
      if (!(lo > EAVES - 0.3 && hi - lo < 2.6)) return undefined;
      const tops = ys.filter(y => y > lo + 0.1), feet = ys.filter(y => y <= lo + 0.1);
      return ys.length >= 4 && feet.length >= 2 && tops.length >= 2 && hi - Math.min(...tops) < 0.15 ? C.white : C.tile;
    },
    plain: w => w.len < 0.9 || (PLAIN_AT[id] ?? []).some(([x, z]) => segDist(x, z, w) < 0.3),
    zoned: w => {
      if (garageAt(w.cx - w.n[0] * 0.4, w.cz - w.n[1] * 0.4)) return garageZone(w);
      if (w.yb > EAVES - 0.3) return dormerZone(w);
      if (w.yb > 1.5) { const uw = Math.min(1.4, centres(w.len, 2.42).p - 0.9); return {bands: [[99, C.brick]], rows: uw >= 0.7 ? [{y: Y.u, pitch: 2.42, w: uw, o: UP}] : []}; }
      return brickZone(w, gableKeys.has(key(w.cx, w.cz)), w.yb < 0.35 ? groundWith(w, doors, seams, (x, z) => (NO_GROUND_WIN[id] ?? []).some(([px, pz]) => Math.hypot(px - x, pz - z) < 0.6)) : null);
    },
  });
  flushFaces(b);
  gables(b, src);
}

export const GRATAMA_APOLLO_IDS = ['gratama-apollolaan', 'gratama-mozartkade'] as const;
const SOURCES: Record<(typeof GRATAMA_APOLLO_IDS)[number], unknown> = {'gratama-apollolaan': apolloSource, 'gratama-mozartkade': mozartSource};
export const buildGratamaApollo = (id: string) => (_w: number, _d: number, b: BuildingTools) => build(b, SOURCES[id as (typeof GRATAMA_APOLLO_IDS)[number]] as Src, id);
