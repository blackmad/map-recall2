import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import type {GothicWindow} from './gothic-wall';
import {addPolys, type Col, type FR} from './modern-front-kit';
import {BRICK, IRON, PALE, SKIN, SLATE, archBand, arched, bands, cutWall, disc, hole, poly, put, ringSlab, skin, slab, type Pt} from './monument-front-kit';
import {letters} from './nearbar-kit';

/**
 * Zuiderkerk (Hendrick de Keyser, 1603-1611, tower 1614). The plan is the registered outline (zuiderkerk-footprints.json, nativeRing); roof and
 * tower heights are the national height survey: ridge 24.2 m, nave eaves 15.6, flat lead aisle roofs 13.4, eaves 10.4, tower platform 30.7,
 * column cornice 38.5, gallery 48.9, belfry cornice 56.8, lead bell 60. Fronts and tower were read on 23 December 2026 off panoramas:
 *  - square (east): TMX7316010203-002031_pano_0000_001304 to _001308 (8 March 2021);
 *  - Zandstraat (south) and the tower foot: _001310 to _001315 of that run and TMX7316010203-000709_pano_0000_002126 (7 May 2018);
 *  - alley on the west: _001328 and _001330, and TMX7316010203-002791_pano_0001_000017 (5 September 2022).
 * Coordinates are the church's own: +x across to the square, +z along the nave to the tower end; `inChurchFrame` turns them into the model's.
 * Guessed: the north gable, which stands against the houses of the Sint Antoniesbreestraat and is drawn as the south one without its rose.
 */
const LEAD: Col = 'bronze', CREAM: Col = 'sandstone', TRIM: Col = 'white', SASH: Col = 'ochre', DARK: Col = 'dark', RED: Col = 'red', GILT: Col = 'gold';
const X0 = -17.42, X1 = 9.94, Z0 = -23.87, Z1 = 17.93;
const RIDGE = -3.75, EAVES = 10.4, FLAT = 13.35;
const TURN = Math.asin(-0.4833);

type P3 = [number, number, number];

/** Everything added is turned from the church's frame (the nave runs 29 degrees off north) into the model's. */
function inChurchFrame(b: BuildingTools): BuildingTools {
  const add: BuildingTools['add'] = (g, c, x = 0, y = 0, z = 0, angle = 0) => {
    if (angle) g.rotateY(angle);
    g.translate(x, y, z).rotateY(TURN);
    // whole tenths of a millimetre, so parts that share an edge before the turn still share it after
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setXYZ(i, Math.round(p.getX(i) * 1e4) / 1e4, Math.round(p.getY(i) * 1e4) / 1e4, Math.round(p.getZ(i) * 1e4) / 1e4);
    b.add(g, c);
  };
  return {...b, sign: undefined as never, add, box: (x, y, z, w, h, d, c, angle = 0) => add(new T.BoxGeometry(w, h, d), c, x, y + h / 2, z, angle)};
}

/** A solid with a level polygon as its plan. */
function column(b: BuildingTools, plan: Pt[], y: number, h: number, c: Col, x = 0, z = 0) {
  const s = new T.Shape(plan.map(p => new T.Vector2(p[0], -p[1])));
  b.add(new T.ExtrudeGeometry(s, {depth: h, bevelEnabled: false}).rotateX(-Math.PI / 2), c, x, y, z);
}
/** A solid with an upright polygon (x, y) as its section, run along the nave from z0 to z1. */
function alongNave(b: BuildingTools, section: Pt[], z0: number, z1: number, c: Col) {
  b.add(new T.ExtrudeGeometry(new T.Shape(section.map(p => new T.Vector2(p[0], p[1]))), {depth: z1 - z0, bevelEnabled: false}), c, 0, 0, z0);
}
const octagon = (r: number): Pt[] => Array.from({length: 8}, (_, i): Pt => { const a = Math.PI / 8 + i * Math.PI / 4, k = r / Math.cos(Math.PI / 8); return [k * Math.cos(a), k * Math.sin(a)]; });
/** A square with its corners cut: `r` to the main faces, `f` half their width. */
const cutSquare = (r: number, f: number): Pt[] => [[r, -f], [r, f], [f, r], [-f, r], [-r, f], [-r, -f], [-f, -r], [f, -r]];

