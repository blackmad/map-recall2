/**
 * Load-stretch slicing (lane load-stretch 2026-12-01). In David's first 10-20 s after page load three kinds of
 * main-thread work made long frames: `ground-slice` (way-deck chains, the deck survey), `tree-rebuild cells` and
 * `bases-baked`. Each part below splits or bounds one of them; none changes what is drawn, only which frame does it.
 *
 * - `ground`: way-deck chains joined through an end grid (wayDecks.ts joinChains `indexed`), the deck survey stepped
 *   station by station under the page pacer (bridgeGaps.ts surveyDeckEdgesSteps), and a ground slice that resumes from
 *   a fetch timed from its resume (groundStore.ts `waited`).
 * - `trees`: a street sync places cells for at most TREE_PLACE_MS (treeCells.ts TreeCellSet.sync `deadline`); the rest
 *   go on the next frames, as the tree cap already does.
 * - `bases` (opt-in): the baked shell lift reads the clock every 4 buildings, not every 32 (bakedCoarse.ts liftRanges).
 *
 * Default: `ground` and `trees` (harness at David's pose, 4 interleaved pairs: the largest ground slice 23-42 ms off,
 * 13-18 ms on; the largest tree rebuild 7-51 ms off, 4-6 ms on). `bases` is opt-in: its largest slice did not fall
 * (5-8 ms off, 5-11 ms on, inside the noise). `?loadSlice=0` (or `window.__canalRecallLoadSlice = false`) turns every
 * part off; `?loadSlice=all` every part on; `?loadSlice=ground,bases` exactly the listed parts. A worker has no query
 * string: the default there (its answers are the same either way).
 */
export type LoadSlicePart = 'ground' | 'trees' | 'bases';
const PARTS: readonly LoadSlicePart[] = ['ground', 'trees', 'bases'];
/** The parts on when nothing says otherwise. */
export const LOAD_SLICE_DEFAULT: readonly LoadSlicePart[] = ['ground', 'trees'];

/** The parts on for `search` (and a page override `w`, false or a part list). */
export function loadSliceParts(search: string, w?: unknown): Set<LoadSlicePart> {
  let v: string | null = null;
  const m = /[?&]loadSlice=([^&#]*)/.exec(search);
  if (m) v = decodeURIComponent(m[1]);
  else if (w === false) v = '0';
  else if (typeof w === 'string') v = w;
  if (v == null || v === '' || v === '1' || v === 'on' || v === 'true') return new Set(LOAD_SLICE_DEFAULT);
  if (v === 'all') return new Set(PARTS);
  if (v === '0' || v === 'off' || v === 'false') return new Set();
  return new Set(v.split(',').map(s => s.trim()).filter((s): s is LoadSlicePart => (PARTS as readonly string[]).includes(s)));
}

const KEY = '__canalRecallLoadSliceParts';
/** Whether `part` is on for this page (read once per page, shared by every bundle through globalThis). */
export function loadSliceOn(part: LoadSlicePart): boolean {
  const g = globalThis as unknown as Record<string, unknown> & { location?: { search?: string }; __canalRecallLoadSlice?: unknown };
  let parts = g[KEY] as Set<LoadSlicePart> | undefined;
  if (!parts) { parts = loadSliceParts(g.location?.search ?? '', g.__canalRecallLoadSlice); g[KEY] = parts; }
  return parts.has(part);
}
