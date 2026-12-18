/**
 * Foot-only bridges as walk-the-bike links (lane r24-b, 2026-11-29; David's
 * ruling on #405 question 3: "yes, allow foot-only bridges").
 *
 * Amsterdam street mode is cycling. A footbridge that OSM keeps from bikes
 * (`highway=footway|path` + `bridge=*`, no bicycle permission) is a stop for
 * the cycling graph (bikeAccess.ts `isRideablePathAdmission`): the rider at
 * the Kleine Jan Wilsbrug "got stuck, couldn't drive past here" (feedback
 * bdbf1bf2). In real life you get off and walk the bike over. The game does the
 * same: the bridge (and the short foot approach that joins it to the network)
 * becomes a slow link, at walking pace, with a "walk your bike" notice.
 *
 * Scope is bridges only, chosen offline by `walkBridgeLinks.ts` and shipped as
 * a small versioned extract (`walk-bridges-v1.json`). Ordinary footpaths stay
 * closed. The links carry no name: they are never a street to name in the
 * quiz, never novelty, and the route planner pays `WALK_LINK_COST_SCALE`
 * times their length (the time a walk costs a cyclist).
 *
 * This module is the runtime half (osm-loader.js, game.js, the HUD), exported
 * through the road-surface bundle. `?walkBridges=0` turns it all off.
 */

export type LatLon = [number, number];

/** One walk link: the footbridge(s) plus the foot approaches to the cycling graph, as lines. */
export interface WalkBridgeLink {
  /** `walk_<osm way id of the first bridge>`. */
  id: string;
  /**
   * 'join': links two places on the cycling graph (saves `detourMetres`); 'island': the only flat way onto a foot-only
   * island; 'park': a footbridge into a park whose paths all ban bikes, walked round (paths after the first are park paths).
   */
  kind: 'join' | 'island' | 'park';
  /** The link climbs steps (a stepped bridge, or a short flight at a deck's end): the bike is carried. */
  carry?: boolean;
  /** OSM way ids of the bridges in the link. */
  bridges: string[];
  /** OSM way ids of the foot approaches (and island paths) in the link. */
  approaches: string[];
  /** The bridge's OSM name, for the report and the regression pins only. Never loaded as a way name. */
  bridgeName: string;
  lengthMetres: number;
  /** Cycling-graph distance between the two contacts minus the link's length; null when not connected within the search. */
  detourMetres: number | null;
  /** Ride distance between the two contacts on the cycling graph (null: not within the search). */
  rideMetres: number | null;
  paths: LatLon[][];
}

export interface WalkBridgeExtract {
  version: 1;
  generatedAt: string;
  source: string;
  links: WalkBridgeLink[];
}

/** The published extract, relative to the city's extract path. */
export const WALK_BRIDGES_EXTRACT = 'walk-bridges-v1.json';
export const WALK_BRIDGES_FLAG = 'walkBridges';

/** On unless `?walkBridges=0|false|off`. */
export function walkBridgesEnabled(search: string): boolean {
  const match = new RegExp(`[?&]${WALK_BRIDGES_FLAG}=([^&#]*)`).exec(search || '');
  if (!match) return true;
  return !['0', 'false', 'off'].includes(match[1].toLowerCase());
}

/**
 * Route cost multiplier for a walk link. Riding in Amsterdam is ~15 km/h and
 * walking a bike ~5 km/h, so a metre walked costs the planner three metres
 * ridden. The planner may still choose a footbridge when the ride round is
 * more than three times longer.
 */
export const WALK_LINK_COST_SCALE = 3;

/**
 * Route cost multiplier where walking the bike is more than a level footbridge (David, 2026-12-17): carrying it up
 * steps (a stepped bridge such as the Trapjesbrug) and walking it along a park's `bicycle=no` paths (the Erasmuspark
 * behind the Desideriusbrug). A planner takes such a link only where riding round is more than six times longer, so
 * they stay short connectors and dead-end visits, never a main route.
 */
export const CARRY_LINK_COST_SCALE = 6;

/** What a walk link's way is: a level footbridge, steps to carry over, or a park path that bans bikes. */
export type WalkKind = 'bridge' | 'carry' | 'park';

/** The `walkBike` tag value the loader gives each kind ('yes' stays the footbridge, as published since #405 q3). */
const WALK_TAG: Record<WalkKind, string> = { bridge: 'yes', carry: 'carry', park: 'park' };

/** The walk kind of a way's tags or a segment's `walkBike` value; null when it is not a walk link. */
export function walkKindOf(value: string | boolean | undefined | null): WalkKind | null {
  if (value === 'yes' || value === true) return 'bridge';
  if (value === 'carry') return 'carry';
  if (value === 'park') return 'park';
  return null;
}

