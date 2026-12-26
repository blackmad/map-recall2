import type { ShopAperture } from './types.ts';

/** How far a published opening may lie from the model's glass (m): rounding, not a rebuilt wall. */
export const OPENING_SLACK_M = 0.02;

const apart = (a: ShopAperture, b: ShopAperture) => Math.max(
  Math.hypot(...a.base.map((v, i) => v - b.base[i])), Math.abs(a.widthM - b.widthM), Math.abs(a.sillM - b.sillM), Math.abs(a.crownM - b.crownM));

/**
 * Models whose published shop openings are not the ones their glass has now. An opening is found again by its place, not
 * its id: the id holds a rounded distance along the wall and changes with a millimetre.
 */
export function staleOpenings(published: Record<string, ShopAperture[]>, now: Record<string, ShopAperture[]>): Array<{ id: string; why: string }> {
  const out: Array<{ id: string; why: string }> = [];
  for (const id of [...new Set([...Object.keys(published), ...Object.keys(now)])].sort()) {
    const was = published[id] ?? [], is = now[id] ?? [];
    const lost = was.filter(a => !is.some(b => apart(a, b) <= OPENING_SLACK_M && a.pand === b.pand)).length;
    const fresh = is.filter(b => !was.some(a => apart(a, b) <= OPENING_SLACK_M && a.pand === b.pand)).length;
    if (lost || fresh) out.push({ id, why: `${was.length} published, ${is.length} in the model; ${lost} without glass, ${fresh} not published` });
  }
  return out;
}
