// Facade cells for the three.js building layer (spike, 2026-10-02).
//
// A cell is one bay wide and one storey tall, painted at a fixed 256 x 256
// pixels whatever its metres, so every cell of every style can sit in one
// texture array and be sampled with REPEAT wrapping, mipmaps and anisotropy.
// The wall layout (`facadeLayout.ts`) chooses a whole number of bays per wall
// and a whole number of storeys per building, then stretches a cell by under
// ~15% to fit; the painter works in metres so a brick is a brick at any style.
//
// The procedural cell painter (`paintCell`, the Painted look) was deleted 2026-11-29 (#405, photo look only); the
// cell layer arithmetic (`cellLayer`, `CELL_LAYER_COUNT`) still sets the recipe and glass-block layer offsets, and
// `paintFatihMasonryCell` still paints Fatih's continuous brick into the photo atlas.
//
// RGBA convention: rgb is the final colour for fixed materials (frames, glass,
// stone, doors). For *tintable* wall (brick, render, concrete) rgb is a
// luminance texture near 1.0 and alpha is the tint weight: the shader computes
// `rgb * mix(1, tint, alpha)`. So one cell serves every wall colour, mortar
// stays pale (low alpha), and a white frame stays white on a red wall.
// Everything is pure and deterministic, so it runs in Node tests.

import { FACADE_STYLES, type FacadeStyle } from './genericFacades.js';

export const CELL_PX = 256;
export type CellKind = 'upper' | 'ground' | 'door' | 'plain' | 'shop';
/** `plain` is bare wall (no openings): gable faces and blind ends. */
export const CELL_KINDS: readonly CellKind[] = ['upper', 'ground', 'door', 'plain', 'shop'];
/** Two looks per style (bond, shutters, window heads), picked per building so a street is not one cell. */
export const CELL_VARIANTS = 2;

/** Texture-array layer for a style, variant and cell kind. */
export const cellLayer = (style: FacadeStyle, kind: CellKind, variant = 0): number =>
  (FACADE_STYLES.indexOf(style) * CELL_VARIANTS + (variant % CELL_VARIANTS)) * CELL_KINDS.length + CELL_KINDS.indexOf(kind);
export const CELL_LAYER_COUNT = FACADE_STYLES.length * CELL_VARIANTS * CELL_KINDS.length;

/** Nominal bay width and heights in metres, plus how often a door recurs. */
export type StyleDims = { bay: number; ground: number; storey: number; doorEvery: number };
export const STYLE_DIMS: Record<FacadeStyle, StyleDims> = {
  // 17th/18th-century canal house: two sash windows a floor, one door to the side.
  canal: { bay: 5.0, ground: 3.3, storey: 3.1, doorEvery: 4 },
  // 1860-1914 (Jordaan, Pijp, Oud-West): one tall arched window per bay.
  c19: { bay: 4.4, ground: 3.6, storey: 3.0, doorEvery: 4 },
  // Amsterdam School 1910-1935: ribbon windows between brick piers.
  school: { bay: 4.8, ground: 3.0, storey: 3.0, doorEvery: 3 },
  // 1945-1985 strokenbouw: ribbon windows over white spandrels, balcony slabs.
  postwar: { bay: 3.6, ground: 2.9, storey: 2.85, doorEvery: 4 },
  modern: { bay: 4.2, ground: 3.8, storey: 3.0, doorEvery: 4 },
  tower: { bay: 3.0, ground: 3.2, storey: 3.2, doorEvery: 6 },
};

type Rgb = [number, number, number];

