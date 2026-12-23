// Choosing where a route starts and ends, and keeping its line honest while
// it is driven.
//
// These are geographic rules, not UI: which destinations are close enough to
// pair, what to do when a destination turns out to be unreachable, and when a
// drawn route line has stopped describing the trip. They survive whatever the
// setup screen is built out of, so they live here rather than in the form.

import type { WorldPoint } from './worldTypes';
import { isAList, notabilityFameFactor } from './poiNotability';
import {
  HOME_MIN_TRIP_KM,
  ROUTE_POI_MAX_PAIR_KM,
  destinationWeight,
  fameTierFactor,
  kmBetween,
  pickDestinationNear,
  tailFloorFor,
  tailOpenness,
  pickWeighted,
  randomIndex,
  randomUnit,
  standInStretch,
  type ChooseIndex,
  type ChooseUnit,
  type RoutePoi,
} from './surprisePick';
export {
  BARE_TAIL_SCORE,
  FAMOUS_ENOUGH,
  FAMOUS_TIER_SCORE,
  TAIL_STAND_IN_STRETCH,
  standInStretch,
  TAIL_FLOOR,
  tailFloorFor,
  destinationWeight,
  fameTierFactor,
  tailOpenness,
  HOME_MIN_TRIP_KM,
  ROUTE_POI_MAX_PAIR_KM,
  SURPRISE_MIN_PAIR_KM,
  kmBetween,
  pickDestinationNear,
  pickSurpriseStart,
  randomIndex,
  randomUnit,
  type ChooseIndex,
  type ChooseUnit,
  type RoutePoi,
} from './surprisePick';
export { mergeManualPoiFeatures, manualPoiForCuratedId } from './manualPoiCatalog';

import { HOME_RECENT_WINDOW } from './recentDestinations';
import { TAIL_FLOOR as TAIL_FLOOR_DEFAULT } from './surprisePick';
export * from './recentDestinations';

export { isTeachableRouteDestination, type RouteDestinationFeature } from './routeDestinationContent';
export { buildRouteDestinationPool, attachNotability, ROUTE_POI_MAX_KM_FROM_CENTRE } from './routeDestinationPool';
export { dedupeDestinations, nearDuplicates, namesAlike } from './destinationDedupe';

/** How many nearby stand-ins to snap-test before giving up on routing. */
export const RETARGET_ATTEMPTS = 25;

/** Home-mode learning ring: start tight, expand as nearby knowledge grows. */
export const HOME_RADIUS_MIN_KM = 1.0;
export const HOME_RADIUS_MAX_KM = ROUTE_POI_MAX_PAIR_KM;
export const HOME_RADIUS_STEP_KM = 0.75;
/** Mastered samples inside the ring required before expanding one step. */
export const HOME_RADIUS_KNOWN_TO_EXPAND = 3;
export const HOME_RADIUS_MASTERED_MIN = 0.45;
/** Soft overshoot so the frontier is not a hard wall. */
export const HOME_RADIUS_OVERSHOOT = 1.15;
/**
 * A landmark this close to a recent destination counts as that destination.
 * Magna Plaza, Multatuli, De Dolphijn and Huis Bartolotti sit within 200 m
 * of each other at Torensluis, so skipping only the exact id rode the same
 * corner again (user report 2026-10-10).
 */
export const RECENT_NEAR_KM = 0.35;
/** The next home ride starts where the last one ended and must leave it. */
export const HOME_NEXT_MIN_KM = 0.5;
export interface MasterySample {
  lat: number;
  lng: number;
  /** 0..1 familiarity at that place. */
  mastery: number;
}

/**
 * How far from home destination picks may roam.
 *
 * Fresh players stay in a ~1 km ring. Each time enough nearby street/canal
 * answers look practised, the ring steps outward — up to the same pairing
 * cap surprise routes use — so the city opens as local knowledge sticks.
 */
export function homeLearningRadiusKm(
  home: { lat: number; lng: number },
  samples: readonly MasterySample[],
): number {
  let radius = HOME_RADIUS_MIN_KM;
  while (radius < HOME_RADIUS_MAX_KM - 1e-9) {
    const known = samples.filter(
      sample => sample.mastery >= HOME_RADIUS_MASTERED_MIN && kmBetween(sample, home) <= radius,
    );
    if (known.length < HOME_RADIUS_KNOWN_TO_EXPAND) break;
    const next = Math.min(HOME_RADIUS_MAX_KM, radius + HOME_RADIUS_STEP_KM);
    if (next <= radius) break;
    radius = next;
  }
  return radius;
}

/** Mean mastery of the practised names within `bandKm` of `point` (0 = untouched). */
export function localFamiliarity(
  point: { lat: number; lng: number },
  samples: readonly MasterySample[],
  bandKm = 0.6,
): number {
  const near = samples.filter(sample => kmBetween(sample, point) <= bandKm);
  if (near.length === 0) return 0;
  return near.reduce((sum, sample) => sum + sample.mastery, 0) / near.length;
}

