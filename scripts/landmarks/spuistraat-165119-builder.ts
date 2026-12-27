import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Front, type P2, type Win} from './hand-block-kit';
import {front, line, windowKinds, type Line} from './canal-monument-row-kit';
import {at} from './quay-row-kit';
import {joinShells, prisms, raiseBoxes} from './hip-block-kit';
import source from './spuistraat-165119-footprints.json';

/**
 * The concrete and glass office block between the Nieuwezijds Voorburgwal and the Spuistraat: storey-high dark-framed windows between thin
 * concrete ribs, bevelled corners, a rounded dark cap on the corner block, lower stretches between the blocks and a shop behind concrete
 * piers. Outline from the register, roof levels from the national height scan, ribs and storeys from straightened municipal panoramas of
 * 2021 to 2023; the north half of the Spuistraat side stands behind the trams in every photo and repeats the south half.
 */
const C = {wall: 'concrete', roof: 'slate', frame: 'frame', cap: 'bronze', dark: 'dark'} as const satisfies Record<string, Col>;
const {SASH, SHOP} = windowKinds(C.frame, C.dark);
type V2 = [number, number];
const W = line([-11.255, -11.071], [-19.06, 20.838]), N = line([8.95, -11.546], [-8.845, -13.02]), E = line([7.567, 12.359], [11.235, -6.94]);
const BEVEL = line([-8.845, -13.02], [-11.255, -11.071]), NE1 = line([11.235, -6.94], [10.677, -9.032]), NE2 = line([10.046, -9.168], [9.461, -11.365]);
const on = (L: Line) => (s: number, d: number): P2 => [L.A[0] + L.U[0] * s + L.N[0] * d, L.A[1] + L.U[1] * s + L.N[1] * d], w = on(W), n = on(N), e = on(E);
const ROWS: V2[] = [[4.2, 8.35], [9.15, 12.75], [13.35, 17.0], [17.65, 19.95]], LOW = 17.75, CORNER = 21.75, MID = 20.9, EAST = 21.4;

/** Behind the roof terrace on the Spuistraat side the corner block's glass and dark cap curve back: metres along the front, and in from it. */
const CURVE: V2[] = [[9.8, -1.9], [13.2, -4.2], [18, -6.2]];

/** One window between two ribs at `s0` and `s1`: a dark frame, a wide and a narrow light under a row of small panes. */
const pane = (s0: number, s1: number, [y0, y1]: V2): Win => at((s0 + s1) / 2, s1 - s0 - 0.22, [y0, y1], SASH(s1 - s0 > 1.6 ? 2 : 1, 1, {edge: 0.1, bar: 0.09, sill: false, depth: 0.12, bars: y1 - y0 > 3 ? [0.22, 0.73] : [0.2]}));
/** Windows on every storey up to `top` between neighbouring ribs, but not in the stretches that `blank` names. */
const glazing = (ribs: number[], storeys: number, blank: number[] = []): Win[] => ribs.slice(1).flatMap((s, k) => blank.includes(k) ? [] : ROWS.slice(0, storeys).map(y => pane(ribs[k], s, y)));
function dress(b: BuildingTools, F: FR, ribs: number[], top: number) {
  for (const s of ribs) slab(b, F.f, Math.min(F.len - 0.1, Math.max(0.1, s)), 4.1, 0.2, top - 4.1, 0.16, C.wall, 0);
  longBand(b, F, 0, F.len, 3.35, 4.1, 0.2, C.wall);
}
/** The dark rounded cap on the corner block. */
function cap(b: BuildingTools, F: FR, s0: number, s1: number) {
  for (const [y0, y1, d] of [[20.05, 21.0, 0.34], [21.0, 21.45, 0.26], [21.45, 21.75, 0.12]]) longBand(b, F, s0, s1, y0, y1, d, C.cap);
}

