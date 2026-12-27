// The embankment behind a bridge over dry land (the A10 over the Changiweg, 2026-12-20).
//
// AHN has no ground under a deck, and its interpolation starts sloping down 15 to 25 m before the bridge, where the real
// embankment runs on level to the abutment. A dry way deck takes its ends from the relief there, so the whole bridge was
// drawn 1 to 3.6 m too low, into the street below. Each strip (embankments.json, planned by
// scripts/own-ground/stage-embankments.ts) holds the embankment's own level up to the bridge. The relief is only ever raised.
import STRIPS from './embankments.json' with { type: 'json' };
import { toLocal } from './groundStore.js';
import type { Vec2 } from './surface.js';

/** `pts` from the bridge's end back to where the survey is level; `nap` the level at each; `l`, `r` the level width each side (m); `bl`, `br` how far the bank may run out beyond it (BANK_MAX_M when absent; less beside a path below); `f` where the raised ground starts, `e` where the surveyed deck over it ends: metres behind the first point, and the slant (more per metre to the left). */
export interface Embankment { id: string; pts: [number, number][]; nap: number[]; l: number; r: number; bl?: number; br?: number; f?: [number, number]; e?: [number, number]; /** The level at which its own bridge ends there (NAP), where that is measured. */ deck?: number; /** No bridge end near enough to check it by: it says nothing about the road beside it. */ unsure?: boolean }
export const EMBANKMENTS = STRIPS as unknown as readonly Embankment[];
/** A strip laid by hand, where the road turns a corner right behind its bridge: the planner only looks straight back. */
export const HAND_ID = 'hand';
/** What stage-embankments.ts writes: the strips it planned, and those by hand as they were in the file. */
export const withHandStrips = (planned: readonly Embankment[], before: readonly Embankment[]): Embankment[] => [...planned.filter(s => !s.id.startsWith(HAND_ID)), ...before.filter(s => s.id.startsWith(HAND_ID))].sort((a, b) => (a.id < b.id ? -1 : 1));
/** Beside the strip the bank falls off at this many metres out per metre down. */
export const BANK_RUN = 1.5;
/** The strip's bank reaches no further than this, metres. */
export const BANK_MAX_M = 8;
/** Under the surveyed deck the raised ground lies this much lower, up to UNDER_EDGE_M before the deck's edge: the paving that slopes
 *  down under the bridge would come up through its road. More than PASS_EXTEND_M (wayDecks.ts) even on a sloping bridge whose
 *  chord lies below the embankment top (Hasseltweg OSM474659915): with less room the paving is laid on the deck. The deck's own end stands on the strip 6 m back, past UNDER_MAX_M. */
export const UNDER_SINK_M = 1.1, UNDER_EDGE_M = 0.3, UNDER_MAX_M = 5.5;
/** Two strips run beside each other when their lines go the same way (cosine) and lie this far apart, metres. Behind its last point a strip still marks its road for this far, at its last level. */
/** A strip that starts further than this below its own bridge's end was measured in a dip; it says nothing about the road beside it, metres. */
const UNSURE_M = 0.6;
const SAME_WAY = 0.87, BESIDE_M = 2, BEHIND_M = 16;
const BUCKET = 64, key = (i: number, j: number) => i * 65536 + j;

