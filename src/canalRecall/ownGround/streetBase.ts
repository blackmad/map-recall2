// The height at which a hand-built model meets its street. An Amsterdam street often lies 1 to 1.5 m over the yards behind it,
// so a floor fitted to the ground all round (scripts/own-ground/stage-model-bases.ts) drowns the front doors, which is the
// side a rider sees. This fits the floor to the walls on the street alone; the walls over the yard run down as a foot
// (landmarks/modelFoot.ts), as real basements do. Pure: the stage script and its test read it.

/** A sample outside a wall: metres east and north of the anchor, and the ground there over the model's floor. */
export type WallSample = readonly [dx: number, dy: number, over: number];
export interface StreetFit { lift: number; gx: number; gy: number; cost: number; foot: number }

/** Metres. `deepM`: a wall this far under or over the pavement is wrong. `hangCost`: a door over the pavement against one under it (1).
 *  A front with over `plinthShare` of its street walls on a foot of over `plinthM` stands on two streets, one of them higher: no fit.
 *  `faultCost`: a street front over this cost is a fault; `fitCost` the most a fit may leave, `gain` the least it must win. */
export const STREET = { deepM: 0.3, hangCost: 0.7, offCost: 0.15, minSamples: 6, faultCost: 0.4, fitCost: 0.35, gain: 0.2, liftMaxM: 3, footMaxM: 2.5, plinthM: 1, plinthShare: 0.2, slopeCost: 0.08, slopes: [0.008, 0.016, 0.024] } as const;

/** How wrong a front stands: 0 on the pavement, 1 wholly under it. */
export function streetCost(over: readonly number[]): number {
  let c = 0;
  for (const v of over) c += v > STREET.deepM ? 1 : v < -STREET.deepM ? STREET.hangCost : Math.abs(v) * STREET.offCost;
  return over.length ? c / over.length : 0;
}

const overAt = (p: WallSample, lift: number, gx: number, gy: number): number => p[2] - lift - gx * p[0] - gy * p[1];

/** The floor that suits the street best, or null where the street itself lies on several levels or the yard is too deep. `row`: a row of houses may follow its street's slope. */
export function fitToStreet(street: readonly WallSample[], all: readonly WallSample[], row: boolean): StreetFit | null {
  if (street.length < STREET.minSamples) return null;
  const now = streetCost(street.map(p => p[2])), slopes: [number, number][] = [[0, 0]];
  if (row) for (let k = 0; k < 24; k++) for (const s of STREET.slopes) slopes.push([+(Math.cos(k * Math.PI / 12) * s).toFixed(4), +(Math.sin(k * Math.PI / 12) * s).toFixed(4)]);
  let best: StreetFit | null = null;
  for (const [gx, gy] of slopes) for (let i = -STREET.liftMaxM * 50; i <= STREET.liftMaxM * 50; i++) {
    const lift = i / 50, cost = streetCost(street.map(p => overAt(p, lift, gx, gy))) + (gx || gy ? STREET.slopeCost : 0);
    if (!best || cost < best.cost - 1e-9) best = { lift, gx, gy, cost, foot: 0 };
  }
  if (!best || best.cost > STREET.fitCost || best.cost > now - STREET.gain) return null;
  const { lift, gx, gy } = best;
  if (all.some(p => Math.abs(lift + gx * p[0] + gy * p[1]) > STREET.liftMaxM)) return null;
  if (street.filter(p => overAt(p, lift, gx, gy) < -STREET.plinthM).length > STREET.plinthShare * street.length) return null;
  const low = all.map(p => -overAt(p, lift, gx, gy)).sort((a, b) => a - b);
  best.foot = Math.max(0, low[Math.floor((low.length - 1) * 0.98)]);
  return best.foot <= STREET.footMaxM ? best : null;
}
