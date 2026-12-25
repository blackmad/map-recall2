import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type P2, type Win} from './hand-block-kit';
import {front, line, windowKinds} from './canal-monument-row-kit';
import type {V2} from './canal-gables';
import {at, doorLeaf, ribbon, shopBay} from './quay-row-kit';
import {eaves, prisms, raiseBoxes} from './hip-block-kit';
import source from './vijzelgracht-21-25-footprints.json';

/**
 * Vijzelgracht 21-25 (monument row Vijzelgracht, 2026-12-23): the commercial building of about 1910 on the corner of the Nieuwe
 * Looiersstraat, with live shops on the street floor (David's yes of 23 December 2026). Measured on rectified panoramas from the middle of
 * the street (b_20241203_1333_Track15, December 2024, 13.5 m off), the side street on b_20241203_1333_Track11. Five bays of tall lights
 * between sandstone piers, a rounded corner, a low cream gable over the middle bay, an entrance bay at the right end and a lower wing in
 * the side street. The two lowered orange sun screens of the photo are left up. The rear is inferred.
 */
const C = {brick: 'red', sand: 'sandstone', cream: 'ochre', foot: 'blue', wood: 'green', panel: 'bronze', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);
/** the floors: foot, transom, head */
const FLOORS: [number, number, number][] = [[5.9, 7.55, 8.6], [9.5, 11.1, 12.1]];

