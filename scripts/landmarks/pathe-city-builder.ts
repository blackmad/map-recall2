import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, rect, roof, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';
import source from './pathe-city-footprints.json';

/**
 * PATHE CITY (City Theater, Jan Wils, 1935), Kleine-Gartmanplantsoen 15-19, rebuilt 2026-12-23 from Gemeente Amsterdam panoramas (CC BY 4.0).
 * Everything is placed in the frame of the square's front, BAG pand 0363100012174390 edge 2: `t` runs from the viewer's left, `o` out of the
 * wall. Places along the front were cut from bearings in recording_2025-07-14_06-43-08_00192, recording_2025-07-14_05-25-22_02010, _02046,
 * _02060 and spheres TMX7316010203-001681_pano_0000_006734, 6736 and 6738; roof heights from 3DBAG (CC BY 4.0) checked on the same pictures.
 * Front, left to right: a stair window the full height of the wall, CITY THEATER in tube letters, the screen over a strip of foyer windows, an
 * oculus, a glass stair tube on a concrete bracket, the tower with its five light pipes standing on stubby columns, and two lower steps.
 * Back (Korte Leidsedwarsstraat, _01570, _01574, _01575, _01577): grey-brown brick on a black tile base, high strip windows, two exits.
 */
const RING = (source as unknown as {facadeRing: P2[]}).facadeRing;
const A = RING[2], E = RING[3], LEN = Math.hypot(E[0] - A[0], E[1] - A[1]), T_: P2 = [(E[0] - A[0]) / LEN, (E[1] - A[1]) / LEN], N_: P2 = [-T_[1], T_[0]];
/** Native ground point at (t, o) of the square's front. */
const at = (t: number, o = 0): P2 => [A[0] + T_[0] * t + N_[0] * o, A[1] + T_[1] * t + N_[1] * o];
const steps = (a: number, b: number, d: number) => { const n = Math.max(1, Math.round((b - a) / d)); return Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n); };

const BRICK: Col = 'brick', REAR: Col = 'greyBrick', GRANITE: Col = 'stone', METAL: Col = 'bronze', GREY: Col = 'concrete', LIGHT: Col = 'pink', ROOF: Col = 'slate', COLUMN: Col = 'green', TUBE: Col = 'blue', PANEL: Col = 'copper';
const HALL = 23, CORNICE = 19, TOWER = 30.7, BACK = 15, HEAD = 2.95;

