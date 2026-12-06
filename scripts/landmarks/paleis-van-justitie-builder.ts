/**
 * The former Paleis van Justitie, Prinsengracht 434-436 (BAG pand 0363100012165427; Jan de Greef 1825-29 on the 1663-65
 * Aalmoezeniersweeshuis, a hotel since 2025). Native frame: x east, z south, metres from the BAG ring's vertex average
 * (paleis-van-justitie-footprints.json, bag-shell-prepare.ts), y up from the 3DBAG ground.
 *
 * Massing is the 3DBAG LoD2.2 shell (roofs, courtyard walls, party walls, the attic and gables over the fronts). On every
 * street front the shell wall is cut away from the pavement to the cornice (canal-front-kit cutWallBand) and redrawn with
 * the openings set into the wall (archOpeningWall: jambs, sills, heads, glass at the back of the reveal), so the windows
 * are holes, not stickers.
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0) rectified onto the BAG front (artifacts/lane-centre/front.ts): the
 * Prinsengracht front from across the canal, b_20241203_0939_Track09_Sphere_00278..00296 (2024-12-03) at 30-45 px/m; the
 * 2025 near views (recording_2025-06-16_04-42-37_02409..02430) for the renovated colours and joinery; the Leidsegracht end
 * b_20241203_0939_Track06_Sphere_00746; the back street TMX7316010203-002306/-002537 (2021-22).
 *
 * The Prinsengracht front (facadeRing edges 16-28, left to right facing it): three projecting stone-dressed pavilions (e18,
 * e22, e26) between two seven-bay brick wings (e20, e24). Everywhere: a pale stone ground storey to a string course at
 * 5.2 m, three brick storeys, a stone entablature with a dentil course, the cornice at 18.1-18.8 m and an attic. The
 * pavilions carry four giant Corinthian pilasters on pedestals, round-headed first-floor windows behind balustraded
 * balconies, and a balustrade over the attic; the centre pavilion has three arched doors, stone panels with the crowned
 * arms between its first and third floors, and festoons. North of it the 19th-century brick wing: a narrow tower with a
 * pierced parapet and an arched, rusticated doorway, a nine-bay block under a dentil cornice and a mansard with dormers,
 * and the corner gable with an oculus; it returns along the Leidsegracht.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {getSink, ringFrame, setSink, slab, archSlab, put, type Frame} from './nearbar-kit';
import {balustradeRun, cornice, cutWallBand, pilaster, swagPlate, type CutSurf} from './canal-front-kit';
import {archOpeningWall, type ArchOpening, type Tri} from '../../src/canalRecall/landmarks/archOpeningWall';
import source from './paleis-van-justitie-footprints.json';

type Col = Parameters<BuildingTools['add']>[1];
type Src = {facadeRing: number[][]; nativeRing: number[][]; surfaces: Surface[]};
const src = source as unknown as Src;
const RING = src.facadeRing;
const edge = (i: number) => ringFrame(RING, i);

/** Courthouse storey datums (m above the pavement), read on the centre pavilion at 45 px/m. */
export const Y = {
  base: 5.2, g: [2.0, 3.85], door: [0.5, 4.0], f1: [5.6, 8.9], f1Arch: [5.6, 9.4], f2: [10.2, 12.6], f3: [14.0, 15.4],
  entab: 16.2, dentil: 17.75, cornice: 18.1, corniceTop: 18.8, attic: 19.45, balTop: 20.5,
} as const;
/** 19th-century wing datums (e28 north of the tower, e29, e30), read at 40 px/m. */
const N = {g: [2.25, 4.9], f1: [6.4, 8.9], f2: [10.5, 12.9], dentil: 13.9, cornice: 14.55, top: 15.05} as const;

const REVEAL = 0.24;
/** One opening: centre t, width, sill, head, `arch` 0.5 = round head, `door` drawn in the door colour. */
type Op = {t: number; w: number; y0: number; y1: number; arch?: number; door?: boolean; bars?: 'cross' | 'none' | 'pair'};

/** Triangle soup per colour, flushed as one geometry per colour. */
class Soup {
  private parts = new Map<Col, number[]>();
  tri(c: Col, a: number[], b: number[], d: number[]) { let p = this.parts.get(c); if (!p) this.parts.set(c, p = []); p.push(...a, ...b, ...d); }
  quad(c: Col, a: number[], b: number[], d: number[], e: number[]) { this.tri(c, a, b, d); this.tri(c, a, d, e); }
  flush(b: BuildingTools) {
    for (const [c, p] of this.parts) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.computeVertexNormals();
      b.add(g, c);
    }
    this.parts.clear();
  }
}

