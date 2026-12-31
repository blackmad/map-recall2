import type {BuildingTools} from './cultural-builders';
import {roofHeightAt, slab} from './nearbar-kit';
import {band, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {longBand, orielFacetBands, orielFacetLedges, orielFacetWins, roofSlope, stripDormer, type OrielFacetStack, type Win} from './hand-block-kit';
import {build, runTop, type Row, type Style} from './harmoniehof-flats-builder';
import {type Run, type Shell} from './harmoniehof-builder';
import {grounded, partyWall} from './epen-bertelman-builder';
import polygonClipping, {type Polygon} from 'polygon-clipping';
import {mansardShell} from './mansard-roof';
import oostSource from './baanders-roosevelt-oost-footprints.json';
import middenSource from './baanders-roosevelt-midden-footprints.json';
import westSource from './baanders-roosevelt-west-footprints.json';
import maasSource from './baanders-roosevelt-maasstraat-footprints.json';

/**
 * H.A.J. and J. Baanders' 1933-34 housing on the south-east side of the Rooseveltlaan (Rivierenbuurt, Plan Zuid; ordekaart
 * object 10884, gemeentelijk monument 222206; 37 BAG panden in artifacts/blocks/candidates.json, two of them, 0363100012119692
 * and 0363100012123521, drawn in the building tiles by the OSM ways w277307514 and w277307550, which carry those BAG refs).
 * Split along the 300 m front on the whole complex's frame (block-complex-prepare --complex --surface-pand --party=shell
 * --foot-to-ground):
 *  - baanders-roosevelt-oost: Rooseveltlaan 69-99 with the Waalstraat corner (8 panden);
 *  - baanders-roosevelt-midden: Rooseveltlaan 101-131 (8);
 *  - baanders-roosevelt-west: Rooseveltlaan 133-163 (8);
 *  - baanders-roosevelt-maasstraat: Rooseveltlaan 165-189 with the corner tower, Maasstraat 135-151 and Uiterwaardenstraat
 *    282-284 (13).
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of the briefs (scripts/landmarks/baanders-roosevelt-*-brief.md)
 * and the register text (222206): five storeys of brown brick over a high natural-stone base, the top one a mezzanine of small
 * windows under a broad white eaves; per pair of panden one stretch of wall (12.3-12.9 m) between two canted oriels, with
 * the portiek in its middle: stone stoop stairs up into an open stair under a tall dark grille light between rusticated stone
 * blocks, a balcony on the second floor over it, six windows on each upper storey, two ground windows and two stained doors in
 * the stone base. The oriels (1.9 m front, 0.86 m canted cheeks, 0.75 m out) run through four storeys and stand in pairs
 * 1.3 m apart at the pand pairs' ends.
 */
const WIN = (o: Partial<OpenOpts>): OpenOpts => ({depth: 0.16, edge: 0.07, bar: 0.07, ...o});
/** White sash window: two lights over one, the meeting rail at 0.55 of the height (w05-330). */
const SASH = (h: number, cols = 2): OpenOpts => WIN({frame: 'frame', cols, bars: [0.55 * h], sill: 'stone'});

/** Heights over the pavement (m), w05-330 (recording_2025-07-14_11-54-16_02038, 49.8 px/m). */
const H = {
  stone: 2.7, band: [3.85, 4.38] as Row, ground: [1.0, 2.6] as Row, door: [0.4, 2.6] as Row,
  rows: [[3.95, 5.72], [6.9, 8.7], [9.9, 11.6]] as Row[], mezz: [13.25, 14.0] as Row, eaves: 14.45,
};

const bearing = (e: {n: number[]}) => (Math.atan2(e.n[0], -e.n[1]) * 180 / Math.PI + 360) % 360;
const diff = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
type Kind = 'unit' | 'orielFront' | 'orielSide' | 'back' | 'other' | 'maas' | 'maasOriel' | 'maasOrielSide' | 'glassOriel' | 'towerStrip'
  | 'kop' | 'wing' | 'waal' | 'corner';
/**
 * A run's design, by its facing, length and place on the complex frame (x east, z south from the mean of the 37 panden):
 * the Rooseveltlaan front faces 330, the Maasstraat front 240 (x < -90), the Uiterwaardenstraat end 150 (z > 85), the Waalstraat
 * end 60 (x > 140).
 */
function kindOf(e: Run): Kind {
  const br = bearing(e), top = runTop(e) ?? 0, mz = (e.a[1] + e.b[1]) / 2, mx = (e.a[0] + e.b[0]) / 2;
  if (diff(br, 330) < 12 && e.len > 10.5 && e.len < 13.8) return 'unit';
  if (diff(br, 330) < 12 && e.len > 0.7 && e.len < 0.95 && top > 19) return 'towerStrip';
  if (diff(br, 330) < 12 && e.len > 1.5 && e.len < 2.4) return 'orielFront';
  if (diff(br, 330) < 12 && e.len > 3.4 && e.len < 4.2 && mx > 140) return 'corner';
  if ((diff(br, 270) < 15 || diff(br, 30) < 15) && e.len > 0.6 && e.len < 1.1) return 'orielSide';
  if (diff(br, 60) < 12 && e.len > 12 && mx > 140) return 'waal';
  if (diff(br, 240) < 15 && e.len > 1.5 && e.len < 2.2 && top > 14.5) return 'glassOriel';
  if (diff(br, 240) < 15 && e.len > 1.5 && e.len < 2.2) return 'maasOriel';
  if ((diff(br, 180) < 15 || diff(br, 300) < 15) && e.len > 0.5 && e.len < 1.1 && mx < -90) return 'maasOrielSide';
  if (diff(br, 240) < 15 && e.len >= 2.2 && mx < -90) return 'maas';
  if (diff(br, 150) < 15 && mz > 85 && e.len > 8 && e.len < 10) return 'kop';
  if (diff(br, 150) < 15 && mz > 85) return 'wing';
  if (diff(br, 150) < 15) return 'back';
  return 'other';
}

/** Maasstraat (maas-n, TMX7316010203-002914_pano_0001_000092, 2023-01): a natural-stone shop storey to 3.6 m, three storeys of
 * two-light sashes, the eaves at 12.3 m under a pantile roof. */
const M = {stone: 3.6, rows: [[4.4, 5.9], [7.3, 8.8], [10.2, 11.5]] as Row[]};
const pitchCols = (len: number, pitch: number, w: number) => {
  const n = Math.max(1, Math.floor((len - 0.4) / pitch)), out: number[] = [];
  if (len < w + 0.5) return out;
  for (let k = 0; k < n; k++) out.push((len - n * pitch) / 2 + (k + 0.5) * pitch);
  return out;
};
function maasWins(e: Run): Win[] {
  const out: Win[] = [];
  for (const s of pitchCols(e.len, 2.7, 1.25)) {
    for (const y of M.rows) out.push({s, w: 1.25, y, o: SASH(y[1] - y[0])});
    out.push({s, w: 2.0, y: [0.5, 3.0], o: WIN({frame: 'dark', back: 'dark', cols: 2, depth: 0.2, bars: [2.3]})});
  }
  return out;
}
/** The Uiterwaardenstraat gable (w01-150, recording_2025-07-14_11-54-16_01048): shop windows in the stone base, a first-floor
 * balcony across the front, a pair of balconies over it on the second and third floors with doors between sash windows. */
function kopWins(e: Run): Win[] {
  const L = e.len, out: Win[] = [];
  for (const s of [L * 0.17, L * 0.86]) for (const y of M.rows) out.push({s, w: 1.1, y, o: SASH(y[1] - y[0])});
  for (const s of [L * 0.4, L * 0.6]) for (const y of M.rows) out.push({s, w: 1.0, y: [y[0] - 0.5, y[1]], o: WIN({frame: 'frame', cols: 1, bars: [1.4], back: 'dark'})});
  out.push({s: L * 0.25, w: 2.6, y: [0.5, 3.0], o: WIN({frame: 'dark', back: 'dark', cols: 2, depth: 0.2})});
  out.push({s: L * 0.62, w: 3.6, y: [0.5, 3.0], o: WIN({frame: 'dark', back: 'dark', cols: 3, depth: 0.2})});
  return out;
}
/** The Uiterwaardenstraat wing (w02-149): wide bands of white windows on three storeys over the stone base, a dark double door. */
function wingWins(e: Run): Win[] {
  const out: Win[] = [];
  for (const s of pitchCols(e.len, 4.2, 3.2)) for (const y of M.rows) out.push({s, w: 3.2, y, o: WIN({frame: 'frame', cols: 4, bars: [0.7 * (y[1] - y[0])]})});
  for (const s of pitchCols(e.len, 4.2, 3.2)) out.push({s, w: 1.6, y: [0.3, 2.6], o: WIN({frame: 'frame', back: 'dark', cols: 2, depth: 0.2})});
  return out;
}
/** The Waalstraat end (review sheet chord wall 60, recording_2025-07-14_11-54-16_00124): four columns of two-light sashes on three
 * storeys and the mezzanine from its south-east end, a painted shop storey with the corner cafe's windows. */
function waalWins(e: Run): Win[] {
  const out: Win[] = [];
  for (const s of [2.2, 4.3, 6.3, 8.6, 10.6]) {
    for (const y of H.rows) out.push({s, w: 1.4, y, o: SASH(y[1] - y[0])});
    out.push({s, w: 1.0, y: H.mezz, o: WIN({frame: 'frame', cols: 2})});
  }
  for (const [s, w] of [[2.6, 2.2], [7.2, 3.4], [11.6, 3.2]]) out.push({s, w, y: [0.6, 3.2], o: WIN({frame: 'ochre', back: 'dark', cols: Math.round(w / 1.1), depth: 0.2, bars: [2.4]})});
  return out;
}
/** The corner pand's front over the cafe (w02-329 sheet, wall 322): two sash columns, the cafe's shop window. */
function cornerWins(e: Run): Win[] {
  const out: Win[] = [];
  for (const s of [e.len * 0.28, e.len * 0.72]) {
    for (const y of H.rows) out.push({s, w: 1.2, y, o: SASH(y[1] - y[0])});
    out.push({s, w: 1.0, y: H.mezz, o: WIN({frame: 'frame', cols: 2})});
  }
  out.push({s: e.len / 2, w: e.len - 0.8, y: [0.6, 3.2], o: WIN({frame: 'ochre', back: 'dark', cols: 3, depth: 0.2, bars: [2.4]})});
  return out;
}
/** The tower's narrow bay on the Rooseveltlaan (tower view, recording_2025-07-15_08-32-06_01733): sash windows on the second to
 * fourth storeys. */
const towerWins = (e: Run): Win[] => [...H.rows.slice(1), [12.6, 14.4] as Row].map((y): Win => ({s: e.len / 2, w: Math.min(0.6, e.len - 0.25), y, o: WIN({frame: 'frame', cols: 1, bars: [0.55 * (y[1] - y[0])]})}));
/** The glazed oriel on the tower's Maasstraat side: a band of steel-framed lights on every storey (register; now plastic). */
const glassWins = (e: Run): Win[] => [[4.2, 6.2], [7.1, 9.1], [10.0, 12.0], [12.9, 14.6]].map((y): Win => ({s: e.len / 2, w: e.len - 0.25, y: y as Row, o: WIN({frame: 'frame', cols: Math.max(1, Math.round(e.len / 0.6)), bars: [0.7 * (y[1] - y[0])], edge: 0.06})}));

/** The portiek unit (w05-330): offsets from the run's middle. */
function unitWins(e: Run): Win[] {
  const c = e.len / 2, out: Win[] = [];
  for (const sg of [-1, 1]) {
    for (const o of [2.42, 4.0]) {
      out.push({s: c + sg * o, w: 1.05, y: H.rows[0], o: SASH(H.rows[0][1] - H.rows[0][0])});
      out.push({s: c + sg * o, w: 1.05, y: H.rows[2], o: SASH(H.rows[2][1] - H.rows[2][0])});
      out.push({s: c + sg * o, w: 1.05, y: H.rows[1], o: SASH(H.rows[1][1] - H.rows[1][0])});
      out.push({s: c + sg * o, w: 1.0, y: H.mezz, o: WIN({frame: 'frame', cols: 2})});
    }
    // the balcony doors on the second floor and the windows over them
    out.push({s: c + sg * 0.8, w: 1.05, y: [6.7, H.rows[1][1]], o: WIN({frame: 'frame', cols: 2, bars: [1.45], back: 'dark'})});
    out.push({s: c + sg * 0.8, w: 1.05, y: H.rows[2], o: SASH(H.rows[2][1] - H.rows[2][0])});
    out.push({s: c + sg * 0.8, w: 1.0, y: H.mezz, o: WIN({frame: 'frame', cols: 2})});
    // the ground: a three-light window with top lights and a stained door in the stone base
    out.push({s: c + sg * 2.9, w: 2.0, y: H.ground, o: WIN({frame: 'frame', cols: 3, bars: [1.25], sill: 'stone'})});
    out.push({s: c + sg * 4.45, w: 0.72, y: H.door, o: WIN({frame: 'frame', back: 'ochre', cols: 1, depth: 0.22})});
  }
  // the open stair: a dark passage to the first landing and the tall grille light over it
  // (two cuts: the stone base and the brick band over it are separate band faces; a 10 cm stone lintel stays between them)
  out.push({across: true, s: c, w: 1.15, y: [0.62, H.stone - 0.06], o: {depth: 0.9, edge: 0.02, frame: 'stone', back: 'dark', cols: 1}});
  out.push({across: true, s: c, w: 1.15, y: [H.stone + 0.06, 3.8], o: {depth: 0.9, edge: 0.02, frame: 'brick', back: 'dark', cols: 1}});
  out.push({across: true, s: c, w: 1.05, y: [3.95, 5.72], o: WIN({frame: 'dark', back: 'dark', cols: 4, rows: 5, depth: 0.2, edge: 0.05, bar: 0.05})});
  return out;
}

/**
 * The Rooseveltlaan oriels' storeys (recording_2025-07-14_11-54-16_02052, thumbnail heading 150, 108 px/m on the front facet):
 * the window fills the facet but for 0.2 m granite piers at its canted corners, a granite zone 0.12 m round each window with a
 * 10 cm ledge 5 cm proud at its head and foot, and brick spandrels between; the white frames have a top light (bar 0.8 of the
 * height up the upper storeys, 0.72 on the ground). Lane gap-oriels-20261207: before, a 1.4 m two-light sash on brick and a
 * 0.3 m strip on each cheek read as flat windows between dark strips.
 */
const ORIEL: OrielFacetStack = {wins: [H.ground, ...H.rows], pad: [0.12, 0.12], zone: 'stone', field: 'brick', base: [[H.stone, 'stone']], pier: 0.2, ledge: {h: 0.1, d: 0.05}};
const orielSash = (h: number): OpenOpts => WIN({frame: 'frame', cols: 1, edge: 0.08, depth: 0.14, bars: [(h < 1.7 ? 0.72 : 0.8) * h]});
const orielFront = (e: Run): Win[] => orielFacetWins(e.len, ORIEL, orielSash);
const orielSide = (e: Run): Win[] => orielFacetWins(e.len, ORIEL, orielSash);

function runWins(e: Run): Win[] {
  const k = kindOf(e);
  if (process.env.BAANDERS_DEBUG) console.log('run', bearing(e).toFixed(0), e.len.toFixed(2), k, runTop(e)?.toFixed(1), e.a.map(v => v.toFixed(1)).join(','));
  switch (k) {
    case 'unit': return unitWins(e);
    case 'orielFront': return orielFront(e);
    case 'orielSide': return orielSide(e);
    case 'maasOriel': return M.rows.map((y): Win => ({s: e.len / 2, w: Math.min(1.4, e.len - 0.4), y, o: SASH(y[1] - y[0])}));
    case 'maasOrielSide': return M.rows.map((y): Win => ({s: e.len / 2, w: Math.max(0.3, e.len - 0.3), y, o: WIN({frame: 'frame', cols: 1, bars: [0.55 * (y[1] - y[0])]})}));
    case 'glassOriel': return glassWins(e);
    case 'towerStrip': return [];
    case 'maas': return maasWins(e);
    case 'kop': return kopWins(e);
    case 'wing': return wingWins(e);
    case 'waal': return waalWins(e);
    case 'corner': return cornerWins(e);
    case 'back': return backWins(e);
    // court walls of other facings (the Uiterwaardenstraat wing's back): the inferred garden grid
    default: return e.len > 5 ? backWins(e) : [];
  }
}

/** The garden side (no panorama: inferred): three window columns per pand storey, a door. */
function backWins(e: Run): Win[] {
  const out: Win[] = [], n = Math.max(1, Math.round((e.len - 0.8) / 3.2)), p = e.len / n;
  for (let k = 0; k < n; k++) {
    const s = (k + 0.5) * p;
    // the back of the Waalstraat corner steps down to 12 m in 3DBAG: no top storey there
    const low = (runTop(e) ?? 99) < 12.5;
    if (e.a[0] > 138 && e.a[0] < 141 && e.a[1] < -75) break; // its 3DBAG wall is a sloped piece the kit keeps plain
    for (const y of [[1.1, 2.7] as Row, ...H.rows].filter(y => !(low && y === H.rows[2]))) out.push({s, w: Math.min(1.5, p - 0.8), y, o: SASH(y[1] - y[0])});
  }
  return out;
}


/** An oriel in plan: its four outline points, base p0 -> p3 on the main front line, p1 -> p2 its front face. */
export type Oriel = {p: [number, number][]; pand: number};
const d2 = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/**
 * The canted oriels of the Rooseveltlaan fronts in the BAG rings: three consecutive edges of 0.7-1.05 m, 1.6-2.3 m and
 * 0.7-1.05 m, the middle one parallel to the base (p0 -> p3) and 0.5-1.0 m in front of it.
 */
export function findOriels(rings: number[][][]): Oriel[] {
  const out: Oriel[] = [];
  rings.forEach((r, pand) => {
    const n = r.length;
    for (let i = 0; i < n; i++) {
      const p0 = r[i], p1 = r[(i + 1) % n], p2 = r[(i + 2) % n], p3 = r[(i + 3) % n];
      const a = d2(p0, p1), b = d2(p1, p2), c = d2(p2, p3);
      if (a < 0.7 || a > 1.05 || c < 0.7 || c > 1.05 || b < 1.6 || b > 2.3) continue;
      const base = d2(p0, p3), u = [(p3[0] - p0[0]) / base, (p3[1] - p0[1]) / base];
      const off = (q: number[]) => Math.abs((q[0] - p0[0]) * u[1] - (q[1] - p0[1]) * u[0]);
      const par = Math.abs(((p2[0] - p1[0]) * u[0] + (p2[1] - p1[1]) * u[1]) / b);
      if (par < 0.99 || off(p1) < 0.5 || off(p1) > 1.0 || Math.abs(off(p1) - off(p2)) > 0.08 || base < b) continue;
      out.push({p: [p0, p1, p2, p3].map(q => [q[0], q[1]] as [number, number]), pand});
    }
  });
  return out;
}

/** Plane y = ax + bz + c through a planar ring (least squares over its vertices). */
function planeOf(r: number[][]): (x: number, z: number) => number {
  let sx = 0, sz = 0, sy = 0, sxx = 0, szz = 0, sxz = 0, sxy = 0, szy = 0;
  const n = r.length;
  for (const [x, y, z] of r) { sx += x; sz += z; sy += y; sxx += x * x; szz += z * z; sxz += x * z; sxy += x * y; szy += z * y; }
  const M = [[sxx, sxz, sx], [sxz, szz, sz], [sx, sz, n]], v = [sxy, szy, sy];
  const det = (m: number[][]) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D = det(M);
  if (Math.abs(D) < 1e-9) { const y = sy / n; return () => y; }
  const col = (k: number) => M.map((row, i) => row.map((x, j) => (j === k ? v[i] : x)));
  const A = det(col(0)) / D, B = det(col(1)) / D, C = det(col(2)) / D;
  return (x, z) => A * x + B * z + C;
}
const area2 = (r: number[][]) => { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length]; s += a[0] * c[1] - c[0] * a[1]; } return s / 2; };

