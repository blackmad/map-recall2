/**
 * The blocks of 1986 and 1987 at the south end of the Ferdinand Bolstraat: grey-brown brick with pale lintels, stairs of glass set back between
 * two curved concrete balconies, yellow doors. Six floors along the Ferdinand Bolstraat, four and a set-back fifth round the corners.
 *
 * Built on their outlines by outline-block-kit.ts. Wall items are metres read off grids over the panoramas of 23 March 2022, CC BY 4.0, counted
 * from half a metre left of the wall. Heights count from the pavement: roofs and set-backs from AHN's surface model, 1.2 to 8 m behind each front;
 * window rows from the photos, hung from those roofs. The yard sides are guessed: no street sees them.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, slab, type P2} from './modern-front-kit';
import {span, tier, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {edgeFrame, outlineBlock, type Block, type Item, type Look, type Notch, type Range} from './outline-block-kit';

// outlines in metres east and north of RD 124000, 486600; the first edge runs from the first corner to the second
const R: Record<string, P2[]> = {
  '151809': [[-2737.29, -1752.86], [-2745.27, -1752.16], [-2754.08, -1759.46], [-2754.8, -1767.64], [-2743.77, -1768.62], [-2743.39, -1764.64], [-2742.05, -1763.5], [-2738.26, -1763.82]],
  '086295': [[-2743.77, -1768.62], [-2754.8, -1767.64], [-2756.1, -1782.21], [-2745.1, -1783.19], [-2744.91, -1781.06], [-2743.35, -1781.2], [-2742.48, -1771.41], [-2744.02, -1771.28]],
  '116076': [[-2743.71, -1785.41], [-2745.27, -1785.27], [-2745.09, -1783.14], [-2756.09, -1782.17], [-2757.53, -1798.47], [-2746.54, -1799.45], [-2746.15, -1795.07], [-2744.58, -1795.2]],
  '084805': [[-2758.61, -1810.42], [-2747.61, -1811.4], [-2747.42, -1809.27], [-2745.85, -1809.41], [-2744.98, -1799.63], [-2757.54, -1798.52]],
  '126009': [[-2747.61, -1811.4], [-2758.61, -1810.42], [-2759.86, -1824.4], [-2748.87, -1825.38], [-2748.68, -1823.28], [-2747.1, -1823.42], [-2746.23, -1813.66], [-2747.8, -1813.52]],
  '140430': [[-2746.88, -1825.56], [-2759.86, -1824.4], [-2760.96, -1836.63], [-2756.49, -1837.41], [-2755.48, -1838.11], [-2754.34, -1838.36], [-2753.15, -1838.29], [-2752.04, -1837.82], [-2747.46, -1837.78]],
  '077174': [[-2711.06, -1755.15], [-2737.28, -1752.81], [-2738.25, -1763.78], [-2735.35, -1764.03], [-2735.58, -1766.59], [-2714.4, -1768.49], [-2714.17, -1765.93], [-2712.03, -1766.12]],
  '095794': [[-2699.49, -1756.24], [-2711.07, -1755.19], [-2712.04, -1766.17], [-2709.91, -1766.36], [-2710.13, -1768.92], [-2700.68, -1769.75]],
  '143937': [[-2699.49, -1756.24], [-2700.45, -1767.18], [-2694.8, -1767.67], [-2695.15, -1771.52], [-2684.2, -1772.49], [-2682.88, -1757.73]],
  '130758': [[-2684.2, -1772.49], [-2696.71, -1771.38], [-2697.59, -1781.21], [-2696.03, -1781.35], [-2696.22, -1783.54], [-2685.28, -1784.51]],
  '145027': [[-2685.28, -1784.51], [-2696.22, -1783.54], [-2696.42, -1785.72], [-2697.98, -1785.58], [-2698.86, -1795.36], [-2697.29, -1795.5], [-2697.48, -1797.64], [-2686.54, -1798.61]],
  '072356': [[-2686.54, -1798.61], [-2697.48, -1797.64], [-2697.67, -1799.77], [-2699.24, -1799.63], [-2700.11, -1809.42], [-2698.55, -1809.56], [-2698.63, -1810.48], [-2687.69, -1811.46]],
  '079535': [[-2698.71, -1811.4], [-2701.34, -1811.16], [-2702.43, -1823.6], [-2697.94, -1824.39], [-2696.92, -1825.11], [-2695.55, -1825.39], [-2694.58, -1825.3], [-2693.42, -1824.81], [-2688.89, -1824.81], [-2687.69, -1811.46], [-2698.63, -1810.48]],
  '064721': [[-2724.68, -1817.21], [-2739.81, -1821.97], [-2740.16, -1825.93], [-2746.86, -1825.32], [-2747.09, -1827.67], [-2747.4, -1837.5], [-2725.88, -1830.71]],
  '112661': [[-2701.55, -1813.58], [-2707.57, -1813.04], [-2707.46, -1811.79], [-2724.68, -1817.21], [-2725.88, -1830.71], [-2702.41, -1823.31]],};
const local = (id: string, o: P2) => R[id].map(([p, q]): P2 => [p - o[0], q - o[1]]);
const all = (e: number, d: number, y: Range, t: Range = [0, 99]): Notch => ({e, t, d, y});
const FOUR: Look = {rows: [[1.5, 3.4], [4.5, 6.15], [7.3, 8.95], [10.1, 11.75], [13.7, 15.2]], band: 3.85, H: 15.8, upper: 'brick', lower: 'brick', rail: 'concrete', stairFrame: 'stone', door: 'ochre', glassDoor: true, door2: 'ochre', line: false, lintel: true, stair: [2.9, 12.9]};
const SIX: Look = {...FOUR, rows: [[1.8, 3.8], [5.0, 6.6], [7.8, 9.4], [10.6, 12.25], [13.45, 15.05], [16.25, 17.85]], band: 4.1, H: 18.55, stair: [3.2, 15.7]};
/** Above the fourth floor the front stands back. */
const TOP: Range = [13, 99];

