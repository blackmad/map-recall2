import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {memorialFrame} from './memorial-frame';

/**
 * Figure decoupee / l'Oiseau (Pablo Picasso, 1965; Vondelpark; concrete over dark stone, the lines sand-blasted by Carl Nesjar): a flat slab that is a
 * bird with spread wings (the "horns"), a fish tail on the left, two eyes and a beak on the right and two clawed feet at the bottom.
 * Outline and lines are traced by hand from a long-lens, nearly square-on photo, Wikimedia Commons "Figure decoupee (DSCF3006)" (CC BY 4.0), and
 * compared with "Picasso Statue - panoramio" and "Figure decoupee in 2019 (1)". The back is plain: "Figure decoupee in 2019 (2)".
 * Size, place and facing are measured on seven Gemeente Amsterdam panoramas (2017-2025, bearings meet within 0.2 m): height 5.92-6.16 m, width
 * 4.4 m, broad front towards 154 degrees. (Wikipedia says 5.03 m and the Stadscuratorium "nearly 8 m"; neither fits the panoramas.)
 * Thickness from the edge-on photo "Figure decoupee in 2019 (3)".
 */
const FACING = 154, HEIGHT = 6.05, WIDTH = 4.37, THICK = 0.2, SINK = 0.05, LINE = 0.045;
// pixels of the traced photo, y down
const LEFT = 85, RIGHT = 995, TOP = 86, BOTTOM = 1353;
type Px = [number, number];
const OUTLINE: Px[] = [
  [185, 143], [215, 150], [235, 172], [240, 210], [238, 300], [238, 385], [243, 410], [258, 422], [300, 412], [360, 399], [420, 397],
  [470, 410], [510, 432], [530, 450], [552, 425], [590, 390], [640, 362], [690, 343], [715, 328], [719, 300], [708, 262], [685, 220],
  [665, 185], [654, 150], [660, 118], [685, 95], [730, 86], [780, 92], [835, 120], [890, 170], [930, 235], [948, 300], [952, 370],
  [945, 430], [925, 480], [890, 522], [845, 548], [800, 558], [768, 556], [800, 578], [850, 602], [893, 630], [915, 605], [945, 570],
  [984, 535], [986, 600], [990, 700], [995, 793], [965, 775], [930, 745], [905, 708], [915, 745], [930, 810], [945, 870], [950, 900],
  [940, 930], [920, 952], [890, 962], [830, 960], [795, 957], [765, 968], [752, 1000], [742, 1060], [730, 1130], [715, 1220], [705, 1280],
  [690, 1320], [665, 1345], [630, 1353], [560, 1352], [520, 1343], [480, 1315], [440, 1265], [415, 1210], [398, 1140], [390, 1070], [380, 1030],
  [355, 980], [315, 930], [275, 880], [247, 848], [215, 880], [170, 915], [125, 938], [95, 945], [100, 890], [106, 820], [107, 740],
  [98, 680], [85, 625], [120, 622], [165, 648], [210, 680], [250, 713], [290, 680], [340, 655], [385, 630], [405, 605], [412, 573],
  [350, 583], [290, 591], [230, 592], [175, 582], [130, 558], [102, 525], [93, 480], [95, 400], [105, 300], [120, 215], [140, 170],
  [160, 150],
];
const LINES: Px[][] = [
  [[190, 145], [177, 200], [170, 280], [170, 360], [185, 420], [215, 480], [255, 515], [300, 540], [340, 551]],
  [[97, 470], [160, 497], [230, 520], [300, 543], [350, 550], [410, 543], [465, 515], [505, 480], [527, 452]],
  [[530, 450], [541, 520], [540, 600], [522, 690], [495, 780], [455, 865], [420, 930], [397, 1000], [392, 1060]],
  [[418, 575], [450, 610], [495, 670], [545, 715], [600, 742], [660, 754]],
  [[250, 768], [300, 790], [370, 835], [440, 872], [520, 893], [600, 902], [690, 890], [760, 865], [815, 835], [860, 795], [895, 745]],
  [[535, 455], [580, 520], [625, 610], [655, 710], [680, 800], [695, 885]],
  [[562, 430], [600, 500], [640, 590], [680, 650], [712, 682]],
  [[660, 362], [668, 430], [690, 520], [710, 570], [732, 605]],
  [[718, 335], [722, 410], [738, 480], [752, 525], [770, 556]],
  [[738, 88], [770, 170], [797, 250], [815, 340], [818, 430], [805, 490], [770, 556], [735, 610], [715, 675], [703, 760], [697, 885]],
  [[915, 690], [880, 668], [840, 660], [800, 672], [765, 712], [735, 770], [710, 850], [690, 910], [655, 990], [600, 1070], [540, 1120], [485, 1158]],
  [[395, 1075], [450, 1045], [520, 1010], [590, 985], [660, 968], [730, 960], [795, 955]],
  [[765, 965], [710, 1000], [665, 1060], [635, 1120], [612, 1190], [605, 1220]],
  [[595, 1075], [612, 1140], [635, 1225]],
  [[452, 885], [475, 950], [487, 1030], [488, 1158], [488, 1280]],
  [[405, 1155], [430, 1135], [460, 1135], [485, 1158], [512, 1195], [518, 1250], [508, 1300]],
  [[485, 1158], [450, 1195], [438, 1240], [455, 1275]],
  [[548, 1262], [560, 1235], [590, 1225], [625, 1227], [655, 1245], [675, 1280], [668, 1322]],
  [[620, 1228], [600, 1275], [572, 1325]],
  [[620, 1228], [638, 1270], [635, 1325]],
  [[815, 775], [806, 830], [806, 890], [808, 955]],
  [[970, 565], [935, 610], [922, 655], [935, 710], [960, 755], [990, 785]],
  [[250, 713], [254, 760], [250, 848]],
  [[113, 717], [180, 732], [250, 755]],
  [[110, 803], [180, 806], [250, 810]],
];
/** Eyes: centre, ring radius, pupil radius. */
const EYES: [number, number, number, number][] = [[784, 632, 31, 7], [827, 733, 43, 11]];

