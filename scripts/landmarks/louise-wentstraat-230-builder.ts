import type {BuildingTools} from './cultural-builders';
import {opening, rect, solidBox, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit, type P3} from './plain-hall-kit';
import source from './louise-wentstraat-230-footprints.json';

/**
 * Louise Wentstraat 230: a housing block of 1992 round a raised garden. Two long wings of grey-brown brick with dark stripes stand on the streets, a low row closes the south-west side, and
 * three towers with two low rows between them look over a terrace to the Singelgracht. Measured on panoramas laid flat (December 2024 on the streets, January 2021 from the water), the
 * national height scan and the air photo. The garden sides are seen from no street and are drawn as plain rows of windows.
 *
 * Axes: `v` runs north-east along Louise Wentstraat, `u` south-east to the canal. y = 0 is the pavement (NAP 1.2 m); the quay path lies half a metre lower.
 */
const C = {brick: 'brick', stripe: 'greyBrick', lintel: 'stone', plaster: 'pink', pale: 'concrete', dark: 'dark', glass: 'glass', white: 'white', yellow: 'ochre', metal: 'copper', roof: 'slate', door: 'bronze', iron: 'blue', milk: 'green'} as const;
/** Storeys of the towers: the first floor and the rise of each one after it. */
const F1 = 3.3, RISE = 2.72;

/** The ground falls to the quay: the walls the kit sinks 0.46 m go down to 0.9 m here. */
const quayFoot = (tools: BuildingTools): BuildingTools => ({...tools, add: ((g, ...rest) => {
  const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i) + 0.46) < 0.01) p.setY(i, -0.9);
  tools.add(g, ...rest);
}) as BuildingTools['add']});

