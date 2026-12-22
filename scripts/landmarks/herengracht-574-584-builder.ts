import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {leaf, volute} from './canal-gables';
import {balustradeRun, lumps, stoop, urn} from './canal-front-kit';
import {canalRow, photoGrid, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-574-584-footprints.json';

/**
 * Herengracht 584 down to 574, seen from the canal left to right: five houses joined behind their fronts into one building. Places and
 * heights off the boat of 22 January 2021 (TMX7316010203-001975_pano_0000_000014 to 000019, and 000628 to 000631 from the other lane of the
 * canal, whose heights read 0.45 m higher); basements and the great stoop off the car of April 2020. The cuts between the houses stand where
 * the outline's own corners at the back meet their party walls.
 */
const C = {brown: 'brick', red: 'ochre', plaster: 'pink', blue: 'copper', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark}, FD = {frame: C.frame, dark: C.dark}, E = {edge: 0.1}, W = {edge: 0.16};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-343', arc = (q: number, h = q, n = 14) => Array.from({length: n + 1}, (_, i): [number, number] => [q * Math.cos(Math.PI * i / n), h * Math.sin(Math.PI * i / n)]);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, y - 0.14, w + 0.16, 0.13, 0.1, col, 0); };

export function buildHerengracht574584(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], Q = (s: number): [number, number] => [20.55 - 0.9572 * s, -17.76 + 0.2891 * s], cut = [0, 15.1, 29.72, 37.45, 52.85, 59.81], [q0, q1, q2, q3, q4, q5] = cut.map(Q), g = photoGrid(0, 0.5), h = photoGrid(0, 0.05);
  { // ---- 584 and 582: a double house of six bays, two doors, a tall white lijst with a small light over every bay, one hoist dormer, a broad chimney
    const c = [1.32, 3.7, 6.08, 9.02, 11.38, 13.75], L = 15.1, w = 1.42;
    houses.push({k: 0, tag, at: line(q0, q1), wall: C.brown,
      wins: [...cells(c, w, [g.p(4.3, 7.65), g.p(9.05, 11.75), g.p(12.6, 14.35)], SASH(2, 2, E)), ...cells([c[0], c[1]], w, [g.p(1.5, 3.6)], SASH(2, 1, E)), ...cells([c[4], c[5]], w, [g.p(1.1, 3.6)], SASH(2, 2, E)), ...cells([c[2], c[3]], w, [[0.75, 3.35]], DOOR()), ...cells([c[2], c[3]], w, [[3.45, 4.1]], SASH(4, 1)), ...cells([c[0], c[1]], 1.3, [[0.25, 0.95]], SASH(4, 1))],
      shell: {ridge: g.y(18.4), eaves: g.y(17.45), run: 3, depth: 30}, cornice: {y: [g.y(15.45), g.y(16.95), g.y(17.45)], proj: 0.65, dentils: 0.42},
      extra: (t, f) => {
        for (const s of c) { slab(t, f.f, s, g.y(15.98), 0.62, 0.62, 0.05, C.stone, 0.08); slab(t, f.f, s, g.y(16.05), 0.45, 0.46, 0.06, C.dark, 0.12); } longBand(t, f, 0, L, g.y(15.72), g.y(15.86), 0.12, C.stone); sills(t, f, c, w, [4.3, 9.05, 12.6].map(g.y), C.hard);
        for (const s of c.slice(3)) for (const y of [4.45, 9.2]) windowRail(t, f, s, w - 0.05, g.y(y), 0.62, C.iron, {out: 0.1, bars: 9}); for (const s of [c[2], c[3]]) slab(t, f.f, s, 0, 1.8, 0.7, 0.55, C.hard, 0);
        slab(t, f.f, 10.35, g.y(17.45), 1.5, 1.75, 1.8, C.stone, -1.75); faceWindow(t, f, 10.35, g.y(17.6), 1.0, 1.35, 0.05, FD); for (const e of [-1, 1] as const) volute(t, f.f, 10.35 + e * 0.88, g.y(17.68), 0.2, e, C.stone, {out: 0.02, d: 0.08, back: 0.1}); poly(t, f.f, 10.35, g.y(19.2), [[0.9, 0], [0.12, 0.45], [-0.12, 0.45], [-0.9, 0]], 1.8, C.stone, -1.6); slab(t, f.f, 10.35, g.y(19.5), 0.26, 0.6, 0.4, C.stone, -0.2); drawHoistBeam(t, f, 10.35, g.y(19.8), {c: C.stone, hookC: C.dark, reach: 1.1, out: 0.1, hook: {}});
        slab(t, f.f, 2.65, g.y(17.45), 0.9, 0.95, 1.4, C.stone, -1.6); faceWindow(t, f, 2.65, g.y(17.5), 0.5, 0.6, -0.2, FD); for (const [s, r, z] of [[13.95, 1.15, 20.3], [0.6, 0.9, 18.95]]) { slab(t, f.f, s, g.y(17.5), r, z - 17.5, 1.2, C.brown, -3.4); slab(t, f.f, s, g.y(z), r + 0.12, 0.14, 1.32, C.hard, -3.46); }
      }});
  }
  { // ---- 580: five bays of red brick, a blue stone door bay two storeys high with a figure on either side, an open balustrade, a double stoop
    const D = 7.34, c = [1.83, 4.4, D, 10.28, 12.8], L = 14.62, side = c.filter(s => s !== D), w = 1.32, K = (r: number) => SASH(3, r, W);
    houses.push({k: 1, tag, at: line(q1, q2), wall: C.red, pui: [g.y(1.5), C.hard],
      wins: [...cells(side, w, [g.p(2.15, 5.8)], K(6)), ...cells(side, w, [g.p(7.0, 9.6)], K(4)), ...cells(c, w, [g.p(10.55, 12.05)], SASH(3, 2, W)), at(D, w, g.p(7.0, 9.5), K(4)), at(D, 1.45, [g.y(1.6), g.y(4.25)], DOOR()), at(D, 1.45, g.p(4.4, 5.7), SASH(5, 3, {edge: 0.12})), ...cells(side, 1.25, [[0.35, 1.8]], SASH(4, 2))],
      shell: {ridge: g.y(14.6), eaves: g.y(13.85), run: 4, depth: 30}, cornice: {y: [g.y(12.45), g.y(13.4), g.y(13.85)], proj: 0.6, dentils: 0.4},
      extra: (t, f) => {
        sills(t, f, side, w + 0.2, [2.1, 6.95].map(g.y), C.hard); sills(t, f, c, w + 0.2, [g.y(10.5)], C.hard); longBand(t, f, 0, D - 1.7, g.y(1.42), g.y(1.62), 0.1, C.hard); longBand(t, f, D + 1.7, L, g.y(1.42), g.y(1.62), 0.1, C.hard);
        // the balustrade: open over each bay, a pier between, an urn on the inner piers
        let from = 0; for (const s of c) { slab(t, f.f, (from + s - 0.8) / 2, g.y(13.85), s - 0.8 - from, 0.85, 0.24, C.stone, 0); balustradeRun(t, f.f, s - 0.8, s + 0.8, g.y(13.85), {h: 0.75, col: C.stone, out: 0.22, bays: 1, pitch: 0.2}); from = s + 0.8; } slab(t, f.f, (from + L) / 2, g.y(13.85), L - from, 0.85, 0.24, C.stone, 0); longBand(t, f, 0, L, g.y(14.6), g.y(14.74), 0.34, C.stone); for (const s of [3.1, 11.55]) urn(t, f.f, s, g.y(14.74), 0.8, C.stone, 0.1);
        // the door bay
        for (const e of [-1, 1] as const) { slab(t, f.f, D + e * 1.12, g.y(1.5), 0.6, 4.7, 0.2, C.blue, 0); slab(t, f.f, D + e * 1.12, g.y(1.5), 0.72, 0.5, 0.28, C.blue, 0); slab(t, f.f, D + e * 0.98, g.y(6.75), 0.34, 3.0, 0.16, C.blue, 0); lumps(t, f.f, D + e * 1.42, g.y(7.2), 0.18, [[0, 0, 0.24, 1, 1.3, 0.9], [e * -0.05, 0.42, 0.14], [e * 0.18, -0.12, 0.2, 1.2, 0.8, 0.9]], C.blue); } slab(t, f.f, D, g.y(5.82), 1.7, 0.4, 0.2, C.blue, 0); slab(t, f.f, D, g.y(6.2), 3.2, 0.26, 0.32, C.blue, 0); slab(t, f.f, D, g.y(6.46), 3.6, 0.26, 0.55, C.blue, 0); slab(t, f.f, D, g.y(9.72), 2.45, 0.2, 0.2, C.blue, 0); slab(t, f.f, D, g.y(9.92), 2.75, 0.22, 0.38, C.blue, 0);
        stoop(t, f.f, {t0: D - 1.5, t1: D + 1.5, top: g.y(1.5), depth: 1.7, flights: [{t: D - 1.5, dir: -1, n: 10}, {t: D + 1.5, dir: 1, n: 10}], stone: C.hard, rail: C.iron}); slab(t, f.f, D, 0.1, 1.0, 1.45, 0.05, C.iron, 1.7);
      }});
  }
  { // ---- 578: narrow and tall, small white panes, the hoist windows blue-black, a white parapet that arches over a round-headed loft light
    const c = [1.42, 3.95, 6.45], m = 3.95, L = 7.73, w = 1.42, P = (r: number) => SASH(5, r, {edge: 0.09, bar: 0.035}), y0 = h.y(16.85), y1 = h.y(18.05), r = 0.66, loft = h.y(17.55);
    houses.push({k: 2, tag, at: line(q2, q3), wall: C.brown, pui: [h.y(1.85), C.hard],
      wins: [...cells(c, w, [h.p(2.65, 6.05)], P(8)), ...cells(c, w, [h.p(7.35, 10.1)], P(6)), ...cells([c[0], c[2]], w, [h.p(11.3, 13.35), h.p(14.45, 16.15)], P(4)), ...cells([m], w, [h.p(11.1, 13.35), h.p(14.25, 16.1)], SASH(2, 3, W)), ...cells([c[0], c[1]], 1.3, [[0.35, 1.6]], SASH(5, 2)), at(c[2], 0.95, [0.12, 1.6], DOOR())],
      shell: {ridge: h.y(18.2), eaves: y0 + 0.1, run: 5, depth: 30},
      extra: (t, f) => {
        sills(t, f, c, w, [2.65, 7.35].map(h.y), C.frame); const R = 1.55, up: [number, number][] = arc(R, 1.35).map(([x, y]) => [x, y1 + y] as [number, number]);
        poly(t, f.f, m, 0, [[L / 2 - 0.07, y0], [L / 2 - 0.07, y1], ...up, [-L / 2 - 0.05, y1], [-L / 2 - 0.05, y0]].map(([x, y]): [number, number] => [Math.max(-m + 0.02, Math.min(L - m - 0.02, x)), y]), 0.55, C.stone, -0.45); longBand(t, f, 0, L, y0, y0 + 0.16, 0.2, C.stone);
        for (const [a, z] of [[0, m - R], [m + R, L]]) { longBand(t, f, a, z, y1 - 0.1, y1 + 0.08, 0.26, C.stone); longBand(t, f, a, z, y1 + 0.08, y1 + 0.26, 0.42, C.stone); } poly(t, f.f, m, y1 - 0.06, [...arc(R + 0.24, 1.55), ...arc(R - 0.02, 1.33).reverse()], 0.85, C.stone, -0.45); poly(t, f.f, m, y1 - 0.06, [...arc(R - 0.2, 1.15), ...arc(R - 0.34, 1.0).reverse()], 0.1, C.stone, 0.1);
        poly(t, f.f, m, 0, [[r + 0.13, y0 + 0.2], [r + 0.13, loft], ...arc(r + 0.13).slice(1, -1).map(([x, y]): [number, number] => [x, loft + y]), [-r - 0.13, loft], [-r - 0.13, y0 + 0.2]], 0.06, C.stone, 0.1); poly(t, f.f, m, 0, [[r, y0 + 0.24], [r, loft], ...arc(r).slice(1, -1).map(([x, y]): [number, number] => [x, loft + y]), [-r, loft], [-r, y0 + 0.24]], 0.04, C.dark, 0.16);
        slab(t, f.f, m, h.y(19.25), 0.72, 0.85, 0.5, C.stone, -0.3); poly(t, f.f, m, h.y(20.1), arc(0.42, 0.38), 0.5, C.stone, -0.3); for (const e of [-1, 1] as const) { volute(t, f.f, m + e * 0.62, h.y(19.55), 0.26, e, C.stone, {out: 0.12, d: 0.1, back: 0.2}); leaf(t, f.f, m + e * 0.95, h.y(19.05), 0.7, 0.3, e > 0 ? 2.2 : 0.94, 0.12, C.stone, 0.3, 0.2); } drawHoistBeam(t, f, m, h.y(19.6), {c: C.stone, hookC: C.dark, reach: 1.0, out: 0.2, hook: {}}); slab(t, f.f, m, h.y(6.5), 0.5, 0.42, 0.05, C.stone, 0);
      }});
  }
  { // ---- 576: five white plastered bays, dark sashes, sills on brackets, a canopy at the middle, lying attic lights over the lijst
    const c = [1.97, 4.55, 7.75, 10.88, 13.45], L = 15.4, m = c[2], w = 1.32, K = SASH(2, 2, {frame: C.dark, edge: 0.07});
    houses.push({k: 3, tag, at: line(q3, q4), wall: C.plaster, pui: [g.y(2.45), C.hard],
      wins: [...cells(c, w, [g.p(2.7, 6.0)], SASH(2, 3, {frame: C.dark, edge: 0.07})), ...cells(c, w, [g.p(7.3, 9.6), g.p(10.4, 12.0)], K), ...cells(c.filter(s => s !== m), 1.25, [[0.55, 2.0]], SASH(4, 2, DF), 0.22), at(m, 1.4, [0.12, 2.3], DOOR(undefined), {head: {spring: 2.05, segmental: true}})],
      shell: {ridge: g.y(15.45), eaves: g.y(13.95), run: 0.45, depth: 34}, cornice: {y: [g.y(12.65), g.y(13.55), g.y(13.95)], proj: 0.5, colour: C.plaster},
      extra: (t, f) => {
        longBand(t, f, 0, L, g.y(2.3), g.y(2.55), 0.14, C.hard); for (const s of c) { for (const [y, z] of [[2.62, 6.12], [7.22, 9.72], [10.3, 12.12]]) { for (const e of [-1, 1]) slab(t, f.f, s + e * (w / 2 + 0.11), g.y(y), 0.16, z - y, 0.05, C.plaster, 0); slab(t, f.f, s, g.y(z), w + 0.44, 0.13, 0.12, C.plaster, 0); } slab(t, f.f, s, g.y(10.18), w + 0.4, 0.12, 0.12, C.plaster, 0); }
        for (const s of c) if (s !== m) { slab(t, f.f, s, g.y(7.0), 1.95, 0.18, 0.3, C.plaster, 0); for (const e of [-0.72, 0.72]) { slab(t, f.f, s + e, g.y(6.72), 0.18, 0.28, 0.22, C.plaster, 0); } } slab(t, f.f, m, g.y(6.45), 3.4, 0.18, 0.36, C.plaster, 0); slab(t, f.f, m, g.y(6.63), 3.7, 0.18, 0.52, C.plaster, 0); for (const e of [-1.45, 1.45]) slab(t, f.f, m + e, g.y(6.0), 0.24, 0.5, 0.3, C.plaster, 0);
        // the attic: a low plastered storey set back behind the lijst
        slab(t, f.f, L / 2, g.y(13.95), L - 0.06, 1.25, 0.6, C.plaster, -0.62); longBand(t, f, 0.03, L - 0.03, g.y(15.2), g.y(15.4), 0.12, C.hard); for (const s of [c[1], m, c[3]]) { slab(t, f.f, s, g.y(14.05), 1.5, 0.75, 0.05, C.frame, -0.02); slab(t, f.f, s, g.y(14.12), 1.34, 0.61, 0.06, C.dark, 0.02); slab(t, f.f, s, g.y(14.12), 0.06, 0.61, 0.05, C.frame, 0.08); } for (const s of [c[1], c[3]]) { slab(t, f.f, s, g.y(15.3), 0.3, 0.55, 0.5, C.plaster, -0.3); drawHoistBeam(t, f, s, g.y(15.6), {c: C.stone, hookC: C.dark, reach: 0.8, out: 0.1, hook: {}}); }
      }});
  }
  { // ---- 574: a broad gable with carved sides under a round white head, its hoist windows longer than their neighbours
    const c = [1.05, 3.4, 5.7], m = 3.45, w = 1.36;
    houses.push({k: 4, tag, at: line(q4, q5), wall: C.brown, pui: [h.y(1.9), C.hard],
      wins: [...cells(c, w, [h.p(2.4, 5.65)], SASH(3, 4, W)), ...cells(c, w, [h.p(6.75, 9.5)], SASH(3, 3, W)), ...cells([c[0], c[2]], w, [h.p(10.55, 12.4), h.p(13.5, 14.85)], SASH(3, 2, W)), at(c[1], w, h.p(10.2, 12.35), SASH(2, 2, W)), at(c[1], w, h.p(13.15, 14.85), SASH(2, 2, W)), ...cells(c.slice(1), 1.2, [[0.45, 1.65]], SASH(4, 2)), at(c[0], 1.1, [0.12, 1.75], DOOR())],
      shell: {ridge: 18.2, depth: 32}, gable: {axis: m, neckHalf: 1.6, shoulderY: h.y(15.55), footY: h.y(15.1), clawTopY: h.y(18.4), corniceY: h.y(19.2), corniceH: 0.42, corniceHalf: 1.78, apexY: h.y(20.5), crown: 'segment', hoist: h.y(18.75), bell: {feet: {kind: 'carved', w: 0.75, h: 0.6}, band: 0.24, headIn: 0.05, lights: [{s: 3.4, w: 1.4, y: h.p(15.85, 17.15), cols: 2, rows: 2, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => { longBand(t, f, 0, f.len, h.y(1.8), h.y(1.96), 0.1, C.hard); slab(t, f.f, m, h.y(19.2), 3.3, 0.44, 0.2, C.stone, 0); }});
  }
  const rings = [[q0, q1, [12.91, 8.28], [20.16, 6.1], [18.67, 1.14], [24.29, -0.55], [26.52, 6.7], [27.98, 6.25]], [q1, q2, [-3.07, 7.25], [1.33, 5.86], [1.79, 7.28], [1.31, 7.43], [3.14, 13.12], [5.43, 14.63], [8.98, 13.69], [9.72, 12.84], [9.65, 11.44], [9.12, 9.42], [12.91, 8.28]],
    [q2, q3, [-8.14, 16.21], [-0.98, 13.94], [-3.07, 7.25]], [q3, q4, [-21.03, 24.84], [-20.65, 26.09], [-6.42, 21.75], [-8.14, 16.21]], [q4, q5, [-28.25, 26.95], [-21.03, 24.84]]] as number[][][];
  const row = source as unknown as RowSource;
  canalRow(b, {nativeRings: rings, surfaces: rings.flatMap(() => row.surfaces), surfacePand: rings.flatMap((_, k) => row.surfaces.map(() => k))}, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
