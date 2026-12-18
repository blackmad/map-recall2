import type {BuildingTools} from './cultural-builders';
import * as T from 'three';
import {put, slab} from './nearbar-kit';
import {face, flushFaces, opening, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {longBand, retailBay, type Win, type Zone} from './hand-block-kit';
import {cantedBayOn} from './canted-bay-kit';
import {build, runTop, type Row, type Style} from './harmoniehof-flats-builder';
import {type Run, type Shell} from './harmoniehof-builder';
import {courtOf, grounded, partyWall} from './epen-bertelman-builder';
import amstelSource from './peters-amstelveenseweg-footprints.json';
import eosSource from './peters-eosstraat-footprints.json';
import hesperSource from './peters-hesperiden-footprints.json';

/**
 * L. Peters' 1928 housing complex between the Amstelveenseweg, the Eosstraat, the Hestiastraat and the Laan der Hesperiden
 * (Stadionbuurt, Amsterdam-Zuid; ordekaart object 10203, 29 BAG panden in artifacts/blocks/candidates.json: 17 blocks of flats
 * round a court and 12 sheds in the court, which stay with the building tiles). Split per front on the whole complex's frame
 * (block-complex-prepare --complex --surface-pand --party=shell --foot-to-ground):
 *  - peters-amstelveenseweg: the Amstelveenseweg front with both corners (4 panden);
 *  - peters-eosstraat: the Eosstraat front and the Hestiastraat's north leg with the corner tower (5 panden);
 *  - peters-hesperiden: the Laan der Hesperiden front and the Hestiastraat's south leg (8 panden).
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/peters-amstelveenseweg-brief.md, positions
 * in metres from each crop's left end, heights over the pavement:
 *  - four storeys of purple-brown brick under a flat roof; on the Amstelveenseweg two brick storeys of cream two-light casements
 *    on a 3.9 m pitch over a shop storey under a grey concrete ledge, toothed brick pilaster strips between every second pair of
 *    bays, the third storey one continuous band of cream-framed windows (10.5-12.8 m), a black railing on its cap, and the
 *    attic's row of small square windows (14.6-15.2 m) between two brick masses that rise to 17.5 m at the ends (w01-89);
 *  - on the Laan der Hesperiden the third storey's glazed bands cantilever in three stretches with a zinc cap on concrete
 *    struts, the attic's small squares on the set-back wall behind (13.75-14.2 m), canted corner windows, and recessed
 *    portieken with open stairs under a tall cream stair light (w03-168);
 *  - on the Eosstraat groups of four narrow windows on three storeys, white grilled stair lights over two recessed portieken,
 *    the attic's squares at 13.2-13.9 m, a lower corner block on the Amstelveenseweg side over a café (w02-348);
 *  - on the Hestiastraat corner a brick tower to 18.4 m over a round-arched red gate (w21-257).
 * Not modelled: the concrete struts' bolts, the café awnings and signs, downpipes, the court sheds.
 */
const WIN = (o: Partial<OpenOpts>): OpenOpts => ({depth: 0.16, edge: 0.07, bar: 0.07, ...o});
const CASE = (h: number, cols = 2): OpenOpts => WIN({frame: 'frame', cols, bars: [0.72 * h], sill: 'greyBrick' as Col});

/** Generic storey rows (m) for fronts no crop was read for: ground, storeys 1-3 (w03-168). */
const ROWS: Row[] = [[1.5, 3.4], [4.6, 6.5], [7.6, 9.5], [10.8, 12.3]];

type Face = 'amstel' | 'eos' | 'hesper' | 'hestia' | 'other';
const bearing = (e: {n: number[]}) => (Math.atan2(e.n[0], -e.n[1]) * 180 / Math.PI + 360) % 360;
const near = (e: Run, x: number, z: number, tol = 1.5) => Math.hypot((e.a[0] + e.b[0]) / 2 - x, (e.a[1] + e.b[1]) / 2 - z) < tol;

/**
 * An explicit front: the run whose middle is (x, z), and its openings in crop metres (crop s = run s + `off`).
 * Kinds: W storey casement pair (storeys at `rows`), G ground window, S shop window with a white transom grid, P recessed
 * portiek with open stairs, D door, L tall stair light, Q attic squares from..to on a pitch, A attic window, B glazed band
 * from..to (lights `pane` wide), Y a two-storey canted bay over a portiek canopy (at s, `w` at the wall), Z a recessed portiek
 * bay from..to, `d` deep, its left corner canted `c` at 45 degrees and glazed (Z:from:to:c:d; it draws its own door and stair light).
 * SB and XB: S's and X's span as an open retail bay (live retail, 2D sweep 2026-12-18; S keeps its transom grid).
 */
type Layout = {x: number; z: number; off?: number; teeth?: boolean; rows: Row[]; ground: Row; band?: Row; attic?: Row; els: string;
  /** The glazed band cantilevers this far out of the wall as a box with canted ends (absent: the band is drawn in the wall). */
  cantilever?: number};

const LAYOUTS: Layout[] = [
  /** peters-amstelveenseweg run 0 (w01-89, recording_2025-07-29_13-17-11_00796, 39.5 px/m): south end at the left. */
  {x: 40.2, z: -21.9, rows: [[4.68, 6.58], [7.65, 9.54]], ground: [0.35, 2.6], band: [10.5, 12.35], attic: [14.6, 15.15],
    els: 'W:1.0:1.7 W:5.37 W:9.37 W:13.3 W:17.2 W:21.0 W:24.9 W:28.8 W:32.7 W:36.6 W:40.5 W:44.4 W:48.3 W:52.5 W:56.6 W:60.5 '
      + 'S:9.2:3.8 G:12.8:1.8 S:17.7:2.0 S:20.9:3.8 S:24.9:3.8 G:28.45:1.9 P:30.85:1.2 G:33.1:1.8 S:35.95:2.7 D:37.65:0.7 D:39.05:0.7 S:41.05:2.9 G:43.95:1.9 '
      + 'P:46.05:1.1 G:48.15:1.7 G:51.65:2.5 D:54.25:0.9 SB:58.0:3.6 SB:62.0:3.6 S:3.5:4.6 '
      + 'B:2.6:62.2 Q:6.8:58.0 A:15.2 A:17.3 A:29.9 A:32.0 A:44.6 A:46.7 C:15.1 C:22.9 C:30.8 C:38.6 C:46.5'},
  /** peters-amstelveenseweg run 5, the Amstelveenseweg south of the jog (w04-79, recording_2025-07-30_05-50-45_00141, 50 px/m,
   * south end at the left; run 5 from crop 5.0 m): three-light windows on three storeys over a black glazed shop front. */
  {x: 39.5, z: 17.95, off: 5.0, rows: [[5.3, 7.1], [8.3, 10.1], [11.2, 12.9]], ground: [1.5, 4.2], els: 'W:9.7:2.4 W:13.1:2.4 W:16.5:2.4 X:13.1:9.2 V:6.1:2.0'},
  /** peters-amstelveenseweg run 1, the Laan der Hesperiden corner (w06-168, recording_2025-07-30_05-50-45_00147, 50 px/m, west end
   * at the left): two window columns on three storeys and a tall stair light over black-glazed ground windows, the one-storey
   * black glass pavilion on the corner. */
  {x: 32.8, z: 32.0, rows: [[4.6, 6.6], [7.7, 9.6], [10.8, 12.8]], ground: [0.7, 2.6], els: 'W:3.25:1.7 W:6.35:1.9 X:3.25:1.8 X:6.35:1.9 L:1.0:1.0 D:9.55:0.9 XB:13.95:7.8:3.9'},
  /** peters-amstelveenseweg run 7, the Eosstraat's lower east block over the café (w02-348, recording_2025-07-30_05-50-45_00118,
   * 44.1 px/m, east end at the left). */
  {x: 25.65, z: -51.45, rows: [[4.4, 5.9], [7.0, 8.7], [9.7, 11.4]], ground: [0.4, 2.9],
    els: 'W:5.1:1.6 W:9.3:1.6 W:11.5:0.8 S:3.0:4.0 S:7.4:3.6 S:10.8:2.4'},
  /** the same run's west part, the main Eosstraat block (crop 12.7-27.4 m). 3DBAG cuts its wall to 13.5-13.8 m here (the photo's
   * eaves are at 15.3 m), under the photo's attic squares (13.2-13.9 m): they are not drawn on this stretch. */
  {x: 25.65, z: -51.45, teeth: true, rows: [[4.2, 5.9], [7.1, 8.8], [10.1, 11.8]], ground: [1.1, 2.9],
    els: 'W:14.2:0.86 W:15.5:0.86 W:16.8:0.86 W:18.1:0.86 W:21.7:0.86 W:23.0:0.86 W:24.3:0.86 W:25.6:0.86 P:19.85:1.4 L:19.85:1.0 G:22.45:1.5 G:25.65:1.7'},
  /** peters-eosstraat run 0, the Eosstraat west of the party line (crop 27.4-51.4 m). */
  {x: 0.55, z: -46.1, off: 27.4, teeth: true, rows: [[4.2, 5.9], [7.1, 8.8], [10.1, 11.8]], ground: [1.1, 2.9], attic: [13.2, 13.9],
    els: 'W:29.7:0.86 W:31.0:0.86 W:32.3:0.86 W:33.6:0.86 W:37.2:0.86 W:38.5:0.86 W:39.7:0.86 W:41.0:0.86 P:35.45:1.5 L:35.5:1.0 '
      + 'G:29.35:1.3 G:37.8:1.4 G:40.85:1.5 G:44.45:0.7 G:47.3:2.6 O:44.4:2.2 W:45.7:1.2 Q:28.2:39.9:1.3'},
  /** peters-hesperiden run 1 and run 0 (w03-168, recording_2025-07-30_05-50-45_00152, 50 px/m, west end at the left; run 0 from
   * crop 9.5 m). */
  ...[[-11.4, 42.25, 0], [6.05, 38.5, 9.5]].map(([x, z, off]): Layout => ({x, z, off, rows: [[4.64, 6.5], [7.66, 9.6]], ground: [1.6, 3.44], band: [10.9, 12.3], cantilever: 0.5,
    els: 'W:1.16 W:4.65:2.4 W:9.1:0.55 W:11.7 W:16.0 W:18.6:0.7 W:26.4 W:30.8 W:33.3:0.55 '
      + 'G:1.16:1.9 G:4.65:2.6 G:8.7:1.4 G:11.7:1.9 G:16.0:1.9 G:23.3:2.0 G:26.4:1.9 G:30.8:1.9 G:33.6:1.5 '
      + 'L:7.35:1.0 K:2.7:6.3 K:7.0:9.7 K:22.0:24.6 B:0.1:5.9 B:8.5:19.4 B:22.6:32.9 Y:23.3:2.5 Z:19.1:22.0:0.6:1.1'})),
  /** peters-eosstraat run 3, the corner tower on the Hestiastraat (w21-257, recording_2025-07-30_05-50-45_00097): one column of
   * windows over a round-arched red gate, to 18.4 m. */
  {x: -10.65, z: -41.35, rows: [[4.6, 6.3], [7.7, 9.4], [10.8, 12.5], [13.9, 15.3]], ground: [0.1, 3.0], els: 'W:2.3:1.0 R:2.3:2.0'},
  /** peters-eosstraat run 2, the Hestiastraat north of the tower's block (w12-258, recording_2025-07-30_05-50-45_00096): red storage
   * doors under a white concrete ledge, an open stair. */
  {x: -10.15, z: -34.65, rows: [[4.6, 6.4], [7.7, 9.5]], ground: [0.2, 2.7], els: 'R:1.4:1.8 R:3.7:1.8 P:6.2:1.2 W:1.4:1.6 W:3.7:1.6 W:6.6:1.6 E:0.1:8.1'},
  /** peters-hesperiden run 16, the Hestiastraat's south leg facing north (recording_2025-07-30_05-50-45_00308 and the 2024 alt): two
   * red doors, a white grilled stair light over the portiek. */
  {x: -16.4, z: 0.6, rows: [[4.6, 6.3], [7.7, 9.4]], ground: [1.1, 2.9], els: 'R:4.5:1.7 R:6.8:1.7 P:9.3:1.2 L:9.3:0.9 G:2.0:1.4 G:12.2:1.6 W:2.0:1.4 W:4.5:1.6 W:6.8:1.6 W:12.2:1.6'},
];

/** The openings of a run from its layout (s on the run: crop s - off). */
function layoutWins(L: Layout) {
  const wins: Win[] = [], chains: number[] = [], bands: [number, number][] = [], oriels: [number, number][] = [], canopies: [number, number][] = [];
  const ledges: [number, number][] = [], arches: [number, number][] = [], bays: [number, number][] = [], canopyBays: [number, number][] = [];
  const recesses: Recess[] = [];
  const off = L.off ?? 0;
  for (const tok of L.els.split(/\s+/).filter(Boolean)) {
    const [k, a, c, d, e] = tok.split(':'), s = Number(a) - off, w = c === undefined ? NaN : Number(c);
    if (k === 'Z') {
      // first in the list: the recess's opening wins over the windows it would touch
      const z = {s0: s, s1: Number(c) - off, c: Number(d), d: Number(e)};
      recesses.push(z);
      wins.unshift({s: (z.s0 + z.s1) / 2, w: z.s1 - z.s0, y: RECESS_Y, o: {depth: z.d, edge: 0, back: null, reveal: 'brick', cols: 1}, across: true});
      continue;
    }
    if (k === 'W') for (const y of L.rows) wins.push({s, w: Number.isNaN(w) ? 1.9 : w, y, o: CASE(y[1] - y[0])});
    else if (k === 'G') wins.push({s, w, y: [Math.max(L.ground[0], 0.9), L.ground[1]], o: CASE(L.ground[1] - Math.max(L.ground[0], 0.9), w > 2.2 ? 3 : 2)});
    else if (k === 'SB') {
      wins.push(retailBay(s, w, [L.ground[0], L.ground[1]]));
      wins.push({s, w, y: [L.ground[1] + 0.12, L.ground[1] + 0.55], o: WIN({frame: 'frame', cols: Math.max(2, Math.round(w / 0.35)), depth: 0.12})});
    } else if (k === 'XB') wins.push(retailBay(s, w, [L.ground[0], d ? Number(d) : L.ground[1]]));
    else if (k === 'S') {
      wins.push({s, w, y: [L.ground[0], L.ground[1]], o: WIN({frame: 'frame', cols: Math.max(1, Math.round(w / 1.3)), depth: 0.2})});
      wins.push({s, w, y: [L.ground[1] + 0.12, L.ground[1] + 0.55], o: WIN({frame: 'frame', cols: Math.max(2, Math.round(w / 0.35)), depth: 0.12})});
    } else if (k === 'P') wins.push({s, w, y: [0.15, 3.3], o: {depth: 0.9, edge: 0.05, frame: 'brick', back: 'dark', cols: 1}});
    else if (k === 'D') wins.push({s, w, y: [0.15, L.ground[1]], o: WIN({frame: 'frame', back: 'dark', cols: 1, depth: 0.2})});
    else if (k === 'A') wins.push({s, w: 0.8, y: [13.05, 14.05], o: WIN({frame: 'frame', cols: 1})});
    else if (k === 'Q' && L.attic) for (let t = s, p = d ? Number(d) : 1.06; t <= Number(c) - off + 1e-6; t += p) wins.push({s: t, w: p > 1.2 ? 0.6 : 0.36, y: L.attic, o: WIN({frame: 'frame', depth: 0.14, edge: 0.06})});
    else if (k === 'B' && L.band) {
      const s1 = Number(c) - off, n = Math.round((s1 - s) / 1.0), p = (s1 - s) / n;
      // a cantilevered band carries its lights on the box's facets (decorLayout), not in the wall behind it
      if (!L.cantilever) for (let j = 0; j < n; j++) wins.push({s: s + (j + 0.5) * p, w: p - 0.16, y: L.band, o: WIN({frame: 'frame', cols: 1, bars: [0.78 * (L.band[1] - L.band[0])], depth: 0.12, edge: 0.05})});
      bands.push([s, s1]);
    } else if (k === 'C') chains.push(s);
    else if (k === 'L') wins.push({s, w, y: [3.45, 6.3], o: WIN({frame: 'frame', cols: Math.max(1, Math.round(w / 0.33)), rows: 6, depth: 0.14, edge: 0.06})});
    else if (k === 'O') { wins.push({s, w, y: L.rows[0], o: CASE(L.rows[0][1] - L.rows[0][0], 3)}); oriels.push([s, w]); }
    else if (k === 'K') canopies.push([s, Number(c) - off]);
    else if (k === 'X') wins.push({s, w, y: [L.ground[0], d ? Number(d) : L.ground[1]], o: WIN({frame: 'dark', back: 'dark', cols: Math.max(1, Math.round(w / 1.2)), rows: w > 4 ? 2 : 1, depth: 0.18})});
    else if (k === 'V') bays.push([s, w]);
    else if (k === 'Y') canopyBays.push([s, w]);
    else if (k === 'E') ledges.push([s, Number(c) - off]);
    else if (k === 'R') { wins.push({s, w, y: [0.12, L.ground[1]], o: {depth: 0.22, edge: 0.08, frame: 'frame', back: 'red', cols: w > 1.2 ? 2 : 1, bar: 0.08}}); if (w >= 1.9) arches.push([s, w]); }
  }
  return {wins, chains, bands, oriels, canopies, ledges, arches, bays, canopyBays, recesses};
}

type Recess = {s0: number; s1: number; c: number; d: number};
/** The recess's height: from the portiek floor to just under the cantilevered band's body (band 10.9 m, body from 10.6 m). */
const RECESS_Y: Row = [0.15, 10.5];
/**
 * The recessed portiek bay of the Laan der Hesperiden (lane gap-fronts3-20261208; the 2025 pano of wall 168 at 9 m, sheet
 * gap-bays2-20261208/peters-hesperiden): the open stair and its tall stair light stand ~1.1 m back from the front; the front west
 * of them ends in a corner canted at 45 degrees, glazed on the front, the chamfer and the return on storeys one and two (the
 * ground storey's light on the chamfer). BAG and 3DBAG draw the front flat here. The front wall carries a `d`-deep opening from
 * s0 to s1 (layoutWins); this draws the corner's chamfer and return walls with their lights and the back wall with the portiek
 * and the stair light.
 */
function recessOn(b: BuildingTools, F: FR, z: Recess, L: Layout) {
  const {origin: O, tangent: t, n} = F.f, pt = (s: number, o: number): [number, number] => [O[0] + t[0] * s + n[0] * o, O[1] + t[1] * s + n[1] * o];
  const frame = (p: [number, number], q: [number, number]): FR => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]), u: [number, number] = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
    return {f: {origin: p, tangent: u, n: [-u[1], u[0]]}, len};
  };
  const [y0, y1] = RECESS_Y, a = z.s0 + z.c, lit = WIN({frame: 'frame', cols: 1, bars: [0.72 * (L.rows[0][1] - L.rows[0][0])], depth: 0.12, edge: 0.05});
  // the chamfer and the return, each a wall with its lights set in
  const cham = face(frame(pt(z.s0, 0), pt(a, -z.c)), y0, y1, 'brick'), ret = face(frame(pt(a, -z.c), pt(a, -z.d)), y0, y1, 'brick');
  for (const [y, yy] of L.rows.slice(0, 2)) {
    opening(b, cham, cham.len / 2, y, cham.len - 0.24, yy - y, lit);
    if (ret.len > 0.4) opening(b, ret, ret.len / 2, y, ret.len - 0.16, yy - y, lit);
  }
  opening(b, cham, cham.len / 2, Math.max(L.ground[0], 0.9), cham.len - 0.24, L.ground[1] - Math.max(L.ground[0], 0.9), lit);
  // the back wall: the open portiek (dark, onto the stair) and the tall grilled stair light over it
  const back = face(frame(pt(a, -z.d), pt(z.s1, -z.d)), y0, y1, 'brick'), m = back.len * 0.45;
  // (a dark panel on the back wall: cut as an opening, its back fails the openings gate's silhouette test on this inner wall)
  slab(b, back.f, m, 0.15, Math.min(1.3, back.len - 0.6), 3.15, 0.08, 'dark', 0);
  opening(b, back, m + 0.1, 3.45, 0.7, 6.3 - 3.45, WIN({frame: 'frame', cols: 2, rows: 6, depth: 0.14, edge: 0.06}));
  // fronts' extras run after the kit's flush: draw these walls now
  flushFaces(b);
}

