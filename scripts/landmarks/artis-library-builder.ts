import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';

/**
 * ARTIS Library (Fauna building), Plantage Middenlaan 45 (BAG 0363100012164975): an 80 m long row of thirteen pieces, mirrored about the
 * entrance: tall gabled pavilions at both ends and at the quarter points, small gabled pavilions between them, low wings of three bays with
 * animal reliefs and white name plates, and the entrance pavilion with the large round window.
 *
 * Outline BAG (local metres: x along the street from west to east, z towards the street), top 10.8 m 3DBAG. Fronts read from Gemeente
 * Amsterdam panoramas (CC BY 4.0): recording_2025-06-19_04-38-42_00951 (entrance), _00955/_00953 (west half), _00948/_00946 (east half),
 * _00940 (east end wall), _00958 (west end), TMX7316010203-002910_pano_0013_000097/_000100/_000103/_000106/_000110 (January 2023, leaf-off).
 * No municipal panorama shows the garden side: it repeats the street side's bays (the outline mirrors) without plates and animals.
 */
const DARK: Col = 'brick', YELLOW: Col = 'pink', TRIM: Col = 'stone', GREY: Col = 'concrete';
const DEEP = 0.28, FIELD = 0.1, EAVE = 9.3, BIG = 9.85, SMALL = 9.6;
type Kind = 'big' | 'wing' | 'small' | 'link' | 'entrance';
/** Corners of each piece on the street side, west to east. */
const STREET: [Kind, P2, P2][] = [
  ['big', [-40.01, 5.84], [-34.74, 5.78]], ['wing', [-34.75, 4.95], [-26.96, 4.86]], ['small', [-26.96, 5.09], [-22.87, 5.04]], ['wing', [-22.86, 4.81], [-15.05, 4.74]],
  ['big', [-15.05, 5.57], [-9.79, 5.52]], ['link', [-9.79, 4.69], [-2.16, 4.64]], ['entrance', [-2.17, 5.1], [2.23, 5.08]], ['link', [2.24, 4.62], [9.86, 4.55]],
  ['big', [9.87, 5.37], [15.14, 5.32]], ['wing', [15.14, 4.5], [22.93, 4.43]], ['small', [22.94, 4.65], [27.02, 4.61]], ['wing', [27.02, 4.39], [34.82, 4.33]], ['big', [34.83, 5.16], [40.07, 5.09]],
];
/** The garden side, seen from the garden: east to west. */
const GARDEN: [Kind, P2, P2][] = [
  ['big', [40.02, -5.84], [34.77, -5.81]], ['wing', [34.77, -4.98], [26.97, -4.91]], ['small', [26.97, -5.12], [22.88, -5.08]], ['wing', [22.88, -4.87], [15.09, -4.78]],
  ['big', [15.08, -5.61], [9.81, -5.56]], ['link', [9.81, -4.73], [2.19, -4.67]], ['entrance', [2.18, -5.14], [-2.22, -5.07]], ['link', [-2.23, -4.61], [-9.83, -4.52]],
  ['big', [-9.84, -5.34], [-15.11, -5.29]], ['wing', [-15.11, -4.47], [-22.92, -4.4]], ['small', [-22.92, -4.63], [-27.01, -4.59]], ['wing', [-27.0, -4.36], [-34.8, -4.31]], ['big', [-34.81, -5.14], [-40.07, -5.11]],
];
/** Name plates and reliefs of the six wings, west to east. */
const WINGS: {names: [string, string, string]; art: [string, string]; render?: boolean}[] = [
  {names: ['ARISTOTELES', 'PLINIUS', 'C GESNER'], art: ['zebra', 'goat'], render: true}, {names: ['P BELON', 'J RAJ', 'A LEEUWENHOEK'], art: ['fox', 'bull']},
  {names: ['J F GRONOVIUS', 'J SWAMMERDAM', 'M S MERIAN'], art: ['bird', 'swan']}, {names: ['A SEBA', 'G EDWARDS', 'R A F REAUMUR'], art: ['bear', 'bird']},
  {names: ['P ARTEDI', 'C LINNE', 'L BUFFON'], art: ['tiger', 'monkey']}, {names: ['L J M DAUBENTON', 'P CAMPER', 'M J BRISSON'], art: ['cats', 'zebra']},
];
/** Simplified low-relief animals on a unit panel (x, y from its lower left). */
const legs: P2[] = [[0.9, 0.5], [0.86, 0.3], [0.88, 0.1], [0.79, 0.1], [0.75, 0.32], [0.5, 0.33], [0.48, 0.1], [0.39, 0.1], [0.38, 0.36], [0.31, 0.46]];
const rock: P2[] = [[0.05, 0.03], [0.95, 0.03], [0.95, 0.1], [0.7, 0.15], [0.45, 0.1], [0.2, 0.16], [0.05, 0.1]];
const ART: Record<string, P2[][]> = {
  zebra: [[[0.08, 0.68], [0.12, 0.76], [0.22, 0.83], [0.26, 0.9], [0.3, 0.82], [0.4, 0.68], [0.5, 0.61], [0.8, 0.62], ...legs, [0.27, 0.6], [0.2, 0.69], [0.11, 0.65]], rock],
  bull: [[[0.1, 0.55], [0.12, 0.68], [0.2, 0.76], [0.32, 0.72], [0.45, 0.67], [0.84, 0.65], ...legs, [0.24, 0.52], [0.16, 0.5]], [[0.1, 0.74], [0.05, 0.86], [0.1, 0.9], [0.16, 0.77]], [[0.22, 0.77], [0.33, 0.9], [0.36, 0.84], [0.27, 0.75]], rock],
  goat: [[[0.12, 0.62], [0.2, 0.72], [0.3, 0.68], [0.45, 0.6], [0.82, 0.6], ...legs, [0.26, 0.54], [0.15, 0.56]], [[0.2, 0.73], [0.28, 0.88], [0.44, 0.9], [0.42, 0.85], [0.32, 0.83], [0.26, 0.71]], rock],
  fox: [[[0.15, 0.7], [0.24, 0.77], [0.27, 0.87], [0.32, 0.79], [0.42, 0.7], [0.75, 0.7], [0.92, 0.82], [0.95, 0.75], [0.82, 0.58], [0.8, 0.4], [0.72, 0.4], [0.68, 0.52], [0.48, 0.53], [0.46, 0.38], [0.38, 0.38], [0.36, 0.56], [0.28, 0.66]], [[0.08, 0.04], [0.92, 0.04], [0.88, 0.26], [0.68, 0.38], [0.3, 0.36], [0.16, 0.22]]],
  swan: [[[0.08, 0.3], [0.22, 0.2], [0.65, 0.18], [0.9, 0.42], [0.72, 0.4], [0.62, 0.48], [0.4, 0.42], [0.28, 0.36], [0.24, 0.46], [0.33, 0.58], [0.3, 0.7], [0.2, 0.72], [0.08, 0.64], [0.2, 0.65], [0.23, 0.58], [0.12, 0.44]], [[0.05, 0.05], [0.95, 0.05], [0.95, 0.12], [0.05, 0.12]], [[0.55, 0.78], [0.7, 0.72], [0.86, 0.8], [0.94, 0.74], [0.93, 0.88], [0.85, 0.83], [0.7, 0.88]]],
  tiger: [[[0.1, 0.72], [0.09, 0.84], [0.13, 0.92], [0.18, 0.89], [0.29, 0.89], [0.34, 0.92], [0.38, 0.84], [0.37, 0.75], [0.5, 0.72], [0.66, 0.74], [0.82, 0.69], [0.92, 0.56], [0.93, 0.48], [0.42, 0.48], [0.38, 0.4], [0.36, 0.2], [0.24, 0.18], [0.2, 0.26], [0.24, 0.5], [0.15, 0.6]], [[0.52, 0.1], [0.62, 0.3], [0.72, 0.44], [0.66, 0.44], [0.55, 0.3], [0.47, 0.12]], [[0.45, 0.43], [0.95, 0.43], [0.95, 0.47], [0.45, 0.47]], rock],
  monkey: [[[0.22, 0.62], [0.2, 0.78], [0.3, 0.86], [0.4, 0.8], [0.56, 0.78], [0.72, 0.62], [0.68, 0.5], [0.58, 0.6], [0.44, 0.58], [0.3, 0.48], [0.24, 0.5], [0.36, 0.62]], [[0.05, 0.42], [0.95, 0.52], [0.95, 0.57], [0.05, 0.47]], [[0.5, 0.1], [0.8, 0.12], [0.9, 0.3], [0.8, 0.4], [0.6, 0.34], [0.45, 0.24]]],
  cats: [[[0.36, 0.56], [0.68, 0.56], [0.7, 0.7], [0.62, 0.82], [0.62, 0.94], [0.55, 0.9], [0.48, 0.94], [0.44, 0.82], [0.36, 0.7]], [[0.15, 0.08], [0.88, 0.08], [0.9, 0.3], [0.8, 0.44], [0.5, 0.42], [0.42, 0.5], [0.34, 0.45], [0.22, 0.5], [0.16, 0.36]], [[0.05, 0.5], [0.95, 0.5], [0.95, 0.54], [0.05, 0.54]]],
  bird: [[[0.3, 0.42], [0.45, 0.34], [0.66, 0.4], [0.88, 0.32], [0.74, 0.52], [0.5, 0.58], [0.44, 0.68], [0.48, 0.8], [0.4, 0.88], [0.2, 0.82], [0.36, 0.8], [0.34, 0.7], [0.3, 0.56]], [[0.44, 0.1], [0.49, 0.1], [0.5, 0.36], [0.45, 0.36]], [[0.58, 0.1], [0.63, 0.1], [0.6, 0.38], [0.55, 0.37]], rock],
  bear: [[[0.3, 0.12], [0.44, 0.12], [0.46, 0.26], [0.52, 0.26], [0.54, 0.12], [0.7, 0.12], [0.76, 0.36], [0.74, 0.56], [0.66, 0.7], [0.62, 0.78], [0.6, 0.88], [0.55, 0.93], [0.5, 0.89], [0.4, 0.88], [0.24, 0.8], [0.25, 0.74], [0.42, 0.73], [0.4, 0.66], [0.2, 0.62], [0.17, 0.55], [0.24, 0.53], [0.38, 0.54], [0.32, 0.36]], [[0.68, 0.9], [0.82, 0.86], [0.93, 0.94], [0.84, 0.8], [0.76, 0.78]], rock],
};
const ccw = (r: P2[]): P2[] => (r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) < 0 ? [...r].reverse() : r);
const circle = (t: number, y: number, r: number, n = 24): P2[] => Array.from({length: n}, (_, k) => [t + r * Math.cos(2 * Math.PI * k / n), y + r * Math.sin(2 * Math.PI * k / n)]);

