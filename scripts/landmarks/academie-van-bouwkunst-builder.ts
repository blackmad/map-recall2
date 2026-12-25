/**
 * Academie van Bouwkunst, Waterlooplein 211-213 (BAG 0363100012171994): the Huiszittenhuis and the Stadsturfpakhuizen of 1610 round one
 * walled courtyard (Rijksmonument 268), drawn wall by wall from Gemeente Amsterdam panoramas (CC BY 4.0) of 2025-06-19:
 *
 *   turf warehouses   three gables on Waterlooplein and three on the Turfsteeg side, white block arches, red shutters; a plain eaves wall
 *                     with deep windows and oculi along the Turfsteeg, one with small lights and dormers on the courtyard
 *   Huiszittenhuis    three bays, the middle one under a pediment, a double stair, tall sashes, one clean hipped slate roof with dormers
 *   courtyard         garden wall with a tiled roof along Mr. Visserplein, a gallery behind it
 *   annex             low two-storey house with black shutters and a tiled roof at the south-east corner
 *
 * Corners are the BAG ring and roof heights the 3DBAG LoD2.2 ridges (academie-van-bouwkunst-footprints.json, CC BY 4.0). Frame: x east,
 * z south, y up from the 3DBAG ground, origin = vertex average of the BAG outer ring. A Front runs from the viewer's left (t) with `o` out.
 */
import type {BuildingTools} from './cultural-builders';
import {Front as KitFront, outline, rect, roof, round, type Col, type Glazing, type Hole, type P2} from './masonry-front-kit';
import plan from './academie-van-bouwkunst-footprints.json';

type P3 = [number, number, number];
/** A Front whose solids are closed at the back where that back stands clear of the wall face, and whose square windows are one sheet. */
class Front extends KitFront {
  override box(t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: Col) {
    super.box(t0, t1, y0, y1, o0, o1, c);
    const back = (a: number, e: number) => this.quad([e, y0, o0], [a, y0, o0], [a, y1, o0], [e, y1, o0], c);
    if (o0 < 0) back(t0, t1);
    else if (o0 === 0) { if (t0 < -0.001) back(t0, Math.min(t1, 0)); if (t1 > this.len + 0.001) back(Math.max(t0, this.len), t1); }
  }
  override slab(ring: P2[], o0: number, o1: number, c: Col, holes: P2[][] = []) {
    super.slab(ring, o0, o1, c, holes);
    if (o0 < 0 && !holes.length) for (let i = 1; i + 1 < ring.length; i++) { const [p, q, r] = [ring[0], ring[i], ring[i + 1]]; this.tris([[p[0], p[1], o0], [r[0], r[1], o0], [q[0], q[1], o0]], c); }
  }
  /** Square lights: panes and bars lie edge to edge in one plane. Arched lights are drawn by the kit. */
  override glaze(h: Hole, g: Glazing = {}, o = 0) {
    if (h.rise) { super.glaze(h, g, o); return; }
    const {frame = 'dark', glass = 'glass', depth = 0.24, lights = 2, transoms = [], bar = 0.07} = g, z = o - depth, a = h.t - h.w / 2, e = h.t + h.w / 2, k = bar / 2;
    const xs: P2[] = Array.from({length: lights}, (_, i) => [a + h.w * i / lights + (i ? k : bar), a + h.w * (i + 1) / lights - (i < lights - 1 ? k : bar)] as P2);
    const cuts = transoms.filter(y => y > h.y0 + 2 * bar && y < h.y1 - 2 * bar).sort((p, q) => p - q), lo = h.y0 + bar, hi = h.y1 - bar;
    const ys: P2[] = Array.from({length: cuts.length + 1}, (_, i) => [i ? cuts[i - 1] + k : lo, i < cuts.length ? cuts[i] - k : hi] as P2).filter(([p, q]) => q > p);
    this.patch(a, e, h.y0, lo, z, frame); this.patch(a, e, hi, h.y1, z, frame);
    for (let i = 0; i <= lights; i++) this.patch(i ? xs[i - 1][1] : a, i < lights ? xs[i][0] : e, lo, hi, z, frame);
    for (const [p, q] of xs) {
      ys.forEach(([m, n], i) => { this.patch(p, q, m, n, z, glass); if (i) this.patch(p, q, ys[i - 1][1], m, z, frame); });
    }
  }
}
type Kind = 'wide' | 'round' | 'flat';
const ring = plan.ring as P2[];
const O = ring[0], NC = ring[1], A = ring[6], B = ring[7], C = ring[8], D = ring[9];
/** Where the back of the Huiszittenhuis meets the warehouses. */
const E: P2 = [-10.75, 2.02];
const len = (p: P2, q: P2) => Math.hypot(q[0] - p[0], q[1] - p[1]);
const mix = (p: P2, q: P2, k: number): P2 => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
const lift = (p: P2, y: number): P3 => [p[0], y, p[1]];
const circle = (t: number, y: number, r: number, n = 14): P2[] => Array.from({length: n}, (_, k) => [t + r * Math.cos(2 * Math.PI * k / n), y + r * Math.sin(2 * Math.PI * k / n)] as P2);

/** Heights across the three warehouse gables, in the front's own metres. */
const FW = len(A, B), EAVE = 9.2;
const PROFILE: P2[] = [[0, EAVE], [3.3, 14.4], [6.6, EAVE], [10.5, 15.3], [15.15, 15.3], [19.05, EAVE], [22.38, 14.4], [FW, EAVE]];

