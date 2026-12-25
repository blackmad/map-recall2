// Shop props layout (lane shop-goods-20261116): which props a template puts on the pavement (`outside`, 0-1.2 m from the
// wall) and behind its glass (`inside`, 0.3-2.5 m deep), as data; and the deterministic placement per run and per bay,
// seeded by the pand and the bay index, so no two windows repeat and the world compile stays stable.
import { hash01, Mesh, posed, type PropTri } from './kit.js';
import { flagClothOn, queerFlagsOn, shop3dInteriorsOn, shopPassOn, shopUpgradesOn } from './flags.js';
import { facadeFlagTris } from '../flags/flagCloth.js';
import { nearRoomsOn } from '../nearRooms.js';
import { K } from './kit.js';
import { bakfiets, bakeryVitrine, barberStation, bistroBooth, bookcase, cafeBench, cafeTable, cheeseRack, donerSpit, duckDisplay, fastFoodKiosks, feboAutomatiek, garmentRack, gondolaAisle, hardwareRack, hemaVitrine, pharmacyCross, pizzaOven, plantFull, planterBox, ritualsSanctuary, stylingStation, bikeHex, bikeRack, BLOOMS, bucketTier, counter, crate, omafiets, OMAFIETS_SIZE, plant, postcardSpinner, PRODUCE, rail, shelfUnit, washBasin, wokBar, type Produce } from './props.js';

export type PropKind = 'stylingStation' | 'bike' | 'perpBike' | 'windowBike' | 'bakfiets' | 'crate' | 'bucketTier' | 'plant' | 'barberStation' | 'washBasin' | 'counter' | 'shelfUnit' | 'postcardSpinner' | 'duckDisplay' | 'cheeseRack' | 'donerSpit' | 'bakeryVitrine' | 'bookcase' | 'gondolaAisle' | 'gondolaAH' | 'gondolaJumbo' | 'gondolaRed' | 'cafeTable' | 'garmentRack' | 'hemaVitrine' | 'feboAutomatiek' | 'wokBar' | 'ritualsSanctuary' | 'pizzaOven' | 'fastFoodKiosks' | 'pharmacyCross' | 'hardwareRack' | 'bistroBooth' | 'prideFlag' | 'leatherFlag' | 'cafeBench' | 'planterBox';

/** A pavement row: props chosen by weight, laid along each run at about `pitchM`, `y` out from the wall (alternating by
 *  `yAlt`), turned up to `yawJitter`; `tilt` tips them towards the street; `stand` draws under or behind the row. */
export type OutsideRow = {
  props: ReadonlyArray<{ prop: PropKind; weight: number }>; pitchM: number; y: number; yAlt?: number; z?: number;
  yawJitter?: number; tilt?: number; stand?: 'skirt' | 'rail' | 'hoops'; max?: number; /** Share of props turned end for end. */ mirror?: number;
  /** Lane shop-bikes: spread the props evenly over each whole run, about `pitchM` apart (a single prop centred), at most
   *  `max` over the front (the pitch then widens); one kind only. */
  even?: boolean;
  /** Lane shop-bikes-perp: the row draws only where the pavement (wall to kerb, `depthM` of outsideProps) is at least
   *  `minDepthM` and under `maxDepthM`; unknown depth counts as wide. */
  minDepthM?: number; maxDepthM?: number;
  /** Lane postcard-spinner: one prop in each run's door-side end (a front with no door: its two ends), a run too short for
   *  it skipped, the second sometimes left out; at most `max`; the prop `y` out from the wall. */
  beside?: boolean;
  /** Lane shop-bikes-perp: bikes parked perpendicular to the wall, front wheel `wallGapM` from it (a `backedIn` share
   *  rear wheel to the wall), in a cluster about `pitchM` apart per run, kept `clearM` beyond each run's end (with the
   *  run's own 0.12 m, 0.3 m from the door), at most one bike per `perRunM` of run and `max` over the front. On a
   *  pavement too narrow for a whole bike they stand at a slant that keeps `kerbM` free before the kerb. */
  perp?: { wallGapM: number; backedIn: number; clearM: number; perRunM: number; kerbM: number };
};
/** Props behind the glass per bay: how many (at most what fits), how deep, turned how far. */
export type InsideItem = { prop: PropKind; count: readonly [number, number]; depth: readonly [number, number]; yaw?: number; yawJitter?: number; z?: number; k?: number; widthM?: number; mirror?: number };
export type ShopPropsSpec = { outside?: readonly OutsideRow[]; inside?: readonly InsideItem[]; insideVariants?: readonly (readonly InsideItem[])[] };

/** The templates' props (only those that draw any). */
export const SHOP_PROPS: Readonly<Record<string, ShopPropsSpec>> = {
  // David 2026-11-16: "bikes should face perpendicular to the storefront"; 2026-12-23: "still too many bikes, going kinda
  // the wrong way". So one bike or two, side by side on one hoop, nose to the wall (~15 % backed in, yaw within 6 degrees);
  // on a pavement narrower than a bike's length they slant, all one way, just enough to stay off the kerb. Only a pavement
  // of 1 to 1.5 m gets one bike along the wall; under 1 m none. Behind each window one standing on the riser and, where it
  // fits, one hung above (side-on, as shops display them).
  // Lane retail-bays-e: the side-on row stands 0.47 m out (was 0.41), so a turned bike's bars clear the end posts and the
  // sill (FRONT.frameOutM), and its hoops stand at 0.15 m (was 0.12); retailChainFront.test.ts holds every pavement prop
  // out of the pui.
  bike: {
    outside: [
      { props: [{ prop: 'perpBike', weight: 1 }], pitchM: 0.6, y: 0, yawJitter: 0.1, stand: 'hoops', max: 2, minDepthM: 1.5, perp: { wallGapM: 0.15, backedIn: 0.15, clearM: 0.18, perRunM: 1.3, kerbM: 0.05 } },
      { props: [{ prop: 'bike', weight: 1 }], pitchM: 1.3, y: 0.47, yAlt: 0.12, yawJitter: 0.07, max: 1, mirror: 0.3, even: true, minDepthM: 1, maxDepthM: 1.5 },
    ],
    inside: [
      { prop: 'windowBike', count: [1, 1], depth: [0.5, 1.4], yawJitter: 0.2, z: 0.25, mirror: 0.5 },
      { prop: 'windowBike', count: [0, 1], depth: [0.3, 0.6], yawJitter: 0.1, z: 1.05, k: 0.9, mirror: 0.5 },
    ],
  },
  greengrocer: {
    outside: [
      { props: [{ prop: 'crate', weight: 1 }], pitchM: 0.54, y: 0.42, z: 0.78, tilt: -0.42, max: 7 },
      { props: [{ prop: 'crate', weight: 1 }], pitchM: 0.54, y: 0.82, z: 0.5, tilt: -0.42, stand: 'skirt', max: 7 },
    ],
    inside: [{ prop: 'shelfUnit', count: [1, 1], depth: [2.2, 2.4], widthM: 1.4 }, { prop: 'crate', count: [1, 3], depth: [0.4, 0.9], z: 0.55 }],
  },
  florist: {
    outside: [{ props: [{ prop: 'bucketTier', weight: 1 }], pitchM: 1.35, y: 0.58, max: 2 }],
    inside: [{ prop: 'plant', count: [3, 7], depth: [0.3, 2.2], k: 1.5, z: 0.5 }],
  },
  // Lane postcard-spinner (David 2026-11-16: the flat postcard grid "looks bad"): a 3D postcard spinner or two beside the
  // door, 0.5 m from the wall, on a pavement of at least 1.1 m. Souvenir shops and Bestseller.
  souvenir: { outside: [{ props: [{ prop: 'postcardSpinner', weight: 1 }], pitchM: 1, y: 0.5, max: 2, beside: true, minDepthM: 1.1 }] },
  bestseller: { outside: [{ props: [{ prop: 'postcardSpinner', weight: 1 }], pitchM: 1, y: 0.5, max: 2, beside: true, minDepthM: 1.1 }] },
  hairdresser: {
    inside: [{ prop: 'barberStation', count: [2, 3], depth: [1.4, 1.6], yawJitter: 0.25 }, { prop: 'washBasin', count: [0, 1], depth: [2.0, 2.2], yaw: 0.6 }, { prop: 'counter', count: [0, 1], depth: [0.6, 0.8], widthM: 1.1 }],
  },
};

