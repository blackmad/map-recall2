/**
 * Two rows of rented houses on the north side of the Zeeburgerdijk, each one design repeated:
 *  - 1889-1891 (model zeeburgerdijk-1889): eight houses of three bays with a cream cornice, a hoisting dormer and white-framed ground floor
 *    windows, alternately mirrored, in brick or painted grey; the corner house has shops below. Panden 0363100012: 159385, 102204, 162254,
 *    157471, 138574, 166344, 157030, 151981.
 *  - 1914 (models zeeburgerdijk-1914-west/-midden/-oost): twelve houses of 8.3 m, three bays with a balcony on each floor and a stair bay
 *    with pairs of narrow windows. The row is symmetrical: raised walls at both ends and in the middle, brick gables between, cornices
 *    with dormers elsewhere. Panden 074546, 083957, 123330, 141494 | 107958, 153934, 128400, 125164 | 073961, 233489 (double), 091478.
 *
 * Fronts: metre grid over city panoramas (CC BY 4.0), counted from 0.75 m under the pavement. Plan, roofs and the street's fall: BAG and
 * 3DBAG. Backs are plain.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, slab, type Col, type P2} from './modern-front-kit';
import {box as rect, each, extrude, frontFrame, lidDormer, paint, plain, span, sunk, type Light, type Plain} from './plain-front-kit';

type Strip = NonNullable<Plain['slabs']>[number];
/** The photo's zero under the pavement. */
const SUNK = 0.75;
/** A front line cut into houses: places along it, in the model's own frame. */
const along = (a: P2, c: P2) => { const {G} = frontFrame(a, c); return (t: number): P2 => G.A(t, 0); };

// ---- the row of 1889 ----
const W89 = 6.024, BAYS = [1.17, 2.95, 4.72];
/** Wall, and whether the door is on the right. */
const HOUSES89: {c: Col; flip?: boolean; foot?: Col}[] = [{c: 'ochre'}, {c: 'brick', flip: true, foot: 'red'}, {c: 'greyBrick', flip: true}, {c: 'sandstone'}, {c: 'brick', flip: true}, {c: 'ochre'}, {c: 'red'}];

