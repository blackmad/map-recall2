import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {disc, getSink, put, ringFrame, setSink, slab, type Frame} from './nearbar-kit';
import {shellRows, shellWalls, wallLetters} from './houthavens-shell';
import {cutShellOpenings, rectOutline, revealLining, type Outline} from './shell-openings';
import source from './olvg-west-footprints.json';

/**
 * OLVG West, Jan Tooropstraat 164 (BAG pand 0363100012074757, BAG 1966; feedback 36515e24 "I think we failed to build the
 * entrance?"). The game drew the campus as a 9.5 m white OSM extrusion with blue window boxes and invented ward slabs; the
 * Jan Tooropstraat front is two dark purple-brown brick slabs raised on white round columns over an open bicycle undercroft,
 * with ribbon windows in dark frames (white opening sashes) and thin cream bands, and the main entrance between the north slab
 * and the white 1966 block: a two-storey glazed hall with orange-brown timber fins, a white round column, a dark vestibule
 * at its north end and the blue house number 164 on the brick beside it.
 *
 * Massing is the 3DBAG LoD2.2 shell (CC BY 4.0) of the whole pand, every wall and roof as reconstructed. 3DBAG made a lean-to
 * of the south slab's open undercroft (surfaces 1, 31, 32, 754: a sloped "roof" 1.5-9.7 m and a 9.5 m wall where the photos
 * show one flat brick front to 17.2 m); that front is redrawn as one brick plane on the BAG line in front of it.
 * Read from the Gemeente Amsterdam panoramas (CC BY 4.0) recording_2025-10-02_13-35-18_00371 / _00365 (2025-10-02, north slab
 * and entrance), 2025_10_10_07_13_12_00424 / _00427 (2025-10-10, sunlit north slab), TMX7316010203-002500_pano_0001_002588 /
 * _002584 (2022-04-08, south slab and its white stair tower). Storey lines from the 3DBAG wall tops (north slab 13.8 m =
 * undercroft + 3 storeys, entrance block and south slab 17.2 m = undercroft + 4) and the aimed views; window rhythm simplified
 * to one 7.2 m bay. Walls away from Jan Tooropstraat have no photo in this pass: pale panel, `inferred` in the inventory.
 */
type Src = {nativeRing: number[][]; facadeRing: number[][]; surfaces: Surface[]};
const src = source as unknown as Src;

/** The Jan Tooropstraat line: ring edge 57 (north slab and entrance block, -63.1,-112.5 -> -85.3,-28.4) continues as edge 61. */
const A: [number, number] = [-63.1, -112.5];
const TAN: [number, number] = (() => { const d = [-85.3 - A[0], -28.4 - A[1]], L = Math.hypot(d[0], d[1]); return [d[0] / L, d[1] / L]; })();
const OUT: [number, number] = [-TAN[1], TAN[0]];
/** Depth behind the street line (m) and height of a point. */
const depth = (x: number, z: number) => -((x - A[0]) * OUT[0] + (z - A[1]) * OUT[1]);
/**
 * 3DBAG surfaces left out of the shell: none. The lean-to artefact on the south slab (surfaces 1, 31, 32, 754) stays, because
 * dropping it opens a 42-49 m boundary loop in the shell (audit:glb holes); it lies behind the redrawn brick front and under the
 * 17.2 m roof, so the street does not see it.
 */
const SKIP = new Set<number>([]);
const SOFFIT = 3.0, STOREY = 3.5;

/**
 * Frame on the 3DBAG plane of edge 57: the shell wall runs 0.71 m behind the BAG line at the north end and 0.14 m at the south
 * (measured on the shell, linear), so trim laid on the BAG line would float. t from the north corner (left, seen from the street).
 */