export function embankmentRelief(relief: (x: number, y: number) => number, datumNAP: number, strips: readonly Embankment[] = STRIPS as unknown as Embankment[]): (x: number, y: number) => number {
  if (!strips.length) return relief;
  const buckets = new Map<number, { pts: Vec2[]; z: number[]; l: number; r: number; bl: number; br: number; f: [number, number]; e: [number, number]; short: number; long: number; sure: boolean }[]>();
  for (const s of strips) {
    const pts = s.pts.map(p => toLocal(p[0], p[1]) as Vec2), f = { pts, z: s.nap.map(v => v - datumNAP), l: s.l, r: s.r, bl: s.bl ?? BANK_MAX_M, br: s.br ?? BANK_MAX_M, f: s.f ?? [0, 0] as [number, number], e: s.e ?? [-99, 0] as [number, number], short: s.deck === undefined ? 0 : Math.max(0, s.deck - s.nap[0]), long: Math.hypot(pts[pts.length - 1][0] - pts[0][0], pts[pts.length - 1][1] - pts[0][1]) || 1, sure: !s.unsure && (s.deck === undefined || s.deck - s.nap[0] <= UNSURE_M) }, w = Math.max(s.l, s.r) + BANK_MAX_M, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    for (let i = Math.floor((Math.min(...xs) - w) / BUCKET); i <= Math.floor((Math.max(...xs) + w) / BUCKET); i++) for (let j = Math.floor((Math.min(...ys) - w) / BUCKET); j <= Math.floor((Math.max(...ys) + w) / BUCKET); j++) { const k = key(i, j), list = buckets.get(k); if (list) list.push(f); else buckets.set(k, [f]); }
  }
  return (x, y) => {
    const z0 = relief(x, y), list = buckets.get(key(Math.floor(x / BUCKET), Math.floor(y / BUCKET)));
    if (!list) return z0;
    const hits: { side: number; wide: number; out: number; level: number; /** Where its road really is: it meets its bridge. */ road: number; sure: boolean; sink: number; ux: number; uy: number; raise: boolean }[] = [];
    for (const f of list) for (let i = 0; i + 1 < f.pts.length; i++) {
      const [ax, ay] = f.pts[i], bx = f.pts[i + 1][0] - ax, by = f.pts[i + 1][1] - ay, l2 = bx * bx + by * by, last = i + 2 === f.pts.length;
      // Two points on one spot have no direction: the piece would raise ground far to its side.
      if (l2 < 0.04) continue;
      const len = Math.sqrt(l2);
      let t = ((x - ax) * bx + (y - ay) * by) / l2, side = (bx * (y - ay) - by * (x - ax)) / len;
      // On the outside of a bend neither piece reaches the wedge between them: a groove across the road beside it. It takes the corner's level.
      if (t < 0 && i > 0) { const [px, py] = f.pts[i - 1], qx = ax - px, qy = ay - py; if ((x - px) * qx + (y - py) * qy <= qx * qx + qy * qy) continue; side = Math.sign(side) * Math.hypot(x - ax, y - ay); t = 0; }
      // Nothing behind its last point (the survey is level there already), nothing under the bridge in front of it.
      if (t > 1 && (!last || (t - 1) * len > BEHIND_M)) continue;
      const w = side >= 0 ? f.l : f.r, out = Math.abs(side) - w, reach = w + (side >= 0 ? f.bl : f.br);
      if (Math.abs(side) > reach) continue;
      const ux = f.pts[1][0] - f.pts[0][0], uy = f.pts[1][1] - f.pts[0][1], ul = Math.hypot(ux, uy) || 1, dx = x - f.pts[0][0], dy = y - f.pts[0][1], across = (ux * dy - uy * dx) / ul;
      const along = (ux * dx + uy * dy) / ul, aside = Math.max(-f.r, Math.min(f.l, across));
      if (along < f.f[0] + f.f[1] * aside) continue;
      hits.push({ side, wide: w, out, level: f.z[i] + (f.z[i + 1] - f.z[i]) * Math.max(0, Math.min(1, t)), road: 0, sure: f.sure, sink: along < Math.min(UNDER_MAX_M, f.e[0] + f.e[1] * aside - UNDER_EDGE_M) ? UNDER_SINK_M : 0, ux: bx / len, uy: by / len, raise: t <= 1 });
      const h = hits[hits.length - 1]; h.road = h.level + f.short * Math.max(0, Math.min(1, 1 - along / f.long));
    }
    const bank = (a: (typeof hits)[number]) => Math.max(0, a.out) / BANK_RUN;
    let z = z0, most = -Infinity;
    if (hits.length > 1) for (const a of hits) if (a.raise) most = Math.max(most, a.level - bank(a) - a.sink);
    for (const a of hits) {
      if (!a.raise) continue;
      let v = (hits.length > 1 ? a.road : a.level) - bank(a), sink = a.sink, past: typeof a | undefined, next: typeof a | undefined;
      // Beside another road's strip: the higher one lay over the lower road (28 cm at 52.335800, 4.941470; 1.1 m at 52.391880, 4.912800).
      // Past that road's line it stands no higher than that road; between the two lines the ground goes evenly from the one to the other.
      for (const b of hits) {
        if (b === a || !b.sure || a.ux * b.ux + a.uy * b.uy < SAME_WAY || Math.abs(a.side - b.side) < BESIDE_M) continue;
        if (a.side >= 0 === b.side >= 0) { if (Math.abs(b.side) < Math.abs(a.side) && (!past || Math.abs(b.side) < Math.abs(past.side))) past = b; } else if (!next || Math.abs(b.side) < Math.abs(next.side)) next = b;
      }
      if (past) { v = Math.min(v, past.road); sink = Math.max(sink, past.sink); }
      else if (next && a.out <= 0 && next.out <= 0) {
        // Evenly over the part both strips cover, so that it meets each strip's own level where the other one ends.
        const at = Math.abs(a.side), gap = at + Math.abs(next.side), from = Math.max(0, gap - next.wide), to = Math.min(gap, a.wide), t = to - from < 1e-6 ? 0.5 : Math.max(0, Math.min(1, (at - from) / (to - from)));
        v = a.road + (next.road - a.road) * t; sink = a.sink + (next.sink - a.sink) * t;
      }
      // It evens out what the strips raise, and raises nothing more itself: a ramp that starts too low goes up to its own bridge's end, but only as
      // far as the strips beside it stood already (the Heemstedestraat's bridges stood 1 m over their road, 52.351581, 4.845640).
      if (hits.length > 1) v = Math.min(v - sink, most); else v -= sink;
      if (v > z) z = v;
    }
    return z;
  };
}

