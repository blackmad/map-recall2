/**
 * The old school of the Theo Thijssenschool, Anjeliersstraat 153-157: BAG pand 0363100012168811, municipal monument 200455, built in 1874 to a
 * design by A.L. van Gendt as a city school with houses. Dark brick with yellow bands: five wide bays of segment-arched school windows between
 * buttresses with stone caps, the school's name on a tablet over the door, and at the west end a three-storey house with a pointed gable.
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0), laid flat on the BAG front: 3 July 2025 (recording_2025-07-03_07-31-54_01122) and
 * 16 December 2024 (b_20241216_0911_Track06_Sphere_00151); the yard side from b_20241216_0911_Track38_Sphere_00069 and the pictures of
 * 27 January 2022 (TMX7316010203-002445_pano_0012_000042 to _000044). Roofs from the AHN surface model (CC0).
 * `t` on the street front runs from the east end to the 1924 school (west).
 * APPROXIMATE: the ground floor of the yard side (behind a hedge), and the yard windows east of the second (behind the house with the mural).
 */
import type {BuildingTools} from './cultural-builders';
import {deck, Front, opening, outline, rect, roof, round, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';
import {backFace, solid} from './shell-front-kit';
import footprint from './anjeliersstraat-155-footprints.json';

type P3 = [number, number, number];
const BRICK: Col = 'brick', ARCH: Col = 'greyBrick', YELLOW: Col = 'gold', STONE: Col = 'concrete', DARKSTONE: Col = 'stone', WHITE: Col = 'frame', BAR: Col = 'dark', DOOR: Col = 'bronze',
  PIPE: Col = 'green', IRON: Col = 'iron', TILE: Col = 'ochre', FLAT: Col = 'slate', PLASTER: Col = 'pink', CORNICE: Col = 'blue';
const FOOT = -0.25, ring = footprint.rings[0] as P2[], PARTY = 18.18;
/** Front of the school part, and the lines of its roof as [depth behind the front, height]. */
const EAVE = 11.28, DEEP = 16.4, FOLDS: P2[] = [[0, 11.5], [5.9, 15.45], [7.9, 14.2], [9.9, 15.5], [DEEP, 11.35]];
/** The house: depth of its front block, height of the block's roof, eaves and ridge of the rear wing. */
const BLOCK = 5.7, TOP = 14.2, WING = 10.75, RIDGE = 12.9, MID = 21.72;
const arched = (t: number, w: number, y0: number, y1: number, rise: number): Hole => ({t, w, y0, y1, rise, seg: 6});

/** A flat bar between two points of a front, `w` wide, at depth `o`. */
const stick = (f: Front, p: P2, q: P2, w: number, o: number, c: Col) => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[1] - p[1]) / l * w / 2, y = (q[0] - p[0]) / l * w / 2; f.face([[p[0] + x, p[1] - y], [q[0] + x, q[1] - y], [q[0] - x, q[1] + y], [p[0] - x, p[1] + y]], [], o, c);
};

/** A school window: white frame with a heavy post, a transom, diamond panes above it and steel panes below. */
function schoolWindow(f: Front, h: Hole, mid: number, rows: number[], low?: number) {
  const D = 0.24, o = -D + 0.045, a = h.t - h.w / 2, spring = h.y1 - (h.rise ?? 0);
  f.glaze(h, {frame: WHITE, depth: D, bar: 0.11, lights: 1, transoms: low ? [mid, low] : [mid], rail: true});
  solid(f, h.t - 0.075, h.t + 0.075, h.y0 + 0.02, h.y1 - 0.05, -D + 0.02, -0.08, WHITE); solid(f, a + 0.02, a + h.w - 0.02, mid - 0.06, mid + 0.06, -D + 0.02, -0.09, WHITE);
  for (const s of [-1, 1]) {
    const c = h.t + s * (h.w / 4 - 0.01), half = h.w / 4 - 0.1, lo = low ?? h.y0 + 0.1;
    f.patch(c - 0.016, c + 0.016, lo + 0.05, mid - 0.06, o, BAR); for (const y of rows) f.patch(c - half, c + half, y - 0.016, y + 0.016, o + 0.004, BAR);
    const y = (mid + 0.06 + spring) / 2 + 0.05, r = 0.2, d: P2[] = [[c - r, y], [c, y - r], [c + r, y], [c, y + r]];
    d.forEach((p, i) => stick(f, p, d[(i + 1) % 4], 0.03, o, BAR));
    for (const [p, q] of [[[c - half, y], d[0]], [d[2], [c + half, y]], [[c, mid + 0.06], d[1]], [d[3], [c, spring - 0.02]]] as [P2, P2][]) if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.03) stick(f, p, q, 0.03, o + 0.004, BAR);
  }
}

