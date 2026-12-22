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
  if (tpl === 'coffeeBar') {
    // Artisanal / specialty coffee shop (feedback c544841b): warm minimalist oak espresso bar, stainless La Marzocco
    // espresso machine, brass pour-over rack, floating oak shelves of specialty bean bags, glass pastry dome, warm globes.
    addPendants([-hw * 0.52, 0, hw * 0.52], 0xfff2d0, 0xffd688, 0xf2ece2);
    const oak = M(0xc8a474), paleOak = M(0xdcc098), cream = M(0xf6f2ea), steel = M(0xd0d6dc, 0, 0, 0.2, 0.85);
    const matte = M(0x282624), brass = M(0xd8a848, 0, 0, 0.22, 0.82);
    const bags = [M(0xd85838), M(0x2e6e58), M(0xe8a830), M(0x3a5a8c), M(0xc86878)];
    addBoard(hw * 0.95, 0.34, -hw * 0.25, z1 - 0.38, -1.72, 'SPECIALTY COFFEE', [['FLAT WHITE • FILTER', '€3.80'], ['SINGLE ORIGIN BEANS', '€12.50']], '#f6f2ea', '#282624', '#c88838');
    // Floating pale-oak shelves with specialty coffee bean bags & ceramic pour-over drippers
    for (let r = 0; r < 2; r++) {
      const sy = z0 + 1.05 + r * 0.36;
      box(hw * 1.72, 0.035, 0.24, 0, sy, -1.6, paleOak);
      for (let i = 0, x = -hw * 0.72; x <= hw * 0.72; x += 0.26, i++) {
        box(0.12, 0.2, 0.08, x, sy + 0.12, -1.58, bags[(i + r + vi) % bags.length]);
      }
    }
    // Minimalist pale-oak espresso bar counter with warm white terrazzo top
    box(hw * 1.62, 0.84, 0.58, -hw * 0.06, z0 + 0.42, -0.82, oak);
    box(hw * 1.66, 0.05, 0.62, -hw * 0.06, z0 + 0.865, -0.82, cream);
    // Stainless La Marzocco espresso machine + dual hopper grinder
    box(0.68, 0.36, 0.42, -hw * 0.34, z0 + 1.07, -0.86, steel);
    box(0.64, 0.06, 0.12, -hw * 0.34, z0 + 1.28, -0.86, matte);
    cyl(0.06, 0.04, 0.22, -hw * 0.34 + 0.48, z0 + 1.0, -0.86, matte, 10);
    // Brass pour-over dripper bar & ceramic cups on right of counter
    box(0.42, 0.03, 0.18, hw * 0.34, z0 + 0.9, -0.8, brass);
    for (const dx of [-0.12, 0.12]) cyl(0.045, 0.02, 0.08, hw * 0.34 + dx, z0 + 0.96, -0.8, cream, 8);
    // Pastry cloche on foreground right
    cyl(0.14, 0.14, 0.03, hw * 0.58, z0 + 0.9, -0.78, paleOak, 12);
    sph(0.08, hw * 0.58, z0 + 0.96, -0.78, M(0xd89440)).scale.set(1.2, 0.7, 0.9);
    addPlant(hw * 0.82, z0, -1.42, 1.05);
    return true;
  }
  if (tpl === 'locksmith') {
    // Key store / locksmith / sleutelmaker (feedback 10bafcd5): pegged key-blank wall with rows of brass/silver keys,
    // key-cutting grinder on solid workshop workbench, padlock rack, bright LED strip, yellow 'SLEUTELS • SLOTEN' board.
    box(hw * 1.8, 0.04, 0.12, 0, z1 - 0.12, -0.86, M(0xf8fcff, 0xfff8e0, 0.95));
    const board = M(0x3a3e44), brass = M(0xe4bc38, 0, 0, 0.25, 0.82), silver = M(0xc8ced4, 0, 0, 0.22, 0.88);
    const bench = M(0xb89464), yellow = M(0xf2c419), dark = M(0x24262a);
    addBoard(hw * 1.15, 0.34, 0, z1 - 0.36, -1.68, 'SLEUTELS • SLOTEN', [['HUISSLEUTELS • AUTOSLEUTELS', 'KLAAR TERWIJL U WACHT']], '#f2c419', '#1a1a1a', '#24262a');
    // Pegboard key-blank display wall with shimmering rows of brass & silver key blanks
    box(hw * 1.84, 1.24, 0.05, 0, z0 + 1.18, -1.72, board);
    for (let r = 0; r < 4; r++) {
      const ky = z0 + 0.76 + r * 0.28;
      for (let i = 0, x = -hw * 0.8; x <= hw * 0.8; x += 0.2, i++) {
        box(0.05, 0.14, 0.02, x, ky, -1.68, (i + r) % 2 === 0 ? brass : silver);
      }
    }
    // Solid timber locksmith workbench + yellow accent kickplate
    box(hw * 1.62, 0.78, 0.56, -hw * 0.06, z0 + 0.39, -0.78, dark);
    box(hw * 1.66, 0.06, 0.6, -hw * 0.06, z0 + 0.81, -0.78, bench);
    box(hw * 1.56, 0.14, 0.04, -hw * 0.06, z0 + 0.16, -0.49, yellow);
    // Key-cutting machine on left-center of workbench
    box(0.46, 0.26, 0.32, -hw * 0.36, z0 + 0.97, -0.78, M(0x2a588c));
    cyl(0.08, 0.08, 0.04, -hw * 0.36, z0 + 1.0, -0.6, silver, 12).rotation.x = Math.PI / 2;
    // Padlock & cylinder display stand on right of bench
    box(0.44, 0.32, 0.12, hw * 0.38, z0 + 1.0, -0.76, yellow);
    for (let k = -1; k <= 1; k++) box(0.08, 0.1, 0.04, hw * 0.38 + k * 0.13, z0 + 1.0, -0.69, brass);
    return true;
  }
  if (tpl === 'casino') {
    // Casino / amusement arcade (store backlog 2026-12-21: Flash Casino, Lucky Jack, Casino City): a dim red hall, a row of
    // slot machines against the back wall with lit screens and gold trim, stools in front, a gold board over them.
    box(hw * 1.8, 0.04, 0.12, 0, z1 - 0.12, -0.9, M(0xffd68a, 0xffc860, 0.9));
    const cab = M(0x1c1a20), trim = M(0xe8b830, 0, 0, 0.3, 0.8), stool = M(0x8c1c24), steel = M(0x9aa0a6);
    const screens = [M(0x3ad0ff, 0x3ad0ff, 0.9), M(0xff4a8a, 0xff4a8a, 0.9), M(0xffd23c, 0xffd23c, 0.9), M(0x58e078, 0x58e078, 0.9)];
    addBoard(hw * 1.1, 0.32, 0, z1 - 0.42, -1.72, 'CASINO', [['SPEELAUTOMATEN', '18+']], '#121014', '#ffd23c', '#e8b830');
    const n = Math.max(2, Math.min(6, Math.floor((hw * 1.7) / 0.62)));
    for (let i = 0; i < n; i++) {
      const x = -hw * 0.85 + (i + 0.5) * (hw * 1.7) / n;
      box(0.54, 1.5, 0.5, x, z0 + 0.75, -1.45, cab);
      box(0.44, 0.36, 0.02, x, z0 + 1.2, -1.19, screens[(i + vi) % screens.length]);
      box(0.44, 0.16, 0.02, x, z0 + 0.86, -1.19, screens[(i + vi + 2) % screens.length]);
      box(0.56, 0.05, 0.52, x, z0 + 1.52, -1.45, trim);
      box(0.5, 0.04, 0.2, x, z0 + 0.66, -1.12, trim);
      cyl(0.17, 0.17, 0.05, x, z0 + 0.62, -0.7, stool, 12);
      cyl(0.025, 0.025, 0.6, x, z0 + 0.3, -0.7, steel, 6);
    }
    return true;
  }
  if (tpl === 'vape') {
    // Vape / e-cigarette shop (feedback 92265097): glowing cyan & magenta LED accent strips, backlit tiered vitrines
    // stocked with colourful e-liquid bottles & pod kits, modern dark glass display counter.
    cyl(0.022, 0.022, hw * 1.68, 0, z1 - 0.16, -1.66, M(0x4ce0f5, 0x38d8f0, 0.95), 8).rotation.z = Math.PI / 2;
    const slate = M(0x222630), glassShelf = M(0xc8eaf4, 0x80d8f0, 0.25), neon = M(0x4ce0f5, 0x4ce0f5, 0.9);
    const bottles = [M(0x4ce0f5), M(0xf058a8), M(0x58e078), M(0xf4b828), M(0x9c68f0)];
    addBoard(hw * 1.05, 0.32, 0, z1 - 0.42, -1.7, 'VAPE • E-LIQUIDS', [['PODS • COILS • FLAVORS', '18+']], '#181c26', '#4ce0f5', '#f058a8');
    // Backlit tiered wall vitrine with rows of colourful e-liquid bottles
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.56 + r * 0.36;
      box(hw * 1.76, 0.03, 0.26, 0, sy, -1.58, glassShelf);
      box(hw * 1.72, 0.015, 0.02, 0, sy + 0.02, -1.68, neon);
      for (let i = 0, x = -hw * 0.76; x <= hw * 0.76; x += 0.22, i++) {
        cyl(0.03, 0.03, 0.15, x, sy + 0.095, -1.56, bottles[(i + r + vi) % bottles.length], 8);
      }
    }
    // Front dark showcase counter with glowing cyan trim & pod boxes
    box(hw * 1.54, 0.76, 0.52, 0, z0 + 0.38, -0.74, slate);
    box(hw * 1.56, 0.04, 0.56, 0, z0 + 0.78, -0.74, glassShelf);
    box(hw * 1.5, 0.03, 0.03, 0, z0 + 0.72, -0.46, M(0xf058a8, 0xf058a8, 0.9));
    for (let i = 0, x = -hw * 0.54; x <= hw * 0.54; x += 0.36, i++) {
      box(0.18, 0.1, 0.14, x, z0 + 0.85, -0.74, bottles[i % bottles.length]);
    }
    return true;
  }
  if (tpl === 'musicStore') {
    // Piano / musical instrument store (feedback a1a86844): glossy ebony upright piano with ivory & black keys in the
    // front window, hanging acoustic guitars along the warm back wall, brass horn & warm pendant lights.
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xffe8b0, 0xffcc68, 0x261c16);
    const ebony = M(0x1c1a1c, 0, 0, 0.2, 0.18), ivory = M(0xf8f6f0), walnut = M(0x7c4e2a), spruce = M(0xdcb474), brass = M(0xe4bc48, 0, 0, 0.2, 0.85);
    addBoard(hw * 1.05, 0.34, 0, z1 - 0.36, -1.7, 'PIANO • MUZIEK', [['PIANO\'S • GITAREN • ACCESSOIRES', '']], '#261c16', '#f4e6c4', '#d8a848');
    // Hanging acoustic guitars along the back wall
    for (let i = 0, x = -hw * 0.7; x <= hw * 0.7; x += hw * 0.46, i++) {
      cyl(0.14, 0.16, 0.07, x, z0 + 1.24, -1.66, i % 2 === 0 ? spruce : walnut, 12).rotation.x = Math.PI / 2;
      box(0.05, 0.46, 0.04, x, z0 + 1.58, -1.66, walnut);
      cyl(0.045, 0.045, 0.02, x, z0 + 1.26, -1.62, ebony, 10).rotation.x = Math.PI / 2;
    }
    // Glossy ebony upright piano right in the front window with unmistakable white & black keyboard!
    const px = -hw * 0.16, pz = -0.82;
    box(1.36, 1.18, 0.52, px, z0 + 0.59, pz, ebony);
    box(1.32, 0.14, 0.32, px, z0 + 0.74, pz + 0.3, ebony); // keybed
    box(1.22, 0.04, 0.22, px, z0 + 0.83, pz + 0.32, ivory); // white ivory keys
    for (let k = -5; k <= 5; k++) {
      if (k === -2 || k === 2) continue;
      box(0.04, 0.035, 0.12, px + k * 0.1, z0 + 0.86, pz + 0.28, ebony); // black sharp keys
    }
    box(0.36, 0.26, 0.02, px, z0 + 1.02, pz + 0.28, ivory); // open sheet music
    for (const ped of [-0.1, 0, 0.1]) box(0.03, 0.03, 0.1, px + ped, z0 + 0.06, pz + 0.28, brass);
    // Piano bench in front + brass horn stand on right
    box(0.68, 0.06, 0.32, px, z0 + 0.46, pz + 0.52, ebony);
    for (const bx of [-0.28, 0.28]) box(0.04, 0.44, 0.26, px + bx, z0 + 0.22, pz + 0.52, ebony);
    cyl(0.02, 0.02, 0.9, hw * 0.62, z0 + 0.45, -0.78, ebony, 6);
    cyl(0.14, 0.04, 0.26, hw * 0.62, z0 + 0.98, -0.78, brass, 10);
    return true;
  }
  if (tpl === 'queerBar') {
    // Bright modern Amsterdam queer bar (Pamela / feedback 2011111c — never a sad dark brown bar!):
    // Warm blush/cream walls, illuminated rainbow neon strip, backlit bottle shelves, pale marble bar counter, colourful stools.
    addPendants([-hw * 0.52, 0, hw * 0.52], 0xffe8b4, 0xffc868, 0xd8a848);
    const rainbow = [0xe40303, 0xff8c00, 0xffed00, 0x008026, 0x004dff, 0x750787];
    const segW = (hw * 1.56) / rainbow.length;
    rainbow.forEach((hex, k) => {
      box(segW - 0.02, 0.045, 0.03, -hw * 0.78 + (k + 0.5) * segW, z1 - 0.2, -1.68, M(hex, hex, 0.95));
    });
    const barBody = M(0x8c3c58), marble = M(0xf4efe8), brass = M(0xe2b248, 0, 0, 0.2, 0.85);
    const bottles = [M(0x28a898), M(0xe85878), M(0xf0b838), M(0x4878d8), M(0x9858c8)];
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.56 + r * 0.34;
      box(hw * 1.72, 0.04, 0.26, 0, sy, -1.58, marble);
      box(hw * 1.68, 0.015, 0.02, 0, sy + 0.02, -1.68, M(0xffe098, 0xffc868, 0.9));
      for (let i = 0, x = -hw * 0.72; x <= hw * 0.72; x += 0.24, i++) {
        cyl(0.036, 0.036, 0.18, x, sy + 0.11, -1.56, bottles[(i + r) % bottles.length], 8);
      }
    }
    box(hw * 1.54, 0.84, 0.5, -hw * 0.06, z0 + 0.42, -0.82, barBody);
    box(hw * 1.58, 0.05, 0.56, -hw * 0.06, z0 + 0.865, -0.82, marble);
    const seats = [M(0xe85878), M(0xf0b838), M(0x3898a8)];
    for (const [si, sx] of [-hw * 0.52, -hw * 0.06, hw * 0.4].entries()) {
      cyl(0.14, 0.14, 0.05, sx, z0 + 0.64, -0.46, seats[si % seats.length], 10);
      cyl(0.02, 0.02, 0.62, sx, z0 + 0.31, -0.46, brass, 8);
    }
    addPlant(hw * 0.82, z0, -1.42, 1.05);
    return true;
  }
  if (tpl === 'daycare') {
    // Kinderopvang / Dutch daycare playroom (Partou, CompaNanny, Kindergarden — feedback 49443449):
    // warm bright cream playroom, birch cubby shelves with colourful toy bins, low child-sized play tables & tiny chairs,
    // soft colourful play mat, pinned children's art display, cheerful window-art cutouts near the front glass.
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xfff8e4, 0xffe4a0, 0xf2ece2);
    const birch = M(0xdcc296), paleBirch = M(0xe8d4b0);
    const toyColors = [M(0xe45a48), M(0xf4c430), M(0x4aa0d8), M(0x4ca86c), M(0xf08c38)];
    // Soft colourful play mat on the floor
    box(hw * 1.48, 0.025, 0.96, 0, z0 + 0.015, -0.78, M([0x88c4a8, 0x8cb8d8, 0xe8c488, 0xd8a8b8][vi]));
    // Low birch cubby shelving unit along back wall with colourful wooden toy storage bins
    box(hw * 1.76, 0.86, 0.36, 0, z0 + 0.43, -1.58, birch);
    for (let r = 0; r < 2; r++) {
      const sy = z0 + 0.24 + r * 0.36;
      for (let i = 0, x = -hw * 0.72; x <= hw * 0.72; x += 0.36, i++) {
        box(0.24, 0.22, 0.28, x, sy, -1.5, toyColors[(i + r + vi) % toyColors.length]);
      }
    }
    // Pinned children's drawings & colourful art board along the upper back wall
    box(hw * 1.54, 0.54, 0.03, 0, z0 + 1.46, -1.74, paleBirch);
    for (let i = 0, x = -hw * 0.6; x <= hw * 0.6; x += 0.38, i++) {
      box(0.26, 0.32, 0.015, x, z0 + 1.46, -1.71, M(0xfaf8f2));
      box(0.16, 0.14, 0.01, x, z0 + 1.48, -1.7, toyColors[(i + vi) % toyColors.length]);
    }
    // Low child-sized play tables & tiny colourful chairs in the foreground
    const tableXs = hw > 1.35 ? [-hw * 0.44, hw * 0.44] : [0];
    for (const [ti, tx] of tableXs.entries()) {
      box(0.76, 0.045, 0.56, tx, z0 + 0.48, -0.74, paleBirch);
      for (const lx of [-0.32, 0.32]) for (const lz of [-0.22, 0.22]) {
        cyl(0.022, 0.024, 0.46, tx + lx, z0 + 0.23, -0.74 + lz, birch, 6);
      }
      // Wooden building blocks on the play table
      box(0.1, 0.1, 0.1, tx - 0.12, z0 + 0.55, -0.72, toyColors[ti % toyColors.length]);
      box(0.1, 0.1, 0.1, tx + 0.08, z0 + 0.55, -0.76, toyColors[(ti + 1) % toyColors.length]);
      // Two tiny colourful chairs beside each table
      for (const [ci, cx] of [tx - 0.5, tx + 0.5].entries()) {
        const cMat = toyColors[(ti * 2 + ci + vi) % toyColors.length];
        box(0.26, 0.035, 0.26, cx, z0 + 0.28, -0.74, cMat);
        box(0.26, 0.24, 0.035, cx, z0 + 0.42, -0.85, cMat);
        cyl(0.02, 0.02, 0.26, cx, z0 + 0.13, -0.74, birch, 6);
      }
    }
    // Cheerful colourful paper window-art decals near the front glass
    const decalCount = Math.max(3, Math.floor((hw * 1.6) / 0.55));
    for (let i = 0; i < decalCount; i++) {
      const dx = -hw * 0.72 + (i + 0.5) * ((hw * 1.44) / decalCount);
      const dy = z0 + 1.25 + (i % 2) * 0.28;
      sph(0.09, dx, dy, -0.18, toyColors[(i + vi) % toyColors.length]);
    }
    return true;
  }
  return false;
}
