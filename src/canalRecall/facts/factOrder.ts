// Which story a place tells first.
//
// Every story carries a grade from 1 to 3, given when it was written. Five
// stories of one church can all be a 3, and then the kind of story decided: the
// Westerkerk opened with a yearly concert on Rembrandt's birthday (David,
// 27 Dec 2026: "far from the most interesting fact about it, to show first").
// So the stories of one place are also compared with each other, best first,
// and a street's stories with the line that explains its name.
//
// `scripts/rank-facts.ts` makes the reading sheets and takes the orders in.

import { factKey } from './factRotation.ts';
import type { Fact, FactInterest, FactsFile } from './factTypes.ts';

/** The name's own line in an order. */
export const NAME_LINE = 'N';

export interface FactOrder {
  cityId: string;
  rankedAt: string;
  model: string;
  /** Feature id -> its stories, best first: the hash part of `factKey`, and `N` for the name's line. */
  places: Record<string, string[]>;
}

export const orderKey = (featureId: string, fact: Pick<Fact, 'text'>): string => factKey(featureId, fact).slice(featureId.length + 1);

/**
 * Put each place's stories in their order. The grades are dealt out again so
 * that the best story holds the highest: cards open by themselves on the grade.
 * A story the order does not know keeps its grade and comes last.
 */
export function applyFactOrder(file: FactsFile, order: FactOrder): FactsFile {
  if (file.cityId !== order.cityId) throw new Error(`order for ${order.cityId} applied to ${file.cityId}`);
  return {
    ...file,
    features: file.features.map((feature) => {
      const keys = order.places[feature.id];
      const facts = feature.facts.map(({ rank: _rank, beforeName: _beforeName, ...fact }): Fact => fact);
      if (!keys) return { ...feature, facts };
      const place = new Map(keys.map((key, index) => [key, index]));
      const name = place.get(NAME_LINE);
      const known = facts.filter((fact) => place.has(orderKey(feature.id, fact)))
        .sort((a, b) => place.get(orderKey(feature.id, a))! - place.get(orderKey(feature.id, b))!);
      const grades = known.map((fact) => fact.interest ?? 2).sort((a, b) => b - a) as FactInterest[];
      const ranked = known.map((fact, index): Fact => ({
        ...fact, interest: grades[index], rank: index + 1,
        ...(name !== undefined && place.get(orderKey(feature.id, fact))! < name ? { beforeName: true } : {}),
      }));
      return { ...feature, facts: [...ranked, ...facts.filter((fact) => !place.has(orderKey(feature.id, fact)))] };
    }),
  };
}
