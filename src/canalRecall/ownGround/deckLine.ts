/**
 * The line a bridge's face, coping and railing stand on (thread bridges, David 2026-12-25: "gaps, doesn't look
 * continuous"). The widths the kit reads come from walks in half-metre steps, spread to the widest within a metre: beside
 * a street that crosses at a slant the edge went down in stairs, and the railing with it (BRU0009, 0028, 0038, 0065).
 * Here the walk's answer is only where to look: the survey polygon's own edge is found to a few centimetres, and the
 * stations are laid on the straight lines through it.
 */
import type { DeckProfile } from '../elevation/bridgeDeck.js';
import { axisAt } from './decks.js';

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
/** Half of what the edge is levelled over, m: what sticks out or in for less than this is not the deck's line. */
const LEVEL_M = 2.5;
/** What is left of the deck past the line's last corner is a stub when shorter than this, m. */
const STUB_M = 3;

/** `widths` laid on the survey's own edge where that lies near them. `levelled` false: with what sticks out round the piers. */
export function onSurveyEdge(p: Line, widths: Widths, onDeckPoly: (x: number, y: number) => boolean, levelled = true): Widths {
  return { left: side(p, widths.left, 1, onDeckPoly, levelled), right: side(p, widths.right, -1, onDeckPoly, levelled), walked: widths };
}

/**
 * The edge without what sticks out or in over a metre or two: the survey's deck runs out round the heads of its piers, and
 * the railing went round every one of them (BRU0150, 0161).
 * The middle value of what lies round a station keeps slants and real corners as they are.
 */
function level(p: Line, normals: readonly [number, number][], out: Float64Array, at: readonly number[]): void {
  const raw = Float64Array.from(out), last = at.length - 1;
  at.forEach((i, k) => {
    let a = k, b = k;
    while (a > 0 && b < last && at[a - 1] === at[a] - 1 && at[b + 1] === at[b] + 1 && p.s[i] - p.s[at[a - 1]] <= LEVEL_M && p.s[at[b + 1]] - p.s[i] <= LEVEL_M) { a--; b++; }
    // Each as it lies off this station: on a wide deck the stations' own directions differ by a degree or two, half a metre at the edge.
    const [ux, uy] = normals[i], off = (j: number) => { const [vx, vy] = normals[j]; return (p.x[j] + vx * raw[j] - p.x[i]) * ux + (p.y[j] + vy * raw[j] - p.y[i]) * uy; };
    const mid = at.slice(a, b + 1).map(off).sort((q, r) => q - r)[(b - a) >> 1];
    if (Math.abs(raw[i] - mid) > LINE_TOL_M) out[i] = mid;
  });
}

/** The deck itself ends within STUB_M of the line's end `at`, on station i's side. */
function stub(p: Line, i: number, dir: 1 | -1, at: number): boolean {
  return dir > 0 ? p.deck[1] - p.s[at] < STUB_M && i > at : p.s[at] - p.deck[0] < STUB_M && i < at;
}