/** The south ends bow out in a stack of round balconies before a flat wall of glass doors: `bow` is the curve on the outline, first to last corner. */
const BOWS: Record<string, [number, number]> = {'140430': [3, 7], '079535': [3, 7]}, IN = 1.1;
const set = (p: P2, q: P2): [P2, P2] => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), n: P2 = [-dy / l * IN, dx / l * IN]; return [[p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]]]; };
function bowBalconies(b: BuildingTools, o: P2, id: string, look: Look) {
  const all = local(id, o), [i, j] = BOWS[id], bow = all.slice(i, j + 1), [p, q] = set(bow[0], bow[bow.length - 1]), {G} = edgeFrame(all, 0), {rows, band} = look, step = rows[2][0] - rows[1][0];
  const m: P2 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], inner = bow.map(([x, y]): P2 => { const l = Math.hypot(m[0] - x, m[1] - y); return [x + (m[0] - x) / l * 0.09, y + (m[1] - y) / l * 0.09]; });
  for (const r of rows.keys()) if (r) {
    const y = band + (r - 1) * step; tier(b, G, [...bow, q, p], y - 0.3, y, 'concrete', {}, 'concrete');
    tier(b, G, [...bow, ...inner.reverse()], y + 0.01, y + 0.42, 'concrete', {}, 'concrete'); inner.reverse(); tier(b, G, [...bow, ...inner.reverse()], y + 0.95, y + 1.03, 'stone', {}, 'stone'); inner.reverse();
    for (let k = 0; k < bow.length; k++) { const c = inner[k], e = bow[k]; tier(b, G, [[e[0], e[1]], [e[0] + 0.05, e[1]], [c[0] + 0.05, c[1]], [c[0], c[1]]], y + 0.4, y + 0.96, 'stone', {}, 'stone'); }
  }
}

