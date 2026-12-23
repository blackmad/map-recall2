import * as T from 'three';
import polygonClipping, {type MultiPolygon} from 'polygon-clipping';
import type {BuildingTools} from './cultural-builders';
import {addPolys, type Col, type FR} from './modern-front-kit';
import {onFoot} from './memorial-frame';
import {letters} from './nearbar-kit';
import {
  BRICK, DOOR, IRON, LIGHT, PALE, PLINTH, RELIEF, SKIN, SLATE, TILE_DARK, archBand, archedFrieze, arched, bands, crest, cross, dormer, eaves, finial, frustum, cutWall, greatWindow, hole,
  medallion, poly, put, quoin, relief, ringSlab, skin, slab, tilePicture, tympanum, disc, type Pt,
} from './rijksmuseum-fronts';
import footprint from './rijksmuseum-footprints.json';

/**
 * Rijksmuseum (P.J.H. Cuypers, 1885). Plan, heights of the parts and the open bicycle passage are the mapped ones
 * (rijksmuseum-footprints.json). Every front was measured on 22 December 2026 from street panoramas laid on the wall's own plane:
 *  - Stadhouderskade: TMX7316010203-002461_pano_0000_001041 (towers and passage front) and _001032 (wings, corner pavilions);
 *  - Museumplein: TMX7316010203-002455_pano_0001_000463; west side _000624; inside the passage _000478 to _000485;
 *  - Hobbemastraat side: TMX7316010203-002920_pano_0000_000094 and b_20241211_0838_Track10_Sphere_00047.
 * The museum stands on a rise: the passage lies about 0.8 m above the model's standing level and the gardens about 1 m below it, so the
 * walls run down to FOOT and the plinth is higher in the gardens. The whole model is lifted by that foot and sunk again in the game
 * (SET in scripts/own-ground/stage-model-bases.ts).
 *
 * Not as built: the passage has a pier in the middle of its street front, on the line the game cycles, so the two middle arches are one
 * opening here and show as a pair in the glass above it. The Philips wing is only its plan, storeys and one stepped-gabled house.
 */
const FOOT = -1.3;
const OPENING = footprint.passage.clearanceHeightMetres;
/** Eaves of the wings, the corner pavilions, the big towers and the slim ones. */
const WING = 19, PAVILION = 26, TOWER = 34, SLIM = 31;
/** Storeys of the wings: sill and height of the two rows of cross windows, foot of the carved half-rounds over them. */
const LOW = {sill: 3.85, h: 4.45, tym: 8.75}, HIGH = {sill: 11.3, h: 4.45, tym: 16.2}, THIRD = {sill: 19.15, h: 4.1, tym: 23.55};
const WING_BANDS = [6.05, 8.2, 13.45, 15.65], TYM = 1.4;

type Ring = number[][];
const shape = (rings: Ring[]) => {
  const s = new T.Shape(rings[0].map(p => new T.Vector2(p[0], p[1])));
  for (const r of rings.slice(1)) s.holes.push(new T.Path(r.map(p => new T.Vector2(p[0], p[1]))));
  return s;
};
const bufferOf = (v: number[]) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; };

/** A solid with a mapped outline; its lid only where nothing else covers it. */
function body(b: BuildingTools, polygons: Ring[][], y0: number, y1: number, c: Col = BRICK) {
  if (y1 <= y0) return;
  for (const rings of polygons) b.add(new T.ExtrudeGeometry(shape(rings), {depth: y1 - y0, bevelEnabled: false, steps: 1}).rotateX(Math.PI / 2).translate(0, y1, 0), c);
}

/** The mapped parts: brick bodies with their sloping roofs, and the two glass roofs over open courtyards. Tower roofs are drawn apart. */
function mappedParts(b: BuildingTools) {
  for (const part of footprint.parts) {
    const [x0, z0, x1, z1] = part.bounds, tags = part.tags as Record<string, string>, height = Number(tags.height), rise = Number(tags['roof:height'] || 0), foot = height - rise;
    const glass = tags['roof:material'] === 'glass', kind = tags['roof:shape'];
    if (!glass) { body(b, part.lowerPolygons, FOOT, Math.min(OPENING, foot)); body(b, part.localPolygons, OPENING, foot); }
    if (kind === 'pyramidal') continue;
    const across = part.roofAxis === 'x' ? 0 : 1, mid = across ? (z0 + z1) / 2 : (x0 + x1) / 2, half = across ? (z1 - z0) / 2 : (x1 - x0) / 2;
    const top = (x: number, z: number) => kind === 'gabled' ? foot + rise * Math.max(0, 1 - Math.abs((across ? z : x) - mid) / half)
      : kind === 'skillion' ? foot + rise * (tags['roof:direction'] === '219.4' ? (z - z0) : (z1 - z)) / (z1 - z0) : height;
    const roof = glass ? 'glass' : tags['roof:material'] === 'metal' ? 'frame' : SLATE;
    for (const rings of part.localPolygons) {
      const ring = rings[0], n = ring.length - 1;
      if (rise === 0) { b.add(new T.ExtrudeGeometry(shape(rings), {depth: 0.25, bevelEnabled: false}).rotateX(Math.PI / 2).translate(0, foot + 0.24, 0), roof); continue; }
      if (kind === 'gabled') {
        // two slopes, split at the ridge: one sheet over the outline would cut straight through it
        for (const s of [-1, 1]) {
          const far = 1e3, box: Ring = across ? [[-far, mid], [far, mid], [far, mid + s * far], [-far, mid + s * far], [-far, mid]] : [[mid, -far], [mid + s * far, -far], [mid + s * far, far], [mid, far], [mid, -far]];
          for (const piece of polygonClipping.intersection([rings] as MultiPolygon, [[box]] as MultiPolygon)) lid(b, piece as Ring[], top, roof);
        }
      } else lid(b, rings, top, roof);
      if (glass) lid(b, rings, () => foot, roof, true);
      const v: number[] = [];
      for (let i = 0; i < n; i++) {
        const a = ring[i], c = ring[i + 1], pts = [a], t = kind === 'gabled' ? (mid - a[across]) / (c[across] - a[across]) : -1;
        if (t > 0 && t < 1) pts.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]);
        pts.push(c);
        for (let j = 0; j + 1 < pts.length; j++) {
          const p = pts[j], q = pts[j + 1], h0 = top(p[0], p[1]), h1 = top(q[0], q[1]);
          if (h1 > foot + 0.01) v.push(p[0], foot, p[1], q[0], h1, q[1], q[0], foot, q[1]);
          if (h0 > foot + 0.01) v.push(p[0], foot, p[1], p[0], h0, p[1], q[0], h1, q[1]);
        }
      }
      if (v.length) b.add(bufferOf(turnOut(v, [(x0 + x1) / 2, (z0 + z1) / 2])), glass ? roof : BRICK);
    }
    if (glass) for (let i = 0; i <= 12; i++) {
      // the ribs of the courtyard roofs
      const x = x0 + 0.4 + (x1 - x0 - 0.8) * i / 12, cz = (z0 + z1) / 2;
      for (const [za, zb] of [[z0 + 0.6, cz], [cz, z1 - 0.6]]) {
        const ya = top(x, za) + 0.12, yb = top(x, zb) + 0.12;
        b.add(new T.BoxGeometry(0.12, 0.14, Math.hypot(zb - za, yb - ya)).rotateX(-Math.atan2(yb - ya, zb - za)), PALE, x, (ya + yb) / 2, (za + zb) / 2);
      }
    }
  }
}

function lid(b: BuildingTools, rings: Ring[], top: (x: number, z: number) => number, c: Col, down = false) {
  const g = new T.ShapeGeometry(shape(rings)).toNonIndexed(), p = g.getAttribute('position'), v: number[] = [];
  for (let i = 0; i < p.count; i += 3) {
    const q = [0, 1, 2].map(k => [p.getX(i + k), p.getY(i + k)]), up = (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) > 0;
    for (const k of up !== down ? [0, 1, 2] : [0, 2, 1]) v.push(q[k][0], top(q[k][0], q[k][1]), q[k][1]);
  }
  b.add(bufferOf(v), c);
}

