/**
 * Nationaal Holocaustmuseum, Plantage Middenlaan 27, with the former Hervormde Kweekschool on its left (1907/1932, restored 2024 by Office
 * Winhov) and Aldo van Eyck's coloured Hubertushuis (Moederhuis) on its right, all under one model as before.
 *
 * Plan: BAG pands 0363100012165551 and 0363100012247157; depths and roof levels behind the street: 3DBAG LoD2.2. Every front dimension is
 * read from Gemeente Amsterdam panoramas (CC BY 4.0): b_20241210_1246_Track19_Sphere_00084, _00086, _00088, _00092 and
 * b_20241210_1246_Track20_Sphere_00117, _00120, _00122, _00126, _00130 (2024-12-10, no leaves), recording_2025-06-19_04-38-42_01213
 * (sunlit colours, green awnings out). Native metres: x along the street to the viewer's right, z towards the street, y up.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, type Col, type Hole, type P2} from './masonry-front-kit';

const hole = (x0: number, x1: number, y0: number, y1: number, rise = 0): Hole => ({t: (x0 + x1) / 2, w: x1 - x0, y0, y1, rise});

/** Single-stroke letters on a unit square: the capitals of the school's name and the letters of the museum's own sign. */
const oval = (x: number, y: number, rx: number, ry: number, a0 = 0, a1 = 360, n = 8): P2[] => Array.from({length: n + 1}, (_, k) => { const a = (a0 + (a1 - a0) * k / n) * Math.PI / 180; return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; });
const GLYPHS: Readonly<Record<string, P2[][]>> = {
  H: [[[0, 0], [0, 1]], [[0.6, 0], [0.6, 1]], [[0, 0.5], [0.6, 0.5]]], E: [[[0.5, 0], [0, 0], [0, 1], [0.5, 1]], [[0, 0.52], [0.44, 0.52]]],
  R: [[[0, 0], [0, 1], [0.38, 1], [0.55, 0.88], [0.55, 0.62], [0.38, 0.5], [0, 0.5]], [[0.3, 0.5], [0.58, 0]]], V: [[[0, 1], [0.3, 0], [0.6, 1]]],
  O: [oval(0.32, 0.5, 0.32, 0.5)], M: [[[0, 0], [0, 1], [0.36, 0.35], [0.72, 1], [0.72, 0]]], D: [[[0, 0], [0, 1], [0.3, 1], [0.58, 0.78], [0.58, 0.22], [0.3, 0], [0, 0]]],
  K: [[[0, 0], [0, 1]], [[0.55, 1], [0, 0.42]], [[0.18, 0.6], [0.58, 0]]], W: [[[0, 1], [0.2, 0], [0.42, 0.8], [0.64, 0], [0.84, 1]]],
  S: [[[0.5, 0.86], [0.34, 1], [0.14, 1], [0, 0.84], [0.04, 0.62], [0.46, 0.4], [0.52, 0.18], [0.36, 0], [0.12, 0], [0, 0.14]]],
  C: [oval(0.32, 0.5, 0.32, 0.5, 50, 310)], L: [[[0, 1], [0, 0], [0.48, 0]]], N: [[[0, 0], [0, 1], [0.6, 0], [0.6, 1]]],
  a: [oval(0.26, 0.33, 0.26, 0.33), [[0.52, 0.66], [0.52, 0]]], t: [[[0.16, 0.95], [0.16, 0.08], [0.36, 0]], [[0, 0.66], [0.36, 0.66]]], i: [[[0.06, 0], [0.06, 0.66]], [[0.06, 0.88], [0.06, 1]]],
  o: [oval(0.28, 0.33, 0.28, 0.33)], n: [[[0, 0], [0, 0.66]], [[0, 0.5], [0.2, 0.66], [0.42, 0.56], [0.46, 0]]], l: [[[0.06, 0], [0.06, 1]]], e: [[[0, 0.36], [0.52, 0.36], [0.44, 0.6], [0.24, 0.66], [0.04, 0.5], [0.04, 0.16], [0.24, 0], [0.5, 0.1]]],
  c: [oval(0.28, 0.33, 0.28, 0.33, 50, 310)], u: [[[0, 0.66], [0, 0.14], [0.2, 0], [0.46, 0.16]], [[0.46, 0.66], [0.46, 0]]],
  s: [[[0.42, 0.56], [0.22, 0.66], [0.04, 0.54], [0.08, 0.38], [0.38, 0.28], [0.42, 0.1], [0.22, 0], [0, 0.1]]], m: [[[0, 0], [0, 0.66]], [[0, 0.5], [0.18, 0.66], [0.36, 0.52], [0.36, 0]], [[0.36, 0.5], [0.54, 0.66], [0.72, 0.52], [0.72, 0]]],
};
const glyphWidth = (ch: string) => ch === ' ' ? 0.4 : Math.max(...GLYPHS[ch].flat().map(p => p[0]));
/** `text` from t0 to t1, its capitals `h` high, as thin strokes standing on the wall at depth `o`. */
function strokeLetters(f: Front, text: string, t0: number, t1: number, y: number, h: number, o: number, c: Col, w = 0.13) {
  const gap = 0.24, total = [...text].reduce((s, ch) => s + glyphWidth(ch) + gap, -gap), k = (t1 - t0) / total;
  let x = t0;
  for (const ch of text) {
    for (const line of GLYPHS[ch] ?? []) for (let i = 1; i < line.length; i++) {
      const p: P2 = [x + line[i - 1][0] * k, y + line[i - 1][1] * h], q: P2 = [x + line[i][0] * k, y + line[i][1] * h], l = Math.hypot(q[0] - p[0], q[1] - p[1]), r = w * h / 2;
      const ux = (q[0] - p[0]) / l * r, uy = (q[1] - p[1]) / l * r;
      f.face([[p[0] - ux + uy, p[1] - uy - ux], [q[0] + ux + uy, q[1] + uy - ux], [q[0] + ux - uy, q[1] + uy + ux], [p[0] - ux - uy, p[1] - uy + ux]], [], o, c);
    }
    x += (glyphWidth(ch) + gap) * k;
  }
}

