import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addPolys, type Col, type FR} from './modern-front-kit';
import {letters} from './nearbar-kit';
import {BRICK, IRON, PALE, PLINTH, SKIN, SLATE, archBand, arched, bands, crest, cross, cutWall, disc, frustum, hole, poly, put, quoin, relief, ringSlab, skin, slab, type Pt} from './monument-front-kit';

/**
 * Royal Concertgebouw (A.L. van Gendt, 1888) with Pi de Bruijn's glass foyer of 1988. The plan is the registered outline and the roof
 * heights are the height survey's planes (concertgebouw-footprints.json: hall eaves 18.9 and ridge 25.7 m, portico apex 22.3, pavilion
 * crowns 21.6). The fronts were read on 23 December 2026 off panoramas laid on each wall:
 *  - Van Baerlestraat front: TMX7316010203-002411_pano_0012_000343 and _000342 (11 January 2022);
 *  - Jan Willem Brouwersstraat side: TMX7316010203-001061_pano_0001_001258 and _001261 (17 January 2019);
 *  - foyer on the Concertgebouwplein: TMX7316010203-002118_pano_0000_004797 and _004794 (26 April 2021);
 *  - roofs, drum of the Small Hall and the round canopy behind it: aerial photograph of the national mapping service.
 * Coordinates: +z to the Van Baerlestraat, +x to the viewer's right from there; the hall's axis is x = 8.2. Not drawn: the banner over
 * the entrance (it changes every week), the composers' names, the pipes on the roof.
 */
const AXIS = 8.25, EAVES = 14.85, CREAM = PALE, GILT: Col = 'gold', PINK: Col = 'pink', STEEL: Col = 'greyBrick';

type Rect = [number, number, number, number]; // x0, z0, x1, z1
/** The four skins of a block, their faces on its outline: front (+z), east (+x), back, west. */
const faces = ([x0, z0, x1, z1]: Rect, free: [boolean, boolean, boolean, boolean] = [true, true, true, true]) => {
  const a = x0 + SKIN, c = x1 - SKIN, p = z0 + SKIN, q = z1 - SKIN; // free corners: front-left, front-right, back-right, back-left
  return {front: skin([a, q], [c, q], free[0], free[1]), east: skin([c, q], [c, p], free[1], free[2]), back: skin([c, p], [a, p], free[2], free[3]), west: skin([a, p], [a, q], free[3], free[0])};
};
const body = (b: BuildingTools, [x0, z0, x1, z1]: Rect, y0: number, y1: number, c: Col = BRICK) => b.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0 - 2 * SKIN, y1 - y0, z1 - z0 - 2 * SKIN, c);

type Top = 'gable' | 'arc' | 'crown';
type Bay = {t: number; top?: Top; /** two square lights in one frame below instead of a cross window */ pair?: boolean; low?: boolean; high?: boolean};

/** A window head on two brackets: a straight or a curved pediment, or the straight one with carving over it. */
function head(b: BuildingTools, F: FR, t: number, y: number, w: number, top: Top) {
  const h = w / 2 + 0.55;
  for (const s of [-1, 1]) { slab(b, F.f, t + s * (w / 2 + 0.22), 7.15, 0.34, y - 7.15, 0.14, CREAM, 0, 'post'); slab(b, F.f, t + s * (w / 2 + 0.22), y - 0.75, 0.36, 0.7, 0.34, CREAM); }
  slab(b, F.f, t, y - 0.36, w + 0.1, 0.36, 0.16, CREAM);
  slab(b, F.f, t, y, 2 * h, 0.2, 0.42, CREAM);
  if (top === 'arc') {
    const arc = (k: number): Pt[] => Array.from({length: 7}, (_, i): Pt => { const u = 1 - i / 3; return [u * h, k + 0.62 * (1 - u * u)]; });
    poly(b, F.f, t, y + 0.2, [...arc(0.2), [-h, 0], [h, 0]], 0.38, CREAM);
  } else {
    poly(b, F.f, t, y + 0.2, [[-h, 0], [h, 0], [h, 0.12], [0, 0.85], [-h, 0.12]], 0.38, CREAM);
    if (top === 'crown') for (const [dx, dy, r] of [[-0.45, 0.85, 0.3], [0.45, 0.85, 0.3], [0, 1.1, 0.4]]) put(b, F.f, new T.OctahedronGeometry(r).scale(1, 1.1, 0.6), t + dx, y + 0.1 + dy, 0.16, CREAM);
  }
}