/**
 * The oriels as built: 3DBAG carries them to the eaves (15.2-15.6 m), the panoramas show them stopping under the mezzanine
 * (w05-330: their flat tops at 12.75 m). Their walls are cut down to `top`, the roof planes lose the oriels' plan, a flat cap
 * closes each oriel at `top`, and a wall on the main front line stands from `top` to the roof edge over the oriel's base.
 */
export function cutOriels<S extends Shell>(src: S, oriels: Oriel[], top: number): S {
  if (!oriels.length) return src;
  const surfaces: S['surfaces'] = [], pandOf: number[] = [];
  const onOriel = (x: number, z: number) => oriels.some(o => [0, 1, 2].some(k => {
    const a = o.p[k], b = o.p[k + 1], L = d2(a, b), t = ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / (L * L);
    return t > -0.02 && t < 1.02 && Math.abs((x - a[0]) * (b[1] - a[1]) - (z - a[1]) * (b[0] - a[0])) / L < 0.06;
  }));
  /** A point within 1 cm of an oriel's base end, moved 6 mm along the base into the oriel. */
  const inset = (q: number[]): number[] => {
    for (const o of oriels) {
      const [p0, , , p3] = o.p, L = d2(p0, p3), u = [(p3[0] - p0[0]) / L, (p3[1] - p0[1]) / L];
      if (Math.hypot(q[0] - p0[0], q[2] - p0[1]) < 0.01) return [p0[0] + u[0] * 0.006, q[1], p0[1] + u[1] * 0.006];
      if (Math.hypot(q[0] - p3[0], q[2] - p3[1]) < 0.01) return [p3[0] - u[0] * 0.006, q[1], p3[1] - u[1] * 0.006];
    }
    return q;
  };
  const cutPolys: Polygon[] = oriels.map(o => [[...o.p, o.p[0]]]);
  src.surfaces.forEach((sf, i) => {
    const pand = src.surfacePand?.[i] ?? 0;
    if (sf.type === 'WallSurface') {
      const r = sf.rings[0], cx = r.reduce((a, p) => a + p[0], 0) / r.length, cz = r.reduce((a, p) => a + p[2], 0) / r.length;
      if (onOriel(cx, cz) && Math.max(...r.map(p => p[1])) > top) {
        // the quad's foot kept, its top brought down to the oriel top; a top corner on the base line moves 6 mm into the
        // oriel so it does not land on the neighbouring wall's vertical edge (weldTJunctions would split that edge at the
        // oriel top and the run's eaves would read 12.75 m)
        surfaces.push({...sf, rings: [r.map(p => (p[1] > top ? inset([p[0], top, p[2]]) : p))]}); pandOf.push(pand); return;
      }
    }
    if (sf.type === 'RoofSurface') {
      const r = sf.rings[0], plane = planeOf(r);
      const poly: Polygon = sf.rings.map(rr => rr.map(p => [p[0], p[2]] as [number, number]));
      const left = polygonClipping.difference(poly, ...cutPolys);
      const same = left.length === 1 && left[0].length === sf.rings.length && Math.abs(Math.abs(area2(left[0][0])) - Math.abs(area2(poly[0]))) < 1e-4;
      if (same) { surfaces.push(sf); pandOf.push(pand); return; }
      const sign = Math.sign(area2(poly[0]));
      for (const lp of left) {
        const rings = lp.map((rr, k) => {
          const open = rr.slice(0, -1), want = k === 0 ? sign : -sign, ordered = Math.sign(area2(open)) === want ? open : [...open].reverse();
          return ordered.map(([x, z]) => [x, plane(x, z), z]);
        });
        surfaces.push({...sf, rings}); pandOf.push(pand);
      }
      return;
    }
    surfaces.push(sf); pandOf.push(pand);
  });
  const roofs = src.surfaces.filter(sf => sf.type === 'RoofSurface');
  const roofAt = (x: number, z: number) => {
    let best = -Infinity;
    for (const sf of roofs) {
      const r = sf.rings[0], pl = r.map(p => [p[0], p[2]]);
      let inside = false;
      for (let a = 0, b = pl.length - 1; a < pl.length; b = a++) if ((pl[a][1] > z) !== (pl[b][1] > z) && x < (pl[b][0] - pl[a][0]) * (z - pl[a][1]) / (pl[b][1] - pl[a][1]) + pl[a][0]) inside = !inside;
      if (inside) best = Math.max(best, planeOf(r)(x, z));
    }
    return best;
  };
  const sign = Math.sign(area2(roofs[0]?.rings[0].map(p => [p[0], p[2]]) ?? [[0, 0], [1, 0], [0, 1]]));
  for (const o of oriels) {
    const [p0, , , p3] = o.p, u = [(p3[0] - p0[0]) / d2(p0, p3), (p3[1] - p0[1]) / d2(p0, p3)];
    // the roof edge just behind the base line (5 cm in), at each end
    const inward = (q: number[]) => { const c = [(o.p[1][0] + o.p[2][0]) / 2 - (p0[0] + p3[0]) / 2, (o.p[1][1] + o.p[2][1]) / 2 - (p0[1] + p3[1]) / 2], L = Math.hypot(c[0], c[1]); return [q[0] - c[0] / L * 0.05 + u[0] * 0, q[1] - c[1] / L * 0.05]; };
    const y0 = roofAt(...(inward(p0) as [number, number])), y3 = roofAt(...(inward(p3) as [number, number]));
    if (Number.isFinite(y0) && Number.isFinite(y3) && Math.min(y0, y3) > top + 0.5) {
      surfaces.push({type: 'WallSurface', rings: [[inset([p3[0], top, p3[1]]), inset([p0[0], top, p0[1]]), inset([p0[0], y0, p0[1]]), inset([p3[0], y3, p3[1]])]]}); pandOf.push(o.pand);
    }
    const ring = Math.sign(area2(o.p)) === sign ? o.p : [...o.p].reverse();
    surfaces.push({type: 'RoofSurface', rings: [ring.map(([x, z]) => inset([x, top, z]))]}); pandOf.push(o.pand);
  }
  return {...src, surfaces, surfacePand: pandOf};
}