export function buildNationalHolocaustMuseum(b: BuildingTools) {
  /** A closed block on a plan ring [x, z]. */
  const mass = (ring: P2[], y0: number, y1: number, wall: Col, top: Col) => {
    const r = ring.map(p => new T.Vector2(...p)); if (T.ShapeUtils.area(r) > 0) r.reverse();
    r.forEach((p, i) => { const q = r[(i + 1) % r.length], f = new Front(b, [p.x, p.y], [q.x, q.y]); f.patch(0, f.len, y0, y1, 0, wall); });
    for (const [y, c, up] of [[y1, top, true], [y0, wall, false]] as const) for (const t of T.ShapeUtils.triangulateShape(r, [])) {
      const v = t.map(i => [r[i].x, y, r[i].y] as [number, number, number]);
      if (up) roof(b, v, c); else { const ny = (v[1][2] - v[0][2]) * (v[2][0] - v[0][0]) - (v[1][0] - v[0][0]) * (v[2][2] - v[0][2]); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute((ny >= 0 ? [v[0], v[2], v[1]] : v).flat(), 3)); g.computeVertexNormals(); b.add(g, c); }
    }
  };
  const block = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, wall: Col, top: Col = wall) => mass([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1, wall, top);
  /** A front wall `th` thick with its openings cut in, its edges closed. */
  const slabWall = (f: Front, ring: P2[], holes: Hole[], c: Col, o: number, th: number, depth = 0.24) => { f.wall(ring, holes, c, o, depth); f.rim(ring, o - th, o, c); };

  school(b, slabWall); wing(b, block, slabWall); hubertus(b, mass, block, slabWall); garden(b, block);
}

type SlabWall = (f: Front, ring: P2[], holes: Hole[], c: Col, o: number, th: number, depth?: number) => void;
type Block = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, wall: Col, top?: Col) => void;
type Mass = (ring: P2[], y0: number, y1: number, wall: Col, top: Col) => void;

