/**
 * Pulitzer Amsterdam: the hotel's row of canal houses between the Prinsengracht (313-331) and the Keizersgracht (222-238), with Jansz on the
 * corner of the Reestraat.
 *
 * Roof planes: 3DBAG / AHN4 regions in pulitzer-amsterdam-footprints.json; outlines: BAG. The body is those regions, set 0.35 m back behind
 * every street front; each front is one wall of its own with its openings cut in. Fronts read from Gemeente Amsterdam panoramas (CC BY 4.0):
 * TMX7316010203-001979_pano_0001_000268/70/72 and -001974_pano_0000_000587/89 (Prinsengracht, January 2021), -001975_pano_0000_000205/07/09/11
 * (Keizersgracht, January 2021), -000355_pano_0000_000923/24/25 and recording_2025-06-16_04-42-37_00702/01086 (Jansz corner, Keizersgracht 238),
 * -002951_pano_0017_000456..59 (Reestraat, January 2023). Widths and heights were measured in those pictures against the BAG party walls.
 *
 * Native metres from the anchor, x east, z south.
 */
import * as T from 'three';
import type { BuildingTools } from './cultural-builders';
import { upwardRoofPlane } from './house-geometry';
import { Front, outline, rect, roof, type Col, type Hole, type P2 } from './masonry-front-kit';
import data from './pulitzer-amsterdam-footprints.json';

export interface PulitzerPane { id: string; centre: [number, number, number]; tangent: [number, number]; normal: [number, number]; width: number; height: number }
export const pulitzerPanes: PulitzerPane[] = [];

const BROWN: Col = 'brick', RED: Col = 'red', BLACK: Col = 'greyBrick', PLUM: Col = 'bronze', GREY: Col = 'pink', SAND: Col = 'ochre', SAXEN: Col = 'concrete', WHITE: Col = 'stone', BLUE: Col = 'blue', DOOR: Col = 'green', FLAT: Col = 'copper', TILE: Col = 'slate', ORANGE: Col = 'gold';
/** Depth of a street front: the body starts behind it. */
const SKIN = 0.35;
type Region = typeof data.roofRegions[number];
const WALL: Record<string, Col> = {
  'prinsengracht-313': SAND, 'prinsengracht-315': BROWN, 'prinsengracht-317': BLACK, 'prinsengracht-319': PLUM, 'prinsengracht-321': BLACK, 'prinsengracht-323': BLACK, 'prinsengracht-325': BLACK, 'prinsengracht-327': BLACK, 'prinsengracht-329': BROWN, 'prinsengracht-331': BLACK,
  'keizersgracht-222': BROWN, 'keizersgracht-224': SAXEN, 'keizersgracht-226': BROWN, 'keizersgracht-228': BROWN, 'keizersgracht-230': BROWN, 'keizersgracht-232': SAND, 'keizersgracht-234': RED, 'keizersgracht-236': GREY, 'keizersgracht-238': BLACK, 'jansz-corner-keizersgracht': BLACK,
  'reestraat-8': RED, 'reestraat-6': BLACK, 'reestraat-4': BLACK, 'reestraat-2': BLACK,
};
const CHAMFER: [P2, P2] = [[40.71429, 33.60595], [41.7923, 32.674]];