/** Opt-in (`?shop3dInteriors=1`): Storefronts 2.0 3D interior prop models (off by default in production until signed off). */
export const SHOP_PROPS_3D: Readonly<Record<string, ShopPropsSpec>> = {
  duck: { inside: [{ prop: 'duckDisplay', count: [1, 1], depth: [1.1, 1.3], widthM: 1.8 }] },
  cheese: { inside: [{ prop: 'cheeseRack', count: [1, 1], depth: [1.2, 1.5], widthM: 1.8 }] },
  zuivelhoeve: { inside: [{ prop: 'cheeseRack', count: [1, 1], depth: [1.2, 1.5], widthM: 1.8 }] },
  henriWillig: { inside: [{ prop: 'cheeseRack', count: [1, 1], depth: [1.2, 1.5], widthM: 1.8 }] },
  doner: { inside: [{ prop: 'donerSpit', count: [1, 1], depth: [0.9, 1.2] }] },
  snackbar: { inside: [{ prop: 'donerSpit', count: [1, 1], depth: [0.9, 1.2] }] },
  fastFood: { inside: [{ prop: 'fastFoodKiosks', count: [1, 1], depth: [1.0, 1.3], widthM: 1.7 }] },
  mcdonalds: { inside: [{ prop: 'fastFoodKiosks', count: [1, 1], depth: [1.0, 1.3], widthM: 1.7 }] },
  burgerKing: { inside: [{ prop: 'fastFoodKiosks', count: [1, 1], depth: [1.0, 1.3], widthM: 1.7 }] },
  febo: { inside: [{ prop: 'feboAutomatiek', count: [1, 1], depth: [1.1, 1.4], widthM: 1.8 }] },
  wokToWalk: { inside: [{ prop: 'wokBar', count: [1, 1], depth: [0.9, 1.2], widthM: 1.7 }] },
  rituals: { inside: [{ prop: 'ritualsSanctuary', count: [1, 1], depth: [1.2, 1.5], widthM: 1.8 }] },
  cosmetics: { inside: [{ prop: 'ritualsSanctuary', count: [1, 1], depth: [1.2, 1.5], widthM: 1.8 }] },
  toko: { inside: [{ prop: 'shelfUnit', count: [1, 1], depth: [1.3, 1.6], widthM: 1.5 }, { prop: 'counter', count: [1, 1], depth: [0.6, 0.9], widthM: 1.3 }] },
  bakery: { inside: [{ prop: 'bakeryVitrine', count: [1, 1], depth: [0.9, 1.2], widthM: 1.7 }] },
  turkishBakery: { inside: [{ prop: 'bakeryVitrine', count: [1, 1], depth: [0.9, 1.2], widthM: 1.7 }] },
  gelato: { inside: [{ prop: 'bakeryVitrine', count: [1, 1], depth: [0.9, 1.2], widthM: 1.6 }] },
  pizzeria: { inside: [{ prop: 'pizzaOven', count: [1, 1], depth: [1.0, 1.3], widthM: 1.7 }] },
  japanese: { inside: [{ prop: 'wokBar', count: [1, 1], depth: [0.9, 1.2], widthM: 1.7 }] },
  asian: { inside: [{ prop: 'wokBar', count: [1, 1], depth: [0.9, 1.2], widthM: 1.7 }] },
  indian: { inside: [{ prop: 'bistroBooth', count: [1, 1], depth: [1.0, 1.3], widthM: 1.7 }] },
  steakhouse: { inside: [{ prop: 'bistroBooth', count: [1, 1], depth: [1.0, 1.3], widthM: 1.7 }] },
  mexican: { inside: [{ prop: 'cafeTable', count: [1, 2], depth: [0.7, 1.1], yawJitter: 0.25 }, { prop: 'plant', count: [1, 1], depth: [0.4, 0.7], k: 1.2 }] },
  dominos: { inside: [{ prop: 'pizzaOven', count: [1, 1], depth: [1.0, 1.3], widthM: 1.7 }] },
  nyp: { inside: [{ prop: 'pizzaOven', count: [1, 1], depth: [1.0, 1.3], widthM: 1.7 }] },
  books: { inside: [{ prop: 'bookcase', count: [1, 1], depth: [1.3, 1.6], widthM: 1.8 }] },
  bruna: { inside: [{ prop: 'bookcase', count: [1, 1], depth: [1.3, 1.6], widthM: 1.8 }] },
  ah: { inside: [{ prop: 'gondolaAH', count: [1, 1], depth: [1.3, 1.6], widthM: 1.9 }, { prop: 'crate', count: [1, 2], depth: [0.4, 0.7], z: 0.45 }] },
  jumbo: { inside: [{ prop: 'gondolaJumbo', count: [1, 1], depth: [1.3, 1.6], widthM: 1.9 }, { prop: 'crate', count: [1, 2], depth: [0.4, 0.7], z: 0.45 }] },
  dirk: { inside: [{ prop: 'gondolaRed', count: [1, 1], depth: [1.3, 1.6], widthM: 1.9 }] },
  hema: { inside: [{ prop: 'hemaVitrine', count: [1, 1], depth: [1.0, 1.3], widthM: 1.8 }] },
  kruidvat: { inside: [{ prop: 'gondolaRed', count: [1, 1], depth: [1.3, 1.6], widthM: 1.8 }] },
  supermarket: { inside: [{ prop: 'gondolaAisle', count: [1, 1], depth: [1.3, 1.6], widthM: 1.8 }, { prop: 'crate', count: [1, 2], depth: [0.4, 0.7], z: 0.45 }] },
  etos: { inside: [{ prop: 'gondolaAisle', count: [1, 1], depth: [1.3, 1.6], widthM: 1.7 }] },
  action: { inside: [{ prop: 'gondolaAH', count: [1, 1], depth: [1.3, 1.6], widthM: 1.8 }] },
  lidl: { inside: [{ prop: 'gondolaAH', count: [1, 1], depth: [1.3, 1.6], widthM: 1.8 }] },
  aldi: { inside: [{ prop: 'gondolaAH', count: [1, 1], depth: [1.3, 1.6], widthM: 1.8 }] },
  vomar: { inside: [{ prop: 'gondolaRed', count: [1, 1], depth: [1.3, 1.6], widthM: 1.8 }] },
  spar: { inside: [{ prop: 'gondolaAisle', count: [1, 1], depth: [1.3, 1.6], widthM: 1.8 }] },
  apotheek: { inside: [{ prop: 'pharmacyCross', count: [1, 1], depth: [1.1, 1.4], widthM: 1.7 }] },
  benu: { inside: [{ prop: 'pharmacyCross', count: [1, 1], depth: [1.1, 1.4], widthM: 1.7 }] },
  serviceApotheek: { inside: [{ prop: 'pharmacyCross', count: [1, 1], depth: [1.1, 1.4], widthM: 1.7 }] },
  hardware: { inside: [{ prop: 'hardwareRack', count: [1, 1], depth: [1.2, 1.5], widthM: 1.8 }] },
  praxis: { inside: [{ prop: 'hardwareRack', count: [1, 1], depth: [1.2, 1.5], widthM: 1.8 }] },
  kpn: { inside: [{ prop: 'counter', count: [1, 1], depth: [0.7, 1.0], widthM: 1.4 }, { prop: 'shelfUnit', count: [1, 1], depth: [1.4, 1.7], widthM: 1.5 }] },
  odido: { inside: [{ prop: 'counter', count: [1, 1], depth: [0.7, 1.0], widthM: 1.4 }, { prop: 'shelfUnit', count: [1, 1], depth: [1.4, 1.7], widthM: 1.5 }] },
  bistro: {
    insideVariants: [
      [{ prop: 'bistroBooth', count: [1, 1], depth: [1.0, 1.3], widthM: 1.7 }],
      [{ prop: 'cafeTable', count: [1, 2], depth: [0.7, 1.1], yawJitter: 0.25 }, { prop: 'plant', count: [1, 1], depth: [0.4, 0.7], k: 1.2 }],
    ],
  },
  eatery: {
    insideVariants: [
      [{ prop: 'bistroBooth', count: [1, 1], depth: [1.0, 1.3], widthM: 1.7 }],
      [{ prop: 'cafeTable', count: [1, 2], depth: [0.7, 1.1], yawJitter: 0.25 }],
    ],
  },
  restaurant: { inside: [{ prop: 'bistroBooth', count: [1, 1], depth: [1.0, 1.3], widthM: 1.7 }] },
  cafe: {
    insideVariants: [
      [{ prop: 'cafeTable', count: [1, 2], depth: [0.7, 1.1], yawJitter: 0.25 }],
      [{ prop: 'counter', count: [1, 1], depth: [1.3, 1.6], widthM: 1.5 }, { prop: 'cafeTable', count: [1, 1], depth: [0.55, 0.85], yawJitter: 0.2 }],
      [{ prop: 'cafeTable', count: [1, 2], depth: [0.7, 1.1], yawJitter: 0.25 }, { prop: 'plant', count: [1, 2], depth: [0.4, 0.8], k: 1.2 }],
    ],
  },
  brownBar: {
    insideVariants: [
      [{ prop: 'cafeTable', count: [1, 2], depth: [0.7, 1.1], yawJitter: 0.25 }],
      [{ prop: 'counter', count: [1, 1], depth: [1.4, 1.7], widthM: 1.6 }, { prop: 'cafeTable', count: [1, 1], depth: [0.55, 0.85], yawJitter: 0.2 }],
    ],
  },
  clothes: {
    insideVariants: [
      [{ prop: 'garmentRack', count: [1, 1], depth: [1.0, 1.3], widthM: 1.6 }, { prop: 'plant', count: [1, 2], depth: [0.45, 0.8], k: 1.2 }],
      [{ prop: 'garmentRack', count: [1, 1], depth: [1.2, 1.5], widthM: 1.5 }, { prop: 'counter', count: [1, 1], depth: [0.55, 0.8], widthM: 1.1 }],
      [{ prop: 'shelfUnit', count: [1, 1], depth: [1.5, 1.8], widthM: 1.4 }, { prop: 'garmentRack', count: [1, 1], depth: [0.75, 1.05], widthM: 1.4 }],
    ],
  },
  boutique: {
    insideVariants: [
      [{ prop: 'garmentRack', count: [1, 1], depth: [1.0, 1.3], widthM: 1.6 }, { prop: 'plant', count: [1, 2], depth: [0.45, 0.8], k: 1.2 }],
      [{ prop: 'garmentRack', count: [1, 1], depth: [1.2, 1.5], widthM: 1.5 }, { prop: 'counter', count: [1, 1], depth: [0.55, 0.8], widthM: 1.1 }],
      [{ prop: 'shelfUnit', count: [1, 1], depth: [1.5, 1.8], widthM: 1.4 }, { prop: 'garmentRack', count: [1, 1], depth: [0.75, 1.05], widthM: 1.4 }],
    ],
  },
  chocolatier: { inside: [{ prop: 'bakeryVitrine', count: [1, 1], depth: [0.75, 1.05], widthM: 1.6 }, { prop: 'shelfUnit', count: [1, 1], depth: [1.4, 1.7], widthM: 1.4 }] },
  deli: { inside: [{ prop: 'cheeseRack', count: [1, 1], depth: [1.3, 1.6], widthM: 1.7 }, { prop: 'counter', count: [1, 1], depth: [0.65, 0.95], widthM: 1.3 }] },
  recordShop: { inside: [{ prop: 'bookcase', count: [1, 1], depth: [1.3, 1.6], widthM: 1.7 }, { prop: 'counter', count: [1, 1], depth: [0.65, 0.95], widthM: 1.3 }] },
  toyShop: { inside: [{ prop: 'shelfUnit', count: [1, 1], depth: [1.3, 1.6], widthM: 1.6 }, { prop: 'duckDisplay', count: [1, 1], depth: [0.65, 0.95], widthM: 1.4 }] },
  petShop: { inside: [{ prop: 'shelfUnit', count: [1, 1], depth: [1.3, 1.6], widthM: 1.6 }, { prop: 'counter', count: [1, 1], depth: [0.65, 0.95], widthM: 1.2 }] },
  stationery: { inside: [{ prop: 'bookcase', count: [1, 1], depth: [1.3, 1.6], widthM: 1.7 }, { prop: 'counter', count: [1, 1], depth: [0.65, 0.95], widthM: 1.2 }] },
  tailor: { inside: [{ prop: 'garmentRack', count: [1, 1], depth: [1.2, 1.5], widthM: 1.5 }, { prop: 'counter', count: [1, 1], depth: [0.6, 0.9], widthM: 1.1 }] },
  fitness: { inside: [{ prop: 'counter', count: [1, 1], depth: [1.0, 1.3], widthM: 1.4 }, { prop: 'plant', count: [1, 2], depth: [0.45, 0.8], k: 1.2 }] },
  hotel: { inside: [{ prop: 'counter', count: [1, 1], depth: [1.1, 1.4], widthM: 1.5 }, { prop: 'plant', count: [1, 2], depth: [0.55, 0.85], k: 1.1 }] },
  cocktailBar: { inside: [{ prop: 'bistroBooth', count: [1, 1], depth: [0.9, 1.3], widthM: 1.7 }, { prop: 'counter', count: [1, 1], depth: [1.4, 1.7], widthM: 1.5 }] },
  dentalClinic: { inside: [{ prop: 'pharmacyCross', count: [1, 1], depth: [1.3, 1.6], widthM: 1.6 }, { prop: 'counter', count: [1, 1], depth: [0.6, 0.9], widthM: 1.2 }] },
  veterinary: { inside: [{ prop: 'pharmacyCross', count: [1, 1], depth: [1.3, 1.6], widthM: 1.6 }, { prop: 'counter', count: [1, 1], depth: [0.6, 0.9], widthM: 1.2 }] },
};

