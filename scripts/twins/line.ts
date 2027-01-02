/**
 * A house of about 1870 to 1910 as one line of the row kits (scripts/landmarks/amsterdam-1890-row.ts), made into one mesh for building
 * types: the pieces of the streets already built, for a house anywhere. Heights and places are read off its straightened photo.
 */
import {FLUSH} from './flush.ts';
import * as T from 'three';
import type {BuildingTools} from '../landmarks/cultural-builders';
import {all, cornice, loose, stripes, whiteBalcony, type Line, type Piece} from '../landmarks/amsterdam-1870-row';
import {F, fl, founded} from '../landmarks/amsterdam-1890-row';
import {BRICK, doors, TRIM, win, type Bay, type Head, type Oriel} from '../landmarks/amsterdam-1910-row';
import {archPoints, balcony, blockBody, rect, type Col, type Pt} from '../landmarks/amsterdam-1900/pieces';
import type {P2} from '../landmarks/hand-block-kit';
import type {Nominal} from '../../src/canalRecall/buildingTypes/runtime.ts';
import type {Roof} from '../landmarks/java-builder';
import type {Box, Paint} from './house.ts';
import {MeshBuilder, type Slot, type V3} from '../../src/canalRecall/buildingTypes/mesh.ts';

export interface LineHouse {/** the built house it starts from */ from?: Line; fromW?: number; /** that house with only its sizes changed */ sized?: Line; id: string; pand: string; W: number; /** the pavement and the house's left edge on the photo */ base: number; left?: number; deep?: number; /** how deep its white cornice is */ frieze?: number; line: Line; /** the wall along a side street, at the viewer's left (-1) or right (1) */ side?: {end: -1 | 1; line: Line}; tints?: Partial<Record<Col, string>>}
const SLOTS: Partial<Record<Col, Slot>> = {brick: 'brick', greyBrick: 'brick', gold: 'brick', blue: 'brick', red: 'door', ochre: 'paint', white: 'paint', concrete: 'paint', dark: 'paint', green: 'paint', frame: 'frame', bronze: 'door', stone: 'stone', slate: 'slate', copper: 'bitumen', pink: 'paint', canopyGlass: 'paint', voidLining: 'paint', glass: 'glass'};
const TINTS: Partial<Record<Col, string>> = {brick: '#7d5548', greyBrick: '#654a42', gold: '#8a5c48', blue: '#454c4c', red: '#8f1f2b', ochre: '#dfdbcd', white: '#d5cfbf', concrete: '#6d7478', dark: '#1f2422', green: '#2b2f2e', frame: '#e2dfd4', bronze: '#33302d', stone: '#a5a49c', slate: '#53565a', copper: '#5d5d5e', pink: '#8f8b80', canopyGlass: '#aab0ae', voidLining: '#2a2c2c', glass: '#46545c'};

