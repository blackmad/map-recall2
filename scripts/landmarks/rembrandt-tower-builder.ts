import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import type {Col, FR} from './modern-front-kit';
import {put, type Pt} from './monument-front-kit';

/**
 * Rembrandt Tower (1995, BAG 0363100012113758): a granite tower that steps back twice on a plan of crosses laid over one another, so that
 * every corner is a staircase of notches.
 *
 * The plan comes from the national height survey (AHN, 0.5 m) and the BAG outline. The four sides are alike and measure the same from one
 * centre. Storeys, windows and piers were read off a flat picture of the entrance side made from Gemeente Amsterdam panorama
 * recording_2025-06-20_12-01-53_01741 (20 June 2025, CC BY 4.0), the lower storeys of the other sides off _01762, _01767 and
 * TMX7316010203-001920_pano_0008_001260. Guessed: the windows of the block on top, of which only one bay could be seen, and the mast's thickness.
 *
 * Model axes: +x is compass 69.7 degrees, +z compass 159.7 (the entrance). Heights are above the pavement.
 */
const CX = 1.25, CZ = 2.5, FLOOR = 3.36, REVEAL = 0.35;
const STONE: Col = 'stone', CORE: Col = 'concrete', GLASS: Col = 'glass', SILL: Col = 'slate', FRAME: Col = 'white';
/** Half extents of the crosses: how far the arms reach out and half their width. */
const BASE = {out: 23.9, half: 12.85, top: 19.7}, STEP = {out: 19.35, half: 14.7, top: 30.8, frame: 34.3}, SHAFT = {out: 16.85, half: 12.9, top: 104.8, frame: 107.6}, CORNER = 14.6, CAP = {out: 10.3, half: 6.25, top: 129.6};
/** The entrance side, whose lower storeys stand open. */
const FRONT = 0;

/** One of the four sides at `dist` from the centre; `t` runs left to right as seen from outside, 0 on the axis. */
function side(q: number, dist: number): FR {
  const n: Pt = [[0, 1], [1, 0], [0, -1], [-1, 0]][q] as Pt, tangent: Pt = [n[1], -n[0]];
  return {f: {origin: [CX + n[0] * dist, CZ + n[1] * dist], tangent, n}, len: 2 * dist};
}
/** Box on a side from u0 to u1 and y0 to y1, its face `out` before the side's plane and `d` deep. */
const box = (b: BuildingTools, F: FR, u0: number, u1: number, y0: number, y1: number, d: number, c: Col, out = 0) => put(b, F.f, new T.BoxGeometry(u1 - u0, y1 - y0, d), (u0 + u1) / 2, (y0 + y1) / 2, out - d / 2, c);
function core(b: BuildingTools, x: number, z: number, y0: number, y1: number, c: Col = CORE) { b.box(CX, y0, CZ, 2 * x, y1 - y0, 2 * z, c); }

type Floor = {sill: number; head: number};
/** Storeys of windows 2.55 m high, dark panel included, one every 3.36 m down from the head `top`. */
const floors = (top: number, bottom: number, height = 2.55): Floor[] => { const out: Floor[] = []; for (let y = top; y - height >= bottom - 0.01; y -= FLOOR) out.push({sill: y - height, head: y}); return out; };

/**
 * A stretch of granite grid: glass and dark panels lie on the core 0.35 m behind the face, floor bands and piers stand before them, the piers
 * 6 cm proud of the bands. `cols` are the window centres.
 */
function grid(b: BuildingTools, F: FR, u0: number, u1: number, y0: number, y1: number, rows: Floor[], cols: number[], w: number, o: {trimLeft?: number; trimRight?: number; panel?: number} = {}) {
  const a = u0 + (o.trimLeft ?? 0), c = u1 - (o.trimRight ?? 0), glass0 = Math.min(...cols) - w / 2, glass1 = Math.max(...cols) + w / 2, panel = o.panel ?? 0.62;
  for (const r of rows) { box(b, F, glass0, glass1, r.sill + panel, r.head, 0.06, GLASS, -REVEAL + 0.06); box(b, F, glass0, glass1, r.sill, r.sill + panel, 0.12, SILL, -REVEAL + 0.12); }
  // bands between the storeys
  const lines = [y0, ...rows.slice().sort((p, q) => p.sill - q.sill).flatMap(r => [r.sill, r.head]), y1];
  for (let i = 0; i < lines.length; i += 2) if (lines[i + 1] - lines[i] > 0.02) box(b, F, a + 0.05, c - 0.05, lines[i], lines[i + 1], REVEAL - 0.1, STONE, -0.06);
  // piers from the bottom to the top
  const edges = [a, ...cols.slice().sort((p, q) => p - q).flatMap(u => [u - w / 2, u + w / 2]), c];
  for (let i = 0; i < edges.length; i += 2) if (edges[i + 1] - edges[i] > 0.05) box(b, F, edges[i], edges[i + 1], y0, y1, REVEAL + 0.03, STONE);
}
const pitch = (from: number, n: number, step: number) => Array.from({length: n}, (_, i) => from + i * step);
const both = (v: number[]) => [...v.map(x => -x), ...v];

