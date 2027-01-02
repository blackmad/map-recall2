/**
 * The phone test (phone-test.html, David 2026-12-25 "any idea how phone performance is going?"): a fixed ride that
 * measures itself on whatever device opens it, shows the numbers on screen and sends them (send.ts). Pure logic: which
 * rides to make, what a page left behind says about a crash, and the figures. The ride itself is ride.ts, the page
 * page.ts. The state is one localStorage entry.
 */
import { HITCH_MS } from './watch.ts';

export const STATE_KEY = 'canalRecall.phoneTest.v1';
/** The ride page writes a beat this often; the last one says where a page that died was. */
export const BEAT_MS = 1000;
export const RIDE_S = 60;

export interface Variant {
  id: string;
  name: string;
  /** Extra flags of the ride's address. */
  flags: Record<string, string>;
  /** Text the drawing bundles (engine, three-buildings) hold once the feature is on this site; the ride is left out until then. */
  needs?: string;
  /** How long to ride, seconds (RIDE_S). */
  rideS?: number;
  /** Then stand still and measure what each part of the picture costs (parts.ts). */
  parts?: true;
}
export const VARIANTS: readonly Variant[] = [
  { id: 'now', name: 'As phones get it now', flags: {} },
  { id: 'shops', name: 'With shop interiors', flags: { roomKit: '1' }, needs: 'roomKit' },
  { id: 'homes', name: 'With living rooms', flags: { windowSdf: '1', homeRooms: '1' }, needs: 'homeRooms' },
  { id: 'birds', name: 'With birds', flags: { cityLife: 'birds' }, needs: 'city-life-v1' },
];

/**
 * Every load crashed on David's iPhone (2026-12-25), and no simulator does that. The barest ride finished there and the
 * ordinary one did not (26 Dec), so each ride here puts one group of parts back, up to the ordinary one, and the test ends
 * at the first crash: what that ride added is what tips it over. A second crash would make Safari give up on the tab.
 */
// Not texCompress=0: in the iPhone simulator that takes the page from 1.4 to 2.5 GB.
const LOW = { tier: 'low' }, LATE = { earlyLoad: '0', atlasWorker: '0', startHold: '0' };
const NO_LOOK = { cityLook: '0' }, NO_THINGS = { freePlants: '0', markets: '0', parkedBikes: '0', terraces: '0' };
export const SEARCH: readonly Variant[] = [
  { id: 'bare', name: 'Almost everything off', flags: { ...LOW, ...LATE, ...NO_LOOK, ...NO_THINGS }, rideS: 15 },
  { id: 'add-look', name: 'Wall pictures back', flags: { ...LOW, ...LATE, ...NO_THINGS }, rideS: 15 },
  { id: 'add-things', name: 'Plants, stalls, bikes and terraces back', flags: { ...LOW, ...LATE }, rideS: 15 },
  { id: 'add-early', name: 'Early loading back', flags: LOW, rideS: 15 },
  { id: 'short', name: 'Normal quality back, as phones get it now', flags: {}, rideS: 15 },
];
const ABOVE_S = 25;
/**
 * David's iPhone, 2026-12-26: "very stuttery", riding with the map from above. The first answers (27 Dec): 23 frames a
 * second, half of a frame our own work, plain leaf edges no help, one pixel a point 31 frames (phones draw that now). So
 * the same stretch from above and from the saddle, then each view again standing still to measure every part of the
 * picture. `view` is for the ride page (ride.ts), not for the game.
 */