/** Upright triangles wound to face away from a plan point. */
function turnOut(v: number[], from: Pt) {
  for (let i = 0; i < v.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = v.slice(i, i + 9), nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay), nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (nx * (ax + bx - 2 * from[0]) + nz * (az + bz - 2 * from[1]) < 0) v.splice(i + 3, 6, cx, cy, cz, bx, by, bz);
  }
  return v;
}

const rect = (F: FR, y0: number, y1: number): Pt[] => [[0, y0], [F.len, y0], [F.len, y1], [0, y1]];
type Skin = ReturnType<typeof skin>;
/** The end of a skin that stops in the open is closed back to the wall behind it. */
const close = (b: BuildingTools, F: FR, t: number, y0: number, y1: number) => slab(b, F.f, t, y0, 0.12, y1 - y0, SKIN - 0.1, BRICK, -SKIN - 0.02);

/** The grey stone foot of the garden fronts with its small cellar windows. */
function plinth(b: BuildingTools, F: FR, ts: number[], top = 3.55, t0 = 0, t1 = F.len) {
  slab(b, F.f, (t0 + t1) / 2, FOOT, t1 - t0, top - FOOT, 0.26, PLINTH, -0.1);
  slab(b, F.f, (t0 + t1) / 2, top - 0.05, t1 - t0, 0.2, 0.38, PALE);
  for (const t of ts) for (const s of [-1, 1]) {
    slab(b, F.f, t + s * 0.75, 0.05, 1.15, 0.2, 0.34, PALE, 0, true);
    slab(b, F.f, t + s * 0.75, 0.25, 0.85, 1.15, 0.26, 'dark', 0, true);
  }
}

/** A garden front: rows of cross windows under carved half-rounds, bands, an ornamental belt between the storeys, eaves. */
function storeys(b: BuildingTools, F: FR, ts: number[], rows: {sill: number; h: number; tym: number}[], top: number, w = 2.3, base = FOOT) {
  const wins = rows.flatMap(r => ts.map(t => hole(t, r.sill, w, r.h)));
  cutWall(b, F, rect(F, base, top - 0.1), wins, BRICK);
  for (const o of wins) cross(b, F, o);
  for (const r of rows) for (const t of ts) tympanum(b, F, t, r.tym, TYM);
  const cuts = rows.flatMap(r => ts.map(t => ({t, w: w + 0.5, y: r.sill - 0.3, top: r.sill + r.h + 0.3})));
  bands(b, F, WING_BANDS.filter(y => y > base && y < top - 1).concat(top > 22 ? [21.2, 23.1] : []), cuts);
  for (const y of [10.45, ...(top > 22 ? [18.1] : [])]) if (y > base) { bands(b, F, [y], [], {h: 0.55, c: RELIEF, d: 0.08}); bands(b, F, [y + 0.5], [], {d: 0.18, h: 0.18}); }
  // wall anchors between the half-rounds
  for (const r of rows) for (let i = 0; i + 1 < ts.length; i++) slab(b, F.f, (ts[i] + ts[i + 1]) / 2, r.tym + 0.1, 0.12, 0.9, 0.1, IRON, 0, 'post');
  eaves(b, F, top);
}

const spread = (F: FR, n: number, end: number) => Array.from({length: n}, (_, i) => n === 1 ? F.len / 2 : end + (F.len - 2 * end) * i / (n - 1));

/** The lower galleries round the courtyards: cross windows below, the great tile pictures above, long skylights in the roof. */
function gallery(b: BuildingTools, F: FR, pairs: number, run: number, free = false) {
  const bay = F.len / pairs, ts = Array.from({length: pairs * 2}, (_, i) => bay * (Math.floor(i / 2) + (i % 2 ? 0.75 : 0.25))), wins = ts.map(t => hole(t, 4.75, 2.1, 4.3));
  cutWall(b, F, rect(F, FOOT, WING - 0.1), wins, BRICK);
  for (const o of wins) cross(b, F, o);
  for (const t of ts) tympanum(b, F, t, 9.5, TYM);
  bands(b, F, [7, 9], ts.map(t => ({t, w: 2.6, y: 4.5, top: 9.3})));
  bands(b, F, [11.45], [], {h: 0.5, c: RELIEF, d: 0.08});
  bands(b, F, [12.05], [], {d: 0.16});
  plinth(b, F, free ? [] : ts, 4.4);
  for (let i = 0; i < pairs; i++) {
    const t = bay * (i + 0.5);
    tilePicture(b, F, t, 12.55, bay - 2.6, 4.3);
    if (i) slab(b, F.f, bay * i, 4.6, 0.32, 13.6, 0.14, PALE);
    skylight(b, F, t, bay - 0.9, 20.3, 24.3, run);
  }
  bands(b, F, [13.6, 15.6], Array.from({length: pairs}, (_, i) => ({t: bay * (i + 0.5), w: bay - 2.6, y: 12, top: 17})));
  eaves(b, F, WING);
}

/** A glazed strip lying in a slope that rises 8 m over `run` metres behind the wall. */
function skylight(b: BuildingTools, F: FR, t: number, w: number, y0: number, y1: number, run: number, from = WING, rise = 8) {
  const q = (tt: number, y: number, lift: number): [number, number, number] => [tt, y + lift, -SKIN - (y - from) / rise * run];
  const sheet = (a: number, c: number, p: number, r: number, lift: number) => ({pts: [q(a, p, lift), q(c, p, lift), q(c, r, lift), q(a, r, lift)]});
  const slope = rise / run, L = (y1 - y0) * Math.hypot(1, 1 / slope), my = (y0 + y1) / 2;
  put(b, F.f, new T.BoxGeometry(w, L, 0.16).rotateX(-Math.atan2(1, slope)), t, my + 0.06, -SKIN - (my - from) / slope, PALE);
  const n = Math.max(3, Math.round(w / 1.1)), s = (w - 0.3) / n;
  addPolys(b, F.f, Array.from({length: n}, (_, i) => sheet(t - w / 2 + 0.15 + s * i + 0.05, t - w / 2 + 0.15 + s * (i + 1) - 0.05, y0 + 0.15, y1 - 0.15, 0.28)), LIGHT);
}

/** The slim towers on the garden side; `from`: the height each side (back, west, front, east) comes clear of its neighbours at. They have small stepped windows, a cross window, a loggia of slots under the arched frieze. */
function slimTower(b: BuildingTools, [x0, z0, x1, z1]: number[], from: [number, number, number, number]) {
  const sides: Skin[] = [skin([x1, z0], [x0, z0], true, true), skin([x0, z0], [x0, z1], true, true), skin([x0, z1], [x1, z1], true, true), skin([x1, z1], [x1, z0], true, true)];
  for (const [side, F] of sides.entries()) {
    const lo = from[side], m = F.len / 2, slots = [-1, 0, 1].flatMap(i => [hole(m + i * 1.5, 24.9, 0.62, 1.7), hole(m + i * 1.5, 26.9, 0.62, 1.2)]);
    const steps = [5.7, 11.6].flatMap((y, k) => [-1, 0, 1].map(i => hole(m + i * 0.52, y + (i + 1) * 0.3 * (k ? 1 : -1) + (k ? 0 : 0.6), 0.34, 1.1))), big = hole(m, 17.2, 2.7, 3.5);
    if (lo > 25) { cutWall(b, F, rect(F, lo, SLIM - 0.1), [], BRICK); archedFrieze(b, F, 29.1, 6); eaves(b, F, SLIM); continue; }
    cutWall(b, F, rect(F, lo, SLIM - 0.1), [...slots, ...steps, big].filter(o => o.y > lo), BRICK);
    if (big.y > lo) { cross(b, F, big, {lights: 3, transom: 0.35}); tympanum(b, F, m, 21.1, 0.9); }
    for (const o of steps) if (o.y > lo) { slab(b, F.f, o.t, o.y - 0.16, 0.5, 0.16, 0.1, PALE, 0, true); slab(b, F.f, o.t, o.top, 0.5, 0.16, 0.1, PALE, 0, true); }
    if (lo < 0) plinth(b, F, [], 2.6);
    // the loggia: slim shafts from the belt to the frieze
    for (const i of [-1.5, -0.5, 0.5, 1.5]) slab(b, F.f, m + i * 1.5, 23.2, 0.3, 6, 0.2, TILE_DARK);
    for (const y of [24.55, 28.3]) slab(b, F.f, m, y, 5, 0.2, 0.12, PALE);
    bands(b, F, [4.3, 9.4, 14.4, 19.2].filter(y => y > lo), [{t: m, w: 3.3, y: 16.5, top: 21}]);
    for (const y of [16.3, 22.6]) if (y > lo) bands(b, F, [y], [], {h: 0.3, d: 0.18});
    for (const d of [1, -1] as const) if (lo < 22) quoin(b, F, d, lo, 22.6);
    archedFrieze(b, F, 29.1, 6);
    eaves(b, F, SLIM);
  }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2 + 0.45, hz = (z1 - z0) / 2 + 0.45;
  frustum(b, cx, cz, [hx, hz, SLIM + 0.1], [1.5, 1.5, 41.5]);
  for (const s of [-1, 1]) { crest(b, [cx - 1.4, 41.5, cz + s * 1.4], [cx + 1.4, 41.5, cz + s * 1.4], 0.9); crest(b, [cx + s * 1.4, 41.5, cz - 1.4], [cx + s * 1.4, 41.5, cz + 1.4], 0.9); finial(b, cx + s * 1.4, 41.5, cz + s * 1.4, 4); }
}