/** White stones in the course over a window: one in the middle and one at each end, leaning outward. */
export const wedges = (ts: number[], heads: number[], w: number, h = 0.36, c: Col = TRIM): Piece => p => { for (const y of heads) for (const t of ts) for (const s of [-1, 0, 1]) { const x = t + s * w * 0.5; p.slab([[x - 0.08, y + 0.05], [x + 0.08, y + 0.05], [x + 0.11 + s * 0.09, y + 0.05 + h], [x - 0.11 + s * 0.09, y + 0.05 + h]], 0, s ? FLUSH : 0.045, c); } };
/** White ends and a key on the arch over a window. */
export const keys = (ts: number[], heads: number[], w: number, rise = 0.24, c: Col = TRIM): Piece => p => { for (const y of heads) for (const t of ts) { p.slab([[t - 0.09, y + rise], [t + 0.09, y + rise], [t + 0.12, y + rise + 0.3], [t - 0.12, y + rise + 0.3]], 0, 0.08, c); for (const s of [-1, 1]) { const x = t + s * w / 2, q: Pt[] = [[x - s * 0.06, y + 0.04], [x + s * 0.15, y - 0.06], [x + s * 0.23, y + 0.24], [x + s * 0.05, y + 0.3]]; p.slab(s > 0 ? q : q.reverse(), 0, FLUSH, c); } } };
/** How deep the doors stand behind the wall in an arched porch. */
const PORCH_D = 0.45;
/** Two front doors side by side in one arched porch: middle, width, top. The opening is real (`opens` keeps the wall out of it): doors painted on the wall looked flat (David, 1 January 2027). `floor`: how high they stand over the pavement. */
export const archPorch = (t: number, w: number, top: number, ring: Col = 'greyBrick', o: {leaf?: Col; floor?: number; /** two small round lights over the doors, not one fan */ eyes?: boolean} = {}): Piece => Object.assign(((p): void => { const spring = top - w * 0.42, B = -PORCH_D, y0 = o.floor ?? 0.14, l = t - w / 2, r = t + w / 2, leaf = o.leaf ?? 'dark', head = spring - 0.1, post: Col = 'green';
  const a = archPoints(t, w, spring, top), z = archPoints(t, w + 0.44, spring, top + 0.24);
  p.face([[l, 0.02], [r, 0.02], ...[...a].reverse()], [], B, post); p.box(l, r, 0, y0, B, 0.05, 'stone');
  // the sides and the underside of the arch, whole: the kit leaves out the left side of an opening it cuts for a Piece
  for (const [x, q] of [[l, 1], [r, -1]]) { const c: [number, number, number][] = [[x, y0, 0], [x, y0, B], [x, spring, B], [x, spring, 0]]; const [f, g, h, i] = q > 0 ? c : [...c].reverse(); p.quad(f, g, h, i, 'greyBrick'); }
  for (let i = 0; i + 1 < a.length; i++) { const [u, v] = a[i][0] < a[i + 1][0] ? [a[i], a[i + 1]] : [a[i + 1], a[i]]; p.quad([u[0], u[1], B], [v[0], v[1], B], [v[0], v[1], 0], [u[0], u[1], 0], 'greyBrick'); }
  for (const s of [-1, 1]) { const m = t + s * w * 0.24, d = w * 0.2; p.box(m - d, m + d, y0, head, B, B + 0.05, leaf); for (const [q, v] of [[0.06, 0.34], [0.42, 0.92]]) { const e = y0 + (head - y0) * q, f = y0 + (head - y0) * v; if (v > 0.5) p.face(rect(m - d + 0.1, m + d - 0.1, e, f), [], B + 0.056, 'glass'); else p.face(rect(m - d + 0.08, m + d - 0.08, e, f), [], B + 0.056, post); }
    p.face(o.eyes ? [[m - d, spring + 0.02], [m + d, spring + 0.02], ...[...archPoints(m, 2 * d, spring + 0.1, spring + w * 0.28)].reverse()] : rect(m - w * 0.17, m + w * 0.17, spring + 0.02, spring + w * 0.2), [], B + 0.02, 'glass'); }
  p.box(l, r, head, head + 0.07, B, B + 0.07, post);
  p.face([...a, ...[...z].reverse()], [], 0.03, ring); }) as Piece, {opens: [{t, w, sill: 0.02, spring: top - w * 0.42, crown: top}]});