export const STUTTER: readonly Variant[] = [
  { id: 'above', name: 'From above, as phones get it now', flags: { view: 'north' }, rideS: ABOVE_S },
  { id: 'saddle', name: 'From the saddle', flags: { cam: 'fps' }, rideS: ABOVE_S },
  // David 2026-12-27: buildings look flatter on the phone. Real glass is what phones get since 28 Dec; this is the ride
  // without it. Then the shadows, which the governor still drops there.
  { id: 'saddle-painted', name: 'With painted windows, as before 28 December', flags: { cam: 'fps', windowSdf: '0' }, rideS: ABOVE_S },
  { id: 'saddle-shadows', name: 'With shadows all the way', flags: { cam: 'fps', governor: '0' }, rideS: ABOVE_S },
  // What the windows' depth costs, a shading of the wall alone; in the part by part ride it is switched off and on as well (parts.ts).
  { id: 'saddle-no-inset', name: 'Without window depth', flags: { cam: 'fps', windowInset: '0' }, needs: 'windowInset', rideS: ABOVE_S },
  { id: 'above-parts', name: 'From above, part by part', flags: { view: 'north' }, rideS: 12, parts: true },
  { id: 'saddle-parts', name: 'From the saddle, part by part', flags: { cam: 'fps' }, rideS: 12, parts: true },
];
/**
 * Which view a phone starts in (David, 2026-12-26: a low camera, so that more of the architecture shows; on
 * 2026-12-27 David picked a tilted view of the house fronts, `chase` on phones since PR 973): that one, the old high view (`above=0`),
 * the low one behind the bike, through the rider's eyes, and the first again, because a warm phone slows down. A view may
 * become the standard only when its slow frames and longest stall are no worse than those of the old one.
 */
export const VIEWS: readonly Variant[] = [
  { id: 'view-fronts', name: 'Tilted, on the house fronts', flags: { cam: 'chase' }, rideS: ABOVE_S },
  { id: 'view-high', name: 'High behind the bike, as it was', flags: { cam: 'chase', above: '0' }, rideS: ABOVE_S },
  { id: 'view-low', name: 'Low behind the bike', flags: { cam: 'close' }, rideS: ABOVE_S },
  { id: 'view-eyes', name: "Through the rider's eyes", flags: { cam: 'fps', fpsFov: '82' }, rideS: ABOVE_S },
];
/**
 * Houses built on the ride against ready-made files (`finishedHouses`, on trial since 31 Dec 2026; the far ones too since 1 Jan): each twice, the plain
 * ride first and last, because a warm phone slows down. The result's `why` begins with how near a house without its doors was.
 */
export const HOUSES: readonly Variant[] = [
  { id: 'houses-built', name: 'Houses built on the ride, as now', flags: { cam: 'fps', finishedHouses: '0' }, rideS: ABOVE_S },
  { id: 'houses-ready', name: 'Ready-made houses, near and far', flags: { cam: 'fps', finishedHouses: 'all', restBuilder: '1' }, rideS: ABOVE_S },
];
/**
 * The canvas's own edge smoothing against ours (engine/ownMultisample.ts, 31 Dec 2026): the pictures are the same, so only the
 * pauses and the slowest frames can differ. Each twice, the old way first and last, because a warm phone slows down.
 */
export const EDGES: readonly Variant[] = [
  { id: 'edges-old', name: 'Edges smoothed by the browser, as before', flags: { cam: 'fps', ownSmoothing: '0' }, rideS: ABOVE_S },
  { id: 'edges-new', name: 'Edges smoothed by the game, as now', flags: { cam: 'fps', ownSmoothing: '1' }, rideS: ABOVE_S },
];
/** Room between two memory clean-ups (engine/gcRoom.ts, 1 Jan 2027): the same picture, fewer stops expected. */
export const ROOM: readonly Variant[] = [
  { id: 'room-without', name: 'As phones get the game now', flags: { cam: 'fps', gcRoom: '0' }, rideS: ABOVE_S },
  { id: 'room-with', name: 'With more room between memory clean-ups', flags: { cam: 'fps', gcRoom: '1' }, rideS: ABOVE_S },
];
/**
 * A comparison named in the address, so that one can be made without putting the site live again (2 Jan 2027: the phone on a
 * cable, a computer opens the page): `?start=try&sides=|trees=0|treesReach=200;shadows=0`, each side the switches of the game it
 * rides with, the first usually none. A ride's id is its switches: `try:trees=0`. `order=00110`: which side rides when, else
 * one to warm up and then in turn.
 */
