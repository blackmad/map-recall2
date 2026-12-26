// Surveyed ground over mapped water (pure): the plein bridges the water mask must not cut.
//
// User 2026-10-30 at the Muntplein ("what is happening with the roads here"): blue water patches showed through the
// klinker beside the Muntsluis. The Muntplein is one 60 m wide bridge over the Singel; BGT surveys it as ground road
// (relatieve hoogteligging 0, one partition with no water in it), the measured deck (BRU0001, bridges.json) is a 7 m
// strip, and elevation-v1's water polygon runs on under the whole plein. The road layers are cut by the water mask
// minus the decks (groundCell CUT_CHANNEL 1), so every road triangle over the Singel outside the 7 m strip was
// discarded and the canal showed through.
//
// Rule: a BGT ground polygon (h = 0, any class) whose interior lies over mapped water where the relief stands at street
// height above that water (AHN sees a deck, not a canal) is a deck: its ring joins the water mask's deck rings, so the
// mask never cuts it. Samples on a WET_STEP_M grid count only WET_INSET_M inside both the polygon and the water (the
// quay slivers where OSM water and BGT road disagree by a metre stay cut, as before), and only where the relief is
// WET_CLEAR_M over the water level (over open canal the smoothed relief stays within ~1.2 m of the water, at the
// Muntplein it is 2.6 m over it). WET_MIN_SAMPLES of them make the polygon a deck. Then the narrow polygons of the
// same plein (a fietspad, a kerb strip: too narrow for the inset) join where they lie over the water at street height
// within WET_NEAR_M of a deck found so (WET_NEAR_SAMPLES samples on a 1 m grid): the Muntplein's cycle path stayed cut.

//
// Quay heads (David 2026-12-26 on the Hennetjesbrug: "bridge looks all wrong"). A bridge often rests on two brick heads
// that stand out from the quays; the survey has them as ground beside its deck polygon, the mapped water runs on over them
// to the straight quay. The rule above missed them where the quay lies less than 2 m over the water: 148 of the 1,627
// bridges looked at spanned the whole canal, twice too far by the city's own passage widths (62 of them listed: 9.0 m off
// on average, 4.4 m with the heads drawn). A ground polygon against a deck polygon needs only HEAD_CLEAR_M.

import { decodeRoadLine, type RoadSurface } from './roadCells.js';
import type { Vec2 } from './surface.js';

export const WET_STEP_M = 2;
export const WET_INSET_M = 1.5;
export const WET_CLEAR_M = 2;
export const WET_MIN_SAMPLES = 3;
export const WET_NEAR_M = 3;
export const WET_NEAR_SAMPLES = 2;
export const WET_NEAR_ROUNDS = 4;
/** A quay head's relief stands at least this far over the water: more than open water's own noise, less than a polder's low bank. */
export const HEAD_CLEAR_M = 0.4;
/** A quay head's polygon comes this near to the deck polygon it carries, m (they share an edge, drawn twice). */
export const HEAD_JOIN_M = 0.5;
/** The relief is read this far round where they meet, m. */
const HEAD_REACH_M = 15;

/**
 * The even-odd point-in-ring test for one ring asked at many points of a grid: its crossings with a line of constant y
 * are found once per y, not once per point (a fifth of a cell's build went there, 2026-12-22).
 */
function ringTest(r: readonly Vec2[]): (x: number, y: number) => boolean {
  const rows = new Map<number, number[]>();
  return (x, y) => {
    let row = rows.get(y);
    if (!row) {
      row = [];
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const [xi, yi] = r[i], [xj, yj] = r[j];
        if ((yi > y) !== (yj > y)) row.push(((xj - xi) * (y - yi)) / (yj - yi) + xi);
      }
      rows.set(y, row);
    }
    let c = false;
    for (const at of row) if (x < at) c = !c;
    return c;
  };
}

export interface WetGroundInput {
  /** Inside a mapped water polygon. */
  wet: (x: number, y: number) => boolean;
  /** Relief (the land surface without decks). */
  ground: (x: number, y: number) => number;
  /** Water surface level there. */
  waterZ: (x: number, y: number) => number;
  /** Bounding box of the water polygons (polygons wholly outside it are skipped unsampled). */
  waterBox?: readonly [number, number, number, number] | null;
  /** The relief's clearance over the water that makes a sample a deck; default WET_CLEAR_M (measuring only, lane F1b). */
  clearM?: number;
  /**
   * The survey's deck polygons (h ≥ 1) near the cell: they seed the narrow-polygon rounds as a found deck does (they are
   * not returned; the mask already takes them). Lane fb-bridges-20261119 (`wetNearDecks`): at the Torensluis (c16d3403)
   * the quay paving beside the bridge's deck polygon reaches 2 m over the Singel's mapped water, too narrow for the
   * inset, and with no plein found first the rounds never ran: the mask cut a 1.5 m water slit through the plein. The
   * Doelensluis (4c1344ce) kept a water notch at its east abutment the same way. Absent: as before.
   */
  decks?: readonly (readonly Vec2[])[];
  /** Ground that carries a deck polygon's end is a quay head from HEAD_CLEAR_M over the water (see the header). Absent: as before 2026-12-26. */
  heads?: boolean;
}

