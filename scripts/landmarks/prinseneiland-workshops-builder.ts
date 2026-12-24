import * as T from 'three';
import {clapboards} from '../../src/canalRecall/landmarks/jettyProfile';
import type {BuildingTools} from './cultural-builders';
import source from './prinseneiland-workshops-footprints.json';

/**
 * Three small workshops side by side on the Prinseneiland, their ends to the street (east) and to the water (west), south to
 * north (ride note 365ab938, "weird building"):
 *  - 0363100012177045 (2006): orange-brown lapped boards, a low grey sheet gable, a dark garage door and a white-framed door,
 *    tall narrow windows high in the south side; a glazed gable to the water.
 *  - 0363100012177044: a brown lapped timber ground floor with wood-framed workshop doors under a planted canopy, and above
 *    it, set back, a dark blue board-and-batten hall under a barrel roof with a broad wood-framed window; a stair and landing
 *    at the water end.
 *  - 0363100012177043: brown brick with a low stepped gable, a relief stone over a wide dark green roller door; a cream
 *    rendered gable with two small windows to the water.
 * Panoramas (Gemeente Amsterdam, CC BY 4.0): recording_2025-06-17_11-17-15_00224 and _00226 (street ends),
 * TMX7316010203-002856_pano_0001_000037 (orange front, December 2022), TMX7316010203-001973_pano_0000_000235..237 (water ends,
 * January 2021). Plans BAG; eaves and ridges 3DBAG, the storey lines from the crops.
 * Not seen, drawn plain: the long north side behind the trees. Not drawn: plants, the wall lamp, lettering plates.
 */
type Col = Parameters<BuildingTools['add']>[1];
const C = {boards: 'gold', timber: 'bronze', hall: 'blue', batten: 'dark', wood: 'copper', brick: 'brick', cream: 'stone', sheet: 'concrete', roof: 'slate', door: 'green', white: 'white', glass: 'glass', plant: 'pink'} as const satisfies Record<string, Col>;

/** A window hole in a wall: its middle along the wall, its foot, width and height. */
type Hole = {s: number; y: number; w: number; h: number};
/** How far the glass stands back in its wall. */
const REVEAL = 0.18;
const rectHole = (h: Hole, s = h.s) => new T.Path([[s - h.w / 2, h.y], [s - h.w / 2, h.y + h.h], [s + h.w / 2, h.y + h.h], [s + h.w / 2, h.y]].map(p => new T.Vector2(p[0], p[1])));

/** The outer REVEAL of a wall, its holes cut out, without the face that lies against the wall behind
 *  (`facesBack`: the wall looks along -z, as the water ends do). */
function skinOf(shape: T.Shape, facesBack = false): T.BufferGeometry {
  const g = new T.ExtrudeGeometry(shape, {depth: REVEAL, bevelEnabled: false}), p = g.getAttribute('position'), keep: number[] = [];
  for (let i = 0; i < p.count; i += 3) if ([0, 1, 2].some(k => Math.abs(p.getZ(i + k) - (facesBack ? REVEAL : 0)) > 1e-6)) for (let k = 0; k < 3; k++) keep.push(p.getX(i + k), p.getY(i + k), p.getZ(i + k));
  const open = new T.BufferGeometry(); open.setAttribute('position', new T.Float32BufferAttribute(keep, 3)); open.computeVertexNormals();
  const n = keep.length / 3; open.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(n * 2), 2));
  return open;
}

