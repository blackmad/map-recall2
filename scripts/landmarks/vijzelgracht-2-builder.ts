import type {BuildingTools} from './cultural-builders';
import {letters, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type P2, type Win} from './hand-block-kit';
import {front, line, windowKinds} from './canal-monument-row-kit';
import type {V2} from './canal-gables';
import {archBand, at, doorLeaf, dormer, quayRow, ribbon, wallAnchors, type RowSource} from './quay-row-kit';
import {chimney, dormerBars, hipBoxes, lump, raiseBoxes, rusticated, type HipBox} from './hip-block-kit';
import source from './vijzelgracht-2-footprints.json';

/**
 * Vijzelgracht 2, the Walloon orphanage of 1671 (2026-12-23), a national monument between the Prinsengracht houses and the Nieuwe Vijzelstraat side:
 * a tall U of three floors under black tiles, 45.6 m along the canal street, with two lower wings behind it. Measured on rectified panoramas:
 * the front from across the street (missions 001681, 002330 and 002545, 19 to 22 m off) and from the pavement (b_20241203_1333_Track22, 5 m),
 * the side walls from 4 to 6 m. The roof is one mitred U, its ridge 3.7 m behind the walls (3DBAG). The court side is inferred.
 * Fronts run from the south (left) to the north.
 */
