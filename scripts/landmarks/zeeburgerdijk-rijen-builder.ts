/**
 * The timber rows on the Zeeburgerdijk in Oost, between the dyke path and the water (BAG bouwjaar 2002): two long rows of
 * three storeys on a glazed ground floor with roof terraces (panden 0363100012117643 and 0363100012118760), and four low rows
 * under a lean-to roof (0363100012118672, 084507, 105738, 103831). One design each, so one function each.
 *
 * Plan and roof heights: BAG and 3DBAG (zeeburgerdijk-rijen-*-footprints.json, native x east, z south). 3DBAG measures from
 * the lowest ground beside the canal; the dyke path the rider is on lies `drop` higher, and y = 0 here is the path.
 * Fronts measured on straightened city panoramas (CC BY 4.0): path side recording_2025-09-26_13-32-36_00244 to _00303, ends
 * _00236, _00253, _00284, _00295; water side of 117643 TMX7316010203-001984_pano_0000_000021 to 23 (January 2021, no leaves).
 * INFERRED, no photo without trees: the water side of 118760 (as 117643's, by its party lines) and of the low rows.
 */
import type {BuildingTools} from './cultural-builders';
import {addPolys, band, face, flushFaces, opening, pipe, planFrame, resetFaces, slab, type Col, type Face, type FR, type OpenOpts, type P2} from './modern-front-kit';
import {boardedWall, boardFace, casing, solid} from './timber-front-kit';

/** Palette names only (colours in the spec): weathered grey boards, warm brown boards. */
const GREY: Col[] = ['bronze', 'greyBrick', 'sandstone'], WARM: Col[] = ['ochre', 'gold', 'pink'];
const PALE: Col = 'stone', LINTEL: Col = 'concrete', ROOF: Col = 'slate', WOOD: Col = 'red', LIME: Col = 'green';
const SASH: OpenOpts = {depth: 0.12, frame: 'frame', barCol: 'blue', edge: 0.07, bar: 0.07};
type Frame3 = ReturnType<typeof planFrame>;

/** A white-cased window in a boarded wall; `side` puts a narrow light at its left (-1) or right (1), `cols` equal lights. */
function win(b: BuildingTools, F: Face, t: number, y: number, w: number, h: number, o: {side?: -1 | 1; cols?: number; bars?: number[]} = {}) {
  const colsAt = o.side ? [o.side < 0 ? 0.42 * Math.min(1, w / 1.4) : w - 0.42 * Math.min(1, w / 1.4)] : undefined;
  opening(b, F, t, y, w, h, {...SASH, cols: o.cols ?? 1, ...(colsAt ? {colsAt} : {}), ...(o.bars ? {bars: o.bars, barCol: 'frame'} : {})});
  casing(b, F, t, y, w, h, 'frame');
}
/** A wooden glazed door with a side light: the water-side doors, French doors with a bar on the upper storeys. */
function woodDoor(b: BuildingTools, F: Face, t: number, y: number, side: -1 | 1, rail: boolean) {
  const w = 0.98, h = 2.05, lw = 0.62, lh = 1.12, tl = t + side * (w + lw) / 2;
  opening(b, F, t, y, w, h, {depth: 0.12, frame: WOOD, edge: 0.13, bar: 0.1, bars: [0.62]});
  slab(b, F.f, t, y + 0.1, w - 0.2, 0.5, 0.05, WOOD, -0.12);
  opening(b, F, tl, y + h - lh, lw, lh, {...SASH, barCol: undefined});
  casing(b, F, t, y, w, h, 'frame'); casing(b, F, tl + side * 0.04, y + h - lh, lw - 0.08, lh, 'frame', 0.08, 0.1);
  if (rail) for (const yy of [0.35, 0.62, 0.9]) slab(b, F.f, t, y + yy, w, 0.04, 0.04, 'dark', 0.08);
}

type High = {L: number; D: number; step: [number, number]; party: number[]; pipes: number[];
  /** path front, `s` from the viewer's left */ triples: number[]; doubles: number[]; small: number[]; slits: number[]; stair: number[]; doors: number[]; entrance?: [number, number];
  /** water side, `s` from the viewer's left (the east) */ water: {doors: [number, -1 | 1][]; doubles: number[]; stair: number[]; pipes: number[]}; seed: number};

