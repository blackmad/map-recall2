/**
 * Office of the bankers Labouchere Oyens, Nieuwe Doelenstraat 12, between the street and the Binnen-Amstel (F.W.M. Poggenbeek, 1889-1890; the
 * street front altered by the Van Gendt brothers in 1905), rijksmonument 518440, BAG pand 0363100012180414.
 *
 * Rebuilt 2026-12-23 from photographs: the street front was drawn mirrored, with a small dark door at the wrong end and painted windows.
 * Straightened Gemeente Amsterdam panoramas (CC BY 4.0), x east and z south of the anchor in metres: Nieuwe Doelenstraat
 * recording_2025-07-03_03-29-47_03297 and b_20250108_1349_Track17_Sphere_00025; the water TMX7316010203-001975_pano_0000_001283 (three
 * bays in front) and TMX7316010203-000354_pano_0001_001510 (two bays with the balcony). Heights count from the water side, where the ground
 * is 1.2 m lower than the pavement of the street. The two long sides stand against or close to the neighbours and stay plain.
 */
import type {BuildingTools} from './cultural-builders';
import {Front, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import source from './nieuwe-doelenstraat-12-footprints.json';
import {hull, reheight, setBackShell, slabWall, solid} from './shell-front-kit';
import {strip} from './street-course-kit';
import {addShell, type ShellSource} from './worship-shell';

type P3 = [number, number, number];
const BRICK: Col = 'brick', ORNAMENT: Col = 'greyBrick', STONE: Col = 'stone', PALE: Col = 'sandstone', SASH: Col = 'frame', IRON: Col = 'bronze', DOOR: Col = 'copper', TILE: Col = 'slate', ZINC: Col = 'concrete', WOOD: Col = 'pink';
/** Street front, the two bays with the balcony, the return between them and the three bays that stand forward on the water. */
const STREET: [P2, P2] = [[-0.229, -16.03], [-12.381, -8.594]], BALCONY: [P2, P2] = [[4.372, 17.69], [8.914, 15.002]], RETURN: [P2, P2] = [[8.914, 15.002], [10.557, 17.544]], RISALIT: [P2, P2] = [[10.557, 17.544], [17.938, 12.676]];
const flat = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});
let tools: BuildingTools;

/** Tall window in a white frame: two leaves under two square lights. */
function sash(f: Front, h: Hole, transom: number) { f.glaze(h, {frame: SASH, depth: 0.2, lights: 2, transoms: [transom], bar: 0.085, rail: true}); }
/** Moulded cornice on consoles, in three steps. */
function cornice(f: Front, t0: number, t1: number, y0: number, out: number) { strip(f, t0 + 0.12, t1 - 0.12, y0, y0 + 0.18, 0, out * 0.45, STONE, true); solid(f, t0 + 0.05, t1 - 0.05, y0 + 0.18, y0 + 0.36, -0.3, out * 0.8, PALE); solid(f, t0, t1, y0 + 0.36, y0 + 0.6, -0.3, out, PALE); }
/** Segment arch of stone over a window: a flat piece between two curves. */
function bow(f: Front, t: number, half: number, y: number, rise: number, th: number, o0: number, o1: number, c: Col) { const n = 6, at = (r: number, d: number) => Array.from({length: n + 1}, (_, k) => { const u = -1 + 2 * k / n; return [t + u * r, y + d + rise * (1 - u * u)] as P2; }); f.slab([...at(half, 0), ...at(half + th * 0.4, th).reverse()], o0, o1, c); }

/** The street front is measured from the water side, 1.2 m under its pavement; the game lays both sides level, so its storeys stretch down to the ground. */
const PAVEMENT = 1.2, EAVES = 17.32, onPavement = (y: number) => y >= EAVES ? y : y < PAVEMENT ? y * 0.02 : 0.024 + (y - PAVEMENT) * (EAVES - 0.024) / (EAVES - PAVEMENT);

