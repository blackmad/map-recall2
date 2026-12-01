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
 * - `bases`: the baked shell lift reads the clock every 4 buildings, not every 32 (bakedCoarse.ts liftRanges).
 *
 * `?loadSlice=0` (or `window.__canalRecallLoadSlice = false`) turns every part off; `?loadSlice=ground,trees` keeps only
 * the listed parts. A worker has no query string: on there (its answers are the same either way).
 */
export type LoadSlicePart = 'ground' | 'trees' | 'bases';
const PARTS: readonly LoadSlicePart[] = ['ground', 'trees', 'bases'];

/** The parts on for `search` (and a page override `w`, false or a part list). */
export function loadSliceParts(search: string, w?: unknown): Set<LoadSlicePart> {
  let v: string | null = null;
  const m = /[?&]loadSlice=([^&#]*)/.exec(search);
  if (m) v = decodeURIComponent(m[1]);
  else if (w === false) v = '0';
  else if (typeof w === 'string') v = w;
  if (v == null || v === '' || v === '1' || v === 'on' || v === 'true') return new Set(PARTS);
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
