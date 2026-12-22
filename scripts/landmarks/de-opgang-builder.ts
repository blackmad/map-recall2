import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addPolys, band, face, flushFaces, geom, ledgeStrip, opening, P, planFrame, resetFaces, slab, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';
import {poly} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {signHeight, storeSign, type Decal} from './store-sign-kit';
import {wovenLattice} from './woven-screen-kit';

/**
 * De Opgang, Buikslotermeerplein 226 and on (Boven 't Y shopping centre): BAG pand 0363100012094404, bouwjaar 2009. A row of flats
 * over shops on the street, and behind it a car park over MediaMarkt, Decathlon and Amazing Oriental, wrapped in woven brick
 * screens, with the centre's glazed entrance on the square.
 *
 * Plan frame (scripts/landmarks/de-opgang-footprints.json; native x east, z south, y up from the 3DBAG ground -3.53 m NAP): u along the
 * street front from the west corner, v into the block; the ring is a 100.1 x 62.1 m rectangle whose street side steps back 0.62 m
 * at nine recesses. Measured on Gemeente Amsterdam panoramas (CC BY 4.0): street front w04-w13 of 10 September 2024 (2025 stands
 * in scaffolding), the square w01-34 of 12 May 2022, the south-east end w02-124 of 2018, the north-west end from the street
 * (24 September 2025: the new white Decathlon sign). Heights of the decks and roofs: 3DBAG LoD2.2 (CC BY 4.0). The depth of the recesses above the
 * top balcony, the street side of the car park above the flats and the lower half of the north-west end carry no close photograph: INFERRED.
 */
const O: P2 = [-47.862, -15.459], U: P2 = [0.83357, 0.55242], V: P2 = [0.55242, -0.83357];
const {fr, capUp, prism} = planFrame(O, U, V);
const L = 100.1, D = 62.1;

// ---- street front --------------------------------------------------------------------------------------------------
const FLATS_TOP = 17.9, FLATS_V = 8.71, GAP_ROOF = 14.9, RECESS_V = 2.1, FOOT_V = 0.62, BALCONY_FLOOR = 6.2;
/** Brick blocks between the recesses (u). The first carries the car park's way in and is split above it by its own balcony recess. */
const BLOCKS: [number, number][] = [[0, 14.43], [16.81, 23.71], [26.13, 34.22], [36.61, 43.51], [45.91, 54.17], [56.58, 63.45], [65.86, 73.95], [76.35, 83.28], [85.67, 93.77], [96.18, L]];
const GATE_SPLIT: [number, number] = [3.9, 6.4], GATE_H = 4.2, LOBBY = 3;
/** Shop bays (u) with their glazing; the mailbox wall and the car park's red door beside two of them are the model's. */
const SHOPS: {block: number; u: [number, number]}[] = [
  {block: 1, u: [17.15, 23.4]}, {block: 2, u: [26.45, 33.9]}, {block: 4, u: [46.25, 52.1]}, {block: 5, u: [58.95, 63.1]},
  {block: 6, u: [66.2, 73.6]}, {block: 7, u: [76.7, 82.95]}, {block: 8, u: [86.0, 93.45]},
];
/** Recesses whose glass belongs to the store beside them (MediaMarkt runs from block 5 to the Decathlon in block 8), and the blocks without a door in their glass. */
const STORE_RECESSES = [5, 6, 7], DOORLESS = [5, 6, 7, 8];
const SHOP_Y: [number, number] = [0.15, 3.35], FASCIA: [number, number] = [3.4, 4.35];
/** White casements along a 7.4 m ribbon; every other storey sits 0.6 m further along (w04). */
const SASH = 0.75, SASHES = [[0.62, 2.58, 4.7, 6.6], [0.04, 1.98, 4.1, 6.04]];