/** The three-storey row: `u` along the path front from the west, `v` towards the water. */
function highRow(b: BuildingTools, G: Frame3, r: High) {
  const {fr, capUp, capDown, A} = G, {L, D} = r, [vW, vE] = r.step;
  const Y1 = 2.85, TERRACE = 6.2, PARAPET = 6.96, BACK = 8.72;
  // plan of the boarded body: straight path front, both ends bulging out; the water block stands 1 m in from them
  const bulgeE: P2 = [L + 0.95, vE * 0.55], bulgeW: P2 = [-0.8, vW * 0.55], tipE: P2 = [L + 0.95, vE], tipW: P2 = [-0.35, vW];
  const body: P2[] = [[0, 0], [L, 0], bulgeE, tipE, [L - 0.4, vE], [0.95, vW], tipW, bulgeW];
  const boards = (F: Face, k: number, topAt?: (t: number) => number, foot = 0) => boardedWall(b, F, {tones: GREY, seed: r.seed + k, foot, ...(topAt ? {topAt} : {})}), under = Y1 - 0.18;

  // path front
  const S = boardFace(fr(body[0], body[1]), under, PARAPET, GREY[0]);
  for (const s of r.triples) win(b, S, s, 4.0, 3.35, 0.95, {cols: 3});
  for (const s of r.doubles) win(b, S, s, 4.0, 1.6, 0.95, {side: r.party.some(p => p > s && p - s < 2.4) ? -1 : 1});
  for (const s of r.small) win(b, S, s, 4.58, 0.55, 0.6);
  for (const s of r.slits) win(b, S, s, 3.95, 0.55, 1.1);
  for (const s of r.stair) win(b, S, s, 3.85, 1.4, 1.1, {bars: [0.37, 0.74]});
  boards(S, 1, undefined, 0.18);
  for (const s of r.pipes) pipe(b, S, s, Y1, 5.9, PALE);
  // the two ends: one wide and one small window towards the path, a small and a middling one towards the water
  const ends: [P2, P2, boolean][] = [[body[1], bulgeE, true], [bulgeE, tipE, false], [tipW, bulgeW, false], [bulgeW, body[0], true]];
  ends.forEach(([p, q, front], k) => {
    const F = boardFace(fr(p, q), under, PARAPET, GREY[0]), east = k < 2;
    if (front) win(b, F, east ? F.len * 0.55 : F.len * 0.45, 4.0, 1.7, 0.95, {side: east ? -1 : 1});
    else { win(b, F, F.len * (east ? 0.25 : 0.75), 4.55, 0.5, 0.55); }
    boards(F, 2 + k, undefined, 0.18);
  });
  // short returns behind the ends' tips
  for (const [p, q] of [[tipE, body[4]], [body[5], tipW]] as [P2, P2][]) boards(boardFace(fr(p, q), under, PARAPET, GREY[0]), 7, undefined, 0.18);
  for (const c of [body[0], body[1], bulgeE, bulgeW, tipE, tipW]) corner(b, G, c, Y1, PARAPET, GREY[0]);
  for (const c of [[L - 0.4, D], [0.95, D]] as P2[]) corner(b, G, c, Y1, BACK, GREY[0]);
  // steel edge under the boards, soffit, parapet cap and terrace floor
  body.forEach((p, i) => { if (i !== 4) { const F = fr(p, body[(i + 1) % body.length]); band(b, F, 0, F.len, Y1 - 0.18, Y1, 0.05, LINTEL); if (i < 3 || i > 5) slab(b, F.f, F.len / 2, PARAPET - 0.03, F.len, 0.09, 0.15, LINTEL, -0.06); } });
  // fanned by hand, so its rim has exactly the corners the walls have
  const flat = (y: number, c: Col, up: boolean) => addPolys(b, PLAN, [{pts: (up ? body : [body[0], ...body.slice(1).reverse()]).map(([u, v]) => { const a = A(u, v); return [a[0], y, a[1]] as [number, number, number]; })}], c);
  flat(under, PALE, false);
  flat(PARAPET, ROOF, true);
  // unseen back of the boarded body, so it is a closed box
  inner(b, fr(body[4], body[5]), under, PARAPET);

  // ground floor: glazed, a metre back under the boards, cream posts and lime doors with a porthole
  const g0 = 1.0, ground: P2[] = [[1, g0], [L - 1, g0], [L - 0.05, vE * 0.55], [L - 0.4, vE], [L - 0.4, D], [0.95, D], [0.95, vW], [0.15, vW * 0.55]];
  resetFaces();
  const GF = face(fr(ground[0], ground[1]), 0, Y1 - 0.18, PALE), at = (s: number) => s - 1;
  const cuts = [1, ...r.party, L - 1];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i], z = cuts[i + 1], door = r.doors.filter(d => d > a && d < z);
    let runs: [number, number][] = [[a + 0.16, z - 0.16]];
    if (r.entrance && r.entrance[0] >= a - 1 && r.entrance[1] <= z + 1) {
      for (const d of r.entrance) { opening(b, GF, at(d), 0.1, 0.95, 2.4, {depth: 0.14, frame: LINTEL, edge: 0.09, bars: [0.6]}); runs = runs.flatMap(([p, q]) => (d > p && d < q ? [[p, d - 0.55], [d + 0.55, q]] : [[p, q]]) as [number, number][]); }
    } else for (const d of door) {
      opening(b, GF, at(d), 0.06, 0.95, 2.5, {depth: 0.14, frame: 'frame', back: LIME, edge: 0.05});
      disc(b, GF, at(d), 1.95, 0.13, -0.11);
      runs = runs.flatMap(([p, q]) => (d > p && d < q ? [[p, d - 0.56], [d + 0.56, q]] : [[p, q]]) as [number, number][]);
    }
    for (const [p, q] of runs) if (q - p > 0.35) opening(b, GF, at((p + q) / 2), 0.32, q - p, 2.2, {depth: 0.14, frame: 'frame', edge: 0.08, bar: 0.1, cols: Math.max(1, Math.round((q - p) / 1.15))});
  }
  // the ends' ground floor: glazing towards the path, plain towards the water
  for (const [i, glazed] of [[1, true], [2, true], [6, true], [7, true]] as [number, boolean][]) {
    const F = face(fr(ground[i], ground[(i + 1) % 8]), 0, Y1 - 0.18, PALE);
    const n = Math.round((F.len - 0.4) / 0.95), step = (F.len - 0.4) / Math.max(1, n);
    if (glazed) for (let k = 0; k < n; k++) opening(b, F, 0.2 + (k + 0.5) * step, 0.32, step - 0.18, 2.2, {depth: 0.14, frame: 'frame', edge: 0.08});
  }
  // cream posts carrying the edge at the party lines
  for (const s of [0.25, ...r.party, L - 0.25]) { const F = fr([s - 0.1, 0.12], [s + 0.1, 0.12]); slab(b, F.f, 0.1, 0, 0.16, Y1 - 0.18, 0.16, PALE, -0.16); }

  // water block: dark brick below, boards above, wooden doors, white windows
  const W = fr([L - 0.4, D], [0.95, D]), low = face(W, 0, Y1, 'brick'), up = boardFace(W, Y1, BACK, GREY[0]), off = r.water;
  const inRow = (s: number) => s > 0.6 && s < W.len - 0.6;
  for (const [s, side] of off.doors) if (inRow(s)) { woodDoor(b, low, s, 0.62, side, false); woodDoor(b, up, s, 5.98, side, true); win(b, up, s + side * 0.4, 3.95, 1.65, 0.98, {side}); }
  for (const s of off.doubles) if (inRow(s)) { win(b, low, s, 1.3, 1.65, 0.98, {side: 1}); win(b, up, s, 6.7, 1.65, 0.98, {side: 1}); win(b, up, s, 3.95, 1.0, 0.98); }
  for (const s of off.stair) { win(b, low, s, 1.2, 1.4, 1.35, {bars: [0.45, 0.9]}); win(b, up, s, 5.05, 1.4, 2.2, {bars: [0.44, 0.88, 1.32, 1.76]}); }
  boards(up, 11);
  inner(b, fr([0.95, vW], [L - 0.4, vE]), 0, Y1); inner(b, fr([0.95, vW], [L - 0.4, vE]), Y1, BACK);
  capUp(b, [[0.95, vW], [L - 0.4, vE], [L - 0.4, D], [0.95, D]], BACK, ROOF);
  for (const s of off.pipes) pipe(b, W, s, Y1, BACK, PALE);
  // the block's ends: small and double window on every storey
  for (const [p, q, east] of [[[L - 0.4, vE], [L - 0.4, D], true], [[0.95, D], [0.95, vW], false]] as [P2, P2, boolean][]) {
    const F = fr(p, q), lo = face(F, 0, Y1, 'brick'), hi = boardFace(F, Y1, BACK, GREY[0]), n = (k: number) => (east ? k : F.len - k);
    win(b, lo, n(3.3), 1.3, 1.3, 0.95, {cols: 2});
    for (const y of [3.95, 6.6]) { win(b, hi, n(0.95), y + 0.5, 0.5, 0.55); win(b, hi, n(3.3), y, 1.3, 0.95, {cols: 2}); }
    boards(hi, east ? 12 : 13);
  }
  flushFaces(b);

  // top storey behind the terrace: glazed front, lean-to roof rising to the water side, its back wall over the lower roof
  const vF = 2.7, e0 = 0.35, eave = 0.95, slope = (v: number) => 8.05 + (v - eave) * (10.05 - 8.05) / (Math.max(vW, vE) + 0.15 - eave);
  resetFaces();
  const T0 = face(fr([e0, vF], [L - e0, vF]), PARAPET - 0.05, slope(vF), GREY[1]);
  const tc = [e0, ...r.party, L - e0];
  for (let i = 0; i + 1 < tc.length; i++) opening(b, T0, (tc[i] + tc[i + 1]) / 2 - e0, TERRACE + 0.8, Math.max(1, tc[i + 1] - tc[i] - 0.8), 1.45, {depth: 0.1, frame: 'frame', edge: 0.07, bar: 0.08, cols: Math.max(2, Math.round((tc[i + 1] - tc[i]) / 1.4))});
  const vb = Math.min(vW, vE);
  const back = boardFace(fr([L - e0, vb], [e0, vb]), PARAPET - 0.05, slope(vb), GREY[0]);
  boards(back, 21);
  for (const [p, q, east] of [[[L - e0, vF], [L - e0, vb], true], [[e0, vb], [e0, vF], false]] as [P2, P2, boolean][]) {
    const F = fr(p, q), top = (t: number) => slope(east ? vF + t : vb - t), wall = boardFace(F, PARAPET - 0.05, Math.max(top(0), top(F.len)), GREY[0]);
    boards(wall, east ? 22 : 23, top);
  }
  flushFaces(b);
  const N3 = (u: number, v: number, y: number): [number, number, number] => { const a = A(u, v); return [a[0], y, a[1]]; };
  const sheet = (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, th: number, c: Col) =>
    solid(b, [N3(u0, v0, y0 - th), N3(u1, v0, y0 - th), N3(u1, v1, y1 - th), N3(u0, v1, y1 - th)], [N3(u0, v0, y0), N3(u1, v0, y0), N3(u1, v1, y1), N3(u0, v1, y1)], c);
  sheet(0.1, L - 0.1, eave, vb + 0.2, slope(eave) + 0.16, slope(vb + 0.2) + 0.16, 0.16, LINTEL);
  sheet(0.3, L - 0.3, eave + 0.15, vb + 0.05, slope(eave + 0.15) + 0.2, slope(vb + 0.05) + 0.2, 0.05, ROOF);
  const low4: P2[] = [[e0, vF], [L - e0, vF], [L - e0, vb], [e0, vb]];
  capDown(b, low4, PARAPET - 0.05, ROOF);
  addPolys(b, PLAN, [{pts: [N3(e0, vF, slope(vF)), N3(L - e0, vF, slope(vF)), N3(L - e0, vb, slope(vb)), N3(e0, vb, slope(vb))]}], ROOF);
  // steel struts from the parapet to the eave, screens between the terraces
  for (const s of [0.6, ...r.party, L - 0.6]) {
    solid(b, [N3(s - 0.05, 0.25, PARAPET), N3(s + 0.05, 0.25, PARAPET), N3(s + 0.05, vF, PARAPET), N3(s - 0.05, vF, PARAPET)],
      [N3(s - 0.05, 0.25, PARAPET + 0.12), N3(s + 0.05, 0.25, PARAPET + 0.12), N3(s + 0.05, vF, PARAPET + 1.05), N3(s - 0.05, vF, PARAPET + 1.05)], GREY[1]);
  }
  // flat roof of the water block with a dark edge and the flues seen over it
  sheet(0.8, L - 0.25, vb + 0.02, D + 0.16, BACK + 0.32, BACK + 0.16, 0.2, LINTEL);
  sheet(0.95, L - 0.4, vb + 0.06, D, BACK + 0.36, BACK + 0.2, 0.05, ROOF);
  for (const p of off.doubles) { const u = L - 0.4 - p, F = fr([u + 0.45, D - 1.6], [u - 0.45, D - 1.6]); if (u > 1.5 && u < L - 1.5) slab(b, F.f, 0.45, BACK + 0.2, 0.9, 0.42, 0.5, LINTEL, -0.25); }
}
/** Native coordinates as a wall frame: t east, y up, o south. */
const PLAN = {origin: [0, 0] as P2, tangent: [1, 0] as P2, n: [0, 1] as P2};
/** Unseen wall between two parts that touch. */
const inner = (b: BuildingTools, F: FR, y0: number, y1: number) => addPolys(b, F.f, [{pts: [[0, y0, 0], [F.len, y0, 0], [F.len, y1, 0], [0, y1, 0]]}], GREY[0]);
/** Slim board closing the lapped courses at a corner. */
function corner(b: BuildingTools, G: Frame3, c: P2, y0: number, y1: number, tone: Col) {
  const F = G.fr([c[0] - 0.08, c[1] - 0.08], [c[0] + 0.08, c[1] - 0.08]);
  slab(b, F.f, 0.08, y0, 0.16, y1 - y0, 0.16, tone, -0.16);
}
/** Round light, an eight-sided disc. */
function disc(b: BuildingTools, F: FR, t: number, y: number, r: number, o: number) {
  addPolys(b, F.f, [{pts: Array.from({length: 10}, (_, k) => { const a = 2 * Math.PI * k / 10; return [t + r * Math.cos(a), y + r * Math.sin(a), o + 0.03] as [number, number, number]; })}], LINTEL);
}

