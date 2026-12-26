// What the homepage knows about a returning rider. Everything is read from
// localStorage the ride already writes; nothing is fetched. A first-time
// visitor (no ride opened, no history, no names) and `?landing=0` keep the
// page as authored. Today's ride left the homepage on 2026-11-09 ("no daily
// ride") and its card was removed on 2026-12-26; `?ride=daily` still starts it.

import { stampCount } from '../stampAlbum';
import { readPlaceStreak } from '../game/placeStreak';
import { loadKnowledgeReview } from '../knowledgeReview';
import { loadRouteHistory } from '../routeHistory';
import { RETURNING_PLAYER_KEY } from '../../siteLinks';

/** Only read; the type matches the stores' own readers. */
type ReadStore = Pick<Storage, 'getItem' | 'setItem'>;

/** Ride link query for each way in (read by game-route.js `_checkShareLink`). */
export const LANDING_RIDE_QUERY = {
  /** Past names that are due, or a new route when none are. */
  review: '?ride=review',
  free: '?ride=free',
} as const;

export interface LandingModel {
  /** False: show the page as authored. */
  returning: boolean;
  streakDays: number;
  stamps: number;
  namesDue: number;
}

/** Whether `?landing=0` asks for the page as authored. */
export function landingReturningEnabled(search: string): boolean {
  return new URLSearchParams(search).get('landing') !== '0';
}

function safeGet(storage: ReadStore, key: string): string | null {
  try { return storage.getItem(key); } catch { return null; }
}

/** A returning player has opened the ride, finished a ride or named something. */
export function isReturningPlayer(storage: ReadStore): boolean {
  if (safeGet(storage, RETURNING_PLAYER_KEY) === '1') return true;
  if (loadRouteHistory(storage).length) return true;
  return loadKnowledgeReview(storage).tracked > 0;
}

export function buildLandingModel(storage: ReadStore, now = Date.now(), cityId = 'amsterdam'): LandingModel {
  return {
    returning: isReturningPlayer(storage),
    streakDays: readPlaceStreak(storage, now).current,
    stamps: stampCount(storage).earned,
    namesDue: loadKnowledgeReview(storage, now).items.filter(item => item.cityId === cityId && item.type !== 'stop' && item.status === 'due').length,
  };
}