/** Flat white bars along a line of points, just in front of the glass. */
function glazingBar(b: BuildingTools, F: FR, pts: Pt[], w: number, out: number) {
  addPolys(b, F.f, pts.slice(1).map((q, i) => {
    const p = pts[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l * w / 2, ny = (q[0] - p[0]) / l * w / 2;
    return {pts: [[p[0] - nx, p[1] - ny, out], [q[0] - nx, q[1] - ny, out], [q[0] + nx, q[1] + ny, out], [p[0] + nx, p[1] + ny, out]] as P3[]};
  }), SASH);
}

/** White-painted window: `lights` tall lights of small panes in a stone frame whose blocks run in and out of the brick. */
function churchWindow(b: BuildingTools, F: FR, w: GothicWindow, lights = 3) {
  const r = w.w / 2, round = !!w.arch, spring = round ? w.top - r : w.top, l = w.w / lights;
  for (let i = 1; i < lights; i++) slab(b, F.f, w.t - r + i * l, w.y, 0.17, spring - w.y, 0.16, SASH, -0.25, 'post');
  for (let y = w.y + 0.62; y < w.top - 0.3; y += 0.62) {
    const half = y > spring ? Math.sqrt(Math.max(0, r * r - (y - spring) ** 2)) : r;
    glazingBar(b, F, [[w.t - half, y], [w.t + half, y]], 0.06, -0.2);
  }
  for (let i = 0; i < lights; i++) for (const k of [1 / 3, 2 / 3]) glazingBar(b, F, [[w.t - r + (i + k) * l, w.y], [w.t - r + (i + k) * l, spring + (round ? r * 0.35 : 0)]], 0.05, -0.19);
  if (round) {
    // each mullion parts in two at the spring and runs on with the curve of the arch, as Gothic tracery does
    for (let i = 1; i < lights; i++) for (const s of [-1, 1]) {
      const from = w.t - r + i * l, pts: Pt[] = [];
      for (let k = 0; k <= 12; k++) {
        const a = k / 12 * Math.PI / 2, p: Pt = [from + s * r * (1 - Math.cos(a)), spring + r * Math.sin(a)];
        if ((p[0] - w.t) ** 2 + (p[1] - spring) ** 2 > r * r) break;
        pts.push(p);
      }
      if (pts.length > 1) glazingBar(b, F, pts, 0.13, -0.12);
    }
    archBand(b, F.f, w.t, spring, r, r + 0.34, 0.1, PALE, 0, 10);
  } else {
    for (let i = 0; i < lights; i++) for (const s of [-1, 1]) { // small round heads in the square frame
      const c = w.t - r + (i + 0.5) * l, h = l / 2;
      addPolys(b, F.f, [{pts: (s > 0 ? [[c + h, w.top - 0.42, -0.17], [c + h, w.top, -0.17], [c, w.top, -0.17], [c + h * 0.7, w.top - 0.14, -0.17]] : [[c - h, w.top - 0.42, -0.17], [c - h * 0.7, w.top - 0.14, -0.17], [c, w.top, -0.17], [c - h, w.top, -0.17]]) as P3[]}], SASH);
    }
    slab(b, F.f, w.t, w.top, w.w + 0.68, 0.36, 0.1, PALE, 0, true);
  }
  const n = Math.round((spring - w.y) / 0.62), step = (spring - w.y) / n;
  for (const s of [-1, 1]) {
    slab(b, F.f, w.t + s * (r + 0.17), w.y, 0.34, spring - w.y, 0.1, PALE, 0, s > 0 ? 'right' : 'left');
    for (let i = 0; i < n; i += 2) slab(b, F.f, w.t + s * (r + 0.47), w.y + i * step, 0.28, step, 0.09, PALE, 0, true);
  }
  slab(b, F.f, w.t, w.y - 0.3, w.w + 1, 0.3, 0.2, PALE, 0, true);
}

/** Buttress: a wider foot under a stone slope, a pale band, a stone cornice and a barrel-shaped cap. */
function buttress(b: BuildingTools, F: FR, t: number, w: number, top = 9.15, d = 1.38, foot = true) {
  const f = F.f;
  if (foot) { slab(b, f, t, 0, w + 0.16, 1.1, d + 0.16, PALE); slab(b, f, t, 1.1, w + 0.1, 2.9, d + 0.12, BRICK); }
  poly(b, f, t, 4, [[-w / 2 - 0.1, 0], [w / 2 + 0.1, 0], [w / 2, 0.45], [-w / 2, 0.45]], d + 0.14, PALE);
  slab(b, f, t, 4.4, w, top - 4.4, d, BRICK, 0, 'post');
  slab(b, f, t, top - 1, w + 0.14, 0.28, d + 0.08, PALE);
  slab(b, f, t, top, w + 0.24, 0.26, d + 0.12, PALE);
  slab(b, f, t, top + 0.26, w + 0.6, 0.3, d + 0.32, PALE);
  const h = w / 2 + 0.3, arc = Array.from({length: 7}, (_, i): Pt => { const u = 1 - i / 3; return [u * h, 0.5 * (1 - u * u)]; });
  poly(b, f, t, top + 0.56, arc, d + 0.32, LEAD);
}

/** Stone attic over a tall window: pediment, open balustrade between two posts, balls on the posts. */
function attic(b: BuildingTools, F: FR, t: number, y: number) {
  const f = F.f, h = 2.05, deep = 0.4;
  slab(b, f, t, y, 2 * h + 0.5, 0.26, 0.42, PALE);
  poly(b, f, t, y + 0.26, [[-h - 0.2, 0], [h + 0.2, 0], [0, 0.72]], 0.36, PALE);
  poly(b, f, t, y + 0.3, [[-h + 0.45, 0.06], [h - 0.45, 0.06], [0, 0.5]], 0.07, BRICK, 0.36);
  const box = (dt: number, y0: number, w: number, hh: number, d = deep) => put(b, f, new T.BoxGeometry(w, hh, d).translate(0, hh / 2, 0), t + dt, y0, -deep / 2, PALE);
  box(0, y + 0.26, 2 * h, 0.7);
  box(0, y + 0.96, 2 * h - 0.02, 0.16, deep - 0.02);
  for (const s of [-1, 1]) {
    box(s * (h - 0.25), y + 1.12, 0.5, 1.02);
    put(b, f, new T.SphereGeometry(0.24, 7, 5), t + s * (h - 0.25), y + 2.62, -deep / 2, PALE);
  }
  for (let i = 0; i < 5; i++) box((i - 2) * 0.62, y + 1.12, 0.22, 0.8, 0.22);
  box(0, y + 1.92, 2 * h - 0.9, 0.2, deep - 0.04);
  box(0, y + 2.12, 2 * h + 0.24, 0.2, deep + 0.2);
}

type Side = {F: FR & {at: (v: number) => number}; square: number[]; tall: number[]; posts: number[]; /** low sheds stand against the foot of the middle bays */ sheds?: boolean};

/** Long side: three square-headed and two tall bays between buttresses, the tall ones running up into a gable of their own. */
function longSide(b: BuildingTools, {F, square, tall, posts, sheds}: Side) {
  const L = F.len, wins = [
    ...square.map(z => hole(F.at(z), 4.35, 2.5, 5.15)),
    ...tall.map(z => arched(F.at(z), 4.35, 2.5, 8)),
  ].sort((p, q) => p.t - q.t);
  const pts: Pt[] = [[0, 0], [L, 0], [L, EAVES - 0.3]];
  for (const z of [...tall].sort((p, q) => F.at(q) - F.at(p))) {
    const t = F.at(z);
    pts.push([t + 3.5, EAVES - 0.3], [t + 3.5, 10.9], [t + 3.05, 11.25], [t + 2.5, 12.3], [t + 2.05, 12.95], [t - 2.05, 12.95], [t - 2.5, 12.3], [t - 3.05, 11.25], [t - 3.5, 10.9], [t - 3.5, EAVES - 0.3]);
  }
  pts.push([0, EAVES - 0.3]);
  cutWall(b, F, pts, wins, BRICK);
  for (const w of wins) churchWindow(b, F, w);
  for (const z of tall) {
    const t = F.at(z);
    attic(b, F, t, 12.95);
    for (const s of [-1, 1]) { // scrolls on the shoulders
      put(b, F.f, new T.CylinderGeometry(0.42, 0.42, 0.42, 10).rotateX(Math.PI / 2), t + s * 3.12, 11.25, -0.02, PALE);
      poly(b, F.f, t, 0, s > 0 ? [[2.75, 11.4], [3.1, 11.5], [2.62, 12.5], [2.25, 13], [2.05, 12.98]] : [[-2.05, 12.98], [-2.25, 13], [-2.62, 12.5], [-3.1, 11.5], [-2.75, 11.4]], 0.1, PALE);
    }
    slab(b, F.f, t - 2.4, 10.35, 1.5, 0.26, 0.08, PALE, 0, true); slab(b, F.f, t + 2.4, 10.35, 1.5, 0.26, 0.08, PALE, 0, true);
  }
  // white gutter on small stone brackets between the tall bays
  const cuts = tall.map(z => F.at(z)).sort((p, q) => p - q), runs: Pt[] = [];
  let from = 0;
  for (const t of cuts) { if (t - 3.5 > from + 0.5) runs.push([from, t - 3.5]); from = t + 3.5; }
  if (L - from > 0.5) runs.push([from, L]);
  for (const [p, q] of runs) {
    slab(b, F.f, (p + q) / 2, EAVES - 0.3, q - p, 0.34, 0.8, TRIM, -0.38);
    for (let i = 0, n = Math.round((q - p) / 1.1); i < n; i++) slab(b, F.f, p + (q - p) * (i + 0.5) / n, EAVES - 0.58, 0.22, 0.2, 0.18, PALE);
  }
  bands(b, F, [0.95], [], {h: 0.24, d: 0.12});
  for (const z of posts) buttress(b, F, F.at(z), 1.28, 9.15, 1.38, !sheds || Math.abs(z + 2.35) > 7);
}

/** Aisle and nave roofs: slates up from the eaves, a flat lead walk, the low wall of the nave with its white gutter, the steep nave roof. */
function roofs(b: BuildingTools) {
  const z0 = Z0 + 0.42, z1 = Z1 - 0.42, zt = 10.75; // the tower stands in the west aisle from here on
  const aisle = (s: 1 | -1, end: number) => {
    const at = (d: number) => RIDGE + s * d, wall = s > 0 ? X1 : X0, order = (p: Pt[]) => s > 0 ? p : p.reverse();
    alongNave(b, order([[at(6.4), 9.7], [wall - s * 0.36, 9.7], [wall - s * 0.36, EAVES], [wall - s * 2.35, FLAT - 0.05], [at(6.4), FLAT - 0.05]]), z0, end, SLATE);
    b.box((at(6.4) + wall - s * 2.35) / 2, FLAT - 0.04, (z0 + end) / 2, Math.abs(wall - s * 2.35 - at(6.4)), 0.12, end - z0 - 0.02, LEAD);
    const n = Math.round((end - z0) / 3); // lead rolls across the walk
    for (let i = 1; i < n; i++) b.box((at(6.5) + wall - s * 2.4) / 2, FLAT + 0.08, z0 + (end - z0) * i / n, Math.abs(wall - s * 2.4 - at(6.5)), 0.07, 0.1, LEAD);
  };
  aisle(1, z1); aisle(-1, zt);
  b.box(RIDGE, 9.7, (z0 + z1) / 2, 12.7, 5.5, z1 - z0 - 0.04, BRICK);
  b.box(RIDGE, 15.2, (z0 + z1) / 2, 13.5, 0.4, z1 - z0 - 0.02, TRIM);
  alongNave(b, [[RIDGE - 6.65, 15.6], [RIDGE + 6.65, 15.6], [RIDGE, 24.2]], z0, z1, SLATE);
  b.box(RIDGE, 24.08, (z0 + z1) / 2, 0.36, 0.2, z1 - z0 - 0.03, LEAD);
}
/** The slated roof behind a tall bay's gable, running back into the aisle roof. */
function bayRoof(b: BuildingTools, z: number, s: 1 | -1) {
  const wall = s > 0 ? X1 : X0, x0 = Math.min(wall - s * 0.4, wall - s * 3), prism = new T.Shape([[-3.45, 10], [3.45, 10], [3.45, 10.6], [2, FLAT + 0.02], [-2, FLAT + 0.02], [-3.45, 10.6]].map(p => new T.Vector2(p[0], p[1])));
  b.add(new T.ExtrudeGeometry(prism, {depth: 2.6, bevelEnabled: false}).rotateY(Math.PI / 2), SLATE, x0, 0, z);
}

/** End gable: nave front with great window and rose between cornices, the lower aisle front beside it with its own pediment. */
function endGable(b: BuildingTools, F: FR & {at: (v: number) => number}, o: {rose: boolean; left: number; right: number}) {
  const ax = F.at(RIDGE), pts: Pt[] = [[o.left, 0], [o.right, 0]], hw = 6.4, L = F.len;
  // the outline from right to left over the top; an aisle front stands beside the nave where the wall goes on
  const aisle = (s: 1 | -1): Pt[] => [[ax + s * (13.69 - 0.02), EAVES + 0.2], [ax + s * 13.1, 11.5], [ax + s * 11.3, 13.9], [ax + s * 11.3, 14.6], [ax + s * hw, 14.6]];
  if (o.right > ax + hw + 1) pts.push(...aisle(1).map((p): Pt => [Math.min(p[0], L), p[1]])); else pts.push([o.right, 18.6]);
  pts.push([ax + hw, 18.6], [ax + 1.25, 24.5], [ax - 1.25, 24.5]);
  if (o.left < ax - hw - 1) pts.push([ax - hw, 18.6], ...aisle(-1).reverse().map((p): Pt => [Math.max(p[0], 0), p[1]])); else pts.push([o.left, 18.6 + 5.9 * Math.max(0, (o.left - ax + hw) / (hw - 1.25))]);
  const clean = pts.filter((p, i) => i === 0 || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.05);
  const great = arched(ax, 5.2, 3.7, 9), beside = [1, -1].map(s => ax + s * 9.4).filter(t => t > o.left + 2 && t < o.right - 2).map(t => arched(t, 4.6, 2.7, 8.2));
  const doors = beside.filter(() => o.rose).map(w => arched(w.t, 0, 1.9, 3, {depth: 0.3, back: DARK}));
  cutWall(b, F, clean, [great, ...beside, ...doors].sort((p, q) => p.t - q.t || p.y - q.y), BRICK);
  churchWindow(b, F, great, 4);
  for (const w of beside) { churchWindow(b, F, w); slab(b, F.f, w.t, 13.4, 3.9, 0.24, 0.4, PALE); poly(b, F.f, w.t, 13.64, [[-1.95, 0], [1.95, 0], [0, 0.75]], 0.36, PALE); slab(b, F.f, w.t - Math.sign(w.t - ax) * 0.55, 14.6, 5, 0.3, 0.5, PALE, -0.2); }
  for (const d of doors) { archBand(b, F.f, d.t, d.top - 0.95, 0.95, 1.25, 0.12, PALE, 0, 8); for (const s of [-1, 1]) slab(b, F.f, d.t + s * 1.1, 0, 0.3, 2.05, 0.12, PALE, 0, s > 0 ? 'right' : 'left'); }
  // cornices of the nave front, broken by the hood over the rose
  const lo = Math.max(o.left, ax - hw), hi = Math.min(o.right, ax + hw), gap = o.rose ? 2.7 : 0;
  for (const [p, q] of gap ? [[lo, ax - gap], [ax + gap, hi]] as Pt[] : [[lo, hi] as Pt]) { slab(b, F.f, (p + q) / 2, 18.25, q - p, 0.24, 0.3, PALE); slab(b, F.f, (p + q) / 2, 18.49, q - p, 0.24, 0.55, PALE); }
  if (o.rose) {
    const y = 17.2;
    disc(b, F.f, ax, y, 1.95, 0.06, 'glass', 0, 24);
    ringSlab(b, F.f, ax, y, 1.9, 2.3, 0.24, PALE, 0, 24);
    archBand(b, F.f, ax, y, 2.3, 2.72, 0.5, PALE, 0, 14);
    ringSlab(b, F.f, ax, y, 0.22, 0.4, 0.14, SASH, 0, 10);
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5, d: Pt = [Math.cos(a), Math.sin(a)];
      glazingBar(b, F, [[ax + 0.38 * d[0], y + 0.38 * d[1]], [ax + 1.2 * d[0], y + 1.2 * d[1]]], 0.1, 0.13);
      ringSlab(b, F.f, ax + 1.5 * d[0], y + 1.5 * d[1], 0.3, 0.42, 0.13, SASH, 0, 8);
    }
    // niche with a shell head near the top
    for (const s of [-1, 1]) slab(b, F.f, ax + s * 0.86, 20.75, 0.4, 2.1, 0.26, PALE);
    poly(b, F.f, ax, 20.85, [[-0.66, 0], [0.66, 0], ...Array.from({length: 7}, (_, i): Pt => [0.66 * Math.cos(Math.PI * i / 6), 1.75 + 0.66 * Math.sin(Math.PI * i / 6)])], 0.05, PALE);
    archBand(b, F.f, ax, 22.6, 0.66, 1.06, 0.26, PALE, 0, 8);
  }
  bands(b, F, [20.55], [{t: ax, w: 2.2, y: 20, top: 23}], {t0: Math.max(o.left, ax - 4.85), t1: Math.min(o.right, ax + 4.85), h: 0.22, d: 0.06});
  bands(b, F, [0.95], doors.map(d => ({...d, w: 2.5})), {h: 0.24, d: 0.12, t0: o.left, t1: o.right});
  // coping with balls, and the block on the top
  for (const s of [-1, 1]) {
    const foot: Pt = [ax + s * hw, 18.75], top: Pt = [ax + s * 1.2, 24.5], end = s < 0 ? o.left : o.right, k = Math.max(0, Math.min(1, s < 0 ? (end - foot[0]) / (top[0] - foot[0]) : (foot[0] - end) / (foot[0] - top[0])));
    const q: Pt = [foot[0] + (top[0] - foot[0]) * k, foot[1] + (top[1] - foot[1]) * k], l = Math.hypot(top[0] - q[0], top[1] - q[1]);
    put(b, F.f, new T.BoxGeometry(l, 0.24, 0.62).rotateZ(Math.atan2(top[1] - q[1], top[0] - q[0])), (q[0] + top[0]) / 2, (q[1] + top[1]) / 2, -0.12, PALE);
    for (const u of [0.02, 0.36, 0.7]) if (u >= k) {
      const x = foot[0] + (top[0] - foot[0]) * u, yy = foot[1] + (top[1] - foot[1]) * u;
      put(b, F.f, new T.BoxGeometry(0.55, 0.6, 0.6), x, yy + 0.2, -0.12, PALE); put(b, F.f, new T.SphereGeometry(0.26, 7, 5), x, yy + 0.72, -0.12, PALE);
    }
  }
  put(b, F.f, new T.BoxGeometry(2, 1.5, 0.7), ax, 24.75, -0.15, PALE);
  put(b, F.f, new T.BoxGeometry(2.7, 0.35, 1.1), ax, 25.65, -0.15, LEAD);
  put(b, F.f, new T.SphereGeometry(0.34, 8, 6), ax, 26.1, -0.15, PALE);
}

