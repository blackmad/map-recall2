/**
 * Theo Thijssenschool, Anjeliersstraat 157: BAG pand 0363100012170167, municipal monument 209001, a kindergarten by the city's Public Works
 * department (design 1924, opened 1927), Amsterdam School. Yellow brick on a purple foot, two long strips of white windows, a window that runs
 * round the corner, and a garden wall with a round gate that carries the name in iron letters and a stone relief of Theo Thijssen.
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0), laid flat on the BAG front: 3 July 2025 (recording_2025-07-03_07-31-54_01111 to _01119),
 * 16 December 2024 (b_20241216_0911_Track06_Sphere_00142, _00147; Track38_Sphere_00068 to _00072) and 27 January 2022 (the yard). Roofs from
 * the AHN surface model (CC0). `t` on the street front runs from the old school next door (east) to the gate (west).
 * APPROXIMATE: the windows of the yard side of the wing, seen only at a sharp angle; the courtyard behind the gate, seen only through it.
 */
import type {BuildingTools} from './cultural-builders';
import {deck, Front, outline, rect, round, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';
import {arcPoints, Ribbon} from './ribbon';
import {backFace, solid} from './shell-front-kit';
import footprint from './theo-thijssen-school-footprints.json';

const YELLOW: Col = 'brick', PURPLE: Col = 'greyBrick', RED: Col = 'red', ARCH: Col = 'gold', WHITE: Col = 'frame', GRANITE: Col = 'concrete', COPING: Col = 'blue', IRON: Col = 'iron', ROOF: Col = 'ochre',
  PAPER: Col = 'sandstone', RELIEF: Col = 'stone', WORN: Col = 'pink', PIPE: Col = 'bronze', FIELD: Col = 'copper';
const FOOT = -0.25, ring = footprint.rings[0] as P2[];
const span = (a: number, e: number, y0: number, y1: number): Hole => ({t: (a + e) / 2, w: e - a, y0, y1});

interface Strip {n: number; transoms?: number[]; post?: number; proud?: number; edge?: number; /** Small bars in every light: [height from, to, how many lights across]. */ small?: [number, number, number]}
/** A run of white windows in one frame that stands out of the wall; the wall must carry the hole. */
function strip(f: Front, h: Hole, {n, transoms = [], post = 0.2, proud = 0.07, edge = 0.12, small}: Strip) {
  const a = h.t - h.w / 2, e = h.t + h.w / 2, back = -0.14, step = h.w / n;
  f.glaze(h, {frame: WHITE, depth: 0.16, bar: 0.055, lights: n, transoms, rail: true});
  solid(f, a - 0.02, e + 0.02, h.y0 - 0.03, h.y0 + edge * 0.7, back, proud + 0.04, WHITE); solid(f, a - 0.02, e + 0.02, h.y1 - edge * 0.7, h.y1 + 0.03, back, proud + 0.02, WHITE);
  for (const t of [a + edge / 2 - 0.02, e - edge / 2 + 0.02]) solid(f, t - edge / 2, t + edge / 2, h.y0, h.y1, back, proud, WHITE);
  for (let i = 1; i < n; i++) solid(f, a + i * step - post / 2, a + i * step + post / 2, h.y0, h.y1, back, proud - 0.02, WHITE);
  if (small) for (let i = 0; i < n; i++) for (let k = 1; k < small[2]; k++) { const t = a + i * step + post / 2 + (step - post) * k / small[2]; f.patch(t - 0.018, t + 0.018, small[0], small[1], -0.085, WHITE); }
}

/** The dark round coping that runs along every top edge: profile out of the wall. */
const roll = (y: number, back = -0.3): P2[] => [[back, y], [0.05, y], [0.13, y + 0.05], [0.16, y + 0.13], [0.11, y + 0.22], [0, y + 0.25], [back, y + 0.25]];
const coping = (b: BuildingTools, pts: P2[], y: number, back?: number) => { const r = new Ribbon(b, pts); r.run(roll(y, back), 0, r.len, COPING); };
const GATE = round(30.7, 1.61, FOOT, 2.68), TOP = 8.63, LOW = 8.08, WALL = 5.2;

function street(b: BuildingTools, f: Front) {
  const arch = outline(GATE).slice(2), spring = GATE.y1 - GATE.w / 2; // from the right spring over the crown to the left one
  const lights = {ground: span(0.78, 17.98, 1.9, 3.13), upper: span(3.85, 21.3, 5.6, 6.87), group: span(18.38, 20.62, 1.4, 3.1), office: span(21.12, 24.46, 1.45, 2.18)};
  const yellow: P2[] = [[0, 1.86], [18.02, 1.86], [18.02, 1.32], [21, 1.32], [21, 2.23], [29.5, 2.23], [29.5, spring], [GATE.t - GATE.w / 2, spring], ...[...arch].reverse().slice(1, -1), [GATE.t + GATE.w / 2, spring], [32.02, spring], [32.02, 2.2], [32.66, 2.2], [32.66, 1.17], [33.18, 1.17],
    [33.18, WALL], [28.4, WALL], [28.4, 6], [27.37, 6], [27.37, 4.42], [23.94, 4.42], [23.94, 7.14], [28.4, 7.14], [28.4, TOP], [18.65, TOP], [18.65, LOW], [0, LOW]];
  f.face(yellow, [outline(lights.ground), outline(lights.upper), outline(lights.group)], 0, YELLOW);
  const g0 = GATE.t - GATE.w / 2, g1 = GATE.t + GATE.w / 2;
  f.face([[0, FOOT], [g0, FOOT], [g0, spring], [29.5, spring], [29.5, 2.23], [21, 2.23], [21, 1.32], [18.02, 1.32], [18.02, 1.86], [0, 1.86]], [outline(lights.office)], 0, PURPLE);
  f.face([[g1, FOOT], [33.18, FOOT], [33.18, 1.17], [32.66, 1.17], [32.66, 2.2], [32.02, 2.2], [32.02, spring], [g1, spring]], [], 0, PURPLE);
  for (const h of Object.values(lights)) f.rim(outline(h), -0.16, 0, WHITE, true);

  strip(f, lights.ground, {n: 16, post: 0.27, transoms: [2.78], small: [1.98, 3.05, 2]});
  strip(f, lights.upper, {n: 16, post: 0.27, proud: 0.14, edge: 0.16, transoms: [6.2]});
  strip(f, lights.office, {n: 3, post: 0.25, edge: 0.14});
  // the window between two granite posts: three small lights over a wide one
  strip(f, {...lights.group, y0: 2.2}, {n: 3, post: 0.16, transoms: [2.86]}); strip(f, {...lights.group, y1: 2.2}, {n: 1});
  for (const t of [18.18, 20.82]) { solid(f, t - 0.17, t + 0.17, 1.3, 3.2, 0, 0.1, GRANITE); solid(f, t - 0.07, t + 0.07, 3.12, 3.34, 0.02, 0.18, GRANITE); solid(f, t - 0.07, t + 0.07, 1.22, 1.36, 0.02, 0.18, GRANITE); }

  // the big window of the corner room: five rows of panes, the upper two running on round the corner
  const rows = [4.42, 4.95, 5.48, 6, 6.57, 7.14], big = span(23.94, 27.37, 4.42, 7.14), side = span(27.37, 28.4, 6, 7.14);
  f.glaze(big, {frame: WHITE, depth: 0.16, bar: 0.055, lights: 3, transoms: rows.slice(1, -1), rail: true}); f.glaze(side, {frame: WHITE, depth: 0.16, bar: 0.05, lights: 1, transoms: [6.57], rail: true});
  for (const y of rows) { const e = y < 5.9 ? 27.37 : 28.4, k = y === 4.42 || y === 7.14 ? 0.08 : 0.055; solid(f, 23.92, e, y - k, y + k, -0.14, 0.06, WHITE); }
  for (const [t, y0] of [[24, 4.42], [25.08, 4.42], [26.23, 4.42], [27.33, 4.42]]) solid(f, t - 0.075, t + 0.075, y0, 7.14, -0.14, 0.07, WHITE);

  // gate: two rings of brick on granite blocks, the wall's thickness, iron leaves
  f.rim([[g1, FOOT], [g1, spring], ...arch.slice(1, -1), [g0, spring], [g0, FOOT]], -0.34, 0, YELLOW, true, (p, q) => p[1] === FOOT && q[1] === FOOT);
  f.hood(GATE, ARCH, 0.27, 0.07); f.hood(GATE, ARCH, 0.25, 0.045, 0.29);
  f.box(GATE.t - 0.42, GATE.t + 0.42, 3.26, 3.44, 0, 0.045, ARCH);
  for (const [p, q] of [[g0 - 0.37, g0 + 0.005], [g1 - 0.005, g1 + 0.44]]) solid(f, p, q, 1.84, 2.24, -0.1, 0.05, GRANITE);
  solid(f, 32.6, 32.7, 1.1, 1.36, 0, 0.05, GRANITE);
  const gate = (o: number) => {
    const half = (t: number) => GATE.y1 - GATE.w / 2 + Math.sqrt(Math.max(0, (GATE.w / 2) ** 2 - (t - GATE.t) ** 2));
    for (let i = 1; i < 18; i++) { const t = g0 + GATE.w * i / 18, w = i === 9 ? 0.045 : 0.011; solid(f, t - w, t + w, FOOT + 0.08, half(t) - 0.01, o, o + 0.025, IRON); }
    for (const [y, w] of [[FOOT + 0.12, 0.05], [0.42, 0.03], [1.86, 0.045]]) solid(f, g0, g1, y - w, y + w, o - 0.01, o + 0.045, IRON);
    for (let y = 0.52; y < 1.78; y += 0.105) solid(f, g0, g1, y, y + 0.016, o, o + 0.02, IRON);
    solid(f, GATE.t - 0.13, GATE.t + 0.13, 0.42, 0.72, o, o + 0.05, IRON);
    for (const t of [g0 + 0.03, g1 - 0.03]) solid(f, t - 0.03, t + 0.03, FOOT + 0.05, 1.95, o, o + 0.04, IRON);
  };
  gate(-0.24);
}

/** The stone relief over the gate: Thijssen in a dark worn coat, a dancing child on the left, a woman with a child on the right. */
function relief(f: Front) {
  const a = 30.11, e = 31.53, y = 3.47, W = e - a, H = 0.91, o = 0.06, P = (r: [number, number][]) => r.map(([u, v]): P2 => [a + u * W, y + v * H]);
  solid(f, a, e, y, y + H, 0, o, FIELD);
  for (const [p, q, v, w] of [[0, 1, 0, 0.02], [0, 1, 0.98, 1], [0, 0.012, 0, 1], [0.988, 1, 0, 1]]) f.box(a + p * W, a + q * W, y + v * H, y + w * H, o, o + 0.05, RELIEF);
  const cut = (r: [number, number][], d: number, c: Col, from = 0) => f.slab(P(r), o + from, o + from + d, c);
  // the coat, shirt and lapel; the head in profile to the left: brow, nose, beard
  cut([[0.235, 0.12], [0.27, 0.04], [0.79, 0.04], [0.8, 0.3], [0.76, 0.46], [0.66, 0.58], [0.56, 0.63], [0.47, 0.6], [0.38, 0.55], [0.35, 0.4], [0.26, 0.3]], 0.05, WORN);
  cut([[0.48, 0.06], [0.53, 0.06], [0.56, 0.3], [0.55, 0.56], [0.5, 0.58], [0.46, 0.42]], 0.05, RELIEF, 0.05); cut([[0.24, 0.13], [0.45, 0.24], [0.44, 0.3], [0.28, 0.29]], 0.05, FIELD, 0.05);
  cut([[0.43, 0.56], [0.55, 0.56], [0.58, 0.7], [0.585, 0.88], [0.55, 0.97], [0.48, 0.99], [0.435, 0.95], [0.43, 0.88]], 0.07, WORN);
  cut([[0.4, 0.64], [0.43, 0.59], [0.5, 0.63], [0.52, 0.72], [0.52, 0.84], [0.49, 0.93], [0.43, 0.92], [0.425, 0.86], [0.395, 0.8], [0.42, 0.775], [0.405, 0.72]], 0.05, RELIEF, 0.07);
  cut([[0.395, 0.655], [0.43, 0.585], [0.5, 0.62], [0.51, 0.72], [0.47, 0.71], [0.42, 0.735]], 0.03, WORN, 0.12);
  // the child, one leg lifted, arms up in a ribbon
  for (const r of [[[0.13, 0.36], [0.2, 0.36], [0.215, 0.62], [0.18, 0.7], [0.11, 0.66]], [[0.1, 0.72], [0.16, 0.71], [0.175, 0.82], [0.13, 0.88], [0.09, 0.82]], [[0.13, 0.16], [0.17, 0.16], [0.2, 0.38], [0.13, 0.38]], [[0.04, 0.2], [0.07, 0.17], [0.17, 0.34], [0.13, 0.4]],
    [[0.18, 0.6], [0.29, 0.72], [0.31, 0.84], [0.28, 0.85], [0.25, 0.75], [0.17, 0.67]], [[0.02, 0.84], [0.1, 0.9], [0.22, 0.93], [0.21, 0.96], [0.09, 0.95], [0.015, 0.88]]] as [number, number][][]) cut(r, 0.045, RELIEF);
  // the woman in a long gown, a child against her
  for (const r of [[[0.82, 0.06], [0.95, 0.06], [0.93, 0.4], [0.88, 0.62], [0.8, 0.62], [0.8, 0.4]], [[0.79, 0.65], [0.85, 0.65], [0.86, 0.76], [0.82, 0.8], [0.78, 0.75]], [[0.62, 0.68], [0.66, 0.66], [0.79, 0.56], [0.81, 0.6], [0.68, 0.72]], [[0.9, 0.42], [0.96, 0.44], [0.965, 0.56], [0.92, 0.58]]] as [number, number][][]) cut(r, 0.045, RELIEF);
  strokeLetters(f, 'THEO', a + 0.17, y + 0.145, o + 0.055, 0.085, RELIEF, 0.26, 0.1, 0.055); strokeLetters(f, 'THYSSEN', a + 0.18, y + 0.045, o + 0.055, 0.085, RELIEF, 0.34, 0.1, 0.055);
  ['HET NATUURLYK VERMOGEN', 'VAN DE MENS IS', 'LIEF TE HEBBEN'].forEach((w, i) => strokeLetters(f, w, a + [0.79, 0.73, 0.84][i] * W, y + (0.955 - i * 0.05) * H, o + 0.05, 0.035, RELIEF, [0.56, 0.38, 0.38][i], 0.1, 0.05));
}

function signs(f: Front) {
  // iron letters, four lines set to the right
  ([['OPENB', 31, 31.53, 3.84], ['SCHOOL', 31.72, 32.4, 3.84], ['VOOR', 32.02, 32.42, 3.63], ['VOORBEREIDEND', 31.02, 32.44, 3.43], ['ONDERWIJS', 31.42, 32.46, 3.23]] as [string, number, number, number][])
    .forEach(([w, p, q, y]) => strokeLetters(f, w, (p + q) / 2 + 0.72, y, 0.06, 0.15, IRON, q - p, 0.085, 0.035));
  // the school's speech balloon with its two t's, and the name on two black boards
  const cx = 28.03, cy = 3.62, R = 0.54, ball = Array.from({length: 22}, (_, k): P2 => { const a = (232 + 15 * k) * Math.PI / 180; return [cx + R * 0.98 * Math.cos(a), cy + R * 0.94 * Math.sin(a)]; });
  f.slab([[27.42, 2.74], ...ball], 0, 0.06, PAPER);
  const tee = (x: number, y: number, k: number) => {
    f.slab([[x - 0.34 * k, y + 0.16 * k], [x - 0.06 * k, y + 0.42 * k], [x + 0.1 * k, y + 0.42 * k], [x + 0.1 * k, y + 0.16 * k], [x + 0.26 * k, y + 0.16 * k], [x + 0.26 * k, y + 0.05 * k], [x + 0.1 * k, y + 0.05 * k], [x + 0.1 * k, y - 0.3 * k], [x + 0.17 * k, y - 0.37 * k], [x + 0.22 * k, y - 0.34 * k], [x + 0.17 * k, y - 0.25 * k], [x + 0.21 * k, y - 0.14 * k], [x + 0.32 * k, y - 0.13 * k], [x + 0.38 * k, y - 0.24 * k], [x + 0.33 * k, y - 0.41 * k], [x + 0.15 * k, y - 0.5 * k], [x - 0.06 * k, y - 0.49 * k], [x - 0.15 * k, y - 0.36 * k], [x - 0.15 * k, y + 0.05 * k], [x - 0.34 * k, y + 0.05 * k]].reverse() as P2[], 0.06, 0.1, IRON);
  };
  tee(cx - 0.12, cy - 0.02, 0.9); tee(cx + 0.3, cy + 0.03, 0.4);
  solid(f, 27.16, 28.48, 2.5, 2.65, 0, 0.05, IRON); solid(f, 27.13, 27.93, 2.35, 2.5, 0, 0.05, IRON);
  strokeLetters(f, 'THEO', 27.38, 2.575, 0.095, 0.085, PAPER, 0.34, 0.1, 0.045); strokeLetters(f, 'THIJSSENSCHOOL', 28.02, 2.575, 0.095, 0.085, PAPER, 0.86, 0.1, 0.045); strokeLetters(f, 'AMSTERDAM', 27.52, 2.43, 0.095, 0.085, PAPER, 0.7, 0.1, 0.045);
  // number plate, letterbox, two small boards
  solid(f, 32.3, 32.6, 2.27, 2.42, 0, 0.05, PAPER);
  const bar = (p: P2, q: P2) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[1] - p[1]) / l * 0.007, y = (q[0] - p[0]) / l * 0.007; f.prism([[p[0] + x, p[1] - y], [q[0] + x, q[1] - y], [q[0] - x, q[1] + y], [p[0] - x, p[1] + y]], 0.052, 0.09, IRON); };
  const draw = (t: number, line: P2[]) => line.slice(1).forEach((q, i) => bar([t + line[i][0] * 0.055, 2.295 + line[i][1] * 0.1], [t + q[0] * 0.055, 2.295 + q[1] * 0.1]));
  draw(32.34, [[0.2, 0.8], [0.6, 1], [0.6, 0]]); draw(32.42, [[1, 1], [0.1, 1], [0.05, 0.55], [0.7, 0.62], [1, 0.35], [0.7, 0], [0, 0.05]]); draw(32.51, [[0, 1], [1, 1], [0.35, 0]]);
  solid(f, 24.97, 25.37, 1.86, 1.97, 0, 0.05, PAPER); f.box(25.03, 25.31, 1.895, 1.93, 0.05, 0.09, IRON);
  solid(f, 28.9, 29.22, 1.67, 1.82, 0, 0.05, PAPER); solid(f, 28.9, 29.1, 1.46, 1.6, 0, 0.05, PAPER);
}

