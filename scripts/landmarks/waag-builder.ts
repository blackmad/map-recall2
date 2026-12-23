import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {band, face, flushFaces, geom, opening, planFrame, resetFaces, slab, sub, type Col, type Face, type FR, type OpenOpts, type P2} from './modern-front-kit';
import {archBand, archSlab, letters, poly, setSink} from './nearbar-kit';
import {gableWall} from './shell-gable-fit';

/**
 * De Waag (Sint-Antoniespoort, 1488; weigh house from 1617), Nieuwmarkt. Rebuilt 22 Dec 2026 from the city's street panoramas laid
 * on a metre grid through each wall: TMX7316010203-002031_pano_0000_000026 (rear, 2021), TMX7316010203-001660_pano_0000_002065 and
 * _002061 (front and south-east corner, 2020), recording_2025-06-17_08-04-10_03657 (east side), recording_2025-07-03_03-29-47_02924
 * and _02928 (west side). The plan is the BAG outline; tower, spire and eaves heights agree with 3DBAG within 0.4 m.
 *
 * Plan axes: u along bearing 154 (towards the terrace front), v along bearing 64, from the middle of the building.
 *  - two great side towers, round at the foot and eight-sided from 5.9 m, under tall eight-sided slate roofs;
 *  - the terrace front: three big cross windows, zinc canopy, two round turrets that turn eight-sided with white corner stones and a
 *    corbelled arcade, under steep lead spires;
 *  - the rear: the old city gate, a gable wall with four floors of windows and a dark stone attic, two plain eight-sided turrets;
 *  - the great octagonal lantern in the middle: a slate-clad drum with windows and the tallest spire.
 */
const C0: P2 = [-2.565, -4.815];
const along = (bearing: number): P2 => [Math.sin(bearing * Math.PI / 180), -Math.cos(bearing * Math.PI / 180)];
const {A, fr} = planFrame(C0, along(154), along(64));

/** Names only; the colours are measured in material-slot-tags.ts. */
const BRICK: Col = 'brick', STONE: Col = 'sandstone', WHITE: Col = 'stone', DARK_STONE: Col = 'greyBrick', SLATE: Col = 'slate', LEAD: Col = 'copper', RED: Col = 'red', SHUTTER: Col = 'pink'; // both drawn red: gates are doors, shutters are painted boards (material-slot-tags.ts)
const CROSS: OpenOpts = {depth: 0.24, cols: 2, edge: 0.1, bar: 0.09, sill: WHITE};

const ringOf = (n: number, [u, v]: P2, apothem: number): P2[] => Array.from({length: n}, (_, i) => {
  const a = (i - 0.5) * 2 * Math.PI / n, r = apothem / Math.cos(Math.PI / n);
  return [u + r * Math.cos(a), v + r * Math.sin(a)];
});
/** The sides of a ring; side `i` of an n-sided one looks along angle i * 360 / n from the u axis towards the v axis. */
const sidesOf = (ring: P2[]): FR[] => ring.map((p, i) => fr(p, ring[(i + 1) % ring.length]));