const TRY = 'try:', SIDE = /^(?:\w+=[\w.,-]*(?:;(?!$)|$))*$/;
function tryOf(id: string): Variant | undefined {
  if (!id.startsWith(TRY) || !SIDE.test(id.slice(TRY.length))) return undefined;
  const side = id.slice(TRY.length);
  return { id, name: side ? `With ${side.replaceAll(';', ', ')}` : 'As phones get the game now', flags: { cam: 'fps', ...Object.fromEntries(side.split(';').filter(Boolean).map(f => f.split('='))) }, rideS: ABOVE_S };
}
export function planTry(search: string): string[] {
  const q = new URLSearchParams(search), sides = (q.get('sides') ?? '').split('|').slice(0, 9).map(s => TRY + s);
  if (sides.length < 2 || sides.some(s => !tryOf(s))) return [];
  const turn = sides.map((_, i) => i).join(''), back = [...turn].reverse().join('');
  const order = q.get('order') ?? `0${sides.length === 2 ? '01101001' : turn + back}`;
  return /^\d{1,20}$/.test(order) && [...order].every(c => sides[+c]) ? [...order].map(c => sides[+c]) : [];
}
/** What each side of such a comparison came to, the ride to warm up left out. */
export function tryVerdict(s: TestState): string {
  return [...new Set(s.plan)].map(id => {
    const f = s.results.flatMap((r, i) => i && r.variant === id && r.kind === 'done' ? [r.figures] : []), mean = (of: (x: Figures) => number) => f.reduce((a, x) => a + of(x), 0) / f.length;
    return `${variantOf(id)?.name}: ${f.length ? `stood still ${(mean(x => x.stoodMs ?? 0) / 1000).toFixed(1)} s a ride, ${Math.round(mean(x => x.fps))} frames a second (${f.length} rides)` : 'not measured'}.`;
  }).join(' ');
}
/** Two rides as phones get the game, for the list of hitches (watch.ts). */
export const HITCHES: readonly Variant[] = [{ id: 'hitches', name: 'As phones get the game now', flags: { cam: 'fps' }, rideS: ABOVE_S }];
export interface HousesLike { detailTiles?: ReadonlySet<string>; sourceGroups?: ReadonlyMap<string, unknown>; chunks?: ReadonlyMap<string, unknown>; finishedHouses?: { stats: { used: number; otherSign: number; noFile: number; failed: number }; off: string | null } }
/** Metres from the rider to the nearest square whose windows or doors are asked for and not there; null when all are. */
export function nearestBare(at: readonly [lat: number, lng: number], h: HousesLike): number | null {
  let best: number | null = null;
  for (const tile of h.detailTiles ?? []) {
    if (!['near:', 'extras:'].some(kind => h.sourceGroups?.has(kind + tile) && !h.chunks?.has(kind + tile))) continue;
    const [x, y] = tile.split('/').map(Number), n = 2 ** 17, rad = at[0] * Math.PI / 180;
    const px = (at[1] + 180) / 360 * n, py = (1 - Math.asinh(Math.tan(rad)) / Math.PI) / 2 * n;
    const m = Math.hypot(Math.max(x - px, 0, px - x - 1), Math.max(y - py, 0, py - y - 1)) * 40_075_016 * Math.cos(rad) / n;
    if (best === null || m < best) best = m;
  }
  return best;
}
/** One look a second at `nearestBare`, in a sentence, with where the detail came from. */
export function housesText(looks: ReadonlyArray<number | null>, from?: HousesLike['finishedHouses'], asked = false): string {
  const bare = looks.filter((m): m is number => m !== null), near = (m: number) => bare.filter(b => b < m).length;
  const files = !asked || !from ? '' : from.off ? `; no files: ${from.off}` : `; ${from.stats.used} from files, ${from.stats.otherSign + from.stats.noFile + from.stats.failed} built`;
  return `bare houses within 50 m ${near(50)}, 100 m ${near(100)}, 200 m ${near(200)} of ${looks.length} looks${files}`;
}
/** Rides at the speed a rider has; the others keep the top speed, to compare with earlier results. */
export const atRiderSpeed = (id: string): boolean => id.startsWith(TRY) || [...STUTTER, ...VIEWS, ...HOUSES, ...EDGES, ...HITCHES, ...ROOM].some(v => v.id === id);
export const variantOf = (id: string): Variant | undefined => VARIANTS.find(v => v.id === id) ?? SEARCH.find(v => v.id === id) ?? STUTTER.find(v => v.id === id) ?? VIEWS.find(v => v.id === id) ?? HOUSES.find(v => v.id === id) ?? EDGES.find(v => v.id === id) ?? HITCHES.find(v => v.id === id) ?? ROOM.find(v => v.id === id) ?? tryOf(id);
export const TEST_KINDS = ['quick', 'compare', 'search', 'stutter', 'views', 'houses', 'edges', 'hitches', 'room', 'try'] as const;
export type TestKind = typeof TEST_KINDS[number];
/** `phone-test?start=edges` starts that test by itself, for a phone that a computer opens it on; null for any other address. */
export const startAsked = (search: string): TestKind | null => TEST_KINDS.find(k => k === new URLSearchParams(search).get('start')) ?? null;