function northFrame(): Frame {
  const {f} = ringFrame(src.facadeRing, 57);
  const L = 87.2, d0 = -0.71, d1 = -0.14;
  const P: [number, number] = [A[0] + OUT[0] * d0, A[1] + OUT[1] * d0];
  const Q: [number, number] = [A[0] + TAN[0] * L + OUT[0] * d1, A[1] + TAN[1] * L + OUT[1] * d1];
  let tx = Q[0] - P[0], tz = Q[1] - P[1];
  const M = Math.hypot(tx, tz);
  tx /= M; tz /= M;
  const n: [number, number] = [-tz, tx];
  if (n[0] * f.n[0] + n[1] * f.n[1] < 0) throw new Error('olvg-west: edge 57 frame faces inward');
  return {origin: P, tangent: [tx, tz], n};
}
/** Frame on edge 61 (the south slab, -89.3,-13.3 -> -100.7,29.7), t from its north end; the redrawn front stands on this line. */
function southFrame(): Frame {
  const a = src.facadeRing[61], c = src.facadeRing[62];
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const tx = (c[0] - a[0]) / L, tz = (c[1] - a[1]) / L;
  return {origin: [a[0], a[1]], tangent: [tx, tz], n: [-tz, tx]};
}

export function buildOlvgWest(_w: number, _d: number, b: BuildingTools) {
  // brick: the two Jan Tooropstraat slabs and their returns (within 23 m of the street line, tops at most 17.4 m); white: the
  // 1966 block beside the entrance (edge 59, measured); everything else pale panel (no photo in this pass)
  const isBrick = (s: Surface) => s.rings[0].every(p => depth(p[0], p[2]) < 23 && p[1] <= 17.45);
  const isWhite = (s: Surface) => s.rings[0].every(p => p[0] < -84 && p[2] > -29.5 && p[2] < -13);
  const nf = northFrame(), sf = southFrame();
  // north slab t 0-58.5 (13.8 m), entrance block t 58.5-87.2 (17.2 m) with the hall over its last 18 m; south slab four storeys
  // over t 0-40.4, the first bay of the first floor left out (its frames reached the 3DBAG lean-to roof behind the front)
  const north: [number, number, number][] = [], south: [number, number, number][] = [];
  for (const [t0, t1, top] of [[0, 58.5, 13.8], [58.5, 87.2, 17.2]] as const) {
    const storeys = Math.round((top - SOFFIT) / STOREY);
    // the hall takes the entrance block's ground and first floor east of t 69
    for (let k = 0; k < storeys; k++) north.push([t0, k === 0 && t1 > 80 ? 69.0 : t1, SOFFIT + k * STOREY]);
  }
  for (let k = 0; k < 4; k++) south.push([k === 1 ? 7.2 : 0, 40.4, SOFFIT + k * STOREY]);
  // the ribbon windows stand in openings cut through the walls (lane stickers 2026-12-17, check:window-stickers): on the
  // north slab and entrance block the 3DBAG wall itself; on the south slab the redrawn brick front (to 16.1 m, a solid
  // parapet above) and the 3DBAG walls standing in its plane, the leaning lean-to wall 0-0.31 m behind it included
  const holes = (rows: [number, number, number][]) => rows.flatMap(([t0, t1, y]) => bays(t0, t1).map(t => ribbonOutline(t, y)));
  const front: Surface & {redrawn: true} = {type: 'WallSurface', redrawn: true, rings: [[[0, 0], [28.8, 0], [28.8, 16.1], [0, 16.1]].map(([t, y]) => at3(sf, t, y))]};
  const surfaces = cutShellOpenings(cutShellOpenings([...src.surfaces, front], nf, holes(north), 0.1), sf, [...holes(south), ...towerOutlines(40.4, 44.5)], 0.35);
  addShell(b, {...src, surfaces} as never, {
    wall: 'concrete', roof: 'slate',
    skip: (_s, i) => SKIP.has(i),
    wallFor: s => ('redrawn' in s ? 'brick' : isWhite(s) ? 'white' : isBrick(s) ? 'brick' : 'concrete'),
  });
  for (const o of holes(north)) revealLining(b, nf, o, 0, -RIBBON_BACK, 'brick');
  for (const o of holes(south)) revealLining(b, sf, o, 0, -RIBBON_BACK, 'brick');
  const sink0 = getSink();
  // every trim box sinks 0.1 m (+ a 4.5 cm stagger) behind its wall plane, so it touches the wall without coplanar back faces
  setSink(0.1, true);
  undercroft(b, nf, 0, 69.0);
  for (const [t0, t1, top] of [[0, 58.5, 13.8], [58.5, 87.2, 17.2]] as const) bands(b, nf, t0, t1, top);
  for (const [t0, t1, y] of north) ribbon(b, nf, t0, t1, y);
  entrance(b, nf);
  // south slab: the solid parapet over its holed front, undercroft, four storeys, the white stair tower at the south end
  slab(b, sf, 14.4, 16.1, 28.8, 1.0, 0.4, 'brick', -0.4);
  undercroft(b, sf, 0, 40.4);
  bands(b, sf, 0, 40.4, 17.2);
  for (const [t0, t1, y] of south) ribbon(b, sf, t0, t1, y);
  stairTower(b, sf, 40.4, 44.5);
  whiteBlock(b);
  setSink(sink0);
  inferredWindows(b, (s: Surface) => !isWhite(s) && !isBrick(s));
}

