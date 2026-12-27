import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {setSink, slab, put, poly, roofHeightAt, ringFrame, wallProbe, type Frame} from './nearbar-kit';
import {addShellTess} from './big-facade';
import {planarPolygon} from './worship-shell';
import source from './telegraaf-gebouw-footprints.json';
import {Front, rect, roof as roofSheet, type Hole, type P2} from './masonry-front-kit';

/**
 * Former Telegraaf building, Nieuwezijds Voorburgwal 225 (BAG pand 0363100012253832, BAG year 1930; built 1928-1930 to the
 * design of J.F. Staal for the newspaper De Telegraaf, later Kas-Bank; nl.wikipedia "Nieuwezijds Voorburgwal" and "J.F. Staal").
 * Redeveloped by the Kroonenberg Groep from 2019 (scaffolding in the 2019 panorama, site hoardings in 2025).
 *
 * Massing is the 3DBAG LoD2.2 shell (CC BY 4.0) in the native frame of telegraaf-gebouw-footprints.json (prepared by
 * telefooncentrale-telegraaf-prepare.ts). 3DBAG leaves the north strip of the BAG ring empty: the brick house there, with its
 * gable window and the glass bay with red-brown fins, is built by hand on the BAG line (northHouse, glassBay), and so is the pale
 * stone stair bay with its corner windows (stairBay). Facades are read from the rectified Gemeente Amsterdam
 * panorama crops (CC BY 4.0, ~50 px/m; inventory telegraaf-gebouw-inventory.json):
 *  - the 1930 front (z -8.7 to the tower at 22.5): near-black brick, six groups of three white-framed windows (multi-pane top,
 *    two-light bottom) on four storeys between 1.2 m brick piers; under each group a tall glass-block panel over a glazed
 *    ground storey between light stone piers; stone coping at 28.5 m; a thin dark canopy over the entrance at the south end;
 *  - the brick tower at the south end (3DBAG top 46.8 m) behind a low brick block with stone coping and a round-arched door
 *    in a white stone surround; south of it the stair annex with three glass-block bands;
 *  - north of the 1930 front: a slim dark-brick bay with one window per storey (w11-271), then the folded stone stair bay and the glass
 *    bay, measured on recording_2025-06-30_05-16-46_00861, _00859 and _00825 and b_20250109_1300_Track10_Sphere_00190;
 *  - the Kalverstraat side: shopfronts with fascias and plain upper windows (w02-71, w04-157, w08-73), simplified.
 */
type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; facadeRing: number[][]; nativeRing: number[][]};
const src = source as unknown as Src;
const RING = src.facadeRing;

/** NZV front, z (south) ranges. Group starts from the w07/w10/w12 crops, the last group ends at the tower (3DBAG z 22.5). */
const GROUP_W = 4.2, WIN_W = 1.4;
const GROUPS = [-8.7, -3.3, 2.1, 7.5, 12.9, 18.3];
/** Window rows (m above ground): crop heights scaled to the 3DBAG wall head 28.5 m. */
const ROWS: [number, number][] = [[9.3, 12.8], [14.3, 17.8], [19.4, 22.8], [24.4, 27.9]];
const BLOCKS: [number, number] = [3.4, 7.8];
const SHOP_TOP = 3.2;
const COPING = 28.2;  // stone coping 28.2-28.7 m
/** The slim brick bay north of the 1930 front: one window per storey (w11-271). */
const BAY: [number, number] = [-13.9, -9.3];
const BAY_ROWS: [number, number][] = [[5.0, 7.1], [9.2, 11.3], [14.2, 16.2], [19.0, 21.1]];
/** Low block before the tower and its round-arched door (w07-270, the crop registered 1.6 m north of 3DBAG). */
const LOW: [number, number] = [22.6, 26.4];
const ARCH_Z = 24.7;
/** Kalverstraat-side facade ring edges (w02-71, w04-157, w08-73). */
const KALVER = [14, 15, 16, 18, 19, 21, 23];

let probe: ReturnType<typeof wallProbe>;

/** The 3DBAG front wall pieces of the NZV front (walls running along z, x < -8.4): [z0, z1, x]. */
const FRONT = src.surfaces.filter(s => {
  if (s.type !== 'WallSurface') return false;
  const xs = s.rings[0].map(p => p[0]);
  return Math.max(...xs) - Math.min(...xs) < 0.2 && Math.max(...xs) < -8.4 && Math.max(...s.rings[0].map(p => p[1])) > 3;
}).map(s => { const zs = s.rings[0].map(p => p[2]), xs = s.rings[0].map(p => p[0]); return [Math.min(...zs), Math.max(...zs), Math.min(...xs)]; });
const ALONG = FRONT.filter(w => w[1] - w[0] > 0.1);
const JOGS = [...new Set(FRONT.flatMap(w => [w[0], w[1]]).map(z => Math.round(z * 100) / 100))].sort((a, c) => a - c);
/**
 * `slab` on an NZV front frame (tangent +z), split at the 0.1-0.2 m jogs of the shell, each piece set (not sunk) on the
 * wall piece behind it, so every opening part lies within one wall's silhouette (the audit's
 * opening-outside rule). Bars stay on the outermost plane.
 */
