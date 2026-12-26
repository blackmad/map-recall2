/**
 * Small-paned sashes on generated fronts (2026-12-22). `?smallPanes=0` restores the earlier draw.
 *
 * The photo reads (artifacts/describer-d1, 384 readable old-town fronts with a BAG year; scripts/look/small-panes.ts) say how
 * many fronts really show a grid of small panes on their upper floors:
 *
 *                 photos              drawn before (scripts/look/c19-window-census.ts, four old-town tiles)
 *   before 1860   45 of 154  29 %     64 %: every canal preset without a stated sash painted six-over-six
 *   1860-1914     13 of 230   6 %      0 %: no preset painted them
 *   1860-1914 outside the old town: 1 of 48, so nothing is drawn there.
 *
 * So the canal presets with pale blocks and with dark frames take large panes under a toplight, which leaves 30 %. A front
 * whose own photo was read draws what the photo says, both ways, 1860-1914 too. The 6 % are not drawn at random: a draw is
 * wrong on 94 houses of 100 (four drawn ones looked up on the panoramas on 22 December, none had small panes), so an
 * unread 1860-1914 front keeps its large panes.
 */
import type { BayVariant } from '../bayTextures.js';

type FlagGlobals = { __canalRecallSmallPanes?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
/** `?smallPanes=0|1`, else globalThis `__canalRecallSmallPanes`, else env SMALL_PANES, else on. */
export function smallPanesOn(search?: string): boolean {
  try {
    const g = globalThis as FlagGlobals, q = search ?? g.location?.search;
    if (q) { const v = new URLSearchParams(q).get('smallPanes'); if (v !== null && v !== '') return v !== '0'; }
    if (search === undefined && typeof g.__canalRecallSmallPanes === 'boolean') return g.__canalRecallSmallPanes;
    const e = search === undefined ? g.process?.env?.SMALL_PANES : undefined;
    return e === undefined || e === '' || e !== '0';
  } catch { return true; }
}

const SMALL = new Set(['sash-small-panes', 'sash-6-over-6', 'sash-8-over-8', 'sash-9-over-9', 'six-pane', 'casement-small-panes', 'cross']);
const LARGE = new Set(['casement-toplight', 'tall-upper', 't-window', 'two-light', 'casement-pair', 'casement-sidelights-toplight', 'sash', 'sash-1-over-1', 'plain']);
/** What a photo says of the upper windows (buildingRecipe/intent.ts WINDOWS): a grid of small panes, large panes, or neither. */
export const statedPanes = (kind?: string): 'small' | 'large' | null => kind === undefined ? null : SMALL.has(kind) ? 'small' : LARGE.has(kind) ? 'large' : null;

/** The canal presets that take large panes under a toplight: dark frames, pale blocks. Every other as given. */
const CANAL_LARGE_STYLES: readonly number[] = [7, 8];
/** The one a front takes whose photo shows large panes where its own preset paints the grid. */
export const CANAL_LARGE_STYLE = 1;
/** Its small-paned stand-in for a front whose photo shows the grid: pale frames under a flat lintel. */
export const CANAL_SMALL_STYLE = 3;
/**
 * The panes of one upper window as counted on a street photo (2026-12-25), and the cell that shows them. Checked on 147 photos:
 * a window two panes across is a sash under a split toplight (`four`) or three rows with a middle upright (`six`), never the
 * six-over-six the word "small" drew. `nine` is three by three; four rows and more keep the six-over-six.
 */
export type PaneCells = 'large' | 'four' | 'six' | 'nine' | 'small';
export const PANE_CELLS: readonly PaneCells[] = ['large', 'four', 'six', 'nine', 'small'];
export const paneCellsOf = (across: number, rows: number): PaneCells =>
  across < 2 ? 'large' : across < 3 ? (rows < 3 ? 'four' : 'six') : rows < 4 ? 'nine' : 'small';
/** The same in the describer's words, for the presets that only know small and large panes (1860-1914). */
export const PANE_WORDS: Readonly<Record<PaneCells, string>> = { large: 'casement-toplight', four: 't-window', six: 't-window', nine: 'six-pane', small: 'sash-small-panes' };
/** `from` of a front where only the top storey differs, however many there are. */
export const TOP_STOREY = 9;
/** Fewer panes from a higher floor up: `from` counts the storeys above the ground (1 = the second one). */
export type HighPanes = { cells: PaneCells; from: number };
/** `nine1`: nine panes from the second upper storey up. */
export const highPanesOf = (key: unknown): HighPanes | undefined => {
  const m = typeof key === 'string' ? /^([a-z]+)([1-9])$/.exec(key) : null;
  return m && PANE_CELLS.includes(m[1] as PaneCells) ? { cells: m[1] as PaneCells, from: Number(m[2]) } : undefined;
};
/** The canal preset with a split toplight, for `four`. */
export const CANAL_FOUR_STYLE = 9;
/** `six` and `nine` have a cell each, made from the large-paned preset: plain brick heads, pale frames. */
export const PANE_GRID_SASH = { six: 'six-panes', nine: 'nine-panes' } as const satisfies Partial<Record<PaneCells, BayVariant['sash']>>;
export type PaneGrid = keyof typeof PANE_GRID_SASH;

export function panePreset<P extends { sash?: BayVariant['sash'] }>(archetype: string, style: number, preset: P): P {
  return archetype === 'canal' && CANAL_LARGE_STYLES.includes(style) && preset.sash === undefined ? { ...preset, sash: 'transom' } : preset;
}

/** The 1860-1914 preset the small-paned cell is made from: brick flat heads, pale frames (look/c19Windows.ts index 6). */
export const C19_SMALL_BASE = 6;

/** An upper wall piece in two where the higher floors have other panes: the same wall, the upper part in their cell. */
export function splitHigh<Q extends { kind: string; layer: number; v0?: number; v1: number; z0: number; z1: number }>(q: Q, upper: number, high: { layer: number; from: number }, storeys: number): Q[] {
  if (q.kind !== 'upper' || q.layer !== upper) return [q];
  const v0 = q.v0 ?? 0, { layer } = high, from = high.from === TOP_STOREY ? Math.max(1, storeys - 1) : high.from;
  if (q.v1 <= from + 0.05) return [q];
  if (v0 >= from - 0.05) return [{ ...q, layer }];
  const z = q.z0 + (q.z1 - q.z0) * (from - v0) / (q.v1 - v0);
  return [{ ...q, v1: from, z1: z }, { ...q, v0: from, z0: z, layer }];
}