/** Model point of frame-local (t, y) on the frame's line. */
const at3 = (f: Frame, t: number, y: number) => [f.origin[0] + f.tangent[0] * t, y, f.origin[1] + f.tangent[1] * t];

/**
 * Walls with no photo in this pass (the courtyard fingers, ward towers and east side): plain window rows on a 3.6 m x 3.5 m
 * grid so a 30 m tower is not a blank slab. Inferred, labelled so in the inventory; to be replaced wall by wall from photos.
 */
function inferredWindows(b: BuildingTools, pale: (s: Surface) => boolean) {
  for (const w of shellWalls(src as never, 6, 6)) {
    const s = src.surfaces[w.index];
    if (SKIP.has(w.index) || !pale(s)) continue;
    const cols: number[] = [];
    for (let t = 1.8; t < w.len - 1.2; t += 3.6) cols.push(t);
    const sills: number[] = [];
    for (let y = w.base + 1.0; y + 1.5 < w.top - 0.8; y += 3.5) sills.push(y);
    shellRows(b, w, cols, sills, 2.2, 1.5, {frame: 'frame', glass: 'glass'});
  }
}

/** A white round column standing on the pavement line, `out` m in front of the wall plane. */
function column(b: BuildingTools, f: Frame, t: number, r: number, h: number, out: number, colour = 'stone') {
  put(b, f, new T.CylinderGeometry(r, r, h, 14).translate(0, h / 2, 0), t, 0, out, colour);
}

/**
 * The open ground storey 0-3.0 m: the bicycle undercroft reads as a dark band behind white round columns (r 0.25, one per 7.2 m
 * bay, standing 0.35 m proud), with the cream soffit band over it. Simplified: the undercroft is not cut into the shell.
 */
function undercroft(b: BuildingTools, f: Frame, t0: number, t1: number) {
  slab(b, f, (t0 + t1) / 2, 0, t1 - t0, SOFFIT - 0.1, 0.12, 'dark', 0);
  for (let t = t0 + 3.6; t < t1 - 1; t += 7.2) column(b, f, t, 0.25, SOFFIT - 0.05, 0.45);
}

/** Cream bands: the soffit band at 2.9-3.15 m, a thin line at each floor, the parapet coping. */
function bands(b: BuildingTools, f: Frame, t0: number, t1: number, top: number) {
  const w = t1 - t0, c = (t0 + t1) / 2;
  slab(b, f, c, SOFFIT - 0.12, w, 0.26, 0.16, 'stone', 0);
  for (let y = SOFFIT + STOREY; y < top - 1; y += STOREY) slab(b, f, c, y - 0.08, w, 0.1, 0.12, 'stone', 0);
  slab(b, f, c, top - 0.6, w + 0.05, 0.3, 0.16, 'stone', 0);
}

