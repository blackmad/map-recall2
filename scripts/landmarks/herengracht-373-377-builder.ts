import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {volute} from './canal-gables';
import {lumps} from './canal-front-kit';
import {canalRow, photoGrid, puiPosts, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-373-377-footprints.json';

/**
 * Herengracht 373 to 377, seen from the canal left to right: two houses of the 1880s in one design (white band over the ground floor, a keystone
 * above every window, dormers in a dark mansard) with a taller, plainer brown house between them. Places and heights off one picture from over the
 * canal (6 March 2023, TMX7316010203-002990_pano_0002_000138), lowered 0.7 m to the pavement; the cornices off the boat of 22 January 2021
 * (001975_pano_0000_000496, 000497), doors and cellar windows off the street cars of 2021 and 2023. The climbing plant on 377 is left out.
 */
const C = {brown: 'brick', red: 'ochre', wood: 'red', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), FD = {frame: C.frame, dark: C.dark}, E = {edge: 0.1};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-272', g = photoGrid(0, -0.7);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col = C.hard) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.16, 0.12, 0.1, col, 0); };
const arc = (q: number, h: number, n = 12) => Array.from({length: n + 1}, (_, i): [number, number] => [q * Math.cos(Math.PI * i / n), h * Math.sin(Math.PI * i / n)]);
/** what 373 and 377 share: the keystones, the white band, the plinth, the hoist dormer with its round head and scrolls */
const twin = (t: BuildingTools, f: FR, c: number[], m: number, L: number) => {
  for (const s of c) for (const y of [5.42, 9.2, 12.28]) { slab(t, f.f, s, g.y(y), 0.2, 0.42, 0.1, C.stone, 0); slab(t, f.f, s, g.y(y) + 0.3, 0.3, 0.12, 0.15, C.stone, 0); }
  longBand(t, f, 0, L, g.y(6.2), g.y(6.36), 0.12, C.stone); longBand(t, f, 0, L, g.y(6.36), g.y(6.55), 0.24, C.stone); longBand(t, f, 0, L, g.y(2.25), g.y(2.38), 0.1, C.hard); sills(t, f, c, 1.1, [10.3], C.hard);
  const y = g.y(14.4); slab(t, f.f, m, y, 1.35, 1.7, 1.7, C.stone, -1.65); faceWindow(t, f, m, y + 0.12, 0.9, 1.35, 0.05, FD); slab(t, f.f, m, y + 1.7, 1.75, 0.13, 1.85, C.stone, -1.65); poly(t, f.f, m, y + 1.83, arc(0.85, 0.42), 1.8, C.stone, -1.62); lumps(t, f.f, m, y + 1.98, 0.2, [[0, 0, 0.13, 1, 1.2, 0.7]], C.stone); for (const e of [-1, 1] as const) volute(t, f.f, m + e * 0.86, y + 0.22, 0.2, e, C.stone, {out: 0.02, d: 0.08, back: 0.12}); drawHoistBeam(t, f, m, y + 1.55, {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.05, hook: {}});
};

export function buildHerengracht373377(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], O = SASH(1, 2, E), twinWins = (c: number[]): Win[] => [...cells(c, 1.12, [g.p(6.62, 9.1)], O, 0.14), ...cells(c, 1.12, [g.p(10.3, 12.15)], O, 0.12)];
  { // ---- 373: three bays, the door on the left
    const c = [1.22, 2.94, 4.68], L = 5.52;
    houses.push({k: 0, tag, at: line([-7.82, -1.05], [-8.05, 4.47]), wall: C.red, pui: [g.y(2.3), C.hard],
      wins: [...twinWins(c), ...cells(c.slice(1), 1.12, [g.p(3.02, 5.35)], O, 0.12), at(c[0], 0.98, g.p(1.75, 4.3), DOOR()), at(c[0], 0.98, g.p(4.42, 5.3), SASH(1, 1), {head: {spring: g.y(5.18), segmental: true}}), ...cells(c.slice(1), 1.1, [[0.45, 1.25]], SASH(3, 1, {frame: C.dark}), 0.12)],
      shell: {ridge: g.y(16.05), eaves: g.y(14.35), run: 0.8, hip: {left: 0.6, right: 0.6}, depth: 10}, cornice: {y: [g.y(13.1), g.y(14.0), g.y(14.4)], proj: 0.5, consoles: [0.2, L - 0.2]},
      extra: (t, f) => { twin(t, f, c, 2.94, L); slab(t, f.f, c[0], 0, 1.3, g.y(1.72), 0.55, C.hard, 0); slab(t, f.f, c[0], 0, 1.4, 0.5, 0.9, C.hard, 0); slab(t, f.f, 5.25, g.y(14.4), 0.45, 2.75, 0.6, C.red, -1.6); slab(t, f.f, 5.25, g.y(17.15), 0.55, 0.12, 0.7, C.hard, -1.65); }});
  }
  { // ---- 375: taller and plain, white cross windows, attic lights under a deep board, a white wooden front with a brown door
    const c = [1.03, 2.68, 4.28], L = 5.27, w = 1.1;
    houses.push({k: 1, tag, at: line([-8.05, 4.47], [-8.27, 9.74]), wall: C.brown, pui: [g.y(5.05), C.stone],
      wins: [...cells(c, w, [g.p(6.15, 7.95), g.p(9.1, 10.95), g.p(12.1, 14.05)], SASH(2, 2, E), 0.12), ...cells(c, w, [g.p(15.2, 16.15)], SASH(2, 1, E)), at(1.05, 0.95, g.p(1.0, 4.2), DOOR()), at(1.05, 0.95, g.p(4.35, 4.9), SASH(1, 1)), ...cells([2.72, 4.35], 1.05, [g.p(3.1, 4.9)], SASH(2, 2)), ...cells([2.72, 4.35], 0.95, [[0.35, 0.95]], SASH(2, 1))],
      shell: {ridge: g.y(17.9), eaves: g.y(17.85), run: 0.6, depth: 11.8}, cornice: {y: [g.y(16.6), g.y(17.4), g.y(17.85)], proj: 0.4},
      extra: (t, f) => { sills(t, f, c, w, [6.15, 9.1, 12.1, 15.2], C.stone); drawHoistBeam(t, f, 2.62, g.y(17.05), {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.05, hook: {}}); longBand(t, f, 0, L, g.y(4.98), g.y(5.18), 0.26, C.stone); puiPosts(t, f, [[0.28, 0.36], [1.85, 0.42], [3.53, 0.36], [5.05, 0.3]], 0.1, g.y(4.98), C.stone, 0.12); longBand(t, f, 2.1, L, g.y(2.72), g.y(2.86), 0.1, C.stone); slab(t, f.f, 1.05, 0.38, 0.8, 2.4, 0.05, C.wood, -0.14); slab(t, f.f, 1.05, 0, 1.2, 0.28, 0.4, C.hard, 0); }});
  }
  { // ---- 377: the design of 373 again, wider, its door on the right and a dormer over every bay
    const c = [1.18, 3.0, 4.82], L = 6.63;
    houses.push({k: 2, tag, at: line([-8.27, 9.74], [-8.55, 16.36]), wall: C.red, pui: [g.y(2.3), C.hard],
      wins: [...twinWins(c), ...cells(c.slice(0, 2), 1.12, [g.p(3.02, 5.1)], O, 0.12), at(c[2], 0.98, g.p(1.7, 4.25), DOOR()), at(c[2], 0.98, g.p(4.4, 5.3), SASH(1, 1)), ...cells(c.slice(0, 2), 1.1, [[0.45, 1.25]], SASH(3, 1, {frame: C.dark}), 0.12)],
      shell: {ridge: g.y(16.1), eaves: g.y(14.35), run: 0.8, hip: {left: 0.6, right: 0.6}, depth: 12.6}, cornice: {y: [g.y(13.1), g.y(14.0), g.y(14.4)], proj: 0.5, consoles: [0.2, L - 0.55], t: [0, L - 0.35]},
      extra: (t, f) => { twin(t, f, c, 3.0, L - 0.35); for (const s of [1.35, 4.65]) { const y = g.y(14.4); slab(t, f.f, s, y, 1.15, 1.2, 1.45, C.stone, -1.4); faceWindow(t, f, s, y + 0.1, 0.8, 0.98, 0.05, FD); slab(t, f.f, s, y + 1.2, 1.4, 0.1, 1.55, C.stone, -1.4); poly(t, f.f, s, y + 1.3, [[0.7, 0], [0, 0.3], [-0.7, 0]], 1.5, C.stone, -1.38); } slab(t, f.f, L - 0.17, 0, 0.3, g.y(14.1), 0.14, C.stone, 0); slab(t, f.f, c[2], 0, 1.3, g.y(1.68), 0.55, C.hard, 0); slab(t, f.f, c[2], 0, 1.4, 0.5, 0.9, C.hard, 0); }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