function house89(b: BuildingTools, at: (t: number) => P2, t0: number, h: (typeof HOUSES89)[number]) {
  const L = W89 - 0.03, m = (t: number) => (h.flip ? L - t : t), sash = {w: 1.18, h: 1.95, bars: [1.2], edge: 0.1, sill: 'stone' as Col}, door = m(1.17);
  const v = plain(b, {a: at(t0), c: at(t0 + L), depth: 13.05, top: 14.6, wall: h.c, roofing: 'slate', ...(h.foot ? {foot: {h: 4.75, c: h.foot}} : {}),
    front: [...each(BAYS.map(m), [5.1, 7.92, 10.72], sash), ...each(BAYS.slice(1).map(m), [2.15], {w: 1.12, h: 2.1, bars: [1.35], edge: 0.1}), ...each(BAYS.slice(1).map(m), [0.88], {w: 1.1, h: 0.5, cols: 2, edge: 0.07}),
      {t: door, y: 1.12, w: 1.3, h: 2.2, cols: 2, back: 'bronze', depth: 0.3, edge: 0.07}, {t: door, y: 3.36, w: 1.3, h: 0.85, cols: 2, depth: 0.3, edge: 0.07}],
    back: each([1.4, 4.4], [2.1, 5.1, 7.9, 10.7], {w: 1.3, h: 1.8, cols: 2}),
    slabs: [[L / 2, 13.35, L, 0.62, 0.12, 'stone'], [L / 2, 13.97, L, 0.2, 0.3, 'stone'], [L / 2, 14.17, L, 0.47, 0.52, 'stone'], ...[0.25, 1.65, 3.02, 4.4, L - 0.25].map(t => [t, 13.45, 0.16, 0.52, 0.26, 'stone'] as Strip),
      [door, 0.3, 1.5, 0.4, 0.95, 'sandstone'], [door, 0.7, 1.5, 0.36, 0.55, 'sandstone'],
      ...BAYS.slice(1).map(m).flatMap(t => [[t - 0.7, 1.95, 0.24, 2.35, 0.09, 'stone'], [t + 0.7, 1.95, 0.24, 2.35, 0.09, 'stone'], [t, 4.3, 1.75, 0.3, 0.14, 'stone'], [t, 1.95, 1.16, 0.18, 0.13, 'stone']] as Strip[])],
    roof: {kind: 'pitched', ridge: 18.6, c: 'copper', across: true, hipL: 3.6, over: 0}});
  // keystones, dark brick heads and wall anchors
  for (const y of [5.1, 7.92, 10.72]) { for (const t of BAYS.map(m)) { paint(b, v.F, rect(t - 0.66, t + 0.66, y + 1.97, y + 2.13), 'bronze', 0.04); paint(b, v.F, rect(t - 0.1, t + 0.1, y + 1.97, y + 2.32), 'stone', 0.085); } for (const t of [0.28, 2.06, 3.84, L - 0.28]) paint(b, v.F, rect(t - 0.05, t + 0.05, y + 2.05, y + 2.5), 'bronze', 0.04); }
  lidDormer(b, v.G, {t: m(2.95), y: 14.62, w: 1.25, h: 1.42, v: 0.04, back: 1.5, beam: 'bronze'});
}
/** The corner house: six bays on the side street, three on the dyke, the shop's grey fascia round both. */
function corner89(b: BuildingTools, a: P2, c: P2) {
  const L = 6.55, D = 13.1, sash = {w: 1.18, h: 2.0, bars: [1.25], edge: 0.1, sill: 'stone' as Col}, Y = [4.1, 7.0, 9.85], side = [1.2, 3.15, 5.1, 7.75, 9.9, 11.7].map(t => D - t), front = [1.62, 3.62, 5.62];
  const v = plain(b, {a, c, depth: D, top: 13.6, wall: 'brick', roofing: 'slate',
    front: [...each(front, Y, sash), span(0.6, 2.5, 0.8, 2.0, {shop: true, frame: 'bronze', cols: 2}), span(2.75, 3.7, 0.8, 2.0, {back: 'bronze', frame: 'bronze'}), span(3.95, 5.75, 0.8, 2.0, {shop: true, frame: 'bronze', cols: 2})],
    left: [...each(side, Y, sash), ...([[0.4, 1.5], [6.0, 9.3], [9.6, 11.8]] as P2[]).map(([p, q]) => span(D - q, D - p, 0.8, 2.0, {shop: q - p > 1.4, frame: 'bronze', cols: Math.max(1, Math.round((q - p) / 1.1))})), span(D - 5.6, D - 2.2, 0.8, 2.0, {shop: true, frame: 'bronze', cols: 3})], back: each([1.6, 4.6], Y, {w: 1.3, h: 1.8, cols: 2}),
    slabs: [[L / 2, 2.95, L + 0.1, 0.95, 0.1, 'sandstone'], [L / 2, 12.55, L, 0.75, 0.12, 'stone'], [L / 2, 13.3, L + 0.4, 0.4, 0.42, 'stone']]});
  for (const [y, h, d, o] of [[2.95, 0.95, 0.1, 'sandstone'], [12.55, 0.75, 0.12, 'stone'], [13.3, 0.4, 0.42, 'stone']] as [number, number, number, Col][]) slab(b, v.left.f, D / 2, y, D, h, d, o);
  for (const [F, ts] of [[v.F, front], [v.left, side]] as const) for (const t of ts) for (const y of Y) paint(b, F, rect(t - 0.1, t + 0.1, y + 2.02, y + 2.3), 'stone', 0.05);
  // the low roof behind the cornice
  extrude(b, v.G, [[0.5, 13.6], [1.4, 14.55], [D - 0.1, 14.55], [D - 0.1, 13.6]], 'u', 1.4, L - 0.02, 'copper');
  const s = frontFrame(v.G.A(0, D), v.G.A(0, 0)).G;
  for (const t of [3.15, 9.7]) lidDormer(b, s, {t: D - t, y: 13.66, w: 1.6, h: 1.45, v: 0.12, back: 1.4, beam: 'bronze'});
  v.G.prism(b, [[2.6, 0.9], [3.7, 0.9], [3.7, 1.6], [2.6, 1.6]], 14.5, 15.4, 'brick', 'slate');
}

