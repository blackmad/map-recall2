/**
 * Pieces for the houses of the Roemer Visscherstraat (1890s): curved openings, striped brick, turned posts, and parts that stand
 * forward or at a slant, each drawn in its own plane. The seven country houses there (numbers 20 to 30A) are a landmark model.
 */
import * as T from 'three';
import type {BuildingTools} from '../../landmarks/cultural-builders';
import {FRAME, House, rect, SILL, type Col, type Design, type Pt} from '../house.ts';

type V = [number, number, number];
type S = [number, number];
const visscher = (o: Omit<Design, 'left'> & {left?: number}): Design => ({left: 0.5, ...o, id: `visscher-${o.id}`, from: `0363100012${o.from}`});

/* ---- pieces ---- */
/** Points on a circle from angle `a` to `b` (degrees, 0 is right, 90 is up). */
export const arc = (t: number, y: number, r: number, a: number, b: number, n: number, k = 1): Pt[] => Array.from({length: n + 1}, (_, i): Pt => { const u = (a + (b - a) * i / n) * Math.PI / 180; return [t + r * Math.cos(u), y + r * k * Math.sin(u)]; });
/** A band along a curve: pieces between it and the same curve further out, in these colours by turns. */
export const along = (h: House, a: Pt[], b: Pt[], out: number, cs: Col[], from = 0) => { for (let i = 0; i + 1 < a.length; i++) { const q: Pt[] = [a[i], b[i], b[i + 1], a[i + 1]], area = q.reduce((v, p, k) => { const n = q[(k + 1) % 4]; return v + p[0] * n[1] - n[0] * p[1]; }, 0), c = cs[i % cs.length]; const g = area > 0 ? q : [...q].reverse(); if (out > 0.025) h.p.slab(g, from, out, c); else h.p.face(g, [], out, c); } };
export const halo = (h: House, t: number, y: number, r: number, R: number, a: number, b: number, n: number, out: number, cs: Col[], from = 0) => along(h, arc(t, y, r, a, b, n), arc(t, y, R, a, b, n), out, cs, from);
/** An opening under any curve: glass, and a frame along its edge. The curve runs from the right foot to the left. */
export const light = (h: House, a: number, z: number, y0: number, top: Pt[], o: {frame?: Col; f?: number; posts?: number[]; bars?: number[]; fill?: Col; deep?: number; sill?: Col | false} = {}) => {
  const ring: Pt[] = [[a, y0], [z, y0], ...top], D = o.deep ?? 0.2, c = o.frame ?? FRAME, f = o.f ?? 0.07, t = (a + z) / 2, cy = Math.min(...top.map(v => v[1])), inner = top.map(([x, y]): Pt => { const d = Math.hypot(x - t, y - cy) || 1; return [x - (x - t) / d * f, y - (y - cy) / d * f]; });
  h.hole(ring); h.p.face(ring, [], -D, o.fill ?? 'glass'); along(h, top, inner, -D + 0.07, [c], -D);
  for (const x of [a, z - f]) h.p.box(x, x + f, y0, cy, -D, -D + 0.07, c); h.p.box(a, z, y0, y0 + f, -D, -D + 0.07, c);
  const roof = (x: number) => { for (let i = 0; i + 1 < top.length; i++) { const [p, q] = [top[i], top[i + 1]]; if (Math.min(p[0], q[0]) <= x && x <= Math.max(p[0], q[0]) && Math.abs(p[0] - q[0]) > 1e-6 && Math.max(p[1], q[1]) > cy + 0.01) return p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]); } return Math.max(...top.map(v => v[1])); };
  for (const x of o.posts ?? []) h.p.box(x - f / 2, x + f / 2, y0, roof(x) - 0.02, -D, -D + 0.06, c);
  for (const y of o.bars ?? []) { const xs = ring.map((p, i) => [p, ring[(i + 1) % ring.length]] as const).filter(([p, q]) => (p[1] - y) * (q[1] - y) < 0).map(([p, q]) => p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1])); h.p.box(Math.min(...xs), Math.max(...xs), y - f / 2, y + f / 2, -D, -D + 0.065, c); }
  if (o.sill !== false) h.box(a - 0.06, z + 0.06, y0 - 0.1, y0, 0.07, o.sill ?? SILL);
};
/** Courses of another brick, level with the wall, that stop at every opening as it stands at that height. */
export const bands = (h: House, l: number, r: number, ys: number[], H: number, c: Col, skip: Pt[][] = []) => { for (const y of ys) {
  const cut: Pt[] = [...h.holes, ...skip].map(q => { const xs: number[] = []; for (const v of [y + 0.01, y + H / 2, y + H - 0.01]) q.forEach((p, i) => { const n = q[(i + 1) % q.length]; if ((p[1] - v) * (n[1] - v) <= 0 && p[1] !== n[1]) xs.push(p[0] + (n[0] - p[0]) * (v - p[1]) / (n[1] - p[1])); }); return [Math.min(...xs), Math.max(...xs)] as Pt; }).filter(q => Number.isFinite(q[0])).sort((a, b) => a[0] - b[0]);
  let a = l; for (const [q, n] of [...cut, [r, r] as Pt]) { const z = Math.min(q, r); if (z - a > 0.03) h.p.face(rect(a, z, y, y + H), [], 0.012, c); a = Math.max(a, n); } } };