/** A closed tier between two rings of the same number of corners. */
function tier(b: BuildingTools, low: P2[], y0: number, high: P2[], y1: number, c: Col) {
  const at = (p: P2, y: number) => { const [x, z] = A(p[0], p[1]); return [x, y, z]; }, v: number[] = [], n = low.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    v.push(...at(low[i], y0), ...at(low[j], y0), ...at(high[j], y1), ...at(low[i], y0), ...at(high[j], y1), ...at(high[i], y1));
    if (i < 1 || i > n - 2) continue;
    v.push(...at(high[0], y1), ...at(high[i], y1), ...at(high[j], y1), ...at(low[0], y0), ...at(low[j], y0), ...at(low[i], y0));
  }
  b.add(geom(v), c);
}
/** An eight-sided spire with lead over its ridges and a ball on top. */
function spire(b: BuildingTools, centre: P2, apothem: number, y0: number, apex: number, c: Col, ball = 0.17) {
  const ring = ringOf(8, centre, apothem), [x, z] = A(centre[0], centre[1]), tip = new T.Vector3(x, apex, z);
  tier(b, ring, y0, ringOf(8, centre, 0.05), apex, c);
  if (c === SLATE) for (const p of ring) {
    const [px, pz] = A(p[0], p[1]), foot = new T.Vector3(px, y0, pz), dir = tip.clone().sub(foot), g = new T.CylinderGeometry(0.05, 0.07, dir.length(), 4);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize()));
    b.add(g, LEAD, (px + x) / 2, (y0 + apex) / 2 + 0.02, (pz + z) / 2);
  }
  b.add(new T.CylinderGeometry(0.04, 0.09, 0.7, 6), LEAD, x, apex + 0.25, z);
  b.add(new T.SphereGeometry(ball, 8, 6), LEAD, x, apex + 0.55, z);
}
const cornice = (b: BuildingTools, n: number, centre: P2, apothem: number, y: number) => {
  tier(b, ringOf(n, centre, apothem + 0.1), y - 0.62, ringOf(n, centre, apothem + 0.12), y - 0.4, WHITE);
  tier(b, ringOf(n, centre, apothem + 0.14), y - 0.4, ringOf(n, centre, apothem + 0.42), y, WHITE);
};
const shutters = (b: BuildingTools, F: FR, t: number, y: number, w: number, h: number, which: (-1 | 1)[] = [-1, 1]) => {
  for (const s of which) slab(b, F.f, t + s * (w / 2 + 0.33), y, 0.58, h, 0.07, SHUTTER, 0.02);
};
/** A cross window, its lower half behind red shutters folded back on the wall. */
function crossWindow(b: BuildingTools, F: Face, t: number, y: number, w: number, h: number, which: (-1 | 1)[] = [-1, 1], cols = 2) {
  opening(b, F, t, y, w, h, {...CROSS, cols, bars: [h * 0.52]});
  if (which.length) shutters(b, F, t, y + 0.02, w, h * 0.5, which);
}
/** Gates and doorways stand on the wall instead of in it: where the stone courses stop for them. */
const doors = new Map<FR, {t0: number; t1: number; y0: number; y1: number}[]>();
const doorAt = (F: FR, t: number, w: number, h: number) => doors.set(F, [...(doors.get(F) ?? []), {t0: t - w / 2, t1: t + w / 2, y0: 0, y1: h}]);
/** The narrow stone courses in the brickwork, stopping at the openings. */
function courses(b: BuildingTools, F: Face, ys: number[]) {
  for (const y of ys) {
    const cuts = [...F.holes, ...(doors.get(F) ?? [])].filter(h => h.y0 < y + 0.14 && h.y1 > y).sort((p, q) => p.t0 - q.t0);
    let from = 0;
    for (const h of [...cuts, {t0: F.len, t1: F.len}]) { if (h.t0 - from > 0.12) band(b, F, from, h.t0, y, y + 0.14, 0.04, STONE, [false, false]); from = h.t1; }
  }
}
/** The gate: a round arch of heavy stone, a glazed front set in the dark, two tall red doors folded back. */
function gate(b: BuildingTools, F: FR, t: number, w: number, h: number) {
  doorAt(F, t, w + 0.4, h + 0.2);
  archBand(b, F.f, t, 0, w + 1.0, h + 0.5, 0.5, 0.2, STONE, 0, 12);
  archSlab(b, F.f, t, 0, w, h, 0.05, 'glass', 0, 12);
  const spring = h - w / 2;
  slab(b, F.f, t, spring - 0.3, w, 0.28, 0.16, 'dark');
  for (const s of [-1, 1]) slab(b, F.f, t + s * w * 0.36, 0, w * 0.26, spring - 0.3, 0.12, 'dark');
  for (const s of [-1, 0, 1]) slab(b, F.f, t + s * w * 0.2, 0, 0.09, 2.3, 0.14, RED);
  slab(b, F.f, t, 2.25, w * 0.46, 0.1, 0.14, RED);
  for (const x of [-0.5, 0, 0.5]) slab(b, F.f, t + x * w * 0.5, spring, 0.06, Math.sqrt(1 - x * x / 4) * w / 2 - 0.05, 0.1, 'dark');
  for (const s of [-1, 1]) {
    slab(b, F.f, t + s * (w / 2 + 0.72), 0.12, 1.34, spring + 0.1, 0.1, RED, 0.2);
    for (const y of [0.6, spring - 0.5]) slab(b, F.f, t + s * (w / 2 + 0.62), y, 1.05, 0.08, 0.05, 'dark', 0.3);
  }
}
/** A stone doorway with a red round-headed door. */
function doorway(b: BuildingTools, F: FR, t: number, w: number, h: number) {
  doorAt(F, t, w + 0.3, h + 0.15);
  archBand(b, F.f, t, 0, w + 0.6, h + 0.3, 0.3, 0.2, STONE, 0, 8);
  archSlab(b, F.f, t, 0, w, h, 0.08, RED, 0, 8);
  slab(b, F.f, t, 0, 0.05, h - 0.1, 0.11, 'dark');
}

