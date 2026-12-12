import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {boxBand, buildHandBlock, squareFrontTops, type Front, type P2, type Src, type Win, type Zone} from './hand-block-kit';
import type {Col, FR, OpenOpts} from './modern-front-kit';
import {put, slab} from './nearbar-kit';
import source from './snackbar-constantijn-footprints.json';

/**
 * Snackbar Constantijn, Eerste Constantijn Huygensstraat (BAG pand 0363100012236212, 1896; OSM node 1811018170 amenity=fast_food
 * name=Constantijn; feedback b1f7563f 2026-12-11 "it has really iconic frontage we should custom model"). No monument record and
 * no encyclopedia text. Massing is the 3DBAG LoD2.2 shell (native east/south metres from the BAG ring's vertex average), its
 * street wall squared to the photographed skyline: the side bays end at the main cornice, the centre crest stands above it.
 * Read from rectified municipal panoramas (CC BY 4.0, 50 px/m, crop bottom = street; artifacts/landmark-briefs/snackbar-constantijn):
 *  - w02-66, the street front (recording_2025-07-31_08-46-40_00155, 13 deg oblique, 9 m; the 2024 overcast view
 *    b_20241129_0829_Track24_Sphere_00013 for colour): red-brown brick with small yellow stone blocks in the window jambs, three
 *    storeys of three windows (side windows under segmental arches with white hoods and keystones, centre French windows on
 *    bellied wrought-iron balconies carried by white consoles), a white dentilled main cornice at 14-15 m, and a centre crest
 *    (one tall window, a stepped white cornice, an attic block) between two white volutes. The shop: white pilasters crowned
 *    by two white stucco cartouches, a segmental-arched sign board "CONSTANTIJN" in red letters under a yellow-and-blue mosaic
 *    rim, the white shutter box over the serving opening, ochre timber jambs, and the big ice-cream cone fixed to the right
 *    pilaster beside the black side door.
 * The shutter is down in both photographs; the opening is drawn glazed, as the shop stands when open (the shop-interior
 * lane draws its counter).
 * INFERRED: w01-248 (the rear, a 34 m oblique view across the block; the crop shows the neighbours), drawn as plain brick with
 * the storeys' windows. Not modelled: the painted burger and cone on the left shop panel (a painted image: no photo pixels on
 * models), the parasol and picnic tables (temporary), the flagpole.
 */
const src = source as unknown as Src;
const C = {
  brick: 'brick', white: 'stone', frame: 'frame', dark: 'dark', iron: 'green', ochre: 'ochre', red: 'red', gold: 'gold', blue: 'blue',
  cream: 'pink', wood: 'bronze', roof: 'slate', shutter: 'concrete', glass: 'glass',
} as const satisfies Record<string, Col>;

/** The street front's wall line (w02-66): a = the south end, the viewer's left. */
const FRONT = {a: [6.02, -0.58] as P2, b: [3.54, -6.27] as P2, n: [0.9168, -0.3994] as P2};
/** The 3DBAG front wall stands 0.30 m behind the BAG line: the line the squaring reads. */
const SHELL_LINE = {a: [6.02 - 0.9168 * 0.3, -0.58 + 0.3994 * 0.3] as P2, b: [3.54 - 0.9168 * 0.3, -6.27 + 0.3994 * 0.3] as P2};

const WIN: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, barCol: C.dark, cols: 2, bars: [1.45], sill: C.white};
const FRENCH: OpenOpts = {...WIN, sill: false, bars: [1.6]};
/** storeys (sill, head) read on w02-66, m above the pavement; side windows rise to a segmental head `apex` */
const ROWS = [{sill: 5.2, door: 4.95, head: 7.3, apex: 7.55}, {sill: 8.15, door: 7.95, head: 10.2, apex: 10.45}, {sill: 11.1, door: 10.9, head: 13.1, apex: 13.35}];
const SIDES: [number, number][] = [[1.0, 2.1], [4.6, 5.65]];
const CENTRE: [number, number] = [2.85, 3.85];
const HOOD = {th: 0.12, out: 0.07, c: C.white};

