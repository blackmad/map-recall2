/**
 * Plain street buildings of the twentieth century as one table each: a closed block with its windows in rows, doors, bands, balconies
 * and dormers, under a flat, gabled or hipped roof. Lane "Cover every building" (2026-12-22): a front laid flat under a metre grid
 * (front-photo.ts) is copied number by number into the table, so a house costs minutes.
 *
 * Frame: `u` along the street front from the viewer's left, `v` into the block, heights from the pavement. Node-free.
 */
import type {BuildingTools} from './cultural-builders';
import {addPolys, balcony, face, flushFaces, opening, pipe, planFrame, resetFaces, slab, type Col, type Face, type P2} from './modern-front-kit';
import {solid} from './timber-front-kit';

/** One window or door: middle, foot, width, height, and how it is divided. */
export type Light = {t: number; y: number; w: number; h: number; at?: number[]; cols?: number; bars?: number[]; frame?: Col; back?: Col; depth?: number; sill?: Col | false; edge?: number; bar?: number; shop?: boolean; /** colour of the sides of the opening; absent: the wall's */ reveal?: Col};
export type Roof = {kind: 'flat'; edge?: Col; edgeH?: number} | {kind: 'pitched'; ridge: number; c: Col; /** the hips' run at the viewer's left and right; absent or 0: a gable */ hipL?: number; hipR?: number; over?: number; gutter?: Col; /** flat top: how far the slopes run in from the walls before they stop at `ridge` */ run?: number; /** ridge parallel to `v`: a gable towards the street */ across?: boolean};
export type Plain = {
  /** front line, viewer's left to right */ a: P2; c: P2; depth: number; top: number; wall: Col; roofing: Col;
  /** how far the back corners stand outside the front's (left, right): a plan that is not a rectangle, under a flat roof */ skew?: P2;
  roof?: Roof;
  /** where the block starts behind the front line (a set-back wing) */ v0?: number;
  /** another colour for the foot of the front wall, up to `h`; where a gate or door runs through it, the colour is laid on between them */ foot?: {h: number; c: Col};
  front: Light[]; back?: Light[]; left?: Light[]; right?: Light[];
  /** strips proud of the front: middle, foot, width, height, how far out, colour */ slabs?: [number, number, number, number, number, Col][];
  pipes?: [number, Col][];
  balconies?: {t0: number; w: number; d: number; y: number; slab?: Col; rail?: Col; parapet?: Col}[];
  /** middle, width and height of a small box dormer on the front slope, its foot */ dormers?: {t: number; w: number; h: number; y: number; back: number; c: Col}[];
};

/**
 * The same tools with everything `d` metres lower and nothing below 0. A photo's grid counts from the survey's ground, often half a metre
 * under the pavement the model stands on: the table keeps the photo's own heights, the model starts at the pavement.
 * `floor` under 0 (down to -0.48): a row on a sloping street steps down house by house, and each wall goes on under its own pavement.
 */
export function sunk(b: BuildingTools, d: number, floor = 0): BuildingTools {
  return {...b,
    add: (g, c, x, y, z, angle) => {
      const p = g.getAttribute('position'), at = y ?? 0;
      for (let i = 0; i < p.count; i++) p.setY(i, Math.max(floor - at, p.getY(i) - d));
      p.needsUpdate = true; b.add(g, c, x, y, z, angle);
    },
    box: (x, y, z, w, h, dp, c, angle) => { const y0 = Math.max(floor, y - d), y1 = y + h - d; if (y1 > y0) b.box(x, y0, z, w, y1 - y0, dp, c, angle); }};
}

/** The same tools with walls running on `d` metres into the ground, for a row whose yard lies far below its street: the game's own foot
 *  goes down 0.6 m only (modelFoot.ts) and leaves daylight under the back walls. Every part that starts at the floor, or as
 *  low over it as a shop's sill, goes down with them. */