function fslab(b: BuildingTools, f: Frame, c: number, y: number, w: number, h: number, d: number, col: string) {
  const z0 = f.origin[1] + c - w / 2, z1 = f.origin[1] + c + w / 2;
  const cuts = [z0, ...JOGS.filter(z => z > z0 + 0.05 && z < z1 - 0.05), z1];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i], e = cuts[i + 1], m = (a + e) / 2;
    const wall = ALONG.filter(q => q[0] <= m && q[1] >= m).sort((p, q) => p[2] - q[2])[0];
    const g: Frame = wall ? {...f, origin: [wall[2], f.origin[1]]} : f;
    // not sunk: the piece's end faces then stop at its own wall plane and never lie in a jog wall
    put(b, g, new T.BoxGeometry(e - a, h, d).translate(0, h / 2, d / 2), m - f.origin[1], y, 0, col);
  }
}

export function buildTelegraafGebouw(_w: number, _d: number, b: BuildingTools) {
  addShellTess(b, {surfaces: src.surfaces, nativeRing: src.nativeRing} as never, {wall: 'brick', roof: 'slate'});
  setSink(0.3, true);
  probe = wallProbe(src.surfaces.filter(s => s.type === 'WallSurface').map(s => planarPolygon(s.rings)).filter((g): g is T.BufferGeometry => !!g));
  mainFront(b);
  brickBay(b);
  attic(b);
  stairBay(b);
  northHouse(b);
  glassBay(b);
  lowBlock(b);
  tower(b);
  annex(b);
  for (const e of KALVER) kalverstraat(b, e);
}

/**
 * Frame on the NZV front from z0 to z1: on the outermost (most westerly) 3DBAG front wall in that range, so trim stands proud
 * of every 0.1-0.2 m jog of the shell; slabs sink 0.3 m back and stay attached to the recessed parts.
 */
function nzv(z0: number, z1: number): Frame {
  let x = Infinity;
  for (const s of src.surfaces) {
    if (s.type !== 'WallSurface') continue;
    const r = s.rings[0], xs = r.map(p => p[0]), zs = r.map(p => p[2]);
    if (Math.max(...xs) - Math.min(...xs) > 0.2 || Math.max(...xs) > -8.4) continue;
    if (Math.max(...zs) <= z0 + 0.05 || Math.min(...zs) >= z1 - 0.05 || Math.max(...r.map(p => p[1])) < 3) continue;
    x = Math.min(x, ...xs);
  }
  if (!isFinite(x)) throw new Error(`telegraaf: no front wall between z ${z0} and ${z1}`);
  return {origin: [x, z0], tangent: [0, 1], n: [-1, 0]};
}

/** Box from `o0` to `o1` out of the wall, not sunk: bars on glass. */
function plate(b: BuildingTools, f: Frame, t: number, y: number, w: number, h: number, o0: number, o1: number, c: string) {
  // on the jogged NZV front the bars run back 0.25 m into the outermost wall plane, so they reach the recessed wall pieces too
  if (f.tangent[1] === 1 && o0 > 0) {
    o0 = -0.25;
    // a bar side face within 4 cm of a jog would lie in the jog wall or on a glass piece's end: nudge the bar off it
    const zc = f.origin[1] + t, j = JOGS.find(q => q > zc - w / 2 - 0.04 && q < zc + w / 2 + 0.04);
    if (j !== undefined && w < 1) t += zc >= j ? j + w / 2 + 0.045 - zc : j - w / 2 - 0.045 - zc;
  }
  put(b, f, new T.BoxGeometry(w, h, o1 - o0).translate(0, h / 2, (o1 - o0) / 2), t, y, o0, c);
}

/**
 * A group of `n` touching windows with white frames (w12-270): glass 6 cm proud; white bars 6-13 cm: the outer frame, the
 * frames between the windows, a transom at 58 % height, two glazing bars each way in the upper part, a mullion below.
 */