/** Lane retail-pass (`?shopPass=1`): round 1's templates where they differ from SHOP_PROPS. A salon draws two or three
 *  full-size styling stations (lit mirrors, real chairs) along the bay, a backwash basin some of the time, no counter in
 *  the window (the photos show the stations, the desk is further in). */
export const SHOP_PROPS_PASS: Readonly<Record<string, ShopPropsSpec>> = {
  hairdresser: {
    inside: [{ prop: 'stylingStation', count: [3, 4], depth: [1.2, 1.5], yawJitter: 0.18 }, { prop: 'washBasin', count: [0, 1], depth: [2.0, 2.2], yaw: 0.6 }],
  },
};
/** Generic storefront pavement props (`?shopUpgrades=0` off): Amsterdam wall-hugging gevelbankjes (café benches)
 *  and doorway planter boxes, kept within 0.45 m of the wall and requiring at least 1.1 m of pavement. */
const HORECA_UPGRADE_OUTSIDE: ShopPropsSpec = {
  outside: [
    { props: [{ prop: 'planterBox', weight: 1 }], pitchM: 1.2, y: 0.28, max: 2, beside: true, minDepthM: 1.0 },
    { props: [{ prop: 'cafeBench', weight: 1 }], pitchM: 2.8, y: 0.24, max: 1, even: true, minDepthM: 1.1 },
  ],
};
const PLANTER_UPGRADE_OUTSIDE: ShopPropsSpec = {
  outside: [{ props: [{ prop: 'planterBox', weight: 1 }], pitchM: 1.2, y: 0.28, max: 2, beside: true, minDepthM: 1.0 }],
};
const SHOP_PROPS_UPGRADES: Readonly<Record<string, ShopPropsSpec>> = {
  eatery: HORECA_UPGRADE_OUTSIDE, restaurant: HORECA_UPGRADE_OUTSIDE, cafe: HORECA_UPGRADE_OUTSIDE, coffeeBar: HORECA_UPGRADE_OUTSIDE,
  brownBar: HORECA_UPGRADE_OUTSIDE, pizzeria: HORECA_UPGRADE_OUTSIDE, japanese: PLANTER_UPGRADE_OUTSIDE, asian: PLANTER_UPGRADE_OUTSIDE,
  indian: PLANTER_UPGRADE_OUTSIDE, steakhouse: PLANTER_UPGRADE_OUTSIDE, mexican: HORECA_UPGRADE_OUTSIDE, pancake: HORECA_UPGRADE_OUTSIDE,
  bakery: HORECA_UPGRADE_OUTSIDE, wineShop: PLANTER_UPGRADE_OUTSIDE, hotel: PLANTER_UPGRADE_OUTSIDE, boutique: PLANTER_UPGRADE_OUTSIDE,
  deli: HORECA_UPGRADE_OUTSIDE, gelato: HORECA_UPGRADE_OUTSIDE, chocolatier: PLANTER_UPGRADE_OUTSIDE,
  cocktailBar: PLANTER_UPGRADE_OUTSIDE, furnishing: PLANTER_UPGRADE_OUTSIDE, gallery: PLANTER_UPGRADE_OUTSIDE,
};

