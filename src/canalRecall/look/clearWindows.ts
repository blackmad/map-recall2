/**
 * Windows that read as windows (2026-12-23, David on the ride: "there's still something weird about the look of windows
 * everywhere"). Beside the street photos at riding distance three things were off:
 *
 *  1. The glass was one foggy grey on nearly every window: the coherent glass (glassReflect.ts) mirrors a pale grey row at
 *     64 % or more whatever the angle. A real pane is dark, with the sky in its upper part, or has a white blind or curtain.
 *  2. The frames were thin and cream: 5 cm with 4 cm bars. The photos' are 8-10 cm and white, bars nearly as thick.
 *  3. The reveal drew an almost black strip down one side and along the head, up to 14 cm: an outline, not a shadow.
 *
 * Flag `?clearWindows=1|0` (global `__canalRecallClearWindows`, env CLEAR_WINDOWS). Off: every texel and the shader text as
 * before. Pure, no DOM.
 */
type FlagGlobals = { __canalRecallClearWindows?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };

/** On: David's yes for the whole city on two streets' before and after (2026-12-23). */
export const CLEAR_WINDOWS_DEFAULT: boolean = true;
export function clearWindowsOn(search?: string): boolean {
  try {
    const g = globalThis as FlagGlobals, q = search ?? g.location?.search;
    if (q) { const v = new URLSearchParams(q).get('clearWindows'); if (v !== null && v !== '') return v !== '0'; }
    if (search === undefined && typeof g.__canalRecallClearWindows === 'boolean') return g.__canalRecallClearWindows;
    const e = search === undefined ? g.process?.env?.CLEAR_WINDOWS : undefined;
    return e === undefined || e === '' ? CLEAR_WINDOWS_DEFAULT : e !== '0';
  } catch { return CLEAR_WINDOWS_DEFAULT; }
}
/** Read once per page: the atlas, the window table and the shader have to agree. */
export const CLEAR_WINDOWS = clearWindowsOn();

type FrameFacts = { frameCm?: number; frameHex?: string; trimDensity?: string; paleAccents?: boolean; openingGroup?: unknown; frameTone?: 'pale' | 'dark'; paintedFrames?: boolean };
/** A window frame's width, cm (canvas px). */
export const frameWidth = (v: FrameFacts, on = CLEAR_WINDOWS): number => v.frameCm ?? (v.trimDensity === 'restrained' ? (on ? 9 : 5) : v.paleAccents ? 13 : on ? 10 : 9);
export const frameColour = (v: FrameFacts, on = CLEAR_WINDOWS): string => v.frameHex ?? (v.openingGroup || v.frameTone === 'dark' ? '#2c302f' : v.paintedFrames ? '#ffffff' : on ? '#fdfdfb' : '#f1ede2');

/** Half the width of a sash bar, canvas px: the meeting rail and post, and the thin bars of a small-paned sash. */
export const BAR_HALF = CLEAR_WINDOWS ? { bar: 3.5, rail: 4, pane: 2 } : { bar: 2, rail: 3, pane: 1.5 };

/** The masonry reveal round the frame: share of the opening and its cap (px), and the shade of its near jamb, far jamb and soffit. */
export const REVEAL = CLEAR_WINDOWS
  ? { shareX: 0.05, maxX: 5, shareY: 0.05, maxY: 7, near: 0.7, far: 0.88, soffit: 0.55 }
  : { shareX: 0.10, maxX: 10, shareY: 0.10, maxY: 14, near: 0.58, far: 0.82, soffit: 0.40 };

/**
 * Lighter glass on trial (2026-12-25, David on four fronts: "looks a bit heavy"). Beside the street photos the clear panes went
 * too far: nearly black, where the photos show a pale grey-blue with the sky in it. `?softGlass=1` goes part of the way back,
 * `?softGlass=2` further; frames, blinds and curtains stay, and a hand-made model's panes get them too (landmarks/modelPanes.ts). Off by default: David picks from the pictures.
 */