/** Grey foot, five brick stripes, mouldings between the storeys, brick with two pale bands, frieze and cornice. */
function facade(b: BuildingTools, F: FR, bays: Bay[], o: {base?: number; corners?: ('left' | 'right')[]; pilasters?: number[]; eaves?: number} = {}) {
  const base = o.base ?? 0, top = o.eaves ?? EAVES, low = bays.filter(q => q.low !== false && base < 1), high = bays.filter(q => q.high !== false);
  const wins = [
    ...low.flatMap(q => q.pair ? [-1, 1].map(s => hole(q.t + s * 0.78, 2.75, 1, 1.6)) : [hole(q.t, 1.55, 1.5, 2.85)]),
    ...high.map(q => hole(q.t, 7.15, q.pair ? 1.9 : 1.55, 3.3)),
  ];
  cutWall(b, F, [[0, base], [F.len, base], [F.len, top - 0.1], [0, top - 0.1]], wins, BRICK);
  for (const w of wins) if (w.y < 5 && w.w === 1) slab(b, F.f, w.t, w.y, 0.06, 1.6, 0.1, CREAM, -0.25, true); else cross(b, F, w, {transom: 0.62, frame: 0.22});
  for (const q of low) if (q.pair) {
    for (const [y, h, d] of [[2.35, 0.4, 0.16], [4.35, 0.45, 0.16]]) slab(b, F.f, q.t, y, 3.3, h, d, CREAM);
    for (const dx of [-1.46, 0, 1.46]) slab(b, F.f, q.t + dx, 2.75, dx ? 0.38 : 0.5, 1.6, 0.16, CREAM, 0, 'post');
  }
  for (const q of high) head(b, F, q.t, 11.05, q.pair ? 1.9 : 1.55, q.top ?? 'gable');
  if (base < 1) {
    slab(b, F.f, F.len / 2, 0, F.len, 1.15, 0.14, 'concrete');
    bands(b, F, [1.15, 2.1, 3.05, 4.0], low.map(q => ({t: q.t, w: q.pair ? 3.3 : 2, y: q.pair ? 2.3 : 1.4, top: 4.7})), {h: 0.47, d: 0.06});
    slab(b, F.f, F.len / 2, 4.85, F.len, 0.62, 0.1, CREAM);
  }
  if (base < 7) {
    slab(b, F.f, F.len / 2, Math.max(base, 5.45), F.len, 0.2, 0.3, CREAM);
    slab(b, F.f, F.len / 2, 5.65, F.len, 1.3, 0.12, CREAM);
    slab(b, F.f, F.len / 2, 6.95, F.len, 0.2, 0.26, CREAM);
    for (const q of high) for (let i = -2; i <= 2; i++) slab(b, F.f, q.t + i * 0.36, 5.95, 0.17, 0.75, 0.2, CREAM, 0, 'post');
  }
  bands(b, F, [8.05, 9.55].filter(y => y > base), high.map(q => ({t: q.t, w: 2.7, y: 7, top: 12})), {h: 0.42, d: 0.07});
  slab(b, F.f, F.len / 2, 12.75, F.len, top - 1.75 - 12.75 + 0.35, 0.1, CREAM);
  for (const t of o.pilasters ?? []) {
    slab(b, F.f, t, 7.15, 0.72, 5.6, 0.2, CREAM, 0, 'post'); slab(b, F.f, t, 7.15, 0.85, 0.4, 0.28, CREAM);
    slab(b, F.f, t, 11.9, 0.95, 0.75, 0.34, CREAM); slab(b, F.f, t, 11.65, 0.8, 0.2, 0.28, CREAM);
  }
  for (const s of o.corners ?? []) quoin(b, F, s === 'left' ? 1 : -1, Math.max(1.15, base), 12.75, {w: 0.5});
  cornice(b, F.f, 0, F.len, top);
}

/** Main cornice: a row of dentils under a wide overhanging gutter. */
function cornice(b: BuildingTools, f: FR['f'], t0: number, t1: number, y: number, out = 0, dent = 0.62) {
  const m = (t0 + t1) / 2, w = t1 - t0, n = Math.round(w / dent);
  for (let i = 0; i < n; i++) slab(b, f, t0 + w * (i + 0.5) / n, y - 0.95, dent * 0.5, 0.34, 0.42, CREAM, out, true);
  slab(b, f, m, y - 0.62, w, 0.24, 0.62, CREAM, out);
  slab(b, f, m, y - 0.38, w + 0.4, 0.4, 0.9, CREAM, out);
}

/** Open balustrade of turned posts between piers. */
function balustrade(b: BuildingTools, f: FR['f'], t0: number, t1: number, y: number, out = 0, h = 0.85) {
  const w = t1 - t0, n = Math.max(1, Math.round(w / 2.8)), s = w / n;
  slab(b, f, (t0 + t1) / 2, y, w, 0.16, 0.32, CREAM, out); slab(b, f, (t0 + t1) / 2, y + h - 0.16, w, 0.16, 0.34, CREAM, out);
  for (let i = 0; i <= n; i++) slab(b, f, t0 + s * i, y, 0.42, h + 0.06, 0.4, CREAM, out - 0.02);
  for (let i = 0; i < n; i++) for (let k = 1; k < 7; k++) slab(b, f, t0 + s * i + s * k / 7, y + 0.16, 0.15, h - 0.3, 0.16, CREAM, out + 0.08, 'post');
}

/** Stone vase on a block. */
const vase = (b: BuildingTools, x: number, y: number, z: number, k = 1) => {
  b.add(new T.BoxGeometry(0.62 * k, 0.4 * k, 0.62 * k), CREAM, x, y + 0.2 * k, z);
  b.add(new T.LatheGeometry([[0.12, 0.4], [0.32, 0.8], [0.3, 1.15], [0.14, 1.45], [0.01, 1.7]].map(p => new T.Vector2(p[0] * k, p[1] * k)), 7), CREAM, x, y, z);
};

