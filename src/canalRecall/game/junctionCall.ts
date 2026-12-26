// Junction calls (gameplay pass 3, part two, 2026-12-22): a street you have met is asked with the handlebars.
// Some way before the route turns onto it the route line stops, the plaque says "Next: Rozengracht", street signs
// stand on the arms of the junction, and the rider answers by riding into one. A wrong turn costs nothing: the
// right sign lights up and the route bends back. The bike never stops.
//
// The rules, without a DOM or a map; junctionCallRuntime.ts feeds them. Medium only;
// on since 2026-12-26 with teach first, and `?calls=0` turns it off.

import { queryFlag } from '../featureFlags.ts';

export const JUNCTION_CALLS_DEFAULT = true;
export function junctionCallsEnabled(search: string): boolean {
  return queryFlag(search, 'calls', JUNCTION_CALLS_DEFAULT);
}

/** Metres before the turn at which the call opens: time to read the signs at riding speed. */
export const CALL_FROM_M = 140;
/** Closer than this the rider is already turning; a call would be over before it was read. */
export const CALL_MIN_M = 30;
/** The rider counts as through the junction this far beyond it. */
export const CALL_THROUGH_M = 16;
/** Further than this from the junction, the rider has gone elsewhere and the call is dropped. */
export const CALL_LOST_M = 220;
/** This long on another street is a wrong turn; a side street's name flickers past at a crossing. */
export const WRONG_AFTER_S = 1;
/** Within this of the planned route the rider is following it, whatever the street is called there. */
export const ON_ROUTE_M = 12;
/** No call within this of the destination: its pin and arrow would point the way. */
export const CLEAR_OF_FINISH_M = 150;
/** How far down each arm it is looked for, clear of the crossing itself. */
export const ARM_PROBE_M = 15;
/** How far down each arm its sign stands: at the corner, where the rider can see it round the houses. */
export const ARM_SIGN_M = 8;
/** How long the right sign stays lit after a wrong turn. */
export const LIT_SECONDS = 8;
/** A change of street with less bend than this is the same road under another name, not a turn. */
export const TURN_MIN_RAD = 35 * Math.PI / 180;

export interface RoutePointSample { x: number; y: number; name: string; at: number }
export interface Turn {
  from: string;
  to: string;
  /** The corner, in world px. */
  x: number;
  y: number;
  /** Route vertex index at the corner: the line is drawn up to here while the call is open. */
  at: number;
}

const bearing = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.atan2(b.y - a.y, b.x - a.x);
/** Angle between two bearings, 0..π. */
export function bend(a: number, b: number): number {
  return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
}

/**
 * The turns along evenly spaced route samples: a settled stretch of one named street, then a settled stretch of
 * another, with a bend between them. Up to `gap` samples between the two may carry any name (crossing a junction
 * picks up side streets and unnamed links).
 */
export function planTurns(samples: readonly RoutePointSample[], { settle = 3, gap = 4 } = {}): Turn[] {
  const runs: Array<{ name: string; from: number; to: number }> = [];
  for (let i = 0; i < samples.length;) {
    let j = i;
    while (j + 1 < samples.length && samples[j + 1].name === samples[i].name) j++;
    if (samples[i].name && j - i + 1 >= settle) {
      const last = runs[runs.length - 1];
      // The same street again after a short interruption is one stretch.
      if (last && last.name === samples[i].name && i - last.to - 1 <= gap) last.to = j;
      else runs.push({ name: samples[i].name, from: i, to: j });
    }
    i = j + 1;
  }
  const turns: Turn[] = [];
  for (let k = 1; k < runs.length; k++) {
    const a = runs[k - 1], b = runs[k];
    if (a.name === b.name || b.from - a.to - 1 > gap) continue;
    const before = bearing(samples[a.to - settle + 1], samples[a.to]);
    const after = bearing(samples[b.from], samples[b.from + settle - 1]);
    if (bend(before, after) < TURN_MIN_RAD) continue;
    const corner = samples[b.from];
    turns.push({ from: a.name, to: b.name, x: corner.x, y: corner.y, at: corner.at });
  }
  return turns;
}

export interface CallCandidate extends Turn { metres: number }

/** The turn to call now: the nearest one ahead inside the window, onto a street the rider may be asked. */
export function turnToCall(turns: readonly CallCandidate[], askable: (name: string) => boolean): CallCandidate | null {
  let next: CallCandidate | null = null;
  for (const turn of turns) if (!next || turn.metres < next.metres) next = turn;
  // Only the very next turn: "Next" must mean the next corner the route takes.
  return next && next.metres <= CALL_FROM_M && next.metres >= CALL_MIN_M && askable(next.to) ? next : null;
}

export type CallVerdict = 'open' | 'right' | 'wrong' | 'dropped';

