import type {BuildingTools} from './cultural-builders';
import {opening, outline, rect, strokeLetters, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './bijlmerparktheater-footprints.json';

/**
 * Bijlmerparktheater, 2009: an oval of corrugated steel in the water of the Nelson Mandelapark, ribbed all round with upright wooden fins. The north end is
 * one storey lower; behind its roof the taller oval curves on with a band of windows. Every opening is placed by its distance along the wall, read
 * from four panoramas of 2024 and 2025 that agree within 0.3 m, the glass over the water from two of 2020 between the trees, which hide its top storey; the low roof and the high one are from the national height scan.
 *
 * Axes: `u` south-east, `v` north-east, y = 0 on the forecourt. `s` runs clockwise round the oval from its south-west end, 117.6 m in all.
 */
const C = {steel: 'concrete', fin: 'ochre', frame: 'bronze', glass: 'glass', letters: 'dark', edge: 'greyBrick', roof: 'slate', foot: 'stone', door: 'copper'} as const satisfies Record<string, Col>;
const HIGH = 12, LOW = 8.15, FROM = 30.6, TO = 84;

/** A smooth curve through the points, eight pieces between each two. */
const smooth = (p: P2[]): P2[] => p.flatMap((b, i) => {
  if (i + 1 === p.length) return [b];
  const a = p[Math.max(0, i - 1)], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
  return Array.from({length: 8}, (_, k): P2 => { const t = k / 8, w = (n: 0 | 1) => b[n] + 0.5 * t * (c[n] - a[n] + t * (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n] + t * (3 * (b[n] - c[n]) + d[n] - a[n]))); return [w(0), w(1)]; });
});

/** Points at equal steps along a line of points; `closed` runs back to the first. */
function resample(pts: P2[], n: number, closed: boolean): P2[] {
  const p = closed ? [...pts, pts[0]] : pts, d = [0]; for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const L = d[d.length - 1], at = (s: number): P2 => { const i = Math.max(1, d.findIndex(q => q >= s - 1e-9)), k = (s - d[i - 1]) / (d[i] - d[i - 1] || 1); return [p[i - 1][0] + k * (p[i][0] - p[i - 1][0]), p[i - 1][1] + k * (p[i][1] - p[i - 1][1])]; };
  return Array.from({length: closed ? n : n + 1}, (_, i) => at(Math.min(L, i * L / n)));
}