/** One of the two great towers on the Stadhouderskade. `clock`: the left one carries the dial, the right one a stone dormer. */
function greatTower(b: BuildingTools, [x0, z0, x1, z1]: number[], clock: boolean) {
  const front = skin([x0, z1], [x1, z1], true, true), m = front.len / 2;
  const great = arched(m, 10.95, 4.9, 10.2), trio = [-1, 0, 1].map(i => arched(m + i * 3, 26.75, 1.75, 4.05)), small = hole(m, 7.15, 2.7, 1.75), door = hole(m, 0.5, 3.2, 3.7, {depth: 0.25, back: 'dark'});
  cutWall(b, front, rect(front, FOOT, TOWER - 0.1), [great, ...trio, small, door], BRICK);
  greatWindow(b, front, great);
  for (const o of trio) {
    cross(b, front, {...o, top: 29.6}, {transom: 0.5, frame: 0});
    ringHead(b, front, o.t, o.top - o.w / 2, o.w / 2);
    for (const s of [-1, 1]) slab(b, front.f, o.t + s * (o.w / 2 + 0.13), o.y, 0.26, o.top - o.w / 2 - o.y, 0.12, RELIEF);
  }
  cross(b, front, small, {lights: 2, transom: 0});
  poly(b, front.f, m, 9.15, [[-2, 0], [2, 0], [0, 1.15]], 0.32, PALE);
  poly(b, front.f, m, 9.27, [[-1.35, 0], [1.35, 0], [0, 0.75]], 0.42, RELIEF);
  slab(b, front.f, m, FOOT, 3.6, 0.5 - FOOT, 0.7, PLINTH);
  // the entrance: grey stone foot, statues either side of the doors, the glass roof on iron posts
  const wide = (front.len - 3.2) / 2;
  for (const s of [-1, 1]) {
    const t = m + s * (1.6 + wide / 2);
    slab(b, front.f, t, FOOT, wide, 4.4 - FOOT, 0.26, PLINTH, -0.1);
    slab(b, front.f, m + s * 2.3, 0.5, 0.75, 1.2, 0.5, PALE);
    statue(b, front, m + s * 2.3, 1.7, 0.3, 1.05, PALE);
    for (const k of [1.05, 0.62]) b.add(new T.CylinderGeometry(0.09, 0.12, 5.6, 7), DOOR, ...at(front, m + s * front.len * k * 0.42, 3.1, 2.6));
    slab(b, front.f, m + s * 0.8, 0.5, 1.35, 3.1, 0.14, DOOR, -0.25);
    slab(b, front.f, m + s * 0.8, 1.5, 0.8, 1.9, 0.2, 'glass', -0.25);
  }
  slab(b, front.f, m, 4.25, front.len, 0.25, 0.26, PALE);
  const L = 4.95;
  addPolys(b, front.f, [{pts: [[m - L, 5.9, 3], [m + L, 5.9, 3], [m + L - 0.6, 6.75, 0.02], [m - L + 0.6, 6.75, 0.02]]}, {pts: [[m - L, 5.84, 3], [m - L + 0.6, 6.69, 0.02], [m + L - 0.6, 6.69, 0.02], [m + L, 5.84, 3]]}], 'canopyGlass');
  slab(b, front.f, m, 5.72, 2 * L, 0.22, 0.14, 'copper', 2.95);
  for (let i = 0; i <= 10; i++) { const t = m - L + 0.3 + (2 * L - 0.6) * i / 10; put(b, front.f, new T.BoxGeometry(0.07, 0.1, 3.12).rotateX(Math.atan2(0.85, 2.98)), t, 6.38, 1.5, 'copper'); }
  for (let i = 0; i < 5; i++) relief(b, front, m + (i - 2) * 1.62, 23.45, 1.2, 2.55, 1, {field: TILE_DARK});

  const outer = clock ? skin([x0, z0], [x0, z1], true, true) : skin([x1, z1], [x1, z0], true, true), inner = clock ? skin([x1, z1], [x1, z0], true, true) : skin([x0, z0], [x0, z1], true, true), back = skin([x1, z0], [x0, z0], true, true);
  // the outer side stands clear of the wing for its first six metres
  const o1 = outer.at(z1 - 3.1), o2 = outer.at(z1 - 7), wins = [hole(o1, LOW.sill + 0.9, 2.3, LOW.h), hole(o1, HIGH.sill, 2.3, HIGH.h)], tops = [o1, o2].map(t => arched(t, 26.95, 1.75, 3.85));
  cutWall(b, outer, rect(outer, FOOT, TOWER - 0.1), [...wins, ...tops], BRICK);
  for (const w of wins) { cross(b, outer, w); if (w.y > 9) tympanum(b, outer, w.t, w.top + 0.45, TYM); }
  for (const o of tops) { cross(b, outer, {...o, top: 29.6}, {transom: 0.5, frame: 0}); ringHead(b, outer, o.t, o.top - o.w / 2, o.w / 2); }
  slab(b, outer.f, outer.at(z1 - 3), FOOT, 6.4, 4.4 - FOOT, 0.26, PLINTH, -0.1);
  cutWall(b, inner, rect(inner, 20, TOWER - 0.1), [], BRICK);
  cutWall(b, back, rect(back, 24, TOWER - 0.1), [], BRICK);
  eaves(b, back, TOWER);
  for (const F of [front, outer, inner]) {
    const lo = F === inner ? 20 : FOOT, isFront = F === front;
    const cuts = isFront ? [{t: m, w: 6.2, y: 10.7, top: 21.9}, ...trio.map(o => ({t: o.t, w: 2.4, y: 26.5, top: 30})), {t: m, w: 3.4, y: 7, top: 10.4}] : F === outer ? [...wins.map(w => ({t: w.t, w: 2.8, y: w.y - 0.2, top: w.top + 0.3})), ...tops.map(o => ({t: o.t, w: 2, y: 26.7, top: 30})), {t: o1, w: 3, y: 16, top: 17.8}] : [];
    bands(b, F, [7.3, 13.3, 15.5, 18.1, 20.2, 28.2, 29.6].filter(y => y > lo), cuts);
    for (const y of [10.4, 22.75, 26.25]) if (y > lo) bands(b, F, [y], [], {h: 0.32, d: 0.2});
    if (lo < 10) bands(b, F, [9.75], isFront ? [{t: m, w: 4.2, y: 9, top: 11}] : [], {h: 0.6, c: RELIEF, d: 0.08});
    for (const d of [1, -1] as const) if (lo < 10 ? (isFront || (F === outer && (clock ? d < 0 : d > 0))) : true) quoin(b, F, d, lo, TOWER - 1);
    archedFrieze(b, F, 31.45, F === front ? 9 : 12);
    eaves(b, F, TOWER);
  }

  // the roof in three stages with a ledge at each, then the spire
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, k = (z1 - z0) / (x1 - x0), stage = (y0: number, h0: number, y1: number, h1: number) => frustum(b, cx, cz, [h0, h0 * k, y0], [h1, h1 * k, y1]);
  stage(TOWER + 0.05, hx + 0.4, 37.6, hx - 0.75);
  stage(37.4, hx - 0.7, 37.6, hx - 0.45); stage(37.6, hx - 0.45, 37.85, hx - 0.45);
  stage(37.85, hx - 0.85, 44.8, 2.35);
  stage(44.5, 2.42, 44.7, 2.65); stage(44.7, 2.65, 45.05, 2.65);
  stage(45.05, 2.2, 49.4, 0.75);
  stage(49.4, 0.75, 54, 0.12);
  finial(b, cx, 53.4, cz, 4.8);
  for (const s of [-1, 1]) for (const q of [-1, 1]) finial(b, cx + s * 2.4, 45, cz + q * 2.4 * k, 1.6);
  for (const s of [-1, 1]) lucarne(b, front, m + s * 1.6, 40.4, -SKIN - 3.6);
  lucarne(b, front, m, 46.2, -SKIN - 5.1);
  for (const F of [outer, inner]) for (const s of [-1, 1]) lucarne(b, F, F.len / 2 + s * 2, 40.4, -SKIN - 2.7);
  if (clock) {
    slab(b, front.f, m, TOWER, 3.1, 4.3, 2.4, 'greyBrick', -2.6);
    slab(b, front.f, m, TOWER + 4.3, 3.6, 0.3, 2.7, 'greyBrick', -2.7);
    disc(b, front.f, m, TOWER + 2.75, 1.25, 0.12, 'paintBlack', -0.2);
    ringSlab(b, front.f, m, TOWER + 2.75, 1.05, 1.3, 0.1, 'gold', -0.1, 12);
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; put(b, front.f, new T.BoxGeometry(0.1, 0.24, 0.06).rotateZ(-a), m + 0.86 * Math.sin(a), TOWER + 2.75 + 0.86 * Math.cos(a), -0.05, 'gold'); }
    for (const [a, l] of [[0.5, 0.6], [2.6, 0.85]]) put(b, front.f, new T.BoxGeometry(0.1, l, 0.06).translate(0, l / 2, 0).rotateZ(-a), m, TOWER + 2.75, -0.04, 'gold');
    for (const s of [-1, 1]) { slab(b, front.f, m + s * 0.5, TOWER + 0.2, 0.7, 1.1, 0.1, 'paintBlack', -0.2); slab(b, front.f, m + s * 1.5, TOWER, 0.26, 5.6, 0.3, 'greyBrick', -0.3); }
    poly(b, front.f, m, TOWER + 4.6, [[-1.3, 0], [1.3, 0], [0, 1.9]], 0.6, 'greyBrick', -1);
    finial(b, ...at(front, m, TOWER + 6.3, -0.7), 1.6);
  } else dormer(b, front, m, TOWER, {w: 3.5, wall: 3.1, rise: 3.1, deep: 2.6, sill: 1.1});
}

