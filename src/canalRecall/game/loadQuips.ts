// Loading quips (2026-12-17, user: "can we make the opening progress bar have more consistent funny simcity wordings,
// rather than bunching up at the end?"). The SimCity-style lines ("Dredging the canals…") used to replace the loading
// title only once the start hold had run 1.5 s, so a load showed plain status for its first half and then three or
// four quips in a rush while the bar crawled through its last stretch. They now run on their own clock from the moment
// the load starts, one every LOAD_QUIP_MS, on a line of their own under the bar; the title keeps the real status.
//
// Pure policy: presentationRuntime.ts keeps the clock per load (_loadToken) and loading-screen.js draws the line.

/**
 * The lines, as message keys (src/i18n/messages). David's picks (2026-12-17): building and engineering steps done to
 * the city itself; the chores (parking, painting, tuning, watering, hoist beams) were dropped.
 */
export const LOAD_QUIP_KEYS = [
  'ride.load.line.dredging',
  'ride.load.line.damming',
  'ride.load.line.polders',
  'ride.load.line.canalRing',
  'ride.load.line.narrowing',
  'ride.load.line.dikes',
  'ride.load.line.piles',
  'ride.load.line.reclaiming',
  'ride.load.line.gables',
  'ride.load.line.foundations',
  'ride.load.line.pumping',
  'ride.load.line.sluices',
  'ride.load.line.bridges',
  'ride.load.line.windmills',
  'ride.load.line.fishing',
  'ride.load.line.houseboats',
] as const;
export type LoadQuipKey = (typeof LOAD_QUIP_KEYS)[number];

/** How long each line stays up, ms: long enough to read a short joke, short enough that a 10 s load shows five of the sixteen. */
export const LOAD_QUIP_MS = 2000;
/** Each line fades in and out over this long, ms. */
export const LOAD_QUIP_FADE_MS = 180;

/** Which line a load that started `elapsedMs` ago shows; `offset` (from loadQuipOffset) picks where this load starts. */
export function loadQuipKey(elapsedMs: number, offset = 0): LoadQuipKey {
  const n = LOAD_QUIP_KEYS.length;
  const t = Number.isFinite(elapsedMs) && elapsedMs > 0 ? elapsedMs : 0;
  const step = Math.floor(t / LOAD_QUIP_MS);
  const o = Number.isFinite(offset) ? Math.floor(offset) : 0;
  return LOAD_QUIP_KEYS[(((o + step) % n) + n) % n];
}

/** The line's opacity: 1 through its slot, easing in at the start and out at the end. The first line shows at once. */
export function loadQuipAlpha(elapsedMs: number): number {
  const t = Number.isFinite(elapsedMs) && elapsedMs > 0 ? elapsedMs : 0;
  const inSlot = t % LOAD_QUIP_MS;
  const fadeIn = t < LOAD_QUIP_MS ? 1 : Math.min(1, inSlot / LOAD_QUIP_FADE_MS);
  const fadeOut = Math.min(1, (LOAD_QUIP_MS - inSlot) / LOAD_QUIP_FADE_MS);
  return Math.max(0, Math.min(fadeIn, fadeOut));
}

/** Where a load starts in the list, from a [0, 1) random number, so back-to-back loads do not open on the same joke. */
export function loadQuipOffset(random: number): number {
  const r = Number.isFinite(random) ? Math.min(Math.max(random, 0), 0.999999) : 0;
  return Math.floor(r * LOAD_QUIP_KEYS.length);
}
