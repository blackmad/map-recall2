import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, round, type Col, type Hole, type P2} from './masonry-front-kit';

/**
 * H'ART Museum in the Amstelhof (1681-83, BAG 0363100012165553): four long two-storey ranges over a low basement round a garden court.
 *
 * Plan: the OpenStreetMap relation r3604193 as in historic-museum-footprints.json, squared to its walls (offsets under 0.1 m left out).
 * Fronts read from Gemeente Amsterdam panoramas (CC BY 4.0), rectified with venue-face-crops.ts at 28 px/m:
 *  - Amstel: recording_2025-06-19_04-38-42_00007, TMX7316010203-002544_pano_0000_002725/_002715/_002720 (2022),
 *    b_20250130_0915_Track34_Sphere_00019/_00026 (2025), TMX7316010203-001975_pano_0000_001117/_001112 (2021, from the water).
 *  - Nieuwe Herengracht: recording_2025-06-19_03-28-47_02452, TMX7316010203-002544_pano_0000_003101/_003108,
 *    TMX7316010203-001975_pano_0000_000654.
 *  - Nieuwe Keizersgracht: recording_2025-06-19_03-28-47_02603, b_20241218_1119_Track02_Sphere_00025.
 * The garden side, the rear range and the court cannot be seen from a street; they repeat the plain side bays.
 *
 * Model frame: x along the Amstel front (+x south), z out of it (+z the river), y up from the pavement.
 */
const EAVE = 10.0, RIDGE = 14.5, X = 51.1, ZF = 39.1, ZB = -29.7, DEEP = 9.8, CX = 28.2;
/** Window axes of half the Amstel front, from the corner to the middle bay. */
const AXES = [48.7, 45.5, 42.1, 38.9, 35.7, 32.65, 29.5, 26.0, 22.6, 19.2, 15.9, 12.85, 9.9, 6.35, 3.4];
/** Bays of a side front by their z. */
const BAYS = [26.9, 21.4, 16.0, 10.3, 4.9, -0.7, -6.3, -12.0, -17.6];