/** Rounded stone head over a window. */
function ringHead(b: BuildingTools, F: FR, t: number, y: number, r: number) {
  archBand(b, F.f, t, y, r, r + 0.3, 0.16, PALE);
  slab(b, F.f, t, y - 0.35, 2 * r, 0.16, 0.16, RELIEF, -0.25);
}

/** Small roof light with a pointed cap, standing in a slope `out` metres from the wall plane. */
function lucarne(b: BuildingTools, F: FR, t: number, y: number, out: number) {
  slab(b, F.f, t, y, 0.75, 0.95, 1.4, 'greyBrick', out);
  slab(b, F.f, t, y + 0.2, 0.42, 0.6, 1.5, PALE, out);
  put(b, F.f, new T.ConeGeometry(0.72, 1.3, 4).rotateY(Math.PI / 4), t, y + 1.55, out + 1, SLATE);
}

const at = (F: FR, t: number, y: number, o: number): [number, number, number] => [F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * o, y, F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * o];

/** A draped figure of `h` times life size with its foot at y. */
function statue(b: BuildingTools, F: FR, t: number, y: number, out: number, h: number, c: Col) {
  const g = new T.LatheGeometry([[0.3, 0], [0.27, 0.35], [0.2, 0.95], [0.27, 1.35], [0.1, 1.5], [0.08, 1.56]].map(p => new T.Vector2(p[0] * h, p[1] * h)), 7).scale(1, 1, 0.75);
  put(b, F.f, g, t, y, out, c);
  put(b, F.f, new T.IcosahedronGeometry(0.15 * h, 0).scale(1, 1.2, 1), t, y + 1.68 * h, out + 0.02, c);
  for (const s of [-1, 1]) put(b, F.f, new T.CylinderGeometry(0.06 * h, 0.08 * h, 0.62 * h, 5, 1, true).rotateX(-0.45).rotateZ(s * 0.25), t + s * 0.25 * h, y + 1.1 * h, out + 0.14 * h, c);
}

