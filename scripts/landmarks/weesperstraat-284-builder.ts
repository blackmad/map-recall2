/**
 * Weesperstraat 284-386 (BAG pand 0363100012169731, bouwjaar 1992; homes and a meeting room): the pale precast housing slab on
 * the Weesperstraat between the Nieuwe Keizersgracht and the Weesperplein, a 21 x 21 m block of eleven storeys over a recessed
 * ground floor to 35 m, with a five-storey red-brick wing to 16 m on its north side (3DBAG LoD2.2 shell). No architect or name
 * is given in the open sources checked (BAG, Wikipedia); none is claimed.
 *
 * Fronts read off Gemeente Amsterdam panoramas (CC BY 4.0) rectified at 20 px/m (artifacts/tall/weesperstraat):
 * recording_2025-06-19_03-28-47_03591 and b_20241218_1119_Track06_Sphere_00087 (the Weesperstraat front),
 * recording_2025-06-19_04-38-42_00455 (south), recording_2025-06-19_03-28-47_02546 (the north wing):
 *  - pale grey precast concrete in a grid of 3.1 m bays and 2.75 m storeys, one wide window (2.6 x 1.7 m) per bay, set in;
 *  - a vertical slot of narrow louvred openings up the street front (the stair), right of centre;
 *  - the ground floor set back behind square columns on the street front, glazed;
 *  - the north wing: red-brown brick with wide windows on a 3 m storey.
 *
 * Native frame: x east, z south, metres from the BAG ring vertex average; y up from the 3DBAG ground.
 */
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {mergePlaneWalls, weldTJunctions, type Surf} from './canal-front-kit';
import {joinCoplanar} from './john-blankenstein-toren-builder';
import {roofHeightAt, type Frame} from './nearbar-kit';
import {cut, faces, Soup, type Col, type Face, type Src, type Win} from './ijdock-builder';
import {inOneWall} from './ijdock-wonen-builder';
import source from './weesperstraat-284-footprints.json';

const SRC = source as unknown as Src;
/** The street front (e3) and the brick wing's edges. */
const STREET = 3;
const WING = new Set([6, 7, 8, 9, 10, 11, 12, 13, 14]);
const GROUND = 3.6, STOREY = 2.75, BAY = 3.1;

/** The precast grid: a wide window per bay and storey; on the street front the stair slot replaces bay `slot`. */
export function slabGrid(len: number, low: number, top: number, street: boolean): Win[] {
  const out: Win[] = [];
  const n = Math.floor((len - 0.4) / BAY);
  if (n < 1) return out;
  const c0 = (len - (n - 1) * BAY) / 2, slot = Math.round((n - 1) * 0.72);
  // the street front's ground floor: one glazed recess behind the column row
  if (street && low < 0.5) out.push({t0: 0.35, t1: len - 0.35, y0: 0.05, y1: GROUND - 0.35, depth: 2.2, frame: true});
  for (let k = 0; k < n; k++) {
    const tc = c0 + BAY * k;
    if (low < 0.5 && !street) out.push({t0: tc - 1.1, t1: tc + 1.1, y0: 0.3, y1: GROUND - 0.4, frame: true});
    for (let f = GROUND; f + 2.4 <= top - 0.3; f += STOREY) {
      if (f < low + 0.2) continue;
      if (street && k === slot) out.push({t0: tc - 0.3, t1: tc + 0.3, y0: f + 0.3, y1: f + 2.45, depth: 0.3, back: 'frame', frame: false});
      else out.push({t0: tc - 1.3, t1: tc + 1.3, y0: f + 0.75, y1: f + 2.45, frame: true});
    }
  }
  return out;
}

/** The brick wing: wide windows on a 3 m storey, 3.8 m bays. */
function wingGrid(len: number, low: number, top: number): Win[] {
  const out: Win[] = [];
  const n = Math.floor((len - 0.4) / 3.8);
  if (n < 1) return out;
  const c0 = (len - (n - 1) * 3.8) / 2;
  for (let k = 0; k < n; k++) for (let f = 0.4; f + 2.4 <= top - 0.3; f += 3.0) {
    if (f < low + 0.2) continue;
    const tc = c0 + 3.8 * k;
    out.push({t0: tc - 1.4, t1: tc + 1.4, y0: f + 0.8, y1: f + 2.3, frame: true});
  }
  return out;
}

