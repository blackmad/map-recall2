import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, rect, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';
import {basin, boxAt, lid, offsetRing, post, prismRing, ringArea, strip} from './pool-kit';
import source from './flevoparkbad-footprints.json';

/**
 * FLEVOPARKBAD, Zeeburgerdijk / Flevopark (outdoor bath of 1967; BAG main pand 0363100012186770 and twelve pavilions).
 *
 * What a cyclist sees are the low changing-room wings on the forecourt: white-painted brick, a turquoise band over it, a dark blue roof
 * edge, a field of small pyramid roofs, and an open entrance on white posts with FLEVOPARKBAD in big letters on its edge.
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0): recording_2025-09-26_14-09-48_00062 and TMX7315120208-000064_pano_0001_000213
 * (east wing with its three garage doors), TMX7316010203-001693_pano_0000_006655 and TMX7316010203-000746_pano_0001_003594 (entrance and
 * letters), recording_2025-09-26_14-09-48_01279 (west side, caretaker's house), _00121/_00122 and recording_2024-09-16_09-29-57_02090
 * (yellow-brick plant building). Positions were found by crossing sight lines of two panoramas on the BAG walls.
 *
 * Plan of the wings: BAG fragments ...109701, ...124231, ...186779, ...186783 share one direction; (u, v) runs from the entrance's east
 * jamb along the front (u) and into the site (v). The basins, decks and the diving board are read from OSM a148160422 and a148167872
 * (ODbL) and the PDOK luchtfoto 2025 (CC BY 4.0). Pool-side walls cannot be seen from any street and are left plain.
 */
type Pand = {id: string; nativeRing: number[][]};
type Src = {nativeRing: number[][]; pands: Pand[]; basins: {osm: string; ring: number[][]}[]};

const WHITE_TOP = 2.3, BAND = 2.96, EDGE = 3.2, PYR = 0.78, DEEP = 0.16;
const A = (u: number, v: number): P2 => [-55.5 + 0.9899 * u + 0.1418 * v, 13.3 - 0.1418 * u + 0.9899 * v];
const uv = (r: P2[]) => r.map(p => A(...p));

/** East wing (stores and garages) and west wing (changing rooms), and the one roof that also covers the entrance between them. */
const EAST: P2[] = [[0, 0], [31.7, 0], [31.7, 7.2], [3.6, 7.2], [3.6, 14], [0, 14]];
const WEST: P2[] = [[-28, 3.4], [-10.6, 3.4], [-10.6, 10.5], [-20.8, 10.5], [-20.8, 38.3], [-28, 38.3]];
const ROOF: P2[] = [[-28, 3.4], [-11.2, 3.4], [-11.2, 0], [31.7, 0], [31.7, 7.2], [3.6, 7.2], [3.6, 14], [0, 14], [0, 10.5], [-20.8, 10.5], [-20.8, 32.2], [-13.6, 32.2], [-13.6, 38.3], [-28, 38.3]];
/** Fields of pyramid roofs: u0, u1, v0, v1, count along u, count along v. */
const FIELDS = [[0, 31.7, 0, 7.2, 9, 2], [0, 3.6, 7.2, 14, 1, 2], [-11.2, 0, 0, 10.5, 3, 3], [-20.8, -11.2, 3.4, 10.5, 3, 2], [-28, -20.8, 3.4, 38.3, 2, 10], [-20.8, -13.6, 32.2, 38.3, 2, 2]];

