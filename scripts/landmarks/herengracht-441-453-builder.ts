import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, dormer, faceWindow, line, pair, stripesBetween, windowKinds} from './canal-monument-row-kit';
import {bellGable, crest} from './canal-gables';
import {stoop} from './canal-front-kit';
import {archMouth, canalRow, oriel, puiPosts, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-441-453-footprints.json';

/**
 * Herengracht 441 on the corner of the Koningsplein up to 453, seen from the canal left to right, with 441's and 445's fronts on the
 * Koningsplein. Heights off the car on the other quay, 42 m off (TMX7316010203-002984_pano_0009_000125 to 000130, 27 February 2023; 001048 of
 * January 2019 for 449 to 453), which agree with the 3DBAG roofs; places along the front also off the boat of January 2021
 * (001975_pano_0000_000551 to 000554); the Koningsplein off 002361_pano_0007_000213 and 002860_pano_0000_000016.
 */
const C = {
  brown: 'brick', red: 'pink', black: 'bronze', yellow: 'ochre', cream: 'greyBrick', lime: 'sandstone', wood: 'red', hard: 'concrete',
  stone: 'stone', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'gold',
} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), SHOP = (n: number, more = {}) => SASH(n, 1, {depth: 0.2, edge: 0.09, bar: 0.07, ...more}), FD = {frame: C.frame, dark: C.dark}, DF = {frame: C.dark}, RF = {frame: C.wood};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const arc = (r: number, h: number, n = 12) => Array.from({length: n + 1}, (_, i): [number, number] => [r * Math.cos(Math.PI * i / n), h * Math.sin(Math.PI * i / n)]);
type F = Parameters<typeof longBand>[1];
const tag = 'w02-223';

/** 441's storeys above the shop, the same on both its fronts: `cols` its window columns, `skip` the columns an oriel or balcony takes */
const yellow = (cols: number[], w: number, first: number[], fw: number): Win[] => [
  ...cells(first, fw, [pair(5.75, 7.95)], SASH(1, 2, DF)), ...cells(cols, w, [pair(12.75, 14.8)], SASH(1, 2, DF)), ...cols.map(s => at(s, w, [15.75, 17.6], SASH(2, 2, DF), {head: {spring: 17.6 - w * 0.38, segmental: true}}))];
const dress = (t: BuildingTools, f: F, wins: Win[]) => {
  stripesBetween(t, f, [[5.5, 5.72], [6.25, 6.5], [7.2, 7.45], [8.05, 8.3], [9.7, 9.95], [10.6, 10.85], [13.3, 13.5], [14.1, 14.3], [16.4, 16.6]], wins, C.stone);
  for (const [y0, y1, p] of [[8.45, 8.7, 0.14], [11.95, 12.25, 0.2], [15.2, 15.42, 0.14]]) longBand(t, f, 0, f.len, y0, y1, p, C.stone);
  for (const w of wins) { slab(t, f.f, w.s, w.y[1] + 0.03, w.w + 0.36, 0.18, 0.12, C.stone, 0); slab(t, f.f, w.s, w.y[0] - 0.14, w.w + 0.24, 0.12, 0.12, C.stone, 0); for (const e of [-1, 1]) slab(t, f.f, w.s + e * (w.w / 2 + 0.11), w.y[0], 0.14, w.y[1] - w.y[0], 0.06, C.stone, 0); }
  for (const w of wins.filter(v => v.y[0] > 12)) windowRail(t, f, w.s, w.w, w.y[0] + 0.02, 0.5, C.iron, {out: 0.1, bars: 6});
  // the black shop front under its own cornice
  longBand(t, f, 0, f.len, 4.35, 4.95, 0.22, C.iron); longBand(t, f, 0, f.len, 4.95, 5.2, 0.42, C.iron); longBand(t, f, 0, f.len, 5.2, 5.35, 0.3, C.stone);
};
/** the tall ornate dormer over the cornice: a light between carved wings, a pediment on it and a spire */
const pinnacle = (t: BuildingTools, f: F, s: number, o = 0) => {
  slab(t, f.f, s, 18.45, 1.25, 2.1, 1.5, C.stone, o - 1.6); faceWindow(t, f, s, 18.75, 0.85, 1.55, o - 0.1, {frame: C.dark, dark: C.dark}); slab(t, f.f, s, 20.55, 1.6, 0.16, 1.7, C.stone, o - 1.6);
  for (const e of [-1, 1]) poly(t, f.f, s + e * 0.62, 18.45, (e > 0 ? [[0, 0], [0.75, 0], [0.62, 0.4], [0.3, 0.7], [0.18, 1.4], [0, 1.75]] : [[0, 1.75], [-0.18, 1.4], [-0.3, 0.7], [-0.62, 0.4], [-0.75, 0], [0, 0]]) as [number, number][], 0.3, C.stone, o - 0.42);
  poly(t, f.f, s, 20.71, [[0.7, 0], [0.62, 0.3], [0.3, 0.55], [0.2, 0.95], [-0.2, 0.95], [-0.3, 0.55], [-0.62, 0.3], [-0.7, 0]], 0.5, C.stone, o - 0.5); slab(t, f.f, s, 21.66, 0.16, 0.75, 0.16, C.stone, o - 0.33); poly(t, f.f, s, 22.41, [[0.13, 0], [0, 0.35], [-0.13, 0]], 0.2, C.stone, o - 0.35);
};
const crown = {y: [17.75, 18.05, 18.5] as [number, number, number], proj: 0.75, dentils: 0.42};