export function founded(b: BuildingTools, d: number, under = 0.3): BuildingTools {
  const low = (y: number) => y > -0.03 && y < under;
  return {...b,
    add: (g, c, x, y, z, angle) => {
      const p = g.getAttribute('position'), n = g.getAttribute('normal'), at = y ?? 0;
      let foot = Infinity;
      for (let i = 0; i < p.count; i++) foot = Math.min(foot, p.getY(i));
      if (low(foot + at)) for (let i = 0; i < p.count; i++) if (p.getY(i) < foot + 0.03 && !(n && n.getY(i) > 0.5)) p.setY(i, -at - d);
      p.needsUpdate = true; b.add(g, c, x, y, z, angle);
    },
    box: (x, y, z, w, h, dp, c, angle) => low(y) ? b.box(x, -d, z, w, y + h + d, dp, c, angle) : b.box(x, y, z, w, h, dp, c, angle)};
}

/** n equal windows from `t0` with step `d`, on every height in `ys`. */
export const row = (t0: number, d: number, n: number, ys: number[], l: Omit<Light, 't' | 'y'>): Light[] => ys.flatMap(y => Array.from({length: n}, (_, i) => ({...l, t: t0 + i * d, y})));
/** The same window at the given places. */
export const each = (ts: number[], ys: number[], l: Omit<Light, 't' | 'y'>): Light[] => ys.flatMap(y => ts.map(t => ({...l, t, y})));

export function light(b: BuildingTools, F: Face, l: Light) {
  opening(b, F, l.t, l.y, l.w, l.h, {depth: l.depth ?? 0.13, frame: l.frame ?? 'frame', edge: l.edge ?? 0.08, bar: l.bar ?? 0.07, cols: l.cols ?? 1, ...(l.at ? {colsAt: l.at} : {}), ...(l.bars ? {bars: l.bars} : {}), ...(l.back ? {back: l.back} : {}), sill: l.sill ?? false, ...(l.shop ? {shopGlass: true} : {}), ...(l.reveal ? {reveal: l.reveal} : {})});
}
/** The frame of a front line: u from a to c, v into the block. */
export function frontFrame(a: P2, c: P2) {
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]), U: P2 = [(c[0] - a[0]) / L, (c[1] - a[1]) / L];
  return {G: planFrame(a, U, [U[1], -U[0]]), L};
}

/** Closed pitched roof over u0..u1 × v0..v1: ridge along u (or along v with `across`), hips or gables at its ends. */
export function pitched(b: BuildingTools, G: ReturnType<typeof planFrame>, box: [number, number, number, number], y: number, r: Extract<Roof, {kind: 'pitched'}>, gable: Col) {
  const [u0, u1, v0, v1] = box, o = r.over ?? 0.25, at = (u: number, v: number, yy: number): [number, number, number] => { const p = G.A(u, v); return [p[0], yy, p[1]]; };
  // in the roof's own frame: s along the ridge, q across it
  const [s0, s1, q0, q1] = r.across ? [v0, v1, u0, u1] : [u0, u1, v0, v1], pt = (s: number, q: number, yy: number) => (r.across ? at(q, s, yy) : at(s, q, yy));
  const m = (q0 + q1) / 2, half = (q1 - q0) / 2, drop = o * (r.ridge - y) / half, hl = r.hipL ?? 0, hr = r.hipR ?? 0, el = hl ? o : 0, er = hr ? o : 0, th = 0.14;
  // gable walls under the slopes, then the roof as two closed slabs (or one hipped body)
  if (!hl && !hr && !r.run) {
    for (const [s, dir] of [[s0, -1], [s1, 1]] as [number, number][]) solid(b, [pt(s, q0, y), pt(s, q1, y), pt(s - dir * 0.25, q1, y), pt(s - dir * 0.25, q0, y)], [pt(s, m, r.ridge), pt(s, m + 0.01, r.ridge), pt(s - dir * 0.25, m + 0.01, r.ridge), pt(s - dir * 0.25, m, r.ridge)], gable);
    for (const q of [q0 - o, q1 + o]) { const low = (yy: number) => [pt(s0 - 0.08, q, y - drop + yy), pt(s1 + 0.08, q, y - drop + yy), pt(s1 + 0.08, m, r.ridge + yy), pt(s0 - 0.08, m, r.ridge + yy)]; solid(b, low(0.01), low(th), r.c); }
  } else {
    if (r.run) {
      const k = r.run, foot = [pt(s0 - el, q0 - o, y), pt(s1 + er, q0 - o, y), pt(s1 + er, q1 + o, y), pt(s0 - el, q1 + o, y)];
      solid(b, foot, [pt(s0 + hl, q0 + k, r.ridge), pt(s1 - hr, q0 + k, r.ridge), pt(s1 - hr, q1 - k, r.ridge), pt(s0 + hl, q1 - k, r.ridge)], r.c);
    } else {
    const foot = [pt(s0 - el, q0 - o, y), pt(s1 + er, q0 - o, y), pt(s1 + er, q1 + o, y), pt(s0 - el, q1 + o, y)], ridge = [pt(s0 + hl, m, r.ridge), pt(s1 - hr, m, r.ridge), pt(s1 - hr, m + 0.02, r.ridge), pt(s0 + hl, m + 0.02, r.ridge)];
    solid(b, foot, ridge, r.c);
    }
  }
  if (r.gutter && !r.across) for (const [p, q] of [[[u0, v0 - o], [u1, v0 - o]], [[u1, v1 + o], [u0, v1 + o]]] as [P2, P2][]) { const f = G.fr(p, q); slab(b, f.f, f.len / 2, y - 0.16, f.len + 0.1, 0.18, 0.14, r.gutter, -0.1); }
}