export function buildBijlmerparktheater(_w: number, _d: number, tools: BuildingTools) {
  const O = [125883.989, 480819.605] as const, q = 35.17 * Math.PI / 180, {wall, flat} = hallKit(tools, source.anchorRD, [...O], 35.17, C.steel);
  // the register's outline in the oval's own axes, clockwise from its south-west end
  let ring = (source.nativeRing as P2[]).map(([x, z]): P2 => { const dx = x + source.anchorRD[0] - O[0], dy = source.anchorRD[1] - z - O[1]; return [dx * Math.cos(q) - dy * Math.sin(q), dx * Math.sin(q) + dy * Math.cos(q)]; });
  if (ring.reduce((n, p, i) => { const r = ring[(i + 1) % ring.length]; return n + p[0] * r[1] - r[0] * p[1]; }, 0) > 0) ring = ring.reverse();
  const first = ring.reduce((m, p, i) => p[1] < ring[m][1] ? i : m, 0); ring = [...ring.slice(first), ...ring.slice(0, first)];
  const N = 94, LEN = 117.6, pts = resample(ring, N, true), step = LEN / N, on = (s: number, a: number, z: number) => s > a && s < z;
  const pane = (f: Front, h: Hole, transoms: number[] = [], lights = 1) => f.glaze(h, {frame: C.frame, glass: C.glass, lights, transoms, bar: 0.07, rail: true, depth: 0.16});
  const fin = (f: Front, lo: number, hi: number) => f.box(-0.045, 0.045, lo, hi, -0.02, 0.27, C.fin);
  const part = (p: P2, r: P2, lo: number, hi: number, holes: Hole[]) => { const f = wall(r, p); f.face(rect(0, f.len, lo, hi), holes.map(h => outline(h)), 0, C.steel); for (const h of holes) f.rim(outline(h), -0.16, 0, C.frame, true); return f; };

  pts.forEach((p, i) => {
    const r = pts[(i + 1) % N], s = (i + 0.5) * step, low = on(s, FROM, TO), top = low ? LOW : HIGH, W = Math.hypot(r[0] - p[0], r[1] - p[1]), holes: Hole[] = [], add = (y0: number, y1: number, side = 0.11) => { const h = opening(side, W - side, y0, y1); holes.push(h); return h; };
    const cafe = s < 22.4 || s > 114.4, water = on(s, 80, 114.4), sash = on(s, 10.4, 16.1), first = on(s, 20.5, 37.1), upper = on(s, 12.4, 25.1) || s < 9 || s > 113, over = on(s, 100.6, 107), slim = on(s, 69.2, 72.5);
    const g = cafe || water ? add(water ? 0.5 : 0.12, 3.3, 0.09) : null, m = sash || first || over ? add(4.27, sash ? 6.85 : 6.92, 0.09) : slim ? add(4.3, 6.55, 0.4) : null, u = upper ? add(8.75, 10.5, 0.09) : null;
    const f = part(p, r, 0, top, holes); if (g) pane(f, g, [2.5], on(s, 17, 20) ? 2 : 1); if (m) pane(f, m, sash ? [5.6] : []); if (u) pane(f, u);
    // the fins stop at the head of the cafe's glass
    fin(f, cafe ? 3.35 : 0.05, top + 0.12);
    f.box(0, W, 3.36, 3.43, 0, 0.04, C.edge);
    if (on(s, 72, 117)) f.box(0, W, 0, 0.4, 0, 0.06, C.foot);
  });
  // steel doors flush in the wall: a frame and two leaves with a joint between them
  const P = (s: number): P2 => { const k = s / step, i = Math.floor(k), a = pts[i % N], b = pts[(i + 1) % N], t = k - i; return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]; };
  for (const [a, z] of [[22.5, 24.6], [27.6, 30.1], [35.3, 38], [46.3, 48]]) { const f = wall(P(z), P(a)); f.slab(rect(0, f.len, 0.05, 3.25), -0.1, 0.1, C.door, [rect(0.07, f.len / 2 - 0.03, 0.08, 3.17), rect(f.len / 2 + 0.03, f.len - 0.07, 0.08, 3.17)]); f.patch(0.05, f.len - 0.05, 0.06, 3.2, 0.055, C.steel); }

  // ==== The taller oval behind the low roof
  const inner: P2[] = [P(Math.round(FROM / step) * step), [-11.75, 4.6], [-10.2, 9.2], [-7.1, 13], [-2.6, 14.9], [2.6, 14.9], [6.4, 13.6], [9.2, 11], [11.1, 7.9], P(Math.round(TO / step) * step)], M = 28, line = resample(smooth(inner), M, false);
  line.slice(0, M).forEach((p, i) => { const r = line[i + 1], W = Math.hypot(r[0] - p[0], r[1] - p[1]), glass = i < 9 || (i > 18 && i < 24), h = opening(0.09, W - 0.09, 8.75, 10.5), f = part(p, r, LOW - 1.3, HIGH, glass ? [h] : []); if (glass) pane(f, h); if (i) fin(f, LOW - 0.1, HIGH + 0.12); });
  const a = Math.round(FROM / step), z = Math.round(TO / step), crescent = [...pts.slice(a, z + 1), ...line.slice(1, M).reverse()], tall = [...pts.slice(0, a), ...line, ...pts.slice(z + 1)];
  flat([...tall].reverse(), HIGH, 0.1, C.edge, C.roof, [], 0.05); flat([...crescent].reverse(), LOW, 0.1, C.edge, C.roof, Array.from({length: M}, (_, i) => i).filter(i => i < M - 1).concat([crescent.length - 1]), 0.05);

  // ==== Name along the edge of the roof
  const text = 'BIJLMER PARKTHEATER', pitch = (25.6 - 14.6) / text.length;
  [...text].forEach((ch, i) => { if (ch === ' ') return; const s = 25.6 - (i + 0.5) * pitch, f = wall(P(s + pitch / 2), P(s - pitch / 2)); strokeLetters(f, ch, f.len / 2, 11.35, 0.42, 0.78, C.letters, 0.52, 0.1, 0.08); });
  for (let s = 14.8; s < 25.6; s += 1.2) { const f = wall(P(s + 0.6), P(s - 0.6)); f.box(0, f.len, 10.86, 10.92, 0.27, 0.36, C.letters); }
}