/** A great side tower; `out` is +1 (east) or -1 (west). */
function greatTower(b: BuildingTools, out: 1 | -1) {
  const centre: P2 = out > 0 ? [1.72, 7.75] : [1.74, -7.45], foot = ringOf(20, centre, 3.66), upper = ringOf(8, centre, 3.6), top = 12.7;
  const free = (F: FR) => out * ((F.f.origin[0] + F.f.tangent[0] * F.len / 2 - C0[0]) * along(64)[0] + (F.f.origin[1] + F.f.tangent[1] * F.len / 2 - C0[1]) * along(64)[1]) > 5.6;
  const low = sidesOf(foot).map(F => free(F) ? face(F, 0, 5.95, BRICK) : null), high = sidesOf(upper).map(F => free(F) ? face(F, 5.9, top - 0.4, BRICK) : null);
  tier(b, ringOf(8, centre, 3.45), 5.75, upper, 5.95, BRICK);
  if (out > 0) {
    // side 2 of 20 looks 36 degrees off the terrace front: the red door under its carved tablet
    const door = low[2]!;
    doorway(b, door, door.len / 2, 0.95, 2.0);
    slab(b, door.f, door.len / 2, 2.75, 1.15, 0.5, 0.12, STONE);
    slab(b, door.f, door.len / 2, 2.85, 0.95, 0.3, 0.17, WHITE);
  } else {
    const F = low[14]!;
    crossWindow(b, F, F.len / 2, 1.3, 0.95, 1.95, [-1]);
  }
  for (const F of low) if (F) courses(b, F, [0.95, 3.05, 4.05, 5.35]);
  for (const k of out > 0 ? [1, 2, 3] : [5, 6, 7]) {
    const F = high[k]!, mid = F.len / 2;
    if (out > 0) {
      opening(b, F, mid, 7.0, 0.85, 1.75, {depth: 0.24, cols: 2, rows: 3, edge: 0.08, bar: 0.05, sill: WHITE});
      archSlab(b, F.f, mid, 8.75, 1.0, 0.5, 0.05, 'greyBrick', 0, 6);
      shutters(b, F, mid, 7.02, 0.85, 1.0, k === 1 ? [-1] : [1]);
    } else crossWindow(b, F, mid, 7.65, 1.3, 2.0);
    opening(b, F, mid, 10.75, 1.05, 1.1, {depth: 0.18, cols: 2, edge: 0.12, bar: 0.1, sill: WHITE});
    for (const t of [0.35, F.len - 0.35]) slab(b, F.f, t, 9.2, 0.07, 0.9, 0.06, 'dark');
  }
  for (const F of high) if (F) for (const t of [0.05, F.len - 0.05]) slab(b, F.f, t, top - 0.95, 0.3, 0.35, 0.22, STONE);
  cornice(b, 8, centre, 3.6, top);
  spire(b, centre, 4.05, top, 20.0, SLATE);
}

