// The brick refit (2026-12-22): every generated brick wall is brought to the photographed walls, on their bright side.
//
// Measured with `npm run look:street-colour` (docs/street-colour.md) on ordinary houses, each wall read against the white
// woodwork in its own picture. Five things were off, and all are settled here and nowhere else:
//  1. One canal-belt house in five drew a raw family swatch: the brick tone correction (look/c19Windows.ts) skipped every
//     house that anything described (a monument's gable, a trade), so those stood scarlet or orange beside corrected ones.
//     bayLook.ts now corrects every drawn swatch.
//  2. A house in no wall run picked its family and its swatch off two unmixed hashes of its id, so neighbours with
//     consecutive ids all drew the palest buff: five of twelve houses round one Prinsengracht address. It now draws like a
//     run of one, and buff stays for walls measured buff (wallFamilies.ts wallFamilyFor).
//  3. The tone correction left red and brown brick almost one colour. In the photos red brick has twice the chroma of brown
//     (OKLab 4.7 at hue 39 against 2.5 at 47), so red keeps more of its colour here and brown a little less (`FIT_TONE`).
//  4. Some measured runs carry a doubled chroma no Amsterdam brick has (`#f58d73`, `#dea07f`): the soft cap below.
//  5. Lightness is fitted under the Bright light, not today's: `WALL_FIT` below.
// A wall somebody read or authored (a house spec, a mapped colour, a kit) keeps its colour; paint, render and near-white
// walls are not brick and pass through. `?wallFit=0` is the walls as they were.

import { labToRgb, rgbToLab } from './brickTone.js';
import type { ReadBrick } from './stockBrickRead.ts';
import { urlParams } from '../urlParams.ts';

type FlagGlobals = { __canalRecallWallFit?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };

export const WALL_FIT_DEFAULT: boolean = true;
/** `?wallFit=0|1`, else globalThis `__canalRecallWallFit`, else env WALL_FIT, else the default. */
export function wallFitOn(search?: string): boolean {
  try {
    const g = globalThis as FlagGlobals;
    const q = search ?? g.location?.search;
    if (q) { const v = urlParams(q).get('wallFit'); if (v !== null && v !== '') return v !== '0'; }
    if (search === undefined && typeof g.__canalRecallWallFit === 'boolean') return g.__canalRecallWallFit;
    const e = search === undefined ? g.process?.env?.WALL_FIT : undefined;
    return e === undefined || e === '' ? WALL_FIT_DEFAULT : e !== '0';
  } catch { return WALL_FIT_DEFAULT; }
}

/** The drawn swatches' tone per family, in place of c19Windows.ts BRICK_TONE: CIE Lab hue, share of the swatch's chroma kept. */
export const FIT_TONE: Readonly<Record<string, { hueTarget: number; chromaKeep: number }>> = {
  'red-brick': { hueTarget: 45, chromaKeep: 0.48 },
  'brown-brick': { hueTarget: 57, chromaKeep: 0.5 },
  'dark-brick': { hueTarget: 55, chromaKeep: 0.62 },
  'buff-brick': { hueTarget: 70, chromaKeep: 0.56 },
};
/**
 * CIE Lab L*, fitted with the Bright light and the scanned brick on (livelyLight.ts, `?scans=1`): walls between `low` and
 * `high` move by `dL`; what is lighter is folded in at `keep` (a pale brick under Bright turned peach), and so is what is
 * darker (David, 2026-12-22: brighter and more playful than Bike NYC, no dark mood).
 */
export const WALL_FIT = { dL: 1, low: 40, high: 57, keep: 0.5 } as const;
/** Hues under this (rose, mauve: the cameras' cast on red brick) are turned half way to it. */
const HUE_FLOOR = 44;
/** Chroma past `from` is folded in under `max`: a wall may stay the strongest of its street without leaving brick. */
export const WALL_FIT_CAP = { from: 18, max: 24 } as const;
/** Brick, by colour: this much chroma, this hue band (degrees). Anything else is paint, render or stone. */
const BRICK_MIN_C = 6, BRICK_HUES: readonly [number, number] = [15, 85];

const softCap = (c: number) => c <= WALL_FIT_CAP.from ? c : WALL_FIT_CAP.from + (WALL_FIT_CAP.max - WALL_FIT_CAP.from) * (1 - Math.exp(-(c - WALL_FIT_CAP.from) / (WALL_FIT_CAP.max - WALL_FIT_CAP.from)));