/** The recessed flats' front of one block: weathered boards and window ribbons in turn, white casements in the glass. */
function ribbons(b: BuildingTools, F: Face, y0: number, t0 = 0, t1 = F.len) {
  const W = t1 - t0 - 0.6;
  F.holes.push({t0: t0 + 0.3, t1: t1 - 0.3, y0, y1: 17, depth: 0.16, back: null});
  const R = face(sub(F, t0 + 0.3, W, -0.16), y0, 17, 'greyBrick');
  for (let k = 0; k < 4; k++) {
    const y = 6.5 + 3 * k;
    if (y < y0) continue;
    opening(b, R, W / 2, y, W - 0.02, 1.46, {depth: 0.16, edge: 0.05, frame: 'concrete'});
    // boards read by their joints
    for (let t = 0.45; t < W - 0.2; t += 0.45) ledgeStrip(b, R.f, t, y - 1.44 + (k === 0 ? 0 : 0.02), 0.04, 1.36, 0.05, 'slate');
    const f = (W - SASH - 0.08) / (7.4 - SASH - 0.08), row = SASHES[k % 2];
    const at = W < 5 ? [row[0], row[1]].map(t => 0.04 + (t - 0.04) * 0.9) : row.map(t => 0.04 + (t - 0.04) * f);
    for (const t of at) {
      if (t + SASH > W) continue;
      const c = t + SASH / 2, w = 0.11, o = -0.12, d = 0.15;
      slab(b, R.f, c, y + 0.05, SASH, w, d, 'frame', o); slab(b, R.f, c, y + 1.41 - w, SASH, w, d, 'frame', o);
      for (const s of [-1, 1]) slab(b, R.f, c + s * (SASH - w) / 2, y + 0.05 + w, w, 1.36 - 2 * w, d, 'frame', o);
    }
    // the dark panel between two flats
    if (W > 5) slab(b, R.f, at[2] - 0.42, y + 0.06, 0.62, 1.34, 0.06, 'concrete', -0.14);
  }
}

/** A recess between two blocks: white boarding under the first floor, three balconies with glass rails, open above. Under the boarding
 *  the glass of the flats' way in or, with `shop`, one more window of the store on both sides of it (panoramas of 10 September 2024). */
function recess(b: BuildingTools, a: number, c: number, foot: number, y0: number, shop = false) {
  const w = c - a, S = fr([a, 0], [c, 0]);
  const front = face(sub(S, 0, w, -foot), y0, BALCONY_FLOOR, 'stone');
  for (let y = Math.max(3.55, y0 + 0.2); y < BALCONY_FLOOR - 0.1; y += 0.3) ledgeStrip(b, front.f, w / 2, y, w, 0.04, 0.05, 'concrete');
  if (shop) faceRetailBay(b, front, 0.08, w - 0.08, SHOP_Y, {front: 'street', setbackM: foot, paint: '#e9e7df', door: false, signs: {main: {y0: 3.47, y1: 4.28, outM: 0.07, mount: 'board'}}});
  else if (y0 === 0) for (const t of [w * 0.29, w * 0.71]) { opening(b, front, t, 0.05, w * 0.4, 2.42, {depth: 0.15, frame: 'concrete'}); opening(b, front, t, 2.53, w * 0.4, 0.82, {depth: 0.15, frame: 'concrete'}); }
  capUp(b, [[a, foot], [c, foot], [c, RECESS_V], [a, RECESS_V]], BALCONY_FLOOR, 'slate');
  const back = face(sub(S, 0, w, -RECESS_V), BALCONY_FLOOR, GAP_ROOF, 'stone');
  for (const fl of [BALCONY_FLOOR, 7.9 + 0.02, 10.9 + 0.02]) opening(b, back, w / 2, fl + (fl === BALCONY_FLOOR ? 0.05 : 0.1), 1.6, fl === BALCONY_FLOOR ? 1.3 : 2.1, {depth: 0.17, cols: 2, edge: 0.08});
  capUp(b, [[a, RECESS_V], [c, RECESS_V], [c, FLATS_V], [a, FLATS_V]], GAP_ROOF, 'slate');
  for (const y of [7.9, 10.9, 13.9]) {
    slab(b, S.f, w / 2, y - 0.22, w - 0.06, 0.22, RECESS_V - 0.1, 'concrete', -RECESS_V + 0.02);
    slab(b, S.f, w / 2, y + 0.1, w - 0.08, 0.88, 0.05, 'blue', -0.2);
    slab(b, S.f, w / 2, y + 1.0, w - 0.06, 0.07, 0.1, 'concrete', -0.22);
  }
  // the blocks' brick flanks either side of the recess
  for (const [p, q] of [[[a, 1], [a, 0]], [[c, 0], [c, 1]]] as [P2, P2][]) {
    const flank = (v0: number, v1: number, y0: number, y1: number) => { if (y1 > y0 && v1 > v0) { const e = (r: P2): P2 => [r[0], r[1] ? v1 : v0]; wall(b, p[1] ? fr(e(q), e(p)) : fr(e(q), e(p)), y0, y1, 'brick'); } };
    flank(0, foot, y0, BALCONY_FLOOR); flank(0, RECESS_V, BALCONY_FLOOR, GAP_ROOF); flank(0, FLATS_V, GAP_ROOF, FLATS_TOP);
  }
}

