/**
 * Beurs van Berlage, the whole front on the Damrak north of the clock tower's porch (H.P. Berlage, 1898-1903).
 *
 * From Gemeente Amsterdam panoramas (CC BY 4.0) rectified onto the wall: TMX7316010203-001177_pano_0000_000292 and _000302 (2019),
 * TMX7316010203-000719_pano_0000_000992 (2018), TMX7316010203-001667_pano_0000_000020 (2020), b_20250108_1349_Track24_Sphere_00114 and
 * recording_2025-07-03_03-29-47_02533 (2025). The mapped wall stands about a metre in front of the real one, so the photos were scaled
 * by 1.07 until their rainwater pipes met the mapped ones; the cornice then lands on the mapped 16 m.
 *
 * `t` runs from the north corner, left to right for someone on the Damrak.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, round, type Col, type Hole, type P2} from './masonry-front-kit';

export const NORTH_CORNER: P2 = [25.777796863143312, -57.92150336298192];
const DEEP = 1.6, BRICK: Col = 'brick', STONE: Col = 'stone', ARCH: Col = 'greyBrick', TIMBER: Col = 'frame', METAL: Col = 'concrete', ANCHOR: Col = 'blue';
/** Rainwater pipes, which also part the bays: north block, slim tower, five bays, tower, centre, tower, six bays, slim tower. */
const SHOP = [15.85, 23.7, 31.5, 39.1, 46.6, 54.25], CENTRE = [58.1, 73.65] as const, SOUTH = [77.5, 84.8, 92.35, 100, 107.55, 115.15, 123.25], CORNICE = 16.35;
const box3 = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});

