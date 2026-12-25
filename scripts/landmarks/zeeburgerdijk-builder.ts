/**
 * Zeeburgerdijk 27-49 (1914), one line per house in the words of amsterdam-1910-row.ts. One design, turned round from house to house: three
 * wide bays beside a stair with two narrow windows; a gable stands over the joint where two stairs meet. The even side (56-82) is drawn by
 * `zeeburgerdijk-zuid-west` and `-oost`, with the two schools between the houses.
 *
 * Sizes were read off rectified panoramas of 2025-06 and 2025-09 (Gemeente Amsterdam, CC BY 4.0).
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import type {Col, Look, Pen, Pt, Slope} from './amsterdam-1900/pieces';
import type {Ground} from './clercq-95-builder';
import type {Floor} from './clercq-84-builder';
import {BRICK, doors, front as anyFront, shop, STONE, TRIM, win, type Bay, type Front, type Head, type Top} from './amsterdam-1910-row';

type Line = Omit<Front, 'S' | 'slope'> & {S?: Floor[]; slope?: Slope};
const at = (up: number, ...f: [number, number, number][]): Floor[] => f.map(([sill, head, floor]) => ({sill: sill + up, head: head + up, floor: floor + up}));
const row = (b: BuildingTools, P: P2[], S: Floor[], slope: Slope, list: Line[]) => list.forEach((o, i) => anyFront(b, P[i], P[i + 1], {S, slope, ...o, g: {street: 'Zeeburgerdijk', ...o.g}}));
const LOOK: Look = {...BRICK, arch: 'greyBrick'}, GARAGE = 'gold';

/* The odd side: storeys step up and down by half a metre from pair to pair. */
const LOW = at(0, [4.35, 6.55, 3.9], [7.5, 9.6, 7.0], [10.6, 12.65, 10.15]), HIGH = at(0.5, [4.35, 6.55, 3.9], [7.5, 9.6, 7.0], [10.6, 12.7, 10.15]);
const lowRoof = (e: number): Slope => ({eaves: e, roof: e + 1.7, lean: 1.0}), W3: Head[] = ['blocks', 'blocks', 'blocks'];
const wide = (a: number, d: number, z: number, s: number): Bay[] => [{t: a, w: 1.2}, {t: d, w: 1.2, door: 0}, {t: z, w: 1.2}, {t: s, pair: 0.4}];
const panes = (...t: number[]) => t.map(x => win(x, 1.15, 1.2, 3.3));
const O: Pick<Line, 'k' | 'band' | 'heads' | 'gutter' | 'deep'> = {deep: 9.6, k: LOOK, band: null, heads: W3, gutter: 'blocks'};
const attic = (line: Pt[], w: Pt[], y: [number, number], o: Partial<Top> = {}): Top => ({m: 0, half: [], line, at: w[0][0], w: w[0][1], also: w.slice(1), y, hoist: false, ...o});
/** The low pyramid roof behind the square top at both ends of the row. */
const cap = (l: number, r: number, y: number, top: number) => (p: Pen) => { const m = (l + r) / 2; p.box(l - 1.0, r + 1.0, y - 0.32, y, -0.3, 0.22, TRIM); p.tris([[l, y, -0.3], [r, y, -0.3], [m, top, -2.2]], 'slate'); };
/** A pair of painted garage doors under a white beam. */
const garage = (p: Pen, a: number, z: number, y = 3.1, leaf: Col = GARAGE) => { p.box(a, z, 0.08, y, 0, 0.03, leaf); p.box((a + z) / 2 - 0.02, (a + z) / 2 + 0.02, 0.08, y, 0.03, 0.045, 'green'); for (const x of [a - 0.1, z]) p.box(x, x + 0.1, 0.08, y, 0, 0.05, leaf); p.box(a - 0.2, z + 0.2, y, y + 0.28, 0, 0.09, TRIM); };

