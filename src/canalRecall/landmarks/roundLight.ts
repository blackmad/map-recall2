/**
 * A round or oval window set into a wall: the wall cuts a rectangular hole (the hand-block openings are rectangles), and
 * this mask fills the hole's corners at the wall plane, so the light reads round with its own round reveal running back
 * to the glass, and a frame ring stands on the glass. Pure geometry in wall-local coordinates about the light's centre,
 * the convention of holedWall.ts and pointedDormer.ts:
 *   t  along the wall (viewer's left to right), y up, o out of the wall (0 = wall plane, negative = into the building).
 *
 * Why (2026-12-06, lane blocks-spaarndam-20261206): De Bazel's Zaandammerplein blocks flank every staircase with a column
 * of round lights (about 0.55 m) on every storey, hundreds of them; a flush disc counted as a window sticker and a
 * cylinder hole was beyond the rectangular opening kit.
 *
 * The ellipse has semi-axes k * w / 2 and k * h / 2 (k = `fill`, < 1), so the mask never pinches to zero width. Its
 * points are taken at parameter angles that include 45 + 90 j degrees, which the square boundary maps to the hole's
 * corners: each ellipse point pairs with the point of the hole's outline on the same ray, and the strip between them is
 * a quad (two triangles). `segments` must be a multiple of 4 (8 gives an octagon, enough at 0.55 m).
 */
export type V3 = [number, number, number];
export type Tri = [V3, V3, V3];

export interface RoundLightOptions {
  /** Hole width and height (the rectangular opening the wall cut). */
  w: number; h: number;
  /** Depth of the round reveal, from the wall plane back to the glass (keep it under the hole's depth). */
  depth: number;
  /** Ellipse size as a share of the hole (default 0.92). */
  fill?: number;
  /** Points round the ellipse, a multiple of 4 (default 8). */
  segments?: number;
  /** Frame ring width on the glass (default 0.05 m); 0 draws no ring. */
  frame?: number;
  /**
   * A regular octagon with flat top, bottom and sides (scaled to w x h) in place of the ellipse: De Bazel's woonblok C
   * (Houtrijkstraat / Spaarndammerdijk, lane blocks-spaarndam2-20261206) flanks its staircases with octagonal lights.
   * Segments default to 16 there and must be a multiple of 8 (the octagon's vertices sit at 22.5 + 45 j degrees).
   */
  octagon?: boolean;
}

export interface RoundLightGeometry {
  /** The mask's front face at o = 0: the hole minus the ellipse. Wall colour. */
  front: Tri[];
  /** The round reveal from o = 0 back to o = -depth. Wall colour. */
  reveal: Tri[];
  /** The frame ring standing on the glass, 2 cm proud of o = -depth. Frame colour. */
  ring: Tri[];
}

export function roundLight(o: RoundLightOptions): RoundLightGeometry {
  const n = o.segments ?? (o.octagon ? 16 : 8), k = o.fill ?? 0.92, fw = o.frame ?? 0.05;
  if (n < 4 || n % 4 !== 0) throw new Error(`roundLight: segments must be a multiple of 4, got ${n}`);
  if (o.octagon && n % 8 !== 0) throw new Error(`roundLight: an octagon needs a multiple of 8 segments, got ${n}`);
  if (!(k > 0 && k < 1)) throw new Error(`roundLight: fill must be in (0, 1), got ${k}`);
  const rx = k * o.w / 2, ry = k * o.h / 2;
  const angles = Array.from({length: n}, (_, i) => Math.PI / 4 + (2 * Math.PI * i) / n);
  // octagon: radius factor cos(pi/8) / cos(a - nearest multiple of 45 degrees), 1 at the vertices (22.5 + 45 j)
  const q = Math.PI / 4, rf = o.octagon ? (a: number) => Math.cos(q / 2) / Math.cos(a - Math.round(a / q) * q) : () => 1;
  const ell = angles.map(a => [rx * rf(a) * Math.cos(a), ry * rf(a) * Math.sin(a)] as const);
  const box = angles.map(a => { const c = Math.cos(a), s = Math.sin(a), m = Math.max(Math.abs(c), Math.abs(s)); return [(o.w / 2) * c / m, (o.h / 2) * s / m] as const; });
  const front: Tri[] = [], reveal: Tri[] = [], ring: Tri[] = [];
  const zb = -o.depth, zr = -o.depth + 0.02;
  const inner = angles.map(a => [(rx - fw) * rf(a) * Math.cos(a), (ry - fw) * rf(a) * Math.sin(a)] as const);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, e0 = ell[i], e1 = ell[j], b0 = box[i], b1 = box[j];
    // counter-clockwise seen from outside (+o): outline point, then ellipse
    front.push([[b0[0], b0[1], 0], [b1[0], b1[1], 0], [e1[0], e1[1], 0]], [[b0[0], b0[1], 0], [e1[0], e1[1], 0], [e0[0], e0[1], 0]]);
    // the reveal faces the hole's axis (inward normals)
    reveal.push([[e0[0], e0[1], 0], [e1[0], e1[1], 0], [e1[0], e1[1], zb]], [[e0[0], e0[1], 0], [e1[0], e1[1], zb], [e0[0], e0[1], zb]]);
    if (fw > 0) {
      const i0 = inner[i], i1 = inner[j];
      ring.push([[e0[0], e0[1], zr], [e1[0], e1[1], zr], [i1[0], i1[1], zr]], [[e0[0], e0[1], zr], [i1[0], i1[1], zr], [i0[0], i0[1], zr]]);
    }
  }
  return {front, reveal, ring};
}
