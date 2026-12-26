import type {BuildingTools} from './cultural-builders';
import {awning, disc, poly, ringSlab, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, faceWindow, line, pair, stripesBetween, windowKinds} from './canal-monument-row-kit';
import {crest, garland, leaf, scrollNeckGable, volute} from './canal-gables';
import {stoop} from './canal-front-kit';
import {anchors, canalRow, lijst, puiPosts, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './singel-480-500-footprints.json';

/**
 * Singel 500 down to 480: the ten houses behind the flower market, seen from the canal left to right, and the back of 480-482 on
 * the Reguliersdwarsstraat.
 * Read off TMX7316010203-002359_pano_0003_000040 to 000049 (the street car, 29 December 2021, 4 m off, one a house), the tops off
 * TMX7316010203-001975_pano_0000_001362 to 001366 (a boat, 22 January 2021), and set on the 3DBAG roof heights: the stalls hide
 * everything below 9 m from the water, and the street looks up too steeply at the tops.
 */
const C = {
  brown: 'brick', red: 'pink', black: 'bronze', grey: 'greyBrick', wood: 'red', tea: 'ochre', blue: 'blue', shop: 'green', hard: 'concrete',
  stone: 'stone', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'gold',
} as const satisfies Record<string, Col>;
const {SASH, DOOR, SHOP} = windowKinds(C.frame, C.dark), FD = {frame: C.frame, dark: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});

