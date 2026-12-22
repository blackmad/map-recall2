// Where a Cmd-K jump puts the rider: on the street in front of the place, looking at it. The nearest road to the
// middle of a building is often the alley behind it, so the front's own bearing decides when it is known, then the
// street in the place's address, else the nearest street with a name. World pixels; no DOM.
import { normalizeName } from './placeSearch';

export interface StandPoint { x: number; y: number }
export interface StandStreet { name?: string; points?: readonly StandPoint[] }

export interface StandTarget extends StandPoint {
  /** Compass bearing (degrees) out of the front. */
  facing?: number;
  /** Text naming its street: "Warmoesstraat 141". */
  address?: string;
}

/** World px per metre (constants.js PIXELS_PER_METER). */
const PPM = 3;
/** The street in an address is the place's own only this close (m): two Kerkstraats. */
export const ADDRESS_STREET_M = 120;
/** A named street beats a nearer nameless way (an alley, a yard) when it is at most this much further (m). */
const NAMED_EXTRA_M = 15;
/** How far (m) out of a known front its street is looked for. */
const FRONT_PROBE_M = 6;
/** A front's own street wins over a side street's end up to this much nearer (m). */
const SIDE_STREET_M = 8;
/** Shorter names than this turn up inside other words. */
const MIN_STREET_NAME = 3;

function nearestOn(points: readonly StandPoint[], at: StandPoint): { x: number; y: number; d: number } | null {
  let best: { x: number; y: number; d: number } | null = null;
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i], dx = points[i + 1].x - a.x, dy = points[i + 1].y - a.y, len = dx * dx + dy * dy;
    const t = len ? Math.max(0, Math.min(1, ((at.x - a.x) * dx + (at.y - a.y) * dy) / len)) : 0;
    const x = a.x + dx * t, y = a.y + dy * t, d = Math.hypot(x - at.x, y - at.y);
    if (!best || d < best.d) best = { x, y, d };
  }
  return best;
}

/** The point on the road to stand on, or null when the network is empty. */
export function standInFront(target: StandTarget, streets: Iterable<StandStreet>): (StandPoint & { street?: string }) | null {
  const bearing = target.facing === undefined ? null : target.facing * Math.PI / 180;
  const at = bearing === null ? target : { x: target.x + Math.sin(bearing) * FRONT_PROBE_M * PPM, y: target.y - Math.cos(bearing) * FRONT_PROBE_M * PPM };
  const address = target.address ? ` ${normalizeName(target.address)} ` : '';
  type Best = { x: number; y: number; d: number; street?: string } | null;
  let any: Best = null, named: Best = null, own: Best = null;
  for (const street of streets) {
    if (!street.points) continue;
    const hit = nearestOn(street.points, at);
    if (!hit) continue;
    const found = { ...hit, ...(street.name ? { street: street.name } : {}) };
    if (!any || hit.d < any.d) any = found;
    if (!street.name) continue;
    if (!named || hit.d < named.d) named = found;
    if (address && hit.d <= ADDRESS_STREET_M * PPM && (!own || hit.d < own.d)) {
      const norm = normalizeName(street.name);
      if (norm.length >= MIN_STREET_NAME && address.includes(` ${norm} `)) own = found;
    }
  }
  // The mouth of a side street can be nearer than the street a front looks onto; round the corner its street is another.
  const ownInFront = own && any && (bearing === null
    || (own.d <= any.d + SIDE_STREET_M * PPM && (own.x - target.x) * Math.sin(bearing) - (own.y - target.y) * Math.cos(bearing) > 0));
  const best = ownInFront ? own : named && any && named.d <= any.d + NAMED_EXTRA_M * PPM ? named : any;
  return best && { x: best.x, y: best.y, ...(best.street ? { street: best.street } : {}) };
}

/** The game angle (0 along +x, clockwise on screen) from the rider to the place; null when they stand on it. */
export function lookAngle(from: StandPoint, to: StandPoint): number | null {
  const dx = to.x - from.x, dy = to.y - from.y;
  return Math.hypot(dx, dy) < PPM ? null : Math.atan2(dy, dx);
}
