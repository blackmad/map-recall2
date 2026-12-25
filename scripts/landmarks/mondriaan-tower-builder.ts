import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import type {Col} from './modern-front-kit';
import {REVEAL, floors, grid, panel, sideOf, type GridOptions} from './pier-grid-kit';
import {lettering} from './stroke-lettering';

/**
 * Mondriaan Tower (2001, BAG 0363100012097541): slabs of sand-coloured stone of three heights pushed past one another, with glass bays hung on
 * three of their ends, an open steel canopy at the door and a glass link to the block beside it.
 *
 * Plan from the BAG outline and the national height survey (AHN); storeys, windows and bays read off flat pictures of the north side made from
 * Gemeente Amsterdam panorama recording_2025-06-20_12-01-53_01691, and off _01669, _01682, _01695 (20 June 2025) and
 * recording_2024-10-08_12-29-10_00178, _00236, _00263 (CC BY 4.0). The side towards the Wibautstraat stands behind trees: its upper
 * storeys are taken to be like those of the north side, which the parts that can be seen confirm.
 *
 * Model axes: +x is compass 69.7 degrees, +z compass 159.7. Heights are above the pavement.
 */
const STEP = 3.55, GLASS: Col = 'glass', DARK: Col = 'slate', FRAME: Col = 'white', STONE: Col = 'stone', CORE: Col = 'concrete', STEEL: Col = 'bronze', SILVER: Col = 'copper';
const HIGH = 115, MID = 104.5, LOW = 90;
/** Ground storey: glass three storeys high between stone piers. */
const FOOT = 0.45, HALL = 10.2, BASE = 11.1;
type Side = 0 | 1 | 2 | 3;
/** Places along a side are given as x (north and south) or z (east and west); `t` of the side runs the other way on the north and east. */
const SIGN = [1, -1, -1, 1];

/** A wall from `a` to `c` (x or z) in the plane `at`, with its window columns; the ground storey has one tall pane under every column. */
function wall(b: BuildingTools, q: Side, at: number, a: number, c: number, top: number, cols: number[], w: number, kind: 'strips' | 'windows', o: {ground?: boolean; own?: 'left' | 'right' | 'both' | 'none'; big?: number} = {}) {
  const sg = SIGN[q], F = sideOf(q, 0, 0, q === 0 || q === 1 ? at : -at), [u0, u1] = sg > 0 ? [a, c] : [-c, -a], us = cols.map(x => x * sg), own = o.own ?? 'none', t = REVEAL + 0.01;
  const rows = kind === 'strips' ? floors(102.7, BASE, STEP, 2.8).filter(r => r.head < top - 0.5) : floors(105.4, BASE, STEP, 1.2).filter(r => r.head < (o.big ?? top) - 1);
  const opt: GridOptions = {trimLeft: own === 'left' || own === 'both' ? 0 : t, trimRight: own === 'right' || own === 'both' ? 0 : t, panes: 3, wall: STONE};
  if (kind === 'strips') Object.assign(opt, {sill: 0.75, head: 0.7, louvres: rows.flatMap((r, i) => [11.15, 28.9, 82.15].some(y => Math.abs(r.sill - y) < 0.2) ? [i] : [])}); else opt.sill = 0;
  if (o.big) rows.push({sill: o.big, head: o.big + 4.2});
  grid(b, F, u0, u1, BASE, top, rows, us, w, opt);
  if (!(o.ground ?? true)) return;
  grid(b, F, u0, u1, 0, BASE, [{sill: FOOT, head: HALL}], us, w, {...opt, sill: 0, head: 0, louvres: [], panes: 2, frame: 'dark'});
  for (const y of [3.3, 6.9]) for (const u of us) panel(b, F, u - w / 2, u + w / 2, y, y + 0.09, 0.14, 'dark', -REVEAL + 0.14);
}

