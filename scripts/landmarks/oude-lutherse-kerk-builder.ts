/**
 * Oude Lutherse Kerk, Singel 411 at the Spui (1632-1633; now the aula of the University of Amsterdam), with the 1884 wing on the
 * Handboogstraat. BAG 0363100012165085.
 *
 * Outline: BAG; the Spui wall follows its curve as eight straight bays between the buttress strips. Heights above the pavement from 3DBAG
 * LoD2.2: walls 12.3 m, ridges 21.9 (hall), 18.5 (Spui aisle) and 18.4 (south aisle), wing 14.8 and 17.4. Fronts read from Gemeente
 * Amsterdam panoramas (CC BY 4.0): Spui b_20250109_1300_Track10_Sphere_00046/_00047, b_20250120_0926_Track03_Sphere_00038,
 * TMX7316010203-002033_pano_0000_000722, recording_2025-06-30_05-16-46_00743/_00747; Singel b_20250109_1300_Track05_Sphere_00353,
 * recording_2025-06-16_06-42-40_00607; Handboogstraat TMX7316010203-001050_pano_0000_000435/_000436, 001054_pano_0000_000803.
 * No photo shows the south court: its wall is inferred.
 *
 * Native metres: x along the Singel front to the south-east, z towards the Singel.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {upwardRoofPlane} from './house-geometry';
import {Front, outline, rect, roof, round, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';

const WALL = 12.6, LID = 12.3, FRONT_Z = 28.78;
/** Palette names: the weathered dark stone of caps and copings, black iron, the red brick of the Handboogstraat wing. */
const CAP: Col = 'greyBrick', IRON: Col = 'bronze', WING: Col = 'red';
/** The Spui wall of the BAG outline from the Handboogstraat houses to the Singel corner, and the places of its buttress strips along it. */
const SPUI: P2[] = [[-18.01, -8.26], [-17.75, -3.81], [-17.61, -1.81], [-16.29, 18.02], [-14.28, 25.41], [-12.11, 28.78]];
const STRIPS = [0, 3.75, 8.7, 14.4, 19.35, 24.25, 29.45, 33.9, 38];

type P3 = [number, number, number];
const flat = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});
const low = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1, rise: w * 0.24});
/** Point `s` metres along a polyline. */
function along(line: P2[], s: number): P2 {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (s <= L || i === line.length - 1) { const k = Math.min(1, s / L); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
    s -= L;
  }
  return line[line.length - 1];
}