/** Higher is better: near + novel corridors beat far mastered ones. */
export function scoreHomeDestination(
  poi: RoutePoi,
  home: { lat: number; lng: number },
  radiusKm: number,
  samples: readonly MasterySample[],
  /** The draw's tail floor (tailFloorFor over the ring's candidates). */
  floor = TAIL_FLOOR_DEFAULT,
): number {
  const km = kmBetween(poi, home);
  if (km < HOME_MIN_TRIP_KM) return 0;
  if (km > radiusKm * HOME_RADIUS_OVERSHOOT) return 0;
  // Gentle falloff: nearer is better, but a 1.1 km ride must stay a live
  // option next to a 0.3 km one (1/(0.35+km) made the nearest landmark ~2x
  // likelier and let a favourite dominate).
  const closeness = 1 / (1.2 + km);
  const novelty = 1 - localFamiliarity(poi, samples);
  // Notability nudges the pick toward the landmarks worth learning, bounded
  // so a favourite cannot dominate the ring the way the old 220 floor did.
  // The tier gate keeps a new rider's home rides on places worth knowing; the
  // tail opens round home as its streets are learned (surprisePick.fameTierFactor).
  const fame = notabilityFameFactor(poi) * fameTierFactor(poi, tailOpenness(home, samples), floor);
  return closeness * (0.35 + 0.65 * novelty) * fame;
}

/** Recent ids resolved to the pool's landmarks (null when not in the pool). */
export function resolveRecentPois(pois: readonly RoutePoi[], recentIds: readonly string[]): Array<RoutePoi | null> {
  const byId = new Map(pois.map(poi => [poi.id, poi]));
  return recentIds.map(id => byId.get(id) ?? null);
}

/** Rank of the most recent destination at or within `nearKm` of `poi`; -1 when none. */
export function recentRankNear(
  poi: RoutePoi,
  recent: readonly (RoutePoi | null)[],
  nearKm = RECENT_NEAR_KM,
): number {
  for (let i = 0; i < recent.length; i += 1) {
    const entry = recent[i];
    if (entry && (entry.id === poi.id || kmBetween(entry, poi) <= nearKm)) return i;
  }
  return -1;
}

/** No single landmark may take more than this share of a home pick. */
export const HOME_MAX_SHARE = 0.12;
/** A-list places are exempt from HOME_MAX_SHARE, up to this looser share. */
export const A_LIST_MAX_SHARE = 0.3;

/**
 * Weight of a destination that was ridden `rank` rides ago (0 = the ride
 * just finished, -1 = not recent). The last one is never offered again; older
 * ones climb back linearly over the window.
 */
export function recentDestinationFactor(rank: number, window = HOME_RECENT_WINDOW): number {
  if (rank < 0) return 1;
  if (rank === 0) return 0;
  if (rank >= window) return 1;
  return 0.05 + 0.4 * (rank / window);
}

/** Clamp heavy weights so none exceeds `maxShare` of the total (when enough
 *  candidates exist for that to be satisfiable). `exempt[i]` entries (A-list
 *  places) are held only to `exemptShare`: the Rijksmuseum should not be
 *  flattened to the share of a neighbourhood church. */
export function capWeightShares(
  weights: readonly number[],
  maxShare = HOME_MAX_SHARE,
  exempt: readonly boolean[] = [],
  exemptShare = A_LIST_MAX_SHARE,
): number[] {
  const out = weights.slice();
  const positive = out.filter(weight => weight > 0).length;
  if (positive === 0 || positive * maxShare < 1) return out;
  for (let pass = 0; pass < 40; pass += 1) {
    const total = out.reduce((sum, weight) => sum + weight, 0);
    const limit = total * maxShare;
    let clamped = false;
    for (let i = 0; i < out.length; i += 1) {
      const cap = exempt[i] ? total * exemptShare : limit;
      if (out[i] > cap * 1.0001) { out[i] = cap; clamped = true; }
    }
    if (!clamped) break;
  }
  return out;
}

export interface HomeDestinationPick {
  poi: RoutePoi;
  radiusKm: number;
}

/**
 * Home-base destination: prefer closer, less-familiar landmarks inside the
 * player's current learning radius. Falls back to the surprise pairing pool
 * when the ring has no landmarks yet (new address / sparse extract).
 */
export function pickHomeDestination(
  pois: readonly RoutePoi[],
  home: { id?: string; lat: number; lng: number },
  samples: readonly MasterySample[] = [],
  chooseUnit: ChooseUnit = randomUnit,
  alsoExcludeId: string | null = null,
  recentIds: readonly string[] = [],
  /** Where the ride starts when it is not home (the last arrival); the ring
   *  stays centred on home, but the ride must leave this spot. */
  from: { lat: number; lng: number } | null = null,
): HomeDestinationPick | null {
  const radiusKm = homeLearningRadiusKm(home, samples);
  const homeId = home.id ?? 'home';
  const candidates = pois.filter(poi => poi.id !== homeId && poi.id !== alsoExcludeId
    && (!from || kmBetween(from, poi) >= HOME_NEXT_MIN_KM));
  if (candidates.length === 0) return null;

  const recent = resolveRecentPois(pois, recentIds);
  const ring = candidates.filter(poi => kmBetween(poi, home) <= radiusKm * HOME_RADIUS_OVERSHOOT);
  const floor = tailFloorFor(ring);
  const raw = candidates.map(poi =>
    scoreHomeDestination(poi, home, radiusKm, samples, floor) * recentDestinationFactor(recentRankNear(poi, recent)));
  const capped = capWeightShares(raw, HOME_MAX_SHARE, candidates.map(poi => isAList(poi)));
  const scored = candidates.map((poi, i) => ({ item: poi, weight: capped[i] }));
  const picked = pickWeighted(scored, chooseUnit);
  if (picked) return { poi: picked, radiusKm };
  // Everything in the ring was ridden recently: keep only the very last out.
  if (recentIds.length > 1) {
    return pickHomeDestination(pois, home, samples, chooseUnit, alsoExcludeId, recentIds.slice(0, 1), from);
  }

  const fallback = pickDestinationNear(
    pois,
    from ? { id: alsoExcludeId ?? homeId, lat: from.lat, lng: from.lng } : { id: homeId, lat: home.lat, lng: home.lng },
    chooseUnit,
    alsoExcludeId,
  );
  return fallback ? { poi: fallback, radiusKm } : null;
}