/** A turned shape about an upright axis: [radius, height] from foot to top. */
export const turned = (h: House, t: number, o: number, prof: Pt[], n: number, c: Col, turn = 0.5) => { const at = (r: number, y: number, k: number): V => { const a = 2 * Math.PI * (k + turn) / n; return [t + r * Math.sin(a), y, o + r * Math.cos(a)]; }, pts: V[] = []; for (let i = 0; i + 1 < prof.length; i++) { const [[r, y], [R, Y]] = [prof[i], prof[i + 1]]; for (let k = 0; k < n; k++) { const [a, b, d, e] = [at(r, y, k), at(r, y, k + 1), at(R, Y, k + 1), at(R, Y, k)]; if (r > 1e-3) pts.push(a, b, d); if (R > 1e-3) pts.push(...(r > 1e-3 ? [a, d, e] : [a, d, e])); } } h.p.tris(pts, c); };
/** The same pen in a plane turned to run from one point of the ground plan to another ([along, out]); drawn and closed from `y0` to `y1`. */
export const facet = (h: House, a: Pt, b: Pt, y0: number, y1: number, c: Col, draw: (q: House) => void, thick = 0.3) => {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), [u, w] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], m = new T.Matrix4().set(u, 0, -w, a[0], 0, 1, 0, 0, w, 0, u, a[1], 0, 0, 0, 1);
  const q = new House({add: (g: T.BufferGeometry, col: Col) => h.p.put(g.clone().applyMatrix4(m), col)} as unknown as BuildingTools, 0, len, y1); draw(q);
  const clip = (v: number) => Math.max(y0 + 0.0004, Math.min(y1 - 0.0004, v)), holes = q.holes.filter(o => Math.max(...o.map(v => v[1])) > y0 + 0.01 && Math.min(...o.map(v => v[1])) < y1 - 0.01).map(o => o.map(([x, y]): Pt => [x, clip(y)]));
  let y = y0; for (const [top, z] of [...q.zones, [y1, c] as [number, Col]]) { if (top - y < 0.01) continue; const mine = holes.filter(o => Math.max(...o.map(v => v[1])) > y + 0.01 && Math.min(...o.map(v => v[1])) < top - 0.01).map(o => o.map(([x, v]): Pt => [x, Math.max(y + 0.0004, Math.min(top - 0.0004, v))])); q.p.slab(rect(0, len, y, top), -thick, 0, z, mine); y = top; }
  return q;
};
export {visscher, type S, type V};
