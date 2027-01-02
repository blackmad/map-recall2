/**
 * The stolen-bike chase behind `?chase=1` (2027-01-02, first try of the jobs mode): a gull rides off on your bike,
 * from the Westermarkt through the Jordaan to the Noordermarkt. These are the rules, with no canvas, DOM or game in
 * them: where it goes, how fast, and when it is caught. chaseRuntime.ts puts them in the ride.
 *
 * No clock: the gull eases off when it has lost you, so a slow rider still has a chase. Riding behind it, it spurts
 * away a few times before it tires; a rider who knows the streets and comes at it from the front has it at once.
 */

export interface LatLng { lat: number; lng: number }
export interface ChaseCorner extends LatLng { /** The street it turns into here, as the bystander there calls it. */ into: string }

/** Where you find your bike gone. */
export const CHASE_START: LatLng & { id: string; name: string } = { id: 'chase-westermarkt', name: 'Westermarkt', lat: 52.37440, lng: 4.88390 };
/** Its way, corners from delivery-corners.json. */
export const CHASE_CORNERS: readonly ChaseCorner[] = [
  { into: 'Bloemgracht', lat: 52.37533, lng: 4.88337 },
  { into: 'Tweede Leliedwarsstraat', lat: 52.37488, lng: 4.88111 },
  { into: 'Derde Egelantiersdwarsstraat', lat: 52.37589, lng: 4.88051 },
  { into: 'Tuinstraat', lat: 52.37657, lng: 4.88008 },
  { into: 'Prinsengracht', lat: 52.37774, lng: 4.88563 },
];
export const CHASE_END: LatLng & { id: string; name: string } = { id: 'chase-noordermarkt', name: 'Noordermarkt', lat: 52.37895, lng: 4.88644 };

/** The rider's top speed, m/s: a quick city bike. `?chaseSpeed=` overrides it. */
export const RIDER_MPS = 9;
/** Its head start, metres along the way. */
export const HEAD_START_M = 38;
/** Seconds it takes to get going, so that you see it first. */
export const SETS_OFF_S = 1.5;
/** You have it from this close. */
export const CATCH_M = 3.5;
/** At the market it has stopped: this close is enough to do business. */
export const MARKET_M = 8;

const CRUISE = 7.8, TIRED = 6.2, SPURT = 13, EASY = 3.2, PANIC = 2.5;
const SPURT_S = 4, SPURTS = 3, STARTLE_M = 10;
/** From this gap it looks back and slows, and by this one it dawdles. */
const EASE_FROM_M = 45, EASE_TO_M = 110;
/** Coming at it from the front within this distance makes it brake. */
const AHEAD_M = 20;
/** It takes corners slower. */
const CORNER_M = 7, CORNER_SLOW = 0.72;
/** m/s². */
const ACCEL = 5;

export interface Seen { /** Straight-line metres between rider and gull. */ gapM: number; /** The rider is in front of it, on the street it is riding. */ ahead: boolean }

export class Thief {
  /** Metres along its way. */
  alongM = HEAD_START_M;
  speed = 0;
  spurts = SPURTS;
  state: 'riding' | 'caught' | 'market' = 'riding';
  private waited = 0;
  private spurtLeft = 0;
  constructor(readonly lengthM: number, readonly cornersM: readonly number[]) {}

  get spurting(): boolean { return this.spurtLeft > 0; }
  /** The last corner it has taken, -1 before the first. */
  get corner(): number { let i = -1; while (i + 1 < this.cornersM.length && this.cornersM[i + 1] <= this.alongM) i++; return i; }

  private wanted({ gapM, ahead }: Seen): number {
    if (ahead && gapM < AHEAD_M) return PANIC;
    if (this.spurtLeft > 0) return SPURT;
    const cruise = this.spurts > 0 ? CRUISE : TIRED;
    const ease = Math.min(1, Math.max(0, (gapM - EASE_FROM_M) / (EASE_TO_M - EASE_FROM_M)));
    const slow = this.cornersM.some(c => Math.abs(c - this.alongM) < CORNER_M) ? CORNER_SLOW : 1;
    return (cruise + (EASY - cruise) * ease) * slow;
  }

  step(dt: number, seen: Seen): void {
    if (this.state !== 'riding' || !(dt > 0)) return;
    if (seen.gapM <= CATCH_M) { this.state = 'caught'; this.speed = 0; return; }
    if (this.waited < SETS_OFF_S) { this.waited += dt; return; }
    this.spurtLeft = Math.max(0, this.spurtLeft - dt);
    if (!seen.ahead && seen.gapM < STARTLE_M && !this.spurtLeft && this.spurts > 0) { this.spurts--; this.spurtLeft = SPURT_S; }
    const want = this.wanted(seen), most = ACCEL * (want < this.speed ? 2 : 1) * dt;
    this.speed += Math.max(-most, Math.min(most, want - this.speed));
    this.alongM = Math.min(this.lengthM, this.alongM + this.speed * dt);
    if (this.alongM >= this.lengthM) { this.state = 'market'; this.speed = 0; }
  }
}

export interface XY { x: number; y: number }
/** A way as points with their distance along it; the units are the caller's. */
export class Way {
  readonly at: number[] = [0];
  constructor(readonly points: readonly XY[]) {
    for (let i = 1; i < points.length; i++) this.at.push(this.at[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  }
  get length(): number { return this.at[this.at.length - 1]; }
  /** The place `d` along, and the way it runs there, smoothed over `soft` so a bike does not snap round a corner. */
  place(d: number, soft = 0): XY & { angle: number } {
    const on = (s: number): XY => {
      const t = Math.max(0, Math.min(this.length, s));
      let lo = 0, hi = this.at.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.at[m] <= t) lo = m; else hi = m; }
      const a = this.points[lo], b = this.points[hi], k = (t - this.at[lo]) / (this.at[hi] - this.at[lo] || 1);
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
    };
    const a = on(d - Math.max(soft, 1e-3)), b = on(d + Math.max(soft, 1e-3)), p = on(d);
    // A rounded corner: halfway between the corner itself and the line that cuts it.
    return { x: (p.x * 2 + a.x + b.x) / 4, y: (p.y * 2 + a.y + b.y) / 4, angle: Math.atan2(b.y - a.y, b.x - a.x) };
  }
  /** Joins stretches end to end; `joints` are the distances at which they meet. */
  static join(parts: ReadonlyArray<readonly XY[]>): { way: Way; joints: number[] } {
    const points: XY[] = [], ends: number[] = [];
    for (const part of parts) {
      for (const p of part) { const last = points[points.length - 1]; if (!last || Math.hypot(p.x - last.x, p.y - last.y) > 1e-6) points.push({ x: p.x, y: p.y }); }
      ends.push(points.length - 1);
    }
    const way = new Way(points);
    return { way, joints: ends.slice(0, -1).map(i => way.at[i]) };
  }
}

/** Whether `rider` is in front of something at `at` heading along `angle`, rather than beside or behind it. */
export function inFront(at: XY, angle: number, rider: XY): boolean {
  const dx = rider.x - at.x, dy = rider.y - at.y, d = Math.hypot(dx, dy);
  return d > 0 && (dx * Math.cos(angle) + dy * Math.sin(angle)) / d > 0.7;
}

export function chaseEnabled(search: string): boolean { return new URLSearchParams(search).get('chase') === '1'; }
