/**
 * Lane E (depth round, 2026-12-11): the surface under a painted or rendered wall's colour.
 *
 * Why: rider notes 2a163e97 ("buildings with zero texture at all look bad") and 4c7e50dc. A smooth bay cell
 * (bayTextures.ts `wall()`, `wallMaterial: 'smooth'` or a modern preset without brick) is a white fill with 5 % vertical
 * lines every 130 px, so the tint draws one flat colour from pavement to cornice. Real painted and rendered fronts carry
 * a surface: plaster that is never one value (patching, weathering), a darker plinth, panel joints on post-war
 * concrete, painted brick whose coursing shows through the paint. This module draws the first only (mottling).
 *
 * What this module is: the flag, and the marks a smooth cell paints over its white base in the colour pass (the mask
 * pass is untouched: the whole cell stays wall, so the building's own tint colours it). The mottle is written as pixels;
 * it tiles across the cell (the cells repeat per bay and storey).
 * Pixels are about 1 cm (bayTextures.ts BAY_PX 520 for a 4.4-5 m bay). No new layers: the same smooth cells are
 * repainted, so the procedural array stays 256 and the program count does not move.
 *
 * Flag `?wallSurface=1` (page global `__canalRecallWallSurface`, env WALL_SURFACE), default on (owner approved 2026-12-12); `?wallSurface=0`, WALL_SURFACE=0 or the global set false turn it off. The brief named it
 * `?wallFinish`, which lane WC (#384, houseSpec/wallExposure.ts) already owns for the HouseSpec smooth finish.
 * Off: no marks, the cell key unchanged, every pixel as before.
 */

type FlagGlobals = { __canalRecallWallSurface?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };

export const WALL_SURFACE_DEFAULT = true;
/** `?wallSurface=0|1`, else globalThis `__canalRecallWallSurface`, else env WALL_SURFACE, else WALL_SURFACE_DEFAULT. */
export function wallSurfaceOn(search?: string): boolean {
  try {
    const g = globalThis as FlagGlobals;
    const q = search ?? g.location?.search;
    if (q) { const v = new URLSearchParams(q).get('wallSurface'); if (v !== null && v !== '') return v !== '0'; }
    if (search === undefined && typeof g.__canalRecallWallSurface === 'boolean') return g.__canalRecallWallSurface;
    const e = search === undefined ? g.process?.env?.WALL_SURFACE : undefined;
    return e === undefined || e === '' ? WALL_SURFACE_DEFAULT : e !== '0';
  } catch { return WALL_SURFACE_DEFAULT; }
}

/**
 * The finish a smooth cell draws:
 *  - `stucco`: pre-1945 plaster (canal and c19 painted cells): mottling. No block scoring: none of the 25 panorama
 *    reads of step 1 showed a scored ground floor (docs/handoffs/lane-depth-wall-finish-20261211.md).
 *  - `render`: post-1945 render and concrete (modern smooth presets): fainter mottling. No panel joints: the modern smooth
 *    cells are shared by the render and the concrete families (the tint alone tells them apart) and the array has no spare
 *    cell for a concrete one (integrator ruling: joints only on concrete), so the old 5 % lines are dropped too.
 */
export type WallSurfaceKind = 'stucco' | 'render';
export type CellPart = 'upper' | 'ground' | 'plain';

/**
 * Mottle strength (a review aid): `?wallSurface=0.5` or `=2` multiplies the amplitude (MOTTLE_AMP) by that factor,
 * capped at 8; `1` (or any non-numeric on value) is the strength as built. Read once, as the cells are.
 */
export function wallSurfaceStrength(search?: string): number {
  try {
    const q = search ?? (globalThis as FlagGlobals).location?.search;
    const v = q ? Number(new URLSearchParams(q).get('wallSurface')) : NaN;
    return Number.isFinite(v) && v > 0 ? Math.min(8, v) : 1;
  } catch { return 1; }
}

/**
 * Mottle (pass 3, 2026-12-12): smooth multi-octave value noise, periodic over the cell, replaces the 10 px blocks of
 * pass 1, which read as soft-edged stone blocks at 2x and above (coordinator ruling). Feature sizes about 1.5 m, 0.5 m
 * and 0.15 m (the cell is about 1 cm a pixel) at weights 1, 0.5, 0.25; quintic interpolation between lattice points, so
 * there is no straight edge, band or joint anywhere. The wall only darkens (the base is white, the tint multiplies):
 * darkening = MOTTLE_AMP x smoothstep(0, PLATEAU_N, noise), so half the wall stays exactly the flat tint and the rest dips
 * smoothly into soft-topped patches (a plain max(0, noise) left a long tail: a few dark spots, the rest unseen).
 */
