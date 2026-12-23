/**
 * Escape's back on the Amstel (BAG pand 0363100012171128): a brick front of 16.35 m between concrete dressings, with a low block standing
 * forward under one wide band of glass, a prow-shaped bay up each side and a deep eave over the whole.
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0) rectified onto the pand's own wall: recording_2025-06-19_03-28-47_01177 (2025),
 * TMX7316010203-001051_pano_0002_003322 (2019), -002359_pano_0002_000023 (2021), and from across the river
 * TMX7316010203-000354_pano_0001_001370 (2017), which gives the heights without the lean of the close ones.
 *
 * `t` runs from the viewer's left on the main wall, `s` along the low block's own front; y = 0 is the pavement.
 */
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, type Col, type Hole, type P2} from './masonry-front-kit';

const BRICK: Col = 'brick', GREY: Col = 'greyBrick', PALE: Col = 'stone', FRAME: Col = 'white', DOOR: Col = 'slate';
const FOOT = -0.3, EAVE = 15.45, TOP = 16.0, LEN = 16.35, BLOCK = [2.82, 13.49] as const, CANOPY = 8.85, BACK = -0.15;
const hole = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});
const mirror = (n: number) => LEN - n;

/** Walls of the 3DBAG shell this file draws itself: every wall on the Amstel between the two outer corners. */
export function onAmstel(ring: readonly P2[], surface: {type: string; rings: readonly (readonly (readonly number[])[])[]}): boolean {
  const line = ring.slice(2, 12), near = (p: readonly number[]) => line.some(q => Math.hypot(q[0] - p[0], q[1] - p[2]) < 0.05);
  return surface.type === 'WallSurface' && surface.rings[0].every(near);
}

export function buildEscapeAmstel(b: BuildingTools, ring: readonly P2[]) {
  const f = new Front(b, ring[2], ring[11]);
  upper(f); eave(f);
  side(b, f, false); side(b, f, true);
  block(b, f, ring);
}

const sash = (f: Front, h: Hole, o = 0) => { f.glaze(h, {frame: FRAME, depth: 0.16, bar: 0.07, lights: 1, rail: true}, o); f.box(h.t - h.w / 2 - 0.06, h.t + h.w / 2 + 0.06, h.y0 - 0.1, h.y0, o, o + 0.07, GREY); };

/** The two upper storeys over the low block: three groups of three narrow windows, twice. */
function upper(f: Front) {
  const l = 3.05, r = mirror(3.05), holes: Hole[] = [];
  for (const c of [4.9, LEN / 2, mirror(4.9)]) for (const d of [-0.84, 0, 0.84]) for (const [y0, y1] of [[9.95, 11.25], [13.2, 14.7]]) holes.push(hole(c + d, 0.56, y0, y1));
  f.wall(rect(l, r, CANOPY, EAVE), holes, BRICK, BACK, 0.16);
  for (const h of holes) f.glaze(h, {frame: FRAME, depth: 0.16, bar: 0.07, lights: 1, rail: true}, BACK);
  // the recess's own jambs, against the side walls
  f.box(l, l + 0.06, CANOPY, EAVE, BACK, 0, BRICK); f.box(r - 0.06, r, CANOPY, EAVE, BACK, 0, BRICK);
  f.box(l + 0.06, r - 0.06, 14.9, EAVE, BACK, BACK + 0.08, GREY);
  for (const c of [4.9, LEN / 2, mirror(4.9)]) {
    f.box(c - 1.4, c + 1.4, 11.25, 11.52, BACK, BACK + 0.05, GREY);
    f.box(c - 1.42, c + 1.42, 13.0, 13.14, BACK, BACK + 0.14, GREY);
  }
  for (const t of [3.29, 6.54, mirror(6.54), mirror(3.29)]) { f.box(t - 0.17, t + 0.17, 12.2, 13.35, BACK, BACK + 0.2, GREY); f.box(t - 0.06, t + 0.06, 11.7, 12.2, BACK, BACK + 0.12, GREY); }
}

/** The deep eave: a raking soffit behind a pale fascia. */
function eave(f: Front) {
  f.run([[-0.2, EAVE], [0.05, EAVE], [0.8, 15.74], [0.8, TOP - 0.1], [-0.2, TOP - 0.1]], 0, LEN, GREY);
  f.box(0, LEN, 15.72, TOP + 0.03, 0.8, 0.86, PALE);
}