const P = (F: Frame, t: number, y: number, o: number) => [F.origin[0] + F.tangent[0] * t + F.n[0] * o, y, F.origin[1] + F.tangent[1] * t + F.n[1] * o];

/**
 * Wall t0..t1 x y0..y1 on frame F with the openings cut through it (archOpeningWall). The wall face is `wall`, reveals
 * `reveal`, the backs glass (or the door colour); glazing bars and a light frame sit 3 cm in front of the glass.
 */
function openWall(s: Soup, F: Frame, t0: number, t1: number, y0: number, y1: number, ops: Op[], wall: Col, reveal: Col, frameCol: Col = 'white') {
  const inBand = ops.filter(o => o.y0 >= y0 - 1e-6 && o.y1 <= y1 + 1e-6 && o.t - o.w / 2 >= t0 && o.t + o.w / 2 <= t1);
  const arch: ArchOpening[] = inBand.map(o => ({t0: o.t - o.w / 2 - t0, t1: o.t + o.w / 2 - t0, y0: o.y0, y1: o.y1, depth: REVEAL, arch: o.arch ?? 0, segments: 5}));
  const w = archOpeningWall(t1 - t0, y0, y1, arch);
  const put3 = (c: Col, tris: Tri[]) => { for (const tr of tris) s.tri(c, P(F, t0 + tr.pts[0][0], tr.pts[0][1], tr.pts[0][2]), P(F, t0 + tr.pts[1][0], tr.pts[1][1], tr.pts[1][2]), P(F, t0 + tr.pts[2][0], tr.pts[2][1], tr.pts[2][2])); };
  put3(wall, w.face);
  w.reveals.forEach(r => put3(reveal, r));
  w.backs.forEach((bk, k) => put3(inBand[k].door ? 'ochre' : 'glass', bk));
  for (const o of inBand) joinery(s, F, o, frameCol);
}

/** Light frame and glazing bars of a window (or the panel lines of a door), flat strips 4.5 cm in front of the back (clear of the 3 cm z-fight band). */
function joinery(s: Soup, F: Frame, o: Op, c: Col) {
  const oo = -REVEAL + 0.045, x0 = o.t - o.w / 2, x1 = o.t + o.w / 2, top = o.arch ? o.y1 - o.w / 2 : o.y1;
  const strip = (a0: number, a1: number, b0: number, b1: number, col: Col) => s.quad(col, P(F, a0, b0, oo), P(F, a1, b0, oo), P(F, a1, b1, oo), P(F, a0, b1, oo));
  if (o.door) {
    strip(o.t - 0.03, o.t + 0.03, o.y0, top, 'dark');
    return;
  }
  const fw = 0.1;
  strip(x0, x1, o.y0, o.y0 + fw, c);
  strip(x0, x0 + fw, o.y0 + fw, top, c);
  strip(x1 - fw, x1, o.y0 + fw, top, c);
  if (!o.arch) strip(x0 + fw, x1 - fw, top - fw, top, c);
  if (o.bars === 'none') return;
  // sash bars: mahogany on the courthouse's cream frames; the 19th-century wing's frames and bars are painted red ('pink')
  const bar: Col = c === 'white' ? 'ochre' : c;
  strip(o.t - 0.035, o.t + 0.035, o.y0 + fw, top - (o.arch ? 0 : fw), bar);
  const tr = o.y0 + (top - o.y0) * (o.arch ? 0.62 : 0.66);
  strip(x0 + fw, x1 - fw, tr - 0.035, tr + 0.035, bar);
  if (o.arch) strip(x0 + fw, x1 - fw, top - 0.035, top + 0.035, c);
}

/** Stone sills under every window: a ledge 9 cm proud whose top sits 4 cm under the reveal floor (not coplanar with it). */
function sills(b: BuildingTools, F: Frame, ops: Op[], col: Col) {
  for (const o of ops) if (!o.door && o.y0 > 0.8) slab(b, F, o.t, o.y0 - 0.14, o.w + 0.2, 0.1, 0.09, col);
}

/** Stone steps up to a raised door sill: risers of ~0.17 m, treads 0.3 m deep, in front of the wall. */
function steps(b: BuildingTools, F: Frame, ops: Op[]) {
  for (const o of ops) if (o.door && o.y0 >= 0.3) {
    // each step a box from the tread below; the top tread 3 cm under the door's reveal floor (not coplanar with it)
    const top = o.y0 - 0.03, n = Math.max(1, Math.round(top / 0.17)), h = top / n;
    for (let k = 0; k < n; k++) slab(b, F, o.t, h * (n - k - 1), o.w + 0.5, h, 0.3 * (k + 1), 'stone');
  }
}