type Low = {L: number; D: number; /** depth of the high part */ high: number; tones: Col[]; party: number[]; wins: number[]; seed: number; inset: number};
/** The low row: boards over a glazed ground floor under a pale eave, a lean-to roof rising away from the path. */
function lowRow(b: BuildingTools, G: Frame3, r: Low) {
  const {fr, capUp, capDown, A} = G, {L, D, high} = r, v0 = 0.35, Y1 = 2.72, EAVE = 5.62, TOP = 7.0, LOWR = EAVE, FOOT = 0.55, c0 = r.tones[0];
  const boards = (F: Face, k: number, foot = 0, topAt?: (t: number) => number) => boardedWall(b, F, {tones: r.tones, seed: r.seed + k, foot, ...(topAt ? {topAt} : {})});
  const roofAt = (v: number) => EAVE + (v - v0) * (TOP - EAVE) / (high - v0);
  // path front
  const S = boardFace(fr([0, v0], [L, v0]), Y1 - 0.14, EAVE, c0);
  r.wins.forEach(s => win(b, S, s, 3.9, 1.35, 1.0, {side: r.party.some(p => p > s && p - s < 2) ? -1 : 1}));
  boards(S, 1, 0.14);
  band(b, S, 0, L, Y1 - 0.14, Y1, 0.06, LINTEL);
  for (const s of r.party) pipe(b, S, s, 0, EAVE, 'white');
  capDown(b, [[0, v0], [L, v0], [L, v0 + 0.95], [0, v0 + 0.95]], Y1 - 0.14, PALE);
  resetFaces();
  const g = face(fr([0, v0 + 0.95], [L, v0 + 0.95]), 0, Y1 - 0.14, PALE), cuts = [0, ...r.party.filter(p => p > 1 && p < L - 1), L];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i] + 0.14, z = cuts[i + 1] - 0.14, d = i % 2 ? a + 0.5 : z - 0.5;
    opening(b, g, d, 0.06, 0.92, 2.4, {depth: 0.12, frame: 'frame', back: i % 3 === 1 ? LIME : 'glass', edge: 0.1, bars: [0.8]});
    const [p, q] = i % 2 ? [d + 0.52, z] : [a, d - 0.52];
    opening(b, g, (p + q) / 2, 0.45, q - p, 2.0, {depth: 0.12, frame: 'frame', edge: 0.09, bar: 0.12, cols: 3});
    // fabric blind rolled up under the edge
    slab(b, S.f, (a + z) / 2, Y1 - 0.34, z - a - 0.2, 0.17, 0.16, PALE, 0.0);
  }
  // party walls close the recess
  for (const s of cuts) { const u = Math.min(L - 0.15, Math.max(0.15, s)), F = fr([u - 0.09, v0 + 0.01], [u + 0.09, v0 + 0.01]); slab(b, F.f, 0.09, 0, 0.16, Y1 - 0.14, 0.93, PALE, -0.93); }
  // water side: inferred from the high rows
  const W = fr([L, D], [0, D]), up = boardFace(W, 0, LOWR, c0);
  band(b, W, 0, L, 0, FOOT, 0.07, 'brick');
  const mids = cuts.slice(0, -1).map((p, i) => [L - cuts[i + 1], L - p] as [number, number]);
  mids.forEach(([p, q], i) => { if (q - p < 4) return; const m = (p + q) / 2, s = i % 2 ? 1 : -1; woodDoor(b, up, m - s * 1.3, 0.62, -s as -1 | 1, false); win(b, up, m + s * 1.35, 1.3, 1.6, 0.98, {side: 1}); for (const t of [-1.35, 1.35]) win(b, up, m + t, 3.95, 1.35, 0.98, {side: 1}); });
  boards(up, 2, FOOT);
  // ends: brick foot, a double window on each storey
  for (const east of [true, false]) {
    const u = east ? L : 0, ui = east ? L - r.inset : 0;
    const F = east ? fr([u, v0], [u, high]) : fr([u, high], [u, v0]), N = east ? fr([ui, high], [ui, D]) : fr([ui, D], [ui, high]);
    const vAt = (t: number) => (east ? v0 + t : high - t);
    band(b, F, 0, F.len, 0, FOOT, 0.07, 'brick'); band(b, N, 0, N.len, 0, FOOT, 0.07, 'brick');
    const w = boardFace(F, 0, roofAt(high), c0), k = east ? 2.3 : F.len - 2.3;
    for (const y of [1.3, 3.9]) win(b, w, k, y, 1.35, 1.0, {cols: 2});
    boards(w, east ? 3 : 4, FOOT, t => roofAt(vAt(t)));
    const n = boardFace(N, 0, LOWR, c0);
    if (N.len > 2) for (const y of [1.3, 3.9]) win(b, n, N.len / 2, y, 1.0, 1.0);
    boards(n, east ? 5 : 6, FOOT);
    // the step wall over the low roof where the high part stands out
    if (east && r.inset > 0.05) boards(boardFace(fr([L, high], [ui, high]), 0, LOWR, c0), 7);
  }
  flushFaces(b);
  const back = boardFace(fr([L, high], [0, high]), LOWR, roofAt(high), c0);
  boards(back, 8);
  const N3 = (u: number, v: number, y: number): [number, number, number] => { const a = A(u, v); return [a[0], y, a[1]]; };
  const sheet = (u0: number, u1: number, p: number, q: number, y0: number, y1: number, th: number, c: Col) =>
    solid(b, [N3(u0, p, y0 - th), N3(u1, p, y0 - th), N3(u1, q, y1 - th), N3(u0, q, y1 - th)], [N3(u0, p, y0), N3(u1, p, y0), N3(u1, q, y1), N3(u0, q, y1)], c);
  for (const [u, y] of [[0, EAVE], [L, EAVE]]) corner(b, G, [u, v0], Y1, y, c0);
  for (const u of [0, L - r.inset]) corner(b, G, [u, D], 0.55, LOWR, c0);
  capUp(b, [[0, v0], [L, v0], [L, high], [0, high]], EAVE, ROOF);
  capUp(b, [[0, high], [L - r.inset, high], [L - r.inset, D], [0, D]], EAVE, ROOF);
  addPolys(b, PLAN, [{pts: [N3(0, v0, EAVE), N3(L, v0, EAVE), N3(L, high, roofAt(high)), N3(0, high, roofAt(high))]}], ROOF);
  // pale eave standing 0.7 m out, the lean-to roof on it, the low flat roof behind
  const out = v0 - 0.7;
  sheet(-0.12, L + 0.12, out, high + 0.12, roofAt(out) + 0.2, roofAt(high + 0.12) + 0.2, 0.16, PALE);
  sheet(-0.02, L + 0.02, out + 0.12, high + 0.02, roofAt(out + 0.12) + 0.25, roofAt(high + 0.02) + 0.25, 0.06, ROOF);
  sheet(-0.1, L - r.inset + 0.1, high + 0.02, D + 0.16, LOWR + 0.36, LOWR + 0.24, 0.2, PALE);
  sheet(0, L - r.inset, high + 0.05, D + 0.04, LOWR + 0.41, LOWR + 0.29, 0.05, ROOF);
}

