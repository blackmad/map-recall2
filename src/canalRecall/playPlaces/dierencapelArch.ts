// The painted board over De Dierencapel's gate, drawn from the panorama of 17 June 2025: the farm's name with its animals
// in front. Shapes are in that photo's own pixels (the board runs 30..1225 across and 348 up to 95) and laid out flat.
import type { IconSoup, V } from '../streetIcons/soup';

export const ARCH = { width: 2.32, bottom: 1.8, top: 2.34 };
const S = 2.26 / 1195, X = (px: number) => 0.03 + (px - 30) * S, Z = (py: number) => ARCH.bottom + 0.02 + (348 - py) * 0.00203;

const EDGE: [number, number][] = [[30, 348], [30, 285], [45, 245], [90, 207], [180, 170], [300, 132], [430, 106], [560, 96], [680, 95], [800, 103], [930, 122], [1060, 158], [1170, 200], [1210, 230], [1225, 270], [1225, 348]];
const LETTERS: Record<string, [number, number][][]> = { // strokes in a box 1 wide, 1 high, from the top left
  D: [[[0, 0], [0, 1]], [[0, 0], [0.55, 0.06], [0.95, 0.3], [0.95, 0.7], [0.55, 0.94], [0, 1]]],
  E: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, 0.5], [0.8, 0.5]]], I: [[[0.5, 0], [0.5, 1]]],
  R: [[[0, 1], [0, 0], [0.8, 0.06], [0.95, 0.27], [0.8, 0.48], [0, 0.54]], [[0.45, 0.54], [1, 1]]],
  N: [[[0, 1], [0, 0], [1, 1], [1, 0]]], C: [[[1, 0.12], [0.55, 0], [0.12, 0.2], [0, 0.5], [0.12, 0.8], [0.55, 1], [1, 0.88]]],
  A: [[[0, 1], [0.5, 0], [1, 1]], [[0.2, 0.65], [0.8, 0.65]]], P: [[[0, 1], [0, 0], [0.8, 0.06], [0.95, 0.28], [0.8, 0.5], [0, 0.56]]], L: [[[0, 0], [0, 1], [1, 1]]],
};
/** Letter, left edge, width and top, read off the photo (they all stand on the grass). */
const NAME: [string, number, number, number][] = [['D', 168, 44, 262], ['E', 228, 40, 262], ['D', 343, 70, 215], ['I', 452, 20, 215], ['E', 500, 50, 215], ['R', 562, 55, 215], ['E', 636, 48, 215], ['N', 712, 68, 215], ['C', 806, 62, 215], ['A', 872, 72, 215], ['P', 940, 50, 212], ['E', 1000, 45, 212], ['L', 1060, 40, 262]];

