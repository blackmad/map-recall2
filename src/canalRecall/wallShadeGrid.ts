/**
 * Baked contact shade on generic walls (lane B2, `?contactShade=1`, docs/handoffs/lane-depth-contact-shade-20261211.md).
 *
 * The sun's shadow map is too coarse to crease a front (normalBias 0.25 m, a texel 10-16 cm): nothing darkens under a
 * cornice, under a balcony slab or where the wall meets the pavement. This module turns one wall piece (along-wall
 * extent, bottom and top height) plus the shade terms that touch it into a rectilinear grid of vertices, each with a
 * shade factor; the mesher (threeBuildingMesh.ts) maps every vertex to position and uv by the single quad's own linear
 * rule and multiplies `tint.rgb` by the shade (the lit facade path ignores `tint.a`). A rectilinear grid over one plane
 * has no T-junctions, so it cannot crack, and uv is affine on the plane, so the texture does not move.
 *
 * With no term touching a piece the output is the single quad in the mesher's own vertex order: off is byte-identical.
 *
 * Terms (CONTACT_SHADE, every number here):
 *   crown  under the crown part at the top of the wall; a wall facing the sun gets the crown's cast line instead of the
 *          soft gradient: h = out x tan(elevation) / max(cos dAz, 0.25), capped;
 *   base   at the pavement;
 *   under  below a projecting part (balcony slab, bay window, canopy, entrance slab): its width plus soft sides; a wall
 *          facing the sun gets the cast line.
 * Terms combine by the minimum. `k` scales every term's darkening (1 = the table).
 */
import { DEFAULT_LIGHT_RIG, SUN_HORIZONTAL } from './rendererShared/lightRig.js';

export const CONTACT_SHADE = {
  /** Crown, wall side-on to or facing away from the sun: shade at the crown's underside, rising to 1 over reachM. */
  crown: { edge: 0.66, reachM: 0.45 },
  /** Crown, sun-facing wall: shade down to the cast line, then to 1 over featherM; the cast line is capped at capM. */
  crownSun: { edge: 0.62, featherM: 0.08, capM: 1.2 },
  /** Base: shade at the wall's foot, 1 at reachM up. */
  base: { edge: 0.86, reachM: 0.5 },
  /** Under a projection: shade at its underside, 1 at min(reachMaxM, reachPerOut x out) below; sideM soft sides. */
  under: { edge: 0.66, reachMaxM: 0.9, reachPerOut: 1.2, sideM: 0.05 },
  /** Pass 3: an under term's darkening scales with its projection, `minWeight` at register.projectM (a flower box, a
   *  window head) to 1 at fullOutM (a balcony slab, a canopy): at the strengths that make slabs read (k 2-2.5), the
   *  small parts' full-strength patches read drawn-on in the Node frames (Brederodestraat 25's flower boxes). */
  underOut: { minWeight: 0.35, fullOutM: 0.8 },
  /** The sun's cast line: cos of the wall's angle to the sun's azimuth floored at minCos; a wall is sun-facing above sunFacingCos. */
  sun: { elevationDeg: DEFAULT_LIGHT_RIG.sunElevationDeg, minCos: 0.25, sunFacingCos: 0.25 },
  /** A part registers a shade term when it stands within attachM of the wall, projects projectM (a crown part crownProjectM)
   *  or more, is minWidthM wide or more, and its underside is liftM over the wall's base. */
  register: { attachM: 0.02, projectM: 0.3, crownProjectM: 0.1, minWidthM: 0.3, liftM: 0.05 },
  /** Undersides: a registering box whose underside is aboveM over the wall's base gets a bottom face at `soffit` of its
   *  colour (one it already draws takes the same factor); its sides and top, which meet the wall, `reentrant`. At most
   *  `cap` added triangles a building, outside the extras budget. */
  faces: { soffit: 0.68, reentrant: 0.85, aboveM: 2.2, cap: 120 },
  /** Above a projection's underside the term ends over lipM (behind the part), so the grid needs no doubled vertices. */
  lipM: 0.02,
  /** Breakpoints closer than mergeM are one line. */
  mergeM: 0.005,
  /** The strength knob's range. */
  kMax: 3,
} as const;

