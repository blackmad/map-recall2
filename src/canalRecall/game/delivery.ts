/**
 * The delivery shift (gameplay pass 3, 2026-12-22; David on the first version's
 * dispatch card: "doesn't feel like a game at all"). One bag at a time: an
 * address, a line of directions a local would give, and the corner signs. No
 * card to pick from, no needle until asked for, no clock.
 *
 * This module is the shift's rules, with no canvas, DOM or game in it:
 * decoding the corner extract (scripts/delivery/build-delivery-corners.ts),
 * dealing the next bag, the local's directions, the help steps, and the grade
 * an order files into the review store. deliveryRuntime.ts wires it into the
 * ride behind `?delivery=1`.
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
}

export function metresBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const dy = (a.lat - b.lat) * 111_320;
  const dx = (a.lng - b.lng) * 111_320 * Math.cos(((a.lat + b.lat) / 2) * Math.PI / 180);
  return Math.hypot(dx, dy);
}

/** Doors in one shift. */
export const SHIFT_DOORS = 4;

/** What each door of a shift asks for: something due, two half known, something new. */
const WANT: readonly Familiarity[] = ['due', 'half', 'half', 'new'];
/** How far each door lies from where the bag is handed over, straight line, metres: the first is close by. */
const LEG_M: ReadonlyArray<readonly [number, number]> = [[220, 420], [250, 550], [300, 700], [300, 800]];

/** At how many corners each street is signed: a long through street has many, an alley one or two. */
export function streetWeights(corners: readonly Corner[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const { a, b } of corners) for (const name of [a, b]) out.set(name, (out.get(name) ?? 0) + 1);
  return out;
}
/** A street signed at this many corners is one a local steers by. */
export const BIG_STREET_CORNERS = 5;

export interface DealInput {
  corners: readonly Corner[];
  weights: ReadonlyMap<string, number>;
  /** Where the rider stands. */
  at: { lat: number; lng: number };
  /** Doors already dealt this shift. */
  index: number;
  knowledge: StreetKnowledge;
  /** Streets this shift has used, as an address or its corner. */
  used: ReadonlySet<string>;
  rand: () => number;
}

/**
 * The next bag, dealt from where the rider stands. The door's index picks the
 * distance and the kind of street wanted; an empty kind falls back to the
 * others. Among equals, a door is likelier where its cross street is known or
 * big, so the corner can be found. Null when no corner is in reach.
 */
export function dealOrder({ corners, weights, at, index, knowledge, used, rand }: DealInput): Order | null {
  const [minM, maxM] = LEG_M[Math.min(index, LEG_M.length - 1)];
  // Nothing in this ring (the edge of the extract): widen it before giving up.
  for (const reach of [maxM, maxM * 2]) {
    const best = new Map<Familiarity, { score: number; order: Order }>();
    for (const corner of corners) {
      const d = metresBetween(corner, at);
      if (d < minM || d > reach) continue;
      for (const [street, cross] of [[corner.a, corner.b], [corner.b, corner.a]] as const) {
        if (used.has(street) || used.has(cross)) continue;
        const fam = familiarity(street, knowledge);
        const findable = familiarity(cross, knowledge) !== 'new' || (weights.get(cross) ?? 0) >= BIG_STREET_CORNERS;
        const score = rand() + (findable ? 0 : 1);
        if (score >= (best.get(fam)?.score ?? Infinity)) continue;
        best.set(fam, { score, order: {
          id: `${street}|${cross}`, street, cross, buurt: corner.buurt, lat: corner.lat, lng: corner.lng, familiarity: fam,
        } });
      }
    }
    for (const kind of [WANT[index % WANT.length], 'half', 'known', 'due', 'new'] as const) {
      const found = best.get(kind);
      if (found) return found.order;
    }
  }
  return null;
}

export type Warmth = 'hot' | 'warm' | 'cold';

/** How warm the bag arrives, by the detour ridden and the help used. The rider only sees it as the tip.
 *  It stays hot up to this many times the shortest way, warm up to WARM_RATIO, cold beyond. */
export const HOT_RATIO = 1.3;
export const WARM_RATIO = 2;
const STEPS: readonly Warmth[] = ['hot', 'warm', 'cold'];

