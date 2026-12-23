/**
 * The Garage (Beta Boulders), Jan Wils' northern Citroen garage of 1962 at the Olympic Stadium, rebuilt from the street photos of 2019-2025:
 * a white box on slate-grey columns, two storeys of full-width strip glazing between unbroken white bands, one closed white field near the south
 * end of three walls, an open grey corner portal at the south-east, the closed north-east corner with its thin strip lights, the railed roof
 * terrace with the concrete lantern box pushed out over the Amstelveenseweg front, metal plant boxes, and THE GARAGE on the roof edge.
 * Plan and heights: BAG outline and 3DBAG roofs in beta-boulders-footprints.json. The four walls run straight along the outline (its steps are the
 * 0.1-0.9 m column offsets, drawn here as the set-back ground storey). `t` positions were intersected from the panoramas.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {band, face, flushFaces, ledgeStrip, opening, planFrame, resetFaces, slab, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';

const SE: P2 = [31.73, 27.46], NE: P2 = [17.35, -40.42], NW: P2 = [-32.43, -29.83], SW: P2 = [-17.77, 38.67];
const G_TOP = 5.2, ROOF = 15.05;
/** The two glazed storeys: sill and head. */
const STOREYS: [number, number][] = [[6.4, 9.8], [10.9, 14.2]];
const range = (from: number, step: number, to: number) => { const r: number[] = []; for (let v = from; v <= to + 1e-6; v += step) r.push(v); return r; };

/** Block capital in a w x h cell with stroke s, as closed outlines (ring, optional counter). */
function capital(ch: string, w: number, h: number, s: number): T.Shape {
  const poly = (pts: P2[]) => new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  const m = h / 2, hs = s * 0.8;
  switch (ch) {
    case 'T': return poly([[0, h - s], [(w - s) / 2, h - s], [(w - s) / 2, 0], [(w + s) / 2, 0], [(w + s) / 2, h - s], [w, h - s], [w, h], [0, h]]);
    case 'H': return poly([[0, 0], [s, 0], [s, m - hs / 2], [w - s, m - hs / 2], [w - s, 0], [w, 0], [w, h], [w - s, h], [w - s, m + hs / 2], [s, m + hs / 2], [s, h], [0, h]]);
    case 'E': return poly([[0, 0], [w, 0], [w, hs], [s, hs], [s, m - hs / 2], [w * 0.85, m - hs / 2], [w * 0.85, m + hs / 2], [s, m + hs / 2], [s, h - hs], [w, h - hs], [w, h], [0, h]]);
    case 'G': { const c = s * 0.6; return poly([[c, 0], [w, 0], [w, m], [w * 0.5, m], [w * 0.5, m - hs * 0.8], [w - s, m - hs * 0.8], [w - s, hs], [s, hs], [s, h - hs], [w, h - hs], [w, h], [c, h], [0, h - c], [0, c]]); }
    case 'A': { const a = poly([[0, 0], [s, 0], [s * 1.25, h * 0.2], [w - s * 1.25, h * 0.2], [w - s, 0], [w, 0], [w * 0.68, h], [w * 0.32, h]]);
      a.holes.push(new T.Path([[w * 0.4, h * 0.42], [w * 0.6, h * 0.42], [w * 0.52, h * 0.76], [w * 0.48, h * 0.76]].map(p => new T.Vector2(p[0], p[1])))); return a; }
    case 'R': { const c = s * 0.6, a = poly([[0, 0], [s, 0], [s, h * 0.36], [w * 0.45, h * 0.36], [w - s, 0], [w, 0], [w * 0.8, h * 0.38], [w, h * 0.38 + c], [w, h - c], [w - c, h], [0, h]]);
      a.holes.push(new T.Path([[s, h * 0.58], [w - s, h * 0.58], [w - s, h - hs], [s, h - hs]].map(p => new T.Vector2(p[0], p[1])))); return a; }
    case 'N': return poly([[0, 0], [s, 0], [s, h * 0.6], [w - s, 0], [w, 0], [w, h], [w - s, h], [w - s, h * 0.4], [s, h], [0, h]]);
    case 'I': return poly([[0, 0], [s, 0], [s, h], [0, h]]);
    default: throw Error(`beta-boulders: no capital for ${ch}`);
  }
}
/** A word in solid block capitals on face F from t0, bottom at y, back at `out`, d deep. */
function blockWord(b: BuildingTools, F: FR, text: string, t0: number, y: number, w: number, h: number, s: number, gap: number, out: number, d: number, c: Col) {
  const m = new T.Matrix4().makeBasis(new T.Vector3(F.f.tangent[0], 0, F.f.tangent[1]), new T.Vector3(0, 1, 0), new T.Vector3(F.f.n[0], 0, F.f.n[1]));
  m.setPosition(F.f.origin[0], 0, F.f.origin[1]);
  let t = t0;
  for (const ch of text) {
    if (ch === ' ') { t += w * 0.6; continue; }
    const g = new T.ExtrudeGeometry(capital(ch, w, h, s), {depth: d, bevelEnabled: false, curveSegments: 1});
    b.add(g.translate(t, y, out).applyMatrix4(m), c);
    t += (ch === 'I' ? s : w) + gap;
  }
}