/** The open granite frame round a roof terrace: posts, a beam on them, beams back to the wall and a steel rail. */
function openFrame(b: BuildingTools, F: FR, posts: number[], y0: number, y1: number, back: number) {
  const a = Math.min(...posts), c = Math.max(...posts);
  box(b, F, a - 0.3, c + 0.3, y1 - 0.62, y1, 0.6, STONE);
  for (const u of posts) { box(b, F, u - 0.28, u + 0.28, y0, y1 - 0.62, 0.55, STONE, -0.02); if (back > 1) box(b, F, u - 0.22, u + 0.22, y1 - 0.56, y1 - 0.06, back - 0.6, STONE, -0.6); }
  for (const y of [0.45, 0.8]) box(b, F, a, c, y0 + y, y0 + y + 0.05, 0.05, SILL, -0.2);
}

/** The base: on three sides four storeys of paired windows under one of wide windows; at the entrance a high glass hall behind columns. */
function base(b: BuildingTools, q: number) {
  const F = side(q, BASE.out), wide = pitch(-10.68, 7, 3.56), pairs = wide.flatMap(u => [u - 0.92, u + 0.92]), upper = [{sill: 16.1, head: 18.72}], low = floors(13.9, 1.0);
  // cornice storey with the wide windows
  grid(b, F, -BASE.half, BASE.half, 14.0, BASE.top, upper, wide, 2.85, {panel: 0.7});
  box(b, F, -BASE.half - 0.06, BASE.half + 0.06, 19.05, 19.76, 0.3, STONE, 0.08);
  for (const u of wide) put(b, F.f, new T.BoxGeometry(2.8, 1.3, 0.2).rotateX(-0.12), u, 15.4, -0.04, CORE);
  if (q === FRONT) {
    grid(b, F, -BASE.half, BASE.half, 10.6, 14.0, [floors(13.9, 10.8)[0]], [...both([10.68, 7.12]).flatMap(u => [u - 0.92, u + 0.92])], 1.05);
    for (const u of [-3.56, 0, 3.56]) box(b, F, u - 1.42, u + 1.42, 11.35, 13.9, 0.05, GLASS, 0.05);
    hall(b);
  } else {
    grid(b, F, -BASE.half, BASE.half, 0, 14.0, low, pairs, 1.05);
    // planters on the plinth
    for (const u of [-9, -3, 3, 9]) { box(b, F, u - 1.1, u + 1.1, 0, 1.35, 0.9, CORE, 1.55); box(b, F, u - 1, u + 1, 1.35, 1.75, 0.7, 'green', 1.4); }
  }
  // the short sides of the arm, back to the next step
  for (const s of [-1, 1]) {
    const R = side((q + (s > 0 ? 1 : 3)) % 4, BASE.half), at = -s * (BASE.out + STEP.out) / 2, h = (BASE.out - STEP.out) / 2, near = s > 0 ? {trimLeft: REVEAL + 0.01} : {trimRight: REVEAL + 0.01}, y0 = q === FRONT ? 10.6 : 0;
    grid(b, R, at - h, at + h, y0, 14.0, q === FRONT ? [low[0]] : low, [at - 0.92, at + 0.92], 1.05, near); grid(b, R, at - h, at + h, 14.0, BASE.top, upper, [at], 2.85, {...near, panel: 0.7});
  }
}

