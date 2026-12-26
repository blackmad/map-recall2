/**
 * Parts for the older warehouses round the Minervahaven (1958-2009): halls in ribbed metal sheet on any outline, roller gates, gabled halls and
 * rooflights. A wall is written down as its openings; the ribs of the sheet leave them free. Points are local metres as in newbuild-kit.ts, walls
 * are read left to right from outside. No Node imports.
 */
import type {BuildingTools} from './cultural-builders';
import {addPolys, type Col, type P2} from './modern-front-kit';
import {box, buildMass, front, ribs, saddle, stripes, type Design, type Item, type MassWall} from './newbuild-kit';
import {lengths, panel, sheet} from './glass-office-parts';

/** Windows in a row: their middles, width, sill and head. */
export const windows = (ts: number[], w: number, y0: number, y1: number, cols?: number): Item[] => ts.map(t => ({t, w, y: [y0, y1], ...(cols ? {cols} : {})}));
/** A closed roller gate, and a door. */
export const roller = (t: number, w: number, h: number, c: Col, foot = 0.05): Item => ({t, w, y: [foot, h], kind: 'panel', c});
export const door = (t: number, c?: Col, w = 1, h = 2.3): Item => ({t, w, y: [0.06, h], kind: 'door', ...(c ? {c} : {})});
/** An opening one can look into. */
export const bay = (t: number, w: number, y0: number, y1: number, deep = 3): Item => ({t, w, y: [y0, y1], kind: 'hollow', deep, c: 'dark'});

export type ShedWall = {items?: Item[]; wall?: Col; /** ribs this many metres apart; 0 for a flat wall */ rib?: number; ribC?: Col; /** ribs from and to these heights */ ribY?: [number, number]; /** level ribs at this step instead */ level?: number} & Partial<Omit<Design, 'wall' | 'items'>>;
export type Shed = {ring: P2[]; y0?: number; top: number; c: Col; roof?: Col; /** ribs of the whole hall */ rib?: number; ribC?: Col; ribY?: [number, number]; level?: number;
  /** what every wall has unless it says otherwise */ all?: Partial<Design>; /** by wall number; walls left out are plain sheet, `none` is covered by a neighbour */ walls?: Record<number, ShedWall | 'none' | 'plain'>};
