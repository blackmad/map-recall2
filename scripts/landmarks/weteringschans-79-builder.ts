import type {BuildingTools} from './cultural-builders';
import {facePanel, poly, slab} from './nearbar-kit';
import {addPolys, type Col, type FR} from './modern-front-kit';
import {longBand, type Front, type P2, type Win} from './hand-block-kit';
import {front, line, windowKinds} from './canal-monument-row-kit';
import {archBand, at, quayRow, type RowSource} from './quay-row-kit';
import {eaves, hippedPrism, joinShells, lump, prisms, raiseBoxes, rusticated} from './hip-block-kit';
import source from './weteringschans-79-footprints.json';

/**
 * Weteringschans 79 (1882), the head of the block at the Weteringcircuit: red brick with white plaster hoods, corner strips and a dentilled
 * cornice, a round corner that ends in a small lantern, a cream shop floor all round and a low rounded wing. Fronts are measured on
 * straightened municipal panoramas of 2022 and 2023; roof heights come from the national height scan.
 */
const C = {brick: 'brick', white: 'stone', shop: 'sandstone', foot: 'concrete', zinc: 'slate', frame: 'frame', dark: 'dark', lit: 'blue'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark);
type V2 = [number, number];
const EAVES = 15.35, SHOP = 5.75, F1: V2 = [6.6, 9.05], F2: V2 = [10.65, 12.95], W = 1.08;
const glass = (s0: number, s1: number, y: V2 = [1.05, 4.05]): Win => at((s0 + s1) / 2, s1 - s0, y, {depth: 0.22, edge: 0.07, bar: 0.07, cols: s1 - s0 > 1.9 ? 2 : 1, rows: 1, bars: y[1] > 3.5 ? [2.95 - y[0]] : undefined, frame: C.frame, shopGlass: true, sill: false});
const upper = (s: number, w = W): Win[] => [at(s, w, F1, SASH(4, 4)), at(s, w, F2, SASH(4, 4), {head: {spring: F2[1] - 0.22, segmental: true}} as Partial<Win>)];

/** The cream shop floor: a grey foot, ribs over the glass and a scalloped edge under the brick. */
function shopFloor(t: BuildingTools, F: FR, s0 = 0, s1 = F.len, top = SHOP) {
  longBand(t, F, s0, s1, 0, 0.42, 0.09, C.foot); for (const y of [4.45, 4.8, 5.1]) longBand(t, F, s0, s1, y, y + 0.06, 0.05, C.shop); longBand(t, F, s0, s1, top - 0.32, top - 0.12, 0.16, C.shop); longBand(t, F, s0, s1, top - 0.12, top, 0.26, C.shop);
  const n = Math.max(1, Math.round((s1 - s0) / 0.34)); for (let k = 0; k < n; k++) slab(t, F.f, s0 + (k + 0.5) * (s1 - s0) / n, top - 0.44, 0.17, 0.14, 0.2, C.shop, 0);
}
/** Plaster round a pair of upper windows: a striped flat head below, a bent hood on blocks above. */
function hoods(t: BuildingTools, F: FR, s: number, w = W) {
  for (const [x, g] of [[-0.62, -1], [0, 0], [0.62, 1]] as V2[]) poly(t, F.f, s + x, F1[1], [[-0.13 - g * 0.02, 0], [0.13 - g * 0.02, 0], [0.18 + g * 0.05, 0.46], [-0.18 + g * 0.05, 0.46]], 0.1, C.white, 0);
  slab(t, F.f, s, F1[0] - 0.14, w + 0.3, 0.14, 0.16, C.white, 0); slab(t, F.f, s, F2[0] - 0.5, w + 0.34, 0.5, 0.09, C.white, 0);
  for (const g of [-1, 1]) { slab(t, F.f, s + g * (w / 2 + 0.12), F2[0], 0.22, F2[1] - F2[0] - 0.1, 0.1, C.white, 0); slab(t, F.f, s + g * (w / 2 + 0.16), 12.0, 0.34, 0.3, 0.14, C.white, 0); }
  archBand(t, F, s, F2[1] - 0.22, w + 0.46, 0.24, C.white, 0.42, 0.14); slab(t, F.f, s, F2[1] + 0.02, 0.3, 0.5, 0.22, C.white, 0);
}
/** Everything that runs round the brick storeys: string courses, the frieze with garlands and the dentilled cornice. */
function crown(t: BuildingTools, F: FR, over = 0, garlands: number[] = []) {
  longBand(t, F, 0, F.len, 6.2, 6.42, 0.1, C.white); longBand(t, F, 0, F.len, 9.6, 9.82, 0.16, C.white); longBand(t, F, 0, F.len, 10.3, 10.46, 0.08, C.white); longBand(t, F, 0, F.len, 12.0, 12.22, 0.05, C.white);
  eaves(t, F, 13.85, EAVES, 0.62, C.white, over); const n = Math.round(F.len / 0.3); for (let k = 0; k < n; k++) slab(t, F.f, (k + 0.5) * F.len / n, 14.88, 0.15, 0.17, 0.36, C.white, 0);
  for (const s of garlands) for (const [x, y, r] of [[-0.6, 14.42, 0.15], [-0.3, 14.3, 0.14], [0, 14.25, 0.17], [0.3, 14.3, 0.14], [0.6, 14.42, 0.15]]) lump(t, F, s + x, y, r, r * 0.9, 0.12, C.white, 0.06);
}
const strip = (t: BuildingTools, F: FR, s: number, w = 0.55) => { rusticated(t, F, s, w, [6.45, 9.6], 0.36, 0.12, C.white); slab(t, F.f, s, 9.82, w + 0.08, 0.5, 0.16, C.white, 0); slab(t, F.f, s, 10.46, w * 0.8, 2.9, 0.13, C.white, 0); slab(t, F.f, s, 13.3, w + 0.1, 0.5, 0.24, C.white, 0); };

