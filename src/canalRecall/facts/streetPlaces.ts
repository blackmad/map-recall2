// A square or a park is often a street name too: the Dam, the Leidseplein, the
// Vondelpark. The ride only opens the street's card for it, and that card is
// known by the street's id, so the stories filed under the square were never
// told (90 places, 2026-12-27). Here the square says which card it is on.

import { routeCardId, type RouteKnowledgeIndex } from '../game/routeKnowledge.ts';
import type { FactsFile } from './factTypes.ts';

const PLACES: ReadonlySet<string> = new Set(['squares', 'parks']);

/** Give each square and park the id of the street card with its name, unless that card has stories of its own. */
export function joinPlacesToStreets(file: FactsFile, index: RouteKnowledgeIndex, normalise: (name: string) => string): FactsFile {
  const taken = new Set(file.features.map((feature) => feature.id));
  return {
    ...file,
    features: file.features.map((feature) => {
      if (!PLACES.has(feature.collection)) return feature;
      const key = normalise(feature.name), entry = index.get(`street:${key}`);
      if (!entry) return feature;
      const card = routeCardId(entry, 'street', key);
      if (taken.has(card)) return feature;
      taken.add(card);
      return { ...feature, alsoFor: [...new Set([...(feature.alsoFor ?? []), card])] };
    }),
  };
}