/** The front between the towers: arches of the passage, the long relief, the middle window and its gable with the angel of victory. */
function passageFront(b: BuildingTools) {
  const F = skin([-9.95, 58.5], [9.5, 58.5]), t = (x: number) => F.at(x), side = [-7.25, 7.25];
  const mouths = [{x: -7.25, r: 1.4, spring: 4.95, rise: 1.4}, {x: 0, r: 4.25, spring: 4.6, rise: 2.75}, {x: 7.25, r: 1.4, spring: 4.95, rise: 1.4}];
  // the arched mouths are notches in the outline, open down to the paving
  const outline: Pt[] = [[0, FOOT]];
  for (const o of mouths) { outline.push([t(o.x) - o.r, FOOT]); for (let i = 0; i <= 14; i++) { const a = Math.PI * (1 - i / 14); outline.push([t(o.x) + o.r * Math.cos(a), o.spring + o.rise * Math.sin(a)]); } outline.push([t(o.x) + o.r, FOOT]); }
  outline.push([F.len, FOOT], [F.len, 23.9], [0, 23.9]);
  const great = arched(t(0), 10.95, 4.9, 10.2), sides = side.map(x => hole(t(x), 10.95, 2.25, 4.6));
  cutWall(b, F, outline, [great, ...sides], BRICK);
  poly(b, F.f, 0, 0, [...outline.slice(0, -2), [F.len, OPENING - 0.1], [0, OPENING - 0.1]], 0.3, PLINTH, -0.65);
  for (const o of mouths) {
    const arc = (r: number, e: number): Pt[] => Array.from({length: 15}, (_, i) => [(o.r + r) * Math.cos(Math.PI * i / 14), (o.rise + e) * Math.sin(Math.PI * i / 14)]);
    poly(b, F.f, t(o.x), o.spring, [...arc(0.42, 0.42), ...arc(0, 0).reverse()], 0.16, PALE);
    poly(b, F.f, t(o.x), o.spring, [...arc(0.66, 0.66), ...arc(0.42, 0.42).reverse()], 0.28, PALE);
    // the glazed heads: an iron grid, and the pair of arches the middle opening really has
    poly(b, F.f, t(o.x), o.spring, arc(-0.02, -0.02), 0.05, 'greyBrick', -0.4);
    const n = o.r > 3 ? 14 : 5;
    for (let i = 1; i < n; i++) { const x = -o.r + 2 * o.r * i / n; slab(b, F.f, t(o.x) + x, o.spring, 0.06, o.rise * Math.sqrt(1 - (x / o.r) ** 2) - 0.03, 0.16, IRON, -0.4); }
    for (const h of [0.02, o.rise * 0.36, o.rise * 0.68]) slab(b, F.f, t(o.x), o.spring + h, 2 * o.r * Math.sqrt(1 - (h / o.rise) ** 2) - 0.1, 0.09, 0.18, IRON, -0.4);
    if (o.r > 3) for (const s of [-1, 1]) {
      const half = (r: number): Pt[] => Array.from({length: 13}, (_, i) => [r * Math.cos(Math.PI * i / 12), r * Math.sin(Math.PI * i / 12)]);
      poly(b, F.f, s * 2.05 + t(0), o.spring, [...half(1.98), ...half(1.6).reverse()], 0.34, PALE, -0.4);
    }
    for (const s of [-1, 1]) { slab(b, F.f, t(o.x) + s * (o.r + 0.33), FOOT, 0.66, o.spring - FOOT, 0.28, PALE); slab(b, F.f, t(o.x) + s * (o.r + 0.33), o.spring - 0.3, 0.86, 0.32, 0.4, PALE); }
  }
  greatWindow(b, F, great);
  sides.forEach((w, i) => {
    cross(b, F, w); tympanum(b, F, w.t, 16.05, TYM);
    relief(b, F, w.t, 18, 3, 2, 5);
    poly(b, F.f, w.t, 20.05, [[-1.7, 0], [1.7, 0], [0, 1.25]], 0.3, PALE);
    relief(b, F, w.t, 8.2, 2.9, 2, 5);
    dormerless(b, F, t(side[i]));
  });
  relief(b, F, t(0), 8.2, 8, 2, 14);
  bands(b, F, [7.75], mouths.slice(1, 2).map(o => ({t: t(o.x), w: 5.5, y: 7, top: 8})), {h: 0.3, c: RELIEF, d: 0.1});
  bands(b, F, [10.45], [], {h: 0.35, d: 0.22});
  bands(b, F, [13.2, 15.4, 18.1, 20.2], [{t: t(0), w: 6.2, y: 10.7, top: 21.9}, ...sides.map(w => ({t: w.t, w: 3.4, y: 10.7, top: 21.4}))]);
  bands(b, F, [22.6], [], {h: 0.5, c: RELIEF, d: 0.1});
  // striped shafts with a statue under a canopy, going up past the eaves
  for (const x of [-4.95, 4.95]) {
    slab(b, F.f, t(x), FOOT, 0.9, 10.6 - FOOT, 0.5, BRICK);
    for (let y = 0.4; y < 10.4; y += 0.9) slab(b, F.f, t(x), y, 1, 0.42, 0.56, PALE);
    slab(b, F.f, t(x), 10.6, 1.05, 0.5, 0.75, PALE);
    statue(b, F, t(x), 11.1, 0.42, 1.15, PALE);
    slab(b, F.f, t(x), 13.6, 0.85, 0.4, 0.75, PALE);
    slab(b, F.f, t(x), 14, 0.55, 8.9, 0.32, PALE);
    put(b, F.f, new T.ConeGeometry(0.42, 1.7, 4).rotateY(Math.PI / 4), t(x), 16.4, 0.42, PALE);
    slab(b, F.f, t(x), 23.6, 1.1, 1.2, 0.7, PALE, -0.3);
    statue(b, F, t(x), 24.8, 0.05, 0.95, PALE);
  }
  for (const [a, c] of [[0, t(-5.5)], [t(5.5), F.len]]) eaves(b, F, 24, a, c);
  // the gable
  const G = 4.3, wins = [-1.75, 1.75].map(x => arched(t(x), 26.3, 0.85, 2.3));
  cutWall(b, F, [[t(-G), 23.9], [t(G), 23.9], [t(G), 25.4], [t(0), 32.2], [t(-G), 25.4]], wins, BRICK);
  for (const w of wins) cross(b, F, {...w, top: 28.2}, {transom: 0.5, frame: 0.12, lights: 1});
  for (const x of [-0.6, 0.6]) relief(b, F, t(x), 26.3, 0.9, 2.3, 1, {field: TILE_DARK});
  for (let i = 0; i < 6; i++) relief(b, F, t((i - 2.5) * 1.18), 23.85, 0.95, 2.15, 1, {field: TILE_DARK});
  medallion(b, F, t(0), 29.7, 0.85);
  for (const s of [-1, 1]) {
    put(b, F.f, new T.BoxGeometry(Math.hypot(G, 6.8) + 0.2, 0.26, 0.7).rotateZ(-s * Math.atan2(6.8, G)), t(s * G / 2), 28.92, -0.12, PALE);
    slab(b, F.f, t(s * (G + 0.02)), 25.1, 0.9, 0.4, 0.8, PALE, -0.45);
    // the saddle roof behind it, running into the slates
    const e = t(s * G), q: [number, number, number][] = [[e, 25.2, -0.15], [t(0), 32, -0.15], [t(0), 32, -7], [e, 25.2, -7]];
    addPolys(b, F.f, [{pts: s > 0 ? q : [...q].reverse()}], SLATE);
    slab(b, F.f, t(s * (G - 0.07)), 23.9, 0.14, 1.4, 6, BRICK, -6.2);
  }
  slab(b, F.f, t(0), 32.1, 0.55, 0.75, 0.55, PALE, -0.4);
  angel(b, F, t(0), 32.85);
  for (const x of [-7.6, 7.6]) lucarne(b, F, t(x), 26.6, -SKIN - 2.9);
  for (const [a, c] of [[-9.7, -1.5], [1.5, 9.3]]) crest(b, [a, 32, 51.7], [c, 32, 51.7]);
}
const dormerless = (b: BuildingTools, F: FR, t: number) => slab(b, F.f, t, 17.75, 3.1, 0.22, 0.24, PALE);

/** Victory in green bronze: a striding draped figure with raised wreaths and two wings. */
function angel(b: BuildingTools, F: FR, t: number, y: number) {
  const c: Col = 'copper';
  statue(b, F, t, y, -0.15, 1.35, c);
  for (const s of [-1, 1]) {
    poly(b, F.f, t, y, ([[0.12, 1.4], [0.55, 2.35], [1.05, 2.95], [1.15, 2.3], [0.8, 1.35], [0.3, 1.05]] as Pt[]).map((p): Pt => [p[0] * s, p[1]]).sort(() => 0).reduce<Pt[]>((o, p) => s > 0 ? [p, ...o] : [...o, p], []), 0.12, c, -0.35);
    put(b, F.f, new T.CylinderGeometry(0.07, 0.09, 1.1, 6).translate(0, 0.55, 0).rotateZ(-s * 0.75), t + s * 0.25, y + 1.75, 0, c);
    put(b, F.f, new T.TorusGeometry(0.28, 0.06, 5, 10), t + s * 1.05, y + 2.75, 0, c);
  }
}

