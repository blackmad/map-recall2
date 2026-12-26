/**
 * Plain walls and flat roofs of buildings made of a few blocks of their own height (schools, offices, halls), stated in the national grid
 * (RD) as they are read off the building register and the height scan. The fronts themselves are cut and glazed with masonry-front-kit's
 * `Front`; this file only closes the volumes round them.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deck, Front, opening, roof, type Col, type Glazing, type Hole, type P2} from './masonry-front-kit';

/** RD metres to native metres [x east, z south] round a footprint's anchor. */
export const fromRD = (anchor: readonly number[]) => (x: number, y: number): P2 => [x - anchor[0], anchor[1] - y];

const area = (r: P2[]) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);

export interface Volume {ring: P2[]; y0?: number; y1: number; wall: Col; roof: Col;
  /** Edges (by their first point) another piece draws: a front, or the wall of a taller neighbour block. */
  skip?: number[];
  /** Height from which an edge's wall is seen: above a lower block that stands against it. */
  from?: Record<number, number>; coping?: Col}

/** One block: walls that look outward whatever way the ring runs, a flat roof, and a thin coping when asked. Returns its ring, clockwise on the map. */
export function volume(b: BuildingTools, v: Volume) {
  const {ring, y0 = 0, y1, wall, roof, skip = [], from = {}, coping} = v, turned = area(ring) > 0;
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], f = turned ? new Front(b, q, p) : new Front(b, p, q);
    if (!skip.includes(i)) f.patch(0, f.len, from[i] ?? y0, y1, 0, wall);
    if (coping) f.band(0, f.len, y1 - 0.12, y1 + 0.02, 0.05, coping);
  });
  deck(b, ring, y1, roof);
}

/**
 * Tools for a building on a dike or a mound, where one side of the ground lies lower than the 0.6 m every model's walls run on by themselves
 * (modelFoot.ts): whatever ends at the ground ends `depth` metres lower. Keep it under 0.49 m, or the model counts as having its own foot.
 */
export const deepFoot = (tools: BuildingTools, depth = 0.46): BuildingTools => ({...tools, add: ((g, c, x = 0, y = 0, z = 0, a = 0) => {
  const p = g.getAttribute('position') as T.BufferAttribute, n = g.getAttribute('normal') as T.BufferAttribute | undefined;
  for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i) + y) < 0.03 && !(n && n.getY(i) > 0.5)) p.setY(i, p.getY(i) - depth);
  tools.add(g, c, x, y, z, a);
}) as BuildingTools['add']});

/** Openings of one storey: pairs of left and right edges, read off a photo laid flat on the wall. */
export const row = (y0: number, y1: number, edges: readonly (readonly [number, number])[]): Hole[] => edges.map(([a, z]) => opening(a, z, y0, y1));

/** A wall with its windows cut in and glazed; wide ones get `lights` when `wide` metres or more. */
export function pierced(f: Front, y1: number, wall: Col, rows: {holes: Hole[]; g?: Glazing; sill?: Col}[], extra: Hole[] = [], y0 = 0) {
  f.wall([[0, y0], [f.len, y0], [f.len, y1], [0, y1]], [...rows.flatMap(r => r.holes), ...extra], wall);
  for (const r of rows) for (const h of r.holes) {
    f.glaze(h, {lights: 1, rail: true, ...r.g});
    if (r.sill) f.box(h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05, h.y0 - 0.09, h.y0, -0.05, 0.07, r.sill);
  }
}

/**
 * A building's own axes: `u` to the right and `v` away from someone who stands before it looking along `bearing` (degrees from grid
 * north), both in metres from the RD point `origin`. `base` lifts everything, for a building measured from a street above its lowest ground.
 */
export function turned(tools: BuildingTools, anchor: readonly number[], origin: readonly [number, number], bearing: number, base = 0) {
  const q = bearing * Math.PI / 180, s = Math.sin(q), k = Math.cos(q);
  const b = base ? {...tools, add: ((g, c, x = 0, y = 0, z = 0, a = 0) => tools.add(g, c, x, y + base, z, a)) as BuildingTools['add']} as BuildingTools : tools;
  const at = (u: number, v: number): P2 => [origin[0] + u * k + v * s - anchor[0], anchor[1] - (origin[1] - u * s + v * k)];
  return {
    b, at,
    /** A wall between two (u,v) points, from the viewer's left. */
    wall: (a: P2, z: P2) => new Front(b, at(...a), at(...z)),
    /** A roof sheet through (u, v, y) points; with a `thick`ness it is a closed plate, that much deep below them. */
    sheet: (pts: [number, number, number][], c: Col, thick = 0) => {
      const top = pts.map(([u, v, y]) => { const p = at(u, v); return [p[0], y, p[1]] as [number, number, number]; });
      if (!thick) return roof(b, top, c);
      const area = top.reduce((n, p, i) => { const r = top[(i + 1) % top.length]; return n + p[2] * r[0] - p[0] * r[2]; }, 0), t = area > 0 ? top : [...top].reverse(), f: number[] = [];
      for (let i = 1; i + 1 < t.length; i++) { f.push(...t[0], ...t[i], ...t[i + 1]); for (const p of [t[0], t[i + 1], t[i]]) f.push(p[0], p[1] - thick, p[2]); }
      t.forEach((p, i) => { const r = t[(i + 1) % t.length], lp = [p[0], p[1] - thick, p[2]], lr = [r[0], r[1] - thick, r[2]]; f.push(...p, ...lp, ...lr, ...p, ...lr, ...r); });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f, 3)); g.computeVertexNormals(); b.add(g, c);
    },
  };
}
