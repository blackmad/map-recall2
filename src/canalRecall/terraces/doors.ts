/**
 * Doors and the way out of them (note 3fee40d1 "floating tables, blocked doors"): the terrace permits do not know where
 * the doors are, so sets were laid straight across them. scripts/terraces/doors.ts lists the doors the game draws.
 */
import type { Document } from '@gltf-transform/core';
import type { Vec2 } from './extract.js';

/** A door's middle on its wall (local metres), the wall's outward normal, the opening's width, and how far a model's steps
 *  and landing reach out before it. */
export interface Door { id: string; x: number; y: number; nx: number; ny: number; widthM: number; stepsM?: number }

/** The way out kept free: this deep before the wall or its steps, and this much wider than the opening on each side. */
export const DOOR_CLEAR = { deepM: 1.6, sideM: 0.15, minWidthM: 1 } as const;

/** Whether a set at `p` (its footprint as points) stands in a door's way out. */
export function blocksDoor(points: readonly Vec2[], d: Door): boolean {
  const half = Math.max(DOOR_CLEAR.minWidthM, d.widthM) / 2 + DOOR_CLEAR.sideM;
  return points.some(([x, y]) => {
    const out = (x - d.x) * d.nx + (y - d.y) * d.ny, side = Math.abs((x - d.x) * -d.ny + (y - d.y) * d.nx);
    return out > -0.3 && out < (d.stepsM ?? 0) + DOOR_CLEAR.deepM && side < half;
  });
}

/** The street doors of one model: its upright `door` faces at the ground, one door for each group that stands together. */
export function doorLeaves(doc: Document): { x: number; z: number; nx: number; nz: number; widthM: number }[] {
  const faces: { x: number; z: number; nx: number; nz: number; y0: number; y1: number; a: number; pts: number[][] }[] = [];
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue;
    const m = node.getWorldMatrix();
    for (const prim of mesh.listPrimitives()) {
      if ((prim.getMaterial()?.getExtras() as { materialSlot?: string } | undefined)?.materialSlot !== 'door' || prim.getMode() !== 4) continue;
      const pos = prim.getAttribute('POSITION')!, index = prim.getIndices(), n = index ? index.getCount() : pos.getCount(), v = [0, 0, 0];
      const at = (i: number) => { pos.getElement(index ? index.getScalar(i) : i, v); return [0, 1, 2].map(k => m[k] * v[0] + m[4 + k] * v[1] + m[8 + k] * v[2] + m[12 + k]); };
      for (let i = 0; i + 2 < n; i += 3) {
        const p = [at(i), at(i + 1), at(i + 2)], [u, w] = [1, 2].map(k => p[k].map((q, j) => q - p[0][j]));
        const c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...c);
        if (l < 0.02 || Math.abs(c[1] / l) > 0.1) continue;
        const ys = p.map(q => q[1]);
        faces.push({ x: (p[0][0] + p[1][0] + p[2][0]) / 3, z: (p[0][2] + p[1][2] + p[2][2]) / 3, nx: c[0] / l, nz: c[2] / l, y0: Math.min(...ys), y1: Math.max(...ys), a: l / 2, pts: p });
      }
    }
  }
  const groups: (typeof faces)[] = [];
  for (const f of faces.sort((p, q) => q.a - p.a)) {
    const g = groups.find(k => k[0].nx * f.nx + k[0].nz * f.nz > 0.95 && Math.hypot(k[0].x - f.x, k[0].z - f.z) < 1.2);
    if (g) g.push(f); else groups.push([f]);
  }
  return groups.flatMap(g => {
    const pts = g.flatMap(f => f.pts), ys = pts.map(p => p[1]), { nx, nz } = g[0], s = pts.map(p => -nz * p[0] + nx * p[2]), lo = Math.min(...s), hi = Math.max(...s), o = nx * g[0].x + nz * g[0].z, mid = (lo + hi) / 2;
    // A leaf at the ground (up to a tall stoop), high and wide enough to walk through, not a garage or a gate wall.
    if (Math.min(...ys) > 1.6 || Math.max(...ys) - Math.min(...ys) < 1.6 || hi - lo < 0.6 || hi - lo > 4) return [];
    return [{ x: nx * o - nz * mid, z: nz * o + nx * mid, nx, nz, widthM: hi - lo }];
  });
}

/** What the city-wide count says against its pins, which may only fall: a line per number that rose or could be lowered. */
export function judgeInTheWay(found: { door: number; step: number }, pins: { door: number; step: number }): string[] {
  return (['door', 'step'] as const).flatMap(k => {
    const what = k === 'door' ? 'before a street door' : "in a model's steps";
    if (found[k] > pins[k]) return [`${found[k]} terrace pieces stand ${what}, ${pins[k]} allowed. A door or a model near a terrace moved: npm run terraces:doors && npm run terraces:clear`];
    return found[k] < pins[k] ? [`${found[k]} terrace pieces stand ${what}, fewer than the pin of ${pins[k]}: set "${k}" to ${found[k]} in scripts/terraces/in-the-way.json`] : [];
  });
}
