import {CircleGeometry} from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, planarPolygon, type Surface} from './worship-shell';
import {getSink, ringFrame, roofHeightAt, setSink, slab, type Frame} from './nearbar-kit';
import {Front, rect, roof, type Col, type Hole, type P2} from './masonry-front-kit';
import source from './nieuwe-achtergracht-129-footprints.json';

/**
 * NIEUWE ACHTERGRACHT 129 / NIEUWE PRINSENGRACHT 130, Roeterseiland (BAG pand 0363100012253754, BAG 1932; gemeentelijk
 * monument 209057): the former Geologisch en Mineralogisch Instituut (Nieuwe Prinsengracht side) and Laboratorium voor
 * organische chemie en thermodynamica (Nieuwe Achtergracht side), built 1930-1931 by the Dienst der Publieke Werken,
 * "vermoedelijk door A.R. Hulshoff", sculpture by Hildo Krop.
 *
 * Every street front is a row of oriel strips: a white window box per storey with brick between, over a souterrain, under a wide white
 * eaves board and a tiled roof with small white dormers. The strips run on round the curved north-west corner. Two glazed stairs stand
 * out: one over the entrance on the Nieuwe Prinsengracht beside a pier with a Krop figure, one beside the tower on the Nieuwe Achtergracht.
 *
 * Outline, roofs and unseen walls: 3DBAG LoD2.2 (nieuwe-achtergracht-129-footprints.json). Fronts read from Gemeente Amsterdam panoramas
 * (CC BY 4.0); axes placed by casting each window's bearing onto the outline: TMX7316010203-001975_pano_0000_001002, _001004, _001005
 * (corner and north wing), _001007, _001009, _001036 (Nieuwe Prinsengracht, entrance), _001013 (east end), _000879, _000880, _000885, _000888 and
 * TMX7316010203-002047_pano_0000_001446, _001452, _001454 (Nieuwe Achtergracht, 2021). The west and courtyard sides have no panorama.
 */
type Src = {facadeRing: number[][]; surfaces: Surface[]};
const src = source as unknown as Src;
const ring = src.facadeRing;
type P3 = [number, number, number];

/** Storey rows of the oriel strips, shared by every front. */
const ROWS: [number, number][] = [[3.4, 5.75], [7.5, 9.85], [11.6, 13.95]];
const EAVE = 14.5, TOP = 14.95, OUT = 0.42;

const edge = (i: number) => ringFrame(ring, i);
const R = (i: number) => ring[i] as P2;
const pt = (f: Frame, t: number, d: number): [number, number] => [f.origin[0] + f.tangent[0] * t + f.n[0] * d, f.origin[1] + f.tangent[1] * t + f.n[1] * d];

/** The curved corner: one flat facet per bay, its joints halfway between the measured window axes. */
const CURVE: P2[] = [[-3.875, -40.63], [-6.2, -41.9], [-8.72, -43.1], [-11.29, -44.0], [-13.94, -44.35], [-16.55, -44.12]];

/** Distance of a point to a segment. */
function off(p: number[], a: number[], q: number[]) {
  const dx = q[0] - a[0], dz = q[1] - a[1], k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[2] - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(p[0] - a[0] - k * dx, p[2] - a[1] - k * dz);
}
/** The outline edges redrawn here; the shell's own walls along them are left out. */
const DRAWN = [0, 1, 2, 3, 4, 5, 6, 7, 8, 25, 26, 27, 28, 29, 33, 34, 36, 38, 40, 41];
const along = (s: Surface, i: number) => {
  const a = ring[i], q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - a[0], q[1] - a[1]), r = s.rings[0];
  const h = r.map(p => ((p[0] - r[0][0]) * (q[1] - a[1]) - (p[2] - r[0][2]) * (q[0] - a[0])) / l);
  return r.every(p => off(p, a, q) < 0.35) && (Math.max(...h.map(Math.abs)) < 0.25 * width(s) || width(s) < 0.3 && i !== 36 && i !== 38);
};
const width = (s: Surface) => { const r = s.rings[0]; return Math.max(...r.map(p => Math.hypot(p[0] - r[0][0], p[2] - r[0][2]))); };
/** The scanned roof steps up and down by a few decimetres along its eaves: the edge over a drawn front is brought to the board's height. */
const atEaves = (p: number[]) => p[1] > 14.4 && p[1] < 16.3 && [1, 2, 3, 4, 5, 6, 7, 8].some(i => off(p, ring[i], ring[i + 1]) < 0.3) || p[1] > 14.4 && p[1] < 15.3 && [33, 34, 40, 41].some(i => off(p, ring[i], ring[(i + 1) % ring.length]) < 0.45 && off(p, ring[0], ring[0]) > 7.5);
const S: Surface[] = src.surfaces.map(s => s.type !== 'RoofSurface' ? s : {...s, rings: s.rings.map(r => r.map(p => atEaves(p) ? [p[0], TOP, p[2]] : p))});
const roofAt = (f: Frame, t: number, d: number) => { const [x, z] = pt(f, t, d); return roofHeightAt(S, x, z); };

