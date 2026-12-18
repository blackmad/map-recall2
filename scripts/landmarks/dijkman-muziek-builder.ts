import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {disc, getSink, poly, ringFrame, segBand, setSink, slab, type Frame} from './nearbar-kit';
import {frameRing, signText, timberWindow} from './wallen-more-kit';
import source from './dijkman-muziek-footprints.json';

/**
 * DIJKMAN MUZIEK, Rozengracht (BAG pand 0363100012175000, BAG 1879; feedback d9cd87e3 "dijkman should be custom modeled" and
 * c16f5a91 "a custom model for dijkman that captures their sign"): the music shop in a narrow four-storey house of near-black
 * brick between the yellow-brick flats on its west and Rozengracht 115 / Boom Chicago on its east. Its signs are the shop: a
 * white light-box fascia with DIJKMAN in navy capitals, a big navy-framed poster panel over the whole first floor, and a blue
 * blade sign at the east edge. Above: a dark plastered band, two big navy-framed windows under shallow brick arches, two
 * white-framed windows, and a spout-like gable (straight shoulders to a narrow neck with the hoist window and a pointed hood).
 *
 * Read from the rectified Gemeente Amsterdam panorama recording_2025-07-03_08-35-58_01403 (2025-07-03, sun with lens flare;
 * 50 px/m, crop bottom = pavement) for heights and its aimed view for the horizontal stations (the rectified crop sits ~0.25 m
 * east of the wall line), with the 2024 overcast view for colour; tints white-balanced on the white window frames. Front =
 * facade ring edge 1 (4.62 m, faces 338 deg). Per item in dijkman-muziek-inventory.json.
 * INFERRED: the east flank w01-64 (above Rozengracht 115's eaves; no crop shows it): the plain 3DBAG brick shell.
 * Not drawn: the advert on the poster panel (temporary third-party artwork: a plain pale poster), the logo artwork at the
 * fascia's left end (a navy tile), the cartons in the doorway.
 */
type Src = {facadeRing: number[][]; surfaces: Surface[]};
const src = source as unknown as Src;
const FRONT = 1;
const SHOULDER = 12.9, NECK_HALF = 0.7, NECK_FOOT = 14.2, NECK_TOP = 14.62;

/**
 * The 3DBAG front (two surfaces kept as the wall: a gable peaked at 14.88 m in the middle, 11.32 / 11.22 m at the ends,
 * t from the front frame's origin) under the photographed outline. The front is kept rather than replaced by a thick own
 * wall: a 0.25 m solid front's back face reads as an inward wall of equal area in the openings audit, which then buries
 * every window on this 21-degree-rotated front.
 */
const BAG_TOP: [number, number][] = [[0, 11.324], [2.284, 14.884], [4.618, 11.219]];

export function buildDijkmanMuziek(_w: number, _d: number, b: BuildingTools) {
  const {f, len} = ringFrame(src.facadeRing, FRONT);
  const c = len / 2;
  addShell(b, src as never, {wall: 'brick', roof: 'slate'});
  const sink0 = getSink();
  setSink(0);
  gableFill(b, f, len, c);
  gable(b, f, c);
  upper(b, f, c);
  // the flat sign and shop slabs sink 5-20 cm behind the wall plane (hidden in the building), as the other shop builders' do
  setSink(0.05, true);
  posterAndBand(b, f, len, c);
  shopfront(b, f, len);
  blade(b, f, len);
  setSink(sink0);
}

/** The photographed gable outline, symmetric about the front's centre: vertical to the shoulders, straight slopes to the neck. */
function outline(t: number, len: number) {
  const c = len / 2, u = Math.abs(t - c);
  if (u <= NECK_HALF) return NECK_TOP;
  return NECK_FOOT - (NECK_FOOT - SHOULDER) * (u - NECK_HALF) / (c - NECK_HALF);
}
const bagTopAt = (t: number) => {
  const [a, m, z] = BAG_TOP;
  return t <= m[0] ? a[1] + (m[1] - a[1]) * (t - a[0]) / (m[0] - a[0]) : m[1] + (z[1] - m[1]) * (t - m[0]) / (z[0] - m[0]);
};

/**
 * Brick between the 3DBAG gable line and the photographed outline, one piece per side (they meet the 3DBAG line where it
 * rises through the neck top), as thin solids standing on the wall plane's back; a dark coping rides the outline.
 */