/** The passage inside: a nave between round columns, ribs across it, and arched windows into the two courtyards. */
function passageInside(b: BuildingTools) {
  const across: FR = {f: {origin: [0, 0], tangent: [1, 0], n: [0, 1]}, len: 0};
  // a rib seen from both sides, with its underside
  const rib = (cx: number, z: number, r: number, y: number, rise: number, th: number, d: number) => {
    const n = 7, p = (q: number, i: number, o: number): [number, number, number] => [cx + (r + q) * Math.cos(Math.PI * i / n), y + (rise + q) * Math.sin(Math.PI * i / n), z + o];
    addPolys(b, across.f, Array.from({length: n}, (_, i) => [
      {pts: [p(0, i, d / 2), p(th, i, d / 2), p(th, i + 1, d / 2), p(0, i + 1, d / 2)]}, {pts: [p(th, i, -d / 2), p(0, i, -d / 2), p(0, i + 1, -d / 2), p(th, i + 1, -d / 2)]},
      {pts: [p(0, i, -d / 2), p(0, i, d / 2), p(0, i + 1, d / 2), p(0, i + 1, -d / 2)]}, {pts: [p(th, i, d / 2), p(th, i, -d / 2), p(th, i + 1, -d / 2), p(th, i + 1, d / 2)]}]).flat(), RELIEF);
  };
  for (let i = 0; i < 9; i++) {
    const z = -12.5 + i * 8;
    for (const s of [-1, 1]) {
      const x = s * 4.75;
      b.add(new T.CylinderGeometry(0.42, 0.42, 4.6, 8, 1, true), PALE, x, 2.3, z);
      b.add(new T.CylinderGeometry(0.72, 0.45, 0.5, 8), PALE, x, 4.85, z);
      b.add(new T.CylinderGeometry(0.62, 0.7, 1.9, 8), PLINTH, x, FOOT + 0.95 + 0.4, z);
      b.add(new T.BoxGeometry(0.75, OPENING - 5.05, 0.75), BRICK, x, (OPENING + 5.05) / 2, z);
      rib(s * 6.75, z, 1.55, 5.1, 1.9, 0.3, 0.5);
    }
    rib(0, z, 4.3, 5.1, 2.95, 0.38, 0.7);
  }
  // lamps down the middle
  for (let i = 0; i < 7; i++) { b.add(new T.CylinderGeometry(0.03, 0.03, 1.1, 5), IRON, 0, 7.9, -8 + i * 10.3); b.add(new T.CylinderGeometry(0.55, 0.55, 0.08, 10), IRON, 0, 7.35, -8 + i * 10.3); }
  // the walls to the courtyards
  for (const s of [-1, 1]) {
    const F = s < 0 ? skin([-8.42, 34], [-8.42, 5]) : skin([8.5, 5], [8.5, 34]);
    const wins = Array.from({length: 5}, (_, i) => arched(F.len * (i + 0.5) / 5, 1.4, 3.4, 5.6, {depth: 0.25, back: LIGHT}));
    const G: FR = {f: F.f, len: F.len};
    cutWall(b, G, rect(G, FOOT, OPENING - 0.05), wins, BRICK);
    for (const w of wins) {
      ringHead(b, G, w.t, w.top - w.w / 2, w.w / 2);
      slab(b, G.f, w.t, w.y, 0.1, w.top - w.y - 0.05, 0.12, IRON, -0.22);
      for (const y of [2.5, 3.6, 4.7, 5.6]) slab(b, G.f, w.t, y, 2 * (y > 5.3 ? 1.65 : 1.7), 0.08, 0.1, IRON, -0.22);
    }
  }
}

/** The Museumplein end of the passage: one great arch between two small ones, reliefs, a banner and gilt figures on the parapet. */
function portal(b: BuildingTools) {
  const F = skin([10.35, -21.45], [-10.3, -21.45], true, true), m = F.len / 2, top = 17;
  const mouths = [{t: m - 7.2, r: 1.55, spring: 5}, {t: m, r: 4.15, spring: 5}, {t: m + 7.2, r: 1.55, spring: 5}], outline: Pt[] = [[0, FOOT]];
  for (const o of mouths) { outline.push([o.t - o.r, FOOT]); for (let i = 0; i <= 16; i++) { const a = Math.PI * (1 - i / 16); outline.push([o.t + o.r * Math.cos(a), o.spring + o.r * Math.sin(a)]); } outline.push([o.t + o.r, FOOT]); }
  outline.push([F.len, FOOT], [F.len, top], [0, top]);
  cutWall(b, F, outline, [], BRICK);
  poly(b, F.f, 0, 0, [...outline.slice(0, -2), [F.len, 9.6], [0, 9.6]].map((p): Pt => [Math.min(F.len - 0.5, Math.max(0.5, p[0])), p[1]]), 0.9, PLINTH, -1.25);
  const arc = (r: number): Pt[] => Array.from({length: 17}, (_, i) => [r * Math.cos(Math.PI * i / 16), r * Math.sin(Math.PI * i / 16)]);
  for (const o of mouths) {
    poly(b, F.f, o.t, o.spring, [...arc(o.r + (o.r > 3 ? 0.75 : 0.5)), ...arc(o.r).reverse()], 0.2, PALE);
    for (const s of [-1, 1]) slab(b, F.f, o.t + s * (o.r + 0.3), FOOT, 0.6, o.spring - FOOT, 0.24, PLINTH);
    slab(b, F.f, o.t - o.r - 0.3, o.spring - 0.25, 0.8, 0.28, 0.36, PALE); slab(b, F.f, o.t + o.r + 0.3, o.spring - 0.25, 0.8, 0.28, 0.36, PALE);
  }
  for (const s of [-1, 1]) {
    const t = m + s * 5.05, c = m + s * 7.35, e = s < 0 ? 0.5 : F.len - 0.5;
    for (const [q, w, d] of [[t, 0.95, 0.55], [e, 1, 0.35]]) {
      slab(b, F.f, q, 9.3, w, 9.1, d, BRICK);
      for (let y = 9.4; y < 18; y += 1) slab(b, F.f, q, y, w + 0.1, 0.5, d + 0.07, PALE);
      slab(b, F.f, q, 18.3, w + 0.35, 0.35, d + 0.35, PALE, -0.15);
      statue(b, F, q, 18.65, 0.2, 1.15, 'gold');
    }
    // the figure in its canopy beside the great arch
    slab(b, F.f, t, FOOT, 1.05, 6.2 - FOOT, 0.6, PLINTH);
    statue(b, F, t, 6.25, 0.38, 1.05, PALE);
    slab(b, F.f, t, 8.25, 0.9, 0.35, 0.8, PALE);
    put(b, F.f, new T.ConeGeometry(0.5, 1.9, 4).rotateY(Math.PI / 4), t, 9.5, 0.45, PALE);
    // arched relief, the panel with garlands under it
    const head = (r: number, h: number): Pt[] => [[r, 0], ...Array.from({length: 9}, (_, i): Pt => [r * Math.cos(Math.PI * i / 8), h + r * Math.sin(Math.PI * i / 8)]), [-r, 0]];
    poly(b, F.f, c, 10.75, head(1.35, 2.35), 0.12, PALE);
    poly(b, F.f, c, 10.95, head(1.08, 2.15), 0.21, RELIEF);
    for (let i = 0; i < 6; i++) put(b, F.f, new T.IcosahedronGeometry(0.3, 0).scale(1, 1.2, 0.4), c + (i % 2 ? 0.45 : -0.45), 11.5 + Math.floor(i / 2) * 0.85, 0.22, PALE);
    relief(b, F, c, 8.4, 2.5, 1.2, 3);
    slab(b, F.f, m + s * 3.6, 8.9, 0.85, 0.75, 0.16, PALE);
    // balustrade
    slab(b, F.f, c, 16.35, 3.4, 0.25, 0.22, PALE); slab(b, F.f, c, 17.35, 3.4, 0.22, 0.25, PALE);
    for (let i = 0; i < 8; i++) slab(b, F.f, c - 1.5 + i * 3 / 7, 16.6, 0.16, 0.75, 0.16, PALE);
  }
  slab(b, F.f, m, top - 0.1, 9.2, 1.5, 0.3, PALE, -0.2);
  slab(b, F.f, m, 10.55, 7.6, 6.6, 0.1, PLINTH, 0.16);
  slab(b, F.f, m, 15.35, 7.6, 1.8, 0.05, 'red', 0.27);
  letters(b, F.f, 'RIJKS', m, 13.2, 0.29, 0.2, 0.05, 'paintBlack');
  letters(b, F.f, 'MUSEUM', m, 11.3, 0.29, 0.2, 0.05, 'paintBlack');
  bands(b, F, [10.15], [], {h: 0.3, d: 0.14}); bands(b, F, [15.2, 12.8], [{t: m, w: 8, y: 10, top: 18}, ...[-1, 1].map(s => ({t: m + s * 7.35, w: 2.9, y: 10, top: 14.9}))]);
  bands(b, F, [7.6], [{t: m, w: 9.2, y: 5, top: 10}], {h: 0.4, c: RELIEF, d: 0.09});
  for (const S of [skin([10.35, -11.95], [10.35, -21.45], false, true), skin([-10.3, -21.45], [-10.3, -11.95], true)]) {
    cutWall(b, S, rect(S, FOOT, top), [], BRICK);
    bands(b, S, [5, 7.4, 10.15, 12.8, 15.2], []); plinth(b, S, [], 3); slab(b, S.f, S.len / 2, top - 0.05, S.len, 0.35, 0.3, PALE);
  }
}

