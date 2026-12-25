/**
 * Weesperstraat 284-386 (BAG pand 0363100012169731, 1992): the eleven-storey concrete flat on the Weesperstraat, standing on
 * round tapered columns, with a five-storey wing round the corner of the Nieuwe Kerkstraat.
 *
 * Read off Gemeente Amsterdam panoramas (CC BY 4.0):
 *  - street front (2025-06-19 _03591, _03113, _03317; b_20241218 _00087): a proud concrete grid of eight 2.5 m bays. From the left: a
 *    high slot window; a tall window with a low transom; four wide windows with a grey side panel (some red, yellow or blue) over a
 *    pale brick spandrel; a louvred slot beside a blank panel; a tall window again. Low glazed studio (ADDIKT) left, open porch right;
 *  - north side (_00425, _03110): mauve-grey panels with one small window a storey, a stack of concrete balconies, then a recess with
 *    a glazed stair and a second stack, closed by a pale screen; a thin dark roof edge oversails it;
 *  - wing (_03110, _02541, _02544): concrete grid with white windows on the Weesperstraat, red-brown brick with dark windows and glass
 *    balustrades on the Nieuwe Kerkstraat over a cafe (NOBO) and a dark brick yard wall.
 * The south and west sides cannot be seen from any street: plain panels with windows and balconies, as far as the canal view shows them.
 *
 * Plan: the BAG ring in native metres (x east, z south of the anchor); heights from 3DBAG (35 m slab, 16.1 m wing, 41.4 m roof light).
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, strokeLetters} from './masonry-front-kit';
import {addPolys, balcony, band, face, flushFaces, geom, ledgeStrip, opening, planFrame, resetFaces, slab, strut, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';

const {fr, capUp, capDown, prism} = planFrame([0, 0], [1, 0], [0, 1]);
/** Tower corners: street front S1-N1, north side N1-N2-N3, west side N3-W, south side W-S1. */
const S1: P2 = [14.45, 11.81], N1: P2 = [8.19, -9.15], N2: P2 = [0.76, -4.09], N3: P2 = [-9.9, 1.28], W: P2 = [-3.9, 22.33];
const SOFFIT = 3, BASE = 3.7, STOREY = 2.8, FLOORS = 11, TOP = 35, WING = 16.1;
const floorY = (f: number) => BASE + STOREY * f;
const ALL = Array.from({length: FLOORS}, (_, f) => f);
/** Coloured side panels seen beside the wide windows, by storey (from 0) and wide-window column (0-3). */
const TINT: Record<string, Col> = {'0,3': 'red', '1,0': 'blue', '1,3': 'gold', '2,1': 'blue', '3,1': 'red', '4,2': 'gold', '5,3': 'blue', '6,1': 'gold', '7,2': 'red'};

const at = (F: FR, t: number, o = 0): P2 => [F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * o, F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * o];

/** A drawn curtain behind the glass of about every second window. */
function curtain(b: BuildingTools, F: Face, t: number, y: number, w: number, h: number, depth: number, k: number) {
  if (k % 3 === 0) return;
  const cw = w * (k % 3 === 1 ? 0.24 : 0.42), side = k % 2 ? -1 : 1;
  ledgeStrip(b, F.f, t + side * (w / 2 - 0.08 - cw / 2), y + 0.1, cw, h - 0.2, 0.04, 'pink', -depth);
}

