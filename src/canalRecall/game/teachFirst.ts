// Teach first (gameplay pass 3, 2026-12-22, David's pick): a street you have never met shows its sign, and only
// a street you have met is ever asked. The first ride asks nothing at all, every ride goes to a named place, and
// the arrival card says what you met instead of grading you.
//
// On for everyone since 2026-12-26; `?teach=0` turns it off for the tab. The rules are here, tested without a DOM; recallRuntime.ts,
// landmarkQuestionRuntime.ts and presentationRuntime.ts apply them.

import { queryFlag } from '../featureFlags.ts';

/** David said yes on 2026-12-26. False here puts the old questions back for everyone. */
export const TEACH_FIRST_DEFAULT = true;
/** The switch is kept for the tab: route setup drops the query from the address. */
export const TEACH_FIRST_SESSION_KEY = 'canalRecall.teachFirst';

type TabStore = Pick<Storage, 'getItem' | 'setItem'>;

/** Whether teach first is on: the address, else what this tab was opened with, else the default. */
export function teachFirstEnabled(search: string, tab: TabStore | null = null): boolean {
  let kept: string | null = null;
  try { kept = tab?.getItem(TEACH_FIRST_SESSION_KEY) ?? null; } catch { /* private mode */ }
  const on = queryFlag(search, 'teach', kept === null ? TEACH_FIRST_DEFAULT : kept === '1');
  if (/[?&]teach=/.test(search)) {
    try { tab?.setItem(TEACH_FIRST_SESSION_KEY, on ? '1' : '0'); } catch { /* private mode */ }
  }
  return on;
}

/** The start line's catalogue key: what the way to the destination holds for this rider. */
export function teachFirstBriefKey(input: { firstRide: boolean; metOnRoute: number }):
'mission.teach.first' | 'mission.teach.new' | 'mission.teach.metOne' | 'mission.teach.metMany' {
  if (input.firstRide) return 'mission.teach.first';
  if (input.metOnRoute <= 0) return 'mission.teach.new';
  return input.metOnRoute === 1 ? 'mission.teach.metOne' : 'mission.teach.metMany';
}

/**
 * Street cards a minute once a rider has met streets. A first ride meets about ten, and the ordinary budget would
 * ask them all on the second one, stopping the bike each time. A met street that is not asked shows its sign.
 */
export const TEACH_ASKS_PER_MINUTE = 1;

/** Whether a landmark has been named to the rider before: asked, noticed, or shown on a card on an earlier ride. */
export function landmarkMet(
  landmark: { id: string; name: string },
  known: { reviews: Record<string, unknown>; sightings: Record<string, unknown>; seenNames: readonly string[] },
): boolean {
  return !!known.reviews[landmark.id] || !!known.sightings[landmark.id] || known.seenNames.includes(landmark.name);
}

/** The settings `?ride=go` ("Start a ride") rides with. */
export interface QuickStartPrefs { travelMode: 'boat' | 'car' | 'transit'; viewMode: string; routePattern: string; homeAddress: string }

/**
 * What to change before riding at once. A rider with no saved settings gets the bike from behind on a surprise
 * route; anyone else keeps theirs, except a pattern that is not a ride to somewhere (Free Ride) or that would
 * stop to ask for an address.
 */
export function quickStartPatch(saved: QuickStartPrefs | null): Partial<Pick<QuickStartPrefs, 'travelMode' | 'viewMode' | 'routePattern'>> {
  if (!saved) return { travelMode: 'car', viewMode: 'chase', routePattern: 'surprise' };
  if (saved.routePattern === 'free' || (saved.routePattern === 'home' && !saved.homeAddress.trim())) return { routePattern: 'surprise' };
  return {};
}