/** The rides of a test. A comparison ends with the plain ride again: a warm phone slows down, and that shows how much. */
export function planRides(kind: TestKind, engineText: string, search = ''): string[] {
  if (kind === 'try') return planTry(search);
  if (kind === 'search') return SEARCH.map(v => v.id);
  if (kind === 'stutter') return STUTTER.filter(v => !v.needs || engineText.includes(v.needs)).map(v => v.id);
  if (kind === 'views') return [...VIEWS.map(v => v.id), VIEWS[0].id];
  if (kind === 'houses') return ['houses-built', 'houses-ready', 'houses-ready', 'houses-built'];
  if (kind === 'edges') return ['edges-old', 'edges-new', 'edges-new', 'edges-old'];
  if (kind === 'room') return ['room-without', ...'ABBABAAB'.split('').map(c => c === 'A' ? 'room-without' : 'room-with')]; // the first is not counted (roomVerdict)
  if (kind === 'hitches') return ['hitches', 'hitches'];
  if (kind === 'quick') return ['now'];
  const there = VARIANTS.filter(v => !v.needs || engineText.includes(v.needs)).map(v => v.id);
  return [...there, 'now'];
}

export function rideQuery(variantId: string): string {
  const v = variantOf(variantId) ?? VARIANTS[0];
  // Through the rider's eyes, as the game is meant to be seen (David 2026-12-26: "either FPS or 3rd person, not overhead").
  // The search for a crash keeps the view that the phone crashed in.
  const view: Record<string, string> = SEARCH.includes(v) || STUTTER.includes(v) ? {} : { cam: 'fps' };
  return new URLSearchParams({ ride: 'free', travel: 'car', phoneTest: v.id, ...view, ...v.flags }).toString();
}

export interface Beat { at: number; phase: 'loading' | 'riding'; step?: string; s: number; trail?: string; code?: string }

