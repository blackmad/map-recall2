import type {BuildingTools} from './cultural-builders';
import {letters, poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {lumps, stoop, urn} from './canal-front-kit';
import {canalRow, onOnePlane, photoGrid, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-304-318-footprints.json';

/**
 * Herengracht 304 to 318, eight houses. 318 is Neo-Renaissance, red with white bands under a small stepped gable; 316 dark red, a round-topped hoist
 * dormer through its lijst; 314 (the cooking school La Cuisine Francaise) a wide neck under a half-round crown; 312 and 310 broad lijst fronts, one with a
 * balustraded attic, one with windows in its frieze; 308 a neck gable between carved wings, red loading doors under it; 306 near black over a rusticated
 * stone ground floor; 304 two bays wide. Places and heights off the boat of 22 January 2021 (TMX7316010203-001975_pano_0000_000478 to _000482), raised
 * 0.3 m to the pavement; doors and ground floors off the street cars of 2019 to 2025.
 */
const C = {red: 'brick', wine: 'ochre', taupe: 'red', brown: 'greyBrick', black: 'bronze', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', oak: 'blue', shutter: 'green'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, S = {edge: 0.12, bar: 0.05};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };
const tag = 'w02-93', g = photoGrid(0, 0.3), raw = source as unknown as RowSource, front = (k: number, a: number, z: number) => line(raw.nativeRings[k][a] as P2, raw.nativeRings[k][z] as P2);
const AT = [front(0, 5, 0), front(1, 1, 5), front(2, 10, 0), front(3, 6, 1), front(4, 4, 9), front(5, 13, 2), front(6, 8, 0), front(7, 3, 0)];
const rows = onOnePlane(raw, AT.map((l, k) => ({k, at: l})));
/** half a disc on the front, `r` across the bottom */
const dome = (r: number, h: number, n = 12): P2[] => Array.from({length: n + 1}, (_, i): P2 => [r * Math.cos(Math.PI * i / n), h * Math.sin(Math.PI * i / n)]);
/** A panelled door behind its opening, and its light's turned bars. */
const leafDoor = (t: BuildingTools, f: FR, s: number, w: number, y: P2, col: Col) => { slab(t, f.f, s, y[0] + 0.05, w - 0.14, y[1] - y[0] - 0.14, 0.04, col, -0.15); for (const [u, v] of [[0.08, 0.34], [0.5, 0.42]]) slab(t, f.f, s, y[0] + (y[1] - y[0]) * u, w * 0.55, (y[1] - y[0]) * v, 0.035, col, -0.115); };
const steps = (t: BuildingTools, f: FR, s: number, w: number, top: number, side: -1 | 1) => stoop(t, f.f, {t0: Math.max(0.05, s - w / 2 - 0.3), t1: Math.min(f.len - 0.05, s + w / 2 + 0.3), top, depth: 1.15, flights: [{t: side > 0 ? Math.min(f.len - 0.05, s + w / 2 + 0.3) : Math.max(0.05, s - w / 2 - 0.3), dir: side, n: 5}], stone: C.hard, rail: C.iron});

export function buildHerengracht304318(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 318: red and white, a stepped gable
    const F = AT[0], L = F.L, c = [1.0, 2.62, 4.2], w = 1.12, m = 2.62, st: [number, number][] = [[2.48, g.y(12.35)], [1.5, g.y(13.2)], [0.86, g.y(13.75)]], bands = [2.75, 3.45, 4.15, 4.8, 6.55, 7.25, 7.95, 9.35, 9.95, 10.55];
    houses.push({k: 0, tag, at: F, wall: C.red,
      wins: [...cells(c, w, [g.p(6.1, 8.35)], SASH(2, 1, {...S, bars: [1.55]})), ...cells(c, w, [g.p(8.95, 10.75)], SASH(2, 1, {...S, bars: [1.2]})), ...cells(c.slice(1), w, [g.p(2.25, 4.9)], SASH(1, 1, {...S, bars: [1.85]})), at(c[0], 1.0, [1.15, 3.6], DOOR()), at(c[0], 1.0, [3.75, 5.1], SASH(1, 1, S))],
      shell: {ridge: g.y(14.0), depth: 11.4},
      gable: {axis: m, neckHalf: 0.86, shoulderY: g.y(11.4), clawTopY: st[2][1], corniceY: st[2][1], corniceH: 0.1, corniceHalf: 0.9, apexY: st[2][1] + 0.6, footY: g.y(11.1), step: {steps: st, coping: 0.14, lights: [{s: m, w: 0.78, y: g.p(11.7, 12.75)}]}},
      extra: (t, f) => {
        const gaps: P2[] = [[0, c[0] - w / 2 - 0.02], [c[0] + w / 2 + 0.02, c[1] - w / 2 - 0.02], [c[1] + w / 2 + 0.02, c[2] - w / 2 - 0.02], [c[2] + w / 2 + 0.02, L]];
        for (const y of bands) for (const [a, z] of gaps) longBand(t, f, a, z, g.y(y), g.y(y) + 0.17, 0.05, C.stone);
        for (const y of [5.75, 8.72, 11.05]) longBand(t, f, 0, L, g.y(y), g.y(y) + 0.2, 0.14, C.stone); longBand(t, f, 0, L, 2.1, 2.3, 0.14, C.stone); longBand(t, f, 0, L, 0.05, 1.0, 0.07, C.hard);
        for (const y of [4.95, 8.4, 10.8]) for (const s of c) for (const q of [-0.5, 0, 0.5]) slab(t, f.f, s + q, g.y(y), 0.2, 0.3, q ? 0.09 : 0.14, C.stone, 0);
        for (const e of [-1, 1]) { slab(t, f.f, m + e * 0.62, g.y(11.6), 0.24, 1.9, 0.12, C.stone, 0); lumps(t, f.f, m + e * 1.15, g.y(13.45), 0.05, [[0, 0, 0.24, 1, 1, 0.5]], C.stone); urn(t, f.f, m + e * 2.25, st[0][1] + 0.12, 0.7, C.stone, -0.15); }
        slab(t, f.f, m, g.y(13.45), 1.9, 0.14, 0.28, C.stone, 0); poly(t, f.f, m, st[2][1] + 0.1, [[1.02, 0], [0, 0.6], [-1.02, 0]], 0.62, C.stone, -0.45); slab(t, f.f, m, st[2][1] + 0.65, 0.13, 0.65, 0.13, C.stone, -0.15); lumps(t, f.f, m, st[2][1] + 1.35, -0.15, [[0, 0, 0.11]], C.stone);
        leafDoor(t, f, c[0], 1.0, [1.15, 3.6], C.oak); steps(t, f, c[0], 1.0, 1.1, 1);
      }});
  }
  { // ---- 316: dark red, the round dormer through the lijst
    const F = AT[1], L = F.L, c = [0.98, 2.62, 4.27], w = 1.14, y: [number, number, number] = [g.y(14.1), g.y(14.65), g.y(15.1)];
    houses.push({k: 1, tag, at: F, wall: C.wine,
      wins: [...cells(c, w, [g.p(6.45, 8.75)], SASH(1, 1, {...S, bars: [1.5]})), ...cells(c, w, [g.p(9.7, 11.25)], SASH(1, 1, {...S, bars: [1.0]})), ...cells(c, w, [g.p(12.25, 13.6)], SASH(1, 1, {...S, bars: [0.85]})), ...cells(c.slice(0, 2), w, [[1.95, 5.6]], SASH(2, 1, {...DF, bars: [2.5]})), at(c[2], 1.1, [1.3, 3.2], DOOR()), at(c[2], 1.1, [3.35, 5.65], SASH(2, 2, S)), ...cells(c.slice(0, 2), 0.95, [[0.3, 1.1]], SASH(3, 1, DF))],
      shell: {ridge: 16.4, eaves: y[2] - 0.05, run: 3, depth: 11.6}, cornice: {y, proj: 0.42},
      extra: (t, f) => {
        sills(t, f, c, w, [6.45, 9.7, 12.25], C.stone); longBand(t, f, 0, 3.55, 1.62, 1.82, 0.12, C.stone); longBand(t, f, 0, 3.5, 0.05, 1.62, 0.05, C.stone);
        slab(t, f.f, c[1], y[0] + 0.1, 1.3, 1.45, 1.7, C.wine, -1.15); poly(t, f.f, c[1], y[0] + 1.55, dome(0.65, 0.6), 1.7, C.wine, -1.15); poly(t, f.f, c[1], y[0] + 1.55, [...dome(0.78, 0.74), ...dome(0.62, 0.58).reverse()], 1.75, C.stone, -1.12);
        for (const e of [-1, 1]) slab(t, f.f, c[1] + e * 0.6, y[0] + 0.1, 0.13, 1.45, 0.05, C.stone, 0.55); slab(t, f.f, c[1], y[0] + 0.25, 0.85, 1.35, 0.05, C.iron, 0.55); slab(t, f.f, c[1], y[0] + 2.2, 0.42, 0.4, 0.5, C.stone, 0.1); drawHoistBeam(t, f, c[1], y[0] + 1.75, {c: C.stone, hookC: C.iron});
        ringSlab(t, f.f, c[2], 3.85, 0.17, 0.24, 0.035, C.stone, -0.1, 14); leafDoor(t, f, c[2], 1.1, [1.3, 3.2], C.oak); steps(t, f, c[2], 1.1, 1.25, 1);
      }});
  }
  { // ---- 314: the wide neck under a half-round crown
    const F = AT[2], L = F.L, m = L / 2, c = [m - 1.95, m, m + 1.95], w = 1.3, sh = g.y(12.25), K = g.y(14.2), H = 2.72;
    houses.push({k: 2, tag, at: F, wall: C.taupe,
      wins: [...cells(c, w, [g.p(6.0, 8.45)], SASH(2, 1, {...S, bars: [1.55]})), ...cells(c, w, [g.p(9.3, 10.8)], SASH(2, 1, {...S, bars: [1.0]})), ...cells(c.slice(0, 2), w, [[2.0, 5.2]], SASH(1, 1, {...DF, bars: [2.05]})), at(c[2], 1.25, [1.2, 3.55], DOOR()), at(c[2], 1.25, [3.75, 5.2], SASH(1, 1, DF)), ...cells(c.slice(0, 2), 1.05, [[0.15, 1.0]], SASH(4, 1, DF))],
      shell: {ridge: g.y(14.6), depth: 11.2},
      gable: {axis: m, neckHalf: H, shoulderY: sh, clawTopY: K, corniceY: K, corniceH: 0.1, corniceHalf: H, apexY: K + 0.5, footY: g.y(11.35), step: {steps: [[H, K]], swept: true, coping: 0.1, lights: [{s: m, w: 1.3, y: g.p(11.6, 12.9)}]}},
      extra: (t, f) => {
        sills(t, f, c, w, [6.0, 9.3], C.stone); for (const s of c) windowRail(t, f, s, w, g.y(6.05), 0.5, C.iron, {out: 0.1, bars: 10, rings: true}); longBand(t, f, 0, 4.4, 1.72, 1.95, 0.14, C.hard); longBand(t, f, 0, 4.4, 0.05, 1.72, 0.05, C.hard);
        // the lijst on the neck, broken by the round crown with its rim and shell
        for (const [y0, y1, d] of [[0, 0.16, 0.12], [0.16, 0.42, 0.06], [0.42, 0.56, 0.3], [0.56, 0.72, 0.44]]) { longBand(t, f, m - H - 0.05, m - 1.7, K + y0, K + y1, d, C.stone); longBand(t, f, m + 1.7, m + H + 0.05, K + y0, K + y1, d, C.stone); }
        poly(t, f.f, m, K, dome(1.78, 1.9, 18), 0.5, C.stone, -0.42); poly(t, f.f, m, K, [...dome(1.86, 1.98, 18), ...dome(1.55, 1.66, 18).reverse()], 0.34, C.stone, 0); for (let i = 1; i < 8; i++) { const a = Math.PI * i / 8; lumps(t, f.f, m + 0.95 * Math.cos(a), K + 0.35 + 0.8 * Math.sin(a), 0.06, [[0, 0, 0.17, 1, 1, 0.5]], C.stone); }
        slab(t, f.f, m, K + 0.55, 0.42, 0.42, 0.95, C.stone, 0); slab(t, f.f, m, K + 0.36, 0.14, 0.2, 0.8, C.dark, 0);
        // carved figures on the shoulders
        for (const e of [-1, 1]) lumps(t, f.f, m + e * (H + 0.2), sh, -0.12, [[0, 0.3, 0.32, 1, 1, 0.7], [-e * 0.02, 0.75, 0.25, 0.9, 1.3, 0.8], [-e * 0.06, 1.25, 0.2, 1, 1.2, 0.8], [-e * 0.05, 1.65, 0.17]], C.stone);
        for (const s of c.slice(0, 2)) letters(t, f.f, 'LA CUISINE FRANCAISE', s, 3.55, -0.1, 0.0085, 0.01, C.stone); for (let i = 0; i < 2; i++) for (const e of [-1, 1]) poly(t, f.f, c[2], 4.48, e > 0 ? [[0.55, 0.6], [0.5, 0.63], [-0.55, -0.6], [-0.5, -0.63]] : [[-0.5, 0.63], [-0.55, 0.6], [0.5, -0.63], [0.55, -0.6]], 0.03, C.dark, -0.1);
        slab(t, f.f, c[2] - 0.95, 4.35, 0.32, 0.5, 0.32, C.iron, 0.12); slab(t, f.f, c[2] - 0.95, 4.2, 0.05, 0.05, 0.3, C.iron, 0); leafDoor(t, f, c[2], 1.25, [1.2, 3.55], C.oak); steps(t, f, c[2], 1.25, 1.15, -1);
      }});
  }
  { // ---- 312: broad, an attic over the lijst
    const F = AT[3], L = F.L, c = [1.17, 3.17, 5.12], w = 1.28, y: [number, number, number] = [g.y(14.55), g.y(15.3), g.y(15.8)], A = y[2];
    houses.push({k: 3, tag, at: F, wall: C.brown,
      wins: [...cells(c, w, [g.p(5.75, 8.2)], SASH(2, 1, {...DF, bars: [1.7]})), ...cells(c, w, [g.p(9.0, 11.1)], SASH(2, 1, {...DF, bars: [1.45]})), ...cells(c, w, [g.p(11.95, 13.75)], SASH(2, 1, {...DF, bars: [1.25]})), ...cells(c.slice(1), w, [[2.05, 5.0]], SASH(1, 1, {...DF, bars: [2.05]})), at(c[0], 1.1, [1.45, 3.45], DOOR()), at(c[0], 1.1, [3.7, 5.05], SASH(2, 1, S)), ...cells(c.slice(1), 1.0, [[0.25, 0.95]], SASH(4, 1, DF))],
      shell: {ridge: 17.9, eaves: A - 0.05, run: 3.4, depth: 11.7}, cornice: {y, proj: 0.5},
      extra: (t, f) => {
        for (const v of [5.75, 9.0, 11.95]) { sills(t, f, c, w, [v], C.stone); for (const s of c) { const h = v === 5.75 ? 2.45 : v === 9 ? 2.1 : 1.8; for (const e of [-1, 1]) slab(t, f.f, s + e * (w / 2 + 0.05), g.y(v), 0.1, h, 0.05, C.stone, 0); slab(t, f.f, s, g.y(v) + h, w + 0.2, 0.1, 0.05, C.stone, 0); } }
        slab(t, f.f, L / 2, A, L - 0.1, 0.85, 0.35, C.stone, -0.35); slab(t, f.f, L / 2, A + 0.85, L, 0.13, 0.52, C.stone, -0.42); for (const s of [0.3, L / 2, L - 0.3]) slab(t, f.f, s, A, 0.42, 0.85, 0.07, C.stone, 0); for (const s of [L / 4 + 0.08, 3 * L / 4 - 0.08]) slab(t, f.f, s, A + 0.2, L / 2 - 1.05, 0.45, 0.04, C.stone, 0);
        longBand(t, f, 0, L, 1.05, 1.3, 0.12, C.hard); leafDoor(t, f, c[0], 1.1, [1.45, 3.45], C.oak); slab(t, f.f, c[0], 3.45, 1.35, 0.24, 0.12, C.stone, 0); steps(t, f, c[0], 1.1, 1.4, 1);
      }});
  }
  { // ---- 310: windows in the frieze
    const F = AT[4], L = F.L, c = [1.13, 3.12, 5.07], w = 1.26, y: [number, number, number] = [g.y(13.9), g.y(14.95), g.y(15.4)];
    houses.push({k: 4, tag, at: F, wall: C.black,
      wins: [...cells(c, w, [g.p(5.45, 7.65)], SASH(1, 1, {...S, bars: [1.45]})), ...cells(c, w, [g.p(8.5, 10.45)], SASH(1, 1, {...S, bars: [1.3]})), ...cells(c, w, [g.p(11.15, 12.9)], SASH(1, 1, {...S, bars: [1.15]})), ...cells(c.slice(0, 2), w, [[1.75, 4.6]], SASH(1, 1, {...S, bars: [2.0]})), at(c[2], 1.2, [1.2, 3.35], DOOR()), at(c[2], 1.2, [3.5, 4.75], SASH(1, 1, S))],
      shell: {ridge: 16.4, eaves: y[2] - 0.05, run: 3, depth: 11.2}, cornice: {y, proj: 0.46},
      extra: (t, f) => {
        sills(t, f, c, w, [5.45, 8.5, 11.15], C.stone); for (const s of c) faceWindow(t, f, s, y[0] + 0.24, 1.02, 0.42, 0.06, {frame: C.stone, dark: C.glass});
        longBand(t, f, 0, 4.2, 1.35, 1.55, 0.12, C.hard); longBand(t, f, 0, 4.2, 0.05, 1.35, 0.05, C.hard); ringSlab(t, f.f, c[2], 4.12, 0.36, 0.42, 0.035, C.stone, -0.1, 14); for (let i = 0; i < 4; i++) { const a = Math.PI * i / 4; poly(t, f.f, c[2], 4.12, [[0.4 * Math.cos(a) - 0.02 * Math.sin(a), 0.4 * Math.sin(a) + 0.02 * Math.cos(a)], [-0.4 * Math.cos(a) - 0.02 * Math.sin(a), -0.4 * Math.sin(a) + 0.02 * Math.cos(a)], [-0.4 * Math.cos(a) + 0.02 * Math.sin(a), -0.4 * Math.sin(a) - 0.02 * Math.cos(a)], [0.4 * Math.cos(a) + 0.02 * Math.sin(a), 0.4 * Math.sin(a) - 0.02 * Math.cos(a)]], 0.03, C.stone, -0.1); }
        slab(t, f.f, 3.1, y[2], 0.32, 0.75, 0.32, C.brown, -0.7); leafDoor(t, f, c[2], 1.2, [1.2, 3.35], C.oak); steps(t, f, c[2], 1.2, 1.15, -1);
      }});
  }
  { // ---- 308: the neck gable, red loading doors
    const F = AT[5], L = F.L, m = L / 2, c = [m - 1.58, m, m + 1.58], w = 1.14, sh = g.y(10.65);
    houses.push({k: 5, tag, at: F, wall: C.wine,
      wins: [...cells(c, w, [g.p(5.5, 7.55)], SASH(2, 1, {...S, bars: [1.4]})), ...cells([c[0], c[2]], w, [g.p(8.55, 10.1)], SASH(1, 1, {...S, bars: [0.85]})), at(m, 1.12, g.p(8.3, 10.1), SASH(2, 1, {...S, bars: [1.1]}), {shutters: {c: C.shutter} as Win['shutters']}), ...cells(c.slice(1), w, [[1.7, 4.75]], SASH(1, 1, {...S, bars: [1.95]})), at(c[0], 1.05, [1.25, 3.05], DOOR()), at(c[0], 1.05, [3.3, 4.75], SASH(1, 1, S)), ...cells(c.slice(1), 0.9, [[0.2, 1.1]], SASH(3, 1, DF))],
      shell: {ridge: g.y(13.2), depth: 11.4},
      gable: {axis: m, neckHalf: 0.98, shoulderY: sh, footY: g.y(10.45), clawTopY: g.y(12.7), corniceY: g.y(12.95), corniceH: 0.18, corniceHalf: 1.15, apexY: g.y(13.8), crown: 'segment', hoist: g.y(12.4), neck: {shell: true, scroll: 0.42, wingTop: 0.2, ledge: true}},
      extra: (t, f) => {
        // the loft doors, painted as an hourglass
        const y0 = g.y(10.8), h = 1.3, q = 0.5; slab(t, f.f, m, y0 - 0.06, 1.14, h + 0.14, 0.05, C.stone, 0); poly(t, f.f, m, y0, [[q, 0], [0, h / 2], [-q, 0]], 0.03, C.shutter, 0.05); poly(t, f.f, m, y0, [[q, h], [-q, h], [0, h / 2]], 0.03, C.shutter, 0.05); slab(t, f.f, m, y0 - 0.16, 1.24, 0.1, 0.12, C.stone, 0);
        sills(t, f, c, w, [5.5], C.dark); sills(t, f, [c[0], c[2]], w, [8.55], C.stone); longBand(t, f, 1.6, L, 1.25, 1.42, 0.12, C.hard); longBand(t, f, 1.6, L, 0.05, 1.25, 0.05, C.hard); leafDoor(t, f, c[0], 1.05, [1.25, 3.05], C.dark); slab(t, f.f, c[0], 3.05, 1.3, 0.24, 0.14, C.stone, 0); steps(t, f, c[0], 1.05, 1.2, -1);
      }});
  }
  { // ---- 306: near black over rusticated stone
    const F = AT[6], L = F.L, m = L / 2, c = [m - 1.08, m + 1.08], w = 1.36, y: [number, number, number] = [g.y(12.6), g.y(13.25), g.y(13.8)], P = g.y(4.75);
    houses.push({k: 6, tag, at: F, wall: C.black, pui: [P, C.stone],
      wins: [...cells(c, w, [g.p(7.5, 9.45), g.p(5.05, 7.0)], SASH(2, 1, {...DF, bars: [1.45]})), at(m, 1.32, g.p(10.75, 12.35), SASH(2, 1, {...S, bars: [1.1]})), at(c[0], 1.6, [1.9, 4.35], SASH(1, 1, {...DF, bars: [1.45]}), {head: {spring: 4.1, segmental: true}}), at(c[1], 1.6, [1.25, 4.35], SASH(2, 1, {...DF, bars: [2.05]}), {head: {spring: 4.1, segmental: true}})],
      shell: {ridge: 15.2, eaves: y[2] - 0.05, run: 2.6, hip: {left: 1.6, right: 1.6}, depth: 11.6}, cornice: {y, proj: 0.5},
      extra: (t, f) => {
        for (const s of [m - 1.95, m + 1.95]) { slab(t, f.f, s, g.y(10.8), 0.86, 1.5, 0.05, C.iron, 0); slab(t, f.f, s, g.y(10.68), 0.95, 0.1, 0.14, C.stone, 0); }
        sills(t, f, c, w, [7.5], C.stone); sills(t, f, [m], 1.32, [10.75], C.stone); for (const s of c) windowRail(t, f, s, w, g.y(7.55), 0.5, C.iron, {out: 0.1, bars: 10, rings: true}); windowRail(t, f, m, 1.32, g.y(10.8), 0.45, C.iron, {out: 0.1, bars: 10});
        // rusticated blocks on the piers, a fan of stones over each opening
        for (const [s, q] of [[0.36, 0.6], [m, 0.46], [L - 0.36, 0.6]]) for (let i = 0; i < 9; i++) slab(t, f.f, s, 0.75 + 0.42 * i, q + (i % 2 ? 0.1 : 0), 0.36, 0.09, C.stone, 0);
        for (const s of c) for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.2; poly(t, f.f, s, 0, [[-3 * 0.23 + i * 0.23 + 0.1, 4.42 - Math.abs(i - 3) * 0.03], [-3 * 0.23 + i * 0.23 + 0.1 + a * 0.35, 4.95], [-3 * 0.23 + i * 0.23 - 0.1 + a * 0.35, 4.95], [-3 * 0.23 + i * 0.23 - 0.1, 4.42 - Math.abs(i - 3) * 0.03]], 0.1, C.stone, 0); }
        longBand(t, f, 0, L, P - 0.05, P + 0.14, 0.18, C.stone); longBand(t, f, 0, L, 0.05, 0.7, 0.12, C.hard); for (const e of [-1, 1]) { slab(t, f.f, c[1] + e * 0.37, 1.35, 0.6, 1.85, 0.05, C.iron, -0.11); ringSlab(t, f.f, c[1] + e * 0.37, 2.6, 0.1, 0.24, 0.04, C.dark, -0.06, 10); }
        stoop(t, f.f, {t0: c[1] - 0.95, t1: c[1] + 0.95, top: 1.2, depth: 1.0, flights: [{t: c[1] - 0.95, dir: -1, n: 5}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 304: two bays
    const F = AT[7], L = F.L, c = [0.86, 2.24], w = 1.04, y: [number, number, number] = [g.y(10.75), g.y(11.2), g.y(11.55)], P = g.y(4.75);
    houses.push({k: 7, tag, at: F, wall: C.brown, pui: [P, C.stone],
      wins: [...cells(c, w, [g.p(5.15, 6.95)], SASH(3, 4, {edge: 0.1, bar: 0.035})), ...cells(c, w, [g.p(7.95, 9.75)], SASH(3, 4, {edge: 0.1, bar: 0.035})), at(1.0, 1.55, [2.3, 4.4], SASH(3, 1, {...DF, bars: [1.0]})), at(2.45, 0.82, [0.35, 2.85], DOOR()), at(2.45, 0.82, [3.3, 4.4], SASH(1, 1, DF)), at(1.0, 1.5, [0.2, 0.85], SASH(6, 1, DF))],
      shell: {ridge: g.y(12.25), eaves: g.y(12.2), run: 0.4, depth: 11.2}, cornice: {y, proj: 0.4},
      extra: (t, f) => { sills(t, f, c, w, [5.15, 7.95], C.stone); longBand(t, f, 0, L, g.y(11.55), g.y(12.0), 0.06, C.stone); longBand(t, f, 0, L, g.y(12.0), g.y(12.27), 0.22, C.stone); slab(t, f.f, 1.0, 1.3, 1.5, 0.62, 0.05, C.brown, 0); longBand(t, f, 0, L, P, P + 0.13, 0.2, C.stone); slab(t, f.f, 1.0, 2.14, 1.65, 0.13, 0.16, C.dark, 0); }});
  }
  canalRow(b, rows, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