const part = (src: unknown): Shell => ({...(src as Shell), groundsNAP: undefined});
const seams = (src: unknown): number[][][] => {
  const s = src as {complexRings?: number[][][]; nativeRings: number[][][]};
  const own = new Set(s.nativeRings.map(r => JSON.stringify(r)));
  return (s.complexRings ?? []).filter(r => !own.has(JSON.stringify(r)));
};

const layoutsOf = (e: Run) => LAYOUTS.filter(L => near(e, L.x, L.z, 2.5));

/** The attic squares on a set-back wall over a terrace (foot 12.5-13.2 m, 2.3-3 m tall): a row on a 0.9 m pitch. */
const riser = (w: {yb: number; yt: number; len: number}): Zone | null => (w.yb > 12.4 && w.yb < 13.3 && w.yt - w.yb > 2.2 && w.len > 2.0
  ? {bands: [[99, 'brick']], rows: [{y: [w.yb + 0.85, w.yb + 1.3], pitch: 0.95, w: 0.4, o: WIN({frame: 'frame', depth: 0.14, edge: 0.06})}]} : null);

const style = (tag: string, raw: unknown): Style => {
  const rings = (raw as {complexRings: number[][][]}).complexRings;
  return {
    tag, brick: 'brick', plinth: 'greyBrick', frame: 'frame', groundFrame: 'frame', trim: 'stone', roof: 'slate',
    pitch: 3.9, winW: 1.9, cols: 2, groundW: 1.9, rows: ROWS.map(([a, c]): Row => [a / 15, c / 15]), towers: [], winDepth: 0.16, winEdge: 0.07,
    facetMin: 1.3, straddle: true, copingTop: 0.07, door: {w: 1.2, cols: 1, back: 'dark', y: [0.2, 2.4]}, transom: 0.72, mullion: 0.07, sill: 'greyBrick',
    layout: (e: Run) => (layoutsOf(e).length ? {cols: [], doors: []} : null),
    variant: (e: Run) => {
      const top = runTop(e) ?? 15;
      return {rows: ROWS.filter(r => r[1] < top - 0.3).map(([a, c]): Row => [a / top, c / top])};
    },
    runWins: (e: Run) => layoutsOf(e).flatMap(L => layoutWins(L).wins),
    bandsFor: (e: Run) => {
      const L = layoutsOf(e).find(l => l.band);
      if (!L?.band || L.cantilever) return undefined;
      return [[0.1, 'greyBrick'], [L.band[0] - 0.05, 'brick'], [L.band[1] + 0.05, 'frame'], [99, 'brick']];
    },
    riserZone: w => riser(w), setbackAbove: 12.4,
    decor: (b, F, at) => {
      const e = {a: F.f.origin, n: F.f.n, b: [F.f.origin[0] + F.f.tangent[0] * F.len, F.f.origin[1] + F.f.tangent[1] * F.len], len: F.len} as Run;
      for (const L of layoutsOf(e)) decorLayout(b, F, L, at.top);
    },
    roofFor: () => 'slate', seam: seams(raw), isCourt: courtOf(rings), plainAt: partyWall(rings),
  };
};