function streetFront(b: BuildingTools) {
  const F = face(fr(S1, N1), SOFFIT, TOP, 'concrete'), bay = 2.5, m = (F.len - 8 * bay) / 2;
  for (const f of ALL) {
    const y = floorY(f);
    for (let k = 0; k < 8; k++) {
      const t = m + bay * (k + 0.5), seed = f * 5 + k * 7 + ((f * k) % 4);
      if (k === 0) opening(b, F, t, y + 1.98, 2.1, 0.62, {edge: 0.08, cols: 2});
      else if (k === 1 || k === 7) {
        opening(b, F, t, y + 0.42, 2.24, 2.2, {edge: 0.08, colsAt: [1.12], bars: [0.62], bar: 0.08});
        curtain(b, F, t, y + 1.08, 2.24, 1.52, 0.2, seed);
      } else if (k === 6) {
        opening(b, F, t - 0.8, y + 0.36, 0.56, 2.24, {edge: 0.07, bars: [0.28, 0.52, 0.76]});
        band(b, F, t - 0.46, t - 0.4, y + 0.14, y + STOREY - 0.14, 0.06, 'stone');
      } else {
        opening(b, F, t, y + 1.05, 2.24, 1.6, {edge: 0.08, colsAt: [k % 2 ? 0.98 : 1.26]});
        const side = TINT[`${f},${k - 2}`], s = k % 2 ? 1 : -1;
        ledgeStrip(b, F.f, t + s * 0.94, y + 1.14, 0.26, 1.43, 0.13, side ?? 'copper', -0.2);
        curtain(b, F, t - s * 0.13, y + 1.05, 1.98, 1.6, 0.2, seed);
      }
      // the splayed sill line under every panel
      band(b, F, t - bay / 2 + 0.1, t + bay / 2 - 0.1, y + 0.1, y + 0.2, 0.2, 'stone');
    }
    band(b, F, 0, F.len, y - 0.12, y + 0.12, 0.13, 'stone');
  }
  for (let k = 0; k <= 8; k++) if (k > 0 && k < 8) band(b, F, m + bay * k - 0.11, m + bay * k + 0.11, BASE, TOP - 0.4, 0.16, 'stone');
  band(b, F, 0, m + 0.1, BASE, TOP - 0.4, 0.16, 'stone'); band(b, F, F.len - m - 0.1, F.len, BASE, TOP - 0.4, 0.16, 'stone');
  band(b, F, 0, F.len, SOFFIT, BASE - 0.1, 0.18, 'stone'); band(b, F, 0, F.len, TOP - 0.42, TOP, 0.18, 'stone');
  return F;
}

/** The studio glazing, the porch with the front doors, the soffit and the two tapered columns. */
function ground(b: BuildingTools, S: FR) {
  const a = at(S, -0.42, -1.8), p = at(S, 13, -1.8), c = at(S, 13, -3.6), e = at(S, 20.72, -3.6);
  capDown(b, [S1, N1, e, c, p, a], SOFFIT, 'stone');
  const G = face(fr(a, p), 0, SOFFIT, 'copper'), w = (G.len - 0.9) / 5;
  for (let k = 0; k < 5; k++) {
    const t = 0.6 + w * (k + 0.5);
    // glazing over a dark panel, in one white frame (two pieces, so the wall between stays a wall to the openings check)
    opening(b, G, t, 1.02, w - 0.12, 1.78, {depth: 0.14, edge: 0.08, frame: 'white', cols: 2, bars: [0.78]});
    slab(b, G.f, t, 0.2, w - 0.12, 0.72, 0.06, 'frame');
  }
  strokeLetters(new Front(b, a, p), 'ADDIKT', 1.6, 2.4, -0.05, 0.3, 'pink', 2);
  const K = face(fr(p, c), 0, SOFFIT, 'copper');
  for (let k = 0; k < 4; k++) band(b, K, 0.1, K.len - 0.1, 0.3 + k * 0.66, 0.36 + k * 0.66, 0.05, 'stone');
  const L = face(fr(c, e), 0, SOFFIT, 'concrete');
  opening(b, L, 1.0, 0.05, 1.7, 2.7, {depth: 0.15, frame: 'frame', cols: 2, bars: [2.15], edge: 0.09});
  for (const t of [4.85, 6.5]) opening(b, L, t, 0.35, 1.5, 2.4, {depth: 0.15, frame: 'frame', cols: 2, bars: [1.7], edge: 0.08});
  // the wall of letter boxes between the doors and the stair
  slab(b, L.f, 2.95, 0.3, 1.8, 1.7, 0.12, 'copper');
  for (let k = 1; k < 5; k++) ledgeStrip(b, L.f, 2.95, 0.3 + k * 0.34, 1.7, 0.04, 0.05, 'frame', 0.12);
  for (const t of [15.2, 20.2]) {
    const q = at(S, t, -0.85), g = new T.CylinderGeometry(0.52, 0.36, SOFFIT, 14, 1, true);
    g.translate(q[0], SOFFIT / 2, q[1]); b.add(g, 'stone');
  }
  return {a, e};
}