/** The slate roof of a corner pavilion: two stone dormers with louvred arches, vases on the corners, iron cresting with four spikes. */
function pavilionRoof(b: BuildingTools, [x0, z0, x1, z1]: Rect, sides: FR[]) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, top = 20;
  frustum(b, cx, cz, [hx, hz, EAVES - 0.05], [hx - 0.15, hz - 0.15, 15.35], CREAM);
  frustum(b, cx, cz, [hx - 0.35, hz - 0.35, 15.3], [1.75, 1.75 + (hz - hx), top]);
  const rx = 1.95, rz = 1.95 + hz - hx;
  frustum(b, cx, cz, [rx - 0.15, rz - 0.15, top - 0.25], [rx + 0.1, rz + 0.1, top + 0.12], CREAM);
  for (const s of [-1, 1]) {
    crest(b, [cx - rx, top + 0.12, cz + s * rz], [cx + rx, top + 0.12, cz + s * rz], 0.55); crest(b, [cx + s * rx, top + 0.12, cz - rz], [cx + s * rx, top + 0.12, cz + rz], 0.55);
    for (const q of [-1, 1]) { b.add(new T.CylinderGeometry(0.06, 0.1, 1.5, 5, 1, true), IRON, cx + s * rx, top + 0.85, cz + q * rz); b.add(new T.OctahedronGeometry(0.22), IRON, cx + s * rx, top + 1.6, cz + q * rz); vase(b, cx + s * (hx - 0.5), 15.3, cz + q * (hz - 0.5)); }
  }
  for (const F of sides) {
    const m = F.len / 2, g: FR = {f: {...F.f, origin: [F.f.origin[0] + F.f.tangent[0] * (m - 1.25), F.f.origin[1] + F.f.tangent[1] * (m - 1.25)]}, len: 2.5};
    cutWall(b, g, [[0, 15.3], [2.5, 15.3], [2.5, 18.1], [0, 18.1]], [arched(1.25, 15.75, 1.15, 1.95, {depth: 0.18, back: 'copper'})], CREAM);
    archBand(b, g.f, 1.25, 17.12, 0.58, 0.8, 0.14, CREAM);
    for (let y = 15.85; y < 17.5; y += 0.24) slab(b, g.f, 1.25, y, y > 17.1 ? 0.8 : 1.1, 0.07, 0.08, STEEL, -0.18, true);
    for (const s of [-1, 1]) { slab(b, g.f, 1.25 + s * 1, 15.3, 0.34, 2.7, 0.22, CREAM, 0, 'post'); slab(b, g.f, 1.25 + s * 1.16, 15.3, 0.18, 2.8, 2.2, CREAM, -2.5); poly(b, g.f, 1.25 + s * 1.62, 15.3, s > 0 ? [[-0.4, 0], [0.4, 0], [0.3, 0.55], [-0.4, 1.25]] : [[-0.4, 0], [0.4, 0], [0.4, 1.25], [-0.3, 0.55]], 0.3, CREAM, -0.32); }
    slab(b, g.f, 1.25, 18, 3.1, 0.24, 0.45, CREAM, -0.1);
    poly(b, g.f, 1.25, 18.2, [[-1.65, 0], [1.65, 0], [1.65, 0.14], [0, 1.1], [-1.65, 0.14]], 0.4, CREAM, -0.05);
    addPolys(b, g.f, [{pts: [[-0.45, 18.3, -2.6], [-0.45, 18.3, 0], [1.25, 19.28, 0], [1.25, 19.28, -2.6]]}, {pts: [[2.95, 18.3, 0], [2.95, 18.3, -2.6], [1.25, 19.28, -2.6], [1.25, 19.28, 0]]}], SLATE);
  }
}

/** A standing or seated figure of the great relief, half sunk in its field. */
const figure = (b: BuildingTools, f: FR['f'], t: number, y: number, h: number, lean: number, c: Col) => {
  put(b, f, new T.CylinderGeometry(h * 0.1, h * 0.19, h * 0.8, 6, 1, true).scale(1, 1, 0.75).rotateZ(lean), t, y + h * 0.4, 0.14, c);
  put(b, f, new T.OctahedronGeometry(h * 0.1).scale(1, 1.25, 1), t - Math.sin(lean) * h * 0.42, y + h * 0.9, 0.18, c);
  put(b, f, new T.CylinderGeometry(h * 0.04, h * 0.05, h * 0.42, 4, 1, true).rotateZ(lean * 2 + 0.9), t + h * 0.14, y + h * 0.6, 0.24, c);
};

