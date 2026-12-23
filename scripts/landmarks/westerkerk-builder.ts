/**
 * Westerkerk and Westertoren, Prinsengracht 279-281 (Hendrick de Keyser, 1620-1631, tower 1638).
 *
 * Plan: OSM building parts and the BAG outline with its buttress piers (westerkerk-footprints.json). Heights above the pavement from
 * 3DBAG LoD2.2: aisle cornice 13.9 m, lean-to deck 16.5, nave and transept eaves 24.5, ridge 33.5 (35.1 m NAP), gable tops 35.3. Tower stages read off
 * the Bloemstraat panoramas and scaled to the documented 87 m weathercock. Fronts read from Gemeente Amsterdam panoramas (CC BY 4.0):
 * south TMX...001549_pano_0000_000790, 002361_pano_0005_000008/_000016, b_20241216_0911_Track31_Sphere_00098; east
 * TMX...002045_pano_0001_002867/_002859, 001549_pano_0000_000765; north 001549_pano_0000_000745/_000751; tower
 * recording_2025-07-03_08-35-58_01175, TMX...002044_pano_0000_001699.
 *
 * Native metres from the anchor: x east along the nave, z south.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './westerkerk-footprints.json';
import {upwardRoofPlane} from './house-geometry';
import {Front, outline, rect, roof, round, type Col, type Hole, type P2} from './masonry-front-kit';

const X0 = -19.5, X1 = 29.1, ZS = 12.9, ZN = -17.1;
const AISLE = 13.9, DECK = 16.5, EAVE = 24.5, RIDGE = 33.5;
/** Nave walls, its east front, and the two transepts (from the outer edge of one buttress pier to the other). */
const NS = 4.7, NN = -9.2, NE = 30.3, NW = -19.1, TRANSEPTS: P2[] = [[-12.6, -2.6], [11.2, 21.1]];
/** Centres of the 2 m wide buttress piers along both aisles. */
const PIERS = [-19.5, -11.6, -3.6, 4.3, 12.2, 20.1, 28.1];
const PIER_OUT = 1.6;
/** Palette names: the cleaned tower brick, its dark sandstone, and the pale stone of the two lantern stages. */
const TOWER_BRICK: Col = 'ochre', TOWER_STONE: Col = 'greyBrick', LANTERN: Col = 'concrete';

/** A dressed block bonded into the brick: its face and the edges away from the band it grows from. */
const tooth = (f: Front, t0: number, t1: number, y0: number, y1: number, out: number, c: Col, sides: 'left' | 'right' | 'both') => {
  f.patch(t0, t1, y0, y1, out, c);
  if (sides !== 'right') f.quad([t0, y0, 0], [t0, y0, out], [t0, y1, out], [t0, y1, 0], c);
  if (sides !== 'left') f.quad([t1, y0, out], [t1, y0, 0], [t1, y1, 0], [t1, y1, out], c);
};
const flat = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});
const segmental = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1, rise: w * 0.36});