export function buildFlevoparkbad(_w: number, _d: number, b: BuildingTools) {
  const src = source as unknown as Src, pand = (id: string) => src.pands.find(p => p.id.endsWith(id))!.nativeRing;

  /** Walls round a ring to height `y1`; `dress` draws a wall's fittings and returns its holes. */
  const walls = (ring: number[][], y1: number, c: Col, dress: (f: Front) => Hole[] = () => []) => {
    const r = (ringArea(ring) < 0 ? ring : [...ring].reverse()) as P2[];
    r.forEach((p, i) => { const q = r[(i + 1) % r.length]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.3) return; const f = new Front(b, p, q); f.wall(rect(0, f.len, 0, y1), dress(f), c, 0, DEEP); });
    lid(b, r, y1, c);
  };
  /** The front whose left end lies nearest a native point. */
  const from = (f: Front, p: P2) => Math.hypot(f.a[0] - p[0], f.a[1] - p[1]) < 0.4;
  /** A sectional garage door: white panels with dark joints. */
  const garage = (f: Front, h: Hole, joints: boolean) => {
    f.patch(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1, -DEEP, 'frame');
    for (let k = 1; k < 5; k++) { const y = h.y0 + (h.y1 - h.y0) * k / 5; f.box(h.t - h.w / 2, h.t + h.w / 2, y - 0.03, y + 0.03, -DEEP, -DEEP + 0.05, joints ? 'dark' : 'concrete'); }
    f.box(h.t - h.w / 2 - 0.12, h.t + h.w / 2 + 0.12, 0, 0.05, 0, 0.5, 'concrete');
  };
  const door = (f: Front, h: Hole, c: Col) => {
    f.patch(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1, -DEEP, c);
    f.face(rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1), [rect(h.t - h.w / 2 + 0.08, h.t + h.w / 2 - 0.08, h.y0 + 0.02, h.y1 - 0.08)], -DEEP + 0.06, 'frame');
    f.box(h.t + h.w / 2 - 0.24, h.t + h.w / 2 - 0.16, h.y0 + 0.95, h.y0 + 1.1, -DEEP, -DEEP + 0.07, 'dark');
  };
  const window = (f: Front, h: Hole, lights = 1) => { f.glaze(h, {lights, frame: 'frame', glass: 'glass', depth: DEEP, bar: 0.07}); f.box(h.t - h.w / 2 - 0.06, h.t + h.w / 2 + 0.06, h.y0 - 0.08, h.y0, 0, 0.08, 'concrete'); };
  const pipe = (f: Front, t: number, y1: number) => f.box(t - 0.06, t + 0.06, 0, y1, 0.06, 0.18, 'copper');

  // --- changing-room wings ------------------------------------------------------------------------------------------------------------------
  const eastEnd = A(31.7, 0);
  // seen from the forecourt the viewer's left is east: t runs from u = 31.7 down to 0
  walls(uv(EAST), BAND + 0.1, 'stone', f => {
    if (!from(f, eastEnd)) return [];
    const at = (u: number) => 31.7 - u;
    const g: Hole[] = [[17.65, 20.75], [14.0, 17.2], [10.45, 13.6]].map(([p, q]) => ({t: at((p + q) / 2), w: q - p, y0: 0.05, y1: 2.12}));
    g.forEach((h, i) => garage(f, h, i !== 1));
    for (const u of [3.4, 10.2, 17.4, 24.7, 31.4]) pipe(f, at(u), BAND);
    for (const u of [12.1, 19.2, 27.6]) f.box(at(u) - 0.2, at(u) + 0.2, 2.62, 2.78, 0.05, 0.28, 'concrete');
    return g;
  });
  walls(uv(WEST), BAND + 0.1, 'stone', f => {
    // the west side: t runs with v from the forecourt corner
    if (from(f, A(-28, 3.4))) {
      const at = (v: number) => v - 3.4;
      const small: Hole = {t: at(7.9), w: 0.45, y0: 1.45, y1: 2.2}, tall: Hole = {t: at(13.75), w: 0.85, y0: 0.95, y1: 2.2}, red: Hole = {t: at(14.85), w: 0.95, y0: 0.05, y1: 2.24};
      const g: Hole[] = [[15.6, 18.3], [19.1, 21.6], [22.7, 25.0]].map(([p, q]) => ({t: at((p + q) / 2), w: q - p, y0: 0.05, y1: 2.15}));
      window(f, small); window(f, tall); door(f, red, 'red'); g.forEach(h => garage(f, h, true));
      for (const v of [12.0, 18.7, 25.6, 32.5]) pipe(f, at(v), BAND);
      f.box(at(33.6), at(34.6), 1.55, 1.9, 0, 0.06, 'bronze');
      return [small, tall, red, ...g];
    }
    // set back beside the entrance
    if (from(f, A(-10.6, 3.4))) for (const u of [-13.9, -21, -27.7]) pipe(f, -10.6 - u, BAND);
    return [];
  });
  // a dark joint, the turquoise band, then the dark blue roof edge that runs on over the entrance
  for (const r of [EAST, WEST]) { prismRing(b, offsetRing(uv(r), 0.05), WHITE_TOP - 0.02, 2.4, 'dark'); prismRing(b, offsetRing(uv(r), 0.09), 2.38, BAND + 0.02, 'copper'); }
  prismRing(b, offsetRing(uv(ROOF), 0.3), BAND, EDGE, 'bronze');
  prismRing(b, offsetRing(uv(ROOF), 0.2), EDGE - 0.05, EDGE + 0.09, 'slate', 'roof');
  for (const [u0, u1, v0, v1, n, m] of FIELDS) for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
    const du = (u1 - u0) / n, dv = (v1 - v0) / m; pyramid(b, u0 + (i + 0.5) * du, v0 + (k + 0.5) * dv, du - 0.08, dv - 0.08);
  }
  // the four flat-roofed cabins inside the west wing's angle
  for (const id of ['186769', '186768', '186772', '186771']) { const r = pand(id); walls(r, 2.9, 'stone'); prismRing(b, offsetRing(r, 0.12), 2.8, 3.04, 'copper'); prismRing(b, offsetRing(r, 0.04), 3.0, 3.13, 'slate', 'roof'); }

  // --- entrance -----------------------------------------------------------------------------------------------------------------------------
  // white boarding under the roof, posts along the edge and at the back
  prismRing(b, uv([[-11, 0.1], [-0.06, 0.1], [-0.06, 10.4], [-10.5, 10.4], [-10.5, 3.3], [-11, 3.3]]), BAND - 0.06, BAND + 0.01, 'stone');
  const edge = new Front(b, A(0, 0.35), A(-11, 0.35)), line = new Front(b, A(-0.06, 3.5), A(-10.5, 3.5));
  for (const u of [0.35, 3.4, 7.1, 10.8]) { edge.box(u - 0.07, u + 0.07, 0, BAND - 0.05, -0.14, 0, 'frame'); edge.box(u - 0.07, u + 0.07, 0, BAND - 0.05, -0.15, -0.14, 'frame'); edge.box(u - 0.16, u + 0.16, 0, 0.12, -0.24, 0.08, 'concrete'); }
  for (const [u, v] of [[-3.4, 10.1], [-7.1, 10.1], [-13.9, 32.5], [-13.9, 38], [-17.2, 38], [-17.2, 32.5]] as P2[]) post(b, A(u, v), 0, BAND, 0.08, 'frame');
  /** Upright bars between a foot rail and a head rail, both sides drawn. */
  const bars = (f: Front, t0: number, t1: number, y1: number, pitch = 0.17) => {
    const solid = (a: number, c: number, y0: number, h: number, w: number) => { f.box(a, c, y0, h, 0, w, 'stone'); f.quad([c, y0, 0], [a, y0, 0], [a, h, 0], [c, h, 0], 'stone'); };
    solid(t0, t1, 0.1, 0.17, 0.05); solid(t0, t1, y1 - 0.07, y1, 0.05); solid(t0, t1, 1.0, 1.06, 0.05);
    const n = Math.round((t1 - t0) / pitch);
    for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n, post = i === 0 || i === n; f.box(t - (post ? 0.05 : 0.02), t + (post ? 0.05 : 0.02), post ? 0 : 0.1, y1, 0, 0.05, 'stone'); }
  };
  bars(line, 0.1, 3.2, 2.45); bars(line, 3.3, 4.2, 2.45); bars(line, 6.2, 7.0, 2.45); bars(line, 7.2, 8.9, 2.45); bars(line, 9.0, 10.3, 2.45);
  // the lanes to the two turnstiles: low white screens from the posts to the gate line
  for (const u of [3.4, 5.25, 7.1]) {
    const f = new Front(b, A(-u, 0.6), A(-u, 3.35)); bars(f, 0.05, f.len - 0.05, u === 5.25 ? 1.5 : 2.2); f.box(0.1, f.len - 0.1, 0.16, 1.0, 0.01, 0.04, 'stone'); f.quad([f.len - 0.1, 0.16, 0.005], [0.1, 0.16, 0.005], [0.1, 1, 0.005], [f.len - 0.1, 1, 0.005], 'stone');
  }
  for (const u of [4.55, 5.85]) {
    post(b, A(-u, 3.5), 0, 2.45, 0.07, 'bronze');
    for (let k = 0; k < 6; k++) for (const s of [0, Math.PI / 2]) boxAt(b, A(-u, 3.5), 0.86, 0.05, 0.45 + k * 0.33, 0.05, s + 0.4, 'concrete');
  }
  // the blue and white boards on the posts
  for (const [u, y0, y1, c] of [[3.4, 1.35, 2.0, 'concrete'], [7.1, 1.35, 2.0, 'concrete'], [5.25, 1.65, 2.6, 'bronze']] as const) { edge.box(u - 0.3, u + 0.3, y0, y1, 0.001, 0.05, c); edge.quad([u + 0.3, y0, 0], [u - 0.3, y0, 0], [u - 0.3, y1, 0], [u + 0.3, y1, 0], c); }
  edge.box(5.2, 5.3, 0, 1.7, -0.06, 0, 'frame'); edge.box(5.2, 5.3, 0, 1.7, -0.07, -0.06, 'frame');
  // letters on a steel rack along the roof edge
  const sign = new Front(b, A(0, 0.1), A(-11, 0.1)), mid = 5.0, half = 3.55;
  strokeLetters(sign, 'FLEVOPARKBAD', mid, 3.88, 0.14, 1.14, 'stone', 2 * half, 0.052, 0.09);
  for (const y of [3.5, 4.2]) { sign.box(mid - half, mid + half, y - 0.035, y + 0.035, 0.001, 0.06, 'bronze'); sign.quad([mid + half, y - 0.035, 0], [mid - half, y - 0.035, 0], [mid - half, y + 0.035, 0], [mid + half, y + 0.035, 0], 'bronze'); }
  for (let i = 0; i < 6; i++) { const t = mid - half + 0.05 + i * (2 * half - 0.1) / 5; sign.box(t - 0.035, t + 0.035, EDGE - 0.02, 4.32, -0.07, 0.001, 'bronze'); sign.quad([t + 0.035, EDGE, -0.07], [t - 0.035, EDGE, -0.07], [t - 0.035, 4.32, -0.07], [t + 0.035, 4.32, -0.07], 'bronze'); }

  // --- yellow-brick buildings ---------------------------------------------------------------------------------------------------------------
  const flatRoof = (r: number[][], y: number, c: Col, out = 0.15, th = 0.3) => { prismRing(b, offsetRing(r, out), y - th, y, c); prismRing(b, offsetRing(r, out - 0.1), y - 0.05, y + 0.09, 'slate', 'roof'); };
  const plinth = (f: Front) => f.box(0, f.len, 0, 0.14, 0, 0.05, 'concrete');
  // plant building beside the park gate: painted doors in the west wall, brick piers and lamps on the park side, two flues
  const main = src.nativeRing.filter((_, i) => i !== 3), nwCorner = main[2] as P2;
  walls(main, 3.2, 'brick', f => {
    plinth(f);
    if (from(f, nwCorner)) { const d: Hole[] = [2.3, 3.95].map(t => ({t, w: 0.95, y0: 0.14, y1: 2.35})); d.forEach(h => door(f, h, 'bronze')); f.box(1.5, 4.8, 0, 0.13, 0.05, 1.1, 'concrete'); return d; }
    if (from(f, main[1] as P2)) { for (let t = 0.2; t < f.len; t += (f.len - 0.4) / 6) f.box(t - 0.16, t + 0.16, 0.14, 2.8, 0, 0.06, 'brick'); for (const t of [2.6, 9.2, 15.2]) f.box(t - 0.2, t + 0.2, 2.5, 2.66, 0, 0.25, 'concrete'); }
    return [];
  });
  flatRoof(main, 3.4, 'concrete');
  for (const p of [[-3.2, -2.5], [-8.1, -1.9]] as P2[]) { post(b, p, 3.3, 4.35, 0.16, 'dark'); post(b, p, 4.3, 4.45, 0.22, 'dark'); }
  // caretaker's house at the end of the bicycle parking: turquoise edge, two windows, a dark door in a white frame with a fanlight, a chimney
  const house = pand('113073').filter((_, i) => i !== 1 && i !== 2), hx = house[0] as P2;
  walls(house, 3.2, 'brick', f => {
    plinth(f);
    if (!from(f, hx)) return [];
    const w: Hole[] = [2.75, 3.85].map(t => ({t, w: 0.6, y0: 1.35, y1: 2.6})), d: Hole = {t: 6.0, w: 1.5, y0: 0.14, y1: 2.75};
    w.forEach(h => window(f, h)); f.glaze(d, {lights: 2, transoms: [2.25], frame: 'frame', depth: DEEP, bar: 0.09}); f.box(5.34, 5.95, 0.2, 2.2, -DEEP, -DEEP + 0.06, 'dark'); f.box(5.1, 6.9, 0, 0.13, 0.05, 1.0, 'concrete');
    return [...w, d];
  });
  flatRoof(house, 3.4, 'copper', 0.25);
  prismRing(b, [[-92, 44], [-91.1, 43.9], [-91, 44.6], [-91.9, 44.7]], 3.3, 4.3, 'brick'); prismRing(b, [[-92.08, 43.93], [-91.03, 43.82], [-90.92, 44.67], [-91.97, 44.78]], 4.3, 4.42, 'concrete');
  // the store beside the garages: brown brick under a pale roof edge; the kiosk and staff room by the water
  for (const [id, y, c] of [['186774', 3.2, 'concrete'], ['186782', 3.5, 'copper'], ['186773', 3.5, 'copper']] as const) { const r = pand(id); walls(r, y - 0.2, 'brick', f => { plinth(f); return []; }); flatRoof(r, y, c); }

  // --- the L-shaped bath and its deck -------------------------------------------------------------------------------------------------------
  const L = src.basins.find(x => x.osm === 'a148160422')!.ring;
  basin(b, L, {deck: 4.5});
  // eight lanes in the deep leg
  for (let x = 3; x <= 21; x += 3) strip(b, [x, 44], [x, 77], 0.25, 0.28, 'dark');
  // diving board at the deep leg's south end
  boxAt(b, [0.4, 82.4], 1.6, 1.6, 0, 1.0, 0, 'copper'); boxAt(b, [0.4, 78.6], 0.7, 7.4, 1.0, 0.18, 0, 'copper');
  // the canopy in the shallow leg, on four posts
  for (const p of [[-61, 89], [-54, 89], [-61, 96], [-54, 96]] as P2[]) post(b, p, 0, 2.4, 0.1, 'frame');
  cone(b, [-57.5, 92.5], 8.2, 8.2, 2.4, 1.0, 0, 'copper');
  // Peuterbad: a round toddler pool on its paved round, a fountain post in the middle
  const Pb = src.basins.find(x => x.osm === 'a148167872')!.ring;
  prismRing(b, offsetRing(Pb, 6.5), 0, 0.1, 'concrete'); basin(b, Pb, {});
  post(b, Pb.reduce((s, q) => [s[0] + q[0] / Pb.length, s[1] + q[1] / Pb.length], [0, 0]) as P2, 0, 1.4, 0.18, 'frame');
}

/** A closed low pyramid (w by d at y0, apex h higher) turned by `turn`, flat-shaded so each slope takes its own light. */
function cone(b: BuildingTools, c: P2, w: number, d: number, y0: number, h: number, turn: number, colour: Col) {
  const g = new T.ConeGeometry(Math.SQRT1_2, h, 4, 1, false).rotateY(Math.PI / 4).scale(w, 1, d).rotateY(turn).translate(c[0], y0 + h / 2, c[1]).toNonIndexed();
  g.computeVertexNormals(); b.add(g, colour);
}
const pyramid = (b: BuildingTools, u: number, v: number, du: number, dv: number) => cone(b, A(u, v), du, dv, EDGE + 0.02, PYR, Math.atan2(0.1418, 0.9899), 'slate');
