/**
 * Hogeschool van Amsterdam, Rhijnspoorplein 2, the Jakoba Mulderhuis (BAG pand 0363100012245513, 2023): a 66 m long block of seven
 * storeys along the tunnel road and a tower of twelve storeys over an open two-storey portico, joined by a glass stair hall. Pale stone
 * frames with deep openings on a 3.6 m bay; every bay holds one wide, two medium or three slim windows, and the mix changes from
 * storey to storey.
 *
 * The bay patterns below were read bay by bay from Gemeente Amsterdam panoramas (CC BY 4.0) rectified on the BAG wall lines:
 *  - north-west front: recording_2025-06-19_04-38-42_03744 and _03749, recording_2025-09-30_11-08-39_00298 (door);
 *  - west end: recording_2025-09-30_11-08-39_00311, recording_2025-06-20_12-01-53_00705 (also the open stair behind glass);
 *  - tower north: recording_2025-06-19_04-38-42_03725 and _03729; tower west: _03749;
 *  - tower east: TMX7316010203-002825_pano_0003_001398 (2022-10-07, before the scaffolds), recording_2024-10-02_09-25-01_00413 and
 *    20241203_0939_Track10-1_Sphere_00343 (upper storeys, trees bare).
 * The front is straight, as in the BAG; it only looks bowed in the panorama's cylindrical picture.
 * Not seen from any street, so assumed in the same language: the court side and the tower's back. Site scaffolds are left out.
 *
 * Plan: BAG ring in native metres (x east, z south of the anchor); heights from 3DBAG.
 */
