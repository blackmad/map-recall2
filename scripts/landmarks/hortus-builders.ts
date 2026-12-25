/**
 * Hortus Botanicus: three separate buildings on their surveyed outlines, read from Gemeente Amsterdam panoramas
 * (2020-09, 2021-01, 2021-03, 2024-12 and 2025-06). No garden, fence or planting.
 *
 *  - Orangery: one-storey white stucco front of eleven bays, the door in the middle, small high windows, three little pediments.
 *  - Palm House: brown brick piers and segmental arches filled with steel glazing, a round corner under a glass cone and lantern.
 *  - Climate House: glass walls under a folded roof of triangular cushions, held by masts and cables that stand above it.
 *
 * Garden sides that no street photo shows follow the same bays (inferred).
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Bow, Front, outline, rect, roof, type Col, type Hole, type P2} from './masonry-front-kit';
import site from './hortus-footprints.json';

type P3 = [number, number, number];
type Kit = {b: BuildingTools};

const native = (p: number[]): P2 => [(p[0] - site.anchor[0]) * 111320 * Math.cos(site.anchor[1] * Math.PI / 180), -(p[1] - site.anchor[1]) * 110540];
const ringOf = (osm: number): P2[] => site.buildings.find(f => f.properties['@id'] === osm)!.geometry.coordinates[0][0].slice(0, -1).map(native);
const lerp = (a: P2, e: P2, f: number): P2 => [a[0] + (e[0] - a[0]) * f, a[1] + (e[1] - a[1]) * f];

/** A horizontal sheet over a plan ring. */
function plate({b}: Kit, ring: P2[], y: number, up: boolean, c: Col) {
  const f: number[] = [];
  for (const t of T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(...p)), [])) {
    const [p, q, r] = t.map(i => ring[i]), ny = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]);
    for (const v of (ny >= 0) === up ? [p, q, r] : [p, r, q]) f.push(v[0], y, v[1]);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f, 3)); g.computeVertexNormals(); b.add(g, c);
}
/** A square bar between two points in space. */
function bar({b}: Kit, p: P3, q: P3, w: number, c: Col) {
  const a = new T.Vector3(...p), d = new T.Vector3(...q).sub(a), g = new T.BoxGeometry(w, d.length(), w);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()));
  const m = a.addScaledVector(d, 0.5); b.add(g, c, m.x, m.y, m.z);
}

// ------------------------------------------------------------------------------------------------ Orangery (Plantage Middenlaan 2)

/** Bay centres from the middle of the long front, both ways; the pediments stand over the door and the second bay from each end. */
const ORANGERY_BAYS = [2.6, 5.0, 7.4, 10.0, 12.6];