/** Ledges, caps, railing and toothed pilaster strips of an explicit front. */
function decorLayout(b: BuildingTools, F: FR, L: Layout, top: number) {
  const {chains, bands, oriels, canopies, ledges, arches, bays, canopyBays, recesses} = layoutWins(L);
  const on = (s: number) => s > 0.05 && s < F.len - 0.05;
  for (const z of recesses) if (on(z.s0) && on(z.s1)) recessOn(b, F, z, L);
  // the grey concrete ledge over the shop storey (w01-89: 3.85-4.15 m, 0.3 m out)
  if (L.els.includes('S:')) longBand(b, F, 0.2, F.len - 0.2, 3.85, 4.15, 0.3, 'concrete');
  for (const [s0, s1] of bands) {
    if (!L.band) continue;
    const a = Math.max(0.1, s0 - 0.1), c = Math.min(F.len - 0.1, s1 + 0.1);
    if (c - a < 0.5) continue;
    if (L.cantilever) { cantileverBand(b, F, L.band, a, c, L.cantilever); continue; }
    // the band's ends: cream cheeks 0.55 m out (the cantilevered stretches of the Laan der Hesperiden)
    for (const t of [a, c]) if (on(t)) slab(b, F.f, t, L.band[0] - 0.22, 0.12, L.band[1] - L.band[0] + 0.5, 0.55, 'frame');
    // the band's sill ledge and its cap, the cap a deck under the railing
    longBand(b, F, a, c, L.band[0] - 0.22, L.band[0] - 0.05, 0.22, 'frame');
    longBand(b, F, a, c, Math.min(L.band[1] + 0.12, top - 0.3), Math.min(L.band[1] + 0.3, top - 0.12), 0.55, 'frame');
    if (top > L.band[1] + 1.5) {
      // the black railing on the cap's edge: top rail, bottom rail, a bar every 0.5 m
      const y0 = L.band[1] + 0.3, y1 = y0 + 0.85;
      longBand(b, F, a + 0.1, c - 0.1, y1 - 0.05, y1, 0.5, 'dark');
      for (let t = a + 0.2; t < c - 0.15; t += 1.0) slab(b, F.f, t, y0, 0.04, y1 - y0, 0.04, 'dark', 0.48);
    }
  }
  // white oriel boxes round a storey window (w02-348: 2.2 m, 0.5 m out, a cream apron under it)
  for (const [s, w] of oriels) if (on(s - w / 2 - 0.15) && on(s + w / 2 + 0.15)) {
    const [y0, y1] = L.rows[0];
    slab(b, F.f, s, y0 - 0.45, w + 0.3, 0.45, 0.5, 'frame');
    slab(b, F.f, s, y1, w + 0.3, 0.2, 0.55, 'frame');
    for (const sg of [-1, 1]) slab(b, F.f, s + sg * (w / 2 + 0.07), y0, 0.14, y1 - y0, 0.5, 'frame');
  }
  // the concrete canopies over the portieken and ground bays (w03-168: 3.65-3.8 m, 0.8 m out)
  for (const [s0, s1] of canopies) if (on(s0) && on(s1)) slab(b, F.f, (s0 + s1) / 2, 3.65, s1 - s0, 0.15, 0.8, 'concrete');
  // the Eosstraat's narrow windows: cream blocks at the head and sill of each jamb, 0.1 m proud (w02-348)
  if (L.teeth) for (const w of layoutWins(L).wins) if (w.w < 1.0 && w.y[0] > 3.5 && on(w.s - 0.6) && on(w.s + 0.6)) for (const sg of [-1, 1]) for (const y of [w.y[0] - 0.12, w.y[1] - 0.06]) slab(b, F.f, w.s + sg * (w.w / 2 + 0.08), y, 0.16, 0.18, 0.1, 'frame');
  // the white concrete ledge over the Hestiastraat's ground storey (w12-258: 3.2-3.45 m, 0.35 m out)
  for (const [s0, s1] of ledges) longBand(b, F, Math.max(0.1, s0), Math.min(F.len - 0.1, s1), 3.2, 3.45, 0.35, 'frame');
  // the round-arched gate (w21-257): a red half disc over the doors and a brick arch ring round it
  for (const [s, w] of arches) {
    put(b, F.f, halfDisc(w / 2, 0.06), s, L.ground[1], 0.005, 'red');
    put(b, F.f, halfRing(w / 2, w / 2 + 0.25, 0.08), s, L.ground[1], 0, 'greyBrick');
  }
  // the stack of canted oriels on the stair tower beside the Amstelveenseweg jog (w04-79: brick body 4.4-13.0 m, cream-framed
  // lights on three storeys, 0.6 m out)
  for (const [s, w] of bays) if (on(s - w / 2) && on(s + w / 2)) cantedBayOn(b, F.f, {
    plan: {t: s, base: w, front: w - 0.8, out: 0.6}, body: [4.4, 13.0],
    windows: L.rows.map(([y0, y1]) => ({y0, y1, cols: 2, rows: 1, sideCols: 1, margin: 0.12, out: 0.02})),
    bands: [{y: 13.0, h: 0.15, d: 0.06, colour: 'frame'}], colours: {wall: 'brick', trim: 'frame', glass: 'glass', frame: 'frame'},
  });
  // the two-storey canted bay over the east portiek's canopy (w03-168 thumb, recording_2025-07-30_05-50-45_00152: 2.5 m at the
  // wall over the canopy at crop 22.0-24.6, a narrow cream-framed light on each 45-degree side and a wider one on the front, on
  // storeys one and two, brick under and over them, about 0.5 m out). Lane gap-bays2-20261208: before, two flat casement pairs.
  for (const [s, w] of canopyBays) if (on(s - w / 2) && on(s + w / 2)) cantedBayOn(b, F.f, {
    plan: {t: s, base: w, front: w - 1.0, out: 0.5}, body: [3.8, L.rows[1][1] + 0.45],
    windows: L.rows.slice(0, 2).map(([y0, y1]) => ({y0, y1, cols: 1, rows: 2, rowWeights: [0.28, 0.72], sideCols: 1, margin: 0.1, out: 0.02})),
    bands: [{y: L.rows[1][1] + 0.45, h: 0.12, d: 0.06, colour: 'frame'}], colours: {wall: 'brick', trim: 'frame', glass: 'glass', frame: 'frame'},
  });
  // toothed pilaster strips: brick blocks 0.24 m proud every 0.5 m from 3.3 to 10.4 m (w01-89)
  for (const s of chains) for (let y = 4.3; y < 10.3; y += 0.5) slab(b, F.f, s, y, 0.24, 0.25, 0.12, 'brick');
}