function windowGroup(b: BuildingTools, f: Frame, t0: number, y0: number, y1: number, n: number, w = WIN_W) {
  const h = y1 - y0, W = n * w, tr = y0 + h * 0.42, c = t0 + W / 2;
  (f.tangent[1] === 1 ? fslab : slab)(b, f, c, y0 + 0.05, W, h - 0.1, 0.06, 'glass');
  plate(b, f, c, y0, W + 0.1, 0.12, 0.06, 0.15, 'frame'); // sill line
  plate(b, f, c, y1 - 0.1, W + 0.1, 0.1, 0.06, 0.13, 'frame');
  plate(b, f, c, tr, W, 0.1, 0.06, 0.13, 'frame');
  for (const k of [1, 2]) plate(b, f, c, tr + (y1 - tr) * k / 3, W, 0.04, 0.06, 0.12, 'frame');
  for (let i = 0; i <= n; i++) plate(b, f, t0 + i * w, y0 + 0.12, 0.12, h - 0.22, 0.06, 0.13, 'frame');
  for (let i = 0; i < n; i++) {
    const m = t0 + (i + 0.5) * w;
    plate(b, f, m, y0 + 0.12, 0.07, tr - y0 - 0.12, 0.06, 0.12, 'frame');
    for (const k of [-1, 1]) plate(b, f, m + k * w / 6, tr + 0.1, 0.04, y1 - tr - 0.2, 0.06, 0.12, 'frame');
  }
}

/** Glass-block panel: pale glass with a mortar grid on ~0.6 m (the blocks themselves are 0.2 m; the grid reads at range). */
function glassBlocks(b: BuildingTools, f: Frame, c: number, y0: number, y1: number, w: number) {
  (f.tangent[1] === 1 ? fslab : slab)(b, f, c, y0, w, y1 - y0, 0.07, 'canopyGlass');
  const nv = Math.max(2, Math.round(w / 0.6)), nh = Math.max(2, Math.round((y1 - y0) / 0.6));
  for (let i = 1; i < nv; i++) plate(b, f, c - w / 2 + i * w / nv, y0 + 0.05, 0.04, y1 - y0 - 0.1, 0.07, 0.13, 'concrete');
  for (let i = 1; i < nh; i++) plate(b, f, c, y0 + i * (y1 - y0) / nh, w - 0.1, 0.04, 0.07, 0.13, 'concrete');
  // brick reveal frame round the panel (the panels sit in a slightly projecting brick surround, w07-270)
  plate(b, f, c, y1, w + 0.2, 0.1, 0, 0.12, 'brick');
}

function mainFront(b: BuildingTools) {
  const z0 = GROUPS[0] - 0.4, z1 = 22.4;
  const f = nzv(z0, z1);
  const T0 = (z: number) => z - z0;
  slab(b, f, T0((BAY[0] + z1) / 2), COPING, z1 - BAY[0], 0.5, 0.15, 'stone'); // top 10-20 cm over the 28.5 m roof edge
  GROUPS.forEach((g, k) => {
    const t = T0(g), c = t + GROUP_W / 2;
    for (const [y0, y1] of ROWS) windowGroup(b, f, t, y0, y1, 3);
    glassBlocks(b, f, c, BLOCKS[0], BLOCKS[1], GROUP_W);
    // ground storey: glazed between light stone piers, dark frames; the two south groups are the entrance doors
    fslab(b, f, c, 0.35, GROUP_W, SHOP_TOP - 0.4, 0.06, 'glass');
    const doors = k >= 4;
    for (let i = 0; i <= 4; i++) plate(b, f, t + i * GROUP_W / 4, 0.3, 0.1, SHOP_TOP - 0.3, 0.06, 0.11, 'dark');
    plate(b, f, c, doors ? 2.5 : 2.6, GROUP_W, 0.1, 0.06, 0.14, 'dark');
    slab(b, f, c, 0, GROUP_W, 0.3, 0.1, 'stone');
    slab(b, f, c, SHOP_TOP, GROUP_W, 0.2, 0.08, 'stone'); // lintel under the glass blocks
  });
  // light stone piers at the ground storey between and beside the groups (w07-270, w10-270 alt)
  for (let k = 0; k <= GROUPS.length; k++) {
    const a = k === 0 ? GROUPS[0] - 0.35 : GROUPS[k - 1] + GROUP_W, e = k === GROUPS.length ? z1 : GROUPS[k];
    if (e - a > 0.2) slab(b, f, T0((a + e) / 2), 0, e - a, SHOP_TOP + 0.2, 0.14, 'stone');
  }
  // the dark entrance canopy over the two south groups (w07-270), 1.2 m deep
  slab(b, f, T0((GROUPS[4] + z1) / 2) - 0.3, SHOP_TOP + 0.25, z1 - GROUPS[4] + 0.6, 0.22, 1.2, 'bronze');
}

