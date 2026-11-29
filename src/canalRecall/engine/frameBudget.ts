// Frame budget and detail notches (perf end-game lane 2, r24-e; plan docs/handoffs/perf-endgame-plan-20261128.md §2,
// slots §9, David's rulings §10 #404). Pure: no THREE, no DOM; the browser side (SharedFrame.frameCensus, the notch
// levers in OwnWorldView.applyNotch) and the offline audit read the same numbers.
//
// The unit is the WEIGHTED triangle (§10.1, slot B): on the M4 Pro the near, screen-covering layers (own ground, facade
// chunks, landmarks near the rider) and every shadow caster cost 1.5-3 ms per M triangles, the far layers (baked
// cells, the engine overview, the far prisms, landmarks past 300 m) under 0.5 (docs/perf/desktop-gpu-20261128.md). So a
// far triangle weighs FAR_WEIGHT of a near one, and draws are charged on top at ~1 ms per 100.
//
// A notch is a named set of switch distances shared by all tiers (slot C order, by ms saved per visible loss):
//   1. shadow casters within 150 m only (the shadow pass; 0.6-0.85 ms)
//   2. + detail ring 300 -> 220 m (part of the facade chunks' 0.8 ms)
//   3. + trees thinned beyond 150 m (<= 0.2 ms)
//   4. + landmarks past 300 m at their mid level (lod1 until lane 3's mid level) and baked cells past 600 m as far
//      prisms (~0 ms of GPU: counts and memory only)
// Notch 0 sets nothing: today's frame, byte for byte. Below notch 4 the governor falls through to today's pixel-ratio
// and shadow ladder (renderGovernor.ts RenderGovernor), kept as the last rung.
//
// Notches move only through the governor (engine/detailGovernor.ts): feed-forward when the predicted weighted frame is
// over the tier ceiling, feedback when the display's own cadence shows missed frames. `?frameBudget=0` (or
// `window.__canalRecallFrameBudget = false`) is today's governor and no notch levers at all.

export type BudgetTier = 'low' | 'mid' | 'high';

/** Near layers and shadow casters (slot B). */
export const NEAR_WEIGHT = 1;
/** Far layers: baked cells beyond the detail ring, the overview, far prisms, landmarks past FAR_LANDMARK_M. */
export const FAR_WEIGHT = 0.2;
/** A landmark whose nearest point is beyond this from the eye is a far layer (slot B). */
export const FAR_LANDMARK_M = 300;
/** ms of GPU per M near triangles on the M4 Pro (slot B: 1.5-3; ground 3-6) and per draw (~1 ms per 100). */
export const MS_PER_M_NEAR = 2;
export const MS_PER_DRAW = 0.01;
/** One draw in weighted triangles: (ms per draw) / (ms per near triangle). */
export const TRIS_PER_DRAW = MS_PER_DRAW / (MS_PER_M_NEAR / 1e6);

export interface TierBudget {
  /** Weighted triangles per frame (main pass, plus the shadow pass at its redraw share) the frame should fit at notch 0. */
  ceiling: number;
  /** Weighted triangles the lowest notch must fit. */
  floor: number;
  /** Draws (main + shadow pass): reported, and part of the predicted ms; not a trigger on their own. */
  draws: number;
  /**
   * Whether the feed-forward steps on this tier ('act') or only reports that it would ('report', __canalPerf.detail).
   * Desktop high reports: on the M4 Pro, which holds its frames at every pinned pose (~6 ms GPU of 16.7), s3-slab-user
   * is 3.1 M weighted at notch 0 (IJburg's slab block and its trees), and §10.1 keeps full detail on such a machine; the
   * feedback loop still steps it when frames are missed. Raising it to 'act' is David's call (hand-back of r24-e).
   */
  feedForward: 'act' | 'report';
}

/**
 * Tier budgets in weighted triangles (§2 table, slot A keeps 2.4 M on desktop high). Not tests/perf/frame-budget.json:
 * those are raw-count no-growth ceilings per pose (lane 1, §10.1 "stay as the no-growth gate").
 */