/** The way into the car park: a dark drive behind white columns, the red band with its name, two barriers, white corner boards. */
function carParkGate(b: BuildingTools, decal: Decal) {
  const S = fr([0, 0], [BLOCKS[0][1], 0]), F = face(S, 0, GATE_H, 'brick');
  F.holes.push({t0: 0.92, t1: 13.55, y0: 0, y1: 4.1, depth: 5.6, back: 'sandstone', reveal: 'stone'});
  for (const t of [0.46, 13.99]) slab(b, S.f, t, 0, 0.8, GATE_H - 0.04, 0.08, 'stone');
  for (const t of [4.95, 8.6]) slab(b, S.f, t, 0, 0.45, 4.08, 0.45, 'stone', -0.95);
  slab(b, S.f, 7.23, 2.75, 12.55, 0.98, 0.12, 'red', -0.2);
  for (const t of [4.5, 8.3]) { slab(b, S.f, t, 0, 0.3, 1.25, 0.4, 'concrete', -0.55); }
  for (const [t0, t1] of [[5.4, 8.1], [9.1, 11.8]]) for (let i = 0; i < 6; i++) { const w = (t1 - t0) / 6; slab(b, S.f, t0 + (i + 0.5) * w, 1.98, w, 0.11, 0.08, i % 2 ? 'red' : 'stone', -1.2); }
  for (const t of [2.6, 6.4, 10.4]) slab(b, S.f, t, 4.0, 1.1, 0.06, 0.12, 'gold', -2.5);
  // the white store beside the drive with its door
  slab(b, S.f, 12.75, 0, 1.55, 4.08, 2.4, 'stone', -2.9);
  slab(b, S.f, 12.75, 0.05, 1.0, 2.2, 0.06, 'concrete', -0.5);
  storeSign(decal, 'de-opgang', '#f4f2ec', S.f, 7.0, 2.95, 3.6, -0.13, 0.05);
}

/** The glazed way through to the square: two storeys of glass under a deep tilted white canopy. */
function lobby(b: BuildingTools, S: FR, F: Face) {
  const w = S.len;
  F.holes.push({t0: 0.3, t1: w - 0.3, y0: 0, y1: 6.9, depth: 0.9, back: null});
  const G = face(sub(S, 0.3, w - 0.6, -0.9), 0, 6.9, 'stone'), W = w - 0.6;
  for (let k = 0; k < 4; k++) for (const [y, h] of [[0.04, 2.45], [2.6, 0.66], [3.46, 1.62], [5.18, 1.62]]) opening(b, G, W * (k + 0.5) / 4, y, W / 4 - 0.12, h, {depth: 0.16, frame: 'concrete', edge: 0.04});
  const at: [number, number][] = [[0, 6.95], [3, 8.2], [3, 8.75], [0, 8.95]], t0 = 0.12, t1 = w - 0.12; // (out, y)
  addPolys(b, S.f, at.map((p, i) => { const q = at[(i + 1) % 4]; return {pts: [[t0, p[1], p[0]], [t1, p[1], p[0]], [t1, q[1], q[0]], [t0, q[1], q[0]]] as [number, number, number][]}; }).slice(0, 3), 'stone');
  addPolys(b, S.f, [{pts: at.map(p => [t1, p[1], p[0]] as [number, number, number])}, {pts: at.map(p => [t0, p[1], p[0]] as [number, number, number]).reverse()}], 'stone');
  for (const t of [1.5, w / 2, w - 1.5]) for (const o of [0.9, 2.1]) slab(b, S.f, t, 6.88 + o * 0.4167, 0.16, 0.06, 0.16, 'gold', o);
}

