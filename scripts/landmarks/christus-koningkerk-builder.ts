import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {deck, opening, rect, solidBox, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './christus-koningkerk-footprints.json';

/**
 * Christus Koningkerk (1958), James Wattstraat: a long low brick wall with battlements, a taller ribbed hall behind it with nine narrow windows, a
 * glass hall behind concrete pillars on the square and three folded brick towers joined by round arches. The rectory stands on the far side of
 * the square; the flats behind (2022) have the same register number. Street side, square and east side are measured on panoramas laid flat, the
 * rest on the register, the national height scan and street photos. The flats are newer than the scan: their height comes from the photos.
 *
 * Axes: `u` along the street (north-east), `v` away from it; y = 0 is the pavement, 3.75 m below NAP.
 */
const C = {brick: 'brick', flats: 'greyBrick', stone: 'stone', white: 'white', glass: 'glass', dark: 'dark', tile: 'slate', flat: 'concrete', cream: 'pink', iron: 'ochre'} as const;
const L = 46.7, DEEP = 27.65, LOW = 5.55, N0 = 3.4, N1 = 44.3, NV0 = 10, NV1 = 23.9, NAVE = 13.35;

export function buildChristusKoningkerk(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall, sheet} = turned(deepFoot(tools), source.anchorRD, [123501.06, 484964.55], 316);
  const lid = (y: number, c: Col, ...p: P2[]) => deck(b, p.map(q => at(...q)), y, c), box4 = (u0: number, u1: number, v0: number, v1: number): P2[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  /** Coping laid in long and short blocks, like low battlements. */
  const coping = (f: Front, y: number, t0 = 0, t1 = f.len, c: Col = C.stone) => { f.prism(rect(t0, t1, y - 0.02, y + 0.12), -0.3, 0.09, c); const n = Math.round((t1 - t0) / 1.02), p = (t1 - t0) / n; for (let i = 0; i < n; i++) solidBox(f, t0 + i * p, t0 + (i + 0.62) * p, y + 0.1, y + 0.29, -0.3, 0.14, c); };
  const steel = (f: Front, h: Hole, lights = 1, transoms: number[] = []) => { f.glaze(h, {frame: C.dark, glass: C.glass, depth: 0.12, lights, transoms, bar: 0.08, rail: true}); f.surround(h, C.dark, 0.07, 0.055); };
  const pale = (f: Front, h: Hole, lights = 1, transoms: number[] = []) => { f.glaze(h, {frame: C.white, glass: C.glass, depth: 0.1, lights, transoms, bar: 0.09, rail: true}); f.box(h.t - h.w / 2 - 0.06, h.t + h.w / 2 + 0.06, h.y0 - 0.1, h.y0 + 0.03, -0.05, 0.08, C.white); };
  const grate = (f: Front, h: Hole) => { f.blind(h, C.dark, 0.18); f.box(h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05, h.y1, h.y1 + 0.1, -0.04, 0.05, C.stone); for (let i = 1; i < 5; i++) f.box(h.t - h.w / 2 + i * h.w / 5 - 0.02, h.t - h.w / 2 + i * h.w / 5 + 0.02, h.y0, h.y1, -0.1, -0.06, C.stone); };

  // ==== Street wall (t runs from u = -5.5)
  {
    const f = wall([-5.5, 0], [L, 0]), s = 5.5, wins = [[7.1, 8.4], [11.6, 12.9], [15.4, 16.7], [19.2, 20.5]].map(([p, q]) => opening(p + s, q + s, 2.45, 4.05)), high = opening(34.6 + s, 35.9 + s, 3.1, 4.65), late = opening(43.4 + s, 44.4 + s, 1.75, 3), big = opening(37.7 + s, 41.7 + s, 2.2, 4.6);
    const low = [34.1, 35.8, 37.55, 39.3, 41.05].map(q => opening(q + s, q + 1.3 + s, 0.42, 1.05)), door = opening(1.15 + s, 2.45 + s, 0.3, 2.7);
    f.wall(rect(0, f.len, 0, LOW), [...wins, high, late, big, ...low, door], C.brick, 0, 0.3); [...wins, high, late].forEach(h => steel(f, h)); low.forEach(h => grate(f, h));
    f.glaze(big, {frame: C.stone, glass: C.glass, depth: 0.3, lights: 8, bar: 0.12, rail: true}); f.surround(big, C.stone, 0.25, 0.28); f.box(big.t - 2.25, big.t + 2.25, big.y0 - 0.22, big.y0 + 0.05, -0.05, 0.3, C.stone);
    for (let i = 1; i < 8; i++) f.box(big.t - 2 + i * 0.5 - 0.05, big.t - 2 + i * 0.5 + 0.05, big.y0, big.y1, -0.2, 0.18, C.stone);
    // side door under a heavy concrete hood
    f.blind(door, C.dark, 0.25); f.box(door.t - 0.02, door.t + 0.02, 0.35, 2.65, -0.26, -0.2, C.stone); f.surround(door, C.stone, 0.4, 0.12); const m = door.t, y = 4.15;
    solidBox(f, m - 1.75, m + 1.75, y, y + 0.18, -0.02, 1.15, C.stone); for (const q of [-1, 1]) f.run([[0, 3.1], [1.15, 2.85], [1.15, y], [0, y]], m + q * 1.62 - 0.13, m + q * 1.62 + 0.13, C.stone); f.box(m - 0.45, m + 0.45, 3.1, 4.1, -0.02, 0.08, C.stone);
    solidBox(f, m - 1.5, m + 1.5, -0.02, 0.14, 0, 1.1, C.stone); solidBox(f, m - 1.05, m + 1.05, 0, 0.35, -0.1, 0.6, C.stone);
    f.box(m - 0.52, m - 0.38, 4.42, 5.4, -0.01, 0.06, C.stone); f.box(m - 0.85, m - 0.05, 4.95, 5.08, -0.01, 0.05, C.stone); coping(f, LOW);
  }
  // ==== East side, back and roof of the low part
  {
    const f = wall([L, 0], [L, DEEP]), wins = [[1.2, 2.1], [2.5, 3.4], [6.9, 7.8], [10.4, 11.3]].map(([p, q]) => opening(p, q, 3.7, 4.75)), a = opening(1.65, 2.85, 0.1, 2.45), d = opening(3.45, 4.35, 0.1, 2.25), store = opening(13.4, 15, 1.35, 3.3), low = [7.8, 9.6, 12, 13.9].map(q => opening(q, q + 1.25, 0.15, 0.75));
    f.wall(rect(0, f.len, 0, LOW), [...wins, a, d, store, ...low], C.brick, 0, 0.2); wins.forEach(h => steel(f, h)); low.forEach(h => grate(f, h)); for (const h of [a, d, store]) f.blind(h, C.dark, 0.16); f.surround(d, C.stone, 0.2, 0.06); f.box(store.t - 0.02, store.t + 0.02, 1.4, 3.25, -0.17, -0.12, C.stone); coping(f, LOW);
    const g = wall([L, DEEP], [0, DEEP]), high = Array.from({length: 7}, (_, i) => opening(5 + i * 5.6, 6 + i * 5.6, 3.3, 4.6)); g.wall(rect(0, g.len, 0, LOW), high, C.brick, 0, 0.2); high.forEach(h => steel(g, h)); coping(g, LOW);
    lid(LOW, C.flat, ...box4(0, L, 0, NV0)); lid(LOW, C.flat, ...box4(0, L, NV1, DEEP)); lid(LOW, C.flat, ...box4(0, N0, NV0, NV1)); lid(LOW, C.flat, ...box4(N1, L, NV0, NV1));
    const c = wall([37.6, 25.7], [38.9, 25.7]); solidBox(c, 0, 1.3, LOW, 15.3, -1.3, 0, C.brick); solidBox(c, -0.06, 1.36, 15.2, 15.36, -1.36, 0.06, C.stone);
    const r = wall([10, 2.2], [25.4, 2.2]); solidBox(r, 0, r.len, LOW, 6.4, -5.8, 0, C.flat);
  }
  // ==== Lantern on the roof: rounded concrete with three large panes
  {
    const f = wall([28, 3.6], [31.8, 3.6]), body = [[0, LOW], [3.8, LOW], [3.8, 8.5], [3.62, 8.95], [3.2, 9.15], [0.6, 9.15], [0.18, 8.95], [0, 8.5]] as P2[], panes = [0.95, 2.85].map(t => ({t, w: 1.5, y0: 6, y1: 8.75, rise: 0.3} as Hole));
    f.wall(body, panes, C.stone, 0, 0.15); panes.forEach(h => f.glaze(h, {frame: C.dark, glass: C.glass, depth: 0.12, lights: 1, bar: 0.07, rail: true})); f.rim(body, -3.3, 0, C.stone); const back = wall([31.8, 6.9], [28, 6.9]); back.face(body, [], 0, C.stone);
  }
  // ==== Ribbed hall with its tall windows
  {
    const span = N1 - N0, wins = Array.from({length: 9}, (_, i) => 4.55 + i * 4.06);
    for (const front of [true, false]) {
      const f = front ? wall([N0, NV0], [N1, NV0]) : wall([N1, NV1], [N0, NV1]), ts = front ? wins : wins.map(t => span - t), holes = ts.map(t => opening(t - 0.4, t + 0.4, LOW + 0.1, 12.3));
      f.wall(rect(0, span, LOW, NAVE), holes, C.brick, 0, 0.22); holes.forEach(h => f.glaze(h, {frame: C.dark, glass: C.glass, depth: 0.2, lights: 1, transoms: [6.9, 8.25, 9.6, 10.95], bar: 0.06, rail: true}));
      for (const t of ts) { f.box(t - 0.5, t + 0.5, 12.35, NAVE + 0.3, -0.04, 0.12, C.cream); solidBox(f, t - 0.62, t + 0.62, NAVE + 0.28, NAVE + 0.44, -0.6, 0.5, C.stone); }
      const ribs = [0.12, 1.35, 2.6, ...ts.flatMap(t => [t - 0.75, t + 0.75, t + 2.03]), span - 0.12].filter(t => t > 0.1 && t < span - 0.05).sort((p, q) => p - q); for (const t of ribs) f.box(t - 0.12, t + 0.12, LOW, 12.95, -0.01, 0.16, C.brick);
      f.box(0, span, 12.95, NAVE, -0.01, 0.17, C.brick); for (const t of ts) f.box(t + 1.45, t + 1.55, LOW, 13, -0.02, 0.12, C.iron);
    }
    for (const east of [true, false]) {
      const f = east ? wall([N1, NV0], [N1, NV1]) : wall([N0, NV1], [N0, NV0]), w = f.len, slit = east ? [] : [opening(w / 2 - 0.4, w / 2 + 0.4, LOW + 0.3, 12.6)]; f.wall(rect(0, w, LOW, NAVE), slit, C.brick, 0, 0.22); slit.forEach(h => f.glaze(h, {frame: C.dark, glass: C.glass, depth: 0.2, lights: 1, transoms: [7.2, 8.55, 9.9, 11.25], bar: 0.06, rail: true}));
      for (let i = 0; i <= 10; i++) { const t = 0.13 + i * (w - 0.26) / 10; if (east || Math.abs(t - w / 2) > 0.6) f.box(t - 0.13, t + 0.13, LOW, 12.95, -0.01, 0.16, C.brick); } f.box(0, w, 12.95, NAVE, -0.01, 0.17, C.brick);
      if (!east) for (const s of [-1, 1]) f.box(w / 2 + s * 0.55 - 0.12, w / 2 + s * 0.55 + 0.12, LOW, 12.95, -0.01, 0.16, C.brick);
    }
    const m = (NV0 + NV1) / 2, R = 14.55, g = 0.32, e = NAVE, p: P2[] = [[N0 - g, NV0 - g], [N1 + g, NV0 - g], [N1 + g, NV1 + g], [N0 - g, NV1 + g]], h: P2[] = [[N0 + 4, m], [N1 - 4, m]], y = (q: P2, k: number) => [...q, k] as [number, number, number];
    sheet([y(p[0], e), y(p[1], e), y(h[1], R), y(h[0], R)], C.flat, 0.14); sheet([y(p[2], e), y(p[3], e), y(h[0], R), y(h[1], R)], C.flat, 0.14); sheet([y(p[1], e), y(p[2], e), y(h[1], R)], C.flat, 0.14); sheet([y(p[3], e), y(p[0], e), y(h[0], R)], C.flat, 0.14);
  }
  // ==== Glass hall behind the concrete pillars on the square
  {
    const f = wall([-5.5, 21.2], [-5.5, 0]), len = f.len, posts = [0.28, 4.6, 9, 13.4, 17.8];
    for (const t of posts) solidBox(f, t - 0.28, t + 0.28, 0, 5.1, -0.55, 0, C.stone); solidBox(f, 0, len - 0.08, 5.05, LOW + 0.3, -0.55, 0.05, C.stone); coping(f, LOW + 0.3);
    f.patch(0, len, 0, 0.45, -0.75, C.stone); for (const [o, y] of [[0.75, 0.15], [0.35, 0.3], [-0.05, 0.45]]) solidBox(f, 0, 17.8, -0.02, y, -0.8, o, C.stone);
    const glazed = f.sub([0, -0.8], [len, -0.8]), bays: [number, number][] = [[0.05, 4.55], [4.65, 8.95], [9.05, 13.35], [13.45, 17.75]]; for (const [p, q] of bays) glazed.glaze(opening(p, q, 0.45, 4.95), {frame: C.dark, glass: C.glass, depth: 0.02, lights: Math.round((q - p) / 1.08), transoms: [3.05], bar: 0.09, rail: true});
    const last = [opening(18.7, 20, 0.45, 2.85), opening(18.7, 20, 3.1, 4.7)]; f.wall(rect(18.08, len - 0.1, 0, 5.05), last, C.brick, -0.3, 0.12); for (const h of last) f.glaze(h, {frame: C.dark, glass: C.glass, depth: 0.1, lights: 2, bar: 0.09, rail: true}, -0.3);
    for (const s of [-1, 1]) sheet([[s < 0 ? -4.7 : 0, 1.28, 4.95], [s < 0 ? -4.7 : 0, 21.12, 4.95], [-2.35, 21.12, 7], [-2.35, 1.28, 7]], C.glass, 0.06); for (let i = 0; i <= 18; i++) for (const s of [-1, 1]) { const v = 1.38 + i * 1.09, u = s < 0 ? -4.7 : 0; sheet([[u, v - 0.03, 5.02], [u, v + 0.03, 5.02], [-2.35, v + 0.03, 7.07], [-2.35, v - 0.03, 7.07]], C.iron, 0.05); }
    const g = wall([-4.7, 1.2], [0, 1.2]); g.face([[0, 4.95], [4.7, 4.95], [2.35, 7]], [], 0.02, C.iron); const k = wall([0, 21.2], [-4.7, 21.2]); k.face([[0, 4.95], [4.7, 4.95], [2.35, 7]], [], 0.02, C.iron);
    const w = wall([0, DEEP], [0, 0]); w.patch(0, w.len, 0, LOW, 0, C.brick); coping(w, LOW, 0, DEEP - 21.3); const n = wall([0, 21.25], [-5.5, 21.25]); n.patch(0, n.len, 0, 5.05, 0, C.dark);
  }
  // ==== Three folded towers with two barrel arches
  {
    const TOP = 17.1, W0 = -8.1, W1 = -5.45, M = (W0 + W1) / 2, pier = (r: P2[]) => { r.forEach((p, i) => { const f = wall(p, r[(i + 1) % r.length]); f.patch(0, f.len, 0, TOP, 0, C.brick); f.box(0, f.len, TOP - 0.02, TOP + 0.1, -0.05, 0.05, C.stone); }); lid(TOP + 0.06, C.stone, ...r); };
    // rings run the way a viewer outside sees them, left to right
    pier([[W0, -2.5], [M, -1.85], [W1, -2.5], [W1, -1.7], [M, -1.05], [W0, -1.7]]); pier([[W0, 0.15], [M, -0.35], [W1, 0.15], [W1, 0.85], [M, 1.35], [W0, 0.85]]); pier([[W0, 3.1], [M, 2.45], [W1, 3.1], [W1, 3.9], [M, 3.25], [W0, 3.9]]);
    for (const c of [2.35, -0.95]) {
      const f = wall([W0, c], [W0, c - 1]), R = 1.3, n = 12, arc = (r: number) => Array.from({length: n + 1}, (_, i) => [-r * Math.cos(Math.PI * i / n), TOP + 0.02 + r * Math.sin(Math.PI * i / n)] as P2), ring = [...arc(R), ...arc(R - 0.18).reverse()].reverse(); f.prism(ring, -(W1 - W0) - 0.05, 0.05, C.stone);
    }
    const slab = (v0: number, v1: number, y: number) => { const f = wall([M - 0.75, v0], [M + 0.75, v0]); solidBox(f, 0, 1.5, y, y + 0.22, -(v1 - v0), 0, C.stone); };
    slab(1.2, 2.6, 12.9); slab(1.2, 2.6, 9.6); slab(-1.2, -0.2, 13.4); slab(-1.2, -0.2, 7.2);
    const [x, z] = at(M, 0.5); b.add(new T.CylinderGeometry(0.05, 0.07, 4, 6), C.iron, x, TOP + 2, z); const f = wall([M, 1.5], [M, -0.5]); f.box(0.45, 1.55, TOP + 3.1, TOP + 3.24, -0.05, 0.05, C.iron); f.put(new T.TorusGeometry(0.28, 0.035, 5, 12).translate(1, TOP + 2.1, 0), C.iron);
  }

  // ==== Rectory across the square: two storeys under a dark mansard with dormers
  {
    const U0 = -22.15, U1 = -6.85, V0 = 21.2, V1 = 31.7, G = 6.1, ring: [P2, P2][] = [[[U0, V0], [U1, V0]], [[U1, V0], [U1, V1]], [[U1, V1], [U0, V1]], [[U0, V1], [U0, V0]]];
    ring.forEach(([p, q], i) => {
      const f = wall(p, q), up = i === 0 ? [1.5, 4.5, 6.9, 9.4, 12.4].map(t => opening(t - 0.55, t + 0.55, 3.75, 5.2)) : i === 1 ? [opening(8, 9.1, 3.75, 5.2)] : i === 2 ? [2, 5.2, 8.4].map(t => opening(t, t + 1.1, 3.75, 5.2)) : [opening(8.1, 9, 3.9, 5.1), opening(3.9, 5.1, 3.2, 5.4)], down = i === 0 ? [[0.8, 3.2], [5.4, 7.8], [10.4, 12.8]].map(([a, z]) => opening(a, z, 0.95, 2.75)) : i === 2 ? [] : i === 3 ? [opening(1.8, 2.8, 1, 2.6)] : [];
      const door = i === 0 ? [opening(3.9, 4.8, 0.1, 2.5)] : []; f.wall(rect(0, f.len, 0, G), [...up, ...down, ...door], C.brick, 0, 0.16); [...up, ...down].forEach(h => pale(f, h, h.w > 2 ? 3 : h.w > 1.05 ? 2 : 1, h.w > 2 ? [2.25] : [])); door.forEach(h => { f.blind(h, C.dark, 0.14); f.surround(h, C.white, 0.09, 0.04); }); solidBox(f, -0.1, f.len + 0.1, G - 0.2, G, -0.1, 0.25, C.white);
      if (i === 3) f.box(3.6, 5.4, 2.9, 3.06, -0.02, 0.25, C.stone);
      if (i === 0) for (const t of [3, 7.3, 11.6]) { const d = f.sub([t - 0.75, -0.55], [t + 0.75, -0.55]), h = opening(0.1, 1.4, 6.95, 7.9); d.wall(rect(0, 1.5, 6.75, 8.05), [h], C.stone, 0, 0.1); d.glaze(h, {frame: C.white, glass: C.glass, depth: 0.09, lights: 2, bar: 0.08, rail: true}); for (const [k, s] of [[0, -1], [1.5, 1]] as const) { const v = [[k, 6.75, 0], [k, 8.05, 0], [k, 8.05, -0.9]] as [number, number, number][]; d.tris(s < 0 ? v : [v[0], v[2], v[1]], C.stone); } solidBox(d, -0.12, 1.62, 8.03, 8.15, -1, 0.15, C.flat); }
    });
    const s = 1.4, K = 8.2, R = 9.15, out: P2[] = [[U0, V0], [U1, V0], [U1, V1], [U0, V1]], inn: P2[] = [[U0 + s, V0 + s], [U1 - s, V0 + s], [U1 - s, V1 - s], [U0 + s, V1 - s]], m = (V0 + V1) / 2, rid: P2[] = [[U0 + 4.5, m], [U1 - 4.5, m]], p3 = (q: P2, y: number) => [...q, y] as [number, number, number];
    out.forEach((p, i) => { const j = (i + 1) % 4; sheet([p3(p, G), p3(out[j], G), p3(inn[j], K), p3(inn[i], K)], C.tile); });
    sheet([p3(inn[0], K), p3(inn[1], K), p3(rid[1], R), p3(rid[0], R)], C.tile); sheet([p3(inn[1], K), p3(inn[2], K), p3(rid[1], R)], C.tile); sheet([p3(inn[2], K), p3(inn[3], K), p3(rid[0], R), p3(rid[1], R)], C.tile); sheet([p3(inn[3], K), p3(inn[0], K), p3(rid[0], R)], C.tile);
    // low wing along the side street, with a broad chimney
    const A = -16.8, B = 40.75, w = wall([U0, B], [U0, V1]), hw = [1.1, 3.1, 5.1, 7.1].map(t => opening(t, t + 1.15, 1.35, 2.5)); w.wall(rect(0, w.len, 0, 3.7), hw, C.brick, 0, 0.14); hw.forEach(h => pale(w, h)); const e = wall([A, V1], [A, B]), he = [1.5, 4, 6.5].map(t => opening(t, t + 1.15, 1.35, 2.5)); e.wall(rect(0, e.len, 0, 3.7), he, C.brick, 0, 0.14); he.forEach(h => pale(e, h)); const n = wall([A, B], [U0, B]); n.patch(0, n.len, 0, 3.7, 0, C.brick);
    for (const f of [w, e, n]) solidBox(f, -0.1, f.len + 0.1, 3.5, 3.72, 0.005, 0.18, C.white); lid(3.7, C.flat, ...box4(U0, A, V1, B)); const c = wall([-19.6, 32.2], [-17.9, 32.2]); solidBox(c, 0, 1.7, 3.7, 8.2, -0.8, 0, C.brick); solidBox(c, -0.05, 1.75, 8.1, 8.25, -0.85, 0.05, C.stone);
  }

  // ==== Flats behind the church (2022)
  {
    const tall = 10, mid = 6.6, X0 = -6.85, X1 = 32.1, X2 = 46.75, Y0 = 30.1, Y1 = 40.25, Y2 = 59.85, floors = [0.6, 3.75, 6.85];
    const flat = (p: P2, q: P2, top: number, pitch: number, from = 0, balconies = false, rows = floors) => {
      const f = wall(p, q), n = pitch ? Math.floor((f.len - 1.4) / pitch) : 0, g = n ? (f.len - n * pitch) / 2 : 0, wins = Array.from({length: n}, (_, i) => g + (i + 0.5) * pitch).flatMap((t, i) => rows.filter(y => y > from && y + 1.7 < top).map((y, k) => ({h: opening(t - 0.55, t + 0.55, balconies && k && (i + k) % 3 === 0 ? y - 0.45 : y + 0.1, y + 1.75), rail: balconies && k > 0 && (i + k) % 3 === 0})));
      f.wall(rect(0, f.len, from, top), wins.map(w => w.h), C.flats, 0, 0.16); f.prism(rect(0, f.len, top - 0.02, top + 0.08), -0.3, 0.04, C.dark);
      for (const {h, rail} of wins) { f.glaze(h, {frame: C.dark, glass: C.glass, depth: 0.12, lights: 2, transoms: [h.y1 - 0.55], bar: 0.08, rail: true}); if (rail) { const y = h.y0 - 0.12; solidBox(f, h.t - 1.1, h.t + 1.1, y, y + 0.12, 0, 1.1, C.iron); for (const [a, z, o0, o1] of [[-1.1, 1.1, 1.05, 1.1], [-1.1, -1.05, 0, 1.1], [1.05, 1.1, 0, 1.1]]) { solidBox(f, h.t + a, h.t + z, y + 1.05, y + 1.12, o0, o1, C.iron); } for (let i = 0; i <= 14; i++) solidBox(f, h.t - 1.09 + i * 0.153, h.t - 1.06 + i * 0.153, y + 0.1, y + 1.07, 1.06, 1.09, C.iron); for (const s of [-1.08, 1.05]) for (let i = 0; i < 6; i++) solidBox(f, h.t + s, h.t + s + 0.03, y + 0.1, y + 1.07, 0.1 + i * 0.16, 0.13 + i * 0.16, C.iron); } }
    };
    flat([X2, Y0], [X2, Y2], tall, 2.7, 0, true); flat([X2, Y2], [X1, Y2], tall, 2.7, 0, true); flat([X1, Y2], [X1, Y1], tall, 2.9); flat([X1, Y1], [X1, Y0], tall, 0, mid - 0.05); flat([X1, Y0], [X2, Y0], tall, 0); lid(tall, C.flat, ...box4(X1, X2, Y0, Y2)); lid(mid, C.flat, ...box4(X0, X1, Y0, Y1));
    flat([X0, Y0], [X1, Y0], mid, 4.6); flat([X1, Y1], [X0, Y1], mid, 3.1); flat([X0, Y1], [X0, Y0], mid, 3.2);
  }
}
