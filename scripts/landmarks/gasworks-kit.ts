/**
 * Parts of the gas-purification halls of the Westergas works (I. Gosschalk, 1885): De Krakeling, Amsterdam in Motion, Fabrique des Lumieres.
 *
 * The halls are one design: a high hall between two low street wings, each wing ending in a corner block with a narrow gable on the street
 * and a wide one on the square. Walls are red-brown brick with buff courses, windows stand under brick arches with buff springers.
 * Every piece takes a Front (one wall seen from outside); `endBlock` and the roof functions work in native metres, x along the
 * Pazzanistraat to the east, z to the canal, z = 0 under the ridge of the hall.
 */
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, round, type Col, type Hole, type P2} from './masonry-front-kit';

/** Half depths of the halls (wing front, wing ridge, hall wall) and their heights: BAG and 3DBAG. */
export const S = 20.5, WING = 15.05, VALLEY = 9.6, EAVE = 5.45, WR = 10.55, HE = 9.4, HR = 17.8, C1 = 5.05;
export type P3 = [number, number, number];
export const seg = (t: number, w: number, y0: number, y1: number, rise: number): Hole => ({t, w, y0, y1, rise});
/** Height of the wing roof at z (either side) and of the hall roof. */
export const wingY = (z: number) => WR - (WR - EAVE) * Math.abs(Math.abs(z) - WING) / (S + 0.5 - WING), hallY = (z: number) => HR - (HR - HE) * Math.abs(z) / 9.75;

/** A bay of a street wing: windows and doors (w, d), a grey-framed entrance (`portal`, `low` under blind arches), or a deep gate. */
export type Bay = 'ww' | 'dw' | 'wd' | 'portal' | 'low' | 'gate';

/** The street door of a corner block. `door`: grey steel leaves in a grey frame or without one (`plain`), glass, or steel under a stone lintel with three little lights; `sides`: what stands beside it. */
export interface CornerLook {portal?: boolean; door?: 'steel' | 'plain' | 'glass' | 'lunette'; sides?: 'niche' | 'window'}