/** Slim dark-brick bay: one white-framed window per storey with two slats in its head, a small square window near the top. */
function brickBay(b: BuildingTools) {
  const f = nzv(BAY[0], BAY[1]), c = 1.4;
  for (const [y0, y1] of BAY_ROWS) {
    slab(b, f, c, y0 + 0.05, 0.86, y1 - y0 - 0.1, 0.06, 'glass');
    for (const k of [-1, 1]) plate(b, f, c + k * 0.47, y0, 0.1, y1 - y0, 0.06, 0.14, 'frame');
    for (const y of [y0, y1 - 0.1, y0 + (y1 - y0) * 0.62, y0 + (y1 - y0) * 0.76, y0 + (y1 - y0) * 0.89]) plate(b, f, c, y, 1.0, 0.1, 0.06, 0.14, 'frame');
  }
  slab(b, f, 2.9, 24.45, 0.6, 1.0, 0.06, 'glass');
  for (const k of [-1, 1]) plate(b, f, 2.9 + k * 0.33, 24.4, 0.09, 1.1, 0.06, 0.13, 'frame');
  for (const y of [24.4, 25.41]) plate(b, f, 2.9, y, 0.75, 0.09, 0.06, 0.13, 'frame');
}

const hole = (t0: number, t1: number, y0: number, y1: number): Hole => ({t: (t0 + t1) / 2, w: t1 - t0, y0, y1});

/** White windows in the set-back top storey, one over each group, and the dark hoist arms on the coping between them (_00861, _00865). */
function attic(b: BuildingTools) {
  for (const g of GROUPS) {
    const c = g + GROUP_W / 2, k = (c + 9.381) / 14.456, x = c < 5.075 ? -6.759 - 0.176 * k : c < 12 ? -6.935 : c < 18 ? -7.03 : -7.09;
    const f: Frame = {origin: [x, c], tangent: [0, 1], n: [-1, 0]}, bar = (t: number, y: number, w: number, h: number) => put(b, f, new T.BoxGeometry(w, h, 0.3).translate(0, h / 2, 0), t, y, 0, 'frame');
    put(b, f, new T.BoxGeometry(1.9, 0.9, 0.2).translate(0, 0.45, 0), 0, 30.15, 0, 'glass');
    for (const [t, y, w, h] of [[0, 30.05, 2.0, 0.1], [0, 31.0, 2.0, 0.1], [-0.97, 30.05, 0.1, 1.05], [0.97, 30.05, 0.1, 1.05], [-0.4, 30.1, 0.09, 0.95], [0.4, 30.1, 0.09, 0.95]]) bar(t, y, w, h);
  }
  for (const g of GROUPS.slice(1)) { const F = new Front(b, [-8.95, g - 1.2], [-8.95, g]); F.box(0.52, 0.68, 28.0, 28.16, -0.1, 1.0, 'paintBlack'); F.box(0.52, 0.68, 27.6, 28.0, 0.84, 1.0, 'paintBlack'); }
}