export function buildNieuweAchtergracht129(_w: number, _d: number, b: BuildingTools) {
  addShell(b, {...src, surfaces: S} as never, {
    wall: 'brick', roof: 'slate',
    // the shaft beside the tower is drawn with its cap and round flue
    skip: s => s.type === 'WallSurface' ? width(s) > 0.05 && DRAWN.some(i => along(s, i)) || Math.max(...s.rings[0].map(p => p[1])) > 24 && s.rings[0].every(p => p[0] < -7.5) : s.rings[0].every(p => p[1] > 24.5),
    roofFor: s => { const ys = s.rings[0].map(p => p[1]); return Math.max(...ys) - Math.min(...ys) < 0.4 ? 'dark' : 'slate'; },
  });
  prinsengracht(b);
  corner(b);
  achtergracht(b);
  eastEnds(b);
  const sink0 = getSink();
  setSink(0.12, true);
  inferredSides(b);
  setSink(sink0);
}

/** A rectangle's front with an opening left free, cheaper than a triangulated sheet. */
function ringFace(f: Front, t0: number, t1: number, y0: number, y1: number, w: number, o: number, c: Col) {
  f.patch(t0, t1, y0, y0 + w, o, c); f.patch(t0, t1, y1 - w, y1, o, c); f.patch(t0, t0 + w, y0 + w, y1 - w, o, c); f.patch(t1 - w, t1, y0 + w, y1 - w, o, c);
}

/** One white oriel window: the box, the pane set back in its frame, small panes along head and foot. */
function light(f: Front, t: number, [y0, y1]: [number, number], w: number, blind = 0) {
  const a = t - w / 2, c = t + w / 2, fr = 0.1, z = OUT - 0.1, foot = y0 + 0.42, head = y1 - 0.4, iw = w - 2 * fr;
  ringFace(f, a, c, y0, y1, fr, OUT, 'frame');
  f.rim(rect(a + fr, c - fr, y0 + fr, y1 - fr), z, OUT, 'frame', true);
  f.patch(a + fr, c - fr, y0 + fr, y1 - fr, z, 'glass');
  // white cheeks
  f.quad([a, y0, 0], [a, y0, OUT], [a, y1, OUT], [a, y1, 0], 'frame'); f.quad([c, y0, OUT], [c, y0, 0], [c, y1, 0], [c, y1, OUT], 'frame');
  const cover = blind ? y1 - fr - (y1 - y0 - 2 * fr) * blind : y1;
  for (const y of [foot, head]) if (y < cover) f.patch(a + fr, c - fr, y - 0.045, y + 0.045, z + 0.055, 'frame');
  if (blind < 1) for (let k = 1; k < 5; k++) f.patch(a + fr + iw * k / 5 - 0.03, a + fr + iw * k / 5 + 0.03, y0 + fr, foot, z + 0.05, 'frame');
  if (!blind) for (let k = 1; k < 4; k++) f.patch(a + fr + iw * k / 4 - 0.03, a + fr + iw * k / 4 + 0.03, head, y1 - fr, z + 0.05, 'frame');
  if (blind) f.patch(a + fr, c - fr, cover, y1 - fr, z + 0.075, 'red');
}

/** An oriel strip: three window boxes, the brick between them, the dark ledge it stands on. `from` leaves the lowest storeys out. */
function strip(f: Front, t: number, w: number, from = 0, blinds: number[] = []) {
  const a = t - w / 2, c = t + w / 2;
  ROWS.forEach((r, i) => {
    if (i < from) return;
    light(f, t, r, w, blinds[i] ?? 0);
    f.box(a, c, r[1], i < 2 ? ROWS[i + 1][0] : EAVE, 0, OUT - 0.02, 'brick');
    f.box(a - 0.02, c + 0.02, r[0] - 0.09, r[0], 0, OUT + 0.06, 'greyBrick');
  });
  const y = ROWS[from][0] - 0.09;
  f.box(a - 0.08, c + 0.08, y - 0.18, y, 0, OUT - 0.02, 'dark');
}

/** A plain window in a cut opening. */
const pane = (f: Front, h: Hole, lights = 1) => f.glaze(h, {frame: 'frame', depth: 0.18, lights, bar: 0.07});

interface Run {t0: number; t1: number; ts: number[]; w: number; holes?: Hole[]; cellar?: (t: number) => boolean; top?: number; pipes?: number[]; blinds?: Record<number, number[]>; from?: (t: number) => number; belt?: boolean}
/** A front of oriel strips over its souterrain. */
function run(f: Front, o: Run) {
  const low: Hole[] = o.ts.filter(t => o.cellar?.(t) ?? true).map(t => ({t, w: Math.min(1.65, o.w - 0.25), y0: 0.92, y1: 1.78})), top = o.top ?? TOP;
  f.wall(rect(o.t0, o.t1, 0, top), [...low, ...(o.holes ?? [])], 'brick');
  low.forEach(h => pane(f, h));
  const lo = o.ts.filter(t => o.cellar?.(t) ?? true), p0 = lo.length < o.ts.length ? Math.min(...lo) - o.w / 2 - 0.35 : o.t0, p1 = o.t1;
  if (lo.length) {
    f.box(p0, p1, 0, 0.7, 0, 0.1, 'brick'); f.box(p0, p1, 0.7, 0.82, 0, 0.15, 'greyBrick');
    for (const h of low) f.box(h.t - 0.98, h.t + 0.98, 1.84, 1.96, 0, 0.14, 'greyBrick');
  }
  o.ts.forEach((t, i) => {
    strip(f, t, o.w, o.from?.(t) ?? 0, o.blinds?.[i]);
    const n = o.ts[i + 1]; if (n === undefined) return;
    const m = (t + n) / 2;
    // stub pier with its cap between the cellar windows, the thin course across the brick pier above
    if (lo.includes(t) && lo.includes(n)) { f.box(m - 0.17, m + 0.17, 0.82, 2.2, 0, 0.16, 'brick'); f.box(m - 0.22, m + 0.22, 2.2, 2.34, 0, 0.21, 'greyBrick'); }
    f.box(t + o.w / 2, n - o.w / 2, 13.02, 13.14, 0, 0.06, 'greyBrick');
  });
  for (const t of o.pipes ?? []) {
    f.box(t - 0.06, t + 0.06, 2.95, EAVE, 0.08, 0.2, 'greyBrick'); f.box(t - 0.32, t + 0.32, 2.8, 2.95, 0, 0.24, 'greyBrick');
    for (const s of [-1, 1]) f.box(t + s * 0.23 - 0.05, t + s * 0.23 + 0.05, 0, 2.8, 0.17, 0.27, 'greyBrick');
  }
}