const wins: Win[] = [];
for (const r of ROWS) {
  for (const [s0, s1] of SIDES) wins.push({s: (s0 + s1) / 2, w: s1 - s0, y: [r.sill, r.apex], o: WIN, head: {spring: r.head, segmental: true, ring: HOOD}});
  wins.push({s: (CENTRE[0] + CENTRE[1]) / 2, w: CENTRE[1] - CENTRE[0], y: [r.door, r.apex + 0.05], o: FRENCH, head: {spring: r.head, segmental: true, ring: HOOD}});
}
// the shop: serving opening under the shutter box, the glazed panel on the left, the black side door and its transom
wins.push({s: 3.37, w: 2.75, y: [0.75, 2.95], o: {depth: 0.3, edge: 0.08, frame: C.white, cols: 2}});
wins.push({s: 1.35, w: 1.05, y: [0.55, 2.9], o: {depth: 0.2, edge: 0.07, frame: C.white, cols: 1, bars: [0.95]}});
wins.push({s: 5.52, w: 0.55, y: [0.08, 2.55], o: {depth: 0.18, edge: 0.06, frame: C.white, back: C.dark}});
wins.push({s: 5.52, w: 0.55, y: [2.65, 2.92], o: {depth: 0.15, edge: 0.05, frame: C.white}});

const F: Front = {
  tag: 'w02-66', ...FRONT, ownEdge: true,
  segs: [{s: [0, 6.21], wins, bands: [[3.0, C.white], [3.25, C.white], [4.6, C.brick], [4.85, C.white], [14.0, C.brick], [15.0, C.white], [16.0, C.brick], [16.6, C.white], [99, C.brick]]}],
  extra: (b, f) => front(b, f),
};

/** Bellied wrought-iron balcony: slab, two white consoles, the railing's posts, rails and a scroll band. */
function balcony(b: BuildingTools, f: FR, y: number) {
  const [t0, t1] = [2.35, 4.7], d = 0.55;
  boxBand(b, f, t0, t1, y - 0.15, y, d, C.white);
  for (const t of [2.52, 4.32]) { slab(b, f.f, t, y - 0.72, 0.24, 0.57, 0.4, C.white); slab(b, f.f, t, y - 0.95, 0.16, 0.23, 0.22, C.white); }
  const top = y + 0.95, o = d - 0.06;
  slab(b, f.f, (t0 + t1) / 2, top - 0.05, t1 - t0, 0.05, 0.06, C.iron, o);
  slab(b, f.f, (t0 + t1) / 2, y + 0.06, t1 - t0, 0.04, 0.05, C.iron, o);
  slab(b, f.f, (t0 + t1) / 2, y + 0.55, t1 - t0 - 0.1, 0.16, 0.03, C.iron, o + 0.01);
  for (let t = t0 + 0.06; t < t1 - 0.03; t += 0.16) slab(b, f.f, t, y, 0.025, 0.95, 0.025, C.iron, o);
  for (const t of [t0 + 0.04, t1 - 0.04]) for (let k = 1; k < 4; k++) slab(b, f.f, t, y, 0.025, 0.95, 0.025, C.iron, o * k / 4);
}

/** A white stucco cartouche crowning a shop pilaster: block, cornice, crown and three finials. */
function cartouche(b: BuildingTools, f: FR, t: number) {
  slab(b, f.f, t, 3.25, 0.85, 0.75, 0.2, C.white);
  slab(b, f.f, t, 3.4, 0.45, 0.45, 0.06, C.white, 0.2);
  slab(b, f.f, t, 4.0, 0.95, 0.08, 0.26, C.white);
  slab(b, f.f, t, 4.08, 0.5, 0.18, 0.18, C.white);
  for (const dt of [-0.32, 0, 0.32]) slab(b, f.f, t + dt, 4.08, 0.08, dt ? 0.2 : 0.3, 0.08, C.white, 0.06);
}

