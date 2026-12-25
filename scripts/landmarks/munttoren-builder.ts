import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {cartouche} from './canal-front-kit';
import {POSES, placeFigure} from './figure-kit';
import {band, face, flushFaces, geom, opening, planFrame, resetFaces, sub, wall, type Col, type Face, type FR, type OpenOpts, type P2} from './modern-front-kit';
import {disc, letters, poly, ringSlab, slab, type Frame} from './nearbar-kit';
import {gableWall} from './shell-gable-fit';
import source from './munttoren-footprints.json';

/**
 * Munttoren and Muntgebouw (Muntplein). Plan from the mapped parts (munttoren-footprints.json); every height and opening read
 * off five panoramas of June 2025 laid on a metre grid through the tower's axis (2026-12-22): recording_2025-06-16_06-42-40_01674,
 * _01687, _01691 and _01670, recording_2025-06-19_03-28-47_01595, _01578 and _01476. The mapped heights of the house (eaves 8,
 * ridge 13) are 1 to 1.5 m short of all of them.
 *  - the tower: the round medieval foot with its stone courses, the brick octagon with two tiers of blind arches, Hendrick de
 *    Keyser's timber stage of 1620 (four broad sides with an arched niche under a round pediment, four canted ones), the clock
 *    room behind four free-standing dials, the open bell lantern, the openwork ball, gilt ball, cross and vane;
 *  - the Muntgebouw of 1887: four bays of cross windows on two floors, four dormers under pointed lead caps, stepped-up gables
 *    with a chimney each, the west gable's stone porch with its little statue;
 *  - the link over the passage, the stair turret and the two buttresses at the foot.
 * Not drawn: carving, the lettering of the shop, flags, the hoods over the windows.
 */
/** Names only; the colours are measured in material-slot-tags.ts. */
const STAGE: Col = 'greyBrick', TOWER: Col = 'ochre', DRESSING: Col = 'sandstone', BRICK: Col = 'brick', LEAD: Col = 'slate';

/** The clock faces look north-east, south-east, south-west and north-west: the bearing of the first, degrees. */
const CLOCK_BEARING = 38;
const AXIS: P2 = [0, -0.07];
/** Half the side of a regular octagon as a share of its apothem. */
const REGULAR = Math.tan(Math.PI / 8);

/** The eight sides of the tower at one height: sides 0, 2, 4, 6 carry a dial. `broad`: half the width of those four sides. */
function sides(apothem: number, broad = apothem * REGULAR): FR[] {
  const corners: P2[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (CLOCK_BEARING + i * 90) * Math.PI / 180, n: P2 = [Math.sin(a), -Math.cos(a)], right: P2 = [-n[1], n[0]];
    for (const s of [-1, 1]) corners.push([AXIS[0] + n[0] * apothem + right[0] * broad * s, AXIS[1] + n[1] * apothem + right[1] * broad * s]);
  }
  // `right` runs clockwise seen from above, which is the viewer's left to right turned round
  return corners.map((p, i) => {
    const q = corners[(i + 1) % 8], len = Math.hypot(q[0] - p[0], q[1] - p[1]), t: P2 = [(p[0] - q[0]) / len, (p[1] - q[1]) / len];
    return {f: {origin: q, tangent: t, n: [-t[1], t[0]]}, len};
  });
}

/** A closed tier of the tower between two heights, straight or tapering. */
function tier(b: BuildingTools, y0: number, y1: number, c: Col, low: [number, number?], high: [number, number?] = low) {
  const ring = ([apothem, broad]: [number, number?], y: number) => sides(apothem, broad).map(F => [F.f.origin[0], y, F.f.origin[1]]);
  const lo = ring(low, y0), hi = ring(high, y1), v: number[] = [];
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    v.push(...lo[i], ...hi[i], ...hi[j], ...lo[i], ...hi[j], ...lo[j]);
    v.push(AXIS[0], y1, AXIS[1], ...hi[j], ...hi[i], AXIS[0], y0, AXIS[1], ...lo[i], ...lo[j]);
  }
  b.add(geom(v), c);
}

