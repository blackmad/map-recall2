// The detail governor (perf end-game lane 2, r24-e; plan docs/handoffs/perf-endgame-plan-20261128.md §2, rulings §10).
// It replaces renderGovernor.ts's trigger (p75 frame interval over 26 ms) and puts detail before pixels: it steps the
// detail notches of engine/frameBudget.ts, and only when they are spent today's ladder (pixel ratio, then shadows,
// RenderGovernor.stepDown) as the last rung.
//
// Two loops, never a GPU timer (a GPU that slows its clock when it has slack reads longer timer ms to fill the frame,
// and a controller on that number walks to the floor):
//  - Feedback, by missed frames. The display's own cadence is learned from animation-frame stamps (the shortest
//    steady period seen, snapped to a refresh rate; a 30 Hz phone in Low Power Mode learns 33 ms and misses nothing at
//    30). The target period is the slower of it and the frame cap's. A drawn frame that took more than MISS_FACTOR
//    periods is missed; a SLOW_WINDOWS_TO_STEP run of WINDOW_MS windows each over MISS_SHARE missed is one notch down
//    (a further window in the same run, one more). UP_AFTER_MS with no slow window: one notch up, then one per clean
//    window. A step down straight after a step up is a bounce: no more steps up for the ride.
//  - Feed-forward, by counts (frameBudget.ts feedForward): a settled census over the tier's weighted ceiling is one
//    notch down at once; the notch it asks for is a floor the feedback cannot step above.
// The applied notch is the larger of the two. Ride start and any gap are not judged for `settleMs` (loading).
//
// The excuse rule (docs/handoffs/fable-cp1-hitch-recorder-answer-20261129.md §4, cp3 §4): the levers cut render cost
// only, so a frame made long by work they cannot touch is not judged. `drawnFrame(interval, excusedMs, uploadBytes)`:
//  - a frame over MISS_FACTOR periods that would be within it without `excusedMs` (arrival marks charged to the
//    interval, unnamed entry lag, non-submit phase time above its running median; governorExcuse.ts measures them) is
//    not judged: it leaves the window's judged frames and its missed frames, and `stats.excused` counts it;
//  - a frame carrying a declared upload of UPLOAD_QUIET_BYTES or more, and the frames that start within
//    UPLOAD_QUIET_PERIODS target periods after it, are not judged either;
//  - a window with under half its frames judged gives no verdict (`stats.noVerdict`): it neither advances the slow run
//    nor adds clean time, so a stuttering stream reads neither slow nor clean.
// Submit time and idle waits are never excused. Both arguments at 0 (`?governorExcuse=0`) keep the old rule exactly.

import { MAX_NOTCH, feedForward, feedForwardState, recordFeedForward, settleFeedForward, type FeedForwardState, type FrameCensus, type TierBudget } from './frameBudget.js';
import type { GovernorStep, RenderGovernor } from '../renderGovernor.js';

export const WINDOW_MS = 2000;
/** A drawn frame longer than this many target periods is missed. */
export const MISS_FACTOR = 1.5;
/** A window is slow when more than this share of its drawn frames missed. */
export const MISS_SHARE = 0.05;
/** Consecutive slow windows before the first step down. */
export const SLOW_WINDOWS_TO_STEP = 2;
/** A window with at least this share missed goes straight to the pixel-ratio ladder (integrator 2026-11-29, §10). */
export const SEVERE_SHARE = 0.5;
/** Clean riding time before the first step up; further steps up need one clean window each. */
export const UP_AFTER_MS = 20_000;
/** Riding time not judged after the ride starts or resumes (governMapRender's 12 s). */
export const SETTLE_MS = 12_000;
/** An interval this long is a pause (hidden tab, stalled main thread), not a slow frame (renderGovernor GAP_MS). */
export const GAP_MS = 1000;
/** After a notch change, the feed-forward waits this long (the 600 ms dissolves, the rebuilds) before a census counts. */
export const FEED_SETTLE_MS = 1500;
/**
 * After a large declared upload, frames whose interval starts within this many target periods of the upload frame's
 * end are not judged (with the upload's own frame).
 */
export const UPLOAD_QUIET_PERIODS = 2;
/**
 * A declared upload this large in one frame's interval starts the quiet period (2 MiB, lowered from 16 MiB now that
 * UploadCoordinator caps steady uploads and 2+ MiB uploads can still trigger asynchronous GPU process drains).
 */