/** A shed: `s` runs along its street end from the south corner north, `t` from the street end back to the water, `y` up. */
function shed(b: BuildingTools, plan: number[][]) {
  const [se, ne, nw, sw] = plan.map(p => new T.Vector2(p[0], p[1]));
  const u = ne.clone().sub(se), W = u.length(); u.normalize();
  const n = new T.Vector2(-u.y, u.x), L = (se.clone().sub(sw).dot(n) + ne.clone().sub(nw).dot(n)) / 2, a = Math.atan2(n.x, n.y);
  const at = (s: number, t: number) => se.clone().addScaledVector(u, s).addScaledVector(n, -t);
  /** A box centred at (s, t), standing on y. */
  const box = (s: number, y: number, t: number, w: number, h: number, d: number, c: Col) => { const q = at(s, t); b.box(q.x, y, q.y, w, h, d, c, a); };
  /** A profile across the shed (s, y), drawn from t0 back to t1. */
  const run = (profile: number[][], t0: number, t1: number, c: Col) => {
    const g = new T.ExtrudeGeometry(new T.Shape(profile.map(p => new T.Vector2(p[0], p[1]))), {depth: t1 - t0, bevelEnabled: false}), q = at(0, t1);
    b.add(g, c, q.x, 0, q.y, a);
  };
  /** The same with window holes in its street end and its far end: the outer REVEAL of the wall is a skin with the holes cut out. */
  const hollow = (profile: number[][], t0: number, t1: number, c: Col, street: Hole[], far: Hole[]) => {
    const skin = (holes: Hole[], from: number, facesBack: boolean) => {
      const shape = new T.Shape(profile.map(p => new T.Vector2(p[0], p[1])));
      shape.holes.push(...holes.map(h => rectHole(h)));
      const q = at(0, from + REVEAL); b.add(skinOf(shape, facesBack), c, q.x, 0, q.y, a);
    };
    run(profile, t0 + (street.length ? REVEAL : 0), t1 - (far.length ? REVEAL : 0), c);
    if (street.length) skin(street, t0, false);
    if (far.length) skin(far, t1 - REVEAL, true);
  };
  /** A board row's stretches from a to c, clear of the windows it would cross. */
  const clear = (a0: number, a1: number, sec: number[][], holes: Hole[]) => {
    const lo = Math.min(...sec.map(p => p[1])), hi = Math.max(...sec.map(p => p[1]));
    let parts = [[a0, a1]];
    for (const h of holes) if (h.y < hi && h.y + h.h > lo) parts = parts.flatMap(([p, q]) => [[p, Math.min(q, h.s - h.w / 2 - 0.04)], [Math.max(p, h.s + h.w / 2 + 0.04), q]]).filter(([p, q]) => q - p > 0.02);
    return parts;
  };
  /** Lapped boards on the street end (s0 to s1). */
  const boardsFront = (s0: number, s1: number, y0: number, y1: number, c: Col, board = 0.3, holes: Hole[] = []) => {
    for (const sec of clapboards(0, y0, y1, {board, lap: 0.035})) for (const [p0, p1] of clear(s0, s1, sec, holes)) {
      // section (out, y) swept along s
      const g = new T.ExtrudeGeometry(new T.Shape(sec.map(p => new T.Vector2(p[0], p[1]))), {depth: p1 - p0, bevelEnabled: false});
      g.rotateY(-Math.PI / 2); g.translate(p1, 0, 0);
      const q = at(0, 0); b.add(g, c, q.x, 0, q.y, a);
    }
  };
  /** Lapped boards on the south side (t0 to t1). */
  const boardsSouth = (t0: number, t1: number, y0: number, y1: number, c: Col, board = 0.3, holes: Hole[] = []) => {
    for (const sec of clapboards(0, y0, y1, {board, lap: 0.035})) for (const [p0, p1] of clear(t0, t1, sec, holes)) {
      const g = new T.ExtrudeGeometry(new T.Shape(sec.map(p => new T.Vector2(-p[0], p[1])).reverse()), {depth: p1 - p0, bevelEnabled: false}), q = at(0, p1);
      b.add(g, c, q.x, 0, q.y, a);
    }
  };
  /** The outer REVEAL of the south side, `top` high, with its window holes (`s` runs from the street back). */
  const southSkin = (t0: number, t1: number, top: number, c: Col, holes: Hole[]) => {
    // drawn from the far end, so the wall's plan axis runs back to the street
    const shape = new T.Shape([[0, 0], [t1 - t0, 0], [t1 - t0, top], [0, top]].map(p => new T.Vector2(p[0], p[1]))), q = at(REVEAL, t1);
    shape.holes.push(...holes.map(h => rectHole(h, t1 - h.s)));
    b.add(skinOf(shape), c, q.x, 0, q.y, a - Math.PI / 2);
  };
  /** A tall framed window in the south side, its middle at t, its glass set back in the wall. */
  const southWindow = (t: number, y: number, w: number, h: number, frame: Col, fill: Col) => {
    const put = (out: number, dt: number, y0: number, ww: number, hh: number, d: number, c: Col) => { const q = at(-out, t + dt); b.box(q.x, y0, q.y, ww, hh, d, c, a - Math.PI / 2); };
    put(-REVEAL, 0, y, w, h, 0.1, fill);
    for (const e of [-1, 1]) put(0.07, e * (w / 2 + 0.04), y, 0.08, h, 0.14, frame);
    for (const y0 of [y + h, y - 0.08]) put(0.07, 0, y0, w + 0.16, 0.08, 0.14, frame);
  };
  return {W, L, box, run, hollow, boardsFront, boardsSouth, southSkin, southWindow};
}