function streetFront(b: BuildingTools, decal: Decal) {
  BLOCKS.forEach(([a, c], i) => {
    const S = fr([a, 0], [c, 0]);
    if (i === 0) return;
    capUp(b, [[a, 0], [c, 0], [c, FLATS_V], [a, FLATS_V]], FLATS_TOP, 'slate');
    const F = face(S, 0, FLATS_TOP, 'brick');
    band(b, S, 0, S.len, FLATS_TOP - 0.12, FLATS_TOP + 0.04, 0.06, 'concrete');
    if (i === LOBBY) { lobby(b, S, F); ribbons(b, F, 9.2); return; }
    ribbons(b, F, 5);
    const w = S.len;
    if (i === BLOCKS.length - 1) { // the goods door, blue glass over it
      opening(b, F, w / 2, 0.02, w - 0.7, 3.3, {depth: 0.2, cols: 3, bars: [2.4], frame: 'concrete'});
      slab(b, S.f, w / 2, FASCIA[0], w - 0.5, FASCIA[1] - FASCIA[0], 0.06, 'stone');
      return;
    }
    const shop = SHOPS.find(s => s.block === i)!, u0 = shop.u[0] - a, u1 = shop.u[1] - a;
    slab(b, S.f, w / 2, FASCIA[0], w - 0.5, FASCIA[1] - FASCIA[0], 0.06, 'stone');
    band(b, S, 0.05, w - 0.05, 4.46, 4.82, 1.0, 'stone');
    faceRetailBay(b, F, u0, u1, SHOP_Y, {front: 'street', paint: '#e9e7df', canopySoffitM: 4.46, ...(DOORLESS.includes(i) ? {door: false} : {}), signs: {main: {y0: 3.47, y1: 4.28, outM: 0.07, mount: 'board', each: true}}});
    for (const t of [u0 - 0.1, u1 + 0.1]) slab(b, S.f, t, 0, 0.14, 3.38, 0.07, 'copper');
    if (i === 5) slab(b, S.f, 1.23, 0.3, 1.95, 2.8, 0.045, 'slate');
    if (i === 5) for (let r = 0; r < 5; r++) for (let k = 0; k < 4; k++) slab(b, S.f, 0.55 + k * 0.45, 0.35 + r * 0.55, 0.41, 0.51, 0.09, 'concrete');
    if (i === 4) { opening(b, F, 7.2, 0.05, 1.3, 2.4, {depth: 0.12, frame: 'red', edge: 0.14}); slab(b, S.f, 7.2, 2.5, 1.5, 0.86, 0.07, 'red'); }
  });
  // the first block stands on the car park's way in
  for (const [a, c] of [[0, GATE_SPLIT[0]], [GATE_SPLIT[1], BLOCKS[0][1]]] as [number, number][]) {
    const S = fr([a, 0], [c, 0]), F = face(S, GATE_H, FLATS_TOP, 'brick');
    ribbons(b, F, 5); band(b, S, 0, S.len, FLATS_TOP - 0.12, FLATS_TOP + 0.04, 0.06, 'concrete');
    capUp(b, [[a, 0], [c, 0], [c, FLATS_V], [a, FLATS_V]], FLATS_TOP, 'slate');
  }
  carParkGate(b, decal);
  recess(b, GATE_SPLIT[0], GATE_SPLIT[1], 0.12, GATE_H);
  for (let i = 0; i + 1 < BLOCKS.length; i++) recess(b, BLOCKS[i][1], BLOCKS[i + 1][0], FOOT_V, 0, STORE_RECESSES.includes(i));
}

// ---- car park: woven screens ---------------------------------------------------------------------------------------
const TOP = 23, SLOT_D = 3.4, LINK = 18.4, CORE_V = 11.6;
const SCREENS: [number, number][] = [[CORE_V, 26.8], [29.3, 44], [46.4, D]];
/** Darker stepped lines on a screen, 5 cm proud. */
function lattice(b: BuildingTools, F: FR, t0: number, t1: number, y0: number, y1: number, on?: (t: number, y: number) => boolean, shift = 0) {
  const pos: number[] = [], o = 0.05;
  for (const s of wovenLattice(t0, t1, y0, y1, on, {shift})) {
    const c = [[s.t, s.y], [s.t + s.w, s.y], [s.t + s.w, s.y + s.h], [s.t, s.y + s.h]].map(p => P(F.f, [p[0], p[1], o]));
    pos.push(...c[0], ...c[1], ...c[2], ...c[0], ...c[2], ...c[3]);
  }
  b.add(geom(pos), 'bronze');
}
/** Grey steel edge round a screen. */
function rim(b: BuildingTools, F: FR, y0: number, y1: number) {
  slab(b, F.f, F.len / 2, y0, F.len, 0.25, 0.14, 'concrete'); slab(b, F.f, F.len / 2, y1 - 0.25, F.len, 0.25, 0.14, 'concrete');
  for (const t of [0.13, F.len - 0.13]) slab(b, F.f, t, y0 + 0.25, 0.25, y1 - y0 - 0.5, 0.14, 'concrete');
}

