// Leather and fetish-gear shop (owner, 2026-12-18: "ROB and mister B need a custom leather *fetish shop* interior").
// Mister B and ROB are men's leather, rubber and sports-gear outfitters: not the pink-lit sex shop (`erotic`). Second
// pass (owner, same day: "they should be friendlier, leather pride flag and gay pride are important"; Street View shows
// white tiled walls and white mannequins in red, black and blue sports kit): a bright white-tiled shop with black
// leather on chrome rails, two white mannequins in a harness and coloured kit with red socks, a boot wall, a chain-mesh
// panel with straps, the rainbow and leather pride flags on the back wall, and a glass counter.

import type { InteriorCtx } from './ctx.js';

export function interiorPartLeather(c: InteriorCtx): boolean {
  const { M, box, cyl, sph, addPendants, tpl, vi, hw, z0, z1 } = c;
  if (tpl !== 'leather') return false;
  const leather = M(0x141214, 0, 0, 0.35, 0.1), oxblood = M([0x2a1214, 0x1c1418, 0x22161a, 0x161616][vi], 0, 0, 0.4, 0.1);
  const rubber = M(0x0e0e10, 0, 0, 0.18, 0.2), chrome = M(0xc8ccd0, 0, 0, 0.2, 0.9);
  const red = M(0xd81e24, 0xd81e24, 0.9), steel = M(0x3a3c40, 0, 0, 0.5, 0.6), white = M(0xf2f2ee, 0, 0, 0.5, 0.05);
  const skin = M(0xe6e4e0, 0, 0, 0.45, 0.05), grout = M(0xd4d6d6);
  addPendants([-hw * 0.5, 0, hw * 0.5], 0xfff4e4, 0xffe8c8, 0x101012);
  // White tiled back wall (a grout grid on a white panel), one red light line under the ceiling.
  box(hw * 1.9, z1 - z0 - 0.1, 0.02, 0, z0 + (z1 - z0) / 2, -1.76, white);
  for (let i = 1; i < 8; i++) box(0.01, z1 - z0 - 0.1, 0.01, -hw * 0.95 + (hw * 1.9 * i) / 8, z0 + (z1 - z0) / 2, -1.745, grout);
  for (let j = 1; j < 8; j++) box(hw * 1.9, 0.01, 0.01, 0, z0 + j * (z1 - z0) / 8, -1.745, grout);
  box(hw * 1.8, 0.025, 0.025, 0, z1 - 0.2, -1.7, red);
  // The rainbow flag and the leather pride flag side by side high on the back wall.
  const flagW = Math.min(0.9, hw * 0.5), flagH = flagW * 0.62, fy = z1 - 0.32 - flagH / 2;
  const RAINBOW = [0xe40303, 0xff8c00, 0xffed00, 0x008026, 0x004dff, 0x750787];
  RAINBOW.forEach((hex, k) => box(flagW, flagH / 6, 0.012, -flagW * 0.6, fy + flagH / 2 - (k + 0.5) * flagH / 6, -1.73, M(hex)));
  const LEATHER = [0x141414, 0x1f3fa8, 0x141414, 0x1f3fa8, 0xf4f4f0, 0x1f3fa8, 0x141414, 0x1f3fa8, 0x141414];
  LEATHER.forEach((hex, k) => box(flagW, flagH / 9, 0.012, flagW * 0.6, fy + flagH / 2 - (k + 0.5) * flagH / 9, -1.73, M(hex)));
  box(flagH * 0.2, flagH * 0.18, 0.012, flagW * 0.6 - flagW * 0.33, fy + flagH * 0.28, -1.72, M(0xd01c24));

  // Back wall: chrome chain-mesh panel, hung with straps and cuffs (left); boot wall (right).
  const meshX = -hw * 0.42, meshW = hw * 0.9;
  box(meshW, 1.3, 0.03, meshX, z0 + 1.25, -1.72, steel);
  for (let i = 0; i <= 6; i++) box(0.012, 1.3, 0.012, meshX - meshW / 2 + (meshW * i) / 6, z0 + 1.25, -1.7, chrome);
  for (let j = 0; j <= 4; j++) box(meshW, 0.012, 0.012, meshX, z0 + 0.6 + j * 0.325, -1.7, chrome);
  for (let i = 0; i < 5; i++) {
    const x = meshX - meshW / 2 + meshW * (0.12 + 0.19 * i);
    box(0.035, 0.42 + 0.1 * (i % 2), 0.012, x, z0 + 1.48 - 0.05 * (i % 2), -1.66, i % 3 === 1 ? oxblood : leather);
    cyl(0.05, 0.05, 0.03, x, z0 + 1.0, -1.66, chrome, 8).rotation.x = Math.PI / 2;
  }
  const bootX = hw * 0.48;
  for (let r = 0; r < 3; r++) {
    const sy = z0 + 0.36 + r * 0.46;
    box(hw * 0.78, 0.025, 0.28, bootX, sy, -1.58, steel);
    for (let i = 0, x = bootX - hw * 0.32; x <= bootX + hw * 0.32; x += 0.22, i++) {
      box(0.09, 0.3, 0.1, x, sy + 0.16, -1.6, rubber);
      box(0.09, 0.05, 0.2, x, sy + 0.035, -1.55, rubber);
    }
  }

  // Two rails of black jackets, chaps and vests, side-on to the window.
  for (const [ri, rx] of [-hw * 0.6, hw * 0.12].entries()) {
    const len = Math.min(1.1, hw * 0.7), rz = -1.0;
    for (const dx of [-len / 2, len / 2]) cyl(0.014, 0.014, 1.5, rx + dx, z0 + 0.75, rz, chrome, 8);
    cyl(0.014, 0.014, len, rx, z0 + 1.5, rz, chrome, 8).rotation.z = Math.PI / 2;
    for (let i = 0, x = rx - len / 2 + 0.1; x <= rx + len / 2 - 0.08; x += 0.11, i++) {
      const long = (i + ri) % 3 === 0;
      box(0.05, long ? 0.95 : 0.66, 0.4, x, z0 + 1.48 - (long ? 0.5 : 0.36), rz, (i + ri) % 4 === 2 ? oxblood : leather);
    }
  }

  // Two torsos in harnesses on chrome stands, in the window.
  for (const [ti, tx] of [-hw * 0.2, hw * 0.62].entries()) {
    if (ti === 1 && hw < 1.4) break;
    const tz = -0.5;
    cyl(0.16, 0.16, 0.02, tx, z0 + 0.01, tz, chrome, 12);
    cyl(0.014, 0.014, 0.95, tx, z0 + 0.48, tz, chrome, 8);
    // White mannequin torso; the first in a red-and-black jersey, the second in blue and white, both in red socks.
    const kit = ti === 0 ? [0xc81e24, 0x141414] : [0x2a58c8, 0xf2f2ee];
    cyl(0.13, 0.11, 0.5, tx, z0 + 1.2, tz, skin, 10);
    cyl(0.16, 0.13, 0.08, tx, z0 + 1.42, tz, M(kit[0]), 10);
    cyl(0.135, 0.12, 0.2, tx, z0 + 1.32, tz, M(kit[0]), 10);
    cyl(0.12, 0.13, 0.16, tx, z0 + 0.98, tz, M(kit[1]), 10);
    for (const s of [-1, 1]) cyl(0.045, 0.04, 0.3, tx + s * 0.06, z0 + 0.2, tz, M(0xd01c24), 8);
    // Harness: crossed straps and a chrome O-ring on the chest.
    for (const s of [-1, 1]) box(0.035, 0.5, 0.012, tx + s * 0.05, z0 + 1.22, tz + 0.12, leather).rotation.z = s * 0.45;
    box(0.27, 0.035, 0.012, tx, z0 + 1.05, tz + 0.115, leather);
    cyl(0.032, 0.032, 0.012, tx, z0 + 1.24, tz + 0.13, chrome, 10).rotation.x = Math.PI / 2;
    sph(0.08, tx, z0 + 1.58, tz, skin);
  }

  // Glass counter on the right with a chrome top edge.
  if (hw > 1.2) {
    box(0.7, 0.85, 0.4, hw * 0.72, z0 + 0.425, -1.15, leather);
    box(0.72, 0.03, 0.42, hw * 0.72, z0 + 0.86, -1.15, chrome);
    box(0.66, 0.02, 0.02, hw * 0.72, z0 + 0.8, -0.94, red);
  }
  return true;
}
