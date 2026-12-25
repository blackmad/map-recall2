/**
 * The flats of 2015 and 2016 on the Mary van der Sluisstraat, two models from north to south:
 *  - sluisstraat-noord: the house with the balconies in a chequer (0363100012243732), the steel gallery over the passage and the tall house
 *    beside it (0363100012244665).
 *  - sluisstraat-zuid: the pale house with patterned glass balconies (0363100012244666) and the house with deep loggias (0363100012244667).
 *
 * Fronts: metre grid over the city's panorama run of 25 September 2025 (CC BY 4.0). Balconies stand 1.5 to 2 m proud, so on the grid they
 * read a quarter too large and too high; here they are back on their floors. Plan and heights: BAG and 3DBAG. The courtyard sides are not
 * seen from any street and carry a plain rhythm.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, slab, strut, type Col, type P2} from './modern-front-kit';
import {each, frontFrame, plain, span, tier, type Light} from './plain-front-kit';

type Face = Parameters<typeof balcony>[1];
/** Floor heights over the street: the ground floor stands on a terrace of 1.1 m. */
const FL = Array.from({length: 8}, (_, i) => 1.1 + 2.95 * i), on = (...i: number[]) => i.map(k => FL[k]);
const french = (t: number, w: number, fl: number[], frame: Col = 'frame'): Light[] => each([t], on(...fl), {w, h: 2.3, cols: w > 2.5 ? 3 : 2, edge: 0.09, frame});
const sash = (t: number, w: number, fl: number[], frame: Col = 'frame', h = 1.6): Light[] => each([t], on(...fl).map(y => y + 0.75), {w, h, cols: w > 2.5 ? 3 : w > 1.4 ? 2 : 1, edge: 0.09, frame});
/** Two rails before a door without a balcony. */
const guard = (b: BuildingTools, F: Face, t: number, w: number, fl: number[]) => { for (const y of on(...fl)) for (const k of [0.55, 0.95]) slab(b, F.f, t, y + k, w, 0.05, 0.05, 'bronze'); };
const hang = (b: BuildingTools, F: Face, t0: number, t1: number, d: number, fl: number[], o: Parameters<typeof balcony>[6]) => { for (const y of on(...fl)) balcony(b, F, t0, t1 - t0, d, y, {slabT: 0.26, railH: 1.05, ...o}); };
const foot = (b: BuildingTools, F: Face, L: number) => { const n = Math.ceil(L / 9); for (let i = 0; i < n; i++) slab(b, F.f, L * (i + 0.5) / n, 0, L / n, 1.08, 0.1, 'concrete'); };
/** A quiet wall: the courtyard side or an end. */
const quiet = (L: number, floors: number, w = 1.6, step = 3.6): Light[] => { const n = Math.max(1, Math.floor((L - 1) / step)); return each(Array.from({length: n}, (_, i) => L * (i + 0.5) / n), on(...Array.from({length: floors}, (_, i) => i)).map(y => y + 0.7), {w, h: 1.65, cols: 2, edge: 0.09}); };
const STEEL = {slab: 'greyBrick', rail: 'stone'} as const;

