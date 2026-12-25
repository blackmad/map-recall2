/**
 * Which way a trained row (inventory type "leiboom") runs: the register gives positions only, so a tree lies in the plane
 * through its nearest trained neighbour. Radians, counter-clockwise from east; a tree alone has none.
 */
export interface RowTree { lng: number; lat: number; type?: string | null }
export const ROW_M = 14;
export const isTrained = (t: RowTree): boolean => String(t.type ?? '').trim().toLowerCase() === 'leiboom';

export function trainedRows(trees: readonly RowTree[]): Map<RowTree, number> {
  const row = trees.filter(isTrained), out = new Map<RowTree, number>(), ky = 111_320, kx = ky * Math.cos((52.37 * Math.PI) / 180);
  for (const t of row) {
    let best = ROW_M, at: number | null = null;
    for (const o of row) {
      const dx = (o.lng - t.lng) * kx, dy = (o.lat - t.lat) * ky, d = Math.hypot(dx, dy);
      if (o !== t && d > 0.3 && d < best) { best = d; at = Math.atan2(dy, dx); }
    }
    if (at !== null) out.set(t, at);
  }
  return out;
}