/** The stair set back between two curved balconies: `x` = left end, stair left, stair right, right end in photo metres; `win` rows of windows instead of glass. */
type Stair = {e: number; x: [number, number, number, number]; o?: number; k?: number; mid?: number; top: number; glassTop?: number; win?: number[]; wins?: number[]};
function place(b: BuildingTools, o: P2, id: string, look: Look, walls: Block['walls'], x: Partial<Block> & {stairs?: Stair[]} = {}) {
  const all0 = local(id, o), bw = BOWS[id], ring = bw ? [...all0.slice(0, bw[0] + 1), ...set(all0[bw[0]], all0[bw[1]]), ...all0.slice(bw[1])] : all0, notches = [...(x.notches ?? [])], {rows, band} = look, step = rows[2][0] - rows[1][0], H = x.H ?? look.H, done: (() => void)[] = [];
  for (const s of x.stairs ?? []) {
    const {G, L, F, at} = edgeFrame(ring, s.e), w = walls[s.e], mid = w.mid ?? L / 2, X = (t: number) => (t - (w.o ?? 0.5) - mid) * (w.k ?? 1) + mid, [t0, t1, t2, t3] = s.x.map(X), D = 1.9;
    const over = notches.filter(n => n.e === s.e).map(n => n.y[0]), cap = Math.min(H, ...over); notches.push(all(s.e, D, [-9, cap], [t0, t3]));
    done.push(() => {
      const gy = s.glassTop ?? s.top - 0.4, y0 = band - 0.85, n = Math.round((gy - y0) / 1.4), glass: Light[] = [span(0.2, t2 - t1 - 0.2, y0, gy - y0, {frame: 'stone', cols: 3, bars: Array.from({length: n - 1}, (_, i) => (i + 1) * (gy - y0) / n), sill: false}), ...(s.win ?? []).map(r => span(0.2, t2 - t1 - 0.2, rows[r][0], rows[r][1] - rows[r][0], {frame: 'stone', cols: 2, sill: 'stone'}))];
      const doors: Light[] = [span(Math.max(0.15, (t2 - t1) / 2 - 0.95), Math.min(t2 - t1 - 0.15, (t2 - t1) / 2 + 0.95), 0.12, 2.1, {frame: 'ochre', edge: 0.1, cols: 2, bars: [1.75], sill: false})];
      tier(b, G, [at(t1, 0), at(t2, 0), at(t2, D - 0.02), at(t1, D - 0.02)], -9, s.top, 'brick', {0: [...doors, ...glass]}, 'slate');
      slab(b, F.f, (t1 + t2) / 2, 2.42, t2 - t1 + 0.5, 0.36, 0.4, 'bronze', -0.01);
      for (const r of rows.keys()) if (r && rows[r][1] < cap) for (const [q, w1, l] of [[t0 + 0.04, t1 - t0 - 0.08, false], [t2 + 0.04, t3 - t2 - 0.08, true]] as [number, number, boolean][]) {
        if (w1 < 0.6) continue; const y = band + (r - 1) * step, rr = Math.min(1.3, w1 - 0.15);
        balcony(b, F, q, w1, D + 0.25, y, {slab: 'concrete', slabT: 0.3, railH: 1.05, parapet: 'concrete', steps: 5, o0: -D + 0.02, rLeft: l ? rr : 0, rRight: l ? 0 : rr});
      }
    });
    // glass doors behind the balconies
    const q = (t: number) => (t - mid) / (w.k ?? 1) + mid + (w.o ?? 0.5), rs = rows.map((_, r) => r).filter(r => r && rows[r][1] < cap).join('');
    walls = {...walls, [s.e]: {...w, items: [...w.items, ...([[t0 + 0.2, t1 - 0.1], [t2 + 0.1, t3 - 0.2]] as Range[]).filter(([p, r]) => r - p > 0.7).map(([p, r]): Item => [q(p), q(r), rs, 'f'])]}};
  }
  outlineBlock(b, {name: id, ring, walls, ...x, notches}, look); for (const f of done) f(); if (bw) bowBalconies(b, o, id, look);
}