const seams = (src: unknown): number[][][] => {
  const s = src as {complexRings?: number[][][]; nativeRings: number[][][]};
  const own = new Set(s.nativeRings.map(r => JSON.stringify(r)));
  return (s.complexRings ?? []).filter(r => !own.has(JSON.stringify(r)));
};
/**
 * One roof in place of 3DBAG's shards (their back dormers and steps read as notched slabs from above): the register's flat roof
 * with a pantile slope to the street (monument 222206), here a 2 m slope from the 15.6 m wall top to an 18.4 m deck (3DBAG ridge
 * 18.6 m) on every outline edge. Seams with the other three parts take no slope, so the decks meet. The oriels (walls and
 * caps to 12.75 m) stay aside; the corner tower (surfaces over 19.3 m) stays as 3DBAG drew it and its walls are seams too. The
 * Uiterwaardenstraat wing's 12.4-12.9 m walls rise to the common eaves.
 */
function roofed(src: Shell, seamRings: number[][][], keepPands?: Set<number>): Shell {
  // The court annex behind Maasstraat (3DBAG: a 8.2-10.3 m roof with ramped walls up to the eaves, which left open seams in the
  // shell, audit holes 34-42 m) is filled to the eaves: it is out of sight from every street and the roof then closes over it.
  const annex = (x: number, z: number) => x > -87 && x < -71.5 && z > 72 && z < 84.2;
  const inAnnex = (sf: Shell['surfaces'][number]) => sf.rings[0].every(p => annex(p[0], p[2]));
  src = {...src, surfaces: src.surfaces.map(sf => !inAnnex(sf) ? sf : {...sf, rings: sf.rings.map(r => r.map(p => [p[0], sf.type === 'WallSurface' ? (p[1] > 0.5 ? 15.6 : p[1]) : 15.6, p[2]]))})};
  // Walls inside the plan on both sides (3DBAG fins under a roof valley, e.g. the Uiterwaardenstraat corner's inner one) are
  // unseen and leave a free vertical edge (audit holes): those with a free foot go.
  const inPlan = (x: number, z: number) => src.nativeRings.some(r => {
    let c = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
    return c;
  });
  const fin = (sf: Shell['surfaces'][number]) => {
    if (sf.type !== 'WallSurface') return false;
    const lo = sf.rings[0].filter(p => p[1] < 0.5);
    if (lo.length < 2) return false;
    const [a, c] = [lo[0], lo[lo.length - 1]], L = Math.hypot(c[0] - a[0], c[2] - a[2]);
    if (L < 0.5) return false;
    const mx = (a[0] + c[0]) / 2, mz = (a[2] + c[2]) / 2, nx = -(c[2] - a[2]) / L * 0.4, nz = (c[0] - a[0]) / L * 0.4;
    const free = (p: number[]) => !src.surfaces.some(o => o !== sf && o.type === 'WallSurface' && o.rings[0].some(q => q[1] < 0.5 && Math.hypot(q[0] - p[0], q[2] - p[2]) < 0.03));
    return (free(a) || free(c)) && inPlan(mx + nx, mz + nz) && inPlan(mx - nx, mz - nz);
  };
  // A slot under 30 cm wide between two panden (3DBAG: a wall in and a wall back out, midden's back at 49.9, -26.2) is closed
  // by a wall across its mouth.
  {
    type Sf = Shell['surfaces'][number];
    const foot = (sf: Sf) => { const lo = sf.rings[0].filter(p => p[1] < 0.5); return lo.length === 2 ? lo : undefined; };
    const walls = src.surfaces.map((sf, i) => ({sf, i, lo: sf.type === 'WallSurface' ? foot(sf) : undefined}));
    const drop = new Set<number>(), add: {sf: Sf; pand: number}[] = [];
    for (const A of walls) for (const B of walls) {
      if (!A.lo || !B.lo || A === B || drop.has(A.i) || drop.has(B.i)) continue;
      const [a0, a1] = A.lo, [b0, b1] = B.lo, la = Math.hypot(a1[0] - a0[0], a1[2] - a0[2]), lb = Math.hypot(b1[0] - b0[0], b1[2] - b0[2]);
      if (la < 0.5 || lb < 0.5 || Math.hypot(b0[0] - a1[0], b0[2] - a1[2]) > 0.06 || Math.hypot(b1[0] - a0[0], b1[2] - a0[2]) > 0.3) continue;
      if (((a1[0] - a0[0]) * (b1[0] - b0[0]) + (a1[2] - a0[2]) * (b1[2] - b0[2])) / (la * lb) > -0.98) continue;
      const top = Math.max(...A.sf.rings[0].map(p => p[1]), ...B.sf.rings[0].map(p => p[1]));
      drop.add(A.i); drop.add(B.i);
      add.push({sf: {...A.sf, rings: [[[a0[0], top, a0[2]], [a0[0], a0[1], a0[2]], [b1[0], b1[1], b1[2]], [b1[0], top, b1[2]]]]}, pand: src.surfacePand?.[A.i] ?? 0});
    }
    if (drop.size) {
      const keepI = src.surfaces.map((_, i) => i).filter(i => !drop.has(i));
      src = {...src, surfaces: [...keepI.map(i => src.surfaces[i]), ...add.map(x => x.sf)], surfacePand: src.surfacePand ? [...keepI.map(i => src.surfacePand![i]), ...add.map(x => x.pand)] : undefined};
    }
  }
  {
    const keepI = src.surfaces.map((_, i) => i).filter(i => !fin(src.surfaces[i]));
    src = {...src, surfaces: keepI.map(i => src.surfaces[i]), surfacePand: src.surfacePand ? keepI.map(i => src.surfacePand![i]) : undefined};
  }
  const pands = src.surfacePand ?? src.surfaces.map(() => 0);
  const tall = src.surfaces.map(sf => { const t = Math.max(...sf.rings[0].map(p => p[1])); return t > 19.3 || Math.abs(t - ORIEL_TOP) < 0.02; });
  const segs = seamRings.flatMap(r => r.map((p, i) => [p, r[(i + 1) % r.length]]));
  for (const [i, sf] of src.surfaces.entries()) if (tall[i] && sf.type === 'WallSurface') {
    const r = sf.rings[0], lo = r.filter(p => p[1] < 0.5);
    if (lo.length >= 2) segs.push([[lo[0][0], lo[0][2]], [lo[1][0], lo[1][2]]]);
  }
  const near = (x: number, z: number, a: number[], c: number[]) => {
    const dx = c[0] - a[0], dz = c[1] - a[1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
    return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
  };
  const isSeam = (a: number[], c: number[]) => segs.some(([p, q]) => near(a[0], a[2], p, q) < 0.3 && near(c[0], c[2], p, q) < 0.3);
  const keep = src.surfaces.map((_, i) => i).filter(i => !tall[i]);
  const r = mansardShell(keep.map(i => src.surfaces[i]) as never, keep.map(i => pands[i]), {eaves: 15.6, top: 18.4, depth: 2.0, keepBelow: 3.3, isSeam,
    ...(keepPands ? {keep: (j: number) => keepPands.has(pands[keep[j]]) || maasSideOfTower(src.surfaces[keep[j]], pands[keep[j]])} : {})});
  const surfaces = [...r.surfaces as unknown as Shell['surfaces'], ...src.surfaces.filter((_, i) => tall[i])];
  const surfacePand = [...r.pands.map(p => (p < 0 ? pands[keep[0]] : p)), ...pands.filter((_, i) => tall[i])];
  return {...src, surfaces, surfacePand};
}
const part = (src: unknown): Shell => ({...(src as Shell), groundsNAP: undefined});

const ROWS: Row[] = [H.ground, ...H.rows];
/** The oriels' flat tops (w05-330, w03-329). */
const ORIEL_TOP = 12.75;
const EAVES_REACH = 3.38;
/** The corner tower's Rooseveltlaan corner on the complex frame (3DBAG walls of pand 0363100012123521 to 21 m). */
const TOWER: [number, number] = [-112.73, 54.69];
const style = (tag: string, raw: unknown): Style => {
  const rings = (raw as {complexRings: number[][][]}).complexRings, oriels = findOriels((raw as Shell).nativeRings);
  return {
    tag, brick: 'brick', plinth: 'stone', frame: 'frame', groundFrame: 'frame', trim: 'stone', roof: 'slate',
    pitch: 3.2, winW: 1.05, cols: 2, groundW: 1.05, rows: ROWS.map(([a, c]): Row => [a / 15, c / 15]), towers: [], winDepth: 0.16, winEdge: 0.07,
    facetMin: 0.6, straddle: true, copingTop: 0.07, door: {w: 0.72, cols: 1, back: 'ochre', y: H.door}, transom: 0.55, mullion: 0.07, sill: 'stone',
    layout: () => ({cols: [], doors: []}),
    runWins: (e: Run) => runWins(e),
    bandsFor: (e: Run) => {
      const k = kindOf(e);
      if (k === 'back') return [[0.6, 'stone'], [99, 'brick']];
      if (k === 'maas' || k === 'kop' || k === 'wing' || k === 'glassOriel' || k === 'maasOriel' || k === 'maasOrielSide') return [[M.stone, 'stone'], [99, 'brick']];
      if (k === 'waal' || k === 'corner') return [[3.5, 'stone'], [99, 'brick']];
      if (k === 'orielFront' || k === 'orielSide') return orielFacetBands(ORIEL);
      return [[H.stone, 'stone'], [99, 'brick']];
    },
    decor: (b, F, at) => {
      const e = {a: F.f.origin, n: F.f.n, b: [F.f.origin[0] + F.f.tangent[0] * F.len, F.f.origin[1] + F.f.tangent[1] * F.len], len: F.len} as Run;
      decorRun(b, F, e, at.top, oriels);
    },
    // walls no run owns: the wall over each oriel (foot 12.75 m) takes the mezzanine window; every other one stays plain brick
    riserZone: w => (Math.abs(w.yb - ORIEL_TOP) < 0.05 && w.len > 2.5 && w.len < 3.0 && diff(bearing(w), 330) < 12 ? {bands: [[99, 'brick']], rows: [{y: H.mezz, pitch: 9, w: 1.0, o: WIN({frame: 'frame', cols: 2})}]} : {bands: [[99, 'brick']], rows: []}),
    setbackAbove: 12.4,
    roofFor: sf => (roofSlope(sf) > 15 ? 'red' : 'slate'), seam: seams(raw), isCourt: () => false, plainAt: partyWall(rings),
  };
};

/** Stoop, rusticated blocks, lintel and balcony of a portiek unit; the white eaves on every front run. */
function decorRun(b: BuildingTools, F: FR, e: Run, top: number, oriels: Oriel[]) {
  const k = kindOf(e);
  if (k === 'orielFront' || k === 'orielSide') orielFacetLedges(b, F, ORIEL);
  if (k === 'unit') {
    const c = F.len / 2;
    // the stone stoop: three steps up to the stair, 2.4 m wide at the foot
    for (let i = 0; i < 3; i++) slab(b, F.f, c, 0, 2.4 - i * 0.4, 0.2 * (i + 1), 1.2 - i * 0.3, 'stone');
    // rusticated stone blocks either side of the grille light, alternately long and short (w05-330)
    for (const sg of [-1, 1]) for (let i = 0; i < 4; i++) {
      const w = i % 2 ? 0.42 : 0.58;
      slab(b, F.f, c + sg * (0.525 + 0.04 + w / 2), 3.95 + i * 0.45, w, 0.36, 0.08, 'stone');
    }
    slab(b, F.f, c, 5.75, 1.9, 0.4, 0.1, 'stone');
    // the stone band at the first-floor sills (3.85-4.38 m), 4 cm proud, broken by the windows and the stair light
    const gaps = [-4.0, -2.42, 2.42, 4.0].map(o => c + o).map(t => [t - 0.55, t + 0.55]).concat([[c - 1.15, c + 1.15]]).sort((x, y) => x[0] - y[0]);
    let t0 = 0.1;
    for (const [g0, g1] of [...gaps, [F.len - 0.1, F.len]]) { if (g0 - t0 > 0.1) slab(b, F.f, (t0 + g0) / 2, H.band[0], g0 - t0, H.band[1] - H.band[0], 0.04, 'stone'); t0 = Math.max(t0, g1); }
    // the lighter soldier-course panels under the second- and third-floor and mezzanine windows (w05-330), 5 cm proud
    for (const o of [-4.0, -2.42, 2.42, 4.0, -0.8, 0.8]) for (const y of [H.rows[1][0], H.rows[2][0], H.mezz[0]]) {
      if (Math.abs(o) < 1 && y < 7) continue;
      slab(b, F.f, c + o, y - 0.62, 1.15, 0.36, 0.05, 'greyBrick');
    }
    // the stone sill course under the first-floor windows, 6 cm proud
    longBand(b, F, 0.1, c - 1.2, 3.78, 3.9, 0.06, 'stone');
    longBand(b, F, c + 1.2, F.len - 0.1, 3.78, 3.9, 0.06, 'stone');
    // the second-floor balcony: a 3.3 m concrete slab and a black rail
    slab(b, F.f, c, 6.25, 3.3, 0.4, 0.75, 'concrete');
    longBand(b, F, c - 1.6, c + 1.6, 7.55, 7.6, 0.72, 'bronze');
    for (let t = c - 1.6; t <= c + 1.6 + 1e-6; t += 0.4) slab(b, F.f, t, 6.65, 0.04, 0.9, 0.04, 'bronze', 0.68);
    for (const sg of [-1, 1]) slab(b, F.f, c + sg * 1.6, 6.65, 0.04, 0.9, 0.72, 'bronze');
  }
  // the broad white eaves: a boarded soffit 0.9 m out under a fascia (w05-330, 14.45-15.1 m)
  // over the oriels and the piers too: each unit's eaves reaches 3.38 m past its ends (oriel base 2.75 m + half the 1.26 m pier),
  // to the pand pair's end, where the next unit's eaves takes over
  // (only past an end with an oriel beside it: at the Waalstraat corner the eaves would run on through the corner pand)
  const end = (s: number) => {
    const x = F.f.origin[0] + F.f.tangent[0] * s, z = F.f.origin[1] + F.f.tangent[1] * s;
    if (Math.hypot(TOWER[0] - x, TOWER[1] - z) < 1.5) return -0.3;
    return oriels.some(o => [o.p[0], o.p[3]].some(q => Math.hypot(q[0] - x, q[1] - z) < 0.6)) ? EAVES_REACH : 0.05;
  };
  // an open-backed box (band): a back face would lie in the wall plane (audit z-fight)
  const eaves = (t0: number, t1: number) => { const n = Math.max(1, Math.ceil((t1 - t0) / 12)), st = (t1 - t0) / n; for (let i = 0; i < n; i++) band(b, F, t0 + i * st, t0 + (i + 1) * st, H.eaves, top - 0.05, 0.9, 'pink'); };
  if (k === 'unit' && top > 13.5) eaves(-end(0), F.len + end(F.len));
  if (k === 'corner' && top > 13.5) eaves(0.05, F.len - 0.05);
  // the Maasstraat houses under their own pitched roof: the broad white eaves just over the third-storey windows, a dormer
  if (k === 'maas' && maasShell && top < 13.5) {
    for (let t = 0.05; t < F.len - 0.1; t += 12) band(b, F, t, Math.min(F.len - 0.05, t + 12), top - 0.6, top - 0.05, 0.9, 'pink');
    maasDormer(b, F, maasShell);
  }
  void runTop;
}

/**
 * The Maasstraat houses (Maasstraat 135-151 beside the corner tower) keep 3DBAG's pitched roof (eaves 12.4-12.7 m, ridge
 * 18.6 m): the 240-deg crops (recording_2025-07-14_11-54-16_01988, _01991) show their white eaves just over the third-storey
 * windows and a pantile slope with a broad dormer per house, where the block's 15.6 m mansard had stood their walls 3 m too
 * tall. Their shell is kept for the dormers (`maasShell`).
 */
/** The corner tower's pand (index 6) runs on into the first Maasstraat house, whose slope (3DBAG eaves 12.7 m) and front stand
 * west of x -107 and south of z 58.5 on the complex frame; the tower's own Rooseveltlaan side stays in the mansard. */
const maasSideOfTower = (sf: {rings: number[][][]}, pand: number) => {
  if (pand !== 6) return false;
  const r = sf.rings[0], x = r.reduce((a, p) => a + p[0], 0) / r.length, z = r.reduce((a, p) => a + p[2], 0) / r.length;
  return x < -107 && z > 58.5;
};
/**
 * The last Maasstraat house (0363100012088708) keeps 3DBAG's pitched roof (its edge 12.9-13.4 m on the party line, 15.8 m by the
 * ridge) beside the mansard pand to its east, whose walls stop at the 15.6 m mansard eaves: between the two the party wall above the
 * Maas roof was missing, a slit 9.7 m long and up to 2.7 m tall (audit:glb's largest open loop, 29.9 m) through which the mansard's
 * empty inside showed. One wall on the party line from the Maas roof's edge up to 15.6 m closes it, facing the Maas house (its
 * part under the Maas roof's higher middle stays hidden in that roof). Complex-frame points read off the GLB's open edges.
 */
const MAAS_PARTY: number[][] = [[-86.65, 15.6, 80.4], [-86.65, 13.31, 80.4], [-81.83, 12.89, 88.77], [-81.82, 15.6, 88.77]];
function closeMaasParty(shell: Shell, pand: number) {
  (shell.surfaces as {type: string; rings: number[][][]}[]).push({type: 'WallSurface', rings: [MAAS_PARTY.map(p => [...p])]});
  shell.surfacePand.push(pand);
}
const MAAS_HOUSES = new Set(['0363100012101808', '0363100012125360', '0363100012114223', '0363100012088708']);
let maasShell: Shell | undefined;
const make = (tag: string, raw: unknown) => (_w: number, _d: number, b: BuildingTools) => {
  const src = grounded(part(raw));
  const ids = tag === 'q' ? (raw as {complexBagIds: string[]}).complexBagIds : [];
  const keepPands = ids.length ? new Set(ids.map((id, i) => (MAAS_HOUSES.has(id) ? i : -1)).filter(i => i >= 0)) : undefined;
  const shell = roofed(cutOriels(src, findOriels(src.nativeRings), ORIEL_TOP), seams(raw), keepPands);
  if (keepPands) closeMaasParty(shell, ids.indexOf('0363100012088708'));
  maasShell = keepPands ? shell : undefined;
  build(b, shell, style(tag, raw));
};

/**
 * A broad timber dormer on a Maasstraat house's pantile slope (wall 240-8m crop): four white-framed lights in a white front,
 * cap and cheeks (the photo's grey-blue cheek panel, wall 240-8m #728b9a, is not drawn: a stone or paint body read its lights as floating
 * frames, and grey-blue cheeks leave the white front with no host wall for the openings gate, 2026-12-08), centred on the house,
 * standing 0.5 m behind the wall line with its back in the roof.
 */
function maasDormer(b: BuildingTools, F: FR, shell: Shell) {
  const w = Math.min(3.4, F.len - 1.6);
  if (w < 1.5) return;
  const s = F.len / 2, out = -0.5;
  const roofAt = (t: number, o: number) => roofHeightAt(shell.surfaces as never, F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * o, F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * o);
  const feet = [s - w / 2, s, s + w / 2].map(t => roofAt(t, out));
  if (feet.some(y => y === null)) return;
  const y0 = Math.min(...(feet as number[])) - 0.05, y1 = y0 + 1.55;
  let depth = 0.6;
  while (depth < 4 && [s - w / 2, s + w / 2].some(t => (roofAt(t, out - depth) ?? 0) < y1 + 0.2)) depth += 0.1;
  const lights: Win[] = [{s, w: w - 0.3, y: [y0 + 0.3, y1 - 0.12], o: {depth: 0.1, edge: 0.07, frame: 'frame', cols: 4, bars: [(y1 - y0 - 0.42) * 0.72]}}];
  stripDormer(b, F, {t0: s - w / 2, t1: s + w / 2, y0, y1, out, depth: +depth.toFixed(2), wall: 'frame', cap: 'frame', cheek: 'frame', lights});
}

export const BAANDERS_ROOSEVELT_IDS = ['baanders-roosevelt-oost', 'baanders-roosevelt-midden', 'baanders-roosevelt-west', 'baanders-roosevelt-maasstraat'] as const;
export const buildBaandersRoosevelt = (id: string) => (id === 'baanders-roosevelt-oost' ? make('o', oostSource) : id === 'baanders-roosevelt-midden' ? make('m', middenSource)
  : id === 'baanders-roosevelt-west' ? make('w', westSource) : make('q', maasSource));
export const baandersKind = kindOf;
export type {Col};
