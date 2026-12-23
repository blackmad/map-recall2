/**
 * Windows of generated housing built 1945-1984 (lane post-war housing, 2026-12-22). `?postwarWindows=0` restores the
 * earlier draw exactly.
 *
 * Measured on city panoramas, a seeded random sample of 150 such houses (scripts/postwar-fronts/: sample.ts, the eye
 * readings in readings.json, the straightened fronts in windows.json):
 *
 *                              photos                                    drawn before
 *   window, flats (22 fronts)  2.2 m wide (1.75-2.7), 1.6 m high         about 1.1 m wide, 1.8 m high
 *   window, low rows (6)       1.55 m wide (1.4-1.6), 1.35 m high        the same upright window
 *   axis pitch (15 fronts)     3.0 m (2.25-3.2)                          2.1 m
 *   storey                     2.7-2.95 m, all alike                     about 3.0 m over a 3.5-4.3 m ground storey
 *   division (106 fronts)      wide light beside a narrow casement 37,   one light under a toplight
 *                              equal lights 33, three lights 29, one 7
 *   frames                     white on all 28 straightened fronts       cream, one block in five grey-blue
 *
 * The bay atlas is full (256 layers), so no cell is added: BAY_STYLES.modern presets 4 and 5, which 19 of 23,894 modern
 * buildings on twelve tiles drew, become the two post-war cells. A street recipe never picks them (it scores the sized
 * presets 0-3 first) and presets 0-3, which described fronts share, stay as they are. Preset 4 is the wide light beside
 * a narrow casement, mirrored in the cell's second window as flats either side of a stair are; preset 5 is two equal lights.
 */
import type { BayVariant } from '../bayTextures.js';
import { hashSeed } from '../wallBays.js';

type Preset = Omit<BayVariant, 'kind' | 'archetype'>;
type FlagGlobals = { __canalRecallPostwarWindows?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };

export const POSTWAR_WINDOWS_DEFAULT: boolean = true;
/** `?postwarWindows=0|1`, else globalThis `__canalRecallPostwarWindows`, else env POSTWAR_WINDOWS, else the default. */
export function postwarWindowsOn(search?: string): boolean {
  try {
    const g = globalThis as FlagGlobals;
    const q = search ?? g.location?.search;
    if (q) { const v = new URLSearchParams(q).get('postwarWindows'); if (v !== null && v !== '') return v !== '0'; }
    if (search === undefined && typeof g.__canalRecallPostwarWindows === 'boolean') return g.__canalRecallPostwarWindows;
    const e = search === undefined ? g.process?.env?.POSTWAR_WINDOWS : undefined;
    return e === undefined || e === '' ? POSTWAR_WINDOWS_DEFAULT : e !== '0';
  } catch { return POSTWAR_WINDOWS_DEFAULT; }
}

export const POSTWAR_YEARS = { from: 1945, to: 1984 } as const;
export const POSTWAR_FRAME = '#f4f3ee';
const BASE = { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'punched', openingOccupancy: 0.7, openingHeight: 0.5, trimDensity: 'restrained', lintel: 'none', frameCm: 9, frameHex: POSTWAR_FRAME, sill: 'board', wallMaterial: 'brick' } as const satisfies Preset;
export const POSTWAR_PRESETS: Readonly<Record<number, Preset>> = {
  4: { ...BASE, sash: 'wide-narrow' },
  5: { ...BASE, sash: 'two-lights' },
};
/** Share of blocks on the wide-and-narrow window; the rest take equal lights (37 and 33 of the 106 read fronts). */
export const WIDE_NARROW_SHARE = 37 / 70;

export type PostwarGrid = { /** Window axis pitch (m). */ pitchM: number; /** The block's seed, for the rest of its front (postwarKit/fronts.ts). */ seed: string };
/** Pitches a block draws from (m): the middle half of the measured spacings. */
const PITCHES = [2.6, 2.85, 3.05] as const;

/** The presets a block's cell replaces: brick (0), dark-framed brick (1) and the diced gallery front (8). Smooth walls (2, 3) are drawn only where
 *  photographs found the area rendered (look/postwarFinish.ts), and keep their cell. */
const RESHAPED: ReadonlySet<number> = new Set([0, 1, 8]);

/**
 * The post-war cell and wall grid of a generated house, one draw per block (`blockSeed`, look/modernWindows.ts
 * modernBlockSeed) so a development repeats one window; null outside the years, or for a preset it does not replace.
 */
export function postwarWindowFor(style: number, year: number | null, blockSeed: string): { style: number; grid: PostwarGrid } | null {
  if (year === null || year < POSTWAR_YEARS.from || year > POSTWAR_YEARS.to || !RESHAPED.has(style)) return null;
  const h = hashSeed(`postwar|${blockSeed}`);
  return {
    style: (h >>> 6) % 1000 < WIDE_NARROW_SHARE * 1000 ? 4 : 5,
    grid: { pitchM: PITCHES[(h >>> 17) % PITCHES.length], seed: blockSeed },
  };
}

/**
 * Storeys on a wall of this height. Counted by eye on 33 straightened fronts: a 2.8 m storey plus what the register's
 * height adds, a raised plinth over the storage or the foot of a pitched roof, so 3.15 m a storey names 28 of the 33
 * right where 2.8 m named 17.
 */
export const postwarStoreys = (exposedM: number): number => Math.max(1, Math.round((exposedM - 0.3) / 3.15));

/** Window columns on a wall of this width: the count whose pitch is nearest the block's, by ratio. */
export function postwarColumns(widthM: number, pitchM: number): number {
  const low = Math.max(1, Math.floor(widthM / pitchM)), off = (n: number) => Math.abs(Math.log(widthM / n / pitchM));
  return off(low) <= off(low + 1) ? low : low + 1;
}
