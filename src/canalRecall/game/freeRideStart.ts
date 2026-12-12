// Where a Free Ride starts (2026-12-12). The rider's own position when the
// browser already shares it and it is inside the city; otherwise the next
// place in a short rotation of well-known spots in different parts of the
// centre, so consecutive rides do not open on the same square.
//
// Location is only read when permission is already granted: Free Ride never
// shows a location prompt (the "Here" route pattern is the one that asks).

import type { GeocodeViewbox } from './cities.ts';
import { gpsOriginPoi, pointInGeocodeViewbox, type GpsFix } from './gpsOrigin.ts';

/** Curated ids (cities.ts) Free Ride rotates through, spread over the centre:
 *  the IJ front, the Jordaan edge, the museum quarter, the old east side,
 *  the eastern docks and the Munt. Ids missing from a city are skipped. */
export const FREE_RIDE_START_ROTATION: readonly string[] = [
  'central', 'westerkerk', 'rijksmuseum', 'rembrandt', 'maritime', 'mint',
];

export const FREE_RIDE_START_KEY = 'canalRecall.freeRideStart.v1';

interface StartPoi { id: string; name: string; lat: number; lng: number }
interface KeyValueStore { getItem(key: string): string | null; setItem(key: string, value: string): void }

/** The rotation as it applies to this city's places; the places themselves when none of the ids is present. */
export function freeRideRotation<T extends StartPoi>(pois: readonly T[], ids: readonly string[] = FREE_RIDE_START_ROTATION): T[] {
  const listed = ids.map(id => pois.find(poi => poi.id === id)).filter((poi): poi is T => !!poi);
  return listed.length ? listed : [...pois];
}

/** The next rotation start, advancing the stored position. Null when there are no places. */
export function nextFreeRideStart<T extends StartPoi>(pois: readonly T[], store: KeyValueStore | null): T | null {
  const rotation = freeRideRotation(pois);
  if (!rotation.length) return null;
  let index = 0;
  try { index = Number.parseInt(store?.getItem(FREE_RIDE_START_KEY) ?? '0', 10) || 0; } catch { /* storage unavailable */ }
  const start = rotation[((index % rotation.length) + rotation.length) % rotation.length];
  try { store?.setItem(FREE_RIDE_START_KEY, String((index + 1) % rotation.length)); } catch { /* storage unavailable */ }
  return start;
}

/** A GPS fix as a Free Ride start, or null when it is not usable or not inside the city. */
export function freeRideGpsStart(fix: GpsFix | null, viewbox: GeocodeViewbox | undefined): ReturnType<typeof gpsOriginPoi> | null {
  if (!fix || !Number.isFinite(fix.lat) || !Number.isFinite(fix.lng)) return null;
  if (viewbox && !pointInGeocodeViewbox(fix.lat, fix.lng, viewbox)) return null;
  return gpsOriginPoi(fix);
}
