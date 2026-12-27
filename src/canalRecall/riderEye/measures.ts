/**
 * What is wrong with the ground in one view from the bike (raster.ts), as shares of the picture. None of these judges a
 * picture: each compares what is drawn with a fact (the survey's class there, another layer's depth, the height beside it).
 *
 *   wrong    the ground seen is not what the city survey has at that spot, nor within WRONG_REACH_M of it
 *   hole     nothing is drawn below the horizon where the ground should be
 *   step     two pieces of ground one above the other, 15 cm to 1.2 m apart, with the background showing between them
 *   tie      two ground layers so close in depth that they swap as the camera moves
 *   steep    a facet of paving that leans 12 degrees or more and climbs 3 cm or more (less is a hairline nobody sees), away from mapped stairs and ramps;
 *            a strip narrower than STEEP_WIDTH_M is a crease beside a kerb, not a slope
 *   deckless a bridge in the survey whose deck is not drawn: its road lies on what it should cross
 */
import { pointAt, rayAt, NOTHING, type Seen, type View } from './raster.js';

export const MEASURES = ['wrong', 'hole', 'step', 'tie', 'steep', 'deckless'] as const;
export type Measure = (typeof MEASURES)[number];
export const WRONG_REACH_M = 0.2, STEP_MIN_M = 0.15, STEP_MAX_M = 1.2, STEP_ACROSS_M = 1, HOLE_REACH_M = 120, HOLE_BELOW_DEG = 1, STEEP_DEG = 12, STEEP_RISE_M = 0.03, STEEP_WIDTH_M = 0.3, SLOPE_RUN_M = 1;

export interface Facts {
  /** Is this code a ground surface (not a building, a kerb, a post)? */
  ground: (code: number) => boolean;
  /** Does what is drawn here contradict the survey? */
  wrong: (code: number, x: number, y: number, z: number) => boolean;
  /** Paving that must not lean, at this spot. */
  level: (code: number, x: number, y: number) => boolean;
  /** The survey has a bridge here and none is drawn. */
  deckless: (x: number, y: number, z: number) => boolean;
  /** Does the game draw ground at this spot at all (inside the loaded cells)? */
  covered: (x: number, y: number) => boolean;
  /** Height of the rider's ground. */
  floorZ: number;
}
export type Marks = Record<Measure, Uint8Array>;

const STEEP_UP = Math.cos(STEEP_DEG * Math.PI / 180);

export function measureView(v: View, s: Seen, f: Facts): Marks {
  const { width: W, height: H } = s, marks = Object.fromEntries(MEASURES.map(m => [m, new Uint8Array(W * H)])) as Marks;
  const horizonDrop = Math.tan(HOLE_BELOW_DEG * Math.PI / 180);
  for (let k = 0; k < W * H; k++) {
    const c = s.code[k];
    if (c === NOTHING) {
      const r = rayAt(v, k % W, Math.floor(k / W)), flat = Math.hypot(r[0], r[1]);
      if (-r[2] <= horizonDrop * flat) continue;
      // Land lower than the rider's still stops this ray before the end of what is loaded.
      const t = (v.eye[2] - f.floorZ + 2) / -r[2];
      if (t * flat < HOLE_REACH_M && f.covered(v.eye[0] + r[0] * t, v.eye[1] + r[1] * t)) marks.hole[k] = 1;
      continue;
    }
    if (!f.ground(c)) continue;
    const p = pointAt(v, s, k)!;
    if (s.tie[k] && f.ground(s.tie[k])) marks.tie[k] = 1;
    if (f.wrong(c, p[0], p[1], p[2])) marks.wrong[k] = 1;
    if (s.up[k] > 0.02 && s.up[k] < STEEP_UP && s.rise[k] >= STEEP_RISE_M && f.level(c, p[0], p[1])) marks.steep[k] = 1;
    if (f.deckless(p[0], p[1], p[2])) marks.deckless[k] = 1;
  }
  dropCreases(v, s, marks.steep);
  // Up each column: ground, then something further off, then ground again right above the first.
  for (let i = 0; i < W; i++) for (let j = H - 1; j > 1; j--) {
    const k = j * W + i, above = k - W;
    if (s.code[k] === NOTHING || !f.ground(s.code[k])) continue;
    const near = 1 / s.inv[k], gone = (q: number): boolean => !s.inv[q] || 1 / s.inv[q] > near + STEP_ACROSS_M + 0.5;
    if (!gone(above)) continue;
    let q = above, n = 0;
    while (q >= W && n < H / 6 && gone(q)) { q -= W; n++; }
    if (gone(q) || !f.ground(s.code[q])) continue;
    const a = pointAt(v, s, k)!, b = pointAt(v, s, q)!, rise = b[2] - a[2];
    if (rise >= STEP_MIN_M && rise <= STEP_MAX_M && Math.hypot(b[0] - a[0], b[1] - a[1]) <= STEP_ACROSS_M) for (let m = 1; m <= n; m++) marks.step[k - m * W] = 1;
  }
  return marks;
}