export function buildPatheCity(_w: number, _d: number, b: BuildingTools) {
  const cap = (ring: P2[], y: number, c: Col = ROOF) => {
    for (const k of T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(...p)), [])) roof(b, k.map(i => [ring[i][0], y, ring[i][1]] as [number, number, number]), c);
  };
  /** Plain walls round a ring (counter-clockwise from above, like the BAG ring) with a flat roof and a thin coping. */
  const block = (ring: P2[], y0: number, y1: number, c: Col, skip: number[] = [], coping: Col = METAL) => {
    ring.forEach((p, i) => { const F = new Front(b, p, ring[(i + 1) % ring.length]); if (!skip.includes(i)) F.patch(0, F.len, y0, y1, 0, c); F.prism(rect(0, F.len, y1, y1 + 0.2), -0.25, 0.08, coping); });
    cap(ring, y1);
  };
  const rectRing = (t0: number, t1: number, front: number, back: number): P2[] => [at(t0, front), at(t1, front), at(t1, back), at(t0, back)];

  square(b);
  // ---- masses behind the front
  const strip: P2[] = [at(0), at(22.3), at(22.3, -3.3), at(0, -3.3)];
  cap(strip, CORNICE - 0.25);
  { const F = new Front(b, at(0, -3.3), at(0)); F.patch(0, F.len, BACK, CORNICE, 0, BRICK); }
  // the hall over the auditoria: its street side is a screen of brown standing-seam metal, 3 m back at the left, 1 m at the tower
  const screen: P2[] = [at(0, -3.3), at(4.4, -2.55), at(8.6, -1.95), at(13, -1.5), at(17.4, -1.2), at(22.4, -1.05)];
  for (let i = 1; i < screen.length; i++) {
    const F = new Front(b, screen[i - 1], screen[i]), L = F.len;
    F.patch(0, L, 15, 20, 0, BRICK); F.patch(0, L, 20, HALL, 0, METAL); F.box(0, L, 19.95, 20.08, 0, 0.12, METAL); F.prism(rect(0, L, HALL, HALL + 0.2), -0.2, 0.15, METAL);
    for (const t of steps(0, L, 0.72).slice(1)) F.box(t - 0.03, t + 0.03, 20.08, HALL, 0, 0.09, METAL);
  }
  const hall: P2[] = [...screen, at(22.4, -12.9), at(31.2, -12.9), at(31.1, -33.2), at(0, -33.2)];
  for (let i = screen.length - 1; i < hall.length; i++) { const F = new Front(b, hall[i], hall[(i + 1) % hall.length]); F.patch(0, F.len, i === screen.length || i === screen.length + 1 ? 0 : BACK, HALL, 0, BRICK); F.prism(rect(0, F.len, HALL, HALL + 0.2), -0.2, 0.08, METAL); }
  cap(hall, HALL);
  block(rectRing(0.75, 1.75, -1.9, -3.3), 15, 23.9, METAL); // the dark pylon at the left end of the metal screen
  block(rectRing(21.2, 22.3, -0.75, -4), 15, 25.4, BRICK, [1]); // shoulder of the tower
  block(rectRing(23, 27, -12.9, -28.6), HALL, 26.5, BRICK, [0]); block(rectRing(8, 11.7, -11.3, -20.5), HALL, 26.2, METAL);
  // tower sides and roof; its front is drawn by square()
  { const R = rectRing(22.3, 33, 0, -13); R.forEach((p, i) => { const F = new Front(b, p, R[(i + 1) % 4]); if (i) F.patch(0, F.len, i === 3 ? BACK : i === 2 ? 0 : HEAD, TOWER, 0, BRICK); F.prism(rect(0, F.len, TOWER, TOWER + 0.25), -0.3, 0.1, METAL); }); cap(R, TOWER); }
  // the two steps right of the tower
  const step = rectRing(33, 35.2, -1.5, -12.6); block(step, 0, 28.3, BRICK, [3]);
  { const F = new Front(b, step[0], step[1]); F.prism(rect(-0.0, F.len + 0.15, 26.4, 28.55), 0, 0.14, METAL); for (let k = 0; k < 7; k++) F.box(0.55 + k * 0.2, 0.61 + k * 0.2, 26.8, 28, 0.14, 0.2, GREY); }
  // ---- the rest of the plan, 15 m high at the back street
  { const P = [RING[4], RING[5], RING[6], RING[0]]; for (let i = 1; i < P.length; i++) { const F = new Front(b, P[i - 1], P[i]); F.patch(0, F.len, 0, i < 3 ? 13.9 : BACK, 0, BRICK); } const W = new Front(b, RING[1], RING[2]); W.patch(0, W.len, 0, BACK, 0, BRICK); }
  cap([at(0), at(22.3), at(31.2, -12.9), RING[6], RING[0], RING[1]], BACK - 0.02);
  rear(b, new Front(b, RING[0], RING[1]));
}

