import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell} from './worship-shell';
import {onWall, wallsOf, type Wall} from './worship-walls';
import {archWindow, wallBetween, wallPoint} from './worship-kit';
import source from './willem-de-zwijgerkerk-footprints.json';
import {raisedLettering} from './ornament-kit';
import {archBand, archSlab, poly, slab, type Frame} from './nearbar-kit';

/**
 * Willem de Zwijgerkerk, Olympiaweg 14 (Cornelis Kruyswijk, 1931, Amsterdam School). Dark red-brown brick, dark tiled roofs:
 * a steep N-S nave with gables at both ends, pent-roofed aisles with a row of small clerestory windows above them, a
 * transverse north gable with a 6-window ground row and a 3-window group over a white ledge, and a slender clock tower beside
 * the south gable. Massing is the 3DBAG LoD2.2 shell; the tower needle is cut at 31 m and rebuilt as a stone cornice, green
 * copper clock drum and dome (3DBAG top 36.1 m). References: municipal panoramas 2025-07-29 (12-06-07_02930 north gable,
 * 13-09-56_00001 east wall, 13-09-56_00010 entrance/tower) and a Wikimedia Commons view of the south gable and tower.
 */
const TOWER_CUT = 31;
const patched = {
  ...source,
  surfaces: (source.surfaces as {type: string; rings: number[][][]}[]).map(s => {
    const ys = s.rings[0].map(p => p[1]);
    if (s.type === 'WallSurface' && Math.max(...ys) > TOWER_CUT) return {...s, rings: s.rings.map(r => r.map(p => [p[0], Math.min(p[1], TOWER_CUT), p[2]]))};
    return s;
  }).filter(s => !(s.type === 'RoofSurface' && Math.min(...s.rings[0].map(p => p[1])) > 30)),
};
const walls = new Map(wallsOf(patched as never).map(w => [w.index, w]));
const wall = (i: number): Wall => walls.get(i)!;

/** Window with a thick pale surround (Amsterdam School reveals), glass and glazing bars. */
function win(b: BuildingTools, w: Wall, t: number, y: number, wd: number, h: number, bars = 2, surround = 0.12, sill = false) {
  const s = surround;
  onWall(b, w, t, y - s, wd + 2 * s, h + 2 * s, 0.07, 'frame', 0); // pale reveal
  // Layers 5 cm apart (reveal front 0.07, glass 0.12, bars 0.17): the 2026-10 stack put them 3 cm apart, which the
  // geometry audit's zfight-tight band reads as bleeding through at distance (second pass 2026-11-29).
  onWall(b, w, t, y, wd, h, 0.08, 'glass', 0.04, 'pane');
  for (let k = 1; k <= bars; k++) onWall(b, w, t - wd / 2 + wd * k / (bars + 1), y, 0.05, h, 0.13, 'frame', 0.04);
  onWall(b, w, t, y + h * 0.55, wd, 0.05, 0.13, 'frame', 0.04);
  if (sill) onWall(b, w, t, y - s - 0.08, wd + 2 * s + 0.2, 0.09, 0.16, 'stone', 0);
}