export const TIER_BUDGETS: Readonly<Record<BudgetTier, Readonly<TierBudget>>> = {
  high: { ceiling: 2_400_000, floor: 1_200_000, draws: 320, feedForward: 'report' },
  mid: { ceiling: 1_500_000, floor: 800_000, draws: 320, feedForward: 'act' },
  low: { ceiling: 900_000, floor: 500_000, draws: 250, feedForward: 'act' },
};

/**
 * The shadow map is redrawn on ~40 % of frames (docs/perf/desktop-gpu-20261128.md; the box moves in 16 m snaps, the
 * casters rarely change): a frame's predicted cost carries the shadow pass at that share, its casters at weight 1.
 */
export const SHADOW_REDRAW_SHARE = 0.4;

/** One frame's counts, as SharedFrame.frameCensus reports them. */
export interface FrameCensus {
  /** Every triangle the frame submits: main and overlay passes, plus the last shadow redraw. */
  triangles: number;
  /** Of `triangles`, those on far layers (main pass only: a shadow caster always weighs 1). */
  farTriangles: number;
  /** Draws: main pass + the last shadow redraw. */
  draws: number;
  /** Of `triangles` and `draws`, the last shadow redraw's (counted at SHADOW_REDRAW_SHARE); absent: none. */
  shadowTriangles?: number;
  shadowDraws?: number;
}

export function weightedTriangles(c: FrameCensus): number {
  const shadow = Math.max(0, Math.min(c.shadowTriangles ?? 0, c.triangles));
  const far = Math.max(0, Math.min(c.farTriangles, c.triangles - shadow));
  return Math.round((c.triangles - shadow - far) * NEAR_WEIGHT + far * FAR_WEIGHT + shadow * NEAR_WEIGHT * SHADOW_REDRAW_SHARE);
}

/** Draws per frame with the shadow pass at its redraw share. */
export function frameDraws(c: FrameCensus): number {
  const sd = Math.max(0, Math.min(c.shadowDraws ?? 0, c.draws));
  return Math.round(c.draws - sd + sd * SHADOW_REDRAW_SHARE);
}

/** The GPU ms the census predicts on the M4 Pro: a reading aid (perf HUD, reports), not the trigger. */
export function predictedMs(c: FrameCensus): number {
  return Math.round((weightedTriangles(c) / 1e6 * MS_PER_M_NEAR + frameDraws(c) * MS_PER_DRAW) * 100) / 100;
}

/** Whether a far-layer classifier puts a drawn object on a far layer (slot B). Ids are SharedFrame participant ids. */
export function isFarLayer(participant: string, objectName: string, nearestM: number | null): boolean {
  if (participant === 'engine-overview') return true;
  if (participant === 'facades') return /^(baked|far)/.test(objectName);
  if (participant === 'landmarks') return nearestM != null && nearestM > FAR_LANDMARK_M;
  return false;
}

// ---------------------------------------------------------------- notches

export interface NotchSettings {
  /** Shadow casters whose nearest point is beyond this from the eye leave the shadow pass; null: all cast. */
  shadowCasterM: number | null;
  /** Detail (`near:`) tiles whose nearest point is beyond this from the rider go back to coarse; null: today's block. */
  detailRingM: number | null;
  /** Trees beyond `beyondM` of the view centre keep `keep` of every 1 (a stable hash per tree); null: every tree. */
  treeThin: { beyondM: number; keep: number } | null;
  /** Landmarks past this many metres at their mid level (lod1 today); null: today's level rule. */
  farLandmarkM: number | null;
  /** Baked cells whose nearest edge is past this from the eye hand over to the far prisms at street level; null: off. */
  farCellM: number | null;
}

export const NOTCH_NAMES = ['full', 'shadow casters within 150 m', 'detail ring 220 m', 'trees thinned', 'far levels'] as const;
export const NOTCH_COUNT = NOTCH_NAMES.length;
export const MAX_NOTCH = NOTCH_COUNT - 1;