const C = {wall: 'bronze', strip: 'brick', cream: 'sandstone', tiles: 'copper', leaf: 'green', stack: 'red', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', iron: 'iron', slate: 'slate'} as const satisfies Record<string, Col>;
const {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), E = 45.58, W = 7.3, DS = 16.6, DN = 17.3, Y = 14.5, TOP = 19.0;
const ROWS: V2[] = [[3.14, 6.08], [7.56, 10.42], [11.86, 13.14]];

export function buildVijzelgracht2(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, {P} = quayRow({...raw, nativeRings: []}, [2.435, 28.056], [12.334, -16.434]), h = W / 2;
  const p3 = (s: number, d: number, y: number) => { const p = P(s, -d); return [Math.round(p[0] * 1000) / 1000, y, Math.round(p[1] * 1000) / 1000]; };
  // the tall U with its mitred roof: outline from the front's left end, and the ridge
  const O: V2[] = [[0, 0], [E, 0], [E, DN], [E - W, DN], [E - W, W], [W, W], [W, DS], [0, DS]], R: V2[] = [[h, DS - h], [h, h], [E - h, h], [E - h, DN - h]], roofs: [number, number, number[]][] = [[0, 1, [2, 1]], [1, 2, [3, 2]], [2, 3, [3]], [3, 4, [2, 3]], [4, 5, [1, 2]], [5, 6, [0, 1]], [6, 7, [0]], [7, 0, [1, 0]]];
  const at3 = (q: V2, y: number) => p3(q[0], q[1], y), u = [...O.map((q, k) => ({type: 'WallSurface', rings: [[at3(q, 0), at3(O[(k + 1) % 8], 0), at3(O[(k + 1) % 8], Y), at3(q, Y)]]})), ...roofs.map(([i, j, r]) => ({type: 'RoofSurface', rings: [[at3(O[i], Y), at3(O[j], Y), ...r.map(k => at3(R[k], TOP))]]}))];
  const lowS: HipBox = {s: [0, 6.4], d: [-DS - 0.03, -45.1], levels: [{y: 7.6, in: [0, 0, 0, 0]}, {y: 11, in: [0, 3.2, 3.2, 3.2]}]}, lowN: HipBox = {s: [E - 6.6, E], d: [-DN - 0.03, -45], levels: [{y: 8.86, in: [0, 0, 0, 0]}, {y: 12.7, in: [0, 3.3, 3.3, 3.3]}]}, court: HipBox = {s: [14.5, 27], d: [-W - 0.03, -15], levels: [{y: 6.4, in: [0, 0, 0, 0]}]};
  const low = hipBoxes(P, [lowS, lowN, court]), shell = {surfaces: [...u, ...low.surfaces], pands: [...u.map(() => 0), ...low.pands.map(v => v + 1)], rings: [O.map(q => { const p = at3(q, 0); return [p[0], p[2]]; }), ...low.rings]};
  const S = (t: BuildingTools, F: FR) => (s: number, y: number, w: number, hh: number, d: number, c: Col, out = 0) => slab(t, F.f, s, y, w, hh, d, c, out);

  /** a cross window: cream case, mullion and transom, dark sashes behind */
  const cross = (cols: number[], ys: V2[], w = 1.46): Win[] => cols.flatMap(s => ys.map(y => at(s, w, y, SASHD(1, y[1] - y[0] > 2 ? 3 : 1))));
  const cased = (t: BuildingTools, F: FR, wins: Win[]) => { const s = S(t, F); for (const w of wins) { const [y0, y1] = w.y, hh = y1 - y0; for (const g of [-1, 1]) s(w.s + g * (w.w / 2 - 0.03), y0, 0.16, hh, 0.13, C.cream, -0.07); s(w.s, y1 - 0.08, w.w + 0.1, 0.17, 0.13, C.cream, -0.07); s(w.s, y0 - 0.12, w.w + 0.3, 0.16, 0.18, C.cream); s(w.s, y0, 0.14, hh, 0.09, C.cream, -0.08); if (hh > 2) s(w.s, y0 + hh * 0.64, w.w, 0.14, 0.1, C.cream, -0.08); s(w.s, y1 + 0.12, w.w + 0.16, 0.2, 0.045, C.strip); } };
  /** the deep cream cornice on blocks round the tall part, brick strips at its corners */
  const crown = (t: BuildingTools, F: FR, ends: V2) => { const s = S(t, F); longBand(t, F, 0, F.len, 13.62, 13.76, 0.12, C.cream); longBand(t, F, 0, F.len, 13.76, 14.08, 0.06, C.cream); longBand(t, F, 0, F.len, 14.08, 14.2, 0.2, C.cream); const n = Math.round(F.len / 0.9); for (let k = 0; k <= n; k++) s(0.12 + k * (F.len - 0.24) / n, 14.2, 0.2, 0.14, 0.5, C.cream); longBand(t, F, 0, F.len, 14.34, 14.44, 0.6, C.cream); longBand(t, F, 0, F.len, 14.44, 14.6, 0.74, C.cream); for (const [k, e] of ends.entries()) if (e) rusticated(t, F, k ? F.len - 0.46 : 0.46, 0.9, [0.4, 13.6], 0.62, 0.1, C.strip); };
  const anchors = (t: BuildingTools, F: FR, xs: number[], ys: number[], hh = 0.6) => wallAnchors(t, F, ys.flatMap(y => xs.map((q): V2 => [q, y])), C.iron, hh);
  const attic = (t: BuildingTools, F: FR, q: number, y: number, w = 1.35, hh = 1.6, deep = 1.5) => { dormer(t, F, q, y, w, hh, {trim: C.cream, frame: C.frame, dark: C.dark}, {flat: true, out: 0, deep, lights: 1}); dormerBars(t, F, q, y, w, hh, 0, 2, 2, C.white); };
  const lantern = (t: BuildingTools, F: FR, q: number, y: number) => { const s = S(t, F); s(q, y + 0.1, 0.06, 0.06, 0.7, C.iron); ribbon(t, F, [[q - 0.03, y - 0.5], [q - 0.03, y + 0.1]], 0.06, 0.1, C.iron); s(q, y + 0.1, 0.34, 0.4, 0.34, C.dark, 0.6); s(q, y + 0.5, 0.46, 0.08, 0.46, C.iron, 0.54); s(q, y + 0.58, 0.2, 0.14, 0.2, C.iron, 0.67); s(q, y + 0.04, 0.22, 0.07, 0.22, C.iron, 0.66); };

  // ---- the front
  const cols = [2.3, 9.5, 12.5, 15.4, 18.3, 21.15, 24.0, 26.85, 29.65, 32.4, 35.15, 42.0], dc = [6.68, 37.95], wF = [...cross(cols, ROWS), ...cross(dc, ROWS.slice(1))], cellar = cols.map((s, k): Win => at(s, 1.2, k % 3 === 0 ? [1.02, 1.86] : [0.44, 1.86], SASHD(4, k % 3 === 0 ? 2 : 4))), dW = dc.map(s => at(s, 1.5, [1.16, 4.3], DOORD()));
  const f0 = front('s100a', line(P(0, 0), P(E, 0)), [[99, C.wall]], [...wF, ...cellar, ...dW], (t, F) => {
    const s = S(t, F); cased(t, F, wF); crown(t, F, [1, 1]); const all = [...cols, ...dc].sort((a, c) => a - c); for (const y of [6.3, 10.62, 13.0]) anchors(t, F, all.slice(1).map((c, k) => (c + all[k]) / 2).filter(q => y > 7 || dc.every(d => Math.abs(q - d) > 2.2)), [y - 0.1]); anchors(t, F, all.slice(1).map((c, k) => (c + all[k]) / 2).filter(q => dc.every(d => Math.abs(q - d) > 2.2)), [1.9], 0.5); for (const w of cellar) { archBand(t, F, w.s, 1.9, 1.3, 0.08, C.strip, 0.2, 0.05); s(w.s, w.y[0] - 0.1, 1.36, 0.1, 0.1, C.hard); }
    for (const [k, c] of dc.entries()) {
      for (const g of [-1, 1]) { s(c + g * 1.4, 1.1, 0.72, 5.2, 0.24, C.cream); s(c + g * 1.4, 1.1, 0.84, 0.5, 0.32, C.cream); s(c + g * 1.4, 1.8, 0.4, 4.0, 0.045, C.cream, 0.24); s(c + g * 1.44, 5.72, 0.4, 0.58, 0.52, C.cream); lump(t, F, c + g * 1.44, 5.72, 0.18, 0.18, 0.44, C.cream); s(c + g * 0.89, 1.1, 0.3, 3.3, 0.16, C.cream); }
      s(c, 4.3, 2.0, 0.16, 0.22, C.cream); s(c, 4.46, 2.0, 0.22, 0.12, C.cream); s(c, 4.68, 2.14, 0.12, 0.34, C.cream); const arc = (r: number): V2[] => Array.from({length: 13}, (_, i): V2 => [r * Math.cos(i * Math.PI / 12), r * Math.sin(i * Math.PI / 12)]);
      s(c, 4.8, 2.1, 1.5, 0.1, C.cream); poly(t, F.f, c, 4.82, arc(0.74), 0.05, C.dark, 0.1); archBand(t, F, c, 4.82, 1.62, 0.81, C.cream, 0.16, 0.12, 0.08); for (const a of [0.8, 1.57, 2.34]) { const x = Math.cos(a), y = Math.sin(a); poly(t, F.f, c, 4.82, [[x * 0.1 + y * 0.02, y * 0.1 - x * 0.02], [x * 0.72 + y * 0.02, y * 0.72 - x * 0.02], [x * 0.72 - y * 0.02, y * 0.72 + x * 0.02], [x * 0.1 - y * 0.02, y * 0.1 + x * 0.02]], 0.05, C.white, 0.15); }
      longBand(t, {...F}, c - 1.8, c + 1.8, 6.3, 6.44, 0.36, C.cream); longBand(t, F, c - 2.0, c + 2.0, 6.44, 6.56, 0.6, C.cream); longBand(t, F, c - 2.1, c + 2.1, 6.56, 6.72, 0.76, C.cream); doorLeaf(t, F, dW[k], C.leaf); s(c, 1.16, 0.05, 3.1, 0.05, C.iron, -0.03); if (!k) letters(t, F.f, 'MAISON DESCARTES', c, 4.5, 0.12, 0.0185, 0.02, C.iron, 0.02);
      for (let i = 0; i < 6; i++) s(c, 0, 2.6 + i * 0.12, 1.14 - i * 0.19, 0.5 + i * 0.3, C.hard); for (const g of [-1, 1]) ribbon(t, F, [[c + g * 1.62, 0.0], [c + g * 1.62, 0.95]], 0.05, 0.05, C.iron, 1.94); for (const g of [-1, 1]) { s(c + g * 1.62, 1.1, 0.05, 0.95, 0.05, C.iron, 0.4); poly(t, {...F.f, origin: [F.f.origin[0] + F.f.tangent[0] * (c + g * 1.62) + F.f.n[0] * 0.45, F.f.origin[1] + F.f.tangent[1] * (c + g * 1.62) + F.f.n[1] * 0.45], tangent: F.f.n, n: [-F.f.tangent[0], -F.f.tangent[1]]}, 0, 0, [[0, 1.98], [1.5, 0.9], [1.5, 0.96], [0, 2.04]], 0.05, C.iron, -0.025); }
      for (const g of [-1, 1]) lantern(t, F, c + g * 2.3, 3.7); s(c + 0.4, 6.9, 0.06, 0.06, 0.3, C.iron); poly(t, F.f, c + 0.4, 6.95, [[0, 0], [0.09, 0], [-2.2 * (k ? -1 : 1) + 0.04, 6.9], [-2.2 * (k ? -1 : 1) - 0.04, 6.9]].sort(() => 0) as V2[], 0.07, C.white, 0.5);
    }
    for (const q of [2.75, 18.3, 26.95, 42.4]) attic(t, F, q, 14.62); for (const q of [14.95, 30.15]) { chimney(t, F, q, 3.65, [18.4, 20.6], 1.15, 0.95, {brick: C.stack, cap: C.iron}, 1.0); s(q, 21.6, 0.05, 0.9, 0.05, C.iron, -3.68); s(q + 0.2, 22.2, 0.42, 0.22, 0.05, C.iron, -3.68); }
  });

  // ---- the side of the Eerste Weteringdwarsstraat, from the rear (left) to the front
  const LS = line(P(0, -DS), P(0, 0)), cS = [2.25, 6.75, 11.0, 14.95], wS = cross(cS, ROWS, 1.4), kS = cS.slice(0, 3).map(s => at(s, 1.0, [1.2, 1.86], SASHD(2, 1)));
  const fs = front('s190a', LS, [[99, C.wall]], [...wS, ...kS], (t, F) => { cased(t, F, wS); crown(t, F, [1, 1]); anchors(t, F, [1.15, 3.4, 5.6, 7.9, 9.9, 12.1, 13.9], [6.2, 10.55, 13.0, 1.9]); for (const w of kS) archBand(t, F, w.s, 1.9, 1.1, 0.08, C.strip, 0.2, 0.05); attic(t, F, 9.4, 14.62); });
  const LSl = line(P(0, -45.1), P(0, -DS - 0.03)), cl = [2.0, 6.3, 9.05, 11.8, 14.85, 17.8, 20.6, 23.4], thin = (s: number): Win[] => [at(s, s < 3 ? 1.3 : 0.86, [4.8, 6.6], SASHD(1, 2)), ...(s < 3 ? [] : [at(s, 0.86, [1.26, 3.3], SASHD(1, 2))])], wl = cl.flatMap(thin), dl = at(3.75, 1.0, [0.24, 2.6], DOORD());
  const fl = front('s190b', LSl, [[99, C.wall]], [...wl, dl, at(3.75, 1.0, [2.8, 3.34], SASHD(5, 1))], (t, F) => { const s = S(t, F); for (const w of wl) { for (const g of [-1, 1]) s(w.s + g * (w.w / 2 - 0.02), w.y[0], 0.13, w.y[1] - w.y[0], 0.13, C.cream, -0.07); s(w.s, w.y[1] - 0.06, w.w + 0.1, 0.14, 0.13, C.cream, -0.07); s(w.s, w.y[0] - 0.1, w.w + 0.22, 0.12, 0.16, C.cream); s(w.s, w.y[1] - 0.7, w.w - 0.1, 0.09, 0.06, C.cream, -0.1); } if (dl) { s(2.15, 0.2, 1.9, 3.2, 0.1, C.cream); s(3.18, 0.2, 0.16, 3.2, 0.12, C.cream); s(4.36, 0.2, 0.22, 3.2, 0.12, C.cream); s(3.75, 2.62, 1.0, 0.16, 0.1, C.cream); s(2.85, 3.4, 3.4, 0.2, 0.2, C.cream); s(2.85, 3.6, 3.9, 0.12, 0.36, C.cream); doorLeaf(t, F, dl, C.leaf); s(3.75, 0.02, 1.3, 0.2, 0.36, C.hard); }
    anchors(t, F, cl.slice(1).flatMap(c => [c - 0.85, c + 0.85]), [3.7], 0.42); longBand(t, F, 0, F.len, 7.22, 7.34, 0.1, C.cream); longBand(t, F, 0, F.len, 7.34, 7.5, 0.3, C.cream); longBand(t, F, 0, F.len, 7.5, 7.68, 0.46, C.cream); for (let k = 0; k < 13; k++) s(1.2 + k * 2.2, 7.14, 0.13, 0.2, 0.28, C.cream); s(12.95, 0.05, 0.12, 7.2, 0.12, C.hard, 0.02); for (const q of [26.2, 27.5]) lump(t, F, q, 4.86, 0.2, 0.3, 0.05, C.dark, 0); for (const q of [4.2, 6.6, 15.1]) attic(t, F, q, 7.56, 1.4, 1.75, 1.9); });

  // ---- the north side, from the front (left) to the rear
  const LN = line(P(E, 0), P(E, -DN)), cN = [2.35, 6.75, 11.05, 15.15], wN = cross(cN, ROWS, 1.4), kN = cN.map((s, k) => at(s, 1.0, k % 2 ? [0.7, 1.9] : [1.2, 1.9], SASHD(2, 2)));
  const fn = front('s10a', LN, [[99, C.wall]], [...wN, ...kN], (t, F) => { cased(t, F, wN); crown(t, F, [1, 1]); anchors(t, F, [1.15, 3.6, 5.5, 8.0, 9.8, 12.3, 13.9], [6.2, 10.55, 13.0, 2.2]); for (const w of kN) archBand(t, F, w.s, 1.94, 1.1, 0.08, C.strip, 0.2, 0.05); attic(t, F, 9.4, 14.62); });
  const LNl = line(P(E, -DN - 0.03), P(E, -45)), z = DN + 0.03, cn = [19.15, 21.6, 25.8, 28.1, 30.4, 32.7, 35.05, 37.4, 39.8, 42.2].map(v => v - z), wn = [...cn.flatMap(s => ([[3.56, 5.2], [6.3, 7.94]] as V2[]).map(y => at(s, 1.36, y, SASHD(4, 3)))), ...([[4.1, 5.2], [6.84, 7.94]] as V2[]).map(y => at(24.0 - z, 0.66, y, SASHD(1, 1)))], kn = [24.8, 27.7, 30.6, 33.5, 36.4].map(s => at(s - z, 1.16, [1.6, 2.06], SASHD(2, 1))), dn = [19.2, 21.6, 41.9].map(v => v - z);
  const fnl = front('s10b', LNl, [[99, C.wall]], [...wn, ...kn, ...dn.map((s): Win => at(s, 1.14, [0.24, 2.66], {...DOORD(), depth: 0.12} as Win['o'], {head: {spring: 2.1}} as Partial<Win>))], (t, F) => { const s = S(t, F); for (const w of [...wn, ...kn]) { for (const g of [-1, 1]) s(w.s + g * (w.w / 2 - 0.02), w.y[0], 0.14, w.y[1] - w.y[0], 0.13, C.cream, -0.07); s(w.s, w.y[1] - 0.06, w.w + 0.12, 0.15, 0.13, C.cream, -0.07); s(w.s, w.y[0] - 0.1, w.w + 0.26, 0.13, 0.16, C.cream); if (w.y[1] - w.y[0] > 1.5) s(w.s, w.y[0] + 1.0, w.w - 0.1, 0.09, 0.06, C.dark, -0.1); }
    for (const c of dn) { for (const g of [-1, 1]) { s(c + g * 0.86, 0.02, 0.5, 2.16, 0.14, C.cream); s(c + g * 0.86, 0.02, 0.6, 0.34, 0.2, C.cream); s(c + g * 0.86, 2.0, 0.58, 0.16, 0.2, C.cream); s(c + g * 0.97, 2.18, 0.28, 0.9, 0.14, C.cream); } archBand(t, F, c, 2.12, 1.24, 0.62, C.cream, 0.28, 0.16); s(c, 3.02, 2.2, 0.12, 0.2, C.cream); s(c, 3.14, 2.36, 0.12, 0.34, C.cream); s(c, 0.02, 1.2, 0.2, 0.26, C.hard); }
    anchors(t, F, [...cn.slice(1).map((c, k) => (c + cn[k]) / 2).filter(q => Math.abs(q + z - 24) > 0.8)], [5.5, 8.0], 0.42); anchors(t, F, [26.3, 29.2, 32.1, 34.9, 37.9].map(v => v - z), [2.5], 0.45); longBand(t, F, 0, F.len, 8.24, 8.36, 0.1, C.cream); longBand(t, F, 0, F.len, 8.36, 8.66, 0.06, C.cream); longBand(t, F, 0, F.len, 8.66, 8.78, 0.3, C.cream); longBand(t, F, 0, F.len, 8.78, 8.94, 0.5, C.cream); attic(t, F, 34.2 - z, 8.96, 1.35, 1.6, 1.9); });
  const N0 = line(P(0, 0), P(E, 0)).N, away = (w: {n: P2}) => w.n[0] * N0[0] + w.n[1] * N0[1] > -0.9;
  raiseBoxes(b, raw, shell, [f0, fs, fl, fn, fnl], {wall: C.wall, roof: C.tiles, ledge: C.cream, frame: C.frame}, away);
}