/** The outline of a round-headed hole, foot at y. */
function archHole(t: number, y: number, w: number, h: number, n = 8): P2[] {
  const r = w / 2, pts: P2[] = [[t + r, y], [t - r, y]];
  for (let i = 0; i <= n; i++) pts.push([t - r * Math.cos(Math.PI * i / n), y + h - r + r * Math.sin(Math.PI * i / n)]);
  return pts;
}
/** A wall `depth` thick in front of `F`'s plane minus that depth, with round-headed holes through it. */
const arched = (b: BuildingTools, F: FR, y0: number, y1: number, holes: P2[][], depth: number, c: Col) =>
  poly(b, F.f, 0, 0, [[0, y0], [F.len, y0], [F.len, y1], [0, y1]], depth, c, -depth, holes);

function towerFoot(b: BuildingTools) {
  const n = 16, r = 2.95, corners = Array.from({length: n}, (_, i): P2 => [AXIS[0] + r * Math.sin(2 * Math.PI * i / n), AXIS[1] + r * Math.cos(2 * Math.PI * i / n)]);
  const {fr} = planFrame([0, 0], [1, 0], [0, 1]);
  const around = corners.map((p, i) => fr(p, corners[(i + 1) % n]));
  const facing = (bearing: number) => around.reduce((best, F) => {
    const a = bearing * Math.PI / 180, dot = (G: FR) => G.f.n[0] * Math.sin(a) - G.f.n[1] * Math.cos(a);
    return dot(F) > dot(best) ? F : best;
  });
  const walls = new Map(around.map(F => [F, face(F, 0, 8.3, TOWER)]));
  const light = (bearing: number, y: number, w: number, h: number) => { const F = facing(bearing); opening(b, walls.get(F)!, F.len / 2, y, w, h, {depth: 0.25, cols: 2, frame: 'stone', sill: DRESSING}); return F; };
  const shuttered = light(150, 5.4, 0.45, 0.75);
  slab(b, shuttered.f, shuttered.len / 2 + 0.45, 5.35, 0.4, 0.85, 0.06, 'red');
  light(172, 1.5, 0.7, 1.0);
  light(150, 2.4, 0.35, 0.8);
  light(20, 3.2, 0.45, 0.8);
  for (const F of around) for (const y of [1.25, 2.1, 3.0, 3.75, 4.5, 5.2, 6.3, 7.1]) {
    if (walls.get(F)!.holes.some(h => h.y0 < y + 0.3 && h.y1 > y - 0.1)) continue;
    band(b, F, 0, F.len, y, y + 0.17, 0.045, DRESSING, [false, false]);
  }
}

function brickOctagon(b: BuildingTools) {
  const deep = 0.2, outer = sides(2.76), inner = sides(2.76 - deep);
  outer.forEach((F, i) => {
    const back = face(inner[i], 8.2, 14.3, TOWER), mid = inner[i].len / 2;
    const niches: [number, number][] = [[8.75, 2.0], [11.25, 2.35]];
    arched(b, F, 8.2, 14.3, niches.map(([y, h]) => archHole(F.len / 2, y, 1.3, h)), deep, TOWER);
    if (i % 2 === 0) for (const [y] of i === 6 ? niches.slice(1) : niches) opening(b, back, mid, y + 0.45, 0.5, 0.95, {depth: 0.15, cols: 2, rows: 2, bar: 0.04, frame: 'stone', sill: DRESSING});
    band(b, F, 0, F.len, 10.95, 11.07, 0.05, TOWER, [false, false]);
  });
  tier(b, 14.3, 14.62, DRESSING, [2.98]);
}