/** One end of the front: brick wall, prow bay with a slim window on each cheek, concrete porch and door. */
function side(b: BuildingTools, f: Front, right: boolean) {
  const X = (t: number) => right ? mirror(t) : t, span = (p: number, q: number) => (right ? [mirror(q), mirror(p)] : [p, q]) as [number, number];
  const at = (p: number, q: number, y0: number, y1: number, o0: number, o1: number, c: Col) => { const [l, r] = span(p, q); f.box(l, r, y0, y1, o0, o1, c); };
  const wall = (p: number, q: number, y0: number, y1: number, hs: Hole[] = [], c: Col = BRICK, d = 0.16) => { const [l, r] = span(p, q); f.wall(rect(l, r, y0, y1), hs, c, 0, d); };
  const P0 = 0.45, APEX = 1.35, P1 = 2.25, OUT = 0.42, LOW = 3.4;
  // main wall either side of the prow
  wall(0, P0, LOW, EAVE); wall(P1, 3.05, LOW, EAVE);
  // the two cheeks
  const plan: [number, number][] = [[P0, 0], [APEX, OUT], [P1, 0]];
  for (let k = 0; k < 2; k++) {
    const ends = [f.at(X(plan[k][0]), plan[k][1]), f.at(X(plan[k + 1][0]), plan[k + 1][1])], c = new Front(b, ends[right ? 1 : 0], ends[right ? 0 : 1]), m = c.len / 2 + (k ? 1 : -1) * (right ? -1 : 1) * 0.04;
    const hs = [[6.8, 8.45], [9.95, 11.55], [13.2, 14.85]].map(([y0, y1]) => hole(m, 0.5, y0, y1)), slits = [-0.17, 0.17].map(d => hole(m + d, 0.18, 3.8, 5.0));
    c.wall(rect(0, c.len, 5.25, EAVE), hs, BRICK, 0, 0.16);
    c.wall(rect(0, c.len, LOW, 5.25), slits, GREY, 0, 0.12);
    for (const h of slits) c.face(outline(h), [], -0.12, DOOR);
    for (const h of hs) { sash(c, h); c.box(m - 0.36, m + 0.36, h.y1, h.y1 + 0.26, 0, 0.035, GREY); }
  }
  // the carved post on the prow's edge, and the concrete hood over the porch
  at(APEX - 0.13, APEX + 0.13, LOW, 5.6, OUT - 0.2, OUT + 0.1, GREY);
  at(0.05, 2.75, 2.75, LOW, -0.2, 0.55, GREY); at(APEX - 0.75, APEX + 0.75, 2.9, LOW + 0.12, 0.55, 0.68, GREY);
  // the porch: jambs, a door set well back, side parapets and a step
  const door = hole(X(1.35), 1.5, 0.12, 2.75);
  wall(0, 3.05, FOOT, 2.75, [door], GREY, 0.3);
  if (right) f.glaze(door, {frame: FRAME, depth: 0.3, bar: 0.09, lights: 3, transoms: [2.3], rail: true});
  else { f.face(outline(door), [], -0.3, DOOR); f.box(door.t - 0.02, door.t + 0.02, 0.12, 2.75, -0.3, -0.26, GREY); }
  at(0.05, 0.42, FOOT, 1.25, 0, 0.7, GREY); at(2.28, 2.62, FOOT, 1.25, 0, 0.5, GREY); at(0.42, 2.28, FOOT, 0.12, 0, 0.45, GREY);
  wall(2.62, 3.05, 2.75, LOW); wall(0, 0.05, 2.75, LOW); at(0.05, 2.62, 2.75, LOW, -0.25, -0.2, GREY);
}