export function buildAcademieVanBouwkunst(_w: number, _d: number, b: BuildingTools) {
  // ------------------------------------------------------------------------------------------------ windows
  /** White sash in its hole: frame, posts and bars, a sill under it. */
  const sash = (F: Front, h: Hole, lights: number, transoms: number[], sill = true, depth = 0.2, bar = 0.07) => {
    F.glaze(h, {frame: 'white', depth, lights, transoms, bar});
    if (sill) F.box(h.t - h.w / 2 - 0.12, h.t + h.w / 2 + 0.12, h.y0 - 0.12, h.y0, 0, 0.12, 'concrete');
  };
  const spread = (h: Hole, n: number) => Array.from({length: n - 1}, (_, k) => h.y0 + (h.y1 - h.y0) * (k + 1) / n);
  /** White blocks over a flat head, brick showing between them, and one at each jamb. */
  const blocks = (F: Front, h: Hole) => {
    const w = h.w / 2 + 0.24;
    for (const [t, dt] of [[-w + 0.1, -0.1], [0, 0], [w - 0.1, 0.1]] as P2[]) F.slab([[h.t + t - 0.1, h.y1 + 0.03], [h.t + t + 0.1, h.y1 + 0.03], [h.t + t + dt + 0.14, h.y1 + 0.42], [h.t + t + dt - 0.14, h.y1 + 0.42]], 0, 0.07, 'stone');
  };
  /** Shoulder stones and keystone of an arched head. */
  const arch = (F: Front, h: Hole) => {
    const s = h.y1 - (h.rise ?? 0); F.hood(h, 'brick', 0.24, 0.05);
    for (const q of [-1, 1]) F.box(h.t + q * (h.w / 2 + 0.17) - 0.15, h.t + q * (h.w / 2 + 0.17) + 0.15, s - 0.1, s + 0.12, 0, 0.09, 'stone');
    F.keystone(h, 'stone', 0.24, -0.02, 0.34, 0.11);
  };

  // ------------------------------------------------------------------------------------------------ warehouses
  const gables = (F: Front, rear: boolean) => {
    const k = F.len / FW, T = (u: number) => u * k, prof = PROFILE.map(([u, y]) => [T(u), y] as P2);
    const holes: Hole[] = [], late: (() => void)[] = [];
    const cut = (h: Hole, then: (h: Hole) => void) => { holes.push(h); late.push(() => then(h)); };
    const shut = (h: Hole, w = 0.46) => { for (const s of [-1, 1]) { const m = h.t + s * (h.w / 2 + 0.04 + w / 2), y1 = h.y1 - (h.rise ?? 0) * 0.5; F.box(m - w / 2, m + w / 2, h.y0, y1, 0.02, 0.14, 'red'); for (const y of [h.y0 + 0.28, y1 - 0.34]) F.box(m - w / 2 + 0.05, m + w / 2 - 0.05, y, y + 0.06, 0.14, 0.17, 'bronze'); } };
    /** Plain narrow shutters beside the small lights of the double gable (panorama 2025-06-19 00258). */
    const leaf = (h: Hole, sides: number[], w: number) => { for (const s of sides) { const m = h.t + s * (h.w / 2 + 0.05 + w / 2); F.box(m - w / 2, m + w / 2, h.y0, h.y1 - 0.42, 0.02, 0.12, 'red'); } };
    const light = (u: number, y: number, h: number, kind: Kind) => {
      if (kind === 'wide') cut({t: T(u), w: !rear && u === 15.07 && y === 6.98 ? 1.29 : 1.1 /* one renewed window is wider: panorama 00258 */, y0: y - 0.05, y1: y + h, rise: 0.34}, q => { sash(F, q, 1, [y + 0.42]); arch(F, q); shut(q, (u < 4 || u > 22) && y < 9 ? 0.72 : 0.46); });
      else if (kind === 'round') cut(round(T(u), 0.74, y, y + h), q => { sash(F, q, 2, spread(q, 4)); arch(F, q); if (!rear) leaf(q, u < 6.6 || u > 19.05 ? [] : [-1, 1], 0.3); });
      else cut({t: T(u), w: 0.68, y0: y, y1: y + h}, q => { sash(F, q, 2, spread(q, 4)); blocks(F, q); if (!rear && y > 6) leaf(q, [u < 10 || (u > 13 && u < 15) ? -1 : 1], 0.28); });
    };
    // storeys one and two across the whole front, then the gables
    const axes: [number, Kind][] = [[1.25, 'round'], [3.3, 'wide'], [5.35, 'round'], [7.85, 'round'], [9.27, 'flat'], [10.77, 'wide'], [12.25, 'flat'], [13.6, 'flat'], [15.07, 'wide'], [16.55, 'flat'], [18.05, 'round'], [20.35, 'round'], [22.4, 'wide'], [24.45, 'round']];
    for (const [y, h] of [[4.42, 1.8], [6.98, 1.7]]) for (const [u, kind] of axes) light(u, y, h, kind);
    for (const [u, kind] of [[3.3, 'wide'], [22.4, 'wide'], [9.27, 'flat'], [10.77, 'wide'], [12.25, 'flat'], [13.6, 'flat'], [15.07, 'wide'], [16.55, 'flat']] as [number, Kind][]) light(u, 9.42, 1.5, kind);
    for (const u of [10.77, 15.07]) light(u, 11.65, 1.4, 'wide');
    for (const u of [3.3, 22.4]) cut(round(T(u), 0.62, 11.75, 12.6), q => { sash(F, q, 1, []); arch(F, q); });
    // ground storey: block-arched doors under a dark oval, small arched lights beside them
    const doors = rear ? [10.25, 15.4] : [3.3, 10.25, 15.4, 22.4];
    for (const u of doors) cut(round(T(u), 2.0, 0.04, 3.0), q => {
      F.face(outline(q), [], -0.3, 'glass');
      F.box(q.t - 1, q.t + 1, 1.98, 2.1, -0.3, -0.22, 'dark'); for (const s of [-1, 1]) { F.box(q.t + s * 0.95 - 0.05, q.t + s * 0.95 + 0.05, 0, 2, -0.3, -0.22, 'dark'); F.box(q.t + s * 0.33 - 0.03, q.t + s * 0.33 + 0.03, 0, 2, -0.3, -0.22, 'dark'); }
      for (const g of [0.25, 0.5, 0.75]) { const c = Math.cos(Math.PI * g), s = Math.sin(Math.PI * g); F.slab([[q.t + c * 0.2 - s * 0.03, 2.1 + s * 0.12], [q.t + c * 0.2 + s * 0.03, 2.1 + s * 0.12], [q.t + c * 0.92 + s * 0.03, 2.02 + s * 0.92], [q.t + c * 0.92 - s * 0.03, 2.02 + s * 0.92]], -0.3, -0.21, 'dark'); }
      F.surround(q, 'stone', 0.36, 0.09); F.voussoirs(q, 'stone', 5, 0, 0.52, 0.13);
      for (const s of [-1, 1]) for (const y of [0.35, 1.15]) F.box(q.t + s * 1.28 - 0.3, q.t + s * 1.28 + 0.3, y, y + 0.42, 0, 0.13, 'stone');
      F.face(circle(q.t, 3.74, 1).map(([t, y]) => [q.t + (t - q.t) * 0.46, 3.74 + (y - 3.74) * 0.27] as P2), [], 0.05, 'bronze');
      for (const s of [-1, 1]) F.slab(s < 0 ? [[q.t - 0.8, 3.58], [q.t - 0.44, 3.68], [q.t - 0.44, 3.82], [q.t - 0.8, 3.94]] : [[q.t + 0.44, 3.68], [q.t + 0.8, 3.58], [q.t + 0.8, 3.94], [q.t + 0.44, 3.82]], 0, 0.08, 'stone');
    });
    for (const u of rear ? [1.3, 3.3, 5.3, 20.4, 22.4, 24.4] : [1.3, 5.3, 20.4, 24.4]) cut(round(T(u), 0.86, 1.75, 3.6), q => { sash(F, q, 2, spread(q, 4)); arch(F, q); });
    for (const u of [7.75, 17.95]) cut(round(T(u), 0.86, 1.6, 3.55), q => { sash(F, q, 1, [2.4, 3.0]); F.surround(q, 'stone', 0.22, 0.07); });
    F.wall([[0, 0], [F.len, 0], ...[...prof].reverse()], holes, 'brick', 0, 0.3);
    for (const f of late) f();
    // white bands between the lights
    const band = (y: number, t0: number, t1: number, th = 0.16) => { let t = t0; for (const h of holes.filter(h => h.y0 - 0.02 < y + th && h.y1 + 0.02 > y).sort((p, q) => p.t - q.t)) { const e = h.t - h.w / 2 - 0.34; if (e - t > 0.2) F.band(t, e, y, y + th, 0.05, 'stone'); t = Math.max(t, h.t + h.w / 2 + 0.34); } if (t1 - t > 0.2) F.band(t, t1, y, y + th, 0.05, 'stone'); };
    band(4.12, 0, F.len); band(6.72, 0, F.len); band(9.12, 0, F.len); band(5.45, 0, F.len, 0.13); band(7.95, 0, F.len, 0.13);
    for (const [a, e] of [[1.95, 4.65], [8.5, 17.15], [21.05, 23.75]]) band(11.32, T(a), T(e), 0.14);
    band(13.32, T(10.0), T(15.65), 0.13);
    // blind relieving arches in the gables
    for (const [u, y] of [[1.55, 9.75], [5.05, 9.75], [20.65, 9.75], [24.15, 9.75], [8.85, 11.75], [12.82, 12.1], [16.8, 11.75], [11.7, 13.85], [13.95, 13.85]] as P2[]) F.hood(round(T(u), 0.62, y, y + 0.5), 'greyBrick', 0.17, 0.06);
    // copings, shoulders, finials
    for (let i = 0; i + 1 < prof.length; i++) {
      const [p, q] = [prof[i], prof[i + 1]]; if (p[1] === q[1]) continue;
      F.slab([p, q, [q[0], q[1] + 0.3], [p[0], p[1] + 0.3]], -0.32, 0.14, 'stone');
    }
    for (const u of [0.3, 6.6, 19.05, FW - 0.3]) { F.box(T(u) - 0.36, T(u) + 0.36, EAVE - 0.3, EAVE + 0.32, -0.3, 0.2, 'stone'); F.box(T(u) - 0.17, T(u) + 0.17, EAVE - 0.68, EAVE - 0.3, 0.02, 0.3, 'concrete'); F.box(T(u) - 0.06, T(u) + 0.06, 0, EAVE - 0.68, 0.08, 0.2, 'concrete'); }
    for (const u of [3.3, 22.38]) { const t = T(u); F.box(t - 0.36, t + 0.36, 14.0, 15.0, -0.4, 0.22, 'stone'); F.box(t - 0.5, t + 0.5, 15.0, 15.16, -0.5, 0.34, 'stone'); F.box(t - 0.3, t + 0.3, 15.16, 15.32, -0.34, 0.2, 'stone'); F.slab(circle(t, 15.55, 0.27, 10), -0.3, 0.16, 'stone'); F.box(t - 0.08, t + 0.08, 13.75, 13.95, 0, 0.75, 'stone'); }
    { const a = T(10.35), e = T(15.3), n = 13; F.box(a - 0.15, e + 0.15, 15.3, 15.48, -0.3, 0.2, 'stone'); F.box(a, e, 16.05, 16.2, -0.16, 0.12, 'stone'); for (let i = 0; i < n; i++) { const t = a + 0.35 + (e - a - 0.7) * i / (n - 1); F.box(t - 0.08, t + 0.08, 15.48, 16.05, -0.08, 0.06, 'stone'); } for (const t of [a, e]) { F.box(t - 0.17, t + 0.17, 15.48, 16.35, -0.2, 0.16, 'stone'); F.slab(circle(t, 16.52, 0.2, 8), -0.16, 0.14, 'stone'); } }
    for (const u of [10.77, 15.07]) F.box(T(u) - 0.08, T(u) + 0.08, 14.3, 14.5, 0, 0.75, 'stone');
  };
  gables(new Front(b, A, B), false);
  gables(new Front(b, C, D), true);
  // roof slopes from the front gables to the rear ones, dark tiles on the outside and red between
  for (let i = 0; i + 1 < PROFILE.length; i++) {
    const [u0, y0] = PROFILE[i], [u1, y1] = PROFILE[i + 1], f = (u: number) => mix(A, B, u / FW), r = (u: number) => mix(D, C, u / FW);
    roof(b, [lift(f(u0), y0), lift(f(u1), y1), lift(r(u1), y1), lift(r(u0), y0)], i === 0 || i === PROFILE.length - 2 ? 'copper' : i === 3 ? 'pink' : 'ochre');
  }
  /** White dormer: arched or square front, slate cheeks running back into the slope. */
  const dormer = (F: Front, t: number, o: number, y: number, w: number, h: number, back: number, crest = false) => {
    const q = round(t, w * 0.62, y + 0.3, y + h - 0.22), s = round(t, w, y, y + h);
    F.wall(outline(s), [q], 'stone', o, 0.12); F.rim(outline(s), o - back, o, 'slate'); F.surround(s, 'stone', 0.1, 0.07, o);
    F.glaze(q, {frame: 'white', depth: 0.12, lights: 3, transoms: [q.y0 + (q.y1 - q.y0) * 0.36, q.y0 + (q.y1 - q.y0) * 0.68], bar: 0.05}, o);
    F.box(t - w / 2 - 0.12, t + w / 2 + 0.12, y - 0.08, y + 0.08, o - 0.05, o + 0.12, 'stone');
    if (crest) { const c: P2[] = [[t - w / 2 - 0.22, y + h - w / 2], [t + w / 2 + 0.22, y + h - w / 2]]; for (const [cx] of c) F.box(cx - 0.12, cx + 0.12, y, y + h - w / 2, o - 0.1, o + 0.08, 'stone'); F.box(t - w / 2 - 0.34, t + w / 2 + 0.34, y + h - w / 2, y + h - w / 2 + 0.14, o - 0.1, o + 0.16, 'stone'); }
  };
  { // Turfsteeg: deep windows in splayed white reveals, some closed with white boards, oculi near both ends
    const F = new Front(b, B, C), L = F.len, R = (d: number) => L - d, open: Hole[] = [], boards: Hole[] = [], blind: Hole[] = [];
    for (const d of [8.4, 15.2, 19.3, 23.1, 26.8]) { open.push({t: R(d), w: 1.15, y0: 7.15, y1: 8.6}, {t: R(d), w: 1.15, y0: 4.55, y1: 6.35}); (d === 8.4 || d === 15.2 || d === 26.8 ? open : boards).push({t: R(d), w: 1.15, y0: 1.5, y1: 3.45}); }
    for (const d of [11.8, 29.3]) blind.push(round(R(d), 1.5, 2.9, 5.6));
    const eyes = [4.6, 31.4].flatMap(d => [4.95, 7.7].map(y => [R(d), y] as P2)), all = [...open, ...boards, ...blind];
    F.face(rect(0, L, 0, EAVE), [...all.map(h => outline(h)), ...eyes.map(([t, y]) => circle(t, y, 0.36))], 0, 'brick');
    for (const h of all) { F.rim(outline(h), -0.42, 0, blind.includes(h) ? 'brick' : 'stone', true); if (!blind.includes(h)) { F.slab([[h.t - h.w / 2, h.y1], [h.t + h.w / 2, h.y1], [h.t + h.w / 2 + 0.14, h.y1 + 0.34], [h.t - h.w / 2 - 0.14, h.y1 + 0.34]], 0, 0.05, 'greyBrick'); F.box(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, h.y0 - 0.12, h.y0, 0, 0.1, 'greyBrick'); } }
    for (const h of open) { F.glaze(h, {frame: 'white', depth: 0.42, lights: 2, transoms: spread(h, 3)}); if (h.y0 < 2) for (let i = 0; i < 6; i++) { const t = h.t - 0.5 + 0.2 * i; F.patch(t - 0.015, t + 0.015, h.y0, h.y1, -0.08, 'bronze'); } }
    for (const h of boards) F.blind(h, 'stone', 0.14);
    for (const h of blind) { F.blind(h, 'brick', 0.14); F.hood(h, 'greyBrick', 0.24, 0.05); F.box(h.t - 0.85, h.t + 0.85, 2.75, 2.9, 0, 0.12, 'greyBrick'); }
    for (const [t, y] of eyes) { F.rim(circle(t, y, 0.36), -0.2, 0, 'stone', true); F.face(circle(t, y, 0.36), [], -0.2, 'glass'); F.patch(t - 0.03, t + 0.03, y - 0.33, y + 0.33, -0.14, 'white'); F.slab(circle(t, y, 0.56), 0, 0.07, 'stone', [circle(t, y, 0.36)]); }
    F.box(0, L, EAVE - 0.22, EAVE + 0.04, 0, 0.26, 'stone');
    for (const d of [8.4]) dormer(F, R(d), -0.4, 9.8, 1.9, 2.15, 1.9);
    for (const d of [13.4, 18.6]) { const q = (s: number, o: number, up: number): P3 => { const [x, z] = F.at(R(d) + s, -o); return [x, EAVE + o * 5.2 / 3.35 + up, z]; }; for (const [w, a, e, up, c] of [[0.5, 1.0, 1.65, 0.07, 'stone'], [0.38, 1.08, 1.57, 0.13, 'bronze']] as const) roof(b, [q(-w, a, up), q(w, a, up), q(w, e, up), q(-w, e, up)], c); }
  }
  { // courtyard side: seen over the garden wall
    const F = new Front(b, D, A), L = F.len, R = (d: number) => L - d, wins = [16.5, 20.7, 24.9, 29.1, 33.3, 37.5].map(d => ({t: R(d), w: 0.8, y0: 6.75, y1: 7.9} as Hole)), hatches = [18.6, 22.8, 27, 31.2, 35.4].map(d => ({t: R(d), w: 1.6, y0: 4.75, y1: 5.7} as Hole));
    F.wall(rect(0, L, 0, EAVE), [...wins, ...hatches], 'brick', 0, 0.22);
    for (const h of wins) { sash(F, h, 2, [h.y0 + 0.6], false); blocks(F, h); F.box(h.t - 0.5, h.t + 0.5, h.y0 - 0.14, h.y0, 0, 0.1, 'stone'); }
    for (const h of hatches) { F.glaze(h, {frame: 'white', depth: 0.2, lights: 3}); F.box(h.t - 0.95, h.t + 0.95, h.y1, h.y1 + 0.16, 0, 0.08, 'stone'); }
    F.box(0, R(14.6), EAVE - 0.26, EAVE + 0.04, 0, 0.28, 'stone');
    for (const d of [17.2, 23, 28.9, 34.7]) dormer(F, R(d), -0.5, 9.95, 1.45, 1.7, 1.6);
  }

  // ------------------------------------------------------------------------------------------------ Huiszittenhuis
  const TOP = 10.55, BR = 'greyBrick';
  /** White cornice in three steps. */
  const cornice = (F: Front, t0: number, t1: number, o = 0) => F.run([[o, 9.75], [o + 0.1, 9.75], [o + 0.12, 10.0], [o + 0.3, 10.08], [o + 0.34, 10.3], [o + 0.52, 10.38], [o + 0.55, TOP], [o, TOP + 0.02]], t0, t1, 'stone');
  /** Tall window: white frame standing round it, brick lintel. */
  const tall = (F: Front, h: Hole, lights: number, transoms: number[], o = 0) => { F.surround(h, 'stone', 0.17, 0.07, o); F.glaze(h, {frame: 'white', depth: 0.16, lights, transoms, bar: 0.06}, o); F.box(h.t - h.w / 2 - 0.2, h.t + h.w / 2 + 0.2, h.y0 - 0.14, h.y0, o, o + 0.14, 'concrete'); };
  const mould = (F: Front, h: Hole, o = 0) => F.run([[o, h.y1 + 0.14], [o + 0.1, h.y1 + 0.14], [o + 0.22, h.y1 + 0.34], [o + 0.24, h.y1 + 0.44], [o, h.y1 + 0.46]], h.t - h.w / 2 - 0.28, h.t + h.w / 2 + 0.28, 'stone');
  const pediment = (F: Front, t0: number, t1: number, o: number, relief: boolean) => {
    const m = (t0 + t1) / 2, y0 = TOP, y1 = 12.45;
    F.face([[t0, y0], [t1, y0], [m, y1]], relief ? [] : [circle(m, 11.22, 0.42)], o, BR);
    for (const s of [-1, 1]) { const e = s < 0 ? t0 - 0.35 : t1 + 0.35, line: P2[] = s < 0 ? [[e, y0 + 0.02], [m, y1 + 0.02], [m, y1 + 0.42], [e, y0 + 0.3]] : [[m, y1 + 0.02], [e, y0 + 0.02], [e, y0 + 0.3], [m, y1 + 0.42]]; F.slab(line, o - 0.2, o + 0.5, 'stone'); }
    if (relief) { F.slab(circle(m, 11.25, 0.5, 12), o, o + 0.12, 'stone'); for (const s of [-1, 1]) F.slab(s < 0 ? [[m - 1.9, 10.75], [m - 0.55, 10.75], [m - 0.55, 11.5]] : [[m + 0.55, 10.75], [m + 1.9, 10.75], [m + 0.55, 11.5]], o, o + 0.09, 'stone'); }
    else { F.rim(circle(m, 11.22, 0.42), o - 0.14, o, 'stone', true); F.face(circle(m, 11.22, 0.42), [], o - 0.14, 'glass'); F.slab(circle(m, 11.22, 0.56), o, o + 0.07, 'stone', [circle(m, 11.22, 0.42)]); F.patch(m - 0.03, m + 0.03, 10.83, 11.61, o - 0.08, 'white'); F.patch(m - 0.4, m + 0.4, 11.19, 11.25, o - 0.08, 'white'); }
    // its little roof runs back to the big one, closed behind and below
    for (const s of [-1, 1]) { const e = s < 0 ? t0 - 0.35 : t1 + 0.35; const [p, q, r] = [F.at(e, o - 0.1), F.at(m, o - 0.1), F.at(m, -1.5)]; roof(b, [lift(p, y0 + 0.12), lift(q, y1 + 0.24), lift(r, y1 + 0.24)], 'slate'); }
    { const e0 = t0 - 0.35, e1 = t1 + 0.35, z = o - 0.1, y = y0 + 0.12, top = y1 + 0.24; F.tris([[e1, y, z], [e0, y, z], [m, top, z]], 'slate'); for (const e of [e0, e1]) F.tris(e < m ? [[e, y, z], [m, top, z], [m, top, -1.5]] : [[m, top, z], [e, y, z], [m, top, -1.5]], 'slate'); }
  };
  {
    const F = new Front(b, NC, A), L = F.len, R0 = 7.76, R1 = 14.71, RO = 0.25, W = 1.6;
    const side = [1.5, 3.95, 6.4, 16.05, 18.45, 20.85], bel = side.map(t => ({t, w: W, y0: 3.25, y1: 6.0} as Hole)), up = side.map(t => ({t, w: W, y0: 7.55, y1: 9.2} as Hole));
    const cellar = side.map((t, i) => i === 1 || i === 4 ? {t, w: 1.3, y0: 0.45, y1: 1.95, rise: 0.4} as Hole : {t, w: W, y0: 0.45, y1: 1.8} as Hole);
    const part = (t0: number, t1: number) => { const s = (h: Hole) => h.t > t0 && h.t < t1; F.wall(rect(t0, t1, 0, TOP), [...bel, ...up, ...cellar].filter(s), BR, 0, 0.18); };
    part(0, R0); part(R1, L);
    for (const h of bel) { tall(F, h, 3, [h.y0 + 0.5, h.y0 + 1.0, h.y0 + 1.53, h.y0 + 1.64, h.y0 + 2.2]); mould(F, h); }
    for (const h of up) { tall(F, h, 3, [h.y0 + 0.42, h.y0 + 0.86, h.y0 + 1.1, h.y0 + 1.2]); }
    for (const h of cellar) { F.surround(h, 'stone', 0.12, 0.06); F.glaze(h, {frame: 'white', depth: 0.18, lights: 2}); for (let i = 0; i < 6; i++) { const t = h.t - h.w / 2 + h.w * (i + 0.5) / 6; F.patch(t - 0.02, t + 0.02, h.y0, h.y1 - 0.1, -0.06, 'bronze'); } }
    // the middle bay stands a hand forward
    const m = (R0 + R1) / 2, narrow = [8.95, 13.52].map(t => ({t, w: 0.8, y0: 3.25, y1: 6.0} as Hole)), nu = [8.95, 13.52].map(t => ({t, w: 0.8, y0: 7.55, y1: 9.2} as Hole)), mid: Hole = {t: m, w: W, y0: 7.55, y1: 9.2}, over: Hole = {t: m, w: 1.6, y0: 4.85, y1: 6.0}, door: Hole = {t: m, w: 1.25, y0: 2.1, y1: 4.4};
    F.wall(rect(R0, R1, 0, TOP), [...narrow, ...nu, mid, over, door], BR, RO, 0.18);
    F.rim(rect(R0, R1, 0, TOP), 0, RO, BR, false, (p, q) => p[1] === q[1]);
    for (const h of narrow) { tall(F, h, 1, [h.y0 + 1.53, h.y0 + 1.64], RO); mould(F, h, RO); }
    for (const h of nu) tall(F, h, 2, [h.y0 + 0.42, h.y0 + 0.86, h.y0 + 1.1, h.y0 + 1.2], RO);
    tall(F, mid, 3, [mid.y0 + 0.42, mid.y0 + 0.86, mid.y0 + 1.1, mid.y0 + 1.2], RO);
    tall(F, over, 3, [over.y0 + 0.58], RO); mould(F, over, RO);
    F.surround(door, 'stone', 0.24, 0.1, RO); F.run([[RO, 4.42], [RO + 0.14, 4.42], [RO + 0.32, 4.54], [RO + 0.34, 4.62], [RO, 4.63]], m - 1.05, m + 1.05, 'stone');
    F.patch(m - 0.625, m + 0.625, 2.1, 4.4, RO - 0.16, 'bronze'); for (const s of [-1, 1]) for (const [y0, y1] of [[2.3, 3.1], [3.25, 4.2]]) F.box(m + s * 0.31 - 0.21, m + s * 0.31 + 0.21, y0, y1, RO - 0.16, RO - 0.11, 'dark');
    cornice(F, -0.45, R0); cornice(F, R1, L); cornice(F, R0 - 0.02, R1 + 0.02, RO); pediment(F, R0, R1, RO, false);
    // gilt name: thin capitals
    const text = 'ACADEMIE VAN BOUWKUNST', adv = 5.9 / text.length; [...text].forEach((ch, i) => capital(F, ch, m + (i - (text.length - 1) / 2) * adv, 6.7, 0.36, RO + 0.05));
    // double stair: landing, two flights, curved grey stone cheeks, iron rails
    const steps = 10, run = 0.27, half = 1.25, o0 = RO, o1 = 1.75, S = 'concrete';
    F.box(m - half, m + half, 0, 2.02, o0, o1, S); F.box(m - half - 0.1, m + half + 0.1, 2.02, 2.12, o0, o1 + 0.1, 'stone');
    for (const s of [-1, 1]) {
      for (let k = 0; k < steps; k++) { const x0 = m + s * (half + k * run), x1 = x0 + s * run; F.box(Math.min(x0, x1), Math.max(x0, x1), 0, 2.02 - (k + 0.5) * 0.2, o0, o1 - 0.16, S); }
      const curve: P2[] = [[half, 2.02], [half + 0.5, 1.95], [half + 0.95, 1.62], [half + 1.35, 1.12], [half + 1.8, 0.75], [half + 2.35, 0.6], [half + 2.75, 0.42], [half + 2.85, 0]], cheek = [[half, 0] as P2, ...[...curve].reverse()];
      const pts = cheek.map(([t, y]) => [m + s * t, y] as P2); F.slab(s > 0 ? pts : pts.reverse(), o1 - 0.16, o1, S);
      const cap = curve.slice(0, -1); for (let i = 1; i < cap.length; i++) { const [p, q] = [cap[i - 1], cap[i]], z: P2[] = [[m + s * p[0], p[1]], [m + s * q[0], q[1]], [m + s * q[0], q[1] + 0.1], [m + s * p[0], p[1] + 0.1]]; F.slab(s > 0 ? z : z.reverse(), o1 - 0.2, o1 + 0.06, 'stone'); const r: P2[] = z.map(([t, y], n) => [t, y + (n < 2 ? 0.9 : 0.86)] as P2); F.slab(s > 0 ? r : r.reverse(), o1 - 0.1, o1 - 0.04, 'bronze'); if (i % 2) F.box(m + s * q[0] - 0.03, m + s * q[0] + 0.03, q[1], q[1] + 0.93, o1 - 0.1, o1 - 0.04, 'bronze'); }
      F.box(m + s * half - 0.05, m + s * half + 0.05, 2.1, 3.15, o1 - 0.12, o1 - 0.02, 'bronze');
    }
    F.box(m - half, m + half, 3.0, 3.07, o1 - 0.1, o1 - 0.04, 'bronze'); for (const d of [-0.6, 0, 0.6]) F.box(m + d - 0.025, m + d + 0.025, 2.1, 3.0, o1 - 0.1, o1 - 0.04, 'bronze');
    F.box(m - 0.5, m + 0.5, 0, 1.72, o1, o1 + 0.05, 'bronze'); F.surround({t: m, w: 1.0, y0: 0, y1: 1.72}, 'stone', 0.12, 0.08, o1);
    for (const t of [3.95, 18.45]) dormer(F, t, -0.75, 11.4, 1.6, 2.25, 1.75, true);
  }
  { // north-east end: two barred windows, the carved stone, a little arched light, the glazed strip at the corner
    const F = new Front(b, O, NC), L = F.len, wins = [3.55, 9.75].map(t => ({t, w: 1.35, y0: 7.0, y1: 9.0} as Hole)), small = round(5.95, 0.66, 2.55, 3.85), strip: Hole = {t: L - 2.75, w: 4.5, y0: 0.25, y1: 1.8};
    F.wall(rect(0, L, 0, TOP), [...wins, small, strip], BR, 0, 0.18);
    for (const h of wins) { tall(F, h, 3, spread(h, 4)); F.splayed(h, 'ochre', 0.3, 0.07, 0.0, 0.3); }
    F.glaze(small, {frame: 'white', depth: 0.18, lights: 2, transoms: [3.1]}); F.surround(small, 'stone', 0.12, 0.06); F.box(5.45, 6.45, 2.42, 2.55, 0, 0.14, 'concrete');
    F.glaze(strip, {frame: 'white', depth: 0.14, lights: 5, bar: 0.12}); F.box(strip.t - 2.4, strip.t + 2.4, 1.8, 2.05, 0, 0.12, 'stone'); F.box(strip.t - 2.4, strip.t + 2.4, 0.1, 0.25, 0, 0.12, 'concrete');
    for (let i = 0; i < 5; i++) { const t = strip.t - 2.25 + 4.5 * (i + 0.5) / 5; F.patch(t - 0.32, t + 0.32, 1.0, 1.06, -0.06, 'white'); }
    F.box(1.9, 3.5, 3.25, 4.6, 0, 0.09, 'stone'); F.box(1.8, 3.6, 4.6, 4.74, 0, 0.18, 'stone'); F.box(1.85, 3.55, 3.12, 3.25, 0, 0.16, 'stone'); F.box(2.15, 3.25, 3.4, 4.0, 0.09, 0.15, 'concrete'); for (const t of [2.2, 2.7, 3.2]) F.slab(circle(t, 4.28, 0.17, 8), 0.09, 0.17, 'concrete');
    cornice(F, -0.45, L + 0.45); F.box(0.12, 0.24, 0, 9.7, 0.04, 0.16, 'bronze');
    for (const t of [3.8, 9.4]) dormer(F, t, -0.75, 11.4, 1.5, 2.25, 1.75, true);
  }
  { // courtyard front, the same order: three wide axes, a pediment bay, three wide axes
    const F = new Front(b, E, O), L = F.len, R0 = 7.3, R1 = 14.4, m = (R0 + R1) / 2, RO = 0.25, side = [1.5, 3.75, 6.0, L - 6.0, L - 3.75, L - 1.5];
    const rows: P2[] = [[4.75, 6.3], [7.55, 9.2]], wide = side.flatMap(t => rows.map(([y0, y1]) => ({t, w: 1.5, y0, y1} as Hole)));
    for (const [t0, t1] of [[0, R0], [R1, L]]) F.wall(rect(t0, t1, 0, TOP), wide.filter(h => h.t > t0 && h.t < t1), BR, 0, 0.18);
    for (const h of wide) tall(F, h, 3, [h.y0 + 0.5, h.y0 + 1.0]);
    const five = [-2.7, -1.35, 0, 1.35, 2.7].flatMap(d => rows.map(([y0, y1]) => ({t: m + d, w: 0.78, y0, y1} as Hole))); F.wall(rect(R0, R1, 0, TOP), five, BR, RO, 0.18); F.rim(rect(R0, R1, 0, TOP), 0, RO, BR, false, (p, q) => p[1] === q[1]);
    for (const h of five) tall(F, h, 2, [h.y0 + 0.5, h.y0 + 1.0], RO);
    cornice(F, 0, R0); cornice(F, R1, L + 0.45); cornice(F, R0 - 0.02, R1 + 0.02, RO); pediment(F, R0, R1, RO, true);
    dormer(F, L - 3.75, -0.75, 11.4, 1.6, 2.25, 1.75, true);
    // the end standing above the warehouse eaves
    const G = new Front(b, A, E); G.patch(0, G.len, 8.6, TOP, 0, BR); G.box(0, G.len, TOP - 0.24, TOP, 0, 0.12, 'stone');
  }
  { // hipped slate roof with a flat top, lead ridges, balls on the corners, two chimneys
    const e = [NC, A, E, O], r: P2[] = [[-7.75, -20.15], [-16.75, -8.1], [-12.55, -3.8], [-3.6, -15.9]], Y = 14.9;
    e.forEach((p, i) => { const n = (i + 1) % 4; roof(b, [lift(p, TOP), lift(e[n], TOP), lift(r[n], Y), lift(r[i], Y)], 'slate'); });
    roof(b, r.map(p => lift(p, Y)), 'pink');
    r.forEach((p, i) => { const F = new Front(b, p, r[(i + 1) % 4]); F.box(-0.06, F.len + 0.06, Y - 0.06, Y + 0.1, -0.12, 0.08, 'concrete'); F.box(-0.14, 0.14, Y + 0.1, Y + 0.5, -0.14, 0.14, 'stone'); F.slab(circle(0, Y + 0.72, 0.24, 10), -0.16, 0.16, 'stone'); });
    const chimney = (p: P2, w: number, d: number, y0: number, y1: number) => { const F = new Front(b, [p[0] - w / 2, p[1] + d / 2], [p[0] + w / 2, p[1] + d / 2]); F.box(0, w, y0, y1, -d, 0, BR); F.box(0, w, y0, y1, -d, -d + 0.01, BR); F.box(-0.1, w + 0.1, y1, y1 + 0.16, -d - 0.1, 0.1, 'concrete'); F.box(0.15, w - 0.15, y1 + 0.16, y1 + 0.42, -d + 0.15, -0.15, 'bronze'); };
    chimney([-7.2, -14.6], 1.5, 0.9, 14.8, 16.0); chimney([-15.4, -5.9], 2.1, 1.2, 14.2, 16.1);
    chimney([23.2, 8.6], 0.95, 0.95, 7.6, 10.5); chimney([15.4, 15.4], 0.8, 0.8, 7.6, 9.6);
  }

  // ------------------------------------------------------------------------------------------------ garden wall and gallery
  const wall0 = ring[15], H = 3.15, RIDGE = 4.5;
  {
    const F = new Front(b, wall0, O), L = F.len, gate: Hole = {t: L - 1.4, w: 0.95, y0: 0.04, y1: 2.15};
    F.wall(rect(0, L, 0, H), [gate], BR, 0, 0.16); F.patch(gate.t - 0.475, gate.t + 0.475, 0, 2.15, -0.14, 'bronze'); F.surround(gate, 'stone', 0.14, 0.06);
    F.box(0, L, H, H + 0.18, -0.2, 0.16, 'stone'); F.box(gate.t + 0.62, gate.t + 0.74, 0, 2.9, 0.02, 0.14, 'bronze');
    for (let t = 2.6; t < L - 3; t += 5.4) F.box(t - 0.03, t + 0.03, 1.7, 2.5, 0, 0.06, 'bronze');
    const [p, q, r, s] = [F.at(0, 0), F.at(L, 0), F.at(L, -1.9), F.at(0, -1.9)], [u, v] = [F.at(0, -4), F.at(L, -4)];
    roof(b, [lift(p, H + 0.18), lift(q, H + 0.18), lift(r, RIDGE), lift(s, RIDGE)], 'copper'); roof(b, [lift(s, RIDGE), lift(r, RIDGE), lift(v, 3.0), lift(u, 3.0)], 'copper');
    F.box(0, L, RIDGE - 0.05, RIDGE + 0.1, -2.02, -1.78, 'concrete');
    const G = new Front(b, v, u); G.patch(0, G.len, 0, 3.0, 0, BR); G.box(0, G.len, 2.85, 3.0, 0, 0.1, 'stone');
    const end = new Front(b, u, p); end.face([[0, 0], [4, 0], [4, H + 0.18], [2.1, RIDGE], [0, 3.0]], [], 0, BR); const far = new Front(b, q, v); far.face([[0, 0], [4, 0], [4, 3.0], [1.9, RIDGE], [0, H + 0.18]], [], 0, BR);
    // white paling on the wall at the south end
    for (let i = 0; i <= 14; i++) F.box(0.1 + i * 0.2, 0.18 + i * 0.2, H + 0.18, H + 1.35, -0.1, -0.05, 'stone'); for (const y of [H + 0.35, H + 1.1]) F.box(0.1, 3.0, y, y + 0.07, -0.05, 0.0, 'stone');
    // the gallery's other sides lean on the houses round the court
    for (const [a, e, inner] of [[D, E, 2.6], [E, F.at(L, -4), 2.6]] as [P2, P2, number][]) { const Q = new Front(b, a, e); roof(b, [lift(Q.at(0, 0), 4.4), lift(Q.at(Q.len, 0), 4.4), lift(Q.at(Q.len, inner), 3.0), lift(Q.at(0, inner), 3.0)], 'copper'); const S = new Front(b, Q.at(0, inner), Q.at(Q.len, inner)); S.patch(0, S.len, 0, 3.0, 0, BR); S.box(0, S.len, 2.85, 3.0, 0, 0.1, 'stone');
      for (const [t, w] of [[0, -1], [Q.len, 1]]) { const v: P3[] = [[t, 0, 0], [t, 0, inner], [t, 3.0, inner], [t, 4.4, 0]], k = w < 0 ? v : [...v].reverse(); Q.quad(k[0], k[1], k[2], k[3], BR); }
      Q.quad([0, 4.4, 0], [Q.len, 4.4, 0], [Q.len, 0, 0], [0, 0, 0], BR); }
  }

  // yard wall closing the gap between the warehouses and the annex
  for (const [a, e] of [[D, ring[10]]] as [P2, P2][]) { const F = new Front(b, a, e); F.wall(rect(0, F.len, 0, 4.4), [], BR); F.box(0, F.len, 4.4, 4.56, -0.25, 0.1, 'concrete'); }

  // ------------------------------------------------------------------------------------------------ annex on Jonas Daniel Meijerplein
  {
    const F = new Front(b, ring[11], ring[12]), L = F.len, EV = 6.15, DP = 3.7, X = [1.25, 3.2, 5.12, 7.05, 9.0, 10.95, 12.9, 14.8], doors = [2, 6];
    const up = X.map(t => ({t, w: 0.95, y0: 3.75, y1: 5.3} as Hole)), down = X.map((t, i) => doors.includes(i) ? {t, w: 1.0, y0: 0.05, y1: 2.55} as Hole : {t, w: 0.98, y0: 0.6, y1: 2.6} as Hole);
    F.wall(rect(0, L, 0, EV), [...up, ...down], BR, 0, 0.16);
    up.forEach((h, i) => { sash(F, h, 3, spread(h, 4), true, 0.16, 0.05); F.surround(h, 'stone', 0.08, 0.05); for (const s of [-1, 1]) if (i !== 4 || s < 0) F.box(h.t + s * 0.72 - 0.19, h.t + s * 0.72 + 0.19, h.y0, h.y1, 0.02, 0.09, 'bronze'); });
    down.forEach((h, i) => {
      if (doors.includes(i)) { F.patch(h.t - 0.5, h.t + 0.5, 0.05, 2.1, -0.14, 'bronze'); F.patch(h.t - 0.5, h.t + 0.5, 2.1, 2.55, -0.14, 'glass'); F.box(h.t - 0.5, h.t + 0.5, 2.05, 2.14, -0.14, -0.04, 'white'); F.surround(h, 'stone', 0.16, 0.07); return; }
      if (i === 4) { sash(F, h, 3, spread(h, 5), true, 0.16, 0.05); F.surround(h, 'stone', 0.08, 0.05); return; }
      F.patch(h.t - 0.49, h.t + 0.49, h.y0, h.y1, -0.1, 'bronze'); F.box(h.t - 0.02, h.t + 0.02, h.y0, h.y1, -0.1, -0.05, 'dark'); F.box(h.t - 0.6, h.t + 0.6, h.y0 - 0.12, h.y0, 0, 0.12, 'concrete');
    });
    F.box(-0.12, L + 0.12, EV - 0.26, EV, 0, 0.3, 'stone');
    for (let i = 0; i < X.length - 1; i += 2) { const t = (X[i] + X[i + 1]) / 2; F.box(t - 0.03, t + 0.03, 5.45, 5.85, 0, 0.06, 'bronze'); }
    const N = new Front(b, F.at(L), F.at(L, -DP)); N.patch(0, DP, 0, EV, 0, BR); N.box(-0.1, DP, EV - 0.26, EV, 0, 0.24, 'stone'); for (const [t, y] of [[1.0, 1.9], [2.9, 3.6]]) N.box(t - 0.03, t + 0.03, y, y + 0.7, 0, 0.06, 'bronze');
    const S = new Front(b, F.at(0, -DP), F.at(0)); S.patch(0, DP, 0, EV, 0, BR);
    const K = new Front(b, F.at(L, -DP), F.at(0, -DP)); K.patch(0, L, 0, EV, 0, BR); K.box(0, L, EV - 0.2, EV, 0, 0.12, 'stone'); S.box(0, DP, EV - 0.2, EV, 0, 0.06, 'stone');
    // steep tiled roof, hipped at the square
    const c = [F.at(0, 0), F.at(L, 0), F.at(L, -DP), F.at(0, -DP)], r = [F.at(0, -1.15), F.at(L - 1.7, -1.15), F.at(L - 1.7, -DP + 1.0), F.at(0, -DP + 1.0)];
    for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; roof(b, [lift(c[i], EV), lift(c[n], EV), lift(r[n], 8.2), lift(r[i], 8.2)], 'copper'); }
    roof(b, r.map(p => lift(p, 8.2)), 'pink');
    // dormer with its hoist beam
    { const t = 5.12, o = -0.04, y = 6.3, q: Hole = {t, w: 0.95, y0: y + 0.4, y1: y + 1.4}; F.wall(rect(t - 0.72, t + 0.72, y, y + 1.6), [q], 'stone', o, 0.1); F.glaze(q, {frame: 'white', depth: 0.1, lights: 2, transoms: [y + 0.8], bar: 0.06}, o); for (const s of [-1, 1]) F.box(t + s * 0.75 - 0.03, t + s * 0.75 + 0.03, y, y + 1.6, o - 1.1, o, 'slate'); F.box(t - 0.9, t + 0.9, y + 1.6, y + 1.78, o - 1.2, o + 0.2, 'stone'); F.slab([[t - 0.72, y + 1.78], [t + 0.72, y + 1.78], [t, y + 2.2]], o - 1.0, o + 0.12, 'stone'); F.box(t - 0.07, t + 0.07, y + 1.78, y + 1.95, o, o + 0.8, 'bronze'); }
    // low shed between the house end and the garden wall
    const M = new Front(b, N.at(0.15, 1.7), N.at(DP + 0.6, 1.7)); M.wall(rect(0, M.len, 0, 2.75), [], BR); const Z = new Front(b, N.at(0.15, 0), N.at(0.15, 1.7)), hole: Hole = {t: 0.85, w: 0.7, y0: 0.9, y1: 2.0}; Z.wall(rect(0, 1.7, 0, 2.75), [hole], BR, 0, 0.12); Z.patch(0.5, 1.2, 0.9, 2.0, -0.1, 'bronze'); const Y = new Front(b, N.at(DP + 0.6, 1.7), N.at(DP + 0.6, 0)); Y.patch(0, 1.7, 0, 2.75, 0, BR);
    M.box(-0.12, M.len + 0.12, 2.75, 2.9, -1.7, 0.12, 'concrete');
  }
}