/** Low white house against the church, and the low sheds along the alley. */
function annexes(b: BuildingTools) {
  const x0 = X1 - 0.2, x1 = 15.08, z0 = -14.99, z1 = -9.47, zc = (z0 + z1) / 2, xc = (11.3 + x1) / 2, h = 4.25;
  b.box((x0 + x1) / 2, 0, zc, x1 - x0, h, z1 - z0, SASH);
  b.box((x0 + x1) / 2 + 0.1, 0, zc, x1 - x0 + 0.1, 0.5, z1 - z0 + 0.16, PALE);
  b.box((x0 + x1) / 2 + 0.12, h, zc, x1 - x0 + 0.24, 0.26, z1 - z0 + 0.5, SASH);
  const roof = new T.ConeGeometry(Math.SQRT1_2, 2.9, 4, 1).rotateY(Math.PI / 4).scale(x1 - 11.3 + 0.5, 1, z1 - z0 + 0.4);
  b.add(roof, SLATE, xc, h + 0.26 + 1.45, zc);
  const E = skin([x1 - SKIN, z1], [x1 - SKIN, z0]), S = skin([11.3, z1 - SKIN], [x1, z1 - SKIN]);
  for (const t of [2.1, 4.2]) { slab(b, E.f, t, 1.75, 1.05, 2, 0.08, IRON); for (const y of [2, 3.4]) slab(b, E.f, t + 0.6, y, 0.3, 0.08, 0.1, IRON); }
  slab(b, S.f, 2.6, 1.75, 1, 2, 0.08, IRON);
  // sheds: brick with a lead lean-to roof, wide black doors under wire-glass lights
  const w0 = -18.81, za = -9.76, zb = 4.96, W = skin([w0 + SKIN, za], [w0 + SKIN, zb]);
  b.box((w0 + X0) / 2 + 0.2, 0, (za + zb) / 2, X0 - w0 + 0.4, 3.45, zb - za, BRICK);
  b.add(new T.ExtrudeGeometry(new T.Shape([[w0 - 0.12, 3.45], [X0 + 0.2, 3.45], [X0 + 0.2, 4.05], [w0 - 0.12, 3.6]].map(p => new T.Vector2(p[0], p[1]))), {depth: zb - za + 0.1, bevelEnabled: false}), LEAD, 0, 0, za - 0.05);
  for (const [t, w] of [[3.6, 1], [5.6, 2.5], [10.4, 2.5]] as const) {
    slab(b, W.f, t, 0.1, w + 0.3, 3.2, 0.05, SASH); slab(b, W.f, t, 0.1, w, 2.15, 0.1, IRON);
    slab(b, W.f, t, 2.42, w, 0.72, 0.09, DARK); slab(b, W.f, t, 2.3, w + 0.3, 0.12, 0.16, SASH);
    if (w > 2) slab(b, W.f, t, 2.42, 0.1, 0.72, 0.13, SASH);
  }
  // sunken yard under the tall window near the tower: low wall and iron railing, two old stone tablets above it
  const y0 = X1, y1 = 11.19, zs = 5.06, ze = 10.14;
  b.box((y0 + y1) / 2, 0, (zs + ze) / 2, y1 - y0, 0.45, ze - zs, BRICK);
  b.box((y0 + y1) / 2 + 0.03, 0.45, (zs + ze) / 2, y1 - y0 + 0.1, 0.14, ze - zs, PALE);
  for (const y of [0.85, 1.55]) b.box(y1 - 0.12, y, (zs + ze) / 2, 0.06, 0.06, ze - zs, IRON);
  for (let i = 0; i <= 17; i++) b.box(y1 - 0.12, 0.59, zs + 0.06 + (ze - zs - 0.12) * i / 17, 0.05, 1.15, 0.05, IRON);
  const Y = skin([X1 - SKIN, ze], [X1 - SKIN, zs]);
  for (const t of [1.8, 2.9]) { slab(b, Y.f, t, 2.75, 0.75, 0.5, 0.1, PALE); slab(b, Y.f, t, 3.25, 0.42, 0.5, 0.12, PALE); }
}