function orangeryWindow(F: Front, h: Hole) {
  F.glaze(h, {frame: 'frame', depth: 0.2, lights: 3, transoms: [h.y0 + (h.y1 - h.y0) * 0.33, h.y0 + (h.y1 - h.y0) * 0.66], bar: 0.07});
  F.box(h.t - h.w / 2, h.t + h.w / 2, h.y0 + (h.y1 - h.y0) * 0.66 - 0.05, h.y0 + (h.y1 - h.y0) * 0.66 + 0.06, -0.12, -0.08, 'frame');
}
function garland(F: Front, t0: number, t1: number, y: number) {
  const n = 3, p = (t1 - t0) / n;
  for (let i = 0; i < n; i++) {
    const top: P2[] = [], low: P2[] = [];
    for (let k = 0; k <= 6; k++) { const u = k / 6, s = 4 * u * (1 - u), t = t0 + (i + 0.06 + 0.88 * u) * p; top.push([t, y - 0.15 * s]); low.push([t, y - 0.06 - 0.24 * s]); }
    F.slab([...low, ...top.reverse()], 0, 0.06, 'stone');
  }
  for (let i = 0; i <= n; i++) F.box(t0 + i * p - 0.06, t0 + i * p + 0.06, y - 0.32, y + 0.08, 0, 0.08, 'stone');
}
function orangeryWall(F: Front, windows: number[], doors: number[], w: number) {
  const holes: Hole[] = [...windows.map(t => ({t, w, y0: 2.45, y1: 5.2})), ...doors.map(t => ({t, w: 1.35, y0: 0.05, y1: 4.35}))];
  F.wall([[0, 0], [F.len, 0], [F.len, 6.25], [0, 6.25]], holes, 'white', 0, 0.2);
  const clear = (t0: number, t1: number, f: (a: number, e: number) => void) => {
    let a = t0; for (const d of [...doors].sort((x, y) => x - y)) { f(a, d - 0.95); a = d + 0.95; } f(a, t1);
  };
  clear(0, F.len, (a, e) => { F.box(a, e, 0, 0.38, 0, 0.07, 'greyBrick'); F.box(a, e, 2.12, 2.3, 0, 0.1, 'white'); F.box(a, e, 1.5, 1.6, 0, 0.05, 'white'); });
  for (const h of holes.slice(0, windows.length)) orangeryWindow(F, h);
  for (const t of doors) {
    const h: Hole = {t, w: 1.35, y0: 0.05, y1: 4.35};
    F.patch(t - 0.675, t + 0.675, 0.05, 3.3, -0.2, 'green'); F.patch(t - 0.675, t + 0.675, 3.3, 4.35, -0.2, 'glass');
    F.box(t - 0.675, t + 0.675, 3.22, 3.42, -0.2, -0.08, 'frame'); F.box(t - 0.035, t + 0.035, 3.42, 4.35, -0.2, -0.13, 'frame');
    for (const [y0, y1] of [[0.3, 1.25], [1.45, 2.35], [2.5, 3.1]]) F.box(t - 0.5, t + 0.5, y0, y1, -0.2, -0.15, 'green');
    F.surround(h, 'white', 0.24, 0.09); F.box(t - 1.0, t + 1.0, 4.62, 4.8, 0, 0.2, 'white');
  }
  // pilaster strips between the openings, with their caps
  const at = [...windows.map(t => [t, w / 2]), ...doors.map(t => [t, 1.0])].sort((p, q) => p[0] - q[0]);
  const gaps = [[0, at[0][0] - at[0][1]], ...at.slice(1).map((q, i) => [at[i][0] + at[i][1], q[0] - q[1]]), [at[at.length - 1][0] + at[at.length - 1][1], F.len]];
  for (const [a, e] of gaps) if (e - a > 0.55) { const s = Math.min(0.2, (e - a) * 0.15); F.box(a + (a ? s : 0), e - (e < F.len ? s : 0), 2.3, 4.85, 0, 0.06, 'white'); F.box(a + (a ? s / 2 : 0), e - (e < F.len ? s / 2 : 0), 4.85, 5.05, 0, 0.11, 'white'); }
  F.box(0, F.len, 5.36, 5.46, 0, 0.06, 'white');
}
function pediment({b}: Kit, F: Front, t: number, w: number) {
  const y = 6.68, e = 0.62, top = 1.12, o = 0.12, back = -2.0, h = w / 2, r = h + 0.2;
  F.prism([[t - h, y], [t + h, y], [t + h, y + e], [t, y + top], [t - h, y + e]], back, o, 'sandstone');
  for (const s of [-1, 1]) { const lo = y + e - 0.09; F.prism(s < 0 ? [[t - r, lo], [t, y + top], [t, y + top + 0.14], [t - r, lo + 0.14]] : [[t, y + top], [t + r, lo], [t + r, lo + 0.14], [t, y + top + 0.14]], back, o + 0.16, 'stone'); }
  F.surround({t, w: 0.5, y0: y + 0.32, y1: y + 0.82, rise: 0.25}, 'stone', 0.07, 0.05, o);
  F.box(t - 0.2, t + 0.2, y + top + 0.1, y + top + 0.28, o - 0.3, o + 0.1, 'stone');
  const [x, z] = F.at(t, o - 0.1); b.add(new T.SphereGeometry(0.2, 8, 6).scale(0.9, 1.35, 0.9), 'stone', x, y + top + 0.5, z);
}
function orangery(k: Kit) {
  const r = ringOf(57856456), mid = 14.48;
  // ring order: garden front, east end, street front, west end
  r.forEach((p, i) => {
    const F = new Front(k.b, p, r[(i + 1) % 4]), long = F.len > 20;
    if (long) orangeryWall(F, ORANGERY_BAYS.flatMap(o => [mid - o, mid + o]).sort((a, b) => a - b), [mid], 1.28);
    else orangeryWall(F, [2.15, F.len - 2.15], [], 1.35);
    // fascia, gutter moulding
    F.run([[0, 5.78], [0.08, 5.78], [0.08, 6.1], [0.2, 6.18], [0.2, 6.3], [0.34, 6.42], [0.34, 6.6], [0, 6.6]], -0.34, F.len + 0.34, 'stone');
    if (long) for (const o of [-10, 0, 10]) { pediment(k, F, mid + o, 2.7); garland(F, mid + o - 1.25, mid + o + 1.25, 5.7); }
  });
  const c: P2 = [(r[0][0] + r[2][0]) / 2, (r[0][1] + r[2][1]) / 2], grow = (o: number) => r.map((p, i): P2 => {
    const a = r[(i + 3) % 4], e = r[(i + 1) % 4], u = Math.hypot(p[0] - a[0], p[1] - a[1]), v = Math.hypot(p[0] - e[0], p[1] - e[1]);
    return [p[0] + o * ((p[0] - a[0]) / u + (p[0] - e[0]) / v), p[1] + o * ((p[1] - a[1]) / u + (p[1] - e[1]) / v)];
  });
  const e = grow(0.34), dir: P2 = [(r[1][0] - r[0][0]) / 28.96, (r[1][1] - r[0][1]) / 28.96], half = 14.48 - 3.9;
  plate(k, e, 6.6, false, 'stone'); plate(k, r, 6.25, true, 'stone'); plate(k, r, 0, false, 'greyBrick');
  const ra: P3 = [c[0] - dir[0] * half, 9.65, c[1] - dir[1] * half], rb: P3 = [c[0] + dir[0] * half, 9.65, c[1] + dir[1] * half], q = e.map((p): P3 => [p[0], 6.6, p[1]]);
  roof(k.b, [q[0], q[1], rb, ra], 'slate'); roof(k.b, [q[2], q[3], ra, rb], 'slate'); roof(k.b, [q[1], q[2], rb], 'slate'); roof(k.b, [q[3], q[0], ra], 'slate');
  const lift = (p: P3): P3 => [p[0], p[1] + 0.03, p[2]];
  for (const [p, s] of [[ra, rb], [q[0], ra], [q[3], ra], [q[1], rb], [q[2], rb]] as [P3, P3][]) bar(k, lift(p), lift(s), 0.2, 'slate');
  const ch = lerp([ra[0], ra[2]], [rb[0], rb[2]], 0.24), ang = -Math.atan2(dir[1], dir[0]);
  k.b.box(ch[0], 9.0, ch[1], 0.85, 1.5, 0.7, 'dark', ang); k.b.box(ch[0], 10.5, ch[1], 0.95, 0.1, 0.8, 'greyBrick', ang);
}

