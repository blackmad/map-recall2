/**
 * The housing tower at John Blankensteinstraat 1-29 on Zeeburgereiland (BAG pand 0363100012246291, bouwjaar 2017, 15 storeys;
 * homes with a care unit and a meeting room in the plinth). A 34.7 x 23.6 m block of dark grey-brown brick to 45.9 m, stepped
 * down to a 25.8 m wing on the south-east and a 13.8 m wing on the south-west (3DBAG LoD2.2 shell). No architect or name is
 * given in the open sources checked (BAG, Wikipedia); none is claimed.
 *
 * Fronts read off Gemeente Amsterdam panoramas (CC BY 4.0) rectified at 20 px/m (artifacts/tall/john-blankenstein, from
 * recording_2025-09-25_09-56-37_01340 (north-east), recording_2025-09-25_08-33-01_02561 (north-west), recording_2024-09-19_07-10-09
 * _02529 and _00356 (2024 fog), recording_2025-09-25_09-56-37_00216 and _00360 (south-west and south-east)):
 *  - a dense punched grid on a ~3.0 m storey: per 2.6 m bay either a pair of narrow windows or one wide window, the two
 *    alternating storey by storey and bay by bay;
 *  - concrete balcony slabs with dark bar railings, scattered up the fronts and cantilevered past the corners of the tower;
 *  - a glazed ground storey.
 *
 * Every opening is cut into its shell wall with reveals and the glass set back (ijdock-builder.ts cut).
 * Native frame: x east, z south, metres from the BAG ring vertex average; y up from the 3DBAG ground.
 */
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {mergePlaneWalls, weldTJunctions, type Surf} from './canal-front-kit';
import {roofHeightAt, type Frame} from './nearbar-kit';
import {cut, faces, rng, Soup, type Col, type Face, type Src, type Win} from './ijdock-builder';
import {inOneWall} from './ijdock-wonen-builder';
import source from './john-blankenstein-toren-footprints.json';

const SRC = source as unknown as Src;
const STOREY = 3.0, GROUND = 3.6, BAY = 2.6;

const floors = (low: number, top: number) => {
  const out: number[] = [];
  for (let f = GROUND; f + 2.7 <= top - 0.4; f += STOREY) if (f >= low + 0.2) out.push(f);
  return out;
};

/** The grid of one front: a pair of narrow windows or one wide window per bay, alternating; a glazed ground storey. */
export function towerGrid(len: number, low: number, top: number): Win[] {
  const out: Win[] = [];
  const n = Math.floor((len - 0.5) / BAY);
  if (n < 1) return out;
  const c0 = (len - (n - 1) * BAY) / 2;
  for (let k = 0; k < n; k++) {
    const tc = c0 + BAY * k;
    if (low < 0.5) out.push({t0: tc - 1.0, t1: tc + 1.0, y0: 0.2, y1: GROUND - 0.5, depth: 0.25, frame: true});
    floors(low, top).forEach((f, j) => {
      if ((k + j) % 3 === 0) out.push({t0: tc - 0.95, t1: tc + 0.95, y0: f + 0.35, y1: f + 2.6, frame: true});
      else {
        out.push({t0: tc - 1.05, t1: tc - 0.22, y0: f + 0.35, y1: f + 2.6, frame: false});
        out.push({t0: tc + 0.22, t1: tc + 1.05, y0: f + 0.35, y1: f + 2.6, frame: false});
      }
    });
  }
  return out;
}

/** A local box in front of F's plane: front, sides, top and bottom. */
function box(s: Soup, c: Col, F: Frame, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number) {
  s.local(c, F, 0, [
    [[t0, y0, o1], [t1, y0, o1], [t1, y1, o1]], [[t0, y0, o1], [t1, y1, o1], [t0, y1, o1]],
    [[t0, y0, o0], [t0, y0, o1], [t0, y1, o1]], [[t0, y0, o0], [t0, y1, o1], [t0, y1, o0]],
    [[t1, y0, o1], [t1, y0, o0], [t1, y1, o0]], [[t1, y0, o1], [t1, y1, o0], [t1, y1, o1]],
    [[t0, y1, o1], [t1, y1, o1], [t1, y1, o0]], [[t0, y1, o1], [t1, y1, o0], [t0, y1, o0]],
    [[t0, y0, o0], [t1, y0, o0], [t1, y0, o1]], [[t0, y0, o0], [t1, y0, o1], [t0, y0, o1]],
  ]);
}

/** A concrete balcony slab 1.4 m deep with a bar railing (top rail, end rails, posts every ~0.75 m): pale concrete slab; light
 *  railing on the pale south fronts (2025 SE crop), the dark steel railing elsewhere. */
function balcony(s: Soup, F: Frame, t0: number, t1: number, y: number) {
  const D = 1.4, light = pale(F), rail: Col = light ? 'concrete' : 'bronze';
  box(s, 'concrete', F, t0, t1, y - 0.22, y, 0, D);
  box(s, rail, F, t0, t1, y + 1.0, y + 1.05, D - 0.06, D);
  const n = Math.max(2, Math.round((t1 - t0) / 0.75));
  for (let k = 0; k <= n; k++) { const t = t0 + 0.03 + (t1 - t0 - 0.06) * k / n; box(s, rail, F, t - 0.02, t + 0.02, y, y + 1.0, D - 0.05, D - 0.01); }
  for (const t of [t0 + 0.03, t1 - 0.03]) box(s, rail, F, t - 0.02, t + 0.02, y + 1.0, y + 1.05, 0.05, D);
}