/** A brick arch over an opening with yellow blocks at its ends and a yellow keystone. */
function arch(f: Front, h: Hole, w: number, out = 0.04) {
  f.hood(h, ARCH, w, out); const spring = h.y1 - (h.rise ?? 0);
  for (const s of [-1, 1]) { const x = h.t + s * (h.w / 2 + 0.01), lean = s * 0.16, p: P2[] = [[x, spring + 0.01], [x + s * 0.13, spring - 0.01], [x + s * 0.13 + lean, spring + w * 0.94], [x + lean * 0.9, spring + w + 0.03]]; f.slab(s > 0 ? p : p.reverse(), 0, out + 0.015, YELLOW); }
  f.keystone(h, YELLOW, 0.2, 0.01, w + 0.07, out + 0.03);
}

/** One leaf of a door: stiles and rails round its panels, each with boards or glass, and a pale weather bar at its foot. */
type Panel = [y0: number, y1: number, kind: 'boards' | 'glass'];
function leaf(f: Front, p: number, q: number, y0: number, y1: number, o: number, panels: Panel[], stile = 0.13) {
  const a = p + stile, e = q - stile, face = o + 0.055, rails = [y0, ...panels.flatMap(([u, v]) => [u, v]), y1];
  f.patch(p, q, y0, y1, o, DOOR);
  for (const [t0, t1] of [[p, a], [e, q]]) f.box(t0, t1, y0, y1, o + 0.001, face, DOOR);
  for (let k = 0; k < rails.length; k += 2) f.box(a, e, rails[k], rails[k + 1], o + 0.001, face - 0.004, DOOR);
  for (const [u, v, kind] of panels) {
    if (kind === 'glass') f.box(a + 0.03, e - 0.03, u + 0.04, v - 0.03, o + 0.001, o + 0.03, 'glass');
    else { const n = Math.round((e - a) / 0.1), w = (e - a) / n; for (let k = 0; k < n; k++) f.box(a + k * w + 0.012, a + (k + 1) * w - 0.012, u, v, o + 0.001, o + 0.022, DOOR); }
    f.box(a, e, u - 0.03, u + 0.015, face - 0.004, face + 0.018, PIPE);
  }
}

const SCHOOL = [2.83, 5.95, 9, 12.15, 15.45], BUTTRESS = [0.72, 7.42, 10.8, 17.78];

function school(b: BuildingTools, f: Front) {
  const low = SCHOOL.map((t, i) => i === 2 ? arched(t, 2, 0.32, 5.2, 0.34) : arched(t, 2.05, 1.72, 5.2, 0.34)), high = SCHOOL.map(t => arched(t, 2.02, 7.78, 10.5, 0.36));
  const d = outline(low[2]); // the door is cut from the foot up
  f.face([[0, 0.5], [d[0][0], 0.5], ...d.slice(2).reverse(), [d[1][0], 0.5], [PARTY, 0.5], [PARTY, EAVE], [0, EAVE]], [...low.filter((_, i) => i !== 2), ...high].map(h => outline(h)), 0, BRICK);
  for (const h of [...low, ...high]) f.rim(outline(h), -0.24, 0, BRICK, true);
  for (const [i, h] of low.entries()) {
    if (i === 2) continue;
    schoolWindow(f, h, 4.2, [2.9, 3.52], 2.28); arch(f, h, 0.44); solid(f, h.t - 1.15, h.t + 1.15, 1.6, 1.74, -0.1, 0.09, STONE);
  }
  for (const h of high) {
    schoolWindow(f, h, 9.36, [8.35, 8.88]); arch(f, h, 0.46); f.hood(h, YELLOW, 0.07, 0.05, 0.47); solid(f, h.t - 1.15, h.t + 1.15, 7.66, 7.8, -0.1, 0.1, DARKSTONE); f.dentils(h.t - 1.1, h.t + 1.1, 7.55, 7.66, 0.16, 0.5, 0.06, ARCH);
  }
}

