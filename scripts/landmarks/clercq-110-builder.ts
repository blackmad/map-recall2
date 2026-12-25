/**
 * De Clercqstraat 110-136 (1931): one Amsterdam School block down to the canal. Wide windows with narrow side lights, deep white gutters, flat-roofed
 * white dormers, a row of small square vents over the shops, brick balconies at round-headed doors, brick bays under one broad gable, and at the
 * water a corner with long brick balconies under a plain parapet. Pieces from amsterdam-1900/pieces.ts, the frame of a house from clercq-84-builder.ts.
 *
 * Read off rectified panoramas of 2025-06-18 and 2025-07-31, the quay side of 2021-01-14 and 2022-05-02 (Gemeente Amsterdam, CC BY 4.0).
 * A tree hides the middle windows of nos. 114 and 116: they repeat the neighbours'. Seen from the street the numbers fall from left to right.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {archedLight, blockBody, brickFront, Pen, rect, type Col, type HouseFrame, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {ground, length, point as along, type Ground} from './clercq-95-builder';
import {body, finish, point} from './clercq-84-builder';

const K: Look = {wall: 'brick', arch: 'greyBrick', frame: 'frame', sash: 'frame', sill: 'stone', iron: 'dark', trim: 'white', roof: 'slate', glass: 'glass'};
const PAINT: Col = 'white', GREY: Col = 'concrete', TRIM: Col = 'ochre', OAK: Col = 'bronze';
const F = [{sill: 5.05, head: 6.7}, {sill: 8.2, head: 9.8}, {sill: 11.3, head: 12.9}];
const SLOPE: Slope = {eaves: 14.5, roof: 16.0, lean: 1.4}, TOP = 16.7;

/** A white frame in the wall, `lights` its panes from left to right, as shares of the width. */
function light(p: Pen, holes: Pt[][], t: number, w: number, s: {sill: number; head: number}, lights: number[] = [0.2, 0.6, 0.2], arch = true) {
  const a = t - w / 2, z = t + w / 2, ring = rect(a, z, s.sill, s.head), panes: Pt[][] = [];
  let x = a + 0.03;
  for (const l of lights) { const g = (w - 0.06) * l; panes.push(rect(x + 0.05, x + g - 0.05, s.sill + 0.1, s.head - 0.1)); x += g; }
  holes.push(ring); p.slab(ring, -0.16, -0.05, K.frame, panes); p.face(rect(a + 0.05, z - 0.05, s.sill + 0.05, s.head - 0.05), [], -0.12, K.glass);
  p.box(a - 0.06, z + 0.06, s.sill - 0.1, s.sill, -0.05, 0.08, K.sill);
  if (arch) p.face(rect(a - 0.05, z + 0.05, s.head, s.head + 0.24), [], 0.012, K.arch);
}
const wide = (p: Pen, holes: Pt[][], t: number, w = 2.25) => { for (const s of F) light(p, holes, t, w, s); };
/** A brick parapet round a balcony, white under its floor. */
function parapet(p: Pen, t0: number, t1: number, foot: number, o: {h?: number; d?: number} = {}) {
  const h = o.h ?? 1.25, d = o.d ?? 1.0;
  p.box(t0, t1, foot, foot + h, d - 0.14, d, K.wall);
  for (const t of [t0, t1 - 0.14]) p.box(t, t + 0.14, foot, foot + h, 0, d - 0.14, K.wall);
  p.box(t0 - 0.03, t1 + 0.03, foot - 0.14, foot, 0, d + 0.03, TRIM); if (t1 - t0 > 1) p.box(t0, t1, foot + h + 0.16, foot + h + 0.2, d - 0.09, d - 0.05, K.iron);
}
/** The narrow column of balcony doors: round-headed on top, a plain window at the bottom. */
function column(p: Pen, holes: Pt[][], t: number) {
  light(p, holes, t, 1.3, F[0], [0.5, 0.5]); light(p, holes, t, 1.15, {sill: 7.6, head: 9.8}, [0.5, 0.5]);
  archedLight(p, holes, K, {t, w: 1.25, sill: 10.7, spring: 12.35, crown: 12.95}, {bars: 'post'});
  for (const y of [7.1, 10.35]) parapet(p, t - 1.05, t + 1.05, y);
}
const lip = (p: Pen, t0: number, t1: number) => { p.run([[0, 14.05], [0.5, 14.12], [0.62, 14.2], [0.62, 14.5], [0, 14.5]], t0, t1, TRIM); };
/** The small square vents over the shops. */
const vents = (p: Pen, t0: number, t1: number) => { const n = Math.round((t1 - t0) / 0.9); for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n; p.box(t - 0.2, t + 0.2, 3.52, 3.88, 0, 0.03, K.frame); p.face(rect(t - 0.11, t + 0.11, 3.61, 3.79), [], 0.035, 'dark'); } };
/** A brick bay with cut-off sides over the first two floors, its roof the balcony of the third. */
function brickBay(b: BuildingTools, p: Pen, holes: Pt[][], t: number) {
  const {a, b: z} = p.f, l = length(p.f), u: P2 = [(z[0] - a[0]) / l, (z[1] - a[1]) / l], D = 0.85, at = (x: number, o: number): P2 => [a[0] + u[0] * x - u[1] * o, a[1] + u[1] * x + u[0] * o];
  const pts = [at(t - 1.35, 0), at(t - 0.8, D), at(t + 0.8, D), at(t + 1.35, 0)], y0 = 4.6, y1 = 12.1;
  for (let i = 0; i < 3; i++) {
    const q = new Pen(b, {a: pts[i], b: pts[i + 1]}), W = length(q.f), cut: Pt[][] = [];
    for (const s of [{sill: 5.35, head: 7.25}, {sill: 8.75, head: 10.7}]) light(q, cut, W / 2 + (1 - i) * 0.12, i === 1 ? 1.3 : 0.5, s, i === 1 ? [0.18, 0.64, 0.18] : [1], false);
    brickFront(q, K, rect(0, W, y0, y1), cut); q.box(0, W, y0 - 0.2, y0, -0.3, 0.03, TRIM); q.box(0, W, y1 + 0.16, y1 + 0.2, -0.08, -0.04, K.iron);
  }
  p.slab(rect(t - 1.35, t + 1.35, y0 - 0.2, y0), 0, 0.5, TRIM); p.quad([t - 1.35, 11.2, 0], [t - 0.8, 11.2, D], [t + 0.8, 11.2, D], [t + 1.35, 11.2, 0], GREY);
  light(p, holes, t, 2.1, {sill: 11.4, head: 13.1});
}
const house = (p: Pen, holes: Pt[][], g: Ground, dormers: number[], o: Partial<Parameters<typeof finish>[2]> = {}) => finish(p, holes, {k: K, slope: SLOPE, lip, plainDormers: true, dormers: dormers.map(t => ({t, w: 1.25})), g, ...o});

