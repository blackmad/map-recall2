// Which vessels are drawn, and where (pure but for the clock). The game sails one vessel; what the rider sees is one
// that lies at the pier before they board, turns out with them on it, and stays at the quay when they ride off. Before
// 2026-12-22 a 33 m ferry appeared round the rider on boarding and was gone on the frame it docked.
import type { FerryHandoverState } from './handover';
import { RAMP_END, vesselTurn } from './deck';
import type { Point, Terminal, VesselKind } from './network';

export interface VesselPose extends Point { angle: number }

/** A vessel left at a quay: where it was when the rider got off, and where its way carries it. */
export interface BerthedVessel extends VesselPose { kind: VesselKind; toX: number; toY: number; tauS: number; atS: number }
/** A vessel lying ready at a pier. */
export interface WaitingVessel { terminal: Terminal; berth: VesselPose }

export interface VesselRider extends VesselPose {
  ferryOrigin?: Terminal | null;
  ferryVessel?: VesselKind;
  ferryHandover?: FerryHandoverState | null;
  ferryBerthed?: BerthedVessel | null;
  ferryWaiting?: WaitingVessel[];
}

/** A pier this near the rider gets its waiting vessel (px, 200 m: less than any crossing, so none lies where the rider will dock). */
export const WAIT_APPEAR = 600;
/** A cyclist's waiting vessels, and the one they left, stay until this far off (px, 300 m); a sailor's until WAIT_APPEAR. */
export const WAIT_SIGHT = 900;
/** At most this many lie ready at once (Centraal has three piers). */
export const WAIT_MAX = 3;
/** Two hulls' middles are never nearer than this (px, 30 m). */
export const HULL_ROOM = 90;
/** The rider boards the vessel that is lying there when it is this near (px, 50 m). */
export const WAIT_REACH = 150;
/** The most a docking vessel still slides on towards the quay (px, 25 m; it docks up to 20 m short of the stop). */
export const COAST_MAX = 75;
/** Seconds of way a docking vessel has left. */
const COAST_S = 0.45;

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Leave the vessel where it docked, to slide on along its heading as far as its bow (`halfLength` ahead) stays afloat,
 * and not so far that the ramp passes the place where the rider comes `ashore`: they would have to double back.
 */
export function berthVessel(
  vessel: VesselPose, kind: VesselKind, speed: number, halfLength: number, nowS: number,
  isWater?: (x: number, y: number) => boolean, ashore?: Point,
): BerthedVessel {
  const hx = Math.cos(vessel.angle), hy = Math.sin(vessel.angle);
  const room = ashore ? (ashore.x - vessel.x) * hx + (ashore.y - vessel.y) * hy - RAMP_END - 9 : Infinity;
  const want = isWater ? Math.min(COAST_MAX, room, Math.max(0, speed) * COAST_S) : 0;
  let run = 0;
  while (run + 3 <= want && isWater!(vessel.x + hx * (halfLength + run + 3), vessel.y + hy * (halfLength + run + 3))) run += 3;
  return { x: vessel.x, y: vessel.y, angle: vessel.angle, kind, toX: vessel.x + hx * run, toY: vessel.y + hy * run, tauS: run && speed > 0 ? run / speed : 0, atS: nowS };
}

export function berthedPose(b: BerthedVessel, nowS: number): VesselPose {
  const k = b.tauS > 0 ? 1 - Math.exp(-Math.max(0, nowS - b.atS) / b.tauS) : 1;
  return { x: b.x + (b.toX - b.x) * k, y: b.y + (b.toY - b.y) * k, angle: b.angle };
}

const kindOf = (t: Terminal): VesselKind => t.kind ?? 'ferry';

/**
 * Keep up which vessels lie ready near the rider: one at each pier in sight, unless a hull lies there already. `berthOf`
 * probes the water, so it is asked once per pier; null means the water there is not known yet, and it is asked again.
 * Aboard, those in sight stay and none is added.
 */
export function updateWaitingVessels(rider: VesselRider, terminals: readonly Terminal[], berthOf: (t: Terminal) => VesselPose | null): void {
  if (rider.ferryBerthed && dist(rider.ferryBerthed, rider) > WAIT_SIGHT) rider.ferryBerthed = null;
  const reach = rider.ferryOrigin ? WAIT_APPEAR : WAIT_SIGHT;
  const waiting = (rider.ferryWaiting ||= []);
  for (let i = waiting.length - 1; i >= 0; i--) if (dist(waiting[i].berth, rider) > reach) waiting.splice(i, 1);
  if (rider.ferryOrigin || waiting.length >= WAIT_MAX) return;
  const left = rider.ferryBerthed;
  const near = terminals.filter(t => dist(t, rider) < WAIT_APPEAR && !waiting.some(w => w.terminal === t));
  if (!near.length) return;
  near.sort((a, b) => dist(a, rider) - dist(b, rider));
  for (const terminal of near) {
    if (waiting.length >= WAIT_MAX) return;
    if (kindOf(terminal) === 'boat' && (left?.kind === 'boat' || waiting.some(w => kindOf(w.terminal) === 'boat'))) continue;
    const berth = berthOf(terminal);
    if (!berth || left && dist({ x: left.toX, y: left.toY }, berth) < HULL_ROOM || waiting.some(w => dist(w.berth, berth) < HULL_ROOM)) continue;
    waiting.push({ terminal, berth });
  }
}

/** The vessel of `kind` lying nearest to `at`, if one is within WAIT_REACH. */
export function vesselAtHand(rider: VesselRider, kind: VesselKind, at: Point): WaitingVessel | null {
  let best: WaitingVessel | null = null, bestD = WAIT_REACH;
  for (const w of rider.ferryWaiting ?? []) if (kindOf(w.terminal) === kind && dist(w.berth, at) <= bestD) { best = w; bestD = dist(w.berth, at); }
  return best;
}

export interface ShownVessels {
  /** The vessel that carries the rider, or is being boarded: it eases from where it lay to where it sails from. */
  carrying: (VesselPose & { kind: VesselKind }) | null;
  /** The ones lying at the quays. */
  lying: (VesselPose & { kind: VesselKind })[];
}

/** The vessels to draw this frame. */
export function shownVessels(rider: VesselRider, nowS: number): ShownVessels {
  const lying = (rider.ferryWaiting ?? []).map(w => ({ ...w.berth, kind: kindOf(w.terminal) }));
  if (rider.ferryBerthed) lying.unshift({ ...berthedPose(rider.ferryBerthed, nowS), kind: rider.ferryBerthed.kind });
  if (!rider.ferryOrigin) return { carrying: null, lying };
  const kind = rider.ferryVessel ?? 'ferry', h = rider.ferryHandover, lay = h?.kind === 'board' ? h.vesselFrom : null;
  let pose: VesselPose = { x: rider.x, y: rider.y, angle: rider.angle };
  if (h && lay && h.holdS > 0 && h.elapsed < h.holdS) {
    const u = Math.max(0, h.elapsed / h.holdS), left = 1 - u * u * (3 - 2 * u);
    pose = { x: rider.x + (lay.x - rider.x) * left, y: rider.y + (lay.y - rider.y) * left, angle: rider.angle + vesselTurn(rider.angle, lay.angle, kind) * left };
  }
  return { carrying: { ...pose, kind }, lying };
}