/** Strip glazing t0..t1: a recessed glass wall with slim white bars, a low rail bar, small top-hung lights and the pale columns behind it. */
function strip(b: BuildingTools, F: Face, t0: number, t1: number, y0: number, y1: number, columns: number[], pattern: number) {
  const w = t1 - t0, h = y1 - y0, n = Math.max(1, Math.round(w / 2)), pw = w / n, depth = 0.22;
  opening(b, F, (t0 + t1) / 2, y0, w, h, {depth, cols: n, bars: [0.62], bar: 0.06, edge: 0.07});
  for (const c of columns) if (c > t0 + 0.5 && c < t1 - 0.5) ledgeStrip(b, F.f, c, y0 + 0.1, 0.34, h - 0.17, 0.05, 'pink', -depth);
  for (let k = 0; k < n; k++) {
    const m = (k + pattern) % 6;
    if (m === 2 || m === 5) continue;
    const at = t0 + (k + 0.5) * pw, lo = m % 2 ? 0.62 : 0.7;
    ledgeStrip(b, F.f, at, y0 + h * lo, pw - 0.1, 0.07, 0.09, 'frame', -depth);
    ledgeStrip(b, F.f, at, y0 + h * (lo + 0.17), pw - 0.1, 0.07, 0.09, 'frame', -depth);
  }
}