export function buildWesterkerk(_w: number, _d: number, b: BuildingTools) {
  const cube = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: Col) => b.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c);

  // --- pieces -----------------------------------------------------------------------------------------------------------------------------
  /** A church window: two tall lights of small panes under round heads, a stone mullion, a roundel, and a stone surround with toothed blocks. */
  const churchWindow = (f: Front, h: Hole, o = 0, blocks = true) => {
    const d = o - 0.32, spring = h.y1 - (h.rise ?? 0), hw = h.w / 2, bar = 0.055;
    f.face(outline(h), [], d, 'glass');
    const inner: Hole = {t: h.t, w: h.w - 0.2, y0: h.y0 + 0.1, y1: h.y1 - 0.1, rise: (h.rise ?? 0) - ((h.rise ?? 0) >= hw - 1e-6 ? 0.1 : 0.03)};
    f.face(outline(h), [outline(inner)], d + 0.1, 'frame');
    f.box(h.t - 0.13, h.t + 0.13, h.y0, spring + (h.rise ?? 0) * 0.35, d, d + 0.17, 'frame');
    for (const s of [-1, 1]) {
      const c = h.t + s * hw / 2, w = hw - 0.2, arc = (g: number) => outline({t: c, w: w + 2 * g, y0: spring, y1: spring + w * 0.36 + g, rise: w * 0.42 + g}, 0, 7).slice(2);
      f.face([...arc(0.06), ...arc(-0.06).reverse()], [], d + 0.13, 'frame');
      for (const k of [-1, 0, 1]) f.patch(c + k * w / 4 - bar / 2, c + k * w / 4 + bar / 2, h.y0 + 0.1, spring + (k ? 0.12 : 0.28) * w, d + 0.06, 'frame');
    }
    const n = Math.max(2, Math.round((spring - h.y0) / 0.78)), p = (spring - h.y0) / n;
    for (let i = 1; i <= n; i++) f.patch(h.t - hw + 0.1, h.t + hw - 0.1, h.y0 + i * p - bar / 2, h.y0 + i * p + bar / 2, d + 0.07, 'frame');
    const r = Math.min(0.42, h.w * 0.13), cy = h.y1 - r - 0.07, ring = (q: number, n = 8) => Array.from({length: n}, (_, k) => [h.t + q * Math.cos(2 * k * Math.PI / n), cy + q * Math.sin(2 * k * Math.PI / n)] as P2);
    f.face(ring(r), [ring(r - 0.1)], d + 0.115, 'frame');
    for (const s of [-1, 1]) f.face(ring(r * 0.7, 6).map(([t, y]) => [t + s * hw * 0.48, y - (h.rise ?? 0) * 0.34] as P2), [ring(r * 0.45, 6).map(([t, y]) => [t + s * hw * 0.48, y - (h.rise ?? 0) * 0.34] as P2)], d + 0.135, 'frame');
    f.surround(h, 'stone', 0.36, 0.09, o);
    f.box(h.t - hw - 0.5, h.t + hw + 0.5, h.y0 - 0.3, h.y0, o, o + 0.16, 'stone');
    if (blocks) for (let y = h.y0 + 0.45; y < spring - 0.2; y += 1.35) for (const s of [-1, 1]) { const e = h.t + s * (hw + 0.36), g = e + s * 0.26; tooth(f, Math.min(e, g), Math.max(e, g), y, y + 0.65, o + 0.09, 'stone', s < 0 ? 'left' : 'right'); }
  };
  /** The stone cornice of the aisles and the nave. */
  const cornice = (f: Front, t0: number, t1: number, top: number, o = 0) => f.run([[o, top - 0.95], [o + 0.1, top - 0.95], [o + 0.1, top - 0.6], [o + 0.24, top - 0.5], [o + 0.42, top - 0.2], [o + 0.42, top], [o, top]], t0, t1, 'stone');
  /** Shell between two volutes on a pier. */
  const scroll = (x: number, z: number, y: number, along: 'x' | 'z') => {
    const f = along === 'x' ? new Front(b, [x - 1, z], [x + 1, z]) : new Front(b, [x, z + 1], [x, z - 1]);
    f.put(new T.BoxGeometry(1.7, 0.35, 1.1).translate(1, y + 0.175, 0), 'stone');
    for (const s of [-1, 1]) f.put(new T.CylinderGeometry(0.34, 0.34, 0.8, 8).rotateX(Math.PI / 2).translate(1 + s * 0.55, y + 0.62, 0), 'stone');
    f.put(new T.CylinderGeometry(0.5, 0.5, 0.7, 10).rotateX(Math.PI / 2).translate(1, y + 0.85, 0), 'stone');
  };
  const vase = (x: number, y: number, z: number, k = 1) => {
    b.box(x, y, z, 0.7 * k, 0.3 * k, 0.7 * k, 'stone');
    b.add(new T.CylinderGeometry(0.42 * k, 0.2 * k, 0.6 * k, 8), 'stone', x, y + 0.6 * k, z); b.add(new T.ConeGeometry(0.4 * k, 0.75 * k, 8), 'stone', x, y + 1.25 * k, z);
  };
  /** A buttress pier on a front: brick over a stone-capped plinth, with the wall cornice running round it. */
  const pier = (f: Front, t: number, w = 2, out = PIER_OUT) => {
    f.box(t - w / 2, t + w / 2, 4, AISLE - 0.9, 0, out, 'brick');
    f.box(t - w / 2 - 0.12, t + w / 2 + 0.12, 0, 3.45, 0, out + 0.12, 'brick');
    f.box(t - w / 2 - 0.2, t + w / 2 + 0.2, 3.45, 3.7, 0, out + 0.2, 'stone'); f.box(t - w / 2 - 0.1, t + w / 2 + 0.1, 3.7, 4.0, 0, out + 0.1, 'stone');
    f.box(t - w / 2 - 0.1, t + w / 2 + 0.1, AISLE - 0.95, AISLE - 0.55, 0, out + 0.1, 'stone'); f.box(t - w / 2 - 0.36, t + w / 2 + 0.36, AISLE - 0.55, AISLE + 0.06, 0, out + 0.36, 'stone');
  };
  /** The giant order above a pier: pedestal, column before a stone pilaster, entablature, a smaller block with volutes, and a vase. */
  const order = (f: Front, t: number, w: number, o0: number, oc: number, ct = t) => {
    f.box(t - w / 2, t + w / 2, AISLE, 22, o0, o0 + 0.3, 'stone');
    f.box(ct - 0.85, ct + 0.85, AISLE, 14.6, 0, oc + 0.75, 'stone'); f.box(ct - 0.72, ct + 0.72, 14.6, 14.9, o0, oc + 0.66, 'stone');
    f.put(new T.CylinderGeometry(0.5, 0.58, 6.3, 12, 1, true).translate(ct, 18.05, oc), 'stone');
    f.put(new T.CylinderGeometry(0.74, 0.56, 0.4, 12).translate(ct, 21.4, oc), 'stone');
    const a = Math.min(t - w / 2, ct - 0.8), e = Math.max(t + w / 2, ct + 0.8);
    f.box(a - 0.05, e + 0.05, 21.6, 22.7, 0, oc + 0.7, 'stone'); f.box(a - 0.4, e + 0.4, 22.7, 23.2, 0, oc + 1.05, 'stone');
    f.box(ct - 0.8, ct + 0.8, 23.2, 25.1, -0.3, oc + 0.55, 'stone'); f.box(ct - 1.1, ct + 1.1, 25.1, 25.5, -0.4, oc + 0.85, 'stone');
    for (const s of [-1, 1]) f.put(new T.CylinderGeometry(0.42, 0.42, 0.7, 8).rotateX(Math.PI / 2).translate(ct + s * 1.1, 23.6, oc + 0.1), 'stone');
    const [x, z] = f.at(ct, oc); vase(x, 25.5, z);
  };
  /** A gable end above the aisle line: brick with stone bands, a niche, a cartouche, raked copings and the block with its small pediment. */
  const gable = (f: Front, m: number, half: number, win: Hole, o = 0, plain = false) => {
    const l = m - half, r = m + half, foot = EAVE + 0.4, ring: P2[] = [[l, AISLE], [r, AISLE], [r, foot], [m + 1.45, 32.2], [m - 1.45, 32.2], [l, foot]];
    const niche = round(m, 1.1, 27.5, 30.4);
    f.wall(ring, plain ? [] : [win, niche], 'brick', o, 0.32);
    f.face([[r, AISLE], [l, AISLE], [l, foot], [m - 1.45, 32.2], [m + 1.45, 32.2], [r, foot]].reverse() as P2[], [], o - 0.6, 'brick');
    const up: P2[] = [[m - 1.45, 32.2], [l, foot]], dn: P2[] = [[r, foot], [m + 1.45, 32.2]];
    for (const [p, q] of [up, dn]) { // coping on the slope
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (p[1] - q[1]) / L, ny = (q[0] - p[0]) / L, s = Math.sign(ny) || 1, k = 0.3 * -s;
      const c: P2[] = [p, q, [q[0] - nx * k, q[1] - ny * k], [p[0] - nx * k, p[1] - ny * k]];
      const ccw = T.ShapeUtils.area(c.map(v => new T.Vector2(...v))) > 0 ? c : [...c].reverse(); f.prism(ccw, o - 0.75, o + 0.22, 'stone');
    }
    f.prism(rect(m - 1.65, m + 1.65, 32.2, 34.0), o - 0.8, o + 0.25, 'stone'); f.prism(rect(m - 2.05, m + 2.05, 34.0, 34.3), o - 1.0, o + 0.55, 'stone');
    f.prism([[m - 2.05, 34.3], [m + 2.05, 34.3], [m, 35.3]], o - 1.0, o + 0.55, 'stone');
    if (plain) return;
    churchWindow(f, win, o);
    f.blind(niche, 'brick', 0.3, o); f.surround(niche, 'stone', 0.38, 0.12, o); f.box(m - 1.25, m + 1.25, 26.95, 27.45, o, o + 0.2, 'stone');
    for (const s of [-1, 1]) f.patch(m + s * 0.27 - 0.13, m + s * 0.27 + 0.13, 29.2, 29.85, o - 0.24, 'bronze');
    const hw = (y: number) => 1.45 + (half - 1.45) * (32.2 - y) / (32.2 - foot) - 0.05;
    for (const y of [27.45, 30.1]) for (const s of [-1, 1]) { const e = m + s * hw(y + 0.3), i = m + s * 0.92; f.box(Math.min(e, i), Math.max(e, i), y, y + 0.3, o, o + 0.1, 'stone'); }
    const oval = (q: number) => Array.from({length: 12}, (_, k) => [m + 0.75 * q * Math.cos(k * Math.PI / 6), 31.45 + 0.5 * q * Math.sin(k * Math.PI / 6)] as P2);
    f.slab(oval(1), o, o + 0.16, 'stone', [oval(0.55)]); f.face(oval(0.55), [], o + 0.05, 'bronze');
  };
  /** The pediment on consoles between the lower and the upper window. */
  const pediment = (f: Front, m: number, half: number, o = 0) => {
    f.box(m - half, m + half, 12.5, 13.0, o, o + 0.22, 'stone'); f.box(m - half - 0.25, m + half + 0.25, 13.0, 13.35, o, o + 0.5, 'stone');
    f.slab([[m - half - 0.25, 13.35], [m + half + 0.25, 13.35], [m, 14.75]], o, o + 0.45, 'stone'); f.face([[m - half + 0.9, 13.5], [m + half - 0.9, 13.5], [m, 14.35]], [], o + 0.5, 'brick');
    for (const s of [-1, 1]) f.box(m + s * (half - 0.35) - 0.3, m + s * (half - 0.35) + 0.3, 11.8, 12.5, o, o + 0.4, 'stone');
  };
  /** The low shop and vestry built between two piers: slate shed roof, a door and white windows. */
  const shed = (f: Front, t0: number, t1: number, out: number, kind: number) => {
    const s = new Front(b, f.at(t0, out), f.at(t1, out)), m = s.len / 2, H = 3.35;
    const door = flat(m, 1.15, 0.12, 2.95), wins = kind === 1 ? [flat(m - 1.85, 0.85, 1.9, 2.85), flat(m + 1.75, 1.25, 0.95, 2.85)] : [flat(m - 1.8, 1.25, 0.95, 2.85), flat(m + 1.8, 1.25, 0.95, 2.85)];
    s.wall(rect(0, s.len, 0, H), [door, ...wins], 'brick', 0, 0.18);
    for (const h of wins) { s.glaze(h, {frame: 'frame', lights: h.w > 1 ? 2 : 1, transoms: [h.y0 + (h.y1 - h.y0) * 0.68], bar: 0.09, depth: 0.18}); s.surround(h, 'frame', 0.1, 0.06); s.box(h.t - h.w / 2 - 0.14, h.t + h.w / 2 + 0.14, h.y0 - 0.12, h.y0, 0, 0.1, 'frame'); }
    const pane = flat(door.t, 0.76, 1.15, 2.15); s.wall(rect(door.t - door.w / 2, door.t + door.w / 2, door.y0, 2.35), [pane], 'green', -0.18, 0.1); s.face(outline(pane), [], -0.28, 'glass');
    s.patch(door.t - door.w / 2, door.t + door.w / 2, 2.35, door.y1, -0.18, 'glass'); s.box(door.t - door.w / 2, door.t + door.w / 2, 2.3, 2.42, -0.18, -0.08, 'frame'); s.surround(door, 'frame', 0.14, 0.07);
    s.box(m - 0.8, m + 0.8, 0, 0.06, 0, 0.4, 'stone');
    s.box(0, s.len, H - 0.16, H, 0, 0.16, 'frame');
    const p = (t: number, o: number, y: number): [number, number, number] => { const [x, z] = s.at(t, o); return [x, y, z]; };
    roof(b, [p(0, 0.2, H), p(s.len, 0.2, H), p(s.len, -out, 4.45), p(0, -out, 4.45)], 'slate');
  };
  /** Church door: an arched opening in a stone frame under a segmental pediment. */
  const portal = (f: Front, h: Hole) => {
    f.face(outline(h), [], -0.32, 'green'); f.box(h.t - 0.04, h.t + 0.04, h.y0, h.y1 - 0.1, -0.32, -0.25, 'dark');
    for (const s of [-1, 1]) for (const y of [0.5, 1.75]) f.box(h.t + s * h.w / 4 - 0.32, h.t + s * h.w / 4 + 0.32, y, y + 0.95, -0.32, -0.26, 'dark');
    f.surround(h, 'stone', 0.3, 0.14); f.keystone(h, 'stone', 0.4, 0, 0.5, 0.3);
    for (const s of [-1, 1]) { const t = h.t + s * (h.w / 2 + 0.62); f.box(t - 0.3, t + 0.3, 0, 3.75, 0, 0.26, 'stone'); f.box(t - 0.38, t + 0.38, 3.45, 3.75, 0, 0.36, 'stone'); }
    const w = h.w / 2 + 1.15; f.box(h.t - w, h.t + w, 3.75, 4.35, 0, 0.45, 'stone');
    const seg: Hole = {t: h.t, w: 2 * w, y0: 4.35, y1: 5.15, rise: 0.75}; f.slab(outline(seg), 0, 0.5, 'stone'); f.face(outline({t: h.t, w: 2 * w - 0.7, y0: 4.45, y1: 4.95, rise: 0.5}), [], 0.56, 'brick');
    f.box(h.t - h.w / 2 - 0.4, h.t + h.w / 2 + 0.4, 0, 0.08, 0, 0.9, 'stone');
  };
  /** A small slate dormer standing on a roof, its front at (x, y, z) facing `f`. */
  const dormer = (f: Front, t: number, y: number, o: number, depth: number, w = 0.95) => {
    const h = flat(t, w - 0.2, y + 0.18, y + 0.95);
    f.box(t - w / 2, t + w / 2, y, y + 1.05, o - depth, o - 0.14, 'slate'); f.wall(rect(t - w / 2, t + w / 2, y, y + 1.05), [h], 'slate', o, 0.14); f.rim(rect(t - w / 2, t + w / 2, y, y + 1.05), o - 0.14, o, 'slate'); f.face(outline(h), [], o - 0.08, 'dark');
    f.prism([[t - w / 2 - 0.12, y + 1.05], [t + w / 2 + 0.12, y + 1.05], [t, y + 1.5]], o - depth - 0.3, o + 0.15, 'slate');
  };

  // --- the two long sides -----------------------------------------------------------------------------------------------------------------
  const south = new Front(b, [X0, ZS], [X1, ZS]), north = new Front(b, [X1, ZN], [X0, ZN]);
  for (const f of [south, north]) {
    const T_ = (x: number) => (f === south ? x - X0 : X1 - x), bays = PIERS.slice(1).map((x, i) => (x + PIERS[i]) / 2);
    const door: Hole | null = f === south ? round(T_(bays[5]), 1.7, 0.14, 3.2) : null;
    const wins = bays.map((x, i) => segmental(T_(x), i === 1 || i === 4 ? 3.1 : 2.9, door && i === 5 ? 5.75 : 4.8, i === 1 || i === 4 ? 11.3 : 11));
    f.wall(rect(0, f.len, 0, AISLE), door ? [...wins, door] : wins, 'brick', 0, 0.32);
    wins.forEach(h => churchWindow(f, h)); if (door) portal(f, door);
    // cornice between the piers; the pediments break it at the transepts
    for (const [i] of bays.entries()) { const a = T_(PIERS[i] + 1), e = T_(PIERS[i + 1] - 1), t0 = Math.min(a, e), t1 = Math.max(a, e); if (i === 1 || i === 4) pediment(f, T_(bays[i]), 2.55); else cornice(f, t0, t1, AISLE); }
    PIERS.forEach((x, i) => { if (i > 0 && i < 6) pier(f, T_(x), 2, f === north && i < 4 ? 1.35 : PIER_OUT); }); // the vestries' front wall runs past the western piers of the north side
    for (const i of f === south ? [0, 1, 2, 3, 4] : [4, 5]) { const a = T_(PIERS[i] + 1), e = T_(PIERS[i + 1] - 1); shed(f, Math.min(a, e), Math.max(a, e), 1.45, i === 2 ? 1 : 0); }
    { const [x, z] = f.at(T_(4.3), PIER_OUT - 0.7); scroll(x, z, AISLE, 'x'); }
    // transept fronts
    for (const [a, e] of TRANSEPTS) {
      const m = (T_(a) + T_(e)) / 2, half = (e - a) / 2;
      gable(f, m, half, round(m, 3.5, 15.6, 25.2));
      for (const s of [-1, 1]) order(f, m + s * (half - 1), 2, 0, 0.85);
    }
    // nave walls between and beside the transepts
    const sgn = f === south ? 1 : -1, z = f === south ? NS : NN, at = (x0: number, x1: number) => (f === south ? new Front(b, [x0, z], [x1, z]) : new Front(b, [x1, z], [x0, z]));
    for (const [x0, x1, cs] of [[NW, -12.6, [-15.6]], [-2.6, 11.2, [0.45, 8.15]], [21.1, NE, [24.6]]] as [number, number, number[]][]) {
      const g = at(x0, x1), u = (x: number) => (f === south ? x - x0 : x1 - x), hs = cs.map(x => round(u(x), 3.2, 18.6, 22.5));
      g.wall(rect(0, g.len, AISLE, EAVE), hs, 'brick', 0, 0.32); hs.forEach(h => churchWindow(g, h, 0, false)); cornice(g, 0, g.len, EAVE);
      for (const x of cs) dormer(f, T_(x), 14.7, -0.55, 1.1);
      if (cs.length === 2) {
        const t = u(4.3); g.box(t - 0.75, t + 0.75, DECK, EAVE, 0, 0.45, 'brick'); g.box(t - 0.9, t + 0.9, EAVE - 0.95, EAVE + 0.05, 0, 0.75, 'stone'); scroll(4.3, z + sgn * 0.15, EAVE + 0.05, 'x');
        for (const k of [-3.3, 3.3]) dormer(g, t + k, 26.9, -1.75, 1.2);
      } else dormer(g, u(cs[0] + (x0 === NW ? 0.4 : 1.2)), 26.9, -1.75, 1.2);
    }
    // transept side walls over the lean-tos
    for (const [a, e] of TRANSEPTS) for (const [x, east] of [[a, false], [e, true]] as const) {
      const outer = f === south ? ZS : ZN, lo = Math.min(outer, z), hi = Math.max(outer, z), g = east ? new Front(b, [x, hi], [x, lo]) : new Front(b, [x, lo], [x, hi]);
      const h = round((f === south) === east ? g.len - 3.4 : 3.4, 2.7, 17.9, 23), nearOuter = (t: number) => ((f === south) === east ? t : g.len - t);
      g.wall(rect(0, g.len, AISLE, EAVE), [h], 'brick', 0, 0.32); churchWindow(g, h, 0, false);
      const c0 = nearOuter(0.6), c1 = nearOuter(g.len); cornice(g, Math.min(c0, c1), Math.max(c0, c1), EAVE);
    }
    // corner piers, two at each east corner
    const zo = f === south ? ZS : ZN;
    for (const [x0, x1, z0, z1] of [[-20.5, -18.5, zo, zo + sgn * (sgn > 0 ? PIER_OUT : 1.35)], [27.1, 29.1, zo, zo + sgn * PIER_OUT], [29.1, 30.75, zo - sgn * 2, zo]]) {
      const [p, q] = [Math.min(z0, z1), Math.max(z0, z1)], ring = (g: number, y0: number, y1: number, c: Col) => cube(x0 - g, x1 + g, y0, y1, p - g, q + g, c);
      ring(0, 3.9, AISLE - 0.9, 'brick'); ring(0.12, 0, 3.45, 'brick'); ring(0.2, 3.45, 3.7, 'stone'); ring(0.1, 3.7, 4, 'stone'); ring(0.1, AISLE - 0.95, AISLE - 0.55, 'stone'); ring(0.36, AISLE - 0.55, AISLE + (x0 > 29 ? 0.18 : 0.12), 'stone');
      scroll((x0 + x1) / 2, (p + q) / 2, AISLE, x0 > 29 ? 'z' : 'x');
    }
    // the order at the nave's west corner
    { const g = at(NW, -12.6), t = f === south ? 0.55 : g.len - 0.55; g.box(t - 0.55, t + 0.55, DECK, 22, 0, 0.3, 'stone'); g.column(t, 0.62, DECK, 21.6, 0.42, 'stone', 10); g.box(t - 0.75, t + 0.75, 21.6, 22.7, 0, 1.2, 'stone'); g.box(t - 0.95, t + 0.95, 22.7, 23.1, 0, 1.4, 'stone'); const [x, zz] = g.at(t, 0.5); scroll(x, zz, 23.1, 'x'); }
  }

  // --- east front ---------------------------------------------------------------------------------------------------------------------------
  const nave = new Front(b, [NE, NS], [NE, NN]), mid = nave.len / 2, P = 3.75, OUT = 0.5;
  {
    const low = segmental(mid, 3.9, 5.0, 11.4);
    nave.wall(rect(0, nave.len, 0, AISLE), [low], 'brick', 0, 0.32); churchWindow(nave, low); pediment(nave, mid, 3.0);
    gable(nave, mid, nave.len / 2, round(mid, 3.9, 15.6, 25.4));
    for (const s of [-1, 1]) {
      const a = s < 0 ? 0 : nave.len - P, e = a + P, m = (a + e) / 2 + s * 0.1, holes = [round(m, 1.15, 9.2, 11.6), round(m, 1.15, 6.0, 8.2)];
      nave.wall(rect(a, e, 0, AISLE), holes, 'brick', OUT, 0.3);
      nave.quad([a, 0, OUT], [a, 0, -1.2], [a, AISLE, -1.2], [a, AISLE, OUT], 'brick'); nave.quad([e, 0, -1.2], [e, 0, OUT], [e, AISLE, OUT], [e, AISLE, -1.2], 'brick');
      nave.blind(holes[0], 'stone', 0.3, OUT); nave.blind(holes[1], 'brick', 0.3, OUT);
      for (const h of holes) { nave.voussoirs(h, 'stone', 4, 0.02, 0.36, 0.07, OUT); nave.box(h.t - 0.85, h.t + 0.85, h.y0 - 0.22, h.y0, OUT, OUT + 0.14, 'stone'); }
      nave.box(m - 0.62, m + 0.62, 12.15, 12.6, OUT, OUT + 0.08, 'bronze'); nave.box(m - 0.45, m + 0.45, 12.3, 12.45, OUT, OUT + 0.13, 'gold');
      nave.box(a - 0.05, e + 0.05, 0, 3.45, OUT, OUT + 0.12, 'brick'); nave.box(a - 0.12, e + 0.12, 3.45, 3.7, 0, OUT + 0.2, 'stone'); nave.box(a - 0.06, e + 0.06, 3.7, 4, 0, OUT + 0.1, 'stone');
      nave.box(a - 0.1, e + 0.1, AISLE - 0.95, AISLE - 0.55, 0, OUT + 0.1, 'stone'); nave.box(a - 0.36, e + 0.36, AISLE - 0.55, AISLE + 0.06, 0, OUT + 0.4, 'stone');
      order(nave, (a + e) / 2, 3.4, 0, 0.75, (a + e) / 2 + s * 0.1);
    }
    shed(nave, P, nave.len - P, OUT + 0.35, 0);
    // aisle ends with the two church doors
    for (const [z0, z1] of [[ZS, NS], [NN, ZN]] as P2[]) {
      const f = new Front(b, [X1, z0], [X1, z1]), t = z0 === ZS ? 5.1 : f.len - 5.1, h = segmental(t, 2.9, 5.95, 11), d = round(t, 1.7, 0.14, 3.2);
      f.wall(rect(0, f.len, 0, AISLE), [h, d], 'brick', 0, 0.32); churchWindow(f, h); portal(f, d);
      const [c0, c1] = z0 === ZS ? [2, f.len] : [0, f.len - 2]; cornice(f, c0, c1, AISLE); dormer(f, t, 14.7, -0.55, 1.1);
      // railing before the door
      for (let k = 0; k <= 12; k++) { const u = t - 2.55 + k * 5.1 / 12; if (Math.abs(u - t) > 0.8) f.box(u - 0.035, u + 0.035, 0, 2.3, 1.45, 1.52, 'bronze'); }
      for (const s of [-1, 1]) f.box(Math.min(t + s * 0.8, t + s * 2.6), Math.max(t + s * 0.8, t + s * 2.6), 1.95, 2.03, 1.44, 1.53, 'bronze');
    }
  }
  // --- west ends beside the tower -------------------------------------------------------------------------------------------------------------
  for (const [z0, z1] of [[ZN, -7.5], [3.5, ZS]] as P2[]) {
    const f = new Front(b, [X0, z0], [X0, z1]), t = z0 === ZN ? 4.8 : f.len - 4.5, h = z0 === ZN ? segmental(t, 2.9, 4.8, 11) : segmental(t, 3.2, 9.2, 12.3);
    f.wall(rect(0, f.len, 0, AISLE), [h], 'brick', 0, 0.32); churchWindow(f, h, 0, z0 === ZN); cornice(f, 0, f.len, AISLE);
  }
  gable(new Front(b, [NW, NN], [NW, NS]), 6.95, 6.95, round(6.95, 3, 16, 24), 0, true);

  // --- roofs --------------------------------------------------------------------------------------------------------------------------------
  const RUN = 1.7, side = (z: number) => (z === ZS ? -1 : 1) * RUN;
  for (const z of [ZS, ZN]) {
    for (const [x0, x1, l, r] of [[X0, -12.6, RUN, 0], [-2.6, 11.2, 0, 0], [21.1, X1, 0, RUN]]) roof(b, [[x0, AISLE, z], [x1, AISLE, z], [x1 - r, DECK, z + side(z)], [x0 + l, DECK, z + side(z)]], 'slate');
    const n = z === ZS ? 4.6 : -9.1;
    for (const [x, d] of [[X0, RUN], [X1, -RUN]]) roof(b, [[x, AISLE, z], [x, AISLE, n], [x + d, DECK, n], [x + d, DECK, z + side(z)]], 'slate');
  }
  roof(b, [[X0 + RUN, DECK - 0.02, ZN + RUN], [X1 - RUN, DECK - 0.02, ZN + RUN], [X1 - RUN, DECK - 0.02, ZS - RUN], [X0 + RUN, DECK - 0.02, ZS - RUN]], 'slate');
  /** A closed pitched roof along x or z: two slopes, its floor over the cornice and its end triangles behind the gables. */
  const pitched = (along: 'x' | 'z', u0: number, u1: number, c: number, half: number) => {
    const y = EAVE + 0.06, p = (u: number, v: number, h: number): [number, number, number] => (along === 'x' ? [u, h, v] : [v, h, u]), [q0, q1, q2] = [[c - half, y], [c + half, y], [c, RIDGE]] as P2[];
    const at = (u: number) => [q0, q1, q2].map(([v, h]) => p(u, v, h)), [A, B] = [at(u0), at(u1)];
    for (const k of [0, 1]) roof(b, [A[k], B[k], B[2], A[2]], 'slate');
    const f: number[] = [], m = new T.Vector3(...p((u0 + u1) / 2, c, y + 2)), push = (...t: [number, number, number][]) => { const [a, e, g] = t.map(v => new T.Vector3(...v)), n = e.clone().sub(a).cross(g.clone().sub(a)); f.push(...(n.dot(a.clone().sub(m)) >= 0 ? t : [t[0], t[2], t[1]]).flat()); };
    push(A[0], B[0], B[1]); push(A[0], B[1], A[1]); push(A[0], A[1], A[2]); push(B[0], B[1], B[2]);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f, 3)); g.computeVertexNormals(); b.add(g, 'slate');
  };
  const zc = (NS + NN) / 2, ov = 0.42;
  pitched('x', NW + 0.65, NE - 0.65, zc, 6.95 + ov);
  for (const [a, e] of TRANSEPTS) pitched('z', ZN + 0.65, ZS - 0.65, (a + e) / 2, (e - a) / 2 + ov);
  // lead ridges and valleys
  cube(NW + 0.6, NE - 0.6, RIDGE - 0.12, RIDGE + 0.1, zc - 0.16, zc + 0.16, 'stone');
  for (const [a, e] of TRANSEPTS) for (const [z0, z1] of [[ZN + 0.8, zc - 0.2], [zc + 0.2, ZS - 0.8]]) cube((a + e) / 2 - 0.16, (a + e) / 2 + 0.16, RIDGE - 0.12, RIDGE + 0.1, z0, z1, 'stone');

  annexes(b); tower(b); sextonsHouse(b); vestryHouse(b);
}

