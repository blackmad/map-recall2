/**
 * Nieuwe Herengracht 93-143, seven canal houses in two groups on the quay (anchor Rijksmonument BAG 0363100012170554), rebuilt from the
 * municipal boat panoramas of January 2021 (TMX7316010203-001975_pano_0000_000694 to 000699), rectified onto the BAG front line and scaled to
 * the BAG house widths. `s` runs along the quay from the south-west end, heights are metres above the quay:
 *  - 0-8.11: charcoal house, white panelled basement, door case on a stoop, white cornice, one dormer in an orange tiled roof;
 *  - 8.11-23.08: five bays of brown brick on a white base, cornice, two pedimented dormers with hoist beams;
 *  - 28.44-41.16: brown brick on a white base with a box bay on consoles, attic with a coat of arms, and a low wing;
 *  - 41.16-45.99: narrow black-brown front with white stones over arched windows and a stepped white top;
 *  - 45.99-57.93: cream stone front, rusticated edges, carved door case under a fanlight, orange-brown doors, cornice on carved consoles;
 *  - 57.93-67.87: twin brick fronts under white scrolled attics.
 * Both ends are party walls: the shops round the corner on the Jonas Daniel Meijerplein belong to pand 0363100012164943, two plots on. Rear
 * parts follow the BAG rings with 3DBAG heights; no street sees them, so their windows are inferred.
 */
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, type Col, type Hole, type P2} from './masonry-front-kit';

type P3 = [number, number, number];
const WHITE: Col = 'stone', BROWN: Col = 'brick', BLACK: Col = 'greyBrick', NARROW: Col = 'red', TWIN: Col = 'pink', CREAM: Col = 'concrete', DARK: Col = 'dark', ORANGE: Col = 'ochre', TILE: Col = 'copper', FLAT: Col = 'slate', WOOD: Col = 'bronze', ARMS: Col = 'green', IRON: Col = 'blue';