/** One end of the building: brick flank of the flats, then the screens on their brick base with the light slots between. */
function endWall(b: BuildingTools, east: boolean, decal: Decal) {
  const u = east ? L : 0, inn = east ? L - SLOT_D : SLOT_D;
  // a wall on this end between depths v0 and v1, read from outside (the east end left to right with v, the west end against it)
  const W = (v0: number, v1: number, at = u): FR => (east ? fr([at, v0], [at, v1]) : fr([at, v1], [at, v0]));
  const cap = (v0: number, v1: number, y: number, c: Col) => capUp(b, east ? [[inn, v0], [L, v0], [L, v1], [inn, v1]] : [[0, v0], [inn, v0], [inn, v1], [0, v1]], y, c);
  const tops = east ? [21.3, TOP, TOP] : [TOP, TOP, TOP], floors = east ? [5.4, 10.7, 10.7] : [6, 6, 6];
  // flats' flank and base
  const flank = face(W(0, FLATS_V), 0, FLATS_TOP, 'brick');
  const base: Face[] = floors[0] === floors[1] ? [face(W(FLATS_V, D), 0, floors[0], 'brick')] : [face(W(FLATS_V, SCREENS[0][1]), 0, floors[0], 'brick'), face(W(SCREENS[0][1], D), 0, floors[1], 'brick')];
  SCREENS.forEach(([v0, v1], i) => {
    const F = face(W(v0, v1), floors[i], tops[i], 'ochre');
    rim(b, F, floors[i], tops[i]);
    const slits: [number, number][] = [];
    if (!east && i < 2) for (let k = 0; k < 4; k++) { const t = F.len / 2 + (k - 1.5) * 2.1; slits.push([t - 0.55, t + 0.55]); opening(b, F, t, 8.1, 0.7, 2.2, {depth: 0.2, frame: 'concrete'}); }
    lattice(b, F, 0.35, F.len - 0.35, floors[i] + 0.3, tops[i] - 0.3, (t, y) => !(y > 7.9 && y < 10.5 && slits.some(s => t > s[0] && t < s[1])), i * 1.7);
    cap(v0, v1, tops[i], 'slate');
    // the screens return into the slots
    const a = Math.min(u, inn), c = Math.max(u, inn);
    wall(b, fr([a, v0], [c, v0]), floors[i], tops[i], 'ochre');
    if (i < 2) wall(b, fr([c, v1], [a, v1]), floors[i + 1], tops[i], 'ochre');
    if (tops[i] < TOP) wall(b, W(v0, v1, inn), tops[i], TOP, 'ochre');
  });
  const slots: [number, number, number, number][] = [[FLATS_V, SCREENS[0][0], floors[0], LINK], [SCREENS[0][1], SCREENS[1][0], floors[1], TOP], [SCREENS[1][1], SCREENS[2][0], floors[2], TOP]];
  for (const [v0, v1, y0, y1] of slots) {
    cap(v0, v1, y0, 'slate');
    wall(b, W(v0, v1, inn), y0, y1, 'brick');
    const g = W(v0, v1);
    slab(b, g.f, g.len / 2, y0 + 0.02, g.len - 0.1, 1.55, 0.08, 'concrete', -0.3);
  }
  const a = Math.min(u, inn), c = Math.max(u, inn);
  wall(b, fr([c, FLATS_V], [a, FLATS_V]), floors[0], FLATS_TOP, 'brick'); // the flats' back in the first slot
  band(b, flank, 0, flank.len, FLATS_TOP - 0.12, FLATS_TOP + 0.04, 0.06, 'concrete');
  const market = (t: number, y: number, w: number, F: FR) => {
    storeSign(decal, 'mediamarkt', '#df2027', F.f, t, y, w, 0.08, 0.14);
    const r = signHeight('mediamarkt', w) * 0.46, g = new T.CylinderGeometry(r, r, 0.04, 20).rotateX(Math.PI / 2).rotateY(Math.atan2(F.f.n[0], F.f.n[1]));
    const p = P(F.f, [t + 0.035 * w, y + signHeight('mediamarkt', w) * 0.5, 0.09]); g.translate(p[0], p[1], p[2]); decal(g, '#f4f1ea');
  };
  if (east) {
    market(4.1, 14.35, 7.2, flank);
    const [low, high] = base, off = SCREENS[0][1];
    opening(b, low, 12.6 - FLATS_V, 0.02, 1.0, 2.4, {depth: 0.12, back: 'pink', frame: 'pink'});
    opening(b, high, 31.45 - off, 0.02, 1.9, 3.0, {depth: 0.12, back: 'pink', frame: 'pink', bars: [2.3], cols: 2});
    for (let k = 0; k < 6; k++) opening(b, high, 30.9 + 3.65 * k - off, 6.6, 1.0, 2.0, {depth: 0.18, frame: 'concrete', edge: 0.09});
    // the goods yard under the decks
    const y0 = 37.4 - off, y1 = 61.6 - off;
    high.holes.push({t0: y0, t1: y1, y0: 0, y1: 4.4, depth: 5, back: 'sandstone', reveal: 'concrete'});
    for (const t of [45.9, 53.2]) slab(b, high.f, t - off, 0, 1.0, 4.38, 1.0, 'concrete', -1.3);
  } else {
    storeSign(decal, 'decathlon', '#f4f1ea', flank.f, 4.35, 15.6, 6.4, 0.08, 0.14);
    market(4.35, 13.7, 7, flank);
  }
}