/** Hall of the entrance: glass 4.5 m back under the first office storey, four round columns, a dark canopy and the steps. */
function hall(b: BuildingTools) {
  const F = side(FRONT, STEP.out), w = BASE.half - 0.1, depth = BASE.out - STEP.out;
  box(b, F, -w, w, 0.8, 10.3, 0.1, GLASS, 0.1);
  for (let i = 0; i <= 14; i++) { const u = -w + 0.1 + i * (2 * w - 0.2) / 14; box(b, F, u - 0.06, u + 0.06, 0.8, 10.3, 0.16, FRAME, 0.24); }
  for (let y = 2.9; y < 10; y += 1.05) box(b, F, -w, w, y, y + 0.06, 0.08, FRAME, 0.17);
  box(b, F, -1.6, 1.6, 0.8, 3.3, 0.08, 'dark', 0.29);
  box(b, F, -w, w, 10.3, 10.62, depth, 'dark', depth - 0.2);
  for (const u of [-10.4, -4.7, 4.7, 10.4]) put(b, F.f, new T.CylinderGeometry(0.46, 0.46, 9.5, 14), u, 5.55, depth - 1.2, STONE);
  for (let i = 0; i < 4; i++) box(b, F, -5.2, 5.2, i * 0.2, (i + 1) * 0.2, 0.4, CORE, depth + 0.4 * (4 - i));
}

/** The second step: on every side two blocks of six window columns with a slot between them, ending in open frames at 34 m. */
function step(b: BuildingTools, q: number) {
  const F = side(q, STEP.out), rows = floors(28.85, 1.0), high = rows.filter(r => r.sill > BASE.top - 1.5), cols = pitch(4.5, 6, 1.78), SLOT = 3.35;
  for (const s of [-1, 1]) {
    const c = cols.map(u => u * s), [a, e] = s > 0 ? [SLOT, STEP.half] : [-STEP.half, -SLOT];
    grid(b, F, a, e, BASE.top - 0.2, STEP.top, high, c, 1.1);
    openFrame(b, F, [3.65, 7.2, 10.8, 14.4].map(u => u * s), STEP.top, STEP.frame, STEP.out - SHAFT.out);
    for (const u of [5.42, 9, 12.6]) put(b, F.f, new T.BoxGeometry(2.9, 1.2, 0.2).rotateX(-0.12), u * s, 30.1, -0.03, CORE);
    // the strip beside the base, down to the plinth
    const [p, r] = s > 0 ? [BASE.half, STEP.half] : [-STEP.half, -BASE.half];
    grid(b, F, p, r, 0, BASE.top - 0.2, rows.filter(x => x.head < BASE.top - 0.4), [s * 13.6], 0.9);
    // the notch in the corner: one wide window a storey
    const R = side((q + (s > 0 ? 1 : 3)) % 4, STEP.half), at = -s * (STEP.out + STEP.half) / 2, h = (STEP.out - STEP.half) / 2;
    grid(b, R, at - h, at + h, 0, STEP.top, rows, [at], 2.85, s > 0 ? {trimLeft: REVEAL + 0.01} : {trimRight: REVEAL + 0.01});
    openFrame(b, R, s > 0 ? [at + h - 0.3] : [at - h + 0.3], STEP.top, STEP.frame, 1.8);
    box(b, R, at - h, at + h, STEP.frame - 0.62, STEP.frame - 0.04, 0.55, STONE, -0.03);
  }
  // back of the slot: the shaft's own wall, down to the roof of the base
  const B = side(q, SHAFT.out); grid(b, B, -SLOT, SLOT, BASE.top - 0.2, 36.2, floors(35.6, BASE.top), both([0.9, 2.7]), 1.1);
}

/** The shaft: fourteen window columns on every side, granite flanks, and glass corners that rise above it. */
function shaft(b: BuildingTools, q: number) {
  const F = side(q, SHAFT.out), rows = floors(102.8, STEP.top + 0.6), cols = both(pitch(0.9, 7, 1.8)), G = side(q, CORNER);
  grid(b, F, -SHAFT.half, SHAFT.half, 36.2, SHAFT.top, rows.filter(r => r.sill > 36), cols, 1.1);
  for (const s of [-1, 1]) grid(b, F, s > 0 ? 3.35 : -SHAFT.half, s > 0 ? SHAFT.half : -3.35, STEP.top - 0.3, 36.2, rows.filter(r => r.sill < 34 && r.head < 36.2), cols.filter(u => u * s > 3.4), 1.1);
  openFrame(b, F, pitch(-12.6, 8, 3.6), SHAFT.top, SHAFT.frame, SHAFT.out - CORNER);
  for (const s of [-1, 1]) {
    // glass corner, a dark line at every floor
    const [a, c] = s > 0 ? [SHAFT.half, CORNER] : [-CORNER, -SHAFT.half];
    box(b, G, a, c, STEP.top - 0.3, 118, 0.12, GLASS, 0.0);
    for (const r of rows) box(b, G, a, c, r.sill - 0.1, r.sill + 0.5, 0.06, SILL, 0.05);
    box(b, G, s > 0 ? c - 0.14 : a, s > 0 ? c : a + 0.14, STEP.top - 0.3, 118, 0.2, CORE, 0.09);
    // the crown of glass above the shaft, open in the middle
    const [m, e] = s > 0 ? [3.9, CORNER] : [-CORNER, -3.9];
    box(b, G, s > 0 ? m : a + 1.7, s > 0 ? c - 1.7 : e, 106, 118, 0.12, GLASS, 0.0);
    for (let i = 0; i <= 11; i++) { const u = m + (e - m) * i / 11; if (Math.abs(u) < CORNER - 0.3 && Math.abs(u) > 4) box(b, G, u - 0.05, u + 0.05, 106, 118, 0.12, CORE, 0.1); }
    const [m2, e2] = s > 0 ? [m, e - 0.16] : [m + 0.16, e];
    for (const y of [109.4, 112.8, 116.2]) box(b, G, m2, e2, y, y + 0.12, 0.08, CORE, 0.05);
    box(b, G, m2, e2, 117.7, 118.1, 0.3, CORE, 0.12);
  }
}