// ---------------------------------------------------------------------------
// Review rides (TODO item 6, "due-aware where next").
//
// Plan review used to switch questions to due names only, while the route
// was still a random pair: most due names never came under the wheels, and a
// question about a place you cannot see teaches a false pairing. A review
// ride instead picks the landmark pair whose straight line passes the most
// due names. Trips keep their usual length cap, so the detour is bounded by
// construction; the route planner's own due-name bias does the rest.
// ---------------------------------------------------------------------------

/** A due name counts as on the way within this distance of the from→to line. */
export const REVIEW_CORRIDOR_KM = 0.2;
/** Shorter pairs are stub trips that pass nothing. */
export const REVIEW_MIN_TRIP_KM = 0.8;
/** Starts sampled when the start is free (surprise); keeps the search cheap. */
export const REVIEW_FROM_SAMPLES = 40;
/** Among pairs passing the most names, allow this much extra length. */
export const REVIEW_LENGTH_SLACK = 1.3;
/**
 * From a fixed start (home, GPS, an arrival), any pair passing at least this
 * share of the best count is a candidate, chosen one landmark cluster at a
 * time. Taking only the best count made home review rides deterministic: the
 * same due names pointed at the same corner every launch (2026-10-10).
 */
export const REVIEW_COUNT_SHARE = 0.5;
/** From a fixed start, runners-up must end this close to the pick, so the
 *  planner's swap cannot bring back the top-count corner every time. */
export const REVIEW_ALT_NEAR_KM = 0.6;
/** Recent destinations whose surroundings a review ride avoids outright. */
export const REVIEW_RECENT_NEAR_COUNT = 4;
/**
 * A due name no pair's line passes (a quarter of Amsterdam's street names:
 * Noord and the outer districts have few landmarks) can be ridden as a via
 * when from → via → to is at most this much longer than from → to in a
 * straight line. The planner caps the real detour again
 * (`planLearningRoadRoute`'s `viaDetourRatio`).
 */
export const REVIEW_VIA_SLACK = 1.3;

export interface DuePlace {
  name: string;
  center: [number, number];
}

/**
 * A review ride can end on a due street instead of at a landmark: a
 * cul-de-sac or court cannot be ridden through as a via, but it can be ridden
 * to. The street's name is the answer, so until arrival the destination shows
 * only as this label, and the POI carries a blank name.
 */
export const REVIEW_STOP_LABEL = 'the mystery street';
/** Seconds arrival may wait inside the finish radius for the stop's question
 *  to open (it opens after `QUIZ_CANDIDATE_DELAY` on the street). */
export const REVIEW_STOP_MAX_WAIT = 2.5;

export interface ReviewStopPoi extends RoutePoi {
  /** The due street the ride ends on; `name` stays blank until arrival. */
  reviewStop: string;
}

export function reviewStopPoi(place: { name: string; lat: number; lng: number }): ReviewStopPoi {
  return { id: `review-stop:${place.name}`, name: '', lat: place.lat, lng: place.lng, reviewStop: place.name };
}

export function isReviewStop(poi: unknown): poi is ReviewStopPoi {
  return !!poi && typeof (poi as ReviewStopPoi).reviewStop === 'string';
}

/**
 * Whether arrival at a review stop waits: while a question is open, and
 * briefly before the stop's question opens, so a short court cannot end the
 * ride before its review. Never once the name is revealed, and never past
 * `REVIEW_STOP_MAX_WAIT` (the question may be suppressed there).
 */
export function reviewStopHoldsArrival(input: {
  stop: string | null | undefined;
  promptOpen: boolean;
  revealed: boolean;
  waitedSeconds: number;
}): boolean {
  if (!input.stop) return false;
  if (input.promptOpen) return true;
  if (input.revealed) return false;
  return input.waitedSeconds < REVIEW_STOP_MAX_WAIT;
}

export interface ReviewRouteInput {
  pois: readonly RoutePoi[];
  due: readonly DuePlace[];
  /** Fixed start (home, GPS); omitted, a start is chosen too. */
  from?: RoutePoi | null;
  maxKm?: number;
  chooseIndex?: ChooseIndex;
  excludeId?: string | null;
  /** Destinations ridden lately; skipped unless nothing else qualifies. */
  recentIds?: readonly string[];
  /** The rider's practised places, for the fame tier (none = a new rider). */
  samples?: readonly MasterySample[];
  /** False: the ride may not end on a due street whose name is hidden (teachFirst.ts). Default true. */
  allowStop?: boolean;
}

export interface ReviewRoutePick {
  from: RoutePoi;
  to: RoutePoi;
  /** Distinct due names within the corridor, for the briefing count. */
  dueNear: string[];
  /** A due name off every line, ridden through on the way. Its name is for
   *  the count only; the briefing never shows it. */
  via?: DuePlace;
  /** A due name off every line that the ride ends on (`to` is then a
   *  `ReviewStopPoi`). Offered as the last runner-up, for when the planner
   *  refuses the via (a cul-de-sac). */
  stop?: DuePlace;
  /** Runner-up pairs by straight-line count, for `choosePlannedReview`: the
   *  line is only a guess at what the router will ride. */
  alternatives?: Array<Omit<ReviewRoutePick, 'alternatives'>>;
}

/** Pairs planned for real before a review ride starts, the pick included. */
export const REVIEW_PLANNED_CANDIDATES = 5;
/** Grazed due names a chosen pair is also offered with as a via. */
export const REVIEW_MISSED_VIA_TRIES = 2;

