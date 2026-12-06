import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {getSink, leanSlab, roofHeightAt, ledgeStrip, poly, put, ringFrame, setSink, slab, facePanel, type Frame} from './nearbar-kit';
import {cornice, scrollPlate, urn} from './canal-front-kit';
import {speklagen, type BandOpening} from '../../src/canalRecall/landmarks/speklagen';
import {relievingArches} from '../../src/canalRecall/landmarks/relievingArches';
import {steppedGable} from '../../src/canalRecall/landmarks/steppedGable';
import {scrollStepGable} from '../../src/canalRecall/landmarks/scrollStepGable';
import {domeProfile} from '../../src/canalRecall/landmarks/roundTower';
import source from './hotel-arena-footprints.json';

/**
 * HOTEL ARENA, 's-Gravesandestraat 51, Oost (BAG pand 0363100012236788, BAG year 1890): the former Sint Elisabeth Gesticht /
 * R.K. Jongensweeshuis, a Dutch neo-Renaissance orphanage of red brick with cream sandstone bands (speklagen), built from
 * 1886 round two courtyards, a hotel since the 1980s, with a glass-topped wing and glass restaurant pavilions added on the
 * park side.
 *
 * Massing: the 3DBAG LoD2.2 shell as scanned (wings with slate hipped roofs, eaves 12-13.8 m; the two pavilions on the
 * Mauritskade with gable walls to 21.7 m; the 23 m crossing blocks; the 6 m restaurant pavilions; the 18 m south-west wing).
 * The street fronts read from the Gemeente Amsterdam panoramas (CC BY 4.0): the leaf-off 2021-12-22 run along the Mauritskade
 * (TMX7316010203-002330_pano_0000_000036 to _000057) for the pavilions, the centre and the turrets, and the rectified wall crops
 * of the 2025 runs (staging/pand-reference-walls/0363100012236788, w04-w08 at 50 px/m) for the storey heights and the window
 * rhythm of the wings; the 1912 photograph and the RCE photographs on Commons for the gable ornament and the ridge turret.
 * t is metres along a facade-ring edge from the viewer's left (ringFrame); y is metres above the ground.
 */
type Src = {facadeRing: number[][]; surfaces: Surface[]};
const src = source as unknown as Src;
const ring = src.facadeRing;
const N = ring.length;

let B: BuildingTools;

// ---- storeys (w08-340, 50 px/m: the east wing; the others match within a course) ----
/** Natural-stone plinth top. */
const PLINTH = 1.25;
/** Ground-storey windows: sill and head; the relieving arch springs from the head. */
const G0 = 1.75, G1 = 4.75;
/** First-storey windows. */
const F0 = 7.3, F1 = 10.35;
/** The floor band (a broad sandstone course) and the first-floor sill band. */
const FLOOR_BAND = 5.95, SILL_BAND = 6.95;

