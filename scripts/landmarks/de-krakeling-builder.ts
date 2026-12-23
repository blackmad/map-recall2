/**
 * Theater De Krakeling in the eastern Zuiveringshal of the Westergas works, Pazzanistraat 15 (I. Gosschalk, 1885).
 *
 * A high hall between two low street wings. The wings carry the theatre gable (entrance on the Pazzanistraat, the pretzel on the canal
 * side), and end in the east in corner blocks with a wide stepped gable on the square and a narrow one on each street; the hall's own
 * gable rises between them over a low annex. Outline and roof heights: BAG and 3DBAG (zuiveringshallen-footprints.json). Fronts measured
 * on rectified Gemeente Amsterdam panoramas (CC BY 4.0): 2025_09_29_05_45_16_00275-_00286 (north), _00312-_00324 (south),
 * recording_2025-06-18_07-44-47_03332-_03338 (canal, stacks and roof pattern), TMX7316010203-001594_pano_0001_000077 (2020-01-27) and
 * -002056_pano_0000_000683 (2021-03-22) for the east gables, which stood in scaffolding in 2025.
 *
 * Native metres from the anchor, x along the Pazzanistraat to the east, z to the canal.
 */
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, round, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';

const E = 21.65, S = 20.5, W = -22.49, NW = -13.5, VALLEY = 9.6, WING = 15.05, EAVE = 5.45, WR = 10.55, HE = 9.4, HR = 17.8;
type P3 = [number, number, number];
const seg = (t: number, w: number, y0: number, y1: number, rise: number): Hole => ({t, w, y0, y1, rise});
/** Height of the wing roof at z (either side) and of the hall roof. */
const wingY = (z: number) => WR - (WR - EAVE) * Math.abs(Math.abs(z) - WING) / (S + 0.5 - WING), hallY = (z: number) => HR - (HR - HE) * Math.abs(z) / 9.75;