function kmToSegment(point: { lat: number; lng: number }, a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const kx = 111.32 * Math.cos(a.lat * Math.PI / 180), ky = 111.32;
  const px = (point.lng - a.lng) * kx, py = (point.lat - a.lat) * ky;
  const bx = (b.lng - a.lng) * kx, by = (b.lat - a.lat) * ky;
  const t = Math.max(0, Math.min(1, (px * bx + py * by) / (bx * bx + by * by || 1)));
  return Math.hypot(px - bx * t, py - by * t);
}

/** The pair passing the most due names, or null when no pair passes any. */
export function pickReviewRoute(input: ReviewRouteInput): ReviewRoutePick | null {
  const recentIds = input.recentIds ?? [];
  if (recentIds.length > 0 && input.from) {
    const ids = new Set(recentIds);
    // First away from the corners of the last few rides, then just not the
    // same landmarks, then anything.
    const near = resolveRecentPois(input.pois, recentIds.slice(0, REVIEW_RECENT_NEAR_COUNT));
    const away = input.pois.filter(poi => !ids.has(poi.id) && recentRankNear(poi, near) < 0);
    const elsewhere = pickReviewRouteUnfiltered({ ...input, pois: away, recentIds: [] });
    if (elsewhere) return elsewhere;
    const fresh = pickReviewRouteUnfiltered({ ...input, pois: input.pois.filter(poi => !ids.has(poi.id)), recentIds: [] });
    if (fresh) return fresh;
  }
  return pickReviewRouteUnfiltered(input);
}