/** Small things on the front: rainpipe, the white beam over the middle, the round stone end of the higher parapet, slots in the brick. */
function fittings(b: BuildingTools, f: Front) {
  f.column(23.33, 0.1, 0, 8.02, 0.065, PIPE, 7); solid(f, 23.18, 23.48, 7.9, 8.2, 0.02, 0.24, PIPE);
  solid(f, 19.42, 19.58, 7.72, 7.9, 0, 1.25, PAPER); solid(f, 19.46, 19.54, 7.9, 8.5, 0.02, 0.1, PAPER); solid(f, 19.4, 19.6, 7.68, 7.94, 1.25, 1.33, PIPE);
  f.prism([[18.08, 8.36], [18.16, 8.3], [18.72, 8.3], [18.72, 8.76], [18.16, 8.76], [18.02, 8.66], [18.0, 8.48]], -0.24, 0.16, GRANITE); solid(f, 18.72, 18.9, 8.36, 8.96, -0.2, 0.18, GRANITE);
  for (const [t, y] of [[5, 7.5], [7.9, 7.5], [10.35, 7.5], [12.25, 7.5], [14.2, 7.5], [16.3, 7.5], [20.6, 7.55], [24.6, 7.75], [26.4, 7.75], [21.6, 3], [22.35, 3], [23.9, 3]]) for (let k = 0; k < 4; k++) f.box(t + k * 0.065, t + k * 0.065 + 0.025, y, y + 0.15, 0, 0.036, IRON);
  for (const t of [1.9, 4.8, 8.5, 19.8, 24.1]) solid(f, t, t + 0.26, 0.28, 0.5, 0, 0.045, IRON);
  // the neighbourhood's book cupboard under the bay
  const c = new Front(b, f.at(1.2, 0.02), f.at(2.3, 0.02)); solid(c, 0, 1.1, 1.15, 1.72, 0, 0.3, 'green'); c.prism([[-0.07, 1.72], [1.17, 1.72], [1.17, 1.78], [-0.07, 1.78]], 0, 0.38, 'green'); for (const t of [0.06, 0.58]) c.patch(t, t + 0.46, 1.22, 1.66, 0.345, PIPE);
}