export function buildSluisstraatNoord(b: BuildingTools) {
  { // the chequered house: eleven doors a floor, a balcony at every other one
    const {G} = frontFrame([2.94, -24.60], [-19.76, 12.00]), T = [3.2, 6.9, 10.9, 14.5, 18.2, 21.9, 25.6, 29.2, 32.9, 36.6, 40.6];
    const f = tier(b, G, [[0, 0], [43.07, 0], [43.12, 20.98], [3.6, 20.94]], 0, 19.35, 'brick', {0: T.flatMap(t => french(t, 2.35, [0, 1, 2, 3, 4, 5])), 1: quiet(21, 6), 2: quiet(39.5, 6), 3: quiet(21.2, 6)});
    T.forEach((t, i) => { const fl = i === 0 ? [] : i % 2 ? [1, 3, 5] : [2, 4]; hang(b, f[0], t - 2.05, t + 2.05, 1.9, fl, STEEL); guard(b, f[0], t, 2.3, [1, 2, 3, 4, 5].filter(k => !fl.includes(k))); });
    tier(b, G, [[5.0, 4.5], [35.4, 4.42], [35.0, 17.4], [5.0, 17.45]], 19.36, 22.3, 'brick', {0: each(Array.from({length: 8}, (_, i) => 2.2 + i * 3.7), [19.6], {w: 2.3, h: 2.2, cols: 2})}); foot(b, f[0], 43.07);
  }
  const {G} = frontFrame([-26.76, 24.90], [-40.36, 52.40]);
  { // the tall house
    const f = tier(b, G, [[0, 0], [30.68, 0], [30.63, 18.38], [0.04, 18.43]], 0, 22.3, 'brick', {
      0: [...sash(2.8, 1.0, [1, 3, 5]), ...sash(3.5, 1.0, [2, 4, 6]), span(2.4, 3.3, 1.1, 2.7), ...french(6.4, 2.2, [1, 2, 3, 4, 5, 6]), span(5.2, 7.8, 1.1, 2.6, {cols: 3}), span(9.9, 14.3, 1.1, 5.6, {depth: 2.4, back: 'glass', cols: 3, bars: [2.6], frame: 'stone'}),
        ...sash(13.0, 1.7, [3, 5]), ...sash(13.6, 1.7, [2, 4]), ...sash(13.5, 1.0, [6]), ...french(17.2, 2.7, [0, 1, 2, 3, 4, 5, 6]), ...sash(20.5, 1.1, [1, 2, 3, 4, 5, 6]), span(20.0, 21.1, 1.1, 2.6), ...sash(23.3, 1.7, [1, 2, 3, 4, 5, 6]), span(22.4, 24.2, 1.1, 2.6, {cols: 2}), ...french(26.7, 2.7, [0, 1, 2, 3, 4, 5]), ...sash(29.5, 1.1, [1, 2, 3, 4, 5])],
      1: quiet(18.4, 7), 2: quiet(30.6, 7), 3: quiet(18.4, 7)}), F = f[0];
    hang(b, F, 5.3, 9.3, 1.6, [1], STEEL); hang(b, F, 7.9, 12.4, 1.9, [2, 4], STEEL); hang(b, F, 6.1, 10.6, 1.9, [3, 5], STEEL);
    hang(b, F, 17.0, 21.8, 1.6, [1], STEEL); hang(b, F, 19.0, 23.5, 1.9, [2, 4], STEEL); hang(b, F, 17.0, 21.5, 1.9, [3, 5], STEEL);
    hang(b, F, 25.2, 29.2, 1.9, [1, 3, 5], STEEL); hang(b, F, 26.4, 30.4, 1.9, [2, 4], STEEL); guard(b, F, 6.4, 2.2, [6]); guard(b, F, 17.2, 2.7, [6]); foot(b, F, 30.68);
    for (const l of [[13.0, [3, 5]], [13.6, [2, 4]], [23.3, [1, 2, 3, 4, 5, 6]]] as const) for (const y of on(...l[1])) slab(b, F.f, l[0], y + 0.66, 1.75, 0.08, 0.06, 'concrete');
  }
  { // the gallery over the passage: a deck, homes set back on it, a steel frame with open floors in front
    const A = (u: number, v: number) => G.A(u, v), deck: P2[] = [[-14.42, 2.68], [-0.02, 2.2], [-0.02, 16.2], [-13.1, 16.7]], Y = [9.35, 12.65, 15.95];
    tier(b, G, deck, 8.2, 9.3, 'stone', {}, 'concrete');
    tier(b, G, [[-14.2, 5.7], [-0.04, 5.2], [-0.04, 16.1], [-13.05, 16.6]], 9.31, 19.3, 'brick', {0: Y.flatMap(y => each([2.1, 5.4, 8.7, 12.0], [y + 0.1], {w: 2.3, h: 2.3, cols: 2})), 2: Y.flatMap(y => each([2.4, 6.4, 10.4], [y + 0.9], {w: 1.7, h: 1.6, cols: 2}))});
    const F = G.fr([-14.42, 2.68], [-0.02, 2.2]), at = (t: number, y: number): [number, number, number] => { const p = A(-14.42 + t, 2.68 - t * 0.033); return [p[0], y, p[1]]; };
    for (const y of [12.6, 15.9, 19.3]) tier(b, G, [[-14.4, 2.72], [-0.04, 2.24], [-0.04, 5.18], [-14.2, 5.68]], y - 0.22, y, 'greyBrick', {}, 'greyBrick');
    for (const t of [0.2, 1.4, 7.0, 9.3, 13.6]) strut(b, at(t, 9.3), at(t, 21.8), 0.09, 'stone', 6);
    for (const y of [9.35, 12.62, 15.92, 19.32]) { for (const [p, q] of [[0.1, 7.0], [7.0, 14.3]]) { slab(b, F.f, (p + q) / 2, y + 1.0, q - p, 0.07, 0.06, 'stone'); slab(b, F.f, (p + q) / 2, y + 0.15, q - p, 0.75, 0.03, 'blue', -0.02); } }
    for (const [p, q] of [[1.4, 7.0], [7.0, 13.6]]) slab(b, F.f, (p + q) / 2, 21.7, q - p, 0.16, 0.12, 'stone', -0.06);
    for (const [p, q, y] of [[1.4, 6.9, 15.9], [9.6, 13.5, 12.6], [9.6, 13.5, 19.3]]) balcony(b, F, p, q - p, 1.7, y, {slabT: 0.2, railH: 1.05, ...STEEL});
  }
}