const bays = (centre: number, pitch: number, n: number) => Array.from({length: n}, (_, k) => centre + (k - (n - 1) / 2) * pitch);
const row = (ts: number[], w: number, ys: readonly number[], extra: Partial<Op> = {}): Op[] => ts.map(t => ({t, w, y0: ys[0], y1: ys[1], ...extra}));

// ------------------------------------------------------------------------------------------------ the courthouse front

/** A seven-bay brick wing (e20, e24) or the single bay of e16 / the courthouse end of e28. */
function wingOps(ts: number[], doorAt: number | null): Op[] {
  const ops: Op[] = [];
  for (const t of ts) {
    if (t === doorAt) ops.push({t, w: 1.9, y0: Y.door[0], y1: Y.door[1], door: true});
    else ops.push({t, w: 1.45, y0: Y.g[0], y1: Y.g[1]});
    ops.push({t, w: 1.3, y0: Y.f1[0], y1: Y.f1[1]}, {t, w: 1.3, y0: Y.f2[0], y1: Y.f2[1]}, {t, w: 1.3, y0: Y.f3[0], y1: Y.f3[1]});
  }
  return ops;
}

/** Stone base, brick storeys and stone entablature from t0 to t1 with `ops`, then the string course, entablature and cornice. */
function courthouseBands(s: Soup, b: BuildingTools, F: Frame, t0: number, t1: number, ops: Op[], top: number, cornices = true) {
  openWall(s, F, t0, t1, 0, Y.base, ops, 'stone', 'stone');
  openWall(s, F, t0, t1, Y.base, Y.entab, ops, 'brick', 'brick');
  openWall(s, F, t0, t1, Y.entab, top, [], 'stone', 'stone');
  sills(b, F, ops.filter(o => o.y0 > Y.base), 'stone');
  steps(b, F, ops);
  if (!cornices) return;
  slab(b, F, (t0 + t1) / 2, Y.base - 0.3, t1 - t0 + 0.2, 0.3, 0.12, 'stone');          // string course over the ground storey
  slab(b, F, (t0 + t1) / 2, Y.entab, t1 - t0 + 0.2, 0.25, 0.06, 'stone');              // architrave fascia
  // dentil course: blocks at 0.55 m under a fillet
  slab(b, F, (t0 + t1) / 2, Y.dentil + 0.22, t1 - t0 + 0.2, 0.13, 0.2, 'stone');
  for (let t = t0 + 0.3; t < t1 - 0.2; t += 0.55) slab(b, F, t, Y.dentil, 0.24, 0.22, 0.14, 'stone');
  cornice(b, F, t0, t1, Y.cornice, {h: Y.corniceTop - Y.cornice, proj: 0.6, col: 'white'});
}

/** A projecting pavilion (e18, e22, e26): pilasters, arched first floor behind balconies, attic balustrade. */
function pavilion(s: Soup, b: BuildingTools, i: number, kind: 'windows' | 'doors' | 'door') {
  const {f: F, len} = edge(i);
  const pil = [0.9, len / 2 - 1.85, len / 2 + 1.85, len - 0.9];
  const ts = [(pil[0] + pil[1]) / 2, len / 2, (pil[2] + pil[3]) / 2];
  const ops: Op[] = [];
  ts.forEach((t, k) => {
    if (kind === 'doors') ops.push({t, w: 1.55, y0: Y.door[0], y1: 4.1, arch: 0.5, door: true});
    else if (kind === 'door' && k === 1) ops.push({t, w: 1.5, y0: Y.door[0], y1: Y.door[1], door: true});
    else ops.push({t, w: 1.3, y0: Y.g[0], y1: Y.g[1]});
    ops.push({t, w: 1.4, y0: Y.f1Arch[0], y1: Y.f1Arch[1], arch: 0.5});
    if (kind !== 'doors') ops.push({t, w: 1.3, y0: Y.f2[0], y1: Y.f2[1]});
    ops.push({t, w: 1.35, y0: Y.f3[0], y1: Y.f3[1]});
  });
  courthouseBands(s, b, F, 0, len, ops, Y.attic);
  // giant Corinthian pilasters on pedestals, 1.0 m wide, through the three brick storeys
  for (const t of pil) {
    slab(b, F, t, Y.base, 1.2, 1.5, 0.34, 'stone');
    pilaster(b, F, t, Y.base + 1.5, Y.entab, {w: 1.0, d: 0.24, col: 'stone', cap: 'corinthian'});
  }
  // balconies: a balustrade in each bay between the pedestals, 5.2-6.2 m
  for (let k = 0; k < 3; k++) balustradeRun(b, F, pil[k] + 0.62, pil[k + 1] - 0.62, Y.base, {h: 1.0, col: 'stone', out: 0.04, depth: 0.3, pitch: 0.3, seg: 4});
  // arched window heads: a stone archivolt round each round head
  for (const t of ts) archBandStone(b, F, t, Y.f1Arch[1] - 0.7, 1.4, 0.7);
  if (kind === 'doors') {
    for (const t of ts) archBandStone(b, F, t, 4.1 - 0.775, 1.55, 0.775);
    // stone panels between the first and third floors, the crowned arms in the centre bay, festoons over each panel
    for (let k = 0; k < 3; k++) {
      const t = ts[k], w = pil[k + 1] - pil[k] - 1.1;
      slab(b, F, t, 10.0, w, 2.55, 0.05, 'stone');
      swagPlate(b, F, t - w / 2 + 0.15, t + w / 2 - 0.15, 13.15, 0.42, 0.14, 0.06, 'stone', 0.0);
    }
    arms(b, F, ts[1], 10.55);
    inscription(b, F, ts[2], 10.6);
  }
  // attic balustrade 19.45-20.5 m with pedestals over the pilasters; the shell band behind it is drawn in shadow (greyBrick)
  for (let k = 0; k < 3; k++) balustradeRun(b, F, pil[k] + 0.4, pil[k + 1] - 0.4, Y.attic, {h: 1.0, col: 'stone', out: 0.04, depth: 0.32, pitch: 0.32, seg: 4});
  for (const t of [0.35, ...pil.slice(1, 3), len - 0.35]) slab(b, F, t, Y.attic, 0.7, 1.15, 0.4, 'stone');
  return F;
}

