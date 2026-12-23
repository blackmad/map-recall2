/**
 * One lamp per mast. The BGT's light masts are drawn from two extracts: street furniture has every one, parks-v1 the
 * ones inside a park or public garden, as a low park lamp. Until 2026-12-22 all 6,725 of those stood twice, a tall street
 * pole through a park lamp. By a carriageway the street pole stays; along paths and on lawns the low lamp does.
 */
const CARRIAGEWAY = /^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|busway)(_link)?$/;
/** `road`: the highway class street furniture recorded for the mast (its nearest street), absent on open ground. */
export const parkLampStays = (road: string | undefined): boolean => !CARRIAGEWAY.test(road ?? '');
/** Two points this close are the same mast, metres (the park cells are in whole decimetres). */
export const SAME_MAST_M = 0.3;

export type Point = [number, number];
/** For each mast in both lists, which is dropped: indices into `park` and into `street`. Local metres. */
export function doubledLamps(park: readonly Point[], street: readonly { p: Point; road?: string }[]): { park: Set<number>; street: Set<number> } {
  const key = (x: number, y: number) => `${Math.floor(x)}_${Math.floor(y)}`, grid = new Map<string, number[]>(), out = { park: new Set<number>(), street: new Set<number>() };
  park.forEach(([x, y], i) => { const k = key(x, y), l = grid.get(k); if (l) l.push(i); else grid.set(k, [i]); });
  street.forEach(({ p: [x, y], road }, j) => {
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const i of grid.get(key(x + a, y + b)) ?? []) {
      if (Math.hypot(park[i][0] - x, park[i][1] - y) > SAME_MAST_M) continue;
      if (parkLampStays(road)) out.street.add(j); else out.park.add(i);
    }
  });
  return out;
}
