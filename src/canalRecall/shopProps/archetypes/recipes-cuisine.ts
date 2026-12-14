// Cuisine-specific restaurant 3D interiors (japanese, asian, indian, steakhouse, mexican; pizzeria already lives in
// recipes-2.ts). Uses the shared InteriorCtx recorder so both the Shopfronts gallery and the game's near-room chunks
// render identical geometry.
import type { InteriorCtx } from './ctx.js';

export function interiorPartCuisine(c: InteriorCtx): boolean {
  const { g, tpl, vi, hw, z0, z1, M, box, cyl, sph, addPendants, addPlant, addBoard } = c;
  if (tpl === 'japanese') {
    // Pale cedar/birch slatted ramen & sushi bar: warm linear timber counter facing window, indigo noren half-curtain
    // across top, soft rice-paper pendant lanterns, sake bottle shelf on back wall.
    const cedar = M([0xcfa97e, 0xc2986c, 0xd4b28a, 0xb88c60][vi]);
    const darkWood = M(0x282320);
    const indigo = M([0x223048, 0x2a3444, 0x3b2628, 0x263834][vi]);
    const paper = M(0xfff4dc, 0xffd698, 0.92);
    // Warm rice-paper globe lanterns along the ceiling
    for (const lx of [-hw * 0.52, 0, hw * 0.52]) {
      box(0.018, 0.34, 0.018, lx, z1 - 0.17, -0.72, darkWood);
      sph(0.11, lx, z1 - 0.42, -0.72, paper);
      box(0.09, 0.025, 0.09, lx, z1 - 0.31, -0.72, darkWood);
      box(0.09, 0.025, 0.09, lx, z1 - 0.53, -0.72, darkWood);
    }
    // Vertical cedar slats along the back wall
    const slats = Math.max(5, Math.floor((hw * 1.8) / 0.22));
    for (let i = 0; i < slats; i++) {
      const sx = -hw * 0.86 + (i + 0.5) * ((hw * 1.72) / slats);
      box(0.055, z1 - z0 - 0.2, 0.04, sx, (z0 + z1) / 2, -1.72, cedar);
    }
    // Sake bottle shelf & minimalist menu board on back wall
    box(hw * 1.35, 0.04, 0.26, 0, z0 + 1.12, -1.58, darkWood);
    const bottles = [M(0x2e4a38), M(0x1f2836), M(0xd8ccb8), M(0x6e2824), M(0x3a4834)];
    for (let i = 0, bx = -hw * 0.56; bx <= hw * 0.56; bx += 0.22, i++) {
      cyl(0.032, 0.038, 0.26, bx, z0 + 1.27, -1.56, bottles[i % bottles.length], 8);
    }
    addBoard(hw * 0.82, 0.38, 0, z1 - 0.42, -1.66, 'RAMEN • SUSHI', [['TONKOTSU RAMEN', '€16'], ['SALMON SASHIMI', '€14']], '#1e2022', '#f4ede0', '#c89a56');
    // Hanging indigo noren cloth panels near the front glass
    const panels = Math.max(3, Math.floor((hw * 1.8) / 0.52));
    const pw = (hw * 1.82) / panels;
    for (let i = 0; i < panels; i++) {
      const px = -hw * 0.91 + (i + 0.5) * pw;
      box(pw - 0.05, 0.46, 0.02, px, z1 - 0.28, -0.18, indigo);
    }
    // Cedar counter & stools near the window
    box(hw * 1.66, 0.84, 0.48, 0, z0 + 0.42, -0.68, cedar);
    box(hw * 1.72, 0.055, 0.54, 0, z0 + 0.86, -0.68, M(0xdcc098));
    // Ramen bowls on the counter
    for (const bx of [-hw * 0.44, hw * 0.06, hw * 0.48]) {
      cyl(0.1, 0.065, 0.085, bx, z0 + 0.93, -0.66, darkWood, 10);
      cyl(0.085, 0.085, 0.015, bx, z0 + 0.965, -0.66, M(0xe6c888), 10);
    }
    // Wooden counter stools
    for (const sx of [-hw * 0.55, 0, hw * 0.55]) {
      cyl(0.14, 0.14, 0.04, sx, z0 + 0.58, -0.34, cedar, 10);
      cyl(0.03, 0.035, 0.56, sx, z0 + 0.28, -0.34, darkWood, 8);
    }
    return true;
  }

  if (tpl === 'asian') {
    // East/Southeast Asian noodle, dim sum & stir-fry dining room: warm lacquered timber, glowing red-and-gold
    // hanging lanterns, lattice screen on back wall, dining tables with steaming bowls.
    const lacquer = M([0x4a221c, 0x2e221e, 0x5c241c, 0x322820][vi]);
    const gold = M(0xd8a840, 0x6a4a12, 0.22);
    const lanternRed = M(0xd82820, 0xff4c28, 0.88);
    const wood = M(0x7c5434);
    // Glowing red-and-gold paper lanterns hanging from ceiling
    for (const lx of [-hw * 0.55, 0, hw * 0.55]) {
      box(0.018, 0.3, 0.018, lx, z1 - 0.15, -0.62, M(0x1c1816));
      sph(0.13, lx, z1 - 0.4, -0.62, lanternRed);
      cyl(0.055, 0.055, 0.03, lx, z1 - 0.27, -0.62, gold, 10);
      cyl(0.055, 0.055, 0.03, lx, z1 - 0.53, -0.62, gold, 10);
    }
    // Back-wall wooden lattice & menu board
    box(hw * 1.88, 0.06, 0.05, 0, z0 + 1.15, -1.72, lacquer);
    for (let x = -hw * 0.78; x <= hw * 0.78; x += 0.36) {
      box(0.035, 0.92, 0.04, x, z0 + 1.62, -1.72, lacquer);
    }
    addBoard(hw * 1.06, 0.44, 0, z0 + 1.54, -1.66, 'DIM SUM • NOODLES', [['PEKING DUCK', '€19'], ['PAD THAI', '€15'], ['WONTON SOEP', '€9']], '#3c1614', '#f8ecd2', '#d8a840');
    // Serving counter at mid-back
    box(hw * 1.48, 0.82, 0.46, 0, z0 + 0.41, -1.32, lacquer);
    box(hw * 1.52, 0.05, 0.5, 0, z0 + 0.84, -1.32, wood);
    // Bamboo steamer stacks on the counter
    for (const sx of [-hw * 0.36, hw * 0.32]) {
      for (let tier = 0; tier < 3; tier++) cyl(0.13, 0.13, 0.07, sx, z0 + 0.9 + tier * 0.075, -1.3, M(0xd2b07c), 10);
    }
    // Warm timber dining tables in front
    for (const tx of [-hw * 0.42, hw * 0.42]) {
      box(0.68, 0.05, 0.58, tx, z0 + 0.74, -0.58, wood);
      cyl(0.04, 0.04, 0.72, tx, z0 + 0.36, -0.58, lacquer, 8);
      cyl(0.08, 0.06, 0.07, tx - 0.12, z0 + 0.8, -0.56, M(0xf0ece4), 10);
      cyl(0.055, 0.055, 0.11, tx + 0.16, z0 + 0.82, -0.58, M(0x9e2420), 8);
    }
    addPlant(hw * 0.8, z0, -0.62, 0.85);
    return true;
  }

  if (tpl === 'indian') {
    // Warm amber Indian/South Asian dining room: ochre/terracotta plaster, brass-framed arch niches with spice ledges &
    // pierced brass lanterns, copper tandoor & handi buffet counter, crisp linen dining tables with brass thali settings.
    const brass = M(0xd4a442, 0x6e4e14, 0.25, 0.32, 0.68);
    const drape = M([0x681c26, 0x541e2c, 0x74281e, 0x26423c][vi]);
    const linen = M(0xf6efe2);
    const wood = M(0x4a261a);
    const copper = M(0xc86e3c, 0x482210, 0.12, 0.35, 0.62);
    const lanternGlow = M(0xffe498, 0xffbe48, 0.92);
    const spices = [M(0xe8a828), M(0xc83224), M(0x4a8238), M(0xd86c28)];
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xffdc92, 0xffb848, 0x9c742c);
    // Burgundy accent curtains framing left & right window edges
    box(0.22, z1 - z0 - 0.1, 0.14, -hw * 0.92, (z0 + z1) / 2, -0.22, drape);
    box(0.22, z1 - z0 - 0.1, 0.14, hw * 0.92, (z0 + z1) / 2, -0.22, drape);
    // Warm brass-framed arch alcoves + hanging pierced brass lanterns + spice shelf on the back wall
    box(hw * 1.54, 0.04, 0.22, 0, z0 + 0.96, -1.6, wood);
    for (const [ni, nx] of [-hw * 0.52, 0, hw * 0.52].entries()) {
      cyl(0.24, 0.24, 0.04, nx, z0 + 1.9, -1.728, brass, 12).rotation.x = Math.PI / 2;
      box(0.52, 0.86, 0.04, nx, z0 + 1.48, -1.72, brass);
      box(0.42, 0.76, 0.02, nx, z0 + 1.48, -1.688, drape);
      // Hanging glowing brass lantern inside each alcove
      box(0.014, 0.22, 0.014, nx, z0 + 1.78, -1.58, brass);
      cyl(0, 0.075, 0.07, nx, z0 + 1.63, -1.58, brass, 6);
      cyl(0.068, 0.052, 0.14, nx, z0 + 1.53, -1.58, lanternGlow, 8);
      cyl(0.045, 0.01, 0.04, nx, z0 + 1.44, -1.58, brass, 6);
      // Colorful spice jars standing on the timber ledge
      for (const [si, ox] of [-0.1, 0.1].entries()) {
        cyl(0.036, 0.036, 0.11, nx + ox, z0 + 1.035, -1.58, spices[(ni * 2 + si) % spices.length], 8);
        cyl(0.038, 0.038, 0.02, nx + ox, z0 + 1.1, -1.58, brass, 8);
      }
    }
    // Hammered copper tandoor & handi buffet sideboard at mid-back
    const cbW = Math.min(hw * 1.24, 1.52);
    box(cbW, 0.66, 0.4, 0, z0 + 0.33, -1.26, wood);
    box(cbW + 0.04, 0.04, 0.44, 0, z0 + 0.68, -1.26, brass);
    cyl(0.11, 0.13, 0.06, 0, z0 + 0.73, -1.26, brass, 10);
    sph(0.14, 0, z0 + 0.85, -1.26, copper).scale.set(1.15, 0.78, 1.15);
    cyl(0.11, 0.09, 0.04, 0, z0 + 0.96, -1.26, brass, 10);
    sph(0.03, 0, z0 + 1.0, -1.26, brass);
    for (const hx of [-cbW * 0.34, cbW * 0.34]) {
      sph(0.1, hx, z0 + 0.78, -1.26, copper).scale.set(1.1, 0.72, 1.1);
      cyl(0.08, 0.065, 0.03, hx, z0 + 0.85, -1.26, brass, 10);
    }
    // White-linen dining tables with brass thali platters, katori curry bowls, copper vessels & carved wood chairs
    const tw = Math.min(hw * 0.74, 0.82);
    for (const tx of [-hw * 0.44, hw * 0.44]) {
      box(tw, 0.34, 0.54, tx, z0 + 0.57, -0.66, linen);
      cyl(0.04, 0.04, 0.4, tx, z0 + 0.2, -0.66, wood, 8);
      // Brass thali platter + 3 vibrant curry katori bowls
      cyl(0.14, 0.13, 0.018, tx - tw * 0.16, z0 + 0.75, -0.64, brass, 12);
      for (const [ki, [ox, oz]] of [[-0.06, -0.04], [0.06, -0.04], [0, 0.05]].entries()) {
        cyl(0.036, 0.028, 0.032, tx - tw * 0.16 + ox, z0 + 0.775, -0.64 + oz, spices[(ki + vi) % spices.length], 8);
      }
      cyl(0.085, 0.068, 0.07, tx + tw * 0.2, z0 + 0.78, -0.68, copper, 10);
      cyl(0.025, 0.03, 0.12, tx + tw * 0.12, z0 + 0.8, -0.56, brass, 8);
      // Carved dark-wood dining chair in front
      box(0.32, 0.045, 0.22, tx, z0 + 0.42, -0.26, wood);
      box(0.3, 0.34, 0.04, tx, z0 + 0.61, -0.17, drape);
    }
    return true;
  }

  if (tpl === 'steakhouse') {
    // Dark-timber & leather steakhouse / grill room: charcoal & espresso wainscoting, tufted oxblood/cognac booths,
    // heavy oak tables with warm glowing table lamps, back-wall wine & spirits rack.
    const leather = M([0x5a1c1e, 0x6e3a20, 0x3a241c, 0x4c1e22][vi]);
    const oak = M(0x5c3c24);
    const iron = M(0x1c1c1e, 0, 0, 0.45, 0.55);
    const warmGlow = M(0xffd278, 0xffa838, 0.95);
    addPendants([-hw * 0.48, hw * 0.48], 0xffd27c, 0xffa83c, 0x1e1c1a);
    // Back-wall dark wine & bottle rack + menu board
    box(hw * 1.82, 1.32, 0.24, 0, z0 + 1.24, -1.64, M(0x281e18));
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.84 + r * 0.34;
      box(hw * 1.72, 0.035, 0.22, 0, sy, -1.56, oak);
      for (let x = -hw * 0.72; x <= hw * 0.72; x += 0.22) {
        cyl(0.032, 0.036, 0.24, x, sy + 0.14, -1.54, M(0x243426), 8);
      }
    }
    addBoard(hw * 0.92, 0.4, 0, z1 - 0.38, -1.62, 'GRILL • STEAKHOUSE', [['RIB-EYE 300G', '€29'], ['ENTRECOTE', '€27']], '#1a1816', '#f2e4c8', '#d49a42');
    // Tufted leather booths & heavy dark-oak tables in front
    for (const bx of [-hw * 0.44, hw * 0.44]) {
      box(0.74, 0.96, 0.22, bx, z0 + 0.48, -1.04, leather);
      box(0.74, 0.16, 0.46, bx, z0 + 0.42, -0.82, leather);
      box(0.76, 0.06, 0.56, bx, z0 + 0.74, -0.44, oak);
      box(0.08, 0.72, 0.08, bx, z0 + 0.36, -0.44, iron);
      // Warm amber table lamp on each table
      cyl(0.05, 0.07, 0.14, bx + 0.18, z0 + 0.84, -0.44, warmGlow, 10);
    }
    return true;
  }

  if (tpl === 'mexican') {
    // Lively terracotta & cobalt Mexican / Latin / Tapas bar: tiled serving bar, warm globe pendants, colourful
    // wooden stools, ceramic agave/cactus pots, warm chalkboard menu.
    const terra = M([0xb84c2c, 0xc45a32, 0x9e3e24, 0xc86e2e][vi]);
    const tile = M([0x24566e, 0x2a6c64, 0x2c4e7c, 0x366452][vi]);
    const wood = M(0x8c5e36);
    const stoolColors = [M(0xd4482c), M(0x2a746c), M(0xe6a828), M(0x2c5684)];
    addPendants([-hw * 0.56, -hw * 0.18, hw * 0.18, hw * 0.56], 0xffe49c, 0xffc052, 0xb84c2c);
    addBoard(hw * 1.12, 0.46, 0, z0 + 1.56, -1.66, 'TACOS • MEZCAL • TAPAS', [['TACOS AL PASTOR', '€13'], ['GUACAMOLE', '€8'], ['MARGARITA', '€11']], '#1e2c32', '#f8f2e4', '#e6a828');
    // Tiled serving bar along mid-back
    box(hw * 1.56, 0.86, 0.48, 0, z0 + 0.43, -1.26, terra);
    box(hw * 1.56, 0.24, 0.5, 0, z0 + 0.52, -1.26, tile);
    box(hw * 1.62, 0.055, 0.54, 0, z0 + 0.89, -1.26, wood);
    // Warm bar tables & colourful stools near the glass
    for (let i = 0, tx = -hw * 0.46; tx <= hw * 0.46; tx += hw * 0.92, i++) {
      box(0.66, 0.05, 0.56, tx, z0 + 0.74, -0.54, wood);
      cyl(0.035, 0.04, 0.72, tx, z0 + 0.36, -0.54, M(0x242220), 8);
      cyl(0.14, 0.14, 0.045, tx - 0.26, z0 + 0.48, -0.32, stoolColors[i % stoolColors.length], 10);
      cyl(0.025, 0.03, 0.46, tx - 0.26, z0 + 0.23, -0.32, wood, 8);
      cyl(0.14, 0.14, 0.045, tx + 0.26, z0 + 0.48, -0.32, stoolColors[(i + 2) % stoolColors.length], 10);
      cyl(0.025, 0.03, 0.46, tx + 0.26, z0 + 0.23, -0.32, wood, 8);
    }
    addPlant(-hw * 0.8, z0, -0.62, 0.9);
    addPlant(hw * 0.8, z0, -0.62, 0.8);
    return true;
  }

  return false;
}
