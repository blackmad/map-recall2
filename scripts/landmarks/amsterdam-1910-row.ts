/**
 * A street of about 1910 as one line per house: where its bays stand, which of them have balcony doors, the outline of its gable, its shop or
 * its front doors. The pieces are those of amsterdam-1900/pieces.ts and clercq-84-builder.ts; this file only sets them out.
 *
 * Used for the Admiraal de Ruijterweg (admiraal-builder.ts), where whole blocks repeat two or three fronts with another gable on each.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {archedLight, archPoints, archRing, balcony, balconyDoors, bands, brickFront, dormer, glazingBars, holeRing, mansard, Pen, railing, rect, sashWindow, stairPorch, tripleDoors, type Col, type Hole, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {length, type Ground} from './clercq-95-builder';
import {eaves} from './clercq-79-builder';
import {flatDormer} from './clercq-even-builder';
import {body, finish, type Floor, type Gable, type Rest} from './clercq-84-builder';

export const STONE: Col = 'stone', PAINT: Col = 'white', GREY: Col = 'concrete', TRIM: Col = 'ochre', WOOD: Col = 'bronze', TERRA: Col = 'red', TILE: Col = 'gold', BAND: Col = 'blue';
export const BRICK: Look = {wall: 'brick', arch: 'greyBrick', frame: 'frame', sash: 'frame', sill: 'stone', iron: 'dark', trim: 'white', roof: 'slate', glass: 'glass'};
const BARE = {rise: 0};

/** The head over an opening: a flat brick course, a white block, a half round of patterned brick, a round-headed window, cream blocks at both ends, a shallow relieving arch with the wall's own brick under it. */
export type Head = 'flat' | 'lintel' | 'white' | 'field' | 'round' | 'blocks' | 'arch';
/** `t` along the front from the viewer's left; `door` the lowest floor with balcony doors; `side` narrow lights to both sides, their distance from t. */
export interface Bay {t: number; w?: number; door?: number; wide?: number; side?: number; grid?: boolean; /** one window under a round-cornered arch on every floor */ arched?: boolean; /** another head on the top floor */ top?: Head; /** its own head on every floor it stands on */ head?: Head; /** only these floors */ floors?: number[]; /** two narrow windows this far to both sides of t, under one stone lintel each floor */ pair?: number; /** the sill this much higher, for a small window over a stair */ raise?: number; /** the head this much lower */ low?: number}
/** A brick bay standing out on canted sides over the floors `on`, with a railing on its flat top. */
export interface Oriel {/** how far the slanting sides run along the wall, about a quarter of the width by default */ cant?: number; t: number; w: number; on: number[]; depth?: number; /** runs up into the gutter, which turns round it */ up?: number; /** boarded white, its middle light in three */ white?: boolean | Col}
/** A gable from its shoulder up to its top, one half: [distance from the middle, height]. */
export interface Top {m: number; half: Pt[]; /** the whole outline from left to right in place of `half`, for a gable that two houses share */ line?: Pt[]; /** its window */ w?: number; y: [number, number]; n?: number; /** more windows beside it: place and width */ also?: Pt[]; round?: boolean; at?: number; coping?: Col; hoist?: boolean; /** white boards along the slopes */ barge?: boolean}
export interface Front {S: Floor[]; slope: Slope; bays: Bay[]; heads?: Head[]; tops?: Top[]; g: Ground; k?: Look; band?: Col | null; bandYs?: number[]; dormers?: number[]; /** tall white dormers over the doors: a pointed roof, or a flat one */ lucarnes?: {t: number; w?: number; flat?: boolean; /** height of a flat one */ h?: number}[]; /** broad dormers of three lights */ broad?: number[];
  gutter?: 'arcade' | 'rail' | 'blocks' | 'coping'; oriels?: Oriel[]; /** half-timbered attic from this height up */ attic?: number; /** round arches over a pair of doors */ arches?: number[]; /** the top of the ground storey, 4 m by default */ foot?: number; /** the top of its doors, 3.05 m by default */ doorTop?: number; /** chimneys on the wall's edge: place and top */ chimneys?: Pt[];
  /** an open stair behind a brick arch: its middle and width */ porch?: Pt; pipe?: number; ends?: [number, number]; bare?: boolean; /** how far the house runs back, 11.5 m by default */ deep?: number; party?: number[]; iron?: number; more?: (p: Pen, W: number) => void}