export function buildPulitzerAmsterdam(_width: number, _depth: number, b: BuildingTools) {
  pulitzerPanes.length = 0;
  const lines = [...data.facades.map(f => ({ id: f.id, a: f.a as P2, e: f.b as P2 })), { id: 'chamfer', a: CHAMFER[0], e: CHAMFER[1] }].map(f => { const L = Math.hypot(f.e[0] - f.a[0], f.e[1] - f.a[1]); return { ...f, L, t: [(f.e[0] - f.a[0]) / L, (f.e[1] - f.a[1]) / L] as P2 }; });

  // --- the body: surveyed roof planes on walls -------------------------------------------------------------------------------------------------
  /** Points in front of the back of a street front move behind it. */
  const back = (p: P2, mansard: boolean): P2 => {
    let q = p;
    for (const f of lines) {
      const t = (q[0] - f.a[0]) * f.t[0] + (q[1] - f.a[1]) * f.t[1], d = (q[0] - f.a[0]) * f.t[1] - (q[1] - f.a[1]) * f.t[0], need = mansard && f.id === 'prinsengracht-321' ? 1.5 : SKIN;
      if (t > -0.3 && t < f.L + 0.3 && d > -1.2 && d < need) q = [q[0] + f.t[1] * (need - d), q[1] - f.t[0] * (need - d)];
    }
    return q;
  };
  const inRing = (x: number, z: number, r: number[][]) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
  const top = (r: Region, x: number, z: number) => r.plane[0] * x + r.plane[1] * z + r.plane[2];
  const area = (r: number[][]) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
  const regions = data.roofRegions.filter((r, i) => i !== 11 && r.area > 0.15 && r.minHeight > 1);
  /** Height of the body beside a wall, 0 in the open. */
  const beside = (own: Region, x: number, z: number) => { let h = 0; for (const r of regions) if (r !== own && inRing(x, z, r.rings[0]) && !r.rings.slice(1).some(k => inRing(x, z, k))) h = Math.max(h, top(r, x, z)); return h; };
  const wallColour = (x: number, z: number): Col => { let best = 15, c: Col = BROWN; for (const f of lines) { const u = Math.max(0, Math.min(f.L, (x - f.a[0]) * f.t[0] + (z - f.a[1]) * f.t[1])), d = Math.hypot(f.a[0] + f.t[0] * u - x, f.a[1] + f.t[1] * u - z); if (d < best) { best = d; c = WALL[f.id] ?? BLACK; } } return c === SAXEN || c === SAND ? BROWN : c; };
  for (const [index, r] of regions.entries()) {
    const zs = r.rings[0].map(p => p[1]), mid = (Math.min(...zs) + Math.max(...zs)) / 2, mansard = mid > -23 && mid < -17.5, rings = r.rings.map(k => k.map(p => back(p as P2, mansard))), walls = new Map<Col, number[]>();
    r.rings.forEach((ring, k) => {
      const out = (area(ring) > 0 ? 1 : -1) * (k ? -1 : 1);
      ring.forEach((p, i) => {
        const q = ring[(i + 1) % ring.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.005) return;
        const nx = (q[1] - p[1]) / L * out, nz = -(q[0] - p[0]) / L * out, foot = Math.min(...[0.06, 0.3, 0.5, 0.7, 0.94].map(u => beside(r, p[0] + (q[0] - p[0]) * u + nx * 0.06, p[1] + (q[1] - p[1]) * u + nz * 0.06)));
        const [c, d] = [rings[k][i], rings[k][(i + 1) % ring.length]], yc = top(r, ...c), yd = top(r, ...d), y0 = foot > 1 ? foot - 0.5 : 0; if (Math.max(yc, yd) <= y0 + 0.01 || Math.hypot(c[0] - d[0], c[1] - d[1]) < 0.005) return;
        const lc = Math.min(y0, yc - 0.01), ld = Math.min(y0, yd - 0.01), A = [c[0], lc, c[1]], B = [d[0], ld, d[1]], C = [d[0], yd, d[1]], D = [c[0], yc, c[1]], col = wallColour((p[0] + q[0]) / 2 - nx * 0.4, (p[1] + q[1]) / 2 - nz * 0.4), v = walls.get(col) ?? walls.set(col, []).get(col)!;
        v.push(...(out > 0 ? [...B, ...A, ...D, ...B, ...D, ...C] : [...A, ...B, ...C, ...A, ...C, ...D]));
      });
    });
    for (const [c, v] of walls) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); g.name = `pulitzer-shell:${index}`; b.add(g, c); }
    const s = new T.Shape(rings[0].map(p => new T.Vector2(...p))); s.holes = rings.slice(1).map(k => new T.Path(k.map(p => new T.Vector2(...p))));
    const sheet = upwardRoofPlane(s), p = sheet.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setY(i, r.plane[0] * p.getX(i) + r.plane[1] * p.getZ(i) + r.plane[2]);
    // a sliver folded by the set-back would face down: turn it
    const ix = sheet.index; if (ix) for (let i = 0; i < ix.count; i += 3) { const [u, v, q] = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if ((p.getZ(v) - p.getZ(u)) * (p.getX(q) - p.getX(u)) - (p.getX(v) - p.getX(u)) * (p.getZ(q) - p.getZ(u)) < 0) { ix.setX(i + 1, q); ix.setX(i + 2, v); } }
    sheet.computeVertexNormals(); sheet.name = `pulitzer-roof:${index}`;
    const [x, z] = r.rings[0][0]; b.add(sheet, Math.hypot(r.plane[0], r.plane[1]) < 0.15 ? FLAT : x > 24 && z < 17 && z > -14 ? ORANGE : TILE);
  }

  // --- pieces ---------------------------------------------------------------------------------------------------------------------------------------
  type Win = { sash?: Col; lights?: number; at?: number[]; trim?: Col | null; sill?: Col | null; tw?: number };
  const w = (t0: number, t1: number, y0: number, y1: number, rise = 0): Hole => ({ t: (t0 + t1) / 2, w: t1 - t0, y0, y1, ...(rise ? { rise } : {}) });
  const grid = (cols: [number, number][], rows: [number, number][], rise = 0) => rows.flatMap(([y0, y1]) => cols.map(([a, c]) => w(a, c, y0, y1, rise)));
  /** A window in a pale box frame with its sill; `at` are the bars as shares of the height. */
  const sash = (f: Front, h: Hole, o: Win = {}) => {
    f.glaze(h, { frame: o.sash ?? 'dark', depth: 0.17, lights: o.lights ?? 2, bar: 0.065, transoms: (o.at ?? [0.5]).map(k => h.y0 + (h.y1 - h.y0) * k) });
    if (o.trim !== null) f.surround(h, o.trim ?? 'frame', o.tw ?? 0.12, 0.05);
    if (o.sill !== null) f.box(h.t - h.w / 2 - 0.17, h.t + h.w / 2 + 0.17, h.y0 - 0.13, h.y0, 0, 0.13, o.sill ?? o.trim ?? 'frame');
  };
  /** Door leaf (its height from the hole's foot) under a light that fills the rest. */
  const door = (f: Front, h: Hole, leaf: number, o: { trim?: Col | null; c?: Col; lights?: number; at?: number[] } = {}) => {
    const y = h.y0 + leaf, d = 0.22, c = o.c ?? DOOR;
    if (h.y1 - y > 0.15) { f.glaze({ ...h, y0: y }, { frame: 'frame', depth: d, lights: o.lights ?? 2, bar: 0.07, transoms: (o.at ?? []).map(k => y + (h.y1 - y) * k) }); f.box(h.t - h.w / 2, h.t + h.w / 2, y - 0.05, y + 0.08, -d, -0.04, 'frame'); f.patch(h.t - h.w / 2, h.t + h.w / 2, h.y0, y, -d + 0.03, c); }
    else f.face(outline(h), [], -d + 0.03, c);
    for (const [a, e] of [[0.1, 0.42], [0.5, 0.86]]) for (const s of [-1, 1]) f.box(h.t + s * h.w * 0.23 - h.w * 0.16, h.t + s * h.w * 0.23 + h.w * 0.16, h.y0 + leaf * a, h.y0 + leaf * e, -d + 0.03, -d + 0.09, c);
    if (o.trim !== null) f.surround(h, o.trim ?? 'frame', 0.13, 0.05);
  };
  /** Stone landing in front of a raised door, steps to one side, iron rail. */
  const stoop = (f: Front, t0: number, t1: number, y: number, dir: -1 | 1, out = 1.0) => {
    f.box(t0, t1, 0, y - 0.08, 0, out, BLUE); f.box(t0 - 0.04, t1 + 0.04, y - 0.08, y, 0, out + 0.05, WHITE);
    const n = Math.max(2, Math.round(y / 0.24)); for (let i = 1; i < n; i++) { const a = (dir < 0 ? t0 : t1) + dir * (i - 1) * 0.26; f.box(Math.min(a, a + dir * 0.26), Math.max(a, a + dir * 0.26), 0, y * (1 - i / n), 0.1, out, BLUE); }
    for (const t of [t0 + 0.05, t1 - 0.05]) f.box(t - 0.025, t + 0.025, y, y + 0.9, out - 0.08, out - 0.03, DOOR); f.box(t0 + 0.02, t1 - 0.02, y + 0.87, y + 0.93, out - 0.09, out - 0.02, DOOR);
  };
  /** Painted or stone foot with cellar lights, given as t-ranges. */
  const plinth = (f: Front, t0: number, t1: number, y: number, c: Col, cellars: [number, number][] = [], sash2: Col = 'frame') => {
    f.box(t0, t1, 0, y, 0, 0.07, c); f.box(t0, t1, y - 0.1, y + 0.04, 0, 0.13, c);
    for (const [a, e] of cellars) { f.box(a, e, 0.3, y - 0.25, 0.07, 0.12, sash2); f.patch(a + 0.09, e - 0.09, 0.39, y - 0.34, 0.17, 'glass'); f.box((a + e) / 2 - 0.03, (a + e) / 2 + 0.03, 0.39, y - 0.34, 0.12, 0.19, sash2); }
  };
  /** The front wall: openings cut in, its thickness closed at the top and sides, and its back above the roof line `y`. */
  const wall = (f: Front, ring: P2[], holes: Hole[], c: Col, y: number, depth = 0.18) => {
    f.wall(ring, holes, c, 0, depth); f.rim(ring, -SKIN, 0, c, false, (p, q) => p[1] < 0.01 && q[1] < 0.01);
    const up = ring.filter(p => p[1] >= y - 1e-6); if (up.length > 2) new Front(b, f.at(f.len, -SKIN), f.at(0, -SKIN)).face(up.map(([t, v]) => [f.len - t, v] as P2).reverse(), [], 0, c);
  };
  /** White cornice: frieze, mouldings and brackets, over a wall that ends at y1. */
  const cornice = (f: Front, t0: number, t1: number, y0: number, y1: number, n: number, out = 0.5, c: Col = WHITE) => {
    const k = (y1 - y0) * 0.62; f.box(t0, t1, y0, y0 + k, 0, 0.1, c); f.box(t0, t1, y0 - 0.06, y0 + 0.1, 0, 0.18, c);
    f.run([[0, y0 + k], [0.14, y0 + k], [out * 0.8, y0 + k + (y1 - y0 - k) * 0.45], [out, y0 + k + (y1 - y0 - k) * 0.55], [out, y1 - 0.04], [0, y1 + 0.05]], t0, t1, c);
    for (let i = 0; i < n; i++) { const t = t0 + 0.16 + (t1 - t0 - 0.32) * i / (n - 1); f.box(t - 0.07, t + 0.07, y0 + k - 0.3, y0 + k + 0.06, 0.1, out * 0.62, c); }
  };
  const arc = (m: number, h: number, y: number, up: number, n = 8): P2[] => Array.from({ length: n + 1 }, (_, i) => { const q = 1 - 2 * i / n; return [m + q * h, y + up * Math.sqrt(Math.max(0, 1 - q * q * 0.92))] as P2; });
  const beam = (f: Front, t: number, y: number) => { f.box(t - 0.1, t + 0.1, y - 0.12, y + 0.14, 0, 0.95, WHITE); f.box(t - 0.17, t + 0.17, y + 0.14, y + 0.2, 0, 1.0, WHITE); };

  /** Neck gable of the photo: a broad brick neck between big carved white claws, a round or curved white pediment on top. */
  const neckRing = (L: number, E: number, a: number, c: number, top: number): P2[] => [[0, 0], [L, 0], [L, E + 0.3], [c + (L - c) * 0.5, E + 0.6], [c, E + (top - E) * 0.62], [c, top], [a, top], [a, E + (top - E) * 0.62], [a * 0.5, E + 0.6], [0, E + 0.3]];
  const neck = (f: Front, E: number, a: number, c: number, top: number, crest: number, shell: boolean) => {
    const L = f.len, k = top - E, m = (a + c) / 2, h = (c - a) / 2;
    for (const s of [-1, 1]) {
      const e = s < 0 ? 0.045 : L - 0.045, n = s < 0 ? a : c, u = (q: number) => n + (e - n) * q;
      // the claw: a volute at the shoulder, a sweep up the neck, a small scroll under the cap
      const r: P2[] = [[u(1), E], [u(1), E + 0.42], [u(0.9), E + 0.62], [u(0.78), E + 0.52], [u(0.6), E + k * 0.2 + 0.12], [u(0.42), E + k * 0.3], [u(0.3), E + k * 0.48], [u(0.27), E + k * 0.68], [u(0.3), E + k * 0.84], [u(0.16), top - 0.06], [n, top - 0.06], [n - s * 0.16, top - 0.06], [n - s * 0.16, E + k * 0.45], [u(0.16), E + k * 0.2], [u(0.4), E]];
      f.prism(s < 0 ? r.reverse() : r, -0.3, 0.13, WHITE);
      const bead = (t: number, y: number, q: number, o: number) => { const r = (g: number) => Array.from({ length: 8 }, (_, i) => [t + g * Math.cos(i * Math.PI / 4), y + g * Math.sin(i * Math.PI / 4)] as P2); f.slab(r(q), 0.1, o + 0.05, WHITE); if (q > 0.19) f.slab(r(q * 0.45), o + 0.05, o + 0.12, WHITE); };
      bead(u(0.82), E + 0.42, 0.27, 0.16); bead(u(0.5), E + k * 0.17, 0.2, 0.16); bead(u(0.18), E + k * 0.42, 0.19, 0.16);
      f.box(Math.min(u(1), u(0.35)), Math.max(u(1), u(0.35)), E - 0.12, E + 0.03, 0, 0.19, WHITE);
    }
    const g = h + 0.16;
    if (shell) {
      f.box(m - g - 0.05, m + g + 0.05, top - 0.1, top + 0.12, -0.33, 0.24, WHITE); f.prism([[m - g, top + 0.1], [m + g, top + 0.1], ...arc(m, g, top + 0.1, crest - top - 0.1)], -0.33, 0.16, WHITE);
      f.hood({ t: m, w: 2 * (g - 0.2), y0: top, y1: crest - 0.16, rise: Math.min(g - 0.21, crest - 0.28 - top) }, WHITE, 0.14, 0.1, 0, 0.16);
      for (const q of [-0.62, -0.32, 0, 0.32, 0.62]) f.slab([[m + q * h * 0.25 - 0.04, top + 0.16], [m + q * h * 0.25 + 0.04, top + 0.16], [m + q * h + 0.09, top + (crest - top) * (0.68 - q * q * 0.4)], [m + q * h - 0.09, top + (crest - top) * (0.68 - q * q * 0.4)]], 0.16, 0.22, WHITE);
    } else {
      const u = crest - top, r: P2[] = [[m - g, top - 0.1], [m + g, top - 0.1], [m + g + 0.06, top + 0.14], [m + h * 0.62, top + u * 0.3], [m + h * 0.42, top + u * 0.72], [m + 0.22, top + u * 0.82], [m, crest], [m - 0.22, top + u * 0.82], [m - h * 0.42, top + u * 0.72], [m - h * 0.62, top + u * 0.3], [m - g - 0.06, top + 0.14]];
      f.prism(r, -0.33, 0.17, WHITE); f.put(new T.SphereGeometry(0.2, 7, 5).scale(1, 1, 0.6).translate(m, top + u * 0.45, 0.18), WHITE); for (const s of [-1, 1]) f.put(new T.CylinderGeometry(0.15, 0.15, 0.1, 8).rotateX(Math.PI / 2).translate(m + s * h * 0.5, top + u * 0.28, 0.2), WHITE);
    }
  };
  /** Straight-sided warehouse gable with a short upright top. */
  const spoutRing = (L: number, E: number, m: number, half: number, y: number, top: number): P2[] => [[0, 0], [L, 0], [L, E], [m + half, y], [m + half, top], [m - half, top], [m - half, y], [0, E]];
  const spout = (f: Front, E: number, m: number, half: number, y: number, top: number, cap: 'plain' | 'pediment', edge: Col) => {
    const L = f.len;
    for (const s of [-1, 1]) {
      const e = s < 0 ? 0 : L, n = m + s * half, dx = n - e, dy = y - E, l = Math.hypot(dx, dy), uy = Math.abs(dx) / l * 0.12;
      const r: P2[] = [[e, E - uy], [n, y - uy], [n, y + uy * 1.1], [e, E + uy * 1.1]]; f.prism(s < 0 ? r : r.reverse(), -0.37, 0.07, edge);
      f.box(s < 0 ? 0 : L - 0.62, s < 0 ? 0.62 : L, E - 0.2, E + 0.02, 0, 0.14, WHITE);
    }
    if (cap === 'plain') f.box(m - half - 0.1, m + half + 0.1, top - 0.02, top + 0.14, -0.4, 0.12, WHITE);
    else { const g = half + 0.18; f.box(m - half - 0.06, m + half + 0.06, y + 0.1, top + 0.05, -0.4, 0.08, WHITE); f.box(m - g, m + g, top, top + 0.14, -0.42, 0.24, WHITE); f.prism([[m - g, top + 0.14], [m + g, top + 0.14], [m + g * 0.5, top + 0.42], [m, top + 0.56], [m - g * 0.5, top + 0.42]], -0.36, 0.2, WHITE); }
  };
  const byId = (id: string) => { const f = data.facades.find(k => k.id === id)!; return new Front(b, f.a as P2, f.b as P2); };
  /** An open balcony: stone slab, iron rails. */
  const balcony = (f: Front, t0: number, t1: number, y: number, out = 0.7, c: Col = WHITE) => {
    f.box(t0, t1, y - 0.16, y, 0, out, c); for (const t of [t0 + 0.12, t1 - 0.12]) f.slab([[t - 0.07, y - 0.5], [t + 0.07, y - 0.5], [t + 0.07, y - 0.16], [t - 0.07, y - 0.16]], 0, out * 0.55, c);
    const n = Math.round((t1 - t0) / 0.17); for (let i = 0; i <= n; i++) { const t = t0 + 0.04 + (t1 - t0 - 0.08) * i / n; f.box(t - 0.018, t + 0.018, y, y + 0.85, out - 0.07, out - 0.035, DOOR); }
    f.box(t0 + 0.01, t1 - 0.01, y + 0.83, y + 0.89, out - 0.09, out - 0.02, DOOR); for (const t of [t0 + 0.03, t1 - 0.03]) f.box(t - 0.02, t + 0.02, y + 0.83, y + 0.88, 0, out - 0.05, DOOR);
  };
  const shutter = (f: Front, t0: number, t1: number, y0: number, y1: number, arch = 0) => { const r: P2[] = arch ? (arch < 0 ? [[t0, y0], [t1, y0], [t1, y1], [t0 + (t1 - t0) * 0.5, y1 - 0.18], [t0, y1 - 0.55]] : [[t0, y0], [t1, y0], [t1, y1 - 0.55], [t0 + (t1 - t0) * 0.5, y1 - 0.18], [t0, y1]]) : rect(t0, t1, y0, y1); f.slab(r, 0.03, 0.1, BLUE); f.rim(r, 0, 0.03, BLUE); };

  // === Prinsengracht, north to south ====================================================================================================================
  { // 313: yellow brick, arched shop, triple window under a segment arch
    const f = byId('prinsengracht-313'), L = f.len, E = 16.3, d = w(0.72, 1.72, 0.12, 2.3), g = w(2.6, 5.0, 0.12, 2.3), r1 = w(0.72, 1.72, 2.65, 4.55, 0.5), r2 = w(2.6, 5.0, 2.65, 4.65, 0.95);
    const side = grid([[0.55, 1.65], [3.85, 4.95]], [[5.6, 8.1], [9.2, 11.6]]), mid = [w(2.15, 3.35, 5.15, 8.1), w(2.15, 3.35, 8.85, 11.6)], up = [w(0.85, 1.75, 12.5, 13.9), w(2.0, 3.5, 12.5, 14.4), w(3.75, 4.65, 12.5, 13.9)];
    const ring: P2[] = [[0, 0], [L, 0], [L, E], [L * 0.75, E + 0.32], [L / 2, E + 0.42], [L * 0.25, E + 0.32], [0, E]]; wall(f, ring, [d, g, r1, r2, ...side, ...mid, ...up], SAND, 15.9);
    f.slab([[0, E], [L * 0.25, E + 0.32], [L / 2, E + 0.42], [L * 0.75, E + 0.32], [L, E], [L, E + 0.16], [L * 0.75, E + 0.48], [L / 2, E + 0.58], [L * 0.25, E + 0.48], [0, E + 0.16]], -0.38, 0.1, GREY); for (const t of [0.18, L / 2, L - 0.18]) f.box(t - 0.16, t + 0.16, E + (t > 1 && t < 4 ? 0.5 : 0.1), E + (t > 1 && t < 4 ? 0.85 : 0.5), -0.36, 0.14, GREY);
    door(f, d, 2.18, { trim: null }); door(f, g, 2.18, { trim: null }); f.box(0.6, 1.84, 2.32, 2.6, 0, 0.1, WHITE); f.box(2.48, 5.12, 2.32, 2.6, 0, 0.1, WHITE);
    sash(f, r1, { lights: 2, at: [], trim: SAND, sill: null }); sash(f, r2, { lights: 4, at: [0.5], trim: SAND, sill: null }); f.hood(r1, GREY, 0.14, 0.09, 0.14); f.hood(r2, GREY, 0.14, 0.09, 0.14);
    side.forEach(h => { sash(f, h, { lights: 1, at: [0.72] }); f.hood({ ...h, y1: h.y1 + 0.16, rise: 0.22 }, GREY, 0.3, 0.06, 0.02); }); mid.forEach(h => { sash(f, h, { lights: 2, at: [0.75], sill: null }); f.hood({ ...h, y1: h.y1 + 0.16, rise: 0.22 }, GREY, 0.3, 0.06, 0.02); });
    balcony(f, 1.9, 3.6, 5.15, 0.4, GREY); balcony(f, 1.7, 3.8, 8.85, 0.75, GREY);
    const pan: P2[] = [[0.7, 12.32], [4.8, 12.32], [4.8, 14.35], [3.9, 14.75], [2.75, 14.9], [1.6, 14.75], [0.7, 14.35]]; f.slab(pan, 0, 0.07, WHITE, up.map(h => outline(h))); up.forEach(h => sash(f, h, { lights: h.w > 1 ? 2 : 1, at: [], trim: null, sill: null })); f.box(0.6, 4.9, 12.18, 12.34, 0, 0.16, GREY);
    for (const y of [4.95, 8.55]) f.box(0, L, y - 0.22, y - 0.04, 0, 0.06, GREY); beam(f, 0.5, 15.3);
  }
  { // 315: brown warehouse gable, a white strip of loading doors up the middle
    const f = byId('prinsengracht-315'), L = f.len, E = 14.0, m = 2.75, top = 18.4, c: [number, number] = [2.12, 3.38], doors = grid([c], [[0.45, 2.4], [3.3, 4.85], [5.45, 7.8], [8.35, 10.6], [11.2, 13.3]]), small = grid([[0.5, 1.15], [4.35, 5.0]], [[3.55, 4.5], [6.0, 6.95], [9.0, 9.95], [11.6, 12.55]]), at = w(2.3, 3.15, 14.5, 15.35), d = w(4.25, 5.05, 0.12, 2.35);
    wall(f, spoutRing(L, E, m, 0.55, 17.5, top), [...doors, ...small, at, d], BROWN, E); spout(f, E, m, 0.55, 17.5, top, 'plain', BLUE);
    f.slab(rect(1.95, 3.55, 0.3, 13.45), 0, 0.06, WHITE, doors.map(h => outline(h))); doors.forEach(h => { sash(f, h, { lights: 2, at: [0.4], trim: null, sill: null }); if (h.y0 > 5) f.box(c[0] + 0.05, c[1] - 0.05, h.y0 + 0.06, h.y0 + 0.7, -0.17, -0.07, 'dark'); }); small.forEach(h => sash(f, h, { lights: 1, at: [], tw: 0.08 })); sash(f, at, { lights: 1, at: [] }); door(f, d, 2.2); beam(f, m, 16.4); f.box(0, L, 0, 0.35, 0, 0.05, BLUE);
  }
  { // 317: black brick with grey-blue shutters over a white ground floor
    const f = byId('prinsengracht-317'), L = f.len, E = 13.8, m = 2.7, top = 17.6, lo = [w(0.45, 1.45, 0.95, 2.4), w(4.05, 5.05, 0.95, 2.4), w(0.45, 1.45, 3.6, 4.95), w(2.05, 3.45, 3.6, 4.95), w(4.05, 5.05, 3.6, 4.95)], d = w(2.0, 3.45, 0.12, 2.45), mid = grid([[2.1, 3.3]], [[5.85, 7.8], [8.5, 10.7], [11.35, 13.3]]), slit = grid([[0.62, 1.1], [4.45, 4.93]], [[6.4, 7.5], [9.1, 10.2], [11.7, 12.8]], 0.25), at = w(2.25, 3.15, 14.3, 15.35);
    wall(f, spoutRing(L, E, m, 0.6, 16.9, top), [...lo, d, ...mid, ...slit, at], BLACK, E); spout(f, E, m, 0.6, 16.9, top, 'pediment', BLUE);
    f.slab(rect(0, L, 0.35, 5.35), 0, 0.09, WHITE, [...lo, { ...d, y0: 0.36 }].map(h => outline(h))); f.box(0, L, 0, 0.35, 0, 0.12, BLUE); f.box(0, L, 5.3, 5.5, 0, 0.28, WHITE); for (const t of [0.12, 1.72, 3.75, L - 0.12]) f.box(t - 0.1, t + 0.1, 0.35, 5.3, 0.09, 0.15, WHITE); for (const [a, c] of [[0.4, 1.5], [2.05, 3.45], [4.0, 5.1]]) f.box(a, c, 2.65, 3.35, 0.09, 0.13, WHITE);
    lo.forEach(h => sash(f, h, { sash: 'frame', lights: 3, at: [0.33, 0.66], trim: null, sill: null })); door(f, d, 2.3, { trim: null });
    mid.forEach(h => { sash(f, h, { lights: 2, at: [0.35, 0.66], sill: null }); shutter(f, h.t - 1.32, h.t - 0.74, h.y0, h.y1); shutter(f, h.t + 0.74, h.t + 1.32, h.y0, h.y1); f.box(h.t - 0.72, h.t + 0.72, h.y1 + 0.1, h.y1 + 0.45, 0, 0.08, WHITE); }); slit.forEach(h => { f.glaze(h, { frame: 'frame', depth: 0.17, lights: 1 }); f.surround(h, WHITE, 0.07, 0.05); }); sash(f, at, { lights: 1, at: [] }); beam(f, m, 16.1);
  }
  { // 319: plum-coloured front, white grids, broad neck gable
    const f = byId('prinsengracht-319'), L = f.len, E = 14.3, cs: [number, number][] = [[0.35, 1.6], [2.28, 3.55], [4.2, 5.45]], hi = grid(cs, [[7.3, 9.75], [10.5, 12.6]]), tall = grid(cs.slice(0, 2), [[2.75, 6.2]]), d = w(...cs[2], 2.0, 6.2), n = [w(2.28, 3.55, 13.25, 14.7), w(2.5, 3.33, 15.35, 16.15)], ov = [1.0, 4.85].map(t => w(t - 0.27, t + 0.27, 13.05, 13.85, 0.27));
    wall(f, neckRing(L, E, 1.5, 4.4, 18.0), [...hi, ...tall, d, ...n, ...ov], PLUM, E); neck(f, E, 1.5, 4.4, 18.0, 19.0, false);
    hi.forEach(h => sash(f, h, { sash: 'frame', lights: 4, at: [0.25, 0.5, 0.75] })); tall.forEach(h => sash(f, h, { sash: 'frame', lights: 4, at: [0.17, 0.34, 0.5, 0.67, 0.83] })); door(f, d, 2.45, { at: [0.5], lights: 2 }); n.forEach(h => sash(f, h, { lights: 2, at: h.w > 1 ? [0.5] : [], tw: 0.16 })); ov.forEach(h => { f.glaze(h, { frame: 'dark', depth: 0.17, lights: 1, bar: 0.05 }); const r = (q: number) => Array.from({ length: 12 }, (_, i) => [h.t + q * 0.85 * Math.cos(i * Math.PI / 6), 13.45 + q * Math.sin(i * Math.PI / 6)] as P2); f.slab(r(0.55), 0, 0.09, WHITE, [r(0.43)]); });
    plinth(f, 0, L, 2.05, BLUE, [[0.35, 1.55], [2.3, 3.4]]); stoop(f, 4.0, 5.6, 2.0, -1, 0.95); beam(f, 2.95, 16.95);
  }
  { // 321: black list front under a red mansard with a dormer
    const f = byId('prinsengracht-321'), L = f.len, E = 13.3, lo = [...grid([[0.75, 1.75], [2.2, 3.3]], [[0.55, 2.1]]), ...grid([[0.75, 1.75], [2.2, 3.3], [3.95, 4.95]], [[3.55, 5.2]])], d = w(3.95, 4.95, 0.12, 2.6), mid = grid([[2.2, 3.6]], [[5.8, 8.0], [8.45, 10.1], [10.65, 12.4]]), small = grid([[0.8, 1.45], [4.35, 5.0]], [[6.55, 7.35], [8.95, 9.75], [11.15, 11.95]]);
    wall(f, rect(0, L, 0, E + 1.2), [...lo, d, ...mid, ...small], BLACK, 12); cornice(f, 0, L, E, E + 1.35, 0 + 9, 0.45);
    lo.forEach(h => sash(f, h, { lights: 2, at: [0.5], tw: 0.13 })); door(f, d, 2.4); mid.forEach(h => { sash(f, h, { lights: 2, at: [], trim: BLUE, sill: BLUE }); }); small.forEach(h => sash(f, h, { lights: 2, at: [0.5], trim: BLUE, sill: BLUE, tw: 0.07 })); f.box(0, L, 0, 0.5, 0, 0.08, BLUE);
    const y0 = 14.5, y1 = 16.93, p = (t: number, y: number, o: number): [number, number, number] => { const q = f.at(t, o); return [q[0], y, q[1]]; };
    roof(b, [p(0, y0, -0.3), p(L, y0, -0.3), p(L, y1, -1.52), p(0, y1, -1.52)], PLUM); for (const s of [0, 1]) { const g = s ? new Front(b, f.at(L, -0.3), f.at(L, -1.52)) : new Front(b, f.at(0, -1.52), f.at(0, -0.3)), G = g.len; g.face(s ? [[0, 0], [G, 0], [G, y1], [0, y0]] : [[0, 0], [G, 0], [G, y0], [0, y1]], [], 0, BLACK); }
    const q = new Front(b, f.at(1.9, -0.45), f.at(3.7, -0.45)), h = w(0.15, 1.65, 14.95, 16.05); q.wall(rect(0, 1.8, 14.4, 16.2), [h], WHITE, 0, 0.12); q.glaze(h, { frame: 'frame', depth: 0.12, lights: 3 }); q.box(-0.1, 1.9, 16.15, 16.32, -1.1, 0.14, WHITE); for (const s of [0, 1]) { const g = s ? new Front(b, q.at(1.8, 0), q.at(1.8, -1.0)) : new Front(b, q.at(0, -1.0), q.at(0, 0)); g.patch(0, g.len, 14.4, 16.2, 0, WHITE); }
  }
  { // 323: the hotel's entrance, a plain black gable with frameless windows
    const f = byId('prinsengracht-323'), L = f.len, E = 15.3, up = grid([[0.92, 1.98], [3.5, 4.56]], [[6.6, 8.95], [9.85, 11.95], [12.95, 14.45]]), d = w(0.95, 4.55, 0.05, 5.1), ring: P2[] = [[0, 0], [L, 0], [L, E], [L / 2, 17.35], [0, E]];
    wall(f, ring, [...up, d], BLACK, E, 0.3); f.slab([[0, E - 0.02], [L / 2, 17.33], [L, E - 0.02], [L, E + 0.05], [L / 2, 17.42], [0, E + 0.05]], -0.37, 0.05, 'dark');
    up.forEach((h, i) => { f.face(outline(h), [], -0.28, 'glass'); pulitzerPanes.push({ id: `prinsengracht-323:modern-window-${i}`, centre: [f.at(h.t, -0.28)[0], (h.y0 + h.y1) / 2, f.at(h.t, -0.28)[1]], tangent: [0, 1], normal: [-1, 0], width: h.w, height: h.y1 - h.y0 }); });
    f.patch(0.95, 4.55, 3.2, 5.1, -0.28, 'glass'); f.patch(0.95, 1.55, 0.05, 3.2, -0.28, 'glass'); f.patch(1.55, 4.55, 0.05, 3.2, -0.26, 'dark'); for (const t of [0.98, 1.55, 2.3, 3.05, 3.8, 4.52]) f.box(t - 0.03, t + 0.03, 3.2, 5.1, -0.28, -0.2, 'dark'); for (const y of [3.2, 4.1]) f.box(0.95, 4.55, y - 0.04, y + 0.04, -0.28, -0.18, 'dark');
    for (const [t0, t1] of [[1.75, 2.95], [3.05, 4.25]]) { f.patch(t0, t1, 0.3, 2.85, -0.2, 'glass'); f.box((t0 + t1) / 2 - 0.02, (t0 + t1) / 2 + 0.02, 0.3, 2.85, -0.26, -0.15, ORANGE); }
  }
  { // 325: black warehouse, white-framed loading strip, white cornice
    const f = byId('prinsengracht-325'), L = f.len, E = 15.1, c: [number, number] = [2.75, 4.35], mid = grid([c], [[4.05, 6.3], [6.95, 9.1], [9.75, 11.85], [12.5, 14.4]]), small = grid([[1.05, 1.75], [5.05, 5.6]], [[5.2, 6.2], [8.1, 9.1], [10.9, 11.9], [13.4, 14.3]]), lo = [w(1.0, 1.95, 2.0, 3.35), w(2.75, 4.4, 1.1, 3.4)], d = w(4.9, 5.75, 0.12, 3.4);
    wall(f, rect(0, L, 0, E + 1.35), [...mid, ...small, ...lo, d], BLACK, E); cornice(f, 0, L, E, E + 1.5, 9, 0.5);
    f.slab(rect(2.6, 4.5, 3.92, 14.55), 0, 0.06, WHITE, mid.map(h => outline(h))); mid.forEach(h => { sash(f, h, { lights: 1, at: [0.38], trim: null, sill: null }); f.box(c[0] + 0.1, c[1] - 0.1, h.y0 + 0.1, h.y0 + 0.75, -0.17, -0.07, 'dark'); });
    small.forEach(h => sash(f, h, { lights: 1, at: [], sill: BLACK, tw: 0.09 })); sash(f, lo[0], { lights: 1, at: [] }); sash(f, lo[1], { sash: 'frame', lights: 4, at: [0.33, 0.66] }); door(f, d, 2.0, { lights: 1 }); f.box(0, L, 0, 0.4, 0, 0.06, BLUE);
  }
  { // 327: black warehouse with arched loading doors in white stone blocks
    const f = byId('prinsengracht-327'), L = f.len, E = 14.7, m = 2.72, top = 18.4, mid = grid([[1.95, 3.5]], [[3.75, 6.1], [6.75, 9.0], [9.7, 11.8], [12.5, 14.3]], 0.28), small = grid([[0.5, 1.15], [4.3, 4.95]], [[4.7, 6.1], [7.75, 9.1], [10.7, 12.0]], 0.08), lo = [w(0.45, 1.2, 2.05, 3.1, 0.08), w(4.25, 5.0, 2.05, 3.1, 0.08)], d = w(1.75, 3.7, 0.12, 3.15, 0.35), at = w(2.32, 3.12, 15.2, 16.0);
    wall(f, spoutRing(L, E, m, 0.6, 17.7, top), [...mid, ...small, ...lo, d, at], BLACK, E); spout(f, E, m, 0.6, 17.7, top, 'pediment', BLUE);
    mid.forEach(h => { sash(f, h, { lights: 2, at: [0.4], sill: WHITE }); for (const s of [-1, 1]) for (const y of [h.y0 + 0.05, h.y1 - 0.62]) f.box(h.t + s * 0.97 - 0.14, h.t + s * 0.97 + 0.14, y, y + 0.32, 0, 0.09, WHITE); f.keystone(h, WHITE, 0.3, 0.05, 0.4, 0.1); }); small.forEach(h => sash(f, h, { lights: 1, at: [], tw: 0.07, sill: BLACK }));
    lo.forEach(h => { sash(f, h, { lights: 1, at: [] }); f.box(h.t - 0.36, h.t + 0.36, 0.2, 1.75, 0, 0.05, DOOR); for (const s of [-1, 1]) f.box(h.t + s * 0.55 - 0.16, h.t + s * 0.55 + 0.16, 1.35, 1.65, 0, 0.08, WHITE); }); door(f, d, 2.3, { trim: WHITE }); f.face([[1.75, 2.5], [3.7, 2.5], ...outline(d).slice(2)], [], -0.08, WHITE); f.keystone({ ...d, y1: 3.15 }, WHITE, 0.45, 0.02, 0.48, 0.12);
    for (const t of [0.85, 4.6]) f.disc(t, 13.35, 0.27, 0.06, 'dark', 12); sash(f, at, { lights: 2, at: [] }); beam(f, m, 16.9);
  }
  { // 329: brown bell gable, white sashes on a blue-grey foot
    const f = byId('prinsengracht-329'), L = f.len, E = 14.3, m = 2.93, h2 = 1.12, cs: [number, number][] = [[0.55, 1.75], [2.32, 3.52], [4.1, 5.3]], hi = [...grid(cs, [[6.3, 8.5], [9.3, 11.2]]), w(...cs[0], 12.0, 13.1), w(...cs[2], 12.0, 13.1), w(...cs[1], 11.8, 13.5)], tall = grid(cs.slice(0, 2), [[2.6, 5.5]]), d = w(...cs[2], 2.0, 5.5), at = w(2.5, 3.35, 14.9, 16.0);
    const curve = (s: number): P2[] => { const e = s < 0 ? 0 : L, n = m + s * h2; return ([[1, 0], [1, 0.25], [0.72, 0.4], [0.42, 0.85], [0.2, 1.6], [0.07, 2.5], [0, 3.3]] as P2[]).map(([u, y]) => [n + (e - n) * u, E + y] as P2); }, top = E + 3.6;
    wall(f, [[0, 0], [L, 0], ...curve(1), [m + h2, top], [m - h2, top], ...curve(-1).reverse()], [...hi, ...tall, d, at], BROWN, E);
    for (const s of [-1, 1]) { const c = curve(s), k = c.map(([t, y]) => [t - s * 0.14, y - 0.05] as P2), r = [...c.map(([t, y], i) => [t + (i ? s * 0.05 : 0), y + 0.05] as P2), ...k.reverse()]; f.prism(s > 0 ? r : r.reverse(), -0.38, 0.07, WHITE); f.box(s < 0 ? 0 : L - 0.7, s < 0 ? 0.7 : L, E - 0.15, E + 0.05, 0, 0.16, WHITE); }
    f.box(m - h2 - 0.15, m + h2 + 0.15, top - 0.1, top + 0.1, -0.4, 0.22, WHITE); f.prism([[m - h2 - 0.1, top + 0.1], [m + h2 + 0.1, top + 0.1], ...arc(m, h2 + 0.1, top, 0.6)], -0.36, 0.16, WHITE);
    hi.forEach((h, i) => sash(f, h, { sash: i === 8 ? 'dark' : 'frame', lights: i === 8 ? 2 : 3, at: i === 8 ? [0.4] : h.y1 - h.y0 < 1.3 ? [0.5] : [0.25, 0.5, 0.75] })); tall.forEach(h => sash(f, h, { sash: 'frame', lights: 3, at: [0.2, 0.4, 0.6, 0.8] })); door(f, d, 2.3, { lights: 4, at: [0.5] }); sash(f, at, { lights: 2, at: [] });
    plinth(f, 0, L, 2.05, BLUE, [[0.55, 1.75], [2.4, 3.4]]); stoop(f, 3.9, 5.5, 2.0, -1, 0.95); beam(f, m, 17.0);
  }
  { // 331: black warehouse with round-arched windows and arched shutters
    const f = byId('prinsengracht-331'), L = f.len, E = 15.0, m = 2.95, top = 18.75, mid = grid([[2.15, 3.75]], [[5.75, 8.2], [9.0, 11.2], [11.95, 13.8]], 0.62), up = w(2.25, 3.65, 14.5, 15.9, 0.5), lo = [w(2.0, 3.9, 0.12, 4.85, 0.95), w(0.8, 1.45, 3.05, 4.65, 0.32), w(4.45, 5.1, 3.05, 4.65, 0.32)], slit = grid([[0.66, 1.0], [4.93, 5.27]], [[6.5, 7.9], [9.6, 10.9]]), side = w(4.4, 5.2, 0.12, 2.3, 0.4);
    wall(f, spoutRing(L, E, m, 0.55, 18.0, top), [...mid, up, ...lo, ...slit, side], BLACK, E); spout(f, E, m, 0.55, 18.0, top, 'plain', BLUE);
    [...mid, up].forEach(h => { sash(f, h, { sash: 'frame', lights: 2, at: [0.68], tw: 0.1 }); if (h !== up) for (const s of [-1, 1]) f.box(h.t + s * 0.95 - 0.12, h.t + s * 0.95 + 0.12, h.y0 + 1.1, h.y0 + 1.4, 0, 0.07, WHITE); shutter(f, h.t - h.w / 2 - 1.02, h.t - h.w / 2 - 0.14, h.y0, h.y1, 1); shutter(f, h.t + h.w / 2 + 0.14, h.t + h.w / 2 + 1.02, h.y0, h.y1, -1); });
    f.glaze({ ...lo[0], y0: 3.1 }, { frame: 'dark', depth: 0.17, lights: 2, transoms: [] }); f.patch(2.0, 3.9, 0.12, 3.1, -0.15, DOOR); f.patch(2.15, 3.75, 0.3, 1.15, -0.09, WHITE); f.box(2.0, 3.9, 3.0, 3.2, -0.17, 0.03, WHITE); f.box(2.92, 2.98, 0.12, 3.0, -0.15, -0.08, 'dark'); f.surround(lo[0], WHITE, 0.12, 0.05);
    lo.slice(1).forEach(h => sash(f, h, { lights: 1, at: [0.6], tw: 0.09 })); slit.forEach(h => { f.glaze(h, { frame: 'frame', depth: 0.17, lights: 1, bar: 0.025 }); f.surround(h, WHITE, 0.06, 0.05); }); door(f, side, 2.18, { trim: null }); beam(f, m, 17.2);
  }

  // === Keizersgracht, south to north ====================================================================================================================
  { // Jansz: black corner building, tiled roof with a wide dormer, white shopfront round the corner
    const f = byId('jansz-corner-keizersgracht'), L = f.len, E = 10.45, H = 12.7, S = 2.95, sq = [w(4.15, 4.95, 4.85, 5.95), w(4.15, 4.95, 7.6, 8.75)], big = grid([[0.6, 1.75], [2.4, 3.55], [6.35, 7.5], [8.5, 9.65], [10.4, 11.5]], [[4.75, 6.4], [7.45, 9.15]]), one = w(0.6, 1.75, 10.35, 11.6), shop = grid([[0.45, 1.85], [2.15, 3.6]], [[1.25, 3.55]]), low = grid([[6.35, 7.5], [8.5, 9.65], [10.4, 11.5]], [[1.95, 3.45]]), d = w(4.25, 5.1, 0.95, 3.3);
    const ring: P2[] = [[0, 0], [L, 0], [L, E], [S, E], [S, H], [0, H]]; wall(f, ring, [...sq, ...big, one, ...shop, ...low, d], BLACK, 10); const sideWall = new Front(b, f.at(S, 0), f.at(S, -SKIN)); sideWall.patch(0, SKIN, E, H, 0, BLACK);
    cornice(f, S, L, E - 0.7, E + 0.3, 2, 0.42); f.box(-0.05, S + 0.08, H, H + 0.14, -0.42, 0.12, WHITE);
    [...sq, ...big, one].forEach(h => sash(f, h, { lights: h.w > 1 ? 3 : 2, at: [0.5], tw: 0.13 })); low.forEach(h => sash(f, h, { lights: 3, at: [0.5], tw: 0.13 }));
    f.slab(rect(0, 3.95, 1.0, 4.15), 0, 0.09, WHITE, shop.map(h => outline(h))); f.box(0, 3.95, 0, 1.0, 0, 0.12, BLUE); f.box(0, 4.0, 4.1, 4.3, 0, 0.26, WHITE); shop.forEach(h => sash(f, h, { lights: 2, at: [0.72], trim: null, sill: null })); door(f, d, 1.95, { lights: 1 });
    // cellar box along the pavement with its lights
    const o = 1.15; f.box(5.5, L - 0.25, 0, 1.0, 0, o, BLACK); f.box(5.45, L - 0.2, 1.0, 1.1, 0, o + 0.06, BLUE); for (const t of [6.05, 7.15, 8.6, 9.7, 11.05]) { f.box(t - 0.45, t + 0.45, 0.15, 0.88, o, o + 0.05, 'frame'); f.patch(t - 0.36, t + 0.36, 0.23, 0.8, o + 0.1, 'glass'); f.box(t - 0.02, t + 0.02, 0.23, 0.8, o + 0.05, o + 0.12, 'frame'); }
    f.box(4.15, 5.2, 0, 0.87, 0, 0.95, BLUE); for (let i = 1; i < 4; i++) f.box(4.15 - i * 0.26, 4.15 - (i - 1) * 0.26, 0, 0.87 * (1 - i / 4), 0.14, 0.95, BLUE);
    // dormer: the roof climbs 1.61 m per metre behind the eave
    const y = (k: number) => 11.36 + (k - 0.4) * 1.61, q = new Front(b, f.at(6.4, -0.75), f.at(10.2, -0.75)), dw = w(0.2, 3.6, 12.25, 13.35); q.wall(rect(0, 3.8, y(0.7), 13.6), [dw], WHITE, 0, 0.12); q.glaze(dw, { frame: 'dark', depth: 0.12, lights: 4 }); q.box(-0.12, 3.92, 13.5, 13.7, -1.3, 0.16, WHITE); for (const s of [0, 1]) { const g = s ? new Front(b, q.at(3.8, 0), q.at(3.8, -1.25)) : new Front(b, q.at(0, -1.25), q.at(0, 0)); g.patch(0, 1.25, y(0.7), 13.6, 0, WHITE); }
    // the cut corner with the door of Jansz
    const k = new Front(b, ...CHAMFER), kd = w(0.22, k.len - 0.22, 0.2, 3.55); wall(k, rect(0, k.len, 0, H), [kd], BLACK, 10); k.slab([[0, 0], [0.22, 0], [0.22, 3.55], [k.len - 0.22, 3.55], [k.len - 0.22, 0], [k.len, 0], [k.len, 4.15], [0, 4.15]], 0, 0.09, WHITE); k.box(-0.06, k.len + 0.06, 4.1, 4.3, 0, 0.26, WHITE); k.box(0, k.len, H, H + 0.14, -0.42, 0.12, WHITE); door(k, kd, 2.4, { trim: null, lights: 1 }); k.box(0.1, k.len - 0.1, 0, 0.18, 0, 0.35, BLUE);
  }
  { // 238: narrow black front, white portal
    const f = byId('keizersgracht-238'), L = f.len, E = 12.1, up = grid([[0.45, 1.72], [2.4, 3.7]], [[4.7, 6.85], [7.45, 9.5]]), small = grid([[0.45, 1.3], [1.68, 2.5], [2.88, 3.72]], [[10.25, 11.5]]), lo = w(0.4, 2.1, 1.75, 3.65), d = w(2.62, 3.62, 1.1, 3.6);
    wall(f, rect(0, L, 0, E + 1.2), [...up, ...small, lo, d], BLACK, 11.5); f.box(0, L, E, E + 0.95, 0, 0.1, WHITE); f.box(0, L, E - 0.08, E + 0.08, 0, 0.2, WHITE); f.run([[0, E + 0.9], [0.2, E + 0.9], [0.42, E + 1.1], [0.42, E + 1.25], [0, E + 1.32]], 0, L, WHITE); f.patch(1.8, 2.4, E + 0.25, E + 0.75, 0.15, 'dark'); f.box(1.95, 2.2, E + 1.3, E + 1.5, -0.3, 0.75, WHITE);
    up.forEach(h => sash(f, h, { lights: 2, at: [0.72] })); small.forEach(h => sash(f, h, { lights: 2, at: [0.5] })); sash(f, lo, { lights: 3, at: [0.6], tw: 0.13 }); door(f, d, 1.85, { trim: null, lights: 1 });
    for (const s of [-1, 1]) f.box(3.12 + s * 0.66 - 0.15, 3.12 + s * 0.66 + 0.15, 1.1, 3.75, 0, 0.15, WHITE); f.box(2.24, 4.0, 3.72, 4.0, 0, 0.2, WHITE); f.run([[0, 4.0], [0.2, 4.0], [0.36, 4.16], [0, 4.24]], 2.18, 4.06, WHITE); stoop(f, 2.35, 3.9, 1.1, -1, 0.9); f.box(0.5, 1.5, 0.2, 1.25, 0, 0.07, 'dark');
  }
  { // 236: grey front, three bays of white grids under a big bracketed cornice and an orange roof
    const f = byId('keizersgracht-236'), L = f.len, E = 13.35, cs: [number, number][] = [[0.48, 1.75], [2.25, 3.52], [4.02, 5.29]], hi = grid(cs, [[5.75, 8.15], [9.0, 10.95], [11.5, 13.0]]), lo = grid(cs.slice(1), [[1.75, 4.8]]), d = w(...cs[0], 1.3, 4.8);
    wall(f, rect(0, L, 0, E + 1.95), [...hi, ...lo, d], GREY, 13); cornice(f, 0, L, E, E + 1.95, 3, 0.62); f.dentils(0.1, L - 0.1, E + 0.95, E + 1.2, 0.34, 0.55, 0.26, WHITE); for (const t of [0.22, L - 0.22]) f.box(t - 0.17, t + 0.17, E - 0.2, E + 1.2, 0, 0.42, WHITE);
    [...hi, ...lo].forEach(h => sash(f, h, { sash: 'frame', lights: 4, at: h.y1 - h.y0 > 2.6 ? [0.2, 0.4, 0.6, 0.8] : [0.25, 0.5, 0.75] })); door(f, d, 2.3, { lights: 3, at: [0.5] }); plinth(f, 0, L, 1.35, BLUE, [[2.35, 3.4], [4.1, 5.15]], 'dark'); stoop(f, 0.3, 1.95, 1.3, 1, 0.95);
    const q = (t: number, y: number, o: number): [number, number, number] => { const v = f.at(t, o); return [v[0], y, v[1]]; }; roof(b, [q(0, E + 1.95, -0.3), q(L, E + 1.95, -0.3), q(L, 17.15, -1.75), q(0, 17.15, -1.75)], ORANGE); for (const s of [0, 1]) { const g = s ? new Front(b, f.at(L, -0.3), f.at(L, -1.75)) : new Front(b, f.at(0, -1.75), f.at(0, -0.3)), G = g.len; g.face(s ? [[0, 12], [G, 12], [G, 17.15], [0, E + 1.95]] : [[0, 12], [G, 12], [G, E + 1.95], [0, 17.15]], [], 0, GREY); }
  }
  /** The four brown-red neck gables share one pattern: three bays of dark sashes in white frames, a raised door at one end. */
  const neckHouse = (id: string, o: { cs: [number, number][]; rows: [number, number][]; tall: [number, number]; door: number; arched?: boolean; E: number; neck: [number, number]; top: number; crest: number; attic: [number, number]; shell: boolean; foot: Col }) => {
    const f = byId(id), L = f.len, c = WALL[id], hi = grid(o.cs, o.rows), lo = grid(o.cs.filter((_, i) => i !== o.door), [o.tall]), D = o.cs[o.door], y0 = 0.95, d = w(...D, y0, o.tall[1]), m = (o.neck[0] + o.neck[1]) / 2, at = w(m - 0.62, m + 0.62, ...o.attic);
    const holes = o.arched ? [w(...D, 3.55, o.tall[1]), w(D[0] + 0.12, D[1] - 0.12, y0, 3.15, (D[1] - D[0]) / 2 - 0.12)] : [d];
    wall(f, neckRing(L, o.E, ...o.neck, o.top), [...hi, ...lo, ...holes, at], c, o.E); neck(f, o.E, ...o.neck, o.top, o.crest, o.shell);
    hi.forEach(h => sash(f, h, { lights: 2, at: h.y1 - h.y0 > 1.7 ? [0.36, 0.7] : [0.5] })); lo.forEach(h => sash(f, h, { lights: 2, at: [0.3, 0.68], tw: 0.1 })); sash(f, at, { lights: 2, at: [0.5] });
    if (o.arched) { sash(f, holes[0], { lights: 2, at: [], tw: 0.1 }); door(f, holes[1], 2.2, { trim: WHITE }); f.hood(holes[1], WHITE, 0.2, 0.1); } else door(f, d, 2.35, { lights: 2 });
    plinth(f, 0, L, y0 + 0.15, o.foot, o.cs.filter((_, i) => i !== o.door).map(([a, e]) => [a + 0.05, e - 0.05] as [number, number]), 'dark'); stoop(f, Math.max(0.05, D[0] - 0.22), Math.min(L - 0.05, D[1] + 0.22), y0, o.door ? -1 : 1, 0.95); beam(f, m, o.top - 0.35);
    // iron wall anchors between the windows
    for (const y of o.rows.slice(1).map(r => r[0] - 0.42)) for (const t of [(o.cs[0][1] + o.cs[1][0]) / 2, (o.cs[1][1] + o.cs[2][0]) / 2]) f.box(t - 0.035, t + 0.035, y - 0.35, y + 0.3, 0, 0.05, 'dark');
  };
  neckHouse('keizersgracht-234', { cs: [[0.42, 1.72], [2.22, 3.5], [4.0, 5.28]], rows: [[5.85, 8.3], [9.05, 11.15], [11.8, 13.35]], tall: [1.55, 4.8], door: 2, arched: true, E: 14.0, neck: [1.5, 4.2], top: 17.7, crest: 18.75, attic: [14.0, 15.3], shell: false, foot: PLUM });
  neckHouse('keizersgracht-230', { cs: [[0.3, 1.7], [2.25, 3.7], [4.25, 5.65]], rows: [[6.05, 8.5], [9.05, 11.15], [11.85, 13.4]], tall: [1.95, 5.2], door: 0, E: 14.0, neck: [1.5, 4.45], top: 18.2, crest: 19.3, attic: [14.1, 15.6], shell: true, foot: WHITE });
  neckHouse('keizersgracht-228', { cs: [[0.42, 1.65], [2.1, 3.35], [3.85, 5.1]], rows: [[5.8, 8.55], [9.15, 11.4], [12.0, 13.5]], tall: [1.6, 4.75], door: 0, E: 14.1, neck: [1.45, 4.05], top: 18.0, crest: 19.05, attic: [14.6, 16.0], shell: true, foot: WHITE });
  { // 232: sandstone front with two iron balconies and arched cellar storey
    const f = byId('keizersgracht-232'), L = f.len, E = 13.3, m = 2.68, cs: [number, number][] = [[0.42, 1.6], [2.08, 3.28], [3.76, 4.95]], hi = [...grid([cs[0], cs[2]], [[4.05, 6.4], [7.45, 9.5], [10.4, 12.3]]), w(...cs[1], 3.85, 6.4), w(...cs[1], 7.25, 9.5), w(...cs[1], 10.4, 12.3)], lo = grid(cs.slice(1), [[0.75, 2.75]], 0.4), d = w(...cs[0], 0.15, 2.75, 0.4), at = w(2.08, 3.28, 13.9, 15.3);
    const side = (s: number): P2[] => { const e = s < 0 ? 0 : L, n = m + s * 0.85; return ([[1, 0], [0.86, 0.55], [0.62, 1.25], [0.3, 2.2], [0, 2.75]] as P2[]).map(([u, y]) => [n + (e - n) * u, E + y] as P2); }, r: P2[] = [[0, 0], [L, 0], ...side(1), ...side(-1).reverse()];
    wall(f, r, [...hi, ...lo, d, at], SAND, E); for (const s of [-1, 1]) { const c = side(s), k = [...c.map(([t, y], i) => [t + (i ? s * 0.05 : 0), y + 0.05] as P2), ...c.map(([t, y]) => [t - s * 0.12, y - 0.1] as P2).reverse()]; f.prism(s > 0 ? k : k.reverse(), -0.38, 0.08, SAXEN); } f.box(m - 0.98, m + 0.98, E + 2.72, E + 2.95, -0.4, 0.16, SAXEN); f.box(m - 0.3, m + 0.3, E + 2.95, E + 3.2, -0.2, 0.1, SAXEN);
    hi.forEach(h => { sash(f, h, { lights: 2, at: [0.7], trim: SAXEN, tw: 0.1 }); }); sash(f, at, { lights: 2, at: [0.5], trim: SAXEN }); lo.forEach(h => { sash(f, h, { lights: 4, at: [0.33, 0.66], trim: SAXEN }); }); door(f, d, 2.1, { trim: SAXEN });
    for (const [y, o] of [[3.1, 0.2], [6.95, 0.12], [9.85, 0.12], [12.75, 0.12]]) f.box(0, L, y, y + 0.18, 0, o, SAXEN); f.box(0, L, 0, 0.5, 0, 0.08, SAXEN); balcony(f, 1.8, 3.56, 3.85, 0.8, SAXEN); balcony(f, 1.95, 3.41, 7.25, 0.45, SAXEN); for (const t of [0.12, L - 0.12]) f.box(t - 0.12, t + 0.12, 0.5, E - 0.1, 0, 0.07, SAXEN);
  }
  { // 226: tall brown list front over a grey stone ground floor, varnished door
    const f = byId('keizersgracht-226'), L = f.len, E = 15.3, hi = grid([[0.9, 2.55], [3.35, 4.95]], [[6.75, 9.3], [10.05, 12.0], [12.75, 14.5]]), lo = w(1.0, 2.95, 1.55, 5.1), d = w(4.0, 5.3, 1.05, 5.1);
    wall(f, rect(0, L, 0, E + 2.35), [...hi, lo, d], BROWN, E); cornice(f, 0.02, L - 0.02, E, E + 2.35, 2, 0.6); for (const t of [0.32, L - 0.32]) { f.box(t - 0.22, t + 0.22, E - 0.15, E + 1.6, 0, 0.4, WHITE); f.put(new T.CylinderGeometry(0.2, 0.2, 0.46, 9).rotateZ(Math.PI / 2).translate(t, E + 1.2, 0.42), WHITE); f.put(new T.CylinderGeometry(0.14, 0.14, 0.4, 8).rotateZ(Math.PI / 2).translate(t, E + 0.1, 0.36), WHITE); }
    hi.forEach(h => sash(f, h, { sash: 'frame', lights: 3, at: h.y1 - h.y0 > 2.2 ? [0.33, 0.66] : [0.5] })); f.slab(rect(0, L, 0.9, 6.05), 0, 0.1, GREY, [lo, { ...d, y0: 1.05 }].map(h => outline(h))); f.box(0, L, 0, 0.9, 0, 0.14, GREY); f.box(0, L, 6.05, 6.35, 0, 0.3, WHITE); for (const t of [0.35, 3.45, L - 0.22]) f.box(t - 0.2, t + 0.2, 0.9, 6.05, 0.1, 0.18, GREY);
    sash(f, lo, { sash: 'frame', lights: 3, at: [0.2, 0.4, 0.6, 0.8], trim: null, sill: null }); f.surround(lo, 'frame', 0.14, 0.05, 0.1); door(f, d, 2.4, { c: ORANGE, trim: null, lights: 1 }); f.surround(d, 'frame', 0.12, 0.05, 0.1); for (const s of [-1, 1]) { f.box(4.65 + s * 0.42 - 0.07, 4.65 + s * 0.42 + 0.07, 3.6, 4.95, -0.2, -0.1, WHITE); f.disc(4.65 + s * 0.28, 3.85, 0.16, -0.08, WHITE, 8); f.disc(4.65 + s * 0.28, 4.75, 0.16, -0.08, WHITE, 8); }
    stoop(f, 3.8, 5.5, 1.0, -1, 0.95); f.box(1.2, 2.7, 0.25, 0.7, 0.14, 0.2, 'dark');
  }
  { // 224, Saxenburg: pale stone, four bays, carved doorway, balustrade with a crest; a low white gate beside it
    const F = byId('keizersgracht-224'), M = 10.2, f = new Front(b, F.at(0), F.at(M)), g = new Front(b, F.at(M), F.at(F.len)), E = 14.75, cs: [number, number][] = [[1.0, 2.4], [3.2, 4.6], [5.45, 6.85], [7.7, 9.1]], hi = grid(cs, [[6.35, 8.75], [9.45, 11.55], [12.4, 14.0]]), lo = grid([cs[0], cs[1], cs[3]], [[1.55, 5.0]]), d = w(...cs[2], 0.85, 5.0), H = 16.2;
    wall(f, rect(0, M, 0, H), [...hi, ...lo, d], SAXEN, E); [...hi, ...lo].forEach(h => sash(f, h, { sash: 'frame', lights: 2, at: h.y1 - h.y0 > 3 ? [0.34, 0.68] : [0.62], tw: 0.09 })); door(f, d, 2.6, { lights: 1 });
    cornice(f, 0, M, E, H, 14, 0.55, SAXEN); f.box(0, M, 0, 0.78, 0, 0.12, SAXEN); f.box(0, M, 5.55, 5.72, 0, 0.09, SAXEN); for (const t of [0.24, M - 0.24]) f.box(t - 0.24, t + 0.24, 0.85, E, 0, 0.09, SAXEN); for (const h of hi) if (h.y0 > 9) f.box(h.t - 0.75, h.t + 0.75, h.y0 - 0.55, h.y0 - 0.13, 0, 0.05, SAXEN);
    // balustrade and carved crest
    f.box(0, M, H, H + 0.22, -SKIN, 0.12, SAXEN); f.prism([[0, H + 0.92], [M, H + 0.92], [M, H + 1.08], [0, H + 1.08]], -0.2, 0.12, SAXEN); for (let t = 0.7; t < M - 0.5; t += 0.36) if (Math.abs(t - M / 2) > 1.75) f.put(new T.CylinderGeometry(0.07, 0.1, 0.74, 6, 1, true).translate(t, H + 0.57, -0.04), SAXEN);
    for (const t of [0.22, M / 2 - 2.0, M / 2 + 2.0, M - 0.22]) { f.box(t - 0.22, t + 0.22, H + 0.22, H + 1.16, -0.3, 0.16, SAXEN); f.put(new T.CylinderGeometry(0.2, 0.1, 0.32, 7).translate(t, H + 1.32, -0.07), SAXEN); f.put(new T.SphereGeometry(0.17, 7, 5).translate(t, H + 1.55, -0.07), SAXEN); }
    const c = M / 2; f.prism([[c - 1.75, H + 0.22], [c + 1.75, H + 0.22], [c + 1.6, H + 0.95], [c + 1.05, H + 1.35], [c + 0.8, H + 1.95], [c + 0.35, H + 2.35], [c - 0.35, H + 2.35], [c - 0.8, H + 1.95], [c - 1.05, H + 1.35], [c - 1.6, H + 0.95]], -0.3, 0.2, SAXEN); f.put(new T.SphereGeometry(0.5, 9, 6).scale(1, 1.15, 0.45).translate(c, H + 1.35, 0.2), SAXEN); for (const s of [-1, 1]) for (const [q, y, r] of [[1.2, 0.72, 0.3], [0.72, 1.75, 0.22]]) f.put(new T.CylinderGeometry(r, r, 0.12, 9).rotateX(Math.PI / 2).translate(c + s * q, H + y, 0.24), SAXEN);
    // doorway: two columns, entablature, and the carved window over it
    for (const s of [-1, 1]) { const t = 6.15 + s * 0.98; f.column(t, 0.24, 1.15, 4.95, 0.14, SAXEN, 9); f.box(t - 0.21, t + 0.21, 0.85, 1.15, 0, 0.45, SAXEN); f.box(t - 0.22, t + 0.22, 4.95, 5.25, 0, 0.46, SAXEN); const h: P2[] = [[6.15 + s * 0.85, 6.2], [6.15 + s * 1.35, 6.2], [6.15 + s * 1.3, 6.9], [6.15 + s * 1.08, 7.5], [6.15 + s * 1.12, 8.8], [6.15 + s * 0.85, 8.8]]; f.slab(s > 0 ? h : h.reverse(), 0, 0.13, SAXEN); }
    f.box(4.8, 7.5, 5.25, 5.75, 0, 0.44, SAXEN); f.run([[0, 5.75], [0.44, 5.75], [0.66, 5.95], [0.66, 6.08], [0, 6.18]], 4.65, 7.65, SAXEN); f.slab([[5.05, 8.85], [7.25, 8.85], [7.25, 9.0], [6.8, 9.3], [5.5, 9.3], [5.05, 9.0]], 0, 0.2, SAXEN); stoop(f, 5.1, 7.2, 0.85, 1, 1.05);
    // the gate house
    const G = g.len, gd = w(0.14, G - 0.14, 0.12, 2.5, 0.35); wall(g, rect(0, G, 0, 10.4), [gd], WHITE, 7.5); door(g, gd, 2.2, { trim: null }); g.slab([[0, 0], [0.14, 0], ...outline(gd).slice(2).reverse(), [G - 0.14, 0], [G, 0], [G, 5.2], [0, 5.2]].filter((p, i, r) => i === 0 || p[0] !== r[i - 1][0] || p[1] !== r[i - 1][1]) as P2[], 0, 0.06, SAXEN); g.box(0, G, 5.1, 5.35, 0, 0.18, SAXEN); g.box(0, G, 10.3, 10.5, -0.4, 0.14, WHITE); const ov = (q: number) => Array.from({ length: 14 }, (_, i) => [G / 2 + q * 0.75 * Math.cos(i * Math.PI / 7), 7.7 + q * Math.sin(i * Math.PI / 7)] as P2); g.slab(ov(0.5), 0, 0.06, WHITE, [ov(0.4)]); for (const [y0, y1] of [[5.6, 5.75], [9.75, 9.9]]) g.box(0.12, G - 0.12, y0, y1, 0, 0.05, WHITE);
    const side = new Front(b, f.at(M, 0), f.at(M, -SKIN)); side.patch(0, SKIN, 10.4, H, 0, SAXEN);
  }
  { // 222: brown list front, arched door at the left
    const f = byId('keizersgracht-222'), L = f.len, E = 13.0, cs: [number, number][] = [[0.45, 1.6], [2.2, 3.45], [4.05, 5.2]], hi = grid(cs, [[6.0, 8.2], [8.9, 10.55], [11.2, 12.5]]), lo = grid(cs.slice(1), [[1.9, 4.95]]), d = w(0.5, 1.55, 1.0, 3.55, 0.52), over = w(...cs[0], 3.95, 4.95);
    wall(f, rect(0, L, 0, E + 1.3), [...hi, ...lo, d, over], BROWN, E); cornice(f, 0, L, E, E + 1.4, 5, 0.48); [...hi, ...lo].forEach(h => sash(f, h, { sash: 'frame', lights: 3, at: h.y1 - h.y0 > 2.6 ? [0.25, 0.5, 0.75] : [0.33, 0.66] })); door(f, d, 2.4, { trim: WHITE }); f.hood(d, WHITE, 0.2, 0.09); sash(f, over, { lights: 2, at: [], tw: 0.09 }); plinth(f, 0, L, 1.15, WHITE, [[2.3, 3.35], [4.1, 5.15]], 'dark'); stoop(f, 0.25, 1.8, 1.0, 1, 0.95);
  }

  // === Reestraat, west to east: cream shopfronts under one running cornice =============================================================================
  /** Shopfront: cream posts between the openings, glazed panes over a low panel, a cornice. */
  const shopfront = (f: Front, posts: [number, number][], y1: number, doorAt: number, top: number) => {
    const hs = posts.map(([a, c], i) => w(a, c, i === doorAt ? 0.12 : 0.62, y1, 0.12)); return { hs, draw: () => {
      f.slab([[0, 0], ...hs.flatMap((h, i) => i === doorAt ? [[h.t - h.w / 2, 0], [h.t - h.w / 2, 0.12], [h.t + h.w / 2, 0.12], [h.t + h.w / 2, 0]] as P2[] : []), [f.len, 0], [f.len, top], [0, top]], 0, 0.09, WHITE, hs.map(h => h.y0 < 0.2 ? { ...h, y0: 0.13 } : h).map(h => outline(h)));
      hs.forEach((h, i) => { if (i === doorAt) door(f, h, 2.25, { trim: null, lights: 1 }); else sash(f, h, { lights: h.w > 1.2 ? 2 : 1, at: [0.72], trim: null, sill: null }); }); f.run([[0, top], [0.14, top], [0.36, top + 0.16], [0.36, top + 0.26], [0, top + 0.34]], 0, f.len, WHITE); } };
  };
  { const f = byId('reestraat-8'), L = f.len, E = 10.2, cs: [number, number][] = [[0.42, 1.5], [1.95, 3.1], [3.5, 4.6]], hi = [...grid(cs, [[4.35, 6.4]], 0.12), ...grid(cs, [[7.3, 8.7]], 0.1)], at = w(1.95, 3.1, 9.9, 11.0), s = shopfront(f, [[0.35, 2.05], [2.4, 3.35], [3.7, 4.65]], 3.4, 1, 3.65);
    wall(f, neckRing(L, E, 1.35, 3.65, 12.7), [...hi, at, ...s.hs], RED, E); neck(f, E, 1.35, 3.65, 12.7, 13.4, false); s.draw(); [...hi, at].forEach(h => sash(f, h, { lights: 3, at: [0.5] })); beam(f, 2.5, 11.9); }
  { const f = byId('reestraat-6'), L = f.len, E = 9.6, m = L / 2, hi = [w(0.5, 2.05, 4.3, 6.25), w(2.75, 4.15, 4.3, 6.25), w(0.75, 1.75, 7.1, 8.3), w(1.9, 3.0, 7.1, 8.45), w(3.15, 4.05, 7.1, 8.3)], hatch = w(m - 0.4, m + 0.4, 9.7, 10.8), s = shopfront(f, [[0.35, 2.05], [2.4, 3.2], [3.5, 4.3]], 3.4, 1, 3.65);
    const c = (q: number): P2[] => { const e = q < 0 ? 0 : L, n = m + q * 0.85; return ([[1, 0], [0.6, 0.5], [0.3, 1.2], [0.08, 2.1], [0, 2.9]] as P2[]).map(([u, y]) => [n + (e - n) * u, E + y] as P2); }; wall(f, [[0, 0], [L, 0], ...c(1), ...c(-1).reverse()], [...hi, hatch, ...s.hs], BLACK, E);
    for (const q of [-1, 1]) { const k = c(q), r = [...k.map(([t, y], i) => [t + (i ? q * 0.05 : 0), y + 0.05] as P2), ...k.map(([t, y]) => [t - q * 0.13, y - 0.06] as P2).reverse()]; f.prism(q > 0 ? r : r.reverse(), -0.38, 0.07, WHITE); } f.box(m - 1.0, m + 1.0, E + 2.85, E + 3.02, -0.4, 0.2, WHITE); f.prism([[m - 0.95, E + 3.0], [m + 0.95, E + 3.0], ...arc(m, 0.95, E + 2.95, 0.5)], -0.36, 0.14, WHITE);
    s.draw(); hi.forEach(h => sash(f, h, { lights: h.w > 1.2 ? 3 : 2, at: [0.5], tw: 0.14 })); f.face(outline(hatch), [], -0.1, ORANGE); f.surround(hatch, 'frame', 0.13, 0.05); beam(f, m, 11.6); }
  { const f = byId('reestraat-4'), L = f.len, E = 10.0, cs: [number, number][] = [[0.4, 1.4], [1.9, 3.0], [3.45, 4.45]], hi = grid(cs, [[4.35, 6.3], [7.1, 8.8]]), s = shopfront(f, [[0.4, 1.75], [2.1, 3.0], [3.35, 4.5]], 3.4, 1, 3.65);
    wall(f, rect(0, L, 0, E + 0.9), [...hi, ...s.hs], BLACK, E); s.draw(); cornice(f, 0, L, E, E + 1.0, 7, 0.45); hi.forEach((h, i) => { sash(f, h, { lights: 3, at: [0.5] }); if (i === 4) for (const q of [-1, 1]) shutter(f, h.t + (q < 0 ? -h.w / 2 - 0.42 : h.w / 2 + 0.14), h.t + (q < 0 ? -h.w / 2 - 0.14 : h.w / 2 + 0.42), h.y0, h.y1); }); }
  { const f = byId('reestraat-2'), L = f.len, E = 12.4, cs: [number, number][] = [[0.4, 1.45], [1.88, 2.95], [3.35, 4.4]], hi = grid(cs, [[4.6, 6.5], [7.4, 9.2], [10.1, 11.7]]), hatch = w(1.98, 2.85, 12.9, 14.1), s = shopfront(f, [[0.4, 2.2], [2.6, 4.4]], 3.55, -1, 4.0);
    wall(f, neckRing(L, E, 1.3, 3.55, 15.2), [...hi, hatch, ...s.hs], BLACK, E); neck(f, E, 1.3, 3.55, 15.2, 15.9, false); s.draw(); hi.forEach(h => sash(f, h, { lights: 3, at: [0.5], tw: 0.13 })); f.face(outline(hatch), [], -0.1, ORANGE); f.surround(hatch, 'frame', 0.12, 0.05); beam(f, 2.42, 14.7); }

  // === courts and gardens =================================================================================================================================
  // Quiet windows on the walls round the courts, up to the roof beside them.
  for (const [bi, building] of data.buildings.entries()) for (const [ri, ring] of building.localRings.entries()) for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length], dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz); if (L < 3) continue;
    const g = data.gardenConservatory, near = (p: number[], q: number[]) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.02;
    if (building.id === g.bagPand && ((near(a, g.a) && near(c, g.b)) || (near(c, g.a) && near(a, g.b)))) continue;
    const mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2; if (ri === 0 && (mx < -38 || mx > 41 || mz > 30)) continue;
    const sign = (area(ring) < 0 ? -1 : 1) * (ri > 0 ? -1 : 1), n = [dz / L * sign, -dx / L * sign], angle = Math.atan2(n[0], n[1]), count = Math.floor(L / 3.2);
    for (let k = 0; k < count; k++) {
      const u = (k + 0.5) / count, x = a[0] + dx * u, z = a[1] + dz * u, inside = regions.find(r => inRing(x - n[0] * 0.5, z - n[1] * 0.5, r.rings[0])); if (!inside || regions.some(r => inRing(x + n[0] * 0.5, z + n[1] * 0.5, r.rings[0]))) continue;
      const eave = Math.min(14, ...[-0.65, 0.65].map(s => top(inside, x + dx / L * s, z + dz / L * s)));
      for (let y = 1.1; y + 2.1 < eave; y += 3.1) { b.add(new T.PlaneGeometry(1.21, 1.94), WHITE, x + n[0] * 0.05, y + 0.9, z + n[1] * 0.05, angle); const pane = new T.PlaneGeometry(0.98, 1.67); pane.name = `pulitzer-court-pane:${bi}:${ri}:${i}:${k}:${y}`; b.add(pane, 'glass', x + n[0] * 0.1, y + 0.9, z + n[1] * 0.1, angle); }
    }
  }
  { // the garden room: seven tall black-framed panes in a white wall
    const g = data.gardenConservatory, r = data.roofRegions[g.roofRegion], f = new Front(b, g.b as P2, g.a as P2), L = f.len, y = (p: number[]) => top(r, p[0], p[1]), n = g.approximateBayCount, bay = (L - 0.26) / n;
    const hs = Array.from({ length: n }, (_, i) => w(0.13 + bay * i + 0.04, 0.13 + bay * (i + 1) - 0.04, g.glassBottom, g.glassTop)); f.slab([[0, 0], [L, 0], [L, y(g.a) - 0.02], [0, y(g.b) - 0.02]], 0, 0.14, WHITE, hs.map(h => outline(h)));
    hs.forEach((h, i) => { f.glaze(h, { frame: 'dark', depth: 0.08, lights: 1, transoms: [g.glassBottom + (g.glassTop - g.glassBottom) * 0.38] }, 0.14); const c = f.at(h.t, 0.06); pulitzerPanes.push({ id: `garden-conservatory:${i}`, centre: [c[0], (h.y0 + h.y1) / 2, c[1]], tangent: [0, 1], normal: [1, 0], width: h.w, height: h.y1 - h.y0 }); });
  }
}