function pickReviewRouteUnfiltered(input: ReviewRouteInput): ReviewRoutePick | null {
  const maxKm = input.maxKm ?? ROUTE_POI_MAX_PAIR_KM;
  const chooseIndex = input.chooseIndex ?? randomIndex;
  const due = input.due.filter(place => place.name && Number.isFinite(place.center[0]) && Number.isFinite(place.center[1]))
    .map(place => ({ name: place.name, lat: place.center[0], lng: place.center[1] }));
  const pois = input.pois.filter(poi => poi.id !== input.excludeId);
  if (!due.length || pois.length < 2) return null;
  let froms: RoutePoi[];
  if (input.from) froms = [input.from];
  else {
    // Starts are shown in the briefing, so they are drawn by fame like a
    // surprise start (pickSurpriseStart), without replacement.
    const pool = pois.slice();
    const floor = tailFloorFor(pool);
    const weights = pool.map(poi => destinationWeight(poi, tailOpenness(poi, input.samples ?? []), floor));
    froms = [];
    while (pool.length && froms.length < REVIEW_FROM_SAMPLES) {
      const total = weights.reduce((sum, weight) => sum + weight, 0);
      let target = (chooseIndex(1_000_000) / 1_000_000) * total;
      let index = 0;
      while (index < pool.length - 1 && target >= weights[index]) target -= weights[index++];
      froms.push(pool.splice(index, 1)[0]);
      weights.splice(index, 1);
    }
  }
  type Pair = Omit<ReviewRoutePick, 'alternatives'> & { km: number };
  let best = 0;
  let pairs: Pair[] = [];
  const all: Pair[] = [];
  for (const from of froms) {
    // Only due names that could lie near some line out of this start.
    const reachable = due.filter(place => kmBetween(from, place) <= maxKm + REVIEW_CORRIDOR_KM);
    if (!reachable.length) continue;
    for (const to of pois) {
      if (to.id === from.id) continue;
      const km = kmBetween(from, to);
      if (km < REVIEW_MIN_TRIP_KM || km > maxKm) continue;
      const names = new Set<string>();
      for (const place of reachable) if (kmToSegment(place, from, to) <= REVIEW_CORRIDOR_KM) names.add(place.name);
      if (!names.size) continue;
      const pair = { from, to, dueNear: [...names].sort(), km };
      all.push(pair);
      if (names.size < best) continue;
      if (names.size > best) { best = names.size; pairs = []; }
      pairs.push(pair);
    }
  }
  // Due names no line passes: offer each pair the one it detours least for.
  const covered = new Set(all.flatMap(pair => pair.dueNear));
  const uncovered = due.filter(place => !covered.has(place.name));
  if (uncovered.length) {
    const lineNames = new Map(all.map(pair => [`${pair.from.id}>${pair.to.id}`, pair.dueNear]));
    for (const from of froms) {
      const reachable = uncovered.filter(place => kmBetween(from, place) <= maxKm * REVIEW_VIA_SLACK);
      if (!reachable.length) continue;
      for (const to of pois) {
        if (to.id === from.id) continue;
        const km = kmBetween(from, to);
        if (km < REVIEW_MIN_TRIP_KM || km > maxKm) continue;
        let via: (typeof due)[number] | null = null, viaKm = km * REVIEW_VIA_SLACK;
        for (const place of reachable) {
          const through = kmBetween(from, place) + kmBetween(place, to);
          if (through <= viaKm) { via = place; viaKm = through; }
        }
        if (!via) continue;
        const names = [...new Set([...(lineNames.get(`${from.id}>${to.id}`) ?? []), via.name])].sort();
        const pair = { from, to, dueNear: names, km: viaKm, via: { name: via.name, center: [via.lat, via.lng] as [number, number] } };
        all.push(pair);
        if (names.length < best) continue;
        if (names.length > best) { best = names.length; pairs = []; }
        pairs.push(pair);
      }
    }
  }
  // Ending the ride on an uncovered name, for when its via is refused. The
  // best such pair travels as the last runner-up, so it is planned only when
  // nothing ahead of it rides as many due names.
  let stopPair: Pair | null = null;
  // Teach first: a ride always ends at a named place, so an uncovered name waits for a ride that passes it.
  if (input.allowStop !== false) for (const from of froms) {
    for (const place of uncovered) {
      const km = kmBetween(from, place);
      if (km < REVIEW_MIN_TRIP_KM || km > maxKm) continue;
      const names = new Set([place.name]);
      for (const other of due) if (kmToSegment(other, from, place) <= REVIEW_CORRIDOR_KM) names.add(other.name);
      if (stopPair && (names.size < stopPair.dueNear.length || (names.size === stopPair.dueNear.length && km >= stopPair.km))) continue;
      stopPair = { from, to: reviewStopPoi(place), dueNear: [...names].sort(), km, stop: { name: place.name, center: [place.lat, place.lng] } };
    }
  }
  const strip = ({ km: _km, ...pick }: Pair) => pick;
  if (!pairs.length) return stopPair ? { ...strip(stopPair), alternatives: [] } : null;
  let chosen: Pair;
  if (input.from) {
    const floor = Math.max(1, Math.ceil(best * REVIEW_COUNT_SHARE));
    const strong = all.filter(pair => pair.dueNear.length >= floor)
      .sort((a, b) => b.dueNear.length - a.dueNear.length || a.km - b.km);
    const byDestination = new Map<string, Pair[]>();
    for (const pair of strong) byDestination.set(pair.to.id, [...(byDestination.get(pair.to.id) ?? []), pair]);
    const groups = [...byDestination.values()];
    // Due names steer the via; the end is a place worth riding to. Weighted
    // by fame (the tier gate included), and by 1 / landmarks in the same
    // corner, so four landmarks round one bridge together weigh about as much
    // as one landmark on its own. Fame was missing here: review rides ended at
    // whatever neighbourhood mosque lay on the due names' line (2026-11-13).
    const openness = tailOpenness(input.from, input.samples ?? []);
    const tailFloor = tailFloorFor(groups.map(group => group[0].to));
    const weights = capWeightShares(groups.map(group =>
      destinationWeight(group[0].to, openness, tailFloor)
        / groups.filter(other => kmBetween(other[0].to, group[0].to) <= RECENT_NEAR_KM).length));
    // No A-list exemption here: the due set is fixed for days, and an exempt
    // favourite took 32 % of Da Costakade's review rides (the 2026-10-10
    // "always De Dolphijn" regression wants under 20 %).
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    let target = (chooseIndex(1_000_000) / 1_000_000) * total;
    let index = 0;
    while (index < groups.length - 1 && target >= weights[index]) target -= weights[index++];
    const group = groups[index];
    chosen = group[chooseIndex(group.length)];
  } else {
    const shortest = Math.min(...pairs.map(pair => pair.km));
    const close = pairs.filter(pair => pair.km <= shortest * REVIEW_LENGTH_SLACK);
    const floor = tailFloorFor(close.map(pair => pair.to));
    const weights = close.map(pair => destinationWeight(pair.to, tailOpenness(pair.from, input.samples ?? []), floor));
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    let target = (chooseIndex(1_000_000) / 1_000_000) * total;
    let index = 0;
    while (index < close.length - 1 && target >= weights[index]) target -= weights[index++];
    chosen = close[index];
  }
  // Runners-up by count, then length, one per destination, from any start.
  const seen = new Set([`${chosen.from.id}>${chosen.to.id}`]);
  const alternatives: Array<Omit<ReviewRoutePick, 'alternatives'>> = [];
  for (const pair of all.sort((a, b) => b.dueNear.length - a.dueNear.length || a.km - b.km)) {
    if (alternatives.length >= REVIEW_PLANNED_CANDIDATES - 1) break;
    const key = `${pair.from.id}>${pair.to.id}`;
    if (seen.has(key) || pair.to.id === chosen.to.id) continue;
    if (input.from && kmBetween(pair.to, chosen.to) > REVIEW_ALT_NEAR_KM) continue;
    seen.add(key);
    alternatives.push(strip(pair));
  }
  // The line only guesses what the router rides. A due name it grazed (the
  // pick carries no via for it) may be skipped by the path, so the chosen pair
  // is offered again with that name as a via, planned right after the direct
  // ride and dropped there when the direct ride already passes every name.
  // (2026-10-13: Avenhornstraat, beside the line ending at Kazerne Zebra.)
  if (!chosen.via && !chosen.stop) {
    const centreOf = new Map(due.map(place => [place.name, place]));
    const missed = chosen.dueNear.map(name => centreOf.get(name)).filter((place): place is (typeof due)[number] => !!place)
      .slice(0, REVIEW_MISSED_VIA_TRIES);
    const viaAlternatives = missed.map(place => ({
      ...strip(chosen), via: { name: place.name, center: [place.lat, place.lng] as [number, number] },
    }));
    alternatives.unshift(...viaAlternatives);
    while (alternatives.length > REVIEW_PLANNED_CANDIDATES - 1) alternatives.pop();
  }
  if (stopPair) {
    if (alternatives.length >= REVIEW_PLANNED_CANDIDATES - 1) alternatives.pop();
    alternatives.push(strip(stopPair));
  }
  return { ...strip(chosen), alternatives };
}

export interface PlannedReview<P, V = P> {
  pick: Omit<ReviewRoutePick, 'alternatives'>;
  start: P;
  finish: P;
  /** The via as planned (a point or a stretch of street), when the pick has
   *  one and the planned path rides it. */
  via?: V;
  /** Due names the planned path rides. */
  dueOnPath: string[];
}

