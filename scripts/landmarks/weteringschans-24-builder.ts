import type {BuildingTools} from './cultural-builders';
import {disc, poly, slab, type Frame} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Front, type P2, type Win} from './hand-block-kit';
import {front, line, windowKinds} from './canal-monument-row-kit';
import {archBand, at, doorLeaf, quayRow, ribbon, type RowSource} from './quay-row-kit';
import {hipBoxes, joinShells, lump, prisms, raiseBoxes, sides, type HipBox} from './hip-block-kit';
import source from './weteringschans-24-footprints.json';

/**
 * Weteringschans 24 (1880), the villa in its garden beside the Rijksmuseum: red brick between white plaster piers, a stone foot, round-headed
 * dormers in a slate mansard, a bay window under a balcony and an eight-sided corner tower on the canal side. The street front is measured
 * on straightened municipal panoramas of 2022 to 2025; plan, roof deck and tower come from the national height scan. Trees hide the garden
 * sides and most of the canal side: their windows follow the street front, and the outline of the tower's spire is drawn from its height.
 */
const C = {brick: 'brick', white: 'stone', base: 'sandstone', slate: 'slate', frame: 'frame', dark: 'dark', door: 'red', lead: 'concrete'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark);
type V2 = [number, number];
const W = 13.27, FOOT = 3.5, WALL = 12.6, TOP = 13.05, DECK = 14.95;
const LOW: V2 = [4.35, 7.15], HIGH: V2 = [8.85, 11.2], CELLAR: V2 = [1.6, 2.85];