/** A wide opening that `draw` fills itself, `depth` behind the wall: coach doors, a garage, a round-headed shop door. Anything a house keeps in its front stands in a real hole, never painted on the wall. */
export const inset = (t: number, w: number, y0: number, y1: number, draw: Piece, o: {depth?: number; /** how high its round head is */ rise?: number; cheek?: Col} = {}): Piece => Object.assign(((p, W): void => { const B = -(o.depth ?? 0.3), c = o.cheek ?? 'greyBrick', top = y1 - (o.rise ?? 0);
  for (const [x, q] of [[t - w / 2, 1], [t + w / 2, -1]]) { const k: [number, number, number][] = [[x, y0, 0], [x, y0, B], [x, top, B], [x, top, 0]]; const [f, g, h, i] = q > 0 ? k : [...k].reverse(); p.quad(f, g, h, i, c); }
  const a = o.rise ? archPoints(t, w, top, y1) : []; for (let i = 0; i + 1 < a.length; i++) { const [u, v] = a[i][0] < a[i + 1][0] ? [a[i], a[i + 1]] : [a[i + 1], a[i]]; p.quad([u[0], u[1], B], [v[0], v[1], B], [v[0], v[1], 0], [u[0], u[1], 0], c); }
  draw({box: (a: number, z: number, l: number, h: number, u: number, v: number, m: Col) => p.box(a, z, l, h, u + B, v + B, m), face: (r: Pt[], hs: Pt[][], u: number, m: Col) => p.face(r, hs, u + B, m), slab: (r: Pt[], u: number, v: number, m: Col, hs: Pt[][] = []) => p.slab(r, u + B, v + B, m, hs)} as unknown as Parameters<Piece>[0], W); }) as Piece, {opens: [{t, w, sill: y0, spring: y1 - (o.rise ?? 0) - 0.0002, crown: y1}]});