function street() {
  const f = new Front(reheight(tools, onPavement), ...STREET), W = f.len, cs = [2.42, 4.9, 7.4, 9.88, 12.38], low = cs.slice(0, 4).map(t => flat(t, 1.3, 3.35, 5.9)), mid = cs.map(t => flat(t, 1.3, 7.98, 10.42)), top = cs.map(t => flat(t, 1.3, 12.45, 14.55)), cellar = cs.slice(0, 4).flatMap(t => [flat(t - 0.38, 0.55, 1.62, 2.3), flat(t + 0.38, 0.55, 1.62, 2.3)]), door = flat(12.4, 1.75, 1.45, 5.95);
  slabWall(f, rect(0.01, W - 0.01, 0, 7.02), [...low, ...cellar, door], STONE, 0.26); slabWall(f, rect(0.01, W - 0.01, 7.02, 17), [...mid, ...top], BRICK, 0.26);
  low.forEach(h => sash(f, h, 5.25)); mid.forEach(h => sash(f, h, 9.75)); top.forEach(h => sash(f, h, 13.85)); cellar.forEach(h => { f.glaze(h, {frame: IRON, depth: 0.2, lights: 3, bar: 0.04, rail: true}); });
  // stone ground floor with open joints, keystones with a head
  strip(f, 0.02, 11.2, 2.55, 3, 0, 0.12, STONE, true); strip(f, 0.02, 11.2, 0, 1.5, 0, 0.08, ZINC, true);
  for (const [a, e] of [[0.02, 1.66], [3.18, 4.14], [5.66, 6.64], [8.16, 9.12], [10.64, 11.2]]) for (let y = 3.4; y < 6; y += 0.42) f.box(a, e, y, y + 0.05, 0, 0.045, PALE); for (const t of cs.slice(0, 4)) { solid(f, t - 0.14, t + 0.14, 6, 6.55, 0, 0.2, PALE); strip(f, t - 0.75, t + 0.75, 3.2, 3.34, 0, 0.16, PALE, true); }
  strip(f, 0.02, 10.95, 6.72, 6.86, 0, 0.12, PALE, true); strip(f, 0.02, 10.95, 6.86, 7.04, 0, 0.22, PALE, true); strip(f, 0.02, W - 0.02, 7.68, 7.92, 0, 0.18, STONE, true); for (const t of cs) f.box(t - 0.95, t + 0.95, 7.06, 7.67, 0, 0.05, STONE);
  // portal: columns, a broad entablature and a double door behind
  f.glaze(flat(door.t, door.w, 5.12, 5.95), {frame: DOOR, glass: 'voidLining', depth: 0.24, lights: 3, bar: 0.1, rail: true}); f.box(door.t - 0.87, door.t + 0.87, 1.45, 5.12, -0.3, -0.2, DOOR); for (const s of [-1, 1]) { f.box(door.t + s * 0.43 - 0.27, door.t + s * 0.43 + 0.27, 2.85, 4.55, -0.2, -0.15, IRON); f.box(door.t + s * 0.43 - 0.3, door.t + s * 0.43 + 0.3, 1.7, 2.6, -0.2, -0.155, DOOR); } f.box(door.t - 0.02, door.t + 0.02, 1.5, 5.1, -0.2, -0.13, IRON); solid(f, door.t - 1.05, door.t + 1.05, 1.25, 1.46, -0.25, 0.75, STONE); solid(f, door.t - 1.05, door.t + 1.05, 0, 1.24, 0.05, 1.05, STONE);
  for (const s of [-1, 1]) { const t = door.t + s * 1.42; solid(f, t - 0.3, t + 0.3, 0, 3.2, 0.04, 0.72, STONE); f.column(t, 0.42, 3.2, 5.95, 0.21, PALE, 10); f.column(t, 0.42, 3.2, 4.1, 0.25, STONE, 10); solid(f, t - 0.29, t + 0.29, 5.95, 6.2, 0.04, 0.72, PALE); } solid(f, door.t - 1.8, door.t + 1.8, 6.2, 6.86, 0.04, 0.68, STONE); solid(f, door.t - 1.83, door.t + 1.83, 6.86, 7.02, 0.04, 0.85, PALE); solid(f, door.t - 1.83, door.t + 1.83, 7.02, 7.22, 0.04, 1, PALE); solid(f, door.t - 0.3, door.t + 0.3, 6.1, 6.8, 0.68, 0.85, PALE);
  // first floor: stone jambs with blocks, a frieze, a straight hood with a little crest
  for (const t of cs) { for (const s of [-1, 1]) { f.box(t + s * 0.78 - 0.13, t + s * 0.78 + 0.13, 7.94, 10.9, 0, 0.08, STONE); for (const y of [8, 9.6]) f.box(t + s * 0.98 - 0.09, t + s * 0.98 + 0.09, y, y + 0.22, 0, 0.06, STONE); solid(f, t + s * 0.78 - 0.13, t + s * 0.78 + 0.13, 10.55, 11.2, 0.05, 0.3, PALE); } f.box(t - 0.65, t + 0.65, 10.43, 11.2, 0, 0.1, STONE); f.box(t - 0.55, t + 0.55, 10.72, 11.05, 0.1, 0.16, PALE); solid(f, t - 1.12, t + 1.12, 11.2, 11.42, 0, 0.4, PALE); f.slab([[t - 0.95, 11.42], [t + 0.95, 11.42], [t + 0.2, 11.72], [t - 0.2, 11.72]], 0, 0.16, STONE); solid(f, t - 0.14, t + 0.14, 11.6, 11.92, 0, 0.24, PALE); }
  strip(f, 0.02, W - 0.02, 12.18, 12.42, 0, 0.2, STONE, true);
  for (const t of cs) { for (const s of [-1, 1]) f.box(t + s * 0.78 - 0.13, t + s * 0.78 + 0.13, 12.44, 14.62, 0, 0.08, STONE); f.box(t - 0.95, t + 0.95, 14.62, 15.02, 0, 0.1, STONE); }
  const piers = [[0.02, 1.4], [3.44, 3.88], [5.92, 6.38], [8.42, 8.86], [10.9, 11.36], [13.4, W - 0.02]]; for (const [a, e] of piers) for (const y of [9.66, 14.12]) f.box(a, e, y, y + 0.24, 0, 0.05, STONE);
  // frieze with garlands between double consoles, the wide eaves
  strip(f, 0.02, W - 0.02, 15.04, 15.2, 0, 0.16, STONE, true); f.box(0.02, W - 0.02, 15.21, 16.7, 0, 0.05, PALE); const cons = [0.35, ...cs.flatMap(t => [t - 0.95, t + 0.95]).slice(1, -1), W - 0.35]; for (const t of cons) f.slab([[t - 0.11, 15.25], [t + 0.11, 15.25], [t + 0.11, 16.7], [t - 0.11, 16.7]], 0.05, 0.36, STONE); for (const t of cons) solid(f, t - 0.13, t + 0.13, 16.25, 16.72, 0.36, 0.72, STONE); for (const t of cs) bow(f, t, 0.62, 15.95, -0.3, 0.2, 0.05, 0.13, STONE);
  solid(f, -0.05, W + 0.05, 16.7, 16.95, -0.4, 0.85, PALE); solid(f, -0.1, W + 0.1, 16.95, 17.2, -0.4, 1, PALE); solid(f, -0.12, W + 0.12, 17.2, 17.32, -0.4, 1.08, ZINC);
  // dormer like a small tower, with vases beside it
  const g = f.sub([5.8, -0.1], [9, -0.1]), eyes = [flat(1.06, 0.78, 17.55, 18.5), flat(2.14, 0.78, 17.55, 18.5)].map(h => ({...h, rise: 0.36, seg: 6})); slabWall(g, rect(0, 3.2, 17.33, 20.1), eyes, BRICK, 0.2); eyes.forEach(h => { g.glaze(h, {frame: SASH, depth: 0.16, lights: 2, bar: 0.07, rail: true}); g.hood(h, STONE, 0.16, 0.06); }); for (const t of [0.12, 1.6, 3.08]) g.box(t - 0.12, t + 0.12, 17.34, 19.5, 0, 0.08, STONE); g.box(0.24, 1.48, 18.95, 19.15, 0, 0.05, STONE); g.box(1.72, 2.96, 18.95, 19.15, 0, 0.05, STONE); strip(g, 0, 3.2, 19.5, 19.7, 0, 0.14, STONE, true);
  for (const [p, q] of [[[0, -2.8], [0, -0.36]], [[3.2, -0.36], [3.2, -2.8]]] as [P2, P2][]) { const e = g.sub(p, q); e.face(rect(0, e.len, 17.33, 20.1), [], 0, BRICK); } g.quad([3.2, 17.33, -2.8], [0, 17.33, -2.8], [0, 20.1, -2.8], [3.2, 20.1, -2.8], BRICK); solid(g, -0.25, 3.45, 20.1, 20.5, -3, 0.28, PALE); g.slab([[0.5, 20.5], [2.7, 20.5], [2.2, 21.1], [1, 21.1]], -0.2, 0.05, STONE); g.tris([[0.5, 20.5, -0.2], [1, 21.1, -0.2], [2.2, 21.1, -0.2], [0.5, 20.5, -0.2], [2.2, 21.1, -0.2], [2.7, 20.5, -0.2]], STONE); solid(g, 1.42, 1.78, 21.1, 21.6, -0.2, 0.05, PALE);
  for (const t of [5.35, 9.45]) { solid(f, t - 0.24, t + 0.24, 17.32, 17.75, -0.6, -0.1, STONE); f.column(t, -0.35, 17.75, 18.35, 0.24, PALE, 8); solid(f, t - 0.17, t + 0.17, 18.35, 18.55, -0.52, -0.18, STONE); }
}