/** A corner pavilion: three bays to the street, two and a gabled stair bay to the side, a cut-off hipped roof with cresting. */
function pavilion(b: BuildingTools, x0: number, x1: number, z1: number, s: -1 | 1) {
  const rows = [LOW, HIGH, THIRD], front = skin([x0, z1], [x1, z1], true, true), xo = s < 0 ? x0 : x1, xi = s < 0 ? x1 : x0, zs = 42.2, z0 = 34.8, stair = xo + s * 1.4;
  const ts = [-5.45, 0, 5.45].map(d => front.len / 2 + d);
  storeys(b, front, ts, rows, PAVILION); plinth(b, front, ts);
  const side = s < 0 ? skin([xo, zs], [xo, z1], false, true) : skin([xo, z1], [xo, zs], true, false), ss = [z1 - 3.6, z1 - 9.1].map(z => side.at(z));
  storeys(b, side, ss, rows, PAVILION); plinth(b, side, ss);
  const inner = s < 0 ? skin([xi, z1], [xi, 47.6], true, false) : skin([xi, 47.6], [xi, z1], false, true);
  cutWall(b, inner, rect(inner, FOOT, PAVILION - 0.1), [], BRICK); bands(b, inner, [...WING_BANDS, 10.45, 18.1, 21.2, 23.1], []); eaves(b, inner, PAVILION);
  for (const [F, d] of [[front, 1], [front, -1], [side, s < 0 ? -1 : 1], [inner, s < 0 ? 1 : -1]] as const) quoin(b, F, d, FOOT, PAVILION - 1);
  // the stair bay with its own gable
  b.box((xo + stair) / 2 - s * 0.3, FOOT, (z0 + zs) / 2, 2, 27.3 - 0.05, zs - z0 - 0.1, BRICK);
  const S = s < 0 ? skin([stair, z0], [stair, zs]) : skin([stair, zs], [stair, z0]), m = S.len / 2, apex = 33.8;
  const steps = [5.6, 10.6, 14.9, 19.4].flatMap(y => [-1, 0, 1].map(i => hole(m + i * 0.62, y + (1 - i * s) * 0.32, 0.42, 1.5))), door = hole(m, -0.9, 1.7, 3.3, {back: DOOR}), top = hole(m, 26, 2.1, 3);
  cutWall(b, S, [[0, FOOT], [S.len, FOOT], [S.len, 27.6], [m, apex], [0, 27.6]], [...steps, door, top], BRICK);
  cross(b, S, top); tympanum(b, S, m, 29.45, 1.1);
  for (const o of steps) { slab(b, S.f, o.t, o.y - 0.16, 0.6, 0.16, 0.1, PALE); slab(b, S.f, o.t, o.top, 0.6, 0.16, 0.1, PALE); }
  poly(b, S.f, m, 2.5, [[-1.4, 0], [1.4, 0], [0, 1]], 0.25, PALE);
  bands(b, S, [8.2, 10.1, 13.8, 18.1, 21.4, 24.6], []);
  for (const e of [-1, 1]) {
    const h = m, r = apex - 27.6, wide = (S.len - 1.7) / 2;
    slab(b, S.f, m + e * (0.85 + wide / 2), FOOT, wide, 3.5 - FOOT, 0.16, PLINTH);
    put(b, S.f, new T.BoxGeometry(Math.hypot(h, r) + 0.25, 0.24, 0.6).rotateZ(-e * Math.atan2(r, h)), m + e * h / 2, 27.6 + r / 2 + 0.12, -0.1, PALE);
    quoin(b, S, e < 0 ? 1 : -1, FOOT, 27.3);
    close(b, S, e < 0 ? 0.06 : S.len - 0.06, FOOT, 27.55);
    const q: [number, number, number][] = [[m + e * h, 27.5, -0.2], [m, apex - 0.1, -0.2], [m, apex - 0.1, -9], [m + e * h, 27.5, -9]];
    addPolys(b, S.f, [{pts: e > 0 ? q : [...q].reverse()}], SLATE);
    slab(b, S.f, m + e * (h - 0.08), PAVILION - 0.3, 0.16, 1.85, 5, BRICK, -5.3);
  }
  finial(b, ...at(S, m, apex, -0.2), 1.6, PALE);
  // roof
  const zb = 34.75, cx = (x0 + x1) / 2, cz = (zb + z1) / 2, hx = (x1 - x0) / 2 + 0.4, hz = (z1 - zb) / 2 + 0.4;
  frustum(b, cx, cz, [hx, hz, PAVILION + 0.05], [2.9, 3.6, 38]);
  for (const e of [-1, 1]) { crest(b, [cx - 2.8, 38, cz + e * 3.5], [cx + 2.8, 38, cz + e * 3.5], 1); crest(b, [cx + e * 2.8, 38, cz - 3.5], [cx + e * 2.8, 38, cz + 3.5], 1); }
  finial(b, cx - s * 2.8, 38, cz + 3.5, 4, PALE);
  for (const t of ts) dormer(b, front, t, PAVILION, {w: 2.4, wall: 2.8, rise: 2.3, deep: 2.4});
  for (const t of ss) dormer(b, side, t, PAVILION, {w: 2.4, wall: 2.8, rise: 2.3, deep: 2.4});
  for (const d of [-2.7, 2.7]) lucarne(b, front, front.len / 2 + d, 31, -SKIN - 4);
  const back = skin([x1, zb], [x0, zb], true, true); eaves(b, back, PAVILION);
}

/** The east end towards the Hobbemastraat: three gabled bays of four storeys, and the plain end walls behind them. */
function eastBlock(b: BuildingTools) {
  const F = skin([67.5, -11.9], [67.5, -28.9], false, true), n = 3, ts = [0, 1, 2].map(i => F.len * (i + 0.5) / n), top = 20;
  const E = skin([67.5, -28.95], [49.55, -28.95], true, true), es = [0, 1, 2].map(i => E.len * (i + 0.5) / n);
  for (const [G, us] of [[F, ts], [E, es]] as const) {
    const wins = us.flatMap(t => [hole(t, LOW.sill + 0.5, 2.7, 4.2), hole(t, 11.4, 2.7, 2.1), hole(t, 14.6, 2.7, 3.2)]);
    cutWall(b, G, rect(G, FOOT, top - 0.1), wins, BRICK);
    for (const w of wins) cross(b, G, w, {transom: w.top - w.y > 3 ? 0.55 : 0});
    for (const t of us) { tympanum(b, G, t, 9.05, TYM); slab(b, G.f, t, 13.6, 3.2, 0.75, 0.1, RELIEF); dormer(b, G, t, top, {w: 4.7, wall: 2, rise: 3.6, deep: 5, lights: 3}); }
    for (let i = 1; i < n; i++) slab(b, G.f, G.len * i / n, 3.6, 0.36, 15.4, 0.16, PALE);
    bands(b, G, [6.6, 8.7, 12.4, 16.3, 18.1], wins.map(w => ({t: w.t, w: 3.4, y: w.y - 0.3, top: w.top + 0.3})));
    bands(b, G, [10.6], [], {h: 0.45, d: 0.14});
    plinth(b, G, G === E ? us.slice(0, 2) : us); eaves(b, G, top);
    quoin(b, G, -1, FOOT, top - 1);
  }
  quoin(b, E, 1, FOOT, top - 1);
  const I = skin([49.55, -28.95], [49.55, -10.6], true, false), it = [0, 1, 2, 3].map(i => I.len * (i + 0.5) / 4), wins = it.map(t => hole(t, 12.2, 2.2, 3.8));
  cutWall(b, I, rect(I, OPENING + 0.2, WING - 0.1), wins, BRICK); for (const w of wins) cross(b, I, w); bands(b, I, [10.4], []); eaves(b, I, WING);
}

/** The west end between the slim corner tower and the gallery. */
function westBlock(b: BuildingTools) {
  const F = skin([-49.65, -12.6], [-61.35, -12.6], true, false), ts = spread(F, 2, 3), S = skin([-49.65, -6.1], [-49.65, -12.6], false, true), st = [S.len / 2];
  storeys(b, F, ts, [LOW, HIGH], 24); plinth(b, F, ts);
  storeys(b, S, st, [LOW, HIGH], 24); plinth(b, S, st);
}

