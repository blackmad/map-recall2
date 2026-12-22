import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {crest, volute} from './canal-gables';
import {lumps, stoop} from './canal-front-kit';
import {anchors, canalRow, photoGrid, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-202-206-footprints.json';

/**
 * Keizersgracht 206 down to 202, seen from the canal left to right: a dark brown house under a white lijst with lying lights, a white plastered
 * house of five floors under a dark band, and a white house whose lijst swells into an arched head over a black hoist light. Places and heights
 * off the boat of 22 January 2021 (TMX7316010203-001975_pano_0000_000218, 000219), raised 0.35 m to the pavement; doors, basements and stoops
 * off the street cars of 2021 and 2023, the roofs off the picture over the canal of 15 December 2022 (002865_pano_0022_000077).
 */
const C = {brown: 'brick', white: 'pink', blue: 'bronze', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), E = {edge: 0.1}, DF = {frame: C.dark, edge: 0.07};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-94', g = photoGrid(0, 0.35);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.16, 0.12, 0.12, col, 0); };
const arc = (q: number, h: number, n = 12) => Array.from({length: n + 1}, (_, i): [number, number] => [q * Math.cos(Math.PI * i / n), h * Math.sin(Math.PI * i / n)]);

export function buildKeizersgracht202206(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 206: dark brown brick, white frames, oval bars in the lijst's three lying lights, a hipped tile roof
    const c = [1.18, 3.02, 4.88], L = 6.12, w = 1.3;
    houses.push({k: 0, tag, at: line([14.29, 4.99], [14.76, -1.11]), wall: C.brown, pui: [1.2, C.hard],
      wins: [...cells(c, w, [g.p(4.75, 6.85), g.p(7.6, 9.5), g.p(10.1, 11.95)], SASH(2, 2, E)), ...cells(c.slice(1), w, [[1.4, 4.2]], SASH(2, 3, E)), at(c[0], 1.15, [1.35, 3.35], DOOR()), at(c[0], 1.15, [3.48, 4.2], SASH(1, 1, E)), ...cells(c.slice(1), 1.1, [[0.25, 0.95]], SASH(2, 1, DF))],
      shell: {ridge: 15.75, eaves: g.y(14.1), run: 2.4, hip: {left: 1.6, right: 1.6}, depth: 25}, cornice: {y: [g.y(12.75), g.y(13.65), g.y(14.15)], proj: 0.6, consoles: [0.2, 2.1, 3.95, L - 0.2]},
      extra: (t, f) => {
        for (const s of c) { slab(t, f.f, s, g.y(12.98), 1.35, 0.52, 0.05, C.frame, 0.06); slab(t, f.f, s, g.y(13.05), 1.2, 0.38, 0.05, C.dark, 0.11); ringSlab(t, f.f, s, g.y(13.24), 0.13, 0.17, 0.04, C.stone, 0.16, 12); for (const e of [-0.4, 0.4]) slab(t, f.f, s + e, g.y(13.05), 0.04, 0.38, 0.04, C.stone, 0.16); } drawHoistBeam(t, f, 2.7, g.y(14.4), {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.1, hook: {}});
        sills(t, f, c, w, [4.75, 7.6, 10.1], C.frame); for (const e of [-0.28, 0.28]) ringSlab(t, f.f, c[0] + e, 3.83, 0.13, 0.18, 0.04, C.stone, -0.12, 12); longBand(t, f, 2.05, L, 1.12, 1.25, 0.1, C.hard); stoop(t, f.f, {t0: 0.15, t1: 2.0, top: 1.3, depth: 1.35, flights: [{t: 2.0, dir: 1, n: 7}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 204: white plaster, five floors that shrink upwards, the hoist bay's windows hanging lower, a dark band under the lijst
    const c = [1.05, 2.85, 4.62], m = 2.85, L = 5.74, w = 1.18, side = [c[0], c[2]], K = SASH(2, 1, DF);
    houses.push({k: 1, tag, at: line([14.76, -1.11], [15.23, -6.83]), wall: C.white,
      wins: [...cells(c, w, [g.p(4.05, 6.1)], SASH(2, 2, DF)), ...cells(c, w, [g.p(6.9, 8.45)], SASH(1, 2, DF)), ...cells(side, w, [g.p(9.3, 10.65)], K), at(m, w, g.p(9.0, 10.65), SASH(1, 2, DF)), ...cells(side, w, [g.p(11.65, 12.7)], K), at(m, w, g.p(11.3, 12.65), SASH(1, 2, DF)), ...cells(c.slice(0, 2), w, [g.p(1.4, 3.25)], SASH(2, 2, DF)), at(c[2], 1.05, [1.25, 2.95], DOOR()), at(c[2], 1.05, [3.05, 3.6], SASH(1, 1, DF)), ...cells(c.slice(0, 2), 1.1, [[0.3, 0.95]], SASH(2, 1, DF))],
      shell: {ridge: 15.4, eaves: g.y(14.95), run: 1.5, depth: 25.5}, cornice: {y: [g.y(14.2), g.y(14.5), g.y(15.0)], proj: 0.55, dentils: 0.32},
      extra: (t, f) => {
        longBand(t, f, 0, L, g.y(13.7), g.y(14.2), 0.08, C.dark); longBand(t, f, 0, L, g.y(13.5), g.y(13.7), 0.12, C.white); sills(t, f, c, w, [4.05, 6.9], C.white); sills(t, f, side, w, [9.3, 11.65], C.white); sills(t, f, [m], w, [9.0, 11.3], C.white); sills(t, f, c.slice(0, 2), w, [1.4], C.white); anchors(t, f, [0.18, 1.95, 3.75, 5.55].map((s): [number, number] => [s, g.y(13.0)]), C.iron); slab(t, f.f, m, g.y(13.75), 0.36, 0.7, 0.55, C.stone, 0); drawHoistBeam(t, f, m, g.y(14.1), {c: C.stone, hookC: C.dark, reach: 0.8, out: 0.5, hook: {}});
        slab(t, f.f, c[2], 0, 1.9, 1.05, 1.2, C.hard, 0); slab(t, f.f, c[2], 1.05, 1.95, 0.14, 1.25, C.hard, 0); for (const [d, h] of [[1.25, 0.8], [1.55, 0.53], [1.85, 0.27]]) slab(t, f.f, c[2], 0, 1.7, h, 0.3, C.hard, d); for (const e of [-0.92, 0.92]) { slab(t, f.f, c[2] + e, 1.19, 0.04, 0.9, 0.04, C.iron, 1.15); slab(t, f.f, c[2] + e, 2.05, 0.04, 0.05, 1.18, C.iron, 0.02); slab(t, f.f, c[2] + e, 1.6, 0.03, 0.04, 1.18, C.iron, 0.02); }
      }});
  }
  { // ---- 202: white, its window frames raised, the lijst bent up into a round head with scrolls over a black arched hoist light, a door case
    const c = [0.9, 2.55, 4.3], m = 2.62, L = 5.37, w = 1.08, y = g.y(13.2);
    houses.push({k: 2, tag, at: line([15.23, -6.83], [15.51, -12.19]), wall: C.white, pui: [1.35, C.blue],
      wins: [...cells(c, w, [g.p(4.8, 6.9), g.p(7.75, 9.75), g.p(10.5, 11.95)], SASH(2, 2, DF)), ...cells(c.slice(0, 2), w, [[1.65, 4.0]], SASH(1, 2, DF)), at(c[2], 1.0, [1.2, 2.95], DOOR()), at(c[2], 1.0, [3.08, 4.0], SASH(1, 1, DF)), ...cells(c.slice(0, 2), 0.95, [[0.35, 1.1]], SASH(2, 1, E))],
      shell: {ridge: 15.0, eaves: g.y(13.85), run: 3, depth: 13}, cornice: {y: [y, g.y(13.5), g.y(13.85)], proj: 0.45, colour: C.white},
      extra: (t, f) => {
        for (const s of c) for (const [a, z] of [[4.8, 6.9], [7.75, 9.75], [10.5, 11.95]]) { for (const e of [-1, 1]) slab(t, f.f, s + e * (w / 2 + 0.1), g.y(a) - 0.1, 0.16, z - a + 0.2, 0.06, C.white, 0); slab(t, f.f, s, g.y(z) + 0.02, w + 0.38, 0.14, 0.08, C.white, 0); slab(t, f.f, s, g.y(a) - 0.18, w + 0.4, 0.13, 0.12, C.white, 0); }
        // the head: a broad arch standing on the lijst, its moulding, the black light with a white shutter, scrolls and a leaf
        const z = g.y(13.4); poly(t, f.f, m, z, [[1.75, 0], [1.72, 0.42], [1.5, 0.5], ...arc(1.18, 0.95, 14).map(([x, v]): [number, number] => [x, v + 0.55]), [-1.5, 0.5], [-1.72, 0.42], [-1.75, 0]], 0.62, C.white, -0.1); poly(t, f.f, m, z + 0.55, [...arc(1.32, 1.1, 14), ...arc(1.08, 0.86, 14).reverse()], 0.82, C.white, -0.1); for (const e of [-1, 1] as const) { volute(t, f.f, m + e * 1.38, z + 0.38, 0.24, e, C.white, {out: 0.52, d: 0.1, back: 0.05}); volute(t, f.f, m + e * 0.78, z - 0.12, 0.24, e, C.white, {out: 0.52, d: 0.1, back: 0.05}); slab(t, f.f, m + e * (m - 0.32), y - 0.35, 0.3, 0.75, 0.26, C.white, 0); }
        poly(t, f.f, m, g.y(12.95), [[0.5, 0], [0.5, 0.55], ...arc(0.5, 0.5).slice(1, -1).map(([x, v]): [number, number] => [x, v + 0.55]), [-0.5, 0.55], [-0.5, 0]], 0.05, C.dark, 0.53); slab(t, f.f, m, g.y(13.15), 0.34, 0.5, 0.04, C.stone, 0.58); slab(t, f.f, m, g.y(12.72), 2.4, 0.2, 0.56, C.white, 0); slab(t, f.f, m, g.y(12.9), 1.9, 0.5, 0.52, C.white, 0); crest(t, f.f, m, z + 1.5, 0.5, 'palmette', C.white, 0.05); drawHoistBeam(t, f, m, z + 1.18, {c: C.stone, hookC: C.dark, reach: 0.7, out: 0.7, hook: {}});
        const D = c[2]; for (const e of [-1, 1]) slab(t, f.f, D + e * 0.72, 1.2, 0.3, 3.05, 0.14, C.stone, 0); slab(t, f.f, D, 4.12, 1.75, 0.22, 0.2, C.stone, 0); slab(t, f.f, D, 4.34, 1.95, 0.14, 0.42, C.stone, 0); ringSlab(t, f.f, D, 3.54, 0.18, 0.24, 0.04, C.stone, -0.12, 14); stoop(t, f.f, {t0: 3.35, t1: L - 0.03, top: 1.15, depth: 1.25, flights: [{t: 3.35, dir: -1, n: 6}], stone: C.hard, rail: C.iron}); longBand(t, f, 0, 3.4, 1.28, 1.42, 0.1, C.hard);
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