/** The double door under its window, the tablet with the school's name over it. */
function entrance(f: Front) {
  const h = opening(8.02, 9.98, 0.3, 3.18), up = arched(9, 1.96, 3.3, 5.2, 0.34);
  solid(f, 8.02, 9.98, 3.16, 3.32, -0.24, -0.06, WHITE); schoolWindow(f, up, 4.2, [3.78]); arch(f, arched(9, 2, 0.32, 5.2, 0.34), 0.44);
  for (const [p, q] of [[7.99, 8.99], [9.01, 10.01]]) leaf(f, p, q, 0.3, 3.16, -0.24, [[0.5, 1.68, 'boards'], [1.84, 3.02, 'boards']], 0.15);
  f.box(8.95, 9.05, 0.3, 3.16, -0.185, -0.155, DOOR); solid(f, 8.91, 8.95, 1.42, 1.72, -0.19, -0.165, PIPE); solid(f, 8.8, 8.95, 1.58, 1.61, -0.17, -0.12, PIPE); solid(f, 9.42, 9.62, 2.1, 2.15, -0.225, -0.2, PLASTER);
  solid(f, 7.95, 10.05, FOOT, 0.3, -0.24, 0.12, DARKSTONE);
  // tablet in a stone frame
  f.patch(7.92, 10.32, 6.56, 6.78, 0.035, STONE); for (const [y0, y1] of [[6.5, 6.56], [6.78, 6.84]]) solid(f, 7.86, 10.38, y0, y1, 0, 0.09, CORNICE); for (const t of [7.86, 10.32]) solid(f, t, t + 0.06, 6.56, 6.78, 0, 0.09, CORNICE);
  const y = 6.67, c = 0.15, put = (w: string, p: number, q: number) => strokeLetters(f, w, (p + q) / 2, y, 0.06, c, IRON, q - p, 0.085, 0.03), dot = (t: number) => solid(f, t, t + 0.022, y - c / 2, y - c / 2 + 0.022, 0.03, 0.06, IRON);
  put('OPENBARE', 7.99, 8.66); put('SCHOOL', 8.72, 9.2); put('V', 9.26, 9.35); dot(9.36); put('GEW', 9.42, 9.68); dot(9.7); put('LO', 9.76, 9.91); dot(9.92); put('NO', 9.98, 10.14); dot(10.15);
  const draw = (t: number, line: P2[]) => line.slice(1).forEach((q, i) => { const at = (v: P2): P2 => [t + v[0] * 0.05, y + (v[1] - 0.5) * c]; stick(f, at(line[i]), at(q), 0.022, 0.06, IRON); });
  draw(10.185, [[0, 0.8], [0.3, 1], [0.8, 1], [1, 0.75], [0, 0], [1, 0]]); draw(10.255, [[1, 1], [0.1, 1], [0.05, 0.55], [0.7, 0.62], [1, 0.35], [0.7, 0], [0, 0.05]]);
  // number 157, intercom and a notice beside the door
  solid(f, 10.14, 10.36, 2.38, 2.5, 0, 0.045, PLASTER); solid(f, 10.16, 10.34, 1.44, 1.84, 0, 0.07, BAR); solid(f, 10.16, 10.34, 1.9, 2.0, 0, 0.045, PLASTER); solid(f, 10.66, 10.86, 1.62, 1.9, 0.2, 0.285, PLASTER);
}

