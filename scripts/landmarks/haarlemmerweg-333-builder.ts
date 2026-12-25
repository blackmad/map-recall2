import type {BuildingTools} from './cultural-builders';
import {band, face, flushFaces, opening, planFrame, resetFaces, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';
import {Front, strokeLetters} from './masonry-front-kit';

/**
 * Haarlemmerweg 333 / Van Slingelandtplein 2-4 (BAG 0363100012088027, 2001): an L of offices in orange-red terracotta planks, hung over a
 * light grey brick base. Four storeys of the 19 m north wing and the 12 m east and south wings; plan corners and heights are the 3DBAG
 * LoD2.2 massing in haarlemmerweg-333-footprints.json. The fronts are straight: the curve in the street pictures is the panorama's own.
 *
 * Read from municipal panoramas (Gemeente Amsterdam, CC BY 4.0), t from the viewer's left:
 *  - north, east part (48.7 m; TMX7316010203-001130_pano_0000_000332, TMX7316010203-002058_pano_0000_000143, ...-001594_..._000346/000340):
 *    red from 7 m up standing 0.9 m over the grey base, ten columns of white four-light windows and one of grey louvres; blue glass stair in a
 *    slot at t 45.6-48.3, blue glass below it, the glazed entrance at t 42.2-45.2, a tall window at t 38-40.
 *  - north, west part (43.9 m; ...-001594_pano_0000_000334, 2025_09_26_07_01_39_00843): red down to 4.3 m, twelve columns, six shop bays
 *    between grey piers under a dark fascia (day nursery CompaNanny).
 *  - east (2025_10_02_06_52_49_00694, _00699, _00704, _00781): the same overhang, SPACES entrance, tall windows, red down to 3.6 m in the south.
 *  - south (2025_10_02_06_52_49_00757): ten columns, two rows, five glazed bays between grey piers.
 *  - court (2025_10_02_06_52_49_00751, TMX7316060226-000473_pano_0000_000186): south wing's west end is blank brown brick with one slot window
 *    over a grey door at z 24.2-25.3; red court front with a glass stair strip over a two-storey entrance; low brown brick wings.
 *  - roof (TMX7316060226-000470_pano_0000_002135): grey metal plant room with a dark blue glass tower behind the stair.
 * Not seen from any street: the court faces of the east and south wings above the low roof, drawn with the same window.
 */
type V2 = [number, number];
const NE: V2 = [41.86, -26.067], BEND: V2 = [-7.018, -24.748], NW: V2 = [-50.872, -23.48], AW: V2 = [-50.493, -8.68], J: V2 = [0.495, -9.844],
  E1: V2 = [42.222, -10.928], E2: V2 = [42.946, 18.856], SE: V2 = [43.343, 33.828], SW: V2 = [6.673, 34.722], W1: V2 = [6.291, 20.026],
  N1: V2 = [10.684, 18.919], N2: V2 = [27.671, 18.53], K: V2 = [26.618, -10.504], L0: V2 = [5.511, -9.981];
const RED: Col = 'red', GREY: Col = 'concrete', DARKGREY: Col = 'greyBrick', BROWN: Col = 'brick', METAL: Col = 'bronze', CAP: Col = 'stone', SOFFIT: Col = 'ochre';
const TOP = 19, LOW = 12, ANNEX = 4.8, DEEP = 0.9, SHALLOW = 0.25, BREAK = 3.9;
const pitch = (t0: number, step: number, n: number) => Array.from({length: n}, (_, k) => t0 + step * k);

export function buildHaarlemmerweg333(_w: number, _d: number, b: BuildingTools) {
  const {fr, capUp, capDown, prism} = planFrame([0, 0], [1, 0], [0, 1]);
  resetFaces();
  /** Plan point on a front at (t, o). */
  const on = (F: FR, t: number, o: number): P2 => [F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * o, F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * o];
  /** Where two fronts meet when each is set back. */
  const meet = (F: FR, of: number, G: FR, og: number): P2 => {
    const [px, pz] = on(F, 0, of), [qx, qz] = on(G, 0, og), [a, c] = F.f.tangent, [d, e] = G.f.tangent, s = ((qx - px) * e - (qz - pz) * d) / (a * e - c * d);
    return [px + a * s, pz + c * s];
  };
  /** t of a plan point along a front. */
  const along = (F: FR, p: P2) => (p[0] - F.f.origin[0]) * F.f.tangent[0] + (p[1] - F.f.origin[1]) * F.f.tangent[1];

  const nE = fr(NE, BEND), nW = fr(BEND, NW), eN = fr(E1, NE), eM = fr(E2, E1), eS = fr(SE, E2), s = fr(SW, SE), wS = fr(W1, SW);

  // ---- windows of the red storeys: a white four-light frame with a broad middle post
  const office = (F: Face, ts: number[], sills: number[], w = 2.8, h = 1.45, full = true) => {
    for (const y of sills) for (const t of ts) {
      opening(b, F, t, y, w, h, {depth: 0.16, edge: 0.09, bar: 0.07, colsAt: full ? [w * 0.25, w * 0.75] : [], sill: full ? 'frame' : false});
      band(b, F, t - 0.1, t + 0.1, y + 0.1, y + h - 0.09, -0.02, 'frame', [true, true]);
    }
  };
  // ---- red storeys
  const RN = face(nE, 7, TOP, RED), RW = face(nW, 4.3, TOP, RED), RE = face(eN, 7, TOP, RED), RM = face(eM, 7, LOW, RED), RS = face(eS, 3.6, LOW, RED), RSS = face(s, 3.6, LOW, RED);
  office(RN, pitch(5.8, 3.58, 10), [8.9, 12.4, 15.8]);
  for (const y of [8.9, 12.4, 15.8]) opening(b, RN, 41.7, y, 2.9, 1.45, {depth: 0.08, edge: 0, back: METAL});
  opening(b, RN, 46.95, 8.5, 2.8, 9.7, {depth: 0.7, edge: 0.1, frame: 'dark', back: 'blue', rows: 6, bar: 0.1});
  office(RW, pitch(2.25, 3.575, 12), [6.0, 9.55, 13.1, 16.4]);
  office(RE, [2.1, 5.5, 8.9, 12.3], [8.9, 12.4, 15.8]);
  office(RM, [6.65, 10.2, 13.75, 17.3, 20.75, 24.2, 27.7], [9.0]); opening(b, RM, 2.4, 9.0, 2.8, 1.45, {depth: 0.16, edge: 0.09, bar: 0.07, colsAt: [0.7, 1.4, 2.1], sill: 'frame'});
  office(RS, [5.75, 9.4, 13.0], [5.25, 8.8]);
  office(RSS, pitch(1.75, 3.63, 10), [5.25, 8.8], 2.9, 1.5);
  // the east front's red comes down to the shop windows in its south end
  const low = face({f: eM.f, len: BREAK}, 3.6, 7, RED); office(low, [2.4], [5.25], 2.6);
  wall(b, fr(on(eM, BREAK, 0), on(eM, BREAK, -DEEP)), 3.6, 7, RED);
  // and the north front's at the bend
  wall(b, fr(on(nE, nE.len, -DEEP), BEND), 4.3, 7, RED);

  // ---- grey base, set back under the red
  const cNE = meet(nE, -DEEP, eN, -DEEP), cE1 = meet(eN, -DEEP, eM, -DEEP), cBend = meet(nE, -SHALLOW, nW, -SHALLOW), cSE = meet(s, -SHALLOW, eS, -SHALLOW), cE2 = meet(eS, -SHALLOW, eM, -SHALLOW);
  const nEnd = on(nE, nE.len, -DEEP), wEnd = nW.len - 0.45, sEnd = 0.45;
  const bn = fr(cNE, nEnd), bw = fr(cBend, on(nW, wEnd, -SHALLOW)), be = fr(cE1, cNE), bm = fr(on(eM, BREAK, -DEEP), cE1), bl = fr(cE2, on(eM, BREAK, -SHALLOW)), bs = fr(cSE, cE2), bss = fr(on(s, sEnd, -SHALLOW), cSE);
  wall(b, fr(nEnd, cBend), 0, 4.3, GREY);
  wall(b, fr(on(eM, BREAK, -SHALLOW), on(eM, BREAK, -DEEP)), 0, 3.6, GREY);
  // brick ends that close the thin overhang against the end walls
  wall(b, fr(on(nW, wEnd, -SHALLOW), on(nW, wEnd, 0)), 0, 4.3, GREY); wall(b, fr(on(nW, wEnd, 0), NW), 0, 4.3, GREY);
  wall(b, fr(SW, on(s, sEnd, 0)), 0, 3.6, BROWN); wall(b, fr(on(s, sEnd, 0), on(s, sEnd, -SHALLOW)), 0, 3.6, BROWN);
  // soffits
  capDown(b, [NE, BEND, nEnd, cNE], 7, SOFFIT); capDown(b, [E1, NE, cNE, cE1], 7, SOFFIT); capDown(b, [on(eM, BREAK, 0), E1, cE1, on(eM, BREAK, -DEEP)], 7, SOFFIT);
  capDown(b, [BEND, on(nW, wEnd, 0), on(nW, wEnd, -SHALLOW), cBend], 4.3, SOFFIT);
  capDown(b, [on(s, sEnd, 0), SE, cSE, on(s, sEnd, -SHALLOW)], 3.6, SOFFIT); capDown(b, [SE, E2, cE2, cSE], 3.6, SOFFIT); capDown(b, [E2, on(eM, BREAK, 0), on(eM, BREAK, -SHALLOW), cE2], 3.6, SOFFIT);

  const shift = (F: FR, base: FR, t: number) => along(base, on(F, t, 0));
  /** A glazed bay between t0 and t1 of the red front: grey metal lattice, metal fascia over it, light pier with a dark foot after it. */
  const bays = (B: Face, F: FR, spans: V2[], y1: number, fascia: number, colour: Col, door: number[] = []) => {
    spans.forEach(([p, q], i) => {
      const a = shift(F, B, p), c = shift(F, B, q), w = c - a, n = Math.max(2, Math.round(w / 1.55));
      opening(b, B, (a + c) / 2, 0.3, w, y1 - 0.3, {depth: 0.2, edge: 0.08, bar: 0.08, cols: n, bars: [0.95, 1.95], frame: METAL});
      band(b, B, a, c, y1, fascia, 0.05, colour);
      if (door.includes(i)) { band(b, B, (a + c) / 2 - 0.85, (a + c) / 2 + 0.85, 0.02, 2.5, 0.05, METAL); for (const s of [-1, 1]) band(b, B, (a + c) / 2 + s * 0.42 - 0.3, (a + c) / 2 + s * 0.42 + 0.3, 0.3, 2.3, 0.1, 'glass'); }
    });
  };
  const feet = (B: Face, edges: V2[]) => { for (const [p, q] of edges) if (q - p > 0.12) band(b, B, p, q, 0, 1.25, 0.05, DARKGREY); };
  const gaps = (B: Face, F: FR, spans: V2[], t0 = 0, t1 = B.len): V2[] => { const e = spans.map(([p, q]) => [shift(F, B, p), shift(F, B, q)] as V2), out: V2[] = []; let p = t0; for (const [a, c] of e) { out.push([p, a]); p = c; } out.push([p, t1]); return out; };
  /** First-floor windows of the grey base with the dark ribbed brick between every other pair. */
  const strip = (B: Face, F: FR, ts: number[], w = 2.6) => {
    office(B, ts.map(t => shift(F, B, t)), [5.2], w, 1.35);
    ts.slice(1).forEach((t, i) => { if (i % 2) return; const a = shift(F, B, ts[i]) + w / 2 + 0.1, c = shift(F, B, t) - w / 2 - 0.1; if (c - a < 1.6) band(b, B, a, c, 5.75, 6.75, 0.05, DARKGREY); });
  };

  // north, east part
  { const B = face(bn, 0, 7, GREY), spans: V2[] = [[2.0, 8.75], [9.5, 15.3], [16.1, 22.0], [22.8, 28.6], [29.4, 36.1]];
    bays(B, nE, spans, 2.95, 3.75, METAL);
    strip(B, nE, [4.0, 7.4, 10.75, 14.05, 17.3, 20.75, 23.95, 27.25, 30.6, 33.9]);
    const T = (t: number) => shift(nE, B, t);
    opening(b, B, T(39.1), 0.9, 2.1, 5.5, {depth: 0.2, edge: 0.08, bars: [1.4, 3.0], frame: METAL});
    opening(b, B, T(43.7), 0.02, 3.0, 6.9, {depth: 0.25, edge: 0.12, frame: METAL, colsAt: [0.75, 2.25], bars: [2.9, 3.5], bar: 0.1});
    band(b, B, T(43.0), T(44.4), 0.12, 2.85, -0.1, 'dark');
    opening(b, B, T(46.95), 0.02, 3.2, 6.9, {depth: 0.25, edge: 0.1, frame: 'dark', back: 'blue', bars: [1.6, 3.4, 5.2], bar: 0.09});
    feet(B, [...gaps(B, nE, spans, 0, T(38.0)), [T(38.0), T(42.1)]]); }
  // north, west part
  { const B = face(bw, 0, 4.3, GREY), spans: V2[] = [[1.0, 7.4], [8.2, 14.6], [15.4, 21.7], [22.5, 28.7], [29.5, 35.6], [36.4, 42.7]];
    bays(B, nW, spans, 3.35, 4.25, 'dark', [1, 3, 4]); feet(B, gaps(B, nW, spans));
    const front = new Front(b, on(nW, 0, -SHALLOW), on(nW, nW.len, -SHALLOW));
    for (const t of [4.2, 18.5, 39.5]) strokeLetters(front, 'COMPANANNY', t, 3.8, 0.1, 0.36, CAP, 3.6); }
  // east, 19 m head with the SPACES entrance
  { const B = face(be, 0, 7, GREY), spans: V2[] = [[1.0, 3.5], [7.9, 13.2]];
    bays(B, eN, spans, 2.95, 3.75, METAL); strip(B, eN, [2.1, 5.5, 8.9, 12.0]);
    const a = shift(eN, B, 3.75), c = shift(eN, B, 7.2);
    opening(b, B, (a + c) / 2, 0.02, c - a - 0.7, 2.7, {depth: 0.7, edge: 0.08, frame: 'dark', cols: 3, bars: [2.2]});
    band(b, B, a, c, 2.72, 3.75, 0.12, METAL); for (const [p, q] of [[a, a + 0.35], [c - 0.35, c]]) band(b, B, p, q, 0, 2.72, 0.12, METAL);
    strokeLetters(new Front(b, be.f.origin as P2, on(be, be.len, 0)), 'SPACES', (a + c) / 2 + 0.2, 3.25, 0.17, 0.42, CAP, 2.5);
    feet(B, [[0, shift(eN, B, 1.0)], [c, shift(eN, B, 7.9)], [shift(eN, B, 13.2), B.len]]); }
  // east, middle: side entrance, stair window, steel doors, glazed bays
  { const B = face(bm, 0, 7, GREY), T = (t: number) => shift(eM, B, t), spans: V2[] = [[12.4, 15.1], [15.9, 21.4], [22.1, 28.0]];
    opening(b, B, T(4.75), 0.02, 1.3, 6.6, {depth: 0.25, edge: 0.1, frame: METAL, bars: [2.5, 4.4]});
    opening(b, B, T(6.95), 1.0, 1.9, 5.2, {depth: 0.2, edge: 0.08, frame: METAL, bars: [1.2, 3.2]});
    bays(B, eM, spans, 3.1, 3.8, METAL); band(b, B, T(9.3), T(12.4), 0.02, 3.8, 0.05, METAL);
    for (const t of [10.3, 11.35]) band(b, B, T(t) - 0.03, T(t) + 0.03, 0.1, 2.9, 0.09, 'dark');
    strip(B, eM, [10.75, 13.9, 17.3, 20.75, 24.2, 27.4]);
    feet(B, [[T(5.45), T(9.3)], [T(15.1), T(15.9)], [T(21.4), T(22.1)], [T(28.0), B.len]]); }
  // east, south end
  { const B = face(bl, 0, 3.6, GREY), spans: V2[] = [[0.35, 3.4]]; bays(B, eM, spans, 2.75, 3.55, METAL); feet(B, gaps(B, eM, spans)); }
  { const B = face(bs, 0, 3.6, GREY), spans: V2[] = [[1.0, 7.2], [7.9, 14.6]]; bays(B, eS, spans, 2.75, 3.55, METAL); feet(B, gaps(B, eS, spans)); }
  // south
  { const B = face(bss, 0, 3.6, GREY), spans: V2[] = [[0.65, 6.6], [7.35, 13.8], [14.6, 21.0], [21.8, 28.2], [29.0, 35.5]]; bays(B, s, spans, 2.75, 3.55, METAL); feet(B, gaps(B, s, spans)); }

  // ---- blank ends: the west gable, and the court end of the south wing with its slot window
  wall(b, fr(NW, AW), 0, TOP, BROWN);
  { const F = face(wS, 0, LOW, BROWN), t = 24.75 - W1[1];
    opening(b, F, t, 2.3, 1.1, 8.4, {depth: 0.2, edge: 0.07, frame: METAL, bars: [2.8, 5.6]}); opening(b, F, t, 0.02, 1.1, 2.2, {depth: 0.12, edge: 0, back: METAL}); }

  // ---- court: red front with the glass stair strip over the entrance
  { const w = fr(AW, J), F = face(w, ANNEX, TOP, RED), T = (x: number) => along(w, [x, -9.8]);
    office(F, pitch(-48.4, 3.6, 12).filter(x => x < -7).map(T), [5.4, 8.9, 12.4, 15.8], 2.8, 1.45, false);
    opening(b, F, T(-1.1), 5.0, 1.1, 13.0, {depth: 0.2, edge: 0.07, bars: pitch(1.3, 1.3, 9), frame: METAL}); }
  { const F = face(fr(J, L0), 0, TOP, RED); opening(b, F, 2.2, 0.02, 3.4, 6.8, {depth: 0.6, edge: 0.1, frame: METAL, cols: 3, bars: [2.5, 4.6]}); office(F, [3.5], [8.9, 12.4, 15.8], 2.6, 1.45, false); }
  { const w = fr(L0, K), F = face(w, 4.6, TOP, RED); office(F, [7.6, 11.1, 14.6, 18.1, 21.6, 25.1].map(x => x - L0[0]), [5.4, 8.9, 12.4, 15.8], 2.8, 1.45, false); }
  { const F = face(fr(K, E1), LOW, TOP, RED); office(F, [2.0, 5.5, 9.0, 12.5], [12.9, 16.0], 2.8, 1.45, false); }
  // low brown brick wings in the court
  { const F = face(fr([-50.364, -3.648], [0.621, -4.983]), 0, ANNEX, BROWN); for (const t of pitch(2.6, 4.15, 12)) opening(b, F, t, 0.5, 2.6, 2.4, {depth: 0.2, edge: 0.08, cols: 2, frame: METAL}); }
  wall(b, fr(AW, [-50.364, -3.648]), 0, ANNEX, BROWN); wall(b, fr([0.621, -4.983], J), 0, ANNEX, BROWN);
  { const F = face(fr(L0, W1), 0, 4.6, BROWN); for (const t of pitch(2.2, 3.2, 9)) opening(b, F, t, 0.3, 2.0, 2.5, {depth: 0.25, edge: 0.08, cols: 2, frame: METAL}); }
  for (const [p, q, ts] of [[K, N2, pitch(2.4, 3.6, 8)], [N2, N1, pitch(2.2, 3.6, 4)], [N1, W1, [2.2]]] as [V2, V2, number[]][]) office(face(fr(p, q), 4.6, LOW, RED), ts, [5.4, 8.9], 2.8, 1.45, false);
  flushFaces(b);

  // ---- roofs, with a thin pale metal edge
  capUp(b, [NE, BEND, NW, AW, J, L0, K, E1], TOP, 'slate');
  capUp(b, [E1, K, N2, N1, W1, SW, SE, E2], LOW, 'slate');
  capUp(b, [[-50.364, -3.648], [0.621, -4.983], J, AW], ANNEX, 'slate'); capUp(b, [L0, W1, N1, N2, K], 4.6, 'slate');
  for (const F of [nE, nW, eN, fr(NW, AW), fr(AW, J), fr(J, L0), fr(L0, K), fr(K, E1)]) band(b, F, 0, F.len, TOP - 0.3, TOP + 0.02, 0.12, CAP);
  for (const F of [eM, eS, s, wS, fr(K, N2), fr(N2, N1), fr(N1, W1)]) band(b, F, 0, F.len, LOW - 0.3, LOW + 0.02, 0.12, CAP);
  band(b, fr([-50.364, -3.648], [0.621, -4.983]), 0, 51, ANNEX - 0.25, ANNEX + 0.02, 0.1, CAP); band(b, fr(L0, W1), 0, 30, 4.35, 4.62, 0.1, CAP);

  // ---- plant room and the blue glass tower over the stair
  const plant: P2[] = [[-15.85, -18.55], [-16.2, -10.9], [0.25, -11.3], [0.2, -12.7], [5.2, -13.1], [6, -18.6]];
  prism(b, plant, TOP, 22.9, 'copper', 'slate');
  const tower: P2[] = [[-7.75, -24.0], [-7.6, -18.0], [-2.6, -18.1], [-2.75, -24.1]];
  tower.forEach((p, i) => { const F = face(fr(p, tower[(i + 1) % 4]), TOP, 23.4, 'dark'); opening(b, F, F.len / 2, TOP + 0.1, F.len - 0.3, 4.1, {depth: 0.08, edge: 0.05, frame: 'dark', back: 'blue', cols: 3, rows: 2, bar: 0.08}); });
  capUp(b, tower, 23.4, 'slate'); flushFaces(b);
  prism(b, [[28.8, 5.6], [29.3, 19.7], [38.4, 19.1], [38.1, 5.75]], LOW, 14.6, 'copper', 'slate');
}
