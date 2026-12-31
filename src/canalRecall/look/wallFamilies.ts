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
import { prewarWall } from './prewarWalls.js';
import TABLE from './wall-families.json' with { type: 'json' };
import { wallFitOn } from './wallFit.ts';
import { labToRgb, rgbToLab } from './brickTone.js';
import { paintedFrontWall } from './paintedFrontsWall.ts';
import { frontWall, type FrontWall } from './frontWalls.ts';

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
/** Brick hue/chroma bounds (CIE Lab): guards against pink/mauve camera cast (< 38°) and overly bright canary yellow (> 73° or warm yellow C* > 22). */
export const BRICK_HUE_MIN = 38;
export const BRICK_HUE_MAX = 73;
export const BRICK_PINK_TARGET_HUE = 42;
export const BRICK_PINK_C_MAX = 24;
export const BRICK_YELLOW_C_MAX = 22;

/** Calibrate a brick wall hex into realistic Amsterdam brick hue/chroma bounds, keeping Lab L* unchanged. Painted families pass through untouched. */
export function calibrateBrickWallHex(hex: string, family: WallFamily): string {
  if (PAINTED_FAMILIES.has(family) || !/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  const [L, a, b] = rgbToLab(rgbOf(hex)), C = Math.hypot(a, b), h = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  let h2 = h, C2 = C, changed = false;
  if (C >= 8 && (h < BRICK_HUE_MIN || h > 300)) {
    h2 = BRICK_PINK_TARGET_HUE;
    C2 = Math.min(C, BRICK_PINK_C_MAX);
    changed = true;
  } else if (C >= 12 && (h > BRICK_HUE_MAX || (h > 66 && C > BRICK_YELLOW_C_MAX))) {
    h2 = h <= 180 ? Math.min(h, BRICK_HUE_MAX) : h;
    C2 = Math.min(C, BRICK_YELLOW_C_MAX);
    changed = true;
  }
  if (!changed) return hex;
  const rad = (h2 * Math.PI) / 180;
  return hexOf(labToRgb([L, C2 * Math.cos(rad), C2 * Math.sin(rad)]));
}

/** A reading's display colour: sunlit exposure, then (brick only) the chroma lift and hue/chroma calibration. */
export function displayOf(raw: readonly number[], gain: number, brick: boolean): [number, number, number] {
  const lit = sunlitDisplay(raw, gain);
  if (!brick) return lit;
  const [L, a, b] = rgbToLab(lit), C = Math.hypot(a, b), k = C > 0 ? Math.min(BRICK_CHROMA_LIFT, BRICK_C_MAX / C) : 1;
  const lifted = labToRgb([L, a * k, b * k]).map(v => Math.max(0, Math.min(255, v))) as [number, number, number];
  return rgbOf(calibrateBrickWallHex(hexOf(lifted), 'red-brick'));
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
/**
 * The run path's hash (`?wallRuns=1` only; the old draw keeps `hash`, byte-identical): FNV-1a with murmur3's fmix32 on
 * the state. Without the finaliser, seeds that differ only in their last characters land close together (the 13
 * Brederodestraat segment seeds `du:ring:15751`...`15765` all fell in 0.84-0.95 of the family draw).
 */
export function mixedHash01(s: string, salt: string): number {
  let h = 2166136261;
  for (const c of salt + s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 2 ** 32;
}
export type FamilyDraw = { hex: string; family: WallFamily; painted: boolean; source: 'measured' | 'family' | 'run-measured' | 'run-family' };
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
/** The brick an eye read off the row's street photo (look/prewarWalls.ts): the family as read, the row's swatch or the seed's. */
export function readPandWall(id: string, seed: string, t: WallFamilyTable = T): FamilyDraw | null {
  const read = prewarWall(id), list = read ? t.swatches[read.family] : undefined;
  if (!read || !list?.length) return null;
  const at = read.swatch ?? Math.floor(mixedHash01(seed, 'swatch:') * list.length);
  // 'run-family': a swatch, so it takes the same tone correction as a drawn one (bayLook.ts).
  return { hex: list[at % list.length], family: read.family, painted: false, source: 'run-family' };
}
/** A front read off its own photo (look/frontWalls.ts): brick in the game's swatches, paint and stone in the colour itself. */
export function readFrontWall(id: string, seen: FrontWall, seed: string, t: WallFamilyTable = T): FamilyDraw {
  const row = readPandWall(id, seed, t), list = seen.brick ? t.swatches[seen.brick] : undefined;
  if (row && row.family === seen.brick) return row;
  if (seen.brick && list?.length) return { hex: list[Math.floor(mixedHash01(seed, 'swatch:') * list.length)], family: seen.brick, painted: false, source: 'run-family' };
  // Plaster and stone take the smooth cells: on brick cells a cream front read as yellow brick (Sarphatistraat, 2026-12-27).
  return { hex: seen.hex, family: wallFamilyOf(rgbOf(seen.hex)), painted: seen.painted, source: 'measured' };
}
/** A pand's own measured wall (16-digit BAG id, with or without the NL.IMBAG.Pand. prefix), or null. */
export function measuredPandWall(id: string, t: WallFamilyTable = T): FamilyDraw | null {
  const row = t.pands[id.replace(/^NL\.IMBAG\.Pand\./, '')];
  return row ? { hex: calibrateBrickWallHex(row[0], row[1]), family: row[1], painted: PAINTED_FAMILIES.has(row[1]), source: 'measured' } : null;
}
/**
 * The families an unmeasured run (or lone pand) may draw under `?wallRuns=1`: brick only. Paint and render need a
 * measurement: a light-paint, dark-paint or grey-render front appears only on a pand with its own reading, an exception
 * inside its run. One named set so the integrator can widen it (a sibling lane audits the survey's grey-render share).
 */
export const RUN_DRAW_FAMILIES: readonly WallFamily[] = ['red-brick', 'brown-brick', 'dark-brick', 'buff-brick'];
/**
 * The run draw (`?wallRuns=1`): the stratum's shares restricted to RUN_DRAW_FAMILIES and renormalised, the family and the
 * swatch picked by the mixed hash of the run seed, so every member of a run draws one wall.
 */
export function runFamilyDraw(seed: string, year: number | null, archetype: string, at: readonly [number, number], t: WallFamilyTable = T, families: readonly WallFamily[] = RUN_DRAW_FAMILIES): FamilyDraw | null {
  const all = stratumShares(wallAreaAt(at[0], at[1], t), wallPeriodOf(year, archetype), t);
  if (!all) return null;
  const allowed = families.filter(f => (all[f] ?? 0) > 0 && t.swatches[f]?.length);
  const total = allowed.reduce((s, f) => s + (all[f] ?? 0), 0);
  if (!allowed.length || !(total > 0)) return null;
  const u = mixedHash01(seed, 'family:') * total;
  let acc = 0, family = allowed[allowed.length - 1];
  for (const f of allowed) { acc += all[f] ?? 0; if (u < acc) { family = f; break; } }
  // `?runBuff=0`: a run whose draw lands on buff draws again among the other brick families (its own salt), so every run
  // that did not land on buff keeps exactly the wall it has today.
  if (family === 'buff-brick' && !runBuffOn()) {
    const rest = allowed.filter(f => f !== 'buff-brick');
    const restTotal = rest.reduce((s, f) => s + (all[f] ?? 0), 0);
    if (rest.length && restTotal > 0) {
      const u2 = mixedHash01(seed, 'family-no-buff:') * restTotal;
      let acc2 = 0; family = rest[rest.length - 1];
      for (const f of rest) { acc2 += all[f] ?? 0; if (u2 < acc2) { family = f; break; } }
    }
  }
  const list = t.swatches[family]!;
  return { hex: list[Math.floor(mixedHash01(seed, 'swatch:') * list.length)], family, painted: PAINTED_FAMILIES.has(family), source: 'run-family' };
}
/**
 * Measured paint or render is not trusted on one house (integrator, 2026-12-11, on the wall audit's 26 house fronts:
 * "grey render" right 7 of 13, "dark paint" 1 of 4, "light paint" 0 of 4; the misses were shaded or overcast brick and
 * bright trim). A run is painted or rendered only when at least RUN_PAINT_MIN_MEMBERS of its measured members read
 * painted or rendered and they are at least RUN_PAINT_MIN_SHARE of its measured members. A judgement on a small sample:
 * the two thresholds are named so they can be moved.
 */
export const RUN_PAINT_MIN_MEMBERS = 2;
export const RUN_PAINT_MIN_SHARE = 0.5;
/**
 * A lone painted or rendered reading inside a run (one that does not carry the run) takes the run's brick. True would let
 * it keep its own reading again (for when a shade/exposure guard on the readings exists).
 */
export const TRUST_LONE_PAINT_IN_RUN = false;

const medianLabHex = (hexes: readonly string[]) => {
  const labs = hexes.map(h => rgbToLab(rgbOf(h)));
  const med = (k: number) => { const v = labs.map(l => l[k]).sort((x, y) => x - y), n = v.length; return n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2; };
  return hexOf(labToRgb([med(0), med(1), med(2)]));
};
/**
 * The run evidence sources, strongest first (lane wall-runs, 2026-12-11). A pand with several readings contributes its
 * strongest; a run uses its photo-read members (RUN_PHOTO_READ) and falls back on the weaker judged readings only when it
 * has none. Within the pool every reading counts once (median, and the painted-run rule below).
 *   spec-reviewed  a HouseSpec wall a person reviewed or authored (`src.wallHex` reviewed | author)
 *   spec-measured  a HouseSpec wall measured on the street-level panorama (streetlevel-measured)
 *   face           a block-face house's palette brick: its own override or design palette, else the strip measurement
 *   survey         the wall survey (`wall-families.json` `pands`)
 *   judged-row     a judged district row's wall (`front-records/row-front.json`, wall.source judged)
 */
export const RUN_EVIDENCE_TRUST = ['spec-reviewed', 'spec-measured', 'face', 'survey', 'judged-row'] as const;
export type RunEvidenceTier = typeof RUN_EVIDENCE_TRUST[number];
export const RUN_PHOTO_READ: ReadonlySet<RunEvidenceTier> = new Set(['spec-reviewed', 'spec-measured', 'face', 'survey']);
/** One pand's wall reading as run evidence: the colour its own source draws, its family, and the source. */
export type RunReading = { hex: string; family: WallFamily; tier: RunEvidenceTier };
/** Per bare pand number (no NL.IMBAG.Pand. prefix), keep the stronger of two readings. */
export function addRunReading(into: Map<string, RunReading>, pandId: string, r: RunReading): void {
  const id = pandId.replace(/^NL\.IMBAG\.Pand\./, ''), have = into.get(id);
  if (!have || RUN_EVIDENCE_TRUST.indexOf(r.tier) < RUN_EVIDENCE_TRUST.indexOf(have.tier)) into.set(id, r);
}
/** The wall survey as run readings (tier `survey`). */
export function surveyRunReadings(t: WallFamilyTable = T): Map<string, RunReading> {
  const out = new Map<string, RunReading>();
  for (const [id, [hex, family]] of Object.entries(t.pands)) out.set(id, { hex, family, tier: 'survey' });
  return out;
}
export type RunEvidence = {
  /** The run's measured wall, encoded for the tiles' `runWalls` (`#rrggbb:<index into WALL_FAMILIES>`), or null. */
  value: string | null;
  /** Members with a reading in the pool used (photo-read, else judged), of them painted or rendered. */
  measured: number; painted: number;
  /** Painted or rendered readings the run carries (they make it a painted run), and those it overrides with its brick. */
  paintKept: number; paintOverridden: number;
  /** Which pool decided: photo-read readings, judged rows only, or none. */
  pool: 'photo' | 'judged' | null;
  /** Readings in the pool by source. */
  tiers: Partial<Record<RunEvidenceTier, number>>;
};
/**
 * A run's wall from its members' own readings, offline (build-wall-rows.ts stamps `runWalls`). The pool is the members'
 * photo-read readings, else (none) their judged-row readings; then:
 *  - painted run: >= RUN_PAINT_MIN_MEMBERS painted/rendered readings that are >= RUN_PAINT_MIN_SHARE of the pool: the
 *    commonest painted family among them, the per-channel Lab median of that family's readings;
 *  - else the Lab median of the brick readings (painted ones overridden);
 *  - else no value (the run draws among the brick families; a lone painted reading is overridden all the same).
 * `readings` defaults to the wall survey alone (the rule as first published).
 */
export function runEvidence(pandIds: readonly string[], t: WallFamilyTable = T, minMembers = RUN_PAINT_MIN_MEMBERS, minShare = RUN_PAINT_MIN_SHARE, readings?: ReadonlyMap<string, RunReading>): RunEvidence {
  const all = pandIds.map(id => { const k = id.replace(/^NL\.IMBAG\.Pand\./, ''); return readings ? readings.get(k) : (r => r ? { hex: r[0], family: r[1], tier: 'survey' as const } : undefined)(t.pands[k]); })
    .filter((r): r is RunReading => !!r);
  const photo = all.filter(r => RUN_PHOTO_READ.has(r.tier)), rows = photo.length ? photo : all;
  const pool = rows.length ? (photo.length ? 'photo' as const : 'judged' as const) : null;
  const tiers: Partial<Record<RunEvidenceTier, number>> = {};
  for (const r of rows) tiers[r.tier] = (tiers[r.tier] ?? 0) + 1;
  const painted = rows.filter(r => PAINTED_FAMILIES.has(r.family)), brick = rows.filter(r => !PAINTED_FAMILIES.has(r.family));
  const base = { measured: rows.length, painted: painted.length, pool, tiers };
  if (painted.length >= minMembers && painted.length >= minShare * rows.length) {
    const tally = new Map<WallFamily, number>();
    for (const r of painted) tally.set(r.family, (tally.get(r.family) ?? 0) + 1);
    const family = [...tally].sort((x, y) => y[1] - x[1] || WALL_FAMILIES.indexOf(x[0]) - WALL_FAMILIES.indexOf(y[0]))[0][0];
    const hex = medianLabHex(painted.filter(r => r.family === family).map(r => r.hex));
    return { ...base, value: `${hex}:${WALL_FAMILIES.indexOf(family)}`, paintKept: painted.length, paintOverridden: 0 };
  }
  if (brick.length) {
    const hex = medianLabHex(brick.map(r => r.hex));
    // The median of brick readings is brick: a dull median that classifies as paint keeps the brick family nearest it.
    const f = wallFamilyOf(rgbOf(hex)), family = PAINTED_FAMILIES.has(f) ? (rgbToLab(rgbOf(hex))[0] < 36 ? 'dark-brick' : 'brown-brick') : f;
    return { ...base, value: `${hex}:${WALL_FAMILIES.indexOf(family)}`, paintKept: 0, paintOverridden: painted.length };
  }
  return { ...base, value: null, paintKept: 0, paintOverridden: painted.length };
}
/** The median measured brick of a run (runEvidence's brick branch alone), or null. */
export function runMedianBrick(pandIds: readonly string[], t: WallFamilyTable = T): string | null {
  const brick = pandIds.map(id => t.pands[id.replace(/^NL\.IMBAG\.Pand\./, '')]).filter(r => r && !PAINTED_FAMILIES.has(r[1])).map(r => r[0]);
  return brick.length ? medianLabHex(brick) : null;
}
/** A run's measured wall (`runWalls` value: `#rrggbb` or `#rrggbb:<family index>`), as a draw; null when malformed. */
export function runMeasuredWall(value: string): FamilyDraw | null {
  const m = /^(#[0-9a-f]{6})(?::(\d))?$/i.exec(value);
  if (!m) return null;
  const family = m[2] !== undefined && WALL_FAMILIES[Number(m[2])] ? WALL_FAMILIES[Number(m[2])] : wallFamilyOf(rgbOf(m[1]));
  return { hex: calibrateBrickWallHex(m[1].toLowerCase(), family), family, painted: PAINTED_FAMILIES.has(family), source: 'run-measured' };
}

// --- the run flag (default on since 2026-12-11, the owner: "sure, wallruns=1 on by default") ----------------------------
/** Runs default: on. `?wallRuns=0`, globalThis.__canalRecallWallRuns = false or WALL_RUNS=0 in Node restore the per-pand walls. */
export const WALL_RUNS_DEFAULT = true;
/** One wall per run (wallRows.ts): `?wallRuns=0|1`, else globalThis.__canalRecallWallRuns, else WALL_RUNS=0|1, else WALL_RUNS_DEFAULT. */
export function wallRunsEnabled(search?: string | null, env?: string | null): boolean {
  const g = globalThis as { __canalRecallWallRuns?: boolean };
  if (search === undefined && typeof g.__canalRecallWallRuns === 'boolean') return g.__canalRecallWallRuns;
  let q: string | null = null;
  try { q = search ? new URLSearchParams(search).get('wallRuns') : null; } catch { /* malformed */ }
  const v = q ?? env ?? null;
  return v === null || v === '' ? WALL_RUNS_DEFAULT : v !== '0';
}
let runsCached: boolean | undefined;
export function wallRunsOn(): boolean {
  if (runsCached !== undefined) return runsCached;
  const g = globalThis as { __canalRecallWallRuns?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  // The page query outranks the global (as every other look flag); the global outranks WALL_RUNS and the default.
  const q = (() => { try { return g.location?.search ? new URLSearchParams(g.location.search).get('wallRuns') : null; } catch { return null; } })();
  if (q === null && typeof g.__canalRecallWallRuns === 'boolean') return (runsCached = g.__canalRecallWallRuns);
  return (runsCached = wallRunsEnabled(g.location?.search ?? null, g.process?.env?.WALL_RUNS ?? null));
}
/** Tests and reports: force the run flag (undefined: read it again). */
export const resetWallRunsFlag = (v?: boolean) => { runsCached = v; };

// --- buff brick in the run draw (`?runBuff`, default off: no buff by chance) ------------------------------------------------
/**
 * Buff brick by the dice. The Oud-West run-colour pilot (2026-12-12, 802 runs read from the city panoramas) found buff on
 * about 3 % of runs where the draw gives it to 10 %, and a blind judge named a buff run where the street has none as the
 * clearest miss (Van Eeghenstraat, Brederodestraat). A red run drawn brown is a mild miss; a buff run among red ones is
 * not. Default (owner approved 2026-12-12): an unmeasured run never draws buff; buff appears only where a member was
 * measured buff, the rule paint and render already follow. `?runBuff=1` (RUN_BUFF=1, globalThis.__canalRecallRunBuff =
 * true) brings back the dice draw; `?runBuff=0` is the default.
 */
export const RUN_BUFF_DEFAULT = false;
export function runBuffEnabled(search?: string | null, env?: string | null): boolean {
  const g = globalThis as { __canalRecallRunBuff?: boolean };
  if (search === undefined && typeof g.__canalRecallRunBuff === 'boolean') return g.__canalRecallRunBuff;
  let q: string | null = null;
  try { q = search ? new URLSearchParams(search).get('runBuff') : null; } catch { /* malformed */ }
  const v = q ?? env ?? null;
  return v === null || v === '' ? RUN_BUFF_DEFAULT : v !== '0';
}
let buffCached: boolean | undefined;
export function runBuffOn(): boolean {
  if (buffCached !== undefined) return buffCached;
  const g = globalThis as { __canalRecallRunBuff?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  const q = (() => { try { return g.location?.search ? new URLSearchParams(g.location.search).get('runBuff') : null; } catch { return null; } })();
  if (q === null && typeof g.__canalRecallRunBuff === 'boolean') return (buffCached = g.__canalRecallRunBuff);
  return (buffCached = runBuffEnabled(g.location?.search ?? null, g.process?.env?.RUN_BUFF ?? null));
}
/** Tests and reports: force the buff flag (undefined: read it again). */
export const resetRunBuffFlag = (v?: boolean) => { buffCached = v; };

/**
 * The v4 wall for an unmeasured-by-spec pre-1945 pand: its own reading, else the family draw; null when off.
 * `?wallRuns=1`, a pand in a run (`run`, its run seed; `runValue`, the run's measured wall from the tiles' `runWalls`):
 * the run's measured wall for every member (a painted run only by runEvidence's rule); else, with no value, a member's
 * own brick reading (tiles without `runWalls`) or, with TRUST_LONE_PAINT_IN_RUN, its own painted one; else the run draw
 * (brick families, mixed hash) on the run seed. A pand in no run: exactly as with the flag off.
 */
export function wallFamilyFor(seed: string, pandId: string | null, year: number | null, archetype: string, at: readonly [number, number] | undefined, run?: string | null, runValue?: string | null): FamilyDraw | null {
  if (!at || !wallPaletteV4On() || !(archetype === 'canal' || archetype === 'c19' || archetype === 'school')) return null;
  // `?paintedFronts=1` (look/paintedFrontsWall.ts): a front the panoramas read as painted, over the bar, draws its paint
  // ahead of the run and its own survey reading. Off: null.
  const paint = paintedFrontWall(pandId);
  if (paint) return paint;
  // The house's own photo, read by eye (look/frontWalls.ts). A brick keeps the row's swatch where the row was read the same.
  const seen = pandId ? frontWall(pandId) : null;
  if (seen && pandId) return readFrontWall(pandId, seen, run ?? seed);
  const own = pandId ? measuredPandWall(pandId) : null;
  const read = !own && pandId ? readPandWall(pandId, run ?? seed) : null;
  // Ahead of the run's measured wall: on read homes that calls red fronts red 40 % of the time (2026-12-22).
  if (read) return read;
  if (!wallRunsOn()) return own ?? familyDraw(seed, year, archetype, at);
  if (!run) {
    // The refit (look/wallFit.ts): a house in no run draws like a run of one. Its own draw hashed the id twice without
    // mixing, so neighbours with consecutive ids all landed on one swatch, the palest buff: whole canal rows stood peach.
    return own ?? (wallFitOn() ? runFamilyDraw(seed, year, archetype, at) : null) ?? familyDraw(seed, year, archetype, at);
  }
  const measured = runValue ? runMeasuredWall(runValue) : null;
  if (measured) return measured;
  if (own && (!own.painted || TRUST_LONE_PAINT_IN_RUN)) return own;
  return runFamilyDraw(run, year, archetype, at);
}
/**
 * The per-house wall tone factor the mesher and the facade record multiply the wall by. Today (and for a pand in no run):
 * 0.9-1.1 per house. Inside a run (`?wallRuns=1`, MeshBuilding.wallRun set): 0.97-1.03 per house on the run's own
 * 0.94-1.06, so a run reads as one brick with a little life. `houseU`, `runU` in [0, 1).
 */
export function wallToneJitter(houseU: number, runU: number | null | undefined): number {
  return runU === null || runU === undefined ? 0.9 + houseU * 0.2 : (0.97 + houseU * 0.06) * (0.94 + runU * 0.12);
}
/** Lab helper for reports. */
export const labOf = (hex: string) => { const [L, a, b] = rgbToLab(rgbOf(hex)); return { L, C: Math.hypot(a, b), h: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 }; };
export { labToRgb };
