/** Schellingwouderdijk, models -5 to -8: see schellingwouderdijk-west-builder.ts for the street, the heights and the photos. */
import type {BuildingTools} from './cultural-builders';
import {balcony, slab, type Col, type P2} from './modern-front-kit';
import {archHead, box as rect, each, extrude, paint, pitched, tier, type Light} from './plain-front-kit';
import {body, casing, chimney, steep, v0} from './nieuwendammerdijk-builder';
import {B, cornice, S, steps} from './nieuwendammerdijk-oost-builder';
import {laps} from './nieuwendammerdijk-west-builder';
import {side, up} from './nieuwendammerdijk-dorp-builder';
import {deep, squareTop} from './nieuwendammerdijk-begin-builder';
import {F} from './schellingwouderdijk-west-builder';
import {banded, dorm, door, part, row, shot, site, verges, type Dormer} from './schellingwouderdijk-kit';

const two = {...S, cols: 2} as const, sash = {...S, bars: [1.0]} as const, dark = {...B, bars: [1.0]} as const;

export function buildSchellingwouderdijk5(tools: BuildingTools) {
  const b = up(tools, -1.08, 1.05), at = site(F, 1741.314, 2183.314);
  { // the white house with verge boards
    const p = shot(0, 0.98), w = {...B, frame: 'green', sill: 'stone', cols: 3} as const, d = 9, v = row(b, at('153616'), d, {wall: 'stone', y0: 2.9, y1: 3.25, ridge: 7.7, front: [p.l(1.15, 3.65, 1.1, 2.6, w), p.l(4.15, 5.0, 0.4, 2.6, door('green', {bars: [1.9]})), p.l(5.4, 7.75, 1.1, 2.6, w)], dormers: [dorm(p, 3.55, 6.0, 3.75, 5.4, [[3.9, 4.65], [4.75, 5.5]], {v: 0.5, back: 2, pane: {frame: 'bronze'}})]}); verges(b, v.G, [0, v.L], d, 3.2, 7.7);
  }
  { // the white house with its flat side wing
    const e = at('160314'), p = shot(), low = body(b, ...part(e, 0, 3.95), 9, 3.2, 'stone', [p.l(2.1, 3.05, 0.5, 2.4, {frame: 'green', back: 'green', sill: false, bars: [1.35]})], {left: side([3, 6])}); slab(b, low.F.f, low.L / 2, 3.08, low.L + 0.05, 0.2, 0.12, 'stone', -0.02);
    const q = shot(-4), w = {...B, frame: 'stone', sill: 'stone', back: 'glass'} as const, d = 9.5, v = row(b, part(e, 4, v0(...e)), d, {wall: 'stone', y0: 3.3, y1: 3.75, roof: 'copper', ridge: 7.8, front: [q.l(5.8, 6.85, 0.4, 2.65, {frame: 'green', back: 'green', sill: false, bars: [1.3]}), q.l(7.8, 9.15, 0.8, 2.65, w), q.l(10.05, 11.35, 0.8, 2.65, w)], dormers: [dorm(q, 6.45, 10.3, 3.95, 5.4, [[6.65, 7.85], [8.9, 10.0]], {v: 0.35, back: 2, pane: {frame: 'bronze', cols: 2}})]}); verges(b, v.G, [0, v.L], d, 3.7, 7.8);
  }
  { // the two red-painted houses
    const p = shot(), q = shot(6.37); row(b, at('159665', '153653'), 11.9, {wall: 'pink', y0: 2.8, y1: 3.15, ridge: 7.2, rd: 8.4, rear: 4, hipL: 2.5, hipR: 2.5, front: [p.l(0.75, 1.7, 0.4, 2.65, door('greyBrick', {bars: [1.0]})), p.l(2.65, 3.9, 0.8, 2.65, S), p.l(5.0, 6.2, 0.8, 2.65, S), q.l(1.1, 2.35, 0.8, 2.65, {...S, bars: [1.2]}), q.l(3.35, 4.6, 0.8, 2.65, {...S, bars: [1.2]}), q.l(5.55, 6.55, 0.3, 2.65, door('greyBrick', {bars: [1.0]}))],
      dormers: [dorm(p, 2.6, 4.75, 3.65, 5.15, [[2.75, 3.6], [3.7, 4.55]], {v: 0.55, back: 2, c: 'pink', lidC: 'stone', pane: {cols: 3, bars: [0.55], bar: 0.04}}), dorm(q, 0.55, 6.25, 3.55, 5.8, [[0.85, 2.45], [4.5, 5.95]], {v: 0.5, back: 2.4, up: 0.75, pane: {cols: 2}})]});
  }
  { // the terrace of three with scrolled dormers
    const three = (e: [P2, P2], n: number, front: (p: ReturnType<typeof shot>[]) => Light[], ds: (p: ReturnType<typeof shot>[]) => Dormer[], shutters: (p: ReturnType<typeof shot>[]) => [number, number][], ends: Partial<Parameters<typeof row>[3]>) => { const p = [shot(), shot(5.21)], D = ds(p), v = row(b, e, 8.1, {wall: 'brick', y0: 3.9, y1: 4.5, roof: 'copper', ridge: 7.0, run: 1.5, brackets: 0.95, front: front(p), dormers: D, strips: [[v0(...e) / 2, 0.01, v0(...e), 0.02, 0.02, 'greyBrick']], ...ends}); void n; for (const [q, r] of shutters(p)) slab(b, v.F.f, (q + r) / 2, 1.25, r - q, 2.3, 0.05, 'bronze'); for (const o of D) for (const s of [0, 1]) extrude(b, v.G, ([[0.01, 4.55], [0.24, 4.55], [0.22, 4.95], [0.08, 5.3], [0.01, 5.6]] as P2[]).map(([t, y]): P2 => [s ? o.r + t : o.q - t, y]), 'v', 0.0, 0.14, 'stone'); };
    const w = {...S, bars: [1.5]} as const, dr = (c: Col) => door(c, {bars: [2.2]});
    three(at('154238', '162207'), 2, ([p, q]) => [p.l(0.75, 1.55, 0.6, 3.5, dr('greyBrick')), p.l(2.35, 3.35, 1.25, 3.5, {...B, bars: [1.5]}), p.l(3.9, 4.95, 1.25, 3.5, {...B, bars: [1.5]}), q.l(0.95, 2.05, 1.25, 3.5, w), q.l(2.45, 3.55, 1.25, 3.5, w), q.l(4.05, 5.0, 0.5, 3.5, dr('bronze'))], ([p, q]) => [dorm(p, 2.5, 4.35, 4.55, 6.1, [[2.75, 3.4], [3.5, 4.15]], {lid: 'peak', back: 1.6, pane: {frame: 'bronze'}}), dorm(q, 1.2, 3.3, 4.55, 6.1, [[1.45, 2.2], [2.3, 3.05]], {lid: 'peak', back: 1.6})], ([p]) => [[p.t(1.68), p.t(2.22)], [p.t(5.08), p.t(5.65)]], {hipL: 1.5, right: []});
    three(at('156692'), 1, ([p]) => [p.l(1.15, 2.35, 1.3, 3.55, {...B, bars: [1.5]}), p.l(2.85, 4.0, 1.3, 3.55, {...B, cols: 2, bars: [1.5]}), p.l(4.45, 5.35, 0.6, 3.55, dr('green'))], ([p]) => [dorm(p, 1.6, 3.55, 4.55, 6.1, [[1.8, 2.55], [2.65, 3.35]], {lid: 'peak', back: 1.6, pane: {frame: 'bronze'}})], () => [], {hipR: 1.5, left: []});
  }
}