export function buildSluisstraatZuid(b: BuildingTools) {
  const {G} = frontFrame([-8.15, -21.95], [-20.75, 10.55]), d = 18.3, dark: Partial<Light> = {frame: 'bronze'}, GLAS = {slab: 'greyBrick', parapet: 'blue'} as const, N = 'bronze' as const;
  const part = (H: ReturnType<typeof frontFrame>['G'], p: number, q: number, top: number, wall: Col, front: Light[], depth = d, ends: {left?: Light[]; right?: Light[]} = {}) => { const v = plain(b, {a: H.A(p + 0.01, 0), c: H.A(q - 0.01, 0), depth, top, wall, roofing: 'slate', front: front.map(l => ({...l, t: l.t - p})), back: quiet(q - p, Math.round((top - 2) / 2.95)), ...ends}); foot(b, v.F, q - p); return v; };
  const door = (p: number, q: number, cols = 2) => span(p, q, 1.1, 2.55, {cols, ...dark}), loggia = (t: number, w: number, fl: number[], cols = 3): Light[] => each([t], on(...fl), {w, h: 2.5, depth: 1.3, cols, edge: 0.07, ...dark}), way = (p: number, q: number) => span(p, q, 1.1, 5.5, {depth: 2.6, cols: 3, bars: [2.5], ...dark});
  // the pale house: two low and two high parts
  const c1 = part(G, 0, 6.3, 16.95, 'sandstone', [...loggia(3.6, 5.1, [1, 2, 3, 4]), door(1.0, 3.5, 3), door(4.5, 6.05)], d, {left: quiet(d, 5)}), c2 = part(G, 6.3, 18.0, 19.45, 'sandstone', [...sash(7.8, 1.0, [1, 3], N, 1.9), ...sash(8.25, 1.85, [2, 4, 5], N), door(7.3, 8.3, 1), ...french(11.0, 1.9, [1, 2, 3, 4, 5], N), door(9.4, 11.8), ...sash(13.0, 0.95, [3, 5], N, 1.9), ...sash(16.75, 0.95, [2, 4], N, 1.9), ...sash(16.3, 1.85, [3, 5], N), way(12.6, 16.8)]);
  const c3 = part(G, 18.0, 21.9, 16.95, 'sandstone', [...sash(18.75, 0.95, [1, 3], N, 1.9), ...sash(19.0, 1.4, [2, 4], N), door(18.3, 19.3, 1), door(20.1, 21.7), ...french(20.95, 1.6, [1, 2, 3, 4], N)]), c4 = part(G, 21.9, 34.84, 19.45, 'sandstone', [...sash(23.6, 0.95, [1, 3, 5], N, 1.9), ...french(24.2, 2.4, [2, 4], N), ...sash(27.3, 1.85, [1, 3], N), ...sash(27.65, 0.95, [2, 4, 5], N, 1.9), door(23.1, 26.0, 3), door(26.8, 28.0), door(28.4, 29.7), ...loggia(32.3, 4.0, [1, 2, 3, 4, 5]), door(31.0, 34.0, 3)]);
  hang(b, c1.F, 2.7, 6.25, 1.6, [2, 4], GLAS); hang(b, c1.F, 0.1, 3.6, 1.6, [3], GLAS); hang(b, c2.F, 2.7, 5.6, 1.5, [1, 3], GLAS); hang(b, c2.F, 3.8, 8.9, 1.9, [2, 4], GLAS); hang(b, c3.F, 1.5, 3.85, 1.5, [1, 3], GLAS); hang(b, c4.F, 0.05, 4.9, 1.9, [2, 4], GLAS); hang(b, c4.F, 7.8, 12.4, 1.6, [2, 4], GLAS);
  for (const [v, t, w, fl] of [[c1, 3.6, 5.05, [1]], [c4, 10.4, 3.95, [1, 3, 5]]] as const) for (const y of on(...fl)) slab(b, v.F.f, t, y + 0.02, w, 1.0, 0.04, 'blue', -0.08);
  // the house with the loggias
  const R = frontFrame([-20.75, 10.55], [-28.65, 37.65]).G, deep = 18.9;
  const d1 = part(R, 0.03, 17.0, 22.3, 'brick', [...loggia(3.1, 4.0, [1, 2, 3, 4, 5, 6]), door(1.3, 5.0, 3), ...french(6.75, 1.85, [4, 5, 6], N), ...sash(8.3, 3.2, [2, 3], N), ...sash(6.5, 1.4, [1], N, 1.7), ...french(9.8, 2.0, [1, 4, 5], N), ...sash(9.9, 1.6, [6], N), door(5.8, 7.8), door(8.7, 10.9), way(12.45, 15.45), ...french(13.75, 2.1, [4, 5, 6], N), ...french(12.4, 2.0, [2, 3], N), ...sash(15.75, 0.9, [2, 3], N, 1.9)], deep);
  const d2 = part(R, 17.0, 21.6, 15.85, 'brick', [...sash(19.3, 3.0, [1, 2], N), ...loggia(19.3, 4.4, [3, 4]), door(17.3, 19.5), door(19.9, 21.2)], deep), d3 = part(R, 21.6, 28.2, 22.3, 'brick', [...french(23.7, 1.9, [1, 2, 3, 4, 5, 6], N), ...french(26.35, 2.1, [3, 4, 5, 6], N), ...sash(26.4, 1.8, [1, 2], N, 1.9), door(22.6, 25.2, 3), door(25.8, 27.6)], deep, {right: quiet(deep, 7)});
  const RAIL = {slab: 'concrete', rail: 'bronze'} as const;
  hang(b, d1.F, 7.55, 12.2, 1.6, [1, 4, 5], RAIL); hang(b, d1.F, 10.75, 15.1, 1.7, [2, 3], RAIL); hang(b, d3.F, 0.4, 4.0, 1.6, [1, 2], RAIL); balcony(b, d2.F, 0.1, 4.4, 0.12, 15.9, {slabT: 0.3, railH: 1.05, ...RAIL});
  for (const [v, t, w, fl] of [[d1, 3.07, 4.0, [1, 2, 3, 4, 5, 6]], [d2, 2.3, 4.4, [3, 4]]] as const) for (const y of on(...fl)) { slab(b, v.F.f, t, y - 0.3, w, 0.3, 0.07, 'concrete'); slab(b, v.F.f, t, y + 1.0, w, 0.06, 0.05, 'bronze'); for (let k = 0; k <= 16; k++) slab(b, v.F.f, t - w / 2 + 0.03 + k * (w - 0.06) / 16, y, 0.035, 1.0, 0.04, 'bronze'); }
  guard(b, d1.F, 6.72, 1.85, [4, 5, 6]); guard(b, d1.F, 13.72, 2.1, [4, 5, 6]); guard(b, d3.F, 2.1, 1.9, [3, 4, 5, 6]); guard(b, d3.F, 4.75, 2.1, [3, 4, 5, 6]);
}