/** A stone archivolt round a round head: a half-ring band in front of the wall. */
function archBandStone(b: BuildingTools, F: Frame, t: number, spring: number, w: number, _r: number) {
  put(b, F, new T.RingGeometry(w / 2, w / 2 + 0.2, 8, 1, 0, Math.PI).translate(0, 0, 0.05), t, spring, 0, 'stone');
  // keystone
  slab(b, F, t, spring + w / 2 - 0.05, 0.28, 0.38, 0.1, 'stone');
}

/**
 * The crowned arms in the centre pavilion's middle panel (about 1.65 x 1.5 m, 10.6-12.1 m): a shield with a crown over it and
 * a mantle behind, carved as shaped plates.
 */
function arms(b: BuildingTools, F: Frame, t: number, y: number) {
  const shield = new T.Shape();
  shield.moveTo(-0.38, 0.95); shield.lineTo(0.38, 0.95); shield.lineTo(0.38, 0.35); shield.quadraticCurveTo(0.38, 0, 0, -0.08); shield.quadraticCurveTo(-0.38, 0, -0.38, 0.35); shield.closePath();
  const mantle = new T.Shape();
  mantle.moveTo(-0.85, 1.25); mantle.quadraticCurveTo(0, 1.45, 0.85, 1.25); mantle.lineTo(0.75, 0.1); mantle.quadraticCurveTo(0, -0.15, -0.75, 0.1); mantle.closePath();
  put(b, F, new T.ExtrudeGeometry(mantle, {depth: 0.06, bevelEnabled: false, curveSegments: 3}), t, y + 0.05, 0.05, 'stone');
  put(b, F, new T.ExtrudeGeometry(shield, {depth: 0.1, bevelEnabled: false, curveSegments: 3}), t, y + 0.15, 0.11, 'white');
  // crown: band and five points
  slab(b, F, t, y + 1.2, 0.62, 0.12, 0.12, 'white', 0.11);
  for (const dx of [-0.26, -0.13, 0, 0.13, 0.26]) slab(b, F, t + dx, y + 1.32, 0.07, dx === 0 ? 0.26 : 0.18, 0.1, 'white', 0.11);
}

/** The Latin dedication on the right-hand panel (four lines), drawn as raised line strips, not readable letters. */
function inscription(b: BuildingTools, F: Frame, t: number, y: number) {
  [[1.6, 1.25], [1.4, 0.9], [1.7, 0.55], [1.0, 0.2]].forEach(([w, dy]) => slab(b, F, t, y + dy, w, 0.14, 0.05, 'white', 0.05));
}

// -------------------------------------------------------------------------------------------- the 19th-century wing