/** Wall top (highest wall vertex on the edge) and eaves (lowest roof vertex along it) of ring edge i, from the 3DBAG shell. */
function edgeHeights(i: number): {top: number; eaves: number} {
  const a = ring[i], c = ring[(i + 1) % N], L2 = (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2;
  const onEdge = (p: number[], lo: number, hi: number, tol: number) => {
    const u = ((p[0] - a[0]) * (c[0] - a[0]) + (p[2] - a[1]) * (c[1] - a[1])) / L2;
    const dx = p[0] - a[0] - u * (c[0] - a[0]), dz = p[2] - a[1] - u * (c[1] - a[1]);
    return u >= lo && u <= hi && Math.hypot(dx, dz) < tol;
  };
  let top = 0, eaves = Infinity;
  for (const s of src.surfaces) {
    const r = s.rings[0];
    if (s.type === 'WallSurface' && r.every(p => onEdge(p, -0.01, 1.01, 0.15))) for (const p of r) top = Math.max(top, p[1]);
    if (s.type === 'RoofSurface') for (const p of r) if (onEdge(p, 0.05, 0.95, 0.4)) eaves = Math.min(eaves, p[1]);
  }
  return {top, eaves: Number.isFinite(eaves) ? Math.min(eaves, top || eaves) : top};
}

/** The 3DBAG wall polygons lying on ring edge i, in that edge's (t, y) as ringFrame reads it. */
function edgePolys(i: number): [number, number][][] {
  const a = ring[i], c = ring[(i + 1) % N], L2 = (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2, f = ringFrame(ring, i).f;
  const off = (p: number[]) => { const u = ((p[0] - a[0]) * (c[0] - a[0]) + (p[2] - a[1]) * (c[1] - a[1])) / L2; return Math.hypot(p[0] - a[0] - u * (c[0] - a[0]), p[2] - a[1] - u * (c[1] - a[1])); };
  const out: [number, number][][] = [];
  for (const s of src.surfaces) if (s.type === 'WallSurface' && s.rings[0].every(p => off(p) < 0.15)) out.push(s.rings[0].map(p => [(p[0] - f.origin[0]) * f.tangent[0] + (p[2] - f.origin[1]) * f.tangent[1], p[1]]));
  return out;
}
const inPoly = (r: [number, number][], t: number, y: number) => {
  let inside = false;
  for (let k = 0, j = r.length - 1; k < r.length; j = k++) if ((r[k][1] > y) !== (r[j][1] > y) && t < (r[j][0] - r[k][0]) * (y - r[k][1]) / (r[j][1] - r[k][1]) + r[k][0]) inside = !inside;
  return inside;
};
/** Whether the scanned wall stands behind the whole rectangle (grown by m) - so no window hangs past a roof or a lower wall. */
const covered = (polys: [number, number][][], t0: number, t1: number, y0: number, y1: number, m = 0.35) =>
  [[t0 - m, y0 - m], [t1 + m, y0 - m], [t1 + m, y1 + m], [t0 - m, y1 + m], [(t0 + t1) / 2, y1 + m]].every(([t, y]) => polys.some(r => inPoly(r, t, y)));

// ---- kit ----------------------------------------------------------------------------------------------------------------

type Wall = {f: Frame; len: number; ops: BandOpening[]};
const wall = (i: number): Wall => { const {f, len} = ringFrame(ring, i); return {f, len, ops: []}; };

/** A long front panel or ledge strip in pieces of at most 10 m: an open strip's boundary loop stays under the holes gate's 30 m. */
function panelRun(f: Frame, t0: number, t1: number, y: number, h: number, colour: string, out: number) {
  const n = Math.ceil((t1 - t0) / 10), L = (t1 - t0) / n;
  for (let j = 0; j < n; j++) facePanel(B, f, t0 + L * (j + 0.5), y, L - 0.03, h, colour, out);
}
function stripRun(f: Frame, t0: number, t1: number, y: number, h: number, d: number, colour: string, out = 0) {
  const n = Math.ceil((t1 - t0) / 10), L = (t1 - t0) / n;
  for (let j = 0; j < n; j++) ledgeStrip(B, f, t0 + L * (j + 0.5), y, L - 0.02, h, d, colour, out);
}

/** Front-only polygon (a ShapeGeometry): carved or brick relief whose sides are never read; `out` in front of the wall. */
function facePoly(f: Frame, t: number, y: number, pts: [number, number][], colour: string, out: number) {
  const g = new T.ShapeGeometry(new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))));
  g.translate(0, 0, out);
  put(B, f, g, t, y, 0, colour);
}

/**
 * The Arena window: a cream timber cross window (kruisvenster: a mullion and a transom at 70 % of the height) on a frame
 * plate, a sandstone sill; the window-set-in pass sets glass, bars and plate into the brick with reveals.
 */
function crossWin(w: Wall, t: number, y0: number, y1: number, width: number, o: {transom?: boolean; mullion?: boolean; out?: number} = {}) {
  const h = y1 - y0, out = o.out ?? 0, fw = 0.11;
  slab(B, w.f, t, y0, width, h, 0.09, 'glass', out);
  // the cream frame and its cross: thin front panels over the glass edge, inside the opening, so they move with it when set in
  for (const [dt, dy, ww, hh] of [[-(width - fw) / 2, 0, fw, h], [(width - fw) / 2, 0, fw, h], [0, 0, width - 2 * fw, fw], [0, h - fw, width - 2 * fw, fw]] as [number, number, number, number][]) facePanel(B, w.f, t + dt, y0 + dy, ww, hh, 'white', out + 0.13);
  if (o.mullion !== false) facePanel(B, w.f, t, y0 + fw, 0.1, h - 2 * fw, 'white', out + 0.131);
  if (o.transom !== false) facePanel(B, w.f, t, y0 + h * 0.7, width - 2 * fw, 0.1, 'white', out + 0.132);
  // the sill: its top level with the opening's foot and not sunk, so it meets the set-in reveal at the wall face instead of
  // lying a few centimetres under it (a z-fight band)
  const k0 = getSink(); setSink(0);
  leanSlab(B, w.f, t, y0 - 0.13, width + 0.3, 0.13, 0.12, 'sandstone', out);
  setSink(k0, true);
  w.ops.push({t0: t - width / 2 - 0.15, t1: t + width / 2 + 0.15, y0: y0 - 0.16, y1: y1});
}

