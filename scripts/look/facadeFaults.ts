/** The three wall faults facade-faults.ts counts, on the drawn triangles of one house (metres). */
export interface WallTri { kind: 'plain' | 'cell' | 'other'; p: number[][]; uv: number[][]; tint: number[] }
export interface Trim { frame: { x0: number; y0: number; ux: number; uy: number; nx: number; ny: number }; x: number; z0: number; z1: number }

/** The plain cell covers 5 m of wall by 3 m of height (threeBuildingMesh.ts, `plainWallUv`). */
const CELL_W = 5, CELL_H = 3, SKEW = 2;

/** A piece that starts this high stands on a roof (a lantern, a stair head): nobody rides past it. */
const ROOF_M = 10;

const steep = (t: WallTri) => {
  const [a, b, c] = t.p, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
  return { n: n.map(x => x / (l || 1)), area: l / 2 };
};
/** The dark backing under a shopfront: no brick to see on it. It is written as [28, 26, 24] and the city's look lifts it
 *  ([43, 39, 36] until 22 December 2026, [58, 55, 52] since the brighter light): a dark near-grey. A home's stair door cuts
 *  it into pieces narrow enough to pass for a pier. */
const dark = (t: WallTri) => Math.max(...t.tint) < 64 && Math.max(...t.tint) - Math.min(...t.tint) <= 8;
const span = (xs: number[]) => Math.max(...xs) - Math.min(...xs);
const widthOf = (t: WallTri) => Math.hypot(span(t.p.map(p => p[0])), span(t.p.map(p => p[1])));

/** Roof parts (chimneys, gable edges) squeeze their brick too, but nobody rides past them: only the lowest 5 m counts. */
export function smearedWall(t: WallTri, base: number): boolean {
  const { n, area } = steep(t), w = widthOf(t), h = span(t.p.map(p => p[2])), du = span(t.uv.map(q => q[0])), dv = span(t.uv.map(q => q[1]));
  if (t.kind !== 'plain' || dark(t) || base > ROOF_M || Math.min(...t.p.map(p => p[2])) > base + 5 || Math.abs(n[2]) > 0.2 || area < 0.05 || w < 0.05 || h < 0.3 || du < 1e-4 || dv < 1e-4) return false;
  const skew = (w / (du * CELL_W)) / (h / (dv * CELL_H));
  return skew > SKEW || skew < 1 / SKEW;
}

/** A narrow plain strip on the ground storey whose colour is not that of the wall straight above it. */
export function paintedPier(t: WallTri, all: readonly WallTri[], base: number): boolean {
  const { n, area } = steep(t), top = Math.max(...t.p.map(p => p[2]));
  if (t.kind !== 'plain' || Math.abs(n[2]) > 0.2 || area < 0.05 || widthOf(t) > 0.7 || Math.min(...t.p.map(p => p[2])) > base + 0.6 || top > base + 5.5) return false;
  if (dark(t)) return false;
  const mid = [0, 1].map(k => (Math.max(...t.p.map(p => p[k])) + Math.min(...t.p.map(p => p[k]))) / 2);
  const above = all.find(o => o !== t && o.kind !== 'other' && covers(o, mid[0], mid[1], top + 0.4, n));
  return !!above && Math.max(...above.tint.map((v, k) => Math.abs(v - t.tint[k]))) > 24;
}

/** Whether the triangle, on a wall facing along `n`, holds the point (within 0.1 m of its plane). */
function covers(t: WallTri, x: number, y: number, z: number, n: number[]): boolean {
  const s = steep(t), a = t.p[0];
  if (Math.abs(s.n[0] * n[0] + s.n[1] * n[1]) < 0.95 || Math.abs((x - a[0]) * s.n[0] + (y - a[1]) * s.n[1]) > 0.1) return false;
  const q = t.p.map(p => [-(p[0] - x) * n[1] + (p[1] - y) * n[0], p[2] - z]);
  const side = [0, 1, 2].map(i => { const p = q[i], r = q[(i + 1) % 3]; return p[0] * r[1] - p[1] * r[0]; });
  return side.every(v => v >= -1e-6) || side.every(v => v <= 1e-6);
}

export function looseTrim(t: Trim, tris: readonly WallTri[]): boolean {
  const { frame: f } = t, x = f.x0 + f.ux * t.x, y = f.y0 + f.uy * t.x, at = [t.z1 + 0.3, t.z0 - 0.3].map(z => tris.filter(o => covers(o, x, y, z, [f.nx, f.ny])));
  return at.every(hit => hit.every(o => o.kind === 'plain')) && at.some(hit => hit.length > 0);
}

/** A strip the extras drew: its wall, its ends along the wall, and its heights. */
export interface Strip { frame: Trim['frame']; x0: number; x1: number; z0: number; z1: number }
/** Whether a trim lies on a panel the same component drew (the grooves of a closed garage door): a line on a door is no loose sill. */
export const onPanel = (t: Trim, strips: readonly Strip[]): boolean =>
  strips.some(s => s.frame === t.frame && s.z1 - s.z0 > 1 && t.z0 >= s.z0 && t.z1 <= s.z1 && t.x >= Math.min(s.x0, s.x1) && t.x <= Math.max(s.x0, s.x1));