export function buildSchellingwouderdijk6(tools: BuildingTools) {
  const b = up(tools, -0.74, 0.96), at = site(F, 1787.745, 2159.893);
  { // the brick pair with a yellow brick frieze
    const p = shot(), q = shot(5.62), w = {...S, bars: [1.3]} as const, dr = door('bronze', {bars: [2.0]}), f = [p.l(1.35, 2.5, 1.2, 3.15, {...w, frame: 'bronze'}), p.l(3.1, 4.25, 1.2, 3.15, w), p.l(4.9, 5.85, 0.4, 3.15, dr), q.l(0.45, 1.35, 0.4, 3.15, dr), q.l(2.05, 3.2, 1.2, 3.15, w), q.l(3.8, 4.95, 1.2, 3.15, w)], v = row(b, at('158111', '163601'), 5.9, {wall: 'brick', y0: 3.75, y1: 4.3, ridge: 7.6, hipL: 2.4, hipR: 1.4, front: f, dormers: [dorm(p, 2.4, 4.45, 4.4, 5.9, [[2.65, 3.3], [3.45, 4.2]], {v: 0.15, back: 1.8, pane: {frame: 'bronze'}}), dorm(q, 1.85, 4.2, 4.4, 5.95, [[2.05, 3.0], [3.1, 4.0]], {v: 0.15, back: 1.8})]}); banded(b, v, f, [1.02, 2.2]); paint(b, v.F, rect(0.04, v.L - 0.04, 3.52, 3.66), 'ochre', 0.045); for (let t = 0.4; t < v.L - 0.3; t += 0.42) paint(b, v.F, rect(t - 0.09, t + 0.09, 3.36, 3.5), 'ochre', 0.045);
  }
  { // the white timber gable
    const [a, c] = at('160558'), p = shot(0, 0.93), low = [p.l(3.1, 4.55, 1.35, 2.6, {...S, cols: 2})], dr = p.l(1.95, 2.9, 0.5, 2.6, door('pink')), hi = p.l(3.05, 3.7, 4.3, 4.85, S), v = steep(b, a, c, 11.6, {split: 3.5, eave: 3.95, apex: 7.2, wall: 'stone', roof: 'copper', low: [...low, dr], high: [hi], left: side([3, 7]), right: side([3, 7])}); casing(b, v.F, low); laps(b, v.F, () => 0.04, () => v.L - 0.04, 0.3, 3.45, [...low, dr], 'sandstone', 0.42); laps(b, v.F, y => (y - 3.95) * 0.83 + 0.1, y => v.L - (y - 3.95) * 0.83 - 0.1, 3.7, 6.7, [hi], 'sandstone', 0.42); deep(b, v.G, v.L / 2, v.L / 2, 3.95, 7.2, {out: 0.3, over: 0.25});
  }
  { // the pale house under orange tiles
    const p = shot(), w = {...S, cols: 2, bars: [1.35]} as const; row(b, at('153558'), 11, {wall: 'greyBrick', y0: 2.65, y1: 3.0, roof: 'copper', ridge: 7.0, rd: 8, rear: 3.6, hipL: 3.3, hipR: 3.3, front: [p.l(1.6, 2.7, 0.75, 2.6, w), p.l(3.75, 4.7, 0.3, 2.6, door('bronze', {bars: [2.0]})), p.l(5.75, 6.75, 0.75, 2.6, w)], dormers: [dorm(p, 4.0, 5.05, 4.1, 5.15, [[4.15, 4.9]], {v: 0.95, back: 1, lid: 'peak', up: 0.12})]});
  }
  { // the long brick pair with four dormers
    const p = shot(), q = shot(6.4), w = {...B, frame: 'stone', bars: [1.15]} as const; row(b, at('163908', '161933'), 9.5, {wall: 'brick', y0: 3.55, y1: 4.05, roof: 'copper', ridge: 8.5, hipL: 2, hipR: 2, front: [p.l(1.0, 1.85, 0.8, 3.05, door('greyBrick', {bars: [1.85]})), p.l(2.7, 3.7, 1.4, 3.05, w), p.l(4.65, 5.65, 1.4, 3.05, w), q.l(1.25, 2.25, 1.4, 3.05, w), q.l(3.25, 4.25, 1.4, 3.05, w), q.l(5.2, 6.2, 1.4, 3.05, w), q.l(7.05, 7.95, 0.8, 3.0, door('bronze', {bars: [2.0]}))],
      dormers: [dorm(p, 2.85, 4.85, 4.15, 5.55, [[3.3, 4.4]], {pane: {cols: 2, bars: [0.5]}}), dorm(p, 5.95, 7.35, 4.15, 5.5, [[6.2, 7.1]], {v: 0.3}), dorm(q, 1.75, 3.2, 4.15, 5.45, [[2.05, 2.9]], {v: 0.3}), dorm(q, 5.2, 6.95, 4.15, 5.45, [[5.5, 6.7]], {})]});
  }
  { // the low brick house with two small dormers
    const p = shot(0, 0.99), w = {...S, frame: 'stone', cols: 2, bars: [0.55, 1.1]} as const; row(b, at('157965'), 6.5, {wall: 'brick', y0: 2.6, y1: 3.0, roof: 'copper', ridge: 6.6, hipL: 3, hipR: 3, front: [...[[2.75, 3.85], [4.6, 5.7], [7.95, 9.05], [9.75, 10.85]].map(([q, r]) => p.l(q, r, 0.8, 2.5, w)), p.l(11.9, 12.8, 0.3, 2.5, door('green', {cols: 2, bars: [1.0, 1.6]}))], dormers: [[4.7, 5.9], [7.7, 8.85]].map(([q, r]) => dorm(p, q, r, 3.35, 4.65, [[q + 0.2, r - 0.2]], {v: 0.35, back: 1.6, lid: 'peak', pane: {cols: 2, bars: [0.4]}}))});
  }
}