/** A flat-roofed hall in ribbed sheet. */
export function shed(b: BuildingTools, at: (p: P2) => P2, o: Shed) {
  if (o.ring.reduce((a, p, i) => { const q = o.ring[(i + 1) % o.ring.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) < 0) throw new Error('shed: the outline must run counter-clockwise');
  const L = lengths(o.ring), y0 = o.y0 ?? 0;
  const own = (i: number): ShedWall | 'none' | 'plain' => o.walls?.[i] ?? {};
  buildMass(b, at, {ring: o.ring, y0, top: o.top, c: o.c, roof: o.roof, walls: o.ring.map((_, i): MassWall => {
    const w = own(i); if (typeof w === 'string') return w;
    const {items = [], wall = o.c, rib: _r, ribC: _c, ribY: _y, level: _l, ...more} = w;
    return sheet(wall, items, {copingBack: true, ...o.all, ...more});
  })});
  o.ring.forEach((p, i) => {
    const w = own(i); if (typeof w === 'string') return;
    const step = w.rib ?? o.rib ?? 0, lev = w.level ?? (w.rib ? 0 : o.level) ?? 0; if (L[i] < 1.5 || !step && !lev) return;
    const base = w.base ?? o.all?.base, cop = w.coping ?? o.all?.coping, [a, z] = w.ribY ?? o.ribY ?? [y0 + (base ? base[0] : 0.05), o.top - (cop ? cop[0] : 0.05) - 0.02];
    const skip = [...(w.items ?? []).map((q): [number, number, number, number] => [q.t - q.w / 2, q.t + q.w / 2, q.y[0], q.y[1]]), ...(w.boxes ?? []).map((q): [number, number, number, number] => [q[0], q[1], q[2], q[3]])];
    const F = front(at, p, o.ring[(i + 1) % o.ring.length]);
    if (lev) { // the sheet laid with its ribs level
      const ys = Array.from({length: Math.floor((z - a - 0.1) / lev)}, (_, k) => a + lev * (k + 1)), cut: Item[] = skip.map(q => ({t: (q[0] + q[1]) / 2, w: q[1] - q[0], y: [q[2], q[3]]}));
      for (const q of stripes(cut, 0.05, L[i] - 0.05, ys, 0.07, 0.05, w.ribC ?? o.ribC ?? 'concrete', 0.04)) box(b, F, q[0], q[1], q[2], q[3], 0, q[4], q[5], false);
      return;
    }
    ribs(b, F, 0.3, L[i] - 0.3, a, z, step, 0.09, 0.05, w.ribC ?? o.ribC ?? 'concrete', skip);
  });
}
/** The roof of a gabled hall between front and rear line of a plot, over walls that end at the eaves: two slopes and the gables, a closed prism, with a board along the gable edge. */
export function gables(b: BuildingTools, at: (p: P2) => P2, Q: (t: number, v: number) => P2, t0: number, t1: number, v0: number, v1: number, eave: number, ridge: number, wall: Col | [Col, Col], roof: Col, edge?: Col) {
  const [w0, w1] = Array.isArray(wall) ? wall : [wall, wall], m = (t1 - t0) / 2, F = front(at, Q(t0, v0), Q(t1, v0)), R = front(at, Q(t1, v1), Q(t0, v1));
  for (const [G, c] of [[F, w0], [R, w1]] as const) addPolys(b, G.f, [{pts: [[0, eave, 0], [2 * m, eave, 0], [m, ridge, 0]]}], c);
  saddle(b, F, 0, 2 * m, v1 - v0, eave, ridge, roof);
  if (edge) for (const G of [F, R]) { panel(b, G, [[0, eave - 0.2], [m, ridge - 0.2], [m, ridge + 0.05], [0, eave + 0.05]], 0.06, 0.06, edge); panel(b, G, [[m, ridge - 0.2], [2 * m, eave - 0.2], [2 * m, eave + 0.05], [m, ridge + 0.05]], 0.06, 0.06, edge); }
}
/** A rooflight: a pale box on the roof. */
export function rooflight(b: BuildingTools, at: (p: P2) => P2, ring: P2[], y0: number, h: number, c: Col = 'stone') {
  buildMass(b, at, {ring, y0: y0 - 0.05, top: y0 + h, c, roof: c, walls: ring.map(() => 'plain' as const)});
}
/** Slanting faces between two outlines with the same number of corners, the lower one first: a flaring roof edge. */
export function flare(b: BuildingTools, at: (p: P2) => P2, low: P2[], y0: number, high: P2[], y1: number, c: Col) {
  low.forEach((p, i) => {
    const F = front(at, p, low[(i + 1) % low.length]), k = (i + 1) % low.length;
    const on = (q: P2): [number, number] => { const s = at(q), d = [s[0] - F.f.origin[0], s[1] - F.f.origin[1]]; return [d[0] * F.f.tangent[0] + d[1] * F.f.tangent[1], d[0] * F.f.n[0] + d[1] * F.f.n[1]]; };
    const [a, u] = on(high[i]), [z, v] = on(high[k]);
    addPolys(b, F.f, [{pts: [[0, y0, 0], [F.len, y0, 0], [z, y1, v], [a, y1, u]]}], c);
  });
}
/** A point `t` metres along the line from A to B, to change a wall's colour half-way. */
export const along = (A: P2, B: P2, t: number): P2 => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]); return [A[0] + (B[0] - A[0]) * t / L, A[1] + (B[1] - A[1]) * t / L]; };