/** The low block: concrete foot with doors, three windows, and the band of glass that turns both corners. */
function block(b: BuildingTools, f: Front, ring: readonly P2[]) {
  const g = new Front(b, ring[7], ring[8]), W = g.len, SILL = 6.05;
  const doors = [hole(1.7, 0.95, 0.05, 2.0)], niches = [3.9, 4.8, 5.65].map(t => hole(t, 0.6, 0.45, 1.65)), vents = [hole(7.35, 0.55, 0.45, 1.65), hole(8.25, 0.55, 0.45, 1.65)];
  g.wall(rect(0, W, FOOT, 2.15), [...doors, ...niches, ...vents], GREY, 0, 0.14);
  for (const h of [...doors, ...niches, ...vents]) g.face(outline(h), [], -0.14, DOOR);
  for (const [t, y0, c] of [[1.7, 0.85, 'red'], [3.9, 0.6, 'pink'], [4.8, 0.6, 'gold'], [5.65, 0.6, 'copper'], [8.25, 0.6, 'pink']] as [number, number, Col][]) g.box(t - (y0 > 0.8 ? 0.36 : 0.2), t + (y0 > 0.8 ? 0.36 : 0.2), y0, y0 + (y0 > 0.8 ? 1.0 : 0.6), -0.14, -0.1, c);
  // brick stripes through the concrete foot
  const gaps: [number, number][] = [[0, 1.1], [2.3, 3.5], [6.05, 7.0], [8.62, W]];
  for (const [l, r] of gaps) for (const y of [0.78, 1.4]) g.box(l, r, y, y + 0.3, 0, 0.035, BRICK);
  const wins = [hole(1.67, 1.6, 2.75, 4.78), hole(W / 2, 2.25, 2.75, 4.78), hole(W - 1.67, 1.6, 2.75, 4.78)];
  g.wall(rect(0, W, 2.15, SILL), wins, BRICK, 0, 0.2);
  wins.forEach((h, i) => {
    g.glaze(h, {frame: FRAME, depth: 0.2, bar: 0.09, lights: 1, transoms: [4.28], rail: true});
    for (const t of i === 1 ? [h.t - 0.56, h.t + 0.56] : [h.t]) g.face(rect(t - 0.04, t + 0.04, 4.28, h.y1 - 0.09), [], -0.125, FRAME);
    g.box(h.t - h.w / 2 - 0.16, h.t + h.w / 2 + 0.16, h.y1, h.y1 + 0.27, 0, 0.05, GREY); g.box(h.t - h.w / 2 - 0.06, h.t + h.w / 2 + 0.06, h.y0 - 0.12, h.y0, 0, 0.08, GREY);
  });
  g.box(0, W, 2.05, 2.17, 0, 0.05, GREY);
  // the band of glass: five lights between posts, with top lights
  const band = hole(W / 2, W - 0.2, SILL + 0.12, 8.6);
  g.wall(rect(0, W, SILL, CANOPY), [band], PALE, 0, 0.12);
  g.glaze(band, {frame: FRAME, depth: 0.12, bar: 0.09, lights: 1, transoms: [7.98], rail: true});
  for (const t of [2.35, 3.55, W - 3.55, W - 2.35]) g.face(rect(t - 0.045, t + 0.045, band.y0 + 0.09, band.y1 - 0.09), [], -0.04, FRAME);
  // the chamfered cheeks, back to the main wall
  for (const [p, q] of [[ring[5], ring[7]], [ring[8], ring[10]]]) {
    const c = new Front(b, p, q), h = hole(c.len / 2, c.len - 0.24, SILL + 0.12, 8.6);
    c.wall(rect(0, c.len, FOOT, 2.15), [], GREY); c.wall(rect(0, c.len, 2.15, SILL), [], BRICK);
    c.wall(rect(0, c.len, SILL, CANOPY), [h], PALE, 0, 0.12); c.glaze(h, {frame: FRAME, depth: 0.12, bar: 0.08, lights: 1, transoms: [7.98], rail: true});
  }
  // the canopy: a flat pale slab, wider than the glass, with cut corners
  const [l, r] = BLOCK, plan: P2[] = [[l - 0.22, BACK - 0.1], [l - 0.22, 0.12], [l + 0.55, 0.86], [r - 0.55, 0.86], [r + 0.22, 0.12], [r + 0.22, BACK - 0.1]];
  const lo = CANOPY - 0.02, hi = CANOPY + 0.26, mid: P2 = [LEN / 2, 0];
  plan.forEach((p, i) => {
    const q = plan[(i + 1) % plan.length];
    f.quad([p[0], lo, p[1]], [q[0], lo, q[1]], [q[0], hi, q[1]], [p[0], hi, p[1]], PALE);
    f.tris([[mid[0], hi, mid[1]], [p[0], hi, p[1]], [q[0], hi, q[1]]], PALE); f.tris([[mid[0], lo, mid[1]], [q[0], lo, q[1]], [p[0], lo, p[1]]], PALE);
  });
  // rain pipes in the corners
  for (const t of [l - 0.12, r + 0.12]) f.box(t - 0.05, t + 0.05, 0, CANOPY, 0.03, 0.13, GREY);
}