/** The template's props: round 1's under `?shopPass=1`, Storefronts 2.0 3D interiors under `?shop3dInteriors=1`, else SHOP_PROPS. */
export const shopPropsFor = (template: string, word?: string): ShopPropsSpec | undefined => {
  if (word && LEATHER_SHOP_NAMES.test(word.trim()) && queerFlagsOn()) return LEATHER_SHOP_PROPS;
  const base = (shopPassOn() ? SHOP_PROPS_PASS[template] : undefined)
    ?? SHOP_PROPS[template]
    // Lane shop-interiors-20261211: under the near-room tier (nearRooms.ts, default) the rooms chunk draws the room, so the
    // Storefronts 2.0 relief props are not drawn in every detailed walls chunk (+744k resident vertices at Kalverstraat).
    ?? (shop3dInteriorsOn() && !nearRoomsOn() ? SHOP_PROPS_3D[template] : undefined)
    ?? (template === 'queerBar' && queerFlagsOn() ? QUEER_BAR_PROPS : undefined);
  const up = shopUpgradesOn() ? SHOP_PROPS_UPGRADES[template] : undefined;
  if (!up) return base;
  if (!base) return up;
  return { ...base, outside: base.outside ?? up.outside };
};

/** Lane shop-interiors-20261211 (`?queerFlags=1`; David 12-11, 14c72c27: "rainbow flags hanging outside explicit queer
 *  bars"): one rainbow flag on a pole out of the wall over the door side of an explicit queer bar (the queerBar
 *  template, OSM lgbtq=primary|only via shopKinds2.ts), its pole at 3.4 m, above the ground storey's fascia on most
 *  Amsterdam fronts. */
export const QUEER_BAR_PROPS: ShopPropsSpec = { outside: [{ props: [{ prop: 'prideFlag', weight: 1 }], pitchM: 1, y: 0.1, z: 3.4, beside: true, max: 1 }] };

/** Owner 2026-12-18 (Mister B, ROB: "leather pride flag and gay pride are important"): a leather and fetish-gear
 *  shop flies the rainbow flag and the leather pride flag, one each side of the door. Off with `?queerFlags=0`. */
export const LEATHER_SHOP_NAMES = /^(mister ?b|rob)( amsterdam)?$|^(gays (& |and )?gadgets|underground fetish)$/i;
export const LEATHER_SHOP_PROPS: ShopPropsSpec = {
  outside: [
    { props: [{ prop: 'prideFlag', weight: 1 }], pitchM: 1, y: 0.1, z: 3.4, beside: true, max: 1 },
    { props: [{ prop: 'leatherFlag', weight: 1 }], pitchM: 1, y: 0.1, z: 3.4, beside: true, max: 1 },
  ],
};

/** The rainbow flag: a pole 1.1 m out of the wall, tipped up 15 degrees, a six-stripe flag 0.9 m long and 0.6 m deep
 *  hanging from it, drawn both sides (a flag is seen from both pavements). 2 + 24 tris. */