/** A flat sheet over a ground ring that faces down. */
const underside = (b: BuildingTools, pts: P2[], y: number, c: Col) => deck({...b, add: (g, k) => {
  const p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 3) { const x = [p.getX(i), p.getY(i), p.getZ(i)]; p.setXYZ(i, p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)); p.setXYZ(i + 1, x[0], x[1], x[2]); } g.computeVertexNormals(); b.add(g, k);
}}, pts, y, c);

/** The bay at the east end: it stands out at its west corner and falls back in a hollow line to the old school. */
function bay(b: BuildingTools, f: Front) {
  const line = (grow: number): P2[] => [...Array.from({length: 9}, (_, k): P2 => { const u = k / 8; return f.at(0.12 + 3.3 * u, 0.1 + grow + 0.52 * u ** 1.9); }), f.at(3.62 + grow, 0)];
  const at = (pts: P2[]) => [...pts, f.at(0.12, 0)], r = new Ribbon(b, line(0)), corner = r.s(-2);
  const ledge = (y0: number, y1: number, grow: number, c: Col) => { const q = new Ribbon(b, line(grow)); q.sheet(0, q.len, y0, y1, 0, c); deck(b, at(line(grow)), y1, c); underside(b, at(line(grow)), y0, c); };
  ledge(3.2, 3.42, 0.1, GRANITE); solid(f, 3.3, 3.62, 2.98, 3.2, 0, 0.3, GRANITE);
  r.sheet(0, r.len, 3.42, 5.2, 0, YELLOW); ledge(5.2, 5.38, 0.07, WHITE);
  // four lights on the front and one on the return, three rows of panes
  r.sheet(0.05, r.len, 5.38, 7.02, -0.1, 'glass'); r.sheet(0.05, r.len - 0.12, 5.38, 7.02, -0.2, YELLOW);
  const posts = [0.06, ...[1, 2, 3].map(k => corner * k / 4), corner - 0.03, r.len - 0.08];
  for (const s of posts) r.box(Math.max(0, s - 0.06), Math.min(r.len, s + 0.06), 5.38, 7.02, -0.1, 0.02, WHITE);
  for (const y of [5.42, 5.93, 6.47, 6.98]) r.box(0.02, r.len, y - 0.04, y + 0.04, -0.1, 0, WHITE);
  r.sheet(0, r.len, 7.02, 7.62, -0.05, YELLOW); ledge(7.6, 7.74, 0.03, COPING);
}

