import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {Front, openShop, outline, rect, roof, type Hole, type P2} from './masonry-front-kit';
import {C, LitFront, cantedBay, courtWindows, deck, door, entrance, flutes, hatch, mitre, moulding, off, pipe, portal, sash, stairLight, teeth, yellow, type P3} from './gratama-haga-parts';
import source from './sportstraat-gratama-noord-footprints.json';

/**
 * H.A.G.A. complex, Marathonweg and Simsonstraat north (J. Gratama, 1925; gemeentelijk monument 222149, eighteen BAG panden).
 *
 * Marathonweg: shops between black piers under a white lintel, two storeys of brown brick with wide white windows, a purple top storey under
 * a white cornice, and five stair towers standing through it with a white hatch; at both ends the front turns a cut corner with wrapped
 * windows over a low corner shop with a zinc roof. Olympiakade and Olympiaweg: five storeys over a ground storey painted near-black, stair
 * panels between white cubes, one white bay on brick, hatches in a blind attic. Simsonstraat: three storeys with a purple top storey under
 * white eaves and red pantiles, a black flared entrance under a stepped canopy per house, and in the middle a flat brick block between two
 * towers, with four white-windowed bays.
 *
 * Outline, roofs and court walls: 3DBAG LoD2.2 of the panden (sportstraat-gratama-noord-footprints.json, native metres x east, z south).
 * Fronts read from Gemeente Amsterdam panoramas (CC BY 4.0) rectified onto each wall line: TMX7316010203-001036_pano_0003_001694, _1697,
 * _1701, _1705, _1709 (Marathonweg, January 2019), _1715, _1717 (Olympiaweg), TMX7316010203-002460_pano_0003_000979, _980 (Olympiakade,
 * March 2022), _898, _917, _920 (Simsonstraat); shops and awnings: recording_2025-07-15_13-02-15_01065, _01069. The court has no public
 * view: plain windows, inferred.
 */
type Src = {surfaces: Surface[]; surfacePand: number[]; nativeRing: number[][]};
const src = source as unknown as Src;

// street lines, viewer's left to right
const MA: P2 = [75.8, -40.57], ME: P2 = [8.31, -85.27], OA: P2 = [57.41, -3.35], OE: P2 = [78.27, -35.05], KA: P2 = [2.42, -85.38], KE: P2 = [-19.56, -54.38], SA: P2 = [-13.53, -46.21], SE: P2 = [47.97, -5.64];
// the two ends of the Marathonweg: side of the terrace, end wall of the corner block, foot of the corner shop
const RS: [P2, P2] = [[72.27, -39.5], [73.81, -41.89]], RW: [P2, P2][] = [[[78.27, -35.05], [74.94, -37.24]], [[75.11, -37.51], [72.27, -39.5]]];
const LS: [P2, P2] = [[10.52, -83.81], [8.27, -81.11]], LW: [P2, P2][] = [[[8.27, -81.11], [5.5, -83.05]], [[5.42, -82.96], [2.92, -84.76]]];
const RSHOP: P2[] = [[75.11, -37.51], [76.09, -39.0], [75.8, -40.57]], LSHOP: P2[] = [[8.31, -85.27], [6.92, -84.99], [5.5, -83.05]];
const LINES: [P2, P2][] = [[MA, ME], [OA, OE], [KA, KE], [SA, SE], RS, LS, ...RW, ...LW, [[3.05, -84.94], KA], [RSHOP[0], RSHOP[1]], [RSHOP[1], RSHOP[2]], [LSHOP[0], LSHOP[1]], [LSHOP[1], LSHOP[2]]];
const onLine = (s: Surface) => LINES.some(([a, q], i) => s.rings[0].every(p => off(p, a, q) < 0.3 && (i < LINES.length - 4 || p[1] < 5)));

const LINTEL: [number, number] = [2.6, 2.84], EAVE = 9.0, PURPLE = 6.86, TOP = 13.6;
const h = (t: number, w: number, [y0, y1]: readonly [number, number]): Hole => ({t, w, y0, y1});