export function buildWeteringschans79(b: BuildingTools) {
  const raw = source as unknown as RowSource & {corners: Record<'a' | 'c', P2>}, {P} = quayRow({...raw, nativeRings: []}, raw.corners.a, raw.corners.c), at2 = (p: V2) => P(p[0], p[1]);
  // the round corner is three facets that each turn the wall by the same angle
  const T1: V2 = [-0.98, -1.73], T2: V2 = [1.05, 0], dir = Math.atan2(1.73, 0.28), step = dir / 4, L = 0.925;
  const arc: V2[] = [T1]; for (let k = 1; k <= 2; k++) { const a = dir - k * step, p = arc[k - 1]; arc.push([p[0] + L * Math.cos(a), p[1] + L * Math.sin(a)]); } arc.push(T2);
  const main = [...arc, [11, 0], [10.98, -7.15], [-1.86, -6.94]].map(p => at2(p as V2)), mid = [[11.02, 0], [13.55, 0], [13.75, -7.05], [11.0, -7.15]].map(p => at2(p as V2)), lowPts: V2[] = [[13.57, 0], [17.4, 0], [18.55, -0.38], [19.15, -1.35], [19.6, -6.83], [13.77, -7.05]], low = lowPts.map(at2);
  const facets = [0, 1, 2].map(k => line(at2(arc[k]), at2(arc[k + 1]))), side = line(at2([-1.86, -6.94]), at2(T1)), street = line(at2(T2), at2([11, 0])), wing = line(mid[0], mid[1]), shop = line(low[0], low[1]), bend = [line(low[1], low[2]), line(low[2], low[3])], back = line(low[4], low[5]);
  const x = T2[0], cols = [2.25, 5.5, 8.8].map(s => s - x), c = cols[1];
  const fronts: Front[] = facets.map((G, k) => front(`wt${k}`, G, [[SHOP, C.shop], [99, C.brick]], [...(k === 1 ? upper(G.L / 2, 0.76) : [F1, F2].map(y => at(k ? 0.2 : G.L - 0.2, 0.26, y, SASH(1, 4)))), glass(k ? 0.05 : 0.22, G.L - (k === 2 ? 0.22 : 0.05))], (t, F) => {
    shopFloor(t, F); crown(t, F, 0.02); const m = F.len / 2; slab(t, F.f, m, F2[1] + 0.02, F.len, 0.4, 0.16, C.white, 0); slab(t, F.f, m, F1[1] + 0.02, F.len, 0.2, 0.12, C.white, 0); slab(t, F.f, m, 10.0, F.len, 0.3, 0.24, C.white, 0);
    // the lantern on the corner: posts, lights, a dentilled ledge and a low dome
    slab(t, F.f, m, EAVES, F.len, 1.75, 0.3, C.white, -0.34); slab(t, F.f, m, 17.1, F.len, 1.75, 0.2, C.lit, -0.4); for (const s of [0.09, F.len - 0.09]) slab(t, F.f, s, 17.1, 0.2, 1.75, 0.3, C.white, -0.32);
    slab(t, F.f, m, 18.85, F.len + 0.04, 0.4, 0.4, C.white, -0.38); slab(t, F.f, m, 19.25, F.len + 0.2, 0.2, 0.62, C.white, -0.38);
  }));
  const tip = at2([0.75, -1.35]);
  fronts.push(front('wts', side, [[SHOP, C.shop], [99, C.brick]], [...upper(1.3), ...upper(3.55), at(1.15, 0.72, [0.42, 2.75], {depth: 0.35, back: C.dark, frame: C.frame, cols: 1, rows: 1}), at(1.15, 0.9, [3.3, 4.05], {depth: 0.15, back: C.dark, frame: C.frame, cols: 5, rows: 1}), glass(2.35, 4.45)], (t, F) => { shopFloor(t, F, 1.75); longBand(t, F, 0, 1.75, 0, 0.42, 0.09, C.foot); longBand(t, F, 0, 1.75, SHOP - 0.12, SHOP, 0.2, C.shop); crown(t, F, 0, [1.3, 3.5]); for (const s of [1.3, 3.55]) hoods(t, F, s); strip(t, F, F.len - 0.25, 0.42); }));
  fronts.push(front('wtf', street, [[SHOP, C.shop], [99, C.brick]], [...cols.flatMap(s => upper(s)), glass(0.05, 2.35), glass(7.5 - x, 10.25 - x), at(c, 1.6, [0.3, 2.65], {depth: 0.6, back: C.dark, frame: C.frame, cols: 2, rows: 1, sill: false})], (t, F) => {
    shopFloor(t, F, 0, c - 1.25); shopFloor(t, F, c + 1.25, F.len); crown(t, F, 0.1, [cols[0], cols[2]]); for (const s of cols) hoods(t, F, s); for (const s of [c - 1.35, c + 1.35, F.len - 0.3]) strip(t, F, s);
    // the doorcase with its two heads, then the bent pediment that breaks the cornice
    slab(t, F.f, c, 3.3, 2.3, 2.75, 0.24, C.shop, 0); poly(t, F.f, c, 2.75, [[-0.95, 0], [0.95, 0], [1.15, 0.55], [-1.15, 0.55]], 0.24, C.shop, 0); for (const g of [-1, 1]) { slab(t, F.f, c + g * 1.08, 0, 0.3, 2.75, 0.14, C.shop, 0); slab(t, F.f, c + g * 0.36, 4.9, 0.27, 0.45, 0.4, C.shop, 0); slab(t, F.f, c + g * 0.36, 3.75, 0.16, 0.8, 0.27, C.dark, 0); }
    slab(t, F.f, c, 0, 1.9, 0.28, 0.35, C.foot, 0); slab(t, F.f, c, 9.2, 1.5, 0.34, 0.2, C.white, 0); slab(t, F.f, c, 9.54, 1.9, 0.2, 0.36, C.white, 0);
    poly(t, F.f, c, EAVES - 0.1, Array.from({length: 11}, (_, k): V2 => [1.7 * Math.cos(k * Math.PI / 10), 0.85 * Math.sin(k * Math.PI / 10)]), 0.4, C.white, 0); archBand(t, F, c, EAVES - 0.08, 3.7, 0.92, C.white, 0.2, 0.75);
    // the zinc attic with its long lights
    for (const s of [cols[0] + 0.3, cols[2] - 0.2]) { slab(t, F.f, s, EAVES + 0.3, 2.5, 1.25, 0.5, C.zinc, -1.0); facePanel(t, F.f, s, EAVES + 0.45, 2.2, 0.85, C.dark, -0.48); for (const g of [-0.55, 0, 0.55]) slab(t, F.f, s + g, EAVES + 0.45, 0.06, 0.85, 0.05, C.white, -0.48); }
    slab(t, F.f, F.len - 0.12, EAVES, 0.24, 2.05, 6.6, C.white, -6.7);
  }));
  fronts.push(front('wtw', wing, [[SHOP - 0.2, C.shop], [99, C.brick]], [at(1.5, 1.15, [6.6, 9.2], SASH(4, 4)), glass(0.7, 2.25, [1.05, 2.85])], (t, F) => { shopFloor(t, F, 0, F.len, SHOP - 0.2); for (const y of [9.7, 10.35]) longBand(t, F, 0, F.len, y, y + 0.18, 0.12, C.white); longBand(t, F, 0, F.len, 6.3, 6.45, 0.07, C.white); slab(t, F.f, 1.5, 9.2, 1.4, 0.24, 0.08, C.white, 0); }));
  fronts.push(front('wtl', shop, [[SHOP - 0.2, C.shop], [99, C.brick]], [glass(0.25, 1.45, [1.05, 2.85]), glass(1.85, 3.6, [0.3, 2.85])], (t, F) => { shopFloor(t, F, 0, F.len, SHOP - 0.2); slab(t, F.f, 0.0, 0.42, 0.1, SHOP - 0.95, 0.03, C.shop, 0); slab(t, F.f, 0.0, SHOP - 0.2, 0.1, 6.5 - SHOP + 0.2, 0.03, C.brick, 0); /* covers the joint with the taller part */ longBand(t, F, 0, F.len, 6.4, 6.52, 0.08, C.white); }));
  bend.forEach((G, k) => fronts.push(front(`wtb${k}`, G, [[4.3, C.shop], [99, C.brick]], [glass(k ? 0.03 : 0.3, G.L - (k ? 0.12 : 0.03), [1.05, 2.85])], (t, F) => { longBand(t, F, 0, F.len, 0, 0.42, 0.09, C.foot); longBand(t, F, 0, F.len, 4.12, 4.3, 0.18, C.shop); longBand(t, F, 0, F.len, 6.4, 6.52, 0.08, C.white); })));
  fronts.push(front('wtr', back, [[3.4, C.dark], [99, C.brick]], [glass(0.4, 1.8, [0.5, 3.1]), glass(2.1, 3.5, [0.5, 3.1]), glass(3.8, 5.3, [0.3, 3.1])], (t, F) => { slab(t, F.f, F.len / 2, 3.4, F.len - 0.1, 1.15, 0.16, C.dark, 0); }));
  const n = main.length, inset = main.map((_, k) => (k < 4 || k === n - 1 ? 0.5 : 0));
  raiseBoxes(b, raw, joinShells(hippedPrism(main, EAVES, 17.2, inset), prisms([{ring: mid, y: 10.7}, {ring: low, y: 6.52}])), fronts, {wall: C.brick, roof: C.zinc, ledge: C.white, frame: C.frame, walls: [C.white, C.brick, C.brick]});
  // the dome of the lantern and the closed wall behind it
  const dome = facets.map(G => { const rel = (p: P2): V2 => [(p[0] - G.A[0]) * G.U[0] + (p[1] - G.A[1]) * G.U[1], (p[0] - G.A[0]) * G.N[0] + (p[1] - G.A[1]) * G.N[1]], q = rel(tip), f = {origin: G.A, tangent: G.U, n: G.N}; return {f, pts: [[-0.05, 19.45, 0.2], [G.L + 0.05, 19.45, 0.2], [q[0], 20.35, q[1]]] as [number, number, number][]}; });
  for (const d of dome) addPolys(b, d.f, [{pts: d.pts}], C.zinc);
  const rear = line(at2([1.05, -0.45]), at2([-0.6, -1.75])); slab(b, {origin: rear.A, tangent: rear.U, n: rear.N}, rear.L / 2, EAVES + 0.5, rear.L, 3.6, 0.15, C.zinc, 0);
}