/** Water windows of one front: three storeys, with brick arches in stone. */
function waterBays(f: Front, cs: readonly number[], sills: readonly number[]) {
  const rows = [[sills[0], 6.05, 5.3], [7.75, 10.35, 9.6], [12.15, 14.75, 14.05]], all = rows.flatMap(([a, e]) => cs.map(t => flat(t, 1.42, a, e))); return {all, draw() {
    rows.forEach(([a, e, tr]) => cs.forEach(t => sash(f, flat(t, 1.42, a, e), tr)));
    for (const t of cs) { for (const y of [10.4, 14.8]) { f.box(t - 0.9, t + 0.9, y, y + 0.24, 0, 0.06, STONE); f.slab([[t - 0.78, y + 0.25], [t + 0.78, y + 0.25], ...Array.from({length: 5}, (_, k) => [t + 0.78 - 0.312 * (k + 0.5), y + 0.32 + 0.42 * (1 - ((k - 2) / 2.6) ** 2)] as P2)], 0, 0.045, ORNAMENT); bow(f, t, 0.92, y + 0.3, 0.5, 0.16, 0, 0.12, STONE); solid(f, t - 0.1, t + 0.1, y + 0.72, y + 1.04, 0, 0.18, STONE); } f.box(t - 0.9, t + 0.9, 6.08, 6.32, 0, 0.06, STONE); f.box(t - 0.85, t + 0.85, 6.45, 7.2, 0, 0.05, ORNAMENT); for (const s of [-0.42, 0.42]) f.slab(Array.from({length: 10}, (_, k) => [t + s + 0.26 * Math.cos(k * Math.PI / 5), 6.82 + 0.26 * Math.sin(k * Math.PI / 5)] as P2), 0.05, 0.095, BRICK); }
    const W = f.len, edge = [0, ...cs, W]; for (let i = 0; i + 1 < edge.length; i++) { const a = i ? edge[i] + 0.92 : 0.02, e = i + 2 < edge.length ? edge[i + 1] - 0.92 : W - 0.02; if (e - a < 0.12) continue; for (const y of [5.3, 9.55, 10.4, 13.5, 14.8]) f.box(a, e, y, y + 0.2, 0, 0.05, STONE); const m = (a + e) / 2; for (const y of [15, 10.75]) solid(f, m - 0.17, m + 0.17, y, y + 0.5, 0, 0.22, STONE); f.box(m - 0.16, m + 0.16, 15.5, 16.38, 0, 0.12, STONE); }
    strip(f, 0.02, W - 0.02, 7.3, 7.6, 0, 0.2, STONE, true); strip(f, 0.02, W - 0.02, 11.8, 12.05, 0, 0.2, STONE, true); strip(f, 0.02, W - 0.02, 16.1, 16.4, 0, 0.12, STONE, true); f.dentils(0.05, W - 0.05, 16.4, 16.55, 0.42, 0.5, 0.35, STONE); cornice(f, -0.2, W + (f.len > 6 ? 0.2 : -0.3), 16.55, 0.62);
  }};
}
/** Stone balustrade with openings, on a plinth. */
function parapet(f: Front, t0: number, t1: number, y: number, h: number, o: number) { solid(f, t0, t1, y, y + 0.16, o - 0.22, o, STONE); solid(f, t0, t1, y + h - 0.16, y + h, o - 0.25, o + 0.03, STONE); const n = Math.round((t1 - t0) / 0.34); for (let k = 0; k <= n; k++) { const wide = k % 6 === 0 ? 0.16 : 0.07, t = Math.max(t0 + wide, Math.min(t1 - wide, t0 + k * (t1 - t0) / n)); solid(f, t - wide, t + wide, y + 0.16, y + h - 0.16, o - 0.19, o - 0.05, k % 6 ? PALE : STONE); } }