export const MOTTLE_OCTAVES: readonly { size: number; weight: number }[] = [{ size: 150, weight: 1 }, { size: 50, weight: 0.5 }, { size: 15, weight: 0.25 }];
/** Peak darkening (fraction of the tint) at strength 1, per finish: stucco a little stronger than render. */
export const MOTTLE_AMP: Record<WallSurfaceKind, number> = { stucco: 0.12, render: 0.077 };

function lattice(ix: number, iy: number, octave: number, salt: number): number {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(octave + 1, 2246822519) ^ Math.imul(salt + 7, 3266489917);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return ((h >>> 0) / 4294967295) * 2 - 1;
}
const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

/**
 * Tileable value noise in [-1, 1] at (x, y) of a w x h cell. Each octave has a whole number of lattice cells across the
 * cell (indices wrap), so the left edge meets the right and the top the bottom. `salt` decorrelates the cell kinds.
 */
export function cellNoise(x: number, y: number, w: number, h: number, salt = 0): number {
  let sum = 0, norm = 0;
  MOTTLE_OCTAVES.forEach(({ size, weight }, o) => {
    const nx = Math.max(1, Math.round(w / size)), ny = Math.max(1, Math.round(h / size));
    const fx = (((x / w) * nx) % nx + nx) % nx, fy = (((y / h) * ny) % ny + ny) % ny;
    const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fade(fx - x0), ty = fade(fy - y0), x1 = (x0 + 1) % nx, y1 = (y0 + 1) % ny;
    const a = lattice(x0, y0, o, salt), b = lattice(x1, y0, o, salt), c = lattice(x0, y1, o, salt), d = lattice(x1, y1, o, salt);
    sum += weight * (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty); norm += weight;
  });
  return Math.max(-1, Math.min(1, sum / norm));
}

/** 0 below n = 0, 1 above PLATEAU_N, smoothstep between: soft-topped patches instead of a long tail of a few dark spots. */
export const PLATEAU_N = 0.35;
const plateau = (n: number) => { const t = Math.max(0, Math.min(1, n / PLATEAU_N)); return t * t * (3 - 2 * t); };

const saltOf = (part: CellPart) => (part === 'upper' ? 0 : part === 'ground' ? 1 : 2);

/** The darkening (0 = the flat tint, at most MOTTLE_AMP x strength) of each pixel of a w x h smooth cell, row-major. */
export function surfaceField(kind: WallSurfaceKind, part: CellPart, w: number, h: number, strength = 1): Float32Array {
  const out = new Float32Array(w * h), amp = MOTTLE_AMP[kind] * strength, salt = saltOf(part);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * w + x] = amp * plateau(cellNoise(x + 0.5, y + 0.5, w, h, salt));
  return out;
}

type PixelCtx = {
  fillStyle: unknown; fillRect(x: number, y: number, w: number, h: number): void;
  createImageData?(w: number, h: number): { data: Uint8ClampedArray }; putImageData?(d: never, x: number, y: number): void;
};

/**
 * Paint a smooth cell's colour pass: white darkened by the field, written as pixels (the wall is the first thing drawn
 * on a fresh, untransformed canvas, bayTextures.ts `draw`). A context without image data falls back to 1 px rows of
 * equal value.
 */
export function paintSurface(ctx: PixelCtx, kind: WallSurfaceKind, part: CellPart, w: number, h: number, strength = 1): void {
  const f = surfaceField(kind, part, w, h, strength);
  const img = ctx.createImageData && ctx.putImageData ? ctx.createImageData(w, h) : undefined;
  if (img?.data && ctx.putImageData) {
    const d = img.data;
    for (let i = 0; i < f.length; i++) { const v = Math.round(255 * (1 - f[i])); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
    ctx.putImageData(img as never, 0, 0);
    return;
  }
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w;) {
    const v = Math.round(255 * (1 - f[y * w + x])); let e = x + 1;
    while (e < w && Math.round(255 * (1 - f[y * w + e])) === v) e++;
    if (v < 255) { ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(x, y, e - x, 1); }
    x = e;
  }
}