/**
 * The Laan der Hesperiden's cantilevered third storey (recording_2025-07-30_05-50-45_00152/00153/00156, thumbnails heading 348,
 * 15 and 330): each stretch a glazed box `out` proud of the wall with its ends canted back to it at 45 degrees, cream posts
 * about 1 m apart on every facet over a deep cream fascia, under a grey zinc cap. Lane gap-oriels-20261207: before, the band was
 * glazed in the wall plane between two cream cheeks and read flat.
 */
function cantileverBand(b: BuildingTools, F: FR, band: Row, a: number, c: number, out: number) {
  const base = c - a, front = Math.max(0.5, base - 2 * out);
  cantedBayOn(b, F.f, {
    plan: {t: (a + c) / 2, base, front, out}, body: [band[0] - 0.3, band[1] + 0.12],
    windows: [{y0: band[0], y1: band[1], cols: Math.max(1, Math.round(front / 1.0)), rows: 1, rowWeights: [1], sideCols: 1, margin: 0.06, out: 0.02}],
    bands: [{y: band[0] - 0.3, h: 0.22, d: 0.03, colour: 'frame'}, {y: band[1] + 0.12, h: 0.14, d: 0.08, colour: 'slate'}],
    colours: {wall: 'frame', trim: 'frame', glass: 'glass', frame: 'frame'},
  });
}

