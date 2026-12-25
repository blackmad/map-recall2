/**
 * Parts for the houses on the Schellingwouderdijk, on top of the Nieuwendammerdijk's: a low row under one cornice (`row`), a plastered
 * gable with a kink that meets its mirrored neighbour (`kink`), a dormer with a flat, peaked or round lid (`dormer`) and verge boards on a
 * gable end (`verges`). A house is one call with the numbers read off its photo. Node-free.
 */
import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type P2} from './modern-front-kit';
import {archHead, box as rect, disc, extrude, paint, pitched, tier, type frontFrame, type Light} from './plain-front-kit';
import {body, chimney, from, v0, type Strip} from './nieuwendammerdijk-builder';
import {cornice, S, scale, stones} from './nieuwendammerdijk-oost-builder';
import {mansard, side} from './nieuwendammerdijk-dorp-builder';

type G = ReturnType<typeof frontFrame>['G'];
type Front = [number, number, number, number];
/** The ends of the front line of one house, or of a run of houses from `p` to `q`, moved `back` metres into the plot. */
export const site = (fronts: Record<string, Front>, ox: number, oy: number) => (p: string, q = p, back = 0): [P2, P2] => {
  const at = from(ox, oy), [ax, ay] = fronts[p], [, , cx, cy] = fronts[q], L = Math.hypot(cx - ax, cy - ay), nx = -(cy - ay) / L * back, ny = (cx - ax) / L * back; return [at(ax + nx, ay + ny), at(cx + nx, cy + ny)];
};
/** The part of a front line from `t0` to `t1` metres. */
export const part = ([a, c]: [P2, P2], t0: number, t1: number): [P2, P2] => { const L = v0(a, c), q = (t: number): P2 => [a[0] + (c[0] - a[0]) * t / L, a[1] + (c[1] - a[1]) * t / L]; return [q(t0), q(t1)]; };
/** Photo metres to front metres; the sheets start 0.6 m left of the house, which itself starts `o` metres along the row. */
export const shot = (o = 0, k = 1) => scale(0.6 - o / k, k);
export const door = (back: Col, o: Partial<Light> = {}): Partial<Light> => ({frame: 'stone', back, sill: false, edge: 0.1, ...o});

export type Dormer = {q: number; r: number; y0: number; y1: number; lights: Light[]; v?: number; back?: number; c?: Col; lid?: 'flat' | 'peak' | 'round'; lidC?: Col};
export function dormer(b: BuildingTools, g: G, o: Dormer) {
  const {q, r, y0, y1} = o, v = o.v ?? 0.05, d = o.back ?? 2.6, c = o.c ?? 'stone', w = r - q, k = o.lidC ?? c, m = (q + r) / 2;
  const f = tier(b, g, [[q, v], [r, v], [r, v + d], [q, v + d]], y0, y1, c, {0: o.lights.map(l => ({...l, t: l.t - q}))})[0];
  if ((o.lid ?? 'flat') === 'flat') slab(b, f.f, w / 2, y1 - 0.02, w + 0.28, 0.17, 0.2, k, -0.04);
  else { const e = w / 2 + 0.13, h = o.lid === 'peak' ? 0.34 : 0.3; extrude(b, g, [[m - e, y1 + 0.01], [m + e, y1 + 0.01], [m + e, y1 + 0.1], ...(o.lid === 'peak' ? [[m, y1 + h] as P2] : disc(m, y1 + 0.1, e, 14, h).slice(1, 7)), [m - e, y1 + 0.1]], 'v', v - 0.2, v + d, k); }
}
/** Boards on the slopes at a gable end `u`, over the roof's edge. */
export const verges = (b: BuildingTools, g: G, us: number[], d: number, y: number, ridge: number, c: Col = 'stone') => { for (const u of us) extrude(b, g, [[-0.14, y - 0.06], [-0.14, y + 0.17], [d / 2, ridge + 0.24], [d + 0.14, y + 0.17], [d + 0.14, y - 0.06], [d / 2, ridge]], 'u', u - 0.13, u + 0.13, c); };

