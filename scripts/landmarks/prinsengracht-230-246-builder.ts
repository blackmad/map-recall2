import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, pair, windowKinds} from './canal-monument-row-kit';
import {crest} from './canal-gables';
import {cantedBayOn} from './canted-bay-kit';
import {anchors, canalRow, cantedBalcony, photoGrid, puiPosts, sweptEdge, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-230-246-footprints.json';

/**
 * Prinsengracht 246 down to 230, seen from the canal left to right: seven houses from the 1600s to the 1980s. Heights off the car on the
 * other quay, 38 m off (TMX7316010203-002989_pano_0011_000072 and its neighbours, 6 March 2023, less 0.2 m); places off the boats of 22 and
 * 25 January 2021 and the car 18 m off of 13 March 2023; doors and shop fronts off the street cars of 2019 to 2023.
 */
const C = {red: 'brick', pink: 'pink', yellow: 'ochre', black: 'bronze', grey: 'greyBrick', orange: 'red', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), SHOP = (n: number, more = {}) => SASH(n, 1, {depth: 0.2, edge: 0.09, bar: 0.07, ...more}), FD = {frame: C.frame, dark: C.dark}, DF = {frame: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-93';

export function buildPrinsengracht230246(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 246: orange-red brick of about 1905, white lintels, three iron balconies up the middle, a stepped parapet
    const c = [1.4, 3.4, 5.45], rows = [pair(3.8, 5.75), pair(6.75, 8.65), pair(9.7, 11.6)];
    houses.push({k: 0, tag, at: line([5.38, 0.79], [5.72, -5.99]), wall: C.red, shell: {ridge: 12.4, eaves: 12.0, run: 1, rear: 12},
      wins: [...cells([c[0], c[2]], 1.3, rows, SASH(1, 2)), ...rows.map(([y0, y1]) => at(c[1], 1.35, [y0 - 0.15, y1], SASH(2, 3))), at(1.15, 0.95, [0.35, 2.3], DOOR()), at(1.15, 0.95, [2.4, 2.8], SASH(2, 1)), at(3.4, 2.45, [0.5, 3.0], SASH(5, 2, DF)), at(5.55, 0.95, [0.35, 2.3], DOOR()), at(5.55, 0.95, [2.4, 2.8], SASH(2, 1))],
      extra: (t, f) => {
      for (const [y0, y1] of rows) { for (const s of c) { slab(t, f.f, s, y1 + 0.02, 1.65, 0.3, 0.05, C.stone, 0); if (s !== c[1]) slab(t, f.f, s, y0 - 0.12, 1.45, 0.12, 0.1, C.hard, 0); } cantedBalcony(t, f, c[1], 1.95, y0 - 0.2, 0.6, {slab: C.hard, rail: C.iron}, {foot: 0.2, h: 0.85, bars: 10}); }
      longBand(t, f, 0, f.len, 3.05, 3.4, 0.06, C.hard); for (const s of [1.86, 4.9]) for (let k = 0; k < 7; k++) slab(t, f.f, s, 0.6 + k * 0.34, 0.3, 0.15, 0.05, C.stone, 0);
      const step = (x0: number, x1: number, y: number) => { slab(t, f.f, (x0 + x1) / 2, 11.95, x1 - x0, y - 11.95, 0.3, C.red, -0.32); slab(t, f.f, (x0 + x1) / 2, y, x1 - x0 + 0.06, 0.1, 0.38, C.stone, -0.36); };
      step(0.02, 0.8, 12.4); step(0.8, 1.9, 12.2); step(1.9, 2.4, 12.55); step(2.4, 4.4, 12.9); step(4.4, 4.9, 12.55); step(4.9, 6.0, 12.2); step(6.0, f.len - 0.02, 12.4); drawHoistBeam(t, f, c[1], 12.2, {c: C.stone, hookC: C.dark, reach: 0.8, hook: {}});
      }});
  }
  { // ---- 242: black swept gable with statues on its shoulders and a crest, over a white wooden shop front of two storeys, five bays wide
    const c = [1.3, 3.2, 5.12], m = 3.2, p = [0.85, 1.95, 3.12, 4.35, 5.5];
    const side: [number, number][] = [[2.35, 11.4], [2.1, 11.5], [1.75, 11.85], [1.5, 12.35], [1.42, 12.75], [1.42, 13.1], [1.2, 13.12], [1.12, 13.5], [0.8, 13.85], [0.4, 14.0]];
    houses.push({k: 1, tag, at: line([5.72, -5.99], [6.13, -12.55]), wall: C.black, pui: [5.3, C.stone],
      wins: [...cells(c, 1.5, [pair(6.35, 8.65), pair(9.2, 10.95)], SASH(3, 3, {edge: 0.12})), ...cells(p, 0.92, [pair(3.45, 5.05)], SASH(2, 3)), ...cells([p[0], p[3], p[4]], 0.92, [pair(1.25, 2.9)], SASH(1, 2)), ...cells([p[1], p[2]], 0.92, [pair(0.35, 2.4)], DOOR()), ...cells([p[1], p[2]], 0.92, [pair(2.5, 2.9)], SASH(1, 1))],
      shell: {ridge: 13.8, rear: 12},
      gable: {axis: m, neckHalf: 1.42, shoulderY: 11.4, footY: 11.3, clawTopY: 13, corniceY: 13.1, corniceH: 0.1, corniceHalf: 1.4, apexY: 14.1, crown: 'segment', hoist: 12.85, step: {swept: true, coping: 0.06, steps: side, lights: [{s: m, w: 0.85, y: [11.4, 12.4]}]}},
      extra: (t, f) => {
        sweptEdge(t, f, m, side, C.stone); crest(t, f.f, m, 14.06, 0.65, 'palmette', C.stone, 0);
        for (const e of [-1, 1]) { slab(t, f.f, m + e * 2.75, 11.35, 0.95, 0.16, 0.62, C.stone, -0.46); slab(t, f.f, m + e * 2.6, 11.5, 0.5, 0.45, 0.4, C.stone, -0.36); crest(t, f.f, m + e * 2.6, 11.95, 0.85, 'vase', C.stone, 0); slab(t, f.f, m + e * 1.42, 13.1, 0.34, 0.12, 0.6, C.stone, -0.46); }
        longBand(t, f, 0, f.len, 5.3, 5.5, 0.14, C.stone); longBand(t, f, 0, f.len, 5.5, 5.65, 0.34, C.stone); for (const s of [0.18, 1.4, 2.53, 3.73, 4.92, 6.2]) slab(t, f.f, s, 0.06, 0.18, 5.25, 0.1, C.stone, 0); longBand(t, f, 0, f.len, 3.05, 3.28, 0.14, C.stone);
        slab(t, f.f, 2.4, 0.06, 2.6, 0.22, 0.7, C.hard, 0); anchors(t, f, [0.25, 2.25, 4.15, 6.3].map(s => [s, 6.0] as [number, number]), C.iron);
      }});
  }
  { // ---- 240 and 238: pink-brown brick, a white lijst with carved brackets, the swept dormer in red tiles, a white panelled ground floor
    const c = [1.35, 3.2, 5.05];
    houses.push({k: 2, tag, at: line([6.18, -12.54], [6.51, -18.87]), wall: C.pink, pui: [3.35, C.stone], roof: C.orange,
      wins: [...cells(c, 1.38, [pair(3.85, 5.8), pair(6.6, 8.6)], SASH(3, 3, {frame: C.frame})), at(0.98, 0.72, [0.5, 2.35], DOOR()), at(0.98, 0.72, [2.45, 2.95], SASH(1, 1)), at(2.28, 1.42, [1.0, 2.95], SASH(2, 2)), at(3.5, 0.72, [0.5, 2.35], DOOR()), at(3.5, 0.72, [2.45, 2.95], SASH(1, 1)), at(4.85, 1.42, [1.0, 2.95], SASH(2, 2))],
      shell: {ridge: 13.0, eaves: 10.2, rear: 9}, cornice: {y: [9.1, 9.9, 10.2], proj: 0.45, consoles: [0.25, 3.2, 6.1]},
      extra: (t, f) => {
        slab(t, f.f, c[1], 10.2, 1.45, 1.5, 1.8, C.stone, -1.85); faceWindow(t, f, c[1], 10.35, 1.0, 1.15, -0.05, FD); poly(t, f.f, c[1], 11.7, [[0.95, 0], [0.55, 0.32], [-0.55, 0.32], [-0.95, 0]], 1.9, C.stone, -1.85); for (const e of [-1, 1]) poly(t, f.f, c[1] + e * 0.7, 10.2, e > 0 ? [[0, 0], [0.5, 0], [0.42, 0.35], [0.15, 0.6], [0.06, 1.5], [0, 1.5]] : [[0, 1.5], [-0.06, 1.5], [-0.15, 0.6], [-0.42, 0.35], [-0.5, 0], [0, 0]], 0.2, C.stone, -0.22);
        drawHoistBeam(t, f, c[1], 12.1, {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.05, hook: {}}); longBand(t, f, 0, f.len, 3.2, 3.4, 0.12, C.stone); longBand(t, f, 0, f.len, 3.4, 3.55, 0.32, C.stone); puiPosts(t, f, [[0.32, 0.26], [1.45, 0.12], [3.06, 0.12], [3.96, 0.12], [5.75, 0.26]], 0.1, 3.2, C.stone, 0.09); for (const s of [2.28, 4.85]) slab(t, f.f, s, 0.06, 1.5, 0.75, 0.05, C.hard, 0);
        anchors(t, f, [0.3, 2.28, 4.12, 6.05].flatMap(s => [[s, 6.2], [s, 8.85]] as [number, number][]), C.iron); slab(t, f.f, 0.9, 11.0, 0.6, 0.9, 0.6, C.pink, -3.0);
      }});
  }
  { // ---- 236: orange-brown brick bell gable of the 1700s with small scrolls on its shoulders, a cast-iron shop front of about 1880
    const c = [1.28, 3.05, 4.82], m = 3.05, side: [number, number][] = [[2.65, 9.65], [2.3, 9.75], [1.85, 10.15], [1.55, 10.7], [1.3, 11.05], [1.12, 11.3], [1.05, 11.65], [0.85, 12.05], [0.5, 12.32], [0.15, 12.42]];
    houses.push({k: 3, tag, at: line([6.41, -18.9], [6.73, -25.04]), wall: C.red, pui: [3.95, C.stone], roof: C.orange,
      wins: [...cells(c, 1.28, [pair(4.4, 6.1), pair(6.95, 8.5)], SASH(3, 2)), at(1.75, 2.85, [1.1, 3.8], SHOP(2)), at(4.6, 1.75, [0.35, 2.75], {...DOOR(), cols: 2} as Win['o']), at(4.6, 1.75, [2.85, 3.8], SASH(2, 1)), at(2.0, 1.4, [0.2, 0.9], SASH(6, 1, DF))],
      shell: {ridge: 12.1, rear: 10},
      gable: {axis: m, neckHalf: 1.05, shoulderY: 9.65, footY: 9.55, clawTopY: 11.5, corniceY: 11.6, corniceH: 0.1, corniceHalf: 1.1, apexY: 12.5, crown: 'segment', hoist: 11.35, step: {swept: true, coping: 0.06, steps: side, lights: [{s: m, w: 1.1, y: [9.65, 10.65]}]}},
      extra: (t, f) => {
        sweptEdge(t, f, m, side, C.stone); for (const e of [-1, 1]) { slab(t, f.f, m + e * 2.68, 9.55, 0.7, 0.14, 0.6, C.stone, -0.46); crest(t, f.f, m + e * 2.75, 9.69, 0.4, 'vase', C.stone, 0); }
        longBand(t, f, 0, f.len, 3.85, 4.0, 0.14, C.stone); longBand(t, f, 0, f.len, 4.0, 4.16, 0.34, C.stone); puiPosts(t, f, [[0.17, 0.24], [3.45, 0.22], [5.75, 0.24]], 0.1, 3.85, C.stone, 0.12); slab(t, f.f, 4.6, 0.06, 2.1, 0.26, 0.6, C.hard, 0);
        for (const s of [3.42, 5.78]) windowRail(t, f, s, 0.05, 0.3, 0.9, C.iron, {out: 0.95, bars: 1}); anchors(t, f, [0.25, 2.16, 3.94, 5.85].flatMap(s => [[s, 6.55], [s, 8.95]] as [number, number][]), C.iron);
      }});
  }
  { // ---- 234: flats of about 1985 in grey concrete brick: french windows behind small rails, a slit of lights, a terrace cut out of the top storey
    const rows = [pair(3.7, 5.45), pair(6.3, 8.05), pair(8.95, 10.7)];
    houses.push({k: 4, tag, at: line([6.73, -25.04], [7.06, -31.38]), wall: C.grey, pui: [2.75, C.hard],
      wins: [...cells([1.72], 1.15, rows, SASH(2, 2)), ...rows.map(([y0, y1]) => at(2.95, 0.98, [y0 - 0.5, y1], SASH(2, 1))), ...cells([4.1], 0.92, rows.map(([y0, y1]): [number, number] => [y0 - 0.3, y1]), SASH(1, 3)), ...cells([5.75], 0.34, [...rows.map(([y0, y1]): [number, number] => [y0 - 0.2, y1]), pair(11.2, 13.2)], SASH(1, 3)), at(2.0, 2.6, [12.0, 13.25], SHOP(3, {back: C.dark})), at(1.62, 0.78, [0.3, 2.45], DOOR()), at(3.45, 2.0, [0.7, 2.45], SHOP(1)), at(5.25, 0.72, [0.3, 2.05], DOOR()), at(5.25, 0.72, [2.12, 2.45], SASH(1, 1))],
      shell: {ridge: 13.75, eaves: 13.6, run: 1, rear: 13.6},
      extra: (t, f) => { longBand(t, f, 0, f.len, 2.75, 3.05, 0.07, C.hard); for (const y of [5.65, 8.25]) longBand(t, f, 0, f.len, y, y + 0.22, 0.06, C.hard); longBand(t, f, 0, f.len, 13.45, 13.6, 0.08, C.hard); for (const [y0] of rows) windowRail(t, f, 2.95, 1.15, y0 - 0.45, 0.85, C.stone, {out: 0.16, bars: 9}); longBand(t, f, 0.6, 3.4, 11.8, 11.95, 0.12, C.hard); slab(t, f.f, 0.32, 3.1, 0.12, 10.2, 0.09, C.hard, 0); }});
  }
  { // ---- 232: dark grey painted front, broad french windows, a spout gable cut flat with small steps at its foot, a white shop front
    const c = [1.3, 3.1, 4.9], m = 3.1;
    houses.push({k: 5, tag, at: line([7.06, -31.38], [7.51, -37.6]), wall: C.black, pui: [2.3, C.stone], roof: C.orange,
      wins: [...cells(c, 1.36, [pair(5.75, 7.4), pair(8.3, 10.0)], SASH(2, 1, {bar: 0.12})), ...cells([c[0], c[2]], 1.36, [pair(3.1, 4.85)], SASH(2, 1, {bar: 0.12})), at(m, 1.36, [2.65, 4.85], SASH(2, 1, {bar: 0.12})), at(0.75, 0.75, [0.25, 2.05], DOOR(undefined, {back: C.stone})), at(2.75, 1.95, [0.5, 2.05], SHOP(1)), at(5.2, 0.8, [0.25, 1.95], DOOR())],
      shell: {ridge: 12.5, rear: 10.5},
      gable: {axis: m, neckHalf: 2.3, shoulderY: 10.75, footY: 10.65, clawTopY: 11.8, corniceY: 11.8, corniceH: 0.1, corniceHalf: 2.3, apexY: 12.0, crown: 'triangle', step: {coping: 0.05, steps: [[3.07, 10.8], [2.95, 11.0], [2.8, 11.2], [2.65, 11.4], [2.5, 11.6], [2.3, 11.85]], lights: [{s: m, w: 0.82, y: [11.0, 11.75]}]}},
      extra: (t, f) => { longBand(t, f, 0, f.len, 2.2, 2.32, 0.12, C.stone); longBand(t, f, 0, f.len, 2.32, 2.45, 0.28, C.stone); puiPosts(t, f, [[0.2, 0.26], [1.45, 0.3], [4.2, 0.5], [6.0, 0.24]], 0.1, 2.2, C.stone, 0.08); anchors(t, f, [0.3, 2.2, 4.0, 5.9].flatMap(s => [[s, 5.2], [s, 7.75], [s, 10.35]] as [number, number][]), C.iron); drawHoistBeam(t, f, m, 12.0, {c: C.stone, hookC: C.dark, reach: 0.8, hook: {}}); }});
  }
  { // ---- 230: yellow brick of about 1915 with grey bands, a canted bay of two storeys under a balcony, small-paned top lights
    const r = 4.7;
    houses.push({k: 6, tag, at: line([7.52, -37.99], [7.68, -43.48]), wall: C.yellow, pui: [3.9, C.stone],
      wins: [at(r, 0.98, [4.95, 6.75], SASH(1, 1, {bars: [1.2]})), at(r, 0.98, [7.6, 9.5], SASH(1, 1, {bars: [1.3]})), at(r, 0.98, [10.4, 12.2], SASH(1, 1, {bars: [1.2]})), at(2.0, 1.0, [10.1, 12.2], DOOR(1.35, {back: C.dark})), ...cells([1.12, 2.88], 0.55, [pair(10.75, 12.0)], SASH(1, 2)), at(0.62, 0.85, [0.25, 2.55], DOOR()), at(0.62, 0.85, [2.65, 3.25], SASH(1, 1)), at(2.35, 1.9, [1.15, 2.6], SHOP(1)), at(2.35, 1.9, [2.7, 3.25], SASH(3, 1)), at(4.2, 0.85, [0.25, 2.55], DOOR()), at(4.2, 0.85, [2.65, 3.25], SASH(1, 1))],
      shell: {ridge: 13.2, eaves: 13.0, run: 1, rear: 13},
      extra: (t, f) => {
        cantedBayOn(t, f.f, {plan: {t: 2.0, base: 2.95, front: 1.7, out: 0.72}, body: [4.5, 9.85], corbel: {y0: 4.15, foot: 0.75, colour: C.hard}, bands: [{y: 9.85, h: 0.14, d: 0.12, colour: C.hard}, {y: 7.2, h: 0.12, d: 0.03, colour: C.hard}],
          windows: [{y0: 4.95, y1: 6.9, cols: 2, rows: 2, rowWeights: [2.4, 1], sideCols: 1, margin: 0.3}, {y0: 7.6, y1: 9.55, cols: 2, rows: 2, rowWeights: [2.4, 1], sideCols: 1, margin: 0.3}], colours: {wall: C.yellow, trim: C.hard, glass: 'glass', frame: C.frame}});
        // the balcony rail on the bay's roof
        const o = 0.62, run: [number, number][] = [[0.6, 0], [1.2, o], [2.8, o], [3.4, 0]]; for (let k = 0; k < 3; k++) { const [a, p] = run[k], [z, q] = run[k + 1], n = Math.ceil(Math.hypot(z - a, q - p) / 0.17); for (let i = 0; i < n; i++) slab(t, f.f, a + (z - a) * i / n, 9.98, 0.025, 0.75, 0.025, C.iron, p + (q - p) * i / n + 0.02); }
        slab(t, f.f, 2.0, 10.72, 1.65, 0.05, 0.05, C.iron, o); for (const e of [-1, 1]) poly(t, f.f, 2.0, 10.72, e > 0 ? [[0.8, 0], [1.42, 0], [1.42, 0.05], [0.8, 0.05]] : [[-1.42, 0], [-0.8, 0], [-0.8, 0.05], [-1.42, 0.05]], 0.05, C.iron, o / 2);
        for (const y of [5.6, 8.6]) { longBand(t, f, 3.55, r - 0.5, y, y + 0.1, 0.045, C.hard); longBand(t, f, r + 0.5, f.len, y, y + 0.1, 0.045, C.hard); } for (const y of [6.95, 9.7]) longBand(t, f, 3.55, f.len, y, y + 0.1, 0.045, C.hard); longBand(t, f, 0, f.len, 3.9, 4.15, 0.06, C.hard); longBand(t, f, 0, f.len, 12.95, 13.1, 0.12, C.hard); longBand(t, f, 0, f.len, 3.4, 3.85, 0.14, C.stone); puiPosts(t, f, [[0.12, 0.16], [1.2, 0.2], [3.5, 0.2], [5.1, 0.22]], 0.1, 3.4, C.stone, 0.1); slab(t, f.f, 2.35, 0.06, 2.0, 0.95, 0.05, C.hard, 0);
        for (const [y0, y1] of [[4.95, 6.75], [7.6, 9.5], [10.4, 12.2]]) { for (const e of [-0.2, 0, 0.2]) slab(t, f.f, r + e, y1 - 0.5, 0.03, 0.42, 0.03, C.frame, -0.1); slab(t, f.f, r, y0 - 0.12, 1.2, 0.12, 0.08, C.hard, 0); }
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
