/**
 * Window shape by building period (lane street-look, 2026-12-22; David: "it's pretty surprising how much we're missing
 * the vibe, textures, colors, window shapes"). `?eraWindows=0` restores the earlier draw exactly.
 *
 * Measured two ways:
 *  - sizes from the hand-made fronts: 1,789 houses in the block-face intents (window share, storey and window heights
 *    read on rectified strips), medians over types and authored faces so a long row counts once
 *    (scripts/look/window-shapes.ts repeats it on the 574 whose strip width is in the repository: pitch 1.96 / 2.11 /
 *    2.04 m, share 0.52 / 0.58 / 0.58);
 *  - glazing, heads and frames from 1,360 opus photo reads (artifacts/describer-d1).
 *
 *                    axis pitch  window / axis  window / storey  height : width
 *   before 1860      1.94 m      0.66           0.74             1.8       drawn before: 0.43, 0.61
 *   1860-1914        2.03 m      0.58           0.67             2.1       drawn before: 0.66, 0.69
 *   1915-1944        1.94 m      0.60           0.55             1.7       drawn before: 0.29, 0.58 (generic presets)
 *
 * Checked again the same day, because 97 of the 180 widths stated in those intents are exactly 0.58, the kit's own
 * fallback: 70-odd fronts picked at random and straightened under a ruler (scripts/look/front-rulers.ts, read by eye,
 * frames included). 1860-1914 gave 0.57 and 0.69 (22 fronts), 1915-1944 gave 0.61 and 0.58 (20), so those stand.
 * Before 1860 gave 0.66 and 0.74 (31), not the 0.55 and 0.67 first written here: the piers of the old houses are narrow.
 * The painted upper storey has room for 0.716 (bayTextures.ts bayWindowGeometry), so 0.715 is drawn.
 *
 * So the 19th-century windows were too wide for their piers and read as squat, and the canal houses' too small. Arched
 * heads: 48 % of 1860-1914 fronts (43-50 % in every district read, but 19 % in the Jordaan), which the drawn pool
 * already has (55 %). White frames 86 %. Neither changes here.
 *
 * Presets are corrected in place, as look/c19Windows.ts does: index, trait signature and layer count stay (the
 * procedural array is full), so every pick lands on the same preset and only its painted window moves. The three copies
 * of a cell's geometry (bayTextures painter, windowTable shader, facadeOpenings extras) all read the preset, so they
 * move together. The Plan Zuid presets (0.71) stay: their fronts were measured on their own strips.
 */
import type { BayVariant } from '../bayTextures.js';

type Preset = Omit<BayVariant, 'kind' | 'archetype'>;
type FlagGlobals = { __canalRecallEraWindows?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };

export const ERA_WINDOWS_DEFAULT: boolean = true;
/** `?eraWindows=0|1`, else globalThis `__canalRecallEraWindows`, else env ERA_WINDOWS, else the default. */
export function eraWindowsOn(search?: string): boolean {
  try {
    const g = globalThis as FlagGlobals;
    const q = search ?? g.location?.search;
    if (q) { const v = new URLSearchParams(q).get('eraWindows'); if (v !== null && v !== '') return v !== '0'; }
    if (search === undefined && typeof g.__canalRecallEraWindows === 'boolean') return g.__canalRecallEraWindows;
    const e = search === undefined ? g.process?.env?.ERA_WINDOWS : undefined;
    return e === undefined || e === '' ? ERA_WINDOWS_DEFAULT : e !== '0';
  } catch { return ERA_WINDOWS_DEFAULT; }
}

/** The measured medians per period: window axis pitch (m), window width / pitch, window height / storey. */
export const ERA_SHAPE = {
  canal: { pitchM: 1.94, occupancy: 0.66, height: 0.715 },
  c19: { pitchM: 2.03, occupancy: 0.58, height: 0.69 },
  school: { pitchM: 1.94, occupancy: 0.6, height: 0.56 },
} as const;
/** Window width / pitch of the canal preset with shutters. */
export const SHUTTERED_OCCUPANCY = 0.55;
export type EraArchetype = keyof typeof ERA_SHAPE;
const isEra = (a: string): a is EraArchetype => a in ERA_SHAPE;

/** A generic masonry preset of a pre-1945 archetype at the period's measured window shape; any other preset as given. */
export function eraPreset<P extends Preset>(archetype: string, style: number, preset: P): P {
  if (!isEra(archetype)) return preset;
  // Assemblies, recipe groups and one- or odd-axis cells state their own openings; Plan Zuid was measured on its own.
  if (preset.openingGroup || preset.groundAssembly || preset.entranceAssembly || preset.facadeAssembly || preset.windows === 1) return preset;
  const s = ERA_SHAPE[archetype];
  if (archetype === 'school') {
    if (style > 1) return preset;
    // Six-over-six sashes on a 0.29 share: the reads are casements under a toplight (39 %) and tall lights (26 %).
    return { ...preset, proportions: 'balanced', openingOccupancy: s.occupancy, openingHeight: s.height, sash: 'paired-transom', trimDensity: 'restrained', lintel: preset.lintel ?? 'none', frameCm: 9 };
  }
  if (archetype === 'c19') return preset.openingOccupancy !== undefined && preset.openingOccupancy > s.occupancy ? { ...preset, openingOccupancy: s.occupancy } : preset;
  // A shuttered house keeps piers the open leaves fold back on (SHUTTERED_OCCUPANCY); its painted leaves would meet otherwise.
  // Canal: the presets that state no size (112 px of a 520 px bay) and the restrained ones alike.
  return { ...preset, openingOccupancy: preset.shutters ? SHUTTERED_OCCUPANCY : s.occupancy, openingHeight: Math.max(preset.openingHeight ?? 0, s.height) };
}

/** The axis pitches (m) real fronts span, 2nd to 90th percentile of the read houses (school to the 98th: its triple lights are wide). */
const PITCH_RANGE: Record<EraArchetype, readonly [number, number]> = { canal: [1.34, 2.7], c19: [1.5, 2.83], school: [1.55, 3.4] };

/**
 * Window columns for a street front: the count `read` off a similar house where it leaves a plausible pitch on this width,
 * else the count whose pitch is nearest the period's (by ratio, so a 3 m wall takes two narrow windows and not one squat
 * one). Null for a period without a measured pitch.
 */
export function eraColumns(archetype: string, widthM: number, read?: number): number | null {
  if (!isEra(archetype) || !(widthM > 0)) return null;
  const pitch = ERA_SHAPE[archetype].pitchM, ratio = (n: number) => widthM / n / pitch;
  const [least, most] = PITCH_RANGE[archetype];
  if (read && widthM / read >= least && widthM / read <= most) return read;
  const low = Math.max(1, Math.floor(widthM / pitch));
  // One window on a wall of more than 1.25 pitches would be drawn wider than tall (the 2.8 m corner of De Clercqstraat 42).
  if (low === 1 && ratio(1) > 1.25) return 2;
  return Math.abs(Math.log(ratio(low))) <= Math.abs(Math.log(ratio(low + 1))) ? low : low + 1;
}