/** The wide white eaves board along a chain of ground points (viewer's left to right), mitred at its corners. */
function eaves(b: BuildingTools, chain: P2[], out = 0.85) {
  const n = chain.length, nor = chain.slice(1).map((q, i) => { const p = chain[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; });
  const o = chain.map((p, i): P2 => { const u = nor[Math.max(0, i - 1)], v = nor[Math.min(n - 2, i)], k = out / (1 + u[0] * v[0] + u[1] * v[1]); return [p[0] + (u[0] + v[0]) * k, p[1] + (u[1] + v[1]) * k]; });
  for (let i = 0; i + 1 < n; i++) {
    const f = new Front(b, o[i], o[i + 1]), g = (p: P2, y: number): P3 => [p[0], y, p[1]], a = chain[i], c = chain[i + 1];
    f.patch(0, f.len, EAVE, TOP, 0, 'concrete');
    roof(b, [g(o[i], TOP), g(o[i + 1], TOP), g(c, TOP), g(a, TOP)], 'slate');
    const z = (p: P2): P3 => { const d = [p[0] - o[i][0], p[1] - o[i][1]], u = [(o[i + 1][0] - o[i][0]) / f.len, (o[i + 1][1] - o[i][1]) / f.len]; return [d[0] * u[0] + d[1] * u[1], EAVE, -d[0] * u[1] + d[1] * u[0]]; };
    f.quad([f.len, EAVE, 0], [0, EAVE, 0], z(a), z(c), 'concrete');
  }
  for (const [p, q] of [[chain[0], o[0]], [o[n - 1], chain[n - 1]]]) { const f = new Front(b, p, q); f.patch(0, f.len, EAVE, TOP, 0, 'concrete'); }
}

/** Height of the drawn roof over a ground point: the edges moved above leave polygons that are no longer flat, so this reads their triangles. */
let tiles: number[][] | null = null;
function tileAt([x, z]: P2): number | null {
  tiles ??= S.filter(s => s.type === 'RoofSurface').flatMap(s => { const g = planarPolygon(s.rings)?.toNonIndexed(); if (!g) return []; const a = Array.from(g.getAttribute('position').array); return Array.from({length: a.length / 9}, (_, k) => a.slice(9 * k, 9 * k + 9)); });
  let best: number | null = null;
  for (const [ax, ay, az, bx, by, bz, cx, cy, cz] of tiles) {
    const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-6) continue;
    const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const y = u * ay + v * by + (1 - u - v) * cy; if (best === null || y > best) best = y;
  }
  return best;
}
/** Small white dormer with a dark lid, set into the roof slope a metre behind the eaves. */
function dormer(b: BuildingTools, a: P2, e: P2, t: number, back = 0.8) {
  const f = new Front(b, a, e), h = tileAt(f.at(t, -back));
  if (h === null || h < TOP || h > 18) return;
  const y0 = h - 0.15, y1 = h + 1.3, w = 0.5, g = new Front(b, f.at(t - 1, -back), f.at(t + 1, -back)), o: Hole = {t: 1, w: 0.68, y0: h + 0.2, y1: h + 1.12};
  g.wall(rect(1 - w, 1 + w, y0, y1), [o], 'concrete', 0, 0.1);
  g.glaze(o, {frame: 'frame', depth: 0.1, lights: 1, transoms: [h + 0.66], bar: 0.06});
  for (const s of [-1, 1]) { const q: P3[] = [[1 + s * w, y0, 0], [1 + s * w, y0, -2.3], [1 + s * w, y1, -2.3], [1 + s * w, y1, 0]]; if (s < 0) q.reverse(); g.quad(q[0], q[1], q[2], q[3], 'concrete'); }
  g.prism(rect(1 - w - 0.08, 1 + w + 0.08, y1, y1 + 0.1), -2.4, 0.1, 'dark');
}