/** What the page held at one beat: seconds since it opened, blocks of houses, three.js shapes and pictures. */
export interface Held { s: number; blocks?: number; shapes?: number; pictures?: number }
/** A ride's result is sent as at most 600 characters (firestore.rules), its other fields included. */
export const TRAIL_MAX = 380;
/** The way to a crash in one line: where the ground came from, the last load steps with their second, then what the page held in its last seconds. */
export function trailText(ground: string | undefined, steps: ReadonlyArray<readonly [string, number]>, held: readonly Held[]): string {
  const n = (v?: number) => v ?? '-';
  return [`ground ${ground ?? '-'}`, steps.slice(-6).map(([name, ms]) => `${name} ${(ms / 1000).toFixed(1)}`).join(', '),
    held.slice(-12).map(h => `${h.s}:${n(h.blocks)}/${n(h.shapes)}/${n(h.pictures)}`).join(' ')].join(' | ').slice(0, TRAIL_MAX);
}
export interface Figures {
  /** Seconds from opening the page until the ride could start. */
  loadS: number;
  rodeS: number;
  /** Frames drawn a second over the whole ride. */
  fps: number;
  /** Half of the frames came within this many ms, and 95 in 100 within p95. */
  medianMs: number;
  p95Ms: number;
  pauses: number;
  /** Frames of HITCH_MS or more, the pauses included: what a rider sees as a hitch. Missing in results from before 1 Jan 2027. */
  hitches?: number;
  /** How long the picture stood still in all hitches together, ms: a length tells more than a count when one stop is three times another. Since 2 Jan 2027. */
  stoodMs?: number;
  /** Frames that came at least one refresh of the screen late, the hitches included. */
  late?: number;
  longestMs: number;
  /** Pixels drawn per screen point at the start and the end: the game draws coarser when a device can't keep up. */
  dprStart: number | null;
  dprEnd: number | null;
  tier: string | null;
  /** What the slow frames spent their time on (why.ts). */
  why?: string;
  /** Every hitch and what was in it (watch.ts hitchesText); sent in documents of its own. */
  each?: string;
}
/** `code`: the scripts that made the ride (`loadedCode`). */
export type Outcome = { variant: string; code?: string } & (
  | { kind: 'done'; figures: Figures }
  | { kind: 'crashed'; phase: Beat['phase']; s: number; step?: string; trail?: string }
  | { kind: 'interrupted' }
  | { kind: 'failed'; why: string });

export interface TestState {
  v: 1;
  kind: TestKind;
  plan: string[];
  results: Outcome[];
  startedAt: number;
  /** The ride under way: set by the ride page's first beat, gone once it has an outcome. */
  beat?: Beat;
  /** The ride page was closed or left by hand, so an unfinished ride is no crash. */
  left?: boolean;
  /** Attempts at the ride under way that were interrupted. */
  retries?: number;
  /** The page said that results are sent when this test began. */
  tells?: true;
  /** Rides of `results` already sent. */
  sent?: number;
}

export const newTest = (kind: TestState['kind'], plan: string[], now: number): TestState => ({ v: 1, kind, plan, results: [], startedAt: now, tells: true });
/** Looking for a crash ends at the first one. */
export const nextRide = (s: TestState): string | null => s.kind === 'search' && s.results.some(r => r.kind === 'crashed') ? null : s.plan[s.results.length] ?? null;

export function parseState(raw: string | null): TestState | null {
  try {
    const s = JSON.parse(raw ?? 'null') as TestState | null;
    return s && s.v === 1 && Array.isArray(s.plan) && Array.isArray(s.results) ? s : null;
  } catch { return null; }
}

/**
 * The marks of the game's two large scripts as this page asked for them, `3b422dc86d.b29904282e`: made from their content
 * when the site is built, and kept under that name for good. The version beside it is read from the site when the result is
 * sent, so a tab left open sent the newer version of the site for a ride on its old code (2 Jan 2027).
 */
export function loadedCode(scripts: Iterable<{ src: string }>): string {
  const all = [...scripts].map(s => s.src), mark = (name: string) => all.map(src => new RegExp(`/${name}-h([0-9a-f]{10})\\.bundle\\.js`).exec(src)?.[1]).find(Boolean);
  return ['engine', 'three-buildings'].map(mark).filter(Boolean).join('.');
}