/**
 * Plan the pick and its runners-up and keep the one whose *planned path*
 * rides the most due names. The straight line guesses: a pair whose line
 * grazes four due streets may be routed along none of them, while one past
 * two can ride both. The pick is kept on a tie, so an equal alternative does
 * not replace the random choice. Null when nothing snaps or plans.
 */
export function choosePlannedReview<P, V = P>(
  pick: ReviewRoutePick,
  snap: (poi: RoutePoi) => P | null,
  plan: (start: P, finish: P, via?: V) => { dueNamesOnPath?: readonly string[]; viaUsed?: boolean } | null,
  /** Where along the via's street to plan through, tried in turn: the game
   *  passes stretches of it, since its centre may be a node the ride would
   *  touch and turn back from. Defaults to the snapped centre alone. */
  viaPoints?: (via: DuePlace) => V[],
): PlannedReview<P, V> | null {
  let best: PlannedReview<P, V> | null = null;
  for (const candidate of [pick, ...(pick.alternatives ?? [])].slice(0, REVIEW_PLANNED_CANDIDATES)) {
    // A line past no more due names than the best path already rides is not
    // expected to beat it, and planning costs (a via plans several legs).
    if (best && best.dueOnPath.length >= candidate.dueNear.length) continue;
    const start = snap(candidate.from), finish = snap(candidate.to);
    if (!start || !finish) continue;
    // Snapped under a blank name, so nothing downstream can show it.
    const centre = candidate.via && !viaPoints ? snap({ id: 'review-via', name: '', lat: candidate.via.center[0], lng: candidate.via.center[1] }) : null;
    const tries: V[] = candidate.via ? (viaPoints ? viaPoints(candidate.via) : centre ? [centre as unknown as V] : []) : [];
    let via: V | null = null;
    let planned: ReturnType<typeof plan> = null;
    for (const point of tries) {
      planned = plan(start, finish, point);
      if (planned?.viaUsed) { via = point; break; }
    }
    // A refused via comes back as the direct plan, so only plan when none was tried.
    if (!tries.length) planned = plan(start, finish);
    if (!planned) continue;
    const dueOnPath = [...(planned.dueNamesOnPath ?? [])];
    // A stop the path does not reach (a court outside the routing graph)
    // would send the ride to a finish it cannot ride to.
    if (candidate.stop && !dueOnPath.includes(candidate.stop.name)) continue;
    if (!best || dueOnPath.length > best.dueOnPath.length) {
      const { alternatives: _alternatives, ...bare } = candidate as ReviewRoutePick;
      best = { pick: bare, start, finish, dueOnPath, ...(via && planned.viaUsed ? { via } : {}) };
    }
  }
  return best;
}

/** Projects a POI onto the loaded network, or `null` where it does not snap. */
export type SnapToNetwork = (poi: RoutePoi) => WorldPoint | null;

export interface SnappedPoi {
  poi: RoutePoi;
  point: WorldPoint;
}

/**
 * The nearest POI to `target` that actually snaps onto the mapped network.
 *
 * Ranked by distance and tried in order, capped at `RETARGET_ATTEMPTS` because
 * each attempt is a snap search over every loaded segment. A place below the
 * famous tier counts as TAIL_STAND_IN_STRETCH times as far, so a swap does not
 * hand a new rider the neighbourhood church the pickers held back.
 */
export function nearestSnappableDestination(
  pois: readonly RoutePoi[],
  target: { lat: number; lng: number },
  snap: SnapToNetwork,
  excludeId: string | null = null,
  attempts = RETARGET_ATTEMPTS,
): SnappedPoi | null {
  const ranked = pois
    .filter(poi => poi.id !== excludeId && Number.isFinite(poi.lat))
    .map(poi => ({ poi, km: kmBetween(poi, target) * standInStretch(poi) }))
    .sort((a, b) => a.km - b.km);
  for (const entry of ranked.slice(0, attempts)) {
    const point = snap(entry.poi);
    if (point) return { poi: entry.poi, point };
  }
  return null;
}

/** A share-link endpoint this close to a destination is that destination (the link keeps 4 decimals, ≤ 8 m). */
export const SHARED_ENDPOINT_NAME_KM = 0.06;
/** Further out but within this, the endpoint is labelled "<destination> (nearby)". */
export const SHARED_ENDPOINT_NEAR_KM = 0.5;

export interface SharedEndpoint extends RoutePoi {
  /** Set on every endpoint resolved from `#race=` coordinates. */
  sharedEndpoint: true;
}

/**
 * Name a share-link (`#race=centre,start,finish`) endpoint from its own
 * coordinates. The hash carries points, not POIs, so the ride's routeFrom /
 * routeTo (whatever the setup screen last held, by default Anne Frank House →
 * Rijksmuseum) must not label it: a boat link ending on the Amstel was shown
 * "to Rijksmuseum" (teaser capture, 2026-10-22). A point on a destination is
 * that destination; one near it is "<name> (nearby)", never the bare name; one
 * near nothing is an honest "Shared finish".
 */
export function resolveSharedEndpoint(
  pois: readonly RoutePoi[],
  point: { lat: number; lng: number },
  role: 'start' | 'finish',
  { excludeId = null as string | null } = {},
): SharedEndpoint {
  let best: RoutePoi | null = null;
  let bestKm = Infinity;
  for (const poi of pois) {
    if (!poi || poi.id === excludeId || !poi.name || !Number.isFinite(poi.lat) || !Number.isFinite(poi.lng)) continue;
    if (poi.id === 'home' || poi.id === 'here') continue;
    const km = kmBetween(poi, point);
    if (km < bestKm) { best = poi; bestKm = km; }
  }
  if (best && bestKm <= SHARED_ENDPOINT_NAME_KM) {
    return { ...best, lat: point.lat, lng: point.lng, sharedEndpoint: true };
  }
  const id = `shared-${role}`;
  if (best && bestKm <= SHARED_ENDPOINT_NEAR_KM) {
    return { id, name: `${best.name} (nearby)`, lat: point.lat, lng: point.lng, sharedEndpoint: true };
  }
  return { id, name: role === 'start' ? 'Shared start' : 'Shared finish', lat: point.lat, lng: point.lng, sharedEndpoint: true };
}