export function buildVijzelgracht2125(_w: number, _d: number, b: BuildingTools) {
  const T = (x: number, z: number): P2 => [Math.round((x + 9.741) * 1000) / 1000, Math.round((z - 56.378) * 1000) / 1000];
  const c0 = T(-14.8, 53.3), c1 = T(-19.8, 75.1), m = T(-13.9, 52.0), e = T(-12.3, 51.7), low = T(-1.83, 54.2), end = T(5.6, 56);
  const shell = prisms([{ring: [c0, c1, T(0.3, 79.6), T(3.1, 67.3), T(4.05, 63.13), T(-3.42, 61.3), low, e, m], y: 17}, {ring: [T(-1.8, 54.21), T(-3.4, 61.28), T(4.0, 63.05), end], y: 12.6}]);
  const S = (t: BuildingTools, F: FR) => (s: number, y: number, w: number, h: number, d: number, c: Col, out = 0) => slab(t, F.f, s, y, w, h, d, c, out);
  const tall = (s: number, w: number, tr = true): Win[] => [...FLOORS.map(([a, , z]) => at(s, w, [a, z], tr ? SASH(2, 1) : SASHD(1, 1), {head: {spring: z - 0.16, segmental: true}} as Partial<Win>)), at(s, w, [13.3, 15.86], SASHD(1, 1))];
  const bay = (c: number): Win[] => [...FLOORS.flatMap(([a, , z]) => [at(c - 1.32, 0.68, [a, z], SASHD(1, 1)), at(c, 1.36, [a, z], SASH(2, 1), {head: {spring: z - 0.16, segmental: true}} as Partial<Win>), at(c + 1.32, 0.68, [a, z], SASHD(1, 1))]), ...[-1.32, -0.44, 0.44, 1.32].map(q => at(c + q, 0.62, [13.3, 15.86], SASHD(1, 1)))];
  /** stone between and round the lights, one transom a floor */
  const stone = (t: BuildingTools, F: FR, wins: Win[]) => {
    const s = S(t, F); for (const w of wins) { if (w.y[0] < 5) continue; const top = w.y[0] > 13, tr = top ? 14.74 : FLOORS.find(f => f[0] === w.y[0])![1]; s(w.s, tr, w.w, 0.14, 0.12, C.sand, -0.12); for (const g of [-1, 1]) { s(w.s + g * (w.w / 2 + 0.07), w.y[0], 0.12, w.y[1] - w.y[0], 0.08, C.sand); for (const h of [0.24, 0.5, 0.8]) s(w.s + g * (w.w / 2 + 0.1), w.y[0] + (w.y[1] - w.y[0]) * h, 0.18, 0.2, 0.11, C.sand); } s(w.s, w.y[0] - 0.14, w.w + 0.34, 0.14, 0.14, C.sand); if (top || w.w < 0.7) s(w.s, w.y[1], w.w + 0.26, 0.15, 0.09, C.sand); else ribbon(t, F, Array.from({length: 7}, (_, k): V2 => [w.s - 0.78 + k * 0.26, w.y[1] - 0.06 + 0.16 * Math.sin(k * Math.PI / 6)]), 0.17, 0.09, C.sand); }
  };
  const bands = (t: BuildingTools, F: FR, a = 0, z = F.len) => { longBand(t, F, a, z, 5.36, 5.7, 0.1, C.sand); longBand(t, F, a, z, 13.0, 13.14, 0.13, C.sand); longBand(t, F, a, z, 16.02, 16.12, 0.14, C.sand); longBand(t, F, a, z, 4.86, 5.34, 0.32, C.white); };
  const gutter = (t: BuildingTools, F: FR, a: number, z: number) => { longBand(t, F, a, z, 16.12, 16.6, 0.05, C.panel); const n = Math.round((z - a) / 0.24); for (let k = 0; k < n; k++) slab(t, F.f, a + (k + 0.5) * (z - a) / n, 16.2, 0.1, 0.36, 0.12, C.brick, 0); longBand(t, F, a, z, 16.62, 16.76, 0.2, C.sand); longBand(t, F, a, z, 16.76, 17.06, 0.46, C.cream); };
  /** a pier from the pavement up: grey foot, sandstone, brick with stone blocks over the first floor */
  const pier = (t: BuildingTools, F: FR, s: number, w: number, top = 16.6) => { const p = S(t, F); p(s, 0.02, w, 1.9, 0.22, C.foot); p(s, 1.92, w, 2.94, 0.2, C.sand); p(s, 5.7, w, 0.5, 0.24, C.sand); p(s, 6.2, w - 0.08, top - 6.2, 0.14, C.brick); for (const y of [7.5, 8.62, 9.3, 11.0, 12.1, 14.7]) p(s, y, w, 0.26, 0.19, C.sand); p(s, 15.7, w, 0.9, 0.24, C.sand); };
  const shopFrame = (t: BuildingTools, F: FR, c: number) => { const p = S(t, F); for (const g of [-1.66, -0.9, 0.9, 1.66]) p(c + g, 0.04, 0.13, 4.8, 0.1, C.white); p(c, 2.8, 3.4, 0.13, 0.1, C.white); p(c, 3.78, 3.4, 0.1, 0.1, C.white); p(c, 2.93, 1.68, 0.85, 0.06, C.white); p(c, 0.04, 3.4, 0.36, 0.08, C.foot); for (const g of [-1.28, 1.28]) p(c + g, 2.95, 0.62, 0.82, 0.05, C.dark); p(c, 3.9, 3.24, 0.92, 0.05, C.dark); };

  const LF = line(c0, c1), bays = [2.3, 6.2, 10.12, 14.05, 18.0].map(v => v + 0.02), tower = 21.2, wF = [...bays.flatMap(bay), ...tall(tower, 1.34)];
  const f = front('s300', LF, [[99, C.brick]], [...wF, ...[0, 1, 3, 4].map(k => shopBay(bays[k] - 1.6, bays[k] + 1.6, [0.42, 2.78], [4.9, 5.28], 0.34)), shopBay(bays[2] - 1.6, bays[2] - 0.62, [0.42, 2.78]), shopBay(bays[2] + 0.62, bays[2] + 1.6, [0.42, 2.78]), at(bays[2], 1.04, [0.12, 2.76], DOORD()), at(tower, 1.06, [0.12, 2.7], DOORD(2.1))], (t, F) => {
    const s = S(t, F); stone(t, F, wF); bands(t, F); for (const c of bays) shopFrame(t, F, c); [0.3, 4.26, 8.16, 12.1, 16.04, 19.94].forEach(p => pier(t, F, p, 0.44)); s(bays[2], 0.14, 0.9, 2.5, 0.05, C.hard, -0.14); s(bays[2], 0.6, 0.6, 1.7, 0.05, C.dark, -0.1);
    gutter(t, F, 0.5, 7.86); gutter(t, F, 12.4, 19.7);
    // the middle gable
    poly(t, F.f, bays[2], 16.12, [[-2.3, 0], [2.3, 0], [2.3, 1.1], [2.0, 1.2], [0, 1.8], [-2.0, 1.2], [-2.3, 1.1]], 0.5, C.cream, -0.3); ribbon(t, F, [[bays[2] - 2.36, 17.3], [bays[2] - 2.0, 17.42], [bays[2], 18.02], [bays[2] + 2.0, 17.42], [bays[2] + 2.36, 17.3]], 0.16, 0.62, C.sand, -0.34); for (const g of [-1, 1]) s(bays[2] + g * 2.2, 16.1, 0.36, 1.2, 0.34, C.sand); s(bays[2], 16.1, 4.4, 0.12, 0.3, C.sand);
    // the ends: a pier on the corner, the entrance tower with its slots
    s(0.3, 16.6, 0.56, 1.0, 0.7, C.sand, -0.45); s(tower, 16.1, 2.4, 1.36, 0.6, C.brick, -0.5); for (let k = 0; k < 4; k++) s(tower - 0.6 + k * 0.4, 16.86, 0.16, 0.36, 0.05, C.dark, 0.1); s(tower, 17.46, 2.5, 0.16, 0.74, C.sand, -0.56); for (let k = 0; k < 9; k++) s(tower - 0.96 + k * 0.24, 16.24, 0.1, 0.34, 0.06, C.panel, 0.1);
    for (const q of [tower - 0.86, tower + 0.86]) { s(q, 0.02, 0.5, 1.9, 0.14, C.foot); s(q, 1.92, 0.5, 2.94, 0.12, C.sand); } s(tower, 3.62, 1.24, 1.24, 0.08, C.sand); for (const g of [-0.28, 0.28]) s(tower + g, 3.78, 0.36, 0.72, 0.05, C.dark, 0.08); s(tower, 2.98, 1.7, 0.56, 0.14, C.hard, 0.12); doorLeaf(t, F, at(tower, 1.06, [0.12, 2.7], DOORD(2.1)), C.wood);
  });
  /** a facet of the rounded corner */
  const facet = (a: P2, z: P2, tag: string) => { const l = line(a, z), w = tall(l.L / 2, 0.86, false); return front(tag, l, [[99, C.brick]], [...w, shopBay(l.L / 2 - 0.5, l.L / 2 + 0.5, [0.42, 2.78])], (t, F) => { const s = S(t, F), c = F.len / 2; stone(t, F, w); bands(t, F); gutter(t, F, 0, F.len); for (const q of [0.14, F.len - 0.14]) { s(q, 0.04, 0.2, 4.8, 0.1, C.white); } s(c, 2.8, 1.2, 0.13, 0.1, C.white); s(c, 0.04, 1.2, 0.36, 0.08, C.foot); s(c, 2.95, 1.0, 1.85, 0.05, C.dark); s(c, 3.78, 1.1, 0.1, 0.1, C.white); s(c, 17.06, F.len, 0.12, 0.3, C.sand, -0.26); }); };
  const LS = line(low, e), sideBay = LS.L - 1.95, cS = [1.75, 3.85, 5.95], wS = [...cS.flatMap(q => tall(q, 1.16)), ...bay(sideBay), ...cS.map(q => at(q, 1.3, [3.95, 4.72], SASH(2, 1)))];
  const side = front('n30a', LS, [[1.0, C.foot], [99, C.brick]], [...wS, shopBay(sideBay - 1.6, sideBay + 1.6, [0.42, 2.78], [4.9, 5.28], 0.34)], (t, F) => { stone(t, F, wS); bands(t, F, sideBay - 1.9, F.len); longBand(t, F, 0, sideBay - 1.9, 5.36, 5.7, 0.1, C.sand); longBand(t, F, 0, sideBay - 1.9, 13.0, 13.14, 0.13, C.sand); shopFrame(t, F, sideBay); for (const q of [0.3, sideBay - 1.94, F.len - 0.2]) pier(t, F, q, 0.36); gutter(t, F, 0, F.len); for (const q of cS) { slab(t, F.f, q, 3.84, 1.5, 0.1, 0.1, C.sand, 0); slab(t, F.f, q, 1.2, 1.3, 2.2, 0.05, C.panel, 0); } });
  const LW = line(end, T(-1.8, 54.21)), wW: Win[] = [[1.1, 0.8], [2.8, 0.8], [4.7, 1.04], [6.4, 1.04]].flatMap(([q, w]) => ([[2.9, 4.6], [5.95, 8.3], [9.5, 11.6]] as V2[]).map(y => at(q, w, y, SASH(1, 2))));
  const wing = front('n30b', LW, [[1.0, C.foot], [99, C.brick]], wW, (t, F) => { for (const w of wW) { slab(t, F.f, w.s, w.y[1], w.w + 0.3, 0.2, 0.08, C.sand, 0); slab(t, F.f, w.s, w.y[0] - 0.13, w.w + 0.3, 0.13, 0.12, C.sand, 0); } longBand(t, F, 0, F.len, 5.36, 5.6, 0.09, C.sand); eaves(t, F, 12.1, 12.66, 0.4, C.cream); });
  raiseBoxes(b, source, shell, [f, facet(m, c0, 'n330'), facet(e, m, 'n350'), side, wing], {wall: C.brick, roof: C.slate, ledge: C.sand, frame: C.frame}, w => w.n[0] * LF.U[0] + w.n[1] * LF.U[1] > 0.8);
}