/** A concrete balcony with a grey mesh balustrade: panel, handrail and bars. */
function meshBalcony(b: BuildingTools, F: FR, t0: number, w: number, d: number, y: number, o0 = 0) {
  balcony(b, F, t0, w, d, y, {o0, slabT: 0.22, slab: 'stone', parapet: 'bronze', railH: 0.95});
  const f1 = o0 + d;
  const q: {pts: [number, number, number][]}[] = [];
  for (let t = t0 + 0.12; t < t0 + w; t += 0.3) q.push({pts: [[t - 0.025, y, f1 + 0.04], [t + 0.025, y, f1 + 0.04], [t + 0.025, y + 0.98, f1 + 0.04], [t - 0.025, y + 0.98, f1 + 0.04]]});
  for (let o = Math.max(o0, 0) + 0.2; o < f1; o += 0.3) {
    q.push({pts: [[t0 - 0.04, y, o - 0.025], [t0 - 0.04, y, o + 0.025], [t0 - 0.04, y + 0.98, o + 0.025], [t0 - 0.04, y + 0.98, o - 0.025]]});
    q.push({pts: [[t0 + w + 0.04, y, o + 0.025], [t0 + w + 0.04, y, o - 0.025], [t0 + w + 0.04, y + 0.98, o - 0.025], [t0 + w + 0.04, y + 0.98, o + 0.025]]});
  }
  addPolys(b, F.f, q, 'copper');
  slab(b, F.f, t0 + w / 2, y + 0.93, w + 0.12, 0.08, 0.12, 'copper', f1 - 0.05);
}

function northSide(b: BuildingTools, e: P2) {
  const A = fr(N1, N2), s = Math.hypot(e[0] - N1[0], e[1] - N1[1]);
  const F = face(A, SOFFIT, TOP, 'ochre');
  wall(b, sub(A, s, A.len - s), 0, SOFFIT, 'ochre');
  band(b, F, 0, s, SOFFIT, BASE - 0.1, 0.06, 'stone');
  for (const f of ALL) {
    const y = floorY(f);
    opening(b, F, f === 0 || f === 9 ? 3.8 : 2.75, y + 0.95, 1.0, 1.35, {edge: 0.08, colsAt: [0.36]});
    opening(b, F, 6.8, y + 0.12, 2.9, 2.2, {edge: 0.08, cols: 3});
    if (f) band(b, F, 0, 4.7, y - 0.02, y + 0.02, 0.06, 'copper', [false, false]);
    meshBalcony(b, A, 4.9, 3.8, 1.5, y + 0.1);
  }
  // behind the wing: plain to the wing roof, then the recess with the glazed stair and the second stack of balconies
  const B = fr(N2, N3), r = 8.3, d = 1.6;
  wall(b, B, 0, WING, 'ochre');
  const i0 = at(B, 0, -d), i1 = at(B, r, -d), r1 = at(B, r);
  capUp(b, [N2, r1, i1, i0], WING, 'slate'); capDown(b, [N2, r1, i1, i0], TOP - 0.45, 'stone');
  wall(b, fr(N2, i0), WING, TOP, 'ochre');
  const back = face(fr(i0, i1), WING, TOP - 0.45, 'ochre'), side = face(fr(i1, r1), WING, TOP - 0.45, 'copper');
  band(b, B, 0, r, TOP - 0.45, TOP, 0.05, 'copper');
  for (let f = 5; f < FLOORS; f++) {
    const y = Math.max(floorY(f), WING), top = Math.min(floorY(f) + STOREY, TOP - 0.45);
    opening(b, back, 1.75, y + 0.2, 3.1, top - y - 0.35, {edge: 0.07, cols: 3, bars: [0.95], frame: 'copper'});
    if (f < 5 || f > 9) { opening(b, back, 6.5, floorY(f) + 0.95, 1.6, 1.4, {edge: 0.08, cols: 2}); continue; }
    if (floorY(f) > WING) opening(b, back, 6.5, floorY(f) + 0.15, 2.6, 2.2, {edge: 0.08, cols: 2});
    if (floorY(f) > WING) meshBalcony(b, B, 5.0, 3.1, d + 1.35, floorY(f) + 0.1, -d);
    if (floorY(f) > WING) opening(b, side, 0.8, floorY(f) + 0.95, 0.8, 1.3, {edge: 0.07});
  }
  slab(b, back.f, 4.2, WING, 0.34, TOP - 0.45 - WING, 0.34, 'ochre');
  const Z = sub(B, r, B.len - r);
  wall(b, Z, WING, TOP, 'bronze');
  for (const t of [0.04, Z.len / 3, 2 * Z.len / 3, Z.len - 0.05]) band(b, Z, t - 0.04, t + 0.04, WING, TOP - 0.3, 0.05, 'copper');
  for (let f = 5; f < FLOORS; f++) band(b, Z, 0, Z.len, floorY(f) - 0.03, floorY(f) + 0.03, 0.04, 'copper');
  // the thin dark roof edge that oversails the whole north side
  for (const X of [A, B]) band(b, X, 0, X.len, TOP - 0.02, TOP + 0.16, 0.55, 'frame');
}

