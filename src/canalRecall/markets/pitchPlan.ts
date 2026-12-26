/**
 * What the city's layout decisions say about numbered pitches (lane market-real-pitches-20261225): which trade a pitch
 * is kept for, where frying and baking are allowed, where a trader may bring a stand of his own. The numbers are copied
 * from the decisions; where each pitch lies is in scripts/data/markets/pitches.json. The decisions name no traders.
 *
 * Albert Cuyp: Gemeenteblad 2026 nr. 344512 (in force 1 July 2026). Ten Kate: Gemeenteblad 2026 nr. 206713 (1 May 2026).
 * The Cuyp's market rules (Gemeenteblad 2026 nr. 344530) cap spring rolls, fries, churros, fried fish, stroopwafels,
 * poffertjes and souvenirs at exactly the pitches named for them: they stand nowhere else.
 *
 * Second round (lane market-pitches-more-20261225): Dappermarkt nr. 446390 of 2025, Westerstraat 209909 and Haarlemmerplein 213624 of
 * 2026, Lindengracht 420920 of 2025, Plein '40-'45 286837 of 2024. Left alone, because the photos show another market
 * than the map: Tussen Meer (443010 of 2023: rows on both sides; the 2019 and 2025 panoramas have one, along the arcade)
 * and Lambertus Zijlplein (420745 of 2024: a temporary place on Plein '40-'45).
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
  /** Pitches left empty: the game's own ways or a street tree run through them. */
  blocked?: readonly number[];
  /** Pitches let as one, with room for a stand of the trader's own and a trade named for them: one long sales wagon. */
  wagons?: readonly (readonly number[])[];
};