export function buildSpuistraat165119(b: BuildingTools) {
  const outline: P2[] = [N.A, BEVEL.A, W.A, [-19.061, 20.838], E.A, NE1.A, [10.677, -9.032], [10.046, -9.168], [9.461, -11.365]];
  const shell = prisms([
    {ring: outline, y: LOW}, {ring: [n(7, 0), BEVEL.A, W.A, w(8.4, 0), ...CURVE.map(([a, d]) => w(a, d)), n(7, -9)], y: CORNER}, {ring: [w(17.1, 0), w(28.3, 0), w(28.3, -5), w(17.1, -5)], y: MID},
    {ring: [e(8.2, 0), e(19.6, 0), [10.677, -9.032], e(20.6, -4), e(8.2, -4)], y: EAST}, {ring: [n(8, -3), w(4, -2.8), w(9.6, -4.2), w(13, -6.2), w(18, -8), w(21.5, -6), w(23, -2.8), w(30, -2.8), e(1.5, -2), e(18, -2), n(7.4, -3)], y: 22.1}, {ring: [[2.8, -7.2], [2.8, -0.8], [8.4, -1.6], [6.6, -7.2]], y: 24.9},
  ]);
  const nRibs = [0.12, 0.75, 2.7, 4.7], nMain = [7.1, 8.85, 10, 11.95, 13.9, 15.85, 17.8], wCorner = [0.1, 1.75, 4.05, 6.3, 8.3], wLow = [10.1, 12.6, 14.9, 17.2], wMid = [17.2, 19.5, 21.8, 24.2], eRibs = [2.3, 4.35, 6.4, 8.4, 10.4, 12.7, 15, 17.3, 19.5];
  const shop = (s0: number, s1: number): Win => at((s0 + s1) / 2, s1 - s0, [0.62, 3.3], SHOP(Math.max(1, Math.round((s1 - s0) / 1.05))));
  const panels = (t: BuildingTools, F: FR, list: V2[]) => { for (const [a, z] of list) slab(t, F.f, (a + z) / 2, 0.9, z - a, 2.4, 0.05, C.cap, 0.01); };
  const feet = (t: BuildingTools, F: FR, ss: number[]) => { for (const s of ss) slab(t, F.f, s, 0, 0.9, 1.15, 0.3, C.wall, 0); };
  const one = (G: Line, tag: string, storeys: number, top: number, capped = false, entrance: Win[] = []): Front => ({...front(tag, G, [[99, C.wall]], [...ROWS.slice(0, storeys).map(y => pane(0.1, G.L - 0.1, y)), ...entrance], (t, F) => { dress(t, F, [0.1, F.len - 0.1], top); if (capped) cap(t, F, 0, F.len); }), facing: 0.99});
  const fronts: Front[] = [
    front('spn', N, [[99, C.wall]], [...glazing(nRibs, 3), ...glazing(nMain, 4), shop(0.9, 4.6), shop(5.1, 9.2), shop(10.1, 13.7), shop(14.1, 17.4)], (t, F) => { dress(t, F, nRibs, LOW); dress(t, F, nMain, 20.05); cap(t, F, 7, F.len); feet(t, F, [0.7, 4.85, 9.65, 13.9, 17.4]); }),
    one(BEVEL, 'spb', 4, 20.05, true, [at(0.42, 0.5, [0.62, 3.3], SHOP(1)), at(BEVEL.L / 2, 1.35, [0.12, 3.3], SHOP(1)), at(BEVEL.L - 0.42, 0.5, [0.62, 3.3], SHOP(1))]),
    front('spw', W, [[99, C.wall]], [...glazing(wCorner, 4), ...glazing(wLow, 3), ...glazing(wMid, 4), ...glazing([24.2, 26.2, 28.2], 3), ...ROWS.slice(0, 3).map(([y0, y1]) => at(29.2, 1.25, [y0, y1 - 0.4], {depth: 0.7, edge: 0, cols: 1, back: C.dark, sill: false})), ...ROWS.slice(0, 3).map(y => pane(31.2, 32.3, y)),
      at(26.9, 1.5, [18.0, 20.2], {depth: 0.7, edge: 0, cols: 1, back: C.dark, sill: false}), shop(2.2, 6.2), ...[[6.7, 9.4], [9.7, 12.4], [13.2, 16.6], [18, 21.3], [24.7, 27.8]].map(([a, z]) => shop(a, z))], (t, F) => {
      dress(t, F, wCorner, 20.05); dress(t, F, wLow, LOW); dress(t, F, wMid, MID); dress(t, F, [26.2, 28.2, 31.2], LOW); cap(t, F, 0, 8.4);
      panels(t, F, [[0.3, 1.8], [22.2, 23.8], [28.6, 29.8], [31.3, 32.2]]); feet(t, F, [2, 6.5, 12.8, 17.4, 21.9, 24.3]);
    }),
    front('spe', E, [[99, C.wall]], [...glazing(eRibs, 3), ...glazing(eRibs.slice(3), 4).filter(v => v.y[0] > 17)], (t, F) => { dress(t, F, eRibs.slice(0, 4), LOW); dress(t, F, eRibs.slice(3), EAST); panels(t, F, [[2.4, 6.2], [6.6, 10.3], [10.7, 14.8], [15.2, 19.2]]); feet(t, F, [2.2, 10.5, 19]); }),
    ...CURVE.map(([a, d], k) => { const G = line(w(...(CURVE[k - 1] ?? [8.4, 0])), w(a, d)), c = Math.max(1, Math.round(G.L / 2)), step = G.L / c;
      return front(`spk${k}`, G, [[99, C.wall]], Array.from({length: c}, (_, i) => pane(i * step + 0.05, (i + 1) * step - 0.05, [18.55, 19.95])), (t, F) => cap(t, F, 0, F.len)); }),
    one(NE1, 'spc', 4, EAST), one(NE2, 'spd', 3, LOW),
  ];
  raiseBoxes(b, source, joinShells(shell), fronts, {wall: C.wall, roof: C.roof, ledge: C.wall, frame: C.frame}, () => true);
}