function front(b: BuildingTools, f: FR) {
  // keystones over every arched head, small yellow stones in the jambs, the white sills of the French windows' balconies
  for (const r of ROWS) {
    for (const [s0, s1] of [...SIDES, CENTRE]) {
      slab(b, f.f, (s0 + s1) / 2, r.apex + 0.08, 0.18, 0.42, 0.1, C.white);
      for (const t of [s0 - 0.11, s1 + 0.11]) for (const y of [r.sill + 0.35, r.sill + 1.0, r.sill + 1.65]) slab(b, f.f, t, y, 0.13, 0.1, 0.06, C.ochre);
    }
    balcony(b, f, r.door);
  }
  // main cornice: dentil course, the moulded lid, consoles under it at the bay lines
  boxBand(b, f, 0.4, 6.2, 14.0, 14.15, 0.12, C.white);
  boxBand(b, f, 0.4, 6.2, 14.75, 15.0, 0.32, C.white);
  for (let t = 0.55; t < 6.15; t += 0.22) slab(b, f.f, t, 14.15, 0.09, 0.1, 0.1, C.white);
  for (const t of [0.55, 2.45, 4.3, 6.05]) slab(b, f.f, t, 14.15, 0.3, 0.6, 0.24, C.white);
  // the crest: a brick block standing on the cornice (the shell's front is squared to 15 m), its tall window, white quoin
  // pilasters, the stepped cornice, the attic block, the two volutes
  crest(b, f);
  for (const t of [2.1, 4.7]) slab(b, f.f, t, 15.0, 0.3, 1.0, 0.4, C.white);
  boxBand(b, f, 1.75, 5.05, 16.0, 16.15, 0.45, C.white);
  boxBand(b, f, 1.85, 4.95, 16.15, 16.6, 0.3, C.white);
  boxBand(b, f, 2.3, 4.5, 16.6, 17.15, 0.12, C.brick);
  boxBand(b, f, 2.2, 4.6, 17.15, 17.35, 0.2, C.white);
  for (const t of [2.4, 4.4]) slab(b, f.f, t, 16.6, 0.22, 0.55, 0.2, C.white);
  for (const [t, dir] of [[1.85, -1], [4.95, 1]] as [number, number][]) volute(b, f, t, dir);
  // the shop: entablature with the shutter box, ochre timber jambs, the pilaster cartouches, the arched sign
  boxBand(b, f, 0.45, 6.2, 3.0, 3.25, 0.25, C.white);
  boxBand(b, f, 1.95, 4.8, 2.95, 3.2, 0.2, C.shutter);
  for (const [t0, t1] of [[1.95, 2.0], [4.75, 5.2]] as [number, number][]) boxBand(b, f, t0 - 0.1, t1, 0.6, 2.95, 0.08, C.wood);
  for (const [t0, t1] of [[0.45, 0.8], [5.85, 6.2]] as [number, number][]) boxBand(b, f, t0, t1, 0, 3.0, 0.12, C.white);
  cartouche(b, f, 1.18);
  cartouche(b, f, 5.62);
  slab(b, f.f, 3.37, 4.55, 0.18, 0.3, 0.1, C.white);
  sign(b, f);
  iceCream(b, f);
}

/** The crest block from the cornice to 16 m, 0.6 m deep, with its tall window as a framed light on the block's face. */
function crest(b: BuildingTools, f: FR) {
  slab(b, f.f, 3.4, 15.0, 3.1, 1.0, 0.6, C.brick, -0.6);
  slab(b, f.f, 3.4, 16.6, 2.2, 0.55, 0.6, C.brick, -0.6);
  // the window: white outer frame, dark sash bars, glass, 6-9 cm proud of the block face
  slab(b, f.f, 3.37, 15.08, 1.05, 0.88, 0.06, C.glass);
  for (const [t, w] of [[2.88, 0.07], [3.86, 0.07], [3.37, 0.05]] as [number, number][]) slab(b, f.f, t, 15.08, w, 0.88, 0.09, t === 3.37 ? C.dark : C.frame);
  for (const y of [15.05, 15.9]) slab(b, f.f, 3.37, y, 1.05, 0.08, 0.09, C.frame);
}

/** A white volute scrolling out from the crest shoulder: a ring and its tail, `dir` -1 on the left, +1 on the right. */
function volute(b: BuildingTools, f: FR, t: number, dir: number) {
  const g = new T.TorusGeometry(0.2, 0.06, 5, 10);
  put(b, f.f, g, t + dir * 0.16, 15.42, 0.12, C.white);
  slab(b, f.f, t + dir * 0.02, 15.0, 0.18, 0.25, 0.18, C.white);
}