/** The granite block on top, the round plant room and the mast. */
function cap(b: BuildingTools, q: number) {
  const F = side(q, CAP.out), rows = floors(124.6, 106.6);
  grid(b, F, -CAP.half, CAP.half, 106, 126.2, rows, both([0.9, 2.7, 4.5]), 1.1);
  openFrame(b, F, [-5.95, -2.0, 2.0, 5.95], 126.2, CAP.top, 4);
  for (const s of [-1, 1]) { const R = side((q + (s > 0 ? 1 : 3)) % 4, CAP.half), at = -s * (CAP.out + CAP.half) / 2, h = (CAP.out - CAP.half) / 2; grid(b, R, at - h, at + h, 118, 126.2, floors(124.6, 118.2), [at - 0.9, at + 0.9], 1.1, s > 0 ? {trimLeft: REVEAL + 0.01} : {trimRight: REVEAL + 0.01}); }
}

export function buildRembrandtTower(b: BuildingTools) {
  const R = REVEAL;
  // solid cores behind the grids
  for (const [x, z] of [[BASE.out, BASE.half], [BASE.half, BASE.out]]) if (x > z) core(b, x - R, z - R, 0, BASE.top - 0.3);
  b.box(CX, 0, CZ - BASE.out / 2 + R / 2, 2 * (BASE.half - R), BASE.top - 0.3, BASE.out - R, CORE);
  b.box(CX, 10.6, CZ + BASE.out / 2 - R / 2, 2 * (BASE.half - R), BASE.top - 10.9, BASE.out - R, CORE);
  const S = STEP.out - R, H = STEP.half - R, K = 3.35 + R;
  for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    b.box(CX + i * (K + H) / 2, 0, CZ + j * S / 2, H - K, 29.6, S, CORE); b.box(CX + i * S / 2, 0, CZ + j * (K + H) / 2, S, 29.6, H - K, CORE);
  }
  core(b, SHAFT.out - R, SHAFT.half - R, 0, 103.6); core(b, SHAFT.half - R, SHAFT.out - R, 0, 103.54);
  core(b, CORNER - 0.2, CORNER - 0.2, 29, 106);
  for (const i of [-1, 1]) for (const j of [-1, 1]) b.box(CX + i * (3.9 + CORNER - 0.2) / 2, 106, CZ + j * (3.9 + CORNER - 0.2) / 2, CORNER - 4.1, 12.05, CORNER - 4.1, CORE);
  core(b, CAP.out - R, CAP.half - R, 106, 125.4); core(b, CAP.half - R, CAP.out - R, 106, 125.34);
  for (let q = 0; q < 4; q++) { base(b, q); step(b, q); shaft(b, q); cap(b, q); }
  // plinth round the foot of the tower
  b.box(CX, 0, CZ - 4.1, 2 * (BASE.out + 0.6), 0.7, 2 * 19.9, STONE);
  b.add(new T.CylinderGeometry(6.4, 6.4, 6.9, 24), STONE, CX, 128.85, CZ); b.add(new T.CylinderGeometry(6.6, 6.6, 0.3, 24), FRAME, CX, 132.4, CZ);
  b.add(new T.CylinderGeometry(1.5, 1.8, 5, 12), CORE, CX, 135, CZ); for (const y of [137.6, 138.6, 139.6]) b.add(new T.CylinderGeometry(1.5, 1.5, 0.3, 12), FRAME, CX, y, CZ);
  b.add(new T.CylinderGeometry(0.16, 0.4, 12.5, 8), FRAME, CX, 143.75, CZ);
}
