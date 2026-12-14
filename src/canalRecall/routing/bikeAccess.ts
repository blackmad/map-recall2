/**
 * Which OSM highways belong in Amsterdam street-mode routing.
 *
 * Street mode presents as cycling but historically reused a car-only highway
 * list. That dropped every `highway=pedestrian` / `cycleway` corridor the
 * basemap still draws — Zeedijk, Nieuwendijk, and most of the separated cycle
 * network — so the router refused streets a bike can legally use.
 *
 * Pedestrian streets that OSM marks `bicycle=no` / `dismount` are still
 * *playable* here: the game teaches the corridor, and the extract stores
 * `bicycleRestricted` so we can later tell the player bikes are banned in
 * real life. Sidewalks stay out unless OSM explicitly tags bicycle access —
 * pulling in every `footway` would double the graph with kerb-parallel clones.
 */

/** Car-oriented highways the extract has always treated as drivable. */
export const CAR_ROUTING_HIGHWAYS = new Set([
  'motorway', 'trunk', 'primary', 'secondary', 'tertiary',
  'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link',
  'residential', 'living_street', 'unclassified', 'service', 'busway',
]);

/**
 * Roads closed to bikes by law: Dutch motorways and the trunk autowegen.
 * Street mode is cycling, and the IJ-tunnel (trunk) routed a ride under the IJ
 * and into its portal building (user report 2026-09-28). The Piet Hein and
 * Spaarndammer tunnels, the A10 and the Coen Tunnel are the same case.
 * Where a trunk road has a parallel named cycle track (IJburglaan, Gooiseweg),
 * the track is a separate way and stays.
 */
export const MOTOR_ONLY_HIGHWAYS = new Set(['motorway', 'motorway_link', 'trunk', 'trunk_link']);

export function isMotorOnlyHighway(highway: string | undefined | null): boolean {
  return MOTOR_ONLY_HIGHWAYS.has(highway || '');
}

const BICYCLE_ALLOWED = new Set(['yes', 'designated', 'permissive', 'official']);
const BICYCLE_DENIED = new Set(['no', 'dismount', 'private', 'customers']);

/** OSM tags a bike ban / dismount on this way. */
export function isBicycleRestricted(
  tags: Readonly<Record<string, string | undefined>>,
): boolean {
  return BICYCLE_DENIED.has(tags.bicycle || '') || tags.bicycleRestricted === 'yes';
}

/**
 * Short HUD copy for a playable corridor that forbids bikes in real life.
 * Never includes the street name — the plaque must not answer a quiz.
 */
export function bicycleRestrictionNotice(
  tags: Readonly<Record<string, string | undefined>>,
): string | null {
  if (!isBicycleRestricted(tags)) return null;
  const bicycle = tags.bicycle || '';
  if (bicycle === 'dismount') return 'Walk bikes in real life';
  if (bicycle === 'private' || bicycle === 'customers') return 'Private — no public cycling';
  return 'No cycling in real life';
}

/**
 * True when this way should be a centreline in the playable cycling graph.
 *
 * Car highways stay in (including `bicycle=use_sidepath` roads — the parallel
 * cycleway is added separately when present). Pedestrian streets are included
 * even when bikes are denied in real life (see `isBicycleRestricted`). Untagged
 * footways/paths are not.
 */
export function isBikeRoutingHighway(tags: Readonly<Record<string, string | undefined>>): boolean {
  const highway = tags.highway;
  if (!highway || isMotorOnlyHighway(highway)) return false;
  if (CAR_ROUTING_HIGHWAYS.has(highway)) return true;

  const bicycle = tags.bicycle || '';
  if (highway === 'cycleway') return !BICYCLE_DENIED.has(bicycle);
  // Playable even when bicycle=no — restriction is recorded separately.
  if (highway === 'pedestrian') return true;
  if (highway === 'path' || highway === 'footway') return BICYCLE_ALLOWED.has(bicycle);
  return false;
}

/**
 * The rideable footway/path allowlist (lane D2, #322, 2026-11-09).
 *
 * A footway or path enters the cycling graph only when OSM says bikes may use
 * it: `highway=footway|path` with `bicycle=yes|designated|permissive|official`.
 * Everything else stays out, by name:
 *  - `highway=steps` (51 dead ends meet steps; the bike does not ride stairs),
 *  - footways and paths with no bicycle tag or a denied one (kerb-parallel
 *    sidewalks would double the graph and lead the rider onto pavements),
 *  - `area=yes` (a plaza outline is not a centreline),
 *  - `access=no|private` without a bicycle permission that overrides it is
 *    already excluded by the bicycle value above,
 *  - `indoor=yes` and `level` other than 0 (station concourses, decks).
 * `track`, `bridleway` and `corridor` stay out: the measurement found too few
 * of them at dead ends to justify a new class.
 *
 * The extract pipeline used to *mean* this (`refresh-city-extract.sh` had
 * `w/highway=footway/bicycle=yes,...`), but osmium has no AND in one
 * expression, so that filter matched no way at all: only footways that were
 * also `bridge=yes` ever reached the routing graph (8 footways, 5 paths).
 */
export const RIDEABLE_PATH_HIGHWAYS: ReadonlySet<string> = new Set(['footway', 'path']);