/** Whether a frame faces south-east to south-west (bearing 100-250 deg): the tower's pale grey brick fronts. */
const pale = (F: Frame) => { const b = (Math.atan2(F.n[0], -F.n[1]) * 180 / Math.PI + 360) % 360; return b > 100 && b < 250; };

/** Pale grey brick on the tower's south-east and south-west fronts (2025 crops), dark grey-brown on the rest and on the low wing. */
function col(w: Surf): Col {
  const r = w.rings[0], ys = r.map(p => p[1]);
  if (Math.max(...ys) < 17) return 'brick';
  let nx = 0, nz = 0;
  for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length]; nx += (a[1] - c[1]) * (a[2] + c[2]); nz += (a[0] - c[0]) * (a[1] + c[1]); }
  const l = Math.hypot(nx, nz);
  if (l < 1e-9) return 'brick';
  // the outward normal, as ijdock-builder faces() takes it from the same Newell sum
  return pale({origin: [0, 0], tangent: [0, 0], n: [nx / l, nz / l]}) ? 'stone' : 'brick';
}

/**
 * Join the off-ring faces that share a plane (the tower's south-west front comes as a 5.7 m piece under an 11.7 m one) into one
 * frame over their union: cut one by one, the first piece's windows took the merged wall and the second found none. Ring edges
 * are kept as they are. Pure.
 */
export function joinCoplanar(fs: Face[]): Face[] {
  const out: Face[] = [];
  for (const f of fs) {
    if (f.edge !== null) { out.push(f); continue; }
    const g = out.find(o => o.edge === null && o.F.n[0] * f.F.n[0] + o.F.n[1] * f.F.n[1] > 0.999
      && Math.abs((f.F.origin[0] - o.F.origin[0]) * o.F.n[0] + (f.F.origin[1] - o.F.origin[1]) * o.F.n[1]) < 0.1);
    if (!g) { out.push({...f, F: {...f.F}}); continue; }
    const tOf = (x: number, z: number) => (x - g.F.origin[0]) * g.F.tangent[0] + (z - g.F.origin[1]) * g.F.tangent[1];
    const a = tOf(f.F.origin[0], f.F.origin[1]), b = a + f.len * (f.F.tangent[0] * g.F.tangent[0] + f.F.tangent[1] * g.F.tangent[1]);
    const t0 = Math.min(0, a, b), t1 = Math.max(g.len, a, b);
    g.F = {...g.F, origin: [g.F.origin[0] + g.F.tangent[0] * t0, g.F.origin[1] + g.F.tangent[1] * t0]};
    g.len = t1 - t0; g.low = Math.min(g.low, f.low); g.top = Math.max(g.top, f.top);
  }
  return out;
}

export function buildJohnBlankensteinToren(_w: number, _d: number, b: BuildingTools) {
  const s = new Soup();
  let surfaces: Surf[] = SRC.surfaces;
  const fs: Face[] = joinCoplanar(faces(SRC));
  for (const f of fs) surfaces = mergePlaneWalls(surfaces, f.F, {planeTol: 0.08});
  surfaces = weldTJunctions(surfaces);
  const merged = surfaces;
  const roofAt = (F: Frame, t: number, o: number) => roofHeightAt(SRC.surfaces, F.origin[0] + F.tangent[0] * t + F.n[0] * o, F.origin[1] + F.tangent[1] * t + F.n[1] * o);
  for (const f of fs) {
    if (f.top - f.low < 3 || f.len < 2.5) continue;
    const wins = towerGrid(f.len, f.low, f.top).filter(w => inOneWall(surfaces, f.F, w)
      && ![w.t0 + 0.05, w.t1 - 0.05].some(t => { const h = roofAt(f.F, t, 0.4); return h !== null && h > w.y0 - 0.2 && h < f.top - 0.5; }));  // a lower roof in front, not the wall's own
    const r = cut(s, surfaces, f.F, wins, col);
    surfaces = r.rest;
    // balconies: seeded per front, at bay centres, end bays more often (the photos' corner balconies)
    if (f.edge === null || f.len < 8) continue;
    const rnd = rng(17 + f.edge * 31), n = Math.floor((f.len - 0.5) / BAY), c0 = (f.len - (n - 1) * BAY) / 2;
    for (const fl of floors(f.low, f.top)) for (let k = 0; k < n; k++) {
      const end = k === 0 || k === n - 1;
      if (rnd() > (end ? 0.45 : pale(f.F) ? 0.3 : 0.12)) continue;
      const tc = c0 + BAY * k;
      let t0 = tc - 1.4, t1 = tc + 1.4;
      // the end bays' balconies run 1.1 m past the tower corner (2025 north-east and north-west crops)
      if (k === 0) t0 = Math.min(t0, -1.1);
      if (k === n - 1) t1 = Math.max(t1, f.len + 1.1);
      // nothing over a lower roof in front, and only on wall that stands there (not over a setback's terrace)
      if ([t0, tc, t1].some(t => { const h = roofAt(f.F, t, 1.0); return h !== null && h > fl - 0.5; })) continue;
      if (!inOneWall(merged, f.F, {t0: Math.max(0.2, t0), t1: Math.min(f.len - 0.2, t1), y0: fl - 0.4, y1: fl + 1.2}, true)) continue;
      balcony(s, f.F, t0, t1, fl);
    }
  }
  addShell(b, {surfaces: surfaces as Surface[], nativeRing: SRC.nativeRing}, {wall: 'brick', roof: 'slate', wallFor: w => col(w as Surf), roofFor: () => 'slate'});
  s.flush(b);
}