export function buildWeesperstraat284(_w: number, _d: number, b: BuildingTools) {
  const s = new Soup();
  let surfaces: Surf[] = SRC.surfaces;
  // off-ring faces on a ring edge's plane would lay a second, overlapping grid there (the west front over its low canopy strip)
  const all = joinCoplanar(faces(SRC)), ring = all.filter(f => f.edge !== null);
  const fs: Face[] = all.filter(f => f.edge !== null || !ring.some(g => g.F.n[0] * f.F.n[0] + g.F.n[1] * f.F.n[1] > 0.999
    && Math.abs((f.F.origin[0] - g.F.origin[0]) * g.F.n[0] + (f.F.origin[1] - g.F.origin[1]) * g.F.n[1]) < 0.3));
  for (const f of fs) surfaces = mergePlaneWalls(surfaces, f.F, {planeTol: 0.08});
  surfaces = weldTJunctions(surfaces);
  // brick is every wall whose top stays under the wing's 16.2 m roof
  const wingWall = (w: Surf) => Math.max(...w.rings[0].map(p => p[1])) < 17;
  const col = (w: Surf): Col => (wingWall(w) ? 'brick' : 'stone');
  const roofAt = (F: Frame, t: number, o: number) => roofHeightAt(SRC.surfaces, F.origin[0] + F.tangent[0] * t + F.n[0] * o, F.origin[1] + F.tangent[1] * t + F.n[1] * o);
  let street: Face | null = null;
  const placed: {n: [number, number]; a: [number, number]; b: [number, number]; y0: number; y1: number}[] = [];
  for (const f of fs) {
    if (f.top - f.low < 3 || f.len < 2.5) continue;
    const wing = f.edge !== null ? WING.has(f.edge) : f.top < 17;
    if (f.edge === STREET) street = f;
    // the wing's 4.5 m west end (e10) is skewed 0.2 m off its ring frame by two 3DBAG slivers: its frames would sit in the glass
    const wins: Win[] = (wing ? (f.len < 5 ? [] : wingGrid(f.len, f.low, f.top)) : slabGrid(f.len, f.low, f.top, f.edge === STREET))
      .filter(w => inOneWall(surfaces, f.F, w) && ![w.t0 + 0.05, w.t1 - 0.05].some(t => { const h = roofAt(f.F, t, 0.4); return h !== null && h > w.y0 - 0.2 && h < f.top - 0.5; }));
    // a collinear neighbour edge (the wing's e14 on the west front's line) merged into the same wall: keep the first grid
    const tOf = (x: number, z: number) => (x - f.F.origin[0]) * f.F.tangent[0] + (z - f.F.origin[1]) * f.F.tangent[1];
    const mine = placed.filter(p => p.n[0] * f.F.n[0] + p.n[1] * f.F.n[1] > 0.999 && Math.abs((p.a[0] - f.F.origin[0]) * f.F.n[0] + (p.a[1] - f.F.origin[1]) * f.F.n[1]) < 0.3)
      .map(p => { const a = tOf(p.a[0], p.a[1]), c = tOf(p.b[0], p.b[1]); return {t0: Math.min(a, c), t1: Math.max(a, c), y0: p.y0, y1: p.y1}; });
    const free = wins.filter(w => !mine.some(m => m.t0 < w.t1 + 0.2 && w.t0 < m.t1 + 0.2 && m.y0 < w.y1 + 0.2 && w.y0 < m.y1 + 0.2));
    surfaces = cut(s, surfaces, f.F, free, col).rest;
    const P = (t: number): [number, number] => [f.F.origin[0] + f.F.tangent[0] * t, f.F.origin[1] + f.F.tangent[1] * t];
    for (const w of free) placed.push({n: f.F.n, a: P(w.t0), b: P(w.t1), y0: w.y0, y1: w.y1});
  }
  addShell(b, {surfaces: surfaces as Surface[], nativeRing: SRC.nativeRing}, {wall: 'stone', roof: 'slate', wallFor: w => col(w as Surf), roofFor: () => 'slate'});
  // the square columns in front of the recessed ground floor of the street front, one at every bay line
  if (street) {
    const F = street.F, n = Math.floor((street.len - 0.4) / BAY), c0 = (street.len - (n - 1) * BAY) / 2;
    for (let k = 0; k <= n; k++) {
      const t = Math.min(street.len - 0.3, Math.max(0.3, c0 - BAY / 2 + BAY * k));
      s.local('stone', F, 0, columnTris(t, GROUND - 0.35));
    }
  }
  s.flush(b);
}

/** A 0.45 m square column standing in the recess, its front face 0.3 m behind the wall plane, from the ground to `h`. */
function columnTris(t: number, h: number): [number, number, number][][] {
  const a = t - 0.225, c = t + 0.225, f = -0.3, k = -0.75;
  const q = (p: [number, number, number][]) => [[p[0], p[1], p[2]], [p[0], p[2], p[3]]] as [number, number, number][][];
  return [
    ...q([[a, 0, f], [c, 0, f], [c, h, f], [a, h, f]]),
    ...q([[a, 0, k], [a, 0, f], [a, h, f], [a, h, k]]),
    ...q([[c, 0, f], [c, 0, k], [c, h, k], [c, h, f]]),
    ...q([[c, 0, k], [a, 0, k], [a, h, k], [c, h, k]]),
  ];
}