/** `lean` draws the many small arches in fewer steps, for the long western hall. */
export function gasworks(b: BuildingTools, lean = false) {
  const arc = (h: Hole, n: number): Hole => lean ? {...h, seg: n} : h;
  /** A course, springer or sill: a box, in a lean model without its two small end faces. */
  const strip = (f: Front, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: Col) => {
    if (!lean) { f.box(t0, t1, y0, y1, o0, o1, c); return; }
    f.patch(t0, t1, y0, y1, o1, c); f.quad([t0, y1, o1], [t1, y1, o1], [t1, y1, o0], [t0, y1, o0], c); f.quad([t0, y0, o0], [t1, y0, o0], [t1, y0, o1], [t0, y0, o1], c);
  };
  /** Buff courses across a wall, broken where an opening or its arch stands. */
  const stripes = (f: Front, t0: number, t1: number, ys: number[], holes: Hole[], o = 0, h = 0.17) => {
    for (const y of ys) {
      const cut = holes.filter(q => q.y0 - 0.1 < y + h && q.y1 + (q.rise ? 0.36 : 0.05) > y).map(q => { const m = q.rise && y + h > q.y1 - q.rise - 0.2 ? 0.34 : 0.03; return [q.t - q.w / 2 - m, q.t + q.w / 2 + m]; }).sort((p, q) => p[0] - q[0]);
      let t = t0;
      for (const [p, q] of [...cut, [t1, t1]]) { if (Math.min(p, t1) - t > 0.12) strip(f, t, Math.min(p, t1), y, y + h, o, o + 0.05, 'ochre'); t = Math.max(t, q); }
    }
  };
  /** Brick arch over an opening with buff springers and keystone. */
  const arch = (f: Front, h: Hole, w = 0.26, o = 0) => {
    if (h.w > 0.8 && !lean) f.hood(h, 'red', w, 0.06, 0, o); else { const n = h.seg ?? 5, ring = [...outline(h, 0, n).slice(2), ...outline(h, w, n).slice(2).reverse()]; const inner = (p: P2) => ring.slice(0, n + 1).includes(p); f.face(ring, [], o + 0.06, 'red'); f.rim(ring, o, o + 0.06, 'red', false, (p, q) => lean && inner(p) && inner(q)); }
    if (!lean || h.w > 0.6) f.keystone(h, 'ochre', 0.2, 0.01, w + 0.02, 0.1, o);
    const y = h.y1 - (h.rise ?? 0);
    for (const s of [-1, 1]) strip(f, h.t + s * (h.w / 2 + 0.13) - 0.13, h.t + s * (h.w / 2 + 0.13) + 0.13, y - 0.2, y, o, o + 0.055, 'ochre');
  };
  const niche = (f: Front, h: Hole, o = 0) => { f.blind(h, 'brick', 0.14, o); arch(f, h, 0.2, o); };
  const sash = (f: Front, h: Hole, lights: number, transoms: number[], o = 0, frame: Col = 'dark') => { f.glaze(h, {frame, lights, transoms, depth: 0.2, bar: 0.07}, o); };
  const sill = (f: Front, h: Hole, c: Col = 'red', o = 0) => strip(f, h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.12, h.y0, o, o + 0.12, c);
  const eye = (f: Front, t: number, y: number, r: number, o: number) => {
    const ring = (q: number) => Array.from({length: 18}, (_, k) => [t + q * Math.cos(k * Math.PI / 9), y + q * Math.sin(k * Math.PI / 9)] as P2);
    f.slab(ring(r + 0.24), o, o + 0.06, 'red', [ring(r)]); f.face(ring(r), [], o - 0.18, 'glass'); f.face(ring(r), [ring(r - 0.07)], o - 0.12, 'dark');
    f.patch(t - 0.03, t + 0.03, y - r + 0.04, y + r - 0.04, o - 0.11, 'dark'); f.patch(t - r + 0.04, t + r - 0.04, y - 0.03, y + 0.03, o - 0.1, 'dark');
    for (const [u, v] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) f.box(t + u * (r + 0.12) - 0.11, t + u * (r + 0.12) + 0.11, y + v * (r + 0.12) - 0.11, y + v * (r + 0.12) + 0.11, o, o + 0.09, 'ochre');
    return ring(r);
  };
  /** Wall sheet with arched openings and round ones. */
  const sheet = (f: Front, ring: P2[], holes: Hole[], eyes: P2[][], o = 0) => {
    f.face(ring, [...holes.map(h => outline(h)), ...eyes], o, 'brick');
    for (const r of [...holes.map(h => outline(h)), ...eyes]) f.rim(r, o - 0.22, o, 'brick', true);
  };
  /** The upper outline of a gable (left to right): back of the parapet and its stone coping; `open`: none over the middle stretch, where a block stands. */
  const crown = (f: Front, top: P2[], base: number, o = 0, th = 0.35, open = false) => {
    const L = f.len, k = new Front(b, f.at(L, o - th), f.at(0, o - th)), back = top.map(([t, y]) => [L - t, y] as P2);
    k.face([[back[0][0], base], ...back, [back[back.length - 1][0], base]], [], 0, 'brick');
    for (let i = 1; i < top.length; i++) {
      const [p, q] = [top[i - 1], top[i]]; if (Math.abs(p[0] - q[0]) < 0.02 || (open && i === top.length / 2)) continue;
      const rake = Math.hypot(q[0] - p[0], q[1] - p[1]) / Math.abs(q[0] - p[0]) * 0.17;
      f.prism([[p[0], p[1] - 0.02], [q[0], q[1] - 0.02], [q[0], q[1] + rake], [p[0], p[1] + rake]], o - th - 0.06, o + 0.14, 'stone');
    }
  };
  /** Stepped brick frieze that climbs with a gable, from t0 up to t1. */
  const steps = (f: Front, t0: number, y0: number, t1: number, y1: number, n: number, o = 0) => {
    const dt = (t1 - t0) / n, dy = (y1 - y0) / n;
    for (let i = 0; i < n; i++) {
      const a = t0 + i * dt, y = y0 + i * dy, l = Math.min(a, a + dt), r = Math.max(a, a + dt), low = dt > 0 ? l : r - 0.14;
      f.box(l, r, y, y + 0.16, o, o + 0.09, 'red'); f.box(low, low + 0.14, y - dy * 0.75, y, o, o + 0.09, 'red');
    }
  };
  /** Free-standing brick stack: shaft, flared stone cap, pyramid and iron finial. */
  const stack = (f: Front, t: number, w: number, y0: number, y1: number, o0: number, o1: number) => {
    const ring = (g: number, lo: number, hi: number): P2[] => rect(t - w / 2 - g, t + w / 2 + g, lo, hi);
    f.prism(ring(0, y0, y1), o0, o1, 'brick'); f.prism(ring(0.08, y1 - 0.75, y1 - 0.6), o0 - 0.08, o1 + 0.08, 'red'); f.prism(ring(0.12, y1 - 0.12, y1 + 0.02), o0 - 0.12, o1 + 0.12, 'red'); f.prism(ring(0.2, y1, y1 + 0.2), o0 - 0.2, o1 + 0.2, 'stone');
    const m = (o0 + o1) / 2, a = f.at(t, m), c = ([[-1, 0], [1, 0], [1, 1], [-1, 1]] as const).map(([s, k]) => f.at(t + s * (w / 2 + 0.2), k ? o0 - 0.2 : o1 + 0.2));
    c.forEach((p, i) => { const q = c[(i + 1) % 4]; roof(b, [[p[0], y1 + 0.2, p[1]], [q[0], y1 + 0.2, q[1]], [a[0], y1 + 0.55, a[1]]], 'stone'); });
    finial(f, t, m, y1 + 0.45);
  };
  const finial = (f: Front, t: number, o: number, y: number) => { f.column(t, o, y, y + 0.95, 0.045, 'dark', 6); f.prism(rect(t - 0.2, t + 0.2, y + 0.42, y + 0.48), o - 0.03, o + 0.03, 'dark'); f.prism(rect(t - 0.09, t + 0.09, y + 0.2, y + 0.34), o - 0.09, o + 0.09, 'dark'); };
  /** Fan of corbels that carries a stack out of a gable. */
  const fan = (f: Front, t: number, w: number, y: number, h: number, o: number, out: number) => {
    f.prism([[t - w * 0.22, y], [t + w * 0.22, y], [t + w / 2, y + h], [t - w / 2, y + h]], o, o + out * 0.6, 'ochre');
    f.box(t - w / 2 - 0.05, t + w / 2 + 0.05, y + h - 0.14, y + h, o, o + out, 'stone');
  };
  /** White boxed eaves on brackets. */
  const eaves = (f: Front, t0: number, t1: number) => {
    f.dentils(t0 + 0.1, t1 - 0.1, 4.82, 5.04, 0.94, 0.16, 0.36, 'greyBrick');
    f.run([[0, 5.04], [0.42, 5.04], [0.46, 5.2], [0.54, 5.26], [0.54, EAVE], [0, EAVE]], t0, t1, 'greyBrick');
  };
  const portalFrame = (f: Front, t0: number, t1: number, top: number, th: number, o: number) => {
    f.slab([[t0, 0], [t0 + th, 0], [t0 + th, top - th * 0.8], [t1 - th, top - th * 0.8], [t1 - th, 0], [t1, 0], [t1, top], [t0, top]], o, o + 0.09, 'concrete');
    return {t: (t0 + t1) / 2, w: t1 - t0 - 2 * th, y0: 0.06, y1: top - th * 0.8} as Hole;
  };
  const doors = (f: Front, h: Hole, n: number, o: number, transom = h.y1 - 0.75) => { f.glaze(h, {lights: n, transoms: [transom, 0.32], depth: 0.2, bar: 0.1}, o); };

  /** Red panel that fills the head of an arched window above y, over its flat top rail. */
  const headPanel = (f: Front, h: Hole, y: number, o = 0) => { f.face(outline({...h, y0: y}), [], o - 0.1, 'red'); strip(f, h.t - h.w / 2, h.t + h.w / 2, y - 0.08, y, o - 0.2, o - (lean ? 0.05 : 0.08), 'dark'); };

  // --- street wings ------------------------------------------------------------------------------------------------------------------------
  /** A run of wing between two gables: bays about 4.7 m wide between flat piers. `detail` adds the red window heads and the pale stone blocks. */
  const wing = (f: Front, t0: number, t1: number, bays: [number, Bay][], piers: number[], detail = false) => {
    const holes: Hole[] = [], plain: Hole[] = [], jobs: (() => void)[] = [];
    const add = (h: Hole, job: () => void) => { holes.push(h); jobs.push(job); };
    for (const [c, kind] of bays) {
      if (kind === 'gate') {
        // a deep new entrance in plain brick: grey frame, glass doors a metre back between two posts
        const w = 6.85, th = 0.38, h: Hole = {t: c, w: w - 2 * th, y0: 0.06, y1: 3.95 - th * 0.8}; plain.push({t: c, w: w + 1.4, y0: 0, y1: 5.1});
        add(h, () => {
          portalFrame(f, c - w / 2, c + w / 2, 3.95, th, 0); lining(f, h, 0.95);
          f.glaze(h, {lights: 8, transoms: [2.95, 0.95], depth: 0.95, bar: 0.12}); for (const s of [-1, 1]) f.box(c + s * 1.22 - 0.08, c + s * 1.22 + 0.08, 0.06, h.y1, -0.55, -0.35, 'concrete');
          f.box(c - 0.45, c + 0.45, 3.9, 4.15, 0, 0.2, 'concrete'); f.box(c - 0.22, c + 0.22, 4.15, 5.04, 0, 0.1, 'brick');
        });
        continue;
      }
      for (const d of [-1.42, -0.52, 0.42, 1.36]) { const h = arc(seg(c + d, 0.56, 3.62, 4.42, 0.14), 3); add(h, () => { sash(f, h, 2, [4.05]); arch(f, h, 0.18); sill(f, h); }); }
      if (kind === 'portal' || kind === 'low') {
        const top = kind === 'low' ? 2.42 : 3.08, th = 0.34, h: Hole = {t: c, w: 3.76 - 2 * th, y0: 0.06, y1: top - th * 0.8};
        add(h, () => { portalFrame(f, c - 1.88, c + 1.88, top, th, 0); doors(f, h, 4, 0, top - 0.78); });
        if (kind === 'low') for (const d of [-0.94, 0.94]) { const a = seg(c + d, 1.4, 2.5, 3.0, 0.36); add(a, () => niche(f, a)); }
      } else for (const [k, d] of [-0.96, 0.96].entries()) {
        const door = kind[k] === 'd', h = arc(seg(c + d, 1.38, door ? 0.06 : 0.42, 3.0, 0.32), 6);
        add(h, () => {
          f.glaze(h, {lights: 2, transoms: door ? [2.62, 0.3] : [2.62], depth: 0.2, bar: 0.07}); arch(f, h);
          if (detail) headPanel(f, h, 2.74);
          if (detail && door) f.box(h.t - h.w / 2 + 0.06, h.t + h.w / 2 - 0.06, 0.08, 0.92, -0.2, -0.09, 'bronze');
          if (!door) sill(f, h, detail ? 'red' : 'stone');
        });
      }
    }
    f.wall(rect(t0, t1, 0, 5.1), holes, 'brick', 0, 0.22); jobs.forEach(j => j());
    const ys = [0.75, 1.35, 1.95, 3.15, 4.5];
    const free = (a: number, z: number) => { let p = a; for (const q of [...piers.filter(v => v > t0 && v < t1), z + 0.45]) { stripes(f, p, q - 0.45, ys, [...holes, ...plain]); p = q + 0.45; } };
    free(t0, t1);
    for (const p of piers) if (p > t0 && p < t1) {
      f.box(p - 0.44, p + 0.44, 0, 5.04, 0, 0.12, 'brick'); stripes(f, p - 0.45, p + 0.45, ys, [], 0.12);
      for (const y of [2.42, 3.42]) strip(f, p - 0.14, p + 0.14, y, y + 0.28, 0.12, 0.18, 'concrete');
    }
    if (detail) for (const [c, kind] of bays) if (kind.length === 2) for (const y of [2.34, 3.4]) strip(f, c - 0.12, c + 0.12, y, y + 0.24, 0, 0.06, 'concrete');
    eaves(f, t0, t1);
  };

  /** Lining of a deep door frame, from its face back to `d`. */
  const lining = (f: Front, h: Hole, d: number, o = 0, c: Col = 'concrete') => f.rim(rect(h.t - h.w / 2 + 0.05, h.t + h.w / 2 - 0.05, h.y0 + 0.05, h.y1 - 0.05), o - d, o + 0.09, c, true);
  /** Wide entrance gable in the middle of a wing, up to its grey door frame. `shoulders`: a brick block with its own cap stands behind the stack. Returns the door. */
  const entranceGable = (f: Front, c: number, F: number, shoulders = false): Hole => {
    const H = 5.6, w = shoulders ? 1.36 : 0.45, py = shoulders ? 9.18 : 10.05, top: P2[] = [[c - H + 0.86, 5.95], [c - w, py], [c + w, py], [c + H - 0.86, 5.95]];
    const tall = [-1.88, 1.88].map(d => round(c + d, 0.72, 4.35, 6.35)), short = [-2.98, 2.98].map(d => round(c + d, 0.72, 4.35, 5.25)), low = [-4.22, 4.22].map(d => round(c + d, 0.74, 2.78, 4.5));
    const door: Hole = {t: c, w: 6.1, y0: 0.06, y1: 3.58}, all = [...tall, ...short, ...low, door];
    const ring: P2[] = [[c - H, 0], [c + H, 0], [c + H, 5.95], ...(shoulders ? [top[3], top[2], [c + w, 11.0], [c - w, 11.0], top[1], top[0]] as P2[] : [...top].reverse()), [c - H, 5.95]], o = eye(f, c, 6.2, 0.74, F);
    sheet(f, ring, all, [o], F); [...tall, ...short, ...low].forEach(h => niche(f, h, F));
    f.box(c - H, c - H + 0.02, 0, 5.95, -0.3, F, 'brick'); f.box(c + H - 0.02, c + H, 0, 5.95, -0.3, F, 'brick');
    crown(f, top, 5.2, F, 0.35, shoulders);
    if (shoulders) {
      const k = new Front(b, f.at(f.len, F - 0.9), f.at(0, F - 0.9)), m = f.len - c; k.face(rect(m - w, m + w, 8.6, 11.0), [], 0, 'brick');
      for (const s of [-1, 1]) f.box(Math.min(c + s * w, c + s * (w - 0.02)), Math.max(c + s * w, c + s * (w - 0.02)), 8.8, 11.0, F - 0.9, F + 0.005, 'brick');
      f.prism(rect(c - w - 0.08, c + w + 0.08, 10.45, 10.58), F - 0.98, F + 0.08, 'red'); f.prism(rect(c - w - 0.1, c + w + 0.1, 10.82, 11.0), F - 1.0, F + 0.1, 'red');
      f.prism([[c - w - 0.12, 11.0], [c + w + 0.12, 11.0], [c + w + 0.26, 11.14], [c + w + 0.26, 11.28], [c - w - 0.26, 11.28], [c - w - 0.26, 11.14]], F - 1.14, F + 0.24, 'stone');
    }
    for (const s of [-1, 1]) {
      f.box(Math.min(c + s * 3.5, c + s * 1.42), Math.max(c + s * 3.5, c + s * 1.42), 4.15, 4.33, F, F + 0.1, 'stone');
      f.box(Math.min(c + s * 4.72, c + s * 3.58), Math.max(c + s * 4.72, c + s * 3.58), 2.6, 2.76, F, F + 0.1, 'stone');
      if (shoulders) steps(f, c + s * 4.55, 5.55, c + s * 1.5, 8.26, 8, F); else steps(f, c + s * 4.55, 5.55, c + s * 0.95, 8.75, 9, F);
      f.box(c + s * 1.32 - 0.1, c + s * 1.32 + 0.1, 4.2, 7.9, F, F + 0.08, 'brick');
      const p = c + s * (H - 0.44);
      f.prism(rect(p - 0.46, p + 0.46, 0, 6.7), -0.35, F + 0.14, 'brick'); stripes(f, p - 0.46, p + 0.46, [0.75, 1.35, 1.95, 3.15, 3.75, 4.5, 5.4], [], F + 0.14);
      f.prism(rect(p - 0.54, p + 0.54, 6.0, 6.14), -0.43, F + 0.22, 'red'); f.prism([[p - 0.48, 6.62], [p + 0.48, 6.62], [p + 0.66, 6.86], [p + 0.66, 7.0], [p - 0.66, 7.0], [p - 0.66, 6.86]], -0.52, F + 0.32, 'stone');
    }
    stripes(f, c - H + 0.92, c + H - 0.92, [0.75, 1.35, 1.95, 3.15, 5.4], [...all, {t: c, w: 7.0, y0: 0, y1: 4.0}, {t: c, w: 2.0, y0: 5, y1: 7.4}], F);
    stripes(f, c - 3.6, c + 3.6, [6.55], [...all, {t: c, w: 2.9, y0: 5, y1: 7.4}], F);
    if (shoulders) { fan(f, c, 1.1, 8.05, 0.85, F, 0.5); stack(f, c, 0.98, 8.9, 13.0, F - 0.85, F + 0.42); } else { fan(f, c, 1.05, 7.5, 0.85, F, 0.42); stack(f, c, 0.95, 8.35, 13.0, F - 0.75, F + 0.36); }
    portalFrame(f, c - 3.45, c + 3.45, 3.92, 0.42, F);
    return door;
  };
  // --- corner blocks at the ends ---------------------------------------------------------------------------------------------------------------
  const LEDGE = 3.86, ys = [0.75, 1.35, 1.95, 2.95, 4.75, 5.55, 6.35, 7.1];
  /** Ledge with its toothed frieze; it runs round the corner. */
  const ledge = (f: Front, t0: number, t1: number, teeth: boolean) => { f.run([[0, LEDGE - 0.06], [0.1, LEDGE - 0.06], [0.22, LEDGE + 0.06], [0.22, LEDGE + 0.16], [0, LEDGE + 0.24]], t0, t1, 'stone'); if (teeth) { f.dentils(t0, t1, LEDGE - 0.28, LEDGE - 0.08, 0.3, 0.55, 0.09, 'red'); f.band(t0, t1, LEDGE - 0.42, LEDGE - 0.32, 0.07, 'ochre'); f.dentils(t0, t1, LEDGE - 0.62, LEDGE - 0.45, lean ? 0.33 : 0.24, 0.5, 0.06, 'red'); } };
  /** Narrow gable of a corner block on the street. */
  const corner = (f: Front, t0: number, t1: number, portal: boolean, look: CornerLook = {}) => {
    const c = (t0 + t1) / 2, top: P2[] = [[t0, 7.75], [c - 1.72, 7.75], [c - 0.42, 9.35], [c + 0.42, 9.35], [c + 1.72, 7.75], [t1, 7.75]];
    const by = look.sides ? [-1.92, 1.92].map(d => round(c + d, 0.55, 1.2, 2.62)) : [], lunette = look.door === 'lunette', small = lunette ? [-0.72, 0, 0.72].map(d => round(c + d, 0.48, 2.2, d ? 2.8 : 2.95)) : [];
    const side = [-1.4, 1.4].map(d => round(c + d, 0.66, 4.15, 6.5)), door: Hole = portal ? {t: c, w: 3.3, y0: 0.06, y1: 2.82} : {t: c, w: 2.1, y0: 0.06, y1: lunette ? 1.88 : 2.42};
    const o = eye(f, c, 6.85, 0.55, 0); sheet(f, [[t0, 0], [t1, 0], ...[...top].reverse()], [...side, door, ...by, ...small], [o]); side.forEach(q => niche(f, q)); crown(f, top, 5.0);
    if (portal) { portalFrame(f, c - 1.98, c + 1.98, 3.1, 0.33, 0); doors(f, door, 4, 0, 2.3); }
    else if (lunette) { f.box(c - 1.3, c + 1.3, 1.88, 2.1, 0, 0.12, 'stone'); f.patch(c - 1.05, c + 1.05, 0.06, 1.88, -0.2, 'bronze'); f.patch(c - 0.02, c + 0.02, 0.06, 1.88, -0.15, 'dark'); small.forEach(h => sash(f, h, 1, [])); f.hood(seg(c, 2.5, 2.4, 3.1, 0.42), 'red', 0.26, 0.06); }
    else if (look.door === 'glass') { portalFrame(f, c - 1.25, c + 1.25, 2.58, 0.2, 0); doors(f, door, 2, 0, 2.05); lining(f, door, 0.2); f.hood(seg(c, 2.5, 2.4, 3.0, 0.42), 'red', 0.26, 0.06); }
    else if (look.door === 'plain') { f.patch(c - 1.05, c + 1.05, 0.06, 2.42, -0.2, 'bronze'); f.patch(c - 0.02, c + 0.02, 0.06, 2.42, -0.15, 'dark'); f.slab(outline(seg(c, 2.1, 2.42, 2.86, 0.4)), 0, 0.05, 'red'); f.hood(seg(c, 2.5, 2.4, 3.0, 0.42), 'red', 0.26, 0.09); }
    else { portalFrame(f, c - 1.25, c + 1.25, 2.58, 0.2, 0); f.patch(c - 1.05, c + 1.05, 0.06, 2.42, -0.2, 'bronze'); f.patch(c - 0.02, c + 0.02, 0, 2.42, -0.15, 'dark'); f.patch(c - 1.05, c + 1.05, 1.5, 1.54, -0.15, 'dark'); f.hood(seg(c, 2.5, 2.4, 3.0, 0.42), 'red', 0.26, 0.06); }
    for (const s of [-1, 1]) { f.box(c + s * 0.86 - 0.08, c + s * 0.86 + 0.08, 4.1, 7.2, 0, 0.09, 'brick'); steps(f, c + s * 1.95, 7.05, c + s * 0.75, 8.35, 4); }
    f.hood(round(c, 1.56, 6.4, 7.63), 'red', 0.2, 0.09);
    for (const [a, z] of [[t0, t0 + 0.7], [t1 - 0.7, t1]]) stripes(f, a, z, ys, []);
    by.forEach(h => { if (look.sides === 'niche') f.blind(h, 'brick', 0.1); else sash(f, h, 1, [1.65, 2.1]); f.hood(h, 'red', 0.2, 0.06); });
    ledge(f, t0, t1, !portal); fan(f, c, 0.95, 7.95, 0.62, 0, 0.36); stack(f, c, 0.88, 8.55, 11.7, -0.72, 0.3);
  };
  /** Wide gable of a corner block on the square, 10.95 m, centred on c; without its ground-floor windows where a lower building stands against it. */
  const square = (f: Front, c: number, base = true, detail = false) => {
    const L = f.len, top: P2[] = [[0, 7.75], [c - 4.55, 7.75], [c - 1.22, 11.0], [c + 1.22, 11.0], [c + 4.55, 7.75], [L, 7.75]];
    const low = (base ? [-3.35, -1.32, 1.32, 3.35] : []).map(d => seg(c + d, 1.35, 0.55, 3.35, 0.32));
    const up = [-1, 1].flatMap(s => [[1.28, 7.25, 0.52], [2.38, 6.5, 0.68], [3.45, 5.6, 0.52]].map(([d, y, w]) => arc(round(c + s * d, w, 4.25, y), 6))).filter(() => base || !lean), blind = [-0.44, 0.44].map(d => round(c + d, 0.5, 9.45, 11.3));
    const box: P2[] = [[0, 0], [L, 0], [L, 7.75], [c + 4.55, 7.75], [c + 1.22, 11.0], [c + 1.22, 12.35], [c - 1.22, 12.35], [c - 1.22, 11.0], [c - 4.55, 7.75], [0, 7.75]];
    sheet(f, box, [...low, ...up, ...blind], []); crown(f, top, 5.0, 0, 0.35, detail);
    low.forEach(h => { f.glaze(h, {lights: 2, transoms: [2.95], depth: 0.2, bar: 0.065}); arch(f, h); sill(f, h, 'stone'); if (detail) headPanel(f, h, 3.06); });
    up.forEach(h => { f.glaze(h, {lights: h.w > 0.6 ? 3 : 2, transoms: Array.from({length: Math.floor((h.y1 - h.y0) / 0.62)}, (_, i) => h.y0 + (i + 1) * 0.6).filter(y => y < h.y1 - 0.25), depth: 0.2, bar: 0.05}); arch(f, h, 0.18); }); blind.forEach(h => niche(f, h));
    ledge(f, 0, L, false); head(f, c, 1.22, 11.0, 12.35, 13.0, 0.35); if (detail) pediment(f, c, 1.22, 12.35, 13.0);
    for (const s of [-1, 1]) steps(f, c + s * 4.3, 6.55, c + s * 0.8, 9.2, 6);
    stripes(f, 0.05, L - 0.05, ys, [...low, ...up]); stripes(f, c - 3.2, c + 3.2, [8.0], [...up]); stripes(f, c - 2.2, c + 2.2, [8.85], []);
  };
  /** Block that crowns a wide gable: sides, frieze, flared cap with a little gable of its own, finial. */
  const head = (f: Front, c: number, w: number, y0: number, y1: number, peak: number, th: number) => {
    const k = new Front(b, f.at(f.len, -th), f.at(0, -th)), m = f.len - c; k.face(rect(m - w, m + w, y0 - 0.6, y1), [], 0, 'brick');
    for (const s of [-1, 1]) f.box(Math.min(c + s * w, c + s * (w - 0.02)), Math.max(c + s * w, c + s * (w - 0.02)), y0 - 0.4, y1, -th, 0.005, 'brick');
    f.prism(rect(c - w - 0.06, c + w + 0.06, y1 - 0.42, y1 - 0.28), -th - 0.06, 0.1, 'red'); f.dentils(c - w, c + w, y1 - 0.24, y1 - 0.02, 0.34, 0.5, 0.08, 'red');
    f.prism([[c - w - 0.06, y1 - 0.02], [c + w + 0.06, y1 - 0.02], [c + w + 0.26, y1 + 0.16], [c + w + 0.26, y1 + 0.3], [c + 0.4, peak], [c - 0.4, peak], [c - w - 0.26, y1 + 0.3], [c - w - 0.26, y1 + 0.16]], -th - 0.16, 0.2, 'stone');
    f.prism([[c - 0.34, peak], [c + 0.34, peak], [c + 0.12, peak + 0.3], [c - 0.12, peak + 0.3]], -th + 0.02, 0.05, 'stone'); finial(f, c, -th / 2, peak + 0.28);
  };

  /** Brick field with a row of little arches in the pediment of a head. */
  const pediment = (f: Front, c: number, w: number, y1: number, peak: number) => {
    f.slab([[c - w - 0.1, y1 + 0.18], [c + w + 0.1, y1 + 0.18], [c + w + 0.1, y1 + 0.26], [c + 0.34, peak - 0.1], [c - 0.34, peak - 0.1], [c - w - 0.1, y1 + 0.26]], 0.2, 0.26, 'brick');
  };
  /** Gable of the high hall, centred on hc. */
  const hallGable = (f: Front, hc: number, detail = false) => {
    const half: P2[] = [[9.6, 10.6], [8.7, 10.6], [6.3, 12.95], [6.3, 13.6], [5.45, 13.6], [1.85, 16.95]], top: P2[] = [...half.map(([d, y]) => [hc - d, y] as P2), ...[...half].reverse().map(([d, y]) => [hc + d, y] as P2)];
    const up = [-1, 1].flatMap(s => [[8.1, 7.6, 8.9, 0.58], [7.15, 8.4, 9.7, 0.58], [6.2, 9.2, 10.5, 0.58], [4.35, 10.6, 12.15, 0.6], [3.3, 10.6, 12.85, 0.66], [2.25, 11.3, 13.8, 0.6]].map(([d, y0, y1, w]) => round(hc + s * d, w, y0, y1))), blind = [-0.75, 0, 0.75].map(d => round(hc + d, 0.44, 15.2, 17.3));
    const o = eye(f, hc, 12.4, 0.66, 0); sheet(f, [[0, 0], [2 * hc, 0], ...[...top.slice(6)].reverse(), [hc + 1.85, 18.4], [hc - 1.85, 18.4], ...[...top.slice(0, 6)].reverse()], [...up, ...blind], [o]);
    up.forEach(h => { f.glaze(h, {lights: 2, transoms: [0.5, 1.0, 1.5, 2.0].map(q => h.y0 + q).filter(y => y < h.y1 - 0.3), depth: 0.2, bar: 0.05}); arch(f, h, 0.18); }); blind.forEach(h => niche(f, h)); f.hood(round(hc, 1.8, 11.9, 13.3), 'red', 0.22, 0.09);
    crown(f, top, 8.5, 0, 0.35, detail); head(f, hc, 1.85, 16.95, 18.4, 19.05, 0.35); if (detail) pediment(f, hc, 1.85, 18.4, 19.05);
    for (const s of [-1, 1]) { steps(f, hc + s * 5.0, 12.65, hc + s * 1.6, 15.7, 7); f.box(hc + s * 5.85 - 0.3, hc + s * 5.85 + 0.3, 10.8, 13.6, 0, 0.12, 'brick'); f.box(hc + s * 1.25 - 0.1, hc + s * 1.25 + 0.1, 11, 16.6, 0, 0.09, 'brick'); }
    stripes(f, 0.05, 2 * hc - 0.05, [8.0, 8.9, 9.8], up); stripes(f, 3.9, 2 * hc - 3.9, [10.75, 11.6], [...up, {t: hc, w: 2.8, y0: 10, y1: 14}]); stripes(f, 5.3, 2 * hc - 5.3, [14.2], [{t: hc, w: 2.8, y0: 14, y1: 15}]);
  };

  /** Long wall of the hall above a wing roof: wide windows between flat piers, white eaves. */
  const longWall = (f: Front) => {
    const n = Math.round(f.len / 4.7), p = f.len / n, w = Array.from({length: n}, (_, i) => arc(seg((i + 0.5) * p, 1.35, 6.7, 8.75, 0.25), 4));
    f.wall(rect(0, f.len, 4.6, HE), w, 'brick'); w.forEach(h => { f.glaze(h, {lights: 2, transoms: [7.75], depth: 0.2}); arch(f, h, 0.2); }); for (let i = 1; i < n; i++) f.box(i * p - 0.25, i * p + 0.25, 5.4, 9.0, 0, 0.12, 'brick');
    f.run([[0, 9.0], [0.3, 9.0], [0.42, 9.12], [0.42, HE + 0.02], [0, HE + 0.02]], 0, f.len - 0.36, 'greyBrick');
  };
  /** Glazed lantern astride the hall ridge from x = a to c. */
  const lantern = (a: number, c: number) => {
    const ridge = new Front(b, [0, 0], [1, 0]);
    ridge.prism(rect(a, c, HR - 0.45, HR + 0.5), -0.8, 0.8, 'glass'); ridge.prism(rect(a - 0.1, c + 0.1, HR + 0.5, HR + 0.62), -0.92, 0.92, 'greyBrick'); ridge.prism(rect(a - 0.08, c + 0.08, HR - 0.75, HR - 0.45), -0.88, 0.88, 'greyBrick');
    for (let i = 0; i <= 8; i++) { const t = a + (c - a) * i / 8; ridge.prism(rect(t - 0.05, t + 0.05, HR - 0.46, HR + 0.51), -0.86, 0.86, 'greyBrick'); }
  };
  /** Lattice of red tiles on one slope of the hall (s = 1 the canal side): a row of diamonds, each on a stem. */
  const lattice = (s: number, centres: number[], half: number) => {
    const pt = (x: number, z: number): P3 => [x, hallY(z) + 0.065, s * z];
    const line = (x0: number, z0: number, x1: number, z1: number, w = 0.3) => { const l = Math.hypot(x1 - x0, z1 - z0), dx = -(z1 - z0) / l * w / 2, dz = (x1 - x0) / l * w / 2; roof(b, [pt(x0 + dx, z0 + dz), pt(x1 + dx, z1 + dz), pt(x1 - dx, z1 - dz), pt(x0 - dx, z0 - dz)], 'gold'); };
    const m = 3.0;
    for (const c of centres) {
      for (const [r, k] of [[half, 1.95], [half * 0.5, 0.95]]) for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) line(c + (u === v ? u * r : 0), m + (u === v ? 0 : v * k), c + (u === v ? 0 : u * r), m + (u === v ? v * k : 0));
      line(c, m + 1.95, c, m + 4.6);
    }
  };

  /** One end of a hall at x = X, looking out along dir: corner blocks with both their gables, the hall gable between them and their roofs. */
  const endBlock = (X: number, dir: 1 | -1, north: CornerLook, south: CornerLook, southBase = true) => {
    const at = (p: P2, q: P2) => dir > 0 ? new Front(b, p, q) : new Front(b, q, p), xi = X - dir * C1, B = X - dir * 0.35, g = X - dir * C1 / 2;
    for (const [s, look] of [[-1, north], [1, south]] as const) {
      const q = (x: number, z: number, y = wingY(z)): P3 => [x, y, s * z], z = S - 0.2;
      square(at([X, s > 0 ? S : -VALLEY], [X, s > 0 ? VALLEY : -S]), S - WING, s < 0 || southBase, true);
      const c = s > 0 ? new Front(b, [Math.min(X, xi), S], [Math.max(X, xi), S]) : new Front(b, [Math.max(X, xi), -S], [Math.min(X, xi), -S]);
      corner(c, 0, C1, look.portal ?? false, look);
      // the side of the corner block above the wing: brick near the street, grey boarding further back under a white edge
      const k = s * dir > 0 ? new Front(b, [xi, s * 17.6], [xi, s * S]) : new Front(b, [xi, s * S], [xi, s * 17.6]), d = (u: number) => s * dir > 0 ? u : k.len - u;
      const [a0, a1, a2] = [0, 1.75, k.len].map(d), [l, m] = [Math.min(a0, a1), Math.max(a0, a1)];
      k.face(rect(l, m, 4.6, 7.75), [], 0, 'concrete'); k.face(rect(Math.min(a1, a2), Math.max(a1, a2), 4.6, 7.75), [], 0, 'brick');
      stripes(k, Math.min(a1, a2), Math.max(a1, a2), [5.55, 6.35, 7.1], []); k.prism(rect(0, k.len, 7.73, 7.92), -0.3, 0.1, 'stone'); k.box(l, m, 7.45, 7.73, 0, 0.12, 'greyBrick');
      roof(b, [q(xi, 17.9), q(B, 17.9), q(B, WING), q(xi, WING)], 'slate');
      for (const e of [-1, 1]) {
        const far = g + e * (C1 / 2 - 0.05); roof(b, [q(g, z, 9.25), q(g, 15.8, 9.25), q(g + e * 1.8, 15.8, 7.55), q(g + e * 1.8, z, 7.55)], 'slate'); roof(b, [q(g + e * 1.8, z, 7.55), q(far, z, 7.55), q(far, 17.2, 7.55), q(g + e * 1.8, 17.2, 7.55)], 'slate');
      }
    }
    hallGable(at([X, VALLEY], [X, -VALLEY]), VALLEY, true);
  };
  /** Pitched roof of a wing over x0..x1 (s = 1 the canal side) with its red ridge tiles; `edges` are the stretches that reach the eaves. */
  const wingRoof = (s: number, x0: number, x1: number, edges: P2[], x2 = x0, x3 = x1) => {
    const q = (x: number, z: number, y = wingY(z)): P3 => [x, y, s * z], R = S - 0.3;
    roof(b, [q(x0, R), q(x1, R), q(x1, WING), q(x0, WING)], 'slate');
    for (const [l, r] of edges) roof(b, [q(l, S + 0.54, EAVE), q(r, S + 0.54, EAVE), q(r, R), q(l, R)], 'slate');
    roof(b, [q(x2, WING), q(x3, WING), q(x3, VALLEY), q(x2, VALLEY)], 'slate');
    for (const k of [-0.12, 0.12]) roof(b, [q(x2, WING + k, WR + 0.02), q(x3, WING + k, WR + 0.02), q(x3, WING, WR + 0.09), q(x2, WING, WR + 0.09)], 'red');
  };
  /** Saddle roof behind an entrance gable centred on x = c. */
  const saddle = (s: number, c: number) => {
    const q = (x: number, z: number, y: number): P3 => [x, y, s * z], z = S - 0.2, z1 = 15.4;
    for (const k of [-1, 1]) roof(b, [q(c, z, 10.0), q(c, z1, 10.0), q(c + k * 5.0, z1, 5.35), q(c + k * 5.0, z, 5.35)], 'slate');
    for (const y of [z, z1]) roof(b, [q(c - 5, y, 5.35), q(c + 5, y, 5.35), q(c, y, 10.0)], 'brick');
    roof(b, [q(c - 5, z, 5.35), q(c + 5, z, 5.35), q(c + 5, z1, 5.35), q(c - 5, z1, 5.35)], 'brick');
  };
  /** Zinc downpipe on the wall. */
  const pipe = (f: Front, t: number) => { f.column(t, 0.17, 0, 5.1, 0.07, 'concrete', 8); f.prism(rect(t - 0.11, t + 0.11, 4.72, 5.04), 0.05, 0.3, 'concrete'); };

  return {stripes, arch, niche, sash, sill, eye, eaves, portalFrame, lining, doors, finial, wing, entranceGable, corner, square, hallGable, longWall, lantern, lattice, endBlock, wingRoof, saddle, pipe};
}