/** Ribbon window: 5.0 m x 1.7 m, 0.8 m over the floor. Its frame's back stands RIBBON_BACK behind the wall face. */
const RIB_W = 5.0, RIB_H = 1.7, RIBBON_BACK = 0.25;
/** Bay centres of a ribbon row t0..t1: 7.2 m bays, the first 3.6 m in. */
function bays(t0: number, t1: number): number[] {
  const out: number[] = [];
  for (let t = t0 + 3.6; t + RIB_W / 2 < t1 + 0.01; t += 7.2) out.push(t);
  return out;
}
const ribbonOutline = (t: number, y: number): Outline => rectOutline(t - RIB_W / 2, t + RIB_W / 2, y + 0.8, y + 0.8 + RIB_H);

/**
 * One storey of ribbon windows from `y` (floor): 7.2 m bays, a 5.0 m window 0.8-2.5 m over the floor in a dark frame with
 * four lights, the two outer lights white opening sashes, a dark sill. The window stands at the back of a brick reveal
 * (lane stickers 2026-12-17): frame front 11 cm, glass front 15 cm, sash fronts 5 cm behind the wall face; the sill stays on the face.
 */
function ribbon(b: BuildingTools, f: Frame, t0: number, t1: number, y: number) {
  const W = RIB_W, H = RIB_H, y0 = y + 0.8, R = -RIBBON_BACK;
  for (const t of bays(t0, t1)) slab(b, f, t, y0 - 0.1, W + 0.1, 0.1, 0.18, 'frame', 0);
  const s0 = getSink();
  setSink(0);
  for (const t of bays(t0, t1)) {
    slab(b, f, t, y0 + 0.04, W - 0.16, H - 0.12, 0.1, 'glass', R);
    // frame: head, bottom rail, jambs and three mullions, proud of the glass
    slab(b, f, t, y0 + H - 0.08, W, 0.08, 0.14, 'frame', R);
    slab(b, f, t, y0, W, 0.05, 0.14, 'frame', R);
    for (const u of [-W / 2 + 0.04, -1.25, 0, 1.25, W / 2 - 0.04]) slab(b, f, t + u, y0 + 0.01, 0.08, H - 0.1, 0.14, 'frame', R);
    for (const u of [-W / 2 + 0.55, W / 2 - 0.55]) {
      slab(b, f, t + u, y0 + 0.08, 0.5, 0.06, 0.2, 'white', R);
      slab(b, f, t + u, y0 + H - 0.16, 0.5, 0.06, 0.2, 'white', R);
      for (const s of [-0.22, 0.22]) slab(b, f, t + u + s, y0 + 0.15, 0.06, H - 0.32, 0.2, 'white', R);
    }
  }
  setSink(s0, true);
}

/**
 * The main entrance, t 69-87.2 on edge 57 (the last 18 m before the white block): a glazed hall over ground and first floor
 * (0-6.4 m) with orange-brown timber fins every 1.5 m, a white round column (r 0.4) at t 80, a dark vestibule box at the north
 * end with its doors, and the blue house number 164 on the brick to the hall's left at first-floor height.
 */
function entrance(b: BuildingTools, f: Frame) {
  const t0 = 69.0, t1 = 87.1, top = SOFFIT + STOREY - 0.1;
  slab(b, f, (t0 + t1) / 2, 0, t1 - t0, top, 0.11, 'glass', 0);
  slab(b, f, (t0 + t1) / 2, top - 0.05, t1 - t0, 0.2, 0.25, 'stone', 0);
  for (const y of [2.6, 0.02]) slab(b, f, (t0 + t1) / 2, y, t1 - t0, 0.08, 0.16, 'frame', 0);
  for (let t = t0 + 0.4; t < t1; t += 1.5) slab(b, f, t, 0.03, 0.22, top - 0.06, 0.55, 'ochre', 0);
  column(b, f, 80.0, 0.4, top, 1.2);
  // vestibule: dark box 3.6 m wide, 3.0 m tall, 1.6 m out, its doors on its face
  // the box is dark steel ('bronze'), its door pair outlined in grey strips: glass or door colours on a box 1.6 m out read to
  // the openings gate as a pane hanging off the hall wall
  slab(b, f, 71.4, 0, 3.6, 3.0, 1.66, 'bronze', 0);
  for (const u of [-1.1, 0, 1.1]) slab(b, f, 71.4 + u, 0.02, 0.06, 2.3, 0.03, 'concrete', 1.66);
  slab(b, f, 71.4, 2.3, 2.26, 0.06, 0.03, 'concrete', 1.66);
  wallLetters(b, f, '164', 66.0, 3.9, 1.0, 2.4, 'blue', 0.06, 0.06);
}

