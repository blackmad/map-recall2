import type {BuildingTools} from './cultural-builders';
import {disc, letters, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {front, line, pair, SLIM, windowKinds} from './canal-monument-row-kit';
import {cantedBayOn} from './canted-bay-kit';
import {gableFace, gableSeat, volute, type V2} from './canal-gables';
import {archBand, at, dormer, entablature, fan, ironRail, joinRow, quayRow, raiseRow, ribbon, stoop, surround, urn, type RowSource} from './quay-row-kit';
import source from './oude-waal-17-21-footprints.json';

/**
 * Oude Waal 17-21 (monument ensemble Oude Waal / Waalseilandsgracht, 2026-12-23): five houses beside the Montelbaanstoren, 27.2 m of front.
 * Measured on rectified municipal panoramas, one for every 5 m (b_20250108_1349_Track12, January 2025, 3.5 m off: the tops come from 3DBAG as well). From the left:
 *  - 21 and 20: dark brown brick under white cornices with pedimented dormers and hoist beams, bright yellow workshop doors with small panes;
 *  - 19: white glazed brick with grey blocks and yellow frames, french doors with curled iron rails, one round window the width of the house;
 *  - 18: brown brick with white bands, a canted oriel over the doors, a white scrolled gable with two niches;
 *  - 17: four bays, a carved cornice on five consoles, a cream wooden front on pilasters.
 * The niches' figures and the carving are plain relief; rear walls are inferred.
 */
const C = {dark: 'dark', b21: 'bronze', glazed: 'sandstone', grey: 'greyBrick', yellow: 'gold', b18: 'red', b17: 'brick', cream: 'ochre', pier: 'blue', leaf: 'green', white: 'stone', hard: 'concrete', frame: 'frame', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH: SASHD, DOOR: DOORD, SHOP: SHOPD} = windowKinds(C.dark, C.dark, SLIM), {SASH: SASHY} = windowKinds(C.yellow, C.dark);
const round = (s: number, w: number, y: [number, number], o: Win['o']): Win => at(s, w, y, o, {head: {spring: y[1] - w * 0.48, seg: 7}});

export function buildOudeWaal1721(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [11.02, -1.439], [-23.089, -33.128]), {L0, P} = q, X = [0, 5.21, 9.99, 14.14, 19.11, 27.18];
  const rings = ([[[0, 0], [5.21, 0], [5.11, -13.12], [0.01, -13.15]], [[5.21, 0.05], [9.99, 0.05], [9.88, -12.1], [5.12, -11.91]], [[9.99, 0.05], [14.14, 0.05], [14.0, -12.25], [9.88, -12.1]], [[14.14, 0.05], [19.11, 0.05], [19.0, -12.39], [14.0, -12.25]], [[19.11, 0.05], [27.18, 0.05], [26.96, -12.81], [19.0, -12.39]]] as V2[][]).map(r => r.map(([s, d]) => P(s, d)));
  joinRow(q, rings, rings.map((_, i) => i));
  const house = (i: number) => q.house(rings[i], X[i], X[i + 1]);
  const heads = (t: BuildingTools, F: FR, ss: [number, number][], ys: [number, number][], c: Col) => { for (const [s, w] of ss) for (const y of ys) { surround(t, F, s, w, y, C.white); fan(t, F, s, y[1] + 0.12, w + 0.1, c, 0.22); } };
  /** the yellow workshop fronts of 19 to 21: small panes over each leaf, boards under the glass, white posts */
  const leaf = (t: BuildingTools, F: FR, s: number, w: number, n: number) => { for (let k = 0; k < n; k++) { const m = s + (k - (n - 1) / 2) * w / n, pw = w / n - 0.12; slab(t, F.f, m, 0.34, pw, 0.72, 0.05, C.yellow, -0.14); for (const dx of [-0.25, 0, 0.25]) slab(t, F.f, m + dx * pw, 0.4, 0.03, 0.6, 0.03, C.yellow, -0.09); } };
  const pavement = (t: BuildingTools, F: FR, s0: number, s1: number) => slab(t, F.f, (s0 + s1) / 2, 0, s1 - s0, 0.3, 0.12, C.pier, 0);

  // ---- 21
  const H21 = house(0), w21: [number, number][] = [[1.02, 0.94], [2.57, 0.94], [4.17, 0.94]], y21 = [pair(4.12, 5.92), pair(6.72, 8.5)];
  const f21 = front('ne43', H21.L, [[3.12, C.pier], [99, C.b21]], [...w21.flatMap(([s, w]) => y21.map(y => at(s, w, y, SASHD(1, 2)))), at(1.42, 0.7, [9.3, 10.6], SASHD(1, 2)), at(2.5, 1.14, [9.3, 10.6], SASHD(2, 1)), at(3.56, 0.74, [9.3, 10.6], SASHD(1, 2)), at(0.98, 0.78, [0.32, 2.36], SASHY(4, 6, {bar: 0.035})), at(0.98, 0.78, [2.5, 3.02], SASHY(4, 2, {bar: 0.035})), at(2.62, 1.96, [0.32, 2.5], SASHY(2, 1)), at(2.62, 1.96, [2.6, 3.02], SASHY(8, 2, {bar: 0.035})), at(4.34, 0.78, [0.32, 2.36], SASHY(4, 6, {bar: 0.035})), at(4.34, 0.78, [2.5, 3.02], SASHY(4, 2, {bar: 0.035}))], (t, F) => {
    heads(t, F, w21, y21, C.b21); for (const [s, w] of w21) ironRail(t, F, s, w, 6.78, 0.5, C.iron, 0.05); slab(t, F.f, 2.52, 9.14, 3.1, 0.14, 0.14, C.white, 0); slab(t, F.f, 2.52, 10.62, 3.1, 0.12, 0.08, C.white, 0); for (const [s, w] of [[1.0, 0.1], [1.85, 0.12], [3.12, 0.1], [4.0, 0.1]]) slab(t, F.f, s, 9.26, w, 1.38, 0.07, C.white, 0);
    for (const s of [0.2, 1.8, 3.37, 4.98]) for (const y of [6.14, 8.78]) disc(t, F.f, s, y, 0.12, 0.08, C.iron, 0); for (const s of [1.49, 3.75]) slab(t, F.f, s, 0.3, 0.16, 2.78, 0.08, C.white, 0); for (const s of [0.98, 4.34]) slab(t, F.f, s, 2.37, 0.8, 0.12, 0.07, C.white, 0); slab(t, F.f, 2.62, 2.5, 1.96, 0.1, 0.05, C.yellow, 0); leaf(t, F, 0.98, 0.78, 1); leaf(t, F, 2.62, 1.96, 2); leaf(t, F, 4.34, 0.78, 1);
    longBand(t, F, 0.4, 4.9, 3.06, 3.18, 0.12, C.hard); pavement(t, F, 0, F.len); slab(t, F.f, 0.36, 3.56, 0.5, 0.18, 0.1, C.pier, 0); entablature(t, F, [11.1, 11.6, 12.1], C.white, {proj: 0.45});
    slab(t, F.f, F.len / 2, 11.1, F.len - 0.1, 0.96, 2.0, C.slate, -2.02); dormer(t, F, 2.6, 12.08, 1.4, 1.0, {trim: C.white, frame: C.hard, dark: C.dark}, {flat: true, out: 0.02, deep: 1.7}); poly(t, F.f, 2.6, 13.22, [[-0.80, 0], [0.80, 0], [0, 0.42]], 0.6, C.white, -0.43); drawHoistBeam(t, F, 2.6, 13.24, {c: C.white, reach: 1.2, out: 0.1});
  });

  // ---- 20
  const H20 = house(1), w20: [number, number][] = [[0.94, 0.96], [2.5, 1.24], [4.0, 0.96]], y20 = [pair(4.72, 6.6), pair(7.52, 9.26), pair(10.16, 11.6)];
  const f20 = front('ne43', H20.L, [[3.12, C.pier], [99, C.b21]], [...w20.flatMap(([s, w]) => y20.map((y, k) => at(s, w, y, k === 2 ? SASHD(2, 3) : SASHD(1, 2)))), at(0.94, 0.8, [0.32, 2.4], SASHY(4, 6, {bar: 0.035})), at(0.94, 0.8, [2.52, 3.02], SASHY(4, 2, {bar: 0.035})), at(2.42, 1.66, [0.32, 2.5], SASHY(2, 1)), at(2.42, 1.66, [2.6, 3.02], SASHY(6, 2, {bar: 0.035})), at(4.0, 1.06, [2.52, 3.02], SASHY(5, 2, {bar: 0.035})), at(4.0, 1.06, [0.98, 2.4], SASHY(2, 1))], (t, F) => {
    heads(t, F, w20, y20, C.b21); for (const [s, w] of w20) { ironRail(t, F, s, w, 10.22, 0.2, C.iron, 0.05); } for (const s of [1.5, 3.36]) slab(t, F.f, s, 0.3, 0.16, 2.78, 0.08, C.white, 0); slab(t, F.f, 0.94, 2.41, 0.82, 0.1, 0.07, C.white, 0); slab(t, F.f, 2.42, 2.5, 1.66, 0.1, 0.05, C.yellow, 0); leaf(t, F, 0.94, 0.8, 1); leaf(t, F, 2.42, 1.66, 2);
    slab(t, F.f, 4.0, 1.04, 0.98, 1.3, 0.06, C.yellow, -0.14); for (const dx of [-0.25, 0.25]) slab(t, F.f, 4.0 + dx, 1.12, 0.36, 0.5, 0.03, C.yellow, -0.08); slab(t, F.f, 4.0, 2.4, 1.08, 0.12, 0.06, C.yellow, 0); stoop(t, F, 4.0, 0.9, 1.1, 0, {stone: C.hard}); longBand(t, F, 0.4, 4.6, 3.06, 3.18, 0.12, C.hard); pavement(t, F, 0, 3.4);
    for (const s of [0.2, 1.7, 3.3, 4.6]) slab(t, F.f, s, 11.7, 0.05, 0.4, 0.06, C.iron, 0); entablature(t, F, [12.2, 12.7, 13.2], C.white, {proj: 0.45}); dormer(t, F, 2.5, 13.18, 1.6, 1.0, {trim: C.white, frame: C.hard, dark: C.dark}, {flat: true, out: 0.02, deep: 1.7}); poly(t, F.f, 2.5, 14.32, [[-0.90, 0], [0.90, 0], [0, 0.42]], 0.6, C.white, -0.43); drawHoistBeam(t, F, 2.5, 14.24, {c: C.white, reach: 1.2, out: 0.1});
  });

  // ---- 19
  const H19 = house(2), b19 = [0.84, 3.32], y19 = [pair(4.3, 6.16), pair(7.2, 9.1), pair(10.24, 12.0)], c19 = 2.08, m19 = [pair(3.76, 6.16), pair(6.76, 9.06), pair(9.8, 11.96)];
  const f19 = front('ne43', H19.L, [[3.34, C.pier], [99, C.glazed]], [...b19.flatMap(s => y19.flatMap(y => [at(s, 0.76, [y[0], y[1] - 0.76], SASHY(1, 1)), at(s, 0.76, [y[1] - 0.66, y[1]], SASHY(4, 2, {bar: 0.035}))])), ...m19.flatMap(y => [at(c19, 0.98, [y[0], y[1] - 0.72], SASHY(2, 1)), at(c19, 0.98, [y[1] - 0.62, y[1]], SASHY(4, 2, {bar: 0.035}))]), round(c19, 2.94, [13.2, 14.68], SASHY(4, 1)), at(0.92, 0.74, [0.32, 2.36], SASHY(4, 6, {bar: 0.035})), at(0.92, 0.74, [2.5, 3.1], SASHY(4, 2, {bar: 0.035})), at(2.5, 1.96, [0.32, 2.46], SASHY(2, 1)), at(2.5, 1.96, [2.58, 3.1], SASHY(4, 1))], (t, F) => {
    // grey blocks on the corners and piers, dark sills, a grey arch over the round window
    for (const y of [5.5, 6.3, 7.9, 8.5, 9.4, 10.9, 11.5, 12.3, 13.9]) for (const s of [0.2, F.len - 0.2]) slab(t, F.f, s, y, 0.38, 0.17, 0.05, C.grey, 0); for (const y of [5.5, 6.26, 8.5, 9.2, 11.5, 12.1]) for (const s of [1.4, 2.77]) slab(t, F.f, s, y, 0.24, 0.17, 0.05, C.grey, 0);
    for (const s of b19) for (const y of y19) { slab(t, F.f, s, y[0] - 0.13, 1.0, 0.12, 0.15, C.iron, 0); slab(t, F.f, s, y[1] + 0.1, 0.16, 0.32, 0.08, C.grey, 0); } for (const y of m19) { slab(t, F.f, c19, y[1] + 0.12, 0.16, 0.32, 0.08, C.grey, 0); slab(t, F.f, c19, y[0] - 0.13, 1.16, 0.12, 0.2, C.hard, 0); }
    const curls = (y: number) => { ironRail(t, F, c19, 1.0, y, 0.72, C.iron, 0.1); for (const sg of [-1, 1]) ribbon(t, F, Array.from({length: 7}, (_, k): V2 => { const a = Math.PI * k / 6; return [c19 + sg * 0.24 + 0.2 * Math.cos(a), y + 0.24 + 0.3 * Math.sin(a)]; }), 0.045, 0.05, C.iron, 0.16); }; for (const y of m19) curls(y[0] + 0.04); curls(12.98);
    archBand(t, F, c19, 13.27, 3.1, 1.52, C.grey, 0.18, 0.1); for (const a of [0.7, 1.5708, 2.44]) poly(t, F.f, c19 + 1.72 * Math.cos(a), 13.27 + 1.72 * Math.sin(a), [[-0.11, -0.16], [0.11, -0.16], [0.13, 0.16], [-0.13, 0.16]], 0.14, C.grey, 0); longBand(t, F, 0.2, F.len - 0.2, 13.0, 13.12, 0.16, C.iron); for (const s of [1.6, 2.56]) slab(t, F.f, s, 13.2, 0.1, 1.36, 0.06, C.yellow, 0);
    for (const s of [0.66, 3.5]) slab(t, F.f, s, 3.44, 1.24, 0.56, 0.06, C.leaf, 0); longBand(t, F, 0, F.len, 3.26, 3.4, 0.16, C.hard); slab(t, F.f, 1.4, 0.3, 0.14, 2.84, 0.08, C.white, 0); slab(t, F.f, 0.92, 2.38, 0.76, 0.1, 0.07, C.white, 0); slab(t, F.f, 2.5, 2.47, 1.96, 0.1, 0.05, C.yellow, 0); leaf(t, F, 0.92, 0.74, 1); leaf(t, F, 2.5, 1.96, 2); pavement(t, F, 0, F.len);
    longBand(t, F, 0, F.len, 15.1, 15.3, 0.14, C.iron); longBand(t, F, 0, F.len, 15.3, 15.72, 0.4, C.iron); longBand(t, F, 0, F.len, 15.72, 15.88, 0.52, C.iron); for (const s of [0.16, F.len - 0.16]) { slab(t, F.f, s, 14.9, 0.24, 1.0, 0.5, C.iron, 0); urn(t, F, s, 15.88, 0.3, 0.12, C.iron, 0.3); } drawHoistBeam(t, F, c19, 15.3, {c: C.iron, reach: 1.4, out: 0.1});
  });

  // ---- 18
  const H18 = house(3), b18 = [1.02, 2.5, 3.98], y18 = [pair(7.34, 9.0), pair(10.24, 11.92)], a18 = 2.5, L18 = H18.len;
  const f18 = front('ne43', H18.L, [[3.36, C.pier], [99, C.b18]], [...b18.flatMap(s => y18.flatMap(y => [at(s, 0.96, [y[0], y[1] - 0.68], SASHD(2, 1)), at(s, 0.96, [y[1] - 0.6, y[1]], SASHD(4, 1))])), at(1.0, 0.8, [0.36, 2.72], DOORD()), at(1.0, 0.8, [2.82, 3.18], SASHD(1, 1)), at(4.02, 0.8, [0.36, 2.72], DOORD()), at(4.02, 0.8, [2.82, 3.18], SASHD(1, 1)), at(2.51, 1.84, [0.36, 2.72], SHOPD(3)), at(2.51, 1.84, [2.82, 3.18], SASHD(3, 1))], (t, F) => {
    const bands = [4.1, 4.76, 5.48, 6.2, 7.0, 7.7, 8.4, 9.15, 10.0, 10.66, 11.36, 12.1]; for (const [k, y] of bands.entries()) for (const [s0, s1] of [[0.02, 0.5], [L18 - 0.5, L18 - 0.02]]) longBand(t, F, s0, s1, y, y + 0.1, 0.05, k % 3 ? C.white : C.hard); for (const y of [7.7, 8.4, 10.66, 11.36]) for (const s of [1.76, 3.24]) slab(t, F.f, s, y, 0.38, 0.1, 0.05, C.white, 0);
    for (const s of b18) for (const y of y18) { slab(t, F.f, s, y[0] - 0.14, 1.2, 0.13, 0.17, C.white, 0); if (y[0] > 9) for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.34, y[0] - 0.3, 0.4, 0.16, 0.08, C.white, 0); archBand(t, F, s, y[1] + 0.04, 1.14, 0.2, C.b18, 0.26, 0.09); poly(t, F.f, s, y[1] + 0.26, [[-0.07, 0], [0.07, 0], [0.11, 0.24], [0, 0.34], [-0.11, 0.24]], 0.15, C.white, 0); } for (const s of [0.26, 1.76, 3.24, L18 - 0.26]) for (const y of [9.4, 12.3]) { slab(t, F.f, s, y, 0.07, 0.4, 0.09, C.iron, 0); disc(t, F.f, s, y + 0.2, 0.09, 0.12, C.iron, 0); }
    cantedBayOn(t, F.f, {plan: {t: a18, base: 4.0, front: 3.44, out: 0.55}, body: [3.72, 6.22], corbel: {y0: 3.42, foot: 0.9, colour: C.iron}, colours: {wall: C.cream, trim: C.cream, glass: 'glass', frame: C.frame}, windows: [{y0: 4.32, y1: 5.94, cols: 3, rows: 2, rowWeights: [2, 1], sideCols: 1, margin: 0.08, out: 0.02}], bands: [{y: 3.72, h: 0.42, d: 0.04, colour: C.b18}, {y: 4.12, h: 0.12, d: 0.1, colour: C.cream}, {y: 6.02, h: 0.12, d: 0.08, colour: C.cream}, {y: 6.14, h: 0.16, d: 0.2, colour: C.cream}]}); for (const dx of [-1.6, -0.55, 0.55, 1.6]) slab(t, F.f, a18 + dx, 3.74, 0.12, 0.38, 0.06, C.cream, 0.59); longBand(t, F, 0, L18, 12.86, 13.02, 0.13, C.hard);
    for (const [s, w] of [[0.3, 0.5], [L18 - 0.3, 0.5]]) { slab(t, F.f, s, 0.02, w, 3.2, 0.1, C.pier, 0); slab(t, F.f, s, 0.5, w - 0.2, 2.3, 0.05, C.hard, 0.1); } for (const s of [1.5, 3.52]) slab(t, F.f, s, 0.36, 0.12, 2.9, 0.12, C.cream, 0); longBand(t, F, 0.55, L18 - 0.55, 3.2, 3.32, 0.12, C.cream); for (const s of [1.0, 2.51, 4.02]) slab(t, F.f, s, 2.74, s === 2.51 ? 1.84 : 0.8, 0.06, 0.06, C.cream, 0);
    // the gable: a brick middle with a hoist door between two niches, white pilasters and scrolls, a broad white crown
    gableFace(t, F.f, [[0.03, 12.6], [L18 - 0.03, 12.6], [L18 - 0.03, 13.66], [a18 + 1.72, 13.66], [a18 + 1.72, 15.2], [a18 - 1.72, 15.2], [a18 - 1.72, 13.66], [0.03, 13.66]], 0.42, C.b18, 0.05, [{s: a18, w: 0.92, y: [13.08, 14.5], head: 'flat', cols: 2, rows: 1, frame: C.dark, ring: {w: 0.08, c: C.white}}], C.frame);
    ironRail(t, F, a18, 0.9, 13.12, 0.26, C.iron, 0.12); for (const sg of [-1, 1]) { const s = a18 + sg * 1.08; poly(t, F.f, s, 13.86, [[-0.17, 0], [0.17, 0], [0.17, 0.5], [0.12, 0.62], [0, 0.68], [-0.12, 0.62], [-0.17, 0.5]], 0.04, C.dark, 0.05); urn(t, F, s, 13.86, 0.56, 0.1, C.white, 0.12); slab(t, F.f, s, 13.64, 0.56, 0.2, 0.2, C.white, 0.05); slab(t, F.f, a18 + sg * 1.08, 13.24, 0.36, 0.2, 0.05, C.white, 0.05);
      slab(t, F.f, a18 + sg * 1.84, 13.66, 0.24, 1.54, 0.5, C.white, -0.36); volute(t, F.f, a18 + sg * 2.12, 13.98, 0.26, sg as -1 | 1, C.white, {out: 0.1, d: 0.12, back: 0.3}); volute(t, F.f, a18 + sg * 2.06, 14.62, 0.17, sg as -1 | 1, C.white, {out: 0.1, d: 0.12, back: 0.3}); slab(t, F.f, a18 + sg * 2.1, 13.6, 0.74, 0.12, 0.5, C.white, -0.34); }
    slab(t, F.f, a18, 15.2, 4.0, 0.16, 0.66, C.white, -0.42); slab(t, F.f, a18, 15.36, 2.3, 0.62, 0.4, C.white, -0.34); poly(t, F.f, a18, 15.98, [[-1.32, 0], [1.32, 0], [1.32, 0.14], [0, 0.46], [-1.32, 0.14]], 0.62, C.white, -0.42); drawHoistBeam(t, F, a18, 14.9, {c: C.white, reach: 1.5, out: 0.08});
  });

  // ---- 17
  const H17 = house(4), b17 = [1.4, 3.26, 5.14, 7.02], y17 = [pair(6.24, 8.56), pair(9.78, 11.76), pair(13.04, 14.7)];
  const f17 = front('ne43', H17.L, [[5.6, C.cream], [99, C.b17]], [...b17.flatMap(s => y17.map((y, k) => at(s, 1.16, y, SASHD(3, k === 2 ? 3 : 4)))), at(1.12, 1.12, [3.12, 5.12], SASHD(3, 3)), at(2.44, 1.12, [3.12, 5.12], SASHD(3, 3)), at(0.86, 0.64, [0.36, 2.26], DOORD()), at(0.86, 0.64, [2.4, 2.8], SASHD(1, 1)), at(2.06, 1.12, [0.08, 1.6], DOORD()), at(2.06, 1.12, [1.76, 2.2], SASHD(2, 1)), at(4.14, 1.1, [0.84, 3.32], DOORD()), at(4.14, 1.1, [3.58, 5.12], SASHD(3, 2)), at(5.74, 1.46, [1.62, 5.12], SASHD(4, 5)), at(7.2, 0.8, [0.84, 3.32], DOORD()), at(7.2, 0.8, [3.58, 5.12], SASHD(2, 2))], (t, F) => {
    heads(t, F, b17.map(s => [s, 1.16]), y17, C.b17); entablature(t, F, [5.24, 5.5, 5.86], C.cream, {proj: 0.36}); for (const [s, w] of [[0.22, 0.34], [3.3, 0.36], [4.92, 0.12], [6.62, 0.22], [7.86, 0.32]]) { slab(t, F.f, s, 0.5, w, 4.8, 0.12, C.cream, 0); if (w > 0.2) { poly(t, F.f, s, 4.86, [[-0.12, 0.1], [0, 0], [0.12, 0.1], [0.15, 0.6], [-0.15, 0.6]], 0.16, C.cream, 0.12); slab(t, F.f, s, 0.06, w + 0.08, 0.5, 0.18, C.hard, 0); } } slab(t, F.f, 1.78, 3.12, 0.16, 2.1, 0.1, C.cream, 0); slab(t, F.f, 5.74, 1.46, 1.6, 0.14, 0.18, C.cream, 0); slab(t, F.f, 5.74, 0.7, 1.3, 0.6, 0.05, C.cream, 0); longBand(t, F, 0.4, 3.1, 2.92, 3.04, 0.12, C.cream);
    for (const s of [4.14, 7.2]) { const w = s < 5 ? 0.44 : 0.3; slab(t, F.f, s, 3.34, w * 2.5, 0.16, 0.12, C.cream, 0); for (const sg of [-1, 1]) ribbon(t, F, [[s - sg * w, 3.64], [s, 3.86], [s + sg * w, 4.1]], 0.045, 0.03, C.iron, -0.03 + sg * 0.012); }
    // the carved cornice: garlands under it, five consoles, attic lights between them
    longBand(t, F, 0, F.len, 15.5, 15.66, 0.16, C.white); entablature(t, F, [15.66, 16.3, 16.86], C.white, {proj: 0.62}); const k17 = [0.36, 2.24, 4.14, 6.04, 7.7]; for (const s of k17) { slab(t, F.f, s, 15.36, 0.28, 0.42, 0.2, C.white, 0); slab(t, F.f, s, 15.7, 0.34, 0.6, 0.44, C.white, 0); disc(t, F.f, s, 15.58, 0.12, 0.12, C.white, 0.2); }
    for (const [i, s] of k17.slice(1).entries()) { const m = (s + k17[i]) / 2; ribbon(t, F, Array.from({length: 9}, (_, k): V2 => [m - 0.6 + k * 0.15, 15.4 - 0.22 * Math.sin(Math.PI * k / 8)]), 0.16, 0.12, C.white, 0); slab(t, F.f, m, 15.84, 1.0, 0.34, 0.1, C.dark, 0); }
    for (const s of [2.2, 6.1]) drawHoistBeam(t, F, s, 16.4, {c: C.white, reach: 1.3, out: 0.1}); stoop(t, F, 4.14, 0.74, 1.5, 0, {stone: C.hard}); stoop(t, F, 7.2, 0.74, 1.1, 0, {stone: C.hard}); stoop(t, F, 0.86, 0.28, 0.9, 0, {stone: C.hard, rail: C.iron}, 0.5);
  });

  // ---- 21 on the Montelbaanstraat: the old joinery works, three pairs of dark green doors under their lettered boards
  const S = line(P(0.01, -13.15), P(0, 0)), doors21: [number, number, string][] = [[2.0, 2.0, 'TIMMERFABRIEK'], [4.68, 2.1, 'VAN DE'], [7.42, 2.05, 'FIRMA G BOON']], small: [number, [number, number]][] = [[7.6, [5.44, 5.86]], [7.6, [8.28, 8.7]], [9.0, [2.18, 2.58]]];
  const f21s = front('se133', S, [[99, C.b21]], [...doors21.map(([s, w]) => at(s, w, [0.2, 2.94], SHOPD(2, [1.02], C.leaf))), at(4.95, 1.46, [4.2, 5.98], SASHD(2, 1)), at(4.95, 1.46, [7.08, 8.9], SASHD(1, 2)), ...small.map(([s, y]) => at(s, 0.36, y, SASHD(1, 1)))], (t, F) => {
    for (const [s, w, name] of doors21) { surround(t, F, s, w, [0.2, 2.94], C.white); for (const sg of [-1, 1]) { slab(t, F.f, s + sg * w * 0.245, 0.3, w * 0.4, 0.86, 0.05, C.leaf, -0.14); slab(t, F.f, s + sg * w * 0.245, 0.44, w * 0.3, 0.58, 0.03, C.leaf, -0.08); } slab(t, F.f, s, 3.04, w + 0.22, 0.32, 0.1, C.iron, 0); letters(t, F.f, name, s, 3.1, 0.1, 0.026, 0.015, C.white); }
    for (const y of [[4.2, 5.98], [7.08, 8.9]] as [number, number][]) { surround(t, F, 4.95, 1.46, y, C.white); fan(t, F, 4.95, y[1] + 0.12, 1.56, C.b21, 0.3); } for (const [s, y] of small) surround(t, F, s, 0.36, y, C.white);
    anchors21(t, F); longBand(t, F, 0, F.len, 10.78, 11.06, 0.2, C.white); longBand(t, F, 0, F.len, 0, 0.16, 0.24, C.pier); dormer(t, F, 5.1, 11.12, 0.8, 0.86, {trim: C.white, frame: C.hard, dark: C.dark}, {flat: true, out: -0.24, deep: 1.0});
  });
  function anchors21(t: BuildingTools, F: FR) { for (const [y, ss] of [[6.32, [2.6, 7.1, 9.3, 11.6]], [9.06, [0.4, 2.6, 7.1, 9.3, 11.6]]] as [number, number[]][]) for (const s of ss) slab(t, F.f, s, y, 0.05, 0.46, 0.07, C.iron, 0); }

  raiseRow(b, raw, q, rings, {
    0: {depth: 13.1, eaves: 11.1, ridge: 13.4, across: true, acrossOnFront: true}, 1: {depth: 9, eaves: 13.1, ridge: 15.0, run: 3, rear: 9}, 2: {depth: 9, eaves: 15.7, ridge: 16.3, run: 3, rear: 11}, 3: {depth: 10, eaves: 12.8, ridge: 14.9, across: true, acrossOnFront: true, rear: 10, steps: [gableSeat(P(X[3], 0), P(X[4], 0), 12.6)]}, 4: {depth: 11, eaves: 16.7, ridge: 19.0, run: 3.6, rear: 13},
  }, {walls: [C.b21, C.b21, C.glazed, C.b18, C.b17], roof: C.slate, ledge: C.white, frame: C.frame, doors: [null, null, null, C.leaf, C.leaf, null], plainLeaves: true}, [f21, f20, f19, f18, f17, f21s], [L0, S]);
}