/** The corner over the gate wall: the street front turns into the courtyard, its window with it. */
function corner(b: BuildingTools, f: Front) {
  const line = [...arcPoints([0, 0], 1.33, 90, 0).map(([x, o]) => f.at(28.4 + x, -1.33 + o)), f.at(29.73, -3.84)], r = new Ribbon(b, line), turn = r.s(-2), last = r.len - 0.35;
  r.sheet(0, r.len, FOOT, 6, 0, YELLOW); r.sheet(0, r.len, 7.14, TOP, 0, YELLOW); r.sheet(last, r.len, 6, 7.14, 0, YELLOW);
  r.sheet(0, r.len, 5.5, 7.7, -0.24, YELLOW);
  // the round part and the straight part are two windows that meet at a post
  const mid = r.s(Math.round((line.length - 2) / 2));
  for (const [p, q] of [[0.01, mid - 0.04], [mid + 0.04, turn - 0.04]]) { r.sheet(p, q, 6, 7.14, -0.1, 'glass'); for (const y of [6.03, 6.57, 7.11]) r.box(p, q, y - 0.05, y + 0.05, -0.09, 0.03, WHITE); }
  for (const t of [0.08, mid, turn - 0.08]) r.box(t - 0.07, t + 0.07, 5.97, 7.17, -0.12, 0.05, WHITE);
  const g = new Front(b, line[line.length - 2], line[line.length - 1]), e = last - turn; g.glaze(span(0.01, e, 6, 7.14), {frame: WHITE, depth: 0.14, bar: 0.08, lights: 2, transoms: [6.57], rail: true});
  for (const y of [6, 7.14]) solid(g, 0.01, e, y - 0.055, y + 0.055, -0.04, 0.06, WHITE);
  r.run(roll(TOP), 0, r.len, COPING);
  coping(b, [f.at(18.9), f.at(28.4)], TOP); coping(b, [f.at(0), f.at(18.1)], LOW);
  // behind the parapets
  const inner = new Ribbon(b, [f.at(18.65), ...line]); inner.sheet(0, inner.len, 7.9, TOP + 0.02, -0.3, YELLOW, true);
}

