/**
 * New-build blocks (2000 on) written down as rows of designs, one line a house: the Houthavens islands and any later
 * district like them (David 2026-12-23: "all these houses need quick custom builds").
 *
 * A Row is a strip of building between a front line and a rear line, cut into houses from the viewer's left. A house has a
 * front and a rear Design; a design is a grid read off a straightened street photo: floor heights, window sills and heads,
 * and one column of letters per window bay, ground floor first. The kit closes the volume (side steps, roof, soffits), cuts
 * every opening into the wall and hangs the balconies. A design used twice is the same constant used twice.
 *
 * Letters: w window, t window to the floor, j the same behind a rail, b the same with a balcony before it, l a loggia with
 * a rail, g glazing from pavement to ceiling, d a door, p a blind panel, G a slatted gate, o a small high window, . nothing.
 *
 * Points are local metres, x east and y north of ORIGIN (4.885 E, 52.394 N), a line's first point on the viewer's left seen
 * from outside. No Node imports: the kit can run in the browser.
 */
import type {BuildingTools} from './cultural-builders';
import {raisedLettering} from './ornament-kit';
import {put} from './nearbar-kit';
import {addPolys, face, flushFaces, planFrame, resetFaces, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';

export const ORIGIN = {lng: 4.885, lat: 52.394, mx: 111320 * Math.cos(52.394 * Math.PI / 180), my: 111250};
/** Local metres -> the model's native [x east, z south] about its anchor. */
export const placer = (anchor: readonly number[]) => {
  const ax = (anchor[0] - ORIGIN.lng) * ORIGIN.mx, ay = (anchor[1] - ORIGIN.lat) * ORIGIN.my;
  return (p: P2): P2 => [p[0] - ax, ay - p[1]];
};

export type Glaze = {
  /** window frame colour, its width, panes across, heights of transoms as shares of the opening */
  frame?: Col; edge?: number; cols?: number; /** mullions at these shares of the width instead of even panes, and short transoms [from, to, height] in shares */ mull?: number[]; ticks?: [number, number, number][]; bars?: number[]; depth?: number; glass?: Col;
  /** a band round the opening: width, how far it stands out, colour; `head`/`sill` only over or under it */
  surround?: [number, number, Col]; head?: [number, number, Col]; sill?: [number, number, Col];
};
export type RailKind = 'bars' | 'glass' | 'solid' | 'none';
export type Column = {
  /** centre and width along the house, in metres from its left */ t: number; w: number;
  /** one letter per storey, ground first */ s: string;
} & Glaze & {
  /** balcony or loggia: depth, width when wider than the opening, rail */ deep?: number; bw?: number; shift?: number; rail?: RailKind; railC?: Col; slab?: Col;
  /** share of a loggia's back that is glass (default 0.9) */ back?: Col;
};
export type Item = {t: number; w: number; y: [number, number]; /** `loggia`: a recess with glazing at its back and a rail; `balcony`: glazing to the floor behind a slab with a rail; `bay`: a glazed
   * box standing `deep` out of the wall; `hollow`: a recess with a bare back */
  kind?: 'window' | 'panel' | 'door' | 'gate' | 'void' | 'loggia' | 'balcony' | 'bay' | 'hollow'} & Glaze & {c?: Col; deep?: number; rail?: RailKind; railC?: Col; railH?: number; slab?: Col; bw?: number; shift?: number; /** an arched head: its rise in metres */ arch?: number;
  /** a French-window rail across the opening's foot, just before the wall: its kind, colour and height; with a fourth number it stands between the jambs, that far in */ guard?: [RailKind, Col, number, number?]};
export type Design = Omit<Glaze, 'cols'> & {
  wall: Col;
  /** finished floors, ground first; the last entry is the underside of the parapet zone */ floors: number[];
  /** sill and head per storey as heights over that storey's floor (one pair for all, or one per storey) */ win?: [number, number] | [number, number][];
  cols: Column[];
  /** openings at stated places, in metres from the left and over the street */ items?: Item[];
  /** the colour of the wall up to a height, or between two */ base?: [number, Col]; zones?: [number, number, Col][];
  /** bands and piers: from, to (along), from, to (up), how far out, colour */ boxes?: [number, number, number, number, number, Col][];
  /** panes across, from an opening's width */ colsPerWindow?: (w: number) => number;
  railC?: Col; rail?: RailKind; /** metres between the bars of a rail (0.2) */ railStep?: number; /** paint-thin boxes (5 cm or less) lose their hidden end faces */ thin?: boolean; slab?: Col; panel?: Col; door?: Col; gate?: Col; soffit?: Col;
  /** the coping along the top: height, how far out, colour */ coping?: [number, number, Col]; /** close the coping's back, for long walls that turn a corner */ copingBack?: boolean;
  /** anything the letters cannot say (a frame of loggias, balcony posts, a wavy parapet), drawn on the finished wall */ extra?: (b: BuildingTools, F: FR) => void;
};
export type Penthouse = {
  /** set back from the front and the rear wall, height over the roof, wall colour */ front: number; rear: number; h: number; wall: Col;
  /** share glazed (front and rear) and the pane width */ glazed?: number; pane?: number; frame?: Col; /** roof edge standing out */ eave?: number; eaveC?: Col;
  /** terrace rail on the front or rear parapet */ rail?: RailKind; railC?: Col; left?: number; right?: number;
};
export type House = {
  w: number; top: number; front: Design; rear?: Design; pent?: Penthouse;
  /** the street runs under it: from, to along the front, clear height */ passage?: [number, number, number];
  /** a spout gable on the front (and rear): ridge height over `top`, width of its flat tip */ gable?: {h: number; tip: number; /** upright shoulders before the slope begins */ eave?: number; /** windows standing wholly over `top`, in the gable */ win?: Item[]; coping?: Col; rear?: boolean; roof?: Col};
  /** width at the rear when the rear line is cut elsewhere */ rw?: number;
};
export type Side = Design | 'plain' | 'none';
export type Row = {front: [P2, P2]; rear: [P2, P2]; houses: House[]; left?: Side; right?: Side; roof?: Col; /** foot of the walls, when a quay wall drops to the water */ foot?: number; /** foot of the rear wall when it differs */ rearFoot?: number;
  /** foot of the front wall when it differs */ frontFoot?: number; /** metres the street walls run on under `foot`, for a street that falls away */ sink?: number};

const lerp = (a: P2, c: P2, u: number): P2 => [a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u];
const G = planFrame([0, 0], [1, 0], [0, 1]);
type Q3 = [number, number, number];
const rect = (t0: number, t1: number, y0: number, y1: number, o: number): {pts: Q3[]} => ({pts: [[t0, y0, o], [t1, y0, o], [t1, y1, o], [t0, y1, o]]});

/** A closed box on a wall: along t0..t1, up y0..y1, out o0..o1 (the back is left off when it stands on the wall). */
export function box(b: BuildingTools, F: FR, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: Col, ends = true) {
  const q: {pts: Q3[]}[] = [rect(t0, t1, y0, y1, o1),
    {pts: [[t0, y1, o1], [t1, y1, o1], [t1, y1, o0], [t0, y1, o0]]}, {pts: [[t0, y0, o0], [t1, y0, o0], [t1, y0, o1], [t0, y0, o1]]},
    {pts: [[t0, y0, o0], [t0, y0, o1], [t0, y1, o1], [t0, y1, o0]]}, {pts: [[t1, y0, o1], [t1, y0, o0], [t1, y1, o0], [t1, y1, o1]]}];
  if (!ends) q.length = 3;
  if (Math.abs(o0) > 1e-6) q.push({pts: [[t1, y0, o0], [t0, y0, o0], [t0, y1, o0], [t1, y1, o0]]});
  addPolys(b, F.f, q, c);
}
/** A cut window: the pane in its reveal and one flat frame 5 cm before it (about 28 triangles). */
export function pane(b: BuildingTools, F: Face, t0: number, t1: number, y0: number, y1: number, g: Glaze, back?: Col) {
  const d = g.depth ?? 0.18, e = g.edge ?? 0.08, o = -d + 0.05, fr = g.frame ?? 'frame';
  F.holes.push({t0, t1, y0, y1, depth: d, back: back ?? g.glass ?? 'glass'});
  const q = [rect(t0, t1, y0, y0 + e, o), rect(t0, t1, y1 - e, y1, o), rect(t0, t0 + e, y0 + e, y1 - e, o), rect(t1 - e, t1, y0 + e, y1 - e, o)];
  const n = g.cols ?? 1, m = e * 0.9;
  for (const u of g.mull ?? Array.from({length: n - 1}, (_, k) => (k + 1) / n)) { const t = t0 + (t1 - t0) * u; q.push(rect(t - m / 2, t + m / 2, y0 + e, y1 - e, o)); }
  for (const u of g.bars ?? []) { const y = y0 + (y1 - y0) * u; q.push(rect(t0 + e, t1 - e, y - m / 2, y + m / 2, o + 0.004)); }
  for (const [a, z, u] of g.ticks ?? []) { const y = y0 + (y1 - y0) * u; q.push(rect(t0 + (t1 - t0) * a, t0 + (t1 - t0) * z, y - m / 2, y + m / 2, o + 0.004)); }
  addPolys(b, F.f, q, fr);
  if (g.surround) { const [w, p, c] = g.surround, f = y0 < 0 ? y0 - w : Math.max(0, y0 - w); box(b, F, t0 - w, t0, f, y1 + w, 0, p, c); box(b, F, t1, t1 + w, f, y1 + w, 0, p, c); box(b, F, t0, t1, y1, y1 + w, 0, p, c, false); if (y0 > w || y0 < 0) box(b, F, t0, t1, y0 - w, y0, 0, p, c, false); }
  if (g.head) box(b, F, t0 - 0.08, t1 + 0.08, y1, y1 + g.head[0], 0, g.head[1], g.head[2]);
  if (g.sill) box(b, F, t0 - 0.05, t1 + 0.05, y0 - g.sill[0], y0, 0, g.sill[1], g.sill[2]);
}
/** A rail along the front (and the ends) of a slab standing `out` m from the wall. */
export function rail(b: BuildingTools, F: FR, t0: number, t1: number, y: number, out: number, kind: RailKind, c: Col, ends = true, h = 1.05, step = 0.2) {
  if (kind === 'none') return;
  /* the exporter's materials are double-sided: one sheet is seen from both sides */
  const two = (pts: Q3[], col: Col) => addPolys(b, F.f, [{pts}], col);
  const run = (a: [number, number], z: [number, number]) => {
    const at = (u: number, yy: number): Q3 => [a[0] + (z[0] - a[0]) * u, yy, a[1] + (z[1] - a[1]) * u], L = Math.hypot(z[0] - a[0], z[1] - a[1]);
    if (kind === 'solid') { two([at(0, y), at(1, y), at(1, y + h), at(0, y + h)], c); return; }
    two([at(0, y + h - 0.07), at(1, y + h - 0.07), at(1, y + h), at(0, y + h)], c);
    if (kind === 'glass' && L > 12) { /* panels with a joint */ const n = Math.round(L / 3), g = 0.02 / L; for (let k = 0; k < n; k++) { const p = k / n + g, q = (k + 1) / n - g; two([at(p, y + 0.08), at(q, y + 0.08), at(q, y + h - 0.07), at(p, y + h - 0.07)], 'canopyGlass'); } return; }
    if (kind === 'glass') { two([at(0, y + 0.08), at(1, y + 0.08), at(1, y + h - 0.07), at(0, y + h - 0.07)], 'canopyGlass'); return; }
    two([at(0, y + 0.08), at(1, y + 0.08), at(1, y + 0.13), at(0, y + 0.13)], c);
    const n = Math.max(2, Math.round(L / step)), e = 0.018 / L;
    for (let k = 0; k <= n; k++) { const u = Math.min(1 - e, Math.max(e, k / n)); two([at(u - e, y + 0.13), at(u + e, y + 0.13), at(u + e, y + h - 0.07), at(u - e, y + h - 0.07)], c); }
  };
  run([t0, out], [t1, out]);
  if (ends && out > 0.15) { run([t0, 0], [t0, out]); run([t1, out], [t1, 0]); }
}

/** A glazed box hung on the wall: cheeks, top and bottom in `c`, a framed pane at the front. */
export function bayBox(b: BuildingTools, F: FR, t0: number, t1: number, y0: number, y1: number, D: number, c: Col, g: Glaze) {
  addPolys(b, F.f, [{pts: [[t0, y1, D], [t1, y1, D], [t1, y1, 0], [t0, y1, 0]]}, {pts: [[t0, y0, 0], [t1, y0, 0], [t1, y0, D], [t0, y0, D]]},
    {pts: [[t0, y0, 0], [t0, y0, D], [t0, y1, D], [t0, y1, 0]]}, {pts: [[t1, y0, D], [t1, y0, 0], [t1, y1, 0], [t1, y1, D]]}], c);
  const S = face(sub(F, t0, t1 - t0, D), y0, y1, c);
  pane(b, S, 0.08, S.len - 0.08, y0 + 0.12, y1 - 0.12, {...g, depth: 0.08, edge: 0.06});
}
/** A volume on any plan hung on a wall (a V-shaped bay, a tapering balcony slab): `plan` runs from the viewer's left to right as [along, out], its ends
 *  on the wall. `glaze` cuts a pane between the stated heights in every front longer than a metre; `rail` runs along the edge on top. */
export function prow(b: BuildingTools, F: FR, plan: [number, number][], y0: number, y1: number, c: Col, o: {glaze?: [number, number][]; g?: Glaze; margin?: number; rail?: RailKind; railC?: Col; railH?: number; top?: Col} = {}) {
  const w = plan.map(([t, u]): P2 => [F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * u, F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * u]);
  for (let k = 0; k + 1 < w.length; k++) {
    const S = G.fr(w[k], w[k + 1]), m = o.margin ?? 0.14;
    if (o.glaze && S.len > 1) { const f = face(S, y0, y1, c); for (const [a, z] of o.glaze) pane(b, f, m, S.len - m, a, z, {depth: 0.1, ...o.g}); } else wall(b, S, y0, y1, c);
    if (o.rail) rail(b, S, 0.02, S.len - 0.02, y1, -0.05, o.rail, o.railC ?? 'bronze', false, o.railH ?? 1.05);
  }
  G.capUp(b, w, y1, o.top ?? c); G.capDown(b, w, y0, c);
}
/** Upright ribs on a wall (pleated brick, standing seams), left out where an opening [t0, t1, y0, y1] is. */
export function ribs(b: BuildingTools, F: FR, t0: number, t1: number, y0: number, y1: number, step: number, w: number, out: number, c: Col, skip: [number, number, number, number][] = []) {
  const q: {pts: Q3[]}[] = [], n = Math.round((t1 - t0) / step);
  for (let k = 0; k <= n; k++) {
    const t = t0 + w / 2 + (t1 - t0 - w) * k / n, a = t - w / 2, z = t + w / 2;
    let runs: [number, number][] = [[y0, y1]];
    for (const [s0, s1, u0, u1] of skip) if (z > s0 - 0.03 && a < s1 + 0.03) runs = runs.flatMap(([p, r]): [number, number][] => u1 <= p || u0 >= r ? [[p, r]] : [[p, u0 - 0.05], [u1 + 0.05, r]]).filter(([p, r]) => r - p > 0.15) as [number, number][];
    for (const [p, r] of runs) q.push(rect(a, z, p, r, out), {pts: [[a, p, 0], [a, p, out], [a, r, out], [a, r, 0]]}, {pts: [[z, p, out], [z, p, 0], [z, r, 0], [z, r, out]]}, {pts: [[a, r, out], [z, r, out], [z, r, 0], [a, r, 0]]});
  }
  addPolys(b, F.f, q, c);
}
/** The wall frame between two local points, seen from outside. */
export const front = (at: (p: P2) => P2, a: P2, c: P2): FR => G.fr(at(a), at(c));
/** Openings on a grid: columns as [middle, width], storeys as [foot, head]. */
export const grid = (cols: [number, number][], rows: [number, number][], more: Partial<Item> = {}): Item[] => rows.flatMap(y => cols.map(([t, w]) => ({t, w, y, ...more})));
/** `n` storeys `step` apart, the first from y0 to y1. */
export const storeys = (y0: number, y1: number, step: number, n: number): [number, number][] => Array.from({length: n}, (_, k) => [y0 + k * step, y1 + k * step]);

/** Draws design `d` on the wall F between y0 and y1; `t` of the design is scaled when the wall is a little longer or shorter. */
export function dress(b: BuildingTools, F: FR, d: Design, y0: number, y1: number, o: {passage?: [number, number, number]; depth?: number} = {}) {
  const cuts = [...new Set([y0, ...(d.base ? [d.base[0]] : []), ...(d.zones ?? []).flatMap(z => [z[0], z[1]]), y1])].filter(y => y >= y0 && y <= y1).sort((p, q) => p - q);
  const colourAt = (y: number): Col => (d.zones ?? []).find(z => y > z[0] && y < z[1])?.[2] ?? (d.base && y < d.base[0] ? d.base[1] : d.wall);
  const faces: Face[] = [];
  const holes: Item[] = [], fl = d.floors, n = fl.length - 1;
  const winAt = (k: number): [number, number] => { const w = d.win ?? [0.9, 2.5]; return Array.isArray(w[0]) ? (w as [number, number][])[Math.min(k, w.length - 1)] : w as [number, number]; };
  const later: (() => void)[] = [];
  // an opening written down by hand that cannot be cut is named; a letter of a repeated column just stays out
  const add = (it: Item, stated = false) => {
    const no = (what: string) => { if (stated) dropped(what, it); };
    if (it.t - it.w / 2 < 0.04 || it.t + it.w / 2 > F.len - 0.04) return no(`past the end of its wall (${F.len.toFixed(2)})`);
    if (it.y[1] > y1 - 0.08) return no(`over the top of its wall (${y1.toFixed(2)})`);
    if (o.passage && it.t + it.w / 2 > o.passage[0] - 0.05 && it.t - it.w / 2 < o.passage[1] + 0.05 && it.y[0] < o.passage[2] + 0.1) return;
    if (holes.some(h => it.t - it.w / 2 < h.t + h.w / 2 + 0.02 && it.t + it.w / 2 > h.t - h.w / 2 - 0.02 && it.y[0] < h.y[1] + 0.02 && it.y[1] > h.y[0] - 0.02)) return no('over another opening');
    holes.push(it);
  };
  for (const it of d.items ?? []) add({...it}, true);
  for (const c of d.cols) for (let k = 0; k < Math.min(n, c.s.length); k++) {
    const L = c.s[k], f = fl[k], next = fl[k + 1], [sill, head] = winAt(k), {t, w, s, deep, bw, shift, rail: rk0, railC, slab, back, ...own} = c;
    const g: Glaze = own, rk = rk0 ?? d.rail ?? 'bars', rc = railC ?? d.railC ?? 'bronze', sc = slab ?? d.slab ?? 'concrete';
    const low = f + (k ? 0.12 : 0.06);
    if (L === 'w') add({t, w, y: [f + sill, f + head], ...g});
    else if (L === 'o') add({t, w, y: [f + Math.max(sill, head - 0.8), f + head], ...g});
    else if (L === 't') add({t, w, y: [low, f + head], ...g});
    else if (L === 'g') add({t, w, y: [low, Math.min(next - 0.25, f + head + 0.2)], ...g});
    else if (L === 'd') add({t, w, y: [f + 0.03, f + Math.min(head, 2.5)], kind: 'door', ...g});
    else if (L === 'p') add({t, w, y: [f + sill, f + head], kind: 'panel', ...g});
    else if (L === 'G') add({t, w, y: [f + 0.03, f + head], kind: 'gate', ...g});
    else if (L === 'j') { add({t, w, y: [low, f + head], ...g}); later.push(() => rail(b, F, t - w / 2 - 0.04, t + w / 2 + 0.04, low, 0.08, rk, rc, false, 0.95)); }
    else if (L === 'b') {
      add({t, w, y: [low, f + head], ...g});
      const B = bw ?? w + 0.6, m = Math.min(F.len - 0.05, Math.max(0.05, t + (shift ?? 0) - B / 2)), e = Math.min(F.len - 0.05, m + B), D = deep ?? 1.4;
      later.push(() => { box(b, F, m, e, f - 0.14, f + 0.06, 0, D, sc); rail(b, F, m + 0.04, e - 0.04, f + 0.06, D - 0.05, rk, rc); });
    } else if (L === 'l') {
      const D = deep ?? 1.5, y: [number, number] = [f + 0.06, next - 0.28];
      if (y[1] > y1 - 0.08) continue;
      add({t, w, y, kind: 'void', deep: D, c: back ?? d.wall, ...g});
      later.push(() => rail(b, F, t - w / 2 + 0.02, t + w / 2 - 0.02, f + 0.06, -0.06, rk, rc, false));
    }
  }
  if (o.passage) holes.push({t: (o.passage[0] + o.passage[1]) / 2, w: o.passage[1] - o.passage[0], y: [y0, o.passage[2]], kind: 'void', deep: -1});
  for (let i = 0; i + 1 < cuts.length; i++) faces.push(face(F, cuts[i], cuts[i + 1], colourAt((cuts[i] + cuts[i + 1]) / 2)));
  for (const h of holes) {
    const t0 = h.t - h.w / 2, t1 = h.t + h.w / 2, g: Glaze = {frame: d.frame, edge: d.edge, depth: d.depth, glass: d.glass, surround: d.surround, head: d.head, sill: d.sill, bars: d.bars, ...Object.fromEntries(Object.entries(h).filter(([k, v]) => v !== undefined && !['t', 'w', 'y', 'kind', 'c', 'deep', 'rail', 'railC', 'railH', 'slab', 'bw', 'shift', 'arch', 'guard'].includes(k)))};
    if (h.guard) { const [k, c, hh, into] = h.guard; later.push(() => into ? rail(b, F, t0 + 0.01, t1 - 0.01, h.y[0], -into, k, c, false, hh) : rail(b, F, t0 - 0.05, t1 + 0.05, h.y[0], 0.07, k, c, false, hh)); }
    const on = faces.filter(f => h.y[0] < f.y1 - 1e-6 && h.y[1] > f.y0 + 1e-6);
    // an opening over a colour change is cut in the wall of the zone that holds most of it, and only the hole in the others
    const main = on.slice().sort((p, q) => Math.min(q.y1, h.y[1]) - Math.max(q.y0, h.y[0]) - (Math.min(p.y1, h.y[1]) - Math.max(p.y0, h.y[0])))[0];
    if (!main) { dropped('above or below its wall', h as Item); continue; }
    if (t0 < 0 || t1 > F.len) dropped(`past the end of its wall (${F.len.toFixed(2)})`, h as Item);
    if (h.arch) for (const e of [t0, t1]) { // the two corners over an arch, in the plane of the wall
      const s = e === t0 ? 1 : -1, c: Q3 = [e, h.y[1], 0], p = Array.from({length: 6}, (_, k): Q3 => { const a = Math.PI / 2 * k / 5; return [e + s * h.w / 2 * (1 - Math.cos(a)), h.y[1] - h.arch! * (1 - Math.sin(a)), 0]; });
      addPolys(b, F.f, p.slice(1).map((q, k) => ({pts: s > 0 ? [c, p[k], q] : [c, q, p[k]]})) as never, main.c);
    }
    if (h.kind === 'bay') { bayBox(b, F, t0, t1, h.y[0], h.y[1], h.deep ?? 0.6, h.c ?? d.panel ?? 'concrete', {...g, cols: g.cols ?? 2}); continue; }
    if (h.kind === 'balcony') {
      const D = h.deep ?? 1.5, B = h.bw ?? h.w + 0.5, m = Math.max(0.02, h.t + (h.shift ?? 0) - B / 2), e = Math.min(F.len - 0.02, m + B), y = h.y[0], rc = h.railC ?? d.railC ?? 'bronze';
      later.push(() => { box(b, F, m, e, y - 0.26, y - 0.05, 0, D, h.slab ?? d.slab ?? 'concrete'); rail(b, F, m + 0.04, e - 0.04, y - 0.05, D - 0.05, h.rail ?? d.rail ?? 'bars', rc, true, h.railH ?? 1.05, d.railStep); });
    }
    if (h.kind === 'hollow') { main.holes.push({t0, t1, y0: h.y[0], y1: h.y[1], depth: h.deep ?? 0.5, back: h.c ?? d.wall}); continue; }
    if (h.kind === 'void' || h.kind === 'loggia') {
      if (h.kind === 'loggia') later.push(() => rail(b, F, t0 + 0.02, t1 - 0.02, h.y[0], -0.06, h.rail ?? d.rail ?? 'bars', h.railC ?? d.railC ?? 'bronze', false, h.railH ?? 1.05, d.railStep));
      const D = h.deep === -1 ? (o.depth ?? 10) : h.deep ?? 1.5;
      for (const f of on) f.holes.push({t0, t1, y0: Math.max(h.y[0], f.y0), y1: Math.min(h.y[1], f.y1), depth: h.deep === -1 && !o.depth ? 0 : D, back: null, ...(d.soffit ? {reveal: d.soffit} : {})});
      if (h.deep === -1) continue;
      const S = sub(F, t0, t1 - t0, -D), B = face(S, h.y[0], h.y[1], h.c ?? d.wall), m = 0.12;
      pane(b, B, m, S.len - m, h.y[0] + 0.08, h.y[1] - 0.2, {frame: g.frame, glass: g.glass, depth: 0.08, edge: 0.07, cols: g.cols && g.cols > 1 ? g.cols : Math.max(2, Math.round(S.len / 1.15))});
      continue;
    }
    if (on.length > 1) for (const f of on) if (f !== main) f.holes.push({t0, t1, y0: Math.max(h.y[0], f.y0), y1: Math.min(h.y[1], f.y1), depth: h.kind === 'door' ? 0.22 : h.kind === 'panel' ? 0.08 : h.kind === 'gate' ? 0.25 : g.depth ?? 0.18, back: h.kind === 'door' ? h.c ?? d.door ?? 'bronze' : h.kind === 'panel' ? h.c ?? d.panel ?? 'concrete' : h.kind === 'gate' ? 'dark' : g.glass ?? 'glass'});
    if (h.kind === 'panel') { main.holes.push({t0, t1, y0: h.y[0], y1: h.y[1], depth: 0.08, back: h.c ?? d.panel ?? 'concrete'}); continue; }
    if (h.kind === 'door') { pane(b, main, t0, t1, h.y[0], h.y[1], {frame: g.frame, edge: 0.07, depth: 0.22, cols: h.w > 1.5 ? 2 : 1, bars: [0.86], surround: g.surround}, h.c ?? d.door ?? 'bronze'); continue; }
    if (h.kind === 'gate') { pane(b, main, t0, t1, h.y[0], h.y[1], {frame: d.gate ?? 'bronze', edge: 0.08, depth: 0.25, cols: Math.max(2, Math.round(h.w / 0.6))}, 'dark'); continue; }
    pane(b, main, t0, t1, h.y[0], h.y[1], {...g, cols: h.cols ?? d.colsPerWindow?.(h.w) ?? (h.w > 3.3 ? 3 : h.w > 1.45 ? 2 : 1)});
  }
  for (const [t0, t1, a, c, p, col] of d.boxes ?? []) if (a < y1) box(b, F, Math.max(0, t0), Math.min(F.len, t1), Math.max(a, y0), Math.min(c, y1 + 0.3), 0, p, col, !(d.thin && p <= 0.05));
  if (d.coping) box(b, F, 0, F.len, y1 - d.coping[0], y1 + 0.06, d.copingBack ? -0.05 : 0, d.coping[1], d.coping[2]);
  for (const f of later) f();
  d.extra?.(b, F);
}
/** Flat courses in another brick along a wall, broken where an opening stands: heights of their middles, course height, how far out, colour. */
export const stripes = (items: Item[], t0: number, t1: number, ys: number[], h: number, out: number, c: Col, gap = 0.02): NonNullable<Design['boxes']> => ys.flatMap(y => {
  const hit = items.filter(i => i.y[0] < y + h / 2 && i.y[1] > y - h / 2).map(i => [i.t - i.w / 2 - gap, i.t + i.w / 2 + gap]).sort((p, q) => p[0] - q[0]), r: NonNullable<Design['boxes']> = [];
  let s = t0;
  for (const [a, z] of [...hit, [t1, t1]]) { if (Math.min(a, t1) - s > 0.12) r.push([s, Math.min(a, t1), y - h / 2, y + h / 2, out, c]); s = Math.max(s, z); }
  return r;
});
/** Short light blocks beside an opening at the given heights. */
export const quoins = (items: Item[], ys: number[], w: number, h: number, out: number, c: Col): NonNullable<Design['boxes']> => items.flatMap(i => ys.filter(y => y > i.y[0] - 0.4 && y < i.y[1] + 0.4)
  .flatMap(y => [[i.t - i.w / 2 - 0.02 - w, i.t - i.w / 2 - 0.02, y - h / 2, y + h / 2, out, c], [i.t + i.w / 2 + 0.02, i.t + i.w / 2 + 0.02 + w, y - h / 2, y + h / 2, out, c]] as [number, number, number, number, number, Col][]));
/** A parapet with a drawn top (waves, zigzags, steps): [along, height] points over the wall's flat top `y`, `D` thick, with a coping. */
export function crest(b: BuildingTools, F: FR, y: number, pts: [number, number][], D: number, c: Col, cop?: [number, number, Col]) {
  const body: {pts: Q3[]}[] = [], top: {pts: Q3[]}[] = [], n = pts.length, k = cop?.[0] ?? 0, o = cop?.[1] ?? 0;
  for (let i = 0; i + 1 < n; i++) {
    const [a, p] = pts[i], [z, q] = pts[i + 1];
    if (z - a > 1e-4) body.push({pts: [[a, y, 0], [z, y, 0], [z, q, 0], [a, p, 0]]}, {pts: [[z, y, -D], [a, y, -D], [a, p, -D], [z, q, -D]]});
    top.push({pts: [[a, p, o], [z, q, o], [z, q, -D], [a, p, -D]]});
    if (cop) top.push({pts: [[a, p - k, o], [z, q - k, o], [z, q, o], [a, p, o]]}, {pts: [[a, p - k, 0], [z, q - k, 0], [z, q - k, o], [a, p - k, o]]});
  }
  for (const [i, s] of [[0, 1], [n - 1, -1]]) { const [a, p] = pts[i]; if (p > y + 0.01) body.push({pts: s > 0 ? [[a, y, -D], [a, y, 0], [a, p, 0], [a, p, -D]] : [[a, y, 0], [a, y, -D], [a, p, -D], [a, p, 0]]}); }
  addPolys(b, F.f, body, c); addPolys(b, F.f, top, cop?.[2] ?? c);
}
/** A light frame of balconies standing before a wall: posts at `ts`, a slab at every height of `ys` (the last is the top beam), rails between. */
export function balconyFrame(b: BuildingTools, F: FR, ts: number[], ys: number[], out: number, c: Col, kind: RailKind, o: {post?: number; slabT?: number; railC?: Col; foot?: number; h?: number; roof?: boolean; step?: number} = {}) {
  const w = o.post ?? 0.22, s = o.slabT ?? 0.28, a = ts[0], z = ts[ts.length - 1];
  for (const [i, y] of ys.entries()) if (i < ys.length - 1 || o.roof !== false) box(b, F, a, z, y - s, y, 0, out, c);
  const levels = [o.foot ?? ys[0], ...ys];
  for (let i = 0; i + 1 < levels.length; i++) {
    const lo = levels[i], hi = levels[i + 1] - s; if (hi - lo < 0.2) continue;
    for (const [k, t] of ts.entries()) { const t0 = k === 0 ? a : k === ts.length - 1 ? z - w : t - w / 2; box(b, F, t0, t0 + w, lo, hi, out - w, out, c); }
  }
  for (const y of ys.slice(0, -1)) rail(b, F, a + 0.08, z - 0.08, y, out - 0.1, kind, o.railC ?? c, true, o.h ?? 1, o.step);
}
/** The design read the other way round (a neighbour built in mirror image). */
export const mirror = (d: Design, w: number): Design => ({...d,
  cols: d.cols.map(c => ({...c, t: w - c.t, ...(c.shift ? {shift: -c.shift} : {})})), items: d.items?.map(i => ({...i, t: w - i.t})),
  boxes: d.boxes?.map(([a, c, ...r]) => [w - c, w - a, ...r] as [number, number, number, number, number, Col])});
/** An opening that stands across a seam falls out of both slices, and one past the end of its wall is never cut: say so, never drop it silently. */
const dropped = (what: string, i: Item) => console.warn(`newbuild-kit DROPPED ${i.kind ?? 'window'} ${what}: t ${i.t.toFixed(2)} w ${i.w.toFixed(2)} y ${i.y[0].toFixed(2)}-${i.y[1].toFixed(2)}`);
const seamCheck = (d: Design, t0: number, t1: number) => d.items?.forEach(i => { const a = i.t - i.w / 2, z = i.t + i.w / 2; if ((a <= t0 && z > t0 && t0 > 0) || (z >= t1 && a < t1 && t0 === 0)) dropped(`across a seam (${t0.toFixed(2)}-${t1.toFixed(2)})`, i); });
/** The stretch t0..t1 of a design as a design of its own (a dark foot under part of a wall, a wall that bends). An opening across the cut is left out. */
export const slice = (d: Design, t0: number, t1: number, over: Partial<Design> = {}): Design => (seamCheck(d, t0, t1), {...d,
  cols: d.cols.filter(c => c.t - c.w / 2 > t0 && c.t + c.w / 2 < t1).map(c => ({...c, t: c.t - t0})), items: d.items?.filter(i => i.t - i.w / 2 > t0 && i.t + i.w / 2 < t1).map(i => ({...i, t: i.t - t0})),
  boxes: d.boxes?.filter(x => x[1] > t0 && x[0] < t1).map(([a, z, ...r]) => [Math.max(0, a - t0), Math.min(t1, z) - t0, ...r] as [number, number, number, number, number, Col]), ...over});
/** Even columns: `n` windows `w` wide over a front `W` wide, all with the letters `s`. */
export const even = (W: number, n: number, w: number, s: string, more: Partial<Column> = {}): Column[] => Array.from({length: n}, (_, k) => ({t: W * (k + 0.5) / n, w, s, ...more}));

/** A gable wall with windows in it: upright strips between the window edges, each under the gable's outline. */
function gableStrips(b: BuildingTools, F: FR, d: Design, y: number, ye: number, Y: number, a: number, z: number, win: Item[]) {
  const g = (t: number) => t < a ? ye + (Y - ye) * t / a : t > z ? ye + (Y - ye) * (F.len - t) / (F.len - z) : Y;
  const ts = [...new Set([0, a, z, F.len, ...win.flatMap(i => [i.t - i.w / 2, i.t + i.w / 2])])].sort((p, q) => p - q), q: {pts: Q3[]}[] = [];
  for (let k = 0; k + 1 < ts.length; k++) {
    const p = ts[k], r = ts[k + 1], m = (p + r) / 2, i = win.find(w => m > w.t - w.w / 2 && m < w.t + w.w / 2);
    if (i && i.y[0] > y + 0.01) q.push(rect(p, r, y, i.y[0], 0));
    const f = i ? i.y[1] : y; q.push({pts: [[p, f, 0], [r, f, 0], [r, Math.max(f, g(r)), 0], [p, Math.max(f, g(p)), 0]]});
  }
  addPolys(b, F.f, q, d.wall);
  for (const i of win) {
    const p = i.t - i.w / 2, r = i.t + i.w / 2, [u, v] = i.y, D = i.depth ?? 0.18, e = i.edge ?? d.edge ?? 0.08, o = -D + 0.05, n = i.cols ?? 1, bar: {pts: Q3[]}[] = [];
    addPolys(b, F.f, [{pts: [[p, u, 0], [p, u, -D], [p, v, -D], [p, v, 0]]}, {pts: [[r, u, -D], [r, u, 0], [r, v, 0], [r, v, -D]]}, {pts: [[p, v, -D], [r, v, -D], [r, v, 0], [p, v, 0]]}, {pts: [[p, u, 0], [r, u, 0], [r, u, -D], [p, u, -D]]}], d.wall);
    addPolys(b, F.f, [rect(p, r, u, v, -D)], i.glass ?? d.glass ?? 'glass');
    for (let k = 1; k < n; k++) { const t = p + i.w * k / n; bar.push(rect(t - e * 0.45, t + e * 0.45, u + e, v - e, o)); }
    for (const x of i.bars ?? []) { const t = u + (v - u) * x; bar.push(rect(p + e, r - e, t - e * 0.45, t + e * 0.45, o + 0.004)); }
    addPolys(b, F.f, [rect(p, r, u, u + e, o), rect(p, r, v - e, v, o), rect(p, p + e, u + e, v - e, o), rect(r - e, r, u + e, v - e, o), ...bar], i.frame ?? d.frame ?? 'frame');
    if (i.sill) box(b, F, p - 0.05, r + 0.05, u - i.sill[0], u, 0, i.sill[1], i.sill[2]);
  }
}
export function buildRow(b: BuildingTools, at: (p: P2) => P2, r: Row) {
  flushFaces(b); // parts drawn before the row keep their openings
  const [A, B] = r.front.map(at) as [P2, P2], [C, D] = r.rear.map(at) as [P2, P2], roof = r.roof ?? 'slate', foot = r.foot ?? 0;
  const W = r.houses.reduce((m, h) => m + h.w, 0), RW = r.houses.reduce((m, h) => m + (h.rw ?? h.w), 0);
  let s = 0, q = 0;
  const cut = r.houses.map(h => { const c = {f0: lerp(A, B, s / W), f1: lerp(A, B, (s + h.w) / W), r0: lerp(C, D, q / RW), r1: lerp(C, D, (q + (h.rw ?? h.w)) / RW)}; s += h.w; q += h.rw ?? h.w; return c; });
  r.houses.forEach((h, i) => {
    const c = cut[i], prev = r.houses[i - 1], next = r.houses[i + 1], F = G.fr(c.f0, c.f1), R = G.fr(c.r1, c.r0);
    const deep = Math.hypot((c.f0[0] + c.f1[0] - c.r0[0] - c.r1[0]) / 2, (c.f0[1] + c.f1[1] - c.r0[1] - c.r1[1]) / 2);
    dress(b, F, h.front, r.frontFoot ?? foot, h.top, {passage: h.passage, depth: h.passage ? deep : undefined});
    const back = h.rear ?? {...mirror(h.front, F.len), boxes: undefined};
    dress(b, R, back, r.rearFoot ?? foot, h.top, h.passage ? {passage: [R.len - h.passage[1] * R.len / F.len, R.len - h.passage[0] * R.len / F.len, h.passage[2]]} : {});
    const side = (Q: FR, what: Side | undefined, other?: House) => {
      if (other) { if (h.top > other.top + 0.02) wall(b, Q, other.top, h.top, h.front.wall); return; }
      if (what === 'none') return;
      if (what === undefined || what === 'plain') { wall(b, Q, foot, h.top, h.front.wall); return; }
      dress(b, Q, what, foot, h.top);
    };
    if (r.sink) {
      G.capDown(b, [c.f0, c.f1, c.r1, c.r0], foot - r.sink, h.front.wall);
      if (r.frontFoot === undefined) wall(b, F, foot - r.sink, foot, h.front.wall);
      if (r.rearFoot === undefined) wall(b, R, foot - r.sink, foot, back.wall);
      if (!prev && r.left !== 'none') wall(b, G.fr(c.r0, c.f0), foot - r.sink, foot, h.front.wall);
      if (!next && r.right !== 'none') wall(b, G.fr(c.f1, c.r1), foot - r.sink, foot, h.front.wall);
    }
    side(G.fr(c.r0, c.f0), r.left, prev); side(G.fr(c.f1, c.r1), r.right, next);
    G.capUp(b, [c.f0, c.r0, c.r1, c.f1].map(p => p) as P2[], h.top, roof);
    if (h.gable) {
      const g = h.gable, mid = F.len / 2, half = g.tip / 2, y = h.top;
      for (const [Q, on] of [[F, true], [R, g.rear ?? true]] as [FR, boolean][]) if (on) {
        if (g.eave || g.win) gableStrips(b, Q, h.front, y, y + (g.eave ?? 0), y + g.h, mid - half, mid + half, Q === F ? g.win ?? [] : []);
        else addPolys(b, Q.f, [{pts: [[0, y, 0], [Q.len, y, 0], [mid + half, y + g.h, 0], [mid - half, y + g.h, 0]]}], h.front.wall);
        const ye = y + (g.eave ?? 0); const e = 0.16, k = g.coping ?? h.front.wall;
        addPolys(b, Q.f, [{pts: [[0, ye, 0.05], [e * 1.3, ye, 0.05], [mid - half + e, y + g.h - e, 0.05], [mid - half, y + g.h, 0.05]]}, {pts: [[Q.len, ye, 0.05], [mid + half, y + g.h, 0.05], [mid + half - e, y + g.h - e, 0.05], [Q.len - e * 1.3, ye, 0.05]]}, {pts: [[mid - half, y + g.h - e, 0.05], [mid + half, y + g.h - e, 0.05], [mid + half, y + g.h, 0.05], [mid - half, y + g.h, 0.05]]}], k);
      }
      const l0 = lerp(c.f0, c.f1, 0.5 - half / F.len), l1 = lerp(c.f0, c.f1, 0.5 + half / F.len), m0 = lerp(c.r0, c.r1, 0.5 - half / R.len), m1 = lerp(c.r0, c.r1, 0.5 + half / R.len), Y = y + g.h;
      const quad = (v: [P2, number][]) => { const f = {origin: [0, 0], tangent: [1, 0], n: [0, 1]} as FR['f']; addPolys(b, f, [{pts: v.map(([p, yy]) => [p[0], yy, p[1]] as Q3)}], g.roof ?? roof); };
      const ye = y + (g.eave ?? 0); if (g.eave) for (const s of [G.fr(c.r0, c.f0), G.fr(c.f1, c.r1)]) wall(b, s, y, ye, h.front.wall);
      quad([[c.f0, ye], [l0, Y], [m0, Y], [c.r0, ye]]); quad([[l0, Y], [l1, Y], [m1, Y], [m0, Y]]); quad([[l1, Y], [c.f1, ye], [c.r1, ye], [m1, Y]]);
    }
    if (h.pent) {
      const p = h.pent, inset = (a: P2, z: P2, d0: number, d1: number): [P2, P2] => { const L = Math.hypot(z[0] - a[0], z[1] - a[1]); return [lerp(a, z, d0 / L), lerp(a, z, 1 - d1 / L)]; };
      const [l0, l1] = inset(c.f0, c.r0, p.front, p.rear), [r0, r1] = inset(c.f1, c.r1, p.front, p.rear), gl = p.left ?? 0.05, gr = p.right ?? 0.05;
      const ff = inset(l0, r0, gl, gr), rr = inset(l1, r1, gl, gr), y = h.top - 0.01, Y = h.top + p.h;
      for (const Q of [G.fr(ff[0], ff[1]), G.fr(rr[1], rr[0])]) {
        const f = face(Q, y, Y, p.wall), w = Q.len * (p.glazed ?? 0.7), n = Math.max(1, Math.round(w / 3)), step = Q.len / n, ww = w / n;
        for (let k = 0; k < n; k++) pane(b, f, step * (k + 0.5) - ww / 2, step * (k + 0.5) + ww / 2, y + 0.15, Y - 0.35, {frame: p.frame, cols: Math.max(1, Math.round(ww / (p.pane ?? 1.1))), depth: 0.12, edge: 0.07});
      }
      wall(b, G.fr(rr[0], ff[0]), y, Y, p.wall); wall(b, G.fr(ff[1], rr[1]), y, Y, p.wall);
      G.capUp(b, [ff[0], rr[0], rr[1], ff[1]], Y, roof);
      if (p.eave) for (const Q of [G.fr(ff[0], ff[1]), G.fr(rr[1], rr[0])]) box(b, Q, 0, Q.len, Y - 0.22, Y + 0.05, 0, p.eave, p.eaveC ?? p.wall);
      if (p.rail && p.rail !== 'none') for (const Q of p.rear > 1 ? [F, R] : [F]) {
        const n = Math.ceil(Q.len / 10), s = (Q.len - 0.2) / n;
        for (let k = 0; k < n; k++) rail(b, Q, 0.1 + s * k + (k ? 0.03 : 0), 0.1 + s * (k + 1), h.top - 0.07, -0.25, p.rail, p.railC ?? 'bronze', false, 1.1);
      }
    }
  });
  flushFaces(b);
}

/** Points on a plot: t along the front A -> B (viewer's left to right), v metres behind it. */
export const plot = (A: P2, B: P2) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), u: P2 = [(B[0] - A[0]) / L, (B[1] - A[1]) / L]; return (t: number, v: number): P2 => [A[0] + u[0] * t - u[1] * v, A[1] + u[1] * t + u[0] * v]; };
/** A box standing on the plot: its ring, front first, then the viewer's right side, the rear and the left side. */
export const slab = (p: (t: number, v: number) => P2, t0: number, t1: number, v0: number, v1: number): P2[] => [p(t0, v0), p(t1, v0), p(t1, v1), p(t0, v1)];