// ------------------------------------------------------------------------------------------------ Palm House (1911)

const SILL = 1.1, CROWN = 7.65, EAVES = 8.2;
/** Steel glazing: thin bars, two heavy rails, on a flat wall or on the round corner. */
interface Sheet {patch(a: number, b: number, y0: number, y1: number, o: number, c: Col): void}
function palmGlazing(S: Sheet, h: Hole, lights: number, headAt: (t: number) => number) {
  const a = h.t - h.w / 2, z = -0.26, spring = h.y1 - h.rise!;
  for (let i = 0; i <= lights; i++) {
    const w = i % lights ? 0.04 : 0.07, t = a + h.w * i / lights + (i === 0 ? w : i === lights ? -w : 0);
    S.patch(t - w, t + w, h.y0, headAt(t) - 0.03, z + 0.05, 'concrete');
  }
  const rows = [[2.0, 0.038], [2.85, 0.038], [3.65, 0.09], [4.4, 0.038], [5.15, 0.038], [5.85, 0.09], [6.45, 0.038], [7.0, 0.038]];
  for (const [y, w] of rows) if (y < spring) S.patch(a, a + h.w, y - w, y + w, z + 0.06, 'concrete');
}
function palmPier(F: Front, t: number, w: number) {
  F.box(t - w / 2, t + w / 2, 0, 7.05, 0, 0.16, 'brick');
  F.box(t - w / 2 - 0.05, t + w / 2 + 0.05, 7.05, 7.25, 0, 0.24, 'brick'); F.box(t - w / 2 - 0.1, t + w / 2 + 0.1, 7.25, 7.75, 0, 0.3, 'brick'); F.box(t - 0.1, t + 0.1, 6.45, 7.05, 0.16, 0.26, 'concrete');
}
function gutter(F: Front, t0: number, t1: number) { F.run([[0, 7.98], [0.1, 7.98], [0.3, 8.1], [0.34, 8.3], [0.34, 8.42], [0, 8.42]], t0, t1, 'stone'); }
function palmWall(k: Kit, a: P2, e: P2, windows: [number, number][], doorAt = -1, ends = 0.3) {
  const F = new Front(k.b, a, e), holes = windows.map(([t, w]): Hole => ({t, w, y0: SILL, y1: CROWN, rise: w * 0.2}));
  F.wall([[0, 0], [F.len, 0], [F.len, EAVES], [0, EAVES]], holes, 'brick', 0, 0.26);
  F.box(0, F.len, 0, 0.55, 0, 0.09, 'brick');
  holes.forEach((h, i) => {
    F.face(outline(h), [], -0.26, 'glass');
    const w = h.w / 2, r = (w * w + h.rise! ** 2) / (2 * h.rise!), cy = h.y1 - r;
    palmGlazing(F, h, Math.max(3, Math.round(h.w / 0.52)), t => cy + Math.sqrt(Math.max(0, r * r - (t - h.t) ** 2)));
    F.hood(h, 'brick', 0.3, 0.07);
    if (i === doorAt) {
      F.box(h.t - 0.95, h.t + 0.95, SILL, 3.4, -0.2, -0.06, 'concrete');
      for (const s of [-1, 1]) F.box(h.t + s * 0.46 - 0.36, h.t + s * 0.46 + 0.36, SILL + 0.15, 3.2, -0.06, -0.02, 'glass');
      F.box(h.t - 1.2, h.t + 1.2, 0, 0.55, 0, 0.9, 'stone'); F.box(h.t - 1.1, h.t + 1.1, 0.55, 0.88, 0, 0.5, 'stone');
    }
    F.box(h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05, SILL - 0.2, SILL, 0, 0.14, 'ochre');
  });
  const at = holes.map(h => [h.t - h.w / 2, h.t + h.w / 2]);
  for (let i = 1; i < at.length; i++) { const g = at[i][0] - at[i - 1][1]; if (g > 0.3) palmPier(F, (at[i][0] + at[i - 1][1]) / 2, Math.min(0.55, g - 0.12)); }
  if (ends) for (const t of [ends, F.len - ends]) palmPier(F, t, 0.5);
  return F;
}
function palmHouse(k: Kit) {
  const r = ringOf(57863706), C: P2 = [43.3, 47.95], R = 7.8, on = (deg: number): P2 => [C[0] + R * Math.cos(deg * Math.PI / 180), C[1] + R * Math.sin(deg * Math.PI / 180)];
  const J0 = 178.4, JM = 97.1, J1 = -30.8, p0 = on(J0), p1 = on(J1), n1 = r[43], n2 = r[52];
  // straight walls: south and end of the west wing, its garden side, the inner corner, the garden and street sides of the north wing
  const south = palmWall(k, r[0], p0, [2.2, 6.45, 10.7].map(t => [t, 3.35]).concat([[14.2, 2.1]]) as [number, number][]);
  const west = palmWall(k, r[57], r[0], [[2.3, 2.3], [5.8, 2.3]]);
  const north = palmWall(k, r[56], r[57], [2.6, 6.7, 10.8, 14.6].map(t => [t, 3.2]) as [number, number][], 1);
  const inner = [palmWall(k, r[53], r[54], [], -1, 0), palmWall(k, r[54], r[55], [[1.365, 1.7]], -1, 0), palmWall(k, r[55], r[56], [], -1, 0)];
  const garden = palmWall(k, n2, r[53], [2.4, 6.45, 10.5].map(t => [t, 3.3]) as [number, number][]);
  const end = palmWall(k, n1, n2, [[2.75, 1.7], [5.7, 2.1]], -1, 0);
  palmPier(end, end.len - 0.3, 0.5); palmPier(end, 4.13, 0.45);
  const east = palmWall(k, p1, n1, [[1.95, 2.75], [6.1, 3.4], [10.5, 3.45]]);
  for (const F of [south, west, north, garden, end, east]) gutter(F, F === end || F === west || F === south || F === north ? -0.34 : 0, F.len + (F === end || F === west || F === east ? 0.34 : 0));
  inner.forEach(F => gutter(F, 0, F.len));
  // the round corner: two curved walls that meet in a pier
  const rim: P2[] = [];
  for (const [a, e, windows] of [[J0, JM, [[151.1, 29], [115.1, 29]]], [JM, J1, [[79.1, 29], [43.1, 29], [10.5, 25], [-16, 15]]]] as [number, number, number[][]][]) {
    const half = (a - e) * Math.PI / 360, F = new Front(k.b, on(a), on(e)), W = new Bow(F, 0, F.len, R * (1 - Math.cos(half))), s = (deg: number) => (a - deg) * Math.PI / 180 * R;
    const holes = windows.map(([m, w]): Hole => ({t: s(m), w: w * Math.PI / 180 * R, y0: SILL, y1: CROWN, rise: Math.min(0.85, w * 0.03)}));
    W.wall(0, EAVES, holes, 'brick', 0.26); W.box(0, W.len, 0, 0.55, 0, 0.09, 'brick');
    for (const h of holes) {
      W.sheet(h.t - h.w / 2, h.t + h.w / 2, h.y0, W.head(h), -0.26, 'glass', 0.09);
      palmGlazing(W, h, Math.round(h.w / 0.5), W.head(h));
      const y = W.head(h), sh = (v: number) => y(v) + 0.3, x0 = h.t - h.w / 2, x1 = h.t + h.w / 2;
      W.sheet(x0, x1, y, sh, 0.07, 'brick', 0.09); W.ledge(x0, x1, sh, 0, 0.07, true, 'brick', 0.09); W.ledge(x0, x1, y, 0, 0.07, false, 'brick', 0.09);
      W.box(h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05, SILL - 0.2, SILL, 0, 0.14, 'ochre');
    }
    const edge = [0, ...holes.flatMap(h => [h.t - h.w / 2, h.t + h.w / 2]), W.len];
    for (let i = 0; i < edge.length; i += 2) {
      const first = i === 0, last = i === edge.length - 2, seam = (first && a === JM) || (last && e === JM);
      const x0 = edge[i] + (seam && first ? 0 : 0.14), x1 = edge[i + 1] - (seam && last ? 0 : 0.14); if (x1 - x0 < 0.2) continue;
      W.box(x0, x1, 0, 7.05, 0, 0.16, 'brick'); W.box(x0, x1, 7.05, 7.25, 0, 0.24, 'brick'); W.box(x0, x1, 7.25, 7.75, 0, 0.3, 'brick');
      if (!seam) W.box((x0 + x1) / 2 - 0.1, (x0 + x1) / 2 + 0.1, 6.45, 7.05, 0.16, 0.26, 'concrete');
    }
    W.box(0, W.len, 7.98, 8.12, 0, 0.16, 'stone'); W.box(0, W.len, 8.12, 8.42, 0, 0.36, 'stone');
    const n = Math.round((a - e) / 9); for (let i = 0; i < n; i++) rim.push(on(a + (e - a) * i / n));
  }
  rim.push(p1);
  const ring: P2[] = [r[0], ...rim, n1, n2, r[53], r[54], r[55], r[56], r[57]];
  plate(k, ring, EAVES, true, 'stone'); plate(k, ring, 0.02, false, 'stone');
  // glass roofs over the wings: hipped at the far end, running into the cone
  const RIDGE = 11.35, base = 8.42;
  const wing = (a: P2, e: P2, hip: number) => { // a, e: the far end wall, left and right seen from outside
    const m = lerp(a, e, 0.5), ux = C[0] - m[0], uz = C[1] - m[1], ax = -(e[1] - a[1]), az = e[0] - a[0], l = Math.hypot(ax, az), s = ax * ux + az * uz < 0 ? -1 : 1, dx = s * ax / l, dz = s * az / l, L = ux * dx + uz * dz - 2.4;
    const g = 0.26, tx = (e[0] - a[0]) / l, tz = (e[1] - a[1]) / l, W = l + 2 * g;
    const at = (t: number, v: number, y: number): P3 => [a[0] + tx * (t - g) - dx * g + dx * v, y, a[1] + tz * (t - g) - dz * g + dz * v];
    const A = at(0, 0, base), E = at(W, 0, base), A2 = at(0, L, base), E2 = at(W, L, base), H = at(W / 2, hip, RIDGE), H2 = at(W / 2, L, RIDGE);
    roof(k.b, [A, H, H2, A2], 'copper'); roof(k.b, [E, E2, H2, H], 'copper'); roof(k.b, [A, E, H], 'copper');
    { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([A2, H2, E2].flat(), 3)); g.computeVertexNormals(); k.b.add(g, 'copper'); }
    plate(k, [[A[0], A[2]], [E[0], E[2]], [E2[0], E2[2]], [A2[0], A2[2]]], base, false, 'stone');
    const up = (p: P3): P3 => [p[0], p[1] + 0.05, p[2]];
    bar(k, up(H), up(H2), 0.16, 'concrete'); bar(k, up(A), up(H), 0.12, 'concrete'); bar(k, up(E), up(H), 0.12, 'concrete');
    const n = Math.floor(L / 0.95);
    for (let i = 1; i < n; i++) { const v = i * L / n, f = Math.min(1, v / hip); for (const t of [0, W]) bar(k, up(at(t, v, base)), up(at(t + (W / 2 - t) * f, v, base + (RIDGE - base) * f)), 0.06, 'concrete'); }
    for (let i = 1; i < 8; i++) { const t = i * W / 8, f = 1 - Math.abs(t - W / 2) / (W / 2); bar(k, up(at(t, 0, base)), up(at(t, hip * f, base + (RIDGE - base) * f)), 0.06, 'concrete'); }
    for (const t of [0, W]) bar(k, up(at(t + (W / 2 - t) / 2, hip / 2, (base + RIDGE) / 2)), up(at(t + (W / 2 - t) / 2, L, (base + RIDGE) / 2)), 0.07, 'concrete');
  };
  wing(r[57], r[0], 4.2); wing(n1, n2, 4.4);
  // cone, lantern and its cap over the round corner
  const cone = (r0: number, y0: number, r1: number, y1: number, c: Col, seg = 32) => k.b.add(new T.CylinderGeometry(r1, r0, y1 - y0, seg, 1, false), c, C[0], (y0 + y1) / 2, C[1]);
  cone(8.05, base, 3.05, 11.75, 'copper'); cone(3.05, 11.7, 3.05, 12.95, 'glass'); cone(3.55, 12.95, 3.55, 13.12, 'concrete'); cone(3.45, 13.12, 0.3, 14.3, 'copper'); cone(0.35, 14.2, 0.28, 14.5, 'concrete', 8); cone(0.06, 14.5, 0.03, 15.1, 'concrete', 6);
  cone(3.2, 11.62, 3.2, 11.8, 'concrete');
  for (let i = 0; i < 32; i++) {
    const g = i * Math.PI / 16, p = (q: number, y: number): P3 => [C[0] + q * Math.cos(g), y, C[1] + q * Math.sin(g)];
    bar(k, p(8.05, base + 0.05), p(3.05, 11.8), 0.07, 'concrete');
    if (i % 2 === 0) { bar(k, p(3.08, 11.75), p(3.08, 12.95), 0.08, 'concrete'); bar(k, p(3.45, 13.16), p(0.3, 14.34), 0.06, 'concrete'); }
    const g2 = (i + 1) * Math.PI / 16, m = (q: number, y: number, a: number): P3 => [C[0] + q * Math.cos(a), y, C[1] + q * Math.sin(a)];
    bar(k, m(5.55, 10.13, g), m(5.55, 10.13, g2), 0.08, 'concrete');
  }
  // the boiler chimney against the north end, and the corrugated shed behind it
  const ex = (n2[0] - n1[0]) / end.len, ez = (n2[1] - n1[1]) / end.len, [cx, cz] = end.at(1.05, 0.74), ang = -Math.atan2(ez, ex);
  k.b.box(cx, 0, cz, 1.45, 15.9, 1.45, 'brick', ang); k.b.box(cx, 15.9, cz, 1.6, 0.18, 1.6, 'stone', ang);
  const shed: P2[] = [lerp(r[46], r[47], 0.36), r[47], r[48], r[49], r[50], lerp(r[51], r[50], 0.28)];
  shed.forEach((p, i) => {
    const q = shed[(i + 1) % shed.length]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.05) return;
    const F = new Front(k.b, p, q), n = Math.max(1, Math.round(F.len / 0.42));
    F.face(rect(0, F.len, 0, 3.9), [], 0, 'red');
    if (F.len > 1) for (let j = 0; j < n; j++) F.box((j + 0.2) * F.len / n, (j + 0.7) * F.len / n, 0.08, 3.78, 0, 0.07, 'red');
    F.box(0, F.len, 3.78, 3.92, 0, 0.1, 'dark');
  });
  plate(k, shed, 3.9, true, 'greyBrick'); plate(k, shed, 0.02, false, 'greyBrick');
}

