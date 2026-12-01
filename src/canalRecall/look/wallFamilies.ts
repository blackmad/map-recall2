/**
 * Wall families v4 (lane wall-colour-20261130, #407; flag `?palette=v3` / `WALL_PALETTE=v3` restores the old chain).
 *
 * Why: David, 2026-11-29/30, Brouwersgracht and Johannes Vermeerstraat: "way too grey". Measured at both poses (the
 * mesher's own wall pick, meshBuildingFor(...).wallHex, over every baked pand within 150 m): the drawn walls had median
 * C* 7.8 (Johannes Vermeerstraat) and 3.5 (Brouwersgracht), 74 % and 94 % of them under C* 10. The grey came from the
 * measured wall pool (lane W1/W2, measuredWallPool.ts, default on): its readings are dark, cool panorama reads (overcast,
 * shade, the rig's cyan cast), e.g. #888b8a drawn on 60 of 224 Brouwersgracht pands. With the pool off the buurt profiles
 * drew C* 18 / 12.6; the citywide identity palette (CONTEXTUAL_BUILDING_COLOURS, `sideColour`) reaches only bare walls.
 *
 * What replaces it, for an unmeasured pre-1945 pand (canal, c19, school):
 *  - a family (red, brown, dark, buff brick; light or dark paint; grey render) drawn by the pand's id hash with the
 *    shares measured on panorama crops of a stratified sample of pands (area x period; wall-families.json `strata`,
 *    written by scripts/look/wall-family-survey.ts --publish);
 *  - a swatch of that family: the family's measured readings, each lifted to sunlit exposure against its crop's own
 *    light trim (or the measured fallback gain), at quantile picks (`swatches`);
 *  - a pand whose own crop was measured (`pands`) draws that reading instead (exposure guarded: clipped share,
 *    luminance), unless it is a house-row member (the series keeps one wall).
 * Pure: no DOM. The tables are JSON so the survey can rewrite them.
 */
import TABLE from './wall-families.json' with { type: 'json' };
import { labToRgb, rgbToLab } from './brickTone.js';

export const WALL_FAMILIES = ['red-brick', 'brown-brick', 'dark-brick', 'buff-brick', 'light-paint', 'grey-render', 'dark-paint'] as const;
export type WallFamily = (typeof WALL_FAMILIES)[number];
export const WALL_AREAS = ['belt', 'jordaan', 'oud-zuid', 'de-pijp', 'ring19'] as const;
export type WallArea = (typeof WALL_AREAS)[number] | 'other';
export const WALL_PERIODS = ['pre1900', '1900-1944', 'postwar'] as const;
export type WallPeriod = (typeof WALL_PERIODS)[number];
/** Painted families draw the smooth (painted) cells, not brick. */
export const PAINTED_FAMILIES: ReadonlySet<WallFamily> = new Set(['light-paint', 'dark-paint', 'grey-render']);

export type WallFamilyTable = {
  v: number;
  source: string;
  /** Area grid: lng/lat of cell (0, 0) and the step, and `cells["i,j"]` = index into WALL_AREAS. */
  grid: { lng0: number; lat0: number; dLng: number; dLat: number; cells: Record<string, number> };
  /** Family shares per `area|period` (and `*|period`, the pooled shares an unlisted area takes). Sum 1. */
  strata: Record<string, Partial<Record<WallFamily, number>>>;
  /** Display hexes per family (sunlit, quantile picks of the measured readings). */
  swatches: Partial<Record<WallFamily, string[]>>;
  /** Measured pands (16-digit BAG id): display hex and family. */
  pands: Record<string, [string, WallFamily]>;
};
const T = TABLE as unknown as WallFamilyTable;

