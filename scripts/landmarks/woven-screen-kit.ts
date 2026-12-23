/**
 * Woven brick screens (the open brickwork round De Opgang's parking decks): a field of tiles crossed by darker stepped lines.
 * Long lines climb to the right; short steeper links fall from each to the next, all at the same heights, so the field
 * reads as leaning diamonds (measured on the rectified crop w01-34 of De Opgang). All in wall-local metres (t to the right, y up).
 */
export type Step = {t: number; y: number; w: number; h: number};
export type LatticeOpts = {
  /** Horizontal distance between the long lines, and their run per metre of rise. */ pitch?: number; lean?: number;
  /** Rise of one stair step, and how wide and high its tile patch is drawn. */ step?: number; width?: number; height?: number;
  /** Height of a link and the height between two links on the same line. */ link?: number; period?: number;
  /** Shift of the whole field along the wall. */ shift?: number;
};
/** The stair steps inside the field `on` (tested at each step's corners), over t0..t1 and y0..y1. */
export function wovenLattice(t0: number, t1: number, y0: number, y1: number, on: (t: number, y: number) => boolean = () => true, o: LatticeOpts = {}): Step[] {
  const pitch = o.pitch ?? 2.65, lean = o.lean ?? 1.13, step = o.step ?? 0.32, width = o.width ?? 0.44, height = o.height ?? step, link = o.link ?? 1.6, period = o.period ?? 3.2, shift = o.shift ?? 0;
  const out: Step[] = [], put = (t: number, y: number) => {
    const q = {t: t - width / 2, y, w: width, h: height};
    if (q.t < t0 || q.t + width > t1 || y < y0 || y + height > y1) return;
    for (const a of [q.t, q.t + width]) for (const c of [y, y + height]) if (!on(a, c)) return;
    out.push(q);
  };
  const k0 = Math.floor((t0 - shift - lean * y1) / pitch) - 1, k1 = Math.ceil((t1 - shift - lean * y0) / pitch) + 1, n0 = Math.floor(y0 / step), n1 = Math.ceil(y1 / step);
  for (let k = k0; k <= k1; k++) {
    const line = (y: number) => shift + k * pitch + lean * y;
    for (let n = n0; n < n1; n++) put(line((n + 0.5) * step), n * step);
    // links from this line (their top) down to the next one, on the step grid so they never overlap a line's step
    for (let j = Math.floor(y0 / period) - 1; j * period < y1 + link; j++) {
      const top = Math.round(j * period / step), rows = Math.round(link / step), a = line((top + 0.5) * step), c = line((top - rows + 0.5) * step) + pitch;
      for (let i = 1; i < rows; i++) put(a + (c - a) * i / rows, (top - i) * step);
    }
  }
  return out;
}
