/**
 * Fronts a hand-made model leaves out (2026-12-25): a registered building can have two street fronts, or run on round a
 * corner, and eight of those were missing from the Overtoom's rows. The model hides the whole building, so the street had a
 * hole. check:hidden-houses could not see it, because it trusts the outline a model was built on; this looks at the mesh.
 * Pure: the check and the tests read it.
 */
export const FRONT = {
  /**
   * Anything of the model this far over the paving or higher closes the spot, m. Upper floors count: under them is an
   * arcade, a set-back door or the void of a live shop, and check:retail-bays has those. Here the sky shows.
   */
  fromM: 0.3,
  cellM: 0.5, sampleM: 0.4,
  /** How far behind the registered outline a wall may stand, and how far before it, m. */
  behindM: 2.5, beforeM: 1.5,
  /** The shortest open piece that counts, m. Less is a slit, a porch or an outline a little off. */
  runM: 3,
} as const;

/** Which half-metre squares hold any part of a model from FRONT.fromM up: a bitmap in metres east and south of its anchor. */
export interface LowCells { x0: number; z0: number; w: number; h: number; bits: string }

export function lowCells(positions: ArrayLike<number>, indices: ArrayLike<number>): LowCells {
  const at = (i: number, k: number) => positions[indices[i] * 3 + k], hit = new Set<number>(), SPAN = 1 << 16, HALF = SPAN / 2;
  for (let t = 0; t + 2 < indices.length; t += 3) {
    const [y0, y1, y2] = [at(t, 1), at(t + 1, 1), at(t + 2, 1)];
    if (Math.max(y0, y1, y2) < FRONT.fromM) continue;
    const p = [0, 1, 2].map(k => [at(t + k, 0), at(t + k, 1), at(t + k, 2)]), side = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const n = Math.max(1, Math.ceil(Math.max(side(p[0], p[1]), side(p[1], p[2]), side(p[2], p[0])) / FRONT.sampleM));
    for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) {
      const a = i / n, b = j / n, c = 1 - a - b, y = p[0][1] * a + p[1][1] * b + p[2][1] * c;
      if (y < FRONT.fromM) continue;
      hit.add((Math.floor((p[0][0] * a + p[1][0] * b + p[2][0] * c) / FRONT.cellM) + HALF) * SPAN + Math.floor((p[0][2] * a + p[1][2] * b + p[2][2] * c) / FRONT.cellM) + HALF);
    }
  }
  if (!hit.size) return { x0: 0, z0: 0, w: 0, h: 0, bits: '' };
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const k of hit) { const x = Math.floor(k / SPAN) - HALF, z = k % SPAN - HALF; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const w = x1 - x0 + 1, h = z1 - z0 + 1, bytes = new Uint8Array(Math.ceil(w * h / 8));
  for (const k of hit) { const q = (k % SPAN - HALF - z0) * w + Math.floor(k / SPAN) - HALF - x0; bytes[q >> 3] |= 1 << (q & 7); }
  return { x0, z0, w, h, bits: Buffer.from(bytes).toString('base64') };
}

/** Is there anything of the model at this spot (metres east and south of its anchor)? */
export function cellReader(c: LowCells): (x: number, z: number) => boolean {
  const bytes = Buffer.from(c.bits, 'base64');
  return (x, z) => {
    const i = Math.floor(x / FRONT.cellM) - c.x0, j = Math.floor(z / FRONT.cellM) - c.z0;
    if (i < 0 || j < 0 || i >= c.w || j >= c.h) return false;
    const q = j * c.w + i; return (bytes[q >> 3] & 1 << (q & 7)) !== 0;
  };
}

type P = readonly [x: number, z: number];
/** A piece of outline with nothing of any model at it. `out`: the unit vector pointing out of the building. */
export interface OpenRun { a: P; b: P; out: P; widthM: number }

/**
 * The pieces of a building's outline (metres east and south) where no model stands, at least FRONT.runM long. Pieces that
 * go on in the same direction over a point of the outline are one.
 */
export function openRuns(ring: readonly P[], built: (x: number, z: number) => boolean): OpenRun[] {
  const pts = ring.filter((p, i) => { const q = ring[(i + 1) % ring.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.01; }), n = pts.length;
  if (n < 3) return [];
  let area = 0;
  for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; }
  const turn = area > 0 ? 1 : -1, found: OpenRun[] = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u: P = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], out: P = [u[1] * turn, -u[0] * turn], k = Math.max(1, Math.round(l / FRONT.cellM));
    let from = -1;
    for (let s = 0; s <= k; s++) {
      const t = (s + 0.5) * l / k, x = p[0] + u[0] * t, z = p[1] + u[1] * t; let open = s < k;
      for (let d = -FRONT.behindM; open && d <= FRONT.beforeM; d += FRONT.cellM / 2) if (built(x + out[0] * d, z + out[1] * d)) open = false;
      if (open && from < 0) from = s;
      if (!open && from >= 0) {
        const a: P = [p[0] + u[0] * from * l / k, p[1] + u[1] * from * l / k], b: P = [p[0] + u[0] * s * l / k, p[1] + u[1] * s * l / k], last = found[found.length - 1];
        if (last && Math.hypot(last.b[0] - a[0], last.b[1] - a[1]) < 0.1 && last.out[0] * out[0] + last.out[1] * out[1] > 0.95) { last.b = b; last.widthM += (s - from) * l / k; }
        else found.push({ a, b, out, widthM: (s - from) * l / k });
        from = -1;
      }
    }
  }
  return found.filter(r => r.widthM >= FRONT.runM).map(r => ({ ...r, widthM: +r.widthM.toFixed(1) }));
}
