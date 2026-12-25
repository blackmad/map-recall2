import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {stoop} from './canal-front-kit';
import {anchors, canalRow, framedDoor, photoGrid, puiPosts, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-514-524-footprints.json';

/**
 * Keizersgracht 524 down to 514, seen from the canal left to right: six tall black fronts under white cornices, each cornice its own. Places
 * and heights off the boat of 22 January 2021 (TMX7316010203-001975_pano_0000_000122 to 000125), heights raised 0.35 m to the pavement as on
 * Keizersgracht 574-590; doors, stoops, shutters and cornices off the street cars of 8 January 2020 (001543), 2019, 2023 and 2025.
 */
const C = {black: 'bronze', shutter: 'pink', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), SHOP = (n: number, more = {}) => SASH(n, 1, {depth: 0.2, edge: 0.09, bar: 0.07, ...more}), DF = {frame: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const arc = (r: number, n = 14) => Array.from({length: n + 1}, (_, i): [number, number] => [r * Math.cos(Math.PI * i / n), r * Math.sin(Math.PI * i / n)]);
const tag = 'w02-44', g = photoGrid(0, 0.35), door = {stone: C.stone, hard: C.hard, iron: C.iron};

export function buildKeizersgracht514524(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 524: the highest cornice, a row of attic lights in its frieze between brackets, mauve shutters at the hoist windows, an iron rosette over the door
    const c = [1.35, 3.35, 5.38], side = [c[0], c[2]];
    houses.push({k: 0, tag, at: line([14.12, -8.43], [9.27, -13.05]), wall: C.black, pui: [g.y(1.95), C.hard],
      wins: [...cells(c.slice(1), 1.36, [g.p(2.25, 5.9)], SASH(2, 4)), ...cells(c, 1.36, [g.p(6.85, 9.65)], SASH(2, 3)), ...cells(side, 1.34, [g.p(10.4, 12.1), g.p(13.0, 14.8)], SASH(2, 2)), at(c[1], 1.36, g.p(10.1, 12.25), SASH(2, 2)), at(c[1], 1.36, g.p(12.75, 14.95), SASH(2, 2)), at(c[0], 1.2, g.p(1.8, 4.05), DOOR()), at(c[0], 1.2, g.p(4.2, 5.85), SASH(1, 1)), at(5.4, 1.15, [0.12, 1.9], DOOR()), at(3.5, 1.1, [0.6, 1.85], SASH(4, 1))],
      shell: {ridge: 18.6, eaves: g.y(17.6), run: 4, rear: 14}, cornice: {y: [g.y(15.2), g.y(17.05), g.y(17.6)], proj: 0.6, dentils: 0.2},
      extra: (t, f) => {
        for (const s of c) { slab(t, f.f, s, g.y(15.65), 1.35, 0.65, 0.05, C.dark, 0.1); for (const e of [-0.68, 0, 0.68]) slab(t, f.f, s + e, g.y(15.65), 0.07, 0.65, 0.05, C.stone, 0.12); }
        for (const s of [0.3, 2.35, 4.37, 6.4]) { slab(t, f.f, s, g.y(15.5), 0.34, 1.55, 0.28, C.stone, 0); slab(t, f.f, s, g.y(16.75), 0.4, 0.3, 0.42, C.stone, 0); }
        slab(t, f.f, f.len / 2, g.y(17.6), f.len - 0.5, 0.75, 0.5, C.stone, -0.6); longBand(t, f, 0.2, f.len - 0.2, g.y(18.3), g.y(18.45), 0.12, C.stone);
        for (const [y, h] of [[10.2, 2.05], [12.95, 2.0]]) for (const e of [-1, 1]) { slab(t, f.f, c[1] + e * 1.02, g.y(y), 0.62, h, 0.06, C.shutter, 0); for (const z of [0.25, h - 0.35]) slab(t, f.f, c[1] + e * 1.02, g.y(y + z), 0.6, 0.07, 0.03, C.iron, 0.06); }
        for (let k = 0; k < 8; k++) { const a = Math.PI * k / 4 + 0.39; poly(t, f.f, c[0], g.y(5.05), [[-0.025 * Math.sin(a), 0.025 * Math.cos(a)], [0.025 * Math.sin(a), -0.025 * Math.cos(a)], [0.5 * Math.cos(a) + 0.025 * Math.sin(a), 0.68 * Math.sin(a) - 0.025 * Math.cos(a)], [0.5 * Math.cos(a) - 0.025 * Math.sin(a), 0.68 * Math.sin(a) + 0.025 * Math.cos(a)]], 0.04, C.iron, -0.16); } ringSlab(t, f.f, c[0], g.y(5.05), 0.12, 0.26, 0.05, C.iron, -0.15);
        longBand(t, f, 0, f.len, g.y(1.8), g.y(1.98), 0.12, C.hard); stoop(t, f.f, {t0: 0.35, t1: 2.35, top: g.y(1.7), depth: 1.3, flights: [{t: 2.35, dir: 1, n: 7}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 522: a white cornice that arches over a round-headed attic light, the door on the right in a carved white frame with an oval in its light
    const c = [1.3, 3.3, 5.3], m = c[1], side = [c[0], c[2]];
    houses.push({k: 1, tag, at: line([9.27, -13.05], [4.49, -17.6]), wall: C.black, pui: [g.y(1.8), C.hard],
      wins: [...cells(c.slice(0, 2), 1.36, [g.p(1.95, 5.45)], SASH(2, 4, {edge: 0.11})), ...cells(c, 1.36, [g.p(6.5, 8.95), g.p(9.4, 11.55)], SASH(2, 3, {edge: 0.11})), ...cells(side, 1.36, [g.p(12.2, 14.1)], SASH(2, 2, {edge: 0.11})), at(m, 1.36, g.p(11.8, 14.1), SASH(2, 2, {edge: 0.11})), at(5.35, 1.15, g.p(1.4, 3.6), DOOR()), at(5.35, 1.15, g.p(3.75, 5.35), SASH(1, 1)), at(1.35, 1.15, [0.12, 1.75], DOOR()), at(3.15, 1.05, [0.75, 1.75], SASH(2, 1))],
      shell: {ridge: 17.2, eaves: g.y(16.3), run: 4, rear: 13}, cornice: {y: [g.y(14.65), g.y(15.75), g.y(16.3)], proj: 0.5, dentils: 0.2},
      extra: (t, f) => {
        // the arch: a white field with a round-headed light, two mouldings, the cornice breaking round it
        const y = g.y(15.75), ring = (r: number, w: number, d: number, o: number) => poly(t, f.f, m, y, [...arc(r + w), ...arc(r).reverse()], d, C.stone, o);
        poly(t, f.f, m, 0, [[0.95, g.y(14.6)], [0.95, y], ...arc(0.95).slice(1, -1).map(([a, h]): [number, number] => [a, h + y]), [-0.95, y], [-0.95, g.y(14.6)]], 0.9, C.stone, -0.32); ring(0.86, 0.16, 1.0, -0.32); ring(1.02, 0.2, 1.2, -0.32);
        poly(t, f.f, m, 0, [[0.62, g.y(14.75)], [0.62, g.y(15.4)], ...arc(0.62).slice(1, -1).map(([a, h]): [number, number] => [a, h + g.y(15.4)]), [-0.62, g.y(15.4)], [-0.62, g.y(14.75)]], 0.06, C.dark, 0.58); slab(t, f.f, m, g.y(14.75), 0.08, 1.25, 0.05, C.stone, 0.62); slab(t, f.f, m, g.y(15.35), 1.22, 0.07, 0.05, C.stone, 0.62);
        slab(t, f.f, m, g.y(16.85), 0.4, 0.5, 0.9, C.stone, -0.1); framedDoor(t, f, 5.35, 1.15, g.y(1.4), g.y(5.5), -1, door); ringSlab(t, f.f, 5.35, g.y(4.55), 0.27, 0.33, 0.04, C.stone, -0.14); for (const e of [-1, 1]) slab(t, f.f, 5.35 + e * 0.72, g.y(5.1), 0.3, 0.55, 0.26, C.stone, 0); longBand(t, f, 0, f.len, g.y(1.68), g.y(1.84), 0.1, C.hard);
      }});
  }
  { // ---- 520: white lijst on four pairs of scrolled brackets, dark sashes in white frames
    const c = [1.32, 3.32, 5.32];
    houses.push({k: 2, tag, at: line([4.49, -17.6], [-0.28, -22.14]), wall: C.black, pui: [g.y(1.75), C.hard],
      wins: [...cells(c.slice(0, 2), 1.36, [g.p(2.1, 5.35)], SASH(1, 2, {edge: 0.11})), ...cells(c, 1.36, [g.p(6.1, 8.5), g.p(9.3, 11.45), g.p(12.0, 13.75)], SASH(2, 2, {edge: 0.11})), at(c[2], 1.2, g.p(1.7, 3.95), DOOR()), at(c[2], 1.2, g.p(4.05, 5.35), SASH(1, 1)), ...cells([1.35, 3.25], 1.15, [[0.55, 1.8]], SASH(2, 2)), at(5.7, 0.95, [0.12, 1.5], DOOR())],
      shell: {ridge: 16.6, eaves: g.y(15.6), run: 4, rear: 13}, cornice: {y: [g.y(14.2), g.y(15.2), g.y(15.6)], proj: 0.55, consoles: [0.2, 0.42, 2.2, 2.42, 4.2, 4.42, 6.17, 6.39]},
      extra: (t, f) => { longBand(t, f, 0, f.len, g.y(1.62), g.y(1.78), 0.1, C.hard); slab(t, f.f, 3.4, g.y(15.6), 0.3, 0.85, 0.45, C.stone, -0.4); drawHoistBeam(t, f, 3.4, g.y(16.1), {c: C.stone, hookC: C.dark, reach: 0.9, hook: {}}); anchors(t, f, [2.32, 4.32].flatMap(s => [[s, g.y(8.9)], [s, g.y(11.7)]] as [number, number][]), C.iron); slab(t, f.f, 6.25, g.y(3.6), 0.22, 0.45, 0.28, C.iron, 0); stoop(t, f.f, {t0: 4.4, t1: 6.3, top: g.y(1.6), depth: 1.3, flights: [{t: 4.4, dir: -1, n: 7}], stone: C.hard, rail: C.iron}); }});
  }
  { // ---- 518: two broad bays, a dark hardstone ground storey with columns, a cornice on heavy modillions
    const c = [1.55, 3.68];
    houses.push({k: 3, tag, at: line([-0.28, -22.14], [-3.93, -25.61]), wall: C.black, pui: [g.y(5.55), C.hard],
      wins: [...cells(c, 1.56, [g.p(6.5, 8.55), g.p(9.2, 11.25), g.p(12.0, 13.9)], SASH(1, 2, {edge: 0.12})), at(1.1, 1.0, g.p(1.6, 3.95), DOOR(undefined, DF)), at(1.1, 1.0, g.p(4.1, 5.3), SASH(1, 1, DF)), at(3.35, 1.9, g.p(1.95, 5.3), SASH(1, 2)), at(4.05, 1.05, [0.75, 1.9], SASH(2, 1)), at(2.6, 0.9, [0.75, 1.9], SASH(2, 1))],
      shell: {ridge: 17.4, eaves: g.y(16.25), run: 3.6, rear: 13}, cornice: {y: [g.y(14.65), g.y(15.7), g.y(16.25)], proj: 0.6},
      extra: (t, f) => {
        for (let k = 0; k < 13; k++) slab(t, f.f, 0.2 + k * (f.len - 0.4) / 12, g.y(15.45), 0.16, 0.24, 0.46, C.stone, 0); longBand(t, f, 0, f.len, g.y(5.45), g.y(5.7), 0.14, C.hard); longBand(t, f, 0, f.len, g.y(5.7), g.y(5.88), 0.32, C.hard); puiPosts(t, f, [[0.3, 0.36], [2.0, 0.36], [4.75, 0.4]], g.y(1.6), g.y(5.45), C.hard, 0.16); longBand(t, f, 0, f.len, g.y(1.6), g.y(1.8), 0.14, C.hard);
        ringSlab(t, f.f, 1.1, g.y(4.7), 0.24, 0.3, 0.04, C.iron, -0.14); ringSlab(t, f.f, 1.1, g.y(4.7), 0.08, 0.14, 0.04, C.iron, -0.14, 8); stoop(t, f.f, {t0: 0.3, t1: 1.95, top: g.y(1.5), depth: 1.3, flights: [{t: 1.95, dir: 1, n: 7}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 516: a white gallery front of two storeys high with a panel across it, three narrow bays above, a frieze on end brackets, a dark mansard
    const c = [1.02, 2.62, 4.22];
    houses.push({k: 4, tag, at: line([-3.93, -25.61], [-7.68, -29.18]), wall: C.black, pui: [g.y(5.6), C.black],
      wins: [...cells(c, 1.24, [g.p(6.55, 8.35), g.p(9.3, 11.15)], SASH(2, 2, {edge: 0.11})), ...cells([c[0], c[2]], 1.24, [g.p(12.15, 13.7)], SASH(2, 2, {edge: 0.11})), at(c[1], 1.24, g.p(11.95, 13.75), SASH(2, 2, {edge: 0.11})), at(2.6, 4.3, g.p(3.35, 5.5), SHOP(3)), at(2.1, 3.25, [0.95, g.y(2.7)], SHOP(2)), at(4.3, 0.85, [0.2, g.y(2.7)], DOOR(2.3))],
      shell: {ridge: 17.8, eaves: g.y(16.05), run: 1.4, rear: 13}, cornice: {y: [g.y(14.3), g.y(15.6), g.y(16.05)], proj: 0.5, consoles: [0.18, 5.0]},
      extra: (t, f) => { slab(t, f.f, 2.6, g.y(2.72), 4.35, 0.6, 0.1, C.stone, 0); longBand(t, f, 0, f.len, g.y(6.02), g.y(6.2), 0.5, C.dark); slab(t, f.f, 2.1, 0.75, 3.4, 0.16, 0.2, C.stone, 0); slab(t, f.f, 2.7, g.y(14.75), 1.2, 0.55, 0.05, C.hard, 0.08); }});
  }
  { // ---- 514: three bays of white cross windows, a high dentilled lijst with a lying oval light in its frieze, a hardstone foot
    const c = [1.12, 2.86, 4.6];
    houses.push({k: 5, tag, at: line([-7.68, -29.18], [-11.73, -33.04]), wall: C.black, pui: [g.y(2.3), C.hard],
      wins: [...cells(c, 1.34, [g.p(2.45, 5.8)], SASH(2, 4, {edge: 0.11})), ...cells(c, 1.34, [g.p(7.0, 9.5)], SASH(2, 3, {edge: 0.11})), ...cells(c, 1.34, [g.p(10.15, 12.0), g.p(12.7, 14.5)], SASH(2, 2, {edge: 0.11})), ...cells(c.slice(0, 2), 1.2, [[0.75, 2.1]], SASH(2, 2)), at(c[2], 1.1, [0.15, 2.1], DOOR())],
      shell: {ridge: 17.9, eaves: g.y(16.65), run: 4, rear: 13}, cornice: {y: [g.y(14.85), g.y(16.1), g.y(16.65)], proj: 0.58, dentils: 0.16},
      extra: (t, f) => {
        const e = Array.from({length: 16}, (_, i): [number, number] => [0.52 * Math.cos(Math.PI * i / 8), 0.24 * Math.sin(Math.PI * i / 8)]); slab(t, f.f, 2.95, g.y(15.35), 1.25, 0.62, 0.06, C.hard, 0.09); poly(t, f.f, 2.95, g.y(15.66), e, 0.06, C.dark, 0.12); for (const d of [-0.18, 0.18]) slab(t, f.f, 2.95 + d, g.y(15.46), 0.04, 0.4, 0.04, C.stone, 0.16);
        slab(t, f.f, 2.95, g.y(16.65), 0.32, 0.8, 0.45, C.stone, -0.4); drawHoistBeam(t, f, 2.95, g.y(17.1), {c: C.stone, hookC: C.dark, reach: 0.9, hook: {}}); longBand(t, f, 0, f.len, g.y(2.15), g.y(2.35), 0.14, C.hard); for (const s of [1.12, 2.86]) for (let k = 0; k < 7; k++) slab(t, f.f, s - 0.54 + k * 0.18, 0.75, 0.025, 0.55, 0.025, C.iron, 0.04);
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
