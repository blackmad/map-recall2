// The painted arrow on the road before a crossing (street following on a phone): which way the bike goes next. Nothing on
// screen said that it rides straight on unless a turn is pressed (David, 27 Dec 2026).
//
// The way is not worked out a second time here: the street-following controller itself (streetFollow.ts) is run ahead of
// the bike, with nothing pressed, until it is past the crossing. So the arrow cannot promise another street than the one the
// bike takes. Where the street ends on a cross street the bike waits for a choice, and the arrow points both ways.
//
// World px throughout (PIXELS_PER_METER = 3). Never a name: the street ahead may be the question.

import { alignmentSpeedScale, normalizeAngle } from './touchControls.ts';
import {
  CORNER_FRACTION, initialStreetFollowState, stepStreetFollow, STRAIGHT_TOLERANCE, STREET_TURN_RATE, turnAhead,
  type FollowContact, type FollowProbe, type StreetFollowState,
} from './streetFollow.ts';

/** `?roadArrow=0`: no arrow, as before. */
export function roadArrowOn(search: string = typeof location === 'undefined' ? '' : location.search): boolean {
  return new URLSearchParams(search).get('roadArrow') !== '0';
}

export type ArrowPoint = Readonly<{ x: number; y: number }>;
export type RoadArrowPlan = Readonly<{
  /** One way on, or two where the street ends and the bike will wait for a choice. */
  paths: readonly (readonly ArrowPoint[])[];
  /** The crossing the arrow lies before. */
  crossing: ArrowPoint;
  /** Distance along the ride from the bike to the crossing. */
  distance: number;
}>;

/** px: a crossing further off than this gets its arrow later (45 m). */
export const ARROW_SIGHT = 135;
/** px: a pressed turn is looked for this far (70 m), so that a press ahead of time shows where it will be taken. */
export const ARROW_TURN_SIGHT = 210;
/** px of road before the crossing that the arrow covers, and past it (16 m and 8 m). */
export const ARROW_BEFORE = 48;
export const ARROW_PAST = 24;
/** px kept free before the bike's front wheel when the arrow appears; after that it is paint, and ridden over. */
export const ARROW_CLEAR = 10;
/** px: this near a cross street's centreline the bike is on the crossing. */
const ON_CROSSING = 7;
/** A side street opens at least this far off the heading; less is the street itself bending. */
const SIDE_TURN = (40 * Math.PI) / 180;
const STEP_SECONDS = 0.05;
const MAX_STEPS = 150;
/** px/s: slower than this the bike stands. */
const STANDS = 4;
/** px a stopping bike may roll on past the far end of a straight arrow and still be stopping for that crossing. */
const ROLL = 30;

export type ArrowRider = Readonly<{ x: number; y: number; heading: number; speed: number; maxSpeed: number }>;

/**
 * The bike's own way of getting up to speed and down again, as car.js and constants.js have it (CAR_ACCEL, CAR_BRAKE_FORCE and CAR_DRAG with
 * their PLAYER_CAR factors): it brakes hard, but with a turn queued it only lets the wind slow it down.
 */
export function bikeSpeed(speed: number, wanted: number, brake: number, dt: number): number {
  const drag = 0.0024 * speed * speed;
  if (brake > 0) return Math.max(0, speed - (412 * brake + drag) * dt);
  if (wanted <= 0) return Math.max(0, speed - (6.5 * speed + drag) * dt);
  return speed < wanted ? Math.min(wanted, speed + 168 * dt) : Math.max(wanted, speed - drag * dt);
}

/** Off every way's paving: the road guard holds the bike there (carRoadGuard.ts). */
export const offRoad = (contacts: readonly FollowContact[]): boolean => contacts.every(contact => contact.dist > contact.width);

/** What the road guard leaves of a step off the paving: back on the edge of the way it is least far from. */
export function keptOnRoad(contacts: readonly FollowContact[], x: number, y: number): ArrowPoint {
  if (!contacts.length || !offRoad(contacts)) return { x, y };
  const way = contacts.reduce((best, contact) => (contact.dist - contact.width < best.dist - best.width ? contact : best));
  if (way.x == null || way.y == null) return { x, y };
  const back = (way.dist - way.width) / way.dist;
  return { x: x + (way.x - x) * back, y: y + (way.y - y) * back };
}