export interface WarmthInput {
  riddenM: number;
  shortestM: number;
  /** The help steps used: asking again is free, the lit area is one warmth step, the needle delivers cold. */
  help?: readonly HelpStep[];
}

/** Detour ratio: ridden over the shortest way from where the order was taken. */
export function detourRatio(riddenM: number, shortestM: number): number {
  if (!(shortestM > 0)) return 1;
  return Math.max(1, riddenM / shortestM);
}

export function warmthOf(input: WarmthInput): Warmth {
  if (input.help?.includes('needle')) return 'cold';
  const ratio = detourRatio(input.riddenM, input.shortestM);
  let step = ratio <= HOT_RATIO ? 0 : ratio <= WARM_RATIO ? 1 : 2;
  if (input.help?.includes('area')) step += 1;
  return STEPS[Math.min(2, step)];
}

/**
 * What a door files into the review store for its street. Found without the
 * needle it is recalled: clean when it came straight from memory, else a helped
 * recall, and its sign goes on the wall. With the needle it was only shown.
 */
export type OrderGrade = 'clean' | 'hard' | 'exposure';

export function gradeFor(warmth: Warmth, help: readonly HelpStep[], fam: Familiarity): OrderGrade {
  if (help.includes('needle')) return 'exposure';
  return warmth === 'hot' && !help.length && fam !== 'new' ? 'clean' : 'hard';
}

/** The three help steps, in order: the way from here in words, the area lit on the minimap, the needle. */
export type HelpStep = 'ask' | 'area' | 'needle';
export const HELP_STEPS: readonly HelpStep[] = ['ask', 'area', 'needle'];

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

/** A stretch of the route on one street, as sample indices. */
interface StreetRun { name: string; from: number; to: number }

/** The route as streets; a run shorter than `minRunM` (a bridge deck, a kink) is folded into the one before. */
function streetRuns(samples: readonly RouteSample[], stepM: number, minRunM: number): StreetRun[] {
  const runs: StreetRun[] = [];
  for (let i = 0; i < samples.length; i++) {
    const name = samples[i].name;
    const last = runs[runs.length - 1];
    if (last && (last.name === name || !name)) last.to = i;
    else runs.push({ name, from: i, to: i });
  }
  const kept: StreetRun[] = [];
  for (const run of runs) {
    const prev = kept[kept.length - 1];
    if (prev && (run.to - run.from) * stepM < minRunM && run !== runs[runs.length - 1]) { prev.to = run.to; continue; }
    if (prev && prev.name === run.name) { prev.to = run.to; continue; }
    kept.push({ ...run });
  }
  return kept;
}

/**
 * "Ask the way": the next turns along the route ahead, in words. `samples`
 * run from the rider to the door, evenly spaced `stepM` apart, in world
 * coordinates with y pointing south.
 */
