// The address a clicked building goes by: "Prinsengracht 263", or "Overtoom 10–18" for one with several doors.
//
// Built from the BAG register by `scripts/build-building-addresses.ts` into `building-addresses/12/x/y.json.gz`. The
// tiles are coarser than the fact tiles (z14) because the web host counts files; one is fetched only when a card asks.

export const ADDRESS_ZOOM = 12;

/** One tile: street name -> sixteen-digit pand number -> house number or range. */
export interface BuildingAddressTile {
  version: 1;
  streets: Record<string, Record<string, string>>;
}

/** One registered address in a building. */
export interface RegisteredAddress { street: string; number: number; letter?: string }

/** The one address to show for a building: the street most of its doors are on, and the numbers it has there. */
export function mainAddress(addresses: readonly RegisteredAddress[]): { street: string; numbers: string } | null {
  const byStreet = new Map<string, RegisteredAddress[]>();
  for (const address of addresses) {
    if (!address.street || !(address.number > 0)) continue;
    const list = byStreet.get(address.street);
    if (list) list.push(address); else byStreet.set(address.street, [address]);
  }
  const [main] = [...byStreet].sort((a, b) => b[1].length - a[1].length || (a[0] < b[0] ? -1 : 1));
  if (!main) return null;
  const [street, doors] = main;
  const numbers = doors.map(door => door.number), low = Math.min(...numbers), high = Math.max(...numbers);
  if (low !== high) return { street, numbers: `${low}–${high}` };
  const letters = new Set(doors.map(door => door.letter || ''));
  return { street, numbers: `${low}${letters.size === 1 ? [...letters][0] : ''}` };
}

/** Pand number -> its street and the address as written. */
export type AddressRows = Map<string, { street: string; text: string }>;

export function readAddressTile(tile: BuildingAddressTile | null, into: AddressRows): void {
  for (const [street, buildings] of Object.entries(tile?.streets ?? {})) {
    for (const [pand, numbers] of Object.entries(buildings)) into.set(pand, { street, text: `${street} ${numbers}` });
  }
}
