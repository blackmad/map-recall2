// Better diagonals for an ear-clipped polygon. Ear clipping fans a road's curved edge into triangles 20 m long and 0.3 m high, which catch the
// light as stripes and drape badly. Each edge two triangles share is turned to the quad's other diagonal while that makes both rounder
// (Lawson's flips to the constrained Delaunay triangulation). Corners, outline, holes and area stay as they are.

/** Is d inside the circle through a, b, c (counter-clockwise)? Relative to d, so large local coordinates do not lose the digits. */
function inCircle(p: ArrayLike<number>, a: number, b: number, c: number, d: number): boolean {
  const dx = p[d * 2], dy = p[d * 2 + 1], ax = p[a * 2] - dx, ay = p[a * 2 + 1] - dy, bx = p[b * 2] - dx, by = p[b * 2 + 1] - dy, cx = p[c * 2] - dx, cy = p[c * 2 + 1] - dy;
  const a2 = ax * ax + ay * ay, b2 = bx * bx + by * by, c2 = cx * cx + cy * cy;
  return ax * (by * c2 - b2 * cy) - ay * (bx * c2 - b2 * cx) + a2 * (bx * cy - by * cx) > 1e-7 * Math.max(a2, b2, c2);
}
const cross = (p: ArrayLike<number>, a: number, b: number, c: number): number => (p[b * 2] - p[a * 2]) * (p[c * 2 + 1] - p[a * 2 + 1]) - (p[b * 2 + 1] - p[a * 2 + 1]) * (p[c * 2] - p[a * 2]);

/** Only a flat quad is turned: one whose diagonals pass within this of each other, metres (an even slope is flat). A corner on another level, on a bridge's lift over the street beside it, would get a larger triangle: a fin of road against the bridge. */
const FLAT_M = 0.3;
/** The gap between the quad's diagonals a-b and c-d where they cross. */
function twist(p: ArrayLike<number>, z: ArrayLike<number>, a: number, b: number, c: number, d: number): number {
  const abc = Math.abs(cross(p, a, b, c)), abd = Math.abs(cross(p, a, b, d)), dca = Math.abs(cross(p, d, c, a)), dcb = Math.abs(cross(p, d, c, b)), s = abd / (abc + abd), t = dca / (dca + dcb);
  return Math.abs(z[a] + (z[b] - z[a]) * t - z[d] - (z[c] - z[d]) * s);
}
/** How far a diagonal lies off the ground at its middle and quarters. */
function off(p: ArrayLike<number>, z: ArrayLike<number>, height: (x: number, y: number) => number, a: number, b: number): number {
  let e = 0;
  for (const f of [0.25, 0.5, 0.75]) e = Math.max(e, Math.abs(height(p[a * 2] + (p[b * 2] - p[a * 2]) * f, p[a * 2 + 1] + (p[b * 2 + 1] - p[a * 2 + 1]) * f) - z[a] - (z[b] - z[a]) * f));
  return e;
}
/** The new diagonal follows the ground as well as the old one, give or take this, metres. */
const FIT_M = 0.005;
/** Rise over run of a triangle; one with no area to speak of has none. */
function slope(p: ArrayLike<number>, z: ArrayLike<number>, a: number, b: number, c: number): number {
  const two = cross(p, a, b, c), u = z[b] - z[a], v = z[c] - z[a];
  return Math.abs(two) < 1e-3 ? 0 : Math.hypot(u * (p[c * 2 + 1] - p[a * 2 + 1]) - v * (p[b * 2 + 1] - p[a * 2 + 1]), v * (p[b * 2] - p[a * 2]) - u * (p[c * 2] - p[a * 2])) / Math.abs(two);
}
/** The steepest triangle a turn may make, rise over run: on a bank's side a rounder one carries the slope on over the paving beside it (three cells, 4 to 5 m2 steeper each). The old two are not asked: one 30 cm high reads as steep from 3 cm of relief. */
const LEVEL = 0.15;
/** What a turn may do to the ground: FLAT_M, FIT_M and LEVEL; `needle`: a second round leaves fewer triangles narrower than this, metres. */
export interface FlipLimits { flat: number; fit: number; level: number; needle?: number }
const STRICT: FlipLimits = { flat: FLAT_M, fit: FIT_M, level: LEVEL };
/** Under a railway bridge the whole street dips between its banks, so with the strict limits most needles stayed (the Houtmankade 169 m2 of edge faults, 107 with these). Needles as the edge audit counts them (groundAudit.ts). */
export const RAIL_FLIPS: FlipLimits = { flat: 0.6, fit: 0.05, level: 0.3, needle: 0.5 };
/** Twice the triangle's area when it is a needle: under `wide` metres wide and over twenty times as long. */
function needle(p: ArrayLike<number>, wide: number, a: number, b: number, c: number): number {
  const two = Math.abs(cross(p, a, b, c)), l2 = Math.max((p[a * 2] - p[b * 2]) ** 2 + (p[a * 2 + 1] - p[b * 2 + 1]) ** 2, (p[b * 2] - p[c * 2]) ** 2 + (p[b * 2 + 1] - p[c * 2 + 1]) ** 2, (p[c * 2] - p[a * 2]) ** 2 + (p[c * 2 + 1] - p[a * 2 + 1]) ** 2);
  return l2 > 20 * two && two * two < wide * wide * l2 ? two : 0;
}
/** Flips a triangle at most this often on average: the flips end by themselves, this only bounds a numerical tie. */
const FLIPS_PER_TRIANGLE = 30;

