/**
 * Muiderkerk, Linnaeusstraat 35-37: the brick tower and front of the church of 1892 that survived the fire of 1989, and the
 * block of 1997 built around it.
 *
 * The church front: a square tower with a stone porch, a rose window and a toothed band, on it an eight-sided belfry, a lead drum with four
 * clocks, an open lantern and a tall finial; beside it two short walls with stone-crossed arched windows under sloping shoulders. The block:
 * granite below, buff brick above, set-back shopfronts between piers, windows in pairs in teal frames, a red cornice, and a teal glazed top
 * storey under a wide thin roof. Outline and roof heights: BAG and 3DBAG (muiderkerk-footprints.json). Fronts measured on rectified Gemeente
 * Amsterdam panoramas (CC BY 4.0): TMX7316010203-002907_pano_0000_000152 (south), _000162, _000164 and _000167 (Linnaeusstraat),
 * TMX7316010203-002417_pano_0019_000029 (north); tower top and roof storey from recording_2025-06-19_10-17-35_00887.
 *
 * The plan is square on itself: u runs east along the north front from the north-west corner, v south along the Linnaeusstraat.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, round, type Col, type Glazing, type Hole, type P2} from './masonry-front-kit';

type P3 = [number, number, number];
const A = 0.3407, C = Math.cos(A), S = Math.sin(A);
/** Native ground point of a plan point. */
const P = (u: number, v: number): P2 => [-12.932 + C * u + S * v, -16.46 - S * u + C * v];
/** Block: east ends of the two wings, depth, court, eaves. */
const UN = 26.75, US = 27.7, V = 40.3, CU = 16.5, CN = 13.8, CS = 26.9, EAVE = 18.75;
/** Church: tower front, its two sides, middle and face of the short walls beside it, their outer ends. */
const TU = -8.25, TN = 16.8, TS = 23.34, FU = -3.8, WN = 12.0, WS = 28.2, HALF = (TS - TN) / 2, MU = TU + HALF, MV = (TN + TS) / 2;