export function buildBeursDamrak(b: BuildingTools, end: P2) {
  const f = new Front(b, NORTH_CORNER, end), backs: P2[][] = [];
  /** A stretch of wall with its openings, its top, ends and the part of its back that shows over the roofs. */
  const stretch = (t0: number, t1: number, top: P2[], holes: Hole[], roofAt: number) => {
    const ring: P2[] = [[t0, 0], [t1, 0], ...top];
    f.wall(ring, holes, BRICK, 0, 0.34); f.rim(ring, -DEEP, 0, BRICK, false, (p, q) => p[1] < 0.01 && q[1] < 0.01);
    backs.push(ring.map(([t, y]) => [t, Math.max(y, roofAt)] as P2));
  };
  const flat = (t0: number, t1: number, y: number): P2[] => [[t1, y], [t0, y]];

  // --- windows ---------------------------------------------------------------------------------------------------------------------------------
  /** Stone sill and lintel round an opening, the lintel's ends let down as corbels. */
  const dress = (h: Hole, o = 0) => {
    const l = h.t - h.w / 2, r = h.t + h.w / 2;
    f.box(l - 0.2, r + 0.2, h.y0 - 0.16, h.y0, o, o + 0.13, STONE); f.box(l - 0.2, r + 0.2, h.y1, h.y1 + 0.3, o, o + 0.06, STONE);
    for (const t of [l - 0.1, r + 0.1]) f.face(rect(t - 0.1, t + 0.1, h.y1 - 0.22, h.y1), [], o + 0.06, STONE);
  };
  const single = (h: Hole) => { f.glaze(h, {frame: TIMBER, depth: 0.34, lights: 1, bar: 0.07, rail: true}); dress(h); };
  /** `n` lights in one opening between stone or brick posts, each with a timber sash; `split` is a stone rail. */
  const group = (h: Hole, n: number, post: Col = STONE, split?: number) => {
    f.glaze(h, {frame: TIMBER, depth: 0.34, lights: 1, bar: 0.07, transoms: split ? [] : [h.y1 - (h.y1 - h.y0) * 0.32], rail: true}); dress(h);
    const p = Math.min(0.16, h.w / n * 0.2);
    for (let i = 1; i < n; i++) { const t = h.t - h.w / 2 + h.w * i / n; f.box(t - p, t + p, h.y0, h.y1, -0.34, -0.04, post); f.face(rect(t - p - 0.06, t + p + 0.06, h.y1 - 0.24, h.y1), [], 0, STONE); }
    if (split) f.box(h.t - h.w / 2, h.t + h.w / 2, split - 0.12, split + 0.12, -0.34, -0.06, STONE);
  };
  /** Two barred cellar lights under one stone lintel. */
  const cellar = (t: number) => {
    f.box(t - 0.98, t + 0.98, 1.36, 1.78, 0, 0.09, STONE);
    for (const s of [-1, 1]) { f.box(t + s * 0.52 - 0.35, t + s * 0.52 + 0.35, 0.5, 1.36, 0, 0.05, 'dark'); for (const k of [-0.2, 0, 0.2]) f.face(rect(t + s * 0.52 + k - 0.03, t + s * 0.52 + k + 0.03, 0.5, 1.36), [], 0.09, 'pink'); }
  };
  const anchors = (t: number, y: number) => { for (const s of [-1, 1]) f.face(rect(t + s * 0.2 - 0.08, t + s * 0.2 + 0.08, y - 0.24, y + 0.24), [], 0.06, ANCHOR); };
  /** Pipe with a carved stone head at the cornice and a stone foot. */
  const pipe = (t: number, top: number) => {
    f.column(t, 0.15, 1.9, top - 1.1, 0.085, METAL, 7); f.box(t - 0.2, t + 0.2, 0, 1.9, 0, 0.3, STONE);
    f.slab([[t - 0.18, top - 1.1], [t + 0.18, top - 1.1], [t + 0.34, top - 0.45], [t + 0.34, top + 0.1], [t - 0.34, top + 0.1], [t - 0.34, top - 0.45]], 0, 0.46, STONE);
    for (const y of [6.5, 10.4, 13.6]) if (y < top - 1.5) { f.face(rect(t - 0.15, t + 0.15, y, y + 0.12), [], 0.25, METAL); anchors(t, y - 0.3); }
  };

  // --- cornice and the little gables over it -----------------------------------------------------------------------------------------------------
  interface Crest {c: number; w: number; apex: number}
  const crestTop = ({c, w, apex}: Crest, y: number): P2[] => [[c + w / 2, y], [c + w / 2, y + 0.3], [c + w * 0.34, y + 0.4], [c, apex], [c - w * 0.34, y + 0.4], [c - w / 2, y + 0.3], [c - w / 2, y]];
  const niche = ({c, apex}: Crest, y: number, w = 1.5) => round(c, w, y - 1.9, apex - 0.9);
  const crest = (k: Crest, y: number, lights = 1) => {
    const {c, w} = k, h = niche(k, y, lights > 1 ? 2.0 : 1.5), top = crestTop(k, y).slice(1, -1);
    f.face(outline(h), [], -0.34, BRICK); f.hood(h, ARCH, 0.2, 0.05); f.box(h.t - h.w / 2 - 0.3, h.t + h.w / 2 + 0.3, h.y0 - 0.14, h.y0, 0, 0.12, STONE);
    for (let i = 0; i < lights; i++) { const t = c + (i - (lights - 1) / 2) * 0.62; f.box(t - 0.3, t + 0.3, h.y0, h.y0 + 1.08, -0.34, -0.22, STONE); f.box(t - 0.2, t + 0.2, h.y0 + 0.1, h.y0 + 0.9, -0.22, -0.18, 'glass'); }
    for (let i = 0; i + 1 < top.length; i++) { const p = top[i], q = top[i + 1]; f.slab([q, [q[0], q[1] - 0.24], [p[0], p[1] - 0.24], p], 0, 0.2, STONE); f.face([[q[0], q[1] - 0.24], [q[0], q[1] - 0.5], [p[0], p[1] - 0.5], [p[0], p[1] - 0.24]], [], 0.06, ARCH); }
    for (const s of [-1, 1]) { const e = c + s * w / 2; f.box(Math.min(e, e - s * 0.3), Math.max(e, e - s * 0.3), y - 1.35, y + 0.1, 0, 0.12, BRICK); f.face(rect(Math.min(e, e - s * 0.34), Math.max(e, e - s * 0.34), y - 1.6, y - 1.35), [], 0.12, STONE); }
  };
  /** Stepped brick under a stone edge, from `a` to `e`. */
  const cornice = (a: number, e: number, y: number) => { f.face(rect(a, e, y - 0.95, y - 0.8), [], 0.05, ARCH); f.dentils(a, e, y - 0.8, y - 0.55, 0.8, 0.5, 0.12, BRICK); f.box(a, e, y - 0.55, y - 0.16, 0, 0.17, BRICK); f.box(a, e, y - 0.16, y + 0.06, 0, 0.27, STONE); };

  // --- an ordinary bay: two pairs of windows on two floors, ground floor as given ------------------------------------------------------------------
  const bay = (l: number, r: number, low: 'arcade' | 'groups' | 'door') => {
    const w = r - l, c = (l + r) / 2, xs = [l + w * 0.265, l + w * 0.745], k: Crest = {c, w: 4.3, apex: 17.75};
    const up = [7.6, 11.1].flatMap(y => xs.map(t => box3(t, 2.0, y, y + 1.85))), arches = xs.map(t => round(t, 2.55, 2.55, 5.55)), threes = xs.map(t => box3(t, 2.65, 3.95, 5.65)), door = round(l + 2.65, 2.0, 0.1, 5.2), three = box3(r - 2.0, 2.6, 3.95, 5.65), wicket = box3(l + 0.85, 0.8, 2.3, 3.2);
    const ground = low === 'arcade' ? arches : low === 'groups' ? threes : [door, three, wicket];
    stretch(l, r, [[r, CORNICE], ...crestTop(k, CORNICE), [l, CORNICE]], [...up, ...ground, niche(k, CORNICE)], 15.9);
    for (const h of up) group(h, 2);
    if (low === 'arcade') {
      for (const h of arches) {
        f.glaze(h, {frame: TIMBER, depth: 0.34, lights: 3, transoms: [4.28], bar: 0.09, rail: true}); f.hood(h, ARCH, 0.3, 0.06); f.box(h.t - 1.45, h.t + 1.45, 2.37, 2.55, 0, 0.16, STONE);
        for (const s of [-1, 1]) { const j = h.t + s * h.w / 2; f.box(Math.min(j, j + s * 0.5), Math.max(j, j + s * 0.5), 3.95, 4.7, 0, 0.12, STONE); }
      }
      f.run([[0, 6.1], [0.75, 5.98], [0.78, 6.08], [0, 6.42]], l + 0.3, r - 0.3, ANCHOR);
    } else if (low === 'groups') for (const h of threes) group(h, 3, STONE);
    else {
      group(three, 3); single(wicket); f.box(l + 0.4, l + 1.3, 0.1, 2.0, 0, 0.05, 'bronze');
      f.rim(outline(door), -1.25, -0.34, BRICK, true); f.face(outline(door), [], -1.25, 'bronze'); f.hood(door, ARCH, 0.3, 0.06); f.box(door.t - 0.05, door.t + 0.05, 0.3, 5.0, -1.25, -1.17, 'dark'); f.box(door.t - 1, door.t + 1, 3.3, 3.45, -1.25, -1.15, STONE); f.box(door.t - 1.0, door.t + 1.0, 0, 0.3, -1.3, 0.1, STONE);
      for (const s of [-1, 1]) { const j = door.t + s; f.box(Math.min(j, j + s * 0.4), Math.max(j, j + s * 0.4), 3.75, 4.3, 0, 0.12, STONE); }
    }
    for (const t of xs) if (low !== 'door' || t > c) cellar(t);
    if (low !== 'arcade') anchors(c, 6.45);
    cornice(l, c - 2.15, CORNICE); cornice(c + 2.15, r, CORNICE); crest(k, CORNICE);
  };
  for (let i = 0; i < 5; i++) bay(SHOP[i], SHOP[i + 1], i < 4 ? 'arcade' : 'door');
  for (let i = 0; i < 6; i++) bay(SOUTH[i], SOUTH[i + 1], 'groups');

  // --- towers --------------------------------------------------------------------------------------------------------------------------------------
  /** Corbelled head of a tower: little arches under a brick band and a stone edge. */
  const head = (l: number, r: number, y: number) => { f.corbelArches(l, r, y - 1.05, y - 0.5, 0.9, BRICK, null, 0.14); f.box(l, r, y - 0.5, y - 0.14, 0, 0.18, BRICK); f.box(l - 0.1, r + 0.1, y - 0.14, y + 0.1, 0, 0.28, STONE); };
  const slim = (l: number, r: number, top: number, roofAt: number, rows: 'north' | 'south') => {
    const c = (l + r) / 2, slits = [-0.95, 0, 0.95].map(d => round(c + d, 0.36, 18.3, 19.85));
    const holes = rows === 'north' ? [box3(c, 0.55, 13.55, 14.85)] : [-1.05, 0, 1.05].flatMap(d => [box3(c + d, 0.55, 11.9, 12.95), box3(c + d, 0.55, 8.4, 9.5)]), groups = rows === 'north' ? [box3(c, 1.95, 9.8, 11.35), box3(c, 1.95, 6.3, 7.7)] : [box3(c, 2.55, 3.95, 5.65)];
    stretch(l, r, flat(l, r, top), [...slits, ...holes, ...groups], roofAt);
    for (const h of slits) f.face(outline(h), [], -0.34, 'dark'); for (const h of holes) single(h); for (const h of groups) group(h, 3); head(l, r, top); if (rows === 'north') cellar(c);
  };
  slim(12.15, 15.85, 22.3, 15.9, 'north'); slim(123.25, f.len, 22.2, 15.9, 'south');
  for (const [l, r, side] of [[54.25, 58.1, -1], [73.65, 77.5, 1]] as const) {
    const c = (l + r) / 2, eye: P2[] = Array.from({length: 20}, (_, k) => [c + 0.9 * Math.cos(Math.PI * k / 10), 20.85 + 1.45 * Math.sin(Math.PI * k / 10)] as P2), grow = (g: number): P2[] => eye.map(([t, y]) => [c + (t - c) * (0.9 + g) / 0.9, 20.85 + (y - 20.85) * (1.45 + g) / 1.45]);
    const one = box3(c, 0.55, 14.5, 16.05), threes = [box3(c, 2.0, 9.8, 12.0), box3(c, 2.0, 6.0, 7.5)], lows = side < 0 ? [-0.62, 0.62].map(d => box3(c + d, 0.55, 2.75, 4.0)) : [];
    const ring: P2[] = [[l, 0], [r, 0], [r, 25.2], [l, 25.2]], holes = [one, ...threes, ...lows];
    f.face(ring, [...holes.map(h => outline(h)), eye], 0, BRICK); for (const h of holes) f.rim(outline(h), -0.34, 0, BRICK, true); f.rim(eye, -0.6, 0, BRICK, true); f.rim(ring, -DEEP, 0, BRICK, false, (p, q) => p[1] < 0.01 && q[1] < 0.01); backs.push(ring.map(([t, y]) => [t, Math.max(y, 24.6)] as P2));
    f.face(eye, [], -0.6, 'dark'); f.slab(grow(0.24), 0, 0.07, ARCH, [eye]); for (const y of [-0.55, 0, 0.55]) { const w = 0.9 * Math.sqrt(1 - (y / 1.45) ** 2); f.box(c - w, c + w, 20.85 + y - 0.05, 20.85 + y + 0.05, -0.3, -0.2, METAL); }
    f.box(c - 0.7, c + 0.7, 18.85, 19.1, 0, 0.16, STONE);
    single(one); for (const h of threes) group(h, 3); for (const h of lows) single(h); if (side > 0) for (const [d, k] of [[-0.62, 'pink'], [0.62, ANCHOR]] as const) { f.box(c + d - 0.45, c + d + 0.45, 2.6, 4.25, 0, 0.1, 'dark'); f.box(c + d - 0.38, c + d + 0.38, 2.68, 4.17, 0.1, 0.14, k); }
    cellar(c); head(l, r, 25.2);
  }

  // --- the middle: three round porches, great windows, the name ----------------------------------------------------------------------------------------
  {
    const [l, r] = CENTRE, c = (l + r) / 2, y = 19.2, k: Crest = {c, w: 5.5, apex: 21.6}, xs = [c - 4.5, c, c + 4.5];
    const top = xs.map(t => box3(t, 2.9, 14.3, 15.7)), sides = [xs[0], xs[2]].map(t => box3(t, 3.2, 7.95, 12.1)), mid = box3(c, 3.1, 9.75, 12.1), porches = [round(xs[0], 4.3, 0.1, 5.5), round(c, 2.5, 0.1, 4.8), round(xs[2], 4.3, 0.1, 5.5)];
    stretch(l, r, [[r, y], ...crestTop(k, y), [l, y]], [...top, ...sides, mid, ...porches, niche(k, y, 2.0)], 17.8);
    for (const h of top) group(h, 3); for (const h of sides) group(h, 3, STONE, 9.65); group(mid, 3, STONE);
    cornice(l, c - 2.75, y); cornice(c + 2.75, r, y); crest(k, y, 2);
    // the stone relief under the middle window
    f.box(c - 1.7, c + 1.7, 7.5, 8.95, 0, 0.09, STONE); f.box(c - 1.8, c + 1.8, 7.36, 7.5, 0, 0.16, STONE);
    for (let i = 0; i < 9; i++) { const t = c - 1.45 + i * 0.3625, h = 0.86 + 0.14 * ((i * 2) % 3); f.box(t - 0.12, t + 0.12, 7.58, 7.58 + h, 0.09, 0.19, STONE); f.put(new T.IcosahedronGeometry(0.1, 0).translate(t + 0.03 * ((i % 3) - 1), 7.68 + h, 0.16), STONE); }
    const n = f.at(c, 0.07), g = f.at(c + 1, 0.07); b.sign('BEURS VAN BERLAGE', n[0], 13.1, n[1], 0.125, 'gold', 10.3, Math.atan2(-(g[1] - n[1]), g[0] - n[0]));
    for (const [i, h] of porches.entries()) {
      const s = h.y1 - h.w / 2, z = -1.25, d = round(h.t, h.w - 0.5, 0.1, h.y1 - 0.35);
      f.rim(outline(h), z, -0.34, BRICK, true); f.face(outline(h), [], z, BRICK);
      f.face(outline(d), [], z + 0.05, 'glass'); for (let j = 0; j <= (i === 1 ? 2 : 4); j++) { const t = d.t - d.w / 2 + 0.05 + (d.w - 0.1) * j / (i === 1 ? 2 : 4); f.box(t - 0.05, t + 0.05, 0.1, s, z + 0.05, z + 0.12, 'bronze'); } f.box(d.t - d.w / 2, d.t + d.w / 2, s - 0.6, s - 0.42, z + 0.05, z + 0.14, 'bronze');
      f.hood(h, ARCH, 0.42, 0.07); f.slab([[h.t - 0.3, h.y1 - 0.12], [h.t + 0.3, h.y1 - 0.12], [h.t + 0.48, h.y1 + 0.6], [h.t - 0.48, h.y1 + 0.6]], 0, 0.2, STONE);
      f.put(new T.SphereGeometry(0.2, 8, 6).translate(h.t, h.y1 - 0.75, -0.7), 'gold'); f.box(h.t - 0.02, h.t + 0.02, h.y1 - 0.58, h.y1, -0.72, -0.68, 'dark');
      for (const e of [-1, 1]) { const j = h.t + e * h.w / 2, outer = i !== 1 && (i === 0) === (e < 0); f.box(Math.min(j, j + e * (outer ? 0.62 : 0.4)), Math.max(j, j + e * (outer ? 0.62 : 0.4)), s - 0.65, s + 0.1, 0, 0.13, STONE); f.box(Math.min(j, j + e * 0.4), Math.max(j, j + e * 0.4), 0, 0.7, 0, 0.13, STONE); }
      // the stepped stone balustrade that comes down into each outer porch
      if (i !== 1) { const e = i === 0 ? -1 : 1; for (let j = 0; j < 4; j++) { const t = h.t + e * (h.w / 2 - 0.3 - j * 0.5); f.box(t - 0.25, t + 0.25, 0.1, 2.35 - j * 0.42, -0.42, -0.02, STONE); f.box(t - 0.1, t + 0.1, 1.55 - j * 0.42, 1.8 - j * 0.42, -0.02, 0.015, 'dark'); } }
    }
  }

  // --- the north block with its open porch -----------------------------------------------------------------------------------------------------------------
  {
    const r = 8.75, y = 19.7, tiny = [2.95, 4.35, 5.75].map(t => box3(t, 0.5, 16.8, 17.75)), upper = box3(4.35, 3.1, 13.0, 14.75), great = box3(4.35, 3.1, 7.65, 11.2), arch = round(4.5, 4.1, 0.1, 5.3);
    stretch(0, r, flat(0, r, y), [...tiny, upper, great, arch], 18.8); for (const h of tiny) single(h); group(upper, 3); group(great, 3, STONE, 9.45);
    f.rim(outline(arch), -1.25, -0.34, BRICK, true); f.face(outline(arch), [], -1.25, BRICK); f.face(outline(round(4.8, 2.5, 0.1, 3.6)), [], -1.19, 'dark'); f.hood(arch, ARCH, 0.42, 0.07); f.slab([[4.2, 5.2], [4.8, 5.2], [4.98, 5.9], [4.02, 5.9]], 0, 0.2, STONE);
    for (const e of [-1, 1]) { const j = 4.5 + e * 2.05; f.box(Math.min(j, j + e * 0.5), Math.max(j, j + e * 0.5), 2.55, 3.35, 0, 0.13, STONE); f.box(Math.min(j, j + e * 0.4), Math.max(j, j + e * 0.4), 0, 0.7, 0, 0.13, STONE); }
    for (let j = 0; j < 4; j++) { const t = 6.25 - j * 0.5; f.box(t - 0.25, t + 0.25, 0.1, 2.1 - j * 0.4, -0.42, -0.02, STONE); }
    f.box(0, r, y - 1.0, y - 0.82, 0, 0.1, STONE); f.dentils(0, r, y - 0.82, y - 0.45, 0.55, 0.5, 0.26, BRICK); f.run([[0, y - 0.45], [0.32, y - 0.45], [0.55, y - 0.15], [0.55, y + 0.05], [0, y + 0.05]], -0.4, r, STONE);
    const l = r, e = 12.15, ts = [9.35, 10.45, 11.55], rows = ts.flatMap(t => [box3(t, 0.5, 11.9, 13.05), box3(t, 0.5, 8.35, 9.5)]), three = box3(10.45, 2.4, 4.0, 5.6), top = box3(10.9, 0.5, 14.2, 14.9);
    stretch(l, e, flat(l, e, CORNICE), [...rows, three, top], 15.9); for (const h of [...rows, top]) single(h); group(three, 3); cellar(10.45);
    f.box(l, e, CORNICE - 0.5, CORNICE - 0.1, 0, 0.16, BRICK); f.box(l, e, CORNICE - 0.1, CORNICE + 0.1, 0, 0.26, STONE); for (let i = 0; i < 7; i++) { const t = l + 0.35 + i * 0.45; f.box(t - 0.1, t + 0.1, CORNICE + 0.1, CORNICE + 0.75, -0.25, 0.05, STONE); } f.box(l, e, CORNICE + 0.75, CORNICE + 0.95, -0.35, 0.15, STONE);
  }

  for (const t of [12.15, ...SHOP.slice(0, 5), ...SOUTH.slice(0, 6), 123.25]) pipe(t, CORNICE);
  for (const t of [58.1, 73.65]) pipe(t, 19.0);
  // backs that show over the roofs
  const turned = new Front(b, f.at(f.len, -DEEP), f.at(0, -DEEP));
  for (const r of backs) { const ys = r.map(q => q[1]); if (Math.max(...ys) - Math.min(...ys) > 0.1) turned.face(r.map(([t, y]) => [f.len - t, y] as P2).reverse(), [], 0, BRICK); }
}
