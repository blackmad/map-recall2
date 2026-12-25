/**
 * De Clercqstraat 42-50, both sides of the Bilderdijkpark corner (1896-1903): the white plastered corner of nos. 42 and 44, the bookshop corner of no. 46 with its
 * round-headed windows and stone balconies, and the twin houses 48 and 50 with their tall pointed gables. Pieces from amsterdam-1900/pieces.ts.
 *
 * Read off rectified panoramas of 2025-06-18 and 2025-07-03, the white house's side of 2019-04-17 and no. 46's front of 2022-05-02 (Gemeente Amsterdam, CC BY 4.0).
 * Above its shop no. 46 stands 1.5 m clear of no. 48. Seen from the street the numbers fall from left to right.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {archedLight, balcony, balconyDoors, blockBody, curve, Pen, rect, sashWindow, springers, type Col, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {length, point as along} from './clercq-95-builder';
import {body, finish, point} from './clercq-84-builder';

const TWIN: Look = {wall: 'brick', arch: 'greyBrick', frame: 'frame', sash: 'frame', sill: 'stone', iron: 'stone', trim: 'white', roof: 'slate', glass: 'glass'};
const CORNER: Look = {...TWIN, wall: 'sandstone', arch: 'sandstone', frame: 'green', sash: 'green'}, WHITE: Look = {...TWIN, wall: 'ochre', arch: 'ochre', iron: 'green', sill: 'stone'};
const STONE: Col = 'stone', PAINT: Col = 'white', GREY: Col = 'concrete', TRIM: Col = 'ochre', BARE = {rise: 0.03, ring: {th: 0.02}};
/** The balustraded eaves of nos. 46 to 50: a white gutter over small white posts. */
const rail = (y: number) => (p: Pen, t0: number, t1: number) => {
  p.box(t0, t1, y - 0.28, y, 0, 0.42, TRIM); p.box(t0, t1, y - 0.95, y - 0.85, 0, 0.12, TRIM); p.box(t0, t1, y - 0.85, y - 0.28, 0, 0.05, 'greyBrick');
  for (let i = 0, n = Math.max(1, Math.round((t1 - t0) / 0.75)); i <= n; i++) { const t = t0 + 0.06 + (t1 - t0 - 0.12) * i / n; p.box(t - 0.06, t + 0.06, y - 0.85, y - 0.28, 0, 0.16, TRIM); }
};

