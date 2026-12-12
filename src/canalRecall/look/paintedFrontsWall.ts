/**
 * Painted fronts in the game (lane painted-fronts-20261212): the flag and the staged per-pand table, nothing else, so the
 * wall-colour modules can read it without pulling the reader in. The reader is look/paintedFronts.ts; the table is
 * written by scripts/look/painted-fronts/stage.ts into the staging extract, with its receipts beside it.
 *
 * `?paintedFronts=1` (PAINTED_FRONTS=1 in Node, globalThis.__canalRecallPaintedFronts): a pand whose front the city
 * panoramas read as painted at or over the table's confidence bar draws that paint, a swatch of the game's own painted
 * families (light paint, grey render, dark paint), on the painted cells, ahead of its run's draw, its own survey reading
 * and its spec's measured colour. Off (the default): nothing is read, every draw as before.
 * Two draws: `?paintedFronts=1` keeps the pand's own cells and windows and paints them (painted brick: the courses show
 * through the paint, as on most painted canal fronts); `?paintedFronts=smooth` takes the painted (smooth) cells, which
 * exist for one plain window style only (bayLook PAINTED_BASE_STYLE), so the windows change with it.
 */
import TABLE from '../../../public/data/extracts/amsterdam/staging/painted-fronts/painted-fronts-v1.json' with { type: 'json' };
import type { FamilyDraw, WallFamily } from './wallFamilies.ts';

/** The staged table: 16-digit BAG id -> [swatch hex, game family, paint family, confidence]; only readings at or over the bar. */
export type PaintedFrontsTable = { v: 1; source: string; bar: number; pands: Record<string, [string, WallFamily, string, number]> };
const T = TABLE as unknown as PaintedFrontsTable;

export type PaintedFrontsMode = 'off' | 'keep' | 'smooth';
/** `?paintedFronts=1|smooth` (or PAINTED_FRONTS as `env`): default off. */
export function paintedFrontsMode(search?: string | null, env?: string | null): PaintedFrontsMode {
  let q: string | null = null;
  try { q = search ? new URLSearchParams(search).get('paintedFronts') : null; } catch { /* malformed */ }
  const v = q ?? env ?? null;
  return v === null || v === '' || v === '0' ? 'off' : v === 'smooth' ? 'smooth' : 'keep';
}
export const paintedFrontsEnabled = (search?: string | null, env?: string | null): boolean => paintedFrontsMode(search, env) !== 'off';
let cached: PaintedFrontsMode | undefined;
export function paintedFrontsModeNow(): PaintedFrontsMode {
  if (cached !== undefined) return cached;
  const g = globalThis as { __canalRecallPaintedFronts?: boolean | string; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  const q = (() => { try { return g.location?.search ? new URLSearchParams(g.location.search).get('paintedFronts') : null; } catch { return null; } })();
  const gv = g.__canalRecallPaintedFronts;
  if (q === null && gv !== undefined) return (cached = gv === 'smooth' ? 'smooth' : gv ? 'keep' : 'off');
  return (cached = paintedFrontsMode(g.location?.search ?? null, g.process?.env?.PAINTED_FRONTS ?? null));
}
export const paintedFrontsOn = (): boolean => paintedFrontsModeNow() !== 'off';
/** Tests: force the flag (true: keep, a mode, false: off; undefined: read it again). */
export const resetPaintedFrontsFlag = (v?: boolean | PaintedFrontsMode) => { cached = v === undefined ? undefined : v === true ? 'keep' : v === false ? 'off' : v; };

/** The pand's painted front as a wall draw, or null (flag off, not read, under the bar, or brick). */
export function paintedFrontWall(pandId: string | null | undefined, t: PaintedFrontsTable = T): FamilyDraw | null {
  const mode = pandId ? paintedFrontsModeNow() : 'off';
  if (mode === 'off') return null;
  const row = t.pands[String(pandId).replace(/^NL\.IMBAG\.Pand\./, '')];
  // `painted` picks the cells in bayLook: false keeps the pand's own preset (its windows), true the smooth cells.
  return row && row[3] >= t.bar ? { hex: row[0], family: row[1], painted: mode === 'smooth', source: 'measured' } : null;
}