const arched = (s: number, w: number, y: V2): Win => at(s, w, y, SASH(2, 2, {edge: 0.1, bar: 0.07}), {head: {spring: y[1] - 0.22, segmental: true}} as Partial<Win>);
/** White surround with a hood on small consoles, as over every window of the house. */
function hood(t: BuildingTools, F: FR, s: number, w: number, [y0, y1]: V2) {
  for (const g of [-1, 1]) { slab(t, F.f, s + g * (w / 2 + 0.12), y0 - 0.05, 0.24, y1 - y0 - 0.12, 0.12, C.white, 0); slab(t, F.f, s + g * (w / 2 + 0.2), y1 - 0.3, 0.3, 0.32, 0.2, C.white, 0); }
  archBand(t, F, s, y1 - 0.2, w + 0.5, 0.26, C.white, 0.26, 0.2); slab(t, F.f, s, y1 + 0.04, 0.24, 0.36, 0.26, C.white, 0); slab(t, F.f, s, y0 - 0.17, w + 0.6, 0.14, 0.2, C.white, 0);
}
/** The plaster frame of a wall: foot, bands, piers and the cornice. */
function frameWork(t: BuildingTools, F: FR, piers: number[], cut: V2 = [-1, -1]) {
  longBand(t, F, 0, F.len, 0, 0.5, 0.1, C.base); longBand(t, F, 0, F.len, FOOT - 0.22, FOOT, 0.16, C.white);
  for (const [y, h, d] of [[8.0, 0.18, 0.16], [8.5, 0.16, 0.14], [11.95, 0.12, 0.12]]) for (const [a, z] of [[0, cut[0]], [Math.max(0, cut[1]), F.len]]) if (z > a) longBand(t, F, a, z, y, y + h, d, C.white);
  longBand(t, F, 0, F.len, 12.05, WALL, 0.05, C.white); longBand(t, F, 0, F.len, WALL, TOP - 0.16, 0.3, C.white); longBand(t, F, 0, F.len, TOP - 0.16, TOP, 0.52, C.white);
  for (const s of piers) { slab(t, F.f, s, FOOT, 0.6, 12.05 - FOOT, 0.1, C.white, 0); for (const y of [5.1, 7.1, 10.4]) slab(t, F.f, s, y, 0.44, 0.9, 0.05, C.white, 0.1); }
}
/** A round-headed dormer with scrolled cheeks and a spike, standing on the cornice. */
function roundDormer(t: BuildingTools, F: FR, s: number, w = 1.05) {
  const top = (r: number): V2[] => Array.from({length: 9}, (_, k) => [r * Math.cos((k * Math.PI) / 8), 1.42 + r * Math.sin((k * Math.PI) / 8)]);
  poly(t, F.f, s, TOP, [[-w / 2 - 0.16, 0], [w / 2 + 0.16, 0], ...top(w / 2 + 0.16)], 1.25, C.white, -1.3); poly(t, F.f, s, TOP + 0.12, [[-w / 2 + 0.06, 0], [w / 2 - 0.06, 0], ...top(w / 2 - 0.06)], 0.05, C.dark, -0.05);
  for (const x of [-w / 2 + 0.1, 0, w / 2 - 0.1]) slab(t, F.f, s + x, TOP + 0.12, 0.09, 1.42, 0.07, C.frame, 0); slab(t, F.f, s, TOP + 1.48, w - 0.1, 0.1, 0.07, C.frame, 0);
  for (const g of [-1, 1]) poly(t, F.f, s + g * (w / 2 + 0.16), TOP, ([[0, 0], [0.34, 0], [0.3, 0.35], [0.12, 0.6], [0.08, 1.15], [0, 1.4]] as V2[]).map(([x, y]): V2 => [g * x, y]), 0.3, C.white, -0.36);
  archBand(t, F, s, TOP + 1.42, w + 0.36, w / 2 + 0.18, C.white, 0.14, 0.2, -0.05); slab(t, F.f, s, TOP + 1.95, 0.24, 0.3, 0.2, C.white, -0.1); poly(t, F.f, s, TOP + 2.25, [[-0.07, 0], [0.07, 0], [0, 0.42]], 0.1, C.white, -0.05);
}
/** A stone balustrade between two points of a front. */
function balustrade(t: BuildingTools, F: FR, s0: number, s1: number, y: number, h: number, out: number) {
  const mid = (s0 + s1) / 2, w = s1 - s0;
  slab(t, F.f, mid, y, w, 0.12, 0.22, C.white, out); slab(t, F.f, mid, y + h - 0.14, w + 0.08, 0.14, 0.26, C.white, out - 0.02);
  for (const s of [s0 + 0.14, s1 - 0.14]) slab(t, F.f, s, y, 0.28, h, 0.26, C.white, out - 0.02);
  const n = Math.max(2, Math.round((w - 0.7) / 0.26)); for (let k = 0; k < n; k++) slab(t, F.f, s0 + 0.45 + (k * (w - 0.9)) / (n - 1), y + 0.12, 0.12, h - 0.26, 0.12, C.white, out + 0.05);
}
/** The canted bay: three glazed sides under a cornice and a balustrade. */
function bay(t: BuildingTools, F: FR, c: number, w: number, y0: number, lights: V2) {
  const D = 0.95, ring: V2[] = [[-w / 2, 0], [-w / 2 + 0.7, D], [w / 2 - 0.7, D], [w / 2, 0]], at3 = (s: number, o: number): V2 => [F.f.origin[0] + F.f.tangent[0] * s + F.f.n[0] * o, F.f.origin[1] + F.f.tangent[1] * s + F.f.n[1] * o];
  for (let k = 0; k < 3; k++) {
    const p = at3(c + ring[k][0], ring[k][1]), q = at3(c + ring[k + 1][0], ring[k + 1][1]), L = line(p, q), f: Frame = {origin: p, tangent: L.U, n: L.N}, S: FR = {f, len: L.L}, m = L.L / 2, inner = L.L - 0.36;
    slab(t, f, m, y0, L.L, 7.35 - y0, 0.3, C.white, -0.32); slab(t, f, m, lights[0], inner, lights[1] - lights[0], 0.03, 'glass', 0); slab(t, f, m, lights[0] - 0.12, inner + 0.12, 0.12, 0.1, C.white, 0);
    for (const x of k === 1 ? [0.18, L.L * 0.3, L.L * 0.7, L.L - 0.18] : [0.18, L.L - 0.18]) slab(t, f, x, y0, 0.2, 7.35 - y0, 0.08, C.white, 0);
    slab(t, f, m, lights[0] + (lights[1] - lights[0]) * 0.72, inner, 0.09, 0.07, C.frame, 0); slab(t, f, m, 7.35, L.L + 0.1, 0.35, 0.16, C.white, -0.1); slab(t, f, m, 7.7, L.L + 0.24, 0.16, 0.3, C.white, -0.1);
    slab(t, f, m, FOOT - 0.2, L.L + 0.06, 0.2, 0.12, C.white, 0); balustrade(t, S, 0, L.L, 7.86, 0.95, -0.28);
  }
  poly(t, {...F.f}, c, 7.6, [[-w / 2, 0], [w / 2, 0], [w / 2, 0.12], [-w / 2, 0.12]], 0.7, C.lead, 0);
}