export function buildZeeburgerdijk1889(tools: BuildingTools) {
  const b = sunk(tools, SUNK), at = along([-1.43, 7.95], [47.23, 4.97]);
  corner89(b, at(0), at(6.54));
  HOUSES89.forEach((h, i) => house89(b, at, 6.57 + i * W89, h));
}

// ---- the row of 1914 ----
/** What stands on the ground floor: homes, a shop front of one of two kinds, or workshop doors. */
type Ground = 'home' | 'practice' | 'cafe' | 'black' | 'garage' | 'green';
/** The top: a cornice with dormers, a raised wall over the three bays, a half gable over the stair bay, or the raised wall with a sloping shoulder. */
type Top = 'cornice' | 'raised' | 'gable' | 'shoulder';
type House14 = {flip?: boolean; top: Top; ground: Ground; dormers?: number[]};
/** The whole row from the west; places are for a stair bay on the right. */
const ROW14: House14[] = [
  {top: 'raised', ground: 'home'}, {flip: true, top: 'cornice', ground: 'home', dormers: [2.3, 7.5]}, {top: 'gable', ground: 'practice', dormers: [1.8]},
  {flip: true, top: 'gable', ground: 'cafe', dormers: [2.0]}, {top: 'cornice', ground: 'home', dormers: [2.72, 7.0]}, {flip: true, top: 'shoulder', ground: 'home'},
  {flip: true, top: 'shoulder', ground: 'home'}, {top: 'cornice', ground: 'home', dormers: [4.9]}, {top: 'gable', ground: 'home', dormers: [2.72]},
  {flip: true, top: 'gable', ground: 'black', dormers: [2.72]}, {top: 'cornice', ground: 'garage', dormers: [1.8, 7.0]}, {flip: true, top: 'raised', ground: 'green'}];
const X = [1.0, 2.72, 4.78], STAIR = [6.95, 7.72], FLOORS = [4.6, 7.6, 10.6], SPLIT = 5.9;

