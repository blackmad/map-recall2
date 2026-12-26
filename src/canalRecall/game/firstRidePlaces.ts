// Where a new rider's first ride may go. David, 2026-12-26, on a picture whose ride went to the war and genocide
// institute: "it's depressing". The places keep their cards, questions and models and every later ride can go there;
// only the game's own pick for a first ride leaves them out. A place the rider chooses is never refused.

import type { RoutePoi } from './surprisePick';

/** Wikidata classes: war memorial, cemetery. (Plain "memorial" would also take out Sarphati's and Queen Emma's.) */
const SAD_CLASSES = new Set(['Q575759', 'Q39614']);
/** Places about war, slavery, murder or death that Wikidata files under something neutral, such as "museum". */
const SAD_PLACES = new Set([
  'Q474823', // NIOD Institute for War, Holocaust, and Genocide Studies
  'Q26822174', // National Holocaust Museum
  'Q828307', // Dutch Resistance Museum
  'Q583569', // Decembermoorden
  'Q920580', // De Schreeuw, where Theo van Gogh was murdered
  'Q2577520', // Monument Indië-Nederland, the colonial wars
  'Q2554437', // Nationaal monument Slavernijverleden
  'Q27139393', // Levensboom
  'Q17146713', // Torture Museum
  'Q2383603', // Funerary museum
  'Q68103938', // Living by Numbers, the AIDS monument
]);
/** For places with no Wikidata entry, in both languages. */
const SAD_NAMES = /holocaust|genocid|auschwitz|slaver|slavernij|verzet|resistance|begraafplaats|cemetery|crematori|torture|martel|spanjemonument|no pasaran|oorlog|\bwar\b|slachtoffer|fusill|gefusilleerd/i;

export type NamedPlace = Pick<RoutePoi, 'name'> & { wikidata?: string; wikidataInstanceOf?: readonly string[] };

export function isSadPlace(place: NamedPlace): boolean {
  return (!!place.wikidata && SAD_PLACES.has(place.wikidata))
    || (place.wikidataInstanceOf ?? []).some(kind => SAD_CLASSES.has(kind))
    || SAD_NAMES.test(place.name);
}

/** The places the game itself may pick from: all of them, or on a first ride all but the sad ones. */
export function placesForRide<T extends NamedPlace>(pois: readonly T[], firstRide: boolean): readonly T[] {
  if (!firstRide) return pois;
  const cheerful = pois.filter(poi => !isSadPlace(poi));
  return cheerful.length >= 2 ? cheerful : pois;
}