/** The round turrets beside the terrace: eight-sided above 6 m, white corner stones, a scalloped arcade, a steep lead spire. */
function frontTurret(b: BuildingTools, centre: P2, east: boolean) {
  const r = 1.68, top = 11.3, upper = ringOf(8, centre, r + 0.06), foot = sidesOf(ringOf(16, centre, r)).map(F => face(F, 0, 6.05, BRICK));
  if (east) {
    const F = foot[15];
    doorway(b, F, F.len / 2, 0.62, 1.75);
    for (const s of [-1, 1]) slab(b, F.f, F.len / 2 + s * 0.44, 0, 0.22, 2.2, 0.26, STONE);
    slab(b, F.f, F.len / 2, 2.15, 1.35, 0.2, 0.34, STONE);
    poly(b, F.f, F.len / 2, 2.35, [[-0.6, 0], [0.6, 0], [0.42, 0.3], [0.2, 0.34], [0.16, 0.6], [-0.16, 0.6], [-0.2, 0.34], [-0.42, 0.3]], 0.22, STONE);
  }
  for (const F of foot) courses(b, F, [0.9, 1.7, 2.6, 3.4, 4.3, 5.1]);
  tier(b, ringOf(8, centre, r - 0.1), 5.8, upper, 6.12, STONE);
  sidesOf(upper).forEach((S, k) => {
    const F = face(S, 6.12, top - 0.4, BRICK), n = 4, step = F.len / n, outline: P2[] = [[0, 10.75], [0, 9.75]];
    if (k % 2 === (east ? 0 : 1)) { archSlab(b, F.f, F.len / 2, 8.1, 0.34, 0.95, 0.05, 'dark', 0, 5); archBand(b, F.f, F.len / 2, 8.1, 0.54, 1.05, 0.1, 0.09, BRICK, 0, 5); }
    else slab(b, F.f, F.len / 2, 8.1, 0.1, 0.75, 0.05, 'dark');
    courses(b, F, [6.75, 7.75, 9.3]);
    for (let i = 0; i < 5; i++) for (const s of [0, 1]) {
      const w = i % 2 ? 0.17 : 0.32;
      slab(b, F.f, s ? F.len - w / 2 : w / 2, 6.3 + i * 0.58, w, 0.3, 0.05, STONE);
    }
    for (let i = 0; i < n; i++) for (const [a, c] of [[0.12, 0], [0.12, 0.12], [0.3, 0.33], [0.5, 0.4], [0.7, 0.33], [0.88, 0.12], [0.88, 0], [1, 0]]) outline.push([(i + a) * step, 9.75 + c]);
    outline.push([F.len, 10.75]);
    poly(b, F.f, 0, 0, outline.slice().reverse(), 0.13, BRICK);
  });
  cornice(b, 8, centre, r + 0.06, top);
  spire(b, centre, 1.5, top, 16.8, LEAD, 0.2);
  tier(b, ringOf(8, centre, 2.1), top, ringOf(8, centre, 1.45), top + 0.45, LEAD);
}

/** The plain turrets at the gate side. */
function rearTurret(b: BuildingTools, centre: P2, east: boolean) {
  const r = 1.72, top = 13.2;
  sidesOf(ringOf(8, centre, r)).forEach((S, k) => {
    const F = face(S, 0, top - 0.4, BRICK), mid = F.len / 2, outward = east ? [2, 3, 4].includes(k) : [4, 5, 6].includes(k);
    if (!outward) return;
    if (!east && k === 5) doorway(b, F, mid, 0.8, 2.1);
    courses(b, F, [1.9, 4.2]);
    if (east) {
      porthole(b, F, mid, 12.0, 0.3);
      for (const y of [6.3, 8.6]) { slab(b, F.f, mid, y, 0.62, 0.85, 0.05, SHUTTER); slab(b, F.f, mid, y - 0.08, 0.8, 0.08, 0.1, STONE); }
      if (k === 3) opening(b, F, mid, 4.6, 0.45, 0.7, {depth: 0.2, rows: 2, frame: 'dark'});
    } else {
      if (k === 4) opening(b, F, mid, 4.7, 0.6, 0.9, {depth: 0.2, frame: 'red', cols: 2});
      for (const y of [8.4, 9.3]) slab(b, F.f, mid + (y > 9 ? 0.3 : -0.3), y, 0.14, 0.42, 0.05, 'dark');
    }
  });
  cornice(b, 8, centre, r, top);
  spire(b, centre, r + 0.38, top, 16.9, LEAD, 0.2);
}
function porthole(b: BuildingTools, F: FR, t: number, y: number, r: number) {
  const ring = new T.TorusGeometry(r, 0.07, 5, 14), glass = new T.CylinderGeometry(r, r, 0.05, 14).rotateX(Math.PI / 2), turn = Math.atan2(F.f.n[0], F.f.n[1]);
  const at = (o: number): [number, number, number] => [F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * o, y, F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * o];
  b.add(ring, RED, ...at(0.03), turn);
  b.add(glass, 'glass', ...at(0.02), turn);
}

