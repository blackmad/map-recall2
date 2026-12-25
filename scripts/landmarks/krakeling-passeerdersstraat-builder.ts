import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {Front, outline, rect, roof, round, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';
import source from './krakeling-passeerdersstraat-footprints.json';

/**
 * FORMER TURNZAAL (gymnasium) of the Maatschappij voor Turngebouwen, Nieuwe Passeerdersstraat 1 / Marnixstraat 344-346 / Leidsekade 49-51
 * (BAG pand 0363100012174374, 1887; rijksmonument 518465; J. Ingenohl and K. Muller). Theatre De Krakeling 1978-2020, since rebuilt: the red
 * fascia and letters are gone and a low zinc-roofed gallery with arched windows stands behind an iron fence.
 *
 * Roofs and the walls no street sees: the 3DBAG LoD2.2 shell. Every street front is read from Gemeente Amsterdam panoramas (CC BY 4.0), laid
 * flat on its BAG edge with a metre grid: recording_2025-07-03_10-58-37_00241 (hall, gallery, pavilions), _00239 (Marnixstraat corner, north
 * face), recording_2025-07-03_10-31-52_00359 (corner bay), b_20241216_0911_Track04_Sphere_00032 (Marnixstraat),
 * b_20241217_0841_Track35_Sphere_00004 and _00006 (Leidsekade), recording_2025-07-03_10-58-37_00171 (Leidsekade corner, north face, whose
 * right half is a blank wall), TMX7316010203-002989_pano_0008_000050 (portal). Heights in a Wall are metres on that photo; `k` stretches
 * them to the 3DBAG eaves of the front.
 */
type Src = {facadeRing: number[][]; surfaces: Surface[]};
const src = source as unknown as Src, ring = src.facadeRing as P2[];
const DEEP = 0.2;

/** Edge 5 (Nieuwe Passeerdersstraat): t from the east end, d out of the wall. */
const S0 = ring[5], S1 = ring[6], SL = Math.hypot(S1[0] - S0[0], S1[1] - S0[1]), ST: P2 = [(S1[0] - S0[0]) / SL, (S1[1] - S0[1]) / SL], SN: P2 = [-ST[1], ST[0]];
const at = (t: number, d: number): P2 => [S0[0] + ST[0] * t + SN[0] * d, S0[1] + ST[1] * t + SN[1] * d];
const td = (x: number, z: number): P2 => { const p: P2 = [x - S0[0], z - S0[1]]; return [p[0] * ST[0] + p[1] * ST[1], p[0] * SN[0] + p[1] * SN[1]]; };
const HALL = -3.55, GALLERY = -1.25, EAST = 4.15, WEST = 34.75, AXIS = 19.5;

/** Shell faces the hand-built fronts replace. */
function replaced(s: Surface): boolean {
  const pts = s.rings[0], tds = pts.map(p => td(p[0], p[2])), ts = tds.map(p => p[0]), ds = tds.map(p => p[1]), ys = pts.map(p => p[1]);
  const [t0, t1, d0, d1, y1] = [Math.min(...ts), Math.max(...ts), Math.min(...ds), Math.max(...ds), Math.max(...ys)];
  if (s.type === 'RoofSurface') return y1 < 4.2 && d0 > -4 && t0 > 3;
  if (s.type !== 'WallSurface') return false;
  if (pts.every(p => Math.hypot(p[0] - ring[12][0], p[2] - ring[12][1]) < 0.4)) return true;
  if (d0 > -3.95 && d1 < 0.3 && t0 > 3.9 && t1 < 35) return true;
  if (Math.min(...ys) > 8 && d1 < -4.1 && d0 > -10.6 && t1 - t0 < 0.1 && (Math.abs(t0 + 1.2) < 0.12 || Math.abs(t0 - 38.8) < 0.12) && d1 - d0 > 5) return true;
  return [0, 2, 3, 5, 7, 8, 10].some(i => {
    const a = ring[i], e = ring[(i + 1) % ring.length], L = Math.hypot(e[0] - a[0], e[1] - a[1]), u: P2 = [(e[0] - a[0]) / L, (e[1] - a[1]) / L];
    const al = pts.map(p => (p[0] - a[0]) * u[0] + (p[2] - a[1]) * u[1]), off = pts.map(p => Math.abs(-(p[0] - a[0]) * u[1] + (p[2] - a[1]) * u[0]));
    const w = Math.max(...al) - Math.min(...al);
    return Math.max(...off) < 0.45 && Math.min(...al) > -0.5 && Math.max(...al) < L + 0.5 && w > (Math.max(...off) - Math.min(...off)) * 3 && w > 0.1;
  });
}

type Sash = {lights?: number; rows?: number[]; arch?: number; fan?: boolean; tudor?: boolean; quoins?: boolean; sill?: boolean};

/** One street front: a Front whose heights are read on its photo and stretched by `k`. */
class Wall {
  readonly f: Front;
  readonly holes: Hole[] = [];
  constructor(b: BuildingTools, a: P2, e: P2, readonly k: number) { this.f = new Front(b, a, e); }
  y(v: number) { return v * this.k; }
  hole(t: number, w: number, y0: number, y1: number, rise = 0): Hole { const h: Hole = {t, w, y0: this.y(y0), y1: this.y(y1), ...(rise ? {rise, seg: 8} : {})}; this.holes.push(h); return h; }
  /** White sash window; above it a blind brick arch with stone blocks (`arch`: its rise), a flat fan of stones, or a pointed Tudor arch. */
  sash(t: number, w: number, y0: number, y1: number, o: Sash = {}) {
    const f = this.f, h = this.hole(t, w, y0, y1), H = h.y1 - h.y0;
    f.glaze(h, {lights: o.lights ?? 2, transoms: (o.rows ?? [0.32, 0.66]).map(r => h.y0 + H * r), frame: 'frame', depth: DEEP, bar: 0.085});
    if (h.y0 > 0.5 && o.sill !== false) f.box(t - w / 2 - 0.12, t + w / 2 + 0.12, h.y0 - 0.1, h.y0, 0, 0.12, 'stone');
    if (o.arch) {
      const g: Hole = {t, w: w + 0.02, y0: h.y1, y1: h.y1 + o.arch, rise: o.arch, seg: 8};
      f.hood(g, 'pink', 0.24, 0.07); f.voussoirs(g, 'stone', 4, 0, 0.25, 0.13);
    }
    if (o.fan) for (const s of [-2, -1, 0, 1, 2]) { const x = t + s * w * 0.24, q = s * 0.07; f.slab([[x - 0.06, h.y1 + 0.06], [x + 0.06, h.y1 + 0.06], [x + 0.08 + q, h.y1 + 0.42 - Math.abs(s) * 0.05], [x - 0.08 + q, h.y1 + 0.42 - Math.abs(s) * 0.05]], 0, 0.06, 'stone'); }
    if (o.tudor) this.tudor(t, w / 2 + 0.28, h.y1 - 0.25, h.y1 + 0.62);
    if (o.quoins !== false) for (let y = h.y0 + 0.25, i = 0; y < h.y1 - 0.1; y += 0.5, i++) for (const s of [-1, 1]) { const q = i % 2 ? 0.2 : 0.32, x = t + s * (w / 2 + q / 2 + 0.01); f.box(x - q / 2, x + q / 2, y, y + 0.13, 0, 0.05, 'stone'); }
  }
  /** Low pointed arch from corbel to corbel: a brick band with a stone key and springers. Heights in model metres. */
  tudor(t: number, r: number, y0: number, y1: number) {
    const f = this.f, line = (g: number): P2[] => [[t - r - g, y0], [t - r - g, y0 + (y1 - y0) * 0.45 + g * 0.4], [t - r * 0.6, y0 + (y1 - y0) * 0.8 + g], [t, y1 + g], [t + r * 0.6, y0 + (y1 - y0) * 0.8 + g], [t + r + g, y0 + (y1 - y0) * 0.45 + g * 0.4], [t + r + g, y0]];
    f.slab([...line(0), ...line(0.22).reverse()].reverse(), 0, 0.16, 'pink');
    f.slab([[t - 0.12, y1 - 0.02], [t + 0.12, y1 - 0.02], [t + 0.16, y1 + 0.3], [t - 0.16, y1 + 0.3]], 0, 0.2, 'stone');
    for (const s of [-1, 1]) { const x = t + s * (r * 0.62), y = y0 + (y1 - y0) * 0.8; f.box(x - 0.09, x + 0.09, y + 0.0, y + 0.24, 0, 0.2, 'stone'); }
  }
  /** Round or segmental cellar window behind an iron grille. */
  cellar(t: number, w: number, y0: number, y1: number, grille = true, rise = w / 2) {
    const h = this.hole(t, w, y0, y1, rise), f = this.f; f.glaze(h, {lights: 2, transoms: [h.y1 - rise], frame: 'frame', depth: DEEP, bar: 0.07}); f.hood(h, 'pink', 0.24, 0.06);
    if (grille) { for (let i = 1; i < 6; i++) { const x = t - w / 2 + w * i / 6; f.box(x - 0.018, x + 0.018, h.y0, h.y1 - rise + 0.1, -0.08, -0.04, 'bronze'); } f.box(t - w / 2, t + w / 2, h.y1 - rise, h.y1 - rise + 0.04, -0.08, -0.03, 'bronze'); }
    f.box(t - w / 2 - 0.1, t + w / 2 + 0.1, h.y0 - 0.1, h.y0, 0, 0.1, 'stone');
  }
  /** Stone courses, broken at every opening. */
  courses(ys: number[], t0 = 0.02, t1 = this.f.len - 0.02, th = 0.11, out = 0.045, c: Col = 'stone') {
    for (const v of ys) {
      const y = this.y(v), cut = this.holes.filter(h => y > h.y0 - 0.15 && y < h.y1 + 0.12).map(h => [h.t - h.w / 2 - 0.01, h.t + h.w / 2 + 0.01]).sort((p, q) => p[0] - q[0]);
      let x = t0; for (const [p, q] of [...cut, [t1, t1]]) { const e = Math.min(p, t1); if (e - x > 0.08) this.f.box(x, e, y, y + th, 0, out, c); x = Math.max(x, q); }
    }
  }
  /** A moulded brick or stone string along the whole front. */
  string(v: number, c: Col, out = 0.12, th = 0.16, t0 = 0, t1 = this.f.len) { const y = this.y(v); this.f.run([[0, y - th], [out * 0.4, y - th], [out, y - th * 0.3], [out, y], [0, y + 0.03]], t0, t1, c); }
  /** White timber cornice on consoles. */
  cornice(v: number, t0: number, t1: number) { const y = this.y(v), f = this.f; f.run([[0, y - 0.26], [0.16, y - 0.26], [0.2, y - 0.1], [0.36, y - 0.04], [0.36, y + 0.04], [0, y + 0.08]], t0, t1, 'concrete'); f.dentils(t0 + 0.1, t1 - 0.1, y - 0.56, y - 0.26, 1.15, 0.17, 0.22, 'concrete'); }
  gutter(y: number, t0: number, t1: number) { this.f.dentils(t0, t1, y - 0.62, y - 0.4, 0.3, 0.5, 0.09, 'pink'); this.f.run([[0, y - 0.36], [0.2, y - 0.36], [0.34, y - 0.08], [0.34, y + 0.03], [0, y + 0.06]], t0, t1, 'concrete'); }
  /** Iron T of a floor beam. */
  anchor(t: number, v: number) { const y = this.y(v), f = this.f; f.box(t - 0.035, t + 0.035, y, y + 0.5, 0, 0.07, 'bronze'); f.box(t - 0.13, t + 0.13, y + 0.42, y + 0.49, 0, 0.07, 'bronze'); }
  fleur(t: number, v: number) { const y = this.y(v), f = this.f; f.slab([[t - 0.05, y], [t + 0.05, y], [t + 0.09, y + 0.32], [t, y + 0.5], [t - 0.09, y + 0.32]], 0, 0.08, 'bronze'); for (const s of [-1, 1]) { const r: P2[] = [[t + s * 0.05, y + 0.12], [t + s * 0.22, y + 0.2], [t + s * 0.2, y + 0.38], [t + s * 0.1, y + 0.28]]; f.slab(s > 0 ? r : r.reverse(), 0, 0.08, 'bronze'); } }
  /**
   * The narrow dormer gable the wings carry over one axis: four white round-headed panels on corbels, a small window, a pointed top with
   * stone shoulders and a finial. It stands `out` proud from `y0`; `eave` is the shell's eaves, where its saddle roof runs back.
   */
  gable(b: BuildingTools, t: number, hw: number, y0: number, eave: number, apex: number) {
    const f = this.f, o = 0.2, sh = eave + 0.62, x = hw - 0.42, top = this.y(apex), inner: P2[] = [[t + hw, y0 + 0.3], [t + hw, eave + 0.12], [t + x, eave + 0.12], [t + x, sh], [t, top], [t - x, sh], [t - x, eave + 0.12], [t - hw, eave + 0.12], [t - hw, y0 + 0.3]];
    const panels = [-1.5, -0.5, 0.5, 1.5].map(i => round(t + i * hw * 0.46, 0.54, y0 + 0.42, y0 + 1.2)).map(h => ({...h, seg: 6})), w: Hole = {t, w: 0.52, y0: eave + 0.12, y1: eave + 0.78};
    f.wall(inner, [...panels, w], 'brick', o, 0.1);
    f.rim(inner, -0.35, o, 'brick'); backFace(b, f, inner, -0.35);
    for (const p of panels) f.face(outline(p), [], o - 0.1, 'concrete');
    f.glaze(w, {lights: 2, transoms: [], frame: 'frame', depth: 0.1, bar: 0.06}, o); f.hood({t, w: 0.54, y0: w.y1, y1: w.y1 + 0.27, rise: 0.27, seg: 6}, 'pink', 0.16, 0.06, 0, o);
    for (let i = 0; i <= 4; i++) f.box(t + (i - 2) * hw * 0.46 - 0.09, t + (i - 2) * hw * 0.46 + 0.09, y0, y0 + 0.42, 0, o + 0.05, 'pink');
    f.box(t - hw - 0.04, t + hw + 0.04, y0 + 0.3, y0 + 0.4, o, o + 0.08, 'stone');
    for (const s of [-1, 1]) {
      const r: P2[] = [[t, top], [t + s * (x + 0.1), sh - 0.05], [t + s * (x + 0.1), sh + 0.13], [t, top + 0.2]]; f.prism(s > 0 ? r : [...r].reverse(), -0.4, o + 0.1, 'stone');
      f.prism(rect(t + s * (hw - 0.21) - 0.27, t + s * (hw - 0.21) + 0.27, eave + 0.1, eave + 0.24), -0.4, o + 0.08, 'slate');
      f.prism([[t + s * x - 0.1, sh], [t + s * x + 0.1, sh], [t + s * x, sh + 0.45]], -0.1, o + 0.06, 'stone');
      const p = f.at(t, -0.3), q = f.at(t, -3), u = f.at(t + s * x, -3), v = f.at(t + s * x, -0.3); roof(b, [[p[0], top, p[1]], [q[0], top, q[1]], [u[0], sh, u[1]], [v[0], sh, v[1]]], 'slate');
      f.quad(...(s > 0 ? [[t + x, eave - 0.3, -0.3], [t + x, eave - 0.3, -2.2], [t + x, sh, -2.2], [t + x, sh, -0.3]] : [[t - x, eave - 0.3, -2.2], [t - x, eave - 0.3, -0.3], [t - x, sh, -0.3], [t - x, sh, -2.2]]) as [[number, number, number], [number, number, number], [number, number, number], [number, number, number]], 'brick');
    }
    f.prism([[t - 0.12, top + 0.1], [t + 0.12, top + 0.1], [t + 0.2, top + 0.5], [t, top + 0.75], [t - 0.2, top + 0.5]], -0.15, o, 'stone');
  }
  close(ringTop: P2[]) { this.f.wall([[0, 0], [this.f.len, 0], ...ringTop], this.holes, 'brick', 0, DEEP); }
}

/** Top edge of a stepped gable, right to left; `steps` are [half width, top] from the outside in. */
const stairs = (c: number, steps: P2[], base: number): P2[] => {
  const r: P2[] = []; steps.forEach(([w, y], i) => r.push([c + w, i ? steps[i - 1][1] : base], [c + w, y]));
  return [...r, ...r.map(([x, y]) => [2 * c - x, y] as P2).reverse()];
};
/** The back of a free-standing wall sheet, `ring` counter-clockwise as seen from the street. */
function backFace(b: BuildingTools, f: Front, ring: P2[], o: number) { new Front(b, f.at(f.len, o), f.at(0, o)).face(ring.map(([x, y]) => [f.len - x, y] as P2).reverse(), [], 0, 'brick'); }
/** Pantile caps on the treads and the back of a stepped gable standing free above `base`. */
function treads(b: BuildingTools, f: Front, c: number, steps: P2[], base: number, th = 0.4) {
  const foot = base - 0.5, r = stairs(c, steps, foot); f.rim(r, -th, 0, 'brick', false, (p, q) => Math.abs(p[1] - foot) < 1e-6 && Math.abs(q[1] - foot) < 1e-6);
  backFace(b, f, r, -th);
  steps.forEach(([w, y], i) => { const n = steps[i + 1]?.[0] ?? 0, spans = n ? [[c - w - 0.06, c - n], [c + n, c + w + 0.06]] : [[c - w - 0.06, c + w + 0.06]]; for (const [p, q] of spans) f.prism([[p, y - 0.02], [q, y - 0.02], [q, y + 0.2], [p, y + 0.2]], -th - 0.08, 0.12, 'slate'); });
}

/** Roof window with a steep white hood, its face at depth `o` of a front: `peak` pointed gable (hall) or hollow pyramid (wings). */
function dormer(b: BuildingTools, f: Front, t: number, o: number, y: number, w: number, h: number, back: number, peak: number, hood: Col, glazed = true) {
  const side = (s: number) => { const p = f.at(t + s * w / 2, o), q = f.at(t + s * w / 2, o - back); const g = s < 0 ? new Front(b, q, p) : new Front(b, p, q); g.face(rect(0, g.len, y, y + h), [], 0, 'concrete'); };
  side(-1); side(1);
  const win: Hole = {t, w: w - 0.24, y0: y + 0.16, y1: y + h - 0.1};
  if (!glazed) { f.face(rect(t - w / 2, t + w / 2, y, y + h), [], o, 'concrete'); for (let i = 0; i < 4; i++) f.box(t - w * 0.3, t + w * 0.3, y + h - 0.5 + i * 0.1, y + h - 0.46 + i * 0.1, o, o + 0.04, 'bronze'); }
  else { f.wall(rect(t - w / 2, t + w / 2, y, y + h), [win], 'concrete', o, 0.08); f.glaze(win, {lights: 2, transoms: [(win.y0 + win.y1) / 2], depth: 0.08, bar: 0.05, frame: 'frame'}, o); }
  const e = 0.16, P = (x: number, yy: number, oo: number): [number, number, number] => { const [X, Z] = f.at(x, oo); return [X, yy, Z]; };
  const c = [P(t - w / 2 - e, y + h, o + e), P(t + w / 2 + e, y + h, o + e), P(t + w / 2 + e, y + h, o - back), P(t - w / 2 - e, y + h, o - back)], ty = y + h + peak;
  if (peak > w * 0.9) { const m = P(t, ty, o - back / 2); c.forEach((p, i) => roof(b, [p, c[(i + 1) % 4], m], hood)); }
  else { const m0 = P(t, ty, o + e), m1 = P(t, ty, o - back); roof(b, [c[0], m0, m1, c[3]], hood); roof(b, [c[1], m0, m1, c[2]], hood); f.face([[t - w / 2 - e, y + h], [t + w / 2 + e, y + h], [t, ty]], [], o + e - 0.02, 'concrete'); }
  f.quad([t - w / 2 - e, y + h, o - back], [t + w / 2 + e, y + h, o - back], [t + w / 2 + e, y + h, o + e], [t - w / 2 - e, y + h, o + e], 'concrete');
}
/** Free-standing brick chimney. */
function stack(f: Front, t: number, o: number, w: number, y0: number, y1: number) { f.prism(rect(t - w / 2, t + w / 2, y0, y1), o - w, o, 'brick'); f.prism(rect(t - w / 2 - 0.07, t + w / 2 + 0.07, y1 - 0.02, y1 + 0.16), o - w - 0.07, o + 0.07, 'stone'); }

export function buildKrakelingPasseerdersstraat(_w: number, _d: number, b: BuildingTools) {
  addShell(b, src as never, {wall: 'brick', roof: 'slate', skip: replaced});
  hall(b); gallery(b); pavilion(b, 'east'); pavilion(b, 'west');
  cornerNorth(b); cornerBay(b); marnix(b); kadeNorth(b); kadeGable(b); kade(b);
}

// --- Nieuwe Passeerdersstraat -----------------------------------------------------------------------------------------------------------------

function hall(b: BuildingTools) {
  const w = new Wall(b, at(EAST, HALL), at(WEST, HALL), 1), f = w.f, x = (t: number) => t - EAST, c = x(AXIS), EAVE = 7.8;
  const steps: P2[] = [[4.3, 8.5], [3.45, 9.9], [2.6, 11.05], [1.75, 12.3], [0.8, 13.0]];
  const bays = [6.1, 9.95, 13.8, 17.55, 21.4, 25.2, 29.1, 32.95];
  for (const t of bays) {
    const inGable = Math.abs(t - AXIS) < 3, h = w.hole(x(t), 2.15, 3.35, 6.42), tr = 5.35, lw = h.w / 3;
    f.glaze(h, {lights: 3, transoms: [tr], frame: 'frame', depth: DEEP, bar: 0.12});
    f.face(rect(h.t - h.w / 2 + 0.1, h.t + h.w / 2 - 0.1, 4.28, 4.33), [], -DEEP + 0.075, 'frame');
    // leaded lattice in the top lights, one glazing bar in the lower ones
    for (let i = 0; i < 3; i++) {
      const l = h.t - h.w / 2 + lw * i + 0.08, r = l + lw - 0.16, y0 = tr + 0.05, y1 = 6.3, m = (l + r) / 2, my = (y0 + y1) / 2, q = 0.022;
      for (const [p, s] of [[[l, my], [m, y0]], [[l, y1], [r, y0]], [[m, y1], [r, my]], [[r, my], [m, y0]], [[r, y1], [l, y0]], [[m, y1], [l, my]]] as [P2, P2][]) f.face(p[0] < s[0] ? [[p[0], p[1] - q], [s[0], s[1] - q], [s[0], s[1] + q], [p[0], p[1] + q]] : [[s[0], s[1] - q], [p[0], p[1] - q], [p[0], p[1] + q], [s[0], s[1] + q]], [], -DEEP + 0.07, 'frame');
      f.face(rect(m - 0.02, m + 0.02, 3.45, tr), [], -DEEP + 0.07, 'frame');
      if (!inGable) { const g = round(h.t + (i - 1) * lw, lw * 0.8, 6.55, 6.95); f.hood({...g, seg: 6}, 'pink', 0.13, 0.07); }
    }
    f.box(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, 3.22, 3.35, 0, 0.14, 'stone');
    if (inGable) {
      // blind segmental arch, and the great relieving arch with its stone blocks round an iron anchor
      const g: Hole = {t: h.t, w: 2.3, y0: 6.42, y1: 7.25, rise: 0.83, seg: 8}; f.hood(g, 'pink', 0.26, 0.09);
      const G = round(h.t, 3.1, 6.6, 8.95); f.hood({...G, seg: 12}, 'pink', 0.3, 0.05); f.voussoirs(G, 'stone', 6, 0, 0.32, 0.11);
      w.fleur(h.t, 7.75); for (const s of [-1, 1]) f.slab(s > 0 ? [[h.t + 0.08, 8.1], [h.t + 0.42, 7.95], [h.t + 0.38, 8.35], [h.t + 0.2, 8.4]] : [[h.t - 0.2, 8.4], [h.t - 0.38, 8.35], [h.t - 0.42, 7.95], [h.t - 0.08, 8.1]], 0, 0.08, 'bronze');
    }
  }
  // gable: window of three lights under an arch, a name stone, iron anchors, courses
  const g = w.hole(c, 1.45, 9.5, 10.6); f.glaze(g, {lights: 3, transoms: [], frame: 'frame', depth: DEEP, bar: 0.1}); f.box(c - 0.85, c + 0.85, 9.38, 9.5, 0, 0.14, 'stone');
  const ga: Hole = {t: c, w: 1.7, y0: 10.75, y1: 11.45, rise: 0.7, seg: 8}; f.hood(ga, 'pink', 0.2, 0.06); f.voussoirs(ga, 'stone', 4, 0, 0.22, 0.12);
  f.box(c - 0.6, c + 0.6, 8.25, 8.72, 0, 0.07, 'stone');
  for (const [d, y] of [[3.05, 8.9], [2.2, 10.0], [1.3, 11.2]]) for (const s of [-1, 1]) w.anchor(c + s * d, y);
  w.courses([6.46], c - 4.2, c + 4.2); w.courses([9.42], c - 3.4, c + 3.4); w.courses([10.62], c - 2.5, c + 2.5); w.courses([11.85], c - 1.7, c + 1.7);
  w.courses([5.3], 0, c - 4.4); w.courses([5.3], c + 4.4, f.len); w.courses([5.3], c - 4.2, c + 4.2);
  w.close([[f.len, EAVE], [c + 4.3, EAVE], ...stairs(c, steps, EAVE).slice(1, -1), [c - 4.3, EAVE], [0, EAVE]]);
  treads(b, f, c, steps, EAVE);
  // chimney pinnacle: scrolled shoulders, a neck and a tall square shaft
  f.box(c - 0.24, c + 0.24, 11.75, 12.5, 0, 0.24, 'pink');
  f.prism([[c - 0.85, 13.1], [c + 0.85, 13.1], [c + 0.85, 13.5], [c + 0.72, 13.75], [c + 0.5, 13.8], [c + 0.42, 14.15], [c - 0.42, 14.15], [c - 0.5, 13.8], [c - 0.72, 13.75], [c - 0.85, 13.5]], -0.42, 0.06, 'brick');
  f.prism(rect(c - 0.42, c + 0.42, 14.1, 14.28), -0.5, 0.12, 'stone'); f.prism(rect(c - 0.28, c + 0.28, 14.25, 15.6), -0.46, 0.08, 'brick'); f.prism(rect(c - 0.34, c + 0.34, 15.55, 15.72), -0.52, 0.14, 'stone');
  // buttresses: gabled tops with a little tiled roof between the outer bays, low tiled caps at the gable
  for (const t of [7.85, 11.7, 27.3, 31.2]) { const p = x(t); f.box(p - 0.4, p + 0.4, 0, 8.05, 0, 0.42, 'brick'); f.prism([[p - 0.4, 8.0], [p + 0.4, 8.0], [p + 0.4, 8.2], [p, 8.8], [p - 0.4, 8.2]], -0.9, 0.42, 'brick'); for (const s of [-1, 1]) { const r: P2[] = [[p, 8.8], [p + s * 0.5, 8.1], [p + s * 0.5, 8.22], [p, 8.94]]; f.prism(s > 0 ? [r[1], r[2], r[3], r[0]] : [r[0], r[3], r[2], r[1]], -0.95, 0.5, 'slate'); } f.box(p - 0.44, p + 0.44, 5.3, 5.42, 0, 0.47, 'stone'); }
  for (const t of [AXIS - 3.9, AXIS, AXIS + 3.9]) { const p = x(t); f.box(p - 0.34, p + 0.34, 0, 6.75, 0, 0.4, 'brick'); f.run([[0, 6.7], [0.5, 6.7], [0.5, 6.8], [0, 7.4]], p - 0.42, p + 0.42, 'slate'); f.box(p - 0.38, p + 0.38, 5.3, 5.42, 0, 0.45, 'stone'); }
  w.gutter(EAVE, 0, c - 4.32); w.gutter(EAVE, c + 4.32, f.len);
  for (const t of [AXIS - 4.55, AXIS + 4.55, 4.4, 34.5]) f.box(x(t) - 0.05, x(t) + 0.05, 3, EAVE - 0.3, 0.05, 0.16, 'bronze');
  for (const [t, o] of [[7.6, 1.8], [11.2, 0.7], [14.0, 1.2], [25.0, 1.2], [27.8, 0.7], [31.4, 1.8]]) dormer(b, f, x(t), -o, EAVE + o * 0.66 - 0.2, 0.72, 0.75, 1.5, 0.6, 'concrete');
}

/** The low gallery of after 2020 under a standing-seam zinc roof, and the iron fence before it. */
function gallery(b: BuildingTools) {
  const T0 = 5.3, T1 = 33.6, TOP = 2.12, w = new Wall(b, at(T0, GALLERY), at(T1, GALLERY), 1), f = w.f, n = 16, p = (f.len - 1.0) / n, D = GALLERY - HALL;
  for (let i = 0; i < n; i++) { const h = w.hole(0.5 + (i + 0.5) * p, 1.12, 0.55, 1.72, 0.3); f.glaze(h, {lights: 3, transoms: [1.0, 1.4], frame: 'dark', depth: DEEP, bar: 0.05}); f.hood(h, 'pink', 0.18, 0.05); f.box(h.t - 0.62, h.t + 0.62, 0.46, 0.55, 0, 0.08, 'stone'); }
  for (let i = 0; i <= n; i += 2) { const t = 0.5 + i * p; f.box(t - 0.16, t + 0.16, 0, TOP, 0, 0.16, 'brick'); }
  f.box(0, f.len, 0, 0.3, 0, 0.07, 'stone'); w.close([[f.len, TOP], [0, TOP]]);
  for (const s of [0, 1]) { const g = s ? new Front(b, at(T1, GALLERY), at(T1, HALL)) : new Front(b, at(T0, HALL), at(T0, GALLERY)); g.face(rect(0, g.len, 0, TOP - 0.03), [], 0, 'brick'); }
  const e = 0.3, y0 = TOP + 0.08, y1 = 3.18, P = (t: number, o: number, y: number): [number, number, number] => { const [X, Z] = f.at(t, o); return [X, y, Z]; }, L = f.len;
  roof(b, [P(-e, e, y0), P(L + e, e, y0), P(L - 1, -D, y1), P(1, -D, y1)], 'greyBrick'); roof(b, [P(-e, e, y0), P(1, -D, y1), P(-e, -D, y0)], 'greyBrick'); roof(b, [P(L + e, e, y0), P(L + e, -D, y0), P(L - 1, -D, y1)], 'greyBrick');
  f.prism(rect(-e, L + e, TOP - 0.06, y0), -D, e, 'concrete');
  for (let i = 0; i < 40; i++) { const t = 0.4 + i * (L - 0.8) / 39, tt = Math.min(L - 1, Math.max(1, t)), a = P(t - 0.02, e, y0 + 0.05), c = P(t + 0.02, e, y0 + 0.05), q = P(tt + 0.02, -D, y1 + 0.05), r = P(tt - 0.02, -D, y1 + 0.05); roof(b, [a, c, q, r], 'bronze'); }
  // fence on its stone kerb
  const g = new Front(b, at(EAST + 0.15, 0), at(WEST - 0.15, 0)), R = (t0: number, t1: number, y0: number, y1: number, d: number) => { g.box(t0, t1, y0, y1, 0.001, d, 'bronze'); g.quad([t1, y0, 0], [t0, y0, 0], [t0, y1, 0], [t1, y1, 0], 'bronze'); };
  g.prism(rect(0, g.len, 0, 0.16), -0.16, 0.16, 'stone');
  for (const y of [0.32, 1.05, 1.62]) R(0, g.len, y, y + 0.04, 0.035);
  const m = 12; for (let i = 0; i <= m; i++) { const t = 0.05 + i * (g.len - 0.1) / m; g.prism(rect(t - 0.06, t + 0.06, 0.1, 1.95), -0.05, 0.08, 'bronze'); g.prism([[t - 0.1, 1.9], [t + 0.1, 1.9], [t, 2.16]], -0.08, 0.11, 'bronze'); }
  const k = Math.round(g.len / 0.27); for (let i = 1; i < k; i++) { const t = i * g.len / k; g.quad([t - 0.013, 0.16, 0.018], [t + 0.013, 0.16, 0.018], [t + 0.013, 1.78, 0.018], [t - 0.013, 1.78, 0.018], 'bronze'); g.quad([t + 0.013, 0.16, 0.014], [t - 0.013, 0.16, 0.014], [t - 0.013, 1.78, 0.014], [t + 0.013, 1.78, 0.014], 'bronze'); }
}

/** The entrance blocks at either end of the hall: a red double door in a stone portal under a bell-shaped slate hood. */
function pavilion(b: BuildingTools, side: 'east' | 'west') {
  const east = side === 'east', t0 = east ? 0.0 : WEST, t1 = east ? EAST : 39.1, w = new Wall(b, at(t0, 0), at(t1, 0), 1), f = w.f, c = (east ? 2.55 : 36.3) - t0, EAVE = 7.9;
  const d = w.hole(c, 1.3, 0.2, 2.75, 0.65);
  f.face(outline(d), [], -DEEP, 'red'); f.face(rect(c - 0.02, c + 0.02, 0.2, 2.72), [], -DEEP + 0.05, 'dark');
  for (const s of [-1, 1]) for (const [p, q] of [[0.35, 1.0], [1.15, 1.95]]) f.box(c + s * 0.32 - 0.2, c + s * 0.32 + 0.2, p, q, -DEEP, -DEEP + 0.06, 'red');
  f.box(c - 0.75, c + 0.75, 0, 0.16, -DEEP, 0.45, 'stone');
  f.surround(d, 'stone', 0.2, 0.1); f.keystone(d, 'stone', 0.26, 0, 0.42, 0.18);
  for (const s of [-1, 1]) { const p = c + s * 1.12; f.box(p - 0.2, p + 0.2, 0, 3.05, 0, 0.26, 'pink'); for (const y of [0, 0.75, 1.5, 2.25, 2.82]) f.box(p - 0.24, p + 0.24, y, y + 0.24, 0, 0.32, 'stone'); }
  f.box(c - 1.4, c + 1.4, 3.05, 3.4, 0, 0.36, 'stone'); f.run([[0, 3.4], [0.5, 3.4], [0.62, 3.52], [0.62, 3.6], [0, 3.6]], c - 1.6, c + 1.6, 'stone');
  // hood: two slopes, flaring at the foot
  const P = (t: number, o: number, y: number): [number, number, number] => { const [X, Z] = f.at(t, o); return [X, y, Z]; };
  const lay = [[1.72, 0.74, 3.6], [1.35, 0.46, 3.86], [1.05, 0.08, 4.42]]; for (let i = 0; i < 2; i++) { const [a, o, y] = lay[i], [q, r, z] = lay[i + 1]; roof(b, [P(c - a, o, y), P(c + a, o, y), P(c + q, r, z), P(c - q, r, z)], 'greyBrick'); for (const s of [-1, 1]) roof(b, [P(c + s * a, o, y), P(c + s * a, 0, y), P(c + s * q, 0, z), P(c + s * q, r, z)], 'greyBrick'); }
  f.box(c - 1.05, c + 1.05, 4.36, 4.44, 0, 0.1, 'greyBrick'); f.quad(...[[c - 1.72, 3.6, 0], [c + 1.72, 3.6, 0], [c + 1.72, 3.6, 0.74], [c - 1.72, 3.6, 0.74]] as [[number, number, number], [number, number, number], [number, number, number], [number, number, number]], 'stone');
  for (const s of [-1, 1]) f.box(c + s * 1.02 - 0.03, c + s * 1.02 + 0.03, 4.4, 4.85, 0.04, 0.1, 'bronze');
  w.sash(c, 0.95, 4.5, 6.6, {rows: [0.33, 0.66], quoins: false});
  w.courses([1.0, 2.0, 5.3, 6.75], 0.02, c - 1.45, 0.11); w.courses([1.0, 2.0, 5.3, 6.75], c + 1.45, f.len - 0.02, 0.11); w.courses([5.3, 6.75], c - 1.45, c + 1.45);
  const q = east ? f.len : 0, sg = east ? -1 : 1; for (let y = 0.2, i = 0; y < 7.2; y += 0.42, i++) { const g = i % 2 ? 0.24 : 0.42; f.box(Math.min(q, q + sg * g), Math.max(q, q + sg * g), y, y + 0.16, 0, 0.055, 'stone'); }
  w.gutter(EAVE, 0, f.len); w.close([[f.len, EAVE], [0, EAVE]]);
  // the side toward the hall
  const r = east ? new Wall(b, at(EAST, 0), at(EAST, HALL), 1) : new Wall(b, at(WEST, HALL), at(WEST, 0), 1), L = r.f.len, u = (v: number) => (east ? v : L - v);
  r.sash(u(1.9), 0.9, 4.1, 6.1, {rows: [0.33, 0.66], quoins: false}); r.sash(u(1.05), 0.85, 0.75, 2.0, {rows: [0.5], quoins: false});
  r.courses([2.6, 5.3, 6.75]); r.gutter(EAVE, 0, L); r.close([[L, EAVE], [0, EAVE]]);
  dormer(b, r.f, u(2.0), -0.85, 8.35, 1.0, 1.05, 1.6, 1.15, 'concrete');
  // the wing's flank rising behind the pavilion, with one window
  const s = src.surfaces.find(x => x.type === 'WallSurface' && replaced(x) && Math.min(...x.rings[0].map(p => p[1])) > 8 && x.rings[0].every(p => Math.abs(td(p[0], p[2])[0] - (east ? -1.2 : 38.8)) < 0.15));
  if (!s) throw Error('krakeling: wing flank not found');
  // its own corner points, so it closes against the shell round it
  const pts = s.rings[0].map(p => ({p: [p[0], p[2]] as P2, d: td(p[0], p[2])[1], y: p[1]})), hi = Math.max(...pts.map(p => p.d)), lo = Math.min(...pts.map(p => p.d));
  const far = pts.find(p => p.d === lo)!.p, near = pts.find(p => p.d === hi)!.p, v = east ? new Front(b, near, far) : new Front(b, far, near), poly = pts.map(p => [Math.abs(p.d - (east ? hi : lo)) < 0.01 ? 0 : v.len, p.y] as P2);
  let ar = 0; poly.forEach((p, i) => { const n = poly[(i + 1) % poly.length]; ar += p[0] * n[1] - n[0] * p[1]; });
  const wd: Hole = east ? {t: hi + 7.3, w: 0.8, y0: 10.0, y1: 11.6} : {t: -6.6 - lo, w: 0.75, y0: 10.75, y1: 12.1};
  v.wall(ar > 0 ? poly : poly.reverse(), [wd], 'brick', 0, DEEP); v.glaze(wd, {lights: 2, transoms: [(wd.y0 + wd.y1) / 2], frame: 'frame', depth: DEEP, bar: 0.07}); v.box(wd.t - 0.5, wd.t + 0.5, wd.y0 - 0.1, wd.y0, 0, 0.1, 'stone');
}

// --- Marnixstraat -----------------------------------------------------------------------------------------------------------------------------

/** North face of the corner block. */
function cornerNorth(b: BuildingTools) {
  const w = new Wall(b, ring[3], ring[4], 1.045), f = w.f, TOP = 13.65;
  f.box(0, f.len, 0, 0.55, 0, 0.08, 'stone');
  w.cellar(4.05, 1.05, 0.65, 1.75);
  w.sash(3.3, 0.76, 2.85, 4.75, {quoins: false}); w.sash(4.55, 0.76, 2.85, 4.75, {quoins: false});
  w.sash(3.5, 1.12, 5.98, 8.05, {arch: 0.5}); w.sash(3.42, 1.15, 9.4, 11.6, {});
  w.string(2.72, 'pink', 0.1); w.string(5.85, 'pink', 0.12); w.cornice(5.1, 0.05, f.len - 0.4);
  w.courses([8.12, 11.72], 0.02, 1.75); w.courses([8.12, 11.72], 4.95, f.len - 0.02); w.courses([6.9, 10.4], 2.2, 4.8);
  for (const t of [0.7, 6.3]) { w.anchor(t, 8.35); w.anchor(t, 11.85); }
  for (let y = 0.8, i = 0; y < 13; y += 0.45, i++) if (Math.abs(y - 5.3) > 0.5) { const g = i % 2 ? 0.22 : 0.4; f.box(f.len - g, f.len, y, y + 0.15, 0, 0.055, 'stone'); }
  // stone figure on a console
  f.prism([[6.1, 2.6], [6.7, 2.6], [6.8, 2.85], [6.0, 2.85]], -0.02, 0.36, 'stone'); f.prism([[6.2, 2.85], [6.6, 2.85], [6.68, 3.7], [6.5, 3.85], [6.3, 3.85], [6.12, 3.7]], 0, 0.28, 'sandstone'); f.prism([[6.3, 3.84], [6.5, 3.84], [6.54, 4.0], [6.4, 4.16], [6.26, 4.0]], 0.04, 0.26, 'sandstone');
  w.gutter(TOP, 0, 1.72); w.gutter(TOP, 4.98, f.len); w.close([[f.len, TOP], [0, TOP]]);
  w.gable(b, 3.35, 1.6, 12.15, TOP, 14.9);
  f.box(0.25, 1.1, 4.35, 4.6, 0, 0.05, 'blue');
}

/** The narrow end on the Marnixstraat under its stepped gable. */
function cornerBay(b: BuildingTools) {
  const w = new Wall(b, ring[2], ring[3], 1.045), f = w.f, c = f.len / 2, BASE = 13.55, steps: P2[] = [[2.1, 13.8], [1.65, 14.85], [1.1, 15.85], [0.55, 17.5]];
  f.box(0, f.len, 0, 0.55, 0, 0.08, 'stone');
  w.cellar(1.95, 0.85, 0.65, 1.75);
  w.sash(1.95, 1.0, 2.95, 4.85, {arch: 0.28});
  for (const t of [1.25, 2.75]) w.sash(t, 0.85, 6.3, 8.3, {arch: 0.42, quoins: false});
  const h = w.hole(c, 2.2, 9.9, 11.95); f.glaze(h, {lights: 3, transoms: [w.y(11.3)], frame: 'frame', depth: DEEP, bar: 0.11}); f.box(c - 1.25, c + 1.25, h.y0 - 0.12, h.y0, 0, 0.14, 'stone');
  for (const s of [-1, 0, 1]) { const g: Hole = {t: c + s * 0.74, w: 0.62, y0: h.y1 + 0.08, y1: h.y1 + 0.39, rise: 0.31, seg: 6}; f.hood(g, 'pink', 0.16, 0.08); f.keystone(g, 'stone', 0.16, 0, 0.2, 0.12); }
  w.sash(c, 0.72, 13.6, 14.55, {rows: [0.5], arch: 0.3, quoins: false});
  w.string(2.72, 'pink', 0.1); w.string(5.9, 'stone', 0.2, 0.3); w.string(5.35, 'pink', 0.1);
  w.courses([7.0, 7.8, 8.7, 9.4, 10.5, 11.5, 12.5, 13.3]); w.courses([14.3], c - 1.55, c + 1.55); w.courses([15.2], c - 1.0, c + 1.0);
  for (const t of [0.35, f.len - 0.35]) { w.anchor(t, 8.9); w.anchor(t, 12.7); }
  w.anchor(c, 15.8);
  w.close([[f.len, BASE], ...stairs(c, steps, BASE).slice(1, -1), [0, BASE]]); treads(b, f, c, steps, BASE);
}

/** The long front of Marnixstraat 344-346: five axes, 1887 in iron between them. */
function marnix(b: BuildingTools) {
  const w = new Wall(b, ring[0], ring[1], 1.088), f = w.f, TOP = 13.75, axes = [1.75, 4.15, 6.55, 8.95, 11.3];
  // two arched house doors, then four cellar windows
  for (const [t, c] of [[0.78, 'dark'], [2.02, 'ochre']] as [number, Col][]) { const h = w.hole(t, 0.9, 0.05, 1.85, 0.45); f.face(outline(h), [], -DEEP, 'dark'); if (c === 'ochre') for (const s of [-1, 1]) for (const [p, q] of [[0.14, 0.72], [0.8, 1.42]]) f.box(t + s * 0.215 - 0.18, t + s * 0.215 + 0.18, p, q, -DEEP, -DEEP + 0.07, 'ochre'); f.hood(h, 'pink', 0.2, 0.07); f.box(t - 0.5, t + 0.5, 0, 0.05, 0, 0.3, 'stone'); }
  for (const t of [4.2, 6.6, 9.0, 11.35]) w.cellar(t, 1.2, 0.35, 1.45, true, 0.5);
  for (const t of [0.72, 1.97]) w.sash(t, 0.85, 2.95, 4.4, {quoins: false}); for (const t of [4.2, 6.6, 9.0]) w.sash(t, 1.2, 2.62, 4.42, {quoins: false}); for (const t of [11.1, 12.35]) w.sash(t, 0.82, 2.62, 4.42, {quoins: false});
  w.string(2.42, 'pink', 0.12); w.cornice(4.86, 0.02, f.len - 0.05); w.string(5.55, 'pink', 0.14, 0.18);
  for (const t of axes) { w.sash(t, 1.2, 5.68, 7.72, {arch: 0.42}); w.sash(t, 1.22, 8.88, 11.15, t === 6.55 ? {} : {arch: 0.45}); for (const s of [-1, 0, 1]) f.slab([[t + s * 0.42 - 0.07, w.y(5.12)], [t + s * 0.42 + 0.07, w.y(5.12)], [t + s * 0.46 + 0.09, w.y(5.32)], [t + s * 0.46 - 0.09, w.y(5.32)]], 0, 0.06, 'stone'); }
  w.string(8.68, 'bronze', 0.16, 0.14, 0, 5.05); w.string(8.68, 'bronze', 0.16, 0.14, 8.05, f.len);
  w.courses([3.5, 6.35, 7.1, 7.85, 9.6, 10.4, 11.15]);
  // date anchors: 1 8 8 7 with an ornament at either end
  const D: Record<string, P2[][]> = {'1': [[[0.5, 0], [0.5, 1]], [[0.3, 0.8], [0.5, 1]]], '8': [[[0.2, 0.5], [0.8, 0.5], [0.8, 1], [0.2, 1], [0.2, 0], [0.8, 0], [0.8, 0.5]]], '7': [[[0.15, 1], [0.85, 1], [0.4, 0]]]};
  [...'1887'].forEach((ch, i) => { const x0 = 2.95 + i * 2.4 - 0.18, y0 = w.y(8.02); for (const l of D[ch]) for (let j = 1; j < l.length; j++) { const p: P2 = [x0 + l[j - 1][0] * 0.36, y0 + l[j - 1][1] * 0.46], q: P2 = [x0 + l[j][0] * 0.36, y0 + l[j][1] * 0.46], n = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / n * 0.035, dy = (q[1] - p[1]) / n * 0.035; f.slab([[p[0] + dy - dx, p[1] - dx - dy], [q[0] + dy + dx, q[1] - dx + dy], [q[0] - dy + dx, q[1] + dx + dy], [p[0] - dy - dx, p[1] + dx - dy]], 0, 0.07, 'bronze'); } });
  strokeLetters(f, 'A', 0.55, w.y(8.02) + 0.23, 0.07, 0.46, 'bronze', 1);
  for (const t of [0.5, 2.95, 10.15, 12.55]) w.anchor(t, 11.35);
  w.gutter(TOP, 0, 5.05); w.gutter(TOP, 8.05, f.len); w.close([[f.len, TOP], [0, TOP]]);
  w.gable(b, 6.55, 1.55, 12.35, TOP, 14.9);
  for (const t of [3.0, 10.1]) dormer(b, f, t, -0.25, TOP, 1.25, 1.35, 1.7, 0.35, 'concrete', false);
  f.box(12.95, 13.05, 0, TOP - 0.3, 0.05, 0.16, 'concrete');
}

// --- Leidsekade -------------------------------------------------------------------------------------------------------------------------------

/** North face of the Leidsekade corner: one axis under a gable; the rest is plain brick with courses and a chimney. */
function kadeNorth(b: BuildingTools) {
  const w = new Wall(b, ring[7], ring[8], 1.02), f = w.f, TOP = 13.45;
  f.box(0, f.len, 0, 0.6, 0, 0.08, 'stone');
  w.sash(1.92, 1.12, 2.2, 4.55, {tudor: true}); w.sash(1.85, 1.15, 5.72, 8.1, {arch: 0.5}); w.sash(1.85, 1.15, 9.3, 11.65);
  w.string(2.0, 'pink', 0.12); w.courses([4.55, 5.7, 8.15, 9.15, 11.6], 3.4); w.courses([8.15], 0.02, 1.0);
  for (const t of [4.5, 6.75]) for (const y of [4.9, 8.4, 11.85]) w.anchor(t, y);
  f.box(6.5, 7.3, 3.3, 3.6, 0, 0.05, 'blue');
  w.gutter(TOP, 3.4, f.len - 0.1); w.close([[f.len, TOP], [0, TOP]]);
  w.gable(b, 1.75, 1.55, 12.05, TOP, 15.2);
  stack(f, 5.45, -0.35, 0.85, 13.3, 17.3);
}

/** The full stepped gable at the corner of the quay. */
function kadeGable(b: BuildingTools) {
  const w = new Wall(b, ring[8], ring[9], 1.02), f = w.f, c = f.len / 2, BASE = 13.4, steps: P2[] = [[2.7, 13.65], [2.3, 14.45], [1.72, 15.3], [1.12, 16.25], [0.55, 17.75]];
  f.box(0, f.len, 0, 0.12, 0, 0.08, 'stone');
  for (const t of [1.55, 3.85]) {
    w.sash(t, 1.1, 0.12, 0.98, {rows: [0.6], arch: 0.22, quoins: false}); w.sash(t, 1.12, 1.75, 4.05, {arch: 0.52, rows: [0.33, 0.66]}); w.sash(t, 1.12, 5.15, 7.5, {fan: true}); w.sash(t, 1.12, 8.65, 11.0, {arch: 0.52});
  }
  w.sash(c, 0.95, 12.15, 13.55, {arch: 0.4, quoins: false, rows: [0.6]});
  w.string(1.52, 'pink', 0.12);
  w.courses([2.1, 2.9, 3.7, 4.2, 5.7, 6.4, 7.1, 7.6, 9.2, 10.0, 10.5, 11.1, 12.7]); w.courses([14.2], c - 2.2, c + 2.2); w.courses([15.1], c - 1.6, c + 1.6);
  w.fleur(c, 4.5); for (const t of [0.4, c, f.len - 0.4]) { w.anchor(t, 7.9); w.anchor(t, 11.4); } for (const t of [0.4, f.len - 0.4]) w.anchor(t, 4.5); for (const s of [-1, 1]) w.anchor(c + s * 1.4, 13.1); w.anchor(c, 15.6);
  w.close([[f.len, BASE], ...stairs(c, steps, BASE), [0, BASE]].filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-6) as P2[]); treads(b, f, c, steps, BASE);
}