/** Looks no market draws by chance: a decision asks for them (stallLooks.ts, officialLooks). */
export const FRIED_FISH_LOOK = 2, SOUVENIR_LOOK = 3, CHURROS_LOOK = 1;
/** Boards in stallSigns.ts for trades that share a stall model with another. */
export const SIGNS = { herring: 3, spring: 17, fries: 42, poultry: 46, friedFish: 47, souvenirs: 48, churros: 49, surinamese: 50, linen: 51, bedding: 52, honey: 53, organic: 54 } as const;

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
  dapper: {
    source: 'Gemeenteblad 2025 nr. 446390',
    named: [
      { decision: 'vis', goods: 'fish', sign: 2, pitches: [63, 65, 120, 122, 124, 126] },
      { decision: 'aardappelen, groente en fruit', goods: 'produce', pitches: [43, 45, 47, 49, 83, 85, 117, 119, 125, 127, 160, 162] },
      { decision: 'bloemen en planten', goods: 'flowers', pitches: [16, 18, 58, 60, 102, 104, 176, 178] },
      { decision: 'kip', goods: 'snacks', look: 0, pitches: [114, 116, 118] },
      { decision: 'zuivel', goods: 'cheese', pitches: [31, 33, 52] },
      { decision: 'Surinaamse snacks', goods: 'hotfood', sign: SIGNS.surinamese, pitches: [135, 137] },
      { decision: 'patat', goods: 'snacks', look: 1, sign: SIGNS.fries, pitches: [67, 69] },
      { decision: 'hotellinnen', goods: 'bolts', look: 1, sign: SIGNS.linen, pitches: [82, 84] },
      { decision: 'noten', goods: 'nuts', pitches: [88, 90] },
      { decision: 'beddengoed', goods: 'bolts', look: 1, sign: SIGNS.bedding, pitches: [96, 98] },
      { decision: 'brood', goods: 'bread', pitches: [71, 73, 75, 145, 147] },
      { decision: 'stroopwafels', goods: 'waffles', look: 0, pitches: [95] },
      { decision: 'drogisterijartikelen', goods: 'care', pitches: [100] },
      { decision: 'poffertjes', goods: 'poffertjes', pitches: [103] },
    ],
    only: ['fish', 'produce'],
    bakeHeavy: [2, 4, 5, 7, 57, 59, 61, 63, 65, 67, 69, 71, 73, 75, 88, 90, 95, 103, 114, 116, 118, 120, 122, 124, 126, 129, 135, 137, 145, 147, 161, 165, 167],
    bakeLight: [],
    ownStand: [2, 4, 5, 7, 16, 18, 31, 33, 43, 45, 47, 49, 51, 53, 55, 57, 59, 61, 63, 65, 67, 69, 71, 73, 75, 88, 90, 95, 102, 103, 104, 114, 116, 117, 118, 119, 120, 122, 124, 126, 129, 135, 137, 145, 147, 165, 167],
    seating: [],
    // The way round the Dapperplein crosses the market twice.
    blocked: [106, 108, 121, 123, 125, 130],
    wagons: [[63, 65], [67, 69], [114, 116, 118]],
  },
  westerstraat: {
    source: 'Gemeenteblad 2026 nr. 209909',
    named: [
      { decision: 'vis', goods: 'fish', sign: 2, pitches: [11, 13] },
      { decision: 'kaas & brood (kaas)', goods: 'cheese', pitches: [10, 12] },
      { decision: 'kaas & brood (brood)', goods: 'bread', pitches: [14, 16] },
      { decision: 'aardappelen, groente en fruit', goods: 'produce', pitches: [2, 4, 6] },
      { decision: 'bloemen', goods: 'flowers', pitches: [28, 30] },
    ],
    // No baking pitches at all; the decision caps no trade.
    only: [], bakeHeavy: [], bakeLight: [], ownStand: [2, 4, 6], seating: [],
  },
  lindengracht: {
    source: 'Gemeenteblad 2025 nr. 420920',
    named: [
      { decision: 'verse sappen', goods: 'juice', pitches: [101] },
      { decision: 'vis', goods: 'fish', look: 1, sign: 2, pitches: [108, 110, 112] },
      { decision: 'vis (tweede plaats)', goods: 'fish', look: 0, sign: SIGNS.herring, pitches: [114, 116] },
      { decision: 'poelier', goods: 'snacks', look: 0, sign: SIGNS.poultry, pitches: [128, 130, 132, 134] },
      { decision: 'noten', goods: 'nuts', pitches: [123, 125, 127, 129] },
      { decision: 'brood', goods: 'bread', pitches: [115, 117, 119, 121] },
      { decision: 'kaas', goods: 'cheese', pitches: [207, 209, 211] },
      { decision: 'aardappelen, groente en fruit', goods: 'produce', pitches: [159, 161] },
      { decision: 'bloemen', goods: 'flowers', pitches: [118, 120, 122, 124, 126] },
      { decision: 'planten', goods: 'plants', pitches: [158, 160, 162] },
    ],
    // "Alle genoemde brancheplaatsen zijn niet gemaximeerd": any trade may stand elsewhere too.
    only: [],
    bakeHeavy: [108, 110, 112, 114, 115, 116, 117, 119, 121, 123, 125, 127, 128, 129, 130, 132, 134, 139, 141, 143, 145, 210, 212, 214, 243, 245, 248, 341, 343, 345, 347, 349, 351, 353, 407, 409, 411, 412, 413, 414, 415, 416, 417, 418, 419, 420, 421, 422, 423, 424, 425, 426, 427, 428, 430, 432, 434, 436, 438, 440, 442, 444, 446, 448, 450, 452],
    bakeLight: [],
    ownStand: [108, 110, 111, 112, 113, 114, 115, 116, 117, 119, 121, 123, 125, 127, 128, 129, 130, 132, 134, 139, 141, 143, 145, 155, 157, 201, 203, 205, 207, 209, 211, 243, 245, 322, 324, 347, 349, 351, 353, 402, 404, 406, 409, 414, 415, 422],
    seating: [],
    // The Brouwersgracht quay and the tree on its corner.
    blocked: [102, 104],
    wagons: [[108, 110, 112], [114, 116], [207, 209, 211]],
  },
  haarlemmerplein: {
    source: 'Gemeenteblad 2026 nr. 213624',
    named: [
      { decision: 'vis', goods: 'fish', sign: 2, pitches: [19, 20] },
      { decision: 'poelier/slagerij', goods: 'sausage', pitches: [14, 15] },
      { decision: 'poelier', goods: 'snacks', look: 0, sign: SIGNS.poultry, pitches: [17, 18, 21] },
      { decision: 'aardappelen, groente en fruit', goods: 'produce', pitches: [2, 3, 12, 13, 26, 27] },
      { decision: 'brood/banket', goods: 'bread', pitches: [4, 8, 9] },
      { decision: 'kaas', goods: 'cheese', pitches: [28, 29, 30] },
      { decision: 'humus/olijf', goods: 'olives', pitches: [22, 23, 24] },
      { decision: 'bloemen', goods: 'flowers', pitches: [6, 7] },
      { decision: 'honing', goods: 'spices', sign: SIGNS.honey, pitches: [25] },
      { decision: 'patat', goods: 'snacks', look: 1, sign: SIGNS.fries, pitches: [16] },
      { decision: 'biologisch', goods: 'produce', sign: SIGNS.organic, pitches: [11] },
      { decision: 'aardbeien/zacht fruit (seizoen)', goods: 'produce', sign: 1, pitches: [1] },
    ],
    only: [],
    bakeHeavy: [8, 9, 11, 14, 15, 16, 17, 18, 19, 20, 21], bakeLight: [],
    ownStand: [8, 9, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 29, 30],
    seating: [],
    // The wagons on the 2026 aerial: the fish wagon, the long one beside the fountain, the bread and the butcher's.
    wagons: [[8, 9], [14, 15], [19, 20], [22, 23, 24]],
  },
  'plein-40-45': {
    source: 'Gemeenteblad 2024 nr. 286837',
    named: [
      { decision: 'aardappelen, groente en fruit', goods: 'produce', pitches: [1, 2, 3, 7, 8, 9, 33, 34, 35, 42, 43, 82, 83, 101, 102, 138, 139, 140, 141, 146, 147] },
      { decision: 'noten en zuidvruchten', goods: 'nuts', pitches: [109, 110] },
      { decision: 'gedroogde kruiden en specerijen', goods: 'spices', pitches: [103] },
      { decision: 'natte vis', goods: 'fish', sign: 2, pitches: [123, 124] },
      { decision: 'bloemen', goods: 'flowers', pitches: [136] },
    ],
    only: ['produce', 'fish'],
    bakeHeavy: [107, 108, 109, 110, 111, 112, 113, 114, 123, 124, 142, 143, 148, 149], bakeLight: [117, 118],
    ownStand: [107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 121, 122, 123, 124, 142, 143, 144, 145, 146, 147, 148, 149, 150],
    seating: [],
  },
};

/** Trades that fry or bake on the stand: with a fryer, or on irons and plates. */
const FRIES: ReadonlySet<GoodsKind> = new Set<GoodsKind>(['snacks', 'hotfood']), BAKES: ReadonlySet<GoodsKind> = new Set<GoodsKind>(['waffles']);

/** No stall here: benches on the map, or something of ours in the way. */
export const emptyAt = (plan: PitchPlan, nr: number): boolean => plan.seating.includes(nr) || !!plan.blocked?.includes(nr);
/** The wagon a pitch is part of. */
export const wagonOf = (plan: PitchPlan, nr: number): readonly number[] | null => plan.wagons?.find(w => w.includes(nr)) ?? null;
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