/** South and west: panels with windows and a stack of balconies (not visible from a street). */
function backs(b: BuildingTools, a: P2) {
  const Wf = face(fr(N3, W), 0, TOP, 'ochre'), S = fr(W, S1), sl = Math.hypot(a[0] - W[0], a[1] - W[1]);
  const Sf = face(S, SOFFIT, TOP, 'ochre');
  const low = face(sub(S, 0, sl), 0, SOFFIT, 'ochre');
  for (let k = 0; k < 4; k++) opening(b, low, 2.5 + 4.6 * k, 0.9, 2, 1.6, {cols: 2});
  for (const f of ALL) {
    const y = floorY(f);
    if (f > 0) {
      opening(b, Wf, 3, y + 0.12, 2.6, 2.2, {edge: 0.08, cols: 2}); meshBalcony(b, Wf, 1.2, 3.6, 1.4, y + 0.1);
      for (const t of [7.4, 11.4, 15.4, 19.4]) opening(b, Wf, t, y + 0.95, 1.9, 1.5, {edge: 0.08, cols: 2});
    }
    for (const t of [2.4, 6.4, 14.4, 18.2]) opening(b, Sf, t, y + 0.95, 1.9, 1.5, {edge: 0.08, cols: 2});
    opening(b, Sf, 10.4, y + 0.95, 1.0, 1.35, {edge: 0.08});
    for (const X of [Wf, Sf]) if (f) band(b, X, 0, X.len, y - 0.02, y + 0.02, 0.06, 'copper', [false, false]);
  }
  // the low strip along the west side (3DBAG 3.7 m)
  prism(b, [N3, [-10.76, 1.754], [-4.487, 22.664], W], 0, 3.65, 'ochre', 'slate', [3]);
}