/** A wall that collects its openings and cuts them in one sheet. */
class Wall {
  private readonly holes: Hole[] = [];
  private readonly later: (() => void)[] = [];
  constructor(readonly f: Front, readonly ring: P2[], readonly c: Col = 'brick', readonly o = 0) {}
  cut(h: Hole, draw: () => void) { this.holes.push(h); this.later.push(draw); }
  done(depth = 0.2) { this.f.wall(this.ring, this.holes, this.c, this.o, depth); for (const d of this.later) d(); }
}
const DEPTH = 0.16;
/** Sash window: cream box frame, dark glazing bars in `cols` x `rows` panes, a heavier meeting rail at `rail`. */
function sash(w: Wall, t: number, wd: number, y0: number, y1: number, cols: number, rows: number, rail: number | null, mullion = false) {
  const h: Hole = {t, w: wd, y0, y1}, f = w.f, o = w.o;
  w.cut(h, () => {
    const b = 0.13, z = o - DEPTH + 0.04, l = t - wd / 2 + b, r = t + wd / 2 - b, lo = y0 + 0.08, hi = y1 - 0.1;
    f.face(outline(h), [], o - DEPTH, 'glass');
    const panes = mullion ? [rect(l, t - 0.07, lo, hi), rect(t + 0.07, r, lo, hi)] : [rect(l, r, lo, hi)];
    f.face(outline(h), panes, o - 0.05, 'white'); for (const p of panes) f.rim(p, o - DEPTH, o - 0.05, 'white', true);
    for (let i = 1; i < cols; i++) { const u = l + (r - l) * i / cols; if (!mullion || Math.abs(u - t) > 0.05) f.patch(u - 0.018, u + 0.018, lo, hi, z, 'frame'); }
    for (let i = 1; i < rows; i++) { const v = lo + (hi - lo) * i / rows, q = i === rail ? 0.045 : 0.018; f.patch(l, r, v - q, v + q, z, 'frame'); }
  });
  f.box(t - wd / 2 - 0.08, t + wd / 2 + 0.08, y0 - 0.13, y0 - 0.02, o, o + 0.09, 'concrete');
  f.box(t - wd / 2 - 0.1, t + wd / 2 + 0.1, y1 + 0.02, y1 + 0.24, o, o + 0.05, 'red');
}
/** Basement light: two barred openings with a white post between them. */
function cellar(w: Wall, t: number, wd = 1.35) {
  const h: Hole = {t, w: wd, y0: 0.42, y1: 1.4}, f = w.f, o = w.o;
  w.cut(h, () => {
    f.face(outline(h), [], o - DEPTH, 'glass'); f.box(t - 0.12, t + 0.12, h.y0, h.y1, o - DEPTH, o - 0.03, 'white');
    for (const s of [-1, 1]) for (const k of [0.27, 0.42, 0.57]) f.patch(t + s * k - 0.02, t + s * k + 0.02, h.y0, h.y1, o - 0.1, 'frame');
  });
  f.box(t - wd / 2 - 0.12, t + wd / 2 + 0.12, 1.43, 1.66, o, o + 0.06, 'red');
}
/** The maroon double hatch of the basement, with its two white stone hinge blocks. */
function hatch(w: Wall, t: number, wd = 1.5) {
  const h: Hole = {t, w: wd, y0: 0.1, y1: 1.48}, f = w.f, o = w.o;
  w.cut(h, () => { f.face(outline(h), [], o - DEPTH, 'bronze'); f.patch(t - 0.025, t + 0.025, h.y0, h.y1, o - DEPTH + 0.05, 'dark'); });
  f.box(t - wd / 2 - 0.12, t + wd / 2 + 0.12, 1.51, 1.72, o, o + 0.06, 'red');
  for (const s of [-1, 1]) f.box(t + s * (wd / 2 + 0.14) - 0.12, t + s * (wd / 2 + 0.14) + 0.12, 1.12, 1.32, o, o + 0.06, 'white');
}
/** The two window sizes of the Amstel range. */
const tall = (w: Wall, t: number) => sash(w, t, 1.6, 3.1, 6.05, 4, 7, 4), low = (w: Wall, t: number) => sash(w, t, 1.6, 7.3, 8.65, 4, 3, null, true);
/** A plain side bay: two equal rows of sashes. */
function sideBay(w: Wall, t: number, foot: 'cellar' | 'hatch') {
  sash(w, t, 1.4, 3.2, 5.35, 4, 5, 3); sash(w, t, 1.4, 6.8, 8.85, 4, 4, 2);
  if (foot === 'cellar') cellar(w, t); else hatch(w, t);
}
/** White moulded cornice with its gutter. */
function cornice(f: Front, t0: number, t1: number, o = 0) {
  f.run([[o, 9.28], [o + 0.1, 9.28], [o + 0.12, 9.5], [o + 0.34, 9.72], [o + 0.44, 9.76], [o + 0.44, 9.98], [o, 9.98]], t0, t1, 'white');
}
/** Zinc rain pipe with its hopper head. */
function pipe(f: Front, t: number, o = 0) {
  f.box(t - 0.07, t + 0.07, 0.1, 8.95, o, o + 0.15, 'greyBrick'); f.box(t - 0.24, t + 0.24, 8.9, 9.2, o, o + 0.28, 'greyBrick');
}
/** Capitals as strokes on a unit cell (x from the left, y from the foot). */
const STROKES: Record<string, P2[][]> = {
  H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]], A: [[[0, 0], [0.5, 1], [1, 0]], [[0.2, 0.35], [0.8, 0.35]]], R: [[[0, 0], [0, 1], [0.8, 1], [1, 0.8], [0.8, 0.48], [0, 0.48]], [[0.5, 0.48], [1, 0]]],
  T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]], M: [[[0, 0], [0, 1], [0.5, 0.35], [1, 1], [1, 0]]], U: [[[0, 1], [0, 0.25], [0.25, 0], [0.75, 0], [1, 0.25], [1, 1]]],
  S: [[[1, 0.85], [0.75, 1], [0.2, 1], [0, 0.75], [0.2, 0.52], [0.8, 0.48], [1, 0.25], [0.8, 0], [0.25, 0], [0, 0.15]]], E: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.5], [0.8, 0.5]]], "'": [[[0.5, 1], [0.5, 0.66]]],
};
/** Letters from t0 to t1, `cap` high on foot y. */
function letters(f: Front, text: string, t0: number, t1: number, y: number, cap: number, o: number, c: Col) {
  const wide = (ch: string) => (ch === "'" || ch === ' ' ? 0.45 : 1), sum = [...text].reduce((a, ch) => a + wide(ch), 0), adv = (t1 - t0) / sum, th = cap * 0.09;
  let u0 = t0;
  for (const ch of text) {
    const a = adv * wide(ch), w = a * 0.7, x0 = u0 + a * 0.15; u0 += a;
    for (const line of STROKES[ch] ?? []) for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]].map(([u, v]) => [x0 + u * w, y + v * cap]), L = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / L * th, dy = (q[1] - p[1]) / L * th;
      f.face([[p[0] - dx + dy, p[1] - dy - dx], [q[0] + dx + dy, q[1] + dy - dx], [q[0] + dx - dy, q[1] + dy + dx], [p[0] - dx - dy, p[1] - dy + dx]], [], o, c);
    }
  }
}
/** Round-headed panelled door in its stone reveal. */
function archDoor(w: Wall, h: Hole, depth: number) {
  const f = w.f, o = w.o, sp = h.y1 - h.w / 2;
  w.cut(h, () => {
    f.face(outline(h, 0, 12), [], o - depth, 'bronze'); f.rim(outline(h, 0, 12), o - depth, o - 0.19, 'stone', true);
    f.box(h.t - h.w / 2, h.t + h.w / 2, sp - 0.05, sp + 0.05, o - depth, o - depth + 0.08, 'dark'); f.box(h.t - 0.025, h.t + 0.025, h.y0, sp, o - depth, o - depth + 0.06, 'dark');
    for (const s of [-1, 1]) for (const [y0, y1] of [[0.12, 0.42], [0.5, 0.92]]) { const H = sp - h.y0, a = h.t + s * h.w * 0.26; f.box(a - h.w * 0.17, a + h.w * 0.17, h.y0 + H * y0, h.y0 + H * y1, o - depth, o - depth + 0.05, 'copper'); }
  });
}

