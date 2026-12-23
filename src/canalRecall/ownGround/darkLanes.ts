// Cycle lanes the map says are black or grey (David 2026-12-22, Haarlemmerstraat by the Ekoplaza: "broken bike lane").
//
// The survey draws the lane's own fietspad polygon, and every fietspad was drawn red: on the Haarlemmerstraat a red band
// half the road wide that stopped dead where the street turns to brick. The street photos show plain asphalt with a bike
// sign, and OSM says so too: `cycleway:left:surface:colour=black`. So the streets that say it are walked, and the
// fietspad polygons lying along the side they name take the street's own surface (RoadIndex.greyLanes). OSM is out of
// date on some: all 16 streets it calls black or grey were looked up in the 2025 street photos, one photo each, and four
// are red now (LANES_READ_RED). A lane without a colour stays red: 528 red pieces lie along such lanes, and of a random 48 looked up in the photos 40 of
// the 45 readable ones are red. One photo in nearly every one of their 94 streets, and every piece of the doubtful ones,
// gave the streets that are not (LANES_READ_PLAIN). Paths of their own stay too
// (`highway=cycleway`): the paving register and the aerial photo decide those (build:road-paving). Pure.

import { pointAt, stations } from './drape.js';
import type { Vec2 } from './surface.js';

const DARK = new Set(['black', 'grey', 'gray', 'dark_grey', 'dark_gray']);
/** Lanes without a colour in OSM that the photos of 2025 show in the street's own asphalt, brick or concrete. Mixed, so not
 *  here: Frederiksplein (107 m2 plain at 52.3606,4.8996, red beyond) and Zuideinde (plain by the ring road only). */
export const LANES_READ_PLAIN: ReadonlySet<string> = new Set(['Anna Pavlovastraat', 'Distelweg', 'Haarlemmer Houttuinen', 'Jan van Galenstraat', 'Koningsplein', 'Oosteinde', 'Prinses Irenelaan', 'Tweede Nassaustraat', 'Van Limburg Stirumstraat', 'Wingerdweg']);
/** Lanes OSM calls black or grey that the street photos of 2025 show red. */
export const LANES_READ_RED: ReadonlySet<string> = new Set(['Beethovenstraat', 'Olympiaweg', 'Paulus Potterstraat', 'Beemsterstraat']);
/** Stations along a way, and how far out from it a lane's polygon is looked for (a wide street's half, m). */
const STEP_M = 2, REACH_M = 7, OUT_STEP_M = 0.4;
/** A polygon turns grey when a dark lane runs along at least this share of its length. */
export const DARK_LANE_SHARE = 0.5;

type Tags = Record<string, string>;
export interface DarkLane { points: readonly Vec2[]; /** Left (1) or right (-1) of the way. */ side: 1 | -1 }

const laneColour = (tags: Tags, side: 'left' | 'right') => tags[`cycleway:${side}:surface:colour`] ?? tags['cycleway:both:surface:colour'] ?? tags['cycleway:surface:colour'];

/** A lane without a colour in a street read as plain. Only for the surveyed strips: a lane ribbon is drawn where the aerial photo reads red. */
function readPlain(tags: Tags, side: 'left' | 'right'): boolean {
  const kind = tags[`cycleway:${side}`] ?? tags['cycleway:both'] ?? tags.cycleway;
  return kind === 'lane' && !laneColour(tags, side) && LANES_READ_PLAIN.has(tags.name ?? '');
}

/** Is a street's cycle lane on one side black or grey? */
export function isDarkLane(tags: Tags, side: 'left' | 'right'): boolean {
  const colour = laneColour(tags, side);
  return !!colour && DARK.has(colour) && !LANES_READ_RED.has(tags.name ?? '');
}

export function darkLanes(ways: readonly { tags: Tags; points: readonly Vec2[] }[]): DarkLane[] {
  const out: DarkLane[] = [];
  for (const w of ways) {
    if (w.points.length < 2) continue;
    if (isDarkLane(w.tags, 'left') || readPlain(w.tags, 'left')) out.push({ points: w.points, side: 1 });
    if (isDarkLane(w.tags, 'right') || readPlain(w.tags, 'right')) out.push({ points: w.points, side: -1 });
  }
  return out;
}

/**
 * The fietspad polygons along dark lanes, each with the surface of the street beside it (the one most stations read).
 * `cycleAt`: the ground-level cycle polygon under a point, or -1; `streetAt`: the carriageway's surface there, or null;
 * `lengthOf`: a polygon's length.
 */
export function darkLanePieces<S extends string>(lanes: readonly DarkLane[], cycleAt: (x: number, y: number) => number, streetAt: (x: number, y: number) => S | null, lengthOf: (k: number) => number): { piece: number; surface: S }[] {
  const along = new Map<number, { m: number; votes: Map<S, number> }>();
  for (const { points, side } of lanes) {
    const st = stations(points), total = st[st.length - 1];
    for (let s = Math.min(STEP_M, total) / 2; s < total; s += STEP_M) {
      const p = pointAt(points, st, s), a = pointAt(points, st, Math.max(0, s - 0.5)), b = pointAt(points, st, Math.min(total, s + 0.5)), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (!len) continue;
      const nx = -(b[1] - a[1]) / len * side, ny = (b[0] - a[0]) / len * side;
      let street: S | null = null;
      for (let o = 0; o <= REACH_M; o += OUT_STEP_M) {
        const x = p[0] + nx * o, y = p[1] + ny * o, k = cycleAt(x, y);
        if (k < 0) { street = streetAt(x, y) ?? street; continue; }
        const e = along.get(k) ?? along.set(k, { m: 0, votes: new Map() }).get(k)!;
        e.m += STEP_M;
        if (street) e.votes.set(street, (e.votes.get(street) ?? 0) + 1);
        break;
      }
    }
  }
  const out: { piece: number; surface: S }[] = [];
  for (const [piece, e] of along) {
    const top = [...e.votes].sort((a, b) => b[1] - a[1])[0];
    if (top && e.m >= DARK_LANE_SHARE * lengthOf(piece)) out.push({ piece, surface: top[0] });
  }
  return out;
}
