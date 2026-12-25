import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import type {Col, FR} from './modern-front-kit';
import {put, slab, type Pt} from './monument-front-kit';

/**
 * Entrances of the metro's East Line (Ben Spangberg and Sier van Rhijn, 1977 and 1980), which stood in the game as brick houses.
 * Two designs. Waterlooplein: blue steel and glass over a concrete parapet, read off recording_2025-06-19_03-28-47_04342, _04340, _04339 and _04343.
 * Wibautstraat (both sides) and Weesperplein's Mauritskade end: board-marked concrete with stepped parapets, strip windows, a louvre and a long
 * glass tail over the stairs, read off recording_2024-10-02_08-12-25_00993 and TMX7316010203-002910_pano_0007_000084 (west side),
 * recording_2024-10-02_08-12-25_00624 (east side), recording_2025-06-19_03-28-47_03242 and b_20241218_1119_Track06_Sphere_00010 (Mauritskade).
 * Plans: BAG and OpenStreetMap outlines, tails measured on the national aerial photograph.
 * Coordinates: +x east, +z south. Guessed: the garden side of the concrete ones, drawn as the street side.
 */
const BLUE: Col = 'blue', CONCRETE: Col = 'concrete', GLASS: Col = 'glass', STEEL: Col = 'greyBrick', RED: Col = 'red', DARK: Col = 'dark', WHITE: Col = 'ochre', NAVY: Col = 'paintBlack';

/** Axes of an entrance: `s` runs from its open end down the stairs, `side` faces outward on either long wall. */
type Plan = {/** the two corners of the open end, left and right as seen by who walks in */ left: Pt; right: Pt; length: number};
function axes(p: Plan) {
  const w = Math.hypot(p.right[0] - p.left[0], p.right[1] - p.left[1]), u: Pt = [(p.right[0] - p.left[0]) / w, (p.right[1] - p.left[1]) / w], d: Pt = [u[1], -u[0]];
  const at = (s: number, x: number): Pt => [p.left[0] + d[0] * s + u[0] * x, p.left[1] + d[1] * s + u[1] * x];
  const wall = (a: Pt, c: Pt): FR => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]), t: Pt = [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; return {f: {origin: a, tangent: t, n: [-t[1], t[0]]}, len: l}; };
  const L = p.length;
  // walls left to right as seen from outside; `T` turns a distance from the open end into a distance along the wall
  const right = {F: wall(at(0, w), at(L, w)), T: (s: number) => s}, left = {F: wall(at(L, 0), at(0, 0)), T: (s: number) => L - s};
  return {w, at, front: wall(at(0, 0), at(0, w)), back: wall(at(L, w), at(L, 0)), sides: [left, right], across: (s: number) => wall(at(s, 0), at(s, w)), away: (s: number) => wall(at(s, w), at(s, 0))};
}
/** Closed block in a wall's own frame: from s0 to s1, y0 to y1, `d` thick with its face `out` before the wall line. */
const block = (b: BuildingTools, side: {F: FR; T: (s: number) => number}, s0: number, s1: number, y0: number, y1: number, d: number, c: Col, out = 0) => put(b, side.F.f, new T.BoxGeometry(s1 - s0, y1 - y0, d), side.T((s0 + s1) / 2), (y0 + y1) / 2, out - d / 2, c);