/** e28: the courthouse's end bay and quoined pier, the tower, the nine-bay block and the corner gable. */
function northWing(s: Soup, b: BuildingTools) {
  const {f: F, len} = edge(28);
  // the courthouse end: one bay of the wing rows and the rusticated stone pier (2.9-5.9 m)
  const end = wingOps([1.45], null);
  courthouseBands(s, b, F, 0, 2.9, end, Y.corniceTop);
  openWall(s, F, 2.9, 5.9, 0, Y.corniceTop, [], 'stone', 'stone');
  for (let y = Y.base, k = 0; y < Y.entab - 0.3; y += 0.62, k++) slab(b, F, k % 2 ? 4.55 : 4.4, y, k % 2 ? 2.4 : 2.7, 0.56, 0.06, 'stone');
  cornice(b, F, 2.9, 5.9, Y.cornice, {h: Y.corniceTop - Y.cornice, proj: 0.6, col: 'white'});
  // the tower (5.9-11.7 m): paired windows in four storeys, arched at the top, the rusticated arched doorway
  const tw = [7.7, 9.6], towerOps: Op[] = [
    {t: 8.65, w: 1.6, y0: 0.4, y1: 3.5, arch: 0.5, door: true},
    ...row(tw, 1.1, [5.0, 7.25]), ...row(tw, 1.1, [8.0, 10.25]), ...row(tw, 1.1, [11.1, 13.25]), ...row(tw, 1.1, [14.75, 17.4], {arch: 0.5}),
  ];
  openWall(s, F, 5.9, 11.7, 0, 17.9, towerOps, 'red', 'red', 'pink');
  sills(b, F, towerOps, 'stone');
  steps(b, F, towerOps);
  for (const [dx, dy] of [[-1.15, 0.6], [1.15, 0.6], [-1.2, 1.5], [1.2, 1.5], [-1.1, 2.4], [1.1, 2.4], [-0.75, 3.2], [0.75, 3.2], [0, 3.55]]) slab(b, F, 8.65 + dx, dy, 0.5, 0.42, 0.08, 'stone');
  for (const t of tw) archBandStone(b, F, t, 17.4 - 0.55, 1.1, 0.55);
  // pierced parapet: stone dots over the arches, a row of dark arched openings between corner piers
  for (let k = 0; k < 9; k++) slab(b, F, 6.5 + k * 0.6, 18.35, 0.14, 0.14, 0.05, 'stone', 0.15);
  // the parapet's own brick face (the shell behind it stands off the frame plane), the openings on it
  slab(b, F, 8.8, 17.9, 5.8, 1.95, 0.15, 'red');
  for (let k = 0; k < 5; k++) archSlab(b, F, 7.0 + k * 0.92, 19.0, 0.42, 0.75, 0.06, 'dark', 0.15);
  slab(b, F, 6.05, 17.9, 0.5, 2.6, 0.12, 'red'); slab(b, F, 11.55, 17.9, 0.5, 2.6, 0.12, 'red');
  slab(b, F, 8.8, 19.85, 5.8, 0.12, 0.1, 'stone', 0.15);
  // the narrow stair strip (11.7-12.6 m) and the block (12.6-34.1 m)
  const block = bays(20.72, 2.43, 6), gable = [29.6, 32.0];
  const ops: Op[] = [
    ...row([12.2], 0.5, [6.0, 7.0], {bars: 'none'}), ...row([12.2], 0.5, [9.0, 10.2], {bars: 'none'}), ...row([12.2], 0.5, [11.6, 12.8], {bars: 'none'}),
    ...row([...block, ...gable], 1.2, N.g), ...row([...block, ...gable], 1.2, N.f1), ...row([...block, ...gable], 1.2, N.f2),
  ];
  openWall(s, F, 11.7, len, 0, N.top, ops, 'red', 'red', 'pink');
  sills(b, F, ops, 'stone');
  slab(b, F, (11.7 + len) / 2, 0, len - 11.7, 0.55, 0.06, 'stone');
  for (let t = 12.9; t < 27.3; t += 0.55) slab(b, F, t, N.dentil, 0.2, 0.3, 0.12, 'stone');
  cornice(b, F, 11.7, 27.5, N.cornice, {h: N.top - N.cornice, proj: 0.4, col: 'stone'});
  // corner gable: oculus at 15.6 m (the gable itself is the shell over the cut)
  put(b, F, new T.RingGeometry(0.32, 0.5, 12), 30.8, 15.6, 0.04, 'stone');
  put(b, F, new T.CircleGeometry(0.32, 12), 30.8, 15.6, 0.02, 'glass');
  for (const t of [14.75, 19.5, 24.25]) dormer(b, F, t, 15.45);
  return {F, len};
}

/** A dormer standing on the mansard behind the cornice: brick cheeks, a light front with a dark light, a slate lid. */
function dormer(b: BuildingTools, F: Frame, t: number, y: number) {
  // unsunk: the shared sink would push the light back through the mansard (3DBAG: 1.25 m rise per metre back from 15.2 m)
  const sink = getSink();
  setSink(0);
  slab(b, F, t, y, 1.25, 1.35, 1.35, 'red', -1.6);
  // glass 4.5 cm proud of the body front, a stone frame of four bars round it 5 cm further out
  slab(b, F, t, y + 0.24, 0.8, 0.86, 0.045, 'glass', -0.25);
  for (const dt of [-0.475, 0.475]) slab(b, F, t + dt, y + 0.12, 0.15, 1.1, 0.05, 'stone', -0.22);
  slab(b, F, t, y + 0.12, 0.8, 0.12, 0.05, 'stone', -0.22);
  slab(b, F, t, y + 1.1, 0.8, 0.12, 0.05, 'stone', -0.22);
  slab(b, F, t, y + 1.35, 1.45, 0.12, 1.5, 'slate', -1.6);
  setSink(sink, true);
}