/**
 * The white stair tower closing the south slab (n5): white panels to the full height (18 cm proud) with a stack of dark windows.
 * The panels are cladding drawn round the windows; each window is cut through the 3DBAG wall behind (TOWER_WINDOWS, in the
 * south front's openings) and stands in the panels' white reveal, its glass front 6 cm behind the wall, 24 cm behind the panel
 * face (lane stickers 2026-12-17).
 */
const TOWER_G = 2.2, TOWER_YS = [1.2, 4.7, 8.2, 11.7];
const towerOutlines = (t0: number, t1: number): Outline[] => TOWER_YS.map(y => rectOutline((t0 + t1) / 2 - TOWER_G / 2, (t0 + t1) / 2 + TOWER_G / 2, y, y + TOWER_G));
function stairTower(b: BuildingTools, f: Frame, t0: number, t1: number) {
  const c = (t0 + t1) / 2, G = TOWER_G, gl = c - G / 2, gr = c + G / 2, TOP = 17.3, ys = TOWER_YS;
  slab(b, f, (t0 + gl) / 2, 0, gl - t0, TOP, 0.18, 'white', 0);
  slab(b, f, (gr + t1) / 2, 0, t1 - gr, TOP, 0.18, 'white', 0);
  let yb = 0;
  for (const y of ys) { slab(b, f, c, yb, G, y - yb, 0.18, 'white', 0); yb = y + G; }
  slab(b, f, c, yb, G, TOP - yb, 0.18, 'white', 0);
  const s0 = getSink();
  setSink(0);
  for (const y of ys) {
    slab(b, f, c, y, G, G, 0.03, 'glass', -0.09);
    slab(b, f, c, y + 1.05, 2.16, 0.08, 0.04, 'frame', -0.06);
    slab(b, f, c, y + 0.02, 0.08, 2.16, 0.04, 'frame', -0.06);
  }
  setSink(s0, true);
}

/**
 * The white 1966 block south of the entrance (edge 59, 15.6 m, 18.7 m tall; n3): grey ribbon windows in white frames on three
 * upper floors and the ground floor, and at the top, on a closed wall, "olvg west" in blue with a white cross on a red disc
 * (city panorama of summer 2025 from across the street; feedback 36515e24).
 */
function whiteBlock(b: BuildingTools) {
  const {f, len} = ringFrame(src.facadeRing, 59);
  for (const y of [1.0, 4.6, 8.2, 11.8]) {
    slab(b, f, len / 2, y, len - 3.2, 1.5, 0.1, 'glass', 0);
    for (let t = 1.6; t <= len - 1.5; t += (len - 3.2) / 6) slab(b, f, t, y + 0.02, 0.08, 1.46, 0.16, 'white', 0);
    slab(b, f, len / 2, y - 0.08, len - 3.1, 0.08, 0.14, 'white', 0);
  }
  wallLetters(b, f, 'olvg', 4.8, 14.9, 1.9, 5.4, 'blue', 0.04, 0.06);
  wallLetters(b, f, 'west', 3.4, 13.9, 0.7, 2.6, 'blue', 0.04, 0.06);
  disc(b, f, 8.4, 16.9, 0.75, 0.1, 'red', 0);
  setSink(0);
  for (const [w, h] of [[0.9, 0.24], [0.24, 0.9]]) slab(b, f, 8.4, 16.9 - h / 2, w, h, 0.04, 'white', 0.11);
}