function head(p: Pen, k: Look, t: number, w: number, y: number, kind: Head) {
  const a = t - w / 2, z = t + w / 2;
  if (kind === 'flat') p.face(rect(a - 0.06, z + 0.06, y + 0.06, y + 0.3), [], 0.014, k.arch);
  if (kind === 'lintel') { p.box(a - 0.1, z + 0.1, y + 0.02, y + 0.24, 0, 0.05, TRIM); for (const x of [a - 0.1, z]) p.box(x, x + 0.1, y - 0.16, y + 0.02, 0, 0.05, TRIM); }
  if (kind === 'white') { p.box(a - 0.18, z + 0.18, y + 0.04, y + 0.52, 0, 0.05, TRIM); for (const x of [a - 0.18, z]) p.box(x, x + 0.18, y - 0.1, y + 0.04, 0, 0.05, TRIM); }
  if (kind === 'blocks') { p.face(rect(a, z, y + 0.06, y + 0.3), [], 0.012, k.arch); p.face([[a - 0.2, y - 0.05], [a, y - 0.05], [a, y + 0.3], [a - 0.1, y + 0.42]], [], 0.02, STONE); p.face([[z, y - 0.05], [z + 0.2, y - 0.05], [z + 0.1, y + 0.42], [z, y + 0.3]], [], 0.02, STONE); }
}
/** A wide opening's patterned field under one shallow arch. */
function field(p: Pen, k: Look, t: number, w: number, y: number, fill: Col = TILE) {
  const r = 0.46, n = 10, arc = Array.from({length: n + 1}, (_, i): Pt => { const x = -1 + 2 * i / n; return [t + x * w / 2, y + 0.05 + r * (1 - x * x)]; });
  p.face([[t - w / 2, y], [t + w / 2, y], ...[...arc].reverse()], [], 0.012, fill);
  archRing(p, {t, w: w + 0.04, sill: y - 1, spring: y + 0.05, crown: y + 0.05 + r}, k.arch, {th: 0.2});
}
function opening(p: Pen, holes: Pt[][], k: Look, c: Bay, s: Floor, i: number, kind: Head) {
  if (c.pair) { const w = c.w ?? 0.6, sill = s.sill + 0.35; for (const e of [-1, 1]) { const t = c.t + e * c.pair; sashWindow(p, holes, k, {t, w, sill, head: s.head - 0.1, ...BARE}); if (kind === 'blocks') head(p, k, t, w, s.head - 0.1, kind); } if (kind !== 'blocks') p.box(c.t - c.pair - w / 2 - 0.12, c.t + c.pair + w / 2 + 0.12, s.head - 0.08, s.head + 0.16, 0, 0.04, STONE); return; }
  const w = c.w ?? 1.15, wide = w > 1.75, door = c.door !== undefined && i >= c.door, sill = door ? s.floor + 0.02 : s.sill + (c.raise ?? 0), up = kind === 'arch' && !wide ? {rise: 0.24, ring: {th: 0.2}} : kind === 'field' && !wide ? {rise: w * 0.46, fill: TILE, ring: {th: 0.16}} : BARE;
  if (kind === 'round' && !wide && !door) { archedLight(p, holes, k, {t: c.t, w, sill, spring: s.head - w * 0.42, crown: s.head + w * 0.06}, {bars: 'transom', ring: {th: 0.22}}); return; }
  if (wide && !door && kind === 'round') { archedLight(p, holes, k, {t: c.t, w, sill, spring: s.head - w * 0.22, crown: s.head + 0.05}, {bars: 'transom', posts: [c.t - w / 6, c.t + w / 6], ring: {th: 0.24}}); return; }
  if (wide && !door) { for (const j of [-1, 0, 1]) sashWindow(p, holes, k, {t: c.t + j * w / 3, w: w / 3 - 0.02, sill, head: s.head, ...BARE}); }
  else if (wide) tripleDoors(p, holes, k, {t: c.t, w, foot: door ? s.floor + 0.05 : s.sill, head: s.head, plain: !c.grid});
  else if (door) balconyDoors(p, holes, k, {t: c.t, w, foot: sill, head: s.head, ...up});
  else sashWindow(p, holes, k, {t: c.t, w, sill, head: s.head, ...up});
  if (c.grid && !wide) glazingBars(p, k, {t: c.t, w, sill: s.sill, head: s.head}, door ? 0.7 : undefined);
  if (c.side) for (const e of [-1, 1]) { const q = {t: c.t + e * c.side, w: 0.5, sill: s.sill, head: s.head - 0.28}; sashWindow(p, holes, k, {...q, ...BARE}); p.box(q.t - 0.3, q.t + 0.3, q.head + 0.04, q.head + 0.2, 0, 0.04, STONE); }
  if (kind === 'field' || kind === 'arch') { if (wide) field(p, k, c.t, w, s.head, kind === 'arch' ? k.wall : TILE); } else head(p, k, c.t, w, s.head, kind === 'round' ? 'flat' : kind);
}
/** The gutter on its row of small brick arches, or the brick balustrade that stands in for it. */
function arcade(p: Pen, t0: number, t1: number, e: number, c: Col) {
  p.run([[0, e - 0.26], [0.3, e - 0.26], [0.4, e - 0.1], [0.4, e], [0, e]], t0, t1, TRIM);
  const n = Math.max(1, Math.round((t1 - t0) / 0.34)), w = (t1 - t0) / n;
  p.face(rect(t0, t1, e - 0.4, e - 0.26), [], 0.09, c);
  for (let i = 0; i < n; i++) p.face([[t0 + w * i + 0.03, e - 0.4], [t0 + w * (i + 0.5), e - 0.62], [t0 + w * (i + 1) - 0.03, e - 0.4]], [], 0.09, c);
}
function rail(p: Pen, k: Look, t0: number, t1: number, e: number) {
  p.box(t0, t1, e - 0.12, e, -0.24, 0.08, k.arch); p.box(t0, t1, e + 0.46, e + 0.6, -0.26, 0.05, k.arch);
  const n = Math.max(1, Math.round((t1 - t0) / 0.3));
  for (let i = 0; i <= n; i++) { const t = t0 + 0.06 + (t1 - t0 - 0.12) * i / n; p.box(t - 0.06, t + 0.06, e, e + 0.46, -0.2, -0.04, k.arch); }
}
export const outline = (v: Top, e: number): Pt[] => v.line ? [[v.line[0][0], e], ...v.line, [v.line[v.line.length - 1][0], e]] : [[v.m - v.half[0][0], e], ...v.half.map(([d, y]): Pt => [v.m - d, y]), ...[...v.half].reverse().map(([d, y]): Pt => [v.m + d, y]), [v.m + v.half[0][0], e]];