/** e29 along the Leidsegracht and e30, its western return. */
function leidsegracht(s: Soup, b: BuildingTools) {
  const {f: F, len} = edge(29);
  const left = bays(8.8, 2.4, 7), right = [27.2, 29.6], trio = [20.4, 21.9, 23.4];
  const ops: Op[] = [...row([...left, ...right], 1.2, [2.0, 4.8]), ...row([...left, ...right], 1.2, [6.6, 9.0]), ...row([...left, ...right], 1.2, [10.7, 13.1]),
    ...row(trio, 0.8, [2.0, 4.8], {bars: 'none'}), ...row(trio, 0.8, [6.6, 9.0], {bars: 'none'}), ...row(trio, 0.8, [10.7, 13.1], {bars: 'none'})];
  openWall(s, F, 0, len, 0, N.top, ops, 'red', 'red', 'pink');
  sills(b, F, ops, 'stone');
  slab(b, F, len / 2, 0, len + 0.2, 0.55, 0.06, 'stone');
  slab(b, F, len / 2, 5.85, len + 0.2, 0.2, 0.08, 'stone');
  for (let t = 0.3; t < 18.2; t += 0.55) slab(b, F, t, N.dentil, 0.2, 0.3, 0.12, 'stone');
  cornice(b, F, 0, 18.4, N.cornice, {h: N.top - N.cornice, proj: 0.4, col: 'stone'});
  cornice(b, F, 25.2, len, N.cornice, {h: N.top - N.cornice, proj: 0.4, col: 'stone'});
  for (const t of [4.2, 9.0, 13.8, 28.4]) dormer(b, F, t, 15.45);
  // e30: three windows a storey, brick with stone bands
  const {f: G, len: l30} = edge(30);
  const ops30: Op[] = [...row([1.8, 4.2, 8.2], 1.2, [2.4, 5.2]), ...row([1.8, 4.2, 8.2], 1.2, [6.8, 9.4]), ...row([1.8, 4.2, 8.2], 1.2, [11.2, 13.6])];
  openWall(s, G, 0, l30, 0, 15.0, ops30, 'red', 'red', 'pink');
  sills(b, G, ops30, 'stone');
  slab(b, G, l30 / 2, 0, l30, 0.55, 0.06, 'stone');
  slab(b, G, l30 / 2, 5.85, l30, 0.2, 0.08, 'stone');
  slab(b, G, l30 / 2, 10.35, l30, 0.2, 0.08, 'stone');
}

// ---------------------------------------------------------------------------------------------- the back street (SW)

/** Two brick storeys on a stone plinth under a bracketed cornice; `pediment` adds the pedimented window heads of e4. */
function backWing(s: Soup, b: BuildingTools, i: number, ts: number[], top: number, rows: [number, number][], pediment = false) {
  const {f: F, len} = edge(i);
  const ops = rows.flatMap(r => row(ts.filter(t => t > 0.8 && t < len - 0.8), 1.2, r));
  openWall(s, F, 0, len, 0, top, ops, 'brick', 'brick');
  sills(b, F, ops, 'stone');
  slab(b, F, len / 2, 0, len + 0.2, 0.7, 0.07, 'stone');
  cornice(b, F, 0, len, top - 0.45, {h: 0.45, proj: 0.45, col: 'white'});
  for (let t = 0.9; t < len - 0.6; t += 1.4) slab(b, F, t, top - 0.85, 0.16, 0.4, 0.3, 'stone');
  if (pediment) for (const o of ops.filter(o => o.y0 > 4)) {
    const tri = new T.Shape(); tri.moveTo(-0.85, 0); tri.lineTo(0.85, 0); tri.lineTo(0, 0.42); tri.closePath();
    put(b, F, new T.ExtrudeGeometry(tri, {depth: 0.12, bevelEnabled: false}), o.t, o.y1 + 0.12, 0.0, 'white');
    slab(b, F, o.t, o.y1, 1.7, 0.12, 0.12, 'white');
  }
  return F;
}

// ------------------------------------------------------------------------------------------------------------- courts

