// The deck a survey polygon belongs to where one bridge ends beside or under another. A deck polygon takes the highest deck
// at each point, up to 15 m beside it (the pavement along a parapet), so the end of a low bridge near a high one climbed on
// to the high one: the cycle bridge over the Korte Prinsengracht (OSM 92316879) rose 3.3 m in one triangle to the
// Haarlemmer Houttuinen above it (feedback 8dcca1ef, 76b10d46, 1ac67000, 9a94f2dd). A bridge's surface has no such jump: a
// deck that puts one in a polygon lying mostly off it, and whose absence takes the jump away, is another bridge's.
import type { DeckSurface, HeightFn, Vec2 } from './surface.js';
import { GroundSurface } from './surface.js';

export const OWN_DECK = {
  /** A jump: this many metres between two samples at most `pairM` apart (a ramp of 100 % is not a street). */
  jumpM: 1.5, pairM: 1.5,
  /**
   * Another bridge lies over a polygon only when it stands at least this much (m) over the polygon's own level: nobody passes under less, so
   * that is a carriageway beside it. A strip of the Westrandweg fell 1.6 m through its own deck (52.39311, 4.80553). In the whole city
   * the three real ones stand 3.4 m or more over, the others 1.6 m or less (2026-12-24).
   */
  overM: 2.5,
  /** Spacing of the samples, m. */
  stepM: 0.75,
  /** A polygon lying on the deck for at least this share is that deck's own. */
  onMax: 0.5,
  /** How far beside a deck its level reaches, m (deckLevelHeight). */
  reachM: 15,
  /** A polygon on a deck's width this near its measured end, m, where that end is declared (DeckProfile.landing), is the deck's own road. */
  landM: 4,
} as const;

type Sample = { x: number; y: number };

/** Points on a grid inside a polygon's triangles, by grid cell. */
function samples(flat: readonly number[], tris: readonly number[]): Map<string, Sample> {
  const out = new Map<string, Sample>(), S = OWN_DECK.stepM;
  for (let t = 0; t < tris.length; t += 3) {
    const [a, b, c] = [tris[t] * 2, tris[t + 1] * 2, tris[t + 2] * 2];
    const det = (flat[b] - flat[a]) * (flat[c + 1] - flat[a + 1]) - (flat[c] - flat[a]) * (flat[b + 1] - flat[a + 1]);
    if (Math.abs(det) < 1e-6) continue;
    const i1 = Math.floor(Math.max(flat[a], flat[b], flat[c]) / S), j1 = Math.floor(Math.max(flat[a + 1], flat[b + 1], flat[c + 1]) / S);
    for (let i = Math.ceil(Math.min(flat[a], flat[b], flat[c]) / S); i <= i1; i++) for (let j = Math.ceil(Math.min(flat[a + 1], flat[b + 1], flat[c + 1]) / S); j <= j1; j++) {
      const x = i * S, y = j * S;
      const u = ((x - flat[a]) * (flat[c + 1] - flat[a + 1]) - (flat[c] - flat[a]) * (y - flat[a + 1])) / det, v = ((flat[b] - flat[a]) * (y - flat[a + 1]) - (x - flat[a]) * (flat[b + 1] - flat[a + 1])) / det;
      if (u >= 0 && v >= 0 && u + v <= 1) out.set(`${i},${j}`, { x, y });
    }
  }
  return out;
}

/** Does the surface jump between two neighbouring samples? */
function jumps(pts: ReadonlyMap<string, Sample>, height: HeightFn): boolean {
  const z = new Map<string, number>(), at = (k: string, p: Sample) => { let v = z.get(k); if (v === undefined) z.set(k, v = height(p.x, p.y)); return v; };
  const n = Math.round(OWN_DECK.pairM / OWN_DECK.stepM);
  for (const [k, p] of pts) {
    const [i, j] = k.split(',').map(Number);
    for (const o of [`${i + n},${j}`, `${i},${j + n}`]) { const q = pts.get(o); if (q && Math.abs(at(k, p) - at(o, q)) > OWN_DECK.jumpM) return true; }
  }
  return false;
}

