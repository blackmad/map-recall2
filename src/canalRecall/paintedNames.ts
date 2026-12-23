/**
 * Who stands behind a shopfront that shows no name. A pand with only a painted bay kind (paintedShops.ts) was given a
 * template front with an empty board: 391 of them, a red restaurant without a name beside Srikandi among them (David
 * 2026-12-23, note 60684081: "why no name"). That one was Srikandi itself, whose map point lies just inside the house next
 * door to its address. So: name it where a business is known in the building, take the shop away where the business is
 * drawn next door or the building is no shop at all, and leave the rest. Applied by scripts/retail-ground/settle-trades.ts.
 */
import { signWord, templateForTags, type RetailTemplate } from './retailTemplates.ts';

export type Business = { name: string; tags: Readonly<Record<string, string>> };
export type FrontAt = {
  /** The painted bay kind's stand-in template (paintedShops.ts PAINTED_TEMPLATE). */ template: string;
  /** Named map businesses whose point lies in the building. */ inside: readonly Business[];
  /** The fresh listing at the building's own address, if any. */ listed: { template: RetailTemplate; word: string } | null;
  /** The register knows a shop, café or other workplace at street level here. */ registered: boolean;
  /** Is this name on a board within reach already? */ lettered: (name: string) => boolean;
};
export type FrontVerdict = { do: 'name'; template: string; name: string; from: 'map' | 'listing' | 'venue' } | { do: 'remove'; why: 'drawn next door' | 'no shop' | 'nothing known' } | { do: 'leave'; why: 'drawn next door' | 'nothing known' };

const VENUE = /^(theatre|cinema|arts_centre|nightclub|music_venue|casino|social_club|events_venue)$/, SHUT = /^(place_of_worship|community_centre|luggage_locker|atm|bicycle_parking|school|kindergarten|social_facility|parking|charging_station|vending_machine|toilets|post_box)$/;

export function paintedFront(f: FrontAt): FrontVerdict {
  let nextDoor = false, shut = false;
  for (const b of f.inside) {
    const t = templateForTags(b.tags as Record<string, string>);
    if (t && signWord(b.name)) { if (f.lettered(b.name)) nextDoor = true; else return { do: 'name', template: t, name: b.name, from: 'map' }; }
    if (SHUT.test(b.tags.amenity ?? '') || b.tags.building === 'church') shut = true;
  }
  if (nextDoor && !f.registered) return { do: 'remove', why: 'drawn next door' };
  if (f.listed) return { do: 'name', template: f.listed.template, name: f.listed.word, from: 'listing' };
  const v = f.inside.find(b => (VENUE.test(b.tags.amenity ?? '') || b.tags.tourism === 'museum' || b.tags.tourism === 'gallery') && signWord(b.name) && !f.lettered(b.name));
  if (v) return { do: 'name', template: v.tags.tourism ? 'gallery' : f.template, name: v.name, from: 'venue' };
  if (nextDoor) return { do: 'leave', why: 'drawn next door' };
  if (shut) return { do: 'remove', why: 'no shop' };
  // A front read off a street photo (groundShop) is there, whoever has it; an old map entry with nothing behind it is not.
  return f.template !== 'famGoods' && !f.registered && !f.inside.length ? { do: 'remove', why: 'nothing known' } : { do: 'leave', why: 'nothing known' };
}
