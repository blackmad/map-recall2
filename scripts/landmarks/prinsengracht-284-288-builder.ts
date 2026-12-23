import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, retailBay, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {cantedBayOn} from './canted-bay-kit';
import {canalRow, cutOutline, leafDoor, photoGrid, rowParts, stretch, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-284-288-footprints.json';

/**
 * Prinsengracht 284 to 288, one outline behind two fronts: 288 of dark brick, five broad windows a floor, a white balustrade and a grey ground floor with a
 * showroom and a garage; 284 of about 1985 in red brick, three glazed bays over a tall glass shopfront, an open slit under its top edge. Places off the car on
 * the bridge of 8 January 2020 (TMX7316010203-001543_pano_0000_000000), whose grid stands 0.95 m too low here, where the pavement comes down from the bridge;
 * the bays off the boat of 22 January 2021 (TMX7316010203-001974_pano_0000_000782), raised 0.6 m.
 */
const C = {brown: 'bronze', red: 'greyBrick', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', grey: 'concrete', iron: 'gold', glass: 'glass', green: 'blue'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), S = {edge: 0.1, bar: 0.05}, M = {frame: C.green, edge: 0.07, bar: 0.05};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const src = source as unknown as RowSource, g = photoGrid(0, 0.95), tag = 'w01-94';
const east = src.nativeRings[0].filter(p => p[0] > 8), F = line(east.reduce((q, p) => p[1] > q[1] ? p : q) as P2, east.reduce((q, p) => p[1] < q[1] ? p : q) as P2), CUT = 10.65;
const raw = cutOutline(src, 0, F, [CUT]);
/** a three-sided glazed bay on a brick foot, under a brick lid */
const glassBay = (t: BuildingTools, f: FR, s: number, y0: number, y1: number) => cantedBayOn(t, f.f, {plan: {t: s, base: 2.3, front: 1.35, out: 0.75}, body: [y0 - 0.35, y1 + 0.22], windows: [{y0, y1, cols: 1, rows: 1, margin: 0.03, out: 0.02}], colours: {wall: C.red, trim: C.red, glass: C.glass, frame: C.green}});

export function buildPrinsengracht284288(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill} = rowParts(g.y, {stone: C.stone, hard: C.grey, iron: C.iron, door: C.green});
  { // ---- 288
    const c = [1.45, 3.35, 5.25, 7.12, 9.05], w = 1.3, T = g.y(15.75), H = g.y(16.62);
    houses.push({k: 0, tag, at: stretch(F, 0, CUT), wall: C.brown, pui: [g.y(2.58), C.grey],
      wins: [retailBay(2.35, 3.0, [0.85, 3.2], {signs: {main: {y0: 3.24, y1: 3.5, outM: 0.06}}}), at(4.9, 0.9, [0.2, 3.1], DOOR()), at(7.65, 3.1, [0.12, 2.8], DOOR()), ...cells(c, w, [g.p(3.4, 5.9)], SASH(1, 1, {...S, bars: [1.5]})), ...cells(c, w, [g.p(6.8, 9.2), g.p(10.1, 12.4)], SASH(1, 1, {...S, bars: [1.7]})), ...cells(c, w, [g.p(13.35, 14.85)], SASH(1, 1, S))],
      shell: {ridge: T + 0.3, eaves: T, run: 3, depth: 11},
      extra: (t, f) => {
        longBand(t, f, 0, f.len, T, T + 0.16, 0.18, C.stone); longBand(t, f, 0, f.len, H - 0.14, H, 0.2, C.stone); for (let k = 0; k <= 5; k++) slab(t, f.f, 0.42 + k * (f.len - 0.84) / 5, T + 0.16, 0.55, H - T - 0.3, 0.3, C.stone, -0.14); for (let k = 0; k < 5; k++) for (let i = 0; i < 6; i++) { const p = (f.len - 0.84) / 5; slab(t, f.f, 0.42 + k * p + 0.4 + (p - 0.8) * i / 5, T + 0.16, 0.1, H - T - 0.3, 0.12, C.stone, -0.04); }
        sill(t, f, c, w, [3.4, 6.8, 10.1, 13.35]); longBand(t, f, 0, f.len, g.y(2.55), g.y(2.68), 0.16, C.stone); for (let k = 0; k < 5; k++) slab(t, f.f, 7.65, 0.2 + k * 0.51, 2.9, 0.47, 0.05, C.green, -0.13); leafDoor(t, f, 4.9, 0.9, [0.2, 3.1], C.green, 0.2); slab(t, f.f, 10.1, 0, 0.12, T, 0.12, C.grey, 0.02);
      }});
  }
  { // ---- 284
    const at0 = stretch(F, CUT, F.L), L = at0.L, m = 2.85, side = [m - 1.52, m + 1.52], lift = photoGrid(0, 0.6), T = lift.y(17.6);
    houses.push({k: 1, tag, at: at0, wall: C.red,
      wins: [retailBay(m, 3.75, [0.12, 2.95], {signs: {main: {y0: 3.05, y1: 3.45, outM: 0.1}}}), at(m, 3.75, [3.55, 5.55], SASH(5, 3, M)), ...cells(side, 0.72, [lift.p(5.65, 7.55), lift.p(8.3, 10.25), lift.p(11.0, 12.85)], SASH(1, 4, M)), at(m, 3.75, lift.p(13.7, 15.55), SASH(5, 3, M)), at(m, 3.75, lift.p(16.4, 17.05), DOOR())],
      shell: {ridge: T + 0.02, eaves: T, run: 3, depth: 11.3},
      extra: (t, f) => { for (const [u, v] of [[5.65, 7.55], [8.3, 10.25], [11.0, 12.85]] as P2[]) glassBay(t, f, m, lift.y(u), lift.y(v)); longBand(t, f, 0, L, T, T + 0.1, 0.05, C.stone); longBand(t, f, m - 1.87, m + 1.87, 3.02, 3.5, 0.08, C.green); }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