/** A glazed stair front (vliesgevel): panes behind a white grid, with the opening lights the photos show. */
function curtain(f: Front, t0: number, t1: number, y0: number, y1: number, cols: number, rows: number, o = 0, vent = -1) {
  f.patch(t0, t1, y0, y1, o, 'glass');
  const p = (t1 - t0) / cols, q = (y1 - y0) / rows, v = o + 0.05, h = o + 0.055;
  for (let i = 0; i <= cols; i++) { const w = i % cols ? 0.035 : 0.09, t = Math.min(t1 - w, Math.max(t0 + w, t0 + i * p)); f.patch(t - w, t + w, y0, y1, v, 'frame'); }
  for (let i = 0; i <= rows; i++) { const w = i % rows ? 0.035 : 0.09, y = Math.min(y1 - w, Math.max(y0 + w, y0 + i * q)); f.patch(t0, t1, y - w, y + w, h, 'frame'); }
  if (vent >= 0) for (const r of [2, Math.round(rows / 2) - 1, rows - 3]) ringFace(f, t0 + vent * p, t0 + (vent + 2) * p, y0 + r * q, y0 + (r + 1) * q, 0.11, o + 0.09, 'frame');
}

/** Flight of steps climbing from t0 to t1 (viewer's left to right, or the other way when t1 < t0). */
function steps(f: Front, t0: number, t1: number, y: number, o0: number, o1: number, n: number) {
  for (let i = 0; i < n; i++) { const a = t0 + (t1 - t0) * i / n; f.prism(rect(Math.min(a, t1), Math.max(a, t1), y * i / n, y * (i + 1) / n), o0, o1, 'greyBrick'); }
}

/** Nieuwe Prinsengracht: thirteen strips, the stepped chimney, the block of small square windows, the glazed stair and the entrance. */
function prinsengracht(b: BuildingTools) {
  const a = R(41), e = R(0), f = new Front(b, a, e), ts = [4.37, 7.07, 9.69, 12.34, 14.99, 17.62, 20.26, 22.89, 25.49, 28.12, 30.72, 33.34, 35.94];
  const slit: Hole[] = [[2.7, 5.6], [5.9, 9.7], [10.0, 13.4]].map(([y0, y1]) => ({t: 38.55, w: 0.42, y0, y1}));
  run(f, {t0: 0, t1: 39.2, ts, w: 1.95, holes: slit, pipes: [5.72, 21.57, 32.03]});
  slit.forEach(h => f.glaze(h, {frame: 'frame', depth: 0.22, lights: 1, transoms: Array.from({length: Math.round((h.y1 - h.y0) / 0.6) - 1}, (_, k) => h.y0 + 0.6 * (k + 1)), bar: 0.05}));
  // plain bay at the corner: a wide souterrain light under a stone lintel, as in _001013
  f.box(0.4, 2.9, 3.35, 3.5, 0, 0.12, 'greyBrick');
  for (let k = 0; k < 11; k++) dormer(b, a, e, 8.2 + 2.46 * k);

  // the chimney: a broad shaft, a taller slim one behind its shoulder, a stone slab sticking out
  const box = (t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: Col) => f.prism(rect(t0, t1, y0, y1), o0, o1, c);
  box(37.25, 39.45, 14.9, 20.9, -3.1, -0.05, 'brick'); box(37.25, 38.1, 20.9, 22.1, -3.1, -0.05, 'brick'); box(37.55, 38.95, 20.9, 24.6, -2.5, -0.6, 'brick');
  box(37.2, 39.5, 20.9, 21.05, -3.15, 0, 'greyBrick'); box(37.2, 38.15, 22.1, 22.2, -3.15, 0, 'greyBrick'); box(37.5, 39.0, 24.6, 24.75, -2.55, -0.55, 'greyBrick'); box(38.9, 39.75, 21.35, 21.5, -2.0, -0.4, 'greyBrick');

  // block of small square windows
  const eyes: Hole[] = [41.1, 42.17, 43.24, 44.31].flatMap(t => [3.85, 7.85, 11.95].map(y => ({t, w: 0.66, y0: y, y1: y + 0.66}))), low: Hole[] = [40.75, 42.75, 44.75].map(t => ({t, w: 1.55, y0: 0.92, y1: 1.78}));
  f.wall([[39.2, 0], [46.7, 0], [46.7, 16.14], [40.55, 16.14], [40.55, 14.9], [39.2, 14.9]], [...eyes, ...low], 'brick');
  f.prism(rect(39.2, 40.55, 14.9, 16.14), -2.6, 0, 'brick'); const cheek = new Front(b, f.at(46.7), f.at(46.7, -3)); cheek.patch(0, cheek.len, 14.2, 16.14, 0, 'brick');
  eyes.forEach(h => f.glaze(h, {frame: 'frame', depth: 0.12, lights: 1, bar: 0.08})); low.forEach(h => f.glaze(h, {frame: 'frame', depth: 0.18, lights: 1, bar: 0.07}));
  f.box(39.2, 46.7, 0.7, 0.82, 0, 0.12, 'greyBrick'); f.box(39.1, 46.75, 15.98, 16.2, 0, 0.14, 'dark');

  // glazed stair standing on a brick base
  const G0 = 46.6, G1 = f.len, GO = 0.65, y0 = 3.9, y1 = 14.25;
  const g = new Front(b, f.at(G0, GO), f.at(G1, GO)), gr = new Front(b, f.at(G1, GO), f.at(G1, -2.4)), gl = new Front(b, f.at(G0, 0), f.at(G0, GO));
  curtain(g, 0, g.len, y0, y1, 13, 17, 0, 3); curtain(gr, 0, gr.len, y0, y1, 5, 17); gl.patch(0, gl.len, y0, y1, 0, 'concrete');
  f.prism(rect(G0 - 0.15, G1 + 0.2, y1, y1 + 0.4), -2.4, GO + 0.3, 'dark'); f.prism(rect(G0, G1, y0 - 0.25, y0), -0.1, GO + 0.06, 'dark');
  f.patch(46.7, G1, 0, y1 + 0.2, 0, 'brick'); f.box(G0 - 0.05, G1, 0, 3.65, 0, 0.35, 'brick'); f.box(G0 - 0.05, G1, 3.2, 3.36, 0, 0.42, 'stone');
  const ret = new Front(b, f.at(G1, 0.35), f.at(G1, -2.4)), door: Hole = {t: 1.65, w: 1.5, y0: 1.5, y1: 3.75};
  ret.wall(rect(0, ret.len, 0, 3.95), [door], 'brick'); ret.glaze(door, {frame: 'dark', depth: 0.2, lights: 2, transoms: [2.25, 3.1], bar: 0.16});
  // the pier and its Krop figure: a seated group, in simple masses
  f.prism(rect(50.35, 51.55, 2.7, 7.0), GO - 0.2, GO + 1.15, 'brick'); f.prism(rect(50.45, 51.45, 2.55, 2.7), GO - 0.2, GO + 1.05, 'greyBrick'); f.prism(rect(50.25, 51.65, 7.0, 7.18), GO + 0.02, GO + 1.25, 'stone');
  f.prism([[50.42, 7.18], [51.48, 7.18], [51.4, 7.75], [51.05, 7.95], [50.5, 7.8]], GO + 0.2, GO + 1.1, 'stone');
  f.prism([[50.55, 7.7], [51.2, 7.7], [51.15, 8.35], [50.95, 8.5], [50.65, 8.42]], GO + 0.35, GO + 0.85, 'stone');
  f.prism([[50.72, 8.4], [51.0, 8.4], [51.04, 8.62], [50.95, 8.8], [50.77, 8.8], [50.69, 8.62]], GO + 0.45, GO + 0.78, 'stone');
  f.prism([[51.0, 7.7], [51.4, 7.7], [51.38, 8.1], [51.2, 8.25], [51.05, 8.1]], GO + 0.45, GO + 1.0, 'stone');
  // canopy, landing with its parapet, steps down to the west
  f.prism(rect(51.7, 56.1, 4.0, 4.3), -2.42, 1.25, 'concrete'); f.prism(rect(52.2, 55.6, 3.8, 4.0), -2.42, 0.75, 'concrete');
  f.prism(rect(G1, 55.6, 0, 1.5), -2.42, 0.1, 'brick'); f.prism(rect(G1, 55.6, 0, 2.0), 0.1, 0.36, 'brick'); f.prism(rect(G1, 55.65, 2.0, 2.12), 0.05, 0.42, 'stone');
  f.prism([[55.6, 0], [57.7, 0], [57.7, 0.6], [55.6, 2.0]], 0.1, 0.36, 'brick'); steps(f, 57.55, 55.6, 1.5, -2.3, 0.1, 6);
}