export function buildSportstraatGratamaNoord(_w: number, _d: number, b: BuildingTools) {
  // the terrace roof edge is one line on the photos (3DBAG steps it 13.0 to 14.1); its stair towers are drawn here
  const edge = (p: number[], pand: number) => p[1] > 12.55 && p[1] < (pand > 3 && pand < 9 ? 15.1 : 14.3) && off(p, MA, ME) < 3.7 && off(p, [14.13, -81.42], [73.81, -41.89]) < 3.7;
  const surfaces = src.surfaces.map((s, i) => ({...s, rings: s.rings.map(r => r.map(p => p[1] < 0.35 ? [p[0], 0, p[2]] : edge(p, src.surfacePand[i]) ? [p[0], TOP, p[2]] : s.type === 'RoofSurface' && p[1] > 9.2 && p[1] < 10.3 && off(p, SA, SE) < 0.35 ? [p[0], EAVE + 0.45, p[2]] : p))}));
  const slope = (s: Surface) => { const ys = s.rings[0].map(p => p[1]); return Math.max(...ys) - Math.min(...ys); };
  // roofs over the two cut corners are laid by hand
  const skip = (s: Surface, i: number) => (s.type === 'WallSurface' && onLine(s)) || [57, 58, 193, 198].includes(i);
  addShell(b, {...src, surfaces}, {wall: C.brick, roof: C.flat, skip, roofFor: s => slope(s) > 0.75 && Math.max(...s.rings[0].map(p => p[1])) > 6 ? C.tile : C.flat});
  const front = new LitFront(b, MA, ME);
  marathonweg(b, front);
  corners(b, front);
  front.flush();
  pier(b);
  kade(b);
  olympiaweg(b);
  simsonstraat(b);
  courtWindows(b, surfaces, (s, i) => skip(s, i) || [5, 14, 220, 223, 233].includes(i));
}

// ---- Marathonweg -------------------------------------------------------------------------------------------------------------------
const TOWERS = [14.4, 27.75, 41.05, 54.5, 68.0], GAPS = [21.05, 34.35, 47.8, 61.25], HALF = 1.55;
const MAIN: [number, number][] = [[4.75, 6.3], [7.7, 9.25]], UP: [number, number] = [11.1, 12.5], BAND: [number, number] = [10.72, 10.92], PLINTH = 0.5;
/** Terrace corner points: the front runs between these, the cut corners beyond. */
const M0 = 3.5, M1 = 77.25;

