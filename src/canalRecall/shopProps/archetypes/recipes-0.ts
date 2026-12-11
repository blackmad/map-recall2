// Shop interiors, part 0 (lane shop-interiors-20261211): archetypes the gallery never had, from David's 12-11 ride
// notes: an estate agent's / travel agent's office (famServices, ee4d4a77: "monitors, desks"), a lamp shop
// (34fc9d56, Electro Walst) and an appliance showroom (8318be3f, Coolblue: "an appliance store, not a cellphone
// store"). Same frame and helpers as parts 1-4: x along the front, y up from z0, z toward the street (back wall -1.78).

import type { InteriorCtx } from './ctx.js';

export function interiorPart0(c: InteriorCtx): boolean {
  const { M, box, cyl, sph, addPendants, addPlant, addBoard, tpl, vi, hw, z0, z1 } = c;
  if (tpl === 'office') {
    // Makelaar / office: a wall of lit listing photos, two desks facing the street with monitors and task chairs.
    box(hw * 1.9, 0.04, 0.6, 0, z1 - 0.08, -0.9, M(0xf8fcff, 0xf4f8ff, 0.9));
    const frame = M(0x22262c), photo = [M(0x8ab4d8, 0x8ab4d8, 0.5), M(0xb8946a, 0xb8946a, 0.5), M(0x6a9a5a, 0x6a9a5a, 0.5), M(0xc86a4a, 0xc86a4a, 0.5)];
    for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) {
      const x = -hw * 0.75 + k * hw * 0.5, y = z0 + 1.25 + r * 0.5;
      box(0.4, 0.36, 0.02, x, y, -1.76, frame);
      box(0.36, 0.22, 0.01, x, y + 0.04, -1.745, photo[(k + r + vi) % photo.length]);
      box(0.36, 0.06, 0.01, x, y - 0.12, -1.745, M(0xf4f4f0));
    }
    const top = M(0xf4f2ee), leg = M(0x3a3c40), screen = M(0x1a1c20), lit = M(0xd8ecff, 0xbcdcff, 0.85), chair = M(0x2a2c30);
    for (const dx of hw > 1.4 ? [-hw * 0.48, hw * 0.48] : [0]) {
      box(1.3, 0.04, 0.7, dx, z0 + 0.74, -0.95, top);
      for (const sx of [-0.6, 0.6]) box(0.04, 0.72, 0.6, dx + sx, z0 + 0.36, -0.95, leg);
      box(0.56, 0.34, 0.03, dx, z0 + 1.0, -1.18, screen);
      box(0.52, 0.3, 0.01, dx, z0 + 1.0, -1.16, lit);
      box(0.06, 0.12, 0.06, dx, z0 + 0.8, -1.2, leg);
      box(0.46, 0.05, 0.46, dx, z0 + 0.48, -0.5, chair);
      box(0.44, 0.5, 0.05, dx, z0 + 0.78, -0.28, chair);
      cyl(0.03, 0.03, 0.42, dx, z0 + 0.24, -0.5, leg, 6);
    }
    addPlant(hw * 0.88, z0, -1.5, 1.1);
    addBoard(hw * 0.9, 0.3, -hw * 0.45, z0 + 2.2, -1.74, 'TE KOOP • TE HUUR', [['WONINGEN IN WEST', '']], '#2c3a4e', '#ffffff', '#d9a441');
    return true;
  }
  if (tpl === 'lighting') {
    // Lamp shop: a ceiling hung with lit pendants of many shapes at staggered heights, table lamps along a low
    // counter, two floor lamps. Every shade glows.
    const cord = M(0x1c1a18), warm = [0xfff0c8, 0xffe2a0, 0xffd27a, 0xf6f2ea];
    const n = Math.max(4, Math.round(hw * 3));
    for (let i = 0; i < n; i++) for (let row = 0; row < 2; row++) {
      const x = -hw * 0.88 + (i + 0.5 + row * 0.5) * (hw * 1.76 / (n + 0.5)), z = row ? -1.3 : -0.75, drop = 0.3 + ((i * 7 + row * 3 + vi) % 5) * 0.12;
      const hex = warm[(i + row) % warm.length], shade = M(hex, hex, 0.9);
      box(0.015, drop, 0.015, x, z1 - drop / 2, z, cord);
      const k = (i + row * 2 + vi) % 3;
      if (k === 0) sph(0.13, x, z1 - drop - 0.1, z, shade);
      else if (k === 1) cyl(0.06, 0.2, 0.18, x, z1 - drop - 0.09, z, shade, 8);
      else cyl(0.16, 0.16, 0.05, x, z1 - drop - 0.02, z, shade, 10);
    }
    box(hw * 1.8, 0.7, 0.5, 0, z0 + 0.35, -1.5, M(0x4c4640));
    box(hw * 1.84, 0.04, 0.54, 0, z0 + 0.72, -1.5, M(0x7a7066));
    for (let i = 0; i < 4; i++) {
      const x = -hw * 0.7 + i * hw * 0.47;
      cyl(0.02, 0.06, 0.32, x, z0 + 0.9, -1.5, M(0x3a342e), 6);
      cyl(0.09, 0.15, 0.2, x, z0 + 1.12, -1.5, M(0xf6eedc, 0xffe6b0, 0.85), 8);
    }
    for (const x of [-hw * 0.8, hw * 0.8]) {
      cyl(0.015, 0.015, 1.5, x, z0 + 0.75, -0.6, M(0x2a2826), 6);
      cyl(0.1, 0.18, 0.26, x, z0 + 1.6, -0.6, M(0xf4e6c8, 0xffdc98, 0.85), 8);
    }
    return true;
  }
  if (tpl === 'appliance') {
    // Appliance showroom: a TV wall over fridges and front loaders in white and steel, strip lit, price cards.
    box(hw * 1.9, 0.04, 0.12, 0, z1 - 0.12, -0.9, M(0xf8fcff, 0xf6faff, 0.95));
    box(hw * 1.9, 0.04, 0.12, 0, z1 - 0.12, -1.5, M(0xf8fcff, 0xf6faff, 0.95));
    const tvs = [M(0x3a7ac8, 0x3a7ac8, 0.7), M(0xe89a48, 0xe89a48, 0.7), M(0x48a868, 0x48a868, 0.7)];
    for (let i = 0; i < 3; i++) {
      const x = -hw * 0.6 + i * hw * 0.6;
      box(hw * 0.52, 0.34, 0.04, x, z0 + 1.95, -1.76, M(0x121418));
      box(hw * 0.48, 0.3, 0.01, x, z0 + 1.95, -1.735, tvs[(i + vi) % tvs.length]);
    }
    const white = M(0xf4f5f6), steel = M(0xb8bec4), door = M(0x2a3a4a), ring = M(0x8a949c), orange = M(0xff6a1a, 0xff6a1a, 0.6);
    const n = Math.max(3, Math.round(hw * 2.2));
    for (let i = 0; i < n; i++) {
      const x = -hw * 0.85 + (i + 0.5) * (hw * 1.7 / n), tall = i % 2 === 0;
      if (tall) {
        box(0.6, 1.75, 0.62, x, z0 + 0.875, -1.4, i % 4 === 0 ? steel : white);
        box(0.02, 0.5, 0.03, x + 0.24, z0 + 1.35, -1.08, M(0x8a9096));
        box(0.58, 0.01, 0.01, x, z0 + 1.1, -1.085, M(0x9aa0a6));
      } else {
        box(0.6, 0.85, 0.6, x, z0 + 0.425, -1.4, white);
        cyl(0.21, 0.21, 0.03, x, z0 + 0.46, -1.09, ring, 12).rotation.x = Math.PI / 2;
        cyl(0.17, 0.17, 0.035, x, z0 + 0.46, -1.085, door, 12).rotation.x = Math.PI / 2;
      }
      box(0.16, 0.08, 0.01, x, z0 + 0.12, -1.09, orange);
    }
    addBoard(hw * 0.9, 0.28, 0, z0 + 2.38, -1.74, 'WITGOED • TV • KEUKEN', [['VANDAAG BESTELD, MORGEN IN HUIS', '']], '#1d5fb4', '#ffffff', '#ff6a1a');
    return true;
  }
  return false;
}