/** Hervormde Kweekschool: red-brown brick with cream blocks and bands, two stepped-shouldered gables, a zinc mansard. */
function school(b: BuildingTools, slabWall: SlabWall) {
  const X0 = -22.43, X1 = -4.39, Z = 22.88, BACK = 8.3, EAVE = 10.3, RIDGE = 14.6;
  const f = new Front(b, [0, Z], [1, Z]);   // t is native x
  /** Heavy timber cross, then thin bars in every light. */
  const sash = (h: Hole, o: number, cols: number, rows: number[], glass: Col = 'glass') => {
    const z = o - 0.24, a = h.t - h.w / 2, ys = [h.y0, ...rows, h.y1], cw = h.w / cols;
    f.face(outline(h), [], z, glass);
    const inner = {...h, w: h.w - 0.2, y0: h.y0 + 0.1, y1: h.y1 - 0.1}; f.face(outline(h), [outline(inner)], z + 0.1, 'frame'); f.rim(outline(inner), z, z + 0.1, 'frame', true);
    for (let i = 1; i < cols; i++) f.box(a + i * cw - 0.08, a + i * cw + 0.08, h.y0 + 0.1, h.y1 - 0.1, z, z + 0.13, 'frame');
    for (const y of rows) f.box(a + 0.1, a + h.w - 0.1, y - 0.07, y + 0.07, z, z + 0.115, 'frame');
    for (let i = 0; i < cols; i++) { const t = a + (i + 0.5) * cw; f.patch(t - 0.025, t + 0.025, h.y0 + 0.1, h.y1 - 0.1, z + 0.05, 'dark'); }
    for (let j = 1; j < ys.length; j++) { const y = (ys[j - 1] + ys[j]) / 2; f.patch(a + 0.1, a + h.w - 0.1, y - 0.025, y + 0.025, z + 0.055, 'dark'); }
  };
  /** Cream blocks up the jambs, a brick flat arch with three cream stones over it and a cream sill. */
  const dress = (h: Hole, o: number, n: number, sill = true) => {
    const a = h.t - h.w / 2, e = h.t + h.w / 2, p = (h.y1 - h.y0) / n;
    for (let i = 0; i < n; i++) for (const [u, v] of [[a - 0.34, a], [e, e + 0.34]]) f.box(u, v, h.y0 + i * p + 0.02, h.y0 + i * p + 0.24, o, o + 0.05, 'ochre');
    f.box(a, e, h.y1, h.y1 + 0.3, o, o + 0.05, 'red'); f.splayed(h, 'ochre', 0.36, 0.1, o, 0.2);
    if (sill) f.box(a - 0.12, e + 0.12, h.y0 - 0.14, h.y0, o, o + 0.14, 'frame');
  };
  const S = [
    {x0: X0, x1: -19.7, o: 0}, {x0: -19.7, x1: -16.48, o: 0}, {x0: -16.48, x1: -13.4, o: 0.14}, {x0: -13.4, x1: -10.33, o: 0}, {x0: -10.33, x1: X1, o: 0.16},
  ];
  const door = hole(-15.96, -13.92, 0.03, 4.12, 0.62), side = hole(-21.35, -20.08, 0.05, 2.35), small = hole(-21.4, -20.05, 3.4, 4.2);
  const low = [hole(-18.75, -17.22, 1.3, 3.5), hole(-12.72, -11.2, 1.3, 3.6)], big = hole(-8.87, -5.6, 1.3, 3.6);
  const up = [hole(-21.25, -20.2, 6.05, 8.5), hole(-19.04, -16.94, 6.05, 8.52), hole(-15.98, -13.94, 6.08, 8.55), hole(-13.02, -10.92, 6.08, 8.6)], hall = hole(-8.9, -5.5, 6.0, 9.15);
  const blind = hole(-8.95, -5.45, 9.42, 11.15, 1.45), mid2 = -14.94, mid4 = -7.36;
  const ring3: P2[] = [[-16.48, 0], [-13.4, 0], [-13.4, 11.7], [mid2, 13.35], [-16.48, 11.7]], ring5: P2[] = [[-10.33, 0], [X1, 0], [X1, 11.9], [mid4, 14.75], [-10.33, 11.9]];
  slabWall(f, rect(S[0].x0, S[0].x1, 0, EAVE), [side, small, up[0]], 'brick', 0, 0.4);
  slabWall(f, rect(S[1].x0, S[1].x1, 0, EAVE), [low[0], up[1]], 'brick', 0, 0.4);
  slabWall(f, ring3, [door, up[2]], 'brick', S[2].o, 0.5);
  slabWall(f, rect(S[3].x0, S[3].x1, 0, EAVE), [low[1], up[3]], 'brick', 0, 0.4);
  slabWall(f, ring5, [big, hall, blind], 'brick', S[4].o, 0.5);
  f.blind(blind, 'brick', 0.16, S[4].o); f.hood(blind, 'red', 0.26, 0.05, 0, S[4].o);
  sash(small, 0, 2, []); dress(small, 0, 2);
  low.forEach(h => { sash(h, 0, 2, [2.45]); dress(h, 0, 4, false); }); sash(big, S[4].o, 3, [2.45]); dress(big, S[4].o, 4, false);
  up.forEach((h, i) => { const o = i === 2 ? S[2].o : 0; sash(h, o, i ? 2 : 1, [7.3], 'canopyGlass'); dress(h, o, 5); });
  sash(hall, S[4].o, 3, [7.55], 'canopyGlass'); dress(hall, S[4].o, 6); f.box(-9.15, -5.25, 5.62, 5.86, S[4].o, S[4].o + 0.09, 'red');
  // side door under the small window
  f.patch(-21.35, -20.08, 0.05, 2.35, -0.24, 'dark'); f.box(-20.74, -20.69, 0.05, 2.35, -0.24, -0.18, 'frame'); for (const t of [-21.2, -20.55]) f.patch(t, t + 0.36, 1.1, 2.05, -0.19, 'glass'); f.splayed(side, 'ochre', 0.3, 0.06, 0, 0.2);
  // school door: cream arch, fanlight, two plank leaves
  { const o = S[2].o, fan: Hole = {...door, y0: 2.95}, z = o - 0.24;
    f.face(outline(fan), [], z, 'glass'); f.patch(-15.96, -13.92, 0.12, 2.95, z, 'dark'); f.box(-15.96, -13.92, 2.8, 2.98, z, z + 0.14, 'frame');
    for (let i = 1; i < 4; i++) f.box(-15.96 + i * 0.51 - 0.03, -15.96 + i * 0.51 + 0.03, 2.98, 3.98, z, z + 0.07, 'frame'); f.box(-15.96, -13.92, 3.43, 3.49, z, z + 0.075, 'frame');
    f.box(mid2 - 0.03, mid2 + 0.03, 0.15, 2.8, z, z + 0.05, 'frame'); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const t = mid2 + s * 0.32; f.box(t - 0.2, t + 0.2, 1.75 + k * 0.2, 1.87 + k * 0.2, z, z + 0.04, 'glass'); }
    f.surround(door, 'ochre', 0.24, 0.07, o); f.box(mid2 - 0.13, mid2 + 0.13, 4.34, 4.5, o, o + 0.07, 'ochre');
    for (let i = 0; i < 6; i++) for (const [u, v] of [[-16.48, -16.18], [-13.7, -13.4]]) f.box(u, v, 1.32 + i * 0.52, 1.56 + i * 0.52, o, o + 0.07, 'ochre');
    f.box(-16.05, -13.83, 0, 0.12, o - 0.24, o + 0.35, 'concrete'); }
  // plinth, cream sill course, the deep cream band and the brick parapet, stepping out with the wall
  const breaks: Record<number, P2[]> = {0: [[X0, -21.4], [-20.03, -19.7]], 2: [[-16.48, -16.05], [-13.83, -13.4]]};
  S.forEach((s, i) => {
    for (const [u, v] of breaks[i] ?? [[s.x0, s.x1]]) { f.box(u, v, 0, 0.48, s.o, s.o + 0.08, 'concrete'); f.box(u, v, 1.06, 1.3, s.o, s.o + 0.1, 'ochre'); }
    f.box(s.x0, s.x1, 4.46, 4.8, s.o, s.o + 0.08, 'ochre'); f.run([[s.o, 4.8], [s.o + 0.22, 4.8], [s.o + 0.28, 4.87], [s.o + 0.28, 5.08], [s.o, 5.1]], s.x0, s.x1, 'ochre');
    f.box(s.x0, s.x1, 5.1, i === 2 ? 5.72 : 5.44, s.o, s.o + 0.12, 'ochre'); if (i !== 2) f.box(s.x0, s.x1, 5.44, 5.54, s.o, s.o + 0.18, 'ochre');
    if (i !== 2 && i !== 4) { f.box(s.x0, s.x1, 9.72, 9.84, s.o, s.o + 0.06, 'red'); f.box(s.x0, s.x1, 9.84, EAVE, s.o, s.o + 0.12, 'brick'); f.box(s.x0, s.x1, EAVE, EAVE + 0.06, s.o - 0.4, s.o + 0.16, 'slate'); }
  });
  for (const [y0, y1] of [[1.3, 4.46], [5.54, 9.72]]) { f.box(-19.82, -19.58, y0, y1, 0, 0.1, 'brick'); f.box(X0, X0 + 0.24, y0, y1, 0, 0.1, 'brick'); } f.box(-7.36 - 2.85, -7.36 - 2.6, 9.0, 11.2, S[4].o, S[4].o + 0.07, 'brick');
  f.box(-9.9, -9.5, 2.05, 2.75, S[4].o, S[4].o + 0.05, 'dark');
  strokeLetters(f, 'HERVORMDE KWEEKSCHOOL', -16.38, -13.5, 5.2, 0.38, S[2].o + 0.16, 'dark');
  // gables: square shoulders on corbels, a raking brick coping, a small stone cap
  for (const [r, m, o] of [[ring3, mid2, S[2].o], [ring5, mid4, S[4].o]] as const) {
    const x0 = r[0][0], x1 = r[1][0], ys = r[2][1], top = r[3][1], w = i5(r) ? 0.62 : 0.4, sl = (top - ys) / (m - x0), th = i5(r) ? 0.55 : 0.42;
    for (const s of [-1, 1]) {
      const e = s < 0 ? x0 : x1, q = e - s * w, yq = ys + w * sl;
      const c: P2[] = [[m, top], [q, yq], [q, yq - th], [m, top - th]]; f.slab(s < 0 ? c : [...c].reverse(), o, o + 0.1, 'red');
      const a = Math.min(e, q), z = Math.max(e, q); f.slab(s < 0 ? [[a, ys - 0.6], [z, ys - 0.6], [z, yq], [a, ys]] : [[a, ys - 0.6], [z, ys - 0.6], [z, ys], [a, yq]], o, o + 0.1, 'red');
      f.box(a, z, ys - 0.72, ys - 0.6, o, o + 0.05, 'brick');
      // zinc over the coping
      const k: P2[] = [[m, top], [e, ys], [e, ys + 0.09], [m, top + 0.09]]; f.slab(s < 0 ? k : [...k].reverse(), o - 0.5, o + 0.16, 'slate');
    }
    f.box(m - 0.28, m + 0.28, top - 0.12, top + 0.22, o - 0.5, o + 0.2, 'red');
    // the little zinc roof running back from the gable into the mansard
    const dz = Z - 0.3, back = 20.0, p = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
    roof(b, [p(x0, ys - 0.08, dz), p(m, top - 0.08, dz), p(m, top - 0.08, back), p(x0, ys - 0.08, back)], 'slate'); roof(b, [p(x1, ys - 0.08, dz), p(m, top - 0.08, dz), p(m, top - 0.08, back), p(x1, ys - 0.08, back)], 'slate');
    for (const [x, l] of [[x0, true], [x1, false]] as const) { if (x === X1) { const c = new Front(b, [x, dz], [x, back]), y = ys - 0.08, u = (h: number) => dz - (Z - 0.38 - (h - EAVE) / (RIDGE - EAVE) * (Z - 0.38 - 20.2)); c.face([[0, EAVE], [u(EAVE), EAVE], [u(y), y], [0, y]], [], 0, 'slate'); continue; } const c = l ? new Front(b, [x, back], [x, dz]) : new Front(b, [x, dz], [x, back]); c.patch(0, c.len, EAVE - 0.2, ys - 0.08, 0, 'slate'); }
    const bk = new Front(b, [x1, back], [x0, back]); bk.face([[0, EAVE], [bk.len, EAVE], [bk.len, ys - 0.08], [bk.len / 2, top - 0.08], [0, ys - 0.08]], [], 0, 'slate');
  }
  // body behind the fronts: mansard, flat top, slope to the courtyard
  const zf = Z - 0.38, prof: P2[] = [[zf, EAVE], [20.2, RIDGE], [11.0, RIDGE], [BACK, 12.4]];
  prof.slice(1).forEach((q, i) => { const p = prof[i]; roof(b, [[X0, p[1], p[0]], [X1, p[1], p[0]], [X1, q[1], q[0]], [X0, q[1], q[0]]], i === 1 ? 'pink' : 'slate'); });
  for (const [x, l] of [[X0, true], [X1, false]] as const) {
    const g = l ? new Front(b, [x, BACK], [x, Z]) : new Front(b, [x, Z], [x, BACK]), u = (z: number) => l ? z - BACK : Z - z;
    g.patch(0, g.len, 0, EAVE, 0, 'brick'); const r = [[BACK, EAVE], [zf, EAVE], [20.2, RIDGE], [11.0, RIDGE], [BACK, 12.4]].map(([z, y]) => [u(z), y] as P2); g.face(l ? r : r.reverse(), [], 0, 'slate');
  }
  new Front(b, [X1, zf], [X0, zf]).patch(0, X1 - X0, 0, EAVE, 0, 'brick');
  { const g = new Front(b, [X1, BACK], [X0, BACK]), L = g.len, hs: Hole[] = []; for (let i = 0; i < 5; i++) for (const y of [1.2, 5.6]) hs.push({t: 2.0 + i * (L - 4) / 4, w: 2.0, y0: y, y1: y + 2.5}); g.wall(rect(0, L, 0, 12.4), hs, 'brick', 0, 0.24); hs.forEach(h => g.glaze(h, {frame: 'frame', lights: 2, transoms: [h.y0 + 1.3]})); }
  // standing seams and two roof lights on the mansard
  const slope = (z: number) => EAVE + (zf - z) / (zf - 20.2) * (RIDGE - EAVE), on = (x: number, z: number, o: number): [number, number, number] => { const l = Math.hypot(zf - 20.2, RIDGE - EAVE); return [x, slope(z) + o * (zf - 20.2) / l, z + o * (RIDGE - EAVE) / l]; };
  const plate = (x0: number, x1: number, z0: number, z1: number, o: number, c: Col) => { roof(b, [on(x0, z0, o), on(x1, z0, o), on(x1, z1, o), on(x0, z1, o)], c); const e = [on(x0, z0, o), on(x1, z0, o), on(x1, z1, o), on(x0, z1, o)], g = [on(x0, z0, 0), on(x1, z0, 0), on(x1, z1, 0), on(x0, z1, 0)]; e.forEach((p, i) => { const n = (i + 1) % 4, m = new T.BufferGeometry(); m.setAttribute('position', new T.Float32BufferAttribute([...g[i], ...g[n], ...e[n], ...g[i], ...e[n], ...p], 3)); m.computeVertexNormals(); b.add(m, c); }); };
  const lights = [[-18.75, -17.55], [-12.65, -11.45]];
  for (let x = X0 + 0.5; x < -10.5; x += 0.62) { if (x > -16.5 && x < -13.35) continue; plate(x, x + 0.05, zf - 0.05, 20.25, 0.06, 'slate'); }
  for (const [u, v] of lights) { plate(u, v, zf - 0.42, zf - 1.32, 0.1, 'dark'); plate(u + 0.12, v - 0.12, zf - 0.5, zf - 1.24, 0.14, 'canopyGlass'); }
}
const i5 = (r: readonly P2[]) => r[0][0] > -12;

