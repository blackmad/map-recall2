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
  /** Doors already passed over for this bag, by id. */
  passed?: ReadonlySet<string>;
  rand: () => number;
}

/**
 * The next bag, dealt from where the rider stands. The door's index picks the
 * distance and the kind of street wanted; an empty kind falls back to the
 * others. Among equals, a door is likelier where its cross street is known or
 * big, so the corner can be found. Null when no corner is in reach.
 */
export function dealOrder({ corners, weights, at, index, knowledge, used, passed, rand }: DealInput): Order | null {
  const [minM, maxM] = LEG_M[Math.min(index, LEG_M.length - 1)];
  // Nothing in this ring (the edge of the extract): widen it before giving up.
  for (const reach of [maxM, maxM * 2]) {
    const best = new Map<Familiarity, { score: number; order: Order }>();
    for (const corner of corners) {
      const d = metresBetween(corner, at);
      if (d < minM || d > reach) continue;
      for (const [street, cross] of [[corner.a, corner.b], [corner.b, corner.a]] as const) {
        if (used.has(street) || used.has(cross) || passed?.has(`${street}|${cross}`)) continue;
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
export interface Step { turn: Turn; name: string }

/** Turns sharper than this read as left or right; gentler ones carry on. */
const TURN_DEG = 38;
/** A link shorter than this (a bridge deck, a crossing, a kink) is ridden through without a word. */
const LINK_M = 25;
/** Ridden down the door's own street for longer than this, the turn into it is part of the way. */
const DOWN_STREET_M = 40;
/** How far either side of a corner the heading is taken. */
const LOOK_M = 20;

/**
 * A planned route from the rider's own place. The router starts at the nearest junction, which can lie behind the
 * rider: the way would begin "turn round", go there and come straight back. Where the route passes within `reach` of
 * the rider in its first stretch, it starts there; else at the rider, then on to the junction.
 */
export function pathFromRider<P extends { x: number; y: number }>(path: readonly P[], at: { x: number; y: number }, reach: number): Array<{ x: number; y: number }> {
  let best: { i: number; x: number; y: number; d: number } | null = null, ridden = 0;
  for (let i = 0; i + 1 < path.length && ridden < reach * 12; i++) {
    const a = path[i], b = path[i + 1], dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy;
    const t = len2 ? Math.max(0, Math.min(1, ((at.x - a.x) * dx + (at.y - a.y) * dy) / len2)) : 0;
    const x = a.x + dx * t, y = a.y + dy * t, d = Math.hypot(at.x - x, at.y - y);
    if (d < reach && (!best || d < best.d)) best = { i, x, y, d };
    ridden += Math.sqrt(len2);
  }
  return best ? [{ x: best.x, y: best.y }, ...path.slice(best.i + 1)] : path.length ? [{ x: at.x, y: at.y }, ...path] : [];
}

/** A stretch of the route on one street, as sample indices; `end` is where the links after it begin. */
interface StreetRun { name: string; from: number; to: number; end: number }

/** The route as streets; a link is folded into the run before it, and a long unnamed stretch stays a run without a name. */
function streetRuns(samples: readonly RouteSample[], stepM: number): StreetRun[] {
  const runs: StreetRun[] = [];
  for (let i = 0; i < samples.length; i++) {
    const last = runs[runs.length - 1];
    if (last && last.name === samples[i].name) last.to = last.end = i;
    else runs.push({ name: samples[i].name, from: i, to: i, end: i });
  }
  const kept: StreetRun[] = [];
  runs.forEach((run, i) => {
    const prev = kept[kept.length - 1];
    const link = (run.to - run.from + 1) * stepM < LINK_M && (i < runs.length - 1 || !run.name);
    if (prev && link) { prev.to = run.to; return; }
    if (prev && prev.name === run.name) { prev.to = prev.end = run.to; return; }
    kept.push({ ...run });
  });
  return kept;
}

/** The turn from one heading to another, radians; y points south, so clockwise is to the right. */
function turnBetween(before: number, after: number): { turn: Turn; deg: number } {
  let deg = (after - before) * 180 / Math.PI;
  while (deg > 180) deg -= 360;
  while (deg < -180) deg += 360;
  return { deg, turn: Math.abs(deg) < TURN_DEG ? 'straight' : deg > 0 ? 'right' : 'left' };
}

/** The way to a door in the words a local would use. */
export interface RouteWay {
  /** How to set off, from the way the rider faces. */
  start: Turn | 'back';
  /** The street set off along; '' where it has no name. */
  first: string;
  /** Every real turn on the way, up to the street the door is off. A street that only changes its name is no turn. */
  steps: Step[];
  /** The street the door's street is off; '' when the way ends down the door's own street. */
  off: string;
  /** From there into the door's street; null when the way stops at its corner. */
  last: Turn | null;
  /** False when a turn leads onto a street without a name or without a sign to read: the words cannot carry the rider there. */
  clear: boolean;
}

/**
 * Every turn between the rider and the door. `samples` run along the route, evenly spaced `stepM` apart, with y
 * pointing south; `facing` is the rider's own heading. No turn is ever left out: with one missing the rider stands at a
 * corner with nothing to go on (the first test ride, 2026-12-22: "along Gerard Doustraat, then along Stadhouderskade").
 * `signed` says whether a sign with that name stands at that corner.
 */
export function routeWay(
  samples: readonly RouteSample[], stepM: number, facing: number, dest: string,
  signed: (at: RouteSample, name: string) => boolean = () => true,
): RouteWay {
  const runs = streetRuns(samples, stepM);
  const look = Math.max(1, Math.round(LOOK_M / stepM));
  const heading = (from: number, to: number) => {
    const a = samples[Math.max(0, from)], b = samples[Math.min(samples.length - 1, to)];
    return Math.atan2(b.y - a.y, b.x - a.x);
  };
  const way: RouteWay = { start: 'straight', first: '', steps: [], off: '', last: null, clear: true };
  if (samples.length < 2) return way;
  // A few metres to the first corner: the rider stands at it, and sets off along the street after it.
  const skip = runs.length > 1 && (runs[0].to - runs[0].from + 1) * stepM < LINK_M ? 1 : 0;
  const set = turnBetween(facing, heading(runs[skip].from, runs[skip].from + look));
  way.start = Math.abs(set.deg) > 120 ? 'back' : set.turn;
  way.first = runs[skip].name;
  let on = way.first;
  for (let k = skip + 1; k < runs.length; k++) {
    const prev = runs[k - 1], run = runs[k];
    const { turn } = turnBetween(heading(prev.end - look, prev.end), heading(run.from, run.from + look));
    // A door just round the corner is left to its sign. A longer ride down the door's own street needs the turn into it.
    // One that the last street simply runs into is found where that street's name ends, however long it is.
    if (run.name === dest && k === runs.length - 1
      && (turn === 'straight' || (run.to - run.from) * stepM < DOWN_STREET_M)) { way.off = on; way.last = turn; return way; }
    if (turn !== 'straight') {
      way.steps.push({ turn, name: run.name });
      if (!run.name || !signed(samples[run.from], run.name)) way.clear = false;
    }
    if (run.name) on = run.name;
  }
  way.off = on === dest ? '' : on;
  return way;
}

/** The most turns a local gives before saying "ask again there"; a door that needs more is passed over. */
export const MAX_TURNS = 3;

/** How hard a way is to ride by its words: 0 for one that is fine. */
export function wayTrouble(way: RouteWay): number {
  return Math.max(0, way.steps.length - MAX_TURNS) + (way.clear ? 0 : 2);
}

export interface WaySay {
  /** Setting off, along a named street or without a word of it. */
  start: (how: RouteWay['start'], name: string) => string;
  turn: (turn: Turn, name: string) => string;
  /** The door is a side street of the last one named. */
  off: (name: string) => string;
  /** The last street runs straight on into the door's. */
  past: (name: string) => string;
  here: (how: RouteWay['start']) => string;
  /** The way already ends in the door's street: look for its corner. */
  corner: string;
  arrive: string;
  then: string;
}

const sentence = (parts: readonly string[], then: string): string => {
  const words = (parts.length > 1 ? [parts.slice(0, -1).join(', '), parts[parts.length - 1]] : [...parts]).join(then);
  return words && `${words[0].toUpperCase()}${words.slice(1)}.`;
};

/** The ticket: every turn, and the street to look along. The door's own corner is left to the signs. */
export function sayWay(way: RouteWay, say: WaySay): string {
  if (!way.off && !way.steps.length) return say.here(way.start);
  const parts = [say.start(way.start, way.first), ...way.steps.map(step => say.turn(step.turn, step.name))].filter(Boolean);
  return [sentence(parts, say.then), way.off ? (way.last === 'straight' ? say.past : say.off)(way.off) : say.corner].filter(Boolean).join(' ');
}

/** "Ask the way", from wherever the rider is now: the next two turns, and the last one too once it is near. */
export function sayFromHere(way: RouteWay, dest: string, say: WaySay): string {
  const steps = [...way.steps, ...(way.off && way.last ? [{ turn: way.last, name: dest }] : [])];
  const parts = [say.start(way.start, way.first), ...steps.slice(0, 2).map(step => say.turn(step.turn, step.name))].filter(Boolean);
  if (steps.length < 2) parts.push(say.arrive);
  return sentence(parts, say.then);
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

/** The bag can be handed over this close to the door, metres: the ordinary finish ring (26 m) is across the street from it. */
export const HAND_OVER_M = 12;
/** The bike comes to stand this far before the door's place on the road, whatever its speed. */
export const STANDS_AT_M = 5;
/** How hard the bike slows for the door, metres a second squared: firm, not a skid (15 m/s takes its last 21 m). */
const BRAKE_MPS2 = 7;
/** What it still rolls after the hand-over begins, and the speed it rolls up at. */
const ROLL_M = 0.9, ROLL_UP_MPS = 2;

/** The bike follows a falling limit this much late (player.js eases to it, fpsCamera.ts FPS_SPEED_EASE_S). */
const LAG_S = 0.45;

/** The speed limit on the way to the door: the ride's own, easing off so that the bike comes to stand at STANDS_AT_M. */
export function approachSpeed(distanceM: number, topMps: number, speedMps: number): number {
  return Math.min(topMps, Math.max(ROLL_UP_MPS, Math.sqrt(2 * BRAKE_MPS2 * Math.max(0, distanceM - STANDS_AT_M - speedMps * LAG_S))));
}

/** Whether the bag changes hands now: there, or at once for a rider who stops short or rides past. `nearestM`: the closest they have been. */
export function handOverNow(distanceM: number, speedMps: number, nearestM: number): boolean {
  if (distanceM > HAND_OVER_M) return false;
  return distanceM <= STANDS_AT_M + ROLL_M || Math.abs(speedMps) < 0.5 || distanceM > nearestM + 0.5;
}
