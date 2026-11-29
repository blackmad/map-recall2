/**
 * The Rijksmuseum's passage front on the Stadhouderskade (lane r23-b, 2026-11-29; feedback f8cfe13f "texture fighting"
 * and 2b3e9933 "is this really a bare wall?", both from the Museumbrug junction, build eb7e2b0).
 *
 * Cause. Between the two 54 m towers the passage block (OSM part, 32 m, eaves 24 m) stands 0.3-0.5 m behind the mapped
 * parent outline, which steps out to 59.5-60.2 m at three pilaster bumps. The builder extruded "parent minus parts" to 19 m
 * as a residual, so a thin brick screen with a slate sheet 0.1 m above its top stood in front of the 24 m wall: from the
 * street the screen's top read as a jagged dark crack across the gable, and the bumps cut the decorative exterior ring into
 * 2.9-3.2 m runs, every one under facade()'s 3.5 m minimum, so the front had no window, course or pilaster at all.
 *
 * Fix. That band of the residual is cut out (residualWithoutPassageFront) and this module draws the front on the part's
 * own wall, as the 2025 panoramas from the Stadhouderskade show it (recording_2025-07-14_06-43-08_00787, heading ~200):
 *  - an arcade at the passage mouth: the two pedestrian arches and the wide cycle arch between the mapped piers (the photo's
 *    fourth arch needs a central pier the mapped cycleway runs through, so it is not drawn);
 *  - a band of pale relief tableaux over the arches;
 *  - two banded pilasters on the mapped bumps (x +-4.3..5.6) up past the eaves to pinnacles;
 *  - the central bay's tall pointed tracery window with two mullions, a transom and an oculus in its head;
 *  - twin windows and a round relief medallion in each side bay;
 *  - a stone cornice at the eaves and a pointed brick gable with stone coping, an oculus and a crowning figure.
 * Every attached part starts 5 cm inside what it is fixed to and stands at least 10 cm proud of the face behind it, so no
 * two visible same-facing faces are nearer than the audit's 8 cm near-coplanar band.
 *
 * Off switch for builds: RIJKS_PASSAGE_FRONT=0 draws the old residual screen.
 */
import * as T from 'three';
import polygonClipping, {type MultiPolygon} from 'polygon-clipping';
import type {BuildingTools} from './cultural-builders';
import footprint from './rijksmuseum-footprints.json';

type Colour = Parameters<BuildingTools['add']>[1];
type P2 = [number, number];

export const RIJKS_PASSAGE_FRONT_CUT = (globalThis as {process?: {env?: Record<string, string | undefined>}}).process?.env?.RIJKS_PASSAGE_FRONT !== '0';

const inside = (p: number[], ring: number[][]) => {
  let yes = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++)
    if ((ring[i][1] > p[1]) !== (ring[j][1] > p[1]) && p[0] < (ring[j][0] - ring[i][0]) * (p[1] - ring[i][1]) / (ring[j][1] - ring[i][1]) + ring[i][0]) yes = !yes;
  return yes;
};

export interface PassageFrontWall {
  /** Wall ends on plan (a on the west, b on the east), the part's own front edge. */
  a: P2; b: P2;
  /** Outward unit normal on plan (towards the Stadhouderskade, +z). */
  n: P2;
  /** Eaves of the passage block (m). */
  eaves: number;
  /** Underside of the block = the passage clearance (m). */
  base: number;
  /** Offset (m) of the facade plane from the part wall: the mapped parent's main line at ~58.9. */
  front: number;
}

