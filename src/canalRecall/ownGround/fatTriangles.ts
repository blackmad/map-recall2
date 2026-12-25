// Edge flips on a triangulated polygon: the same outline and the same corners, cut into fuller triangles.
//
// earcut clips ears in ring order, so a long street comes out as a fan of needles tens of metres long and centimetres wide.
// On the relief each needle is split along its length only and stays a needle. Flipping the inside edges to Delaunay's rule
// (Lawson) gives the fullest triangles its corners allow, before the drape splits them. In a narrow strip with few corners
// that rule can still swap one needle for a larger one, so a second round flips where it leaves less of them.

/** Flips tried per triangle and round at most: Lawson ends by itself, repeated or collinear corners may not. */
const MAX_FLIPS = 12;
/** What counts as a needle, metres wide. The edge audit (groundAudit.ts) says half a metre; the drape's splits still shave a corner off. */
const NEEDLE_M = 0.77;

/** How often an edge is tried for a place that keeps its triangles, metres. */
const STAY_STEP_M = 4;

/** `tris` with its inside edges flipped. The outline's edges and holes stay as they are, and so does an edge that passes a place where `stay` holds. */
export function fatTriangles(xy: ArrayLike<number>, tris: ArrayLike<number>, stay?: (x: number, y: number) => boolean): number[] {
  const n = tris.length / 3, t = Array.from(tris), cross = (a: number, b: number, c: number) => (xy[b * 2] - xy[a * 2]) * (xy[c * 2 + 1] - xy[a * 2 + 1]) - (xy[b * 2 + 1] - xy[a * 2 + 1]) * (xy[c * 2] - xy[a * 2]);
  if (n < 2) return t;
  const N = xy.length / 2, key = (a: number, b: number) => (a < b ? a * N + b : b * N + a), sides = new Map<number, number[]>();
  for (let i = 0; i < n; i++) {
    if (cross(t[i * 3], t[i * 3 + 1], t[i * 3 + 2]) < 0) [t[i * 3 + 1], t[i * 3 + 2]] = [t[i * 3 + 2], t[i * 3 + 1]];
    for (let e = 0; e < 3; e++) { const k = key(t[i * 3 + e], t[i * 3 + (e + 1) % 3]), s = sides.get(k); if (s) s.push(i); else sides.set(k, [i]); }
  }
  const swap = (k: number, from: number, to: number) => { const s = sides.get(k)!; s[s.indexOf(from)] = to; };
  const len2 = (a: number, b: number) => (xy[a * 2] - xy[b * 2]) ** 2 + (xy[a * 2 + 1] - xy[b * 2 + 1]) ** 2;
  /** The corner's angle facing the edge a-b, as its cotangent. */
  const cot = (p: number, a: number, b: number) => ((xy[a * 2] - xy[p * 2]) * (xy[b * 2] - xy[p * 2]) + (xy[a * 2 + 1] - xy[p * 2 + 1]) * (xy[b * 2 + 1] - xy[p * 2 + 1])) / cross(p, a, b);
  /** Twice its area when it is a needle: under NEEDLE_M wide, over twenty times as long. */
  const needle = (a: number, b: number, c: number) => { const m2 = Math.abs(cross(a, b, c)), l2 = Math.max(len2(a, b), len2(b, c), len2(c, a)); return l2 > 20 * m2 && m2 * m2 < NEEDLE_M ** 2 * l2 ? m2 : 0; };
  /** Does one of two edges pass a place that keeps its triangles (tried every STAY_STEP_M)? */
  const stays = (a: number, b: number, c: number, d: number) => !!stay && [[a, b], [c, d]].some(([p, q]) => {
    const m = Math.ceil(Math.sqrt(len2(p, q)) / STAY_STEP_M) + 1;
    for (let i = 1; i < m; i++) if (stay(xy[p * 2] + (xy[q * 2] - xy[p * 2]) * i / m, xy[p * 2 + 1] + (xy[q * 2 + 1] - xy[p * 2 + 1]) * i / m)) return true;
    return false;
  });
  /** Flip where `better(a, b, c, d)` says so: the edge a-b with c and d facing it becomes c-d. */
  const round = (better: (a: number, b: number, c: number, d: number) => boolean) => {
    const queue = [...sides.keys()].filter(k => sides.get(k)!.length === 2);
    for (let left = n * MAX_FLIPS; queue.length && left > 0;) {
      const k = queue.pop()!, s = sides.get(k);
      if (!s || s.length !== 2 || s[0] === s[1]) continue;
      const [i, j] = s, e = [0, 1, 2].find(q => key(t[i * 3 + q], t[i * 3 + (q + 1) % 3]) === k)!;
      const a = t[i * 3 + e], b = t[i * 3 + (e + 1) % 3], c = t[i * 3 + (e + 2) % 3], d = [0, 1, 2].map(q => t[j * 3 + q]).find(v => v !== a && v !== b);
      if (d === undefined || d === c || sides.has(key(c, d))) continue;
      // The two triangles must turn left before and after (the four corners are convex).
      if (cross(c, a, d) < 1e-6 || cross(d, b, c) < 1e-6 || cross(a, b, c) < 1e-9 || cross(b, a, d) < 1e-9 || !better(a, b, c, d) || stays(a, b, c, d)) continue;
      t.splice(i * 3, 3, c, a, d); t.splice(j * 3, 3, d, b, c);
      sides.delete(k); sides.set(key(c, d), [i, j]);
      swap(key(a, d), j, i); swap(key(b, c), i, j);
      queue.push(key(a, c), key(a, d), key(b, c), key(b, d));
      left--;
    }
  };
  round((a, b, c, d) => cot(c, a, b) + cot(d, b, a) < -1e-9);
  round((a, b, c, d) => needle(c, a, d) + needle(d, b, c) < needle(a, b, c) + needle(b, a, d) - 1e-6);
  return t;
}