/** The temple front: arched doors under an iron canopy, a loggia behind six Corinthian columns, the carved pediment. */
function portico(b: BuildingTools) {
  const R: Rect = [-0.55, 35.5, 17.05, 40.85], F = faces(R), f = F.front, at = (x: number) => f.at(x), P: Rect = [-0.55, 30, 17.05, 38.9];
  body(b, R, 0, 6.8, CREAM);
  body(b, P, 6.7, 16.9, CREAM);
  const doors = [-3.95, 0, 3.95].map(d => arched(at(AXIS + d), 0.25, 2.1, 3.95, {back: 'dark'}));
  cutWall(b, f, [[0, 0], [f.len, 0], [f.len, 6.7], [0, 6.7]], doors, CREAM);
  for (const S of [F.east, F.west]) { cutWall(b, S, [[0, 0], [S.len, 0], [S.len, 6.7], [0, 6.7]], [], CREAM); for (let y = 1.3; y < 5; y += 0.62) slab(b, S.f, S.len / 2, y, S.len, 0.5, 0.05, CREAM, 0, true); }
  for (const w of doors) {
    archBand(b, f.f, w.t, 3.15, 1.05, 1.5, 0.12, CREAM); slab(b, f.f, w.t, 4.3, 0.4, 0.65, 0.3, CREAM);
    slab(b, f.f, w.t, 0.25, 0.1, 3.8, 0.1, IRON, -0.25, 'post'); slab(b, f.f, w.t, 2.85, 2.1, 0.12, 0.12, IRON, -0.25, true);
    for (const s of [-1, 1]) slab(b, f.f, w.t + s * 0.52, 0.5, 0.78, 2.2, 0.06, 'glass', -0.25);
  }
  // rusticated courses left clear of the doors
  const cuts = doors.map(w => ({t: w.t, w: 3.1, y: 0, top: 4.8}));
  bands(b, f, [1.3, 1.92, 2.54, 3.16, 3.78, 4.4], cuts, {h: 0.52, d: 0.06});
  bands(b, f, [0], doors.map(w => ({t: w.t, w: 2.1, y: 0, top: 4})), {h: 1.1, d: 0.16, c: 'concrete'});
  for (const x of [-0.05, 15.95]) { const t = at(AXIS + (x < 5 ? -7 : 7)); slab(b, f.f, t, 1.6, 1.35, 2.3, 0.2, CREAM); slab(b, f.f, t, 1.75, 1.05, 2, 0.28, 'glass'); relief(b, f, t, 4, 1.3, 0.7, 2); }
  for (const d of [-1.95, 1.95]) { slab(b, f.f, at(AXIS + d), 1.45, 0.95, 1.45, 0.14, IRON); slab(b, f.f, at(AXIS + d), 1.52, 0.8, 1.3, 0.24, CREAM); }
  slab(b, f.f, f.len / 2, 5.35, f.len + 0.5, 0.35, 0.4, CREAM);
  // the canopy
  slab(b, f.f, at(AXIS), 4.95, 13, 0.14, 2.1, STEEL, 0.1); slab(b, f.f, at(AXIS), 4.85, 13.2, 0.34, 0.12, IRON, 2.15);
  for (const d of [-6.1, -2.35, -1.55, 1.55, 2.35, 6.1]) {
    const G = f.f, t = at(AXIS + d);
    for (const [a, c] of [[[3.3, 0.1], [4.9, 1.9]], [[4.15, 0.1], [4.9, 0.9]]]) { const l = Math.hypot(c[0] - a[0], c[1] - a[1]); put(b, G, new T.BoxGeometry(0.08, l, 0.1).rotateX(Math.atan2(c[1] - a[1], c[0] - a[0])), t, (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, IRON); }
    put(b, G, new T.TorusGeometry(0.32, 0.04, 4, 9).rotateY(Math.PI / 2), t, 4.45, 0.55, IRON);
  }
  // the loggia: floor behind a low balustrade, three arched windows with small attic lights and composers' busts between the columns
  const lg = faces(P).front, lt = (x: number) => lg.at(x), tall = [-3.95, 0, 3.95].map(d => arched(lt(AXIS + d), 6.95, 1.75, 3.95));
  const attic = [-3.95, 0, 3.95].map(d => hole(lt(AXIS + d), 12.35, 1.75, 0.8)), niche = [-7.05, 7.05].map(d => arched(lt(AXIS + d), 7.5, 1, 3, {back: CREAM}));
  cutWall(b, lg, [[0, 6.7], [lg.len, 6.7], [lg.len, 14.4], [0, 14.4]], [...tall, ...attic, ...niche], CREAM);
  for (const w of tall) {
    cross(b, lg, {...w, top: 10.05}, {transom: 1, frame: 0}); archBand(b, lg.f, w.t, 10.02, 0.88, 1.15, 0.12, CREAM); for (const y of [7.7, 8.5, 9.3]) slab(b, lg.f, w.t, y, 1.75, 0.06, 0.08, CREAM, -0.25, true);
    for (const s of [-1, 1]) slab(b, lg.f, w.t + s * 1.02, 6.9, 0.28, 3.1, 0.12, CREAM, 0, 'post');
    slab(b, lg.f, w.t, 11.25, 2.6, 0.32, 0.12, 'sandstone'); slab(b, lg.f, w.t, 11.2, 0.5, 0.35, 0.5, CREAM);
    put(b, lg.f, new T.CylinderGeometry(0.16, 0.3, 0.42, 6), w.t, 11.75, 0.3, 'bronze'); put(b, lg.f, new T.IcosahedronGeometry(0.2, 0), w.t, 12.1, 0.32, 'bronze');
  }
  for (const w of attic) for (const s of [-1, 1]) slab(b, lg.f, w.t + s * 0.3, 12.35, 0.14, 0.8, 0.16, CREAM, -0.25, 'post');
  const col = [-8.05, -5.75, -1.95, 1.95, 5.75, 8.05];
  slab(b, f.f, f.len / 2, 6.6, f.len + 0.2, 0.2, 0.2, CREAM);
  for (let i = 0; i < 5; i++) balustrade(b, f.f, at(AXIS + col[i]) + 0.55, at(AXIS + col[i + 1]) - 0.55, 5.75, -0.02, 0.95);
  b.box(AXIS, 6.55, 39.6, 17.4, 0.2, 2.4, CREAM);
  for (const d of col) {
    const x = AXIS + d, z = 40.15;
    b.box(x, 5.7, z, 1.25, 1.2, 1.25, CREAM);
    b.add(new T.CylinderGeometry(0.56, 0.62, 0.3, 12), CREAM, x, 7.05, z);
    b.add(new T.CylinderGeometry(0.5, 0.52, 1.45, 12, 1, true), 'sandstone', x, 7.9, z);
    b.add(new T.CylinderGeometry(0.58, 0.58, 0.16, 12), CREAM, x, 8.7, z);
    b.add(new T.CylinderGeometry(0.4, 0.47, 4.75, 12, 1, true), CREAM, x, 11.1, z);
    b.add(new T.CylinderGeometry(0.5, 0.5, 0.12, 12), CREAM, x, 13.4, z);
    b.add(new T.CylinderGeometry(0.72, 0.42, 0.85, 8, 1, true), 'sandstone', x, 13.88, z);
    b.box(x, 14.28, z, 1.15, 0.16, 1.15, CREAM);
  }
  // entablature, gilt name, cornice, pediment
  const E = faces([-0.6, 33.5, 17.1, 40.8]), e = E.front;
  b.box(AXIS, 14.42, 37.1, 17.6, 2.4, 7.3, CREAM);
  slab(b, e.f, e.len / 2, 14.95, e.len, 0.12, 0.12, CREAM);
  letters(b, e.f, 'CONCERT-GEBOUW', e.len / 2, 15.3, 0.03, 0.105, 0.08, GILT);
  for (const d of [-8, -5.75, 5.75, 8]) disc(b, e.f, e.at(AXIS + d), 15.65, 0.26, 0.12, GILT, 0, 10);
  for (const S of [E.front, E.east, E.west]) cornice(b, S.f, 0, S.len, 17.05, 0, 0.7);
  const w = 9.85, rise = 4.95, y0 = 17.05, tf: FR = {f: {origin: [AXIS, 40.45], tangent: [1, 0], n: [0, 1]}, len: 0};
  poly(b, tf.f, 0, y0, [[-w + 0.6, 0], [w - 0.6, 0], [0, rise - 0.35]], 6.2, CREAM, -6.2);
  const tilt = Math.atan2(rise, w), run = Math.hypot(w, rise);
  for (const s of [-1, 1]) {
    put(b, tf.f, new T.BoxGeometry(run + 0.1, 0.34, 1.3).rotateZ(-s * tilt), s * w / 2, y0 + rise / 2 + 0.1, 0.2, CREAM);
    put(b, tf.f, new T.BoxGeometry(run - 0.9, 0.24, 0.75).rotateZ(-s * tilt), s * (w / 2 - 0.1), y0 + rise / 2 - 0.2, 0.1, CREAM);
    for (let i = 0; i < 15; i++) { const u = (i + 0.7) / 15.5; put(b, tf.f, new T.BoxGeometry(0.3, 0.26, 0.5).rotateZ(-s * tilt), s * w * (1 - u) - s * 0.12, y0 + rise * u - 0.42, 0.25, CREAM); }
    put(b, tf.f, new T.BoxGeometry(run + 0.25, 0.14, 7.9).rotateZ(-s * tilt), s * w / 2, y0 + rise / 2 + 0.33, -3.1, 'frame');
  }
  figure(b, tf.f, 0, y0 + 0.08, 3.5, 0, CREAM);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = 0.75 + i * 0.68, h = Math.min(2.7 - 0.1 * i, (rise - 0.9) * (1 - x / (w - 0.6)) - 0.15) * (i % 3 === 1 ? 0.82 : 1); if (h > 0.55) figure(b, tf.f, s * x, y0 + 0.08, h, s * (i % 2 ? 0.12 : -0.08), CREAM); }
}

