/**
 * Dormers on a roof that is cut at the walls. The planned roof stands on a box; over a wedge, a notch or a skewed front
 * the box reaches past the walls and is cut there (roofMesh `outlineRoof`). A dormer standing on the part that goes used to
 * be left behind in the air, or cut in half (Brouwersgracht 0363100012173389: a grey bar in the sky past a roof's narrow
 * end; 26 Dec 2026, one dormer in eleven citywide). Here each dormer is set back up its own slope until it stands inside
 * the walls, or moved along the slope towards the middle of the roof; a dormer band is shortened. One that fits nowhere
 * near its place is left out.
 */
import type { RoofTri } from '../roofMesh.js';

type V2 = [number, number];

/** What a dormer's triangles share: the same object on each of them (roofMesh `dormer`). */
export interface DormerMark {
  /** The record states it (row dormers). */
  stated: boolean;
  /** Window repeats of a flat band; absent on a single dormer. */
  bandRepeats?: number;
  /** From the dormer along its slope to the middle of the roof box, mesh metres. */
  toMiddle: V2;
  /** The same dormer drawn again this far further up its slope; empty when the roof there cannot take it. */
  back: (by: number) => RoofTri[];
}

/** The farthest a dormer moves along its slope: about one bay. */
export const DORMER_SLIDE_M = 2.4;
/** The farthest it is set back; it keeps its place in the row of windows, so this is tried first. A
 *  stated one is really there and goes as far as a front steps back. */
export const DORMER_BACK_M = 1.2, STATED_BACK_M = 3;
/** Free roof between two dormers, and between a moved dormer and the wall line. */
const GAP_M = 0.25, WALL_M = 0.1, STEP_M = 0.1;
/** A dormer this near the middle of its slope may move either way, and at most this far. */
const CENTRED_M = 0.6;
/** The shortest dormer band drawn (roofMesh `buildHipped` has the same floor). */
const BAND_MIN_M = 2;

/** The part of a triangle's footprint outside the walls, metres (roofMesh `pointsHangM` against a given ring). */
export type Hang = (points: readonly (readonly number[])[]) => number;

const pointsOf = (tris: readonly RoofTri[]): (readonly number[])[] => tris.flatMap(t => t.p);

/** Unit vector along the dormer's window face, from above. */
function alongFace(tris: readonly RoofTri[], toMiddle: V2): V2 {
  const face = tris.find(t => t.part === 'dormerFace') ?? tris[0], l = Math.hypot(face.n[0], face.n[1]) || 1;
  const t: V2 = [-face.n[1] / l, face.n[0] / l];
  return t[0] * toMiddle[0] + t[1] * toMiddle[1] < 0 ? [-t[0], -t[1]] : t;
}

const moved = (tris: readonly RoofTri[], t: V2, by: number): RoofTri[] =>
  tris.map(tri => ({ ...tri, p: tri.p.map(([x, y, z]) => [x + t[0] * by, y + t[1] * by, z]) as RoofTri['p'] }));

/** A band with its two ends brought in until both stand inside the walls; null when too little is left. */
function shortened(tris: readonly RoofTri[], t: V2, repeats: number, within: Hang): RoofTri[] | null {
  const s = (p: readonly number[]): number => p[0] * t[0] + p[1] * t[1];
  const pts = pointsOf(tris), lo = Math.min(...pts.map(s)), hi = Math.max(...pts.map(s)), mid = (lo + hi) / 2;
  const inset = (end: readonly (readonly number[])[], dir: number): number => {
    let by = 0;
    while (by < hi - lo && within(end.map(p => [p[0] + t[0] * dir * by, p[1] + t[1] * dir * by])) > 0) by += STEP_M;
    return by;
  };
  const a = lo + inset(pts.filter(p => s(p) < mid), 1), b = hi - inset(pts.filter(p => s(p) > mid), -1), width = b - a;
  if (width < BAND_MIN_M) return null;
  const share = Math.max(1, Math.round(width / 1.5)) / repeats;
  const out = tris.map(tri => ({
    ...tri,
    p: tri.p.map(p => { const by = a + (s(p) - lo) * width / (hi - lo) - s(p); return [p[0] + t[0] * by, p[1] + t[1] * by, p[2]]; }) as RoofTri['p'],
    ...(tri.part === 'dormerFace' ? { uv: tri.uv.map(([u, v]) => [u * share, v]) as RoofTri['uv'] } : {}),
  }));
  return within(pointsOf(out)) > 0 ? null : out;
}

const steps = (to: number): number[] => Array.from({ length: Math.round(to / STEP_M) }, (_, i) => +((i + 1) * STEP_M).toFixed(1));

/** The footprint of a dormer along `t` and across it. */
function box(tris: readonly RoofTri[], t: V2): [number, number, number, number] {
  const pts = pointsOf(tris), a = pts.map(p => p[0] * t[0] + p[1] * t[1]), b = pts.map(p => p[0] * -t[1] + p[1] * t[0]);
  return [Math.min(...a), Math.max(...a), Math.min(...b), Math.max(...b)];
}

/**
 * The roof's triangles with every dormer inside the walls. `hang` measures against the walls with the cut's own slack: a
 * dormer it finds inside stays as it is. `within` measures against walls drawn in a little, where a moved one must end.
 */
export function dormersInside(tris: readonly RoofTri[], hang: Hang, within: Hang): RoofTri[] {
  const groups = new Map<DormerMark, RoofTri[]>();
  for (const t of tris) if (t.dormer) groups.set(t.dormer, [...groups.get(t.dormer) ?? [], t]);
  const outside = [...groups].filter(([, g]) => hang(pointsOf(g)) > 0);
  if (!outside.length) return [...tris];
  const standing = new Map([...groups].filter(([m]) => !outside.some(([o]) => o === m)));
  for (const [mark, g] of outside) {
    const t = alongFace(g, mark.toMiddle);
    if (mark.bandRepeats) { const band = shortened(g, t, mark.bandRepeats, within); if (band) standing.set(mark, band); continue; }
    // Further back first. Then towards the middle and at most as far beyond it, where its slope surely runs on; one that stands near the middle also a
    // little the other way.
    const middle = Math.hypot(...mark.toMiddle), reach = Math.max(CENTRED_M, Math.min(DORMER_SLIDE_M, 2 * middle));
    const along = steps(reach).flatMap(d => middle < CENTRED_M && d <= CENTRED_M ? [d, -d] : [d]);
    const places = [...steps(mark.stated ? STATED_BACK_M : DORMER_BACK_M).map(by => () => mark.back(by).map(p => ({ ...p, dormer: mark }))), ...along.map(by => () => moved(g, t, by))];
    for (const place of places) {
      const at = place();
      if (!at.length || within(pointsOf(at)) > 0) continue;
      const me = box(at, t);
      const clash = [...standing.values()].some(o => { const b = box(o, t); return me[0] < b[1] + GAP_M && b[0] < me[1] + GAP_M && me[2] < b[3] && b[2] < me[3]; });
      if (!clash) { standing.set(mark, at); break; }
    }
  }
  const out: RoofTri[] = [], put = new Set<DormerMark>();
  for (const t of tris) {
    if (!t.dormer) { out.push(t); continue; }
    if (put.has(t.dormer)) continue;
    put.add(t.dormer); out.push(...standing.get(t.dormer) ?? []);
  }
  return out;
}

/** How far inside the walls a moved dormer stands. */
export const DORMER_WALL_M = WALL_M;
