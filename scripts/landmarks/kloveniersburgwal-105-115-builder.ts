import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type P2, type Win} from './hand-block-kit';
import {faceWindow, front, line, windowKinds} from './canal-monument-row-kit';
import type {V2} from './canal-gables';
import {archBand, at, doorLeaf, fan, ironRail, quayRow, stoop, surround, type RowSource} from './quay-row-kit';
import {chimney, hipBoxes, lump, raiseBoxes, type HipBox} from './hip-block-kit';
import source from './kloveniersburgwal-105-115-footprints.json';

/**
 * Kloveniersburgwal 105-115: 40 m of the east quay, six houses. Every front is measured on photos from a boat on the canal
 * (TMX7316010203-001975_pano_0000_001265 to 001267, 22 m off, no parked bikes higher than a door sill), roofs on the national height scan
 * (AHN dsm_05m). From the left:
 *  - 105: red-brown brick with white blocks beside the windows and set like rays over them, a half-round window under an arched cornice;
 *  - 107: white plaster, large white sashes, a deep cornice on brackets, a balcony over the red door;
 *  - 109: brown brick, dark red sashes of small panes, two red doors on a high stoop;
 *  - 111: tall dark sashes over a grey stone foot; 113: painted dark grey, white sashes, a bell-shaped dormer;
 *  - 115: three rows of narrow windows over a garage door.
 * The lettering on the frieze of 107 cannot be read and is left out. Rear walls and wings are inferred.
 */