function prideFlag(): PropTri[] {
  const m = new Mesh(), STRIPES = ['#e40303', '#ff8c00', '#ffed00', '#008026', '#004dff', '#750787'];
  const up = Math.tan(15 * Math.PI / 180), y0 = -0.1, y1 = 1.1, z = (y: number) => y * up;
  m.strip([0, y0, z(y0)], [0, y1, z(y1)], 0.035, '#d8d8d4', [0, 0, 1]);
  const f0 = 0.15, f1 = 1.05, h = 0.6, sh = h / STRIPES.length;
  STRIPES.forEach((hex, k) => {
    const t0 = z(f0) - k * sh, t1 = z(f1) - k * sh;
    for (const nx of [1, -1] as const) m.quad([0, f0, t0 - sh], [0, f1, t1 - sh], [0, f1, t1], [0, f0, t0], hex, [nx, 0, 0]);
  });
  return m.tris;
}

/** What a prop takes along the wall (m). */
const WIDTH: Record<PropKind, number> = { stylingStation: 0.84, postcardSpinner: 0.62, bike: OMAFIETS_SIZE.lengthM, perpBike: OMAFIETS_SIZE.widthM, windowBike: OMAFIETS_SIZE.lengthM, bakfiets: 2.3, crate: 0.5, bucketTier: 1.2, plant: 0.4, barberStation: 0.8, washBasin: 0.6, counter: 1.1, shelfUnit: 1.4, duckDisplay: 1.8, cheeseRack: 1.8, donerSpit: 1.3, bakeryVitrine: 1.7, bookcase: 1.8, gondolaAisle: 1.8, gondolaAH: 1.9, gondolaJumbo: 1.9, gondolaRed: 1.8, cafeTable: 1.2, garmentRack: 1.6, hemaVitrine: 1.8, feboAutomatiek: 1.8, wokBar: 1.7, ritualsSanctuary: 1.8, pizzaOven: 1.7, fastFoodKiosks: 1.7, pharmacyCross: 1.7, hardwareRack: 1.8, bistroBooth: 1.7, prideFlag: 0.3, leatherFlag: 0.3, cafeBench: 1.15, planterBox: 0.42 };
const PRODUCE_ORDER = Object.keys(PRODUCE) as Produce[];
const HAIR = ['#1d1d1b', '#7a1f2b', '#2b2b2b', '#3a2a22'] as const, PALETTE = ['#d8452f', '#f2b92e', '#3f8f4a', '#ee7f2c', '#7cb342', '#c0392b'] as const;

/** One prop instance's triangles: kinds that vary (colour, produce, blooms) draw from `r`. */
function build(kind: PropKind, r: (k: string) => number, seed: string, i: number, widthM?: number): PropTri[] {
  switch (kind) {
    // Keys vary in the middle, never only in the last character: FNV-1a's top bits barely move on a last-character
    // change (a step of one in the last character moves hash01 by about 1/256), so `h${i}` gave every prop one colour.
    case 'bike': return omafiets(bikeHex(r(`${i}:hue`)));
    case 'perpBike': return omafiets(bikeHex(r(`${i}:hue`)), 'perp');
    // In a room too the outline LOD (coordinator 2026-11-19: whole bikes cost ~50k tris city-wide for little read).
    case 'windowBike': return omafiets(bikeHex(r(`${i}:hue`)), 'window');
    case 'bakfiets': return bakfiets(r(K(`h${i}`, `${i}:box`)) < 0.6 ? '#8a6a44' : '#2f4a36');
    case 'crate': {
      // Neighbours differ: a seeded start, then every third produce of the eight, so a row runs through all of them.
      const p = PRODUCE_ORDER[(Math.floor(r('o') * PRODUCE_ORDER.length) + i * 3) % PRODUCE_ORDER.length];
      return crate(p, r(K(`c${i}`, `${i}:card`)) < 0.6);
    }
    case 'bucketTier': return bucketTier(widthM ?? WIDTH.bucketTier, `${seed}:t${i}`);
    // Lane retail-pass round 3 (`?shopPass=1`): fuller crowns; the same seeded choices.
    case 'plant': {
      if (shopPassOn()) {
        const leaf = ['#3d6b35', '#4f7a3a', '#2f5a30', '#5f8a3a'][Math.floor(r(K(`l${i}`, `${i}:leaf`)) * 4)];
        return plantFull(leaf, r(K(`p${i}`, `${i}:pot`)) < 0.5 ? '#a0522d' : '#d9d4c8', r(K(`t${i}`, `${i}:tall`)) < 0.4, r(K(`b${i}`, `${i}:bloom`)) < 0.45 ? BLOOMS[Math.floor(r(K(`c${i}`, `${i}:hue`)) * BLOOMS.length)] : undefined);
      }
      return r(K(`b${i}`, `${i}:bloom`)) < 0.45 ? plant(BLOOMS[Math.floor(r(K(`c${i}`, `${i}:hue`)) * BLOOMS.length)]) : plant(['#3d6b35', '#4f7a3a', '#2f5a30', '#5f8a3a'][Math.floor(r(K(`l${i}`, `${i}:leaf`)) * 4)], r(K(`p${i}`, `${i}:pot`)) < 0.5 ? '#a0522d' : '#d9d4c8', r(K(`t${i}`, `${i}:tall`)) < 0.4);
    }
    case 'barberStation': return barberStation(HAIR[Math.floor(r(K(`h${i}`, `${i}:chair`)) * HAIR.length)]);
    case 'stylingStation': {
      // Chairs mostly black (the photos), now and then cognac, oxblood or white; the mirror's frame and shelf per salon,
      // the bottles per station.
      const u = r(K(`h${i}`, `${i}:chair`)), chair = u < 0.55 ? '#1b1b1b' : u < 0.7 ? '#2e2c2a' : u < 0.82 ? '#8a5a33' : u < 0.92 ? '#6a1f24' : '#e6e3dc';
      const f = r('frame'), frame = f < 0.45 ? '#161616' : f < 0.65 ? '#b8963e' : f < 0.85 ? '#6b4a2e' : '#efede6';
      const bottles = [0, 1, 2].map(k => PALETTE[Math.floor(r(`${i}:${k}:bottle`) * PALETTE.length)]);
      return stylingStation(chair, frame, r('shelf') < 0.6 ? '#ece8e0' : '#7a5a3a', bottles);
    }
    case 'washBasin': return washBasin();
    case 'postcardSpinner': return postcardSpinner(r, (r('turn') - 0.5) * 1.0);
    case 'counter': return counter(widthM ?? WIDTH.counter, r(K(`h${i}`, `${i}:tone`)) < 0.5 ? '#e8e4dc' : '#2b2724');
    case 'shelfUnit': return shelfUnit(widthM ?? WIDTH.shelfUnit, PALETTE, `${seed}:s${i}`);
    case 'duckDisplay': return duckDisplay(widthM ?? WIDTH.duckDisplay, `${seed}:dk${i}`);
    case 'cheeseRack': return cheeseRack(widthM ?? WIDTH.cheeseRack, `${seed}:ch${i}`);
    case 'donerSpit': return donerSpit();
    case 'bakeryVitrine': return bakeryVitrine(widthM ?? WIDTH.bakeryVitrine, `${seed}:bk${i}`);
    case 'bookcase': return bookcase(widthM ?? WIDTH.bookcase, `${seed}:bc${i}`);
    case 'gondolaAisle': return gondolaAisle(widthM ?? WIDTH.gondolaAisle, '#3b7a57', `${seed}:ga${i}`);
    case 'gondolaAH': return gondolaAisle(widthM ?? WIDTH.gondolaAH, '#00ade6', `${seed}:gah${i}`);
    case 'gondolaJumbo': return gondolaAisle(widthM ?? WIDTH.gondolaJumbo, '#f5b800', `${seed}:gjb${i}`);
    case 'gondolaRed': return gondolaAisle(widthM ?? WIDTH.gondolaRed, '#c8262d', `${seed}:grd${i}`);
    case 'cafeTable': return cafeTable(`${seed}:ct${i}`);
    case 'cafeBench': return cafeBench(['#6e4c2e', '#5a3e26', '#7c5a38', '#3c4a3c'][Math.floor(r(`${i}:wood`) * 4)]);
    case 'planterBox': return planterBox(['#383432', '#9e5436', '#2c3c34', '#4a4642'][Math.floor(r(`${i}:pot`) * 4)], ['#3d6636', '#4a743e', '#2f562e', '#527a44'][Math.floor(r(`${i}:leaf`) * 4)]);
    case 'garmentRack': return garmentRack(widthM ?? WIDTH.garmentRack, `${seed}:gr${i}`);
    case 'hemaVitrine': return hemaVitrine(widthM ?? WIDTH.hemaVitrine);
    case 'feboAutomatiek': return feboAutomatiek(widthM ?? WIDTH.feboAutomatiek);
    case 'wokBar': return wokBar(widthM ?? WIDTH.wokBar);
    case 'ritualsSanctuary': return ritualsSanctuary(widthM ?? WIDTH.ritualsSanctuary, `${seed}:rt${i}`);
    case 'pizzaOven': return pizzaOven(widthM ?? WIDTH.pizzaOven, '#c83228');
    case 'fastFoodKiosks': return fastFoodKiosks(widthM ?? WIDTH.fastFoodKiosks, '#d85c18');
    case 'pharmacyCross': return pharmacyCross(widthM ?? WIDTH.pharmacyCross, '#20a858');
    case 'hardwareRack': return hardwareRack(widthM ?? WIDTH.hardwareRack);
    case 'bistroBooth': return bistroBooth(widthM ?? WIDTH.bistroBooth, `${seed}:bb${i}`);
    // Feedback 515fd246: a real facade flag (flags/flagCloth.ts), its ripple seeded per bar.
    // Its holder 1 m over the old pole's 3.4 m, between the first-floor windows, so the hanging cloth clears the fascia.
    case 'leatherFlag': return facadeFlagTris('leather', r(K(`f${i}`, `${i}:flag`))).map(t => ({ ...t, p: t.p.map(q => [q[0], q[1], q[2] + 1.0]) as PropTri['p'] }));
    case 'prideFlag': return flagClothOn() ? facadeFlagTris('rainbow', r(K(`f${i}`, `${i}:flag`))).map(t => ({ ...t, p: t.p.map(q => [q[0], q[1], q[2] + 1.0]) as PropTri['p'] })) : prideFlag();
  }
}

