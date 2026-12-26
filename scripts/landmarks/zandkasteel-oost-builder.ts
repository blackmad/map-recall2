import type {BuildingTools} from './cultural-builders';
import {opening, outline, rect, solidBox, strokeLetters, type Hole, type P2} from './masonry-front-kit';
import {C, DECK, NAP, simple, apronSolid, towerSolids, zandkasteelKit, type Apron, type Eave, type Solid, type TowerSpec} from './zandkasteel-kit';
import source from './zandkasteel-oost-footprints.json';

/**
 * The eastern five towers of Het Zandkasteel with the tall chimney, and what shares their deck: the flats of white brick over the shops of Bijlmerplein (1987), and the
 * Frame Building on the corner (about 2021), dark brick with stacked balconies under a tower in a white grid, which is younger than the height scan and
 * was measured on two panoramas of 1 September 2025 laid flat. See zandkasteel-kit.ts for the towers.
 */
const TOWERS: TowerSpec[] = [
  {nose: [345.8, 728], turn: -26.5, roof: 18.4, arches: ['nose', 'left'], street: ['right']}, {nose: [412.7, 710.4], turn: -148.4, roof: 18.4, low: 5.5, left: 11}, {nose: [333.1, 688.6], turn: -8.4, roof: 21.9, left: 9, right: 11, street: ['left', 'right']},
  {nose: [412.2, 661.6], turn: 51.1, roof: 21.9, low: 5.5, left: 9, right: 9}, {nose: [366.8, 652.1], turn: -174.8, roof: 25.4, low: 5.5, left: 5.6, chimney: true, entrance: true},
];
const STAIRS: [P2[], number, number, number?][] = [
  [[[369, 732], [369, 736], [371.5, 738.5], [376.5, 736.5], [374, 731.5]], 21.8, 23.3, 0], [[[354, 696.5], [353, 704], [359, 708.5], [362, 706.5], [359.5, 697]], 26.3, 27.7], [[[407.5, 693.5], [411.5, 695], [417, 690], [416, 684.5], [409, 685.5]], 26.4, 27.7],
  [[[408, 689], [409.5, 682], [404.5, 680], [402.5, 684], [404, 688]], 25, 26.7], [[[351, 661.5], [347.5, 666.5], [347.5, 669.5], [352, 674], [355.5, 672.5], [355.5, 663.5]], 29.9, 31.2], [[[342, 664.5], [342, 670.5], [347, 671], [347, 664.7]], 28.7, 30.1, 11],
];
const LINK: P2[] = [[391, 706.5], [374, 706.5], [364.5, 711.5], [369, 721.7], [387.5, 715.3]];
const FLATS: P2[] = [[405, 756.4], [411.3, 747.5], [435, 761.4], [447, 763.4], [453.6, 751.2], [470.6, 720], [481, 725.6], [452, 775.2], [444, 777.6]];
const HOUSE: P2[] = [[460.5, 674], [498.9, 696.2], [489.4, 714.6], [480.4, 729], [463.4, 720], [471, 706.4], [452, 695.6]];
const APRONS: Apron[] = [
  [[[[330.5, 679.5], [342, 679.5]], [[329, 667], [342, 667]], [[332.5, 652.5], [342, 652]]], 7.6, 9, 0],
  [[[[372, 643.4], [367, 647]], [[381, 649.5], [374, 648]], [[380.5, 662], [374, 657]]], 6.2, 8.4],
  [[[[395.5, 658], [404, 659]], [[409.5, 646], [411, 653.5]], [[431, 660.5], [423, 663]]], 6.2, 8.8],
  [[[[430, 690.5], [420, 686]], [[431.5, 699], [420, 703]], [[424, 713], [418, 713]]], 7.4, 9],
];
/** The main entrance on the Bijlmerplein: a folded copper roof on brick piers, a second roof above it with a strip of glass between, and the glass doors set back below (panoramas of 31 January and 25 June 2020; heights from the national height scan). */
const PORCH: [Eave[], Eave[]] = [[[[336.6, 723.5], 0.9], [[335.1, 718], 1], [[333.4, 712.5], 2.2], [[332.2, 706.5], 2.3], [[330.8, 702], 0.9], [[329.6, 697], 1.5]], [[[343, 721.5], 3.6], [[342.3, 717.5], 3.4], [[342.3, 712], 3.8], [[342.3, 706.5], 3.9], [[337.5, 702], 5], [[337.5, 697], 5]]];
const PORCH_TOP: [Eave[], Eave[]] = [[[[341.5, 717.5], 5.9], [[341.5, 712], 6.2], [[341.5, 706.5], 6.4], [[337.5, 702], 5], [[337.5, 697], 5]], [[[347.5, 717], 7], [[350, 711.5], 7.9], [[349.5, 706.5], 7.9], [[346.5, 702], 7.6], [[345.5, 697.2], 7.7]]];
const PORCH_PIERS: P2[] = [[336, 718], [334.6, 712.4], [333.4, 706.4], [332.2, 701.9]];
const DOORS: P2[] = [[342.2, 719.8], [338.6, 716.8], [337.4, 711.5], [336.6, 706], [335, 701.5], [334, 697.2]];
const GARDEN: P2[] = [[361, 713], [349, 716], [346, 698], [352, 690], [342, 679], [341, 655], [350, 640], [357.4, 638.3], [364.9, 642.2], [401.8, 639.9], [459.6, 673.9], [452, 695.6], [471, 706.4], [463.4, 720], [447, 750], [440, 761], [411.3, 747.5], [405, 756.4], [395.2, 752.2], [401.5, 740.7], [386.7, 732.4], [391, 724.5], [381.6, 716.5]];