export function plain(b: BuildingTools, h: Plain) {
  const {G, L} = frontFrame(h.a, h.c), v0 = h.v0 ?? 0, v1 = v0 + h.depth, [kl, kr] = h.skew ?? [0, 0], R: P2[] = [[0, v0], [L, v0], [L + kr, v1], [-kl, v1]], roof = h.roof ?? {kind: 'flat'};
  resetFaces();
  const crossed = h.foot ? h.front.filter(l => l.y < h.foot!.h && l.y + l.h > h.foot!.h) : [], foot = crossed.length ? undefined : h.foot, [F, E, B, W] = R.map((p, i) => face(G.fr(p, R[(i + 1) % 4]), i === 0 && foot ? foot.h : 0, h.top, h.wall));
  const low = foot ? face(G.fr(R[0], R[1]), 0, foot.h, foot.c) : F;
  for (const l of h.front) light(b, foot && l.y + l.h / 2 < foot.h ? low : F, l);
  (h.back ?? []).forEach(l => light(b, B, l)); (h.left ?? []).forEach(l => light(b, W, l)); (h.right ?? []).forEach(l => light(b, E, l));
  flushFaces(b);
  G.capDown(b, R, 0, h.wall); G.capUp(b, R, h.top, h.roofing);
  if (h.foot && crossed.length) {
    // the coloured foot between everything that opens in it
    let from = 0;
    for (const l of [...h.front.filter(q => q.y < h.foot!.h).sort((p, q) => p.t - q.t), {t: L + 0.001, w: 0}]) { const to = l.t - l.w / 2; if (to - from > 0.05) slab(b, F.f, (from + to) / 2, 0, to - from, h.foot.h, 0.04, h.foot.c); from = Math.max(from, l.t + l.w / 2); }
  }
  for (const [t, y, w, hh, out, c] of h.slabs ?? []) slab(b, F.f, t, y, w, hh, out, c);
  for (const [t, c] of h.pipes ?? []) pipe(b, F, t, 0.1, h.top - 0.2, c);
  for (const k of h.balconies ?? []) balcony(b, F, k.t0, k.w, k.d, k.y, {slab: k.slab ?? 'concrete', rail: k.rail ?? 'pink', ...(k.parapet ? {parapet: k.parapet} : {})});
  if (roof.kind === 'flat') { if (roof.edge) for (const f of [F, E, B, W]) slab(b, f.f, f.len / 2, h.top - (roof.edgeH ?? 0.25) + 0.06, f.len + 0.06, roof.edgeH ?? 0.25, 0.1, roof.edge, -0.04); }
  else pitched(b, G, [0, L, v0, v1], h.top, roof, h.wall);
  for (const d of h.dormers ?? []) {
    resetFaces();
    const q: P2[] = [[d.t - d.w / 2, d.back], [d.t + d.w / 2, d.back], [d.t + d.w / 2, d.back + 2.2], [d.t - d.w / 2, d.back + 2.2]], f = q.map((p, i) => face(G.fr(p, q[(i + 1) % 4]), d.y, d.y + d.h, d.c))[0];
    opening(b, f, d.w / 2, d.y + 0.16, d.w - 0.3, d.h - 0.32, {depth: 0.08, frame: 'frame', edge: 0.07});
    flushFaces(b);
    G.capUp(b, q, d.y + d.h, d.c); G.capDown(b, q, d.y, d.c);
  }
  return {G, L, F, back: B, left: W, right: E};
}