function timberStage(b: BuildingTools) {
  tier(b, 14.62, 15.5, LEAD, [2.95], [2.5, 1.35]);
  const deep = 0.22, outer = sides(2.42, 1.4), inner = sides(2.42 - deep, 1.4 - deep);
  outer.forEach((F, i) => {
    wall(b, inner[i], 15.5, 20.4, 'bronze');
    const broad = i % 2 === 0, mid = F.len / 2;
    arched(b, F, 15.5, 20.4, [broad ? archHole(mid, 15.9, 1.5, 3.55) : archHole(mid, 16.2, 0.62, 3.0)], deep, STAGE);
    if (!broad) return;
    for (const t of [0.24, F.len - 0.24]) {
      slab(b, F.f, t, 15.5, 0.36, 4.3, 0.1, STAGE);
      slab(b, F.f, t, 19.45, 0.46, 0.2, 0.16, DRESSING);
    }
    slab(b, F.f, mid, 19.2, 0.24, 0.42, 0.14, DRESSING);
    // the round pediment over each dial side, its year on two of them
    const arc: P2[] = [[-1.5, 0]];
    for (let k = 0; k <= 12; k++) { const x = -1.5 + k * 0.25; arc.push([x, 1.12 * Math.sqrt(1 - (x / 1.62) ** 2)]); }
    arc.push([1.5, 0]);
    poly(b, F.f, mid, 21.2, arc, 0.75, STAGE, -0.4);
    const year = i === 0 ? 'ANNO' : i === 2 ? '1620' : '';
    if (year) letters(b, F.f, year, mid, 21.42, 0.35, 0.05, 0.04, 'gold');
  });
  tier(b, 20.4, 20.75, STAGE, [2.6, 1.5]);
  tier(b, 20.75, 21.2, STAGE, [2.92, 1.7]);
  tier(b, 21.2, 22.4, LEAD, [2.7, 1.55], [1.8, 0.95]);
}

function clocks(b: BuildingTools) {
  tier(b, 22.4, 26.0, STAGE, [1.7, 0.9]);
  const y = 24.4, out = 0.32;
  sides(1.7, 0.9).forEach((F, i) => {
    if (i % 2) return;
    const t = F.len / 2;
    for (const s of [-0.5, 0.5]) for (const h of [-0.7, 0.7]) slab(b, F.f, t + s, y + h, 0.07, 0.07, out + 0.02, LEAD);
    disc(b, F.f, t, y, 1.33, 0.08, 'dark', out);
    ringSlab(b, F.f, t, y, 1.27, 1.36, 0.11, 'gold', out + 0.03);
    const mark = (angle: number, r0: number, r1: number, w: number, proud = 0.05) => {
      const g = new T.BoxGeometry(w, r1 - r0, proud + 0.01).translate(0, (r0 + r1) / 2, proud / 2 - 0.005).rotateZ(-angle), at = out + 0.08;
      g.rotateY(Math.atan2(F.f.n[0], F.f.n[1]));
      b.add(g.translate(F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * at, y, F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * at), 'gold');
    };
    for (let k = 0; k < 12; k++) mark(k * Math.PI / 6, 0.86, 1.18, k % 3 ? 0.09 : 0.15);
    mark(5.2, -0.15, 0.62, 0.12, 0.08);
    mark(1.05, -0.2, 0.82, 0.08, 0.12);
  });
}