export function unitOfLine(d: LineHouse, mirror = false, {tint: brick, iron, leaf}: Paint = {}) {
  const mesh = new MeshBuilder(), D = d.deep ?? 11.5, v = new T.Vector3(), s = mirror ? -1 : 1;
  // the row kits paint a front door like the sashes or the ironwork, so a door colour goes by place: what lies inside a front door, but for the posts
  const inDoor: Box[] = leaf ? unitOfLine(d, mirror).entrances : [], isLeaf = (q: V3[]) => inDoor.some(([a, z, y0, y1]) => q.every(v => v[0] > a - 0.02 && v[0] < z + 0.02 && v[1] > y0 - 0.05 && v[1] < y1 + 0.05)) && Math.max(...q.map(v => v[0])) - Math.min(...q.map(v => v[0])) > 0.25;
  const add = (g0: T.BufferGeometry, c: Col) => {
    const g = g0.index ? g0.toNonIndexed() : g0, at = g.getAttribute('position'), slot = SLOTS[c], tint = brick && c === 'brick' ? brick : brick && c === 'greyBrick' ? shade(brick, 0.86) : (c === 'dark' && iron) || (c === 'bronze' && leaf) || (d.tints?.[c] ?? TINTS[c]);
    if (!slot || !tint) throw new Error(`${d.id}: no material for ${c}`);
    const pt = (i: number): V3 => { v.fromBufferAttribute(at, i); return [s * (v.x - d.W / 2), v.y, v.z + D / 2]; };
    for (let i = 0; i < at.count; i += 3) { const [a, b, q] = [pt(i), pt(i + 1), pt(i + 2)]; const look = {slot, tint: leaf && (c === 'dark' || c === 'green' || c === 'red') && isLeaf([a, b, q]) ? leaf : tint, measured: true};
      if (mirror) mesh.tri(look, a, q, b); else mesh.tri(look, a, b, q);
      // building types draw one side of a triangle, the row kits count on both: the cheeks of the openings get their back
      const cheek = (n: 0 | 2, face: number) => [a, b, q].every(r => { const o = face - Math.abs(r[n]); return o > -0.01 && o < 0.5; }) && Math.max(a[n], b[n], q[n]) - Math.min(a[n], b[n], q[n]) > 0.03;
      if (cheek(2, D / 2) && a[2] > 0 || d.side && cheek(0, d.W / 2)) { if (mirror) mesh.tri(look, a, b, q); else mesh.tri(look, a, q, b); } }
  };
  const tools = {add} as unknown as BuildingTools, bodyOf = (l: Line): Line => ({...l, deep: D});
  // the yards lie lower than the street
  const lay = (ends: [P2, P2], l: Line, W: number) => { const [[at, made]] = founded([[ends, bodyOf(l)]]); loose(tools, d.id, [at], [(made as (w: number) => Line)(W)]); };
  if (!d.side) lay([[0, 0], [d.W, 0]], d.line, d.W);
  else {
    const right = d.side.end > 0, {eaves, roof, lean} = d.line.slope ?? {eaves: d.line.e, roof: d.line.e + 0.35, lean: 1.3}, L = d.W;
    lay([[0, 0], [L, 0]], {...d.line, bare: true, ends: right ? [0, lean] : [lean, 0]}, L);
    lay(right ? [[L, 0], [L, -D]] : [[0, -D], [0, 0]], {...d.side.line, bare: true, slope: {eaves, roof, lean}, ends: right ? [lean, 0] : [0, lean]}, D);
    blockBody(tools, right ? [[0, 0], [L, 0], [L, -D], [0, -D]] : [[0, -D], [0, 0], [L, 0], [L, -D]], [0, 1], {eaves, roof, lean}, 'brick', 'copper');
  }
  // what is left of it beyond 140 m: its windows, its white cornice
  const far: NonNullable<Nominal['far']> = [], seen = (side: number, l: Line, W: number) => {
    const at = (t: number) => side ? -(side > 0 ? D / 2 - t : t - D / 2) : s * (t - W / 2), wall = side * s;
    const pane = (t: number, w: number, y0: number, y1: number) => far.push([wall, 1, at(t), w + 0.1, y0 - 0.05, y1 + 0.05], [wall, 0, at(t), w - 0.12, y0 + 0.06, y1 - 0.06]);
    for (const b of l.bays) l.S.forEach((q, i) => { if (!b.floors || b.floors.includes(i)) pane(b.t, b.w ?? 1.1, q.sill + (b.raise ?? 0), q.head); });
    for (const v of l.oriels ?? []) far.push([wall, 1, at(v.t), v.w, l.S[v.on[0]].sill - 0.6, l.S[v.on[v.on.length - 1]].head + 0.6]);
    for (const q of l.g.windows ?? []) pane(q.t, q.w, q.sill, q.head);
    if (l.g.paint && l.foot && l.g.col === 'white') far.unshift([wall, 1, at(W / 2), W, 0.9, l.foot]);
    if (d.frieze) far.push([wall, 1, at(W / 2), W, l.e - d.frieze, l.e]);
  };
  seen(0, d.line, d.W); if (d.side) seen(d.side.end, d.side.line, D);
  // the street wall's openings, for frontFaults.ts
  const l = d.line, mid = (t: number, w: number, y0: number, y1: number): Box => [s * (t - d.W / 2) - w / 2, s * (t - d.W / 2) + w / 2, y0, y1], top = l.doorTop ?? Math.min(3.05, (l.foot ?? 4) - 0.45), opens = (l.more?.opens ?? []).map(h => mid(h.t, h.w, h.sill, h.crown));
  const entrances = [...(l.g.doors ?? []).map(q => mid((q.t0 + q.t1) / 2, q.t1 - q.t0, 0.02, top)), ...opens.filter(q => q[2] < 0.6)];
  const openings = [...entrances, ...opens, ...(l.g.windows ?? []).map(q => mid(q.t, q.w, q.sill, q.head)), ...l.bays.flatMap(b => l.S.flatMap((q, i) => !b.floors || b.floors.includes(i) ? [mid(b.t, b.w ?? 1.1, q.sill + (b.raise ?? 0), q.head)] : []))];
  return {mesh, openings, entrances, nominal: {L0: d.W, W0: D, E0: d.line.e, far: far.map(q => q.map(v => +v.toFixed(2)) as typeof q)}};
}

