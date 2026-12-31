/**
 * What the pause card says; overlay/PauseCard.tsx draws it on the shared card and buttons (css/ui.css). It was a canvas
 * card with its own buttons and keycaps until 2026-12-22.
 */
import { formatRideDistance } from './rideDistance';

export type PauseActionId = 'resume' | 'route' | 'copy' | 'settings' | 'help' | 'report';
export interface PauseAction { id: PauseActionId; key: string; caption: string; primary?: boolean; done?: boolean }

export interface PauseCardModel {
  title: string;
  /** Where the ride is going, on its sign. Null in Free Ride. */
  destination: { label: string; name: string } | null;
  /** Free Ride: "Free ride  ·  Jordaan". */
  subtitle: string;
  stats: string;
  actions: PauseAction[];
  /** On a phone, where the riding screen has only the pause button: what the corner buttons do elsewhere. */
  more?: PauseAction[];
  /** The version of the game, small, for a report. */
  build?: string;
  compact: boolean;
}

/** "11:33" or "1:02:05": a pause card is no stopwatch, so no milliseconds. */
export function formatPauseTime(seconds: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const two = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${two(m)}:${two(sec)}` : `${two(m)}:${two(sec)}`;
}

export type PauseTranslate = (key: 'ride.pauseSummary' | 'ride.pauseStats', vars: Record<string, string | number>) => string;

/** Time · distance always; the quiz tally only on a quiz ride that has asked something. */
export function pauseStatsText(
  t: PauseTranslate,
  ride: { timeS: number; km: number; correct: number; attempts: number; freeRide: boolean },
): string {
  const vars = { time: formatPauseTime(ride.timeS), km: formatRideDistance(ride.km, { routed: true }).replace(/ km$/, '') };
  return !ride.freeRide && ride.attempts > 0
    ? t('ride.pauseSummary', { ...vars, correct: ride.correct, attempts: ride.attempts })
    : t('ride.pauseStats', vars);
}