/** The wall behind the entrance, the curved corner and the north wing: fifteen strips in one sweep. */
function corner(b: BuildingTools) {
  const f = new Front(b, R(1), CURVE[0]), small: Hole = {t: 1.6, w: 1.6, y0: 4.5, y1: 5.55}, low: Hole = {t: 1.75, w: 1.2, y0: 2.95, y1: 3.45};
  run(f, {t0: 0, t1: f.len, ts: [1.6, 4.0], w: 1.85, cellar: () => false, from: t => t < 2 ? 1 : 0, holes: [small, low], pipes: []});
  f.glaze(small, {frame: 'frame', depth: 0.18, lights: 3, transoms: [5.2], bar: 0.07}); pane(f, low);
  for (let i = 0; i + 1 < CURVE.length; i++) {
    const g = new Front(b, CURVE[i], CURVE[i + 1]), m = g.len / 2;
    run(g, {t0: 0, t1: g.len, ts: [m], w: 1.85, pipes: i === 3 ? [g.len - 0.2] : []});
    for (const [p, q] of [[0, m - 0.925], [m + 0.925, g.len]]) g.box(p, q, 13.02, 13.14, 0, 0.06, 'greyBrick');
    g.box(0, 0.17, 0.82, 2.2, 0, 0.16, 'brick'); g.box(0, 0.22, 2.2, 2.34, 0, 0.21, 'greyBrick'); g.box(g.len - 0.17, g.len, 0.82, 2.2, 0, 0.16, 'brick'); g.box(g.len - 0.22, g.len, 2.2, 2.34, 0, 0.21, 'greyBrick');
    dormer(b, CURVE[i], CURVE[i + 1], m);
  }
  const w = new Front(b, CURVE[5], R(8));
  run(w, {t0: 0, t1: w.len, ts: [0, 1, 2, 3, 4, 5, 6, 7].map(k => 1.04 + 2.62 * k), w: 1.85, pipes: [7.6, 18.1]});
  for (let k = 0; k < 7; k++) dormer(b, CURVE[5], R(8), 1.2 + 2.05 * k);
  // the end wall on the lane has no panorama: the same strips, inferred
  const e = new Front(b, R(8), R(9)); run(e, {t0: 0, t1: e.len, ts: [0, 1, 2, 3, 4].map(k => 1.8 + 2.62 * k), w: 1.85});
  const j = new Front(b, R(9), [-32.221, -24.792]); j.patch(0, j.len, 0, 15.4, 0, 'brick');
  eaves(b, [R(1), ...CURVE, R(8), R(9)]);
}