export function isRideablePathAdmission(tags: Readonly<Record<string, string | undefined>>): boolean {
  if (!RIDEABLE_PATH_HIGHWAYS.has(tags.highway || '')) return false;
  if (!BICYCLE_ALLOWED.has(tags.bicycle || '')) return false;
  if (tags.area === 'yes' || tags.indoor === 'yes') return false;
  if (tags.level && tags.level !== '0') return false;
  return true;
}

type NamedRoutingFeature = {
  name?: string;
  highway?: string;
  path?: Array<[number, number]>;
  paths?: Array<Array<[number, number]>>;
};

/**
 * Names that are mostly motor road: the IJ-tunnel's approach ramps are tagged
 * `primary`, so dropping trunk alone leaves 200 m dead-end stubs still called
 * "IJ-tunnel" that lead into the portal and still get asked about. A name
 * whose length is mostly motorway/trunk goes as a whole.
 */
export function motorOnlyNames(features: readonly NamedRoutingFeature[], share = 0.5): Set<string> {
  const motor = new Map<string, number>(), total = new Map<string, number>();
  for (const feature of features) {
    if (!feature.name) continue;
    let length = 0;
    for (const path of feature.paths ?? (feature.path ? [feature.path] : [])) {
      for (let i = 1; i < path.length; i++) {
        const dLat = path[i][0] - path[i - 1][0];
        const dLon = (path[i][1] - path[i - 1][1]) * Math.cos(path[i][0] * Math.PI / 180);
        length += Math.hypot(dLat, dLon);
      }
    }
    total.set(feature.name, (total.get(feature.name) ?? 0) + length);
    if (isMotorOnlyHighway(feature.highway)) motor.set(feature.name, (motor.get(feature.name) ?? 0) + length);
  }
  const names = new Set<string>();
  for (const [name, length] of motor) if (length > share * (total.get(name) ?? 0)) names.add(name);
  return names;
}

/**
 * Park footways (lane street-leftovers-20261211, feedback 8ad71fbf "I should
 * be able to bike into the park"). Vondelpark's side paths are untagged
 * `highway=footway`, so the allowlist above keeps them out and the rider
 * stops at the park edge. Inside a `leisure=park` polygon there are no
 * kerb-parallel sidewalk clones to fear, so a footway or path there is
 * admitted unless cycling is forbidden on it:
 *  - by tag: `bicycle=no|dismount|private|customers|use_sidepath`,
 *    `access=no|private|customers|permit|forestry|foot|…` without a bicycle
 *    permission, or `foot=designated` with no bicycle tag (Dutch mappers tag
 *    a G7 voetpad sign that way);
 *  - by sign: `traffic_sign` carrying NL:G7 (voetpad), NL:G9 (ruiterpad),
 *    NL:C1 (closed to all vehicles) or NL:C15 (closed to bikes), in any of
 *    the spellings the extract has (`NL:G07`, `NL:G7-ZB,OB`, `NL:G07zb`).
 * Sidewalks and crossings (`footway=sidewalk|crossing|traffic_island`), areas,
 * indoor and off-ground ways stay out. Whether a way is inside a park is the
 * caller's measurement (rideablePaths.ts, the `park` option).
 */
const PARK_PATH_HIGHWAYS: ReadonlySet<string> = new Set(['footway', 'path']);
const PARK_ACCESS_DENIED = new Set(['no', 'private', 'customers', 'permit', 'forestry', 'foot', 'agricultural', 'delivery', 'emergency']);
/**
 * Bikes are playable on `bicycle=dismount` park paths (just like `highway=pedestrian`
 * with `bicycle=dismount`, flagged by `isBicycleRestricted` as "Walk bikes in real life"):
 * feedback 02297507 (Houthavenpark, w525922634 / w985506748 `surface=paving_stones`).
 * Hard bans (`no`, `private`, `customers`, `use_sidepath`) and Dutch no-cycling signs stay out.
 */
const PARK_BICYCLE_DENIED = new Set(['no', 'private', 'customers', 'use_sidepath']);
const PARK_FOOTWAY_EXCLUDED = new Set(['sidewalk', 'crossing', 'traffic_island']);
/** Dutch signs that forbid a bike: G7 voetpad, G9 ruiterpad, C1 gesloten voor alle voertuigen, C15 gesloten voor fietsen. */
export const NO_CYCLING_SIGN = /\bNL:(?:G0?7|G0?9|C0?1|C15)(?![0-9])/i;

export function isParkPathCandidate(tags: Readonly<Record<string, string | undefined>>): boolean {
  if (!PARK_PATH_HIGHWAYS.has(tags.highway || '')) return false;
  const bicycle = tags.bicycle || '';
  if (PARK_BICYCLE_DENIED.has(bicycle)) return false;
  if (PARK_ACCESS_DENIED.has(tags.access || '') && !BICYCLE_ALLOWED.has(bicycle)) return false;
  if (tags.foot === 'designated' && !bicycle) return false;
  if (tags.traffic_sign && NO_CYCLING_SIGN.test(tags.traffic_sign)) return false;
  if (PARK_FOOTWAY_EXCLUDED.has(tags.footway || '')) return false;
  if (tags.area === 'yes' || tags.indoor === 'yes') return false;
  if (tags.level && tags.level !== '0') return false;
  return true;
}