/** Outer rings of the ground polygons (h = 0) that stand over water as a deck (see the header). */
export function wetGroundRings(surfaces: readonly RoadSurface[], input: WetGroundInput): Vec2[][] {
  const out: Vec2[][] = [], wb = input.waterBox, clear = input.clearM ?? WET_CLEAR_M;
  if (wb === null) return out;
  for (const s of surfaces) {
    if (s.h !== 0 || !s.r.length) continue;
    const rings = s.r.map(decodeRoadLine), o = rings[0];
    if (o.length < 3) continue;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of o) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    if (x1 - x0 < 2 * WET_INSET_M || y1 - y0 < 2 * WET_INSET_M) continue;
    if (wb && (x1 < wb[0] || x0 > wb[2] || y1 < wb[1] || y0 > wb[3])) continue;
    const [outer, ...holes] = rings.map(ringTest);
    const inside = (x: number, y: number) => outer(x, y) && !holes.some(h => h(x, y));
    // No sample outside the water's box is wet.
    if (wb) { x0 = Math.max(x0, wb[0]); y0 = Math.max(y0, wb[1]); x1 = Math.min(x1, wb[2]); y1 = Math.min(y1, wb[3]); }
    const deep = (x: number, y: number) => inside(x, y) && input.wet(x, y);
    let n = 0;
    for (let x = Math.ceil(x0 / WET_STEP_M) * WET_STEP_M; x <= x1 && n < WET_MIN_SAMPLES; x += WET_STEP_M) {
      for (let y = Math.ceil(y0 / WET_STEP_M) * WET_STEP_M; y <= y1 && n < WET_MIN_SAMPLES; y += WET_STEP_M) {
        if (!deep(x, y)) continue;
        const d = WET_INSET_M;
        if (!(deep(x + d, y) && deep(x - d, y) && deep(x, y + d) && deep(x, y - d))) continue;
        if (input.ground(x, y) - input.waterZ(x, y) >= clear) n++;
      }
    }
    if (n >= WET_MIN_SAMPLES) out.push(o);
  }
  const seeds = input.decks ?? [];
  if (!out.length && !seeds.length) return out;
  // Then the plein's narrow polygons beside a deck found so far, repeated while it grows (a fietspad beside a kerb strip
  // beside the carriageway deck), at most WET_NEAR_ROUNDS times.
  const boxOf = (r: readonly Vec2[]) => r.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);
  const decks = [...out, ...seeds].map(r => ({ r, box: boxOf(r) }));
  const tests = new Map<readonly Vec2[], ReturnType<typeof ringTest>>();
  const within = (ring: readonly Vec2[], x: number, y: number) => { let t = tests.get(ring); if (!t) tests.set(ring, t = ringTest(ring)); return t(x, y); };
  const nearDeck = (x: number, y: number) => decks.some(({ r, box }) => x >= box[0] - WET_NEAR_M && x <= box[2] + WET_NEAR_M && y >= box[1] - WET_NEAR_M && y <= box[3] + WET_NEAR_M
    && [[0, 0], [WET_NEAR_M, 0], [-WET_NEAR_M, 0], [0, WET_NEAR_M], [0, -WET_NEAR_M]].some(([dx, dy]) => within(r, x + dx, y + dy)));
  const rest = surfaces.filter(s => s.h === 0 && s.r.length).map(s => s.r.map(decodeRoadLine)).filter(rings => rings[0].length >= 3 && !out.some(f => f.length === rings[0].length && f[0][0] === rings[0][0][0] && f[0][1] === rings[0][0][1]));
  const surveyed = seeds.map(r => ({ r, box: boxOf(r) })), joins = (x: number, y: number) => surveyed.some(({ r, box }) => x >= box[0] - HEAD_JOIN_M && x <= box[2] + HEAD_JOIN_M && y >= box[1] - HEAD_JOIN_M && y <= box[3] + HEAD_JOIN_M
    && r.some((a, i) => { const b = r[(i + 1) % r.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) <= HEAD_JOIN_M; }));
  /** Two corners or more against a deck polygon, over the mapped water, and land there by the relief. */
  const isHead = (rings: readonly (readonly Vec2[])[]) => {
    const o = rings[0], at = o.filter(([x, y]) => input.wet(x, y) && joins(x, y));
    if (at.length < 2) return false;
    const [x0, y0, x1, y1] = boxOf(o);
    let n = 0, dry = 0;
    for (let x = Math.ceil(x0); x <= x1; x++) for (let y = Math.ceil(y0); y <= y1; y++) {
      if (!at.some(p => Math.abs(p[0] - x) < HEAD_REACH_M && Math.abs(p[1] - y) < HEAD_REACH_M) || !within(o, x, y) || rings.some((h, k) => k > 0 && within(h, x, y)) || !input.wet(x, y)) continue;
      n++; if (input.ground(x, y) - input.waterZ(x, y) >= HEAD_CLEAR_M) dry++;
    }
    return n >= WET_NEAR_SAMPLES && dry * 2 >= n;
  };
  for (let round = 0; round < WET_NEAR_ROUNDS; round++) {
    let grew = false;
    for (let i = rest.length - 1; i >= 0; i--) {
      const rings = rest[i], o = rings[0], [x0, y0, x1, y1] = boxOf(o);
      if (!decks.some(({ box }) => !(x1 < box[0] - WET_NEAR_M || x0 > box[2] + WET_NEAR_M || y1 < box[1] - WET_NEAR_M || y0 > box[3] + WET_NEAR_M))) continue;
      let n = 0;
      for (let x = Math.ceil(x0); x <= x1 && n < WET_NEAR_SAMPLES; x++) for (let y = Math.ceil(y0); y <= y1 && n < WET_NEAR_SAMPLES; y++) {
        if (!within(o, x, y) || rings.some((h, k) => k > 0 && within(h, x, y)) || !input.wet(x, y)) continue;
        if (input.ground(x, y) - input.waterZ(x, y) >= clear && nearDeck(x, y)) n++;
      }
      if (n < WET_NEAR_SAMPLES && !(input.heads && isHead(rings))) continue;
      out.push(o); decks.push({ r: o, box: boxOf(o) }); rest.splice(i, 1); grew = true;
    }
    if (!grew) break;
  }
  return out;
}