/** The roofs of the weigh house (terrace side) and of the gate house, and the attic over the gate. */
function roofs(b: BuildingTools) {
  const rect = (u0: number, u1: number, v0: number, v1: number): P2[] => [[u1, v0], [u1, v1], [u0, v1], [u0, v0]];
  tier(b, rect(0.25, 11.72, -6.35, 6.75), 10.3, rect(4.6, 6.9, -1.6, 2.6), 16.5, SLATE);
  for (const [u, v] of rect(4.6, 6.9, -1.6, 2.6)) { const [x, z] = A(u, v); b.add(new T.ConeGeometry(0.1, 0.9, 5), LEAD, x, 16.9, z); }
  // the gate house: two easy slopes, a steep little hipped roof across them behind the attic
  const at = (u: number, v: number, y: number) => { const [x, z] = A(u, v); return [x, y, z]; };
  for (const s of [-1, 1]) {
    const q = [at(-11.1, s * 7.45, 11.4), at(1.2, s * 7.45, 11.4), at(1.2, 0, 15.2), at(-11.1, 0, 15.2)], o = s < 0 ? [0, 1, 2, 3] : [1, 0, 3, 2];
    b.add(geom([...q[o[0]], ...q[o[1]], ...q[o[2]], ...q[o[0]], ...q[o[2]], ...q[o[3]]]), SLATE);
  }
  b.add(geom([...at(1.2, -7.4, 11.4), ...at(1.2, 7.4, 11.4), ...at(1.2, 0, 15.2)]), SLATE);
  tier(b, rect(-10.75, -6.4, -3.6, 3.6), 13.2, rect(-8.7, -8.5, -1.3, 1.3), 16.7, SLATE);
  for (const v of [-1.3, 1.3]) { const [x, z] = A(-8.6, v); b.add(new T.ConeGeometry(0.1, 0.9, 5), LEAD, x, 17.1, z); }
  const rear = fr([-11.15, 7.07], [-11.15, -7.07]);
  gableWall(b, rear.f, [[0, 11.3], [rear.len, 11.3], [rear.len, 11.45], [rear.len / 2 + 3.2, 13.85], [rear.len / 2 - 3.2, 13.85], [0, 11.45]], 0.4, BRICK, 0, [{s: rear.len / 2, w: 3.0, y: [11.3, 12.95], depth: 0.24}]);
  const mid = rear.len / 2;
  slab(b, rear.f, mid, 13.8, 6.3, 0.4, 0.3, DARK_STONE, 0);
  slab(b, rear.f, mid, 14.2, 5.9, 0.85, 0.12, BRICK, 0);
  for (const s of [-1, -0.33, 0.33, 1]) slab(b, rear.f, mid + s * 2.75, 14.2, 0.42, 0.85, 0.24, DARK_STONE, 0);
  slab(b, rear.f, mid, 15.05, 6.6, 0.2, 0.5, DARK_STONE, 0);
  slab(b, rear.f, mid, 15.25, 6.3, 0.25, 0.36, DARK_STONE, 0);
  const back = {f: {...rear.f, origin: [rear.f.origin[0] - rear.f.n[0] * 0.45, rear.f.origin[1] - rear.f.n[1] * 0.45] as P2}, len: rear.len};
  slab(b, back.f, mid, 13.4, 5.9, 2.05, 0.42, BRICK, 0);
  for (const s of [-1, 0, 1]) {
    const x = rear.f.origin[0] + rear.f.tangent[0] * (mid + s * 2.85) + rear.f.n[0] * 0.1, z = rear.f.origin[1] + rear.f.tangent[1] * (mid + s * 2.85) + rear.f.n[1] * 0.1;
    b.box(x, 15.5, z, 0.4, 0.35, 0.4, DARK_STONE, Math.atan2(rear.f.n[0], rear.f.n[1]));
    b.add(new T.SphereGeometry(0.27, 8, 6), DARK_STONE, x, 16.08, z);
  }
}