type OccupiedSpan = { x0: number; x1: number; yMin: number; yMax: number; z: number };
const PAVEMENT_OCCUPANCY_MARGIN_M = 0.06;

function conflictsInYZ(yMin: number, yMax: number, z: number, occ: OccupiedSpan): boolean {
  return z < 1.5 && occ.z < 1.5
    && Math.max(yMin - occ.yMax, occ.yMin - yMax, 0) < 0.45
    && Math.abs(z - occ.z) < 0.25;
}

function subtractOccupiedRuns(
  runs: ReadonlyArray<readonly [number, number]>,
  occupied: ReadonlyArray<OccupiedSpan>,
  yMin: number,
  yMax: number,
  z: number,
): Array<[number, number]> {
  let free: Array<[number, number]> = runs.map(([a, b]) => [a, b]);
  for (const occ of occupied) {
    if (!conflictsInYZ(yMin, yMax, z, occ)) continue;
    const ox0 = occ.x0 - PAVEMENT_OCCUPANCY_MARGIN_M, ox1 = occ.x1 + PAVEMENT_OCCUPANCY_MARGIN_M;
    free = free.flatMap(([r0, r1]) => {
      if (ox1 <= r0 || ox0 >= r1) return [[r0, r1] as [number, number]];
      const next: Array<[number, number]> = [];
      if (ox0 > r0) next.push([r0, ox0]);
      if (ox1 < r1) next.push([ox1, r1]);
      return next;
    });
  }
  return free.filter(([r0, r1]) => r1 - r0 >= 0.3);
}

/** Props on the pavement over the runs (wall metres either side of the door), in the slot frame (x along the wall,
 *  y out, z up from the pavement), seeded by the pand. */