/**
 * Courtyard walls of the 3DBAG shell (off every facadeRing edge): each standing piece at least 8 m long and 8 m high, as a
 * wall frame (t to the viewer's right, n outward) from its foot, cut to its lowest top.
 */
function courtyardWalls(surfaces: Surface[]): {F: Frame; len: number; top: number}[] {
  const out: {F: Frame; len: number; top: number}[] = [];
  const onRing = (p: number[]) => RING.some((a, i) => {
    const c = RING[(i + 1) % RING.length], dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz);
    const t = ((p[0] - a[0]) * dx + (p[2] - a[1]) * dz) / L, o = ((p[0] - a[0]) * dz - (p[2] - a[1]) * dx) / L;
    return Math.abs(o) < 0.5 && t > -0.5 && t < L + 0.5;
  });
  for (const s of surfaces) {
    if (s.type !== 'WallSurface' || s.rings.length !== 1) continue;
    const r = s.rings[0];
    if (r.every(onRing)) continue;
    // Newell normal: 3DBAG walls face out of the building
    let nx = 0, nz = 0;
    for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length]; nx += (a[1] - c[1]) * (a[2] + c[2]); nz += (a[0] - c[0]) * (a[1] + c[1]); }
    const nl = Math.hypot(nx, nz);
    if (nl < 1e-6) continue;
    const n: [number, number] = [nx / nl, nz / nl], tangent: [number, number] = [n[1], -n[0]];
    const ts = r.map(p => p[0] * tangent[0] + p[2] * tangent[1]);
    const t0 = Math.min(...ts), len = Math.max(...ts) - t0;
    const low = Math.min(...r.map(p => p[1]));
    const tops = r.filter(p => p[1] > low + 1).map(p => p[1]);
    if (len < 8 || low > 0.3 || !tops.length) continue;
    const top = Math.min(...tops) - 0.05;
    if (top < 8) continue;
    const k = ts.indexOf(Math.min(...ts)), p0 = r[k];
    // the foot point at t0 on the wall plane
    const off = p0[0] * n[0] + p0[2] * n[1];
    const origin: [number, number] = [tangent[0] * t0 + n[0] * off, tangent[1] * t0 + n[1] * off];
    out.push({F: {origin, tangent, n}, len, top});
  }
  return out;
}

// ------------------------------------------------------------------------------------------------------------- build

/** Front edges and the band each one redraws: [edge, cut top (m), colour of the shell kept above]. */
const FRONT_CUTS: [number, number, Col][] = [
  [16, Y.corniceTop, 'stone'], [17, Y.corniceTop, 'stone'], [18, Y.attic, 'greyBrick'], [19, Y.corniceTop, 'stone'], [20, Y.corniceTop, 'stone'],
  [21, Y.corniceTop, 'stone'], [22, Y.attic, 'greyBrick'], [23, Y.corniceTop, 'stone'], [24, Y.corniceTop, 'stone'], [25, Y.corniceTop, 'stone'],
  [26, Y.attic, 'greyBrick'], [27, Y.corniceTop, 'stone'],
];
/** Back-street edges: [edge, cut top, bay centres, window rows]. */
const BACK: [number, number, number[], [number, number][], boolean?][] = [
  [0, 10.0, bays(27.85, 2.85, 19), [[1.4, 3.6], [5.4, 8.4]]],
  [2, 10.0, bays(10.85, 2.85, 7), [[2.8, 4.8], [6.0, 8.8]]],
  [4, 10.4, [2.3, 6.5, 10.7], [[0.9, 3.0], [4.4, 8.2]], true],
  [6, 10.0, bays(11.0, 2.85, 7), [[2.8, 4.8], [6.0, 8.8]]],
  [8, 10.0, bays(11.4, 2.85, 7), [[1.4, 3.4], [5.0, 8.0]]],
];

/**
 * Drop zero-area triangles (the pole fans of lathed balusters collapse to a point) before they reach the model: 600-odd
 * balusters would otherwise put the model over the audit's 2 % degenerate share.
 */
function withoutDegenerates(b0: BuildingTools): BuildingTools {
  const clean = (g0: T.BufferGeometry) => {
    const g = g0.index ? g0.toNonIndexed() : g0, p = g.getAttribute('position'), keep: number[] = [];
    const v = (i: number) => new T.Vector3(p.getX(i), p.getY(i), p.getZ(i));
    for (let t = 0; t < p.count / 3; t++) {
      const a = v(3 * t), c = v(3 * t + 1), d = v(3 * t + 2);
      if (a.distanceTo(c) < 2e-3 || c.distanceTo(d) < 2e-3 || a.distanceTo(d) < 2e-3) continue;
      if (c.clone().sub(a).cross(d.clone().sub(a)).length() < 1e-7) continue;
      keep.push(t);
    }
    if (keep.length * 3 === p.count) return g;
    const out = new T.BufferGeometry();
    for (const [name, attr] of Object.entries(g.attributes)) {
      const n = attr.itemSize, arr = new Float32Array(keep.length * 3 * n);
      keep.forEach((t, k) => { for (let j = 0; j < 3 * n; j++) arr[k * 3 * n + j] = attr.array[t * 3 * n + j] as number; });
      out.setAttribute(name, new T.Float32BufferAttribute(arr, n));
    }
    return out;
  };
  return new Proxy(b0, {get: (t, k) => k === 'add' ? (g: T.BufferGeometry, c: never) => t.add(clean(g), c) : Reflect.get(t, k)});
}