/** Everything that runs along the school: foot, yellow bands, the yellow brick frieze, string course, cornice, buttresses and rainpipes. */
function courses(f: Front) {
  f.face(rect(0, 8.02, FOOT, 0.5), [], 0, BRICK); f.face(rect(9.98, PARTY, FOOT, 0.5), [], 0, BRICK);
  for (const [p, q] of [[0, 8], [10, PARTY]]) f.run([[0, 0.5], [0.07, 0.5], [0.07, 0.62], [0, 0.72]], p, q, STONE);
  const bays = [[1.1, 7.12], [7.72, 10.5], [11.1, 17.45]], piers = (w: number) => [[1.1, SCHOOL[0]], ...SCHOOL.map((t, i) => [t, SCHOOL[i + 1] ?? 17.45])].map(([p, q], i) => [i ? p + w : p, i === 5 ? q : q - w]);
  for (const [p, q] of bays) {
    f.dentils(p + 0.08, q - 0.08, 6.25, 6.37, 0.17, 0.5, 0.07, YELLOW); f.band(p + 0.04, q - 0.04, 6.16, 6.25, 0.08, YELLOW); f.dentils(p + 0.08, q - 0.08, 6.03, 6.16, 0.25, 0.5, 0.05, YELLOW); f.band(p, q, 6.37, 6.46, 0.1, ARCH);
  }
  f.run([[0, 6.84], [0.1, 6.9], [0.13, 6.96], [0.13, 7.02], [0, 7.1]], 0, PARTY, DARKSTONE);
  for (const [y0, y1, w] of [[7.45, 7.58, 1.2], [9.6, 9.76, 1.05]]) for (const [p, q] of piers(w)) if (q - p > 0.15) f.band(p, q, y0, y1, 0.022, YELLOW);
  for (const y of [2.86, 4.3]) for (const [p, q] of piers(1.1)) if (q - p > 0.15) f.band(p, q, y, y + 0.07, 0.016, YELLOW);
  f.run([[-0.3, EAVE], [0.06, EAVE], [0.1, EAVE + 0.08], [0.24, EAVE + 0.12], [0.28, EAVE + 0.24], [-0.3, EAVE + 0.24]], 0, PARTY, CORNICE, true);
  for (const t of BUTTRESS) {
    const w = 0.32;
    solid(f, t - w - 0.05, t + w + 0.05, FOOT, 0.72, 0.02, 0.28, STONE); solid(f, t - w, t + w, 0.72, 6.1, -0.05, 0.22, BRICK); solid(f, t - w - 0.03, t + w + 0.03, 6.1, 6.8, -0.05, 0.27, BRICK);
    f.run([[0, 6.8], [0.3, 6.88], [0.36, 6.96], [0.36, 7.02], [0.2, 7.14], [0, 7.14]], t - w - 0.08, t + w + 0.08, DARKSTONE);
    solid(f, t - w + 0.02, t + w - 0.02, 7.1, 11.1, -0.05, 0.18, BRICK); solid(f, t - w - 0.03, t + w + 0.03, 11.1, 12.28, -0.34, 0.3, BRICK);
    for (const [y0, y1, out] of [[7.45, 7.58, 0.2], [9.6, 9.76, 0.2]]) f.box(t - w + 0.01, t + w - 0.01, y0, y1, 0.18, out, YELLOW); for (const s of [-0.2, 0.02]) solid(f, t + s, t + s + 0.17, 6.36, 6.62, 0.27, 0.3, YELLOW);
    solid(f, t - 0.07, t + 0.07, 11.3, 11.55, 0.3, 0.325, BAR);
    f.prism([[t - w - 0.1, 12.28], [t + w + 0.1, 12.28], [t + w + 0.1, 12.38], [t, 12.66], [t - w - 0.1, 12.38]], -0.4, 0.4, STONE);
  }
  for (const t of [4.12, 14.12]) { f.column(t, 0.17, 0, 6.5, 0.06, PIPE, 7); f.column(t, 0.2, 6.5, 11, 0.06, PIPE, 7); solid(f, t - 0.14, t + 0.14, 10.9, 11.24, 0.05, 0.3, PIPE); for (const s of [-0.3, 0.1]) solid(f, t + s, t + s + 0.2, 7.18, 7.56, 0, 0.1, PIPE); }
}