/** The stair bay: pale stone blocks folded forward to an edge, white windows with slats running round that edge on four storeys, slit windows beside it, a recessed foot. */
function stairBay(b: BuildingTools) {
  const FOOT = 2.65, LOW_TOP = 24.4, TOP = 26.0;
  const A: P2 = [-9.2, -19.25], B: P2 = [-8.9, -16.0], C: P2 = [-9.7, -14.95], D: P2 = [-8.95, -13.35], c = 'greyBrick';
  const courses = (f: Front, y0: number, y1: number, holes: Hole[]) => {
    for (let y = y0 + 1.05; y < y1 - 0.3; y += 1.05) {
      const cuts = holes.filter(h => h.y0 < y + 0.05 && h.y1 > y).sort((p, q) => p.t - q.t); let t = 0;
      for (const h of cuts) { if (h.t - h.w / 2 - t > 0.1) f.box(t, h.t - h.w / 2 - 0.09, y, y + 0.045, 0, 0.035, 'stone'); t = h.t + h.w / 2 + 0.09; }
      if (f.len - t > 0.1) f.box(t, f.len, y, y + 0.045, 0, 0.035, 'stone');
    }
  };
  const slit = new Front(b, A, B), slits = [[5.5, 6.7], [10.4, 11.7], [15.2, 16.5], [20.2, 21.5]].map(([y0, y1]) => hole(1.0, 1.42, y0, y1));
  slit.wall(rect(0, slit.len, FOOT, LOW_TOP), slits, c, 0, 0.16); courses(slit, FOOT, LOW_TOP, slits);
  slits.forEach(h => { slit.glaze(h, {frame: 'frame', depth: 0.16, lights: 1, bar: 0.06}); });
  // the two faces that meet at the edge
  const rows: [number, number][] = [[5.35, 7.6], [10.0, 12.1], [14.9, 17.05], [20.0, 22.2]], left = new Front(b, B, C), right = new Front(b, C, D);
  const lh = rows.map(([y0, y1]) => hole(0.35, left.len - 0.06, y0, y1)), rh = rows.map(([y0, y1]) => hole(0.06, 1.42, y0, y1));
  for (const [f, hs, m] of [[left, lh, 0.5], [right, rh, 0.36]] as const) {
    f.wall(rect(0, f.len, FOOT, TOP), [...hs], c, 0, 0.16); courses(f, FOOT, TOP, [...hs]);
    for (const h of hs) {
      const t0 = h.t - h.w / 2, t1 = t0 + h.w, H = h.y1 - h.y0, bar = (a: number, z: number, y0: number, y1: number) => f.box(a, z, y0, y1, -0.16, 0.0, 'frame');
      f.glaze(h, {frame: 'frame', depth: 0.16, lights: 1, bar: 0.12}); f.surround(h, 'frame', 0.07, 0.05);
      // broad white slats over the whole head, and beside the clear pane down to the sill
      for (const k of [0.62, 0.8]) bar(t0, t1, h.y0 + H * k - 0.075, h.y0 + H * k + 0.075);
      const a = f === left ? t0 : t1 - h.w * m, z = a + h.w * m, x = f === left ? z : a;
      bar(x - 0.07, x + 0.07, h.y0, h.y0 + H * 0.62); for (const k of [0.24, 0.43]) bar(a, z, h.y0 + H * k - 0.075, h.y0 + H * k + 0.075);
      bar(t0 + h.w * 0.62 - 0.07, t0 + h.w * 0.62 + 0.07, h.y0 + H * 0.62, h.y1);
    }
  }
  // sides, tops and soffit
  const side = (p: P2, q: P2, y0: number, y1: number) => { const f = new Front(b, p, q); f.wall(rect(0, f.len, y0, y1), [], c); };
  side([-8.3, -19.25], A, FOOT, LOW_TOP); side([-6.6, -16.0], B, LOW_TOP, TOP); side(D, [-8.55, -13.35], FOOT, TOP); side([-6.6, -14.3], [-6.6, -16.0], 24.9, TOP); side([-8.55, -13.35], [-6.6, -14.3], 24.9, TOP);
  const flat = (r: P2[], y: number) => roofSheet(b, r.map(([x, z]) => [x, y, z]), 'stone');
  flat([A, B, [-6.6, -16.0], [-6.6, -19.25]], LOW_TOP); flat([B, C, D, [-6.6, -14.3], [-6.6, -16.0]], TOP);
  const G = new Front(b, [0, 0], [1, 0]), under = (r: P2[]) => { for (let i = 1; i + 1 < r.length; i++) { const v = [r[0], r[i], r[i + 1]].map(([x, z]) => [x, FOOT, z] as [number, number, number]), up = (v[1][2] - v[0][2]) * (v[2][0] - v[0][0]) - (v[1][0] - v[0][0]) * (v[2][2] - v[0][2]) > 0; G.tris(up ? [v[0], v[2], v[1]] : v, 'stone'); } };
  under([A, B, C, D, [-8.55, -13.35], [-8.55, -19.25]]);
  // foot: stone wall with two poster cases, a bronze door at its north end, the gate and the stone block with the house number
  const foot = new Front(b, [-8.82, -19.25], [-8.82, -9.15]);
  foot.box(0, 5.2, 0, FOOT, -0.2, 0.03, c); foot.box(0.15, 1.25, 0.05, 2.3, 0.03, 0.09, 'bronze'); foot.box(1.7, 5.2, 0, 0.35, 0.03, 0.14, 'stone');
  for (const t of [2.6, 3.55]) { foot.box(t, t + 0.75, 0.85, 1.95, 0.03, 0.12, 'bronze'); foot.box(t + 0.07, t + 0.68, 0.92, 1.88, 0.12, 0.17, 'concrete'); }
  foot.box(5.2, 7.95, 0, 3.25, -0.1, 0.05, 'paintBlack'); foot.box(5.2, 7.95, 3.25, 3.42, -0.1, 0.16, 'stone');
  for (let t = 5.45; t < 7.9; t += 0.3) foot.box(t - 0.025, t + 0.025, 0.1, 2.5, 0.05, 0.1, 'bronze'); foot.box(5.3, 7.85, 2.45, 2.56, 0.05, 0.12, 'bronze');
  foot.box(7.95, 9.2, 0, 3.3, -0.1, 0.2, c); foot.box(9.2, 10.05, 0, 2.7, -0.1, 0.2, c); foot.box(7.95, 10.05, 1.5, 1.545, 0.2, 0.235, 'stone');
}