export function withOutcome(s: TestState, o: Outcome): TestState {
  return { v: 1, kind: s.kind, plan: s.plan, results: [...s.results, o], startedAt: s.startedAt, ...(s.tells && { tells: s.tells }), ...(s.sent && { sent: s.sent }) };
}

/**
 * What a page finds when it opens with a ride still under way. A page the browser killed left a beat and no goodbye:
 * that is a crash (iOS reloads the same address by itself). One that said goodbye was closed or reloaded by hand: the
 * ride is made again, once.
 */
export function settleUnfinished(s: TestState): TestState {
  const variant = nextRide(s);
  if (!s.beat || !variant) return s;
  if (!s.left) return withOutcome(s, { variant, kind: 'crashed', phase: s.beat.phase, s: s.beat.s, step: s.beat.step, ...(s.beat.trail && { trail: s.beat.trail }), ...(s.beat.code && { code: s.beat.code }) });
  if ((s.retries ?? 0) >= 1) return withOutcome(s, { variant, kind: 'interrupted' });
  return { ...s, beat: undefined, left: undefined, retries: (s.retries ?? 0) + 1 };
}

/**
 * Whether the memory room helps, by a rule written down before the rides (2 Jan 2027). Two rides of one version differ by
 * three times and a warming phone stands still longer with every ride, so: one ride to warm up, not counted, then four
 * pairs, each with and without, turned about so that warming hits both alike. Yes: with the room the picture stands still
 * at least a quarter less in all, and less in at least three of the four pairs. Anything else is a no. Played through with
 * rides that differ by 30 % by chance and a warming phone, a room that does nothing gets a yes one time in ten, one that
 * saves half nearly always.
 */
export function roomVerdict(s: TestState): string {
  const stood = s.results.map(r => r.kind === 'done' ? r.figures.stoodMs : undefined), pairs: [without: number, room: number][] = [];
  for (let i = 1; i + 1 < s.plan.length; i += 2) {
    const a = stood[i], b = stood[i + 1];
    if (a !== undefined && b !== undefined) pairs.push(s.plan[i] === 'room-without' ? [a, b] : [b, a]);
  }
  if (pairs.length < 4) return `No answer: only ${pairs.length} of the 4 pairs of rides were measured.`;
  const without = pairs.reduce((n, p) => n + p[0], 0), room = pairs.reduce((n, p) => n + p[1], 0), better = pairs.filter(p => p[1] < p[0]).length, sec = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
  const yes = without > 0 && room <= 0.75 * without && better >= 3;
  return `${yes ? 'Yes, the memory room helps' : 'No, the memory room does not help enough'}: the picture stood still for ${sec(room)} with it and ${sec(without)} without, less in ${better} of 4 pairs.`;
}

/** What a finished search says. */
export function searchVerdict(s: TestState): string {
  const last = s.results.at(-1), name = last && (variantOf(last.variant)?.name ?? last.variant);
  if (last?.kind !== 'crashed') return s.results.every(r => r.kind === 'done') ? 'No ride crashed.' : 'No crash, but not every ride was measured.';
  return s.results.length === 1 ? 'It crashes even with almost everything off.' : `It crashed at: ${name}.`;
}

/**
 * Whether a page that stands still is held to 30 frames a second, from the ms between its frames. Safari does that on
 * purpose in Low Power Mode and tells a page nothing else about it (https://bugs.webkit.org/show_bug.cgi?id=215745).
 * At full speed nearly every frame of such a page comes within 17 ms.
 */
export function heldTo30(intervals: readonly number[]): boolean {
  const sorted = [...intervals].sort((a, b) => a - b), at = (part: number) => sorted[Math.floor(sorted.length * part)];
  return sorted.length >= 10 && at(0.2) >= 27 && at(0.5) <= 45;
}
/** The phone was found in Low Power Mode right after a ride: that ride is made again, unless it ran too fast to have been in it. */
export function withoutHeldRide(s: TestState): TestState {
  const last = s.results.at(-1);
  return last?.kind === 'done' && last.figures.medianMs >= 30 && (s.sent ?? 0) < s.results.length ? { ...s, results: s.results.slice(0, -1) } : s;
}