export function buildSingel480500(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  // ---- 500: brown brick, tall sashes, the white pui over a cellar shop, the great scrolled neck -------------------------------
  houses.push({k: 0, tag: 'w01-16', at: line([6.96, -13.58], [2.19, -14.94]), wall: C.brown, pui: [5.3, C.stone],
    wins: [
      at(0.87, 1.02, [2.17, 4.95], SHOP(2, [1.95])), at(2.4, 1.07, [2.17, 4.95], SHOP(2, [1.95])),
      at(3.78, 0.97, [1.46, 3.59], DOOR()), at(3.78, 0.97, [3.72, 4.95], SASH(1, 1)),
      at(1.02, 0.97, [0.06, 1.72], DOOR()), at(2.4, 0.97, [0.66, 1.52], SHOP(1)),
      ...cells([0.87, 3.89], 0.97, [pair(5.91, 8.18), pair(8.99, 10.76), pair(11.62, 13.08)], SASH(4, 4, {bar: 0.03})),
      ...cells([2.37], 1.15, [pair(5.91, 8.18), pair(8.99, 10.76), pair(11.62, 13.08)], SASH(4, 4, {bar: 0.03})),
    ],
    shell: {ridge: 17.2, rear: 11},
    gable: {axis: 2.37, neckHalf: 1.14, shoulderY: 14.35, footY: 13.75, clawTopY: 16.95, corniceY: 17.25, corniceH: 0.24, corniceHalf: 1.38, apexY: 18.25, crown: 'segment', hoist: 16.75,
      neck: {scroll: 0.42, wingTop: 0.26, crownHalf: 0.98, tympanum: C.brown, lights: [{s: 2.37, w: 1.08, y: [13.9, 15.3], cols: 2, sill: C.stone}]}},
    extra: (t, F) => {
      puiPosts(t, F, [[0.17, 0.24], [1.62, 0.24], [3.1, 0.24], [4.7, 0.24]], 1.67, 5.2, C.stone);
      longBand(t, F, 0, F.len, 5.2, 5.35, 0.2, C.stone); longBand(t, F, 0, F.len, 5.35, 5.58, 0.34, C.stone);
      ringSlab(t, F.f, 3.78, 4.34, 0.36, 0.42, 0.05, C.frame, -0.12);
      // the carved block over the light, the leaves the hoist beam sticks out of
      slab(t, F.f, 2.37, 15.75, 1.25, 0.14, 0.14, C.stone, 0); crest(t, F.f, 2.37, 15.9, 0.95, 'palmette', C.stone, 0.05);
      for (const y of [8.4, 10.91, 13.25]) slab(t, F.f, 2.37, y, 0.8, 0.13, 0.16, C.stone, 0);
      stoop(t, F.f, {t0: 3.22, t1: F.len - 0.03, top: 1.41, depth: 1.0, flights: [{t: 3.22, dir: -1, n: 5}], stone: C.hard, rail: C.iron});
    }});

  // ---- 498: the low house, red sashes, the deep white lijst with its teeth, a wooden restaurant front -------------------------
  houses.push({k: 1, tag: 'w01-16', at: line([2.19, -14.94], [-2.02, -16.1]), wall: C.black, pui: [3.13, C.tea],
    wins: [...cells([1.17, 3.04], 1.33, [pair(3.74, 5.86), pair(6.46, 8.18)], SASH(2, 2, {frame: C.stone})),
      at(1.23, 1.6, [0.1, 2.98], DOOR(2.2)), retailBay(3.14, 1.87, [0.86, 2.98], {signs: {main: {y0: 3.12, y1: 3.44, outM: 0.26}}})],
    shell: {ridge: 10.5, eaves: 9.75, run: 1.6, rear: 5.5}, cornice: {y: [8.95, 9.4, 9.85], proj: 0.55, dentils: 0.2},
    extra: (t, F) => {
      longBand(t, F, 0, F.len, 3.08, 3.48, 0.24, C.iron); puiPosts(t, F, [[0.14, 0.26], [2.13, 0.2], [F.len - 0.14, 0.26]], 0.06, 3.03, C.tea);
      drawHoistBeam(t, F, 1.12, 9.55, {c: C.black, hookC: C.dark, reach: 1.1, hook: {}});
    }});

  // ---- 496: black-brown brick, small panes, two stoops to a white pui, the bell with carved feet --------------------------------
  houses.push({k: 2, tag: 'w01-16', at: line([-2.02, -16.1], [-6.32, -17.29]), wall: C.black, pui: [4.58, C.stone],
    wins: [
      ...cells([0.87, 2.28, 3.7], 1, [pair(5.27, 7.24), pair(8.13, 9.85), pair(10.83, 12.21)], SASH(4, 4, {bar: 0.03})),
      ...cells([0.87, 3.7], 1, [pair(13.15, 14.4)], SASH(4, 3, {bar: 0.03})), at(2.28, 1.09, [12.95, 14.45], SASH(1, 1)),
      at(0.84, 0.85, [1.63, 3.48], DOOR()), at(3.86, 0.85, [1.63, 3.48], DOOR()),
      at(2.32, 1.52, [2.41, 4.43], SASH(6, 6, {bar: 0.03})), at(2.34, 1.31, [0.1, 1.58], DOOR()),
    ],
    shell: {ridge: 16.5, rear: 11},
    gable: {axis: 2.28, neckHalf: 0.86, shoulderY: 14.95, clawTopY: 16.6, corniceY: 17.0, corniceH: 0.2, corniceHalf: 1.18, apexY: 17.85, hoist: 16.75,
      bell: {band: 0.36, shell: true, feet: {kind: 'carved', w: 0.95, h: 0.75}, lights: [{s: 2.28, w: 1.0, y: [15.08, 16.02], cols: 1, sill: C.stone}]}},
    extra: (t, F) => {
      longBand(t, F, 0, F.len, 4.53, 4.66, 0.16, C.stone); longBand(t, F, 0, F.len, 4.66, 4.83, 0.3, C.stone);
      puiPosts(t, F, [[0.16, 0.2], [1.38, 0.2], [3.26, 0.2], [4.38, 0.2]], 1.63, 4.51, C.stone, 0.1);
      // the blue panels over the doors, a gold star on each
      for (const s of [0.84, 3.86]) { slab(t, F.f, s, 3.64, 0.78, 0.75, 0.04, C.blue, 0); disc(t, F.f, s, 4.04, 0.09, 0.03, C.tea, 0.04); }
      slab(t, F.f, 2.32, 1.87, 1.35, 0.26, 0.06, C.blue, 0);
      stoop(t, F.f, {t0: 0.05, t1: 1.31, top: 1.58, depth: 1.05, flights: [], stone: C.hard, rail: C.iron});
      stoop(t, F.f, {t0: 3.32, t1: F.len - 0.05, top: 1.58, depth: 1.05, flights: [], stone: C.hard, rail: C.iron});
    }});

  // ---- 494: the red-brown front of the 1880s, white blocks and keystones, a slate mansard, the round-headed dormer ---------------
  const w029: Win[] = [...cells([1.48, 3.22], 1.02, [pair(4.44, 6.31), pair(7.52, 9.34)], SASH(1, 2), 0.16),
    at(0.97, 1.02, [0.06, 2.58], DOOR(2.0)), at(2.91, 2.35, [1.26, 2.58], SHOP(2))];
  houses.push({k: 3, tag: 'w01-16', at: line([-6.32, -17.29], [-10.88, -18.43]), wall: C.red, pui: [3.69, C.hard], wins: w029,
    shell: {ridge: 12.35, eaves: 11.05, run: 0.75, rear: 9}, cornice: {y: [9.9, 10.55, 11.05], proj: 0.5, consoles: [0.46, 1.48, 2.35, 3.22, 4.24]},
    extra: (t, F) => {
      stripesBetween(t, F, [[6.11, 6.33], [9.14, 9.36], [7.5, 7.65]], w029, C.stone); longBand(t, F, 0, F.len, 7.12, 7.44, 0.1, C.stone);
      longBand(t, F, 0, F.len, 3.74, 4.27, 0.14, C.stone); longBand(t, F, 0, F.len, 4.21, 4.33, 0.2, C.stone);
      for (const s of [1.48, 3.22]) for (const y of [6.39, 9.4]) slab(t, F.f, s, y, 0.2, 0.42, 0.13, C.stone, 0);
      anchors(t, F, [[0.46, 6.82], [0.46, 9.75], [2.35, 6.82], [2.35, 9.75], [4.24, 6.82], [4.24, 9.75]], C.iron);
      awning(t, F.f, F.len / 2, 2.63, F.len - 0.1, 0.85, 1.3, C.blue);
      // the dormer: a pedimented window case with scrolled sides
      const s = 2.4;
      slab(t, F.f, s, 11.05, 1.35, 1.45, 1.1, C.stone, -1.0); faceWindow(t, F, s, 11.2, 0.78, 1.0, 0.1, FD);
      slab(t, F.f, s, 12.42, 1.75, 0.14, 1.25, C.stone, -1.0);
      poly(t, F.f, s, 12.56, Array.from({length: 11}, (_, i): [number, number] => [0.82 * Math.cos(Math.PI * i / 10), 0.68 * Math.sin(Math.PI * i / 10)]), 1.2, C.stone, -1.0);
      for (const e of [-1, 1] as const) { volute(t, F.f, s + e * 0.88, 11.3, 0.2, e, C.stone, {out: 0.05}); leaf(t, F.f, s + e * 0.74, 11.45, 0.8, 0.22, Math.PI / 2, 0.06, C.stone, 0.05); }
      drawHoistBeam(t, F, s, 12.72, {c: C.black, hookC: C.dark, reach: 1.0, out: 0.2, hook: {}});
    }});

  // ---- 492: black brick, four storeys of arched windows, bracketed lijst, the arched dormer; the pancake shop ---------------------
  houses.push({k: 4, tag: 'w01-16', at: line([-10.88, -18.43], [-15.27, -19.75]), wall: C.black, pui: [1.89, C.blue],
    wins: [...cells([0.96, 2.3, 3.62], 1.05, [pair(2.49, 4.54), pair(5.15, 6.92), pair(7.58, 9.29), pair(10.05, 11.46)], SASH(1, 2), 0.13),
      at(0.88, 0.88, [0.06, 1.82], DOOR()), at(2.23, 1.21, [0.51, 1.77], SHOP(1)), at(3.64, 0.94, [0.51, 1.77], SHOP(1))],
    shell: {ridge: 14.0, eaves: 12.8, run: 0.7, rear: 12}, cornice: {y: [11.92, 12.35, 12.8], proj: 0.5, consoles: [0.12, ...[1.62, 2.96], 4.46]},
    extra: (t, F) => {
      longBand(t, F, 0, F.len, 1.92, 2.23, 0.12, C.blue); longBand(t, F, 0, F.len, 2.23, 2.42, 0.28, C.stone);
      for (const s of [0.96, 2.3, 3.62]) for (const y of [2.96, 5.66, 8.01, 10.55]) slab(t, F.f, s, y, 1.27, 0.04, 0.04, C.iron, 0.03);
      const s = 2.3;
      slab(t, F.f, s, 12.8, 1.2, 0.95, 1.1, C.stone, -0.95); faceWindow(t, F, s, 12.88, 0.7, 0.66, 0.15, FD);
      poly(t, F.f, s, 13.75, Array.from({length: 11}, (_, i): [number, number] => [0.72 * Math.cos(Math.PI * i / 10), 0.6 * Math.sin(Math.PI * i / 10)]), 1.2, C.stone, -0.95);
      drawHoistBeam(t, F, s, 14.0, {c: C.black, hookC: C.dark, reach: 0.9, out: 0.2, hook: {}});
    }});

  // ---- 490: 1862, red brick laced with white, shells over the windows, the stepped top with its date ----------------------------
  const w027: Win[] = [...cells([1.38, 3.19], 1.12, [pair(4.19, 6.01), pair(7.17, 8.99)], SASH(2, 2)),
    at(2.31, 1.43, [10.35, 11.51], SASH(2, 1)), retailBay(2.25, 3.63, [0.45, 2.37], {signs: {main: {y0: 3.3, y1: 3.66, outM: 0.08}}}), at(2.25, 3.63, [2.47, 3.23], SASH(4, 2))];
  houses.push({k: 5, tag: 'w01-16', at: line([-15.27, -19.75], [-19.55, -21.18]), wall: C.red, pui: [3.74, C.stone], wins: w027,
    shell: {across: true, acrossOnFront: true, depth: 11.4, eaves: 10.5, ridge: 12.4, rear: 8, steps: []}, cornice: {y: [3.74, 3.99, 4.22], proj: 0.34},
    extra: (t, F) => {
      stripesBetween(t, F, [[5.4, 5.55], [6.16, 6.41], [8.48, 8.64], [9.19, 9.44]], w027, C.stone);
      longBand(t, F, 0, F.len, 6.97, 7.19, 0.1, C.stone);
      for (const s of [1.38, 3.19]) for (const y of [6.11, 9.14]) {
        slab(t, F.f, s, y, 1.25, 0.12, 0.13, C.stone, 0);
        poly(t, F.f, s, y + 0.12, Array.from({length: 9}, (_, i): [number, number] => [0.52 * Math.cos(Math.PI * i / 8), 0.46 * Math.sin(Math.PI * i / 8)]), 0.05, C.stone, 0);
        for (let i = -2; i <= 2; i++) leaf(t, F.f, s, y + 0.13, 0.5, 0.2, Math.PI / 2 - i * 0.55, 0.07, C.stone, 0.05);
      }
      // the top storey between its scrolls, the lijst, and the little temple with the year on it
      const s = 2.31, f = F.f;
      slab(t, f, s, 10.1, 2.95, 2.5, 0.5, C.red, -0.45); longBand(t, F, 0, F.len, 10.05, 10.32, 0.14, C.stone);
      faceWindow(t, F, s, 10.4, 1.1, 0.95, 0.05, FD);
      for (const y of [11.64]) for (const e of [-1, 1]) slab(t, f, s + e * 1.12, y, 0.7, 0.2, 0.04, C.stone, 0.05);
      poly(t, f, s, 11.6, [[-0.72, 0], [0.72, 0], [0.5, 0.3], [0, 0.46], [-0.5, 0.3]], 0.12, C.stone, 0.05); crest(t, f, s, 11.66, 0.4, 'palmette', C.stone, 0.15);
      slab(t, f, s, 12.45, 3.05, 0.2, 0.62, C.stone, -0.41); slab(t, f, s, 12.65, 3.3, 0.2, 0.82, C.stone, -0.41);
      for (const e of [-1, 1] as const) { volute(t, f, s + e * 1.75, 10.85, 0.27, e, C.stone, {out: 0.02}); leaf(t, f, s + e * 1.56, 11.05, 0.85, 0.24, Math.PI / 2, 0.08, C.stone, 0.03); }
      slab(t, f, s, 12.85, 1.5, 1.05, 0.5, C.red, -0.45); slab(t, f, s, 12.95, 0.95, 0.8, 0.08, C.stone, 0.05); ringSlab(t, f, s, 13.35, 0.2, 0.27, 0.04, C.stone, 0.13);
      for (const e of [-1, 1]) slab(t, f, s + e * 0.65, 12.85, 0.2, 1.05, 0.1, C.stone, 0.05);
      slab(t, f, s, 13.9, 1.85, 0.18, 0.78, C.stone, -0.41);
      poly(t, f, s, 14.08, Array.from({length: 9}, (_, i): [number, number] => [0.7 * Math.cos(Math.PI * i / 8), 0.5 * Math.sin(Math.PI * i / 8)]), 0.55, C.stone, -0.41);
    }});

  // ---- 488: plain brown brick, three arched windows a storey, the wide bracketed lijst, a cream shop front -------------------------
  houses.push({k: 6, tag: 'w01-16', at: line([-19.55, -21.18], [-24.29, -24.05]), wall: C.brown, pui: [3.64, C.stone],
    wins: [...cells([1.01, 2.63, 4.31], 1.17, [pair(4.16, 6.51), pair(7.42, 9.39)], SASH(2, 3), 0.15), ...cells([1.01, 2.63, 4.31], 1.17, [pair(10.3, 11.51)], SASH(2, 2), 0.13),
      at(0.71, 0.87, [0.06, 2.47], DOOR()), at(0.71, 0.87, [2.73, 3.25], SASH(3, 1), {head: {spring: 3.11, segmental: true}}),
      retailBay(2.72, 2.66, [0.8, 2.63], {signs: {main: {y0: 3.6, y1: 3.83, outM: 0.17}}}), at(2.72, 2.66, [2.79, 3.41], SASH(2, 1), {head: {spring: 3.13, segmental: true}}),
      at(4.87, 1.03, [0.06, 2.58], DOOR()), at(4.87, 1.03, [2.79, 3.28], SASH(4, 1), {head: {spring: 3.13, segmental: true}})],
    shell: {ridge: 15.6, eaves: 13.2, rear: 10}, cornice: {y: [12.22, 12.75, 13.2], proj: 0.6, consoles: [0.27, 1.85, 3.58, 5.27]},
    extra: (t, F) => {
      longBand(t, F, 0, F.len, 3.59, 3.84, 0.16, C.stone); longBand(t, F, 0, F.len, 3.84, 4.12, 0.34, C.stone);
      puiPosts(t, F, [[0.13, 0.18], [1.27, 0.18], [4.18, 0.18], [5.45, 0.18]], 0.06, 3.53, C.stone, 0.1); slab(t, F.f, 2.72, 2.32, 0.02, 0.02, 0.02, C.stone, 0);
      anchors(t, F, [[0.22, 6.97], [0.22, 9.85], [1.82, 6.97], [1.82, 9.85], [3.48, 6.97], [3.48, 9.85], [5.21, 6.97], [5.21, 9.85]], C.iron);
      // the hoist dormer on the roof behind the lijst
      slab(t, F.f, 2.77, 13.2, 1.1, 1.0, 1.2, C.stone, -1.4); poly(t, F.f, 2.77, 14.2, [[-0.68, 0], [0.68, 0], [0, 0.4]], 1.3, C.stone, -1.4);
      faceWindow(t, F, 2.77, 13.3, 0.62, 0.68, -0.2, FD); drawHoistBeam(t, F, 2.77, 14.1, {c: C.black, hookC: C.dark, reach: 1.2, out: -0.1, hook: {}});
    }});

  // ---- 486: purple-brown brick, the wooden shop front, white shutters, a scrolled neck under a pediment -------------------------
  houses.push({k: 7, tag: 'w06-31', at: line([-24.29, -24.05], [-29.25, -27.04]), wall: C.brown, pui: [4.65, C.wood],
    wins: [
      ...cells([0.95], 1.32, [pair(5.96, 8.03), pair(8.79, 10.5), pair(11.36, 12.68)], SASH(1, 2)),
      ...cells([2.72, 4.56], 1.43, [pair(5.98, 8.08), pair(8.81, 10.55)], SASH(2, 2)), at(4.56, 1.37, [11.51, 12.73], SASH(2, 2)),
      at(2.72, 1.43, [11.21, 12.78], SASH(2, 2), {shutters: {c: C.stone, width: 0.62, rails: 2}}),
      at(2.96, 4.43, [3.13, 4.54], SASH(6, 2, {frame: C.wood})), at(1.32, 1.06, [0.06, 2.78], DOOR()),
      retailBay(2.96, 1.79, [0.25, 2.78], {signs: {main: {y0: 2.83, y1: 3.1, outM: 0.1}}}), at(4.64, 1.06, [0.61, 2.78], SHOP(1, [1.6], C.wood)),
    ],
    shell: {ridge: 16.3, rear: 10},
    gable: {axis: 2.77, neckHalf: 1.17, shoulderY: 13.85, footY: 13.35, clawTopY: 15.7, corniceY: 16.45, corniceH: 0.24, corniceHalf: 1.42, apexY: 17.3, hoist: 15.95,
      neck: {scroll: 0.3, wingTop: 0.24, lights: [{s: 2.77, w: 0.95, y: [13.5, 14.75], cols: 2, sill: C.stone}]}},
    extra: (t, F) => {
      // the pale block round the light, and its two shutters folded back
      for (const e of [-1, 1]) { slab(t, F.f, 2.77 + e * 0.86, 13.9, 0.5, 1.1, 0.06, C.stone, 0); slab(t, F.f, 2.77 + e * 0.86, 14.1, 0.34, 0.7, 0.05, C.frame, 0.06); }
      longBand(t, F, 0, F.len, 4.63, 5, 0.18, C.wood); longBand(t, F, 0, F.len, 5, 5.15, 0.32, C.wood); longBand(t, F, 0.4, F.len - 0.4, 2.85, 3.05, 0.26, C.wood);
      puiPosts(t, F, [[0.25, 0.44], [F.len - 0.25, 0.44]], 0.06, 4.6, C.wood, 0.14);
      anchors(t, F, [[0.14, 8.18], [0.14, 10.66], [1.83, 8.18], [1.83, 10.66], [3.64, 8.18], [3.64, 10.66], [5.51, 8.18], [5.51, 10.66]], C.iron);
    }});

  // ---- 484: grey-black paint, the cheese shop's tall window, a stoop to the framed door, garlands down the neck --------------------
  houses.push({k: 8, tag: 'w06-31', at: line([-29.31, -27.06], [-33.63, -29.75]), wall: C.grey, pui: [2.17, C.iron],
    wins: [
      ...cells([1.01, 2.45, 3.88], 1.06, [pair(6.41, 8.48), pair(8.84, 10.71)], SASH(2, 3)), ...cells([0.9, 4.09], 0.72, [pair(11.67, 12.88)], SASH(1, 2)), at(2.5, 1.33, [11.39, 12.85], SASH(2, 2)),
      at(1.7, 2.55, [2.27, 5.86], SHOP(2, [2.2])), at(4.04, 0.9, [1.64, 3.79], DOOR()), at(4.04, 0.9, [3.99, 5.76], SASH(1, 1)),
      at(0.8, 1.17, [0.06, 1.52], DOOR()), at(2.18, 0.74, [0.71, 1.46], SHOP(1)),
    ],
    shell: {ridge: 15.5, rear: 11},
    gable: {axis: 2.55, neckHalf: 1.2, shoulderY: 13.4, clawTopY: 15.5, corniceY: 15.6, corniceH: 0.24, corniceHalf: 1.45, apexY: 16.45, hoist: 15.1,
      neck: {wings: 'garland', wingTop: 0.24, lights: [{s: 2.55, w: 0.92, y: [13.62, 14.7], cols: 2, rows: 2, sill: C.stone}]}},
    extra: (t, F) => {
      for (const s of [0.42, F.len - 0.42]) crest(t, F.f, s, 13.48, 0.5, 'vase', C.stone, 0);
      longBand(t, F, 0, 3.3, 1.62, 2.17, 0.12, C.iron);
      for (const s of [3.4, 4.73]) { slab(t, F.f, s, 1.57, 0.24, 4.25, 0.18, C.stone, 0); volute(t, F.f, s, 5.91, 0.14, 1, C.stone, {out: 0.18}); }
      slab(t, F.f, 4.06, 5.84, 1.65, 0.24, 0.2, C.stone, 0); slab(t, F.f, 4.06, 6.08, 1.85, 0.2, 0.38, C.stone, 0); slab(t, F.f, 4.04, 3.81, 1.0, 0.14, 0.1, C.stone, 0);
      for (const y of [6.46, 8.89]) for (const s of [1.01, 3.88]) windowRail(t, F, s, 1.05, y, 0.48, C.iron, {rings: true, bars: 6});
      stoop(t, F.f, {t0: 3.46, t1: F.len - 0.03, top: 1.57, depth: 1.05, flights: [{t: 3.46, dir: -1, n: 5}], stone: C.hard, rail: C.iron});
    }});

  // ---- 480-482: two houses in one outline over the coffee shop's grey front; the taller left one wears a frieze of garlands -----------
  const L252 = line([-33.67, -29.88], [-39.66, -33.54]), M = 3.43;
  houses.push({k: 9, tag: 'w06-31', at: L252, wall: C.black, pui: [3.69, C.shop],
    wins: [
      ...cells([1.06, 2.65], 1.23, [pair(4.09, 6.01), pair(6.82, 8.23), pair(8.99, 10.2)], SASH(2, 2)), ...cells([4.55, 6.13], 1.25, [pair(4.09, 6.11), pair(6.87, 8.64)], SASH(2, 3)),
      retailBay(1.31, 1.5, [0.75, 2.58], {signs: {}}), retailBay(3.73, 1.95, [0.15, 2.58], {signs: {main: {y0: 3.1, y1: 3.5, outM: 0.12}}}), retailBay(5.85, 1.5, [0.75, 2.58], {signs: {}}),
    ],
    shell: {ridge: 12.9, eaves: 12.3, run: 2.5, rear: 10},
    cornice: {y: [10.86, 11.65, 12.3], proj: 0.6, dentils: 0.16, t: [0, M]},
    extra: (t, F) => {
      for (let k = 0; k < 4; k++) garland(t, F.f, M * (k + 0.5) / 4, 11.5, 0.32, 0.17, C.stone, 0.06);
      lijst(t, F, {y: [8.94, 9.65, 10.2], proj: 0.55, t: [M, F.len]}, C.stone);
      // the white attic over the right-hand house
      slab(t, F.f, (M + F.len) / 2, 10.2, F.len - M, 1.75, 0.08, C.stone, 0); faceWindow(t, F, 5.18, 10.55, 1.5, 0.75, 0.08, FD); slab(t, F.f, (M + F.len) / 2, 11.95, F.len - M, 0.35, 0.3, C.stone, 0);
      longBand(t, F, 0, F.len, 3.74, 3.99, 0.2, C.shop); longBand(t, F, 0, F.len, 2.78, 2.93, 0.32, C.shop);
      puiPosts(t, F, [[0.15, 0.28], [2.4, 0.24], [4.93, 0.24], [F.len - 0.15, 0.28]], 0.06, 2.78, C.shop, 0.1);
      for (const s of [1.06, 2.65, 4.55, 6.13]) windowRail(t, F, s, 1.3, 4.19, 0.82, C.iron, {bars: 7});
    }});
  // its back on the Reguliersdwarsstraat (TMX7316010203-001047_pano_0000_003985, January 2019): a neck gable and a lijst side by side
  houses.push({k: 9, tag: 'w05-196', at: line([-53.03, -6.23], [-47.1, -2.32]), wall: C.black, pui: [3.9, C.shop], shell: null,
    wins: [...cells([0.75, 2.2], 1.1, [pair(4.75, 6.6), pair(7.2, 9.0)], SASH(1, 2)), ...cells([4.05, 5.5], 1.1, [pair(4.75, 6.6), pair(7.2, 9.0)], SASH(2, 2)),
      at(1.5, 2.6, [0.4, 2.9], SHOP(3, [2.0])), at(3.9, 0.9, [0.1, 2.3], DOOR()), at(5.7, 1.5, [1.3, 3.7], SASH(4, 5, {bar: 0.03}))],
    extra: (t, F) => {
      lijst(t, F, {y: [9.15, 9.5, 10.05], proj: 0.5, t: [3.25, F.len]}, C.stone);
      scrollNeckGable(t, F.f, {x0: 0.02, x1: 3.22, thick: 0.45, axis: 1.52, neckHalf: 0.85, shoulderY: 10, clawTopY: 12.1, corniceY: 12.4, corniceH: 0.18, corniceHalf: 1.0, apexY: 13.0, crown: 'segment'},
        {flush: true, brick: C.black, stone: C.stone, scroll: 0.32, wingTop: 0.18, crownHalf: 0.72, shell: true, lights: [{s: 1.52, w: 0.85, y: [10.12, 11.25], cols: 1, sill: C.stone}]});
      drawHoistBeam(t, F, 1.52, 11.95, {c: C.black, hookC: C.dark, reach: 0.9, hook: {}});
      // the roofs behind them
      poly(t, F.f, 1.6, 10, [[-1.55, 0], [1.55, 0], [0, 1.9]], 5, C.slate, -5.46);
      slab(t, F.f, 5.15, 10, 1.1, 1.1, 1.2, C.stone, -1.3); slab(t, F.f, 5.15, 11.1, 1.35, 0.14, 1.4, C.stone, -1.35); faceWindow(t, F, 5.15, 10.15, 0.62, 0.66, -0.1, FD);
    }});

  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.slate});
}