export function buildArtisLibrary(b: BuildingTools) {
  /** The garden side goes without the small teeth and consoles. */
  let fine = true;
  /** Openings cut in a sheet standing at `o`, their reveals running back to `DEEP`. */
  const cut = (f: Front, ring: P2[], holes: P2[][], o: number, c: Col, back = DEEP) => { f.face(ring, holes, o, c); for (const h of holes) f.rim(h, -back, o, c, true); };
  /** Sash window: cream frame, a mullion, a top light. */
  const sash = (f: Front, h: Hole, lights = 2, top = true) => f.glaze(h, {frame: 'white', lights, bar: 0.08, depth: DEEP, transoms: top ? [h.y0 + (h.y1 - h.y0) * 0.66] : []});
  /** White surround: jambs, architrave, cornice shelf, long consoles. `s` is the plane it stands on. */
  const surround = (f: Front, h: Hole, s: number, c: Col, consoles = true) => {
    const l = h.t - h.w / 2, r = h.t + h.w / 2, w = 0.2;
    f.box(l - w, l, h.y0 - 0.12, h.y1, s, s + 0.14, c); f.box(r, r + w, h.y0 - 0.12, h.y1, s, s + 0.14, c); f.box(l - w, r + w, h.y1, h.y1 + 0.26, s, s + 0.16, c);
    f.box(l, r, h.y0 - 0.12, h.y0, s, s + 0.2, c); f.box(l - w - 0.16, r + w + 0.16, h.y1 + 0.26, h.y1 + 0.33, s, s + 0.3, c); f.box(l - w - 0.22, r + w + 0.22, h.y1 + 0.33, h.y1 + 0.42, s, s + 0.38, c);
    if (consoles && fine) for (const t of [l - w / 2, r + w / 2]) { f.box(t - 0.09, t + 0.09, h.y1 - 0.1, h.y1 + 0.26, s, s + 0.28, c); f.box(t - 0.07, t + 0.07, h.y1 - 0.45, h.y1 - 0.1, s, s + 0.2, c); }
  };
  /** Stone plinth course, its dark ledge and the striped ground storey, stopped at the openings. */
  const base = (f: Front, stops: [number, number, number, number][], proud = 0) => {
    const run = (y0: number, y1: number, o: number, c: Col, pad = 0) => { let t = 0; for (const [p, q] of [...stops.filter(s => s[2] < y1 && s[3] > y0).sort((x, y) => x[0] - y[0]), [f.len, f.len]]) { if (p - pad - t > 0.05) f.box(t, p - pad, y0, y1, proud, proud + o, c); t = Math.max(t, q + pad); } };
    run(0, 0.32, 0.08, GREY); for (const y of [0.62, 1.0, 1.38, 1.76, 2.14]) run(y, y + 0.055, 0.035, YELLOW, 0.02);
    run(2.58, 2.92, 0.09, GREY); run(2.92, 3.02, 0.2, 'greyBrick'); run(3.02, 3.12, 0.13, 'greyBrick');
  };
  /** Toothed brick belt. */
  const belt = (f: Front, t0: number, t1: number, y: number, o = 0) => { f.band(t0, t1, y, y + 0.09, 0.05, DARK, o); if (fine) f.dentils(t0, t1, y + 0.09, y + 0.2, 0.2, 0.5, 0.09, DARK, o); else f.band(t0, t1, y + 0.09, y + 0.2, 0.09, DARK, o); f.band(t0, t1, y + 0.2, y + 0.3, 0.12, 'greyBrick', o); };
  const cornice: P2[] = [[0, 8.9], [0.08, 8.9], [0.12, 9.02], [0.3, 9.1], [0.36, 9.16], [0.36, EAVE], [-0.2, EAVE]];
  /** Ground-floor light with its flat arch. */
  const low = (f: Front, h: Hole, lights: number) => { f.glaze(h, {frame: 'white', lights, bar: 0.09, depth: 0.2}); f.box(h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05, h.y0 - 0.09, h.y0, 0, 0.1, 'white'); f.slab([[h.t - h.w / 2 - 0.05, h.y1], [h.t + h.w / 2 + 0.05, h.y1], [h.t + h.w / 2 + 0.2, 2.56], [h.t - h.w / 2 - 0.2, 2.56]], 0, 0.045, 'greyBrick'); };
  /** Round window: ring moulding, glass, six-pointed star; the entrance's has a second ring and spokes. */
  const roundWindow = (f: Front, t: number, y: number, r: number, s: number, large = false) => {
    const w = large ? 0.24 : 0.17, hole = circle(t, y, r), ring = circle(t, y, r + w); f.slab(ring, s, s + 0.14, 'white', [hole]); f.slab(circle(t, y, r + w * 0.55), s + 0.1, s + 0.2, 'white', [hole]);
    f.face(hole, [], -DEEP, 'glass');
    const z = -DEEP + 0.06, bar = (p: P2, q: P2, th: number) => { const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) / th * 2; f.face([[p[0] + dy / L, p[1] - dx / L], [q[0] + dy / L, q[1] - dx / L], [q[0] - dy / L, q[1] + dx / L], [p[0] - dy / L, p[1] + dx / L]], [], z, 'white'); };
    const pt = (g: number, q: number): P2 => [t + q * Math.sin(g), y + q * Math.cos(g)];
    if (large) { f.face(circle(t, y, r * 0.62), [circle(t, y, r * 0.52)], z + 0.03, 'white'); for (let k = 0; k < 12; k++) bar(pt(k * Math.PI / 6, r * 0.6), pt(k * Math.PI / 6, r), 0.06); for (let k = 0; k < 6; k++) bar(pt(k * Math.PI / 3 + 0.26, 0), pt(k * Math.PI / 3 + 0.26, r * 0.54), 0.045); }
    else for (let k = 0; k < 6; k++) bar(pt(k * Math.PI / 3, r), pt((k + 2) * Math.PI / 3, r), 0.05);
  };
  /** Raking gable: cornice with dentils under it, the horizontal pieces on the corner piers. */
  const gable = (f: Front, y: number, rise: number, pier: number) => {
    const m = f.len / 2, over = 0.34, k = rise / (m + over), top = (t: number) => y + rise - Math.abs(t - m) * k;
    for (const s of [-1, 1]) {
      const e = m + s * (m + over), strip = (lo: number, hi: number, o0: number, o1: number, c: Col, end = e) => { const r: P2[] = [[m, top(m) + lo], [end, top(end) + lo], [end, top(end) + hi], [m, top(m) + hi]]; f.slab(ccw(r), o0, o1, c); };
      strip(-0.34, -0.14, 0, 0.16, TRIM, m + s * m); strip(-0.15, 0.02, -0.25, 0.42, TRIM); strip(0.02, 0.13, -0.25, 0.5, 'white');
      const n = fine ? Math.round(m / 0.22) : 0; for (let i = 0; i < n; i++) { const t = m + s * (i + 0.5) * m / n; f.box(t - 0.05, t + 0.05, top(t) - 0.28, top(t) - 0.1, 0.16, 0.3, TRIM); }
    }
    for (const t of [pier / 2, f.len - pier / 2]) { f.box(t - pier / 2 - (t < m ? 0.1 : 0.04), t + pier / 2 + (t < m ? 0.04 : 0.1), 8.96, 9.1, 0, 0.2, TRIM); f.box(t - pier / 2 - (t < m ? 0.22 : 0.08), t + pier / 2 + (t < m ? 0.08 : 0.22), 9.1, 9.28, 0, 0.32, 'white'); }
    return top;
  };
  const piers = (f: Front, w: number, y1: number) => { for (const t of [0, f.len - w]) { f.box(t, t + w, 3.12, y1, 0, 0.09, DARK); f.box(t - 0.02, t + w + 0.02, 3.12, 3.5, 0, 0.14, 'greyBrick'); } };

  // ---- one piece of each kind ---------------------------------------------------------------------------------------------------------------
  const big = (f: Front) => {
    const L = f.len, m = L / 2, lower: Hole = {t: m, w: 1.4, y0: 1.3, y1: 3.95}, upper: Hole = {t: m, w: 1.25, y0: 4.95, y1: 7.2}, k = 1.0 / (m + 0.34), g = (t: number) => BIG + 1.0 - Math.abs(t - m) * k - 0.36;
    // the yellow field, recessed round the dark brick frame of the windows with its stepped shoulders
    const i = 0.68, half: P2[] = [[i, 3.62], [m - 1.2, 3.62], [m - 1.2, 7.55], [m - 1.0, 7.7], [m - 0.72, 8.0], [m - 0.5, 8.3]];
    const field: P2[] = [...half, ...half.map(([t, y]) => [L - t, y] as P2).reverse(), [L - i, g(i) - 0.34], [m, g(m) - 0.34], [i, g(i) - 0.34]];
    const eye = circle(m, 8.8, 0.44);
    f.face([[0, 0], [L, 0], [L, g(L)], [m, g(m)], [0, g(0)]], [field, outline(lower), outline(upper)], 0, DARK); f.rim(field, -FIELD, 0, DARK, true); f.rim(outline(lower), -DEEP, 0, DARK, true); f.rim(outline(upper), -DEEP, 0, DARK, true);
    cut(f, field, [eye], -FIELD, YELLOW); sash(f, upper); sash(f, lower);
    roundWindow(f, m, 8.8, 0.44, -FIELD); surround(f, upper, 0, 'white'); surround(f, lower, 0, GREY); f.box(m - 1.0, m + 1.0, 0, 1.18, 0, 0.22, GREY); f.box(m - 1.06, m + 1.06, 1.1, 1.22, 0, 0.3, GREY);
    f.box(m - 1.0, m + 1.0, 4.58, 4.85, 0, 0.1, GREY); f.box(m - 1.3, m + 1.3, 4.38, 4.5, 0, 0.42, 'greyBrick');
    for (const [p, q] of [[i, m - 1.2], [m + 1.2, L - i]]) belt(f, p, q, 6.75, -FIELD);
    for (const s of [-1, 1]) { const t = m + s * 1.42; f.box(t - 0.2, t + 0.2, 0.7, 2.4, 0, 0.05, 'greyBrick'); }
    piers(f, 0.6, 8.96); base(f, [[m - 1.06, m + 1.06, 0, 4]]); gable(f, BIG, 1.0, 0.6);
  };
  const small = (f: Front) => {
    const L = f.len, m = L / 2, k = 0.78 / (m + 0.34), g = (t: number) => SMALL + 0.78 - Math.abs(t - m) * k - 0.36, i = 0.55;
    const main: Hole = {t: m, w: 1.18, y0: 3.5, y1: 5.95}, up: Hole = {t: m, w: 1.1, y0: 7.2, y1: 8.5}, door: Hole = {t: m, w: 1.34, y0: 0.02, y1: 2.32};
    const lowF = rect(i, L - i, 3.45 - 0.2, 6.72), highF: P2[] = [[i, 7.06], [L - i, 7.06], [L - i, g(i) - 0.2], [m, g(m) - 0.2], [i, g(i) - 0.2]];
    f.face([[0, 0], [L, 0], [L, g(L)], [m, g(m)], [0, g(0)]], [lowF, highF, outline(door)], 0, DARK); for (const r of [lowF, highF]) f.rim(r, -FIELD, 0, DARK, true); f.rim(outline(door), -DEEP, 0, DARK, true);
    cut(f, lowF, [outline(main)], -FIELD, YELLOW); cut(f, highF, [outline(up)], -FIELD, YELLOW); sash(f, main); sash(f, up, 2, false); surround(f, main, -FIELD, 'white'); surround(f, up, -FIELD, 'white', false);
    belt(f, i, L - i, 6.74);
    // stone door case with its low curved head
    leaves(f, door, 'dark'); for (const s of [-1, 1]) { const t = m + s * 0.86; f.box(t - 0.15, t + 0.15, 0, 2.35, 0, 0.16, GREY); }
    f.box(m - 1.01, m + 1.01, 2.35, 2.62, 0, 0.16, GREY); f.slab([[m - 1.12, 2.6], [m + 1.12, 2.6], [m + 1.12, 2.7], [m + 0.6, 2.84], [m, 2.89], [m - 0.6, 2.84], [m - 1.12, 2.7]], 0, 0.36, GREY);
    piers(f, 0.5, 8.96); base(f, [[m - 1.12, m + 1.12, 0, 2.95]]); gable(f, SMALL, 0.78, 0.5);
  };
  const leaves = (f: Front, h: Hole, c: Col) => {
    const l = h.t - h.w / 2, r = h.t + h.w / 2, z = -DEEP; f.patch(l, r, h.y0, h.y1, z, c); f.box(h.t - 0.03, h.t + 0.03, h.y0, h.y1, z, z + 0.08, c);
    for (const s of [-1, 1]) { const t = h.t + s * h.w / 4, w = h.w / 4 - 0.12; f.box(t - w, t + w, h.y0 + 0.85, h.y1 - 0.16, z, z + 0.05, 'glass'); f.box(t - w, t + w, h.y0 + 0.14, h.y0 + 0.7, z, z + 0.05, c); }
    f.box(h.t + 0.07, h.t + 0.12, h.y0 + 0.95, h.y0 + 1.15, z, z + 0.12, 'gold');
  };
  const three = (f: Front, link: boolean, w: typeof WINGS[number] | null) => {
    const L = f.len, m = L / 2, strip = rect(0.32, L - 0.32, 7.14, 8.42), mid = link ? rect(m - 0.68, m + 0.68, 3.62, 6.35) : rect(m - 0.55, m + 0.55, 3.5, 5.95);
    const fields = [rect(0.32, m - 1.18, 3.45, 6.68), rect(m + 1.18, L - 0.32, 3.45, 6.68)], c = fields.map(r => (r[0][0] + r[1][0]) / 2), gf: Hole[] = [{t: c[0], w: link ? 1.3 : 0.72, y0: 1.02, y1: 2.2}, {t: m, w: link ? 0.72 : 1.3, y0: 1.02, y1: 2.2}, {t: c[1], w: link ? 1.3 : 0.72, y0: 1.02, y1: 2.2}];
    f.face(rect(0, L, 0, 9.1), [strip, mid, ...fields, ...gf.map(h => outline(h))], 0, DARK); for (const r of [strip, ...fields]) f.rim(r, -FIELD, 0, DARK, true); f.rim(mid, link ? -FIELD : -DEEP, 0, DARK, true); gf.forEach(h => f.rim(outline(h), -0.2, 0, DARK, true));
    gf.forEach((h, i) => low(f, h, (i === 1) === link ? 1 : 2)); f.face(strip, [], -FIELD, YELLOW);
    if (link) f.face(mid, [], -FIELD, YELLOW); else { const h: Hole = {t: m, w: 1.1, y0: 3.5, y1: 5.95}; sash(f, h); surround(f, h, 0, 'white'); }
    fields.forEach((r, i) => {
      const p = rect(c[i] - 0.78, c[i] + 0.78, 3.72, 6.42), ground: Col = (i + (link ? 1 : 0)) % 2 ? 'blue' : 'bronze'; f.face(r, [p], -FIELD, w?.render ? GREY : YELLOW); f.rim(p, -FIELD - 0.08, -FIELD, w?.render ? GREY : YELLOW, true); f.face(p, [], -FIELD - 0.08, ground);
      if (w) for (const poly of ART[w.art[i]]) f.slab(ccw(poly.map(([u, v]) => [c[i] - 0.74 + u * 1.48, 3.76 + v * 2.62] as P2)), -FIELD - 0.08, -FIELD + 0.01, 'gold');
    });
    [c[0], m, c[1]].forEach((t, i) => {
      f.box(t - 0.98, t + 0.98, 7.4, 8.14, -FIELD, -FIELD + 0.12, TRIM); f.slab(rect(t - 0.98, t + 0.98, 7.4, 8.14), 0.02, 0.07, 'white', [rect(t - 0.9, t + 0.9, 7.48, 8.06)]);
      if (w) strokeLetters(f, w.names[i], t, 7.77, 0.055, 0.22, 'paintBlack', 1.66, 0.05);
    });
    belt(f, 0.02, L - 0.02, 6.74); f.band(0, L, 3.3, 3.42, 0.08, 'greyBrick'); f.band(0.1, L - 0.1, 8.52, 8.62, 0.06, 'greyBrick');
    f.run(cornice, 0, L, 'white'); base(f, gf.map(h => [h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05, 0.9, 2.3] as [number, number, number, number]));
  };
  const entrance = (f: Front) => {
    const L = f.len, m = L / 2, k = 1.0 / (m + 0.34), g = (t: number) => BIG + 1.0 - Math.abs(t - m) * k - 0.36, win: Hole = {t: m, w: 2.3, y0: 3.62, y1: 6.05}, eye = circle(m, 8.5, 0.92), porch: Hole = {t: m, w: 2.8, y0: 0.02, y1: 2.42};
    f.face([[0, 0], [L, 0], [L, g(L)], [m, g(m)], [0, g(0)]], [outline(win), eye, outline(porch)], 0, DARK); for (const r of [outline(win), eye, outline(porch)]) f.rim(r, -DEEP, 0, DARK, true);
    // four-light window: narrow, two wide, narrow, under a pediment
    f.glaze(win, {frame: 'white', lights: 1, bar: 0.09, depth: DEEP, transoms: [5.2]}); for (const [t, w] of [[m - 0.68, 0.12], [m, 0.07], [m + 0.68, 0.12]]) f.box(t - w / 2, t + w / 2, 3.62, 6.05, -DEEP, -DEEP + 0.12, 'white'); f.box(m - 1.1, m + 1.1, 4.1, 4.15, -DEEP, -DEEP + 0.09, 'white');
    surround(f, win, 0, 'white'); f.prism([[m - 1.55, 6.47], [m + 1.55, 6.47], [m, 6.95]], 0, 0.3, 'white'); f.slab([[m - 0.95, 6.53], [m + 0.95, 6.53], [m, 6.82]], 0.3, 0.34, 'greyBrick'); for (const t of [m - 0.62, m + 0.62]) f.box(t - 0.07, t + 0.07, 5.75, 6.3, 0.0, 0.24, 'white');
    f.box(0.62, L - 0.62, 3.14, 3.5, 0, 0.16, GREY);
    // the large round window on its scrolled foot
    roundWindow(f, m, 8.5, 0.92, 0, true); belt(f, 0.6, L - 0.6, 7.02); const foot: P2[] = [[m - 1.5, 7.36], [m + 1.5, 7.36], [m + 1.42, 7.5], [m + 1.05, 7.56], [m + 0.86, 7.78], [m + 0.6, 7.66], [m - 0.6, 7.66], [m - 0.86, 7.78], [m - 1.05, 7.56], [m - 1.42, 7.5]]; f.slab(foot, 0, 0.12, 'white'); f.box(m - 0.16, m + 0.16, 7.2, 7.62, 0.12, 0.3, 'white');
    f.slab([[m - 0.2, 9.58], [m + 0.2, 9.58], [m + 0.13, 9.85], [m - 0.13, 9.85]], 0, 0.22, 'white');
    // entrance: four stone piers, two side lights, the double door
    leaves(f, {t: m, w: 1.4, y0: 0.02, y1: 2.42}, 'dark'); for (const s of [-1, 1]) { const lt: Hole = {t: m + s * 1.12, w: 0.42, y0: 0.6, y1: 2.42}; f.glaze(lt, {frame: 'white', lights: 1, bar: 0.05, depth: DEEP}); f.box(lt.t - 0.21, lt.t + 0.21, 0.05, 0.6, -DEEP, -0.05, GREY);
      for (const d of [0.77, 1.47]) { const t = m + s * d; f.box(t - 0.135, t + 0.135, 0, 2.42, -DEEP, 0.16, GREY); f.box(t - 0.15, t + 0.15, 2.28, 2.42, 0, 0.2, GREY); f.box(t - 0.15, t + 0.15, 0, 0.3, 0, 0.2, GREY); } }
    f.box(m - 1.62, m + 1.62, 2.42, 2.86, 0, 0.22, GREY); f.box(m - 0.7, m + 0.7, 0, 0.05, -DEEP, 0.6, GREY);
    piers(f, 0.6, 8.96); base(f, [[m - 1.62, m + 1.62, 0, 2.9], [m - 1.62, m + 1.62, 2.5, 2.9]]); gable(f, BIG, 1.0, 0.6);
  };

  // ---- the row ---------------------------------------------------------------------------------------------------------------------------------
  for (const [side, garden] of [[STREET, false], [GARDEN, true]] as const) {
    let wing = 0; fine = !garden;
    for (const [kind, p, q] of side) {
      const f = new Front(b, p, q);
      if (kind === 'big') big(f); else if (kind === 'small') small(f); else if (kind === 'entrance') entrance(f);
      else three(f, kind === 'link', garden ? null : WINGS[wing++]);
    }
  }
  // roofs and side walls, piece by piece (street piece i stands before garden piece 12 - i)
  fine = true;
  STREET.forEach(([kind, p, q], i) => {
    const [, r, s] = GARDEN[12 - i], gabled = kind !== 'wing' && kind !== 'link', x0 = (p[0] + s[0]) / 2, x1 = (q[0] + r[0]) / 2, m = (x0 + x1) / 2;
    if (!gabled) {
      const ridge = 10.05, z0 = p[1] + 0.1, z1 = s[1] - 0.1, zm = (z0 + z1) / 2, y = EAVE - 0.02;
      roof(b, [[p[0], y, z0], [q[0], y, z0], [q[0], ridge, zm], [p[0], ridge, zm]], 'slate'); roof(b, [[s[0], y, z1], [r[0], y, z1], [r[0], ridge, zm], [s[0], ridge, zm]], 'slate');
      return;
    }
    const y = kind === 'small' ? SMALL : BIG, rise = kind === 'small' ? 0.78 : 1.0, o = 0.34, zf = Math.min(p[1], q[1]) - 0.24, zb = Math.max(r[1], s[1]) + 0.24, foot = y - 0.36;
    roof(b, [[m, y + rise + 0.12, zf], [x0 - o, y + 0.12, zf], [x0 - o, y + 0.12, zb], [m, y + rise + 0.12, zb]], 'slate'); roof(b, [[m, y + rise + 0.12, zf], [x1 + o, y + 0.12, zf], [x1 + o, y + 0.12, zb], [m, y + rise + 0.12, zb]], 'slate');
    for (const west of [true, false]) {
      const f = west ? new Front(b, s, p) : new Front(b, q, r), L = f.len, end = kind === 'big' && (west ? i === 0 : i === 12);
      if (end) {
        // end walls: corner piers, a yellow field in two storeys, the belts and plinth running round
        const lowF = rect(0.75, L - 0.75, 3.62, 6.68), high = rect(0.75, L - 0.75, 7.14, 9.0);
        f.face(rect(0, L, 0, foot + 0.2), [lowF, high], 0, DARK); for (const h of [lowF, high]) { f.rim(h, -FIELD, 0, DARK, true); f.face(h, [], -FIELD, YELLOW); }
        belt(f, 0.68, L - 0.68, 6.74); base(f, []); piers(f, 0.66, 8.96); for (const t of [0, L - 0.66]) { f.box(t - 0.04, t + 0.7, 8.96, 9.1, 0, 0.2, TRIM); f.box(t - 0.1, t + 0.76, 9.1, 9.28, 0, 0.3, 'white'); }
      } else f.face(rect(0, L, 0, foot + 0.2), [], 0, DARK);
      f.dentils(0, L, y - 0.24, y - 0.06, 0.3, 0.45, 0.24, TRIM); f.box(0, L, y - 0.34, y - 0.24, 0, 0.12, TRIM); f.run([[0, y - 0.08], [0.34, y - 0.08], [0.42, y + 0.05], [0.42, y + 0.09], [0, y + 0.09]], -0.2, L + 0.2, 'white');
    }
  });
}