function hash2(a: number, b: number, seed: number): number {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(seed | 0, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** A cell under construction. Coordinates are metres from the bottom-left. */
class Cell {
  readonly data = new Uint8ClampedArray(CELL_PX * CELL_PX * 4);
  readonly kx: number; readonly ky: number;
  constructor(readonly w: number, readonly h: number) { this.kx = CELL_PX / w; this.ky = CELL_PX / h; }

  /** Write one pixel. Row 0 is the bottom of the wall (v = 0). */
  put(px: number, py: number, rgb: Rgb, alpha: number) {
    if (px < 0 || py < 0 || px >= CELL_PX || py >= CELL_PX) return;
    const i = (py * CELL_PX + px) * 4;
    this.data[i] = rgb[0]; this.data[i + 1] = rgb[1]; this.data[i + 2] = rgb[2]; this.data[i + 3] = alpha;
  }
}

// -- Materials ---------------------------------------------------------------

/**
 * Brick in stretcher bond, as luminance + tint weight. Course and brick sizes
 * are adjusted to divide the cell exactly so the cell tiles in both axes.
 * Each brick gets its own brightness (hand-moulded Dutch brick varies a lot),
 * with the odd dark clinker, and the bed joints are pale mortar.
 */
function paintBrick(cell: Cell, seed: number, opts: { y0?: number; y1?: number; contrast?: number; courseM?: number; brickM?: number; flemish?: boolean } = {}) {
  const courses = Math.max(1, Math.round(cell.h / (opts.courseM ?? 0.075)));
  const perCourse = Math.max(2, Math.round(cell.w / (opts.brickM ?? 0.21)));
  const courseH = cell.h / courses, brickL = cell.w / perCourse;
  const contrast = opts.contrast ?? 1;
  const jointH = 0.011, jointW = 0.011;
  const y0 = Math.floor((opts.y0 ?? 0) * cell.ky), y1 = Math.min(CELL_PX, Math.ceil((opts.y1 ?? cell.h) * cell.ky));
  for (let py = y0; py < y1; py++) for (let px = 0; px < CELL_PX; px++) {
    // 3 x 3 samples per pixel so a 4 px course keeps a soft mortar line.
    let lum = 0, mortar = 0;
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) {
      const mx = (px + (sx + 0.5) / 3) / cell.kx, my = (py + (sy + 0.5) / 3) / cell.ky;
      const course = Math.floor(my / courseH);
      const inBed = my - course * courseH < jointH;
      let brick: number, inHead: boolean, header = false;
      if (opts.flemish) {
        // Flemish bond: stretcher, header, stretcher, header, shifted half a unit each course.
        const unit = cell.w / Math.max(2, Math.round(cell.w / (brickL * 1.5)));
        const shifted = ((course % 2 ? mx + unit / 2 : mx) % cell.w + cell.w) % cell.w;
        const u = Math.floor(shifted / unit), within = shifted - u * unit;
        const stretcher = unit * 0.68;
        header = within >= stretcher;
        const start = header ? stretcher : 0;
        brick = u * 2 + (header ? 1 : 0);
        inHead = within - start < jointW;
      } else {
        const shifted = (course % 2 ? mx + brickL / 2 : mx) % cell.w;
        brick = Math.floor(shifted / brickL);
        inHead = shifted - brick * brickL < jointW;
      }
      if (inBed || inHead) { mortar++; lum += 0.95; continue; }
      const r = hash2(brick + (course % 2 ? 7 : 0), course, seed);
      // Dutch headers are often glazed dark; the odd clinker brick too.
      const dark = (header ? 0.84 : 1) * (r < 0.04 ? 0.78 : 1);
      lum += (0.88 + (r - 0.5) * 0.22 * contrast + (hash2(course, 91, seed) - 0.5) * 0.04) * dark;
    }
    const lumean = Math.min(1, lum / 9);
    // Mortar weight: 1 for brick, falling to 0.25 as mortar fills the pixel.
    const alpha = 255 * (1 - 0.75 * (mortar / 9));
    const v = Math.round(lumean * 255);
    cell.put(px, py, [v, v, v], Math.round(alpha));
  }
}

/** Original continuous brick cell for Fatih's existing 5 m / 3.1 m kit UVs.
 * Course/brick sizes are display approximations, not survey measurements. */
export function paintFatihMasonryCell(): Uint8ClampedArray {
  const cell = new Cell(5, 3.1);
  paintBrick(cell, 200454, { contrast: 0.55 });
  return cell.data;
}