/** Two houses that share one entry in the register, side by side as one model: the viewer's left one first. */
export function pairOfLines(left: LineHouse, right: LineHouse, mirror = false, paint: Paint = {}): ReturnType<typeof unitOfLine> {
  const W = left.W + right.W, s = mirror ? -1 : 1, mesh = new MeshBuilder(), far: NonNullable<Nominal['far']> = [], made = [left, right].map(d => unitOfLine(d, mirror, paint));
  made.forEach(({mesh: one, nominal}, i) => { const d = s * (i ? left.W / 2 : -right.W / 2);
    for (const [id, b] of one.mapped(([x, y, z]) => [x + d, y, z], n => n).buckets) { const to = mesh.buckets.get(id); if (!to) mesh.buckets.set(id, b); else for (const k of ['positions', 'normals', 'uvs'] as const) for (const v of b[k]) to[k].push(v); }
    for (const [wall, kind, at, ...rest] of nominal.far ?? []) far.push([wall, kind, +(at + d).toFixed(2), ...rest]); });
  const at = (k: 'openings' | 'entrances') => made.flatMap((q, i) => { const o = s * (i ? left.W / 2 : -right.W / 2); return q[k].map(([a, z, y0, y1]): Box => [a + o, z + o, y0, y1]); });
  return {mesh, openings: at('openings'), entrances: at('entrances'), nominal: {L0: W, W0: made[0].nominal.W0, E0: Math.max(...made.map(q => q.nominal.E0)), far}};
}

