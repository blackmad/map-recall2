/**
 * The Albert Cuypmarkt's poffertjes stand (lane markets-always-20261222), after the 2021-04-23, 2020-01-06 and 2022-03-21
 * panoramas (Gemeente Amsterdam, CC BY 4.0): a trailer with brick-pattern sides and white window frames, a deep red
 * canopy, a red-white-blue cloth down the counter, copper pans of batter under warm lamps. Its board is stallSigns.ts
 * cell POFFERTJES_CELL. Stands on one stall's footprint in the stall frame of stallKit.ts. Pure.
 */
import { MARKET_TONES, SKIRT_FOOT, STALL, Soup, roofZ, shadeOf, type MarketMesh } from './stallKit.js';

export function poffertjesModel(): MarketMesh {
  const b = new Soup(), T = MARKET_TONES, L = STALL.length / 2, D = STALL.depth, red = '#c22a30', brick = '#a4553f', joint = '#d9b9a2', top = 2.62;
  // Floor pan, back wall and the closed end panels up to the counter, brick-patterned.
  b.box(-L, -D, 0.25, L, 0, 0.35, T.steelDark, true, true);
  for (const [x0, x1, y0, y1] of [[-L, L, -D, -D + 0.06], [-L, -L + 0.06, -D, 0], [L - 0.06, L, -D, 0]] as const) {
    b.box(x0, y0, 0.35, x1, y1, 1.12, brick, true);
    for (let k = 0; k < 6; k++) { const z = 0.42 + k * 0.12, e = 0.004; b.box(x0 - e, y0 - e, z, x1 + e, y1 + e, z + 0.014, joint, false); }
  }
  // White posts, window rails and glass-free openings; a solid back with shelves of syrup and sugar.
  for (const x of [-L, L - 0.09]) for (const y of [-D, -D / 2, -0.09]) b.box(x, y, 1.12, x + 0.09, y + 0.09, top, '#f4efe4', false);
  for (const x of [-L, L - 0.06]) { b.box(x, -D, 1.12, x + 0.06, 0, 1.2, '#f4efe4', true, true); b.box(x, -D, 2.2, x + 0.06, 0, 2.28, '#f4efe4', true, true); }
  b.box(-L, -D, 1.12, L, -D + 0.05, top, '#f3dfb4', false);
  for (const z of [1.45, 1.85]) { b.box(-L + 0.15, -D + 0.05, z, L - 0.15, -D + 0.3, z + 0.03, T.crateLight, true, true); for (let i = 0; i < 13; i++) { const x = -L + 0.3 + i * 0.27, h = 0.13 + ((i * 7) % 3) * 0.05; b.box(x, -D + 0.1, z + 0.03, x + 0.11, -D + 0.21, z + 0.03 + h, ['#c93a2c', '#f4efe4', '#8a4b22', '#f0bd3c'][(i + (z > 1.6 ? 1 : 0)) % 4]); } }
  // Counter, griddle plates and heaps on paper plates, dusted white.
  b.box(-L + 0.06, -0.75, 0.94, L - 0.06, 0.04, 1.0, '#e9d3a6', true, true);
  for (let p = 0; p < 2; p++) {
    const x0 = -L + 0.35 + p * 1.75; b.box(x0, -0.68, 1.0, x0 + 1.05, -0.12, 1.09, '#8f5a34', true, false, '#4a3830');
    for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) { const x = x0 + 0.09 + i * 0.145, y = -0.62 + j * 0.145, r = 0.052, z = 1.09, hex = (i + j) % 3 ? '#e3a551' : '#f3d79a'; b.quad([x - r, y - r, z + 0.025], [x + r, y - r, z + 0.025], [x + r, y + r, z + 0.025], [x - r, y + r, z + 0.025], hex); b.quad([x + r, y + r, z], [x - r, y + r, z], [x - r, y + r, z + 0.025], [x + r, y + r, z + 0.025], shadeOf(hex, 0.8)); }
  }
  for (let i = 0; i < 3; i++) { const x = L - 0.62 + (i % 2) * 0.3, y = -0.2 - i * 0.2; b.box(x - 0.11, y - 0.09, 1.0, x + 0.11, y + 0.09, 1.02, '#ffffff'); b.box(x - 0.08, y - 0.06, 1.02, x + 0.08, y + 0.06, 1.07, '#e3a551', true, false, '#fff8ea'); }
  // Red-white-blue cloth, gathered: nine folds.
  for (let i = 0; i < 9; i++) for (const [z0, z1, hex] of [[0.66, 0.96, '#c8252d'], [0.36, 0.66, '#f7f5ee'], [SKIRT_FOOT, 0.36, '#274d92']] as const) {
    const w = (2 * L - 0.1) / 9, xa = -L + 0.05 + i * w, ya = 0.06 + (i % 2) * 0.05, yb = 0.06 + ((i + 1) % 2) * 0.05;
    b.quad([xa + w, yb, z0], [xa, ya, z0], [xa, ya, z1], [xa + w, yb, z1], hex);
  }
  // Canopy: a red box roof, the scalloped red awning over the aisle with a white edge, warm lamps under it.
  b.box(-L - 0.08, -D - 0.05, top, L + 0.08, 0.1, top + 0.22, brick, true, true, '#e9e4d8');
  for (const z of [top + 0.02, top + 0.18]) b.box(-L - 0.1, -D - 0.07, z, L + 0.1, 0.12, z + 0.03, '#f4efe4', false);
  const y1 = STALL.overhang, z1 = roofZ(y1);
  for (let i = 0; i < 10; i++) {
    const w = (2 * L + 0.16) / 10, xa = -L - 0.08 + i * w, xb = xa + w;
    b.quad2([xa, 0.1, top + 0.05], [xb, 0.1, top + 0.05], [xb, y1, z1], [xa, y1, z1], red);
    b.quad2([xa, y1, z1], [xb, y1, z1], [xb, y1, z1 - 0.16], [xa, y1, z1 - 0.16], red);
    b.tri([xb, y1, z1 - 0.16], [xa, y1, z1 - 0.16], [(xa + xb) / 2, y1, z1 - 0.27], '#fbf3e4'); b.tri([xa, y1, z1 - 0.16], [xb, y1, z1 - 0.16], [(xa + xb) / 2, y1, z1 - 0.27], '#fbf3e4');
  }
  for (let i = 0; i < 4; i++) { const x = -L + 0.6 + i * 0.93; b.box(x - 0.008, -0.4, 2.12, x + 0.008, -0.384, top, T.steelDark, false); b.box(x - 0.12, -0.5, 1.98, x + 0.12, -0.28, 2.12, red, true); b.box(x - 0.07, -0.45, 1.93, x + 0.07, -0.33, 1.98, '#fff0b8', false, true); }
  // Ends and back closed to the ground.
  b.box(-L, -D, SKIRT_FOOT, L, 0, 0.35, T.steelDark, false);
  return b.done('poffertjes');
}