export function buildHartMuseum(b: BuildingTools) {
  const river = new Front(b, [-X, ZF], [X, ZF]), north = new Front(b, [-X, ZB], [-X, ZF]), south = new Front(b, [X, ZF], [X, ZB]);
  const F = (x: number) => x + X;

  // --- the Amstel front: two wings with a shallow centre each, and the pedimented middle ----------------------------------------------------
  const OP = 0.25, OR = 0.13, P0 = 7.9, R0 = 17.67, R1 = 28.28;
  const portals: number[] = [], doors = [45.5, 32.65, 22.6, 12.85];
  for (const s of [-1, 1]) {
    for (const [x0, x1, o] of [[P0, R0, 0], [R0, R1, OR], [R1, X, 0]] as const) {
      const a = F(Math.min(s * x0, s * x1)), e = F(Math.max(s * x0, s * x1)), w = new Wall(river, rect(a, e, 0, EAVE), 'brick', o);
      for (const x of AXES.filter(v => v > x0 && v < x1)) {
        const t = F(s * x); low(w, t);
        if (x === 38.9) { portals.push(t); continue; }
        tall(w, t); if (doors.includes(x)) hatch(w, t); else cellar(w, t);
      }
      if (x1 === X) portal(w, F(s * 38.9));
      w.done(); cornice(river, a - (x1 === X && s < 0 ? 0.44 : 0), e + (x1 === X && s > 0 ? 0.44 : 0), o);
      if (o) for (const t of [a, e]) river.box(t - 0.01, t + 0.01, 0, 9.3, 0, o, 'brick');
    }
    for (const x of [44.0, 30.9, 14.4]) pipe(river, F(s * x), x > R1 || x < R0 ? 0 : OR);
    for (const x of [38.9, 22.6]) dormer(river, F(s * x), -0.35);
  }
  middle();

  // --- canal sides --------------------------------------------------------------------------------------------------------------------------------
  for (const [f, T0, hatches] of [[north, (z: number) => z - ZB, [21.4, 4.9, -12.0, -17.6]], [south, (z: number) => ZF - z, [26.9, 21.4, 4.9, -12.0]]] as [Front, (z: number) => number, number[]][]) {
    const w = new Wall(f, rect(0, f.len, 0, EAVE));
    for (const z of BAYS) sideBay(w, T0(z), hatches.includes(z) ? 'hatch' : 'cellar');
    for (const z of [37.0, 34.2]) { tall(w, T0(z)); low(w, T0(z)); cellar(w, T0(z)); }
    sideBay(w, T0(-25.2), 'cellar');
    // small oval lights of the stairs beside the corner ranges
    for (const [z, ys] of [[30.4, [3.45, 4.9, 6.75, 8.1]], [31.8, [3.45, 4.9]], [-21.0, [3.45, 4.9, 6.75, 8.1]], [-22.2, [3.45, 4.9, 6.75, 8.1]]] as [number, number[]][]) for (const y of ys) {
      const t = T0(z); f.slab(oval(t, y, 0.33, 0.42), 0, 0.05, 'red', [oval(t, y, 0.23, 0.32)]); f.face(oval(t, y, 0.23, 0.32), [], 0.03, 'glass');
    }
    w.done(); cornice(f, 0, f.len);
    f.band(0, f.len - DEEP, 2.86, 2.98, 0.06, 'stone');
    for (const z of [28.6, 13.2, -3.6, -19.5]) pipe(f, T0(z));
    // wall anchors under the band
    for (let z = 25.5; z > -28; z -= 2.75) f.box(T0(z) - 0.03, T0(z) + 0.03, 2.0, 2.55, 0, 0.06, 'dark');
    for (const z of [21.4, 4.9, -12.0]) dormer(f, T0(z), -0.35);
  }

  // --- garden side and court, plain bays -------------------------------------------------------------------------------------------------------------
  const plain = (a: P2, e: P2, y1 = EAVE, windows = true) => {
    const f = new Front(b, a, e), w = new Wall(f, rect(0, f.len, 0, y1)), n = Math.round(f.len / 5.3);
    if (windows) for (let i = 0; i < n; i++) sideBay(w, f.len * (i + 0.5) / n, 'cellar');
    w.done(); if (windows) f.band(0, f.len, 2.86, 2.98, 0.06, 'stone'); if (y1 === EAVE) cornice(f, 0, f.len);
  };
  const A0 = -19.3, A1 = 19.5, AZ = -37.8;
  plain([X, ZB], [A1, ZB]); plain([A1, ZB], [A1, AZ]); plain([A1, AZ], [4.7, AZ]); plain([-4.35, AZ], [A0, AZ]); plain([A0, AZ], [A0, ZB]); plain([A0, ZB], [-X, ZB]);
  plain([4.7, AZ], [4.7, -40.45], 11.6, false); plain([4.7, -40.45], [-4.35, -40.45], 11.6); plain([-4.35, -40.45], [-4.35, AZ], 11.6, false);
  new Front(b, [-4.35, AZ], [4.7, AZ]).face(rect(0, 9.05, EAVE - 0.1, 11.6), [], 0, 'brick');
  const C0 = ZB + DEEP, C1 = ZF - DEEP;
  plain([CX, C1], [-CX, C1]); plain([-CX, C0], [CX, C0]); plain([-CX, C1], [-CX, C0]); plain([CX, C0], [CX, C1]);
  // the round stair turret on the court's north wall
  { const g = new T.CylinderGeometry(1.62, 1.62, EAVE, 14).toNonIndexed(); g.deleteAttribute('uv'); b.add(g.translate(-21.2, EAVE / 2, -0.65), 'brick'); b.box(-25.6, 0, -0.65, 5.4, 9.2, 2.7, 'brick'); const c = new T.ConeGeometry(1.85, 1.4, 14).toNonIndexed(); c.deleteAttribute('uv'); b.add(c.translate(-21.2, EAVE + 0.7, -0.65), 'slate'); }

  // --- roofs: the outer ring of ranges with hipped corners, and a second roof behind each side ------------------------------------------------------
  const G = 0.36, r = DEEP / 2, y0 = 9.99;
  const out: P2[] = [[-X - G, ZF + G], [X + G, ZF + G], [X + G, ZB - G], [-X - G, ZB - G]], top: P2[] = [[-X + r, ZF - r], [X - r, ZF - r], [X - r, ZB + r], [-X + r, ZB + r]], inn: P2[] = [[-X + DEEP, C1], [X - DEEP, C1], [X - DEEP, C0], [-X + DEEP, C0]];
  const at = (p: P2, y: number): [number, number, number] => [p[0], y, p[1]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    roof(b, [at(out[i], y0), at(out[j], y0), at(top[j], RIDGE), at(top[i], RIDGE)], 'slate');
    roof(b, [at(inn[i], y0), at(inn[j], y0), at(top[j], RIDGE), at(top[i], RIDGE)], 'slate');
    // pale ridge and hip tiles
    ridge(at(top[i], RIDGE), at(top[j], RIDGE)); ridge(at(out[i], y0), at(top[i], RIDGE));
  }
  for (const s of [-1, 1]) {
    const x0 = s * (X - DEEP), x1 = s * (CX - 0.3), xm = (x0 + x1) / 2, z0 = C0 - 4, z1 = C1 + 4;
    for (const x of [x0, x1]) roof(b, [[x, y0, z0], [x, y0, z1], [xm, RIDGE - 0.15, z1], [xm, RIDGE - 0.15, z0]], 'slate');
  }
  // the low annex at the back
  hip(A0 - G, A1 + G, AZ - G, ZB + 0.6, y0, 3.0); hip(-4.6, 4.95, -40.7, AZ + 2.4, 11.6, 1.9);
  for (const [x, z] of [[-X + r, ZF - r], [X - r, ZF - r], [-22.6, ZF - r], [22.6, ZF - r], [-X + r, ZB + r], [X - r, ZB + r]]) chimney(x, z);

  // --- pieces ----------------------------------------------------------------------------------------------------------------------------------------------
  function oval(t: number, y: number, rx: number, ry: number): P2[] { return Array.from({length: 10}, (_, k) => [t + rx * Math.cos(Math.PI * k / 5), y + ry * Math.sin(Math.PI * k / 5)] as P2); }
  function ridge(a: [number, number, number], e: [number, number, number]) {
    const d = new T.Vector3(e[0] - a[0], e[1] - a[1], e[2] - a[2]), L = d.length(), g = new T.CylinderGeometry(0.13, 0.13, L, 6, 1, true).toNonIndexed(); g.deleteAttribute('uv');
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); b.add(g.translate((a[0] + e[0]) / 2, (a[1] + e[1]) / 2 + 0.03, (a[2] + e[2]) / 2), 'ochre');
  }
  function hip(x0: number, x1: number, z0: number, z1: number, y: number, rise: number) {
    const zm = (z0 + z1) / 2, k = Math.min((z1 - z0) / 2, (x1 - x0) / 2 - 0.2), a: [number, number, number] = [x0 + k, y + rise, zm], e: [number, number, number] = [x1 - k, y + rise, zm];
    roof(b, [[x0, y, z0], [x1, y, z0], e, a], 'slate'); roof(b, [[x0, y, z1], [x1, y, z1], e, a], 'slate'); roof(b, [[x0, y, z0], [x0, y, z1], a], 'slate'); roof(b, [[x1, y, z0], [x1, y, z1], e], 'slate');
  }
  /** Brick stack with a white cornice, a swept white cap and a gilt vane. */
  function chimney(x: number, z: number) {
    b.box(x, 13.2, z, 1.35, 3.1, 1.35, 'brick'); b.box(x, 16.3, z, 1.6, 0.14, 1.6, 'white'); b.box(x, 16.44, z, 1.95, 0.16, 1.95, 'white');
    const prof: [number, number][] = [[0.92, 16.6], [0.5, 16.85], [0.3, 17.25], [0.24, 17.6], [0.3, 17.68]];
    for (let i = 1; i < prof.length; i++) { const g = new T.CylinderGeometry(prof[i][0] * Math.SQRT2, prof[i - 1][0] * Math.SQRT2, prof[i][1] - prof[i - 1][1], 4, 1, i < prof.length - 1, Math.PI / 4).toNonIndexed(); g.deleteAttribute('uv'); g.computeVertexNormals(); b.add(g.translate(x, (prof[i][1] + prof[i - 1][1]) / 2, z), 'white'); }
    b.box(x, 17.66, z, 0.06, 0.95, 0.06, 'dark'); b.box(x, 18.2, z, 0.7, 0.05, 0.05, 'gold'); b.box(x + 0.2, 18.35, z, 0.36, 0.2, 0.05, 'gold');
  }
  /** White dormer under a little pediment, its casements facing the street. */
  function dormer(f: Front, t: number, o: number) {
    const y = 10.55, hi = 12.15, l = t - 0.85, e = t + 0.85, d = 2.4;
    const w = new Wall(f, [[l, y - 0.45], [e, y - 0.45], [e, hi], [t, hi + 0.5], [l, hi]], 'stone', o);
    sashIn(w, t); w.done();
    f.tris([[l, y - 0.45, o - d], [l, y - 0.45, o], [l, hi, o], [l, y - 0.45, o - d], [l, hi, o], [l, hi, o - d]], 'stone');
    f.tris([[e, y - 0.45, o], [e, y - 0.45, o - d], [e, hi, o - d], [e, y - 0.45, o], [e, hi, o - d], [e, hi, o]], 'stone');
    f.box(l - 0.12, e + 0.12, hi - 0.06, hi + 0.06, o, o + 0.16, 'stone');
    for (const s of [-1, 1]) {
      const q = t + s * 1.05, p: P2[] = [[t, hi + 0.5], [q, hi - 0.02], [q, hi + 0.12], [t, hi + 0.66]];
      f.slab(s < 0 ? [...p].reverse() : p, o - 0.05, o + 0.18, 'stone');
      const A: [number, number, number] = [t, hi + 0.62, o + 0.1], B: [number, number, number] = [q, hi + 0.08, o + 0.1], C: [number, number, number] = [q, hi + 0.08, o - d], D: [number, number, number] = [t, hi + 0.62, o - d];
      if (s > 0) f.quad(A, B, C, D, 'greyBrick'); else f.quad(B, A, D, C, 'greyBrick');
    }
  }
  function sashIn(w: Wall, t: number) {
    const h: Hole = {t, w: 1.3, y0: 10.75, y1: 11.95}, f = w.f, o = w.o;
    w.cut(h, () => { f.face(outline(h), [], o - 0.12, 'glass'); const panes = [rect(t - 0.57, t - 0.05, 10.83, 11.87), rect(t + 0.05, t + 0.57, 10.83, 11.87)]; f.face(outline(h), panes, o - 0.05, 'frame'); for (const p of panes) f.rim(p, o - 0.12, o - 0.05, 'frame', true); for (const s of [-1, 1]) for (const v of [11.18, 11.53]) f.patch(t + s * 0.31 - 0.26, t + s * 0.31 + 0.26, v - 0.02, v + 0.02, o - 0.07, 'frame'); });
  }
  /** The side portals: a white arched door case with scrolls, a small window and a pediment, two steps up from the quay. */
  function portal(w: Wall, t: number) {
    const f = river, o = w.o, D = 0.32, h = round(t, 1.3, 0.55, 3.55);
    archDoor(w, h, 0.62);
    f.slab(rect(t - 1.42, t + 1.42, 0, 4.15), o, o + D, 'stone', [outline({...h, w: 1.42, y0: 0.35, y1: 3.61, rise: 0.71}, 0, 12)]);
    f.hood(h, 'white', 0.14, 0.06, 0.08, o + D);
    for (const s of [-1, 1]) { const p = t + s * 1.17; f.box(p - 0.21, p + 0.21, 0, 0.5, o + D, o + D + 0.14, 'stone'); f.box(p - 0.16, p + 0.16, 0.5, 3.6, o + D, o + D + 0.08, 'white'); f.box(p - 0.22, p + 0.22, 3.6, 3.8, o + D, o + D + 0.14, 'white'); }
    f.box(t - 1.5, t + 1.5, 4.15, 4.3, o, o + D + 0.12, 'white'); f.box(t - 1.66, t + 1.66, 4.3, 4.47, o, o + D + 0.28, 'white');
    // the upper aedicule
    const g: Hole = {t, w: 1.16, y0: 4.85, y1: 5.8}; f.slab(rect(t - 0.85, t + 0.85, 4.47, 6.0), o, o + 0.22, 'stone', [outline(g)]);
    f.face(outline(g), [], o + 0.03, 'glass'); f.box(t - 0.06, t + 0.06, g.y0, g.y1, o + 0.03, o + 0.15, 'white');
    for (const s of [-1, 1]) { const c: P2[] = [[t + s * 0.85, 4.47], [t + s * 1.38, 4.47], [t + s * 1.32, 4.75], [t + s * 1.05, 5.0], [t + s * 1.0, 5.5], [t + s * 0.85, 5.85]]; f.slab(s > 0 ? c : [...c].reverse(), o, o + 0.16, 'stone'); }
    f.box(t - 1.05, t + 1.05, 6.0, 6.12, o, o + 0.34, 'white'); f.slab([[t - 1.05, 6.12], [t + 1.05, 6.12], [t, 6.62]], o, o + 0.24, 'stone');
    for (const s of [-1, 1]) { const c: P2[] = [[t, 6.6], [t + s * 1.12, 6.08], [t + s * 1.12, 6.2], [t, 6.74]]; f.slab(s < 0 ? [...c].reverse() : c, o, o + 0.36, 'white'); }
    // stoop and rails
    f.box(t - 1.5, t + 1.5, 0, 0.18, o, o + 1.5, 'concrete'); f.box(t - 1.1, t + 1.1, 0.18, 0.36, o, o + 1.1, 'concrete'); f.box(t - 0.65, t + 0.65, 0.36, 0.55, o, o + 0.7, 'concrete');
    for (const s of [-1, 1]) { const p = t + s * 1.35; for (const z of [0.55, 1.4]) f.box(p - 0.035, p + 0.035, 0.18, 1.2, o + z - 0.035, o + z + 0.035, 'green'); f.box(p - 0.03, p + 0.03, 1.15, 1.21, o + 0.3, o + 1.45, 'green'); }
  }
  /** The middle: pediment with its round window, white portal over a double stair, the museum's name. */
  function middle() {
    const f = river, a = F(-P0), e = F(P0), t = F(0), apex = 13.75, o = OP;
    const w = new Wall(f, [[a, 0], [e, 0], [e, EAVE], [t, apex], [a, EAVE]], 'brick', o);
    for (const s of [-1, 1]) for (const x of [6.35, 3.4]) { const u = F(s * x); tall(w, u); low(w, u); if (x > 6) cellar(w, u); }
    low(w, t);
    const eye: Hole = {t, w: 1.5, y0: 11.5, y1: 12.25, rise: 0.75}, ring = (q: number) => Array.from({length: 18}, (_, k) => [t + q * Math.cos(Math.PI * k / 9), eye.y0 + q * Math.sin(Math.PI * k / 9)] as P2);
    f.slab(ring(1.02), o, o + 0.05, 'red', [ring(0.86)]); f.slab(ring(0.86), o, o + 0.09, 'white', [ring(0.7)]); f.face(ring(0.7), [], o + 0.03, 'glass');
    for (const k of [-0.24, 0.24]) { f.patch(t + k - 0.025, t + k + 0.025, eye.y0 - 0.65, eye.y0 + 0.65, o + 0.08, 'white'); f.patch(t - 0.65, t + 0.65, eye.y0 + k - 0.025, eye.y0 + k + 0.025, o + 0.08, 'white'); }
    const L = 2.38, h = round(t, 1.4, L, 5.15); archDoor(w, h, 0.72); w.done();
    for (const u of [a, e]) f.box(u - 0.01, u + 0.01, 0, 9.3, 0, o, 'brick');
    cornice(f, a - 0.05, e + 0.05, o);
    // raking cornices and the roof behind them
    for (const s of [-1, 1]) {
      const q = t + s * (P0 + 0.5), foot = EAVE - 0.06, c: P2[] = [[t + s * 0.02, apex], [q, foot - 0.02], [q, foot + 0.36], [t + s * 0.02, apex + 0.4]], c2: P2[] = [[t, apex - 0.28], [q - s * 0.9, foot + 0.06], [q - s * 0.3, foot + 0.02], [t, apex + 0.02]];
      f.slab(s < 0 ? [...c].reverse() : c, o - 0.5, o + 0.46, 'white'); f.slab(s < 0 ? [...c2].reverse() : c2, o, o + 0.2, 'white');
      const P = (tt: number, y: number, d: number): [number, number, number] => { const [x, z] = f.at(tt, d); return [x, y, z]; };
      roof(b, [P(t + s * 0.03, apex + 0.26, o + 0.2), P(q, foot + 0.22, o + 0.2), P(q, foot + 0.22, -0.3), P(t + s * 0.03, apex + 0.26, -4.9)], 'slate');
    }
    ridge([0, apex + 0.26, ZF + o + 0.2], [0, apex + 0.26, ZF - 4.8]); f.box(t - 0.14, t + 0.14, apex - 0.02, apex + 0.43, o - 0.4, o + 0.48, 'white');
    letters(f, "H'ART MUSEUM", F(-7.4), F(-2.7), 6.42, 0.42, o + 0.06, 'blue');
    // portal
    const D = 0.42, door: Hole = {...h, w: 1.54, y0: L + 0.01, y1: 5.22, rise: 0.77};
    f.slab(rect(t - 1.45, t + 1.45, L, 5.85), o, o + D, 'stone', [outline(door, 0, 12)]); f.hood(h, 'white', 0.18, 0.07, 0.1, o + D); f.keystone(h, 'white', 0.3, 0.05, 0.6, 0.14, o + D);
    for (const s of [-1, 1]) {
      const p = t + s * 1.17; f.box(p - 0.27, p + 0.27, L, L + 0.45, o + D, o + D + 0.17, 'white'); f.box(p - 0.21, p + 0.21, L + 0.45, 5.45, o + D, o + D + 0.11, 'white');
      f.box(p - 0.28, p + 0.28, 5.45, 5.72, o + D, o + D + 0.18, 'white'); for (const k of [-0.24, 0.24]) f.slab(oval(p + k, 5.55, 0.13, 0.13), o + D, o + D + 0.22, 'white');
      f.box(t + s * 0.88 - 0.1, t + s * 0.88 + 0.1, 4.3, 4.45, o + D, o + D + 0.1, 'white');
    }
    f.box(t - 1.52, t + 1.52, 5.72, 6.12, o, o + D + 0.16, 'stone'); f.dentils(t - 1.55, t + 1.55, 6.12, 6.24, 0.24, 0.55, 0.3, 'white', o + D);
    f.box(t - 1.6, t + 1.6, 6.12, 6.24, o, o + D + 0.1, 'stone'); f.box(t - 1.9, t + 1.9, 6.24, 6.46, o, o + D + 0.5, 'stone');
    f.box(t - 0.98, t + 0.98, 6.46, 7.1, o, o + 0.32, 'stone'); f.box(t - 0.68, t + 0.68, 6.6, 7.0, o + 0.32, o + 0.37, 'gold'); f.box(t - 1.05, t + 1.05, 7.05, 7.16, o + 0.1, o + 0.4, 'white');
    for (const s of [-1, 1]) { const c: P2[] = [[t + s * 0.98, 6.46], [t + s * 1.38, 6.46], [t + s * 1.3, 6.7], [t + s * 1.08, 6.85], [t + s * 0.98, 7.1]]; f.slab(s > 0 ? c : [...c].reverse(), o, o + 0.24, 'white'); }
    // the double stair along the wall: rendered cheeks, the maroon service door under the landing, black rails
    const Z0 = o + 0.55, Z1 = o + 2.6, n = 11, LW = 1.9, run = 0.33, face = Z1;
    f.box(t - LW, t + LW, L - 0.2, L, o + D + 0.005, Z1 + 0.08, 'concrete'); f.box(t - 1.45, t + 1.45, L - 0.2, L - 0.09, o, o + D, 'concrete'); f.box(t - LW, t - 0.95, 0, L - 0.2, o, Z1, 'greyBrick'); f.box(t + 0.95, t + LW, 0, L - 0.2, o, Z1, 'greyBrick');
    f.box(t - 0.95, t + 0.95, 0.02, L - 0.2, Z1 - 0.42, Z1 - 0.3, 'bronze'); f.box(t - 0.03, t + 0.03, 0.02, L - 0.2, Z1 - 0.3, Z1 - 0.24, 'dark');
    for (const s of [-1, 1]) {
      for (let k = 0; k < n; k++) { const y = L - 0.2 - (k + 1) * (L - 0.2) / (n + 1), u = t + s * (LW + k * run); f.box(Math.min(u, u + s * run), Math.max(u, u + s * run), 0, y + 0.02, Z0, Z1 - 0.2, 'concrete'); }
      const far = t + s * (LW + n * run), c: P2[] = [[t + s * LW, 0], [far, 0], [far, 0.42], [t + s * LW, L]];
      f.slab(s > 0 ? c : [...c].reverse(), Z1 - 0.2, face, 'greyBrick');
      const top2: P2[] = [[t + s * LW, L], [far, 0.42], [far, 0.54], [t + s * LW, L + 0.12]]; f.slab(s < 0 ? top2 : [...top2].reverse(), Z1 - 0.26, face + 0.06, 'concrete');
      const rail = (h0: number): void => { const p: P2[] = [[t + s * LW, L + h0], [far, 0.42 + h0], [far, 0.48 + h0], [t + s * LW, L + h0 + 0.06]]; f.slab(s < 0 ? p : [...p].reverse(), face - 0.13, face - 0.07, 'green'); };
      rail(1.05); rail(0.55);
      for (let k = 0; k <= 3; k++) { const u = t + s * (LW + n * run * k / 3), y = L + (0.42 - L) * k / 3; f.box(u - 0.05, u + 0.05, y, y + 1.2, face - 0.16, face - 0.04, 'green'); }
      f.box(t + s * 0.62 - 0.05, t + s * 0.62 + 0.05, L, L + 1.2, face - 0.16, face - 0.04, 'green');
    }
    for (const y of [0.5, 1.05]) f.box(t - LW, t + LW, L + y, L + y + 0.06, face - 0.13, face - 0.07, 'green');
  }
}