export function outsideProps(spec: ShopPropsSpec, runs: ReadonlyArray<readonly [number, number]>, seed: string, depthM = Infinity): PropTri[] {
  const out: PropTri[] = [];
  const occupied: OccupiedSpan[] = [];
  (spec.outside ?? []).forEach((row, ri) => {
    if (depthM < (row.minDepthM ?? 0) || (row.maxDepthM !== undefined && depthM >= row.maxDepthM)) return;
    const r = (k: string) => hash01(`${seed}:out${ri}:${k}`), total = row.props.reduce((t, p) => t + p.weight, 0);
    const z = row.z ?? 0;
    const yMin = row.perp ? row.perp.wallGapM : Math.min(row.y, row.y + (row.yAlt ?? 0));
    const yMax = row.perp ? row.perp.wallGapM + OMAFIETS_SIZE.lengthM : Math.max(row.y, row.y + (row.yAlt ?? 0));
    if (row.beside) { out.push(...besideRow(row, runs, seed, r, occupied)); return; }
    const freeRuns = subtractOccupiedRuns(runs, occupied, yMin, yMax, z);
    if (!freeRuns.length) return;
    if (row.perp) { out.push(...perpRow(row, row.perp, freeRuns, seed, r, occupied, depthM)); return; }
    if (row.even) { out.push(...evenRow(row, freeRuns, seed, r, occupied)); return; }
    let n = 0;
    for (const [r0, r1] of freeRuns) {
      let x = r0 + 0.05;
      const placed: Array<{ kind: PropKind; x: number }> = [];
      while (n < (row.max ?? 99)) {
        let pick = r(K(`k${n}`, `${n}:kind`)) * total, kind = row.props[0].prop;
        for (const p of row.props) { if ((pick -= p.weight) < 0) { kind = p.prop; break; } }
        // A prop that does not fit the rest of the run gives way to the row's first kind, else the run is full.
        if (x + WIDTH[kind] > r1 + 1e-6 && kind !== 'bucketTier') kind = row.props[0].prop;
        const w = kind === 'bucketTier' ? Math.min(WIDTH.bucketTier, r1 - x - 0.05) : WIDTH[kind];
        if (w < 0.5 || x + w > r1 + 1e-6) break;
        // Side-on bikes park nose to tail, a hand's width apart: packed 0.65 m apart with their wheels through each other they
        // read as a jumble (David 2026-12-18, note a13394c1 Rijwielhandel Oud West). A bakfiets keeps its packed pitch.
        const step = Math.max(row.pitchM, kind === 'bakfiets' ? 0 : kind === 'bike' ? w + 0.12 : w + 0.04);
        const yaw = (r(K(`y${n}`, `${n}:yaw`)) - 0.5) * 2 * (row.yawJitter ?? 0), y = row.y + (n % 2 ? row.yAlt ?? 0 : 0);
        out.push(...posed(build(kind, r, seed, n, w), { x: x + w / 2, y, z, yaw, tilt: row.tilt, mirror: r(K(`m${n}`, `${n}:mirror`)) < (row.mirror ?? 0) }));
        placed.push({ kind, x: x + w / 2 });
        occupied.push({ x0: x, x1: x + w, yMin: y, yMax: y, z });
        // A bike row packs bikes side by side with their wheels overlapping (as parked); every other prop sits its width apart.
        x += kind === 'bike' || kind === 'bakfiets' ? step + Math.max(0, r(K(`g${n}`, `${n}:gap`)) - 0.3) * 0.12 + (kind === 'bakfiets' ? 0.6 : 0) : step;
        n++;
      }
      if (placed.length && row.stand === 'rail') { const a = placed[0].x - 0.6, b = Math.min(r1, placed[placed.length - 1].x + 0.6); if (b - a > 0.4) out.push(...posed(rail(b - a), { x: (a + b) / 2, y: 0.18, z: 0 })); }
      if (placed.length && row.stand === 'skirt') {
        const a = placed[0].x - 0.27, b = placed[placed.length - 1].x + 0.27, zSkirt = z - 0.02, y = row.y + 0.2;
        out.push(...posed([
          { p: [[a, y, 0], [b, y, 0], [b, y, zSkirt]], n: [0, 1, 0], hex: '#3d6b35' }, { p: [[a, y, 0], [b, y, zSkirt], [a, y, zSkirt]], n: [0, 1, 0], hex: '#3d6b35' },
        ], { x: 0, y: 0, z: 0 }));
      }
    }
  });
  return out;
}

/** How far (radians) a bike turns from square to the wall so that its length and bars fit in `roomM` of pavement. */
export function parkingSlant(roomM: number): number {
  const { lengthM: L, widthM: W } = OMAFIETS_SIZE;
  if (roomM >= L) return 0;
  // L cos a + W sin a = room, the root on the far side of the diagonal.
  return Math.min(Math.PI / 2, Math.atan2(W, L) + Math.acos(Math.min(1, Math.max(W, roomM) / Math.hypot(L, W))));
}

/** Bikes parked perpendicular to the wall (lane shop-bikes-perp): per run a cluster about `pitchM` apart, centred with
 *  a seeded shift, every run that fits one getting at least one; hoops across the pavement between pairs. Where `depthM`
 *  is short of a bike's length the whole row slants (parkingSlant). */
function perpRow(row: OutsideRow, perp: NonNullable<OutsideRow['perp']>, runs: ReadonlyArray<readonly [number, number]>, seed: string, r: (k: string) => number, occupied: OccupiedSpan[], depthM: number): PropTri[] {
  const out: PropTri[] = [], kind = row.props[0].prop, L = OMAFIETS_SIZE.lengthM, W = OMAFIETS_SIZE.widthM, jitter = row.yawJitter ?? 0;
  const slant = parkingSlant(depthM - perp.wallGapM - perp.kerbM), side = r('slant') < 0.5 ? -1 : 1, reach = (L * Math.cos(slant) + W * Math.sin(slant)) / 2, pitchM = row.pitchM / Math.cos(slant);
  // A bike's half-extent along the wall: half its bars, plus half its length swung by the slant and the largest yaw jitter.
  const half = (W / 2) * Math.cos(slant) + (L / 2) * Math.sin(Math.min(Math.PI / 2, slant + jitter));
  const usable = runs.map(([r0, r1]) => [r0 + perp.clearM + half, r1 - perp.clearM - half] as const);
  const fits = usable.map(([a, b]) => (b >= a ? Math.floor((b - a) / pitchM + 1e-9) + 1 : 0));
  const allowed = Math.min(row.max ?? 99, Math.max(1, Math.floor(runs.reduce((t, [r0, r1]) => t + r1 - r0, 0) / perp.perRunM)));
  // One for each run that fits one, then the rest one at a time to the run with the most room per bike.
  const want = fits.map((f): number => (f > 0 ? 1 : 0));
  while (want.reduce((t, k) => t + k, 0) > allowed) want[want.lastIndexOf(1)] = 0;
  for (;;) {
    if (want.reduce((t, k) => t + k, 0) >= allowed) break;
    let best = -1;
    for (let i = 0; i < want.length; i++) if (want[i] < fits[i] && (best < 0 || fits[i] / (want[i] + 1) > fits[best] / (want[best] + 1))) best = i;
    if (best < 0) break;
    want[best]++;
  }
  let n = 0;
  const z = row.z ?? 0;
  usable.forEach(([a, b], ri) => {
    const k = want[ri];
    if (!k) return;
    const span = (k - 1) * pitchM, slack = Math.max(0, b - a - span), x0 = a + slack * (0.5 + (r(`${ri}:shift`) - 0.5) * 0.6), xs: number[] = [];
    for (let j = 0; j < k; j++, n++) {
      const x = x0 + j * pitchM + (k > 1 ? (r(`${n}:slack`) - 0.5) * 0.06 : 0), back = r(`${n}:back`) < perp.backedIn;
      // Front wheel (-x in the bike's frame) to the wall: yaw +90 degrees; backed in: -90, the rear wheel to it.
      const yaw = (back ? -1 : 1) * Math.PI / 2 + side * slant + (r(`${n}:yaw`) - 0.5) * 2 * jitter;
      out.push(...posed(build(kind, r, seed, n), { x, y: perp.wallGapM + reach, z, yaw }));
      occupied.push({ x0: x - half, x1: x + half, yMin: perp.wallGapM, yMax: perp.wallGapM + 2 * reach, z });
      xs.push(x);
    }
    if (row.stand === 'hoops') for (let h = 0; h + 1 < xs.length; h += 2) {
      // A hoop across the pavement between each pair, its middle where the bikes lean .
      out.push(...posed(bikeRack(undefined, true), { x: (xs[h] + xs[h + 1]) / 2, y: perp.wallGapM + reach * 0.6, z: 0, yaw: Math.PI / 2 + side * slant }));
    }
  });
  return out;
}

/** Props beside the door (lane postcard-spinner): per run one at its door-side end (a lone run, no door: both ends if it
 *  is long enough), the longest run always, the others with a seeded chance, at most `max`. */