/** The Great Hall over the galleries: brick gables with raking cornices, a metal saddle roof, the gilt lyre. */
function greatHall(b: BuildingTools) {
  const x0 = -6.6, x1 = 23.1, z0 = -12.4, z1 = 33.2, e = 18.85, ridge = 25.75, w = (x1 - x0) / 2, roof = w + 0.75, s: Pt[] = [[-w, 0], [w, 0], [w, e], [0, ridge - 0.35], [-w, e]];
  const g = new T.ExtrudeGeometry(new T.Shape(s.map(p => new T.Vector2(p[0], p[1]))), {depth: z1 - z0, bevelEnabled: false}); b.add(g, BRICK, AXIS, 0, z0);
  const f = {origin: [AXIS, z1] as Pt, tangent: [1, 0] as Pt, n: [0, 1] as Pt}, r = {origin: [AXIS, z0] as Pt, tangent: [-1, 0] as Pt, n: [0, -1] as Pt}, tilt = Math.atan2(ridge - e, roof), run = Math.hypot(roof, ridge - e);
  for (const q of [-1, 1]) {
    // a roof sheet with its thickness, standing over both gables
    b.add(new T.BoxGeometry(run, 0.3, z1 - z0 + 1.1).rotateZ(-q * tilt), 'frame', AXIS + q * roof / 2, (e + ridge) / 2 - 0.05, (z0 + z1) / 2);
    for (const G of [f, r]) put(b, G, new T.BoxGeometry(run, 0.55, 0.4).rotateZ(-q * tilt), q * roof / 2, (e + ridge) / 2 - 0.42, 0.18, CREAM);
    const S: FR = {f: q > 0 ? {origin: [x1, z1], tangent: [0, -1], n: [1, 0]} : {origin: [x0, z0], tangent: [0, 1], n: [-1, 0]}, len: z1 - z0};
    slab(b, S.f, S.len / 2, e - 0.75, S.len, 0.6, 0.35, CREAM);
    for (let i = 0; i < 9; i++) slab(b, S.f, S.len * (i + 0.5) / 9, 17.15, 2.2, 0.75, 0.08, 'glass');
  }
  b.box(5.5, 24.2, -9, 1.9, 2.3, 2.2, 'greyBrick');
  // the lyre on the front ridge
  const y = ridge + 0.05, L = {origin: [AXIS, z1 + 0.25] as Pt, tangent: [1, 0] as Pt, n: [0, 1] as Pt};
  slab(b, L, 0, y - 0.2, 0.9, 0.35, 0.35, GILT, -0.15);
  for (const q of [-1, 1]) {
    const pts: Pt[] = [[0.12, 0.15], [0.5, 0.45], [0.62, 0.95], [0.42, 1.45], [0.75, 1.75]];
    for (let i = 0; i < 4; i++) { const [a, c] = [pts[i], pts[i + 1]], l = Math.hypot(c[0] - a[0], c[1] - a[1]); put(b, L, new T.BoxGeometry(0.17, l + 0.1, 0.2).rotateZ(-q * Math.atan2(c[0] - a[0], c[1] - a[1])), q * (a[0] + c[0]) / 2, y + (a[1] + c[1]) / 2, 0, GILT); }
    ringSlab(b, L, q * 0.85, y + 1.6, 0.1, 0.26, 0.18, GILT, -0.09, 8);
    for (const x of [-0.2, 0, 0.2]) slab(b, L, x, y + 0.2, 0.05, 1.3, 0.06, GILT, -0.03, 'post');
  }
  slab(b, L, 0, y + 1.42, 1.1, 0.14, 0.16, GILT, -0.08);
}

