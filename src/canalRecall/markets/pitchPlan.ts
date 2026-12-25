/**
 * What the city's layout decisions say about numbered pitches (lane market-real-pitches-20261225): which trade a pitch
 * is kept for, where frying and baking are allowed, where a trader may bring a stand of his own. The numbers are copied
 * from the decisions; where each pitch lies is in scripts/data/markets/pitches.json. The decisions name no traders.
 *
 * Albert Cuyp: Gemeenteblad 2026 nr. 344512 (in force 1 July 2026). Ten Kate: Gemeenteblad 2026 nr. 206713 (1 May 2026).
 * The Cuyp's market rules (Gemeenteblad 2026 nr. 344530) cap spring rolls, fries, churros, fried fish, stroopwafels,
 * poffertjes and souvenirs at exactly the pitches named for them: they stand nowhere else.
 */
import type { GoodsKind } from './stallKit.js';

/** A trade as the decision words it, and the stall that shows it. */
export type NamedTrade = { decision: string; goods: GoodsKind | 'poffertjes'; look?: number; sign?: number; pitches: readonly number[] };
export type PitchPlan = {
  source: string;
  named: readonly NamedTrade[];
  /** Trades the decision allows nowhere but on their named pitches. */
  only: readonly GoodsKind[];
  /** Looks and boards within a trade that stay on their named pitches too. */
  onlyLooks?: Readonly<Partial<Record<GoodsKind, readonly number[]>>>; onlySigns?: readonly number[];
  /** Baking with a fryer ("zwaar") and without ("licht"). */
  bakeHeavy: readonly number[]; bakeLight: readonly number[];
  /** Pitches for a stand of the trader's own: a sales trailer may stand here. 'all': everywhere. */
  ownStand: readonly number[] | 'all';
  /** Drawn on the map as public seating: no stall. */
  seating: readonly number[];
};

/** Looks no market draws by chance: a decision asks for them (stallLooks.ts, officialLooks). */
export const FRIED_FISH_LOOK = 2, SOUVENIR_LOOK = 3, CHURROS_LOOK = 1;
/** Boards in stallSigns.ts for trades that share a stall model with another. */
export const SIGNS = { herring: 3, spring: 17, fries: 42, poultry: 46, friedFish: 47, souvenirs: 48, churros: 49 } as const;