export function buildMuiderkerk(_w: number, _d: number, b: BuildingTools) {
  const wall = (u0: number, v0: number, u1: number, v1: number) => new Front(b, P(u0, v0), P(u1, v1));
  const p3 = (u: number, v: number, y: number): P3 => { const [x, z] = P(u, v); return [x, y, z]; };
  /** Upright solid on a plan outline, open below when it stands on something. */
  const solid = (pts: P2[], y0: number, y1: number, c: Col) => {
    const g = new T.ExtrudeGeometry(new T.Shape(pts.map(([u, v]) => { const [x, z] = P(u, v); return new T.Vector2(x, -z); })), {depth: y1 - y0, bevelEnabled: false}).rotateX(-Math.PI / 2).translate(0, y0, 0);
    const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); n.computeVertexNormals(); b.add(n, c);
  };
  const box = (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, c: Col) => solid([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], y0, y1, c);
  /** Glass with its frame, closed at the edge so that the two hold together. */
  const glazed = (f: Front, h: Hole, g: Glazing, o = 0) => {
    const z = o - (g.depth ?? 0.24), k = g.bar ?? 0.07, inner: Hole = {...h, w: h.w - 2 * k, y0: h.y0 + k, y1: h.y1 - k, rise: h.rise ? h.rise - (h.rise >= h.w / 2 - 1e-6 ? k : 0) : 0};
    f.glaze(h, g, o); f.rim(outline(inner), z, z + 0.06, g.frame ?? 'dark', true);
  };

  // --- the block of 1997 ----------------------------------------------------------------------------------------------------------------------
  const FLOORS: [number, number][] = [[5.15, 6.9], [8.65, 10.45], [12.2, 14.0], [15.85, 17.65]], GRANITE = 7.9;
  /** Window with a teal frame, a blind box at its head and a red brick sill. */
  const pane = (f: Front, h: Hole, o: number) => { glazed(f, h, {frame: 'green', lights: 1, depth: 0.2, bar: 0.09}, o); f.box(h.t - h.w / 2, h.t + h.w / 2, h.y1 - 0.2, h.y1, o - 0.2, o - 0.04, 'green'); f.box(h.t - h.w / 2 - 0.04, h.t + h.w / 2 + 0.04, h.y0 - 0.09, h.y0, o, o + 0.06, 'red'); };
  /** Shopfront between two granite piers: plinth, teal frame with a door, and a dark fascia. */
  const shop = (f: Front, t: number, o: number, door: number, fascia: boolean) => {
    const w = 2.56, h: Hole = {t, w, y0: 0.35, y1: 4.0};
    glazed(f, h, {frame: 'green', lights: 4, transoms: [3.2], depth: 0.42, bar: 0.08}, o); f.box(t - w / 2, t + w / 2, 3.82, 4.0, o - 0.42, o - 0.1, 'green');
    if (door) { const c = t + (door - 2.5) * w / 4; f.box(c - 0.32, c + 0.32, 0.36, 0.8, o - 0.42, o - 0.3, 'green'); f.box(c - 0.34, c - 0.24, 0.36, 3.2, o - 0.42, o - 0.3, 'green'); f.box(c + 0.24, c + 0.34, 0.36, 3.2, o - 0.42, o - 0.3, 'green'); f.box(c + 0.14, c + 0.18, 1.2, 1.9, o - 0.36, o - 0.22, 'stone'); }
    if (fascia) f.box(t - w / 2 + 0.02, t + w / 2 - 0.02, 3.3, 3.98, o - 0.2, o + 0.12, 'bronze');
  };
  /** A street front of the block. `bays` are the middles of its window pairs, `mid` the red bay with single windows, `zone` the stretch that stands a brick forward. */
  const street = (f: Front, t0: number, t1: number, bays: number[], o: {mid?: number; zone?: P2; solo?: number[]; shops: (number | null)[]; fascia?: number[]}) => {
    const [za, zz] = o.zone ?? [t0, t0];
    const pair = (t: number, k: number): Hole[] => [-0.81, 0.81].map(d => ({t: t + d, w: 1.1, y0: FLOORS[k][0], y1: FLOORS[k][1]})), solo = (t: number, k: number, w = 1.7): Hole => ({t, w, y0: FLOORS[k][0], y1: FLOORS[k][1]});
    const stretch = (a: number, z: number, d: number, mid = false) => {
      const own = bays.filter(t => t > a && t < z), holes: Hole[] = [], shops: Hole[] = [];
      for (const t of own) { const i = bays.indexOf(t); holes.push(...pair(t, 0), ...(mid ? [1, 2].map(k => solo(t, k)) : [1, 2].flatMap(k => pair(t, k))), solo(t, 3)); if (o.shops[i] !== null) shops.push({t, w: 2.56, y0: 0.35, y1: 4.0}); }
      for (const t of (o.solo ?? []).filter(t => t > a && t < z)) for (const k of [0, 1, 2]) holes.push(solo(t, k, 0.95));
      const low = holes.filter(h => h.y0 < GRANITE), high = holes.filter(h => h.y0 > GRANITE), brick: Col = mid ? 'gold' : 'ochre';
      f.face(rect(a, z, GRANITE, EAVE), high.map(h => outline(h)), d, brick); f.face(rect(a, z, 0, GRANITE), [...low, ...shops].map(h => outline(h)), d, 'greyBrick');
      for (const h of high) f.rim(outline(h), d - 0.2, d, brick, true); for (const h of low) f.rim(outline(h), d - 0.2, d, 'greyBrick', true); for (const h of shops) f.rim(outline(h), d - 0.42, d, 'greyBrick', true);
      if (d) for (const t of [a, z]) if (t === za || t === zz) { f.box(t - 0.01, t + 0.01, GRANITE, EAVE, -0.1, d - 0.002, brick); f.box(t - 0.01, t + 0.01, 0, GRANITE, -0.1, d - 0.002, 'greyBrick'); }
      holes.forEach(h => pane(f, h, d));
      for (const t of own) {
        const i = bays.indexOf(t), q = o.shops[i]; if (q !== null) shop(f, t, d, q, !!o.fascia?.includes(i));
        // paler granite between the pier lines, and the grey foot of the piers
        f.box(t - 1.36, t + 1.36, 4.08, 5.02, d, d + 0.05, 'pink'); f.box(t - 0.22, t + 0.22, 5.05, 6.95, d, d + 0.05, 'pink');
      }
      const feet = [a, ...own.flatMap(t => [t - 1.29, t + 1.29]), z]; for (let i = 0; i < feet.length; i += 2) f.box(feet[i], feet[i + 1], 0, 0.95, d, d + 0.06, 'concrete');
      f.box(a, z, GRANITE - 0.92, GRANITE, d, d + 0.05, 'greyBrick');
      // red courses over the second and third floors
      for (const y of [11.45, 14.95]) for (const t of mid || !d ? own : [(a + z) / 2]) { const w = mid || !d ? 1.4 : (z - a) / 2; f.box(t - w, t + w, y, y + 0.13, d, d + 0.05, 'red'); }
      if (!mid) f.run([[d, 18.3], [d + 0.12, 18.3], [d + 0.16, 18.55], [d + 0.3, 18.8], [d + 0.34, 19.05], [d, 19.05]], a, z, 'red'); else f.box(a, z, 18.62, 18.8, d, d + 0.08, 'copper');
      f.prism(rect(a, z, 18.74, 19.02), -0.15, d + 0.02, mid ? 'gold' : 'red');
    };
    const m = o.mid === undefined ? null : bays[o.mid], cuts: [number, number, number, boolean][] = m === null ? [[t0, za, 0, false], [za, zz, 0.12, false], [zz, t1, 0, false]] : [[t0, za, 0, false], [za, m - 2.05, 0.12, false], [m - 2.05, m + 2.05, 0.12, true], [m + 2.05, zz, 0.12, false], [zz, t1, 0, false]];
    for (const [a, z, d, mid] of cuts) if (z - a > 0.05) stretch(a, z, d, mid);
  };
  const run = (c: number, p: number) => Array.from({length: 7}, (_, i) => c + (i - 3) * p);
  const south = wall(0, V, US, V), north = wall(UN, 0, 0, 0), westN = wall(0, 0, 0, 13), westS = wall(0, 27.2, 0, V);
  street(south, 0, 25.8, run(13, 3.5), {mid: 3, zone: [4.25, 21.75], shops: [2, 2, 3, 2, 3, 2, 2]});
  street(north, 0.55, UN, run(14, 3.52), {mid: 3, zone: [5.22, 22.78], shops: [null, 0, 3, 2, 3, 2, 3], fascia: [2, 3, 4, 5, 6]});
  street(westN, 0, 13, [2.6, 6.2, 9.8], {zone: [4.4, 11.6], solo: [12.38], shops: [2, 3, 2], fascia: [0, 1, 2]});
  street(westS, 0, V - 27.2, [3.95, 7.55, 11.15], {zone: [2.15, 9.35], solo: [0.95], shops: [2, 3, 2]});
  {
    // garage door in the first north bay, brown brick strips at both east ends
    const g: Hole = {t: 14 - 3 * 3.52, w: 2.56, y0: 0.1, y1: 4.0}, f = north; f.box(g.t - 1.28, g.t + 1.28, 0.1, 3.95, 0, 0.06, 'green'); for (const d of [-0.86, 0, 0.86]) f.box(g.t + d - 0.4, g.t + d + 0.4, 0.3, 3.1, 0.06, 0.1, 'green'); f.box(g.t - 1.36, g.t + 1.36, 3.95, 4.1, 0, 0.1, 'greyBrick');
    f.patch(0, 0.55, 0, 18.4, 0, 'gold'); f.box(0, 0.55, 18.4, EAVE + 0.02, -0.3, 0.05, 'stone');
    const s = south, d: Hole = {t: 26.55, w: 0.95, y0: 0.1, y1: 2.9}; s.face(rect(25.8, US, 0, 18.4), [outline(d)], 0, 'gold'); s.rim(outline(d), -0.2, 0, 'gold', true); s.patch(d.t - 0.48, d.t + 0.48, 0.1, 2.9, -0.2, 'bronze'); s.box(25.8, US, 18.4, EAVE + 0.02, -0.3, 0.05, 'stone');
  }
  // court and party walls: plain brick, windows on the court
  const court = (f: Front, y0: number, y1: number, n: number) => {
    const h: Hole[] = []; for (let i = 0; i < n; i++) for (const [a, z] of FLOORS) if (a > y0 + 0.5 && z < y1 - 0.4) h.push({t: (i + 0.5) * f.len / n, w: 1.5, y0: a, y1: z});
    f.wall(rect(0, f.len, y0, y1), h, 'ochre', 0, 0.2); h.forEach(q => pane(f, q, 0)); f.box(0, f.len, y1 - 0.3, y1 - 0.04, 0, 0.1, 'red');
  };
  const LOW = 15.05, L0 = 10.4, L1 = 30.2, LU = 21.6;
  court(wall(CU, CS, CU, CN), 8.0, EAVE, 4); court(wall(CU, CN, LU, CN), 8.0, EAVE, 1); court(wall(LU, CN, UN, CN), 8.0, LOW, 1); court(wall(LU, CS, CU, CS), 8.0, EAVE, 1); court(wall(UN, CS, LU, CS), 8.0, LOW, 1);
  court(wall(LU, CN, LU, L0), LOW, EAVE, 1); court(wall(LU, L1, LU, CS), LOW, EAVE, 1); court(wall(UN, L0, LU, L0), LOW, EAVE, 1); court(wall(LU, L1, UN, L1), LOW, EAVE, 1);
  for (const [v1, v0, u, y] of [[L0, 0, UN, EAVE], [CN, L0, UN, LOW], [CS, CN, UN, 8.05], [L1, CS, UN, LOW], [V, L1, US, EAVE]] as const) wall(u, v1, u, v0).patch(0, v1 - v0, 0, y, 0, 'gold');
  wall(US, L1, UN, L1).patch(0, US - UN, 0, EAVE, 0, 'gold');
  wall(0, 13, 0, 27.2).patch(0, 14.2, 0, EAVE, 0, 'gold');
  const flat = (r: P2[], y: number, c: Col = 'slate') => { const g = new T.ShapeGeometry(new T.Shape(r.map(([u, v]) => { const [x, z] = P(u, v); return new T.Vector2(x, -z); }))).rotateX(-Math.PI / 2).translate(0, y, 0), n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); b.add(n, c); };
  flat([[0, V], [US, V], [US, L1], [LU, L1], [LU, CS], [CU, CS], [CU, CN], [LU, CN], [LU, L0], [UN, L0], [UN, 0], [0, 0]], EAVE); flat([[LU, CN], [UN, CN], [UN, L0], [LU, L0]], LOW); flat([[LU, L1], [UN, L1], [UN, CS], [LU, CS]], LOW); flat([[CU, CS], [UN, CS], [UN, CN], [CU, CN]], 8.05);

  // --- glazed roof storey ------------------------------------------------------------------------------------------------------------------------
  const RT = 22.25, RB = 21.95;
  /** Teal wall of glass between posts. */
  const glass = (f: Front, n: number) => {
    const w = f.len / n, h = Array.from({length: n}, (_, i): Hole => ({t: (i + 0.5) * w, w: w - 0.36, y0: EAVE + 0.35, y1: RB - 0.42}));
    f.wall(rect(0, f.len, EAVE - 0.05, RB), h, 'copper', 0, 0.16); h.forEach(q => glazed(f, q, {frame: 'green', lights: 1, transoms: [q.y1 - 0.5], depth: 0.16, bar: 0.07}));
  };
  const n = (l: number) => Math.max(1, Math.round(l / 1.75)), g = (u0: number, v0: number, u1: number, v1: number) => glass(wall(u0, v0, u1, v1), n(Math.hypot(u1 - u0, v1 - v0)));
  const Wu = 2.6, Nv = 3.0, Sv = V - 3.0, Eu = 23.6;
  // set-back walls, broken by the boxes that come forward over the red bays and on the Linnaeusstraat
  const N0 = UN - 14 - 2.5, N1 = N0 + 5, S0 = 13 - 2.5, S1 = S0 + 5, BN: P2 = [5.6, 10.3], BS: P2 = [30.7, 35.4], F = 0.45;
  g(Eu, Nv, N1, Nv); g(N0, Nv, Wu, Nv); g(Wu, Sv, S0, Sv); g(S1, Sv, Eu, Sv); g(Wu, Nv, Wu, BN[0]); g(Wu, BN[1], Wu, BS[0]); g(Wu, BS[1], Wu, Sv);
  for (const [v0, v1] of [BN, BS]) { g(F, v0, F, v1); g(Wu, v0, F, v0); g(F, v1, Wu, v1); }
  for (const [u0, u1, s] of [[N0, N1, 0], [S0, S1, 1]] as const) {
    const v = s ? V - F : F, w = s ? Sv : Nv; g(s ? u0 : u1, v, s ? u1 : u0, v); g(s ? u1 : u0, s ? v : w, s ? u1 : u0, s ? w : v); g(s ? u0 : u1, s ? w : v, s ? u0 : u1, s ? v : w);
    // low copper gable over the box
    const e = 0.35, y = RT - 0.02, m = (u0 + u1) / 2, q = s ? V - F + 0.35 : F - 0.35, z = s ? Sv - 3 : Nv + 3, f = s ? wall(u0 - e, q, u1 + e, q) : wall(u1 + e, q, u0 - e, q);
    f.face([[0, y - 0.05], [f.len, y - 0.05], [f.len / 2, y + 0.95]], [], 0, 'copper'); for (const [a, c] of [[u0 - e, m], [m, u1 + e]]) roof(b, [p3(a, q, a === m ? y + 1.0 : y), p3(c, q, c === m ? y + 1.0 : y), p3(c, z, c === m ? y + 1.0 : y), p3(a, z, a === m ? y + 1.0 : y)], 'copper');
  }
  wall(Eu, 10.4, Eu, Nv).patch(0, 7.4, EAVE, RB, 0, 'copper'); wall(Eu, Sv, Eu, L1).patch(0, Sv - L1, EAVE, RB, 0, 'copper');
  wall(CU - 0.6, L1, CU - 0.6, 10.4).patch(0, L1 - 10.4, EAVE, RB, 0, 'copper'); wall(CU - 0.6, 10.4, Eu, 10.4).patch(0, Eu - CU + 0.6, EAVE, RB, 0, 'copper'); wall(Eu, L1, CU - 0.6, L1).patch(0, Eu - CU + 0.6, EAVE, RB, 0, 'copper');
  // thin roof with a deep oversail, pale underneath, on teal brackets
  const o = 1.35, c0 = 0.35, plan: P2[] = [[S1 + c0, Sv + o], [Eu + o, Sv + o], [Eu + o, L1 - 0.3], [CU - 0.3, L1 - 0.3], [CU - 0.3, 10.7], [Eu + o, 10.7], [Eu + o, Nv - o], [N1 + c0, Nv - o], [N1 + c0, F - c0], [N0 - c0, F - c0], [N0 - c0, Nv - o], [Wu - o, Nv - o], [Wu - o, BN[0] - c0], [F - c0, BN[0] - c0], [F - c0, BN[1] + c0], [Wu - o, BN[1] + c0], [Wu - o, BS[0] - c0], [F - c0, BS[0] - c0], [F - c0, BS[1] + c0], [Wu - o, BS[1] + c0], [Wu - o, Sv + o], [S0 - c0, Sv + o], [S0 - c0, V - F + c0], [S1 + c0, V - F + c0]];
  solid(plan, RB, RT, 'copper'); solid(plan.map(([u, v]) => [u + (u > 12 ? -0.08 : 0.08), v + (v > 20 ? -0.08 : 0.08)] as P2), RB - 0.07, RB + 0.02, 'stone');
  flat([...plan].reverse(), RT + 0.06);
  const arm = (u: number, v: number, du: number, dv: number) => { const f = wall(u, v, u + du, v + dv); f.prism([[0, RB - 0.5], [0.15, RB - 0.5], [f.len, RB - 0.2], [f.len, RB - 0.05], [0, RB - 0.05]], -0.07, 0.07, 'copper'); };
  for (const u of [3.4, 5.2, 7.0, 8.8, 17.6, 19.4, 21.2, 23.0]) { if (u < N0 - 0.5 || u > N1 + 0.5) arm(u, Nv, 0, -1.2); if (u < S0 - 0.5 || u > S1 + 0.5) arm(u, Sv, 0, 1.2); }
  for (const v of [3.6, 11.6, 29.4, 36.6]) arm(Wu, v, -1.2, 0);
  box(7.7, 14.8, 9.1, 30.8, RT - 0.1, 23.75, 'stone');

  // --- the church front ----------------------------------------------------------------------------------------------------------------------------
  const tw = wall(TU, TN, TU, TS), ts = wall(TU, TS, TU + 2 * HALF, TS), tn = wall(TU + 2 * HALF, TN, TU, TN), te = wall(TU + 2 * HALF, TS, TU + 2 * HALF, TN), L = tw.len, c = L / 2, back = FU - TU;
  const circle = (t: number, y: number, r: number, k = 20): P2[] => Array.from({length: k}, (_, i) => [t + r * Math.cos(i * 2 * Math.PI / k), y + r * Math.sin(i * 2 * Math.PI / k)] as P2);
  /** Rose window: stone ring, eight round petals and a hub in front of the glass. */
  const rose = (f: Front, t: number, y: number, d: number) => {
    const r = 0.95; f.rim(circle(t, y, r), d - 0.3, d, 'stone', true); f.face(circle(t, y, r), [], d - 0.3, 'glass'); f.slab(circle(t, y, r + 0.16), d, d + 0.06, 'stone', [circle(t, y, r)]);
    f.face(circle(t, y, r), Array.from({length: 8}, (_, i) => { const a = (i + 0.5) * Math.PI / 4; return circle(t + 0.62 * Math.cos(a), y + 0.62 * Math.sin(a), 0.2, 8); }), d - 0.2, 'stone'); f.slab(circle(t, y, 0.16, 8), d - 0.2, d - 0.14, 'glass');
    for (const [du, dv] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) f.box(t + du * 1.16 - 0.12, t + du * 1.16 + 0.12, y + dv * 1.16 - 0.12, y + dv * 1.16 + 0.12, d, d + 0.1, 'stone');
    return circle(t, y, r);
  };
  /** One side of the shaft above y0: a field set back between corner piers under a hanging arch frieze, two cornices and the panelled band. */
  const shaft = (f: Front, y0: number, holes: Hole[], extra: P2[][], attic: 'panels' | 'window', field = true) => {
    const w = f.len, d = 0.14, a = 0.62, pitch = (w - 2 * a) / 5, y = 18.75, r = pitch * 0.38;
    // lower edge of the frieze: five round notches between small brackets
    const edge: P2[] = [[a, y]]; for (let i = 0; i < 5; i++) { const m = a + (i + 0.5) * pitch; for (let k = 0; k <= 6; k++) edge.push([m - r * Math.cos(k * Math.PI / 6), y + r * Math.sin(k * Math.PI / 6)]); } edge.push([w - a, y]);
    if (field) {
      const F: P2[] = [[a, y0], [w - a, y0], ...[...edge].reverse()];
      f.face([[a, y0], [w - a, y0], [w - a, y + r + 0.05], [a, y + r + 0.05]], [...holes.map(h => outline(h)), ...extra], -d, 'brick'); f.rim(F, -d, 0, 'brick', true, (p, q) => p[1] === y0 && q[1] === y0);
      f.patch(0, a, y0, y, 0, 'brick'); f.patch(w - a, w, y0, y, 0, 'brick'); f.face([[0, y], ...edge, [w, y], [w, 21.5], [0, 21.5]], [], 0, 'brick');
      for (let i = 1; i < 5; i++) f.box(a + i * pitch - 0.1, a + i * pitch + 0.1, y - 0.2, y + 0.04, -d, 0.05, 'stone');
    } else f.patch(0, w, y0, 21.5, 0, 'brick');
    f.box(0, w, 20.25, 20.42, 0, 0.09, 'brick'); f.box(-0.1, w + 0.1, 21.1, 21.28, 0, 0.12, 'brick'); f.run([[0, 21.28], [0.16, 21.28], [0.26, 21.42], [0.26, 21.52], [0, 21.7]], -0.2, w + 0.2, 'stone');
    const g: Hole = {t: w / 2, w: 1.9, y0: 22.1, y1: 24.05}; f.face(rect(0, w, 21.5, 24.72), attic === 'window' ? [outline(g)] : [], 0, 'brick');
    if (attic === 'window') { f.rim(outline(g), -0.2, 0, 'brick', true); glazed(f, g, {frame: 'white', lights: 1, depth: 0.2, bar: 0.07}); }
    for (const [t, q] of [[w * 0.2, 0.62], [w / 2, 1.0], [w * 0.8, 0.62]]) { if (attic === 'window' && t === w / 2) continue; const e = t === w / 2 ? 0.55 : 0.28; f.slab(rect(t - q, t + q, 22.0, 24.1), 0, 0.07, 'brick', [rect(t - q + 0.14, t + q - 0.14, 22.14, 23.96)]); f.box(t - e, t + e, 22.85, 23.25, 0, 0.09, 'stone'); f.box(t - 0.16, t + 0.16, 22.72, 23.38, 0, 0.12, 'stone'); }
    f.run([[0, 24.45], [0.12, 24.45], [0.2, 24.6], [0.2, 24.75], [0, 24.75]], -0.18, w + 0.18, 'stone');
  };
  // the front of the tower
  {
    const f = tw, portal = {...round(c, 2.3, 0.1, 6.05)}, win: Hole = {t: c, w: 1.9, y0: 10.1, y1: 12.65}, D = 0.55, holes = [portal, win]; shaft(f, 0, holes, [circle(c, 16.55, 0.95)], 'panels'); rose(f, c, 16.55, -0.14);
    // window with its stone cross and hood
    f.rim(outline(win), -0.36, -0.14, 'stone', true); glazed(f, win, {frame: 'white', lights: 2, transoms: [10.75, 11.5, 12.05], depth: 0.2, bar: 0.07}, -0.14); f.box(c - 0.09, c + 0.09, 10.1, 12.65, -0.34, -0.1, 'stone'); f.box(c - 0.95, c + 0.95, 11.42, 11.58, -0.34, -0.1, 'stone');
    f.box(c - 1.3, c + 1.3, 9.95, 10.1, -0.14, 0.12, 'stone'); for (const s of [-1, 1]) { f.box(c + s * 1.08 - 0.12, c + s * 1.08 + 0.12, 10.1, 12.75, -0.14, 0.0, 'brick'); f.box(c + s * 1.08 - 0.14, c + s * 1.08 + 0.14, 11.7, 12.0, -0.14, 0.06, 'stone'); f.box(c + s * 1.08 - 0.14, c + s * 1.08 + 0.14, 12.6, 12.85, -0.14, 0.12, 'stone'); }
    f.box(c - 1.5, c + 1.5, 12.85, 13.1, -0.14, 0.24, 'stone'); f.slab([[c - 0.95, 13.1], [c + 0.95, 13.1], [c + 0.55, 13.5], [c, 13.65], [c - 0.55, 13.5]], -0.14, 0.12, 'stone');
    // stone porch: arch between columns on high plinths, entablature and pediment
    const face = rect(c - 2.55, c + 2.55, 0, 7.0), ring = outline({...portal}); f.face(face, [ring], D, 'stone'); f.rim(face, 0, D, 'stone'); f.rim(ring, 0, D, 'stone', true, (p, q) => p[1] === 0.1 && q[1] === 0.1); f.rim(ring, -0.55, 0.01, 'stone', true, (p, q) => p[1] === 0.1 && q[1] === 0.1);
    f.hood(portal, 'stone', 0.34, 0.07, 0.06, D); f.box(c - 0.26, c + 0.26, 6.05, 6.95, D, D + 0.3, 'stone');
    for (const y of [2.9, 3.7, 4.5, 5.3, 6.1]) for (const s of [-1, 1]) f.box(Math.min(c + s * 2.55, c + s * 2.42), Math.max(c + s * 2.55, c + s * 2.42), y, y + 0.06, D, D + 0.05, 'concrete');
    for (const s of [-1, 1]) {
      const t = c + s * 1.98, m = D + 0.36; f.prism(rect(t - 0.52, t + 0.52, 0, 0.75), D - 0.02, D + 0.95, 'concrete'); f.prism(rect(t - 0.42, t + 0.42, 0.75, 1.95), D - 0.02, D + 0.82, 'concrete'); f.prism(rect(t - 0.5, t + 0.5, 1.95, 2.12), D - 0.02, D + 0.9, 'stone'); f.box(t - 0.26, t + 0.26, 1.0, 1.7, D + 0.82, D + 0.88, 'stone');
      f.column(t, m, 2.12, 6.5, 0.29, 'stone', 14); f.column(t, m, 2.12, 2.34, 0.38, 'stone', 14); f.column(t, m, 4.0, 4.12, 0.33, 'stone', 14); f.prism(rect(t - 0.4, t + 0.4, 6.86, 7.02), D - 0.02, m + 0.4, 'stone'); f.prism([[t - 0.29, 6.42], [t + 0.29, 6.42], [t + 0.38, 6.86], [t - 0.38, 6.86]], D - 0.02, m + 0.36, 'stone');
      for (const q of [-0.36, 0.36]) f.disc(t + q, 6.66, 0.16, m + 0.4, 'stone', 10);
    }
    f.prism(rect(c - 2.6, c + 2.6, 7.0, 7.62), -0.02, D + 0.62, 'stone'); for (const s of [-1, 1]) f.box(c + s * 1.98 - 0.2, c + s * 1.98 + 0.2, 7.1, 7.62, D + 0.62, D + 0.72, 'stone');
    f.prism(rect(c - 2.95, c + 2.95, 7.62, 7.88), -0.02, D + 0.95, 'stone'); f.prism([[c - 2.7, 7.88], [c + 2.7, 7.88], [c, 9.2]], -0.02, D + 0.6, 'stone');
    for (const s of [-1, 1]) { const r: P2[] = [[c + s * 2.98, 7.88], [c, 9.3], [c, 9.55], [c + s * 2.98, 8.12]]; f.prism(s < 0 ? r : [...r].reverse(), -0.02, D + 0.95, 'stone'); }
    f.disc(c, 8.4, 0.34, D + 0.66, 'concrete', 14); f.disc(c, 8.4, 0.24, D + 0.72, 'stone', 14); for (const s of [-1, 1]) { const r: P2[] = [[c + s * 0.42, 8.08], [c + s * 1.75, 8.02], [c + s * 0.5, 8.62]]; f.face(s > 0 ? r : [...r].reverse(), [], D + 0.65, 'concrete'); }
    // open white doors, glass doors and the fanlight behind them
    const z = -0.42; f.face(outline({...portal, y0: 4.9}), [], z, 'dark'); for (let k = 0; k <= 6; k++) { const a = k * Math.PI / 6; f.face([[c + 0.2 * Math.cos(a) + 0.03 * Math.sin(a), 4.92 + 0.2 * Math.sin(a) - 0.03 * Math.cos(a)], [c + 1.1 * Math.cos(a) + 0.03 * Math.sin(a), 4.92 + 1.1 * Math.sin(a) - 0.03 * Math.cos(a)], [c + 1.1 * Math.cos(a) - 0.03 * Math.sin(a), 4.92 + 1.1 * Math.sin(a) + 0.03 * Math.cos(a)], [c + 0.2 * Math.cos(a) - 0.03 * Math.sin(a), 4.92 + 0.2 * Math.sin(a) + 0.03 * Math.cos(a)]], [], z + 0.06, 'stone'); }
    glazed(f, {t: c, w: 2.3, y0: 0.1, y1: 4.9}, {frame: 'white', lights: 2, transoms: [0.55, 3.1], depth: 0.42, bar: 0.13}); f.box(c - 1.15, c + 1.15, 4.8, 4.98, z, z + 0.16, 'white');
    for (const s of [-1, 1]) f.box(Math.min(c + s * 1.14, c + s * 1.06), Math.max(c + s * 1.14, c + s * 1.06), 0.12, 4.75, -0.25, D + 0.35, 'white');
    f.box(c - 1.15, c + 1.15, 0, 0.1, -0.5, D + 0.5, 'concrete');
    for (const [a, q] of [[0, c - 2.5], [c + 2.5, L]]) { f.box(a, q, 0, 0.9, 0, 0.16, 'concrete'); f.box(a, q, 1.85, 2.05, 0, 0.12, 'concrete'); }
  }
  // its sides: slit windows low down, a rose above, the free part to the ground
  for (const [f, s] of [[ts, 1], [tn, -1]] as const) {
    const t = (d: number) => s > 0 ? d : f.len - d, slit = (d: number, w: number, y0: number, y1: number): Hole => ({t: t(d), w, y0, y1}), low = [slit(1.55, 0.42, 4.2, 6.2), slit(2.75, 0.42, 6.0, 7.9)], tall = slit(1.9, 0.75, 11.3, 14.6), a = Math.min(t(0), t(back)), z = Math.max(t(0), t(back));
    f.face(rect(a, z, 0, 8.6), low.map(h => outline(h)), 0, 'brick'); for (const h of low) { f.rim(outline(h), -0.2, 0, 'brick', true); glazed(f, h, {lights: 1, depth: 0.2, bar: 0.05}); f.box(h.t - 0.32, h.t + 0.32, h.y0 - 0.12, h.y0, 0, 0.1, 'stone'); f.box(h.t - 0.3, h.t + 0.3, h.y1, h.y1 + 0.14, 0, 0.06, 'stone'); }
    f.box(a, z, 0, 0.9, 0, 0.16, 'concrete'); f.box(a, z, 1.85, 2.05, 0, 0.12, 'concrete'); f.box(a, z, 8.5, 8.7, 0, 0.1, 'stone');
    const rs = circle(c, 16.55, 0.95); shaft(f, 8.6, [tall], [rs], 'window'); rose(f, c, 16.55, -0.14); f.rim(outline(tall), -0.34, -0.14, 'stone', true); glazed(f, tall, {frame: 'stone', lights: 1, transoms: [12.4, 13.5], depth: 0.2, bar: 0.07}, -0.14); f.box(tall.t - 0.55, tall.t + 0.55, 14.6, 14.82, -0.14, 0.06, 'stone'); f.box(tall.t - 0.5, tall.t + 0.5, 11.15, 11.3, -0.14, 0.06, 'stone');
  }
  shaft(te, EAVE - 0.1, [], [], 'panels', false);

  // the walls beside the tower: arched window with a stone cross, corner pier with a capital, sloping shoulder
  for (const s of [-1, 1]) {
    const end = s < 0 ? WN : WS, base = s < 0 ? TN : TS, f = s < 0 ? wall(FU, end, FU, base) : wall(FU, base, FU, end), w = f.len, t = (d: number) => s > 0 ? d : w - d, span = (p: number, q: number): P2 => [Math.min(t(p), t(q)), Math.max(t(p), t(q))], flip = (r: P2[]) => { const q = r.map(([d, y]) => [t(d), y] as P2); return s > 0 ? q : q.reverse(); };
    const h = round(t(1.95), 2.3, 4.95, 11.6), hi = 19.6, lo = 15.5, k = 3.05;
    f.face(flip([[0, 0], [w, 0], [w, lo], [k, lo], [0, hi]]), [outline(h)], 0, 'brick'); f.rim(outline(h), -0.32, 0, 'stone', true);
    glazed(f, h, {frame: 'stone', lights: 2, transoms: [5.85, 6.75, 8.6, 9.4], depth: 0.32, bar: 0.09}); f.box(h.t - 0.1, h.t + 0.1, 4.95, 10.4, -0.3, -0.06, 'stone'); f.box(h.t - 1.4, h.t + 1.4, 7.6, 7.8, -0.3, 0.06, 'stone'); f.box(h.t - 1.4, h.t + 1.4, 10.3, 10.55, -0.3, 0.14, 'stone'); f.box(h.t - 1.4, h.t + 1.4, 4.78, 4.95, 0, 0.14, 'stone');
    for (const q of [-0.55, 0.55]) f.slab(circle(h.t + q, 10.98, 0.44, 12), -0.3, -0.14, 'stone', [circle(h.t + q, 10.98, 0.34, 12)]); f.hood(h, 'red', 0.24, 0.06); f.keystone(h, 'stone', 0.34, -0.02, 0.6, 0.18); for (const q of [-1.3, 1.3]) f.box(h.t + q - 0.14, h.t + q + 0.14, 9.75, 10.3, 0, 0.12, 'stone');
    const [p0, p1] = span(w - 0.75, w); f.box(p0, p1, 0, 13.7, 0, 0.16, 'brick'); f.box(p0 - 0.05, p1, 12.75, 12.95, 0, 0.22, 'stone'); f.prism([[p0, 13.7], [p1, 13.7], [p1 + 0.16, 14.15], [p1 + 0.16, 14.4], [p0 - 0.16, 14.4], [p0 - 0.16, 14.15]], -0.6, 0.42, 'stone'); f.prism(rect(p0, p1, 14.4, lo), -0.6, 0.16, 'brick');
    for (const y of [12.75, 14.2]) { const [a, z] = span(0, w - 0.75); f.box(a, z, y, y + 0.16, 0, 0.08, 'stone'); } { const [a, z] = span(0, w); f.box(a, z, 0, 0.9, 0, 0.2, 'concrete'); f.box(a, z, 1.85, 2.05, 0, 0.2, 'concrete'); }
    for (const r of [[[0, hi], [k, lo], [k, lo + 0.22], [0, hi + 0.25]], [[k, lo], [w + 0.1, lo], [w + 0.1, lo + 0.2], [k, lo + 0.22]]] as P2[][]) f.prism(flip([...r]).length ? flip(s > 0 ? r : r) : r, -0.45, 0.2, 'stone');
    // outer side, back of the shoulder and the roof behind it
    const g = s < 0 ? wall(0, end + 0.6, FU, end + 0.6) : wall(FU, end - 0.6, 0, end - 0.6); g.patch(0, g.len, 0, lo, 0, 'brick'); g.box(0, g.len, lo - 0.3, lo + 0.1, 0, 0.12, 'stone'); g.box(0, g.len, 0, 0.9, 0, 0.12, 'concrete');
    const e = s < 0 ? wall(FU + 1.0, end, FU, end) : wall(FU, end, FU + 1.0, end); e.patch(0, 1.0, 0, lo, 0, 'brick'); const i = s < 0 ? wall(FU + 1, end + 0.6, FU + 1, end) : wall(FU + 1, end, FU + 1, end - 0.6); i.patch(0, 0.6, 0, lo, 0, 'brick'); flat(s < 0 ? [[FU, end + 0.6], [FU + 1, end + 0.6], [FU + 1, end], [FU, end]] : [[FU, end], [FU + 1, end], [FU + 1, end - 0.6], [FU, end - 0.6]], lo + 0.05, 'stone');
    const y = (d: number) => d > k ? lo - 0.05 : hi - 0.05 - (hi - lo) * d / k, v = (d: number) => base + s * d, m = w - 0.6; for (const [p, q] of [[0, k], [k, m]]) roof(b, [p3(FU - 0.02, v(p), y(p)), p3(0, v(p), y(p)), p3(0, v(q), y(q)), p3(FU - 0.02, v(q), y(q))], 'blue');
  }
  // glazed white stair shaft between the tower and the block
  {
    const u0 = TU + 2 * HALF, u1 = 1.1, v0 = 18.2, v1 = 22.4, side = (f: Front, k: number) => { const y0 = 18.6, y1 = 26.0, h = Array.from({length: 2 * k}, (_, i): Hole => ({t: (i % k + 0.5) * f.len / k, w: f.len / k - 0.24, y0: 21.4 + Math.floor(i / k) * 2.3, y1: 23.3 + Math.floor(i / k) * 2.3})); f.wall(rect(0, f.len, y0, y1), h, 'sandstone', 0, 0.12); h.forEach(q => glazed(f, q, {frame: 'white', lights: 1, depth: 0.12, bar: 0.05})); };
    side(wall(u0 + 0.05, v1, u1, v1), 2); side(wall(u1, v0, u0 + 0.05, v0), 2); wall(u1, v1, u1, v0).patch(0, v1 - v0, RT - 0.1, 26, 0, 'sandstone'); wall(u0 + 0.05, v0, u0 + 0.05, v1).patch(0, v1 - v0, 18.6, 26, 0, 'stone'); box(u0 + 0.02, u1 + 0.08, v0 - 0.08, v1 + 0.08, 26, 26.2, 'stone');
  }

  // --- belfry, clocks, lantern ----------------------------------------------------------------------------------------------------------------------
  const K = Math.cos(Math.PI / 8), corner = (r: number, k: number): P2 => { const a = Math.PI / 8 + k * Math.PI / 4; return [MU + r / K * Math.cos(a), MV + r / K * Math.sin(a)]; };
  /** Eight-sided ring from half width r0 at y0 to r1 at y1. */
  const tier = (r0: number, y0: number, r1: number, y1: number, col: Col) => { for (let k = 0; k < 8; k++) { const [p, q] = [corner(r0, k), corner(r0, k + 1)], [s, t] = [corner(r1, k), corner(r1, k + 1)], f = new T.BufferGeometry(); f.setAttribute('position', new T.Float32BufferAttribute([p3(...q, y0), p3(...p, y0), p3(...s, y1), p3(...q, y0), p3(...s, y1), p3(...t, y1)].flat(), 3)); f.computeVertexNormals(); b.add(f, col); } };
  const disc8 = (r: number, y: number, col: Col, up = true) => { const pts = Array.from({length: 8}, (_, k) => corner(r, k)); if (up) flat([...pts].reverse(), y, col); else solid(pts, y, y + 0.02, col); };
  const side8 = (r: number, k: number) => wall(...corner(r, k + 1), ...corner(r, k));
  // sloping stone from the square to the eight sides
  {
    const h = HALF + 0.02, y0 = 24.72, y1 = 26.75, r = 2.66, sq: P2[] = [[MU + h, MV + h], [MU - h, MV + h], [MU - h, MV - h], [MU + h, MV - h]];
    for (let i = 0; i < 4; i++) { const p = sq[i], q = sq[(i + 1) % 4], k = 2 * i + 1; roof(b, [p3(...p, y0), p3(...q, y0), p3(...corner(r, k + 1), y1), p3(...corner(r, k), y1)], 'brick'); roof(b, [p3(...p, y0), p3(...corner(r, k), y1), p3(...corner(r, k - 1), y1)], 'stone'); }
  }
  for (let k = 0; k < 8; k++) {
    const f = side8(2.66, k), w = f.len, h: Hole = round(w / 2, 1.05, 27.2, 30.75); f.wall(rect(0, w, 25.4, 32.3), [h], 'brick', 0, 0.3);
    f.face(outline(h), [], -0.3, 'dark'); for (let i = 0; i < 7; i++) f.prism([[h.t - 0.52, 27.3 + i * 0.41], [h.t + 0.52, 27.3 + i * 0.41], [h.t + 0.52, 27.42 + i * 0.41], [h.t - 0.52, 27.42 + i * 0.41]], -0.28, -0.04, 'concrete');
    f.box(h.t - 0.53, h.t + 0.53, 30.12, 30.24, -0.3, -0.02, 'stone'); f.hood(h, 'red', 0.24, 0.05); f.keystone(h, 'stone', 0.26, -0.02, 0.36, 0.12); for (const s of [-1, 1]) f.box(h.t + s * 0.72 - 0.19, h.t + s * 0.72 + 0.19, 30.0, 30.3, 0, 0.09, 'stone'); f.box(h.t - 0.7, h.t + 0.7, 27.05, 27.2, 0, 0.12, 'stone');
    f.box(0, w, 31.4, 31.55, 0, 0.08, 'stone'); for (const d of [-0.42, 0.42]) f.box(w / 2 + d - 0.17, w / 2 + d + 0.17, 31.72, 32.02, 0, 0.08, 'stone');
  }
  tier(2.67, 32.28, 3.02, 32.55, 'blue'); tier(3.02, 32.55, 3.18, 33.0, 'blue'); tier(3.18, 33.0, 2.0, 33.35, 'blue');
  tier(2.0, 33.2, 1.45, 34.9, 'blue'); tier(1.45, 34.9, 1.42, 35.4, 'blue'); tier(1.42, 35.4, 2.0, 35.95, 'blue'); tier(2.0, 35.95, 2.06, 36.45, 'blue'); tier(2.06, 36.45, 1.3, 36.6, 'blue');
  for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    // clock housing with its dial on every second side
    const r = 2.4, e = 0.95, at = (o0: number, q: number): P2 => [MU + du * o0 - dv * q, MV + dv * o0 + du * q], f = wall(...at(r, e), ...at(r, -e)), t = f.len / 2;
    f.prism([[0, 33.1], [2 * e, 33.1], [2 * e, 34.75], [t, 35.25], [0, 34.75]], -1.2, 0, 'blue'); f.disc(t, 34.0, 0.82, 0.06, 'bronze', 24); f.slab(circle(t, 34.0, 0.88, 24), 0, 0.11, 'stone', [circle(t, 34.0, 0.79, 24)]);
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, [x, y] = [Math.sin(a), Math.cos(a)], q = (o0: number, w: number): P2 => [t + x * o0 + y * w, 34.0 + y * o0 - x * w]; f.slab([q(0.56, 0.04), q(0.56, -0.04), q(0.72, -0.06), q(0.72, 0.06)].reverse(), 0.06, 0.12, 'sandstone'); }
    for (const [a, l, w] of [[-0.9, 0.42, 0.045], [0.75, 0.62, 0.03]]) { const [x, y] = [Math.sin(a), Math.cos(a)], q = (o0: number, k: number): P2 => [t + x * o0 + y * k, 34.0 + y * o0 - x * k]; f.slab([q(-0.12, w), q(-0.12, -w), q(l, -w), q(l, w)].reverse(), 0.06, 0.18, 'sandstone'); }
  }
  // balustrade, open arches on columns, bell roof and finial
  for (let k = 0; k < 8; k++) {
    const f = side8(1.62, k), w = f.len; f.box(0, w, 37.6, 37.74, -0.08, 0.06, 'blue'); f.box(0, w, 36.5, 36.8, -0.08, 0.04, 'blue'); for (let i = 0; i < 4; i++) f.box((i + 0.5) * w / 4 - 0.05, (i + 0.5) * w / 4 + 0.05, 36.8, 37.6, -0.04, 0.04, 'blue');
    const g = side8(1.24, k), l = g.len, h: Hole = {...round(l / 2, l - 0.24, 36.5, 40.35), seg: 8}, i = new Front(b, g.at(l, -0.1), g.at(0, -0.1)); g.wall(rect(0, l, 36.5, 41.1), [h], 'blue', 0, 0.1); i.face(rect(0, l, 36.5, 41.1), [outline(h)], 0, 'blue'); g.column(0, 0.05, 36.6, 41.0, 0.1, 'blue', 8); g.column(0, 0.05, 39.75, 39.95, 0.16, 'blue', 8); g.hood(h, 'blue', 0.08, 0.05);
  }
  disc8(1.3, 36.58, 'blue'); disc8(1.24, 41.0, 'blue', false);
  tier(1.24, 40.95, 1.62, 41.35, 'blue'); tier(1.62, 41.35, 1.7, 41.75, 'blue'); tier(1.7, 41.75, 0.92, 42.15, 'blue'); tier(0.92, 42.1, 0.5, 43.5, 'blue');
  const lathe = new T.LatheGeometry([[0.5, 43.45], [0.62, 43.6], [0.5, 43.85], [0.28, 44.1], [0.26, 44.3], [0.42, 44.6], [0.45, 44.9], [0.28, 45.2], [0.18, 45.6], [0.2, 45.9], [0.46, 46.1], [0.46, 46.25], [0.14, 46.5], [0.1, 48.6], [0.05, 49.4], [0.04, 51.3], [0.01, 51.5]].map(([x, y]) => new T.Vector2(x, y)), 10); lathe.deleteAttribute('uv'); const top = P(MU, MV); b.add(lathe, 'blue', top[0], 0, top[1]);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4, f = wall(MU - 0.55 * Math.cos(a), MV - 0.55 * Math.sin(a), MU + 0.55 * Math.cos(a), MV + 0.55 * Math.sin(a)); f.prism([[0, 49.15], [0.1, 49.05], [0.55, 49.3], [1.0, 49.05], [1.1, 49.15], [0.95, 49.6], [0.55, 49.42], [0.15, 49.6]], -0.025, 0.025, 'dark'); }
  const ball = new T.SphereGeometry(0.17, 10, 7); ball.deleteAttribute('uv'); b.add(ball, 'sandstone', top[0], 50.9, top[1]);
}
