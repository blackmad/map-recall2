/**
 * The line a bridge's face, coping and railing stand on (thread bridges, David 2026-12-25: "gaps, doesn't look
 * continuous"). The widths the kit reads come from walks in half-metre steps, spread to the widest within a metre: beside
 * a street that crosses at a slant the edge went down in stairs, and the railing with it (BRU0009, 0028, 0038, 0065).
 * Here the walk's answer is only where to look: the survey polygon's own edge is found to a few centimetres, and the
 * stations are laid on the straight lines through it.
 */
import type { DeckProfile } from '../elevation/bridgeDeck.js';

/** `walked`: the widths the walk found, where a line has moved them: whether an edge is at the water was asked out there. */
export type Widths = { left: Float64Array; right: Float64Array; walked?: { left: Float64Array; right: Float64Array } };
type Line = Pick<DeckProfile, 'x' | 'y' | 's' | 'deck'>;

/** The edge is looked for this far inside and outside the walk's width, m, in steps of FIND_STEP_M, then halved down. */
const FIND_IN_M = 1.6, FIND_OUT_M = 0.4, FIND_STEP_M = 0.2;
/** A line through the edge may miss it by this much, m: under the coping's width. */
export const LINE_TOL_M = 0.15;
/** An edge that jumps more than this from one station to the next, m, is a real corner. */
const CORNER_M = 1;
/** A stretch further inside the walk's edge than this, m, is a notch in the survey's polygon, not the deck's edge (BRU0095). */
const NOTCH_M = 1;
/** What is left of the deck past the line's last corner is a stub when shorter than this, m. */
const STUB_M = 3;

/** `widths` laid on the survey's own edge where that lies near them; the same array where nothing was found. */
export function onSurveyEdge(p: Line, widths: Widths, onDeckPoly: (x: number, y: number) => boolean): Widths {
  return { left: side(p, widths.left, 1, onDeckPoly), right: side(p, widths.right, -1, onDeckPoly), walked: widths };
}

/** The deck itself ends within STUB_M of the line's end `at`, on station i's side. */
function stub(p: Line, i: number, dir: 1 | -1, at: number): boolean {
  return dir > 0 ? p.deck[1] - p.s[at] < STUB_M && i > at : p.s[at] - p.deck[0] < STUB_M && i < at;
}

function side(p: Line, w: Float64Array, sg: 1 | -1, on: (x: number, y: number) => boolean): Float64Array {
  const n = p.s.length, out = Float64Array.from(w), found: number[] = [], lost = new Set<number>();
  for (let i = 0; i < n; i++) {
    if (p.s[i] < p.deck[0] || p.s[i] > p.deck[1]) continue;
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = p.x[b] - p.x[a], dy = p.y[b] - p.y[a], l = Math.hypot(dx, dy) || 1;
    const at = (t: number) => on(p.x[i] - dy / l * sg * t, p.y[i] + dx / l * sg * t);
    let t = w[i] + FIND_OUT_M;
    // Still on the survey's deck out there: the width was held in for another reason (a cap, the street on the bank).
    if (at(t)) continue;
    const least = Math.max(0, w[i] - FIND_IN_M);
    while (t > least && !at(t)) t -= FIND_STEP_M;
    if (t <= least) { lost.add(i); continue; }
    let hi = t + FIND_STEP_M;
    for (let k = 0; k < 3; k++) { const m = (t + hi) / 2; if (at(m)) t = m; else hi = m; }
    out[i] = (t + hi) / 2;
    found.push(i);
  }
  const runs: [number, number][] = [];
  for (let a = 0; a < found.length;) {
    let b = a;
    while (b + 1 < found.length && found[b + 1] === found[b] + 1 && Math.abs(out[found[b + 1]] - out[found[b]]) <= CORNER_M) b++;
    const i0 = found[a], i1 = found[b], in0 = w[i0] - out[i0], in1 = w[i1] - out[i1], mid = found.slice(a, b + 1).map(i => w[i] - out[i]).sort((q, r) => q - r)[(b - a) >> 1];
    // The survey's edge runs off inward from the deck's, or lies too far in: the walk's stays.
    if (mid > NOTCH_M || (in0 > NOTCH_M && lost.has(i0 - 1)) || (in1 > NOTCH_M && lost.has(i1 + 1))) for (let i = i0; i <= i1; i++) out[i] = w[i];
    else { straighten(p.s, out, i0, i1); runs.push([i0, i1]); }
    a = b + 1;
  }
  // A stub past the last corner, on the bank already: the line runs on over it, or the railing hooked round its end.
  const long = runs.filter(([a, b]) => p.s[b] - p.s[a] >= STUB_M);
  if (long.length) {
    const first = long[0][0], last = long[long.length - 1][1];
    for (let i = first - 1; i >= 0 && p.s[i] >= p.deck[0] && p.s[first] - p.s[i] < STUB_M; i--) if (stub(p, i, -1, first)) out[i] = out[first];
    for (let i = last + 1; i < n && p.s[i] <= p.deck[1] && p.s[i] - p.s[last] < STUB_M; i++) if (stub(p, i, 1, last)) out[i] = out[last];
  }
  return found.length ? out : w;
}

/** Lays the stations between a and b on as few straight lines as stay within LINE_TOL_M of them. */
function straighten(s: ArrayLike<number>, w: Float64Array, a: number, b: number): void {
  const at = (i: number) => w[a] + (w[b] - w[a]) * (s[i] - s[a]) / (s[b] - s[a]);
  let far = LINE_TOL_M, k = -1;
  for (let i = a + 1; i < b; i++) { const d = Math.abs(w[i] - at(i)); if (d > far) { far = d; k = i; } }
  if (k < 0) { for (let i = a + 1; i < b; i++) w[i] = at(i); return; }
  straighten(s, w, a, k);
  straighten(s, w, k, b);
}
