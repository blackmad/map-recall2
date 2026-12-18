/**
 * The delivery round (design rethink 2026-12-17, "Delivery round in detail";
 * David: "no clock"). A round is one shift for an oliebollen stand: four
 * orders on a paper ticket, each an address the rider has to find from street
 * signs and memory. There is no arrow beyond the Apprentice level and no
 * clock: the bag cools with detour, not with time.
 *
 * This module is the round's rules, with no canvas, DOM or game in it:
 * decoding the corner extract (scripts/delivery/build-delivery-corners.ts),
 * dealing a ticket, the address line, warmth, the grade an order files into
 * the review store, and "Ask the way" in words. deliveryRuntime.ts wires it
 * into the ride behind `?delivery=1`.
 */

export const DELIVERY_CORNERS_VERSION = 1;
export const DELIVERY_CORNERS_FILE = 'delivery-corners.json';

/** The extract: names by index, corners as [street, cross, lat·1e5, lng·1e5, buurt]. */
export interface DeliveryCornersFile {
  version: number;
  streets: string[];
  buurts: string[];
  corners: Array<[number, number, number, number, number]>;
}

/** Where two signed streets meet. `a` and `b` are in name order. */
export interface Corner { a: string; b: string; lat: number; lng: number; buurt: string }

export function decodeCorners(file: DeliveryCornersFile | null | undefined): Corner[] {
  if (!file || file.version !== DELIVERY_CORNERS_VERSION || !Array.isArray(file.corners)) return [];
  const out: Corner[] = [];
  for (const [a, b, lat, lng, buurt] of file.corners) {
    const nameA = file.streets[a];
    const nameB = file.streets[b];
    if (!nameA || !nameB) continue;
    out.push({ a: nameA, b: nameB, lat: lat / 1e5, lng: lng / 1e5, buurt: file.buurts[buurt] || '' });
  }
  return out;
}

/** An oliebollen stand: a square the round starts from. */
export interface Stand { id: string; name: string; lat: number; lng: number }

/** Squares in and around the centre, each with streets of every kind within a kilometre. */
export const STANDS: readonly Stand[] = [
  { id: 'stand-noordermarkt', name: 'Noordermarkt', lat: 52.37906, lng: 4.88620 },
  { id: 'stand-westermarkt', name: 'Westermarkt', lat: 52.37440, lng: 4.88390 },
  { id: 'stand-nieuwmarkt', name: 'Nieuwmarkt', lat: 52.37260, lng: 4.90040 },
  { id: 'stand-spui', name: 'Spui', lat: 52.36870, lng: 4.88980 },
  { id: 'stand-leidseplein', name: 'Leidseplein', lat: 52.36400, lng: 4.88250 },
  { id: 'stand-rembrandtplein', name: 'Rembrandtplein', lat: 52.36600, lng: 4.89670 },
  { id: 'stand-waterlooplein', name: 'Waterlooplein', lat: 52.36720, lng: 4.90250 },
  { id: 'stand-albert-cuyp', name: 'Albert Cuypmarkt', lat: 52.35620, lng: 4.89430 },
];

export type Familiarity = 'due' | 'new' | 'half' | 'known';

/** What the review store says about street names (recallStore routeMastery / routeReviewDue). */
export interface StreetKnowledge {
  mastery: Readonly<Record<string, number>>;
  due: Readonly<Record<string, true>>;
}

/** Mastery at or above this is a street the rider knows; above zero and below it, half known. */
export const KNOWN_MASTERY = 0.75;

export function familiarity(name: string, knowledge: StreetKnowledge): Familiarity {
  if (knowledge.due[name]) return 'due';
  const mastery = knowledge.mastery[name] ?? 0;
  if (mastery <= 0) return 'new';
  return mastery >= KNOWN_MASTERY ? 'known' : 'half';
}

/**
 * How an order is written. A street the rider has met is given with its
 * corner ("Elandsgracht, corner Prinsengracht"); a street never met is given
 * with its buurt, and ridden at Apprentice (the needle shows), so a first
 * meeting teaches and never tests.
 */
export type AddressForm = 'corner' | 'buurt';

export interface Order {
  id: string;
  /** The street the order tests. */
  street: string;
  /** The cross street that marks the door. */
  cross: string;
  buurt: string;
  lat: number;
  lng: number;
  familiarity: Familiarity;
  form: AddressForm;
}