function side(p: Line, w: Float64Array, sg: 1 | -1, on: (x: number, y: number) => boolean, levelled: boolean): Float64Array {
  const n = p.s.length, out = Float64Array.from(w), found: number[] = [], lost = new Set<number>();
  // The direction the kit lays the width in, or the edge as laid is not the one found.
  const normals = [...p.s.keys()].map((i): [number, number] => { const [dx, dy] = axisAt(p, i), l = Math.hypot(dx, dy) || 1; return [-dy / l * sg, dx / l * sg]; });
  for (let i = 0; i < n; i++) {
    if (p.s[i] < p.deck[0] || p.s[i] > p.deck[1]) continue;
    const [ux, uy] = normals[i], at = (t: number) => on(p.x[i] + ux * t, p.y[i] + uy * t);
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
  // Also where the walk's width stays: it went round the pier heads just the same (BRU0407).
  const onDeck = [...p.s.keys()].filter(i => p.s[i] >= p.deck[0] && p.s[i] <= p.deck[1]);
  if (levelled) level(p, normals, out, onDeck);
  const runs: [number, number][] = [];
  for (let a = 0; a < found.length;) {
    let b = a;
    while (b + 1 < found.length && found[b + 1] === found[b] + 1 && Math.abs(out[found[b + 1]] - out[found[b]]) <= CORNER_M) b++;
    const i0 = found[a], i1 = found[b], in0 = w[i0] - out[i0], in1 = w[i1] - out[i1], mid = found.slice(a, b + 1).map(i => w[i] - out[i]).sort((q, r) => q - r)[(b - a) >> 1];
    // The survey's edge runs off inward from the deck's, or lies too far in: the walk's stays.
    if (mid > NOTCH_M || (in0 > NOTCH_M && lost.has(i0 - 1)) || (in1 > NOTCH_M && lost.has(i1 + 1))) for (let i = i0; i <= i1; i++) out[i] = w[i];
    else { straighten(p, normals, out, i0, i1); runs.push([i0, i1]); }
    a = b + 1;
  }
  // A stub past the last corner, on the bank already: the line runs on over it, or the railing hooked round its end.
  const long = runs.filter(([a, b]) => p.s[b] - p.s[a] >= STUB_M);
  if (long.length) {
    const first = long[0][0], last = long[long.length - 1][1];
    for (let i = first - 1; i >= 0 && p.s[i] >= p.deck[0] && p.s[first] - p.s[i] < STUB_M; i--) if (stub(p, i, -1, first)) out[i] = out[first];
    for (let i = last + 1; i < n && p.s[i] <= p.deck[1] && p.s[i] - p.s[last] < STUB_M; i++) if (stub(p, i, 1, last)) out[i] = out[last];
  }
  // Where the edge lies about NOTCH_M in, one stretch took the walk's width and the next did not: a notch at every pier (BRU0204).
  if (levelled) { level(p, normals, out, onDeck); easeJumps(p.s, out, onDeck); }
  return out;
}

/** The survey's outline may jump sideways by this much where two of its polygons meet, m: more is a real corner. */
export const JUMP_M = 1.5;
/** A jump happens within this far along the deck, m, and is laid out as a slant of EASE_SLOPE. */
const JUMP_LONG_M = 1.6, EASE_SLOPE = 0.12;

/**
 * A jump in the edge laid out as a slant on its narrow side (David 2026-12-26: "parts are still not continuous"): a railing
 * runs past such a joint in one line, ours went round it in two corners within a metre, at 40 bridges. Only a jump: before
 * and after it the edge runs on, a slant or a corner that goes on keeps its place. Only outward: no street loses its deck.
 */
export function easeJumps(s: ArrayLike<number>, w: Float64Array, at: readonly number[]): void {
  const was = Float64Array.from(w), last = at.length - 1, slope = (a: number, b: number) => (was[at[b]] - was[at[a]]) / (s[at[b]] - s[at[a]] || 1);
  for (let a = 0; a < last; a++) {
    if (Math.abs(slope(a, a + 1)) < 0.3) continue;
    let b = a + 1;
    while (b < last && Math.abs(slope(b, b + 1)) >= 0.3 && Math.sign(slope(b, b + 1)) === Math.sign(slope(a, a + 1))) b++;
    const by = was[at[b]] - was[at[a]];
    if (s[at[b]] - s[at[a]] <= JUMP_LONG_M && Math.abs(by) <= JUMP_M) {
      const wide = by > 0 ? b : a, dir = by > 0 ? -1 : 1;
      for (let k = wide + dir; k >= 0 && k <= last; k += dir) {
        const line = was[at[wide]] - EASE_SLOPE * Math.abs(s[at[k]] - s[at[wide]]);
        if (line <= w[at[k]]) { if (Math.abs(s[at[k]] - s[at[wide]]) > JUMP_LONG_M) break; continue; }
        w[at[k]] = line;
      }
    }
    a = b - 1;
  }
}

/** Lays the stations between a and b on as few straight lines as stay within LINE_TOL_M of them, on the ground and not in widths. */
function straighten(p: Line, normals: readonly [number, number][], w: Float64Array, a: number, b: number): void {
  const at = (i: number) => [p.x[i] + normals[i][0] * w[i], p.y[i] + normals[i][1] * w[i]], [ax, ay] = at(a), [bx, by] = at(b), dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy);
  if (l < 1e-6) return;
  let far = LINE_TOL_M, k = -1;
  for (let i = a + 1; i < b; i++) { const [x, y] = at(i), d = Math.abs((x - ax) * dy - (y - ay) * dx) / l; if (d > far) { far = d; k = i; } }
  if (k >= 0) { straighten(p, normals, w, a, k); straighten(p, normals, w, k, b); return; }
  for (let i = a + 1; i < b; i++) {
    const [ux, uy] = normals[i], across = ux * dy - uy * dx;
    if (Math.abs(across) > 0.2 * l) w[i] = ((ax - p.x[i]) * dy - (ay - p.y[i]) * dx) / across;
  }
}
