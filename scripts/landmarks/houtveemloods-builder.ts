/**
 * Houtveemloods (BAG 0363100012204406), the 101 x 152 m timber warehouse on the Minervahaven quay. A plain building:
 * what makes it recognisable is its system, not ornament. From the rectified NW panorama w03-323
 * (recording_2025-07-01_12-40-51_00509 and its 2024 alt, 19.8 px/m, camera 24 m out) and the PDOK 2025 aerial:
 *
 *  - a dark charcoal-green corrugated plinth to 5.65 m with two grey roller doors (9.6 x 5.45 m, 33.5-43.2 m and
 *    58.3-67.9 m from the SW corner), two louvred vent grilles at 3.3-4.55 m and two small service hatches near the NE end;
 *  - tall sage-green vertical corrugated cladding from the plinth to the soffit at 18.8 m;
 *  - a deep dark overhanging roof edge: a soffit rising from 18.8 m at the wall to 19.5 m about 3 m out, then a dark
 *    corrugated fascia from 19.5 m to 23.3 m (the fascia bottom projects to 22 m on the rectified crop, which is what a
 *    3 m overhang 24 m from the camera gives), the roof deck at 3DBAG's 22.8 m behind a 0.5 m upstand;
 *  - two wall lamps at 9.4 m over the doors and "loods AMSTERDAM" lettering at 7.2 m near the NE end;
 *  - on the roof (3DBAG LoD2.2 and the aerial): two 75 m pitched ridge monitors (eaves 22.8 m, ridge 26.3 m) with pale
 *    translucent slopes, and rows of small square roof hatches on the grey deck.
 *
 * The SE, SW and NE walls have no panorama: they repeat the NW wall's system (plinth, cladding, roof edge, doors and
 * vents) and are labelled inferred in houtveemloods-inventory.json. The ring is BAG's, simplified to its four long
 * edge lines (it carries 0.3-0.4 m steps and collinear split vertices that a corrugated wall does not show).
 *
 * Frame: x east, z south, y up from the 3DBAG ground (0.8 m NAP), origin = the catalogue's surveyed anchor.
 */
import type {BuildingTools} from './cultural-builders';
import source from './houtveemloods-footprints.json';
import {Acc, ccw, roof, blockLetters, type C} from './tier-kit';
import {bar, cutWall, faceOf, frameOfFace, rect, type Face, type Op} from './block-massing-kit';
import {type PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';

type V3 = [number, number, number];

/** Measured levels (m above ground). */
export const HV = {plinthTop: 5.65, doorTop: 5.45, wallTop: 18.8, soffitOuter: 19.5, overhang: 3.0, fasciaTop: 23.3, deck: 22.8, ribPitch: 0.9};

function lineX(p: PlanPoint, q: PlanPoint, r: PlanPoint, s: PlanPoint): PlanPoint {
  const d1 = [q[0] - p[0], q[1] - p[1]], d2 = [s[0] - r[0], s[1] - r[1]];
  const den = d1[0] * d2[1] - d1[1] * d2[0];
  const t = ((r[0] - p[0]) * d2[1] - (r[1] - p[1]) * d2[0]) / den;
  return [p[0] + d1[0] * t, p[1] + d1[1] * t];
}

/** The BAG ring as a rectangle: the corners where the lines of its four longest edges meet. */
function rectangle(ring: PlanPoint[]): PlanPoint[] {
  const edges = ring.map((a, i) => ({a, b: ring[(i + 1) % ring.length], i, L: Math.hypot(ring[(i + 1) % ring.length][0] - a[0], ring[(i + 1) % ring.length][1] - a[1])}));
  const longest = [...edges].sort((x, y) => y.L - x.L).slice(0, 4).sort((x, y) => x.i - y.i);
  return longest.map((e, k) => { const f = longest[(k + 1) % 4]; return lineX(e.a, e.b, f.a, f.b); });
}

/** Compass bearing of a face's outward normal (x east, z south). */
const bearingOf = (f: Face) => ((Math.atan2(f.n[0], -f.n[1]) * 180 / Math.PI) + 360) % 360;

/** A triangle wound so its normal points along `want`. */
function triN(acc: Acc, c: C, a: V3, b: V3, d: V3, want: V3) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  const g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  if (g[0] * want[0] + g[1] * want[1] + g[2] * want[2] >= 0) acc.tri(c, a, b, d); else acc.tri(c, a, d, b);
}
function quadN(acc: Acc, c: C, a: V3, b: V3, d: V3, e: V3, want: V3) { triN(acc, c, a, b, d, want); triN(acc, c, a, d, e, want); }