export const UPLOAD_QUIET_BYTES = 2 * 1024 * 1024;
/** Default sustained render-load threshold (ms) required before high-tier feedback steps past notch 1. */
export const HIGH_TIER_RENDER_LOAD_MS = 11;
/** A window with under this share of its frames judged gives no verdict. */
export const MIN_JUDGED_SHARE = 0.5;
/** Refresh periods the learned cadence snaps to (Hz). */
export const REFRESH_HZ = [240, 165, 144, 120, 100, 90, 75, 60, 50, 48, 40, 30, 24] as const;

/** Snap a measured period to the nearest refresh period (within 12 %), else keep it. */
export function snapPeriod(ms: number): number {
  let best = ms, err = Infinity;
  for (const hz of REFRESH_HZ) { const p = 1000 / hz, e = Math.abs(ms - p) / p; if (e < err) { err = e; best = p; } }
  return err <= 0.12 ? best : ms;
}

/**
 * The display's cadence from animation-frame stamps: per window of `frames` intervals its 20th percentile (the steady
 * period, robust to the odd late frame), and the shortest window seen in the last `memoryMs`. A display that becomes
 * slower (Low Power Mode switched on) is learned again once its faster windows age out.
 */
export class Cadence {
  private window: number[] = [];
  private history: { at: number; ms: number }[] = [];
  private lastT: number | null = null;
  constructor(private readonly frames = 60, private readonly memoryMs = 60_000) {}
  /** One animation frame at `t` (ms). */
  tick(t: number): void {
    const last = this.lastT;
    this.lastT = t;
    if (last == null || !(t > last) || t - last > 250) return;
    this.window.push(t - last);
    if (this.window.length < this.frames) return;
    const sorted = this.window.sort((a, b) => a - b), ms = snapPeriod(sorted[Math.floor(sorted.length * 0.2)]);
    this.window = [];
    this.history.push({ at: t, ms });
    while (this.history.length && t - this.history[0].at > this.memoryMs) this.history.shift();
  }
  /** The learned period (ms), or null before one window. */
  get periodMs(): number | null {
    return this.history.length ? Math.min(...this.history.map(h => h.ms)) : null;
  }
}

export type DetailStep =
  | { kind: 'notch'; from: number; to: number; by: 'feedback' | 'feed-forward'; missedShare?: number; weighted?: number }
  | { kind: 'ladder'; step: GovernorStep; missedShare: number };

export interface DetailGovernorOptions {
  /** The notch the ride starts at (a `?detailNotch=` pin, or 0). */
  initialNotch?: number;
  maxNotch?: number;
  /** The frame cap (fps) the ride draws at; null: every display frame. */
  capFps?: () => number | null;
  /** Today's ladder, the last rung (pixel ratio, then shadows); null: none. */
  ladder?: RenderGovernor | null;
  /** The tier's weighted budget for the feed-forward; null: feedback only. */
  budget?: () => TierBudget | null;
  settleMs?: number;
  /** Override the upload quiet duration in ms (e.g. 250 ms for async GPU drain); null uses UPLOAD_QUIET_PERIODS * target. */
  uploadQuietMs?: number | null;
  /**
   * Optional sustained render-load estimate (e.g. predictedMs(census)). When provided alongside `softMaxNotch`,
   * automatic feedback will not step past `softMaxNotch` (nor drop to the pixel-ratio ladder on mild slow windows)
   * unless render load exceeds `renderLoadThresholdMs` (default 11 ms).
   */
  renderLoadMs?: () => number | null;
  /** Cap automatic feedback notch when render load is below `renderLoadThresholdMs` (e.g. 1 on high-tier desktop). */
  softMaxNotch?: number | null;
  renderLoadThresholdMs?: number;
}

export class DetailGovernor {
  readonly steps: DetailStep[] = [];
  readonly cadence = new Cadence();
  /** The feedback loop's notch demand and the feed-forward's; the applied notch is the larger. */
  private feedbackNotch: number;
  private ff: FeedForwardState;
  private readonly maxNotch: number;
  private readonly ladder: RenderGovernor | null;
  private upLocked = false;
  private lastUp = false;
  private settleLeft: number;
  private readonly settleMs: number;
  private winMs = 0;
  private winFrames = 0;
  private winMissed = 0;
  /** Every drawn frame of the window, judged or not (winFrames counts the judged ones). */
  private winAll = 0;
  /** What is left of the upload quiet period, ms. */
  private quietLeft = 0;
  private slowRun = 0;
  private cleanMs = 0;
  /** Clean windows since the last step up (the first up needs UP_AFTER_MS, each next one more clean window). */
  private upStreak = false;
  private sinceChangeMs = Infinity;
  /** Ladder steps the governor took (they come back first on the way up, pixel ratio only). */
  private ladderSteps = 0;
  readonly stats = { windows: 0, slowWindows: 0, frames: 0, missed: 0, excused: 0, quiet: 0, noVerdict: 0 };
  /** A report-only tier's feed-forward: the last census's weighted count and whether it would have stepped down. */
  feedForwardReport = { weighted: 0, wouldStep: false, overCensuses: 0 };