function marathonweg(b: BuildingTools, f: LitFront) {
  const holes: Hole[] = [], mains: Hole[] = [], tops: Hole[] = [], doors: Hole[] = [], shops: Hole[] = [], shopDoors: Hole[] = [], ladders: Hole[] = [];
  for (const t of [9.65, ...TOWERS.flatMap(c => [c - 4.45, c + 4.45]).slice(1, -1), 72.6]) for (const r of MAIN) mains.push(h(t, 2.15, r));
  for (const t of [6.15, 8.45, 10.75, ...GAPS.flatMap(g => [g - 3.35, g - 1.12, g + 1.12, g + 3.35]), 71.6, 73.9, 76.1]) tops.push(h(t, 1.4, UP));
  for (const c of TOWERS) doors.push(h(c, 1.1, [0.08, 2.5]));
  // one unit: its door, the ladder light, the window; `s` says which way the unit runs from the pillar
  const unit = (p: number, s: 1 | -1) => { shopDoors.push(h(p + s * 1.02, 0.85, [0.08, 2.62])); ladders.push(h(p + s * 1.77, 0.42, [0.72, 2.62])); shops.push(h(p + s * 3.625, 3.15, [0.62, 2.62])); };
  for (const g of GAPS) { unit(g, -1); unit(g, 1); }
  unit(7.75, 1); unit(74.75, -1);
  const corner = [h(5.45, 2.1, [0.62, 2.55]), h(76.6, 1.5, [0.62, 2.55])]; // the corner shops' windows on this front, glazed
  holes.push(...mains, ...doors, ...shops, ...shopDoors, ...ladders, ...corner);
  const L = f.len, wall = 0.2;
  f.wall(rect(0, L, 0, 3.3), holes.filter(q => q.y1 < 3.3), C.black, 0, wall);
  f.wall(rect(M0, M1, 3.3, BAND[0]), mains, C.brick, 0, wall); f.wall(rect(M0, M1, BAND[0], TOP), tops, C.purple, 0, wall);
  mains.forEach(q => { sash(f, q, 'main'); teeth(f, q.t, q.y1); }); tops.forEach(q => sash(f, q, 'slats', false)); doors.forEach(q => door(f, q));
  for (const q of shops) { openShop(f, q.t - q.w / 2, q.t + q.w / 2, [q.y0, q.y1], C.black); shopFrame(f, q); }
  for (const q of corner) { f.glaze(q, {frame: C.frame, depth: 0.12, lights: 2, bar: 0.1}); shopFrame(f, q); }
  for (const q of shopDoors) { f.face(rect(q.t - q.w / 2, q.t + q.w / 2, q.y0, q.y1), [], -0.18, C.door); f.box(q.t - 0.27, q.t + 0.27, 0.75, 2.35, -0.18, -0.12, 'glass'); f.surround(q, C.white, 0.09, 0.06); }
  for (const q of ladders) { f.glaze(q, {frame: C.frame, depth: 0.12, lights: 1, bar: 0.07}); for (let k = 1; k < 6; k++) { const y = q.y0 + (q.y1 - q.y0) * k / 6; f.patch(q.t - q.w / 2 + 0.05, q.t + q.w / 2 - 0.05, y - 0.045, y + 0.045, -0.05, C.frame); } }

  // the lintel over the shops, its row of upper lights, the capped pillars between two units
  const spans: [number, number][] = [[6.75, TOWERS[0] - HALF], ...TOWERS.slice(0, 4).map((c, i): [number, number] => [c + HALF, TOWERS[i + 1] - HALF]), [TOWERS[4] + HALF, 75.75]];
  for (const [i, [a, e]] of spans.entries()) {
    f.box(a, e, 3.3, 3.52, 0, 0.24, C.white); f.box(a, e, 2.72, 2.84, 0, 0.16, C.white);
    const p = i === 0 ? 7.75 : i === 5 ? 74.75 : GAPS[i - 1];
    f.box(a, e, 2.84, 3.3, 0, 0.05, C.white);
    for (const [u, v] of [[a + 0.45, p - 0.65], [p + 0.65, e - 0.45]]) if (v - u > 1) {
      const n = Math.round((v - u) / 0.92), w = (v - u) / n, panes = Array.from({length: n}, (_, k): Hole => ({t: u + (k + 0.5) * w, w: w - 0.1, y0: 2.92, y1: 3.2}));
      f.opening({t: (u + v) / 2, w: v - u, y0: 2.86, y1: 3.24}, 0.05); f.raw.face(rect(u, v, 2.86, 3.24), panes.map(q => outline(q)), 0.05, C.white); panes.forEach(q => f.raw.rim(outline(q), -0.09, 0.05, C.white, true)); panes.forEach(q => f.raw.patch(q.t - q.w / 2, q.t + q.w / 2, q.y0, q.y1, -0.09, 'glass'));
    }
    for (const [w, y0, y1, o] of [[0.5, 2.6, 2.85, 0.14], [0.56, 2.85, 3.08, 0.22], [0.62, 3.08, 3.56, 0.32]]) f.box(p - w, p + w, y0, y1, 0, o, C.white);
  }
  // awnings reach over the unit's door; two units keep their upper lights in sight, as on the photos
  shops.forEach((q, i) => { const s = q.t < shopDoors[i].t ? 1 : -1; if (i !== 5 && i !== 6) awning(f, Math.min(q.t - s * 1.35, q.t + s * 2.75), Math.max(q.t - s * 1.35, q.t + s * 2.75)); });
  // the stair towers
  for (const c of TOWERS) {
    f.box(c - HALF, c + HALF, 3.4, 12.95, 0, 0.12, C.brick);
    f.prism(rect(c - HALF, c + HALF, 12.95, 14.0), -2.6, 0.12, C.brick); f.prism(rect(c - HALF - 0.04, c + HALF + 0.04, 13.95, 14.5), -2.64, 0.16, C.white); f.prism(rect(c - HALF - 0.45, c + HALF + 0.45, 14.5, 14.66), -2.9, 0.62, C.white); f.prism(rect(c - HALF - 0.52, c + HALF + 0.52, 14.66, 14.78), -2.95, 0.7, C.grey);
    hatch(f, c, 12.42, 0.84, 1.42, 0.12);
    flutes(f, c, 3.5, 11.0, 0.12); for (const [y0, y1] of [[4.1, 5.35], [6.95, 8.2], [9.8, 11.05]]) stairLight(f, c, y0, y1, 0.18, 0.66, C.white);
    for (const s of [-1, 1]) {
      f.box(c + s * (HALF - 0.42) - 0.42, c + s * (HALF - 0.42) + 0.42, BAND[0] + 0.14, BAND[1] + 0.14, 0.12, 0.2, C.white); f.box(c + s * (HALF - 0.05) - 0.24, c + s * (HALF - 0.05) + 0.24, 10.36, 10.95, 0, 0.42, C.white);
      // rounded white brackets over the door
      const m = c + s * 1.02; f.run([[0, 2.62], [0.2, 2.68], [0.36, 2.86], [0.42, 3.1], [0, 3.1]], m - 0.52, m + 0.52, C.white);
    }
    f.box(c - HALF - 0.02, c + HALF + 0.02, 3.1, 3.4, 0, 0.46, C.white); f.box(c - 0.55, c + 0.55, 2.62, 3.1, 0, 0.2, C.white);
  }
  // white band under the purple storey, yellow courses in it, the cornice
  const cuts = [M0, ...TOWERS.flatMap(c => [c - HALF, c + HALF]), M1];
  for (let i = 0; i < cuts.length; i += 2) {
    const [a, e] = [cuts[i], cuts[i + 1]], ends = [i > 0, i < cuts.length - 2]; yellow(f, a, e, tops, [11.2, 11.5, 11.8, 12.1, 12.4]);
    const line: P2[] = [...(ends[0] ? [] : rightTurn(b).slice(0, 2)), f.at(a), f.at(e), ...(ends[1] ? [] : leftTurn(b).slice(-2))];
    moulding(b, line, BAND[0], BAND[1], 0, 0.12, C.white); moulding(b, line, 12.68, 13.4, 0, 0.14, C.white); moulding(b, line, 13.4, 13.56, -0.05, 0.5, C.white); moulding(b, line, 13.56, 13.68, -0.05, 0.58, C.grey);
  }
  for (const t of [12.75, 16.05, 42.7, 69.6, 74.95]) pipe(f, t, 12.7, 3.5);
  for (const t of [7.1, 21.05, 34.35, 47.8, 61.25, 75.2]) { f.prism(rect(t - 0.42, t + 0.42, 13.4, 16.6), -2.4, -0.9, C.brick); f.prism(rect(t - 0.47, t + 0.47, 16.6, 16.72), -2.45, -0.85, C.black); }
}
/** White frame and sill of a shop window, its black plinth moulding. */
function shopFrame(f: Front, q: Hole) {
  const a = q.t - q.w / 2, e = q.t + q.w / 2;
  f.slab(rect(a - 0.12, e + 0.12, q.y0 - 0.14, q.y1 + 0.1), 0, 0.09, C.white, [rect(a, e, q.y0, q.y1)]); f.box(a - 0.18, e + 0.18, q.y0 - 0.22, q.y0 - 0.14, 0, 0.16, C.white);
}
/** A dark green awning let down over a shop window, open below. */
function awning(f: Front, a: number, e: number) {
  const p: [P2, P2] = [[0.24, 3.28], [1.35, 2.72]], [[o0, y0], [o1, y1]] = p, t = 0.05;
  f.quad([a, y1, o1], [e, y1, o1], [e, y0, o0], [a, y0, o0], C.awning); f.quad([a, y0 - t, o0], [e, y0 - t, o0], [e, y1 - t, o1], [a, y1 - t, o1], C.awning);
  f.box(a, e, y1 - 0.18, y1 + 0.02, o1 - 0.03, o1 + 0.03, C.awning); f.quad([a, y0 - t, o0], [a, y1 - t, o1], [a, y1, o1], [a, y0, o0], C.awning); f.quad([e, y1 - t, o1], [e, y0 - t, o0], [e, y0, o0], [e, y1, o1], C.awning);
}

