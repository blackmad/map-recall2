/**
 * Valkenburgerstraat 69-165 with the Rapenburgerstraat and the Koerierstersplein (BAG pand 0363100012185504, 1998): a courtyard block of
 * flats over shops made as a row of different fronts. Rebuilt from the municipal street panoramas of 2018-2025 on the BAG outline and
 * 3DBAG heights (valkenburgerstraat-69-footprints.json):
 *  - Valkenburgerstraat (`N`, t from the viewer's left): a dark brick front with ribbon windows over two storeys of yellow-framed windows and
 *    glass blocks; red brick with a stack of four glazed bays; a symmetric pair of mauve-grey fronts, each with a projecting brick panel, and a
 *    stair light between them; red brick with a second bay stack and a stack of balconies; orange-red brick with pale string courses; open
 *    corner balconies behind a tall white column under a flying roof. Roche Bobois has the shops. Glazed penthouses stand on the roof;
 *  - Rapenburgerstraat (`S`): brown-red brick with a white and a rose rendered panel on the upper storeys, each with two tall glazed
 *    fields, a light flying eaves, and rendered corner blocks (white west, rose east) with mesh balconies;
 *  - Koerierstersplein (`E`): white render with staggered slot windows and loggias over a dark brick base with coloured double doors, and a
 *    glass-block stair bow. The alley on the other side repeats it (its first metres and its far slots are in the photos, the rest is inferred).
 * The court is not visible from a street: plain windows, inferred.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {upwardRoofPlane} from './house-geometry';
import {Front, openShop, outline, rect, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';

/** Palette names stand for the colours of the spec's materialOverrides (green is the mauve-grey brick, paintBlack the red doors). */
const RED: Col = 'brick', ORANGE: Col = 'red', DARK: Col = 'greyBrick', MAUVE: Col = 'green', BROWN: Col = 'ochre', WHITE: Col = 'stone', ROSE: Col = 'pink';
const CONC: Col = 'concrete', BLOCKS: Col = 'copper', METAL: Col = 'bronze', NAVY: Col = 'blue', TIMBER: Col = 'gold', ROOF: Col = 'bronze', BLACK: Col = 'slate', DOOR_RED: Col = 'paintBlack', TEAL: Col = 'copper';
/** Roof heights: Valkenburgerstraat wing, the other wings, the rendered corner blocks. */
const TOP = 17.5, MID = 14.8, CORNER = 12.9;

const P = {n0: [14.69, -37.94], n1: [-41.46, -3.49], w1: [-39.92, -1.1], w2: [-39.04, -1.67], w3: [-32.62, 7.83], w4: [-18.35, 30.15], w5: [-12.32, 39.56], e0: [42.1, 4.29], e1: [36.05, -5.01], e2: [35.37, -4.56], e3: [20.98, -26.89],
  b0: [22.39, -27.89], b1: [21.73, -30.93], b2: [20.34, -33.72], e4: [18.37, -32.32]} satisfies Record<string, P2>;
const COURT: P2[] = [[13.14, -21.92], [27.87, 0.59], [-9.96, 25.06], [-24.47, 2.46]];

type Kind = 'one' | 'two' | 'three' | 'four' | 'shop' | 'grid';
interface Win {h: Hole; k: Kind; c?: Col}
/** A deep opening whose back the caller fills. */
interface Deep {h: Hole; depth: number}

