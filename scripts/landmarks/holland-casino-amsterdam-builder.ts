import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, rect, roof, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';
import {capRing} from './modern-front-kit';
import source from './holland-casino-amsterdam-footprints.json';

/**
 * HOLLAND CASINO AMSTERDAM / GRAND CAFE LIDO, Max Euweplein 62 (1991), rebuilt 2026-12-23 from Gemeente Amsterdam panoramas (CC BY 4.0).
 *
 * The casino is three curved white stone walls, one behind the other, each running on past the building as a free-standing screen, with the
 * round casino hall behind them. Their circles were fitted to the BAG outline, the 3DBAG walls and the free ends (cut from two panoramas):
 * - OUTER (Singelgracht, 11.5 m): eleven tall windows in dark granite surrounds at 4.78 m, read as bearings from boat spheres
 *   TMX7316010203-001968_pano_0000_000132, 135, 136 and 138 (2021) and recording_2025-07-14_06-43-08_00485; the last one is an open frame;
 * - MIDDLE (15.2 m, 4 m behind): a row of small square holes at 2.32 m, two giant portals at its free end;
 * - INNER (14.8 m), the right side of the casino entrance (recording_2025-07-14_05-25-22_02181, _02184, _02194).
 * In front of OUTER stands the canal pavilion: yellow-framed glass, red steel columns, lattice screens and a winged timber canopy.
 * North-west is the 1890s villa (dark plinth, white bays, brick, slate mansard, spire: spheres 128, 130, 132), then the concave white
 * glazed-brick wall round the back street (recording_2025-07-14_05-25-22_01960, _01964). The arm behind Weteringschans 449's houses and the
 * east side of the hall stand in closed courts no panorama enters: their openings are inferred.
 */
interface Arc {x: number; z: number; r: number}
/** Height of the deck round the hall. */
const DECK = 13.45, HALL: P2 = [3.6, 3.2], RH = 18.32;
const OUTER: Arc = {x: 79, z: -16, r: 106.76}, MIDDLE: Arc = {x: 56, z: -9, r: 78.6}, INNER: Arc = {x: 56, z: -9, r: 70.35}, QUAY: Arc = {x: 132.48, z: -30.32, r: 166.04};
/** Ground point at `s` metres along an arc (north to south, 0 due west of its centre), `o` out towards the canal. */
const pt = (a: Arc, s: number, o = 0): P2 => [a.x - (a.r + o) * Math.cos(s / a.r), a.z + (a.r + o) * Math.sin(s / a.r)];
const sOf = (a: Arc, [x, z]: P2) => Math.atan2(z - a.z, a.x - x) * a.r;
const steps = (a: number, b: number, d: number) => { const n = Math.max(1, Math.ceil((b - a) / d - 1e-6)); return Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n); };
const line = (a: Arc, s0: number, s1: number, o = 0, d = 2.4) => steps(s0, s1, d).map(s => pt(a, s, o));

const WHITE: Col = 'concrete', GRANITE: Col = 'stone', TILE: Col = 'pink', STEEL: Col = 'green', METAL: Col = 'slate', TIMBER: Col = 'ochre', STUCCO: Col = 'sandstone';