/** A closed axis box (no bottom) in a face's frame: t along, y up, o out. */
function faceBox(acc: Acc, c: C, f: Face, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number) {
  bar(acc, c, f, t0, t1, y0, y1, o0, o1);
}

/** A free-standing box (top and four sides) on the roof, axes along the building's long side u and its normal v. */
function roofBox(acc: Acc, c: C, cx: number, cz: number, u: PlanPoint, v: PlanPoint, hu: number, hv: number, y0: number, y1: number) {
  const P = (su: number, sv: number, y: number): V3 => [cx + u[0] * su * hu + v[0] * sv * hv, y, cz + u[1] * su * hu + v[1] * sv * hv];
  quadN(acc, c, P(-1, -1, y1), P(1, -1, y1), P(1, 1, y1), P(-1, 1, y1), [0, 1, 0]);
  const sides: [number, number, number, number, PlanPoint][] = [[-1, -1, 1, -1, [-v[0], -v[1]]], [1, -1, 1, 1, u], [1, 1, -1, 1, v], [-1, 1, -1, -1, [-u[0], -u[1]]]];
  for (const [a1, b1, a2, b2, n] of sides) quadN(acc, c, P(a1, b1, y0), P(a2, b2, y0), P(a2, b2, y1), P(a1, b1, y1), [n[0], 0, n[1]]);
}

type WallPlan = {
  /** Roller doors [t0, t1] (t from the viewer's left end). */
  doors: [number, number][];
  /** Louvred vent grilles [t0, t1, y0, y1]. */
  vents: [number, number, number, number][];
  /** Personnel doors and service hatches [t0, t1, y0, y1]. */
  hatches: [number, number, number, number][];
  lamps: number[];
  lettering?: {t: number; y: number};
};

/** The NW wall as measured on w03-323 (101.1 m). */
const NW: WallPlan = {
  doors: [[33.5, 43.2], [58.3, 67.9]],
  vents: [[19.4, 21.9, 3.3, 4.55], [79.2, 81.6, 3.3, 4.55]],
  hatches: [[89.2, 90.3, 0.75, 2.0], [96.0, 97.0, 0.75, 2.0]],
  lamps: [37.9, 63.3],
  lettering: {t: 93.4, y: 7.2},
};

/** Inferred walls: the NW wall's system, its door module and vents repeated (houtveemloods-inventory.json). */
function inferredPlan(L: number, bearing: number): WallPlan {
  const mirror = (p: [number, number]): [number, number] => [L - p[1], L - p[0]];
  if (Math.abs(((bearing - 143 + 540) % 360) - 180) < 30) {
    // SE end wall, the same length as the NW wall: its doors mirrored, vents and a personnel door.
    return {doors: NW.doors.map(mirror), vents: NW.vents.map(([a, b, y0, y1]) => [L - b, L - a, y0, y1]), hatches: [[8.0, 9.1, 0, 2.3]], lamps: NW.lamps.map(t => L - t)};
  }
  const truckSide = Math.abs(((bearing - 233 + 540) % 360) - 180) < 30;
  // Long walls: SW faces the truck road (three roller doors on the NW wall's 24.8 m door pitch), NE a 6 m alley (one).
  const centres = truckSide ? [L / 2 - 24.8, L / 2, L / 2 + 24.8] : [L / 2];
  const doors = centres.map(c => [c - 4.85, c + 4.85] as [number, number]);
  const vents: [number, number, number, number][] = [];
  for (let t = 14; t < L - 14; t += 24.8) if (!doors.some(([a, b]) => t + 2.5 > a - 3 && t < b + 3)) vents.push([t, t + 2.5, 3.3, 4.55]);
  return {doors, vents, hatches: [[6.0, 7.1, 0, 2.3], [L - 7.1, L - 6.0, 0, 2.3]], lamps: centres};
}

/** The wall rectangle (counter-clockwise), for the spec's declared overhang strips. */
export const houtveemloodsWalls = (): PlanPoint[] => ccw(rectangle(source.facadeRing as PlanPoint[]));

