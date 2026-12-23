/**
 * Bitterzoet, Spuistraat 2 (1905): a corner building with a banded grey-brown brick front over a cream ground floor on the Spuistraat, a
 * long plain brick side on the Kattengat and a warehouse-like back on the Teerketelsteeg.
 *
 * All openings are really cut in. Plan: the BAG ring in bitterzoet-footprints.json. Eaves, slopes and the raised middle of the roof follow
 * 3DBAG LoD2.2 (simplified to one hipped tile roof round a flat top; the small light well against the neighbour is left out). Walls were
 * measured on rectified Gemeente Amsterdam panoramas (CC BY 4.0): Spuistraat recording_2025-06-16_03-46-32_01099,
 * TMX7316010203-002033_pano_0000_000505 and TMX7316010203-002537_pano_0001_001204; Kattengat recording_2025-06-16_03-46-32_01090 and
 * _01093, TMX7316010203-002931_pano_0004_000129; Teerketelsteeg TMX7316010203-000716_pano_0000_000843 to _000847.
 *
 * Native frame of the footprint file: x east, z south, y up from the pavement. A wall's t runs from the viewer's left, o out of the wall.
 */
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, strokeLetters, type Col, type P2} from './masonry-front-kit';
import source from './bitterzoet-footprints.json' with {type: 'json'};

type P3 = [number, number, number];
type Ring = P2[];
const R = (source as unknown as {nativeRing: P2[]}).nativeRing;
const EAVES = 13.75, TOP = 14.83, FLAT = 17.1;