export function buildBetaBoulders(_w: number, _d: number, b: BuildingTools): void {
  const {fr, capUp, capDown, prism} = planFrame([0, 0], [1, 0], [0, 1]);
  resetFaces();
  const E = fr(SE, NE), N = fr(NE, NW), W = fr(NW, SW), S = fr(SW, SE);
  const at = (F: FR, t: number, o = 0): P2 => [F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * o, F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * o];
  const colE = range(19.4 + 6.03, 6.03, 64), colS = range(2.4, 5.87, 38.5), colN = range(20.2, 5.86, 50.3), colW = range(2.3, 6.03, 68.7);

  // ---- the white upper box
  const box4 = [SW, SE, NE, NW];
  const up = {E: face(E, G_TOP, ROOF, 'stone'), N: face(N, G_TOP, ROOF, 'stone'), W: face(W, G_TOP, ROOF, 'stone'), S: face(S, G_TOP, ROOF, 'stone')};
  STOREYS.forEach(([y0, y1], i) => {
    strip(b, up.E, 0.22, 15.5, y0, y1, [0.9, 7.3, 13.4], i * 3);
    strip(b, up.E, 19.7, 65, y0, y1, colE, i * 3 + 1);
    strip(b, up.S, 0.22, 40, y0, y1, colS, i * 3 + 2);
    strip(b, up.S, 44, S.len - 0.22, y0, y1, [49.6], i * 3);
    strip(b, up.N, 19.8, N.len - 0.22, y0, y1, colN, i * 3 + 1);
    strip(b, up.W, 0.22, 50.6, y0, y1, colW, i * 3);
    strip(b, up.W, 54.5, W.len - 0.22, y0, y1, colW, i * 3 + 2);
    // the closed north-east corner keeps one thin strip light under each white band, broken by the corner itself
    opening(b, up.E, (65.5 + E.len - 0.15) / 2, y1 - 0.62, E.len - 0.15 - 65.5, 0.62, {depth: 0.16, cols: 3, edge: 0.05});
    opening(b, up.N, 9.8, y1 - 0.62, 19.3, 0.62, {depth: 0.16, cols: 10, edge: 0.05});
  });
  capDown(b, box4, G_TOP, 'stone');
  capUp(b, box4, ROOF, 'slate');

  // ---- set-back ground storey; the south-east corner is the open entrance portal
  const IN = 0.4, PE = 18.9, PS = 43.7, DEEP = 2.6;
  const cross = (F: FR, H: FR, a: number, c: number): P2 => { // the corner of F pushed in by a and H pushed in by c
    const p = at(F, 0, -a), q = at(H, 0, -c), [ux, uz] = F.f.tangent, [vx, vz] = H.f.tangent, det = ux * -vz + uz * vx;
    const s = ((q[0] - p[0]) * -vz + (q[1] - p[1]) * vx) / det; return [p[0] + ux * s, p[1] + uz * s];
  };
  const gSW = cross(W, S, IN, IN), gNW = cross(N, W, IN, IN), gNE = cross(E, N, IN, IN), notch = cross(E, S, IN + DEEP, IN + DEEP);
  const s1 = at(S, PS, -IN), s2 = at(S, PS, -IN - DEEP), e2 = at(E, PE, -IN - DEEP), e1 = at(E, PE, -IN);
  const gS = face(fr(gSW, s1), 0, G_TOP, 'stone'), gN = face(fr(gNE, gNW), 0, G_TOP, 'stone'), gW = face(fr(gNW, gSW), 0, G_TOP, 'stone'), gE = face(fr(e1, gNE), 0, G_TOP, 'stone');
  const pS = face(fr(s2, notch), 0, G_TOP, 'bronze'), pE = face(fr(notch, e2), 0, G_TOP, 'bronze');
  wall(b, fr(s1, s2), 0, G_TOP, 'bronze'); wall(b, fr(e2, e1), 0, G_TOP, 'bronze');
  // wall-t to ground-face-t
  const off = (F: FR, H: FR) => (H.f.origin[0] - F.f.origin[0]) * F.f.tangent[0] + (H.f.origin[1] - F.f.origin[1]) * F.f.tangent[1];
  const oS = off(S, gS), oN = off(N, gN), oW = off(W, gW), oE = off(E, gE);
  const bays = (cols: number[], lo: number, hi: number, half = 0.36): [number, number][] => {
    const xs = [lo, ...cols.filter(c => c > lo + 0.8 && c < hi - 0.8), hi];
    return xs.slice(1).map((x, i) => [xs[i] + (i ? half : 0.06), x - (i < xs.length - 2 ? half : 0.06)]);
  };
  const column = (F: FR, t: number) => slab(b, F.f, t, 0, 0.72, G_TOP, 0.24, 'bronze');
  const pane = (F: Face, o: number, [a, c]: [number, number], y0: number, y1: number, w = 1.9) => opening(b, F, (a + c) / 2 - o, y0, c - a, y1 - y0, {depth: 0.2, cols: Math.max(1, Math.round((c - a) / w)), edge: 0.07});
  /** Glazed double door filling t a..c: dark leaves, tall lights and a bar handle zone. */
  const doors = (F: Face, a: number, c: number, h: number, leaf: Col = 'frame') => {
    opening(b, F, (a + c) / 2, 0.06, c - a, h, {depth: 0.24, cols: 2, edge: 0.14, bar: 0.24, bars: [0.3, 1.05], frame: leaf});
  };

  // Amstelveenseweg: shopfronts between the columns, a white transom at 3 m and lights over it
  const eBays = bays(colE, PE + 0.75, 65);
  eBays.forEach((bay, i) => {
    pane(gE, oE, bay, 3.32, G_TOP - 0.12);
    if (i === eBays.length - 1 || i === 3) { // tenant doors in the last bay and the restaurant's in the fourth
      const m = bay[0] + 2.1; doors(gE, bay[0] - oE, m - oE, 2.9); pane(gE, oE, [m + 0.12, bay[1]], 0.16, 2.96, 1.8);
    } else pane(gE, oE, bay, 0.16, 2.96, 2);
  });
  band(b, gE, PE + 0.8 - oE, 65 - oE, 2.98, 3.24, 0.16, 'stone');
  for (const c of colE) column(gE, c - oE);
  column(gE, 0.4); column(gE, 65 - oE);
  blockWord(b, gE, 'NENI', 20.5 - oE, 3.55, 0.75, 1.25, 0.2, 0.24, -0.22, 0.2, 'gold');
  // the closed corner: strip light, and the grey square relief on the white wall
  opening(b, gE, (65.5 + E.len - 0.6) / 2 - oE, 4.46, E.len - 0.6 - 65.5, 0.58, {depth: 0.16, cols: 3, edge: 0.05});
  for (const [t, y, w, h] of [[66.1, 2.35, 0.45, 0.45], [66.1, 1.2, 0.45, 0.45], [67.05, 1.65, 0.4, 0.4], [68.55, 2.15, 0.7, 0.75], [67.65, 0.85, 0.75, 0.55], [68.65, 0.75, 0.65, 0.6]]) slab(b, gE.f, t - oE, y, w, h, 0.12, 'bronze');

  // stadium square: shops and canopy left, the low white wall with its long window, all under one run of lights
  const sBays = bays(colS, 0.5, PS - 0.1);
  for (const bay of sBays) pane(gS, oS, bay, 3.4, G_TOP - 0.12);
  bays(colS.filter(c => c < 23), 0.5, 23.6).forEach((bay, i) => {
    if (i !== 3) return pane(gS, oS, bay, 0.16, 2.55, 2);
    doors(gS, bay[0] - oS, bay[0] + 1.9 - oS, 2.45); pane(gS, oS, [bay[0] + 2.05, bay[1]], 0.16, 2.55, 2);
  });
  for (const c of colS) if (c < 23) column(gS, c - oS); else slab(b, gS.f, c - oS, 3.25, 0.72, G_TOP - 3.25, 0.24, 'bronze');
  slab(b, gS.f, 19.2 - oS, 2.72, 21, 0.34, 1.0, 'stone');
  opening(b, gS, 31 - oS, 0.72, 10.2, 1.66, {depth: 0.24, cols: 4, edge: 0.1, frame: 'copper', bar: 0.06});

  // north (car park): white corner block with a window and a door, then column bays over ribbed metal and the garage door
  opening(b, gN, 9.9 - oN, 4.46, 18.9, 0.58, {depth: 0.16, cols: 10, edge: 0.05});
  opening(b, gN, 4.4 - oN, 1.05, 5.6, 1.5, {depth: 0.2, cols: 4, edge: 0.08});
  doors(gN, 9.7 - oN, 11.7 - oN, 2.4);
  const ribs = (F: FR, a: number, c: number, y0: number, y1: number) => { band(b, F, a, c, y0, y1, 0.08, 'ochre'); const n = Math.round((c - a) / 0.62); for (let k = 1; k < n; k++) ledgeStrip(b, F.f, a + (c - a) * k / n, y0, 0.12, y1 - y0, 0.06, 'ochre', 0.08); };
  bays(colN, 20.2, 50.4).forEach(([a, c], i) => {
    if (i === 0) a += 0.3;
    pane(gN, oN, [a, c], 2.7, G_TOP - 0.12);
    if (i === 2) { // garage door
      opening(b, gN, (a + c) / 2 - oN, 0.05, c - a, 2.35, {depth: 0.3, back: 'copper', edge: 0.12, frame: 'ochre', rows: 5, bar: 0.05, barCol: 'bronze'});
    } else if (i === 3) { doors(gN, a - oN, a + 2.2 - oN, 2.4); ribs(gN, a + 2.4 - oN, c - oN, 0.25, 2.6); }
    else ribs(gN, a - oN, c - oN, 0.25, 2.6);
  });
  for (const c of colN) column(gN, c - oN);

  // west (stadium side): lights, white metal panel, low lights; two tall door bays
  const wBays = bays(colW, 0.5, W.len - 0.5);
  wBays.forEach(([a, c], i) => {
    if (c - a < 1) return;
    if (i === 3 || i === 9) { pane(gW, oW, [a, c], 4.15, G_TOP - 0.12); opening(b, gW, (a + c) / 2 - oW, 0.06, c - a, 3.9, {depth: 0.3, cols: 4, edge: 0.14, bar: 0.14, bars: [2.5], frame: 'copper'}); return; }
    pane(gW, oW, [a, c], 2.85, G_TOP - 0.12);
    ribs(gW, a - oW, c - oW, 1.0, 2.72);
    pane(gW, oW, [a, c], 0.2, 0.92);
  });
  for (const c of colW) column(gW, c - oW);

  // the portal: dark lintel on three piers, a glass lobby 2.6 m behind it
  const lintel = (F: FR, t0: number, t1: number) => slab(b, F.f, (t0 + t1) / 2, 4.32, t1 - t0, G_TOP - 4.32 - 0.02, 0.8, 'bronze', -0.92);
  lintel(E, 0.92, PE + 0.1); lintel(S, PS - 0.1, S.len - 0.94);
  slab(b, E.f, 0.52, 0, 0.8, G_TOP - 0.02, 0.8, 'bronze', -0.92);
  slab(b, E.f, PE + 0.12, 0, 0.7, G_TOP - 0.02, 1.0, 'bronze', -0.96); slab(b, S.f, PS - 0.12, 0, 0.7, G_TOP - 0.02, 1.0, 'bronze', -0.96);
  opening(b, pS, pS.len / 2, 0.12, pS.len - 0.3, 4.6, {depth: 0.12, cols: 3, edge: 0.08, frame: 'copper', bar: 0.07});
  opening(b, pE, (pE.len - 5.2) / 2, 0.12, pE.len - 5.6, 4.6, {depth: 0.12, cols: 6, edge: 0.08, frame: 'copper', bar: 0.07});
  opening(b, pE, pE.len - 2.6, 0.12, 4.7, 4.6, {depth: 0.2, cols: 4, edge: 0.14, frame: 'copper', bar: 0.16, bars: [2.6, 1.0]});

  // ---- roof terrace: dark upstand and three-line railing, open where the roof boxes stand
  const rail = (F: FR, t0: number, t1: number) => {
    const len = t1 - t0, mid = (t0 + t1) / 2, n = Math.max(1, Math.round(len / 3));
    slab(b, F.f, mid, ROOF - 0.02, len, 0.22, 0.2, 'copper', -0.4);
    for (const y of [15.52, 15.78, 16.04]) slab(b, F.f, mid, y, len, 0.055, 0.055, 'copper', -0.32);
    for (let k = 0; k <= n; k++) slab(b, F.f, t0 + 0.04 + (len - 0.08) * k / n, ROOF + 0.1, 0.07, 1.0, 0.07, 'copper', -0.4);
  };
  rail(E, 0.3, 46); rail(E, 66.1, E.len - 0.3); rail(N, 0.42, 41.6); rail(W, 14.5, W.len - 0.3); rail(S, 0.42, S.len - 0.42);
  blockWord(b, E, 'THE GARAGE', 3.3, 16.15, 1.42, 1.9, 0.44, 0.24, -0.5, 0.26, 'copper');
  for (let t = 4; t < 19.6; t += 1.66) slab(b, E.f, t, ROOF, 0.1, 1.45, 0.1, 'copper', -0.62);

  // ---- roof buildings
  // glazed office pavilion, well back from the edge
  const pav: P2[] = [[-6.5, 28.3], [17.6, 23.1], [10.5, -10.5], [5.6, -11.9], [4.0, -19.1], [2.1, -19.1], [0.6, -22.1], [-5.0, -21.2], [-5.3, -23.8], [-11.8, -22.5], [-9.2, -7.1], [-13.7, -5.2]];
  capUp(b, pav, 18.7, 'slate');
  pav.forEach((p, i) => {
    const F = fr(p, pav[(i + 1) % pav.length]);
    if (i >= 3 && i <= 7) return wall(b, F, ROOF, 18.7, 'concrete'); // against the lantern box
    const f = face(F, ROOF, 18.7, 'concrete');
    if (F.len > 6) opening(b, f, F.len / 2, 15.45, F.len - 0.8, 2.6, {depth: 0.15, cols: Math.round(F.len / 2.4), edge: 0.07});
  });
  prism(b, [[-2.0, 20.7], [10.1, 18.4], [8.9, 13.0], [-2.6, 15.0]], 18.7, 19.55, 'frame', 'glass');
  // the concrete lantern box: raised off the terrace, its street face one deep slanted frame round a strip of glass
  const bx0 = 46.4, bx1 = 65.8, by0 = 15.62, by1 = 18.95, reach = 0.35;
  const L0 = at(E, bx0, reach), L1 = at(E, bx1, reach);
  const lan: P2[] = [L0, L1, [9.6, -34.9], [0.1, -32.9], [-6.1, -31.6], [-5.0, -21.2], [0.6, -22.1], [2.1, -19.1], [4.0, -19.1], [5.6, -11.9], [6.9, -15.2]];
  capUp(b, lan, by1, 'slate'); capDown(b, lan, by0, 'concrete');
  lan.forEach((p, i) => { if (i) wall(b, fr(p, lan[(i + 1) % lan.length]), by0, by1, 'concrete'); });
  const front = face(fr(L0, L1), by0, by1, 'concrete'), fl = front.len, dp = 0.75;
  front.holes.push({t0: 0.28, t1: fl - 0.28, y0: by0 + 0.3, y1: by1 - 0.28, depth: dp, back: null});
  const inner = face(sub(front, 0.28, fl - 0.56, -dp), by0 + 0.3, by1 - 0.28, 'bronze');
  opening(b, inner, inner.len / 2, by0 + 0.55, inner.len - 0.5, 2.05, {depth: 0.12, cols: 8, edge: 0.07, bars: [0.55]});
  // its dark set-back foot on the terrace
  const foot: P2[] = [at(E, bx0 + 2.4, -1.1), at(E, bx1 - 0.6, -1.1), [9.4, -34.2], [0.4, -32.2], [-5.4, -30.8], [-4.6, -21.6], [0.9, -21.6], [6.6, -14.4]];
  prism(b, foot, ROOF, by0 + 0.02, 'bronze', 'bronze');
  // ribbed metal plant boxes: on the lantern box and on the north-west corner
  const plant = (ring: P2[], y0: number, y1: number) => {
    prism(b, ring, y0, y1, 'ochre', 'slate');
    ring.forEach((p, i) => { const F = fr(p, ring[(i + 1) % ring.length]), n = Math.round(F.len / 0.75); for (let k = 0; k < n; k++) ledgeStrip(b, F.f, F.len * (k + 0.5) / n, y0 + 0.05, 0.14, y1 - y0 - 0.12, 0.06, 'ochre'); });
  };
  plant([[1.5, -28.7], [10.4, -30.6], [9.5, -34.6], [0.3, -32.6]], by1, 21.25);
  plant([at(W, 0.35, -0.35), at(W, 14.2, -0.35), at(W, 12.4, -7.8), at(N, 42, -0.35)], ROOF, 18.35);
  // round stair drum near the south-west corner
  const drum: P2[] = Array.from({length: 14}, (_, k) => { const a = -k * Math.PI / 7; return [-14.2 + 2.3 * Math.cos(a), 32.6 + 2.3 * Math.sin(a)]; });
  prism(b, drum, ROOF, 17.15, 'ochre', 'slate');
  flushFaces(b);
}
