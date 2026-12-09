import type {BuildingTools} from './cultural-builders';
import {roofHeightAt, slab} from './nearbar-kit';
import {balcony, flushFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, mergeGableHalves, roofSlope, stripDormer, type P2, type Win, type Zone, type WallGeom} from './hand-block-kit';
import type {Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import nwSource from './eldering-dacostaplein-noordwest-footprints.json';
import neSource from './eldering-dacostaplein-noordoost-footprints.json';
import swSource from './eldering-dacostaplein-zuidwest-footprints.json';
import seSource from './eldering-dacostaplein-zuidoost-footprints.json';
import nwInventory from './eldering-dacostaplein-noordwest-inventory.json';
import neInventory from './eldering-dacostaplein-noordoost-inventory.json';
import swInventory from './eldering-dacostaplein-zuidwest-inventory.json';
import seInventory from './eldering-dacostaplein-zuidoost-inventory.json';
import dcsSource from './eldering-dacostastraat-6-8-footprints.json';
import dcsInventory from './eldering-dacostastraat-6-8-inventory.json';

/**
 * C.H. Eldering's 1905 housing round the Da Costaplein (Da Costabuurt, Amsterdam-West; ordekaart object 15308, orde 1,
 * 28 BAG panden). The plein is a circus: the Da Costastraat (north-south) and the Allard Piersonstraat (east-west) cross it,
 * and four quadrant blocks stand round it with curved fronts on the plein and straight legs down the two streets. One model
 * per quadrant on the whole complex's frame (block-complex-prepare --complex --surface-pand --party=shell --foot-to-ground);
 * two quadrants to a model came to 90k triangles and 1.3 MB with every window under its arch:
 *  - eldering-dacostaplein-noordwest (12 panden): Da Costaplein 2-12 even, Allard Piersonstraat 12-16, Da Costastraat 12-16
 *    and 6-8;
 *  - eldering-dacostaplein-noordoost (3 panden): Da Costaplein 1 and 3, Allard Piersonstraat 10;
 *  - eldering-dacostaplein-zuidwest (6 panden): Da Costaplein 14-20 even, Allard Piersonstraat 11-13, Da Costastraat 18-20;
 *  - eldering-dacostaplein-zuidoost (7 panden): Da Costaplein 7-15 odd, Allard Piersonstraat 5-7, Da Costastraat 19-21.
 *
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0; recording_2025-07-03_10-58-37_*, 50 px per metre, the crop's
 * foot at the street) of scripts/landmarks/eldering-dacostaplein-*-brief.md, wall by wall in the inventories:
 *  - four storeys of dark brown brick in the late-19th-century city-expansion manner: tall two-light windows with top lights
 *    under shallow segmental brick arches over a recessed dark tympanum, a red-brown rowlock ring on every arch, red-brown
 *    courses under the sills of the upper storeys; the ground storey under arches too (doors under fanlights); window rows
 *    [0.8, 2.95], [4.1, 6.3], [7.35, 9.5], [10.65, 12.7] (arch crowns);
 *  - a corbelled brick frieze under a white gutter at 13.3-14.2 m, a slate mansard over it;
 *  - balcony stacks with black iron railings on concrete slabs over the first to third storeys;
 *  - rounded and stepped corner pavilions at the street corners with a neck gable (zuid w03-257, w05-339);
 *  - the north-east quadrant is different: salmon-red brick with grey stone blocks at the window corners and a white bracket
 *    cornice, and Da Costaplein 3 faces the plein in cream brick with a white two-storey oriel (noord w09-225, w12-211, w16-199).
 * Court sides (no panorama) take a plain window grid.
 */
const C = {brick: 'brick', red: 'red', tymp: 'greyBrick', salmon: 'pink', cream: 'ochre', stone: 'stone', frame: 'frame',
  paint: 'concrete', roof: 'slate', glass: 'glass', door: 'bronze', iron: 'dark'} as const satisfies Record<string, Col>;

type Src = Shell & {bagId: string; extraBagIds: string[]; nativeRings: number[][][]; complexRings: number[][][]; anchor: [number, number]};
type Part = 'noordwest' | 'noordoost' | 'zuidwest' | 'zuidoost' | 'dcs68';
type Inv = {walls: {tag: string; bearing: number; lengthM: number; centre?: number[] | null; evidence: string}[]};

/** Window rows: [sill, springing, crown] over the pavement (m). */
const ROWS: [number, number, number][] = [[0.8, 2.62, 2.95], [4.1, 6.0, 6.3], [7.35, 9.2, 9.5], [10.65, 12.4, 12.7]];
const PITCH = 1.95, WIN_W = 1.1;
const SASH = (h: number, cols = 2): OpenOpts => ({depth: 0.16, edge: 0.07, bar: 0.05, frame: C.frame, cols, bars: [h - 0.55]});
/** a window with its segmental arch: the glazed opening to the springing, then the recessed tympanum under the brick ring */
function archWin(s: number, w: number, r: [number, number, number], cols = 2): Win[] {
  const [y0, ys, yc] = r;
  return [{s, w, y: [y0, yc], o: {...SASH(ys - y0, cols), cols: 1, colsAt: cols > 1 ? [w / 2] : [], bars: [ys - y0]},
    head: {spring: ys, seg: 2, segmental: true}}];
}

/**
 * A front read off its rectified crop: `a`, `b` its ends left to right as seen from the street (complex frame, the 3DBAG foot
 * line), `els` its elements at s metres from `a` (the crop's x over 50 px per metre), `k:s` or `k:s/w`:
 *  c  a window column on the three upper storeys (w default 1.1);  C  a wide three-light column (w given);
 *  u1, u2, u3  a window on that upper storey only;  g  a ground window under its arch;  G  a wide ground window;
 *  d  a door under a fanlight;  e  a door under a shop canopy (no fanlight);  D  a double door;  S  a shop window (w given);
 *  b  a balcony stack over the three upper storeys (w given); b1, b2, b3 one balcony under that storey;
 *  m  a white dormer on the mansard;  a  a gable's attic window;  o  a white two-storey oriel (w given).
 * A front with no ground element takes a ground window under each column.
 */
type Note = {tag: string; a: P2; b: P2; els: string;
  /** windows square-headed (the north-east quadrant's salmon fronts) or under segmental arches; absent: as the quadrant's brick */
  flat?: boolean};
type El = {k: string; s: number; w: number};
const parseEls = (els: string): El[] => els.split(/\s+/).filter(Boolean).map(e => {
  const [k, v] = e.split(':'), [s, w] = v.split('/').map(Number);
  return {k, s, w: w || (k === 'D' ? 1.6 : k === 'd' || k === 'e' ? 1.0 : k === 'm' ? 1.4 : k === 'a' ? 0.9 : WIN_W)};
});
const UPPER = ROWS.slice(1);
const SILL_Y = [3.95, 7.2, 10.5];

/** The plein's circle (complex frame): centre and the radius of the quadrant fronts. */
const PLEIN: P2 = [3, 1], PLEIN_R = 28;
const isPlein = (w: WallGeom) => {
  const dx = PLEIN[0] - w.cx, dz = PLEIN[1] - w.cz, d = Math.hypot(dx, dz);
  return Math.abs(d - PLEIN_R) < 6 && (w.n[0] * dx + w.n[1] * dz) / d > 0.75;
};

/** The inventory's walls in the native frame: a 3DBAG piece on an `inferred` wall is a court side. */
function wallLines(inv: Inv, anchor: [number, number]) {
  const [lo, la] = anchor, k = Math.cos(la * Math.PI / 180) * 111320;
  return inv.walls.filter(w => w.centre).map(w => {
    const b = w.bearing * Math.PI / 180, n: P2 = [Math.sin(b), -Math.cos(b)], u: P2 = [-n[1], n[0]];
    return {tag: w.tag, photo: w.evidence === 'photo', c: [(w.centre![0] - lo) * k, -(w.centre![1] - la) * 111250] as P2, n, u, half: w.lengthM / 2};
  });
}
type Line = ReturnType<typeof wallLines>[number];
const lineOf = (lines: Line[], w: WallGeom) => lines.find(L => w.n[0] * L.n[0] + w.n[1] * L.n[1] > 0.95
  && Math.abs((w.cx - L.c[0]) * L.n[0] + (w.cz - L.c[1]) * L.n[1]) < 1.5 && Math.abs((w.cx - L.c[0]) * L.u[0] + (w.cz - L.c[1]) * L.u[1]) < L.half + 0.5);

function inRing(x: number, z: number, r: number[][]) {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, zi] = r[i], [xj, zj] = r[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * Walls the brief took for exposed that stand against a neighbour outside the complex: the south side of Da Costastraat 6-8
 * against no. 10 (pand 0363100012075947, as tall; the 2025 view up the Da Costastraat shows the street fronts run on).
 */
const PARTY: Record<Part, string[]> = {noordwest: [], noordoost: [], zuidwest: [], zuidoost: [], dcs68: ['w01-177']};

/** Fronts read off their crops (Note); the rest of each quadrant's street and plein pieces take windows spaced at 1.95 m. */
const NOTES: Record<Part, Note[]> = {
  noordwest: [
    /** Allard Piersonstraat 16-12 (w01-158, recording_2025-07-03_10-58-37_00696): the balcony stacks of no. 16 and 14, the
     * portiek's double door, the shop window at the plein corner, white dormers over no. 14 and 12. */
    {tag: 'w01-158', a: [-48.71, 15.21], b: [-23.43, 5.0], els:
      'c:1.2 c:3.3 c:4.4 c:7.2 c:8.8 c:11.0 c:12.8 c:14.4 c:16.4 c:18.1 c:20.5 c:22.4 c:25.0 ' +
      'g:1.0 G:3.9/2.0 g:7.2 g:8.8 D:10.9 g:12.8 g:14.3 g:16.3 g:18.0 d:20.3 g:22.3 S:24.9/1.8 b:3.85/4.5 b:16.4/2.4 m:12.8 m:22.0'},
    /** Da Costastraat 16-12 (w02-88, _00588): the wide windows of no. 16, the neck gable of no. 14 with its attic window and
     * balcony stack, the balcony stack of no. 12, two white dormers. */
    {tag: 'w02-88', a: [-2.64, -27.05], b: [-3.49, -51.25], els:
      'c:4.0 C:7.9/1.8 c:10.5 c:12.6 c:14.6 c:16.2 c:18.2 c:20.4 c:22.4 ' +
      'S:2.2/2.6 g:7.1 g:8.9 d:10.6 G:12.6/1.6 g:14.6 g:16.2 g:18.1 g:19.9 D:22.0 b:14.6/2.1 b:20.4/2.4 a:14.6/1.0 m:8.0 m:20.1'},
  ],
  noordoost: [
    /** Da Costaplein 3's plein face in cream brick (w05-211, recording_2025-07-03_10-58-37_00582): three windows a storey under
     * red segmental arches, the white oriel in the middle, a double door and two windows in the brown ground storey. */
    {tag: 'w05-211', a: [18.63, -25.85], b: [24.7, -22.2], flat: false, els: 'c:1.4/1.2 c:5.6/1.2 u3:3.6/1.2 D:1.3/1.5 g:3.6/1.2 g:5.6/1.2 o:3.6/2.0'},
    /** Da Costaplein 1 on the Da Costastraat (w03-268, _00586): the cream stair strip with narrow lights, two salmon window
     * columns under the white bracket cornice, two dormers. */
    {tag: 'w03-268', a: [12.34, -35.74], b: [12.61, -27.93], els: 'c:0.95/0.6 c:3.2 c:5.8 e:0.85 g:3.2 g:5.8 m:3.1 m:5.7'},
    /** Da Costaplein 1's corner face (w06-199, _00582): one wide arched three-light window a storey over the shop front. */
    {tag: 'w06-199', a: [12.61, -27.93], b: [18.63, -25.86], flat: false, els: 'C:2.7/1.6 e:0.9 S:4.0/3.0'},
  ],
  zuidwest: [
    /** Da Costastraat 20 and Da Costaplein 20 (w01-77, _00683): the balcony stack, two shop windows at the plein corner, three
     * white dormers. */
    {tag: 'w01-77', a: [8.87, 46.28], b: [5.42, 31.33], els:
      'c:0.9 c:2.8 c:4.6 c:6.3 c:8.6 c:10.9 c:13.6 d:0.9 g:2.8 g:4.6 d:6.3 g:8.6 S:11.1/1.6 S:13.3/1.8 b:2.8/2.0 m:2.7 m:8.2 m:10.9'},
  ],
  zuidoost: [
    /** Da Costastraat 21 and Da Costaplein 15 (w01-257, _00683): the corner pavilion's wide windows under its neck gable,
     * a second gable with an attic window, the balcony stack, the shop window and the double door. */
    {tag: 'w01-257', a: [20.0, 27.97], b: [22.8, 40.1], els:
      'C:1.9/1.9 c:5.1 c:7.4 c:9.5 c:11.5 S:1.9/1.9 d:5.1 g:7.4 g:9.5 D:11.5 b:9.5/1.6 a:1.8 a:9.4'},
    /** Allard Piersonstraat 5-7 and Da Costaplein 7 (w03-339, _00576): the balconies of the first and second storeys, the
     * corner pavilion's wide windows under its neck gable. */
    {tag: 'w03-339', a: [47.3, -6.86], b: [36.0, -2.52], els:
      'c:1.5 c:3.4 c:5.2 c:7.2 C:10.2/1.9 D:1.2 g:3.4 g:5.2 d:7.2 G:10.2/1.9 b1:3.4/2.1 b2:3.4/2.1 a:10.2'},
  ],
  dcs68: [
    /** Da Costastraat 6-8 (w02-87, _00592): the neck gable of no. 8 with its attic window and balcony stack, no. 6's balcony
     * stack and white dormer, the shop fronts in the ground storey. */
    {tag: 'w02-87', a: [-3.35, -57.78], b: [-3.98, -69.74], els:
      'c:1.1 c:2.9 c:4.6 c:6.8 c:8.6 c:10.4 d:0.75 S:3.0/3.0 S:8.4/3.6 d:11.3 b:2.9/2.1 b:8.6/2.0 a:2.9 m:8.7'},
  ],
};

/** The north-east quadrant (Da Costaplein 1 and 3, Allard Piersonstraat 10): salmon brick; Da Costaplein 3's plein face cream. */
const NE_PANDS = new Set(['0363100012166499', '0363100012158339', '0363100012158742']);
const CREAM_PAND = '0363100012158339';

/**
 * Two members' walls standing back to back on one party line (3DBAG keeps both where the BAG outlines leave a sliver between
 * the houses: Da Costaplein 4 / 6, 0.1 m apart) face each other and close nothing: both go (the shorter only, where the
 * longer runs on past it). leliman-tugela's dropDoubledWalls
 * (same-facing doubles) took the short facets of the plein's curve for doubles and opened 0.7-1.2 m slots in it.
 */
export function dropBackToBack<S extends {type: string; rings: number[][][]}>(surfs: S[], pands: number[]): {surfaces: S[]; pands: number[]} {
  type G = {n: P2; off: number; t0: number; t1: number};
  const geo: (G | null)[] = surfs.map(sf => {
    if (sf.type !== 'WallSurface') return null;
    const r = sf.rings[0];
    let nx = 0, nz = 0;
    for (let k = 0; k < r.length; k++) { const a = r[k], c = r[(k + 1) % r.length]; nx += (a[1] - c[1]) * (a[2] + c[2]); nz += (a[0] - c[0]) * (a[1] + c[1]); }
    const nl = Math.hypot(nx, nz);
    if (nl < 1e-6) return null;
    const n: P2 = [nx / nl, nz / nl], tg: P2 = [n[1], -n[0]], ts = r.map(p => p[0] * tg[0] + p[2] * tg[1]);
    return {n, off: r.reduce((a, p) => a + p[0] * n[0] + p[2] * n[1], 0) / r.length, t0: Math.min(...ts), t1: Math.max(...ts)};
  });
  const drop = new Set<number>();
  geo.forEach((a, i) => geo.forEach((c, j) => {
    if (!a || !c || j <= i || pands[i] === pands[j] || a.n[0] * c.n[0] + a.n[1] * c.n[1] > -0.98) return;
    if (Math.abs(a.off + c.off) > 0.15) return;
    // c's t runs the other way along the shared line
    const c0 = -c.t1, c1 = -c.t0, ov = Math.min(a.t1, c1) - Math.max(a.t0, c0);
    const la = a.t1 - a.t0, lc = c1 - c0;
    if (ov < 0.9 * Math.min(la, lc)) return;
    // the same stretch: both go; one running on past the other (zuidoost, the Allard Piersonstraat 7 / Da Costaplein 9
    // line, 9.3 and 12.3 m): only the shorter goes, the longer still closes the run-on
    if (ov >= 0.9 * Math.max(la, lc)) { drop.add(i); drop.add(j); } else drop.add(la < lc ? i : j);
  }));
  return {surfaces: surfs.filter((_, i) => !drop.has(i)), pands: pands.filter((_, i) => !drop.has(i))};
}

function build(b: BuildingTools, raw0: Src, part: Part, inv: Inv) {
  const dd = dropBackToBack(raw0.surfaces as {type: string; rings: number[][][]}[], raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never])), pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Shell = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};
  const ids = [raw0.bagId, ...raw0.extraBagIds];
  const lines = wallLines(inv, raw0.anchor);
  const pandAt = (w: WallGeom) => {
    const x = w.cx - w.n[0] * 0.4, z = w.cz - w.n[1] * 0.4, k = raw0.nativeRings.findIndex(r => inRing(x, z, r));
    return k < 0 ? '' : ids[k];
  };
  const brickOf = (w: WallGeom): Col => {
    const p = pandAt(w);
    if (!NE_PANDS.has(p)) return C.brick;
    return p === CREAM_PAND && isPlein(w) ? C.cream : C.salmon;
  };
  const court = (w: WallGeom) => lineOf(lines, w)?.photo === false;
  // a wall facing into another member of the complex (a party line 3DBAG draws on both sides, back to back or a few cm apart)
  // is plain: its windows would be buried in the neighbour
  const facesMember = (w: WallGeom) => raw0.complexRings.some(r => inRing(w.cx + w.n[0] * 0.6, w.cz + w.n[1] * 0.6, r));
  const party = (w: WallGeom) => PARTY[part].includes(lineOf(lines, w)?.tag ?? '') || facesMember(w);

  /** the street and plein design: red courses under the upper sills, arched windows from the front's notes or spaced along it */
  const notes = NOTES[part].map(N => {
    const L = Math.hypot(N.b[0] - N.a[0], N.b[1] - N.a[1]), u: P2 = [(N.b[0] - N.a[0]) / L, (N.b[1] - N.a[1]) / L];
    return {...N, L, u, n: [-u[1], u[0]] as P2, el: parseEls(N.els)};
  });
  // the kit's frame of a wall starts at its ring's least t along tangent (n.z, -n.x); cx, cz are the ring's vertex average
  // (hand-block-kit wallInfo), off the middle for a ring with an extra vertex, so the start comes from the ring itself
  const rings = new Map<string, number[][]>();
  for (const sf of src.surfaces) if (sf.type === 'WallSurface') {
    const r = sf.rings[0];
    rings.set(`${(r.reduce((a, q) => a + q[0], 0) / r.length).toFixed(4)},${(r.reduce((a, q) => a + q[2], 0) / r.length).toFixed(4)}`, r);
  }
  const noteOf = (w: WallGeom) => {
    const tg: P2 = [w.n[1], -w.n[0]], r = rings.get(`${w.cx.toFixed(4)},${w.cz.toFixed(4)}`);
    const t0 = r ? Math.min(...r.map(q => q[0] * tg[0] + q[2] * tg[1])) : w.cx * tg[0] + w.cz * tg[1] - w.len / 2, off = w.cx * w.n[0] + w.cz * w.n[1];
    const start: P2 = [tg[0] * t0 + w.n[0] * off, tg[1] * t0 + w.n[1] * off];
    for (const N of notes) {
      if (w.n[0] * N.n[0] + w.n[1] * N.n[1] < 0.95) continue;
      if (Math.abs((w.cx - N.a[0]) * N.n[0] + (w.cz - N.a[1]) * N.n[1]) > 1.2) continue;
      const s0 = (start[0] - N.a[0]) * N.u[0] + (start[1] - N.a[1]) * N.u[1];
      if (s0 + w.len < 0.3 || s0 > N.L - 0.3) continue;
      return {N, s0};
    }
    return null;
  };
  /** A white dormer on the mansard, its front 1.35 m behind the wall line (nearer, the openings gate takes the wall below for
   * its host) on the roof as 3DBAG measures it there; none where the roof under it is not one slope. */
  const dormer = (bb: BuildingTools, F: FR, t: number, wd: number) => {
    const out = -1.35, depth = 1.6, roofAt = (tt: number, o: number) => roofHeightAt(src.surfaces as never,
      F.f.origin[0] + F.f.tangent[0] * tt + F.f.n[0] * o, F.f.origin[1] + F.f.tangent[1] * tt + F.f.n[1] * o);
    const fr = [t - wd / 2 + 0.1, t, t + wd / 2 - 0.1].map(tt => roofAt(tt, out)), back = roofAt(t, out - depth);
    if (fr.some(y => y === null) || back === null) return;
    const yF = Math.max(...(fr as number[]));
    if (yF > 16 || back < yF + 0.9 || yF - Math.min(...(fr as number[])) > 0.5) return;
    const y0 = yF - 0.1, y1 = Math.min(yF + 1.45, back + 0.2);
    if (y1 - y0 < 1.1) return;
    stripDormer(bb, F, {t0: t - wd / 2, t1: t + wd / 2, y0, y1, out, depth, wall: C.paint, cap: C.paint,
      lights: [{s: t, w: wd - 0.45, y: [y0 + 0.22, y1 - 0.18], o: {depth: 0.08, edge: 0.06, frame: C.frame, cols: 2}}]});
  };
  /** noted extras (balconies, dormers, attic windows, the oriel) already drawn: two coplanar pieces would draw them twice */
  const drawn = new Set<string>();
  const street = (w: WallGeom): Zone => {
    const c = brickOf(w), ne = c !== C.brick, hit = noteOf(w);
    // the stone plinth; on a front with doors and shop windows read off its crop it stops at 0.1 m so they reach the pavement
    // (an opening is cut within one band)
    const plinth = hit?.N.el.some(e => 'dDeS'.includes(e.k)) ? 0.1 : 0.55;
    const bands: [number, Col][] = c === C.cream ? [[plinth, C.stone], [3.3, C.brick], [99, c]] : ne ? [[plinth, C.stone], [99, c]]
      : [[plinth, C.stone], [3.75, c], [3.9, C.red], [7.0, c], [7.15, C.red], [10.3, c], [10.45, C.red], [99, c]];
    const fits = (r: [number, number, number]) => r[2] < w.yt - 0.3;
    const wins: Win[] = [];
    // the north-east quadrant's windows are square-headed under stone corner blocks (noordoost w03-268), the rest arched
    const flat = hit?.N.flat ?? ne;
    const win = (t: number, ww: number, r: [number, number, number], cols = 2): Win[] => (flat
      ? [{s: t, w: ww, y: [r[0], r[1] + 0.1], o: SASH(r[1] + 0.1 - r[0], cols)}] : archWin(t, ww, r, cols));
    const here = hit ? hit.N.el.map(e => ({...e, t: e.s - hit.s0})).filter(e => e.t > -0.3 && e.t < w.len + 0.3) : [];
    if (hit) {
      // an element read across a party seam (the crop's reading is good to about 0.5 m) moves wholly onto the piece holding
      // its centre: the kit cuts no opening across a piece end
      const all = hit.N.el.map(e => ({...e, t: e.s - hit.s0})).filter(e => e.t >= 0 && e.t < w.len && e.w < w.len - 0.14)
        .map(e => ({...e, t: Math.min(Math.max(e.t, e.w / 2 + 0.07), w.len - e.w / 2 - 0.07)}));
      const inside = (t: number, ww: number) => t - ww / 2 > 0.06 && t + ww / 2 < w.len - 0.06;
      const ground = hit.N.el.some(e => 'gGdDeS'.includes(e.k));
      for (const e of all) {
        if (!inside(e.t, e.w)) continue;
        if (e.k === 'd' || e.k === 'D') {
          wins.push({s: e.t, w: e.w, y: [0.16, 2.3], o: {depth: 0.22, edge: 0.07, frame: C.frame, back: C.door, cols: e.k === 'D' ? 2 : 1}});
          wins.push({s: e.t, w: e.w, y: [2.38, ROWS[0][2]], o: {depth: 0.16, edge: 0.06, frame: C.frame}, head: {spring: ROWS[0][1], seg: 2, segmental: true}});
        } else if (e.k === 'e') wins.push({s: e.t, w: e.w, y: [0.16, 2.45], o: {depth: 0.22, edge: 0.07, frame: C.frame, back: C.door}});
        else if (e.k === 'S') wins.push({s: e.t, w: e.w, y: [0.45, 2.9], o: {depth: 0.2, edge: 0.08, frame: C.iron, cols: Math.max(1, Math.round(e.w / 1.2)), bars: [1.95]}});
        else if (e.k === 'g' || e.k === 'G') { if (fits(ROWS[0])) wins.push(...win(e.t, e.w, ROWS[0], e.k === 'G' ? 3 : 2)); }
        else if (e.k === 'c' || e.k === 'C') {
          for (const r of UPPER) if (fits(r)) wins.push(...win(e.t, e.w, r, e.k === 'C' ? 3 : 2));
          if (!ground && fits(ROWS[0])) wins.push(...win(e.t, e.w, ROWS[0], e.k === 'C' ? 3 : 2));
        } else if (/^u[123]$/.test(e.k)) { const r = UPPER[Number(e.k[1]) - 1]; if (fits(r)) wins.push(...win(e.t, e.w, r)); }
      }
    } else {
      const n = Math.max(1, Math.round(w.len / PITCH)), p = w.len / n, ww = Math.min(WIN_W, p - 0.5);
      if (ww >= 0.45) for (let k = 0; k < n; k++) for (const r of ROWS) if (fits(r)) wins.push(...win((k + 0.5) * p, ww, r, ww > 0.8 ? 2 : 1));
    }
    return {bands, rows: [], wins, extra: (bb, F) => {
      if (w.yt > 12.95) {
        // the corbelled frieze and the white gutter at the eaves (zuid w01-77, w05-339; the north-east quadrant: a white
        // bracket cornice); 3DBAG's eaves stand at 13.0-14.3 m, the crops at about 13.9 m
        const ye = Math.min(w.yt, 14.0);
        slab(bb, F.f, w.len / 2, ye - 0.72, w.len, 0.5, 0.1, ne ? C.paint : C.tymp);
        slab(bb, F.f, w.len / 2, ye - 0.2, w.len + 0.1, 0.3, 0.35, C.paint, -0.05);
      }
      const rail = {slab: C.paint, rail: C.iron, railH: 0.95, slabT: 0.16, sides: true, barSpacing: 0.24};
      if (hit) {
        for (const e of here) {
          if (e.t < 0 || e.t > w.len || drawn.has(`${hit.N.tag}:${e.k}:${e.s}`)) continue;
          drawn.add(`${hit.N.tag}:${e.k}:${e.s}`);
          if (e.k === 'b') for (const y of SILL_Y) balcony(bb, F, e.t - e.w / 2, e.w, 0.75, y, rail);
          else if (/^b[123]$/.test(e.k)) balcony(bb, F, e.t - e.w / 2, e.w, 0.75, SILL_Y[Number(e.k[1]) - 1], rail);
          else if (e.k === 'm' && w.yt > 12.95) dormer(bb, F, e.t, e.w);
          else if (e.k === 'o') {
            // Da Costaplein 3's white oriel over the first and second storeys (noordoost w05-211): a box 0.6 m out on a
            // bracket, a two-light window on each storey's front
            slab(bb, F.f, e.t, 3.0, e.w * 0.6, 0.3, 0.45, C.paint);
            slab(bb, F.f, e.t, 3.3, e.w, 7.3, 0.6, C.paint);
            slab(bb, F.f, e.t, 10.6, e.w + 0.2, 0.18, 0.72, C.paint);
            for (const r of [ROWS[1], ROWS[2]]) slab(bb, F.f, e.t, r[0], e.w - 0.5, r[1] - r[0] + 0.1, 0.1, C.glass, 0.55);
          } else if (e.k === 'a' && w.yt > 15) {
            slab(bb, F.f, e.t, 14.4, e.w + 0.16, 1.3, 0.06, C.frame);
            slab(bb, F.f, e.t, 14.48, e.w, 1.14, 0.06, C.glass, 0.04);
          }
        }
      } else if (part !== 'noordoost' && isPlein(w) && w.len >= 4.5 && w.yt > 12.8) for (const y of SILL_Y) balcony(bb, F, w.len / 2 - 1.2, 2.4, 0.75, y, rail);
    }};
  };
  const courtZone = (w: WallGeom): Zone => {
    const n = Math.max(1, Math.round(w.len / 2.6)), p = w.len / n, ww = Math.min(1.2, p - 0.6), wins: Win[] = [];
    if (ww >= 0.45) for (let k = 0; k < n; k++) for (const r of ROWS) if (r[1] < w.yt - 0.6) wins.push({s: (k + 0.5) * p, w: ww, y: [r[0], r[1]], o: {...SASH(r[1] - r[0], 1), bars: []}});
    return {bands: [[99, brickOf(w)]], rows: [], wins};
  };

  buildHandBlock(b, {
    src, fronts: [], wall: C.brick, roof: C.roof, ledge: C.paint, setbackAbove: 13.5, setbackColour: C.roof,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    wallFor: brickOf,
    roofFor: s => (roofSlope(s) > 12 ? C.roof : C.roof),
    zoned: w => (w.yb > 1 ? null : court(w) ? courtZone(w) : street(w)),
    plain: w => w.yt - w.yb < 2.6 || w.len < 0.9 || party(w),
  });
  flushFaces(b);
}

const PARTS: Record<string, {part: Part; src: unknown; inv: unknown}> = {
  'eldering-dacostaplein-noordwest': {part: 'noordwest', src: nwSource, inv: nwInventory},
  'eldering-dacostaplein-noordoost': {part: 'noordoost', src: neSource, inv: neInventory},
  'eldering-dacostaplein-zuidwest': {part: 'zuidwest', src: swSource, inv: swInventory},
  'eldering-dacostaplein-zuidoost': {part: 'zuidoost', src: seSource, inv: seInventory},
  'eldering-dacostastraat-6-8': {part: 'dcs68', src: dcsSource, inv: dcsInventory},
};
export const ELDERING_DACOSTA_IDS = ['eldering-dacostaplein-noordwest', 'eldering-dacostaplein-noordoost', 'eldering-dacostaplein-zuidwest',
  'eldering-dacostaplein-zuidoost', 'eldering-dacostastraat-6-8'] as const;
export const buildEldering = (id: string) => (_w: number, _d: number, b: BuildingTools) => {
  const P = PARTS[id];
  build(b, P.src as Src, P.part, P.inv as Inv);
};
