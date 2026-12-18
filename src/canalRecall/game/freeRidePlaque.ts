// What the Free Ride plaque names under the rider (feedback 2026-12-17: bcd21440 "why doesn't the game know what
// street I'm on right now?", and the blank "—" plaque in 56d184b2, 2203c245 and 76b10d46).
//
// The plaque printed the route question's road name, which is '' in two common places:
//  - a bridge deck between two differently named streets (Brug 69 over the Prinsengracht, between the Spiegelgracht
//    and the Nieuwe Spiegelstraat): the question treats it as transparent (bridgeStreetName.ts), so a quiz asks the
//    street beyond, but Free Ride asks nothing;
//  - an unnamed way: the separate cycle track beside a named carriageway (the Nassaukade track, the Haarlemmer
//    Houttuinen bridge track), a cycle path across a lock (Haarlemmersluis).
// Free Ride asks nothing, so it names the deck by its own (bridge) name, and an unnamed way by the named way it runs
// beside: the nearest named centreline within BESIDE_METRES whose line is within BESIDE_MAX_TURN of the unnamed way's
// (either direction), else by its kind ("Cycle path", "Path", "Footbridge"). With none of these, the last name is held for HOLD_METRES of riding, so a short unnamed connector at a
// junction does not flash "—". Quiz rides are unchanged (recallRules.routePlaqueName).

import { contactsAt, roadsNear, type RoadSpatialIndex } from '../routing/roadSurface';

/** How far beside a named way an unnamed track may run and still take its name (a Nassaukade-wide cross-section). */
export const BESIDE_METRES = 16;
/** Radians: an unnamed way more than this off the named way's line is not running beside it. */
export const BESIDE_MAX_TURN = Math.PI / 6;
/** Metres of riding a name is held for when nothing names the way under the rider. */
export const HOLD_METRES = 25;

export interface PlaqueNameInput {
  /** The route question's name at the rider (`_routeQuestionRoadName`): '' on a transparent deck or an unnamed way. */
  questionName: string;
  /** The way's own OSM name (`track.getRoadName`): the bridge's name on a deck, '' on an unnamed way. */
  rawName: string;
  /** The named way the unnamed one runs beside (`namedWayBeside`), asked only when needed. */
  besideName: () => string;
  /** Last resort for an unnamed way with no named way beside it: what kind of way it is ("Cycle path"). */
  wayKind?: () => string;
}

/** The name Free Ride prints, before any hold: the question's name, else the deck's own, else the way beside. */
export function freeRidePlaqueName(input: PlaqueNameInput): string {
  if (input.questionName) return input.questionName;
  if (input.rawName) return input.rawName;
  return input.besideName() || input.wayKind?.() || '';
}

/** The message key naming an unnamed way by its kind (a cycle bridge under the Haarlemmer Houttuinen, 76b10d46). */
export function unnamedWayKey(segment: { type?: string; walkBike?: boolean; walkKind?: string } | null | undefined): 'freeRide.wayCyclePath' | 'freeRide.wayFootbridge' | 'freeRide.wayPath' | null {
  if (!segment) return null;
  // A park link's own paths are paths (the Erasmuspark); its bridge and every other walk link are footbridges.
  if (segment.walkBike) return segment.walkKind === 'park' ? 'freeRide.wayPath' : 'freeRide.wayFootbridge';
  if (segment.type === 'cycleway') return 'freeRide.wayCyclePath';
  if (segment.type === 'footway' || segment.type === 'path' || segment.type === 'pedestrian') return 'freeRide.wayPath';
  return null;
}

const lineTurn = (a: number, b: number): number => {
  let d = Math.abs(a - b) % Math.PI;
  if (d > Math.PI / 2) d = Math.PI - d;
  return d;
};

/**
 * The name of the nearest named way within `besideMetres` of (x, y) that runs along the unnamed way under the
 * rider (its line within BESIDE_MAX_TURN of `lineAngle`, the unnamed way's own angle there). '' when none does.
 */
export function namedWayBeside(
  index: RoadSpatialIndex, x: number, y: number, lineAngle: number, pixelsPerMetre: number, besideMetres = BESIDE_METRES,
): string {
  const reach = besideMetres * pixelsPerMetre;
  const ring = Math.max(1, Math.ceil(reach / index.cellSize));
  let best = '', bestD = Infinity;
  for (const contact of contactsAt(roadsNear(index, x, y, ring), x, y)) {
    const name = index.segments[contact.segIdx]?.name;
    if (!name || contact.dist > reach || contact.dist >= bestD) continue;
    if (lineTurn(contact.angle, lineAngle) > BESIDE_MAX_TURN) continue;
    best = name; bestD = contact.dist;
  }
  return best;
}

/** Holds the last printed name over a short unnamed stretch (`HOLD_METRES` of riding from where it was last named). */
export class PlaqueNameHold {
  private name = '';
  private x = 0;
  private y = 0;
  constructor(private readonly holdUnits: number) {}
  update(name: string, x: number, y: number): string {
    if (name) { this.name = name; this.x = x; this.y = y; return name; }
    if (this.name && Math.hypot(x - this.x, y - this.y) <= this.holdUnits) return this.name;
    this.name = '';
    return '';
  }
}