/** A framed opening on the street end: the frame, the leaf or pane in it, and bars at the given fractions. */
type Opening = {s: number; y: number; w: number; h: number; frame: Col; fill: Col; cols?: number; rows?: number[]; t?: number; side?: 1 | -1; /** The glass stands back in a hole of the wall (`hollow`), its bars with it. */ setIn?: boolean};
function opening(box: ReturnType<typeof shed>['box'], o: Opening) {
  const t = o.t ?? 0, k = o.side ?? 1, f = 0.08;
  const back = o.setIn ? REVEAL : 0;
  if (o.setIn) box(o.s, o.y, t + k * REVEAL, o.w, o.h, 0.1, o.fill);
  else box(o.s, o.y, t - k * 0.05, o.w, o.h, 0.1, o.fill);
  for (const e of [-1, 1]) box(o.s + e * (o.w / 2 + f / 2), o.y, t - k * 0.07, f, o.h + f, 0.14, o.frame);
  box(o.s, o.y + o.h, t - k * 0.07, o.w, f, 0.14, o.frame);
  for (let i = 1; i < (o.cols ?? 1); i++) box(o.s - o.w / 2 + o.w * i / o.cols!, o.y, t - k * (0.065 - back), 0.07, o.h, 0.13, o.frame);
  for (const r of o.rows ?? []) box(o.s, o.y + o.h * r - 0.035, t - k * (0.06 - back), o.w, 0.07, 0.12, o.frame);
}

