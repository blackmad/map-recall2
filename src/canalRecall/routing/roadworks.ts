// Streets that OSM tags highway=construction although they are there: dug up for a while, not still to be built.
//
// The extract skips highway=construction, and rightly: of the 138 named ones in the city (2026-12-22) nearly all are streets
// of a new district. The Linnaeusstraat went with them (52.3572 to 52.3623, 490 m): no street for routes, names, questions
// or shop fronts between the Tropenmuseum and the railway. No tag tells the two apart, so the streets to keep are listed,
// each read against the city's road survey (its carriageway lies under the line) and the news of the works.

type Tags = Readonly<Record<string, string | undefined>>;

export interface Roadworks {
  /** What the street says about cycling while the works last; absent: bikes pass (an open cycle path beside it). */
  bicycle?: 'dismount';
  why: string;
}

export const ROADWORKS: Readonly<Record<string, Roadworks>> = {
  Linnaeusstraat: { bicycle: 'dismount', why: 'signs tell cyclists to get off until the works end, late 2027 (nhnieuws.nl 363381, 2026-09-14)' },
  'J.H. van Heekweg': { why: 'the cycle path beside it is open' },
};

/** Classes that come back: the street and its cycle paths, not a footway or a bus lane. */
const KEPT = new Set(['primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'pedestrian', 'cycleway']);

/** The tags of a listed street under works as they were before it; any other way's tags unchanged. */
export function beforeRoadworks<T extends Tags>(tags: T): T {
  if (tags.highway !== 'construction' || !KEPT.has(tags.construction ?? '')) return tags;
  const works = ROADWORKS[tags.name ?? ''];
  if (!works) return tags;
  return { ...tags, highway: tags.construction, ...(works.bicycle ? { bicycle: works.bicycle } : {}) };
}