// --- flag ----------------------------------------------------------------------------------------------------------
/** `?palette=v3` (or WALL_PALETTE=v3 in Node): the old chain (measured pool, buurt profile, period walls). */
export function wallPaletteV4Enabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]palette=(\w+)/.exec(search)?.[1] : undefined, v = q ?? env ?? undefined;
  return v !== 'v3';
}
let cached: boolean | undefined;
export function wallPaletteV4On(): boolean {
  if (cached !== undefined) return cached;
  const g = globalThis as { location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  return (cached = wallPaletteV4Enabled(g.location?.search ?? null, g.process?.env?.WALL_PALETTE ?? null));
}
/** Tests only. */
export const resetWallPaletteFlag = (v?: boolean) => { cached = v; };

// --- classification and exposure (shared by the survey and the tests) -------------------------------------------------
/** sRGB Rec.709 luma of the sunlit white trim the panoramas' summer captures read (measuredWhitePoints.ts SUNLIT_WHITE_LUMA). */
export const SUNLIT_WHITE_LUMA = 219;
/** The gain bounds a crop's trim may imply: outside them the trim is not a white (a dark frame, a burnt-out sky patch). */
export const GAIN_BOUNDS: readonly [number, number] = [0.85, 2.2];
/** Linear gain for a crop with no light trim (measuredWhitePoints.ts FALLBACK_WALL_GAIN, the median over 148 crops). */
export const FALLBACK_GAIN = 1.106;
/** Exposure guard on the raw wall reading's L*: darker is a shade or night read, lighter a burnt-out one. */
export const RAW_L_BOUNDS: readonly [number, number] = [14, 90];

const lin = (v: number) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const unlin = (c: number) => 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const lumaLin = (c: readonly number[]) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
export const hexOf = (c: readonly number[]) => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
export const rgbOf = (hex: string): [number, number, number] => { const n = parseInt(hex.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

/** The linear gain that lifts a crop to sunlit exposure: its light trim to SUNLIT_WHITE_LUMA, else the fallback. */
export function exposureGain(trim: readonly number[] | null): number {
  if (!trim) return FALLBACK_GAIN;
  const g = lumaLin([SUNLIT_WHITE_LUMA, SUNLIT_WHITE_LUMA, SUNLIT_WHITE_LUMA]) / Math.max(1e-4, lumaLin(trim));
  return g < GAIN_BOUNDS[0] || g > GAIN_BOUNDS[1] ? FALLBACK_GAIN : g;
}
/** A raw panorama wall reading at sunlit exposure: a linear gain (chromaticity kept), clipped per channel. */
export function sunlitDisplay(raw: readonly number[], gain: number): [number, number, number] {
  return [0, 1, 2].map(i => unlin(Math.min(1, lin(raw[i]) * gain))) as [number, number, number];
}
/**
 * Brick chroma lift (a judged calibration, David's call; `?palette=v3` is the way back): the panoramas render brick flat.
 * Over the survey the brick faces (mortar removed, cast removed, trim-balanced) read median C* ~11 where the same fronts
 * in sun read as clearly red, orange or brown brick; the pool drew exactly those flat reads and every street went grey.
 * Brick readings keep their measured hue and lightness and take their chroma times this, capped at BRICK_C_MAX.
 */
export const BRICK_CHROMA_LIFT = 2;
export const BRICK_C_MAX = 36;
/** A reading's display colour: sunlit exposure, then (brick only) the chroma lift. */
export function displayOf(raw: readonly number[], gain: number, brick: boolean): [number, number, number] {
  const lit = sunlitDisplay(raw, gain);
  if (!brick) return lit;
  const [L, a, b] = rgbToLab(lit), C = Math.hypot(a, b), k = C > 0 ? Math.min(BRICK_CHROMA_LIFT, BRICK_C_MAX / C) : 1;
  return labToRgb([L, a * k, b * k]).map(v => Math.max(0, Math.min(255, v))) as [number, number, number];
}
/** The family of a display (sunlit) wall colour, from CIE L*, C*, hue. */
export function wallFamilyOf(rgb: readonly number[]): WallFamily {
  const [L, a, b] = rgbToLab(rgb), C = Math.hypot(a, b), h = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  if (L >= 64 && C < 20) return 'light-paint';
  // A dull warm reading is overcast brick, not render (measuredWalls.ts wallClassOf 'brick-dull': the measured sample's
  // C* < 8, hue 20-100 fronts were dark brown brick under overcast light, median L* 35, not painted fronts).
  if (C < 6 && C >= 1.5 && h >= 20 && h <= 100 && L < 64) return L < 36 ? 'dark-brick' : 'brown-brick';
  if (C < 6) return L < 40 ? 'dark-paint' : 'grey-render';
  if (h > 110 && h < 330) return L < 40 ? 'dark-paint' : 'grey-render';
  if (L < 36) return 'dark-brick';
  if (h >= 62 && L >= 52) return 'buff-brick';
  if (h < 52 && C >= 16) return 'red-brick';
  return 'brown-brick';
}

// --- the draw ------------------------------------------------------------------------------------------------------
/** The stratum period of a construction year (null: from the archetype). */
export function wallPeriodOf(year: number | null, archetype: string): WallPeriod {
  if (year !== null && Number.isFinite(year)) return year < 1900 ? 'pre1900' : year < 1945 ? '1900-1944' : 'postwar';
  return archetype === 'canal' ? 'pre1900' : archetype === 'modern' ? 'postwar' : '1900-1944';
}
/** The survey area a point stands in, from the table's grid ('other' outside). */
export function wallAreaAt(lng: number, lat: number, t: WallFamilyTable = T): WallArea {
  const g = t.grid, k = `${Math.floor((lng - g.lng0) / g.dLng)},${Math.floor((lat - g.lat0) / g.dLat)}`;
  const i = g.cells[k];
  return i === undefined ? 'other' : WALL_AREAS[i];
}
const hash = (s: string, salt: string) => { let h = 2166136261; for (const c of salt + s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 2 ** 32; };
export type FamilyDraw = { hex: string; family: WallFamily; painted: boolean; source: 'measured' | 'family' };
/** The stratum's family shares: the area's, else the period's pooled ones. */
export function stratumShares(area: WallArea, period: WallPeriod, t: WallFamilyTable = T): Partial<Record<WallFamily, number>> | null {
  return t.strata[`${area}|${period}`] ?? t.strata[`*|${period}`] ?? null;
}
/** The family draw for a seed (pand id or row seed) at a point: shares by stratum, swatch by a second hash. */
export function familyDraw(seed: string, year: number | null, archetype: string, at: readonly [number, number], t: WallFamilyTable = T): FamilyDraw | null {
  const shares = stratumShares(wallAreaAt(at[0], at[1], t), wallPeriodOf(year, archetype), t);
  if (!shares) return null;
  const u = hash(seed, 'family:');
  let acc = 0, family: WallFamily | null = null;
  for (const f of WALL_FAMILIES) { acc += shares[f] ?? 0; if (u < acc) { family = f; break; } }
  family ??= WALL_FAMILIES.filter(f => (shares[f] ?? 0) > 0).pop() ?? null;
  const list = family ? t.swatches[family] : undefined;
  if (!family || !list?.length) return null;
  return { hex: list[Math.floor(hash(seed, 'swatch:') * list.length)], family, painted: PAINTED_FAMILIES.has(family), source: 'family' };
}
/** A pand's own measured wall (16-digit BAG id, with or without the NL.IMBAG.Pand. prefix), or null. */
export function measuredPandWall(id: string, t: WallFamilyTable = T): FamilyDraw | null {
  const row = t.pands[id.replace(/^NL\.IMBAG\.Pand\./, '')];
  return row ? { hex: row[0], family: row[1], painted: PAINTED_FAMILIES.has(row[1]), source: 'measured' } : null;
}
/** The v4 wall for an unmeasured-by-spec pre-1945 pand: its own reading, else the family draw; null when off. */
export function wallFamilyFor(seed: string, pandId: string | null, year: number | null, archetype: string, at: readonly [number, number] | undefined): FamilyDraw | null {
  if (!at || !wallPaletteV4On() || !(archetype === 'canal' || archetype === 'c19' || archetype === 'school')) return null;
  return (pandId ? measuredPandWall(pandId) : null) ?? familyDraw(seed, year, archetype, at);
}
/** Lab helper for reports. */
export const labOf = (hex: string) => { const [L, a, b] = rgbToLab(rgbOf(hex)); return { L, C: Math.hypot(a, b), h: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 }; };
export { labToRgb };