/** Turning sign: a dark cube with a white M over a red band, on a post. */
function metroSign(b: BuildingTools, x: number, z: number, y: number, turn: number, foot = 0) {
  b.add(new T.CylinderGeometry(0.09, 0.09, y - foot, 8), STEEL, x, (y + foot) / 2, z);
  b.box(x, y + 0.36, z, 1.36, 1, 1.36, NAVY, turn); b.box(x, y, z, 1.36, 0.36, 1.36, RED, turn);
  for (let k = 0; k < 4; k++) {
    const a = turn + k * Math.PI / 2, n: Pt = [Math.sin(a), Math.cos(a)], f: FR['f'] = {origin: [x + n[0] * 0.68, z + n[1] * 0.68], tangent: [n[1], -n[0]], n};
    for (const s of [-1, 1]) { slab(b, f, s * 0.29, y + 0.5, 0.15, 0.72, 0.04, WHITE); put(b, f, new T.BoxGeometry(0.15, 0.56, 0.035).rotateZ(s * -0.55), s * 0.13, y + 0.95, 0.0175, WHITE); }
    slab(b, f, 0, y + 0.13, 0.7, 0.1, 0.04, WHITE);
  }
}
/** Sliding gate of red steel with a mesh of bars, standing across part of the open end. */
function gate(b: BuildingTools, F: FR, t0: number, t1: number, h: number) {
  const w = t1 - t0, m = (t0 + t1) / 2, body = t0 + w * 0.62;
  put(b, F.f, new T.BoxGeometry(t1 - body, h, 0.16), (body + t1) / 2, h / 2 + 0.05, -0.08, RED); put(b, F.f, new T.BoxGeometry(w * 0.62, 0.62, 0.12), t0 + w * 0.31, 1.0, -0.08, RED);
  for (const y of [0.1, h - 0.03]) put(b, F.f, new T.BoxGeometry(w, 0.1, 0.12), m, y, -0.08, RED); put(b, F.f, new T.BoxGeometry(0.1, h, 0.12), t0 + 0.05, h / 2 + 0.05, -0.08, RED);
  for (let t = t0 + 0.22; t < body - 0.05; t += 0.17) slab(b, F.f, t, 0.12, 0.035, h - 0.15, 0.035, RED, -0.1, 'post');
  for (const y of [0.3, 0.5, 1.5, 1.7, 1.9, 2.1, 2.3]) if (y < h - 0.1) slab(b, F.f, t0 + w * 0.31, y, w * 0.6, 0.035, 0.035, RED, -0.12, true);
}