/** A half disc (radius r) standing in the wall plane, `depth` thick. */
const halfDisc = (r: number, depth: number) => new T.ExtrudeGeometry(new T.Shape(Array.from({length: 13}, (_, k) => new T.Vector2(r * Math.cos(Math.PI * k / 12), r * Math.sin(Math.PI * k / 12)))), {depth, bevelEnabled: false, curveSegments: 1});
/** A half ring (radii r0..r1) standing in the wall plane, `depth` proud. */
function halfRing(r0: number, r1: number, depth: number): T.BufferGeometry {
  const pts = [...Array.from({length: 13}, (_, k) => new T.Vector2(r1 * Math.cos(Math.PI * k / 12), r1 * Math.sin(Math.PI * k / 12))),
    ...Array.from({length: 13}, (_, k) => new T.Vector2(r0 * Math.cos(Math.PI * (12 - k) / 12), r0 * Math.sin(Math.PI * (12 - k) / 12)))];
  return new T.ExtrudeGeometry(new T.Shape(pts), {depth, bevelEnabled: false, curveSegments: 1});
}

const make = (tag: string, raw: unknown) => (_w: number, _d: number, b: BuildingTools) => {
  build(b, grounded(part(raw)), style(tag, raw));
};

export const PETERS_IDS = ['peters-amstelveenseweg', 'peters-eosstraat', 'peters-hesperiden'] as const;
export const buildPeters = (id: string) => (id === 'peters-amstelveenseweg' ? make('a', amstelSource) : id === 'peters-eosstraat' ? make('e', eosSource) : make('h', hesperSource));
export const petersFace = (e: {n: number[]}): Face => { const br = bearing(e); return br > 60 && br < 120 ? 'amstel' : br > 320 || br < 20 ? 'eos' : br > 150 && br < 200 ? 'hesper' : br > 240 && br < 290 ? 'hestia' : 'other'; };