/** Nieuwe Achtergracht: the glazed stair, the tower, twelve strips, the balcony stack and the plain east end. */
function achtergracht(b: BuildingTools) {
  const a = R(33), e = R(34), f = new Front(b, a, e), ts = [7.04, 10.09, 13.18, 16.25, 19.27, 22.36, 25.43, 28.55, 31.67, 34.77, 37.89, 41.03], TW = 4.85, L = f.len;
  // tower: two small windows, the dark opening over the terrace
  const eye: Hole[] = [9.1, 12.9].map(y => ({t: 1.95, w: 0.75, y0: y, y1: y + 0.95})), mouth: Hole = {t: 2.6, w: 3.0, y0: 3.05, y1: 4.3};
  f.wall(rect(0, TW, 0, 22.45), [...eye, mouth], 'brick'); eye.forEach(h => pane(f, h)); f.blind(mouth, 'dark', 0.24);
  f.box(1.0, 4.25, 4.35, 4.5, 0, 0.1, 'greyBrick'); f.prism(rect(-0.06, TW + 0.06, 22.45, 22.6), -4.2, 0.08, 'greyBrick');
  // strips, with red sun blinds let down here and there
  const doorS: Hole = {t: 43.75, w: 1.25, y0: 0.02, y1: 2.3}, slits: Hole[] = [48.6, 49.7, 50.8, 51.9, 53.0].flatMap(t => [7.3, 11.3].map(y => ({t, w: 0.36, y0: y, y1: y + 1.3}))), rib: Hole[] = [49.0, 51.25, 53.5].map(t => ({t, w: 2.05, y0: 3.3, y1: 4.05})), bx = 45.6;
  const doors: Hole[] = [[8.1, 9.7], [12.5, 13.35]].map(([y0, y1]) => ({t: bx, w: 2.6, y0, y1})), bay: Hole = {t: bx, w: 1.9, y0: 3.65, y1: 5.95};
  run(f, {t0: TW, t1: L, ts, w: 2.0, holes: [doorS, ...slits, ...rib, ...doors], pipes: [8.56, 17.76, 26.99, 36.33], blinds: {1: [0, 0, 1], 4: [0, 1, 0.45], 6: [1, 0, 0], 7: [0, 0.45, 1], 9: [0.45, 0, 1], 11: [0, 1, 0]}});
  slits.forEach(h => pane(f, h)); rib.forEach(h => pane(f, h, 1)); f.blind(doorS, 'dark', 0.24); doors.forEach(h => pane(f, h, 3));
  f.box(47.85, L, 4.12, 4.28, 0, 0.2, 'greyBrick'); f.box(47.85, L, 3.05, 3.2, 0, 0.1, 'greyBrick'); f.box(47.85, L, 13.02, 13.14, 0, 0.06, 'greyBrick'); f.box(44.6, 48.4, 0, 1.05, 0, 0.2, 'concrete');
  f.box(51.3, 51.42, 0, EAVE, 0.08, 0.2, 'greyBrick');
  // balcony stack over a white bay window
  for (const [y0, y1] of [[6.2, 8.05], [10.2, 12.4]]) { f.prism(rect(bx - 2.25, bx + 2.25, y0 + 0.18, y1), 0, 1.5, 'brick'); f.prism(rect(bx - 2.3, bx + 2.3, y0, y0 + 0.18), 0, 1.56, 'concrete'); f.box(bx - 2.3, bx + 2.3, y1, y1 + 0.1, 0, 1.56, 'greyBrick'); }
  f.prism(rect(bx - 2.4, bx + 2.4, 13.5, 13.75), 0, 1.7, 'concrete');
  for (const [y0, y1] of [[8.15, 10.2], [12.5, 13.5]]) for (const s of [-1, 1]) f.prism(rect(bx + s * 2.1 - 0.05, bx + s * 2.1 + 0.05, y0, y1), 1.3, 1.4, 'greyBrick');
  light(f, bx, [bay.y0, bay.y1], bay.w); f.box(bx - 1, bx + 1, 3.45, 3.65, 0, OUT + 0.05, 'greyBrick'); f.box(bx - 0.95, bx + 0.95, 5.95, 6.2, 0, OUT, 'concrete');
  for (let k = 0; k < 14; k++) dormer(b, a, e, 6.7 + 3.04 * k);

  // glazed stair beside the tower, wrapping its west corner
  const s0 = R(25), s1 = R(29), s2 = R(30), pier = 4.7, mid = new Front(b, s1, s2).at(pier), w = new Front(b, s0, s1), s = new Front(b, s1, mid), Y0 = 4.2, Y1 = 19.7;
  for (const [g, c, v] of [[w, 4, -1], [s, 11, 4]] as const) {
    g.patch(0, g.len, 0, Y0, 0, 'brick'); curtain(g, 0, g.len, Y0, Y1, c, 25, 0, v); g.box(0, g.len, Y0 - 0.22, Y0, 0, 0.14, 'dark'); g.patch(0, g.len, Y1, 20.45, 0, 'brick');
  }
  const cap = (p: P2, q: P2, r: P2, y: number, h: number, c: Col) => { const g = new Front(b, q, r), u = (x: P2): P2 => { const v = [x[0] - q[0], x[1] - q[1]], t = [(r[0] - q[0]) / g.len, (r[1] - q[1]) / g.len]; return [v[0] * t[0] + v[1] * t[1], -v[0] * t[1] + v[1] * t[0]]; }; g.prism(rect(-0.4, g.len, y, y + h), u(p)[1], 0.4, c); };
  new Front(b, mid, s2).patch(0, new Front(b, mid, s2).len, 0, 22.48, 0, 'brick');
  cap(s0, s1, mid, 20.3, 0.22, 'dark');
  // the shaft behind the tower with its round flue
  const sh = new Front(b, [-10.55, 40.15], [-8.45, 39.5]); sh.prism(rect(0, sh.len, 19, 23.1), -2.1, 0, 'brick'); sh.prism(rect(-0.12, sh.len + 0.12, 23.1, 23.3), -2.22, 0.12, 'greyBrick'); sh.column(sh.len / 2, -1.05, 23.3, 25, 0.55, 'brick', 12); sh.put(discUp(sh.len / 2, 25, -1.05, 0.55), 'dark');
  // terrace wall in front of both, and the steps between
  f.prism(rect(-4.9, -2.0, 0, 3.0), -0.4, 0.3, 'brick'); f.prism(rect(-4.95, -1.95, 3.0, 3.14), -0.45, 0.35, 'greyBrick'); f.prism(rect(-4.9, -0.35, 0, 1.6), -2.0, -0.4, 'brick');
  f.box(-0.35, 5.45, 0, 2.7, 0, 0.3, 'brick'); f.box(-0.4, 5.5, 2.7, 2.84, 0, 0.35, 'greyBrick'); f.patch(-0.35, 0, 0, 2.84, 0.0, 'brick');
  for (let i = 0; i < 6; i++) f.prism(rect(-2.0, -0.35, 0, 1.6 * (i + 1) / 6), -0.4, 1.2 - i * 0.28, 'greyBrick');
  const rec = new Front(b, R(30), R(31)); rec.box(0.25, 1.35, 1.6, 3.9, 0, 0.08, 'dark');
  // west side of the stair block: doors under the footbridge
  const wf = new Front(b, R(24), s0); for (const t of [6.9, 8.6, 10.1]) { wf.box(t - 0.6, t + 0.6, 0.1, 2.4, 0, 0.2, 'dark'); } wf.box(5.9, 11.0, 2.5, 2.7, 0, 0.26, 'greyBrick');
  eaves(b, [f.at(TW), e, R(35)]);
}