/** Segmental arch band, front face only (6 segments). */
function archFace(w: Wall, t: number, y: number, chord: number, rise: number, th: number, colour: string, out = 0.03) {
  const R = (chord * chord / 4 + rise * rise) / (2 * rise), n = 6, pts: [number, number][] = [];
  const yo = (x: number) => rise - R + Math.sqrt(R * R - x * x);
  for (let k = 0; k <= n; k++) { const x = -chord / 2 + chord * k / n; pts.push([x, yo(x)]); }
  const Ro = R + th;
  for (let k = n; k >= 0; k--) { const a0 = Math.asin((chord / 2) / R), a = -a0 + 2 * a0 * k / n; pts.push([Ro * Math.sin(a), rise - R + Ro * Math.cos(a)]); }
  facePoly(w.f, t, y, pts, colour, out);
}
/**
 * A row of windows with the Arena's heads: each under a brick segmental relieving arch on sandstone springers with a sandstone
 * keystone (w04, w05, w08), the brick tympanum over the head.
 */
function windowRow(w: Wall, ts0: number[], y0: number, y1: number, width: number, o: {rise?: number; keys?: boolean; polys?: [number, number][][]} = {}) {
  const ts = o.polys ? ts0.filter(t => covered(o.polys!, t - width / 2, t + width / 2, y0 - 0.2, y1 + (o.rise ?? 0.42) + 0.3, 0.8)) : ts0;
  if (!ts.length) return;
  for (const t of ts) crossWin(w, t, y0, y1, width);
  const rise = o.rise ?? 0.42;
  const {arches, springers} = relievingArches({centres: ts, width: width + 0.1, springY: y1 + 0.02, rise, thickness: 0.3, springer: {width: 0.32, height: 0.3, peak: 0.12, drop: 0.08}});
  for (const a of arches) {
    archFace(w, a.centre, a.springY, a.chord, a.rise, a.thickness, 'brick', 0.09);
    if (o.keys !== false) slab(B, w.f, a.centre, a.springY + a.rise - 0.05, 0.3, 0.42, 0.2, 'sandstone');
    w.ops.push({t0: a.centre - a.chord / 2 - 0.3, t1: a.centre + a.chord / 2 + 0.3, y0: a.springY, y1: a.springY + a.rise + 0.35});
  }
  for (const s of springers) facePoly(w.f, s.centre, s.y, s.outline, 'sandstone', 0.19);
}

/** Speklagen: sandstone courses between t0 and t1, broken at the wall's registered openings (pieces of at most 12 m). */
function bands(w: Wall, ys: number[], o: {t0?: number; t1?: number; h?: number; d?: number} = {}) {
  const runs = speklagen({t0: o.t0 ?? 0.1, t1: o.t1 ?? w.len - 0.1, bands: ys.map(y => ({y, h: o.h ?? 0.16})), openings: w.ops, gap: 0.03});
  for (const r of runs) {
    if (r.t1 - r.t0 < 0.15) continue;
    const n = Math.ceil((r.t1 - r.t0) / 10), L = (r.t1 - r.t0) / n;
    for (let j = 0; j < n; j++) ledgeStrip(B, w.f, r.t0 + L * (j + 0.5), r.y, L - 0.02, r.h, o.d ?? 0.09, 'sandstone');
  }
}

/** Plinth of grey natural stone, the floor band, and the cornice with its consoles under the eaves. */
function frame(w: Wall, eaves: number, o: {consoles?: boolean; t0?: number; t1?: number} = {}) {
  // the runs reach 0.12 m past the edge's ends: an end cap flush with the neighbouring wall would z-fight with it
  const t0 = (o.t0 ?? 0) - 0.12, t1 = (o.t1 ?? w.len) + 0.12, c = (t0 + t1) / 2, L = t1 - t0;
  slab(B, w.f, c, 0, L, PLINTH, 0.1, 'stone');
  stripRun(w.f, t0, t1, PLINTH, 0.14, 0.16, 'sandstone');
  const ct = eaves - 0.55;
  cornice(B, w.f, t0, t1, ct, {h: 0.5, proj: 0.38, col: 'sandstone'});
  if (o.consoles !== false) for (let t = t0 + 0.6; t <= t1 - 0.5; t += 1.15) leanSlab(B, w.f, t, ct - 0.34, 0.16, 0.34, 0.22, 'sandstone');
}

/** Axes laid out evenly along an edge: n = floor((len - 2 margin) / pitch) + 1, centred. */
function axes(len: number, pitch: number, margin = 1.3): number[] {
  const n = Math.max(1, Math.floor((len - 2 * margin) / pitch) + 1), span = (n - 1) * pitch, t0 = (len - span) / 2;
  return Array.from({length: n}, (_, k) => t0 + k * pitch);
}