export type ShadeTermKind = 'crown' | 'base' | 'under';
/**
 * One term in the piece's own coordinates: `a0..a1` along the wall (metres, the piece's axis; +-Infinity: the whole
 * piece), `z` the underside (crown/under) or the foot (base), `out` the part's projection (m).
 */
export type ShadeTerm = { kind: ShadeTermKind; a0: number; a1: number; z: number; out: number };
/** The light context of one wall: cos of its outward normal's angle to the sun's azimuth, and the strength knob. */
export type ShadeLight = { sunCos: number; k: number };
/** A wall piece: along `a0..a1`, height `z0..z1`. */
export type WallPiece = { a0: number; a1: number; z0: number; z1: number };
/** The grid: per vertex its along `a`, height `z` and `shade` (rows bottom to top, left to right), `tris` vertex indices
 *  wound as the single quad. Ends are the piece's own numbers (a vertex at a0 holds p.a0 itself). */
export type ShadeGrid = { a: number[]; z: number[]; shade: number[]; tris: number[];
  /** With `rects` given: per triangle, the index of the rectangle it lies in, or -1 (a later pass skips these cells or
   *  draws them set back, with the same uv and tint from the same linear rule). */
  rect?: number[] };
/** A rectangle on the piece (an opening to come: a window or a door), along `a0..a1`, height `z0..z1`. Its four edges are
 *  pinned breakpoints, so every triangle lies wholly inside or wholly outside it. */
export type PieceRect = { a0: number; a1: number; z0: number; z1: number };

/** cos of the angle between a wall's outward normal (east, north) and the sun's azimuth. */
export const sunCosOf = (nx: number, ny: number): number => nx * SUN_HORIZONTAL[0] + ny * SUN_HORIZONTAL[1];

const TAN_EL = Math.tan(CONTACT_SHADE.sun.elevationDeg * Math.PI / 180);
const sunFacing = (l: ShadeLight) => l.sunCos > CONTACT_SHADE.sun.sunFacingCos;
/** The cast line's depth under a part projecting `out` on a sun-facing wall. */
export const castDepth = (out: number, sunCos: number): number => Math.min(CONTACT_SHADE.crownSun.capM, out * TAN_EL / Math.max(sunCos, CONTACT_SHADE.sun.minCos));

/** How far below (crown/under) or above (base) its line a term reaches, metres. */
function reach(t: ShadeTerm, l: ShadeLight): number {
  if (t.kind === 'base') return CONTACT_SHADE.base.reachM;
  if (sunFacing(l)) return castDepth(t.out, l.sunCos) + CONTACT_SHADE.crownSun.featherM;
  return t.kind === 'crown' ? CONTACT_SHADE.crown.reachM : Math.min(CONTACT_SHADE.under.reachMaxM, CONTACT_SHADE.under.reachPerOut * t.out);
}

/** A term's shade (before the knob) at height z, 1 outside it; the along fade is separate. */
function profile(t: ShadeTerm, z: number, l: ShadeLight): number {
  if (t.kind === 'base') {
    const d = z - t.z, { edge, reachM } = CONTACT_SHADE.base;
    return d < 0 ? 1 : edge + (1 - edge) * Math.min(1, d / reachM);
  }
  const d = t.z - z, sun = sunFacing(l);
  const edge = sun && t.kind === 'crown' ? CONTACT_SHADE.crownSun.edge : t.kind === 'crown' ? CONTACT_SHADE.crown.edge : CONTACT_SHADE.under.edge;
  const at = (dd: number): number => {
    if (sun) { const h = castDepth(t.out, l.sunCos); return dd <= h ? edge : edge + (1 - edge) * Math.min(1, (dd - h) / CONTACT_SHADE.crownSun.featherM); }
    return edge + (1 - edge) * Math.min(1, dd / reach(t, l));
  };
  if (d >= 0) return at(d);
  // Above the underside: back to 1 over lipM (behind the part itself).
  return d <= -CONTACT_SHADE.lipM ? 1 : at(0) + (1 - at(0)) * (-d / CONTACT_SHADE.lipM);
}