/** The garden wall west of the gate: round the corner and back to the wing, open to the sky behind. */
function gardenWall(b: BuildingTools, f: Front) {
  const wing = f.at(34.89, -5.97), line = [...arcPoints([0, 0], 2, 90, -4.3, 6).map(([x, o]) => f.at(33.18 + x, -2 + o)), wing], r = new Ribbon(b, line);
  r.sheet(0, r.len, FOOT, 1.17, 0, PURPLE); r.sheet(0, r.len, 1.17, WALL, 0, YELLOW); r.sheet(0, r.len, FOOT, WALL, -0.34, YELLOW, true);
  const g = outline(GATE);
  const notch: P2[] = [[28.9, FOOT], g[0], ...g.slice(2).reverse(), g[1], [33.18, FOOT], [33.18, WALL], [28.9, WALL]]; backFace(f, notch, -0.34, YELLOW);
  const top = new Ribbon(b, [f.at(28.42), ...line]); top.run(roll(WALL, -0.4), 0, top.len, COPING);
  // railings between the wall and the house next door, stepped to the middle post
  const q = new Front(b, [-19.5, 1.1], [-24.1, 2.45]).len, rail = new Front(b, [-24.1, 2.45], [-19.5, 1.1]), h = (t: number) => { const d = Math.abs(t - q / 2); return d < 0.75 ? 2.85 : d < 1.5 ? 2.55 : 2.25; };
  for (const [t, y] of [[0.05, 2.35], [q / 2, 2.95], [q - 0.05, 2.35]]) solid(rail, t - 0.05, t + 0.05, FOOT, y, -0.05, 0.05, IRON);
  for (let t = 0.3; t < q - 0.1; t += 0.24) solid(rail, t - 0.012, t + 0.012, 0.05, h(t), -0.012, 0.012, IRON);
  for (const y of [0.25, 0.75, 2.0]) solid(rail, 0, q, y - 0.015, y + 0.015, -0.02, 0.02, IRON);
  for (const [y, d] of [[2.15, q / 2], [2.4, 1.6], [2.72, 0.85]]) solid(rail, q / 2 - d, q / 2 + d, y - 0.015, y + 0.015, -0.02, 0.02, IRON);
}