/** A slate dormer with a cream timber light and a little sandstone pediment, set back on the roof slope over axis t. */
function dormer(w: Wall, t: number, eaves: number, o: {w?: number; h?: number; back?: number} = {}) {
  const dw = o.w ?? 1.15, dh = o.h ?? 1.35, back = o.back ?? 0.5, y = eaves + 0.8;
  slab(B, w.f, t, y, dw - 0.2, dh - 0.12, 1.9, 'slate', -back - 1.9);
  // the cream-painted timber front with its light drawn as a dark slate panel: a dormer light behind the roof's eaves line
  // is hidden from the openings gate's rays, which read it as glass buried in the roof
  slab(B, w.f, t, y, dw, dh, 0.1, 'sandstone', -back);
  slab(B, w.f, t, y + 0.25, dw - 0.4, dh - 0.5, 0.1, 'slate', -back + 0.1);
  poly(B, w.f, t, y + dh, [[-dw / 2 - 0.08, 0], [dw / 2 + 0.08, 0], [0, 0.5]], 0.12, 'sandstone', -back - 0.02);
  poly(B, w.f, t, y + dh - 0.12, [[-dw / 2 + 0.1, 0], [dw / 2 - 0.1, 0], [0, 0.45]], 1.9, 'slate', -back - 2.04);
}

/** An obelisk pinnacle on a cube base (the gables' shoulders). */
function pinnacle(f: Frame, t: number, y: number, h: number, out: number) {
  slab(B, f, t, y, 0.36, 0.3, 0.36, 'sandstone', out - 0.18);
  put(B, f, new T.ConeGeometry(0.15, h - 0.42, 4).rotateY(Math.PI / 4).translate(0, (h - 0.42) / 2, 0), t, y + 0.3, out, 'sandstone');
  put(B, f, new T.SphereGeometry(0.08, 6, 4).translate(0, 0, 0), t, y + h - 0.06, out, 'sandstone');
}

// ---- the Mauritskade front -----------------------------------------------------------------------------------------------

/** A wing front: the rhythm of w08 (axes 3.9 m apart), two storeys, bands, cornice and a dormer over every other axis. */
/** Wing eaves read from the rectified crops (the 3DBAG roof edge dips to the lower roofs at the wing ends). */
const WING_EAVES: Record<number, number> = {97: 12.2, 73: 12.6, 54: 12.5};
function wingFront(i: number, o: {pitch?: number; dormers?: boolean; margin?: number} = {}) {
  const w = wall(i), eaves = WING_EAVES[i] ?? edgeHeights(i).eaves, ts = axes(w.len, o.pitch ?? 3.9, o.margin ?? 1.2);
  windowRow(w, ts, G0, G1, 1.5);
  windowRow(w, ts, F0, Math.min(F1, eaves - 1.6), 1.5, {rise: 0.36});
  frame(w, eaves);
  bands(w, [2.55, 3.4, 4.2, SILL_BAND, 8.3, 9.3, eaves - 1.25]);
  stripRun(w.f, 0, w.len, FLOOR_BAND - 0.05, 0.3, 0.14, 'sandstone');
  // dormers only where the slope runs on behind them (not over the hipped ends)
  const roofAt = (t: number, back: number) => { const x = w.f.origin[0] + w.f.tangent[0] * t - w.f.n[0] * back, z = w.f.origin[1] + w.f.tangent[1] * t - w.f.n[1] * back; return roofHeightAt(src.surfaces, x, z) ?? 0; };
  const polys = edgePolys(i);
  const fits = (t: number) => !covered(polys, t - 0.7, t + 0.7, eaves + 0.6, eaves + 1.2, 0) && [t - 0.7, t + 0.7].every(u => roofAt(u, 2.6) > eaves + 2.2 && roofAt(u, 0.6) < eaves + 1.0 && roofAt(u, 0.6) > eaves - 0.5);
  if (o.dormers !== false) ts.forEach((t, k) => { if ((k % 2 === 1 || ts.length <= 2) && fits(t)) dormer(w, t, eaves); });
  return w;
}

/**
 * A pavilion: two wide axes, blind niches at the corners, a heavier cornice, and the stepped gable with scrolls and obelisk
 * pinnacles over it (scrollStepGable), three attic lights in its lowest tier and a pediment with a finial on top. The 3DBAG gable
 * wall rises from 13.8 m to its 21.7 m apex; the gable front stands 0.2 m proud of it.
 */