export function buildWeteringschans24(b: BuildingTools) {
  const raw = source as unknown as RowSource & {corners: Record<'a' | 'c', V2>}, {P} = quayRow({...raw, nativeRings: []}, raw.corners.a, raw.corners.c);
  // seen from the street the villa runs from the entrance side (s 0) to the low wing
  const main: HipBox = {s: [0, W], d: [0, -14.9], levels: [{y: TOP, in: [0, 0, 0, 0]}, {y: DECK, in: [0.85, 0.85, 0.85, 0.85]}]}, wing: HipBox = {s: [W + 0.02, W + 3.2], d: [-4.7, -10.5], levels: [{y: 6.6, in: [0, 0, 0, 0]}]};
  const [N, Wst, S, E] = sides(P, main), [Wn, Ww] = sides(P, wing);
  const tc: V2 = [2.05, -13.3], R = 2.75, oct = (r: number): P2[] => Array.from({length: 8}, (_, k) => { const g = (k * Math.PI) / 4; return P(tc[0] - r * Math.cos(g), tc[1] + r * Math.sin(g)); });
  const tower = prisms([{ring: oct(R), y: 17}]); tower.surfaces.pop(); tower.pands.pop();
  const spire: V2[] = [[R, 17], [R + 0.05, 17.35], [2.35, 18.4], [2.1, 19.6], [1.5, 20.9], [0.75, 21.9], [0.42, 22.9], [0.05, 26.6]];
  for (let k = 0; k + 1 < spire.length; k++) { const p = oct(spire[k][0]), q = oct(spire[k + 1][0]); for (let e = 0; e < 8; e++) { const n = (e + 1) % 8; tower.surfaces.push({type: k ? 'RoofSurface' : 'WallSurface', rings: [[[p[e][0], spire[k][1], p[e][1]], [p[n][0], spire[k][1], p[n][1]], [q[n][0], spire[k + 1][1], q[n][1]], [q[e][0], spire[k + 1][1], q[e][1]]]]}); tower.pands.push(0); } }
  const shell = joinShells(hipBoxes(P, [main, wing]), tower);

  // ---- the street front
  const [l, m, r] = [2.7, 6.4, 10.4], piers = [0.3, 4.7, 7.95, W - 0.3], attic = (s: number) => [-0.55, 0, 0.55].map(x => at(s + x, 0.34, [12.12, 12.42], SASH(1, 1, {edge: 0.05})));
  const upper: Win[] = [arched(l, 1.25, HIGH), arched(l, 1.25, LOW), arched(m, 1.4, [7.15, 9.75]), at(m, 1.3, [4.35, 5.9], SASH(3, 1, {edge: 0.1})), arched(r, 1.25, HIGH), ...[l, r - 1.1, r + 1.1].map(s => at(s, 1.05, CELLAR, SASH(2, 2))), at(m, 0.95, [0.8, 2.85], DOOR(1.6)), ...attic(m)];
  const street = front('wt24n', N, [[FOOT, C.base], [99, C.brick]], upper, (t, F) => {
    frameWork(t, F, piers, [m - 0.95, m + 0.95]);
    hood(t, F, l, 1.25, HIGH); hood(t, F, l, 1.25, LOW); hood(t, F, r, 1.25, HIGH); hood(t, F, m, 1.4, [7.15, 9.75]);
    // the little temple front under the stair window, and the two medallions over it
    for (const g of [-1, 1]) slab(t, F.f, m + g * 0.86, 4.2, 0.3, 1.8, 0.2, C.white, 0); slab(t, F.f, m, 6.0, 2.2, 0.26, 0.26, C.white, 0); poly(t, F.f, m, 6.26, [[-1.0, 0], [1.0, 0], [0.55, 0.42], [-0.55, 0.42]], 0.2, C.white, 0); slab(t, F.f, m, 4.06, 2.3, 0.16, 0.26, C.white, 0);
    slab(t, F.f, m, 10.42, 2.6, 0.14, 0.08, C.white, 0); for (const g of [-1, 1]) { disc(t, F.f, m + g * 0.66, 11.05, 0.42, 0.12, C.white, 0); lump(t, F, m + g * 0.66, 11.05, 0.17, 0.24, 0.1, C.white, 0.12); }
    for (const s of [l, m]) balustrade(t, F, s - 0.8, s + 0.8, FOOT, 0.62, 0.02);
    bay(t, F, r, 4.0, 0.2, [4.35, 6.75]);
    for (const s of [l, m, r]) roundDormer(t, F, s);
    // the lead-white edges of the mansard and its crest
    for (const s of [4.55, 8.1]) ribbon(t, {...F, f: {...F.f, origin: [F.f.origin[0] - F.f.n[0] * 0.42, F.f.origin[1] - F.f.n[1] * 0.42]}}, [[s, TOP], [s, DECK]], 0.12, 0.5, C.white, 0);
    slab(t, F.f, W / 2, DECK - 0.04, W - 1.6, 0.16, 0.24, C.white, -0.98);
    disc(t, F.f, 0.3, 11.2, 0.1, 0.05, C.white, 0.1);
  });
  // ---- the garden side with the entrance, and the side of the low wing
  const [w1, w2, w3, dr] = [10.7, 12.9, 11.8, 7.2], eWins = [arched(w1, 1.0, LOW), arched(w2, 1.0, LOW), arched(w3, 1.25, HIGH), arched(dr, 1.25, HIGH), at(dr, 1.6, [FOOT - 0.3, 6.4], DOOR(2.4)), at(w1, 1.0, CELLAR, SASH(2, 2)), at(w2, 1.0, CELLAR, SASH(2, 2))];
  const garden = front('wt24e', E, [[FOOT, C.base], [99, C.brick]], eWins, (t, F) => {
    frameWork(t, F, [5.2, 9.3, F.len - 0.3]); hood(t, F, w1, 1.0, LOW); hood(t, F, w2, 1.0, LOW); hood(t, F, w3, 1.25, HIGH); hood(t, F, dr, 1.25, HIGH); doorLeaf(t, F, eWins[4], C.door);
    for (const g of [-1, 1]) slab(t, F.f, dr + g * 1.05, FOOT - 0.3, 0.36, 3.7, 0.34, C.white, 0); slab(t, F.f, dr, 6.6, 2.7, 0.4, 0.5, C.white, 0);
    for (let k = 0; k < 6; k++) slab(t, F.f, dr, 0, 2.6, FOOT - 0.35 - k * 0.5, 0.36, C.base, 0.36 * k); roundDormer(t, F, w3); roundDormer(t, F, dr);
  });
  const wWins = [arched(1.9, 1.1, HIGH), arched(1.9, 1.1, LOW), arched(7.4, 1.25, HIGH), arched(12.7, 1.25, HIGH), arched(12.7, 1.25, LOW), at(12.7, 1.05, CELLAR, SASH(2, 2))];
  const west = front('wt24w', Wst, [[FOOT, C.base], [99, C.brick]], wWins, (t, F) => { frameWork(t, F, [0.3, 4.2, 10.9, F.len - 0.3]); for (const w of wWins.slice(0, 5)) hood(t, F, w.s, w.w, w.y); for (const s of [2.1, 7.4, 12.7]) roundDormer(t, F, s); });
  const low = (tag: string, L: typeof N, cs: number[]) => { const ws = cs.map(s => at(s, 1.3, [2.4, 4.9], SASH(3, 2, {edge: 0.1}))); return front(tag, L, [[99, C.white]], ws, (t, F) => { longBand(t, F, 0, F.len, 1.5, 1.7, 0.1, C.white); longBand(t, F, 0, F.len, 5.9, 6.1, 0.12, C.white); longBand(t, F, 0, F.len, 6.4, 6.68, 0.3, C.white); }); };
  // ---- the canal side: the bay at the left, the tower at the right
  const cw = [arched(3.0, 1.25, HIGH), arched(7.0, 1.25, HIGH), arched(7.0, 1.25, LOW), at(7.0, 1.05, CELLAR, SASH(2, 2))];
  const canal = front('wt24s', S, [[FOOT, C.base], [99, C.brick]], cw, (t, F) => F.len > 0 && (frameWork(t, F, [0.3, 5.4, 8.6]), hood(t, F, 3.0, 1.25, HIGH), hood(t, F, 7.0, 1.25, HIGH), hood(t, F, 7.0, 1.25, LOW), balustrade(t, F, 6.2, 7.8, FOOT, 0.62, 0.02), bay(t, F, 3.0, 4.2, 0.2, [4.35, 6.75]), roundDormer(t, F, 3.0), roundDormer(t, F, 7.0), undefined));
  const ring = oct(R), facets = ring.map((p, k) => ({p, q: ring[(k + 1) % 8]})).map(({p, q}) => { const c = P(tc[0], tc[1]), L = line(p, q), mx = (p[0] + q[0]) / 2 - c[0], mz = (p[1] + q[1]) / 2 - c[1]; return L.N[0] * mx + L.N[1] * mz > 0 ? L : line(q, p); })
    .filter(L => { const out = (L.N[0] * E.N[0] + L.N[1] * E.N[1]), south = (L.N[0] * S.N[0] + L.N[1] * S.N[1]); return out > 0.5 || south > 0.5; });
  const turret: Front[] = facets.map((L, k) => { const c = L.L / 2, free = L.N[0] * N.N[0] + L.N[1] * N.N[1] < 0.5, ws = free ? [arched(c, 0.95, LOW), arched(c, 0.95, HIGH), arched(c, 0.95, [13.7, 15.9]), at(c, 0.85, CELLAR, SASH(2, 2))] : []; return front(`wt24t${k}`, L, [[FOOT, C.base], [99, C.brick]], ws, (t, F) => {
    for (const s of [0.16, F.len - 0.16]) slab(t, F.f, s, FOOT, 0.32, 13, 0.09, C.white, 0); for (const y of [FOOT - 0.22, 8.0, 12.1, 13.1, 16.45]) longBand(t, F, 0, F.len, y, y + (y === 12.1 ? 0.6 : 0.2), 0.14, C.white); longBand(t, F, -0.12, F.len + 0.12, 16.75, 17.1, 0.4, C.white);
    for (const w of ws.slice(0, 3)) { archBand(t, F, w.s, w.y[1] - 0.2, 1.2, 0.24, C.white, 0.2, 0.14); slab(t, F.f, w.s, w.y[0] - 0.14, 1.2, 0.14, 0.16, C.white, 0); }
  }); });
  raiseBoxes(b, raw, shell, [street, garden, west, canal, low('wt24v', Wn, [1.6]), low('wt24u', Ww, [1.5, 4.2]), ...turret], {wall: C.brick, walls: [C.brick, C.white, C.brick], roof: C.slate, ledge: C.white, frame: C.frame});
}