/** Leidsekade 49-51: five axes, the entrance under a loggia in the middle one. */
function kade(b: BuildingTools) {
  const w = new Wall(b, ring[10], ring[11], 1.02), f = w.f, TOP = 13.45, m = 5.9;
  // the sliver of wall between this front and the neighbour
  const sliver = new Front(b, ring[11], ring[12]); sliver.prism(rect(0, sliver.len, 0, 15.9), -0.28, 0, 'brick');
  f.box(0, m - 0.95, 0, 0.12, 0, 0.08, 'stone'); f.box(m + 0.95, f.len, 0, 0.12, 0, 0.08, 'stone');
  for (const t of [1.38, 3.5, 8.15, 10.32]) {
    const right = t > m; if (t < 10) w.sash(t, 1.1, 0.14, 1.05, {rows: [0.6], arch: 0.22, quoins: false});
    w.sash(t, 1.12, right ? 2.5 : 2.1, 4.4, {tudor: true}); w.sash(t, 1.15, 5.62, 7.95, {fan: true}); w.sash(t, 1.15, 8.98, 11.3, {arch: 0.5});
  }
  const red = w.hole(10.32, 0.85, 0.05, 1.3, 0.35); f.face(outline(red), [], -DEEP, 'red'); f.box(10.27, 10.37, 0.1, 1.1, -DEEP, -DEEP + 0.05, 'dark'); f.hood(red, 'pink', 0.2, 0.07);
  // pointed porch with the front doors inside, and the two-light loggia on its column
  const porch: Hole = w.hole(m, 1.45, 0.4, 3.2, 0.72); f.face(outline(porch), [], -DEEP, 'dark'); f.box(m - 0.6, m + 0.6, porch.y0, porch.y0 + 2.05, -DEEP, -DEEP + 0.07, 'red'); f.box(m - 0.02, m + 0.02, porch.y0, porch.y0 + 2.05, -DEEP + 0.07, -DEEP + 0.13, 'dark'); f.hood(porch, 'pink', 0.26, 0.1); f.voussoirs(porch, 'stone', 5, 0, 0.27, 0.14);
  for (let i = 0; i < 3; i++) f.box(m - 0.85, m + 0.85, i * 0.136, (i + 1) * 0.136, 0, 0.75 - i * 0.24, 'stone');
  for (const s of [-1, 1]) { const h = w.hole(m + s * 0.36, 0.62, 3.62, 4.55, 0.31); f.glaze(h, {lights: 1, frame: 'dark', depth: DEEP, bar: 0.05}); }
  f.column(m, 0.06, w.y(3.62), w.y(4.3), 0.07, 'stone'); f.box(m - 0.12, m + 0.12, w.y(4.28), w.y(4.42), 0, 0.18, 'stone'); f.box(m - 0.85, m + 0.85, w.y(3.5), w.y(3.62), 0, 0.2, 'stone');
  w.tudor(m, 0.85, w.y(4.3), w.y(5.15));
  w.sash(m, 1.15, 5.62, 7.95, {fan: true}); for (const s of [-1, 1]) w.sash(m + s * 0.42, 0.56, 9.15, 11.45, {lights: 1, quoins: false});
  w.string(1.95, 'pink', 0.12, 0.16, 0, m - 1.05); w.string(1.95, 'pink', 0.12, 0.16, m + 1.05, f.len); w.string(8.86, 'bronze', 0.16, 0.14, 0, 4.4); w.string(8.86, 'bronze', 0.16, 0.14, 7.45, f.len);
  w.courses([2.6, 3.3], 0.02, m - 1.05); w.courses([2.6, 3.3], m + 1.05); w.courses([5.5, 6.3, 7.1, 8.0, 9.6, 10.4, 11.3]);
  for (const t of [2.44, 4.68, 7.12, 9.24]) { f.run([[0, w.y(3.55)], [0.12, w.y(3.62)], [0.24, w.y(3.95)], [0.24, w.y(4.1)], [0, w.y(4.1)]], t - 0.24, t + 0.24, 'stone'); w.fleur(t, 4.85); w.anchor(t, 8.2); }
  for (const t of [0.4, 2.44, 9.24, f.len - 0.4]) w.anchor(t, 11.6);
  w.gutter(TOP, 0, 4.38); w.gutter(TOP, 7.48, f.len); w.close([[f.len, TOP], [0, TOP]]);
  w.gable(b, 5.93, 1.55, 12.05, TOP, 15.2);
  for (const t of [2.4, 9.2]) dormer(b, f, t, -0.3, TOP - 0.05, 1.15, 1.15, 1.7, 0.45, 'concrete');
}