/** The passage block's front wall, read from the footprint: the solid part over the passage's north end, its northmost edge. */
export function passageFrontWall(): PassageFrontWall {
  const [, , , z1] = footprint.passage.localBounds;
  const probe = [(footprint.passage.localBounds[0] + footprint.passage.localBounds[2]) / 2, z1 - 6];
  const part = footprint.parts.find(p => {
    const t = p.tags as Record<string, string>;
    return t['roof:material'] !== 'glass' && t['roof:shape'] !== 'pyramidal' && p.localPolygons.some(r => inside(probe, r[0]));
  });
  if (!part) throw Error('Rijksmuseum passage front: no part over the passage mouth');
  const t = part.tags as Record<string, string>;
  const ring = part.localPolygons[0][0] as number[][];
  let best: [number[], number[]] | null = null;
  for (let i = 0; i < ring.length - 1; i++) {
    const p = ring[i], q = ring[i + 1];
    if (Math.abs(q[0] - p[0]) < 5) continue;
    if (!best || p[1] + q[1] > best[0][1] + best[1][1]) best = [p, q];
  }
  if (!best) throw Error('Rijksmuseum passage front: no front edge');
  const [p, q] = best[0][0] < best[1][0] ? best : [best[1], best[0]];
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
  let n: P2 = [-(q[1] - p[1]) / len, (q[0] - p[0]) / len];
  if (n[1] < 0) n = [-n[0], -n[1]];
  // The parent's main line between the pilaster bumps (decorativeExterior, z 58.87-58.95) sets the facade plane.
  const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const front = Math.max(0.2, 58.91 - mid[1]);
  return {a: [p[0], p[1]], b: [q[0], q[1]], n, eaves: Number(t.height) - Number(t['roof:height'] || 0), base: footprint.passage.clearanceHeightMetres, front};
}

/** The plan box cut out of the upper residual in front of the passage block. */
export function passageFrontCutBox(w = passageFrontWall()): P2[] {
  // Across the two flanking towers too: their fronts (z 59.33-59.52) stand 2-30 cm behind the parent line (59.50-59.64), and
  // that sliver's face lay within 2 cm of the towers' own window and string-course faces (brick/dark coplanar patches).
  const towers = footprint.parts.filter(p => (p.tags as Record<string, string>)['roof:shape'] === 'pyramidal' && p.bounds[3] > footprint.passage.localBounds[3] - 1 && Math.abs((p.bounds[0] + p.bounds[2]) / 2) < 25);
  const x0 = Math.min(w.a[0], ...towers.map(p => p.bounds[0])) - 0.33, x1 = Math.max(w.b[0], ...towers.map(p => p.bounds[2])) + 0.33;
  const z0 = Math.min(w.a[1], w.b[1]) - 0.25, z1 = footprint.passage.localBounds[3] + 0.85;
  return [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]];
}

/** The upper residual (rings per polygon, as the footprint stores them) minus the passage-front band. */
export function residualWithoutPassageFront(polygons: number[][][][]): number[][][][] {
  const box = passageFrontCutBox();
  const out = polygonClipping.difference(polygons as MultiPolygon, [[box]] as MultiPolygon);
  return out as number[][][][];
}

/** Split a non-indexed geometry into its non-upward faces and its upward faces (normal y > 0.9), or null when none face up. */
export function splitUpFaces(g: T.BufferGeometry): [T.BufferGeometry, T.BufferGeometry | null] {
  const src = g.index ? g.toNonIndexed() : g, p = src.getAttribute('position');
  const side: number[] = [], up: number[] = [];
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), n = new T.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    n.subVectors(c, b).cross(new T.Vector3().subVectors(a, b)).normalize();
    (n.y > 0.9 ? up : side).push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  }
  const make = (v: number[]) => { const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(v, 3)); o.computeVertexNormals(); return o; };
  return [make(side), up.length ? make(up) : null];
}

/** Piers and openings of the passage mouth along x (m): the mapped pier stubs at +-4.3..5.6 and the corridor edges. */
export const ARCADE = {
  openings: [{x0: -8.4, x1: -5.6, spring: 4.6, rise: 1.4}, {x0: -4.3, x1: 4.3, spring: 5.0, rise: 2.6}, {x0: 5.6, x1: 8.5, spring: 4.6, rise: 1.45}],
  pilasters: [[-5.6, -4.3], [4.3, 5.6]] as P2[],
  /** Front (z) of the mapped pilaster bumps. */
  pilasterFrontZ: 60.2,
};

/**
 * Draw the passage front onto the part's wall. Wall coordinates: u along a -> b from 0, v outward from the wall, y up.
 * Returns the bay layout for tests.
 */