const SASH = [19.58, MID, 23.86];
function house(b: BuildingTools, f: Front) {
  const E = f.len, doors = [arched(19.58, 1.24, 0.42, 4.12, 0.3), arched(23.82, 1.2, 0.42, 4.12, 0.3)], window = opening(21.1, 22.3, 1.32, 3.92);
  const first = SASH.map(t => arched(t, 1.28, 5.4, 7.52, 0.17)), second = SASH.map(t => arched(t, 1.28, 8.86, 10.96, 0.17)), attic = round(MID, 0.84, 12.1, 13.52);
  const niches = [18.98, 19.48, 19.98, 23.46, 23.96, 24.46].map(t => ({...round(t, 0.27, 12.42, 12.98), seg: 6})), SIDE = 13.4, k0 = MID - 1.66, k1 = MID + 1.66;
  const front: P2[] = [[PARTY, 0.42], [E, 0.42], [E, SIDE], [k1, SIDE], [k1, 14.85], [MID, 16], [k0, 14.85], [k0, SIDE], [PARTY, SIDE]];
  const holes = [...first, ...second, attic, window]; f.face(front, [...holes, ...niches, ...doors].map(h => h.y0 === 0.42 ? outline({...h, y0: 0.44}) : outline(h)), 0, BRICK); for (const h of [...holes, ...doors]) f.rim(outline(h), -0.22, 0, BRICK, true);
  for (const h of niches) { f.rim(outline(h), -0.12, 0, BRICK, true); f.blind(h, ARCH, 0.12); }
  f.face(rect(PARTY, E, FOOT, 0.42), [], 0, BRICK); f.run([[0, 0.42], [0.05, 0.42], [0.05, 0.5], [0, 0.56]], 20.3, 23.1, STONE);
  // sash windows: a wide light over two narrow ones
  for (const [h, mid] of [...first.map(h => [h, 6.72]), ...second.map(h => [h, 10.12])] as [Hole, number][]) {
    f.glaze(h, {frame: WHITE, depth: 0.2, bar: 0.09, lights: 1, transoms: [mid], rail: true}); solid(f, h.t - h.w / 2 + 0.02, h.t + h.w / 2 - 0.02, mid - 0.06, mid + 0.06, -0.19, -0.07, WHITE);
    f.patch(h.t - 0.05, h.t + 0.05, h.y0 + 0.09, mid - 0.06, -0.13, DARKSTONE); f.hood(h, ARCH, 0.32, 0.03);
    solid(f, h.t - 0.74, h.t + 0.74, h.y0 - 0.12, h.y0 + 0.02, -0.1, 0.09, DARKSTONE); f.dentils(h.t - 0.7, h.t + 0.7, h.y0 - 0.22, h.y0 - 0.12, 0.16, 0.5, 0.055, ARCH);
  }
  f.glaze(window, {frame: BAR, depth: 0.2, bar: 0.08, lights: 2, transoms: [3.02], rail: true}); solid(f, 21.1, 22.3, 1.98, 2.07, -0.19, -0.1, WHITE); for (const t of [21.13, 22.27]) solid(f, t - 0.03, t + 0.03, 1.32, 3.92, -0.19, -0.08, WHITE);
  solid(f, 21.57, 21.91, 0.62, 0.88, 0, 0.04, PLASTER); solid(f, 21.61, 21.87, 0.66, 0.84, 0, 0.055, BAR); solid(f, 21, 22.4, 1.2, 1.34, -0.1, 0.09, STONE);
  solid(f, 20.98, 22.62, 4.66, 4.84, 0, 0.2, DARKSTONE);
  for (const [i, h] of doors.entries()) {
    const a = h.t - h.w / 2, e = h.t + h.w / 2, fan = {...h, y0: 3.08}; f.glaze(fan, {frame: WHITE, depth: 0.2, bar: 0.07, lights: 1, rail: true}); solid(f, a, e, 2.98, 3.1, -0.2, -0.06, WHITE);
    const y = 3.56, k = 0.22, d: P2[] = [[h.t - k, y], [h.t, y - k], [h.t + k, y], [h.t, y + k]]; d.forEach((p, n) => stick(f, p, d[(n + 1) % 4], 0.035, -0.13, BAR));
    for (const [p, q] of [[[a + 0.07, y], d[0]], [d[2], [e - 0.07, y]], [[h.t, 3.15], d[1]], [d[3], [h.t, h.y1 - 0.08]]] as [P2, P2][]) stick(f, p, q, 0.035, -0.126, BAR);
    for (const [p, q] of [[a + 0.06, h.t - 0.008], [h.t + 0.008, e - 0.06]]) leaf(f, p, q, 0.44, 2.98, -0.2, [[0.62, 1.66, 'boards'], [1.8, 2.86, i ? 'glass' : 'boards']], 0.09);
    f.box(h.t - 0.025, h.t + 0.025, 0.44, 2.98, -0.199, -0.13, DOOR);
    for (const [t, v] of i ? [[h.t - 0.3, 1.72]] : [[h.t - 0.14, 1.7], [h.t + 0.32, 1.59]]) solid(f, t - 0.1, t + 0.1, v - 0.025, v + 0.025, -0.15, -0.12, PIPE);
    solid(f, h.t + (i ? -0.79 : 0.66), h.t + (i ? -0.63 : 0.82), 2.22, 2.35, 0, 0.045, PLASTER); // house number
    for (const t of [a + 0.03, e - 0.03]) solid(f, t - 0.03, t + 0.03, 0.42, 3, -0.2, -0.1, WHITE);
    f.hood(h, ARCH, 0.34, 0.03);
    for (const [n, y1] of [0.42, 0.28, 0.14].entries()) solid(f, a - 0.16 - n * 0.14, e + 0.16 + n * 0.14, FOOT, y1, -0.05, 0.42 + n * 0.28, STONE);
  }
  // pilasters between the bays, the stepped friezes, niche sills and white cornices on both sides
  for (const [p, q] of [[PARTY + 0.02, 18.66], [20.42, 20.88], [22.56, 23.02], [24.76, E - 0.01]]) f.box(p, q, 0.6, 11.55, 0, 0.055, BRICK);
  for (const [p, q] of [[18.7, 20.24], [23.2, 24.74]]) {
    f.dentils(p, q, 11.66, 11.84, 0.22, 0.5, 0.05, ARCH); f.dentils(p, q, 11.84, 12.02, 0.22, 0.62, 0.09, ARCH); f.band(p, q, 12.02, 12.2, 0.12, BRICK); f.run([[0, 12.2], [0.15, 12.2], [0.15, 12.28], [0, 12.36]], p, q, DARKSTONE);
  }
  for (const [p, q] of [[PARTY, k0 - 0.02], [k1 + 0.02, E]]) f.run([[-0.3, 13.22], [0.08, 13.22], [0.12, 13.34], [0.22, 13.38], [0.24, 13.56], [-0.3, 13.56]], p, q, CORNICE, true);
  for (const [p, q] of [[PARTY, 18.62], [24.72, E]]) { solid(f, p, q, 12.9, 13.78, -0.3, 0.16, BRICK); solid(f, p - 0.02, q + 0.02, 13.78, 13.94, -0.34, 0.24, STONE); }
  // gable: an arched niche round a white arched window, a pale coping, the hoist hook
  f.glaze(attic, {frame: WHITE, depth: 0.2, bar: 0.07, lights: 1, transoms: [13.08], rail: true}); solid(f, MID - 0.55, MID + 0.55, 11.98, 12.12, -0.1, 0.12, DARKSTONE);
  f.surround({...attic, t: MID}, ARCH, 0.2, 0.03); f.hood({...round(MID, 1.7, 12.1, 14.02)}, ARCH, 0.26, 0.07); for (const s of [-1, 1]) f.box(MID + s * 0.98 - 0.13, MID + s * 0.98 + 0.13, 11.7, 13.17, 0, 0.07, ARCH);
  f.rim(front.slice(3, 8), -0.35, 0, BRICK, true, (p, q) => Math.abs(p[1] - q[1]) < 0.01);
  backFace(f, [[k0, 13], [k1, 13], [k1, 14.85], [MID, 16], [k0, 14.85]], -0.35, BRICK);
  for (const s of [-1, 1]) { const p: P2[] = [[MID + s * 1.76, 14.74], [MID + s * 1.76, 14.9], [MID, 16.14], [MID, 15.98]]; f.prism(s > 0 ? p : p.reverse(), -0.42, 0.1, STONE); solid(f, MID + s * 1.66 - 0.14, MID + s * 1.66 + 0.14, 14.6, 14.76, -0.38, 0.12, STONE); }
  solid(f, MID - 0.035, MID + 0.035, 14.7, 15.5, 0, 0.06, IRON); solid(f, MID - 0.035, MID + 0.035, 15.16, 15.24, 0, 0.6, IRON); solid(f, MID - 0.025, MID + 0.025, 14.94, 15.16, 0.5, 0.56, IRON);
  for (const t of [20.65, 22.79]) for (const [y, o] of [[13.25, 0], [11.9, 0], [8.3, 0.055], [4.74, 0.055]]) solid(f, t - 0.09, t + 0.09, y - 0.09, y + 0.09, o, o + 0.1, STONE);
  f.column(18.36, 0.16, 0, 13.3, 0.065, PIPE, 7); solid(f, 18.2, 18.52, 13.1, 13.42, 0.16, 0.36, PIPE);
}

