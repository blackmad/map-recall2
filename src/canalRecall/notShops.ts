/**
 * Businesses that have no shopfront. A holiday flat or a guest house on the map was given a hotel's glazed lobby on an
 * ordinary house (Rembrandt workshop apartment, Bloemgracht 1: 17 m of lobby on a blank gable, beside note a9bb728f), and
 * a student club a brown café's front on a house with tall windows (note f823b322). Their houses are houses.
 * (A hotel alone in its building draws the house already, hotelFront.ts; this is for the ones beside a shop.)
 * Applied to the shop-templates extract by scripts/retail-ground/build-board-names.ts.
 */

/** OSM tourism values that are somebody's home or let flat, not a hotel with a front of its own. */
const HOMES = /^(apartment|guest_house|chalet|holiday_home)$/;
/** Single buildings read off a street photo as having no shopfront. */
export const NOT_SHOPS: Readonly<Record<string, string>> = {
  'NL.IMBAG.Pand.0363100012169866': 'f823b322: Pylades, a student club at the Leidsegracht (panorama 2024): dark brick with tall sash windows, no shopfront, no sign',
  'NL.IMBAG.Pand.0363100012178217': 'an office called Equals, Raamgracht 4-6 (panorama 2020): a canal house with sash windows down to the foot and closed doors, no shopfront',
  'NL.IMBAG.Pand.0363100012167974': 'offices, Herengracht 498-500 (street photos 2021 to 2025): two canal palaces with sash windows and closed doors; the consulate of Chile has an office in it, and Hanro is in the next building on the Vijzelstraat, where it is listed too',
  'NL.IMBAG.Pand.0363100012164970': 'an office, Sarphatistraat 370 (panorama 2021): a barracks with round-headed windows, no shopfront',
  'NL.IMBAG.Pand.0363100012171254': 'the offices of a housing association, Sarphatistraat 410 (panorama 2022): two brick pavilions with windows, no shopfront',
  'NL.IMBAG.Pand.0363100012132809': 'Hagedoornplein 2, the hotel BUNK in the former Stephanuskerk: the register gives the whole building as lodging, 2,740 m2; the front is a church front, the restaurant is inside',
  'NL.IMBAG.Pand.0363100012088135': 'James Wattstraat 56-58, the Chasse Hotel in the former Christus Koningkerk: the register gives lodging and a meeting hall; the front is a church front with its doors, no shop window',
  // Offices and institutions in hand-made buildings (David approved dropping them with the plan of 2026-12-25; each front looked at).
  'NL.IMBAG.Pand.0363100012171636': 'Trippenhuis, the Royal Academy of Arts and Sciences (panorama 2025-01): a palace front with tall windows, no shopfront',
  'NL.IMBAG.Pand.0363100012171155': 'Droogbak, law firm Clifford Chance (panorama 2024-12): striped stone piers and raised office windows, no shopfront',
  'NL.IMBAG.Pand.0363100012171540': 'Amstel 344, McKinsey (panorama 2024-12): an office lobby behind a colonnade, no shop',
  'NL.IMBAG.Pand.0363100012119240': 'De Ateliers, an artists\' institute (panorama 2024-09): high windows over a blank stone foot, no shopfront',
  'NL.IMBAG.Pand.0363100012176013': 'Herengracht 141-147, an office (panorama 2024-12): sash windows and a stone entrance, no shopfront',
  'NL.IMBAG.Pand.0363100012163469': 'the Sacramentskerk, listed as the restaurant Cometa: a closed brick church behind trees, a panelled church door up five steps (panoramas 2025-09-15), no window at street level, no sign',
  'NL.IMBAG.Pand.0363100012152421': 'Van Baerlestraat 77, listed as Terra Incognita: a dwelling house with two sash windows over a half-sunk basement and a pair of front doors (panorama 2025-07-30), no shopfront, no sign',
  'NL.IMBAG.Pand.0363100012117480': 'Javastraat 157, listed as Schaafsma: a dwelling house with one half-frosted window and a pair of front doors (panorama 2023-01-02), no shopfront, no sign',
  'NL.IMBAG.Pand.0363100012157240': 'Willemsparkweg 142, listed as dental practice Bergman: a black-painted dwelling house with raised windows and a front door under a white pediment (panorama), no shopfront, no sign',
  'NL.IMBAG.Pand.0363100012152325': "Willemsparkweg 205, the Neighbour's Magnolia hotel: a black-painted dwelling house with raised windows and a carved front door up a few steps (panorama), no lobby window, no shopfront",
  'NL.IMBAG.Pand.0363100012166095': 'Ceintuurbaan 243, listed as Sukha Yoga: a dwelling house with two sash windows and an arched pair of front doors (panorama 2025-07-14), no shopfront, no sign',
  'NL.IMBAG.Pand.0363100012236106': 'Van Baerlestraat 144-146, notary office Ploeg: a town house with raised windows and front doors (panorama 2025-07-30), no shopfront, no sign',
};
export const isHomeStay = (tags: Readonly<Record<string, string>> | undefined): boolean => !!tags && HOMES.test(tags.tourism ?? '') && !tags.shop && !tags.amenity;

type Row = [number, number, number, string?, ...unknown[]];
type Unit = [number, number, number, number, number, string?, ...unknown[]];
export type ShopRows = { buildings: Record<string, Row>; units?: Record<string, Unit[]>; names?: Record<string, string>; quiet?: string[]; fsqUnits?: Record<string, number[]>; spans?: Record<string, unknown> };

/**
 * Takes the rows and units `gone` names out of the extract, which it changes, and lists the pands. A pand left with no shop
 * joins `quiet`, so nothing fills it with a neutral front; one left with a single unit draws its row again.
 */
export function dropShops(ext: ShopRows, gone: (pand: string, word: string, lng: number, lat: number, unit: boolean) => boolean): string[] {
  const out: string[] = [];
  for (const [pand, units] of Object.entries(ext.units ?? {})) {
    // The Foursquare units are listed by index, so a pand with some keeps its list.
    if (ext.fsqUnits?.[pand]?.length) continue;
    const keep = units.filter(u => !gone(pand, u[5] ?? '', (u[1] + u[3]) / 2, (u[2] + u[4]) / 2, true));
    if (keep.length === units.length) continue;
    out.push(pand);
    if (keep.length > 1) ext.units![pand] = keep; else delete ext.units![pand];
  }
  for (const [pand, row] of Object.entries(ext.buildings)) {
    if (ext.units?.[pand] || ext.spans?.[pand] || !gone(pand, ext.names?.[pand] ?? row[3] ?? '', row[1], row[2], false)) continue;
    delete ext.buildings[pand]; delete ext.names?.[pand];
    ext.quiet = [...new Set([...(ext.quiet ?? []), pand])]; if (!out.includes(pand)) out.push(pand);
  }
  return out;
}