// ------------------------------------------------------------------------------------------------ Climate House

/** Wall height along the canal front, metres from the south-west corner, off the 2025 and 2021 crops. */
const CANAL_TOP: P2[] = [[-9, 5.5], [2.5, 5.5], [14.8, 9.1], [39.4, 8.6], [47.6, 6.2], [60, 4.0]];
const CELL = 4.1, S0 = 14.8 - 6 * CELL;

function climateHouse(k: Kit) {
  const ring = ringOf(57863916), o = ring[0], q = ring[5], L = Math.hypot(q[0] - o[0], q[1] - o[1]), ux = (q[0] - o[0]) / L, uz = (q[1] - o[1]) / L; // u along the canal, v inland
  const to = ([x, z]: P2): P2 => [(x - o[0]) * ux + (z - o[1]) * uz, -(x - o[0]) * uz + (z - o[1]) * ux], from = ([s, v]: P2): P2 => [o[0] + s * ux - v * uz, o[1] + s * uz + v * ux];
  const plan = ring.map(to), n = plan.length;
  const edgeTop = (s: number) => { for (let i = 1; i < CANAL_TOP.length; i++) if (s <= CANAL_TOP[i][0]) { const [a, b] = [CANAL_TOP[i - 1], CANAL_TOP[i]]; return a[1] + (b[1] - a[1]) * (s - a[0]) / (b[0] - a[0]); } return 4; };
  /** Distance inside the outline, negative outside. */
  const inward = ([s, v]: P2) => Math.min(...plan.map((p, i) => { const e = plan[(i + 1) % n], l = Math.hypot(e[0] - p[0], e[1] - p[1]); return -((e[0] - p[0]) * (v - p[1]) - (e[1] - p[1]) * (s - p[0])) / l; }));
  const inPlan = (p: P2, m = 0) => inward(p) >= m;
  // lattice nodes: ridge points over odd-odd nodes, valleys at even-even ones
  const node = (i: number, j: number): P3 => {
    const p: P2 = [S0 + i * CELL, j * CELL], d = inward(p), peak = i % 2 && j % 2;
    return [p[0], Math.min(edgeTop(p[0]) + 0.42 * d, 10.9) + (d < 2.5 ? 0 : peak ? 0.75 : i % 2 === 0 && j % 2 === 0 ? -0.55 : 0.05), p[1]];
  };
  const clip = (poly: P3[]): P3[] => {
    let out = poly;
    for (let i = 0; i < n && out.length; i++) {
      const p = plan[i], e = plan[(i + 1) % n], side = (w: P3) => -((e[0] - p[0]) * (w[2] - p[1]) - (e[1] - p[1]) * (w[0] - p[0])), next: P3[] = [];
      out.forEach((w, m) => { const z = out[(m + 1) % out.length], a = side(w), c = side(z); if (a >= -1e-7) next.push(w); if ((a > 1e-7 && c < -1e-7) || (a < -1e-7 && c > 1e-7)) { const f = a / (a - c); next.push([w[0] + (z[0] - w[0]) * f, w[1] + (z[1] - w[1]) * f, w[2] + (z[2] - w[2]) * f]); } });
      out = next;
    }
    return out;
  };
  const onWall: [number, number][][] = plan.map(() => []), world = (w: P3, up = 0): P3 => { const [x, z] = from([w[0], w[2]]); return [x, w[1] + up, z]; };
  const NI = 17, NJ = 9;
  for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) {
    const a = node(i, j), c = node(i + 1, j), d = node(i + 1, j + 1), e = node(i, j + 1);
    const tris: P3[][] = (i + j) % 2 === 0 ? [[a, c, d], [a, d, e]] : [[a, c, e], [c, d, e]];
    tris.forEach((t, m) => {
      const poly = clip(t); if (poly.length < 3) return;
      roof(k.b, poly.map(w => world(w)), (i + m) % 2 ? 'blue' : 'pink');
      for (const w of poly) plan.forEach((p, f) => { const z = plan[(f + 1) % n], l = Math.hypot(z[0] - p[0], z[1] - p[1]), off = ((w[0] - p[0]) * (z[1] - p[1]) - (w[2] - p[1]) * (z[0] - p[0])) / l; if (Math.abs(off) < 1e-4) onWall[f].push([((w[0] - p[0]) * (z[0] - p[0]) + (w[2] - p[1]) * (z[1] - p[1])) / l, w[1]]); });
    });
    // steel along the folds
    for (const [p, w] of [(i + j) % 2 === 0 ? [a, d] : [c, e], [a, e], [a, c]] as [P3, P3][]) {
      const seg = clip([p, w]);
      if (seg.length < 2) continue;
      const u = seg[0], z = seg.reduce((f, g) => Math.hypot(g[0] - u[0], g[2] - u[2]) > Math.hypot(f[0] - u[0], f[2] - u[2]) ? g : f, seg[1]);
      if (Math.hypot(z[0] - u[0], z[2] - u[2]) > 0.4) bar(k, world(u, 0.03), world(z, 0.03), p !== a || w === d ? 0.13 : 0.08, p !== a || w === d ? 'gold' : 'bronze');
    }
  }
  plate(k, ring, 0.02, false, 'greyBrick');
  // glass walls up to the folded edge
  plan.forEach((_, f) => {
    const F = new Front(k.b, ring[f], ring[(f + 1) % n]), top = [...new Map(onWall[f].map(([t, y]) => [Math.round(t * 1000), [t, y] as P2])).values()].sort((a, b) => a[0] - b[0]);
    top[0][0] = 0; top[top.length - 1][0] = F.len;
    const yAt = (t: number) => { for (let i = 1; i < top.length; i++) if (t <= top[i][0] + 1e-6) { const [a, b] = [top[i - 1], top[i]]; return a[1] + (b[1] - a[1]) * (t - a[0]) / Math.max(1e-6, b[0] - a[0]); } return top[top.length - 1][1]; };
    F.face([[0, 0], [F.len, 0], ...[...top].reverse()], [], 0, 'glass');
    F.box(0, F.len, 0, 0.35, 0, 0.14, 'greyBrick');
    const panes = Math.max(2, Math.round(F.len / (f === 0 ? 0.72 : 1.37))), step = F.len / panes;
    for (let i = 0; i <= panes; i++) { const w = i % panes ? 0.045 : 0.09, t = i === 0 ? w : i === panes ? F.len - w : i * step; F.box(t - w, t + w, 0.35, yAt(t) - 0.02, 0, 0.1, 'bronze'); }
    for (const y of f === 0 ? [1.4, 2.75, 4.1, 5.45] : [2.75, 5.45, 8.1]) { // rails, only where the wall is higher
      let a = -1; for (let i = 0; i <= panes; i++) { const ok = i < panes && Math.min(yAt(i * step), yAt((i + 1) * step)) > y + 0.15; if (ok && a < 0) a = i; if (!ok && a >= 0) { F.box(a * step, i * step, y - 0.05, y + 0.05, 0, 0.13, 'bronze'); a = -1; } }
    }
    for (let i = 1; i < top.length; i++) { const [a, b] = [top[i - 1], top[i]]; if (b[0] - a[0] > 0.05) F.slab([[a[0], a[1] - 0.16], [b[0], b[1] - 0.16], [b[0], b[1] + 0.02], [a[0], a[1] + 0.02]], 0, 0.18, 'bronze'); }
    if (f === 5) for (let i = 6; i < 17; i += 2) { // steel shoes under the valleys of the canal front
      const t = F.len - (S0 + i * CELL), y = yAt(t); if (t < 1 || t > F.len - 1) continue;
      F.slab([[t - 0.09, y - 1.7], [t + 0.09, y - 1.7], [t + 0.22, y - 0.1], [t - 0.22, y - 0.1]], 0.1, 0.34, 'gold'); F.box(t - 0.3, t + 0.3, y - 0.2, y + 0.22, 0.1, 0.5, 'gold');
    }
    if (f === 1) { // the garden doors under the tall part
      const t = 17.8;
      F.box(t - 3.2, t + 3.2, 0, 3.1, 0.1, 0.3, 'frame');
      for (let i = 0; i < 4; i++) F.patch(t - 3.0 + i * 1.5 + 0.08, t - 3.0 + (i + 1) * 1.5 - 0.08, i % 3 ? 0.12 : 0.9, 2.9, 0.36, 'glass');
    }
  });
  // masts over the ridge points, tied to their neighbours
  for (let i = 1; i < NI; i += 2) for (let j = 1; j < NJ; j += 2) {
    const p = node(i, j); if (!inPlan([p[0], p[2]], 2.4)) continue;
    const head: P3 = [p[0], p[1] + 3.3, p[2]]; bar(k, world(p, -0.1), world(head), 0.15, 'gold');
    const [x, y, z] = world(head); k.b.add(new T.ConeGeometry(0.3, 0.32, 6), 'gold', x, y + 0.05, z);
    for (const [di, dj] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) { const m = node(i + di, j + dj); if (j + dj < 0 || !inPlan([m[0], m[2]], 0.5)) continue; bar(k, world(head), world(m, 0.1), 0.045, 'gold'); }
  }
}

/** Three surveyed, separated buildings. No garden parcel or paved court fill. */
export function buildHortusLandmark(_id: string, _w: number, _d: number, b: BuildingTools) {
  const k: Kit = {b};
  orangery(k); palmHouse(k); climateHouse(k);
}