/** Roofs, the walls that rise above the neighbours, the white yard side. */
function behind(b: BuildingTools, f: Front) {
  const E = f.len, p = (t: number, k: number, y: number): P3 => { const g = f.at(t, -k); return [g[0], y, g[1]]; }, sheet = (v: P3[], c: Col) => roof(b, v, c);
  const wall = (t0: number, k0: number, t1: number, k1: number) => new Front(b, f.at(t0, -k0), f.at(t1, -k1));
  for (let i = 1; i < FOLDS.length; i++) { const [k0, y0] = FOLDS[i - 1], [k1, y1] = FOLDS[i]; sheet([p(0, k0, y0), p(PARTY, k0, y0), p(PARTY, k1, y1), p(0, k1, y1)], TILE); }
  // end walls of the school, as the roof folds
  const east = wall(0, DEEP, 0, 0), west = wall(PARTY, 0, PARTY, DEEP);
  east.face([[0, FOOT], [DEEP, FOOT], ...FOLDS.map(([k, y]): P2 => [DEEP - k, y])], [], 0, BRICK); west.face([[0, 9], [DEEP, 9], ...[...FOLDS].reverse()], [], 0, BRICK);
  for (let i = 1; i < FOLDS.length; i++) for (const [w, at] of [[east, (k: number) => DEEP - k], [west, (k: number) => k]] as const) { const [k0, y0] = FOLDS[i - 1], [k1, y1] = FOLDS[i], r: P2[] = [[at(k0), y0 - 0.02], [at(k1), y1 - 0.02], [at(k1), y1 + 0.1], [at(k0), y0 + 0.1]]; w.prism(at(1) > at(0) ? r : r.reverse(), -0.2, 0.05, STONE); }
  // the front block of the house: a steep strip behind the cornice, a flat top, its back and side walls
  const q = (t: number, k: number, y: number) => p(t, k, y);
  sheet([q(PARTY, 0.1, 13.5), q(E, 0.1, 13.5), q(E, 1.3, TOP), q(PARTY, 1.3, TOP)], TILE); deck(b, [f.at(PARTY, -1.3), f.at(E, -1.3), f.at(E, -BLOCK), f.at(PARTY, -BLOCK)], TOP, FLAT);
  for (const s of [-1, 1]) sheet([q(MID, 0.3, 15.95), q(MID + s * 1.62, 0.3, 14.86), q(MID + s * 1.62, 4.2, 14.86), q(MID, 4.2, 15.95)], TILE);
  for (const s of [-1, 1]) { const w = s < 0 ? wall(MID - 1.62, 4.2, MID - 1.62, 0.3) : wall(MID + 1.62, 0.3, MID + 1.62, 4.2); w.face(rect(0, w.len, 13.4, 14.86), [], 0, BRICK); }
  const back = wall(MID + 1.62, 4.2, MID - 1.62, 4.2); back.face([[0, 14.1], [3.24, 14.1], [3.24, 14.86], [1.62, 15.95], [0, 14.86]], [], 0, BRICK);
  const ew = wall(PARTY, BLOCK, PARTY, 0), ww = wall(E, 0, E, BLOCK), rear = wall(E, BLOCK, PARTY, BLOCK);
  ew.face([[0, 11], [BLOCK, 11], [BLOCK, 13.5], [BLOCK - 0.1, 13.5], [BLOCK - 1.3, TOP], [0, TOP]], [], 0, BRICK); ww.face([[0, FOOT], [BLOCK, FOOT], [BLOCK, TOP], [1.3, TOP], [0.1, 13.5], [0, 13.5]], [], 0, BRICK); rear.face(rect(0, rear.len, WING - 0.4, TOP), [], 0, BRICK);
  for (const w of [ew, rear]) solid(w, 0, w === ew ? BLOCK - 1.35 : w.len, TOP - 0.02, TOP + 0.1, -0.12, 0.05, CORNICE); solid(ww, 1.35, BLOCK, TOP - 0.02, TOP + 0.1, -0.12, 0.05, CORNICE);
  // the rear wing: white plaster under a low pointed roof
  sheet([p(E, BLOCK, WING), p(MID, BLOCK, RIDGE), p(MID, DEEP, RIDGE), p(E, DEEP, WING)], TILE); sheet([p(PARTY, BLOCK, WING), p(MID, BLOCK, RIDGE), p(MID, DEEP, RIDGE), p(PARTY, DEEP, WING)], TILE);
  const side = wall(E, BLOCK, E, DEEP); side.face(rect(0, side.len, FOOT, WING), [], 0, PLASTER);
  const g = wall(E, DEEP, PARTY, DEEP), m = E - MID, lights = [...[1.12, 3.32, 5.48].map(t => opening(t - 0.53, t + 0.53, 6.02, 7.72)), opening(2.78, 3.82, 9.35, 10.6)];
  g.face([[0, 5.1], [g.len, 5.1], [g.len, WING], [m, RIDGE], [0, WING]], lights.map(h => outline(h)), 0, PLASTER);
  const sash = (w: Front, h: Hole, transoms: number[], n = 2) => { w.rim(outline(h), -0.2, 0, PLASTER, true); w.glaze(h, {frame: WHITE, depth: 0.2, bar: 0.08, lights: n, transoms, rail: true}); solid(w, h.t - 0.07, h.t + 0.07, h.y0 + 0.05, h.y1 - 0.05, -0.18, -0.08, WHITE); solid(w, h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.11, h.y0 + 0.02, -0.1, 0.07, CORNICE); };
  for (const h of lights) sash(g, h, h.y0 > 9 ? [10] : [6.6, 7.16]);
  for (const s of [-1, 1]) { const at = (x: number, y: number): P2 => [m + s * x, y], v = [at(0, RIDGE + 0.1), at(3.5, WING + 0.08), at(3.5, WING - 0.08), at(0, RIDGE - 0.08)]; g.prism(s > 0 ? v.reverse() : v, -0.15, 0.1, CORNICE); }
  // the low wing before it
  const a = new Front(b, ring[9], ring[12]), out = new Front(b, ring[12], ring[13]), in0 = f.at(E, -DEEP), in1 = f.at(PARTY, -DEEP), lowSide = new Front(b, in0, ring[9]);
  const up = [opening(0.45, 1.9, 3.0, 4.42), opening(3.1, 4.9, 3.0, 4.42)], ground = [opening(0.3, 1.8, 0.1, 2.35), opening(2.3, 4.7, 0.1, 2.35)];
  a.face(rect(0, a.len, FOOT, 5.2), [...up, ...ground].map(h => outline(h)), 0, PLASTER); for (const h of up) sash(a, h, [3.9]); for (const h of ground) sash(a, h, [1.9]); solid(a, 0, a.len, 2.52, 2.72, 0, 0.12, CORNICE);
  out.face(rect(0, out.len, FOOT, 5.2), [], 0, PLASTER); new Front(b, ring[13], in1).face(rect(0, Math.hypot(in1[0] - ring[13][0], in1[1] - ring[13][1]), 2.5, 5.2), [], 0, PLASTER);
  const peep = opening(3.2, 4.1, 3.1, 4.2); lowSide.face(rect(0, lowSide.len, FOOT, 5.2), [outline(peep)], 0, PLASTER); sash(lowSide, peep, [3.8]);
  for (const w of [lowSide, a, out]) solid(w, 0, w.len, 5.06, 5.32, -0.1, 0.1, CORNICE); deck(b, [in0, ring[9], ring[12], ring[13], in1], 5.22, FLAT);
  // the school's yard wall with its tall windows, and the lean-to along it
  const y = wall(PARTY, DEEP, 0, DEEP), tall = [1.55, 5.1, 8.65, 12.2, 15.75].map(t => opening(t - 1.02, t + 1.02, 7.85, 10.75)), slots = tall.map(h => opening(h.t - 1.02, h.t + 1.02, 5.55, 6.08));
  y.face(rect(0, y.len, 2.5, 11.3), [...tall, ...slots].map(h => outline(h)), 0, PLASTER); for (const h of tall) sash(y, h, [8.8, 9.75]); for (const h of slots) sash(y, h, []);
  y.band(0, y.len, 5.22, 5.36, 0.08, CORNICE); solid(y, 0, y.len, 11.14, 11.4, -0.2, 0.22, CORNICE); for (const t of [0.2, 6.9, 14]) y.column(t, 0.1, 2.9, 11.1, 0.055, PIPE, 6);
  const l0 = ring[13], l1 = ring[14], l = new Front(b, l0, l1), e = new Front(b, l1, f.at(0, -DEEP)), doors = [opening(2, 4.4, 0.1, 2.3), opening(6, 9, 0.9, 2.3), opening(11, 14, 0.9, 2.3)];
  l.face(rect(0, l.len, FOOT, 2.9), doors.map(h => outline(h)), 0, PLASTER); for (const h of doors) sash(l, h, [1.85]); e.face(rect(0, e.len, FOOT, 2.9), [], 0, PLASTER);
  deck(b, [l0, l1, f.at(0, -DEEP), in1], 2.86, FLAT); for (const w of [l, e]) solid(w, 0, w.len, 2.8, 2.98, -0.1, 0.08, CORNICE);
  // chimneys
  for (const [t, k, y0, y1] of [[24.6, 5.2, 13.6, 15.2], [17.6, 9.9, 15, 16.4]]) { const c = f.at(t, -k); b.box(c[0], y0, c[1], 0.7, y1 - y0, 0.55, BRICK, 0.335); b.box(c[0], y1, c[1], 0.8, 0.1, 0.65, STONE, 0.335); }
}

export function buildAnjeliersstraat155(b: BuildingTools) {
  const f = new Front(b, ring[1], ring[6]);
  school(b, f); entrance(f); courses(f); house(b, f); behind(b, f);
}