export function buildBitterzoet(_w: number, _d: number, b: BuildingTools) {
  const wall = (f: Front, ring: Ring, holes: Ring[], c: Col) => { f.face(ring, holes, 0, c); for (const h of holes) f.rim(h, -0.22, 0, c, true); };
  /** A cream casing with a dark green sash in it: `cols` panes wide, rows of panes above and below the meeting rail at `rail`. */
  const window = (f: Front, [t0, t1, y0, y1]: number[], cols: number, rail: number, up: number, low: number, sill = true, casing = 0.1) => {
    const i = casing, g = 0.07, a = rect(t0, t1, y0, y1), c = rect(t0 + i, t1 - i, y0 + i * 0.6, y1 - i), p = rect(t0 + i + g, t1 - i - g, y0 + i * 0.6 + g, y1 - i - g);
    f.face(a, [c], -0.05, 'stone'); f.rim(c, -0.11, -0.05, 'stone', true); f.face(c, [p], -0.11, 'frame'); f.rim(p, -0.2, -0.11, 'frame', true); f.face(p, [], -0.2, 'glass');
    const [l, r, lo, hi] = [p[0][0], p[1][0], p[0][1], p[2][1]], w = 0.036;
    for (let k = 1; k < cols; k++) { const t = l + (r - l) * k / cols; f.patch(t - w / 2, t + w / 2, lo, hi, -0.145, 'frame'); }
    for (const [ya, yb, n] of [[lo, rail, low], [rail, hi, up]]) for (let k = 1; k < n; k++) { const y = ya + (yb - ya) * k / n; f.patch(l, r, y - w / 2, y + w / 2, -0.145, 'frame'); }
    if (up) f.box(l, r, rail - 0.05, rail + 0.05, -0.2, -0.09, 'frame'); if (sill) f.box(t0 - 0.05, t1 + 0.05, y0 - 0.1, y0, 0, 0.09, 'stone');
  };
  /** Glazed double doors to the ground with a light above the transom. */
  const doors = (f: Front, t0: number, t1: number, y1: number, tr: number) => {
    const g = 0.09, m = (t0 + t1) / 2, leaf = [[t0 + g + 0.1, m - 0.1], [m + 0.1, t1 - g - 0.1]].map(([a, c]) => rect(a, c, 0.55, tr - 0.17)), top = rect(t0 + g + 0.08, t1 - g - 0.08, tr + 0.1, y1 - g - 0.07);
    f.face(rect(t0, t1, 0.01, y1), [rect(t0 + g, t1 - g, 0.01, y1 - g)], -0.05, 'stone'); f.rim(rect(t0 + g, t1 - g, 0.01, y1 - g), -0.12, -0.05, 'stone', true);
    f.face(rect(t0 + g, t1 - g, 0.01, y1 - g), [...leaf, top], -0.12, 'frame'); f.box(t0 + g, t1 - g, tr - 0.05, tr + 0.03, -0.12, -0.05, 'stone'); f.box(m - 0.03, m + 0.03, 0.02, tr - 0.05, -0.12, -0.07, 'frame');
    for (const r of [...leaf, top]) {
      f.rim(r, -0.21, -0.12, 'frame', true); f.face(r, [], -0.21, 'glass'); const [l, e, lo, hi] = [r[0][0], r[1][0], r[0][1], r[2][1]], n = r === top ? 4 : 2, h = r === top ? 2 : 4;
      for (let k = 1; k < n; k++) f.patch(l + (e - l) * k / n - 0.018, l + (e - l) * k / n + 0.018, lo, hi, -0.155, 'frame'); for (let k = 1; k < h; k++) f.patch(l, e, lo + (hi - lo) * k / h - 0.018, lo + (hi - lo) * k / h + 0.018, -0.155, 'frame');
    }
    for (const [a, c] of [[t0 + g + 0.12, m - 0.1], [m + 0.1, t1 - g - 0.12]]) f.box(a, c, 0.12, 0.45, -0.12, -0.07, 'frame');
  };
  const lamp = (f: Front, t: number, y: number) => { f.prism([[t - 0.12, y - 0.17], [t + 0.12, y - 0.17], [t + 0.12, y + 0.05], [t + 0.06, y + 0.15], [t - 0.06, y + 0.15], [t - 0.12, y + 0.05]], 0, 0.16, 'bronze'); };
  const anchor = (f: Front, t: number, y: number) => f.box(t - 0.025, t + 0.025, y, y + 0.55, 0, 0.05, 'bronze');
  const CORNICE: P2[] = [[0, 12.9], [0.06, 12.9], [0.06, 13.05], [0.12, 13.1], [0.12, 13.25], [0.3, 13.42], [0.38, 13.6], [0.38, 13.75], [0, EAVES]];
  const MAIN: P2[] = [[0, 13.0], [0.07, 13.0], [0.07, 13.2], [0.12, 13.22], [0.12, 13.6], [0.2, 13.75], [0.24, 14.05], [0.48, 14.3], [0.56, 14.6], [0.56, 14.76], [0, TOP]];
  const BELT: P2[] = [[0, 4.32], [0.07, 4.32], [0.07, 4.56], [0.16, 4.64], [0.2, 4.76], [0, 4.86]];

  spuistraat(); corner(); kattengat(); teerketelsteeg(); roofs();

  function spuistraat() {
    const f = new Front(b, R[3], R[4]), L = f.len, axes = [2.34, 4.68, 7.01, 9.31], w = 0.8, G = 4.4;
    const low = [[axes[0] - 0.77, axes[0] + 0.77, 0.6, 3.32], [axes[3] - 0.77, axes[3] + 0.77, 0.6, 3.32]], door = [axes[1], axes[2]].map(t => [t - 0.75, t + 0.75]);
    wall(f, rect(0, L, 0, G), [...low.map(q => rect(q[0], q[1], q[2], q[3])), ...door.map(([a, c]) => rect(a, c, 0.01, 3.32))], 'stone');
    for (const q of low) window(f, q, 4, 2.35, 2, 4); for (const [a, c] of door) doors(f, a, c, 3.32, 2.36);
    const cuts = [0, low[0][0], low[0][1], door[0][0], door[0][1], door[1][0], door[1][1], low[1][0], low[1][1], L];
    // dark plinth, long stucco blocks
    f.box(cuts[1], cuts[2], 0, 0.42, 0, 0.09, 'bronze'); f.box(cuts[7], cuts[8], 0, 0.42, 0, 0.09, 'bronze');
    for (let i = 0; i < 10; i += 2) { f.box(cuts[i], cuts[i + 1], 0, 0.42, 0, 0.09, 'bronze'); const a = cuts[i] + (i ? 0.03 : 0.75), c = cuts[i + 1] - (i < 8 ? 0.03 : 0.68); for (let k = 0; k < 7; k++) f.box(a, c, 0.46 + k * 0.42, 0.84 + k * 0.42, 0, 0.05, 'stone'); }
    f.box(0.75, L - 0.68, 3.42, 4.28, 0, 0.05, 'stone'); for (const [a, c] of [[0, 0.72], [L - 0.65, L]]) f.box(a, c, 0.42, 4.32, 0, 0.12, 'stone');
    f.run(BELT, 0, L, 'stone');
    // glass canopy on red stays, the name on its edge, plaque, lamps and menu case
    f.box(3.35, 8.6, 3.5, 3.56, 0, 1.0, 'concrete'); f.box(3.35, 8.6, 3.46, 3.62, 1.0, 1.06, 'bronze'); for (const t of [3.38, 8.57]) f.box(t - 0.03, t + 0.03, 3.44, 3.64, 0, 1.0, 'bronze');
    for (const t of [3.55, 5.87, 8.35]) { f.box(t - 0.05, t + 0.05, 4.02, 4.2, 0, 0.1, 'red'); for (const s of [-1, 1]) f.quad([t + s * 0.03, 4.16, 0.08], [t - s * 0.03, 4.16, 0.08], [t - s * 0.03, 3.6, 0.98], [t + s * 0.03, 3.6, 0.98], 'red'); }
    strokeLetters(f, 'BITTERZOET', 6.0, 3.79, 1.03, 0.32, 'bronze', 2.25, 0.09);
    const X = 5.87; f.slab([[X - 0.24, 2.4], [X - 0.02, 2.4], [X, 2.5], [X + 0.1, 2.3], [X + 0.24, 2.45], [X + 0.24, 2.9], [X - 0.24, 2.9]], 0, 0.13, 'bronze', [rect(X - 0.15, X - 0.05, 2.52, 2.62), rect(X - 0.15, X - 0.05, 2.7, 2.79), rect(X + 0.05, X + 0.15, 2.7, 2.79)]);
    for (const t of [3.5, 5.87, 8.2]) lamp(f, t, 2.08); f.box(7.93, 8.42, 1.15, 1.95, 0, 0.12, 'bronze'); f.box(7.99, 8.36, 1.22, 1.88, 0.12, 0.17, 'concrete');
    // two storeys of windows under tiled segments; the brick carries cream bands
    const rows = [[5.5, 8.03, 7.18], [9.2, 11.75, 10.95]], RAD = 0.95, rise = 0.55, half = 0.8, cy = (y: number) => y + rise - RAD;
    const holes = rows.flatMap(([y0, y1]) => axes.map(t => outline({t, w: 2 * half, y0, y1: y1 + rise, rise, seg: 8}))); wall(f, rect(0, L, G, TOP), holes, 'greyBrick');
    for (const [y0, y1, rail] of rows) for (const t of axes) {
      window(f, [t - w, t + w, y0, y1], 4, rail, 2, 4); f.box(t - w, t + w, y1 - 0.02, y1 + 0.05, -0.12, -0.03, 'stone');
      const head = outline({t, w: 2 * half, y0: y1, y1: y1 + rise, rise, seg: 8}).slice(2); f.face(head, [], -0.1, 'ochre');
      for (let r = 0; r < 4; r++) for (let k = -5; k <= 5; k++) { const x = t + (k + (r % 2) / 2) * 0.145, y = y1 + 0.12 + r * 0.105; if (Math.hypot(x - t, y - cy(y1)) < RAD - 0.06 && Math.abs(x - t) < half - 0.06) f.face([[x - 0.055, y], [x, y - 0.055], [x + 0.055, y], [x, y + 0.055]], [], -0.05, 'red'); }
      for (const g of [-1, -0.5, 0, 0.5, 1]) { const h = g * 0.98, q = (a: number, r: number): P2 => [t + r * Math.sin(a), cy(y1) + r * Math.cos(a)]; f.slab([q(h - 0.075, RAD + 0.01), q(h + 0.075, RAD + 0.01), q(h + 0.09, RAD + 0.3), q(h - 0.09, RAD + 0.3)].reverse() as Ring, 0, 0.06, 'stone'); }
    }
    for (const y of [5.33, 6.25, 7.12, 7.97, 9.03, 9.95, 10.83, 11.69]) {
      const cut = rows.some(([a, c]) => y + 0.16 > a - 0.1 && y < c + 0.1); let l = 0.72;
      if (cut) for (const t of axes) { f.box(l, t - half - (Math.abs(y - 5.33) < 0.01 || Math.abs(y - 9.03) < 0.01 ? 0.06 : 0.01), y, y + 0.16, 0, 0.05, 'stone'); l = t + half + (Math.abs(y - 5.33) < 0.01 || Math.abs(y - 9.03) < 0.01 ? 0.06 : 0.01); }
      f.box(l, L - 0.65, y, y + 0.16, 0, 0.05, 'stone');
    }
    for (const [a, c] of [[0, 0.72], [L - 0.65, L]]) { f.box(a, c, 4.8, 13.05, 0, 0.09, 'greyBrick'); for (const y of [5.33, 6.25, 7.12, 7.97, 9.03, 9.95, 10.83, 11.69]) f.box(a, c, y, y + 0.16, 0.09, 0.14, 'stone'); }
    // carved stone, date stone, floodlights, street name
    f.prism([[X - 0.36, 6.5], [X - 0.22, 6.36], [X + 0.22, 6.36], [X + 0.36, 6.5], [X + 0.3, 6.85], [X + 0.12, 7.02], [X - 0.12, 7.02], [X - 0.3, 6.85]], 0, 0.16, 'stone'); f.disc(X, 6.66, 0.18, 0.22, 'stone', 8);
    f.box(X - 0.28, X + 0.28, 12.42, 12.72, 0, 0.07, 'stone'); for (const t of [3.4, 8.35]) { f.box(t - 0.04, t + 0.04, 4.9, 5.1, 0, 0.32, 'concrete'); f.box(t - 0.17, t + 0.17, 5.06, 5.24, 0.12, 0.4, 'bronze'); } f.box(10.25, 10.78, 4.98, 5.16, 0, 0.06, 'blue');
    f.run(MAIN, 0, L, 'stone'); f.quad([L, EAVES - 0.2, -0.3], [0, EAVES - 0.2, -0.3], [0, TOP, -0.3], [L, TOP, -0.3], 'stone'); f.quad([0, TOP, 0], [L, TOP, 0], [L, TOP, -0.3], [0, TOP, -0.3], 'stone');
    { const a = 4.35, c = 7.25, o = -0.62; f.prism(rect(a, c, EAVES, 15.3), o, -0.3, 'stone'); f.prism(rect(a - 0.12, c + 0.12, 15.3, 15.42), o - 0.1, -0.18, 'stone'); }
    // green brewery sign on its bracket at the corner
    { const t = L - 0.14, s = new Front(b, f.at(t, 1.15), f.at(t, 0.2)), k = new Front(b, f.at(t - 0.12, 0.2), f.at(t - 0.12, 1.15)); s.disc(0.45, 3.9, 0.42, 0.06, 'copper', 18); k.disc(0.5, 3.9, 0.42, 0.06, 'copper', 18); s.box(0.12, 0.78, 3.82, 3.96, 0.06, 0.12, 'stone'); k.box(0.17, 0.83, 3.82, 3.96, 0.06, 0.12, 'stone'); f.box(t - 0.19, t + 0.07, 3.86, 3.94, 0.1, 0.5, 'bronze'); }
  }

  /** The narrow cut-off corner: cream below, banded brick above, under the front's cornice. */
  function corner() {
    const f = new Front(b, R[4], R[5]), L = f.len; f.face(rect(0, L, 0, 4.4), [], 0, 'stone'); f.face(rect(0, L, 4.4, TOP), [], 0, 'greyBrick'); f.box(0, L, 0, 0.42, 0, 0.09, 'bronze');
    f.run(BELT, 0, L, 'stone'); f.run(MAIN, 0, L, 'stone'); for (const y of [5.33, 6.25, 7.12, 7.97, 9.03, 9.95, 10.83, 11.69]) f.box(0, L, y, y + 0.16, 0, 0.06, 'stone');
  }

  function kattengat() {
    const rows = [[0.5, 3.35, 2.35], [5.45, 8.1, 7.2], [9.25, 11.9, 11.0]];
    const a = new Front(b, R[5], R[6]), m = new Front(b, R[6], R[7]), c = new Front(b, R[7], R[0]);
    const wa = rows.flatMap(([y0, y1, r]) => [[0.25, 1.88], [2.6, 4.22]].map(([p, q]) => [p, q, y0, y1, r])), axes = [[0.57, 2.25], [3.67, 5.35], [6.78, 8.42], [9.76, 11.42]];
    const wc = rows.flatMap(([y0, y1, r], i) => axes.filter((_, k) => i || k < 3).map(([p, q]) => [p, q, y0, y1, r])), dr = [9.82, 11.32];
    wall(a, rect(0, a.len, 0, EAVES), wa.map(q => rect(q[0], q[1], q[2], q[3])), 'brick'); m.face(rect(0, m.len, 0, EAVES), [], 0, 'brick'); wall(c, rect(0, c.len, 0, EAVES), [...wc.map(q => rect(q[0], q[1], q[2], q[3])), rect(dr[0], dr[1], 0.01, 3.35)], 'brick');
    for (const [f, l] of [[a, wa], [c, wc]] as [Front, number[][]][]) for (const q of l) window(f, q, 4, q[4], 2, 4);
    // the front's cornice turns the corner
    a.box(0, 1.0, EAVES, TOP, -0.3, 0, 'stone'); a.run(MAIN, 0, 1.0, 'stone'); a.run(CORNICE, 1.0, a.len, 'stone'); m.run(CORNICE, 0, m.len, 'stone'); c.run(CORNICE, 0, c.len + 0.35, 'stone');
    a.box(0, a.len, 0, 0.42, 0, 0.06, 'bronze'); m.box(0, m.len, 0, 0.42, 0, 0.06, 'bronze'); c.box(0, 9.1, 0, 0.42, 0, 0.06, 'bronze'); c.box(12.05, c.len, 0, 0.42, 0, 0.06, 'bronze');
    // cream doorcase
    c.face(rect(9.15, 12.0, 0, 4.4), [rect(dr[0], dr[1], 0.01, 3.35)], 0.16, 'stone'); c.rim(rect(9.15, 12.0, 0, 4.4), 0, 0.16, 'stone'); c.rim(rect(dr[0], dr[1], 0.01, 3.35), 0, 0.16, 'stone', true); c.box(9.15, 12.0, 4.02, 4.08, 0.16, 0.22, 'stone');
    c.run([[0, 4.4], [0.24, 4.4], [0.36, 4.56], [0.36, 4.66], [0, 4.76]], 9.03, 12.12, 'stone'); doors(c, dr[0], dr[1], 3.35, 2.4);
    { const d = new Front(b, c.at(9.15, 0.16), c.at(12.0, 0.16)); lamp(d, 0.3, 2.35); lamp(d, 2.57, 2.35); d.box(0.24, 0.34, 1.1, 1.45, 0, 0.05, 'concrete'); }
    for (const t of [2.95, 6.05]) lamp(c, t, 2.35); lamp(a, 2.25, 2.35); lamp(m, 0.75, 2.45); lamp(m, 2.3, 2.45);
    for (const t of [12.3, 13.7]) { c.box(t, t + 0.62, 1.6, 2.12, 0, 0.05, 'bronze'); for (let k = 0; k < 4; k++) c.box(t + 0.05, t + 0.57, 1.66 + k * 0.11, 1.71 + k * 0.11, 0.05, 0.1, 'concrete'); }
    for (const [f, t] of [[a, 4.75], [m, 2.85], [c, 14.85]] as [Front, number][]) { f.column(t, 0.12, 0, 12.95, 0.05, 'concrete', 6); for (const y of [2.5, 6.5, 10.5]) f.box(t - 0.07, t + 0.07, y, y + 0.06, 0, 0.18, 'concrete'); }
    for (const y of [4.55, 8.45]) { for (const t of [0.5, 3.9]) anchor(a, t, y); for (const t of [1.0, 4.2, 7.9, 13.15]) if (y > 5 || t < 9 || t > 12.2) anchor(c, t, y); } a.box(0.7, 1.2, 4.42, 4.6, 0, 0.06, 'blue');
    // four dormers, their fronts just behind the gutter
    for (const [p, q] of axes) { const t = (p + q) / 2, h = 0.86, y1 = 16.55, d = new Front(b, c.at(t - h, -0.02), c.at(t + h, -0.02)), r = [0.2, 2 * h - 0.2, 14.16, 16.35]; wall(d, rect(0, 2 * h, EAVES - 0.05, y1), [rect(r[0], r[1], r[2], r[3])], 'stone'); window(d, r, 4, 15.6, 2, 3, true, 0.06);
      for (const s of [0, 1]) { const x = t + (s ? h : -h), e = s ? new Front(b, c.at(x, -0.02), c.at(x, -2.1)) : new Front(b, c.at(x, -2.1), c.at(x, -0.02)); e.face(rect(0, e.len, EAVES - 0.05, y1), [], 0, 'stone'); }
      c.prism(rect(t - h - 0.14, t + h + 0.14, y1, y1 + 0.17), -2.2, 0.06, 'stone'); c.box(t - h - 0.18, t + h + 0.18, y1 + 0.17, y1 + 0.23, -2.2, 0.1, 'concrete'); }
  }

  function teerketelsteeg() {
    const f = new Front(b, R[0], R[2]), L = f.len, Y = (m: number) => (m - 0.55) * 0.905, big = rect(2.2, 7.8, 0.01, Y(5.75));
    const wins = [[6.92, 8.8], [9.6, 11.45], [12.25, 14.1]].flatMap(([a, c]) => [[2.2, 4.0], [5.98, 7.78]].map(([p, q]) => [p, q, Y(a), Y(c)])), slim = [[2.6, 4.0], [5.35, 6.72], [8.35, 9.68], [11.03, 12.4]].map(([a, c]) => [9.12, 9.77, Y(a), Y(c)]);
    wall(f, rect(0, L, 0, EAVES), [big, ...[...wins, ...slim].map(q => rect(q[0], q[1], q[2], q[3]))], 'brick'); for (const q of wins) window(f, q, 4, (q[2] + q[3]) / 2, 2, 2); for (const q of slim) window(f, q, 1, q[3], 0, 1);
    f.run(CORNICE, -0.35, L, 'stone'); f.box(0, 2.15, 0, 0.5, 0, 0.06, 'bronze'); f.box(7.85, L, 0, 0.5, 0, 0.06, 'bronze');
    // tall timber frame: glazing over panels over the loading doors and the steel door
    const y1 = Y(5.75), y2 = Y(3.92), y3 = Y(2.93), g = 0.08, col = [[2.2, 4.0], [4.0, 6.0], [6.0, 7.8]], light = col.map(([a, c]) => rect(a + g, c - g, y2 + g * 0.5, y1 - g)), pan = col.map(([a, c]) => rect(a + g, c - g, y3 + g * 0.5, y2 - g * 0.5)), gate = rect(2.2 + g, 5.9, 0.02, y3 - g * 0.5), steel = rect(6.22, 7.8 - g, 0.02, y3 - g * 0.5);
    f.face(rect(2.2, 7.8, 0.01, y1), [...light, ...pan, gate, steel], -0.05, 'stone'); for (const r of [...light, ...pan, gate, steel]) f.rim(r, -0.13, -0.05, 'stone', true);
    light.forEach((r, i) => { const [l, e, lo, hi] = [r[0][0], r[1][0], r[0][1], r[2][1]], p = rect(l + 0.06, e - 0.06, lo + 0.06, hi - 0.06), n = i === 1 ? 5 : 4; f.face(r, [p], -0.13, 'frame'); f.rim(p, -0.22, -0.13, 'frame', true); f.face(p, [], -0.22, 'glass'); for (let k = 1; k < n; k++) { const t = l + 0.06 + (e - l - 0.12) * k / n; f.patch(t - 0.018, t + 0.018, lo + 0.06, hi - 0.06, -0.165, 'frame'); } for (const k of [0.25, 0.75]) f.patch(l + 0.06, e - 0.06, lo + (hi - lo) * k - 0.018, lo + (hi - lo) * k + 0.018, -0.165, 'frame'); f.box(l + 0.06, e - 0.06, (lo + hi) / 2 - 0.05, (lo + hi) / 2 + 0.05, -0.22, -0.11, 'frame'); });
    for (const r of pan) { f.face(r, [], -0.13, 'green'); f.box(r[0][0] + 0.12, r[1][0] - 0.12, r[0][1] + 0.12, r[2][1] - 0.12, -0.13, -0.08, 'green'); }
    f.face(gate, [], -0.13, 'green'); for (let k = 0; k < 4; k++) { const a = gate[0][0] + 0.05 + k * 0.9; f.box(a, a + 0.82, 0.12, 0.62, -0.13, -0.08, 'green'); f.box(a, a + 0.82, 0.72, y3 - 0.14, -0.13, -0.08, 'green'); } f.disc(4.52, 1.55, 0.15, -0.02, 'red', 12); f.disc(4.52, 1.55, 0.1, 0.03, 'blue', 12);
    { const p = rect(6.42, 7.6, 0.3, y3 - 0.2); f.face(steel, [p], -0.13, 'concrete'); f.rim(p, -0.19, -0.13, 'concrete', true); f.face(p, [], -0.19, 'glass'); f.box(6.3, 6.36, 0.9, 1.3, -0.13, -0.06, 'bronze'); f.box(5.9, 6.22, 0.02, y3 - 0.04, -0.05, 0.03, 'concrete'); }
    f.box(8.25, 8.72, Y(2.62), Y(4.0), 0, 0.06, 'bronze'); lamp(f, 1.45, Y(2.85)); lamp(f, 8.05, Y(2.85)); f.box(1.0, 1.85, Y(3.8), Y(4.02), 0, 0.06, 'blue');
    for (const [t, y] of [[1.15, 8.6], [1.15, 11.4], [4.95, 8.6], [4.95, 11.4], [8.45, 7.2], [8.45, 10.0], [8.45, 12.6]]) anchor(f, t, Y(y));
  }

  function roofs() {
    // blind wall against Spuistraat 4 and the houses behind it
    const s = new Front(b, R[2], R[3]); s.face(rect(0, s.len, 0, EAVES), [], 0, 'brick'); const e = new Front(b, R[2], R[3]); e.box(e.len - 0.3, e.len, EAVES, TOP, -0.25, 0, 'stone');
    const mid: P2 = [(R[4][0] + R[5][0]) / 2, (R[4][1] + R[5][1]) / 2], base = [R[0], R[2], R[3], mid, R[6], R[7]];
    const inset = (g: number): P2[] => base.map((p, i) => { const a = base[(i + 5) % 6], c = base[(i + 1) % 6], n = (u: P2, v: P2): P2 => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]); return [(v[1] - u[1]) / l, -(v[0] - u[0]) / l]; }, m = n(a, p), q = n(p, c), k = 1 + m[0] * q[0] + m[1] * q[1]; return [p[0] + g * (m[0] + q[0]) / k, p[1] + g * (m[1] + q[1]) / k]; });
    const r0 = inset(0), r1 = inset(2.2), r2 = inset(4.1), at = (p: P2, y: number): P3 => [p[0], y, p[1]];
    for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; roof(b, [at(r0[i], EAVES - 0.03), at(r0[j], EAVES - 0.03), at(r1[j], FLAT), at(r1[i], FLAT)], 'slate'); roof(b, [at(r1[i], FLAT), at(r1[j], FLAT), at(r2[j], 18.0), at(r2[i], 18.0)], 'concrete'); }
    roof(b, r2.map(p => at(p, 18.0)), 'concrete');
    const stack = (x: number, z: number, w: number, d: number, y0: number, y1: number) => { const c = new Front(b, R[3], R[4]), dx = (c.at(1)[0] - c.at(0)[0]) * w / 2, dz = (c.at(1)[1] - c.at(0)[1]) * w / 2, f = new Front(b, [x - dx, z - dz], [x + dx, z + dz]); f.prism(rect(0, w, y0, y1), -d / 2, d / 2, 'brick'); f.prism(rect(-0.08, w + 0.08, y1, y1 + 0.16), -d / 2 - 0.08, d / 2 + 0.08, 'stone'); };
    stack(-0.3, 2.9, 2.6, 1.6, 16.9, 19.2); stack(-3.0, -2.0, 1.8, 1.3, 16.9, 19.35);
  }
}
