// The small private boats tied up along the canals (moored-boats.json): where each lies, how it points, its size, kind
// and colours, read off the city's 2026 aerial photograph by scripts/moored-boats/. No owners, names or numbers.
export const MOORED_BOATS_EXTRACT = 'moored-boats.json';
/** open: benches round a well. covered: a tarpaulin over the well. cabin: a cruiser with a cabin. dinghy: thwarts, square stern. */
export const BOAT_KINDS = ['open', 'covered', 'cabin', 'dinghy'] as const;
export type BoatKind = typeof BOAT_KINDS[number];
/** [lng, lat, bearing of the bows, length m, width m, kind, hull colour, cover or floor colour] */
export type BoatRow = [number, number, number, number, number, number, number, number];
export interface MooredBoatsExtract { version: number; source: string; attribution: string; hulls: string[]; fits: string[]; boats: BoatRow[] }
export interface MooredBoat { lng: number; lat: number; /** Turn about z of the bows, east 0. */ yaw: number; length: number; width: number; kind: BoatKind; hull: number; fit: number }

export function decodeBoats(ex: MooredBoatsExtract): MooredBoat[] {
  if (ex.version !== 1 || !Array.isArray(ex.boats) || !ex.hulls?.length || !ex.fits?.length) throw new Error('Invalid moored boats extract');
  return ex.boats.map(([lng, lat, bearing, length, width, kind, hull, fit]) => {
    if (!BOAT_KINDS[kind] || !ex.hulls[hull] || !ex.fits[fit]) throw new Error('Moored boat with an unknown kind or colour');
    return { lng, lat, yaw: (90 - bearing) * Math.PI / 180, length, width, kind: BOAT_KINDS[kind], hull, fit };
  });
}