/** A black iron balcony along one or more windows. */
export const ironBalcony = (t: number, w: number, y: number): Piece => p => balcony(p, BRICK, {t, w, top: y, corbel: 'bracket', gap: 0.24});
/** A round window in a white ring. */
export const roundWindow = (t: number, y: number, r: number): Piece => p => { const ring = (q: number): Pt[] => Array.from({length: 16}, (_, i): Pt => { const u = Math.PI * i / 8; return [t + Math.cos(u) * q, y + Math.sin(u) * q]; }); p.face(ring(r + 0.12), [], 0.02, TRIM); p.face(ring(r), [], 0.035, 'glass'); };
/** A white strip of wall round a window over several storeys: its two posts and what lies between the windows. */
export const whiteBay = (t: number, w: number, y0: number, y1: number, glass: [number, number][], light = 1.16): Piece => p => { const a = t - w / 2, z = t + w / 2, holes = glass.map(([s, h]): Pt[] => rect(t - light / 2, t + light / 2, Math.max(s, y0 + 0.06), Math.min(h, y1 - 0.06))); p.slab(rect(a, z, y0, y1), 0, 0.1, TRIM, holes); };
/** A strip up the edge of a front: smooth white plaster, or blocks of brick with a groove between them. The Nassaukade's strips were first drawn as the stepped corner stones of `quoins`, which stop dead where the next house's ground storey begins (David, 28 December 2026): look at the photo for steps before using those. */
export const strips = (ts: number[], y0: number, y1: number, c: Col = TRIM, w = 0.6, every = 0): Piece => (p, W) => { for (const t of ts) { const a = Math.max(0, t - w / 2), z = Math.min(W, t + w / 2), n = every ? Math.round((y1 - y0) / every) : 1, h = (y1 - y0) / n; for (let i = 0; i < n; i++) p.box(a, z, y0 + i * h, y0 + (i + 1) * h - (every ? 0.05 : 0), 0, 0.07, c); } };
/** Letters of five by seven dots, a row a digit in base 32, for the few signs a house without a live shop still carries. */
const LETTERS: Record<string, number[]> = {'&': [12, 18, 20, 8, 21, 18, 13], A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], F: [31, 16, 16, 30, 16, 16, 16], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14], Y: [17, 17, 10, 4, 4, 4, 4], D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31], N: [17, 25, 21, 21, 19, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14], "'": [4, 4, 0, 0, 0, 0, 0], ' ': [0, 0, 0, 0, 0, 0, 0]};
/** A name on a board: its middle, foot, height, how far out. A board without a name reads as a black box (David, 1 January 2027). */
export const sign = (name: string, t: number, y: number, h: number, out: number, c: Col = TRIM): Piece => p => { const u = h / 7, v = u * 0.85, W = name.length * 6 * v - v; [...name].forEach((ch, i) => { const g = LETTERS[ch]; if (!g) throw new Error(`no letter ${ch}`); g.forEach((row, r) => { for (let b = 0; b < 5; b++) { if (!(row >> (4 - b) & 1) || b && row >> (5 - b) & 1) continue; let n = 1; while (b + n < 5 && row >> (4 - b - n) & 1) n++; const a = t - W / 2 + (i * 6 + b) * v; p.face(rect(a, a + n * v, y + h - (r + 1) * u, y + h - r * u), [], out, c); } }); }); };
/** Courses over the whole front that stop at these openings, [middle, width]. */
export const coursesPast = (ys: number[], clear: [number, number][], c: Col = TRIM, h = 0.16, out = 0.05, from = 0): Piece => (p, W) => { for (const y of ys) { let a = from; for (const [q, r] of [...clear.map(([t, w]) => [t - w / 2, t + w / 2]), [W, W]].sort((u, v) => u[0] - v[0])) { if (q - a > 0.05) p.box(a, q, y, y + h, 0, out, c); a = Math.max(a, r); } } };
/** One white key over the middle of a window. */
export const key = (ts: number[], heads: number[], h = 0.34): Piece => p => { for (const y of heads) for (const t of ts) p.slab([[t - 0.08, y], [t + 0.08, y], [t + 0.12, y + h], [t - 0.12, y + h]], 0, 0.09, TRIM); };
/** Stone steps up to a front door: from, to and how high. */
export const steps = (a: number, z: number, h: number): Piece => p => { const n = Math.max(2, Math.round(h / 0.2)); for (let i = 0; i < n; i++) p.box(a, z, 0, h * (n - i) / n, 0.02 + 0.13 * i, 0.02 + 0.13 * (i + 1), 'stone'); };
/** Barred windows in a stone foot. */
export const cellars = (ts: number[], y0: number, y1: number, w = 0.95): Piece => p => { for (const t of ts) { p.face(rect(t - w / 2 - 0.07, t + w / 2 + 0.07, y0 - 0.07, y1 + 0.07), [], 0.1, TRIM); p.face(rect(t - w / 2, t + w / 2, y0, y1), [], 0.115, 'green'); } };
/** The lines and panels of a deep white frieze under the edge `e`. */
export const frieze = (e: number, h: number): Piece => (p, W) => { p.box(0.05, W - 0.05, e - 0.76, e - 0.72, 0.08, 0.1, 'pink'); if (h > 1.05) { const n = Math.max(2, Math.round(W / 1.9)), q = W / n; for (let i = 0; i < n; i++) for (const y of [e - h + 0.2, e - 0.84]) p.box(q * i + 0.22, q * (i + 1) - 0.22, y, y + 0.03, 0.08, 0.1, 'pink'); } };
/** Grooves in a plastered ground storey. */
export const grooves = (y0: number, y1: number, clear: [number, number][]): Piece => (p, W) => { for (let y = y0; y < y1 - 0.1; y += 0.42) { let a = 0.08; for (const [q, r] of [...clear].sort((m, n) => m[0] - n[0])) { if (q - a > 0.12) p.box(a, q, y, y + 0.03, 0.03, 0.045, 'pink'); a = Math.max(a, r); } if (W - 0.08 - a > 0.12) p.box(a, W - 0.08, y, y + 0.03, 0.03, 0.045, 'pink'); } };

