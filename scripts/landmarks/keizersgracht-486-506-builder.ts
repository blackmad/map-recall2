import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {longBand, retailBay, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {crest, garland, leaf} from './canal-gables';
import {stoop} from './canal-front-kit';
import {anchors, canalRow, ovalLight, photoGrid, puiPosts, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-486-506-footprints.json';

/**
 * Keizersgracht 506 down to 486, the even side from the Leidsestraat's corner on, seen from the canal left to right.
 * Read off TMX7316010203-001975_pano_0000_000129 to 000134 (a boat, 22 January 2021, 21 to 25 m off, bare trees): grid `u`. The doors,
 * shops and cellars behind the parked cars come from the street cars right in front (2018 to 2023, one a house): grid `d`.
 */
const C = {
  brown: 'brick', red: 'pink', black: 'bronze', pale: 'greyBrick', shop: 'green', sand: 'ochre', door: 'red', hard: 'concrete',
  stone: 'stone', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'gold',
} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), SHOP = (n: number) => SASH(n, 1, {depth: 0.2, edge: 0.09, bar: 0.07}), FD = {frame: C.frame, dark: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});

export function buildKeizersgracht486506(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 506: brown brick, the white pui with its high transom, a neck between long carved wings, garlands round the light
    const u = photoGrid(0, 0), d = photoGrid(0, -0.55);
    houses.push({k: 0, tag: 'w01-44', at: line([6.6, -1.81], [2.94, -5.35]), wall: C.brown, pui: [5.0, C.stone],
      wins: [...cells([1.02, 2.52, 4.0], 1.15, [u.p(5.75, 7.65), u.p(8.6, 10.1)], SASH(2, 2)),
        at(2.2, 4.0, d.p(3.85, 5.3), SASH(4, 1)), at(0.72, 0.8, d.p(0.62, 3.4), DOOR()), at(1.6, 0.75, d.p(0.62, 3.4), DOOR()), at(3.1, 1.95, d.p(1.1, 3.6), SHOP(2))],
      shell: {ridge: 13.9, rear: 10},
      gable: {axis: 2.55, neckHalf: 1.2, shoulderY: 11.05, footY: 10.6, clawTopY: 13.6, corniceY: 14.05, corniceH: 0.22, corniceHalf: 1.5, apexY: 14.95, crown: 'triangle', hoist: 13.45,
        neck: {scroll: 0.34, wingTop: 0.2, lights: [{s: 2.55, w: 1.02, y: [10.85, 12.15], cols: 2, sill: C.stone}]}},
      extra: (t, F) => {
        for (const e of [-1, 1]) garland(t, F.f, 2.55 + e * 0.78, 13.6, 1.9, 0.2, C.stone, 0.05); garland(t, F.f, 2.55, 13.75, 0.35, 0.5, C.stone, 0.05);
        longBand(t, F, 0, F.len, 4.95, 5.15, 0.18, C.stone); longBand(t, F, 0, F.len, 5.15, 5.35, 0.34, C.stone); longBand(t, F, 0.2, F.len - 0.75, 3.0, 3.18, 0.16, C.stone);
        puiPosts(t, F, [[0.14, 0.24], [2.02, 0.12], [4.5, 0.62]], 0.06, 4.95, C.stone, 0.1);
      }});
  }
  { // ---- 504: its twin gable on near-black brick, uneven bays, tall small-paned shop windows and a round light over the door
    const u = photoGrid(0, 0), d = photoGrid(-0.2, -0.55), x = d.s(4.1);
    houses.push({k: 1, tag: 'w01-44', at: line([2.9, -5.3], [-0.78, -8.74]), wall: C.black, pui: [1.55, C.stone],
      wins: [...cells([0.88, 4.15], 0.9, [u.p(5.75, 7.8), u.p(8.9, 10.1)], SASH(3, 4, {bar: 0.03})), at(2.55, 1.35, u.p(5.75, 7.8), SASH(4, 4, {bar: 0.03})), at(2.55, 1.3, u.p(8.9, 10.15), SASH(2, 2)),
        ...cells(d.ss(0.8, 2.3), 1.15, [d.p(2.42, 5.4)], SASH(4, 6, {bar: 0.03})), at(x, 0.95, d.p(1.8, 3.92), DOOR()), at(x, 0.95, d.p(4.1, 5.4), SASH(1, 1)),
        ...cells(d.ss(0.7, 1.7), 0.8, [d.p(0.75, 1.3)], SHOP(1)), at(x + 0.1, 0.9, [0.08, 0.95], DOOR())],
      shell: {ridge: 13.9, rear: 10},
      gable: {axis: 2.55, neckHalf: 1.2, shoulderY: 11.05, footY: 10.6, clawTopY: 13.6, corniceY: 14.15, corniceH: 0.22, corniceHalf: 1.5, apexY: 15.0, crown: 'triangle', hoist: 13.5,
        neck: {scroll: 0.34, wingTop: 0.2, lights: [{s: 2.55, w: 1.0, y: [11.1, 12.25], cols: 2, sill: C.stone}]}},
      extra: (t, F) => {
        for (const e of [-1, 1]) garland(t, F.f, 2.55 + e * 0.78, 13.7, 2.2, 0.2, C.stone, 0.05); garland(t, F.f, 2.55, 13.85, 0.35, 0.5, C.stone, 0.05);
        puiPosts(t, F, [[x - 0.62, 0.2], [x + 0.62, 0.2]], 1.3, 4.95, C.stone, 0.08); ringSlab(t, F.f, x, d.y(4.76), 0.4, 0.45, 0.05, C.frame, -0.12);
        stoop(t, F.f, {t0: x - 0.7, t1: F.len - 0.03, top: 1.22, depth: 1.05, flights: [{t: x - 0.7, dir: -1, n: 5}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 502: 1905, black brick with white lintels and sills, the crowstep gable, the black shop front under its planter
    const u = photoGrid(-0.1, 0.25), d = photoGrid(-0.1, -0.5), x = u.s(2.68), w502 = [u.p(4.0, 5.85), u.p(7.1, 9.0)] as [number, number][];
    houses.push({k: 2, tag: 'w01-44', at: line([-0.71, -8.87], [-4.41, -12.39]), wall: C.black, pui: [3.7, C.dark],
      wins: [...cells(u.ss(1.1, 4.2), 0.72, w502, SASH(2, 4, {bar: 0.03})), ...cells([x], 1.35, w502, SASH(4, 4, {bar: 0.03})),
        at(d.s(1.3), 0.95, d.p(0.62, 3.6), DOOR(1.6)), retailBay(d.s(3.6), 2.95, d.p(1.0, 3.6), {signs: {}})],
      shell: {ridge: 14.4, rear: 11},
      gable: {axis: x, neckHalf: 0.5, shoulderY: 10.95, footY: 10.6, clawTopY: 11, corniceY: 14, corniceH: 0.2, corniceHalf: 0.6, apexY: 15, crown: 'triangle', hoist: 13.0,
        step: {steps: [[2.5, 10.95], [2.0, 12.0], [1.5, 13.1], [1.0, 14.15], [0.48, 14.95]], lights: [{s: x, w: 0.72, y: [10.85, 12.15]}]}},
      extra: (t, F) => {
        for (const [y0, y1] of w502) for (const [s, w] of [[u.s(1.1), 1.0], [x, 1.7], [u.s(4.2), 1.0]]) {
          slab(t, F.f, s, y1 + 0.02, w, 0.2, 0.09, C.stone, 0); for (const e of [-1, 1]) slab(t, F.f, s + e * (w / 2 - 0.09), y1 - 0.12, 0.18, 0.34, 0.1, C.stone, 0); slab(t, F.f, s, y0 - 0.17, w, 0.15, 0.13, C.stone, 0);
        }
        slab(t, F.f, x, 12.28, 1.15, 0.2, 0.1, C.stone, 0); slab(t, F.f, x, 10.68, 1.15, 0.14, 0.12, C.stone, 0);
        longBand(t, F, 0, F.len, 3.28, 3.7, 0.12, C.dark); longBand(t, F, 0, F.len, 3.7, 3.85, 0.26, C.dark);
        // the planter over the shop door, green and thick
        slab(t, F.f, x, 3.86, 1.9, 0.12, 0.5, C.dark, 0); for (let k = 0; k < 9; k++) leaf(t, F.f, x - 0.8 + k * 0.2, 3.95, 0.75 + 0.12 * (k % 3), 0.4, Math.PI / 2 + (k - 4) * 0.09, 0.18, C.shop, 0.22, 0.16);
        // a lamp bracket on each side; the shop's gold name is not drawn
        for (const s of [0.35, F.len - 0.35]) slab(t, F.f, s, 3.0, 0.1, 0.26, 0.2, C.iron, 0);
      }});
  }
  { // ---- 500: 1892, pale painted, three wide bays, a slate mansard with its pedimented dormer, the white shop front between stone posts
    const u = photoGrid(0, 0.4), d = photoGrid(0, -0.45), cols = [1.65, 4.1, 6.6], x = 4.12;
    houses.push({k: 3, tag: 'w01-44', at: line([-4.41, -12.39], [-10.38, -18.09]), wall: C.pale, pui: [5.35, C.frame],
      wins: [...cells(cols, 1.4, [u.p(5.75, 7.45), u.p(8.55, 9.7)], SASH(1, 2)),
        at(1.45, 1.3, d.p(3.95, 5.2), SHOP(2)), at(5.05, 5.5, d.p(3.95, 5.2), SHOP(9)), at(1.45, 1.2, d.p(3.3, 3.82), SHOP(1)), at(4.0, 3.45, d.p(3.3, 3.82), SHOP(1)), at(6.75, 1.6, d.p(3.3, 3.82), SHOP(1)),
        at(1.45, 0.95, d.p(0.62, 2.95), DOOR()), retailBay(3.85, 3.3, d.p(1.1, 2.95), {signs: {main: {y0: 4.9, y1: 5.3, outM: 0.16}}}), at(6.42, 0.9, d.p(0.65, 2.95), DOOR())],
      shell: {ridge: 13.8, eaves: 11.0, run: 1.1, rear: 9}, cornice: {y: [10.35, 10.65, 11.0], proj: 0.4, colour: C.pale},
      extra: (t, F) => {
        slab(t, F.f, 6.42, 0.3, 0.82, 1.85, 0.05, C.door, -0.1);
        for (const s of [0.36, F.len - 0.36]) { slab(t, F.f, s, 0.06, 0.66, 5.15, 0.16, C.hard, 0); slab(t, F.f, s, 5.2, 0.74, 0.18, 0.24, C.hard, 0); slab(t, F.f, s, 5.38, 0.5, 0.22, 0.16, C.hard, 0); }
        longBand(t, F, 0.7, F.len - 0.7, 4.85, 5.35, 0.14, C.shop); longBand(t, F, 0.7, F.len - 0.7, 5.35, 5.45, 0.24, C.hard);
        longBand(t, F, 0, F.len, u.y(8.12), u.y(8.3), 0.08, C.stone);
        for (const s of [0.45, 2.9, 5.35, 7.85]) { slab(t, F.f, s, u.y(7.45), 0.26, 0.46, 0.16, C.dark, 0); slab(t, F.f, s, u.y(8.3), 0.22, 1.6, 0.05, C.stone, 0); }
        for (const s of cols) windowRail(t, F, s, 1.42, u.y(5.82), 0.3, C.iron, {bars: 9});
        // the dormer: a white case with an arched light, a pediment, a vase on each side
        slab(t, F.f, x, 11.0, 1.7, 2.35, 1.3, C.stone, -1.2); faceWindow(t, F, x, 11.55, 0.78, 1.25, 0.1, FD);
        slab(t, F.f, x, 13.35, 2.0, 0.14, 1.5, C.stone, -1.2); poly(t, F.f, x, 13.49, [[-1.0, 0], [1.0, 0], [0, 0.5]], 1.45, C.stone, -1.2);
        for (const e of [-1, 1]) { leaf(t, F.f, x + e * 0.98, 11.05, 1.2, 0.4, Math.PI / 2, 0.1, C.stone, 0); crest(t, F.f, x + e * 1.42, 11.0, 0.75, 'vase', C.stone, 0); }
      }});
  }
  { // ---- 498: red-brown brick, a studio window over the second storey, a small balcony, the hardstone cellar storey under a stoop
    const u = photoGrid(0, 0.4), d = photoGrid(-0.05, -0.5);
    houses.push({k: 4, tag: 'w01-44', at: line([-10.45, -18.01], [-14.07, -21.45]), wall: C.red, pui: [2.15, C.hard],
      wins: [at(2.5, 3.75, u.p(8.15, 11.05), SASH(3, 2, {})), ...cells([0.98, 3.92], 1.02, [u.p(5.45, 7.25)], SASH(1, 2)), at(2.45, 1.0, u.p(5.15, 7.25), SASH(2, 1)),
        ...cells([2.45, 3.92], 1.05, [u.p(1.9, 4.5)], SASH(1, 2)), at(0.98, 1.0, u.p(1.35, 3.45), DOOR()), at(0.98, 1.0, u.p(3.65, 4.5), SASH(1, 1)),
        at(0.95, 1.0, [0.1, 1.35], DOOR()), at(3.95, 0.95, [0.35, 1.6], DOOR())],
      shell: {ridge: 14.6, eaves: 14.0, run: 2.5, rear: 9}, cornice: {y: [u.y(12.35), u.y(13.05), 14.0], proj: 0.5},
      extra: (t, F) => {
        slab(t, F.f, 2.45, 5.38, 1.35, 0.14, 0.62, C.hard, 0); windowRail(t, F, 2.45, 1.25, 5.52, 0.85, C.iron, {out: 0.52, bars: 8, rings: true});
        longBand(t, F, 0, F.len, 2.15, 2.28, 0.08, C.hard); anchors(t, F, [[1.75, 7.95], [3.2, 7.95], [0.3, 7.95], [4.65, 7.95]], C.iron);
        slab(t, F.f, 1.72, 3.7, 0.22, 0.5, 0.36, C.dark, 0);
        stoop(t, F.f, {t0: 0.1, t1: 1.6, top: 1.62, depth: 1.0, flights: [{t: 1.6, dir: 1, n: 6}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 494-496: the wide sandstone front of the 1900s: five arches, five arched sashes a storey under a toothed cornice
    const u = photoGrid(-0.25, 0.5), cols = u.ss(2.15, 3.9, 5.62, 7.4, 9.15), x = cols[2];
    const w494: Win[] = [...cells(cols, 1.22, [u.p(3.85, 6.35)], SASH(1, 2, {frame: C.dark}), 0.34), ...cells(cols, 1.22, [u.p(7.75, 10.05)], SASH(1, 2, {frame: C.dark}), 0.2), ...cells(cols, 1.22, [u.p(11.35, 12.8)], SASH(2, 1, {frame: C.dark})),
      ...cells(cols.filter(s => s !== x), 1.22, [u.p(0.45, 2.55)], SASH(1, 2, {frame: C.dark}), 0.4), at(x, 1.24, u.p(-0.3, 2.55), DOOR(2.05), {head: {spring: u.y(2.15), segmental: true}})];
    houses.push({k: 5, tag: 'w01-44', at: line([-14.07, -21.45], [-21.13, -28.13]), wall: C.sand, wins: w494,
      shell: {ridge: 16.0, eaves: 14.65, run: 3, rear: 12}, cornice: {y: [13.55, 14.2, 14.65], proj: 0.55, dentils: 0.3, colour: C.sand},
      extra: (t, F) => {
        for (const s of cols) {
          for (const [y, r] of [[u.y(6.35), 0.34], [u.y(2.55), 0.4]]) for (const e of [-1, 1]) { slab(t, F.f, s + e * 0.75, y - r - 0.5, 0.16, r + 0.45, 0.07, C.sand, 0); slab(t, F.f, s + e * 0.42, y + 0.05, 0.86, 0.14, 0.07, C.sand, 0); }
          slab(t, F.f, s, u.y(10.05) + 0.05, 1.5, 0.12, 0.08, C.sand, 0); windowRail(t, F, s, 1.2, u.y(3.9), 0.36, C.iron, {bars: 7, rings: true}); slab(t, F.f, s, u.y(3.55), 1.55, 0.22, 0.16, C.sand, 0);
          slab(t, F.f, s, u.y(7.45), 1.5, 0.14, 0.12, C.sand, 0); slab(t, F.f, s, u.y(11.05), 1.5, 0.14, 0.12, C.sand, 0);
        }
        longBand(t, F, 0, F.len, 0.06, 0.5, 0.08, C.hard); longBand(t, F, 0, F.len, u.y(3.2), u.y(3.4), 0.12, C.sand); longBand(t, F, 0, F.len, u.y(6.95), u.y(7.1), 0.09, C.sand);
        // the flag pole, and the roof house behind the cornice
        slab(t, F.f, x, 8.7, 0.07, 6.1, 0.07, C.stone, 0.75); slab(t, F.f, x, 9.0, 0.07, 0.07, 0.75, C.iron, 0);
        const g = cols[3]; poly(t, F.f, g, 14.6, [[-0.95, 0], [0.95, 0], [0, 1.2]], 2.4, C.slate, -2.9);
      }});
  }
  { // ---- 492: brown brick, wide sashes, the hardstone ground storey, a low neck with vases and a shell on top
    const u = photoGrid(-0.4, 0), d = photoGrid(-0.4, -0.35), cols = u.ss(1.55, 3.35, 5.2);
    houses.push({k: 6, tag: 'w01-44', at: line([-21.13, -28.13], [-25.19, -31.98]), wall: C.brown, pui: [1.85, C.hard],
      wins: [...cells(cols, 1.12, [u.p(1.98, 4.85), u.p(5.9, 8.3), u.p(9.15, 10.85), u.p(11.85, 12.9)], SASH(1, 2)),
        at(cols[0], 0.95, d.p(0.42, 2.0), DOOR()), ...cells(cols.slice(1), 0.95, [d.p(0.75, 1.95)], SHOP(2))],
      shell: {ridge: 16.4, rear: 12},
      gable: {axis: u.s(3.4), neckHalf: 1.22, shoulderY: 13.75, footY: 13.4, clawTopY: 14.5, corniceY: 16.35, corniceH: 0.24, corniceHalf: 1.45, apexY: 17.3, crown: 'segment', hoist: 15.8,
        neck: {scroll: 0.3, wingTop: 0.16, lights: [{s: u.s(3.4), w: 0.95, y: [13.95, 15.2], cols: 1, sill: C.stone}]}},
      extra: (t, F) => {
        for (const s of [0.3, F.len - 0.3]) crest(t, F.f, s, 13.95, 0.95, 'vase', C.stone, 0);
        crest(t, F.f, u.s(3.4), 17.25, 0.5, 'palmette', C.stone, 0);
        longBand(t, F, 0, F.len, u.y(5.25), u.y(5.42), 0.2, C.hard); longBand(t, F, 0, F.len, 1.72, 1.85, 0.1, C.hard); for (const s of u.ss(2.45, 4.28)) slab(t, F.f, s, u.y(4.9), 0.2, 0.36, 0.18, C.hard, 0);
        for (const y of [2.05, 5.97, 9.22]) for (const s of cols) windowRail(t, F, s, 1.1, y, 0.36, C.iron, {bars: 7});
        anchors(t, F, u.ss(0.75, 2.45, 4.28, 5.8).flatMap(s => [[s, 8.75], [s, 11.35]] as [number, number][]), C.iron);
      }});
  }
  { // ---- 490: narrow black brick, two bays, three small lights and two ovals under a plain deep lijst
    const u = photoGrid(-0.45, 0), d = photoGrid(-0.35, -0.35), cols = u.ss(1.5, 3.02);
    houses.push({k: 7, tag: 'w01-44', at: line([-25.19, -31.98], [-27.7, -34.35]), wall: C.black, pui: [2.1, C.hard],
      wins: [...cells(cols, 1.08, [u.p(2.3, 4.75), u.p(5.6, 7.55), u.p(8.28, 9.9)], SASH(1, 2)), at(u.s(2.25), 0.85, u.p(10.8, 12.05), SASH(3, 3, {bar: 0.03})), at(u.s(2.25), 0.62, u.p(12.75, 13.4), SASH(1, 1)),
        at(cols[0], 0.95, [0.1, 2.0], DOOR(1.7)), at(cols[1], 0.95, [0.75, 2.0], SHOP(2))],
      shell: {ridge: 14.9, eaves: 14.65, run: 2.5, rear: 13}, cornice: {y: [13.6, 14.15, 14.65], proj: 0.45},
      extra: (t, F) => { for (const s of u.ss(1.15, 3.35)) ovalLight(t, F, s, 11.35, C, 0.85); longBand(t, F, 0, F.len, 2.1, 2.22, 0.08, C.hard); }});
  }
  { // ---- 488: black brick under a tall white-winged neck with garlands, carved sills, the white cellar storey and its stoop
    const u = photoGrid(-0.4, 0), cols = u.ss(1.45, 3.2, 4.95), x = u.s(3.25);
    houses.push({k: 8, tag: 'w01-44', at: line([-27.7, -34.35], [-31.78, -38.23]), wall: C.black, pui: [2.4, C.stone],
      wins: [...cells(cols, 1.15, [u.p(6.2, 8.15)], SASH(4, 4, {bar: 0.03})), ...cells(cols.slice(0, 2), 1.15, [[2.48, 5.25]], SASH(4, 6, {bar: 0.03})),
        at(cols[0], 1.15, u.p(9.42, 10.85), SASH(2, 1)), at(cols[1], 1.15, u.p(9.02, 10.85), SASH(2, 4, {bar: 0.03})), at(cols[2], 1.15, u.p(9.42, 10.85), SASH(4, 3, {bar: 0.03})),
        at(cols[2], 0.95, [1.8, 3.75], DOOR()), at(cols[2], 1.12, [4.2, 5.25], SASH(4, 1)),
        ...cells([cols[0], cols[1]], 1.05, [[0.6, 1.85]], SHOP(1)), at(cols[2] + 0.2, 0.85, [0.08, 1.4], DOOR())],
      shell: {ridge: 15.9, rear: 11},
      gable: {axis: x, neckHalf: 1.08, shoulderY: 13.0, footY: 11.7, clawTopY: 15.9, corniceY: 16.45, corniceH: 0.24, corniceHalf: 1.35, apexY: 17.4, crown: 'segment', hoist: 15.95,
        neck: {scroll: 0.36, wingTop: 0.18, lights: [{s: x, w: 1.1, y: [11.95, 13.3], cols: 2, sill: C.stone}, {s: x, w: 0.68, y: [14.28, 15.2], cols: 1, sill: C.stone}]}},
      extra: (t, F) => {
        for (const s of [0.28, F.len - 0.28]) crest(t, F.f, s, 13.42, 0.7, 'vase', C.stone, 0); for (const s of [0.98, 4.72]) ovalLight(t, F, s, 12.2, C);
        for (const e of [-1, 1]) garland(t, F.f, x + e * 0.72, 16.1, 1.6, 0.2, C.stone, 0.05); garland(t, F.f, x, 16.2, 0.32, 0.5, C.stone, 0.05);
        for (const s of [cols[0], cols[2]]) for (let k = -1; k <= 1; k++) garland(t, F.f, s + k * 0.42, 9.18, 0.45, 0.34, C.stone, 0.03);
        slab(t, F.f, cols[2], 3.86, 1.4, 0.24, 0.16, C.stone, 0); for (const e of [-1, 1]) slab(t, F.f, cols[2] + e * 0.62, 1.8, 0.16, 2.05, 0.1, C.stone, 0);
        longBand(t, F, 0, 3.85, 2.28, 2.42, 0.08, C.stone);
        stoop(t, F.f, {t0: 3.9, t1: F.len - 0.03, top: 1.78, depth: 1.05, flights: [{t: 3.9, dir: -1, n: 7}], stone: C.stone, rail: C.iron});
      }});
  }
  { // ---- 486: four bays of black brick, the neck over the right three, the lower corner by 488 with its gable stone and small shop light
    const u = photoGrid(-0.35, 0), cols = u.ss(1.35, 3.25, 4.95, 6.7), x = u.s(5.05);
    houses.push({k: 9, tag: 'w01-44', at: line([-31.78, -38.23], [-37.29, -43.47]), wall: C.black, pui: [1.95, C.hard],
      wins: [...cells(cols, 1.15, [u.p(6.02, 8.2), u.p(9.05, 10.8)], SASH(4, 4, {bar: 0.03})), ...cells(cols.slice(2), 1.15, [u.p(2.65, 5.3)], SASH(4, 6, {bar: 0.03})),
        at(cols[0], 1.1, u.p(4.25, 5.3), SASH(4, 2, {bar: 0.03})), at(cols[0], 1.1, u.p(2.2, 3.1), SASH(4, 2, {bar: 0.03})), at(cols[1], 1.1, u.p(2.02, 4.25), DOOR()), at(cols[1], 1.15, u.p(4.42, 5.3), SASH(1, 1)),
        at(cols[0], 0.95, [0.1, 1.75], DOOR()), at(cols[2], 0.95, [0.6, 1.7], SHOP(1)), at(cols[3], 1.25, [0.1, 1.75], DOOR())],
      shell: {ridge: 14.0, eaves: 11.75, rear: 10},
      gable: {x0: 1.75, axis: x, neckHalf: 1.14, shoulderY: 12.95, footY: 11.2, clawTopY: 15.6, corniceY: 16.4, corniceH: 0.24, corniceHalf: 1.38, apexY: 17.4, crown: 'segment', hoist: 15.95,
        neck: {scroll: 0.36, wingTop: 0.18, lights: [{s: x, w: 1.1, y: [11.55, 13.3], cols: 2, sill: C.stone}, {s: x, w: 0.66, y: [14.15, 14.95], cols: 1, sill: C.stone}]}},
      extra: (t, F) => {
        slab(t, F.f, 0.88, 11.7, 1.7, 0.12, 0.2, C.stone, -0.1); slab(t, F.f, x, 15.75, 0.42, 0.5, 0.12, C.stone, 0);
        for (const s of [2.02, F.len - 0.28]) crest(t, F.f, s, 13.38, 0.75, 'vase', C.stone, 0); for (const s of u.ss(3.3, 6.75)) ovalLight(t, F, s, 12.25, C);
        slab(t, F.f, cols[0], 3.55, 1.25, 0.42, 0.07, C.stone, 0); slab(t, F.f, cols[0], 3.62, 1.05, 0.28, 0.02, C.door, 0.07); slab(t, F.f, cols[0], 3.22, 1.6, 0.16, 0.16, C.stone, 0);
        slab(t, F.f, 2.02, 4.4, 0.2, 0.45, 0.34, C.dark, 0);
        stoop(t, F.f, {t0: 1.7, t1: 3.6, top: 1.92, depth: 1.1, flights: [{t: 3.6, dir: 1, n: 6}], stone: C.hard, rail: C.iron});
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.slate});
}