function gableFill(b: BuildingTools, f: Frame, len: number, c: number) {
  const N = 24;
  for (const side of [-1, 1]) {
    // walk from the end of the front towards the centre while the outline stands above the 3DBAG line
    const top: [number, number][] = [], low: [number, number][] = [];
    for (let i = 0; i <= N; i++) {
      const t = side < 0 ? c * i / N : len - c * i / N;
      const o = outline(t, len), g = bagTopAt(t);
      if (o <= g + 0.01) break;
      top.push([t, o]); low.push([t, g]);
    }
    if (top.length < 2) continue;
    const pts = [...low, ...top.reverse()];
    poly(b, f, 0, 0, side < 0 ? pts : pts.reverse(), 0.2, 'brick', -0.2);
  }
  // coping along the outline
  const corners: [number, number][] = [[0, SHOULDER], [c - NECK_HALF, NECK_FOOT], [c - NECK_HALF, NECK_TOP], [c + NECK_HALF, NECK_TOP], [c + NECK_HALF, NECK_FOOT], [len, SHOULDER]];
  for (let i = 0; i < corners.length - 1; i++) {
    const [t0, y0] = corners[i], [t1, y1] = corners[i + 1];
    const L = Math.hypot(t1 - t0, y1 - y0), a = Math.atan2(y1 - y0, t1 - t0), cw = 0.12;
    const box: [number, number][] = ([[-L / 2 - 0.03, -cw / 2], [L / 2 + 0.03, -cw / 2], [L / 2 + 0.03, cw / 2], [-L / 2 - 0.03, cw / 2]] as [number, number][]).map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);
    poly(b, f, (t0 + t1) / 2, (y0 + y1) / 2 + 0.04, box, 0.1, 'bronze', 0);
  }
}

/** The neck: the hoist window (t c +- 0.55, 11.92-13.3 m; white frame, two lights under a transom), its blue board, and the pointed hoist-beam hood on the neck top. */
function gable(b: BuildingTools, f: Frame, c: number) {
  timberWindow(b, f, c, 11.92, 1.1, 1.38, {cols: 2, rows: 2, rowWeights: [1, 0.3], frame: 'frame', sill: 'stone', fw: 0.08});
  slab(b, f, c, 13.36, 1.22, 0.2, 0.06, 'blue', 0.02);
  // hood: a dark pent box with a white edge, 0.45 m out over the hoist beam
  slab(b, f, c, NECK_TOP - 0.08, 0.62, 0.38, 0.45, 'bronze');
  slab(b, f, c, NECK_TOP - 0.12, 0.66, 0.06, 0.5, 'stone');
  disc(b, f, c, NECK_TOP - 0.42, 0.06, 0.3, 'bronze', 0.02);
}

/** Two storeys of two windows on axes c -+ 1.04 (1.44 m wide): white frames 9.66-11.38 m; navy frames 6.72-8.82 m under shallow segmental brick arches. */
function upper(b: BuildingTools, f: Frame, c: number) {
  for (const t of [c - 1.04, c + 1.04]) {
    timberWindow(b, f, t, 9.66, 1.44, 1.72, {cols: 1, rows: 1, frame: 'frame', sill: 'stone', fw: 0.09});
    timberWindow(b, f, t, 6.72, 1.44, 2.1, {cols: 1, rows: 1, frame: 'blue', sill: 'stone', fw: 0.1});
    segBand(b, f, t, 8.84, 1.62, 0.14, 0.2, 0.05, 'greyBrick');
  }
}

/** The dark plastered band 5.9-6.7 m with its ledge, and the poster panel below it (t 0.48-4.15, 3.55-5.9 m) in a navy frame. */
function posterAndBand(b: BuildingTools, f: Frame, len: number, c: number) {
  slab(b, f, len / 2, 5.9, len, 0.66, 0.1, 'bronze');
  slab(b, f, len / 2, 6.56, len + 0.04, 0.1, 0.2, 'bronze');
  const w = 3.55, y0 = 3.67, h = 2.11;
  slab(b, f, c, y0, w, h, 0.06, 'pink');
  frameRing(b, f, c, y0, w, h, 0.12, 0.12, 'blue');
}

/**
 * The shop 0-3.55 m: blue-black tiled piers (t 0-0.5, 2.05-2.25, 4.1-end, 12 cm proud) and the plinth under the window; the
 * display window (t 0.5-2.05, 0.25-2.5 m) set 8 cm back in its aluminium frame with a transom and guitars on stands behind the
 * glass; the open entrance (t 2.25-4.1, to 2.5 m) dim inside its aluminium surround; a pale panel band 2.55-2.95 m over both;
 * the white light-box fascia (t 0.35-4.27, 2.95-3.55 m) with DIJKMAN in navy capitals and the navy logo tile.
 */