type Span = [number, number];
/** A front as read off its straightened photo, in the photo's own metres. */
export interface Read {
  /** the house's left edge and the pavement on the photo */ at: Span; W: number;
  /** sill and head of each storey's windows, their middles and width, the roof edge */ s: Span[]; t: number[]; w?: number; e: number;
  /** balcony doors: which window, on which storeys, how wide the balcony; iron, white, or only the doors */ door?: {i: number; on: number[]; wide?: number; kind?: 'iron' | 'white' | 'none'};
  heads?: Head[]; /** the white cornice's depth and the spacing of its blocks */ h?: number; gap?: number; /** how far the roof rises over the edge */ up?: number;
  /** gables and dormers over a middle */ r?: [Roof, number][]; gutter?: Line['gutter']; dormers?: number[]; tops?: (x: (t: number) => number, y: (h: number) => number) => NonNullable<Line['tops']>;
  /** white keys or wedges over the windows, on these storeys */ keys?: number[]; wedges?: number[]; /** white courses between the windows */ bands?: number[];
  /** the top of the ground storey, its colour, front doors [left edge, how many, width], windows [middle, width, sill, head], a double door in an arch [middle, width, top] */
  foot: number; paint?: Col; leaf?: Col; doors?: [number, number, number][]; g?: [number, number, number, number][]; porch?: [number, number, number]; /** the arch round the porch, brick by default */ ring?: Col; /** two small round lights over the porch's doors */ eyes?: boolean; doorTop?: number; /** a stone foot up to here, with these cellar windows */ plinth?: number; cellar?: number[]; /** how high its front door stands over the pavement */ stoop?: number;
  more?: (x: (t: number) => number, y: (h: number) => number) => Piece[]; oriels?: Oriel[]; bays?: Partial<Bay>[]; look?: Partial<Line>;
}
export function read(id: string, pand: string, brick: string, o: Read, tints: LineHouse['tints'] = {}): LineHouse {
  const x = (t: number) => +(t - o.at[0]).toFixed(3), y = (h: number) => +(h - o.at[1]).toFixed(3), w = o.w ?? 1.1, S = fl(o.s.map(([a, z]): Span => [y(a), y(z)]), 0.5), ts = o.t.map(x), d = o.door, foot = y(o.foot);
  const bays = ts.flatMap((t, i): Bay[] => { const base = {t, w, ...o.bays?.[i]}; if (!d || d.i !== i || d.kind === 'none') return [base]; const rest = S.map((_, n) => n).filter(n => !d.on.includes(n)); return [{...base, w: w - 0.05, raise: -0.45, floors: d.on}, ...(rest.length ? [{...base, floors: rest}] : [])]; });
  const heads = o.heads ?? S.map((): Head => 'arch'), rise = (i: number) => heads[i] === 'arch' ? 0.24 : 0, clear: Span[] = [...(o.g ?? []).map(([t, q]): Span => [x(t) - q / 2 - 0.1, x(t) + q / 2 + 0.1]), ...(o.doors ?? []).map(([t, n, q]): Span => [x(t) - 0.12, x(t) + n * (q + 0.08) + 0.08]), ...(o.porch ? [[x(o.porch[0]) - o.porch[1] / 2 - 0.25, x(o.porch[0]) + o.porch[1] / 2 + 0.25] as Span] : [])].sort((a, z) => a[0] - z[0]);
  const between = (y0: number, y1: number, out: number, c: Col): Piece => (p, W) => { let a = 0; for (const [q, r] of [...clear, [W, W] as Span]) { if (q - a > 0.05) p.box(a, q, y0, y1, 0, out, c); a = Math.max(a, r); } };
  const low = (o.g ?? []).length ? Math.min(...(o.g ?? []).map(q => y(q[2]))) - 0.12 : 1, plinth = o.plinth === undefined ? undefined : Math.min(y(o.plinth), low), doorSpans = [...(o.doors ?? []).map(([t, n, q]): Span => [x(t) - 0.08, x(t) + n * (q + 0.08)]), ...(o.porch ? [[x(o.porch[0]) - o.porch[1] / 2 - 0.02, x(o.porch[0]) + o.porch[1] / 2 + 0.02] as Span] : [])].sort((a, z) => a[0] - z[0]);
  const stone: Piece = (p, W) => { let a = 0; for (const [q, r] of [...doorSpans, [W, W] as Span]) { if (q - a > 0.05) p.box(a, q, 0, plinth!, 0, 0.09, 'stone'); a = Math.max(a, r); } };
  const parts: Piece[] = [
    ...(o.h ? [cornice(y(o.e), o.h, o.gap ?? 0.45), frieze(y(o.e), o.h)] : []),
    ...(d && d.kind !== 'none' ? d.on.map(n => (d.kind === 'white' ? whiteBalcony : ironBalcony)(ts[d.i], d.wide ?? 2, S[n].floor)) : []),
    ...(o.keys ?? []).map(n => key(ts, [S[n].head + (rise(n) ? 0.12 : 0)])), ...(o.wedges ?? []).map(n => wedges(ts, [S[n].head + rise(n)], w)),
    ...(o.bands ? [...(o.bands.some(b => b > o.foot) ? [stripes(ts, o.bands.filter(b => b > o.foot).map(y), w + 0.3)] : []), ...o.bands.filter(b => b <= o.foot).map(b => between(y(b), y(b) + 0.16, 0.05, TRIM))] : []),
    ...(plinth ? [stone] : []), ...(o.cellar && plinth ? [cellars(o.cellar.map(x), 0.35, Math.min(1.25, plinth - 0.2))] : []),
    ...(o.paint === 'white' ? [grooves((plinth ?? 0.3) + 0.35, foot - 0.2, clear)] : []),
    // a painted ground storey has no brick over its windows
    ...(o.paint ? [((p) => { for (const [t, q, , z] of o.g ?? []) p.box(x(t) - q / 2 - 0.12, x(t) + q / 2 + 0.12, y(z) + 0.02, Math.min(y(z) + 0.3, foot), 0, 0.055, o.paint!); }) as Piece] : []),
    ...(o.porch ? [archPorch(x(o.porch[0]), o.porch[1], y(o.porch[2]), o.ring ?? 'greyBrick', {leaf: o.leaf, eyes: o.eyes, floor: plinth && plinth > 1.0 ? o.stoop ?? Math.min(0.5, plinth - 0.35) : undefined})] : []), ...(plinth && plinth > 1.0 ? doorSpans.map(([q, r]) => steps(q, r, o.stoop ?? Math.min(0.5, plinth - 0.35))) : []), ...(o.more?.(x, y) ?? []),
  ];
  const line = F(S, y(o.e), bays, {...(o.paint ? {paint: [[0.03, o.W - 0.03]], col: o.paint} : {}), doors: (o.doors ?? []).flatMap(([t, n, q]) => doors(x(t), n, o.leaf ?? 'dark', q)), windows: (o.g ?? []).map(([t, q, a, z]) => win(x(t), q, y(a), y(z)))}, {
    heads, gutter: o.gutter ?? 'coping', foot, up: o.up ?? 0.5, iron: 0.24, r: (o.r ?? []).map(([f, m]): [Roof, number] => [f, x(m)]), ...(o.doorTop ? {doorTop: y(o.doorTop)} : {}), ...(o.dormers ? {dormers: o.dormers.map(x)} : {}), ...(o.tops ? {tops: o.tops(x, y)} : {}), ...(o.oriels ? {oriels: o.oriels.map(v => ({...v, t: x(v.t)}))} : {}), more: all(...parts), ...o.look});
  return {id, pand, W: o.W, base: o.at[1], left: o.at[0], frieze: o.h, line, tints: {brick, greyBrick: shade(brick, 0.86), ...tints}};
}
/** A brick as the game has to be given it: photos in the evening sun are redder than the wall. */
export const brown = (c: string, f = 0.38) => { const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), l = 0.3 * v[0] + 0.55 * v[1] + 0.15 * v[2]; return '#' + v.map(q => Math.round(q + (l - q) * f).toString(16).padStart(2, '0')).join(''); };
export const shade = (c: string, f: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');