/** Apprentice shows the needle; Courier does not. */
export type Assist = 'apprentice' | 'courier';

export function assistFor(order: Pick<Order, 'familiarity'>): Assist {
  return order.familiarity === 'new' ? 'apprentice' : 'courier';
}

export interface AddressSay {
  corner: (street: string, cross: string) => string;
  inBuurt: (street: string, buurt: string) => string;
}

export function addressLine(order: Pick<Order, 'street' | 'cross' | 'buurt' | 'form'>, say: AddressSay): string {
  return order.form === 'buurt' && order.buurt ? say.inBuurt(order.street, order.buurt) : say.corner(order.street, order.cross);
}

export function metresBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const dy = (a.lat - b.lat) * 111_320;
  const dx = (a.lng - b.lng) * 111_320 * Math.cos(((a.lat + b.lat) / 2) * Math.PI / 180);
  return Math.hypot(dx, dy);
}

export interface DealOptions {
  count?: number;
  /** Orders lie this far from the stand, in a straight line. */
  minM?: number;
  maxM?: number;
  /** No two doors closer than this. */
  spacingM?: number;
}

/** The ticket's mix, in the order a ticket is filled. */
const WANT: readonly Familiarity[] = ['due', 'half', 'half', 'new'];

/**
 * Four orders around a stand: one street due for review, two half known, and
 * one new street whose cross street the rider already knows (so the corner is
 * findable). An empty kind is filled from the others, closest first in the
 * order of WANT. Streets are never repeated on a ticket. `rand` is [0, 1).
 */
export function dealTicket(
  corners: readonly Corner[],
  stand: { lat: number; lng: number },
  knowledge: StreetKnowledge,
  rand: () => number,
  options: DealOptions = {},
): Order[] {
  const count = options.count ?? 4;
  const minM = options.minM ?? 250;
  const maxM = options.maxM ?? 1100;
  const spacingM = options.spacingM ?? 150;
  type Candidate = Order & { score: number };
  const byKind = new Map<Familiarity, Candidate[]>();
  for (const corner of corners) {
    const d = metresBetween(corner, stand);
    if (d < minM || d > maxM) continue;
    for (const [street, cross] of [[corner.a, corner.b], [corner.b, corner.a]] as const) {
      const fam = familiarity(street, knowledge);
      const crossFam = familiarity(cross, knowledge);
      // A new street is dealt at a corner the rider can find; a fresh profile, which knows no
      // corner, still gets new streets (Apprentice shows the needle), after any findable one.
      const unfindable = fam === 'new' && crossFam === 'new' ? 1 : 0;
      const form: AddressForm = fam === 'new' ? 'buurt' : 'corner';
      const list = byKind.get(fam) ?? [];
      list.push({
        id: `${street}|${cross}`, street, cross, buurt: corner.buurt, lat: corner.lat, lng: corner.lng,
        familiarity: fam, form, score: rand() + unfindable,
      });
      byKind.set(fam, list);
    }
  }
  for (const list of byKind.values()) list.sort((x, y) => x.score - y.score);

  const picked: Order[] = [];
  const usedStreets = new Set<string>();
  const fits = (c: Candidate) => !usedStreets.has(c.street) && !usedStreets.has(c.cross)
    && picked.every(order => metresBetween(order, c) >= spacingM);
  const take = (kind: Familiarity): boolean => {
    const found = (byKind.get(kind) ?? []).find(fits);
    if (!found) return false;
    const { score: _score, ...order } = found;
    picked.push(order);
    usedStreets.add(order.street);
    return true;
  };
  for (const kind of WANT.slice(0, count)) {
    if (take(kind)) continue;
    // Fill from the nearest kind that still has a fit: half, then known, then due, then new.
    for (const fallback of ['half', 'known', 'due', 'new'] as const) if (take(fallback)) break;
  }
  return picked.slice(0, count);
}

export type Warmth = 'hot' | 'warm' | 'cold';

/** The bag stays hot up to this many times the shortest way, warm up to WARM_RATIO, cold beyond. */
export const HOT_RATIO = 1.3;
export const WARM_RATIO = 2;
const STEPS: readonly Warmth[] = ['hot', 'warm', 'cold'];