export function buildWillemDeZwijgerkerk(_w: number, _d: number, b: BuildingTools) {
  addShell(b, patched as never, {wall: 'brick', roof: 'slate'});
  (b as {mark?: (n: string) => void}).mark?.('shell');

  // --- Clock tower (walls 36 front, 49 side, 108, 87), clamped at 31 m ---
  const tf = wall(36), ts = wall(49);
  for (const [w, t0] of [[tf, 1.5], [ts, 1.9]] as [Wall, number][]) {
    win(b, w, t0, 8.0, 0.7, 3.0, 1, 0.1); // tall slit window
    for (const dt of [-0.55, 0, 0.55]) onWall(b, w, t0 + dt, 27.6, 0.3, 2.3, 0.05, 'dark', 0.01); // louvre slots under the cornice
  }
  archWindow(b, tf, 1.5, 0, 1.5, 2.9, {trim: 'stone', glass: 'dark', mullions: 1}); // arched entrance in the tower foot
  onWall(b, tf, 1.5, 3.7, 0.45, 0.45, 0.1, 'stone', 0); // medallion head over the arch
  const th = Math.atan2(tf.n[0], tf.n[1]), cx = -1.15, cz = 22.0;
  b.box(cx, TOWER_CUT, cz, 3.5, 0.4, 4.5, 'stone', th);
  const prof = [[1.3, 0], [1.3, 2.7], [1.55, 2.85], [1.55, 3.1], [1.0, 3.3], [0.55, 3.7], [0.04, 4.1]].map(p => new T.Vector2(p[0], p[1]));
  b.add(new T.LatheGeometry(prof, 14), 'copper' as never, cx, TOWER_CUT + 0.4, cz);
  b.add(new T.CylinderGeometry(0.06, 0.06, 1.0, 5), 'copper' as never, cx, TOWER_CUT + 0.4 + 4.1 + 0.45, cz);
  for (let k = 0; k < 4; k++) { // clock dials on the drum
    const a = th + k * Math.PI / 2, nx = Math.sin(a), nz = Math.cos(a);
    for (const [r, off, col] of [[0.78, 1.31, 'dark'], [0.68, 1.37, 'white']] as [number, number, string][]) {
      const d = new T.CylinderGeometry(r, r, 0.06, 18);
      d.rotateX(Math.PI / 2); d.rotateY(a);
      b.add(d, col as never, cx + nx * off, TOWER_CUT + 0.4 + 1.5, cz + nz * off);
    }
  }

  // --- South gable (walls 15 + 84 form one plane; apex 20.8 m at t=6.6): tall narrow window and apex slit ---
  const sg = wallBetween([0.96, 19.74], [11.7, 15.13], 21, [0.394, 0.919]);
  // Reviewed 2026-10-10 against the 2024 panorama (head-on, 22 m): a round-arched entrance sits on the gable axis (no
  // projecting wing or canopy), "KERK" lettering over it, a wide three-light window group high in the gable, small slit
  // windows either side of the entrance and a slit at the apex. There is no tall window between entrance and group.
  const ax = 6.6;
  // Second pass 2026-11-29 (feedback 15fb6666 "sign looks weird, door looks weird"), read on the rectified 2024 crop
  // b_20241105_1332_Track11_Sphere_00007 (w03-157.jpg, 49.9 px/m, h = (856 - y) / 49.9): the entrance is a plain brick arch
  // 2.9 m wide, crown 3.9 m, with a deep reveal and dark timber doors (the white stone surround and the white cross of glazing
  // bars of the first pass are not there); a small carved head sits on the arch crown (3.85-4.7 m); the name plate is a dark
  // plaque with tapered ends, 2.75 x 0.62 m at 5.75-6.37 m, pale green capitals WILLEM DE ZWIJGER over a large KERK, on a
  // slender iron rod (5.3-7.0 m). The stone bar the first pass drew across the letters is not there.
  entranceArch(b, sg, ax);
  const sf = {origin: sg.origin, tangent: sg.tangent, n: sg.n};
  slab(b, sf, ax, 5.3, 0.05, 1.7, 0.05, 'dark', 0); // iron rod behind the plate
  const hw = 1.375, plate: [number, number][] = [[-hw, 0.62], [hw, 0.62], [hw - 0.28, 0.12], [hw - 0.42, 0], [-hw + 0.42, 0], [-hw + 0.28, 0.12]];
  poly(b, sf, ax, 5.75, plate, 0.06, 'greyBrick', 0.05);
  for (const [text, y, h, wmax] of [['WILLEM DE ZWIJGER', 6.2, 0.11, 1.9], ['KERK', 5.84, 0.3, 1.2]] as const) {
    const {geometry} = raisedLettering({text, heightM: h, maxWidthM: wmax, depthM: 0.05});
    const q = wallPoint(sg, ax, 0.11);
    b.add(geometry, 'copper', q[0], y, q[1], Math.atan2(sg.n[0], sg.n[1]));
  }
  onWall(b, sg, ax, 9.3, 4.9, 4.1, 0.08, 'white', 0); // pale frame of the three-light group
  for (const dx of [-1.6, 0, 1.6]) {
    onWall(b, sg, ax + dx, 9.5, 1.3, 3.7, 0.06, 'glass', 0.08, 'pane');
    for (const dy of [1.2, 2.4]) onWall(b, sg, ax + dx, 9.5 + dy, 1.3, 0.06, 0.1, 'frame', 0.1);
    onWall(b, sg, ax + dx, 9.5, 0.06, 3.7, 0.1, 'frame', 0.1);
  }
  for (const dx of [-5.5, 4.1]) { // small slit windows beside the entrance
    onWall(b, sg, ax + dx, 1.4, 0.8, 1.4, 0.07, 'frame', 0);
    onWall(b, sg, ax + dx, 1.5, 0.5, 1.2, 0.06, 'glass', 0.05, 'pane');
  }
  onWall(b, sg, ax, 17.4, 0.4, 1.7, 0.06, 'dark', 0.01); // apex slit

  for (const [t, y, wd] of [[0.5, 10.9, 1.5], [11.1, 12.9, 0.9]] as [number, number, number][]) onWall(b, sg, t, y, wd, 0.16, 0.9, 'white', 0); // corner eave canopies

  // --- North transverse gable: dark plinth, six tall windows, three-window group over a white ledge ---
  const ng = wallBetween([-2.83, -15.59], [-10.23, -12.38], 15.5, [-0.399, -0.917]);
  const c = ng.length / 2;
  onWall(b, ng, c, 0, ng.length, 2.0, 0.05, 'greyBrick', 0.0);
  for (let k = 0; k < 6; k++) win(b, ng, c + (k - 2.5) * 1.3, 2.2, 0.72, 2.5, 2, 0.1, true);
  onWall(b, ng, c, 6.9, 4.6, 0.16, 0.3, 'stone', 0);
  for (const dx of [-0.25, 0.25]) onWall(b, ng, c + dx, 13.1, 0.2, 1.1, 0.06, 'dark', 0.02); // twin apex slits
  for (const dt of [-1.55, 0, 1.55]) win(b, ng, c + dt, 7.2, dt === 0 ? 1.2 : 0.7, 1.6, dt === 0 ? 3 : 2, 0.08);

  // --- East side: six wide low windows in the aisle wall (48), nine clerestory windows (18 + 43 plane), dark plinth ---
  const ea = wall(48);
  onWall(b, ea, ea.length / 2, 0, ea.length, 1.7, 0.05, 'greyBrick', 0.0);
  for (let k = 0; k < 7; k++) win(b, ea, 1.7 + k * 1.96, 1.9, 1.2, 0.8, 1, 0.1); // seven small paned windows (photo: front.jpg rectified)
  onWall(b, ea, 15.4, 1.9, 0.2, 0.8, 0.06, 'dark', 0.02); // slim slit at the south end
  const ec = wallBetween([3.06, -10.43], [10.46, 6.78], 10.6, [0.92, -0.39]);
  ec.origin = [ec.origin[0] - ec.n[0] * 0.09, ec.origin[1] - ec.n[1] * 0.09]; // the shell's two clerestory walls sit 9 cm behind the chord between their ends
  for (let k = 0; k < 9; k++) win(b, ec, 1.2 + k * 2.0, 8.85, 1.0, 1.35, 1, 0.08);
  // --- North entrance wing (walls 28 + 26, east face; photo 2016 pano 8 m, 6.4 m wall): arched brown door on the south half,
  // row of four small square windows right of the gable axis.
  archWindow(b, wall(28), 1.0, 0, 1.1, 2.4, {trim: 'stone', glass: 'dark', mullions: 0});
  for (let k = 0; k < 4; k++) win(b, wall(26), 0.35 + k * 0.45, 1.7, 0.3, 0.35, 0, 0.04);
  // --- North-west low wing (walls 10 + 12, 7.8 m; 2024 crop b_20241105_1332_Track10_Sphere_00062, w05-336.jpg, 50 px/m,
  // h = (856 - y) / 50): a white timber fascia under the tiled roof at 3.2-3.4 m, a single brown door (t 3.0-4.0) and a
  // brown double door (t 5.7-7.7) beside a white pilaster (t 5.25-5.7), 2.9 m high. Second pass 2026-11-29.
  // Wall 12 stands 0.24 m behind wall 10's plane, so each part goes on its own wall.
  const w10 = wall(10), w12 = wall(12);
  const f10: Frame = {origin: w10.origin, tangent: w10.tangent, n: w10.n}, f12: Frame = {origin: w12.origin, tangent: w12.tangent, n: w12.n};
  slab(b, f10, w10.length / 2, 3.18, w10.length, 0.22, 0.3, 'white', 0);
  slab(b, f12, w12.length / 2, 3.18, w12.length + 0.3, 0.22, 0.3, 'white', 0);
  slab(b, f12, 0.37, 0.1, 0.4, 2.9, 0.06, 'white', 0);
  for (const [f, t, wd] of [[f10, 3.5, 1.0], [f12, 1.6, 1.95]] as [Frame, number, number][]) {
    for (const dt of [-(wd + 0.08) / 2, (wd + 0.08) / 2]) slab(b, f, t + dt, 0.1, 0.08, 2.88, 0.1, 'white', 0);
    slab(b, f, t, 2.9, wd + 0.16, 0.08, 0.1, 'white', 0);
    slab(b, f, t, 0.1, wd, 2.8, 0.05, 'dark', 0);
    if (wd > 1.5) slab(b, f, t, 0.15, 0.05, 2.75, 0.05, 'greyBrick', 0.05);
  }
  // --- West side (hidden behind the housing block; mirrored from the east evidence): clerestory + aisle windows ---
  const wc = wallBetween([-3.36, 11.43], [-10.14, -4.31], 10.5, [-0.918, 0.396]);
  for (let k = 0; k < 8; k++) win(b, wc, 1.2 + k * 2.0, 8.85, 1.0, 1.35, 1, 0.08);
  const wa = wall(91);
  for (let k = 0; k < 3; k++) win(b, wa, 1.5 + k * 2.6, 1.7, 1.6, 1.1, 1, 0.12);
  void wallPoint;
}

