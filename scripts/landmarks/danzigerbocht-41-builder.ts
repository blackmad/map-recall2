/**
 * DANZIGERBOCHT 41 (BAG pand 0363100012249736, 2018): a plinth of near-black ribbed brick two storeys high with glass strips and folding
 * gates cut in it, and on it light glass floors set back behind white rails under thin white roofs, one floor on the south-east half round a
 * patio, two on the other. Read from straightened Gemeente Amsterdam panoramas of 2021-2025 (CC BY 4.0) with 3DBAG heights; replaces a
 * shell with blank street walls. The tenant's name is left out, the house number stays.
 */
import type {BuildingTools} from './cultural-builders';
import {beginParts, buildMass, deck, endParts, front, placer, plot, ribs, slab, spacedLetters, type Design, type Item} from './newbuild-kit';
import source from './danzigerbocht-41-footprints.json';

const Q = plot([-719.61, 329.43], [-738.1, 352.44]), T = 29.52, V = 51.1, BASE = 7.1;
/** A plinth wall: `glass` strips and `gates` of ribbed steel as [middle, width]; the brick between them has upright ribs. */
export const plinth = (top: number, glass: [number, number][], gates: [number, number][], more: Item[] = []): Design => {
  const items: Item[] = [...glass.map(([t, w]): Item => ({t, w, y: [0.25, top - 0.35], cols: Math.max(2, Math.round(w / 1.3)), bars: [0.38, 0.72]})), ...gates.map(([t, w]): Item => ({t, w, y: [0.06, Math.min(top - 1.6, 5.2)], kind: 'panel', c: 'dark'})), ...more];
  return {wall: 'brick', floors: [0], cols: [], frame: 'dark', edge: 0.09, depth: 0.3, coping: [0.12, 0.05, 'dark'], items,
    extra: (b, F) => ribs(b, F, 0.05, F.len - 0.05, 0.05, top - 0.14, 0.62, 0.12, 0.06, 'blue', items.map(i => [i.t - i.w / 2, i.t + i.w / 2, i.y[0], i.y[1]] as [number, number, number, number]))};
};
/** A floor that is all glass: wide openings with slim light mullions. */
export const glazed = (L: number, y0: number, y1: number): Design => {
  const n = Math.max(1, Math.round(L / 4.4)), s = L / n;
  return {wall: 'stone', floors: [0], cols: [], frame: 'white', edge: 0.07, depth: 0.1, items: Array.from({length: n}, (_, k): Item => ({t: s * (k + 0.5), w: s - 0.22, y: [y0 + 0.16, y1 - 0.3], cols: Math.max(2, Math.round(s / 1.5)), ...(k % 3 === 1 ? {bars: [0.78]} : {})}))};
};

export function buildDanzigerbocht41(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor); beginParts();
  buildMass(b, at, {ring: slab(Q, 0, T, 0, V), top: BASE, c: 'brick', walls: [
    plinth(BASE, [[7.4, 3.2]], [[3.6, 3.9], [21.6, 3.9]]), plinth(BASE, [[6, 5], [19, 5], [32, 5], [45, 5]], [[12.5, 3.9], [25.5, 3.9], [38.5, 3.9]]),
    plinth(BASE, [[7, 5], [17, 3.2]], [[12.3, 3.9], [23.5, 3.9]]), plinth(BASE, [[4, 5.5], [19.5, 5], [31, 5], [47, 5.5]], [[11.5, 3.9], [25.3, 3.9], [39, 3.9]])]});
  const floor = (t0: number, t1: number, v0: number, v1: number, y0: number, y1: number, inner = false) => { const r = slab(Q, t0, t1, v0, v1); buildMass(b, at, {ring: r, y0: y0 - 0.02, top: y1, c: 'stone', roof: 'stone', walls: [glazed(t1 - t0, y0, y1), inner ? 'none' : glazed(v1 - v0, y0, y1), glazed(t1 - t0, y0, y1), glazed(v1 - v0, y0, y1)]}); };
  floor(3.4, 12.4, 1.5, 19, BASE, 10.25, true); floor(3.4, 12.4, 32.7, V - 1.5, BASE, 10.25, true); floor(12.4, T - 1.3, 1.5, V - 1.5, BASE, 10.25); floor(13.9, T - 1.3, 1.5, V - 1.5, 10.85, 14.15);
  const R = {rail: 'bars' as const, railC: 'stone' as const, h: 1, step: 0.3};
  // the terrace on the plinth, the white roofs with the patio left open, the balcony round the top floor
  deck(b, at, slab(Q, 0.12, T - 0.12, 0.12, V - 0.12), BASE - 0.05, BASE + 0.07, 'stone', R);
  deck(b, at, slab(Q, 0, 12.6, 0, 19.2), 10.25, 10.85, 'stone'); deck(b, at, slab(Q, 0, 12.6, 32.5, V), 10.25, 10.85, 'stone'); deck(b, at, slab(Q, 0, 3.9, 19.2, 32.5), 10.25, 10.85, 'stone');
  deck(b, at, slab(Q, 12.6, T, 0, V), 10.25, 10.85, 'stone', {...R, edges: [0, 1, 2]});
  deck(b, at, slab(Q, 12.3, T + 0.2, -0.3, V + 0.3), 14.15, 14.75, 'stone', {roof: 'slate'});
  spacedLetters(b, front(at, Q(0, 0), Q(T, 0)), '41', 3.1, 5.45, 1.3, 0.95, 1, 'gold', 0.05);
  endParts(b);
}