/** Level disc facing up, for the top of a round flue. */
function discUp(x: number, y: number, z: number, r: number) { return new CircleGeometry(r, 12).rotateX(-Math.PI / 2).translate(x, y, z); }

/** The two oblique east ends on the square, and the recess between them. */
function eastEnds(b: BuildingTools) {
  const s = new Front(b, R(34), R(35)); run(s, {t0: 0, t1: s.len, ts: [2.3, 4.85, 7.4, 9.95, 12.5, 15.05], w: 1.8, pipes: []});
  const n = new Front(b, R(40), R(41)), nt = [4.2, 6.6, 9.0, 11.4, 13.8, 16.2];
  n.patch(0, 1.8, TOP, 15.65, 0, 'brick'); run(n, {t0: 0, t1: n.len, ts: nt, w: 1.75, pipes: [2.6]});
  eaves(b, [R(40), R(41), new Front(b, R(41), R(0)).at(37.2)]);
  // recess: one strip on each flank
  for (const [i, t] of [[36, 1.66], [38, 1.6]]) { const g = new Front(b, R(i), R(i + 1)); g.wall(rect(0, g.len, 0, 14.5), [], 'brick'); strip(g, t, 1.8); g.box(0, g.len, 14.05, 14.3, 0, 0.35, 'concrete'); g.box(0, g.len, 0.7, 0.82, 0, 0.12, 'greyBrick'); }
  const l = new Front(b, R(37), R(38)); l.box(1.75, 2.85, 0.1, 2.5, 0, 0.08, 'dark'); l.box(1.4, 3.2, 2.7, 2.9, 0, 0.5, 'concrete');
  const c = new Front(b, R(39), R(40)); c.prism(rect(0.7, 2.2, 10.1, 10.28), 0, 0.9, 'concrete');
}

/** A plain flush window (inferred sides, the slits, the small squares): frame, pane, optional sill. */
function plain(b: BuildingTools, f: Frame, t: number, y0: number, y1: number, w: number, sill = true, out = 0) {
  slab(b, f, t, y0 - 0.06, w + 0.12, y1 - y0 + 0.12, 0.1, 'frame', out);
  slab(b, f, t, y0 + 0.05, w - 0.1, y1 - y0 - 0.1, 0.05, 'glass', out + 0.1);
  if (sill) slab(b, f, t, y0 - 0.16, w + 0.2, 0.1, 0.16, 'greyBrick', out);
}