export function archBoard(b: IconSoup): void { // x from the south post to the north one; the street reads it from -y
  let layer = 0;
  const at = (p: [number, number], y: number): V => [X(p[0]), y, Z(p[1])];
  const poly = (pts: [number, number][], hex: string) => { // convex
    const y = -0.03 - ++layer * 0.0006, area = pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), r = area < 0 ? pts : [...pts].reverse();
    for (let i = 1; i + 1 < r.length; i++) b.tri(at(r[0], y), at(r[i], y), at(r[i + 1], y), hex);
  };
  const oval = (x: number, y: number, rx: number, ry: number, hex: string, tilt = 0) => poly(Array.from({ length: 14 }, (_, k) => { const t = k / 7 * Math.PI, c = Math.cos(t) * rx, s = Math.sin(t) * ry, a = tilt * Math.PI / 180; return [x + c * Math.cos(a) - s * Math.sin(a), y + c * Math.sin(a) + s * Math.cos(a)] as [number, number]; }), hex);
  const line = (pts: [number, number][], w: number, hex: string) => pts.slice(1).forEach((q, i) => { const p = pts[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l * w / 2, uy = (q[1] - p[1]) / l * w / 2; poly([[p[0] - ux - uy, p[1] - uy + ux], [q[0] + ux - uy, q[1] + uy + ux], [q[0] + ux + uy, q[1] + uy - ux], [p[0] - ux + uy, p[1] - uy - ux]], hex); });
  const SKY = '#7fc4e0', GREY = '#85868c', DARK = '#3b3533', BROWN = '#8a5433', FUR = '#a8612f', PALE = '#f6f5ee', ORANGE = '#ee8b2c', YELLOW = '#f2c33d', RED = '#d8402f';

  poly(EDGE, SKY); poly([[30, 348], [30, 336], [1225, 336], [1225, 348]], '#4d9a3a');
  // Behind the letters: the big pig, the brown rabbit, the sheep and the heron.
  oval(600, 175, 45, 50, GREY); oval(672, 170, 52, 52, GREY); oval(575, 285, 60, 50, GREY); oval(708, 182, 18, 16, '#9c9da3'); poly([[610, 140], [612, 118], [640, 128]], GREY); poly([[660, 122], [685, 112], [688, 135]], GREY); oval(652, 160, 4, 4, DARK); oval(690, 157, 4, 4, DARK);
  oval(515, 178, 55, 27, FUR); oval(462, 180, 24, 22, FUR); oval(490, 146, 32, 9, FUR, 8); oval(452, 176, 4, 4, DARK);
  oval(860, 178, 75, 35, PALE); oval(788, 172, 48, 36, PALE); oval(840, 150, 18, 10, PALE, 20); oval(793, 158, 4, 4, DARK);
  line([[890, 235], [925, 215], [935, 180], [985, 165]], 14, '#dfe5ea'); poly([[985, 156], [1035, 184], [985, 178]], ORANGE);
  for (const [ch, x, w, top] of NAME) for (const [wide, hex] of [[30, '#e8f0b8'], [21, '#4a9e2e']] as [number, string][]) for (const s of LETTERS[ch]) line(s.map(p => [x + p[0] * w, top + 10 + p[1] * (324 - top)] as [number, number]), wide, hex);
  // In front, left to right.
  const hare = (x: number, f: number) => { oval(x, 315, 26, 32, GREY); oval(x - 14 * f, 275, 16, 15, GREY); line([[x - 8 * f, 265], [x + 14 * f, 235]], 9, GREY); line([[x - 14 * f, 262], [x + 2 * f, 230]], 8, GREY); oval(x - 18 * f, 272, 3, 3, DARK); };
  hare(108, 1); hare(1155, -1);
  oval(215, 236, 58, 20, PALE); oval(238, 212, 20, 14, PALE); poly([[186, 208], [220, 203], [222, 216]], ORANGE);
  oval(289, 180, 10, 11, YELLOW, 30); oval(307, 189, 12, 13, YELLOW, -20);
  oval(262, 305, 38, 24, BROWN); line([[285, 295], [308, 262]], 20, BROWN); line([[232, 300], [215, 285]], 14, DARK); oval(311, 252, 9, 6, RED); line([[262, 325], [262, 345]], 3, DARK); line([[278, 325], [280, 345]], 3, DARK);
  const goat = (x: number, y: number, k: number) => { oval(x, y + 60 * k, 34 * k, 60 * k, PALE); oval(x + 14 * k, y + 28 * k, 34 * k, 26 * k, PALE, 40); line([[x - 4 * k, y], [x - 12 * k, y - 32 * k], [x - 40 * k, y - 48 * k]], 9 * k, '#8c8f96'); line([[x + 12 * k, y], [x + 8 * k, y - 34 * k], [x - 14 * k, y - 56 * k]], 9 * k, '#8c8f96'); oval(x - 28 * k, y + 14 * k, 18 * k, 7 * k, PALE, -10); oval(x + 6 * k, y + 20 * k, 4 * k, 4 * k, DARK); };
  goat(400, 212, 1);
  for (const [x, y] of [[410, 330], [455, 320], [507, 313]] as [number, number][]) { oval(x, y, 18, 13, YELLOW); oval(x + 14, y - 14, 9, 9, YELLOW); }
  oval(650, 318, 46, 24, PALE); line([[622, 305], [622, 245]], 20, PALE); oval(618, 236, 15, 12, PALE); poly([[590, 228], [610, 226], [610, 242]], ORANGE);
  oval(752, 318, 48, 24, FUR); oval(775, 292, 24, 20, FUR); line([[780, 280], [792, 250]], 12, FUR); oval(778, 288, 4, 4, DARK);
  oval(850, 290, 34, 26, BROWN); line([[835, 280], [834, 250]], 22, BROWN); oval(836, 230, 9, 11, RED); line([[872, 285], [892, 262], [890, 300]], 14, '#2e6b57'); line([[848, 315], [846, 345]], 3, DARK); line([[864, 315], [868, 345]], 3, DARK);
  oval(930, 320, 20, 13, BROWN); oval(922, 318, 9, 9, RED);
  oval(1074, 285, 28, 40, ORANGE); oval(1074, 260, 24, 19, ORANGE); poly([[1052, 252], [1055, 238], [1070, 246]], ORANGE); poly([[1078, 246], [1095, 238], [1097, 254]], ORANGE); oval(1066, 258, 3, 3, DARK); oval(1083, 258, 3, 3, DARK);
  goat(1015, 262, 0.72); oval(1080, 324, 20, 13, FUR);
  // The back is plain: no photo shows it. A black tube runs round the board and down to the ground.
  for (let i = 1; i + 1 < EDGE.length; i++) b.tri([X(EDGE[0][0]), 0.02, Z(EDGE[0][1])], [X(EDGE[i + 1][0]), 0.02, Z(EDGE[i + 1][1])], [X(EDGE[i][0]), 0.02, Z(EDGE[i][1])], '#9ab4bd');
  const tube: V[] = [[0, 0, -0.2], ...EDGE.slice(1, -1).map(p => [X(p[0]) + (p[0] < 60 ? -0.03 : p[0] > 1200 ? 0.03 : 0), 0, Z(p[1]) + 0.02] as V), [ARCH.width, 0, -0.2]];
  for (let i = 0; i + 1 < tube.length; i++) b.bar(tube[i], tube[i + 1], 0.055, '#2c3436', 6);
  b.bar([0, 0, ARCH.bottom], [ARCH.width, 0, ARCH.bottom], 0.05, '#2c3436', 6);
}