export const SHADOW_CASTER_M = 150;
export const DETAIL_RING_M = 220;
export const TREE_THIN = { beyondM: 150, keep: 0.5 } as const;
export const FAR_LEVEL_LANDMARK_M = 300;
export const FAR_LEVEL_CELL_M = 600;
/** With far levels on at street level, the far prisms are fetched out to this (the street draw limit, drawLimit.ts). */
export const FAR_LEVEL_PRISM_RADIUS_M = 2000;

const NONE: NotchSettings = { shadowCasterM: null, detailRingM: null, treeThin: null, farLandmarkM: null, farCellM: null };

/**
 * The settings of notch `n` (clamped to 0..MAX_NOTCH); each notch keeps every step above it. `alwaysFar`: the §2
 * "always, if a blind test finds no loss" step (notch 4's far levels) at every notch, 0 included. Off by default
 * (FAR_LEVELS_ALWAYS_DEFAULT) until a blind A/B finds no loss.
 */
export function notchSettings(n: number, alwaysFar = false): NotchSettings {
  const k = Math.max(0, Math.min(MAX_NOTCH, Math.floor(n) || 0));
  const s: NotchSettings = { ...NONE };
  if (k >= 1) s.shadowCasterM = SHADOW_CASTER_M;
  if (k >= 2) s.detailRingM = DETAIL_RING_M;
  if (k >= 3) s.treeThin = { ...TREE_THIN };
  if (k >= 4 || alwaysFar) { s.farLandmarkM = FAR_LEVEL_LANDMARK_M; s.farCellM = FAR_LEVEL_CELL_M; }
  return s;
}

export function sameNotchSettings(a: NotchSettings, b: NotchSettings): boolean {
  return a.shadowCasterM === b.shadowCasterM && a.detailRingM === b.detailRingM && a.farLandmarkM === b.farLandmarkM && a.farCellM === b.farCellM
    && (a.treeThin === b.treeThin || (!!a.treeThin && !!b.treeThin && a.treeThin.beyondM === b.treeThin.beyondM && a.treeThin.keep === b.treeThin.keep));
}

/** The far-levels step at notch 0 too: only once a fresh blind A/B finds no loss (§2 "always"). */
export const FAR_LEVELS_ALWAYS_DEFAULT = false;

/** A stable [0, 1) hash of a tree's position (FNV-1a over its micro-degrees): the thinning keeps the same trees every rebuild. */
export function treeHash(lng: number, lat: number): number {
  let h = 0x811c9dc5;
  const s = `${Math.round(lng * 1e6)},${Math.round(lat * 1e6)}`;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h / 0x100000000;
}

/** Whether a tree is drawn under `thin` with the view centre at `centre` (metres per degree at Amsterdam's latitude). */
export function treeKept(lng: number, lat: number, centre: readonly [number, number] | null, thin: NotchSettings['treeThin']): boolean {
  if (!thin || !centre) return true;
  const mx = 111_320 * Math.cos(centre[1] * Math.PI / 180), my = 110_574;
  if (Math.hypot((lng - centre[0]) * mx, (lat - centre[1]) * my) <= thin.beyondM) return true;
  return treeHash(lng, lat) < thin.keep;
}

/**
 * The detail tiles a ring keeps (pure): `keys` filtered to those whose nearest point is within `ringM` of the rider by
 * `distanceM`; the rider's own tile (distance 0) always stays. Null ring: `keys` unchanged (the same array).
 */
export function ringDetailKeys(keys: readonly string[], ringM: number | null, distanceM: (key: string) => number): readonly string[] {
  if (ringM == null) return keys;
  return keys.filter(k => distanceM(k) <= ringM);
}

// ---------------------------------------------------------------- the feed-forward selector

export interface FeedForwardState {
  notch: number;
  /** Weighted triangles measured just before each step down, by the notch it stepped to (what going back up would cost). */
  before: Record<number, number>;
  /** Weighted triangles first settled at each notch after stepping down to it. */
  after: Record<number, number>;
}