/**
 * The courtyard: the BAG pand's inner ring (PDOK BAG OGC API, 2026-11-20; RD minus the anchor, z south, near-collinear
 * vertices within 0.25 m merged). Not in the facade ring bag-shell-prepare.ts writes; the 3DBAG shell has its walls.
 */
const COURTYARD: number[][] = [[5.37, -19.28], [26.89, -6.84], [24.23, -2.14], [26.99, -0.54], [25.22, 2.68], [21.47, 2.27],
  [21.17, 5.11], [24.91, 5.53], [25.93, 9.06], [22.88, 9.98], [24.45, 15.18], [10.21, 19.6], [9.41, 16.97], [10.56, 16.63],
  [10.07, 14.98], [11.82, 14.45], [8.27, 2.7], [-0.25, 5.28], [3.3, 17.03], [5.04, 16.5], [5.54, 18.14], [6.89, 17.74],
  [7.68, 20.36], [0.62, 22.49], [-5.84, 0.5]];

/**
 * West and courtyard sides with no panorama (outer edges 9, 12, 20; courtyard edges of 5 m and more): the
 * register's "overwegend strakke muurbehandeling ... bepaald door de vensterreeksen": flush windows on the storeys under
 * the wall's own eaves at a 2.62 m pitch, the plinth and water table, the eaves board where the roof is pitched.
 */
function inferredSides(b: BuildingTools) {
  for (const i of [9, 12, 20]) plainSide(b, edge(i).f, edge(i).len);
  COURTYARD.forEach((_, i) => {
    const {f, len} = ringFrame(COURTYARD, i, 0, true);
    // edge 23 (the west courtyard wall) stands behind a lower scanned volume: its windows would be buried
    if (len >= 5 && i !== 23) plainSide(b, f, len, true);
  });
}
/** Median offset of the 3DBAG wall polygons lying along a frame (|d| < 0.8 m): where the scanned wall really stands. */
function wallOffset(f: Frame, len: number) {
  const ds: number[] = [];
  for (const s of S) {
    if (s.type !== 'WallSurface') continue;
    const loc = s.rings[0].map(p => ({t: (p[0] - f.origin[0]) * f.tangent[0] + (p[2] - f.origin[1]) * f.tangent[1], d: (p[0] - f.origin[0]) * f.n[0] + (p[2] - f.origin[1]) * f.n[1]}));
    if (loc.every(q => Math.abs(q.d) < 0.8 && q.t > -0.5 && q.t < len + 0.5)) ds.push(...loc.map(q => q.d));
  }
  ds.sort((x, y) => x - y);
  return ds.length ? ds[Math.floor(ds.length / 2)] : 0;
}
/** Whether one scanned wall polygon in the frame's plane (|d| < 0.25 m) spans t +- half and stands to height y. */
function walled(f: Frame, t: number, half: number, y: number) {
  return S.some(s => {
    if (s.type !== 'WallSurface') return false;
    const r = s.rings[0], loc = r.map(p => ({t: (p[0] - f.origin[0]) * f.tangent[0] + (p[2] - f.origin[1]) * f.tangent[1], d: (p[0] - f.origin[0]) * f.n[0] + (p[2] - f.origin[1]) * f.n[1]}));
    return loc.every(q => Math.abs(q.d) < 0.25) && Math.min(...loc.map(q => q.t)) <= t - half && Math.max(...loc.map(q => q.t)) >= t + half && Math.max(...r.map(p => p[1])) >= y;
  });
}
function plainSide(b: BuildingTools, f0: Frame, len: number, snap = false) {
  const off = snap ? wallOffset(f0, len) : 0;
  const f: Frame = {...f0, origin: [f0.origin[0] + f0.n[0] * off, f0.origin[1] + f0.n[1] * off]};
  const n = Math.floor((len - 2.4) / 2.62) + 1;
  if (n < 1) return;
  const ts = Array.from({length: n}, (_, k) => len / 2 + (k - (n - 1) / 2) * 2.62);
  // the wall's eaves at its middle: the low wing on edge 12 has two storeys under an 11 m eaves
  const h = roofAt(f, len / 2, -0.3) ?? EAVE, h2 = roofAt(f, len / 2, -2.3) ?? h;
  const pitched = h2 - h > 0.8, top = pitched ? h - 0.45 : h;
  let placed = 0;
  for (const t of ts) for (const [y0, y1] of ROWS) if (y1 < top - 0.4 && walled(f, t, 1.0, y1 + 0.3)) { plain(b, f, t, y0, y1, 1.7); placed++; }
  // a courtyard wall the scan does not carry gets nothing (its plinth would stand off the shell)
  if (snap && !placed) return;
  slab(b, f, len / 2, 0, len - 0.2, 2.45, 0.1, 'brick');
  slab(b, f, len / 2, 2.45, len - 0.2, 0.16, 0.2, 'greyBrick');
  if (pitched) slab(b, f, len / 2, top, len, 0.45, 0.85, 'concrete');
  // a flat roof gets a brick coping 5 cm over the 3DBAG roof
  else slab(b, f, len / 2, h - 0.25, len, 0.3, 0.12, 'brick');
}
