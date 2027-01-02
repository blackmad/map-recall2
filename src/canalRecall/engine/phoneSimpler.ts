/**
 * What a phone can leave out because its picture is small (proposal of 2 Jan 2027, off until David has seen the pictures).
 * Phones draw one pixel a point: a phone's pixel covers about three times as much as a desktop's, so a distance at which
 * detail went unseen on a desktop is a third of that on a phone. `?simpler=1` turns both on, `?simpler=ground`
 * names one; `?plainHouses=<m>` sweeps the distance. The hand-made models have their own: `?landmarkFarFormM=150`.
 */
export type SimplerPart = 'ground' | 'houses';
const PARTS: readonly SimplerPart[] = ['ground', 'houses'];
/** World cells of ordinary houses whose nearest edge is past this are drawn as the plain far prisms: a 1 m window is under a pixel there. */
export const PLAIN_HOUSES_M = 600;

const here = (): string => (globalThis as { location?: { search?: string } }).location?.search ?? '';

export function simplerParts(search: string): ReadonlySet<SimplerPart> {
  const asked = /[?&]simpler=([^&]*)/.exec(search)?.[1];
  if (!asked || asked === '0' || asked === 'off') return new Set();
  if (asked === '1' || asked === 'on') return new Set(PARTS);
  const names = decodeURIComponent(asked).split(',');
  return new Set(PARTS.filter(p => names.includes(p)));
}

/** See PLAIN_HOUSES_M; null: every cell of the resident tiles keeps its window pattern. `?plainHouses=<m>` sweeps it. */
export function plainHousesM(search = here()): number | null {
  const m = /[?&]plainHouses=(\d+)/.exec(search);
  if (m) return Number(m[1]) > 0 ? Number(m[1]) : null;
  return simplerParts(search).has('houses') ? PLAIN_HOUSES_M : null;
}