function pavilion(i: number) {
  // eaves: the 3DBAG gable wall's corner tops (13.7-13.9 m); its 21.7 m apex is the gable's
  const w = wall(i), eaves = 13.8, L = w.len, ts = [L * 0.29, L * 0.71];
  windowRow(w, ts, G0, G1 + 0.3, 1.9, {rise: 0.5});
  windowRow(w, ts, F0, F1 + 0.3, 1.9, {rise: 0.45});
  for (const t of [0.85, L - 0.85]) for (const [y0, y1] of [[2.3, 4.6], [7.6, 10.2]]) {
    // the corner niches: a sandstone-framed blind panel with a shell head
    slab(B, w.f, t, y0, 0.62, y1 - y0, 0.2, 'sandstone');
    slab(B, w.f, t, y0 + 0.08, 0.42, y1 - y0 - 0.3, 0.09, 'brick', 0.2);
    poly(B, w.f, t, y1, [[-0.36, 0], [0.36, 0], [0, 0.3]], 0.08, 'sandstone');
  }
  frame(w, eaves);
  bands(w, [2.55, 3.4, 4.2, SILL_BAND, 8.3, 9.3, 11.2, 12.0]);
  stripRun(w.f, 0, L, FLOOR_BAND - 0.05, 0.3, 0.14, 'sandstone');
  // the gable
  const y0 = eaves + 0.05, c = L / 2, out = 0.2;
  const g = steppedGable({width: L - 0.5, y0, stepsPerSide: 2, rise: [2.3, 2.3, 2.0], run: [1.75, 1.55], coping: 0.16, overhang: 0.08});
  // its brick body: the tiers, extruded back 0.9 m so the roof behind meets it
  for (const tr of g.tiers) slab(B, w.f, c + (tr.t0 + tr.t1) / 2, tr.y0, tr.t1 - tr.t0, tr.y1 - tr.y0, 0.9 + out, 'brick', -0.9);
  for (const cp of g.copings) slab(B, w.f, c + (cp.t0 + cp.t1) / 2, cp.y, cp.t1 - cp.t0, cp.h, 0.3, 'sandstone', out - 0.04);
  const {scrolls, pinnacles} = scrollStepGable(g, {band: 0.4, maxBand: 0.42});
  for (const s of scrolls) scrollPlate(B, w.f, c + s.footT, s.footY, s.w, s.h, s.th, (-s.side) as -1 | 1, 0.12, 'sandstone', out);
  for (const p of pinnacles) pinnacle(w.f, c + p.t, p.y, 1.3, out + 0.12);
  // the eaves shoulders: pinnacles at the gable's foot corners
  for (const t of [0.35, L - 0.35]) pinnacle(w.f, t, y0, 1.6, out + 0.1);
  // three attic lights in the lowest tier and a round light (oculus) in the middle tier, sandstone bands across
  const gw: Wall = {f: w.f, len: L, ops: []};
  for (const dt of [-2.0, 0, 2.0]) crossWin(gw, c + dt, y0 + 0.45, y0 + 1.95, 0.95, {transom: false, out});
  for (const tr of g.tiers.slice(0, 2)) ledgeStrip(B, w.f, c + (tr.t0 + tr.t1) / 2, tr.y0 + 0.02, tr.t1 - tr.t0 - 0.1, 0.16, 0.1, 'sandstone', out);
  const mid = g.tiers[1], top = g.tiers[2];
  put(B, w.f, new T.CylinderGeometry(0.55, 0.55, 0.08, 14).rotateX(Math.PI / 2).translate(0, 0, 0.04), c, (mid.y0 + mid.y1) / 2, out, 'sandstone');
  put(B, w.f, new T.CylinderGeometry(0.38, 0.38, 0.06, 14).rotateX(Math.PI / 2).translate(0, 0, 0.03), c, (mid.y0 + mid.y1) / 2, out + 0.08, 'dark');
  // crowning pediment on the top tier and the finial
  poly(B, w.f, c, g.top, [[-(top.t1 - top.t0) / 2 - 0.1, 0], [(top.t1 - top.t0) / 2 + 0.1, 0], [0, 0.7]], 0.3, 'sandstone', out - 0.05);
  urn(B, w.f, c, g.top + 0.62, 0.9, 'sandstone', out - 0.1, true);
  return w;
}