/** Large classroom windows: posts, two bars, and small panes in the upper two rows. */
const classroom = (f: Front, h: Hole, n: number, sill: number, mid: number) => strip(f, h, {n, post: 0.15, proud: 0.05, transoms: [sill, mid], small: [sill, h.y1 - 0.06, 2]});

function wing(b: BuildingTools) {
  const EDGE = 9.05, w = new Front(b, ring[11], ring[12]), W = w.len;
  const west = {big: span(5.3, 12.5, 4.65, 7.7), long: span(13.6, 21.2, 5.4, 7), low: span(4.2, 13.5, 0.95, 3.25), small: span(0.8, 2.9, 0.95, 2.45), last: span(14.2, 21.2, 0.95, 2.55)}, holes = Object.values(west).map(h => outline(h));
  const top: P2[] = [[W, EDGE], [2.3, EDGE], [2.3, 7.35], [0, 7.35]];
  w.face([[0, 0.9], [W, 0.9], ...top], [...holes, outline(span(0.04, 3.85, 4.7, 7.3))], 0, YELLOW); // open behind the corner bay
  w.face(rect(0, W, FOOT, 0.9), [], 0, PURPLE); for (const h of holes) w.rim(h, -0.16, 0, WHITE, true);
  strip(w, west.big, {n: 6, post: 0.13, transoms: [5.4, 6.15, 6.9]}); strip(w, west.long, {n: 7, post: 0.16, transoms: [6.2]}); strip(w, west.low, {n: 8, post: 0.15, transoms: [1.72, 2.48]}); strip(w, west.small, {n: 2, transoms: [1.7]}); strip(w, west.last, {n: 6, post: 0.15, transoms: [1.72]});
  // white corner bay of the staff room under its own flat roof
  const plan: P2[] = [[-0.45, -3.02], [-0.45, -0.1], [0.3, 0.5], [3.9, 0.5], [3.9, 0]], pts = plan.map(([t, o]) => w.at(t, o)), box = new Ribbon(b, pts);
  for (const [i, n] of [[0, 3], [2, 4]]) {
    const q = new Front(b, pts[i], pts[i + 1]), h = span(i ? 0.9 : 0.15, q.len - 0.15, 4.98, 7.05); q.patch(0.05, q.len - 0.05, 4.8, 7.3, -0.24, YELLOW);
    q.wall(rect(0, q.len, 4.55, 7.35), [h], PAPER, 0, 0.16); if (i) strip(q, h, {n, post: 0.1, proud: 0.03, edge: 0.08, transoms: [5.65, 6.4]}); else q.glaze(h, {frame: WHITE, depth: 0.12, bar: 0.1, lights: n, transoms: [5.65, 6.4], rail: true});
  }
  box.sheet(box.s(1), box.s(2), 4.55, 7.35, 0, PAPER); box.sheet(box.s(3), box.len, 4.55, 7.35, 0, PAPER);
  const under = [...pts, w.at(0, 0), w.at(0, -3.02)]; underside(b, under, 4.55, PAPER);
  new Ribbon(b, [[-0.95, -3.02], [-0.95, 0.15], [0.05, 0.95], [4.3, 0.95], [4.3, 0]].map(([t, o]) => w.at(t, o)) as P2[]).run([[-1.2, 7.35], [0, 7.35], [0, 7.58], [-1.2, 7.58]], 0, 9.6, PAPER);
  deck(b, [w.at(-0.9, -3), w.at(-0.9, 0.12), w.at(0.08, 0.9), w.at(4.2, 0.9), w.at(4.2, 0), w.at(2.3, 0), w.at(2.3, -4.6), w.at(0, -4.3)], 7.66, ROOF);

  // the end to the playground: plain brick with one course standing out
  const s = new Front(b, ring[12], ring[14]), S = s.len; s.face(rect(0, S, 0.9, EDGE), [], 0, YELLOW); s.face(rect(0, S, FOOT, 0.9), [], 0, PURPLE); solid(s, 0, S, 5.1, 5.2, 0, 0.05, YELLOW);
  const y = new Front(b, ring[14], ring[15]), low = span(3.6, 12, 0.85, 3.3), high = span(3.6, 12, 4.7, 7.5); y.face(rect(0, y.len, FOOT, EDGE), [outline(low), outline(high)], 0, YELLOW);
  for (const h of [low, high]) { y.rim(outline(h), -0.16, 0, WHITE, true); classroom(y, h, 6, h.y0 + 0.9, h.y0 + 1.85); }
  y.column(2.3, 0.09, 0, 8.7, 0.05, PIPE, 6); y.column(13.2, 0.09, 0, 8.7, 0.05, PIPE, 6);

  const r = new Front(b, ring[15], ring[0]), rear = [[1.5, 7.5], [9.55, 15.55], [17.25, 23]].flatMap(([p, q]) => [span(p, q, 0.8, 3.4), span(p, q, 4.75, 7.65)]); r.face(rect(0, r.len, FOOT, EDGE), rear.map(h => outline(h)), 0, YELLOW);
  for (const h of rear) { r.rim(outline(h), -0.16, 0, WHITE, true); classroom(r, h, 4, h.y0 + 0.95, h.y0 + 1.95); }
  for (const t of [8.5, 16.4]) { r.column(t, 0.09, 0, 8.6, 0.05, PIPE, 6); solid(r, t - 0.12, t + 0.12, 8.5, 8.72, 0.02, 0.2, PIPE); }

  for (const [p, q] of [[w.at(2.3), ring[12]], [ring[12], ring[14]], [ring[14], ring[15]], [ring[15], ring[0]], [ring[0], ring[1]]]) new Ribbon(b, [p, q]).box(0, Math.hypot(q[0] - p[0], q[1] - p[1]), EDGE, EDGE + 0.08, -0.25, 0.04, COPING);
  return {w, EDGE};
}