export function buildSchellingwouderdijk7(tools: BuildingTools) {
  const b = up(tools, -1.76, 0.88), at = site(F, 1840.882, 2134.474);
  for (const [i, ids] of ([['082762', '076953'], ['061227', '133978']] as const).entries()) { // the two-storey terrace
    const [a, c] = at(ids[0], ids[1], 0.02), L = v0(a, c), p = [shot(), shot(i ? 6.07 : 6.15)], w = {...S, at: [0.62, 2.15]} as const, u = {...S, at: [0.55, 2.0]} as const, v = body(b, a, c, 8.5, 6.6, 'brick', p.flatMap((q, n) => { const o = n || i ? -0.3 : 0; return [q.l(1.5 + o, 4.25 + o, 4.55, 6.0, u), q.l(5.45 + o, 6.1 + o, 4.55, 6.0, S), q.l(1.25 + o, 4.4 + o, 1.45, 3.1, w), q.l(5.2 + o, 6.15 + o, 0.8, 3.1, door('bronze', {bars: [1.95]}))]; }), {left: i ? [] : side([3, 6]), right: i ? side([3, 6]) : [], back: each([1.6, 4.6, 7.7, 10.6], [0.8, 3.9], {w: 1.7, h: 1.5, ...two})});
    slab(b, v.F.f, L / 2, 6.62, L + 0.02, 0.3, 0.75, 'stone', -0.02); for (let t = 0.4; t < L; t += 0.95) slab(b, v.F.f, t, 6.5, 0.1, 0.11, 0.6, 'stone'); pitched(b, v.G, [0, L, 0, 8.5], 6.75, {kind: 'pitched', ridge: 10.1, c: 'slate', over: 0.02, hipL: 0.02, hipR: 0.02}, 'brick'); tier(b, v.G, [[0, 0.02], [L, 0.02], [L, 8.5], [0, 8.5]], 6.61, 6.74, 'brick'); for (const q of p) { chimney(b, v.G, q.t(3), 3.9, 9.4, 1.3); } steps(b, v.G, p[0].t(5.0), p[0].t(6.2), 0.7, 2); steps(b, v.G, p[1].t(4.8), p[1].t(6.0), 0.7, 2);
  }
  { // the brick house with the green gabled dormer
    const p = shot(0, 0.98), w = {frame: 'green', edge: 0.1, sill: 'stone', cols: 2, bars: [0.6, 1.2]} as const, v = row(b, at('157778'), 5.9, {wall: 'brick', y0: 4.45, y1: 5.2, ridge: 7.6, hipL: 2.6, hipR: 2.6, brackets: 0.8, left: side([1.8, 4], 1.6), right: side([1.8, 4], 1.6), front: [...[[1.1, 2.05], [2.75, 3.85], [5.1, 6.25], [8.65, 9.7], [10.35, 11.4]].map(([q, r]) => p.l(q, r, 1.9, 3.85, w)), p.l(7.0, 7.75, 1.5, 3.8, {frame: 'green', back: 'green', sill: false, bars: [1.7]})]});
    const t0 = p.t(5.3), t1 = p.t(8.25), m = (t0 + t1) / 2; tier(b, v.G, [[t0, 0.05], [t1, 0.05], [t1, 2.6], [t0, 2.6]], 5.25, 6.6, 'stone', {0: [0, 1, 2, 3].map(i => ({t: 0.42 + i * 0.7, y: 5.52, w: 0.62, h: 0.95, ...S, frame: 'green', sill: false, edge: 0.06}))}); extrude(b, v.G, [[t0 - 0.05, 6.61], [t1 + 0.05, 6.61], [m, 7.85]], 'v', 0.0, 2.6, 'green'); for (const s of [-1, 1]) { const E = m + s * (t1 - t0) / 2 + s * 0.35; extrude(b, v.G, [[m, 7.8], [m, 8.05], [E, 6.6], [E, 6.36]], 'v', -0.4, 2.6, 'stone'); } steps(b, v.G, p.t(6.8), p.t(8.3), 1.3, 4);
  }
  { // the light brick house with verge boards
    const p = shot(), w = {...S, cols: 2, bars: [0.6, 1.15]} as const, d = 6.7, v = row(b, at('164052'), d, {wall: 'red', y0: 3.1, y1: 3.55, ridge: 7.5, front: [...[[1.6, 2.7], [3.75, 4.85], [5.85, 6.95], [8.0, 9.05]].map(([q, r]) => p.l(q, r, 1.1, 2.9, w)), p.l(10.15, 10.95, 0.5, 2.9, door('bronze'))], dormers: [[3.1, 4.15], [7.15, 8.25]].map(([q, r]) => dorm(p, q, r, 3.95, 5.4, [[q + 0.15, r - 0.15]], {v: 0.35, back: 1.7, pane: {frame: 'bronze', cols: 2, bars: [0.6]}}))}); verges(b, v.G, [0, v.L], d, 3.5, 7.5);
  }
  { // the grey house with a long dormer
    const p = shot(); row(b, at('160575'), 7.4, {wall: 'greyBrick', y0: 3.2, y1: 3.7, ridge: 6.7, hipL: 2.6, hipR: 2.6, front: [p.l(1.4, 2.35, 1.0, 2.8, S), p.l(3.4, 4.5, 0.3, 2.8, door('stone')), p.l(5.5, 8.05, 1.0, 2.75, {...S, cols: 4})], dormers: [dorm(p, 2.5, 6.95, 3.85, 5.6, [[2.8, 3.7], [3.85, 4.8], [4.95, 5.8], [5.95, 6.75]], {back: 2.6, up: 0.35})]});
  }
}