/** The low vestry roofs along the north aisle, on their exact survey polygons (check-westerkerk-annex-geometry.ts), with doors and windows to the court. */
function annexes(b: BuildingTools) {
  const shape = (ring: number[][]) => new T.Shape(ring.map(p => new T.Vector2(p[0], p[1])));
  for (const plane of source.annexRepair.lowChurchRoofPlanes) {
    const v = plane.vertices, ring = v.map(p => [p[0], p[2]]), geometry = upwardRoofPlane(shape([...ring, ring[0]])), p = geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setY(i, v.reduce((a, q) => (Math.hypot(q[0] - p.getX(i), q[2] - p.getZ(i)) < Math.hypot(a[0] - p.getX(i), a[2] - p.getZ(i)) ? q : a))[1]);
    geometry.computeVertexNormals(); b.add(geometry, 'slate');
    const ccw = ring.reduce((s, a, i) => { const q = ring[(i + 1) % ring.length]; return s + a[0] * q[1] - q[0] * a[1]; }, 0) > 0;
    const low = Math.min(...v.map(q => q[1])) - 0.02;
    v.forEach((a, i) => {
      const q = v[(i + 1) % v.length], [s, e] = ccw ? [a, q] : [q, a]; if (Math.hypot(e[0] - s[0], e[2] - s[2]) < 0.02) return;
      const f = new Front(b, [e[0], e[2]], [s[0], s[2]]), street = f.len > 3 && Math.abs(s[2] + 18.8) < 0.1 && Math.abs(e[2] + 18.8) < 0.1;
      const n = Math.floor(f.len / 2.6), hs = street ? Array.from({length: n}, (_, k) => (k === Math.floor(n / 2) ? flat((k + 0.5) * f.len / n, 1.1, 0.1, 2.9) : flat((k + 0.5) * f.len / n, 1.1, 1.1, 2.9))) : [];
      f.wall([[0, 0], [f.len, 0], [f.len, Math.max(low, s[1] - 0.02)], [0, Math.max(low, e[1] - 0.02)]], hs, 'brick', 0, 0.18);
      for (const h of hs) if (h.y0 < 0.5) { f.patch(h.t - 0.55, h.t + 0.55, h.y0, h.y1, -0.18, 'green'); f.surround(h, 'frame', 0.12, 0.06); } else { f.glaze(h, {frame: 'frame', lights: 2, transoms: [2.3], depth: 0.18}); f.surround(h, 'frame', 0.1, 0.06); }
    });
  }
}