const X = (px: number) => (px - (LEFT + RIGHT) / 2) * WIDTH / (RIGHT - LEFT);
const Y = (py: number) => (BOTTOM - py) * (HEIGHT + SINK) / (BOTTOM - TOP) - SINK;

/** A band of even width along a smooth curve through the points, as one closed shape. */
function band(points: Px[]): T.Shape {
  const curve = new T.SplineCurve(points.map(([x, y]) => new T.Vector2(X(x), Y(y))));
  const n = (points.length - 1) * 2, left: T.Vector2[] = [], right: T.Vector2[] = [];
  for (let i = 0; i <= n; i++) {
    const p = curve.getPoint(i / n), t = curve.getTangent(i / n), off = new T.Vector2(-t.y, t.x).multiplyScalar(LINE / 2);
    left.push(p.clone().add(off)); right.push(p.clone().sub(off));
  }
  return new T.Shape([...left, ...right.reverse()]);
}

/**
 * The dark stone that shows through the concrete: small three-cornered chips, scattered the same way in every build, clear of the edge.
 * Real chips are 2-4 cm and far more numerous; these are a little larger, so that a few hundred read as the same grain.
 */
function chips(count: number, seed: number): T.Shape[] {
  let state = seed;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const inside = (x: number, y: number) => OUTLINE.reduce((hit, [ax, ay], i) => {
    const [bx, by] = OUTLINE[(i + 1) % OUTLINE.length];
    return (ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !hit : hit;
  }, false);
  const shapes: T.Shape[] = [];
  while (shapes.length < count) {
    const x = LEFT + random() * (RIGHT - LEFT), y = TOP + random() * (BOTTOM - TOP), edge = 12;
    if (![[0, 0], [edge, 0], [-edge, 0], [0, edge], [0, -edge]].every(([dx, dy]) => inside(x + dx, y + dy))) continue;
    const turn = random() * Math.PI * 2;
    shapes.push(new T.Shape([0, 1, 2].map(i => {
      const angle = turn + i * Math.PI * 2 / 3, r = 0.018 + random() * 0.02;
      return new T.Vector2(X(x) + Math.cos(angle) * r, Y(y) + Math.sin(angle) * r);
    })));
  }
  return shapes;
}

export function buildFigureDecoupee(_w: number, _d: number, b: BuildingTools) {
  const {put} = memorialFrame(b, FACING);
  put(new T.ExtrudeGeometry(new T.Shape(OUTLINE.map(([x, y]) => new T.Vector2(X(x), Y(y)))), {depth: THICK, bevelEnabled: false}), 0, 0, -THICK / 2, 'concrete');
  // the lines: dark bands standing 3.6 cm off the front, the least that does not flicker; the back has none
  const z = THICK / 2 - 0.01, depth = 0.046;
  const dark = (s: T.Shape, x = 0, y = 0) => put(new T.ExtrudeGeometry(s, {depth, bevelEnabled: false, curveSegments: 6}), x, y, z, 'greyBrick');
  put(new T.ShapeGeometry(chips(800, 1965)), 0, 0, THICK / 2 + 0.036, 'greyBrick');
  // turning a sheet to face backwards swaps left and right, so the back's chips are mirrored first
  const back = new T.ShapeGeometry(chips(600, 1881).map(chip => new T.Shape(chip.getPoints().map(p => new T.Vector2(-p.x, p.y)).reverse())));
  back.rotateY(Math.PI);
  put(back, 0, 0, -THICK / 2 - 0.036, 'greyBrick');
  for (const line of LINES) dark(band(line));
  for (const [px, py, ring, pupil] of EYES) {
    const scale = WIDTH / (RIGHT - LEFT), circle = new T.Shape().absarc(0, 0, ring * scale + LINE / 2, 0, Math.PI * 2, false);
    circle.holes.push(new T.Path().absarc(0, 0, ring * scale - LINE / 2, 0, Math.PI * 2, true));
    dark(circle, X(px), Y(py));
    dark(new T.Shape().absarc(0, 0, pupil * scale + 0.01, 0, Math.PI * 2, false), X(px), Y(py));
  }
}