/** A frame that took this long is a pause. */
export const PAUSE_MS = 100;
/** A little less than two refreshes of a 60 Hz screen: one was missed. */
export const LATE_MS = 30;

export function frameFigures(intervals: readonly number[]): Pick<Figures, 'rodeS' | 'fps' | 'medianMs' | 'p95Ms' | 'pauses' | 'hitches' | 'stoodMs' | 'late' | 'longestMs'> {
  if (!intervals.length) return { rodeS: 0, fps: 0, medianMs: 0, p95Ms: 0, pauses: 0, hitches: 0, stoodMs: 0, late: 0, longestMs: 0 };
  const sorted = [...intervals].sort((a, b) => a - b);
  const at = (q: number) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
  const total = intervals.reduce((a, b) => a + b, 0), r1 = (v: number) => Math.round(v * 10) / 10;
  return {
    rodeS: r1(total / 1000), fps: r1(intervals.length / total * 1000), medianMs: r1(at(0.5)), p95Ms: r1(at(0.95)),
    pauses: intervals.filter(ms => ms >= PAUSE_MS).length, hitches: intervals.filter(ms => ms >= HITCH_MS).length, stoodMs: Math.round(intervals.reduce((a, ms) => a + (ms >= HITCH_MS ? ms : 0), 0)), late: intervals.filter(ms => ms >= LATE_MS).length, longestMs: Math.round(sorted[sorted.length - 1]),
  };
}

/**
 * One plain sentence on a finished ride. `Smooth` until 1 Jan 2027 allowed three pauses of 0.1 s and did not look at shorter ones;
 * David rode one with two such pauses and 26 late frames: "#2 says smooth but I still saw some hitches".
 */
export function verdict(f: Figures): string {
  // iOS holds every page to 30 frames a second in Low Power Mode: an even 33 ms is that, not a slow game.
  if (f.medianMs >= 32 && f.medianMs <= 35 && f.p95Ms <= 40) return 'An even 30 frames a second. Is Low Power Mode on? It holds every page to 30.';
  const seen = f.hitches ?? f.pauses, late = f.late ?? 0;
  if (f.fps >= 55 && seen === 0 && late <= f.rodeS / 2) return 'Smooth.';
  if (f.fps >= 50 && f.pauses <= 3) return seen ? `Fast, with ${seen} ${seen === 1 ? 'hitch' : 'hitches'} you can see.` : 'Fast, but not quite even.';
  if (f.fps >= 28 && f.pauses <= 10) return 'Playable, not smooth.';
  return f.fps >= 28 ? 'Fast enough between the pauses, but too many pauses.' : 'Too slow.';
}

export interface XY { x: number; y: number }
export interface Rail { points: XY[]; cum: number[] }
export function rail(points: XY[]): Rail {
  const cum = [0];
  for (let i = 1; i < points.length; i++) cum.push(cum[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  return { points, cum };
}
/** Where `along` of the rail is, and the way it runs there; its end once past it. */
export function railAt(r: Rail, along: number): XY & { angle: number; done: boolean } {
  const n = r.points.length, total = r.cum[n - 1], d = Math.max(0, Math.min(along, total));
  let lo = 1, hi = n - 1;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (r.cum[mid] < d) lo = mid + 1; else hi = mid; }
  const a = r.points[lo - 1], b = r.points[lo], f = (d - r.cum[lo - 1]) / Math.max(1e-6, r.cum[lo] - r.cum[lo - 1]);
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, angle: Math.atan2(b.y - a.y, b.x - a.x), done: along >= total };
}