/**
 * The south-gable entrance (2024 crop): a round brick arch 2.9 m wide with its crown at 3.9 m, a header ring a shade darker
 * than the wall, a 0.3 m reveal, and dark timber double doors with vertical boarding under a dark fanlight with three bars;
 * a small carved stone head on the crown.
 */
function entranceArch(b: BuildingTools, w: Wall, t: number) {
  const f: Frame = {origin: w.origin, tangent: w.tangent, n: w.n};
  const W = 2.9, H = 3.9;
  // Depth layers 5 cm or more apart (the audit's 2-3 cm band bleeds at distance): door 0-0.05, boarding 0.05-0.10,
  // header ring 0-0.14.
  archBand(b, f, t, 0, W + 0.44, H + 0.22, 0.22, 0.14, 'greyBrick', 0, 12); // header ring
  archSlab(b, f, t, 0, W, H, 0.05, 'dark', 0, 12); // timber doors and fanlight ground in the reveal
  const spring = H - W / 2;
  for (let k = 1; k < 10; k++) if (k !== 5) slab(b, f, t - W / 2 + W * k / 10, 0.05, 0.025, spring - 0.15, 0.05, 'greyBrick', 0.05); // boarding grooves
  slab(b, f, t, 0.05, 0.05, spring - 0.1, 0.05, 'greyBrick', 0.05); // meeting stiles
  slab(b, f, t, spring - 0.08, W - 0.1, 0.08, 0.05, 'greyBrick', 0.05); // transom under the fanlight
  for (const dx of [-0.5, 0, 0.5]) slab(b, f, t + dx, spring, 0.04, dx === 0 ? 1.35 : 1.2, 0.05, 'greyBrick', 0.05); // fanlight bars
  slab(b, f, t, 3.85, 0.55, 0.85, 0.22, 'stone', 0); // carved head on the crown
  slab(b, f, t, 4.15, 0.36, 0.42, 0.1, 'stone', 0.22);
}