/** Blue steel frames with glass, stepping up over the escalators and down again, with an open well between the two halves. */
function blueEntrance(b: BuildingTools) {
  const P: Plan = {left: [-3.3, 4.4], right: [1.4, 7.5], length: 19.6}, A = axes(P), w = A.w;
  // from, to, roof height
  const roofs: [number, number, number][] = [[0.7, 4.05, 3.1], [4.05, 11.75, 3.85], [16, 17.3, 3.9], [17.3, 18.4, 3.2], [18.4, 19.55, 2.6]];
  const deep = (s: number) => s > 2 && s < 3.2 || s > 7.4;
  for (const side of A.sides) {
    block(b, side, 0, 19.6, 0, 0.45, 0.4, CONCRETE, 0.06); block(b, side, 0, 2, 0.45, 1.15, 0.34, CONCRETE, 0.03); block(b, side, 3.2, 7.4, 0.45, 1.15, 0.34, CONCRETE, 0.03); block(b, side, 11.8, 15.95, 0.45, 1.75, 0.34, CONCRETE, 0.03);
    for (const [s0, s1, top] of roofs) {
      const n = Math.round((s1 - s0) / 1.08);
      // the panes are opaque: they lie on a sheet of the frames' own colour, which the opening audits read as their wall
      block(b, side, s0, s1, 0.3, top - 0.05, 0.06, BLUE, -0.13);
      for (let i = 0; i < n; i++) {
        const a = s0 + (s1 - s0) * i / n, c = s0 + (s1 - s0) * (i + 1) / n, y0 = deep((a + c) / 2) ? 0.45 : 1.15;
        block(b, side, a + 0.05, c - 0.05, y0, top - 0.24, 0.12, GLASS, -0.03);
        if (deep((a + c) / 2)) block(b, side, a + 0.05, c - 0.05, 2.1 - (i % 2) * 0.5, 2.18 - (i % 2) * 0.5, 0.12, BLUE, 0.03);
      }
      for (let i = 0; i <= n; i++) { const s = Math.min(s1 - 0.06, Math.max(s0 + 0.06, s0 + (s1 - s0) * i / n)); block(b, side, s - 0.055, s + 0.055, 0.35, top + 0.14, 0.24, BLUE, 0.07); }
      block(b, side, s0, s1, top - 0.24, top, 0.2, BLUE, 0.02);
    }
  }
  // roofs of blue sheet with a rib over every frame
  for (const [s0, s1, top] of roofs) {
    const F = A.across(s0), l = s1 - s0, n = Math.round(l / 1.08);
    put(b, F.f, new T.BoxGeometry(w - 0.3, 0.08, l), w / 2, top - 0.06, -l / 2, BLUE);
    for (let i = 0; i <= n; i++) put(b, F.f, new T.BoxGeometry(w - 0.3, 0.16, 0.08), w / 2, top + 0.05, -Math.min(l - 0.05, Math.max(0.05, l * i / n)), BLUE);
  }
  // the faces of each step: the entrance, the wall over the lower roof, both sides of the open well, the end of the stairs
  const E = A.across(0.75), up = A.across(4.1), well = A.away(11.7), far = A.across(16.05);
  slab(b, E.f, w / 2, 2.72, w, 0.3, 0.12, BLUE); gate(b, A.across(0.3), 0.15, 2.05, 2.5);
  slab(b, A.across(1.9).f, w / 2, 0.02, w - 0.7, 2.7, 0.06, DARK);
  /** Glass across the building on a sheet of its frames' colour. */
  const across = (F: FR, y0: number, y1: number, glass = 0.35) => { put(b, F.f, new T.BoxGeometry(w - 0.1, y1 - y0, 0.06), w / 2, (y0 + y1) / 2, -0.03, BLUE); slab(b, F.f, w / 2, y0 + 0.05, w - glass, y1 - y0 - 0.1, 0.08, GLASS); };
  across(up, 3.1, 3.75);
  across(well, 0.45, 3.65); for (let i = 1; i < 5; i++) slab(b, well.f, w * i / 5, 0.6, 0.12, 3, 0.18, BLUE, 0, 'post');
  slab(b, far.f, w / 2, 0.6, w - 0.5, 3.15, 0.1, BLUE); for (let y = 1.95; y < 3.5; y += 0.16) slab(b, far.f, w / 2, y, w * 0.55, 0.06, 0.15, BLUE, 0, true);
  for (const [s, y0, y1] of [[17.35, 3.2, 3.7], [18.45, 2.6, 3.0]]) across(A.away(s), y0, y1);
  across(A.back, 0.4, 2.45); slab(b, A.back.f, w / 2, 0, w, 0.45, 0.12, CONCRETE);
  // floor of the well and of the hall
  const floor = A.across(0); put(b, floor.f, new T.BoxGeometry(w - 0.6, 0.06, 19.2), w / 2, 0.03, -9.8, DARK);
  const s = A.at(1.2, w + 0.1); metroSign(b, s[0], s[1], 3.95, 0.5, 0.4);
  for (const x of [0.6, 2.6]) { const F = A.across(0.9); put(b, F.f, new T.CylinderGeometry(0.13, 0.13, 1.2, 10).rotateZ(Math.PI / 2), x, 3.42, -0.6, BLUE); }
}

