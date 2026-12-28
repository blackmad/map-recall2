import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, line} from './canal-monument-row-kit';
import {lumps, stoop} from './canal-front-kit';
import {volute} from './canal-gables';
import {canalRow, paneKinds, photoGrid, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-809-813-footprints.json';

/**
 * Prinsengracht 809, 811 and 813, seen from the canal left to right: three low houses under tiled roofs, each with its own dormer: scrolled at 809,
 * round at 811 over a stone shop front between two doors, and with a small pediment at 813, whose lijst rests on carved brackets. Places and heights off
 * the boat of 22 January 2021 (TMX7316010203-001974_pano_0000_001152), raised 0.75 m to the pavement on the sills and doors of the street cars of 2023.
 */
const C = {brown: 'brick', red: 'pink', sand: 'bronze', blue: 'red', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', wood: 'green', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.06}, E = {edge: 0.1}, SF = {frame: C.sand, edge: 0.08};
type P2 = [number, number];
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-193', g = photoGrid(0, 0.75);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };
const chimney = (t: BuildingTools, f: FR, s: number, y: number, h: number, out: number, w = 0.45, col: Col = C.brown) => { slab(t, f.f, s, y, w, h, 0.8, col, out); slab(t, f.f, s, y + h, w + 0.1, 0.1, 0.9, C.hard, out - 0.05); slab(t, f.f, s, y + h + 0.1, 0.2, 0.35, 0.2, C.dark, out + 0.3); };
/** the glass of a dormer: a dark-barred light on a white face */
const light = (t: BuildingTools, f: FR, s: number, y: number, w: number, h: number, out: number) => { slab(t, f.f, s, y, w, h, 0.05, C.glass, out); slab(t, f.f, s, y, 0.07, h, 0.03, C.dark, out + 0.05); slab(t, f.f, s, y + h * 0.6, w, 0.05, 0.03, C.dark, out + 0.05); };

export function buildPrinsengracht809813(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 809
    const c = [1.0, 2.86], L = 3.99, y: [number, number, number] = [g.y(7.6), g.y(7.85), g.y(8.2)], m = 1.88, Y = y[2], D = 3.32;
    houses.push({k: 0, tag, at: line([-2.543, 1.775], [1.332, 2.734]), wall: C.brown, pui: [4.95, C.stone],
      wins: [...cells(c, 1.28, [g.p(5.05, 6.7)], SASH(3, 3, E)), at(1.5, 1.72, [2.2, 4.7], SASH(1, 1, DF)), at(D, 0.86, [1.1, 3.45], DOOR()), at(D, 0.86, [3.6, 4.7], SASH(1, 1, DF)), at(1.05, 1.15, [0.15, 1.75], SASH(2, 1, DF)), at(2.25, 0.75, [0.15, 1.75], SASH(1, 2, DF))],
      shell: {ridge: 14.3, eaves: Y - 0.05, run: 3.9, depth: 7.4}, cornice: {y, proj: 0.4},
      extra: (t, f) => {
        slab(t, f.f, m, Y, 0.98, 1.35, 1.0, C.stone, -1.0); slab(t, f.f, m, Y + 1.35, 1.24, 0.13, 1.25, C.stone, -1.12); light(t, f, m, Y + 0.12, 0.76, 1.1, 0); for (const e of [-1, 1] as const) { poly(t, f.f, m, Y, e > 0 ? [[0.49, 0], [0.86, 0], [0.82, 0.3], [0.6, 0.55], [0.56, 1.2], [0.49, 1.2]] : [[-0.49, 0], [-0.49, 1.2], [-0.56, 1.2], [-0.6, 0.55], [-0.82, 0.3], [-0.86, 0]], 0.14, C.stone, -0.16); volute(t, f.f, m + e * 0.72, Y + 0.18, 0.12, e, C.stone, {out: 0.0, d: 0.06, back: 0.06}); }
        sills(t, f, c, 1.28, [5.05], C.stone); for (const e of [0.07, L - 0.08]) slab(t, f.f, e, 4.95, 0.12, y[0] - 4.95, 0.05, C.stone, 0); longBand(t, f, 0, L, 4.82, 4.94, 0.14, C.stone); longBand(t, f, 0, L, 4.94, 5.05, 0.26, C.stone); for (const s of [0.2, 2.62, L - 0.13]) slab(t, f.f, s, 0.1, 0.2, 4.72, 0.08, C.stone, 0); slab(t, f.f, 1.5, 2.05, 1.95, 0.14, 0.2, C.stone, 0); for (let k = 0; k < 7; k++) lumps(t, f.f, 0.85 + k * 0.22, 2.28, 0.14, [[0, 0, 0.12, 1, 0.8, 0.8]], C.wood); longBand(t, f, 0.1, 2.75, 1.82, 1.94, 0.1, C.stone);
        ringSlab(t, f.f, D, 4.15, 0.26, 0.32, 0.05, C.stone, -0.1, 20); slab(t, f.f, D, 0.02, 1.2, 0.5, 0.75, C.hard, 0); slab(t, f.f, D, 0.52, 1.2, 0.5, 0.4, C.hard, 0); slab(t, f.f, 2.62, 3.3, 0.18, 0.4, 0.2, C.iron, 0.09); chimney(t, f, 3.7, 9.6, 4.0, -2.4, 0.4, C.stone); slab(t, f.f, 0.13, Y, 0.18, 0.9, 1.0, C.stone, -1.2);
      }});
  }
  { // ---- 811: the shop between two doors in one stone front; brick strips; a round dormer in a hipped roof
    const c = [1.08, 2.72, 4.36], L = 5.35, w = 1.06, y: [number, number, number] = [g.y(7.8), g.y(8.3), g.y(8.75)], m = 2.65, Y = y[2] + 0.75, r = 0.5;
    houses.push({k: 1, tag, at: line([1.332, 2.734], [6.543, 3.941]), wall: C.red, pui: [3.75, C.sand],
      wins: [...cells(c, w, [g.p(3.1, 5.0)], SASH(2, 3, SF)), ...cells(c, w, [g.p(6.1, 7.55)], SASH(2, 2, SF)), retailBay(m, 2.3, [0.2, 3.0], {signs: {main: {y0: 3.08, y1: 3.38, outM: 0.1}}}), ...cells([0.74, 4.58], 0.84, [[0.2, 2.5]], {...DOOR(), back: C.sand}), ...cells([0.74, 4.58], 0.84, [[2.62, 3.05]], SASH(1, 1, SF))],
      shell: {ridge: 12.4, eaves: y[2] - 0.05, run: 3.2, depth: 12.6}, cornice: {y, proj: 0.5, colour: C.sand},
      extra: (t, f) => {
        for (const s of [0.24, 1.9, 3.54, L - 0.24]) { slab(t, f.f, s, 3.8, 0.42, y[0] - 3.9, 0.06, C.red, 0); slab(t, f.f, s, y[0] - 0.22, 0.52, 0.26, 0.14, C.sand, 0); } sills(t, f, c, w, [3.1, 6.1], C.sand); longBand(t, f, 0, L, 3.18, 3.4, 0.08, C.sand); longBand(t, f, 0, L, 3.4, 3.54, 0.2, C.sand); longBand(t, f, 0, L, 3.54, 3.7, 0.32, C.sand); for (const s of [0.13, 1.36, 3.95, L - 0.13]) slab(t, f.f, s, 0.05, 0.2, 3.13, 0.09, C.sand, 0);
        for (const s of [0.74, 4.58]) { slab(t, f.f, s, 1.35, 0.34, 0.9, 0.08, C.dark, -0.24); ringSlab(t, f.f, s, 2.83, 0.11, 0.15, 0.03, C.sand, -0.1, 14); } for (const s of [1.36, 3.95]) { slab(t, f.f, s, 3.3, 0.05, 0.05, 0.45, C.iron, 0.09); slab(t, f.f, s, 2.75, 0.2, 0.45, 0.2, C.iron, 0.38); }
        const arc = (q: number): P2[] => Array.from({length: 13}, (_, i): P2 => [q * Math.cos(Math.PI * i / 12), q * Math.sin(Math.PI * i / 12)]); poly(t, f.f, m, Y, [[r + 0.28, -0.75], [r + 0.2, -0.3], ...arc(r + 0.17), [-r - 0.2, -0.3], [-r - 0.28, -0.75]], 1.6, C.stone, -1.65); poly(t, f.f, m, Y + 0.08, [...arc(r + 0.34), ...arc(r + 0.14).reverse()], 1.75, C.stone, -1.65); poly(t, f.f, m, Y, [[r - 0.04, -0.6], ...arc(r - 0.04), [-r + 0.04, -0.6]], 0.05, C.glass, -0.05); slab(t, f.f, m, Y - 0.6, 0.07, 1.02, 0.03, C.dark, 0); slab(t, f.f, m, Y - 0.04, 0.88, 0.05, 0.03, C.dark, 0);
        chimney(t, f, L - 0.2, 10.2, 1.9, -2.6, 0.35, C.stone);
      }});
  }
  { // ---- 813
    const c = [1.3, 3.42, 5.36], L = 6.48, w = 1.3, y: [number, number, number] = [g.y(7.0), g.y(7.6), g.y(7.95)], m = 3.5, Y = y[2], D = c[0];
    houses.push({k: 2, tag, at: line([6.543, 3.941], [12.89, 5.258]), wall: C.brown, pui: [1.85, C.blue],
      wins: [...cells(c, w, [g.p(4.45, 6.5)], SASH(2, 2, E)), ...cells(c.slice(1), w, [g.p(1.25, 3.65)], SASH(2, 2, E)), at(D, 1.02, [1.1, 3.3], {...DOOR(), back: C.wood}), at(D, 1.02, [3.45, 4.2], SASH(1, 1, DF)), ...cells(c.slice(1), 1.25, [[0.25, 1.35]], SASH(3, 1, E))],
      shell: {ridge: 12.8, eaves: Y - 0.05, run: 4, depth: 13.2}, cornice: {y, proj: 0.5},
      extra: (t, f) => {
        for (const s of [0.2, 3.2, L - 0.22]) { slab(t, f.f, s, y[0] + 0.05, 0.28, y[1] - y[0], 0.32, C.stone, 0); slab(t, f.f, s, y[0] - 0.12, 0.24, 0.3, 0.2, C.stone, 0); lumps(t, f.f, s, y[0] - 0.12, 0.12, [[0, 0, 0.14, 0.9, 1, 0.9], [0, 0.42, 0.13, 1.1, 1.8, 2.4]], C.stone); }
        slab(t, f.f, m, Y, 1.45, 1.4, 1.5, C.stone, -1.6); light(t, f, m, Y + 0.12, 1.1, 1.15, -0.1); slab(t, f.f, m, Y + 1.4, 1.75, 0.12, 1.85, C.stone, -1.7); poly(t, f.f, m, Y + 1.52, [[0.88, 0], [0, 0.45], [-0.88, 0]], 1.8, C.stone, -1.68); drawHoistBeam(t, f, m, Y + 1.95, {c: C.stone, hookC: C.dark, reach: 1.1, out: -0.05, hook: {}}); chimney(t, f, 4.65, 10.6, 2.0, -3.6, 0.85, C.stone);
        sills(t, f, c, w, [4.45], C.stone); sills(t, f, c.slice(1), w, [1.25], C.stone); longBand(t, f, 2.3, L, 1.76, 1.9, 0.1, C.blue); for (const e of [-1, 1]) { slab(t, f.f, D + e * 0.72, 1.05, 0.34, 3.4, 0.16, C.stone, 0); slab(t, f.f, D + e * 0.72, 4.15, 0.26, 0.4, 0.12, C.stone, 0.16); } slab(t, f.f, D, 4.42, 1.8, 0.22, 0.2, C.stone, 0); slab(t, f.f, D, 4.64, 2.0, 0.12, 0.38, C.stone, 0); slab(t, f.f, D, 4.76, 2.14, 0.12, 0.5, C.stone, 0); lumps(t, f.f, 0.3, 4.0, 0.03, [[0, 0, 0.13, 1, 1, 0.4]], C.iron);
        stoop(t, f.f, {t0: 0.1, t1: 2.3, top: 1.0, depth: 1.25, flights: [{t: 2.3, dir: 1, n: 5}], stone: C.hard, rail: C.iron});
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
