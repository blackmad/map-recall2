import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {balustradeRun, lumps, stoop} from './canal-front-kit';
import {canalRow, photoGrid, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-448-456-footprints.json';

/**
 * Herengracht 448 to 456, seen from the canal left to right: five fronts of the Golden Bend joined into one building. Places and heights off the
 * boat of 22 January 2021 (TMX7316010203-001975_pano_0000_000559 to 000564), heights raised 0.5 m to the pavement; the hardstone ground
 * storey of 448 off the car of May 2018. The cuts between the houses follow the outline's own corners at the back.
 */
const C = {brown: 'brick', red: 'ochre', plaster: 'pink', sand: 'copper', grey: 'green', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark}, FD = {frame: C.frame, dark: C.dark}, E = {edge: 0.1}, K = {frame: C.dark, edge: 0.07};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-43', g = photoGrid(0, 0.5);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.14, w + 0.16, 0.13, 0.1, col, 0); };

export function buildHerengracht448456(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], Q = (s: number): [number, number] => [27.75 - 0.7275 * s, 4.22 - 0.686 * s], [q0, q1, q2, q3, q4, q5] = [0, 14.9, 22.3, 29.8, 48.5, 59.4].map(Q);
  { // ---- 448: five broad bays, the middle three a hand forward, a rich white lijst with a pierced attic over it, a hardstone ground storey
    const c = [1.85, 4.25, 7.38, 10.45, 12.98], m = 7.38, L = 14.9, w = 1.5;
    houses.push({k: 0, tag: 'w03-43', at: line(q0, q1), wall: C.brown, pui: [g.y(2.5), C.stone],
      wins: [...cells(c, w, [g.p(2.7, 6.35), g.p(8.0, 10.8), g.p(12.15, 14.7)], SASH(1, 2, E)), ...cells(c.filter(s => s !== m), 1.4, [[0.6, 2.35]], SASH(1, 2, DF)), at(m, 1.0, [0.12, 2.45], DOOR()), ...cells([m - 0.85, m + 0.85], 0.32, [[0.7, 2.45]], SASH(1, 4, DF))],
      shell: {ridge: 18.4, eaves: g.y(17.05), run: 5, depth: 34}, cornice: {y: [g.y(14.95), g.y(16.55), g.y(17.05)], proj: 0.55, dentils: 0.34},
      extra: (t, f) => {
        sills(t, f, c, w, [2.7, 8.0, 12.15], C.stone); longBand(t, f, 5.35, 9.4, g.y(14.95), g.y(16.6), 0.16, C.stone); longBand(t, f, 5.35, 9.4, g.y(16.55), g.y(17.07), 0.68, C.stone); longBand(t, f, 0, L, g.y(15.35), g.y(15.5), 0.2, C.stone);
        let from = 0.15; for (const s of [4.25, 10.45]) { longBand(t, f, from, s - 0.8, g.y(17.05), g.y(18.1), 0.14, C.stone); balustradeRun(t, f.f, s - 0.8, s + 0.8, g.y(17.05), {h: 0.95, col: C.stone, out: 0.12, bays: 1, pitch: 0.2}); from = s + 0.8; } longBand(t, f, from, L - 0.15, g.y(17.05), g.y(18.1), 0.14, C.stone); longBand(t, f, 0.1, L - 0.1, g.y(18.05), g.y(18.25), 0.26, C.stone); slab(t, f.f, 1.95, g.y(17.05), 0.35, 0.7, 0.5, C.stone, 0.12); drawHoistBeam(t, f, 1.95, g.y(17.4), {c: C.stone, hookC: C.dark, reach: 0.8, out: 0.3, hook: {}});
        longBand(t, f, 0, L, g.y(2.05), g.y(2.25), 0.1, C.hard); longBand(t, f, 0, L, g.y(2.25), g.y(2.52), 0.22, C.stone); slab(t, f.f, m, g.y(2.2), 3.9, 0.34, 0.5, C.stone, 0); for (const e of [-1, 1]) { slab(t, f.f, m + e * 1.55, 0, 0.42, g.y(2.2), 0.2, C.hard, 0); lumps(t, f.f, m + e * 1.55, 2.05, 0.18, [[0, 0, 0.16, 0.9, 1.4, 0.6], [0, -0.4, 0.11, 0.9, 1.6, 0.6]], C.stone); slab(t, f.f, m + e * 1.15, 1.1, 0.24, 0.6, 0.04, C.iron, 0); }
      }});
  }
  { // ---- 450: three bays of brown brick, small panes, a plain white lijst
    const c = [1.25, 3.5, 6.0], L = 7.4, w = 1.3;
    houses.push({k: 1, tag, at: line(q1, q2), wall: C.red, pui: [g.y(2.65), C.hard],
      wins: [...cells(c, w, [g.p(2.95, 6.7)], SASH(2, 4, E)), ...cells(c, w, [g.p(8.15, 10.6)], SASH(2, 3, E)), ...cells(c, w, [g.p(12.05, 13.25)], SASH(2, 1, E)), ...cells(c.slice(0, 2), 1.15, [[0.8, 2.2]], SASH(2, 2)), at(c[2], 1.1, [0.12, 2.4], DOOR())],
      shell: {ridge: 17.4, eaves: g.y(16.05), run: 4, depth: 33.5}, cornice: {y: [g.y(14.55), g.y(15.65), g.y(16.05)], proj: 0.5},
      extra: (t, f) => { sills(t, f, c, w, [8.15, 12.05], C.stone); longBand(t, f, 0, L, g.y(2.5), g.y(2.72), 0.14, C.hard); longBand(t, f, 0, L, g.y(14.95), g.y(15.05), 0.12, C.stone); }});
  }
  { // ---- 452: grey plaster, round-shouldered windows, a dentil moulding over the main floor, the door on the left up a stoop
    const c = [1.3, 3.65, 6.02], L = 7.5, w = 1.4;
    houses.push({k: 2, tag, at: line(q2, q3), wall: C.plaster, pui: [g.y(2.6), C.hard],
      wins: [...cells(c.slice(1), w, [g.p(2.95, 6.5)], SASH(1, 2, K), 0.12), ...cells(c, w, [g.p(8.15, 10.7), g.p(11.9, 14.45)], SASH(2, 2, K), 0.12), at(c[0], 1.35, g.p(2.15, 4.7), DOOR()), at(c[0], w, g.p(4.85, 6.5), SASH(1, 1, K), {head: {spring: g.y(6.38), segmental: true}}), ...cells(c.slice(1), 1.15, [[0.7, 2.2]], SASH(2, 2))],
      shell: {ridge: g.y(18.0), eaves: g.y(17.0), run: 2.2, depth: 34}, cornice: {y: [g.y(15.35), g.y(16.5), g.y(17.0)], proj: 0.55, dentils: 0.28},
      extra: (t, f) => {
        longBand(t, f, 0.1, L - 0.1, g.y(7.7), g.y(7.82), 0.12, C.plaster); longBand(t, f, 0.1, L - 0.1, g.y(7.82), g.y(7.97), 0.28, C.plaster); for (let k = 0; k < 24; k++) slab(t, f.f, 0.3 + k * 0.3, g.y(7.7), 0.14, 0.12, 0.2, C.plaster, 0); sills(t, f, c, w, [11.9], C.plaster); longBand(t, f, 1.95 + 0.15, L, g.y(2.5), g.y(2.7), 0.12, C.hard);
        for (const y of [6.52, 10.72, 14.47]) for (const s of c) slab(t, f.f, s, g.y(y), w + 0.24, 0.1, 0.08, C.plaster, 0); for (const s of [0.08, L - 0.08]) slab(t, f.f, s, 0.2, 0.09, g.y(15.2), 0.1, C.stone, 0); stoop(t, f.f, {t0: 0.45, t1: 2.15, top: g.y(2.0), depth: 1.4, flights: [{t: 2.15, dir: 1, n: 10}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 454: a sandstone front in bands, a balcony on brackets over the high door, five great dormers in a steep dark roof
    const c = [2.15, 5.3, 9.35, 13.3, 16.55], m = 9.35, L = 18.7, w = 1.58, S = (r: number) => SASH(4, r, {frame: C.dark, edge: 0.08});
    houses.push({k: 3, tag, at: line(q3, q4), wall: C.sand, pui: [g.y(1.7), C.hard],
      wins: [...cells(c.filter(s => s !== m), w, [g.p(2.6, 6.6)], S(4)), ...cells(c, w, [g.p(8.45, 11.55)], S(4)), ...cells(c, w, [g.p(12.95, 14.65)], S(2)), at(m, 1.45, g.p(1.75, 4.75), DOOR()), at(m, 1.45, g.p(4.9, 6.45), SASH(1, 1, {edge: 0.12})), ...cells(c.filter(s => s !== m), 1.5, [[0.5, 1.8]], SASH(5, 1, DF))],
      shell: {ridge: g.y(21.0), eaves: g.y(16.95), run: 1.5, depth: 40}, cornice: {y: [g.y(15.7), g.y(16.5), g.y(16.95)], proj: 0.6, colour: C.sand, dentils: 0.42},
      extra: (t, f) => {
        // the joints of the bands: thin raised courses between the windows
        const stop = [0, ...c.flatMap(s => [s - w / 2 - 0.12, s + w / 2 + 0.12]), L]; for (let y = 2.35; y < 15.9; y += 0.9) for (let i = 0; i < stop.length; i += 2) if (!(i > 2 && i < 8 && y > 6.4 && y < 10.4)) longBand(t, f, stop[i], stop[i + 1], y, y + 0.68, 0.05, C.sand);
        sills(t, f, c.filter(s => s !== m), w + 0.1, [2.6, 8.45], C.sand); sills(t, f, c, w + 0.1, [12.95], C.sand); longBand(t, f, 0, m - 1.6, g.y(1.55), g.y(1.8), 0.14, C.hard); longBand(t, f, m + 1.6, L, g.y(1.55), g.y(1.8), 0.14, C.hard);
        for (const s of c) { slab(t, f.f, s, g.y(16.95), 2.3, 2.55, 1.8, C.stone, -1.62); faceWindow(t, f, s, g.y(17.05), 1.5, 2.05, 0.18, FD); for (const x of [-0.25, 0.25]) slab(t, f.f, s + x, g.y(17.12), 0.05, 2.05, 0.04, C.frame, 0.28); slab(t, f.f, s, g.y(18.15), 1.5, 0.09, 0.05, C.frame, 0.28); slab(t, f.f, s, g.y(19.5), 2.6, 0.16, 2.1, C.stone, -1.7); poly(t, f.f, s, g.y(19.66), [[1.28, 0], [0.95, 0.24], [0.5, 0.4], [0, 0.46], [-0.5, 0.4], [-0.95, 0.24], [-1.28, 0]], 1.9, C.stone, -1.6); }
        slab(t, f.f, m, g.y(7.75), 4.2, 0.28, 1.25, C.sand, 0); balustradeRun(t, f.f, m - 2.0, m + 2.0, g.y(8.03), {h: 0.95, col: C.sand, out: 1.18, bays: 3, pitch: 0.24}); for (const e of [-1, 1]) { slab(t, f.f, m + e * 1.95, g.y(8.03), 0.3, 0.95, 1.2, C.sand, 0); slab(t, f.f, m + e * 1.6, g.y(6.7), 0.42, 1.05, 0.5, C.sand, 0); slab(t, f.f, m + e * 1.6, g.y(7.35), 0.42, 0.4, 0.95, C.sand, 0); slab(t, f.f, m + e * 1.0, g.y(1.75), 0.34, 4.95, 0.18, C.sand, 0); }
        slab(t, f.f, m, g.y(6.6), 2.6, 0.2, 0.26, C.sand, 0); ringSlab(t, f.f, m, g.y(5.68), 0.42, 0.5, 0.05, C.stone, -0.12, 16); drawHoistBeam(t, f, m, g.y(16.75), {c: C.stone, hookC: C.dark, reach: 1.0, hook: {}}); stoop(t, f.f, {t0: m - 1.5, t1: m + 1.5, top: g.y(1.6), depth: 1.6, flights: [{t: m - 1.5, dir: -1, n: 9}, {t: m + 1.5, dir: 1, n: 9}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 456: three broad bays of grey stone, high windows on the first floor over a low ground storey, panels between, a white lijst
    const c = [1.85, 5.45, 9.05], L = 10.9, w = 1.5;
    houses.push({k: 4, tag, at: line(q4, q5), wall: C.grey, pui: [g.y(3.4), C.grey],
      wins: [...cells(c, w, [g.p(3.95, 8.0)], SASH(2, 3, K)), ...cells(c, w, [g.p(9.65, 12.6), g.p(13.7, 15.85)], SASH(2, 2, K)), at(c[0], 1.5, [0.12, 3.35], SASH(3, 4, K)), ...cells(c.slice(1), 1.5, [[0.9, 3.35]], SASH(2, 2, K))],
      shell: {ridge: 19.6, eaves: g.y(18.1), run: 4, depth: 34}, cornice: {y: [g.y(16.4), g.y(17.65), g.y(18.1)], proj: 0.5, dentils: 0.2},
      extra: (t, f) => {
        longBand(t, f, 0, L, g.y(3.42), g.y(3.6), 0.14, C.grey); longBand(t, f, 0, L, g.y(3.6), g.y(3.72), 0.24, C.grey); longBand(t, f, 0, c[0] - 0.95, 0, 0.7, 0.1, C.hard); longBand(t, f, c[0] + 0.95, L, 0, 0.7, 0.1, C.hard); for (const s of c) for (const y of [8.02, 12.62, 15.87]) slab(t, f.f, s, g.y(y), w + 0.36, 0.16, 0.12, C.grey, 0); sills(t, f, c, w + 0.1, [9.65, 13.7], C.grey);
        for (const s of c) { slab(t, f.f, s, g.y(8.42), 1.6, 0.82, 0.05, C.grey, 0); slab(t, f.f, s, g.y(8.55), 1.3, 0.56, 0.05, C.grey, 0.05); windowRail(t, f, s, w, g.y(4.0), 0.45, C.iron, {out: 0.08, bars: 10}); } for (const s of [0.25, 3.15, 4.15, 6.75, 7.75, L - 0.25]) slab(t, f.f, s, g.y(3.72), 0.3, 12.65, 0.07, C.grey, 0); for (const s of [c[0] - 0.95, c[0] + 0.95]) slab(t, f.f, s, 0, 0.24, 3.6, 0.09, C.hard, 0);
      }});
  }
  const rings = [[q0, q1, [2.62, 6.62], [1.59, 7.71], [1.85, 7.95], [-0.62, 10.57], [-0.87, 10.33], [-3.1, 12.69], [-1.83, 13.89], [-1.59, 13.64], [-0.57, 14.6], [3.2, 10.6], [4.66, 11.97], [2.94, 13.79], [9.11, 19.61], [10.83, 17.79], [13.01, 19.85]], [q1, q2, [-2.0, 2.26], [2.62, 6.62]],
    [q2, q3, [-5.84, -3.43], [-2.56, -0.34], [-4.28, 1.48], [-4.72, 1.06], [-7.8, 4.34], [-8.6, 3.58], [-11.35, 6.5], [-8.01, 9.65], [-7.64, 10], [-4.89, 7.08], [-5.76, 6.26], [-2.0, 2.26]], [q3, q4, [-27.0, -8.27], [-13.38, 4.58], [-5.84, -3.43]], [q4, q5, [-27.45, -23.82], [-35, -15.81], [-27.0, -8.27]]] as number[][][];
  const row = source as unknown as RowSource;
  canalRow(b, {nativeRings: rings, surfaces: rings.flatMap(() => row.surfaces), surfacePand: rings.flatMap((_, k) => row.surfaces.map(() => k))}, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