import type {BuildingTools} from './cultural-builders';
import {Front, strokeLetters} from './masonry-front-kit';
import {addPolys, band, face, flushFaces, ledgeStrip, opening, planFrame, resetFaces, slab, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';

const {fr, capUp, capDown, prism} = planFrame([0, 0], [1, 0], [0, 1]);
const PITCH = 3.6, BLOCK = 29.4, TOWER = 54.3, SOFFIT = 8.6;

const at = (F: FR, t: number, o = 0): P2 => [F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * o, F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * o];

/** Shares of the glass in the bays with unequal windows: the end bays put the widest one at the corner of the building. */
const SPLIT: Record<string, number[]> = {W: [1], M: [0.5, 0.5], S: [1 / 3, 1 / 3, 1 / 3], D: [0.5, 0.5], H: [0.5, 0.5], A: [0.62, 0.38], Z: [0.37, 0.63], T: [0.25, 0.2, 0.55]};
/** Windows of one bay as [centre, width]: W one wide, M two, S three slim, A / Z / T uneven end bays, D two timber panels, H one of each. */
function bayWindows(kind: string, t0: number, t1: number): [number, number][] {
  const parts = SPLIT[kind], inner = parts.length === 3 ? 0.53 : 0.6, glass = t1 - t0 - 0.74 - inner * (parts.length - 1);
  let t = t0 + 0.37;
  return parts.map(p => { const w = glass * p, c = t + w / 2; t += w + inner; return [c, w]; });
}
/** The end bays of a front: two windows become an uneven pair, three slim ones get a wide last window. */
const ends = (row: string) => row.replace(/^M/, 'A').replace(/M$/, 'Z').replace(/S$/, 'T');

/** One storey of the stone frame: `kinds` holds a letter per bay between `edges`. Blinds hang in about every third window. */
function storey(b: BuildingTools, F: Face, edges: number[], kinds: string, y: number, h: number, seed: number, glassH = h) {
  [...kinds].forEach((kind, i) => {
    const timber = (k: number) => kind === 'D' || (kind === 'H' && k === 0);
    bayWindows(kind, edges[i], edges[i + 1]).forEach(([t, w], k) => {
    opening(b, F, t, y, w, h, {depth: 0.45, edge: 0, back: timber(k) ? 'ochre' : 'glass', ...(w > 2.2 ? {colsAt: [w / 2], bar: 0.05} : {})});
    if (timber(k)) return;
    const r = (seed * 7 + i * 5 + k * 3 + ((seed * i) % 5)) % 8;
    if (r > 2) return;
    const drop = [0.95, 0.5, 0.35][r] * glassH;
    ledgeStrip(b, F.f, t, y + h - drop, w, drop, 0.05, 'green', -0.45);
    });
  });
}
const even = (t0: number, t1: number, n: number) => Array.from({length: n + 1}, (_, k) => t0 + (t1 - t0) * k / n);

/** Glass curtain wall: a glass face with mullions and floor lines standing proud. */
function curtain(b: BuildingTools, F: FR, y0: number, y1: number, step: number, floor0: number, c: Col = 'frame') {
  wall(b, F, y0, y1, 'glass');
  const n = Math.max(1, Math.round(F.len / step));
  for (let k = 0; k <= n; k++) { const t = Math.min(F.len - 0.04, Math.max(0.04, F.len * k / n)); band(b, F, t - 0.04, t + 0.04, y0, y1, 0.16, c); }
  for (let y = floor0; y < y1 - 0.5; y += PITCH) if (y > y0 + 0.3) band(b, F, 0, F.len, y - 0.06, y + 0.06, 0.08, c);
  band(b, F, 0, F.len, y1 - 0.2, y1, 0.18, c);
}

/** Upper six storeys of the block, bottom to top, and its ground storey. */
const NORTH_WEST = ['WMSSSSSMMMWWWMMMMM', 'WWWSSSSSSMMWWWMSMM', 'WWMMMSSSSSMMWWMSSM', 'WMMMMMMSSSSMMMMSSS', 'MMMMMMMMMMSSMSSSMW', 'MMMMMMMMMMSSSSSMWW'];
const WEST = ['MMMM', 'MMMM', 'MMSS', 'MSSS', 'WMSM', 'WWMM'];
const blockRow = (k: number) => 7.38 + PITCH * k;

function block(b: BuildingTools) {
  const N: P2 = [-7.95, -19.95], WN: P2 = [-61.15, 19.95], WS: P2 = [-51.2, 33.4], C: P2 = [-43.8, 28.2], Q: P2 = [-36.4, 38.2], E: P2 = [21.5, 16.8], T: P2 = [18.6, 8.9], L1: P2 = [-6.1, -17.6], L0: P2 = [0.6, -22.6];
  capUp(b, [L0, L1, N, WN, WS, C, Q, E, T, [8.8, -8.2], [5.7, -7.8]], BLOCK, 'slate');
  const front = (p: P2, q: P2, rows: string[], ground: string, edges: number[], seed: number) => {
    const F = face(fr(p, q), 0, BLOCK, 'stone');
    storey(b, F, edges, ends(ground), 2.55, 4.1, seed);
    rows.forEach((r, k) => storey(b, F, edges, ends(r), blockRow(k), 2.85, seed + k + 1));
    return F;
  };
  const Fn = fr(N, WN), n = front(N, WN, NORTH_WEST, 'MSMWWWWWWWWWMMMMMM', [0.4, ...even(5, 62.5, 16), Fn.len], 2);
  // the grey stone base with sunk panels, and the side door under the tenth bay
  for (const [t0, t1] of [[0, 34.4], [36.6, n.len]]) band(b, n, t0, t1, 0, 2.45, 0.12, 'concrete');
  band(b, n, 34.4, 36.6, 2.3, 2.45, 0.12, 'concrete');
  for (let t = 1.4; t < n.len - 3; t += 3.594) if (Math.abs(t + 1.2 - 35.5) > 2.4) ledgeStrip(b, n.f, t + 1.2, 0.75, 2.4, 0.95, 0.06, 'copper', 0.12);
  opening(b, n, 35.5, 0.05, 1.9, 2.2, {depth: 0.35, edge: 0.09, cols: 2, frame: 'copper'});
  const w = front(WN, WS, WEST, 'MMMM', [0.2, 4.75, 8.4, 12.05, 16.6], 5);
  band(b, w, 0, w.len, 0, 2.45, 0.12, 'concrete');
  // the narrow return: one stone bay, then the open steel stair behind glass
  const R = fr(WS, C), r = face(sub(R, 0, 4.9), 0, BLOCK, 'stone');
  storey(b, r, [0.15, 4.75], 'M', 2.55, 4.1, 3); for (let k = 0; k < 6; k++) storey(b, r, [0.15, 4.75], 'M', blockRow(k), 2.85, k + 9);
  band(b, r, 0, r.len, 0, 2.45, 0.12, 'concrete');
  for (const G of [sub(R, 4.9, R.len - 4.9), fr(C, Q)]) {
    curtain(b, G, 0, BLOCK, 1.6, 7, 'copper');
    // the galleries of the stair and their rails show through the glass as bright bands
    for (let k = 0; k < 6; k++) band(b, G, 0.05, G.len - 0.05, 7.08 + PITCH * k, 7.4 + PITCH * k, 0.06, 'pink');
  }
  const c = front(Q, E, ['MMWMMSSMMWMMSSMM', 'MMMSSMMWMMMSSMMW', 'WMSSMMMSSMMMWMSS', 'MMSSSMMMMSSSMMMM', 'MWMMSSSMMMMSSMMW', 'MMMMMSSSMMMMMSSW'], 'WWWMMWWWWMMWWWMM', even(0.15, fr(Q, E).len - 0.15, 16), 7);
  band(b, c, 0, c.len, 0, 2.45, 0.12, 'concrete');
  front(E, T, ['MM', 'MS', 'SS', 'SM', 'MM', 'WM'], 'MM', even(0.15, fr(E, T).len - 0.15, 2), 4);
  // the glass stair hall between block and tower
  curtain(b, fr(L0, L1), 0, 28.9, 1.4, 6.8); curtain(b, fr(L1, N), 0, 28.9, 1.4, 6.8);
  // the set-back roof storey
  const P: P2[] = [[-6.1, -12.1], [-43.9, 15.6], [-46.9, 19.1], [-34.3, 36.6], [18.6, 17], [16.1, 11.6], [10, 10.8]];
  prism(b, P, BLOCK - 0.3, 32.6, 'copper', 'slate');
}

/** Tower patterns, twelve storeys from the bottom; row 7 is the glazed band all round. */
const T_NORTH = ['WMWW', 'WMWW', 'WMMW', 'WWMM', 'WWWM', 'WDMM', 'MMSM', '', 'SMMM', 'SMMM', 'SSMW', 'SSMW'];
const T_WEST = ['WW', 'WW', 'WW', 'WW', 'SW', 'SM', 'MM', '', 'SM', 'SM', 'MS', 'MM'];
const T_EAST = ['MMMMMMWWWWWW', 'MSMMMMMWWWWW', 'MSSMMMMMWWWW', 'MMSSSSMMMWWW', 'MMMMSSSSMMWW', 'WWDHMMSSSDMM', 'WWWWMMSSSSSM', '',
  'MMMMMSSSSSSM', 'WWWMMMSSSSSM', 'WWWWWMMMMMSS', 'WWWWWWMMMMSS'];
const towerRow = (k: number) => 9.2 + PITCH * k;

function tower(b: BuildingTools) {
  const SE: P2 = [29.5, 1.3], NE: P2 = [15.8, -36.3], NW: P2 = [0.5, -31], WJ: P2 = [2.8, -24.2], L0: P2 = [0.6, -22.6];
  const E = fr(SE, NE), N = fr(NE, NW), Wf = fr(NW, WJ), band7 = towerRow(7) - 0.35, top7 = band7 + 3.3;
  capUp(b, [SE, NE, NW, WJ, L0, [5.7, -7.8], [8.8, -8.2], [15.4, 9.8], [18.6, 8.9], [24.3, 6.8], [23.1, 3.6]], TOWER, 'slate');
  const front = (F: FR, rows: string[], edges: number[], y0: number, seed: number) => {
    const lo = face(F, y0, band7, 'stone'), hi = face(F, top7, TOWER, 'stone');
    rows.forEach((r, k) => { if (r) storey(b, k < 7 ? lo : hi, edges, ends(r), towerRow(k), 2.85, seed + k); });
    // the glazed storey, set back between the two stone volumes
    const g = sub(F, 0, F.len, -0.5);
    wall(b, g, band7, top7, 'glass');
    const n = Math.round(F.len / 1.2);
    for (let k = 0; k <= n; k++) { const t = Math.min(F.len - 0.03, Math.max(0.03, F.len * k / n)); band(b, g, t - 0.03, t + 0.03, band7, top7, 0.12, 'frame'); }
    band(b, g, 0, F.len, band7 + 0.9, band7 + 0.98, 0.08, 'frame');
    addPolys(b, F.f, [{pts: [[0, band7, 0], [F.len, band7, 0], [F.len, band7, -0.5], [0, band7, -0.5]]}, {pts: [[0, top7, -0.5], [F.len, top7, -0.5], [F.len, top7, 0], [0, top7, 0]]}], 'stone');
    return lo;
  };
  front(E, T_EAST, [0.2, ...even(4, 35.35, 10), E.len - 0.2], SOFFIT - 0.4, 1);
  front(N, T_NORTH, [0.15, 4.3, 7.95, 11.6, N.len - 0.15], SOFFIT - 0.4, 6);
  front(Wf, T_WEST, [0.15, 3.65, Wf.len - 0.15], SOFFIT - 0.4, 3);

  // the open portico at the north corner: a glazed foyer set back 5.5 m behind the piers
  const lowY = SOFFIT - 0.4, inE = E.len - 29.3, dN = 5.5, dE = 5.5;
  const e0 = at(E, E.len - inE), i0 = at(E, E.len - inE, -dE), i1 = at(E, E.len - dN, -dE), w0 = at(Wf, dN);
  capDown(b, [e0, NE, NW, w0, i1, i0], lowY, 'pink');
  for (const [p, q] of [[e0, i0], [i0, i1], [i1, w0]] as [P2, P2][]) {
    const F = face(fr(p, q), 0, lowY, 'copper'), n = Math.max(1, Math.round(F.len / 2.6)), w = F.len / n;
    for (let k = 0; k < n; k++) {
      opening(b, F, w * (k + 0.5), 0.15, w - 0.5, 3.9, {depth: 0.15, edge: 0.09, cols: 2, bars: [2.5]});
      opening(b, F, w * (k + 0.5), 5.1, w - 0.5, 2.7, {depth: 0.15, edge: 0.08, cols: 2});
    }
    band(b, F, 0.02, F.len - 0.02, 4.3, 4.95, 0.2, 'stone');
  }
  // stone piers down to the pavement
  for (const t of [0.7, 7.95, N.len - 0.7]) slab(b, N.f, t, 0, 1.3, lowY, 1.3, 'stone', -1.32);
  wall(b, sub(Wf, dN, Wf.len - dN), 0, lowY, 'stone');
  // the entrance side: three wide glazed bays between stone piers, a thin white canopy, and steps up to the doors
  const G = face(sub(E, 0, E.len - inE), 0, lowY, 'stone');
  [[1.25, 9.2], [10.6, 18.5], [20.3, 27.9]].forEach(([t0, t1], i) => {
    const t = (t0 + t1) / 2, w = t1 - t0;
    opening(b, G, t, 6.45, w, 1.7, {depth: 0.8, edge: 0.09, cols: 6});
    opening(b, G, t, 0.05, w, 5.85, {depth: 1.5, edge: 0, cols: 6, bars: [4.3], bar: 0.07});
    for (let k = 0; k < 4; k++) slab(b, G.f, t, 0.05, w - 0.04, 0.4 * (k + 1), 0.33, 'concrete', -0.35 * (k + 1));
    // doors: a darker pair framed in the middle light
    if (i !== 1) ledgeStrip(b, G.f, t, 4.05, 2.7, 0.12, 0.14, 'frame', -1.5);
    for (const d of [-1.35, 0, 1.35]) ledgeStrip(b, G.f, t + d, 1.65, 0.1, 2.4, 0.14, 'frame', -1.5);
  });
  slab(b, G.f, 14.6, 6, 27, 0.22, 1.3, 'pink');

  // the glass hall that rises over the block to the tower top, with the school's name
  const g0 = L0, g1: P2 = [5.7, -7.8], g2: P2 = [8.8, -8.2], g3: P2 = [15.4, 9.8], base = BLOCK - 0.5, HALL = 55.5;
  curtain(b, fr(WJ, g0), 0, HALL, 1.4, 6.8);
  const H = fr(g0, g1);
  curtain(b, H, base, HALL, 1.5, 32);
  curtain(b, fr(g1, g2), base, HALL, 1.5, 32);
  const h3: P2 = [3.9, -21.6];
  capUp(b, [WJ, g0, g1, g2, h3], HALL, 'slate');
  wall(b, fr(g2, h3), TOWER, HALL, 'copper'); wall(b, fr(h3, WJ), TOWER, HALL, 'copper');
  const sign = new Front(b, g0, g1);
  strokeLetters(sign, 'HOGESCHOOL', 10, 53.8, 0.2, 0.75, 'pink', 7.5);
  strokeLetters(sign, 'VAN AMSTERDAM', 10, 52.6, 0.2, 0.75, 'pink', 7.5);

  // the back of the tower over the block, and the grey metal stair shaft at the south corner
  const B1 = face(fr(g2, g3), base, TOWER, 'stone');
  for (let k = 6; k < 12; k++) storey(b, B1, even(0.15, B1.len - 0.15, 5), ['MSMMS', 'SSMMS', 'MMSSM', 'MSSMM', 'SMMSS', 'MMSMM'][k - 6], towerRow(k), 2.85, k);
  const B2 = face(fr(g3, [18.6, 8.9]), base, TOWER, 'stone');
  for (let k = 6; k < 12; k++) storey(b, B2, [0.1, B2.len - 0.1], 'M', towerRow(k), 2.85, k + 3);
  for (const [p, q] of [[[18.6, 8.9], [24.3, 6.8]], [[24.3, 6.8], [23.1, 3.6]], [[23.1, 3.6], SE]] as [P2, P2][]) {
    const F = face(fr(p, q), 0, TOWER, 'copper');
    for (let y = 5.6; y < TOWER - 1; y += PITCH) band(b, F, 0.02, F.len - 0.02, y - 0.04, y + 0.04, 0.06, 'frame');
    if (F.len > 5) for (let k = 0; k < 13; k++) opening(b, F, F.len / 2, 6.6 + PITCH * k, 0.8, 1.9, {depth: 0.2, edge: 0.06});
  }
  // roof plant behind the parapet
  prism(b, [[12, -26], [9, -24.9], [17, -3], [20, -4.1]], TOWER, TOWER + 1.1, 'copper', 'slate');
}

export function buildHvaRhijnspoorplein2(_w: number, _d: number, b: BuildingTools) {
  resetFaces();
  block(b);
  tower(b);
  flushFaces(b);
}