/** The 2024 entrance wing in pale brick: a deep doorway under a tall screen of missing bricks. */
function wing(b: BuildingTools, block: Block, slabWall: SlabWall) {
  const Z = 22.95, f = new Front(b, [0, Z], [1, Z]), X0 = -4.37, XM = -2.02, X1 = 4.09;
  const screen: Hole[] = []; for (let j = 0; j < 27; j++) for (let i = 0; i < 9; i++) screen.push({t: -0.78 + i * 0.43 + (j % 2) * 0.215, w: 0.26, y0: 5.55 + j * 0.3, y1: 5.55 + j * 0.3 + 0.18});
  const door = hole(-0.95, 3.08, 0.08, 4.3), D = 1.7;
  slabWall(f, rect(XM, X1, 0, 14.6), [], 'greyBrick', -3, 0.01);   // inner face behind the deep doorway
  f.wall(rect(XM, X1, 0, 14.6), [...screen, door], 'greyBrick', 0, 0.22); f.patch(-1.0, 3.2, 5.4, 13.75, -0.22, 'bronze');
  f.rim(rect(-0.95, 3.08, 0.08, 4.3), -D, 0, 'greyBrick', true);
  // bronze doors at the back of the recess
  { const z = -D; f.patch(-0.95, 3.08, 0.16, 4.3, z, 'glass'); const v = (t: number, w: number, y0 = 0.16, y1 = 4.3) => f.box(t - w / 2, t + w / 2, y0, y1, z, z + 0.12, 'dark');
    for (const t of [-0.88, 0.2, 1.62, 3.01]) v(t, 0.14); v(0.32, 0.1, 0.16, 3.2); v(1.5, 0.08, 0.16, 3.2); v(1.74, 0.08, 0.16, 3.2); v(2.88, 0.08, 0.16, 3.2);
    f.box(-0.95, 3.08, 3.2, 3.36, z, z + 0.14, 'dark'); f.box(-0.95, 3.08, 4.16, 4.3, z, z + 0.14, 'dark'); f.box(-0.95, 3.08, 0.16, 0.34, z, z + 0.13, 'dark'); f.box(1.36, 1.41, 1.0, 2.1, z, z + 0.2, 'frame'); f.box(1.82, 1.87, 1.0, 2.1, z, z + 0.2, 'frame'); }
  // body: front block, lower strip beside the school, tall block behind
  const L = new Front(b, [XM, 18], [XM, Z]), R = new Front(b, [X1, Z], [X1, 18]); L.patch(0, L.len, 0, 14.6, 0, 'greyBrick'); R.patch(0, R.len, 0, 14.6, 0, 'greyBrick');
  roof(b, [[XM, 14.6, 18], [X1, 14.6, 18], [X1, 14.6, Z], [XM, 14.6, Z]], 'pink');
  for (const [u, v, z0, z1] of [[XM, X1, Z - 0.3, Z + 0.05], [XM - 0.05, XM + 0.3, 18, Z - 0.3], [X1 - 0.3, X1 + 0.02, 18, Z - 0.3]]) block(u, v, z0, z1, 14.6, 14.7, 'concrete');
  block(X0, XM, 21.6, Z, 0, 10.2, 'greyBrick'); block(X0 + 0.02, XM, 21.55, Z + 0.04, 10.2, 10.28, 'concrete');
  block(X0, -3.3, 18, 21.5, 0, 12.6, 'slate'); block(-3.3, XM, 18, 21.5, 0, 12.95, 'greyBrick', 'pink');
  block(X0, 4.3, 6.3, 18, 0, 17.5, 'greyBrick', 'pink'); block(X0 - 0.04, 4.34, 6.26, 18.06, 17.5, 17.6, 'concrete');
  // soldier course over the doorway and the foot, name, step
  f.box(-1.2, 3.33, 4.3, 4.55, 0, 0.05, 'greyBrick'); f.box(X0, -0.95, 0, 0.22, 0, 0.05, 'stone'); f.box(3.08, X1, 0, 0.22, 0, 0.05, 'stone'); f.box(-1.3, 3.4, 0, 0.16, -D, 0.9, 'stone');
  strokeLetters(f, 'Nationaal', -3.8, -2.4, 4.2, 0.28, 0.04, 'dark', 0.17); strokeLetters(f, 'Holocaust', -3.8, -2.3, 3.82, 0.28, 0.04, 'dark', 0.17); strokeLetters(f, 'museum', -3.8, -2.62, 3.44, 0.28, 0.04, 'dark', 0.17);
}

