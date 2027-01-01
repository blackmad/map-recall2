import type {BuildingTools} from './cultural-builders';
import {Front, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {brickHead, coping, course, dormer, doorHole, drawCells, fan, flat, frontGable, ledge, mansard, pui, rays, rowPlan, saddle, sash, stairDoor, sweep, tympanum, type Cell, type Door} from './shop-row-kit';

/**
 * Kinkerstraat 56-84 (5 BAG panden) between the Bilderdijkstraat and the Da Costakade.
 *
 * Read off Gemeente Amsterdam panoramas (CC BY 4.0) rectified onto each wall, from straight before it: recording_2025-06-30_05-16-46_00474
 * (84-76), _00477 (74-68), _00480 (68-62), _00482 (62-56), _00469 (cut corner), recording_2025-07-31_08-46-40_02003 and _02005
 * (Bilderdijkstraat), recording_2025-07-31_10-53-44_00669 (Da Costakade). Photo heights below, pavement at 0.45 (`y`).
 *  - 76-84 (1970s): brown brick, wide and narrow white windows between thick white lintels, white panels under some, a stepped roof line with
 *    white copings, a grey-blue band over the shop. The top storeys on the Bilderdijkstraat stand behind a tree: repeated from the storeys below.
 *  - 56-74 (1890s): nine narrow houses of dark brick striped with white stone, each with its own gable: pointed with twin arched windows (72),
 *    scrolled and stepped (68), pointed (66), a white dormer (64), stepped (62), two brick dormers (60), stepped (58), pointed (56).
 *    Shell-shaped stones over the windows, stripe-rayed lintels, a plain brick strip over white-framed shop fronts with black stair doors.
 * Outline: BAG. Roof heights: 3DBAG. Behind the row lie one-storey shop rooms. The court has no public view: plain windows, inferred.
 */
const C = {
  mod: 'brick', dark: 'ochre', warm: 'pink', stone: 'stone', shell: 'sandstone', frame: 'frame', tile: 'slate', deck: 'concrete', ink: 'bronze', white: 'blue', band: 'greyBrick', step: 'gold',
} as const satisfies Record<string, Col>;
const G = 0.45, y = (v: number) => v - G, P = rowPlan([-24.09, 20.49], [27.79, -3.47]);
const NW = P(-1.29, -24.11), W1 = P(-2.17, -2.3), W2 = P(0), E1 = P(58.17), E3 = P(58.75, -14.75);

export function buildKinkerstraat56_84(_w: number, _d: number, b: BuildingTools) {
  shell(b); modern(b); row(b); kade(b);
}

// ---- roofs, court -----------------------------------------------------------------------------------------------------------------------------
const TALL = y(17.4), LOW = y(14.6), NOTCH: [number, number][] = [[4.5, 7.05], [10.42, 15.77]], SIDE: [number, number] = [6.5, 10.95], EAVE = y(12.95), DECK = 16.3;
const APEX = P(-0.42, -1.8); // the bend in the set-back top storey over the cut corner
function sidePoint(t: number, inwards = 0): P2 { const L = Math.hypot(W1[0] - NW[0], W1[1] - NW[1]), u: P2 = [(W1[0] - NW[0]) / L, (W1[1] - NW[1]) / L]; return [NW[0] + u[0] * t + u[1] * inwards, NW[1] + u[1] * t - u[0] * inwards]; }
function shell(b: BuildingTools) {
  const [[a, e], [f, g]] = NOTCH, d1 = -2.0, d2 = -3.9, [s0, s1] = SIDE, d3 = 2.4, cells: Cell[] = [
    flat([sidePoint(s0), sidePoint(s0, d3), sidePoint(s1, d3), sidePoint(s1), W1, APEX, W2, P(a), P(a, d1), P(e, d1), P(e), P(f), P(f, d2), P(f, -13.2), P(13, -13.2), P(12.5, -23.6), NW], TALL, C.deck, C.mod),
    flat([P(a), P(e), P(e, d1), P(a, d1)], LOW, C.deck, C.mod, true), flat([P(f), P(g), P(15.93, d2), P(f, d2)], LOW, C.deck, C.mod, true),
    flat([sidePoint(s0), sidePoint(s1), sidePoint(s1, d3), sidePoint(s0, d3)], LOW, C.deck, C.mod, true), flat([W1, W2, APEX], LOW, C.deck, C.mod, true),
    flat([P(f, d2), P(15.93, d2), P(16.22, -11.02), P(16.3, -13.08), P(13, -13.2), P(f, -13.2)], 18.6, C.deck, C.mod),
    flat([P(13, -13.2), P(16.3, -13.08), P(40.26, -13.06), P(40.31, -14.84), P(44.17, -14.82), P(44.25, -23.06), P(12.5, -23.6)], 3.1, C.deck, C.mod, true),
    flat([P(16.22, -11.02), P(24.12, -10.86), P(32.69, -10.69), P(40.19, -10.59), P(40.26, -13.06), P(16.3, -13.08)], 3.9, C.deck, C.dark, true),
  ];
  const cols = {tile: C.tile, deck: C.deck, wall: C.dark}, run = 2.3;
  cells.push(...mansard([P(15.77), P(39.99)], [P(40.19, -10.59), P(32.69, -10.69), P(24.12, -10.86), P(16.22, -11.02)], EAVE, DECK, run, cols));
  cells.push(...mansard([P(39.99), E1, E3], [P(51.07, -14.78), P(51.01, -10.43), P(40.19, -10.59)], EAVE, DECK, run, cols));
  ledge(b, [P(15.77), P(39.99)], EAVE, DECK, run, C.deck); ledge(b, [P(39.99), E1, E3], EAVE, DECK, run, C.deck);
  drawCells(b, cells, [[NW, W1], [W1, W2], [W2, P(15.77)], [P(15.77), E1], [E1, E3], [W1, APEX], [APEX, W2]], {rows: [[1.0, 2.8], [4.6, 6.4], [7.6, 9.4], [10.6, 12.2]], frame: C.frame, above: true});
}

// ---- 76-84 ---------------------------------------------------------------------------------------------------------------------------------------
/** A window of the modern block: from, to, sill, head, and the top of the white panel under its glass. */
type Mod = [number, number, number, number, number?];
const NARROW = (y0: number, y1: number, ts: number[], panel?: number): Mod[] => ts.map(t => [t, t + 0.62, y0, y1, panel]);
function modWall(F: Front, ring: P2[], wins: Mod[], extra: Hole[] = []) {
  const holes = wins.map(([a, e, y0, y1]): Hole => ({t: (a + e) / 2, w: e - a, y0: y(y0), y1: y(y1)}));
  F.wall(ring, [...holes, ...extra], C.mod, 0, 0.22);
  holes.forEach((h, i) => {
    const panel = wins[i][4], g = panel ? {...h, y0: y(panel)} : h;
    sash(F, g, {split: 0, edge: 0.07}); if (panel) F.patch(h.t - h.w / 2, h.t + h.w / 2, h.y0, y(panel), -0.09, C.white);
    F.box(h.t - h.w / 2 - 0.04, h.t + h.w / 2 + 0.04, h.y1 - 0.02, h.y1 + 0.2, 0, 0.07, C.stone); F.box(h.t - h.w / 2 - 0.03, h.t + h.w / 2 + 0.03, h.y0 - 0.08, h.y0, 0, 0.09, C.stone);
  });
}
/** White coping over a roof edge that steps between heights. */
const cap = (F: Front, a: number, e: number, top: number) => F.box(a, e, top - 0.06, top + 0.1, -0.35, 0.07, C.stone);
function modern(b: BuildingTools) {
  const F = new Front(b, W2, P(15.77)), S = new Front(b, NW, W1), K = new Front(b, W1, W2), foot = y(3.78), [[a, e], [f]] = NOTCH;
  modWall(F, [[0, foot], [F.len, foot], [F.len, LOW], [f, LOW], [f, TALL], [e, TALL], [e, LOW], [a, LOW], [a, TALL], [0, TALL]], [
    ...NARROW(5.08, 6.9, [0.55, 3.45, 4.55, 5.5, 6.45, 9.3]), [1.5, 3.1, 5.08, 6.9], [7.35, 8.95, 5.08, 6.9], ...NARROW(4.3, 6.9, [10.45, 11.4, 12.35], 5.15), [13.25, 14.8, 4.3, 6.9, 5.15],
    ...NARROW(8.2, 10.05, [0.55, 3.45, 4.55, 5.5, 6.45, 9.3]), [1.5, 3.1, 8.2, 10.05], [7.35, 8.95, 8.2, 10.05], ...NARROW(7.5, 10.05, [10.45, 11.4, 12.35, 13.25, 14.2], 8.25),
    ...NARROW(11.45, 13.25, [0.55, 3.45, 9.3]), [1.5, 3.1, 11.45, 13.25], [7.35, 8.95, 11.45, 13.25], ...NARROW(10.65, 13.25, [4.55, 5.5, 6.45, 10.45, 11.4, 14.2], 11.4), [12.35, 13.9, 10.65, 13.25, 11.4],
    ...NARROW(13.9, 16.4, [0.55, 1.5], 14.6), [2.45, 4.0, 13.9, 16.4, 14.6], [7.35, 8.95, 13.9, 16.4, 14.6], ...NARROW(13.9, 16.4, [9.3], 14.6)]);
  for (const [p, q, t] of [[0, a, TALL], [a, e, LOW], [e, f, TALL], [f, F.len, LOW]]) cap(F, p, q, t);
  for (const t of [4.3, 10.25]) F.box(t - 0.05, t + 0.05, y(4), TALL, 0.02, 0.12, C.white);
  const [s0, s1] = SIDE, up: Mod[] = [...NARROW(0, 0, [11.5, 14.4, 16.35, 17.5, 18.45]), [12.5, 14.1, 0, 0], [19.5, 21.1, 0, 0]], at = (y0: number, y1: number, p?: number): Mod[] => up.map(([u, v]) => [u, v, y0, y1, p]);
  modWall(S, [[0, foot], [S.len, foot], [S.len, TALL], [s1, TALL], [s1, LOW], [s0, LOW], [s0, TALL], [0, TALL]], [
    ...NARROW(5.08, 6.9, [0.5, 1.45, 2.4, 5.3, 6.5, 7.45, 8.4, 9.35, 10.3]), [3.4, 5.0, 5.08, 6.9], ...at(5.08, 6.9),
    ...NARROW(8.2, 10.05, [0.5, 1.45, 2.4, 5.3]), [3.4, 5.0, 8.2, 10.05], ...NARROW(7.5, 10.05, [6.5, 7.45, 8.4, 9.35, 10.3], 8.25), ...at(8.2, 10.05),
    [0.5, 2.1, 11.45, 13.25], [3.4, 5.0, 11.45, 13.25], ...NARROW(11.45, 13.25, [2.4, 5.3]), ...NARROW(10.65, 13.25, [6.5, 7.45, 10.3], 11.4), [8.4, 10.0, 10.65, 13.25, 11.4], ...at(11.45, 13.25),
    [0.5, 2.1, 13.9, 16.4, 14.6], [3.4, 5.0, 13.9, 16.4, 14.6], ...NARROW(13.9, 16.4, [2.4, 5.3], 14.6), ...at(13.9, 16.4, 14.6)]);
  for (const [p, q, t] of [[0, s0, TALL], [s0, s1, LOW], [s1, S.len, TALL]]) cap(S, p, q, t);
  const m = K.len;
  modWall(K, rect(0, m, foot, LOW), [...[5.08, 8.2].flatMap((v): Mod[] => NARROW(v, v + 1.84, [0.32, 1.27, 2.22])), [0.32, 2.84, 11.45, 13.25]]); cap(K, 0, m, LOW);
  for (const [p, q] of [[W1, APEX], [APEX, W2]] as [P2, P2][]) { const V = new Front(b, p, q); modWall(V, rect(0, V.len, LOW, TALL), NARROW(14.9, 16.3, [V.len / 2 - 0.75, V.len / 2 + 0.12])); cap(V, 0, V.len, TALL); }
  // the shop: brick piers, a grey-blue band round the corner; open bays on the Kinkerstraat, the building's own glass elsewhere
  const glass = (y0: number, y1: number, ts: [number, number][]) => ts.map(([u, v]): Hole => ({t: (u + v) / 2, w: v - u, y0: y(y0), y1: y(y1)}));
  pui(F, {t0: 0, t1: 10.1, top: foot, c: C.mod, bays: [[1.62, 4.12], [5.45, 8.95]], head: y(3.08), lights: glass(1.0, 3.05, [[0.52, 1.15], [4.55, 5.12], [9.3, 9.88]]), trim: false, board: false, plinth: false});
  const entry: Door = {t: 11.95, w: 1.0, y: 2.1, top: 2.35, c: C.frame, glass: true};
  F.wall(rect(10.1, F.len, 0, foot), [doorHole(entry), {t: 12.72, w: 0.4, y0: 0.6, y1: 2.3}, {t: 14.0, w: 1.45, y0: 0.05, y1: y(3.7)}], C.mod, 0, 0.24); stairDoor(F, entry); F.patch(12.52, 12.92, 0.6, 2.3, -0.1, C.white);
  F.patch(13.27, 14.73, 0.05, y(3.7), -0.18, C.ink); for (let k = 0; k < 6; k++) F.box(13.3, 14.7, 2.0 + k * 0.2, 2.07 + k * 0.2, -0.18, -0.1, C.band); F.box(13.3, 13.36, 0.1, 1.9, -0.18, -0.1, C.band); F.box(13.97, 14.03, 0.1, 1.9, -0.18, -0.1, C.band); F.box(11.35, 12.95, y(2.78), y(3.75), 0, 0.09, C.white);
  const L = S.len, back: Door = {t: 1.2, w: 0.95, y: 2.2, top: 2.75, c: C.ink, frame: C.band}, into: Door = {t: 7.55, w: 2.1, y: 2.1, top: 2.62, c: C.band, frame: C.band, glass: true};
  // Xenos's Bilderdijkstraat glass is open bays the live shop furnishes (ride note ee5ffaf3, "why blurry?": a flat picture stood on the whole wall)
  pui(S, {t0: 0, t1: L, top: foot, c: C.mod, doors: [back, into], bays: [[2.45, 5.85, y(3.05)], [9.0, 20.95, y(3.05)]], trim: false, board: false, plinth: false});
  K.wall(rect(0, m, 0, foot), glass(0.55, 3.05, [[0.36, 2.78]]), C.mod, 0, 0.22); glass(0.55, 3.05, [[0.36, 2.78]]).forEach(h => sash(K, h, {split: 0}));
  sweep(b, [NW, W1, W2, P(10.1)], [[0, y(3.12)], [0.09, y(3.12)], [0.09, y(3.76)], [0, y(3.76)]], C.band);
}

// ---- 56-74 -------------------------------------------------------------------------------------------------------------------------------------------
type Head = 'rays' | 'shell' | 'tile' | 'plain';
interface Storey {y0: number; y1: number; head: Head; /** crown of the shell or arch over the window */ up?: number}
interface Neo {t0: number; t1: number; at: number[]; w: number; st: Storey[]; bands: [number, number, number?][]; stripes?: number; /** where the wall ends and the gable begins */ top: number; /** white surrounds round the first-floor windows */ framed?: boolean}
const S = (y0: number, y1: number, head: Head, up?: number): Storey => ({y0, y1, head, up});
const NEO: Neo[] = [
  {t0: 15.77, t1: 23.78, at: [17.2, 19.03, 20.88, 22.75], w: 1.04, st: [S(5.35, 7.1, 'plain'), S(8.15, 9.93, 'shell', 10.52), S(11.05, 12.85, 'plain')], bands: [[5.15, 5.33, 0.1], [7.92, 8.12, 0.12], [10.9, 11.02]], stripes: 2, top: 13.85, framed: true},
  {t0: 23.78, t1: 28.08, at: [25.05, 26.75], w: 0.98, st: [S(5.25, 7.02, 'tile'), S(8.05, 9.87, 'rays'), S(10.7, 12.5, 'rays')], bands: [[5.05, 5.23, 0.1], [7.85, 8.02, 0.12], [10.52, 10.67]], stripes: 1, top: 13.95},
  {t0: 28.08, t1: 32.1, at: [29.15, 30.9], w: 0.98, st: [S(5.2, 6.98, 'tile'), S(8.0, 9.8, 'rays'), S(10.65, 12.45, 'rays')], bands: [[5.0, 5.18, 0.1], [7.8, 7.98, 0.12], [10.48, 10.63]], stripes: 1, top: 13.25},
  {t0: 32.1, t1: 35.9, at: [33.15, 34.85], w: 1.0, st: [S(5.0, 6.8, 'rays'), S(7.88, 9.68, 'plain'), S(10.6, 12.35, 'shell', 12.95)], bands: [[4.8, 4.98, 0.1], [7.68, 7.86, 0.12], [9.76, 9.96], [10.4, 10.56, 0.09]], stripes: 3, top: 13.95},
  {t0: 35.9, t1: 39.99, at: [37.1, 38.82], w: 1.0, st: [S(5.0, 6.8, 'rays'), S(7.88, 9.68, 'plain'), S(10.6, 12.42, 'shell', 13.02)], bands: [[4.8, 4.98, 0.1], [7.68, 7.86, 0.12], [9.76, 9.96], [10.4, 10.56, 0.09]], stripes: 3, top: 13.95},
  {t0: 39.99, t1: 48.15, at: [41.2, 42.72, 45.45, 46.85], w: 0.98, st: [S(4.95, 6.72, 'tile'), S(7.9, 9.65, 'rays'), S(10.45, 12.25, 'plain')], bands: [[4.72, 4.9, 0.1], [7.65, 7.82, 0.12], [10.28, 10.42, 0.09]], stripes: 2, top: 13.95},
  {t0: 48.15, t1: 52.15, at: [49.17, 50.82], w: 0.96, st: [S(4.85, 6.6, 'shell', 7.12), S(7.7, 9.4, 'rays'), S(10.45, 12.15, 'rays')], bands: [[4.65, 4.83, 0.1], [7.45, 7.62, 0.12], [10.24, 10.4, 0.09]], stripes: 1, top: 13.25},
  {t0: 52.15, t1: 58.17, at: [53.22, 55.07, 56.88], w: 1.02, st: [S(4.8, 6.6, 'rays'), S(7.7, 9.42, 'rays'), S(10.4, 12.12, 'shell', 12.72)], bands: [[4.62, 4.78, 0.1], [7.45, 7.62, 0.12], [10.24, 10.38, 0.09]], stripes: 2, top: 13.25, framed: true},
];
/** One striped house front: windows with their heads, bands from side to side, short stone stripes in the piers. */
function neo(F: Front, h: Neo, foot: number) {
  const top = y(h.top);
  const holes = h.st.flatMap(s => h.at.map((t): Hole => ({t, w: h.w, y0: y(s.y0), y1: y(s.up ?? s.y1), rise: s.up ? h.w * 0.44 : 0, seg: 8}))), k = h.at.length;
  F.wall(rect(h.t0, h.t1, foot, top), holes, C.dark, 0, 0.2);
  holes.forEach((q, i) => {
    const s = h.st[Math.floor(i / k)], v = y(s.y1), flatWin: Hole = {t: q.t, w: q.w, y0: q.y0, y1: v};
    sash(F, flatWin, {split: 0.66}); if (h.framed && i < k) F.surround(flatWin, C.stone, 0.13, 0.05);
    if (s.head === 'shell') { tympanum(F, q, v, C.shell, C.stone); F.hood(q, C.warm, 0.3, 0.05); F.slab([[q.t - 0.08, q.y1], [q.t + 0.08, q.y1], [q.t + 0.13, q.y1 + 0.36], [q.t - 0.13, q.y1 + 0.36]], 0, 0.1, C.stone); for (const d of [-1, 1]) F.box(q.t + d * (q.w / 2 + 0.14) - 0.14, q.t + d * (q.w / 2 + 0.14) + 0.14, v - 0.05, v + 0.14, 0, 0.08, C.stone); }
    else if (s.head === 'rays') { rays(F, flatWin, C.stone, {n: 5}); }
    else if (s.head === 'tile') { F.box(q.t - q.w / 2 - 0.05, q.t + q.w / 2 + 0.05, v + 0.08, v + 0.72, 0, 0.05, C.shell); F.box(q.t - q.w / 2 - 0.1, q.t + q.w / 2 + 0.1, v, v + 0.1, 0, 0.09, C.stone); for (const d of [-1, 0, 1]) F.box(q.t + d * 0.33 - 0.09, q.t + d * 0.33 + 0.09, v + 0.28, v + 0.5, 0.05, 0.09, C.stone); }
    else F.box(q.t - q.w / 2 - 0.1, q.t + q.w / 2 + 0.1, v, v + 0.16, 0, 0.08, C.stone);
  });
  for (const [a, e, out] of h.bands) course(F, h.t0, h.t1, {y0: y(a), y1: y(e), c: C.stone, out: out ?? 0.06}, holes);
  const n = h.stripes ?? 0; for (const s of h.st) for (let i = 0; i < n; i++) { const m = y(s.y0) + (y(s.y1) - y(s.y0)) * (i + (n === 1 ? 0.62 : 0.55)) / n; course(F, h.t0, h.t1, {y0: m - 0.07, y1: m + 0.07, c: C.stone, out: 0.045}, holes, 0.02); }
}
/** Steps of a gable from its foot up: half widths and the height each ends at; returned as the outline and the coping tops. */
function steps(c: number, foot: number, s: [number, number][]): P2[] { const r: P2[] = [], l: P2[] = []; let v = foot; for (const [h, top] of s) { r.push([c + h, v], [c + h, top]); l.push([c - h, v], [c - h, top]); v = top; } return [...r, ...l.reverse()]; }
const capSteps = (F: Front, c: number, s: [number, number][]) => s.forEach(([h, top], i) => { const inner = s[i + 1]?.[0] ?? 0; for (const k of inner ? [-1, 1] : [0]) { const [a, e] = k ? [Math.min(c + k * h, c + k * inner), Math.max(c + k * h, c + k * inner)] : [c - h, c + h]; F.box(a - 0.05, e + 0.05, top - 0.02, top + 0.12, -0.38, 0.09, C.stone); } });
const attic = (t: number, w: number, y0: number, y1: number, rise = 0): Hole => ({t, w, y0: y(y0), y1: y(y1), rise, seg: 6});
/** A small scroll of stone beside a gable. */
const scroll = (F: Front, t: number, side: 1 | -1, y0: number, h: number, w: number) => { const p: P2[] = [[t, y0], [t + side * w, y0], [t + side * w, y0 + h * 0.3], [t + side * w * 0.6, y0 + h * 0.34], [t + side * w * 0.25, y0 + h * 0.6], [t, y0 + h]]; F.prism(side > 0 ? p : p.reverse(), -0.3, 0.06, C.stone); };

/** The top of a house wall: gutter or coping on the front, and the inside of the parapet, open where a gable window comes down through it. */
function crown(F: Front, h: Neo, gutter = h.top === 13.95 && h.t0 > 30) {
  const v = y(h.top), {t0, t1} = h; F.box(t0, t1, EAVE + 0.35, v - 0.07, -0.21, -0.1, h.top < 13.5 ? C.dark : C.stone);
  if (gutter) { F.box(t0, t1, v - 0.34, v - 0.22, 0, 0.13, C.stone); F.box(t0, t1, v - 0.22, v, -0.14, 0.3, C.stone); } else F.box(t0, t1, v - 0.16, v, -0.14, 0.12, C.stone);
}
function row(b: BuildingTools) {
  const F = new Front(b, P(0), E1), foot = y(4.25), g0 = y(13.95);
  // each house's plain brick strip over the shop, its striped front up to the parapet, a stone gutter or a plain coping
  for (const h of NEO) {
    const strip = y(h.bands[0][0]); F.wall(rect(h.t0, h.t1, foot, strip), [], C.warm); neo(F, h, strip); crown(F, h);
    F.dentils(h.t0 + 0.1, h.t1 - 0.1, foot + 0.02, foot + 0.3, 0.17, 0.72, 0.03, C.warm);
  }
  F.box(23.8, 32.05, y(13.2), y(13.36), 0, 0.1, C.stone); F.box(24.15, 27.65, y(13.66), y(13.95), 0, 0.12, C.stone); F.box(40.0, 48.14, y(13.3), y(13.62), 0, 0.05, C.stone);
  { // 72: tall pointed gable between two stone piers, twin arched windows under one arch
    const c = 19.93, twin = [attic(c - 0.53, 0.78, 13.98, 15.32, 0.36), attic(c + 0.53, 0.78, 13.98, 15.32, 0.36)], line: P2[] = [[c - 1.95, y(14.24)], [c, y(17.9)], [c + 1.95, y(14.24)]];
    const g1 = y(13.85); for (const [t0, t1] of [[NEO[0].t0, c - 1.95], [c + 1.95, NEO[0].t1]]) { F.wall(rect(t0, t1, g1, y(14.2)), [], C.dark); crown(F, {...NEO[0], t0, t1, top: 14.2}); }
    frontGable(F, [[c - 1.95, g1], [c + 1.95, g1], line[2], line[1], line[0]], twin, C.dark); coping(F, line, C.stone, 0.26); twin.forEach(q => sash(F, q, {split: 0, bars: [1, 0], edge: 0.08})); saddle(F, c, 1.95, y(17.7), y(14.1), 6, C.tile);
    F.hood({t: c, w: 2.1, y0: y(14), y1: y(15.72), rise: 0.95}, C.warm, 0.34, 0.06); F.box(c - 1.1, c + 1.1, y(14.72), y(14.86), 0, 0.05, C.stone); F.slab([[c - 0.12, y(15.7)], [c + 0.12, y(15.7)], [c + 0.18, y(16.4)], [c - 0.18, y(16.4)]], 0, 0.12, C.stone);
    for (const [t, y0] of [[c - 1.93, 8.12], [c + 1.93, 8.12], [23.62, 13.0], [15.95, 13.0]]) { F.box(t - 0.17, t + 0.17, y(y0), y(14.25), 0, 0.16, C.stone); F.box(t - 0.22, t + 0.22, y(14.25), y(14.5), -0.3, 0.22, C.stone); }
    for (const t of [c - 1.93, c + 1.93]) for (const d of [-0.07, 0.07]) F.box(t + d - 0.025, t + d + 0.025, y(9.0), y(13.3), 0.16, 0.2, C.shell);
    for (const t of [17.05, 22.8]) brickHead(F, {t, w: 1.0, y0: 0, y1: y(13.0), rise: 0.2}, C.warm, 0.3); for (const t of [19.03, 20.88]) F.hood({t, w: 1.3, y0: 0, y1: y(13.2), rise: 0.2}, C.stone, 0.16, 0.08);
  }
  { // 70: a stepped block between stone scrolls
    const c = 25.9, s: [number, number][] = [[1.22, y(15.8)], [0.78, y(17.1)], [0.24, y(17.6)]], win = attic(c, 0.84, 13.95, 15.25);
    frontGable(F, steps(c, g0, s), [win], C.dark); capSteps(F, c, s); sash(F, win, {split: 0, bars: [1, 0]}); fan(F, win, C.stone, {th: 0.32}); for (const v of [14.45, 14.95]) course(F, c - 1.22, c + 1.22, {y0: y(v), y1: y(v + 0.12), c: C.stone}, [win]);
    scroll(F, c - 1.22, -1, g0, 1.7, 0.7); scroll(F, c + 1.22, 1, g0, 1.7, 0.7); saddle(F, c, 1.2, y(16.9), y(15.3), 5, C.tile); F.box(23.62, 24.0, y(13.9), y(15.5), -0.3, 0.14, C.stone);
  }
  { // 68: pointed, on brick shoulders
    const c = 30.02, line: P2[] = [[c - 1.05, y(16.05)], [c - 0.2, y(17.25)], [c + 0.2, y(17.25)], [c + 1.05, y(16.05)]], win = attic(c, 0.86, 13.32, 14.85), g1 = y(13.25);
    frontGable(F, [[c - 1.88, g1], [c + 2.0, g1], [c + 2.0, y(14.1)], [c + 1.5, y(14.1)], [c + 1.05, y(14.9)], line[3], line[2], line[1], line[0], [c - 1.05, y(14.9)], [c - 1.5, y(14.1)], [c - 1.88, y(14.1)]], [win], C.dark); coping(F, line, C.shell, 0.12); coping(F, [[c - 1.88, y(14.1)], [c - 1.5, y(14.1)], [c - 1.05, y(14.9)]], C.stone); coping(F, [[c + 1.05, y(14.9)], [c + 1.5, y(14.1)], [c + 2.0, y(14.1)]], C.stone);
    sash(F, win, {split: 0, bars: [1, 0]}); fan(F, win, C.stone, {th: 0.34}); for (const v of [13.7, 14.3, 15.95]) course(F, c - 1.05, c + 1.05, {y0: y(v), y1: y(v + 0.13), c: C.stone}, [win]); saddle(F, c, 1.05, y(17.1), y(15.9), 5, C.tile);
  }
  dormer(F, 34.02, y(13.93), {w: 1.2, h: 1.45, glass: [0.62, 1.0], crown: 'pediment', depth: 2.2, beam: false}); F.box(32.12, 32.6, g0, y(14.55), -0.3, 0.05, C.dark); F.box(32.08, 32.66, y(14.55), y(14.67), -0.34, 0.09, C.stone);
  { // 62: the big stepped gable
    const c = 37.98, s: [number, number][] = [[1.92, y(14.68)], [1.52, y(15.45)], [1.1, y(16.25)], [0.62, y(17.05)], [0.24, y(17.5)]], win = attic(c, 0.88, 13.98, 15.3);
    frontGable(F, steps(c, g0, s), [win], C.dark); capSteps(F, c, s); sash(F, win, {split: 0, bars: [1, 0]}); rays(F, win, C.stone, {n: 5, th: 0.4}); for (const [v, h] of [[14.2, 1.92], [14.9, 1.52], [15.42, 1.5]]) course(F, c - h, c + h, {y0: y(v), y1: y(v + 0.12), c: C.stone}, [win]); saddle(F, c, 1.5, y(16.9), y(14.6), 5, C.tile);
  }
  for (const c of [42.02, 46.12]) { // 60: brick dormers with a pitched stone cap between scrolls, under each a shallow arch over the pair of windows
    const win = attic(c, 0.86, 13.98, 15.18), h = 0.82; frontGable(F, [[c - h, g0], [c + h, g0], [c + h, y(16.15)], [c - h, y(16.15)]], [win], C.dark); sash(F, win, {split: 0, bars: [1, 0]});
    F.box(c - h - 0.1, c + h + 0.1, y(15.62), y(15.78), -0.3, 0.09, C.stone); F.box(c - 0.62, c + 0.62, y(15.22), y(15.48), 0, 0.06, C.warm); F.prism([[c - h - 0.12, y(16.15)], [c + h + 0.12, y(16.15)], [c, y(16.9)]], -2.6, 0.16, C.dark); coping(F, [[c - h - 0.16, y(16.15)], [c, y(16.92)], [c + h + 0.16, y(16.15)]], C.shell, 0.1, 0.2, -2.6);
    for (const k of [-1, 1] as const) { F.box(c + k * h - 0.04, c + k * h + 0.04, g0, y(16.15), -2.4, -0.31, C.dark); scroll(F, c + k * h, k, g0, 1.5, 0.45); } F.box(c - 0.05, c + 0.05, y(16.3), y(16.48), 0.1, 0.85, C.ink);
    const m = c + (c < 44 ? -0.06 : 0.03); F.hood({t: m, w: 2.75, y0: 0, y1: y(12.92), rise: 0.42}, C.warm, 0.26, 0.05); F.hood({t: m, w: 3.27, y0: 0, y1: y(13.2), rise: 0.5}, C.stone, 0.1, 0.09); F.box(m - 1.35, m + 1.35, y(12.38), y(12.5), 0, 0.1, C.stone);
  }
  for (const [a, e] of [[43.42, 44.42], [47.6, 48.12], [40.02, 40.42]]) for (let k = 0; k < 14; k++) F.box(a, e, y(5.1 + k * 0.6), y(5.42 + k * 0.6), 0, 0.15, C.dark);
  { // 58: a smaller stepped gable
    const c = 50.1, s: [number, number][] = [[1.6, y(14.7)], [1.12, y(15.32)], [0.66, y(16.5)], [0.26, y(16.95)]], win = attic(c, 0.94, 13.32, 14.85, 0.36);
    frontGable(F, steps(c, y(13.25), s), [win], C.dark); capSteps(F, c, s); sash(F, win, {split: 0.62, bars: [1, 0]}); F.hood(win, C.warm, 0.28, 0.05); for (const v of [13.75, 14.3]) course(F, c - 1.6, c + 1.6, {y0: y(v), y1: y(v + 0.12), c: C.stone}, [win]); saddle(F, c, 1.1, y(16.4), y(14.8), 5, C.tile);
  }
  point(F, 55.08);
  shops(F);
  for (const [t, v] of [[15.85, 14], [28.1, 14], [35.86, 13.4], [40.05, 13.4], [48.2, 13.3], [52.2, 13.2]]) F.box(t - 0.05, t + 0.05, y(4.3), y(v), 0.13, 0.22, C.frame);
}
/** The pointed gable with a tall brick finial of the corner house, the same on both its streets. */
function point(F: Front, c: number) {
  const win = attic(c, 0.96, 13.32, 15.0, 0.4), line: P2[] = [[c - 1.3, y(15.0)], [c - 0.24, y(16.95)], [c - 0.24, y(17.6)], [c + 0.24, y(17.6)], [c + 0.24, y(16.95)], [c + 1.3, y(15.0)]];
  frontGable(F, [[c - 1.8, y(13.25)], [c + 1.8, y(13.25)], [c + 1.8, y(14.35)], ...[...line].reverse(), [c - 1.8, y(14.35)]], [win], C.dark); sash(F, win, {split: 0.62, bars: [1, 0]}); F.hood(win, C.warm, 0.32, 0.05);
  coping(F, line.slice(0, 2), C.stone, 0.18); coping(F, line.slice(4), C.stone, 0.18); F.box(c - 0.3, c + 0.3, y(17.55), y(17.7), -0.38, 0.09, C.shell); coping(F, [[c - 1.8, y(14.35)], [c - 1.3, y(15.0)]], C.stone, 0.18); coping(F, [[c + 1.3, y(15.0)], [c + 1.8, y(14.35)]], C.stone, 0.18);
  for (const k of [-1, 1]) F.box(c + k * 1.8 - 0.2, c + k * 1.8 + 0.2, y(14.1), y(14.45), -0.34, 0.14, C.stone); for (const [v, h] of [[13.8, 1.78], [14.6, 1.5], [15.95, 0.72]]) course(F, c - h, c + h, {y0: y(v), y1: y(v + 0.13), c: C.stone}, [win]);
  saddle(F, c, 1.3, y(16.9), y(14.8), 5, C.tile); F.box(c - 0.05, c + 0.05, y(16.3), y(16.48), 0.05, 0.8, C.ink);
}
function shops(F: Front) {
  const T = y(4.25), black = (t: number, w = 0.92): Door => ({t, w, y: 2.55, top: 3.5, c: C.ink}), base = {c: C.white, frame: C.frame, trim: false, board: false, head: 3.5, pierW: 0.14, top: T} as const;
  const units: [number, number, [number, number][], Door[], Hole[]][] = [
    [16.35, 23.62, [[17.6, 22.2]], [black(16.9), black(23.0)], []], [24.0, 32.0, [[25.2, 30.6]], [black(24.55), black(31.35)], []],
    [32.4, 35.72, [[32.5, 35.6]], [], []], [36.12, 39.5, [], [black(36.65), black(38.9)], [{t: 37.75, w: 0.95, y0: y(1.0), y1: 3.5}]],
    [40.3, 47.6, [[41.55, 46.15]], [black(40.85), black(46.9)], []], [48.3, 51.85, [[49.4, 51.72]], [black(48.8)], []], [52.5, 57.55, [[53.75, 57.4]], [black(53.0)], []],
  ];
  const edge = [15.77, ...units.flatMap(u => [u[0], u[1]]), 58.17];
  for (let i = 0; i < edge.length; i += 2) F.wall(rect(edge[i], edge[i + 1], 0, T), [], C.warm);
  for (const [t0, t1, bays, doors, lights] of units) {
    pui(F, {...base, t0, t1, bays, doors, lights, piers: [t0 + 0.05, t1 - 0.05, ...bays.flat().map((t, k) => t + (k % 2 ? 0.07 : -0.07)).filter(t => t > t0 + 0.25 && t < t1 - 0.25)], plinth: C.step});
    F.box(t0, t1, T - 0.1, T, 0, 0.1, C.white);
  }
}

// ---- the Da Costakade side ----------------------------------------------------------------------------------------------------------------------------------
function kade(b: BuildingTools) {
  const A = new Front(b, E1, E3), foot = y(4.25), low = y(4.6), n = A.len;
  // no windows in the first bay: stone stripes on brick (photographed blank)
  const blank: Neo = {t0: 0, t1: 5.2, at: [], w: 1, st: [], bands: [], top: 13.6}; A.wall(rect(0, 5.2, low, y(13.6)), [], C.dark); crown(A, blank); for (const v of [4.62, 6.62, 7.5, 9.6, 10.42, 12.2]) A.box(0, 5.2, y(v), y(v + 0.17), 0, 0.06, C.stone); A.box(3.5, 3.6, low, y(13.4), 0, 0.09, C.dark);
  const houses: Neo[] = [
    {t0: 5.2, t1: 8.95, at: [6.3, 7.74], w: 0.94, st: [S(4.7, 6.4, 'rays'), S(7.55, 9.25, 'rays'), S(10.35, 12.0, 'shell', 12.6)], bands: [[4.6, 4.7], [7.35, 7.52, 0.12], [10.15, 10.32, 0.09]], stripes: 2, top: 13.25},
    {t0: 8.95, t1: 11.05, at: [9.68], w: 0.9, st: [S(4.7, 6.3, 'shell', 6.6), S(7.4, 9.05, 'shell', 9.6), S(10.25, 11.9, 'rays')], bands: [[4.6, 4.7]], stripes: 1, top: 13.35},
    {t0: 11.05, t1: n, at: [12.03, 13.72], w: 0.9, st: [S(4.65, 6.35, 'shell', 6.9), S(7.45, 9.1, 'shell', 9.65), S(10.3, 11.95, 'rays')], bands: [[4.6, 4.7], [7.22, 7.4, 0.1], [10.1, 10.25, 0.09]], stripes: 2, top: 13.35},
  ];
  for (const h of houses) { neo(A, h, low); crown(A, h); }
  point(A, 7.07);
  const c = 13.0, g = y(13.35), win = attic(c, 0.84, 13.42, 14.75, 0.38); frontGable(A, [[c - 1.05, g], [c + 1.05, g], [c + 1.05, y(15.95)], [c, y(16.8)], [c - 1.05, y(15.95)]], [win], C.dark); sash(A, win, {split: 0.6, bars: [1, 0]}); A.hood(win, C.warm, 0.28, 0.05);
  coping(A, [[c - 1.15, y(15.88)], [c, y(16.82)], [c + 1.15, y(15.88)]], C.shell); for (const k of [-1, 1] as const) scroll(A, c + k * 1.05, k, g, 1.7, 0.62); saddle(A, c, 1.05, y(16.7), y(15.85), 3.4, C.tile);
  for (const k of [-1, 1]) A.box(c + k * 1.0 - 0.05, c + k * 1.0 + 0.05, g, y(15.9), -2.6, -0.31, C.dark); for (const v of [13.75, 14.3, 15.45]) course(A, c - 1.05, c + 1.05, {y0: y(v), y1: y(v + 0.13), c: C.stone}, [win]);
  // ground floor of the corner restaurant: tall white-framed doors in brick
  const doors = [1.08, 2.65, 4.45, 6.4, 7.85, 9.75, 12.15].map((t): Hole => ({t, w: 0.85, y0: y(1.1), y1: y(3.5)})), hs = [...doors, {t: 13.85, w: 1.0, y0: y(2.35), y1: y(3.6)}];
  A.wall(rect(0, n, 0, low), hs, C.warm, 0, 0.2); hs.forEach(h => { sash(A, h, {split: h.y0 > 1.5 ? 0 : 0.76}); A.surround(h, C.white, 0.12, 0.05); }); A.box(0, n, foot + 0.02, foot + 0.12, 0, 0.09, C.stone); A.box(0, n, 0, 0.4, 0, 0.05, C.step);
}