export function buildHollandCasino(_w: number, _d: number, b: BuildingTools) {
  const arc = (a: Arc, s0: number, s1: number, o = 0) => new Front(b, pt(a, s0, o), pt(a, s1, o));
  const back = (a: Arc, s0: number, s1: number, o = 0) => new Front(b, pt(a, s1, o), pt(a, s0, o));
  const cap = (ring: P2[], y: number, c: Col) => capRing(b, ring, y, c);
  /** Curved band standing `out` in front of depth `o`. */
  const curveBand = (a: Arc, s0: number, s1: number, y0: number, y1: number, o0: number, o1: number, c: Col, closed = false) => {
    const S = steps(s0, s1, 2.4);
    for (let i = 1; i < S.length; i++) {
      arc(a, S[i - 1], S[i], o1).patch(0, arc(a, S[i - 1], S[i], o1).len, y0, y1, 0, c);
      if (closed) { const k = back(a, S[i - 1], S[i], o0); k.patch(0, k.len, y0, y1, 0, c); }
      const [p, q, r, s] = [pt(a, S[i - 1], o1), pt(a, S[i], o1), pt(a, S[i], o0), pt(a, S[i - 1], o0)];
      roof(b, [[p[0], y1, p[1]], [q[0], y1, q[1]], [r[0], y1, r[1]], [s[0], y1, s[1]]], c); under([p, q, r, s], y0, c);
    }
    for (const [s, first] of [[s0, true], [s1, false]] as const) { const e = first ? new Front(b, pt(a, s, o0), pt(a, s, o1)) : new Front(b, pt(a, s, o1), pt(a, s, o0)); e.patch(0, e.len, y0, y1, 0, c); }
  };
  const under = (ring: P2[], y: number, c: Col) => {
    const g = new T.BufferGeometry(), f: number[] = [];
    for (let i = 1; i + 1 < ring.length; i++) f.push(ring[0][0], y, ring[0][1], ring[i][0], y, ring[i][1], ring[i + 1][0], y, ring[i + 1][1]);
    // rings run counter-clockwise seen from above, so this order faces down only when flipped
    const [p, q, r] = [0, 3, 6].map(i => [f[i], f[i + 2]]), up = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]) > 0;
    if (up) for (let i = 0; i < f.length; i += 9) for (let k = 0; k < 3; k++) [f[i + 3 + k], f[i + 6 + k]] = [f[i + 6 + k], f[i + 3 + k]];
    g.setAttribute('position', new T.Float32BufferAttribute(f, 3)); g.computeVertexNormals(); b.add(g, c);
  };

  // ---------------------------------------------------------------- OUTER: the canal wall
  const TOP = 11.5, W2 = 1.33, FIRST = 13.3, PITCH = 4.78, START = 9.4, END = 64.2, BODY = 58.7, centre = (k: number) => FIRST + k * PITCH;
  const pier = (s0: number, s1: number, tall: boolean, free: boolean) => {
    const F = arc(OUTER, s0, s1), L = F.len;
    F.patch(0, L, 7.3, 11.1, 0, WHITE); F.patch(0, L, tall ? 0 : 5.7, 7.3, 0, GRANITE);
    if (tall) F.box(L / 2 - 0.58, L / 2 + 0.58, 2.1, 5.7, 0, 0.05, WHITE);
    if (free) { const B = back(OUTER, s0, s1, -0.5); B.patch(0, L, 0, 7.3, 0, GRANITE); B.patch(0, L, 7.3, 11.1, 0, WHITE); }
    for (const y of [8.25, 9.2, 10.15]) F.box(0.02, L - 0.02, y, y + 0.03, 0, 0.055, METAL);
  };
  const edges = [START, ...Array.from({length: 11}, (_, k) => [centre(k) - W2, centre(k) + W2]).flat(), END];
  for (let i = 0; i < edges.length; i += 2) pier(edges[i], edges[i + 1], i / 2 >= 5, edges[i] > BODY - 1);
  for (let k = 0; k < 11; k++) {
    const s0 = centre(k) - W2, s1 = centre(k) + W2, F = arc(OUTER, s0, s1), L = F.len, m = L / 2;
    F.patch(0, L, 10.85, 11.1, 0, WHITE);
    F.box(m - 0.12, m + 0.12, 10.8, 11.15, 0, 0.16, GRANITE); // the small block on each lintel
    if (k < 9) {
      const h: Hole = {t: m, w: 2.1, y0: 7.85, y1: 10.5}, tall = k >= 5;
      F.wall(rect(0, L, tall ? 7.3 : 5.7, 10.85), [h], GRANITE, 0.06, 0.3);
      for (const [t, l] of [[0, true], [L, false]] as const) F.quad([t, 5.7, l ? 0 : 0.06], [t, 5.7, l ? 0.06 : 0], [t, 10.85, l ? 0.06 : 0], [t, 10.85, l ? 0 : 0.06], GRANITE);
      F.glaze(h, {frame: 'frame', lights: 3, transoms: [8.75], depth: 0.24, bar: 0.08});
      if (tall) {
        // the metal panel hangs in the head of the open bay; behind it the restaurant's glazing stands a metre back
        F.box(0.28, L - 0.28, 6.15, 7.3, -0.12, 0.02, METAL);
        under([F.at(0, 0.06), F.at(L, 0.06), F.at(L, -1), F.at(0, -1)], 7.3, GRANITE);
        for (const [t, l] of [[0, true], [L, false]] as const) F.quad([t, 0, l ? -1 : 0], [t, 0, l ? 0 : -1], [t, 7.3, l ? 0 : -1], [t, 7.3, l ? -1 : 0], GRANITE);
        const g: Hole = {t: m, w: L, y0: 0.12, y1: 7.3}; F.glaze(g, {frame: STEEL, lights: 4, transoms: [2.6, 5.2], depth: 1, bar: 0.07});
      }
    } else {
      // bay 10 a full-height void with the glass deep behind it; bay 11 the open frame at the free end
      const head: Hole = {t: m, w: L - 0.56, y0: 6.9, y1: 10.45};
      F.face([[0, 6.9], [0.28, 6.9], [0.28, 10.45], [L - 0.28, 10.45], [L - 0.28, 6.9], [L, 6.9], [L, 10.85], [0, 10.85]], [], 0.06, GRANITE);
      const dep = k === 9 ? -1.4 : -0.5;
      F.patch(0, L, 10.85, 11.1, 0, WHITE);
      for (const [t, l] of [[0.28, true], [L - 0.28, false]] as const) F.quad([t, 6.9, l ? dep : 0.06], [t, 6.9, l ? 0.06 : dep], [t, 10.45, l ? 0.06 : dep], [t, 10.45, l ? dep : 0.06], GRANITE);
      for (const [t, l] of [[0, true], [L, false]] as const) F.quad([t, 0, l ? dep : 0], [t, 0, l ? 0 : dep], [t, 6.9, l ? 0 : dep], [t, 6.9, l ? dep : 0], GRANITE);
      under([F.at(0.28, 0.06), F.at(L - 0.28, 0.06), F.at(L - 0.28, dep), F.at(0.28, dep)], 10.45, GRANITE);
      for (const [a, c] of [[0, 0.28], [L - 0.28, L]] as const) under([F.at(a, 0.06), F.at(c, 0.06), F.at(c, dep), F.at(a, dep)], 6.9, GRANITE);
      if (k === 9) { F.glaze({...head, w: L, y0: 0.12, y1: 10.45}, {frame: 'dark', lights: 4, transoms: [2.6, 5, 7.6], depth: 1.4, bar: 0.08}); }
      else {
        const B = back(OUTER, s0, s1, -0.5);
        B.face([[0, 6.9], [0.28, 6.9], [0.28, 10.45], [L - 0.28, 10.45], [L - 0.28, 6.9], [L, 6.9], [L, 11.1], [0, 11.1]], [], 0, WHITE);
        // the terrace rail across the open frame
        F.box(0, L, 2.75, 2.95, -0.4, -0.2, GRANITE); for (const y of [3.3, 3.75]) F.box(0, L, y, y + 0.06, -0.33, -0.27, 'greyBrick');
      }
    }
  }
  for (const [s, f] of [[START, true], [END, false]] as const) {
    const e = f ? new Front(b, pt(OUTER, s, -4), pt(OUTER, s)) : new Front(b, pt(OUTER, s), pt(OUTER, s, -0.5));
    e.patch(0, e.len, 0, 11.1, 0, GRANITE);
  }
  // coping, and the thin rail with its red lights
  curveBand(OUTER, START - 0.06, END + 0.06, 11.1, TOP, -0.5, 0.1, GRANITE, true);
  curveBand(OUTER, START, END, 11.86, 11.94, -0.16, -0.06, STEEL, true);
  for (const s of steps(START + 0.3, END - 0.3, 2.39)) { arc(OUTER, s - 0.05, s + 0.05, -0.08).box(0, 0.1, TOP, 11.9, -0.08, 0, STEEL); }
  for (const s of steps(START + 1.2, END - 1.2, 2.39)) { const F = arc(OUTER, s - 0.8, s + 0.8, -0.05); F.box(0.05, 1.55, 11.74, 11.86, -0.06, 0.03, 'red'); }
  // six tall banners on brackets, on the piers over the pavilion
  for (let k = 0; k < 6; k++) {
    const s = centre(k) + PITCH / 2, F = arc(OUTER, s - 0.15, s + 0.15);
    F.box(0.02, 0.28, 9.9, 12.1, 0, 0.26, GRANITE); F.column(0.15, 0.36, 10, 18.4, 0.06, 'frame', 6); F.box(0.05, 0.25, 10.9, 11.05, 0.2, 0.4, GRANITE);
    F.prism(rect(0.2, 1.25, 15.4, 18.1), 0.335, 0.385, WHITE); F.prism(rect(0.6, 1.28, 17.3, 18.13), 0.27, 0.45, k % 3 === 0 ? 'blue' : k % 3 === 1 ? 'red' : 'gold');
  }

  // ---------------------------------------------------------------- the canal pavilion
  const Q0 = sOf(QUAY, [-31.5, -3.6]), Q1 = sOf(QUAY, [-24.6, 23.5]), N = 8, step = (Q1 - Q0) / N, GLASS = -1.15;
  curveBand(QUAY, Q0, Q1, 0, 0.12, -5, 0.9, METAL);
  for (let k = 0; k <= N; k++) {
    const s = Math.min(Q1 - 0.12, Math.max(Q0 + 0.12, Q0 + k * step)), F = arc(QUAY, s - 0.2, s + 0.2);
    F.column(0.2, 0, 0.9, 5.75, 0.085, 'red', 8); F.box(0.04, 0.36, 0.12, 0.95, -0.16, 0.16, 'greyBrick'); F.box(-0.25, 0.65, 5.5, 5.62, -0.09, 0.09, 'red');
    if (k >= N - 1) { const G = arc(QUAY, s - 0.2, s + 0.2, -3.6); G.column(0.2, 0, 0.12, 5.75, 0.085, 'red', 8); }
  }
  curveBand(QUAY, Q0, Q1, 5.6, 5.76, -0.08, 0.08, 'red', true);
  for (let k = 0; k < N; k++) {
    const s0 = Q0 + k * step, s1 = s0 + step;
    if (k < N - 1) {
      const F = arc(QUAY, s0, s1, GLASS), L = F.len;
      F.patch(0, L, 0.12, 5.9, 0, 'glass');
      // a big pane between two ladder sashes, all in yellow; every third bay a door of four rungs
      const bar = (t0: number, t1: number, y0: number, y1: number) => F.box(t0, t1, y0, y1, 0, 0.09, 'gold');
      for (const t of [0.02, 0.62, L - 0.72, L - 0.12]) bar(t, t + 0.1, 0.12, 2.5);
      bar(0, L, 0.12, 0.26); bar(0, L, 2.5, 2.64); bar(0, L, 2.92, 3.0);
      for (const y of [0.72, 1.18, 1.64, 2.1]) { bar(0.12, 0.62, y, y + 0.07); bar(L - 0.62, L - 0.12, y, y + 0.07); if (k % 3 === 0) bar(0.72, L - 0.72, y, y + 0.07); }
      for (const t of steps(0, L, 1.2)) F.box(Math.max(0, t - 0.035), Math.min(L, t + 0.035), 3.0, 5.9, 0, 0.07, 'dark');
      F.box(0, L, 4.3, 4.37, 0, 0.07, 'dark');
      // open lattice screens between the columns
      const S = arc(QUAY, s0 + 0.14, s1 - 0.14), w = S.len, y0 = 3.12, y1 = 4.62;
      for (const [a, c, d, e] of [[0, w, y0, y0 + 0.07], [0, w, y1 - 0.07, y1], [0, 0.07, y0, y1], [w - 0.07, w, y0, y1]]) S.box(a, c, d, e, -0.03, 0.05, METAL);
      const h = y1 - y0;
      for (let t = -h + 0.12; t < w - 0.1; t += 0.33) {
        const a = Math.max(0.04, t), c = Math.min(w - 0.04, t + h); if (c - a < 0.15) continue;
        const e = 0.035, up: P2[] = [[a, y0 + (a - t) - e], [c, y0 + (c - t) - e], [c, y0 + (c - t) + e], [a, y0 + (a - t) + e]];
        S.face(up, [], 0.005, STEEL); S.face(up.map(([x, y]) => [w - x, y] as P2).reverse(), [], 0.02, STEEL);
      }
      if (k === N - 2) { S.box(w / 2 - 1.3, w / 2 + 1.3, 3.3, 4.45, 0.02, 0.07, STEEL); strokeLetters(S, 'LIDO', w / 2, 3.87, 0.12, 0.78, WHITE, 2.4, 0.1); }
    }
  }
  { // ends of the glass box
    const e0 = new Front(b, pt(QUAY, Q0 + 0.1, -5), pt(QUAY, Q0 + 0.1, GLASS)); e0.patch(0, e0.len, 0.12, 5.9, 0, 'greyBrick');
    const s = Q0 + (N - 1) * step, e = new Front(b, pt(QUAY, s, GLASS), pt(QUAY, s, -4.6)), L = e.len; e.patch(0, L, 0.12, 5.9, 0, 'glass');
    for (const t of [0, L / 3, 2 * L / 3, L - 0.1]) e.box(t, t + 0.1, 0.12, 3, 0, 0.09, 'gold');
    for (const y of [0.12, 0.72, 1.18, 1.64, 2.1, 2.5, 2.92]) e.box(0, L, y, y + 0.09, 0, 0.085, 'gold');
  }
  { // winged canopy: timber soffit rising to the quay, a deep fascia, and rafters that run on upwards past it
    const S = steps(Q0 - 0.3, Q1 + 0.5, 1), p = (s: number, y: number, o: number) => { const q = pt(QUAY, s, o); return [q[0], y, q[1]] as [number, number, number]; };
    const f: number[] = [], quad = (...v: [number, number, number][]) => { for (const i of [0, 1, 2, 0, 2, 3]) f.push(...v[i]); };
    const prof: P2[] = [[-5, 5.85], [1.0, 6.12], [1.0, 6.5], [-5, 6.42]];
    for (let i = 1; i < S.length; i++) prof.forEach(([o, y], j) => { const [o2, y2] = prof[(j + 1) % 4]; quad(p(S[i - 1], y, o), p(S[i], y, o), p(S[i], y2, o2), p(S[i - 1], y2, o2)); });
    quad(...prof.map(([o, y]) => p(S[S.length - 1], y, o)) as [number, number, number][]); quad(...prof.map(([o, y]) => p(S[0], y, o)).reverse() as [number, number, number][]);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f, 3)); g.computeVertexNormals(); b.add(g, TIMBER);
    for (const s of steps(Q0 - 0.2, Q1 + 0.4, 0.85)) {
      const R = new Front(b, pt(QUAY, s, 0), pt(QUAY, s, 1)); // t runs out from the wall
      R.prism([[-0.6, 6.4], [1.02, 6.42], [2.0, 7.05], [2.0, 7.25], [-0.6, 6.62]], -0.05, 0.05, TIMBER);
      R.box(-3.6, 0.95, 5.78, 6.08, -0.06, 0.06, TIMBER);
    }
    for (const [o, y] of [[1.35, 6.86], [1.92, 7.24]]) curveBand(QUAY, Q0 - 0.25, Q1 + 0.45, y, y + 0.06, o - 0.04, o + 0.04, STEEL, true);
  }

  // ---------------------------------------------------------------- MIDDLE: the high wall with the small square holes
  const MT = 15.2, M0 = sOf(MIDDLE, [-23.1, -5.8]), M1 = 59.1, LOW = 11.15, holeAt = (k: number) => 57.2 - 2.32 * k, portals = [[49.7, 53.2], [54.0, 57.5]];
  const cuts = [...new Set([M0, ...portals.flat(), M1])];
  for (let i = 1; i < cuts.length; i++) {
    const portal = portals.some(([a]) => Math.abs(a - cuts[i - 1]) < 1e-6), S = portal || cuts[i] - cuts[i - 1] < 3 ? [cuts[i - 1], cuts[i]] : steps(cuts[i - 1], cuts[i], 2.32);
    for (let j = 1; j < S.length; j++) {
      const F = arc(MIDDLE, S[j - 1], S[j]), L = F.len, free = S[j - 1] > 40, B = back(MIDDLE, S[j - 1], S[j], -0.55), thru = S[j - 1] >= 53;
      const hs: Hole[] = Array.from({length: 24}, (_, k) => holeAt(k)).filter(s => s - 0.4 > S[j - 1] && s + 0.4 < S[j]).map(s => ({t: s - S[j - 1], w: 0.76, y0: 13.25, y1: 14.0}));
      const y0 = portal ? 10.6 : free ? 0 : LOW;
      F.wall(rect(0, L, portal ? 10.6 : free ? 6.6 : LOW, 14.85), hs, WHITE, 0, thru ? 0.55 : 0.25);
      for (const h of hs) if (!thru) F.patch(h.t - 0.38, h.t + 0.38, h.y0, h.y1, -0.25, 'greyBrick');
      for (const y of [12.1, 12.95, 14.3]) F.box(0.02, L - 0.02, y, y + 0.03, 0, 0.055, METAL);
      if (thru) B.wall(rect(0, L, portal ? 10.6 : 0, 14.85), hs.map(h => ({...h, t: L - h.t})), WHITE); else B.patch(0, L, DECK, 14.85, 0, WHITE);
      if (portal) {
        const dep = thru ? -0.55 : -0.8, q = 0.34;
        F.face([[0, 0], [q, 0], [q, 10.1], [L - q, 10.1], [L - q, 0], [L, 0], [L, 10.62], [0, 10.62]], [], 0.06, GRANITE);
        for (const [t, l] of [[q, true], [L - q, false]] as const) F.quad([t, 0, l ? dep : 0.06], [t, 0, l ? 0.06 : dep], [t, 10.1, l ? 0.06 : dep], [t, 10.1, l ? dep : 0.06], GRANITE);
        under([F.at(q, 0.06), F.at(L - q, 0.06), F.at(L - q, dep), F.at(q, dep)], 10.1, GRANITE);
        if (thru) B.face([[0, 0], [q, 0], [q, 10.1], [L - q, 10.1], [L - q, 0], [L, 0], [L, 10.6], [0, 10.6]], [], 0, GRANITE);
        else F.glaze({t: L / 2, w: L - 2 * q, y0: 0, y1: 10.1}, {frame: 'dark', lights: 3, transoms: [2.7, 5.2, 7.7], depth: 0.8, bar: 0.08});
      } else if (y0 === 0) {
        F.patch(0, L, 0, 6.6, 0, GRANITE); if (L > 0.7) F.box(L / 2 - Math.min(0.5, L * 0.3), L / 2 + Math.min(0.5, L * 0.3), 1.9, 6.3, 0, 0.05, WHITE);
      }
    }
  }
  curveBand(MIDDLE, M0 - 0.06, M1 + 0.06, 14.85, MT, -0.55, 0.07, GRANITE, true);
  { const e = new Front(b, pt(MIDDLE, M1), pt(MIDDLE, M1, -0.55)); e.patch(0, e.len, 0, 14.85, 0, GRANITE); const n = new Front(b, pt(MIDDLE, M0, -4), pt(MIDDLE, M0)); n.patch(0, n.len, LOW, 14.85, 0, WHITE); }
  { // HOLLAND CASINO on the roof edge, towards the canal
    const F = arc(MIDDLE, 14.6, 25.8, -0.3), y = MT + 0.64;
    F.box(0.2, 11, MT, MT + 0.16, -0.05, 0.05, STEEL); F.box(10.2, 10.3, MT, y + 0.5, -0.05, 0.05, STEEL);
    strokeLetters(F, 'HOLLAND', 2.8, y, 0.11, 1.0, 'bronze', 5.0, 0.09); strokeLetters(F, 'CASINO', 7.7, y, 0.11, 1.0, 'bronze', 4.1, 0.09);
    F.prism([[9.7, y], [11.0, y + 0.1], [11.3, y + 0.5], [11.0, y + 0.85], [9.8, y + 0.4]], -0.06, 0.06, 'gold'); F.prism([[9.4, y + 0.42], [10.9, y + 0.92], [9.7, y + 0.85]], -0.09, 0.09, 'red');
  }

  // ---------------------------------------------------------------- INNER, and the two entrances
  const I0 = sOf(INNER, [-3.4, 30]), I1 = sOf(INNER, [4.2, 38.4]), IT = 14.8;
  {
    const S = steps(I0, I1, 2.32);
    for (let j = 1; j < S.length; j++) {
      const F = arc(INNER, S[j - 1], S[j]), L = F.len, h: Hole = {t: L / 2, w: 0.76, y0: 12.8, y1: 13.55}, last = j === S.length - 1;
      F.wall(rect(0, L, 6.4, 14.45), [h], WHITE, 0, 0.3); F.patch(h.t - 0.38, h.t + 0.38, h.y0, h.y1, -0.3, 'greyBrick');
      F.patch(0, L, 0, 6.4, 0, last ? GRANITE : TILE); if (last) F.box(L - 1.35, L - 0.45, 1.9, 6.4, 0, 0.05, WHITE);
      const B = back(INNER, S[j - 1], S[j], -0.55); B.patch(0, L, DECK, 14.45, 0, WHITE);
      for (const y of [8.4, 10.2, 12]) F.box(0.02, L - 0.02, y, y + 0.03, 0, 0.055, METAL);
    }
    curveBand(INNER, I0, I1 + 0.06, 14.45, IT, -0.55, 0.07, GRANITE, true);
    const e = new Front(b, pt(INNER, I1), pt(INNER, I1, -0.55)); e.patch(0, e.len, 0, 14.45, 0, GRANITE);
  }
  /** An entrance between two of the walls: glass, a revolving door, a folded steel canopy with a post, blue sign boards and a metal shade. */
  const entrance = (a: P2, e: P2, name: string, top: number, canopyOut: number, post: boolean) => {
    const F = new Front(b, a, e), L = F.len, m = L / 2;
    F.patch(0, L, 0, 7.1, 0, 'glass');
    for (const t of steps(0, L, 1.05)) F.box(Math.max(0, t - 0.04), Math.min(L, t + 0.04), 0, 7.1, 0, 0.08, 'dark');
    for (const y of [2.55, 5]) F.box(0, L, y, y + 0.1, 0, 0.09, 'dark');
    // drum of the revolving door under a flat shell canopy
    const r = Math.min(1.35, L * 0.3), z = 0.25;
    F.put(new T.CylinderGeometry(r, r, 2.7, 20, 1, true).translate(m, 1.35, z), 'glass');
    for (let k = 0; k <= 8; k++) { const g = Math.PI * k / 8; F.box(m + r * Math.cos(g) - 0.045, m + r * Math.cos(g) + 0.045, 0, 2.7, z + r * Math.sin(g) - 0.03, z + r * Math.sin(g) + 0.06, 'dark'); }
    F.put(new T.CylinderGeometry(r + 0.12, r + 0.12, 0.35, 20).translate(m, 2.85, z), 'dark');
    F.run([[0, 3.0], [2.1, 3.22], [2.1, 3.36], [0, 3.42]], 0.15, L - 0.15, 'frame');
    // sign boards, two by two
    F.patch(0, L, 7.1, top, 0, METAL);
    for (const s of [-1, 1]) {
      const t = m + s * L / 4, by = name === 'LIDO' ? 7.35 : 8.4; F.box(t - L / 4 + 0.12, t + L / 4 - 0.12, by, by + 2.55, 0, 0.35, 'blue');
      if (name === 'LIDO') strokeLetters(F, 'LIDO', t, 8.6, 0.41, 0.62, WHITE, L / 2 - 0.55, 0.1);
      else { strokeLetters(F, 'HOLLAND', t - 0.1, by + 1.65, 0.41, 0.5, WHITE, L / 2 - 0.6, 0.1); strokeLetters(F, 'CASINO', t - 0.1, by + 0.85, 0.41, 0.5, WHITE, (L / 2 - 0.6) * 0.85, 0.1); }
    }
    // folded canopy: glass bars on steel, low in the middle line and rising to both sides' eaves
    const yo = 5.6, f0 = 0.1, out = canopyOut;
    for (const s of [-1, 1]) {
      const x = (q: number) => m + s * q * (L / 2 - 0.12), y = (q: number) => yo + 1.25 * (1 - q);
      for (let k = 0; k <= 8; k++) { const o = f0 + (out - f0) * k / 8; const v: P2[] = [[x(0), y(0)], [x(1), y(1)], [x(1), y(1) + 0.09], [x(0), y(0) + 0.09]]; F.prism(s > 0 ? v : v.slice().reverse().map(p => p), o - 0.05, o + 0.05, STEEL); }
      for (const q of [0.03, 0.5, 0.97]) F.box(x(q) - 0.06, x(q) + 0.06, y(q) - 0.18, y(q) + 0.02, f0, out + 0.1, STEEL);
      const g: P2[] = [[x(0), y(0) + 0.1], [x(1), y(1) + 0.1], [x(1), y(1) + 0.15], [x(0), y(0) + 0.15]]; F.prism(s > 0 ? g : g.slice().reverse(), f0, out + 0.15, 'frame');
    }
    if (post) F.column(m, out - 0.35, 0, 6.75, 0.11, STEEL, 10);
    // the curved metal shade over the boards
    F.run([[0, top - 1.0], [1.9, top - 0.25], [1.9, top - 0.13], [0, top]], 0, L, METAL);
    return F;
  };
  const midAt = (z: number): P2 => pt(MIDDLE, sOf(MIDDLE, [-6, z]));
  const LA = pt(OUTER, BODY, -0.5), LE = midAt(37.0), CE = pt(INNER, I1 - 3.2), CA: P2 = pt(MIDDLE, 51.4, -0.55);
  entrance(LA, LE, 'LIDO', 11.2, 3.2, false);
  entrance(CA, CE, 'CASINO', 13.6, 5.2, true);
  { // the dark beam with the casino's name along the right-hand wall, and the round sign on its mast
    const F = arc(INNER, I1 - 3.0, I1, 0.05); F.box(0, F.len + 0.1, 4.1, 5.0, 0, 0.22, 'dark'); strokeLetters(F, 'HOLLAND', F.len * 0.55, 4.72, 0.28, 0.26, 'sandstone', 1.6, 0.1); strokeLetters(F, 'CASINO', F.len * 0.55, 4.37, 0.28, 0.26, 'sandstone', 1.3, 0.1);
    const [mx, mz] = pt(INNER, I1 - 1.6, -0.28), M = new Front(b, [mx - 3, mz], [mx + 3, mz]);
    M.column(3, 0, IT - 0.05, 20.4, 0.2, 'frame', 10);
    {
      const D = M; // read from the Hein Donnerbrug side; its cut-out letters need no second set behind them
      const oval = (rx: number, ry: number) => Array.from({length: 28}, (_, i) => [3 + rx * Math.cos(i * Math.PI / 14), 17.3 + ry * Math.sin(i * Math.PI / 14)] as P2);
      D.slab(oval(3.4, 0.95), 0.1, 0.22, 'greyBrick', [oval(3.2, 0.78)]);
      strokeLetters(D, 'HOLLAND', 2.4, 18.45, 0.24, 1.05, 'bronze', 4.6, 0.11); strokeLetters(D, 'CASINO', 2.6, 17.25, 0.24, 1.05, 'bronze', 3.8, 0.11);
      D.box(0.4, 5, 17.83, 17.89, 0, 0.2, 'greyBrick');
      D.prism([[4.9, 18.2], [6.3, 17.7], [6.9, 18.5], [6.6, 19.2], [5.2, 18.8]], 0.02, 0.2, 'gold'); D.prism([[3.4, 18.95], [5.1, 18.85], [6.2, 19.35], [4.4, 19.5]], 0.02, 0.2, 'red');
    }
  }

  // ---------------------------------------------------------------- roofs between the walls
  const nat = (source as unknown as {nativeRing: P2[]}).nativeRing, near = (p: P2) => nat.reduce((m, q, i) => Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(nat[m][0] - p[0], nat[m][1] - p[1]) ? i : m, 0);
  const mEnd = sOf(MIDDLE, LE);
  /** Drum points on the hall's own facets from angle a to b (degrees from south, east positive). */
  const drum = (a: number, c: number) => { const n = Math.round(Math.abs(c - a) / 5); return Array.from({length: n + 1}, (_, i) => { const g = (a + (c - a) * i / n) * Math.PI / 180; return [HALL[0] + RH * Math.sin(g), HALL[1] + RH * Math.cos(g)] as P2; }); };
  cap([...line(OUTER, START, BODY, -0.5), LE, ...line(MIDDLE, sOf(MIDDLE, pt(OUTER, START, -4)), mEnd).reverse()], LOW, METAL);
  const A = pt(INNER, I1, -0.55), B2: P2 = [8.603, 33.3], C2: P2 = [6.634, 31.31], D2: P2 = [13.2, 24.62], E2: P2 = [11.1, 19.9], IN = pt(INNER, I0, -0.55);
  cap([...line(MIDDLE, M0, 51.4, -0.55), CE, ...line(INNER, I1 - 3.2, I1).slice(1), A, B2, C2, D2, E2, ...drum(25, -150), [-5.7, -12.57], [-11.6, -11.3], [-17.3, -10.4]], DECK, METAL);
  { // white glazed-brick side on the Max Euweplein: grey base, courses, louvre and a thin metal eave
    const F = new Front(b, A, B2), L = F.len; F.patch(0, L, 0, 14.1, 0, TILE);
    F.box(0, L, 0, 2.6, 0, 0.05, 'frame'); F.box(0, L, 2.6, 2.75, 0, 0.09, TILE); F.box(0, L, 3.05, 3.15, 0, 0.06, WHITE); F.box(0, L, 8.2, 8.26, 0, 0.04, 'greyBrick');
    F.box(L - 2.3, L - 1.1, 0, 2.3, 0.05, 0.1, 'greyBrick');
    F.box(1.1, L - 0.2, 12.2, 13.4, 0, 0.06, 'dark'); for (let y = 12.35; y < 13.4; y += 0.2) F.box(1.1, L - 0.2, y, y + 0.06, 0, 0.12, STEEL);
    F.run([[0, 13.95], [0.9, 14.0], [0.9, 14.12], [0, 14.2]], 0, L, METAL);
    for (const [p, q] of [[B2, C2], [C2, D2], [D2, E2]] as const) { const G = new Front(b, p, q); G.patch(0, G.len, 0, q === E2 ? DECK : 14.1, 0, TILE); G.box(0, G.len, 0, 2.6, 0, 0.05, 'frame'); }
    cap([...line(INNER, I0, I1, -0.55), B2, C2, D2], 14.1, METAL);
    const back2 = new Front(b, D2, IN); back2.patch(0, back2.len, 0, 14.1, 0, TILE);
  }

  // ---------------------------------------------------------------- the round casino hall
  hall(b, HALL, RH);
  { // the low eastern segment outside the drum
    const ring = [...nat.slice(near([21.9, 3.3]), near([11.3, -16.7]) + (near([11.3, -16.7]) < near([21.9, 3.3]) ? 0 : 1))];
    const r = ring.length ? ring : [...nat.slice(near([21.9, 3.3])), ...nat.slice(0, near([11.3, -16.7]) + 1)];
    const thin = r.filter((_, i) => i === 0 || i === r.length - 1 || i % 3 === 0 || i < 3);
    for (let i = 1; i < thin.length; i++) { const F = new Front(b, thin[i - 1], thin[i]); F.patch(0, F.len, 0, 12.1, 0, TILE); F.box(0, F.len, 0, 2.6, 0, 0.05, 'frame'); F.prism(rect(0, F.len, 12.1, 12.35), -0.1, 0.08, GRANITE); }
    cap([...thin, ...drum(160, 90)], 12.1, METAL);
  }
  northWall(b, nat, near, cap);
  villa(b, cap);
}