export function buildClercq110Row(_w: number, _d: number, b: BuildingTools) {
  const mk = (a: P2, z: P2) => { const p = new Pen(b, {a, b: z}); return {p, holes: [] as Pt[][]}; };
  // nos. 122 and 124
  { const {p, holes} = mk([-24.16, 15.19], [-16.9, 14.19]); wide(p, holes, 1.35); wide(p, holes, 5.1); vents(p, 1.35, 6.3);
    house(p, holes, {paint: [[1.0, 7.25]], shops: [{t0: 1.25, t1: 5.35, y0: 0.7, y1: 2.8, col: PAINT, fascia: 0.35}], doors: [{t0: 0.12, t1: 0.82, leaf: OAK}, {t0: 5.7, t1: 6.5, leaf: PAINT}]}, [1.35, 5.1], {pipe: 6.95}); body(b, p.f, K, [], SLOPE); }
  // nos. 118 and 120
  { const {p, holes} = mk([-16.9, 14.19], [-9.74, 12.63]); wide(p, holes, 1.25); wide(p, holes, 5.0); vents(p, 0.4, 5.6);
    house(p, holes, {paint: [[0, 5.9]], shops: [{t0: 0.4, t1: 5.3, y0: 0.55, y1: 2.8, col: PAINT, fascia: 0.35}], doors: [{t0: 6.3, t1: 7.0, leaf: OAK}]}, [1.25, 5.0]); body(b, p.f, K, [], SLOPE); }
  // nos. 110 to 116: one front, the broad gable over the two bays in its middle
  {
    const a: P2 = [-9.74, 12.63], z: P2 = [5.89, 7.21], m = along(a, z, 9), {p, holes} = mk(a, z), W = length(p.f);
    column(p, holes, 1.15); wide(p, holes, 3.75, 2.0); for (const t of [7.15, 10.5]) brickBay(b, p, holes, t); wide(p, holes, 14.35, 1.9); vents(p, 2.6, 14.8);
    house(p, holes, {shops: [{t0: 1.9, t1: 8.4, y0: 0.45, y1: 2.9, col: GREY, fascia: 0.3}, {t0: 9.5, t1: 14.7, y0: 0.45, y1: 2.9, col: GREY, fascia: 0.3}], doors: [{t0: 0.15, t1: 0.85, leaf: OAK}, {t0: 15.3, t1: 16.1, leaf: OAK}]}, [1.1, 3.9, 14.2],
      {pipe: W - 0.12, gables: [{l: 5.75, r: 12.0, shoulder: 15.5, line: point(5.75, 12.0, 15.5, 19.4, SLOPE.eaves), coping: K.arch, lights: attic => { for (const t of [8.1, 9.6]) light(p, attic, t, 0.95, {sill: 14.8, head: 15.75}, [0.5, 0.5]); }}]});
    p.box(12.05, 13.2, 13.6, 18.4, -0.9, 0.03, K.wall); p.box(12.0, 13.25, 18.4, 18.52, -0.95, 0.08, 'stone');
    body(b, {a, b: m}, K, [], SLOPE); body(b, {a: m, b: z}, K, [], SLOPE);
  }
}