/** The tower: brick to 30 m, stone stage with a free column at each corner, clocks of 1614, lead lantern with the open belfry. */
function tower(b0: BuildingTools) {
  const CX = -14.1, CZ = 15.45, H = 4.78;
  const at = (add: BuildingTools['add']): BuildingTools['add'] => (g, c, x = 0, y = 0, z = 0, a = 0) => add(g, c, x + CX, y, z + CZ, a);
  const b = {...b0, add: at(b0.add), box: (x: number, y: number, z: number, w: number, h: number, d: number, c: Col, a = 0) => b0.box(x + CX, y, z + CZ, w, h, d, c, a)} as BuildingTools;
  const i = H - SKIN, corners: Pt[] = [[-i, i], [i, i], [i, -i], [-i, -i]];
  b.box(0, 0, 0, 2 * i, 30.1, 2 * i, BRICK);
  for (let k = 0; k < 4; k++) {
    const F = skin(corners[k], corners[(k + 1) % 4], true, true), m = F.len / 2, f = F.f, door = k === 0 || k === 3;
    const blind = [arched(m, 12.3, 1.9, 4.1, {back: PALE}), arched(m, 18.95, 2, 5.4, {back: PALE}), ...[-1, 1].map(s => arched(m + s * 0.72, 24.85, 0.95, 2.6, {back: DARK, depth: 0.3}))];
    const panels = [-1, 1].flatMap(s => [hole(m + s * 3.1, 12.3, 1, 4.6, {back: BRICK, depth: 0.14}), hole(m + s * 3.1, 18.95, 1, 4.6, {back: BRICK, depth: 0.14}), hole(m + s * 3.1, 24.6, 0.75, 1.2, {back: DARK})]);
    const low = door ? [arched(m, 0, 1.7, 3.1, {back: DARK, depth: 0.3}), hole(m, 8.2, 0.35, 1.2, {back: DARK})] : [];
    cutWall(b, F, [[0, 0], [F.len, 0], [F.len, 30], [0, 30]], [...blind, ...panels, ...low], BRICK);
    if (door) {
      archBand(b, f, m, 3.6, 1.25, 1.7, 0.16, PALE, 0, 12);
      for (const s of [-1, 1]) for (let y = 0, q = 0; y < 3.5; y += 0.6, q++) slab(b, f, m + s * (1.4 + (q % 2) * 0.1), y, 0.6 + (q % 2) * 0.2, 0.6, 0.16, PALE, 0, true);
      archBand(b, f, m, 2.25, 0.85, 1.1, 0.12, PALE, 0, 8);
      slab(b, f, m, 0, 1.5, 2.15, 0.06, IRON, -0.3);
      ringSlab(b, f, m, 4.1, 0.4, 0.62, 0.14, PALE, 0, 12); disc(b, f, m, 4.1, 0.42, 0.05, IRON, 0, 10);
      slab(b, f, m, 7.95, 0.9, 0.25, 0.14, PALE);
    }
    for (const w of blind.slice(0, 2)) { archBand(b, f, m, w.top - w.w / 2, w.w / 2, w.w / 2 + 0.28, 0.1, PALE, 0, 8); for (const s of [-1, 1]) slab(b, f, m + s * (w.w / 2 + 0.14), w.y, 0.28, w.top - w.w / 2 - w.y, 0.1, PALE, 0, s > 0 ? 'right' : 'left'); }
    for (const w of blind.slice(2)) { archBand(b, f, w.t, w.top - w.w / 2, w.w / 2, w.w / 2 + 0.2, 0.12, PALE, 0, 7); for (const s of [-1, 1]) slab(b, f, w.t + s * 0.575, w.y, 0.2, w.top - w.w / 2 - w.y, 0.12, PALE, 0, true); }
    archBand(b, f, m, 26.85, 1.95, 2.3, 0.12, PALE, 0, 12);
    for (const s of [-1, 1]) { ringSlab(b, f, m + s * 3.1, 27.75, 0.42, 0.85, 0.14, PALE, 0, 14); slab(b, f, m + s * 3.1, 24.35, 1.1, 0.25, 0.12, PALE); }
    for (const [y, h, d] of [[9.75, 0.35, 0.22], [11.85, 0.25, 0.1], [17.45, 0.3, 0.12], [18.4, 0.35, 0.2]]) slab(b, f, m, y, F.len + 2 * d - 0.02, h, d, PALE);
    for (const [e, s] of [[0, 1], [F.len, -1]] as const) for (let y = 0.02, q = k % 2; y < 28.6; y += 0.95, q++) if (Math.abs(y - 9.7) > 0.5) slab(b, f, e + s * (0.4 + (q % 2) * 0.17), y, 0.8 + (q % 2) * 0.34, 0.5, 0.09, PALE, 0, true);
    // cornice under the gallery: architrave, brick frieze with stone consoles, moulding
    slab(b, f, m, 28.75, F.len + 0.3, 0.3, 0.16, PALE);
    for (const u of [-4.4, -1.5, 1.5, 4.4]) slab(b, f, m + u, 29.05, 0.62, 0.95, 0.5, PALE);
    // shallow niche between two pairs of pilasters on the stone stage, balustrade in front
    const S = skin([corners[k][0] * 3.32 / i, corners[k][1] * 3.32 / i], [corners[(k + 1) % 4][0] * 3.32 / i, corners[(k + 1) % 4][1] * 3.32 / i]), c = S.len / 2;
    poly(b, S.f, c, 32.1, [[-1.05, 0], [1.05, 0], ...Array.from({length: 9}, (_, j): Pt => [1.05 * Math.cos(Math.PI * j / 8), 3.4 + 1.05 * Math.sin(Math.PI * j / 8)])], 0.04, PALE);
    archBand(b, S.f, c, 35.5, 1.05, 1.32, 0.16, CREAM, 0, 8);
    for (const s of [-1, 1]) {
      slab(b, S.f, c + s * 1.19, 32.1, 0.27, 3.4, 0.16, CREAM, 0, true);
      slab(b, S.f, c + s * 1.98, 30.7, 1, 6.3, 0.24, CREAM); slab(b, S.f, c + s * 1.98, 36.4, 1.14, 0.45, 0.34, CREAM);
      slab(b, S.f, c + s * 1.98, 30.7, 1.14, 1.1, 0.34, CREAM);
    }
    const G = (H + 0.05) - (3.32 + SKIN); // gallery front
    for (const [y, h, d] of [[30.7, 0.18, 0.3], [31.6, 0.18, 0.34]]) put(b, S.f, new T.BoxGeometry(5.2, h, d).translate(0, h / 2, 0), c, y, G, CREAM);
    for (let j = 0; j < 9; j++) put(b, S.f, new T.BoxGeometry(j % 8 ? 0.17 : 0.4, 0.72, j % 8 ? 0.17 : 0.32), c - 2.4 + j * 0.6, 31.24, G, CREAM);
    // clock of the year 1614 in a stone frame under a small pediment
    const K = skin([corners[k][0] * 2.95 / i, corners[k][1] * 2.95 / i], [corners[(k + 1) % 4][0] * 2.95 / i, corners[(k + 1) % 4][1] * 2.95 / i]), q = K.len / 2, face = 0.55;
    slab(b, K.f, q, 38.9, 3.1, 4.35, face, CREAM, -0.6);
    slab(b, K.f, q, 38.9, 3.1, 0.3, face + 0.15, PALE); slab(b, K.f, q, 42.05, 3.1, 0.2, 0.14, PALE); slab(b, K.f, q, 43.1, 3.3, 0.22, 0.4, PALE);
    slab(b, K.f, q, 39.45, 2.4, 2.45, 0.08, RED, 0); slab(b, K.f, q, 42.32, 2.2, 0.72, 0.08, RED, 0);
    letters(b, K.f, '1614', q, 42.42, 0.08, 0.075, 0.04, GILT);
    poly(b, K.f, q, 43.32, [[-1.55, 0], [1.55, 0], [0, 0.85]], 0.3, PALE, -0.2);
    for (let h = 0; h < 12; h++) { const a = h * Math.PI / 6; put(b, K.f, new T.BoxGeometry(0.13, 0.36, 0.05).rotateZ(-a), q + 0.92 * Math.sin(a), 40.67 + 0.92 * Math.cos(a), 0.11, GILT); }
    ringSlab(b, K.f, q, 40.67, 0.62, 0.68, 0.11, GILT, 0, 16);
    for (const [a, l] of [[-0.75, 0.75], [2.0, 0.5]]) put(b, K.f, new T.BoxGeometry(0.09, l, 0.05).translate(0, l / 2, 0).rotateZ(-a), q, 40.67, 0.15, GILT);
  }
  // gallery floor and stone stage
  b.box(0, 30, 0, 2 * H + 0.8, 0.35, 2 * H + 0.8, PALE); b.box(0, 30.35, 0, 2 * H + 1.2, 0.35, 2 * H + 1.2, PALE);
  column(b, cutSquare(3.67, 2.6), 30.7, 6.4, CREAM);
  column(b, cutSquare(3.95, 2.75), 37.1, 0.75, CREAM); column(b, cutSquare(4.35, 2.95), 37.85, 0.6, PALE);
  column(b, cutSquare(3.6, 2.5), 38.45, 0.95, CREAM);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 3.95, z = sz * 3.95;
    b.box(x, 30.7, z, 1.2, 0.95, 1.2, CREAM); b.box(x, 31.65, z, 1.3, 0.18, 1.3, PALE);
    b.add(new T.CylinderGeometry(0.42, 0.5, 4.75, 12, 1, true), CREAM, x, 34.2, z);
    b.box(x, 36.55, z, 1.15, 0.55, 1.15, PALE); b.box(x, 37.12, z, 1.3, 0.72, 1.3, CREAM); b.box(x, 37.86, z, 1.8, 0.65, 1.8, PALE);
    b.box(x - sx * 0.75, 37.14, z - sz * 0.75, 1.1, 0.7, 1.1, CREAM, Math.PI / 4); b.box(x - sx * 0.7, 37.88, z - sz * 0.7, 1.5, 0.46, 1.5, PALE, Math.PI / 4);
    b.box(x, 38.44, z, 1.05, 1.15, 1.05, CREAM); b.box(x, 39.59, z, 1.25, 0.18, 1.25, PALE); b.box(x - sx * 0.9, 38.42, z - sz * 0.9, 1.7, 0.95, 0.5, CREAM, sx * sz * Math.PI / 4);
    b.add(new T.SphereGeometry(0.32, 7, 5).scale(1, 1.2, 1), LEAD, x, 40.1, z); b.add(new T.ConeGeometry(0.12, 0.5, 5), GILT, x, 40.65, z);
  }
  // lead lantern
  column(b, octagon(3.3), 39.4, 0.6, LEAD); column(b, octagon(3), 40, 7.4, LEAD);
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4, on = (g: T.BufferGeometry, y: number, r: number, c: Col) => b.add(g.translate(0, y, r).rotateY(a), c);
    on(new T.BoxGeometry(1.7, 2, 0.1), 45.6, 3.02, LEAD); on(new T.BoxGeometry(1.25, 1.5, 0.1), 45.6, 3.1, SLATE);
    const e = a + Math.PI / 8, R = (r: number, y: number, g: T.BufferGeometry, c: Col) => b.add(g.rotateY(e), c, r * Math.sin(e), y, r * Math.cos(e));
    // belfry: a post at each corner, a round arch between them, a bell in each
    R(2.32, 52.4, new T.BoxGeometry(0.5, 6.4, 0.45), LEAD);
    R(2.72, 49.75, new T.BoxGeometry(0.36, 1.6, 0.36), LEAD); R(2.72, 50.85, new T.ConeGeometry(0.17, 0.75, 6), LEAD);
    R(1.75, 60.1, new T.ConeGeometry(0.15, 0.9, 5), LEAD);
    const w = 0.72, arch = new T.Shape([[w + 0.12, 0], [w + 0.12, 1.5], [-w - 0.12, 1.5], [-w - 0.12, 0], ...Array.from({length: 7}, (_, j) => [-w * Math.cos(Math.PI * j / 6), w * Math.sin(Math.PI * j / 6)])].map(p => new T.Vector2(p[0], p[1])));
    on(new T.ExtrudeGeometry(arch, {depth: 0.3, bevelEnabled: false}), 54.15, 1.93, LEAD);
    on(new T.BoxGeometry(1.6, 0.9, 0.3), 49.7, 2.05, LEAD);
    on(new T.CylinderGeometry(0.16, 0.44, 0.75, 9), 53.2, 1.55, GILT);
    for (let j = 0; j < 4; j++) { const u = (j + 0.5) / 4 - 0.5; on(new T.BoxGeometry(0.13, 0.85, 0.13).translate(u * 2.75, 0, 0), 48.45, 3.32, LEAD); }
  }
  column(b, octagon(3.45), 47.4, 0.3, LEAD); column(b, octagon(3.62), 47.7, 0.32, LEAD); column(b, octagon(3.45), 48.85, 0.18, LEAD); column(b, octagon(2.5), 48.02, 1.25, LEAD);
  b.add(new T.CylinderGeometry(0.55, 0.55, 6.5, 8), LEAD, 0, 52.4, 0);
  column(b, octagon(2.5), 55.55, 0.5, LEAD); column(b, octagon(2.95), 56.05, 0.4, LEAD); column(b, octagon(2.65), 56.45, 0.3, LEAD);
  const turned = (pts: Pt[], y: number, c: Col, n = 8) => b.add(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n, Math.PI / 8), c, 0, y, 0);
  turned([[0.001, 0], [2.3, 0], [2.25, 0.9], [1.95, 1.7], [1.5, 2.2], [1.6, 2.5], [1.55, 2.9], [0.95, 3.4], [0.5, 3.9], [0.36, 4.6], [0.001, 4.65]], 56.75, LEAD);
  for (let k = 0; k < 2; k++) b.add(new T.TorusGeometry(0.75, 0.09, 5, 14).rotateY(k * Math.PI / 2), LEAD, 0, 62.1, 0);
  b.add(new T.TorusGeometry(0.75, 0.1, 5, 14).rotateX(Math.PI / 2), GILT, 0, 62.1, 0);
  b.add(new T.CylinderGeometry(0.07, 0.12, 7.4, 6), IRON, 0, 64.9, 0);
  b.add(new T.SphereGeometry(0.36, 9, 7), GILT, 0, 64, 0);
  b.box(0, 66.3, 0, 1.5, 0.09, 0.09, IRON); b.box(0, 66.3, 0, 0.09, 0.09, 1.5, IRON);
  b.add(new T.OctahedronGeometry(0.4).scale(1.6, 0.9, 0.25), GILT, 0, 68.5, 0);
}