/** Lean-to roof along z: a closed wedge from an outer eaves line up to a higher inner one. */
function leanTo(b: BuildingTools, xo: number, yo: number, xi: number, yi: number, z0: number, z1: number, c: Col) {
  const p = xi > xo ? [[xo, yo], [xi, yo], [xi, yi]] : [[xi, yo], [xo, yo], [xi, yi]];
  b.add(new T.ExtrudeGeometry(new T.Shape(p.map(q => new T.Vector2(q[0], q[1]))), {depth: z1 - z0, bevelEnabled: false}), c, 0, 0, z0);
}

/** One-storey porch on the side street: stone, an arched door with a fanlight, a balustrade on its roof. */
function porch(b: BuildingTools, R: Rect) {
  const f = faces(R, [true, true, true, true]), E = f.east, m = E.len / 2, door = arched(m, 0.2, 2.7, 4.1, {back: 'dark'});
  body(b, R, 0, 6.3, CREAM);
  cutWall(b, E, [[0, 0], [E.len, 0], [E.len, 6.2], [0, 6.2]], [door], CREAM);
  archBand(b, E.f, m, 2.95, 1.36, 1.7, 0.14, CREAM);
  for (const s of [-1, 1]) slab(b, E.f, m + s * 0.68, 0.2, 1.25, 2.65, 0.1, CREAM, -0.25);
  slab(b, E.f, m, 2.85, 2.7, 0.14, 0.14, CREAM, -0.25);
  for (const S of [f.front, f.back]) cutWall(b, S, [[0, 0], [S.len, 0], [S.len, 6.2], [0, 6.2]], [], CREAM);
  // iron and glass canopy on two brackets
  slab(b, E.f, m, 4.95, 6.4, 0.12, 1.9, STEEL, 0.05); slab(b, E.f, m, 4.87, 6.6, 0.28, 0.1, IRON, 1.95);
  for (const s of [-1, 1]) { put(b, E.f, new T.BoxGeometry(0.08, 2.1, 0.1).rotateX(Math.PI / 4.5), m + s * 2.4, 4.2, 0.75, IRON); put(b, E.f, new T.TorusGeometry(0.3, 0.04, 4, 9).rotateY(Math.PI / 2), m + s * 2.4, 4.5, 0.42, IRON); }
  for (const S of [E, f.front, f.back]) {
    slab(b, S.f, S.len / 2, 0, S.len, 1.1, 0.1, 'concrete', S === E ? -0.02 : 0); if (S === E) slab(b, S.f, m, 0, 2.7, 0.2, 0.5, 'concrete');
    slab(b, S.f, S.len / 2, 5.5, S.len, 0.3, 0.2, CREAM); slab(b, S.f, S.len / 2, 6.1, S.len + 0.3, 0.35, 0.55, CREAM); balustrade(b, S.f, 0.2, S.len - 0.2, 6.45, -0.3, 0.95);
    for (const y of [1.5, 2.3, 3.1, 3.9, 4.7]) bands(b, S, [y], S === E ? [{t: m, w: 3.5, y: 0, top: 4.8}] : [], {h: 0.68, d: 0.05});
  }
}

