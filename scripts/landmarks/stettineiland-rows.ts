/**
 * STETTINEILAND, the long rows of water houses either side of the inner street (118 BAG panden of 2018 and 2020). The whole island is
 * two designs, repeated in groups of three to seven houses and mirrored across the street:
 *  - `tall`: red brick, a glazed white band on the first floor, narrow lights under a wide pale eave, a steep roof between brick
 *    gables or with a hipped end, dormers (`dormers`) or a plain slope;
 *  - `low`: purple brown brick, a porch between piers, one wide window a house and a white strip of glass under a lower eave;
 *  - `wide`: two broad `low` houses without the lower part on the street.
 * Every house has a lower part with a terrace on the inner street. The water end carries a tower. Measured on straightened
 * Gemeente Amsterdam panoramas (2021-2025, CC BY 4.0) from across the water; house widths BAG, heights 3DBAG less the pavement.
 */
import type {BuildingTools} from './cultural-builders';
import {addPolys, type Col, type P2} from './modern-front-kit';
import {box, buildMass, front, grid, mirror, rail, type Design, type Item, type MassWall} from './newbuild-kit';

type Y2 = [number, number];
type Box = [number, number, number, number, number, Col];
type P3 = [number, number, number];
export type Group = {kind: 'tall' | 'dormers' | 'low' | 'wide'; /** the party lines along the water, metres along the row */ at: number[]; /** hipped, free-standing end at the start or the end; otherwise it stands against its neighbour */ free?: [boolean, boolean]; /** a slanting end: how much further along it lies at the street than at the water */ slant?: [number, number]};
export type Rows = {/** the street line at metre 0 and the far end of the row */ from: P2; to: P2; depth: number; /** the water lies on the left hand going from `from` to `to` */ flip: boolean; groups: Group[]; tower?: [number, number]};

const D = (items: Item[], boxes: Box[] = [], more: Partial<Design> = {}): Design => ({wall: 'brick', floors: [0], cols: [], frame: 'white', railC: 'white', slab: 'concrete', door: 'red', edge: 0.08, items, boxes, ...more} as Design);
const w = (ts: number[], ww: number, ys: Y2[], more: Partial<Item> = {}): Item[] => grid(ts.map(t => [t, ww]), ys, more);
/** the main body is 8.9 m deep, the part on the street 2.6 m */
const MAIN = 8.9;
const SIZE = {tall: {eave: 9.95, ridge: 13.1, wing: 7.2}, dormers: {eave: 9.95, ridge: 13.1, wing: 7.2}, low: {eave: 9.05, ridge: 12, wing: 6.45}, wide: {eave: 9.05, ridge: 12.3, wing: 0}};