/** A dormer on a slope that rises inward from `F` at `pitch` from height `eaves`. */
function dormer(b: BuildingTools, F: FR, t: number, eaves: number, pitch: number, y: number, w: number, h: number, side: Col, withShutters = false) {
  const back = (y - 0.45 - eaves) / pitch, turn = Math.atan2(F.f.n[0], F.f.n[1]), deep = (h + 0.65) / pitch + 0.15, wide = w + 0.4, n = F.f.n;
  const D: FR = {f: {origin: [F.f.origin[0] - n[0] * back, F.f.origin[1] - n[1] * back], tangent: F.f.tangent, n}, len: F.len};
  const front = face(sub(D, t - wide / 2, wide), y - 0.55, y + h + 0.25, WHITE);
  opening(b, front, wide / 2, y, w + 0.16, h + 0.1, {depth: 0.12, cols: 2, rows: 2, edge: 0.08, bar: 0.08});
  slab(b, D.f, t, y - 0.55, wide, h + 0.8, deep - 0.16, side, -deep);
  slab(b, D.f, t, y + h + 0.22, wide + 0.3, 0.14, deep + 0.25, WHITE, -deep);
  poly(b, D.f, t, y + h + 0.36, [[-wide / 2 - 0.1, 0], [wide / 2 + 0.1, 0], [wide * 0.2, 0.26], [0.05, 0.75], [-0.05, 0.75], [-wide * 0.2, 0.26]], deep + 0.1, LEAD, -deep);
  const x = D.f.origin[0] + D.f.tangent[0] * t + n[0] * 0.05, z = D.f.origin[1] + D.f.tangent[1] * t + n[1] * 0.05;
  b.add(new T.SphereGeometry(0.1, 6, 5), LEAD, x, y + h + 1.2, z, turn);
  if (withShutters) shutters(b, D, t, y, w + 0.3, h * 0.55);
}

/** The slate-clad drum and the great spire over the middle of the building. */
function lantern(b: BuildingTools) {
  const centre: P2 = [-2.8, 0.45], drum = ringOf(8, centre, 3.35), sides = sidesOf(drum);
  tier(b, drum, 11.5, drum, 15.75, SLATE);
  for (const k of [2, 6]) {
    const F = sides[k], mid = F.len / 2;
    slab(b, F.f, mid, 13.75, 1.25, 1.6, 0.07, 'frame'); slab(b, F.f, mid, 13.87, 1.0, 1.36, 0.1, 'glass'); slab(b, F.f, mid, 13.87, 0.08, 1.36, 0.15, 'frame'); slab(b, F.f, mid, 14.5, 1.0, 0.08, 0.15, 'frame');
  }
  cornice(b, 8, centre, 3.4, 16.2);
  spire(b, centre, 3.85, 16.2, 25.4, SLATE, 0.2);
  const eaves = sidesOf(ringOf(8, centre, 3.85)), pitch = (25.4 - 16.2) / 3.85;
  for (const k of [0, 2, 4, 6]) dormer(b, eaves[k], eaves[k].len / 2, 16.2, pitch, 17.5, 0.85, 1.9, LEAD);
  const [x, z] = A(centre[0], centre[1]);
  b.add(new T.CylinderGeometry(0.03, 0.03, 2.2, 5), 'dark', x, 27.0, z);
  b.box(x + 0.3, 27.55, z, 0.6, 0.4, 0.03, 'gold');
}