export function buildZandkasteelOost(_w: number, _d: number, tools: BuildingTools) {
  const solids: Solid[] = [{ring: FLATS, top: 15.3}, {ring: HOUSE, top: 33.8}, ...TOWERS.flatMap(towerSolids), ...APRONS.map(apronSolid), {ring: [...DOORS, ...PORCH_TOP[1].map(e => e[0]).reverse()], top: 10.5}, {ring: GARDEN, top: DECK + 0.3}, ...STAIRS.map(([ring, lo]) => ({ring, top: lo + NAP})), {ring: LINK, top: 17.7}, {ring: [[310.5, 641.5], [340.2, 643.3], [337.6, 653.2], [310.5, 650.4]], top: 17.7, foot: 5}];
  const {tower, stair, link, apron, canopy, deck, wall, cut, pane, flat, sheet, free} = zandkasteelKit(tools, source.anchorRD, solids);
  TOWERS.forEach(tower); APRONS.forEach(apron); STAIRS.forEach(([ring, lo, hi, from]) => stair(ring, lo, hi, from));
  const low = canopy(...PORCH, PORCH_PIERS, 0), high = canopy(...PORCH_TOP, [], 0);
  for (let i = 1; i < DOORS.length; i++) {
    const p = DOORS[i - 1], e = DOORS[i], q: P2 = [e[0] + (DOORS[i - 1][0] - e[0]) * 0.012, e[1] + (DOORS[i - 1][1] - e[1]) * 0.012], f = wall(p, q), a = low(p) + 0.1, b = low(q) + 0.1, n = Math.max(1, Math.floor(f.len / 4)), w = f.len / n;
    const hs = Array.from({length: n}, (_, j) => opening(w * j + 0.25, w * (j + 1) - 0.25, 0.1, Math.min(a, b) - 0.35));
    cut(f, [[0, 0], [f.len, 0], [f.len, b], [0, a]], hs, C.brick, 0.18); hs.forEach(h => pane(f, h, {frame: C.gate, glass: C.glass, depth: 0.16, lights: 3, bar: 0.09}));
  }
  for (let i = 1; i < 3; i++) {
    const [[, v0], y0] = PORCH[1][i], [[, v1], y1] = PORCH[1][i + 1], p: P2 = [342.1, v0 - 0.05], q: P2 = [342.1, v1 + 0.05], f = wall(p, q), hs = [opening(0.3, f.len - 0.3, Math.max(y0, y1) + NAP + 0.35, high(p) - 0.3)];
    cut(f, [[0, y0 + NAP - 0.2], [f.len, y1 + NAP - 0.2], [f.len, high(q) + 0.1], [0, high(p) + 0.1]], hs, C.brick, 0.18); hs.forEach(h => pane(f, h, {frame: C.gate, glass: C.glass, depth: 0.16, lights: 4, bar: 0.08}));
  }
  { const f = wall([342.05, 706.4], [337.6, 702]); f.wall([[0, 6.5], [f.len, 7.6], [0, 9.02]], [], C.brick); }
  // the bay window at the foot of the third tower, with its sloping sandstone top
  { const a = -8.4 * Math.PI / 180, at = (u: number, v: number): P2 => [333.1 + u * Math.cos(a) - v * Math.sin(a), 688.6 + u * Math.sin(a) + v * Math.cos(a)], ring = [at(-9, 4.4), at(-11.1, 3.2), at(-11.1, -3.2), at(-9, -4.4)];
    ring.slice(1).forEach((q, i) => { const p = ring[i], f = wall(p, q), h = opening(0.4, f.len - 0.4, 0.9, 3.9), tops = [[6.6, 4.8], [4.8, 4.8], [4.8, 6.6]][i]; cut(f, [[0, 0], [f.len, 0], [f.len, tops[1]], [0, tops[0]]], [h], C.brick, 0.18); pane(f, h, {frame: C.frame, glass: C.glass, depth: 0.16, lights: i === 1 ? 3 : 1, bar: 0.09}); });
    sheet([at(-9, 4.55), at(-11.22, 3.28), at(-11.22, -3.28), at(-9, -4.55)], (x, z) => { const u = (x - 333.1) * Math.cos(a) + (z - 688.6) * Math.sin(a); return 4.9 + (u + 11.1) / 2.1 * 1.8; }, C.band, undefined, 0.2); }
  link(LINK, 14.9, [[3, 4.7], [7.2, 9.3], [10.7, 12.5], [14, 15.8]]);
  deck(GARDEN, [0, 1, 2, 3, 4, 5, 11, 12, 13, 14, 15, 16], [], {7: 'doors', 17: 'doors', 20: 'doors', 21: 'doors'});

  // ==== Flats of white brick over the shops of Bijlmerplein: a dark edge along the pavement, windows in rows, round balconies in pairs
  const W = 'concrete', SHOP = 4.3, TOP = 15.3, line = 'dark';
  FLATS.forEach((p, i) => {
    const q = FLATS[(i + 1) % FLATS.length], f = wall(p, q), street = i >= 6, pitch = street ? 2.9 : 4, n = Math.floor(f.len / pitch), g = (f.len - n * pitch) / 2, holes: Hole[] = [];
    if (f.len > 5) for (let j = 0; j < n; j++) for (let k = 0; k < 4; k++) { const t = g + (j + 0.5) * pitch, y = 5.6 + k * 2.6, round = street && (f.len > 20 ? j % 6 === 3 : j === 1); if (y > (street ? 0 : 6.5)) holes.push(round ? opening(t - 1.2, t + 1.2, y - 0.75, y + 1.4) : opening(t - 0.7, t + 0.7, y, y + 1.4)); if (round && k) { const ring = Array.from({length: 5}, (_, s): P2 => [t - 1.9 * Math.cos(s * Math.PI / 4), 1.75 * Math.sin(s * Math.PI / 4)]); for (let s = 1; s < 5; s++) { const e = f.sub(ring[s - 1], ring[s]); solidBox(e, 0, e.len, y - 1, y + 0.05, -0.12, 0, C.band); } const pts = ring.map(([a, b]) => { const [x, z] = f.at(a, b), [ox, oz] = [f.a[0] - p[0], f.a[1] + p[1]]; return [x - ox, oz - z] as P2; }); sheet(pts, () => y - 0.85, C.band, []); } }
    const open = holes.filter(h => free(p, q, h)); const shops: Hole[] = street ? Array.from({length: Math.max(1, Math.floor(f.len / 5.6))}, (_, j) => { const w = f.len / Math.max(1, Math.floor(f.len / 5.6)); return opening(j * w + 0.55, (j + 1) * w - 0.55, 0.25, 3.7); }) : [];
    f.face(rect(0, f.len, SHOP, TOP), open.map(h => outline(h)), 0, W); cut(f, rect(0, f.len, 0, SHOP), shops, line, 0.4);
    open.forEach(h => simple(f, h, 'stone')); shops.forEach((h, j) => { pane(f, h, {frame: line, glass: C.glass, depth: 0.35, lights: 2, transoms: [], bar: 0.07});  });
    if (street) { solidBox(f, 0, f.len, SHOP - 0.45, SHOP + 0.25, 0, 1, line); solidBox(f, 0.1, f.len - 0.1, SHOP + 0.2, SHOP + 0.5, 0.1, 0.8, C.garden); }
  });
  flat(FLATS, TOP + 0.08, 0.35, 'stone', C.roof, [], 0.06);

  // ==== Frame Building: glass foot behind white columns, dark brick with a balcony to every second bay, and the white grid above it
  const FOOT = 9, DARK = 33.8, HEAD = 57, B = 'red', LV = 3.3;
  HOUSE.forEach((p, i) => {
    const q = HOUSE[(i + 1) % HOUSE.length], f = wall(p, q), n = Math.max(1, Math.round((f.len - 1) / 8)), w = (f.len - 1) / n, holes: Hole[] = [], seen = i !== 4 && i !== 5;
    for (let j = 0; j < n; j++) for (let k = 0; k < 7; k++) { const t = 0.5 + j * w, y = 10.1 + k * LV; holes.push(opening(t + 0.7, t + 2.9, y, y + 2.6)); if (w > 6 && seen) { holes.push(opening(t + 4, t + w - 0.6, y, y + 2.6)); if (seen) { f.box(t + 3.7, t + w - 0.2, y - 0.55, y + 0.45, 0, 1.6, B); f.box(t + 3.75, t + w - 0.25, y + 0.42, y + 0.95, 1.45, 1.53, C.glass); } } }
    const open = holes.filter(h => free(p, q, h)); f.face(rect(0, f.len, FOOT, DARK), open.map(h => outline(h)), 0, B); open.forEach(h => simple(f, h, line));
    const bays = Math.max(1, Math.round((f.len - 0.8) / 5.4)), bw = (f.len - 0.8) / bays, base = Array.from({length: bays}, (_, j) => opening(0.8 + j * bw, (j + 1) * bw, 0.3, FOOT - 1.2)); cut(f, rect(0, f.len, 0, FOOT), base, W, 0.4); base.forEach(h => pane(f, h, {frame: line, glass: C.glass, depth: 0.35, lights: seen ? 2 : 1, transoms: [], bar: 0.09}));
  });
  flat(HOUSE, DARK + 0.08, 0.3, line, C.roof, [], 0.05);
  const GRID: P2[] = [[461.2, 677.9], [498, 698.3], [489.2, 714], [452.6, 694.2]].map(([x, y]) => [x + 0.35 * (475 - x) / 22, y + 0.35 * (696 - y) / 18] as P2);
  GRID.forEach((p, i) => { const f = wall(p, GRID[(i + 1) % 4]), n = Math.round(f.len / 3.85), w = f.len / n, rows = 7, h = (HEAD - DARK - 0.3) / rows; f.patch(0, f.len, DARK, HEAD + 0.33, -0.45, C.glass); for (let j = 0; j <= n; j++) solidBox(f, Math.max(0, j * w - 0.3), Math.min(f.len, j * w + 0.3), DARK, HEAD, -0.5, 0, W); for (let k = 0; k <= rows; k++) solidBox(f, 0, f.len, DARK + k * h, DARK + k * h + 0.35, -0.5, 0.12, W); if (i < 2) for (let j = 0; j < n; j++) for (const [lo, hi] of [[DARK + 0.3, 45.4], [45.43, HEAD]]) f.patch((j + 0.5) * w - 0.35, (j + 0.5) * w + 0.35, lo, hi, -0.36, 'stone'); });
  flat(GRID, HEAD + 0.4, 0.4, W, C.roof, [], 0.05); { const [a, b, c, d] = GRID, m = (p: P2, q: P2, s: number): P2 => [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s], in2: P2[] = [m(m(a, b, 0.6), m(d, c, 0.6), 0.4), m(m(a, b, 0.72), m(d, c, 0.72), 0.4), m(m(a, b, 0.72), m(d, c, 0.72), 0.75), m(m(a, b, 0.6), m(d, c, 0.6), 0.75)]; in2.forEach((p, i) => { const f = wall(p, in2[(i + 1) % 4]); f.patch(0, f.len, HEAD, HEAD + 2.4, 0, 'stone'); }); flat(in2, HEAD + 2.5, 0.15, 'stone', C.roof); }
  strokeLetters(wall(HOUSE[2], HOUSE[3]), 'FRAME BUILDING', 6, FOOT - 0.95, 0.06, 0.6, C.band, 7, 0.09);
}