/** Plan of the cut corner at the Olympiaweg end, from the corner block to the front. */
function rightTurn(b: BuildingTools): P2[] { const s = new Front(b, ...RS), m = new Front(b, MA, ME); return [RS[0], s.at(s.len - 1.05), m.at(M0)]; }
/** The same at the Olympiakade end, from the front to the corner block. */
function leftTurn(b: BuildingTools): P2[] { const s = new Front(b, ...LS), m = new Front(b, MA, ME); return [m.at(M1), s.at(1.05), LS[1]]; }

function corners(b: BuildingTools, m: LitFront) {
  for (const [k, turn] of [rightTurn(b), leftTurn(b)].entries()) {
    // three faces with windows wrapped round both edges: side, cut, and (as a post on the front) the long front's end
    for (let i = 1; i < 3; i++) {
      const g = new Front(b, turn[i - 1], turn[i]), cut = (i === 2) === (k === 0), L = g.len, w = cut ? L - 0.5 : 1.0, t = cut ? L / 2 : k === 0 ? L - 0.72 : 0.72;
      const lo = MAIN.map(r => h(t, w, r)), up = h(t, w, UP);
      g.wall(rect(0, L, 3.0, BAND[0]), lo, C.brick, 0, 0.2); g.wall(rect(0, L, BAND[0], TOP), [up], C.purple, 0, 0.2);
      for (const q of [...lo, up]) { sash(g, q, w > 1.2 ? 'two' : q === up ? 'slats' : 'two'); }
    }
    for (const [y0, y1] of [...MAIN, UP]) {
      const [a, c, d] = turn, sub = (p: P2, q: P2, u: number): P2 => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * u / L, p[1] + (q[1] - p[1]) * u / L]; };
      moulding(b, [sub(c, a, 0.22), c, sub(c, d, 0.25)], y0 - 0.06, y1 + 0.06, 0, 0.07, C.white);
      const q = k === 0 ? d : a, far = m.at(k === 0 ? M0 + 0.24 : M1 - 0.24); moulding(b, k === 0 ? [sub(q, c, 0.25), q, far] : [far, q, sub(q, c, 0.25)], y0 - 0.06, y1 + 0.06, 0, 0.07, C.white);
    }
  }
  const r = rightTurn(b), l = leftTurn(b);
  deck(b, [r[0], r[1], r[2], [69.99, -44.42], [69.2, -41.66]], TOP, C.flat); deck(b, [l[0], l[1], l[2], [12.13, -78.4], [14.13, -81.42]], TOP, C.flat);
  // the front's windows at the two ends
  for (const [t, y] of [M0 + 0.78, M1 - 0.78].flatMap(t => [...MAIN, UP].map(y => [t, y] as const))) { const q = h(t, 0.95, y); m.slab(rect(t - 0.5, t + 0.5, y[0], y[1]), 0, 0.07, C.frame, [rect(t - 0.38, t + 0.38, y[0] + 0.12, y[1] - 0.12)]); m.light({t, w: 0.76, y0: y[0] + 0.12, y1: y[1] - 0.12}, 0, C.frame, -0.06); m.raw.patch(t - 0.38, t + 0.38, q.y1 - 0.45, q.y1 - 0.38, -0.02, C.frame); m.box(t - 0.55, t + 0.55, q.y0 - 0.1, q.y0, 0, 0.1, C.black); }
  shop(b, RSHOP, [...RSHOP, m.at(6.7)], [...RSHOP, m.at(M0 - 0.1)], r); shop(b, LSHOP, [m.at(m.len - 5.6), ...LSHOP], [m.at(M1 + 0.1), ...LSHOP], l, true);

  // end walls of the corner blocks
  for (const [k, [a, c]] of [...RW, ...LW].entries()) {
    const f = new Front(b, a, c), first = k === 0 || k === 3, t = first ? (k === 0 ? 1.75 : 1.5) : k === 1 ? 1.45 : f.len - 1.45, top = k < 2 ? 14.7 : 15.55, rows: [number, number][] = k < 2 ? OUT : KROWS;
    const ups = rows.map(r => h(t, first ? 1.4 : 1.15, first ? r : [r[0] + 0.1, r[1] - 0.15])), low = h(first ? t : f.len / 2, 1.5, [0.95, 2.4]);
    f.wall(rect(0, f.len, 0, LINTEL[0]), [low], C.black, 0, 0.2); f.wall(rect(0, f.len, LINTEL[0], top), ups, C.brick, 0, 0.2);
    ups.forEach(q => { sash(f, q, first ? 'two' : 'slats'); if (first) teeth(f, q.t, q.y1); }); sash(f, low, 'two'); if (first) f.box(0, f.len, LINTEL[0] + 0.25, LINTEL[1] + 0.25, 0, 0.3, C.white);
    f.prism(rect(0, f.len, top, top + 0.14), -0.3, 0.1, C.grey); if (first) f.box(t - 0.55, t + 0.55, top - 1.25, top - 0.85, 0, 0.08, C.white);
  }
}
/** The pier between the end wall and the Olympiakade front, dark at its foot like both. */
function pier(b: BuildingTools) {
  const f = new Front(b, [3.05, -84.94], KA), y = 2.98; f.patch(0, f.len, 0, y, 0, C.black); f.patch(0, f.len, y, 15.55, 0, C.brick); f.box(0, f.len, y - 0.26, y, 0, 0.14, C.white); f.prism(rect(0, f.len, 15.55, 15.71), -0.3, 0.12, C.grey);
}
/** A low corner shop: windows between white posts, a red door in the cut corner, white canopy, bent zinc roof up to the terrace. */
function shop(b: BuildingTools, ring: P2[], rim: P2[], zinc: P2[], turn: P2[], left = false) {
  for (let i = 1; i < ring.length; i++) {
    const g = new Front(b, ring[i - 1], ring[i]), L = g.len, isDoor = left ? i === 1 : i === 2, q = h(L / 2, isDoor ? 1.0 : L - 0.5, isDoor ? [0.08, 2.5] : [0.62, 2.5]);
    g.wall(rect(0, L, 0, 3.3), [q], isDoor ? C.white : C.black, 0, 0.14);
    if (isDoor) { g.face(rect(q.t - 0.5, q.t + 0.5, q.y0, q.y1), [], -0.14, C.door); g.box(q.t - 0.32, q.t + 0.32, 0.7, 2.3, -0.14, -0.08, 'glass'); } else { g.glaze(q, {frame: C.frame, depth: 0.12, lights: 2, bar: 0.1}); shopFrame(g, q); }
  }
  moulding(b, rim, 2.78, 2.98, 0, 0.62, C.white); moulding(b, rim, 2.98, 3.3, 0, 0.12, C.white);
  // zinc: from the shop's edge up to the wall behind, standing against the terrace corner
  const hi = mitre(zinc, -0.75), at = (p: P2, y: number): P3 => [p[0], y, p[1]];
  for (let i = 1; i < zinc.length; i++) roof(b, [at(zinc[i - 1], 3.3), at(zinc[i], 3.3), at(hi[i], 4.15), at(hi[i - 1], 4.15)], C.grey);
  deck(b, [...hi, ...[...turn].reverse()], 4.15, C.grey);
}