/** A term's weight: its projection's (underOut) on the part, falling to 0 over the soft sides (crown and base: 1). */
function alongWeight(t: ShadeTerm, a: number): number {
  if (t.kind !== 'under') return 1;
  const s = CONTACT_SHADE.under.sideM, { minWeight, fullOutM } = CONTACT_SHADE.underOut, p0 = CONTACT_SHADE.register.projectM;
  const w = minWeight + (1 - minWeight) * Math.max(0, Math.min(1, (t.out - p0) / (fullOutM - p0)));
  if (a >= t.a0 && a <= t.a1) return w;
  const d = a < t.a0 ? t.a0 - a : a - t.a1;
  return d >= s ? 0 : w * (1 - d / s);
}

/** The combined shade at a point of the wall: the minimum over terms, each term's darkening scaled by k. */
export function shadeAt(terms: readonly ShadeTerm[], a: number, z: number, l: ShadeLight): number {
  let s = 1;
  for (const t of terms) {
    const w = alongWeight(t, a); if (w <= 0) continue;
    const v = 1 - l.k * (1 - profile(t, z, l)) * w;
    if (v < s) s = v;
  }
  return Math.max(0, Math.min(1, s));
}

/** The terms that touch a piece (any shade inside it). */
export function termsTouching(terms: readonly ShadeTerm[], p: WallPiece, l: ShadeLight): ShadeTerm[] {
  if (!(l.k > 0)) return [];
  return terms.filter(t => {
    const side = t.kind === 'under' ? CONTACT_SHADE.under.sideM : 0;
    if (t.a1 + side <= p.a0 || t.a0 - side >= p.a1) return false;
    const r = reach(t, l);
    return t.kind === 'base' ? t.z < p.z1 && t.z + r > p.z0 : t.z + CONTACT_SHADE.lipM > p.z0 && t.z - r < p.z1;
  });
}

/** Sorted unique breakpoints strictly inside (lo, hi), with lo and hi at the ends. `pinned` cuts are kept exactly (a
 *  rectangle's edges): another cut within mergeM of one gives way to it. */
function lines(lo: number, hi: number, cuts: readonly number[], pinned: readonly number[] = []): number[] {
  const m = CONTACT_SHADE.mergeM;
  const pins = [...new Set(pinned.filter(c => Number.isFinite(c) && c > lo && c < hi))].sort((x, y) => x - y);
  const free = cuts.filter(c => Number.isFinite(c) && c > lo + m && c < hi - m && !pins.some(q => Math.abs(q - c) <= m));
  const out = [lo];
  for (const c of [...free.map(c => ({ c, pin: false })), ...pins.map(c => ({ c, pin: true }))].sort((x, y) => x.c - y.c)) {
    if (c.pin || c.c - out[out.length - 1] > m) out.push(c.c);
  }
  out.push(hi);
  return out;
}

/**
 * The grid for one piece. Rows at every term's height breakpoints; each row carries the along breakpoints of the
 * projection terms active in the band above or below it (a balcony's sides only in its own storey's bands), and each
 * band is triangulated as a strip between its two rows, so every vertex on a row is shared by the bands on both sides:
 * no T-junction, no crack, and a front with a balcony on every window does not become a full grid.
 *
 * `rects` (openings to come; none in this pass): their edges are pinned rows and, in the bands they cover, pinned columns,
 * so each triangle lies wholly inside or outside each one; `rect` names the one it lies in. Vertex uv and tint follow the
 * same linear rule everywhere, so a cell drawn set back keeps the same part of the window art.
 *
 * No term touching it (or k = 0) and no rectangle: the single quad, vertices (a0,z0) (a1,z0) (a1,z1) (a0,z1) and triangles 0 1 2, 0 2 3:
 * the mesher's own order, so the output is byte-identical to today's.
 */
