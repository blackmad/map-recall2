/**
 * SALT, Danzigerbocht 39 (BAG pand 0363100012250251, 2018): five storeys of light concrete frames, six square bays a side, each with one
 * big window divided its own way, a few bays left as sunk concrete panels (one carries the building's name) and slatted car park
 * openings along the pavement. The south-east side steps down to a terrace and a low garage. Read from straightened Gemeente Amsterdam
 * panoramas of 2021-2025 (CC BY 4.0) with 3DBAG heights; replaces a shell with blank walls (David, 2026-12-25: "more houthavens yes").
 */
import type {BuildingTools} from './cultural-builders';
import {beginParts, buildMass, endParts, front, placer, plot, spacedLetters, type Design, type Item} from './newbuild-kit';
import source from './danzigerbocht-39-footprints.json';

const P = plot([-754.15, 352.1], [-726.5, 363.6]), W = 29.94, D = 30.05, STEP = W / 6;
const ROWS: [number, number][] = [[0.4, 2.95], [4.1, 7.3], [8.6, 11.8], [13.05, 16.25], [17.5, 20.4]];
/** The four ways a window is divided, dealt out as on the photographs: a grid, tall panes, one sheet, a cross. */
const PANES: Partial<Item>[] = [{cols: 4, bars: [0.34, 0.67]}, {cols: 3}, {cols: 4, bars: [0.34, 0.67]}, {cols: 1}, {cols: 2, bars: [0.5]}];
type Bay = 'w' | 'p' | 'G' | 'd';
const frames = (n: number, plan: string[], from = 0, seed = 0): Design => ({wall: 'concrete', floors: [0], cols: [], frame: 'dark', edge: 0.09, depth: 0.32, panel: 'stone', gate: 'dark', coping: [0.14, 0.05, 'stone'],
  items: plan.flatMap((row, r) => [...row].slice(0, n).flatMap((s, k): Item[] => {
    const t = STEP * (k + 0.5), y = ROWS[r], how = PANES[(k * 2 + r * 3 + seed) % 5]; if (y[0] < from) return [];
    const kind = s as Bay | '.';
    return kind === '.' ? [] : kind === 'w' ? [{t, w: 3.55, y, ...how}] : kind === 'G' ? [{t, w: 3.55, y, kind: 'gate'}] : kind === 'd' ? [{t, w: 3.4, y: [0.08, 2.95], kind: 'door', c: 'glass', cols: 3}] : [{t, w: 3.75, y: [y[0] - 0.05, y[1] + 0.05], kind: 'panel'}];
  }))});
const NE = frames(6, ['Gpdwww', 'wpwwww', 'pwwwww', 'pwwwww', 'wwwwww']), NW = frames(6, ['wGGGGG', 'wwwwww', 'wwwwww', 'wwwwww', 'wwwwww'], 0, 1);
const SW = frames(6, ['......', '......', 'wwww..', 'wwww..', 'wwww..'], 0, 2);
const narrow = (ts: number[], w: number, rows: [number, number][], ground: 'gate' | 'none' = 'none'): Design => ({wall: 'concrete', floors: [0], cols: [], frame: 'dark', depth: 0.32, gate: 'dark', items: [
  ...rows.flatMap(y => ts.map((t): Item => ({t, w, y, cols: 2, bars: [0.5]}))), ...(ground === 'gate' ? ts.map((t): Item => ({t, w, y: ROWS[0], kind: 'gate'})) : [])]});

export function buildDanzigerbocht39(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor); beginParts();
  buildMass(b, at, {ring: [P(20.9, 0), P(W, 0), P(W, D), P(0, D), P(0, 10), P(20.9, 10)], top: 21.5, c: 'concrete', roof: 'slate', walls: [
    narrow([2.4, 6.7], 2.6, ROWS.slice(1), 'gate'), NE, NW, SW, {d: {...frames(4, ['....', '....', '....', '....', 'wwww']), coping: undefined}, from: 16.9}, {d: narrow([2.4, 7.2], 2.8, ROWS.slice(1)), from: 3.9}]});
  buildMass(b, at, {ring: [P(0, 6.6), P(20.9, 6.6), P(20.9, 10), P(0, 10)], top: 16.9, c: 'concrete', walls: [{d: frames(4, ['....', 'wwww', 'wwww', 'wwww'], 3.9, 3), from: 3.9}, 'none', 'none', 'plain']});
  buildMass(b, at, {ring: [P(0, 0), P(20.9, 0), P(20.9, 6.6), P(0, 6.6)], top: 3.9, c: 'concrete', walls: [frames(4, ['GGGG']), 'none', 'none', narrow([3.3], 3, [], 'gate')]});
  // the name, one letter to each quarter of its panel
  const F = front(at, P(W, 0), P(W, D));
  for (const [s, t, y] of [['S', 6.65, 5.95], ['A', 8.4, 5.95], ['L', 6.65, 4.35], ['T', 8.4, 4.35]] as [string, number, number][]) spacedLetters(b, F, s, t, y, 1.05, 1, 1, 'dark', -0.07);
  endParts(b);
}