/** Hubertushuis (Aldo van Eyck, 1978): glazed storeys between coloured panels and round concrete columns, broken open by a yellow stair. */
function hubertus(b: BuildingTools, mass: Mass, block: Block, slabWall: SlabWall) {
  const Z = 23.2, f = new Front(b, [0, Z], [1, Z]), LV = [2.06, 4.83, 7.6, 10.35], P = 2.77;
  /** One storey of panel, window band and awning box on any front. */
  const storey = (g: Front, t0: number, t1: number, y: number, c: Col, cuts: number[], arch: boolean, glass: Col = 'canopyGlass', fine = true) => {
    const h = hole(t0 + 0.06, t1 - 0.06, y + 1.05, y + P - 0.2), w = h.w, z = -0.14, x = (k: number) => t0 + 0.06 + k * w;
    slabWall(g, rect(t0, t1, y, y + P), [h], c, 0, 0.3, 0.14); g.patch(x(0), x(1), h.y0, h.y1, z, glass);
    const inner = {...h, w: w - 0.14, y0: h.y0 + 0.08, y1: h.y1 - 0.07}; g.face(outline(h), [outline(inner)], z + 0.06, c);
    for (const k of cuts) g.box(x(k) - 0.045, x(k) + 0.045, h.y0 + 0.08, h.y1 - 0.07, z, z + 0.1, c);
    if (arch) { const a = cuts[0], e = cuts[cuts.length - 1]; g.hood({t: (x(a) + x(e)) / 2, w: x(e) - x(a), y0: h.y0, y1: h.y1 - 0.32, rise: 0.42}, c, 0.08, 0.08, 0, z); }
    if (fine) { const s = h.y1 - 0.45; if (!arch) g.patch(x(0) + 0.07, x(1) - 0.07, s - 0.035, s + 0.035, z + 0.05, c); const n = Math.round(w / 0.5); for (let i = 1; i < n; i++) g.patch(x(i / n) - 0.02, x(i / n) + 0.02, s, h.y1 - 0.07, z + 0.045, c); }
    return h;
  };
  const awning = (t: number, w: number, y: number) => { const a: [number, number] = [y, 0.2], e: [number, number] = [y - 0.75, 0.72]; f.run([[a[1], a[0]], [a[1], a[0] - 0.05], [e[1], e[0] - 0.05], [e[1], e[0]]], t, t + w, 'copper'); f.box(t, t + w, e[0] - 0.16, e[0], e[1] - 0.03, e[1], 'copper'); };
  const bays = [{x0: 4.6, x1: 9.0, n: 4}, {x0: 9.25, x1: 13.05, n: 3}];
  for (const {x0, x1, n} of bays) {
    for (let k = 0; k < n; k++) {
      const y = LV[k]; storey(f, x0, x1, y, 'blue', [0.17, 0.34, 0.67, 0.84], k === 0 || k === 3);
      f.box(x0, x1, y + P - 0.17, y + P - 0.02, 0, 0.2, 'concrete'); f.box(x0, x1, y + 0.02, y + 0.1, 0, 0.05, 'dark');
      for (const q of [0.34, 0.67]) { const t = x0 + q * (x1 - x0); f.box(t - 0.03, t + 0.03, y + 0.35, y + P - 0.17, 0.12, 0.18, 'blue'); f.box(t - 0.03, t + 0.03, y + 0.4, y + 0.46, 0, 0.12, 'blue'); }
      const m = (x1 - x0 - 0.2) / 4; for (let i = 0; i < 4; i++) awning(x0 + 0.1 + i * m, m - 0.06, y + P - 0.19);
    }
    const top = LV[n - 1] + P; slabWall(f, rect(x0, x1, top, top + 0.42), [], 'blue', 0, 0.3); f.box(x0 - 0.1, x1 + 0.1, top + 0.42, top + 0.6, -0.4, 0.14, 'stone');
    // ground floor: glass blocks between two posters, all set back under the panels
    const g = new Front(b, [0, Z - 0.22], [1, Z - 0.22]), c = (x0 + x1) / 2, q0 = n === 4 ? 1.05 : 0.79, gb = hole(c - q0, c + q0, 0.62, 1.95), ps = [hole(x0 + 0.12, x0 + 0.92, 0.7, 1.9), hole(x1 - 0.92, x1 - 0.12, 0.7, 1.9)];
    g.wall(rect(n === 4 ? 4.5 : 9.12, n === 4 ? 9.12 : 13.2, 0, 2.06), [gb, ...ps], 'concrete', 0, 0.12); g.patch(c - q0, c + q0, 0.62, 1.95, -0.12, 'canopyGlass');
    for (let i = 0; i <= (n === 4 ? 8 : 6); i++) g.patch(c - q0 + i * 0.255, c - q0 + i * 0.255 + 0.05, 0.62, 1.95, -0.07, 'frame'); for (let i = 0; i <= 5; i++) g.patch(c - q0, c + q0, 0.62 + i * 0.255, 0.67 + i * 0.255, -0.065, 'frame');
    for (const h of ps) { g.patch(h.t - 0.4, h.t + 0.4, 0.7, 1.9, -0.12, 'glass'); (['red', 'gold', 'copper', 'blue'] as Col[]).forEach((q, i) => g.box(h.t - 0.26, h.t + 0.26, 0.82 + i * 0.24, 1.06 + i * 0.24, -0.12, -0.06, q)); }
  }
  new Front(b, [0, Z], [1, Z]).quad([4.1, 2.06, -0.3], [13.1, 2.06, -0.3], [13.1, 2.06, 0], [4.1, 2.06, 0], 'concrete');
  // brick party pier and round columns
  block(4.12, 4.5, 21.6, Z + 0.1, 0, 14.9, 'bronze', 'concrete');
  const col = (x: number, z: number, h: number, r = 0.17) => { b.add(new T.CylinderGeometry(r, r, h, 10), 'concrete', x, h / 2, z); };
  col(9.12, Z + 0.02, 13.7); col(13.2, Z - 0.05, 11.0); col(16.33, 23.0, 9.4); col(18.52, 23.02, 9.4, 0.15);
  // green canted ends, facing each other across the stair
  const cant = (a: P2, e: P2, lv: number[], c: Col, cuts: number[], dark: number) => { const g = new Front(b, a, e); lv.forEach((y, k) => storey(g, 0, g.len, y, c, cuts, false, k === dark ? 'glass' : 'canopyGlass', false)); return g; };
  const top = LV[2] + P;
  for (const [a, e, cuts] of [[[13.3, 22.86], [13.98, 21.8], [0.25, 0.5, 0.75]], [[13.98, 21.8], [13.98, 20.5], [0.33, 0.67]]] as [P2, P2, number[]][]) { const g = cant(a, e, LV.slice(0, 3), 'green', cuts, 0); slabWall(g, rect(0, g.len, top, top + 0.42), [], 'green', 0, 0.3); g.box(-0.05, g.len + 0.05, top + 0.42, top + 0.6, -0.3, 0.1, 'stone'); }
  // the tower beyond the stair: green cant, blue front on two columns
  for (const [a, e, c, n] of [[[15.46, 20.5], [15.46, 21.85], 'green', 2], [[15.46, 21.85], [16.36, 22.88], 'green', 4], [[16.52, 23.0], [18.5, 23.0], 'blue', 4]] as [P2, P2, Col, number][]) {
    const g = new Front(b, a, e), lo = hole(0.08, g.len - 0.08, 3.3, 4.85), hi = hole(0.08, g.len - 0.08, 5.95, 8.85);
    slabWall(g, rect(0, g.len, 3.15, 9.2), [lo, hi], c, 0, 0.3, 0.14);
    for (const [h, q] of [[lo, 'glass'], [hi, 'canopyGlass']] as [Hole, Col][]) { g.patch(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1, -0.14, q); for (let i = 1; i < n; i++) { const t = h.t - h.w / 2 + h.w * i / n; g.box(t - 0.035, t + 0.035, h.y0, h.y1, -0.14, -0.06, c); } }
    g.box(0.08, g.len - 0.08, 7.35, 7.45, -0.14, -0.05, c); g.box(-0.05, g.len + 0.05, 9.2, 9.4, -0.3, 0.1, 'stone');
  }
  // yellow glazed stair in the gap
  { const g = new Front(b, [13.98, 20.55], [15.46, 20.55]), h = hole(0.04, 1.44, 0.95, 9.4); g.wall(rect(0, 1.48, 0, 9.6), [h], 'concrete', 0, 0.12); g.patch(0.04, 1.44, 0.95, 9.4, -0.12, 'glass');
    for (const t of [0.09, 0.74, 1.39]) g.box(t - 0.04, t + 0.04, 0.95, 9.4, -0.12, 0, 'gold'); for (const y of [0.99, 2.7, 4.2, 5.9, 7.6, 9.36]) g.box(0.04, 1.44, y - 0.04, y + 0.04, -0.12, 0.02, 'gold'); }
  // bodies behind the fronts
  mass([[4.4, 17.6], [9.1, 17.6], [9.1, 22.6], [4.4, 22.6]], 0, 13.4, 'concrete', 'pink'); mass([[9.1, 17.6], [13.7, 17.6], [13.7, 21.7], [13.0, 22.6], [9.1, 22.6]], 0, 10.65, 'concrete', 'pink');
  mass([[15.75, 17.0], [18.5, 17.0], [18.5, 22.7], [16.55, 22.7], [15.75, 21.75]], 3.15, 9.25, 'concrete', 'pink'); mass([[13.98, 17.0], [15.46, 17.0], [15.46, 20.25], [13.98, 20.25]], 0, 9.6, 'concrete', 'pink');
  // tower foot: pale wall with a bench, dark hall behind
  block(15.6, 18.5, 17.0, 21.5, 0, 3.15, 'concrete'); { const g = new Front(b, [16.0, 21.5], [18.4, 21.5]), h = hole(0.15, 2.25, 0.3, 2.9); g.wall(rect(0, 2.4, 0, 3.15), [h], 'bronze', 0.16, 0.12); g.glaze(h, {frame: 'red', lights: 3, transoms: [2.2], depth: 0.12}, 0.16); }
  block(16.3, 18.6, 22.75, 23.05, 0, 1.25, 'stone', 'concrete'); block(16.7, 18.1, 23.05, 23.4, 0.3, 0.42, 'concrete'); block(16.8, 16.95, 23.05, 23.3, 0, 0.3, 'concrete'); block(17.85, 18.0, 23.05, 23.3, 0, 0.3, 'concrete');
  // upper blocks set back from the street: brick stack, orange terrace walls, yellow cabin
  block(4.4, 9.4, 10.7, 17.6, 0, 17.2, 'concrete', 'pink'); block(9.4, 18.6, 10.7, 17.0, 0, 14.4, 'concrete', 'pink'); block(9.6, 11.8, 15.6, 17.6, 0, 17.8, 'bronze', 'concrete'); block(12.0, 14.2, 14.6, 16.6, 14.4, 16.6, 'gold', 'stone');
  for (const [u, v, z, y] of [[9.4, 13.6, 18.6, 10.65], [15.9, 18.4, 18.2, 9.25]]) { block(u, v, z - 0.15, z, y, y + 1.9, 'red'); const g = new Front(b, [u, z], [v, z]), h = hole(0.4, v - u - 0.4, y + 0.5, y + 1.55); g.wall(rect(0, v - u, y, y + 1.9), [h], 'red', 0.2, 0.12); g.rim(rect(0, v - u, y, y + 1.9), 0, 0.2, 'red'); g.glaze(h, {frame: 'red', lights: 4, depth: 0.12}, 0.2); }
  for (const [u, v, z, y] of [[9.4, 13.4, 22.2, 11.0], [15.9, 18.3, 22.4, 9.4]]) { for (let t = u; t <= v + 0.01; t += (v - u) / 4) block(t - 0.025, t + 0.025, z - 0.05, z, y - 0.4, y + 0.95, 'red'); block(u, v, z - 0.06, z + 0.01, y + 0.9, y + 0.97, 'red'); block(u, v, z - 0.04, z, y + 0.45, y + 0.5, 'red'); }
  // lower rear wings of the house (3DBAG levels)
  block(4.6, 13.1, 6.4, 10.7, 0, 11.6, 'concrete', 'pink'); block(4.72, 13.3, -16.6, 6.4, 0, 5.7, 'concrete', 'pink'); block(13.3, 18.7, -15.2, 6.4, 0, 4.4, 'concrete', 'pink');
  for (const [z0, z1] of [[2.57, 3.86], [-2.19, -0.9], [-6.97, -5.67], [-11.74, -10.44]]) block(18.7, 20.0, z0, z1, 0, 3.2, 'concrete', 'pink');
}

/** Walled museum garden behind the school. */
function garden(b: BuildingTools, block: Block) {
  block(-22.1, -0.85, -23.3, 8.28, 0, 0.06, 'stone');
  for (const [x0, x1, z0, z1] of [[-22.2, -22.0, -23.2, 8.3], [-0.95, -0.75, -23.2, 6.3], [-22.0, -0.95, -23.4, -23.2]]) block(x0, x1, z0, z1, 0, 1.35, 'greyBrick', 'stone');
  for (const [x0, x1, z0, z1] of [[-12.1, -10.9, -22, 6.4], [-20.7, -12.1, -8.7, -7.6], [-10.9, -2.2, -8.7, -7.6]]) block(x0, x1, z0, z1, 0.04, 0.12, 'ochre');
}