export function wallShadeGrid(p: WallPiece, terms: readonly ShadeTerm[], l: ShadeLight, rects: readonly PieceRect[] = []): ShadeGrid {
  const touching = termsTouching(terms, p, l);
  // Rectangles clipped to the piece; one that misses it is kept as an empty slot so the indices stay the caller's.
  const boxes = rects.map(r => ({ a0: Math.max(p.a0, r.a0), a1: Math.min(p.a1, r.a1), z0: Math.max(p.z0, r.z0), z1: Math.min(p.z1, r.z1) }));
  const live = boxes.map((r, i) => ({ ...r, i })).filter(r => r.a1 > r.a0 && r.z1 > r.z0);
  if (!touching.length && !rects.length) return { a: [p.a0, p.a1, p.a1, p.a0], z: [p.z0, p.z0, p.z1, p.z1], shade: [1, 1, 1, 1], tris: [0, 1, 2, 0, 2, 3] };
  const zc: number[] = [];
  for (const t of touching) {
    if (t.kind === 'base') { zc.push(t.z, t.z + CONTACT_SHADE.base.reachM); continue; }
    zc.push(t.z + CONTACT_SHADE.lipM, t.z, t.z - reach(t, l));
    if (sunFacing(l)) zc.push(t.z - castDepth(t.out, l.sunCos));
  }
  const zs = lines(p.z0, p.z1, zc, live.flatMap(r => [r.z0, r.z1])), side = CONTACT_SHADE.under.sideM;
  // Each band's own along cuts: the sides of the projection terms whose height support covers the band.
  const bandCuts = zs.slice(1).map((hi, j) => {
    const mid = (zs[j] + hi) / 2, cuts: number[] = [];
    for (const t of touching) if (t.kind === 'under' && mid < t.z + CONTACT_SHADE.lipM && mid > t.z - reach(t, l)) cuts.push(t.a0 - side, t.a0, t.a1, t.a1 + side);
    return cuts;
  });
  // Each band's pinned cuts: the sides of the rectangles that cover it.
  const bandPins = zs.slice(1).map((hi, j) => { const mid = (zs[j] + hi) / 2; return live.filter(r => mid > r.z0 && mid < r.z1).flatMap(r => [r.a0, r.a1]); });
  const out: ShadeGrid = { a: [], z: [], shade: [], tris: [] };
  const rows: number[][] = zs.map((z, k) => {
    const xs = lines(p.a0, p.a1, [...(bandCuts[k - 1] ?? []), ...(bandCuts[k] ?? [])], [...(bandPins[k - 1] ?? []), ...(bandPins[k] ?? [])]);
    return xs.map(a => { out.a.push(a); out.z.push(z); out.shade.push(shadeAt(touching, a, z, l)); return out.a.length - 1; });
  });
  for (let k = 0; k + 1 < rows.length; k++) {
    // Strip between the bottom row B and the top row T, left to right; equal columns make the quad's two triangles.
    const B = rows[k], T = rows[k + 1];
    let i = 0, j = 0;
    while (i < B.length - 1 || j < T.length - 1) {
      const nb = i < B.length - 1 ? out.a[B[i + 1]] : Infinity, nt = j < T.length - 1 ? out.a[T[j + 1]] : Infinity;
      if (nb === nt) { out.tris.push(B[i], B[i + 1], T[j + 1], B[i], T[j + 1], T[j]); i++; j++; }
      else if (nb < nt) { out.tris.push(B[i], B[i + 1], T[j]); i++; }
      else { out.tris.push(B[i], T[j + 1], T[j]); j++; }
    }
  }
  if (rects.length) {
    out.rect = [];
    for (let t = 0; t < out.tris.length; t += 3) {
      const [u, v, w] = [out.tris[t], out.tris[t + 1], out.tris[t + 2]];
      const ca = (out.a[u] + out.a[v] + out.a[w]) / 3, cz = (out.z[u] + out.z[v] + out.z[w]) / 3;
      out.rect.push(live.find(r => ca > r.a0 && ca < r.a1 && cz > r.z0 && cz < r.z1)?.i ?? -1);
    }
  }
  return out;
}

// --- flags --------------------------------------------------------------------------------------------------------
export const CONTACT_SHADE_PARAM = 'contactShade';
export const CONTACT_SHADE_K_PARAM = 'contactShadeK';

