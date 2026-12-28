// The trivia and street-name texts as the ride fetches them.
//
// `facts.json` and `street-name-origins.json` are the record: both languages,
// and for every sentence its source quote, article version and who checked it.
// The ride reads none of that, and on a phone the two were 8 MB to parse. So it
// gets its own files, one per language, with only what a card can show.
// `npm run build:ride-text` writes them; `test:facts-edit` fails when they are old.

import type { StreetNameOrigin } from '../game/routeKnowledge.ts';
import type { Fact, FactsFile } from './factTypes.ts';

export const RIDE_LANGUAGES = ['en', 'nl'] as const;
export type RideLanguage = (typeof RIDE_LANGUAGES)[number];

export const rideFactsName = (language: RideLanguage): string => `ride-facts.${language}.json`;
export const rideNamesName = (language: RideLanguage): string => `ride-names.${language}.json`;

/** One name: kind, name, why it is called that, and the same as one line for under the street sign (streetStory.ts). */
type RideName = [kind: StreetNameOrigin['kind'], name: string, text: string, line?: string];
export interface RideNames { language: RideLanguage; names: RideName[] }

/** The facts without their paper trail. The English sentence stays in the Dutch file: it is what a told fact is remembered by. */
export function rideFacts(file: FactsFile, language: RideLanguage): Pick<FactsFile, 'cityId' | 'features'> {
  const dutch = language === 'nl';
  return {
    cityId: file.cityId,
    features: file.features.filter((feature) => feature.facts.length).map(({ id, opening, openingNl, alsoFor, facts }) => {
      const articles = new Set<string>();
      return {
        id,
        ...(opening === undefined ? {} : { opening }),
        ...(dutch && openingNl ? { openingNl } : {}),
        ...(alsoFor ? { alsoFor } : {}),
        facts: facts.map(({ text, textNl, kind, interest, namesake, rank, beforeName, sourceUrl }) => {
          // A building finds its facts by their article (articleFacts.ts); once per place is enough.
          const newArticle = !!sourceUrl && !articles.has(sourceUrl);
          if (newArticle) articles.add(sourceUrl);
          return { text, ...(dutch && textNl ? { textNl } : {}), kind, ...(interest === undefined ? {} : { interest }), ...(namesake ? { namesake } : {}), ...(rank ? { rank } : {}), ...(beforeName ? { beforeName } : {}), ...(newArticle ? { sourceUrl } : {}) } as Fact;
        }),
      };
    }) as FactsFile['features'],
  };
}

/** Every name with an English origin, as before; the Dutch file has the register's own sentence where there is one. */
export function rideNames(origins: readonly StreetNameOrigin[], language: RideLanguage): RideNames {
  return {
    language,
    names: origins.filter((origin) => origin.en)
      .map((origin): RideName => {
        const line = language === 'nl' ? origin.lineNl : origin.line;
        const text = language === 'nl' && origin.nl ? origin.nl : origin.en;
        return line ? [origin.kind, origin.name, text, line] : [origin.kind, origin.name, text];
      }),
  };
}

/** The names as `buildRouteKnowledgeIndex` takes them. */
export function originsOfRideNames(file: RideNames | null | undefined): StreetNameOrigin[] {
  const dutch = file?.language === 'nl';
  return (file?.names ?? []).map(([kind, name, text, line]) => ({
    kind, name, en: text, ...(dutch ? { nl: text } : {}), ...(line ? { [dutch ? 'lineNl' : 'line']: line } : {}),
  }));
}