export function buildHoutveemloods(_w: number, _d: number, b: BuildingTools) {
  const acc = new Acc(b);
  const R = houtveemloodsWalls();
  const n = R.length;
  const faces = R.map((a, i) => faceOf(a, R[(i + 1) % n]));

  // ---- walls
  for (const f of faces) {
    const br = bearingOf(f);
    const plan = Math.abs(((br - 323 + 540) % 360) - 180) < 30 ? NW : inferredPlan(f.L, br);
    const ops: Op[] = [
      ...plan.doors.map(([t0, t1]) => ({t0, t1, y0: 0, y1: HV.doorTop, depth: 0.35, back: 'stone' as C, rev: 'slate' as C})),
      ...plan.vents.map(([t0, t1, y0, y1]) => ({t0, t1, y0, y1, depth: 0.3, back: 'dark' as C, rev: 'slate' as C})),
      ...plan.hatches.map(([t0, t1, y0, y1]) => ({t0, t1, y0, y1, depth: 0.1, back: 'dark' as C, rev: 'slate' as C})),
    ];
    cutWall(acc, f, 0, HV.plinthTop, 'slate', ops);
    cutWall(acc, f, HV.plinthTop, HV.wallTop, 'green', []);

    const blocked = (t0: number, t1: number, y0: number, y1: number) => ops.some(o => t1 > o.t0 - 0.1 && t0 < o.t1 + 0.1 && y1 > o.y0 && y0 < o.y1 + 0.1);
    // corrugation: vertical ribs at the sheet pitch, 5 cm proud, the plinth's split around its openings
    const nr = Math.round(f.L / HV.ribPitch);
    for (let k = 1; k < nr; k++) {
      const t = k * f.L / nr, t0 = t - 0.06, t1 = t + 0.06;
      faceBox(acc, 'green', f, t0, t1, HV.plinthTop + 0.12, HV.wallTop, 0, 0.09);
      // plinth rib pieces between openings
      const cuts = ops.filter(o => t1 > o.t0 - 0.1 && t0 < o.t1 + 0.1).map(o => [o.y0, o.y1 + 0.1]).sort((p, q) => p[0] - q[0]);
      let y = 0.3;
      for (const [a, c] of [...cuts, [HV.plinthTop - 0.12, HV.plinthTop - 0.12]]) {
        if (a - y > 0.3) faceBox(acc, 'slate', f, t0, t1, y, a, 0, 0.09);
        y = Math.max(y, c);
      }
    }
    // plinth flashing and the concrete kerb (broken at the roller doors)
    faceBox(acc, 'slate', f, 0, f.L, HV.plinthTop - 0.08, HV.plinthTop + 0.08, 0, 0.13);
    let k0 = 0;
    for (const [d0, d1] of [...plan.doors].sort((p, q) => p[0] - q[0])) { if (d0 - k0 > 0.2) faceBox(acc, 'stone', f, k0, d0, 0, 0.3, 0, 0.15); k0 = d1; }
    if (f.L - k0 > 0.2) faceBox(acc, 'stone', f, k0, f.L, 0, 0.3, 0, 0.15);
    // corner angles
    faceBox(acc, 'slate', f, 0, 0.3, 0.3, HV.wallTop, 0, 0.13);
    faceBox(acc, 'slate', f, f.L - 0.3, f.L, 0.3, HV.wallTop, 0, 0.13);
    // roller doors: slats on the curtain, guide rails in the jambs, a hood strip over the head
    for (const [t0, t1] of plan.doors) {
      for (let y = 0.55; y < HV.doorTop - 0.2; y += 0.55) faceBox(acc, 'stone', f, t0 + 0.12, t1 - 0.12, y, y + 0.05, -0.35, -0.2);
      faceBox(acc, 'dark', f, t0, t0 + 0.12, 0, HV.doorTop, -0.33, -0.2);
      faceBox(acc, 'dark', f, t1 - 0.12, t1, 0, HV.doorTop, -0.33, -0.2);
    }
    // vent louvres
    for (const [t0, t1, y0, y1] of plan.vents) for (let y = y0 + 0.12; y < y1 - 0.08; y += 0.2) faceBox(acc, 'frame', f, t0 + 0.05, t1 - 0.05, y, y + 0.06, -0.3, -0.1);
    // wall lamps: a bracket and a lamp head
    for (const t of plan.lamps) {
      faceBox(acc, 'dark', f, t - 0.08, t + 0.08, 9.3, 9.5, 0, 0.45);
      faceBox(acc, 'dark', f, t - 0.22, t + 0.22, 9.15, 9.35, 0.3, 0.7);
      quadN(acc, 'dark', f.P(t - 0.22, 9.15, 0.3), f.P(t + 0.22, 9.15, 0.3), f.P(t + 0.22, 9.35, 0.3), f.P(t - 0.22, 9.35, 0.3), [-f.n[0], 0, -f.n[1]]);
    }
    if (plan.lettering) blockLetters(acc, frameOfFace(f), 'LOODS AMSTERDAM', plan.lettering.t, plan.lettering.y, 0.13, 0.13, 0.085, 'dark');
  }

  // ---- roof edge: one overhang per wall (rising soffit, corrugated fascia, gutter lip, upstand). Each stops at its wall's
  // ends: the corners outside every crop are left square-notched rather than guessed.
  const UP: V3 = [0, 1, 0], DOWN: V3 = [0, -1, 0], O = HV.overhang, IN = 0.4;
  for (const f of faces) {
    const inward: V3 = [-f.n[0], 0, -f.n[1]];
    quadN(acc, 'slate', f.P(0, HV.wallTop, 0), f.P(f.L, HV.wallTop, 0), f.P(f.L, HV.soffitOuter, O), f.P(0, HV.soffitOuter, O), DOWN);
    rect(acc, 'slate', f, 0, f.L, HV.soffitOuter, HV.fasciaTop, O);
    quadN(acc, 'slate', f.P(0, HV.deck, O - IN), f.P(f.L, HV.deck, O - IN), f.P(f.L, HV.fasciaTop, O - IN), f.P(0, HV.fasciaTop, O - IN), inward);
    quadN(acc, 'concrete', f.P(0, HV.fasciaTop, O - IN), f.P(f.L, HV.fasciaTop, O - IN), f.P(f.L, HV.fasciaTop, O), f.P(0, HV.fasciaTop, O), UP);
    quadN(acc, 'concrete', f.P(0, HV.deck, 0), f.P(f.L, HV.deck, 0), f.P(f.L, HV.deck, O - IN), f.P(0, HV.deck, O - IN), UP);
    // end caps where the overhang stops (in the plane of the neighbouring wall)
    for (const [t, sgn] of [[0, -1], [f.L, 1]] as [number, number][]) {
      const along: V3 = [f.u[0] * sgn, 0, f.u[1] * sgn];
      quadN(acc, 'slate', f.P(t, HV.wallTop, 0), f.P(t, HV.soffitOuter, O), f.P(t, HV.fasciaTop, O), f.P(t, HV.fasciaTop, O - IN), along);
      triN(acc, 'slate', f.P(t, HV.wallTop, 0), f.P(t, HV.fasciaTop, O - IN), f.P(t, HV.deck, O - IN), along);
      triN(acc, 'slate', f.P(t, HV.wallTop, 0), f.P(t, HV.deck, O - IN), f.P(t, HV.deck, 0), along);
    }
    // gutter lip along the fascia foot and corrugation ribs on the fascia
    bar(acc, 'concrete', f, 0, f.L, HV.soffitOuter, HV.soffitOuter + 0.22, O, O + 0.12);
    const nr = Math.round(f.L / 1.2);
    for (let k = 1; k < nr; k++) { const t = k * f.L / nr; bar(acc, 'slate', f, t - 0.07, t + 0.07, HV.soffitOuter + 0.25, HV.fasciaTop - 0.05, O, O + 0.1); }
  }
  // the roof deck over the walls
  roof(b, [[R]], HV.deck, 'concrete');

  // ---- ridge monitors from 3DBAG LoD2.2: pairs of slopes sharing a ridge
  type Slope = {ridge: V3[]; eave: V3[]};
  const slopes: Slope[] = [];
  for (const s of source.surfaces as {type: string; rings: number[][][]}[]) {
    if (s.type !== 'RoofSurface') continue;
    const r = s.rings[0] as V3[], ys = r.map(p => p[1]);
    if (Math.max(...ys) - Math.min(...ys) < 2 || r.length !== 4) continue;
    const top = Math.max(...ys);
    slopes.push({ridge: r.filter(p => p[1] > top - 0.5), eave: r.filter(p => p[1] <= top - 0.5)});
  }
  const used = new Set<number>();
  const monitors: {ridge: V3[]; e1: V3[]; e2: V3[]}[] = [];
  slopes.forEach((s, i) => {
    if (used.has(i)) return;
    const mid = (q: V3[]) => [(q[0][0] + q[1][0]) / 2, (q[0][2] + q[1][2]) / 2];
    const j = slopes.findIndex((o, k) => k !== i && !used.has(k) && Math.hypot(mid(o.ridge)[0] - mid(s.ridge)[0], mid(o.ridge)[1] - mid(s.ridge)[1]) < 1.5);
    if (j < 0) return;
    used.add(i); used.add(j);
    // order each eave pair to follow the ridge direction
    const r = s.ridge, near = (p: V3, q: V3) => Math.hypot(p[0] - q[0], p[2] - q[2]);
    const order = (e: V3[]) => near(e[0], r[0]) < near(e[1], r[0]) ? e : [e[1], e[0]];
    monitors.push({ridge: r, e1: order(s.eave), e2: order(slopes[j].eave)});
  });
  for (const m of monitors) {
    const [r0, r1] = m.ridge, ridgeY = (r0[1] + r1[1]) / 2;
    const R0: V3 = [r0[0], ridgeY, r0[2]], R1: V3 = [r1[0], ridgeY, r1[2]];
    const E = (p: V3): V3 => [p[0], HV.deck, p[2]];
    const cx = (R0[0] + R1[0]) / 2, cz = (R0[2] + R1[2]) / 2;
    for (const e of [m.e1, m.e2]) {
      const em: V3 = [(e[0][0] + e[1][0]) / 2, 0, (e[0][2] + e[1][2]) / 2];
      const out: V3 = [em[0] - cx, 1.2, em[2] - cz];
      // pale translucent sheeting in panels between dark glazing bars every ~6 m (coplanar strips, no overlap)
      const L = Math.hypot(R1[0] - R0[0], R1[2] - R0[2]), nb = Math.round(L / 6), w = 0.18 / L;
      const lerp = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
      const strip = (t0: number, t1: number, c: C) => quadN(acc, c, lerp(E(e[0]), E(e[1]), t0), lerp(E(e[0]), E(e[1]), t1), lerp(R0, R1, t1), lerp(R0, R1, t0), out);
      for (let k = 0; k <= nb; k++) {
        const b0 = Math.max(0, k / nb - w), b1 = Math.min(1, k / nb + w);
        strip(b0, b1, 'slate');
        if (k < nb) strip(b1, (k + 1) / nb - w, 'white');
      }
    }
    // gable ends
    for (const [k, R_] of [[0, R0], [1, R1]] as [number, V3][]) {
      const a = E(m.e1[k]), c = E(m.e2[k]), other = k === 0 ? R1 : R0;
      triN(acc, 'slate', a, c, R_, [R_[0] - other[0], 0, R_[2] - other[2]]);
    }
    // ridge cap
    const fr = faceOf([R1[0], R1[2]], [R0[0], R0[2]]);
    bar(acc, 'slate', fr, 0, fr.L, ridgeY - 0.05, ridgeY + 0.18, -0.2, 0.2);
    quadN(acc, 'slate', fr.P(0, ridgeY - 0.05, -0.2), fr.P(fr.L, ridgeY - 0.05, -0.2), fr.P(fr.L, ridgeY + 0.18, -0.2), fr.P(0, ridgeY + 0.18, -0.2), [-fr.n[0], 0, -fr.n[1]]);
  }

  // ---- roof hatches: rows of small square smoke hatches on the deck (aerial), clear of the monitors and the edge
  const long = faces.reduce((p, q) => (q.L > p.L ? q : p));
  const short = faces.find(f => Math.abs(f.u[0] * long.u[0] + f.u[1] * long.u[1]) < 0.2)!;
  const u = long.u, v: PlanPoint = [short.u[0], short.u[1]];
  const ox = R.reduce((s, p) => s + p[0], 0) / n, oz = R.reduce((s, p) => s + p[1], 0) / n;
  const nearMonitor = (x: number, z: number) => monitors.some(m => {
    const pts = [...m.e1, ...m.e2];
    const cx = pts.reduce((s, p) => s + p[0], 0) / 4, cz = pts.reduce((s, p) => s + p[2], 0) / 4;
    const du = Math.abs((x - cx) * u[0] + (z - cz) * u[1]), dv = Math.abs((x - cx) * v[0] + (z - cz) * v[1]);
    const halfU = Math.max(...pts.map(p => Math.abs((p[0] - cx) * u[0] + (p[2] - cz) * u[1]))), halfV = Math.max(...pts.map(p => Math.abs((p[0] - cx) * v[0] + (p[2] - cz) * v[1])));
    return du < halfU + 3 && dv < halfV + 2.5;
  });
  const hu = long.L / 2 - 6, hvv = short.L / 2 - 6;
  for (let su = -hu; su <= hu + 1e-6; su += (2 * hu) / 15) for (let sv = -hvv; sv <= hvv + 1e-6; sv += (2 * hvv) / 9) {
    const x = ox + u[0] * su + v[0] * sv, z = oz + u[1] * su + v[1] * sv;
    if (nearMonitor(x, z)) continue;
    roofBox(acc, 'slate', x, z, u, v, 0.75, 0.75, HV.deck, HV.deck + 0.5);
  }
  acc.flush();
}
