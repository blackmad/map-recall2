import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, line} from './canal-monument-row-kit';
import {lumps, stoop} from './canal-front-kit';
import {archMouth, canalRow, paneKinds, type CanalHouse, type RowSource} from './canal-house';
import source from './singel-512-514-footprints.json';

/**
 * Singel 514 and 512 behind the flower market, seen from the canal left to right: a tall black house whose white lijst opens round an arched loft light
 * under a shell, and a red-brown house of two bays under twin white arches with a glazed white gallery for a top storey. Places and heights off the car
 * across the water of 8 March 2021 (TMX7316010203-002033_pano_0001_000105); ground floors, hidden by the stalls from there, off the street cars of
 * January 2019 and December 2021.
 */
const C = {black: 'bronze', brown: 'brick', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', wood: 'red', zinc: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.06};
type P2 = [number, number];
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w02-13', arc = (q: number, n = 14): P2[] => Array.from({length: n + 1}, (_, i): P2 => [q * Math.cos(Math.PI * i / n), q * Math.sin(Math.PI * i / n)]);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, y - 0.13, w + 0.16, 0.12, 0.12, col, 0); };
const chimney = (t: BuildingTools, f: FR, s: number, y: number, h: number, out: number) => { slab(t, f.f, s, y, 1.0, h, 0.8, C.brown, out); slab(t, f.f, s, y + h, 1.1, 0.1, 0.9, C.hard, out - 0.05); for (const e of [-0.25, 0.25]) slab(t, f.f, s + e, y + h + 0.1, 0.2, 0.3, 0.2, C.brown, out + 0.3); };

/** The middle of 512 stands 0.2 m forward on the map; its windows, bands and gallery run straight through on the photo, so the wall is drawn in one plane. */
const flatFront = (src: RowSource): RowSource => {
  const [ax, az, bx, bz] = [0.772, -10.504, -9.658, -13.255], l = Math.hypot(bx - ax, bz - az), u = [(bx - ax) / l, (bz - az) / l];
  const fix = (x: number, z: number): P2 => { const s = (x - ax) * u[0] + (z - az) * u[1], out = (x - ax) * -u[1] + (z - az) * u[0]; return s > 0.05 && s < l - 0.05 && Math.abs(out) < 0.45 ? [ax + u[0] * s, az + u[1] * s] : [x, z]; };
  return {...src, nativeRings: src.nativeRings.map((r, k) => k === 1 ? r.map(([x, z]) => fix(x, z)) : r), surfaces: src.surfaces.map((q, i) => src.surfacePand[i] === 1 ? {...q, rings: q.rings.map(r => r.map(([x, y, z]) => { const [a, c] = fix(x, z); return [a, y, c]; }))} : q)};
};

export function buildSingel512514(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 514
    const L = 5.49, c = [1.05, 2.8, 4.5], m = c[1], w = 1.3, E = {edge: 0.1}, S = [c[0], c[2]];
    houses.push({k: 0, tag, at: line([6.157, -9.428], [0.772, -10.504]), wall: C.black, pui: [2.95, C.hard],
      wins: [...cells(c, w, [[7.4, 9.95], [11.05, 13.3]], SASH(2, 2, E)), ...cells(S, w, [[14.2, 15.95], [16.9, 18.25]], SASH(2, 1, E)), at(m, 1.32, [13.95, 15.95], SASH(2, 1, E)), at(m, 1.32, [16.75, 18.3], {...DOOR(), cols: 1, edge: 0.12}), at(1.0, 1.08, [1.3, 3.35], DOOR()), at(1.0, 1.08, [4.0, 5.9], SASH(3, 1, E)), ...cells([c[1], c[2]], 1.22, [[3.2, 5.7]], SASH(2, 2, DF)), retailBay(3.72, 2.84, [0.2, 2.45], {signs: {main: {y0: 2.64, y1: 2.96, outM: 0.19}}})],
      shell: {ridge: 20.6, eaves: 19.95, run: 3.5, depth: 22}, cornice: {y: [18.7, 19.65, 20.08], proj: 0.5},
      extra: (t, f) => {
        const y = 19.12, r = 0.62; poly(t, f.f, m, y, [[1.05, -0.4], [1.05, 0.55], ...arc(1.05).slice(1, -1).map(([x, v]): P2 => [x, v * 0.95 + 0.55]), [-1.05, 0.55], [-1.05, -0.4]], 0.62, C.stone, 0);
        poly(t, f.f, m, y + 0.35, [[r, -0.42], ...arc(r), [-r, -0.42]], 0.05, C.dark, 0.62); poly(t, f.f, m, y + 0.35, [...arc(r + 0.14), ...arc(r).reverse()], 0.12, C.stone, 0.62); for (const e of [-1, 1]) slab(t, f.f, m + e * (r + 0.07), y - 0.07, 0.14, 0.42, 0.12, C.stone, 0.62);
        poly(t, f.f, m, y + 0.38, [...arc(1.24), ...arc(1.06).reverse()], 0.8, C.stone, 0); for (const e of [-1, 1]) poly(t, f.f, m, 20.08, e > 0 ? [[1.1, 0], [1.75, 0], [1.45, 0.1], [1.1, 0.3]] : [[-1.1, 0], [-1.1, 0.3], [-1.45, 0.1], [-1.75, 0]], 0.5, C.stone, 0);
        poly(t, f.f, m, 20.62, [[0.62, 0], ...arc(0.62, 10).map(([x, v]): P2 => [x, v * 1.1 + 0.05]), [-0.62, 0]], 0.3, C.stone, 0.3); for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) lumps(t, f.f, m + 0.34 * Math.sin(a), 20.75 + 0.3 * Math.cos(a), 0.58, [[0, 0, 0.1, 0.8, 2.2, 0.7]], C.stone);
        for (const s of [0.25, L - 0.25]) { slab(t, f.f, s, 18.84, 0.4, 0.8, 0.14, C.stone, 0.06); lumps(t, f.f, s, 19.05, 0.2, [[0, 0, 0.14, 1, 1.8, 0.6]], C.stone); } drawHoistBeam(t, f, m, 18.62, {c: C.stone, hookC: C.dark, reach: 1.1, out: 0.1, hook: {}});
        sills(t, f, c, w, [7.4, 11.05], C.stone); sills(t, f, S, w, [14.2, 16.9], C.stone); sills(t, f, [m], 1.36, [13.95, 16.75], C.stone); longBand(t, f, 1.95, L, 2.62, 2.98, 0.18, C.hard);
        for (const e of [-1, 1]) slab(t, f.f, 1.0 + e * 0.65, 1.25, 0.2, 4.85, 0.12, C.stone, 0); slab(t, f.f, 1.0, 3.38, 1.1, 0.58, 0.1, C.stone, 0); slab(t, f.f, 1.0, 5.94, 1.5, 0.2, 0.18, C.stone, 0); stoop(t, f.f, {t0: 0.15, t1: 1.8, top: 1.2, depth: 1.0, flights: [{t: 0.15, dir: -1, n: 5}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 512: the glazed gallery is the white top of the wall; the brick below it is the "pui"
    const L = 10.76, c = [1.68, 4.42, 6.15, 8.98], M = 5.28, B = {edge: 0.07}, big = [1.22, 2.62, 8.0, 9.4], small = [3.95, 4.72, 5.78, 6.55], G = 13.62, d = 0.98;
    houses.push({k: 1, tag, at: line([0.772, -10.504], [-9.658, -13.255]), wall: C.stone, pui: [G - 0.05, C.brown],
      wins: [...cells([c[0], c[3]], 1.22, [[5.9, 8.25]], SASH(2, 2, B)), ...cells([c[1], c[2]], 1.3, [[5.9, 8.9]], SASH(2, 3, B), 0.65), ...cells(c, 1.24, [[10.15, 12.2]], SASH(2, 2, B)), ...cells(big, 1.28, [[13.75, 16.0]], SASH(3, 1, {edge: 0.07, bar: 0.05}), 0.4), ...cells(small, 0.64, [[13.75, 16.0]], SASH(2, 1, {edge: 0.06, bar: 0.04}), 0.3), ...cells([1.68, 8.98], 1.08, [[2.15, 3.75]], SASH(1, 2, DF)), at(M, 0.92, [0.75, 2.92], {...DOOR(), back: C.wood}), ...cells([M - 0.72, M + 0.72], 0.28, [[0.95, 2.92]], SASH(1, 1, DF)), at(M, 1.75, [3.04, 4.05], SASH(4, 2, DF), {head: {spring: 3.45, segmental: true}}), ...cells([1.68, 8.98], 1.25, [[0.35, 1.25]], SASH(6, 1, DF)), at(7.0, 0.8, [0.75, 1.25], SASH(3, 1, DF))],
      shell: {ridge: 17.9, eaves: 16.45, run: 3.2, depth: 23.2}, cornice: {y: [16.08, 16.2, 16.52], proj: 0.45},
      extra: (t, f) => {
        for (const s of [0.28, 3.42, 5.25, 7.12, L - 0.3]) { slab(t, f.f, s, G, 0.36, 2.46, 0.14, C.stone, 0); slab(t, f.f, s, G + 2.1, 0.46, 0.14, 0.2, C.stone, 0); } longBand(t, f, 0, L, 13.02, 13.24, 0.14, C.stone); longBand(t, f, 0, L, 13.24, 13.44, 0.34, C.stone); longBand(t, f, 0, L, 13.44, G, 0.55, C.stone); for (const s of [0.2, L - 0.2]) { slab(t, f.f, s, 12.55, 0.34, 0.5, 0.4, C.stone, 0); lumps(t, f.f, s, 12.5, 0.2, [[0, 0, 0.14, 1, 1.2, 1]], C.stone); }
        for (const [s, l] of [[2.7, 3.9], [7.6, 3.9]]) slab(t, f.f, s - 0.02, 17.05, l, 0.06, 0.08, C.dark, -1.1); chimney(t, f, 1.25, 16.7, 2.6, -2.6); chimney(t, f, 9.35, 16.7, 2.0, -2.6);
        longBand(t, f, 0.3, L - 0.3, 9.2, 9.48, 0.1, C.stone); longBand(t, f, 0.3, L - 0.3, 9.92, 10.06, 0.12, C.stone); longBand(t, f, 2.9, 7.65, 9.8, 10.08, 0.22, C.stone); longBand(t, f, 3.0, 7.55, 12.72, 12.86, 0.14, C.stone);
        for (const s of [c[1], c[2]]) poly(t, f.f, s, 8.25, [...arc(0.88), ...arc(0.67).reverse()], 0.12, C.stone, 0); for (const s of [3.32, M, 7.25]) { const u = s === M ? 0.24 : 0.32; slab(t, f.f, s, 5.75, u, s === M ? 2.4 : 3.45, 0.14, C.stone, 0); slab(t, f.f, s, 8.12, u + 0.14, 0.18, 0.2, C.stone, 0); slab(t, f.f, s, 5.7, u + 0.2, 0.2, 0.22, C.stone, 0); } for (const s of [c[1], c[2]]) slab(t, f.f, s, 9.02, 0.18, 0.18, 0.2, C.stone, 0);
        for (const s of [c[0], c[3]]) { poly(t, f.f, s, 8.28, [...arc(0.76), ...arc(0.61).reverse()], 0.04, C.hard, 0); slab(t, f.f, s, 8.92, 0.18, 0.28, 0.1, C.stone, 0); } for (const s of c) { slab(t, f.f, s, 5.2, 1.28, 0.46, 0.06, C.stone, 0); slab(t, f.f, s, 5.74, 1.42, 0.13, 0.14, C.stone, 0); }
        for (const s of [3.3, 7.27]) { for (const y of [10.2, 10.75, 11.3, 11.85]) slab(t, f.f, s, y, 0.26, 0.15, 0.06, C.stone, 0); slab(t, f.f, s, 12.4, 0.36, 0.3, 0.1, C.stone, 0); } slab(t, f.f, M, 12.4, 0.3, 0.3, 0.1, C.stone, 0); lumps(t, f.f, M, 11.25, 0.03, [[0, 0, 0.14, 1, 1, 0.4]], C.stone); for (const s of [0.16, L - 0.16]) for (let k = 0; k < 14; k++) slab(t, f.f, s, 4.75 + k * 0.56, 0.3, 0.26, 0.05, C.brown, 0);
        longBand(t, f, 0, 3.95, 4.42, 4.6, 0.12, C.hard); longBand(t, f, 6.6, L, 4.42, 4.6, 0.12, C.hard); longBand(t, f, 0, 3.95, 4.6, 4.72, 0.24, C.hard); longBand(t, f, 6.6, L, 4.6, 4.72, 0.24, C.hard); const hood = (q: number, h: number): P2[] => Array.from({length: 13}, (_, i): P2 => [q * Math.cos(Math.PI * i / 12), h * Math.sin(Math.PI * i / 12)]); poly(t, f.f, M, 4.42, [...hood(1.36, 0.72), ...hood(1.2, 0.5).reverse()], 0.42, C.hard, 0);
        poly(t, f.f, M, 3.45, [...hood(d + 0.2, 0.86), ...hood(0.86, 0.56).reverse()], 0.14, C.stone, 0); for (const e of [-1, 1]) { slab(t, f.f, M + e * (d + 0.06), 0.7, 0.28, 2.75, 0.14, C.stone, 0); slab(t, f.f, M + e * 0.52, 0.7, 0.1, 2.3, 0.08, C.stone, 0); } sills(t, f, [1.68, 8.98], 1.1, [2.15], C.hard); for (const s of [3.3, 7.25]) slab(t, f.f, s, 1.9, 0.9, 2.1, 0.05, C.hard, 0); longBand(t, f, 0, 4.0, 1.42, 1.56, 0.08, C.hard); longBand(t, f, 6.55, L, 1.42, 1.56, 0.08, C.hard);
        for (const s of [0.32, L - 0.32]) { slab(t, f.f, s, 0.05, 0.6, 4.2, 0.12, C.hard, 0); slab(t, f.f, s, 4.0, 0.7, 0.3, 0.2, C.hard, 0); } slab(t, f.f, M, 0.02, 2.5, 0.34, 0.9, C.hard, 0); slab(t, f.f, M, 0.36, 2.3, 0.34, 0.5, C.hard, 0);
      }});
  }
  canalRow(b, flatFront(source as unknown as RowSource), houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.zinc});
}