/** White boards standing out along a timber gable's two slopes, on short brackets. */
function barge(p: Pen, v: Top) {
  const [d, y] = v.half[0], [, top] = v.half[v.half.length - 1];
  for (const s of [-1, 1]) {
    const q: Pt[] = [[v.m + s * (d + 0.1), y - 0.12], [v.m, top - 0.02], [v.m, top + 0.2], [v.m + s * (d + 0.1), y + 0.1]];
    p.slab(s < 0 ? q : q.reverse(), 0.3, 0.42, TRIM); p.slab(s < 0 ? q.map(([t, h]): Pt => [t, h + 0.05]) : q.map(([t, h]): Pt => [t, h + 0.05]), -0.3, 0.3, 'slate');
    for (let i = 1; i < 5; i++) { const u = i / 5, t = v.m + s * d * u, h = top + (y - top) * u - 0.22; p.box(t - 0.05, t + 0.05, h, h + 0.12, 0, 0.32, TRIM); }
  }
}
/** The white plaster between dark-lined timbers that some of the gables have from the gutter up. */
function timber(p: Pen, W: number, y: number, e: number, tops: Top[]) {
  p.face(rect(0, W, y, e - 0.3), [], 0.075, TRIM); p.face(rect(0, W, y - 0.05, y + 0.03), [], 0.085, 'greyBrick');
  for (const v of tops) {
    const [d, h] = v.half[0], top = v.half[v.half.length - 1][1], w = (v.w ?? 0.95) / 2 + 0.02, t = v.at ?? v.m;
    p.face([[v.m - d, e - 0.62], [v.m + d, e - 0.62], [v.m + d, h], [v.m, top], [v.m - d, h]], [rect(t - w, t + w, v.y[0] - 0.02, v.y[1] + 0.02)], 0.02, TRIM);
  }
}
function oriel(b: BuildingTools, p: Pen, look: Look, v: Oriel, S: Floor[], low: number) {
  const k: Look = v.white ? {...look, wall: v.white === true ? TRIM : v.white, arch: TRIM} : look;
  const D = v.depth ?? 0.75, c = v.cant ?? Math.min(0.75, v.w * 0.27), l = length(p.f), u: P2 = [(p.f.b[0] - p.f.a[0]) / l, (p.f.b[1] - p.f.a[1]) / l], at = (t: number, o: number): P2 => [p.f.a[0] + u[0] * t - u[1] * o, p.f.a[1] + u[1] * t + u[0] * o];
  const a = v.t - v.w / 2, z = v.t + v.w / 2, pts: Pt[] = [[a, 0], [a + c, D], [z - c, D], [z, 0]], foot = Math.max(low + 0.02, S[v.on[0]].sill - 0.75), top = v.up ?? S[v.on[v.on.length - 1]].head + 0.75;
  for (let i = 0; i < 3; i++) {
    const q = new Pen(b, {a: at(...pts[i]), b: at(...pts[i + 1])}), W = length(q.f), holes: Pt[][] = [];
    if (v.white && i === 1 && W > 1.6) for (const f of v.on) for (const j of [-1, 0, 1]) sashWindow(q, holes, k, {t: W / 2 + j * (W - 0.24) / 3, w: (W - 0.24) / 3 - 0.02, sill: S[f].sill, head: S[f].head, ...BARE});
    else for (const f of v.on) sashWindow(q, holes, k, {t: W / 2, w: i === 1 ? Math.min(1.15, W - 0.2) : W - 0.42, sill: S[f].sill, head: S[f].head, ...BARE});
    brickFront(q, k, rect(0, W, foot, top), holes);
    if (v.up) { q.box(-0.1, W + 0.1, top - 0.34, top + 0.02, -0.1, 0.28, TRIM); q.box(-0.02, W + 0.02, foot - 0.02, foot + 0.12, -0.2, 0.05, k.sill); continue; }
    q.box(-0.05, W + 0.05, top - 0.02, top + 0.12, -0.2, 0.08, k.sill); q.box(-0.02, W + 0.02, foot - 0.02, foot + 0.12, -0.2, 0.05, k.sill);
  }
  for (const [y, up] of [[top + 0.02, 1], [foot, -1]]) { const T = pts.map(([t, o]): [number, number, number] => [t, y, o]); p.tris(up > 0 ? [T[0], T[1], T[2], T[0], T[2], T[3]] : [T[0], T[2], T[1], T[0], T[3], T[2]], k.sill); }
  if (!v.up) railing(p, k, a + c * 0.6, z - c * 0.6, top + 0.12, 0.9, D, 0.2);
}