function lantern(b: BuildingTools) {
  const [x, z] = AXIS;
  tier(b, 26.0, 26.35, STAGE, [1.88]);
  for (const F of sides(1.72)) {
    arched(b, F, 26.35, 29.55, [archHole(F.len / 2, 26.36, 0.98, 2.95)], 0.2, STAGE);
    // two rows of the carillon in every arch
    for (const y of [27.35, 28.3]) {
      const at = [0, 1].map(k => F.f.origin[k] + F.f.tangent[k] * F.len / 2 - F.f.n[k] * 0.32);
      b.add(new T.CylinderGeometry(0.1, 0.27, 0.42, 8), 'bronze', at[0], y, at[1]);
      b.add(new T.CylinderGeometry(0.035, 0.035, 0.6, 4), 'dark', at[0], y + 0.5, at[1]);
    }
  }
  b.add(new T.CylinderGeometry(0.3, 0.3, 3.2, 8), 'dark', x, 27.95, z);
  tier(b, 29.55, 30.0, STAGE, [1.92]);
  tier(b, 30.0, 30.35, STAGE, [2.14]);
  for (const F of sides(2.02)) b.add(new T.SphereGeometry(0.12, 6, 4), 'gold', F.f.origin[0], 30.45, F.f.origin[1]);
  tier(b, 30.35, 31.4, LEAD, [2.08], [0.72]);
  b.add(new T.CylinderGeometry(0.42, 0.62, 0.35, 8), STAGE, x, 31.55, z);
  // the openwork ball: eight ribs round a post
  const rib = (k: number, a: number) => { const t = k / 8, r = 0.3 + 0.88 * Math.sin(Math.PI * t) ** 0.8; return new T.Vector3(x + r * Math.sin(a), 31.65 + t * 3.45, z + r * Math.cos(a)); };
  for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) {
    const p = rib(k, i * Math.PI / 4), q = rib(k + 1, i * Math.PI / 4), d = q.clone().sub(p), g = new T.CylinderGeometry(0.075, 0.075, d.length() + 0.05, 5);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()));
    b.add(g, STAGE, (p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2);
  }
  b.add(new T.CylinderGeometry(0.17, 0.2, 3.5, 8), STAGE, x, 33.4, z);
  b.add(new T.CylinderGeometry(0.12, 0.34, 0.75, 8), STAGE, x, 35.4, z);
  b.add(new T.SphereGeometry(0.34, 10, 7), 'gold', x, 36.0, z);
  b.box(x, 36.2, z, 0.08, 4.1, 0.08, 'dark');
  const turn = -(CLOCK_BEARING + 90) * Math.PI / 180;
  b.box(x, 37.95, z, 2.1, 0.08, 0.08, 'dark', turn);
  for (const s of [-1, 1]) b.box(x + s * 1.05 * Math.cos(turn), 37.87, z - s * 1.05 * Math.sin(turn), 0.06, 0.24, 0.24, 'dark', turn);
  // the weather cock
  const cock: P2[] = [[-0.42, 0.38], [-0.3, 0.12], [0, 0], [0.22, 0.12], [0.36, 0.46], [0.18, 0.36], [0, 0.22], [-0.2, 0.5]];
  poly(b, {origin: AXIS, tangent: [Math.cos(turn), -Math.sin(turn)], n: [Math.sin(turn), Math.cos(turn)]}, 0, 40.2, cock, 0.05, 'gold', -0.025);
}

/** Two slopes over a rectangle a, b, c, d (a to b one gable end, c to d the other), ridge along its length. */
function saddle(b: BuildingTools, [p, q, r, s]: P2[], eaves: number, ridge: number, c: Col) {
  const mid = (m: P2, n: P2) => [(m[0] + n[0]) / 2, ridge, (m[1] + n[1]) / 2], at = (m: P2) => [m[0], eaves, m[1]], u = mid(p, q), w = mid(r, s);
  b.add(geom([...at(q), ...at(r), ...w, ...at(q), ...w, ...u, ...at(s), ...at(p), ...u, ...at(s), ...u, ...w]), c);
}

const CROSS: OpenOpts = {depth: 0.22, cols: 2, frame: 'stone', edge: 0.09, bar: 0.09, sill: DRESSING};
/** Stone courses that stop at the windows. */
function courses(b: BuildingTools, F: Face, ys: number[]) {
  for (const y of ys) {
    const cuts = F.holes.filter(h => h.y0 < y + 0.22 && h.y1 > y).sort((p, q) => p.t0 - q.t0);
    let from = 0;
    for (const h of [...cuts, {t0: F.len, t1: F.len}]) { if (h.t0 - from > 0.1) band(b, F, from, h.t0, y, y + 0.22, 0.045, DRESSING); from = h.t1; }
  }
}