  constructor(private readonly options: DetailGovernorOptions = {}) {
    this.maxNotch = Math.max(0, Math.min(MAX_NOTCH, options.maxNotch ?? MAX_NOTCH));
    const n = Math.max(0, Math.min(this.maxNotch, options.initialNotch ?? 0));
    this.feedbackNotch = n;
    this.ff = feedForwardState(n);
    this.ladder = options.ladder ?? null;
    this.settleMs = options.settleMs ?? SETTLE_MS;
    this.settleLeft = this.settleMs;
  }

  get notch(): number { return Math.max(this.feedbackNotch, this.ff.notch); }
  get locked(): boolean { return this.upLocked; }
  /** The target period: the display's, or the cap's if slower; null before the cadence is known. */
  targetMs(): number | null {
    const p = this.cadence.periodMs;
    if (p == null) return null;
    const cap = this.options.capFps?.() ?? null;
    return cap && cap > 0 ? Math.max(p, 1000 / cap) : p;
  }

  /** An animation frame (drawn or not): the display's cadence. */
  animationFrame(t: number): void { this.cadence.tick(t); }

  /** Riding stopped (menu, loading, a paused tab, a paced aerial flight): what follows is judged afresh after the settle. */
  gap(): void {
    this.winMs = 0; this.winFrames = 0; this.winMissed = 0; this.winAll = 0; this.slowRun = 0; this.cleanMs = 0; this.upStreak = false;
    this.quietLeft = 0;
    this.settleLeft = this.settleMs;
  }

  /**
   * One drawn frame's interval while riding; returns the step to apply, if any. `excusedMs`: the part of the interval
   * the levers cannot buy back (arrivals, unnamed entry lag, phase excess; never submit or idle). `uploadBytes`: the
   * declared upload charged to the interval. Both 0: the rule without excuses.
   */
  drawnFrame(intervalMs: number, excusedMs = 0, uploadBytes = 0): DetailStep | null {
    if (!(intervalMs > 0) || intervalMs > GAP_MS) { this.gap(); return null; }
    this.sinceChangeMs += intervalMs;
    if (this.settleLeft > 0) { this.settleLeft -= intervalMs; return null; }
    const target = this.targetMs();
    if (target == null) return null;
    this.winMs += intervalMs; this.winAll++;
    // The upload quiet period: this frame and those starting within uploadQuietMs (or UPLOAD_QUIET_PERIODS periods) after it.
    const quiet = this.quietLeft > 0 || uploadBytes >= UPLOAD_QUIET_BYTES;
    const quietDuration = this.options.uploadQuietMs != null ? this.options.uploadQuietMs : UPLOAD_QUIET_PERIODS * target;
    this.quietLeft = uploadBytes >= UPLOAD_QUIET_BYTES ? quietDuration : Math.max(0, this.quietLeft - intervalMs);
    const limit = MISS_FACTOR * target;
    if (quiet) this.stats.quiet++;
    else if (intervalMs > limit && excusedMs > 0 && intervalMs - excusedMs <= limit) this.stats.excused++;
    else {
      this.winFrames++;
      this.stats.frames++;
      if (intervalMs > limit) { this.winMissed++; this.stats.missed++; }
    }
    if (this.winMs < WINDOW_MS) return null;
    const share = this.winMissed / Math.max(1, this.winFrames), ms = this.winMs;
    const verdict = this.winFrames >= MIN_JUDGED_SHARE * this.winAll;
    this.winMs = 0; this.winFrames = 0; this.winMissed = 0; this.winAll = 0;
    this.stats.windows++;
    // Under half the frames judged: no verdict, neither slow nor clean (a stuttering stream must not step detail up).
    if (!verdict) { this.stats.noVerdict++; return null; }
    if (share > MISS_SHARE) {
      this.stats.slowWindows++;
      this.cleanMs = 0; this.upStreak = false;
      ++this.slowRun;
      // A severe window (SEVERE_SHARE or more missed: the frame is far past what a notch's ~0.2-0.8 ms can buy back)
      // goes straight to the pixel-ratio ladder, without waiting for a second window. Integrator, 2026-11-29, from the
      // §10 rulings (#404): the notches cannot absorb such a load (gpuBurn=1500 walked all four for 13 s before the
      // ladder held the frame). Below SEVERE_SHARE the notches step in their normal order.
      if (share >= SEVERE_SHARE) { const step = this.ladderDown(share); if (step) return step; }
      if (this.slowRun < SLOW_WINDOWS_TO_STEP) return null;
      return this.down(share);
    }
    this.slowRun = 0;
    this.cleanMs += ms;
    if (this.upStreak || this.cleanMs >= UP_AFTER_MS) return this.up(share);
    return null;
  }

