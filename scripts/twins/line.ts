/**
 * A house of about 1870 to 1910 as one line of the row kits (scripts/landmarks/amsterdam-1890-row.ts), made into one mesh for building
 * types: the pieces of the streets already built, for a house anywhere. Heights and places are read off its straightened photo.
 */
import * as T from 'three';
import type {BuildingTools} from '../landmarks/cultural-builders';
import {loose, type Line, type Piece} from '../landmarks/amsterdam-1870-row';
import {TRIM, type Col} from '../landmarks/amsterdam-1910-row';
import type {Pt} from '../landmarks/amsterdam-1900/pieces';
import {archPoints} from '../landmarks/amsterdam-1900/pieces';
import {MeshBuilder, type Slot, type V3} from '../../src/canalRecall/buildingTypes/mesh.ts';

export interface LineHouse {/** the built house it starts from */ from?: Line; fromW?: number; /** that house with only its sizes changed */ sized?: Line; id: string; pand: string; W: number; /** the pavement and the house's left edge on the photo */ base: number; left?: number; deep?: number; line: Line; tints?: Partial<Record<Col, string>>}
const SLOTS: Partial<Record<Col, Slot>> = {brick: 'brick', greyBrick: 'brick', gold: 'brick', blue: 'brick', red: 'door', ochre: 'paint', white: 'paint', concrete: 'paint', dark: 'paint', green: 'paint', frame: 'frame', bronze: 'door', stone: 'stone', slate: 'slate', copper: 'bitumen', pink: 'paint', canopyGlass: 'paint', voidLining: 'paint', glass: 'glass'};
const TINTS: Partial<Record<Col, string>> = {brick: '#7d5548', greyBrick: '#654a42', gold: '#8a5c48', blue: '#454c4c', red: '#8f1f2b', ochre: '#dfdbcd', white: '#d5cfbf', concrete: '#6d7478', dark: '#1f2422', green: '#2b2f2e', frame: '#e2dfd4', bronze: '#33302d', stone: '#a5a49c', slate: '#53565a', copper: '#5d5d5e', pink: '#8f8b80', canopyGlass: '#aab0ae', voidLining: '#2a2c2c', glass: '#46545c'};

/** White stones in the course over a window: one in the middle and one at each end, leaning outward. */
export const wedges = (ts: number[], heads: number[], w: number, h = 0.36, c: Col = TRIM): Piece => p => { for (const y of heads) for (const t of ts) for (const s of [-1, 0, 1]) { const x = t + s * w * 0.5; p.slab([[x - 0.08, y + 0.05], [x + 0.08, y + 0.05], [x + 0.11 + s * 0.09, y + 0.05 + h], [x - 0.11 + s * 0.09, y + 0.05 + h]], 0, 0.045, c); } };
/** White ends and a key on the arch over a window. */
export const keys = (ts: number[], heads: number[], w: number, rise = 0.24, c: Col = TRIM): Piece => p => { for (const y of heads) for (const t of ts) { p.slab([[t - 0.09, y + rise], [t + 0.09, y + rise], [t + 0.12, y + rise + 0.3], [t - 0.12, y + rise + 0.3]], 0, 0.08, c); for (const s of [-1, 1]) { const x = t + s * w / 2, q: Pt[] = [[x - s * 0.06, y + 0.04], [x + s * 0.15, y - 0.06], [x + s * 0.23, y + 0.24], [x + s * 0.05, y + 0.3]]; p.slab(s > 0 ? q : q.reverse(), 0, 0.045, c); } } };
/** Front doors side by side in one arched porch: middle, width, top. */
export const archPorch = (t: number, w: number, top: number, ring: Col = 'greyBrick'): Piece => p => { const spring = top - w * 0.42;
  p.face([[t - w / 2, 0.02], [t + w / 2, 0.02], ...archPoints(t, w, spring, top).reverse()], [], 0.02, 'green'); for (const s of [-1, 1]) { const m = t + s * w * 0.24; p.box(m - w * 0.2, m + w * 0.2, 0.15, spring - 0.1, 0.02, 0.05, 'dark'); p.face([[m - w * 0.17, spring + 0.02], [m + w * 0.17, spring + 0.02], [m + w * 0.17, spring + w * 0.2], [m - w * 0.17, spring + w * 0.2]], [], 0.03, 'glass'); }
  const a = archPoints(t, w, spring, top), z = archPoints(t, w + 0.44, spring, top + 0.24); for (let i = 0; i + 1 < a.length; i++) p.slab([a[i], a[i + 1], z[i + 1], z[i]], 0, 0.05, ring); };

export function unitOfLine(d: LineHouse, mirror = false) {
  const mesh = new MeshBuilder(), D = d.deep ?? 11.5, v = new T.Vector3(), s = mirror ? -1 : 1;
  const add = (g0: T.BufferGeometry, c: Col) => {
    const g = g0.index ? g0.toNonIndexed() : g0, at = g.getAttribute('position'), slot = SLOTS[c], tint = d.tints?.[c] ?? TINTS[c];
    if (!slot || !tint) throw new Error(`${d.id}: no material for ${c}`);
    const pt = (i: number): V3 => { v.fromBufferAttribute(at, i); return [s * (v.x - d.W / 2), v.y, v.z + D / 2]; };
    for (let i = 0; i < at.count; i += 3) { const [a, b, q] = [pt(i), pt(i + 1), pt(i + 2)]; if (mirror) mesh.tri({slot, tint, measured: true}, a, q, b); else mesh.tri({slot, tint, measured: true}, a, b, q); }
  };
  loose({add} as unknown as BuildingTools, d.id, [[[0, 0], [d.W, 0]]], [{...d.line, deep: D}]);
  return {mesh, nominal: {L0: d.W, W0: D, E0: d.line.e}};
}