export function directions(samples: readonly RouteSample[], stepM: number, { max = 3, minRunM = 25 } = {}): Direction[] {
  if (samples.length < 3) return [];
  const kept = streetRuns(samples, stepM, minRunM);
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

/** A signed corner in the samples' coordinates. */
export interface RouteCorner { a: string; b: string; x: number; y: number }

/** One street a local would name on the way: ridden along, or crossed. */
export interface WayMark { how: 'along' | 'over'; name: string }
export interface LocalWay {
  marks: WayMark[];
  /** The street the door's street is a side street of; '' when the route starts on the door's street. */
  off: string;
}

/** A corner this close to the route is one the rider passes through, metres. */
const CORNER_ON_ROUTE_M = 14;

/**
 * The way a local gives it: at most `max` big streets, in riding order, and
 * the street the address is off. Big is by signed corners, so the marks are
 * streets the rider will need again, not every alley on the way.
 */
export function localWay(
  samples: readonly RouteSample[],
  stepM: number,
  pxPerM: number,
  corners: readonly RouteCorner[],
  weights: ReadonlyMap<string, number>,
  dest: string,
  max = 2,
): LocalWay {
  const runs = streetRuns(samples, stepM, 25).filter(run => run.name);
  const off = [...runs].reverse().find(run => run.name !== dest)?.name ?? '';
  const ridden = new Set(runs.map(run => run.name));
  type Candidate = WayMark & { at: number; score: number };
  const found = new Map<string, Candidate>();
  const offer = (c: Candidate) => {
    if (!c.name || c.name === dest || c.name === off) return;
    const had = found.get(c.name);
    if (!had || c.score > had.score) found.set(c.name, c);
  };
  runs.forEach((run, i) => {
    const lengthM = (run.to - run.from) * stepM;
    // The street the rider already stands on is worth naming only when it is ridden for a while.
    if (i === 0 && lengthM < 120) return;
    if ((weights.get(run.name) ?? 0) < BIG_STREET_CORNERS && lengthM < 120) return;
    offer({ how: 'along', name: run.name, at: run.from, score: (weights.get(run.name) ?? 0) + lengthM / 25 });
  });
  const near = CORNER_ON_ROUTE_M * pxPerM;
  for (const corner of corners) {
    let at = -1, best = near;
    for (let i = 0; i < samples.length; i++) {
      const d = Math.hypot(samples[i].x - corner.x, samples[i].y - corner.y);
      if (d < best) { best = d; at = i; }
    }
    // The first and last few metres are the corner stood on and the door's own.
    if (at < 0 || at * stepM < 30 || (samples.length - 1 - at) * stepM < 30) continue;
    for (const [on, other] of [[corner.a, corner.b], [corner.b, corner.a]]) {
      const weight = weights.get(other) ?? 0;
      if (ridden.has(on) && !ridden.has(other) && weight >= BIG_STREET_CORNERS) offer({ how: 'over', name: other, at, score: weight * 0.8 });
    }
  }
  const marks = [...found.values()].sort((x, y) => y.score - x.score).slice(0, max)
    .sort((x, y) => x.at - y.at).map(({ how, name }) => ({ how, name }));
  return { marks, off };
}

export interface LocalWaySay {
  along: (name: string) => string;
  over: (name: string) => string;
  /** Between two marks: ", then ". */
  then: string;
  off: (name: string) => string;
  /** Only the last step is left: "Just off Singel." */
  justOff: (name: string) => string;
  /** The door is on the street the rider stands on. */
  here: string;
}

/** The directions in words, at most `maxChars`, dropping the first mark while they are too long. */
export function sayLocalWay(way: LocalWay, say: LocalWaySay, maxChars = 90): string {
  if (!way.off) return say.here;
  for (let from = 0; from < way.marks.length; from++) {
    const words = way.marks.slice(from).map(mark => say[mark.how](mark.name)).join(say.then);
    const line = `${words[0].toUpperCase()}${words.slice(1)}. ${say.off(way.off)}`;
    if (line.length <= maxChars) return line;
  }
  return say.justOff(way.off);
}

/** One delivered order, as the shift remembers it. */
export interface OrderResult {
  order: Order;
  warmth: Warmth;
  grade: OrderGrade;
  riddenM: number;
  shortestM: number;
  help: HelpStep[];
}

export interface ShiftSummary {
  doors: number;
  /** Streets that earned a sign: found without the needle. */
  signs: string[];
  /** Metres ridden over the whole shift. */
  riddenM: number;
}

export function shiftSummary(results: readonly OrderResult[]): ShiftSummary {
  return {
    doors: results.length,
    signs: results.filter(r => r.grade !== 'exposure').map(r => r.order.street),
    riddenM: results.reduce((sum, r) => sum + r.riddenM, 0),
  };
}

/** `?delivery=1` turns the round on (off by default while David plays it). */
export function deliveryEnabled(search: string): boolean {
  return new URLSearchParams(search).get('delivery') === '1';
}

/** A small seeded random for repeatable shifts in tests and screenshots (mulberry32). */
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

export interface SignPost { lat: number; lng: number; names: string[] }

/** The street-name posts within `reachM`, nearest first. Three streets that meet are three pairs at one point: one post. */
export function signPosts(corners: readonly Corner[], here: { lat: number; lng: number }, reachM: number): SignPost[] {
  const posts = new Map<string, SignPost>();
  for (const corner of corners) {
    if (metresBetween(corner, here) > reachM) continue;
    const key = `${corner.lat},${corner.lng}`;
    const post = posts.get(key);
    if (!post) posts.set(key, { lat: corner.lat, lng: corner.lng, names: [corner.a, corner.b] });
    else for (const name of [corner.a, corner.b]) if (!post.names.includes(name)) post.names.push(name);
  }
  return [...posts.values()].sort((x, y) => metresBetween(x, here) - metresBetween(y, here));
}
