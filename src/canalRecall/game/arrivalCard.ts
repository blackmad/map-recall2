/**
 * The arrival card as data: what the React overlay draws when a ride ends.
 *
 * Design rethink (2026-12-17, "Arrival as one message"): the place on an
 * enamel plaque, the signs you earned, the route inked on a paper map, one
 * line of numbers and one copper button. The ribbon grade, the run and chain,
 * the city-knowledge totals and the settings line go behind "details".
 *
 * The presentation runtime gathers the inputs (all text already in the
 * interface language); this module shapes them, so the card's rules are
 * testable without a canvas or a DOM.
 */

export type ArrivalActionId = 'again' | 'route' | 'copy' | 'end' | `delivery:${string}`;

export interface ArrivalAction {
  id: ArrivalActionId;
  /** Keyboard key the game binds to it ('' on a phone). */
  key: string;
  caption: string;
  /** The one copper action on the card. */
  primary: boolean;
}

export interface ArrivalStat { label: string; value: string }

export interface ArrivalRibbon {
  label: string;
  /** 0..1 */
  score: number;
  color: string;
  axes: Array<{ label: string; value: number }>;
}

export interface ArrivalCardModel {
  /** "ARRIVED", "TOUR COMPLETE". */
  header: string;
  /** The destination, shown on the enamel plaque. */
  place: string;
  /** "Zuiderkerk → Hollandsche Schouwburg". */
  fromTo: string;
  /** One short story about the place, with its kicker and photo. */
  story: { kicker: string; text: string; photoUrl: string | null } | null;
  /** Street signs earned this ride, in the order they were named. */
  signs: string[];
  /** Earned signs beyond what the strip shows. */
  moreSigns: number;
  /** Teach first (teachFirst.ts): streets whose sign the rider saw for the first time this ride. */
  met?: { signs: string[]; more: number } | null;
  /** The route, as an SVG path in a `INK_MAP_W` × `INK_MAP_H` box; null without a route. */
  ink: InkMap | null;
  /** The one line of numbers. */
  numbers: string;
  actions: ArrivalAction[];
  /** What used to crowd the card, for the details fold. */
  details: {
    ribbon: ArrivalRibbon | null;
    run: string | null;
    visit: string | null;
    knowledge: string[];
    best: string | null;
    settings: string;
  };
  /** Shown above the actions when a passport stamp was earned this ride. */
  stamp: { name: string; more: number } | null;
  /** A delivery round's card (deliveryRuntime.ts): the orders are a list, and an empty reward row is left out. */
  variant?: 'delivery';
}

/** The strip shows at most this many signs; the rest are counted. */
export const MAX_STRIP_SIGNS = 6;

/** Signs earned this ride, deduplicated in order, capped for the strip. */
export function signStrip(names: readonly string[] | null | undefined, max = MAX_STRIP_SIGNS): { signs: string[]; more: number } {
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const raw of names || []) {
    const name = String(raw || '').trim();
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    unique.push(name);
  }
  return { signs: unique.slice(0, max), more: Math.max(0, unique.length - max) };
}

/** Numbers as one line: "2/3 streets · 200 points · 5:12 · 1.1 km". */
export function numbersLine(stats: readonly ArrivalStat[]): string {
  return stats
    .filter(stat => stat.value)
    .map(stat => (stat.label ? `${stat.value} ${stat.label}` : stat.value))
    .join('  ·  ');
}

export const INK_MAP_W = 160;
export const INK_MAP_H = 110;

export interface InkMap {
  /** SVG path data for the route. */
  d: string;
  start: { x: number; y: number };
  end: { x: number; y: number };
  width: number;
  height: number;
}

/**
 * The route drawn into a box, north up, kept to its aspect and centred, with
 * `pad` of paper around it. World y grows south (canvas), as SVG y does.
 * Points are thinned to at most ~200 so a long ride stays a small path.
 */
export function inkMap(
  points: ReadonlyArray<{ x: number; y: number }> | null | undefined,
  width = INK_MAP_W,
  height = INK_MAP_H,
  pad = 12,
): InkMap | null {
  const route = (points || []).filter(p => Number.isFinite(p?.x) && Number.isFinite(p?.y));
  if (route.length < 2) return null;
  let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
  for (const p of route) {
    if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y;
  }
  const spanX = Math.max(1e-6, maxX - minX);
  const spanY = Math.max(1e-6, maxY - minY);
  const scale = Math.min((width - pad * 2) / spanX, (height - pad * 2) / spanY);
  const offX = (width - spanX * scale) / 2;
  const offY = (height - spanY * scale) / 2;
  const step = Math.max(1, Math.ceil(route.length / 200));
  const kept = route.filter((_, index) => index % step === 0 || index === route.length - 1);
  const project = (p: { x: number; y: number }) => ({
    x: Math.round((offX + (p.x - minX) * scale) * 10) / 10,
    y: Math.round((offY + (p.y - minY) * scale) * 10) / 10,
  });
  const projected = kept.map(project);
  const d = projected.map((p, index) => `${index === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ');
  return { d, start: projected[0], end: projected[projected.length - 1], width, height };
}

/**
 * The card's actions, in the order the game has always offered them (the
 * e2e specs read `_finishButtonBounds` ids in this order). The first is the
 * one copper action.
 */
export function arrivalActions(input: {
  compact: boolean;
  nextStop: boolean;
  inRun: boolean;
  canShare: boolean;
  copied: boolean;
  say: {
    nextStop: string; nextRoute: string; routeSetup: string; share: string; copied: string; endRun: string;
  };
}): ArrivalAction[] {
  const actions: ArrivalAction[] = [
    { id: 'again', key: 'ENTER', caption: input.nextStop || input.inRun ? input.say.nextStop : input.say.nextRoute, primary: true },
    { id: 'route', key: input.compact ? '' : 'M', caption: input.say.routeSetup, primary: false },
  ];
  if (input.canShare) actions.push({ id: 'copy', key: 'C', caption: input.copied ? input.say.copied : input.say.share, primary: false });
  if (input.inRun) actions.push({ id: 'end', key: 'E', caption: input.say.endRun, primary: false });
  return actions;
}

/** Bounds as the game keeps them (canvas units). */
export interface CanvasBounds { x: number; y: number; w: number; h: number }

/**
 * A DOM rect in the canvas's logical units: the e2e specs and the game's own
 * hit tests read the arrival card's bounds that way. `canvasRect` is the
 * canvas's client rect, `logicalWidth` its logical width (CANVAS_W).
 */
export function domToCanvasBounds(
  rect: { left: number; top: number; width: number; height: number },
  canvasRect: { left: number; top: number; width: number; height: number },
  logicalWidth: number,
  logicalHeight: number,
): CanvasBounds {
  const sx = canvasRect.width > 0 ? logicalWidth / canvasRect.width : 1;
  const sy = canvasRect.height > 0 ? logicalHeight / canvasRect.height : 1;
  return {
    x: (rect.left - canvasRect.left) * sx,
    y: (rect.top - canvasRect.top) * sy,
    w: rect.width * sx,
    h: rect.height * sy,
  };
}