// ---- the square ----------------------------------------------------------------------------------------------------
type YZ = [number, number];
/** Flat polygon in wall-local (t, y), `o` out of the wall; any simple outline. */
function flat(b: BuildingTools, F: FR, pts: YZ[], c: Col, o = 0) {
  const s = new T.ShapeGeometry(new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])))), v = s.getAttribute('position'), idx = s.getIndex()!, pos: number[] = [];
  for (let i = 0; i < idx.count; i++) { const k = idx.getX(i); pos.push(...P(F.f, [v.getX(k), v.getY(k), o])); }
  b.add(geom(pos), c);
}
/** Where the brick base ends and the woven screen begins, left and right of the colonnade. */
const FOOT_L: YZ[] = [[0, 11.75], [13, 11.7], [25.1, 9.9]], FOOT_R: YZ[] = [[73.6, 4.9], [86.1, 2.2], [96.5, 0]];
const HALL: [number, number] = [25.1, 73.6], DOOR: [number, number] = [41.7, 57.1], HEAD = 11.75, GLASS_O = -0.9, DECK_O = -5;
const soffit = (t: number) => 8.3 - (t - DOOR[0]) * (2.3 / (DOOR[1] - DOOR[0]));
/** Top of the white parapet of the ramp behind the columns. */
const ramp = (t: number) => (t < 50 ? 10.1 - (t - 25.1) * 0.065 : 7.3 - (t - 57.1) * 0.105);
const FINS = [25.4, 28.05, 30.8, 33.45, 36.1, 38.8, 41.45, 57.4, 60.05, 62.75, 65.4, 68, 70.7, 73.3];

