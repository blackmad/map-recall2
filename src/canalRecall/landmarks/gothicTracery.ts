/**
 * The stone tracery of a large late-Gothic church window, as centre lines in the window's own plane (t across, y up).
 *
 * Why (Oude Kerk, 22 December 2026): the church is read by its 5 to 6 m wide traceried windows, two pointed halves under one
 * pointed head, each half with its own narrow lights (panoramas TMX7316010203-000227_pano_0000_000442, north side, and
 * b_20250114_1026_Track12_Sphere_00035, south side). A glass pane with a few straight bars does not look like one.
 *
 * The pattern is the plain intersecting kind: a heavy middle mullion that forks at the springing line into two arcs with the
 * radius of the main head; the same fork, thinner, inside each half; small round heads over every light; saddle bars below the
 * springing line. Every arc stops where it meets the head, so nothing leaves the opening.
 */
import {headAt, springing, type ArchOpening} from './archOpeningWall';

export type TraceryLine = {pts: [number, number][]; w: number; kind: 'main' | 'half' | 'light' | 'bar'};
export type TraceryOptions = {/** narrow lights in each half (default 3) */ lights?: number; /** spacing of the saddle bars, metres (default 1.5) */ bars?: number;
  /** a single-lancet window without the forked middle mullion */ single?: boolean};

/** An arc of radius `r` that leaves the springing line vertically at `t` and leans towards `side`, cut off at the head. */
function fork(o: ArchOpening, t: number, r: number, side: -1 | 1, steps = 7): [number, number][] {
  const ys = springing(o), out: [number, number][] = [[t, ys]], c = t + side * r;
  for (let i = 1; i <= 24; i++) {
    const a = i * (Math.PI / 2) / 24, q: [number, number] = [c - side * r * Math.cos(a), ys + r * Math.sin(a)];
    if (q[0] <= o.t0 || q[0] >= o.t1 || q[1] >= headAt(o, q[0])) {
      // the last step ends on the head: halve the interval until it does
      let lo = (i - 1) * (Math.PI / 2) / 24, hi = a;
      for (let k = 0; k < 20; k++) {
        const m = (lo + hi) / 2, x = c - side * r * Math.cos(m), y = ys + r * Math.sin(m);
        if (x <= o.t0 || x >= o.t1 || y >= headAt(o, x)) hi = m; else lo = m;
      }
      const end = lo;
      return Array.from({length: steps + 1}, (_, k) => { const m = end * k / steps; return [c - side * r * Math.cos(m), ys + r * Math.sin(m)] as [number, number]; });
    }
    out.push(q);
  }
  return out;
}

export function gothicTracery(o: ArchOpening, opts: TraceryOptions = {}): TraceryLine[] {
  const w = o.t1 - o.t0, mid = (o.t0 + o.t1) / 2, ys = springing(o), r = (o.arch ?? 0.5) * w, lines: TraceryLine[] = [];
  const lights = opts.lights ?? 3, halves: [number, number][] = opts.single ? [[o.t0, o.t1]] : [[o.t0, mid], [mid, o.t1]];
  if (!opts.single) {
    lines.push({pts: [[mid, o.y0], [mid, ys]], w: 0.2, kind: 'main'});
    for (const s of [-1, 1] as const) lines.push({pts: fork(o, mid, r, s), w: 0.18, kind: 'main'});
  }
  for (const [a, c] of halves) {
    const step = (c - a) / lights;
    for (let i = 1; i < lights; i++) lines.push({pts: [[a + i * step, o.y0], [a + i * step, ys]], w: 0.09, kind: 'half'});
    for (let i = 0; i < lights; i++) {
      const m = a + (i + 0.5) * step, h = step / 2;
      lines.push({pts: Array.from({length: 5}, (_, k) => { const f = Math.PI * (1 - k / 4); return [m + h * Math.cos(f), ys + h * 1.1 * Math.sin(f)] as [number, number]; }), w: 0.08, kind: 'light'});
    }
    // the fork inside a half starts on its middle, over the round heads
    const inner: ArchOpening = {...o, t0: a, t1: c, y1: ys + (o.y1 - ys) * (c - a) / w};
    for (const s of [-1, 1] as const) lines.push({pts: fork(inner, (a + c) / 2, r * (c - a) / w, s, 5), w: 0.09, kind: 'half'});
  }
  const gap = opts.bars ?? 1.5, n = Math.max(0, Math.floor((ys - o.y0 - 0.4) / gap));
  for (let i = 1; i <= n; i++) lines.push({pts: [[o.t0, o.y0 + i * gap], [o.t1, o.y0 + i * gap]], w: 0.05, kind: 'bar'});
  return lines;
}