export function buildValkenburgerstraat69(_w: number, _d: number, b: BuildingTools): void {
  const fr = (p: P2, q: P2) => new Front(b, p, q), shape = (pts: P2[]) => new T.Shape(pts.map(p => new T.Vector2(...p)));
  const cap = (pts: P2[], y: number, c: Col) => b.add(upwardRoofPlane(shape(pts), y), c);
  const under = (pts: P2[], y: number, c: Col) => { const g = upwardRoofPlane(shape(pts), y), k = g.index!; for (let j = 0; j < k.count; j += 3) { const v = k.getX(j + 1); k.setX(j + 1, k.getX(j + 2)); k.setX(j + 2, v); } g.computeVertexNormals(); b.add(g, c); };
  const hole = (t: number, w: number, [y0, y1]: P2): Hole => ({t, w, y0, y1});
  const span = (t0: number, t1: number, y: P2): Hole => hole((t0 + t1) / 2, t1 - t0, y);
  const col = (t: number, w: number, k: Kind, rows: P2[], c?: Col): Win[] => rows.map(r => ({h: hole(t, w, r), k, c}));

  /** Frame, glass and sill in a cut opening. */
  const window = (F: Front, {h, k, c = 'frame'}: Win) => {
    const {t, w, y0, y1} = h, x0 = t - w / 2, x1 = t + w / 2, z = -0.13, e = w < 0.7 ? 0.07 : 0.1, shop = k === 'shop';
    F.patch(x0, x1, y0, y1, z, 'glass'); F.face(outline(h), [rect(x0 + e, x1 - e, y0 + e, y1 - e)], z + 0.07, c);
    const up = (x: number, bw = 0.08) => F.patch(x - bw / 2, x + bw / 2, y0 + e, y1 - e, z + 0.075, c), across = (y: number, bw = 0.07) => F.patch(x0 + e, x1 - e, y - bw / 2, y + bw / 2, z + 0.08, c);
    const n = k === 'two' ? 2 : k === 'three' ? 3 : k === 'four' ? 4 : shop ? Math.max(1, Math.round(w / 1.7)) : 1;
    for (let i = 1; i < n; i++) up(x0 + w * i / n);
    if (shop) across(y1 - 0.55, 0.06); else F.box(x0 - 0.04, x1 + 0.04, y0 - 0.07, y0, 0, 0.07, c === 'frame' ? 'frame' : CONC);
  };
  /** A piece of wall t0..t1, y0..y1 in one colour with its windows and deep openings. */
  const wall = (F: Front, t0: number, t1: number, y0: number, y1: number, c: Col, wins: Win[] = [], deep: Deep[] = []) => {
    const on = (h: Hole) => h.t > t0 && h.t < t1 && h.y0 >= y0 - 1e-6 && h.y1 <= y1 + 1e-6, ws = wins.filter(w => on(w.h)), ds = deep.filter(d => on(d.h));
    F.face(rect(t0, t1, y0, y1), [...ws.map(w => outline(w.h)), ...ds.map(d => outline(d.h))], 0, c);
    for (const w of ws) { F.rim(outline(w.h), -0.13, 0, c, true); window(F, w); }
    for (const d of ds) F.rim(outline(d.h), -d.depth, 0, c, true);
  };
  /** A volume standing `out` proud of a front: its face is a front of its own (t from its left edge). */
  const proud = (F: Front, t0: number, t1: number, y0: number, y1: number, out: number, c: Col, wins: Win[] = [], o: {side?: Col; soffit?: Col; deep?: Deep[]} = {}): Front => {
    const G = fr(F.at(t0, out), F.at(t1, out)), side = o.side ?? c;
    wall(G, 0, G.len, y0, y1, c, wins, o.deep);
    F.quad([t1, y0, out], [t1, y0, 0], [t1, y1, 0], [t1, y1, out], side); F.quad([t0, y0, 0], [t0, y0, out], [t0, y1, out], [t0, y1, 0], side);
    F.quad([t0, y0, 0], [t1, y0, 0], [t1, y0, out], [t0, y0, out], o.soffit ?? side); F.quad([t0, y1, out], [t1, y1, out], [t1, y1, 0], [t0, y1, 0], CONC);
    return G;
  };
  const coping = (p: P2, q: P2, y: number, c: Col = CONC) => { const F = fr(p, q); F.prism(rect(0, F.len, y, y + 0.14), -0.3, 0.05, c); F.prism(rect(0.35, F.len - 0.35, y - 0.5, y), -0.3, -0.15, c); };
  /** Balcony with a perforated steel front: slab top at y. */
  const meshBalcony = (F: Front, t0: number, t1: number, y: number, out: number, o0 = 0) => {
    F.box(t0, t1, y - 0.2, y, o0, out, CONC); F.quad([t0, y - 0.2, o0], [t1, y - 0.2, o0], [t1, y - 0.2, out], [t0, y - 0.2, out], CONC);
    const n = Math.max(2, Math.round((t1 - t0) / 1.4));
    for (let i = 0; i < n; i++) { const a = t0 + (t1 - t0) * i / n + 0.05, d = t0 + (t1 - t0) * (i + 1) / n - 0.05; F.prism(rect(a, d, y + 0.1, y + 0.92), out - 0.08, out - 0.04, CONC); }
    for (const t of [t0 + 0.02, t1 - 0.06]) { F.box(t, t + 0.04, y + 0.1, y + 0.92, o0, out - 0.08, CONC); }
    F.prism(rect(t0, t1, y + 0.98, y + 1.04), out - 0.09, out - 0.02, 'frame'); for (const t of [t0, t1 - 0.05]) F.prism(rect(t, t + 0.05, y, y + 1.04), out - 0.09, out - 0.03, METAL);
  };
  const doors = (F: Front, h: Hole, c: Col, leaves = 2) => {
    F.patch(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1, -0.13, c); const e = 0.08, x0 = h.t - h.w / 2, x1 = h.t + h.w / 2;
    F.face(outline(h), [rect(x0 + e, x1 - e, h.y0 + 0.02, h.y1 - e)], -0.07, 'frame'); if (leaves > 1) F.box(h.t - 0.03, h.t + 0.03, h.y0, h.y1 - e, -0.13, -0.09, CONC);
    F.box(h.t + 0.35, h.t + 0.65, 1.0, 1.12, -0.13, -0.08, CONC);
  };

  // ================================================================== Valkenburgerstraat
  const N = fr(P.n0, P.n1), len = N.len;
  const R: P2[] = [[4.64, 5.93], [7.2, 8.55], [9.85, 11.2], [12.4, 13.75], [15.0, 16.35]];
  const SHOP: P2 = [0.12, 3.0];
  const sign = (t0: number, t1: number, y0 = 3.08, y1 = 3.5) => { N.box(t0, t1, y0, y1, 0, 0.18, BLACK); strokeLetters(N, 'ROCHEBOBOIS', (t0 + t1) / 2, (y0 + y1) / 2, 0.24, (y1 - y0) * 0.5, CONC, (t1 - t0) * 0.8); };

  // dark brick front: shops, a steel grid of yellow window frames and glass blocks, three ribbon storeys
  const ribbon = [[10.0, 11.25], [12.6, 13.85], [15.2, 16.4]] as P2[], lift: [number, number, number][] = [[0.25, 2.35, 0], [2.35, 6.7, 0.14], [6.7, 10.85, -0.12]];
  const rib: Win[] = ribbon.flatMap(([y0, y1]) => lift.map(([a, d, g], i): Win => ({h: span(a, d, [y0 + g, y1 + g]), k: i ? 'four' : 'two'})));
  const dDoor = hole(5.55, 1.05, [0.1, 2.35]), grid = {t0: 0.3, t1: 10.85, y0: 3.55, y1: 8.75};
  wall(N, 0, 11.9, 0, 3.55, DARK, [{h: span(0.35, 3.7, SHOP), k: 'shop', c: 'dark'}, {h: span(6.95, 10.8, [0.55, 3.1]), k: 'shop', c: 'dark'}, {h: dDoor, k: 'one', c: 'dark'}]);
  const bays5 = Array.from({length: 5}, (_, k) => grid.t0 + 0.1 + k * 2.09);
  for (const [y0, y1] of [[3.55, 4.68], [4.68, 6.1], [6.1, 7.28], [7.28, 9.0]]) wall(N, 0, 11.9, y0, y1, DARK, bays5.flatMap(a => ([[4.75, 5.85], [7.35, 8.55]] as P2[]).map((y): Win => ({h: span(a + 0.12, a + 1.98, y), k: 'two', c: TIMBER}))), bays5.flatMap(a => [3.62, 6.22].map((y): Deep => ({h: span(a + 0.1, a + 2.0, [y, y + 1.0]), depth: 0.08}))));
  for (const a of bays5) for (const y of [3.62, 6.22]) {
    N.patch(a + 0.1, a + 2.0, y, y + 1.0, -0.08, BLOCKS);
    for (let k = 1; k < 7; k++) N.patch(a + 0.1 + k * 0.271 - 0.02, a + 0.1 + k * 0.271 + 0.02, y, y + 1.0, -0.035, CONC);
    for (let k = 1; k < 4; k++) N.patch(a + 0.1, a + 2.0, y + k * 0.25 - 0.02, y + k * 0.25 + 0.02, -0.033, CONC);
  }
  [...bays5, bays5[4] + 2.09].forEach((a, i) => N.box(a - 0.06, a + 0.06, i === 2 || i === 3 ? 3.55 : 0, grid.y1, 0, 0.16, CONC));
  for (const y of [3.42, 6.02, 8.75]) N.box(grid.t0, grid.t1, y, y + 0.13, 0, 0.14, CONC);
  wall(N, 0, 11.9, 9.0, TOP, DARK, rib); sign(3.75, 6.85, 2.72, 3.36);
  for (const w of rib) if (w.k === 'four') for (const f of [0.5]) { const x = w.h.t - w.h.w / 2 + w.h.w * f; N.box(x - 0.24, x + 0.24, w.h.y0, w.h.y1, -0.06, 0.02, 'frame'); }

  // red brick with a stack of glazed bays; `t0` the left edge of the bay stack
  const bayStack = (t0: number, back: number) => {
    for (const [y0, y1] of [[4.0, 5.95], [6.55, 8.6], [9.2, 11.25], [11.85, 13.95]] as P2[]) {
      const G = fr(N.at(t0, 0.75), N.at(t0 + 3.1, 0.75)), pane = (F: Front, x0: number, x1: number) => { const h = span(x0, x1, [y0 + 0.1, y1 - 0.1]); wall(F, 0, F.len, y0, y1, 'frame', [], [{h, depth: 0.1}]); F.patch(x0, x1, h.y0, h.y1, -0.1, 'glass'); F.box(x0, x1, y0 + 0.85, y0 + 0.92, -0.1, -0.03, 'frame'); };
      pane(G, 0.1, 3.0); G.box(1.51, 1.59, y0 + 0.1, y1 - 0.1, -0.1, -0.02, 'frame');
      for (const F of [fr(N.at(t0, 0), N.at(t0, 0.75)), fr(N.at(t0 + 3.1, 0.75), N.at(t0 + 3.1, 0))]) pane(F, 0.08, 0.67);
      N.quad([t0, y1, 0.75], [t0 + 3.1, y1, 0.75], [t0 + 3.1, y1, 0], [t0, y1, 0], CONC);
      N.box(t0 - 0.05, t0 + 3.15, y0 - 0.16, y0, back, 0.9, BLACK); N.quad([t0 - 0.05, y0 - 0.16, 0], [t0 + 3.15, y0 - 0.16, 0], [t0 + 3.15, y0 - 0.16, 0.9], [t0 - 0.05, y0 - 0.16, 0.9], CONC);
    }
    meshBalcony(N, t0 - 0.05, t0 + 3.15, 14.25, 0.95); N.prism(rect(t0 - 0.3, t0 + 3.7, 16.75, 16.95), 0, 1.1, BLACK); under([N.at(t0 - 0.3), N.at(t0 + 3.7), N.at(t0 + 3.7, 1.1), N.at(t0 - 0.3, 1.1)], 16.7, CONC);
  };
  const topDoor = (t0: number): Win => ({h: span(t0 + 0.4, t0 + 2.7, [14.28, 16.45]), k: 'two'});
  wall(N, 11.9, 18.5, 0, TOP, RED, [...col(17.05, 1.7, 'two', R), topDoor(12.1), {h: span(13.2, 17.75, SHOP), k: 'shop', c: 'dark'}]); bayStack(12.1, 0); sign(16.2, 17.85);

  // the symmetric mauve-grey pair with the stair light between them
  const panelRows: P2[] = [[6.8, 8.45], [9.85, 11.15], [12.4, 13.75]];
  const bay = span(21.24, 26.94, [0.15, 2.95]);
  wall(N, 18.5, 39.9, 0, 3.05, MAUVE, [{h: hole(19.9, 0.85, [0.12, 3.0]), k: 'one', c: 'dark'}, {h: hole(29.2, 1.2, [0.12, 2.35]), k: 'one'}, {h: span(31.0, 38.3, SHOP), k: 'shop', c: 'dark'}], [{h: bay, depth: 0}]);
  openShop(N, 21.24, 26.94, [0.15, 2.95], MAUVE);
  const stair: Win[] = [[3.15, 4.95], [5.75, 10.25], [12.4, 14.8], [15.4, 16.6]].map(y => ({h: hole(29.2, 1.2, y as P2), k: 'one'}));
  wall(N, 18.5, 39.9, 3.05, TOP, MAUVE, [...col(19.9, 0.85, 'one', R), ...col(38.0, 0.9, 'one', R), ...stair,
    {h: span(21.3, 27.0, [4.2, 5.25]), k: 'four'}, {h: span(31.4, 37.4, [4.2, 5.25]), k: 'four'}, {h: span(21.3, 27.0, [15.38, 16.3]), k: 'four'}, {h: span(31.4, 37.4, [15.38, 16.3]), k: 'four'}]);
  for (const w of stair) for (let y = w.h.y0 + 0.62; y < w.h.y1 - 0.3; y += 0.62) N.patch(28.7, 29.7, y - 0.03, y + 0.03, -0.045, 'frame');
  for (const [t0, t1, c] of [[20.6, 27.75, 24.3], [30.35, 37.35, 33.95]]) {
    proud(N, t0, t1, 5.5, 15.2, 0.38, MAUVE, col(c - t0, 3.8, 'four', panelRows), {soffit: 'frame'}); N.box(t0 - 0.03, t1 + 0.03, 5.42, 5.52, 0, 0.44, 'frame');
    for (const y of panelRows) { const z = 0.38; N.box(c - 1.9, c + 1.9, y[0] + 0.42, y[0] + 0.47, z - 0.05, z + 0.02, METAL); N.box(c - 0.07, c + 0.07, y[0], y[1], z - 0.06, z + 0.01, 'frame'); }
  }
  N.box(21.24, 26.94, 3.08, 4.12, 0, 0.08, BLACK); /* the live shop brings its own name */ N.box(31.0, 36.6, 3.1, 3.5, 0, 0.06, CONC); sign(36.6, 38.3);
  for (const t of [28.25, 30.15]) N.box(t - 0.14, t + 0.14, 1.0, 2.0, 0, 0.06, BLACK);

  // red brick again: bay stack, balcony stack
  const balc = [3.75, 6.35, 8.95, 11.6, 14.25], bal: Win[] = balc.map(y => ({h: span(47.0, 49.5, [y + 0.12, y + 2.15]), k: 'two', c: 'dark'}));
  wall(N, 39.9, 52.8, 0, TOP, RED, [...col(45.0, 1.75, 'two', R), ...col(51.5, 1.6, 'two', R), topDoor(40.15), ...bal, {h: hole(41.5, 2.0, [0.12, 3.0]), k: 'shop', c: 'dark'}, {h: hole(44.85, 1.25, [0.12, 3.0]), k: 'shop', c: 'dark'}, {h: span(47.0, 52.3, SHOP), k: 'shop', c: 'dark'}]);
  bayStack(40.15, 0); for (const y of balc) meshBalcony(N, 46.75, 49.8, y, 1.0); N.prism(rect(46.5, 50.0, 16.75, 16.95), 0, 1.1, BLACK); under([N.at(46.5), N.at(50.0), N.at(50.0, 1.1), N.at(46.5, 1.1)], 16.7, CONC); sign(50.5, 52.3);

  // orange-red brick with string courses, white windows beside dark loggias, a recessed shop with a round column
  const rowF: P2[] = [[4.7, 6.05], [7.3, 8.7], [9.95, 11.3], [12.55, 13.95], [15.1, 16.4]], gF = 61.4;
  const slot = rowF.map((y): Deep => ({h: span(58.5, 59.8, [y[0], y[1] + 0.03]), depth: 0.9}));
  const wF: Win[] = rowF.flatMap((y): Win[] => [{h: span(54.7, 55.65, y), k: 'one'}, {h: span(55.95, 58.2, y), k: 'two'}]);
  wall(N, 52.8, gF, 3.2, TOP, ORANGE, wF, slot);
  for (const y of rowF) { N.box(55.66, 55.94, y[0], y[1], 0, 0.07, 'frame'); N.box(58.2, 58.48, y[0], y[1], 0, 0.07, 'frame'); N.patch(58.5, 59.8, y[0], y[1] + 0.03, -0.9, BLACK); N.box(58.5, 59.8, y[0] + 0.75, y[0] + 0.8, -0.08, -0.03, CONC); N.box(58.5, 59.8, y[0] + 0.4, y[0] + 0.44, -0.08, -0.03, CONC); }
  for (const y of [4.45, 7.05, 9.7, 12.3, 14.85]) N.box(52.85, gF, y, y + 0.09, 0, 0.07, CONC);
  const shopF = fr(N.at(52.8, -1.0), N.at(gF, -1.0)); wall(shopF, 0, shopF.len, 0, 4.2, DARK, [{h: span(0.9, 4.9, [0.3, 2.95]), k: 'shop', c: 'dark'}, {h: span(5.2, 8.3, [0.3, 2.95]), k: 'shop', c: 'dark'}]);
  under([N.at(52.8), N.at(gF), N.at(gF, -1.0), N.at(52.8, -1.0)], 3.2, CONC); N.quad([52.8, 0, -1.0], [52.8, 0, 0], [52.8, 3.2, 0], [52.8, 3.2, -1.0], DARK);
  N.box(52.85, 60.2, 3.1, 3.5, 0, 0.08, CONC); sign(56.3, 58.6, 3.06, 3.54); N.column(58.35, -0.3, 0, 3.2, 0.24, CONC, 10);

  // the open balcony corner behind the tall white column
  const cb = 64.85, dg = -1.7, G0 = fr(N.at(gF, dg), N.at(cb, dg)), floors = [3.55, 6.15, 8.75, 11.35, 13.95, 16.6], WS = fr(P.w2, P.w3);
  wall(G0, 0, G0.len, 0, TOP, DARK, [{h: span(0.3, 3.2, SHOP), k: 'shop', c: 'dark'}, ...floors.slice(0, 5).map((y): Win => ({h: span(0.25, 3.25, [y + 0.1, y + 2.25]), k: 'three', c: 'dark'}))]);
  N.quad([gF, 0, 0], [gF, 0, dg], [gF, TOP, dg], [gF, TOP, 0], ORANGE);
  const endW = fr(N.at(cb, dg), P.w2); wall(endW, 0, endW.len, 0, TOP, RED);
  for (const y of floors) {
    const ring = [N.at(gF, 0.12), N.at(len, 0.12), P.w1, P.w2, N.at(cb, dg), N.at(gF, dg)]; cap(ring, y, CONC); under(ring, y - 0.24, CONC);
    const A = fr(ring[0], ring[1]), B2 = fr(ring[1], ring[2]), C = fr(ring[2], ring[3]); for (const F of [A, B2, C]) F.patch(0, F.len, y - 0.24, y, 0, CONC);
    for (const F of [A, B2, C]) { for (const g of [0.18, 0.36, 0.54, 0.72]) F.prism(rect(0.02, F.len - 0.02, y + g, y + g + 0.05), -0.08, -0.04, METAL); F.prism(rect(0, F.len, y + 0.96, y + 1.04), -0.1, -0.03, TIMBER); const n = Math.ceil(F.len / 1.3); for (let k = 0; k <= n; k++) { const t = 0.03 + (F.len - 0.1) * k / n; F.prism(rect(t, t + 0.05, y, y + 0.96), -0.1, -0.035, METAL); } }
  }
  const FLY = 21.1; N.column(64.6, 0.42, 0, FLY, 0.2, WHITE, 12); N.column(58.4, -0.35, TOP, FLY, 0.17, WHITE, 10);

  // ================================================================== east end and the glass-block stair bow
  const E4 = fr(P.e4, P.n0), SM: P2[] = [[4.6, 5.9], [7.2, 8.5], [9.8, 11.1], [12.4, 13.7], [15.0, 16.3]];
  wall(E4, 0, E4.len, 0, TOP, MAUVE, [...col(1.5, 1.4, 'one', SM, 'dark'), ...col(4.9, 1.2, 'one', SM, 'dark'), {h: hole(4.6, 2.6, SHOP), k: 'shop', c: 'dark'}]);
  const E3 = fr(P.e3, P.e4); wall(E3, 0, E3.len, 0, TOP, MAUVE, [...col(1.1, 1.0, 'one', SM.slice(1), 'dark'), ...col(4.6, 1.3, 'one', SM.slice(1), 'dark')]);
  const bowTop = 7.0, bow: P2[] = [P.e3, P.b0, P.b1, P.b2, P.e4];
  bow.slice(1).forEach((q, i) => {
    const F = fr(bow[i], q), glass = i === 1 || i === 2; wall(F, 0, F.len, 0, 0.35, CONC);
    if (glass) {
      wall(F, 0, F.len, 0.35, bowTop, MAUVE, [], [{h: span(0.12, F.len - 0.12, [0.45, bowTop - 0.12]), depth: 0.08}]); F.patch(0.12, F.len - 0.12, 0.45, bowTop - 0.12, -0.08, BLOCKS); const n = Math.round(F.len / 0.38);
      for (let k = 0; k <= n; k++) { const t = F.len * k / n; if (t > 0.16 && t < F.len - 0.16) F.patch(t - 0.035, t + 0.035, 0.45, bowTop - 0.12, -0.035, METAL); }
      for (let y = 0.79; y < bowTop - 0.2; y += 0.44) F.patch(0.12, F.len - 0.12, y, y + 0.07, -0.033, METAL);
    } else wall(F, 0, F.len, 0.35, bowTop, MAUVE);
    F.box(0, F.len, bowTop, bowTop + 0.16, -0.2, 0.08, METAL);
  });
  cap(bow, bowTop + 0.02, ROOF);

  // ================================================================== Koerierstersplein, and its twin in the alley
  const HI: P2[] = [[7.45, 7.85], [10.2, 10.6], [12.95, 13.35]], LO: P2[] = [[6.6, 7.0], [9.35, 9.75], [12.1, 12.5]], TALL: P2[] = [[6.3, 7.85], [9.1, 10.6], [11.85, 13.35]], BASE = 5.16;
  const maisonettes = (F: Front, flip: boolean, ground: boolean) => {
    const L = F.len, X = (s: number) => (flip ? L - s : s), at = (s: number, w: number, y: P2, k: Kind, c?: Col): Win => ({h: hole(X(s), w, y), k, c});
    const up: Win[] = [...[1.2, 9.1, 17.6, 25.5].flatMap(s => TALL.map(y => at(s, 1.45, y, 'two', NAVY))), ...[[3.95, HI], [6.9, LO], [19.8, LO], [22.8, HI]].flatMap(([s, r]) => (r as P2[]).map(y => at(s as number, 1.35, y, 'one', NAVY)))];
    const log: Deep[] = [{h: hole(X(13.5), 5.0, [6.3, 7.95]), depth: 1.4}, {h: hole(X(13.5), 5.0, [9.0, 13.2]), depth: 1.4}];
    wall(F, 0, L, BASE, MID, WHITE, up, log); under([F.at(0), F.at(L), F.at(L, -0.02), F.at(0, -0.02)], BASE, WHITE);
    const lb = fr(F.at(X(13.5) - 2.5, -1.4), F.at(X(13.5) + 2.5, -1.4)); wall(lb, 0, 5, 6.3, 7.95, RED, [{h: hole(1.4, 1.9, [6.4, 7.85]), k: 'two', c: NAVY}, {h: hole(3.7, 1.7, [6.4, 7.85]), k: 'two', c: NAVY}]);
    wall(lb, 0, 5, 9.0, 13.2, RED, [{h: hole(1.4, 1.9, [9.1, 10.7]), k: 'two', c: NAVY}, {h: hole(3.7, 1.7, [11.4, 12.9]), k: 'two', c: NAVY}, {h: hole(1.4, 1.9, [11.4, 12.9]), k: 'two', c: NAVY}]);
    for (const y of [6.3, 9.0]) for (const g of [0.35, 0.7]) F.prism(rect(X(13.5) - 2.48, X(13.5) + 2.48, y + g, y + g + 0.05), -0.12, -0.07, METAL);
    // dark brick base: upper French windows with a black rail, small lights, coloured double doors
    const fw: [number, number][] = [[1.3, 1.8], [8.85, 1.9], [14.6, 1.75], [17.6, 1.8]], small = [4.0, 6.2, 12.1, 20.0];
    const terrace: Deep = {h: hole(X(24.1), 4.4, [2.82, 5.0]), depth: 1.5};
    wall(F, 0, L, 2.7, BASE, BROWN, [...fw.map(([s, w]) => at(s, w, [2.9, 5.0], 'two')), ...small.map(s => at(s, 0.5, [3.9, 4.8], 'one'))], [terrace]);
    for (const [s, w] of fw) F.box(X(s) - w / 2, X(s) + w / 2, 2.95, 3.85, 0.03, 0.09, BLACK);
    const tb = fr(F.at(X(24.1) - 2.2, -1.5), F.at(X(24.1) + 2.2, -1.5)); wall(tb, 0, 4.4, 2.82, 5.0, BROWN, [{h: span(0.1, 4.3, [2.9, 4.9]), k: 'four'}]);
    for (const g of [0.3, 0.6, 0.95]) F.prism(rect(X(24.1) - 2.18, X(24.1) + 2.18, 2.82 + g, 2.87 + g), -0.1, -0.05, METAL);
    const ds: [number, number, Col][] = [[4.0, 2.0, DOOR_RED], [6.1, 2.0, BLACK], [11.9, 2.0, NAVY], [20.2, 2.0, DOOR_RED]], dh = ds.map(([s, w]) => hole(X(s), w, [0.1, 2.4]));
    const gates = [22.35, 25.6].map(s => hole(X(s), 1.2, [0.1, 2.35]));
    wall(F, 0, L, 0, 2.55, BROWN, fw.map(([s, w]) => at(s, w, [0.25, 2.4], 'two')), [...dh, ...gates].map(h => ({h, depth: 0.13})));
    if (ground) ds.forEach(([, , c], i) => doors(F, dh[i], c)); else ds.forEach((_, i) => doors(F, dh[i], i % 2 ? NAVY : DOOR_RED));
    for (const h of gates) { F.patch(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1, -0.13, BLACK); F.box(h.t - 0.45, h.t + 0.45, 0.3, 2.2, -0.13, -0.08, NAVY); }
    F.box(0, L, 2.55, 2.7, 0, 0.07, CONC); F.quad([0, 2.55, 0], [0, 2.7, 0], [L, 2.7, 0], [L, 2.55, 0], BROWN);
    coping(F.at(0), F.at(L), MID);
  };
  const Em = fr(P.e2, P.e3), Wm = fr(P.w3, P.w4); maisonettes(Em, false, true); maisonettes(Wm, true, false);

  // west end of the Valkenburgerstraat wing: brown-red brick with small windows
  wall(WS, 0, WS.len, 0, TOP, RED, [...col(4.4, 1.4, 'one', SM), ...col(8.6, 0.9, 'one', SM), ...col(4.4, 1.4, 'one', [[1.2, 2.4]])]);

  // ================================================================== Rapenburgerstraat
  const S0 = fr(P.w5, P.e0), S = fr(S0.at(0, 0.72), S0.at(S0.len, 0.72)), sl = S.len;
  const yb: P2[] = [[4.65, 6.1], [7.4, 8.8], [10.05, 11.55]], TOPW: P2 = [13.62, 14.5];
  const a0 = 11.75, a1 = 53.45, tw = (t: number, w: number, k: Kind = 'two'): Win => ({h: hole(t, w, TOPW), k, c: 'dark'});
  const porch = (t0: number, t1: number, F: Front = S) => {
    const h = span(t0 + 0.3, t1 - 0.3, [0.1, 2.72]);
    F.box(t0, t0 + 0.3, 0, 2.85, 0, 0.5, RED); F.box(t1 - 0.3, t1, 0, 2.85, 0, 0.5, RED);
    F.patch(h.t - h.w / 2, h.t + h.w / 2, 0.1, 2.72, 0.06, NAVY); const u = h.w / 3;
    for (const s of [-1, 1]) { const c = h.t + s * u; F.prism(rect(c - u / 2 + 0.05, c + u / 2 - 0.05, 0.14, 2.5), 0.06, 0.12, RED); F.patch(c - u / 2 + 0.2, c + u / 2 - 0.2, 0.45, 2.35, 0.17, BLACK); }
    F.prism(rect(h.t - u / 2 + 0.05, h.t + u / 2 - 0.05, 0.5, 1.7), 0.06, 0.13, BLACK); for (let k = 0; k < 5; k++) F.box(h.t - 0.3, h.t + 0.3, 0.62 + k * 0.21, 0.7 + k * 0.21, 0.13, 0.19, CONC);
    F.prism(rect(t0 - 0.12, t1 + 0.12, 2.85, 3.0), 0, 0.85, CONC);
  };
  const cols4 = [43.25, 46.15, 48.95];
  wall(S, a0, a1, 0, MID, RED, [
    ...[{t: 12.65, w: 1.75}].flatMap(({t, w}) => [...col(t, w, 'two', yb, 'dark'), {h: hole(t, w, [1.6, 3.2] as P2), k: 'two' as Kind, c: 'dark' as Col}]),
    {h: span(16.0, 19.9, [0.95, 3.2]), k: 'three'}, {h: span(20.45, 23.9, [0.95, 3.2]), k: 'three'}, ...col(26.75, 2.0, 'two', yb, 'dark'),
    {h: span(29.9, 33.4, [0.95, 3.2]), k: 'three'}, {h: span(34.0, 37.8, [0.95, 3.2]), k: 'three'}, ...col(40.65, 1.3, 'one', yb, 'dark'),
    ...cols4.flatMap(t => [...col(t, 1.95, 'two', yb, 'dark'), {h: hole(t, 1.95, [1.0, 3.1] as P2), k: 'two' as Kind, c: 'dark' as Col}]), ...col(51.4, 1.35, 'one', yb, 'dark'), {h: hole(51.4, 1.35, [1.0, 3.1]), k: 'one', c: 'dark'},
    tw(15.7, 2.1), tw(18.6, 2.1), tw(21.1, 1.2, 'one'), tw(23.5, 1.9), tw(26.75, 2.0), tw(29.8, 1.9), tw(34.6, 1.9), tw(37.9, 1.9), tw(40.65, 1.3, 'one'), ...cols4.map(t => tw(t, 1.95)), tw(51.4, 1.3, 'one')]);
  for (const [p, q] of [[a0, 25.0], [28.35, 39.6], [42.1, a1]]) S.box(p, q, 0, 0.5, 0, 0.1, CONC);
  porch(25.0, 28.35); porch(39.6, 42.1);
  // rendered panels with two tall glazed fields each: broad lights over teal spandrels, a narrow light with a perforated guard
  for (const [t0, t1, c] of [[13.95, 24.95, WHITE], [28.4, 39.5, ROSE]] as [number, number, Col][]) {
    const y0 = 3.45, y1 = 13.35, w = 3.85, m = t1 - t0, fs = [[m / 2 - 0.35 - w, false], [m / 2 + 0.35, true]] as [number, boolean][], fy: P2 = [4.75, 12.2];
    const G = proud(S, t0, t1, y0, y1, 0.5, c, [], {side: RED, deep: fs.map(([x]) => ({h: span(x, x + w, fy), depth: 0.2}))});
    for (const [x, narrowLeft] of fs) {
      const cut = narrowLeft ? x + 1.05 : x + w - 1.05, [b0, b1, n0, n1] = narrowLeft ? [cut, x + w, x, cut] : [x, cut, cut, x + w], h = (fy[1] - fy[0]) / 3;
      for (let k = 0; k < 3; k++) {
        const y = fy[0] + k * h, sp = y + h - 0.95, last = k === 2;
        G.patch(x, x + w, y, last ? y + h : sp, -0.2, 'glass'); if (!last) G.patch(x, x + w, sp, y + h, -0.2, TEAL);
        G.box(x, x + w, y - (k ? 0.05 : 0), y + 0.08, -0.2, -0.13, 'frame'); if (!last) G.box(x, x + w, sp - 0.04, sp + 0.04, -0.2, -0.13, 'frame'); else G.box(x, x + w, y + h - 0.09, y + h, -0.2, -0.13, 'frame');
        G.prism(rect(b0, b1, y + 0.42, y + 0.47), 0.03, 0.08, METAL); G.box(n0, n1, y + 0.42, y + 0.47, 0, 0.08, METAL);
        if (k) G.prism(rect(n0 + 0.06, n1 - 0.06, y - 0.35, y + 0.5), 0.02, 0.06, CONC);
      }
      for (const v of [x + 0.045, x + w - 0.045, cut]) G.box(v - 0.045, v + 0.045, fy[0], fy[1], -0.2, -0.07, 'frame');
    }
    S.box(t0 - 0.08, t0 + 0.35, y0 - 0.02, y0 + 0.3, 0, 0.54, CONC); S.box(t1 - 0.35, t1 + 0.08, y0 - 0.02, y0 + 0.3, 0, 0.54, CONC); G.box(m / 2 - 0.02, m / 2 + 0.02, y0, y1, 0, 0.02, CONC);
  }

  // rendered corner blocks with mesh balconies: `left` the western one
  const corner = (left: boolean) => {
    const c = left ? WHITE : ROSE, L = 11.75, X = (t: number) => (left ? t : L - t), p = left ? S.at(0, -0.72) : S.at(a1 - 0.05, 0.42), q = left ? S.at(L, 0.42) : S.at(sl, -0.72), F = fr(p, q), y0 = 3.4;
    const rowsC: P2[] = [[4.75, 5.9], [7.75, 8.95], [10.6, 11.6]], wn = (t0: number, t1: number, y: P2, k: Kind): Win => ({h: span(Math.min(X(t0), X(t1)), Math.max(X(t0), X(t1)), y), k});
    const FL = [4.45, 7.05, 9.85], K = F.len;
    wall(F, 0, K, y0, CORNER, c, [...rowsC.map(y => wn(0.25, 1.75, y, 'one')), ...rowsC.map(y => wn(9.95, 10.95, y, 'one')), ...FL.map(y => wn(3.55, 5.9, [y + 0.12, y + 2.2], 'two'))], FL.map(y => ({h: wn(6.2, 8.45, [y + 0.12, y + 2.2], 'one').h, depth: 1.3})));
    for (const y of FL) { const h = wn(6.2, 8.45, [y + 0.12, y + 2.2], 'one').h, B2 = fr(F.at(h.t - h.w / 2, -1.3), F.at(h.t + h.w / 2, -1.3)); wall(B2, 0, B2.len, h.y0, h.y1, c, [{h: hole(B2.len / 2, 1.5, [h.y0 + 0.1, h.y1 - 0.2]), k: 'two', c: NAVY}]); }
    for (const y of FL.slice(1)) meshBalcony(F, Math.min(X(2.95), X(8.85)), Math.max(X(2.95), X(8.85)), y, 1.25);
    { const y = FL[0], t0 = Math.min(X(3.5), X(8.5)), t1 = Math.max(X(3.5), X(8.5)); F.box(t0, t1, y - 0.1, y + 0.02, 0, 0.12, METAL); F.prism(rect(t0, t1, y + 0.55, y + 0.6), 0.03, 0.08, METAL); }
    // brick ground storey set back under the render, a terrace wall, the porch
    const g0 = left ? S.at(0, -0.72) : S.at(a1, 0), g1 = left ? S.at(a0, 0) : S.at(sl, -0.72), Q = fr(g0, g1), XQ = (t: number) => (left ? t : Q.len - t), wq = (t0: number, t1: number, y: P2, k: Kind, cc?: Col): Win => ({h: span(Math.min(XQ(t0), XQ(t1)), Math.max(XQ(t0), XQ(t1)), y), k, c: cc});
    wall(Q, 0, Q.len, 0, y0, RED, [wq(1.9, 5.7, [0.95, 3.15], 'four'), wq(6.8, 7.75, [2.0, 2.95], 'one')]);
    under([p, q, g1, g0], y0, c); porch(Math.min(XQ(8.45), XQ(11.7)), Math.max(XQ(8.45), XQ(11.7)), Q);
    { const t0 = Math.min(XQ(0.3), XQ(6.4)), t1 = Math.max(XQ(0.3), XQ(6.4)); Q.prism(rect(t0, t1, 0, 1.1), 0.75, 0.95, BROWN); for (const t of [t0, t1 - 0.2]) Q.box(t, t + 0.2, 0, 1.1, 0, 0.75, BROWN); Q.prism(rect(t0, t1, 1.35, 1.41), 0.8, 0.86, METAL); for (const t of [t0 + 0.1, (t0 + t1) / 2, t1 - 0.15]) Q.box(t, t + 0.05, 1.08, 1.35, 0.8, 0.86, METAL); }
    // the side of the block towards the base plane, and a rail round its roof terrace
    const e = left ? fr(q, S.at(a0, 0)) : fr(S.at(a1, 0), p); e.patch(0, e.len, y0, CORNER, 0, RED); coping(p, q, CORNER);
    F.prism(rect(left ? 0.3 : L - 5.6, left ? 5.6 : L - 0.3, CORNER + 0.55, CORNER + 0.6), -0.2, -0.15, METAL); for (const t of [0.4, 2.9, 5.4]) F.box(X(t) - 0.03, X(t) + 0.03, CORNER + 0.1, CORNER + 0.55, -0.2, -0.15, METAL);
  };
  corner(true); corner(false);
  // sides of the corner blocks
  const sw = fr(P.w4, P.w5), ne = fr(P.e0, P.e1), SR: P2[] = [[4.75, 6.2], [7.45, 8.9], [10.2, 11.6]];
  wall(sw, 0, sw.len, 0, 3.4, BROWN, [...col(4.3, 0.9, 'one', [[0.7, 2.6]]), ...col(7.4, 1.4, 'two', [[0.7, 2.6]])]); wall(sw, 0, sw.len, 3.4, CORNER, WHITE, [...col(4.3, 0.9, 'one', SR, NAVY), ...col(7.4, 1.4, 'two', SR, NAVY), ...col(sw.len - 0.6, 0.8, 'one', [[4.75, 5.9], [7.75, 8.95], [10.6, 11.6]])]);
  wall(ne, 0, ne.len, 0, 2.6, BROWN, [...col(3.9, 1.85, 'two', [[0.5, 2.3]]), ...col(7.3, 1.85, 'two', [[0.5, 2.3]])]); wall(ne, 0, ne.len, 2.6, CORNER, RED, [...col(3.9, 1.85, 'two', SR), ...col(7.3, 1.85, 'two', SR)]);
  coping(P.w4, P.w5, CORNER); coping(P.e0, P.e1, CORNER); { const j = fr(P.e1, P.e2); wall(j, 0, j.len, 0, CORNER, RED); }

  // ================================================================== roofs
  const [c0, c1, c2, c3] = COURT, s0 = S.at(5.6), s1 = S.at(59.2);
  cap([P.n0, N.at(gF), N.at(gF, dg), N.at(cb, dg), P.w2, P.w3, c3, c0, P.e3, P.e4], TOP - 0.35, ROOF);
  cap([P.e2, P.e3, c0, c1], MID - 0.3, ROOF); cap([P.w3, P.w4, c2, c3], MID - 0.3, ROOF); cap([s0, s1, c1, c2], MID - 0.02, ROOF);
  cap([s1, S.at(a1), S.at(a1, 0.42), P.e0, P.e1, P.e2, c1], CORNER - 0.3, ROOF); cap([P.w4, P.w5, S.at(a0, 0.42), S.at(a0), s0, c2], CORNER - 0.3, ROOF);
  // the top storey over the corner blocks, and the steps between the roofs
  wall(S, 5.6, a0, CORNER - 0.35, MID, RED, [{...tw(7.4, 2.0), h: hole(7.4, 2.0, TOPW)}, tw(10.3, 2.0)]); wall(S, a1, 59.2, CORNER - 0.35, MID, RED, [tw(55.0, 1.6), tw(57.6, 1.6)]);
  const step = (p: P2, q: P2, y0: number, y1: number, c: Col, wins: Win[] = []) => { const F = fr(p, q); wall(F, 0, F.len, y0, y1, c, wins); };
  step(c2, s0, CORNER - 0.35, MID, RED, [{h: hole(5.5, 2.4, [CORNER, 14.4]), k: 'two', c: 'dark'}]); step(s1, c1, CORNER - 0.35, MID, RED, [{h: hole(4.5, 2.4, [CORNER, 14.4]), k: 'two', c: 'dark'}]);
  step(c1, P.e2, CORNER - 0.35, MID, WHITE); step(P.w4, c2, CORNER - 0.35, MID, WHITE); step(c0, P.e3, MID - 0.35, TOP, RED); step(P.w3, c3, MID - 0.35, TOP, RED);
  // light flying eaves of the Rapenburgerstraat
  { const a = S.at(4.6, 1.05), d = S.at(60.2, 1.05), e = S.at(60.2, -1.5), f = S.at(4.6, -1.5); cap([a, d, e, f], 15.02, CONC); under([a, d, e, f], MID, WHITE); for (const [p, q] of [[a, d], [d, e], [e, f], [f, a]] as [P2, P2][]) { const F = fr(p, q); F.patch(0, F.len, MID, 15.02, 0, CONC); } }
  coping(P.n0, N.at(gF), TOP); coping(P.e4, P.n0, TOP); coping(P.e3, P.e4, TOP); coping(P.w2, P.w3, TOP);
  coping(N.at(gF), N.at(gF, dg), TOP);

  /** Set-back roof volume on the Valkenburgerstraat wing: `glass` its glazed front. */
  const loft = (t0: number, t1: number, o0: number, o1: number, y1: number, c: Col, glass: boolean, over = 0.5) => {
    const y0 = TOP - 0.4, A = fr(N.at(t0, o0), N.at(t1, o0)), n = Math.max(2, Math.round((t1 - t0) / 2)), p = (t1 - t0) / n;
    const ws: Win[] = glass ? Array.from({length: n}, (_, k) => ({h: span(k * p + 0.07, (k + 1) * p - 0.07, [TOP + 0.2, y1 - 0.15] as P2), k: 'one' as Kind})) : Array.from({length: Math.max(1, Math.floor((t1 - t0) / 3.4))}, (_, k, L = Math.max(1, Math.floor((t1 - t0) / 3.4))) => ({h: hole((k + 0.5) * (t1 - t0) / L, 1.6, [TOP + 0.35, y1 - 0.5] as P2), k: 'two' as Kind}));
    wall(A, 0, A.len, y0, y1, glass ? CONC : c, ws);
    const sideW = (p2: P2, q2: P2) => { const F = fr(p2, q2); wall(F, 0, F.len, y0, y1, c, glass ? [{h: span(o0 > -2 && p2 === N.at(t1, o0) ? 0.1 : 0.1, 2.0, [TOP + 0.2, y1 - 0.15]), k: 'one'}] : []); };
    sideW(N.at(t1, o0), N.at(t1, o1)); sideW(N.at(t1, o1), N.at(t0, o1)); sideW(N.at(t0, o1), N.at(t0, o0));
    const r = [N.at(t0 - over, o0 + over), N.at(t1 + over, o0 + over), N.at(t1 + over, o1 - 0.1), N.at(t0 - over, o1 - 0.1)]; cap(r, y1 + 0.18, ROOF); under(r, y1, WHITE); r.forEach((v, i) => { const F = fr(v, r[(i + 1) % 4]); F.patch(0, F.len, y1, y1 + 0.18, 0, METAL); });
  };
  loft(6.7, 11.9, -0.9, -9, 19.7, MAUVE, true, 0.35); loft(1.2, 6.6, -2.6, -9, 19.4, MAUVE, false, 1.2);
  loft(12.1, 21.0, -3.0, -9, 19.2, RED, false, 0.1); loft(21.5, 27.7, -0.8, -8.5, 19.75, MAUVE, true); loft(36.9, 39.9, -2.6, -8.5, 19.2, RED, false, 0.1); loft(40.5, 46.4, -0.8, -8.5, 19.75, MAUVE, true); loft(47.0, 57.6, -3.0, -8.5, 19.2, RED, false, 0.1); loft(58.6, 64.6, -2.4, -8.5, 19.75, CONC, true, 0.2);
  { const r = [N.at(57.2, 0.7), N.at(66.3, 0.7), N.at(66.3, -8), N.at(57.2, -8)]; cap(r, FLY + 0.3, ROOF); under(r, FLY, WHITE); r.forEach((v, i) => { const F = fr(v, r[(i + 1) % 4]); F.patch(0, F.len, FLY, FLY + 0.3, 0, CONC); }); for (const t of [58.4, 64.3]) N.column(t, -7.0, TOP - 0.4, FLY, 0.17, WHITE, 8); }
  // the timber-clad storey behind the white parapet of the Koerierstersplein
  for (const [F, a, d] of [[Em, 12.5, Em.len], [Wm, 0, Wm.len - 12.5]] as [Front, number, number][]) {
    const A = fr(F.at(a, -1.2), F.at(d, -1.2)), n = 4; wall(A, 0, A.len, MID - 0.35, TOP, RED, Array.from({length: n}, (_, k) => ({h: hole((k + 0.5) * A.len / n, 1.6, [15.5, 16.8] as P2), k: 'two' as Kind, c: NAVY})));
    const end = F === Em ? fr(F.at(a, -8), F.at(a, -1.2)) : fr(F.at(d, -1.2), F.at(d, -8)); wall(end, 0, end.len, MID - 0.35, TOP, RED); const bk = fr(F.at(d, -8), F.at(a, -8)); wall(bk, 0, bk.len, MID - 0.35, TOP, RED);
    const sd = F === Em ? fr(F.at(d, -1.2), F.at(d, -8)) : fr(F.at(a, -8), F.at(a, -1.2)); wall(sd, 0, sd.len, MID - 0.35, TOP, RED);
    const r = [F.at(a - 0.4, -0.8), F.at(d, -0.8), F.at(d, -8.2), F.at(a - 0.4, -8.2)]; if (F !== Em) { r[0] = F.at(a, -0.8); r[1] = F.at(d + 0.4, -0.8); r[2] = F.at(d + 0.4, -8.2); r[3] = F.at(a, -8.2); }
    cap(r, TOP + 0.14, ROOF); under(r, TOP, CONC); r.forEach((v, i) => { const G = fr(v, r[(i + 1) % 4]); G.patch(0, G.len, TOP, TOP + 0.14, 0, RED); });
  }

  // ================================================================== court (inferred)
  COURT.forEach((q, i) => {
    const p = COURT[(i + 1) % 4], F = fr(p, q), y1 = i === 3 ? TOP : MID, n = Math.floor((F.len - 1) / 3.6), rows: P2[] = [[0.9, 2.5], [3.8, 5.2], [6.5, 7.9], [9.2, 10.6], [11.9, 13.3], ...(i === 3 ? [[14.8, 16.2] as P2] : [])];
    wall(F, 0, F.len, 0, y1, RED, Array.from({length: n}, (_, k) => (k + 0.5) * F.len / n).flatMap(t => col(t, 1.7, 'two', rows))); coping(p, q, y1);
  });
}