export function buildBolstraat1986West(tools: BuildingTools) {
  const b = up(tools, -0.16, -0.38), o: P2 = [-2746.445, -1761.179];
  place(b, o, '151809', SIX, {
    0: {k: 0.97, items: [[0.7, 1.55, '0123', 'n'], [2, 2.85, '0123', 'n'], [0.7, 2.85, '4', 'b'], [3.5, 5.5, '123', 'L'], [6.3, 7.6, '0123', 'p'], [6, 6.8, '45', 'n'], [7.4, 8.15, '45', 'n']]},
    1: {k: 0.97, items: [[1.8, 5.1, '123', 'E'], [8.8, 12, '123', 'E'], [2.1, 4.9, '4', 'f'], [8.9, 11.8, '4', 'f'], [1.8, 5.1, '4', 'I'], [8.8, 12, '4', 'I'], ...[1.9, 3.2, 4.5, 8.5, 9.8, 11.1].map((q): Item => [q, q + 0.85, '5', 'n']), [6.1, 7.8, '', 'S'], [5.9, 8, '', 'D'], [2.4, 4.8, '', 'X'], [8.7, 10.9, '', 'X']]},
    2: {k: 0.97, items: [[1.7, 3.3, '012345', 'p'], [4.2, 6.4, '0123', 'L'], [7.1, 8.5, '01234', 'p']]},
  }, {party: [3, 7], notches: [all(0, 1.8, [15.5, 99], [0, 4.4]), all(2, 1.5, [15.5, 99], [5.6, 99])]});
  place(b, o, '086295', SIX, {1: {k: 0.96, items: [[1.8, 5, '01234', 'b'], [12.1, 15.05, '01234', 'b'], [1.4, 2.6, '5', 'p'], [3.2, 4.2, '5', 'p'], [5.2, 6.4, '5', 'p'], [10.7, 11.9, '5', 'p'], [13.2, 14.3, '5', 'p']]}},
    {party: [0, 2], stairs: [{e: 1, x: [5.6, 7.35, 9.35, 11.4], top: 16.4}], notches: [all(1, 2.6, [15.5, 99], [6.9, 8.9])]});
  place(b, o, '116076', SIX, {3: {k: 0.97, items: [[1.3, 1.9, '01234', 'n'], [3.2, 4.3, '01234', 'p'], [11.6, 14.7, '01234', 'b'], [16.2, 17.2, '1234', 'p'], [4, 5.9, '5', 'b'], [10.1, 11, '5', 'p'], [12.3, 14.6, '5', 'b'], [15.7, 17.2, '', 'G']]}},
    {party: [2, 4], stairs: [{e: 3, x: [5, 6.95, 9.1, 11], top: 17.4, glassTop: 10, win: [3, 4]}], notches: [all(3, 2.6, [15.5, 99], [6.4, 8.5])]});
  place(b, o, '084805', SIX, {5: {k: 0.98, items: [[0.6, 2.2, '1234', 'b'], [9.3, 11.5, '01234', 'b'], [0.7, 3.5, '5', 'b'], [7.6, 9, '5', 'p'], [0.6, 2.7, '', 'G']]}},
    {party: [0, 4], stairs: [{e: 5, x: [2.9, 4.7, 6.8, 8.7], top: 16.4}], notches: [all(5, 2.6, [15.5, 99], [4.2, 6.3])]});
  place(b, o, '126009', SIX, {1: {k: 0.98, items: [[1.4, 4.4, '01234', 'b'], [11.6, 14.3, '01234', 'b'], [1.4, 2.8, '5', 'p'], [3.4, 4.3, '5', 'p'], [4.8, 6, '5', 'p'], [10, 11.2, '5', 'p'], [12.7, 13.8, '5', 'p']]}},
    {party: [0, 2], stairs: [{e: 1, x: [5.2, 6.95, 9, 11], top: 17.4, glassTop: 10, win: [3, 4]}], notches: [all(1, 2.6, [15.5, 99], [6.4, 8.5])]});
  place(b, o, '140430', SIX, {1: {k: 0.98, items: [[1.3, 2.8, '12345', 'p'], [3.9, 5.1, '012345', 'p'], [5.8, 7.1, '12345', 'p'], [8.9, 10.4, '1234', 'p'], [11, 12.5, '1234', 'p'], [1.3, 3.2, '', 'D'], [6.4, 7.8, '', 'X'], [8.7, 10.1, '', 'X'], [10.9, 12.5, '', 'X']]}, 4: {k: 1, items: [[0.8, 4.7, '012345', 'f']]}},
    {party: [0, 7], notches: [all(1, 3, [15.8, 99], [9, 99])]});
}
export function buildBolstraat1986Noord(tools: BuildingTools) {
  const b = up(tools, -0.31, -0.49), o: P2 = [-2726.777, -1763.056];
  place(b, o, '077174', FOUR, {0: {k: 0.99, items: [[0.6, 1.2, '0123', 'n'], [2.4, 5.2, '0123', 'b'], [11.6, 14.3, '0123', 'b'], [15.6, 18.3, '123', 'b'], [15.4, 18.6, '', 'K'], [19.4, 20.6, '', 'S'], [19.2, 20.8, '', 'D'], [22.6, 25, '0123', 'b'], [25.7, 26.7, '0123', 'p'], ...[1, 3, 12, 16, 23].map((q): Item => [q, q + 1.6, '4', 'p'])]}},
    {party: [1, 7], notches: [all(0, 2.2, TOP)], stairs: [{e: 0, x: [5.7, 7.6, 10, 11], top: 14.85}]});
  place(b, o, '095794', FOUR, {0: {k: 1, items: [[2.1, 4.9, '123', 'b'], [2.1, 4.9, '', 'G'], [6.1, 7.5, '', 'S'], [6, 7.9, '', 'D'], [8.7, 11.3, '0123', 'b'], [2.4, 4, '4', 'p'], [9, 10.6, '4', 'p']]}}, {party: [1, 5], notches: [all(0, 2.2, TOP)]});
  place(b, o, '143937', FOUR, {
    5: {o: 1.3, k: 1, mid: 0, items: [[2.3, 3.5, '0123', 'p'], [4.2, 5.5, '0123', 'p'], [6.1, 7.4, '0123', 'p'], [8.8, 9.8, '123', 'p'], [8.4, 9.9, '', 'D'], [10.8, 12.7, '0123', 'L'], [13.7, 16.3, '0123', 'b'], ...[6.4, 7.8, 9.1].map((q): Item => [q, q + 0.85, '4', 'n'])]},
    4: {o: -0.4, k: 1, mid: 0, items: [[0.3, 1.6, '0123', 'p'], [3.6, 4.7, '0123', 'p'], [5, 8.9, '123', 'I'], [5.5, 8.5, '123', 'f'], [5.5, 8.5, '0', 'b'], [10.2, 11.3, '0123', 'p'], [11.9, 12.8, '0123', 'p'], [5.8, 7.1, '4', 'p'], [7.5, 8.8, '4', 'p']]},
  }, {party: [0, 3], notches: [all(5, 2.2, TOP, [0, 4]), all(5, 2.2, TOP, [9.2, 99]), all(4, 2.2, TOP, [0, 5.4]), all(4, 2.2, TOP, [10, 12.4])]});
}
export function buildBolstraat1986Oost(tools: BuildingTools) {
  const b = up(tools, 0.04, -0.5), o: P2 = [-2693.026, -1777.999], top = (...q: number[]): Item[] => q.map(t => [t, t + 1.6, '4', 'p']);
  place(b, o, '130758', FOUR, {5: {k: 1, items: [[0.9, 3.7, '0123', 'b'], [10.1, 12.4, '0123', 'b'], ...top(1.2, 10.3)]}}, {party: [0, 4], notches: [all(5, 2.2, TOP)], stairs: [{e: 5, x: [4.2, 5.5, 7.9, 9.7], top: 14.85}]});
  place(b, o, '145027', FOUR, {7: {k: 1, items: [[1, 3.2, '0123', 'b'], [10.1, 12.8, '0123', 'b'], [13.7, 14.5, '0123', 'n'], ...top(1.2, 10.3)]}}, {party: [0, 6], notches: [all(7, 2.2, TOP)], stairs: [{e: 7, x: [4.2, 6.1, 8.1, 9.6], top: 14.85}]});
  place(b, o, '072356', FOUR, {7: {k: 1, items: [[0.6, 2.7, '0123', 'b'], [9, 11.6, '0123', 'b'], [12.6, 13.2, '0123', 'n'], ...top(1, 9.5)]}}, {party: [0, 6], notches: [all(7, 2.2, TOP)], stairs: [{e: 7, x: [3.1, 4.8, 6.9, 8.4], top: 14.85}]});
  place(b, o, '079535', FOUR, {4: {k: 1, items: [[0.8, 4.7, '0123', 'f'], [1.2, 4.3, '4', 'b']]}, 7: {k: 0.98, items: [[1.2, 2.5, '0123', 'p'], [3, 4.3, '0123', 'p'], [6.1, 7, '1234', 'p'], [7.6, 8.5, '1234', 'p'], [9.6, 10.8, '1234', 'p'], [5.3, 6.5, '0', 'p'], [7.5, 8.5, '0', 'p'], [9.2, 11.1, '', 'V'], [11.9, 13.6, '0123', 'b']]}}, {party: [1, 8], notches: [all(7, 2.2, TOP, [0, 4.1]), all(7, 2.2, TOP, [11, 99])]});
}
export function buildBolstraat1986Zuid(tools: BuildingTools) {
  const b = up(tools, -0.39, -0.59), o: P2 = [-2738.926, -1826.025], l: Look = {...FOUR, H: 13};
  /** The set-back flats stand 1.6 m higher than the balcony end. */
  const higher = (id: string, e: number, t0: number, t1: number, d: number) => { const {G, at} = edgeFrame(local(id, o), e); tier(b, G, [at(t0, 1.82), at(t1, 1.82), at(t1, d), at(t0, d)], 13.01, 14.6, 'brick', {}, 'slate'); };
  place(b, o, '064721', l, {5: {k: 0.97, items: [[0.7, 5.9, '123', 'Lp'], [7, 7.9, '123', 'p'], [8.8, 9.7, '123', 'p'], [0.6, 1.3, '0', 'n'], [1.8, 3.6, '0', 'p'], [4.3, 5.6, '0', 'p'], [7.2, 8.9, '', 'D'], [11, 14.7, '1', 'b'], [15.5, 19, '1', 'b'], [20, 22.5, '1', 'b'], [11.3, 13, '2', 'b'], [13.6, 14.7, '2', 'p'], [15.7, 17.5, '2', 'b'], [18.2, 19.3, '2', 'p'], [20.3, 22.4, '2', 'b'], [11.5, 13, '0', 'p'], [13.4, 14.6, '0', 'p'], [16, 17.8, '0', 'p'], [18.6, 20.4, '', 'K'], [21.6, 22.8, '0', 'p'], ...[11.5, 15.5, 19.5].map((q): Item => [q, q + 2, '3', 'f'])]}},
    {party: [3, 4, 6], notches: [all(5, 1.8, [9.95, 99], [10.4, 99])]});
  higher('064721', 5, 10.45, 22.2, 11.5);
  place(b, o, '112661', l, {4: {k: 1, items: [[15.2, 16.1, '123', 'p'], [16.7, 17.6, '123', 'p'], [18.2, 23.8, '123', 'Lp'], [15.3, 17.3, '', 'D'], [18.7, 19.8, '0', 'p'], [20.8, 23.6, '0', 'b'], [1, 3, '12', 'b'], [4, 6, '12', 'b'], [7, 9, '12', 'b'], [10.5, 13.2, '12', 'b'], [1.2, 2.4, '0', 'p'], [4, 6, '0', 'b'], [7, 8.6, '', 'K'], [10, 13.5, '0', 'b'], ...[1.5, 5.5, 9.5].map((q): Item => [q, q + 2, '3', 'f'])]}},
    {party: [3, 5], notches: [all(4, 1.8, [9.95, 99], [0, 13.7])]});
  higher('112661', 4, 0.4, 13.65, 11.5);
}