const C = {h105: 'brick', h107: 'sandstone', h109: 'bronze', h111: 'greyBrick', h113: 'pink', white: 'stone', cream: 'ochre', hard: 'concrete', foot: 'blue', red: 'red', leaf: 'green', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron', gold: 'gold'} as const satisfies Record<string, Col>;
const W = windowKinds(C.frame, C.dark), D = windowKinds(C.dark, C.dark), R = windowKinds(C.red, C.dark);
/** the houses' party walls along the front */
const X = [0, 8.07, 16.77, 22.93, 28.86, 34.48, 39.65];

type Slab = (s: number, y: number, w: number, h: number, d: number, c: Col, out?: number) => void;
const slabs = (t: BuildingTools, F: FR): Slab => (s, y, w, h, d, c, out = 0) => slab(t, F.f, s, y, w, h, d, c, out);
const arc = (c: number, y: number, rx: number, ry: number, n = 12): V2[] => Array.from({length: n + 1}, (_, k): V2 => [c + rx * Math.cos(k * Math.PI / n), y + ry * Math.sin(k * Math.PI / n)]);
/** A cornice of three steps between `y0` and `y1`, `proj` m out at the top. */
const crown = (t: BuildingTools, F: FR, t0: number, t1: number, y0: number, y1: number, proj: number, c: Col) => { const h = (y1 - y0) / 3; for (const k of [0, 1, 2]) longBand(t, F, t0, t1, y0 + k * h, y0 + (k + 1) * h, proj * [0.35, 0.65, 1][k], c); };
/** A row of small blocks under a cornice. */
const teeth = (s: Slab, t0: number, t1: number, y: number, pitch: number, h: number, d: number, c: Col) => { const n = Math.round((t1 - t0) / pitch), p = (t1 - t0) / n; for (let k = 0; k < n; k++) s(t0 + p * (k + 0.5), y, p * 0.5, h, d, c); };
/** A scrolled bracket under a cornice. */
const bracket = (t: BuildingTools, F: FR, c: number, y0: number, y1: number, w: number, d: number, col: Col) => { const s = slabs(t, F); s(c, y0 + 0.14, w * 0.8, y1 - y0 - 0.14, d * 0.6, col); s(c, y1 - 0.34, w, 0.34, d, col); lump(t, F, c, y0 + 0.16, w * 0.45, 0.16, d * 0.8, col); };

export function buildKloveniersburgwal105115(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, ends: [P2, P2] = [[0.692, -14.266], [-19.258, 19.994]];
  const {P} = quayRow({...raw, nativeRings: []}, ...ends), L = (i: number) => line(P(X[i], 0), P(X[i + 1], 0));
  const grid = (cols: number[], w: number, ys: V2[], o: (y: V2) => Win['o']): Win[] => cols.flatMap(c => ys.map(y => at(c, w, y, o(y))));

  // ---- 105: white blocks and rays
  const c5 = [2.17, 4.42, 6.69], up5: V2[] = [[5.55, 7.95], [8.92, 10.44]], lo5: V2 = [1.4, 4.24], d5: Win = at(6.68, 1.02, [0.67, 2.95], D.DOOR());
  const f5 = front('k105', L(0), [[99, C.h105]], [...grid(c5, 1.36, up5, y => D.SASH(2, y[1] - y[0] > 2 ? 3 : 2)), ...grid(c5.slice(0, 2), 1.36, [lo5], () => D.SASH(2, 4)), d5, at(6.68, 1.02, [3.12, 4.42], D.SASH(2, 3)), at(1.5, 1.0, [0.12, 0.6], D.SASH(2, 1))], (t, F) => {
    const s = slabs(t, F), len = F.len, blocks = (c: number, w: number, y0: number, y1: number) => { const n = Math.round((y1 - y0) / 0.39); for (let k = 0; k < n; k++) s(c, y0 + (k + 0.32) * (y1 - y0) / n, w, 0.14, 0.05, C.white); };
    for (const c of c5) { for (const y of up5) surround(t, F, c, 1.36, y, C.white); if (c !== c5[2]) surround(t, F, c, 1.36, lo5, C.white); }
    for (const [x0, x1] of [[0, 1.38], [2.96, 3.63], [5.21, 5.9], [7.48, len]] as V2[]) { for (const y of [5.44, 8.86]) s((x0 + x1) / 2, y, x1 - x0, 0.13, 0.05, C.white); }
    for (const c of [0.17, 3.3, 5.56, len - 0.17]) { const w = c === 0.17 || c > 7 ? 0.32 : 0.3; blocks(c, w, 5.6, 8.84); blocks(c, w, 9.02, 10.7); }
    blocks(0.17, 0.32, 0.1, 5.4); blocks(1.19, 0.3, 1.5, 4.7); blocks(3.26, 0.68, 1.5, 4.7); blocks(5.42, 0.42, 1.5, 4.7); blocks(len - 0.2, 0.34, 1.5, 5.4);
    // the rays of white stone in the brick arches over the windows
    const rays = (c: number, y: number, rx: number, ry: number, as: number[]) => { for (const a of as) { const q = a * Math.PI / 180, x = c + rx * Math.sin(q), z = y + ry * Math.cos(q), n = Math.atan2(Math.sin(q) / rx, Math.cos(q) / ry) * 0.9, u: V2 = [Math.sin(n), Math.cos(n)], v: V2 = [u[1], -u[0]]; poly(t, F.f, x, z, ([[-0.07, -0.12], [0.07, -0.12], [0.1, 0.13], [-0.1, 0.13]] as V2[]).map(([i, j]): V2 => [i * v[0] + j * u[0], i * v[1] + j * u[1]]), 0.05, C.white); } };
    for (const c of c5) { fan(t, F, c, 8.1, 1.3, C.h105, 0.1); rays(c, 8.2, 0.8, 0.44, [-68, -34, 0, 34, 68]); rays(c, 10.71, 0.76, 0.01, [-90, 0, 90].map(v => v * 0.98)); }
    for (const c of c5) rays(c, 4.86, 0.82, 0.44, c === c5[2] ? [-66, -34, 0, 34, 66] : [-68, -34, 0, 34, 68]);
    // the door case on its stoop
    for (const g of [-1, 1]) s(6.68 + g * 0.68, 0.67, 0.3, 3.86, 0.14, C.white); s(6.68, 4.42, 1.66, 0.16, 0.14, C.white); s(6.68, 4.58, 1.86, 0.12, 0.3, C.white); s(6.68, 2.95, 1.3, 0.17, 0.12, C.white); doorLeaf(t, F, d5, C.red);
    s(6.4, 0, 2.3, 0.67, 1.0, C.hard); s(5.1, 0, 0.3, 0.44, 1.0, C.hard); s(4.8, 0, 0.3, 0.22, 1.0, C.hard); ironRail(t, F, 6.4, 2.3, 0.72, 0.9, C.iron, 0.92); s(2.35, 0.95, 3.6, 0.05, 0.05, C.iron, 0.85); s(2.35, 0.15, 3.6, 0.04, 0.05, C.iron, 0.85); for (let k = 0; k <= 18; k++) s(0.55 + k * 0.2, 0, 0.035, 1.02, 0.035, C.iron, 0.86);
    // the cornice, raised in an arch over the half-round window
    const m = 4.2, r = 1.15; longBand(t, F, 0, len, 10.86, 11.0, 0.14, C.white); for (const [x0, x1] of [[0, m - 0.62], [m + 0.62, len]] as V2[]) s((x0 + x1) / 2, 11.0, x1 - x0, 0.95, 0.09, C.white); s(m, 11.0, 1.24, 0.24, 0.12, C.white);
    for (const [x0, x1] of [[0, m - r], [m + r, len]] as V2[]) { teeth(s, x0 + 0.05, x1 - 0.05, 11.78, 0.62, 0.16, 0.2, C.white); crown(t, F, x0, x1, 11.94, 12.26, 0.42, C.white); }
    poly(t, F.f, 0, 0, [[m - r, 11.24], [m - 0.62, 11.24], ...arc(m, 11.24, 0.62, 0.98).reverse(), [m + r, 11.24], ...arc(m, 11.95, r, 1.0)], 0.42, C.white, -0.3);
    poly(t, F.f, 0, 0, arc(m, 11.24, 0.62, 0.98), 0.04, C.dark, 0.015); for (const g of [-1, 0, 1]) s(m + g * 0.3, 11.24, g ? 0.04 : 0.09, g ? 0.82 : 0.96, 0.04, C.frame, 0.045); archBand(t, F, m, 11.93, 2 * r - 0.06, 0.95, C.white, 0.18, 0.34, 0.1); s(m, 12.98, 0.36, 0.26, 0.5, C.white);
    chimney(t, F, 1.7, 2.6, [12.3, 13.6], 0.6, 0.6, {brick: C.h105, cap: C.hard});
  });

  // ---- 107: white plaster
  const c7 = [1.24, 3.2, 5.11, 7.28], r7: V2[] = [[5.4, 7.78], [8.72, 10.36]], g7: V2 = [1.16, 4.34], d7: Win = at(7.27, 1.1, [0.15, 2.66], D.DOOR());
  const f7 = front('k107', L(1), [[99, C.h107]], [...grid(c7, 1.28, r7, y => W.SASH(2, y[1] - y[0] > 2 ? 3 : 2)), ...grid(c7.slice(0, 3), 1.28, [g7], () => W.SASH(2, 4)), d7, at(7.27, 1.1, [2.9, 4.3], D.SASH(1, 1)), ...c7.slice(0, 3).map(c => at(c, 1.0, [0.12, 0.64], D.SASH(2, 1)))], (t, F) => {
    const s = slabs(t, F), len = F.len;
    for (const c of c7) for (const [y0, y1] of [...r7, ...(c === c7[3] ? [] : [g7])]) { surround(t, F, c, 1.28, [y0, y1], C.white); s(c, y1 + 0.1, 1.62, 0.08, 0.18, C.white); }
    s(3.1, 0.8, 6.2, 0.1, 0.06, C.white);
    // door case, brackets and balcony
    for (const g of [-1, 1]) { s(7.27 + g * 0.8, 0.1, 0.32, 0.5, 0.16, C.white); s(7.27 + g * 0.8, 0.6, 0.26, 3.3, 0.12, C.white); for (const q of [-0.07, 0.07]) s(7.27 + g * 0.8 + q, 0.7, 0.05, 3.05, 0.03, C.white, 0.12); bracket(t, F, 7.27 + g * 0.8, 3.86, 4.42, 0.24, 0.6, C.white); }
    s(7.27, 2.66, 1.3, 0.24, 0.1, C.white); s(7.27, 4.42, 2.36, 0.16, 0.7, C.white); doorLeaf(t, F, d7, C.red); ironRail(t, F, 7.27, 2.3, 4.6, 0.42, C.iron, 0.62); for (const g of [-1, 1]) s(7.27 + g * 1.13, 4.58, 0.05, 0.49, 0.62, C.iron);
    lump(t, F, 7.27, 3.6, 0.13, 0.5, 0.04, C.gold, -0.1); lump(t, F, 7.27, 3.62, 0.3, 0.12, 0.04, C.gold, -0.1); s(7.27, 0, 1.5, 0.15, 0.5, C.hard);
    for (const c of [6.15, 8.45]) { s(c, 0, 0.34, 0.5, 0.34, C.hard, 0.5); s(c, 0.5, 0.24, 0.12, 0.24, C.hard, 0.55); }
    s(6.05, 2.86, 0.3, 0.42, 0.3, C.iron, 0.18); s(6.05, 3.28, 0.18, 0.12, 0.18, C.iron, 0.24); s(6.05, 2.78, 0.06, 0.08, 0.26, C.iron);
    // the cornice on three brackets; oval wall anchors under it
    longBand(t, F, 0, len, 10.9, 11.06, 0.16, C.white); longBand(t, F, 0, len, 11.06, 11.86, 0.08, C.white); teeth(s, 0.05, len - 0.05, 11.86, 0.17, 0.12, 0.16, C.white); longBand(t, F, 0, len, 11.98, 12.08, 0.2, C.white); crown(t, F, 0, len, 12.08, 12.46, 0.5, C.white);
    for (const c of [0.2, 4.03, 8.4]) bracket(t, F, c, 11.0, 12.08, 0.3, 0.36, C.white); for (const c of [0.27, 2.21, 4.12, 6.2, 8.42]) lump(t, F, c, 10.74, 0.1, 0.19, 0.07, C.iron);
    s(7.1, 11.3, 0.34, 0.2, 0.7, C.white); s(7.1, 11.5, 0.42, 0.06, 0.8, C.hard);
  });

  // ---- 109: red sashes of small panes, two doors on a stoop
  const c9 = [1.15, 3.07, 4.96], y9: V2[] = [[5.3, 7.55], [8.4, 10.03], [10.93, 12.24]], g9: V2 = [2.02, 4.34], dd9 = [4.5, 5.4].map(c => at(c, 0.82, [1.42, 3.46], D.DOOR()));
  const f9 = front('k109', L(2), [[1.72, C.hard], [99, C.h109]], [...grid(c9, 1.18, y9, y => R.SASH(4, y[1] - y[0] > 2 ? 4 : y[1] - y[0] > 1.5 ? 3 : 2)), ...grid(c9.slice(0, 2), 1.18, [g9], () => R.SASH(1, 2)), ...dd9, ...[4.5, 5.4].map(c => at(c, 0.82, [3.6, 4.36], D.SASH(1, 1))), at(1.15, 1.2, [0.55, 1.26], R.SASH(2, 1))], (t, F) => {
    const s = slabs(t, F), len = F.len; for (const c of c9) for (const y of [...y9, ...(c === c9[2] ? [] : [g9])]) { surround(t, F, c, 1.18, y, C.cream); if (y !== y9[2]) fan(t, F, c, y[1] + 0.14, 1.24, C.h109, 0.24); }
    for (const [c, w] of [[4.0, 0.12], [4.95, 0.1], [5.9, 0.12]] as V2[]) s(c, 1.42, w, 3.06, 0.09, C.cream); s(4.95, 4.36, 2.02, 0.12, 0.1, C.cream); s(4.95, 3.46, 1.9, 0.14, 0.08, C.cream); for (const d of dd9) doorLeaf(t, F, d, C.red);
    longBand(t, F, 0, 3.9, 1.72, 1.92, 0.1, C.hard); stoop(t, F, 4.95, 1.42, 2.1, -1, {stone: C.hard, rail: C.red}, 1.1);
    // the cream attic, its cornice swung over a small window; it stands higher than the roof behind it
    const m = len / 2; for (const [x0, x1] of [[0.012, m - 0.42], [m + 0.42, len - 0.012]] as V2[]) { s((x0 + x1) / 2, 12.42, x1 - x0, 1.9, 0.46, C.cream, -0.4); s((x0 + x1) / 2, 13.2, x1 - x0 - 0.7, 0.8, 0.04, C.cream, 0.06); }
    s(m, 12.42, 0.84, 0.84, 0.46, C.cream, -0.4); s(m, 13.26, 0.84, 0.8, 0.06, C.dark, -0.12); for (const q of [-0.13, 0.13]) s(m + q, 13.26, 0.035, 0.8, 0.04, C.red, -0.07); s(m, 13.62, 0.8, 0.05, 0.05, C.red, -0.08); for (const g of [-1, 1]) s(m + g * 0.4, 13.26, 0.08, 0.8, 0.1, C.white, -0.08); s(m, 14.06, 0.88, 0.26, 0.46, C.cream, -0.4);
    longBand(t, F, 0, len, 12.86, 13.0, 0.18, C.cream); for (const [x0, x1] of [[0, m - 0.95], [m + 0.95, len]] as V2[]) { for (const c of x0 ? [x0 + 0.3, x1 - 0.95, x1 - 0.2] : [0.2, 0.95, x1 - 0.3]) s(c, 14.14, 0.2, 0.2, 0.34, C.cream); crown(t, F, x0, x1, 14.32, 14.66, 0.46, C.cream); }
    poly(t, F.f, m, 14.3, [[-1.05, 0], [1.05, 0], ...arc(0, 0.26, 0.86, 0.5)], 0.46, C.cream, -0.4); archBand(t, F, m, 14.52, 1.64, 0.5, C.cream, 0.2, 0.5); s(m, 14.4, 0.3, 0.44, 0.6, C.cream);
  });

  // ---- 111: tall dark sashes over a stone foot
  const c1 = [1.18, 3.0, 4.85], y1: V2[] = [[3.2, 6.3], [7.4, 9.98], [11.02, 12.8]];
  const f1 = front('k111', L(3), [[2.74, C.hard], [99, C.h111]], [...grid(c1, 1.12, y1, () => D.SASH(1, 2)), at(1.2, 1.7, [0.9, 2.28], D.SASH(2, 1)), at(3.45, 1.36, [0.16, 2.28], D.DOOR()), at(5.05, 1.0, [0.16, 2.28], D.DOOR()), at(3.0, 0.68, [13.6, 14.4], D.SASH(2, 2))], (t, F) => {
    const s = slabs(t, F), len = F.len; for (const c of c1) for (const y of y1) { surround(t, F, c, 1.12, y, C.cream); fan(t, F, c, y[1] + 0.14, 1.2, C.h111, 0.24); }
    for (const c of c1) { const y = 12.62; for (let k = 0; k < 7; k++) s(c - 0.54 + k * 0.18, y, 0.18, 0.26, 0.2, k % 2 ? C.frame : C.leaf, 0.06); s(c, y + 0.26, 1.3, 0.1, 0.24, C.frame, 0.04); }
    longBand(t, F, 0, len, 2.74, 3.02, 0.14, C.hard); for (const [c, w] of [[1.2, 1.7], [3.45, 1.36], [5.05, 1.0]] as V2[]) { archBand(t, F, c, 2.3, w + 0.2, 0.12, C.hard, 0.16, 0.08); for (const g of [-1, 1]) s(c + g * (w / 2 + 0.05), c < 2 ? 0.9 : 0.1, 0.1, c < 2 ? 1.4 : 2.18, 0.06, C.cream); }
    // iron grilles on the cellar doors
    for (const [c, w] of [[3.45, 1.2], [5.05, 0.84]] as V2[]) { for (let k = 0; k <= 6; k++) s(c - w / 2 + k * w / 6, 0.3, 0.035, 1.85, 0.03, C.iron, -0.12); for (const y of [0.3, 1.1, 2.12]) s(c, y, w, 0.06, 0.03, C.iron, -0.11); }
    // frieze, dentils and cornice
    longBand(t, F, 0, len, 13.42, 13.54, 0.12, C.cream); for (const [x0, x1] of [[0, 2.6], [3.4, len]] as V2[]) s((x0 + x1) / 2, 13.54, x1 - x0, 0.96, 0.07, C.cream); surround(t, F, 3.0, 0.68, [13.66, 14.38], C.cream); longBand(t, F, 0, len, 14.5, 14.66, 0.1, C.cream); teeth(s, 0.05, len - 0.05, 14.66, 0.24, 0.14, 0.22, C.cream); crown(t, F, 0, len, 14.8, 15.16, 0.5, C.cream);
    // dormer under a pediment
    s(2.95, 15.1, 1.24, 1.98, 1.7, C.cream, -2.1); poly(t, F.f, 2.95, 17.08, [[-0.76, 0], [0.76, 0], [0, 0.4]], 1.9, C.cream, -2.2); s(2.95, 15.36, 0.9, 1.6, 0.07, C.dark, -0.42); s(2.95, 15.36, 0.06, 1.6, 0.08, C.frame, -0.38); for (const g of [-1, 1]) s(2.95 + g * 0.47, 15.3, 0.09, 1.72, 0.08, C.white, -0.4);
    chimney(t, F, 5.6, 2.2, [16.4, 18.5], 0.5, 0.7, {brick: C.h111, cap: C.hard});
  });

  // ---- 113: dark grey paint, white sashes
  const c3 = [1.09, 2.78, 4.46], y3: V2[] = [[6.9, 9.7], [10.7, 12.76]], g3: V2 = [2.18, 5.4], d3: Win = at(4.44, 1.34, [1.42, 3.88], D.DOOR());
  const f3 = front('k113', L(4), [[2.1, C.foot], [99, C.h113]], [...grid(c3, 1.12, y3, y => W.SASH(2, y[1] - y[0] > 2.3 ? 4 : 4)), ...grid(c3.slice(0, 2), 1.12, [g3], () => W.SASH(2, 5)), d3, at(4.44, 1.34, [4.24, 5.4], W.SASH(2, 1)), ...c3.slice(0, 2).map(c => at(c, 1.24, [0.08, 1.2], D.DOOR())), at(2.86, 1.0, [13.34, 14.3], W.SASH(2, 2))], (t, F) => {
    const s = slabs(t, F), len = F.len; for (const c of c3) { for (const y of y3) { surround(t, F, c, 1.12, y, C.white); fan(t, F, c, y[1] + 0.14, 1.2, C.h113, 0.22); } ironRail(t, F, c, 1.3, 6.98, 0.86, C.iron, 0.14); s(c, 7.42, 1.3, 0.04, 0.05, C.iron, 0.14); } for (const c of c3.slice(0, 2)) { surround(t, F, c, 1.12, g3, C.white); s(c, 0.1, 1.1, 1.06, 0.04, C.leaf, -0.16); }
    crown(t, F, 0, len, 5.62, 6.04, 0.34, C.white); s(len / 2, 5.52, len, 0.1, 0.08, C.white); longBand(t, F, 0, 3.6, 1.98, 2.12, 0.08, C.foot);
    for (const g of [-1, 1]) s(4.44 + g * 0.74, 1.42, 0.14, 4.1, 0.09, C.white); s(4.44, 3.88, 1.36, 0.36, 0.1, C.white); doorLeaf(t, F, d3, C.leaf); for (const g of [-1, 1]) lump(t, F, 4.44 + g * 0.3, 3.36, 0.19, 0.22, 0.05, C.leaf, -0.13);
    stoop(t, F, 4.44, 1.42, 1.5, -1, {stone: C.foot, rail: C.iron}, 1.1);
    // white frieze between two brackets, dentils and cornice
    longBand(t, F, 0, 2.2, 13.44, 13.56, 0.12, C.white); longBand(t, F, 3.52, len, 13.44, 13.56, 0.12, C.white); for (const [x0, x1] of [[0, 2.3], [3.42, len]] as V2[]) s((x0 + x1) / 2, 13.56, x1 - x0, 0.94, 0.07, C.white); s(2.86, 14.34, 1.3, 0.16, 0.07, C.white); surround(t, F, 2.86, 1.0, [13.4, 14.24], C.white); ironRail(t, F, 2.86, 1.2, 13.4, 0.5, C.iron, 0.1);
    longBand(t, F, 0, len, 14.5, 14.66, 0.1, C.white); teeth(s, 0.05, len - 0.05, 14.66, 0.24, 0.14, 0.22, C.white); crown(t, F, 0, len, 14.8, 15.16, 0.5, C.white); for (const c of [0.24, len - 0.24]) bracket(t, F, c, 13.2, 14.7, 0.34, 0.3, C.white);
    // the bell-shaped dormer
    const m = 2.72, side = (g: number): V2[] => ([[1.12, 0], [1.14, 0.2], [0.98, 0.36], [0.84, 0.7], [0.8, 1.1], [0.8, 1.98]] as V2[]).map(([x, y]): V2 => [m + g * x, 15.16 + y]);
    poly(t, F.f, 0, 0, [...side(1), ...side(-1).reverse()], 0.3, C.white, -0.68); s(m, 15.2, 1.5, 1.9, 1.6, C.white, -2.2); poly(t, F.f, m, 17.12, [[-0.98, 0], [0.98, 0], [0.98, 0.12], [0, 0.56], [-0.98, 0.12]], 1.9, C.white, -2.2);
    for (const g of [-1, 1]) faceWindow(t, F, m + g * 0.27, 15.78, 0.4, 1.04, -0.38, {frame: C.frame, dark: C.dark}); s(m, 17.3, 0.14, 0.2, 1.3, C.white, -0.5);
    chimney(t, F, 0.35, 1.7, [15.2, 17.0], 0.5, 0.6, {brick: C.h111, cap: C.hard});
  });

  // ---- 115: narrow windows over a garage door
  const c4 = [0.96, 2.5, 4.05], y4: V2[] = [[4.18, 6.1], [7.25, 9.14], [10.27, 12.18]], a4 = [1.75, 3.32], d4: Win = at(1.0, 0.86, [0.1, 2.24], D.DOOR());
  const f4 = front('k115', L(5), [[0.3, C.hard], [99, C.h109]], [...grid(c4, 1.02, y4, () => D.SASH(2, 2)), ...grid(a4, 1.0, [[13.3, 14.45]], () => D.SASH(2, 1)), d4, at(1.0, 0.86, [2.36, 3.04], D.SASH(1, 1)), at(3.02, 2.6, [0.1, 3.04], {...D.SHOP(4, []), back: C.dark})], (t, F) => {
    const s = slabs(t, F), len = F.len; for (const c of c4) for (const y of y4) surround(t, F, c, 1.02, y, C.cream); for (const c of a4) surround(t, F, c, 1.0, [13.3, 14.45], C.cream);
    for (const c of [0.5, 1.56, 4.4]) s(c, 0.1, 0.13, 2.98, 0.08, C.cream); s(2.45, 3.06, 4.0, 0.12, 0.08, C.cream); s(len / 2, 3.18, len, 0.16, 0.12, C.cream); s(len / 2, 3.34, len, 0.12, 0.22, C.cream); doorLeaf(t, F, d4, C.leaf); s(3.02, 0.14, 2.4, 2.84, 0.03, C.leaf, -0.196);
    longBand(t, F, 0, len, 14.78, 14.92, 0.12, C.white); longBand(t, F, 0, len, 14.92, 15.36, 0.07, C.white); crown(t, F, 0, len, 15.36, 15.7, 0.48, C.white); s(2.78, 15.5, 0.24, 0.3, 1.0, C.white); s(2.78, 15.8, 0.36, 0.08, 1.1, C.hard);
    chimney(t, F, 4.5, 1.6, [15.4, 17.0], 0.5, 0.5, {brick: C.h109, cap: C.hard});
  });

  // ---- bodies and roofs; the party walls lean back towards the left, each group with its own slant
  const flat = (y: number): HipBox['levels'] => [{y, in: [0, 0, 0, 0]}], nave = (y: number, ridge: number, w: number, hip = 0): HipBox['levels'] => [{y, in: [0, 0, 0, 0]}, {y: ridge, in: [hip, w / 2, 0, w / 2]}], across = (y: number, ridge: number, run: number): HipBox['levels'] => [{y, in: [0, 0, 0, 0]}, {y: ridge, in: [run, 0, run, 0]}];
  type Body = {lean: number; wall: Col; box: HipBox};
  const bodies: Body[] = [
    {lean: 0.02, wall: C.h105, box: {s: [X[0], X[1]], d: [0, -6], levels: across(11.7, 13.2, 3)}}, {lean: 0.02, wall: C.h105, box: {s: [0.03, 4.4], d: [-6.03, -16], levels: nave(10.2, 12.3, 4.37)}}, {lean: 0.02, wall: C.h105, box: {s: [4.43, 8.0], d: [-6.03, -10.2], levels: flat(8.4)}},
    {lean: 0.05, wall: C.h107, box: {s: [X[1], X[2]], d: [0, -7.4], levels: across(11.8, 13.3, 3.7)}}, {lean: 0.05, wall: C.h109, box: {s: [X[1] + 0.2, X[2] - 0.05], d: [-7.43, -13.2], levels: flat(9.8)}},
    {lean: 0.08, wall: C.h109, box: {s: [X[2], X[3]], d: [0, -7.2], levels: nave(12.4, 15.1, 6.16, 1.3)}}, {lean: 0.08, wall: C.h109, box: {s: [X[2] + 0.03, X[3] - 0.03], d: [-7.23, -16], levels: flat(9.8)}},
    {lean: 0.08, wall: C.h111, box: {s: [X[3], X[4]], d: [0, -4.6], levels: across(14.9, 18, 2.3)}}, {lean: 0.08, wall: C.h111, box: {s: [X[3] + 0.02, X[4] - 0.02], d: [-4.63, -14], levels: nave(14.8, 17.5, 5.89)}}, {lean: 0.08, wall: C.h111, box: {s: [X[3] + 0.4, 26.6], d: [-14.03, -18], levels: flat(10.6)}}, {lean: 0.08, wall: C.h111, box: {s: [17.7, 22.9], d: [-16.4, -27.8], levels: flat(8.4)}}, {lean: 0.08, wall: C.h111, box: {s: [22.93, X[4] - 0.03], d: [-18.03, -28], levels: nave(11.8, 15.2, 5.9, 2.5)}},
    {lean: 0.078, wall: C.h109, box: {s: [X[4], X[5]], d: [0, -14], levels: nave(14.9, 17.6, 5.62, 2.2)}}, {lean: 0.078, wall: C.h109, box: {s: [32, X[5] - 0.03], d: [-14.03, -18], levels: flat(10.8)}}, {lean: 0.078, wall: C.h109, box: {s: [X[4] + 0.03, X[5] - 0.03], d: [-18.03, -28], levels: nave(11.4, 15.2, 5.56, 2.5)}},
    {lean: 0.09, wall: C.h109, box: {s: [X[5], X[6]], d: [0, -10.4], levels: [{y: 15.3, in: [0, 0, 0, 0]}, {y: 16.5, in: [1.4, 1.4, 1.4, 1.4]}]}}, {lean: 0.09, wall: C.h109, box: {s: [X[5] + 0.03, X[6] - 0.03], d: [-10.43, -16], levels: flat(13)}}, {lean: 0.09, wall: C.h109, box: {s: [X[5] + 0.03, X[6] - 0.03], d: [-16.03, -23.6], levels: flat(4.2)}},
  ];
  const parts = bodies.map(q => hipBoxes((s, d) => P(s + q.lean * d, d), [q.box])), shell = {surfaces: parts.flatMap(q => q.surfaces), pands: parts.flatMap((q, i) => q.pands.map(() => i)), rings: parts.flatMap(q => q.rings)}, N0 = L(0).N;
  raiseBoxes(b, raw, shell, [f5, f7, f9, f1, f3, f4], {wall: C.h109, roof: C.slate, ledge: C.hard, frame: C.frame, walls: bodies.map(q => q.wall)}, w => w.n[0] * N0[0] + w.n[1] * N0[1] > -0.9);
}