export function buildZeeburgerdijk27Row(_w: number, _d: number, b: BuildingTools) {
  row(b, [[-4.05, 4.92], [4.43, 4.58], [12.71, 4.25], [21.02, 3.92], [29.34, 3.59], [37.65, 3.26], [45.92, 2.93], [54.25, 2.6], [62.55, 2.27]], LOW, lowRoof(13.5), [
    {...O, foot: 3.85, bays: wide(0.85, 2.7, 4.8, 7.5), tops: [attic([[0, 16.3], [5.8, 16.3]], [[2.75, 1.4], [1.2, 0.62], [4.3, 0.62]], [13.5, 14.85], {n: 2, coping: TRIM})], more: cap(1.0, 4.8, 16.4, 17.2), g: {windows: panes(0.95, 2.75, 4.85), doors: doors(6.45, 2, 'dark', 0.8)}},
    {...O, foot: 3.85, bays: wide(3.4, 5.5, 7.2, 0.85), lucarnes: [{t: 0.8, flat: true}, {t: 6.0, flat: true}], pipe: 8.15, g: {windows: panes(3.4, 5.5, 7.2), doors: doors(0.3, 2, 'dark', 0.8)}},
    {...O, S: HIGH, slope: lowRoof(14.15), foot: 4.35, bays: wide(0.75, 2.6, 4.75, 7.4), lucarnes: [{t: 1.6, flat: true}], tops: [attic([[5.9, 15.8], [8.3, 18.15]], [[7.45, 0.85]], [14.3, 15.6])], g: {shops: [shop(0.35, 5.2, 'dark', 0.8, 3.45, 0.45)], doors: doors(6.3, 2, 'dark', 0.8)}},
    {...O, slope: lowRoof(14.0), foot: 3.85, bays: wide(3.5, 5.65, 7.5, 0.95), lucarnes: [{t: 6.5, flat: true}], tops: [attic([[0, 18.15], [2.35, 15.8]], [[1.2, 0.85]], [14.15, 15.4])], g: {shops: [shop(3.0, 8.0, 'dark', 0.8, 3.2, 0.45)], doors: doors(0.35, 2, 'dark', 0.8)}},
    {...O, slope: lowRoof(13.95), foot: 3.85, bays: wide(0.7, 2.45, 4.55, 7.2), lucarnes: [{t: 2.45, flat: true}, {t: 7.15, flat: true}], pipe: 5.6, g: {windows: panes(0.75, 2.45, 4.55), doors: doors(6.35, 2, 'dark', 0.8)}},
    {...O, S: HIGH, slope: lowRoof(14.4), foot: 4.35, bays: wide(3.3, 5.5, 7.3, 0.8), tops: [attic([[2.35, 15.7], [4.75, 18.1], [5.35, 17.4], [8.28, 17.4]], [[5.45, 0.9], [7.3, 0.9]], [14.5, 15.8])], g: {windows: panes(3.3, 5.5, 7.3), doors: doors(0.35, 2, 'dark', 0.8)}},
    {...O, S: HIGH, slope: lowRoof(14.4), foot: 4.35, bays: wide(3.7, 5.85, 7.6, 1.05), tops: [attic([[0, 17.4], [5.45, 17.4], [6.05, 18.1], [8.33, 15.7]], [[5.85, 0.9], [1.0, 0.9], [3.7, 0.9]], [14.4, 15.65])], g: {windows: panes(3.7, 5.85, 7.6), doors: doors(0.45, 2, 'dark', 0.8)}},
    {...O, foot: 3.85, bays: wide(0.8, 2.55, 4.6, 7.2), lucarnes: [{t: 4.65, flat: true}], pipe: 8.1, g: {windows: panes(0.8, 2.55, 4.6), doors: doors(6.0, 2, 'dark', 0.8)}},
  ]);
}

export function buildZeeburgerdijk43Row(_w: number, _d: number, b: BuildingTools) {
  row(b, [[-3.97, 4.92], [4.35, 4.59], [12.67, 4.255], [20.99, 3.92], [29.45, 3.59]], HIGH, lowRoof(13.95), [
    {...O, foot: 4.35, bays: wide(0.7, 2.45, 4.6, 7.3), lucarnes: [{t: 2.5, flat: true}], tops: [attic([[6.05, 15.6], [8.3, 17.9]], [[7.35, 0.85]], [14.0, 15.35])], g: {windows: panes(0.7, 2.45, 4.6), doors: doors(6.25, 2, 'dark', 0.8)}},
    {...O, foot: 4.35, bays: wide(3.35, 5.45, 7.2, 0.8), lucarnes: [{t: 5.4, flat: true}], tops: [attic([[0, 17.9], [2.1, 15.6]], [[0.85, 0.85]], [13.85, 15.1])], pipe: 8.2, more: p => garage(p, 2.8, 7.8, 3.3, 'dark'), g: {doors: doors(0.75, 1, 'dark', 0.85)}},
    {...O, S: LOW, slope: lowRoof(13.8), foot: 3.85, bays: wide(1.0, 2.8, 4.9, 7.3), lucarnes: [{t: 1.9, flat: true}, {t: 7.3, flat: true}], more: p => { garage(p, 0.45, 3.35); garage(p, 4.2, 6.45); }, g: {doors: doors(7.0, 1, 'dark', 0.85)}},
    {...O, foot: 4.35, slope: lowRoof(14.2), bays: wide(3.1, 5.3, 7.1, 0.8), tops: [attic([[2.1, 17.25], [8.47, 17.25]], [[5.3, 1.4], [3.7, 0.62], [6.85, 0.62]], [14.45, 15.85], {n: 2, coping: TRIM})], more: p => { cap(3.1, 7.45, 17.35, 18.1)(p); garage(p, 1.45, 4.0, 3.2); garage(p, 4.85, 7.8, 3.2); }, g: {doors: doors(0.1, 1, 'dark', 0.85)}},
  ]);
}

export const ZEEBURGERDIJK: Record<string, (w: number, d: number, b: BuildingTools) => void> = {
  'zee-27-41': buildZeeburgerdijk27Row, 'zee-43-49': buildZeeburgerdijk43Row,
};
