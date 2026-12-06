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
 * - `publish` (lane publish-wave 2026-12-01): the building-tile publish wave staged across frames (publishStages.ts): the
 *   facade layer's per-building cache warmed in slices, then the facade regroup, the pyramidal roofs and the overview
 *   footprints one frame each, instead of `features-set` and `tiles-publish deliver` in one frame.
 * - `regroup` (lane regroup-slice 2026-12-01): a facade regroup groups and drops in its call, and the resident diff, the
 *   context index and each group's neighbours run 3 ms a frame after it (threeBuildingsBrowser.ts stepRegroup); tiles are
 *   grouped ahead in the warm stage against the baked plan's previewed coverage, the resident cells kept incrementally,
 *   and a baked coverage change groups its tiles 3 ms a frame before its call. A whole-set regroup was 20-67 ms in one frame.
 *
 * `regroup` default since 2026-12-01: 6 quiet interleaved pairs at David's pose, the largest regroup work in a frame 23-38 ms
 * off, 3-6 ms on; frames with 16 ms or more of it 2-5 a ride off, 0 on; regroup + detail-regroup main-thread ms 708-877 off,
 * 487-534 on; frame counts inside the noise; settled frames unchanged.
 *
 * Default: `ground`, `trees` and `publish` (publish since 2026-12-01: 3 quiet interleaved pairs at David's pose, the wave per
 * frame p90 11-13 ms off, 4-6 ms on; long frames holding features-set and tiles-publish together 45-85 off, 10-13 on; frame
 * counts inside the noise, settled frames unchanged). `ground` and `trees`: (harness at David's pose, 4 interleaved pairs: the largest ground slice 23-42 ms off,
 * 13-18 ms on; the largest tree rebuild 7-51 ms off, 4-6 ms on). `bases` is opt-in: its largest slice did not fall
 * (5-8 ms off, 5-11 ms on, inside the noise). `?loadSlice=0` (or `window.__canalRecallLoadSlice = false`) turns every
 * part off; `?loadSlice=all` every part on; `?loadSlice=ground,bases` exactly the listed parts. A worker has no query
 * string: the default there (its answers are the same either way).
 */
export type LoadSlicePart = 'ground' | 'trees' | 'bases' | 'publish' | 'regroup';
const PARTS: readonly LoadSlicePart[] = ['ground', 'trees', 'bases', 'publish', 'regroup'];
/** The parts on when nothing says otherwise (includes `bases` since Lane 5: checks clock every 4 buildings). */
export const LOAD_SLICE_DEFAULT: readonly LoadSlicePart[] = ['ground', 'trees', 'bases', 'publish', 'regroup'];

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

// v2 since `publish` (2026-12-01): a bundle built before a part existed parses the URL without it, and the first bundle
// to ask fills the shared set; a new key keeps an older bundle's parse from hiding a newer part from the bundles that know it.
const KEY = '__canalRecallLoadSliceParts2';
/** Whether `part` is on for this page (read once per page, shared by every bundle through globalThis). */
export function loadSliceOn(part: LoadSlicePart): boolean {
  const g = globalThis as unknown as Record<string, unknown> & { location?: { search?: string }; __canalRecallLoadSlice?: unknown };
  let parts = g[KEY] as Set<LoadSlicePart> | undefined;
  if (!parts) { parts = loadSliceParts(g.location?.search ?? '', g.__canalRecallLoadSlice); g[KEY] = parts; }
  return parts.has(part);
}