export function buildLouiseWent230(_w: number, _d: number, tools: BuildingTools) {
  const {wall, cut, pane, flat, plain, tri} = hallKit(quayFoot(tools), source.anchorRD, [123433.141, 486522.518], 45.22, C.brick);
  /** Front, top and bottom of a long bar: what shows of a lintel, a course or a rail. */
  const strip = (f: Front, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: Parameters<Front['patch']>[5]) => { f.patch(t0, t1, y0, y1, o1, c); f.quad([t0, y1, o1], [t1, y1, o1], [t1, y1, o0], [t0, y1, o0], c); f.quad([t0, y0, o0], [t1, y0, o0], [t1, y0, o1], [t0, y0, o1], c); };
  /** The upright likewise: front and two sides. */
  const post = (f: Front, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: Parameters<Front['patch']>[5]) => { f.patch(t0, t1, y0, y1, o1, c); f.quad([t1, y0, o1], [t1, y0, o0], [t1, y1, o0], [t1, y1, o1], c); f.quad([t0, y0, o0], [t0, y0, o1], [t0, y1, o1], [t0, y1, o0], c); };
  /** A thin panel seen from both sides. */
  const shield = (f: Front, t0: number, t1: number, y0: number, y1: number, o: number, c: Parameters<Front['patch']>[5]) => { f.patch(t0, t1, y0, y1, o, c); f.quad([t1, y0, o - 0.01], [t0, y0, o - 0.01], [t0, y1, o - 0.01], [t1, y1, o - 0.01], c); };
  const light = (f: Front, h: Hole, n = 2, transoms: number[] = []) => { pane(f, h, {frame: C.white, glass: C.glass, depth: 0.13, lights: n, transoms, bar: 0.07, rail: false}); strip(f, h.t - h.w / 2 - 0.04, h.t + h.w / 2 + 0.04, h.y1 + 0.005, h.y1 + 0.12, 0, 0.05, C.lintel); };
  const stair = (f: Front, h: Hole, step = 0.98) => pane(f, h, {frame: C.dark, glass: C.glass, depth: 0.16, lights: 2, transoms: Array.from({length: Math.floor((h.y1 - h.y0 - 0.4) / step)}, (_, i) => h.y0 + (i + 1) * step), bar: 0.08});
  const leaf = (f: Front, h: Hole, c: string = C.door) => { f.face(rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1), [], -0.16, c as 'dark'); };
  /** A glass wall of small panes in an iron grid. */
  const lattice = (f: Front, t0: number, t1: number, y0: number, y1: number, nx: number, ny: number) => { const w = (t1 - t0) / nx, h = (y1 - y0) / ny, holes = Array.from({length: nx * ny}, (_, i) => opening(t0 + w * (i % nx) + 0.05, t0 + w * (i % nx + 1) - 0.05, y0 + h * Math.floor(i / nx) + 0.05, y0 + h * Math.floor(i / nx + 1) - 0.05)); f.wall(rect(t0, t1, y0, y1), holes, C.iron, 0, 0.06); holes.forEach(o => f.patch(o.t - o.w / 2, o.t + o.w / 2, o.y0, o.y1, -0.06, C.glass)); };
  /** Dark courses across a wall, left out where an opening is. */
  const stripes = (f: Front, t0: number, t1: number, ys: number[], holes: Hole[]) => { for (const y of ys) { let t = t0; for (const h of [...holes.filter(h => h.y0 < y + 0.12 && h.y1 + 0.16 > y - 0.05), {t: t1 + 0.05, w: 0, y0: 0, y1: 0}].sort((a, b) => a.t - b.t)) { const z = h.t - h.w / 2 - 0.05; if (z - t > 0.1) strip(f, t, z, y, y + 0.07, 0, 0.045, C.stripe); t = Math.max(t, h.t + h.w / 2 + 0.05); } } };
  const courses = [1.25, 1.72, 2.19, 2.66, 3.45, 3.9, 4.35, 4.8, 5.25];

  // ==== The two long wings on the streets
  const G: P2 = [1.2, 2.93], F: P2 = [3.9, 5.33], S: P2 = [6.65, 8.15], T: P2 = [9.27, 10.75], TOP = 11.9;
  interface Wing {up: P2[]; first: P2[]; ground: P2[]; stairs: P2[]; niches: P2[]; doors: P2[]}
  const wing = (f: Front, w: Wing, t0: number, t1: number, extra: Hole[] = []) => {
    const ups = w.up.flatMap(([a, z]) => [opening(a, z, ...S), opening(a, z, ...T)]), firsts = w.first.map(([a, z]) => opening(a, z, ...F)), grounds = w.ground.map(([a, z]) => opening(a, z, ...G)), stairs = w.stairs.map(([a, z]) => opening(a, z, 0.04, 10.9)), niches = w.niches.map(([a, z]) => opening(a, z, 6.55, 10.85)), doors = w.doors.map(([a, z]) => opening(a, z, 0.04, 1.85));
    const all = [...ups, ...firsts, ...grounds, ...stairs, ...niches, ...doors, ...extra]; cut(f, rect(t0, t1, 0, TOP), all);
    [...ups, ...grounds].forEach(h => light(f, h, h.w > 1.9 ? 3 : 2)); firsts.forEach(h => light(f, h, h.w > 2.6 ? 4 : 2)); doors.forEach(h => leaf(f, h));
    for (const h of stairs) { stair(f, h); solidBox(f, h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, 10.905, 11.05, 0.002, 0.06, C.lintel); f.face(rect(h.t - h.w / 2 + 0.1, h.t - 0.06, 0.1, 2.0), [], -0.09, C.door); }
    for (const h of niches) { f.rim(rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1), -0.95, -0.2, C.brick, true); pane(f, {...h, y1: h.y1}, {frame: C.dark, glass: C.glass, depth: 0.95, lights: h.w > 3 ? 8 : 4, transoms: [8.3, 9.25], bar: 0.08}); f.patch(h.t - h.w / 2 + 0.05, h.t + h.w / 2 - 0.05, 8.3, 9.25, -0.835, C.dark); solidBox(f, h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, 10.855, 11.0, 0.002, 0.08, C.lintel); solidBox(f, h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05, 6.45, 6.545, 0.002, 0.08, C.dark); }
    stripes(f, t0 + 0.02, t1 - 0.02, courses, all); let t = t0 + 0.02;
    for (const h of [...all.filter(h => h.y0 < 0.6), {t: t1, w: 0.04, y0: 0, y1: 0}].sort((a, b) => a.t - b.t)) { if (h.t - h.w / 2 - t > 0.1) f.slab(rect(t, h.t - h.w / 2 - 0.02, 0, 0.72), 0, 0.05, C.stripe); t = h.t + h.w / 2 + 0.02; }
    // the edge of the roof, and pipes from it
    solidBox(f, t0 - 0.02, t1 + 0.02, TOP - 0.02, TOP + 0.1, -0.3, 0.12, C.dark);
  };
  const NW = wall([0, 30.86], [0, -59.33]), E = 90.19, loggia = opening(88.25, 89.75, 1.2, 5.35);
  wing(NW, {
    up: [[3.75, 5.2], [5.9, 7.35], [11.9, 13.35], [15.1, 16.55], [17.3, 18.75], [23.35, 24.85], [25.65, 27.15], [34.25, 35.75], [36.45, 37.95], [42.5, 44], [49.9, 51.4], [56, 57.45], [58.25, 59.75], [66.95, 68.4], [69.05, 70.5], [75.2, 76.65], [77.35, 78.8], [80.5, 82], [85.7, 87.9]],
    first: [[3.75, 7.35], [9.8, 11.25], [11.9, 13.35], [15.1, 18.75], [23.35, 24.85], [26.3, 29.95], [31.5, 35.1], [36.45, 37.95], [42.5, 46.1], [47.8, 51.35], [56, 57.45], [58.95, 62.55], [64.15, 67.75], [69.05, 70.5], [75.2, 78.75], [80.5, 82], [82.65, 84.1], [85.7, 87.15]],
    ground: [[3.75, 5.25], [5.8, 7.35], [9.8, 11.25], [11.8, 13.35], [15.1, 16.65], [17.2, 18.75], [26.3, 27.9], [28.4, 29.95], [31.5, 33.05], [33.55, 35.1], [42.5, 44], [44.55, 46.1], [47.8, 49.35], [49.8, 51.35], [58.95, 60.4], [61, 62.55], [64.15, 65.75], [66.25, 67.75], [75.2, 76.75], [77.2, 78.75], [80.5, 82], [82.65, 84.1], [85.65, 87.25]],
    stairs: [[20.05, 22.15], [39.15, 41.3], [52.6, 54.8], [71.75, 73.95]], niches: [[8.75, 11.25], [28.55, 33], [44.75, 49.25], [61.05, 65.65], [82.75, 84.75]], doors: [[23.35, 24.4], [36.9, 37.95], [56, 57], [69.55, 70.55]],
  }, 2.12, E - 0.02, [loggia]);
  const NE = wall([45.75, 30.86], [0, 30.86]), NEL = 45.75, way = opening(2.35, 3.4, 0.04, 3), bay = opening(0.1, 1.35, 3.4, 10.85), garage = opening(6.35, 9.2, 0.04, 3), vents = [opening(4.25, 5.55, 0.04, 3), opening(9.95, 11.15, 0.04, 3), opening(13.1, 14.35, 0.04, 3)];
  const round: Hole = {t: 12.15, w: 1.2, y0: 1.55, y1: 2.75, rise: 0.6};
  wing(NE, {
    up: [[3.85, 5.3], [6.55, 8.8], [10.15, 11.6], [18.7, 20.2], [20.9, 22.4], [26.85, 28.35], [29.15, 30.6], [32.3, 33.75], [38.2, 39.7], [40.45, 41.9]],
    first: [[3.85, 5.3], [6.55, 8.8], [10.8, 14.35], [15.85, 19.5], [20.9, 22.4], [26.85, 30.5], [32.3, 33.75], [34.4, 35.85], [38.2, 41.85]],
    ground: [[15.85, 17.4], [17.95, 19.5], [26.85, 28.35], [29.0, 30.55], [32.3, 33.8], [34.35, 35.85], [38.2, 39.8], [40.4, 41.85]],
    stairs: [[23.5, 25.65]], niches: [[12.85, 16.95], [34.4, 36.35]], doors: [[21.35, 22.35]],
  }, 0, NEL - 2.12, [way, garage, ...vents, round, bay]);
  { // the glass bay wraps round the east corner, over a covered way in
    const e = wall([45.75, 26], [45.75, 30.86]), side = opening(2.1, 4.76, 3.4, 10.85), under = opening(1.4, 4.5, 0.04, 2.95), bars = [4.65, 5.9, 7.15, 8.4, 9.65]; cut(e, rect(0, e.len, 0, TOP), [side, under]); for (const [f, h, n] of [[NE, bay, 1], [e, side, 2]] as [Front, Hole, number][]) { pane(f, h, {frame: C.dark, glass: C.glass, depth: 0.08, lights: n, transoms: bars, bar: 0.09}); for (const y of [3.42, 5.92, 8.42]) solidBox(f, h.t - h.w / 2 + 0.05, h.t + h.w / 2 - 0.05, y + 0.06, y + 1.2, -0.075, -0.015, C.dark); }
    e.face(rect(1.4, 4.5, 0.04, 2.95), [], -0.2, C.dark); stripes(e, 0.05, e.len - 0.02, courses, [side, under]); solidBox(e, 0, e.len, TOP - 0.02, TOP + 0.1, -0.3, 0.12, C.dark);
  }
  leaf(NE, way, C.dark); for (const h of vents) { leaf(NE, h, C.door); for (let y = 2.1; y < 2.9; y += 0.16) NE.patch(h.t - h.w / 2 + 0.06, h.t + h.w / 2 - 0.06, y, y + 0.07, -0.11, C.iron); } NE.blind(round, C.dark, 0.16); for (let y = 1.75; y < 2.6; y += 0.18) NE.patch(11.75, 12.55, y, y + 0.08, -0.11, C.iron);
  leaf(NE, {...garage, y0: 2, t: garage.t}, C.dark); NE.patch(garage.t - garage.w / 2, garage.t + garage.w / 2, 0.04, 2, -0.16, C.milk); for (const y of [0.5, 0.95, 1.4, 1.85]) NE.patch(garage.t - garage.w / 2 + 0.05, garage.t + garage.w / 2 - 0.05, y, y + 0.05, -0.11, C.lintel);
  for (const t of [5.95, 9.6]) solidBox(NE, t - 0.05, t + 0.05, 0.1, 11.8, 0.005, 0.11, C.lintel); solidBox(NE, 3.0, 4.1, 3.12, 3.32, 0.005, 0.05, C.iron);
  // the glass corner under the overhanging top
  const corner: P2[] = [[2.12, 30.83], [1.11, 30.72], [0.2, 29.78], [0.03, 28.74]];
  for (let i = 0; i < 3; i++) { const f = wall(corner[i], corner[i + 1]), bars = [0.05, 2.3, 3.3, 4.3, 5.3, 6.3, 7.3, 8.3, 9.3, 10.1, 10.86]; for (const y of bars) strip(f, 0, f.len, y - 0.03, y + 0.03, -0.02, 0.05, C.iron); for (const t of [0.03, f.len - 0.03]) post(f, t - 0.03, t + 0.03, 0.02, 10.89, -0.02, 0.05, C.iron); if (i === 1) solidBox(f, 0.2, f.len - 0.2, 0.09, 2.2, 0.005, 0.045, C.door); const [p, q] = [corner[i], corner[i + 1]], ys = [0, ...bars.slice(1, -1), 10.9], at3 = (c: P2, y: number): P3 => [c[0], c[1], y]; for (let n = 0; n + 1 < ys.length; n++) { const a = at3(p, ys[n]), b = at3(q, ys[n]), c = at3(q, ys[n + 1]), d = at3(p, ys[n + 1]); tri([a, b, c], C.glass); tri([a, c, d], C.glass); tri([a, c, b], C.glass); tri([a, d, c], C.glass); } }
  plain([0, 30.86], [0, 28.72], 10.9, TOP); plain([2.14, 30.86], [0, 30.86], 10.9, TOP); for (const [p, q] of [[[0, 30.86], [0, 28.72]], [[2.14, 30.86], [0, 30.86]]] as [P2, P2][]) { const f = wall(p, q); solidBox(f, 0, f.len, TOP - 0.02, TOP + 0.1, -0.3, 0.12, C.dark); }
  tri([[0, 30.86, 10.9], [2.14, 30.86, 10.9], [0, 28.72, 10.9]], C.brick); tri([[2.14, 30.86, 10.9], [1.3, 29.4, 10.9], [0, 28.72, 10.9]], C.brick);
  // the light top storey, set back behind the roof edge
  const wingRing: P2[] = [[0, 30.86], [0, -59.33], [13.25, -59.33], [13.25, 18.2], [40.9, 18.2], [40.9, 26], [45.75, 26], [45.75, 30.86]], attic: P2[] = [[2, 28.9], [2, -55.9], [12, -57.4], [12, 20], [36, 20], [36, 28.9]], UP = 14.62;
  flat(wingRing, TOP - 0.05, 0.12, C.dark, C.roof, [0, 1, 2, 3, 4, 5, 6, 7], 0);
  attic.forEach((p, i) => { const f = wall(p, attic[(i + 1) % attic.length]), n = i === 1 || i === 4 ? 0 : Math.floor(f.len / 5), hs = Array.from({length: n}, (_, k) => { const t = f.len * (k + 0.5) / n; return opening(t - 1.1, t + 1.1, 12.1, 14.1); }); cut(f, rect(0, f.len, 0, UP - 0.08), hs, C.pale, 0.12); hs.forEach(h => pane(f, h, {frame: C.white, glass: C.glass, depth: 0.12, lights: 3, transoms: [], bar: 0.07, rail: false})); });
  flat(attic, UP, 0.14, C.pale, C.roof, [], 0.05);

  // ==== The pink end wall on the south-west
  const SW = wall([0, -59.33], [13.25, -59.33]), sw = {top: [[1.3, 3.5], [5.7, 7.05]], mid: [[1.3, 3.5], [5.7, 7.05]], low: [[5.7, 7.05], [8.5, 9.8], [11, 12.35]]} as Record<string, P2[]>, corner2 = opening(0.95, 3.5, 1.2, 5.35), entry = opening(5.9, 7.05, 0.04, 2.9), gate = opening(11.2, 12.25, 0.04, 1.9), kitchen = opening(8.5, 9.8, 1.5, 3);
  const pink = [...sw.top.map(([a, z]) => opening(a, z, 9.25, 10.6)), ...sw.mid.map(([a, z]) => opening(a, z, 6.6, 8)), ...sw.low.map(([a, z]) => opening(a, z, 4, 5.55)), kitchen];
  cut(SW, rect(0, 13.25, 0, TOP), [...pink, corner2, entry, gate], C.plaster); pink.forEach(h => light(SW, h, h.w > 2 ? 4 : 2)); leaf(SW, gate); pane(SW, entry, {frame: C.white, glass: C.glass, depth: 0.16, lights: 1, transoms: [2.1], bar: 0.09, rail: false}); solidBox(SW, 6.14, 6.82, 0.06, 2.02, -0.15, -0.05, C.door);
  for (const [a, z] of [[0.02, 5.86], [7.1, 11.16], [12.3, 13.2]]) SW.slab(rect(a, z, 0, 0.72), 0, 0.05, C.stripe); solidBox(SW, -0.02, 13.27, TOP - 0.02, TOP + 0.1, -0.3, 0.12, C.dark);
  const glassBack = (f: Front, h: Hole, depth: number) => { f.rim(rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1), -depth, -0.2, C.plaster, true); pane(f, h, {frame: C.white, glass: C.glass, depth, lights: h.w > 2 ? 4 : 2, transoms: [2.6, 3.6], bar: 0.09}); f.patch(h.t - h.w / 2 + 0.05, h.t + h.w / 2 - 0.05, 2.62, 3.58, -depth + 0.1, C.milk); };
  glassBack(SW, corner2, 0.75); glassBack(NW, loggia, 0.78);
  // a pointed glass bay leans out of it and rises over the roof
  const B = (t: number, o: number, y: number): P3 => [t, -59.33 - o, y];
  { const lo = 6.7, l = 9.75, r = 11.55, m = 10.9, tip = 15.1, side = (a: P3, b: P3, c: P3, d: P3, k: string) => { tri([a, b, c], k as 'dark'); tri([a, c, d], k as 'dark'); };
    tri([B(l, 0, lo + 0.5), B(r, 0, lo + 0.5), B(m, 1.05, lo)], C.iron);
    side(B(l, 0, 13.4), B(m, 1.05, tip), B(r, 0, 12.9), B(m, -1.6, 12), C.iron); side(B(r, 0, 12.9), B(r, 0, 11.8), B(m, -1.6, 11.8), B(m, -1.6, 12), C.iron); side(B(l, 0, 11.8), B(l, 0, 13.4), B(m, -1.6, 12), B(m, -1.6, 11.8), C.iron);
    for (const [p, q, y0, y1, z0, z1] of [[[l, 0], [m, 1.05], lo + 0.5, lo, 13.4, tip], [[m, 1.05], [r, 0], lo, lo + 0.5, tip, 12.9]] as [P2, P2, number, number, number, number][]) { const f = SW.sub(p, q), n = p[0] === l ? 3 : 2, bottom = (t: number) => y0 + (y1 - y0) * t / f.len, head = (t: number) => z0 + (z1 - z0) * t / f.len, panes = Array.from({length: n}, (_, i): P2[] => { const a = f.len * i / n + 0.04, z = f.len * (i + 1) / n - 0.04; return [[a, bottom(a) + 0.06], [z, bottom(z) + 0.06], [z, head(z) - 0.06], [a, head(a) - 0.06]]; });
      f.face([[0, y0], [f.len, y1], [f.len, z1], [0, z0]], panes, 0, C.iron); for (const r of panes) { f.face(r, [], -0.06, C.glass); f.rim(r, -0.06, 0, C.iron, true); for (const y of [8.6, 10.5, 12.4]) f.patch(r[0][0], r[1][0], y - 0.03, y + 0.03, -0.012, C.iron); } }
  }

  // ==== Low rows: a ground storey in front, two storeys set back over it behind a balcony rail
  interface Row {ground: P2[]; up: P2[]; loggias: P2[]; doors: P2[]; y0: number}
  const low = (p: P2, q: P2, back: number, r: Row) => {
    const f = wall(p, q), L = f.len, y = r.y0, gs = r.ground.map(([a, z]) => opening(a, z, y + 1.05, y + 2.85)), ds = r.doors.map(([a, z]) => opening(a, z, y + 0.04, y + 2.95)); cut(f, rect(0, L, 0, 4.15), [...gs, ...ds]); gs.forEach(h => light(f, h, 1)); ds.forEach(h => { pane(f, h, {frame: C.dark, glass: C.glass, depth: 0.3, lights: 3, transoms: [y + 2.1], bar: 0.09}); solidBox(f, h.t - 0.32, h.t + 0.32, y + 0.08, y + 2, -0.29, -0.19, C.door); });
    solidBox(f, 0, L, 4.13, 4.25, -0.2, 0.05, C.dark); solidBox(f, 0.3, L - 0.3, 4.25, 4.5, -0.12, -0.08, C.milk);
    const g = f.sub([0, -back], [L, -back]), hs = r.up.flatMap(([a, z]) => [opening(a, z, 4.35, 5.55), opening(a, z, 6.5, 8.0)]), os = r.loggias.flatMap(([a, z]) => [opening(a, z, 4.35, 5.55), opening(a, z, 6.4, 7.95)]);
    cut(g, rect(0, L, 4.05, 8.85), [...hs, ...os]); hs.forEach(h => light(g, h, 1)); os.forEach(h => { const deep = h.y0 > 6; if (deep) { g.rim(rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1), -0.9, -0.2, C.brick, true); solidBox(g, h.t - h.w / 2 + 0.02, h.t + h.w / 2 - 0.02, h.y0 + 0.45, h.y0 + 0.5, -0.14, -0.09, C.iron); for (let k = 0; k < 6; k++) { const t = h.t - h.w / 2 + 0.12 + k * (h.w - 0.24) / 5; solidBox(g, t - 0.015, t + 0.015, h.y0 + 0.01, h.y0 + 0.45, -0.13, -0.1, C.iron); } } pane(g, h, {frame: C.dark, glass: C.glass, depth: deep ? 0.9 : 0.13, lights: 2, transoms: [], bar: 0.08}); });
    return {f, g};
  };
  const YARD = 0.9, garden = (p: P2, q: P2, y1: number, floors: number, y0 = YARD) => { const f = wall(p, q), n = Math.max(1, Math.floor((f.len - 1) / 6.8)), hs = Array.from({length: floors}, (_, s) => Array.from({length: n}, (_, k) => { const t = f.len * (k + 0.5) / n, a = y0 + 0.9 + s * 2.75; return opening(t - 1, t + 1, a, a + 1.45); })).flat(); cut(f, rect(0, f.len, 0, y1), hs); hs.forEach(h => pane(f, h, {frame: C.white, glass: C.glass, depth: 0.13, lights: 2, transoms: [], bar: 0.07, rail: false})); return f; };
  low([15.49, -59.74], [37.74, -59.74], 1.85, {y0: 0.05, ground: [[0.75, 2], [2.5, 3.8], [4.1, 5.3], [8.8, 10.1], [10.6, 11.9], [12.4, 13.7], [14.3, 15.6], [16.8, 18.1], [18.6, 19.9], [20.4, 21.7]], doors: [[6, 8]], up: [[0.6, 1.6], [2.1, 3.2], [4.8, 5.9], [8.9, 9.9], [10.4, 11.5], [11.9, 13], [17.3, 18.4], [18.9, 19.9], [20.4, 21.4]], loggias: [[6.6, 8.1], [14.4, 16]]});
  for (const u of [15.49, 37.74]) { const s = u < 20 ? 1 : -1, p: P2 = [u, -57.89], q: P2 = [u, -59.74]; if (s > 0) plain(p, q, 0, 4.2); else plain(q, p, 0, 4.2); }
  const swBack: P2 = [37.74, -45.6]; plain([37.74, -57.89], swBack, 0, 8.85); garden(swBack, [15.49, -45.6], 8.85, 3); plain([15.49, -45.6], [15.49, -57.89], 0, 8.85); flat([[15.49, -57.89], [37.74, -57.89], swBack, [15.49, -45.6]], 8.95, 0.12, C.dark, C.roof, [], 0.05);
  // the glazed porches between the rows
  for (const [a, z, d] of [[13.25, 15.49, -56.95], [37.74, 40, -56.95]] as [number, number, number][]) { const f = wall([a + 0.02, d], [z - 0.02, d]), L = f.len; f.patch(0, L, 0, 0.35, 0, C.lintel); lattice(f, 0, L, 0.35, 4.75, 3, 4); solidBox(f, L / 2 - 0.3, L / 2 + 0.3, 0.45, 2.45, -0.055, -0.01, C.door); f.prism([[0, 4.75], [f.len, 4.75], [f.len / 2, 5.75]], -1.6, 0, C.roof); plain([z - 0.02, d + 1.6], [a + 0.02, d + 1.6], 0, 4.8, C.brick); for (let i = 0; i < 3; i++) solidBox(f, 0.1, f.len - 0.1, -0.2, 0.32 - i * 0.12, i * 0.3 + 0.001, i * 0.3 + 0.3, C.lintel); }

  // ==== The low rows on the canal
  const canalRow = (v0: number, v1: number, x: number) => {
    const s = (a: P2[]) => a.map(([p, q]): P2 => [p + x, q + x]);
    low([54.97, v0], [54.97, v1], 1.75, {y0: 0, ground: s([[3.15, 4.3], [4.9, 6.1], [6.6, 7.8], [11.2, 12.5], [12.95, 14.25], [14.65, 15.8]]), doors: s([[8.5, 10.5]]), up: s([[3.65, 4.8], [5.25, 6.4], [6.85, 8.05], [11.2, 12.35], [12.75, 13.95], [14.35, 15.55]]), loggias: s([[8.65, 10.5]])});
    plain([53.22, v0], [54.97, v0], 0, 4.2); plain([54.97, v1], [53.22, v1], 0, 4.2); plain([41, v0], [53.22, v0], 0, 8.85); plain([53.22, v1], [41, v1], 0, 8.85); garden([41, v1], [41, v0], 8.85, 3); flat([[41, v0], [53.22, v0], [53.22, v1], [41, v1]], 8.95, 0.12, C.dark, C.roof, [], 0.05);
  };
  canalRow(-42.6, -28.4, -2.4); canalRow(-6.9, 8.6, -1.6);
  // lower links to the middle tower
  for (const [a, z] of [[-28.38, -26.22], [-9.09, -6.92]]) { const f = wall([54.16, a], [54.16, z]), hs = [opening(0.3, 0.65, 4.2, 5.7), opening(1.45, 1.8, 4.2, 5.7), opening(0.3, 0.65, 1.2, 2.9), opening(1.45, 1.8, 1.2, 2.9)]; cut(f, rect(0, f.len, 0, 6.3), hs); hs.forEach(h => light(f, h, 1)); plain([42, z], [42, a], 0, 6.3); flat([[42, a], [54.16, a], [54.16, z], [42, z]], 6.35, 0.12, C.dark, C.roof, [1, 3], 0); solidBox(f, 0.05, f.len - 0.05, 6.35, 6.95, -0.14, -0.1, C.milk); }

  // ==== South tower: four like faces with a white niche, balconies in the corners
  const cu = 48.3, cv = -52.9, A = 6.75, D = 8.35, floors = [0.95, 3.65, 6.35, 9.1, 11.8, 14.5, 17.2], CORNICE = 20.35, HEAD = 23.1;
  const turn = (k: number, x: number, o: number): P2 => ([[cu + x, cv - D - o], [cu + D + o, cv + x], [cu - x, cv + D + o], [cu - D - o, cv - x]] as P2[])[k];
  for (let k = 0; k < 4; k++) {
    const f = wall(turn(k, -A, 0), turn(k, A, 0)), m = A, pairs = floors.flatMap(y => [-5.45, -4.45, 3.75, 4.7].filter(x => k !== 3 || y > 5.9 || x < 0).map(x => opening(m + x, m + x + 0.74, y + (y < 1 ? 0.75 : 0.55), y + 2.3))), tops = [opening(m - 0.9, m - 0.15, 20.95, 22.3), opening(m + 0.2, m + 0.95, 20.95, 22.3)], niche = opening(m - 2.4, m + 2.4, 0.02, 16.85), box = opening(m - 1.15, m + 1.2, 17.05, 19.5);
    const edge: P2[] = [[0, 0], [2 * A, 0], [2 * A, CORNICE], [m + 3.85, CORNICE], [m + 3.85, HEAD], [m - 3.85, HEAD], [m - 3.85, CORNICE], [0, CORNICE]];
    cut(f, edge, [...pairs, ...tops, niche, box]); [...pairs, ...tops].forEach(h => light(f, h, 1, h.y1 - h.y0 > 1.5 ? [h.y0 + 0.95] : [])); if (k < 2) stripes(f, 0.02, 2 * A - 0.02, [1.25, 3.35, 3.8, 5.4, 5.9, 6.4], [...pairs, niche]);
    // the yellow frame over the niche
    f.rim(rect(m - 1.15, m + 1.2, 17.05, 19.5), -0.8, -0.2, C.brick, true); pane(f, box, {frame: C.iron, glass: C.glass, depth: 0.8, lights: 3, transoms: [18.11], bar: 0.22}); for (const [a, z, b, t] of [[-1.15, -1.03, 17.06, 19.49], [1.08, 1.2, 17.06, 19.49], [-0.03, 0.07, 17.06, 19.49], [-1.03, 1.08, 17.06, 17.18], [-1.03, 1.08, 19.37, 19.49], [-1.03, 1.08, 18.05, 18.17]]) solidBox(f, m + a, m + z, b, t, -0.1, 0.03, C.yellow); solidBox(f, m - 2.45, m + 2.45, 16.7, 16.95, -0.6, 0.07, C.yellow);
    // the niche itself
    const N = 0.86, w = f.sub([m - 2.4, -N], [m + 2.4, -N]), small = floors.slice(0, 6).flatMap((y, i) => i === 5 ? [0.12, 1.3, 2.75, 3.98].map(x => opening(x, x + 0.6, 14.5, 16.1)) : [0.12, 4.05].map(x => i ? opening(x, x + 0.6, y + 1.3, y + 2) : opening(x, x + 0.6, y + 0.3, y + 1.9))), wide = [opening(1.35, 3.45, 1.0, 2.75), opening(1.35, 3.45, 3.85, 5.5)];
    f.rim(rect(m - 2.4, m + 2.4, 0.02, 16.85), -N, -0.2, C.pale, true, (p, q) => p[1] === q[1] && p[1] < 1); cut(w, rect(0, 4.8, 0, 16.85), [...small, ...wide], C.pale, 0.12); [...small, ...wide].forEach(h => pane(w, h, {frame: C.white, glass: C.glass, depth: 0.12, lights: h.w > 1 ? 3 : 1, transoms: [], bar: 0.07, rail: false}));
    if (k === 1) {
      // a round balcony stack on one pole
      const R = 1.3, c = 2.4, pts = Array.from({length: 11}, (_, i): P2 => { const a = Math.PI * i / 10; return [c - R * Math.cos(a), 0.12 + R * Math.sin(a) * 1.15]; }), disk = (y0: number, y1: number, col: string) => { for (let i = 0; i < 10; i++) w.sub(pts[i], pts[i + 1]).patch(0, Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]), y0, y1, 0, col as 'dark'); const top = (y: number, up: boolean) => w.tris(pts.slice(1).flatMap((q, i): P3[] => { const p = pts[i], a: P3 = [c, y, 0.12]; return up ? [a, [p[0], y, p[1]], [q[0], y, q[1]]] : [a, [q[0], y, q[1]], [p[0], y, p[1]]]; }), col as 'dark'); top(y1, true); top(y0, false); w.patch(c - R, c + R, y0, y1, 0.12, col as 'dark'); };
      disk(5.85, 6.1, C.lintel); disk(8.65, 8.8, C.lintel); disk(11.35, 11.5, C.lintel); disk(13.0, 13.12, C.lintel);
      const skin = (y0: number, y1: number, col: string, bars: number[]) => { for (let i = 0; i < 10; i++) { const s = w.sub(pts[i], pts[i + 1]), l = s.len; s.prism(rect(0.0, l, y0, y1), -0.05, -0.01, col as 'dark'); solidBox(s, -0.025, 0.025, y0, y1, -0.03, 0.03, C.dark); for (const y of bars) solidBox(s, 0, l, y - 0.03, y + 0.03, -0.03, 0.03, C.dark); } };
      skin(6.1, 6.95, C.milk, [6.95]); skin(6.95, 8.65, C.glass, [7.8]); skin(8.8, 9.6, C.milk, [9.6]); skin(9.6, 11.35, C.glass, []); skin(13.12, 14.2, C.milk, [14.2]);
      for (const i of [1, 9]) { const [t, o] = pts[i]; solidBox(w, t - 0.05, t + 0.05, 11.5, 13, o - 0.12, o - 0.02, C.white); } solidBox(w, c - 0.09, c + 0.09, 0, 5.85, 0.6, 0.78, C.white);
    } else {
      // a glazed bay in two pieces
      for (const [y0, y1] of [[2.6, 6.4], [7.2, 14.1]]) { const b = w.sub([1.25, 0.8], [3.55, 0.8]), h = opening(0.03, 2.27, y0 + 0.05, y1 - 0.05), bars: number[] = []; for (let y = y0 + 0.9; y < y1 - 0.4; y += 0.9) bars.push(y); b.wall(rect(0, 2.3, y0, y1), [h], C.iron, 0, 0.08); pane(b, h, {frame: C.dark, glass: C.glass, depth: 0.08, lights: 3, transoms: bars, bar: 0.06}); for (const [p, q] of [[[1.25, 0], [1.25, 0.8]], [[3.55, 0.8], [3.55, 0]]] as [P2, P2][]) { const s = w.sub(p, q); const o = opening(0.06, 0.74, y0 + 0.05, y1 - 0.05); s.wall(rect(0, 0.8, y0, y1), [o], C.iron, 0, 0.08); pane(s, o, {frame: C.dark, glass: C.glass, depth: 0.08, lights: 1, transoms: bars, bar: 0.05}); } for (const [y, up] of [[y0, false], [y1, true]] as [number, boolean][]) { const q: P3[] = [[1.25, y, 0], [1.25, y, 0.8], [3.55, y, 0.8], [3.55, y, 0]]; w.tris(up ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]], C.iron); } }
    }
    // the white triangle on top, and the wall's own thickness above the roof
    f.prism([[m - 3.85, HEAD + 0.005], [m + 3.85, HEAD + 0.005], [m + 3.95, HEAD + 0.25], [m - 3.95, HEAD + 0.25]], -0.3, 0.12, C.white); for (const s of [-1, 1]) { const q: P2[] = [[m + s * 3.9, HEAD + 0.25], [m, 25.45], [m, 25.75], [m + s * 4.2, HEAD + 0.25]]; f.prism(s > 0 ? q.slice().reverse() : q, -0.28, 0.02, C.white); }
    const back = f.sub([m + 3.85, -0.3], [m - 3.85, -0.3]); back.patch(0, 7.7, CORNICE - 0.3, HEAD, 0, C.brick); for (const s of [-1, 1]) { const p: P2 = [m + s * 3.85, 0], q: P2 = [m + s * 3.85, -0.3], e = s > 0 ? f.sub(p, q) : f.sub(q, p); e.patch(0, 0.3, CORNICE, HEAD, 0, C.brick); }
    // the corner: two short walls behind, a balcony to each storey
    const c0 = turn(k, A, 0), c1 = turn(k, A, -(D - A)), g1 = wall(c0, c1), g2 = wall(c1, turn((k + 1) % 4, -A, 0)), dr = floors.slice(1).map(y => opening(0.3, 1.3, y + 0.05, y + 2.15));
    cut(g1, rect(0, g1.len, 0, CORNICE), dr); dr.forEach(h => pane(g1, h, {frame: C.white, glass: C.glass, depth: 0.13, lights: 1, transoms: [], bar: 0.08})); g2.patch(0, g2.len, 0, CORNICE, 0, C.brick);
    const X = D + 0.1; for (const y of floors.slice(1)) { const o0 = turn(k, A + 0.02, X - D), o1 = turn(k, X, X - D), o2 = turn((k + 1) % 4, -A - 0.02, X - D), a = wall(o0, o1), b = wall(o1, o2); solidBox(a, 0, a.len, y - 0.22, y, -(X - A) + 0.02, 0, C.lintel); for (const r of [a, b]) { shield(r, 0.05, r.len - 0.05, y + 0.08, y + 0.98, -0.04, C.milk); strip(r, 0, r.len, y + 0.98, y + 1.05, -0.08, 0, C.iron); for (const t of [0.03]) post(r, t - 0.03, t + 0.03, y, y + 0.98, -0.08, 0, C.iron); } }
  }
  const oct = [0, 1, 2, 3].flatMap((k): P2[] => [turn(k, -A, 0), turn(k, A, 0), turn(k, A, -(D - A))]); flat(oct, CORNICE + 0.03, 0.14, C.lintel, C.roof, [], 0.07);
  // the light storey inside it
  { const a = 5.0, b = 7.2, cross = [0, 1, 2, 3].flatMap((k): P2[] => [turn(k, -a, b - D), turn(k, a, b - D), turn(k, a, a - D)]); cross.forEach((p, i) => { const f = wall(p, cross[(i + 1) % 12]), hs = i % 3 ? [opening(0.4, f.len - 0.4, CORNICE + 0.7, CORNICE + 1.7)] : []; cut(f, rect(0, f.len, 0, 22.32), hs, C.pale, 0.1); hs.forEach(h => pane(f, h, {frame: C.white, glass: C.glass, depth: 0.1, lights: 2, transoms: [], bar: 0.07, rail: false})); }); flat(cross, 22.4, 0.14, C.lintel, C.roof, [], 0.05); }

  // ==== Middle tower: brick sides, a white steel frame of balconies on the canal, a barrel roof
  const V0 = -26.21, V1 = -9.11, MID = (V0 + V1) / 2, FACE = 53.22, OUT = 56.4, EAVE = 21.4, SILL = 19.6;
  for (const [p, q] of [[[41, V0], [FACE, V0]], [[FACE, V1], [41, V1]]] as [P2, P2][]) {
    const f = wall(p, q), x = p[0] < 50 ? (t: number) => t : (t: number) => f.len - t, hs = Array.from({length: 7}, (_, i) => i).flatMap(i => [4.1, 6.9].map(t => opening(x(t) - 0.35, x(t) + 0.35, 1.1 + i * RISE, 3.0 + i * RISE))), edge: P2[] = p[0] < 50 ? [[0, 0], [f.len, 0], [f.len, EAVE], [2, EAVE], [2, SILL + 0.3], [0, SILL + 0.3]] : [[0, 0], [f.len, 0], [f.len, SILL + 0.3], [f.len - 2, SILL + 0.3], [f.len - 2, EAVE], [0, EAVE]];
    cut(f, edge, hs); hs.forEach(h => light(f, h, 1, [h.y0 + 1.1])); solidBox(f, x(5.5) - 0.06, x(5.5) + 0.06, 0.2, 21, 0.005, 0.1, C.white); solidBox(f, 0.02, f.len - 0.02, 14.15, 14.27, 0, 0.05, C.lintel);
  }
  { const f = wall([41, V1], [41, V0]), L = f.len, hs = [0, 1, 2, 3, 4, 5, 6].flatMap(i => [1.4, 4.2, 11.6, 14.4].map(t => opening(t, t + 1.5, 1.4 + i * RISE, 2.95 + i * RISE))); cut(f, rect(0, L, 0, SILL + 0.3), hs); hs.forEach(h => light(f, h, 2));
    const s: P2[] = [[38.4, -16.4], [38.4, -18.9], [41.02, -18.9], [41.02, -16.4]]; const g = plain(s[0], s[1], 0, 23.2); g.patch(0.5, 2, 1.5, 22, 0.05, C.glass); for (let y = 1.5; y < 22.1; y += 1.7) solidBox(g, 0.45, 2.05, y - 0.05, y + 0.05, 0, 0.1, C.white); plain(s[1], [43.02, -18.9], 0, 23.2); plain([43.02, -16.4], s[0], 0, 23.2); plain([43.02, -18.9], [43.02, -16.4], 0, 23.2); flat([s[0], s[1], [43.02, -18.9], [43.02, -16.4]], 23.3, 0.14, C.white, C.roof, [2], 0.05);
    for (const [a, z] of [[-16.4, V1], [V0, -18.9]] as P2[]) flat([[41, z], [41, a], [43, a], [43, z]], SILL + 0.35, 0.14, C.lintel, C.roof, [1, 2, 3], 0.06); }
  // the barrel
  const half = 7.6, drop = 4.6, R = (half * half + drop * drop) / (2 * drop), cy = 26 - R, a0 = Math.asin(half / R), arch = Array.from({length: 17}, (_, i): P2 => { const a = -a0 + 2 * a0 * i / 16; return [MID + R * Math.sin(a), cy + R * Math.cos(a)]; });
  const barrel = arch.slice(1).map((q, i) => [arch[i], q] as [P2, P2]), G0 = 42.9, G1 = FACE + 0.9, low2 = ([v, y]: P2): P2 => [v - (v - MID) / R * 0.12, y - (y - cy) / R * 0.12], quad = (a: P3, b: P3, c: P3, d: P3, k: Parameters<typeof tri>[1]) => { tri([a, b, c], k); tri([a, c, d], k); };
  for (const [p, q] of barrel) { const [i, j] = [low2(p), low2(q)]; quad([G0, ...p], [G1, ...p], [G1, ...q], [G0, ...q], C.metal); quad([G0, ...i], [G0, ...j], [G1, ...j], [G1, ...i], C.pale); quad([G1, ...p], [G1, ...i], [G1, ...j], [G1, ...q], C.metal); quad([G0, ...p], [G0, ...q], [G0, ...j], [G0, ...i], C.metal); }
  { const p = arch[0], q = arch[arch.length - 1], i = low2(p), j = low2(q); quad([G0, ...p], [G0, ...i], [G1, ...i], [G1, ...p], C.metal); quad([G0, ...q], [G1, ...q], [G1, ...j], [G0, ...j], C.metal); }
  for (const [a, z, s] of [[V0, MID - half, 0], [MID + half, V1, 1]] as [number, number, number][]) flat([[43, a], [FACE, a], [FACE, z], [43, z]], EAVE + 0.03, 0.14, C.lintel, C.roof, s ? [0] : [2], 0.06);
  { const f = wall([FACE, V0], [FACE, V1]), L = f.len, ring = arch.map(([v, y]): P2 => [v - V0, y - 0.1]);
    const hs = [0, 1, 2, 3, 4, 5].flatMap(i => [0, 1, 2, 3, 4, 5].map(c => opening(0.35 + c * L / 6, 2.45 + c * L / 6, F1 + 0.1 + i * RISE, F1 + 2.2 + i * RISE))), ground = [opening(0.4, 2.6, 0.1, 2.7), opening(3, 5, 0.1, 2.7), opening(12.2, 14.2, 0.1, 2.7), opening(14.6, 16.8, 0.1, 2.7)]; cut(f, rect(0, L, 0, SILL), [...hs, ...ground], C.pale, 0.12); [...hs, ...ground].forEach(h => pane(f, h, {frame: C.white, glass: C.glass, depth: 0.12, lights: 2, transoms: [], bar: 0.08}));
    const front: P2[] = [[0, SILL], [L, SILL], [L, EAVE], ...ring.slice().reverse(), [0, EAVE]], gl = [opening(3.4, 5.5, 19.7, 23.4), opening(5.8, 8.4, 19.7, 25), opening(8.7, 11.3, 19.7, 25), opening(11.6, 13.7, 19.7, 23.4)]; cut(f, front, gl, C.pale, 0.12); gl.forEach(h => pane(f, h, {frame: C.white, glass: C.glass, depth: 0.12, lights: 3, transoms: [22.2], bar: 0.09}));
    // the hoop at the front of the barrel
    for (const [p, q] of barrel) { const n = (r: P2): P2 => [(r[0] - MID) / R, (r[1] - cy) / R], [m, k] = [n(p), n(q)]; f.prism(([[p[0] - V0, p[1]], [p[0] - V0 - m[0] * 0.35, p[1] - m[1] * 0.35], [q[0] - V0 - k[0] * 0.35, q[1] - k[1] * 0.35], [q[0] - V0, q[1]]] as P2[]).map(([t, y]): P2 => [t, y + 0.06]), 0.88, 1.05, C.white); }
    const b = wall([43, V1], [43, V0]); b.face([[0, SILL], [L, SILL], [L, EAVE], ...arch.map(([v, y]): P2 => [V1 - v, y]), [0, EAVE]].map(p => p as P2), [], 0, C.brick);
  }
  { // the frame
    const g = wall([OUT, V0 + 0.1], [OUT, V1 - 0.1]), L = g.len, cell = L / 6, deep = OUT - FACE, up = [F1, ...[1, 2, 3, 4, 5, 6].map(i => F1 + i * RISE)], pattern = ['GOOGOG', 'GOGOGO', 'OGOGOG', 'GOGOOG', 'GOGOOG', 'GOOGOG'].reverse();
    for (const i of [0, 2, 4, 6]) solidBox(g, i * cell - 0.11, i * cell + 0.11, -0.4, SILL + 0.1, -0.12, 0.1, C.white);
    for (const y of up) { solidBox(g, 0, L, y - 0.24, y, -deep + 0.01, -0.02, C.lintel); solidBox(g, -0.05, L + 0.05, y - 0.26, y + 0.02, -0.02, 0.11, C.white); }
    pattern.forEach((row, i) => [...row].forEach((k, c) => { const y = up[i], a = c * cell + 0.14, z = (c + 1) * cell - 0.1;
      if (k === 'G') { const f = g, h = opening(a, z, y + 0.03, y + RISE - 0.28); f.wall(rect(a - 0.005, z + 0.005, y + 0.025, y + RISE - 0.27), [{...h, w: h.w - 0.08, y0: h.y0 + 0.05, y1: h.y1 - 0.05}], C.iron, -0.14, 0.08); pane(f.sub([0, -0.14], [L, -0.14]), {...h, w: h.w - 0.08, y0: h.y0 + 0.05, y1: h.y1 - 0.05}, {frame: C.dark, glass: C.glass, depth: 0.08, lights: 3, transoms: [y + 1.0], bar: 0.06}); solidBox(f, a + 0.05, z - 0.05, y + 0.08, y + 0.95, -0.125, -0.11, C.milk); for (const t of [a, z]) { const s = t === a ? g.sub([t, -1.6], [t, -0.15]) : g.sub([t, -0.15], [t, -1.6]); shield(s, t === a ? 0 : 0.1, t === a ? 1.35 : 1.45, y + 0.01, y + RISE - 0.26, -0.02, C.milk); } }
      else { shield(g, a, z, y + 0.12, y + 0.95, -0.1, C.milk); solidBox(g, a - 0.03, z + 0.03, y + 0.95, y + 1.01, -0.14, -0.06, C.iron); } }));
    // crossed bracing over every other storey
    for (const i of [1, 3, 5]) for (const c of [0, 1, 2]) for (const s of [-1, 1]) { const m = (2 * c + 1) * cell, p: P2 = [m, up[i] + 0.05], q: P2 = [m + s * (cell - 0.12), up[i + 1] - 0.3], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n: P2 = [-(q[1] - p[1]) / l * 0.04, (q[0] - p[0]) / l * 0.04], r: P2[] = [[p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]]; g.prism(r, -0.02, 0.05, C.white); }
    solidBox(g, 0.2, L - 0.2, SILL + 0.12, SILL + 0.95, -0.2, -0.16, C.milk); solidBox(g, 0.15, L - 0.15, SILL + 0.95, SILL + 1.02, -0.22, -0.14, C.iron); for (const [t, s] of [[0.2, 1], [L - 0.2, -1]]) { const f = s > 0 ? g.sub([t, -deep + 0.05], [t, -0.2]) : g.sub([t, -0.2], [t, -deep + 0.05]); solidBox(f, 0, f.len, SILL, SILL + 1, -0.06, 0, C.milk); }
    // the glazed entrance under it, at the level of the quay
    const e = g.sub([2 * cell + 0.1, -0.5], [4 * cell - 0.1, -0.5]), h = opening(0.08, e.len - 0.08, -0.4, 2.95); e.wall(rect(0, e.len, -0.5, 3.04), [h], C.iron, 0, 0.1); pane(e, h, {frame: C.dark, glass: C.glass, depth: 0.1, lights: 5, transoms: [1.8], bar: 0.09}); solidBox(e, 1.7, 3.9, 0.1, 1.3, -0.03, 0.03, C.lintel);
    for (const t of [0, 1]) { const s = t ? e.sub([e.len, 0], [e.len, -2.6]) : e.sub([0, -2.6], [0, 0]); s.patch(0, 2.6, -0.5, 3.04, 0, C.brick); }
  }

  // ==== North tower: brick with dark glazed corners under a wide low roof
  const T0 = 9.13, T1 = 25.95, U0 = 40.9, U1 = 56.68, tu = (U0 + U1) / 2, tv = (T0 + T1) / 2, box: P2[] = [[U0, T0], [U1, T0], [U1, T1], [U0, T1]], SHOULDER = 20.85, HI = 22.35;
  box.forEach((p, k) => {
    const f = wall(p, box[(k + 1) % 4]), L = f.len, wide = k % 2 ? 3.4 : 2.6, dark = [0, 1, 2, 3, 4, 5, 6].flatMap(i => [opening(0.12, wide, 1.5 + (i - 0.05) * RISE, 3.45 + i * RISE), opening(L - wide, L - 0.12, 1.5 + (i - 0.05) * RISE, 3.45 + i * RISE)]).filter(h => k !== 2 || h.t > 6 || h.y0 > 12);
    const mids: Hole[] = [], tall: Hole[] = [], c = L / 2;
    if (k === 1) for (let i = 0; i < 7; i++) { const y = 0.95 + i * RISE; mids.push(opening(c - 1.6, c - 0.05, y + 0.95, y + 2.15), opening(c + 0.05, c + 1.6, y + 0.95, y + 2.15)); tall.push(opening(c - 3.75, c - 2.9, y + 0.1, y + 2.2), opening(c + 2.9, c + 3.75, y + 0.1, y + 2.2)); }
    else for (let i = 0; i < 7; i++) { const y = 0.95 + i * RISE, m = k === 0 ? (t: number) => L - t : (t: number) => t; if (k === 3) { mids.push(opening(c - 2.6, c - 1, y + 0.8, y + 2.2), opening(c + 1, c + 2.6, y + 0.8, y + 2.2)); continue; } const small = m(9.2), door = m(4), glass = m(7.25); if (k === 2 && y < 12 && y > 0) { tall.push(opening(door - 0.4, door + 0.4, y + 0.1, y + 2.2)); if (glass < 9) dark.push(opening(glass - 1, glass + 1, y + 0.3, y + 2.4)); continue; } mids.push(opening(small - 0.35, small + 0.35, y + 1.3, y + 1.95)); tall.push(opening(door - 0.4, door + 0.4, y + 0.1, y + 2.2)); dark.push(opening(glass - 1, glass + 1, y + 0.3, y + 2.4)); }
    const heads = [c - 1.55, c - 0.25, c + 1.05].map(t => opening(t, t + 0.62, 21.4, 21.98)), wins = k === 1 ? [opening(c - 1.55, c - 0.35, 21.05, 22.05), opening(c + 0.2, c + 1.4, 21.05, 22.05)] : heads, s = k % 2 ? 2.8 : 2.2;
    if (k === 0 || k === 3) for (const list of [dark, mids, tall]) for (let i = list.length - 1; i >= 0; i--) if (k === 0 ? list[i].y0 < 9 && list[i].t < 12.6 : list[i].y0 < 3 && list[i].t > L - 4) list.splice(i, 1);
    cut(f, [[0, 0], [L, 0], [L, SHOULDER], [L - s, SHOULDER], [L - s, HI], [s, HI], [s, SHOULDER], [0, SHOULDER]], [...dark, ...mids, ...tall, ...wins]);
    [...mids, ...wins].forEach(h => light(f, h, h.w > 1 ? 2 : 1)); tall.forEach(h => { light(f, h, 1); f.patch(h.t - h.w / 2 + 0.07, h.t + h.w / 2 - 0.07, h.y0 + 0.07, h.y0 + 0.6, -0.02, C.white); });
    for (const h of dark) { pane(f, h, {frame: C.dark, glass: C.glass, depth: 0.12, lights: 4, transoms: [h.y0 + 0.62], bar: 0.07}); solidBox(f, h.t - h.w / 2 + 0.05, h.t + h.w / 2 - 0.05, h.y0 + 0.06, h.y0 + 0.6, -0.11, -0.03, C.dark); solidBox(f, h.t - h.w / 2 - 0.06, h.t + h.w / 2 + 0.06, h.y1 + 0.005, h.y1 + 0.26, 0.002, 0.12, C.lintel); }
    solidBox(f, s, L - s, SHOULDER - 0.06, SHOULDER + 0.06, 0, 0.06, C.lintel); if (k === 1) for (const y of mids.filter((_, i) => i % 2 === 0)) f.slab(rect(c - 1.6, c + 1.6, y.y0 - 0.85, y.y0 - 0.06), 0, 0.045, C.white);
    // balconies hung out of the wall
    const hang = (t: number, y: number) => { const w = 1.65, o = 1.55; solidBox(f, t - w / 2, t + w / 2, y - 0.2, y, -0.02, o, C.lintel); shield(f, t - w / 2, t + w / 2, y + 0.1, y + 1, o - 0.03, C.milk); solidBox(f, t - w / 2 - 0.03, t + w / 2 + 0.03, y + 1, y + 1.05, o - 0.07, o + 0.02, C.iron); for (const d of [-1, 1]) { const r = d < 0 ? f.sub([t - w / 2, 0], [t - w / 2, o]) : f.sub([t + w / 2, o], [t + w / 2, 0]); shield(r, 0.02, o - 0.06, y + 0.1, y + 1, -0.03, C.milk); solidBox(r, 0, o - 0.08, y + 1, y + 1.05, -0.07, 0.01, C.iron); solidBox(f, t + d * (w / 2 - 0.05) - 0.03, t + d * (w / 2 - 0.05) + 0.03, y, y + 0.1, o - 0.08, o - 0.02, C.iron); } };
    if (k === 1) { for (const i of [6, 4, 2]) hang(c - 0.8, 0.95 + i * RISE); for (const i of [1, 2, 3]) for (const t of [-3.35, 3.35]) hang(c + t, 0.95 + i * RISE); } else if (k !== 3) for (const i of [6, 5, 4]) hang(k === 0 ? L - 4.4 : 4.4, 0.95 + i * RISE);
  });
  { const f = 0.45, hu = tu - U0 + f, hv = tv - T0 + f, nu = hu - 2.5, nv = hv - 3.1, E0 = HI + 0.42, P = (a: number, b: number, y: number): P3 => [tu + a, tv + b, y], top = P(0, 0, 25.4), ring: [number, number, number][] = [[hu, 0, E0 + 0.25], [hu, nv, E0], [nu, nv, E0 + 0.35], [nu, hv, E0], [0, hv, E0 + 0.25], [-nu, hv, E0], [-nu, nv, E0 + 0.35], [-hu, nv, E0], [-hu, 0, E0 + 0.25], [-hu, -nv, E0], [-nu, -nv, E0 + 0.35], [-nu, -hv, E0], [0, -hv, E0 + 0.25], [nu, -hv, E0], [nu, -nv, E0 + 0.35], [hu, -nv, E0]];
    const N = [2, 6, 10, 14]; for (const n of N) { const g = (i: number) => P(...ring[(n + i + 16) % 16]); tri([g(-2), g(-1), g(0)], C.roof); tri([g(0), g(1), g(2)], C.roof); tri([top, g(-2), g(0)], C.roof); tri([top, g(0), g(2)], C.roof); }
    ring.forEach((p, i) => { const q = ring[(i + 1) % 16], a = P(p[0], p[1], HI - 0.02), b = P(q[0], q[1], HI - 0.02); tri([a, b, P(...q)], C.white); tri([a, P(...q), P(...p)], C.white); tri([P(0, 0, HI - 0.02), b, a], C.pale); }); }
  for (const [u, v, su, sv] of [[U0, T0, 1, 1], [U1, T0, -1, 1], [U1, T1, -1, -1], [U0, T1, 1, -1]]) { const a: P2 = [u + su * 2.2, v], b: P2 = [u + su * 2.2, v + sv * 2.8], c: P2 = [u, v + sv * 2.8], corner: P2[] = [[u, v], a, b, c], ccw = su * sv > 0; const put = (p: P2, q: P2) => ccw ? plain(q, p, SHOULDER - 0.1, HI) : plain(p, q, SHOULDER - 0.1, HI); put(b, a); put(c, b); flat(ccw ? corner : corner.slice().reverse(), SHOULDER + 0.05, 0.14, C.lintel, C.roof, ccw ? [1, 2] : [0, 1], 0.07); }

  // ==== The raised garden inside, and the garden sides of the long wings
  garden([13.25, -57.8], [13.25, 18.2], TOP, 4); garden([13.25, 18.2], [40.9, 18.2], TOP, 4); plain([13.25, -59.33], [13.25, -57.8], 0, TOP); solidBox(wall([13.25, -57.8], [13.25, 18.2]), 0, 76, TOP - 0.02, TOP + 0.1, -0.3, 0.1, C.dark); solidBox(wall([13.25, 18.2], [40.9, 18.2]), 0, 27.65, TOP - 0.02, TOP + 0.1, -0.3, 0.1, C.dark);
  for (const r of [[[13.3, -45.6], [40.95, -45.6], [40.95, 18.15], [13.3, 18.15]]] as P2[][]) flat(r, YARD + 0.07, 0.3, C.stripe, C.yellow, [0, 1, 2, 3], 0);

  // ==== The terrace wall along the quay
  const terrace = (p: P2, q: P2) => { const f = wall(p, q), L = f.len; solidBox(f, 0, L, -0.75, 0.85, -0.35, 0, C.brick); solidBox(f, 0, L, 0.85, 0.97, -0.38, 0.04, C.lintel); solidBox(f, 0, L, 1.62, 1.78, -0.36, 0.02, C.lintel); const n = Math.round(L / 0.5); for (let i = 0; i <= n; i++) { const t = 0.1 + (L - 0.2) * i / n; { post(f, t - 0.08, t + 0.08, 0.96, 1.63, -0.27, -0.09, C.lintel); } } };
  const Q = 57.6; terrace([49, -62.3], [Q, -62.3]); terrace([Q, -61.94], [Q, -36.6]); terrace([Q, -34.2], [Q, -20.6]); terrace([Q, -14.7], [Q, -1]); terrace([Q, 1.4], [Q, 26.4]);
  for (const [a, z] of [[-61.9, -36.66], [-34.14, -20.66], [-14.64, -1.06], [1.46, 26.34]] as P2[]) flat([[56.9, a], [Q - 0.3, a], [Q - 0.3, z], [56.9, z]], 0.8, 0.9, C.stripe, C.stripe, [1], 0);
}
