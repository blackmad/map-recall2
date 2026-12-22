import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {crest, garland, volute} from './canal-gables';
import {lumps, stoop} from './canal-front-kit';
import {anchors, canalRow, ovalLight, photoGrid, type CanalHouse, type HouseGable, type RowSource} from './canal-house';
import source from './keizersgracht-385-397-footprints.json';

/**
 * Keizersgracht 385 to 397, seen from the canal left to right: a small brown neck gable, the gate beside it, the grey stone gable of 387 with its
 * carved stepped sides, two cornice houses, two neck gables with white wings and a cornice house full of small panes. Places and heights off one
 * picture of the whole row from over the canal (15 December 2022, TMX7316010203-002865_pano_0013_000097), raised 0.5 m to the pavement; carving
 * and 397 off the boat of 22 January 2021 (001975_pano_0000_000152 to 000156); doors, stoops and basements off the street car of
 * 6 March 2023 (002989_pano_0010_000112).
 */
const C = {brown: 'brick', red: 'ochre', plaster: 'pink', grey: 'bronze', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', door: 'red'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, FD = {frame: C.frame, dark: C.dark}, E = {edge: 0.1};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w02-273', g = photoGrid(0, 0.5), h = photoGrid(0, 0.7);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col = C.hard) => { for (const y of ys) for (const s of c) slab(t, f.f, s, y - 0.13, w + 0.16, 0.12, 0.1, col, 0); };
const P = (s: number): [number, number] => [-5.75 - 0.0627 * s, -40.49 + 0.998 * s];
/** a neck gable with white wings: axis, half neck, the wings' foot and top, the lid and the top of its round head */
const neck = (axis: number, half: number, foot: number, claw: number, lid: number, top: number, light: {y: [number, number]; w: number}, wall: number): HouseGable => ({axis, neckHalf: half, shoulderY: foot, footY: wall, clawTopY: claw, corniceY: lid, corniceH: 0.24, corniceHalf: half + 0.18, apexY: top, crown: 'segment', hoist: lid - 0.4, neck: {shell: false, scroll: 0.28, wingTop: 0.22, lights: [{s: axis, w: light.w, y: light.y, cols: 2, rows: 2, depth: 0.06, sill: C.stone}]}});