export function buildOudeLutherseKerk(b: BuildingTools) {
  // --- windows ------------------------------------------------------------------------------------------------------------------------------
  /** Curved glazing bar: an arc about (cx, cy) drawn flat at depth o. */
  const arc = (f: Front, cx: number, cy: number, r: number, a0: number, a1: number, w: number, o: number, n = 4) => {
    const at = (q: number, k: number): P2 => { const g = a0 + (a1 - a0) * k / n; return [cx + q * Math.cos(g), cy + q * Math.sin(g)]; };
    const ring = [...Array.from({length: n + 1}, (_, k) => at(r + w / 2, k)), ...Array.from({length: n + 1}, (_, k) => at(r - w / 2, n - k))];
    f.face(a1 > a0 ? ring : ring.reverse(), [], o, 'frame');
  };
  /** One light: panes `cols` wide under an arched head filled with intersecting tracery. */
  const light = (f: Front, h: Hole, cols: number, pitch: number, d: number) => {
    const w = h.w, rise = h.rise ?? 0, s = h.y1 - rise, x0 = h.t - w / 2, R = w * 0.62, r = (w * w / 4 + rise * rise) / (2 * rise), cy = h.y1 - r, bar = 0.06;
    for (let k = 1; k < cols; k++) {
      const x = x0 + w * k / cols; f.patch(x - bar / 2, x + bar / 2, h.y0, s, d + 0.06, 'frame');
      for (const m of [1, -1]) { let g = 0; while (g < 1.5 && Math.hypot(x + m * R * (1 - Math.cos(g)) - h.t, s + R * Math.sin(g) - cy) < r) g += 0.05; if (g > 0.15) arc(f, x + m * R, s, R, m > 0 ? Math.PI : 0, m > 0 ? Math.PI - g : g, bar, d + 0.065, 3); }
    }
    const n = Math.max(2, Math.round((s - h.y0) / pitch));
    for (let i = 1; i <= n; i++) { const y = h.y0 + (s - h.y0) * i / n, q = i % 3 === 0 || i === n ? 0.11 : bar; f.patch(x0, x0 + w, y - q / 2, y + q / 2, d + 0.07, 'frame'); }
  };
  /** A round-headed church window of `n` lights in a broad white frame, its opening cut in the wall. */
  const churchWindow = (f: Front, h: Hole, n: number, cols: number, o = 0) => {
    const d = o - 0.28, F = n === 1 ? 0.17 : 0.2, mull = n > 2 ? 0.16 : 0.2, R = h.w / 2, spring = h.y1 - (h.rise ?? 0);
    f.face(outline(h, 0, 14), [], d, 'glass');
    const inner: Hole = {t: h.t, w: h.w - 2 * F, y0: h.y0 + F, y1: h.y1 - F, rise: (h.rise ?? 0) - F}, ring = outline(inner, 0, 14);
    f.face(outline(h, 0, 14), [ring], o - 0.07, 'frame'); f.rim(ring, d, o - 0.07, 'frame', true);
    const L = inner.w / n, hs = Array.from({length: n}, (_, i) => { const w = L - (n > 1 ? mull : 0), rise = w / 2; return {t: h.t - inner.w / 2 + L * (i + 0.5), w, y0: inner.y0, y1: spring + rise, rise} as Hole; });
    for (let i = 1; i < n; i++) { const t = h.t - inner.w / 2 + L * i; const m = n === 4 && i === 2 ? 0.3 : mull; f.box(t - m / 2, t + m / 2, inner.y0, spring + (n > 2 ? 0.1 : 0), d, d + 0.16, 'frame'); }
    if (n === 1) light(f, {...inner}, cols, 0.55, d);
    else for (const l of hs) { light(f, l, cols, 0.55, d); f.hood({...l, y1: l.y1}, 'frame', mull * 0.8, 0.14, -0.01, d); }
    if (n === 2) { for (const s of [-1, 1]) arc(f, h.t + s * L * 0.98, spring, L * 0.98, s < 0 ? 0 : Math.PI, s < 0 ? Math.PI / 3.1 : Math.PI - Math.PI / 3.1, 0.12, d + 0.15, 4); f.patch(h.t - 0.03, h.t + 0.03, spring + L * 0.45, inner.y1, d + 0.06, 'frame'); }
    if (n === 4) {
      const q = R * 0.27, cy = inner.y1 - q - 0.02; arc(f, h.t, cy, q, 0, 2 * Math.PI, 0.12, d + 0.155, 12); f.patch(h.t - 0.04, h.t + 0.04, cy - q, cy + q, d + 0.08, 'frame'); f.patch(h.t - q, h.t + q, cy - 0.04, cy + 0.04, d + 0.085, 'frame');
      for (const s of [-1, 1]) arc(f, h.t + s * L, spring, L, 0, Math.PI, 0.12, d + 0.15, 8);
    }
    f.box(h.t - R - 0.15, h.t + R + 0.15, h.y0 - 0.2, h.y0, o, o + 0.14, CAP);
  };
  /** Ground-floor windows: one or two lights under flat arches in white frames. */
  const lowHoles = (t: number, w: number, y0 = 1.95, y1 = 3.8): Hole[] => (w > 2 ? [-1, 1].map(s => low(t + s * w / 4, w / 2 - 0.26, y0, y1)) : [low(t, w - 0.26, y0, y1)]);
  const lowWindow = (f: Front, hs: Hole[], o = 0) => {
    for (const h of hs) { f.face(outline(h), [], o - 0.22, 'glass'); light(f, h, 3, 0.62, o - 0.22); f.surround(h, 'frame', 0.14, 0.06, o); }
    const a = hs[0].t - hs[0].w / 2 - 0.15, e = hs[hs.length - 1].t + hs[hs.length - 1].w / 2 + 0.15; f.box(a, e, hs[0].y0 - 0.16, hs[0].y0, o, o + 0.13, 'stone');
  };
  /** Street lantern: glass body, iron hood and foot. */
  const lantern = (x: number, y: number, z: number, k = 1) => {
    b.add(new T.CylinderGeometry(0.27 * k, 0.16 * k, 0.55 * k, 6), 'frame', x, y, z); b.add(new T.ConeGeometry(0.34 * k, 0.28 * k, 6), IRON, x, y + 0.41 * k, z);
    b.box(x, y - 0.38 * k, z, 0.14 * k, 0.12 * k, 0.14 * k, IRON);
  };
  /** Lantern on an iron bracket. */
  const lamp = (f: Front, t: number, y: number, o: number, out: number) => { f.box(t - 0.03, t + 0.03, y, y + 0.06, 0, o + out, IRON); f.box(t - 0.04, t + 0.04, y - 0.5, y + 0.1, 0, 0.18, IRON); const [x, z] = f.at(t, o + out); lantern(x, y + 0.42, z, 0.85); };
  /** The hole in the wall behind a door case, clear of the case's own reveal. */
  const shell = (h: Hole): Hole => ({t: h.t, w: h.w + 0.3, y0: 0.1, y1: h.y1 + 0.15, rise: h.w / 2 + 0.15});
  /** Arched church door in a stone frame with pilasters and a cornice. */
  const portal = (f: Front, h: Hole, half: number, top: number, text?: string) => {
    f.face(outline(h), [], -0.3, 'green'); f.box(h.t - 0.04, h.t + 0.04, h.y0, h.y1 - 0.05, -0.3, -0.22, IRON);
    for (const s of [-1, 1]) for (const [y0, y1] of [[0.55, 1.35], [1.55, 2.6]]) { const g = h.t + s * h.w / 4, w = h.w / 4 - 0.13; f.box(g - w, g + w, h.y0 + y0 - 0.3, h.y0 + y1 - 0.3, -0.3, -0.24, 'green'); }
    const frame: P2[] = [[h.t - half, 0], [h.t + half, 0], [h.t + half, top - 0.3], [h.t - half, top - 0.3]], cut = outline({...h, y0: 0.001}, 0.02);
    f.face(frame, [cut], 0.14, 'stone'); f.rim(frame, 0, 0.14, 'stone'); f.rim(cut, -0.3, 0.14, 'stone', true);
    f.hood(h, 'stone', 0.2, 0.22, 0.1); f.box(h.t - 0.16, h.t + 0.16, h.y1 + 0.02, h.y1 + 0.42, 0.14, 0.3, 'stone');
    for (const s of [-1, 1]) { const t = h.t + s * (half - 0.27); f.box(t - 0.23, t + 0.23, 0, top - 0.95, 0.14, 0.26, 'stone'); f.box(t - 0.3, t + 0.3, 0, 0.45, 0.14, 0.32, 'stone'); f.box(t - 0.3, t + 0.3, top - 1.12, top - 0.95, 0.14, 0.34, 'stone'); }
    f.box(h.t - half - 0.05, h.t + half + 0.05, top - 0.9, top - 0.3, 0.14, 0.24, 'stone'); f.run([[0, top - 0.3], [0.3, top - 0.3], [0.52, top - 0.08], [0.52, top], [0, top + 0.12]], h.t - half - 0.28, h.t + half + 0.28, 'stone');
    f.box(h.t - h.w / 2 - 0.3, h.t + h.w / 2 + 0.3, 0, h.y0, 0.14, 0.75, CAP);
    lamp(f, h.t - half + 0.2, 3.3, 0.2, 0.95);
    if (text) strokeLetters(f, text, h.t, top - 0.6, 0.3, 0.2, IRON, 2 * half - 0.5);
  };
  const anchor = (f: Front, t: number, y: number, o = 0, h = 1) => f.box(t - 0.045, t + 0.045, y, y + h, o, o + 0.07, IRON);
  const plinth = (f: Front, t0: number, t1: number) => { f.box(t0, t1, 0, 1.42, 0, 0.1, 'brick'); f.run([[0, 1.42], [0.18, 1.42], [0.18, 1.56], [0.02, 1.7], [0, 1.7]], t0, t1, CAP); };
  const vase = (x: number, y: number, z: number, k = 1) => { b.box(x, y, z, 0.55 * k, 0.28 * k, 0.55 * k, CAP); b.add(new T.SphereGeometry(0.34 * k, 8, 6), CAP, x, y + 0.55 * k, z); b.add(new T.ConeGeometry(0.15 * k, 0.4 * k, 6), CAP, x, y + 1.02 * k, z); };
  /** Stone coping along the slopes of a gable whose outline is `ring`. */
  const coping = (f: Front, pts: P2[], back: number, w = 0.24, out = 0.14) => {
    const nor = pts.slice(1).map((q, i) => { const p = pts[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]), up = q[0] > p[0] ? 1 : -1; return [-(q[1] - p[1]) / L * up, (q[0] - p[0]) / L * up] as P2; });
    const outer = pts.map((p, i) => { const a = nor[Math.max(0, i - 1)], c = nor[Math.min(nor.length - 1, i)], k = w / (1 + a[0] * c[0] + a[1] * c[1]); return [p[0] + (a[0] + c[0]) * k, p[1] + (a[1] + c[1]) * k] as P2; });
    const r = [...pts, ...outer.reverse()]; f.prism(T.ShapeUtils.area(r.map(v => new T.Vector2(...v))) > 0 ? r : r.reverse(), back, out, CAP);
  };
  /** The block on top of a gable: panel, cornice and a segment. */
  const crown = (f: Front, m: number, y: number, h: number, half: number, back: number) => {
    f.prism(rect(m - half, m + half, y, y + h), back, 0.1, 'brick'); f.prism(rect(m - half - 0.14, m + half + 0.14, y - 0.02, y + 0.2), back - 0.05, 0.2, CAP);
    f.prism(rect(m - half - 0.32, m + half + 0.32, y + h, y + h + 0.3), back - 0.15, 0.42, CAP); f.prism(outline({t: m, w: 2 * half + 0.3, y0: y + h + 0.3, y1: y + h + 0.75, rise: 0.4}, 0, 8), back - 0.08, 0.3, CAP);
  };
  const oculus = (f: Front, t: number, y: number, rx: number, ry: number) => {
    const oval = (k: number) => Array.from({length: 14}, (_, i) => [t + rx * k * Math.cos(i * Math.PI / 7), y + ry * k * Math.sin(i * Math.PI / 7)] as P2);
    f.slab(oval(1.35), 0, 0.15, CAP, [oval(1)]); f.face(oval(1), [], 0.06, IRON); for (const k of [-0.35, 0.15]) f.box(t - rx * 0.85, t + rx * 0.85, y + ry * k, y + ry * (k + 0.2), 0.06, 0.12, CAP);
  };

  // --- the curved Spui side ------------------------------------------------------------------------------------------------------------------
  const wall = STRIPS.map(s => along(SPUI, s)), centre = (i: number) => (i === 0 ? 2.05 : i === 7 ? 36.05 : (STRIPS[i] + STRIPS[i + 1]) / 2) - STRIPS[i];
  const inner = wall.map((p, i) => { const a = wall[Math.max(0, i - 1)], e = wall[Math.min(8, i + 1)], L = Math.hypot(e[0] - a[0], e[1] - a[1]); return [p[0] + (e[1] - a[1]) / L * 0.4, p[1] - (e[0] - a[0]) / L * 0.4] as P2; });
  for (let i = 0; i < 8; i++) {
    const f = new Front(b, wall[i], wall[i + 1]), k = f.len / (STRIPS[i + 1] - STRIPS[i]), c = centre(i) * k, L = f.len, tall = i === 2 || i === 5, door = i === 1 || i === 6, narrow = i === 0 || i === 7;
    const w = narrow ? 1.5 : 2.95, big = round(c, w, 5.7, tall ? 13.1 : 10.4), ground = door ? [round(c, 1.65, 0.3, 3.45)] : lowHoles(c, narrow ? 1.5 : 2.9);
    const slope: P2[] = [[2.35, WALL], [2.35, 13.45], [1.75, 14.3], [1.2, 15.7], [1.0, 16.4]], right = slope.map(([t, y]) => [c + t, y] as P2), left = slope.map(([t, y]) => [c - t, y] as P2).reverse();
    f.wall(tall ? [[0, 0], [L, 0], [L, WALL], ...right, ...left, [0, WALL]] : rect(0, L, 0, WALL), [big, ...(door ? ground.map(shell) : ground)], 'brick', 0, 0.28);
    churchWindow(f, big, narrow ? 1 : 2, narrow ? 5 : 4);
    if (door) portal(f, ground[0], 1.6, 4.75, i === 1 ? 'EVANGELISCH LUTHERSE GEMEENTE' : undefined); else lowWindow(f, ground);
    if (door) { plinth(f, 0, c - 1.6); plinth(f, c + 1.6, L); } else plinth(f, 0, L);
    if (tall) {
      coping(f, right.slice(1), -0.45); coping(f, left.slice(0, -1), -0.45); crown(f, c, 16.4, 1.35, 1.0, -0.45); oculus(f, c, 15.0, 0.5, 0.36);
      const r: P2[] = [[c - 2.3, LID - 0.1], [c + 2.3, LID - 0.1], [c + 2.3, LID + 0.35], [c, 15.9], [c - 2.3, LID + 0.35]]; f.prism(r, -4.6, -0.42, 'slate');
    }
    // parapet coping, broken by the gables
    for (const [t0, t1] of tall ? [[0, c - 2.35], [c + 2.35, L]] : [[0, L]]) f.box(t0, t1, WALL, WALL + 0.2, -0.45, 0.16, CAP);
    const back = new Front(b, inner[i], inner[i + 1]); back.patch(0, back.len, LID, WALL, 0, 'brick');
    anchor(f, c, tall ? 13.55 : 11.05, 0, tall ? 0.7 : 1); if (!door) { anchor(f, c, 4.25); if (!narrow) for (const s of [-1, 1]) f.prism([[c + s * 1.35 - 0.2, 4.75], [c + s * 1.35, 4.42], [c + s * 1.35 + 0.2, 4.75], [c + s * 1.35, 5.08]], -0.01, 0.09, CAP); }
  }
  // buttress strips with their caps and vases, standing across the corners between the bays
  for (let i = 1; i < 8; i++) {
    const [p, q] = [wall[i - 1], wall[i + 1]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), u: P2 = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], half = 0.58, at = wall[i], big = [2, 3, 5, 6].includes(i);
    const f = new Front(b, [at[0] - u[0] * half, at[1] - u[1] * half], [at[0] + u[0] * half, at[1] + u[1] * half]), W = 2 * half, top = big ? 13.2 : 12.7;
    f.box(0, W, 0, top, -0.25, 0.24, 'brick'); f.box(-0.07, W + 0.07, 0, 1.42, -0.2, 0.34, 'brick'); f.box(-0.1, W + 0.1, 1.42, 1.62, -0.2, 0.42, CAP);
    const cap = (o: number, y0: number, y1: number) => { const [x, z] = f.at(half, (o - 0.45) / 2); b.box(x, y0, z, W + 0.1 + o * 0.7, y1 - y0, o + 0.45, CAP, -Math.atan2(u[1], u[0])); };
    cap(0.36, top - 0.45, top - 0.2); cap(0.55, top - 0.2, top + 0.08); const [x, z] = f.at(half, 0.02); vase(x, top + 0.08, z, big ? 1.2 : 0.95);
    anchor(f, half, 10.6, 0.24); anchor(f, half, 7.2, 0.24, 1.2); anchor(f, half, 3.6, 0.24);
  }

  // --- the Singel front with its two gables ----------------------------------------------------------------------------------------------------
  {
    const f = new Front(b, [-12.11, FRONT_Z], [9.35, FRONT_Z]), L = f.len, M = 7.6, S = 17.2;
    const bigL: P2[] = [[1.9, 12.45], [3.7, 15.7], [5.2, 18.3], [6.6, 20.6]], bigR: P2[] = [[8.6, 20.6], [10, 18.3], [11.5, 15.7], [13.4, 12.45]], smL: P2[] = [[13.4, 12.45], [14.9, 15.2], [16.35, 17.4]], smR: P2[] = [[18.05, 17.4], [19.2, 15.2], [20.3, 12.45]];
    const big = round(M, 4.55, 5.6, 14.6), small = round(S, 3.05, 5.7, 12.9), door = round(14, 2.15, 0.3, 3.6), lows = [lowHoles(5, 3.1), lowHoles(9.9, 2.6), lowHoles(17.5, 2.4)], attic = round(M, 1.5, 16.9, 18.7);
    const top: P2[] = [[L, 12.2], [20.3, 12.2], ...smR.slice().reverse(), ...smL.slice().reverse(), ...bigR.slice().reverse().slice(1), ...bigL.slice().reverse(), [1.9, 12.2], [0, 12.2]];
    f.wall([[0, 0], [L, 0], ...top], [big, small, shell(door), ...lows.flat(), attic], 'brick', 0, 0.28);
    f.face([[0, LID - 0.1], ...top.slice().reverse(), [L, LID - 0.1]] as P2[], [], -0.45, 'brick');
    churchWindow(f, big, 4, 3); churchWindow(f, small, 4, 2); portal(f, door, 1.75, 4.7); lows.forEach(h => lowWindow(f, h));
    plinth(f, 0, 14 - 1.75); plinth(f, 14 + 1.75, L);
    for (const h of [big, small]) f.hood(h, CAP, 0.12, 0.05, 0.42);
    f.blind(attic, 'brick', 0.2); f.hood(attic, CAP, 0.2, 0.08, 0.02); for (const s of [-1, 1]) f.box(M + s * 0.38 - 0.22, M + s * 0.38 + 0.22, 17.2, 17.95, -0.2, -0.13, IRON);
    oculus(f, M, 19.7, 0.62, 0.4); oculus(f, S, 15.1, 0.55, 0.38);
    for (const [t0, t1] of [[3.75, M - 0.95], [M + 0.95, 11.45]]) f.box(t0, t1, 15.75, 15.95, 0, 0.07, 'stone');
    for (const [t0, t1] of [[5.25, M - 0.95], [M + 0.95, 9.95]]) f.box(t0, t1, 18.2, 18.4, 0, 0.07, 'stone');
    for (const [t0, t1] of [[15.0, S - 0.9], [S + 0.9, 19.1]]) f.box(t0, t1, 14.9, 15.08, 0, 0.07, 'stone');
    for (const p of [bigL, bigR, smL, smR]) coping(f, p, -0.5);
    crown(f, M, 20.6, 1.3, 1.0, -0.5); crown(f, S, 17.4, 1.1, 0.85, -0.5);
    // shoulders: flat copings with a volute and a vase
    for (const [t0, t1, v, o] of [[-0.1, 1.95, 1.35, 0.35], [20.25, L + 0.1, 20.75, 21.2]]) { f.box(t0, t1, 12.2, 12.5, -0.56, 0.25, CAP); f.put(new T.CylinderGeometry(0.42, 0.42, 0.5, 10).rotateX(Math.PI / 2).translate(v, 12.9, -0.15), CAP); const [x, z] = f.at(o, -0.15); vase(x, 12.5, z, 0.9); }
    for (const t of [2.4, 12.4, 13.5, 20.4]) for (const y of [6.4, 10.2]) anchor(f, t, y, 0, 1.1);
  }

  // --- roofs of the three aisles ---------------------------------------------------------------------------------------------------------------
  const E = LID + 0.02, zF = FRONT_Z - 0.45, back = (x: number): number => -6.88 + (x - 0.06) * 0.0764;
  const hall: P2[] = [...inner.slice(0, 8), [-11.75, zF], [9.35, zF], [9.35, 24.2], [9.85, -3.3], [3.2, -3.3], [3.2, back(3.2)]];
  b.add(upwardRoofPlane(new T.Shape(hall.map(p => new T.Vector2(...p))), LID), 'slate');
  const vf = -10.05, vb = -8.5, r1f = -4.5, r1b = -2.9, r2f = 5.2, r2b = 6.3;
  roof(b, [[vf, E, zF], [r1f, 21.9, zF], [r1b, 21.9, back(r1b)], [vb, E, back(vb)]], 'slate'); roof(b, [[r1f, 21.9, zF], [1.35, E, zF], [3.2, E, back(3.2)], [r1b, 21.9, back(r1b)]], 'slate');
  roof(b, [[1.35, E, zF], [r2f, 18.4, zF], [r2b, 18.4, -3.3], [3.2, E, -3.3]], 'slate'); roof(b, [[r2f, 18.4, zF], [8.15, E, zF], [9.7, E, -3.3], [r2b, 18.4, -3.3]], 'slate');
  // Spui aisle: ridge inside the curved wall, hipped at the Singel end
  const ridge = (z: number): P3 => { const q = Math.max(back(-12.1), Math.min(20.6, z)); return [-12.1 - (q + 7.8) * 0.014, 18.5, q]; };
  inner.slice(1, 8).forEach((p, i) => { const a = inner[i]; const A = i === 0 ? [a[0], back(a[0])] as P2 : a; if (p[1] < 26) roof(b, [[A[0], E, A[1]], [p[0], E, p[1]], ridge(p[1]), ridge(A[1])], 'slate'); });
  const tip = ridge(99), last = inner[7]; roof(b, [[last[0], E, last[1]], [-10.2, E, 25.6], tip], 'slate'); roof(b, [[-10.2, E, 25.6], [vb, E, back(vb)], ridge(-99), tip], 'slate');
  // rear gables above the wing and the neighbours
  {
    const f = new Front(b, [3.2, back(3.2)], [-18.01, -8.26]), t = (x: number) => (3.2 - x) / 21.21 * f.len;
    f.wall([[0, 0], [f.len, 0], [f.len, WALL], [t(-17.4), WALL], [t(-12.1), 18.5], [t(vb), E], [t(r1b), 21.9], [0, E]], [], 'brick');
    const g = new Front(b, [9.85, -3.3], [3.2, -3.3]); g.wall([[0, 0], [g.len, 0], [g.len, E], [9.85 - r2b, 18.4], [0.15, E]], [], 'brick');
  }
  // --- south side: the aisle wall over a low lean-to (inferred) ---------------------------------------------------------------------------------
  {
    const f = new Front(b, [9.35, FRONT_Z], [9.35, 24.2]), g = new Front(b, [9.35, 24.2], [9.85, -3.3]), wins = [7, 15.5, 23.5].map(t => round(t, 2.4, 5.6, 10.6));
    f.wall(rect(0, f.len, 0, LID), [], 'brick'); g.wall(rect(0, g.len, 0, LID), wins, 'brick', 0, 0.28); wins.forEach(h => churchWindow(g, h, 2, 3)); g.box(0, g.len, LID - 0.3, LID, 0, 0.25, CAP);
    const s = new Front(b, [10.9, 23.9], [12.57, -2.94]), p = (q: Front, t: number, o: number, y: number): P3 => { const [x, z] = q.at(t, o); return [x, y, z]; }, hs = Array.from({length: 7}, (_, i) => flat(2.4 + i * 3.6, 1.0, 0.7, 1.75));
    s.wall(rect(0, s.len, 0, 2.05), hs, 'brick', 0, 0.16); hs.forEach(h => { s.glaze(h, {frame: 'frame', lights: 2, depth: 0.16}); s.surround(h, 'frame', 0.09, 0.05); });
    roof(b, [p(s, 0, 0, 2.05), p(s, s.len, 0, 2.05), [9.84, 3.5, -2.94], [9.36, 3.5, 23.9]], 'slate');
    const e = new Front(b, [9.36, 23.9], [10.9, 23.9]); e.wall([[0, 0], [e.len, 0], [e.len, 2.05], [0, 3.5]], [], 'brick');
    const w = new Front(b, [12.57, -2.94], [9.84, -2.94]); w.wall([[0, 0], [w.len, 0], [w.len, 3.5], [0, 2.05]], [], 'brick');
  }

  // --- the wing on the Handboogstraat ------------------------------------------------------------------------------------------------------------
  {
    const TOP = 14.8, ring: P2[] = [[9.85, -2.94], [22.58, -3.85], [22.54, -20.4], [1.85, -20.4], [0.26, -8.45], [0.06, back(0.06)], [3.2, back(3.2)], [3.2, -3.3]];
    const courts: P2[][] = [[[19.2, -4.8], [21.3, -4.9], [20.8, -8.7], [18.9, -8.6]], [[11.7, -10.3], [15.7, -10.2], [15.8, -14.7], [11.9, -14.9]], [[4.1, -13.6], [6.6, -13.4], [7.0, -17.9], [3.9, -18.2]]];
    const shape = new T.Shape(ring.map(p => new T.Vector2(...p))); shape.holes = courts.map(c => new T.Path(c.map(p => new T.Vector2(...p)))); b.add(upwardRoofPlane(shape, TOP), 'concrete');
    const sash = (f: Front, h: Hole) => { f.glaze(h, {frame: 'stone', lights: 2, transoms: [h.y0 + (h.y1 - h.y0) * 0.66], bar: 0.1, depth: 0.2}); };
    ring.forEach((p, i) => {
      if (i === 2) return; const q = ring[(i + 1) % ring.length];
      const f = new Front(b, p, q), hs = i === 0 ? [4.4, 7.2, 10].flatMap(t => [1.2, 5.4, 9.4].map(y => flat(t, 1.5, y, y + 2.7))) : [];
      f.wall(rect(0, f.len, 0, TOP), hs, WING, 0, 0.2); hs.forEach(h => sash(f, h)); if (i < 2) f.box(0, f.len, TOP - 0.3, TOP + 0.06, 0, 0.2, 'stone');
    });
    for (const c of courts) c.forEach((p, i) => { const q = c[(i + 1) % 4], f = new Front(b, q, p); f.wall(rect(0, f.len, 0, TOP), f.len > 3 ? [flat(f.len / 2, 1.3, 9.4, 12), flat(f.len / 2, 1.3, 5.4, 8)] : [], WING, 0, 0.2); if (f.len > 3) for (const y of [9.4, 5.4]) sash(f, flat(f.len / 2, 1.3, y, y + 2.6)); });

    // street front: a ground floor of tall shop-high windows under dark hoods, two upper floors, a mansard
    const EAVE = 13.3, knee: P2 = [10.9, -25.3], street = [new Front(b, [22.57, -24.83], knee), new Front(b, knee, [2.56, -26.14])];
    street.forEach((f, n) => {
      const axes = n === 0 ? [1.75, 4.75, 7.6, 10.2] : [4.9, 7.2], portalT = 1.75, holes: Hole[] = [];
      const ground = axes.map(t => flat(t, 1.85, 0.75, 4.2)), first = (n === 0 ? axes : [portalT, ...axes]).map(t => flat(t, 1.6, 5.75, 8.35)), second = (n === 0 ? axes : [portalT, ...axes]).map(t => flat(t, 1.5, 9.75, 12.1)), d = round(portalT, 1.9, 0.15, 3.65);
      holes.push(...ground, ...first, ...second, ...(n ? [d] : [])); f.wall(rect(0, f.len, 0, EAVE), holes, WING, 0, 0.2);
      for (const h of ground) { f.glaze(h, {frame: 'stone', lights: 2, transoms: [2.95], bar: 0.11, depth: 0.2}); f.box(h.t - 1.15, h.t + 1.15, 4.28, 4.62, 0, 0.42, CAP); f.box(h.t - 1.05, h.t + 1.05, 4.1, 4.28, 0, 0.2, CAP); for (const s of [-1, 1]) f.box(h.t + s * 1.03 - 0.1, h.t + s * 1.03 + 0.1, 3.65, 4.1, 0, 0.26, CAP); f.box(h.t - 1.05, h.t + 1.05, 0.6, 0.75, 0, 0.16, 'stone'); }
      for (const h of [...first, ...second]) { sash(f, h); f.box(h.t - 0.95, h.t + 0.95, h.y0 - 0.16, h.y0, 0, 0.14, CAP); f.box(h.t - 0.95, h.t + 0.95, h.y1, h.y1 + 0.3, 0, 0.09, 'stone'); f.keystone(h, CAP, 0.24, 0, 0.42, 0.16); }
      const span = n ? [[portalT + 1.75, f.len]] : [[0, f.len]];
      for (const [t0, t1] of span) f.box(t0, t1, 0, 0.55, 0, 0.1, CAP);
      f.box(0, f.len, 5.2, 5.42, 0, 0.13, CAP); f.box(0, f.len, 9.15, 9.35, 0, 0.12, CAP); f.run([[0, 12.7], [0.12, 12.7], [0.12, 12.9], [0.42, 13.15], [0.42, EAVE], [0, EAVE]], 0, f.len, 'stone');
      if (n) {
        f.face(outline({...d, y0: 2.55}), [], -0.2, 'glass'); f.patch(d.t - 0.95, d.t + 0.95, 0.15, 2.5, -0.2, 'copper'); f.box(d.t - 0.95, d.t + 0.95, 2.45, 2.6, -0.2, -0.05, 'copper');
        for (const s of [-1, 1]) for (const [y0, y1] of [[0.35, 1.2], [1.4, 2.3]]) f.box(d.t + s * 0.47 - 0.33, d.t + s * 0.47 + 0.33, y0, y1, -0.2, -0.13, 'copper');
        f.surround(d, 'stone', 0.18, 0.1);
        for (const s of [-1, 1]) { const t = d.t + s * 1.42; f.box(t - 0.28, t + 0.28, 0, 1.45, 0, 0.6, 'stone'); f.box(t - 0.33, t + 0.33, 1.45, 1.6, 0, 0.65, 'stone'); f.column(t, 0.32, 1.6, 3.75, 0.19, 'stone', 10); f.box(t - 0.28, t + 0.28, 3.7, 4.05, 0, 0.58, 'stone'); }
        f.box(d.t - 1.75, d.t + 1.75, 4.05, 4.45, 0, 0.6, CAP); f.box(d.t - 1.95, d.t + 1.95, 4.45, 4.65, 0, 0.8, CAP); f.slab(outline({t: d.t, w: 2.4, y0: 4.65, y1: 5.2, rise: 0.5}, 0, 8), 0, 0.5, CAP); f.box(d.t - 1.0, d.t + 1.0, 0, 0.15, 0, 0.55, CAP);
      }
    });
    const y = 17.4, sideE = new Front(b, [22.54, -20.4], [22.57, -24.83]), sideW = new Front(b, [2.56, -26.14], [1.85, -20.4]);
    sideE.wall([[0, 0], [sideE.len, 0], [sideE.len, EAVE], [sideE.len - 1.9, y], [0, y]], [], WING); sideW.wall([[0, 0], [sideW.len, 0], [sideW.len, y], [1.9, y], [0, EAVE]], [], WING);
    const e1 = sideE.at(sideE.len - 1.9), w1 = sideW.at(1.9), k1: P2 = [10.95, -23.4];
    roof(b, [[22.57, EAVE, -24.83], [knee[0], EAVE, knee[1]], [k1[0], y, k1[1]], [e1[0], y, e1[1]]], 'slate'); roof(b, [[knee[0], EAVE, knee[1]], [2.56, EAVE, -26.14], [w1[0], y, w1[1]], [k1[0], y, k1[1]]], 'slate');
    b.add(upwardRoofPlane(new T.Shape(([e1, k1, w1, [1.85, -20.4], [22.54, -20.4]] as P2[]).map(p => new T.Vector2(...p))), y), 'concrete');
    const rear = new Front(b, [1.85, -20.4], [22.54, -20.4]); rear.wall(rect(0, rear.len, TOP, y), [], WING);
  }

  // --- railing and gate before the Singel front ----------------------------------------------------------------------------------------------------
  {
    const z = 31.8, f = new Front(b, [-10.4, z], [9.2, z]), side = new Front(b, [-12.0, 28.8], [-10.4, z]), gate = [8.45, 12.4];
    const bars = (g: Front, t0: number, t1: number) => { const n = Math.round((t1 - t0) / 0.42); for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n; g.box(t - 0.025, t + 0.025, 0.3, 2.15, 0.02, 0.07, IRON); } g.box(t0, t1, 1.85, 1.92, 0.01, 0.08, IRON); g.box(t0, t1, 0, 0.3, -0.15, 0.2, CAP); };
    bars(side, 0, side.len); bars(f, 0, gate[0] - 0.3); bars(f, gate[1] + 0.3, f.len);
    for (const t of gate) { const [x, zz] = f.at(t, 0); for (let i = 0; i < 5; i++) b.box(x, i * 0.56, zz, i % 2 ? 0.58 : 0.64, 0.56, i % 2 ? 0.58 : 0.64, 'stone'); b.box(x, 2.8, zz, 0.86, 0.2, 0.86, 'stone'); }
    const m = (gate[0] + gate[1]) / 2, r = 2.05, ring = (q: number) => Array.from({length: 9}, (_, k) => { const a = 0.35 + (Math.PI - 0.7) * k / 8; return [m + q * Math.cos(a), 2.05 + (q - r) + 1.15 * Math.sin(a)] as P2; });
    f.prism([...ring(r), ...ring(r - 0.09).reverse()], -0.04, 0.04, IRON);
    const [lx, lz] = f.at(m, 0); lantern(lx, 4.05, lz, 1.25);
    // wrought scrolls: an ogee from each pier to the lantern and a curl on the pier
    for (const q of [-1, 1]) {
      const strip = (pts: P2[]) => { for (let k = 1; k < pts.length; k++) { const [a, c] = [pts[k - 1], pts[k]], L = Math.hypot(c[0] - a[0], c[1] - a[1]), nx = -(c[1] - a[1]) / L * 0.03, ny = (c[0] - a[0]) / L * 0.03, ring: P2[] = [[a[0] - nx, a[1] - ny], [c[0] - nx, c[1] - ny], [c[0] + nx, c[1] + ny], [a[0] + nx, a[1] + ny]]; f.prism(ring, -0.03, 0.03, IRON); } };
      strip([[1.75, 3.0], [1.45, 3.25], [1.1, 3.75], [0.75, 4.0], [0.35, 4.02], [0, 3.62]].map(([x, y]) => [m + q * x, y] as P2));
      strip(Array.from({length: 9}, (_, k) => { const a = -Math.PI / 2 + k * 0.75, w = 0.36 - k * 0.025; return [m + q * (2.0 + w * Math.cos(a)), 3.34 + w * Math.sin(a)] as P2; }));
    }
    // iron leaves
    for (let i = 0; i <= 14; i++) { const t = m - 1.62 + i * 3.24 / 14, a = Math.acos((t - m) / r); f.box(t - 0.025, t + 0.025, 0.12, 2.0 + 1.15 * Math.sin(a), 0.01, 0.05, IRON); }
    for (const y of [0.15, 1.2, 2.0]) f.box(m - 1.62, m + 1.62, y, y + 0.07, 0.005, 0.06, IRON);
  }
}