export function buildSchellingwouderdijk8(tools: BuildingTools) {
  const b = up(tools, -1.2, 0.88), at = site(F, 1894.748, 2096.57);
  { // the low white house under red tiles
    const p = shot(), w = {...S, cols: 2, bars: [0.55, 1.1]} as const; row(b, at('156984'), 5.8, {wall: 'stone', y0: 3.15, y1: 3.55, roof: 'copper', ridge: 6.8, hipL: 2.4, hipR: 2.4, front: [...[[1.35, 2.45], [3.0, 4.1], [7.7, 8.5], [9.55, 10.35]].map(([q, r]) => p.l(q, r, 1.35, 2.95, w)), p.l(5.45, 6.4, 0.4, 2.9, door('bronze', {bars: [1.9]}))], dormers: [dorm(p, 2.65, 3.7, 4.05, 5.2, [[2.85, 3.5]], {v: 0.5, back: 1.4}), dorm(p, 8.15, 9.1, 4.05, 5.2, [[8.3, 8.95]], {v: 0.5, back: 1.4})]});
  }
  { // the pale timber gable with a square top
    const [a, c] = at('166657'), p = shot(-0.45), low = [p.l(1.45, 2.5, 1.15, 2.75, {...B, cols: 2, bars: [0.55, 1.1]}), p.l(3.05, 4.1, 1.15, 2.75, {...B, cols: 2, bars: [0.55, 1.1]})], dr = p.l(4.7, 5.5, 0.4, 2.7, door('bronze', {bars: [1.95]})), hi = p.l(2.6, 3.45, 3.7, 4.85, B); void p; const sh = (l: Light): Light => ({...l, t: l.t + 0.9}), lo = low.map(sh), v = body(b, a, c, 8.5, 2.95, 'stone', [...lo, sh(dr)], {left: side([2.5, 5.5]), right: side([2.5, 5.5])}), L = v.L; casing(b, v.F, lo); laps(b, v.F, () => 0.04, () => L - 0.04, 0.3, 2.8, [...lo, sh(dr)], 'sandstone', 0.42);
    squareTop(b, v, {t0: 0.05, t1: L - 0.05, y0: 2.96, eave: 3.05, apex: 6.75, piece: [0.5, 5.75, 7.2], light: {...hi, t: L / 2}, d: 8.5, roof: 'copper'});
  }
  { // the white house with a tall dormer
    const [a, c] = at('158965'), p = shot(0, 0.98), L = v0(a, c), d = 11.8, w = {...B, bars: [1.2]} as const, v = body(b, a, c, d, 4.0, 'stone', [p.l(1.3, 2.3, 1.35, 3.2, w), p.l(4.65, 5.7, 1.35, 3.2, w), p.l(3.05, 3.95, 0.65, 3.2, {...B, back: 'bronze', bars: [2.1], sill: false})], {left: side([3, 7]), right: side([3, 7]), strips: [[1.2, 0, 2.38, 0.6, 0.05, 'greyBrick'], [(L + 3.3) / 2, 0, L - 3.35, 0.6, 0.05, 'greyBrick']]}); casing(b, v.F, [p.l(1.3, 2.3, 1.35, 3.2), p.l(4.65, 5.7, 1.35, 3.2)]);
    cornice(b, v.G, L, 3.95, 4.4, 0.4); tier(b, v.G, [[0, 0.02], [L, 0.02], [L, d], [0, d]], 4.01, 4.33, 'stone'); pitched(b, v.G, [0, L, 0, d], 4.35, {kind: 'pitched', ridge: 8.3, c: 'slate', over: 0.03, across: true, hipL: 4.5}, 'stone'); const m = p.t(3.5), f = tier(b, v.G, [[m - 0.68, 0.05], [m + 0.68, 0.05], [m + 0.68, 2.6], [m - 0.68, 2.6]], 4.42, 6.0, 'stone', {0: [{t: 0.68, y: 4.55, w: 0.78, h: 1.3, ...B, bars: [0.8], sill: false}]})[0]; slab(b, f.f, 0.68, 6.01, 1.66, 0.15, 0.22, 'stone', -0.1);
  }
  { // the brick gable with a white truss
    const [a, c] = at('153703'), p = shot(0, 1), L = v0(a, c), w = {...S, bars: [1.0]} as const, low = [p.l(2.0, 2.95, 1.0, 2.85, w), p.l(4.35, 5.3, 1.0, 2.85, w), p.l(3.2, 4.1, 0.5, 2.85, door('green', {bars: [1.9]}))], hi = [p.l(2.25, 3.25, 4.0, 5.5, w), p.l(3.95, 4.95, 4.0, 5.5, w)], e = 5.15, v = body(b, ...part([a, c], 0.3, 0.3 + e), 7.4, 5.8, 'brick', [...low, ...hi].map(l => ({...l, t: l.t - 0.3})), {left: each([2, 5], [1.2, 4], {w: 0.9, h: 1.3, ...S})}); for (const l of [...low, ...hi]) archHead(b, v.F, l.t - 0.3, l.w, l.y + l.h, 0.14, 'brick', 0.012);
    const m = e / 2; extrude(b, v.G, [[0, 5.81], [e, 5.81], [e, 5.95], [m, 7.5], [0, 5.95]], 'v', 0, 7.4, 'brick'); for (const s of [-1, 1]) { const E = m + s * (m + 0.35); extrude(b, v.G, [[m, 7.51], [m, 7.65], [E, 5.9], [E, 5.76]], 'v', -0.5, 7.6, 'slate'); extrude(b, v.G, [[m, 7.4], [m, 7.72], [E, 5.98], [E, 5.66]], 'v', -0.62, -0.505, 'stone'); extrude(b, v.G, [[E - 0.05, 5.45], [E + 0.05, 5.45], [E + 0.02, 6.6], [E - 0.02, 6.6]], 'v', -0.72, -0.625, 'stone'); } extrude(b, v.G, [[0.75, 6.45], [e - 0.75, 6.45], [e - 0.75, 6.6], [0.75, 6.6]], 'v', -0.6, -0.5, 'stone'); extrude(b, v.G, [[m - 0.06, 6.2], [m + 0.06, 6.2], [m + 0.03, 8.4], [m - 0.03, 8.4]], 'v', -0.74, -0.63, 'stone');
    const s = part([a, c], 0.3 + e + 0.01, L), g = row(b, s, 5, {wall: 'brick', y0: 3.55, y1: 3.9, ridge: 5.6, front: [], left: [], back: []}); void g;
  }
  { // the tan pair with round-headed doors
    const [a, c] = at('084040', '148019'), L = v0(a, c), p = shot(), q = shot(6.0), v = body(b, a, c, 9, 6.05, 'ochre', [p.l(1.2, 2.0, 4.55, 5.7, S), p.l(3.2, 3.68, 4.55, 5.7, S), p.l(3.75, 5.1, 3.95, 5.7, {...S, cols: 2, sill: false}), p.l(5.17, 5.65, 4.55, 5.7, S), q.l(1.05, 1.45, 4.55, 5.7, S), q.l(1.5, 2.8, 3.95, 5.7, {...S, cols: 2, sill: false}), q.l(2.87, 3.3, 4.55, 5.7, S), q.l(4.6, 5.3, 4.55, 5.7, S), p.l(3.4, 6.2, 1.4, 3.0, {...S, at: [0.6, 2.2]}), q.l(1.0, 3.7, 1.4, 3.0, {...S, at: [0.6, 2.1]}), p.l(1.1, 2.1, 0.5, 3.25, door('bronze')), q.l(4.45, 5.45, 0.5, 3.25, door('bronze'))], {left: each([3, 6], [1.2, 4.2], {w: 1, h: 1.3, ...S}), right: each([3, 6], [1.2, 4.2], {w: 1, h: 1.3, ...S})});
    for (const t of [p.t(1.6), q.t(4.95)]) archHead(b, v.F, t, 1.0, 3.25, 0.5, 'ochre', 0.012); for (const t of [p.t(3.75), q.t(1.5)]) balcony(b, v.F, t, 1.33, 0.3, 3.95, {rail: 'bronze', slab: 'bronze', slabT: 0.12, railH: 0.8}); slab(b, v.F.f, L / 2, 5.85, L + 0.5, 0.22, 0.6, 'stone', -0.04); pitched(b, v.G, [0, L, 0, 9], 6.06, {kind: 'pitched', ridge: 10.3, c: 'copper', over: 0.5, hipL: 3.5, hipR: 3.5}, 'ochre'); for (const t of [p.t(1.7), p.t(5.1), q.t(1.8), q.t(5.0)]) chimney(b, v.G, t, 3.4, t < 2 || t > 10 ? 7.4 : 9.4, 1.5, 0.6); steps(b, v.G, p.t(1.0), p.t(2.2), 0.4, 1); steps(b, v.G, q.t(4.35), q.t(5.55), 0.4, 1);
  }
  { // the red brick house with a stepped dormer
    const p = shot(), w = {...S, bars: [1.75]} as const, W = [[1.1, 2.2], [2.95, 4.0], [6.5, 7.6], [8.3, 9.35]].map(([q, r]) => p.l(q, r, 1.0, 3.45, w)), f = [...W, p.l(4.8, 5.75, 0.5, 2.65, door('bronze')), p.l(4.8, 5.75, 2.95, 3.45, S)], v = row(b, at('157320'), 9.1, {wall: 'red', arch: true, y0: 4.0, y1: 4.45, roof: 'copper', ridge: 8.2, hipL: 3.8, hipR: 3.8, front: f}), m = p.t(5.28);
    for (const l of [...W, f[5]]) { paint(b, v.F, rect(l.t - l.w / 2, l.t + l.w / 2, 3.5, 3.72), 'ochre', 0.045); } for (const [q, r] of [[0.05, 0.42], [1.75, 2.25], [3.5, 4.1], [5.25, 5.8], [7.1, 7.6], [8.85, v.L - 0.05]]) for (const y of [2.8, 3.75]) paint(b, v.F, rect(q, r, y, y + 0.13), 'greyBrick', 0.045); slab(b, v.F.f, m, 2.7, 2.1, 0.13, 0.6, 'stone');
    tier(b, v.G, [[m - 0.92, -0.45], [m + 0.92, -0.45], [m + 0.92, 3], [m - 0.92, 3]], 3.95, 5.95, 'red', {0: [{t: 0.92, y: 4.6, w: 0.95, h: 1.2, ...two}]}); for (const [i, h] of [1.02, 0.86, 0.68, 0.5, 0.3].entries()) { const y = 5.96 + i * 0.33; extrude(b, v.G, rect(m - h, m + h, y, y + 0.23), 'v', -0.45, -0.1, 'red'); extrude(b, v.G, rect(m - h - 0.05, m + h + 0.05, y + 0.235, y + 0.325), 'v', -0.5, -0.05, 'greyBrick'); }
  }
}