export type SoftGlass = 0 | 1 | 2;
export function softGlassLevel(search?: string): SoftGlass {
  try {
    const q = search ?? (globalThis as FlagGlobals).location?.search, v = q ? new URLSearchParams(q).get('softGlass') : null;
    return v === '1' ? 1 : v === '2' ? 2 : 0;
  } catch { return 0; }
}
export const SOFT_GLASS = softGlassLevel();
/** The widest pane a model's `pane` attribute can say (landmarks/modelPanes.ts), metres; a wider sheet keeps the plain view. */
export const PANE_MAX_M = 6;
const SOFT_VIEW = [
  {},
  { interior: '#2a3037', rowTone: '#767d85', reflMin: 0.42, lift: 0.33, coveredUpper: 0.4, coveredGround: 0.4 },
  { interior: '#343b43', rowTone: '#8a9199', reflMin: 0.5, lift: 0.3, coveredUpper: 0.45, coveredGround: 0.45 },
] as const;

/** What changes in the coherent glass (glassReflect.ts GLASS_VIEW_COHERENT). */
export const CLEAR_GLASS = {
  interior: '#1d2126', rowTone: '#5a5e63', reflMin: 0.36, reflVar: 0.1,
  lift: 0.36, liftJitter: 0.06, skyBlend: 0.16, rowAmp: 0.55,
  curtain: '#bdb9b1', roller: '#c0bcb4', net: '#c4c1ba', netCover: 0.58,
  depart: 0.2, fullVenetian: 0.1, fullRoller: 0, parted: 1, kindsPlain: [0.5, 0.62], kindsMuntin: [0.35, 0.5], foldDepth: [0.12, 0.26],
  ...(SOFT_VIEW[SOFT_GLASS] as object),
} as const;

export type GlassPiece = { x0: number; x1: number; z0: number; z1: number; hex: string };
/** The flat glass of a described row's own windows (row-glazing, row-sash): one teal for a whole street before. */
const ROW_PANES = [
  { pane: ['#262d36', '#2c3540', '#343f4b'], light: ['#3d4a59', '#4a5a6b', '#5b6d80'] },
  { pane: ['#465059', '#4e5964', '#58646f'], light: ['#66737f', '#73818e', '#82919f'] },
  { pane: ['#66717b', '#707c87', '#7b8893'], light: ['#8794a0', '#93a1ad', '#a0aebb'] },
] as const;
const ROW_CLEAR = { ...ROW_PANES[SOFT_GLASS], cloth: '#dad6cc', blind: '#d3cfc5', curtained: 0.34, blinded: 0.52 } as const;
/**
 * One window's glass as side-by-side pieces: dark panes under a lighter top light, and behind one window in two a pair of
 * drawn-back curtains or a half-lowered blind. `t`, `t2` in [0, 1) are the window's own; `split` is the foot of the top light.
 */
export function rowClearGlass(x0: number, x1: number, z0: number, split: number, z1: number, t: number, t2: number): GlassPiece[] {
  const w = x1 - x0, h = z1 - z0, tone = Math.min(2, Math.floor(t2 * 3)), pane = ROW_CLEAR.pane[tone], light = ROW_CLEAR.light[tone];
  if (t < ROW_CLEAR.curtained) {
    // Each curtain its own width, so a pair does not read as a frame.
    const a = x0 + w * (0.12 + 0.16 * t2), b = x1 - w * (0.28 - 0.14 * t2), hex = ROW_CLEAR.cloth;
    return [{ x0, x1: a, z0, z1, hex }, { x0: b, x1, z0, z1, hex }, { x0: a, x1: b, z0, z1: split, hex: pane }, { x0: a, x1: b, z0: split, z1, hex: light }];
  }
  if (t < ROW_CLEAR.blinded) {
    const zb = z1 - h * (0.3 + 0.35 * t2);
    return [{ x0, x1, z0: zb, z1, hex: ROW_CLEAR.blind }, { x0, x1, z0, z1: Math.min(zb, split), hex: pane }, ...(zb > split ? [{ x0, x1, z0: split, z1: zb, hex: light }] : [])];
  }
  return [{ x0, x1, z0, z1: split, hex: pane }, { x0, x1, z0: split, z1, hex: light }];
}