function house14(b: BuildingTools, at: (t: number) => P2, t0: number, L: number, h: House14) {
  const m = (t: number) => (h.flip ? L - t : t), big = {w: 1.2, h: 2.1, bars: [1.45], edge: 0.1, sill: 'stone' as Col};
  const main: Light[] = [...each([X[0], X[2]], FLOORS, big), ...FLOORS.map(y => ({t: X[1], y: y - 0.2, w: 1.15, h: 2.3, cols: 2, bars: [1.65], edge: 0.1}))];
  const stairs: Light[] = each(STAIR, FLOORS.map(y => y + 0.52), {w: 0.5, h: 1.55, bars: [1.05], edge: 0.07, sill: 'stone'}), doors: Light[] = STAIR.flatMap(t => [{t, y: 0.78, w: 0.74, h: 2.05, back: 'bronze', edge: 0.07, depth: 0.2}, {t, y: 2.88, w: 0.74, h: 0.78, edge: 0.07, cols: 2, depth: 0.2}] as Light[]);
  const low: Light[] = {home: each(X, [1.35], {w: 1.2, h: 2.35, bars: [1.6], edge: 0.1, sill: 'stone' as Col}),
    practice: [span(0.25, 5.3, 0.95, 2.7, {frame: 'stone', cols: 3, edge: 0.14, bar: 0.14})], cafe: [span(0.3, 2.35, 1.0, 2.0, {frame: 'bronze', shop: true}), span(2.45, 3.2, 0.78, 2.2, {frame: 'bronze', back: 'bronze'}), span(3.3, 5.35, 1.0, 2.0, {frame: 'bronze', shop: true})],
    black: [span(0.35, 2.9, 0.78, 2.7, {frame: 'bronze', back: 'bronze', cols: 3}), span(3.4, 5.5, 0.78, 2.7, {frame: 'bronze', back: 'bronze', cols: 2})],
    garage: [span(0.35, 3.3, 0.78, 2.75, {frame: 'stone', back: 'bronze', cols: 4, bar: 0.04}), span(3.95, 6.3, 0.78, 2.75, {frame: 'stone', back: 'bronze', cols: 3, bar: 0.04})],
    green: [span(0.4, 3.2, 0.78, 2.75, {frame: 'stone', back: 'green', cols: 2, bar: 0.04}), span(4.1, 6.3, 0.78, 2.75, {frame: 'stone', back: 'green', cols: 2, bar: 0.04})]}[h.ground];
  const wide = h.ground === 'garage' || h.ground === 'green', ground = [...low, ...(wide ? doors.slice(2).map(l => ({...l, t: 7.35})) : doors)];
  // the front in one or two walls: under the cornice, and where it rises
  const tall: P2 | null = h.top === 'raised' ? [0, SPLIT] : h.top === 'gable' ? [SPLIT + 0.35, L] : h.top === 'shoulder' ? [0, SPLIT] : null, cut = tall ? (tall[0] ? tall[0] : tall[1]) : 0;
  const parts: {p: number; q: number; up: boolean}[] = tall ? (tall[0] ? [{p: 0, q: cut, up: false}, {p: cut, q: L, up: true}] : [{p: 0, q: cut, up: true}, {p: cut, q: L, up: false}]) : [{p: 0, q: L, up: false}];
  const all = [...main, ...stairs, ...ground], top = h.top === 'raised' ? 16.55 : 15.05;
  for (const {p, q, up} of parts) {
    // a door wider than its part's end belongs to the part that holds its middle; `cut` keeps clear of every window above
    const [u0, u1] = h.flip ? [L - q, L - p] : [p, q], g0 = u0 + (u0 > 0.01 ? 0.012 : 0), g1 = u1 - (u1 < L - 0.01 ? 0.012 : 0), w = g1 - g0, mine = all.filter(l => l.t > p && l.t < q).map(l => ({...l, t: m(l.t) - g0}));
    const attic: Light[] = !up ? [] : h.top === 'raised' ? [{t: m(1.05) - g0, y: 13.8, w: 0.6, h: 1.2, bars: [0.85], edge: 0.08}, {t: m(2.72) - g0, y: 13.8, w: 1.15, h: 1.2, cols: 2, bars: [0.85], edge: 0.08}, {t: m(4.4) - g0, y: 13.8, w: 0.6, h: 1.2, bars: [0.85], edge: 0.08}]
      : h.top === 'gable' ? [{t: m(7.3) - g0, y: 13.75, w: 0.85, h: 1.18, cols: 2, edge: 0.08}] : each([m(X[1]) - g0, m(1.0) - g0], [13.8], {w: 0.85, h: 1.15, cols: 2, edge: 0.08});
    const v = plain(b, {a: at(t0 + g0), c: at(t0 + g1), depth: 9.45, top: up ? top : 13.95, wall: 'brick', roofing: 'slate', front: [...mine, ...attic], back: p === 0 ? each([1.6, 4.2].map(t => (h.flip ? w - t : t)), [1.5, 4.6, 7.6, 10.6], {w: 1.5, h: 1.9, cols: 2}) : [],
      slabs: up ? (h.top === 'gable' ? [] : h.top === 'raised' ? [[w / 2, 16.42, w + 0.02, 0.26, 0.2, 'stone']] : []) : [[w / 2, 13.62, w, 0.16, 0.14, 'stone'], [w / 2, 13.78, w, 0.27, 0.5, 'stone']]});
    if (!up) { extrude(b, v.G, [[0.02, 13.96], [1.75, 15.75], [9.4, 15.75], [9.4, 13.96]], 'u', 0.01, w - 0.01, 'copper'); for (const t of h.dormers ?? []) if (t > p && t < q) lidDormer(b, v.G, {t: m(t) - g0, y: 14.06, w: 1.4, h: 1.4, v: 0.05, back: 1.7, beam: 'bronze'}); }
    else if (h.top === 'gable') {
      // half a gable: the neighbour has the other half
      const far = h.flip ? 0 : w, near = h.flip ? w : 0; extrude(b, v.G, [[near, 15.06], [far, 15.06], [far, 17.35]], 'v', 0, 2.4, 'brick');
      for (const [v0, v1, c] of [[-0.06, 0.3, 'stone'], [0.31, 2.45, 'copper']] as [number, number, Col][]) extrude(b, v.G, [[near, 15.08], [far, 17.37], [far, 17.52], [near, 15.23]], 'v', v0, v1, c);
      extrude(b, v.G, [[near, 15.06], [far, 15.06], [far, 15.75], [near, 15.75]], 'v', 2.46, 9.4, 'copper');
    } else if (h.top === 'shoulder') {
      const inner = h.flip ? w : 0, outer = h.flip ? 0 : w, k = h.flip ? -1 : 1, s = [[outer, 15.06], [inner, 15.06], [inner, 16.55], [outer - k * 1.7, 16.55]] as P2[];
      extrude(b, v.G, s, 'v', 0, 2.2, 'brick'); extrude(b, v.G, [[outer, 15.06], [inner, 15.06], [inner, 15.75], [outer, 15.75]], 'v', 2.21, 9.4, 'copper');
      extrude(b, v.G, [[outer - k * 1.75, 16.56], [inner, 16.56], [inner, 16.7], [outer - k * 1.75, 16.7]], 'v', -0.08, 2.25, 'stone');
    }
    // white blocks at the corners of every window head
    for (const l of mine) if (l.y > 4 || h.ground === 'home') if (l.back === undefined && l.y !== 2.88) for (const s of [-1, 1]) { const x = l.t + s * (l.w / 2 + 0.1); if (x > 0.1 && x < w - 0.1) paint(b, v.F, rect(x - 0.09, x + 0.09, l.y + l.h - 0.08, l.y + l.h + 0.26), 'stone', 0.04); }
    if (p === 0) for (const y of FLOORS) balcony(b, v.F, m(X[1]) - g0 - 1.0, 2.0, 0.72, y - 0.24, {slab: 'sandstone', rail: 'bronze', slabT: 0.14, railH: 0.95});
    if (p === 0 && h.ground === 'cafe') slab(b, v.F.f, m(2.82) - g0, 3.25, 5.2, 0.5, 0.12, 'stone');
    if (p === 0 && wide) for (const t of [1.82, 5.12]) slab(b, v.F.f, Math.min(w - 1.2, Math.max(1.2, m(t) - g0)), 3.56, 2.3, 0.22, 0.08, 'stone');
  }
}
/** Houses `from` to `to` of the row, each on its own pavement: `fall` is how far that lies under the first pand's. */
function row14(tools: BuildingTools, a: P2, c: P2, from: number, fall: number[]) {
  const at = along(a, c), W = Math.hypot(c[0] - a[0], c[1] - a[1]) / fall.length; fall.forEach((d, i) => house14(sunk(tools, SUNK + d, -0.48), at, i * W, W - 0.03, ROW14[from + i]));
}
export const buildZeeburgerdijk1914West = (b: BuildingTools) => row14(b, [-4.05, 4.92], [29.34, 3.59], 0, [0, 0.16, 0.33, 0.46]);
export const buildZeeburgerdijk1914Midden = (b: BuildingTools) => row14(b, [-3.96, 4.91], [29.25, 3.59], 4, [0, 0.12, 0.3, 0.45]);
export const buildZeeburgerdijk1914Oost = (b: BuildingTools) => row14(b, [-3.97, 4.92], [29.45, 3.59], 8, [0, 0.27, 0.36, 0.44]);