/** The hall: a smooth drum of glazed brick under a shallow standing-seam cone with a glazed lantern. */
function hall(b: BuildingTools, [cx, cz]: P2, r: number) {
  const N = 72, eave = 13.9, put = (g: T.BufferGeometry, c: Col) => { const n = g.toNonIndexed(); n.deleteAttribute('uv'); b.add(n, c, cx, 0, cz); };
  put(new T.CylinderGeometry(r, r, eave, N, 1, true).translate(0, eave / 2, 0), TILE);
  put(new T.CylinderGeometry(r + 0.35, r + 0.35, 0.4, N).translate(0, eave + 0.2, 0), 'frame');
  put(new T.CylinderGeometry(5.2, r + 0.35, 6.3, N).translate(0, eave + 0.4 + 3.15, 0), METAL);
  const a = Math.atan2(6.3, r + 0.35 - 5.2), len = Math.hypot(6.3, r + 0.35 - 5.2);
  for (let k = 0; k < 24; k++) put(new T.BoxGeometry(len, 0.14, 0.1).rotateZ(-a).translate((r + 0.35 + 5.2) / 2, eave + 0.4 + 3.19, 0).rotateY(k * Math.PI / 12), 'greyBrick');
  put(new T.CylinderGeometry(5, 5, 1.7, 40, 1, true).translate(0, 21.45, 0), 'glass');
  for (let k = 0; k < 20; k++) put(new T.BoxGeometry(0.1, 1.7, 0.12).translate(5.03, 21.45, 0).rotateY(k * Math.PI / 10), 'frame');
  put(new T.CylinderGeometry(5.4, 5.4, 0.25, 40).translate(0, 22.425, 0), 'frame');
  put(new T.CylinderGeometry(0.4, 5.3, 1.7, 40).translate(0, 23.4, 0), METAL);
}