/** A glass bay hung on the end of a slab, z -2.9 to 6.7, in boxes of five storeys with a dark joint between them. */
function bay(b: BuildingTools, q: 1 | 3, at: number, top: number) {
  const out = 2.1, Z0 = -2.9, Z1 = 6.7, mid = (Z0 + Z1) / 2, half = (Z1 - Z0) / 2, foot = 13.1, F = sideOf(q, 0, mid, (q === 1 ? at : -at) + out);
  b.box(at + (q === 1 ? 1 : -1) * (out / 2 - 0.1), foot, mid, out + 0.1, top - foot, 2 * half - 0.2, DARK);
  for (const [G, w] of [[F, half], ...[0, 2].map(e => { const S = sideOf(e, at + (q === 1 ? 1 : -1) * out / 2, mid, half); return [S, out / 2] as const; })] as const) {
    for (let y = foot + 0.35; y + 3 < top; y += STEP) { const joint = Math.round((y - foot) / STEP) % 5 === 4; panel(b, G, -w + 0.09, w - 0.09, y, y + (joint ? 2.0 : 2.55), 0.08, GLASS, 0); }
    const n = w > 2 ? 6 : 2; for (let i = 0; i <= n; i++) { const u = -w + 0.08 + (2 * w - 0.16) * i / n; panel(b, G, u - 0.04, u + 0.04, foot + 0.05, top, 0.12, SILVER, 0.06); }
  }
  panel(b, F, -half - 0.1, half + 0.1, foot - 0.25, foot + 0.1, out + 0.05, 'dark', 0.12); panel(b, F, -half - 0.1, half + 0.1, top, top + 0.2, out + 0.05, DARK, 0.12);
}

/** Two thirds of the long sides: a stone frame of three window columns pushed out before the slab, dark strips on either side of it. */
function longSide(b: BuildingTools, q: 0 | 2, at: number, out: number, from: number) {
  const plane = q === 0 ? at : -at, front = q === 0 ? at + out : -(at + out), three = [3.2, 8.55, 13.9];
  wall(b, q, plane, -4.7, 23, MID, [-2.35, ...three, 19.7].sort((x, y) => x - y), 4.3, 'strips', {own: 'both'});
  wall(b, q, front, 0.6, 17.7, 98, three, 4.6, 'strips', {own: 'both', ground: from < 1});
  const z = (plane + front) / 2; b.box(9.15, from, z - Math.sign(front) * 0.2, 17.1 - 0.5, 97.6 - from, out - 0.3, CORE);
  b.box(9.15, 97.6, z - Math.sign(front) * 0.05, 17.1, 0.4, out, STONE);
  const back = front - Math.sign(front) * 0.4; for (const x of [0.76, 17.54]) b.box(x, from, (plane + back) / 2, 0.24, 97.6 - from, Math.abs(back - plane), STONE);
}

/** The canopy before the north door: steel posts in two rows, a grid of beams and glass on top. */
function canopy(b: BuildingTools) {
  const x0 = 0, x1 = 19.5, z0 = -21.8, z1 = -13.9, y = 7.3;
  for (const x of [2, 7.2, 12.4, 17.6]) for (const z of [-20, -15.2]) b.add(new T.CylinderGeometry(0.22, 0.22, y, 10), STEEL, x, y / 2, z);
  for (const z of [z0 + 0.1, -20, -17.6, -15.2, z1 - 0.1]) b.box((x0 + x1) / 2, y, z, x1 - x0, 0.32, 0.16, STEEL);
  for (let x = x0 + 0.1; x < x1; x += 2.41) b.box(x, y + 0.33, (z0 + z1) / 2, 0.12, 0.22, z1 - z0, STEEL);
  b.box((x0 + x1) / 2, y + 0.58, (z0 + z1) / 2, x1 - x0 + 0.6, 0.05, z1 - z0 + 0.6, 'canopyGlass');
}