type Uv = ReturnType<typeof frontFrame>['G'];
/** A body with the same outline all along `u` or `v`: `outline` in (across, height), from `from` to `to`. */
export function extrude(b: BuildingTools, G: Uv, outline: P2[], along: 'u' | 'v', from: number, to: number, c: Col) {
  const ring = (s: number) => outline.map(([q, y]): [number, number, number] => { const p = along === 'u' ? G.A(s, q) : G.A(q, s); return [p[0], y, p[1]]; });
  solid(b, ring(from), ring(to), c);
}
/** A flat painted shape on a wall. */
export const paint = (b: BuildingTools, F: FR, pts: P2[], c: Col, out: number) => addPolys(b, F.f, [{pts: pts.map(([t, y]) => [t, y, out])}], c);
export const disc = (t: number, y: number, r: number, n = 18, ry = r): P2[] => Array.from({length: n}, (_, i) => [t + r * Math.cos(i * 2 * Math.PI / n), y + ry * Math.sin(i * 2 * Math.PI / n)]);
export const box = (t0: number, t1: number, y0: number, y1: number): P2[] => [[t0, y0], [t1, y0], [t1, y1], [t0, y1]];
/** A window or door given by its left and right end. */
export const span = (t0: number, t1: number, y: number, h: number, o: Partial<Light> = {}): Light => ({t: (t0 + t1) / 2, w: t1 - t0, y, h, ...o});

/** The wall left over an arched head: the two corners of a square opening, flush with the wall. `rise` is the arch's height. */
export function archHead(b: BuildingTools, F: FR, t: number, w: number, top: number, rise: number, c: Col, out = -0.02) {
  const r = w / 2;
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const q = (k: number): P2 => { const a = k * Math.PI / 12; return [t + s * r * Math.cos(a), top - rise + rise * Math.sin(a)]; }, tri: P2[] = [[t + s * r, top], q(i), q(i + 1)]; paint(b, F, s > 0 ? [tri[0], tri[2], tri[1]] : tri, c, out); }
}

/**
 * A gable flush with the wall under it, from `y0` (the top of that wall) over t0..t1: straight up to `eave`, then to a point at `apex`,
 * with its windows cut in and its own little roof running `back` metres into the roof behind. `boards` edges it with a verge.
 */
export function wallGable(b: BuildingTools, G: Uv, o: {t0: number; t1: number; y0: number; eave: number; apex: number; back: number; wall: Col; roof: Col; boards?: Col; lights: Light[]}) {
  const {t0, t1, y0, eave, apex, wall: c} = o, L = t1 - t0, m = L / 2, g = G.fr([t0, 0], [t1, 0]), k = Math.max(...o.lights.map(l => Math.abs(l.t - m) + l.w / 2)) + 0.12, yt = Math.max(...o.lights.map(l => l.y + l.h)) + 0.12;
  resetFaces();
  const F = face(G.fr([t0 + m - k, 0], [t0 + m + k, 0]), y0, yt, c);
  for (const l of o.lights) light(b, F, {...l, t: l.t - m + k});
  flushFaces(b);
  const T = 0.2, poly = (...pts: [number, number, number?][]) => ({pts: pts.map(([t, y, z]): [number, number, number] => [t, y, z ?? 0])});
  addPolys(b, g.f, [poly([0, y0], [m - k, y0], [m - k, yt], [0, eave]), poly([m + k, y0], [L, y0], [L, eave], [m + k, yt]), poly([0, eave], [m - k, yt], [m, apex]), poly([m - k, yt], [m + k, yt], [m, apex]), poly([m + k, yt], [L, eave], [m, apex]),
    poly([0, y0, -T], [0, y0], [0, eave], [0, eave, -T]), poly([L, y0], [L, y0, -T], [L, eave, -T], [L, eave]), poly([0, eave], [m, apex], [m, apex, -T], [0, eave, -T]), poly([m, apex], [L, eave], [L, eave, -T], [m, apex, -T]), poly([0, y0], [0, y0, -T], [L, y0, -T], [L, y0])], c);
  extrude(b, G, [[t0, y0], [t1, y0], [t1, eave], [t0 + m, apex], [t0, eave]], 'v', T, o.back, c);
  const s = (apex - eave) / m, side = (dir: number, out: number, lo: number, hi: number): P2[] => { const e = t0 + m + dir * (m + out); return [[e, eave - out * s + lo], [t0 + m, apex + lo], [t0 + m, apex + hi], [e, eave - out * s + hi]]; };
  for (const dir of [-1, 1]) { extrude(b, G, side(dir, 0.18, 0.02, 0.15), 'v', -0.2, o.back, o.roof); if (o.boards) extrude(b, G, side(dir, 0.18, -0.24, 0.17), 'v', -0.28, -0.21, o.boards); }
}