/** Is a strip's front, where the raised ground stands up from the street, within FRONT_REACH_M? The land's 5 m height grid would smear that
 *  step over a quad: the road behind the bridge dipped up to 1.5 m. What drapes on the land asks the relief itself there. */
export const FRONT_REACH_M = 6;
export function embankmentFront(strips: readonly Embankment[] = STRIPS as unknown as Embankment[]): ((x: number, y: number) => boolean) | undefined {
  if (!strips.length) return undefined;
  const buckets = new Map<number, { x: number; y: number; ux: number; uy: number; l: number; r: number; f: [number, number] }[]>();
  for (const s of strips) {
    const [a, b] = [s.pts[0], s.pts[1]].map(p => toLocal(p[0], p[1])), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = Math.max(s.l, s.r) + BANK_MAX_M + 2 * FRONT_REACH_M;
    const f = { x: a[0], y: a[1], ux: (b[0] - a[0]) / d, uy: (b[1] - a[1]) / d, l: s.l + (s.bl ?? BANK_MAX_M), r: s.r + (s.br ?? BANK_MAX_M), f: s.f ?? [0, 0] as [number, number] };
    for (let i = Math.floor((a[0] - w) / BUCKET); i <= Math.floor((a[0] + w) / BUCKET); i++) for (let j = Math.floor((a[1] - w) / BUCKET); j <= Math.floor((a[1] + w) / BUCKET); j++) { const k = key(i, j), list = buckets.get(k); if (list) list.push(f); else buckets.set(k, [f]); }
  }
  return (x, y) => !!buckets.get(key(Math.floor(x / BUCKET), Math.floor(y / BUCKET)))?.some(f => {
    const dx = x - f.x, dy = y - f.y, across = f.ux * dy - f.uy * dx;
    return across <= f.l && across >= -f.r && Math.abs(f.ux * dx + f.uy * dy - f.f[0] - f.f[1] * across) <= FRONT_REACH_M;
  });
}

/** The strips with a point in one of `zones` (local metres): where a record opts out of the level model (game.levelsOff) the ground stands as the default draws it. */
export function embankmentsIn(zones: readonly (readonly Vec2[])[], strips: readonly Embankment[] = STRIPS as unknown as Embankment[]): Embankment[] {
  const inside = (r: readonly Vec2[], x: number, y: number) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
  return strips.filter(s => s.pts.some(p => { const [x, y] = toLocal(p[0], p[1]); return zones.some(z => inside(z, x, y)); }));
}
