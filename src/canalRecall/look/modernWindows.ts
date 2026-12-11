/**
 * Lane C pass 2 (depth round, 2026-12-11): the windows of generic post-1945 fronts, `?modernWindows=1`.
 *
 * Presets 0-3 of BAY_STYLES.modern (bayLook.ts) draw 91 % of dated post-1945 pands in nine tiles (scripts/look/
 * c19-window-census.ts --archetype=modern): one plain light per window, 0.65 of the bay wide and 0.52 of the storey
 * high, a 5 cm frame (cream or near-black) and no sill. Hand-read on city panoramas (data.amsterdam.nl) of 1953-1982
 * blocks, including the 1981 block of David's Jacob van Lennepstraat note: windows 0.43-0.55 of the front and
 * 0.54-0.67 of the storey; two or three lights (a fixed pane beside or under an opening casement, a toplight); a frame
 * about 9-13 cm, white on four streets of five and a grey-blue on the fifth; a light sill board under every window.
 * Corrected in place, keeping each preset's index, wall material and trait signature (frameTone 'dark' stays dark,
 * now the photographed grey-blue rather than #2c302f), so every pick is unchanged and no layer is added.
 */
import type { BayVariant } from '../bayTextures.js';
import { hashSeed } from '../wallBays.js';
import READINGS from './modern-frame-readings.json' with { type: 'json' };

type Preset = Omit<BayVariant, 'kind' | 'archetype'>;
type FlagGlobals = { __canalRecallModernWindows?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };

/** Pass 4 (2026-12-11): on by default; `?modernWindows=0` (global `__canalRecallModernWindows = false`, env
 *  MODERN_WINDOWS=0) restores the earlier draw exactly. Order: the page query, the global, the env, the default. */
// HELD (pass 4), see look/c19Windows.ts C19_WINDOWS_DEFAULT. Flip: true.
export const MODERN_WINDOWS_DEFAULT: boolean = false;
export function modernWindowsOn(search?: string): boolean {
  try {
    const g = globalThis as FlagGlobals;
    const q = search ?? g.location?.search;
    if (q) { const v = new URLSearchParams(q).get('modernWindows'); if (v !== null && v !== '') return v !== '0'; }
    if (search === undefined && typeof g.__canalRecallModernWindows === 'boolean') return g.__canalRecallModernWindows;
    const e = search === undefined ? g.process?.env?.MODERN_WINDOWS : undefined;
    return e === undefined || e === '' ? MODERN_WINDOWS_DEFAULT : e !== '0';
  } catch { return MODERN_WINDOWS_DEFAULT; }
}

/** The photographed dark frame: the 1981 Dapperbuurt renewal block's grey-blue (pass2/panos/p1981-dapper). */
export const MODERN_DARK_FRAME = '#56626c';
const BASE = { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'punched', openingOccupancy: 0.52, openingHeight: 0.6, trimDensity: 'restrained', lintel: 'none', frameCm: 11, sill: 'board' } as const satisfies Preset;
/*
 * Pass 3 (2026-12-11; David's Lennep note be48c8da: the ground floor repeats the upper window where the photo has a wide
 * window in many lights): every preset's ground cell is one wide window, 0.8 of the bay, in four lights (groundWide).
 * Pass 4b: the wide-plus-narrow pair (bayTextures pairLayout, `pair: 'wide-narrow'`) is out of the shared cells: it changed
 * a described front's opening count (Specsavers, 0363100012078442: three windows a storey to two) and rested on three
 * blocks; a generic-only pair needs its own upper and door cells for presets 0 and 1 (at least four layers, the atlas has
 * one or two spare), so the painter's pair stays unused until such layers exist.
 */