/**
 * Rank stand-ins for an unroutable destination: reachable-looking POIs, sorted
 * by how near they are to the destination the player was actually given, and
 * never so close to the start that the trip is trivial.
 *
 * Returns the shortlist rather than the answer, because deciding which is
 * genuinely reachable needs one Dijkstra over the whole graph — the caller's
 * job. There is no cap here: only the snap search is expensive per candidate.
 */
export function rankRetargetCandidates(
  pois: readonly RoutePoi[],
  start: WorldPoint,
  originalFinish: WorldPoint,
  snap: SnapToNetwork,
  minStartFinishDistance: number,
  excludeId: string | null = null,
): SnappedPoi[] {
  const ranked: Array<SnappedPoi & { gap: number }> = [];
  for (const poi of pois) {
    if (poi.id === excludeId || !Number.isFinite(poi.lat)) continue;
    const point = snap(poi);
    if (!point) continue;
    if (Math.hypot(point.x - start.x, point.y - start.y) < minStartFinishDistance) continue;
    // Below the famous tier a stand-in counts as further (TAIL_STAND_IN_STRETCH).
    ranked.push({ poi, point, gap: Math.hypot(point.x - originalFinish.x, point.y - originalFinish.y) * standInStretch(poi) });
  }
  ranked.sort((a, b) => a.gap - b.gap);
  return ranked.map(({ poi, point }) => ({ poi, point }));
}

// ---- The live route line ----

/** px off the drawn path before the route is replanned outright. */
export const LIVE_ROUTE_OFF_ROUTE_DIST = 140;
/** Seconds between reroute attempts. */
export const LIVE_ROUTE_REROUTE_INTERVAL = 2;

export interface LiveRouteState {
  /** Index of the route vertex the line currently starts from. */
  index: number;
  /** Seconds until another reroute may be attempted. */
  rerouteTimer: number;
}

export interface LiveRouteDecision {
  state: LiveRouteState;
  /** True when the caller should replan from the player's position. */
  shouldReroute: boolean;
  /** Index of the nearest route vertex to the player. */
  nearestIndex: number;
  /** How far the player is from the drawn path, in px. */
  offBy: number;
}

/**
 * Where the player is along the route: the start of the nearest segment, and
 * the distance to the route line itself.
 *
 * This used to measure to the route's vertices. Down a long straight with few
 * vertices (Marnixstraat), a rider mid-block was more than
 * `LIVE_ROUTE_OFF_ROUTE_DIST` from every vertex while riding on the line, so
 * the game replanned every two seconds and the line hopped to a near-equal
 * street across the canal (user report 2026-09-29, "while I'm on it, it
 * jumps to another street"). The segment start, not the nearer vertex, is
 * returned so the stretch being ridden stays drawn.
 */
