import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {turned} from './flat-block-kit';
import {deck, opening, rect, solidBox, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './haarlemmerweg-91-109-footprints.json';

/**
 * Haarlemmerweg 91-109 and Van Limburg Stirumstraat 2-8 (1992): four stairwells of housing in buff brick between a red-brown foot and top
 * storey, with glazed wedge-shaped bays, one tall strip of stair windows a stairwell and a cream eaves board. The corner has shop windows and,
 * on the side street, loggias with round parapets. Both street sides are measured on panoramas of March 2021 and May 2022, the plan on the
 * register, heights on the national height scan. The yard is closed on all sides and on no photo: its windows are inferred.
 *
 * Axes: `u` eastwards along the front, `v` northwards, y = 0 is the pavement. On the front `t` runs from the east corner.
 */
const C = {brick: 'brick', red: 'red', cream: 'pink', white: 'white', glass: 'glass', dark: 'dark', metal: 'concrete', stone: 'stone', door: 'bronze', roof: 'slate'} as const;
const L = 70.3, DEEP = 19.7, REAR = -11.2, FOOT = 3.72, HEAD = 12.68, TOP = 14.7;
/** Window heads of the top storey and the three below it. */
const HEADS = [14.27, 11.68, 9.05, 6.4], SPAN = 1.56;
const WINDOWS: P2[] = [[5.14, 6.67], [10.92, 12.48], [22.6, 24.15], [28.5, 30.05], [39.7, 41.25], [45.5, 47.05], [57.1, 58.7], [63, 64.55]];
const BAYS: P2[] = [[13.92, 16.49], [18, 20.55], [31.3, 33.95], [35.7, 38.3], [48.7, 51.35], [53, 55.6], [66, 68.55]];
const STAIRS = [8.78, 26.3, 43.3, 60.8], PIPES = [17.25, 34.8, 52.3, 69.3];
const ENTRANCES: P2[] = [[7.7, 9.9], [25.2, 27.4], [42.2, 44.4], [59.7, 61.95]], DOORS: P2[] = [[10.5, 11.45], [11.9, 12.8], [22, 22.95], [23.5, 24.5], [45.2, 46.15], [46.6, 47.5], [56.8, 57.7], [58.2, 59.1]];

export function buildHaarlemmerweg91109(_w: number, _d: number, tools: BuildingTools) {
  const {wall, sheet, b, at} = turned(tools, source.anchorRD, [120052, 488733.8], -1.29);
  const hole = ([p, q]: P2, y0: number, y1: number) => opening(p, q, y0, y1), pick = (hs: Hole[], y0: number, y1: number) => hs.filter(h => h.y0 >= y0 && h.y1 <= y1);
  /** Three bands of brick with every opening in the one it lies in. */
  const bands = (f: Front, holes: Hole[], deep: Hole[] = []) => {
    for (const [y0, y1, c] of [[0, FOOT, C.red], [FOOT, HEAD, C.brick], [HEAD, TOP, C.red]] as const) { f.wall(rect(0, f.len, y0, y1), pick(holes, y0, y1), c, 0, 0.12); const d = pick(deep, y0, y1); if (d.length && d.length + pick(holes, y0, y1).length !== pick([...holes, ...deep], y0, y1).length) throw new Error('band'); }
  };
  const glazed = (f: Front, h: Hole, lights: number, o: {transoms?: number[]; head?: boolean} = {}) => {
    f.glaze(h, {frame: C.white, glass: C.glass, depth: 0.1, lights, transoms: o.transoms ?? [h.y0 + 0.32], bar: 0.07, rail: true}); const a = h.t - h.w / 2, z = h.t + h.w / 2;
    f.box(a - 0.05, z + 0.05, h.y0 - 0.07, h.y0 + 0.035, -0.05, 0.07, C.metal); if (o.head !== false) f.box(a - 0.05, z + 0.05, h.y1 - 0.035, h.y1 + 0.14, -0.05, 0.06, C.cream);
  };
  /** A single black door under its own light. */
  const leaf = ([p, q]: P2) => opening(p, q, 0.12, 2.42), light = ([p, q]: P2) => opening(p, q, 2.52, 3.58);
  const door = (f: Front, w: P2) => { f.blind(leaf(w), C.door, 0.1); f.glaze(light(w), {frame: C.white, glass: C.glass, depth: 0.1, lights: 1, bar: 0.07, rail: true}); f.box(w[0] - 0.03, w[1] + 0.03, 2.385, 2.555, -0.1, 0.05, C.white); f.box(w[0] - 0.05, w[1] + 0.05, 3.545, 3.7, -0.05, 0.06, C.cream); };
  /** A glazed entrance: a white frame with a light over it, two side lights and a black door. */
  const entrance = (f: Front, h: Hole) => {
    const a = h.t - h.w / 2, z = h.t + h.w / 2, out: [number, number] = [-0.11, -0.05]; f.blind(h, C.white, 0.11); f.box(a + 0.07, z - 0.07, 2.66, h.y1 - 0.08, ...out, C.glass);
    f.box(a + 0.07, h.t - 0.46, h.y0 + 0.07, 2.58, ...out, C.glass); f.box(h.t + 0.46, z - 0.07, h.y0 + 0.07, 2.58, ...out, C.glass); f.box(h.t - 0.4, h.t + 0.4, h.y0 + 0.05, 2.55, ...out, C.door);
  };
  /** The wall between openings at a height: plinth and the pale course above it. */
  const between = (f: Front, holes: Hole[], y0: number, y1: number, out: number, c: Col) => {
    const cut = holes.filter(h => h.y0 < y1 && h.y1 > y0).map(h => [h.t - h.w / 2, h.t + h.w / 2]).sort((p, q) => p[0] - q[0]); let t = 0;
    for (const [p, q] of [...cut, [f.len, f.len]]) { if (p - t > 0.05) f.box(t, p, y0, y1, 0, out, c); t = q; }
  };
  const vents = (f: Front, ts: number[], ys = [13.5, 10.95, 8.3, 5.7]) => { for (const t of ts) for (const y of ys) f.put(new T.CylinderGeometry(0.11, 0.11, 0.08, 8).rotateX(Math.PI / 2).translate(t, y, 0), C.dark); };
  const eaves = (f: Front, a: number, z: number) => f.run([[0, 14.32], [0.1, 14.32], [0.75, 14.54], [0.75, TOP], [0, TOP]], a, z, C.cream);

  // ==== Haarlemmerweg
  const f = wall([L, 0], [0, 0]), wins = WINDOWS.flatMap(w => HEADS.map(y => hole(w, y - SPAN, y))), wide = [hole([1.13, 3.67], HEADS[0] - SPAN, HEADS[0]), ...HEADS.slice(1).map(y => hole([1.13, 3.67], y - SPAN, y)), ...BAYS.flatMap(([p, q]) => [hole([p + 0.1, q - 0.05], HEADS[0] - SPAN, HEADS[0]), hole([p + 0.1, q - 0.1], 2.05, 3.58)])];
  const low = [[28.5, 30.05], [39.7, 41.25], [63, 64.55]].map(w => hole(w as P2, 2.05, 3.58)), shops = [hole([0.8, 4], 0.95, 3.4), hole([4.8, 7], 0.95, 3.4)];
  const strips = STAIRS.map(t => opening(t - 0.39, t + 0.39, 4.66, 10.75)), blocks = STAIRS.map(t => opening(t - 0.5, t + 0.5, 12.95, 14.05));
  const halls = ENTRANCES.map(w => hole(w, 0.12, 3.58)), doors = DOORS.flatMap(w => [leaf(w), light(w)]);
  bands(f, [...wins, ...wide, ...low, ...shops, ...strips, ...blocks, ...halls, ...doors]);
  for (const h of [...wins, ...low]) glazed(f, h, 2); for (const h of wide) glazed(f, h, 4); for (const h of shops) glazed(f, h, h.w > 3 ? 3 : 2, {transoms: [2.75], head: false});
  f.box(0, 7.2, 3.46, 3.7, 0, 0.1, C.cream);
  for (const h of strips) glazed(f, h, 1, {transoms: Array.from({length: 6}, (_, k) => h.y0 + (k + 1) * (h.y1 - h.y0) / 7)}); for (const h of blocks) glazed(f, h, 4, {transoms: [13.22, 13.5, 13.78]});
  for (const h of halls) {
    const a = h.t - h.w / 2; entrance(f, h);
    for (const k of [0, 1]) { const x = k ? a + h.w - 0.66 : a + 0.08; f.box(x, x + 0.58, 0.75, 2, -0.06, -0.01, C.cream); for (const y of [0.95, 1.2, 1.45, 1.7]) f.box(x + 0.08, x + 0.5, y, y + 0.03, -0.01, 0.025, C.dark); }
    solidBox(f, a - 0.75, a + h.w + 0.1, 3.86, 4.02, -0.05, 1.05, C.cream);
  }
  DOORS.forEach(w => door(f, w));
  const ground = [...shops, ...halls, ...doors]; between(f, ground, 0, 0.85, 0.04, C.stone); between(f, ground, 1.38, 1.5, 0.035, C.brick);
  for (const t of PIPES) f.box(t - 0.05, t + 0.05, 0, 14.4, 0.04, 0.14, C.metal); vents(f, [0.5, 7.05, 10.5, 24.6, 28.05, 41.7, 45.05, 59.1, 62.55]); vents(f, PIPES.slice(0, 3).flatMap(t => [t - 0.38, t + 0.38]));
  eaves(f, -0.75, L);
  // wedge-shaped bays: 0.65 m deep on their east side, flush with the wall on the other
  for (const [p, q] of BAYS) {
    const U = (t: number) => L - t, face = wall([U(p), 0.65], [U(q), 0.05]), side = wall([U(p), 0], [U(p), 0.65]), end = wall([U(q), 0.05], [U(q), 0]), n = face.len, storeys: P2[] = [[10.3, 11.7], [7.65, 9.35], [5, 6.7]];
    const lights = storeys.flatMap(([y0, y1]) => [opening(0.1, n / 2 - 0.05, y0, y1), opening(n / 2 + 0.05, n - 0.1, y0, y1)]), flank = storeys.map(([y0, y1]) => opening(0.08, 0.57, y0, y1));
    face.wall(rect(0, n, 3.85, 11.87), lights, C.cream, 0, 0.08); side.wall(rect(0, 0.65, 3.85, 11.87), flank, C.cream, 0, 0.08); end.patch(0, end.len, 3.85, 11.87, 0, C.cream);
    for (const h of lights) face.glaze(h, {frame: C.white, glass: C.glass, depth: 0.07, lights: 2, transoms: [h.y0 + 0.3], bar: 0.05, rail: true}); for (const h of flank) side.glaze(h, {frame: C.white, glass: C.glass, depth: 0.07, lights: 1, bar: 0.05, rail: true});
    for (const [y0] of storeys) for (const [x, z] of [[0.1, n / 2 - 0.05], [n / 2 + 0.05, n - 0.1]]) face.box(x, z, y0 - 0.95, y0 - 0.12, 0, 0.035, C.metal);
    sheet([[U(p), 0, 3.95], [U(p), 0.69, 3.95], [U(q), 0.09, 3.95], [U(q), 0, 3.95]], C.cream, 0.14); solidBox(f, p - 0.2, q + 0.6, 11.87, 12.02, -0.05, 1.25, C.cream);
  }

  // ==== Van Limburg Stirumstraat: `n` metres from the corner
  const e = wall([L, -DEEP], [L, 0]), N = ([p, q]: P2): P2 => [DEEP - q, DEEP - p], cols: P2[] = [[3.5, 4.95], [8.8, 10.25], [11.55, 14.5]], bal: P2[] = [[5.77, 7.88], [15.6, 17.65]];
  const ew = cols.flatMap(c => HEADS.map(y => hole(N(c), y - SPAN, y))); ew.push(hole(N([0.98, 2.35]), HEADS[0] - SPAN, HEADS[0]));
  const logs = bal.flatMap(c => [hole(N(c), 12.75, 14.2), ...HEADS.slice(1).map(y => hole(N(c), y - 2.45, y + 0.1))]);
  const es = [[0.7, 2.6], [3.3, 5.2], [8.5, 10.5]].map(w => hole(N(w as P2), 0.95, 3.4)), hall = hole(N([5.9, 7.8]), 0.12, 3.4), hall2 = hole(N([15.6, 17.5]), 0.12, 3.4), gate = hole(N([11.2, 14.9]), 0.12, 3.4), last = N([18.2, 19.5]);
  bands(e, [...ew, ...logs, ...es, hall, hall2, gate, leaf(last), light(last)]);
  for (const h of ew) glazed(e, h, h.w > 2 ? 4 : 2); for (const h of es) glazed(e, h, 2, {transoms: [2.75], head: false});
  for (const h of logs) {
    const r = rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1); e.rim(r, -1.3, -0.12, C.brick, true); e.glaze(h, {frame: C.white, glass: C.glass, depth: 1.3, lights: 3, transoms: h.y1 - h.y0 > 2 ? [h.y1 - 0.5] : [], bar: 0.12});
    if (h.y0 > 6 && h.y0 < 12) e.put(new T.CylinderGeometry(h.w / 2, h.w / 2, 1.15, 14, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 0.55).translate(h.t, h.y0 + 0.42, 0), C.cream); else e.box(h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05, h.y0 - 0.1, h.y0 + 0.05, -0.1, 0.08, C.cream);
  }
  door(e, last); for (const h of [hall, hall2]) { entrance(e, h); if (h !== hall) solidBox(e, h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, 3.42, 3.55, -0.05, 0.9, C.cream); }
  e.blind(gate, C.cream, 0.11); { const [a, z] = [gate.t - gate.w / 2, gate.t + gate.w / 2]; e.box(a + 0.08, z - 1.05, 0.15, 2.7, -0.11, -0.05, C.white); e.box(z - 0.9, z - 0.08, 0.15, 2.7, -0.11, -0.05, C.white); e.box(a + 0.08, z - 1.05, 2.82, 3.3, -0.11, -0.05, C.dark); }
  e.box(DEEP - 15, DEEP, 3.46, 3.7, 0, 0.1, C.cream); const eg = [...es, hall, hall2, gate, leaf(last)]; between(e, eg, 0, 0.85, 0.04, C.stone); between(e, eg, 1.38, 1.5, 0.035, C.brick);
  for (const n of [2.88, 10.9]) e.box(DEEP - n - 0.05, DEEP - n + 0.05, 0, 14.4, 0.1, 0.2, C.metal); vents(e, [DEEP - 10.6, DEEP - 15.1]); eaves(e, 0, DEEP);

  // ==== Yard and the walls against the neighbours
  const w0 = 59.8, yard = wall([0, REAR], [w0, REAR]), inner = wall([w0, REAR], [w0, -DEEP]);
  const yw = [4, 10.5, 13.8, 21.5, 24.8, 31, 38.6, 41.9, 48.3, 55].flatMap(t => [...HEADS, 3.6].map(y => opening(t - 0.85, t + 0.85, y - SPAN, y))), iw = [2.4, 6].flatMap(t => [...HEADS, 3.6].map(y => opening(t - 0.75, t + 0.75, y - SPAN, y)));
  bands(yard, yw); bands(inner, iw); yw.forEach(h => glazed(yard, h, 2)); iw.forEach(h => glazed(inner, h, 2));
  wall([w0, -DEEP], [L, -DEEP]).patch(0, L - w0, 0, TOP, 0, C.brick); wall([0, 0], [0, REAR]).patch(0, -REAR, 0, TOP, 0, C.brick);
  deck(b, ([[L, 0], [L, -DEEP], [w0, -DEEP], [w0, REAR], [0, REAR], [0, 0]] as P2[]).map(p => at(...p)), TOP, C.roof);
}
