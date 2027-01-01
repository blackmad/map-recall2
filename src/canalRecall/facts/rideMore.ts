// The longer story behind a fact, for the "more" link on a ride's card.
//
// Few riders ask, so these texts are not in `ride-facts.<language>.json`: they
// have a file of their own per language, fetched the first time someone taps
// "more". `npm run build:ride-text` writes them, `test:facts-edit` checks them.

import { factKey } from './factRotation.ts';
import type { Fact, FactsFile } from './factTypes.ts';
import type { RideLanguage } from './rideText.ts';

export const rideMoreName = (language: RideLanguage): string => `ride-more.${language}.json`;

/** `factKey(feature id, fact)` -> the longer story, in the file's language. */
export interface RideMore { language: RideLanguage; more: Record<string, string> }

export function rideMore(file: FactsFile, language: RideLanguage): RideMore {
  const more: Record<string, string> = {};
  for (const feature of file.features) for (const fact of feature.facts) {
    const text = language === 'nl' ? fact.moreNl : fact.more;
    if (text) more[factKey(feature.id, fact)] = text;
  }
  return { language, more };
}

/** The longer story of one fact, '' when there is none or the file is not here yet. */
export function moreOfFact(file: RideMore | null | undefined, featureId: string, fact: Pick<Fact, 'text'>): string {
  return file?.more[factKey(featureId, fact)] ?? '';
}

/**
 * Fetches each language's file once, on the first ask. A failed fetch counts as
 * "nothing more" for that tap and is tried again on the next.
 */
export function rideMoreLoader(read: (name: string) => Promise<unknown>): (language: RideLanguage) => Promise<RideMore> {
  const files = new Map<RideLanguage, Promise<RideMore>>();
  return (language) => {
    const known = files.get(language);
    if (known) return known;
    const none: RideMore = { language, more: {} };
    const file = read(rideMoreName(language)).catch(() => null).then((value) => {
      if (value) return value as RideMore;
      files.delete(language);
      return none;
    });
    files.set(language, file);
    return file;
  };
}