/** The brick house on the north strip: a gable set back over the glass bay with one great window under its slopes, and its side wall along the alley. */
function northHouse(b: BuildingTools) {
  const X = -6.4, N0: P2 = [X, -25.95], along: P2 = [0.9493, -0.3143], deep = 17.2, S0 = -17.1, back = (p: P2): P2 => [p[0] + along[0] * deep, p[1] + along[1] * deep];
  const EN = 32.4, RIDGE = 33.1, ES = 28.9, rt = 4.65, L = S0 - N0[1], f = new Front(b, N0, [X, S0]);
  const big: P2[] = [[1.4, 28.6], [7.9, 27.5], [7.9, 29.2], [rt, 32.1], [1.4, 31.4]], small = rect(3.7, 6.2, 24.3, 27.0);
  f.face([[0, 0], [L, 0], [L, ES], [rt, RIDGE], [0, EN]], [big, small], 0, 'brick');
  for (const w of [big, small]) { f.rim(w, -0.2, 0, 'brick', true); f.face(w, [], -0.2, 'glass'); }
  const bottom = (t: number) => 28.6 - (t - 1.4) * 1.1 / 6.5, head = (t: number) => (t < rt ? 31.4 + (t - 1.4) * 0.7 / (rt - 1.4) : 32.1 - (t - rt) * 2.9 / (7.9 - rt));
  for (const t of [1.45, 3.0, rt, 6.2, 7.85]) f.box(t - 0.05, t + 0.05, bottom(t), head(t), -0.2, -0.08, 'bronze');
  for (const t of [3.75, 4.95, 6.15]) f.box(t - 0.05, t + 0.05, 24.3, 27.0, -0.2, -0.08, 'bronze'); f.box(3.7, 6.2, 24.3, 24.4, -0.2, -0.08, 'bronze');
  // side wall on the alley, its upper storeys looking over the neighbour's roof
  const s = new Front(b, back(N0), N0), ws = [18.6, 21.9, 25.2, 28.6].flatMap(y => [2.2, 5.0, 7.8, 10.6, 13.4].map(t => hole(t - 0.65, t + 0.65, y, y + 1.7)));
  s.wall(rect(0, s.len, 0, EN), ws, 'brick', 0, 0.16); ws.forEach(h => s.glaze(h, {frame: 'frame', depth: 0.16, lights: 2, bar: 0.08}));
  const M: P2 = [X, N0[1] + rt], S: P2 = [X, S0], e = new Front(b, back(S), back(N0));
  e.face([[0, 0], [L, 0], [L, EN], [L - rt, RIDGE], [0, ES]].map(([t, y]) => [t * e.len / L, y] as P2), [], 0, 'brick');
  const sw = new Front(b, S, back(S)); sw.wall(rect(0, sw.len, 0, ES), [], 'brick');
  const lift = (p: P2, y: number): [number, number, number] => [p[0], y, p[1]];
  roofSheet(b, [lift(N0, EN), lift(M, RIDGE), lift(back(M), RIDGE), lift(back(N0), EN)], 'slate'); roofSheet(b, [lift(M, RIDGE), lift(S, ES), lift(back(S), ES), lift(back(M), RIDGE)], 'slate');
  // zinc edge following the gable
  f.slab([[0, EN - 0.22], [rt, RIDGE - 0.22], [L, ES - 0.22], [L, ES + 0.05], [rt, RIDGE + 0.05], [0, EN + 0.05]], 0, 0.2, 'stone');
}

/** The glass bay: red-brown steel fins in pairs over the full height, glazing between them, bands of dark lattice at the floors, a canted corner. */
function glassBay(b: BuildingTools) {
  const X = -9.0, Z0 = -25.1, Z1 = -19.27, CUT = 0.75, TOP = 23.2;
  const bands: [number, number][] = [[0.15, 4.1], [4.6, 8.1], [9.65, 13.35], [14.95, 18.45], [20.05, 22.85]];
  const faces: [Front, number][] = [[new Front(b, [X, Z0 + CUT], [X, Z1]), 5], [new Front(b, [X + CUT, Z0], [X, Z0 + CUT]), 1], [new Front(b, [-6.4, Z0], [X + CUT, Z0]), 2]];
  faces.forEach(([f, n], side) => {
    const p = f.len / n, holes = bands.flatMap(([y0, y1]) => Array.from({length: n}, (_, i) => hole(i * p + 0.13, (i + 1) * p - 0.13, y0, y1)));
    f.wall(rect(0, f.len, 0, TOP), holes, 'bronze', 0, 0.16);
    holes.forEach((h, i) => {
      const k = Math.floor(i / n), col = i % n;
      f.glaze(h, {frame: 'red', depth: 0.16, lights: 1, bar: 0.05, transoms: k === 0 ? [2.9] : [h.y0 + (h.y1 - h.y0) * (k === 4 ? 0.72 : 0.64)]});
      const t0 = h.t - h.w / 2, t1 = h.t + h.w / 2;
      // louvred doors in the middle of the ground floor, a lattice screen over them
      if (side === 0 && k === 0 && (col === 1 || col === 2)) for (let y = 0.25; y < 2.8; y += 0.18) f.box(t0 + 0.05, t1 - 0.05, y, y + 0.1, -0.1, -0.04, 'bronze');
      if (side === 0 && k === 1 && col === 1) lattice(f, t0, t1, h.y0, h.y1, -0.05);
    });
    // lattice of the floor bands
    for (const [y0, y1] of [[8.2, 9.55], [13.45, 14.85], [18.55, 19.95]]) for (let i = 0; i < n; i++) lattice(f, i * p + 0.13, (i + 1) * p - 0.13, y0, y1, 0.06);
    for (const y of [4.2, 8.12, 9.55, 13.37, 14.86, 18.47, 19.96, 22.95]) f.box(0, f.len, y, y + 0.09, 0, 0.12, 'red');
    for (let i = 0; i <= n; i++) for (const d of i === 0 ? [0.06] : i === n ? [-0.06] : [-0.08, 0.08]) { const t = i * p + d; f.box(t - 0.035, t + 0.035, 0.1, TOP, 0, 0.26, 'red'); }
  });
  roofSheet(b, ([[X, Z1], [X, Z0 + CUT], [X + CUT, Z0], [-6.4, Z0], [-6.4, Z1]] as P2[]).map(([x, z]) => [x, TOP, z]), 'slate');
  const s = new Front(b, [X, Z1], [-8.4, Z1]); s.wall(rect(0, s.len, 0, TOP), [], 'bronze');
}