function muntgebouw(b: BuildingTools) {
  const [nw, , , ne] = source.parts.find(p => p.osmId === 'w751683820')!.localPolygons[0][0] as P2[];
  const ring = source.parts.find(p => p.osmId === 'w751683820')!.localPolygons[0][0] as P2[], sw = ring[1], se = ring[2];
  const {fr} = planFrame([0, 0], [1, 0], [0, 1]), eaves = 9.5, ridge = 14.0;
  const south = face(fr(sw, se), 0, eaves, BRICK), north = face(fr(ne, nw), 0, eaves, BRICK), west = face(fr(nw, sw), 0, eaves, BRICK), east = face(fr(se, ne), 0, eaves, BRICK);
  const bays = [1.9, 5.05, 8.2, 11.35];
  for (const F of [south, north]) {
    const at = F === south ? bays : bays.map(s => F.len - s);
    for (const t of at) {
      opening(b, F, t, 1.25, 1.3, 2.75, {...CROSS, bars: [1.85]});
      opening(b, F, t, 5.5, 1.3, 2.65, {...CROSS, bars: [1.8]});
      for (const y of [4.05, 8.2]) slab(b, F.f, t, y, 0.26, 0.36, 0.09, DRESSING);
    }
    courses(b, F, [2.05, 2.95, 4.55, 6.2, 7.15, 8.05]);
    band(b, F, 0, F.len, 5.0, 5.3, 0.08, DRESSING);
    band(b, F, 0, F.len, 0, 0.75, 0.05, STAGE);
    band(b, F, -0.1, F.len + 0.1, 9.15, 9.55, 0.28, DRESSING);
    // four dormers, each under a pointed lead cap
    for (const t of at) {
      const D = sub(F, t - 0.6, 1.2, -0.3), front = face(D, 9.7, 11.75, DRESSING), slope = (ridge - eaves) / (west.len / 2);
      opening(b, front, 0.6, 10.45, 0.8, 1.15, {depth: 0.12, cols: 2, rows: 2, bar: 0.05, frame: 'stone'});
      const deep = (11.75 - eaves) / slope;
      for (const s of [0, 1.2]) {
        const cheek = [[s, 9.7, 0], [s, 11.75, 0], [s, 11.75, -deep]].map(([u, y, o]) => [D.f.origin[0] + D.f.tangent[0] * u + D.f.n[0] * o, y, D.f.origin[1] + D.f.tangent[1] * u + D.f.n[1] * o]);
        b.add(geom((s ? [cheek[0], cheek[2], cheek[1]] : cheek).flat()), LEAD);
      }
      const c = [D.f.origin[0] + D.f.tangent[0] * 0.6 - D.f.n[0] * 0.65, D.f.origin[1] + D.f.tangent[1] * 0.6 - D.f.n[1] * 0.65], turn = Math.atan2(D.f.n[0], D.f.n[1]);
      b.box(c[0], 11.75, c[1], 1.5, 0.1, 1.6, LEAD, turn);
      b.add(new T.ConeGeometry(1.02, 0.85, 4).rotateY(Math.PI / 4), LEAD, c[0], 12.27, c[1], turn);
      b.add(new T.ConeGeometry(0.1, 0.8, 5), LEAD, c[0], 13.0, c[1]);
    }
  }
  saddle(b, [nw, sw, se, ne], eaves, ridge, LEAD);
  // the west gable: porch and statue on the left, the plain door, two tall windows, the attic light
  opening(b, west, 2.45, 0.7, 1.05, 2.6, {depth: 0.35, back: 'dark', frame: 'dark', cols: 2});
  opening(b, west, 5.65, 0.75, 1.1, 2.55, {depth: 0.3, back: 'dark', frame: 'dark', bars: [2.0]});
  opening(b, west, 2.3, 6.15, 1.4, 2.6, {...CROSS, bars: [1.5]});
  opening(b, west, 5.55, 6.15, 1.4, 2.6, {...CROSS, bars: [1.5]});
  for (const s of [-1, 1]) slab(b, west.f, 2.45 + s * 0.74, 0.2, 0.4, 3.35, 0.16, DRESSING);
  slab(b, west.f, 2.45, 3.3, 1.9, 1.05, 0.16, DRESSING);
  for (const s of [-1, 1]) slab(b, west.f, 2.45 + s * 0.34, 3.6, 0.46, 0.5, 0.1, 'dark', 0.1);
  poly(b, west.f, 2.45, 4.35, [[-1.05, 0], [1.05, 0], [1.05, 0.12], [0, 0.55], [-1.05, 0.12]], 0.3, DRESSING);
  slab(b, west.f, 2.45, 4.8, 0.5, 0.2, 0.4, DRESSING);
  const F = west.f;
  placeFigure(b, {...POSES.standing(), height: 1.3, hat: 'morion'}, {x: F.origin[0] + F.tangent[0] * 2.45 + F.n[0] * 0.25, y: 5.0, z: F.origin[1] + F.tangent[1] * 2.45 + F.n[1] * 0.25, yaw: Math.atan2(F.n[0], F.n[1])}, DRESSING);
  for (const k of [0, 1, 2]) slab(b, F, 2.45, 0, 2.0 + k * 0.3, 0.6 - k * 0.2, 0.55 + k * 0.3, STAGE);
  // the east gable over the passage: the shop window and the arms of Amsterdam
  opening(b, east, 1.75, 0.35, 1.7, 2.6, {depth: 0.25, cols: 2, bars: [1.9], frame: 'dark'});
  cartouche(b, east.f, 1.75, 5.9, 1.0, 1.2, DRESSING, 0.02);
  for (const W of [west, east]) {
    const half = W.len / 2, attic = {s: half + (W === west ? 0.15 : 0), w: 1.05, y: [9.95, 11.9] as [number, number]};
    courses(b, W, W === west ? [4.55, 6.95, 8.0] : [6.95, 8.0]);
    band(b, W, 0, W.len, 5.55, 5.85, 0.08, DRESSING);
    band(b, W, 0, W.len, 0, 0.75, 0.05, STAGE, [true, true]);
    // the gable stands 30 cm over the roof, coped in stone, square blocks at its feet, the chimney on its top
    const top = ridge + 0.35, outline: P2[] = [[-0.12, eaves], [W.len + 0.12, eaves], [W.len + 0.12, eaves + 0.35], [half + 0.45, top], [half - 0.45, top], [-0.12, eaves + 0.35]];
    gableWall(b, W.f, outline, 0.35, BRICK, 0, [{...attic, depth: 0.2}]);
    for (const [u, dir] of [[attic.s - attic.w / 2 + 0.04, 0], [attic.s, 0], [attic.s + attic.w / 2 - 0.04, 0], [attic.s, 1]] as const) {
      if (dir) slab(b, W.f, u, 11.15, attic.w, 0.09, 0.09, 'stone', -0.19); else slab(b, W.f, u, attic.y[0], 0.08, attic.y[1] - attic.y[0], 0.09, 'stone', -0.19);
    }
    slab(b, W.f, attic.s, attic.y[0] - 0.16, attic.w + 0.3, 0.16, 0.1, DRESSING);
    slab(b, W.f, attic.s, attic.y[1], attic.w + 0.5, 0.26, 0.08, DRESSING);
    const run = Math.hypot(half - 0.45 + 0.12, top - eaves - 0.35), tilt = Math.atan2(top - eaves - 0.35, half - 0.45 + 0.12);
    for (const s of [-1, 1]) {
      const g = new T.BoxGeometry(run + 0.1, 0.16, 0.5).rotateZ(-s * tilt), t = half + s * (half + 0.12 + 0.45) / 2, y = (top + eaves + 0.35) / 2 + 0.06;
      g.translate(0, 0, -0.17).rotateY(Math.atan2(W.f.n[0], W.f.n[1]));
      b.add(g.translate(W.f.origin[0] + W.f.tangent[0] * t, y, W.f.origin[1] + W.f.tangent[1] * t), DRESSING);
    }
    for (const y of [10.75, 12.25]) for (const s of [-1, 1]) {
      const reach = half + 0.12 - (y - eaves - 0.35) * (half - 0.33) / (top - eaves - 0.35), inner = y < attic.y[1] ? attic.w / 2 + 0.25 : 0, w = reach - inner - 0.12;
      if (w > 0.2 && (inner || s === 1)) slab(b, W.f, half + (inner ? s * (inner + w / 2) : 0), y, inner ? w : w * 2, 0.22, 0.045, DRESSING);
    }
    slab(b, W.f, half, top - 0.2, 0.95, 1.75, 0.8, BRICK, -0.75);
    slab(b, W.f, half, top + 1.1, 1.1, 0.16, 0.95, DRESSING, -0.83);
  }
}