export function drawRows(b: BuildingTools, at: (p: P2) => P2, r: Rows) {
  const L = Math.hypot(r.to[0] - r.from[0], r.to[1] - r.from[1]), u: P2 = [(r.to[0] - r.from[0]) / L, (r.to[1] - r.from[1]) / L], v: P2 = r.flip ? [u[1], -u[0]] : [-u[1], u[0]], flip = r.flip, DEEP = r.depth;
  // a along the row, d in from the water front
  const p = (a: number, d: number): P2 => [r.from[0] + u[0] * a + v[0] * (d - DEEP), r.from[1] + u[1] * a + v[1] * (d - DEEP)];
  const mass = (ring: P2[], walls: MassWall[], y0: number, top: number, more: {c?: Col; roof?: Col; soffit?: Col} = {}) => {
    const c = more.c ?? 'brick', k = ring.length;
    if (!flip) { buildMass(b, at, {ring: ring.map(q => p(...q)), y0, top, c, roof: more.roof, soffit: more.soffit, walls}); return; }
    const len = (i: number) => Math.hypot(ring[(i + 1) % k][0] - ring[i][0], ring[(i + 1) % k][1] - ring[i][1]);
    const turn = (x: MassWall, i: number): MassWall => typeof x === 'string' ? x : 'from' in x ? {d: x.d === 'plain' ? 'plain' : mirror(x.d, len(i)), from: x.from} : mirror(x, len(i));
    buildMass(b, at, {ring: [...ring].reverse().map(q => p(...q)), y0, top, c, roof: more.roof, soffit: more.soffit, walls: ring.map((_, j) => { const i = (2 * k - 2 - j) % k; return turn(walls[i], i); })});
  };
  const slab = (a0: number, a1: number, d0: number, d1: number, y0: number, y1: number, c: Col) => { const H = flip ? front(at, p(a1, d0), p(a0, d0)) : front(at, p(a0, d0), p(a1, d0)); box(b, H, 0, a1 - a0, y0, y1, d0 - d1, 0, c); };
  const plane = {origin: [0, 0], tangent: [1, 0], n: [0, 1]} as Parameters<typeof addPolys>[1];
  const poly = (pts: P3[], c: Col) => { const q = pts.map(([a, d, y]): P3 => { const g = at(p(a, d)); return [g[0], y, g[1]]; }); addPolys(b, plane, [{pts: flip ? q.reverse() : q}], c); };

  for (const g of r.groups) {
    const S = SIZE[g.kind], H = S.eave, R = S.ridge, red = g.kind === 'tall' || g.kind === 'dormers', wall: Col = red ? 'brick' : 'greyBrick', n = g.at.length - 1;
    const [f0, f1] = g.free ?? [false, false], [s0, s1] = g.slant ?? [0, 0], A = g.at[0], Z = g.at[n], W = Z - A;
    const lo = (d: number) => A + s0 * d / DEEP, hi = (d: number) => Z + s1 * d / DEEP;
    const houses = g.at.slice(0, n).map((a, i) => ({s: a - A, w: g.at[i + 1] - a}));

    // the water front
    const water: Item[] = [], wb: Box[] = [];
    for (const {s, w: hw} of houses) {
      const c = s + hw / 2;
      if (s > 0.5) wb.push([s - 0.05, s + 0.05, red ? 4.05 : 4.3, red ? 4.8 : 7.6, 0.08, 'white']);
      if (red) {
        const m = hw > 5.4 ? 4 : 3, big = hw / m;
        water.push(...w([c - hw * 0.32, c + hw * 0.32], hw * 0.2, [[0.5, 3.6]], {bars: [0.78]}), {t: c, w: hw * 0.32, y: [0.12, 3.6], cols: 2, bars: [0.78], guard: ['bars', 'white', 1.05]});
        water.push(...Array.from({length: m}, (_, k) => ({t: s + big * (k + 0.5), w: big - 0.24, y: [5.05, 6.4] as Y2, frame: 'frame' as Col, cols: 2})));
        water.push(...g.kind === 'tall' ? w([-1, 0, 1].map(k => c + k * hw * 0.29), hw * 0.2, [[8.1, 9.6]], {depth: 0.25}) : w(Array.from({length: 5}, (_, k) => s + hw * (k + 0.5) / 5), 0.5, [[8, 9.7]], {depth: 0.3}));
      } else {
        const m = g.kind === 'wide' ? 2 : 1;
        for (let k = 0; k < m; k++) { const x = s + hw * (k + 0.5) / m, q = hw / m; water.push({t: x - q * 0.22, w: q * 0.38, y: [0.5, 3.6], cols: 2, bars: [0.78]}, {t: x + q * 0.22, w: q * 0.34, y: [0.12, 3.6], cols: 2, bars: [0.78], guard: ['bars', 'white', 1.05]}, {t: x, w: 2.3, y: [5, 6.45], cols: 2, surround: [0.14, 0.07, 'white']}); }
        const k = Math.round(hw / 1.2); water.push(...Array.from({length: k}, (_, i) => ({t: s + 0.15 + (hw - 0.3) * (i + 0.5) / k, w: (hw - 0.3) / k - 0.16, y: [7.8, 8.85] as Y2, frame: 'frame' as Col})));
        for (const x of [s + 0.16, s + hw - 0.16]) wb.push([x - 0.15, x + 0.15, 0, 3.85, 0.42, 'greyBrick']);
      }
    }
    if (red) wb.push([0, W, 3.8, 3.98, 0.12, 'concrete'], [0, W, 4.75, 4.93, 0.22, 'concrete'], [0, W, 6.52, 6.72, 0.22, 'concrete']);
    else wb.push([0, W, 3.85, 4.25, 0.75, 'concrete'], [0, W, 7.55, 7.7, 0.1, 'concrete']);
    // free ends: the band turns the corner, three narrow lights over it, two plain windows below
    const side = D([...w([1.3, 3.1], 1.35, [[5.05, 6.4]], {frame: 'frame', cols: 2}), ...w([1.2, 2.1, 3], 0.5, [[8, 9.55]], {depth: 0.3}), {t: 6.9, w: 2, y: [5.05, 6.4], cols: 2}, {t: 6.9, w: 2, y: [1, 2.5], cols: 2}, {t: 2.2, w: 1.7, y: [0.5, 3.6], cols: 2, bars: [0.78]}],
      [[0, 4.2, 4.75, 4.93, 0.2, 'concrete'], [0, 4.2, 6.52, 6.72, 0.2, 'concrete']], {wall});
    const lowSide = D([{t: 2.2, w: 2.3, y: [5, 6.45], cols: 2, surround: [0.14, 0.07, 'white']}, {t: 2.2, w: 1.7, y: [0.5, 3.6], cols: 2, bars: [0.78]}, {t: 6.6, w: 1.4, y: [5, 6.45], cols: 1}, {t: 6.6, w: 1.4, y: [1, 2.6], cols: 1}], [], {wall});
    const len = Math.hypot(MAIN, s0 * MAIN / DEEP), end = red ? side : lowSide, hidden: MassWall = red ? {d: 'plain', from: 6.4} : 'none';
    // the back of the main body over the terrace, or down to the street for the wide houses
    const backLen = hi(MAIN) - lo(MAIN), inner = houses.flatMap(({s, w: hw}): Item[] => { const c = backLen - (s + hw / 2) * backLen / W; return g.kind === 'wide'
      ? [...w([c - 2.6, c, c + 2.6], 1.7, [[3.95, 5.6]], {cols: 2}), ...w([c - 2.6, c, c + 2.6], 1.5, [[6.7, 8.5]], {cols: 2}), ...w([c - 3.2, c + 0.2], 1.9, [[0.7, 2.6]], {cols: 2}), {t: c + 2.8, w: 1, y: [0.05, 2.6], kind: 'door', c: 'red'}]
      : [{t: c, w: 2.2, y: [S.wing + 0.12, S.wing + (red ? 2.2 : 2.05)], cols: 2}]; });
    mass([[A, 0], [Z, 0], [hi(MAIN), MAIN], [lo(MAIN), MAIN]], [D(water, wb, {wall}), f1 ? end : hidden, S.wing ? {d: D(inner, [], {wall}), from: S.wing - 0.1} : D(inner, [[0, W, 2.95, 3.2, 0.12, 'concrete']], {wall}), f0 ? mirror(end, len) : hidden], 0, H, {c: wall});

    // the lower part on the inner street
    if (S.wing) {
      const a0 = lo(MAIN), a1 = hi(MAIN), z0 = lo(DEEP), z1 = hi(DEEP), wide = z1 - z0, k = wide / W, lane: Item[] = [], lb: Box[] = [];
      for (const {s, w: hw0} of houses) {
        const hw = hw0 * k, x = wide - (s + hw0) * k;
        if (red) { lane.push(...w([x + hw * 0.2, x + hw * 0.89], hw * 0.13, [[3.7, 5.75]]), {t: x + hw * 0.62, w: hw * 0.32, y: [3.45, 5.75], cols: 2}, {t: x + hw * 0.22, w: 0.95, y: [0.05, 2.55], kind: 'door', c: 'red'}, {t: x + hw * 0.68, w: hw * 0.32, y: [0.5, 2.55], cols: 2}); for (const e of [0.38, 0.985]) lb.push([x + hw * e - 0.06, x + hw * e + 0.06, 0, 5.85, 0.1, 'white']); }
        else lane.push({t: x + hw * 0.5, w: Math.min(3, hw * 0.6), y: [4, 5.4], cols: 3}, {t: x + hw * 0.24, w: 0.95, y: [0.05, 2.55], kind: 'door', c: 'red'}, {t: x + hw * 0.66, w: hw * 0.42, y: [0.6, 2.5], cols: 2});
      }
      lb.push([0, wide, 2.85, 3.02, 0.16, 'concrete'], red ? [0, wide, 5.88, 6.06, 0.3, 'concrete'] : [0, wide, 5.6, 5.72, 0.1, 'concrete']);
      const cheek = D([{t: 1.5, w: 0.8, y: [3.6, 5.3]}, {t: 1.5, w: 0.8, y: [0.5, 2.5]}], [[0, 2.55, 2.85, 3.02, 0.16, 'concrete'], [0, 2.55, 5.88, 6.06, 0.3, 'concrete']], {wall});
      const past: MassWall = red ? {d: 'plain', from: 6.3} : 'none';
      mass([[a0, MAIN], [a1, MAIN], [z1, DEEP], [z0, DEEP]], ['none', f1 ? cheek : past, D(lane, lb, {wall}), f0 ? mirror(cheek, Math.hypot(DEEP - MAIN, z0 - a0)) : past], 0, S.wing, {c: wall, roof: 'stone'});
      const F = flip ? front(at, p(z0, DEEP), p(z1, DEEP)) : front(at, p(z1, DEEP), p(z0, DEEP));
      rail(b, F, 0.06, wide - 0.06, S.wing, -0.14, 'bars', 'concrete', false);
    }

    // the roof: a wide pale eave, slate slopes, brick gables with a pale coping against the lower neighbours
    const o = -0.7, back = MAIN + 0.35, y = H + 0.36, mid = MAIN / 2, h0 = f0 ? 4 : 0, h1 = f1 ? 4 : 0, x0 = (d: number) => lo(d) - (f0 ? 0.7 : 0), x1 = (d: number) => hi(d) + (f1 ? 0.7 : 0);
    poly([[x0(o), o, H + 0.01], [lo(0), 0, H + 0.01], [hi(0), 0, H + 0.01], [x1(o), o, H + 0.01]], 'concrete');
    poly([[lo(MAIN), MAIN, H + 0.01], [x0(back), back, H + 0.01], [x1(back), back, H + 0.01], [hi(MAIN), MAIN, H + 0.01]], 'concrete');
    if (f0) poly([[x0(o), o, H + 0.01], [x0(back), back, H + 0.01], [lo(MAIN), MAIN, H + 0.01], [lo(0), 0, H + 0.01]], 'concrete');
    if (f1) poly([[x1(o), o, H + 0.01], [hi(0), 0, H + 0.01], [hi(MAIN), MAIN, H + 0.01], [x1(back), back, H + 0.01]], 'concrete');
    const c00: P2 = [x0(o), o], c10: P2 = [x1(o), o], c11: P2 = [x1(back), back], c01: P2 = [x0(back), back];
    for (const [P, Q, open] of [[c00, c10, true], [c10, c11, f1], [c11, c01, true], [c01, c00, f0]] as [P2, P2, boolean][]) if (open) poly([[...P, H + 0.01], [...Q, H + 0.01], [...Q, y], [...P, y]], 'concrete');
    const m0 = lo(mid) + h0, m1 = hi(mid) - h1;
    poly([[...c00, y], [...c10, y], [m1, mid, R], [m0, mid, R]], 'slate'); poly([[...c11, y], [...c01, y], [m0, mid, R], [m1, mid, R]], 'slate');
    if (f0 || !red) poly([[...c01, y], [...c00, y], [m0, mid, R]], f0 ? 'slate' : wall); if (f1 || !red) poly([[...c10, y], [...c11, y], [m1, mid, R]], f1 ? 'slate' : wall);
    if (red) for (const [free, a, s] of [[f0, A, 1], [f1, Z, -1]] as [boolean, number, number][]) if (!free) {
      const i = a + s * 0.34, e = a - s * 0.04, [l, q] = s > 0 ? [e, i] : [i, e], P: [number, number][] = [[o + 0.35, y - 0.3], [back + 0.05, y - 0.3], [back + 0.05, y + 0.3], [mid, R + 0.32], [o + 0.35, y + 0.3]];
      poly(P.map(([d, h]): P3 => [q, d, h]), wall); poly(P.map(([d, h]): P3 => [l, d, h]).reverse(), wall);
      P.forEach((c, k) => { const d = P[(k + 1) % P.length]; poly([[l, c[0], c[1]], [l, d[0], d[1]], [q, d[0], d[1]], [q, c[0], c[1]]], k === 2 || k === 3 ? 'concrete' : wall); });
    }
    const on = (d: number, lift: number) => y + (R - y) * (d - o) / (mid - o) + lift;
    houses.forEach(({s, w: hw}, i) => {
      if ((i === 0 && f0) || (i === n - 1 && f1)) { if (hw < 6 || g.kind !== 'dormers') return; }
      const c = A + s + hw / 2 + (i === 0 && f0 ? 1 : i === n - 1 && f1 ? -1 : 0);
      if (g.kind === 'dormers') mass([[c - 0.62, 1.3], [c + 0.62, 1.3], [c + 0.62, 3.7], [c - 0.62, 3.7]], [D([{t: 0.62, w: 0.84, y: [11.55, 12.55]}], [], {wall: 'concrete'}), 'plain', 'plain', 'plain'], 10.75, 12.75, {c: 'concrete', roof: 'stone'});
      else poly([[c - hw * 0.4, 0.6, on(0.6, 0.06)], [c + hw * 0.4, 0.6, on(0.6, 0.06)], [c + hw * 0.4, 3.6, on(3.6, 0.06)], [c - hw * 0.4, 3.6, on(3.6, 0.06)]], 'blue');
    });
    // chimneys on the party lines, seen from both sides
    for (const a of g.at.slice(1, -1)) mass([[a - 0.4, mid + 0.6], [a + 0.4, mid + 0.6], [a + 0.4, mid + 1.7], [a - 0.4, mid + 1.7]], ['plain', 'plain', 'plain', 'plain'], R - 1.4, R + 0.45, {c: wall, roof: 'stone'});
  }
  if (r.tower) drawTower(r.tower[0], r.tower[1]);

  /** the tower at the water end: a glazed ground floor, the white band round the corner, a roofed terrace on top, its lower back on the street */
  function drawTower(T: number, E: number) {
    const X = E - T, B = 9, ribbon = (len: number, m: number): Item[] => Array.from({length: m}, (_, k) => ({t: 0.3 + (len - 0.6) * (k + 0.5) / m, w: (len - 0.6) / m - 0.24, y: [4.1, 5.4] as Y2, frame: 'frame' as Col}));
    const glass = (len: number, n: number): Item => ({t: len / 2 + 0.1, w: len - 1.1, y: [0.1, 2.7], cols: n});
    mass([[T, 0], [E, 0], [E, B], [T, B]], [D([glass(X, 4), ...w([1.5, X / 2, X - 1.5], 1.15, [[7.2, 8.6]])], [[0, X, 2.8, 2.98, 0.3, 'concrete'], [0, X, 6.98, 7.12, 0.1, 'concrete']]), D([glass(B, 5), ...w([2.1, 3.7, 5.3, 6.9], 1.1, [[7.2, 8.6]])], [[0, B, 2.8, 2.98, 0.3, 'concrete'], [0, B, 6.98, 7.12, 0.1, 'concrete']]), {d: 'plain', from: 7.2}, {d: 'plain', from: 6.4}], 0, 9.4, {roof: 'stone'});
    mass([[T + 0.5, -0.4], [E + 0.4, -0.4], [E + 0.4, B], [E, B], [E, 0], [T + 0.5, 0]], [D(ribbon(X - 0.1, 6), [], {wall: 'white'}), D(ribbon(B + 0.4, 7), [], {wall: 'white'}), 'plain', 'none', 'none', 'plain'], 3.85, 5.7, {c: 'white', roof: 'concrete', soffit: 'concrete'});
    const G: Y2 = [9.55, 11.9], g1 = T + 1.6, e = E - 1.7;
    mass([[T, 0], [g1, 0], [g1, 1.6], [e, 1.6], [e, B], [T, B]], ['plain', 'plain', D([{t: (e - g1) / 2, w: e - g1 - 0.4, y: G, cols: 3}]), D([{t: (B - 1.6) / 2, w: B - 2.3, y: G, cols: 5}]), D([{t: 3, w: 1.6, y: G, cols: 2}]), {d: 'plain', from: 9.3}], 9.39, 12.2);
    slab(g1 - 0.2, E + 0.7, -0.8, B + 0.35, 12.21, 12.52, 'concrete');
    mass([[T + 0.3, 0.7], [E - 0.7, 0.7], [E - 0.7, B - 0.4], [T + 0.3, B - 0.4]], ['plain', 'plain', 'plain', 'plain'], 12.51, 13.1, {roof: 'stone'});
    const F = flip ? front(at, p(E, 0), p(T, 0)) : front(at, p(T, 0), p(E, 0)), S2 = flip ? front(at, p(E, B), p(E, 0)) : front(at, p(E, 0), p(E, B));
    rail(b, F, flip ? 0.1 : g1 - T, flip ? E - g1 : X - 0.1, 9.4, -0.1, 'bars', 'white', false); rail(b, S2, 0.1, B - 0.1, 9.4, -0.1, 'bars', 'white', false);
    mass([[T, B], [E - 1.2, B], [E - 1.2, DEEP], [T, DEEP]], ['none', D([...w([1.4], 0.8, [[1, 2.6], [4.4, 5.9]])]), D([...w([1.1, 2.4], 0.8, [[1, 2.6], [4, 5.5]]), {t: 4, w: 0.95, y: [0.05, 2.55], kind: 'door', c: 'red'}, {t: 5.6, w: 1.5, y: [4, 5.5], cols: 2}, {t: 5.6, w: 1.3, y: [0.6, 2.6], cols: 2}]), 'none'], 0, 7.3, {roof: 'stone'});
  }
}