/**
 * Does the polygon lie on this deck at a declared end? The deck comes down to the street there: nobody's bridge overhead. The IJdoornlaan
 * viaduct is 75 m long and measured over its last 11 m; the rest hangs in the hole under it, so without the deck the whole piece lay
 * smooth, 3.5 m down, and the deck counted as another bridge's (52.39999, 4.9386).
 */
function atDeclaredEnd(d: DeckSurface, flat: readonly number[]): boolean {
  const p = d.profile, land = p.landing, last = p.s[p.s.length - 1];
  if (!land) return false;
  for (let i = 0; i < flat.length; i += 2) {
    const at = GroundSurface.locate(d, flat[i], flat[i + 1]);
    if (at.d === Infinity || at.lateral > at.halfWidth) continue;
    if ((land[0] > 0 && at.s <= land[0] + OWN_DECK.landM) || (land[1] > 0 && at.s >= last - land[1] - OWN_DECK.landM)) return true;
  }
  return false;
}

/**
 * The decks near a deck polygon that are another bridge's; empty for nearly every polygon. `heightWithout(decks)`: the
 * polygon's height with those decks left out, and with none for the empty set.
 */
export function foreignDecks(decks: readonly DeckSurface[], flat: readonly number[], tris: readonly number[], heightWithout: (not: ReadonlySet<DeckSurface>) => HeightFn): Set<DeckSurface> {
  const none = new Set<DeckSurface>(), R = OWN_DECK.reachM;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < flat.length; i += 2) { x0 = Math.min(x0, flat[i]); x1 = Math.max(x1, flat[i]); y0 = Math.min(y0, flat[i + 1]); y1 = Math.max(y1, flat[i + 1]); }
  const candidates = decks.filter(d => { const b = d.profile.bbox; return b[2] > x0 - R && b[0] < x1 + R && b[3] > y0 - R && b[1] < y1 + R; });
  if (!candidates.length) return none;
  // Only a deck that reaches a part of the polygon can put a jump in it. The corners tell for nearly every polygon, without a height.
  const partly = candidates.filter(d => {
    let reached = false, free = false;
    for (let i = 0; i < flat.length && !(reached && free); i += 2) { const at = GroundSurface.locate(d, flat[i], flat[i + 1]); if (at.d !== Infinity && at.lateral <= at.halfWidth + (d.profile.edges ? 0.5 : R)) reached = true; else free = true; }
    return reached && free;
  });
  if (!partly.length) return none;
  const pts = samples(flat, tris);
  if (pts.size < 2) return none;
  const others = partly.filter(d => {
    let on = 0;
    for (const p of pts.values()) { const at = GroundSurface.locate(d, p.x, p.y); if (at.d !== Infinity && at.lateral <= at.halfWidth) on++; }
    return on < OWN_DECK.onMax * pts.size && !atDeclaredEnd(d, flat);
  });
  if (!others.length || !jumps(pts, heightWithout(none))) return none;
  const all = heightWithout(none), points = [...pts.values()];
  for (let i = 0; i < flat.length; i += 2) points.push({ x: flat[i], y: flat[i + 1] });
  for (const d of others) {
    const not = new Set([d]), own = heightWithout(not);
    if (!jumps(pts, own) && points.some(p => all(p.x, p.y) - own(p.x, p.y) >= OWN_DECK.overM)) return not;
  }
  return none;
}

/**
 * The same for the slab under a footprint no deck was measured for: it runs on past the footprint to the bank, and there it
 * stood up as a wall against the high bridge. Where another deck lifts the riding surface more than a jump over the
 * footprint's own level (its median), the slab lies on the ground.
 */
export function ownSlabHeight(ring: readonly Vec2[], height: HeightFn, ground: HeightFn): HeightFn {
  const own = ring.map(p => height(p[0], p[1])).sort((a, b) => a - b)[ring.length >> 1];
  return (x, y) => { const z = height(x, y); if (z <= own + OWN_DECK.jumpM) return z; const g = ground(x, y); return z - g > OWN_DECK.jumpM ? g : z; };
}