export function buildZuiderkerk(_w: number, _d: number, tools: BuildingTools) {
  const b = inChurchFrame(tools), i = SKIN;
  b.box((X0 + X1) / 2, 0, (Z0 + Z1) / 2, X1 - X0 - 2 * i, 9.75, Z1 - Z0 - 2 * i, BRICK);
  roofs(b);
  const E = skin([X1 - i, Z1 - i], [X1 - i, Z0 + i], true, true), W = skin([X0 + i, Z0 + i], [X0 + i, 10.7], true, false);
  longSide(b, {F: E, square: [14.1, 0.95, -4.95, -19.1], tall: [7.55, -12.2], posts: [17.4, 10.85, 3.85, -2.35, -8.85, -15.6, -22.3]});
  longSide(b, {F: W, square: [0.95, -5.6, -19.1], tall: [7.55, -12.35], posts: [4.3, -2.35, -9.1, -15.6, -22.4], sheds: true});
  for (const z of [7.55, -12.2]) bayRoof(b, z, 1);
  for (const z of [7.55, -12.35]) bayRoof(b, z, -1);
  const S = skin([-9.3, Z1 - i], [X1 - i, Z1 - i], false, true), N = skin([X1 - i, Z0 + i], [X0 + i, Z0 + i], true, true);
  endGable(b, S, {rose: true, left: 0, right: S.len});
  endGable(b, N, {rose: false, left: 0, right: N.len});
  buttress(b, S, S.at(1.9), 1.3, 11.3, 1.24); buttress(b, S, S.at(9.2), 1.28, 9.15, 1.24); buttress(b, S, S.at(-8.5), 1.4, 12, 1.2);
  annexes(b);
  tower(b);
}