/** The concave glazed-brick wall round the back street, its passage and strip windows, and the high arm behind it. */
function northWall(b: BuildingTools, nat: P2[], near: (p: P2) => number, cap: (r: P2[], y: number, c: Col) => void) {
  const all = nat.slice(near([-3.622, -21.381]), near([-18.553, -18.004]) + 1), ring = all.filter((_, i) => i === 0 || i === all.length - 1 || (i < 34 ? i % 3 === 0 : i % 2 === 0));
  const TOP = 20.7;
  for (let i = 1; i < ring.length; i++) {
    const F = new Front(b, ring[i - 1], ring[i]), L = F.len, open = ring[i][0] > -14.2;
    if (open) {
      // the wall stands on round columns over the passage where the bikes and bins stand
      const strip: Hole = {t: L / 2, w: L, y0: 18.2, y1: 19.5}, sq: Hole = {t: L / 2, w: 0.6, y0: 7.9, y1: 8.5};
      F.wall(rect(0, L, 4.4, 18.2), L > 0.9 ? [sq] : [], TILE, 0, 0.2); if (L > 0.9) F.patch(sq.t - 0.3, sq.t + 0.3, sq.y0, sq.y1, -0.2, 'dark');
      F.patch(0, L, 19.5, TOP, 0, TILE); F.patch(0, L, strip.y0, strip.y1, -0.14, 'glass'); F.box(0, L, 18.12, 18.2, -0.14, 0.05, 'frame'); F.box(0, L, 19.45, 19.55, -0.14, 0.05, 'frame'); F.box(-0.03, 0.04, 18.2, 19.5, -0.14, -0.05, 'frame');
      F.box(0, L, 4.25, 4.45, -0.2, 0.06, WHITE);
      F.patch(0, L, 2.4, 4.4, -1.2, TILE); F.patch(0, L, 0, 2.4, -1.2, 'greyBrick');
      F.quad([0, 4.3, -1.25], [L, 4.3, -1.25], [L, 4.3, 0], [0, 4.3, 0], WHITE);
      if (i % 4 === 2) F.column(0.1, -0.35, 0, 4.35, 0.24, 'greyBrick', 12);
    } else {
      F.patch(0, L, 2.6, TOP, 0, TILE); F.box(0, L, 0, 2.6, 0, 0.05, 'greyBrick'); F.box(0, L, 2.6, 2.7, 0, 0.08, TILE);
      if (ring[i - 1][0] > -14.2) F.quad([0, 0, -1.25], [0, 0, 0.03], [0, 4.4, 0.03], [0, 4.4, -1.25], TILE);
    }
    F.prism(rect(0, L, TOP, TOP + 0.25), -0.2, 0.25, METAL);
  }
  { const last = ring[ring.length - 1], e = new Front(b, last, [-17.3, -10.4]); e.patch(0, e.len, 0, TOP, 0, TILE); const s = new Front(b, [-17.3, -10.4], [-11.6, -11.3]); s.patch(0, s.len, 0, TOP, 0, TILE); const t = new Front(b, [-11.6, -11.3], [3.8, -14.6]); t.patch(0, t.len, 0, TOP, 0, TILE); const u = new Front(b, [3.8, -14.6], [11.3, -16.7]); u.patch(0, u.len, 0, TOP, 0, TILE); }
  // the arm (two courts, no panorama): glazed brick in storeys with plain strips of windows
  const P: P2[] = [[16.13, -41.59], ring[0]], J: P2 = [11.3, -16.7], K: P2 = [26.1, -31.9];
  const west = new Front(b, P[0], P[1]), east = new Front(b, J, K), north = new Front(b, K, P[0]);
  for (const [F, n] of [[west, 8], [east, 6], [north, 4]] as const) {
    const L = F.len, w = L / n, hs: Hole[] = [];
    for (let k = 0; k < n; k++) for (const y of F === north ? [] : [1, 4.6, 8.2, 11.8, 15.4]) hs.push({t: (k + 0.5) * w, w: w - 1.3, y0: y, y1: y + 1.7});
    F.wall(rect(0, L, 0, TOP), hs, TILE, 0, 0.2); for (const h of hs) F.glaze(h, {frame: 'frame', depth: 0.2, lights: 2, bar: 0.08});
    F.prism(rect(0, L, TOP, TOP + 0.25), -0.2, 0.1, METAL);
  }
  cap([P[0], ...ring, [-17.3, -10.4], [-11.6, -11.3], [3.8, -14.6], J, K], TOP, METAL);
  const H: P2[] = [[14.7, -38.3], [-0.9, -21.9], [-0.2, -19.4], [3.6, -14.8], [11.3, -17.2], [22.4, -30.8]];
  H.forEach((p, i) => { const F = new Front(b, p, H[(i + 1) % H.length]); F.patch(0, F.len, TOP, 26, 0, TILE); F.prism(rect(0, F.len, 26, 26.3), -0.15, 0.1, METAL); F.box(0.4, F.len - 0.4, 23.6, 24.8, 0, 0.05, 'dark'); for (let t = 0.4; t < F.len - 0.4; t += 0.9) F.box(t, t + 0.08, 23.6, 24.8, 0.05, 0.1, 'frame'); });
  cap(H, 26, METAL);
}

