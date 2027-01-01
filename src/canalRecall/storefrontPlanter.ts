// Storefront planters (David 2026-12-22 on note ca3b5a57, Carletto, Gerard Doustraat: "planters look terrible").
// A spec's `plants: true` drew each planter as a brown box under a green cube. The street photos (Carletto 2025-09-29)
// show what Amsterdam horeca really stands at the door: a square grey fibre-cement planter with a small olive or bay
// tree in it, its loose grey-green crown about head high. This draws that as low-poly triangles in the storefront's
// wall frame. `?storefrontPlanters=0` (STOREFRONT_PLANTERS=0) restores the boxes.
// Pure (no DOM): runs in the mesh worker and in Node tests.

import { hash01, Mesh, shade, type PropTri, type V3 } from './shopProps/kit.js';

export function storefrontPlantersOn(): boolean {
  const g = globalThis as { __canalRecallStorefrontPlanters?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallStorefrontPlanters === 'boolean') return g.__canalRecallStorefrontPlanters;
  return !/[?&]storefrontPlanters=0\b/.test(g.location?.search ?? '') && g.process?.env?.STOREFRONT_PLANTERS !== '0';
}

/** Planter colours seen in the photos: fibre-cement grey, anthracite, zinc. */
const POTS = ['#6e6d69', '#3c3d3f', '#8a8b87'];
/** Olive and bay crowns, grey-green to deep green. */
const LEAVES = ['#5f7349', '#6d8150', '#4e6a3c'];

/** Triangles a planter costs (tested against the builder). */
export const STOREFRONT_PLANTER_TRIS = 92;
/** Its stem's two browns and the triangles of the crown after it: how freePlants/housePlants.ts finds the crown to put leaves there. */
export const STOREFRONT_PLANTER_STEM = ['#5b5245', '#4a4238'], STOREFRONT_PLANTER_CROWN_TRIS = 72;

/**
 * One planter with its tree, in the shop-props frame: x along the wall, y out towards the street, z up, origin on the
 * pavement under the planter's centre. `key` picks the pot colour, leaf colour, height and crown lean, so neighbours differ.
 */
export function storefrontPlanter(key: string): PropTri[] {
  const m = new Mesh();
  const pot = POTS[Math.floor(hash01(`${key}:pot`) * POTS.length)];
  const leaf = LEAVES[Math.floor(hash01(`${key}:leaf`) * LEAVES.length)];
  const tall = 0.9 + 0.2 * hash01(`${key}:h`), lean = (hash01(`${key}:lean`) - 0.5) * 0.12;
  // Square planter, a little wider at the top, with a lighter lip and dark soil (front, two sides, lip front and top).
  const b = 0.26, t = 0.29, H = 0.56;
  m.quad([-b, b, 0], [b, b, 0], [t, t, H], [-t, t, H], pot, [0, 1, -0.05]);
  m.quad([-b, -b, 0], [-b, b, 0], [-t, t, H], [-t, -t, H], shade(pot, 0.82), [-1, 0, -0.05]);
  m.quad([b, b, 0], [b, -b, 0], [t, -t, H], [t, t, H], shade(pot, 0.82), [1, 0, -0.05]);
  m.box(-t - 0.015, t + 0.015, -t - 0.015, t + 0.015, H, H + 0.035, shade(pot, 1.12));
  m.quad([-t + 0.03, -t + 0.03, H + 0.03], [t - 0.03, -t + 0.03, H + 0.03], [t - 0.03, t - 0.03, H + 0.03], [-t + 0.03, t - 0.03, H + 0.03], '#3a2f25', [0, 0, 1]);
  // Trunk: two crossed strips, so it reads from the side as well as head-on.
  const z0 = H + 0.03, zc = z0 + 0.6 * tall, top: V3 = [lean, 0.02, zc];
  m.strip([0, 0, z0], top, 0.06, STOREFRONT_PLANTER_STEM[0], [0, 1, 0]);
  m.strip([0, 0, z0], top, 0.06, STOREFRONT_PLANTER_STEM[1], [1, 0, 0]);
  // Crown: three faceted clumps (a main one and two smaller, offset up and down) so the outline is loose like an olive
  // tree's, not a ball on a stick. Each clump has 6 sectors on two rings closing to a point above and below; each
  // facet takes its own tone of the leaf colour so it reads as foliage, not a painted solid.
  const tones = [shade(leaf, 0.72), shade(leaf, 0.88), leaf, shade(leaf, 1.12), shade(leaf, 1.24)];
  const side = hash01(`${key}:side`) < 0.5 ? 1 : -1;
  const clumps: [number, number, number, number][] = [
    [lean * 1.4, zc + 0.3 * tall, 0.42, 0.56 * tall],
    [lean + side * 0.3, zc + 0.1 * tall, 0.28, 0.38 * tall],
    [lean - side * 0.2, zc + 0.62 * tall, 0.26, 0.36 * tall],
  ];
  const N = 6;
  clumps.forEach(([cx, cz, r, h], c) => {
    const rot = hash01(`${key}:rot${c}`) * Math.PI, cy = 0.05;
    const ring = (k: number, j: number): V3 => {
      const a = rot + (k * 2 * Math.PI) / N, wob = 1 + 0.25 * (hash01(`${key}:w${c}:${k}:${j}`) - 0.5);
      const rr = r * (j === 0 ? 0.95 : 0.8) * wob;
      return [cx + rr * Math.cos(a), cy + rr * 0.8 * Math.sin(a), cz + (j === 0 ? -0.1 : 0.16) * h * 2 + 0.04 * (hash01(`${key}:z${c}:${k}:${j}`) - 0.5)];
    };
    const bottom: V3 = [cx, cy, cz - 0.5 * h], apex: V3 = [cx + 0.02, cy, cz + 0.55 * h];
    for (let k = 0; k < N; k++) {
      const mid = rot + ((k + 0.5) * 2 * Math.PI) / N, nx = Math.cos(mid), ny = Math.sin(mid);
      const t0 = Math.floor(hash01(`${key}:t${c}:${k}`) * 2) + (c === 0 ? 0 : 1);
      m.tri(bottom, ring(k + 1, 0), ring(k, 0), tones[t0], [nx * 0.5, ny * 0.5, -1]);
      m.quad(ring(k, 0), ring(k + 1, 0), ring(k + 1, 1), ring(k, 1), tones[t0 + 1], [nx, ny, 0]);
      m.tri(ring(k, 1), ring(k + 1, 1), apex, tones[Math.min(4, t0 + 2)], [nx * 0.5, ny * 0.5, 1]);
    }
  });
  return m.tris;
}