export function buildClercq42Row(_w: number, _d: number, b: BuildingTools) {
  const mk = (a: P2, z: P2) => { const p = new Pen(b, {a, b: z}); return {p, W: length(p.f), holes: [] as Pt[][]}; };
  // nos. 50 and 48, twins
  const S = [{sill: 4.8, head: 6.9, floor: 4.3}, {sill: 8.1, head: 10.2, floor: 7.65}, {sill: 11.4, head: 13.5, floor: 10.95}], T: Slope = {eaves: 15.1, roof: 16.7, lean: 0.9};
  for (const [a, z, first] of [[[-58.83, 30.08], [-52.7, 27.91], true], [[-52.7, 27.91], [-46.49, 25.73], false]] as [P2, P2, boolean][]) {
    const {p, W, holes} = mk(a, z), k = TWIN, m = 3.12;
    for (const s of S) {
      for (const t of [1.15, 5.12]) { sashWindow(p, holes, k, {t, w: 1.08, sill: s.sill, head: s.head, ...BARE}); head(p, t, 1.08, s.head); }
      balconyDoors(p, holes, k, {t: m, w: 1.15, foot: s.floor + 0.02, head: s.head, ...BARE}); head(p, m, 1.15, s.head); balcony(p, k, {t: m, w: 1.95, top: s.floor, corbel: 'bracket'});
    }
    finish(p, holes, {k, slope: T, lip: rail(T.eaves), pipe: first ? undefined : W - 0.45, gables: [{l: 1.25, r: 5.0, shoulder: 15.45, line: point(1.25, 5.0, 15.45, 18.6, T.eaves), hoist: 17.35, lights: attic => {
      for (const e of [-1, 0, 1]) sashWindow(p, attic, k, {t: m + e * 0.52, w: 0.47, sill: 14.75, head: 15.65, ...BARE}); sashWindow(p, attic, k, {t: m, w: 0.6, sill: 16.1, head: 16.55, ...BARE});
    }}], g: {col: GREY, paint: [[0, W]], shops: [first ? {t0: 1.55, t1: 4.75, y0: 0.45, y1: 3.0, col: GREY, fascia: 0.5} : {t0: 0.75, t1: 4.7, y0: 0.25, y1: 3.0, col: GREY, fascia: 0.5}], doors: first ? [{t0: 0.35, t1: 1.2}, {t0: 5.1, t1: 5.9}] : [{t0: 5.05, t1: 5.9}]}});
    p.box(m - 0.14, m + 0.14, 18.5, 18.95, -0.3, 0.05, STONE);
    // the stepped party walls stand above the roof
    for (const t of first ? [0.02, W - 0.16] : [W - 0.32]) { p.box(t, t + 0.3, 13.6, 17.2, -0.9, 0.12, k.wall); p.box(t - 0.04, t + 0.34, 17.2, 17.32, -0.95, 0.16, STONE); p.box(t, t + 0.3, 13.3, 13.6, 0, 0.12, STONE); }
    body(b, p.f, k, [], T);
  }
  // no. 46, the bookshop corner
  {
    const k = CORNER, low: P2 = [-46.48, 25.82], c0: P2 = [-41.15, 23.99], c1: P2 = [-39.59, 22.22], end: P2 = [-36.2, 6.26], X = 1.5, V: Slope = {eaves: 15.2, roof: 17.0, lean: 0.9}, e = V.eaves;
    const Q = [{sill: 4.6, head: 6.45, floor: 4.2}, {sill: 7.95, head: 9.8, floor: 7.5}, {sill: 11.3, head: 13.15, floor: 10.85}], f = mk(low, c0), c = mk(c0, c1), s = mk(c1, end), m = c.W / 2;
    const arch = (q: typeof f, t: number, w: number, y: {sill: number; head: number}, posts?: number[]) => { const h = {t, w, sill: y.sill, spring: y.head, crown: y.head + Math.min(0.42, w * 0.34)}; archedLight(q.p, q.holes, k, h, {bars: 'transom', posts, ring: {th: 0.2}}); springers(q.p, h, STONE); q.p.box(t - w / 2 - 0.08, t + w / 2 + 0.08, y.sill - 0.12, y.sill, 0, 0.1, STONE); };
    for (const y of Q) {
      arch(f, 2.85, 0.76, y); arch(f, 3.9, 0.76, y);
      const h = {t: m, w: 1.1, sill: y.floor + 0.04, spring: y.head, crown: y.head + 0.42}; archedLight(c.p, c.holes, k, h, {bars: 'post', ring: {th: 0.2}}); springers(c.p, h, STONE); balcony(c.p, {...k, iron: STONE}, {t: m, w: c.W - 0.04, top: y.floor, corbel: 'bracket'});
      arch(s, 1.3, 0.76, y); arch(s, 2.32, 0.76, y); arch(s, 5.6, 1.95, {sill: y.sill, head: y.head + 0.1}, [5.15, 6.05]); arch(s, 10.1, 2.0, {sill: y.sill, head: y.head + 0.1}, [9.65, 10.55]);
    }
    for (const y of [3.6, 6.7, 9.95, 12.35]) for (const t of [13.75, 14.65]) if (y > 4) arch(s, t, 0.62, {sill: y, head: y + 1.75});
    const half = (l: number, r: number, up: boolean): Pt[] => { const o: Pt[] = up ? [[l, e], [l, e + 0.15], ...curve([l, e + 0.15], [r - 0.45, 17.4], 1), [r - 0.45, 17.4], [r, 17.4], [r, e]] : [[l, e], [l, 17.4], [l + 0.45, 17.4], ...curve([l + 0.45, 17.4], [r, e + 0.15], 0), [r, e + 0.15], [r, e]]; return o; };
    finish(f.p, f.holes, {k, slope: V, from: X, lip: rail(e), ends: [0, 0], gables: [{l: 3.6, r: f.W, shoulder: 15.4, line: half(3.6, f.W, true), lights: () => {}}], g: {paint: [[0, f.W]], shops: [{t0: 0.3, t1: 5.2, y0: 0.35, y1: 2.9, col: TRIM, fascia: 0.75}]}});
    finish(c.p, c.holes, {k, slope: V, gables: [{l: 0, r: c.W, shoulder: 17.4, line: [[0, e], [0, 17.4], [0.4, 17.4], [0.5, 17.8], [c.W - 0.5, 17.8], [c.W - 0.4, 17.4], [c.W, 17.4], [c.W, e]], hoist: 17.2, lights: attic => archedLight(c.p, attic, k, {t: m, w: 1.0, sill: 14.5, spring: 16.0, crown: 16.35}, {bars: 'post'})}], g: {paint: [[0, c.W]], doors: [{t0: m - 0.5, t1: m + 0.5}]}});
    balcony(c.p, {...k, iron: STONE}, {t: m, w: 1.75, top: 14.42, corbel: 'bracket'});
    finish(s.p, s.holes, {k, slope: V, lip: rail(e), plainDormers: true, dormers: [{t: 6.0, w: 1.1}, {t: 10.4, w: 1.1}], pipe: 12.4, gables: [{l: 0, r: 1.9, shoulder: 15.4, line: half(0, 1.9, false), lights: () => {}}, {l: 12.75, r: 15.65, shoulder: 15.5, line: point(12.75, 15.65, 15.5, 17.7, e), lights: attic => archedLight(s.p, attic, k, {t: 14.2, w: 0.9, sill: 15.75, spring: 15.95, crown: 16.35}, {bars: 'none'})}],
      g: {street: 'Bilderdijkpark', paint: [[0, 12.3]], shops: [{t0: 0.5, t1: 5.0, y0: 0.35, y1: 2.9, col: PAINT, fascia: 0.75}, {t0: 5.4, t1: 10.6, y0: 0.35, y1: 2.9, col: PAINT, fascia: 0.75}], windows: [{t: 13.2, w: 0.5, sill: 1.0, head: 2.6, arch: false}, {t: 15.1, w: 0.5, sill: 1.0, head: 2.6, arch: false}], doors: [{t0: 13.75, t1: 14.6, leaf: 'bronze'}]}});
    s.p.box(3.6, 3.95, 13.4, 17.2, -1.2, 0.06, k.wall); s.p.box(3.55, 4.0, 17.2, 17.32, -1.25, 0.1, STONE);
    blockBody(b, [along(low, c0, X), c0, c1, end, [-45.1, 9.45]], [0, 1, 2], {eaves: e, roof: V.roof, lean: V.lean}, k.wall, 'copper', [4]);
    // the side towards no. 48 starts above the shop, which runs on under it
    const gap = new Pen(b, {a: [-45.1, 9.45], b: along(low, c0, X)}), G = length(gap.f); gap.face([[0, 3.9], [G, 3.9], [G, e], [G - 0.9, V.roof], [0, V.roof]], [], 0, k.wall);
    blockBody(b, [low, along(low, c0, X), [-45.1, 9.45], [-47.67, 10.38], [-47.0, 12.27], [-50.79, 13.61]], [0], {eaves: 4.0, roof: 4.0, lean: 0.01}, k.wall, 'copper', [1]);
  }
  // nos. 42 and 44, white plaster
  {
    const k = WHITE, r0: P2 = [-0.61, -10.51], w0: P2 = [-2.84, -3.59], c0: P2 = [-6.24, 8.87], c1: P2 = [-4.07, 10.24], end: P2 = [12.41, 4.24], V: Slope = {eaves: 14.65, roof: 15.6, lean: 1.1};
    const Q = [{sill: 4.85, head: 6.75, floor: 4.4}, {sill: 7.95, head: 9.85, floor: 7.45}, {sill: 11.0, head: 12.95, floor: 10.5}], g = mk(r0, w0), s = mk(w0, c0), c = mk(c0, c1), f = mk(c1, end);
    const win = (q: typeof f, t: number, y: {sill: number; head: number}, w = 1.0) => sashWindow(q.p, q.holes, k, {t, w, sill: y.sill, head: y.head, ...BARE});
    const lip = (p: Pen, t0: number, t1: number) => p.run([[0, 13.85], [0.1, 13.9], [0.16, 14.15], [0.5, 14.3], [0.5, 14.65], [0, 14.65]], t0, t1, TRIM);
    // the glass canopy over the shop runs round all three fronts
    const canopy = (p: Pen, t0: number, t1: number) => { p.run([[0, 3.55], [1.15, 3.1], [1.15, 3.04], [0, 3.49]], t0, t1, STONE); };
    for (const [i, y] of Q.entries()) {
      for (const t of [2.35, 6.55, 8.25, 10.0, 12.6, 16.0]) win(f, t, y, t < 3 ? 0.85 : 1.0);
      if (i) { balconyDoors(f.p, f.holes, k, {t: 14.35, w: 1.05, foot: y.floor + 0.02, head: y.head, ...BARE}); balcony(f.p, k, {t: 14.35, w: 1.9, top: y.floor, corbel: 'bracket'}); } else win(f, 14.35, y);
      balconyDoors(c.p, c.holes, k, {t: c.W / 2, w: 1.0, foot: y.floor + 0.3, head: y.head, ...BARE}); c.p.box(c.W / 2 - 0.55, c.W / 2 + 0.55, y.floor + 1.1, y.floor + 1.16, 0.02, 0.08, 'green'); for (let j = 0; j < 7; j++) { const x = c.W / 2 - 0.52 + j * 0.173; c.p.face(rect(x - 0.012, x + 0.012, y.floor + 0.35, y.floor + 1.1), [], 0.05, 'green'); }
      for (const t of [1.4, 3.65, 6.0, 9.0, 11.1]) win(s, t, y);
      for (const t of [1.3, 3.2, 5.4]) win(g, t, y, 0.9); g.p.box(0.2, 6.2, y.floor - 0.5, y.floor - 0.35, 0, 1.1, GREY); g.p.box(0.2, 6.2, y.floor - 0.35, y.floor + 0.6, 1.02, 1.06, STONE);
    }
    const dormers = (l: number[]) => l.map(t => ({t, w: 1.2}));
    finish(f.p, f.holes, {k, slope: V, lip, plainDormers: true, dormers: dormers([3.7, 8.4, 14.3]), ends: [V.lean, 0], pipe: 11.35, g: {paint: [[0, f.W]], shops: [{t0: 0.4, t1: 4.9, y0: 0.35, y1: 2.85, col: PAINT, fascia: 0.4}, {t0: 5.2, t1: 11.4, y0: 0.6, y1: 2.85, col: PAINT, fascia: 0.4}, {t0: 11.7, t1: 15.7, y0: 0.6, y1: 2.85, col: PAINT, fascia: 0.4}], doors: [{t0: 16.1, t1: 16.95}]}});
    finish(c.p, c.holes, {k, slope: V, lip, ends: [V.lean, V.lean].map(v => Math.min(v, c.W / 2 - 0.01)) as [number, number], g: {paint: [[0, c.W]], shops: [{t0: 0.35, t1: c.W - 0.35, y0: 0.6, y1: 2.85, col: PAINT, fascia: 0.4}]}});
    finish(s.p, s.holes, {k, slope: V, lip, plainDormers: true, dormers: dormers([3.65, 9.1]), ends: [0, V.lean], g: {street: 'Bilderdijkpark', paint: [[0, s.W]], piers: true, shops: [{t0: 8.0, t1: 12.4, y0: 0.6, y1: 2.85, col: PAINT, fascia: 0.4}], windows: [{t: 3.5, w: 1.1, sill: 1.6, head: 3.0, arch: false}], doors: [{t0: 0.9, t1: 1.8, leaf: PAINT}, {t0: 5.6, t1: 6.7, leaf: 'bronze'}]}});
    finish(g.p, g.holes, {k, slope: V, lip, g: {street: 'Bilderdijkpark', paint: [[0, g.W]], windows: [1.4, 3.4, 6.2].map(t => ({t, w: 1.05, sill: 1.0, head: 2.8, arch: false}))}});
    canopy(f.p, 0, f.W); canopy(c.p, 0, c.W); canopy(s.p, 0, s.W);
    blockBody(b, [r0, w0, c0, c1, end, [6.15, -12.97]], [0, 1, 2, 3], {eaves: V.eaves, roof: V.roof, lean: V.lean}, k.wall, 'copper');
  }
}
/** The flat brick head over a window of nos. 48 and 50, a stone block at each end. */
function head(p: Pen, t: number, w: number, y: number) {
  p.face(rect(t - w / 2, t + w / 2, y + 0.07, y + 0.36), [], 0.014, 'greyBrick');
  for (const x of [t - w / 2 - 0.22, t + w / 2]) p.face(rect(x, x + 0.22, y - 0.05, y + 0.36), [], 0.02, STONE);
}