/** The 1890s villa on the canal corner: dark plinth with arched shutters, white glazed bays, dark brick, slate mansard and a spire. */
function villa(b: BuildingTools, cap: (r: P2[], y: number, c: Col) => void) {
  const DARK: Col = 'greyBrick', WALL: Col = 'brick', SLATE: Col = 'copper';
  const bay: P2[] = [[-30.3, -20.5], [-31.2, -18], [-31.7, -14.5], [-30.8, -11.1], [-28.6, -8.5], [-27.6, -5.2]];
  const body: P2[] = [[-26.9, -21.8], [-26.7, -17], [-23.9, -7.6], [-17.3, -9.4], [-18.55, -18], [-19.46, -17.8], [-20.13, -20.6], [-23.2, -22.55]];
  // bays: plinth, big shop-like windows between columns, a leaded skirt roof, and the glazed gallery
  const bays: P2[] = [[-26.9, -21.8], ...bay, [-24.0, -6.2]];
  for (let i = 1; i < bays.length; i++) {
    const F = new Front(b, bays[i - 1], bays[i]), L = F.len, m = L / 2, wide = L > 1.6;
    const h: Hole = {t: m, w: Math.min(1.9, L * 0.55), y0: 0.35, y1: 2.75, rise: 0.4, seg: 8};
    F.wall(rect(0, L, 0, 3.6), wide ? [h] : [], DARK, 0, 0.22);
    if (wide) { // the coloured slatted shutters of the arched cellar windows
      F.face([[h.t - h.w / 2, h.y0], [h.t + h.w / 2, h.y0], [h.t + h.w / 2, 2.75], [h.t - h.w / 2, 2.75]], [], -0.22, 'dark');
      const cs: Col[] = ['gold', 'red', 'sandstone', 'ochre']; for (let k = 0; k < 9; k++) F.patch(h.t - h.w / 2 + 0.1, h.t + h.w / 2 - 0.1, 0.5 + k * 0.21, 0.6 + k * 0.21, -0.16, cs[k % 4]);
      F.box(h.t - 0.05, h.t + 0.05, 0.35, 2.7, -0.22, -0.1, 'dark');
    }
    F.box(0, L, 3.6, 3.85, 0, 0.14, STUCCO);
    const w: Hole = {t: m, w: L - 0.55, y0: 4.35, y1: 7.35}, g: Hole = {t: m, w: L - 0.3, y0: 8.75, y1: 10.45};
    F.wall(rect(0, L, 3.85, 7.75), wide ? [w] : [], STUCCO, 0, 0.18);
    if (wide) { F.glaze(w, {frame: 'white', depth: 0.18, lights: 1, transoms: [6.15], bar: 0.09}); const n = Math.max(2, Math.round(w.w / 0.7)); for (let k = 1; k < n; k++) F.box(w.t - w.w / 2 + w.w * k / n - 0.03, w.t - w.w / 2 + w.w * k / n + 0.03, 6.15, 7.3, -0.17, -0.09, 'white'); }
    F.column(0.02, 0.06, 3.85, 7.7, 0.17, STUCCO, 10);
    F.run([[0, 7.7], [0.18, 7.72], [0.2, 7.9], [0.4, 8.0], [0.4, 8.16], [0, 8.5]], 0, L, STUCCO); F.dentils(0, L, 7.72, 7.88, 0.32, 0.5, 0.3, STUCCO);
    F.run([[0, 8.16], [0.42, 8.16], [0.42, 8.22], [0.05, 8.6], [0, 8.6]], 0.04, L - 0.04, SLATE);
    F.wall(rect(0, L, 8.5, 10.75), wide ? [g] : [], STUCCO, -0.02, 0.14);
    if (wide) F.glaze(g, {frame: 'white', depth: 0.14, lights: Math.max(2, Math.round(g.w / 0.75)), bar: 0.08}, -0.02);
    F.run([[0, 10.65], [0.35, 10.75], [0.35, 10.9], [0, 10.95]], 0, L, STUCCO);
  }
  cap([...bays, [-23.9, -7.6], [-26.7, -17]], 10.9, SLATE);
  // the glass kiosk on the quay
  { const k: P2[] = [[-28.6, -23.85], [-31.7, -23.3], [-31.25, -20.1], [-27.3, -20.4]]; for (let i = 0; i < 4; i++) { const F = new Front(b, k[i], k[(i + 1) % 4]), L = F.len; const h: Hole = {t: L / 2, w: L - 0.3, y0: 0.25, y1: 2.45}; F.wall(rect(0, L, 0, 2.6), i < 3 ? [h] : [], DARK, 0, 0.12); if (i < 3) F.glaze(h, {frame: 'dark', lights: 4, depth: 0.12, bar: 0.07}); F.box(0, L, 2.6, 2.9, 0, 0.12, DARK); } cap(k, 2.88, METAL); }
  const CORN = 16.2;
  body.forEach((p, i) => {
    const F = new Front(b, p, body[(i + 1) % body.length]), L = F.len, hidden = i === 3 || i === 2, canal = i < 2, n = hidden ? 0 : Math.max(L < 2 ? 0 : 1, Math.round(L / 3.4)), hs: Hole[] = [], door: Hole[] = [];
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) * L / n, w = Math.min(1.7, L / n - 0.9); hs.push({t, w, y0: 11.9, y1: 14.2});
      if (!canal) hs.push({t, w, y0: 7.9, y1: 10.5}, k === 0 && i === 7 ? {t, w, y0: 3.6, y1: 6.6} : {t, w, y0: 4.2, y1: 6.6});
      if (!canal && k === 0 && i === 7) door.push(hs[hs.length - 1]);
    }
    const y0 = canal ? 10.8 : 0;
    F.wall(rect(0, L, Math.max(y0, 0), 14.75), hs, WALL, 0, 0.2);
    if (!canal && !hidden) {
      F.box(0, L, 0, 3.4, 0, 0.12, DARK); F.box(0, L, 3.4, 3.6, 0, 0.18, STUCCO);
      const gaps = hs.filter(h => h.y0 < 5).sort((a, c) => a.t - c.t), at: number[] = [0, ...gaps.flatMap(h => [h.t - h.w / 2 - 0.16, h.t + h.w / 2 + 0.16]), L];
      for (let y = 3.95; y < 7; y += 0.72) for (let k = 0; k < at.length; k += 2) if (at[k + 1] - at[k] > 0.15) F.box(at[k], at[k + 1], y, y + 0.34, 0, 0.06, STUCCO);
      F.box(0, L, 7.05, 7.35, 0, 0.14, STUCCO);
    }
    for (const h of hs) {
      F.glaze(h, {frame: 'white', depth: 0.2, lights: 2, transoms: door.includes(h) ? [] : [h.y1 - 0.75], bar: 0.09, glass: door.includes(h) ? 'dark' : 'glass'});
      F.surround(h, STUCCO, 0.2, 0.08); F.box(h.t - h.w / 2 - 0.3, h.t + h.w / 2 + 0.3, h.y1 + 0.2, h.y1 + 0.38, 0, 0.2, STUCCO); F.box(h.t - h.w / 2 - 0.25, h.t + h.w / 2 + 0.25, h.y0 - 0.16, h.y0, 0, 0.16, STUCCO);
    }
    // entablature: frieze, dentils and a deep cornice
    F.box(0, L, 14.75, 15.35, 0, 0.1, STUCCO); if (!hidden) F.dentils(0, L, 15.35, 15.6, 0.42, 0.5, 0.34, STUCCO); F.patch(0, L, 15.35, CORN, 0, STUCCO);
    F.run([[0, 15.6], [0.45, 15.62], [0.62, 15.95], [0.62, CORN], [0, CORN]], 0, L, STUCCO);
  });
  // mansard: the same ring drawn in and up
  const c: P2 = [-22.4, -14.6], inn = body.map(([x, z]) => { const dx = c[0] - x, dz = c[1] - z, d = Math.hypot(dx, dz); return [x + dx / d * 1.5, z + dz / d * 1.5] as P2; });
  body.forEach((p, i) => { const q = body[(i + 1) % body.length], r = inn[(i + 1) % body.length], s = inn[i]; roof(b, [[p[0], CORN, p[1]], [q[0], CORN, q[1]], [r[0], 19.4, r[1]], [s[0], 19.4, s[1]]], SLATE); });
  cap(body, CORN, STUCCO); cap(inn, 19.4, METAL); inn.forEach((p, i) => { const F = new Front(b, p, inn[(i + 1) % inn.length]); F.prism(rect(0, F.len, 19.4, 19.6), -0.1, 0.14, STUCCO); });
  // white dormers with a round head on the canal side and one on the street
  for (const [i, ts] of [[0, [2.4]], [1, [2.2, 5, 7.8]], [7, [1.9]]] as const) {
    const F = new Front(b, body[i], body[(i + 1) % body.length]);
    for (const t of ts) {
      const big = i === 1 && t === 5, w = big ? 1.7 : 1.0, h: Hole = {t, w: w - 0.45, y0: 16.75, y1: big ? 18.2 : 17.7};
      F.prism([[t - w / 2, CORN - 0.05], [t + w / 2, CORN - 0.05], [t + w / 2, h.y1 + 0.25], [t + w / 4, h.y1 + 0.55], [t, h.y1 + 0.65], [t - w / 4, h.y1 + 0.55], [t - w / 2, h.y1 + 0.25]], -1.8, -0.15, STUCCO);
      F.patch(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1, -0.1, 'glass'); F.box(t - 0.03, t + 0.03, h.y0, h.y1, -0.15, -0.05, 'white');
      if (big) for (const s of [-1, 1]) { F.prism(rect(t + s * 1.35 - 0.3, t + s * 1.35 + 0.3, CORN - 0.05, 18.4), -1.4, -0.1, WALL); F.box(t + s * 1.35 - 0.42, t + s * 1.35 + 0.42, 18.4, 18.6, -1.5, 0.05, STUCCO); F.box(t + s * 1.35 - 0.3, t + s * 1.35 + 0.3, 17.2, 17.4, -0.1, -0.03, STUCCO); }
    }
  }
  // the spire on the street corner, over a small brick drum
  const at: P2 = [-21.3, -20], put = (g: T.BufferGeometry, col: Col) => { const n = g.toNonIndexed(); n.deleteAttribute('uv'); b.add(n, col, at[0], 0, at[1]); };
  put(new T.CylinderGeometry(1.35, 1.35, 3, 8).translate(0, 17.6, 0), WALL); put(new T.CylinderGeometry(1.65, 1.5, 0.35, 8).translate(0, 19.1, 0), STUCCO); put(new T.ConeGeometry(1.6, 4.6, 8).translate(0, 21.65, 0), SLATE);
}