/** The triangles of `tris` (index triples into the flat 2D `coords`), counter-clockwise, their shared edges flipped; with `height`, only where the ground is flat (FLAT_M) and stays level (LEVEL), and the new edge follows it as well (FIT_M). A new array; `tris` stays. */
export function flipThin(coords: ArrayLike<number>, tris: ArrayLike<number>, height?: (x: number, y: number) => number, limits: FlipLimits = STRICT): number[] {
  const out: number[] = [], n = coords.length >> 1;
  for (let t = 0; t < tris.length; t += 3) {
    const c = cross(coords, tris[t], tris[t + 1], tris[t + 2]);
    // Zero-area ears (a ring's collinear corner, a hole's bridge) are kept: without them the edge across would look like outline.
    if (c >= 0) out.push(tris[t], tris[t + 1], tris[t + 2]); else out.push(tris[t], tris[t + 2], tris[t + 1]);
  }
  if (out.length < 6) return out;
  // Directed edge a→b to the half-edge (3t + k) it is. An edge met twice in one direction (a bridge to a hole) is left alone.
  const at = new Map<number, number>(), twice = new Set<number>(), key = (a: number, b: number) => a * n + b;
  for (let h = 0; h < out.length; h++) { const k = key(out[h], out[h % 3 === 2 ? h - 2 : h + 1]); if (at.has(k)) twice.add(k); at.set(k, h); }
  const z = height ? Float64Array.from({ length: n }, (_, i) => height(coords[i * 2], coords[i * 2 + 1])) : null;
  const next = (h: number) => (h % 3 === 2 ? h - 2 : h + 1), stack: number[] = [];
  /** Turns every shared edge that `better` asks for, and asks again round each one turned. */
  const turn = (better: (a: number, b: number, c: number, d: number) => boolean): void => {
    for (const [k, h] of at) { const a = Math.floor(k / n), b = k % n; if (a < b && at.has(key(b, a))) stack.push(out[h], out[next(h)]); }
    let left = FLIPS_PER_TRIANGLE * out.length / 3;
    while (stack.length && left > 0) {
      const b = stack.pop()!, a = stack.pop()!, ab = key(a, b), ba = key(b, a);
      if (twice.has(ab) || twice.has(ba)) continue;
      const h = at.get(ab), g = at.get(ba);
      if (h === undefined || g === undefined) continue;
      const c = out[next(next(h))], d = out[next(next(g))];
      // Turned, the quad a d b c must keep two proper triangles: a→d→c and d→b→c.
      if (c === d || at.has(key(d, c)) || at.has(key(c, d)) || !(cross(coords, a, d, c) > 1e-6) || !(cross(coords, d, b, c) > 1e-6) || !better(a, b, c, d) || (z && (twist(coords, z, a, b, c, d) > limits.flat || off(coords, z, height!, d, c) > off(coords, z, height!, a, b) + limits.fit
        || Math.max(slope(coords, z, a, d, c), slope(coords, z, d, b, c)) > limits.level))) continue;
      const s = h - h % 3, t = g - g % 3;
      at.delete(ab); at.delete(ba);
      out[s] = a; out[s + 1] = d; out[s + 2] = c; out[t] = d; out[t + 1] = b; out[t + 2] = c;
      for (const q of [s, t]) for (let i = 0; i < 3; i++) at.set(key(out[q + i], out[next(q + i)]), q + i);
      stack.push(a, d, d, b, b, c, c, a);
      left--;
    }
  };
  turn((a, b, c, d) => inCircle(coords, a, b, c, d));
  // In a narrow strip with few corners the rounder pair can still be the larger needle: a second round turns what leaves less of them.
  const w = limits.needle;
  if (w) turn((a, b, c, d) => needle(coords, w, a, d, c) + needle(coords, w, d, b, c) < needle(coords, w, a, b, c) + needle(coords, w, b, a, d) - 1e-6);
  return out;
}
