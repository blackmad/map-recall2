/**
 * Named alleys as rideable ways (ride note 9f736f75, 2026-12-22, at the Zwartehandsteeg: "let me bike here").
 *
 * OpenStreetMap maps most of the old centre's steegjes and gangen as `highway=footway`, and the cycling graph takes a
 * footway only when OSM grants bikes on it (bikeAccess.ts), so the rider was stopped at alleys that stand open in the
 * game. Opening every named footway would add 6,455 ways (sidewalks with a street's name left out), most of them
 * housing-estate paths; opening the private ones would lead into closed courtyards. The rule is therefore narrow: a
 * street name ending in -steeg or -gang, open to the public, outdoors, and joined to the graph at both ends (dead-end
 * stubs are pruned by `admitRideableWays`). A bike ban does not keep an alley out, as it does not keep out the
 * pedestrian streets: the plaque says so instead. Private ways come in only by name, below.
 *
 * Chosen offline (scripts/routing/stage-alleys.ts) and appended after the streets by osm-loader.js, as the park paths
 * are. On by default; `?alleys=0` turns it off and then loads nothing.
 */
import type { LatLon } from './deadEnds.ts';

export interface AlleyWay {
  /** `alley_<osm way id>`, with `_<piece>` where the way is split at its junctions. */
  id: string;
  osm: string;
  name: string;
  path: LatLon[];
  /** OSM's cycling ban, or `private` for a private way let in by name; absent when cycling is not mentioned. */
  bicycle?: string;
}
export interface AlleysExtract { version: 1; generatedAt: string; source: string; ways: AlleyWay[] }

export const ALLEYS_EXTRACT = 'alleys-v1.json';
export const ALLEY_HIGHWAY = 'footway';

export function alleysEnabled(search: string): boolean {
  return !/[?&]alleys=(0|false|off)\b/i.test(search || '');
}

const ALLEY_NAME = /(steeg|gang)$/i;
/** Shorter ways are the mouths of closed gangen (3 to 5 m of a private court's entrance), not alleys to ride through (m). */
export const ALLEY_MIN_M = 15;
/** An alley ends on the pavement, and the road's line runs a pavement further: the end is carried on to it over at most this (m). */
export const ALLEY_MOUTH_M = 9;
const CLOSED = new Set(['no', 'private', 'customers', 'destination', 'permit', 'delivery']);

/** Private ways the rider asked for: the Zwartehandsteeg and the stretch of Blaeustraat it runs into, through to the Gravenstraat. */
export const ALLEYS_BY_NOTE: ReadonlyMap<string, string> = new Map([
  ['54732328', '9f736f75'], ['446663695', '9f736f75'], ['446663697', '9f736f75'],
]);

export function isAlleyCandidate(way: { id: string; tags: Readonly<Record<string, string | undefined>> }): boolean {
  const t = way.tags;
  if (t.highway !== 'footway' || !t.name) return false;
  if (t.tunnel || t.indoor === 'yes' || t.area === 'yes' || (t.level && t.level !== '0') || (t.covered && t.covered !== 'no')) return false;
  if (ALLEYS_BY_NOTE.has(way.id.replace(/\D/g, ''))) return true;
  return ALLEY_NAME.test(t.name) && !CLOSED.has(t.access || '') && !CLOSED.has(t.foot || '');
}

/** What the plaque says about cycling there (bikeAccess.ts bicycleRestrictionNotice). */
export function alleyBicycle(tags: Readonly<Record<string, string | undefined>>): string | undefined {
  if (CLOSED.has(tags.access || '')) return 'private';
  return tags.bicycle && ['no', 'dismount', 'private'].includes(tags.bicycle) ? tags.bicycle : undefined;
}

export interface AlleyLoaderWay {
  id: string;
  nodes: Array<{ lat: number; lon: number }>;
  tags: { name: string; highway: string; bicycle?: string; bicycleRestricted?: 'yes' };
  highway: string;
}

/** The loader's ways for an extract, in its order. */
export function alleyWays(extract: Pick<AlleysExtract, 'ways'> | null | undefined): AlleyLoaderWay[] {
  return (extract?.ways ?? []).filter(way => way.path?.length >= 2).map(way => ({
    id: `${way.id}:0`,
    nodes: way.path.map(([lat, lon]) => ({ lat, lon })),
    tags: { name: way.name, highway: ALLEY_HIGHWAY, ...(way.bicycle ? { bicycle: way.bicycle, bicycleRestricted: 'yes' as const } : {}) },
    highway: ALLEY_HIGHWAY,
  }));
}
