/**
 * Replace a stretch of 3DBAG shell with hand-measured prisms.
 *
 * Where the LoD2.2 shell is noise (a pergola read as a solid roof, a front broken into 0.3-2 m pieces with 1 m depth jumps), a
 * landmark can redraw that part as flat-topped prisms measured from the photo. `replaceWithPrisms`:
 *  - drops every wall whose plan lies inside a prism (or within `buffer` of its outline) and trims walls that cross into one;
 *  - cuts the prisms' plan out of every roof (polygon difference; the pieces keep their own plane);
 *  - adds each prism's walls, edge by edge, from whatever stands outside (ground, a lower roof, a lower prism) up to its top, the
 *    riser walls from its top up to any higher roof outside, and its flat roof, with every edge split where an outside roof
 *    meets it (so the new walls and roofs share vertices with the old shell).
 * Surfaces outside the prisms come back unchanged and in order; with no prisms the input is returned as is.
 */
import pc, {type Geom, type Polygon} from 'polygon-clipping';
import type {Surf} from './canal-front-kit';
import {roofHeightAt} from './nearbar-kit';
import type {Surface} from './worship-shell';

/** A prism: plan outline [x, z] (native frame, either winding) and its flat top y. */
export type Prism = {ring: [number, number][]; top: number};

function inside(ring: [number, number][], x: number, z: number): boolean {
  let r = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) r = !r;
  }
  return r;
}

function distToRing(ring: [number, number][], x: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length];
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    const u = L2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u));
  }
  return best;
}

/** Horizontal wall normal by the shell's convention (the one dropDoubledWalls and wallPlanes read). */
function wallNormal(r: number[][]): [number, number] {
  let nx = 0, nz = 0;
  for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length]; nx += (a[1] - c[1]) * (a[2] + c[2]); nz += (a[0] - c[0]) * (a[1] + c[1]); }
  const l = Math.hypot(nx, nz) || 1;
  return [nx / l, nz / l];
}

const signedArea = (r: number[][]) => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };

/** A vertical quad from (a) to (b) in plan, y0..y1, facing `n`. */
export function quad(a: number[], b: number[], y0: number, y1: number, n: [number, number]): Surf {
  const r = [[a[0], y1, a[1]], [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]]];
  const w = wallNormal(r);
  return {type: 'WallSurface', rings: [w[0] * n[0] + w[1] * n[1] < 0 ? r.reverse() : r]} as Surf;
}

export function replaceWithPrisms(surfaces: Surf[], prisms: Prism[], buffer = 0.35): Surf[] {
  if (!prisms.length) return surfaces;
  const inPrism = (x: number, z: number) => prisms.some(p => inside(p.ring, x, z));
  const near = (x: number, z: number) => prisms.some(p => inside(p.ring, x, z) || distToRing(p.ring, x, z) <= buffer);
  const union = pc.union(...prisms.map(p => [[...p.ring, p.ring[0]]] as Polygon));
  // the roofs' own winding (the shell's roofs all share one sign of plan area)
  const roofSign = Math.sign(signedArea((surfaces.find(s => s.type === 'RoofSurface')?.rings[0] ?? [[0, 0, 0], [1, 0, 0], [0, 0, 1]]).map(p => [p[0], p[2]]))) || -1;
  const out: Surf[] = [];
  for (const s of surfaces) {
    const r = s.rings[0];
    if (s.type === 'WallSurface') {
      if (r.every(p => near(p[0], p[2]))) continue;
      if (!r.some(p => prisms.some(q => inside(q.ring, p[0], p[2]) && distToRing(q.ring, p[0], p[2]) > 0.02))) { out.push(s); continue; }
      // a wall crossing into a prism: its vertices inside slide along the wall to the prism's outline
      const n = wallNormal(r), d = [-n[1], n[0]];
      const outsideT = r.filter(p => !inPrism(p[0], p[2])).map(p => p[0] * d[0] + p[2] * d[1]);
      const tOut = outsideT.reduce((a, v) => a + v, 0) / outsideT.length;
      const ring = r.map(p => {
        if (!inPrism(p[0], p[2])) return p;
        const sgn = Math.sign(tOut - (p[0] * d[0] + p[2] * d[1]));
        let x = p[0], z = p[2];
        for (let k = 0; k < 2000 && inPrism(x, z); k++) { x += d[0] * sgn * 0.01; z += d[1] * sgn * 0.01; }
        return [x, p[1], z];
      });
      out.push({...s, rings: [ring]});
      continue;
    }
    if (s.type === 'RoofSurface') {
      const xs = r.map(p => p[0]), zs = r.map(p => p[2]);
      const hit = prisms.some(p => { const px = p.ring.map(q => q[0]), pz = p.ring.map(q => q[1]); return Math.min(...xs) < Math.max(...px) && Math.max(...xs) > Math.min(...px) && Math.min(...zs) < Math.max(...pz) && Math.max(...zs) > Math.min(...pz); });
      if (!hit) { out.push(s); continue; }
      let nx = 0, ny = 0, nz = 0;
      for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length]; nx += (a[1] - c[1]) * (a[2] + c[2]); ny += (a[2] - c[2]) * (a[0] + c[0]); nz += (a[0] - c[0]) * (a[1] + c[1]); }
      const yAt = (x: number, z: number) => (Math.abs(ny) < 1e-9 ? r[0][1] : r[0][1] - (nx * (x - r[0][0]) + nz * (z - r[0][2])) / ny);
      const plan = s.rings.map(rr => [...rr.map(p => [p[0], p[2]] as [number, number]), [rr[0][0], rr[0][2]] as [number, number]]);
      const rest = pc.difference(plan as Polygon, union as Geom);
      for (const poly of rest) {
        const rings = poly.map(rr => rr.slice(0, -1));
        if (Math.abs(signedArea(rings[0])) < 0.05) continue;
        out.push({...s, rings: rings.map((rr, k) => {
          const want = k === 0 ? roofSign : -roofSign;
          const o = Math.sign(signedArea(rr)) === want ? rr : rr.slice().reverse();
          return o.map(([x, z]) => [x, yAt(x, z), z]);
        })});
      }
      continue;
    }
    out.push(s);
  }
  // every vertex of the kept roofs, for splitting the prisms' edges where an outside roof meets them
  const roofPts = out.filter(s => s.type === 'RoofSurface').flatMap(s => s.rings.flat()).map(p => [p[0], p[2]]);
  const added: Surf[] = [];
  prisms.forEach((P, pi) => {
    const roofRing: number[][] = [];
    for (let i = 0; i < P.ring.length; i++) {
      const a = P.ring[i], b = P.ring[(i + 1) % P.ring.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      let n: [number, number] = [dz / L, -dx / L];
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      if (inside(P.ring, mx + n[0] * 0.05, mz + n[1] * 0.05)) n = [-n[0], -n[1]];
      const cuts = [0, 1];
      for (const q of [...roofPts, ...prisms.flatMap((Q, qi) => (qi === pi ? [] : Q.ring))]) {
        const u = ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / (L * L);
        if (u > 0.002 && u < 0.998 && Math.abs((q[0] - a[0]) * n[0] + (q[1] - a[1]) * n[1]) < 0.01) cuts.push(u);
      }
      cuts.sort((p, q) => p - q);
      const us = cuts.filter((u, k) => k === 0 || u - cuts[k - 1] > 0.02 / L);
      for (let k = 0; k + 1 < us.length; k++) {
        const p0 = [a[0] + dx * us[k], a[1] + dz * us[k]], p1 = [a[0] + dx * us[k + 1], a[1] + dz * us[k + 1]];
        roofRing.push(p0);
        const um = (us[k] + us[k + 1]) / 2, px = a[0] + dx * um + n[0] * 0.05, pz = a[1] + dz * um + n[1] * 0.05;
        const other = prisms.findIndex((Q, qi) => qi !== pi && inside(Q.ring, px, pz));
        if (other >= 0 && prisms[other].top >= P.top) continue;   // the taller prism draws the wall between them
        const base = other >= 0 ? prisms[other].top : roofHeightAt(out as Surface[], px, pz) ?? 0;
        if (base < P.top - 0.02) added.push(quad(p0, p1, base, P.top, n));
        else if (other < 0 && base > P.top + 0.02) added.push(quad(p0, p1, P.top, base, [-n[0], -n[1]]));
      }
    }
    const ring = Math.sign(signedArea(roofRing)) === roofSign ? roofRing : roofRing.slice().reverse();
    added.push({type: 'RoofSurface', rings: [ring.map(([x, z]) => [x, P.top, z])]} as Surf);
  });
  return [...out, ...added];
}

