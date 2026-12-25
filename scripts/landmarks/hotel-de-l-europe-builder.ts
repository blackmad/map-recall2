import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {upwardRoofPlane} from './house-geometry';
import {Bow, Front, outline, rect, round, type Col, type Hole, type P2} from './masonry-front-kit';

/**
 * Hotel de l'Europe (De L'Europe Amsterdam, Nieuwe Doelenstraat 2-14; Willem Hamer Jr., 1895-96, neo-Renaissance; BAG
 * 0363100012168170). Corners are the BAG outline and heights the 3DBAG shell (hotel-de-l-europe-footprints.json: cornice 18.6 m, roofs
 * 25 m, flat annex 22 m), native east/south metres; every front is placed by hand from Gemeente Amsterdam panoramas: the canal boat of
 * 22 January 2021 (TMX7316010203-001975_pano_0000_001288 to _001338) for the water sides and the bridge corner, 21 and 24 April 2020
 * for the roofs, 15 December 2022 from across the Amstel, 8 January 2025 for the Nieuwe Doelenstraat.
 *  - Amstel front (SW): stone ground floor with wide arches behind two glazed pavilions, striped red brick, balconies, two brick gables;
 *  - river corner: a round front over the white brasserie window, balustrade and stone dormer on top;
 *  - Amstel side (SE): arched entrance with steps, gabled bay, white stacked oriel, the white conservatory, the plain brown annex;
 *  - bridge corner: Freddy's door under a round stone oriel, a lantern and a green copper spire;
 *  - Nieuwe Doelenstraat (NW): gable with a rosette, stone oriel, main entrance under its awning, brown annex 8-6.
 */
const BRICK: Col = 'brick', BROWN: Col = 'red', STONE: Col = 'stone', SASH: Col = 'frame', WHITE: Col = 'pink', SLATE: Col = 'slate', IRON: Col = 'bronze', COPPER: Col = 'copper', BEIGE: Col = 'ochre', WOOD: Col = 'blue', GREEN: Col = 'green', LEAD: Col = 'concrete', GILT: Col = 'gold';
/** Storeys over the stone ground floor: sill and head of the three rows, then the string over the ground floor and the cornice. */
type Row = [number, number];
const R1: Row = [7.75, 10.3], R2: Row = [12, 14.3], R3: Row = [15.75, 17.85], BASE = 7.15, CORN = 18.6, EAVE = 19.3, DECK = 24.9;

type Kind = 'two' | 'three' | 'one';
interface Win {t: number; w: number; y0: number; y1: number; kind?: Kind; rise?: number; plain?: boolean}

const STROKES: Record<string, P2[][]> = {
  D: [[[0, 0], [0, 1], [0.65, 1], [1, 0.7], [1, 0.3], [0.65, 0], [0, 0]]], E: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.5], [0.8, 0.5]]], H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]], L: [[[0, 1], [0, 0], [1, 0]]],
  O: [[[0.25, 0], [0, 0.25], [0, 0.75], [0.25, 1], [0.75, 1], [1, 0.75], [1, 0.25], [0.75, 0], [0.25, 0]]], P: [[[0, 0], [0, 1], [0.8, 1], [1, 0.8], [0.8, 0.48], [0, 0.48]]], R: [[[0, 0], [0, 1], [0.8, 1], [1, 0.8], [0.8, 0.48], [0, 0.48]], [[0.5, 0.48], [1, 0]]],
  T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]], U: [[[0, 1], [0, 0.25], [0.25, 0], [0.75, 0], [1, 0.25], [1, 1]]], "'": [[[0.5, 1], [0.4, 0.72]]],
};
const normal = (a: P2, c: P2): P2 => { const L = Math.hypot(c[0] - a[0], c[1] - a[1]); return [-(c[1] - a[1]) / L, (c[0] - a[0]) / L]; };
/** Outward directions at the points of a path that runs left to right seen from outside. */
const mitres = (path: P2[], closed = false): P2[] => path.map((p, i) => {
  const n0 = i > 0 || closed ? normal(path[(i - 1 + path.length) % path.length], p) : null, n1 = i < path.length - 1 || closed ? normal(p, path[(i + 1) % path.length]) : null;
  if (!n0 || !n1) return (n0 ?? n1)!;
  const k = 1 / Math.max(0.45, 1 + n0[0] * n1[0] + n0[1] * n1[1]); return [(n0[0] + n1[0]) * k, (n0[1] + n1[1]) * k];
});