// ---- the two five-storey ends --------------------------------------------------------------------------------------------------------
const OUT: [number, number][] = [[4.0, 5.45], [7.0, 8.5], [9.95, 11.45]], KROWS: [number, number][] = [[4.25, 5.85], [7.25, 8.8], [10.25, 11.8]];
interface End {top: number; tower: [number, number]; towerTop: number; rows: [number, number][]; stairs: number[]; windows: number[]; slim: number[]; bay: number; slit: number; corner: number; door: number; ground: [number, number][]; hatches: number[]; towerHatch: number; lintel: [number, number]; louvred: boolean}
function five(b: BuildingTools, f: LitFront, o: End) {
  const ups = o.rows.flatMap(r => [...o.windows, o.corner].map(t => h(t, 1.38, r))), slim = o.rows.flatMap(r => o.slim.map(t => h(t, 0.5, r))), slits = o.rows.map(r => h(o.slit, 0.68, [r[0] + 0.05, r[1] - 0.2]));
  const low = o.ground.map(([t, w]) => h(t, w, [1.0, 2.45])), doors = [...o.stairs, o.door].map(t => h(t, 1.1, [0.08, 2.42])), L = f.len, [y0, y1] = o.lintel;
  f.wall(rect(0, L, 0, y0), [...low, ...doors], C.black, 0, 0.22); f.wall(rect(0, L, y0, o.top), [...ups, ...slim, ...slits], C.brick, 0, 0.2);
  ups.forEach(q => sash(f, q, 'two')); slim.forEach(q => f.glaze(q, {frame: C.frame, depth: 0.15, lights: 1, bar: 0.09, transoms: [q.y1 - 0.38]})); slits.forEach(q => sash(f, q, 'tall')); low.forEach(q => sash(f, q, q.w > 1.8 ? 'main' : 'two')); doors.forEach(q => door(f, q));
  for (const q of ups.filter(q => q.t !== o.corner)) teeth(f, q.t, q.y1);
  // the white lintel steps down at each stair
  const drop = 0.2, cuts = [0, ...o.stairs.flatMap(c => [c - 1.9, c + 1.9]), L];
  for (let i = 0; i < cuts.length; i += 2) f.box(cuts[i], cuts[i + 1], y0, y1, 0, 0.14, C.white);
  for (const c of o.stairs) {
    const pt = o.rows[2][1] + 0.45;
    f.box(c - 1.9, c + 1.9, y1 - drop, pt, 0, 0.12, C.brick); f.box(c - 1.95, c + 1.95, y0 - drop, y1 - drop, 0, 0.26, C.white); for (const s of [-1, 1]) f.box(c + s * 0.95 - 0.1, c + s * 0.95 + 0.1, y0 - drop - 0.12, y0 - drop, 0, 0.26, C.white);
    for (const r of o.rows) { const y = r[0] - 0.3; for (const s of [-1, 1]) f.box(c + s * 1.72 - 0.18, c + s * 1.72 + 0.18, y - 0.2, y + 0.16, 0, 0.42, C.white); f.patch(c - 1.5, c + 1.5, y + 0.02, y + 0.1, 0.17, C.purple); }
    // the shield, two double stair lights, the lying light on top
    const y = o.rows[0][0] - 0.35, shield = h(c, 0.42, [y - 0.17, y + 0.15]), lying = h(c, 1.52, [pt + 0.2, pt + 0.48]); f.slab([[c - 0.34, y - 0.22], [c, y - 0.45], [c + 0.34, y - 0.22], [c + 0.34, y + 0.25], [c - 0.34, y + 0.25]], 0.12, 0.2, C.red, [outline(shield)]); f.light(shield, 0.2, C.red); f.raw.patch(c - 0.03, c + 0.03, shield.y0, shield.y1, -0.04, C.frame);
    for (const r of [o.rows[1], o.rows[2]]) { const z = r[0] - 0.3; stairLight(f, c, z - 0.75, z + (o.louvred ? 0.02 : 0.45), 0.12, 0.6); if (o.louvred) { f.box(c - 0.3, c + 0.3, z + 0.1, z + 0.72, 0.12, 0.2, C.red); for (let k = 0; k < 4; k++) f.patch(c - 0.22, c + 0.22, z + 0.17 + k * 0.13, z + 0.24 + k * 0.13, 0.225, C.frame); } }
    f.slab(rect(c - 0.85, c + 0.85, pt + 0.12, pt + 0.6), 0, 0.1, C.red, [outline(lying)]); f.light(lying, 0.1, C.red); for (let k = 1; k < 8; k++) f.raw.patch(c - 0.76 + k * 0.19 - 0.025, c - 0.76 + k * 0.19 + 0.025, pt + 0.2, pt + 0.48, -0.04, C.frame);
  }
  // dark courses over and under the windows, clear of the stairs and the bay
  const clear = [[0.05, 0], ...o.stairs.map(c => [c - 1.95, c + 1.95]), [o.bay - 1.35, o.bay + 1.35], [L, L]].sort((p, q) => p[0] - q[0]);
  for (let i = 1; i < clear.length; i++) { const a = Math.max(clear[i - 1][1], 0), e = clear[i][0]; if (e - a > 0.4 && !(a > Math.min(...o.windows, 99) + 60)) for (const r of o.rows) { const near = [...o.windows].some(t => t > a && t < e); if (near) { f.patch(a, e, r[1] + 0.05, r[1] + 0.12, 0.05, C.purple); f.patch(a, e, r[0] - 0.2, r[0] - 0.13, 0.05, C.purple); } } }
  cantedBay(b, f, o.bay - 1.35, o.bay + 1.35, o.rows, y1, o.rows[2][1] + 0.2);
  const hy = o.top - 1.75; for (const t of o.hatches) { hatch(f, t, hy, 0.85, 1.05); f.box(t - 0.05, t + 0.05, hy + 1.12, hy + 1.24, 0, 0.95, C.black); }
  hatch(f, o.towerHatch, o.towerTop - 1.75, 0.85, 1.05); f.box(o.corner - 0.65, o.corner + 0.65, o.top - 1.2, o.top - 0.8, 0, 0.08, C.white); f.box(o.corner - 0.55, o.corner + 0.55, o.top - 1.1, o.top - 0.9, 0.08, 0.13, 'glass');
  // copings with their studs; the tower by the gate
  const [ta, te] = o.tower, [a, e] = ta === 0 ? [te, L] : [0, ta];
  f.patch(ta, te, o.top, o.towerTop, 0, C.brick); f.prism(rect(ta, te, o.towerTop, o.towerTop + 0.16), -0.3, 0.12, C.grey); f.prism(rect(a, e, o.top, o.top + 0.16), -0.3, 0.12, C.grey);
  for (let t = a + 0.5; t < e - 0.2; t += 1.0) f.box(t - 0.09, t + 0.09, o.top + 0.16, o.top + 0.34, -0.1, 0.1, C.grey);
  f.flush();
}
const kade = (b: BuildingTools) => five(b, new LitFront(b, KA, KE), {top: 15.55, tower: [34.1, 38.0], towerTop: 18.4, rows: KROWS, stairs: [18.15, 32.2], windows: [12.5, 14.45, 21.95, 23.9, 25.85, 27.8, 29.65, 34.85, 36.75], slim: [15.85, 20.45], bay: 8.6, slit: 6.35, corner: 1.2, door: 5.6, ground: [[1.2, 1.2], [8.7, 2.3], [13.5, 2.35], [23.0, 2.35], [26.8, 2.35], [29.6, 1.1], [35.9, 2.3]], hatches: [9.0, 12.2, 23.8, 25.8], towerHatch: 35.4, lintel: [2.72, 2.98], louvred: true});
const olympiaweg = (b: BuildingTools) => five(b, new LitFront(b, OA, OE), {top: 14.62, tower: [0, 5.28], towerTop: 18.3, rows: OUT, stairs: [7.0, 21.1], windows: [2.85, 4.65, 9.75, 11.7, 13.6, 15.5, 17.4, 24.9, 26.8], slim: [18.85, 23.4], bay: 29.75, slit: 32.3, corner: 36.95, door: 32.65, ground: [[3.7, 2.2], [9.4, 1.0], [12.5, 2.2], [16.2, 2.25], [25.4, 2.2], [29.75, 2.2], [36.7, 1.3]], hatches: [13.2, 15.3, 26.6, 29.75], towerHatch: 4.3, lintel: LINTEL, louvred: false});