function besideRow(row: OutsideRow, runs: ReadonlyArray<readonly [number, number]>, seed: string, r: (k: string) => number, occupied: OccupiedSpan[]): PropTri[] {
  const out: PropTri[] = [], kind = row.props[0].prop, w = WIDTH[kind], gap = 0.1;
  const spots: Array<{ x: number; len: number }> = [];
  runs.forEach(([r0, r1], ri) => {
    if (r1 - r0 < w + 2 * gap) return;
    if (runs.length === 1) { spots.push({ x: r0 + gap + w / 2, len: r1 - r0 }); if (r1 - r0 > 2 * w + 1.2) spots.push({ x: r1 - gap - w / 2, len: r1 - r0 }); }
    else spots.push({ x: ri < runs.length / 2 ? r1 - gap - w / 2 : r0 + gap + w / 2, len: r1 - r0 });
  });
  const longest = Math.max(0, ...spots.map(s => s.len));
  const z = row.z ?? 0;
  let n = 0;
  for (const s of spots) {
    if (n >= (row.max ?? 99)) break;
    if (s.len < longest && r(K(`b${n}`, `${n}:skip`)) > 0.6) continue;
    const y = row.y + (r(K(`y${n}`, `${n}:out`)) - 0.5) * 0.2;
    const x0 = s.x - w / 2, x1 = s.x + w / 2;
    const overlaps = occupied.some(occ =>
      conflictsInYZ(y, y, z, occ)
      && x1 + PAVEMENT_OCCUPANCY_MARGIN_M > occ.x0
      && x0 - PAVEMENT_OCCUPANCY_MARGIN_M < occ.x1
    );
    if (overlaps) continue;
    out.push(...posed(build(kind, r, seed, n), { x: s.x, y, z }));
    occupied.push({ x0, x1, yMin: y, yMax: y, z });
    n++;
  }
  return out;
}

/** A row spread evenly over each whole run (lane shop-bikes): as many props as fit about `pitchM` apart, first and
 *  last at the run's ends, at most `max` over the front shared out by run length; hoops behind, one per two props. */
function evenRow(row: OutsideRow, runs: ReadonlyArray<readonly [number, number]>, seed: string, r: (k: string) => number, occupied: OccupiedSpan[]): PropTri[] {
  const out: PropTri[] = [], kind = row.props[0].prop, w = WIDTH[kind];
  const fits = runs.map(([r0, r1]) => (r1 - r0 >= w ? Math.floor((r1 - r0 - w) / row.pitchM + 1e-9) + 1 : 0));
  // Over the cap, trim the run with the most props first (breaking ties on the shorter run), so props stay spread or pick the roomiest bay.
  const want = fits.slice();
  while (want.reduce((t, k) => t + k, 0) > (row.max ?? 99)) {
    let drop = 0;
    for (let i = 1; i < want.length; i++) {
      if (want[i] > want[drop] || (want[i] === want[drop] && runs[i][1] - runs[i][0] < runs[drop][1] - runs[drop][0])) drop = i;
    }
    want[drop]--;
  }
  let n = 0;
  const z = row.z ?? 0;
  runs.forEach(([r0, r1], ri) => {
    const k = want[ri];
    if (!k) return;
    const step = k > 1 ? (r1 - r0 - w) / (k - 1) : 0, xs: number[] = [];
    for (let j = 0; j < k; j++, n++) {
      // Seeded: a few centimetres of slack along, the line (front or back), a little turn, and now and then end for end.
      const slack = Math.min(0.08, Math.max(0, step - 0.5) / 2), x = k > 1 ? r0 + w / 2 + j * step + (r(`${n}:slack`) - 0.5) * 2 * slack * (j > 0 && j < k - 1 ? 1 : 0) : (r0 + r1) / 2;
      const y = row.y + (j % 2 ? row.yAlt ?? 0 : 0), yaw = (r(`${n}:yaw`) - 0.5) * 2 * (row.yawJitter ?? 0);
      out.push(...posed(build(kind, r, seed, n), { x, y, z, yaw, tilt: row.tilt, mirror: r(`${n}:mirror`) < (row.mirror ?? 0) }));
      occupied.push({ x0: x - w / 2, x1: x + w / 2, yMin: y, yMax: y, z });
      xs.push(x);
    }
    if (row.stand === 'hoops') {
      // Hoops (the street-furniture rack) behind the line, one per two bikes, evenly between the first and the last.
      const hoops = Math.max(1, Math.ceil(k / 2)), a = xs[0], b = xs[xs.length - 1];
      for (let h = 0; h < hoops; h++) out.push(...posed(bikeRack(), { x: hoops > 1 ? a + (b - a) * h / (hoops - 1) : (a + b) / 2, y: 0.15, z: 0 }));
    }
  });
  return out;
}

/** Props behind the glass of one bay [c0, c1] (wall metres), in the slot frame with y = -depth (into the shop), seeded
 *  by pand and bay: each bay draws its own count, order, spacing and colours. */
export function insideProps(spec: ShopPropsSpec, c0: number, c1: number, seed: string, bay: number): Array<{ tris: PropTri[]; depth: number }> {
  const out: Array<{ tris: PropTri[]; depth: number }> = [], r = (k: string) => hash01(`${seed}:bay${bay}:${k}`);
  const items = spec.insideVariants?.length ? spec.insideVariants[Math.floor(hash01(`${seed}:var`) * spec.insideVariants.length)] : (spec.inside ?? []);
  let room = c1 - c0 - 0.1, n = 0;
  for (const [ii, item] of items.entries()) {
    const w = item.widthM ?? WIDTH[item.prop];
    const want = item.count[0] + Math.floor(r(K(`n${ii}`, `${ii}:count`)) * (item.count[1] - item.count[0] + 1));
    const fit = Math.max(0, Math.min(want, Math.floor(room / (w * 0.75))));
    for (let j = 0; j < fit; j++, n++) {
      const depth = item.depth[0] + r(K(`d${ii}:${j}`, `${ii}:${j}:depth`)) * (item.depth[1] - item.depth[0]);
      // Spread along the bay, each slot jittered: the shift that keeps two windows of one shop from matching.
      const slot = (c1 - c0) / fit, x = c0 + slot * (j + 0.5) + (r(K(`x${ii}:${j}`, `${ii}:${j}:x`)) - 0.5) * Math.max(0, slot - w) * 0.9;
      const yaw = (item.yaw ?? 0) * (r(K(`s${ii}:${j}`, `${ii}:${j}:side`)) < 0.5 ? -1 : 1) + (r(K(`y${ii}:${j}`, `${ii}:${j}:yaw`)) - 0.5) * 2 * (item.yawJitter ?? 0);
      out.push({ tris: posed(build(item.prop, r, `${seed}:bay${bay}`, n, item.widthM), { x, y: 0, z: item.z ?? 0, yaw, k: item.k ?? 1, mirror: r(K(`m${ii}:${j}`, `${ii}:${j}:mirror`)) < (item.mirror ?? 0) }), depth });
    }
    room -= fit * w * 0.75;
  }
  return out;
}