/**
 * Lay every roof flat at a storey level and move the walls' corners with it. `level(y, x, z)` maps a height (and where it is) to
 * the deck it belongs to; heights it returns unchanged stay (so a real lean-to keeps its slope). Roof and wall corners move alike,
 * so the shell stays closed; a wall whose corners all land on one level (a 3DBAG step between two shards of one deck) is dropped.
 */
export function flattenRoofs(surfaces: Surf[], level: (y: number, x: number, z: number) => number): Surf[] {
  const out: Surf[] = [];
  for (const s of surfaces) {
    if (s.type === 'RoofSurface') {
      out.push({...s, rings: s.rings.map(r => r.map(p => [p[0], level(p[1], p[0], p[2]), p[2]]))});
    } else if (s.type === 'WallSurface') {
      const r = s.rings[0].map(p => [p[0], level(p[1], p[0], p[2]), p[2]]);
      const ys = r.map(p => p[1]);
      if (Math.max(...ys) - Math.min(...ys) < 0.05) continue;
      out.push({...s, rings: [r, ...s.rings.slice(1)]});
    } else out.push(s);
  }
  return out;
}

/**
 * The top edges of the walls that stand at a roof's edge with open air or a lower roof in front: [a, b] in plan, their height,
 * and the outward normal. Collinear pieces are not joined (each wall piece gives its own edge).
 */
export function parapetEdges(surfaces: Surf[]): {a: number[]; b: number[]; y: number; n: [number, number]}[] {
  const edges: {a: number[]; b: number[]; y: number; n: [number, number]}[] = [];
  for (const s of surfaces) {
    if (s.type !== 'WallSurface') continue;
    const r = s.rings[0], top = Math.max(...r.map(p => p[1])), w = wallNormal(r);
    for (let i = 0; i < r.length; i++) {
      const p = r[i], q = r[(i + 1) % r.length];
      if (p[1] < top - 0.02 || q[1] < top - 0.02 || Math.hypot(q[0] - p[0], q[2] - p[2]) < 0.3) continue;
      const mx = (p[0] + q[0]) / 2, mz = (p[2] + q[2]) / 2;
      // the roof side is whichever side has a roof at the top (either winding)
      const hp = roofHeightAt(surfaces as Surface[], mx + w[0] * 0.3, mz + w[1] * 0.3), hm = roofHeightAt(surfaces as Surface[], mx - w[0] * 0.3, mz - w[1] * 0.3);
      const at = (h: number | null) => h !== null && Math.abs(h - top) < 0.05, low = (h: number | null) => h === null || h < top - 0.5;
      const n: [number, number] | null = at(hm) && low(hp) ? w : at(hp) && low(hm) ? [-w[0], -w[1]] : null;
      if (n) edges.push({a: [p[0], p[2]], b: [q[0], q[2]], y: top, n});
    }
  }
  return edges;
}