function roofs(b: BuildingTools, S: FR) {
  capUp(b, [S1, N1, N2, N3, W], TOP, 'slate');
  // the lift house and the raked roof light over the stair
  prism(b, [[-2.1, 3.2], [-1.9, 4.7], [-1.7, 4.7], [1, 3.8], [0.5, 2.4]].reverse() as P2[], TOP, 38.8, 'copper', 'slate');
  const ring: P2[] = [[4.2, 0.3], [1.9, -1.3], [-2.5, 0.2], [-2.1, 3.2], [2.1, 1.9]], h = [38.1, 39.1, 41.3, 41.4, 39.1];
  ring.forEach((p, i) => {
    const j = (i + 1) % ring.length, F = fr(p, ring[j]), glass = i < 2;
    addPolys(b, F.f, [{pts: [[0, TOP, 0], [F.len, TOP, 0], [F.len, h[j], 0], [0, h[i], 0]]}], glass ? 'glass' : 'copper');
    if (!glass) return;
    band(b, F, 0, F.len, TOP, TOP + 0.9, 0.09, 'copper');
    const at2 = (t: number) => h[i] + (h[j] - h[i]) * t / F.len, n = i ? 4 : 2, w = F.len / n;
    for (let k = 0; k < n; k++) {
      const t0 = w * k, y = at2(t0 + w / 2) - 0.4;
      band(b, F, t0, t0 + 0.12, TOP, Math.min(at2(t0), at2(t0 + 0.12)), 0.08, 'copper');
      band(b, F, t0, t0 + w, y - 0.1, y, 0.07, 'copper');
    }
  });
  const v = ring.map((p, i) => [p[0], h[i], p[1]]);
  const up: number[] = [];
  for (let i = 1; i + 1 < v.length; i++) up.push(...v[0], ...v[i + 1], ...v[i], ...v[0], ...v[i], ...v[i + 1]);
  b.add(geom(up), 'frame');
  // the aerial mast behind the street front
  const m = at(S, 16.5, -2);
  strut(b, [m[0], TOP - 0.1, m[1]], [m[0], TOP + 3.6, m[1]], 0.07, 'copper', 6);
  for (const [dx, y] of [[-0.35, 1.9], [0.35, 2.4]]) {
    strut(b, [m[0], TOP + y, m[1]], [m[0] + dx * S.f.tangent[0], TOP + y, m[1] + dx * S.f.tangent[1]], 0.04, 'copper', 5);
    strut(b, [m[0] + dx * S.f.tangent[0], TOP + y - 0.6, m[1] + dx * S.f.tangent[1]], [m[0] + dx * S.f.tangent[0], TOP + y + 0.7, m[1] + dx * S.f.tangent[1]], 0.09, 'copper', 6);
  }
}

