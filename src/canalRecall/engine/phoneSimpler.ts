import { isPhoneScreen } from './fpsCamera.ts';

/**
 * What a phone leaves out because its picture is small. Phones draw one pixel a point: a phone's pixel covers about three
 * times as much as a desktop's, so a distance at which detail went unseen on a desktop is a third of that on a phone.
 * `houses` is on for phones (David, 2 Jan 2027, from pictures); tablets and computers keep all. `ground` waits: the
 * coarse level also drops park lamps, benches, play pieces and bollards beside the rider.
 * `?simpler=0` draws everything on a phone too, `?simpler=1` turns both on, `ground` or `houses` one (on any touch
 * screen); `?plainHouses=<m>` sweeps the distance.
 */
export type SimplerPart = 'ground' | 'houses';
const PARTS: readonly SimplerPart[] = ['ground', 'houses'], ON_PHONES: readonly SimplerPart[] = ['houses'];
/** World cells of ordinary houses whose nearest edge is past this are drawn as the plain far prisms: a 1 m window is under a pixel there. */
export const PLAIN_HOUSES_M = 600;

const here = (): string => (globalThis as { location?: { search?: string } }).location?.search ?? '';

export function simplerParts(search = here(), phone = isPhoneScreen()): ReadonlySet<SimplerPart> {
  const asked = /[?&]simpler=([^&]*)/.exec(search)?.[1];
  if (!asked) return new Set(phone ? ON_PHONES : []);
  if (asked === '0' || asked === 'off') return new Set();
  if (asked === '1' || asked === 'on') return new Set(PARTS);
  const names = decodeURIComponent(asked).split(',');
  return new Set(PARTS.filter(p => names.includes(p)));
}

/** See PLAIN_HOUSES_M; null: every cell of the resident tiles keeps its window pattern. `?plainHouses=<m>` sweeps it. */
export function plainHousesM(search = here(), phone = isPhoneScreen()): number | null {
  const m = /[?&]plainHouses=(\d+)/.exec(search);
  if (m) return Number(m[1]) > 0 ? Number(m[1]) : null;
  return simplerParts(search, phone).has('houses') ? PLAIN_HOUSES_M : null;
}