/** Concrete entrance; `length` counts the glass tail over the stairs. */
function concreteEntrance(b: BuildingTools, p: Plan & {gateRight: boolean}) {
  const A = axes(p), w = A.w, L = p.length, solid = 7.75, tail = 10.4;
  for (const side of A.sides) {
    // glass behind everything, then the concrete in front of it: parapet, wall between the strip windows, stepped blocks, louvre
    const last = L - 0.1;
    block(b, side, 0.95, tail, 0.3, 2.8, 0.06, GLASS, -0.2); block(b, side, tail, last, 0.15, 3.05, 0.06, GLASS, -0.2);
    block(b, side, 0.1, last, 0, 0.17, 0.3, CONCRETE, 0.02);
    block(b, side, 0.15, 1.7, 0.17, 1.2, 0.3, CONCRETE); block(b, side, 1.7, 2.5, 0.17, 0.42, 0.3, CONCRETE);
    block(b, side, 2.5, 4.1, 0.17, 1.15, 0.3, CONCRETE); block(b, side, 4.1, 5.9, 0.17, 1.95, 0.3, CONCRETE); block(b, side, 5.9, 6.8, 0.17, 1.15, 0.3, CONCRETE); block(b, side, 6.8, solid, 0.17, 0.62, 0.3, CONCRETE);
    block(b, side, 2.5, solid, 1.95, 2.8, 0.3, CONCRETE);
    for (const [s0, s1, y0, y1] of [[8.9, 11, 1, 1.8], [10.9, 12.2, 0.6, 1.02], [12, 13.9, 0.17, 0.6]] as number[][]) if (s0 < last) block(b, side, s0, Math.min(last, s1), y0, y1, 0.44, CONCRETE, 0.08);
    block(b, side, solid, tail, 1.95, 3, 0.12, STEEL, -0.08); for (let y = 2; y < 2.95; y += 0.13) slab(b, side.F.f, side.T((solid + tail) / 2), y, tail - solid - 0.1, 0.05, 0.06, NAVY, -0.08, true);
    // steel posts
    for (const s of [0.95, 1.7, 2.45]) block(b, side, s, s + 0.07, s > 1.6 ? 0.42 : 1.2, 2.8, 0.12, STEEL, -0.08);
    for (const s of [3.3, 6.75]) block(b, side, s, s + 0.06, s > 6 ? 0.62 : 1.15, 1.95, 0.1, STEEL, -0.1);
    for (const y of [1.17, 1.88]) { block(b, side, 2.52, 4.1, y, y + 0.06, 0.1, STEEL, -0.1); block(b, side, 5.9, 6.75, y, y + 0.06, 0.1, STEEL, -0.1); }
    for (const s of [solid + 0.02, 8.7]) block(b, side, s, s + 0.08, 0.17, 1.95, 0.12, STEEL, -0.08);
    const n = Math.max(1, Math.round((last - tail) / 1.3)); for (let i = 0; i <= n; i++) { const s = tail + (last - tail - 0.09) * i / n; block(b, side, s, s + 0.09, 0.17, 3.05, 0.14, STEEL, -0.06); }
  }
  // roof: a thick lid over the hall, a higher one over the louvre, a thin one over the stairs
  const F = A.across(0), lid = (s0: number, s1: number, y0: number, y1: number, o: number, c: Col = CONCRETE) => put(b, F.f, new T.BoxGeometry(w + 2 * o, y1 - y0, s1 - s0), w / 2, (y0 + y1) / 2, -(s0 + s1) / 2, c);
  lid(-0.35, solid - 0.6, 2.8, 3.35, 0.08); lid(solid - 0.6, tail, 2.98, 3.62, 0.04); lid(tail, L, 3.05, 3.4, 0.03); lid(0.2, L - 0.3, 0.005, 0.06, -0.35, DARK);
  // open end with its red gate, the dark hall behind it; the far end is glass
  slab(b, A.across(1.9).f, w / 2, 0.05, w - 0.62, 2.72, 0.06, DARK); const g = A.across(0.45); gate(b, g, p.gateRight ? w - 2.25 : 0.35, p.gateRight ? w - 0.35 : 2.25, 2.6);
  put(b, A.back.f, new T.BoxGeometry(w - 0.6, 2.8, 0.06), w / 2, 1.6, -0.2, CONCRETE); slab(b, A.back.f, w / 2, 0.25, w - 0.7, 2.7, 0.08, GLASS, -0.12); slab(b, A.back.f, w / 2, 0, w, 0.3, 0.12, CONCRETE, -0.05); for (let i = 1; i < 4; i++) slab(b, A.back.f, w * i / 4, 0.17, 0.09, 2.88, 0.14, STEEL, -0.12, 'post');
  const s = A.at(0.4, p.gateRight ? w - 0.5 : 0.5); metroSign(b, s[0], s[1], 4.05, Math.atan2(F.f.n[0], F.f.n[1]) + 0.3, 3.35);
}

const PLANS: Record<string, Plan & {gateRight: boolean}> = {
  // each open end faces north on the Wibautstraat, south on the Mauritskade
  'metro-wibautstraat-west': {left: [-0.8, -8.5], right: [-5.4, -6.8], length: 26, gateRight: false},
  'metro-wibautstraat-east': {left: [-1.1, -7.9], right: [-5.7, -6.2], length: 26, gateRight: true},
  'metro-mauritskade': {left: [-1.7, 6.1], right: [2.9, 4.4], length: 13.4, gateRight: false},
};
export function buildMetroEntrance(id: string, b: BuildingTools): void { if (id === 'metro-waterlooplein') blueEntrance(b); else concreteEntrance(b, PLANS[id]); }