/** The five-storey wing: concrete head on the Weesperstraat, brick front on the Nieuwe Kerkstraat. */
function wing(b: BuildingTools) {
  const R: P2[] = [[3.84, -8.49], [2.04, -14], [-13.56, -9.32], [-12.19, -5], [-9.67, -5.77], [-9.32, -4.54], [-4.56, -5.92], [-3.53, -2.37], N2, [-0.196, -7.28]];
  const lift = 2.85, base = 3.3, fy = (f: number) => base + lift * f;
  capUp(b, R, WING, 'slate');
  // the concrete head: two white windows a storey, the top right one closed with a white panel
  const H = face(fr(R[0], R[1]), 0, WING, 'concrete'), cols = [1.75, 3.95];
  for (let f = 0; f < 4; f++) cols.forEach((t, k) => {
    if (f === 3 && k === 1) slab(b, H.f, t, fy(f) + 0.35, 1.8, 2.2, 0.06, 'pink');
    else { opening(b, H, t, fy(f) + 0.35, 1.8, 2.2, {edge: 0.1, frame: 'white', colsAt: [0.9], bars: [0.62], bar: 0.09}); curtain(b, H, t, fy(f) + 1, 1.8, 1.5, 0.2, f + k * 2 + 1); }
  });
  for (let f = 0; f <= 4; f++) band(b, H, 0, H.len, fy(f) - 0.13, fy(f) + 0.13, 0.12, 'stone');
  for (const [t0, t1] of [[0, 0.72], [2.74, 2.96], [4.98, H.len]]) band(b, H, t0, t1, t0 ? base : 0, WING - 0.3, 0.15, 'stone');
  band(b, H, 4.98, H.len, 0, base, 0.15, 'stone');
  band(b, H, 0, H.len, WING - 0.34, WING + 0.05, 0.18, 'stone');
  for (const t of cols) opening(b, H, t, 0.35, 1.95, 2.65, {edge: 0.1, frame: 'white', depth: 0.25});
  strokeLetters(new Front(b, R[0], R[1]), 'NOBO', 1.75, 2.35, -0.17, 0.3, 'pink', 1.4);

  const N = fr(R[1], R[2]), low = 3.15, B = face(N, low, WING, 'brick');
  const french = (t: number, f: number) => {
    opening(b, B, t, fy(f) + 0.32, 1.8, 2.13, {edge: 0.09, colsAt: [0.95]});
    slab(b, B.f, t, fy(f) + 0.3, 1.95, 0.8, 0.05, 'bronze', 0.1);
    for (const y of [0.28, 1.08]) slab(b, B.f, t, fy(f) + y, 2.02, 0.07, 0.17, 'copper');
  };
  for (let f = 0; f < 4; f++) {
    if (f < 3) french(2.4, f); else opening(b, B, 2.4, fy(f) + 1.1, 1.8, 1.35, {edge: 0.09, cols: 2, sill: 'frame'});
    for (const t of [5.6, 9.5, 12.25, 15.05]) opening(b, B, t, fy(f) + 1.1, 1.95, 1.35, {edge: 0.09, colsAt: [t > 9 ? 0.8 : 1.05], sill: 'frame'});
  }
  band(b, B, 0, N.len, WING - 0.14, WING + 0.05, 0.05, 'frame');
  // the set-back ground floor
  const G = face(sub(N, 0, N.len, -0.3), 0, low, 'frame');
  addPolys(b, N.f, [{pts: [[0, low, -0.3], [N.len, low, -0.3], [N.len, low, 0], [0, low, 0]]}], 'stone');
  for (const t of [1.12, 3.45]) {
    opening(b, G, t, 0.5, 1.7, 1.7, {edge: 0.06, cols: 2, depth: 0.15});
    slab(b, G.f, t, 2.3, 1.75, 0.72, 0.06, 'pink');
  }
  strokeLetters(new Front(b, at(N, 0, -0.3), at(N, N.len, -0.3)), 'NOBO', 1.12, 2.7, 0.09, 0.32, 'green', 1.45);
  opening(b, G, 5.05, 0.06, 1.0, 2.15, {edge: 0.09, depth: 0.15}); opening(b, G, 5.05, 2.3, 1.0, 0.7, {edge: 0.06, depth: 0.15});
  opening(b, G, 6.35, 0.1, 1.4, 2.9, {edge: 0.08, depth: 0.15, bars: [0.8, 2.15]});
  for (const t of [2.29, 7.35, 11.6]) { const q = at(N, t, -0.16); strut(b, [q[0], 0, q[1]], [q[0], low, q[1]], 0.17, 'stone', 10); }
  for (const [t, w] of [[8.5, 1.7], [10.35, 1.8], [12.9, 2], [15.1, 1.9]]) for (let k = 0; k < 5; k++) slab(b, G.f, t, 2.2 + k * 0.18, w, 0.07, 0.06, 'copper');
  slab(b, N.f, 11.75, 0, 9, 2.05, 0.32, 'greyBrick', -0.27); slab(b, N.f, 11.75, 2.05, 9.08, 0.06, 0.4, 'copper', -0.3);
  slab(b, N.f, 13.9, 0.05, 0.9, 1.9, 0.06, 'frame', 0.05);
  wall(b, {f: {origin: at(N, 0, 0), tangent: [-N.f.n[0], -N.f.n[1]], n: [-N.f.tangent[0], -N.f.tangent[1]]}, len: 0.3}, 0, low, 'stone');
  slab(b, N.f, 0.12, 0, 0.24, low, 0.33, 'stone', -0.3);
  for (let i = 2; i < R.length; i++) {
    if (i === 7) continue; // against the slab
    const X = face(fr(R[i], R[(i + 1) % R.length]), 0, WING, i > 7 ? 'ochre' : 'brick');
    if (i === 5) for (let f = 0; f < 4; f++) opening(b, X, X.len / 2, fy(f) + 0.95, 2, 1.5, {edge: 0.08, cols: 2});
  }
  // the gate across the gap beside the porch
  const g = fr(at(fr(N1, N2), 4.5), R[0]);
  for (const y of [0.12, 2.45]) slab(b, g.f, g.len / 2, y, g.len, 0.07, 0.07, 'copper');
  for (let t = 0.05; t < g.len; t += 0.17) slab(b, g.f, t, 0, 0.05, 2.62, 0.05, 'copper');
}

export function buildWeesperstraat284(_w: number, _d: number, b: BuildingTools) {
  resetFaces();
  const S = streetFront(b), {a, e} = ground(b, S);
  northSide(b, e);
  backs(b, a);
  roofs(b, S);
  wing(b);
  flushFaces(b);
}
