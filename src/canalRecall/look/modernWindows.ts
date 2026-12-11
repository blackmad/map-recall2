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

type Preset = Omit<BayVariant, 'kind' | 'archetype'>;
type FlagGlobals = { __canalRecallModernWindows?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };

/** `?modernWindows=1` (globalThis `__canalRecallModernWindows`, env MODERN_WINDOWS=1). Default off. */
export function modernWindowsOn(search?: string): boolean {
  try {
    const g = globalThis as FlagGlobals;
    if (search === undefined && typeof g.__canalRecallModernWindows === 'boolean') return g.__canalRecallModernWindows;
    const q = search ?? g.location?.search;
    if (q !== undefined) { const v = new URLSearchParams(q).get('modernWindows'); if (v !== null) return v === '1'; }
    return g.process?.env?.MODERN_WINDOWS === '1';
  } catch { return false; }
}

/** The photographed dark frame: the 1981 Dapperbuurt renewal block's grey-blue (pass2/panos/p1981-dapper). */
export const MODERN_DARK_FRAME = '#56626c';
const BASE = { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'punched', openingOccupancy: 0.52, openingHeight: 0.6, trimDensity: 'restrained', lintel: 'none', frameCm: 11, sill: 'board' } as const satisfies Preset;
export const MODERN_CORRECTED: Readonly<Record<number, Preset>> = {
  // brick, light frames: an opening casement under a toplight (1978 Dapperbuurt, 1981 Lennep block).
  0: { ...BASE, sash: 'transom', wallMaterial: 'brick' },
  // brick, dark frames: the same window in the grey-blue frame.
  1: { ...BASE, sash: 'transom', frameTone: 'dark', frameHex: MODERN_DARK_FRAME, wallMaterial: 'brick' },
  // smooth, light frames: three lights, a toplight over two leaves (1950s portiek blocks).
  2: { ...BASE, sash: 'paired-transom' },
  // smooth, dark frames: three lights in grey-blue.
  3: { ...BASE, sash: 'paired-transom', frameTone: 'dark', frameHex: MODERN_DARK_FRAME },
};