export function buildNieuweHerengracht93143(_w: number, _d: number, b: BuildingTools): void {
  const C = new Front(b, [-17.83, 38.25], [28.6, -11.25]);

  // ================= openings
  interface Win {h: Hole; n?: number; bars?: number[]; bar?: Col; casing?: number; door?: Col}
  const win = (t: number, w: number, [y0, y1]: P2, o: Omit<Win, 'h'> & {rise?: number} = {}): Win => ({h: {t, w, y0, y1, rise: o.rise, seg: 6}, ...o});
  const grid = (ts: number[], w: number, rows: P2[], o: Parameters<typeof win>[3] = {}) => ts.flatMap(t => rows.map(r => win(t, w, r, o)));
  const Z = -0.16;
  const fill = (F: Front, {h, n = 2, bars = [], bar = 'frame', casing = 0.12, door}: Win) => {
    const {t, w, y0, y1} = h, x0 = t - w / 2, x1 = t + w / 2, sill = y0 + casing * 0.8;
    if (door) {
      F.patch(x0, x1, y0, y1, Z, door);
      for (let i = 0; i < n; i++) { const a = x0 + w * i / n + 0.1, c = x0 + w * (i + 1) / n - 0.1, m = y0 + (y1 - y0) * 0.42; if (c - a > 0.15) for (const [p, q] of [[y0 + 0.18, m - 0.08], [m + 0.08, y1 - 0.15]]) if (q - p > 0.2) F.box(a, c, p, q, Z, Z + 0.05, door); }
      return;
    }
    F.face(outline(h), [], Z, 'glass');
    F.face(outline(h), [outline({...h, w: w - 2 * casing, y0: sill, y1: y1 - casing, rise: h.rise ? h.rise * 0.9 : undefined})], Z + 0.07, 'frame');
    const top = y1 - casing - (h.rise ? h.rise * 0.1 : 0), post = n > 2 ? 0.045 : 0.075, th = bars.length > 1 && n > 2 ? 0.024 : 0.035;
    for (let i = 1; i < n; i++) F.patch(x0 + w * i / n - post / 2, x0 + w * i / n + post / 2, sill, top - (h.rise ? 0.02 : 0), Z + 0.075, bar);
    for (const k of bars) { const y = y0 + (y1 - y0) * k; F.patch(x0 + casing, x1 - casing, y - th, y + th, Z + 0.12, bar); }
  };
  /** The part of a front between two heights, its openings cut and filled. */
  const wall = (F: Front, wins: Win[], t0: number, t1: number, y0: number, y1: number, c: Col, reveal: Col = c) => {
    const ws = wins.filter(w => w.h.y0 >= y0 - 1e-6 && w.h.y1 <= y1 + 1e-6 && w.h.t > t0 && w.h.t < t1), rs = ws.map(w => outline(w.h));
    F.face(rect(t0, t1, y0, y1), rs, 0, c); rs.forEach((r, i) => { F.rim(r, Z, 0, reveal, true); fill(F, ws[i]); });
  };
  const sills = (F: Front, wins: Win[], c: Col = WHITE, h = 0.14) => { for (const w of wins) F.box(w.h.t - w.h.w / 2 - 0.08, w.h.t + w.h.w / 2 + 0.08, w.h.y0 - h, w.h.y0, 0, 0.1, c); };
  /** A thin iron rail: posts under a handrail along (t, o) points, `y` the foot height at each point. */
  const rail = (F: Front, pts: P3[], h = 0.95, step = 0.3) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [p, q] = [pts[i], pts[i + 1]], R = new Front(b, F.at(p[0], p[1]), F.at(q[0], q[1])), n = Math.max(1, Math.round(R.len / step)), dy = q[2] - p[2];
      R.prism([[0, p[2] + h - 0.05], [R.len, p[2] + dy + h - 0.05], [R.len, p[2] + dy + h], [0, p[2] + h]], -0.025, 0.025, IRON);
      R.prism([[0, p[2] + 0.12], [R.len, p[2] + dy + 0.12], [R.len, p[2] + dy + 0.16], [0, p[2] + 0.16]], -0.02, 0.02, IRON);
      for (let k = 0; k <= n; k++) { const t = Math.min(R.len - 0.02, Math.max(0.02, R.len * k / n)), y = p[2] + dy * k / n; R.box(t - 0.016, t + 0.016, y, y + h - 0.05, -0.016, 0.016, IRON); }
    }
  };
  /** Steps rising to the wall. */
  const steps = (F: Front, t0: number, t1: number, y: number, n: number, land = 0.7, going = 0.28) => { for (let i = 0; i < n; i++) F.box(t0, t1, y * i / n, y * (i + 1) / n, 0, land + going * (n - 1 - i), WHITE); };
  /** Steps running along the wall, falling to the right. */
  const flight = (F: Front, t0: number, t1: number, y: number, n: number, out: number) => { for (let i = 0; i < n; i++) F.box(t0 + (t1 - t0) * i / n, t0 + (t1 - t0) * (i + 1) / n, 0, y * (n - i) / (n + 1), 0, out, WHITE); };

  // ================= bodies: plan rectangles in (s, depth)
  const E = 0.02;
  const side = (s: number, dir: 1 | -1, prof: P2[], c: Col, y0 = 0) => {
    const D0 = prof[0][0], D1 = prof[prof.length - 1][0], F = dir > 0 ? new Front(b, C.at(s, -D0), C.at(s, -D1)) : new Front(b, C.at(s, -D1), C.at(s, -D0));
    const ring: P2[] = [[0, y0], [D1 - D0, y0], ...prof.map(([d, y]) => [d - D0, y] as P2).reverse()]; F.face(dir > 0 ? ring : ring.map(([t, y]) => [D1 - D0 - t, y] as P2).reverse(), [], 0, c);
  };
  /** Roof sheets over a profile that runs front to back. */
  const sheets = (s0: number, s1: number, prof: P2[], c: (i: number) => Col) => { for (let i = 0; i + 1 < prof.length; i++) { const [p, q] = [prof[i], prof[i + 1]]; if (Math.abs(p[0] - q[0]) < 1e-6) continue; const v = (s: number, r: P2): P3 => { const [x, z] = C.at(s, -r[0]); return [x, r[1], z]; }; roof(b, [v(s0, p), v(s1, p), v(s1, q), v(s0, q)], c(i)); } };
  const back = (s0: number, s1: number, d: number, y: number, c: Col, rows: P2[], y0 = 0, top?: P2[]) => {
    const F = new Front(b, C.at(s1, -d), C.at(s0, -d)), n = Math.max(1, Math.round(F.len / 2.9)), ts = Array.from({length: n}, (_, i) => (i + 0.5) * F.len / n);
    wall(F, F.len < 1.6 ? [] : grid(ts, 1.15, rows.filter(r => r[0] > y0), {bars: [0.55]}), 0, F.len, y0, y, c); if (top) F.face([[0, y], [F.len, y], ...top.map(([t, yy]) => [F.len - t, yy] as P2)], [], 0, c);
  };
  /** A flat-topped part; `f`, `bk`, `l`, `r` are the heights its walls start at, left out where another part covers them. */
  const block = (s0: number, s1: number, d0: number, d1: number, h: number, c: Col, w: {f?: number; bk?: number; l?: number; r?: number}, rows: P2[] = []) => {
    const pr: P2[] = [[d0, h], [d1, h]]; sheets(s0, s1, pr, () => FLAT);
    if (w.l !== undefined) side(s0 + E, -1, pr, c, w.l); if (w.r !== undefined) side(s1, 1, pr, c, w.r);
    if (w.bk !== undefined) back(s0, s1, d1, h, c, rows, w.bk);
    if (w.f !== undefined) { const F = new Front(b, C.at(s0, -d0), C.at(s1, -d0)); wall(F, F.len < 1.6 ? [] : grid([F.len * 0.25, F.len * 0.75], 1.1, rows.filter(r => r[0] > w.f!), {bars: [0.55]}), 0, F.len, w.f, h, c); }
  };
  /** A roof whose ridge runs back from the canal: eaves, ridge height and place. */
  const saddle = (s0: number, s1: number, d0: number, d1: number, eave: number, ridge: number, c: Col, m = (s0 + s1) / 2) => {
    const v = (s: number, d: number, y: number): P3 => { const [x, z] = C.at(s, -d); return [x, y, z]; };
    roof(b, [v(s0, d0, eave), v(m, d0, ridge), v(m, d1, ridge), v(s0, d1, eave)], c); roof(b, [v(m, d0, ridge), v(s1, d0, eave), v(s1, d1, eave), v(m, d1, ridge)], c);
  };
  const chimney = (s: number, d: number, y0: number, y1: number, w: number, dd: number, c: Col) => { C.prism(rect(s - w / 2, s + w / 2, y0, y1), -d - dd / 2, -d + dd / 2, c); C.prism(rect(s - w / 2 - 0.07, s + w / 2 + 0.07, y1, y1 + 0.16), -d - dd / 2 - 0.07, -d + dd / 2 + 0.07, c); };
  /** Roof dormer: front `o` behind the wall, running back to the roof. */
  const dormer = (s: number, w: number, y0: number, y1: number, o: number, deep: number, light: number, peak: number) => {
    const h: Hole = {t: s, w: light, y0: y0 + 0.12, y1: y1 - 0.14}; C.face(rect(s - w / 2, s + w / 2, y0, y1), [outline(h)], -o, WHITE); C.rim(outline(h), -o - 0.1, -o, WHITE, true);
    C.patch(s - light / 2, s + light / 2, h.y0, h.y1, -o - 0.1, 'glass'); C.patch(s - 0.04, s + 0.04, h.y0, h.y1, -o - 0.04, DARK);
    for (const [t, d] of [[s - w / 2, -1], [s + w / 2, 1]]) { const v: P3[] = [[t, y0, -o], [t, y1, -o], [t, y1, -o - deep], [t, y0, -o - deep]]; C.tris(d > 0 ? [v[0], v[2], v[1], v[0], v[3], v[2]] : [v[0], v[1], v[2], v[0], v[2], v[3]], WHITE); }
    C.prism(peak > 0 ? [[s - w / 2 - 0.16, y1], [s + w / 2 + 0.16, y1], [s + w / 2 + 0.16, y1 + 0.14], [s, y1 + 0.14 + peak], [s - w / 2 - 0.16, y1 + 0.14]] : rect(s - w / 2 - 0.14, s + w / 2 + 0.14, y1, y1 + 0.2), -o - deep - 0.3, -o + 0.16, WHITE);
    // the hoist beam
    const y = y1 + 0.14 + peak; C.prism(rect(s - 0.1, s + 0.1, y - 0.12, y + 0.24), -o - 0.5, -o + 0.85, WHITE);
  };
  const cornice = (t0: number, t1: number, y0: number, y1: number, y2: number, out = 0.5) => { C.box(t0, t1, y0, y1, 0, 0.09, WHITE); C.run([[0, y1], [0.16, y1], [0.2, y1 + 0.12], [out - 0.12, y1 + 0.2], [out, y2 - 0.12], [out, y2], [0, y2]], t0, t1, WHITE); };
  const pipe = (t: number, y0: number, y1: number, c: Col = FLAT) => C.box(t - 0.05, t + 0.05, y0, y1, 0.05, 0.16, c);

  const R3: P2[] = [[0.6, 2.8], [4.2, 6.2], [7.4, 9.2], [10.4, 11.9]];

  // ================= 93: charcoal, orange roof
  {
    const X = [1.83, 4.46, 6.88], dark = {bar: DARK, casing: 0.11}, up = grid(X, 1.84, [[9.42, 11.1], [6.54, 8.8]], dark), low = [win(4.46, 1.84, [2.66, 5.5], {...dark, bars: [0.35, 0.67]}), win(6.88, 1.84, [2.66, 5.5], {...dark, bars: [0.35, 0.67]})];
    up.forEach(w => { if (w.h.y0 < 9) w.bars = [0.45]; });
    const door = [win(1.86, 1.2, [1.85, 4.4], {door: DARK, n: 2}), win(1.86, 1.2, [4.52, 5.5], {bar: DARK, casing: 0.07, n: 3, bars: [0.5]})];
    const base = [win(1.3, 1.15, [0.08, 1.55], {door: DARK, n: 2}), win(4.75, 1.3, [0.3, 1.78], {bars: [0.5]}), win(6.88, 1.6, [0.3, 1.78], {bars: [0.5]})];
    wall(C, base, 0, 8.11, 0, 1.8, WHITE); wall(C, door.concat(low, up), 0, 8.11, 1.8, 11.6, BLACK, WHITE); C.patch(0, 8.11, 11.6, 12.86, 0, WHITE);
    // panelled strip over the basement
    C.box(2.7, 8.05, 1.8, 2.42, 0, 0.06, WHITE); C.box(2.7, 8.11, 2.42, 2.52, 0, 0.13, BLACK); for (const t of [4.46, 6.88]) C.box(t - 0.8, t + 0.8, 1.92, 2.3, 0.06, 0.11, WHITE);
    sills(C, [...up, ...low]); cornice(0, 8.11, 11.6, 12.27, 12.86, 0.45); pipe(3.3, 2.6, 11.6, DARK); pipe(8.02, 0, 11.6, DARK);
    for (const s of [-1, 1]) C.box(1.86 + s * 0.8 - 0.19, 1.86 + s * 0.8 + 0.19, 1.85, 5.65, 0, 0.14, WHITE); C.box(0.75, 2.97, 5.65, 5.9, 0, 0.18, WHITE); C.box(0.62, 3.1, 5.9, 6.05, 0, 0.32, WHITE);
    // the stoop: a landing over the basement door, steps down along the front
    C.prism(rect(0.1, 2.55, 1.62, 1.8), 0, 1.25, WHITE); C.box(0.1, 0.62, 0, 1.62, 0, 1.2, WHITE); C.box(1.98, 2.55, 0, 1.62, 0, 1.2, WHITE); flight(C, 2.55, 4.05, 1.62, 6, 1.2);
    rail(C, [[0.14, 0.05, 1.8], [0.14, 1.2, 1.8], [2.55, 1.2, 1.8], [4.05, 1.15, 0.27]]);
    const A: P2[] = [[0, 12.86], [2.7, 15.5], [5.5, 13.4], [8.5, 15.6], [11.7, 12.9]]; sheets(0, 8.11, A, () => ORANGE); side(0 + E, -1, A, BROWN); side(8.11, 1, A, BROWN);
    back(0, 8.11, 11.7, 12.9, BROWN, R3, 5); dormer(4.45, 2.1, 13.15, 14.75, 0.35, 1.9, 1.25, 0); chimney(7.55, 2.7, 14.6, 16.6, 0.75, 0.75, BROWN); chimney(0.55, 2.7, 14.6, 16.2, 0.6, 0.6, BROWN);
    block(0, 2.9, 11.7, 18, 11.5, BROWN, {l: 0, r: 5}); block(2.9, 8.11, 11.7, 18, 5, BROWN, {r: 0});
    { const pr: P2[] = [[18, 12.7], [29, 12.7]]; side(0 + E, -1, pr, BROWN); side(8.11, 1, pr, BROWN); saddle(0, 8.11, 18, 29, 12.7, 15.3, ORANGE); back(0, 8.11, 29, 12.7, BROWN, R3, 0, [[4.055, 15.3]]); const F = new Front(b, C.at(0, -18), C.at(8.11, -18)); wall(F, grid([4.2, 6.6], 1.1, [[5.8, 7.6], [9, 10.8]], {bars: [0.55]}), 0, 8.11, 5, 12.7, BROWN); F.face([[0, 12.7], [8.11, 12.7], [4.055, 15.3]], [], 0, BROWN); }
  }

  // ================= 95: five bays
  {
    const X = [10.05, 12.77, 15.58, 18.43, 21.15], ws = [...grid(X, 1.6, [[11.2, 12.85]], {bars: [0.62]}), ...grid(X, 1.6, [[7.75, 10.25]], {bars: [0.6]}), ...grid(X, 1.6, [[3.3, 6.65]], {bars: [0.68]})];
    const base = [...[0, 1, 3, 4].map(i => win(X[i], 1.42, [0.65, 2.42], {bar: DARK, bars: [0.62], casing: 0.08})), win(X[2], 1.3, [0.08, 2.42], {door: DARK, n: 2})];
    wall(C, base, 8.11, 23.08, 0, 3.2, WHITE); wall(C, ws, 8.11, 23.08, 3.2, 13.15, BROWN, WHITE); C.patch(8.11, 23.08, 13.15, 14.5, 0, WHITE);
    C.box(8.11, 23.08, 3.05, 3.2, 0, 0.14, WHITE); sills(C, ws.slice(0, 10)); cornice(8.11, 23.08, 13.15, 13.95, 14.5, 0.55); C.dentils(8.4, 22.8, 13.8, 13.95, 1.35, 0.13, 0.3, WHITE, 0.09);
    for (const t of X) { C.box(t - 0.68, t + 0.68, 11.95, 11.99, 0.0, 0.05, IRON); for (let k = 0; k < 9; k++) C.box(t - 0.64 + k * 0.16, t - 0.61 + k * 0.16, 11.2, 11.95, -0.01, 0.03, IRON); }
    // the board over the door and its lamps
    C.box(14.7, 16.46, 2.62, 2.84, 0, 0.22, DARK); for (const t of [14.6, 16.56]) C.box(t - 0.07, t + 0.07, 1.0, 2.4, 0, 0.12, DARK); pipe(8.7, 0, 13.15, WHITE); pipe(22.75, 0, 13.15);
    // wall anchors
    for (const [t, y] of [[14.2, 6.95], [17, 6.95], [8.5, 9.2], [8.5, 4.9]]) { C.box(t - 0.03, t + 0.03, y, y + 0.7, 0, 0.05, IRON); for (const k of [0.2, 0.42]) C.box(t - 0.13, t + 0.13, y + k, y + k + 0.05, 0.0, 0.05, IRON); }
    const A: P2[] = [[0, 14.5], [2.6, 17.1], [11.6, 17], [13.3, 14.6]]; sheets(8.11, 23.08, A, i => (i === 1 ? FLAT : TILE)); side(8.11 + E, -1, A, BROWN); side(23.08, 1, A, BROWN); back(8.11, 23.08, 13.3, 14.6, BROWN, [...R3, [12.6, 13.9]], 3);
    for (const s of [8.32, 22.85]) C.prism([[s - 0.2, 14.5], [s + 0.2, 14.5], [s + 0.2, 14.9], [s - 0.2, 14.9]], -0.3, 0.05, WHITE);
    for (const s of [8.42, 22.77]) { const v = new Front(b, C.at(s, 0), C.at(s, -3)); v.prism([[0.05, 14.4], [2.6, 16.95], [2.6, 17.35], [0.05, 14.85]], -0.19, 0.19, WHITE); }
    for (const s of [12.73, 18.4]) dormer(s, 1.95, 14.75, 16.05, 0.4, 1.7, 1.4, 0.5); chimney(9, 4.2, 16.6, 18.1, 1.5, 0.7, BROWN); chimney(22.3, 4.2, 16.6, 17.9, 0.8, 0.8, BROWN);
    block(8.11, 23.08, 13.3, 18.4, 3, BROWN, {r: 0}); block(8.11, 25.4, 18.4, 28.9, 10.1, BROWN, {f: 3, bk: 0, l: 0, r: 0}, R3.slice(0, 3)); block(25.4, 28.44, 20.1, 28.9, 10, BROWN, {f: 0, bk: 0, r: 0}, R3.slice(0, 3));
  }

  // ================= 133: the box bay, the coat of arms and the low wing
  {
    const O = 28.44, X = [2, 5.2, 8.4].map(t => O + t), M = O + 10.3, W = O + 11.5, E1 = 41.16;
    const ws = [...grid(X, 1.62, [[14.4, 16.05], [10.85, 13.15]], {bars: [0.5]}), ...[X[0], X[2]].map(t => win(t, 1.6, [5.95, 9.35], {n: 4, bars: [0.25, 0.5, 0.75], bar: DARK, casing: 0.15}))], wing = [win(W, 1.6, [5.95, 9.4], {n: 4, bars: [0.25, 0.5, 0.75], bar: DARK, casing: 0.15})];
    const base = [...X.slice(0, 2).map(t => win(t, 1.45, [1.9, 4.1], {n: 4, bars: [0.33, 0.67], bar: DARK, casing: 0.07})), win(O + 8.25, 1.62, [1.22, 4], {door: DARK}), win(W, 1.42, [1.8, 4.05], {n: 3, bars: [0.33, 0.67], bar: DARK, casing: 0.07}), win(W, 1.4, [0.08, 1.4], {door: DARK}), ...X.slice(0, 2).map(t => win(t, 1.4, [0.2, 0.98], {n: 3, bar: DARK, casing: 0.06}))];
    wall(C, base, O, E1, 0, 5.85, WHITE); wall(C, ws, O, M, 5.85, 17.15, BROWN, WHITE); wall(C, wing, M, E1, 5.85, 10.7, BROWN, WHITE); C.patch(O, M, 17.15, 18.4, 0, WHITE); C.patch(M, E1, 10.7, 11.65, 0, WHITE);
    sills(C, ws.slice(0, 6)); C.box(O, E1, 5.6, 5.85, 0, 0.1, WHITE); for (const [p, q] of [[O, O + 3.3], [O + 6.75, O + 10.35]]) C.box(p, q, 4.5, 4.66, 0, 0.16, WHITE); C.box(O, E1, 1.25, 1.36, 0, 0.0601, WHITE);
    C.box(M, E1, 10.62, 10.78, 0, 0.14, WHITE); C.box(M, E1, 11.5, 11.65, -0.25, 0.14, WHITE); pipe(O + 1.05 - 0.12, 4.7, 17.1); pipe(O + 7.25, 5.9, 17.1); pipe(M - 0.12, 5.9, 17.1);
    // attic: bands, brackets and the arched field with the arms of the city
    C.box(O, M, 17.15, 17.38, 0, 0.16, WHITE); C.box(O - 0.02, M + 0.02, 18.22, 18.4, -0.3, 0.24, WHITE); C.dentils(O + 0.1, M - 0.1, 18.02, 18.22, 0.62, 0.35, 0.15, WHITE);
    { const m = O + 5.15, r = 1.45, arc = (q: number) => Array.from({length: 11}, (_, k) => [m + q * Math.cos(Math.PI * k / 10), 18.1 + q * 0.8 * Math.sin(Math.PI * k / 10)] as P2); C.prism([[m - r, 17.42], [m + r, 17.42], ...arc(r)], -0.3, 0.3, WHITE); C.slab([...arc(r + 0.1), ...arc(r - 0.12).reverse()], 0.3, 0.42, WHITE);
      C.slab([[m - 0.32, 18.0], [m, 17.62], [m + 0.32, 18.0], [m + 0.32, 18.75], [m - 0.32, 18.75]], 0.3, 0.38, ARMS); C.box(m - 0.09, m + 0.09, 17.85, 18.7, 0.38, 0.43, DARK); for (const y of [18.0, 18.26, 18.52]) C.box(m - 0.06, m + 0.06, y, y + 0.12, 0.43, 0.475, WHITE); for (const d of [-1, 1]) C.slab(d > 0 ? [[m + 0.4, 17.7], [m + 0.95, 17.75], [m + 0.8, 18.5], [m + 0.45, 18.7]] : [[m - 0.45, 18.7], [m - 0.8, 18.5], [m - 0.95, 17.75], [m - 0.4, 17.7]], 0.3, 0.36, WHITE); }
    // the box bay on its consoles, the pierced iron panel below its lights
    { const a = X[1] - 1.55, c = X[1] + 1.55, o = 0.75; C.box(a - 0.1, c + 0.1, 4.72, 4.95, 0, o + 0.12, WHITE); C.box(a, c, 4.95, 5.98, 0, o, WHITE);
      for (const d of [a + 0.3, c - 0.3]) { const v = new Front(b, C.at(d, 0), C.at(d, 1)); v.prism([[0, 3.95], [0.22, 4.1], [0.35, 4.4], [0.65, 4.55], [0.65, 4.72], [0, 4.72]], -0.17, 0.17, WHITE); }
      const p0 = X[1] - 1.1, p1 = X[1] + 1.1; C.box(p0, p1, 5.08, 5.86, o, o + 0.05, DARK); for (let k = 0; k < 10; k++) { const t = p0 + 0.13 + k * 0.215; if (Math.abs(t - X[1]) > 0.28) for (const y of [5.26, 5.47, 5.68]) C.slab([[t, y - 0.08], [t + 0.075, y], [t, y + 0.08], [t - 0.075, y]], o + 0.05, o + 0.095, WHITE); } C.slab(Array.from({length: 10}, (_, k) => [X[1] + 0.24 * Math.cos(k * Math.PI / 5), 5.47 + 0.3 * Math.sin(k * Math.PI / 5)] as P2), o + 0.05, o + 0.13, WHITE);
      C.box(a - 0.04, c + 0.04, 5.98, 6.1, 0, o + 0.08, WHITE);
      const F = new Front(b, C.at(a, o), C.at(c, o)), L = [0.55, 1.55, 2.55]; wall(F, L.flatMap(t => [win(t, 0.86, [6.2, 8.4], {n: 1, casing: 0.09}), win(t, 0.86, [8.55, 9.4], {n: 1, casing: 0.09})]), 0, 3.1, 6.1, 9.6, WHITE);
      for (const S of [new Front(b, C.at(a, 0), C.at(a, o)), new Front(b, C.at(c, o), C.at(c, 0))]) wall(S, [win(o / 2, 0.45, [6.2, 8.4], {n: 1, casing: 0.07}), win(o / 2, 0.45, [8.55, 9.4], {n: 1, casing: 0.07})], 0, o, 6.1, 9.6, WHITE);
      C.box(a - 0.06, c + 0.06, 9.6, 9.8, 0, o + 0.1, WHITE); C.box(a - 0.2, c + 0.2, 9.8, 10.02, 0, o + 0.26, WHITE); }
    steps(C, O + 7.1, O + 9.4, 1.17, 6, 0.55); for (const t of [O + 7.0, O + 9.5]) rail(C, [[t, 0.1, 1.17], [t, 0.6, 1.17], [t, 1.95, 0.1]], 0.9, 0.4);
    C.surround({t: O + 8.25, w: 1.62, y0: 1.22, y1: 4}, WHITE, 0.16, 0.07);
    const A: P2[] = [[0, 18.35], [3.2, 18.3], [6, 15.6], [13.5, 15.6], [15.5, 17], [19.6, 14]], B: P2[] = [[9, 14.5], [10.5, 16.1], [15.5, 16.1], [19.6, 14]]; sheets(O, M, A, i => ([1, 3, 4].includes(i) ? TILE : FLAT)); side(O + E, -1, A, BROWN); side(M, 1, A, BROWN, 10.7); sheets(M, E1, B, i => (i === 1 ? FLAT : TILE)); side(E1, 1, B, BROWN);
    { const F = new Front(b, C.at(M, -9), C.at(E1, -9)); F.patch(0, F.len, 10.9, 14.5, 0, BROWN); } block(M, E1, 0, 9, 11.3, BROWN, {r: 0}); back(O, E1, 19.6, 14, BROWN, R3, 3);
    block(35.25, E1, 19.6, 28.4, 9.4, BROWN, {bk: 0, l: 0, r: 0}, R3.slice(0, 3)); block(O, 31.25, 19.6, 23.9, 3.5, BROWN, {bk: 0, l: 0, r: 0}, R3.slice(0, 1)); chimney(O + 9.5, 7, 15.3, 19.4, 0.8, 0.9, BROWN);
  }

  // ================= 135: black-brown brick laced with white stone
  {
    const O = 41.16, L = 4.83, X = [0.915, 2.38, 3.89], q = (t: number) => O + t, PIER = [[0, 0.33], [1.5, 1.8], [2.96, 3.29], [4.49, L]];
    const w1 = X.map(t => win(q(t), 1.17, [3.9, 6.83], {rise: 0.13, bars: [0.7]})), w2 = X.map(t => win(q(t), 1.17, [7.96, 9.94], {rise: 0.13, bar: DARK, bars: [0.68, 0.33]}));
    const base = [win(q(X[0]), 1.1, [0.08, 2.4], {door: DARK, n: 2}), win(q(X[0]), 1.1, [2.5, 3.13], {n: 1, bar: DARK, casing: 0.07}), ...X.slice(1).map(t => win(q(t), 1.1, [1.08, 3.13], {bars: [0.67], casing: 0.08}))];
    wall(C, base, O, O + L, 0, 3.76, WHITE); wall(C, [...w1, ...w2], O, O + L, 3.76, 10.6, NARROW, WHITE);
    // attic: a tall pointed light between two small ones, cut in the brick
    const point = (t: number, w: number, y0: number, y1: number, r: number): P2[] => [[q(t - w / 2), y0], [q(t + w / 2), y0], [q(t + w / 2), y1 - r], [q(t), y1], [q(t - w / 2), y1 - r]], at = [point(X[0], 0.6, 11.05, 11.7, 0.18), point(X[1], 0.84, 11.05, 12.38, 0.26), point(X[2], 0.6, 11.05, 11.7, 0.18)];
    C.face(rect(O, O + L, 10.6, 12.4), at, 0, NARROW);
    at.forEach((r, i) => { C.rim(r, Z, 0, WHITE, true); C.face(r, [], Z, 'glass'); const w = i === 1 ? 0.84 : 0.6, y1 = i === 1 ? 12.38 : 11.7, k = i === 1 ? 0.26 : 0.18; C.face(r, [point(X[i], w - 0.2, 11.13, y1 - 0.12, k * 0.8)], Z + 0.07, 'frame');
      // three splayed stones round the point
      if (i !== 1) { C.slab([[q(X[i] - 0.09), 11.78], [q(X[i] + 0.09), 11.78], [q(X[i] + 0.15), 11.98], [q(X[i] - 0.15), 11.98]], 0, 0.06, WHITE); for (const s of [-1, 1]) { const v: P2[] = [[q(X[i] + s * 0.3), 11.6], [q(X[i] + s * 0.5), 11.66], [q(X[i] + s * 0.4), 11.86], [q(X[i] + s * 0.22), 11.7]]; C.slab(s > 0 ? v : v.slice().reverse(), 0, 0.06, WHITE); } }
      else for (const s of [-1, 1]) { const v: P2[] = [[q(X[1] + s * 0.46), 12.02], [q(X[1] + s * 0.76), 12.1], [q(X[1] + s * 0.62), 12.33], [q(X[1] + s * 0.4), 12.2]]; C.slab(s > 0 ? v : v.slice().reverse(), 0, 0.06, WHITE); } });
    for (const t of X) C.box(q(t) - 0.6, q(t) + 0.6, 10.63, 11.05, 0, 0.09, WHITE);
    PIER.forEach(([a, c]) => { const m = q((a + c) / 2), h = (c - a) / 2 + 0.03, x0 = Math.max(O, m - h), x1 = Math.min(O + L, m + h); C.box(x0, x1, 11.69, 11.99, 0, 0.11, WHITE); C.box(x0 + 0.03, x1 - 0.03, 11.05, 11.69, 0, 0.06, NARROW); C.box(x0, x1, 10.42, 10.6, 0, 0.12, WHITE); for (const y of [9.62, 6.52]) C.box(x0, x1, y, y + 0.27, 0, 0.05, WHITE); C.box(x0, x1, 3.76, 4.2, 0, 0.1, WHITE); const v = new Front(b, C.at((x0 + x1) / 2, 0), C.at((x0 + x1) / 2, 1)); v.prism([[0, 3.3], [0.1, 3.36], [0.2, 3.6], [0.2, 3.7], [0, 3.7]], -0.12, 0.12, WHITE); });
    // the white stones over the arched windows
    for (const t of X) for (const y of [6.86, 9.97]) [-0.56, -0.2, 0.2, 0.56].forEach(d => { const k = d * 0.2, h = 0.07 - Math.abs(d) * 0.13; C.slab([[q(t + d) - 0.075, y + h], [q(t + d) + 0.075, y + h], [q(t + d + k) + 0.1, y + h + 0.26], [q(t + d + k) - 0.1, y + h + 0.26]], 0, 0.06, WHITE); });
    C.box(O, O + L, 7.82, 7.94, 0, 0.14, WHITE); C.box(q(0.25), q(4.55), 7.48, 7.82, 0, 0.07, WHITE); C.box(O, O + L, 3.7, 3.82, 0, 0.24, WHITE); C.box(O, O + L, 10.32, 10.42, 0, 0.07, DARK);
    for (const t of X) { C.box(q(t) - 0.57, q(t) + 0.57, 4.4, 4.46, 0, 0.06, IRON); C.box(q(t) - 0.57, q(t) + 0.57, 8.14, 8.19, 0, 0.05, IRON); for (let k = 0; k < 8; k++) C.box(q(t) - 0.5 + k * 0.143 - 0.014, q(t) - 0.5 + k * 0.143 + 0.014, 3.9, 4.4, 0, 0.045, IRON); }
    // the stepped white top with its small dark light
    { const top: P2[] = [[O, 12.4], [q(1.75), 12.4], [q(X[1]), 12.72], [q(3.0), 12.4], [O + L, 12.4], [O + L, 13.1], [q(3.35), 13.14], [q(3.0), 13.72], [q(1.8), 13.72], [q(1.42), 13.14], [O, 13.1]]; C.face([[q(1.75), 12.4], [q(3.0), 12.4], [q(X[1]), 12.72]], [], 0, NARROW); C.prism(top, -0.3, 0.1, WHITE); C.box(q(2.2), q(2.57), 12.92, 13.33, 0.1, 0.15, DARK); C.prism(rect(q(1.72), q(3.06), 13.72, 13.82), -0.34, 0.17, WHITE); C.box(O, q(1.42), 12.98, 13.1, 0.1, 0.18, WHITE); C.box(q(3.35), O + L, 12.98, 13.1, 0.1, 0.18, WHITE); }
    // rail beside the ramp
    rail(C, [[q(1.7), 0.85, 0], [q(4.7), 0.85, 0]], 0.95, 0.75);
    const pr: P2[] = [[0, 12.4], [22.4, 12.4]]; side(O + E, -1, pr, NARROW); side(O + L, 1, pr, NARROW); saddle(O, O + L, 0, 22.4, 12.4, 13.05, TILE); back(O, O + L, 22.4, 12.4, NARROW, R3, 3.7, [[L / 2, 13.05]]); block(O, O + L, 22.4, 28.4, 3.7, NARROW, {bk: 0, l: 0, r: 0}, R3.slice(0, 1)); chimney(q(0.6), 5, 12.3, 14.4, 0.6, 0.8, NARROW);
  }

  // ================= 139: cream stone
  {
    const O = 45.99, S1 = 57.93, L = S1 - O, X = [2.65, 6.15, 9.55].map(t => O + t), D = X[1], ws = [...grid(X, 1.72, [[13.5, 15.15]], {casing: 0.1, bars: [0.33, 0.66]}), ...grid(X, 1.72, [[10.35, 12.65]], {bars: [0.62], casing: 0.1}), ...grid(X, 1.76, [[5.98, 9.2]], {bars: [0.62], casing: 0.1})];
    const base = [win(X[0], 1.76, [2.1, 4.88], {n: 1, bar: DARK, bars: [0.66], casing: 0.08}), win(X[2], 1.76, [2.1, 4.88], {n: 1, bar: DARK, bars: [0.66], casing: 0.08}), win(D, 1.76, [1.4, 3.8], {door: WOOD, n: 2}), ...[X[0], X[2]].map(t => win(t, 1.6, [0.25, 1.15], {n: 3, bar: DARK, casing: 0.07}))];
    const fan: Hole = {t: D, w: 1.76, y0: 3.92, y1: 5.1, rise: 0.55, seg: 8};
    wall(C, [...base, {h: fan, n: 1, casing: 0.1}, ...ws], O, S1, 0, 17.8, CREAM);
    // iron scrollwork in the fanlight
    for (let k = 1; k < 6; k++) { const t = D - 0.88 + k * 0.293; C.patch(t - 0.02, t + 0.02, 4.02, 4.45, Z + 0.12, DARK); } for (const y of [4.18, 4.42, 4.66]) C.patch(D - 0.7, D + 0.7, y, y + 0.035, Z + 0.12, DARK);
    // rusticated edges, plinth, string courses
    for (const [a, c] of [[O + 0.02, O + 1.2], [S1 - 1.12, S1 - 0.02]]) for (let k = 0; k < 11; k++) C.box(a, c, 1.75 + k * 1.24, 1.75 + k * 1.24 + 1.16, 0, 0.09, CREAM); for (const [a, c] of [[O, D - 1.7], [D + 1.7, S1]]) C.box(a, c, 1.5, 1.72, 0, 0.12, CREAM);
    ws.forEach((w, i) => { C.box(w.h.t - 0.98, w.h.t + 0.98, w.h.y0 - 0.13, w.h.y0, 0, 0.14, CREAM);
      // carved swags below the sills
      for (const [d, r, h] of [[-0.62, 0.26, 0.16], [-0.24, 0.24, 0.24], [0.24, 0.24, 0.24], [0.62, 0.26, 0.16]]) { const y = w.h.y0 - 0.15; C.slab([[w.h.t + d - r, y - 0.02], [w.h.t + d - r * 0.6, y - h], [w.h.t + d + r * 0.6, y - h], [w.h.t + d + r, y - 0.02]], 0, 0.08, CREAM); } });
    // cornice on four carved consoles
    C.box(O, S1, 15.62, 15.76, 0, 0.1, CREAM); C.box(O, S1, 16.55, 16.68, 0, 0.12, CREAM); C.run([[0, 16.98], [0.2, 16.98], [0.28, 17.12], [0.55, 17.2], [0.6, 17.5], [0.72, 17.62], [0.72, 17.78], [0, 17.78]], O - 0.02, S1 + 0.02, CREAM); C.quad([O, 17.78, 0], [S1, 17.78, 0], [S1, 17.8, 0], [O, 17.8, 0], CREAM);
    for (const t of [O + 0.62, O + 4.4, O + 7.95, S1 - 0.6]) { const v = new Front(b, C.at(t, 0), C.at(t, 1)); v.prism([[0, 15.85], [0.16, 15.8], [0.22, 16.05], [0.16, 16.3], [0.42, 16.55], [0.5, 16.98], [0, 16.98]], -0.3, 0.3, CREAM); for (const d of [-0.4, 0.4]) C.slab(Array.from({length: 8}, (_, k) => [t + d + 0.14 * Math.cos(k * Math.PI / 4), 16.82 + 0.13 * Math.sin(k * Math.PI / 4)] as P2), 0, 0.3, CREAM); }
    // the carved door case: piers, a curved hood, garlands climbing beside the window over it
    C.surround(fan, CREAM, 0.2, 0.12); for (const d of [-1, 1]) { const t = D + d * 1.16; C.box(t - 0.17, t + 0.17, 1.4, 4.7, 0, 0.16, CREAM); C.slab([[t - 0.22, 4.7], [t + 0.22, 4.7], [t + 0.3, 5.15], [t - 0.3, 5.15]], 0, 0.3, CREAM);
      [[1.2, 6.0, 0.24, 0.5], [1.12, 6.75, 0.17, 0.42], [1.16, 7.5, 0.13, 0.42], [1.1, 8.25, 0.13, 0.4], [1.18, 9.0, 0.19, 0.42]].forEach(([dt, y, r, h]) => { const c = D + d * dt; C.slab([[c - r * 0.5, y - h * 0.7], [c + r * 0.5, y - h * 0.7], [c + r, y], [c + r * 0.5, y + h * 0.7], [c - r * 0.5, y + h * 0.7], [c - r, y]], 0, 0.1, CREAM); }); }
    { const up: P2[] = [[-1.75, 5.2], [-1.35, 5.42], [-0.8, 5.42], [-0.45, 5.66], [0, 5.76], [0.45, 5.66], [0.8, 5.42], [1.35, 5.42], [1.75, 5.2]].map(([t, y]) => [D + t, y] as P2), r: P2[] = [...up.map(([t, y]) => [t, y - 0.17] as P2), ...up.slice().reverse()]; C.slab(r, 0, 0.45, CREAM); C.slab([[D - 0.36, 5.0], [D + 0.36, 5.0], [D + 0.48, 5.4], [D, 5.58], [D - 0.48, 5.4]], 0, 0.28, CREAM); C.slab([[D - 0.75, 9.28], [D + 0.75, 9.28], [D + 0.9, 9.55], [D + 0.4, 9.72], [D, 9.95], [D - 0.4, 9.72], [D - 0.9, 9.55]], 0, 0.16, CREAM); }
    // lanterns beside the door
    for (const t of [D - 2.45, D + 1.95]) { C.box(t - 0.04, t + 0.04, 3.45, 3.95, 0, 0.08, DARK); C.box(t - 0.03, t + 0.03, 3.9, 3.96, 0, 0.42, DARK); C.prism([[t - 0.1, 4.0], [t + 0.1, 4.0], [t + 0.18, 4.42], [t - 0.18, 4.42]], 0.24, 0.52, 'glass'); C.prism([[t - 0.24, 4.42], [t + 0.24, 4.42], [t, 4.72]], 0.18, 0.58, DARK); C.box(t - 0.03, t + 0.03, 3.94, 4.02, 0.3, 0.42, DARK); }
    steps(C, D - 1.35, D + 1.35, 1.35, 7, 0.9); for (const d of [-1, 1]) rail(C, [[D + d * 1.45, 0.1, 1.35], [D + d * 1.45, 0.95, 1.35], [D + d * 1.75, 2.6, 0.08]], 0.95, 0.25);
    for (const [a, c] of [[O + 0.15, D - 1.55], [D + 1.55, S1 - 0.1]]) rail(C, [[a, 0.1, 0], [a, 1.25, 0], [c, 1.25, 0]], 1.15, 0.2);
    const A: P2[] = [[0, 17.8], [2.6, 19.2], [4.6, 20.2], [10, 20.2], [13, 17.4], [14, 17.4]], tile = (i: number) => (i < 2 || i === 3 ? TILE : FLAT); sheets(O, S1, A, tile); side(O + E, -1, A, CREAM); side(S1, 1, A, CREAM); back(O, S1, 14, 17.4, BROWN, [...R3, [13.4, 15]], 5);
    for (const s of [O + 4.95, O + 8.7]) chimney(s, 1.6, 17.9, 20.9, 1.25, 0.8, CREAM);
    block(O, S1, 14, 17.6, 5, BROWN, {l: 0, r: 0}); { const pr: P2[] = [[17.6, 8.4], [23, 10.3], [28.4, 8.4]]; sheets(O, S1, pr, () => TILE); side(O + E, -1, pr, BROWN); side(S1, 1, pr, BROWN); back(O, S1, 28.4, 8.4, BROWN, R3.slice(0, 2)); const F = new Front(b, C.at(O, -17.6), C.at(S1, -17.6)); wall(F, grid([2, 6, 10], 1.15, [[5.8, 7.6]], {bars: [0.55]}), 0, F.len, 5, 8.4, BROWN); }
  }

  // ================= 141 and 143: twins under scrolled attics
  [57.93, 62.9].forEach((O, i) => {
    const S1 = i ? 67.87 : 62.9, L = S1 - O, X = (i ? [63.64, 65.15, 66.72] : [58.82, 60.33, 61.92]), dk = i ? 2 : 0, ws = grid(X, 1.06, [[13.55, 15.0], [11.15, 12.9], [8.42, 10.4], [5.6, 7.55]], {bars: [0.52], casing: 0.11});
    const base = [...X.filter((_, k) => k !== dk).map(t => win(t, 1.08, [2.15, 4.6], {bars: [0.6], n: 1, casing: 0.11})), win(X[dk], 1.08, [2.02, 3.95], {door: DARK, n: 1}), win(X[dk], 1.08, [4.05, 4.62], {n: 1, casing: 0.08})], cellar = [...X.filter((_, k) => k !== dk).map(t => win(t, 0.95, [0.25, 1.35], {rise: 0.12, bars: [0.5], casing: 0.09})), ...(i ? [win(X[2], 0.95, [0.06, 1.62], {door: DARK, n: 2})] : [])];
    wall(C, cellar, O, S1, 0, 1.95, WHITE); wall(C, [...base, ...ws], O, S1, 1.95, 15.4, TWIN, WHITE); sills(C, [...ws, ...base.slice(0, 2)], WHITE, 0.12); C.box(O, S1, 1.85, 1.98, 0, 0.09, WHITE);
    // the scrolled attic, its edge moulding and the carving under the peak
    const half: P2[] = [[0.02, 15.4], [0.02, 16.2], [0.1, 16.55], [0.04, 17.0], [0.35, 17.18], [0.85, 17.25], [1.15, 17.55], [1.5, 17.95], [2.02, 18.25], [2.2, 18.65], [2.42, 19.05]], m = L / 2, line: P2[] = [...half, ...half.slice().reverse().map(([t, y]) => [2 * m - t, y] as P2)].map(([t, y]) => [O + t, y]);
    C.prism(line.slice().reverse(), -0.35, 0.08, WHITE);
    const e = line.slice(3, -3), inn = e.map(([t, y]) => [t + (O + m - t) * 0.045, y - 0.2] as P2); C.slab([...inn, ...e.slice().reverse()], 0.08, 0.24, WHITE); C.box(O + 0.02, S1 - 0.02, 15.4, 15.62, 0.08, 0.2, WHITE);
    C.slab([[-0.3, 16.75], [0.3, 16.75], [0.55, 17.3], [0.35, 17.85], [0, 18.35], [-0.35, 17.85], [-0.55, 17.3]].map(([t, y]) => [O + m + t, y] as P2), 0.08, 0.26, WHITE); C.slab(Array.from({length: 8}, (_, k) => [O + m + 0.24 * Math.cos(k * Math.PI / 4), 17.45 + 0.34 * Math.sin(k * Math.PI / 4)] as P2), 0.26, 0.36, WHITE);
    for (const d of [-1, 1]) C.slab(Array.from({length: 8}, (_, k) => [O + m + d * 1.95 + 0.2 * Math.cos(k * Math.PI / 4), 16.75 + 0.2 * Math.sin(k * Math.PI / 4)] as P2), 0.08, 0.2, WHITE);
    // a stoop with steps along the front to the left door, a landing over the cellar door on the right
    if (i) { C.prism(rect(X[2] - 0.95, S1 - 0.05, 1.72, 1.92), 0, 1.1, WHITE); C.box(X[2] - 0.95, X[2] - 0.6, 0, 1.72, 0, 1.05, WHITE); C.box(X[2] + 0.62, S1 - 0.05, 0, 1.72, 0, 1.05, WHITE); rail(C, [[X[2] - 0.9, 1.05, 1.92], [S1 - 0.1, 1.05, 1.92], [S1 - 0.1, 0.05, 1.92]]); for (let k = 0; k < 6; k++) C.box(X[2] - 0.95 - 0.25 * (k + 1), X[2] - 0.95 - 0.25 * k, 0, 1.92 * (6 - k) / 7, 0.35, 1.05, WHITE); }
    else { C.box(O + 0.1, X[0] + 0.62, 0, 1.92, 0, 1.1, WHITE); flight(C, X[0] + 0.62, X[0] + 2.2, 1.92, 6, 1.05); rail(C, [[O + 0.15, 0.05, 1.92], [O + 0.15, 1.05, 1.92], [X[0] + 0.62, 1.05, 1.92], [X[0] + 2.2, 1.0, 0.28]]); }
    const pr: P2[] = [[0, 15.4], [12.9, 15.4]]; side(O + E, -1, pr, TWIN); side(S1, 1, pr, TWIN); saddle(O, S1, 0, 12.9, 15.4, 17.05, TILE); back(O, S1, 12.9, 15.4, TWIN, [...R3, [13, 14.6]], 0, [[m, 17.05]]); chimney(i ? S1 - 0.6 : O + 0.6, 6, 15.3, 18.3, 0.7, 1.1, TWIN);
    // the parts round the court, and the house behind it
    if (i) block(65.3, S1, 12.9, 17.9, 13.4, TWIN, {l: 0, r: 0}); else block(O, 60.4, 12.9, 17.9, 13.4, TWIN, {l: 0, r: 0});
    const h = i ? 16.7 : 11.2, k: P2[] = [[17.9, h], [28.4, h]]; side(O + E, -1, k, TWIN); side(S1, 1, k, TWIN); saddle(O, S1, 17.9, 28.4, h, h + 2.8, TILE); back(O, S1, 28.4, h, TWIN, R3, 0, [[m, h + 2.8]]);
    const F = new Front(b, C.at(O, -17.9), C.at(S1, -17.9)); wall(F, grid(i ? [1.3] : [3.7], 1.1, R3.slice(0, i ? 4 : 3), {bars: [0.55]}), 0, L, 0, h, TWIN); F.face([[0, h], [L, h], [m, h + 2.8]], [], 0, TWIN);
  });
}