/** The Westertoren: brick shaft with dark sandstone quoins, the sandstone stage with the city arms, two pale lantern stages and the crown. */
function tower(b: BuildingTools) {
  const [cx, cz] = [-24.7, -2.05];
  /** The four faces of a square stage of half-width `r`: west, south, east, north. */
  const faces = (r: number) => ([[-1, -1, -1, 1], [-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1]] as const).map(([x0, z0, x1, z1]) => new Front(b, [cx + x0 * r, cz + z0 * r], [cx + x1 * r, cz + z1 * r]));
  const slab = (r: number, y0: number, y1: number, c: Col) => b.box(cx, y0, cz, 2 * r, y1 - y0, 2 * r, c);
  const small = (f: Front, m: number, gap: number, w: number, y0: number, y1: number, c: Col, arched = false) => [-1, 1].map(s => { const h = arched ? round(m + s * gap, w, y0, y1) : flat(m + s * gap, w, y0, y1); return {h, draw: (o = 0, back: Col = 'dark') => { f.face(outline(h), [], o - 0.32, back); f.surround(h, c, 0.2, 0.07, o); f.box(h.t - w / 2 - 0.25, h.t + w / 2 + 0.25, y0 - 0.2, y0, o, o + 0.12, c); }}; });
  const R = 5.55, L = 2 * R, m = R;
  faces(R).forEach((f, side) => {
    const buried = side === 2, door = round(m, 2.1, 0.12, 4.3), shown = !buried;
    const pairs = shown ? [...small(f, m, 0.62, 0.72, 6.9, 9.1, TOWER_STONE, true), ...small(f, m, 0.55, 0.65, 13.3, 14.4, TOWER_STONE)] : [];
    const niche = round(m, 3.1, 16.9, 26.2), slots = small(f, m, 1.1, 0.5, 29, 30.3, TOWER_STONE), lights = small(f, m, 1.05, 1.3, 33, 38.4, TOWER_STONE, true);
    f.wall(rect(0, L, 0, 39.7), [...(side === 0 ? [door] : []), ...(shown ? [niche] : []), ...[...pairs, ...slots, ...lights].map(p => p.h)], TOWER_BRICK, 0, 0.32);
    [...pairs, ...slots].forEach(p => p.draw()); lights.forEach(p => p.draw(0, 'bronze'));
    for (const {h} of lights) for (let y = 33.6; y < 37.7; y += 0.75) f.quad([h.t - 0.65, y, -0.06], [h.t + 0.65, y, -0.06], [h.t + 0.65, y + 0.36, -0.28], [h.t - 0.65, y + 0.36, -0.28], TOWER_STONE);
    if (shown) {
      f.blind(niche, TOWER_BRICK, 0.3); f.voussoirs(niche, TOWER_STONE, 5, 0.02, 0.6, 0.08);
      for (const y of [18.9, 22.7]) for (const s of [-1, 1]) { f.box(m + s * 0.42 - 0.38, m + s * 0.42 + 0.38, y, y + 1.4, -0.3, -0.16, 'stone'); f.patch(m + s * 0.42 - 0.22, m + s * 0.42 + 0.22, y + 0.2, y + 1.2, -0.1, 'bronze'); }
    }
    if (side === 0) { f.face(outline(door), [], -0.32, 'green'); f.box(m - 0.04, m + 0.04, 0.12, 4.2, -0.32, -0.24, 'dark'); f.surround(door, TOWER_STONE, 0.4, 0.12); f.hood(door, TOWER_STONE, 0.28, 0.22, 0.42); f.box(m - 1.6, m + 1.6, 0, 0.12, 0, 0.8, 'stone'); }
    f.box(0, side === 0 ? m - 1.46 : L, 0, 1.5, 0, 0.12, TOWER_BRICK); if (side === 0) f.box(m + 1.46, L, 0, 1.5, 0, 0.12, TOWER_BRICK);
    for (const [y0, y1] of shown ? [[15.2, 15.6], [27.5, 27.95]] : [[27.5, 27.95]]) f.box(0, L, y0, y1, 0, 0.22, TOWER_STONE);
    // toothed quoins at the corners and beside the middle bay
    for (const [y0, y1] of buried ? [[33, 39.3]] : [[1.5, 15.2], [15.6, 27.5], [27.95, 39.3]]) {
      for (const t of [0, L - 0.55]) f.box(t, t + 0.55, y0, y1, 0, 0.08, TOWER_STONE);
      for (let y = y0 + 0.2; y < y1 - 0.7; y += 1.45) {
        tooth(f, 0.55, 0.98, y, y + 0.7, 0.08, TOWER_STONE, 'right'); tooth(f, L - 0.98, L - 0.55, y, y + 0.7, 0.08, TOWER_STONE, 'left');
        for (const t of [3.05, L - 3.05]) tooth(f, t - 0.3, t + 0.3, y, y + 0.95, 0.07, TOWER_STONE, 'both');
      }
    }
  });
  const balustrade = (r: number, y: number, h: number, c: Col, n: number, ball: Col) => {
    for (const f of faces(r)) {
      const e = 2 * r; for (const s of [0, e / 2 - 0.22]) f.box(s, s + 0.45, y, y + h, -0.4, 0, TOWER_STONE);
      f.put(new T.BoxGeometry(e, 0.18, 0.34).translate(r, y + h - 0.09, -0.2), TOWER_STONE);
      for (let i = 0; i < n; i++) { const t = 0.45 + (i + 0.5) * (e - 0.9) / n; if (Math.abs(t - r) > 0.35) f.put(new T.BoxGeometry(0.2, h - 0.18, 0.2).translate(t, y + (h - 0.18) / 2, -0.2), c); }
    }
    for (const [i, j] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) b.add(new T.SphereGeometry(0.26, 8, 6), ball, cx + i * (r - 0.2), y + h + 0.2, cz + j * (r - 0.2));
  };
  slab(R + 0.2, 39.3, 39.7, TOWER_STONE); slab(R + 0.55, 39.7, 40.2, TOWER_STONE); balustrade(R + 0.4, 40.2, 1.45, 'stone', 13, TOWER_STONE);

  /** Columns grouped at the corners of a stage: one on the diagonal, one on each face. */
  const corners = (r: number, q: number, y0: number, y1: number, rad: number, c: Col) => {
    for (const [i, j] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) for (const [u, v] of [[r, r], [r, q], [q, r]]) {
      const x = cx + i * u, z = cz + j * v; b.add(new T.CylinderGeometry(rad * 0.88, rad, y1 - y0, 8, 1, true), c, x, (y0 + y1) / 2, z);
      b.box(x, y0 - 0.35, z, rad * 2.5, 0.4, rad * 2.5, c); b.box(x, y1 - 0.05, z, rad * 2.5, 0.35, rad * 2.5, c);
    }
  };
  /** An entablature that breaks forward over the corner groups. */
  const entablature = (r: number, q: number, y0: number, y1: number, c: Col, lid: Col) => {
    const h = y1 - y0; slab(r - 0.35, y0, y1 - h * 0.35, c); slab(r + 0.15, y1 - h * 0.35, y1 - 0.08, lid);
    for (const [i, j] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const k = (r + q) / 2, w = r - q; b.box(cx + i * k, y0 + 0.07, cz + j * k, w + 1.0, h * 0.6, w + 1.0, c); b.box(cx + i * (k + 0.1), y1 - h * 0.4, cz + j * (k + 0.1), w + 1.8, h * 0.4, w + 1.8, lid); }
  };

  // sandstone stage with the arms of Amsterdam
  slab(4.55, 40.2, 42.2, TOWER_STONE);
  for (const f of faces(3.7)) {
    const c = 3.7, niche = round(c, 4.0, 43.0, 50.2);
    f.wall(rect(0, 7.4, 42.2, 51.4), [niche], TOWER_STONE, 0, 0.35); f.blind(niche, TOWER_STONE, 0.35); f.hood(niche, 'stone', 0.3, 0.14, 0.02); f.box(c - 2.35, c + 2.35, 42.5, 43, 0, 0.25, TOWER_STONE);
    const oval = (rx: number, ry: number, y: number, n = 14) => Array.from({length: n}, (_, k) => [c + rx * Math.cos(2 * Math.PI * k / n), y + ry * Math.sin(2 * Math.PI * k / n)] as P2);
    f.slab(oval(1.45, 1.75, 45.3), -0.35, -0.05, 'blue'); f.slab([[c - 0.85, 46.5], [c - 0.85, 45], [c - 0.45, 44.1], [c, 43.75], [c + 0.45, 44.1], [c + 0.85, 45], [c + 0.85, 46.5]], -0.05, 0.1, 'red');
    f.patch(c - 0.32, c + 0.32, 44.1, 46.5, 0.16, 'bronze');
    for (const y of [44.65, 45.3, 45.95]) for (const s of [-1, 1]) f.face([[c - s * 0.24 - 0.08, y - 0.24], [c - s * 0.24 + 0.08, y - 0.24], [c + s * 0.24 + 0.08, y + 0.24], [c + s * 0.24 - 0.08, y + 0.24]], [], 0.22, 'stone');
    f.slab([[c - 0.85, 46.75], [c + 0.85, 46.75], [c + 1.05, 47.7], [c + 0.5, 48.15], [c, 48.5], [c - 0.5, 48.15], [c - 1.05, 47.7]], -0.35, 0.12, 'gold'); f.face(oval(0.13, 0.13, 48.75, 8), [], 0.0, 'gold');
    f.dentils(c - 2.1, c + 2.1, 50.95, 51.3, 0.35, 0.6, 0.1, 'gold');
  }
  corners(4.15, 3.0, 42.6, 51.2, 0.44, TOWER_STONE); entablature(4.7, 3.1, 51.4, 53.6, TOWER_STONE, TOWER_STONE);
  for (const [i, j] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const x = cx + i * 4.55, z = cz + j * 4.55; b.box(x, 53.6, z, 0.7, 0.5, 0.7, TOWER_STONE); b.add(new T.SphereGeometry(0.62, 10, 7), 'blue', x, 54.65, z); b.add(new T.CylinderGeometry(0.16, 0.22, 0.45, 6), 'gold', x, 55.4, z); }

  // clock and bell stage
  slab(3.75, 53.6, 54.4, LANTERN);
  for (const f of faces(2.95)) {
    const c = 2.95, bells = [-1, 1].map(s => round(c + s * 0.78, 1.15, 58.7, 62.3));
    f.wall(rect(0, 5.9, 54.4, 62.8), bells, LANTERN, 0, 0.35);
    for (const h of bells) { f.face(outline(h), [], -0.35, 'dark'); f.surround(h, 'stone', 0.14, 0.07); f.slab([[h.t - 0.42, 59.0], [h.t + 0.42, 59.0], [h.t + 0.26, 59.8], [h.t - 0.26, 59.8]], -0.35, -0.15, 'copper'); }
    f.hood(round(c, 3.0, 60, 62.75), 'stone', 0.16, 0.12, 0);
    f.box(c - 1.7, c + 1.7, 54.4, 57.8, 0, 0.95, 'stone'); f.box(c - 1.5, c + 1.5, 54.6, 57.6, 0.95, 1.03, 'red');
    f.slab([[c - 1.95, 57.8], [c + 1.95, 57.8], [c, 58.65]], 0, 1.05, LANTERN);
    const ring = (q: number) => Array.from({length: 20}, (_, k) => [c + q * Math.cos(k * Math.PI / 10), 56.1 + q * Math.sin(k * Math.PI / 10)] as P2);
    f.face(ring(1.42), [ring(1.3)], 1.09, 'gold'); f.face(ring(0.62), [ring(0.54)], 1.09, 'gold');
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, d: P2 = [Math.sin(a), Math.cos(a)], w = 0.11; f.face([[c + d[0] * 1.2 + d[1] * w, 56.1 + d[1] * 1.2 - d[0] * w], [c + d[0] * 1.2 - d[1] * w, 56.1 + d[1] * 1.2 + d[0] * w], [c + d[0] * 0.8 - d[1] * w, 56.1 + d[1] * 0.8 + d[0] * w], [c + d[0] * 0.8 + d[1] * w, 56.1 + d[1] * 0.8 - d[0] * w]], [], 1.09, 'gold'); }
    f.patch(c - 0.09, c + 0.09, 56.0, 57.2, 1.14, 'gold'); f.patch(c - 0.1, c + 0.85, 56.01, 56.19, 1.14, 'gold');
  }
  corners(3.45, 2.6, 54.8, 62.6, 0.36, LANTERN); entablature(3.95, 2.7, 62.8, 65.2, LANTERN, TOWER_STONE); balustrade(3.9, 65.2, 1.15, 'stone', 10, TOWER_STONE);
  // upper lantern
  slab(3.0, 65.2, 66.7, LANTERN);
  for (const f of faces(2.25)) {
    const c = 2.25, open = [-1, 1].map(s => round(c + s * 0.6, 0.85, 67.5, 71)); f.wall(rect(0, 4.5, 66.7, 71.5), open, LANTERN, 0, 0.35);
    for (const h of open) { f.face(outline(h), [], -0.35, 'dark'); f.surround(h, 'stone', 0.12, 0.07); } f.hood(round(c, 2.3, 70, 71.6), 'stone', 0.14, 0.12, 0);
  }
  corners(2.7, 2.05, 67, 71.4, 0.28, LANTERN); entablature(3.15, 2.1, 71.5, 73.9, LANTERN, TOWER_STONE);

  // the imperial crown
  b.add(new T.CylinderGeometry(1.75, 1.95, 0.7, 14), TOWER_STONE, cx, 74.2, cz); b.add(new T.CylinderGeometry(1.95, 1.8, 0.55, 14), 'gold', cx, 74.8, cz);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = cx + 1.9 * Math.sin(a), z = cz + 1.9 * Math.cos(a); b.add(new T.ConeGeometry(0.38, 1.0, 5), 'gold', x, 75.4, z); b.add(new T.OctahedronGeometry(0.2), 'red', x, 75.95, z); }
  b.add(new T.SphereGeometry(2.15, 14, 7, 0, Math.PI * 2, 0, Math.PI * 0.62), 'blue', cx, 76.75, cz);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) { const a = i * Math.PI / 4, u = (j - 1.2) * Math.PI / 11; b.add(new T.OctahedronGeometry(0.33), 'gold', cx + 2.2 * Math.cos(u) * Math.sin(a), 76.75 + 2.2 * Math.sin(u), cz + 2.2 * Math.cos(u) * Math.cos(a)); }
  b.add(new T.CylinderGeometry(0.45, 0.7, 0.5, 8), 'gold', cx, 79.05, cz); b.add(new T.SphereGeometry(0.72, 10, 6), 'gold', cx, 79.9, cz);
  b.box(cx, 80.5, cz, 0.14, 5.8, 0.14, 'gold'); b.box(cx, 83, cz, 0.13, 0.16, 2.3, 'gold'); b.box(cx, 83, cz, 2.3, 0.15, 0.12, 'gold');
  const cock: P2[] = [[-0.75, 86.25], [0.3, 86.05], [0.75, 86.5], [0.85, 87], [0.45, 86.7], [-0.2, 86.6], [-0.85, 86.95]], vane = new Front(b, [cx - 1, cz], [cx + 1, cz]);
  vane.prism(cock.map(([t, y]) => [t + 1, y] as P2), -0.05, 0.05, 'gold');
}