const unit = (a: P2, c: P2): P2 => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; };
/** Frame on a path front from its west corner a to its east corner c; v runs away from the path. */
const frameOn = (a: P2, c: P2) => { const U = unit(a, c); return {G: planFrame(a, U, [U[1], -U[0]]), L: Math.hypot(c[0] - a[0], c[1] - a[1])}; };

export function buildZeeburgerdijkRijen(id: string, b: BuildingTools) {
  if (id === 'zeeburgerdijk-rijen-west') {
    const h = frameOn([-31.8804, 4.2104], [31.6, 5.87]);
    highRow(b, h.G, {L: h.L, D: 12.05, step: [7.15, 7.15], seed: 3,
      party: [6.7, 12.4, 18.1, 23.7, 29.4, 33.8, 39.4, 45.1, 50.8, 56.3], pipes: [6.7, 18.1, 29.4, 33.8, 45.1, 56.3],
      triples: [2.4, 61.1], doubles: [8.4, 16.4, 19.8, 27.8, 35.3, 43.4, 46.7, 54.9], small: [5.0, 10.9, 13.9, 22.3, 25.3, 38.0, 40.9, 49.2, 52.2, 57.9], slits: [], stair: [31.3],
      doors: [5.9, 11.6, 13.2, 22.9, 25.1, 31.0, 38.6, 40.2, 49.9, 51.6, 57.1],
      water: {doors: [[5.3, -1], [7.8, 1], [16.85, -1], [19.2, 1], [29.5, -1], [34.7, 1], [43.9, -1], [46.3, 1], [55.4, -1], [57.7, 1]], doubles: [2.1, 11.0, 13.7, 22.2, 25.0, 37.9, 40.8, 49.5, 52.1, 60.9], stair: [32.05], pipes: [6.7, 18.1, 33.7, 45.15, 56.5]}});
    const lows: [P2, P2, number, number, number[], number[]][] = [
      [[72.86, 6.91], [103.03, 7.49], 9.2, 6.5, [0.15, 6.8, 12.05, 17.5, 22.6, 28.1], [1.4, 3.4, 5.5, 8.1, 10.5, 13.6, 15.7, 19.0, 21.5, 24.1, 26.0]],
      [[110.72, 7.66], [140.73, 8.17], 9.2, 6.5, [0.15, 6.8, 12.05, 17.5, 22.6, 28.1], [1.4, 3.4, 5.5, 8.1, 10.5, 13.6, 15.7, 19.0, 21.5, 24.1, 26.0]],
    ];
    lows.forEach(([a, c, D, high, party, wins], i) => { const f = frameOn(a, c); lowRow(b, f.G, {L: f.L, D, high, tones: WARM, party, wins, seed: 40 + 10 * i, inset: 0}); });
  } else {
    const h = frameOn([-18.05, 4.835], [19.44, 4.836]);
    highRow(b, h.G, {L: h.L, D: 12.09, step: [7.57, 7.2], seed: 7,
      party: [7.9, 13.4, 18.95, 24.6, 30.25], pipes: [13.4, 18.95, 24.6, 30.25],
      triples: [3.5, 35.15], doubles: [9.3, 17.3, 20.7, 28.9], small: [12.0, 14.8, 23.3, 26.1, 31.8], slits: [7.0], stair: [],
      doors: [12.6, 14.1, 23.7, 25.8, 31.1], entrance: [4.2, 6.9],
      water: {doors: [[5.7, -1], [7.95, 1], [17.0, -1], [19.25, 1], [28.4, -1], [30.7, 1]], doubles: [2.6, 11.1, 13.8, 22.4, 25.1, 33.6], stair: [], pipes: [6.8, 18.1, 29.5]}});
    const party = [0.15, 5.6, 11.05, 16.5, 21.9, 27.4], wins = [1.4, 3.7, 7.0, 9.2, 12.5, 14.7, 17.9, 20.2, 23.3, 25.6, 28.8];
    [[48.06, 4.83, 78.48, 4.86], [88.48, 4.87, 118.9, 4.91]].forEach(([x0, z0, x1, z1], i) => { const f = frameOn([x0, z0], [x1, z1]); lowRow(b, f.G, {L: f.L, D: 11.03, high: 7.5, tones: WARM, party, wins, seed: 60 + 10 * i, inset: 0.77}); });
  }
}