export function buildDeKrakeling(b: BuildingTools) {
  /** Buff courses across a wall, broken where an opening or its arch stands. */
  const stripes = (f: Front, t0: number, t1: number, ys: number[], holes: Hole[], o = 0, h = 0.17) => {
    for (const y of ys) {
      const cut = holes.filter(q => q.y0 - 0.1 < y + h && q.y1 + (q.rise ? 0.36 : 0.05) > y).map(q => { const m = q.rise && y + h > q.y1 - q.rise - 0.2 ? 0.34 : 0.03; return [q.t - q.w / 2 - m, q.t + q.w / 2 + m]; }).sort((p, q) => p[0] - q[0]);
      let t = t0;
      for (const [p, q] of [...cut, [t1, t1]]) { if (Math.min(p, t1) - t > 0.12) f.band(t, Math.min(p, t1), y, y + h, 0.05, 'ochre', o); t = Math.max(t, q); }
    }
  };
  /** Brick arch over an opening with buff springers and keystone. */
  const arch = (f: Front, h: Hole, w = 0.26, o = 0) => {
    if (h.w > 0.8) f.hood(h, 'red', w, 0.06, 0, o); else { const ring = [...outline(h, 0, 5).slice(2), ...outline(h, w, 5).slice(2).reverse()]; f.face(ring, [], o + 0.06, 'red'); f.rim(ring, o, o + 0.06, 'red'); }
    f.keystone(h, 'ochre', 0.2, 0.01, w + 0.02, 0.1, o);
    const y = h.y1 - (h.rise ?? 0);
    for (const s of [-1, 1]) f.box(h.t + s * (h.w / 2 + 0.13) - 0.13, h.t + s * (h.w / 2 + 0.13) + 0.13, y - 0.2, y, o, o + 0.055, 'ochre');
  };
  const niche = (f: Front, h: Hole, o = 0) => { f.blind(h, 'brick', 0.14, o); arch(f, h, 0.2, o); };
  const sash = (f: Front, h: Hole, lights: number, transoms: number[], o = 0, frame: Col = 'dark') => { f.glaze(h, {frame, lights, transoms, depth: 0.2, bar: 0.07}, o); };
  const sill = (f: Front, h: Hole, c: Col = 'red', o = 0) => f.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.12, h.y0, o, o + 0.12, c);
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
  /** The upper outline of a gable (left to right): back of the parapet and its stone coping. */
  const crown = (f: Front, top: P2[], base: number, o = 0, th = 0.35) => {
    const L = f.len, k = new Front(b, f.at(L, o - th), f.at(0, o - th)), back = top.map(([t, y]) => [L - t, y] as P2);
    k.face([[back[0][0], base], ...back, [back[back.length - 1][0], base]], [], 0, 'brick');
    for (let i = 1; i < top.length; i++) {
      const [p, q] = [top[i - 1], top[i]]; if (Math.abs(p[0] - q[0]) < 0.02) continue;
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

  // --- street wings ------------------------------------------------------------------------------------------------------------------------
  type Kind = 'ww' | 'dw' | 'wd' | 'portal' | 'low';
  /** A run of wing between two gables: bays about 4.7 m wide between flat piers. */
  const wing = (f: Front, t0: number, t1: number, bays: [number, Kind][], piers: number[]) => {
    const holes: Hole[] = [], jobs: (() => void)[] = [];
    const add = (h: Hole, job: () => void) => { holes.push(h); jobs.push(job); };
    for (const [c, kind] of bays) {
      for (const d of [-1.42, -0.52, 0.42, 1.36]) { const h = seg(c + d, 0.56, 3.62, 4.42, 0.14); add(h, () => { sash(f, h, 2, [4.05]); arch(f, h, 0.18); sill(f, h); }); }
      if (kind === 'portal' || kind === 'low') {
        const top = kind === 'low' ? 2.42 : 3.08, th = 0.34, h: Hole = {t: c, w: 3.76 - 2 * th, y0: 0.06, y1: top - th * 0.8};
        add(h, () => { portalFrame(f, c - 1.88, c + 1.88, top, th, 0); doors(f, h, 4, 0, top - 0.78); });
        if (kind === 'low') for (const d of [-0.94, 0.94]) { const a = seg(c + d, 1.4, 2.5, 3.0, 0.36); add(a, () => niche(f, a)); }
      } else for (const [k, d] of [-0.96, 0.96].entries()) {
        const door = kind[k] === 'd', h = seg(c + d, 1.38, door ? 0.06 : 0.42, 3.0, 0.32);
        add(h, () => {
          f.glaze(h, {lights: 2, transoms: door ? [2.62, 0.3] : [2.62], depth: 0.2, bar: 0.07}); arch(f, h);
          if (!door) sill(f, h, 'stone');
        });
      }
    }
    f.wall(rect(t0, t1, 0, 5.1), holes, 'brick', 0, 0.22); jobs.forEach(j => j());
    const ys = [0.75, 1.35, 1.95, 3.15, 4.5];
    const free = (a: number, z: number) => { let p = a; for (const q of [...piers.filter(v => v > t0 && v < t1), z + 0.45]) { stripes(f, p, q - 0.45, ys, holes); p = q + 0.45; } };
    free(t0, t1);
    for (const p of piers) if (p > t0 && p < t1) {
      f.box(p - 0.44, p + 0.44, 0, 5.04, 0, 0.12, 'brick'); stripes(f, p - 0.45, p + 0.45, ys, [], 0.12);
      for (const y of [2.42, 3.42]) f.box(p - 0.14, p + 0.14, y, y + 0.28, 0.12, 0.18, 'concrete');
    }
    eaves(f, t0, t1);
  };

  // --- theatre gable (entrance on the street, pretzel on the canal) ---------------------------------------------------------------------------
  const theatre = (f: Front, c: number, F: number, entrance: boolean) => {
    const H = 5.6, top: P2[] = [[c - H + 0.86, 5.95], [c - 0.45, 10.05], [c + 0.45, 10.05], [c + H - 0.86, 5.95]];
    const tall = [-1.88, 1.88].map(d => round(c + d, 0.72, 4.35, 6.35)), short = [-2.98, 2.98].map(d => round(c + d, 0.72, 4.35, 5.25)), low = [-4.22, 4.22].map(d => round(c + d, 0.74, 2.78, 4.5));
    const door: Hole = {t: c, w: 6.1, y0: 0.06, y1: 3.58}, all = [...tall, ...short, ...low, door];
    const ring: P2[] = [[c - H, 0], [c + H, 0], [c + H, 5.95], ...[...top].reverse(), [c - H, 5.95]], o = eye(f, c, 6.2, 0.74, F);
    sheet(f, ring, all, [o], F); [...tall, ...short, ...low].forEach(h => niche(f, h, F));
    f.box(c - H, c - H + 0.02, 0, 5.95, -0.3, F, 'brick'); f.box(c + H - 0.02, c + H, 0, 5.95, -0.3, F, 'brick');
    crown(f, top, 5.2, F);
    for (const s of [-1, 1]) {
      f.box(Math.min(c + s * 3.5, c + s * 1.42), Math.max(c + s * 3.5, c + s * 1.42), 4.15, 4.33, F, F + 0.1, 'stone');
      f.box(Math.min(c + s * 4.72, c + s * 3.58), Math.max(c + s * 4.72, c + s * 3.58), 2.6, 2.76, F, F + 0.1, 'stone');
      steps(f, c + s * 4.55, 5.55, c + s * 0.95, 8.75, 9, F);
      f.box(c + s * 1.32 - 0.1, c + s * 1.32 + 0.1, 4.2, 7.9, F, F + 0.08, 'brick');
      const p = c + s * (H - 0.44);
      f.prism(rect(p - 0.46, p + 0.46, 0, 6.7), -0.35, F + 0.14, 'brick'); stripes(f, p - 0.46, p + 0.46, [0.75, 1.35, 1.95, 3.15, 3.75, 4.5, 5.4], [], F + 0.14);
      f.prism(rect(p - 0.54, p + 0.54, 6.0, 6.14), -0.43, F + 0.22, 'red'); f.prism([[p - 0.48, 6.62], [p + 0.48, 6.62], [p + 0.66, 6.86], [p + 0.66, 7.0], [p - 0.66, 7.0], [p - 0.66, 6.86]], -0.52, F + 0.32, 'stone');
    }
    stripes(f, c - H + 0.92, c + H - 0.92, [0.75, 1.35, 1.95, 3.15, 5.4], [...all, {t: c, w: 7.0, y0: 0, y1: 4.0}, {t: c, w: 2.0, y0: 5, y1: 7.4}], F);
    stripes(f, c - 3.6, c + 3.6, [6.55], [...all, {t: c, w: 2.9, y0: 5, y1: 7.4}], F);
    fan(f, c, 1.05, 7.5, 0.85, F, 0.42); stack(f, c, 0.95, 8.35, 13.0, F - 0.75, F + 0.36);
    portalFrame(f, c - 3.45, c + 3.45, 3.92, 0.42, F);
    if (entrance) {
      doors(f, door, 8, F, 2.75);
      for (const s of [-1, 1]) f.box(c + s * 1.3 - 0.05, c + s * 1.3 + 0.05, 0, 3.6, F - 0.02, F + 0.08, 'concrete');
      for (let i = 0; i < 6; i++) pretzel(f, c - 2.62 + i * 1.05 + (i % 2) * 0.02, 1.25, 0.27, 0.07, F - 0.07);
      for (const s of [-1, 1]) {
        const t = c + s * 4.18; f.box(t - 0.62, t + 0.62, 1.95, 2.3, F, F + 0.1, 'blue'); f.patch(t - 0.6, t - 0.32, 1.97, 2.28, F + 0.13, 'green'); pretzel(f, t - 0.46, 2.12, 0.1, 0.03, F + 0.16, 'white');
        strokeLetters(f, 'THEATER DE KRAKELING', t + 0.14, 2.12, F + 0.13, 0.1, 'white', 0.8);
        banner(f, c + s * 5.7, F);
      }
    } else {
      // the wall of glass: a white panel with the red pretzel, then dark doors
      f.glaze({t: c - 1.15, w: 3.8, y0: 0.06, y1: 3.58}, {lights: 4, transoms: [2.8, 0.85], depth: 0.24, bar: 0.08, glass: 'white'}, F);
      f.glaze({t: c + 1.9, w: 2.3, y0: 0.06, y1: 3.58}, {lights: 2, transoms: [2.8, 0.32], depth: 0.2, bar: 0.1}, F);
      pretzel(f, c - 1.15, 2.1, 1.16, 0.26, F - 0.2);
      strokeLetters(f, 'KRAKELING', c - 1.15, 0.5, F - 0.2, 0.36, 'dark', 3.1);
    }
  };
  /** The theatre's pretzel: an open ring whose ends curl into two loops. */
  const pretzel = (f: Front, t: number, y: number, r: number, w: number, o: number, c: Col = 'copper') => {
    const arc = (x: number, v: number, q: number, a0: number, a1: number, n: number) => {
      const p = (a: number, k: number): P2 => [x + (q + k) * Math.cos(a), v + (q + k) * Math.sin(a)], s = Array.from({length: n + 1}, (_, i) => a0 + (a1 - a0) * i / n);
      f.face([...s.map(a => p(a, w / 2)), ...[...s].reverse().map(a => p(a, -w / 2))], [], o, c);
    };
    const R = r - w / 2, q = R * 0.3, d = w / 2; arc(t, y, R, 0, 2 * Math.PI, 22);
    for (const k of [-1, 1]) {
      arc(t + k * q, y - R * 0.08, q, Math.PI, 2 * Math.PI, 8);
      const out = t + k * 2 * q, mid = R * 0.72; f.face([[out - d, y - R * 0.08], [out + d, y - R * 0.08], [out - k * q * 0.45 + d, y + mid], [out - k * q * 0.45 - d, y + mid]], [], o, c);
    }
    f.patch(t - d, t + d, y - R * 0.1, y + R - d, o, c);
  };
  /** Theatre banner square to the wall on its pole at the foot of a pier, held by two brackets. */
  const banner = (f: Front, t: number, F: number) => {
    const o = F + 0.42; f.column(t, o, 0, 7.6, 0.05, 'concrete', 8); for (const y of [2.4, 6.2]) f.prism(rect(t - 0.03, t + 0.03, y, y + 0.06), F + 0.1, o, 'dark');
    f.prism(rect(t - 0.02, t + 0.02, 2.8, 7.4), o + 0.04, o + 1.04, 'pink');
    for (const k of [-1, 1]) {
      const g = k > 0 ? new Front(b, f.at(t, o + 1.04), f.at(t, o + 0.04)) : new Front(b, f.at(t, o + 0.04), f.at(t, o + 1.04)), pole = k > 0 ? 1 : 0, z = 0.06;
      for (const [i, c] of (['copper', 'ochre', 'green', 'blue', 'white'] as Col[]).entries()) { const q = 0.84 - i * 0.16, p = Array.from({length: 13}, (_, n) => { const a = -Math.PI / 2 + Math.PI * n / 12; return [pole - k * q * Math.cos(a), 4.2 + q * 1.15 * Math.sin(a)] as P2; }); g.face(k > 0 ? [...p].reverse() : p, [], z + i * 0.035, c); }
      g.face([[0.12, 6.3], [0.47, 6.0], [0.9, 6.25], [0.7, 6.5], [0.86, 7.0], [0.52, 6.65], [0.27, 6.95], [0.37, 6.5]], [], z, 'copper'); strokeLetters(g, 'KRAKELING', 0.5, 5.62, z, 0.17, 'dark', 0.9);
    }
  };

  // --- corner blocks at the east end ---------------------------------------------------------------------------------------------------------------
  const LEDGE = 3.86, ys = [0.75, 1.35, 1.95, 2.95, 4.75, 5.55, 6.35, 7.1];
  /** Ledge with its toothed frieze; it runs round the corner. */
  const ledge = (f: Front, t0: number, t1: number, teeth: boolean) => { f.run([[0, LEDGE - 0.06], [0.1, LEDGE - 0.06], [0.22, LEDGE + 0.06], [0.22, LEDGE + 0.16], [0, LEDGE + 0.24]], t0, t1, 'stone'); if (teeth) { f.dentils(t0, t1, LEDGE - 0.28, LEDGE - 0.08, 0.3, 0.55, 0.09, 'red'); f.band(t0, t1, LEDGE - 0.42, LEDGE - 0.32, 0.07, 'ochre'); f.dentils(t0, t1, LEDGE - 0.62, LEDGE - 0.45, 0.24, 0.5, 0.06, 'red'); } };
  /** Narrow gable of a corner block on the street. */
  const corner = (f: Front, t0: number, t1: number, portal: boolean) => {
    const c = (t0 + t1) / 2, top: P2[] = [[t0, 7.75], [c - 1.72, 7.75], [c - 0.42, 9.35], [c + 0.42, 9.35], [c + 1.72, 7.75], [t1, 7.75]];
    const side = [-1.4, 1.4].map(d => round(c + d, 0.66, 4.15, 6.5)), door: Hole = portal ? {t: c, w: 3.3, y0: 0.06, y1: 2.82} : {t: c, w: 2.1, y0: 0.06, y1: 2.42};
    const o = eye(f, c, 6.85, 0.55, 0); sheet(f, [[t0, 0], [t1, 0], ...[...top].reverse()], [...side, door], [o]); side.forEach(q => niche(f, q)); crown(f, top, 5.0);
    if (portal) { portalFrame(f, c - 1.98, c + 1.98, 3.1, 0.33, 0); doors(f, door, 4, 0, 2.3); }
    else { portalFrame(f, c - 1.25, c + 1.25, 2.58, 0.2, 0); f.patch(c - 1.05, c + 1.05, 0.06, 2.42, -0.2, 'bronze'); f.patch(c - 0.02, c + 0.02, 0, 2.42, -0.15, 'dark'); f.patch(c - 1.05, c + 1.05, 1.5, 1.54, -0.15, 'dark'); f.hood(seg(c, 2.5, 2.4, 3.0, 0.42), 'red', 0.26, 0.06); }
    for (const s of [-1, 1]) { f.box(c + s * 0.86 - 0.08, c + s * 0.86 + 0.08, 4.1, 7.2, 0, 0.09, 'brick'); steps(f, c + s * 1.95, 7.05, c + s * 0.75, 8.35, 4); }
    f.hood(round(c, 1.56, 6.4, 7.63), 'red', 0.2, 0.09);
    for (const [a, z] of [[t0, t0 + 0.7], [t1 - 0.7, t1]]) stripes(f, a, z, ys, []);
    ledge(f, t0, t1, !portal); fan(f, c, 0.95, 7.95, 0.62, 0, 0.36); stack(f, c, 0.88, 8.55, 11.7, -0.72, 0.3);
  };
  /** Wide gable of a corner block on the square, 10.95 m, centred on c. */
  const square = (f: Front, c: number) => {
    const L = f.len, top: P2[] = [[0, 7.75], [c - 4.55, 7.75], [c - 1.22, 11.0], [c + 1.22, 11.0], [c + 4.55, 7.75], [L, 7.75]];
    const low = [-3.35, -1.32, 1.32, 3.35].map(d => seg(c + d, 1.35, 0.55, 3.35, 0.32));
    const up = [-1, 1].flatMap(s => [[1.28, 7.25, 0.52], [2.38, 6.5, 0.68], [3.45, 5.6, 0.52]].map(([d, y, w]) => round(c + s * d, w, 4.25, y))), blind = [-0.44, 0.44].map(d => round(c + d, 0.5, 9.45, 11.3));
    const box: P2[] = [[0, 0], [L, 0], [L, 7.75], [c + 4.55, 7.75], [c + 1.22, 11.0], [c + 1.22, 12.35], [c - 1.22, 12.35], [c - 1.22, 11.0], [c - 4.55, 7.75], [0, 7.75]];
    sheet(f, box, [...low, ...up, ...blind], []); crown(f, top, 5.0);
    low.forEach(h => { f.glaze(h, {lights: 2, transoms: [2.95], depth: 0.2, bar: 0.065}); arch(f, h); sill(f, h, 'stone'); });
    up.forEach(h => { f.glaze(h, {lights: h.w > 0.6 ? 3 : 2, transoms: Array.from({length: Math.floor((h.y1 - h.y0) / 0.62)}, (_, i) => h.y0 + (i + 1) * 0.6).filter(y => y < h.y1 - 0.25), depth: 0.2, bar: 0.05}); arch(f, h, 0.18); }); blind.forEach(h => niche(f, h));
    ledge(f, 0, L, false); head(f, c, 1.22, 11.0, 12.35, 13.0, 0.35);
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

  // --- fronts ----------------------------------------------------------------------------------------------------------------------------------
  const south = new Front(b, [W, S], [E, S]), north = new Front(b, [E, -S], [-18.2, -S]);
  const X0 = -W, C1 = 5.05; // south: t = x + X0, north: t = E - x
  wing(south, 0, 4.6, [[2.3, 'ww']], []); theatre(south, 10.2, 0.12, false);
  wing(south, 15.8, X0 + E - C1, [[18.1, 'ww'], [22.65, 'dw'], [27.4, 'ww'], [32.1, 'portal'], [36.7, 'ww']], [20.35, 25.05, 29.75, 34.4]); corner(south, X0 + E - C1, X0 + E, true);
  corner(north, 0, C1, false); wing(north, C1, 28.3, [[7.4, 'low'], [12.1, 'low'], [16.85, 'low'], [21.4, 'low'], [26.05, 'ww']], [9.75, 14.5, 19.2, 23.7]); theatre(north, 33.9, 0.3, true);
  const seG = new Front(b, [E, S], [E, VALLEY]), neG = new Front(b, [E, -VALLEY], [E, -S]);
  square(seG, S - WING); square(neG, WING - VALLEY);
  // the corner blocks rise above the wings: their inner sides
  for (const s of [-1, 1]) { const x = E - C1, a: P2 = [x, s * 17.6], c: P2 = [x, s * S], f = s > 0 ? new Front(b, a, c) : new Front(b, c, a); f.face(rect(0, f.len, 4.6, 7.75), [], 0, 'brick'); f.prism(rect(0, f.len, 7.73, 7.92), -0.3, 0.1, 'stone'); }

  // --- hall gable --------------------------------------------------------------------------------------------------------------------------------
  const hall = new Front(b, [E, VALLEY], [E, -VALLEY]), hc = VALLEY;
  {
    const f = hall, half: P2[] = [[9.6, 10.6], [8.7, 10.6], [6.3, 12.95], [6.3, 13.6], [5.45, 13.6], [1.85, 16.95]], top: P2[] = [...half.map(([d, y]) => [hc - d, y] as P2), ...[...half].reverse().map(([d, y]) => [hc + d, y] as P2)];
    const up = [-1, 1].flatMap(s => [[8.1, 7.6, 8.9, 0.58], [7.15, 8.4, 9.7, 0.58], [6.2, 9.2, 10.5, 0.58], [4.35, 10.6, 12.15, 0.6], [3.3, 10.6, 12.85, 0.66], [2.25, 11.3, 13.8, 0.6]].map(([d, y0, y1, w]) => round(hc + s * d, w, y0, y1))), blind = [-0.75, 0, 0.75].map(d => round(hc + d, 0.44, 15.2, 17.3));
    const o = eye(f, hc, 12.4, 0.66, 0); sheet(f, [[0, 0], [2 * hc, 0], ...[...top.slice(6)].reverse(), [hc + 1.85, 18.4], [hc - 1.85, 18.4], ...[...top.slice(0, 6)].reverse()], [...up, ...blind], [o]);
    up.forEach(h => { f.glaze(h, {lights: 2, transoms: [0.5, 1.0, 1.5, 2.0].map(q => h.y0 + q).filter(y => y < h.y1 - 0.3), depth: 0.2, bar: 0.05}); arch(f, h, 0.18); }); blind.forEach(h => niche(f, h)); f.hood(round(hc, 1.8, 11.9, 13.3), 'red', 0.22, 0.09);
    crown(f, top, 8.5); head(f, hc, 1.85, 16.95, 18.4, 19.05, 0.35);
    for (const s of [-1, 1]) { steps(f, hc + s * 5.0, 12.65, hc + s * 1.6, 15.7, 7); f.box(hc + s * 5.85 - 0.3, hc + s * 5.85 + 0.3, 10.8, 13.6, 0, 0.12, 'brick'); f.box(hc + s * 1.25 - 0.1, hc + s * 1.25 + 0.1, 11, 16.6, 0, 0.09, 'brick'); }
    stripes(f, 0.05, 2 * hc - 0.05, [8.0, 8.9, 9.8], up); stripes(f, 3.9, 2 * hc - 3.9, [10.75, 11.6], [...up, {t: hc, w: 2.8, y0: 10, y1: 14}]); stripes(f, 5.3, 2 * hc - 5.3, [14.2], [{t: hc, w: 2.8, y0: 14, y1: 15}]);
  }
  // long walls of the hall above the wing roofs
  for (const s of [-1, 1]) {
    const x0 = s > 0 ? W : NW, f = s > 0 ? new Front(b, [x0, VALLEY], [E, VALLEY]) : new Front(b, [E, -VALLEY], [x0, -VALLEY]), n = Math.round(f.len / 4.7), p = f.len / n, w = Array.from({length: n}, (_, i) => seg((i + 0.5) * p, 1.35, 6.7, 8.75, 0.25));
    f.wall(rect(0, f.len, 4.6, HE), w, 'brick'); w.forEach(h => { f.glaze(h, {lights: 2, transoms: [7.75], depth: 0.2}); arch(f, h, 0.2); }); for (let i = 1; i < n; i++) f.box(i * p - 0.25, i * p + 0.25, 5.4, 9.0, 0, 0.12, 'brick');
    f.run([[0, 9.0], [0.3, 9.0], [0.42, 9.12], [0.42, HE + 0.02], [0, HE + 0.02]], 0, f.len - 0.36, 'greyBrick');
  }

  // --- annex on the square (its other half is the neighbour's) ------------------------------------------------------------------------------------
  const AX = 29.62, AZ = -10.5, annex = new Front(b, [AX, AZ], [E, AZ]);
  {
    const f = annex, L = f.len, shop = seg(2.5, 2.5, 0.06, 3.35, 0.4), win = seg(6.1, 1.55, 0.95, 3.45, 0.28);
    f.wall(rect(0, L, 0, 5.1), [shop, win], 'brick'); f.glaze(shop, {lights: 4, transoms: [2.5, 0.32], depth: 0.2, bar: 0.09}); f.glaze(win, {frame: 'frame', lights: 2, transoms: [2.6], depth: 0.16, bar: 0.11}); f.box(win.t - 0.9, win.t + 0.9, 0.82, 0.95, 0, 0.13, 'white');
    [shop, win].forEach(h => arch(f, h)); for (const t of [0.35, 4.55, L - 0.3]) f.box(t - 0.28, t + 0.28, 0, 4.9, 0, 0.12, 'brick');
    f.corbelArches(0.63, 4.27, 4.42, 4.82, 0.52, 'brick', null, 0.1); f.corbelArches(4.83, L - 0.58, 4.42, 4.82, 0.52, 'brick', null, 0.1);
    stripes(f, 0.63, 4.27, [0.75, 1.35, 1.95, 2.65, 4.0], [shop]); stripes(f, 4.83, L - 0.58, [0.75, 1.35, 1.95, 2.65, 4.0], [win]); eaves(f, 0, L);
    const e = new Front(b, [AX, 0], [AX, AZ]); e.face([[0, 0], [-AZ, 0], [-AZ, 5.4], [0, 9.95]], [], 0, 'brick'); new Front(b, [E, 0], [AX, 0]).face(rect(0, AX - E, 0, 9.95), [], 0, 'brick');
    roof(b, [[AX, EAVE, AZ - 0.54], [E, EAVE, AZ - 0.54], [E, 10, 0], [AX, 10, 0]], 'slate');
  }

  // --- roofs ---------------------------------------------------------------------------------------------------------------------------------------
  for (const s of [-1, 1]) {
    const x0 = s > 0 ? W : NW, x1 = E - C1, q = (x: number, z: number, y = wingY(z)): P3 => [x, y, s * z], B = E - 0.35;
    const R = S - 0.3; roof(b, [q(x0, R), q(x1, R), q(x1, WING), q(x0, WING)], 'slate');
    for (const [l, r] of s > 0 ? [[x0, W + 4.6], [W + 15.8, x1]] : [[E - 28.3, x1]]) roof(b, [q(l, S + 0.54, EAVE), q(r, S + 0.54, EAVE), q(r, R), q(l, R)], 'slate'); roof(b, [q(x1, 17.9), q(B, 17.9), q(B, WING), q(x1, WING)], 'slate');
    roof(b, [q(x0, WING), q(B, WING), q(B, VALLEY), q(x0, VALLEY)], 'slate'); roof(b, [q(x0, WING - 0.12, WR + 0.02), q(B, WING - 0.12, WR + 0.02), q(B, WING, WR + 0.09), q(x0, WING, WR + 0.09)], 'red'); roof(b, [q(x0, WING + 0.12, WR + 0.02), q(B, WING + 0.12, WR + 0.02), q(B, WING, WR + 0.09), q(x0, WING, WR + 0.09)], 'red');
    // saddle roofs behind the theatre gable and the corner gable
    const c = s > 0 ? W + 10.2 : E - 33.9, z = S - 0.2;
    for (const k of [-1, 1]) roof(b, [q(c, z, 10.0), q(c, 15.4, 10.0), q(c + k * 5.0, 15.4, 5.35), q(c + k * 5.0, z, 5.35)], 'slate');
    for (const y of [z, 15.4]) roof(b, [q(c - 5, y, 5.35), q(c + 5, y, 5.35), q(c, y, 10.0)], 'brick'); roof(b, [q(c - 5, z, 5.35), q(c + 5, z, 5.35), q(c + 5, 15.4, 5.35), q(c - 5, 15.4, 5.35)], 'brick');
    const g = E - C1 / 2; for (const k of [-1, 1]) { roof(b, [q(g, z, 9.25), q(g, 15.8, 9.25), q(g + k * 1.8, 15.8, 7.55), q(g + k * 1.8, z, 7.55)], 'slate'); const far = g + k * (C1 / 2 - 0.05); roof(b, [q(g + k * 1.8, z, 7.55), q(far, z, 7.55), q(far, 17.2, 7.55), q(g + k * 1.8, 17.2, 7.55)], 'slate'); }
    // party walls towards the western half of the building
    const f = s > 0 ? new Front(b, [x0, VALLEY], [x0, S]) : new Front(b, [x0, -S], [x0, -VALLEY]), at = (z: number): P2 => [s > 0 ? z - VALLEY : S - z, wingY(z) - 0.03], line = [at(VALLEY), at(WING), at(S)]; f.face([[0, 0], [f.len, 0], ...(s > 0 ? line.reverse() : line)], [], 0, 'brick');
  }
  const RX = E - 0.35, mx = (z: number) => NW - (z + 8.5) / 17.08 * 8.99, V = 10.02;
  roof(b, [[mx(0), HR, 0], [RX, HR, 0], [RX, hallY(V), V], [W, hallY(V), V], [W, hallY(8.58), 8.58]], 'slate'); roof(b, [[mx(0), HR, 0], [RX, HR, 0], [RX, hallY(V), -V], [NW, hallY(V), -V], [NW, hallY(8.5), -8.5]], 'slate');
  { const f = new Front(b, [NW, -8.5], [W, 8.58]); f.face([[0, 0], [f.len, 0], [f.len, hallY(8.58) - 0.03], [f.len * 0.4977, HR - 0.03], [0, hallY(8.5) - 0.03]], [], 0, 'brick'); }
  for (const s of [-1, 1]) { const z = s > 0 ? 8.58 : 8.5, x = s > 0 ? W : NW, f = s > 0 ? new Front(b, [x, z], [x, VALLEY]) : new Front(b, [x, -VALLEY], [x, -z]); f.face([[0, 0], [f.len, 0], [f.len, hallY(s > 0 ? VALLEY : z) - 0.03], [0, hallY(s > 0 ? z : VALLEY) - 0.03]], [], 0, 'brick'); }
  // lattice of red tiles on the canal side
  {
    const n = Math.hypot(1, (HR - HE) / 9.75), pt = (x: number, z: number): P3 => [x, hallY(z) + 0.05 * n, z];
    const line = (x0: number, z0: number, x1: number, z1: number, w = 0.3) => { const l = Math.hypot(x1 - x0, z1 - z0), dx = -(z1 - z0) / l * w / 2, dz = (x1 - x0) / l * w / 2; roof(b, [pt(x0 + dx, z0 + dz), pt(x1 + dx, z1 + dz), pt(x1 - dx, z1 - dz), pt(x0 - dx, z0 - dz)], 'gold'); };
    const P = 6.05, m = 3.0;
    for (let i = 0; i < 6; i++) { const c = -14.6 + i * P; for (const [r, k] of [[2.45, 1.95], [1.2, 0.95]]) for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) line(c + (u === v ? u * r : 0), m + (u === v ? 0 : v * k), c + (u === v ? 0 : u * r), m + (u === v ? v * k : 0)); if (i < 5) line(c + 2.45, m, c + P - 2.45, m); line(c, m + 1.95, c, m + 3.3); if (i < 5) { line(c, m + 3.3, c + P / 2, m + 2.4); line(c + P / 2, m + 2.4, c + P, m + 3.3); } }
  }
  // glazed lanterns on the ridge
  const ridge = new Front(b, [0, 0], [1, 0]);
  for (const [a, c] of [[-17.2, -8.7], [0.8, 9.3]]) {
    ridge.prism(rect(a, c, HR - 0.45, HR + 0.5), -0.8, 0.8, 'glass'); ridge.prism(rect(a - 0.1, c + 0.1, HR + 0.5, HR + 0.62), -0.92, 0.92, 'greyBrick'); ridge.prism(rect(a - 0.08, c + 0.08, HR - 0.75, HR - 0.45), -0.88, 0.88, 'greyBrick');
    for (let i = 0; i <= 8; i++) { const t = a + (c - a) * i / 8; ridge.prism(rect(t - 0.05, t + 0.05, HR - 0.46, HR + 0.51), -0.86, 0.86, 'greyBrick'); }
  }
}