/** The brick house south of the tower (Prinsengracht 279, BAG 0363100012174220): two storeys, white sashes, a hipped slate roof. */
function sextonsHouse(b: BuildingTools) {
  const x0 = -29.8, x1 = -20.55, z0 = 3.62, z1 = 14.45, H = 7.1;
  const sash = (f: Front, h: Hole) => { f.glaze(h, {frame: 'frame', lights: 3, transoms: [1, 2, 3].map(k => h.y0 + (h.y1 - h.y0) * k / 4), bar: 0.08, depth: 0.16}); f.surround(h, 'frame', 0.13, 0.05); f.box(h.t - h.w / 2 - 0.2, h.t + h.w / 2 + 0.2, h.y0 - 0.16, h.y0, 0, 0.12, 'stone'); };
  const west = new Front(b, [x0, z0], [x0, z1]), south = new Front(b, [x0, z1], [x1, z1]), east = new Front(b, [x1, z1], [x1, 12.9]);
  for (const [f, ts, door] of [[west, [1.6, 4.2, 6.8, 9.3], 4.2], [south, [1.6, 4.6, 7.6], -1]] as [Front, number[], number][]) {
    const low = ts.map(t => (t === door ? flat(t, 1.25, 0.15, 3.35) : flat(t, 1.35, 1.0, 3.35))), up = ts.map(t => flat(t, 1.35, 4.35, 6.3));
    f.wall(rect(0, f.len, 0, H), [...low, ...up], 'brick', 0, 0.16);
    for (const h of [...low, ...up]) if (h.t === door && h.y0 < 0.5) { f.patch(h.t - 0.62, h.t + 0.62, 0.15, 2.55, -0.16, 'green'); f.patch(h.t - 0.62, h.t + 0.62, 2.55, 3.35, -0.16, 'glass'); f.box(h.t - 0.62, h.t + 0.62, 2.5, 2.62, -0.16, -0.06, 'frame'); f.surround(h, 'frame', 0.18, 0.07); f.box(h.t - 0.9, h.t + 0.9, 0, 0.15, 0, 0.5, 'stone'); } else sash(f, h);
    f.box(0, f.len, 0, 0.5, 0, 0.06, 'stone'); f.run([[0, H - 0.4], [0.12, H - 0.4], [0.34, H - 0.1], [0.34, H], [0, H]], 0, f.len, 'frame');
  }
  east.wall(rect(0, east.len, 0, H), [], 'brick'); east.run([[0, H - 0.4], [0.12, H - 0.4], [0.34, H - 0.1], [0.34, H], [0, H]], 0, east.len, 'frame');
  const g = 0.34, top = 9.9, a = x0 + 3.2, c = x1 - 1.2, e = z0, n = z1 - 3.2;
  const u = H + 0.06; roof(b, [[x0 - g, u, e], [x0 - g, u, z1 + g], [a, top, n], [a, top, e]], 'slate'); roof(b, [[x0 - g, u, z1 + g], [x1 + g, u, z1 + g], [c, top, n], [a, top, n]], 'slate');
  roof(b, [[x1 + g, u, z1 + g], [x1 + g, u, e], [c, top, e], [c, top, n]], 'slate'); roof(b, [[a, top, e], [a, top, n], [c, top, n], [c, top, e]], 'slate');
  b.add(upwardRoofPlane(new T.Shape([[x0 - g, e], [x1 + g, e], [x1 + g, z1 + g], [x0 - g, z1 + g]].map(p => new T.Vector2(...p as P2))), u), 'slate');
  for (const [f, t] of [[south, 4.6], [west, 6.8]] as [Front, number][]) {
    const h = flat(t, 1.1, 7.95, 9.0), ring = rect(t - 0.8, t + 0.8, 7.5, 9.2);
    f.box(t - 0.8, t + 0.8, 7.5, 9.2, -2.6, -0.62, 'stone'); f.wall(ring, [h], 'stone', -0.48, 0.14); f.rim(ring, -0.62, -0.48, 'stone'); f.face(outline(h), [], -0.56, 'glass'); f.box(t - 0.95, t + 0.95, 9.2, 9.35, -2.7, -0.3, 'stone');
  }
}