/** Capitals as thin strokes on a unit cell. */
const STROKES: Record<string, P2[][]> = {
  A: [[[0, 0], [0.5, 1], [1, 0]], [[0.22, 0.36], [0.78, 0.36]]], C: [[[1, 0.85], [0.7, 1], [0.25, 1], [0, 0.7], [0, 0.3], [0.25, 0], [0.7, 0], [1, 0.15]]], D: [[[0, 0], [0, 1], [0.6, 1], [1, 0.7], [1, 0.3], [0.6, 0], [0, 0]]],
  E: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.5], [0.8, 0.5]]], M: [[[0, 0], [0, 1], [0.5, 0.3], [1, 1], [1, 0]]], I: [[[0.5, 0], [0.5, 1]]], V: [[[0, 1], [0.5, 0], [1, 1]]], N: [[[0, 0], [0, 1], [1, 0], [1, 1]]],
  B: [[[0, 0], [0, 1], [0.8, 0.95], [0.85, 0.6], [0, 0.52]], [[0.85, 0.5], [1, 0.25], [0.8, 0], [0, 0]]], O: [[[0.25, 0], [0, 0.25], [0, 0.75], [0.25, 1], [0.75, 1], [1, 0.75], [1, 0.25], [0.75, 0], [0.25, 0]]],
  U: [[[0, 1], [0, 0.25], [0.25, 0], [0.75, 0], [1, 0.25], [1, 1]]], W: [[[0, 1], [0.25, 0], [0.5, 0.7], [0.75, 0], [1, 1]]], K: [[[0, 0], [0, 1]], [[1, 1], [0, 0.42]], [[0.35, 0.6], [1, 0]]], S: [[[1, 0.85], [0.75, 1], [0.2, 1], [0, 0.75], [0.2, 0.52], [0.8, 0.48], [1, 0.25], [0.8, 0], [0.25, 0], [0, 0.15]]], T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]],
};
function capital(F: Front, ch: string, t: number, y: number, cap: number, o: number) {
  const w = cap * 0.58, th = cap * 0.09;
  for (const line of STROKES[ch] ?? []) for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]].map(([u, v]) => [t + (u - 0.5) * w, y + v * cap]), l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l * th, dy = (q[1] - p[1]) / l * th;
    F.face([[p[0] - dx + dy, p[1] - dy - dx], [q[0] + dx + dy, q[1] + dy - dx], [q[0] + dx - dy, q[1] + dy + dx], [p[0] - dx - dy, p[1] - dy + dx]], [], o, 'gold');
  }
}
