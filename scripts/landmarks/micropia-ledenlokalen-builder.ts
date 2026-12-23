/**
 * Ledenlokalen of ARTIS (Micropia and restaurant De Plantage), Plantage Kerklaan 36-38 (BAG 0363100012170549; restored by Rappange).
 *
 * Two brick pavilions of two storeys stand at the ends of a long low hall. The hall's street side is a row of sand-coloured piers with
 * brown timber windows in brick fields between them, a carved frieze, a strip of dark top lights under a concrete beam, and the black
 * corrugated exhibition box behind that. The entrance block stands a little forward. A timber conservatory lies on the garden side.
 * Outline: current BAG ring. Roof heights: 3DBAG LoD2.2 less the 0.9 m of ground. Bays, storeys and window sizes were measured by casting
 * photo pixels onto the BAG wall lines: Gemeente Amsterdam panoramas (CC BY 4.0) TMX7316010203-001536_pano_0000_000377/_000380,
 * TMX7316010203-001051_pano_0001_000494, recording_2025-06-19_06-21-49_01091/_01119/_01122, recording_2025-06-19_04-38-42_00983/_00990/_01000;
 * the conservatory's end wall b_20241210_1246_Track20_Sphere_00098. Its garden side has no street photo and repeats the end wall's bays.
 *
 * Plan axes: s along the street to the viewer's right, d into the building, from the hall's street wall.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';

const K = 0.01403, N = Math.hypot(1, K);
const P = (s: number, d: number): P2 => [(s + d * K) / N, 10.625 + (s * K - d) / N];
type V = [number, number, number];
const EAVE = 14.55, RIDGE = 18, HALL = 8.45, DECK = 8.15, BOX = 12.1;

export function buildMicropiaLedenlokalen(b: BuildingTools) {
  const front = (s0: number, d0: number, s1: number, d1: number) => new Front(b, P(s0, d0), P(s1, d1));
  const tri = (ring: P2[]) => T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(...p)), []);
  /** Level sheet over plan points (s, d), facing up. */
  const deck = (ring: P2[], y: number, c: Col) => { const r = ring.map(p => P(...p)); for (const t of tri(r)) roof(b, t.map(i => [r[i][0], y, r[i][1]] as V), c); };
  const slope = (pts: V[], c: Col) => roof(b, pts.map(([s, y, d]) => { const p = P(s, d); return [p[0], y, p[1]] as V; }), c);
  const cope = (f: Front, t0: number, t1: number, y: number, c: Col = 'concrete', out = 0.08) => f.prism(rect(t0, t1, y, y + 0.1), -0.06, out, c);
  const hole = (t: number, w: number, y0: number, y1: number, rise = 0): Hole => ({t, w, y0, y1, rise});

  // --- the two pavilions --------------------------------------------------------------------------------------------------------------------
  const pavilion = (s0: number, s1: number, d0: number, d1: number, outer: 'left' | 'right') => {
    const W = s1 - s0, D = d1 - d0, short = [2.58, 6.05, 9.5].map(t => t * W / 12.1), long = [2.11, 5.57, 10.0, 13.92, 17.37];
    const side = (f: Front, cs: number[], crest: boolean) => {
      const L = f.len, low = cs.map(t => hole(t, 1.55, 2.6, 6.3)), up = cs.map(t => hole(t, 1.55, 8.45, 12.2)), cellar = cs.map(t => hole(t, 1.55, 0.5, 1.5));
      f.wall(rect(0, L, 0, EAVE), [...low, ...up, ...cellar], 'brick');
      for (const h of low) f.glaze(h, {frame: 'frame', lights: 1, transoms: [4.98], bar: 0.1});
      for (const h of up) f.glaze(h, {frame: 'frame', lights: 1, transoms: [10.9], bar: 0.1});
      for (const h of cellar) { f.glaze(h, {frame: 'frame', lights: 2, bar: 0.09}); f.splayed({...h, w: 1.2}, 'red', 0.3, 0.05, 0, 0.62); }
      // stone frames, sills, voussoirs with thin yellow courses running into them
      for (const h of low) {
        f.surround(h, 'stone', 0.26, 0.1); f.keystone(h, 'stone', 0.26, 0.02, 0.34, 0.16); f.box(h.t - 1.06, h.t + 1.06, 2.42, 2.56, 0, 0.18, 'pink'); f.box(h.t - 0.8, h.t + 0.8, 2.06, 2.34, 0.08, 0.13, 'pink');
        f.slab([[h.t - 1.04, 6.6], [h.t + 1.04, 6.6], [h.t + 1.42, 7.58], [h.t - 1.42, 7.58]], 0, 0.04, 'red');
        for (const k of [-1, -0.6, -0.2, 0.2, 0.6, 1]) f.slab([[h.t + k * 1.04 - 0.03, 6.62], [h.t + k * 1.04 + 0.03, 6.62], [h.t + k * 1.42 + 0.03, 7.58], [h.t + k * 1.42 - 0.03, 7.58]], 0.02, 0.075, 'ochre');
      }
      const gaps: P2[] = []; let at = 0.95; for (const t of cs) { gaps.push([at, t - 1.04]); at = t + 1.04; } gaps.push([at, L - 0.95]);
      for (const [a, c] of gaps) if (c - a > 0.15) for (let y = 2.95; y < 6.7; y += 0.52) f.box(a, c, y, y + 0.06, 0, 0.05, 'ochre');
      cs.forEach((t, i) => {
        const h = up[i]; f.surround(h, 'stone', 0.27, 0.1); f.box(t - 1.05, t + 1.05, 8.35, 8.45, 0, 0.18, 'stone');
        if (crest && i === 1) { f.box(t - 1.15, t + 1.15, 12.47, 12.62, 0, 0.24, 'stone'); f.slab([[t - 0.95, 12.62], [t + 0.95, 12.62], [t + 0.62, 12.84], [t + 0.3, 12.9], [t, 13.12], [t - 0.3, 12.9], [t - 0.62, 12.84]], 0, 0.16, 'stone'); }
      });
      // plinth, belt course and the deep cornice
      f.box(0, L, 1.92, 2.42, 0, 0.08, 'pink'); f.box(0, L, 1.8, 1.92, 0, 0.05, 'ochre');
      f.run([[0, 7.58], [0.1, 7.58], [0.1, 7.9], [0.24, 7.98], [0.34, 8.12], [0.34, 8.2], [0.16, 8.26], [0.16, 8.36], [0, 8.36]], -0.1, L + 0.1, 'stone');
      f.box(-0.06, L + 0.06, 13.2, 13.85, 0, 0.1, 'stone'); f.dentils(0, L, 13.87, 14.03, 0.42, 0.5, 0.26, 'stone');
      f.run([[0, 14.03], [0.3, 14.03], [0.42, 14.2], [0.6, 14.3], [0.6, 14.5], [0, 14.5]], -0.56, L + 0.56, 'stone');
      // rusticated quoins below, plain pilasters above
      for (const [a, c] of [[-0.05, 0.92], [L - 0.92, L + 0.05]]) {
        f.box(a - 0.05, c + 0.05, 0, 2.44, 0, 0.17, 'greyBrick'); f.box(a, c, 2.44, 7.58, 0, 0.07, 'stone'); for (let i = 0; i < 9; i++) f.box(a, c, 2.48 + i * 0.57, 2.98 + i * 0.57, 0.02, 0.13, 'stone');
        f.box(a, c, 8.36, 13.2, 0, 0.1, 'stone'); f.box(a - 0.05, c + 0.05, 12.75, 12.95, 0, 0.16, 'stone'); f.box(a, c, 13.2, 13.87, 0.02, 0.18, 'stone');
      }
    };
    const inner = (f: Front) => { const L = f.len; f.patch(0, L, 0, EAVE, 0, 'brick'); f.box(0, L, 13.2, 13.85, 0, 0.1, 'stone'); f.run([[0, 14.03], [0.3, 14.03], [0.42, 14.2], [0.6, 14.3], [0.6, 14.5], [0, 14.5]], 0, L, 'stone'); for (const [a, c] of [[0, 0.92], [L - 0.92, L]]) f.box(a, c, HALL, 13.2, 0, 0.1, 'stone'); };
    side(front(s0, d0, s1, d0), short, true); side(front(s1, d1, s0, d1), short, false);
    const right = front(s1, d0, s1, d1), left = front(s0, d1, s0, d0);
    if (outer === 'right') { side(right, long, false); inner(left); } else { side(left, long.map(t => D - t).reverse(), false); inner(right); }
    // hipped roof of dark tiles over a boarded eave
    const o = 0.62, m = (s0 + s1) / 2, r0 = d0 + 5.0, r1 = d1 - 4.4, e: P2[] = [[s0 - o, d0 - o], [s1 + o, d0 - o], [s1 + o, d1 + o], [s0 - o, d1 + o]], E = (i: number): V => [e[i][0], EAVE, e[i][1]];
    slope([E(0), E(1), [m, RIDGE, r0]], 'slate'); slope([E(1), E(2), [m, RIDGE, r1], [m, RIDGE, r0]], 'slate'); slope([E(2), E(3), [m, RIDGE, r1]], 'slate'); slope([E(3), E(0), [m, RIDGE, r0], [m, RIDGE, r1]], 'slate');
    deck(e, EAVE - 0.015, 'stone');
    const spike = (s: number, d: number, y: number, r: number, h: number, c: Col) => { const g = new T.ConeGeometry(r, h, 4).toNonIndexed(), p = P(s, d); g.deleteAttribute('uv'); g.rotateY(Math.PI / 4); g.translate(p[0], y + h / 2, p[1]); b.add(g, c); };
    for (const [s, d] of [[s0 - 0.25, d0 - 0.25], [s1 + 0.25, d0 - 0.25], [s1 + 0.25, d1 + 0.25], [s0 - 0.25, d1 + 0.25]]) spike(s, d, EAVE - 0.04, 0.4, 0.62, 'stone');
    spike(m, r0, RIDGE - 0.15, 0.16, 0.9, 'copper'); spike(m, r1, RIDGE - 0.15, 0.16, 0.9, 'copper');
    // dormer to the garden
    { const f = front(m + 0.95, d1 - 0.2, m - 0.95, d1 - 0.2), h = hole(0.95, 1.2, 15.4, 16.2); f.wall(rect(0, 1.9, 14.6, 16.4), [h], 'pink', 0, 0.14); f.glaze(h, {frame: 'frame', lights: 2, depth: 0.14, bar: 0.07}); for (const [a, c] of [[0, -1], [1.9, 1]]) f.tris(c < 0 ? [[a, 14.6, -2.3], [a, 14.6, 0], [a, 16.4, 0], [a, 14.6, -2.3], [a, 16.4, 0], [a, 16.4, -2.3]] : [[a, 14.6, 0], [a, 14.6, -2.3], [a, 16.4, -2.3], [a, 14.6, 0], [a, 16.4, -2.3], [a, 16.4, 0]], 'pink'); f.prism(rect(-0.12, 2.02, 16.4, 16.55), -2.4, 0.16, 'copper'); }
  };
  pavilion(-39.72, -27.6, -1.05, 18.45, 'left'); pavilion(25.9, 38.02, -0.98, 18.5, 'right');

  // --- the hall's bays --------------------------------------------------------------------------------------------------------------------------
  /** A pier: bluestone foot, sand-coloured shaft, fluted cap, a rosette in the frieze and the concrete post above. */
  const pier = (f: Front, t: number, w = 0.62, o = 0.14) => {
    f.box(t - w / 2 - 0.04, t + w / 2 + 0.04, 0, 0.95, 0, o + 0.05, 'greyBrick'); f.box(t - w / 2, t + w / 2, 0.95, 5.95, 0, o, 'stone'); f.box(t - w / 2 - 0.05, t + w / 2 + 0.05, 5.95, 6.03, 0, o + 0.06, 'stone');
    f.box(t - w / 2, t + w / 2, 6.03, 6.22, 0, o + 0.03, 'stone'); f.box(t - w / 2 - 0.08, t + w / 2 + 0.08, 6.22, 6.32, 0, o + 0.12, 'stone'); f.box(t - w / 2, t + w / 2, 6.32, 6.84, 0, o, 'stone');
    f.prism(Array.from({length: 8}, (_, k) => [t + 0.15 * Math.cos(k * Math.PI / 4), 6.58 + 0.15 * Math.sin(k * Math.PI / 4)] as P2), o, o + 0.07, 'stone');
    f.box(t - w / 2 + 0.03, t + w / 2 - 0.03, 6.94, 7.8, 0, 0.16, 'concrete');
  };
  type Bay = {t: number; w: number; door?: boolean};
  /** Hall wall between piers: brick with cut windows, frieze, ledge, top lights and beam. `top` pairs are the lights' ends. */
  const bays = (f: Front, list: Bay[], piers: [number, number?][], top: P2[], plain: P2[] = []) => {
    const L = f.len, hs = list.map(v => hole(v.t, v.w, v.door ? 0.43 : 1.4, 5.62));
    f.wall(rect(0, L, 0, 6.3), hs, 'brick'); f.box(0, L, 6.3, 6.86, 0, 0.06, 'stone'); f.box(0, L, 6.86, 6.95, 0, 0.24, 'copper');
    const th = top.map(([a, c]) => hole((a + c) / 2, c - a, 7.0, 7.74)); f.wall(rect(0, L, 6.95, HALL), th, 'concrete', 0.02, 0.26); th.forEach(h => f.glaze(h, {frame: 'dark', lights: 1, bar: 0.07, depth: 0.24}, 0));
    f.box(0, L, 7.8, 8.02, 0.02, 0.12, 'concrete'); cope(f, 0, L, HALL);
    list.forEach((v, i) => {
      const h = hs[i], wide = v.w > 1.8;
      if (v.door) { f.glaze({...h, y0: 1.35}, {frame: 'frame', lights: 1, transoms: [4.2], bar: 0.12}); f.box(h.t - h.w / 2, h.t + h.w / 2, 0.45, 1.35, -0.24, -0.16, 'frame'); f.box(h.t - 0.36, h.t + 0.36, 0.68, 1.2, -0.16, -0.12, 'frame'); for (let k = 0; k < 3; k++) f.box(h.t - 1.0, h.t + 1.0, k * 0.17, (k + 1) * 0.17, k === 2 ? -0.24 : 0, 1.15 - k * 0.32, 'greyBrick'); }
      else { f.glaze(h, {frame: 'frame', lights: wide ? 2 : 1, transoms: [4.28], bar: 0.11}); f.box(h.t - h.w / 2 - 0.12, h.t + h.w / 2 + 0.12, 1.24, 1.4, 0, 0.12, 'greyBrick'); }
      // flat arch of upright bricks
      f.slab([[h.t - h.w / 2 - 0.05, 5.66], [h.t + h.w / 2 + 0.05, 5.66], [h.t + h.w / 2 + 0.24, 6.12], [h.t - h.w / 2 - 0.24, 6.12]], 0, 0.04, 'red');
      if (plain.some(([a, c]) => h.t > a && h.t < c)) return;
      f.box(h.t - h.w / 2, h.t + h.w / 2, 6.38, 6.44, 0.06, 0.1, 'stone'); f.box(h.t - h.w / 2, h.t + h.w / 2, 6.72, 6.78, 0.06, 0.1, 'stone');
      const n = Math.round(h.w / 0.26), p = h.w / n; for (let k = 0; k < n; k++) { const a = h.t - h.w / 2 + k * p; f.slab([[a + 0.03, 6.48], [a + p - 0.03, 6.48], [a + p / 2, 6.68]], 0.06, 0.12, 'stone'); }
    });
    for (const [t, w] of piers) pier(f, t, w);
  };
  const S0 = -27.6, C0 = -6.1, C1 = 4.35, S1 = 25.9, off = (s: number) => s - S0;
  const left = front(S0, 0, C0, 0), right = front(C1, 0, S1, 0), mid = front(C0, -0.65, C1, -0.65), lights = (a: number, c: number): P2 => [a + 0.32, c - 0.32];
  const lp = [-27.3, -24.55, -20.63, -16.7, -12.78, -8.86, -6.45].map(off), rp = [4.7, 7.28, 11.2, 15.14, 19.09, 23.1, 25.6].map(s => s - C1);
  bays(left, [{t: off(-25.87), w: 1.25, door: true}, ...[-22.6, -18.68, -14.75, -10.85].map(s => ({t: off(s), w: 2.55})), {t: off(-7.65), w: 1.2}], lp.map(t => [t]), lp.slice(1).map((t, i) => lights(lp[i], t)));
  bays(right, [{t: 6.02 - C1, w: 1.2}, ...[9.24, 13.17, 17.1, 21.1].map(s => ({t: s - C1, w: 2.55})), {t: 24.42 - C1, w: 1.25, door: true}], rp.map(t => [t]), rp.slice(1).map((t, i) => lights(rp[i], t)));

  // --- the entrance block ------------------------------------------------------------------------------------------------------------------------
  const ML = mid.len, c = ML / 2, o0 = c - 1.8, o1 = c + 1.8, winN = [1.58, ML - 1.58].map(t => hole(t, 0.92, 1.4, 5.62)), G = -0.3;
  mid.face(rect(0, ML, 0, 6.3), [...winN.map(h => outline(h)), rect(o0, o1, 0.42, 5.7)], 0, 'brick'); mid.rim(rect(o0, o1, 0.42, 5.7), G, 0, 'brick', true);
  for (const h of winN) { mid.rim(outline(h), -0.24, 0, 'brick', true); mid.glaze(h, {frame: 'frame', lights: 1, transoms: [4.28], bar: 0.1}); mid.box(h.t - 0.6, h.t + 0.6, 1.24, 1.4, 0, 0.12, 'greyBrick'); mid.slab([[h.t - 0.5, 5.66], [h.t + 0.5, 5.66], [h.t + 0.66, 6.12], [h.t - 0.66, 6.12]], 0, 0.04, 'red'); mid.box(h.t - 0.5, h.t + 0.5, 6.38, 6.44, 0.06, 0.1, 'stone'); mid.box(h.t - 0.5, h.t + 0.5, 6.72, 6.78, 0.06, 0.1, 'stone'); for (let k = 0; k < 4; k++) mid.slab([[h.t - 0.47 + k * 0.25, 6.48], [h.t - 0.28 + k * 0.25, 6.48], [h.t - 0.375 + k * 0.25, 6.68]], 0.06, 0.12, 'stone'); }
  mid.box(0, ML, 6.3, 6.86, 0, 0.06, 'stone'); mid.box(o0 - 0.05, o1 + 0.05, 5.7, 6.34, 0, 0.1, 'stone'); mid.box(o0 - 0.05, o1 + 0.05, 6.24, 6.34, 0.1, 0.18, 'stone'); mid.box(-0.24, ML + 0.24, 6.86, 6.95, 0, 0.24, 'copper');
  const topM = ([[0.95, 2.25], [3.1, ML - 3.1], [ML - 2.25, ML - 0.95]] as P2[]).map(([a, e]) => hole((a + e) / 2, e - a, 7.0, 7.74)); mid.wall(rect(-0.06, ML + 0.06, 6.95, HALL), topM, 'concrete', 0.02, 0.26); topM.forEach(h => mid.glaze(h, {frame: 'dark', lights: 1, bar: 0.07, depth: 0.24}, 0));
  mid.box(-0.06, ML + 0.06, 7.8, 8.02, 0.02, 0.12, 'concrete'); cope(mid, -0.06, ML + 0.06, HALL);
  for (const t of [0.42, ML - 0.42]) pier(mid, t, 0.84); for (const t of [2.68, ML - 2.68]) { pier(mid, t, 0.66); mid.box(t + (t < c ? 0.36 : -0.52), t + (t < c ? 0.52 : -0.36), 5.95, 6.24, 0, 0.12, 'stone'); mid.box(t - 0.05, t + 0.05, 2.35, 3.5, 0.14, 0.24, 'dark'); }
  for (const [a, e] of [[C0, 1], [C1, -1]]) { const f = e > 0 ? front(a, 0, a, -0.65) : front(a, -0.65, a, 0), L = f.len; f.patch(0, L, 0, 6.3, 0, 'stone'); f.box(0, L, 0, 0.95, 0, 0.05, 'greyBrick'); f.box(0, L, 6.3, 6.86, 0, 0.06, 'stone'); f.patch(0, L, 6.86, HALL, 0.02, 'concrete'); f.box(0, L, 6.86, 6.95, 0, 0.2, 'copper'); cope(f, 0, L, HALL, 'concrete', 0.06); }
  // timber front of the restaurant: double doors, side lights, the name in the light over them
  mid.patch(o0, o1, 0.5, 5.7, G, 'glass');
  const doorL = c - 1.02, doorR = c + 1.02, V: P2[] = [[o0, o0 + 0.1], [doorL - 0.12, doorL], [doorR, doorR + 0.12], [o1 - 0.1, o1]];
  for (const [a, e] of V) mid.box(a, e, 0.5, 5.7, G, G + 0.16, 'greyBrick');
  for (const [a, e] of [[o0 + 0.1, doorL - 0.12], [doorL, doorR], [doorR + 0.12, o1 - 0.1]]) { mid.box(a, e, 4.1, 4.24, G, G + 0.13, 'greyBrick'); mid.box(a, e, 5.56, 5.7, G, G + 0.13, 'frame'); mid.box(a, e, 4.24, 4.32, G, G + 0.1, 'frame'); mid.box(a, e, 4.0, 4.1, G, G + 0.1, 'frame'); mid.box(a, e, 0.5, 1.2, G, G + 0.1, 'frame'); mid.box(a, a + 0.09, 1.2, 4.0, G, G + 0.1, 'frame'); mid.box(e - 0.09, e, 1.2, 4.0, G, G + 0.1, 'frame'); mid.box(a, a + 0.07, 4.32, 5.56, G, G + 0.1, 'frame'); mid.box(e - 0.07, e, 4.32, 5.56, G, G + 0.1, 'frame'); }
  mid.box(c - 0.09, c + 0.09, 0.5, 4.0, G, G + 0.12, 'frame'); mid.box(c + 0.12, c + 0.17, 2.0, 2.6, G + 0.02, G + 0.2, 'ochre');
  strokeLetters(mid, 'PLANTAGE', c + 0.08, 4.66, G + 0.05, 0.37, 'pink', 1.76); strokeLetters(mid, 'DE', c - 0.86, 5.05, G + 0.05, 0.14, 'pink', 0.2);
  for (let k = 0; k < 3; k++) { const r = 2.35 - k * 0.24, dp = 1.75 - k * 0.3, y = (k + 1) * 0.165, n = 14, ring = Array.from({length: n + 1}, (_, i) => { const a = Math.PI * i / n; return [c + r * Math.cos(a), dp * Math.sin(a) ** 0.7] as P2; }).reverse(); for (let i = 0; i < n; i++) mid.quad([ring[i][0], y - 0.165, ring[i][1]], [ring[i + 1][0], y - 0.165, ring[i + 1][1]], [ring[i + 1][0], y, ring[i + 1][1]], [ring[i][0], y, ring[i][1]], 'greyBrick'); const pts = ring.map(([t, o]) => mid.at(t, o)); for (let i = 1; i < n; i++) roof(b, [[pts[0][0], y, pts[0][1]], [pts[i][0], y, pts[i][1]], [pts[i + 1][0], y, pts[i + 1][1]]], 'greyBrick'); }
  mid.patch(o0, o1, 0.42, 0.52, G, 'greyBrick'); mid.box(o0, o1, 0.43, 0.525, G, 0.1, 'greyBrick');

  // --- garden side of the hall ---------------------------------------------------------------------------------------------------------------------
  const B = 17.62, Y0 = -21.45, Y1 = 19.15, gr = front(S1, B, Y1, B), gl = front(Y0, B, S0, B), gm = front(Y1, B, Y0, B);
  bays(gr, [{t: 1.75, w: 1.6}, {t: 4.75, w: 1.6}], [[0.4], [3.25], [gr.len - 0.4]], [lights(0.4, 3.25), lights(3.25, gr.len - 0.4)]);
  bays(gl, [{t: 1.75, w: 1.6}, {t: 4.45, w: 1.6}], [[0.4], [3.1], [gl.len - 0.4]], [lights(0.4, 3.1), lights(3.1, gl.len - 0.4)]);
  { const n = 10, p = gm.len / n, hs = Array.from({length: n}, (_, i) => hole((i + 0.5) * p, p - 0.7, 7.0, 7.74)); gm.wall(rect(0, gm.len, 0, HALL), hs, 'concrete'); hs.forEach(h => gm.glaze(h, {frame: 'dark', lights: 1, bar: 0.07})); cope(gm, 0, gm.len, HALL); }
  // flat roof and the black corrugated box
  deck([[S0, 0], [C0, 0], [C0, -0.65], [C1, -0.65], [C1, 0], [S1, 0], [S1, B], [S0, B]], DECK, 'bronze');
  { const x0 = -25.1, x1 = 23.35, d0 = 3.0, d1 = 14.9, ring: [number, number, number, number][] = [[x0, d0, x1, d0], [x1, d0, x1, d1], [x1, d1, x0, d1], [x0, d1, x0, d0]];
    for (const r of ring) { const f = front(...r), L = f.len; f.patch(0, L, DECK - 0.05, BOX, 0, 'copper'); f.dentils(0.05, L - 0.05, DECK, BOX, 0.44, 0.45, 0.06, 'copper'); cope(f, -0.05, L + 0.05, BOX, 'copper', 0.1); }
    deck([[x0, d0], [x1, d0], [x1, d1], [x0, d1]], BOX, 'bronze'); }

  // --- the timber conservatory ----------------------------------------------------------------------------------------------------------------------
  const R = 27.9, M = 23.05, YA = 6.3, YB = 5.25, YC = 4.4, X0 = -6.9, X1 = -3.93, X2 = 1.36, X3 = 4.34, RB = 29.0;
  /** Timber wall of arched lights between posts, a rail of slats over them. */
  const timber = (f: Front, ring: P2[], y: number, n: number, t0 = 0, t1 = f.len) => {
    const p = (t1 - t0) / n, hs = Array.from({length: n}, (_, i) => hole(t0 + (i + 0.5) * p, p - 0.42, 0.75, y - 0.75, Math.min(0.55, (p - 0.42) / 2)));
    f.wall(ring, hs, 'green', 0, 0.2); for (const h of hs) f.glaze(h, {frame: 'frame', lights: 3, transoms: [1.7, 2.55], bar: 0.07, depth: 0.2});
    for (let i = 0; i <= n; i++) { const t = Math.min(t1 - 0.1, Math.max(t0 + 0.1, t0 + i * p)); f.box(t - 0.1, t + 0.1, 0.35, y - 0.1, 0, 0.1, 'green'); }
    f.box(t0, t1, y - 0.5, y - 0.38, 0, 0.12, 'green'); f.dentils(t0, t1, y - 0.36, y - 0.12, 0.5, 0.4, 0.06, 'green'); f.box(t0, t1, 0, 0.35, 0, 0.08, 'greyBrick');
  };
  const endR = front(Y1, B, Y1, R), endL = front(Y0, R, Y0, B), dR = R - B, dm = M - B;
  timber(endR, [[0, 0], [dR, 0], [dR, YC], [dm, YB], [dm, YA], [0, YA]], YC, 4); timber(endL, [[0, 0], [dR, 0], [dR, YA], [dR - dm, YA], [dR - dm, YB], [0, YC]], YC, 4);
  for (const [a, e, n] of [[Y1, X3, 6], [X2, X1, 2], [X0, Y0, 6]] as const) { const f = front(a, R, e, R); timber(f, rect(0, f.len, 0, YC), YC, n); }
  for (const [a, e] of [[X3, X2], [X1, X0]]) {
    const f = front(a, RB, e, RB), L = f.len, l = front(a, R, a, RB), r = front(e, RB, e, R); timber(f, [[0, 0], [L, 0], [L, 5.3], [L / 2, 6.1], [0, 5.3]], 5.3, 2); for (const k of [l, r]) k.patch(0, k.len, 0, 5.3, 0, 'green');
    for (const x of [a + 0.2, e - 0.2]) slope([[x, 5.26, RB + 0.02], [x, 5.26, M - 0.02], [(a + e) / 2, 6.14, M - 0.02], [(a + e) / 2, 6.14, RB + 0.02]], 'slate'); deck([[a + 0.2, M], [e - 0.2, M], [e - 0.2, RB + 0.02], [a + 0.2, RB + 0.02]], 5.25, 'green');
  }
  slope([[Y0 - 0.2, YB, M], [Y1 + 0.2, YB, M], [Y1 + 0.2, YC, R + 0.25], [Y0 - 0.2, YC, R + 0.25]], 'slate'); deck([[Y0 - 0.2, M], [Y1 + 0.2, M], [Y1 + 0.2, R + 0.25], [Y0 - 0.2, R + 0.25]], YC - 0.02, 'green');
  { const l = front(Y0 - 0.2, R + 0.25, Y0 - 0.2, M), g = front(Y1 + 0.2, M, Y1 + 0.2, R + 0.25), L = l.len; l.face([[0, YC - 0.02], [L, YC - 0.02], [L, YB], [0, YC]], [], 0, 'green'); g.face([[0, YC - 0.02], [L, YC - 0.02], [L, YC], [0, YB]], [], 0, 'green'); }
  { const f = front(Y1, M, Y0, M), n = 16, p = f.len / n, hs = Array.from({length: n}, (_, i) => hole((i + 0.5) * p, p - 0.3, 5.45, 5.95)); f.wall(rect(0, f.len, YC, YA), hs, 'green', 0, 0.16); hs.forEach(h => f.glaze(h, {frame: 'frame', lights: 2, bar: 0.06, depth: 0.16})); }
  deck([[Y0 + 0.1, B], [Y1 - 0.1, B], [Y1 - 0.1, M], [Y0 + 0.1, M]], YA + 0.11, 'bronze');
  for (const [a, q] of [[front(Y1 + 0.2, M + 0.3, Y0 - 0.2, M + 0.3), 0], [front(Y1 + 0.2, B, Y1 + 0.2, M + 0.3), 0], [front(Y0 - 0.2, M + 0.3, Y0 - 0.2, B), 0]] as const) a.prism(rect(q, a.len, YA - 0.02, YA + 0.12), -0.3, 0, 'green');
}
