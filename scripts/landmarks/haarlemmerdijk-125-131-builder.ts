import type {BuildingTools} from './cultural-builders';
import {disc, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import {archBand, at, dormer, entablature, fan, ironRail, joinRow, lightRow, quayRow, raiseRow, shopBay, shopFrame, surround, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-125-131-footprints.json';

/**
 * Haarlemmerdijk 125-131 (building coverage block F, 2026-12-22): four houses on the south-west side, 18 m, with live shops on the
 * street floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m of front
 * (b_20241211_1256_Track12, December 2024); parts that stand before the wall are brought back to their own distance. From the left:
 *  - 125: four floors of red-brown brick, checkered tiles in the window arches, a cornice on white brackets, a pink shop front;
 *  - 127: black brick, cream windows and a deep cream cornice with stars, a black shop front with a white door;
 *  - 129: yellow plaster with dark red windows and doors, white scrolled brackets under the cornice;
 *  - 131: black brick, a white cornice that bends over a round loft window.
 * 129 and 131 meet 0.9 m further on than BAG's line, as in the photos. 133 has its own live-shop model. Rear walls are inferred.
 */
const C = {b125: 'red', rose: 'pink', black: 'greyBrick', yellow: 'gold', wine: 'brick', moss: 'green', cream: 'ochre', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), {SASH: SASHW, DOOR: DOORW} = windowKinds(C.wine, C.dark), {SASH: SASHM} = windowKinds(C.moss, C.dark), TRIM = {trim: C.white, frame: C.frame, dark: C.dark};
/** round anchor plates */
const plates = (b: BuildingTools, F: FR, at: [number, number][]) => { for (const [s, y] of at) disc(b, F.f, s, y, 0.09, 0.06, C.iron, 0); };

export function buildHaarlemmerdijk125131(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [8.228, -5.274], [-4.89, -17.747]), {L0, P, settle, rings} = q, X = [0, 4.98, 9.38, 13.66, 18.1];
  // the photo's wall between 129 and 131, not BAG's
  const near = (p: number[]) => { const s = (p[0] - L0.A[0]) * L0.U[0] + (p[1] - L0.A[1]) * L0.U[1], d = (p[0] - L0.A[0]) * L0.N[0] + (p[1] - L0.A[1]) * L0.N[1]; return Math.abs(s - 12.74) < 0.3 && d > -0.5 ? P(X[3], d) : p; };
  rings[2] = settle(rings[2].map(near)); rings[3] = settle(rings[3].filter(p => { const s = (p[0] - L0.A[0]) * L0.U[0] + (p[1] - L0.A[1]) * L0.U[1], d = (p[0] - L0.A[0]) * L0.N[0] + (p[1] - L0.A[1]) * L0.N[1]; return !(d > -0.5 && s > 13.2 && s < 14.4); }).map(near));
  // 129 and 131 stand in one plane, so that their party wall is one line to the millimetre
  const dOf = (p: number[]) => (p[0] - L0.A[0]) * L0.N[0] + (p[1] - L0.A[1]) * L0.N[1], sOf = (p: number[]) => (p[0] - L0.A[0]) * L0.U[0] + (p[1] - L0.A[1]) * L0.U[1];
  for (const k of [2, 3]) rings[k] = settle(rings[k].map(p => (dOf(p) > -0.5 ? P(sOf(p), -0.01) : p)));
  joinRow(q, rings, [0, 1, 2, 3]);
  const party = rings[2].reduce((a, p) => (dOf(p) > -0.5 && sOf(p) > sOf(a) ? p : a), rings[2].find(p => dOf(p) > -0.5)!); rings[3] = rings[3].map(p => (Math.hypot(p[0] - party[0], p[1] - party[1]) < 0.05 ? party : p));

  // ---- 125
  const H125 = q.house(rings[0], X[0], X[1]), b125 = [1.0, 2.46, 3.92], y125 = [pair(4.24, 6.24), pair(7.3, 9.24), pair(10.32, 12.2)];
  const f125 = front('n43', H125.L, [[3.72, C.rose], [99, C.b125]], [...cells(b125, 0.94, y125, SASHM(1, 2)), at(0.86, 1.08, [0.1, 2.56], DOORD(2.3)), shopBay(1.56, 4.6, [0.55, 2.52], [2.57, 2.79])], (t, F) => {
    slab(t, F.f, 3.08, 0.04, 3.16, 0.48, 0.07, C.iron, 0); for (const s of [1.5, 4.66]) slab(t, F.f, s, 0.5, 0.09, 2.06, 0.1, C.rose, 0); slab(t, F.f, 3.08, 0.5, 3.2, 0.07, 0.12, C.rose, 0); longBand(t, F, 0.02, F.len - 0.02, 2.82, 2.9, 0.12, C.white); lightRow(t, F, 0.24, 4.74, 2.96, 3.3, 6, {frame: C.rose, light: 'glass'}, 0.03); longBand(t, F, 0, F.len, 3.62, 3.74, 0.12, C.rose); longBand(t, F, 0, F.len, 3.74, 3.84, 0.26, C.iron);
    for (const s of b125) for (const [k, y] of y125.entries()) {
      surround(t, F, s, 0.94, y, C.white); slab(t, F.f, s, y[0] - 0.16, 1.14, 0.08, 0.16, C.iron, 0); for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.42, y[0] + 0.32, 0.06, 0.06, 0.12, C.white, 0); ironRail(t, F, s, 0.94, y[0] + 0.3, 0.12, C.white, 0.1);
      // white and dark tiles in the arch
      slab(t, F.f, s, y[1] + 0.12, 1.0, 0.22, 0.04, C.hard, 0); for (let i = 0; i < 6; i++) slab(t, F.f, s - 0.4 + i * 0.16, y[1] + (i % 2 ? 0.13 : 0.23), 0.08, 0.1, 0.08, C.iron, 0); archBand(t, F, s, y[1] + 0.36, 1.12, k === 2 ? 0.14 : 0.18, C.b125, 0.24, 0.06);
    }
    entablature(t, F, [13.3, 13.62, 14.04], C.white, {proj: 0.62}); longBand(t, F, 0, F.len, 12.66, 12.74, 0.09, C.b125); for (let k = 0; k < 10; k++) { const s = 0.14 + k * (F.len - 0.28) / 9; slab(t, F.f, s, 12.74, 0.13, 0.5, 0.18, C.white, 0); slab(t, F.f, s, 13.02, 0.13, 0.3, 0.4, C.white, 0); }
    dormer(t, F, 2.46, 14.04, 1.2, 1.7, TRIM, {flat: true, lights: 2, out: -0.1}); drawHoistBeam(t, F, 2.46, 15.9, {c: C.hard, reach: 1.1, out: 0.08}); slab(t, F.f, F.len - 0.16, 3.9, 0.08, 9.3, 0.1, C.hard, 0);
  });

  // ---- 127
  const H127 = q.house(rings[1], X[1], X[2]), b127 = [0.8, 2.12, 3.5], y127 = [pair(3.46, 5.18), pair(5.8, 7.5)];
  const f127 = front('n43', H127.L, [[99, C.black]], [...cells(b127, 0.88, y127, SASH(1, 2)), shopBay(0.36, 1.86, [0.72, 2.62], [2.84, 3.12]), at(2.62, 0.8, [0.12, 2.7], DOOR(2.2)), at(3.74, 0.8, [0.72, 2.62], SASHD(1, 1))], (t, F) => {
    longBand(t, F, 0, F.len, 2.74, 3.2, 0.06, C.iron); longBand(t, F, 0, F.len, 3.2, 3.32, 0.24, C.iron); for (const s of [0.14, 2.04, 3.18, F.len - 0.14]) slab(t, F.f, s, 0.03, 0.18, 2.72, 0.12, C.iron, 0); for (const [s, w] of [[1.1, 1.6], [3.74, 0.88]]) { slab(t, F.f, s, 0.04, w, 0.6, 0.07, C.white, 0); slab(t, F.f, s, 0.64, w, 0.07, 0.14, C.white, 0); }
    for (const s of b127) for (const y of y127) { surround(t, F, s, 0.88, y, C.cream); fan(t, F, s, y[1] + 0.12, 1.0, C.black, 0.2); } plates(t, F, [[0.14, 5.36], [1.46, 5.36], [2.82, 5.36], [4.2, 5.36], [0.14, 7.72], [1.46, 7.72], [2.82, 7.72], [4.2, 7.72]]);
    entablature(t, F, [7.96, 8.6, 9.22], C.cream, {proj: 0.6, dentils: 0.2});
    // stars and a carved field in the frieze
    for (const s of [0.24, F.len - 0.24]) for (const [w, h] of [[0.26, 0.07], [0.07, 0.26]]) slab(t, F.f, s, 8.36 - h / 2, w, h, w > h ? 0.12 : 0.15, C.hard, 0); slab(t, F.f, 2.14, 8.22, 0.96, 0.3, 0.12, C.hard, 0); slab(t, F.f, 2.14, 8.28, 0.84, 0.18, 0.16, C.cream, 0);
    dormer(t, F, 2.12, 9.22, 1.1, 0.86, TRIM, {flat: true, lights: 2, out: -0.1}); drawHoistBeam(t, F, 2.12, 10.3, {c: C.cream, reach: 1.2, out: 0.08});
  });

  // ---- 129: yellow plaster
  const H129 = q.house(rings[2], X[2], X[3]), b129 = [0.8, 2.09, 3.38], y129 = [pair(3.54, 5.22), pair(5.98, 7.4)];
  /** the white cornice of 129 and 131: a frieze of little lights between scrolled brackets */
  const lid = (t: BuildingTools, F: FR, lights: number[], light: Col, runs: [number, number][] = [[0, F.len]]) => { longBand(t, F, 0, F.len, 8.24, 8.36, 0.12, C.white); for (const [t0, t1] of runs) entablature(t, F, [8.36, 8.86, 9.28], C.white, {proj: 0.5, t0, t1}); for (const s of lights) { slab(t, F.f, s, 8.52, 0.9, 0.26, 0.105, C.dark, 0); for (const k of [-0.45, 0, 0.45]) slab(t, F.f, s + k, 8.5, 0.06, 0.3, 0.15, light, 0); } };
  const f129 = front('n43', H129.L, [[3.1, C.cream], [99, C.yellow]], [...cells(b129, 0.86, y129, SASHW(1, 2)), at(0.66, 0.68, [0.1, 2.64], DOORW(2.12)), at(1.5, 0.68, [0.1, 2.64], DOORW(2.12)), shopBay(2.22, 3.94, [0.66, 2.54], [2.72, 2.98])], (t, F) => {
    longBand(t, F, 0, F.len, 2.7, 3.1, 0.07, C.cream); longBand(t, F, 0, F.len, 3.1, 3.2, 0.2, C.cream); for (let k = 0; k < 20; k++) slab(t, F.f, 0.12 + k * 0.212, 3.2, 0.1, 0.08, 0.16, C.cream, 0); longBand(t, F, 0, F.len, 3.28, 3.38, 0.26, C.cream); for (const [s, w] of [[0.15, 0.24], [1.08, 0.12], [2.02, 0.26], [4.12, 0.26]]) slab(t, F.f, s, 0.03, w, 2.68, 0.08, C.cream, 0); slab(t, F.f, 3.08, 0.04, 1.76, 0.52, 0.06, C.hard, 0); slab(t, F.f, 3.08, 0.56, 1.8, 0.08, 0.13, C.white, 0);
    for (const s of b129) for (const [y0, y1] of y129) { for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.45, y0, 0.07, y1 - y0, 0.05, C.wine, 0); slab(t, F.f, s, y1, 0.97, 0.07, 0.05, C.wine, 0); slab(t, F.f, s, y0 - 0.09, 1.02, 0.08, 0.12, C.hard, 0); }
    lid(t, F, b129, C.wine); for (const s of [0.14, F.len - 0.14]) { slab(t, F.f, s, 8.12, 0.22, 0.36, 0.16, C.white, 0); slab(t, F.f, s, 8.48, 0.22, 0.4, 0.3, C.white, 0); disc(t, F.f, s, 8.98, 0.13, 0.42, C.white, 0); } drawHoistBeam(t, F, 2.12, 9.44, {c: C.cream, reach: 1.1, out: 0.08});
  });

  // ---- 131: the cornice bends over the loft
  const H131 = q.house(rings[3], X[3], X[4]), b131 = [0.9, 2.19, 3.52], y131 = [pair(3.48, 5.26), pair(6.02, 7.56)], a131 = 2.19;
  const f131 = front('n43', H131.L, [[3.0, C.cream], [99, C.black]], [...cells(b131, 0.9, y131, SASHD(2, 3)), shopBay(0.72, 2.9, [0.62, 2.46], [2.56, 2.84]), at(3.62, 0.78, [0.1, 2.46], DOORD(2.25))], (t, F) => {
    shopFrame(t, F, [2.5, 2.9, 3.04], [[0.34, 0.6], [3.08, 0.26], [F.len - 0.18, 0.32]], {pier: C.cream, fascia: C.cream, cornice: C.cream}, {proj: 0.2}); slab(t, F.f, 1.81, 0.04, 2.2, 0.5, 0.06, C.hard, 0); slab(t, F.f, 1.81, 0.54, 2.26, 0.07, 0.13, C.white, 0); slab(t, F.f, 2.0, 0.6, 0.08, 1.86, 0.07, C.cream, 0);
    for (const s of b131) for (const y of y131) { surround(t, F, s, 0.9, y, C.white); fan(t, F, s, y[1] + 0.12, 1.02, C.black, 0.2); } ironRail(t, F, a131, 1.0, y131[1][0] + 0.02, 0.4, C.iron, 0.14);
    lid(t, F, [0.72, 3.66], C.wine, [[0, a131 - 0.78], [a131 + 0.78, F.len]]);
    slab(t, F.f, a131, 8.4, 1.3, 0.9, 0.14, C.white, 0); disc(t, F.f, a131, 9.12, 0.66, 0.14, C.white, 0); archBand(t, F, a131, 9.12, 1.34, 0.67, C.white, 0.18, 0.5); slab(t, F.f, a131, 8.5, 0.84, 0.46, 0.19, C.dark, 0); disc(t, F.f, a131, 8.96, 0.42, 0.19, C.dark, 0); slab(t, F.f, a131, 8.5, 0.06, 0.86, 0.24, C.white, 0); slab(t, F.f, a131, 9.0, 1.5, 1.6 - 0.7, 1.6, C.slate, -1.75); drawHoistBeam(t, F, a131, 9.98, {c: C.cream, reach: 1.2, out: 0.06});
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 10.3, eaves: 14.0, ridge: 16.8, run: 2.6}, 1: {depth: 9.5, eaves: 9.18, ridge: 12.2, run: 4, rear: 8.6}, 2: {depth: 9.5, eaves: 9.24, ridge: 11.3, run: 4, rear: 8.2}, 3: {depth: 9.5, eaves: 9.24, ridge: 10.7, run: 3.4, rear: 8},
  }, {walls: [C.b125, C.black, C.yellow, C.black], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron, C.white, C.wine, C.iron]}, [f125, f127, f129, f131], [L0]);
}