function terraceFront(b: BuildingTools) {
  const F = face(fr([11.38, -5.9], [11.38, 6.3]), 0, 10.0, BRICK), v = (at: number) => at + 5.9;
  for (const at of [-2.45, 0.3, 3.05]) crossWindow(b, F, v(at), 6.55, 1.6, 2.35);
  opening(b, F, v(0.3), 0.12, 2.9, 3.18, {depth: 0.24, cols: 3, bars: [2.3], frame: 'dark', edge: 0.1, sill: false});
  for (const at of [-1.95, 2.55]) {
    slab(b, F.f, v(at), 0.1, 1.45, 3.2, 0.1, RED, 0.02);
    for (const y of [0.6, 2.7]) slab(b, F.f, v(at), y, 1.2, 0.08, 0.05, 'dark', 0.12);
  }
  courses(b, F, [0.9, 1.7, 2.6, 6.2, 7.6, 9.2]);
  band(b, F, 0, F.len, 9.95, 10.3, 0.34, WHITE);
  // the zinc canopy: a slope to a lip 2.7 m out, its two hipped ends, a white fascia with the name, four thin posts
  const at = (t: number, y: number, o: number) => [F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * o, y, F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * o];
  const a = v(-3.75), c = v(4.4), a1 = v(-5.0), c1 = v(5.6), high = 5.5, low = 3.75, out = 2.7;
  b.add(geom([...at(a, high, 0), ...at(a1, low, out), ...at(c1, low, out), ...at(a, high, 0), ...at(c1, low, out), ...at(c, high, 0)]), LEAD);
  b.add(geom([...at(a, high, 0), ...at(a1, low, 0), ...at(a1, low, out)]), LEAD);
  b.add(geom([...at(c, high, 0), ...at(c1, low, out), ...at(c1, low, 0)]), LEAD);
  b.add(geom([...at(a1, low, 0), ...at(c1, low, 0), ...at(c1, low, out), ...at(a1, low, 0), ...at(c1, low, out), ...at(a1, low, out)]), 'dark');
  for (let k = 0; k <= 9; k++) {
    const p = new T.Vector3(...at(a + (c - a) * k / 9, high + 0.03, 0) as [number, number, number]), q = new T.Vector3(...at(a1 + (c1 - a1) * k / 9, low + 0.03, out) as [number, number, number]), d = q.clone().sub(p);
    b.add(new T.CylinderGeometry(0.03, 0.03, d.length(), 4).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())), LEAD, (p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2);
  }
  slab(b, F.f, (a1 + c1) / 2, low - 0.3, c1 - a1 + 0.1, 0.34, 0.12, WHITE, out - 0.06);
  letters(b, F.f, 'IN DE WAAG', (a1 + c1) / 2, low - 0.23, out + 0.07, 0.03, 0.02, 'dark');
  for (const t of [a1 + 0.3, a1 + 3.4, c1 - 3.4, c1 - 0.3]) slab(b, F.f, t, 0, 0.09, low - 0.28, 0.09, 'dark', out - 0.15);
}

function gateFront(b: BuildingTools) {
  const F = face(fr([-11.15, 7.07], [-11.15, -7.07]), 0, 11.3, BRICK), mid = F.len / 2;
  gate(b, F, mid, 2.5, 5.2);
  crossWindow(b, F, mid, 6.9, 3.0, 2.6, [-1, 1], 4);
  for (const s of [-1, 1] as const) {
    const t = mid + s * 4.1;
    crossWindow(b, F, t, 1.1, 1.45, 2.4, s < 0 ? [-1] : []);
    crossWindow(b, F, t, 4.35, 1.45, 2.05, [s]);
    crossWindow(b, F, t, 7.25, 1.45, 2.05, [s]);
    opening(b, F, t, 10.05, 1.45, 0.95, {...CROSS, cols: 2});
  }
  // the attic window is cut through the wall below and the gable above it: one frame over both
  opening(b, F, mid, 10.45, 3.0, 0.85, {depth: 0.24, edge: 0, cols: 1, sill: WHITE});
  for (let k = 0; k <= 4; k++) slab(b, F.f, mid - 1.45 + k * 0.725, 10.45, 0.1, 2.5, 0.09, 'frame', -0.21);
  for (const y of [10.45, 11.75, 12.85]) slab(b, F.f, mid, y, 3.0, 0.1, 0.09, 'frame', -0.21);
  shutters(b, F, mid, 10.5, 3.0, 1.25);
  courses(b, F, [1.9, 4.15, 6.6]);
}