/** What the rider's position says about an open call. */
export function judgeCall(input: {
  call: Pick<Turn, 'from' | 'to'>;
  /** The street under the wheels, settled by heading; '' when unnamed. */
  street: string;
  metresFromCorner: number;
  /** The rider has been at the junction since the call opened. */
  reached: boolean;
  /** Seconds without a break on a named street that is neither of the call's two. */
  offFor: number;
  /** Metres from the planned route. */
  metresFromRoute: number;
}): CallVerdict {
  const { call, street, metresFromCorner, reached, offFor, metresFromRoute } = input;
  if (metresFromCorner > CALL_LOST_M) return 'dropped';
  if (street === call.to) return 'right';
  // The route may cross a square or a bridge with a name of its own between the two streets.
  if (metresFromRoute <= ON_ROUTE_M) return 'open';
  if (offFor >= WRONG_AFTER_S) return 'wrong';
  // Straight on, past the corner.
  return reached && street === call.from && metresFromCorner >= CALL_THROUGH_M ? 'wrong' : 'open';
}

export interface ArmProbe { heading: number; name: string; x: number; y: number }
export interface ArmSign { name: string; x: number; y: number }

/** One sign for each named arm: neighbouring probe directions on one street are one arm, signed at the middle one. */
export function armSigns(probes: readonly ArmProbe[]): ArmSign[] {
  const n = probes.length;
  if (!n) return [];
  const first = probes.findIndex((probe, i) => probe.name !== probes[(i + n - 1) % n].name);
  if (first < 0) return probes[0].name ? [{ name: probes[0].name, x: probes[0].x, y: probes[0].y }] : [];
  const out: ArmSign[] = [];
  for (let k = 0; k < n;) {
    const start = probes[(first + k) % n];
    let len = 1;
    while (k + len < n && probes[(first + k + len) % n].name === start.name) len++;
    if (start.name) {
      const mid = probes[(first + k + Math.floor((len - 1) / 2)) % n];
      out.push({ name: mid.name, x: mid.x, y: mid.y });
    }
    k += len;
  }
  return out;
}

/** The arms the rider can ride into: the one they come along needs no sign, it stands behind them. */
export function armsAhead(signs: readonly ArmSign[], corner: { x: number; y: number }, rider: { x: number; y: number }, from: string): ArmSign[] {
  const back = bearing(corner, rider);
  return signs.filter(sign => sign.name !== from || bend(bearing(corner, sign), back) > Math.PI / 4);
}

/**
 * Where the plates go on screen, left edge and top. A plate hangs outward from its post, away from the corner, so
 * neighbours part; plates that still overlap are stacked, the nearest post keeping the lowest one.
 */
export function placeSigns(posts: ReadonlyArray<{ x: number; y: number; width: number }>, cornerX: number, height: number, lift: number, screenW = Infinity): Array<{ left: number; top: number }> {
  const GAP = 4, STRAIGHT_PX = 24, EDGE = 6;
  const out = posts.map(post => {
    const side = post.x - cornerX;
    const left = side < -STRAIGHT_PX ? post.x - post.width + 10 : side > STRAIGHT_PX ? post.x - 10 : post.x - post.width / 2;
    // Whole on screen: half a name is no sign.
    return { left: Math.round(Math.max(EDGE, Math.min(screenW - post.width - EDGE, left))), top: Math.round(post.y - lift - height) };
  });
  const placed: number[] = [];
  for (const i of posts.map((_, k) => k).sort((a, b) => posts[b].y - posts[a].y)) {
    for (let moved = true; moved;) {
      moved = false;
      for (const j of placed) {
        const apart = out[i].left >= out[j].left + posts[j].width + GAP || out[j].left >= out[i].left + posts[i].width + GAP
          || out[i].top >= out[j].top + height + GAP || out[j].top >= out[i].top + height + GAP;
        if (!apart) { out[i].top = out[j].top - height - GAP; moved = true; }
      }
    }
    placed.push(i);
  }
  return out;
}

export interface ApproachPoint { x: number; y: number; at: number; arms: readonly ArmSign[] }

/**
 * The signs of a call: one for each side street on the way to the corner and beyond it, so that knowing the street
 * is what picks it. `points` run along the street the rider is on, the corner last. The street itself gets a sign
 * only where it runs on past the corner. Also the first point with a side street, where the route line must stop:
 * drawn to the corner it would answer the call.
 */
export function callSigns(points: readonly ApproachPoint[], from: string, straightOn: readonly ArmSign[]): { signs: ArmSign[]; lineEnd: ApproachPoint | null } {
  const seen = new Map<string, ArmSign[]>();
  let lineEnd: ApproachPoint | null = null;
  for (const point of points) for (const arm of point.arms) {
    if (arm.name === from) continue;
    lineEnd ??= point;
    const list = seen.get(arm.name);
    if (list) list.push(arm); else seen.set(arm.name, [arm]);
  }
  // Seen from several points in a row, a side street gets the middle one.
  const signs = [...seen.values()].map(list => list[Math.floor((list.length - 1) / 2)]);
  return { signs: [...signs, ...straightOn], lineEnd };
}

/** A call is a question only with another street to mistake it for: the one under the wheels is no answer. */
export function isRealChoice(signs: readonly ArmSign[], from: string, to: string): boolean {
  const names = new Set(signs.map(sign => sign.name).filter(name => name !== from));
  return names.has(to) && names.size >= 2;
}