  private renderLoadHigh(): boolean {
    const fn = this.options.renderLoadMs;
    if (!fn) return true;
    const load = fn();
    if (load == null) return false;
    return load > (this.options.renderLoadThresholdMs ?? HIGH_TIER_RENDER_LOAD_MS);
  }

  private down(share: number): DetailStep | null {
    // A step down straight after a step up: that level is too much for this machine now; stay down for the ride.
    if (this.lastUp) this.upLocked = true;
    this.lastUp = false;
    const from = this.notch;
    const softCap = this.options.softMaxNotch;
    const capNotch = softCap != null && !this.renderLoadHigh() ? Math.min(this.maxNotch, Math.max(0, softCap)) : this.maxNotch;
    if (from < capNotch) {
      this.feedbackNotch = from + 1;
      this.sinceChangeMs = 0;
      return this.push({ kind: 'notch', from, to: this.notch, by: 'feedback', missedShare: share });
    }
    if (softCap != null && !this.renderLoadHigh()) return null;
    return this.ladderDown(share);
  }

  /** One rung of today's ladder (pixel ratio, then shadows), or null when it has none left. */
  private ladderDown(share: number): DetailStep | null {
    // On soft-capped high-tier machines, only drop pixel ratio when render load is genuinely high (or severe sustained fill-bound).
    if (this.options.softMaxNotch != null && !this.renderLoadHigh() && share < SEVERE_SHARE) return null;
    const step = this.ladder?.stepDown(this.p75Guess(share)) ?? null;
    if (!step) return null;
    if (this.lastUp) this.upLocked = true;
    this.lastUp = false;
    this.slowRun = 0;
    if (step.kind === 'pixelRatio') this.ladderSteps++;
    return this.push({ kind: 'ladder', step, missedShare: share });
  }

  /** The ladder's last step below 1x wants a p75 over 40 ms: half the frames missing at 60 Hz is about that. */
  private p75Guess(share: number): number { const t = this.targetMs() ?? 16.7; return share >= 0.25 ? t * 2.5 : t * 1.5; }

  private up(share: number): DetailStep | null {
    if (this.upLocked) return null;
    // Pixels first on the way back (the last rung given up is the first restored), then detail.
    if (this.ladderSteps > 0 && this.ladder) {
      const step = this.ladder.stepUp();
      if (step) { this.ladderSteps--; this.lastUp = true; this.upStreak = true; this.cleanMs = 0; return this.push({ kind: 'ladder', step, missedShare: share }); }
      this.ladderSteps = 0;
    }
    const from = this.notch;
    if (this.feedbackNotch <= this.ff.notch || this.feedbackNotch === 0) { this.feedbackNotch = Math.min(this.feedbackNotch, this.ff.notch); this.cleanMs = 0; return null; }
    this.feedbackNotch--;
    this.lastUp = true; this.upStreak = true; this.cleanMs = 0;
    this.sinceChangeMs = 0;
    if (this.notch === from) return null;
    return this.push({ kind: 'notch', from, to: this.notch, by: 'feedback', missedShare: share });
  }