export function feedForwardState(notch = 0): FeedForwardState { return { notch, before: {}, after: {} }; }

/** Share of the ceiling a step up must leave room under (hysteresis against stepping straight back down). */
export const FEED_UP_ROOM = 0.9;

/**
 * Feed-forward (§2): the notch the counts ask for, from a settled census at the current notch. Over the tier ceiling:
 * one down (never past MAX_NOTCH). Under it: one up only if the frame one notch up is predicted to fit with room, the
 * prediction being today's weighted count plus what that step saved when it was taken; a step it never took has no
 * saving on record and is free (the feed-forward did not put it there). Deterministic: the same census gives the same
 * answer, so a pinned pose always draws the same frame.
 */
export function feedForward(state: FeedForwardState, census: FrameCensus, budget: TierBudget): { notch: number; weighted: number; reason: 'over' | 'room' | null } {
  const weighted = weightedTriangles(census);
  if (weighted > budget.ceiling && state.notch < MAX_NOTCH) return { notch: state.notch + 1, weighted, reason: 'over' };
  if (state.notch > 0 && state.before[state.notch] !== undefined) {
    const saved = Math.max(0, state.before[state.notch] - (state.after[state.notch] ?? weighted));
    if (weighted + saved <= budget.ceiling * FEED_UP_ROOM) return { notch: state.notch - 1, weighted, reason: 'room' };
  }
  return { notch: state.notch, weighted, reason: null };
}

/** Record a feed-forward step in `state` (pure: returns the next state). `weighted`: the census that asked for it. */
export function recordFeedForward(state: FeedForwardState, to: number, weighted: number): FeedForwardState {
  const next: FeedForwardState = { notch: to, before: { ...state.before }, after: { ...state.after } };
  if (to > state.notch) { next.before[to] = weighted; delete next.after[to]; }
  else { delete next.before[state.notch]; delete next.after[state.notch]; }
  return next;
}

/** The first settled census at a notch the feed-forward stepped down to (for the saving it records). */
export function settleFeedForward(state: FeedForwardState, weighted: number): FeedForwardState {
  if (state.before[state.notch] === undefined || state.after[state.notch] !== undefined) return state;
  return { ...state, after: { ...state.after, [state.notch]: weighted } };
}

// ---------------------------------------------------------------- flags

const param = (name: string): string | null => {
  const g = globalThis as { location?: { search?: string } };
  const m = new RegExp(`[?&]${name}=([^&]*)`).exec(g.location?.search ?? '');
  return m ? decodeURIComponent(m[1]) : null;
};

export const FRAME_BUDGET_DEFAULT = true;

/** `?frameBudget=0` (or `window.__canalRecallFrameBudget = false`): today's governor, no notch levers. */
export function frameBudgetFlag(): boolean {
  const asked = (globalThis as { __canalRecallFrameBudget?: unknown }).__canalRecallFrameBudget ?? param('frameBudget');
  if (asked === true || asked === '1' || asked === 'true' || asked === 'on') return true;
  if (asked === false || asked === '0' || asked === 'false' || asked === 'off') return false;
  return FRAME_BUDGET_DEFAULT;
}

/** `?detailNotch=<0-4>`: pin a notch (specs, look review); the governor then does not move it. Null: the governor's. */
export function pinnedNotch(): number | null {
  const v = param('detailNotch');
  if (v === null || v === '') return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n <= MAX_NOTCH ? n : null;
}

/** `?farLevels=1|0`: the §2 "always" step on or off at every notch; absent: FAR_LEVELS_ALWAYS_DEFAULT. */
export function farLevelsAlwaysFlag(): boolean {
  const asked = (globalThis as { __canalRecallFarLevels?: unknown }).__canalRecallFarLevels ?? param('farLevels');
  if (asked === true || asked === '1' || asked === 'true' || asked === 'on') return true;
  if (asked === false || asked === '0' || asked === 'false' || asked === 'off') return false;
  return FAR_LEVELS_ALWAYS_DEFAULT;
}