function link(b: BuildingTools) {
  const [nw, sw, se, ne] = source.parts.find(p => p.osmId === 'w751683818')!.localPolygons[0][0] as P2[];
  const {fr, capDown} = planFrame([0, 0], [1, 0], [0, 1]), y0 = 3.4, eaves = 8.2, ridge = 10.7;
  const south = face(fr(sw, se), y0, eaves, BRICK), north = face(fr(ne, nw), y0, eaves, BRICK), end = fr(se, ne);
  for (const [F, at] of [[south, [1.3, 3.55, 5.8]], [north, [1.75, 4.1, 6.35]]] as const) {
    for (const t of at) {
      opening(b, F, t, 4.75, 1.0, 2.3, {...CROSS, bars: [1.55]});
      for (let k = -2; k <= 2; k++) slab(b, F.f, t + k * 0.2, 4.8, 0.03, 0.78, 0.06, 'dark', 0);
      slab(b, F.f, t, 5.55, 1.1, 0.05, 0.08, 'dark', 0);
    }
    band(b, F, 0, F.len, eaves - 0.25, eaves + 0.05, 0.22, DRESSING);
    band(b, F, 0, F.len, y0, y0 + 0.2, 0.05, DRESSING);
  }
  wall(b, end, y0, eaves, BRICK);
  poly(b, end.f, 0, 0, [[0, eaves], [end.len, eaves], [end.len / 2, ridge]], 0.1, BRICK, -0.1);
  saddle(b, [nw, sw, se, ne], eaves, ridge, LEAD);
  capDown(b, [nw, sw, se, ne], y0, STAGE);
  for (const F of [south, north]) for (const t of [2.5, 5.1, F.len - 0.35]) slab(b, F.f, t, 0, 0.4, y0, 0.4, STAGE, -0.6);
}