function square(b: BuildingTools, decal: Decal) {
  const S = fr([L, D], [0, D]);
  // the screen, and its lines
  flat(b, S, [FOOT_L[0], FOOT_L[1], FOOT_L[2], [HALL[0], HEAD], [HALL[1], HEAD], ...FOOT_R, [L, 0], [L, TOP], [0, TOP]], 'ochre');
  const foot = (t: number) => { const f = (q: YZ[]) => { for (let i = 1; i < q.length; i++) if (t <= q[i][0]) return q[i - 1][1] + (q[i][1] - q[i - 1][1]) * (t - q[i - 1][0]) / (q[i][0] - q[i - 1][0]); return 0; }; return t < HALL[0] ? f(FOOT_L) : t <= HALL[1] ? HEAD : f(FOOT_R); };
  lattice(b, S, 0.2, L - 0.2, 0.1, TOP - 0.35, (t, y) => y > foot(t) + 0.3, 1.1);
  slab(b, S.f, L / 2, TOP - 0.22, L, 0.26, 0.12, 'concrete');
  // brick base either side
  const F = face(sub(S, 0, HALL[0]), 0, 5, 'brick');
  flat(b, S, [[0, 5], [HALL[0], 5], FOOT_L[2], FOOT_L[1], FOOT_L[0]], 'brick');
  for (const [a, c] of [[7, 8.3], [9.8, 11.1], [12.3, 13.8], [14.8, 16.3], [17.4, 19], [22.8, 24.3]]) opening(b, F, (a + c) / 2, 0.02, c - a, 4.58, {depth: 0.3, bars: [3.3], frame: 'concrete'});
  flat(b, S, [[HALL[1], 0], FOOT_R[2], FOOT_R[1], FOOT_R[0]], 'brick');
  for (const q of [FOOT_L, FOOT_R]) for (let i = 1; i < q.length; i++) poly(b, S.f, 0, 0, [[q[i - 1][0], q[i - 1][1] - 0.1], [q[i][0], Math.max(0, q[i][1] - 0.1)], [q[i][0], q[i][1] + 0.12], [q[i - 1][0], q[i - 1][1] + 0.12]], 0.09, 'concrete');

  // the colonnade: shops below, the open parking ramp above, behind white blades edged with timber
  for (const [t0, t1] of [[HALL[0], DOOR[0]], [DOOR[1], HALL[1]]] as [number, number][]) {
    const w = t1 - t0, west = t0 > 50, G = sub(S, t0, w, GLASS_O), shop = face(G, 0, 5.2, 'stone'), y = (t: number) => ramp(t0 + t);
    faceRetailBay(b, shop, 0.35, w - 0.35, [0.15, 3.75], {front: 'square', setbackM: -GLASS_O, paint: '#e9e7df', signs: {main: {y0: 3.95, y1: 5.0, outM: 0.02, mount: 'board', each: true}}});
    const lo = (t: number) => y(t) - (west ? 0.75 : 1.1);
    flat(b, G, [[0, 5.2], [w, 5.2], [w, lo(w)], [0, lo(0)]], west && lo(w) < 5.25 ? 'stone' : 'glass');
    poly(b, G.f, 0, 0, [[0, lo(0)], [w, lo(w)], [w, y(w)], [0, y(0)]], 0.1, 'stone');
    slab(b, G.f, w / 2, 5.14, w, 0.12, 0.05, 'concrete');
    // the deck behind it, its far wall and ceiling
    const at = (t: number, yy: number, o: number): [number, number, number] => [t, yy, o];
    addPolys(b, sub(S, t0, w).f, [
      {pts: [at(0, y(0), GLASS_O), at(w, y(w), GLASS_O), at(w, y(w), DECK_O), at(0, y(0), DECK_O)]},
      {pts: [at(0, y(0), DECK_O), at(w, y(w), DECK_O), at(w, HEAD, DECK_O), at(0, HEAD, DECK_O)]},
      {pts: [at(0, HEAD, DECK_O), at(w, HEAD, DECK_O), at(w, HEAD, 0), at(0, HEAD, 0)]},
      {pts: [at(0, 0, 0), at(0, 0, GLASS_O), at(0, HEAD, GLASS_O), at(0, HEAD, 0)]}, {pts: [at(w, 0, GLASS_O), at(w, 0, 0), at(w, HEAD, 0), at(w, HEAD, GLASS_O)]},
      {pts: [at(0, y(0), GLASS_O), at(0, y(0), DECK_O), at(0, HEAD, DECK_O), at(0, HEAD, GLASS_O)]}, {pts: [at(w, y(w), DECK_O), at(w, y(w), GLASS_O), at(w, HEAD, GLASS_O), at(w, HEAD, DECK_O)]},
      {pts: [at(0, 0, 0), at(w, 0, 0), at(w, 0, GLASS_O), at(0, 0, GLASS_O)]},
    ], 'sandstone');
    for (let t = 2; t < w - 1; t += 2.65) slab(b, S.f, t0 + t, HEAD - 0.14, 1.2, 0.08, 0.14, 'gold', -2.6);
  }
  for (const t of FINS) { slab(b, S.f, t, 0, 0.54, HEAD - 0.02, 0.95, 'copper', -0.92); slab(b, S.f, t, 0, 0.26, HEAD - 0.02, 0.14, 'stone', 0.03); }

  // the entrance: a glass sign box over a tilted white ceiling, its sides narrowing to the sliding doors
  const back: [number, number] = [47.9, 55.5], DEEP = 8, box: YZ[] = [[DOOR[0], soffit(DOOR[0])], [DOOR[1], soffit(DOOR[1])], [DOOR[1], HEAD], [DOOR[0], HEAD]];
  const N = (t: number, o: number): P2 => [L - t, D + o];
  poly(b, S.f, 0, 0, box, 0.25, 'canopyGlass', -0.05);
  poly(b, S.f, 0, 0, [box[0], box[1], [box[1][0], box[1][1] + 0.28], [box[0][0], box[0][1] + 0.28]], 0.1, 'stone', 0.18);
  for (const t of [DOOR[0] + 0.12, 45.5, 49.4, 53.25, DOOR[1] - 0.12]) slab(b, S.f, t, soffit(t) + 0.3, 0.1, HEAD - soffit(t) - 0.4, 0.08, 'concrete', 0.18);
  slab(b, S.f, (DOOR[0] + DOOR[1]) / 2, HEAD - 0.2, DOOR[1] - DOOR[0], 0.12, 0.1, 'concrete', 0.18);
  addPolys(b, S.f, [{pts: [[DOOR[0], soffit(DOOR[0]), 0], [back[0], soffit(back[0]), -DEEP], [back[1], soffit(back[1]), -DEEP], [DOOR[1], soffit(DOOR[1]), 0]]}], 'stone');
  capUp(b, [N(DOOR[0], 0), N(back[0], -DEEP), N(back[1], -DEEP), N(DOOR[1], 0)].reverse(), 0.02, 'concrete');
  for (const o of [-1.6, -3.6, -5.6]) for (let t = DOOR[0] + 1.6 - o * 0.6; t < DOOR[1] + o * 0.2 - 1; t += 2.4) slab(b, S.f, t, soffit(t) - 0.09, 0.2, 0.05, 0.2, 'gold', o);
  const jaw = (p: P2, q: P2, yp: number, yq: number, doors: [number, number][], low: Col) => {
    const J = fr(p, q), f = face(J, 0, 5.2, 'stone');
    flat(b, J, [[0, 5.2], [J.len, 5.2], [J.len, yq], [0, yp]], low === 'stone' ? 'glass' : 'stone');
    for (const [a, c] of doors) { opening(b, f, (a + c) / 2, 0.04, c - a, 3.3, {depth: 0.2, cols: Math.round((c - a) / 1.1), bars: [2.5], frame: 'concrete'}); if (low !== 'stone') slab(b, J.f, (a + c) / 2, 0.06, c - a - 0.12, 0.85, 0.04, low, -0.12); }
    slab(b, J.f, J.len / 2, 5.14, J.len, 0.12, 0.08, 'concrete');
    for (const t of [0.35, J.len / 2, J.len - 0.3]) slab(b, J.f, t, 0, 0.32, Math.min(yp, yq) - 0.05, 0.16, 'copper');
    return J;
  };
  const left = jaw(N(DOOR[0], 0), N(back[0], -DEEP), soffit(DOOR[0]), soffit(back[0]), [[0.7, 4.7], [5.4, 9.6]], 'stone');
  storeSign(decal, 'mediamarkt', '#df2027', left.f, 2.75, 4.1, 3.4, 0.05, 0.08); storeSign(decal, 'decathlon', '#2f9fe0', left.f, 7.45, 4.1, 3.2, 0.05, 0.08);
  jaw(N(back[1], -DEEP), N(DOOR[1], 0), soffit(back[1]), soffit(DOOR[1]), [[0.7, 3.8], [4.4, 7.6]], 'green');
  const B = sub(S, back[0], back[1] - back[0], -DEEP), w = B.len, doorway = face(B, 0, 5.9, 'stone');
  flat(b, B, [[0, 5.9], [w, 5.9], [w, soffit(back[1])], [0, soffit(back[0])]], 'stone');
  opening(b, doorway, w / 2, 0.03, w - 0.3, 2.65, {depth: 0.2, colsAt: [1.7, w / 2 - 0.15, w - 2.0], frame: 'concrete'});
  slab(b, B.f, w / 2, 2.72, w - 0.1, 0.62, 0.1, 'red');
  opening(b, doorway, w / 2, 3.42, w - 0.3, 0.6, {depth: 0.15, cols: 6, frame: 'concrete'});
  for (const k of [-1, 0, 1]) opening(b, doorway, w / 2 + k * (w - 0.5) / 3, 4.2, (w - 0.5) / 3 - 0.12, 1.6, {depth: 0.15, cols: 2, rows: 2, frame: 'copper', edge: 0.14, barCol: 'concrete'});
  storeSign(decal, 'passage', '#f4f2ec', B.f, w / 2, 2.82, 1.8, 0.06, 0.05);
  // the big signs (w01-34)
  storeSign(decal, 'decathlon', '#2f9fe0', S.f, 49.4, 9.98, 10.4, 0.3, 0.2);
  storeSign(decal, 'mediamarkt', '#df2027', S.f, 49.4, 8.42, 10.3, 0.3, 0.2);
  { const g = new T.CylinderGeometry(0.64, 0.64, 0.06, 24).rotateX(Math.PI / 2).rotateY(Math.atan2(S.f.n[0], S.f.n[1])), p = P(S.f, [49.4 + 0.36, 9.11, 0.27]); g.translate(p[0], p[1], p[2]); decal(g, '#f4f1ea'); }
  storeSign(decal, 'kfc', '#c81f3c', S.f, 53.6, 7.45, 2.2, 0.3, 0.15);
}