export type MassWall = Design | 'plain' | 'none' | {d: Design | 'plain'; from: number};
export type Mass = {
  /** the outline, walls read left to right from outside (counter-clockwise seen from above) */ ring: P2[]; y0?: number; top: number; c: Col;
  /** one entry a wall: its design, `plain` brick, `none` where another part covers it, or a design from a height up */ walls: MassWall[];
  roof?: Col; /** the underside when it hangs over open ground */ soffit?: Col; /** metres its walls run on under y0, for a street that falls away, closed below; 0 only closes it */ sink?: number;
  /** an open passage right through: from wall i (metres from its left) to wall j, clear height, colour of its sides and ceiling */
  passage?: {i: number; t: [number, number]; j: number; s: [number, number]; h: number; side: Col; ceiling: Col};
};
/** A closed volume on any outline with a design on each wall. */
export function buildMass(b: BuildingTools, at: (p: P2) => P2, m: Mass) {
  const r = m.ring.map(at) as P2[], y0 = m.y0 ?? 0, p = m.passage;
  if (m.walls.length !== r.length) throw new Error(`buildMass: ${r.length} walls, ${m.walls.length} designs`);
  m.walls.forEach((w, i) => {
    if (w === 'none') return;
    const F = G.fr(r[i], r[(i + 1) % r.length]), from = typeof w === 'object' && 'from' in w ? w.from : y0, d = typeof w === 'object' && 'from' in w ? w.d : w;
    if (m.sink && from === y0) wall(b, F, y0 - m.sink, y0, d === 'plain' ? m.c : d.wall);
    if (d === 'plain') { wall(b, F, from, m.top, m.c); return; }
    dress(b, F, d, from, m.top, p && (p.i === i || p.j === i) ? {passage: [...(p.i === i ? p.t : p.s), p.h] as [number, number, number]} : {});
  });
  G.capUp(b, r, m.top, m.roof ?? 'slate');
  if (m.sink !== undefined) G.capDown(b, r, y0 - m.sink, m.c); // closed below: the backs of low windows stand over a floor, not over daylight
  if (y0 > 0 && m.soffit) G.capDown(b, r, y0, m.soffit);
  if (p) {
    const e = (i: number, t: number): P2 => { const F = G.fr(r[i], r[(i + 1) % r.length]); return [F.f.origin[0] + F.f.tangent[0] * t, F.f.origin[1] + F.f.tangent[1] * t]; };
    const a = e(p.i, p.t[0]), c = e(p.i, p.t[1]), d = e(p.j, p.s[0]), f = e(p.j, p.s[1]);
    wall(b, G.fr(f, a), y0, p.h, p.side); wall(b, G.fr(c, d), y0, p.h, p.side); G.capDown(b, [a, c, d, f], p.h, p.ceiling);
  }
}
export type PointWindow = Glaze & {a: number; z: number; /** sill, foot of the slopes and tip */ y0: number; sh: number; tip: number; /** a heavy rail across at this height */ rail?: [number, number, Col]};
/** A gabled piece of wall t0..t1 from y0 up to eaves and a ridge in its middle, with (when asked) a window that follows the gable. */
export function gableWall(b: BuildingTools, F: FR, t0: number, t1: number, y0: number, eave: number, ridge: number, c: Col, w?: PointWindow) {
  const m = (t0 + t1) / 2, put = (pts: Q3[], col: Col) => addPolys(b, F.f, [{pts}], col);
  if (!w) { put([[t0, y0, 0], [t1, y0, 0], [t1, eave, 0], [m, ridge, 0], [t0, eave, 0]], c); return; }
  const {a, z} = w, mw = (a + z) / 2, d = w.depth ?? 0.18, e = w.edge ?? 0.09, fr = w.frame ?? 'frame';
  if (w.y0 > y0 + 0.01) put([[t0, y0, 0], [t1, y0, 0], [t1, w.y0, 0], [t0, w.y0, 0]], c);
  put([[t0, w.y0, 0], [a, w.y0, 0], [a, w.sh, 0], [t0, eave, 0]], c); put([[t0, eave, 0], [a, w.sh, 0], [mw, w.tip, 0], [m, ridge, 0]], c);
  put([[z, w.y0, 0], [t1, w.y0, 0], [t1, eave, 0], [z, w.sh, 0]], c); put([[z, w.sh, 0], [t1, eave, 0], [m, ridge, 0], [mw, w.tip, 0]], c);
  const ring: [number, number][] = [[a, w.y0], [z, w.y0], [z, w.sh], [mw, w.tip], [a, w.sh]];
  put(ring.map(([t, y]) => [t, y, -d] as Q3), w.glass ?? 'glass');
  ring.forEach(([t, y], i) => { const [s, u] = ring[(i + 1) % 5]; put([[t, y, 0], [t, y, -d], [s, u, -d], [s, u, 0]], c); });
  const o = -d + 0.05, at = (t: number) => w.sh + (w.tip - w.sh) * (1 - Math.abs(t - mw) / (mw - a)), bar = (s: number, u: number, y: number, h: number, oo: number, col: Col) => put([[s, y, oo], [u, y, oo], [u, y + h, oo], [s, y + h, oo]], col);
  bar(a, z, w.y0, e, o, fr); bar(a, a + e, w.y0 + e, w.sh - w.y0 - e, o, fr); bar(z - e, z, w.y0 + e, w.sh - w.y0 - e, o, fr);
  const k = e * 1.4; put([[a, w.sh - k, o], [mw, w.tip - k, o], [mw, w.tip, o], [a, w.sh, o]], fr); put([[mw, w.tip - k, o], [z, w.sh - k, o], [z, w.sh, o], [mw, w.tip, o]], fr);
  const n = w.cols ?? 3; for (let i = 1; i < n; i++) { const t = a + (z - a) * i / n; bar(t - e / 2, t + e / 2, w.y0 + e, at(t) - w.y0 - e - k * 0.6, o - 0.004, fr); }
  for (const u of w.bars ?? []) { const y = w.y0 + (w.tip - w.y0) * u, h = y > w.sh ? (mw - a) * (1 - (w.tip - y) / (w.tip - w.sh)) : 0; bar(a + h, z - h, y - e / 2, e, o + 0.004, fr); }
  if (w.rail) bar(a, z, w.rail[0], w.rail[1], o + 0.03, w.rail[2]);
}
/** The two slopes of a ridge roof between a front frame and a rear one that looks the other way, both cut t0..t1 from the front's left. */
export function saddle(b: BuildingTools, F: FR, t0: number, t1: number, deep: number, eave: number, ridge: number, c: Col) {
  const m = (t0 + t1) / 2;
  addPolys(b, F.f, [{pts: [[t0, eave, 0], [m, ridge, 0], [m, ridge, -deep], [t0, eave, -deep]]}, {pts: [[m, ridge, 0], [t1, eave, 0], [t1, eave, -deep], [m, ridge, -deep]]}], c);
}
/** The wall frame of a front line, for the pieces a builder hangs on it itself. */
export const frontOf = (at: (p: P2) => P2, A: P2, B: P2): FR => G.fr(at(A), at(B));
/** Raised letters one by one, their middles `step` apart from t, each drawn `wide` times its natural width. */
export function spacedLetters(b: BuildingTools, F: FR, text: string, t: number, y: number, h: number, step: number, wide: number, c: Col, out = 0) {
  [...text].forEach((ch, i) => {
    if (ch === ' ') return;
    const g = raisedLettering({text: ch, heightM: h, maxWidthM: 9, depthM: 0.06}).geometry; g.computeBoundingBox(); const q = g.boundingBox!;
    g.translate(-(q.min.x + q.max.x) / 2, -q.min.y, 0); g.scale(wide, 1, 1); put(b, F.f, g, t + step * i, y, out, c);
  });
}
/** The outline pushed `out` metres outward (inward when negative), corners mitred: balcony slabs and eaves that run right round, set-back floors. */
export function offset(ring: P2[], out: number): P2[] {
  const n = ring.length, dir = (a: P2, c: P2): P2 => { const L = Math.hypot(c[0] - a[0], c[1] - a[1]); return [(c[0] - a[0]) / L, (c[1] - a[1]) / L]; };
  return ring.map((p, i) => {
    const u = dir(ring[(i + n - 1) % n], p), w = dir(p, ring[(i + 1) % n]), k = 1 + u[0] * w[0] + u[1] * w[1];
    return k < 0.05 ? [p[0] + w[1] * out, p[1] - w[0] * out] : [p[0] + (u[1] + w[1]) * out / k, p[1] - (u[0] + w[0]) * out / k];
  });
}
/** A slab right round a building (its own outline, y0..y1) with a soffit and, when asked, a rail along the edges listed (all of them by default). */
export function deck(b: BuildingTools, at: (p: P2) => P2, ring: P2[], y0: number, y1: number, c: Col, o: {roof?: Col; soffit?: Col; rail?: RailKind; railC?: Col; h?: number; step?: number; edges?: number[]} = {}) {
  buildMass(b, at, {ring, y0, top: y1, c, roof: o.roof ?? c, soffit: o.soffit ?? c, walls: ring.map(() => 'plain' as const)});
  if (o.rail) for (const i of o.edges ?? ring.map((_, k) => k)) { const F = front(at, ring[i], ring[(i + 1) % ring.length]), h = o.h ?? 1.05, n = Math.max(1, Math.round(F.len / 6)), c1 = o.railC ?? 'bronze';
    // in lengths of about 10 m, each ending beside a post
    const m = Math.ceil(F.len / 11), s = (F.len - 0.2) / m; for (let k = 0; k < m; k++) rail(b, F, 0.1 + s * k + (k ? 0.08 : 0), 0.1 + s * (k + 1), y1, -0.08, o.rail, c1, false, h, o.step);
    for (let k = 0; k <= n; k++) { const t = 0.1 + (F.len - 0.25) * k / n; box(b, F, t, t + 0.05, y1 - 0.02, y1 + h - 0.01, -0.13, -0.08, c1); }
  }
}
/** Ends a build: cuts every opening of the parts drawn since `beginParts`. */
export const beginParts = resetFaces, endParts = flushFaces;
