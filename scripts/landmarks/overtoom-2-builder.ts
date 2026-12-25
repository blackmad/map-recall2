import type {BuildingTools} from './cultural-builders';
import {addPolys, band, face, flushFaces, geom, opening, planFrame, resetFaces, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';
import {ledgeStrip, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {storeSign, type Decal} from './store-sign-kit';

/**
 * Overtoom 2, on the corner of the Nassaukade: BAG pand 0363100012072136, 1940. Flats of yellow brick with square brick bays in pairs, a
 * deep white eave on every side and a round corner with three long balconies; under a grey canopy Sports World turns the corner, with
 * Urban E-bikes beside it.
 *
 * Plan frame: (east, north) metres from the pand's vertex average, so (u, v) = (native x, -native z). y = 0 is the pavement (0.6 m NAP).
 * Measured on Gemeente Amsterdam panoramas (CC BY 4.0), each stretch laid flat on the BAG outline: the Overtoom of 31 July 2025 and
 * 7 January 2019, the Nassaukade of 7 January 2019, the corner of 3 January 2022. Roof from 3DBAG LoD2.2 and the PDOK orthophoto (CC BY 4.0).
 * INFERRED: the courtyard side; the Nassaukade shopfronts' lettering after the change from Perry to Sports World.
 */
const {fr, capUp, capDown} = planFrame([0, 0], [1, 0], [0, -1]);
const S0: P2 = [-18.484, -19.143], E1: P2 = [10.682, 15.513];
/** The round corner as the BAG has it, from the Overtoom to the Nassaukade. */
const ROUND: P2[] = [[11.736, -3.633], [12.222, -3.288], [12.671, -2.897], [13.079, -2.463], [13.442, -1.99], [13.755, -1.483], [14.017, -0.948], [14.173, -0.543], [14.317, -0.06], [14.419, 0.434], [14.48, 0.935], [14.497, 1.439], [14.473, 1.943], [14.406, 2.443], [14.296, 2.936], [14.146, 3.417]];
function resample(p: P2[], n: number): P2[] {
  const l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return Array.from({length: n + 1}, (_, k): P2 => { const d = l[l.length - 1] * k / n; let i = 1; while (i < l.length - 1 && l[i] < d) i++; const f = (d - l[i - 1]) / (l[i] - l[i - 1]); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f]; });
}
const ARC = resample(ROUND, 4), ARC8 = resample(ROUND, 8), S = fr(S0, ARC[0]), E = fr(ARC[4], E1), FACETS = ARC.slice(1).map((q, i) => fr(ARC[i], q));
const at = (F: FR, t: number, o: number): P2 => [F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * o, -(F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * o)];
const offset = (p: P2[], o: number): P2[] => {
  const n = p.slice(1).map((q, i): P2 => { const l = Math.hypot(q[0] - p[i][0], q[1] - p[i][1]); return [(q[1] - p[i][1]) / l, -(q[0] - p[i][0]) / l]; });
  return p.map((q, i): P2 => { const a = n[Math.max(0, i - 1)], c = n[Math.min(n.length - 1, i)], k = o / (1 + a[0] * c[0] + a[1] * c[1]); return [q[0] + (a[0] + c[0]) * k, q[1] + (a[1] + c[1]) * k]; });
};
/** A closed ledge along `line`, from `i` to `o` metres out; `y2` is the top at its inner side (a sloping canopy). */
function ledge(b: BuildingTools, line: P2[], i: number, o: number, y0: number, y1: number, c: Col, top: Col = c, y2 = y1) {
  const p = offset(line, o), q = offset(line, i);
  for (let k = 0; k + 1 < line.length; k++) {
    wall(b, fr(p[k], p[k + 1]), y0, y1, c); capDown(b, [p[k], p[k + 1], q[k + 1], q[k]], y0, c);
    if (y2 === y1) capUp(b, [p[k], p[k + 1], q[k + 1], q[k]], y1, top); else tri(b, [[p[k], y1], [p[k + 1], y1], [q[k + 1], y2]], top), tri(b, [[p[k], y1], [q[k + 1], y2], [q[k], y2]], top);
  }
  const m = line.length - 1; wall(b, fr(q[0], p[0]), y0, y1, c); wall(b, fr(p[m], q[m]), y0, y1, c);
}
/** One upward triangle of a roof over plan points with heights. */
function tri(b: BuildingTools, t: [P2, number][], c: Col) {
  const v = t.map(([p, y]) => [p[0], y, -p[1]]), up = (v[1][2] - v[0][2]) * (v[2][0] - v[0][0]) - (v[1][0] - v[0][0]) * (v[2][2] - v[0][2]) > 0;
  b.add(geom((up ? v : [v[0], v[2], v[1]]).flat()), c);
}

const TOP = 16.4, FLOOR = [5.1, 8.3, 11.5], WHITE: Col = 'stone', pane = {depth: 0.18, edge: 0.1, frame: WHITE};
const BAYS: [number, number][] = [[0.95, 4.3], [11.3, 14.6], [15.4, 18.7], [25.9, 29.2], [30.05, 33.4]];
/** A square brick bay through three storeys: a wide window in front and a narrow light at each side, white posts at the corners. */
function bay(b: BuildingTools, F: FR, t0: number, t1: number, o = 0.6) {
  const foot = 4.15, top = 14.8, p: P2[] = [at(F, t0, 0), at(F, t0, o), at(F, t1, o), at(F, t1, 0)];
  p.slice(0, 3).forEach((q, i) => {
    const X = face(fr(q, p[i + 1]), foot, top, 'brick');
    for (const y of FLOOR) {
      if (i === 1) { opening(b, X, X.len / 2, y, X.len - 0.5, 1.95, {...pane, bars: [1.4]}); for (const t of [0.13, X.len - 0.13]) slab(b, X.f, t, y, 0.22, 1.95, 0.05, WHITE); slab(b, X.f, X.len / 2, y - 0.13, X.len + 0.1, 0.13, 0.08, 'concrete'); slab(b, X.f, X.len / 2, y + 1.97, X.len + 0.06, 0.1, 0.05, WHITE); }
      else opening(b, X, X.len / 2, y, 0.38, 1.95, {depth: 0.16, edge: 0.06, frame: WHITE});
    }
  });
  const q: P2[] = [at(F, t0 - 0.05, 0), at(F, t0 - 0.05, o + 0.05), at(F, t1 + 0.05, o + 0.05), at(F, t1 + 0.05, 0)];
  for (const [y0, y1] of [[foot - 0.22, foot], [top, top + 0.09]]) { for (let i = 0; i < 3; i++) wall(b, fr(q[i], q[i + 1]), y0, y1, 'concrete'); capUp(b, q, y1, 'concrete'); capDown(b, q, y0, 'concrete'); }
}
/** The stairs' window: a dark opening behind an iron meander. */
function meander(b: BuildingTools, F: Face, t: number, y = 5.05) {
  opening(b, F, t, y, 0.72, 2.05, {depth: 0.3, edge: 0, back: 'copper'});
  for (const s of [-0.3, 0, 0.3]) ledgeStrip(b, F.f, t + s, y + 0.03, 0.035, 1.99, 0.035, 'green', -0.08);
  for (let k = 0; k < 8; k++) ledgeStrip(b, F.f, t + (k % 2 ? 0.08 : -0.08), y + 0.12 + k * 0.25, 0.44, 0.035, 0.035, 'green', -0.06);
}
/** White French doors, two leaves under a fanlight. */
const french = (b: BuildingTools, F: Face, t: number, y: number, w = 1.2) => { opening(b, F, t, y + 0.5, w, 1.85, {...pane, cols: 2, bar: 0.16, bars: [1.38]}); slab(b, F.f, t, y + 0.02, w, 0.48, 0.05, WHITE); };
/** Raised brick courses between the attic windows. */
const courses = (b: BuildingTools, F: FR, t0: number, t1: number) => { if (t1 - t0 > 0.3) for (let k = 0; k < 4; k++) ledgeStrip(b, F.f, (t0 + t1) / 2, 14.98 + k * 0.32, t1 - t0 - 0.1, 0.12, 0.06, 'brick'); };

function upper(b: BuildingTools) {
  const F = face(S, 3.6, TOP, 'brick');
  for (const [a, c] of BAYS) bay(b, S, a, c);
  for (const y of FLOOR.slice(1)) for (const t of [5.75, 9.1, 20.4, 23.75]) { opening(b, F, t, y, 2.4, 1.85, {...pane, colsAt: [t === 5.75 || t === 20.4 ? 1.55 : 0.85], bars: [1.3]}); slab(b, F.f, t, y - 0.12, 2.5, 0.12, 0.08, 'concrete'); }
  for (const t of [5.4, 9.45, 20.05, 24.1]) { opening(b, F, t, FLOOR[0], 1.7, 1.9, {...pane, bars: [1.35]}); slab(b, F.f, t, FLOOR[0] - 0.12, 1.8, 0.12, 0.08, 'concrete'); }
  meander(b, F, 7.42); meander(b, F, 22.07);
  const attic: [number, number][] = [[2, 1.8], [5.75, 2.4], [9.05, 2.4], [12.65, 2.2], [16.75, 2.2], [20.4, 2.4], [23.7, 2.4], [27.3, 2.2], [31.45, 2.2]];
  attic.forEach(([t, w], i) => { const over = [0, 3, 4, 7, 8].includes(i); opening(b, F, t, over ? 14.98 : 14.75, w, over ? 1.1 : 1.35, {...pane, cols: 4, bar: 0.1}); });
  courses(b, S, 0.05, 1); attic.forEach(([t, w], i) => courses(b, S, t + w / 2 + 0.05, i < 8 ? attic[i + 1][0] - attic[i + 1][1] / 2 - 0.05 : S.len - 0.1));
  for (const [t0, t1] of [[4.4, 11.2], [18.8, 25.8]]) band(b, S, t0, t1, 14.55, 14.66, 0.1, 'concrete');
  for (const t of [14.98, 29.62]) slab(b, S.f, t, 3.9, 0.1, 12.4, 0.1, 'concrete', 0.07);
  // the round corner and the Nassaukade
  FACETS.forEach(X => { const G = face(X, 3.6, TOP, 'brick'); for (const y of [4.35, 7.75, 11.1]) french(b, G, G.len / 2, y); opening(b, G, G.len / 2, 14.75, 1, 1.3, {...pane, cols: 2, bar: 0.1}); });
  const G = face(E, 3.6, TOP, 'brick'), doors = [1, 2.95, 4.75, 6.6, 8.45];
  for (const y of [7.75, 11.1]) for (const t of doors) french(b, G, t, y);
  for (const t of [1, 2.95, 8.45]) french(b, G, t, 4.35); for (const t of [4.45, 6.85]) { opening(b, G, t, 4.85, 0.5, 1.85, {depth: 0.16, edge: 0.08, frame: WHITE}); slab(b, G.f, t, 4.37, 0.5, 0.48, 0.05, WHITE); } meander(b, G, 5.65, 4.6);
  for (const t of [...doors, 11.05]) opening(b, G, t, 14.75, 1, 1.3, {...pane, cols: 2, bar: 0.1}); courses(b, E, 1.6, 2.35); courses(b, E, 3.55, 4.15); courses(b, E, 5.35, 6); courses(b, E, 7.2, 7.85); courses(b, E, 9.05, 10.45);
  bay(b, E, 9.75, E.len - 0.05);
}

/** The three balconies from the last bay on the Overtoom round to the bay on the Nassaukade. */
function balconies(b: BuildingTools) {
  const line: P2[] = [at(S, 33.5, 0), ...ARC8, at(E, 9.65, 0)], O = 1.1;
  for (const y of [4.3, 7.7, 11.05]) {
    ledge(b, line, -0.05, O, y - 0.2, y, 'concrete');
    const p = offset(line, O - 0.06);
    for (let k = 0; k + 1 < p.length; k++) {
      const X = fr(p[k], p[k + 1]), n = Math.max(1, Math.round(X.len / 0.17));
      for (const r of [0.1, 0.94]) ledgeStrip(b, X.f, X.len / 2, y + r, X.len, 0.045, 0.045, 'green');
      for (let j = 0; j < n; j++) ledgeStrip(b, X.f, X.len * (j + 0.5) / n, y + 0.1, 0.022, 0.86, 0.022, 'green');
    }
    for (const [F, t, s] of [[S, 33.52, 1], [E, 9.63, -1]] as [FR, number, number][]) for (const r of [0.1, 0.94]) slab(b, F.f, t + s * 0.02, y + r, 0.045, 0.045, O - 0.1, 'green', 0.04);
  }
}

/** Open stairs between dark stone piers. */
function stairs(b: BuildingTools, F: Face, t: number, w: number) {
  F.holes.push({t0: t - w / 2, t1: t + w / 2, y0: 0.05, y1: 3.45, depth: 2.4, back: 'copper'});
  for (let k = 0; k < 9; k++) slab(b, F.f, t, 0.05 + k * 0.19, w - 0.06, 0.19, 0.26, 'concrete', -0.32 - k * 0.23);
}
function ground(b: BuildingTools, decal: Decal) {
  const F = face(S, -0.3, 3.6, 'gold'), sport = {front: 'corner', paint: '#25282b', signs: {}}, bikes = {front: 'overtoom', paint: '#e6e4de', signs: {}};
  const sign = (X: FR, key: 'sports-world' | 'urban-e-bikes', t: number, w: number, y = 3.13) => storeSign(decal, key, '#f4f4f1', X.f, t, y, w, 0.14, 0.03);
  faceRetailBay(b, F, 0.95, 6.1, [0.45, 2.95], bikes); faceRetailBay(b, F, 8.75, 14.55, [0.45, 2.95], bikes);
  stairs(b, F, 7.42, 1.15); stairs(b, F, 22.05, 1.15);
  for (const [a, c] of [[0.85, 6.3], [8.65, 14.65]]) { band(b, S, a, c, 2.97, 3.56, 0.12, 'blue'); sign(S, 'urban-e-bikes', (a + c) / 2, 2.5, 3.12); }
  faceRetailBay(b, F, 15.2, 20.85, [0.55, 2.95], {...sport, door: false}); faceRetailBay(b, F, 23.35, 29.15, [0.55, 2.95], {...sport, door: false}); faceRetailBay(b, F, 29.95, 33.2, [0.08, 2.95], sport);
  for (const [a, c] of [[15.1, 20.95], [23.25, 29.25], [29.8, S.len]]) band(b, S, a, c, 2.97, 3.56, 0.12, 'copper');
  sign(S, 'sports-world', 31.75, 3.1);
  FACETS.forEach((X, i) => { const G = face(X, -0.3, 3.6, 'copper'); faceRetailBay(b, G, i ? 0.08 : 0.75, G.len - 0.08, [0.35, 2.95], {...sport, door: false}); });
  ledge(b, ARC8, 0, 0.12, 2.97, 3.56, 'copper');
  const G = face(E, -0.3, 3.6, 'gold'); faceRetailBay(b, G, 0.5, 4.55, [0.45, 2.95], {...sport, door: false}); faceRetailBay(b, G, 6.9, 10.4, [0.45, 2.95], {...sport, door: false}); stairs(b, G, 5.75, 1.25);
  for (const [a, c] of [[0, 4.7], [6.8, 10.5]]) band(b, E, a, c, 2.97, 3.56, 0.12, 'copper'); sign(E, 'sports-world', 2.4, 2.6); sign(E, 'sports-world', 8.65, 2.6);
  opening(b, G, 11.5, 0.1, 1.2, 2.7, {depth: 0.3, edge: 0.1, frame: 'copper', back: 'copper'});
  const line = [S0, ...ARC8, E1]; ledge(b, line, 0, 0.75, 3.62, 3.72, WHITE, 'concrete', 3.98);
}

/** Eave, the grey hipped roof with its roof lights, and the courtyard side. */
function roof(b: BuildingTools) {
  const line = [S0, ...ARC8, E1], Y = TOP + 0.36, w: P2 = [-23.4, -9.4], n1: P2 = [3.1, 3.9], n2: P2 = [1, 11.6], r1: P2 = [-16.3, -12.2], r2: P2 = [9.4, 1], r3: P2 = [7.5, 8.4], H = 20.8;
  ledge(b, line, 0, 1.1, TOP - 0.02, Y, WHITE, 'concrete');
  const e = line, T = (...t: [P2, number][]) => tri(b, t, 'slate');
  T([e[0], Y], [e[1], Y], [r2, H]); T([e[0], Y], [r2, H], [r1, H]);
  for (let i = 1; i + 2 < e.length; i++) T([e[i], Y], [e[i + 1], Y], [r2, H]);
  T([e[9], Y], [E1, Y], [r3, H]); T([e[9], Y], [r3, H], [r2, H]); T([E1, Y], [n2, Y], [r3, H]); T([n2, Y], [n1, Y], [r2, H]); T([n2, Y], [r2, H], [r3, H]);
  T([n1, Y], [w, Y], [r1, H]); T([n1, Y], [r1, H], [r2, H]); T([w, Y], [e[0], Y], [r1, H]);
  const wing: [P2, P2, Col][] = [[E1, n2, 'brick'], [n2, n1, 'brick'], [n1, w, 'brick'], [w, S0, 'brick']];
  for (const [p, q, c] of wing) {
    const X = face(fr(p, q), 3.7, Y, c), n = Math.floor(X.len / 3); if (p === E1 || p === w) continue;
    for (let j = 0; j < n; j++) for (const y of [4.8, 8, 11.2, 14.2]) opening(b, X, X.len / n * (j + 0.5), y, j % 2 ? 1 : 1.7, j % 2 ? 2 : 1.6, {...pane, ...(j % 2 ? {} : {cols: 2})});
  }
  const low: P2[] = [n1, n2, [-4.425, 9.416], [-7.565, 8.106], [-12.245, 9.586], [-13.755, 13.166], [-31.575, 5.506], [-27.785, -1.804], w];
  for (let i = 1; i + 1 < low.length; i++) wall(b, fr(low[i], low[i + 1]), -0.3, 3.7, 'brick'); capUp(b, low, 3.7, 'slate');
  wall(b, fr(E1, n2), -0.3, 3.7, 'brick'); wall(b, fr(w, S0), -0.3, 3.7, 'brick');
}

export function buildOvertoom2(b: BuildingTools, decal: Decal) { resetFaces(); upper(b); balconies(b); ground(b, decal); roof(b); flushFaces(b); }
