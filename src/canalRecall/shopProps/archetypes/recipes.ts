// Shop interiors from one recipe (lane shop-interiors-20261211). buildInterior is the Shopfronts gallery's
// build3DInteriorModels, ported onto the recorder (ir.ts): the gallery renders the record with toThree.ts, the game
// with toTris.ts. Frame: x along the front (-hw..hw), y up (z0 floor .. z1 ceiling), z toward the street (room z < 0,
// back wall near -1.78).

import type { InteriorCtx, InteriorShop } from './ctx.js';
import { GroupNode, Recorder } from './ir.js';
import { interiorPart0 } from './recipes-0.js';
import { interiorPart1 } from './recipes-1.js';
import { interiorPart2 } from './recipes-2.js';
import { interiorPart3 } from './recipes-3.js';
import { interiorPart4 } from './recipes-4.js';
import { interiorPartCuisine } from './recipes-cuisine.js';
import { interiorPartLeather } from './recipes-leather.js';
import { makeBoardTex } from './tex.js';
import { roomThemeFor } from './theme.js';

export { archetypeFor, roomThemeFor } from './theme.js';
export type { RoomTheme } from './theme.js';
export type { InteriorShop } from './ctx.js';

/** Records the interior of archetype `arch` into `rec.root`. */
export function buildInterior(rec: Recorder, arch: string, hw: number, z0: number, z1: number, active: InteriorShop, v = 0): GroupNode {
  const THREE = rec.three;
  const tpl = arch;
  const vi = ((v | 0) % 4 + 4) % 4;
  const g = rec.root;
  const M: InteriorCtx['M'] = (hex, emissive = 0x000000, ei = 0, rough = 0.62, metal = 0.08) => new THREE.MeshStandardMaterial({ color: hex, emissive, emissiveIntensity: ei, roughness: rough, metalness: metal });
  const box: InteriorCtx['box'] = (w, h, d, x, y, z, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); g.add(m); return m; };
  const cyl: InteriorCtx['cyl'] = (rt, rb, h, x, y, z, mat, seg = 12) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); g.add(m); return m; };
  const sph: InteriorCtx['sph'] = (r, x, y, z, mat) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat); m.position.set(x, y, z); g.add(m); return m; };
  const theme = roomThemeFor(arch, vi);

  // Wainscoting / dado rail along back & side walls so no room ever feels like bare drywall
  if (theme.wainscot) {
    const wMat = M(theme.wainscot);
    box(hw * 2.12, 0.88, 0.04, 0, z0 + 0.44, -1.78, wMat);
    box(0.04, 0.88, 1.8, -hw * 1.04, z0 + 0.44, -0.92, wMat);
    box(0.04, 0.88, 1.8, hw * 1.04, z0 + 0.44, -0.92, wMat);
  }

  const addPendants: InteriorCtx['addPendants'] = (xs, hex = 0xffe4a8, em = 0xffc060, shadeHex = 0x262220) => {
    const bulb = M(hex, em, 0.95), cord = M(0x1c1a18), sh = M(shadeHex);
    for (const lx of xs) {
      box(0.02, 0.38, 0.02, lx, z1 - 0.19, -0.78, cord);
      cyl(0.05, 0.14, 0.11, lx, z1 - 0.4, -0.78, sh, 12);
      sph(0.045, lx, z1 - 0.46, -0.78, bulb);
    }
  };
  // Slender potted leafy plant (angled foliage blades on a woody stem — zero cartoon lollipop spheres!)
  const addPlant: InteriorCtx['addPlant'] = (x, y, z, s = 1) => {
    cyl(0.13 * s, 0.1 * s, 0.26 * s, x, y + 0.13 * s, z, M(0xa85834), 10);
    cyl(0.02 * s, 0.028 * s, 0.48 * s, x, y + 0.44 * s, z, M(0x523c28), 6);
    const greens = [M(0x3a6e34), M(0x4c8240), M(0x2e5a28), M(0x5c944c)];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, h = 0.46 + (i % 3) * 0.13;
      const leaf = box(0.22 * s, 0.025 * s, 0.11 * s, x + Math.cos(a) * 0.12 * s, y + h * s, z + Math.sin(a) * 0.12 * s, greens[i % greens.length]);
      leaf.rotation.y = -a; leaf.rotation.z = 0.35 + (i % 2) * 0.25;
    }
  };
  const addBoard: InteriorCtx['addBoard'] = (w, h, x, y, z, title, rows, bg = '#1e2220', fg = '#f2ede4', acc = '#c8882e') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: makeBoardTex(title, rows, bg, fg, acc) }));
    m.position.set(x, y, z); g.add(m);
  };
  const addDuck: InteriorCtx['addDuck'] = (x, y, z, s, bodyHex) => {
    const bm = M(bodyHex), beak = M(0xe86a1c), eye = M(0x181818);
    const body = sph(0.11 * s, x, y + 0.09 * s, z, bm); body.scale.set(1.25, 0.85, 0.95);
    sph(0.075 * s, x + 0.07 * s, y + 0.2 * s, z, bm);
    const bk = new THREE.Mesh(new THREE.ConeGeometry(0.032 * s, 0.07 * s, 8), beak);
    bk.rotation.z = -Math.PI / 2; bk.position.set(x + 0.15 * s, y + 0.19 * s, z); g.add(bk);
    sph(0.012 * s, x + 0.11 * s, y + 0.22 * s, z + 0.05 * s, eye);
  };

  const c: InteriorCtx = { THREE, g, tpl, vi, hw, z0, z1, active, M, box, cyl, sph, addPendants, addPlant, addBoard, addDuck };
  // One if/else chain in the original, split in four files at archetype boundaries; the last part holds the fallback.
  if (!interiorPartLeather(c) && !interiorPartCuisine(c) && !interiorPart0(c) && !interiorPart1(c) && !interiorPart2(c) && !interiorPart3(c)) interiorPart4(c);
  return g;
}

/** A fresh record of one interior. */
export function buildInteriorRecord(arch: string, hw: number, z0: number, z1: number, active: InteriorShop, v = 0): GroupNode {
  return buildInterior(new Recorder(), arch, hw, z0, z1, active, v);
}