/** The route cost multiplier of a walk-link segment (road-network.js routingSegmentsOf): 1 for every other way. */
export function walkLinkCostScale(segment: Readonly<{ walkBike?: boolean; walkKind?: WalkKind }>): number {
  if (!segment.walkBike) return 1;
  return segment.walkKind === 'carry' || segment.walkKind === 'park' ? CARRY_LINK_COST_SCALE : WALK_LINK_COST_SCALE;
}

/**
 * Walking pace as a fraction of the bike's top speed. The HUD's own scale
 * (hud.js tripText note) puts the toy bike's top speed at about 62 km/h, so
 * 5 km/h is 0.08 of it. Measured in the check-canal-car harness: at 0.08
 * the Kleine Jan Wilsbrug (22 m) takes about 3 s to walk; faster than 0.12
 * reads as riding, not walking.
 */
export const WALK_SPEED_FRACTION = 0.08;

export function walkSpeedCap(maxSpeed: number): number {
  return Math.max(0, maxSpeed) * WALK_SPEED_FRACTION;
}

/** Tags the loader gives a walk link's ways: no name, a footway, the walk flag. */
export const WALK_LINK_HIGHWAY = 'footway';

export interface WalkLinkWay {
  id: string;
  nodes: Array<{ lat: number; lon: number }>;
  tags: { name: string; highway: string; walkBike: string };
  highway: string;
}

/**
 * The kind of a link's path: the first path (the approach and the bridge) is a footbridge, or steps to carry when the
 * link climbs; a park link's further paths are the park's bicycle=no paths. Island loops are footbridge-kind, as before.
 */
export function walkPathKind(link: Pick<WalkBridgeLink, 'kind' | 'carry'>, pathIndex: number): WalkKind {
  if (pathIndex > 0 && link.kind === 'park') return 'park';
  return pathIndex === 0 && link.carry ? 'carry' : 'bridge';
}

/** The ways osm-loader.js appends for the extract's links. */
export function walkLinkWays(extract: Pick<WalkBridgeExtract, 'links'> | null | undefined): WalkLinkWay[] {
  const ways: WalkLinkWay[] = [];
  for (const link of extract?.links ?? []) {
    link.paths.forEach((path, index) => {
      if (!path || path.length < 2) return;
      ways.push({
        id: `${link.id}:${index}`,
        nodes: path.map(([lat, lon]) => ({ lat, lon })),
        tags: { name: '', highway: WALK_LINK_HIGHWAY, walkBike: WALK_TAG[walkPathKind(link, index)] },
        highway: WALK_LINK_HIGHWAY,
      });
    });
  }
  return ways;
}

/** The HUD line while on a walk link. Never names the bridge (the quiz may ask it). */
export const WALK_BIKE_NOTICE = 'Footbridge: walk your bike';

/** The i18n key of the plaque note on a walk link of this kind (en/nl `ride.walkBike*`). */
export function walkNoticeKey(kind: WalkKind | null | undefined): 'ride.walkBike' | 'ride.carryBike' | 'ride.walkBikePark' {
  if (kind === 'carry') return 'ride.carryBike';
  if (kind === 'park') return 'ride.walkBikePark';
  return 'ride.walkBike';
}

/**
 * The cap to apply this frame, with hysteresis so a junction where the walk
 * link meets a cycleway does not flicker: on once the nearest corridor is a
 * walk link, off only after `releaseFrames` frames on something else.
 */
export interface WalkState { on: boolean; offFrames: number }

export function initialWalkState(): WalkState { return { on: false, offFrames: 0 }; }

export function updateWalkState(state: WalkState, onWalkLink: boolean, releaseFrames = 6): boolean {
  if (onWalkLink) { state.on = true; state.offFrames = 0; return true; }
  if (state.on && ++state.offFrames < releaseFrames) return true;
  state.on = false;
  state.offFrames = 0;
  return false;
}

/** Clamp a vehicle to walking pace (forward and back), keeping its heading. Returns true when it slowed it. */
export function capToWalkingPace(vehicle: { speed: number; vx: number; vy: number }, cap: number): boolean {
  if (Math.abs(vehicle.speed) <= cap) return false;
  const scale = cap / Math.abs(vehicle.speed);
  vehicle.speed = Math.sign(vehicle.speed) * cap;
  vehicle.vx *= scale;
  vehicle.vy *= scale;
  return true;
}

/**
 * Whether the bike stands on a walk link: inside a walk link's corridor and
 * inside no ordinary corridor. Where the footbridge meets a cycleway the bike
 * rides on until it has left the cycleway, so the cap starts at the landing.
 */
export function walkLinkUnderfoot(
  contacts: ReadonlyArray<Readonly<{ segIdx: number; dist: number; width: number }>>,
  segments: ReadonlyArray<Readonly<{ walkBike?: boolean }> | undefined>,
): boolean {
  let walk = false;
  for (const contact of contacts) {
    if (contact.dist > contact.width) continue;
    if (segments[contact.segIdx]?.walkBike) walk = true;
    else return false;
  }
  return walk;
}
