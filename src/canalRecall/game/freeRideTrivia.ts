/**
 * Trivia in Free Ride (David, 2026-12-23: "free ride should show trivia"). The facts of the other rides, with nothing
 * asked: the card of a place opens as you ride up to it, and the origin of a street's name once you are on the street.
 * One card at a time, at the other rides' pace (`driveByTrigger`), and like theirs it makes way for the next
 * place or street, or closes once the rider has left it behind (`landmarkNotice.LEAVE_METRES`).
 *
 * On a phone too, as a strip of two lines. The cards were switched off there because they covered the corridor in the
 * navigation game (2026-09-28); a full card still lies over the bike, so only a tap brings the whole story.
 */
import type { NoticeSource } from './driveByTrigger';
import { canShowDriveByCard, canShowTeachingCard } from './teachingSurface';

type TeachingGate = Parameters<typeof canShowTeachingCard>[0];

/** On the sign this long before its name is explained: a street you only cross says nothing. */
export const STREET_ORIGIN_AFTER_SECONDS = 3;

export function mayOpenTriviaCard(freeRide: boolean, viewportMode: string | undefined, gate: TeachingGate): boolean {
  return freeRide ? canShowTeachingCard(gate) : canShowDriveByCard(viewportMode, gate);
}

/** A phone's card that nobody asked for: the name and its one fact, no photo. */
export function slimTriviaCard(freeRide: boolean, viewportMode: string | undefined, source: NoticeSource | null | undefined): boolean {
  return freeRide && viewportMode === 'compact' && (source === 'drive-by' || source === 'street');
}

/** The street on the sign, once it has been there long enough; each name comes up once per ride. */
export class StreetOriginCue {
  private name = '';
  private since = 0;
  private told = new Set<string>();

  /** The name to explain now, or ''. It stays due until `tell` says its card had its turn. */
  due(name: string, now: number): string {
    if (name !== this.name) { this.name = name; this.since = now; }
    return name && !this.told.has(name) && now - this.since >= STREET_ORIGIN_AFTER_SECONDS ? name : '';
  }

  tell(name: string): void { this.told.add(name); }
}