export interface WarmthInput {
  riddenM: number;
  shortestM: number;
  /** "Ask the way" was used: one warmth step. */
  askedWay?: boolean;
  /** "Show me" was used: the order arrives cold. */
  shownRoute?: boolean;
}

/** Detour ratio: ridden over the shortest way from where the order was taken. */
export function detourRatio(riddenM: number, shortestM: number): number {
  if (!(shortestM > 0)) return 1;
  return Math.max(1, riddenM / shortestM);
}

export function warmthOf(input: WarmthInput): Warmth {
  if (input.shownRoute) return 'cold';
  const ratio = detourRatio(input.riddenM, input.shortestM);
  let step = ratio <= HOT_RATIO ? 0 : ratio <= WARM_RATIO ? 1 : 2;
  if (input.askedWay) step += 1;
  return STEPS[Math.min(2, step)];
}

/** 0 (hot) .. 1 (cold): how far the bag has cooled, for the meter. */
export function coolness(input: WarmthInput): number {
  if (input.shownRoute) return 1;
  const ratio = detourRatio(input.riddenM, input.shortestM);
  const base = ratio <= HOT_RATIO ? (ratio - 1) / (HOT_RATIO - 1) / 3
    : ratio <= WARM_RATIO ? 1 / 3 + (ratio - HOT_RATIO) / (WARM_RATIO - HOT_RATIO) / 3
    : 2 / 3 + Math.min(1, (ratio - WARM_RATIO) / WARM_RATIO) / 3;
  return Math.min(1, base + (input.askedWay ? 1 / 3 : 0));
}

/**
 * What an order files into the review store for its street: a hot arrival is
 * a clean recall, warm or asked is a hard recall, shown is exposure only. A
 * street met for the first time (Apprentice, needle on) is exposure too.
 */
export type OrderGrade = 'clean' | 'hard' | 'exposure';

export function gradeFor(warmth: Warmth, help: { askedWay?: boolean; shownRoute?: boolean }, assist: Assist): OrderGrade {
  if (help.shownRoute || assist === 'apprentice') return 'exposure';
  if (warmth === 'hot' && !help.askedWay) return 'clean';
  return warmth === 'cold' ? 'exposure' : 'hard';
}

/** The three help steps, in order. */
export type HelpStep = 'buurt' | 'ask' | 'show';
export const HELP_STEPS: readonly HelpStep[] = ['buurt', 'ask', 'show'];

/** The next help step after those used, or null when all three are spent. */
export function nextHelp(used: readonly HelpStep[]): HelpStep | null {
  return HELP_STEPS.find(step => !used.includes(step)) ?? null;
}

/** A point along the route ahead, with the street it is on ('' where unnamed). */
export interface RouteSample { x: number; y: number; name: string }

export type Turn = 'left' | 'right' | 'straight';
export interface Direction { turn: Turn; name: string; afterM: number }

/** Turns sharper than this read as left or right; gentler ones carry on. */
const TURN_DEG = 32;

/**
 * "Ask the way": the next turns along the route ahead, in words. `samples`
 * run from the rider to the door, evenly spaced `stepM` apart, in world
 * coordinates with y pointing south. A run of one name shorter than
 * `minRunM` (a bridge deck, a kink) is folded into its neighbours.
 */
export function directions(samples: readonly RouteSample[], stepM: number, { max = 3, minRunM = 25 } = {}): Direction[] {
  if (samples.length < 3) return [];
  type Run = { name: string; from: number; to: number };
  const runs: Run[] = [];
  for (let i = 0; i < samples.length; i++) {
    const name = samples[i].name;
    const last = runs[runs.length - 1];
    if (last && (last.name === name || !name)) last.to = i;
    else runs.push({ name, from: i, to: i });
  }
  // Fold short runs into the one before.
  const kept: Run[] = [];
  for (const run of runs) {
    const prev = kept[kept.length - 1];
    if (prev && (run.to - run.from) * stepM < minRunM && run !== runs[runs.length - 1]) { prev.to = run.to; continue; }
    if (prev && prev.name === run.name) { prev.to = run.to; continue; }
    kept.push({ ...run });
  }
  const heading = (from: number, to: number) => {
    const a = samples[Math.max(0, Math.min(samples.length - 1, from))];
    const b = samples[Math.max(0, Math.min(samples.length - 1, to))];
    return Math.atan2(b.y - a.y, b.x - a.x);
  };
  const look = Math.max(1, Math.round(20 / stepM));
  const out: Direction[] = [];
  for (let k = 1; k < kept.length && out.length < max; k++) {
    const at = kept[k].from;
    const before = heading(at - look, at);
    const after = heading(at, at + look);
    let delta = (after - before) * 180 / Math.PI;
    while (delta > 180) delta -= 360;
    while (delta < -180) delta += 360;
    // y points south, so a positive turn is clockwise: to the right.
    const turn: Turn = Math.abs(delta) < TURN_DEG ? 'straight' : delta > 0 ? 'right' : 'left';
    out.push({ turn, name: kept[k].name, afterM: Math.round(at * stepM) });
  }
  return out;
}