function longSides(b: BuildingTools) {
  // east, from the terrace corner to the gate corner; the great tower covers u -1.9 to 5.3
  const south = face(fr([11.38, 6.41], [3.0, 6.41]), 0, 10.0, BRICK), north = face(fr([0.5, 7.07], [-11.15, 7.07]), 0, 11.0, BRICK), e = (u: number) => 0.5 - u;
  for (const u of [8.35, 6.25]) crossWindow(b, south, 11.38 - u, 1.15, 1.25, 1.55, [-1]);
  gate(b, north, e(-5.35), 2.5, 5.0);
  crossWindow(b, north, e(-4.1), 7.2, 1.35, 2.1, []);
  crossWindow(b, north, e(-6.0), 7.2, 1.35, 2.1, [1]);
  for (const u of [-7.85, -9.55]) porthole(b, north, e(u), 7.9, 0.3);
  poly(b, north.f, e(-5.9), 10.1, [[-0.3, 0.7], [-0.3, 0.2], [0, 0], [0.3, 0.2], [0.3, 0.7]], 0.08, STONE);
  // west, from the gate corner to the terrace corner
  const gateSide = face(fr([-11.15, -7.05], [0.5, -7.05]), 0, 11.0, BRICK), weigh = face(fr([3.0, -6.03], [11.38, -6.03]), 0, 10.0, BRICK), w = (u: number) => u + 11.15;
  gate(b, gateSide, w(-5.35), 2.5, 5.0);
  crossWindow(b, gateSide, w(-5.7), 7.2, 1.35, 2.1, [-1]);
  crossWindow(b, gateSide, w(-3.4), 7.2, 1.35, 2.1, [-1]);
  for (const u of [6.45, 8.55]) crossWindow(b, weigh, u - 3, 4.4, 1.35, 1.75);
  for (const F of [south, weigh]) { courses(b, F, [0.8, 3.6, 5.9]); band(b, F, 0, F.len, 9.95, 10.3, 0.34, WHITE); }
  for (const F of [north, gateSide]) { courses(b, F, [0.8, 6.3]); band(b, F, 0, F.len, 10.95, 11.4, 0.36, WHITE); }
  dormer(b, fr([11.38, 6.75], [3, 6.75]), 11.38 - 7.6, 10.3, 1.49, 11.1, 1.2, 1.75, SLATE, true);
  dormer(b, fr([3, -6.35], [11.38, -6.35]), 7.6 - 3, 10.3, 1.305, 11.1, 1.2, 1.75, SLATE, true);
  dormer(b, north, e(-8.6), 11.4, 0.52, 12.0, 0.6, 0.75, SLATE);
  // the tall chimney beside the east tower, under a copper cap
  const [x, z] = A(-2.45, 6.65), turn = Math.atan2(north.f.n[0], north.f.n[1]);
  b.box(x, 11.0, z, 0.95, 6.4, 0.75, BRICK, turn);
  for (const y of [12.4, 13.5, 14.6, 15.7]) b.box(x, y, z, 1.03, 0.08, 0.83, 'dark', turn);
  b.box(x, 17.4, z, 1.3, 0.25, 1.1, 'green', turn);
  for (const s of [-1, 1]) for (const q of [-1, 1]) b.box(x + s * 0.4 * north.f.tangent[0] + q * 0.3 * north.f.n[0], 17.65, z + s * 0.4 * north.f.tangent[1] + q * 0.3 * north.f.n[1], 0.12, 0.4, 0.12, 'green', turn);
  b.box(x, 18.05, z, 1.25, 0.12, 1.05, 'green', turn);
}

export function buildWaag(_w: number, _d: number, b: BuildingTools & {mark?: (n: string) => void}) {
  setSink(0.02);
  resetFaces();
  doors.clear();
  terraceFront(b);
  gateFront(b);
  longSides(b);
  greatTower(b, 1);
  greatTower(b, -1);
  frontTurret(b, [11.5, -5.95], false);
  frontTurret(b, [11.5, 6.4], true);
  rearTurret(b, [-11.45, 6.8], true);
  rearTurret(b, [-11.35, -7.1], false);
  roofs(b);
  lantern(b);
  const front = fr([11.72, -6.35], [11.72, 6.75]);
  dormer(b, front, 6.35 + 0.35, 10.3, (16.5 - 10.3) / 4.82, 11.1, 1.3, 1.7, SLATE, true);
  flushFaces(b);
  setSink(0);
}
