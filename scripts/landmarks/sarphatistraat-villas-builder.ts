/**
 * The flats of 1988 on the old barracks ground between the Sarphatistraat and the Singelgracht.
 *
 * Six free-standing buildings of one design (`villa`): two halves half a floor apart, the street half with a railed terrace round its top floor, the
 * canal half with deep balconies either side of a brick middle and glass top rooms behind corner terraces. All six outlines are congruent, so one set of
 * measures serves them; the one on the street is dark brick with white frames and has its two halves the other way round in height.
 *
 * The long row along the street, "Nescio", is the old barracks building made into flats: three pavilions with two wings set back between them,
 * white window surrounds with rounded heads, a white attic band and tiled hipped roofs; its rear is white.
 *
 * Metres read off grids over the panoramas of 31 December 2021, 26 January 2021 (from the water), 21 November 2018 and 7 January 2020, CC BY 4.0;
 * roof heights from AHN. Not read: the banner's lettering.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, pipe, slab, type Col, type FR, type P2} from './modern-front-kit';
import {archHead, extrude, frontFrame, pitched, span, tier, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {edgeFrame} from './outline-block-kit';

type At = (u: number, v: number) => P2;
type Villa = {
  /** middle of the canal front, width of the entrance recess */ m: number; gap: number;
  /** roofs above the street: terrace and top floor of the street half, corner terraces and top of the canal half */ low: number; mid: number; corner: number; high: number;
  /** the top floor of the street half stands flush with the front between its corner terraces */ flush?: boolean;
  /** the canal half stands on a dark set-back foot this high */ foot?: number;
  /** windows of the canal front: columns on every floor, columns of the top floor, the tall one, pipes */ cols: number[]; top: number[]; tall: number; pipes: number[];
};
const STEP = 2.67, FRAME = {frame: 'stone', edge: 0.08, sill: 'greyBrick'} as const;
const mirror = (ts: number[], L: number) => ts.map(t => L - t);