/** The centre: its two flank bays (edges 93 and 77) and the entrance risalit between them. */
function centre() {
  for (const i of [93, 77]) {
    const w = wall(i), {eaves} = edgeHeights(i), ts = axes(w.len, 3.9, 1.6);
    windowRow(w, ts, G0, G1, 1.5);
    windowRow(w, ts, F0, F1, 1.5, {rise: 0.36});
    frame(w, Math.min(eaves, 13.7));
    bands(w, [2.55, 3.4, 4.2, SILL_BAND, 8.3, 9.3, 11.4]);
    stripRun(w.f, 0, w.len, FLOOR_BAND - 0.05, 0.3, 0.14, 'sandstone');
    // the scroll dormers over the flank bays (c06, the 2021 panoramas)
    for (const t of ts) scrollDormerOn(w, t, 13.8);
  }
  // the risalit: its front lies on ring edges 79, 85 and 91 (pilaster strips between); one frame from vertex 79 to vertex 92
  const a = ring[79], e = ring[92], len = Math.hypot(e[0] - a[0], e[1] - a[1]);
  const tx = (e[0] - a[0]) / len, tz = (e[1] - a[1]) / len;
  const ref = ringFrame(ring, 79).f, n = ref.n;
  const f: Frame = {origin: ref.tangent[0] * tx + ref.tangent[1] * tz > 0 ? [a[0], a[1]] : [e[0], e[1]], tangent: ref.tangent, n};
  const w: Wall = {f, len, ops: []}, c = len / 2;
  windowRow(w, [1.5, len - 1.5], G0, G1, 1.3);
  windowRow(w, [1.5, c, len - 1.5], F0, F1 + 0.2, 1.3, {rise: 0.4});
  // the entrance: an arched door with a fanlight between two sandstone columns carrying an entablature and a segmental pediment
  // the door surround stands 0.3 m proud (over the plinth), the door and fanlight 0.1 m back in it
  for (const sd of [-1, 1]) slab(B, f, c + sd * 0.86, 0, 0.28, 3.9, 0.3, 'sandstone');
  slab(B, f, c, 3.45, 2.0, 0.45, 0.3, 'sandstone');
  slab(B, f, c, 0.05, 1.45, 2.6, 0.04, 'dark', 0.16);
  poly(B, f, c, 2.65, Array.from({length: 9}, (_, k) => { const a2 = Math.PI * k / 8; return [-0.72 * Math.cos(a2), 0.72 * Math.sin(a2)] as [number, number]; }), 0.04, 'glass', 0.16);
  for (const s of [-1, 1]) {
    put(B, f, new T.CylinderGeometry(0.2, 0.22, 3.6, 10).translate(0, 1.8 + 0.5, 0), c + s * 1.55, 0, 0.45, 'sandstone');
    slab(B, f, c + s * 1.55, 0, 0.6, 0.5, 0.7, 'stone', 0.1);
  }
  slab(B, f, c, 4.1, 4.0, 0.55, 0.8, 'sandstone');
  const ped: [number, number][] = [];
  for (let k = 0; k <= 8; k++) { const x = -2.1 + 4.2 * k / 8; ped.push([x, 0.75 * Math.sqrt(Math.max(0, 1 - (x / 2.1) ** 2))]); }
  poly(B, f, c, 4.65, [[-2.1, 0], ...ped.slice(1, -1), [2.1, 0]], 0.5, 'sandstone', 0.1);
  // the steps up to the door
  for (let k = 0; k < 4; k++) slab(B, f, c, k * 0.17, 3.6 - k * 0.2, 0.17, 1.5 - k * 0.3, 'stone', 0);
  w.ops.push({t0: c - 2.2, t1: c + 2.2, y0: 0, y1: 5.5});
  frame(w, 13.7);
  bands(w, [2.55, 3.4, FLOOR_BAND, SILL_BAND, 8.3, 9.3, 11.4]);
  // the centre dormer gable over the risalit: a stepped gable of two tiers with scrolls and an urn (c06 1976, the 2021 panoramas)
  const y0 = 13.7, g = steppedGable({width: 4.6, y0, stepsPerSide: 1, rise: [2.2, 1.6], run: 0.85, coping: 0.14});
  for (const tr of g.tiers) slab(B, f, c + (tr.t0 + tr.t1) / 2, tr.y0, tr.t1 - tr.t0, tr.y1 - tr.y0, 2.2, 'brick', -2.0);
  for (const cp of g.copings) slab(B, f, c + (cp.t0 + cp.t1) / 2, cp.y, cp.t1 - cp.t0, cp.h, 0.3, 'sandstone', 0.1);
  const ss = scrollStepGable(g, {band: 0.4});
  for (const s of ss.scrolls) scrollPlate(B, f, c + s.footT, s.footY, s.w, s.h, s.th, (-s.side) as -1 | 1, 0.1, 'sandstone', 0.2);
  for (const p of ss.pinnacles) pinnacle(f, c + p.t, p.y, 1.0, 0.3);
  const gw: Wall = {f, len, ops: []};
  for (const dt of [-0.55, 0.55]) crossWin(gw, c + dt, y0 + 0.4, y0 + 1.9, 0.8, {transom: false, out: 0.2});
  urn(B, f, c, g.top, 1.0, 'sandstone', 0.0, true);
}

/** A scroll dormer: a brick dormer front with a light, sandstone scroll cheeks and a small pediment (the centre's flank bays). */
function scrollDormerOn(w: Wall, t: number, y: number) {
  // the dormer front stands on the cornice, 0.3 m proud of the wall (in front of the roof's overhang)
  slab(B, w.f, t, y, 1.5, 1.7, 2.6, 'brick', -2.3);
  const gw: Wall = {f: w.f, len: w.len, ops: []};
  crossWin(gw, t, y + 0.3, y + 1.45, 0.85, {transom: false, out: 0.3});
  for (const s of [-1, 1] as const) scrollPlate(B, w.f, t + s * 1.15, y, 0.4, 1.2, 0.22, (-s) as -1 | 1, 0.1, 'sandstone', 0.3);
  poly(B, w.f, t, y + 1.7, [[-0.85, 0], [0.85, 0], [0, 0.55]], 0.25, 'sandstone', 0.2);
  poly(B, w.f, t, y + 1.7, [[-0.8, 0], [0.8, 0], [0, 0.55]], 2.3, 'slate', -2.3);
}