export function nearestRouteIndex(
  route: readonly WorldPoint[],
  player: WorldPoint,
): { index: number; distance: number } {
  if (route.length === 1) return { index: 0, distance: Math.hypot(route[0].x - player.x, route[0].y - player.y) };
  let index = 0, distance = Infinity;
  for (let i = 0; i < route.length - 1; i++) {
    const a = route[i], b = route[i + 1];
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((player.x - a.x) * dx + (player.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    const d = Math.hypot(a.x + dx * t - player.x, a.y + dy * t - player.y);
    if (d < distance) { distance = d; index = i; }
  }
  return { index, distance };
}

/**
 * Whether the drawn line still describes the trip.
 *
 * A reroute is rationed by a timer so that a player cutting a corner does not
 * trigger a fresh Dijkstra every frame.
 */
export function advanceLiveRoute(
  state: LiveRouteState,
  route: readonly WorldPoint[],
  player: WorldPoint,
  dt: number,
): LiveRouteDecision {
  const rerouteTimer = Math.max(0, state.rerouteTimer - dt);
  const nearest = nearestRouteIndex(route, player);
  const shouldReroute = nearest.distance > LIVE_ROUTE_OFF_ROUTE_DIST && rerouteTimer <= 0;
  return {
    state: {
      index: state.index,
      rerouteTimer: shouldReroute ? LIVE_ROUTE_REROUTE_INTERVAL : rerouteTimer,
    },
    shouldReroute,
    nearestIndex: nearest.index,
    offBy: nearest.distance,
  };
}

/**
 * The stretch of route still ahead of the player.
 *
 * Anchored to route vertices rather than to the player: giving the line a head
 * at the player's exact position meant redrawing every 40 px of travel, which
 * read as a jerk. Trimming whole vertices as they are passed only changes the
 * geometry at junctions, where it is invisible.
 */
export function routeAhead(
  route: readonly WorldPoint[],
  fromIndex: number,
  finish: WorldPoint,
): WorldPoint[] {
  const ahead = route.slice(fromIndex);
  if (ahead.length >= 2) return ahead;
  const last = route[route.length - 1];
  return last ? [last, finish] : [finish];
}

export {
  GPS_ORIGIN_ID,
  GpsOriginError,
  browserGpsReader,
  gpsOriginPoi,
  pointInGeocodeViewbox,
  resolveGpsOrigin,
} from './gpsOrigin.ts';
export { standInFront, lookAngle } from './jumpStand';
export { quickStartPatch } from './teachFirst.ts';
export { FREE_RIDE_START_ROTATION, freeRideGpsStart, nextFreeRideStart } from './freeRideStart.ts';

// Today's ride (dailyRide.ts): the surprise picker's draws seeded by the date,
// so the ride can launch the pair the landing page names (`?ride=daily`).
// From DAILY_POOL_CUTOVER `dailyRidePair` draws from the buurt pool (#279).
export {
  DAILY_POOL_CUTOVER,
  DAILY_RIDE_TIME_ZONE,
  dailyPoolPair,
  dailyRideDateKey,
  dailyRideLabel,
  dailyRidePair,
  dailyRideRouteId,
} from './dailyRide';

// ---------------------------------------------------------------------------
// Which way the vehicle faces at the start.

/**
 * How far out (world px, 3 px = 1 m) from the start the first leg is read, nearest first. The
 * first leg is where the rider actually begins, so the nearest target far enough away to give a
 * direction decides.
 */
export const START_HEADING_LOOKAHEADS_PX = [35, 80, 150, 400] as const;
/** A target closer than this to the start gives no usable direction. */
export const START_HEADING_MIN_TARGET_PX = 20;
/**
 * Facing along the road or canal is kept when that is within this of the first leg; a leg that
 * leaves at a sharper angle (a start at a junction, or a canal start whose route turns off at
 * once) is faced directly instead of the axis under the vehicle. 30 degrees.
 */
export const START_HEADING_SNAP_RAD = Math.PI / 6;
/** Two route segments this close (px) to the start count as equally near; the later one wins. */
export const START_HEADING_TIE_PX = 1.5;
/** How far along the route (px) the start's projection is looked for, so a route that later passes back by the start does not count. */
export const START_HEADING_SEARCH_PX = 900;

/**
 * The part of the route ahead of the start: from the start's projection on the route's opening
 * stretch onward. The planner's path begins at the graph node it snapped the start to, which can
 * lie behind the spawn (2026-10-14: boat and bike starts whose first vertex was 20-25 m behind,
 * with the route running back past the spawn), so reading targets from the first vertex faced
 * the vehicle at that node instead of along the route.
 */
export function routeAheadOfStart(route: readonly WorldPoint[], start: WorldPoint): WorldPoint[] {
  if (route.length < 2) return route.slice();
  let best = { index: 0, t: 0, distance: Infinity };
  let travelled = 0;
  for (let i = 0; i < route.length - 1; i++) {
    const a = route[i], b = route[i + 1];
    const dx = b.x - a.x, dy = b.y - a.y, length = Math.hypot(dx, dy);
    const t = length ? Math.max(0, Math.min(1, ((start.x - a.x) * dx + (start.y - a.y) * dy) / (length * length))) : 0;
    const distance = Math.hypot(a.x + dx * t - start.x, a.y + dy * t - start.y);
    // Ties go to the later segment: a route that runs from the spawn back to a node behind it
    // and then returns past the spawn (a doubled-back first leg) starts where it passes again.
    if (distance <= best.distance + START_HEADING_TIE_PX) best = { index: i, t, distance: Math.min(distance, best.distance) };
    travelled += length;
    if (travelled > START_HEADING_SEARCH_PX) break;
  }
  const a = route[best.index], b = route[best.index + 1];
  const projection = { x: a.x + (b.x - a.x) * best.t, y: a.y + (b.y - a.y) * best.t };
  return [projection, ...route.slice(best.index + 1)];
}

/**
 * The bearing (radians, world frame, y down) of the route's first leg seen from the start, or
 * null when neither the route nor the finish gives a direction (`start-heading.spec.ts` reads the
 * first leg the same way, independently).
 */
export function firstLegBearing(
  start: WorldPoint,
  route: readonly WorldPoint[] | null | undefined,
  finish: WorldPoint | null | undefined,
): number | null {
  const targets: WorldPoint[] = [];
  if (route && route.length) {
    const ahead = routeAheadOfStart(route, start);
    for (const lookahead of START_HEADING_LOOKAHEADS_PX) {
      targets.push(ahead.find(p => Math.hypot(p.x - start.x, p.y - start.y) >= lookahead) ?? ahead[ahead.length - 1]);
    }
  }
  if (finish) targets.push(finish);
  for (const target of targets) {
    const dx = target.x - start.x, dy = target.y - start.y;
    if (Math.hypot(dx, dy) >= START_HEADING_MIN_TARGET_PX) return Math.atan2(dy, dx);
  }
  return null;
}

/**
 * A road's tangent has two opposite directions and the extract stores one of them
 * arbitrarily, so a ride that starts from the road's own angle faces the route half
 * the time and away from it the other half (with the camera, which follows the heading,
 * behind a vehicle pointed the wrong way). Face the route's first leg: along the road or
 * canal the way the leg goes when the leg runs within `START_HEADING_SNAP_RAD` of it, else
 * straight down the leg. With no route, toward the finish; with neither, the road's own angle.
 */
export function startHeading(
  roadAngle: number,
  start: WorldPoint,
  route: readonly WorldPoint[] | null | undefined,
  finish: WorldPoint | null | undefined,
): number {
  const leg = firstLegBearing(start, route, finish);
  if (leg == null) return roadAngle;
  const along = Math.cos(leg - roadAngle) >= 0 ? roadAngle : roadAngle + Math.PI;
  const off = Math.abs(Math.atan2(Math.sin(leg - along), Math.cos(leg - along)));
  return off <= START_HEADING_SNAP_RAD ? along : leg;
}