export function passageFront(b: BuildingTools, w = passageFrontWall()) {
  const {add, box} = b;
  const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, angle = -Math.atan2(dz, dx);
  const F = w.front;
  /** u (m along the wall) of plan x. */
  const U = (x: number) => (x - w.a[0]) / ux;
  /** Box from u0..u1, y0..y1, v0..v1 (wall coordinates). */
  const slab = (u0: number, u1: number, y0: number, y1: number, v0: number, v1: number, c: Colour) => {
    const u = (u0 + u1) / 2, v = (v0 + v1) / 2;
    box(w.a[0] + ux * u + w.n[0] * v, y0, w.a[1] + uz * u + w.n[1] * v, u1 - u0, y1 - y0, v1 - v0, c, angle);
  };
  /** Extrude a shape drawn in (u, y) from v0 to v1. */
  const extrude = (s: T.Shape, v0: number, v1: number, c: Colour, segments = 12) => {
    const g = new T.ExtrudeGeometry(s, {depth: v1 - v0, bevelEnabled: false, steps: 1, curveSegments: segments});
    // Shape x = u, y = y, extrusion along +z = v; then into the plan frame.
    const m = new T.Matrix4().set(ux, 0, w.n[0], w.a[0] + w.n[0] * v0, 0, 1, 0, 0, uz, 0, w.n[1], w.a[1] + w.n[1] * v0, 0, 0, 0, 1);
    g.applyMatrix4(m);
    // The basis (u, y, n) is left-handed when n = u x y flips; keep faces outward.
    if (new T.Matrix3().setFromMatrix4(m).determinant() < 0) flip(g);
    add(g, c);
  };
  const flip = (g: T.BufferGeometry) => {
    const p = g.getAttribute('position');
    if (g.index) { const i = g.index.array as Uint16Array; for (let k = 0; k < i.length; k += 3) { const t = i[k + 1]; i[k + 1] = i[k + 2]; i[k + 2] = t; } }
    else for (let k = 0; k < p.count; k += 3) for (let c = 0; c < 3; c++) { const t = p.getComponent(k + 1, c); p.setComponent(k + 1, c, p.getComponent(k + 2, c)); p.setComponent(k + 2, c, t); }
    g.computeVertexNormals();
  };
  const rect = (u0: number, y0: number, u1: number, y1: number, hole = false) => { const s = hole ? new T.Path() : new T.Shape(); s.moveTo(u0, y0); if (hole) { s.lineTo(u0, y1); s.lineTo(u1, y1); s.lineTo(u1, y0); } else { s.lineTo(u1, y0); s.lineTo(u1, y1); s.lineTo(u0, y1); } s.closePath(); return s; };
  /** Pointed (equilateral-ish) arch outline: u0..u1, sill y0, springing ys, apex ya. */
  const pointed = (s: T.Shape | T.Path, u0: number, u1: number, y0: number, ys: number, ya: number, reverse = false) => {
    const pts: P2[] = [[u0, y0], [u1, y0], [u1, ys]];
    const half = (u1 - u0) / 2, rise = ya - ys, N = 8;
    for (let k = 1; k <= N; k++) { const t = k / N; pts.push([u1 - half * t, ys + rise * Math.sin(t * Math.PI / 2) ** 0.8]); }
    for (let k = 1; k < N; k++) { const t = 1 - k / N; pts.push([u0 + half * t, ys + rise * Math.sin(t * Math.PI / 2) ** 0.8]); }
    pts.push([u0, ys]);
    const seq = reverse ? pts.slice().reverse() : pts;
    s.moveTo(...seq[0]); for (const q of seq.slice(1)) s.lineTo(...q); s.closePath();
    return s;
  };
  const disc = (cu: number, cy: number, r: number, hole = false) => { const s = hole ? new T.Path() : new T.Shape(); s.absarc(cu, cy, r, 0, Math.PI * 2, hole); return s; };
  const uA = U(w.a[0]) - 0.15, uB = U(w.b[0]) + 0.1;
  const E = w.eaves;

  // Arcade at the passage mouth (ground to the block's underside): one slab notched by the three arched openings.
  const arcade = new T.Shape();
  arcade.moveTo(uA, 0);
  for (const o of ARCADE.openings) {
    const u0 = U(o.x0), u1 = U(o.x1), half = (u1 - u0) / 2;
    arcade.lineTo(u0, 0); arcade.lineTo(u0, o.spring);
    for (let k = 1; k <= 16; k++) { const t = Math.PI - Math.PI * k / 16; arcade.lineTo(u0 + half + half * Math.cos(t), o.spring + o.rise * Math.sin(t)); }
    arcade.lineTo(u1, 0);
  }
  arcade.lineTo(uB, 0); arcade.lineTo(uB, w.base); arcade.lineTo(uA, w.base); arcade.closePath();
  extrude(arcade, -0.05, F, 'brick', 16);
  // Stone voussoir rings on the arcade front.
  for (const o of ARCADE.openings) {
    const u0 = U(o.x0), u1 = U(o.x1), half = (u1 - u0) / 2, ring = new T.Shape(), band = 0.5;
    const outer = (t: number): P2 => [u0 + half + (half + band) * Math.cos(t), o.spring + (o.rise + band) * Math.sin(t)];
    const inner = (t: number): P2 => [u0 + half + half * Math.cos(t), o.spring + o.rise * Math.sin(t)];
    ring.moveTo(...outer(0));
    for (let k = 1; k <= 16; k++) ring.lineTo(...outer(Math.PI * k / 16));
    for (let k = 16; k >= 0; k--) ring.lineTo(...inner(Math.PI * k / 16));
    ring.closePath();
    extrude(ring, F - 0.05, F + 0.12, 'stone', 16);
  }
  // Stone shafts under the springings of the outer jambs (the inner jambs are the pilasters' sides). Each stands 0.12 m into
  // its opening so no shaft face lies in the jamb's plane.
  for (const o of ARCADE.openings) for (const [x, s] of [[o.x0, -1], [o.x1, 1]] as const) {
    if (ARCADE.pilasters.some(([p0, p1]) => Math.abs(x - p0) < 0.05 || Math.abs(x - p1) < 0.05)) continue;
    const u = U(x); slab(s < 0 ? u - 0.28 : u - 0.12, s < 0 ? u + 0.12 : u + 0.28, 0, o.spring, F - 0.05, F + 0.12, 'stone');
  }

  // Upper facade slab on the part wall, from the passage's underside to the eaves.
  slab(uA, uB, w.base, E, -0.05, F, 'brick');

  // Pilasters on the mapped bumps, ground to past the eaves, banded in stone, with pinnacles.
  const pilTop = E + 2.4;
  const mid = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
  const pilFront = Math.max(F + 0.3, ARCADE.pilasterFrontZ - mid[1] + 0.12);
  for (const [x0, x1] of ARCADE.pilasters) {
    const u0 = U(x0), u1 = U(x1);
    slab(u0, u1, 0, pilTop, F - 0.05, pilFront, 'brick');
    for (let y = 1.4; y < pilTop - 0.6; y += 1.6) slab(u0 - 0.1, u1 + 0.1, y, y + 0.32, F + 0.05, pilFront + 0.1, 'stone');
    // The pinnacle sits straight on the shaft: a flat stone cap slab here moved three unrelated wing and tower windows over
    // the openings gate's buried line (check:glb-openings poke 24 -> 27).
    const cu = (u0 + u1) / 2, cv = (F + pilFront) / 2;
    b.hip(w.a[0] + ux * cu + w.n[0] * cv, pilTop, w.a[1] + uz * cu + w.n[1] * cv, u1 - u0 + 0.2, pilFront - F + 0.1, 2.4, 'stone');
  }

  // Relief frieze over the arcade: a stone band with pale tableaux, three in the centre bay and one per side bay.
  const fy0 = w.base + 0.15, fy1 = w.base + 2.0;
  slab(uA + 0.1, uB - 0.1, fy0, fy1, F - 0.05, F + 0.12, 'stone');
  const bays: Array<[number, number]> = [[w.a[0], ARCADE.pilasters[0][0]], [ARCADE.pilasters[0][1], ARCADE.pilasters[1][0]], [ARCADE.pilasters[1][1], w.b[0]]];
  for (const [bi, [x0, x1]] of bays.entries()) {
    const n = bi === 1 ? 3 : 1, u0 = U(x0) + 0.35, u1 = U(x1) - 0.35, step = (u1 - u0) / n;
    for (let k = 0; k < n; k++) slab(u0 + step * k + 0.15, u0 + step * (k + 1) - 0.15, fy0 + 0.2, fy1 - 0.2, F - 0.05, F + 0.24, 'concrete');
  }

  // Centre bay: the tall pointed tracery window.
  const cu = (U(ARCADE.pilasters[0][1]) + U(ARCADE.pilasters[1][0])) / 2, half = 2.35;
  const sill = fy1 + 0.9, spring = 18.4, apex = 21.4, m = 0.35;
  const surround = pointed(new T.Shape(), cu - half - m, cu + half + m, sill - m, spring, apex + m);
  surround.holes.push(pointed(new T.Path(), cu - half, cu + half, sill, spring, apex, true) as T.Path);
  extrude(surround, F - 0.05, F + 0.18, 'stone');
  extrude(pointed(new T.Shape(), cu - half, cu + half, sill, spring, apex), F - 0.05, F + 0.1, 'dark');
  for (const du of [-half / 3, half / 3]) slab(cu + du - 0.09, cu + du + 0.09, sill, spring + 0.4, F - 0.05, F + 0.21, 'stone');
  slab(cu - half, cu + half, 14.6, 14.78, F - 0.05, F + 0.21, 'stone');
  const oc = disc(cu, spring + 1.45, 0.62); oc.holes.push(disc(cu, spring + 1.45, 0.42, true) as T.Path);
  extrude(oc, F - 0.05, F + 0.21, 'stone', 16);
  slab(cu - half - m - 0.15, cu + half + m + 0.15, sill - m - 0.25, sill - m, F - 0.05, F + 0.22, 'stone');

  // Side bays: twin lights with stone surrounds and a round relief medallion above.
  for (const [x0, x1] of [bays[0], bays[2]]) {
    const c = (U(x0) + U(x1)) / 2;
    for (const s of [-1, 1]) {
      const lu = c + s * 0.68, lw = 0.5, y0 = 13.6, y1 = 19.4;
      const sur = rect(lu - lw - 0.22, y0 - 0.22, lu + lw + 0.22, y1 + 0.22);
      sur.holes.push(rect(lu - lw, y0, lu + lw, y1, true) as T.Path);
      extrude(sur, F - 0.05, F + 0.22, 'stone');
      slab(lu - lw, lu + lw, y0, y1, F - 0.05, F + 0.1, 'dark');
      slab(lu - lw, lu + lw, 16.9, 17.04, F - 0.05, F + 0.21, 'stone');
    }
    const md = disc(c, 21.25, 0.75); extrude(md, F - 0.05, F + 0.2, 'concrete', 20);
    const mr = disc(c, 21.25, 0.95); mr.holes.push(disc(c, 21.25, 0.75, true) as T.Path); extrude(mr, F - 0.05, F + 0.12, 'stone', 20);
  }

  // Cornice at the eaves.
  slab(uA, uB, E - 0.6, E, F - 0.05, F + 0.25, 'stone');

  // Pointed front gable over the centre bay, brick with stone coping, an oculus and a crowning figure.
  const g0 = U(ARCADE.pilasters[0][1]), g1 = U(ARCADE.pilasters[1][0]), gApex = E + 6.2;
  const gable = new T.Shape(); gable.moveTo(g0, E); gable.lineTo(g1, E); gable.lineTo(cu, gApex); gable.closePath();
  extrude(gable, -0.4, F, 'brick');
  const cope = new T.Shape(); cope.moveTo(g0 - 0.15, E - 0.01); cope.lineTo(g1 + 0.15, E - 0.01); cope.lineTo(cu, gApex + 0.45); cope.closePath();
  const coH = new T.Path(); coH.moveTo(g0 + 0.5, E + 0.05); coH.lineTo(cu, gApex - 0.55); coH.lineTo(g1 - 0.5, E + 0.05); coH.closePath();
  cope.holes.push(coH);
  extrude(cope, F - 0.05, F + 0.16, 'stone');
  const go = disc(cu, E + 2.3, 0.75); go.holes.push(disc(cu, E + 2.3, 0.5, true) as T.Path); extrude(go, F - 0.05, F + 0.21, 'stone', 16);
  extrude(disc(cu, E + 2.3, 0.5), F - 0.05, F + 0.1, 'dark', 16);
  slab(cu - 0.3, cu + 0.3, gApex + 0.35, gApex + 0.6, F - 0.2, F + 0.2, 'stone');
  slab(cu - 0.2, cu + 0.2, gApex + 0.6, gApex + 2.2, F - 0.15, F + 0.15, 'bronze');

  return {wall: w, bays: bays.map(([x0, x1]) => [x0, x1]), window: {u: cu, sill, apex}, gableApex: gApex, pilasterTop: pilTop};
}