function turretAndButtress(b: BuildingTools) {
  const {fr} = planFrame([0, 0], [1, 0], [0, 1]);
  const cap = (ring: P2[], y: number, tip: number, out = 0.12) => {
    const c = [0, 1].map(k => ring.reduce((s, p) => s + p[k], 0) / 4), wide = ring.map(p => { const d = Math.hypot(p[0] - c[0], p[1] - c[1]); return [p[0] + (p[0] - c[0]) * out * 1.4 / d, y, p[1] + (p[1] - c[1]) * out * 1.4 / d]; });
    b.add(geom(wide.flatMap((p, i) => [...p, ...wide[(i + 1) % 4], c[0], tip, c[1]])), LEAD);
    b.add(geom([...wide[0], ...wide[2], ...wide[1], ...wide[0], ...wide[3], ...wide[2]]), LEAD);
  };
  const turret = (source.parts.find(p => p.osmId === 'w751683817')!.localPolygons[0][0] as P2[]).slice(0, 4);
  turret.forEach((p, i) => {
    const F = fr(p, turret[(i + 1) % 4]), W = face(F, 0, 9.8, TOWER);
    if (i === 2) for (const y of [4.6, 6.7, 8.5]) opening(b, W, F.len / 2, y, 0.32, 0.75, {depth: 0.2, frame: 'stone', edge: 0.05, sill: DRESSING});
  });
  cap(turret, 9.8, 11.0);
  const dir: P2 = [0.82, 0.572], side: P2 = [-dir[1], dir[0]], from: P2 = [2.1, 0.6];
  const block = (d0: number, d1: number, y: number, tip: number) => {
    const at = (d: number, s: number): P2 => [from[0] + dir[0] * d + side[0] * s, from[1] + dir[1] * d + side[1] * s];
    const ring = [at(d0, -0.72), at(d0, 0.72), at(d1, 0.72), at(d1, -0.72)];
    ring.forEach((p, i) => wall(b, fr(p, ring[(i + 1) % 4]), 0, y, TOWER));
    cap(ring, y, tip);
  };
  block(0, 1.35, 6.95, 7.75);
  block(1.35, 2.35, 4.05, 4.8);
}

export function buildMunttoren(_w: number, _d: number, b: BuildingTools) {
  resetFaces();
  towerFoot(b);
  brickOctagon(b);
  timberStage(b);
  clocks(b);
  lantern(b);
  muntgebouw(b);
  link(b);
  turretAndButtress(b);
  flushFaces(b);
}