type Run = { points: ArrowPoint[]; crossing: number | null; turned: boolean; waits: boolean };

/** The nearest way out to either side that is a street of its own; null in the middle of a block. */
function opensAside(contacts: readonly FollowContact[], heading: number): boolean {
  let segIdx: number | undefined, name = '', nearest = Infinity;
  for (const contact of contacts) if (contact.dist < nearest) { nearest = contact.dist; segIdx = contact.segIdx; name = contact.name ?? ''; }
  for (const side of [-1, 1]) {
    const way = turnAhead(contacts, heading, side, segIdx, name);
    if (way && way.dist <= ON_CROSSING && Math.abs(way.turn) >= SIDE_TURN) return true;
  }
  return false;
}

/** Ride on from here with nothing (more) pressed. */
function rideOn(rider: ArrowRider, start: StreetFollowState, probe: FollowProbe): Run {
  let state: StreetFollowState = { ...start, parked: false, backHeld: -1, uTurnPending: false, spentSide: 0 };
  let { x, y, heading } = rider;
  let speed = Math.max(Math.abs(rider.speed), rider.maxSpeed * CORNER_FRACTION);
  const points: ArrowPoint[] = [{ x, y }];
  // Round the corner already: that corner is the crossing.
  let turned = start.turning != null, crossing: number | null = turned ? 0 : null, travelled = 0, end = Infinity, stopping = false, chooses = false, atEdge = false;
  // On a crossing already: that one is behind the rider's decision, unless a turn is still to come on it.
  let contacts = probe(x, y), leaving = opensAside(contacts, heading);
  for (let i = 0; i < MAX_STEPS && (travelled < end || stopping); i++) {
    const wasTurning = state.turning != null;
    const step = stepStreetFollow(state, { left: false, right: false, back: false }, { heading, speed, contacts, dt: STEP_SECONDS });
    state = step.state;
    const { targetHeading, speedFraction, awaitingChoice, brake } = step.command;
    // It rolls to its stop as the bike does: a short gap between two ways reads as "waiting" for a moment and is ridden over.
    stopping = awaitingChoice || (speedFraction === 0 && targetHeading == null);
    // Held at the edge of the paving while stopping for a choice, it stands there.
    const held: boolean = chooses && atEdge;
    stopping ||= held;
    chooses = stopping && (chooses || awaitingChoice);
    if (stopping && (speed < STANDS || held)) {
      // Stopped for a choice within a stop's roll of the cross street: that street is the crossing.
      const waits = chooses && !turned;
      return { points, crossing: waits && (crossing == null || travelled - end > ROLL) ? points.length - 1 : crossing, turned, waits };
    }
    if (!wasTurning && state.turning != null && Math.abs(normalizeAngle(state.turning - heading)) >= SIDE_TURN) {
      turned = true;
      crossing = points.length - 1;
      end = Infinity;
    }
    const align = targetHeading == null ? 1 : alignmentSpeedScale(targetHeading - heading);
    speed = bikeSpeed(speed, rider.maxSpeed * speedFraction * align, brake, STEP_SECONDS);
    if (targetHeading != null) {
      const turn = normalizeAngle(targetHeading - heading), limit = STREET_TURN_RATE * STEP_SECONDS;
      heading = normalizeAngle(heading + Math.max(-limit, Math.min(limit, turn)));
    }
    const move = speed * STEP_SECONDS;
    x += Math.cos(heading) * move; y += Math.sin(heading) * move; travelled += move;
    contacts = probe(x, y);
    atEdge = offRoad(contacts);
    if (atEdge) { ({ x, y } = keptOnRoad(contacts, x, y)); contacts = probe(x, y); }
    points.push({ x, y });
    const aside = opensAside(contacts, heading);
    if (leaving && !aside) leaving = false;
    else if (!leaving && aside && crossing == null) { crossing = points.length - 1; if (!state.queuedTurn) end = travelled + ARROW_PAST; }
    if (turned && state.turning == null && end === Infinity) end = travelled + ARROW_PAST;
    if (travelled > (state.queuedTurn || turned ? ARROW_TURN_SIGHT : ARROW_SIGHT) + ARROW_PAST) break;
  }
  return { points, crossing, turned, waits: false };
}