export function buildPrinseneilandWorkshops(_w: number, _d: number, b: BuildingTools) {
  // ---- the orange boarded house, 2006 --------------------------------------------------------------------------------------
  {
    const {W, L, box, run, hollow, boardsFront, boardsSouth, southSkin, southWindow} = shed(b, source.plans.orange), eave = 4.45, ridge = 5.25;
    const upper: Hole = {s: 2.35, y: 2.95, w: 0.5, h: 1.25}, south = [1.7, 4.3, 7.4, 10.5].map((s): Hole => ({s, y: 2.6, w: 0.55, h: 1.45}));
    const water: Hole[] = [{s: W / 2, y: 0.3, w: W - 0.6, h: 2.2}, {s: W / 2, y: 2.75, w: W - 0.9, h: 1.45}];
    hollow([[REVEAL, 0], [W, 0], [W, eave], [W / 2, ridge], [REVEAL, eave + 0.05]], 0, L, C.boards, [upper], water);
    southSkin(0, L, eave, C.boards, south);
    boardsFront(0, W, 0.3, eave - 0.02, C.boards, 0.3, [upper]); boardsSouth(0, L, 0.3, eave - 0.15, C.boards, 0.3, south);
    box(W / 2, 0, L / 2, W + 0.08, 0.3, L + 0.08, C.brick);
    // the grey sheet roof, its broad verge over the front
    run([[-0.12, eave - 0.32], [-0.12, eave + 0.04], [W / 2, ridge + 0.14], [W + 0.06, eave + 0.04], [W + 0.06, eave - 0.32], [W / 2, ridge - 0.22]], -0.12, 0.1, C.sheet);
    run([[-0.12, eave - 0.02], [-0.12, eave + 0.04], [W / 2, ridge + 0.14], [W + 0.06, eave + 0.04], [W + 0.06, eave - 0.02], [W / 2, ridge + 0.05]], 0.1, L + 0.1, C.sheet);
    box(-0.05, 0.3, -0.04, 0.1, eave - 0.55, 0.12, C.sheet);
    opening(box, {s: 1.65, y: 0.05, w: 2.3, h: 2.35, frame: C.door, fill: C.batten, rows: [0.25, 0.5, 0.75]});
    opening(box, {s: 3.95, y: 0.05, w: 0.85, h: 2.2, frame: C.white, fill: C.door});
    opening(box, {...upper, frame: C.white, fill: C.glass, setIn: true});
    for (const h of south) southWindow(h.s, h.y, h.w, h.h, C.white, C.glass);
    // the glazed gable to the water
    const glass = {frame: C.white, fill: C.glass, t: L, side: -1 as const, setIn: true};
    opening(box, {...water[0], cols: 4, rows: [0.5], ...glass});
    opening(box, {...water[1], cols: 4, ...glass});
  }
  // ---- the barrel-roofed hall over a timber ground floor ---------------------------------------------------------------------
  {
    const {W, L, box, run, hollow, boardsFront} = shed(b, source.plans.barrel), floor = 3.45, eave = 5.95, top = 7.35, back = 0.75, i0 = 0.35, i1 = W - 0.35;
    const lights: Hole = {s: W / 2 - 0.2, y: 2.27, w: 3.3, h: 0.8}, under: Hole = {s: W / 2 + 0.7, y: 0.9, w: 2.8, h: 1.5};
    const broad: Hole = {s: W / 2 - 0.35, y: floor + 0.5, w: 3.2, h: 1.7}, landing: Hole = {s: W / 2 + 0.6, y: floor + 1.0, w: 2.6, h: 0.95};
    hollow([[0, 0], [W, 0], [W, floor], [0, floor]], 0, L, C.timber, [lights], [under]);
    boardsFront(0, W, 0.05, floor - 0.1, C.timber, 0.24, [lights]);
    box(W / 2, floor, L / 2 - 0.15, W + 0.24, 0.16, L + 0.5, C.roof);
    box(W / 2, floor + 0.16, back / 2 - 0.2, W, 0.09, back + 0.35, C.plant);
    const arc = (lift: number, over: number) => Array.from({length: 13}, (_, k) => { const x = -1 + k / 6; return [(i0 + i1) / 2 + x * ((i1 - i0) / 2 + over), eave + lift + (top - eave) * (1 - x * x)]; });
    hollow([[i0, floor + 0.1], [i1, floor + 0.1], ...arc(0, 0).reverse()], back, L - 1.2, C.hall, [broad], [landing]);
    // the roof skin, over the front by a hand
    run([...arc(0.02, 0.16), ...arc(0.14, 0.2).reverse()], back - 0.35, L - 0.7, C.roof);
    // board and batten
    for (let s = i0 + 0.12; s < i1; s += 0.36) {
      const x = (s - (i0 + i1) / 2) / ((i1 - i0) / 2), h = eave + (top - eave) * (1 - x * x) - floor - 0.3;
      for (const [hole, t] of [[broad, back - 0.02], [landing, L - 1.18]] as const) {
        const y0 = floor + 0.18, y1 = y0 + h;
        if (Math.abs(s - hole.s) > hole.w / 2 + 0.1) { box(s, y0, t, 0.05, h, 0.05, C.batten); continue; }
        box(s, y0, t, 0.05, hole.y - y0, 0.05, C.batten);
        if (y1 > hole.y + hole.h + 0.15) box(s, hole.y + hole.h, t, 0.05, y1 - hole.y - hole.h, 0.05, C.batten);
      }
    }
    opening(box, {...broad, cols: 4, rows: [0.78], frame: C.wood, fill: C.glass, t: back, setIn: true});
    // four workshop doors under four lights
    opening(box, {s: W / 2 - 0.2, y: 0.05, w: 3.3, h: 2.1, cols: 4, frame: C.wood, fill: C.batten});
    opening(box, {...lights, cols: 4, frame: C.wood, fill: C.glass, setIn: true});
    // the water end: a landing with its rail, the stair down to the south, the wood-framed lights under and beside it
    opening(box, {...landing, cols: 3, frame: C.wood, fill: C.glass, t: L - 1.2, side: -1, setIn: true});
    opening(box, {...under, cols: 3, rows: [0.6], frame: C.wood, fill: C.glass, t: L, side: -1, setIn: true});
    for (const y of [0.55, 1.0]) box(W / 2, floor + y, L - 0.06, W - 0.2, 0.05, 0.05, C.sheet);
    for (let k = 0; k < 5; k++) box(0.15 + k * (W - 0.3) / 4, floor + 0.16, L - 0.06, 0.05, 0.9, 0.05, C.sheet);
  }
  // ---- the brick workshop --------------------------------------------------------------------------------------------------
  {
    const {W, L, box, run, hollow} = shed(b, source.plans.brick), eave = 3.85, ridge = 4.65;
    const small = [1.55, W - 1.55].map((s): Hole => ({s, y: 1.7, w: 0.75, h: 1.0}));
    hollow([[0, 0], [W, 0], [W, eave], [W / 2, ridge - 0.12], [0, eave]], 0.25, L - 0.15, C.cream, [], small);
    // the street gable, a parapet with a flat block on its point
    run([[0, 0], [W, 0], [W, eave + 0.15], [W / 2 + 0.4, ridge + 0.05], [W / 2 + 0.4, ridge + 0.25], [W / 2 - 0.4, ridge + 0.25], [W / 2 - 0.4, ridge + 0.05], [0, eave + 0.15]], 0, 0.3, C.brick);
    for (const e of [0, 1] as const) {
      const s = e * W, m = W / 2 + (e ? 0.4 : -0.4);
      run([[s, eave + 0.15], [m, ridge + 0.05], [m, ridge + 0.13], [s, eave + 0.23]], -0.04, 0.34, C.sheet);
    }
    run([[-0.05, eave], [W / 2, ridge - 0.08], [W + 0.05, eave], [W + 0.05, eave + 0.08], [W / 2, ridge + 0.0], [-0.05, eave + 0.08]], 0.3, L, C.roof);
    opening(box, {s: W / 2 - 0.05, y: 0.02, w: 3.4, h: 3.05, frame: C.batten, fill: C.door, rows: [0.2, 0.4, 0.6, 0.8]});
    box(W / 2, 3.45, -0.04, 1.15, 0.42, 0.12, C.white);
    for (const h of small) opening(box, {...h, cols: 2, frame: C.white, fill: C.glass, t: L - 0.15, side: -1, setIn: true});
  }
}