/** Screen of upright and level bars, every other field crossed. */
function lattice(f: Front, t0: number, t1: number, y0: number, y1: number, o: number) {
  const n = Math.max(2, Math.round((y1 - y0) / 0.34)), p = (y1 - y0) / n, m = (t0 + t1) / 2, w = 0.028;
  for (let k = 0; k <= n; k++) f.box(t0, t1, y0 + k * p - w, y0 + k * p + w, o - 0.03, o + 0.03, 'red');
  for (let k = 0; k < n; k++) for (const t of k % 2 ? [m] : [m - (t1 - t0) / 4, m + (t1 - t0) / 4]) f.box(t - w, t + w, y0 + k * p, y0 + (k + 1) * p, o - 0.03, o + 0.03, 'red');
}

/** Low brick block before the tower: stone coping, a stone pier and plaque, the round-arched door in a white surround. */
function lowBlock(b: BuildingTools) {
  const f = nzv(LOW[0], LOW[1]), len = LOW[1] - LOW[0], T0 = (z: number) => z - LOW[0];
  slab(b, f, len / 2, 4.55, len, 0.35, 0.16, 'stone');
  slab(b, f, 0.65, 0, 1.3, 2.7, 0.12, 'stone'); // stone panel with the house number, and the low stone foot past the door
  slab(b, f, T0(25.93), 0, 0.88, 1.25, 0.1, 'stone');
  slab(b, f, T0(23.7), 3.6, 0.4, 0.75, 0.08, 'stone');
  const arch = (w: number, h: number, seg = 10): [number, number][] => {
    const r = w / 2, pts: [number, number][] = [[-r, 0], [r, 0], [r, h - r]];
    for (let i = 1; i < seg; i++) { const a = Math.PI * i / seg; pts.push([r * Math.cos(a), h - r + r * Math.sin(a)]); }
    pts.push([-r, h - r]);
    return pts;
  };
  poly(b, f, T0(ARCH_Z), 0, arch(1.55, 2.9), 0.1, 'white');
  poly(b, f, T0(ARCH_Z), 0, arch(1.05, 2.55), 0.16, 'dark');
}

/** Tower (3DBAG shaft to 46.8 m): stone corbels where it meets the main coping, a pale cap band (w05-342, w07-270; the flagpole is left out, the audit reads it as far-outside geometry). */
function tower(b: BuildingTools) {
  const roof = src.surfaces.find(s => s.type === 'RoofSurface' && Math.min(...s.rings[0].map(p => p[1])) > 46)!;
  const pts = roof.rings[0].map(p => [p[0], p[2]] as [number, number]);
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const grow = (k: number) => pts.map(p => [cx + (p[0] - cx) * k, cz + (p[1] - cz) * k] as [number, number]);
  const top = Math.max(...roof.rings[0].map(p => p[1]));
  extrude(b, grow(1.07), top - 1.6, 1.4, 'stone');
  extrude(b, grow(1.1), top - 0.2, 0.45, 'stone');
  // two stone corbels on the tower's NZV face just above the main coping (w07-270)
  const f: Frame = {origin: [-7.66, 22.75], tangent: [0, 1], n: [-1, 0]};
  for (const t of [0.35, 1.05]) slab(b, f, t, COPING + 0.3, 0.3, 1.6, 0.35, 'stone');
}

function extrude(b: BuildingTools, pts: [number, number][], y: number, h: number, colour: string) {
  const s = new T.Shape(pts.map(p => new T.Vector2(p[0], -p[1])));
  const g = new T.ExtrudeGeometry(s, {depth: h, bevelEnabled: false, curveSegments: 1});
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  b.add(g, colour as never);
}

/**
 * Stair annex south of the tower: three bands of glass blocks cut into its corner towards the front and round it (recording_2025-06-30_05-16-46_00816),
 * towards the lane (_00816, w07-270). BAG and 3DBAG draw a small step at that corner; the wall is one fold, up to 0.2 m outside it.
 */