function villa(b: BuildingTools, at: At, o: Villa) {
  const ring0 = [at(0, 0), at(1, 0)], {G} = edgeFrame(ring0, 0), fr = (p: P2, q: P2): FR => G.fr(p, q);
  const {m, gap, low, mid, corner, high} = o, ARM = 11.3, half = ARM + gap / 2, L = m - half, R = m + half, s0 = L + 2.4, s1 = R - 2.4, V = 15.1, N = 7.6, F = -0.85, back = 1.2;
  const nTop = (r: number) => low - 1.35 - (3 - r) * STEP, sTop = (r: number) => high - 1.0 - (4 - r) * STEP;
  const win = (t: number, w: number, top: number, h = 1.35): Light => span(t - w / 2, t + w / 2, top - h, h, {...FRAME, at: [w * 0.44], bars: [0.36]});
  const strip = (t: number, top: number): Light => span(t - 0.9, t + 0.9, top - 0.95, 0.95, {...FRAME, at: [0.62, 1.2]});
  const four = [0, 1, 2, 3], five = [...four, 4];
  // street half: arms either side of the entrance recess, windows wrapping the outer corners
  const g0 = m - gap / 2, g1 = m + gap / 2;
  const arm = (left: boolean): Light[] => { const x = (t: number) => left ? t : ARM - t; return four.flatMap(r => [win(x(0.42), 0.52, nTop(r)), strip(x(4.9), nTop(r)), win(x(7.8), 1.35, nTop(r)), win(x(9.75), 1.35, nTop(r))]); };
  const side = (left: boolean, up = false): Light[] => { const D = V - N, x = (t: number) => left ? t : D - t; return up ? [win(x(4.35), 0.65, nTop(4)), win(x(6.1), 1.4, nTop(4))] : four.flatMap(r => [win(x(1.0), 1.45, nTop(r)), win(x(4.35), 0.65, nTop(r)), win(x(6.1), 1.4, nTop(r))]); };
  const wide = gap > 4, hall: Light[] = wide
    ? [span(0.5, 2.6, 0.06, 3.1, {frame: 'stone', back: 'stone', at: [1.05], bars: [2.1], depth: 0.4}), span(2.95, 5.05, 0.06, 3.1, {frame: 'stone', at: [1.05], bars: [2.1], depth: 0.4}), ...[4.55, 7.25, 9.95].flatMap(y => [span(1.0, 2.4, y, 1.4, {...FRAME, cols: 2}), span(3.1, 4.5, y, 1.4, {...FRAME, cols: 2})])]
    : [span(0.2, gap - 0.2, 0.06, 5.5, {frame: 'stone', at: [0.5, 1.5], bars: [2.2, 3.1, 4.3], depth: 0.35}), ...[7.0, 9.95].map(y => span(0.5, 1.95, y, 1.5, {...FRAME, cols: 2}))];
  tier(b, G, [at(L, N), at(R, N), at(R, V), at(g1, V), at(g1, V - 1.68), at(g0, V - 1.68), at(g0, V), at(L, V)], -9, low, 'brick', {
    0: four.flatMap(r => [1.05, 2 * half - 1.05].map(t => span(t - 0.6, t + 0.6, nTop(r) - 2.0, 2.0, {frame: 'stone', cols: 2, edge: 0.08}))), 1: side(false), 2: arm(true), 4: hall, 6: arm(false), 7: side(true)}, 'slate');
  if (!wide) slab(b, fr(at(g1, V - 1.68), at(g0, V - 1.68)).f, gap / 2, 5.62, gap - 0.04, 0.24, 0.5, 'concrete', -0.02);
  const doors = fr(at(g1, V - 1.68), at(g0, V - 1.68)); for (const t of wide ? [1.05, 4.5] : [0.5, gap - 0.5]) slab(b, doors.f, t, 0.1, wide ? 0.9 : 0.55, 2.0, 0.07, 'concrete', -0.38);
  const e = 5.6, T = V - 2.4;
  if (o.flush) tier(b, G, [at(L, N), at(R, N), at(R, T), at(R - e, T), at(R - e, V), at(g1, V), at(g1, V - 2.6), at(g0, V - 2.6), at(g0, V), at(L + e, V), at(L + e, T), at(L, T)], low, mid, 'brick', {
    1: [win(1.4, 1.4, nTop(4)), win(3.1, 0.65, nTop(4))], 2: [span(0.3, e - 0.4, low + 0.35, 1.9, {frame: 'stone', cols: 5, edge: 0.08})], 4: [win(ARM - e - 1.55, 1.35, nTop(4))], 6: [span(0.2, gap - 0.2, low + 0.35, 1.9, {frame: 'stone', cols: 5, edge: 0.08})], 8: [win(1.55, 1.35, nTop(4))],
    10: [span(0.4, e - 0.3, low + 0.35, 1.9, {frame: 'stone', cols: 5, edge: 0.08})], 11: [win(T - N - 1.4, 1.4, nTop(4)), win(T - N - 3.1, 0.65, nTop(4))]}, 'slate');
  else tier(b, G, [at(L, N), at(R, N), at(R, V - 2.6), at(L, V - 2.6)], low, mid, 'brick', {1: side(false, true).map(l => ({...l, t: l.t})), 2: [0, 1, 2, 3].map(i => span(1 + i * 6.05, 5.85 + i * 6.05, low + 0.3, 2.0, {frame: 'stone', cols: 5, edge: 0.08})), 3: side(true, true).map(l => ({...l, t: l.t - 2.6}))}, 'slate');
  // railed edge of the terraces
  const rail = (p: P2, q: P2, y: number) => { const f = fr(p, q), n = Math.round(f.len / 1.6); for (const h of [0.35, 0.62]) slab(b, f.f, f.len / 2, y + h, f.len, 0.05, 0.05, 'pink', -0.3); for (let i = 0; i <= n; i++) slab(b, f.f, 0.05 + i * (f.len - 0.1) / n, y - 0.02, 0.05, 0.66, 0.05, 'pink', -0.35); };
  if (o.flush) { rail(at(R, V), at(R - e, V), low); rail(at(L + e, V), at(L, V), low); } else { rail(at(R, V), at(g1, V), low); rail(at(g0, V), at(L, V), low); }
  // canal half: corners, two bays of deep balconies, the brick middle
  const c0 = m - 6.22, c1 = m + 6.22, p0 = m - 4.66, p1 = m + 4.0, [q0, q1] = o.cols[0] < 3 && o.top[1] < 5 ? [p0, p1] : [2 * m - p1, 2 * m - p0], W = N + 0.3 - F;
  const bay = (w: number): Light[] => five.slice(0, 4).map(r => span(0.12, w - 0.12, sTop(r) - 2.05, 2.05, {frame: 'greyBrick', cols: 2, edge: 0.08}));
  const flank = (left: boolean): Light[] => { const x = (t: number) => left ? W - t : t; return [...four.map(r => win(x(0.5), 0.65, sTop(r), 1.4)), ...four.flatMap(r => [win(x(3.05), 1.3, sTop(r), 1.4), win(x(5.05), 1.3, sTop(r), 1.4)])]; };
  const foot = o.foot ?? -9, S: P2[] = [at(s0, F), at(c0, F), at(c0, back), at(q0, back), at(q0, F), at(q1, F), at(q1, back), at(c1, back), at(c1, F), at(s1, F), at(s1, N + 0.3), at(s0, N + 0.3)];
  if (o.foot) tier(b, G, [at(s0 + 0.55, F + 0.55), at(s1 - 0.55, F + 0.55), at(s1 - 0.55, N + 0.2), at(s0 + 0.55, N + 0.2)], -9, foot, 'greyBrick');
  tier(b, G, S, foot, corner, 'brick', {0: four.map(r => win(0.55, 0.65, sTop(r), 1.4)), 2: bay(q0 - c0), 4: four.flatMap(r => o.cols.map(t => win(t - q0 + m - 6.22, 1.35, sTop(r), 1.4))), 6: bay(c1 - q1), 8: four.map(r => win(s1 - c1 - 0.55, 0.65, sTop(r), 1.4)), 9: flank(false), 11: flank(true)}, 'slate');
  const mids = o.top.map(t => t === o.tall ? span(t - q0 + m - 6.22 - 0.68, t - q0 + m - 6.22 + 0.68, sTop(4) - 2.1, 2.1, {...FRAME, cols: 2, bars: [0.95]}) : win(t - q0 + m - 6.22, 1.35, sTop(4), 1.4)), room = (w: number) => [span(0.2, w - 0.2, corner + 0.3, 2.05, {frame: 'greyBrick', cols: Math.round(w / 1.1), bars: [1.5], edge: 0.08})];
  tier(b, G, [at(s0, back), at(q0, back), at(q0, F), at(q1, F), at(q1, back), at(s1, back), at(s1, N + 0.3), at(s0, N + 0.3)], corner, high, 'brick', {0: room(q0 - s0), 2: mids, 4: room(s1 - q1), 5: [win(5.05 - (back - F), 1.3, sTop(4), 1.4)], 7: [win(W - 5.05, 1.3, sTop(4), 1.4)]}, 'slate');
  slab(b, fr(at(q0, F), at(q1, F)).f, o.tall - q0 + m - 6.22, sTop(4) - 2.1, 1.36, 0.95, 0.05, 'pink', 0);
  rail(at(s0, F), at(c0, F), corner); rail(at(c1, F), at(s1, F), corner);
  const front = fr(at(s0, F), at(s1, F));
  for (const r of four) for (const [p, q] of [[c0, q0], [q1, c1]]) balcony(b, front, p - s0 + 0.06, q - p - 0.12, back - F + 0.45, sTop(r) - 2.1, {o0: -(back - F), slab: 'concrete', slabT: 0.26, railH: 0.95});
  for (const t of o.pipes) pipe(b, fr(at(q0, F), at(q1, F)), t - q0 + m - 6.22, foot > 0 ? foot + 0.1 : 0.2, high - 0.3, 'concrete');
  // balconies in the two nooks between the halves
  const nook = fr(at(L, N), at(R, N)); for (const r of four.slice(1)) for (const t of [0.15, 2 * half - 2.3]) balcony(b, nook, t, 2.15, 1.3, nTop(r) - 2.05, {slab: 'concrete', slabT: 0.22, railH: 0.95});
}

