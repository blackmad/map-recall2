/**
 * The block of flats at Zeeburgerdijk 290 (pand 0363100012061476, BAG 2002): eleven storeys of red-brown brick with a shallow kink in the
 * middle, four stacks of white-panelled conservatories on round columns towards the dyke, a concrete stair tower on the water side.
 * The plan is a mirror image about the kink, so every wall is described once and drawn for both halves.
 *
 * Plan and roof heights: BAG and 3DBAG. Window rows laid flat with front-photo.ts on city panoramas (CC BY 4.0):
 * TMX7316010203-001693_pano_0000_001631 (south), TMX7316010203-002778_pano_0001_000955 (east), TMX7316010203-001984_pano_0000_000031 and
 * _000033 (water side); overviews recording_2025-09-26_13-32-36_00159 and _00167, recording_2024-10-16_11-00-38_02083.
 */
import type {BuildingTools} from './cultural-builders';
import {face, flushFaces, opening, planFrame, resetFaces, slab, type Col, type Face, type P2} from './modern-front-kit';
import {solid} from './timber-front-kit';

const TOP = 31.3, LOW = 28.5, PITCH = 2.845;
/** x east of the kink, z south of the survey's zero line. */
type XZ = [number, number];

export function buildZeeburgerdijkToren(b: BuildingTools) {
  // u = east of the kink, v = north of the survey's zero line
  const G = planFrame([0.566, -10.71], [1, 0], [0, -1]), P = ([x, z]: XZ): P2 => [x, -z], M = ([x, z]: XZ): XZ => [-x, z];
  resetFaces();
  /** Wall from p to q (east half, outside on the viewer's side when p is on the left) and its mirror image. */
  const both = (p: XZ, q: XZ, y0: number, y1: number, c: Col, cut?: (f: Face, at: (t: number) => number, east: boolean) => void) => {
    const e = face(G.fr(P(p), P(q)), y0, y1, c), w = face(G.fr(P(M(q)), P(M(p))), y0, y1, c);
    cut?.(e, t => t, true); cut?.(w, t => w.len - t, false);
  };
  const rows = (n: number, y: number) => Array.from({length: n}, (_, i) => y + i * PITCH);
  const win = (f: Face, t: number, y: number, w: number, h: number, blue = false, bars: number[] = []) => opening(b, f, t, y, w, h, {depth: 0.13, frame: blue ? 'blue' : 'frame', edge: blue ? 0.09 : 0.11, bar: 0.08, bars, sill: 'stone'});

  // main body towards the dyke, from the kink eastwards
  both([0, 16.4], [3.2, 16.8], 0, TOP, 'brick', (f, at) => rows(10, 2.2).forEach(y => { win(f, at(0.85), y, 0.95, 1.5, true); win(f, at(2.2), y, 0.95, 1.5, true); }));
  both([3.2, 16.8], [3.2, 15.4], 0, TOP, 'brick');
  const door = (f: Face, t: number, w: number) => opening(b, f, t, 1.96, w, 2.1, {depth: 0.13, frame: 'frame', edge: 0.08, cols: 3});
  both([3.2, 15.4], [5.95, 15.4], 0, TOP, 'brick', (f, at) => door(f, at(1.375), 2.3));
  both([5.95, 15.4], [5.95, 16.8], 0, TOP, 'brick');
  both([5.95, 16.8], [12.9, 17.66], 0, TOP, 'brick', (f, at) => rows(10, 2.2).forEach(y => { win(f, at(1.35), y, 1.5, 1.4, false, [0.42]); win(f, at(3.45), y, 0.95, 1.5, true); win(f, at(5.6), y, 1.5, 1.4, false, [0.42]); }));
  both([12.9, 17.66], [12.9, 15.7], 0, TOP, 'brick');
  both([12.9, 15.7], [12.9, 9.85], LOW, TOP, 'brick');
  // lower wing behind and beside the outer conservatories
  both([12.9, 15.7], [16.1, 15.45], 0, LOW, 'brick', (f, at) => door(f, at(1.6), 2.5));
  both([16.1, 15.45], [18.55, 15.2], 0, LOW, 'brick', (f, at) => rows(9, 2.2).forEach(y => win(f, at(1.45), y, 1.3, 1.4, false, [0.42])));
  both([18.55, 15.2], [18.05, 9.85], 0, LOW, 'brick', (f, at) => rows(9, 2.2).forEach(y => win(f, at(2.7), y, 1.3, 1.4, false, [0.42])));
  both([12.9, 9.85], [18.05, 9.85], LOW, TOP, 'brick'); // the main body's south wall over the wing's roof
  both([18.05, 9.85], [19, 9.9], 0, TOP, 'brick');
  // ends of the main body
  both([19, 9.9], [19.65, 3.85], 0, TOP, 'brick', (f, at, east) => {
    if (!east) for (const s of [2.1, 3.4]) win(f, at(s), 1.55, 0.95, 1.5, true);
    rows(8, 4.4).forEach(y => { win(f, at(2.1), y, 0.95, 1.5, true); win(f, at(3.4), y, 0.95, 1.5, true); });
    for (const [t, w] of [[1.1, 0.9], [2.45, 1.2], [3.9, 0.9]]) win(f, at(t), 4.4 + 8 * PITCH, w, 1.5, true);
    opening(b, f, at(2.9), 29.75, 3.8, 0.95, {depth: 0.5, frame: 'brick', back: 'dark', edge: 0.05});
  });
  // water side
  both([19.65, 3.85], [3.6, 1.75], 0, TOP, 'brick', (f, at) => rows(10, 0.95).forEach(y => {
    const t = (s: number) => at(f.len - s);
    win(f, t(1.9), y, 1.15, 1.2); win(f, t(5.7), y - 0.15, 0.9, 1.45, true); win(f, t(6.85), y - 0.15, 0.9, 1.45, true);
    win(f, t(9.3), y + 0.35, 0.5, 0.55); win(f, t(11.4), y - 0.15, 0.9, 1.45, true); win(f, t(14.9), y, 1.15, 1.2);
  }));
  both([3.6, 1.75], [0, 1.75], 0, TOP, 'brick');
  flushFaces(b);
  const main = [[0, 16.4], [3.2, 16.8], [3.2, 15.4], [5.95, 15.4], [5.95, 16.8], [12.9, 17.66], [12.9, 9.85], [18.05, 9.85], [19, 9.9], [19.65, 3.85], [3.6, 1.75]] as XZ[];
  const closed = [...main.slice(1).map(P), [0, -1.75] as P2, ...main.slice(1).map(p => P(M(p))).reverse(), P(main[0])];
  G.capUp(b, closed, TOP, 'slate');
  for (const s of [1, -1]) {
    const w: XZ[] = [[12.9, 15.7], [16.1, 15.45], [18.55, 15.2], [18.05, 9.85], [12.9, 9.85]], q = w.map(([x, z]) => P([s * x, z])), r = s > 0 ? q : q.reverse();
    G.capUp(b, r, LOW, 'slate');
    // thin roof standing out over the wing's corner
    const o: XZ[] = [[16.2, 16.1], [19.3, 15.85], [18.7, 9.95], [16.2, 9.95]], oq = o.map(([x, z]) => P([s * x, z])), or = s > 0 ? oq : oq.reverse();
    G.capDown(b, or, LOW + 0.03, 'concrete'); G.prism(b, or, LOW + 0.03, LOW + 0.33, 'concrete', 'slate');
  }
  // roof edge
  closed.forEach((p, i) => { const f = G.fr(p, closed[(i + 1) % closed.length]); if (f.len > 0.5) slab(b, f.f, f.len / 2, TOP - 0.12, f.len, 0.2, 0.12, 'stone', -0.05); });

  // conservatory stacks on round columns
  const stack = (x0: number, x1: number, back: number, front: number, outer: boolean) => {
    for (const s of [1, -1]) {
      const pts: XZ[] = [[x0, front], [x1, front], [x1, back], [x0, back]], r0 = pts.map(([x, z]) => P([s * x, z])), r = s > 0 ? r0 : [r0[1], r0[0], r0[3], r0[2]], y0 = 4.1, y1 = outer ? 30.9 : 31.9;
      resetFaces();
      const [S, E, , W] = r.map((p, i) => face(G.fr(p, r[(i + 1) % 4]), y0, y1, 'white'));
      const side = s > 0 ? E : W;
      rows(9, 5.35).forEach(y => {
        opening(b, S, S.len / 2, y, 2.2, 1.7, {depth: 0.12, frame: 'concrete', edge: 0.06, bar: 0.06, cols: 4});
        if (outer) opening(b, side, side.len / 2, y - 0.05, side.len - 0.3, 1.8, {depth: 0.12, frame: 'concrete', edge: 0.06, bar: 0.06, cols: 3});
      });
      flushFaces(b);
      if (outer) rows(10, 4.2).forEach((y, i) => slab(b, side.f, side.len / 2, y, side.len - 0.12, i === 9 ? 0.9 : 0.98, 0.06, 'green'));
      G.capUp(b, r, y1, 'slate'); G.capDown(b, r, y0, 'white');
      for (const x of [x0 + 0.35, x1 - 0.35]) column(b, G.A(s * x, -(front - 0.35)), 1.85, y0);
    }
  };
  stack(3.12, 6.02, 15.6, 17.75, false);
  stack(12.98, 16.12, 15.78, 18.35, true);

  // raised terrace on a dark brick wall along the dyke side
  const T: P2[] = [[-17.4, -20.4], [18.6, -20.4], [18.6, -15.3], [-17.4, -15.3]];
  G.prism(b, T, 0, 1.88, 'greyBrick', 'concrete');
  const tf = G.fr(T[0], T[1]);
  slab(b, tf.f, tf.len / 2, 2.35, tf.len, 0.05, 0.05, 'concrete', -0.2);
  for (let t = 0.3; t < tf.len; t += 2.95) slab(b, tf.f, t, 1.86, 0.05, 0.5, 0.05, 'concrete', -0.2);

  // stair tower on the water side: a concrete strip beside a strip of glass, dark slots left and right
  resetFaces();
  const R: P2[] = [[-2.05, -2.4], [2, -2.4], [2, -0.1], [-2.05, -0.1]], st = R.map((p, i) => face(G.fr(p, R[(i + 1) % 4]), 0, 32.6, 'sandstone')), N = st[2];
  for (let i = 0; i < 11; i++) opening(b, N, 0.95, 0.4 + i * 2.9, 1.0, 2.7, {depth: 0.15, frame: 'concrete', edge: 0.06, bar: 0.06, bars: [1.35]});
  flushFaces(b);
  G.capUp(b, R, 32.6, 'slate');
  for (const t of [-2.75, 2.7]) { const f = G.fr([t + 0.55, -1.75], [t - 0.55, -1.75]); slab(b, f.f, 0.55, 0.1, 1.1, TOP - 0.4, 0.08, 'concrete'); }

  // entrance on the east end: porch roof on three round columns, glazed doors, the house number's sign
  const e = G.fr(P([19, 9.9]), P([19.65, 3.85]));
  slab(b, e.f, 3, 3.0, 6, 0.28, 1.6, 'stone');
  for (const t of [0.6, 2.7, 5.2]) column(b, [e.f.origin[0] + e.f.tangent[0] * t + e.f.n[0] * 1.3, e.f.origin[1] + e.f.tangent[1] * t + e.f.n[1] * 1.3], 0, 3.05);
  slab(b, e.f, 3.6, 0.05, 2.5, 2.5, 0.07, 'concrete');
  for (const t of [2.85, 3.6, 4.35]) slab(b, e.f, t, 0.2, 0.62, 2.2, 0.05, 'glass', 0.05);
}
/** Round white column, eight-sided. */
function column(b: BuildingTools, [x, z]: P2, y0: number, y1: number) {
  const r = 0.17, ring = Array.from({length: 8}, (_, i) => { const a = Math.PI * (i + 0.5) / 4; return [x + r * Math.cos(a), z + r * Math.sin(a)] as P2; });
  solid(b, ring.map(([p, q]) => [p, y0, q]), ring.map(([p, q]) => [p, y1, q]), 'stone');
}
