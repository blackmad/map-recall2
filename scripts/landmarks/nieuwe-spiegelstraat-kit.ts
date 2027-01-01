import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {windowKinds} from './canal-monument-row-kit';
import {copingSection, gableFace, moulding, type GableLight, type V2} from './canal-gables';
import {at, fan, surround} from './quay-row-kit';
import {stripedAwningOn} from './striped-awning-kit';

/** Parts the rows of the Nieuwe Spiegelstraat share: window trims, the high white cornice, plain awnings, the old neck gable. */
export const C = {black: 'greyBrick', b47: 'sandstone', b51: 'bronze', b53: 'red', b61: 'brick', cream: 'ochre', wine: 'pink', shop: 'green', gilt: 'gold', tile: 'copper', band: 'blue', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
export const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), TRIM = {trim: C.white, frame: C.frame, dark: C.dark};
export const S = (t: BuildingTools, F: FR) => (s: number, y: number, w: number, h: number, d: number, c: Col, out = 0) => slab(t, F.f, s, y, w, h, d, c, out);
export const grid = (cols: number[], w: number, ys: V2[], o: Win['o']): Win[] => cols.flatMap(s => ys.map(y => at(s, w, y, o)));
export const trim = (t: BuildingTools, F: FR, wins: Win[], brick: Col) => { for (const w of wins) { surround(t, F, w.s, w.w, w.y, C.white); fan(t, F, w.s, w.y[1] + 0.12, w.w + 0.16, brick, 0.24); } };
export const crown = (t: BuildingTools, F: FR, y: number, h: number) => { longBand(t, F, 0, F.len, y, y + 0.14, 0.12, C.white); longBand(t, F, 0, F.len, y + 0.14, y + h - 0.42, 0.06, C.white); longBand(t, F, 0, F.len, y + h - 0.42, y + h - 0.22, 0.32, C.white); longBand(t, F, 0, F.len, y + h - 0.22, y + h, 0.5, C.white); };
export const awning = (t: BuildingTools, F: FR, s0: number, s1: number, y: number, drop: number, proj: number, c: Col) => stripedAwningOn(t, F.f, {head: [[s0, 0.16], [s1, 0.16]], yHead: y, drop, proj, stripe: 0.5, valance: 0.18, scallop: 0, cheeks: true, colours: [c, c]});
export const both = (a: number, half: V2[]): V2[] => [...half.map(([w, y]): V2 => [a + w, y]), ...half.slice().reverse().map(([w, y]): V2 => [a - w, y])];
export const loft = (s: number, w: number, y: V2, cols: number, rows: number): GableLight => ({s, w, y, cols, rows, frame: C.dark, depth: 0.08, ring: {w: 0.1, c: C.white}});
/** An old neck gable under a straight cornice: hollow sides from the shoulders up to the neck, `rim` along them. */
export const oldNeck = (t: BuildingTools, F: FR, a: number, half: V2[], brick: Col, lights: GableLight[], top: {y: number; h: number; w: number; peak?: number}, rim: Col) => {
  gableFace(t, F.f, both(a, half), 0.45, brick, 0.05, lights); const side = half.slice(1).map(([w, y]): V2 => [a + w, y]);
  moulding(t, F.f, side, copingSection(0.12, 0.13, 0.4), rim); moulding(t, F.f, side.map(([x, y]): V2 => [2 * a - x, y]).reverse(), copingSection(0.12, 0.13, 0.4), rim);
  const s = S(t, F); s(a, top.y, top.w * 0.72, 0.34, 0.66, C.white, -0.5); s(a, top.y + 0.34, top.w * 0.84, top.h - 0.62, 0.8, C.white, -0.5); s(a, top.y + top.h - 0.28, top.w, 0.28, 1.0, C.white, -0.5); if (top.peak) poly(t, F.f, a, top.y + top.h, [[-top.w / 2, 0], [top.w / 2, 0], [0, top.peak]], 0.86, C.white, -0.4);
};