export function front(b: BuildingTools, a: P2, z: P2, o: Front) {
  const p = new Pen(b, {a, b: z}), W = length(p.f), holes: Pt[][] = [], k = o.k ?? BRICK, e = o.slope.eaves, foot = o.foot === undefined ? 4 : Math.min(o.foot, o.S[0]?.floor ?? o.foot), top = o.doorTop ?? (o.arches?.length ? foot - 0.95 : Math.min(3.05, foot - 0.45));
  /** the arched light over a pair of doors, clear of their head */
  const over = (c: number): Hole => { const y = Math.max(foot - 0.9, top + 0.06); return {t: c, w: 1.5, sill: y, spring: y + 0.04, crown: Math.max(y + 0.45, Math.min(y + 0.7, foot - 0.3))}; };
  const lights: Hole[] = [...(o.arches ?? []).map(over), ...o.more?.opens ?? []];
  const above = [...o.g.above ?? [], ...lights.filter(h => h.sill < foot).map(holeRing)];
  holes.push(...lights.filter(h => h.sill >= foot).map(holeRing)); // lights over a tall shop front stand in the wall above the ground storey
  const g: Ground = o.foot === undefined ? {...o.g, above} : {...o.g, above, foot, doors: o.g.doors?.map(d => ({...d, h: top}))};
  for (const c of o.bays) for (const [i, s] of o.S.entries()) if (!c.floors || c.floors.includes(i)) opening(p, holes, k, c, c.low ? {...s, head: s.head - c.low} : s, i, (c.arched ? 'round' : c.head ?? (i === o.S.length - 1 ? c.top : undefined)) ?? o.heads?.[i] ?? 'flat');
  for (const v of o.oriels ?? []) oriel(b, p, k, v, o.S, foot);
  if (o.band !== null) bands(p, o.band ?? BAND, o.bandYs ?? o.S.flatMap(s => [s.sill - 0.45, s.head - 0.55]), 0, W, holes, 0.08, 0.008);
  for (const c of o.bays) if (c.door !== undefined) for (const [i, s] of o.S.entries()) if (i >= c.door && (!c.floors || c.floors.includes(i))) { const w = c.w ?? 1.15; balcony(p, k, {t: c.t, w: c.wide ?? w + (w > 1.75 ? 0.75 : 0.7), top: s.floor, corbel: 'bracket', gap: o.iron ?? 0.2}); }
  for (const c of o.arches ?? []) archedLight(p, [], {...k, frame: TRIM, sill: TRIM}, over(c), {posts: [c], ring: {th: 0.2}});
  o.more?.(p, W);
  const gables = (o.tops ?? []).map((v): Gable => { const line = outline(v, e), t = v.at ?? v.m, w = v.w ?? 0.95, [y0, y1] = v.y;
    return {l: line[0][0], r: line[line.length - 1][0], shoulder: line[1][1], line, coping: v.coping ?? k.arch, ...(v.hoist === false ? {} : {hoist: Math.max(...v.half.map(q => q[1])) - 0.6}), ...(v.line ? {peak: v.line.reduce((a, q) => q[1] > a[1] ? q : a)[0]} : {}),
      lights: attic => { for (const [x, u] of v.also ?? []) if (v.round) archedLight(p, attic, k, {t: x, w: u, sill: y0, spring: y1 - u * 0.42, crown: y1}, {bars: 'post'}); else sashWindow(p, attic, k, {t: x, w: u, sill: y0, head: y1, ...BARE}); if (v.round) archedLight(p, attic, k, {t, w, sill: y0, spring: y1 - w * 0.42, crown: y1}, {bars: 'post'}); else for (let i = 0, n = v.n ?? 1; i < n; i++) sashWindow(p, attic, k, {t: t - w / 2 + w / n * (i + 0.5), w: w / n - 0.02, sill: y0, head: y1, ...BARE}); }}; });
  const open = o.porch ? stairPorch(p, holes, k, {at: 'middle', t: o.porch[0], w: o.porch[1], bare: true}) : undefined;
  const rest: Rest = {k, open, slope: o.slope, gables, plainDormers: true, dormers: (o.dormers ?? []).map(t => ({t, w: 0.75})), pipe: o.pipe, ends: o.ends, g,
    lip: (q, t0, t1) => { if (o.gutter === 'rail') rail(q, k, t0, t1, e); else if (o.gutter === 'blocks') eaves(q, t0, t1, e); else if (o.gutter === 'coping') q.box(t0, t1, e - 0.02, e + 0.1, -0.25, 0.06, k.arch); else arcade(q, t0, t1, e, k.wall === 'greyBrick' ? 'brick' : TERRA); }};
  finish(p, holes, rest);
  // where a gable's shoulders lie below the roof edge the roof runs on behind them
  for (const v of o.tops ?? []) { if (v.line) continue; const i = v.half.findIndex(q => q[1] >= o.slope.roof), d = v.half[0][0]; if (i < 1) continue;
    const [d0, y0] = v.half[i - 1], [d1, y1] = v.half[i], cut = d - (d0 + (d1 - d0) * (o.slope.roof - y0) / (y1 - y0)) + 0.1; mansard(p, k, o.slope, [[Math.max(0, v.m - d), v.m - d + cut], [v.m + d - cut, Math.min(W, v.m + d)]]); }
  for (const v of o.tops ?? []) if (v.barge) barge(p, v);
  if (o.attic) timber(p, W, o.attic, e, o.tops ?? []);
  for (const v of o.lucarnes ?? []) if (v.flat) flatDormer(p, k, v.t, v.w ?? 1.3, 2, e + 0.12, e + 0.12 + (v.h ?? 1.98)); else dormer(p, {...k, trim: TRIM}, o.slope, {t: v.t, w: v.w ?? 1.25, y0: e + 0.1, y1: e + 1.6});
  for (const t of o.broad ?? []) flatDormer(p, k, t, 1.75, 3, e + 0.2, e + 1.05);
  for (const [t, y] of o.chimneys ?? []) { p.box(t - 0.55, t + 0.55, e - 2.4, y, -0.5, 0.09, k.wall); p.box(t - 0.6, t + 0.6, y - 0.02, y + 0.1, -0.55, 0.14, k.arch); }
  if (!o.bare) body(b, p.f, k, o.party ?? [], o.slope, o.deep);
}

/* The pavement storey in a word: shops, windows of ground-floor homes, front doors in pairs. */
export const shop = (t0: number, t1: number, col: Col = GREY, y0 = 0.6, y1 = 2.9, fascia = 0.6) => ({t0, t1, y0, y1, col, fascia});
export const doors = (t0: number, n = 2, leaf: Col = WOOD, w = 0.72) => Array.from({length: n}, (_, i) => ({t0: t0 + i * (w + 0.08), t1: t0 + i * (w + 0.08) + w, leaf}));
export const win = (t: number, w = 1.1, sill = 1.35, head = 3.45) => ({t, w, sill, head, flat: true});