function annex(b: BuildingTools) {
  const bands: [number, number][] = [[5.7, 7.5], [8.1, 10.1], [10.4, 12.2]];
  const p: P2 = [-7.15, 24.6], q: P2 = [-9.06, 26.46], r: P2 = [-7.6, 28.3], TOP = 15.0;
  for (const [u, v] of [[p, q], [q, r]]) {
    const w = new Front(b, u, v), holes = bands.map(([y0, y1]) => (u === p ? hole(0.55, w.len - 0.03, y0, y1) : hole(0.03, w.len - 0.12, y0, y1)));
    w.wall(rect(0, w.len, u === p ? 4.7 : 0, TOP), holes, 'brick', 0, 0.1);
    for (const h of holes) {
      const t0 = h.t - h.w / 2, n = Math.max(2, Math.round(h.w / 0.24)), m = Math.round((h.y1 - h.y0) / 0.24);
      w.patch(t0, t0 + h.w, h.y0, h.y1, -0.1, 'canopyGlass');
      for (let i = 1; i < n; i++) w.box(t0 + h.w * i / n - 0.025, t0 + h.w * i / n + 0.025, h.y0, h.y1, -0.1, -0.04, 'concrete');
      for (let i = 1; i < m; i++) w.box(t0, t0 + h.w, h.y0 + (h.y1 - h.y0) * i / m - 0.025, h.y0 + (h.y1 - h.y0) * i / m + 0.025, -0.1, -0.035, 'concrete');
    }
    w.box(0, w.len, TOP - 0.35, TOP + 0.05, 0, 0.12, 'stone');
  }
  const end = new Front(b, r, [-7.3, 28.3]); end.wall(rect(0, end.len, 0, TOP), [], 'brick');
  roofSheet(b, ([p, q, r, [-7.3, 28.3], [-7.15, 27.0]] as P2[]).map(([x, z]) => [x, TOP, z]), 'slate');
}

function snapped(edge: number): {f: Frame; len: number} {
  const {f: f0, len} = ringFrame(RING, edge);
  const offs = [0.25, 0.5, 0.75].flatMap(u => [6, 11].map(y => probe.offset(f0, len * u, y))).filter((o): o is number => o !== null).sort((a, c) => a - c);
  const off = offs.length ? offs[Math.floor(offs.length / 2)] : 0;
  return {f: {...f0, origin: [f0.origin[0] + f0.n[0] * off, f0.origin[1] + f0.n[1] * off]}, len};
}

/**
 * Kalverstraat side: shop windows with a dark fascia over them, plain white-framed upper windows on a 2.6 m pitch up to the
 * wall head (w02-71 Score/Mango, w04-157 Topman, w08-73 DOGO). Shop lettering is tenant signage and not drawn.
 */
function kalverstraat(b: BuildingTools, edge: number) {
  const {f, len} = snapped(edge);
  // 3DBAG leaves the north strip of the ring empty: draw only on faces with a shell wall behind them along their whole length
  if (len < 3 || [0.03, 0.5, 0.97].some(u => probe.offset(ringFrame(RING, edge).f, len * u, 2) === null)) return;
  const heads = [0.25, 0.5, 0.75].map(u => roofHeightAt(src.surfaces as never, f.origin[0] + f.tangent[0] * len * u - f.n[0] * 0.8, f.origin[1] + f.tangent[1] * len * u - f.n[1] * 0.8) ?? 0);
  const head = Math.min(...heads);
  const e = len - 0.2;
  slab(b, f, len / 2, 0, e, 0.3, 0.1, 'stone');
  slab(b, f, len / 2, 0.3, e - 0.4, 3.0, 0.06, 'glass');
  for (let i = 0, n = Math.max(1, Math.round((e - 0.4) / 2.2)); i <= n; i++) plate(b, f, 0.3 + (len - 0.6) * i / n, 0.3, 0.1, 3.0, 0.06, 0.14, 'dark');
  slab(b, f, len / 2, 3.3, e, 0.8, 0.14, 'bronze');
  const cols = Math.floor((len - 0.6) / 2.6);
  for (let y0 = 4.8; y0 + 2.2 < head - 0.6; y0 += 3.3) {
    for (let i = 0; i < cols; i++) {
      const c = len / 2 + (i - (cols - 1) / 2) * 2.6;
      slab(b, f, c, y0, 1.4, 2.1, 0.06, 'glass');
      for (const k of [-1, 0, 1]) plate(b, f, c + k * 0.65, y0, k ? 0.1 : 0.07, 2.1, 0.06, 0.13, 'frame');
      for (const y of [y0, y0 + 2.0, y0 + 1.45]) plate(b, f, c, y, 1.4, 0.1, 0.06, 0.13, 'frame');
    }
  }
}
