/**
 * What the riding screen says (overlay/RideHud.tsx draws it). One sign for the street you are on, one card for where
 * you are going, and a note under the sign only when there is something to say: a score of 0 / 0, a distance of
 * 0.00 km and a compass beside a minimap that already shows north said nothing (David, 2026-12-22).
 */
export interface RideHudSign {
  name: string;
  /** The neighbourhood, small under the name as on a real sign. */
  sub?: string;
  /** The name is the open question: never printed, and never sent to the page. */
  hidden?: boolean;
  /** The sign has just been earned: it goes up once. */
  reveal?: boolean;
}

export interface RideHudGoal {
  kind: 'ride' | 'delivery';
  label: string;
  sign: RideHudSign;
  distance?: string;
  /** Clockwise from straight up; null without a needle. */
  needleDeg?: number | null;
  /** One sentence: directions, or the last help answer in their place. */
  line?: string;
  help?: { id: string; label: string } | null;
}

export interface RideHudModel {
  /** Said above the sign when it is not the street you are on: the turn to find (junctionCallRuntime.ts). */
  lead?: string;
  /** A phone: tighter cards and no keycaps. */
  compact: boolean;
  /** A portrait phone: the goal card under the sign, not across from it. */
  stacked: boolean;
  here: RideHudSign | null;
  notes: Array<{ id: 'story' | 'score' | 'rule' | 'feedback'; text: string }>;
  goal: RideHudGoal | null;
}

export interface RideHudInput {
  compact: boolean;
  stacked: boolean;
  street: string;
  hidden: boolean;
  neighborhood: string;
  lead?: string;
  reveal: boolean;
  /** Why the street is called that (streetStory.ts), for the moments after turning into it. */
  story?: string;
  /** Written by the caller in the rider's language; null when this ride has no score (Free Ride, a delivery). */
  score: string | null;
  attempts: number;
  rule: string;
  feedback: string;
  goal: RideHudGoal | null;
}

/** The needle turns in steps of this many degrees, so a steady ride does not redraw the card every frame. */
const NEEDLE_STEP = 4;

/** Screen angle (0 = right, clockwise, radians) to the needle's degrees from straight up. */
export function needleDegrees(screenAngle: number | null | undefined): number | null {
  if (screenAngle == null || !Number.isFinite(screenAngle)) return null;
  const deg = Math.round((screenAngle * 180 / Math.PI + 90) / NEEDLE_STEP) * NEEDLE_STEP;
  return ((deg % 360) + 360) % 360;
}

/** The small line of a sign: nothing when it would only say the name again (Narva-eiland is a street and a buurt). */
export function signSub(name: string, neighborhood: string): string | undefined {
  const plain = (text: string) => text.normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
  return neighborhood && plain(neighborhood) !== plain(name) ? neighborhood : undefined;
}

export function rideHudModel(input: RideHudInput): RideHudModel {
  const notes: RideHudModel['notes'] = [];
  if (input.story && input.street && !input.hidden && !input.lead) notes.push({ id: 'story', text: input.story });
  if (input.rule) notes.push({ id: 'rule', text: input.rule });
  if (input.feedback) notes.push({ id: 'feedback', text: input.feedback });
  if (input.score && input.attempts > 0) notes.push({ id: 'score', text: input.score });
  const here: RideHudSign | null = input.hidden ? { name: '', hidden: true, sub: input.neighborhood || undefined }
    : input.street ? { name: input.street, sub: signSub(input.street, input.neighborhood), reveal: input.reveal || undefined }
      : input.neighborhood ? { name: input.neighborhood } : null;
  return { compact: input.compact, stacked: input.stacked, ...(input.lead && here && !here.hidden ? { lead: input.lead } : {}), here, notes, goal: input.goal };
}

/** `?rideHud=canvas` draws the older canvas plaque, destination card and compass. */
export function rideHudOn(): boolean {
  if (cachedOn === null) {
    try { cachedOn = new URLSearchParams(globalThis.location?.search ?? '').get('rideHud') !== 'canvas'; } catch { cachedOn = true; }
  }
  return cachedOn;
}
let cachedOn: boolean | null = null;

type Rect = { x: number; y: number; width: number; height: number };

export interface RideCards {
  /** Heights in canvas units; 0 when the card is not up. */
  here: number;
  goal: number;
  rects: Rect[];
}

/** Where the overlay put the cards, in canvas units, for the canvas things that keep clear of them. */
export function measureRideCards(canvas: HTMLCanvasElement | null | undefined, canvasW: number, canvasH: number): RideCards | null {
  const root = typeof document === 'undefined' ? null : document.querySelector('.ride-hud');
  const box = canvas?.getBoundingClientRect();
  if (!root || !box?.width || !box.height) return null;
  const sx = canvasW / box.width, sy = canvasH / box.height;
  // The part a card really covers: `.ride-here` is as wide as it may get, the sign and notes in it are not.
  const rectOf = (selector: string): Rect | null => {
    const shown = [...root.querySelectorAll(selector)].map(el => el.getBoundingClientRect()).filter(r => r.width && r.height);
    if (!shown.length) return null;
    const left = Math.min(...shown.map(r => r.left)), top = Math.min(...shown.map(r => r.top));
    const right = Math.max(...shown.map(r => r.right)), bottom = Math.max(...shown.map(r => r.bottom));
    return { x: (left - box.left) * sx, y: (top - box.top) * sy, width: (right - left) * sx, height: (bottom - top) * sy };
  };
  const here = rectOf('.ride-here > *');
  const goal = rectOf('.ride-goal');
  // On an upright phone the notes hang under the goal, so what is above and below it is `here`'s and the rest is not.
  if (here && goal && goal.y > here.y && goal.y + goal.height < here.y + here.height) here.height -= goal.height + 8 * sy;
  return { here: here?.height ?? 0, goal: goal?.height ?? 0, rects: [here, goal].filter((r): r is Rect => !!r) };
}

/** A name longer than this goes on two lines, as on the real signs (NIEUWE / KEIZERSGRACHT). */
const ONE_LINE_LETTERS = 17;

/** The name in the one or two lines a sign gives it: broken at the space that leaves the shortest longer line. */
export function signLines(name: string): string[] {
  const words = name.trim().split(/\s+/);
  if (words.length < 2 || name.trim().length <= ONE_LINE_LETTERS) return [words.join(' ')];
  const breaks = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
  return breaks.reduce((best, lines) => (Math.max(...lines.map(l => l.length)) < Math.max(...best.map(l => l.length)) ? lines : best));
}

/** Width of a name's longest word in capitals (an M or W counts for 1.4): what the sign sizes its type by, so that it never
 *  breaks a word in the middle. */
export function longestWord(name: string): number {
  return Math.max(1, ...name.split(/[\s-]+/).map(word => word.length + .4 * (word.match(/[mw]/gi)?.length ?? 0)));
}
