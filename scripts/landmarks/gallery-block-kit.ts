/**
 * Blocks whose fronts are nothing but floors and filling: a pale slab edge at every storey, and between two slabs a strip of
 * panes, closed panels and posts, the same strip on every floor. A builder gives the slab outline of each part, the storey heights and one
 * strip per side; the kit stacks closed storeys (walls set back behind the slab edge) and closed slabs.
 *
 * First used for the two blocks on the Zeeburgerdijk at the Panamalaan (2004, 2006).
 */
import type {BuildingTools} from './cultural-builders';
import {addPolys, face, flushFaces, opening, planFrame, resetFaces, slab, type Col, type P2} from './modern-front-kit';

export type Frame3 = ReturnType<typeof planFrame>;
/** One field of a strip: `glass` of `cols` panes, `door`, a closed `panel` or `post` in `c`, `oval` = a closed panel with three oval lights. */
export type Field = {k: 'glass' | 'door' | 'panel' | 'post' | 'oval'; w: number; cols?: number; c?: Col; back?: Col; /** pane frame colour */ frame?: Col; /** height of a closed foot under a pane */ foot?: number};
export type Strip = {fields: Field[]; /** false = drawn once and stretched, else repeated to fill the side */ repeat?: boolean};

/** The same outline moved `d` inwards (rings counter-clockwise, sides longer than 2 d or meeting at a corner that stays a corner). */
export function insetRing(ring: P2[], d: number | number[]): P2[] {
  const n = ring.length, lines = ring.map((p, i) => {
    const q = ring[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]), t: P2 = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], e = Array.isArray(d) ? d[i] : d;
    return {p: [p[0] - t[1] * e, p[1] + t[0] * e] as P2, t};
  });
  return ring.map((_, i) => {
    const a = lines[(i + n - 1) % n], b = lines[i], den = a.t[0] * b.t[1] - a.t[1] * b.t[0];
    if (Math.abs(den) < 1e-6) return b.p;
    const s = ((b.p[0] - a.p[0]) * b.t[1] - (b.p[1] - a.p[1]) * b.t[0]) / den;
    return [a.p[0] + a.t[0] * s, a.p[1] + a.t[1] * s];
  });
}

/** Fields of a strip laid along `len`: a repeated strip a whole number of times, all widths scaled to fit. */
export function layStrip(s: Strip, len: number): {f: Field; t0: number; t1: number}[] {
  const one = s.fields.reduce((m, f) => m + f.w, 0), n = s.repeat === false ? 1 : Math.max(1, Math.round(len / one)), scale = len / (n * one), out: {f: Field; t0: number; t1: number}[] = [];
  let t = 0;
  for (let i = 0; i < n; i++) for (const f of s.fields) { out.push({f, t0: t, t1: t + f.w * scale}); t += f.w * scale; }
  return out;
}

const OVAL = Array.from({length: 10}, (_, k) => { const a = 2 * Math.PI * k / 10; return [Math.sign(Math.cos(a)) * 0.45 + 0.55 * Math.cos(a), Math.sin(a)] as P2; });
/** One storey: a closed box over `ring` from y0 to y1, `strips[i]` on the side from ring[i] to ring[i + 1] (absent = plain wall). */
export function storey(b: BuildingTools, G: Frame3, ring: P2[], y0: number, y1: number, wall: Col, strips: (Strip | undefined)[], opts: {glassTop?: number} = {}) {
  resetFaces();
  const top = y1 - (opts.glassTop ?? 0.12), later: (() => void)[] = [];
  ring.forEach((p, i) => {
    const F = G.fr(p, ring[(i + 1) % ring.length]), W = face(F, y0, y1, wall), s = strips[i];
    if (!s || F.len < 0.9) return;
    for (const {f, t0, t1} of layStrip(s, F.len)) {
      const t = (t0 + t1) / 2, w = t1 - t0, foot = y0 + (f.foot ?? 0.1);
      if (f.k === 'glass' || f.k === 'door') {
        if (w > 0.45) opening(b, W, t, foot, w - 0.12, top - foot, {depth: 0.13, frame: f.frame ?? 'frame', edge: 0.06, bar: 0.07, cols: f.cols ?? 1, ...(f.back ? {back: f.back} : {}), ...(f.k === 'door' ? {bars: [2.1]} : {})});
      } else later.push(() => {
        slab(b, F.f, t, y0 + 0.03, w - 0.05, y1 - y0 - 0.06, 0.06, f.c ?? 'stone');
        if (f.k !== 'oval') return;
        const h = (top - foot) / 3, r = Math.min(0.42 * h, 0.34 * w);
        for (let k = 0; k < 3; k++) addPolys(b, F.f, [{pts: OVAL.map(([x, y]) => [t + x * r, foot + h * (k + 0.5) + y * r * 0.85, 0.1] as [number, number, number])}], f.back ?? 'pink');
      });
    }
  });
  flushFaces(b);
  for (const f of later) f();
  G.capDown(b, ring, y0, wall); G.capUp(b, ring, y1, wall);
}

/** Floor slab standing proud of the storeys: its top at y, `th` thick. */
export function plate(b: BuildingTools, G: Frame3, ring: P2[], y: number, th: number, c: Col, top: Col = c) { G.prism(b, ring, y - th, y, c, top); G.capDown(b, ring, y - th, c); }

/** Balustrade of glass sheets along a slab edge from p to q (counter-clockwise like the ring), standing on y. */
export function balustrade(b: BuildingTools, G: Frame3, p: P2, q: P2, y: number, h: number, sheet: Col, rail: Col) {
  const F = G.fr(p, q), n = Math.max(1, Math.round(F.len / 2.4)), w = F.len / n;
  for (let i = 0; i < n; i++) slab(b, F.f, (i + 0.5) * w, y + 0.06, w - 0.06, h - 0.1, 0.05, sheet, -0.12);
  slab(b, F.f, F.len / 2, y + h - 0.03, F.len, 0.06, 0.1, rail, -0.15);
}