// ---- Simsonstraat --------------------------------------------------------------------------------------------------------------------
const GROUND: [number, number] = [1.12, 2.65], FIRST: [number, number] = [3.95, 5.55], THIRD: [number, number] = [7.1, 8.5];
function terrace(f: LitFront, t0: number, t1: number, stairs: number[], mains: number[], tops: number[], pipes: number[]) {
  const big = mains.flatMap(t => [h(t, 2.15, GROUND), h(t, 2.15, FIRST)]), up = tops.map(t => h(t, 1.45, THIRD)), doors = stairs.map(c => h(c, 1.1, [0.12, 2.42]));
  f.wall(rect(t0, t1, 0, PURPLE), [...big, ...doors], C.brick, 0, 0.22); f.wall(rect(t0, t1, PURPLE, EAVE + 0.45), up, C.purple, 0, 0.2);
  big.forEach(q => { sash(f, q, 'main'); teeth(f, q.t, q.y1); }); up.forEach(q => sash(f, q, 'slats', false)); doors.forEach(q => door(f, q)); stairs.forEach(c => entrance(f, c, PURPLE, EAVE));
  const cuts = [t0, ...stairs.flatMap(c => [c - 1.6, c + 1.6]), t1];
  for (let i = 0; i < cuts.length; i += 2) { const [a, e] = [cuts[i], cuts[i + 1]]; f.box(a, e, PURPLE - 0.02, PURPLE + 0.14, 0, 0.08, C.purple); yellow(f, a, e, up, [7.25, 7.6, 7.95, 8.3, 8.65]); }
  const base = [t0, ...stairs.flatMap(c => [c - 1.75, c + 1.75]), t1]; for (let i = 0; i < base.length; i += 2) if (base[i + 1] - base[i] > 0.1) f.box(base[i], base[i + 1], 0, 0.42, 0, 0.07, C.black);
  f.prism(rect(t0, t1, EAVE, EAVE + 0.16), -0.02, 0.42, C.white); f.prism(rect(t0, t1, EAVE + 0.16, EAVE + 0.47), -0.02, 0.58, C.white);
  pipes.forEach(t => pipe(f, t, EAVE));
}
function simsonstraat(b: BuildingTools) {
  const f = new LitFront(b, SA, SE), L = f.len, A = 28.2, Z = 45.0, MID = 11.15, HI = 12.35, towers = [29.7, 43.5], W = 1.5;
  const pair = (c: number, side: number[]) => side.flatMap(d => [c + d]);
  terrace(f, 0, A, [2.7, 16.25], [...pair(2.7, [4.6]), ...pair(16.25, [-4.6, 4.6]), 25.3], [6.15, 8.3, 10.75, 12.9, 19.6, 21.75, 24.2, 26.35], [9.5, 23.0]);
  terrace(f, Z, L, [56.8, 70.55], [47.9, 52.3, 61.3, 65.95], [46.75, 48.9, 51.3, 53.45, 60.15, 62.3, 64.8, 66.95], [50.0, 63.5]);
  // the flat block in the middle
  const low = [34.6, 38.6], ground = low.map(t => h(t, 2.05, [1.15, 2.72])), doors = towers.map(c => h(c, 1.1, [0.12, 2.42]));
  f.wall(rect(A, Z, 0, MID), [...ground, ...doors], C.brick, 0, 0.22); ground.forEach(q => sash(f, q, 'main')); doors.forEach(q => door(f, q));
  f.box(A + 3.3, Z - 3.3, 0, 0.42, 0, 0.07, C.black); f.box(low[0] - 1.35, low[1] + 1.35, 2.82, 3.02, 0, 0.55, C.white);
  for (const t of low) { cantedBay(b, f, t - 1.2, t + 1.2, [[4.15, 5.8], [7.45, 9.0]], 3.02, 9.25); teeth(f, t, 9.35); hatch(f, t, 9.75, 0.78, 1.0); f.box(t - 0.05, t + 0.05, 10.82, 10.94, 0, 1.0, C.black); }
  pipe(f, 36.5, 10.6);
  f.dentils(A + 3, Z - 3, MID - 0.42, MID - 0.32, 0.24, 0.5, 0.05, C.black); f.prism(rect(A + 2 * W, Z - 2 * W, MID, MID + 0.16), -0.35, 0.12, C.grey);
  for (const c of towers) {
    f.box(c - W, c + W, 3.05, MID, 0, 0.3, C.brick); f.prism(rect(c - W, c + W, MID, HI), -2.4, 0.3, C.brick); f.prism(rect(c - W - 0.05, c + W + 0.05, HI, HI + 0.16), -2.45, 0.38, C.grey); for (const e of [-1, 1]) f.prism(rect(c + e * (W - 0.12) - 0.2, c + e * (W - 0.12) + 0.2, HI - 0.15, HI + 0.26), -0.1, 0.44, C.grey);
    f.dentils(c - W + 0.05, c + W - 0.05, HI - 0.4, HI - 0.3, 0.24, 0.5, 0.05, C.black, 0.3);
    flutes(f, c, 3.05, 10.6, 0.3, 0.62); for (const [y0, y1] of [[3.7, 5.0], [6.4, 7.75], [9.2, 10.5]]) stairLight(f, c, y0, y1, 0.36, 0.66);
    hatch(f, c, 10.65, 0.78, 1.05, 0.3); portal(f, c);
  }
  // sides of the block over the terrace roofs
  for (const [t, s] of [[A, -1], [Z, 1]] as const) f.tris(s < 0 ? [[t, EAVE, -2.4], [t, EAVE, 0], [t, MID, 0], [t, EAVE, -2.4], [t, MID, 0], [t, MID, -2.4]] : [[t, EAVE, 0], [t, EAVE, -2.4], [t, MID, -2.4], [t, EAVE, 0], [t, MID, -2.4], [t, MID, 0]], C.brick);
  deck(b, [f.at(A), f.at(Z), f.at(Z, -2.4), f.at(A, -2.4)], MID, C.flat);
  f.flush();
}