/** The brick house north of the tower (BAG 0363100012174222): two tall sashes over four barred cellar lights, a hipped slate roof, and beside it
 * the stone gate with a pediment and a relief in its arch (panoramas recording_2025-06-16_04-42-37_03169 and _03171). */
function vestryHouse(b: BuildingTools) {
  const x0 = -29.65, x1 = -22.7, zg = -19.05, z0 = -16.0, z1 = -7.76, H = 6.7, G = 4.1;
  const west = new Front(b, [x0, z0], [x0, z1]), north = new Front(b, [x1, z0], [x0, z0]), east = new Front(b, [x1, z1], [x1, z0]);
  const tall = [2.4, 6.75].map(t => flat(t, 1.45, 3.2, 6.05)), low = [1.4, 3.4, 5.3, 7.3].map(t => flat(t, 0.8, 0.7, 1.95));
  west.wall(rect(0, west.len, 0, H), [...tall, ...low], 'brick', 0, 0.16);
  for (const h of tall) { west.glaze(h, {frame: 'frame', lights: 4, transoms: [1, 2, 3, 4].map(k => h.y0 + (h.y1 - h.y0) * k / 5), bar: 0.06, depth: 0.16}); west.surround(h, 'frame', 0.12, 0.05); west.box(h.t - 0.9, h.t + 0.9, h.y0 - 0.14, h.y0, 0, 0.1, 'stone'); }
  for (const h of low) { west.glaze(h, {frame: 'dark', lights: 4, bar: 0.05, depth: 0.16}); west.surround(h, 'frame', 0.13, 0.05); }
  north.wall(rect(0, north.len, 0, H), [], 'brick'); east.wall(rect(0, east.len, 0, H), [], 'brick');
  for (const f of [west, north, east]) f.run([[0, H - 0.42], [0.12, H - 0.42], [0.4, H - 0.12], [0.4, H], [0, H]], 0, f.len, 'frame');
  const u = H + 0.03, g = 0.4, top = 8.9, a = x0 + 2.6, c = x1 - 2.6, n = z0 + 2.6;
  roof(b, [[x0 - g, u, z0 - g], [x0 - g, u, z1], [a, top, z1], [a, top, n]], 'slate'); roof(b, [[x1 + g, u, z0 - g], [x1 + g, u, z1], [c, top, z1], [c, top, n]], 'slate');
  roof(b, [[x0 - g, u, z0 - g], [x1 + g, u, z0 - g], [c, top, n], [a, top, n]], 'slate'); roof(b, [[a, top, n], [a, top, z1], [c, top, z1], [c, top, n]], 'slate');
  b.add(upwardRoofPlane(new T.Shape([[x0 - g, z0 - g], [x1 + g, z0 - g], [x1 + g, z1], [x0 - g, z1]].map(p => new T.Vector2(...p as P2))), u - 0.02), 'slate');
  const d = flat(4.6, 0.9, 7.35, 8.3), ring = rect(3.95, 5.25, 7.0, 8.5); // the roof window over the gate
  north.box(3.95, 5.25, 7.0, 8.5, -2.4, -0.64, 'frame'); north.wall(ring, [d], 'frame', -0.5, 0.14); north.rim(ring, -0.64, -0.5, 'frame'); north.face(outline(d), [], -0.58, 'glass'); north.box(3.8, 5.4, 8.5, 8.62, -2.5, -0.35, 'frame');

  // the gate: a low brick bay behind; door, arch with the relief, pilasters, entablature and pediment in front
  const gate = new Front(b, [x0, zg], [x0, z0]), m = gate.len / 2, door = flat(m, 1.35, 0.12, 2.7), arch = round(m, 1.45, 2.85, 3.62);
  gate.wall(rect(0, gate.len, 0, G), [door, arch], 'stone', 0, 0.2);
  gate.face(outline(door), [], -0.2, 'green'); gate.box(m - 0.03, m + 0.03, 0.15, 2.65, -0.2, -0.14, 'dark');
  gate.face(outline(arch), [], -0.2, 'greyBrick'); for (const [t, w, y] of [[-0.45, 0.16, 3.2], [-0.2, 0.18, 3.35], [0.08, 0.18, 3.38], [0.34, 0.18, 3.25]]) gate.box(m + t, m + t + w, 2.88, y, -0.2, -0.1, 'stone');
  for (const s of [-1, 1]) { const t = m + s * 1.15; gate.box(t - 0.24, t + 0.24, 0.45, 3.75, 0, 0.16, 'stone'); gate.box(t - 0.32, t + 0.32, 0, 0.45, 0, 0.24, 'stone'); gate.box(t - 0.32, t + 0.32, 3.55, 3.75, 0, 0.24, 'stone'); }
  gate.box(0.05, gate.len - 0.05, 3.75, 4.2, 0, 0.2, 'stone'); gate.box(-0.1, gate.len, 4.2, 4.38, -0.3, 0.42, 'stone'); gate.prism([[-0.1, 4.38], [gate.len, 4.38], [m, 5.05]], -0.3, 0.36, 'stone');
  gate.box(m - 0.95, m + 0.95, 0, 0.12, 0, 0.35, 'stone');
  const side = new Front(b, [x1, zg], [x0, zg]), back = new Front(b, [x1, z0], [x1, zg]); side.wall(rect(0, side.len, 0, G), [], 'brick'); back.wall(rect(0, back.len, 0, G), [], 'brick');
  roof(b, [[x0, G, zg], [x0, G, z0], [x1, G, z0], [x1, G, zg]], 'slate');
}
