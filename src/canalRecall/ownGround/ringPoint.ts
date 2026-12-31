/** The middle of the widest stretch of ring on a level line: a point well inside, also of a bent ring. */
export function pointInside(ring: readonly (readonly [number, number])[]): [number, number] {
  const ys = ring.map(p => p[1]), lo = Math.min(...ys), hi = Math.max(...ys);
  let best: [number, number] = [ring[0][0], ring[0][1]], wide = -1;
  for (let k = 1; k < 16; k++) {
    const y = lo + (hi - lo) * k / 16, xs: number[] = [];
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[j], b = ring[i];
      if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
    }
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > wide) { wide = xs[i + 1] - xs[i]; best = [(xs[i] + xs[i + 1]) / 2, y]; }
  }
  return best;
}
