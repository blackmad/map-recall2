import type {BuildingTools} from './cultural-builders';
import {turned} from './flat-block-kit';
import {opening, solidBox, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './varenweg-schools-footprints.json';

/**
 * Two primary schools of 1991 on the Varenweg (De Klimop and the Oranje Nassau school) with the gym they share between them: grey
 * brick under flat roofs, each with one rounded corner, long bands of white windows with blue panels, and a children's mural.
 * The street sides are measured on panoramas laid flat on the walls (December 2019, May 2022, June 2025), heights on the national
 * height scan. The backs face the slip road behind trees: their windows are inferred.
 *
 * Axes: `u` to the right along the street, `v` away from it, y = 0 is the playground.
 */
const C = {brick: 'brick', red: 'red', white: 'white', glass: 'glass', navy: 'blue', sky: 'pink', cream: 'ochre', wood: 'sandstone', lead: 'concrete', awning: 'green', yellow: 'gold', dark: 'dark'} as const;
const HIGH = 7.3, LOW = 4.4, SHED = 3.3, HALL = 6.4;
type Row = {t0: number; t1: number; y0: number; y1: number; n: number};

export function buildVarenwegSchools(_w: number, _d: number, tools: BuildingTools) {
  const {wall, sheet} = turned(tools, source.anchorRD, [122923.4, 489237.1], 33);
  const plate = (y: number, ...p: P2[]) => sheet(p.map(([u, v]): [number, number, number] => [u, v, y + 0.16]), C.lead, 0.16);
  /** A brick wall from `y0` up with bands of windows cut in: white frames, a white post every few panes. */
  const face = (f: Front, y1: number, rows: Row[] = [], y0 = 0, c: Col = C.brick, extra: Hole[] = []) => {
    const hs = rows.map(r => opening(r.t0, r.t1, r.y0, r.y1));
    f.wall([[0, y0], [f.len, y0], [f.len, y1], [0, y1]], [...hs, ...extra], c, 0, 0.18);
    rows.forEach((r, i) => { f.glaze(hs[i], {frame: C.white, glass: C.glass, depth: 0.18, bar: 0.1, lights: r.n, transoms: r.y1 - r.y0 > 1.7 ? [r.y1 - 0.42] : [], rail: true}); f.box(r.t0 - 0.05, r.t1 + 0.05, r.y0 - 0.14, r.y0 - 0.03, 0, 0.08, C.lead); });
    return f;
  };
  const arc = (c: P2, r: number, a0: number, a1: number, n: number): P2[] => Array.from({length: n + 1}, (_, k) => { const a = (a0 + (a1 - a0) * k / n) * Math.PI / 180; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; });
  /** Classrooms behind a grid of white posts: glass above glass, coloured panels between and below. */
  const classrooms = (f: Front, bays: [number, number][], y1: number, mid: (t0: number, t1: number, n: number) => void, more: Hole[] = []) => {
    const ns = bays.map(([a, z]) => Math.round((z - a) / 0.95)), rows = bays.flatMap(([a, z], i): Row[] => [{t0: a, t1: z, y0: 0.7, y1: 2.6, n: ns[i]}, {t0: a, t1: z, y0: 4.25, y1: 6.2, n: ns[i]}]);
    face(f, y1, rows, 0, C.brick, more);
    bays.forEach(([a, z], i) => { f.box(a, z, 0.08, 0.54, 0, 0.05, C.sky); f.box(a - 0.05, z + 0.05, 2.63, 2.79, 0, 0.07, C.cream); mid(a, z, ns[i]); for (const t of [a - 0.14, z + 0.04]) f.box(t, t + 0.1, 0.02, 6.3, 0, 0.09, C.cream); f.box(a - 0.05, z + 0.05, 6.24, 6.36, 0, 0.09, C.cream); });
  };

  // ==== De Klimop: a low front of classrooms, the upper floor set back behind it with a rounded corner over the entrance
  face(wall([0, 0], [19.1, 0]), LOW, [{t0: 1.15, t1: 6.15, y0: 0.5, y1: 2.25, n: 5}, {t0: 6.35, t1: 12.35, y0: 0.5, y1: 2.25, n: 6}, {t0: 12.6, t1: 17.65, y0: 0.5, y1: 2.25, n: 5}]);
  face(wall([-8.75, 27.6], [-8.75, 8.6]), LOW, [{t0: 1.55, t1: 6.25, y0: 0.55, y1: 2.2, n: 5}, {t0: 6.45, t1: 12.6, y0: 0.55, y1: 2.2, n: 6}, {t0: 12.8, t1: 17.85, y0: 0.55, y1: 2.2, n: 5}]);
  const end = face(wall([-8.75, 8.6], [-5.9, 8.6]), LOW); end.box(0.5, 2.3, 2.9, 4, 0, 0.06, C.cream); end.box(1.05, 1.75, 3.1, 3.8, 0.06, 0.1, C.navy);
  plate(LOW - 0.5, [0.15, 0.1], [19, 0.1], [19, 2.85], [0.15, 2.85]); plate(LOW - 0.5, [-8.65, 27.5], [-8.65, 8.7], [-5.85, 8.7], [-5.85, 27.5]);
  for (const [a, z] of [[[0, 0], [19.1, 0]], [[-8.75, 27.6], [-8.75, 8.6]], [[-8.75, 8.6], [-5.9, 8.6]]] as [P2, P2][]) { const f = wall(a, z); solidBox(f, 0, f.len, LOW, LOW + 0.06, -0.2, 0.04, C.lead); }
  const bend = arc([0, 8.6], 5.85, 180, 270, 8), up: Row = {t0: 0, t1: 0, y0: 4.45, y1: 5.65, n: 1};
  bend.slice(0, -1).forEach((p, i) => { const f = wall(p, bend[i + 1]); face(f, HIGH, i > 0 && i < 7 ? [{...up, t0: 0.06, t1: f.len - 0.06}] : [], 2.7); });
  face(wall([0, 2.75], [19.1, 2.75]), HIGH, [{...up, t0: 2.4, t1: 8.6, n: 6}, {...up, t0: 10.4, t1: 16.6, n: 6}], LOW - 0.6);
  face(wall([-5.85, 27.6], [-5.85, 8.6]), HIGH, [{...up, t0: 2.2, t1: 8.4, n: 6}, {...up, t0: 10.6, t1: 16.8, n: 6}], LOW - 0.6);
  face(wall([19.1, 27.8], [-5.85, 27.7]), HIGH, [0.9, 7.3].flatMap(y0 => [1.5, 7.5, 13.5, 19].map((t): Row => ({t0: t, t1: t + 4.6, y0: y0 > 7 ? 4.45 : 0.6, y1: y0 > 7 ? 5.65 : 2.3, n: 5})))); face(wall([-5.85, 27.7], [-8.75, 27.6]), LOW);
  face(wall([19.1, 0], [19.1, 2.75]), LOW); face(wall([19.1, 2.75], [19.1, 27.8]), HIGH); plate(HIGH, ...bend, [19.1, 2.75], [19.1, 27.8], [-5.85, 27.7]);
  // the entrance under the corner: boarded wall, glazed doors, two posts, and the mural on the flank of the low front
  const boards = face(wall([-5.85, 8.6], [-3.1, 6.4]), 2.7, [], 0, C.wood); for (let t = 0.25; t < boards.len - 0.1; t += 0.29) boards.box(t, t + 0.04, 0.05, 2.65, 0, 0.045, C.lead);
  face(wall([-3.1, 6.4], [-3.1, 7.6]), 2.7, [], 0, C.wood); const doors = wall([-3.1, 7.6], [0, 7.6]), leaf = opening(0.5, 2.5, 0.06, 2.45); doors.wall([[0, 0], [doors.len, 0], [doors.len, 2.7], [0, 2.7]], [leaf], C.brick, 0, 0.18); doors.glaze(leaf, {frame: C.white, glass: C.glass, depth: 0.18, bar: 0.12, lights: 2, transoms: [0.95, 1.95], rail: true}); doors.box(1.46, 1.54, 0.06, 1.95, -0.18, -0.03, C.lead);
  sheet([...arc([0, 8.6], 5.7, 180, 270, 8), [0, 7.7], [-3.2, 7.7], [-5.85, 8.6]].map(([u, v]) => [u, v, 2.8] as [number, number, number]), C.lead, 0.14);
  for (const [u, v] of [bend[3], bend[6]]) solidBox(wall([u + 0.05, v + 0.25], [u + 0.21, v + 0.25]), 0, 0.16, 0, 2.7, -0.16, 0, C.lead);
  const art = wall([0, 7.6], [0, 0]); art.wall([[0, 0], [art.len, 0], [art.len, LOW], [4.85, LOW], [4.85, 2.7], [0, 2.7]], [], C.sky, 0, 0.18);
  const paint = (t: number, y: number, w: number, h: number, c: Col, o = 0.05) => art.box(t - w / 2, t + w / 2, y, y + h, 0, o, c), disc = (t: number, y: number, w: number, h: number, c: Col) => art.slab(Array.from({length: 10}, (_, k): P2 => [t + w / 2 * Math.cos(k * Math.PI / 5), y + h / 2 * Math.sin(k * Math.PI / 5)]), 0, 0.05, c);
  paint(2.1, 0.05, 4.1, 0.75, C.yellow); for (const [t, w] of [[0.9, 1.5], [2.3, 1.2]]) art.slab([[t - w / 2, 0.8], [t + w / 2, 0.8], [t + 0.1, 1.55]], 0, 0.05, C.awning); art.slab([[3.45, 0.8], [4.15, 0.8], [4.05, 2], [3.8, 2.55], [3.55, 2]], 0, 0.06, C.navy); paint(3.8, 1.15, 0.22, 0.3, C.yellow, 0.09); paint(3.8, 1.65, 0.22, 0.25, C.yellow, 0.09);
  paint(5, 0.05, 1.5, 1.6, C.red); for (const t of [4.6, 5, 5.4]) paint(t, 1.1, 0.22, 0.26, C.cream, 0.09); paint(6.45, 0.05, 1.2, 1.3, C.yellow); art.slab([[5.8, 1.35], [7.1, 1.35], [6.45, 2.1]], 0, 0.05, C.yellow); for (const [t, y] of [[6.15, 0.4], [6.7, 0.4], [6.15, 0.9], [6.7, 0.9]]) paint(t, y, 0.26, 0.26, C.red, 0.09);
  for (const [t, y, w] of [[5.45, 3.7, 0.8], [6.75, 3.95, 0.8], [6, 3, 0.8]]) disc(t, y, w, 0.45, C.cream);

  // ==== The gym: a red brick range of changing rooms with the hall behind it
  const range = wall([19.1, 9.8], [51.9, 9.8]), side = opening(1.95, 2.75, 0.06, 2.3); face(range, SHED, [6.55, 9.85, 13.15, 16.45, 19.75].map((t): Row => ({t0: t - 0.85, t1: t + 0.85, y0: 1.65, y1: 2.42, n: 3})), 0, C.red, [side, opening(30, 31.8, 0.06, 2.2)]);
  range.glaze(side, {frame: C.white, glass: C.glass, depth: 0.18, bar: 0.12, lights: 1, transoms: [1.1], rail: true}); range.box(30, 31.8, 0.06, 2.2, -0.18, -0.08, C.navy); range.box(30.88, 30.92, 0.06, 2.2, -0.08, -0.05, C.lead); range.box(29.9, 31.9, 2.2, 2.3, 0, 0.06, C.cream);
  plate(SHED, [19.1, 9.8], [51.9, 9.8], [51.9, 15.7], [19.1, 15.7]); plate(SHED, [19.1, 15.7], [24.7, 15.7], [24.7, 25.3], [19.1, 25.3]); plate(SHED, [46.1, 15.7], [51.9, 15.7], [51.9, 25.4], [46.1, 25.4]);
  face(wall([24.6, 25.3], [19.1, 25.3]), SHED, [{t0: 1.2, t1: 4.2, y0: 1.2, y1: 2.4, n: 3}], 0, C.red); face(wall([51.9, 25.4], [46.1, 25.4]), SHED, [{t0: 1.2, t1: 4.4, y0: 1.2, y1: 2.4, n: 3}], 0, C.red);
  const hall: P2[] = [[24.7, 15.7], [46.1, 15.7], [46.1, 27.9], [24.7, 27.9]]; for (const [i, y0] of [[0, SHED], [1, SHED], [3, SHED]] as const) { const a = hall[i], z = hall[(i + 1) % 4], f = face(wall(a, z), HALL, [], y0); for (let t = 3.55; t < f.len - 1; t += 3.57) f.box(t - 0.03, t + 0.03, y0 + 0.2, HALL - 0.05, 0, 0.045, C.lead); }
  face(wall(hall[2], hall[3]), HALL, [1.2, 6.5, 11.8, 17.1].map((t): Row => ({t0: t, t1: t + 3.2, y0: 4.3, y1: 5.6, n: 3}))); face(wall([46.1, 25.4], [46.1, 27.9]), SHED); face(wall([24.7, 27.9], [24.7, 25.3]), SHED); plate(HALL, ...hall);

  // ==== The Oranje Nassau school: classrooms along the street with a frieze of children, a stair in blue glass, the rounded corner
  const lane = wall([51.9, 4.2], [72.9, 4.2]), W: [number, number][] = [[0.95, 5.7], [6.05, 11.7], [12, 16.65]], stair = [opening(18.12, 20.72, 0.06, 2.75), opening(18.12, 20.72, 4.25, 6.25)];
  classrooms(lane, W, HIGH, (a, z) => lane.box(a, z, 2.8, 4.12, 0, 0.05, C.cream), stair);
  /** A playing child in one colour: a head, a leaning body, two legs and an arm. */
  const child = (t: number, k: number, c: Col) => { const y = 2.88, d = k % 2 ? 0.16 : -0.16, bit = (a: P2, b: P2, w: number) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: P2 = [-(b[1] - a[1]) / l * w, (b[0] - a[0]) / l * w]; lane.slab([[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], 0.05, 0.095, c); };
    lane.slab(Array.from({length: 6}, (_, j): P2 => [t + d * 1.3 + 0.13 * Math.cos(j * Math.PI / 3), y + 1.02 + 0.13 * Math.sin(j * Math.PI / 3)]), 0.05, 0.095, c); bit([t, y + 0.4], [t + d, y + 0.88], 0.13); bit([t - 0.2, y], [t, y + 0.45], 0.06); bit([t + 0.24, y + 0.05], [t, y + 0.45], 0.06); bit([t + d, y + 0.78], [t + d + (k % 3 - 1 || 1) * 0.42, y + 0.6 + (k % 2) * 0.35], 0.05); };
  const paints = [C.red, C.navy, C.yellow, C.sky, C.awning]; W.forEach(([a, z]) => { const n = Math.floor((z - a) / 0.86); for (let i = 0; i < n; i++) child(a + 0.55 + i * 0.84, i + Math.round(a), paints[(i * 3 + Math.round(a)) % 5]); });
  stair.forEach((h, i) => lane.glaze(h, {frame: C.white, glass: C.glass, depth: 0.18, bar: 0.1, lights: 3, transoms: i ? [5.65] : [2.1], rail: true})); lane.box(19, 19.8, 0.08, 1.98, -0.17, -0.04, C.navy); lane.box(19.92, 20.62, 0.08, 1.98, -0.17, -0.04, C.navy); for (const t of [19.4, 20.27]) lane.box(t - 0.2, t + 0.2, 0.9, 1.8, -0.04, 0, C.glass);
  lane.box(18.12, 20.72, 2.8, 4.18, 0, 0.05, C.sky); lane.box(18.12, 20.72, 6.32, 7.1, 0, 0.05, C.sky); for (const t of [18.05, 18.95, 19.83, 20.72]) lane.box(t, t + 0.08, 2.78, 4.2, 0, 0.09, C.cream);
  lane.quad([12, 6.35, 0.1], [12, 5, 0.75], [16.65, 5, 0.75], [16.65, 6.35, 0.1], C.awning); lane.quad([16.65, 6.33, 0.1], [16.65, 4.98, 0.75], [12, 4.98, 0.75], [12, 6.33, 0.1], C.awning);
  const nose = arc([80.25, 4.65], 7.36, 183, 269.6, 6); nose.slice(0, -1).forEach((p, i) => {
    const f = wall(p, nose[i + 1]), a = 0.12, z = f.len - 0.12; face(f, HIGH, [{t0: a, t1: z, y0: 0.65, y1: 2.15, n: 2}, {t0: a, t1: z, y0: 4.3, y1: 5.8, n: 2}]);
    if (i === 1) { f.box(0.1, 1.6, 2.75, 4, 0, 0.06, C.cream); f.slab([[0.75, 3.15], [1.4, 3.15], [1.5, 3.6], [1.28, 3.38], [1.08, 3.75], [0.9, 3.38], [0.65, 3.6]], 0.06, 0.09, C.navy); }
  });
  const flank = wall(nose[6], [85.1, 26.8]), bays: [number, number][] = [[8.1, 12.6], [12.95, 18.45], [18.8, 24.25], [24.6, 29.2]];
  const ring = Array.from({length: 24}, (_, k): P2 => [2.15 + 1.95 * Math.cos(k * Math.PI / 12), 3.05 + 1.95 * Math.sin(k * Math.PI / 12)]);
  classrooms(flank, bays, HIGH, (a, z, n) => { const p = (z - a) / n; for (let k = 0; k < n; k++) flank.box(a + k * p + 0.03, a + (k + 1) * p - 0.03, 2.84, 4.1, 0, 0.05, k % 3 ? C.sky : C.navy); });
  const inner = ring.map(([t, y]): P2 => [2.15 + (t - 2.15) * 0.93, 3.05 + (y - 3.05) * 0.93]); flank.slab(ring, 0, 0.12, C.cream, [inner]); flank.slab(inner, 0, 0.04, C.glass); flank.box(0.3, 4, 2.95, 3.25, 0, 0.1, C.cream); flank.box(1.98, 2.32, 1.24, 2.94, 0, 0.1, C.cream); flank.box(1.98, 2.32, 3.26, 4.86, 0, 0.1, C.cream);
  // behind: the long bowed back along the slip road
  const hind: P2[] = [[85.1, 26.8], [85.4, 28.3], [76.8, 28.3], [76.5, 26.3], [70, 26.2], [66.8, 27.4], [63.5, 28], [60, 28.1], [56.7, 27.6], [53.9, 26.9], [51.9, 26]];
  hind.slice(0, -1).forEach((p, i) => { const f = wall(p, hind[i + 1]); face(f, HIGH, f.len > 2.6 ? [0.65, 4.3].map((y0): Row => ({t0: 0.3, t1: f.len - 0.3, y0, y1: y0 + 1.5, n: Math.round(f.len / 1.1)})) : []); });
  const inside = wall([51.9, 26], [51.9, 4.2]); face(inside, HIGH, [{t0: 8.9, t1: 13.7, y0: 3.75, y1: 6.5, n: 4}, {t0: 14.7, t1: 15.7, y0: 4.6, y1: 5.6, n: 1}]);
  plate(HIGH, [51.9, 4.2], [72.9, 4.2], [72.9, 26.24], ...hind.slice(4)); plate(HIGH, ...nose, [85.1, 26.8], [85.4, 28.3], [76.8, 28.3], [76.5, 26.3], [72.9, 26.24]);
}