function water() {
  const r = new Front(tools, ...RISALIT), W = r.len, cs = [1.87, 4.42, 6.97], bays = waterBays(r, cs, [3.4, 7.75, 12.15]), cellar = cs.flatMap(t => [flat(t - 0.42, 0.62, 1.05, 1.95), flat(t + 0.42, 0.62, 1.05, 1.95)]); slabWall(r, rect(0.01, W - 0.01, 0, 3.05), cellar, PALE, 0.26); slabWall(r, rect(0.01, W - 0.01, 3.05, 17.1), bays.all, BRICK, 0.26); bays.draw(); cellar.forEach(h => r.glaze(h, {frame: IRON, depth: 0.2, lights: 4, bar: 0.04, rail: true}));
  strip(r, 0.02, W - 0.02, 2.9, 3.22, 0, 0.2, STONE, true); parapet(r, -0.1, W + 0.1, 17.15, 0.95, 0.45);
  solid(r, -0.12, 0.42, 17.15, 18.5, -0.1, 0.47, STONE); { const c = r.at(0.15, 0.19), q = (s: number, u: number): P3 => { const [x, z] = r.at(0.15 + s, 0.19 + u); return [x, 18.5, z]; }, ring = [q(-0.2, -0.2), q(0.2, -0.2), q(0.2, 0.2), q(-0.2, 0.2)], tip: P3 = [c[0], 19.3, c[1]]; hull(tools, [[ring, STONE], ...[0, 1, 2, 3].map(i => [[ring[i], ring[(i + 1) % 4], tip], STONE] as [P3[], Col])]); }
  // stone dormer in the middle
  const d = r.sub([3.3, -0.05], [5.54, -0.05]), eye = flat(1.12, 1, 17.4, 18.95); slabWall(d, rect(0, 2.24, 17.15, 19.4), [eye], STONE, 0.2); d.glaze(eye, {frame: SASH, depth: 0.16, lights: 2, transoms: [18.45], bar: 0.08, rail: true}); for (const t of [0.2, 2.04]) solid(d, t - 0.15, t + 0.15, 17.15, 19.1, 0, 0.16, PALE); solid(d, -0.12, 2.36, 19.1, 19.4, -2.4, 0.24, PALE); for (const [p, q] of [[[0, -2.4], [0, -0.36]], [[2.24, -0.36], [2.24, -2.4]]] as [P2, P2][]) { const e = d.sub(p, q); e.face(rect(0, e.len, 17.15, 19.1), [], 0, TILE); } d.slab([[0.05, 19.4], [2.19, 19.4], [1.5, 20.5], [0.74, 20.5]], -0.3, 0.12, STONE); d.tris([[0.05, 19.4, -0.3], [0.74, 20.5, -0.3], [1.5, 20.5, -0.3], [0.05, 19.4, -0.3], [1.5, 20.5, -0.3], [2.19, 19.4, -0.3]], STONE); solid(d, 0.92, 1.32, 20.5, 21.3, -0.25, 0.08, PALE); for (const t of [0.12, 2.12]) solid(d, t - 0.11, t + 0.11, 19.4, 20.05, -0.15, 0.12, PALE);
  const s = new Front(tools, ...RETURN); slabWall(s, rect(0.01, s.len - 0.36, 0, 17.1), [], BRICK, 0.2); strip(s, 0.01, s.len - 0.37, 2.9, 3.22, 0, 0.12, STONE, true); for (const y of [7.3, 11.8]) strip(s, 0.7, s.len - 0.37, y, y + 0.26, 0, 0.14, STONE, true); strip(s, 0.7, s.len - 0.37, 16.55, 17.14, 0, 0.42, PALE, true); parapet(s, 0.3, s.len - 0.5, 17.15, 0.95, 0.3);
  const f = new Front(tools, ...BALCONY), two = waterBays(f, [1.55, 3.85], [3.3, 7.75, 12.15]), c2 = [1.55, 3.85].map(t => flat(t, 1.1, 0.6, 2)); slabWall(f, rect(0.01, f.len - 0.01, 0, 2.6), c2, PALE, 0.26); slabWall(f, rect(0.01, f.len - 0.01, 2.6, 17.1), two.all, BRICK, 0.26); two.draw(); c2.forEach(h => f.glaze(h, {frame: SASH, depth: 0.2, lights: 3, bar: 0.06, rail: true}));
  // stone terrace on two columns, iron balcony above it
  solid(f, 0.02, f.len - 0.05, 2.5, 2.72, 0, 1.3, STONE); parapet(f, 0.02, f.len - 0.05, 2.72, 0.7, 1.28); for (const t of [0.3, 2.65, 4.95]) { f.column(t, 1.05, 0, 2.5, 0.16, PALE, 8); }
  solid(f, 0.02, f.len - 0.05, 7.12, 7.29, 0.01, 1.05, IRON); for (const y of [7.6, 8.3]) solid(f, 0.02, f.len - 0.05, y, y + 0.05, 1, 1.05, IRON); for (let k = 0; k <= 18; k++) { const t = 0.045 + k * (f.len - 0.14) / 18; solid(f, t - 0.02, t + 0.02, 7.29, 8.3, 1.005, 1.045, IRON); } for (const t of [0.12, 2.7, 5.1]) f.slab([[t - 0.04, 6.3], [t + 0.04, 6.3], [t + 0.04, 7.12], [t - 0.04, 7.12]], 0, 0.9, IRON);
  // mansard dormer over the two bays
  const m = f.sub([2.0, 0.1], [3.5, 0.1]), e = flat(0.75, 0.95, 17.4, 18.6); slabWall(m, [[0, 17.15], [1.5, 17.15], [1.5, 18.6], [0.75, 19.5], [0, 18.6]], [e], WOOD, 0.16); m.glaze(e, {frame: SASH, depth: 0.14, lights: 2, transoms: [18.25], bar: 0.07, rail: true}); const at = (t: number, y: number, o: number): P3 => { const [x, z] = m.at(t, o); return [x, y, z]; }; hull(tools, [[[at(-0.15, 18.6, 0.15), at(0.75, 19.8, 0.15), at(1.65, 18.6, 0.15)], ZINC], [[at(-0.15, 18.6, -2.2), at(0.75, 19.8, -2.2), at(1.65, 18.6, -2.2)], ZINC], [[at(-0.15, 18.6, 0.15), at(0.75, 19.8, 0.15), at(0.75, 19.8, -2.2), at(-0.15, 18.6, -2.2)], TILE], [[at(1.65, 18.6, 0.15), at(0.75, 19.8, 0.15), at(0.75, 19.8, -2.2), at(1.65, 18.6, -2.2)], TILE], [[at(-0.15, 18.6, 0.15), at(1.65, 18.6, 0.15), at(1.65, 18.6, -2.2), at(-0.15, 18.6, -2.2)], ZINC]]);
}

export function buildNieuweDoelenstraat12(_w: number, _d: number, b: BuildingTools & {mark?: (n: string) => void}) {
  tools = b; const whole = source as never as ShellSource;
  addShell(b, {...whole, surfaces: setBackShell(whole.surfaces, [STREET, BALCONY, RETURN, RISALIT])}, {wall: BRICK, roof: TILE}); b.mark?.('shell'); street(); water();
}