/** `?contactShade=1`, `globalThis.__canalRecallContactShade = true` or CONTACT_SHADE=1 turns it on; off by default. */
export function contactShadeOn(search?: string): boolean {
  try {
    const g = globalThis as any;
    if (search === undefined && typeof g.__canalRecallContactShade === 'boolean') return g.__canalRecallContactShade;
    const q = search ?? g.location?.search;
    if (q !== undefined) return new URLSearchParams(q).get(CONTACT_SHADE_PARAM) === '1';
    return g.process?.env?.CONTACT_SHADE === '1';
  } catch { return false; }
}

/** `?contactShadeK=<0..3>` (`__canalRecallContactShadeK`, CONTACT_SHADE_K): the darkening scale; 1 when absent or invalid. */
export function contactShadeK(search?: string): number {
  try {
    const g = globalThis as any;
    let raw: unknown;
    if (search === undefined && typeof g.__canalRecallContactShadeK === 'number') raw = g.__canalRecallContactShadeK;
    else {
      const q = search ?? g.location?.search;
      raw = q !== undefined ? new URLSearchParams(q).get(CONTACT_SHADE_K_PARAM) : g.process?.env?.CONTACT_SHADE_K;
    }
    const k = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : NaN;
    return Number.isFinite(k) ? Math.max(0, Math.min(CONTACT_SHADE.kMax, k)) : 1;
  } catch { return 1; }
}

export const CONTACT_SHADE_UNDER_PARAM = 'contactShadeUnder';
/** How the band under a projecting part is drawn: 'decal' (default: a gradient patch per part run, 2 cm proud), 'grid'
 *  (the wall piece cut at the part's lines), 'none'. `?contactShadeUnder=`, CONTACT_SHADE_UNDER. */
export type ContactUnder = 'decal' | 'grid' | 'none';
export function contactShadeUnder(search?: string): ContactUnder {
  try {
    const g = globalThis as any, q = search ?? g.location?.search;
    const raw = q !== undefined ? new URLSearchParams(q).get(CONTACT_SHADE_UNDER_PARAM) : g.process?.env?.CONTACT_SHADE_UNDER;
    return raw === 'grid' || raw === 'none' ? raw : 'decal';
  } catch { return 'decal'; }
}

export const WALL_OPENINGS_PARAM = 'wallOpenings';
/** `?wallOpenings=doors` (`__canalRecallWallOpenings = 'doors'`, WALL_OPENINGS=doors): generic walls' painted doors
 *  become recesses (threeBuildingMesh.ts doorRecess). Off by default. */
export function wallOpeningsDoors(search?: string): boolean {
  try {
    const g = globalThis as any;
    if (search === undefined && typeof g.__canalRecallWallOpenings === 'string') return g.__canalRecallWallOpenings === 'doors';
    const q = search ?? g.location?.search;
    if (q !== undefined) return new URLSearchParams(q).get(WALL_OPENINGS_PARAM) === 'doors';
    return g.process?.env?.WALL_OPENINGS === 'doors';
  } catch { return false; }
}

/**
 * A door as a recess: the set-back door's depth; the reveal's shade (linear, multiplying the lit colour) at the wall's
 * face and at the door (jambs, head, threshold), the door's own at its foot and head.
 * Pass 3 (blind read of the browser frames, 2026-12-11): at 0.45 m the far jamb hid the whole leaf from along the street
 * ("an empty brick niche"), and reveals at 0.6 -> 0.35 linear measured 0.77 -> 0.60 of a shaded wall in sRGB
 * (Brederodestraat 67), which reads as the same brick. Ordinary doors now sit 0.2 m back (the photos' flush-fronted
 * doors, 0.15-0.3 m; a door surround or portiek adds its own 0.1-0.2 m in front); the reveal goes to about half the
 * wall's brightness at the lip and dark at the door, and the leaf stays near the wall's light so it reads as a door.
 * Nothing on a generic wall says which doors are deep porches (the door-frame extras are a per-house dice draw, not a
 * read), so there is one depth.
 */
export const DOOR_RECESS = { depthM: 0.2, jamb: [0.3, 0.12], head: [0.25, 0.1], sill: [0.5, 0.3], doorFoot: 0.8, doorHead: 0.62, minWidthM: 0.5 } as const;
