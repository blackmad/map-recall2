import type {BuildingTools} from './cultural-builders';
import {awning, disc, poly, ringSlab, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, faceWindow, line, pair, stripesBetween, windowKinds} from './canal-monument-row-kit';
import {crest, leaf, volute} from './canal-gables';
import {stoop} from './canal-front-kit';
import {canalRow, lijst, photoGrid, puiPosts, type CanalHouse, type RowSource} from './canal-house';
import source from './singel-387-401-footprints.json';

/**
 * Singel 387 up to 401, from the Wijde Heisteeg's corner to the Spui, seen from the canal left to right, and 387's side in the alley.
 * Tops read off TMX7316010203-001975_pano_0000_001383 to 001387 (a boat, 22 January 2021, 28 to 36 m off): grid `u`. Doors, cellars and
 * 387 to 391 off the street cars right in front (2019 to 2025): grid `d`. Both set on the 3DBAG roof heights. 397's other front, on the Spui,
 * off b_20250109_1300_Track05_Sphere_00236 (January 2025, 9 m off, leaf-off), laid flat on the BAG wall.
 */
const C = {
  brown: 'brick', red: 'pink', black: 'bronze', orange: 'red', pale: 'greyBrick', grey: 'green', hard: 'concrete',
  stone: 'stone', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'gold',
} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), SHOP = (n: number) => SASH(n, 1, {depth: 0.2, edge: 0.09, bar: 0.07}), FD = {frame: C.frame, dark: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
/** 387's red brick is laced with white blocks at every window: bands between the openings. */
const LACE: [number, number][] = [[4.6, 4.8], [5.9, 6.05], [6.75, 6.9], [8.0, 8.2], [9.35, 9.5], [10.3, 10.45], [11.65, 11.85]];
/** one arched sash of 387 with its keystone and carved head */
const keystone = (t: BuildingTools, F: Parameters<typeof longBand>[1], s: number, y: number) => { slab(t, F.f, s, y - 0.12, 0.2, 0.42, 0.14, C.stone, 0); slab(t, F.f, s, y + 0.3, 0.3, 0.08, 0.18, C.stone, 0); };

export function buildSingel387401(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 387: 1880s red brick laced with white, arched pairs under a bracketed lijst, the cream corner shop
    const w387: Win[] = [...cells([1.05, 2.45], 1.05, [pair(4.85, 7.5)], SASH(1, 2), 0.14), ...cells([1.05, 2.45], 1.05, [pair(8.3, 10.65)], SASH(1, 2), 0.42)];
    const top = {y: [11.95, 13.25, 13.9] as [number, number, number], proj: 0.55};
    houses.push({k: 7, tag: 'w05-228', at: line([-28.2, -25.99], [-26.12, -23.06]), wall: C.orange, pui: [4.55, C.stone],
      wins: [...w387, retailBay(1.25, 1.75, [0.75, 2.95], {signs: {main: {y0: 4.08, y1: 4.28, outM: 0.26}}}), at(1.25, 1.75, [3.05, 3.4], SASH(4, 1, {depth: 0.13})), at(2.95, 0.72, [0.12, 2.6], DOOR()), at(2.95, 0.72, [2.75, 3.4], SASH(2, 1))],
      shell: {ridge: 14.3, eaves: 13.9, run: 1.2, rear: 13.5}, cornice: {...top, consoles: [0.25, 1.05, 1.75, 2.45, 3.3]},
      extra: (t, F) => {
        stripesBetween(t, F, LACE, w387, C.stone); for (const s of [1.05, 2.45]) for (const y of [7.6, 10.75]) keystone(t, F, s, y);
        longBand(t, F, 0, F.len, 4.05, 4.3, 0.24, C.stone); longBand(t, F, 0, F.len, 4.3, 4.5, 0.4, C.stone); puiPosts(t, F, [[0.16, 0.22], [2.35, 0.2], [3.44, 0.2]], 0.06, 4.05, C.stone, 0.12);
        awning(t, F.f, 1.3, 3.55, 2.2, 0.45, 1.0, C.grey);
        slab(t, F.f, 1.8, 13.9, 1.75, 1.1, 1.2, C.orange, -1.5); faceWindow(t, F, 1.8, 14.0, 0.95, 0.75, -0.3, FD); slab(t, F.f, 1.8, 15.0, 2.05, 0.16, 1.5, C.stone, -1.6);
      }});
    const wc: Win[] = [...cells([0.89], 1.3, [pair(4.85, 7.5), pair(8.3, 10.75)], SASH(2, 2, {depth: 0.14}))];
    houses.push({k: 7, tag: 'w05-228', at: line([-27.46, -27.61], [-28.2, -25.99]), wall: C.orange, pui: [4.55, C.stone], shell: null,
      wins: [...wc, at(0.89, 1.0, [0.12, 3.4], DOOR(2.5))], cornice: {...top, consoles: [0.3, 1.48]},
      extra: (t, F) => { stripesBetween(t, F, LACE, wc, C.stone); for (const y of [7.6, 10.85]) slab(t, F.f, 0.89, y, 1.6, 0.2, 0.14, C.stone, 0); longBand(t, F, 0, F.len, 4.05, 4.3, 0.24, C.stone); longBand(t, F, 0, F.len, 4.3, 4.5, 0.4, C.stone); }});
    const ws: Win[] = [...cells([1.55], 1.15, [pair(5.0, 7.6), pair(9.1, 11.6)], SASH(1, 2), 0.2), retailBay(1.5, 1.6, [1.0, 3.0], {signs: {}}), retailBay(5.6, 3.0, [0.8, 3.3], {signs: {main: {y0: 4.08, y1: 4.28, outM: 0.26}}})];
    houses.push({k: 7, tag: 'w04-334', at: line([-19.186, -30.13], [-27.466, -27.63]), wall: C.orange, shell: null, wins: ws, cornice: {...top, consoles: [0.3, 1.1, 1.9, 2.7, 3.5, 4.3, 5.1, 5.9, 6.7, 7.5, 8.3]},
      extra: (t, F) => {
        stripesBetween(t, F, LACE, ws, C.stone, 0.75); for (const y of [7.7, 11.7]) keystone(t, F, 1.55, y);
        // the hoist dormer under its zinc hood
        slab(t, F.f, 2.0, 13.9, 1.1, 0.75, 1.0, C.stone, -1.1); poly(t, F.f, 2.0, 14.65, [[-1.0, 0], [1.0, 0], [0.06, 1.0], [-0.06, 1.0]], 1.3, C.slate, -1.2);
        longBand(t, F, 3.4, F.len, 4.0, 4.5, 0.12, C.stone); longBand(t, F, 3.4, F.len, 4.5, 4.62, 0.3, C.stone); puiPosts(t, F, [[3.75, 0.45], [7.45, 0.45]], 0.06, 3.95, C.stone, 0.1); awning(t, F.f, 5.6, 3.5, 3.3, 0.45, 1.0, C.grey);
      }});
  }
  // ---- 389 and 391: the two small white houses with swept gables, one window a storey, wooden puis
  const small = (g: {axis: number; top: number; shoulder: number}): CanalHouse['gable'] => ({axis: g.axis, neckHalf: 0.5, shoulderY: g.shoulder, footY: 8.35, clawTopY: g.top, corniceY: g.top, corniceH: 0.1, corniceHalf: 0.6, apexY: g.top, crown: 'segment',
    step: {swept: true, steps: [[1.62, g.shoulder], [1.3, g.shoulder + 0.05], [0.98, g.shoulder + 0.22], [0.74, g.shoulder + 0.5], [0.62, g.shoulder + 0.85], [0.56, g.top]], lights: [{s: g.axis, w: 0.44, y: [8.65, 9.3]}]}});
  houses.push({k: 6, tag: 'w05-228', at: line([-26.12, -23.06], [-24.21, -20.37]), wall: C.pale, pui: [3.8, C.stone],
    wins: [at(1.7, 1.1, [4.4, 5.85], SASH(2, 2)), at(1.75, 1.2, [6.6, 7.95], SASH(2, 2)), at(0.72, 0.78, [0.2, 2.45], DOOR()), at(0.72, 0.78, [2.6, 3.35], SHOP(1)), at(2.15, 1.55, [0.85, 3.35], SHOP(1))],
    shell: {ridge: 9.55, rear: 8}, gable: small({axis: 1.66, top: 9.95, shoulder: 8.8}),
    extra: (t, F) => {
      longBand(t, F, 0, F.len, 3.6, 3.75, 0.16, C.stone); longBand(t, F, 0, F.len, 3.75, 3.88, 0.28, C.stone); puiPosts(t, F, [[0.14, 0.18], [1.24, 0.16], [3.14, 0.18]], 0.06, 3.58, C.stone, 0.08); slab(t, F.f, 2.15, 0.25, 1.5, 0.45, 0.05, C.iron, 0);
      for (const y of [6.2, 8.3]) longBand(t, F, 0, F.len, y, y + 0.05, 0.03, C.stone); drawHoistBeam(t, F, 1.66, 9.6, {c: C.stone, hookC: C.dark, reach: 0.7, hook: {}});
    }});
  houses.push({k: 5, tag: 'w05-228', at: line([-24.21, -20.37], [-22.21, -17.57]), wall: C.pale, pui: [3.8, C.stone],
    wins: [at(0.36, 0.42, [4.7, 6.05], SASH(2, 4, {bar: 0.03})), at(1.8, 1.45, [4.55, 6.0], SASH(4, 3, {bar: 0.03})), at(1.68, 1.4, [7.0, 8.15], SASH(4, 2, {bar: 0.03})), at(0.55, 0.66, [0.45, 2.3], DOOR()), at(1.36, 0.66, [0.45, 2.3], DOOR()), ...cells([0.55, 1.36], 0.66, [pair(2.42, 3.4)], SHOP(1)), at(2.55, 1.2, [1.2, 3.4], SHOP(1))],
    shell: {ridge: 9.7, rear: 7}, gable: small({axis: 1.7, top: 10.15, shoulder: 8.75}),
    extra: (t, F) => {
      longBand(t, F, 0, F.len, 3.5, 3.78, 0.14, C.stone); longBand(t, F, 0, F.len, 3.78, 3.95, 0.26, C.stone); slab(t, F.f, 2.55, 0.45, 1.15, 0.5, 0.05, C.iron, 0);
      // the leaded lozenges over the two doors
      for (const s of [0.55, 1.36]) for (const e of [-1, 1]) ringSlab(t, F.f, s + e * 0.08, 2.91, 0.17, 0.21, 0.06, C.frame, -0.19, 14);
      for (const y of [6.45, 8.35]) longBand(t, F, 0, F.len, y, y + 0.05, 0.03, C.stone); drawHoistBeam(t, F, 1.7, 9.75, {c: C.stone, hookC: C.dark, reach: 0.7, hook: {}});
    }});
  { // ---- 393: purple-black brick, white sashes, the neck between scrolled wings with a vase on its crown, the barber's basement
    const u = photoGrid(-0.75, 0.7), cols = [1.02, 2.68, 4.2], x = 2.68;
    houses.push({k: 4, tag: 'w05-228', at: line([-22.21, -17.57], [-19.32, -13.31]), wall: C.black, pui: [1.55, C.hard],
      wins: [...cells(cols, 1.15, [u.p(4.88, 7.0), u.p(7.85, 10.05)], SASH(2, 2)), ...cells(cols.slice(0, 2), 1.1, [[1.72, 4.55]], SASH(1, 2)), at(4.2, 1.0, [1.3, 3.4], DOOR()), at(4.2, 1.05, [3.55, 4.55], SHOP(1)),
        at(0.95, 1.0, [0.08, 0.95], DOOR()), at(2.6, 0.95, [0.35, 1.05], SHOP(1))],
      shell: {ridge: 15.1, rear: 11},
      gable: {axis: x, neckHalf: 1.0, shoulderY: 12.8, footY: 11.0, clawTopY: 14.3, corniceY: 14.95, corniceH: 0.2, corniceHalf: 1.2, apexY: 15.75, crown: 'segment', hoist: 14.6,
        neck: {scroll: 0.32, wingTop: 0.2, crownHalf: 0.85, lights: [{s: x, w: 1.15, y: [11.15, 13.0], cols: 2, sill: C.stone}]}},
      extra: (t, F) => {
        crest(t, F.f, x, 15.7, 0.65, 'vase', C.stone, 0); disc(t, F.f, x, 13.85, 0.2, 0.05, C.stone, 0);
        for (const s of [0.95, 4.3]) { longBand(t, F, s - 0.62, s + 0.62, 12.35, 12.45, 0.06, C.black); for (const e of [-1, 1]) slab(t, F.f, s + e * 0.6, 11.0, 0.08, 1.4, 0.06, C.black, 0); }
        ringSlab(t, F.f, 4.2, 4.05, 0.28, 0.33, 0.06, C.frame, -0.19);
        stoop(t, F.f, {t0: 3.45, t1: F.len - 0.03, top: 1.25, depth: 1.0, flights: [{t: 3.45, dir: -1, n: 4}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 395: warm red-brown brick, broad sashes, a deep toothed lijst, the mansard with its wide dormer, double doors on a stoop
    const u = photoGrid(-0.5, 0.75), cols = [1.22, 3.2, 5.12];
    houses.push({k: 3, tag: 'w05-228', at: line([-19.32, -13.31], [-15.46, -8.24]), wall: C.red, pui: [1.7, C.grey],
      wins: [...cells(cols, 1.35, [u.p(4.5, 6.6), u.p(7.2, 9.35)], SASH(1, 2)), ...cells(cols.slice(0, 2), 1.35, [[1.95, 4.45]], SASH(1, 2)),
        at(5.12, 1.55, [1.15, 3.55], {...DOOR(), cols: 2}), at(5.12, 1.55, [3.7, 4.45], SASH(2, 1)), at(1.2, 1.2, [0.08, 1.15], DOOR()), at(3.2, 1.1, [0.45, 1.2], SHOP(2))],
      shell: {ridge: 14.0, eaves: 12.05, run: 0.9, rear: 11}, cornice: {y: [u.y(9.95), u.y(10.8), 12.05], proj: 0.5, dentils: 0.3},
      extra: (t, F) => {
        const s = 3.4; slab(t, F.f, s, 12.05, 2.7, 1.5, 1.32, C.stone, -1.2); slab(t, F.f, s, 13.55, 3.0, 0.16, 1.7, C.stone, -1.3);
        for (const e of [-1, 0, 1]) faceWindow(t, F, s + e * 0.78, 12.25, 0.58, 1.05, 0.12, FD);
        longBand(t, F, 4.15, 6.1, 4.55, 4.75, 0.3, C.stone); drawHoistBeam(t, F, 3.6, 13.75, {c: C.stone, hookC: C.dark, reach: 0.9, out: -0.1, hook: {}});
        stoop(t, F.f, {t0: 4.2, t1: F.len - 0.05, top: 1.1, depth: 1.0, flights: [{t: 4.2, dir: -1, n: 4}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 397: the wide brown house of 1713, small panes, cream awnings, the carved doorcase, a high plain attic lijst
    const u = photoGrid(-0.55, 0.45), cols = [1.38, 3.62, 5.95], x = 5.8;
    houses.push({k: 2, tag: 'w05-228', at: line([-15.46, -8.24], [-10.8, -2.85]), wall: C.brown, pui: [1.35, C.hard],
      wins: [...cells(cols, 1.5, [u.p(5.95, 8.5), u.p(9.2, 11.2), u.p(11.85, 13.35)], SASH(4, 4, {bar: 0.03})), ...cells(cols.slice(0, 2), 1.5, [[1.7, 5.25]], SASH(4, 6, {bar: 0.03})),
        at(x, 1.05, [1.0, 3.6], DOOR()), at(x, 1.05, [3.75, 5.15], SASH(1, 1)), at(3.62, 1.4, [0.45, 1.05], SHOP(2))],
      shell: {ridge: 17.2, eaves: 16.75, run: 2.5, rear: 13.75}, cornice: {y: [15.0, 16.2, 16.75], proj: 0.5},
      extra: (t, F) => {
        longBand(t, F, 0, F.len, 15.62, 15.74, 0.14, C.stone);
        // the doorcase: two pilasters, an entablature and a swept pediment with a carved shell
        for (const e of [-1, 1]) { slab(t, F.f, x + e * 0.86, 0.95, 0.42, 4.45, 0.2, C.stone, 0); slab(t, F.f, x + e * 0.86, 5.2, 0.52, 0.2, 0.28, C.stone, 0); }
        slab(t, F.f, x, 5.4, 2.25, 0.3, 0.24, C.stone, 0); slab(t, F.f, x, 5.7, 2.6, 0.14, 0.42, C.stone, 0); slab(t, F.f, x, 3.62, 1.25, 0.12, 0.1, C.stone, 0);
        poly(t, F.f, x, 5.84, [[-1.25, 0], [1.25, 0], [0.85, 0.12], [0.55, 0.42], [0, 0.6], [-0.55, 0.42], [-0.85, 0.12]], 0.26, C.stone, 0); crest(t, F.f, x, 6.1, 0.8, 'palmette', C.stone, 0.22);
        ringSlab(t, F.f, x, 4.45, 0.27, 0.34, 0.07, C.frame, -0.17);
        for (const s of cols.slice(0, 2)) awning(t, F.f, s, 4.1, 1.65, 1.2, 0.75, C.stone);
        stoop(t, F.f, {t0: 4.6, t1: F.len - 0.03, top: 0.95, depth: 1.15, flights: [{t: 4.6, dir: -1, n: 3}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 397 on the Spui (Cafe Luxembourg): red brick, cross windows between white blocks, a crowstep gable beside a white lijst, the glazed terrace under its awning
    const left = [1.75, 3.48, 5.15], right = [7.95, 9.92], wide = (s: number) => (s === 5.15 ? 1.15 : s < 7 ? 1.4 : 1.55), rows = [pair(5.35, 7.6), pair(8.75, 10.7)], cross = (s: number) => SASH(s === 5.15 ? 2 : 3, 4, {bar: 0.04});
    const up: Win[] = [...left, ...right].flatMap(s => cells([s], wide(s), rows, cross(s)));
    houses.push({k: 2, tag: 'w07-61', at: line([10.368, -15.296], [4.919, -25.3]), wall: C.red, pui: [4.55, C.stone], shell: null,
      wins: [...up, at(9.0, 1.3, [11.85, 13.55], SASH(3, 4, {bar: 0.04})), ...cells([1.35, 3.55, 7.85, 10.05], 1.9, [[0.45, 3.1]], SHOP(2)), at(5.7, 1.5, [0.12, 3.1], {...DOOR(), cols: 2})],
      gable: {axis: 9.0, x0: 6.45, x1: 11.37, neckHalf: 0.6, shoulderY: 13.75, footY: 13.7, clawTopY: 16.5, corniceY: 16.5, corniceH: 0.1, corniceHalf: 0.6, apexY: 16.5, crown: 'segment',
        step: {steps: [[2.36, 13.95], [1.95, 14.6], [1.5, 15.2], [1.05, 15.9], [0.55, 16.5]], coping: 0.1, lights: []}},
      extra: (t, F) => {
        lijst(t, F, {y: [11.95, 12.35, 12.65], proj: 0.4, t: [0.04, 6.35]}, C.stone); longBand(t, F, 0, F.len, 4.35, 4.6, 0.3, C.stone);
        for (const s of [...left, ...right]) for (const [, y1] of rows) for (const e of [-1, 1]) slab(t, F.f, s + e * (wide(s) / 2 + 0.02), y1 + 0.06, 0.2, 0.3, 0.06, C.stone, 0);
        longBand(t, F, 0.04, 6.4, 12.65, 13.75, 0.05, C.slate); awning(t, F.f, 5.7, 2.75, 11.1, 1.5, 2.4, C.grey);
      }});
  }
  { // ---- 399: grey-brown brick rebuilt in 1988, tall ground windows, a deep lijst with a second one over a dark attic band
    const u = photoGrid(-0.5, 0.2), cols = [1.15, 2.92, 4.78];
    houses.push({k: 1, tag: 'w05-228', at: line([-10.8, -2.85], [-7.0, 1.54]), wall: C.brown, pui: [2.0, C.grey],
      wins: [...cells(cols, 1.15, [u.p(6.5, 8.5), u.p(9.4, 11.5), u.p(12.25, 13.8)], SASH(1, 2)), ...cells(cols.slice(0, 2), 1.2, [[2.12, 5.85]], SASH(1, 2)),
        at(4.78, 1.1, [1.35, 4.1], DOOR()), at(4.78, 1.15, [4.3, 5.85], SASH(1, 1)), at(1.15, 1.2, [0.1, 1.3], DOOR()), at(2.85, 1.1, [0.4, 1.35], SHOP(1))],
      shell: {ridge: 18.05, eaves: 17.95, run: 2.5, rear: 15}, cornice: {y: [15.05, 16.2, 16.75], proj: 0.5},
      extra: (t, F) => {
        longBand(t, F, 0.05, F.len - 0.05, 16.75, 17.5, 0.06, C.grey); longBand(t, F, 0, F.len, 17.5, 17.95, 0.35, C.stone);
        slab(t, F.f, 3.95, 4.9, 0.24, 0.5, 0.32, C.dark, 0); stoop(t, F.f, {t0: 4.05, t1: F.len - 0.03, top: 1.3, depth: 1.1, flights: [{t: 4.05, dir: -1, n: 4}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 401: low brown house, arched sashes over a white pui with its own cornice, the plain white lijst
    const u = photoGrid(-0.4, 0.65), cols = [1.15, 2.78, 4.4];
    houses.push({k: 0, tag: 'w05-228', at: line([-7.0, 1.54], [-3.54, 5.55]), wall: C.brown, pui: [4.85, C.stone],
      wins: [...cells(cols, 1.1, [u.p(4.95, 7.15), u.p(7.8, 9.6), u.p(10.45, 11.85)], SASH(2, 2), 0.13), ...cells(cols.slice(0, 2), 1.15, [[2.05, 4.6]], SASH(1, 2, {depth: 0.13}), 0.12), at(4.45, 1.05, [1.2, 4.6], DOOR(2.5), {head: {spring: 4.48, segmental: true}}),
        at(1.05, 1.0, [0.1, 1.4], DOOR()), at(2.78, 1.1, [0.35, 1.4], SHOP(3))],
      shell: {ridge: 14.6, eaves: 14.1, run: 2, rear: 11}, cornice: {y: [13.05, 13.65, 14.1], proj: 0.45},
      extra: (t, F) => {
        longBand(t, F, 0, F.len, 4.85, 5.05, 0.16, C.stone); longBand(t, F, 0, F.len, 5.05, 5.2, 0.32, C.stone); puiPosts(t, F, [[0.3, 0.3], [1.97, 0.3], [3.62, 0.34], [5.12, 0.26]], 1.95, 4.85, C.stone, 0.1);
        longBand(t, F, 0, 3.75, 1.75, 1.92, 0.1, C.stone); slab(t, F.f, 3.62, 3.3, 0.24, 0.55, 0.42, C.dark, 0);
        stoop(t, F.f, {t0: 3.8, t1: F.len - 0.03, top: 1.15, depth: 1.05, flights: [{t: 3.8, dir: -1, n: 4}], stone: C.hard, rail: C.iron});
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.slate});
}