export interface DirectionsSay {
  left: (name: string) => string;
  right: (name: string) => string;
  straight: (name: string) => string;
  then: string;
  arrive: string;
}

/** The passer-by's answer: the first two turns, then "and you're there" when that is all. */
export function sayDirections(steps: readonly Direction[], say: DirectionsSay): string {
  if (!steps.length) return say.arrive;
  const words = steps.slice(0, 2).map(step => say[step.turn](step.name));
  return words.join(say.then) + (steps.length <= 2 ? say.then + say.arrive : '');
}

/** One delivered order, as the round remembers it. */
export interface OrderResult {
  order: Order;
  warmth: Warmth;
  grade: OrderGrade;
  riddenM: number;
  shortestM: number;
  help: HelpStep[];
}

export interface RoundSummary {
  delivered: number;
  hot: number;
  warm: number;
  cold: number;
  /** Streets that earned a sign: delivered hot or warm without being shown. */
  signs: string[];
  /** Sum ridden over sum shortest, across the round. */
  detour: number;
}

export function roundSummary(results: readonly OrderResult[]): RoundSummary {
  let ridden = 0, shortest = 0;
  const signs: string[] = [];
  for (const result of results) {
    ridden += result.riddenM;
    shortest += result.shortestM;
    if (result.grade === 'clean' || result.grade === 'hard') signs.push(result.order.street);
  }
  return {
    delivered: results.length,
    hot: results.filter(r => r.warmth === 'hot').length,
    warm: results.filter(r => r.warmth === 'warm').length,
    cold: results.filter(r => r.warmth === 'cold').length,
    signs,
    detour: shortest > 0 ? Math.max(1, Math.round((ridden / shortest) * 100) / 100) : 1,
  };
}

/** `?delivery=1` turns the round on (off by default while David plays it). */
export function deliveryEnabled(search: string): boolean {
  return new URLSearchParams(search).get('delivery') === '1';
}

/** A small seeded random for repeatable tickets in tests and screenshots (mulberry32). */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The stand for a round: the one nearest `near` (the rider's last door), else one by the seed. */
export function pickStand(near: { lat: number; lng: number } | null, rand: () => number): Stand {
  if (near) {
    return [...STANDS].sort((x, y) => metresBetween(x, near) - metresBetween(y, near))[0];
  }
  return STANDS[Math.floor(rand() * STANDS.length) % STANDS.length];
}

/**
 * Warmer or colder (David, 2026-12-18: "a hot/cold viz to know if I'm going the right way", never an arrow).
 * Every `stepM` ridden, the straight-line distance to the door is compared with the last reading: closer by more
 * than `deadM` is warmer, further is colder, otherwise no closer. Judging by ride distance, not time, keeps a
 * rider who stops at a light on the last word.
 */
export type Trend = 'warmer' | 'colder' | 'steady';
export interface TrendState { refM: number; refRiddenM: number; trend: Trend }

export function nextTrend(
  prev: TrendState | null,
  distM: number,
  riddenM: number,
  { stepM = 30, deadM = 6 }: { stepM?: number; deadM?: number } = {},
): TrendState {
  if (!prev) return { refM: distM, refRiddenM: riddenM, trend: 'steady' };
  if (riddenM - prev.refRiddenM < stepM) return prev;
  const delta = distM - prev.refM;
  const trend: Trend = delta < -deadM ? 'warmer' : delta > deadM ? 'colder' : 'steady';
  return { refM: distM, refRiddenM: riddenM, trend };
}