/** A generated brick wall's fitted colour; any other colour unchanged. */
export function fitWallHex(hex: string, on = wallFitOn()): string {
  if (!on || !/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  const n = parseInt(hex.slice(1), 16);
  const [L, a, b] = rgbToLab([(n >> 16) & 255, (n >> 8) & 255, n & 255]), C = Math.hypot(a, b), h = Math.atan2(b, a) * 180 / Math.PI;
  if (C < BRICK_MIN_C || h < BRICK_HUES[0] || h > BRICK_HUES[1]) return hex;
  const { low, high, keep, dL } = WALL_FIT, L2 = Math.max(low, Math.min(high, L)) + (L > high ? L - high : L < low ? L - low : 0) * keep + dL;
  const h2 = (h < HUE_FLOOR ? (h + HUE_FLOOR) / 2 : h) * Math.PI / 180, C2 = softCap(C);
  return '#' + labToRgb([L2, C2 * Math.cos(h2), C2 * Math.sin(h2)]).map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
}

/** The brick and red brick a hand-made model draws when its author stated no colour (build-manual-landmarks.ts `palette`): 166
 *  of the 986 models on 2026-12-22, Foam's houses among them. Nobody read them off a photo. */
const STOCK_BRICKS: ReadonlySet<string> = new Set(['#9a5240', '#ac624e']);
/** The same model's wall when somebody read its brick off a photo (stockBrickRead.ts); a stated colour is returned as it is. */
export function readStockBrick(hex: string, read: ReadBrick | null | undefined): string {
  const h = hex.toLowerCase();
  if (read?.stated?.hex === h) return read.stated.brick;
  return !read || !STOCK_BRICKS.has(h) ? hex : h === '#9a5240' ? read.brick : read.accent;
}
/** A street block's house whose photo shows another brick than it was built with, or null. It outranks a measured wall: the pixel
 *  reader that measured it is what the reading corrects, so the caller drops that wall's source, white point and exposure too. */
export function readHouseWall(hex: string, read: ReadBrick | null | undefined): string | null {
  return read?.walls?.get(hex.toLowerCase()) ?? null;
}
/** A model's stock brick, fitted like a generated wall, so it does not stand orange beside its neighbours. Stated colours stay. */
export function fitStockBrick(hex: string, on = wallFitOn()): string {
  return on && STOCK_BRICKS.has(hex.toLowerCase()) ? fitWallHex(hex, true) : hex;
}

/** Past this it is no brick at all but a painted or enamelled red (Klimhal, Volkshotel): those keep their colour. */
const PAINT_FROM_C = 48;
/** A dark, deep red is paint sooner: Geldersekade 114 is painted #7a2a22 in its photo. Red brick states a lighter or weaker one. */
const RED_PAINT = { hueBelow: 38, fromC: 40, lightBelow: 33 } as const;
/** The strongest chroma a fitted red brick wall is drawn with, after the city tint has lifted it. */
export const DRAWN_BRICK_CAP = 27;
const chromaHue = (hex: string) => {
  const n = parseInt(hex.slice(1), 16), [L, a, b] = rgbToLab([(n >> 16) & 255, (n >> 8) & 255, n & 255]);
  return { L, a, b, C: Math.hypot(a, b), h: Math.atan2(b, a) * 180 / Math.PI };
};
/** A red or orange brick over the cap that also came out this light was lifted twice: half of what lies above goes. */
const BRIGHT_BRICK = { fromL: 58, keep: 0.5, hueBelow: 70 } as const;
/**
 * The drawn colour of a brick the author of a hand-made model stated without measuring it, no stronger than the reddest wall
 * the city draws from photographs. 253 of the 1,219 models with a brick stated one past that on 2026-12-22, up to twice as
 * strong, and the lift of dark bricks (cityLook.ts) made them stronger still: Bilderdijkstraat's brown rows drew orange.
 * Lightness and hue stay as stated. `trimL`: the last pass, after the wall gain of a street chunk (cityLook.ts slotTintBytes), which
 * had pushed bricks past the cap again; it also trims the lightness that gain left (BRIGHT_BRICK).
 */
export function capModelBrick(drawn: string, stated: string, on = wallFitOn(), trimL = false): string {
  if (!on || !/^#[0-9a-f]{6}$/i.test(stated) || !/^#[0-9a-f]{6}$/i.test(drawn)) return drawn;
  const s = chromaHue(stated), d = chromaHue(drawn);
  if (d.C <= DRAWN_BRICK_CAP || s.C > PAINT_FROM_C || (s.h < RED_PAINT.hueBelow && s.C > RED_PAINT.fromC && s.L < RED_PAINT.lightBelow) || s.h < BRICK_HUES[0] || s.h > BRICK_HUES[1]) return drawn;
  const k = DRAWN_BRICK_CAP / d.C, L = trimL && d.h < BRIGHT_BRICK.hueBelow && d.L > BRIGHT_BRICK.fromL ? BRIGHT_BRICK.fromL + (d.L - BRIGHT_BRICK.fromL) * BRIGHT_BRICK.keep : d.L;
  return '#' + labToRgb([L, d.a * k, d.b * k]).map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
}