/** The glass foyer of 1988: a hovering glazed storey between two copper-pink eaves, on round columns in front of a glass wall. */
function foyer(b: BuildingTools) {
  const edge: Pt[] = [[-20.9, -39.6], [-33.7, -32.7], [-24.6, -15.1], [-24.3, 31.2]], lo = 5.55, hi = 8.5, back = -16;
  const offset = (d: number): Pt[] => edge.map((p, i) => {
    const n = (a: Pt, c: Pt): Pt => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l]; };
    const a = i ? n(edge[i - 1], p) : n(p, edge[1]), c = i < edge.length - 1 ? n(p, edge[i + 1]) : a, k = 1 + a[0] * c[0] + a[1] * c[1];
    return [p[0] + d * (a[0] + c[0]) / k, p[1] + d * (a[1] + c[1]) / k];
  });
  const plate = (d: number, y0: number, y1: number, c: Col, tip = 0) => {
    const o = offset(d); if (tip) { o[3] = [o[3][0] + 0.4, o[3][1] + tip]; }
    const pts: Pt[] = [...o, [back, o[3][1] - (tip ? 1.6 : 0)], [back, -30], [-17.5, -36.5]];
    b.add(new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))), {depth: y1 - y0, bevelEnabled: false}).rotateX(Math.PI / 2).translate(0, y1, 0), c);
  };
  plate(1.35, lo - 0.1, lo + 0.14, PINK, 2.6); plate(0.35, lo + 0.14, lo + 0.45, PINK);
  plate(1.35, hi, hi + 0.2, PINK, 2.6); plate(0.1, hi - 0.25, hi, STEEL);
  // the storey itself, bars every 2.4 m
  const run = (pts: Pt[], y0: number, y1: number, step: number, glass: Col, ends: boolean) => pts.slice(1).forEach((c, i) => {
    const F = skin(pts[i], c); F.f.origin = pts[i]; const len = Math.hypot(c[0] - pts[i][0], c[1] - pts[i][1]), n = Math.max(1, Math.round(len / step));
    slab(b, F.f, len / 2, y0, len, y1 - y0, 0.1, glass, -0.1);
    for (let k = ends ? 0 : 1; k <= n; k++) slab(b, F.f, len * k / n, y0, 0.1, y1 - y0, 0.2, 'frame', -0.05);
    return len;
  });
  run([...edge, [back, 31.2]], lo + 0.42, hi - 0.2, 2.4, 'dark', true);
  // sun screens: thin rails before the upper glass
  edge.slice(1).forEach((c, i) => { const p = edge[i], len = Math.hypot(c[0] - p[0], c[1] - p[1]), F = skin(p, c); F.f.origin = p; for (const y of [6.35, 6.75, 7.15, 7.55, 7.95]) slab(b, F.f, len / 2, y, len, 0.05, 0.06, STEEL, 0.1); });
  // the glass wall set back under it, and the round columns
  run([[-19.6, -36.2], [-29.4, -31.1], [-20.4, -14.2], [-20.3, 18.6], [back, 18.6]], 0.3, lo, 3.2, 'glass', true);
  slab(b, {origin: [-20.3, -14.2], tangent: [0, 1], n: [-1, 0]}, 16.4, 0, 33, 0.35, 0.4, 'concrete', -0.2);
  for (const z of [-20.5, -13.2, -6.6, 0, 6.5, 13, 19.4, 25.8]) b.add(new T.CylinderGeometry(0.42, 0.42, lo, 10, 1, true), STEEL, z < -15 ? -26.2 : -22.9, lo / 2, z);
  for (const [x, z] of [[-31.9, -32.2], [-24.2, -37.2]]) b.add(new T.CylinderGeometry(0.55, 0.55, lo, 10, 1, true), STEEL, x, lo / 2, z);
  // revolving door
  const door = skin([-29.4, -31.1], [-20.4, -14.2]); slab(b, door.f, 5, 0, 3.6, 3, 1.1, 'frame', -0.4); slab(b, door.f, 5, 0.1, 3, 2.5, 1.15, 'dark', -0.4);
  b.box(-14, 0, -20.6, 10, lo, 12, STEEL);
  // glass roof leaning on the old wall
  leanTo(b, -24.2, hi + 0.22, -15.95, 10.1, -14.9, 29.2, 'glass');
  for (let z = -14.9; z < 29.3; z += 2.45) { const l = Math.hypot(8.2, 1.4); b.add(new T.BoxGeometry(l, 0.12, 0.1).rotateZ(Math.atan2(1.4, 8.2)), STEEL, -20.1, hi + 0.98, z); }
  body(b, [-19.6, -37, -8.9, -25.6], 0, 13.2, 'ochre'); b.box(-14.2, 13.2, -31.3, 9.9, 0.3, 10.6, 'concrete');
}