export function buildHotelDeLEurope(_w: number, _d: number, b: BuildingTools) {
  // ---------------------------------------------------------------- pieces
  const plane = (pts: P2[], y: number, c: Col, down = false) => {
    const g = upwardRoofPlane(new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))), y);
    if (down) { const x = g.index!; for (let i = 0; i < x.count; i += 3) { const k = x.getX(i + 1); x.setX(i + 1, x.getX(i + 2)); x.setX(i + 2, k); } g.computeVertexNormals(); }
    b.add(g, c);
  };
  /** A profile [out, up] carried along a path with mitred corners. */
  const sweep = (path: P2[], prof: P2[], c: Col, closed = false) => {
    const m = mitres(path, closed), at = (i: number, k: number) => [path[i][0] + m[i][0] * prof[k][0], prof[k][1], path[i][1] + m[i][1] * prof[k][0]], f: number[] = [];
    for (let i = 0; i < path.length - (closed ? 0 : 1); i++) { const j = (i + 1) % path.length; for (let k = 1; k < prof.length; k++) { const [p, q, r, s] = [at(i, k - 1), at(j, k - 1), at(j, k), at(i, k)]; f.push(...p, ...q, ...r, ...p, ...r, ...s); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f, 3)); g.computeVertexNormals(); b.add(g, c);
  };
  const letters = (f: Front, text: string, t: number, y: number, cap: number, width: number, o: number, c: Col, th = 0.06) => {
    const adv = width / text.length, w = adv * 0.66;
    [...text].forEach((ch, k) => {
      const x0 = t + (k - (text.length - 1) / 2) * adv - w / 2;
      for (const line of STROKES[ch] ?? []) for (let i = 1; i < line.length; i++) {
        const [p, q] = [line[i - 1], line[i]].map(([u, v]) => [x0 + u * w, y + v * cap]), L = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / L * th, dy = (q[1] - p[1]) / L * th;
        f.slab([[p[0] - dx + dy, p[1] - dy - dx], [q[0] + dx + dy, q[1] + dy - dx], [q[0] + dx - dy, q[1] + dy + dx], [p[0] - dx - dy, p[1] - dy + dx]], o - 0.05, o, c);
      }
    });
  };
  /** Course or block: front, top and underside; its ends run into frames or piers. */
  const tab = (f: Front, t0: number, t1: number, y0: number, y1: number, o: number, c: Col) => { f.quad([t0, y0, o], [t1, y0, o], [t1, y1, o], [t0, y1, o], c); f.quad([t0, y1, o], [t1, y1, o], [t1, y1, 0], [t0, y1, 0], c); f.quad([t0, y0, 0], [t1, y0, 0], [t1, y0, o], [t0, y0, o], c); };
  /** Sash window in its hole: white frame, transom, two or three lights. */
  const sash = (f: Front, h: Hole, kind: Kind = 'two', depth = 0.2) => f.glaze(h, {frame: SASH, depth, lights: kind === 'three' ? 3 : kind === 'two' ? 2 : 1, transoms: [h.y0 + (h.y1 - h.y0) * 0.7], bar: 0.09});
  /**
   * Striped masonry: a wall with its windows cut in, stone frames, lintels with a keystone, toothed jambs, and stone courses that stop at the
   * window frames.
   */
  const masonry = (f: Front, ring: P2[], wins: Win[], c: Col, courses: number[], span: [number, number] = [0, f.len], stone: Col = STONE) => {
    const holes: Hole[] = wins.map(w => ({t: w.t, w: w.w, y0: w.y0, y1: w.y1, rise: w.rise}));
    f.wall(ring, holes, c, 0, 0.2);
    holes.forEach((h, i) => {
      const w = wins[i], l = h.t - h.w / 2, r = h.t + h.w / 2; sash(f, h, w.kind);
      if (w.plain) { f.band(l - 0.08, r + 0.08, h.y1 + 0.02, h.y1 + 0.24, 0.05, stone); f.band(l - 0.08, r + 0.08, h.y0 - 0.14, h.y0, 0.09, stone); return; }
      f.surround(h, stone, 0.17, 0.05);
      if (!h.rise) { f.slab([[l - 0.3, h.y1 + 0.17], [r + 0.3, h.y1 + 0.17], [r + 0.3, h.y1 + 0.3], [h.t, h.y1 + 0.5], [l - 0.3, h.y1 + 0.3]], 0, 0.09, stone); f.box(h.t - 0.13, h.t + 0.13, h.y1 + 0.02, h.y1 + 0.56, 0.05, 0.15, stone); }
      f.band(l - 0.24, r + 0.24, h.y0 - 0.16, h.y0, 0.13, stone);
      for (const k of [0.14, 0.66]) { const y = h.y0 + (h.y1 - h.y0) * k; tab(f, l - 0.42, l - 0.17, y, y + 0.24, 0.05, stone); tab(f, r + 0.17, r + 0.42, y, y + 0.24, 0.05, stone); }
    });
    for (const y of courses) {
      let t = span[0]; const cut = wins.filter(w => w.y0 - 0.2 < y + 0.17 && w.y1 + 0.6 > y).sort((p, q) => p.t - q.t);
      for (const w of [...cut, null]) { const e = w ? w.t - w.w / 2 - 0.3 : span[1]; if (e - t > 0.12) tab(f, t, e, y, y + 0.17, 0.05, stone); if (w) t = w.t + w.w / 2 + 0.3; }
    }
  };
  /** Courses of the ornate storeys: over each row, under each row, and one through the window height. */
  const COURSES = [8.9, 11.0, 11.55, 13.05, 14.95, 15.35, 16.7];
  /** Striped pier: brick with stone blocks. */
  const pier = (f: Front, t: number, w = 0.55, y0 = BASE + 0.25, y1 = CORN, out = 0.17) => {
    f.box(t - w / 2, t + w / 2, y0, y1, 0, out, BRICK); const n = Math.round((y1 - y0) / 0.86);
    for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * (i + 0.25) / n; f.box(t - w / 2 - 0.03, t + w / 2 + 0.03, y, y + 0.34, 0, out + 0.05, STONE); }
  };
  const bracket = (f: Front, t: number, y: number, out: number, h: number, c: Col = STONE, w = 0.2) => f.run([[0, y - h], [out * 0.28, y - h * 0.86], [out * 0.42, y - h * 0.4], [out * 0.9, y - h * 0.18], [out * 0.9, y], [0, y]], t - w / 2, t + w / 2, c);
  /** Small bar or baluster: front and cheeks only, its hidden sides left out. */
  const bar = (f: Front, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: Col) => { f.quad([t0, y0, o1], [t1, y0, o1], [t1, y1, o1], [t0, y1, o1], c); f.quad([t1, y0, o1], [t1, y0, o0], [t1, y1, o0], [t1, y1, o1], c); f.quad([t0, y0, o0], [t0, y0, o1], [t0, y1, o1], [t0, y1, o0], c); };
  /** Balcony on consoles: `stone` balusters or a dark rail. */
  const balcony = (f: Front, t: number, w: number, y: number, out: number, kind: 'stone' | 'iron', consoles = 2) => {
    f.run([[0, y - 0.24], [out - 0.1, y - 0.24], [out, y - 0.12], [out, y], [0, y]], t - w / 2, t + w / 2, STONE);
    for (let i = 0; i < consoles; i++) bracket(f, t - w / 2 + 0.25 + (w - 0.5) * i / (consoles - 1), y - 0.24, out * 0.92, kind === 'stone' ? 1.15 : 0.85);
    const c: Col = kind === 'stone' ? STONE : IRON, h = kind === 'stone' ? 0.88 : 0.95, th = kind === 'stone' ? 0.2 : 0.09, l = t - w / 2, r = t + w / 2;
    f.box(l, r, y + h - 0.13, y + h, out - th - 0.03, out - 0.02, c); if (kind === 'stone') f.box(l, r, y, y + 0.12, out - th - 0.03, out - 0.04, c);
    for (const [p, q] of [[l, l + th], [r - th, r]]) { f.box(p, q, y + h - 0.13, y + h, 0, out - th - 0.03, c); if (kind === 'stone') f.box(p - (p === l ? 0 : 0.1), q + (p === l ? 0.1 : 0), y, y + h, out - th - 0.08, out + 0.01, c); }
    const pitch = kind === 'stone' ? 0.27 : 0.3, n = Math.max(2, Math.round(w / pitch)), bw = kind === 'stone' ? 0.065 : 0.02;
    for (let i = 1; i < n; i++) { const x = l + w * i / n; bar(f, x - bw, x + bw, y + (kind === 'stone' ? 0.12 : 0), y + h - 0.13, out - th * 0.75, out - th * 0.3, c); }
    const m = Math.max(1, Math.round((out - 0.2) / 0.3)); for (const x of [l + th / 2, r - th / 2]) for (let i = 0; i < m; i++) { const o = 0.15 + (out - 0.35) * i / m; bar(f, x - bw, x + bw, y, y + h - 0.13, o, o + 2 * bw, c); }
  };
  const ball = (f: Front, t: number, y: number, o: number, r = 0.2, c: Col = STONE) => { f.box(t - r * 1.1, t + r * 1.1, y - 0.02, y + r * 0.7, o - r * 1.1, o + r * 1.1, c); f.put(new T.SphereGeometry(r, 8, 6).translate(t, y + r * 1.55, o), c); };
  /** Stepped-back brick gable with stone coping, shoulder pinnacles, a stone crown and one window. */
  const gable = (f: Front, t: number, w: number, y0: number, h: number, win: Hole | null, crown: number, face: Col = BRICK) => {
    const a = w / 2, k = crown / 2, y1 = y0 + h, back = -0.45, ring: P2[] = [[t - a, y0], [t + a, y0], [t + a, y0 + 0.7], [t + a * 0.62, y0 + h * 0.42], [t + k, y1], [t - k, y1], [t - a * 0.62, y0 + h * 0.42], [t - a, y0 + 0.7]];
    const holes = win ? [outline(win)] : [];
    f.face(ring, holes, 0.04, face); f.rim(ring, back, 0.04, face); f.face([...ring].reverse().map(p => p), [], back, face);
    // coping along the slopes
    const slope = (p: P2, q: P2) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / L * 0.24, ny = (q[0] - p[0]) / L * 0.24, s = nx * (p[0] - t) >= 0 ? 1 : -1; const r2: P2[] = [p, q, [q[0] - nx * s * 0 + nx * s, q[1] + Math.abs(ny)], [p[0] + nx * s, p[1] + Math.abs(ny)]]; const area = r2.reduce((m, v, i) => { const n = r2[(i + 1) % 4]; return m + v[0] * n[1] - n[0] * v[1]; }, 0); f.slab(area > 0 ? r2 : [...r2].reverse(), back - 0.05, 0.12, STONE); };
    slope(ring[2], ring[3]); slope(ring[3], ring[4]); slope(ring[5], ring[6]); slope(ring[6], ring[7]);
    for (const s of [-1, 1]) { const x = t + s * (a + 0.02); f.box(x - 0.24, x + 0.24, y0, y0 + 0.95, back, 0.16, STONE); ball(f, x, y0 + 0.95, -0.14, 0.19); }
    // crown: a stone block with a small segmental head and a ball
    const c0 = y1 - 0.1, hood: Hole = {t, w: crown + 0.5, y0: c0 + 0.95, y1: c0 + 1.35, rise: 0.36};
    f.box(t - k - 0.12, t + k + 0.12, c0, c0 + 0.95, back - 0.02, 0.14, STONE); f.slab(outline(hood), back - 0.06, 0.2, STONE); ball(f, t, c0 + 1.33, -0.14, 0.2);
    for (const y of [y0 + 0.75, y0 + 1.55, y0 + 2.35]) { const u = (y - y0 - 0.7) / (h * 0.42 - 0.7), half = y < y0 + h * 0.42 ? a + (a * 0.62 - a) * Math.max(0, u) : a * 0.62 + (k - a * 0.62) * (y - y0 - h * 0.42) / (h * 0.58); const clear = win ? win.w / 2 + 0.3 : 0; if (y > y1 - 0.4) continue; for (const s of [-1, 1]) { const [p, q] = s < 0 ? [t - half + 0.06, t - clear] : [t + clear, t + half - 0.06]; if (q - p > 0.15) f.band(p, q, y, y + 0.17, 0.05, STONE, 0.04); } }
    if (win) { f.surround(win, STONE, 0.2, 0.07, 0.04); f.rim(outline(win), -0.2, 0.04, STONE, true); f.glaze(win, {frame: SASH, depth: 0.2, lights: 2, transoms: win.rise ? [win.y1 - win.rise - 0.05] : [win.y0 + (win.y1 - win.y0) * 0.7], bar: 0.09}); f.band(win.t - win.w / 2 - 0.25, win.t + win.w / 2 + 0.25, win.y0 - 0.16, win.y0, 0.16, STONE, 0.04); }
  };
  /** Stone dormer standing on the cornice, its cheeks running back into the mansard. */
  const dormer = (f: Front, t: number, w: number, y0 = EAVE, h = 2.0) => {
    const a = w / 2 + 0.28, y1 = y0 + h, ring: P2[] = [[t - a, y0], [t + a, y0], [t + a, y1], [t, y1 + 0.75], [t - a, y1]], hole: Hole = {t, w, y0: y0 + 0.35, y1: y1 - 0.12};
    f.slab(ring, -0.35, -0.05, STONE, [outline(hole)]); f.glaze(hole, {frame: SASH, depth: 0.16, lights: 2, transoms: [hole.y0 + (hole.y1 - hole.y0) * 0.68], bar: 0.08}, -0.05);
    const back = -2.6; f.quad([t - a, y0, back], [t - a, y0, -0.35], [t - a, y1, -0.35], [t - a, y1, back], SLATE); f.quad([t + a, y0, -0.35], [t + a, y0, back], [t + a, y1, back], [t + a, y1, -0.35], SLATE);
    f.quad([t - a - 0.08, y1, -0.03], [t, y1 + 0.82, -0.03], [t, y1 + 0.82, back], [t - a - 0.08, y1, back], LEAD); f.quad([t, y1 + 0.82, -0.03], [t + a + 0.08, y1, -0.03], [t + a + 0.08, y1, back], [t, y1 + 0.82, back], LEAD);
    for (const [p, q] of [[[t - a - 0.1, y1 - 0.06], [t, y1 + 0.76]], [[t, y1 + 0.76], [t + a + 0.1, y1 - 0.06]]] as [P2, P2][]) f.slab([p, q, [q[0], q[1] + 0.16], [p[0], p[1] + 0.16]], -0.3, 0.06, STONE);
    f.box(t - a - 0.08, t + a + 0.08, y0, y0 + 0.2, -0.3, 0.05, STONE); ball(f, t, y1 + 0.88, -0.12, 0.15);
  };
  /** Small white skylight dormer high in the mansard. */
  const skylight = (f: Front, t: number, y: number, o: number) => { const h: Hole = {t, w: 0.86, y0: y + 0.12, y1: y + 0.88}; f.wall(rect(t - 0.55, t + 0.55, y, y + 1), [h], WHITE, o, 0.12); f.glaze(h, {frame: SASH, depth: 0.12, lights: 2, bar: 0.06}, o); f.quad([t - 0.55, y, o - 1.2], [t - 0.55, y, o], [t - 0.55, y + 1, o], [t - 0.55, y + 1, o - 1.2], WHITE); f.quad([t + 0.55, y, o], [t + 0.55, y, o - 1.2], [t + 0.55, y + 1, o - 1.2], [t + 0.55, y + 1, o], WHITE); f.box(t - 0.65, t + 0.65, y + 1, y + 1.08, o - 1.2, o + 0.14, LEAD); };
  /** Three-sided stone oriel with a window in each face. */
  const oriel = (f: Front, t: number, w: number, out: number, y0: number, y1: number, win: Row) => {
    const a = w / 2, k = out * 0.75, pts: P2[] = [[t - a, 0], [t - a + k, out], [t + a - k, out], [t + a, 0]], path = pts.map(p => f.at(p[0], p[1]));
    for (let i = 0; i < 3; i++) { const g = new Front(b, path[i], path[i + 1]), h: Hole = {t: g.len / 2, w: i === 1 ? g.len - 0.42 : g.len - 0.36, y0: win[0], y1: win[1]}; g.wall(rect(0, g.len, y0, y1), [h], STONE, 0, 0.16); sash(g, h, i === 1 ? 'two' : 'one', 0.16); }
    sweep(path, [[0, y0], [0.12, y0], [0.12, y0 + 0.22], [0, y0 + 0.3]], STONE); sweep(path, [[0, y1 - 0.3], [0.2, y1 - 0.12], [0.2, y1], [0, y1]], STONE); plane(path, y1, STONE); plane(path, y0, STONE, true);
    // corbel under the bay
    for (let i = 0; i < 3; i++) { const s = 0.85 - i * 0.24, p2 = pts.map(p => f.at(t + (p[0] - t) * s, p[1] * s)); sweep(p2, [[0, y0 - 0.32 * (i + 1)], [0.08, y0 - 0.32 * i]], STONE); plane(p2, y0 - 0.32 * (i + 1), STONE, true); }
    // openwork parapet
    sweep(path, [[0.12, y1 + 0.6], [0.16, y1 + 0.6], [0.16, y1 + 0.75], [-0.02, y1 + 0.75], [-0.02, y1 + 0.6]], STONE); for (let i = 0; i < 3; i++) { const g = new Front(b, path[i], path[i + 1]), n = Math.round(g.len / 0.27); for (let j = 0; j <= n; j++) { const x = Math.min(g.len - 0.07, Math.max(0.07, g.len * j / n)); bar(g, x - 0.06, x + 0.06, y1, y1 + 0.6, 0.01, 0.12, STONE); } }
  };
  /** A white glazed volume on a path: solid foot, big lights, optional clerestory, cornice. */
  const glasshouse = (f: Front, pts: P2[], y: {foot: number; sill: number; top: number; head: number}, o: {pitch: number; clear?: number; lid?: boolean}) => {
    const path = pts.map(p => f.at(p[0], p[1]));
    for (let i = 0; i < path.length - 1; i++) {
      const g = new Front(b, path[i], path[i + 1]), L = g.len, n = Math.max(1, Math.round(L / o.pitch));
      g.face(rect(0, L, y.foot, y.sill), [], 0, WHITE); g.face(rect(0, L, y.top, y.head), [], 0, WHITE); g.face(rect(0, L, y.sill, y.top), [], -0.1, 'glass');
      for (let k = 0; k <= n; k++) { const e = k === 0 || k === n, x = L * k / n, w = e ? 0.07 : 0.05; if (e) g.box(k ? L - w : 0, k ? L : w, y.sill, y.top, -0.09, 0, WHITE); else g.box(x - w, x + w, y.sill, y.top, -0.1, -0.01, SASH); }
      if (L > 0.8) for (const yy of o.clear ? [o.clear] : [y.sill + 0.5]) g.box(0.07, L - 0.07, yy - (o.clear ? 0.17 : 0.03), yy + (o.clear ? 0.17 : 0.03), -0.1, o.clear ? 0.02 : -0.03, o.clear ? WHITE : SASH);
      if (o.clear && L > 0.8) { const m = n * 2; for (let k = 0; k < m; k++) if (k % 2) { const x = L * k / m; g.box(x - 0.04, x + 0.04, o.clear + 0.17, y.top, -0.1, -0.015, SASH); } }
    }
    sweep(path, [[0, y.foot - 0.02], [0.08, y.foot], [0.08, y.foot + 0.14], [0, y.foot + 0.2]], WHITE); sweep(path, [[0, y.head - 0.3], [0.18, y.head - 0.16], [0.18, y.head], [0, y.head]], WHITE);
    plane(path, y.head, LEAD); plane(path, y.foot, WHITE, true);
    // the dark-beige screens under the floating foot
    const low = pts.map((p, i): P2 => [p[0] + (i < pts.length / 2 ? 0.35 : -0.35), Math.max(0, p[1] - 0.45)]).map(p => f.at(p[0], p[1])); sweep(low, [[0, 0], [0, y.foot]], BEIGE);
  };
  const whiteRail = (path: P2[], y: number, o: number) => {
    sweep(path, [[o - 0.09, y + 0.85], [o, y + 0.85], [o, y + 0.95], [o - 0.09, y + 0.95], [o - 0.09, y + 0.85]], WHITE); sweep(path, [[o - 0.07, y + 0.08], [o - 0.01, y + 0.08], [o - 0.01, y + 0.14], [o - 0.07, y + 0.14]], WHITE);
    for (let i = 0; i < path.length - 1; i++) { const g = new Front(b, path[i], path[i + 1]), n = Math.max(1, Math.round(g.len / 0.26)); for (let k = 0; k < n; k++) { const x = g.len * (k + 0.5) / n; bar(g, x - 0.045, x + 0.045, y, y + 0.85, o - 0.06, o - 0.02, WHITE); } }
  };
  /** Stone wall of the ornate ground floor with joints and its openings. */
  const ground = (f: Front, holes: Hole[], y1 = BASE, t0 = 0, t1 = f.len) => {
    f.wall(rect(t0, t1, 0, y1), holes, STONE, 0, 0.3); f.band(t0, t1, 0, 0.55, 0.1, STONE);
    for (const h of holes) { if (h.y0 > 1) f.band(h.t - h.w / 2 - 0.15, h.t + h.w / 2 + 0.15, h.y0 - 0.18, h.y0, 0.12, STONE); if (h.rise) { f.hood(h, STONE, 0.3, 0.09, 0.03); f.keystone(h, STONE, 0.4, -0.02, 0.6, 0.18); } }
  };
  const cornice = (f: Front, t0: number, t1: number, y = CORN, c: Col = STONE) => { f.run([[0, y - 0.25], [0.12, y - 0.25], [0.12, y + 0.1], [0.4, y + 0.32], [0.5, y + 0.5], [0.5, y + 0.7], [0, y + 0.7]], t0, t1, c); f.dentils(t0 + 0.1, t1 - 0.1, y - 0.08, y + 0.14, 0.72, 0.45, 0.14, c, 0.12); };
  const string = (f: Front, t0: number, t1: number, y = BASE) => f.run([[0, y], [0.12, y], [0.24, y + 0.16], [0.24, y + 0.26], [0, y + 0.3]], t0, t1, STONE);

  // ---------------------------------------------------------------- corner points
  const N0: P2 = [25.09, -27.22], N1: P2 = [11.62, -18.97], N2: P2 = [4.06, -14.32], N3: P2 = [-2.75, -9.8], N4: P2 = [-7.9, -6.6], K1: P2 = [-8.8, -3.05], S1: P2 = [5.45, 17.5], B0: P2 = [6.81, 16.8], B1: P2 = [15.28, 17.6], A0: P2 = [16.33, 18.05], A1: P2 = [24, 14.85], C0: P2 = [32.5, 9.45], C1: P2 = [38.26, 5.83], W0: P2 = [39.2, 6.2], W1: P2 = [42.08, 4.41], E0: P2 = [43.4, 2.6];
  const rows = (ts: [number, number, Kind?][], rr: Row[] = [R1, R2, R3]): Win[] => rr.flatMap(([y0, y1]) => ts.map(([t, w, kind]) => ({t, w, y0, y1, kind})));

  // ---------------------------------------------------------------- Amstel front (SW)
  {
    const f = new Front(b, K1, S1), L = f.len, arch = (t: number): Hole => ({t, w: 2.9, y0: 1.95, y1: 6.05, rise: 1.15}), m: Hole = round(16, 1.7, 1.95, 5.7);
    const arches = [2.45, 6.9, 11.3, 20, 23].map(arch); ground(f, [...arches, m]);
    for (const h of arches) f.glaze(h, {frame: SASH, depth: 0.3, lights: 3, transoms: [4.85], bar: 0.1}); f.glaze(m, {frame: SASH, depth: 0.3, lights: 2, transoms: [4.6], bar: 0.1});
    const axes: [number, number, Kind?][] = [[2.45, 1.5], [6.9, 2.3, 'three'], [11.4, 1.5], [16, 1.05], [20, 1.45], [23.1, 1.45]];
    const wins = rows(axes).filter(w => !(w.t === 16 && w.y0 === R1[0])); masonry(f, rect(0, L, BASE, EAVE), wins, BRICK, COURSES);
    string(f, 0, L); cornice(f, 0.1, L);
    for (const t of [0.55, 4.55, 9.25, 13.75, 18.15, L - 0.3]) pier(f, t);
    for (const t of [4.55, 9.25, 13.75, 18.15]) { f.box(t - 0.2, t + 0.2, 16.9, 18.35, 0.17, 0.34, STONE); }
    balcony(f, 6.9, 5, BASE + 0.32, 1.15, 'stone', 2); balcony(f, 21.5, 6.1, BASE + 0.32, 1.1, 'stone', 3);
    for (const [t, w] of [[2.45, 2.2], [6.9, 3.1], [11.4, 2.2], [20, 2.2], [23.1, 2.2]]) balcony(f, t, w, 11.6, 0.95, 'iron');
    balcony(f, 6.9, 1.9, 15.45, 0.75, 'iron'); balcony(f, 16, 1.9, 15.45, 0.75, 'iron');
    oriel(f, 16, 2.5, 0.9, BASE + 0.1, 10.9, [8.1, 10.35]);
    // pavilions with rounded glass ends
    const pav = (t0: number, t1: number, p: number): P2[] => [[t0, 0], [t0, p - 0.65], [t0 + 0.2, p - 0.2], [t0 + 0.65, p], [t1 - 0.65, p], [t1 - 0.2, p - 0.2], [t1, p - 0.65], [t1, 0]];
    for (const [t0, t1] of [[4.3, 14.6], [18.1, 24.75]]) glasshouse(f, pav(t0, t1, 1.75), {foot: 1.4, sill: 1.95, top: 4.75, head: 5.15}, {pitch: 1.15});
    // roof edge: gables and dormers
    gable(f, 6.9, 3.3, EAVE - 0.05, 4.3, {t: 6.9, w: 1.35, y0: EAVE + 0.5, y1: EAVE + 2.2}, 0.9);
    gable(f, 21.5, 6.1, EAVE - 0.05, 4.7, {t: 21.5, w: 1.7, y0: EAVE + 0.75, y1: EAVE + 2.75, rise: 0.85}, 1.35);
    dormer(f, 2.45, 1.25); dormer(f, 11.4, 1.25); dormer(f, 16, 0.95);
    for (const t of [4.75, 9.35, 13.3]) skylight(f, t, 22.6, -1.15);
    // roof letters on their frame, behind the gable
    const s = new Front(b, f.at(3.2, -2.6), f.at(11.6, -2.6)); letters(s, "DE L'EUROPE", s.len / 2, DECK + 0.75, 1.05, 7.8, 0, GILT, 0.07); s.box(0.2, s.len - 0.2, DECK + 0.6, DECK + 0.68, -0.08, 0, IRON); for (let i = 0; i < 5; i++) { const t = 0.4 + (s.len - 0.8) * i / 4; s.box(t - 0.04, t + 0.04, DECK - 0.02, DECK + 0.6, -0.08, -0.01, IRON); }
  }

  // ---------------------------------------------------------------- river corner: the round front
  {
    const back = new Front(b, S1, A0), f = new Front(b, B0, B1), w = new Bow(f, 0, f.len, 2.1), L = w.len, mid = L / 2, axes = [mid - 2.75, mid, mid + 2.75];
    back.face(rect(0, 1.7, 0, EAVE), [], 0, BRICK); back.face(rect(back.len - 1.3, back.len, 0, EAVE), [], 0, BRICK);
    for (const t of [0.75, back.len - 0.65]) pier(back, t, 0.6, 0.6, CORN, 0.17);
    const holes: Hole[] = [R1, R2, R3].flatMap(([y0, y1]) => axes.map(t => ({t, w: 1.5, y0, y1}))); w.wall(BASE - 0.4, EAVE, holes, BRICK, 0.2);
    for (const h of holes) {
      const l = h.t - 0.75, r = h.t + 0.75, tr = h.y0 + (h.y1 - h.y0) * 0.7; w.sheet(l, r, h.y0, h.y1, -0.2, 'glass');
      for (const [p, q, y0, y1] of [[l, l + 0.09, h.y0, h.y1], [r - 0.09, r, h.y0, h.y1], [h.t - 0.05, h.t + 0.05, h.y0 + 0.1, tr - 0.05], [l + 0.09, r - 0.09, h.y0, h.y0 + 0.1], [l + 0.09, r - 0.09, h.y1 - 0.09, h.y1], [l + 0.09, r - 0.09, tr - 0.05, tr + 0.05]]) w.sheet(p, q, y0, y1, -0.14, SASH);
      w.box(l - 0.18, l, h.y0, h.y1, 0, 0.05, STONE); w.box(r, r + 0.18, h.y0, h.y1, 0, 0.05, STONE); w.box(l - 0.35, r + 0.35, h.y1, h.y1 + 0.32, 0, 0.09, STONE); w.box(l - 0.25, r + 0.25, h.y0 - 0.16, h.y0, 0, 0.13, STONE);
      for (const k of [0.14, 0.66]) { const y = h.y0 + (h.y1 - h.y0) * k; w.box(l - 0.42, l - 0.18, y, y + 0.24, 0, 0.05, STONE); w.box(r + 0.18, r + 0.42, y, y + 0.24, 0, 0.05, STONE); }
    }
    for (const y of COURSES) { const on = holes.some(h => h.y0 - 0.2 < y + 0.17 && h.y1 + 0.35 > y); let s = 0; for (const t of on ? [...axes, null] : [null]) { const e = t === null ? L : t - 0.95; if (e - s > 0.1) w.box(s, e, y, y + 0.17, 0, 0.05, STONE); if (t !== null) s = t + 0.95; } }
    for (const [y0, y1, o] of [[CORN - 0.25, CORN + 0.1, 0.12], [CORN + 0.1, CORN + 0.4, 0.34], [CORN + 0.4, CORN + 0.7, 0.5]]) w.box(0, L, y0, y1, 0, o, STONE);
    w.plate(EAVE, 0, true, LEAD);
    // stone parapet with round openings between its rails
    w.box(0, L, EAVE, EAVE + 0.2, 0.05, 0.35, STONE); w.box(0, L, EAVE + 0.75, EAVE + 0.95, 0.05, 0.37, STONE); const nb = 22; for (let i = 0; i <= nb; i++) { const s = 0.12 + (L - 0.24) * i / nb; w.box(s - 0.1, s + 0.1, EAVE + 0.2, EAVE + 0.75, 0.12, 0.3, STONE); }
    // iron-railed balconies on the centre axis
    for (const y of [11.6, 15.45]) { const c = new Front(b, f.at(w.p(mid - 1.2, 0, 0)[0], w.p(mid - 1.2, 0, 0)[2]), f.at(w.p(mid + 1.2, 0, 0)[0], w.p(mid + 1.2, 0, 0)[2])); balcony(c, c.len / 2, 2.3, y, 1.1, 'iron'); }
    // the white brasserie window
    const g = new Bow(f, -0.35, f.len + 0.35, 2.75), G = g.len, low = new Bow(f, 0, f.len, 2.15), n = 5; low.sheet(0, low.len, 0, 1.45, 0, BEIGE); w.sheet(0, L, 1.4, BASE - 0.4, 0, BRICK);
    // the bay's flat back closes it behind
    { const n = Math.ceil(L / w.r / 0.17), xs = Array.from({length: n + 1}, (_, k) => w.p(L * k / n, 0, 0)[0]); f.face([[xs[0], 1.4], [xs[0], BASE - 0.4], ...xs.map((x): P2 => [x, EAVE]), [xs[n], BASE - 0.4], [xs[n], 1.4]], [], 0, BRICK); }
    g.sheet(0, G, 1.4, 2, 0, WHITE); g.plate(1.4, 0, false, WHITE); g.box(0, G, 1.4, 1.62, 0, 0.12, WHITE); g.sheet(0, G, 2, 5.95, -0.14, 'glass'); g.sheet(0, G, 4.5, 4.95, 0, WHITE); g.box(0, G, 4.55, 4.7, 0, 0.09, WHITE);
    g.sheet(0, G, 5.95, 6.7, 0, WHITE); g.box(0, G, 6.05, 6.25, 0, 0.1, WHITE); g.box(0, G, 6.45, 6.7, 0, 0.28, WHITE); g.plate(6.7, 0, true, LEAD);
    g.ledge(0, G, 2, -0.16, 0, true, WHITE); g.ledge(0, G, 4.5, -0.16, 0, false, WHITE); g.ledge(0, G, 4.95, -0.12, 0, true, WHITE); g.ledge(0, G, 5.95, -0.12, 0, false, WHITE);
    for (let i = 0; i <= n; i++) { const s = Math.min(G - 0.2, Math.max(0.2, G * i / n)); g.box(s - 0.2, s + 0.2, 2, 4.5, -0.16, 0.05, WHITE); g.box(s - 0.2, s + 0.2, 4.95, 5.95, -0.12, 0.05, WHITE); }
    g.box(0.4, G - 0.4, 2.42, 2.5, -0.15, -0.06, SASH);
    for (let i = 0; i < n; i++) for (let k = 1; k < 6; k++) { const s = G * i / n + 0.2 + (G / n - 0.4) * k / 6; g.box(s - 0.055, s + 0.055, 4.95, 5.95, -0.11, -0.02, SASH); }
    const rail = Array.from({length: 13}, (_, i) => { const p = g.p(G * i / 12, 0, 0.12); return f.at(p[0], p[2]); }); whiteRail(rail, 6.7, 0);
    // dormer on the centre axis, two raking brick parapets behind it
    const top = f.at(f.len / 2 - 1.5, 1.55), top2 = f.at(f.len / 2 + 1.5, 1.55), d = new Front(b, top, top2); dormer(d, d.len / 2, 1.3, EAVE + 0.1, 2.3);
    const rake = (p: P2, q: P2, left: boolean) => {
      const R = new Front(b, p, q), Q = new Front(b, q, p), l = R.len, ring: P2[] = left ? [[0, EAVE], [l, EAVE], [l, EAVE + 1.1], [1.1, 25.1], [0.25, 25.1], [0, 24]] : [[0, EAVE], [l, EAVE], [l, 24], [l - 0.25, 25.1], [l - 1.1, 25.1], [0, EAVE + 1.1]];
      R.slab(ring, -0.2, 0.2, BRICK); Q.face(ring.map(([x, y]): P2 => [l - x, y]).reverse(), [], 0.2, BRICK);
      const [a, c]: P2[] = left ? [ring[3], ring[2]] : [ring[5], ring[4]], edge: P2[] = left ? [c, [c[0], c[1] + 0.26], [a[0], a[1] + 0.26], a] : [a, c, [c[0], c[1] + 0.26], [a[0], a[1] + 0.26]]; R.slab(edge, -0.27, 0.27, STONE);
      const x = left ? 0.65 : l - 0.65; R.box(x - 0.42, x + 0.42, 25.1, 25.75, -0.27, 0.3, STONE); ball(R, x, 25.75, 0, 0.26);
      for (const y of [20.4, 21.4, 22.4, 23.4]) { const u = 1.1 + (l - 1.1) * (25.1 - y) / (25.1 - EAVE - 1.1); const [s, e] = left ? [0.05, Math.min(l, u) - 0.15] : [Math.max(0, l - u) + 0.15, l - 0.05]; if (e - s > 0.2) R.band(s, e, y, y + 0.17, 0.05, STONE, 0.2); }
    };
    rake(back.at(0.5, 0.05), f.at(f.len / 2 - 1.1, 0.35), true); rake(f.at(f.len / 2 + 1.1, 0.35), back.at(back.len - 0.35, 0.05), false);
  }

  // ---------------------------------------------------------------- Amstel side (SE): entrance, gabled bay, white oriel
  {
    const f = new Front(b, A0, A1), L = f.len, door = round(1.15, 1.25, 1.95, 5.6), win: Hole = {t: 3.95, w: 2.3, y0: 2.1, y1: 4.9};
    f.wall(rect(0, L, 0, BASE), [door, win], BRICK, 0, 0.3); f.band(0, L, 0, 0.6, 0.1, STONE); for (const y of [1.2, 2.6, 3.7, 6.4]) { f.band(0, 0.35, y, y + 0.2, 0.05, STONE); if (y > 6) f.band(2.1, 5.6, y, y + 0.2, 0.05, STONE); else { f.band(1.95, 2.55, y, y + 0.2, 0.05, STONE); f.band(5.3, 5.62, y, y + 0.2, 0.05, STONE); } }
    f.surround(door, STONE, 0.28, 0.1); f.hood(door, STONE, 0.2, 0.16, 0.28); f.glaze(door, {frame: WOOD, depth: 0.3, lights: 2, transoms: [4.2], bar: 0.12});
    f.surround(win, STONE, 0.2, 0.06); f.glaze(win, {frame: SASH, depth: 0.3, lights: 4, transoms: [3.8, 4.35], bar: 0.09}); for (const t of [3.2, 3.95, 4.7]) f.slab(outline(round(t, 0.62, 5.25, 5.85)), 0, 0.05, STONE);
    f.box(0.4, 1.9, 4.15, 4.25, 0, 0.95, IRON); f.run([[0, 4.25], [0.95, 4.25], [0.85, 4.55], [0.5, 4.85], [0, 4.98]], 0.4, 1.9, IRON);   // the dark door hood
    masonry(f, rect(0, L, BASE, EAVE), [...rows([[1.15, 0.95], [3.95, 2.2, 'three']]), {t: 6.95, w: 1.45, y0: R3[0] + 0.25, y1: R3[1]}], BRICK, COURSES);
    string(f, 0, 5.6); cornice(f, 0, L); pier(f, 0.25, 0.4); pier(f, 2.25, 0.45); pier(f, 5.5, 0.35); pier(f, L - 0.25, 0.4, 0.6, 25.6);
    balcony(f, 3.95, 3.1, BASE + 0.32, 1.0, 'stone'); balcony(f, 3.95, 2.9, 11.6, 0.95, 'iron'); gable(f, 3.95, 3.2, EAVE - 0.05, 3.6, {t: 3.95, w: 1.1, y0: EAVE + 0.5, y1: EAVE + 2.1, rise: 0.55}, 0.95); dormer(f, 7, 1.05);
    // steps to the terrace and the balustraded landing
    f.box(0.35, 5.3, 1.55, 1.8, 0, 1.3, STONE); f.box(2.0, 5.3, 0, 1.55, 0, 1.15, STONE); f.box(2.0, 5.3, 2.55, 2.7, 1.05, 1.28, STONE); for (let t = 2.1; t < 5.3; t += 0.28) f.box(t - 0.06, t + 0.06, 1.8, 2.55, 1.1, 1.22, STONE);
    for (let i = 0; i < 7; i++) f.box(0.4, 1.9, 0, 1.55 - 0.22 * i, 1.3 + 0.28 * i, 1.58 + 0.28 * i, STONE);
    for (const t of [0.42, 1.88]) { f.quad([t - 0.03, 2.6, 1.3], [t + 0.03, 2.6, 1.3], [t + 0.03, 1.2, 3.25], [t - 0.03, 1.2, 3.25], WHITE); f.slab([[t - 0.03, 0.2], [t + 0.03, 0.2], [t + 0.03, 1.22], [t - 0.03, 1.22]], 3.19, 3.25, WHITE); f.box(t - 0.03, t + 0.03, 1.55, 2.6, 1.24, 1.3, WHITE); for (let i = 0; i < 6; i++) f.box(t - 0.02, t + 0.02, 1.33 - 0.22 * i, 2.45 - 0.21 * i, 1.42 + 0.28 * i, 1.46 + 0.28 * i, WHITE); }
    // the white stacked oriel: rounded corners, slatted panels between glazed storeys
    const t = 6.95, a = 1.2, p = 1.1, pts: P2[] = [[t - a, 0], [t - a, p - 0.5], [t - a + 0.2, p - 0.12], [t - a + 0.55, p], [t + a - 0.55, p], [t + a - 0.2, p - 0.12], [t + a, p - 0.5], [t + a, 0]], path = pts.map(q => f.at(q[0], q[1]));
    const glass: Row[] = [[2.9, 5.3], [6, 7.35], [8.55, 10.9], [12.2, 14.6]]; let y0 = 1.5;
    for (const [g0, g1] of [...glass, [15.2, 15.2]] as Row[]) {
      sweep(path, [[0, y0], [0, g0]], WHITE); sweep(path, [[0, y0], [0.07, y0], [0.07, y0 + 0.16], [0, y0 + 0.16]], WHITE); if (g0 < 15) { sweep(path, [[0, g0 - 0.12], [0.07, g0 - 0.12], [0.07, g0], [0, g0]], WHITE); sweep(path, [[-0.12, g0], [-0.12, g1]], 'glass'); sweep(path, [[0, g0], [-0.12, g0]], WHITE); sweep(path, [[-0.12, g1], [0, g1]], WHITE); for (let i = 1; i < path.length - 1; i++) { const g = new Front(b, path[i], path[i + 1 < path.length ? i + 1 : i]); if (i === 1 || i === 3 || i === 5) g.box(0, 0.09, g0, g1, -0.1, 0.01, WHITE); if (i === 3 || i === 5 || i === 1) g.box(g.len - 0.09, g.len, g0, g1, -0.1, 0.01, WHITE); } const c = new Front(b, path[3], path[4]); c.box(0.09, c.len - 0.09, g1 - 0.72, g1 - 0.66, -0.12, -0.02, WHITE); if (g0 > 8) for (const k of [1, 2, 3]) c.box(c.len * k / 4 - 0.02, c.len * k / 4 + 0.02, g1 - 0.66, g1, -0.12, -0.03, WHITE); }
      y0 = g1;
    }
    sweep(path, [[0, 15.0], [0.22, 15.12], [0.22, 15.3], [0, 15.3]], WHITE); plane(path, 15.3, LEAD); plane(path, 1.5, WHITE, true); for (const s of [-0.85, 0.85]) bracket(f, t + s, 1.5, 0.95, 0.75, WHITE);
  }

  // ---------------------------------------------------------------- the four-storey bay over the conservatory, the brown annex
  {
    const f = new Front(b, A1, C0), L = f.len, rr: Row[] = [[7.5, 10.5], [12.4, 14.6], [16.2, 18.1], [19.3, 21.1]], top = 22;
    const axes: [number, number, Kind?][] = [[2, 2.2, 'three'], [5.05, 1.25], [8.1, 2.2, 'three']];
    f.face(rect(0, L, 0, BASE), [], 0, BRICK); masonry(f, rect(0, L, BASE, top), rows(axes, rr).map(w => w.y0 > 19 ? {...w, w: 1.4, kind: 'two' as Kind} : w), BRICK, [8.8, 11.35, 11.9, 13.4, 15.3, 15.75, 17.1, 18.75, 20.2]);
    f.dentils(0.5, L - 0.5, 18.95, 19.08, 0.5, 0.5, 0.07, STONE); f.run([[0, 21.75], [0.2, 21.75], [0.38, 22], [0.38, 22.15], [0, 22.15]], 0, L, STONE); pier(f, 0.3, 0.5, 7.6, 25.7); pier(f, L - 0.3, 0.5, 7.6, 25.7); for (const t of [0.3, L - 0.3]) ball(f, t, 25.7, 0.05, 0.28);
    balcony(f, 5.05, 9, 12.05, 1.15, 'iron', 4); balcony(f, 2, 3, 15.85, 1, 'iron'); balcony(f, 8.1, 3, 15.85, 1, 'iron');
    // set-back pale top storey with its own balustrade and the second roof sign
    const u = new Front(b, f.at(0, -1.4), f.at(L, -1.4)), hs: Hole[] = [1.9, 4, 6.1, 8.2].map(t => ({t, w: 1.3, y0: 22.7, y1: 24.3})); u.wall(rect(0, L, top, 25), hs, BEIGE, 0, 0.15); for (const h of hs) u.glaze(h, {frame: SASH, depth: 0.15, lights: 2, bar: 0.08});
    plane([f.at(0, 0), f.at(L, 0), f.at(L, -1.4), f.at(0, -1.4)], top + 0.02, LEAD); u.box(-0.0, L, 25, 25.3, -0.3, 0.35, STONE); f.box(0.6, L - 0.6, 22.95, 23.05, -0.12, -0.02, IRON); for (let t = 0.7; t < L - 0.6; t += 0.32) bar(f, t - 0.02, t + 0.02, 22.1, 22.95, -0.09, -0.05, IRON);
    letters(u, "DE L'EUROPE", L / 2 - 0.4, 25.75, 1.0, 7.2, 0.1, GILT, 0.07); u.box(1, L - 1.8, 25.6, 25.68, 0, 0.1, IRON); for (const t of [1.3, 3.6, 5.9, 8]) u.box(t - 0.04, t + 0.04, 25.28, 25.6, 0, 0.09, IRON);
    // annex, four narrow axes
    const g = new Front(b, C0, C1), G = g.len, cr: Row[] = [[8.4, 10.6], [11.9, 14.1], [15.4, 17.6], [18.8, 20.9]], ax = [0, 1, 2, 3].map(k => 0.95 + k * (G - 1.9) / 3);
    g.face(rect(0, G, 0, BASE), [], 0, BROWN); masonry(g, rect(0, G, BASE, top), cr.flatMap(([a, c]) => ax.map(t => ({t, w: 1.1, y0: a, y1: c, plain: true}))), BROWN, [11.1, 14.6, 18.1]); g.run([[0, 21.5], [0.18, 21.5], [0.34, 21.75], [0.34, 22], [0, 22]], 0, G, BROWN);
    for (const y of [11.32, 14.82, 18.32]) g.dentils(0.2, G - 0.2, y, y + 0.12, 0.42, 0.4, 0.05, STONE); pier(g, G - 0.2, 0.35, 7.6, 21.5, 0.12);
    const v = new Front(b, g.at(0, -1.2), g.at(G, -1.2)), vh: Hole[] = ax.map(t => ({t, w: 1.1, y0: 22.8, y1: 24.2})); v.wall(rect(0, G, top, 24.9), vh, BROWN, 0, 0.15); for (const h of vh) v.glaze(h, {frame: SASH, depth: 0.15, lights: 2, bar: 0.08}); plane([g.at(0, 0), g.at(G, 0), g.at(G, -1.2), g.at(0, -1.2)], top + 0.02, LEAD);
    v.box(0, G, 24.9, 25.1, -0.3, 0.25, LEAD); g.box(0, G, 22.95, 23.03, -0.12, -0.04, IRON); for (let t = 0.15; t < G; t += 0.4) bar(g, t - 0.02, t + 0.02, 22, 22.95, -0.1, -0.06, IRON);
    // the conservatory in two lengths, its roof terrace
    const cons = (h: Front, t0: number, t1: number, p: number, sign: boolean) => {
      const pts: P2[] = [[t0, 0], [t0, p], [t1, p], [t1, 0]]; glasshouse(h, pts, {foot: 2.45, sill: 2.6, top: 6.45, head: 6.95}, {pitch: 1.55, clear: 4.95}); const path = pts.map(q => h.at(q[0], q[1])); sweep(path, [[-0.04, 1.55], [0.04, 1.55], [0.04, 2.45], [-0.04, 2.45]], IRON); whiteRail(path, 6.95, 0.02);
      if (sign) { const s = new Front(b, path[1], path[2]); letters(s, "HOTEL DE L'EUROPE", s.len / 2, 1.8, 0.42, 7.6, 0.1, GILT, 0.035); }
    };
    cons(f, 0.35, L - 0.35, 1.3, true); cons(g, 0.2, G - 0.1, 1.05, false);
  }

  // ---------------------------------------------------------------- the white wing's first bay, the blind party walls
  {
    const j = new Front(b, C1, W0); j.face(rect(0, j.len, 0, 18.7), [], 0, WHITE); const f = new Front(b, W0, W1), L = f.len, ax = [0.95, 2.45], g: Win[] = ax.map(t => ({t, w: 1.15, y0: 1, y1: 6, plain: true})), rr: Row[] = [[7.6, 10.2], [11.4, 13.8], [15, 17.2]];
    masonry(f, rect(0, L, 0, BASE), g, WHITE, [], [0, L], WHITE); masonry(f, rect(0, L, BASE, 18.7), rr.flatMap(([y0, y1]) => ax.map(t => ({t, w: 1.15, y0, y1, plain: true}))), BROWN, [], [0, L], WHITE);
    for (const t of [0.12, L / 2, L - 0.12]) f.box(t - 0.12, t + 0.12, BASE, 18, 0, 0.1, WHITE); f.run([[0, 17.8], [0.15, 17.8], [0.35, 18.15], [0.35, 18.4], [0, 18.4]], 0, L, WHITE); f.band(0, L, BASE - 0.1, BASE + 0.25, 0.16, WHITE);
    const e = new Front(b, W1, E0); e.face(rect(0, e.len, 0, 18.7), [], 0, BROWN); const p = new Front(b, E0, N0), P = p.len; p.face([[0, 0], [P, 0], [P, 19.4], [P - 3.4, 19.4], [P - 3.4, DECK], [2.9, DECK], [2.9, 18.7], [0, 18.7]], [], 0, BROWN);
    const inner = p.at(2.9); plane([W0, W1, E0, inner, [36.9, 3.7], C1], 18.7, LEAD); for (const [q, r] of [[C1, [36.9, 3.7]], [[36.9, 3.7], inner]] as [P2, P2][]) { const s = new Front(b, q, r); s.face(rect(0, s.len, 18.65, DECK), [], 0, BROWN); }
  }

  // ---------------------------------------------------------------- Nieuwe Doelenstraat: annex 8-6
  {
    const f = new Front(b, N0, N1), L = f.len, pitch = 2.5, ax = Array.from({length: 6}, (_, k) => L / 2 + (k - 2.5) * pitch), rr: Row[] = [[5.55, 7.4], [8.6, 10.5], [11.9, 13.8], [15.1, 16.9]];
    const gw: Hole[] = ax.map((t, k) => ({t, w: 1.65, y0: k === 2 ? 0.1 : 1.25, y1: 4.3})); f.wall(rect(0, L, 0, 4.85), gw, STONE, 0, 0.25); f.band(0, L, 0, 0.5, 0.08, STONE);
    gw.forEach((h, k) => { if (k !== 2) return f.glaze(h, {frame: SASH, depth: 0.25, lights: 2, transoms: [3.35], bar: 0.1}); f.glaze({...h, y0: 2.75}, {frame: SASH, depth: 0.25, lights: 4, transoms: [3.5], bar: 0.07}); f.patch(h.t - 0.82, h.t + 0.82, 0.1, 2.75, -0.2, GREEN); for (const s of [-0.41, 0.41]) for (const y of [0.3, 0.92, 1.54, 2.12]) f.box(h.t + s - 0.27, h.t + s + 0.27, y, y + 0.46, -0.2, -0.15, IRON); });
    for (let k = 0; k <= 6; k++) { const t = Math.min(L - 0.3, Math.max(0.3, ax[0] + (k - 0.5) * pitch)); for (const y of [0.6, 1.35, 2.1, 2.85, 3.6]) f.band(t - 0.28, t + 0.28, y, y + 0.68, 0.06, STONE); }
    f.run([[0, 4.85], [0.3, 4.92], [0.38, 5.12], [0, 5.2]], 0, L, STONE);
    masonry(f, rect(0, L, 4.85, 19.4), rr.flatMap(([y0, y1]) => ax.map(t => ({t, w: 1.6, y0, y1, plain: true}))), BROWN, []); for (let k = 0; k <= 6; k++) { const t = Math.min(L - 0.24, Math.max(0.24, ax[0] + (k - 0.5) * pitch)); f.box(t - 0.24, t + 0.24, 5.2, 18.1, 0, 0.2, BROWN); f.slab([[t - 0.24, 18.1], [t + 0.24, 18.1], [t, 18.65]], 0, 0.2, STONE); }
    f.run([[0, 18.85], [0.25, 18.95], [0.38, 19.2], [0.38, 19.4], [0, 19.4]], 0, L, STONE);
    const u = new Front(b, f.at(0, -2.2), f.at(L, -2.2)), hs: Hole[] = ax.map(t => ({t, w: 1.6, y0: 20.2, y1: 21.9})); u.wall(rect(0, L, 19.4, 22.4), hs, BROWN, 0, 0.15); for (const h of hs) u.glaze(h, {frame: SASH, depth: 0.15, lights: 3, bar: 0.08}); plane([f.at(0, 0), f.at(L, 0), f.at(L, -2.2), f.at(0, -2.2)], 19.41, LEAD);
    u.quad([0, 22.4, 0.25], [L, 22.4, 0.25], [L, DECK, -1.8], [0, DECK, -1.8], SLATE); u.box(0, L, 22.25, 22.4, 0, 0.25, STONE);
  }

  // ---------------------------------------------------------------- Nieuwe Doelenstraat: entrance bay, oriel bay, gable bay
  {
    const f = new Front(b, N1, N2), L = f.len, ax: [number, number, Kind?][] = [[1.55, 1.35], [4.6, 1.35], [7.4, 1.35]];
    // stone frontispiece with its green door, pairs of windows and pediment
    const pair: Hole[] = [1.03, 2.07].flatMap(t => [{t, w: 0.72, y0: 2.7, y1: 4.55}, {t, w: 0.72, y0: 5.3, y1: 6.1}]), door: Hole = {t: 1.55, w: 1.5, y0: 0.1, y1: 2.05}, hall: Hole = {t: 5.7, w: 3.4, y0: 0.1, y1: 3.3}, over: Hole[] = [4.4, 5.27, 6.13, 7].map(t => ({t, w: 0.6, y0: 4.35, y1: 5.15}));
    f.wall(rect(0, L, 0, BASE), [...pair, door, hall, ...over], STONE, 0, 0.25); for (const h of [...pair, ...over]) f.glaze(h, {frame: SASH, depth: 0.25, lights: 2, transoms: [(h.y0 + h.y1) / 2], bar: 0.06});
    f.patch(0.8, 2.3, 0.1, 2.05, -0.2, GREEN); for (const s of [-0.37, 0.37]) for (const y of [0.3, 0.9, 1.5]) f.box(1.55 + s - 0.24, 1.55 + s + 0.24, y, y + 0.42, -0.2, -0.15, IRON);
    f.glaze(hall, {frame: WOOD, depth: 0.25, lights: 4, transoms: [2.5], bar: 0.14}); f.band(0.35, 2.75, 4.72, 5.12, 0.07, STONE); f.box(0.25, 2.85, 6.28, 6.45, 0, 0.3, STONE); f.slab([[0.15, 6.45], [2.95, 6.45], [1.55, 7.35]], 0, 0.3, STONE); f.slab([[0.75, 6.56], [2.35, 6.56], [1.55, 7.08]], 0.3, 0.34, BEIGE); for (const t of [0.3, 2.8]) f.box(t - 0.17, t + 0.17, 0.5, 6.28, 0, 0.1, STONE);
    masonry(f, rect(0, L, BASE, EAVE), rows(ax), BRICK, COURSES); f.run([[0, 6.75], [0.14, 6.75], [0.3, 6.98], [0.3, BASE + 0.1], [0, BASE + 0.14]], 3.1, L, STONE); letters(f, "HOTEL DE L'EUROPE", 5.75, 5.75, 0.45, 4.9, 0.08, GILT, 0.035);
    pier(f, 0.25, 0.4); pier(f, 3.1, 0.4); cornice(f, 0, L); for (const [t] of ax) dormer(f, t, 1.15);
    // awning
    f.quad([3.35, 3.25, 2.7], [8.05, 3.25, 2.7], [8.05, 4.2, 0.05], [3.35, 4.2, 0.05], BEIGE); f.quad([8.05, 3.19, 2.7], [3.35, 3.19, 2.7], [3.35, 4.14, 0.05], [8.05, 4.14, 0.05], BEIGE); f.box(3.35, 8.05, 2.9, 3.25, 2.62, 2.7, BEIGE);
    for (const t of [3.35, 8.05]) { const v = [[t, 2.9, 0.05], [t, 2.9, 2.7], [t, 3.25, 2.7], [t, 4.2, 0.05]] as [number, number, number][]; f.quad(v[0], v[1], v[2], v[3], BEIGE); f.quad(v[3], v[2], v[1], v[0], BEIGE); f.column(t < 5 ? t + 0.08 : t - 0.08, 2.6, 0, 2.95, 0.045, IRON, 6); }
  }
  {
    const f = new Front(b, N2, N3), L = f.len, seg = (t: number, w: number): Hole => ({t, w, y0: 1.2, y1: 4.75}), hs = [seg(1.35, 1.35), seg(3.75, 1.5), seg(6.5, 1.75)];
    f.wall(rect(0, L, 0, BASE), hs, STONE, 0, 0.28); f.band(0, L, 0, 0.55, 0.1, STONE); for (const h of hs) { f.glaze(h, {frame: SASH, depth: 0.28, lights: 2, transoms: [3.75], bar: 0.1}); const a: Hole = {t: h.t, w: h.w, y0: 4.75, y1: 5.45, rise: 0.6}; f.hood(a, STONE, 0.24, 0.1, 0.02); f.keystone(a, STONE, 0.34, 0, 0.45, 0.17); f.band(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, 1.02, 1.2, 0.12, STONE); }
    for (const [p, q] of [[2.2, 2.85], [4.72, 5.45], [7.55, L - 0.05]]) for (const y of [1.3, 2.25, 3.2, 4.15]) f.band(p, q, y, y + 0.55, 0.05, BRICK);
    const ax: [number, number, Kind?][] = [[2.5, 1.3], [6.5, 1.25]]; masonry(f, rect(0, L, BASE, EAVE), rows(ax).filter(w => !(w.t === 2.5 && w.y0 === R1[0])), BRICK, COURSES); string(f, 0, L); cornice(f, 0, L); pier(f, 0.25, 0.4); pier(f, 4.5, 0.4);
    oriel(f, 2.5, 2.9, 0.95, BASE + 0.05, 10.9, [8.0, 10.3]); balcony(f, 2.5, 2.1, 15.45, 0.85, 'iron'); dormer(f, 2.5, 1.2); dormer(f, 6.5, 1.2);
  }
  {
    const f = new Front(b, N3, N4), L = f.len, ax: [number, number, Kind?][] = [[1.65, 1.35], [4.35, 1.35]], hs: Hole[] = [1.65, 4.35].map(t => ({t, w: 2.05, y0: 0.9, y1: 5.75, rise: 1}));
    ground(f, hs); for (const h of hs) f.glaze(h, {frame: SASH, depth: 0.3, lights: 3, transoms: [4.55], bar: 0.1}); f.column(L / 2, 0.12, 0.55, 4.6, 0.17, WOOD); f.box(L / 2 - 0.24, L / 2 + 0.24, 4.6, 4.95, 0, 0.34, STONE);
    masonry(f, rect(0, L, BASE, EAVE), rows(ax), BRICK, COURSES); string(f, 0, L); cornice(f, 0, L); pier(f, 0.3, 0.5); pier(f, L - 0.3, 0.5); balcony(f, L / 2, L - 0.5, BASE + 0.32, 1.15, 'stone', 3); for (const [t] of ax) balcony(f, t, 2.1, 11.6, 0.9, 'iron');
    for (const y of [14.95]) f.box(0.75, L - 0.75, y, y + 0.34, 0.05, 0.12, STONE);
    gable(f, L / 2, L - 0.5, EAVE - 0.05, 4.6, null, 1.1); const rose = (r: number) => Array.from({length: 16}, (_, k) => [L / 2 + r * Math.cos(k * Math.PI / 8), EAVE + 2.2 + r * Math.sin(k * Math.PI / 8)] as P2); f.slab(rose(0.95), 0.04, 0.14, STONE); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; f.disc(L / 2 + 0.55 * Math.cos(a), EAVE + 2.2 + 0.55 * Math.sin(a), 0.2, 0.19, SLATE, 8); } f.disc(L / 2, EAVE + 2.2, 0.16, 0.19, SLATE, 8);
  }

  // ---------------------------------------------------------------- bridge corner: Freddy's, the round oriel, the copper spire
  {
    const f = new Front(b, N4, K1), L = f.len, m = L / 2, door: Hole = {t: m, w: 1.6, y0: 0.35, y1: 3.2}, fan: Hole = {t: m, w: 1.7, y0: 3.95, y1: 5.05, rise: 0.84}, win = round(m, 1.6, 7.8, 10.25);
    f.wall(rect(0, L, 0, BASE), [door, fan], STONE, 0, 0.3); f.band(0, L, 0, 0.35, 0.12, STONE); f.glaze(door, {frame: WOOD, depth: 0.3, lights: 2, transoms: [0.95], bar: 0.17}); f.glaze(fan, {frame: SASH, depth: 0.3, lights: 1, bar: 0.1}); f.hood(fan, STONE, 0.3, 0.1, 0.02); f.keystone(fan, STONE, 0.4, 0, 0.55, 0.2); f.surround(door, STONE, 0.2, 0.08); f.disc(m, 3.58, 0.2, 0.06, GREEN, 12); f.box(m - 1.1, m + 1.1, 0, 0.18, 0.12, 0.75, STONE);
    f.wall(rect(0, L, BASE, EAVE), [win], STONE, 0, 0.3); f.glaze(win, {frame: SASH, depth: 0.3, lights: 2, transoms: [9.4], bar: 0.1}); f.surround(win, STONE, 0.2, 0.07); string(f, 0, L);
    // balustraded balcony on heavy consoles
    balcony(f, m, L - 0.35, BASE + 0.32, 1.25, 'stone', 2);
    // bowl of the oriel, corbelled out over the arched window
    for (const [y, p] of [[10.55, 0.35], [10.8, 0.72], [11.05, 1.02], [11.3, 1.25]]) { const w = new Bow(f, 0.12, L - 0.12, p); w.box(0, w.len, y, y + 0.25, 0, 0.03, STONE); }
    for (const s of [-1, 1]) bracket(f, m + s * (m - 0.35), 10.55, 0.55, 2.2, STONE, 0.36);
    // round oriel: curved on its front, one flat face with a window on either side
    const w = new Bow(f, 0.05, L - 0.05, 1.42), W = w.len, sc = 0.44 * w.r, sf = 1.1 * w.r, lights: Row[] = [[12.3, 14.5], [15.85, 18]], q = (s: number, y: number, o: number) => w.p(s, y, o) as [number, number, number], M = W / 2;
    w.sheet(0, M - sf, 11.55, EAVE, 0, STONE); w.sheet(M + sf, W, 11.55, EAVE, 0, STONE); w.sheet(M - sc, M - 0.65, 11.55, EAVE, 0, STONE); w.sheet(M + 0.65, M + sc, 11.55, EAVE, 0, STONE); w.plate(11.55, 0, false, STONE);
    for (const [y0, y1] of [[11.55, 12.3], [14.5, 15.85], [18, EAVE]] as Row[]) w.sheet(M - 0.65, M + 0.65, y0, y1, 0, STONE);
    for (const [y0, y1] of lights) {
      const l = M - 0.65, e = M + 0.65, tr = y0 + 1.55; w.ledge(l, e, y0, -0.18, 0, true, STONE); w.ledge(l, e, y1, -0.18, 0, false, STONE); f.quad(q(l, y0, 0), q(l, y0, -0.18), q(l, y1, -0.18), q(l, y1, 0), STONE); f.quad(q(e, y0, -0.18), q(e, y0, 0), q(e, y1, 0), q(e, y1, -0.18), STONE);
      w.sheet(l, e, y0, y1, -0.18, 'glass'); for (const [p, r, a, c] of [[l, l + 0.08, y0, y1], [e - 0.08, e, y0, y1], [l + 0.08, e - 0.08, y0, y0 + 0.09], [l + 0.08, e - 0.08, y1 - 0.08, y1], [M - 0.045, M + 0.045, y0 + 0.09, tr - 0.04]]) w.sheet(p, r, a, c, -0.12, SASH); w.sheet(l + 0.08, e - 0.08, tr - 0.04, tr + 0.04, -0.12, WHITE);
    }
    for (const [s0, s1] of [[M - sf, M - sc], [M + sc, M + sf]]) { const u = q(s0, 0, 0), v = q(s1, 0, 0), g = new Front(b, f.at(u[0], u[2]), f.at(v[0], v[2])), hs: Hole[] = lights.map(([y0, y1]) => ({t: g.len / 2, w: 0.8, y0, y1})); g.wall(rect(0, g.len, 11.55, EAVE), hs, STONE, 0, 0.18); for (const h of hs) g.glaze(h, {frame: SASH, depth: 0.18, lights: 1, transoms: [h.y0 + 1.55], bar: 0.08}); }
    for (const [y0, y1, o] of [[11.55, 11.8, 0.12], [12.05, 12.25, 0.09], [14.75, 14.95, 0.09], [15.3, 15.5, 0.12], [18.25, 18.4, 0.08], [CORN, CORN + 0.35, 0.18], [CORN + 0.35, EAVE, 0.38]]) w.box(0, W, y0, y1, -0.11, o, STONE);
    w.plate(EAVE, 0, true, LEAD);
    // lantern and spire
    const c = f.at(m, -0.15), ring = (r: number, n: number, turn = 0): P2[] => Array.from({length: n}, (_, k) => { const a = turn + k * 2 * Math.PI / n; return [c[0] + r * Math.sin(a), c[1] + r * Math.cos(a)] as P2; });
    const turn = Math.atan2(f.at(m, 5)[0] - c[0], f.at(m, 5)[1] - c[1]) - Math.PI / 8, oct = ring(1.75, 8, turn);
    oct.forEach((p, i) => { const g = new Front(b, p, oct[(i + 1) % 8]), h = round(g.len / 2, 0.66, 20.55, 22.15); if ((p[0] + oct[(i + 1) % 8][0]) / 2 - c[0] > 0.6) { g.face(rect(0, g.len, EAVE - 0.05, 22.9), [], 0, STONE); return; } g.wall(rect(0, g.len, EAVE - 0.05, 22.9), [h], STONE, 0, 0.15); g.glaze(h, {frame: SASH, depth: 0.15, lights: 1, transoms: [21.75], bar: 0.07}); });
    sweep(oct, [[0, 20.1], [0.12, 20.2], [0.12, 20.35], [0, 20.35]], STONE, true); sweep(oct, [[0, 22.55], [0.18, 22.75], [0.32, 22.8], [0.32, 23.05], [0, 23.05]], STONE, true);
    const spire: P2[] = [[2.1, 23.05], [1.72, 23.35], [1.2, 24.6], [0.62, 26.8], [0.3, 28], [0.36, 28.1], [0.1, 28.25]];
    for (let i = 1; i < spire.length; i++) { const p = ring(spire[i - 1][0], 8, turn), q = ring(spire[i][0], 8, turn), v: number[] = []; for (let k = 0; k < 8; k++) { const n = (k + 1) % 8, A = [p[k][0], spire[i - 1][1], p[k][1]], B = [p[n][0], spire[i - 1][1], p[n][1]], C = [q[n][0], spire[i][1], q[n][1]], D = [q[k][0], spire[i][1], q[k][1]]; v.push(...A, ...B, ...C, ...A, ...C, ...D); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); b.add(g, COPPER); }
    plane(oct.map(p => [c[0] + (p[0] - c[0]) * 1.2, c[1] + (p[1] - c[1]) * 1.2] as P2), 23.05, COPPER, true); const top = new T.SphereGeometry(0.22, 8, 6).translate(c[0], 28.42, c[1]); b.add(top.toNonIndexed(), COPPER); b.add(new T.CylinderGeometry(0.03, 0.05, 0.75, 6).translate(c[0], 28.95, c[1]).toNonIndexed(), COPPER);
  }

  // ---------------------------------------------------------------- roofs: one mansard round the old block, flat decks behind
  {
    const path: P2[] = [N1, N2, N3, N4, K1, S1, A0, A1], m = mitres(path), IN = 2.3, inner = path.map((p, i) => [p[0] - m[i][0] * IN, p[1] - m[i][1] * IN] as P2);
    sweep(path, [[-0.12, EAVE], [-IN, DECK]], SLATE); sweep(path, [[-IN + 0.1, DECK - 0.1], [-IN + 0.1, DECK + 0.1], [-IN - 0.1, DECK + 0.1], [-IN - 0.1, DECK - 0.1], [-IN + 0.1, DECK - 0.1]], LEAD);
    const f = new Front(b, A1, C0), g = new Front(b, C0, C1), a = new Front(b, N0, N1), p = new Front(b, E0, N0);
    plane([...inner, f.at(0, -1.4), f.at(f.len, -1.4), g.at(0, -1.2), g.at(g.len, -1.2), [36.9, 3.7], p.at(2.9), p.at(p.len - 3.4), a.at(0, -4), a.at(a.len, -4)], DECK, LEAD);
    // side walls closing the higher neighbours against the mansard and the terraces
    const close = (q: P2, r: P2, y0: number, y1: number, c: Col) => { const s = new Front(b, q, r); s.face(rect(0, s.len, y0, y1), [], 0, c); };
    close(f.at(0, -5), f.at(0, 0), EAVE - 0.2, 25, BRICK); close(f.at(f.len, 0), f.at(f.len, -1.4), 22, 25, BRICK);
    // plant rooms and chimneys
    const box = (x0: number, z0: number, len: number, wide: number, y1: number, c: Col) => { const s = new Front(b, [x0, z0], [x0 + len * 0.849, z0 - len * 0.528]), q = [s.at(0, 0), s.at(len, 0), s.at(len, -wide), s.at(0, -wide)]; q.forEach((r, i) => { const t = new Front(b, r, q[(i + 1) % 4]); t.face(rect(0, t.len, DECK - 0.05, y1), [], 0, c); }); plane(q, y1, LEAD); };
    box(17, -8, 11, 6, 27.6, BROWN); box(8, 3, 5, 4, 26.6, SLATE);
    for (const [x, z] of [[1, 6], [9.5, -9], [14, 12.5]] as P2[]) box(x, z, 1.4, 0.8, 26.7, BRICK);
    const pole = new T.CylinderGeometry(0.04, 0.06, 3.6, 6).translate(8.6, DECK + 1.8, 10.5); b.add(pole.toNonIndexed(), WHITE);
  }
}
