/**
 * Small pieces that jut out of a building's front in its register outline (David, 2026-12-27: "what's this brick wall?",
 * Prinsengracht 309). The register draws a pand as seen from above, so front steps, a landing or a porch belong to its
 * outline, and the game raised them to the roof: a blind brick tower on the pavement. This module finds the juts and cuts
 * them off; which of them are low is measured (scripts/low-juts). Pure; metres, any flat frame.
 */
export type Pt = readonly [number, number];

export const JUT = {
  /** The wall the jut stands on goes on for at least this far beside it. */
  minWallM: 1,
  /** How far it stands out, and how much of the wall it takes. */
  depthM: [0.35, 2.6] as const, widthM: [0.6, 7] as const,
  /** Back on the wall's line within this. */
  flushM: 0.12,
  maxCorners: 12,
} as const;

export interface Jut {
  /** Where it stands on the wall's line, and its corners between those two: `[on the wall, ...corners, on the wall]`. */
  outline: Pt[];
  /** The corners of the outline it takes, by index: `corners` ones from `from` on, in ring order. */
  from: number; corners: number;
  /** The wall beside it, along the wall, and how far it stands out. */
  wallM: number; widthM: number; depthM: number; areaM2: number;
  /** Unit vector out of the wall. */
  out: Pt;
}

const signedArea = (r: readonly Pt[]): number => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + (p[0] - r[0][0]) * (q[1] - r[0][1]) - (q[0] - r[0][0]) * (p[1] - r[0][1]); }, 0) / 2;

/** The juts of an open ring (first corner not repeated), either way round. A corner belongs to one jut: the longest wall's. */
export function outlineJuts(ring: readonly Pt[]): Jut[] {
  const n = ring.length, found: Jut[] = [], turn = signedArea(ring) >= 0 ? 1 : -1;
  if (n < 6) return found;
  for (const dir of [1, -1] as const) for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + dir + n) % n], wallM = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (wallM < JUT.minWallM) continue;
    const ux = (b[0] - a[0]) / wallM, uy = (b[1] - a[1]) / wallM, s = dir * turn, ox = s * uy, oy = -s * ux;
    const along = (p: Pt) => (p[0] - b[0]) * ux + (p[1] - b[1]) * uy, off = (p: Pt) => (p[0] - b[0]) * ox + (p[1] - b[1]) * oy;
    const corners: Pt[] = [];
    let end: Pt | null = null, before = b, depthM = 0;
    for (let k = 1; k <= Math.min(n - 3, JUT.maxCorners); k++) {
      const p = ring[(i + dir * (1 + k) + n * JUT.maxCorners * 2) % n], d = off(p);
      if (k === 1 && d < JUT.depthM[0]) break;
      if (d <= JUT.flushM) {
        // The corner back on the line, or where the next wall crosses it (a jut at the front's end).
        const d0 = off(before), t = d0 > d + 1e-9 ? Math.min(1, d0 / (d0 - d)) : 1;
        end = [before[0] + (p[0] - before[0]) * t, before[1] + (p[1] - before[1]) * t];
        break;
      }
      depthM = Math.max(depthM, d);
      if (depthM > JUT.depthM[1]) break;
      corners.push(p); before = p;
    }
    if (!end || !corners.length) continue;
    const widthM = along(end);
    if (widthM < JUT.widthM[0] || widthM > JUT.widthM[1] || corners.some(p => along(p) < -0.4 || along(p) > widthM + 0.4)) continue;
    const first = (i + dir * 2 + n * 2) % n, outline = [b, ...corners, end];
    found.push({
      outline: dir === 1 ? outline : outline.reverse(), from: dir === 1 ? first : (first - corners.length + 1 + n) % n, corners: corners.length,
      wallM, widthM, depthM, areaM2: Math.abs(signedArea(outline)), out: [ox, oy],
    });
  }
  const taken = new Set<number>(), kept: Jut[] = [];
  for (const j of found.sort((p, q) => q.wallM - p.wallM)) {
    const mine = Array.from({ length: j.corners }, (_, k) => (j.from + k) % n);
    if (mine.some(k => taken.has(k))) continue;
    for (const k of mine) taken.add(k);
    kept.push(j);
  }
  return kept;
}