function roofs(b: BuildingTools, f: Front, w: Front, EDGE: number) {
  const side = new Front(b, ring[1], ring[2]), back: P2 = side.at(side.len - 5), t0 = f.at(27, -5);
  new Front(b, ring[0], ring[1]).face(rect(0, 0.72, FOOT, EDGE), [], 0, YELLOW);
  side.face([[0, FOOT], [side.len, FOOT], [side.len, LOW + 0.1], [side.len - 5, LOW + 0.1], [side.len - 5, EDGE], [0, EDGE]], [], 0, YELLOW);
  const step = new Front(b, back, t0); step.face(rect(0, step.len, 7.9, EDGE), [], 0, YELLOW);
  const cut = new Front(b, w.at(2.3, -4.6), w.at(2.3, 0)); cut.face(rect(0, cut.len, 7.3, EDGE), [], 0, YELLOW);
  deck(b, [ring[2], ...[20, 28.4].map(t => f.at(t)), ...arcPoints([0, 0], 1.33, 60, 0, 30).map(([x, o]) => f.at(28.4 + x, -1.33 + o)), ring[4], [-13.3, 2.9], t0, back], 7.95, ROOF);
  deck(b, [back, t0, [-12.2, 4.5], w.at(2.3, -4.6), w.at(2.3, 0), ring[12], ring[13], ring[14], ring[15], ring[0], ring[1]], EDGE - 0.02, ROOF);
  // the red stair tower, and the chimney of the wing
  const tower: P2[] = [[-14.55, 3.2], [-13.45, 6.45], [-9.15, 5], [-10.25, 1.75]], H = 13.05;
  tower.forEach((p, i) => { const q = tower[(i + 1) % 4], r = new Front(b, p, q); r.face(rect(0, r.len, 4, H), [], 0, RED); new Ribbon(b, [p, q]).box(0, r.len, H, H + 0.09, -0.2, 0.03, COPING); });
  deck(b, tower, H - 0.01, ROOF);
  const c = new Front(b, [-6.7, 12.3], [-5.9, 12.03]); solid(c, 0, 0.84, EDGE - 0.1, 10.1, -0.7, 0, YELLOW); solid(c, -0.05, 0.89, 10.1, 10.2, -0.75, 0.05, GRANITE);
  for (const t of [3, 6.5, 10.5, 14, 17.5]) { const p = f.at(t, -5.6); b.box(p[0], EDGE - 0.1, p[1], 0.5, 1.3, 0.5, YELLOW, 0.33); }
}