export function buildPaleisVanJustitie(_w: number, _d: number, b0: BuildingTools) {
  const b = withoutDegenerates(b0);
  // ---- cut the shell where the fronts are redrawn
  let surfaces: CutSurf[] = src.surfaces;
  const keepCol = new Map<CutSurf, Col>();
  const cut = (i: number, t0: number, t1: number, top: number, above: Col) => {
    const {f} = edge(i);
    const before = new Set(surfaces);
    surfaces = cutWallBand(surfaces, f, t0, t1, 0, top);
    for (const s of surfaces) if (!before.has(s) && s.part === 'above') keepCol.set(s, above);
  };
  for (const [i, top, above] of FRONT_CUTS) cut(i, -0.5, edge(i).len + 0.5, top, above);
  cut(28, -0.5, 5.9, Y.corniceTop, 'stone');
  cut(28, 5.9, 11.7, 17.9, 'red');
  cut(28, 11.7, edge(28).len + 0.5, N.top, 'red');
  cut(29, -0.5, edge(29).len + 0.5, N.top, 'red');
  cut(30, -0.5, edge(30).len + 0.5, 15.0, 'red');
  for (const [i, top] of BACK) cut(i, -0.5, edge(i).len + 0.5, top, 'brick');
  const yard = courtyardWalls(surfaces);
  for (const w of yard) surfaces = cutWallBand(surfaces, w.F, 0, w.len, 0, w.top);
  addShell(b, {surfaces, nativeRing: src.nativeRing}, {
    wall: 'brick', roof: 'slate',
    wallFor: s => keepCol.get(s as CutSurf) ?? 'brick',
    roofFor: s => { const ys = s.rings[0].map(p => p[1]); return Math.max(...ys) - Math.min(...ys) < 0.3 ? 'concrete' : 'slate'; },
  });

  const sink0 = getSink();
  setSink(0.04, true);
  const s = new Soup();
  // ---- the Prinsengracht front
  {
    const {f: F, len} = edge(16);
    const ops = wingOps([len - 2.0], null);
    courthouseBands(s, b, F, 0, len, ops, Y.corniceTop);
  }
  for (const i of [17, 19, 21, 23, 25, 27]) {
    const {f: F, len} = edge(i);
    const top = Y.corniceTop;
    openWall(s, F, 0, len, 0, Y.base, [], 'stone', 'stone');
    openWall(s, F, 0, len, Y.base, Y.entab, [], 'brick', 'brick');
    openWall(s, F, 0, len, Y.entab, top, [], 'stone', 'stone');
    cornice(b, F, 0, len, Y.cornice, {h: Y.corniceTop - Y.cornice, proj: 0.6, col: 'white'});
  }
  pavilion(s, b, 18, 'windows');
  pavilion(s, b, 22, 'doors');
  pavilion(s, b, 26, 'door');
  for (const i of [20, 24]) {
    const {f: F, len} = edge(i);
    const ts = bays(len / 2, 3.15, 7);
    courthouseBands(s, b, F, 0, len, wingOps(ts, ts[3]), Y.corniceTop);
  }
  // ---- north: the 19th-century wing on the Prinsengracht and the Leidsegracht
  northWing(s, b);
  leidsegracht(s, b);
  // ---- the back street
  for (const [i, top, ts, rows, ped] of BACK) backWing(s, b, i, ts, top, rows, ped);
  // ---- courtyards: plain brick walls with sash windows a storey (3DBAG walls, no photo: the courts are closed to the street)
  for (const w of yard) {
    const ops: Op[] = [];
    const n = Math.max(1, Math.floor((w.len - 1.2) / 3.2));
    const ts = bays(w.len / 2, 3.2, n);
    for (let y = 1.6; y + 2.0 <= w.top - 0.8 && y < 13; y += 3.6) ops.push(...row(ts, 1.2, [y, y + 2.0], {bars: 'none'}));
    openWall(s, w.F, 0, w.len, 0, w.top, ops, 'brick', 'brick');
  }
  s.flush(b);
  setSink(sink0);
}