export const PITCH_PLANS: Readonly<Record<string, PitchPlan>> = {
  'albert-cuyp': {
    source: 'Gemeenteblad 2026 nr. 344512',
    named: [
      { decision: 'haring', goods: 'fish', look: 0, sign: SIGNS.herring, pitches: [8] },
      { decision: 'natte vis', goods: 'fish', sign: 2, pitches: [77, 79, 81, 83, 85, 87, 89, 91] },
      // Every poulterer's pitch is also a heavy baking pitch: birds on the spit.
      { decision: 'poelier', goods: 'snacks', look: 0, sign: SIGNS.poultry, pitches: [111, 113, 115, 117] },
      { decision: 'loempia', goods: 'hotfood', sign: SIGNS.spring, pitches: [201, 261] },
      { decision: 'patat', goods: 'snacks', look: 1, sign: SIGNS.fries, pitches: [66, 203, 263] },
      { decision: 'noten', goods: 'nuts', pitches: [101, 103] },
      { decision: 'churros en oliebollen', goods: 'waffles', look: CHURROS_LOOK, sign: SIGNS.churros, pitches: [195] },
      { decision: 'brood', goods: 'bread', pitches: [197, 199] },
      { decision: 'gebakken vis', goods: 'fish', look: FRIED_FISH_LOOK, sign: SIGNS.friedFish, pitches: [207, 209] },
      { decision: 'olijven/humus', goods: 'olives', pitches: [76, 212, 214] },
      { decision: 'kaas', goods: 'cheese', pitches: [80, 82, 245, 247] },
      { decision: 'poffertjes', goods: 'poffertjes', pitches: [64, 93, 272] },
      { decision: 'stroopwafels', goods: 'waffles', look: 0, pitches: [45, 47, 62, 134, 215] },
      { decision: 'toeristische producten', goods: 'general', look: SOUVENIR_LOOK, sign: SIGNS.souvenirs, pitches: [9, 11, 31, 110, 123, 125, 144, 154, 174, 229, 231, 235, 237, 239, 246] },
    ],
    only: ['fish', 'waffles'], onlyLooks: { snacks: [1] }, onlySigns: [SIGNS.spring, SIGNS.fries],
    bakeHeavy: [45, 47, 49, 66, 101, 103, 111, 113, 115, 117, 142, 195, 197, 199, 201, 203, 207, 209, 249, 253, 263, 264, 266, 268, 270],
    bakeLight: [3, 62, 64, 93, 134, 140, 148, 190, 200, 211, 213, 215, 217, 219, 221, 232, 244, 251, 255, 261, 262, 272],
    ownStand: [1, 3, 5, 8, 33, 35, 61, 63, 65, 77, 79, 80, 81, 82, 83, 85, 87, 93, 99, 101, 105, 107, 111, 113, 115, 117, 134, 178, 180, 195, 197, 199, 201, 203, 207, 209, 211, 212, 213, 214, 215, 217, 219, 245, 247, 249, 251, 253, 255, 261, 262, 263, 264, 266, 268, 270],
    // Article 8 keeps 89 and 91 for fish as well; the map of the same decision has benches there.
    seating: [60, 89, 91, 220, 222],
  },
  'ten-kate': {
    source: 'Gemeenteblad 2026 nr. 206713',
    named: [
      { decision: 'aardappels, groenten en fruit', goods: 'produce', pitches: [10, 11, 19, 20, 21, 38, 39, 43, 44, 50, 51, 55, 56, 57, 60, 61, 62, 73, 74, 75] },
      { decision: 'vis', goods: 'fish', pitches: [12, 13, 25, 26, 46, 47] },
      { decision: 'bloemen', goods: 'flowers', pitches: [8, 9, 52, 53, 54] },
      { decision: 'brood', goods: 'bread', pitches: [5, 6, 7] },
      { decision: 'zuivel', goods: 'cheese', pitches: [40, 41, 42, 67, 82, 83] },
    ],
    only: ['produce', 'fish'],
    bakeHeavy: [4, 12, 13, 25, 26, 27, 29, 30, 31, 32, 33, 46, 47, 48, 49, 76, 81],
    bakeLight: [1, 3, 14, 15, 16, 24, 34, 35, 40, 41, 42, 63, 68, 69, 70, 72, 77, 78, 79, 80, 84],
    ownStand: 'all',
    seating: [],
  },
};

/** Trades that fry or bake on the stand: with a fryer, or on irons and plates. */
const FRIES: ReadonlySet<GoodsKind> = new Set<GoodsKind>(['snacks', 'hotfood']), BAKES: ReadonlySet<GoodsKind> = new Set<GoodsKind>(['waffles']);

export const tradeOf = (plan: PitchPlan, nr: number): NamedTrade | null => plan.named.find(t => t.pitches.includes(nr)) ?? null;
export const ownStandAt = (plan: PitchPlan, nr: number): boolean => plan.ownStand === 'all' || plan.ownStand.includes(nr);
/** Whether a pitch without a named trade may sell `goods`. */
export function mayTrade(plan: PitchPlan, nr: number, goods: GoodsKind): boolean {
  if (plan.only.includes(goods)) return false;
  if (FRIES.has(goods)) return plan.bakeHeavy.includes(nr);
  return !BAKES.has(goods) || plan.bakeHeavy.includes(nr) || plan.bakeLight.includes(nr);
}
/** An unnamed baking pitch most likely bakes or roasts: its power point is what sets it apart. */
export const bakesLikely = (goods: GoodsKind): boolean => FRIES.has(goods) || BAKES.has(goods) || goods === 'bread' || goods === 'nuts';