/** Every connected piece of marked pixels, as pixel numbers. */
function pieces(mark: Uint8Array, W: number, H: number): number[][] {
  const open = Uint8Array.from(mark), out: number[][] = [];
  for (let k0 = 0; k0 < open.length; k0++) {
    if (!open[k0]) continue;
    const piece = [k0]; open[k0] = 0;
    for (let n = 0; n < piece.length; n++) {
      const k = piece[n], x = k % W, y = (k - x) / W;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy, q = ny * W + nx; if (nx >= 0 && nx < W && ny >= 0 && ny < H && open[q]) { open[q] = 0; piece.push(q); } }
    }
    out.push(piece);
  }
  return out;
}
/**
 * Unmarks the steep pieces that are a crease and not a slope: seen from above narrower than STEEP_WIDTH_M (area over
 * length). A piece whose facets run SLOPE_RUN_M or more is a slope of which the picture shows only a part, and stays.
 */
function dropCreases(v: View, s: Seen, steep: Uint8Array): void {
  const { width: W, height: H } = s;
  for (const piece of pieces(steep, W, H)) {
    const run = piece.map(k => s.rise[k] * s.up[k] / Math.sqrt(1 - s.up[k] ** 2)).sort((a, b) => a - b)[piece.length >> 1];
    if (run >= SLOPE_RUN_M) continue;
    const at = new Map(piece.map(k => [k, pointAt(v, s, k)!]));
    let area = 0, length = 0;
    for (const [k, p] of at) {
      const a = at.get(k + 1), b = at.get(k + W);
      if (!a || !b) continue;
      const ax = a[0] - p[0], ay = a[1] - p[1], bx = b[0] - p[0], by = b[1] - p[1];
      // Neighbours in the picture that lie a metre apart are two surfaces, one behind the other.
      if (Math.hypot(ax, ay) < 1 && Math.hypot(bx, by) < 1) area += Math.abs(ax * by - ay * bx);
    }
    for (let deg = 0; deg < 180; deg += 10) {
      const c = Math.cos(deg * Math.PI / 180), d = Math.sin(deg * Math.PI / 180); let lo = Infinity, hi = -Infinity;
      for (const p of at.values()) { const e = p[0] * c + p[1] * d; lo = Math.min(lo, e); hi = Math.max(hi, e); }
      length = Math.max(length, hi - lo);
    }
    if (area < STEEP_WIDTH_M * length) for (const k of piece) steep[k] = 0;
  }
}

export interface Blob { px: number; x: number; y: number; w: number; h: number }
/** Marked pixels in connected pieces of at least `least` pixels, largest first; positions as shares of the picture. */
export function blobs(mark: Uint8Array, W: number, H: number, least: number): Blob[] {
  const out: Blob[] = [];
  for (const piece of pieces(mark, W, H)) {
    if (piece.length < least) continue;
    let x0 = W, x1 = 0, y0 = H, y1 = 0;
    for (const k of piece) { const x = k % W, y = (k - x) / W; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    out.push({ px: piece.length, x: x0 / W, y: y0 / H, w: (x1 - x0 + 1) / W, h: (y1 - y0 + 1) / H });
  }
  return out.sort((a, b) => b.px - a.px);
}
/** Marked pixels within `radius` (a share of the width) of a point of the picture. */
export function marksNear(mark: Uint8Array, W: number, H: number, at: { x: number; y: number }, radius: number): number {
  const cx = at.x * W, cy = at.y * H, r = radius * W; let n = 0;
  for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(H - 1, cy + r); y++) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(W - 1, cx + r); x++) if (mark[y * W + x] && (x - cx) ** 2 + (y - cy) ** 2 <= r * r) n++;
  return n;
}

/**
 * The largest marked piece from which a view counts as faulty, in pixels of a picture 600 high. Set on David's own notes
 * replayed on the builds he wrote them on (HISTORY 2026-12-25); `step` and `tie` are measured but not judged, because
 * almost none of the notes set them off.
 */
export const FAULTY_PX: Partial<Record<Measure, number>> = { wrong: 200, hole: 300, steep: 3000, deckless: 300 };
export const faultsOf = (largest: Readonly<Record<Measure, readonly Blob[]>>): Measure[] => MEASURES.filter(m => FAULTY_PX[m] !== undefined && (largest[m][0]?.px ?? 0) >= FAULTY_PX[m]!);

/** The share of `of` that `n` is, with the range the true share lies in 19 times out of 20 (Wilson). */
export function shareOf(n: number, of: number): { share: number; low: number; high: number } {
  if (!of) return { share: 0, low: 0, high: 1 };
  const z = 1.96, p = n / of, d = 1 + z * z / of, mid = (p + z * z / (2 * of)) / d, half = z * Math.sqrt(p * (1 - p) / of + z * z / (4 * of * of)) / d;
  return { share: p, low: Math.max(0, mid - half), high: Math.min(1, mid + half) };
}