/** The ring's own frame: u along the canal front from its left end, v inwards. */
const frameOf = (o: P2, u: P2, anchor: P2): At => (s, v) => [o[0] - anchor[0] + u[0] * s - u[1] * v, o[1] - anchor[1] + u[1] * s + u[0] * v];
const A = {cols: [2.7, 6.2, 8.4], top: [2.7, 4.85, 8.4], tall: 2.7, pipes: [3.75, 7.35]}, B = {cols: mirror(A.cols, 12.45), top: mirror(A.top, 12.45).reverse(), tall: 12.45 - 2.7, pipes: mirror(A.pipes, 12.45)};
const canal = (tools: BuildingTools, base: number, road: number, o: P2, anchor: P2, dy: number, side: typeof A) => villa(up(tools, base, road), frameOf(o, [0.9498, 0.3129], anchor), {m: 6.22, gap: 2.43, low: 12.0 + dy, mid: 14.7 + dy, corner: 13.35 + dy, high: 16.05 + dy, foot: 1.75 + dy, ...side});

export const buildSarphatiVillaStraat = (tools: BuildingTools) => villa(up(tools, 0.17, 0.16), frameOf([-1314.9, -497.27], [0.9503, 0.3113], [-1311.282, -490.883]), {m: 5.98, gap: 5.45, low: 12.65, mid: 15.3, corner: 11.4, high: 14.05, flush: true, ...A});
export const buildSarphatiVillaSingel1 = (tools: BuildingTools) => canal(tools, -0.19, -0.01, [-1336.35, -543.29], [-1331.047, -535.314], 0.2, B);
export const buildSarphatiVillaSingel2 = (tools: BuildingTools) => canal(tools, -1.0, -0.75, [-1299.36, -535.46], [-1294.922, -526.263], 0, B);
export const buildSarphatiVillaSingel3 = (tools: BuildingTools) => canal(tools, -0.9, -0.7, [-1262.78, -526.49], [-1258.865, -518.5], 0, A);
export const buildSarphatiVillaSingel4 = (tools: BuildingTools) => canal(tools, -1.07, -0.86, [-1226.6, -516.27], [-1222.717, -507.969], 0, A);
export const buildSarphatiVillaSingel5 = (tools: BuildingTools) => canal(tools, -0.84, -0.48, [-1192.39, -500.16], [-1189.968, -492.703], 0.4, A);