/** The middle of a gable of any outline: a strip `m` ± `k` from y0 to y1 with its windows cut in, 0.35 thick. The gable's flanks are extruded beside it. */
export function gableMiddle(b: BuildingTools, G: Uv, o: {m: number; k: number; y0: number; y1: number; wall: Col; lights: Light[]}) {
  resetFaces();
  const F = face(G.fr([o.m - o.k, 0], [o.m + o.k, 0]), o.y0, o.y1, o.wall);
  for (const l of o.lights) light(b, F, {...l, t: l.t - o.m + o.k});
  flushFaces(b); extrude(b, G, box(o.m - o.k, o.m + o.k, o.y0, o.y1), 'v', 0.2, 0.35, o.wall);
}

/**
 * A cream dormer standing over a gutter, `v` behind the wall, with a flat lid and, on old houses, the hoisting beam out of its top.
 * `y` its foot, `h` to the lid.
 */
export function lidDormer(b: BuildingTools, G: Uv, o: {t: number; y: number; w: number; h: number; v: number; back?: number; c?: Col; beam?: Col; cols?: number}) {
  const c = o.c ?? 'stone', t0 = o.t - o.w / 2, ring: P2[] = [[t0, o.v], [t0 + o.w, o.v], [t0 + o.w, o.v + (o.back ?? 2)], [t0, o.v + (o.back ?? 2)]];
  resetFaces();
  const f = ring.map((p, i) => face(G.fr(p, ring[(i + 1) % 4]), o.y, o.y + o.h, c))[0];
  light(b, f, {t: o.w / 2, y: o.y + 0.16, w: o.w - 0.36, h: o.h - 0.42, cols: o.cols ?? 2, depth: 0.08, edge: 0.06, bar: 0.05});
  flushFaces(b); G.capUp(b, ring, o.y + o.h, 'slate'); G.capDown(b, ring, o.y, c);
  slab(b, f.f, o.w / 2, o.y + o.h - 0.13, o.w + 0.26, 0.17, 0.14, c, -0.04);
  if (o.beam) slab(b, f.f, o.w / 2, o.y + o.h + 0.05, 0.13, 0.17, 0.95, o.beam, -0.6);
}

/**
 * One tier of a building on any plan: the walls of `ring` (along the front first, left to right as seen, then round) between y0 and y1,
 * with openings per edge counted from that edge's own left end. Tiers of another colour stack on one another; a corner cut into three
 * short edges reads as round. Returns the frame of each edge for trim.
 */
export function tier(b: BuildingTools, G: Uv, ring: P2[], y0: number, y1: number, wall: Col, lights: Record<number, Light[]> = {}, roofing: Col = 'slate') {
  resetFaces();
  const f = ring.map((p, i) => face(G.fr(p, ring[(i + 1) % ring.length]), y0, y1, wall));
  for (const [i, ls] of Object.entries(lights)) for (const l of ls) light(b, f[Number(i)], l);
  flushFaces(b); G.capUp(b, ring, y1, roofing); if (y0 > 0.01) G.capDown(b, ring, y0, wall);
  return f;
}