function roofs(b: BuildingTools) {
  const a = SLOT_D, c = L - SLOT_D;
  capUp(b, [[a, CORE_V], [c, CORE_V], [c, D], [a, D]], TOP, 'slate');
  capUp(b, [[a, FLATS_V], [c, FLATS_V], [c, CORE_V], [a, CORE_V]], LINK, 'slate');
  const S = fr([a, CORE_V], [c, CORE_V]);
  wall(b, S, LINK, TOP, 'ochre'); lattice(b, S, 0.2, S.len - 0.2, LINK + 0.1, TOP - 0.3);
  slab(b, S.f, S.len / 2, TOP - 0.22, S.len, 0.26, 0.12, 'concrete');
  // the low link's front over the flats, down to the open gaps between them
  const gaps = [GATE_SPLIT, ...BLOCKS.slice(1).map((q, i): [number, number] => [BLOCKS[i][1], q[0]])];
  wall(b, fr([a, FLATS_V], [c, FLATS_V]), FLATS_TOP, LINK, 'brick');
  for (const [p, q] of gaps) wall(b, fr([p, FLATS_V], [q, FLATS_V]), GAP_ROOF, FLATS_TOP, 'brick');
  // stairs, lifts and plant on the deck (3DBAG)
  for (const [u0, u1, v0, v1, y] of [[12.4, 49.5, 44.9, 47.4, 25], [57.3, 87.9, 45.2, 47.5, 25.7], [45.3, 55, 11.95, 17.3, 26.2]]) prism(b, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], TOP, y, 'greyBrick', 'slate');
}

export function buildDeOpgang(b: BuildingTools, decal: Decal) {
  resetFaces();
  streetFront(b, decal);
  endWall(b, true, decal); endWall(b, false, decal);
  square(b, decal);
  roofs(b);
  flushFaces(b);
}