export function buildClercq126Row(_w: number, _d: number, b: BuildingTools) {
  const mk = (a: P2, z: P2) => { const p = new Pen(b, {a, b: z}); return {p, W: length(p.f), holes: [] as Pt[][]}; };
  // nos. 126 and 128
  { const {p, W, holes} = mk([-2.29, 8.17], [4.99, 7.71]); wide(p, holes, 1.3); wide(p, holes, 4.95); vents(p, 0.4, 5.3);
    house(p, holes, {col: GREY, paint: [[0, 5.5]], shops: [{t0: 0.35, t1: 5.1, y0: 0.4, y1: 2.8, col: GREY, fascia: 0.35}], doors: [{t0: 5.8, t1: 6.5, leaf: OAK}]}, [1.3, 4.95], {pipe: W - 0.12}); body(b, p.f, K, [], SLOPE); }
  // nos. 130 and 132
  {
    const {p, W, holes} = mk([-12.34, 7.77], [-2.29, 8.17]); wide(p, holes, 1.05, 1.85); column(p, holes, 3.75); wide(p, holes, 7.25, 2.35); vents(p, 1.3, 9.2);
    house(p, holes, {col: GREY, paint: [[0.95, 9.6]], shops: [{t0: 1.2, t1: 4.1, y0: 0.7, y1: 2.8, col: GREY, fascia: 0.3}, {t0: 6.3, t1: 9.3, y0: 0.7, y1: 2.8, col: GREY, fascia: 0.3}], doors: [{t0: 0.12, t1: 0.82, leaf: OAK}, {t0: 4.75, t1: 5.6}]}, [0.95, 3.7, 7.2], {pipe: W - 0.1}); body(b, p.f, K, [], SLOPE);
  }
  // nos. 134 and 136 on the Admiraal de Ruijterweg quay: a parapet instead of a roof, long brick balconies on both sides of the corner
  {
    const R: P2[] = [[-18.75, 0.33], [-23.5, -2.45], [-26.46, 2.63], [-25.23, 5.57], [-19.92, 6.78], [-12.34, 7.77]], quay = 'Kostverlorenkade';
    const wall = (i: number, draw: (p: Pen, holes: Pt[][], W: number) => void, g: Ground) => {
      const {p, W, holes} = mk(R[i], R[i + 1]); draw(p, holes, W);
      brickFront(p, K, rect(0, W, 4.0, TOP), holes); p.box(0, W, TOP, TOP + 0.1, -0.3, 0.05, 'stone'); p.box(0, W, 3.3, 3.5, 0, 0.12, TRIM);
      ground(p, W, {...g, wall: K.wall, doors: g.doors?.map(d => ({...d, flat: true}))});
    };
    const lattice = (p: Pen, holes: Pt[][], t: number, low = 1) => { for (const s of [{sill: 8.6, head: 9.5}, {sill: 11.75, head: 12.65}, {sill: 14.6, head: 15.6}].slice(1 - low)) light(p, holes, t, 0.95, s, [0.5, 0.5], false); };
    const cafe: Ground = {col: GREY, paint: []};
    wall(0, (p, holes, W) => { for (const t of [1.3, 3.9]) for (const s of [...F, {sill: 14.4, head: 15.5}]) light(p, holes, t, 1.2, s, [0.5, 0.5], false); for (const y of [3.55, 6.75, 10.0]) parapet(p, 0.1, W, y); }, {...cafe, paint: [[0, 5.5]], street: quay, shops: [{t0: 1.2, t1: 5.0, y0: 0.6, y1: 2.7, col: GREY, fascia: 0.2}]});
    wall(1, (p, holes, W) => { for (const s of [...F, {sill: 14.2, head: 15.6}]) light(p, holes, 2.0, 1.3, s, [0.5, 0.5]); lattice(p, holes, W - 0.7); for (const y of [3.55, 6.75]) parapet(p, 0, 0.9, y); }, {...cafe, paint: [[0, 5.88]], street: quay, shops: [{t0: 0.6, t1: 5.2, y0: 0.6, y1: 2.7, col: GREY, fascia: 0.2}]});
    wall(2, (p, holes, W) => { const c = W / 2; for (const s of F) { light(p, holes, c, 1.4, s, [0.5, 0.5]); for (const e of [-1, 1]) light(p, holes, c + e * 1.12, 0.58, s, [1]); } light(p, holes, c, 1.4, {sill: 14.35, head: 15.45}, [0.5, 0.5]); }, {...cafe, paint: [[0, 3.19]], street: quay, shops: [{t0: 0.45, t1: 2.75, y0: 0.6, y1: 2.7, col: GREY, fascia: 0.2}]});
    wall(3, (p, holes, W) => { lattice(p, holes, 0.95); light(p, holes, 0.95, 1.1, {sill: 5.0, head: 6.4}, [0.5, 0.5], false); for (const s of [{sill: 4.2, head: 6.7}, F[1], F[2], {sill: 14.35, head: 15.45}]) light(p, holes, 4.6, 1.3, s, [0.5, 0.5], false); parapet(p, 0.1, W, 3.55); for (const y of [6.75, 10.0]) parapet(p, 3.9, W, y); }, {...cafe, paint: [[0, 5.45]], shops: [{t0: 0.8, t1: 3.9, y0: 0.6, y1: 2.7, col: GREY, fascia: 0.2}], doors: [{t0: 4.25, t1: 5.1}]});
    wall(4, (p, holes) => { for (const s of [{sill: 4.2, head: 6.7}, {sill: 7.5, head: 9.8}, {sill: 10.7, head: 12.9}]) { light(p, holes, 1.2, 1.3, s, [0.5, 0.5], false); light(p, holes, 3.9, 2.0, s, [0.2, 0.3, 0.3, 0.2], false); light(p, holes, 5.65, 0.65, {sill: s.head - 0.9, head: s.head - 0.2}, [1], false); } light(p, holes, 1.0, 1.3, {sill: 14.35, head: 15.45}, [0.5, 0.5], false); light(p, holes, 3.9, 0.95, {sill: 14.0, head: 15.05}, [0.5, 0.5], false); for (const y of [3.55, 6.75, 10.0]) parapet(p, 0, 6.3, y); p.box(2.55, 5.3, 15.4, 18.0, -1.1, 0.03, K.wall); p.box(2.5, 5.35, 18.0, 18.1, -1.15, 0.08, 'stone'); },
      {...cafe, paint: [[0, 6.35]], shops: [{t0: 0.4, t1: 6.0, y0: 0.6, y1: 2.7, col: GREY, fascia: 0.2}], doors: [{t0: 6.75, t1: 7.4, leaf: OAK}]});
    blockBody(b, [...R, [-13.0, -0.2]], [0, 1, 2, 3, 4], {eaves: TOP, roof: TOP, lean: 0.01}, K.wall, 'copper');
  }
}