const EAVE = 15.85, ATTIC = 13.9, ROWS = [[0.65, 2.95], [5.35, 7.6], [9.75, 12.0]];
/** Part of the Nescio row in its own metres: u from the viewer's left along the street, v away from it. */
type Part = {u: [number, number]; v: [number, number]; front?: number[]; doors?: number[]; portal?: number; attic?: number[]; left?: number[]; right?: number[]; rear?: number[]; balconies?: number[]; stairs?: number[]; hip: [number, number]; run?: number; ridge: number};

export function buildSarphatiNescio(tools: BuildingTools) {
  const b = up(tools, 0.12, 0.05), O: P2 = [-1192.29 + 1236.792, -441.11 + 465.828], U: P2 = [-0.95017, -0.31173], at: At = (u, v) => [O[0] + U[0] * u - U[1] * v, O[1] + U[1] * u + U[0] * v];
  const {G} = edgeFrame([at(0, 0), at(1, 0)], 0), W = (p: P2): P2 => [p[0], -p[1]], plan = frontFrame(W(at(0, 0)), W(at(100, 0))).G;
  const s = {frame: 'stone', edge: 0.18, cols: 2} as const, w = (t: number, r: number): Light => span(t - 0.62, t + 0.62, ROWS[r][0], ROWS[r][1] - ROWS[r][0], {...s, sill: 'stone', bars: [1.5]});
  const small = (t: number): Light => span(t - 0.62, t + 0.62, ATTIC + 0.35, 0.5, {frame: 'greyBrick', cols: 2, edge: 0.07, sill: false});
  const plainWin = (t: number, r: number): Light => span(t - 0.6, t + 0.6, ROWS[r][0] + 0.2, 1.95, {frame: 'stone', edge: 0.1, cols: 2, bars: [1.4], sill: 'greyBrick'});
  const dress = (F: FR, ts: number[], skip: number[] = []) => { for (const t of ts) for (const r of [0, 1, 2]) if (r || !skip.includes(t)) archHead(b, F, t, 1.26, ROWS[r][1] + 0.01, 0.36, 'brick', 0.012); };
  const build = (p: Part) => {
    const [u0, u1] = p.u, [v0, v1] = p.v, L = u1 - u0, D = v1 - v0, front = p.front ?? [], doors = p.doors ?? [], M = v1 - 0.3;
    const lights = (ts: number[]) => ts.flatMap(t => [0, 1, 2].filter(r => r || (t !== p.portal && !doors.includes(t))).map(r => w(t, r)));
    const lr = [at(u0, v0), at(u1, v0), at(u1, M), at(u0, M)] as P2[], F = G.fr(lr[0], lr[1]);
    tier(b, G, lr, -9, ATTIC, 'brick', {0: [...lights(front), ...doors.map(t => span(t - 0.6, t + 0.6, 0.05, 2.9, {...s, cols: 1, back: 'green', bars: [2.1]})), ...(p.portal ? [span(p.portal - 0.75, p.portal + 0.75, 0.05, 2.95, {frame: 'greyBrick', back: 'green', cols: 2, bars: [2.15], depth: 0.45, edge: 0.08})] : [])], 1: lights(p.right ?? []), 3: lights(p.left ?? [])}, 'slate');
    tier(b, G, lr, ATTIC, EAVE, 'stone', {0: (p.attic ?? []).map(small), 1: (p.right ?? []).map(t => small(t)), 3: (p.left ?? []).map(t => small(t))}, 'slate');
    const rear = [at(u0, M), at(u1, M), at(u1, v1), at(u0, v1)] as P2[], B = G.fr(rear[2], rear[3]), bal = p.balconies ?? [];
    tier(b, G, rear, -9, EAVE, 'stone', {2: [...(p.rear ?? []).flatMap(t => [0, 1, 2].map(r => plainWin(t, r))), ...bal.flatMap(t => [plainWin(t, 0), ...[1, 2].map(r => span(t - 0.6, t + 0.6, ROWS[r][0] - 0.3, 2.45, {frame: 'stone', edge: 0.1, cols: 2, bars: [1.9]}))]), ...(p.stairs ?? []).flatMap(t => [span(t - 0.35, t + 0.35, 7.9, 1.9, {frame: 'stone', edge: 0.08, bars: [0.9]}), span(t - 0.3, t + 0.3, 12.1, 1.0, {frame: 'stone', edge: 0.08}), span(t - 0.5, t + 0.5, 0.05, 2.5, {frame: 'greyBrick', back: 'green'})]), ...[...(p.rear ?? []), ...bal].map(t => span(t - 0.55, t + 0.55, ATTIC + 0.1, 1.5, {frame: 'greyBrick', edge: 0.08, cols: 2}))]}, 'slate');
    for (const t of bal) for (const r of [1, 2]) balcony(b, B, t - 1.65, 3.3, 1.4, ROWS[r][0] - 0.35, {slab: 'concrete', slabT: 0.18, railH: 0.95, rail: 'greyBrick'});
    slab(b, B.f, L / 2, 0, L, 0.75, 0.05, 'copper', -0.0);
    // rounded heads, lines under the windows, cornice
    dress(F, front, [...doors, p.portal ?? -1]);
    const faces: [FR, number, number[]][] = [[F, L, []]]; if (p.right) { const f = G.fr(lr[1], lr[2]); faces.push([f, D - 0.3, []]); dress(f, p.right); } if (p.left) { const f = G.fr(lr[3], lr[0]); faces.push([f, D - 0.3, []]); dress(f, p.left); }
    for (const [f, l] of faces) { for (const y of [5.05, 9.45]) slab(b, f.f, l / 2, y, l - 0.02, 0.2, 0.07, 'sandstone', -0.01); slab(b, f.f, l / 2, ATTIC - 0.14, l + 0.1, 0.22, 0.13, 'stone', -0.01); slab(b, f.f, l / 2, EAVE - 0.4, l + 0.5, 0.34, 0.42, 'stone', -0.02); }
    if (p.portal) { // white round-cornered portal with a shell over it
      const x = p.portal, P = frontFrame(W(lr[0]), W(lr[1])).G, arc = (r: number): P2[] => Array.from({length: 7}, (_, i): P2 => [x + r * Math.cos(i * Math.PI / 6), 2.55 + (r - 0.35) * Math.sin(i * Math.PI / 6)]);
      for (let i = 0; i < 6; i++) extrude(b, P, [arc(0.76)[i], arc(1.06)[i], arc(1.06)[i + 1], arc(0.76)[i + 1]], 'v', -0.16, 0.05, 'stone');
      for (const k of [-0.91, 0.91]) slab(b, F.f, x + k, 0, 0.3, 2.56, 0.16, 'stone', -0.05);
      extrude(b, P, [[x - 0.55, 3.2], [x + 0.55, 3.2], [x + 0.3, 3.62], [x, 3.78], [x - 0.3, 3.62]], 'v', -0.12, 0.04, 'stone');
    }
    pitched(b, plan, [u0, u1, v0, v1], EAVE + 0.05, {kind: 'pitched', ridge: p.ridge, c: 'slate', hipL: p.hip[0], hipR: p.hip[1], run: p.run, over: 0.45}, 'stone');
  };
  const five = [2.4, 5.4, 8.35, 11.3, 14.25], small4 = [2.7, 6.8, 9.2, 13.2];
  build({u: [0, 16.0], v: [0, 16.2], front: five, portal: 8.35, doors: [11.3], attic: small4, left: [2.6, 5.5, 8.4, 11.3, 14.1], rear: [2.4, 13.6], balconies: [6.2, 10.4], hip: [5, 5], run: 5, ridge: 19.4});
  build({u: [15.8, 35.2], v: [3.04, 12.4], front: [3.3, 7.8, 12.2, 16.8], doors: [12.2], attic: [2.7, 6.9, 12.4, 16.6], rear: [2.2, 11.4], balconies: [5.2, 14.4], stairs: [8.2], hip: [0, 0], ridge: 19.3});
  build({u: [35.0, 65.04], v: [0, 14.42], front: [1.75, 6.9, 11.2, 15.3, 19.6, 23.9, 28.3], portal: 15.3, doors: [19.6], attic: [1.8, 5.4, 8.2, 11.6, 14.3, 17.2, 20.2, 23.4, 28.2], rear: [2.2, 6.1, 23.2, 27.4], balconies: [10.0, 14.7, 19.4], stairs: [12.3, 17.0], hip: [4.5, 4.5], run: 4.5, ridge: 19.3});
  build({u: [64.84, 84.2], v: [3.06, 12.4], front: [3.3, 7.7, 12.3, 16.7], doors: [3.3], attic: [3.6, 7.7, 12.6, 16.5], rear: [2.2, 11.4], balconies: [5.2, 14.4], stairs: [8.2], hip: [0, 0], ridge: 19.3});
  build({u: [84.0, 100.0], v: [0.05, 16.2], front: [2.45, 5.45, 8.35, 11.35, 14.25], portal: 8.35, doors: [5.45], attic: [3.1, 7.1, 9.2, 13.3], right: [2.2, 5.3, 8.2, 11.1, 14.0], rear: [], hip: [5, 5], run: 5, ridge: 19.4});
  // the white banner over the entrance of the middle pavilion
  const C = G.fr(at(35, 0), at(65, 0)); slab(b, C.f, 15.3, 8.35, 3.7, 0.5, 0.12, 'stone', -0.01); for (const k of [-1, 1]) slab(b, C.f, 15.3 + k * 2.0, 8.22, 0.42, 0.46, 0.09, 'stone', -0.01);
  // white wing behind the west pavilion
  const wing = [at(87.2, 16.1), at(96.7, 16.1), at(96.7, 35.28), at(87.2, 35.28)] as P2[], cols = [1.45, 4.35, 7.25, 10.15, 13.05, 15.95], rows: [number, number][] = [[1.1, 1.95], [5.75, 2.0], [10.15, 2.05]];
  const all = (ts: number[], door?: number) => ts.flatMap(t => [...rows.filter((_, r) => r || t !== door).map(([y, h]) => span(t - 0.6, t + 0.6, y, h, {frame: 'greyBrick', edge: 0.08, cols: 2, bars: [h - 0.5], sill: 'greyBrick'})), span(t - 0.65, t + 0.65, 14.5, 0.62, {frame: 'greyBrick', edge: 0.07, cols: 2, sill: false})]);
  tier(b, G, wing, -9, EAVE, 'stone', {1: [...all(cols.map(t => t + 0.4).filter((_, i) => i < 6), 10.55), span(9.95, 11.15, 0.05, 2.6, {frame: 'greyBrick', back: 'green', bars: [2.0]})], 2: [span(3.4, 4.6, 13.75, 1.9, {frame: 'greyBrick', cols: 2, edge: 0.08}), span(4.9, 6.1, 13.75, 1.9, {frame: 'greyBrick', cols: 2, edge: 0.08})], 3: all([2.4, 5.4, 8.4, 11.4, 14.4])}, 'slate');
  const We = G.fr(wing[1], wing[2]), So = G.fr(wing[2], wing[3]); slab(b, We.f, 9.6, 0, 19.0, 0.8, 0.05, 'copper', 0); slab(b, So.f, 4.75, 0, 9.5, 0.8, 0.05, 'copper', 0); slab(b, We.f, 9.6, EAVE - 0.3, 19.6, 0.26, 0.35, 'stone', -0.02); slab(b, So.f, 4.75, EAVE - 0.3, 10.1, 0.26, 0.35, 'stone', -0.02);
  pitched(b, plan, [87.2, 96.7, 15.8, 35.28], EAVE + 0.05, {kind: 'pitched', ridge: 19.6, c: 'slate', hipR: 3.6, across: true, over: 0.4}, 'stone');
  tier(b, G, [at(83.9, 16.1), at(87.4, 16.1), at(87.4, 19.44), at(83.9, 19.44)], -9, 14.0, 'stone', {2: rows.map(([y, h]) => span(1.0, 2.2, y, h, {frame: 'greyBrick', cols: 2, edge: 0.08}))}, 'slate');
}