/** The segmental-arched sign board, its mosaic rim in yellow and blue, CONSTANTIJN in red pixel letters. */
function sign(b: BuildingTools, f: FR) {
  const t0 = 1.95, t1 = 4.85, y0 = 3.25, spring = 3.72, apex = 3.98, c = (t0 + t1) / 2, hw = (t1 - t0) / 2;
  const R = (hw * hw + (apex - spring) ** 2) / (2 * (apex - spring)), yc = apex - R;
  const arc = (r: number, n = 14) => Array.from({length: n + 1}, (_, k) => {
    const a = Math.asin(Math.min(1, hw / r)), th = -a + (2 * a * k) / n;
    return [c + r * Math.sin(th), yc + r * Math.cos(th)] as [number, number];
  });
  const board = new T.Shape([new T.Vector2(t0 - c, y0), ...arc(R).map(([t, y]) => new T.Vector2(t - c, y)), new T.Vector2(t1 - c, y0)].reverse());
  put(b, f.f, new T.ExtrudeGeometry(board, {depth: 0.1, bevelEnabled: false}), c, 0, 0.02, C.white);
  // the rim: short boxes along the arc, yellow and blue by turns
  const rim = arc(R + 0.06, 16);
  for (let k = 0; k + 1 < rim.length; k++) {
    const [ta, ya] = rim[k], [tb, yb] = rim[k + 1], len = Math.hypot(tb - ta, yb - ya);
    const g = new T.BoxGeometry(len, 0.13, 0.08).rotateZ(Math.atan2(yb - ya, tb - ta));
    put(b, f.f, g, (ta + tb) / 2, (ya + yb) / 2, 0.14, k % 2 ? C.blue : C.gold);
  }
  boxBand(b, f, t0, t1, y0 - 0.05, y0 + 0.03, 0.14, C.iron);
  const p = (q: [number, number, number]) => [f.f.origin[0] + f.f.tangent[0] * q[0] + f.f.n[0] * q[2], q[1], f.f.origin[1] + f.f.tangent[1] * q[0] + f.f.n[1] * q[2]];
  const at = p([c, 3.34, 0.17]);
  b.sign('CONSTANTIJN', at[0], at[1], at[2], 0.04, C.red, 2.6, Math.atan2(f.f.n[0], f.f.n[1]));
}

/** The big ice-cream cone fixed to the right pilaster: an ochre waffle cone, tip down, under a cream scoop. */
function iceCream(b: BuildingTools, f: FR) {
  const cone = new T.ConeGeometry(0.22, 0.85, 10).rotateX(Math.PI);
  put(b, f.f, cone.translate(0, 0.425, 0), 5.5, 2.75, 0.42, C.ochre);
  put(b, f.f, new T.SphereGeometry(0.26, 10, 6), 5.5, 3.72, 0.42, C.cream);
  slab(b, f.f, 5.5, 3.05, 0.1, 0.1, 0.3, C.iron);
}

/** The rear and the short party returns: plain brick; the rear gets the three storeys' windows at the front's heights. */
const zone = (g: {n: P2; len: number; yt: number}): Zone | null => {
  const rear = g.n[0] < -0.8;
  if (!rear || g.len < 2) return {bands: [[99, C.brick]], rows: []};
  return {bands: [[99, C.brick]], rows: ROWS.map(r => ({y: [r.sill, r.head] as [number, number], pitch: 1.8, w: 1.0, o: WIN}))};
};

export function buildSnackbarConstantijn(_w: number, _d: number, b: BuildingTools) {
  // the front ends at the main cornice (15.0 m); the crest above it is drawn in `crest` (3DBAG's wall rises to 17.0 m flat)
  const surfaces = squareFrontTops(src.surfaces as never[], SHELL_LINE, [{s0: -0.5, s1: 6.8, top: 15.0}]);
  buildHandBlock(b, {
    src: {...src, surfaces}, fronts: [F], wall: C.brick, roof: C.roof, ledge: C.brick, setbackAbove: 99,
    defaults: {edge: 0.07}, gridDefaults: {edge: 0.07},
    plain: g => Math.abs(g.n[0] * 0.373 + g.n[1] * 0.928) > 0.9,
    zoned: g => zone(g),
  });
}