export const MODERN_CORRECTED: Readonly<Record<number, Preset>> = {
  // brick, light frames: an opening casement under a toplight (1978 Dapperbuurt, 1981 Lennep block).
  0: { ...BASE, sash: 'transom', wallMaterial: 'brick', groundWide: true },
  // brick, dark frames: the same window in the grey-blue frame.
  1: { ...BASE, sash: 'transom', frameTone: 'dark', frameHex: MODERN_DARK_FRAME, wallMaterial: 'brick', groundWide: true },
  // smooth, light frames: three lights, a toplight over two leaves (1950s portiek blocks).
  2: { ...BASE, sash: 'paired-transom', groundWide: true },
  // smooth, dark frames: three lights in grey-blue.
  3: { ...BASE, sash: 'paired-transom', frameTone: 'dark', frameHex: MODERN_DARK_FRAME, groundWide: true },
};

/**
 * The frame tone (coordinator's ruling, 2026-12-11): the modern vocabulary puts 47 % of generic post-1945 pands on the
 * dark-frame presets (1, 3), and 80 % of the 1981 Lennep block; the panoramas show dark frames on one street of five
 * (a grey-blue, 1981 Dapperbuurt). Under the flag a generic pand built before MODERN_TWIN_BEFORE whose pick is a
 * dark-frame preset draws its light twin (1 -> 0, 3 -> 2), except a MODERN_DARK_KEEP share of those picks (so one block in five overall, as photographed) chosen by a hash of a seed
 * that is constant along a block, so one block does not alternate frame colours between its stair bays. 1995 on keeps
 * its pick: dark aluminium frames are normal there, and the photos do not cover it.
 */
/** Photographed: dark frames on one post-1945 street of five. */
export const MODERN_DARK_STREETS = 0.2;
/** Drawn today: 1945-1989 generic pands on a dark-frame preset (census, nine tiles: 1,946 of 4,881). */
export const MODERN_DARK_DRAWN = 0.4;
/** The share of dark-frame picks that keep the grey-blue, so the drawn share lands on the photographed one: 0.5. */
export const MODERN_DARK_KEEP = MODERN_DARK_STREETS / MODERN_DARK_DRAWN;
export const MODERN_TWIN_BEFORE = 1995;
const LIGHT_TWIN: Readonly<Record<number, number>> = { 1: 0, 3: 2 };
const DARK_TWIN: Readonly<Record<number, number>> = { 0: 1, 2: 3 };
/**
 * Evidence before the draw: frame tones read by hand from panoramas (modern-frame-readings.json, one entry per block with
 * its receipts and the pands the cut shows). A pand with a reading draws that tone, whatever its year or the hash.
 */
export const MODERN_FRAME_READINGS: ReadonlyMap<string, 'white' | 'grey-blue'> = new Map(
  (READINGS as { blocks: { tone: string; pands: string[] }[] }).blocks.flatMap(b => b.pands.map(id => [id, b.tone === 'grey-blue' ? 'grey-blue' : 'white'] as const)));
const shortId = (id: string) => id.replace(/^NL\.IMBAG\.Pand\./, '');
/** The preset a generic post-1945 pick draws under `?modernWindows=1`: a read tone first, else its light twin unless the block keeps dark frames. */
export function modernFrameStyle(style: number, year: number | null, blockSeed: string, pandId?: string): number {
  const read = pandId !== undefined ? MODERN_FRAME_READINGS.get(shortId(pandId)) : undefined;
  if (read === 'white') return LIGHT_TWIN[style] ?? style;
  if (read === 'grey-blue') return DARK_TWIN[style] ?? style;
  const twin = LIGHT_TWIN[style];
  if (twin === undefined || year === null || !(year < MODERN_TWIN_BEFORE)) return style;
  return (hashSeed(`frame|${blockSeed}`) >>> 8) % 1000 < MODERN_DARK_KEEP * 1000 ? style : twin;
}
/**
 * The block seed when no wall run is known (`run` reaches bayLookFor only under `?wallRuns=1`): the build year, the
 * height to the metre and a 150 m grid cell of the pand's point, which one development shares along its block.
 */
export function modernBlockSeed(id: string, year: number | null, heightM: number, at?: readonly [number, number] | null): string {
  if (!at) return id;
  const cell = `${Math.floor(at[0] * 111320 * Math.cos(at[1] * Math.PI / 180) / 150)},${Math.floor(at[1] * 111320 / 150)}`;
  return `${year}|${Math.round(heightM)}|${cell}`;
}