/** What shows through the gate: the glazed bow of the entrance under a dark band. */
function courtyard(b: BuildingTools) {
  const r = new Ribbon(b, ring.slice(4, 11)), k = new Front(b, ring[10], ring[11]);
  r.sheet(0, r.len, 3.3, 5.3, 0, YELLOW); deck(b, [...ring.slice(4, 11), [-13.9, 5.1], [-13, 2.7]], 5.3, ROOF); r.sheet(0, r.len, FOOT, 0.4, 0, PURPLE); r.sheet(0, r.len, 0.4, 2.7, -0.2, YELLOW); r.sheet(0, r.len, 0.4, 2.7, -0.1, 'glass'); r.box(0, r.len, 2.7, 3.3, -0.1, 0.06, IRON);
  for (let i = 0; i <= 4; i++) { const s = 0.12 + (r.len - 0.24) * i / 4; r.box(s - 0.05, s + 0.05, 0.4, 2.7, -0.1, 0.04, PAPER); }
  for (const y of [0.44, 1.9, 2.66]) r.box(0, r.len, y - 0.04, y + 0.04, -0.1, 0.02, PAPER);
  const h = span(0.7, 2.2, 0.9, 2.6); k.wall(rect(0, k.len, FOOT, 4.7), [h], YELLOW, 0, 0.16); strip(k, h, {n: 2, transoms: [1.9]});
}

export function buildTheoThijssenSchool(b: BuildingTools) {
  const s = new Front(b, ring[2], ring[3]), f = new Front(b, ring[2], s.at(33.18));
  street(b, f); relief(f); signs(f); fittings(b, f); bay(b, f); corner(b, f); gardenWall(b, f); courtyard(b);
  const {w, EDGE} = wing(b); roofs(b, f, w, EDGE);
}
