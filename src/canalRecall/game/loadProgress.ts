// Loading bar pacing (2026-11-28, user: "this jumps too quickly to 'settling the map' - we should make the progress
// bar more realistic"). The route steps (network, map, start, race) usually take a second or two from cache, and the
// bar reached 92 % before the start hold, which then held it there for most of the load (the city census, up to the
// 10 s cap, startHold.ts). The hold now owns the middle of the bar and moves through it on an eased clock, so the bar
// keeps moving while the city is built and never claims "done" before it is.

/** Where the route steps end and the ride hold begins. */
export const HOLD_FROM = 0.5;
/** Where the ride hold ends and the intro hold begins. */
export const HOLD_TO = 0.94;
/** The intro hold ends here; 1 is set by the game when it starts racing. */
export const INTRO_TO = 0.99;
/** Eased-clock time constant of a hold, ms: ~63 % of the hold's span after this long, ~95 % after three. */
export const HOLD_TAU_MS = 2500;

/** The route steps' old marks (0.05 ... 0.92) squeezed into [0, HOLD_FROM]; 0.96 (the intro) maps to HOLD_TO. */
export function stepProgress(oldMark: number): number {
  if (!(oldMark > 0)) return 0;
  if (oldMark >= 1) return 1;
  if (oldMark <= 0.92) return (oldMark / 0.92) * HOLD_FROM;
  return HOLD_TO;
}

/**
 * The bar during a start hold: from the hold's start mark towards its end mark on an eased clock, never past the end
 * (the hold's release sets the next step). `elapsedMs` is time since the hold began.
 */
export function holdProgress(kind: 'ride' | 'intro', elapsedMs: number): number {
  const from = kind === 'ride' ? HOLD_FROM : HOLD_TO;
  const to = kind === 'ride' ? HOLD_TO : INTRO_TO;
  const t = Number.isFinite(elapsedMs) && elapsedMs > 0 ? elapsedMs : 0;
  return from + (to - from) * (1 - Math.exp(-t / HOLD_TAU_MS));
}