/** The glass link to the block beside the tower. */
function link(b: BuildingTools) {
  const x0 = -28.7, x1 = -15.5, z0 = -5.5, z1 = 9.2, h = 7.7, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  b.box(cx, 0, cz, x1 - x0 - 0.3, h, z1 - z0 - 0.3, 'dark'); b.box(cx, h, cz, x1 - x0, 0.35, z1 - z0, SILVER); b.box(-29.7, 0, 1.9, 2.4, h - 0.1, 9.6, DARK);
  for (const [q, half, dist] of [[0, (x1 - x0) / 2, (z1 - z0) / 2], [2, (x1 - x0) / 2, (z1 - z0) / 2], [3, (z1 - z0) / 2, (x1 - x0) / 2]] as const) {
    const F = sideOf(q, cx, cz, dist); panel(b, F, -half + 0.1, half - 0.1, 0.3, h, 0.12, GLASS, 0);
    const n = Math.round(half * 2 / 1.85); for (let i = 0; i <= n; i++) { const u = -half + 0.08 + (2 * half - 0.16) * i / n; panel(b, F, u - 0.045, u + 0.045, 0, h, 0.14, SILVER, 0.08); }
    for (let k = 1; k < 5; k++) panel(b, F, -half + 0.05, half - 0.05, k * 1.6, k * 1.6 + 0.07, 0.09, SILVER, 0.045);
  }
}

export function buildMondriaanTower(b: BuildingTools) {
  const R = REVEAL, block = (x0: number, x1: number, z0: number, z1: number, y1: number, c: Col = CORE, y0 = 0) => b.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c);
  // cores: the high slab, the long middle block, the low west slab
  block(1.2, 28.4 - R, -5.7 + R, 9.2 - R, HIGH - 0.5); block(-4.7 + R, 23 - R, -11.2 + R, 14.8 - R, MID - 0.6); block(-15.3 + R, -4, -5.6 + R, 9.3 - R, LOW - 0.5);
  longSide(b, 2, 11.2, 1.8, 0); longSide(b, 0, 14.8, 1.7, BASE);
  // the high slab above the middle block, and its east end
  wall(b, 2, -5.7, 0.9, 28.4, HIGH, [25.4], 2.1, 'windows', {own: 'left', big: 108.4}); wall(b, 0, 9.2, 0.9, 28.4, HIGH, [25.4], 2.1, 'windows', {own: 'right', big: 108.4});
  block(0.94, 1.18, -5.3, 8.8, HIGH - 0.05, STONE, MID - 0.7);
  const E = sideOf(1, 0, 0, 28.4);
  grid(b, E, -9.2, 5.7, 0, BASE, [{sill: 0.6, head: 8.7}], [-2.0], 9.2, {sill: 0, panes: 3, frame: DARK, trimLeft: R + 0.04, trimRight: R + 0.04}); panel(b, E, -6.6, 2.6, 6.3, 6.4, 0.14, DARK, -R + 0.14); panel(b, E, -6.6, 2.6, 5.0, 5.1, 0.14, DARK, -R + 0.14);
  panel(b, E, -9.2 + R + 0.04, 5.7 - R - 0.04, BASE, HIGH, R + 0.03, STONE);
  lettering(b, E.f, 'RABOBANK', -1.9, 9.75, 8.4, 1.35, 0.02, FRAME, 0.24);
  bay(b, 1, 28.4, 109.4); bay(b, 3, -15.3, 86.3);
  // short sides of the middle block
  for (const [z, z2] of [[-11.2, -5.7], [9.2, 14.8]]) { const c = (z + z2) / 2, north = z < 0; wall(b, 1, 23, z, z2, MID, [c], 3.4, 'strips', {own: 'none'}); wall(b, 3, -4.7, z + (north ? 0 : 0.1), z2, MID, [c], 3.4, 'strips', {own: 'none'}); }
  // the low west slab
  for (const [q, z] of [[2, -5.6], [0, 9.3]] as const) wall(b, q, z, -15.3, -4.7, LOW, [-12.9, -7.5], 3.35, 'windows', {own: q === 2 ? 'right' : 'left', big: undefined});
  const W = sideOf(3, 0, 0, 15.3); panel(b, W, -5.6 + R + 0.04, 9.3 - R - 0.04, 0, LOW, R + 0.03, STONE);
  // roofs: parapets, the plant room, the window cleaners' crane
  b.box(8, HIGH - 0.5, 1.8, 12.4, 4.2, 4.6, CORE); b.box(11, HIGH - 0.5, 1.9, 1.2, 6.2, 1.2, STEEL); b.box(12.8, 120.7, 1.9, 6.4, 0.4, 0.5, STEEL); b.box(11, 120.5, 1.9, 1.0, 1.8, 1.0, STEEL);
  canopy(b); link(b);
}