/** The Small Hall behind: an oval drum with a ten-sided roof and lantern, and lower wings either side of it. */
function smallHall(b: BuildingTools) {
  const cx = 7.6, cz = -26.7, round = (rx: number, rz: number, y0: number, y1: number, c: Col, k0 = 1, k1 = 1, n = 20) => { const g = new T.CylinderGeometry(k1, k0, y1 - y0, n, 1).scale(rx, 1, rz); b.add(g, c, cx, (y0 + y1) / 2, cz); };
  round(13.4, 9.1, 0, 15.9, BRICK); round(13.7, 9.35, 15.3, 15.95, CREAM); round(13.4, 9.1, 15.95, 17.2, 'frame', 1, 0.75);
  round(9.4, 8, 16, 20.7, CREAM); round(9.8, 8.4, 20.5, 21.15, CREAM); round(9.6, 8.2, 21.15, 23.7, 'frame', 1, 0.12, 10);
  b.add(new T.CylinderGeometry(0.75, 0.75, 1.1, 8), CREAM, cx, 24.1, cz); b.add(new T.ConeGeometry(0.95, 0.9, 8), 'frame', cx, 25.05, cz); b.add(new T.CylinderGeometry(0.05, 0.07, 1.1, 5), GILT, cx, 25.9, cz);
  for (let i = 0; i < 20; i++) {
    const a = (i + 0.5) * Math.PI / 10, wx = Math.sin(a), wz = Math.cos(a), on = (rx: number, rz: number): FR['f'] => { const l = Math.hypot(wx / rx, wz / rz), n: Pt = [wx / rx / l, wz / rz / l], k = Math.cos(Math.PI / 20); return {origin: [cx + wx * rx * k, cz + wz * rz * k], tangent: [n[1], -n[0]], n}; };
    slab(b, on(9.4, 8), 0, 17.7, 1.6, 2.1, 0.08, 'glass'); slab(b, on(9.4, 8), 0, 17.45, 1.9, 0.22, 0.2, CREAM);
    if (wz < 0.1) for (const [y, h] of [[1.7, 2.7], [7.2, 3.2], [12, 1.9]]) if (y < 11 || wz < -0.5) { const f = on(13.4, 9.1); slab(b, f, 0, y - 0.2, 1.7, h + 0.4, 0.08, CREAM); slab(b, f, 0, y, 1.25, h, 0.16, 'glass'); slab(b, f, 0, y, 0.1, h, 0.22, CREAM, 0, 'post'); slab(b, f, 0, y + h * 0.62, 1.25, 0.1, 0.22, CREAM, 0, true); }
  }
  for (const y of [5, 10.8]) round(13.55, 9.25, y, y + 0.45, CREAM);
  // the round canopy at first-floor height towards the garden
  round(14.2, 11.6, 5.7, 6.05, STEEL, 1, 1, 24);
  for (const [R, s] of [[[17.6, -28.8, 25.3, -15.6], 1], [[-9.2, -27, -1, -15.6], -1]] as [Rect, number][]) {
    const F = faces(R), S = s > 0 ? F.east : F.west, n = 3, ts = [0, 1, 2].map(i => S.len * (i + 0.5) / n), rows = ts.flatMap(t => [hole(t, 1.6, 1.4, 2.6), hole(t, 6.1, 1.4, 2.6)]);
    body(b, R, 0, 11.4);
    for (const G of [S, F.back]) {
      const w = G === S ? rows : [hole(G.len / 2 + s * 1.6, 6.1, 1.4, 2.6)];
      cutWall(b, G, [[0, 0], [G.len, 0], [G.len, 11.3], [0, 11.3]], w, BRICK); for (const o of w) cross(b, G, o);
      bands(b, G, [1.2, 2.2, 3.2, 6.9, 8.2], w.map(o => ({t: o.t, w: 2, y: o.y - 0.2, top: o.top + 0.3})), {h: 0.42}); slab(b, G.f, G.len / 2, 4.9, G.len, 0.7, 0.14, CREAM); slab(b, G.f, G.len / 2, 0, G.len, 1.1, 0.1, 'concrete');
      cornice(b, G.f, 0, G.len, 11.5);
    }
    frustum(b, (R[0] + R[2]) / 2, (R[1] + R[3]) / 2, [(R[2] - R[0]) / 2 + 0.3, (R[3] - R[1]) / 2 + 0.3, 11.5], [(R[2] - R[0]) / 2 - 2.2, (R[3] - R[1]) / 2 - 2.2, 14.6]);
  }
}

export function buildConcertgebouw(_w: number, _d: number, b: BuildingTools): void {
  greatHall(b); portico(b); foyer(b); smallHall(b);
  // front wings between the pavilions and the temple front
  for (const [R, s] of [[[-9.3, 28, -0.2, 36.05], -1], [[16.7, 28, 25.7, 35.8], 1]] as [Rect, number][]) {
    const F = faces(R, [false, false, false, false]).front;
    body(b, R, 0, EAVES - 0.1); facade(b, F, [{t: F.at(AXIS + s * 12.75), top: 'crown'}]); balustrade(b, F.f, 0, F.len, EAVES, 0.05, 0.8);
    b.box((R[0] + R[2]) / 2, EAVES - 0.15, 31.8, R[2] - R[0], 0.3, 7.2, 'frame');
  }
  // the long sides: galleries in two storeys under a lean-to roof
  const east: Rect = [22.8, -9.6, 31.05, 29.6], west: Rect = [-15.3, -9.6, -6.3, 29.6];
  for (const R of [east, west]) body(b, R, 0, EAVES - 0.1);
  const E = faces(east, [false, false, false, false]).east, Z = [25.4, 17.7, 12.55, 7.45, 2.35, -5.3];
  facade(b, E, Z.map((z, i) => ({t: E.at(z), top: i === 0 || i === 5 ? 'crown' : 'arc', low: i > 0 && i < 5})), {pilasters: [21.55, 20.45, 15.1, 10, 4.9, -0.65, -1.75].map(z => E.at(z))});
  const W = faces(west, [false, false, false, false]).west;
  facade(b, W, Z.map((z, i) => ({t: W.at(z), top: i === 0 || i === 5 ? 'crown' : 'arc'})), {pilasters: [21.55, 20.45, 15.1, 10, 4.9, -0.65, -1.75].map(z => W.at(z))});
  leanTo(b, 31.9, EAVES + 0.02, 23, 17.1, -9.3, 29.6, 'frame'); leanTo(b, -16.2, EAVES + 0.02, -6.4, 17.1, -9.3, 29.6, 'frame');
  porch(b, [28, 21.3, 34.4, 29.25]); porch(b, [28, -9.05, 34.2, -1.1]);
  b.box(6.3, 0, -14.5, 30, 14.6, 4.5, BRICK); b.box(6.3, 14.6, -14.5, 30, 0.3, 4.5, 'frame');
  for (const [R, sx, sz] of [[[-15.95, 29.3, -9, 36.95], -1, 1], [[25.4, 29.3, 32.4, 36.45], 1, 1], [[-15.95, -16.1, -9, -9.1], -1, -1], [[25.4, -16.1, 32, -9.1], 1, -1]] as [Rect, number, number][]) {
    const F = faces(R);
    body(b, R, 0, EAVES - 0.1);
    for (const S of [F.front, F.east, F.back, F.west]) {
      const street = S === (sz > 0 ? F.front : F.back) || S === (sx > 0 ? F.east : F.west);
      facade(b, S, street ? [{t: S.len / 2, pair: true}] : [], {corners: ['left', 'right'], base: street ? 0 : 7.2});
    }
    pavilionRoof(b, R, [sz > 0 ? F.front : F.back, sx > 0 ? F.east : F.west]);
  }
}
