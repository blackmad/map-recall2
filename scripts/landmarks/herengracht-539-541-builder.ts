import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line} from './canal-monument-row-kit';
import {balustradeRun, cartouche, festoon, lumps, stoop, urn} from './canal-front-kit';
import {archMouth, canalRow, cantedBalcony, cutOutline, lidDormer, onOnePlane, paneKinds, photoGrid, puiPosts, stretch, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-539-541-footprints.json';

/**
 * Herengracht 539 and 541, one outline on the map. Left a palace of grey sandstone: tall windows of small panes, a door under a fanlight between carved
 * consoles, a bowed balcony over it, brackets and small lights under the cornice, and on the attic a pierced balustrade, the arms between two figures and
 * urns. Right a wide brick house, six bays in white frames under a white lijst with two arched dormers. Places and heights off the boat of 22 January 2021
 * (TMX7316010203-001975_pano_0000_000597), raised 0.55 m to the pavement.
 */
const C = {sand: 'sandstone', trim: 'concrete', brick: 'brick', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), S = {edge: 0.12, bar: 0.04};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };
const tag = 'w02-193', g = photoGrid(0, 0.55), R = source.nativeRings, CUT = 14.55;

export function buildHerengracht539541(_w: number, _d: number, b: BuildingTools) {
  const A = line(R[0][3] as P2, R[0][13] as P2), houses: CanalHouse[] = [];
  { // ---- 539: the sandstone palace
    const F = stretch(A, 0, CUT), L = F.L, m = 7.3, c = [2.55, 11.95], w = 1.95, y: [number, number, number] = [g.y(13.15), g.y(14.35), g.y(14.9)], top = g.y(15.95), P = g.y(2.35);
    houses.push({k: 0, tag, at: F, wall: C.sand, pui: [P, C.trim],
      wins: [...cells(c, w, [g.p(2.85, 6.75), g.p(8.25, 11.8)], SASH(6, 8, S)), at(m, 1.7, g.p(7.98, 11.7), SASH(5, 8, S)), at(m, 1.7, [2.72, 5.5], DOOR()), ...cells([1.7, 12.0], 1.55, [[0.5, 2.05]], SASH(4, 3, S)), at(m, 1.6, [0.1, 2.35], DOOR())],
      shell: {ridge: 16.6, eaves: y[2] - 0.05, run: 2.4, depth: 12}, cornice: {y, proj: 0.7, colour: C.trim, consoles: [0.45, 4.75, 9.8, L - 0.45]},
      extra: (t, f) => {
        for (const s of [0.45, L - 0.47]) for (let v = P + 0.05; v < y[0] - 0.3; v += 0.52) slab(t, f.f, s, v, 0.88, 0.44, 0.08, C.sand, 0);
        for (const s of [2.05, 3.1, 6.72, 7.88, 11.45, 12.5]) faceWindow(t, f, s, g.y(13.42), 0.62, 0.58, 0.05, {frame: C.stone, dark: C.glass}); for (const s of [2.05, 3.1, 6.72, 7.88, 11.45, 12.5]) slab(t, f.f, s, g.y(13.42) + 0.12, 0.04, 0.56, 0.03, C.stone, 0.15);
        sills(t, f, c, w, [2.85, 8.25], C.trim);
        // the attic
        for (const s of [0.5, 4.55, 10.05, L - 0.52]) { slab(t, f.f, s, y[2], 0.95, top - y[2], 0.42, C.trim, -0.45); slab(t, f.f, s, top, 1.08, 0.13, 0.54, C.trim, -0.51); }
        for (const [s0, s1] of [[1.0, 4.05], [10.55, L - 1.02]]) balustradeRun(t, f.f, s0, s1, y[2], {h: top - y[2] + 0.05, col: C.trim, out: -0.4, depth: 0.28, pitch: 0.3, post: 0.06});
        slab(t, f.f, m, y[2], 4.5, top - y[2] + 0.05, 0.4, C.trim, -0.45); poly(t, f.f, m, top + 0.05, [[1.75, 0], [1.5, 0.3], [1.0, 0.45], [0.75, 0.95], [-0.75, 0.95], [-1.0, 0.45], [-1.5, 0.3], [-1.75, 0]], 0.36, C.trim, -0.42);
        cartouche(t, f.f, m, top + 0.05, 0.95, 1.25, C.trim, -0.06, C.sand); for (const e of [-1, 1]) lumps(t, f.f, m + e * 1.0, top - 0.1, -0.05, [[0, 0, 0.3, 1, 1.1, 0.45], [e * 0.5, -0.1, 0.22, 1.5, 0.8, 0.5]], C.trim); urn(t, f.f, m, top + 0.98, 1.05, C.trim, -0.55, true);
        for (const e of [-1, 1]) lumps(t, f.f, m + e * 1.95, top + 0.05, -0.55, [[0, 0.3, 0.34, 1.25, 0.95, 0.9], [-e * 0.1, 0.72, 0.25, 0.95, 1.25, 0.9], [-e * 0.15, 1.12, 0.14, 1, 1.15, 1], [e * 0.38, 0.22, 0.2, 1.6, 0.8, 0.9]], C.trim); for (const s of [0.5, L - 0.52]) lumps(t, f.f, s, top + 0.28, -0.5, [[0, 0, 0.32, 1.35, 0.6, 0.9]], C.trim);
        // the door case, the fanlight, the balcony on its consoles
        const sp = 5.72; slab(t, f.f, m, 5.5, 2.0, 0.2, 0.2, C.trim, 0); archMouth(t, f, m, sp, sp + 0.42, 0.88, {ring: C.trim, dark: C.dark}, {band: 0.24, out: 0.16}); for (let k = 1; k < 5; k++) { const a = Math.PI * k / 5; poly(t, f.f, m, sp + 0.42, [[-0.02 * Math.sin(a), 0.02 * Math.cos(a)], [0.02 * Math.sin(a), -0.02 * Math.cos(a)], [0.86 * Math.cos(a) + 0.02 * Math.sin(a), 0.86 * Math.sin(a) - 0.02 * Math.cos(a)], [0.86 * Math.cos(a) - 0.02 * Math.sin(a), 0.86 * Math.sin(a) + 0.02 * Math.cos(a)]], 0.04, C.trim, 0.04); }
        puiPosts(t, f, [[m - 1.22, 0.42], [m + 1.22, 0.42]], 2.6, 5.5, C.trim, 0.2); for (const e of [-1, 1]) { slab(t, f.f, m + e * 1.38, 5.7, 0.4, 1.9, 0.3, C.trim, 0); lumps(t, f.f, m + e * 1.38, 7.1, 0.3, [[0, 0, 0.26, 0.9, 1.4, 1], [0, -0.7, 0.18, 0.9, 1.6, 0.8]], C.trim); }
        cantedBalcony(t, f, m, 3.3, g.y(7.75), 0.95, {slab: C.trim, rail: C.stone}, {foot: 0.3, h: 0.85, bars: 14});
        for (const e of [-1, 1]) slab(t, f.f, m + e * 1.0, g.y(7.98), 0.26, 3.75, 0.1, C.trim, 0); slab(t, f.f, m, g.y(11.8), 2.6, 0.5, 0.12, C.trim, 0); festoon(t, f.f, m - 0.8, m + 0.8, g.y(12.22), 0.16, C.sand, 0.12, 6); slab(t, f.f, m, g.y(12.35), 3.2, 0.16, 0.3, C.trim, 0); slab(t, f.f, m, g.y(12.51), 3.5, 0.13, 0.46, C.trim, 0);
        longBand(t, f, 0, m - 2.0, P, P + 0.12, 0.12, C.trim); longBand(t, f, m + 2.0, L, P, P + 0.12, 0.12, C.trim); slab(t, f.f, 9.6, 4.9, 0.24, 0.36, 0.05, C.dark, 0);
        stoop(t, f.f, {t0: m - 1.8, t1: m + 1.8, top: 2.62, depth: 1.35, flights: [{t: m - 1.8, dir: -1, n: 7}, {t: m + 1.8, dir: 1, n: 8}], stone: C.trim, rail: C.iron});
      }});
  }
  { // ---- 541: six bays of brick
    const F = stretch(A, CUT, A.L), L = F.L, c = [1.55, 4.0, 6.42, 8.9, 11.38, 13.85], w = 1.4, D = 3, o = c.filter((_, i) => i !== D), y: [number, number, number] = [g.y(13.45), g.y(14.15), g.y(14.45)], P = g.y(2.0), T = g.y(15.3);
    houses.push({k: 1, tag, at: F, wall: C.brick, pui: [P, C.trim],
      wins: [...cells(o, w, [g.p(2.75, 5.7)], SASH(4, 6, S)), ...cells(c, w, [g.p(7.15, 9.5)], SASH(4, 5, S)), ...cells(c, w, [g.p(10.8, 12.85)], SASH(4, 4, S)), at(c[D], 1.4, [2.5, 5.05], DOOR()), at(c[D], 1.4, [5.35, 6.2], SASH(3, 1, {frame: C.stone, edge: 0.08})), ...cells([c[0], c[1], c[4], c[5]], 1.3, [[0.55, 1.95]], SASH(4, 3, S)), at(c[D], 1.3, [0.1, 2.05], DOOR())],
      shell: {ridge: 18.0, eaves: y[2] - 0.05, run: 3.6, depth: 11.4}, cornice: {y, proj: 0.4},
      extra: (t, f) => {
        for (const v of [2.75, 7.15, 10.8]) sills(t, f, v === 2.75 ? o : c, w, [v], C.stone); for (const [a, z] of [[5.7, 0], [9.5, 1], [12.85, 1]]) for (const s of z ? c : o) slab(t, f.f, s, g.y(a), w + 0.1, 0.1, 0.09, C.stone, 0);
        for (const [a, z] of [[0, 3.35], [4.95, 10.85], [12.45, L]]) { longBand(t, f, a, z, y[2], T - 0.14, 0.1, C.stone); longBand(t, f, a, z, T - 0.14, T, 0.26, C.stone); } for (const [s0, s1] of [[0.95, 2.35], [6.2, 9.7], [13.1, 14.6]]) for (let s = s0; s <= s1; s += 0.24) slab(t, f.f, s, y[2] + 0.14, 0.12, T - y[2] - 0.36, 0.06, C.stone, 0.1);
        for (const s of [4.15, 11.65]) lidDormer(t, f, s, y[2] + 0.12, 1.5, 2.35, {stone: C.stone, fill: C.glass, dark: C.dark}, {out: -0.1, back: 2.4, rise: 0.5, foot: 0.55, bars: [4, 5], beam: 0.8}); for (const s of [2.75, 5.55, 10.25, 13.05]) urn(t, f.f, s, T, 0.42, C.stone, 0);
        slab(t, f.f, c[D], 5.05, 1.6, 0.3, 0.12, C.stone, 0); slab(t, f.f, c[D] + 1.35, 5.2, 0.3, 0.65, 0.3, C.iron, 0.2); longBand(t, f, 0, 7.9, P, P + 0.1, 0.1, C.trim); longBand(t, f, 9.95, L, P, P + 0.1, 0.1, C.trim);
        stoop(t, f.f, {t0: 7.95, t1: 9.9, top: 2.4, depth: 1.2, flights: [{t: 9.9, dir: 1, n: 8}], stone: C.trim, rail: C.iron});
      }});
  }
  canalRow(b, cutOutline(onOnePlane(source as unknown as RowSource, [{k: 0, at: A}]), 0, A, [CUT]), houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