/** Plan position of the ridge turret: on the centre block's ridge, 7 m in behind the risalit (c06 and the 2021 panoramas line it up over the door). */
function turretAxis(): [number, number] {
  const f = ringFrame(ring, 79).f, a = ring[79], e = ring[92];
  return [(a[0] + e[0]) / 2 - f.n[0] * 7.0, (a[1] + e[1]) / 2 - f.n[1] * 7.0];
}
/** The ridge turret (dakruiter) over the centre: a slate base, an open cream-painted lantern of four posts, a lead dome and a cross. */
function ridgeTurret() {
  // on the centre block's ridge, 7 m in behind the risalit (c06 and the 2021 panoramas line it up over the door)
  const f = ringFrame(ring, 79).f, [cx, cz] = turretAxis();
  // its foot on the scanned ridge under it
  // the scan puts the turret's foot at 19.4-21.6 m in the ridge and its top at 27.3 m
  const base = 22.2, s = 2.0;
  const at = (g: T.BufferGeometry, y: number, col: string) => { g.translate(cx, y, cz); B.add(g, col as never); };
  const yaw = Math.atan2(f.n[0], f.n[1]);
  at(new T.BoxGeometry(s + 0.6, base - 19.2, s + 0.6).rotateY(yaw).translate(0, (base - 19.2) / 2, 0), 19.2, 'slate');
  at(new T.BoxGeometry(s + 0.2, 0.3, s + 0.2).rotateY(yaw), base + 0.05, 'sandstone');
  for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const ox = (dx * Math.cos(yaw) + dz * Math.sin(yaw)) * (s / 2 - 0.17), oz = (-dx * Math.sin(yaw) + dz * Math.cos(yaw)) * (s / 2 - 0.17);
    at(new T.BoxGeometry(0.3, 1.9, 0.3).translate(ox, 0.95, oz), base + 0.18, 'sandstone');
  }
  at(new T.BoxGeometry(s + 0.3, 0.35, s + 0.3).rotateY(yaw), base + 2.2, 'sandstone');
  const prof = domeProfile({radius: s * 0.68, rise: 1.5, exponent: 2.2, steps: 6});
  at(new T.LatheGeometry(prof.map(([r, y]) => new T.Vector2(Math.max(r, 0.001), y)), 8), base + 2.36, 'slate');
  at(new T.BoxGeometry(0.08, 1.2, 0.08).translate(0, 0.6, 0), base + 3.8, 'dark');
  at(new T.BoxGeometry(0.55, 0.08, 0.08).rotateY(yaw), base + 4.65, 'dark');
  // the bell's floor under the lantern
  at(new T.BoxGeometry(s - 0.1, 0.1, s - 0.1).rotateY(yaw), base + 0.3, 'slate');
}

/** Finials on the two round corner turrets (the east wing's tower and the east arm's turret): a ball and spike over the cone. */
function turretFinials() {
  for (const [lo, hi] of [[63, 72], [47, 53]]) {
    let cx = 0, cz = 0, k = 0;
    for (let j = lo; j <= hi; j++) { cx += ring[j][0]; cz += ring[j][1]; k++; }
    cx /= k; cz /= k;
    // the cone's apex: the scanned roof straight over the drum's centre
    const top = roofHeightAt(src.surfaces, cx, cz) ?? 0;
    if (top < 10) continue;
    const g1 = new T.SphereGeometry(0.22, 8, 6).translate(cx, top + 0.25, cz);
    B.add(g1, 'slate' as never);
    B.add(new T.ConeGeometry(0.06, 1.3, 6).translate(cx, top + 1.1, cz), 'dark' as never);
    B.add(new T.CylinderGeometry(0.12, 0.2, 0.5, 8).translate(cx, top - 0.05, cz), 'slate' as never);
  }
}

// ---- the other sides ------------------------------------------------------------------------------------------------------

/** Front edges done by hand above; edges of the risalit and the turrets are skipped by the generic pass. */
const HAND = new Set([97, 95, 93, 77, 75, 73, 54, ...Array.from({length: 92 - 78 + 1}, (_, k) => 78 + k), ...Array.from({length: 72 - 63 + 1}, (_, k) => 63 + k), ...Array.from({length: 53 - 47 + 1}, (_, k) => 47 + k)]);

/** Edges left as scanned: the chapel's south end (edge 31), masked to above the pavilion roof by the restaurant pavilion. */
const PLAIN = new Set([31]);
/** The glass-topped south-west wing (w03-162, 2025): brick to 12.4 m, a curtain-glass storey above (edges 13-15). */
const SW_GLASS = new Set([13, 14, 15]);

/**
 * The remaining sides, by wall height: the 6 m restaurant pavilions as curtain glass between dark posts (w01-161); the old
 * brick walls with the wing rhythm, plainer (one band set, no dormers: the courtyard and street sides in c04, c05 and w07).
 */
