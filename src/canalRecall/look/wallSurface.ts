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
 * pass is untouched: the whole cell stays wall, so the building's own tint colours it). Marks are plain rects so the
 * painter needs no new canvas features; every pattern tiles across the cell (the cells repeat per bay and storey).
 * Pixels are about 1 cm (bayTextures.ts BAY_PX 520 for a 4.4-5 m bay). No new layers: the same smooth cells are
 * repainted, so the procedural array stays 256 and the program count does not move.
 *
 * Flag `?wallSurface=1` (page global `__canalRecallWallSurface`, env WALL_SURFACE), default off. The brief named it
 * `?wallFinish`, which lane WC (#384, houseSpec/wallExposure.ts) already owns for the HouseSpec smooth finish.
 * Off: no marks, the cell key unchanged, every pixel as before.
 */

type FlagGlobals = { __canalRecallWallSurface?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };

export const WALL_SURFACE_DEFAULT = false;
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
export type SurfaceMark = { x: number; y: number; w: number; h: number; rgba: string };

/** Mottling cell size (px) and amplitude (alpha of black or white at the noise's extremes), per finish. */
/**
 * Mottle strength (a review aid): `?wallSurface=2` or `=4` multiplies the alpha (MOTTLE_ALPHA) by that factor, capped at 8;
 * `1` (or any other on value) is the strength as built. Read once, as the cells are.
 */
export function wallSurfaceStrength(search?: string): number {
  try {
    const q = search ?? (globalThis as FlagGlobals).location?.search;
    const v = q ? Number(new URLSearchParams(q).get('wallSurface')) : NaN;
    return Number.isFinite(v) && v >= 1 ? Math.min(8, v) : 1;
  } catch { return 1; }
}
export const MOTTLE_PX = 10;
export const MOTTLE_ALPHA: Record<WallSurfaceKind, number> = { stucco: 0.06, render: 0.035 };

/**
 * Tileable value noise in [-1, 1] at (x, y) of a w x h cell: a sum of sines whose periods divide the cell, so the left
 * edge meets the right and the top the bottom. Deterministic; `salt` decorrelates the cells of one building.
 */
export function cellNoise(x: number, y: number, w: number, h: number, salt = 0): number {
  const u = (2 * Math.PI * x) / w, v = (2 * Math.PI * y) / h, s = salt * 1.7;
  const n = 0.5 * Math.sin(u + 2 * v + s) + 0.3 * Math.sin(3 * u - v + 2.1 + s) + 0.2 * Math.sin(5 * u + 3 * v + 4.3 - s)
    + 0.25 * Math.sin(2 * u - 4 * v + 1.3 + 2 * s) + 0.15 * Math.sin(7 * u + 5 * v + 0.7);
  return Math.max(-1, Math.min(1, n / 1.4));
}

const rgba = (dark: boolean, a: number) => `rgba(${dark ? '0,0,0' : '255,255,255'},${+a.toFixed(3)})`;

/** The marks a smooth cell of `part` paints over its white base for finish `kind`, in paint order. */
export function surfaceMarks(kind: WallSurfaceKind, part: CellPart, w: number, h: number, strength = 1): SurfaceMark[] {
  const out: SurfaceMark[] = [];
  const amp = MOTTLE_ALPHA[kind] * strength;
  for (let y = 0; y < h; y += MOTTLE_PX) for (let x = 0; x < w; x += MOTTLE_PX) {
    const n = cellNoise(x + MOTTLE_PX / 2, y + MOTTLE_PX / 2, w, h, part === 'upper' ? 0 : part === 'ground' ? 1 : 2);
    const a = Math.abs(n) * amp;
    if (a >= 0.004) out.push({ x, y, w: Math.min(MOTTLE_PX, w - x), h: Math.min(MOTTLE_PX, h - y), rgba: rgba(n < 0, a) });
  }
  return out;
}

/** Paint marks on a 2D context (the bay painter's colour pass). */
export function paintSurfaceMarks(ctx: { fillStyle: unknown; fillRect(x: number, y: number, w: number, h: number): void }, marks: readonly SurfaceMark[]): void {
  for (const m of marks) { ctx.fillStyle = m.rgba; ctx.fillRect(m.x, m.y, m.w, m.h); }
}