export function buildHerengracht441453(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 441 of about 1885 on the corner: yellow brick laced with white stone, an oriel on the canal, a balcony on the square, a slate mansard with stone dormers
    const cols = [2.6, 3.85], wins = yellow(cols, 0.95, [1.95, 4.25], 1.15);
    houses.push({k: 4, tag, at: line([-28.57, -13.48], [-24.08, -9.21]), wall: C.yellow, pui: [4.5, C.iron],
      wins: [...wins, retailBay(2.15, 2.7, [0.75, 2.95], {signs: {main: {y0: 4.27, y1: 4.48, outM: 0.1}}}), at(2.15, 2.7, [3.05, 4.25], SASH(1, 1, {...DF})), at(5.25, 0.95, [0.15, 2.95], DOOR()), at(5.25, 0.95, [3.1, 4.25], SASH(1, 1, DF))],
      shell: {ridge: 21.0, eaves: 18.45, run: 1.1, depth: 11, hip: {left: 1.1}}, cornice: crown,
      extra: (t, f) => {
        dress(t, f, wins); puiPosts(t, f, [[0.3, 0.36], [4.15, 0.4], [f.len - 0.15, 0.26]], 0.06, 4.35, C.iron, 0.2); pinnacle(t, f, 3.1);
        oriel(t, f, 3.1, 2.6, [9.35, 11.6], 0.9, {wood: C.stone, frame: C.stone, dark: C.dark}, {breast: 0.55, foot: 0.75}); slab(t, f.f, 3.1, 11.76, 2.95, 0.34, 1.05, C.stone, 0); windowRail(t, f, 3.1, 2.6, 12.12, 0.6, C.iron, {out: 0.92, bars: 14});
      }});
    const sc = [1.4, 3.85, 6.25, 8.7], sw = [...yellow(sc, 1.05, sc, 1.1), ...cells(sc, 1.1, [pair(9.05, 11.2)], SASH(1, 2, DF))];
    houses.push({k: 4, tag, at: line([-19.79, -18.68], [-28.57, -13.8]), wall: C.yellow, pui: [4.5, C.iron], shell: null, cornice: crown,
      wins: [...sw, ...cells([1.95, 8.05], 2.9, [pair(0.75, 2.95)], SASH(3, 2, {...RF, depth: 0.2})), ...cells([1.95, 8.05], 2.9, [pair(3.05, 4.25)], SASH(1, 1, DF)), at(5.0, 1.4, [0.15, 2.95], SASH(2, 1, {...RF, depth: 0.45})), at(5.0, 1.4, [3.05, 4.25], SASH(1, 1, DF))],
      extra: (t, f) => {
        dress(t, f, sw); puiPosts(t, f, [[0.25, 0.4], [3.85, 0.42], [6.15, 0.42], [f.len - 0.25, 0.4]], 0.06, 4.35, C.iron, 0.2); pinnacle(t, f, 5.05, 0.35);
        const s = 5.05, y = 12.5; slab(t, f.f, s, y - 0.2, 5.5, 0.2, 1.15, C.stone, 0); for (const e of [-2.4, 0, 2.4]) for (let k = 0; k < 4; k++) slab(t, f.f, s + e, y - 0.2 - 0.35 * (k + 1), 0.24, 0.35, 0.95 - 0.23 * k, C.stone, 0);
        slab(t, f.f, s, y + 0.8, 5.5, 0.14, 0.2, C.stone, 0.95); for (const e of [-2.62, 0, 2.62]) slab(t, f.f, s + e, y, 0.24, 0.95, 0.24, C.stone, 0.91); for (const e of [-1, 1]) { slab(t, f.f, s + e * 2.66, y + 0.8, 0.14, 0.14, 0.95, C.stone, 0); windowRail(t, f, s + e * 1.31, 2.3, y + 0.05, 0.7, C.iron, {out: 0.98, bars: 12, rings: true}); }
        for (const x of [1.4, 8.7]) { dormer(t, f, x, 18.5, 0.95, 1.5, C.stone, FD); poly(t, f.f, x, 20.0, [[0.72, 0], [0, 0.75], [-0.72, 0]], 1.4, C.slate, -1.35); slab(t, f.f, x, 20.7, 0.09, 0.5, 0.09, C.stone, -0.15); }
      }});
  }
  { // ---- 445 and 447, one outline: a flat lijst house, a broad bell gable and a small one, all in black, white woodwork; grey and black shops
    const a = [0.75, 2.0, 3.3], m = [5.1, 6.95], c = [8.85, 10.1, 11.35], g1 = 6.05, g2 = 10.1;
    houses.push({k: 3, tag, at: line([-24.08, -9.21], [-15.32, -0.94]), wall: C.black, pui: [3.85, C.hard],
      shell: {ridge: 16.9, eaves: 14.35, run: 4.5, depth: 10.4, rear: 12.6, across: false, acrossOnFront: false}, cornice: {y: [14.45, 15.7, 16.15], proj: 0.45, t: [0, 4.05]},
      wins: [...cells(a, 1.0, [pair(4.05, 5.95), pair(6.75, 9.0), pair(9.7, 11.85), pair(12.45, 14.1)], SASH(1, 2)), at(1.0, 0.95, [0.6, 3.1], SHOP(1, DF)), retailBay(2.95, 1.7, [0.75, 3.2], {signs: {main: {y0: 3.05, y1: 3.45, outM: 0.14}}}), ...cells(m, 1.35, [pair(4.5, 6.1), pair(7.0, 9.2), pair(9.8, 11.8)], SASH(1, 2)), ...cells([4.9, 7.2], 0.72, [pair(12.85, 13.85)], SASH(2, 2)), at(g1, 1.2, [12.35, 13.85], SASH(2, 2)),
        ...cells(c, 0.95, [pair(4.95, 6.05), pair(7.35, 9.15), pair(9.95, 11.45), pair(12.15, 13.4)], SASH(2, 2)), retailBay(5.55, 2.1, [0.75, 3.2], {signs: {}}), at(7.35, 0.95, [0.12, 3.2], DOOR()), retailBay(9.2, 1.9, [0.55, 3.7], {signs: {main: {y0: 3.92, y1: 4.45, outM: 0.14}}}), at(11.0, 0.95, [0.12, 3.0], DOOR())],
      gable: {axis: g1, neckHalf: 1.2, x0: 4.08, x1: 8.03, shoulderY: 14.4, footY: 14.35, clawTopY: 15.55, corniceY: 15.95, corniceH: 0.16, corniceHalf: 1.5, apexY: 16.6, crown: 'segment', hoist: 15.55,
        bell: {feet: {kind: 'scroll', r: 0.24}, crest: {kind: 'palmette', h: 0.55}, lights: [{s: g1, w: 0.75, y: [14.5, 15.25]}]}},
      extra: (t, f) => {
        // the first house's lijst stands before its own low attic, a small tiled cap on it
        slab(t, f.f, 2.03, 14.35, 4.03, 1.75, 0.45, C.stone, -0.46); poly(t, f.f, 2.0, 16.1, [[0.6, 0], [0, 0.65], [-0.6, 0]], 1.6, C.slate, -1.7); longBand(t, f, 0, 8.03, 3.6, 3.85, 0.08, C.iron);
        bellGable(t, f.f, {x0: 8.07, x1: f.len - 0.02, thick: 0.45, axis: g2, neckHalf: 0.78, shoulderY: 14.4, clawTopY: 15.25, corniceY: 15.5, corniceH: 0.14, corniceHalf: 1.0, apexY: 16.05, crown: 'segment'},
          {flush: true, brick: C.black, stone: C.stone, footY: 14.35, feet: {kind: 'scroll', r: 0.24}, lights: [{s: g2, w: 0.55, y: [14.45, 15.05]}]}); drawHoistBeam(t, f, g2, 15.3, {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.1, hook: {}}); slab(t, f.f, 4.05, 3.0, 2.6, 0.5, 0.12, C.iron, 0); slab(t, f.f, 10.05, 3.85, 3.95, 0.7, 0.12, C.iron, 0); longBand(t, f, 8.07, f.len, 4.55, 4.75, 0.3, C.iron); slab(t, f.f, 10.05, 0.06, 3.95, 0.45, 0.05, C.iron, 0);
        for (const s of [8.2, 10.35, 11.85]) slab(t, f.f, s, 0.06, 0.24, 3.8, 0.12, C.iron, 0);
      }});
    const r = [1.25, 2.9, 4.55];
    houses.push({k: 3, tag, at: line([-14.49, -21.62], [-19.79, -18.68]), wall: C.black, pui: [4.1, C.hard], shell: null,
      wins: [...cells(r, 1.05, [pair(4.85, 6.85), pair(7.55, 9.05), pair(9.7, 11.2)], SASH(1, 2)), at(2.85, 4.2, [1.4, 3.6], SHOP(3, DF)), at(5.45, 0.7, [0.12, 3.6], DOOR())], cornice: {y: [11.65, 12.4, 12.85], proj: 0.4},
      extra: (t, f) => slab(t, f.f, 2.85, 3.65, 2.8, 0.4, 0.1, C.iron, 0)});
  }
  { // ---- 449: brown brick, a white attic of small-paned lights on brackets; limestone ground storey of about 1910 with six little windows and a canopied door
    const c = [0.9, 2.5, 4.12];
    houses.push({k: 2, tag, at: line([-15.32, -0.94], [-11.7, 2.48]), wall: C.brown, pui: [6.1, C.lime],
      wins: [...cells(c, 1.15, [pair(6.75, 9.2), pair(10.1, 11.8), pair(12.6, 14.4)], SASH(2, 3)), ...cells([0.5, 1.25, 2.0, 2.75, 3.5, 4.25], 0.48, [pair(4.7, 5.55)], SASH(1, 1, {...RF, depth: 0.13})), at(1.95, 2.85, [2.75, 4.05], SHOP(2, RF)), at(4.2, 1.0, [2.0, 3.95], {...DOOR(), back: C.wood} as Win['o']), at(1.2, 1.5, [0.4, 1.75], SHOP(2, RF))],
      shell: {ridge: 18.0, eaves: 16.9, rear: 13}, cornice: {y: [14.75, 16.45, 16.95], proj: 0.5, consoles: [0.15, 1.7, 3.3, 4.83]},
      extra: (t, f) => { for (const s of c) { faceWindow(t, f, s, 15.4, 1.1, 0.65, 0.07, FD); for (const e of [-0.26, 0, 0.26]) slab(t, f.f, s + e, 15.42, 0.035, 0.6, 0.02, C.stone, 0.1); slab(t, f.f, s, 15.7, 1.05, 0.035, 0.02, C.stone, 0.1); }
        longBand(t, f, 0, f.len, 6.1, 6.45, 0.22, C.lime); longBand(t, f, 0, f.len, 5.85, 6.1, 0.1, C.lime); for (const s of [0.12, 0.88, 1.62, 2.38, 3.12, 3.88, 4.62]) slab(t, f.f, s, 4.6, 0.2, 1.05, 0.14, C.lime, 0); longBand(t, f, 0, f.len, 4.35, 4.55, 0.1, C.lime);
        slab(t, f.f, 4.15, 4.0, 1.5, 0.16, 1.1, C.iron, 0); slab(t, f.f, 4.15, 4.16, 1.3, 0.12, 0.9, C.iron, 0); slab(t, f.f, 2.5, 16.95, 1.6, 0.22, 0.6, C.stone, -0.5);
        stoop(t, f.f, {t0: 3.3, t1: 4.95, top: 1.9, depth: 1.1, flights: [{t: 3.3, dir: -1, n: 6}], stone: C.hard, rail: C.iron}); }});
  }
  { // ---- 451: cream front, three sashes a storey, a broad white lijst; small panes over a hardstone stoop
    const c = [0.8, 2.3, 3.85];
    houses.push({k: 1, tag, at: line([-11.7, 2.48], [-8.29, 5.69]), wall: C.cream, pui: [2.4, C.hard],
      wins: [...cells(c, 1.05, [pair(7.0, 9.2), pair(10.3, 12.15), pair(13.15, 14.65)], SASH(2, 2)), ...cells(c.slice(1), 1.1, [pair(2.65, 5.65)], SASH(4, 7)), at(0.8, 1.05, [2.3, 4.3], DOOR()), at(0.8, 1.05, [4.42, 5.65], SASH(4, 3)), ...cells([2.35, 3.85], 1.0, [pair(0.6, 1.7)], SHOP(2))],
      shell: {ridge: 17.4, eaves: 16.75, run: 3, rear: 13}, cornice: {y: [15.0, 16.35, 16.8], proj: 0.5, dentils: 0.3},
      extra: (t, f) => { longBand(t, f, 0, f.len, 2.25, 2.42, 0.08, C.hard); longBand(t, f, 0, f.len, 12.95, 13.08, 0.08, C.stone); drawHoistBeam(t, f, 2.3, 17.0, {c: C.stone, hookC: C.dark, reach: 0.8, out: 0.1, hook: {}}); slab(t, f.f, 1.55, 4.0, 0.22, 0.45, 0.28, C.iron, 0);
        stoop(t, f.f, {t0: 0.12, t1: 1.6, top: 2.2, depth: 1.1, flights: [{t: 1.6, dir: 1, n: 7}], stone: C.hard, rail: C.iron}); }});
  }
  { // ---- 453: red-brown brick of 1880, two broad segment-headed windows a storey, a balustrade over the lijst with an arched dormer in it
    const c = [1.35, 3.4], m = 2.38;
    houses.push({k: 0, tag, at: line([-8.29, 5.69], [-4.87, 8.92]), wall: C.red, pui: [2.5, C.hard],
      wins: [...([[2.75, 5.65], [6.5, 8.9], [9.6, 11.55], [12.3, 14.0]] as [number, number][]).flatMap(([y0, y1]) => c.map(s => at(s, 1.45, [y0, y1], SASH(2, 2, DF), {head: {spring: y1 - 0.18, segmental: true}}))), at(0.9, 1.3, [0.75, 2.1], SHOP(2, DF)), at(3.2, 1.05, [0.12, 2.15], DOOR())],
      shell: {ridge: 17.5, eaves: 15.85, run: 1.1, rear: 15.8}, cornice: {y: [14.55, 15.45, 15.85], proj: 0.45},
      extra: (t, f) => { longBand(t, f, 0, f.len, 2.35, 2.52, 0.1, C.hard); windowRail(t, f, 0.9, 1.25, 0.8, 1.2, C.iron, {out: 0.05, bars: 9, rings: true});
        for (const y of [2.6, 6.35, 9.45, 12.15]) for (const s of c) slab(t, f.f, s, y, 1.65, 0.13, 0.12, C.stone, 0);
        for (const [s0, s1] of [[0.05, 1.6], [3.16, f.len - 0.05]]) { slab(t, f.f, (s0 + s1) / 2, 15.85, s1 - s0, 0.1, 0.2, C.stone, 0); slab(t, f.f, (s0 + s1) / 2, 16.4, s1 - s0, 0.12, 0.24, C.stone, 0); const n = 8; for (let k = 0; k <= n; k++) slab(t, f.f, s0 + 0.07 + (s1 - s0 - 0.14) * k / n, 15.95, 0.09, 0.45, 0.1, C.stone, 0.04); }
        slab(t, f.f, m, 15.85, 1.55, 0.75, 1.3, C.stone, -1.1); archMouth(t, {...f, f: {...f.f, origin: [f.f.origin[0] + f.f.n[0] * 0.2, f.f.origin[1] + f.f.n[1] * 0.2]}} as F, m, 15.95, 16.6, 0.5, {ring: C.stone, dark: C.dark}, {band: 0.26, out: 0.1}); poly(t, f.f, m, 16.6, arc(0.76, 0.76), 1.3, C.stone, -1.1);
        crest(t, f.f, m, 17.3, 0.75, 'palmette', C.stone, 0.05); }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.slate});
}