/** Tube letters: dark casings with a light tube down the middle; `lines` in metres on the wall. */
function tubes(F: Front, lines: P2[][], half: number) {
  for (const l of lines) for (let i = 1; i < l.length; i++) {
    const [p, q] = [l[i - 1], l[i]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / L, dy = (q[1] - p[1]) / L;
    const ring = (h: number): P2[] => [[p[0] - dx * h + dy * h, p[1] - dy * h - dx * h], [q[0] + dx * h + dy * h, q[1] + dy * h - dx * h], [q[0] + dx * h - dy * h, q[1] + dy * h + dx * h], [p[0] - dx * h - dy * h, p[1] - dy * h + dx * h]];
    F.prism(ring(half), 0.1, 0.26, METAL); F.face(ring(half * 0.42), [], 0.32, LIGHT);
  }
}
/** The hand-drawn PATHE! logo in fat yellow strokes, centred on t, standing on y. `s`: height of its tallest letter over 1.5 m. */
function logo(F: Front, t: number, y: number, o: number, s: number) {
  const S: [P2[], number][] = [
    [[[-2.05, 0.95], [-1.75, -0.05]], 0.15], [[[-2.05, 0.95], [-1.8, 1.12], [-1.55, 0.95], [-1.62, 0.7], [-1.9, 0.58]], 0.13],
    [[[-1.28, 0.05], [-1.2, 1.05], [-0.98, 1.12], [-0.62, 0.2]], 0.13], [[[-1.2, 0.55], [-0.85, 0.55]], 0.1],
    [[[-0.95, 1.42], [-0.6, 1.6], [-0.1, 1.52]], 0.14], [[[-0.5, 1.5], [-0.3, 0.4]], 0.13],
    [[[0.05, 0.1], [0.2, 1.25]], 0.12], [[[0.5, 0.08], [0.62, 1.15]], 0.12], [[[0.12, 0.62], [0.55, 0.6]], 0.1],
    [[[1.4, 1.0], [1.12, 1.0], [0.92, 0.7], [0.88, 0.25], [1.05, 0.05], [1.3, 0.08]], 0.12], [[[0.98, 0.55], [1.25, 0.55]], 0.1], [[[1.25, 1.35], [1.5, 1.24]], 0.09],
    [[[1.75, 0.35], [2.05, 1.12]], 0.15], [[[1.68, 0.02], [1.74, 0.02]], 0.11]];
  for (const [l, h] of S) for (let i = 1; i < l.length; i++) {
    const [p, q] = [l[i - 1], l[i]].map(([x, v]) => [t + x * s, y + v * s] as P2), a = Math.atan2(q[1] - p[1], q[0] - p[0]), r = h * s, ring: P2[] = [];
    for (let k = 0; k <= 4; k++) ring.push([q[0] + r * Math.cos(a - Math.PI / 2 + k * Math.PI / 4), q[1] + r * Math.sin(a - Math.PI / 2 + k * Math.PI / 4)]);
    for (let k = 0; k <= 4; k++) ring.push([p[0] + r * Math.cos(a + Math.PI / 2 + k * Math.PI / 4), p[1] + r * Math.sin(a + Math.PI / 2 + k * Math.PI / 4)]);
    F.prism(ring, o, o + 0.14 + (i % 2) * 0.004, 'gold');
  }
}

/** An opening in the ground-floor wall: `panes` cut out of its sheet, glass 9 cm behind them. */
interface Bay {a: number; c: number; y0: number; y1: number; panes: P2[][]; col: Col; leaf?: number}
/** `n` glass doors in steel frames between t0 and t1. */
const doors = (t0: number, t1: number, n: number, y1 = 2.55): Bay => {
  const w = (t1 - t0) / n; return {a: t0, c: t1, y0: 0, y1, col: GREY, leaf: w, panes: Array.from({length: n}, (_, k) => rect(t0 + k * w + 0.14, t0 + (k + 1) * w - 0.14, 0.45, y1 - 0.14))};
};
/** `n` flush doors `w` wide with a round light of radius r. */
const portholes = (t0: number, n: number, w: number, y1: number, y: number, r: number): Bay => ({a: t0, c: t0 + n * w, y0: 0, y1, col: GREY, leaf: w,
  panes: Array.from({length: n}, (_, k) => Array.from({length: 14}, (_, i) => [t0 + (k + 0.5) * w + r * Math.cos(i * Math.PI / 7), y + r * Math.sin(i * Math.PI / 7)] as P2))});
/** A wall from t0 to t1 at depth z with its bays set in. */
function openWall(F: Front, t0: number, t1: number, top: number, z: number, c: Col, bays: Bay[]) {
  let t = t0; const list = [...bays].sort((p, q) => p.a - q.a);
  for (const q of list) { if (q.a - t > 0.01) F.patch(t, q.a, 0, top, z, c); if (q.y0 > 0) F.patch(q.a, q.c, 0, q.y0, z, c); F.patch(q.a, q.c, q.y1, top, z, c); t = q.c; }
  if (t1 - t > 0.01) F.patch(t, t1, 0, top, z, c);
  for (const q of list) {
    F.face(rect(q.a, q.c, q.y0, q.y1), q.panes, z, q.col); for (const p of q.panes) { F.rim(p, z - 0.09, z, q.col, true); F.face(p, [], z - 0.09, 'glass'); }
    if (!q.leaf) continue; const n = Math.round((q.c - q.a) / q.leaf);
    for (let k = 0; k <= n; k++) F.patch(q.a + k * q.leaf - 0.012, q.a + k * q.leaf + 0.012, 0, q.y1, z + 0.05, METAL);
    for (let k = 0; k < n; k++) { const a = q.a + k * q.leaf; F.box(a + (k % 2 ? 0.05 : q.leaf - 0.1), a + (k % 2 ? 0.1 : q.leaf - 0.05), 0.7, 2.1, z, z + 0.1, METAL); }
  }
}

function square(b: BuildingTools) {
  const F = new Front(b, at(0), at(33));
  // ---- the brick front: a sheet for the foyer wing and one for the tower, openings cut through
  const stair: Hole = {t: 2.68, w: 3.04, y0: 4, y1: 17.75}, foyer: Hole = {t: 11.13, w: 10.26, y0: 4.25, y1: 5.95}, OX = 18.82, OY = 5.25, OR = 0.82;
  const disc = (r: number, n = 24) => Array.from({length: n}, (_, i) => [OX + r * Math.cos(2 * Math.PI * i / n), OY + r * Math.sin(2 * Math.PI * i / n)] as P2);
  F.face(rect(0, 22.3, HEAD, CORNICE), [rect(stair.t - stair.w / 2, stair.t + stair.w / 2, stair.y0, stair.y1), rect(foyer.t - foyer.w / 2, foyer.t + foyer.w / 2, foyer.y0, foyer.y1), disc(OR)], 0, BRICK);
  for (const h of [stair, foyer]) F.rim(rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1), -0.35, 0, METAL, true);
  F.rim(disc(OR), -0.3, 0, GREY, true);
  // stair window: the flights show as pale zigzags behind a steel grid
  { const { t, w, y0, y1 } = stair, a = t - w / 2, c = t + w / 2, z = -0.35; F.patch(a, c, y0, y1, z, 'glass');
    for (let k = 0; k < 5; k++) { const y = y0 + 1.5 + k * 2.55, r = 1.15; F.face([[a, y], [c, y + (k % 2 ? r : -r) * 0.55 + 0.6], [c, y + (k % 2 ? r : -r) * 0.55 + 0.9], [a, y + 0.3]], [], z + 0.07, LIGHT); }
    for (const x of steps(a + 0.12, c - 0.12, 0.28)) F.box(x - 0.02, x + 0.02, y0, y1, z + 0.1, z + 0.18, GREY);
    for (const y of steps(y0, y1, 1.06)) F.box(a, c, Math.max(y0, y - 0.03), Math.min(y1, y + 0.03), z + 0.1, z + 0.17, GREY); }
  F.box(4.2, 4.56, 3.85, 17.75, 0, 0.09, METAL); for (let y = 4; y < 17.6; y += 0.4) F.box(4.2, 4.56, y, y + 0.12, 0.09, 0.15, METAL);
  F.box(1.0, 4.56, 17.75, 18.72, 0, 0.09, METAL);
  F.prism(rect(-0.05, 22.25, 18.72, CORNICE + 0.05), -0.25, 0.22, METAL);
  // CITY THEATER
  const arc: P2[] = Array.from({length: 13}, (_, i) => { const g = (42 + i * 23) * Math.PI / 180; return [6.45 + 0.95 * Math.cos(g), 17.05 + 0.95 * Math.sin(g)]; });
  tubes(F, [arc, [[8.95, 16.15], [8.95, 17.95]], [[10.4, 17.95], [12.5, 17.95]], [[11.45, 17.75], [11.45, 16.15]], [[13.95, 17.95], [15.1, 16.85]], [[16.3, 17.95], [14.55, 16.15]]], 0.13);
  const G: Record<string, P2[][]> = {T: [[[0, 1], [1, 1]], [[0.5, 0.86], [0.5, 0]]], H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0.14, 0.5], [0.86, 0.5]]], E: [[[0, 0], [0, 1]], [[0.14, 1], [1, 1]], [[0.14, 0.5], [0.9, 0.5]], [[0.14, 0], [1, 0]]], A: [[[0, 0], [0.5, 1]], [[0.55, 0.9], [1, 0]], [[0.3, 0.3], [0.72, 0.3]]], R: [[[0, 0], [0, 1]], [[0.14, 1], [0.95, 1], [0.95, 0.5], [0.14, 0.5]], [[0.5, 0.4], [1, 0]]]};
  [...'THEATER'].forEach((ch, k) => tubes(F, G[ch].map(l => l.map(([x, y]) => [5.55 + k * 1.66 + x * 0.88, 14.85 + y * 0.7] as P2)), 0.075));
  // the screen under its thin metal hood
  F.slab(rect(5.95, 16.25, 6.5, 10.35), 0, 0.2, GRANITE); F.box(6.2, 16.0, 6.75, 10.15, 0.2, 0.26, PANEL); F.prism(rect(4.85, 16.9, 10.42, 10.6), 0, 0.85, GREY); F.box(4.95, 5.95, 10.2, 10.42, 0, 0.2, GREY);
  // foyer windows, two panes high
  { const a = foyer.t - foyer.w / 2, c = foyer.t + foyer.w / 2, z = -0.3; F.patch(a, c, foyer.y0, foyer.y1, z, 'glass'); const X = steps(a, c, 0.57); X.forEach((x, i) => { const h = i % 3 === 0 ? 0.045 : 0.022; F.box(Math.max(a, x - h), Math.min(c, x + h), foyer.y0, foyer.y1, z, z + 0.12, 'frame'); }); for (const y of [foyer.y0, (foyer.y0 + foyer.y1) / 2 - 0.03, foyer.y1 - 0.06]) F.box(a, c, y, y + 0.06, z, z + 0.1, 'frame'); }
  // oculus with its brick hood
  F.face(disc(OR), [], -0.24, 'glass'); F.slab(disc(OR), -0.24, -0.1, 'frame', [disc(OR - 0.08)]);
  for (const x of [-0.13, 0.1]) F.box(OX + x, OX + x + 0.05, OY - OR + 0.05, OY + OR - 0.05, -0.24, -0.12, 'frame'); F.box(OX - OR + 0.04, OX + OR - 0.04, OY - 0.03, OY + 0.03, -0.24, -0.13, 'frame');
  { const q = (r: number) => Array.from({length: 13}, (_, i) => [OX + r * Math.cos(Math.PI * i / 12), OY + r * Math.sin(Math.PI * i / 12)] as P2); F.slab([...q(OR + 0.36), ...q(OR + 0.04).reverse()], 0, 0.07, BRICK); }

  // ---- the tower
  const B0 = 25.5, B1 = 31.5, C = 28.5, P = 1.05, ribs = [-2, -1, 0, 1, 2].map(k => C + k * P), slits: Hole[] = [-1.5, -0.5, 0.5, 1.5].map(k => ({t: C + k * P, w: 0.24, y0: 25.3, y1: 27.9}));
  F.face(rect(22.3, 33, HEAD, TOWER), [rect(B0, B1, 4.05, 7.25), ...slits.map(h => rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1))], 0, BRICK);
  for (const h of slits) { F.rim(rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1), -0.25, 0, BRICK, true); F.patch(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1, -0.25, 'dark'); }
  // concrete base with two rows of windows between five stubby columns and their balls
  const holes: Hole[] = []; for (let k = 0; k <= 5; k++) { const t = C + (k - 2.5) * P, w = k === 0 || k === 5 ? 0.46 : 0.56; holes.push({t, w, y0: 6.55, y1: 7.05}, {t, w, y0: 4.3, y1: 5.6}); }
  F.wall(rect(B0, B1, 4.05, 7.25), holes, GREY, 0.12, 0.2); F.rim(rect(B0, B1, 4.05, 7.25), 0, 0.12, GREY); for (const h of holes) F.glaze(h, {frame: 'frame', lights: 1, depth: 0.2, bar: 0.05}, 0.12);
  for (const t of ribs) {
    F.column(t, 0.32, 4.15, 6.2, 0.23, GREY, 14); F.put(new T.CylinderGeometry(0.29, 0.29, 0.07, 14).translate(t, 6.23, 0.32), GREY); F.put(new T.CircleGeometry(0.23, 14).rotateX(Math.PI / 2).translate(t, 4.15, 0.32), GREY);
    F.put(new T.SphereGeometry(0.21, 12, 8).translate(t, 6.45, 0.32), GREY);
    // the light pipe: pale tube between two steel fins, collars on the storeys, a spike on top
    F.box(t - 0.05, t + 0.05, 6.5, 6.9, 0.05, 0.36, GREY); F.box(t - 0.2, t + 0.2, 6.85, 25.6, 0, 0.2, 'frame'); F.prism([[t - 0.1, 6.85], [t + 0.1, 6.85], [t + 0.1, 25.6], [t - 0.1, 25.6]], 0.2, 0.42, LIGHT);
    for (let y = 8.6; y < 25.5; y += 1.88) F.box(t - 0.23, t + 0.23, y, y + 0.09, 0, 0.47, GREY);
    F.box(t - 0.24, t + 0.24, 25.6, 25.74, 0, 0.48, GREY); F.put(new T.ConeGeometry(0.11, 0.85, 8).translate(t, 26.15, 0.24), GREY);
  }
  // glass stair tube on its dark collar and concrete bracket
  const X = 23.35, Z = 0.3, R = 1.0;
  F.column(X, Z, 7.9, TOWER + 0.6, R, TUBE, 24); F.put(new T.CylinderGeometry(R + 0.08, R + 0.08, 0.14, 24).translate(X, TOWER + 0.67, Z), METAL);
  for (let k = 0; k <= 9; k++) { const g = Math.PI * (k - 0.35) / 8.3; if (Z + R * Math.sin(g) > 0.02) F.column(X + (R + 0.02) * Math.cos(g), Z + (R + 0.02) * Math.sin(g), 7.9, TOWER + 0.6, 0.03, 'frame', 4); }
  for (let y = 9.05; y < TOWER + 0.4; y += 1.15) F.put(new T.CylinderGeometry(R + 0.045, R + 0.045, 0.06, 24).translate(X, y, Z), 'frame');
  F.put(new T.CylinderGeometry(R + 0.06, R + 0.06, 1.2, 24).translate(X, 7.32, Z), METAL); F.put(new T.CylinderGeometry(R + 0.02, R * 0.72, 0.18, 24).translate(X, 6.63, Z), GREY);
  F.prism([[24.36, 5.45], [24.8, 5.45], [24.8, 8.1], [24.36, 8.1]], 0, 1.2, GREY); F.prism(rect(23.3, 24.36, 5.45, 6.05), 0, 1.1, GREY);
  F.prism(rect(22.22, 22.42, 6.2, CORNICE), 0, 0.12, BRICK); // the pilaster beside it

  // ---- long concrete canopy, deeper over the cinema, with yellow light slots
  for (const [t0, t1, out] of [[0.3, 25.1, 1.95], [25.1, 33.3, 1.45]] as const) { F.prism([[t0, 3.4], [t1, 3.4], [t1, 3.75], [t0, 3.75]], 0, out, GREY); F.prism(rect(t0, t1, 3.75, 3.9), 0, out + 0.1, GREY); }
  for (const t of [3, 7.6, 11.4, 15.3, 19, 22.7]) F.box(t - 0.1, t + 0.1, 3.32, 3.4, 0.25, 1.7, 'gold');
  logo(F, 8.35, 4.05, 1.45, 0.95); F.box(6.5, 10.3, 4.42, 4.5, 1.36, 1.45, METAL); for (const t of [6.9, 8.4, 9.9]) F.box(t, t + 0.08, 3.9, 4.5, 1.3, 1.38, METAL);

  // ---- ground floor a metre back behind dark mosaic columns
  const z = -1, shut = ([a, c]: number[]): Bay => ({a, c, y0: 0.5, y1: 2.55, col: 'frame', panes: [rect(a + 0.08, c - 0.08, 0.58, 2.47)]});
  openWall(F, 0.9, 33, HEAD, z, GRANITE, [portholes(1.05, 4, 0.72, 2.6, 1.75, 0.13), portholes(4.35, 2, 0.72, 2.6, 1.75, 0.13), doors(6.1, 9.1, 4), doors(10.2, 13.1, 4), doors(14.5, 16.2, 2), doors(23.7, 26.5, 4), doors(27.2, 30.7, 5), ...[[17.1, 18.9], [19.1, 20.3], [21, 23]].map(shut)]);
  F.quad([0.9, HEAD, z], [33, HEAD, z], [33, HEAD, 0], [0.9, HEAD, 0], GREY); F.patch(0, 0.9, 0, HEAD, 0, GRANITE); F.quad([0.9, 0, 0], [0.9, 0, z], [0.9, HEAD, z], [0.9, HEAD, 0], GRANITE); F.quad([33, 0, 0], [33, 0, z], [33, HEAD, z], [33, HEAD, 0], GRANITE);
  F.box(0, 33, HEAD - 0.12, HEAD, 0, 0.05, GREY);
  for (const t of [5.7, 9.75, 13.7, 16.65, 20.65, 26.85, 31.05]) F.column(t, -0.32, 0, HEAD, 0.3, COLUMN, 16);

  // ---- the lower step at the right-hand end
  const S = new Front(b, at(33, -0.23), RING[4]), D: Hole = {t: 0.65, w: 0.8, y0: 4, y1: 5.3}, L = S.len;
  S.wall([[0, HEAD], [L, HEAD], [L, 13.9], [1.6, 13.9], [1.6, 6], [0, 6]], [D], BRICK, 0, 0.2); S.glaze(D, {frame: 'frame', lights: 1, depth: 0.2});
  S.patch(0, L, 0, HEAD, 0, GRANITE); S.box(1.5, 2.6, 0, 2.5, 0, 0.06, PANEL); S.box(0, L, HEAD - 0.12, HEAD, 0, 0.06, GREY);
  S.prism(rect(1.35, L, 12, 13.95), 0, 0.18, METAL); for (let k = 0; k < 8; k++) S.box(2.1 + k * 0.21, 2.16 + k * 0.21, 12.5, 13.5, 0.18, 0.24, GREY); for (const y of [12.45, 13.5]) S.box(2.05, 3.68, y, y + 0.06, 0.18, 0.24, GREY);
  const p = S.at(1.6), q = S.at(0); // side of the high part and the ledge over the low foot
  const side = new Front(b, at(34.55, -3), p); side.patch(0, side.len, 6, 13.9, 0, BRICK);
  roof(b, [[q[0], 6, q[1]], [p[0], 6, p[1]], ...[at(34.55, -3), at(33, -3)].map(v => [v[0], 6, v[1]] as [number, number, number])], GREY);
  const e = RING[4], r = RING[5]; roof(b, [p, e, r, at(33, -17), at(33, -3), at(34.55, -3)].map(v => [v[0], 13.9, v[1]] as [number, number, number]), ROOF);
}

