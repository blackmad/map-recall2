/**
 * Top faces nobody can see: a window's jamb or glazing bar ends in a cap that lies against the rail above it. The rail's top face
 * and front hide the cap from above and outside, the bar's own faces hide it from below. Dropping it saves two triangles a bar
 * (1,200 to 1,900 on a housing block) and changes no picture.
 */
export type Triangles = ArrayLike<number>; // x, y, z of each corner, nine numbers a triangle, y up

const TOL_M = 0.002;
const flatAt = (p: Triangles, t: number): number | null => {
  const y = p[t * 9 + 1];
  return Math.abs(p[t * 9 + 4] - y) < 1e-4 && Math.abs(p[t * 9 + 7] - y) < 1e-4 ? y : null;
};

/** Is x, z inside the triangle seen from above, or within `TOL_M` of it? */
function covers(p: Triangles, t: number, x: number, z: number): boolean {
  const a = t * 9, xs = [p[a], p[a + 3], p[a + 6]], zs = [p[a + 2], p[a + 5], p[a + 8]];
  const area = (xs[1] - xs[0]) * (zs[2] - zs[0]) - (zs[1] - zs[0]) * (xs[2] - xs[0]);
  if (Math.abs(area) < 1e-9) return false;
  for (let k = 0; k < 3; k++) {
    const n = (k + 1) % 3, ex = xs[n] - xs[k], ez = zs[n] - zs[k];
    if (Math.sign(area) * (ex * (z - zs[k]) - ez * (x - xs[k])) < -TOL_M * Math.hypot(ex, ez)) return false;
  }
  return true;
}

/** Per part, the triangles to drop. Parts are one colour's pieces; a part hides a cap only when it starts at the cap's height,
 *  goes up from there and its own top face covers all of the cap. */
export function buriedCaps(parts: readonly Triangles[]): Map<number, Set<number>> {
  const rails = new Map<number, Array<{ part: number; tops: number[]; box: [number, number, number, number] }>>();
  const cell = (y: number) => Math.round(y / TOL_M);
  parts.forEach((p, part) => {
    let y0 = Infinity, y1 = -Infinity;
    const box: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.length; i += 3) {
      y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]);
      box[0] = Math.min(box[0], p[i]); box[1] = Math.min(box[1], p[i + 2]); box[2] = Math.max(box[2], p[i]); box[3] = Math.max(box[3], p[i + 2]);
    }
    const tops: number[] = [];
    for (let t = 0; t < p.length / 9; t++) { const y = flatAt(p, t); if (y !== null && Math.abs(y - y1) < 1e-4) tops.push(t); }
    if (y1 - y0 < 0.01 || !tops.length) return;
    const key = cell(y0), list = rails.get(key);
    if (list) list.push({ part, tops, box }); else rails.set(key, [{ part, tops, box }]);
  });
  const out = new Map<number, Set<number>>();
  parts.forEach((p, part) => {
    for (let t = 0; t < p.length / 9; t++) {
      const y = flatAt(p, t);
      if (y === null) continue;
      const corners = [0, 3, 6].map(k => [p[t * 9 + k], p[t * 9 + k + 2]] as const);
      const hidden = [-1, 0, 1].some(d => (rails.get(cell(y) + d) ?? []).some(r => r.part !== part
        && corners.every(([x, z]) => x > r.box[0] - TOL_M && x < r.box[2] + TOL_M && z > r.box[1] - TOL_M && z < r.box[3] + TOL_M
          && r.tops.some(top => covers(parts[r.part], top, x, z)))));
      if (hidden) { const set = out.get(part) ?? new Set<number>(); set.add(t); out.set(part, set); }
    }
  });
  return out;
}