/** The Philips wing: the mapped plan at two storeys, with the tall stepped-gabled house on its street corner. */
function philipsWing(b: BuildingTools) {
  const box: Ring = [[43, -61], [70, -61], [70, -29.6], [43, -29.6], [43, -61]], EAVES = 9.4;
  const plan = polygonClipping.intersection(footprint.residualParentPolygons as unknown as MultiPolygon, [[box]] as MultiPolygon) as Ring[][];
  for (const rings of plan) {
    const ring = rings[0], n = ring.length - 1, area = ring.slice(0, -1).reduce((s, p, i) => s + p[0] * ring[i + 1][1] - ring[i + 1][0] * p[1], 0) / 2;
    if (Math.abs(area) < 20) continue;
    body(b, [rings], FOOT, EAVES);
    b.add(new T.ExtrudeGeometry(shape(rings), {depth: 0.3, bevelEnabled: false}).rotateX(Math.PI / 2).translate(0, EAVES + 0.4, 0), SLATE);
    // viewer's left to right goes round the plan with the wall on the far side
    const p = area > 0 ? [...ring.slice(0, n)].reverse() : ring.slice(0, n);
    for (let i = 0; i < n; i++) {
      const a = p[i] as Pt, c = p[(i + 1) % n] as Pt, len = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (len < 3.4) continue;
      const convex = (q: Pt, r: Pt, s: Pt) => (r[0] - q[0]) * (s[1] - r[1]) - (r[1] - q[1]) * (s[0] - r[0]) < 0;
      const F = skin(a, c, convex(p[(i + n - 1) % n] as Pt, a, c), convex(a, c, p[(i + 2) % n] as Pt)), ts = Array.from({length: Math.max(1, Math.floor(len / 4.4))}, (_, k, q = Math.max(1, Math.floor(len / 4.4))) => F.len * (k + 0.5) / q);
      const wins = ts.flatMap(t => [hole(t, 1.1, 1.9, 2.9), hole(t, 5.6, 1.9, 2.2)]);
      cutWall(b, F, rect(F, FOOT, EAVES), wins, BRICK);
      for (const w of wins) cross(b, F, w, {transom: 0.6});
      bands(b, F, [4.7], []); bands(b, F, [8.3], []); slab(b, F.f, F.len / 2, EAVES - 0.1, F.len, 0.4, 0.3, PALE); slab(b, F.f, F.len / 2, FOOT, F.len, 1, 0.12, PLINTH);
    }
  }
  const x0 = 55.5, x1 = 68.6, z0 = -54, z1 = -44.2, wall = 12.6, apex = 18, mid = (z0 + z1) / 2, d = (z1 - z0) / 2;
  b.box((x0 + x1) / 2, EAVES, mid, x1 - x0, wall - EAVES, z1 - z0, BRICK);
  for (const s of [-1, 1]) {
    const F: FR = {f: {origin: s > 0 ? [x0, z1] : [x1, z0], tangent: [s, 0], n: [0, s]}, len: x1 - x0};
    skylight(b, F, F.len / 2, F.len - 3, wall + 1, apex - 1, d - SKIN, wall, apex - wall);
    slab(b, F.f, F.len / 2, wall - 0.25, F.len, 0.3, 0.45, PALE);
  }
  poly(b, {origin: [x1, z1], tangent: [0, -1], n: [1, 0]}, d, 0, [[-d - 0.3, wall], [d + 0.3, wall], [0, apex + 0.15]], x1 - x0, SLATE, x0 - x1);
  for (const s of [-1, 1]) {
    const F: FR = {f: {origin: s > 0 ? [x1 + 0.4, z1] : [x0 - 0.05, z0], tangent: [0, -s], n: [s, 0]}, len: z1 - z0}, pts: Pt[] = [[0, EAVES], [F.len, EAVES]], n = 6, w = F.len / 2 / (n + 0.6), h = (apex + 0.7 - wall) / n;
    for (let i = 0; i < n; i++) pts.push([F.len - i * w, wall + (i + 0.5) * h], [F.len - (i + 1) * w, wall + (i + 0.5) * h]);
    for (let i = n; i > 0; i--) pts.push([i * w, wall + (i - 0.5) * h], [(i - 1) * w, wall + (i - 0.5) * h]);
    poly(b, F.f, 0, 0, pts, 0.45, BRICK, -0.45);
    for (const t of [-1.7, 1.7]) { slab(b, F.f, F.len / 2 + t, 11, 1.5, 2.3, 0.1, PALE); slab(b, F.f, F.len / 2 + t, 11.2, 1.1, 1.9, 0.2, IRON); }
    for (let i = 0; i <= n; i++) for (const e of i === n ? [0] : [-1, 1]) slab(b, F.f, F.len / 2 + e * (F.len / 2 - (i + 0.5) * w), wall + (i === n ? n - 0.5 : i + 0.5) * h, i === n ? 1.4 : w + 0.12, 0.16, 0.6, PALE, -0.52);
  }
  b.add(new T.CylinderGeometry(1.5, 1.5, 15 - FOOT, 8), BRICK, 57, (15 + FOOT) / 2, -40.6);
  b.add(new T.CylinderGeometry(1.75, 1.75, 0.4, 8), PALE, 57, 15.1, -40.6);
  b.add(new T.ConeGeometry(1.7, 3.6, 8), SLATE, 57, 17.1, -40.6);
}

export function buildRijksmuseum(_w: number, _d: number, tools: BuildingTools) {
  const b = {...tools, ...onFoot(tools, -FOOT), ...(tools.sign ? {sign: ((text, x, y, z, ...rest) => tools.sign(text, x, y - FOOT, z, ...rest)) as BuildingTools['sign']} : {})};
  mappedParts(b);
  const [ql, qr] = [footprint.parts[15].bounds, footprint.parts[14].bounds];
  greatTower(b, ql, true); greatTower(b, qr, false);
  passageFront(b); passageInside(b); portal(b);
  pavilion(b, -67.4, -49.8, 54.3, -1); pavilion(b, 49.5, 67.5, 54.9, 1);
  for (const [a, c] of [[[-49.45, 52.7], [-21.35, 52.7]], [[21.15, 53], [49.15, 53]]] as [Pt, Pt][]) {
    const F = skin(a, c), ts = spread(F, 5, 2.95);
    storeys(b, F, ts, [LOW, HIGH], WING); plinth(b, F, ts);
    for (const t of ts) dormer(b, F, t, WING, {w: 2.7, wall: 2.7, rise: 2.5, deep: 2.9, lights: 3});
    for (let i = 0; i < 4; i++) lucarne(b, F, (ts[i] + ts[i + 1]) / 2, 23.2, -SKIN - 3.3);
    crest(b, [a[0], 27, a[1] - 5], [c[0], 27, c[1] - 5]);
  }
  gallery(b, skin([-61.9, -4.35], [-61.9, 34.45]), 4, 6); gallery(b, skin([61.8, 34.45], [61.8, -4.05]), 4, 6.1);
  gallery(b, skin([49.55, -5.6], [21.35, -5.6]), 3, 5.2, true); gallery(b, skin([-21.35, -5.7], [-49.3, -5.7]), 3, 5.3);
  for (const s of [-1, 1]) { crest(b, [s * 55.8, 27, -4], [s * 55.8, 27, 34.4]); crest(b, [Math.min(s * 21.4, s * 49), 27, -0.4], [Math.max(s * 21.4, s * 49), 27, -0.4]); }
  crest(b, [-14, 32, -5.9], [14, 32, -5.9]);
  // 22 and 23 stand on the outer corners, 25 and 26 beside the portal
  for (const [i, from] of [[22, [FOOT, FOOT, 26, 26]], [23, [20.3, 26, 26, FOOT]], [25, [FOOT, FOOT, 26, 26]], [26, [FOOT, 26, 26, FOOT]]] as [number, [number, number, number, number]][]) slimTower(b, footprint.parts[i].bounds, from);
  eastBlock(b); westBlock(b); philipsWing(b);
}