/** Korte Leidsedwarsstraat: grey-brown brick over black tiles, `t` from the south-east end. */
function rear(b: BuildingTools, F: Front) {
  const L = F.len, BASE = 2.55, hs: Hole[] = [], strips: Hole[] = [], round: P2[] = [[11, 5.75], [11, 9.3]];
  for (const t of [2.75, L - 2.75]) for (const y of [4.6, 7.4, 10.2]) hs.push({t, w: 2.4, y0: y, y1: y + 1.25});
  for (const [t0, t1] of [[7.9, 9.1], [10, 13.2], [14.1, 17.3], [18.2, 21.4], [22.3, 23.5]]) strips.push({t: (t0 + t1) / 2, w: t1 - t0, y0: 12.2, y1: 13.7});
  const eye = ([x, y]: P2, r: number) => Array.from({length: 18}, (_, i) => [x + r * Math.cos(i * Math.PI / 9), y + r * Math.sin(i * Math.PI / 9)] as P2), all = [...hs, ...strips], box = (h: Hole) => rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1);
  F.face(rect(0, L, BASE, BACK), [...all.map(box), ...round.map(c => eye(c, 0.5))], 0, REAR);
  for (const h of all) { F.rim(box(h), -0.22, 0, REAR, true); F.glaze(h, {frame: METAL, lights: Math.max(2, Math.round(h.w / 0.5)), depth: 0.22, bar: 0.06}); F.box(h.t - h.w / 2 - 0.12, h.t + h.w / 2 + 0.12, h.y0 - 0.12, h.y0, 0, 0.12, METAL); F.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y1, h.y1 + 0.2, 0, 0.055, REAR); }
  for (const c of round) { F.rim(eye(c, 0.5), -0.2, 0, REAR, true); F.face(eye(c, 0.5), [], -0.2, 'glass'); F.box(c[0] - 0.03, c[0] + 0.03, c[1] - 0.48, c[1] + 0.48, -0.2, -0.1, METAL); }
  F.prism([[0, BACK - 0.05], [L, BACK - 0.05], [L, BACK + 0.12], [0, BACK + 0.12]], -0.2, 0.4, GREY); F.box(0, L, BASE - 0.03, BASE + 0.05, 0, 0.08, GREY);
  // black tile base with recessed exits
  const gaps: P2[] = [[1.5, 4], [9, 13], [18.7, 23.4], [L - 4, L - 1.5]], x = [0, ...gaps.flat(), L];
  for (let i = 0; i < x.length; i += 2) { F.patch(x[i], x[i + 1], 0, BASE, 0, GRANITE); for (let y = 0.4; y < 2.4; y += 0.4) F.box(x[i] + 0.02, x[i + 1] - 0.02, y, y + 0.03, 0, 0.055, COLUMN); }
  for (const [a, c] of gaps) {
    const z = -0.7; openWall(F, a, c, BASE, z, GRANITE, [c - a > 3 ? doors(a + 0.05, c - 0.05, Math.round((c - a) / 0.8), 2.4) : portholes(a + 0.05, 2, 1.2, 2.4, 1.6, 0.2)]); F.quad([a, 0, z], [a, 0, 0], [a, BASE, 0], [a, BASE, z], GRANITE); F.quad([c, 0, 0], [c, 0, z], [c, BASE, z], [c, BASE, 0], GRANITE); F.quad([a, BASE, z], [c, BASE, z], [c, BASE, 0], [a, BASE, 0], GREY);
  }
  F.box(18.3, 23.8, 2.62, 4.5, 0, 0.16, GRANITE); logo(F, 21.05, 2.8, 0.16, 0.95);
  F.box(8.6, 13.4, 2.62, 4.25, 0, 0.16, GRANITE); strokeLetters(F, 'JACK', 9.55, 3.4, 0.215, 0.55, LIGHT, 1.4, 0.1); strokeLetters(F, 'S', 10.46, 3.4, 0.215, 0.55, LIGHT, 1, 0.1); F.face(rect(10.17, 10.23, 3.52, 3.68), [], 0.215, LIGHT); strokeLetters(F, 'CASINO', 12.1, 3.4, 0.215, 0.55, LIGHT, 2.2, 0.1);
  for (const t of [15.4, 17]) { F.box(t, t + 1.2, 0.7, 2.35, 0, 0.1, 'frame'); F.patch(t + 0.08, t + 1.12, 0.78, 2.27, 0.155, PANEL); }
}