export type Row = {wall: Col; /** top of the wall, top of the cornice */ y0: number; y1: number; ridge: number; roof?: Col; front: Light[]; arch?: boolean; hipL?: number; hipR?: number; run?: number; /** depth of the roof; behind it a flat part of `rear` metres high */ rd?: number; rear?: number; strips?: Strip[]; dormers?: Dormer[]; chimneys?: [number, number, number][]; left?: Light[]; right?: Light[]; back?: Light[]; lid?: Col; out?: number; brackets?: number};
/** One or more low houses under one cornice and one roof. */
export function row(b: BuildingTools, [a, c]: [P2, P2], d: number, o: Row) {
  const L = v0(a, c), rd = o.rd ?? d, v = body(b, a, c, d, o.y0, o.wall, o.front, {left: o.left ?? side([2.2, 5]), right: o.right ?? side([2.2, 5]), strips: o.strips ?? [], ...(o.back ? {back: o.back} : {})}), e = o.y1 - 0.05, roof = o.roof ?? 'slate';
  if (o.arch) for (const l of o.front) archHead(b, v.F, l.t, l.w, l.y + l.h, 0.12, o.wall, 0.012);
  cornice(b, v.G, L, o.y0 - 0.04, o.y1, o.out ?? 0.4, o.lid ?? 'stone'); if (o.brackets) for (let t = 0.3; t < L; t += o.brackets) slab(b, v.F.f, t, o.y0 + 0.02, 0.1, o.y1 - o.y0 - 0.2, 0.3, 'stone', -0.02);
  tier(b, v.G, [[0, 0.02], [L, 0.02], [L, d], [0, d]], o.y0 + 0.01, e - 0.01, o.wall);
  pitched(b, v.G, [0, L, 0, rd], e, {kind: 'pitched', ridge: o.ridge, c: roof, over: 0.03, hipL: o.hipL ?? 0.02, hipR: o.hipR ?? 0.02, ...(o.run ? {run: o.run} : {})}, o.wall);
  if (rd < d) tier(b, v.G, [[0.05, rd + 0.01], [L - 0.05, rd + 0.01], [L - 0.05, d - 0.05], [0.05, d - 0.05]], e, o.rear ?? e + 0.3, o.wall);
  for (const q of o.dormers ?? []) dormer(b, v.G, q); for (const [u, q, h] of o.chimneys ?? []) chimney(b, v.G, u, rd / 2 - 0.27, q, h, 0.7);
  return {...v, L, e, rd};
}

export type Kink = {wall: Col; split: number; knee: number; yk: number; apex: number; ya: number; /** the upright side, against the neighbour */ party: 'left' | 'right'; roof?: Col; board?: Col; low: Light[]; high: Light[]; arch?: boolean; strips?: Strip[]};
/** Half of a mirrored pair: a front that rises from the outer eave to a kink, a low top and a shared valley. */
export function kink(b: BuildingTools, [a, c]: [P2, P2], d: number, o: Kink) {
  const L = v0(a, c), r = o.party === 'right', s = side([2.2, 5]), v = body(b, a, c, d, o.split, o.wall, o.low, {left: r ? s : [], right: r ? [] : s, strips: o.strips ?? []}); if (o.arch) for (const l of o.low) archHead(b, v.F, l.t, l.w, l.y + l.h, 0.12, o.wall, 0.012);
  const top = mansard(b, v.G, v.F, {foot: [0, L], knee: r ? [o.knee, L] : [0, o.knee], apex: o.apex, y0: o.split, yk: o.yk, ya: o.ya, d, wall: o.wall, roof: o.roof ?? 'slate', lights: o.high, ...(o.board ? {board: o.board} : {})}); return {...v, L, top};
}
type P = ReturnType<typeof shot>;
/** A dormer read off the photo: its sides, foot and top, and its panes as [from, to]. */
export const dorm = (p: P, q: number, r: number, y0: number, y1: number, panes: [number, number][], o: Partial<Dormer> & {pane?: Partial<Light>; up?: number} = {}): Dormer => ({q: p.t(q), r: p.t(r), y0, y1, lights: panes.map(([s, e]) => p.l(s, e, y0 + (o.up ?? 0.3), y1 - 0.14, {...S, sill: false, edge: 0.06, ...o.pane})), ...o});

/** The white bands and lintel stones of the terrace of four. */
export const banded = (b: BuildingTools, v: ReturnType<typeof row>, ls: Light[], ys: number[]) => { for (const l of ls) stones(b, v.F, {...l, h: l.h - 0.05}, 0.34); for (const y of ys) { let t = 0.03; for (const l of [...ls].filter(k => k.y < y + 0.1).sort((p, q) => p.t - q.t)) { if (l.t - l.w / 2 - 0.05 > t) paint(b, v.F, rect(t, l.t - l.w / 2 - 0.05, y, y + 0.14), 'stone', 0.045); t = l.t + l.w / 2 + 0.05; } if (v.L - 0.03 > t) paint(b, v.F, rect(t, v.L - 0.03, y, y + 0.14), 'stone', 0.045); } };