export function buildKeizersgracht385397(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 385: the smallest, two broad windows, three of unequal width over them, a neck gable with a round white head
    const m = 2.05, L = 4.1;
    houses.push({k: 0, tag, at: line(P(0), P(4.1)), wall: C.brown, pui: [g.y(3.75), C.hard],
      wins: [...cells([1.18, 3.0], 1.55, [g.p(4.1, 6.2)], SASH(3, 2, E)), at(m, 1.35, g.p(7.2, 8.9), SASH(2, 2, E)), ...cells([0.66, 3.46], 0.72, [g.p(7.5, 8.9)], SASH(1, 2, E)), at(1.25, 1.5, [0.7, 3.5], SASH(3, 3, {back: C.frame})), at(3.2, 0.95, [0.15, 2.7], DOOR()), at(3.2, 0.95, [2.8, 3.5], SASH(3, 1), {head: {spring: 3.2, segmental: true}})],
      shell: {ridge: 13.0, depth: 12}, gable: neck(m, 1.05, g.y(10.5), g.y(12.5), g.y(13.0), g.y(13.75), {y: g.p(10.0, 11.3), w: 1.4}, g.y(9.85)),
      extra: (t, f) => { longBand(t, f, 0, L, g.y(3.65), g.y(3.8), 0.1, C.hard); slab(t, f.f, 3.2, 0, 1.3, 0.14, 0.4, C.hard, 0); anchors(t, f, [0.3, 1.25, 2.85, 3.85].map((s): [number, number] => [s, g.y(9.3)]), C.iron); }});
  }
  { // ---- the gate between them: a hardstone wall with a door under a round pediment, a lean-to roof behind
    const m = 0.62, L = 1.25;
    houses.push({k: 1, tag, at: line(P(4.1), P(5.35)), wall: C.hard, wins: [at(m, 0.9, [0.15, 2.7], DOOR(), {head: {spring: 2.5, segmental: true}}), at(m, 0.85, g.p(4.3, 5.9), SASH(2, 2))], shell: {ridge: 8.9, eaves: g.y(6.4), run: 4, depth: 9.4}, cornice: {y: [g.y(6.0), g.y(6.2), g.y(6.4)], proj: 0.18, colour: C.hard},
      extra: (t, f) => { slab(t, f.f, m, 3.35, L - 0.06, 0.16, 0.24, C.hard, 0); const r = Array.from({length: 11}, (_, i): [number, number] => [0.58 * Math.cos(Math.PI * i / 10), 0.62 * Math.sin(Math.PI * i / 10)]); poly(t, f.f, m, 3.51, r, 0.26, C.hard, 0); lumps(t, f.f, m, 3.7, 0.26, [[0, 0, 0.16, 1.4, 0.9, 0.5]], C.stone); }});
  }
  { // ---- 387: all grey stone: a tall gable stepping up in carved leaves under a heavy round head, small pediments, garlands, a white door case
    const c = [1.05, 3.14, 5.2], m = 3.14, L = 6.25, w = 1.32, half: [number, number][] = [[3.05, 13.1], [3.0, 14.0], [2.7, 14.1], [2.66, 14.9], [2.42, 15.05], [2.36, 15.8], [2.05, 16.0], [1.85, 16.35], [1.72, 16.9], [1.5, 17.2], [1.4, 17.9], [1.3, 18.55]].map(([x, y]) => [x, g.y(y)]);
    const arch = (q: number, r: number, n = 12) => Array.from({length: n + 1}, (_, i): [number, number] => [q * Math.cos(Math.PI * i / n), r * Math.sin(Math.PI * i / n)]);
    houses.push({k: 2, tag, at: line(P(5.35), P(11.6)), wall: C.grey,
      wins: [...cells(c.slice(0, 2), w, [g.p(2.65, 6.25)], SASH(2, 3, E)), ...cells(c, w, [g.p(7.75, 9.85)], SASH(2, 2, E)), ...cells([c[0], c[2]], w, [g.p(11.0, 12.6)], SASH(2, 2, E)), at(m, w, g.p(10.7, 12.65), SASH(2, 2, E)), at(c[2], 1.1, g.p(1.95, 4.2), DOOR()), at(c[2], 1.1, g.p(4.35, 6.1), SASH(1, 1, DF)), ...cells(c.slice(0, 2), 1.2, [g.p(0.3, 1.5)], SASH(3, 1))],
      shell: {ridge: 18.4, depth: 30}, gable: {axis: m, neckHalf: 1.3, shoulderY: g.y(13.1), footY: g.y(13.0), clawTopY: g.y(18), corniceY: g.y(18.55), corniceH: 0.3, corniceHalf: 1.5, apexY: g.y(19.6), crown: 'segment', hoist: g.y(18.0), step: {swept: true, coping: 0.05, steps: half}},
      extra: (t, f) => {
        // the loft light, its small light above, the ovals and the steps' carved leaves
        faceWindow(t, f, m, g.y(13.4), 1.4, 1.35, 0, FD); slab(t, f.f, m, g.y(13.5), 0.05, 1.2, 0.04, C.frame, 0.12); faceWindow(t, f, m, g.y(15.85), 0.95, 1.05, 0, FD); poly(t, f.f, m, g.y(14.95), [[1.0, 0], [0, 0.42], [-1.0, 0]], 0.14, C.grey, 0); slab(t, f.f, m, g.y(14.82), 2.1, 0.13, 0.18, C.grey, 0); slab(t, f.f, m, g.y(13.1), 6.1, 0.14, 0.16, C.grey, 0);
        for (const e of [-1, 1] as const) {
          for (const [k, d, o, col] of [[1, 0.08, 0, C.grey], [0.66, 0.05, 0.08, C.dark]] as const) poly(t, f.f, m + e * 1.95, g.y(14.2), Array.from({length: 16}, (_, i): [number, number] => [0.42 * k * Math.cos(Math.PI * i / 8), 0.62 * k * Math.sin(Math.PI * i / 8)]), d, col, o); garland(t, f.f, m + e * 0.95, g.y(17.9), 1.5, 0.3, C.grey, 0.02);
          for (const [x, y, r] of [[3.02, 13.75, 0.2], [2.72, 14.6, 0.22], [2.4, 15.45, 0.22], [2.05, 16.15, 0.22], [1.72, 16.95, 0.2], [1.45, 17.6, 0.18]]) { volute(t, f.f, m + e * (x - 0.12), g.y(y), r, e, C.grey, {out: 0.02, d: 0.12, back: 0.2}); lumps(t, f.f, m + e * (x - 0.02), g.y(y) + 0.26, -0.04, [[0, 0, 0.13, 1, 1.3, 1], [-e * 0.16, -0.1, 0.1, 1.4, 0.8, 1]], C.grey); }
        }
        slab(t, f.f, m, g.y(18.55), 2.95, 0.3, 0.62, C.grey, -0.4); poly(t, f.f, m, g.y(18.85), arch(1.55, 0.72), 0.7, C.grey, -0.4); poly(t, f.f, m, g.y(18.88), arch(1.3, 0.5), 0.06, C.hard, 0.3);
        // segment pediments over the outer windows of the main floor, garlands under its sills
        for (const s of [c[0], c[2]]) { slab(t, f.f, s, g.y(9.95), 1.8, 0.13, 0.26, C.grey, 0); poly(t, f.f, s, g.y(10.08), [...arch(0.92, 0.42), ...arch(0.78, 0.28).reverse()], 0.28, C.grey, 0); lumps(t, f.f, s, g.y(10.2), 0.03, [[0, 0, 0.12, 2, 0.8, 0.6]], C.grey); } for (const s of c) { for (const [x, v] of [[-0.5, 0.08], [-0.25, -0.03], [0, -0.07], [0.25, -0.03], [0.5, 0.08]]) lumps(t, f.f, s + x, g.y(7.38) + v, 0.02, [[0, 0, 0.14, 1.1, 0.9, 0.6]], C.grey); } sills(t, f, c, w, [g.y(7.75), g.y(10.7)], C.grey);
        longBand(t, f, 0, 4.2, g.y(2.35), g.y(2.5), 0.1, C.grey); anchors(t, f, [0.12, 2.1, 4.17, 6.1].map((s): [number, number] => [s, g.y(10.2)]), C.iron);
        const D = c[2]; for (const e of [-1, 1]) { const s = D + e * 0.82; slab(t, f.f, s, g.y(1.9), 0.34, 4.5, 0.16, C.stone, 0); slab(t, f.f, s, g.y(6.05), 0.42, 0.22, 0.24, C.stone, 0); } slab(t, f.f, D, g.y(6.2), 1.4, 0.3, 0.12, C.stone, 0); slab(t, f.f, D, g.y(6.5), 2.05, 0.16, 0.34, C.stone, 0); slab(t, f.f, D, g.y(6.66), 2.1, 0.13, 0.46, C.stone, 0); ringSlab(t, f.f, D, g.y(5.45), 0.24, 0.3, 0.04, C.stone, -0.12, 16); ringSlab(t, f.f, D, g.y(4.72), 0.16, 0.21, 0.04, C.stone, -0.12, 14);
        stoop(t, f.f, {t0: 4.3, t1: L - 0.05, top: g.y(1.9), depth: 1.45, flights: [{t: 4.3, dir: -1, n: 9}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 389: grey plaster, three broad bays, a white lijst on small blocks, the door on the left
    const c = [1.4, 3.66, 5.92], L = 7.13, w = 1.32, K = SASH(2, 2, DF);
    houses.push({k: 3, tag, at: line([-6.46, -28.93], [-6.91, -21.79]), wall: C.plaster, pui: [g.y(2.2), C.hard],
      wins: [...cells(c.slice(1), w, [g.p(2.7, 5.85)], K), ...cells(c, w, [g.p(7.15, 9.7), g.p(10.9, 12.95), g.p(14.05, 15.65)], K), at(c[0], 1.25, g.p(2.0, 4.65), DOOR()), at(c[0], 1.25, g.p(4.8, 5.85), SASH(1, 1, DF)), at(c[1], 1.1, [0.6, 1.9], SASH(4, 1, DF)), at(c[2], 1.1, [0.12, 2.0], DOOR())],
      shell: {ridge: 19.0, eaves: g.y(17.85), run: 3, depth: 26}, cornice: {y: [g.y(16.25), g.y(17.4), g.y(17.85)], proj: 0.6, dentils: 0.48},
      extra: (t, f) => { sills(t, f, c, w, [7.15, 10.9, 14.05].map(g.y), C.plaster); sills(t, f, c.slice(1), w, [g.y(2.7)], C.plaster); longBand(t, f, 0, L, g.y(2.1), g.y(2.25), 0.1, C.hard); for (const s of c) for (const [y, z] of [[9.7, 10.75], [12.95, 13.9]]) slab(t, f.f, s, g.y(y) + 0.03, w + 0.12, z - y - 0.14, 0.05, C.plaster, 0); for (const s of [0.3, L - 0.3]) lumps(t, f.f, s, g.y(16.75), 0.12, [[0, 0, 0.24, 0.7, 1.5, 0.8]], C.stone); drawHoistBeam(t, f, 3.55, g.y(18.1), {c: C.stone, hookC: C.dark, reach: 1.0, out: 0.2, hook: {}}); stoop(t, f.f, {t0: 0.1, t1: 2.9, top: g.y(1.95), depth: 1.45, flights: [{t: 2.9, dir: 1, n: 9}], stone: C.hard, rail: C.iron}); }});
  }
  { // ---- 391: warm brown brick, white cross windows, a dark red double door under a carved fanlight, small lights in the high lijst
    const c = [1.45, 3.75, 5.95], L = 7.42, w = 1.42, D = c[2], W = SASH(2, 2, {edge: 0.1, bar: 0.07});
    houses.push({k: 4, tag, at: line([-6.91, -21.79], [-7.38, -14.39]), wall: C.red, pui: [g.y(2.45), C.hard],
      wins: [...cells(c.slice(0, 2), w, [g.p(2.75, 5.95)], W), ...cells(c, w, [g.p(7.15, 10.0), g.p(11.15, 12.95)], W), ...cells([c[0], c[2]], w, [g.p(14.1, 15.85)], W), at(c[1], w, g.p(13.8, 15.85), W), at(D, 1.36, g.p(2.15, 5.0), DOOR()), at(D, 1.36, g.p(5.15, 5.95), SASH(1, 1)), ...cells(c.slice(0, 2), 1.3, [[0.65, 2.1]], SASH(2, 2)), at(D, 1.3, [0.12, 2.15], DOOR())],
      shell: {ridge: 20.2, eaves: g.y(18.9), run: 4, depth: 29}, cornice: {y: [g.y(16.9), g.y(18.2), g.y(18.95)], proj: 0.6, dentils: 0.16},
      extra: (t, f) => {
        for (const s of c) { slab(t, f.f, s, g.y(17.3), 1.35, 0.5, 0.05, C.frame, 0.06); slab(t, f.f, s, g.y(17.37), 1.2, 0.36, 0.05, C.dark, 0.11); slab(t, f.f, s, g.y(17.37), 0.2, 0.36, 0.04, C.frame, 0.16); } drawHoistBeam(t, f, 3.75, g.y(19.1), {c: C.stone, hookC: C.dark, reach: 1.0, out: 0.1, hook: {}});
        sills(t, f, c, w, [7.15, 11.15].map(g.y)); sills(t, f, [c[0], c[2]], w, [g.y(14.1)]); longBand(t, f, 0, 4.7, g.y(2.35), g.y(2.5), 0.1, C.hard); for (const e of [-0.32, 0.32]) { slab(t, f.f, D + e, g.y(2.25), 0.56, 2.6, 0.05, C.door, -0.14); slab(t, f.f, D + e, 0.2, 0.52, 1.8, 0.05, C.door, -0.14); } ringSlab(t, f.f, D, g.y(5.55), 0.2, 0.28, 0.05, C.stone, -0.12, 16); for (const e of [-1, 1] as const) volute(t, f.f, D + e * 0.42, g.y(5.5), 0.16, e, C.stone, {out: -0.1, d: 0.05, back: 0.02});
        stoop(t, f.f, {t0: 5.0, t1: L - 0.05, top: g.y(2.1), depth: 1.45, flights: [{t: 5.0, dir: -1, n: 10}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 393: the taller neck gable, a leaf-edged white wing on either side, two loft windows over each other
    const c = [1.06, 2.82, 4.55], m = 2.88, w = 1.3, K = SASH(2, 3, DF);
    houses.push({k: 5, tag, at: line([-7.38, -14.39], [-7.74, -8.8]), wall: C.brown, pui: [g.y(2.45), C.hard],
      wins: [...cells(c.slice(0, 2), w, [g.p(2.7, 6.55)], K), ...cells(c, w, [g.p(7.5, 9.95), g.p(10.45, 12.65)], K), at(c[2], 1.2, g.p(2.15, 4.75), DOOR()), at(c[2], 1.2, g.p(4.95, 6.55), SASH(1, 1, DF)), at(m, 1.25, g.p(13.35, 14.85), SASH(1, 1, {edge: 0.16})), ...cells(c.slice(0, 2), 1.15, [[0.6, 2.1]], SASH(4, 1, DF))],
      shell: {ridge: 17.4, depth: 24}, gable: neck(m, 1.15, g.y(15.0), g.y(17.2), g.y(17.75), g.y(18.65), {y: g.p(15.55, 16.7), w: 1.0}, g.y(14.95)),
      extra: (t, f) => { sills(t, f, c, w, [7.5, 10.45].map(g.y), C.frame); longBand(t, f, 0, 3.7, g.y(2.35), g.y(2.5), 0.1, C.hard); for (const s of [0.22]) { slab(t, f.f, s, g.y(13.7), 0.4, 1.25, 0.12, C.stone, 0); crest(t, f.f, s, g.y(15.0), 0.5, 'palmette', C.stone, 0.02); } anchors(t, f, [0.2, 1.94, 3.7, 5.4].map((s): [number, number] => [s, g.y(13.1)]), C.iron); stoop(t, f.f, {t0: 3.75, t1: 5.5, top: g.y(2.1), depth: 1.45, flights: [{t: 3.75, dir: -1, n: 10}], stone: C.hard, rail: C.iron}); }});
  }
  { // ---- 395: its neighbour, two white oval lights beside the loft window, forked anchors, arched heads on the ground floor
    const c = [1.02, 2.76, 4.44], m = 2.76, w = 1.24;
    houses.push({k: 6, tag, at: line([-7.74, -8.8], [-8.09, -3.27]), wall: C.red, pui: [g.y(2.45), C.hard],
      wins: [...cells(c.slice(0, 2), w, [g.p(2.75, 5.8)], SASH(1, 2, E), 0.14), ...cells(c, w, [g.p(7.0, 9.65), g.p(10.6, 12.55)], SASH(1, 2, E), 0.12), at(c[2], 1.15, g.p(2.15, 4.7), DOOR()), at(c[2], 1.15, g.p(4.85, 5.8), SASH(1, 1, E)), at(c[0], 1.15, [0.12, 2.15], DOOR()), at(c[1], 1.15, [0.7, 2.1], SASH(5, 2, DF))],
      shell: {ridge: 17.2, depth: 27}, gable: neck(m, 1.12, g.y(14.95), g.y(17.0), g.y(17.6), g.y(18.45), {y: g.p(15.3, 16.45), w: 0.95}, g.y(14.9)),
      extra: (t, f) => { faceWindow(t, f, m, g.y(13.45), 1.05, 1.35, 0, FD); for (const s of [1.3, 4.24]) ovalLight(t, f, s, g.y(14.15), {stone: C.stone, dark: C.dark}, 1.1); sills(t, f, c, w, [7.0, 10.6].map(g.y)); longBand(t, f, 0, 3.6, g.y(2.35), g.y(2.5), 0.1, C.hard); anchors(t, f, [0.2, 1.9, 3.6, 5.3].flatMap(s => [6.35, 10.1].map((y): [number, number] => [s, g.y(y)])), C.iron); stoop(t, f.f, {t0: 3.65, t1: 5.35, top: g.y(2.1), depth: 1.45, flights: [{t: 3.65, dir: -1, n: 10}], stone: C.hard, rail: C.iron}); }});
  }
  { // ---- 397: small panes in every window, a deep white lijst with a light over each bay, a hipped tile roof
    const c = [1.17, 2.93, 4.62], L = 5.45, w = 1.28, S = (r: number) => SASH(4, r, {edge: 0.1, bar: 0.035});
    houses.push({k: 7, tag, at: line([-8.09, -3.27], [-8.43, 2.17]), wall: C.brown, pui: [h.y(2.3), C.hard],
      wins: [...cells(c.slice(0, 2), w, [h.p(2.55, 6.7)], S(8)), ...cells(c, w, [h.p(7.45, 10.1), h.p(10.85, 13.0)], S(5)), ...cells(c, w, [h.p(13.6, 15.75)], S(4)), at(c[2], 1.18, h.p(2.05, 4.5), DOOR()), at(c[2], 1.18, h.p(4.65, 6.7), S(4)), at(c[0], 1.15, [0.8, 2.2], SASH(2, 2, DF)), at(c[1], 1.15, [0.8, 2.2], SASH(2, 2, DF))],
      shell: {ridge: h.y(19.0), eaves: h.y(18.45), run: 2.5, depth: 24}, cornice: {y: [h.y(16.4), h.y(17.95), h.y(18.5)], proj: 0.55, dentils: 0.14},
      extra: (t, f) => { longBand(t, f, 0, L, h.y(16.72), h.y(16.84), 0.14, C.stone); for (const s of c) { slab(t, f.f, s, h.y(16.9), 1.3, 0.5, 0.05, C.frame, 0.06); slab(t, f.f, s, h.y(16.97), 1.16, 0.36, 0.05, C.dark, 0.11); for (const e of [-0.29, 0, 0.29]) slab(t, f.f, s + e, h.y(16.97), 0.04, 0.36, 0.04, C.frame, 0.16); } drawHoistBeam(t, f, 2.85, h.y(18.7), {c: C.stone, hookC: C.dark, reach: 1.0, out: 0.1, hook: {}}); sills(t, f, c, w, [7.45, 10.85, 13.6].map(h.y)); longBand(t, f, 0, 3.8, h.y(2.2), h.y(2.35), 0.1, C.hard); stoop(t, f.f, {t0: 3.85, t1: L - 0.05, top: h.y(2.0), depth: 1.45, flights: [{t: 3.85, dir: -1, n: 9}], stone: C.hard, rail: C.iron}); slab(t, f.f, 2.1, g.y(4.6), 0.3, 0.5, 0.3, C.iron, 0.2); slab(t, f.f, 2.1, g.y(5.1), 0.05, 0.05, 0.24, C.iron, 0); }});
  }
  // the first outline holds 385 and half the gate, the second the rest of the gate and 387: cut again where the fronts really part
  const row = source as unknown as RowSource, R = row.nativeRings, e1 = P(4.1), e2 = P(5.35), K: [number, number] = [8.9, -34.3];
  const rings = [[P(0), e1, [13.38, -35.66], [22.65, -35.04], [26.23, -34.84], [26.65, -41.28], [12.0, -42.37], [12.02, -43.36], [6.01, -43.69], [5.81, -39.75], [3.91, -39.88]], [e1, e2, K, [9.17, -34.64], [13.38, -35.66]],
    [e2, [-6.46, -28.93], [24.14, -27.04], [25.07, -26.99], [25.18, -29.04], [22.32, -29.2], [22.65, -35.04], [13.38, -35.66], [13.18, -31.91], [8.9, -32.18], K], R[4], R[3], R[2], R[1], R[0]] as number[][][];
  canalRow(b, {nativeRings: rings, surfaces: rings.flatMap(() => row.surfaces), surfacePand: rings.flatMap((_, k) => row.surfaces.map(() => k))}, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