function otherSides() {
  for (let i = 0; i < N; i++) {
    if (HAND.has(i) || PLAIN.has(i)) continue;
    const w = wall(i);
    if (w.len < 2.8) continue;
    const {top, eaves} = edgeHeights(i);
    if (top < 3) continue;
    if (top <= 7.5) { glassPavilion(w, top, edgePolys(i)); continue; }
    // short returns (under 5 m) in the re-entrant corners stay plain brick: a light set into one cuts past its neighbour
    if (w.len < 5) continue;
    const brickTop = SW_GLASS.has(i) ? 12.4 : eaves;
    const ts = axes(w.len, 3.8, 1.2), polys = edgePolys(i);
    // the west pavilion's west return (edge 96): no ground-floor lights where the wing's end meets it
    if (i !== 96) windowRow(w, ts, G0, G1, 1.4, {polys});
    if (brickTop > 11.5) windowRow(w, ts, F0, Math.min(F1, brickTop - 1.6), 1.4, {rise: 0.36, polys});
    frame(w, brickTop, {consoles: false});
    bands(w, [FLOOR_BAND, SILL_BAND, brickTop - 1.2]);
    if (SW_GLASS.has(i)) glassStorey(w, 12.4, top);
  }
}

/** Curtain glass from the ground to 0.7 m under the roof edge (the brick fascia above), dark posts every 2.4 m. */
function glassPavilion(w: Wall, top0: number, polys: [number, number][][]) {
  // the scanned wall's lowest top along the run: step down until the whole band is backed by it
  let top = top0;
  while (top > 2.5 && !covered(polys, 0.06, w.len - 0.06, 0.3, top - 0.02, 0)) top -= 0.25;
  if (top <= 2.5) return;
  const h = top - 0.7;
  slab(B, w.f, w.len / 2, 0.15, w.len - 0.2, h - 0.15, 0.09, 'glass');
  for (let t = 0.1; t <= w.len - 0.05; t += Math.max(1.2, (w.len - 0.2) / Math.max(1, Math.round((w.len - 0.2) / 2.4)))) facePanel(B, w.f, Math.min(t, w.len - 0.1), 0.15, 0.1, h - 0.15, 'dark', 0.19);
}
/** The south-west wing's glass storey: curtain glass with slim dark mullions every 1.5 m and a transom. */
function glassStorey(w: Wall, y0: number, top: number) {
  slab(B, w.f, w.len / 2, y0 + 0.15, w.len - 0.1, top - y0 - 0.5, 0.09, 'glass');
  for (let t = 0.05; t <= w.len; t += 1.5) facePanel(B, w.f, Math.min(t, w.len - 0.05), y0 + 0.15, 0.07, top - y0 - 0.5, 'dark', 0.19);
  panelRun(w.f, 0.05, w.len - 0.05, y0 + (top - y0) * 0.45, 0.08, 'dark', 0.2);
  panelRun(w.f, 0, w.len, top - 0.35, 0.35, 'dark', 0.21);
}

export function buildHotelArena(_w: number, _d: number, b: BuildingTools) {
  B = b;
  // the scanned porch (ring edges 80-84 and 86-90: the columns and door jambs, 0.4-0.9 m proud) is drawn by centre() instead
  const porch = new Set([80, 81, 82, 83, 84, 86, 87, 88, 89, 90]);
  const onPorch = (sf: Surface) => sf.type === 'WallSurface' && [...porch].some(i => { const a = ring[i], c = ring[(i + 1) % N], L2 = (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2;
    return sf.rings[0].every(p => { const u = ((p[0] - a[0]) * (c[0] - a[0]) + (p[2] - a[1]) * (c[1] - a[1])) / L2; return u > -0.02 && u < 1.02 && Math.hypot(p[0] - a[0] - u * (c[0] - a[0]), p[2] - a[1] - u * (c[1] - a[1])) < 0.05; }); });
  // the scan's 26.7 m spike over the centre ridge is the ridge turret, drawn by ridgeTurret(): surfaces within 2.5 m of its axis
  // standing wholly above 19.3 m (its foot in the ridge)
  const [tcx, tcz] = turretAxis();
  const onSpike = (sf: Surface) => sf.rings[0].every(p => p[1] > 19.3 && Math.hypot(p[0] - tcx, p[2] - tcz) < 3.3);
  addShell(b, src as never, {wall: 'brick', roof: 'slate', skip: sf => onPorch(sf) || onSpike(sf)});
  const sink0 = getSink();
  setSink(0.1, true);
  // the west wing (w06): five axes, the end ones clear of the pavilion's return
  wingFront(97, {margin: 1.7});
  for (const i of [73, 54]) wingFront(i);
  for (const i of [95, 75]) pavilion(i);
  centre();
  ridgeTurret();
  turretFinials();
  otherSides();
  setSink(sink0);
}
