// Where the world view first looks. The ground cells, city shells and house chunks nearest the camera are asked for
// first, and a start's own used to be asked for only once the street graph stood (8-10 s in): until then the workers
// built the city centre nobody was looking at (measured 2026-12-22, scripts/perf/load-lab).

/** The view's centre when no ride is known: Rembrandtplein. */
export const DEFAULT_CENTRE: readonly [lng: number, lat: number] = [4.9041, 52.3676];

/** Whether the camera still stands where it was made, no ride known yet. */
export function isDefaultCentre(lng: number, lat: number): boolean {
  return Math.abs(lng - DEFAULT_CENTRE[0]) < 1e-9 && Math.abs(lat - DEFAULT_CENTRE[1]) < 1e-9;
}

/** Amsterdam's extract, generously: a start outside it (another city, a broken link) keeps the default. */
const inExtract = (lng: number, lat: number) => lng > 4.7 && lng < 5.1 && lat > 52.25 && lat < 52.45;

/** A chosen start the view may head for before its streets are read, or null when it is not one. */
export function headingCentre(lat: unknown, lng: unknown): [lng: number, lat: number] | null {
  return typeof lat === 'number' && typeof lng === 'number' && inExtract(lng, lat) ? [lng, lat] : null;
}

/** The start of a share link (`#race=centre,start,finish`, game-route.js _checkShareLink), or null. */
export function linkedStart(hash: string | null | undefined): [lng: number, lat: number] | null {
  if (!hash?.startsWith('#race=')) return null;
  const parts = hash.slice(6).split(',').map(Number);
  return parts.length === 6 && parts.every(Number.isFinite) ? headingCentre(parts[2], parts[3]) : null;
}