function shopfront(b: BuildingTools, f: Frame, len: number) {
  for (const [t0, t1] of [[0, 0.5], [2.05, 2.25], [4.1, len]]) slab(b, f, (t0 + t1) / 2, 0, t1 - t0, 2.95, 0.12, 'greyBrick');
  slab(b, f, 1.275, 0, 1.55, 0.25, 0.12, 'greyBrick');
  // display window: glass 4 cm off the wall, the frame 4 cm in front of it, the guitars between
  slab(b, f, 1.275, 0.31, 1.43, 2.13, 0.04, 'glass');
  frameRing(b, f, 1.275, 0.31, 1.43, 2.13, 0.06, 0.08, 'concrete');
  slab(b, f, 1.275, 2.03, 1.43, 0.05, 0.08, 'concrete');
  guitars(b, f);
  // entrance: the dim shop inside an aluminium surround (no sill: it is open to the pavement)
  slab(b, f, 3.175, 0, 1.73, 2.44, 0.02, 'dark');
  slab(b, f, 3.175, 2.44, 1.85, 0.11, 0.08, 'concrete');
  for (const t of [2.28, 4.07]) slab(b, f, t, 0, 0.06, 2.44, 0.08, 'concrete');
  // pale panel band over window and door
  slab(b, f, 2.3, 2.55, 3.6, 0.4, 0.1, 'concrete');
  // light-box fascia
  slab(b, f, 2.31, 2.95, 3.92, 0.6, 0.24, 'stone');
  slab(b, f, 0.6, 3.02, 0.18, 0.46, 0.05, 'blue', 0.24);
  signText(b, f, 'DIJKMAN', 2.42, 3.06, 0.24, {width: 2.8, height: 0.38, d: 0.05, colour: 'blue'});
}

/** Three guitars on stands in the display window, flat silhouettes between the glass and its frame line: body (two discs), neck, head. */
function guitars(b: BuildingTools, f: Frame) {
  const G: [number, string][] = [[0.8, 'red'], [1.3, 'gold'], [1.78, 'copper']];
  for (const [t, col] of G) {
    disc(b, f, t, 0.66, 0.2, 0.03, col, 0.05);
    disc(b, f, t, 0.9, 0.15, 0.03, col, 0.05);
    slab(b, f, t, 0.99, 0.06, 0.6, 0.03, 'bronze', 0.05);
    slab(b, f, t, 1.59, 0.09, 0.16, 0.03, 'bronze', 0.05);
    slab(b, f, t, 0.37, 0.3, 0.1, 0.03, 'bronze', 0.05);
  }
}

/** The blue blade sign at the east edge (4.0-5.1 m): a navy box 0.5 m out of the wall, white faces with DIJKMAN reading upward on both sides. */
function blade(b: BuildingTools, f: Frame, len: number) {
  const t = len - 0.12, y0 = 4.0, h = 1.1, out = 0.06, depth = 0.5, thick = 0.16;
  const n = f.n, tg = f.tangent;
  const box = new T.BoxGeometry(thick, h, depth).translate(0, h / 2, depth / 2 + out);
  box.rotateY(Math.atan2(n[0], n[1]));
  box.translate(f.origin[0] + tg[0] * t, y0, f.origin[1] + tg[1] * t);
  b.add(box, 'blue');
  slab(b, f, t, y0 - 0.1, 0.3, 0.1, 0.06, 'bronze');
  for (const side of [-1, 1]) {
    // a frame lying on this face of the box (normal along +-tangent; its tangent is the normal turned like ringFrame's)
    const fn: [number, number] = [tg[0] * side, tg[1] * side], ft: [number, number] = [fn[1], -fn[0]];
    const fx: Frame = {origin: [f.origin[0] + tg[0] * (t + side * thick / 2), f.origin[1] + tg[1] * (t + side * thick / 2)], tangent: ft, n: fn};
    const mid = (n[0] * ft[0] + n[1] * ft[1]) * (out + depth / 2);
    slab(b, fx, mid, y0 + 0.06, depth - 0.12, h - 0.12, 0.06, 'stone', 0);
    upright(b, fx, mid, y0 + 0.12, h - 0.24);
  }
}

/** DIJKMAN in navy capitals reading upward: laid along the face, then turned 90 deg about the face normal through (t, y0 + len/2). */
function upright(b: BuildingTools, f: Frame, t: number, y0: number, len: number) {
  const cx = f.origin[0] + f.tangent[0] * t, cz = f.origin[1] + f.tangent[1] * t, yc = y0 + len / 2;
  const nrm = new T.Vector3(f.n[0], 0, f.n[1]), tan = new T.Vector3(f.tangent[0], 0, f.tangent[1]);
  // turning +90 deg about the normal sends the reading direction to normal x tangent: pick the sign that points it up
  const sgn = new T.Vector3().crossVectors(nrm, tan).y > 0 ? 1 : -1;
  const rot = new T.Matrix4().makeTranslation(cx, yc, cz).multiply(new T.Matrix4().makeRotationAxis(nrm, sgn * Math.PI / 2)).multiply(new T.Matrix4().makeTranslation(-cx, -yc, -cz));
  const proxy: BuildingTools = {...b, add: (g, col) => { g.applyMatrix4(rot); b.add(g, col); }};
  signText(proxy, f, 'DIJKMAN', t, yc - 0.1, 0.06, {width: len, height: 0.2, d: 0.05, colour: 'blue'});
}