function lengths(points: readonly ArrowPoint[]): number[] {
  const out = [0];
  for (let i = 1; i < points.length; i++) out.push(out[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  return out;
}

/** The part of a line between two distances along it. */
export function sliceLine(points: readonly ArrowPoint[], from: number, to: number): ArrowPoint[] {
  const at = lengths(points), total = at[at.length - 1];
  const place = (d: number): ArrowPoint => {
    let i = 1;
    while (i < at.length - 1 && at[i] < d) i++;
    const span = at[i] - at[i - 1] || 1, t = (d - at[i - 1]) / span;
    return { x: points[i - 1].x + (points[i].x - points[i - 1].x) * t, y: points[i - 1].y + (points[i].y - points[i - 1].y) * t };
  };
  const a = Math.max(0, Math.min(total, from)), b = Math.max(a, Math.min(total, to));
  return [place(a), ...points.filter((_, i) => at[i] > a && at[i] < b), place(b)];
}

/** The same line as `count` points an equal distance apart, so that two arrows can be blended point by point. */
export function evenLine(points: readonly ArrowPoint[], count: number): ArrowPoint[] {
  const at = lengths(points), total = at[at.length - 1], out: ArrowPoint[] = [];
  let i = 1;
  for (let k = 0; k < count; k++) {
    const d = total * k / (count - 1);
    while (i < at.length - 1 && at[i] < d) i++;
    const t = (d - at[i - 1]) / (at[i] - at[i - 1] || 1);
    out.push({ x: points[i - 1].x + (points[i].x - points[i - 1].x) * t, y: points[i - 1].y + (points[i].y - points[i - 1].y) * t });
  }
  return out;
}

/** The arrow before the next crossing, or null in the middle of a block, at a dead end and off the streets. */
export function planRoadArrow(rider: ArrowRider, follow: StreetFollowState | null, probe: FollowProbe): RoadArrowPlan | null {
  const state = follow ?? initialStreetFollowState();
  const main = rideOn(rider, state, probe);
  let runs = [main];
  if (main.waits) {
    // The street ends here. Ride on from the stop with each side pressed.
    const to = main.points.slice(0, main.crossing! + 1), stop = to[to.length - 1], before = to[Math.max(0, to.length - 2)];
    const heading = to.length > 1 ? Math.atan2(stop.y - before.y, stop.x - before.x) : rider.heading;
    runs = [-1, 1].map(side => {
      const run = rideOn({ ...rider, ...stop, heading, speed: 0 }, { ...initialStreetFollowState(), queuedTurn: side }, probe);
      return { ...run, points: [...to, ...run.points.slice(1)], crossing: to.length - 1 };
    }).filter(run => run.turned);
    if (!runs.length) return null;
  }
  const { crossing } = runs[0];
  if (crossing == null) return null;
  const at = lengths(runs[0].points)[crossing];
  if (at > (main.turned ? ARROW_TURN_SIGHT : ARROW_SIGHT)) return null;
  const paths = runs.map(run => {
    const along = lengths(run.points), total = along[along.length - 1];
    return sliceLine(run.points, Math.max(ARROW_CLEAR, at - ARROW_BEFORE), total);
  }).filter(path => lengths(path)[path.length - 1] > ARROW_CLEAR);
  return paths.length ? { paths, crossing: runs[0].points[crossing], distance: at } : null;
}

/** Straight on, for the reader of a plan: the arrow's last stretch runs within the "straight on" of street following. */
export function goesStraight(path: readonly ArrowPoint[]): boolean {
  const n = path.length, first = Math.atan2(path[1].y - path[0].y, path[1].x - path[0].x), last = Math.atan2(path[n - 1].y - path[n - 2].y, path[n - 1].x - path[n - 2].x);
  return Math.abs(normalizeAngle(last - first)) <= STRAIGHT_TOLERANCE;
}

/** Points in a drawn arrow, and how long it takes to bend to another street. */
export const ARROW_POINTS = 26;
export const ARROW_BEND_SECONDS = 0.22;
export const ARROW_FADE_SECONDS = 0.25;
const REPLAN_SECONDS = 0.3;
/** px: a plan whose crossing lies this near the last one's is about the same crossing. */
const SAME_CROSSING = 30;
/** px from the crossing where the bike is on it: only a press changes the arrow there. */
const ON_IT = 28;
/** px beside the arrow's end that still counts as having ridden it. */
const BESIDE = 40;

export type RoadArrowView = Readonly<{
  paths: readonly (readonly ArrowPoint[])[];
  opacity: number;
  /** Counts up whenever the shape changed, so that the mesh is built again only then. */
  version: number;
}>;

/** What is on the road now: plans a few times a second, bends from the old way to the new, and fades in at a new crossing. */
export class RoadArrow {
  private plan: RoadArrowPlan | null = null;
  private lines: ArrowPoint[][] = [];
  private from: ArrowPoint[][] = [];
  private bend = 1;
  private opacity = 0;
  private wait = 0;
  private side = 0;
  private turning = false;
  private version = 0;
  private shown: ArrowPoint[][] = [];

  step(rider: ArrowRider, follow: StreetFollowState | null, probe: FollowProbe, dt: number): RoadArrowView | null {
    this.wait -= dt;
    const side = follow?.queuedTurn ?? 0;
    if (this.plan && this.lines.some(line => riddenOver(line, rider))) { this.clear(); }
    const turning = follow?.turning != null, corner = turning && !this.turning;
    this.turning = turning;
    if (this.wait <= 0 || side !== this.side || corner) {
      // On the crossing, and on its way round the corner, the bike follows the arrow that is there; a press at the last
      // moment can still take it elsewhere, which shows as it begins to turn.
      const { plan } = this, pressed = corner || (side !== this.side && side !== 0);
      const onIt = !!plan && Math.hypot(plan.crossing.x - rider.x, plan.crossing.y - rider.y) < ON_IT;
      if (!plan || corner || (!turning && (!onIt || pressed))) this.take(planRoadArrow(rider, follow, probe));
      this.wait = REPLAN_SECONDS; this.side = side;
    }
    if (!this.plan) return null;
    this.opacity = Math.min(1, this.opacity + dt / ARROW_FADE_SECONDS);
    if (this.bend < 1) {
      this.bend = Math.min(1, this.bend + dt / ARROW_BEND_SECONDS);
      const t = this.bend * this.bend * (3 - 2 * this.bend);
      this.shown = this.lines.map((line, k) => {
        const old = this.from[Math.min(k, this.from.length - 1)];
        return line.map((p, i) => ({ x: old[i].x + (p.x - old[i].x) * t, y: old[i].y + (p.y - old[i].y) * t }));
      });
      this.version++;
    }
    return { paths: this.shown, opacity: this.opacity, version: this.version };
  }

  private take(plan: RoadArrowPlan | null): void {
    const old = this.plan;
    const same = !!plan && !!old && Math.hypot(plan.crossing.x - old.crossing.x, plan.crossing.y - old.crossing.y) < SAME_CROSSING;
    if (same && sameWay(plan!, old!)) return; // it is paint: it lies still while the bike comes nearer
    this.plan = plan;
    if (!plan) return;
    this.lines = plan.paths.map(path => evenLine(path, ARROW_POINTS));
    this.from = this.shown;
    this.bend = same ? 0 : 1;
    if (!same) { this.shown = this.lines; this.version++; }
    if (!same) this.opacity = 0;
  }

  /** Off the road, e.g. while a turn-round is under way. */
  clear(): void { this.plan = null; this.lines = []; this.opacity = 0; this.wait = 0; }
}

function sameWay(a: RoadArrowPlan, b: RoadArrowPlan): boolean {
  return a.paths.length === b.paths.length && a.paths.every((path, i) => {
    const p = path[path.length - 1], q = b.paths[i][b.paths[i].length - 1];
    return Math.hypot(p.x - q.x, p.y - q.y) < 15;
  });
}

/** The bike is past the arrow's far end, over it or a little beside it (it may cut a wide corner). */
function riddenOver(line: readonly ArrowPoint[], rider: ArrowRider): boolean {
  const end = line[line.length - 1], before = line[line.length - 3], length = Math.hypot(end.x - before.x, end.y - before.y) || 1;
  const ux = (end.x - before.x) / length, uy = (end.y - before.y) / length, dx = rider.x - end.x, dy = rider.y - end.y;
  return dx * ux + dy * uy > -ARROW_CLEAR && Math.abs(dy * ux - dx * uy) < BESIDE && Math.cos(rider.heading) * ux + Math.sin(rider.heading) * uy > 0.5;
}
