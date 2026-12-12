// Hotels draw their own house front (batch 2, note fb253929: SWEETS, the hotel whose suites are Amsterdam's converted
// bridge-keeper houses, drew a glazed shopfront with shelves on the little house at Nassauplein). The `hotel` template
// (retailIndependents.ts INDIE_LOOKS.hotel) is a lit shop pui with a counter room behind glass; a hotel's ground floor is
// the building's own (an entrance, its windows), so 261 hotel rows drew a shop that is not there. Default on;
// `?hotelPlain=0` (HOTEL_PLAIN=0) off, byte-identical to before. With the flag a hotel row draws no template front: the
// house keeps its own ground storey. Read, not drawn: the hotel's name (the kit has no wall plaque or flag sign).
// Pure: Node build, tests, the browser and the mesh workers.
export const HOTEL_PLAIN_DEFAULT = true;
export function hotelPlainEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]hotelPlain=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? HOTEL_PLAIN_DEFAULT : v === '1';
}
let cached: boolean | undefined;
/** The flag for this page, worker (engine/workerPool.ts forwards it) or process; a test sets `__canalRecallHotelPlain`. */
export function hotelPlainOn(): boolean {
  const g = globalThis as { __canalRecallHotelPlain?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallHotelPlain === 'boolean') return g.__canalRecallHotelPlain;
  return (cached ??= hotelPlainEnabled(g.location?.search ?? null, g.process?.env?.HOTEL_PLAIN ?? null));
}
/** A template the flag leaves to the house's own ground storey. */
export const hotelPlainSkips = (template: string): boolean => template === 'hotel' && hotelPlainOn();