  /**
   * A census of the frame at the applied notch (frameBudget.ts FrameCensus), taken while riding. Counted only once the
   * last notch change has settled (FEED_SETTLE_MS); returns the feed-forward's step, if any.
   */
  census(c: FrameCensus): DetailStep | null {
    const budget = this.options.budget?.() ?? null;
    if (!budget || this.sinceChangeMs < FEED_SETTLE_MS) return null;
    const from = this.notch;
    if (budget.feedForward === 'report') {
      // Report only (desktop high, frameBudget.ts TIER_BUDGETS): what the counts would ask for, no step.
      const r = feedForward({ notch: from, before: {}, after: {} }, c, budget);
      this.feedForwardReport = { weighted: r.weighted, wouldStep: r.reason === 'over', overCensuses: this.feedForwardReport.overCensuses + (r.reason === 'over' ? 1 : 0) };
      return null;
    }
    // The feedback holds a lower notch than the counts ask for: the census is of that notch, so it can only say "over"
    // (one more down, the feed-forward's floor rising past the feedback's), never "room".
    const own = from === this.ff.notch;
    if (own) this.ff = settleFeedForward(this.ff, feedForward(this.ff, c, budget).weighted);
    const judged: FeedForwardState = own ? this.ff : { notch: from, before: {}, after: {} };
    const next = feedForward(judged, c, budget);
    if (next.reason === null || (next.reason === 'room' && (this.upLocked || !own))) return null;
    this.ff = recordFeedForward(own ? this.ff : { ...this.ff, notch: from }, next.notch, next.weighted);
    if (next.reason === 'room') this.feedbackNotch = Math.min(this.feedbackNotch, this.ff.notch);
    this.sinceChangeMs = 0;
    if (this.notch === from) return null;
    return this.push({ kind: 'notch', from, to: this.notch, by: 'feed-forward', weighted: next.weighted });
  }

  private push(step: DetailStep): DetailStep { this.steps.push(step); return step; }
}

// ---------------------------------------------------------------- browser glue

export interface DetailGovernedHost {
  on(event: 'render', listener: () => void): unknown;
  getPixelRatio(): number;
  setPixelRatio(ratio: number): unknown;
  redraw?(): unknown;
}

export interface DetailGovernorInstall {
  governor: DetailGovernor;
  /** Stop listening (tests). */
  stop(): void;
}

/**
 * Attach a DetailGovernor to a host: drawn frames from its `render` events, the cadence from its own animation-frame
 * loop, a census every `censusMs` while riding. `applyNotch` gets every notch change; ladder steps go to `applyLadder`.
 */
export function governDetail(host: DetailGovernedHost, governor: DetailGovernor, options: {
  active: () => boolean;
  applyNotch: (notch: number, step: DetailStep) => void;
  applyLadder: (step: GovernorStep) => void;
  census?: () => FrameCensus | null;
  censusMs?: number;
  /** The excused ms of the interval that just ended (governorExcuse.ts); absent: none (`?governorExcuse=0`). */
  excusedMs?: (intervalMs: number, now: number) => number;
  /** The declared upload bytes charged to that interval; read after `excusedMs`. */
  uploadBytes?: () => number;
  /**
   * The host's count of animation frames it left undrawn because nothing asked for one (FrameHost.stats.idleFrames).
   * An interval holding such a frame is the host rendering on change, not a slow frame: it is not judged. Without this,
   * a still rider's sparse repaints (a layer rebuilding at ~8 Hz, the settle polls) read as 125-500 ms missed frames
   * and walked the ladder down (round 46, lane governor-r46-20261212). Absent: every interval is judged, as before.
   */
  idleFrames?: () => number;
  now?: () => number;
  requestFrame?: (cb: (t: number) => void) => unknown;
  onStep?: (step: DetailStep) => void;
}): DetailGovernorInstall {
  const now = options.now ?? (() => performance.now());
  const raf = options.requestFrame ?? (typeof requestAnimationFrame === 'function' ? (cb: (t: number) => void) => requestAnimationFrame(cb) : null);
  let stopped = false, last = 0, lastCensus = 0, lastIdle = options.idleFrames?.() ?? 0;
  const apply = (step: DetailStep | null) => {
    if (!step) return;
    if (step.kind === 'notch') options.applyNotch(step.to, step);
    else options.applyLadder(step.step);
    options.onStep?.(step);
  };
  const loop = (t: number) => {
    if (stopped) return;
    governor.animationFrame(t);
    raf?.(loop);
  };
  raf?.(loop);
  host.on('render', () => {
    if (stopped) return;
    const t = now(), interval = last ? t - last : 0;
    last = t;
    if (!options.active()) { governor.gap(); return; }
    if (options.idleFrames) { const idle = options.idleFrames(), wasIdle = idle !== lastIdle; lastIdle = idle; if (wasIdle) return; }
    const excused = options.excusedMs && interval > 0 ? options.excusedMs(interval, t) : 0;
    const upload = options.uploadBytes && interval > 0 ? options.uploadBytes() : 0;
    apply(governor.drawnFrame(interval, excused, upload));
    const every = options.censusMs ?? 500;
    if (options.census && t - lastCensus >= every) {
      lastCensus = t;
      const c = options.census();
      if (c) apply(governor.census(c));
    }
  });
  return { governor, stop: () => { stopped = true; } };
}
