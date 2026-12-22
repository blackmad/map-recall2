// Shop interiors, part 2 of 4 (lane shop-interiors-20261211): build3DInteriorModels's archetype branches
// from public/canal-drive/shopfronts.html, ported mechanically onto the recorder (THREE is ir.ts's IR_THREE).
// Archetypes here: etos, stach, hema, mcdonalds, hardware, toys, petshop, bedroom, cafecito, hb, subway, blokker, zeeman, action, bruna, pizzabakkers, dominos, nyp, pizzeria, donuts, fastCasual, drugstore, sports, luggage, toko.

import type { InteriorCtx } from './ctx.js';
import type { Mat, MeshNode } from './ir.js';

export function interiorPart2(c: InteriorCtx): boolean {
  const { THREE, g, M, box, cyl, sph, addPendants, addPlant, addBoard, tpl, vi, hw, z0, z1, active } = c;
  if (tpl === 'etos') {
    // REAL AMSTERDAM ETOS (calibrated to 2025 pano 3458361042 — sleek warm beauty/wellness, distinct from Kruidvat!):
    // Warm golden spotlights, sleek black shelving with glowing skincare/cosmetics displays & clean red/white promo poster!
    addPendants([-hw * 0.54, 0, hw * 0.54], 0xffe8b8, 0xffcc78, 0x1e1e20);
    const dark = M(0x222224), cream = M(0xf6f2ec), bottles = [M(0xe8a4b4), M(0xf4ece2), M(0xc8a468), M(0x528a78), M(0xd62428), M(0x4a78a8)];
    addBoard(hw * 1.15, 0.34, 0, z1 - 0.34, -1.68, 'ETOS • BEAUTY & WELLNESS', [['SKINCARE • MAKE-UP • PARFUM', '']], '#1e1e20', '#ffffff', '#d62428');
    for (let r = 0; r < 4; r++) {
      const sy = z0 + 0.24 + r * 0.34;
      box(hw * 1.9, 0.035, 0.32, 0, sy, -1.52, dark);
      for (let i = 0, x = -hw * 0.84; x <= hw * 0.84; x += 0.16, i++) {
        cyl(0.038, 0.042, 0.17 + ((i + r) % 2) * 0.04, x, sy + 0.11, -1.48, bottles[(i + r * 2) % bottles.length], 8);
      }
    }
    // Clean modern beauty tester island + crisp red-and-white vertical promo poster stand inside window
    box(hw * 1.12, 0.68, 0.52, -hw * 0.16, z0 + 0.34, -0.62, dark);
    box(hw * 1.16, 0.05, 0.56, -hw * 0.16, z0 + 0.7, -0.62, cream);
    for (let i = 0, x = -hw * 0.58; x <= hw * 0.26; x += 0.2, i++) cyl(0.04, 0.045, 0.18, x, z0 + 0.8, -0.6, bottles[i % bottles.length], 8);
    addBoard(0.54, 0.78, hw * 0.62, z0 + 0.86, -0.44, 'ETOS', [['2e HALVE', 'PRIJS'], ['BEAUTY', 'NEW']], '#faf8f4', '#1e1e20', '#d62428');
  } else if (tpl === 'stach') {
    // REAL AMSTERDAM STACH FOOD BOUTIQUE (calibrated to 2025 pano 2725748584 — bright mint-green & white!):
    // Pale mint-green deli counter & shelves, glass pastry/sandwich vitrine, stacks of colourful STACH chocolate bars
    // & bottled lemonades right in the window, white-painted mullions & 'STACH • COFFEE & SWEETS' header!
    addPendants([-hw * 0.52, 0, hw * 0.52], 0xfff8e4, 0xffe4b4, 0x8cc0a4);
    const mint = M(0x9ec8b0), oak = M(0xd2b488), white = M(0xf8f8f4);
    const bars = [M(0xe86a88), M(0x78c4a4), M(0xf4c830), M(0x5898d8), M(0xf08c38), M(0xa878c8)];
    addBoard(hw * 1.12, 0.44, -hw * 0.14, z0 + 1.46, -1.68, 'STACH • FOOD & COFFEE', [['COFFEE • SANDWICHES', 'FRESH'], ['CHOCOLATE • SWEETS', 'DELI']], '#7cb498', '#ffffff', '#222426');
    // Back wall white & mint deli shelves packed with colourful STACH chocolate bars & treat jars
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.34 + r * 0.38;
      box(hw * 1.88, 0.04, 0.32, 0, sy, -1.52, oak);
      for (let i = 0, x = -hw * 0.82; x <= hw * 0.82; x += 0.2, i++) {
        box(0.14, 0.22, 0.08, x, sy + 0.13, -1.48, bars[(i + r * 2) % bars.length]);
      }
    }
    // Foreground pale mint-green deli counter with glass pastry/sandwich showcase & colourful iced-tea bottles!
    box(hw * 1.62, 0.68, 0.58, -hw * 0.06, z0 + 0.34, -0.62, mint);
    box(hw * 1.66, 0.05, 0.62, -hw * 0.06, z0 + 0.7, -0.62, white);
    const sGlass = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.12, 0.38, 0.5), new THREE.MeshLambertMaterial({ color: 0xecf8f4, transparent: true, opacity: 0.34 }));
    sGlass.position.set(-hw * 0.24, z0 + 0.9, -0.62); g.add(sGlass);
    for (let i = 0, x = -hw * 0.68; x <= hw * 0.2; x += 0.26, i++) cyl(0.09, 0.09, 0.1, x, z0 + 0.77, -0.62, [M(0xd89648), M(0xe87a90), M(0x6c4224), M(0xf2d888)][i % 4], 10);
    for (let i = 0, x = hw * 0.42; x <= hw * 0.7; x += 0.12, i++) cyl(0.038, 0.04, 0.2, x, z0 + 0.82, -0.6, bars[i % bars.length], 8);
  } else if (tpl === 'hema' && vi !== 0) {
    // Lane bay-tenants (David 2026-12-21, "for continuous stores we need to vary the windows"): a HEMA runs over many bays,
    // and every window showed the same bakery vitrine under the same red board. Panoramas of HEMA Kinkerstraat show
    // department displays instead: clothing and socks on rails and tables, stationery and party goods, home textiles.
    // Variant 0 keeps the bakery window; 1-3 are the departments. White and oak, red only as an accent.
    box(hw * 1.75, 0.04, 0.12, 0, z1 - 0.14, -0.82, M(0xf8fcff, 0xfff6e4, 0.95));
    const oak = M(0xc8a87c), white = M(0xf8f6f2), red = M(0xe01e26), grey = M(0xb8bcc0);
    if (vi === 1) {
      // Clothing: a rail of shirts and dresses along the back, a table of folded socks and underwear in front.
      box(hw * 1.6, 0.03, 0.03, 0, z0 + 1.62, -1.45, grey);
      const cloth = [0xe8e4dc, 0x2a3a58, 0xc84848, 0x6a8aa8, 0x3a3a3c, 0xd8b8a0].map(h => M(h));
      for (let i = 0, x = -hw * 0.74; x <= hw * 0.74; x += 0.16, i++) box(0.12, 0.62, 0.3, x, z0 + 1.28, -1.45, cloth[i % cloth.length]);
      box(hw * 1.1, 0.7, 0.62, 0, z0 + 0.35, -0.7, white);
      for (let i = 0, x = -hw * 0.46; x <= hw * 0.46; x += 0.18, i++) for (let k = 0; k < 2; k++) box(0.15, 0.05, 0.12, x, z0 + 0.73 + k * 0.05, -0.7 + (k - 0.5) * 0.18, cloth[(i + k * 3) % cloth.length]);
    } else if (vi === 2) {
      // Stationery and party: white wall shelves of notebooks and pens, a cube table of gift boxes, a red price strip.
      const bright = [0xe01e26, 0x2868a8, 0xf4c820, 0x48a060, 0xf498b4, 0x242628].map(h => M(h));
      for (let r = 0; r < 4; r++) {
        const sy = z0 + 0.4 + r * 0.34;
        box(hw * 1.7, 0.03, 0.28, 0, sy, -1.52, white);
        for (let i = 0, x = -hw * 0.8; x <= hw * 0.8; x += 0.1, i++) box(0.07, 0.2 + 0.04 * ((i + r) % 3), 0.18, x, sy + 0.12, -1.5, bright[(i * 7 + r) % bright.length]);
      }
      box(hw * 0.9, 0.5, 0.5, -hw * 0.2, z0 + 0.25, -0.62, oak);
      for (let i = 0; i < 4; i++) box(0.2, 0.14, 0.2, -hw * 0.5 + i * 0.26, z0 + 0.57, -0.62, bright[i]);
      box(hw * 1.7, 0.06, 0.02, 0, z0 + 1.82, -1.4, red);
    } else {
      // Home textiles: towels and bedding in stacks on open oak shelving, a low table of mugs and vases.
      const soft = [0xf2ece2, 0xd8c8b4, 0x9ab4c4, 0xe4b8a8, 0x8a9a7a, 0xf6f4f0].map(h => M(h));
      for (let col = 0; col < 3; col++) {
        const x = -hw * 0.6 + col * hw * 0.6;
        box(0.04, 1.6, 0.4, x - hw * 0.28, z0 + 0.8, -1.48, oak);
        for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) box(hw * 0.5, 0.07, 0.34, x, z0 + 0.12 + r * 0.38 + k * 0.08, -1.48, soft[(col + r + k) % soft.length]);
      }
      box(hw * 1.2, 0.42, 0.5, 0, z0 + 0.21, -0.62, white);
      for (let i = 0; i < 5; i++) cyl(0.05, 0.045, 0.1 + 0.06 * (i % 2), -hw * 0.45 + i * hw * 0.22, z0 + 0.48, -0.62, [white, red, soft[2], soft[4], soft[3]][i], 10);
    }
  } else if (tpl === 'hema') {
    // REAL DUTCH HEMA: bright white & oak Dutch lifestyle store — iconic HEMA Bakkerij/Tompouce glass pastry counter on left,
    // clean folded towel/homeware bay on right, & bold red 'HEMA • ROOKWORST & TAART' header (ZERO generic rainbow-cube clone!)
    box(hw * 1.75, 0.04, 0.12, 0, z1 - 0.14, -0.82, M(0xf8fcff, 0xfff6e4, 0.95));
    const oak = M(0xc8a87c), white = M(0xf8f6f2), red = M(0xe01e26), pink = M(0xf498b4);
    addBoard(hw * 1.18, 0.36, 0, z1 - 0.36, -1.68, 'HEMA • BAKKERIJ & WONEN', [['TOMPOUCE • ROOKWORST • TAART', 'ECHT HEMA']], '#e01e26', '#ffffff', '#1e1e20');
    // Back-right minimalist white/oak Scandinavian homewares & stationery shelves
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.32 + r * 0.38;
      box(hw * 1.0, 0.035, 0.32, hw * 0.42, sy, -1.52, white);
      for (let i = 0, x = hw * 0.02; x <= hw * 0.82; x += 0.24, i++) {
        if (r === 2) cyl(0.065, 0.06, 0.16, x, sy + 0.1, -1.48, [M(0xe01e26), M(0x2868a8), M(0xf4c820), M(0x242628)][i % 4], 10);
        else box(0.18, 0.12, 0.2, x, sy + 0.08, -1.48, [M(0xf2ece2), M(0xd8c8b4), M(0x3a6478), M(0xc85848)][(i + r) % 4]);
      }
    }
    // Back-left HEMA bakery bread & cake wall
    for (let r = 0; r < 2; r++) {
      const sy = z0 + 0.72 + r * 0.36;
      box(hw * 0.82, 0.04, 0.32, -hw * 0.5, sy, -1.52, oak);
      for (let i = 0, x = -hw * 0.82; x <= -hw * 0.18; x += 0.28, i++) {
        const cake = cyl(0.1, 0.1, 0.1, x, sy + 0.07, -1.48, i % 2 === 0 ? pink : M(0xd89648), 12);
        void cake;
      }
    }
    // Foreground-left: iconic HEMA Bakkerij glass vitrine with pink Tompouce pastries & golden rookworst!
    box(hw * 1.02, 0.64, 0.58, -hw * 0.34, z0 + 0.32, -0.6, white);
    box(hw * 1.04, 0.06, 0.6, -hw * 0.34, z0 + 0.66, -0.6, red);
    const hGlass = new THREE.Mesh(new THREE.BoxGeometry(hw * 0.96, 0.36, 0.5), new THREE.MeshLambertMaterial({ color: 0xf4f8fc, transparent: true, opacity: 0.32 }));
    hGlass.position.set(-hw * 0.34, z0 + 0.86, -0.6); g.add(hGlass);
    for (let i = 0, x = -hw * 0.72; x <= hw * 0.04; x += 0.24, i++) {
      box(0.14, 0.07, 0.1, x, z0 + 0.72, -0.6, M(0xf6e6b8));
      box(0.14, 0.02, 0.1, x, z0 + 0.765, -0.6, pink); // unmistakable pink HEMA tompouce!
    }
    // Foreground-right: clean oak lifestyle display table with ceramic mugs & red HEMA tote
    box(hw * 0.68, 0.58, 0.52, hw * 0.5, z0 + 0.29, -0.6, oak);
    for (let i = 0; i < 3; i++) cyl(0.055, 0.05, 0.12, hw * 0.3 + i * 0.2, z0 + 0.65, -0.58, [white, red, M(0x3a6478)][i], 10);
  } else if (tpl === 'mcdonalds') {
    // REAL AMSTERDAM MCDONALD'S (calibrated to 2025 pano 2724000978 — sleek warm timber & dark charcoal!):
    // Warm golden lighting, sleek oak & charcoal lounge tables, standing touchscreen self-order kiosks, glowing digital menu!
    addPendants([-hw * 0.54, 0, hw * 0.54], 0xffe098, 0xffbe50, 0x26221e);
    const oak = M(0xa67c48), dark = M(0x22201e), gold = M(0xf4b818);
    addBoard(hw * 1.1, 0.48, -hw * 0.22, z0 + 1.44, -1.68, "McDonald's MENU", [['BIG MAC MENU', '€10.95'], ['McCHICKEN • NUGGETS', '€7.50'], ['McFLURRY', '€3.85']], '#1a3824', '#ffffff', '#f4b818');
    box(hw * 1.56, 0.76, 0.52, -hw * 0.12, z0 + 0.38, -1.2, dark);
    box(hw * 1.6, 0.06, 0.56, -hw * 0.12, z0 + 0.78, -1.2, oak);
    // Standing sleek digital self-order kiosks + warm timber café seating in front window!
    for (const kx of [-hw * 0.56, -hw * 0.14]) {
      box(0.36, 1.24, 0.16, kx, z0 + 0.62, -0.58, dark);
      box(0.3, 0.54, 0.04, kx, z0 + 0.92, -0.49, M(0xfff4d4, 0xffd878, 0.75));
      box(0.3, 0.08, 0.045, kx, z0 + 1.15, -0.48, gold);
    }
    box(0.68, 0.05, 0.52, hw * 0.46, z0 + 0.72, -0.58, oak);
    cyl(0.035, 0.035, 0.7, hw * 0.46, z0 + 0.36, -0.58, dark);
    for (const side of [-1, 1]) {
      box(0.28, 0.04, 0.28, hw * 0.46 + side * 0.4, z0 + 0.44, -0.58, M(0x3a6440));
      box(0.04, 0.38, 0.28, hw * 0.46 + side * 0.52, z0 + 0.64, -0.58, M(0x3a6440));
    }
  } else if (tpl === 'hardware') {
    // DUTCH BOUWMARKT (Praxis, Gamma, Karwei, Toolstation):
    // Vertical pine lumber racks on left, dark perforated tool pegboard with hanging saws/drills/hammers,
    // stacked white 10L paint buckets with brand labels, unfolded aluminium A-frame stepladder & 'GEREEDSCHAP' aisle sign!
    box(hw * 1.75, 0.04, 0.12, 0, z1 - 0.14, -0.82, M(0xf8fcff, 0xe8f4ff, 0.95));
    const orange = M(0xe86418), blue = M(0x1e4c8a), wood = M(0xd2ae78), alum = M(0xc8ced4), darkPeg = M(0x32363c);
    addBoard(hw * 0.96, 0.34, hw * 0.28, z1 - 0.36, -1.66, 'GEREEDSCHAP & VERF', [['HOUT • VERF • BOORMACHINES', 'ACTIE']], '#1e4c8a', '#ffffff', '#f4c818');
    // Left vertical lumber & plywood rack (tall stacked pine planks!)
    box(0.08, 1.76, 0.44, -hw * 0.88, z0 + 0.88, -1.48, blue);
    box(0.08, 1.76, 0.44, -hw * 0.32, z0 + 0.88, -1.48, blue);
    for (let i = 0; i < 6; i++) {
      const pl = box(0.09, 1.62, 0.06, -hw * 0.8 + i * 0.14, z0 + 0.82, -1.46, i % 2 === 0 ? wood : M(0xbe945c));
      pl.rotation.x = -0.08;
    }
    // Center/right perforated tool pegboard with hanging 3D drills, saws & hammers + lower stacked white 10L paint buckets!
    box(hw * 1.12, 0.78, 0.06, hw * 0.32, z0 + 1.18, -1.66, darkPeg);
    for (let i = 0, x = -hw * 0.12; x <= hw * 0.74; x += 0.28, i++) {
      // Power drill / saw silhouettes in brand yellow/red/blue
      box(0.16, 0.08, 0.06, x, z0 + 1.32, -1.6, [M(0xf4c418), M(0xd82c28), M(0x2478c8)][i % 3]);
      box(0.05, 0.14, 0.05, x - 0.04, z0 + 1.22, -1.6, M(0x1c1c1e));
      box(0.04, 0.24, 0.03, x + 0.06, z0 + 0.98, -1.6, alum);
    }
    box(hw * 1.18, 0.06, 0.44, hw * 0.32, z0 + 0.68, -1.46, orange);
    for (let i = 0, x = -hw * 0.14; x <= hw * 0.76; x += 0.28, i++) {
      // White 10L paint buckets with colourful front brand bands!
      cyl(0.1, 0.09, 0.26, x, z0 + 0.14, -1.44, M(0xf4f2ee), 12);
      cyl(0.102, 0.096, 0.1, x, z0 + 0.14, -1.44, [M(0xe86418), M(0x1e4c8a), M(0x3a9048), M(0xf2c218)][i % 4], 12);
      cyl(0.1, 0.09, 0.24, x, z0 + 0.4, -1.44, M(0xf4f2ee), 12);
    }
    // Unfolded aluminium A-frame stepladder standing right on the showroom floor + red toolbox & lumber pallet!
    const l1 = box(0.04, 1.18, 0.36, -hw * 0.48, z0 + 0.56, -0.62, alum); l1.rotation.z = -0.18;
    const l2 = box(0.04, 1.18, 0.36, -hw * 0.28, z0 + 0.56, -0.62, alum); l2.rotation.z = 0.18;
    for (let st = 0; st < 3; st++) box(0.24, 0.03, 0.36, -hw * 0.38, z0 + 0.28 + st * 0.28, -0.62, alum);
    box(hw * 0.88, 0.22, 0.54, hw * 0.32, z0 + 0.11, -0.58, wood);
    box(0.46, 0.26, 0.28, hw * 0.18, z0 + 0.35, -0.56, M(0xd42428));
    cyl(0.11, 0.1, 0.28, hw * 0.56, z0 + 0.36, -0.56, M(0xf4f2ee), 12);
    cyl(0.112, 0.105, 0.11, hw * 0.56, z0 + 0.36, -0.56, orange, 12);
  } else if (tpl === 'toys') {
    // TOY STORE (Intertoys, pipoos): real 3D wooden toy train, 3D teddy bears, board-game stacks, toy rocket & colourful bunting!
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xfff4d0, 0xffe088, 0xe84a38);
    const cols = [M(0xe8382c), M(0x2478d0), M(0xf4c420), M(0x3ca048), M(0xe862a0), M(0x884cb8)];
    const addBear = (x: number, y: number, z: number, s: number, furHex: number) => {
      const f = M(furHex), sn = M(0xe8cca8), eye = M(0x181818);
      sph(0.11 * s, x, y + 0.11 * s, z, f);
      sph(0.085 * s, x, y + 0.26 * s, z, f);
      sph(0.03 * s, x - 0.065 * s, y + 0.33 * s, z, f);
      sph(0.03 * s, x + 0.065 * s, y + 0.33 * s, z, f);
      sph(0.035 * s, x, y + 0.24 * s, z + 0.07 * s, sn);
      sph(0.014 * s, x - 0.03 * s, y + 0.28 * s, z + 0.075 * s, eye);
      sph(0.014 * s, x + 0.03 * s, y + 0.28 * s, z + 0.075 * s, eye);
      sph(0.04 * s, x - 0.09 * s, y + 0.16 * s, z + 0.04 * s, f);
      sph(0.04 * s, x + 0.09 * s, y + 0.16 * s, z + 0.04 * s, f);
    };
    addBoard(hw * 1.15, 0.36, 0, z1 - 0.38, -1.68, 'SPEELGOED & GAMES', [['LEGO • PLUCHE • PUZZELS', 'NEW!']], '#1652a8', '#ffffff', '#f4c820');
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.28 + r * 0.4;
      box(hw * 1.9, 0.04, 0.36, 0, sy, -1.48, M(0xf4f0e8));
      for (let i = 0, x = -hw * 0.8; x <= hw * 0.8; x += 0.34, i++) {
        if (r === 2 && i % 2 === 0) addBear(x, sy + 0.02, -1.44, 0.85, [0x9c6838, 0xd8b48a, 0xe890aa][i % 3]);
        else {
          // Board-game / LEGO box with bright lid stripe
          box(0.26, 0.24, 0.18, x, sy + 0.14, -1.46, cols[(i + r * 2) % cols.length]);
          box(0.27, 0.06, 0.19, x, sy + 0.22, -1.46, M(0xf4f0e8));
        }
      }
    }
    // Front display table with a real 3D colourful wooden toy train (locomotive + smokestack + 2 cars) & teddy bear!
    box(hw * 1.48, 0.44, 0.58, 0, z0 + 0.22, -0.58, M(0x2878c8));
    box(hw * 1.52, 0.05, 0.62, 0, z0 + 0.46, -0.58, M(0xf4c820));
    // Locomotive
    box(0.32, 0.18, 0.18, -hw * 0.42, z0 + 0.6, -0.58, M(0xd82c28));
    cyl(0.035, 0.045, 0.14, -hw * 0.52, z0 + 0.74, -0.58, M(0x222224), 8);
    box(0.14, 0.24, 0.18, -hw * 0.32, z0 + 0.64, -0.58, M(0xf4c420));
    // Two colourful train cars + wheels
    for (const [ci, cx] of [-hw * 0.12, hw * 0.14].entries()) {
      box(0.24, 0.16, 0.17, cx, z0 + 0.59, -0.58, ci === 0 ? M(0x3ca048) : M(0x2478d0));
      for (const wx of [-0.07, 0.07]) cyl(0.045, 0.045, 0.2, cx + wx, z0 + 0.52, -0.58, M(0x222224), 8).rotation.x = Math.PI / 2;
    }
    addBear(hw * 0.48, z0 + 0.48, -0.56, 1.15, 0x9c6838);
  } else if (tpl === 'petshop') {
    // DUTCH PETS PLACE (red & white brand palette — dogs, cats & pet supplies, NO fish aquarium!):
    // Multi-level sisal 3D cat tree, hanging leash/collar/toy pegboard wall, packed dog/cat kibble shelves,
    // bolstered plush dog beds, pet carrier & steel food bowls, and crisp red-and-white 'HOND • KAT • KNAAGDIER' sign!
    addPendants([-hw * 0.56, 0, hw * 0.56], 0xfff6e4, 0xffe4b8, 0xd62026);
    const sisal = M(0xc8a46c), plush = M(0xe6dfd2), oak = M(0x9a744c), red = M(0xd62026), white = M(0xf6f4f0);
    const bags = [M(0xd62026), M(0x2874b8), M(0xf0b828), M(0x4a8c44), M(0x8a4ca8), M(0xe87828)];
    addBoard(hw * 1.15, 0.34, 0, z1 - 0.36, -1.68, 'HOND & KAT', [['VOER • SPEELGOED • MANDEN', 'ACTIE']], '#d62026', '#ffffff', '#1e2024');

    // Back-left: white slatwall stocked with colourful hanging dog leashes, collars & chew toys + lower giant kibble bags!
    box(hw * 0.96, 1.48, 0.06, -hw * 0.46, z0 + 0.74, -1.68, white);
    for (let i = 0, x = -hw * 0.84; x <= -hw * 0.08; x += 0.16, i++) {
      box(0.035, 0.42, 0.03, x, z0 + 1.16, -1.62, bags[i % bags.length]); // hanging leashes
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.015, 6, 10), bags[(i + 2) % bags.length]);
      ring.position.set(x, z0 + 0.8, -1.62); g.add(ring); // collars / tug rings
    }
    for (let i = 0, x = -hw * 0.8; x <= -hw * 0.12; x += 0.24, i++) {
      box(0.2, 0.42, 0.18, x, z0 + 0.22, -1.52, bags[(i + 1) % bags.length]); // giant 12kg kibble bags
    }

    // Back-right: floor-to-ceiling red-trimmed shelving packed with colourful pet-food & treat packs
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.24 + r * 0.42;
      box(hw * 0.88, 0.04, 0.36, hw * 0.52, sy, -1.52, white);
      box(hw * 0.88, 0.025, 0.02, hw * 0.52, sy - 0.01, -1.34, red);
      for (let i = 0, x = hw * 0.18; x <= hw * 0.86; x += 0.22, i++) {
        box(0.17, 0.28, 0.16, x, sy + 0.16, -1.48, bags[(i + r * 2) % bags.length]);
        box(0.18, 0.06, 0.17, x, sy + 0.22, -1.48, white);
      }
    }

    // Hero multi-level 3D sisal CAT TREE standing right in the front-left window!
    const cx = -hw * 0.56, cz = -0.58;
    box(0.56, 0.06, 0.52, cx, z0 + 0.03, cz, plush);
    cyl(0.055, 0.055, 0.52, cx - 0.14, z0 + 0.32, cz, sisal, 10);
    cyl(0.055, 0.055, 0.92, cx + 0.14, z0 + 0.52, cz, sisal, 10);
    box(0.36, 0.34, 0.34, cx - 0.14, z0 + 0.72, cz, plush);
    box(0.16, 0.18, 0.04, cx - 0.14, z0 + 0.68, cz + 0.16, M(0x3a322c));
    cyl(0.22, 0.22, 0.06, cx + 0.14, z0 + 1.0, cz, plush, 12);

    // Cosy bolstered plush dog beds + steel food bowls in foreground center-right!
    for (const [bi, bx] of [-hw * 0.02, hw * 0.42].entries()) {
      const bedMat = bi === 0 ? M(0x3a648c) : M(0x9a3630);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.075, 8, 16), bedMat);
      ring.rotation.x = Math.PI / 2; ring.position.set(bx, z0 + 0.08, -0.56); g.add(ring);
      cyl(0.18, 0.18, 0.06, bx, z0 + 0.05, -0.56, plush, 12);
    }
    cyl(0.08, 0.1, 0.06, hw * 0.18, z0 + 0.03, -0.34, M(0xc8ced4), 10);
  } else if (tpl === 'bedroom' || tpl === 'jysk') {
    // BEDROOM SHOWROOM (Beter Bed, Swiss Sense): cosy dressed double bed on soft woven rug, framed bedroom triptych art,
    // oak nightstands with warm lamps, PLUS upright stacked mattress & folded duvet display on right!
    addPendants([-hw * 0.45, hw * 0.45], 0xffe4b0, 0xffc670, 0xd8c8b0);
    const oak = M(0x8a643e), linen = M(0xf6f2ea), throwMat = M(0x285482), rug = M(0xd8ccb8);
    box(hw * 1.48, 0.02, 1.15, -hw * 0.16, z0 + 0.015, -0.84, rug);
    // Framed calm coastal triptych art above the headboard
    for (const [ai, ax] of [-hw * 0.46, -hw * 0.16, hw * 0.14].entries()) {
      box(0.38, 0.48, 0.04, ax, z0 + 1.46, -1.72, oak);
      box(0.32, 0.42, 0.05, ax, z0 + 1.46, -1.7, [M(0x4a7494), M(0xd8b88c), M(0x6c8ca4)][ai]);
    }
    // Dressed boxspring double bed with tufted headboard, 4 layered pillows & navy quilted throw
    box(hw * 1.06, 0.78, 0.12, -hw * 0.16, z0 + 0.64, -1.52, M(0x526274));
    box(hw * 1.02, 0.4, 1.04, -hw * 0.16, z0 + 0.24, -0.96, linen);
    box(hw * 1.04, 0.14, 0.46, -hw * 0.16, z0 + 0.46, -0.64, throwMat);
    for (const px of [-hw * 0.4, hw * 0.08]) {
      box(0.38, 0.18, 0.24, px, z0 + 0.5, -1.36, M(0xf2ece2));
      box(0.3, 0.16, 0.16, px, z0 + 0.5, -1.18, M(0xd88848));
    }
    // Left oak nightstand + warm glowing lamp
    box(0.38, 0.48, 0.38, -hw * 0.82, z0 + 0.24, -1.32, oak);
    cyl(0.08, 0.13, 0.22, -hw * 0.82, z0 + 0.6, -1.32, M(0xfff0c8, 0xffd280, 0.88), 12);
    // Right stacked mattress-cutaway & folded duvet shelving display!
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.26 + r * 0.42;
      box(0.68, 0.04, 0.42, hw * 0.66, sy, -1.44, oak);
      box(0.56, 0.18, 0.36, hw * 0.66, sy + 0.12, -1.44, [linen, M(0xd8e4f0), M(0xeee2cc)][r]);
      box(0.57, 0.05, 0.37, hw * 0.66, sy + 0.12, -1.44, M(0x163d7a));
    }
    addPlant(hw * 0.72, z0, -0.58, 0.92);
  } else if (tpl === 'cafecito') {
    // REAL AMSTERDAM CAFECITO (calibrated to 2025 pano 2816521867 — minimalist cream & white specialty coffee bar!):
    // Pale oak & warm-white espresso counter, sleek chrome La Marzocco machine, row of kraft coffee-bean bags right in the front window sill!
    addPendants([-hw * 0.48, hw * 0.48], 0xfff8e8, 0xffe8b8, 0xd8d4c0);
    const oak = M(0xd8bc90), white = M(0xf8f6f0), kraft = M(0xd8c49e), chrome = M(0xd8dde2);
    addBoard(hw * 0.88, 0.44, -hw * 0.36, z0 + 1.44, -1.7, '°C  CAFECITO', [['FLAT WHITE', '€4.20'], ['MATCHA LATTE', '€4.80'], ['FILTER COFFEE', '€3.80']], '#f2f0e8', '#222220', '#9a9880');
    box(hw * 1.62, 0.84, 0.54, -hw * 0.08, z0 + 0.42, -1.24, white);
    box(hw * 1.66, 0.05, 0.58, -hw * 0.08, z0 + 0.86, -1.24, oak);
    box(0.54, 0.34, 0.32, -hw * 0.42, z0 + 1.06, -1.24, chrome);
    // Iconic row of upright kraft coffee-bean bags lined along the front window sill (exact match to 2816521867!)
    box(hw * 1.56, 0.34, 0.38, -hw * 0.08, z0 + 0.17, -0.42, white);
    for (let i = 0, x = -hw * 0.68; x <= hw * 0.52; x += 0.24, i++) {
      box(0.14, 0.24, 0.1, x, z0 + 0.46, -0.4, kraft);
      box(0.11, 0.09, 0.105, x, z0 + 0.48, -0.4, white);
    }
    addPlant(hw * 0.72, z0, -0.58, 0.92);
  } else if (tpl === 'hb') {
    // REAL AMSTERDAM HOLLAND & BARRETT (calibrated to 2025 pano 2724038584 — crisp white + deep forest green wellness apothecary!):
    addPendants([-hw * 0.54, 0, hw * 0.54], 0xfff6dc, 0xffe4a8, 0x1d5e3a);
    const oak = M(0xb89668), green = M(0x1d5e3a), jars = [M(0x4a8c44), M(0xf0b828), M(0xe87828), M(0x286848), M(0xf2ece0), M(0x8a582c)];
    addBoard(hw * 1.2, 0.36, 0, z1 - 0.36, -1.68, 'HOLLAND & BARRETT', [['VITAMINES • THEE • NATUUR', '1+1']], '#1d5e3a', '#ffffff', '#78b858');
    for (let r = 0; r < 4; r++) {
      const sy = z0 + 0.22 + r * 0.34;
      box(hw * 1.9, 0.035, 0.32, 0, sy, -1.52, oak);
      for (let i = 0, x = -hw * 0.84; x <= hw * 0.84; x += 0.16, i++) {
        cyl(0.045, 0.048, 0.18 + ((i + r) % 2) * 0.04, x, sy + 0.11, -1.48, jars[(i + r * 2) % jars.length], 8);
      }
    }
    box(hw * 1.32, 0.58, 0.54, -hw * 0.1, z0 + 0.29, -0.58, oak);
    box(hw * 1.36, 0.06, 0.58, -hw * 0.1, z0 + 0.6, -0.58, green);
    for (let i = 0, x = -hw * 0.58; x <= hw * 0.36; x += 0.22, i++) cyl(0.05, 0.052, 0.2, x, z0 + 0.72, -0.56, jars[i % jars.length], 8);
    addPlant(hw * 0.72, z0, -0.58, 1.0);
  } else if (tpl === 'subway') {
    // REAL AMSTERDAM SUBWAY (calibrated to 2025 pano 251528283 — sleek dark frames, bright green & yellow sub bar!):
    addPendants([-hw * 0.54, 0, hw * 0.54], 0xfff8dc, 0xffe498, 0x008c15);
    const green = M(0x008c15), yel = M(0xffc600), steel = M(0xc8ced4);
    addBoard(hw * 1.24, 0.48, -hw * 0.1, z0 + 1.44, -1.68, 'SUBWAY • FRESH SUBS', [['CHICKEN TERIYAKI', '€8.50'], ['ITALIAN B.M.T.', '€8.20'], ['VEGGIE DELITE', '€6.95']], '#005c14', '#ffffff', '#ffc600');
    // Long glass sub-assembly counter with colourful fresh veggies & sub bread trays!
    box(hw * 1.66, 0.68, 0.62, -hw * 0.06, z0 + 0.34, -0.64, green);
    box(hw * 1.7, 0.05, 0.66, -hw * 0.06, z0 + 0.7, -0.64, steel);
    const sCase = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.6, 0.38, 0.54), new THREE.MeshLambertMaterial({ color: 0xe6f8ee, transparent: true, opacity: 0.32 }));
    sCase.position.set(-hw * 0.06, z0 + 0.9, -0.64); g.add(sCase);
    const veg = [M(0x4a9a38), M(0xd83228), M(0xf4c820), M(0x884ca8), M(0xd89644)];
    for (let i = 0, x = -hw * 0.72; x <= hw * 0.56; x += 0.26, i++) {
      box(0.22, 0.05, 0.32, x, z0 + 0.74, -0.64, steel);
      const m = sph(0.09, x, z0 + 0.78, -0.64, veg[i % veg.length]); m.scale.set(1.0, 0.55, 1.2);
    }
    box(hw * 1.66, 0.08, 0.64, -hw * 0.06, z0 + 0.12, -0.64, yel);
  } else if (tpl === 'blokker') {
    // REAL DUTCH BLOKKER: kitchenware & household specialist — stacked black/steel cooking pots, frying pans,
    // electric kettles, woven laundry/storage baskets & orange Blokker promo displays (zero rainbow-cube clone!)
    box(hw * 1.75, 0.04, 0.12, 0, z1 - 0.14, -0.82, M(0xf8fcff, 0xfff6e4, 0.95));
    const orange = M(0xf06418), white = M(0xf6f4f0), steel = M(0x9ca4ac), panDark = M(0x282a2e), wicker = M(0xc8a46c);
    addBoard(hw * 1.2, 0.36, 0, z1 - 0.36, -1.68, 'BLOKKER • KOKEN & WONEN', [['PANNEN • WATERKOKERS • OPBERGEN', 'ACTIE']], '#f06418', '#ffffff', '#1e1e20');
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.3 + r * 0.4;
      box(hw * 1.9, 0.04, 0.36, 0, sy, -1.5, white);
      for (let i = 0, x = -hw * 0.78; x <= hw * 0.78; x += 0.38, i++) {
        if (r === 2) {
          // Stainless steel cooking pots with handles
          cyl(0.11, 0.1, 0.16, x, sy + 0.1, -1.48, i % 2 === 0 ? steel : panDark, 12);
          cyl(0.115, 0.115, 0.02, x, sy + 0.19, -1.48, steel, 12);
        } else if (r === 1) {
          // Sleek electric kettles & coffee makers
          cyl(0.07, 0.09, 0.22, x, sy + 0.13, -1.48, i % 2 === 0 ? panDark : white, 10);
          box(0.04, 0.14, 0.04, x + 0.09, sy + 0.14, -1.48, orange);
        } else {
          // Woven storage baskets
          box(0.28, 0.2, 0.26, x, sy + 0.12, -1.48, i % 2 === 0 ? wicker : M(0x3a4858));
        }
      }
    }
    // Foreground cookware display table with stacked frying pans + orange Dutch oven!
    box(hw * 1.48, 0.56, 0.58, 0, z0 + 0.28, -0.58, white);
    box(hw * 1.5, 0.07, 0.6, 0, z0 + 0.58, -0.58, orange);
    for (let i = 0, x = -hw * 0.54; x <= hw * 0.54; x += 0.36, i++) {
      cyl(0.12, 0.11, 0.14, x, z0 + 0.69, -0.58, i % 2 === 0 ? panDark : orange, 12);
      box(0.16, 0.025, 0.03, x + 0.16, z0 + 0.68, -0.58, panDark);
    }
  } else if (tpl === 'zeeman') {
    // REAL DUTCH ZEEMAN (calibrated to 2025 pano 2817512839 — bright sunshine yellow frames + royal-blue signage!):
    // Stacked folded basics/socks/towels/yarn bins, bright yellow 'ALTJD LAAG' price bursts & practical clothing racks!
    box(hw * 1.75, 0.04, 0.12, 0, z1 - 0.14, -0.82, M(0xf8fcff, 0xfff6dc, 0.95));
    const zBlue = M(0x164ca8), zYel = M(0xf4c818), white = M(0xf6f4ee);
    const basics = [M(0x164ca8), M(0xe85a78), M(0xf4c818), M(0x4a9858), M(0xf2efe8), M(0x3a4858)];
    addBoard(hw * 1.2, 0.36, 0, z1 - 0.36, -1.68, 'ZEEMAN • ZUINIG', [['BASICS • SOKKEN • HANDDOEKEN', '€1.99']], '#164ca8', '#ffffff', '#f4c818');
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.3 + r * 0.4;
      box(hw * 1.9, 0.04, 0.36, 0, sy, -1.5, white);
      for (let i = 0, x = -hw * 0.8; x <= hw * 0.8; x += 0.28, i++) {
        for (let s = 0; s < 3; s++) box(0.22, 0.075, 0.24, x, sy + 0.06 + s * 0.08, -1.48, basics[(i + r + s) % basics.length]);
      }
    }
    // Two bright yellow-rimmed bargain clothing & yarn dump-tables in foreground!
    for (const [ti, tx] of [-hw * 0.44, hw * 0.34].entries()) {
      box(hw * 0.72, 0.58, 0.56, tx, z0 + 0.29, -0.6, white);
      box(hw * 0.74, 0.08, 0.58, tx, z0 + 0.58, -0.6, ti === 0 ? zYel : zBlue);
      for (let k = -1; k <= 1; k++) box(0.2, 0.14, 0.22, tx + k * 0.24, z0 + 0.7, -0.6, basics[(k + 3 + ti * 2) % basics.length]);
    }
  } else if (tpl === 'action') {
    // REAL DUTCH ACTION: crisp white & royal-blue discount store with open cardboard WEEKACTIE pallet dump-bins & yellow price talkers!
    box(hw * 1.75, 0.04, 0.12, 0, z1 - 0.14, -0.82, M(0xf8fcff, 0xe8f4ff, 0.95));
    const aBlue = M(0x163e8c), cyan = M(0x00a4e0), kraft = M(0xb88e58), yel = M(0xf4c818);
    const goods = [M(0xd83228), M(0x00a4e0), M(0xf4c418), M(0x4ca858), M(0xe86898), M(0x884cb8)];
    addBoard(hw * 1.24, 0.36, 0, z1 - 0.36, -1.68, 'ACTION • WEEKACTIE', [['ELKE WEEK 150 NIEUWE', '€0.99']], '#163e8c', '#ffffff', '#00a4e0');
    for (let r = 0; r < 4; r++) {
      const sy = z0 + 0.22 + r * 0.34;
      box(hw * 1.9, 0.035, 0.34, 0, sy, -1.52, M(0xf6f8fa));
      box(hw * 1.9, 0.025, 0.02, 0, sy - 0.01, -1.35, cyan);
      for (let i = 0, x = -hw * 0.84; x <= hw * 0.84; x += 0.22, i++) {
        box(0.18, 0.22, 0.18, x, sy + 0.13, -1.48, i % 3 === 0 ? kraft : goods[(i + r) % goods.length]);
      }
    }
    // Three open cardboard WEEKACTIE pallet dump-bins on the floor with yellow price-talker signs!
    for (const [bi, bx] of [-hw * 0.56, -hw * 0.02, hw * 0.52].entries()) {
      box(0.62, 0.58, 0.52, bx, z0 + 0.29, -0.58, kraft);
      box(0.64, 0.1, 0.54, bx, z0 + 0.12, -0.58, aBlue);
      for (let k = -1; k <= 1; k++) box(0.16, 0.16, 0.16, bx + k * 0.18, z0 + 0.64, -0.58, goods[(bi * 2 + k + 2) % goods.length]);
      box(0.28, 0.14, 0.03, bx, z0 + 0.44, -0.31, yel);
    }
  } else if (tpl === 'bruna') {
    // MODERN DUTCH BRUNA: real vertical book spines on oak shelves + front book/magazine table + spinning greeting-card carousel!
    addPendants([-hw * 0.54, 0, hw * 0.54], 0xfff6e0, 0xffe4b4, 0xd62026);
    const oak = M(0xb89262), red = M(0xd62026);
    const spines = [M(0xd62026), M(0x1e5ca8), M(0xf4c420), M(0x3ca058), M(0x283444), M(0xe87838), M(0xf2ece0)];
    addBoard(hw * 1.18, 0.36, 0, z1 - 0.36, -1.68, 'BRUNA • BOEKEN & KAARTEN', [['TOP 10 • TIJDSCHRIFTEN', '']], '#d62026', '#ffffff', '#1e1e20');
    for (let r = 0; r < 4; r++) {
      const sy = z0 + 0.22 + r * 0.34;
      box(hw * 1.9, 0.035, 0.34, 0, sy, -1.5, oak);
      for (let i = 0, x = -hw * 0.84; x <= hw * 0.84; x += 0.11, i++) {
        const bh = 0.19 + ((i * 5 + r * 3) % 4) * 0.025;
        box(0.08, bh, 0.2, x, sy + 0.02 + bh / 2, -1.48, spines[(i + r * 2) % spines.length]);
      }
    }
    // Foreground-left: oak bestseller book table with layered flat book stacks
    box(hw * 1.06, 0.56, 0.58, -hw * 0.28, z0 + 0.28, -0.6, oak);
    box(hw * 1.08, 0.04, 0.6, -hw * 0.28, z0 + 0.58, -0.6, red);
    for (let i = 0, x = -hw * 0.68; x <= hw * 0.12; x += 0.32, i++) {
      for (let s = 0; s < 3; s++) box(0.22, 0.045, 0.3, x, z0 + 0.63 + s * 0.05, -0.58, spines[(i + s) % spines.length]);
    }
    // Foreground-right: tall spinning greeting-card carousel rack!
    cyl(0.16, 0.18, 0.04, hw * 0.56, z0 + 0.02, -0.56, M(0x3a3e44), 10);
    cyl(0.025, 0.025, 1.38, hw * 0.56, z0 + 0.7, -0.56, M(0xc8ced4), 8);
    for (let tier = 0; tier < 3; tier++) {
      for (const ox of [-0.12, 0.12]) box(0.15, 0.2, 0.03, hw * 0.56 + ox, z0 + 0.54 + tier * 0.3, -0.44, spines[(tier + (ox > 0 ? 2 : 0)) % spines.length]);
    }
  } else if (tpl === 'pizzabakkers') {
    // REAL AMSTERDAM DE PIZZABAKKERS (calibrated to 2025 pano 2429444887 — white heritage frames, slate awning, warm wood & brick oven!):
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xffe098, 0xffbe54, 0x3a3e42);
    const oak = M(0x8a643c), white = M(0xf4f0e8);
    // Warm whitewashed brick pizza oven with glowing hearth + 'PIZZA & PROSECCO' chalkboard
    box(1.1, 0.62, 0.72, -hw * 0.46, z0 + 0.31, -1.42, white);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.52, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), white);
    dome.position.set(-hw * 0.46, z0 + 0.62, -1.42); g.add(dome);
    box(0.36, 0.22, 0.16, -hw * 0.46, z0 + 0.78, -1.02, M(0xff7218, 0xff5210, 0.95));
    addBoard(hw * 0.92, 0.48, hw * 0.28, z0 + 1.44, -1.68, 'PIZZA & PROSECCO', [['MARGHERITA BUFALA', '€14'], ['TARTUFO', '€16'], ['PROSECCO', '€6.50']], '#242628', '#f6f2ea', '#d8a848');
    // Cosy oak dining tables dressed with wine/prosecco glasses & candles!
    for (const tx of [-hw * 0.26, hw * 0.44]) {
      box(0.68, 0.05, 0.58, tx, z0 + 0.72, -0.62, oak);
      cyl(0.035, 0.035, 0.7, tx, z0 + 0.35, -0.62, M(0x22201e));
      cyl(0.2, 0.2, 0.025, tx - 0.1, z0 + 0.76, -0.62, M(0xe29838), 14);
      cyl(0.025, 0.015, 0.14, tx + 0.18, z0 + 0.82, -0.58, M(0xdcf0fa), 8);
    }
    addPlant(hw * 0.78, z0, -0.6, 0.9);
  } else if (tpl === 'dominos') {
    // MODERN DOMINO'S DELIVERY (clean blue/red pickup counter, pizza box stacks, & framed glass soda cooler with cans!):
    const acc = M(0x006491), dark = M(0x22262c), steel = M(0xc8ced4);
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xffe8b0, 0xffcc70, 0x1e2226);
    addBoard(hw * 1.15, 0.48, -hw * 0.14, z0 + 1.44, -1.68, "DOMINO'S PIZZA", [['MEDIUM PIZZA', '€11.95'], ['2e PIZZA HALVE PRIJS', 'ACTIE']], '#1a1e24', '#ffffff', '#006491');
    box(hw * 1.52, 0.76, 0.58, -hw * 0.14, z0 + 0.38, -0.64, dark);
    box(hw * 1.56, 0.06, 0.62, -hw * 0.14, z0 + 0.78, -0.64, M(0xf0ece4));
    box(hw * 1.52, 0.14, 0.6, -hw * 0.14, z0 + 0.16, -0.64, acc);
    for (const sx of [-hw * 0.54, -hw * 0.16, hw * 0.22]) {
      for (let i = 0; i < 6; i++) box(0.34, 0.048, 0.34, sx, z0 + 0.82 + i * 0.052, -0.62, i % 2 === 0 ? M(0xf6f4ee) : acc);
    }
    // Framed glass drink cooler with shelves & soda cans (NEVER a solid cyan block!)
    box(0.58, 1.48, 0.08, hw * 0.74, z0 + 0.74, -1.68, dark);
    box(0.5, 1.36, 0.04, hw * 0.74, z0 + 0.74, -1.62, M(0xdcf0fa, 0xbce4f8, 0.45));
    for (const fx of [hw * 0.47, hw * 1.01]) box(0.04, 1.46, 0.38, fx, z0 + 0.74, -1.5, dark);
    for (let r = 0; r < 4; r++) {
      const ry = z0 + 0.26 + r * 0.32;
      box(0.48, 0.03, 0.32, hw * 0.74, ry, -1.48, steel);
      for (let b = -1; b <= 1; b++) cyl(0.042, 0.042, 0.16, hw * 0.74 + b * 0.13, ry + 0.1, -1.42, [M(0xd82424), M(0x288440), M(0xf08c18), M(0x2468b8)][(b + r + 4) % 4], 8);
    }
  } else if (tpl === 'nyp') {
    // REAL DUTCH NEW YORK PIZZA (green/red/white delivery & slice-counter — 100% distinct from Pizza Beppe!):
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xffecc4, 0xffd280, 0x1e5c38);
    const green = M(0x1e5c38), red = M(0xd62828), dark = M(0x22262c), steel = M(0xc8ced4);
    addBoard(hw * 1.15, 0.48, -hw * 0.14, z0 + 1.44, -1.68, 'NEW YORK PIZZA', [['FRESH SLICE', '€3.50'], ['2e PIZZA HALVE PRIJS', 'ACTIE']], '#1a3824', '#ffffff', '#d62828');
    // Left-center: glass pizza-slice display vitrine + green/red stacked delivery boxes!
    box(hw * 1.54, 0.74, 0.58, -hw * 0.14, z0 + 0.37, -0.62, green);
    box(hw * 1.58, 0.05, 0.62, -hw * 0.14, z0 + 0.76, -0.62, steel);
    const sCase = new THREE.Mesh(new THREE.BoxGeometry(hw * 0.78, 0.36, 0.5), new THREE.MeshLambertMaterial({ color: 0xfff4e0, transparent: true, opacity: 0.32 }));
    sCase.position.set(-hw * 0.46, z0 + 0.96, -0.62); g.add(sCase);
    for (const px of [-hw * 0.64, -hw * 0.3]) {
      cyl(0.18, 0.18, 0.03, px, z0 + 0.81, -0.62, M(0xe29838), 12);
      cyl(0.14, 0.14, 0.034, px, z0 + 0.815, -0.62, red, 10);
    }
    for (const sx of [hw * 0.08, hw * 0.42]) {
      for (let i = 0; i < 6; i++) box(0.32, 0.048, 0.32, sx, z0 + 0.81 + i * 0.052, -0.62, i % 2 === 0 ? M(0xf6f4ee) : green);
    }
    // Framed glass soda cooler on back-right
    box(0.58, 1.48, 0.08, hw * 0.74, z0 + 0.74, -1.68, dark);
    box(0.5, 1.36, 0.04, hw * 0.74, z0 + 0.74, -1.62, M(0xdcf0fa, 0xbce4f8, 0.45));
    for (const fx of [hw * 0.47, hw * 1.01]) box(0.04, 1.46, 0.38, fx, z0 + 0.74, -1.5, dark);
    for (let r = 0; r < 4; r++) {
      const ry = z0 + 0.26 + r * 0.32;
      box(0.48, 0.03, 0.32, hw * 0.74, ry, -1.48, steel);
      for (let b = -1; b <= 1; b++) cyl(0.042, 0.042, 0.16, hw * 0.74 + b * 0.13, ry + 0.1, -1.42, [red, green, M(0xf08c18), M(0x2468b8)][(b + r + 4) % 4], 8);
    }
  } else if (tpl === 'pizzeria') {
    // PIZZERIA (New York Pizza, Domino's, De Pizzabakkers): domed brick oven with chimney flue & glowing fire, 2 tall pizza box stacks,
    // detailed pizzas with crust/sauce/cheese/basil, framed drink cooler with bottles & readable menu!
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xffd080, 0xffa838, 0x7c2c1c);
    // Domed terracotta brick oven + chimney flue + dark hearth + glowing fire
    box(1.18, 0.62, 0.74, -hw * 0.44, z0 + 0.31, -1.42, M(0x6e3624));
    const domeOven = new THREE.Mesh(new THREE.SphereGeometry(0.56, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(0xa64e34));
    domeOven.position.set(-hw * 0.44, z0 + 0.62, -1.42); g.add(domeOven);
    cyl(0.1, 0.12, 0.85, -hw * 0.44, z0 + 1.48, -1.42, M(0x3a3634), 10);
    box(0.46, 0.34, 0.14, -hw * 0.44, z0 + 0.8, -1.02, M(0x1c1412));
    box(0.34, 0.22, 0.16, -hw * 0.44, z0 + 0.78, -1.0, M(0xff7218, 0xff5210, 0.95));
    addBoard(hw * 0.86, 0.52, hw * 0.18, z0 + 1.42, -1.68, 'FRESH PIZZA', [['MARGHERITA', '€11'], ['PEPPERONI', '€13'], ['4 CHEESE', '€12'], ['GARLIC BREAD', '€5']], '#1c2430', '#f4f0e8', '#d62828');
    // Framed dark glass drink cooler on right with shelves & colourful soda cans/bottles (NO flat blue block!)
    box(0.62, 1.5, 0.46, hw * 0.72, z0 + 0.75, -1.46, M(0x22262c));
    box(0.52, 1.38, 0.04, hw * 0.72, z0 + 0.75, -1.62, M(0xd8ecf6, 0xb8dcf0, 0.42));
    for (let r = 0; r < 4; r++) {
      const ry = z0 + 0.28 + r * 0.32;
      box(0.52, 0.03, 0.34, hw * 0.72, ry, -1.42, M(0x3a3e44));
      for (let b = -1; b <= 1; b++) cyl(0.045, 0.045, 0.18, hw * 0.72 + b * 0.14, ry + 0.11, -1.36, [M(0xc82428), M(0x288440), M(0xf09218), M(0x2468b8)][(b + r + 4) % 4], 8);
    }
    // Marble prep counter + TWO tall stacks of pizza boxes + 2 detailed pizzas on wooden peels + POS register!
    box(hw * 1.68, 0.74, 0.58, -hw * 0.04, z0 + 0.37, -0.6, M(0x5a3622));
    box(hw * 1.72, 0.06, 0.62, -hw * 0.04, z0 + 0.76, -0.6, M(0xeae4dc));
    for (const sx of [hw * 0.44, hw * 0.08]) {
      for (let i = 0; i < (sx > hw * 0.2 ? 7 : 4); i++) box(0.34, 0.048, 0.34, sx, z0 + 0.81 + i * 0.052, -0.58, i % 2 === 0 ? M(0xf4f0e8) : M(0xd83228));
    }
    for (const px of [-hw * 0.52, -hw * 0.22]) {
      cyl(0.2, 0.2, 0.03, px, z0 + 0.81, -0.58, M(0xe29838), 14);
      cyl(0.16, 0.16, 0.035, px, z0 + 0.815, -0.58, M(0xc83224), 12);
      for (let t = 0; t < 4; t++) {
        const a = (t / 4) * Math.PI * 2;
        cyl(0.035, 0.035, 0.04, px + Math.cos(a) * 0.07, z0 + 0.82, -0.58 + Math.sin(a) * 0.07, t % 2 === 0 ? M(0xf6f0dc) : M(0x3a8238), 8);
      }
    }
  } else if (tpl === 'donuts') {
    // DONUT & COFFEE BAR (Dunkin'): readable menu board + 2-tier glass donut showcase packed with 20+ frosted donuts + coffee cups!
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xfff0d0, 0xffc890, 0xe84a8a);
    const glazes = [M(0xf268a4), M(0x5c301c), M(0xf4c830), M(0xf4efe8), M(0xe87028), M(0x70c4e8)];
    addBoard(hw * 1.32, 0.52, 0, z0 + 1.44, -1.68, 'DONUTS & COFFEE', [['GLAZED DONUT', '€2.50'], ['6-PACK BOX', '€12.50'], ['ICED LATTE', '€4.20']], '#d83878', '#ffffff', '#f07820');
    box(hw * 1.72, 0.56, 0.64, 0, z0 + 0.28, -0.58, M(0xf4e8ec));
    box(hw * 1.74, 0.06, 0.66, 0, z0 + 0.58, -0.58, M(0xe86420));
    const dCase = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.66, 0.52, 0.58), new THREE.MeshLambertMaterial({ color: 0xf0f6fa, transparent: true, opacity: 0.3 }));
    dCase.position.set(0, z0 + 0.84, -0.58); g.add(dCase);
    for (let tier = 0; tier < 2; tier++) {
      for (let i = 0, x = -hw * 0.72; x <= hw * 0.72; x += 0.24, i++) {
        const dn = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.032, 8, 12), glazes[(i + tier * 2) % glazes.length]);
        dn.rotation.x = Math.PI / 2.3; dn.position.set(x, z0 + 0.66 + tier * 0.22, -0.52 - tier * 0.14); g.add(dn);
      }
    }
  } else if (tpl === 'fastCasual' || tpl === 'burgerKing') {
    // MODERN FAST-FOOD RESTAURANT (KFC, Burger King, McDonald's, Subway, Salsa Shop):
    // Bright energetic interior with brand-coloured accent stripe (KFC red/white, BK flame orange/red, Subway green),
    // readable glowing digital menu screens, standing self-order touchscreen kiosks, pickup counter with chicken buckets/trays & cups!
    const id = String(active?.id || tpl || '').toLowerCase();
    const isKFC = id.includes('kfc') || id.includes('halal-fried');
    const isBK = tpl === 'burgerKing' || id.includes('burger-king');
    const isSub = id.includes('subway') || id.includes('salsa') || id.includes('eazie');
    const brandHex = isKFC ? 0xd61f26 : isBK ? 0xd62300 : isSub ? 0x1e7a3c : 0xd85c18;
    const brandStr = isKFC ? '#d61f26' : isBK ? '#d62300' : isSub ? '#1e7a3c' : '#d85c18';
    const brandMat = M(brandHex), dark = M(0x222428), steel = M(0xc8ced4);

    addPendants([-hw * 0.56, 0, hw * 0.56], 0xfff4d8, 0xffe0a0, brandHex);
    // Bold brand-coloured vertical stripes on upper back wall (unmistakable KFC red/white vibe!)
    if (isKFC) {
      for (let x = -hw * 0.88; x <= hw * 0.88; x += 0.44) box(0.2, 1.24, 0.04, x, z0 + 1.48, -1.74, brandMat);
    } else {
      box(hw * 1.96, 0.22, 0.06, 0, z1 - 0.34, -1.72, brandMat);
    }
    // Two crisp glowing digital menu screens above the pickup counter
    const menuTitle = isKFC ? 'KFC MENU' : isBK ? 'BURGER KING • FLAME GRILLED' : isSub ? 'FRESH SUBS & BOWLS' : 'BURGERS & FRIES';
    const menuRows = isKFC
      ? [['ORIGINAL BUCKET', '€14.95'], ['ZINGER BURGER', '€7.50'], ['HOT WINGS 6PC', '€6.95'], ['FRIES & DRINK', '€4.50']]
      : isBK
      ? [['WHOPPER MENU', '€11.50'], ['CRISPY CHICKEN', '€8.95'], ['KING FRIES', '€3.95'], ['ONION RINGS', '€4.20']]
      : isSub
      ? [['CHICKEN TERIYAKI', '€8.50'], ['ITALIAN B.M.T.', '€8.20'], ['VEGGIE DELITE', '€6.95'], ['COOKIE & DRINK', '€3.50']]
      : [['CLASSIC MENU', '€10.95'], ['CHEESEBURGER', '€5.50'], ['CRISPY FRIES', '€3.80'], ['MILKSHAKE', '€4.20']];
    addBoard(hw * 0.88, 0.5, -hw * 0.38, z0 + 1.46, -1.66, menuTitle, menuRows, '#181a1e', '#ffffff', brandStr);
    addBoard(hw * 0.72, 0.5, hw * 0.48, z0 + 1.46, -1.66, 'ORDER & PICK UP', [['SELF-ORDER KIOSK', 'FAST'], ['AFHALEN / PICKUP', 'HERE']], '#181a1e', '#f4f0e8', '#f2b820');

    // Clean bright order/pickup counter with iconic KFC red/white chicken buckets (or meal trays & soda cups!)
    box(hw * 1.68, 0.76, 0.56, -hw * 0.06, z0 + 0.38, -1.16, dark);
    box(hw * 1.72, 0.06, 0.6, -hw * 0.06, z0 + 0.78, -1.16, M(0xf0ece4));
    box(hw * 1.68, 0.14, 0.58, -hw * 0.06, z0 + 0.16, -1.16, brandMat);
    for (const [bi, bx] of [-hw * 0.44, -hw * 0.08, hw * 0.28].entries()) {
      if (isKFC) {
        // Iconic KFC red-and-white chicken bucket + soda cup!
        cyl(0.11, 0.085, 0.2, bx, z0 + 0.91, -1.12, M(0xf6f4f0), 12);
        cyl(0.112, 0.095, 0.09, bx, z0 + 0.91, -1.12, brandMat, 12);
        cyl(0.045, 0.035, 0.15, bx + 0.16, z0 + 0.88, -1.1, brandMat, 10);
      } else {
        box(0.32, 0.03, 0.24, bx, z0 + 0.82, -1.12, dark);
        box(0.14, 0.1, 0.14, bx - 0.06, z0 + 0.88, -1.12, M(0xd89638));
        cyl(0.04, 0.03, 0.14, bx + 0.09, z0 + 0.9, -1.12, brandMat, 8);
      }
    }
    // Two tall standing digital self-order touchscreen kiosks right inside the window!
    for (const kx of [-hw * 0.56, hw * 0.44]) {
      box(0.38, 1.24, 0.16, kx, z0 + 0.62, -0.56, dark);
      box(0.32, 0.54, 0.04, kx, z0 + 0.92, -0.47, M(0xf4f8fc, 0xffe4b8, 0.75));
      box(0.32, 0.1, 0.045, kx, z0 + 1.14, -0.46, brandMat);
    }
  } else if (tpl === 'drugstore') {
    // DRUGSTORE / WELLNESS (Kruidvat, Etos, Holland & Barrett, Normal, DA):
    // Bright packed health & beauty aisles with shampoo bottles, vitamin jars & promo end-cap — NO produce apples/oranges!
    const shelfMat = M(0xf2f0ec), led = M(0xf8fcff, 0xe8f4ff, 0.95);
    const id = (active?.id || tpl || '').toLowerCase();
    const accHex = id.includes('kruidvat') || id.includes('trekpleister') ? 0xd42228 : id.includes('holland') || id.includes('vitamin') ? 0x2e7a48 : id.includes('normal') ? 0x2898a8 : 0x222428;
    const accent = M(accHex), bottles = [M(0xe85a8c), M(0x4a98d0), M(0x52a868), M(0xf4c438), M(0xf4f0ea), M(0x9a58b8), M(0xe87c38)];
    for (const lz of [-0.65, -1.25]) box(hw * 1.75, 0.04, 0.12, 0, z1 - 0.14, lz, led);
    box(hw * 1.96, 0.2, 0.12, 0, z1 - 0.34, -1.58, accent);
    for (let r = 0; r < 4; r++) {
      const sy = z0 + 0.24 + r * 0.35;
      box(hw * 1.92, 0.035, 0.32, 0, sy, -1.52, shelfMat);
      for (let i = 0, x = -hw * 0.86; x <= hw * 0.86; x += 0.15, i++) {
        cyl(0.042, 0.046, 0.18 + ((i + r) % 3) * 0.035, x, sy + 0.12, -1.48, bottles[(i * 3 + r * 2) % bottles.length], 8);
      }
    }
    // Front promo wellness island with neatly stacked skincare/vitamin boxes
    box(hw * 1.2, 0.56, 0.52, 0, z0 + 0.28, -0.58, M(0xf4f2ee));
    box(hw * 1.22, 0.08, 0.54, 0, z0 + 0.58, -0.58, accent);
    for (let i = 0, x = -hw * 0.46; x <= hw * 0.46; x += 0.22, i++) {
      box(0.14, 0.2, 0.14, x, z0 + 0.72, -0.56, bottles[i % bottles.length]);
    }
  } else if (tpl === 'sports') {
    // ENERGETIC SPORTS & OUTDOOR MEGASTORE (Decathlon, Bever, JD Sports):
    // Bright Decathlon-blue 'SPORT & OUTDOOR' banner, pitched 3D pop-up camping tent, colourful ball cage (basketball/soccer),
    // wall-mounted backpacks & tennis rackets, and displayed mountain bike on showroom plinth!
    box(hw * 1.75, 0.04, 0.12, 0, z1 - 0.14, -0.82, M(0xf8fcff, 0xe8f4ff, 0.95));
    const dBlue = M(0x0082c3), dark = M(0x22262c), steel = M(0xc8ced4);
    const packs = [M(0xe84828), M(0x0082c3), M(0x3ca048), M(0xf4c418), M(0x242830)];
    addBoard(hw * 1.18, 0.36, 0, z1 - 0.36, -1.68, 'SPORT & OUTDOOR', [['CAMPING • FIETSEN • FITNESS', 'DECATHLON']], '#0082c3', '#ffffff', '#f4c820');
    // Back-left wall: hanging hiking backpacks & tennis rackets
    for (let r = 0; r < 2; r++) {
      const sy = z0 + 0.98 + r * 0.42;
      box(hw * 0.92, 0.035, 0.24, -hw * 0.46, sy, -1.58, steel);
      for (let i = 0, x = -hw * 0.82; x <= -hw * 0.12; x += 0.26, i++) {
        box(0.18, 0.28, 0.14, x, sy + 0.16, -1.54, packs[(i + r * 2) % packs.length]);
        box(0.16, 0.1, 0.16, x, sy + 0.1, -1.52, dark);
      }
    }
    // Back-right wall: sneaker & running-shoe wall with crisp white shelves
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.42 + r * 0.38;
      box(hw * 0.88, 0.035, 0.26, hw * 0.48, sy, -1.58, M(0xf6f6f4));
      for (let i = 0, x = hw * 0.14; x <= hw * 0.82; x += 0.26, i++) {
        box(0.18, 0.08, 0.09, x, sy + 0.06, -1.54, packs[(i + r) % packs.length]);
        box(0.19, 0.025, 0.095, x, sy + 0.02, -1.54, M(0xffffff));
      }
    }
    // Foreground-left: pitched 3D turquoise/orange pop-up camping dome tent on showroom floor!
    const tent = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.72, 4), M(0x1e98a8));
    tent.position.set(-hw * 0.44, z0 + 0.36, -0.66); tent.rotation.y = Math.PI / 4; g.add(tent);
    const flap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.44, 3), M(0x1a262c));
    flap.position.set(-hw * 0.44, z0 + 0.24, -0.32); g.add(flap);
    // Foreground-center: tall wire ball cage filled with basketballs, soccer balls & yellow volleyballs!
    box(0.52, 0.04, 0.52, hw * 0.16, z0 + 0.02, -0.58, dBlue);
    for (const cx of [-0.24, 0.24]) for (const cz of [-0.24, 0.24]) box(0.03, 0.86, 0.03, hw * 0.16 + cx, z0 + 0.44, -0.58 + cz, steel);
    box(0.52, 0.03, 0.52, hw * 0.16, z0 + 0.86, -0.58, dBlue);
    const balls = [[0, 0.16, 0, 0xe86418], [-0.1, 0.38, 0.08, 0xf6f4ee], [0.1, 0.42, -0.06, 0xf4c418], [0, 0.64, 0.02, 0xe86418], [-0.08, 0.74, -0.06, 0x2478d0]];
    for (const [bx, by, bz, bc] of balls) sph(0.11, hw * 0.16 + bx, z0 + by, -0.58 + bz, M(bc));
    // Foreground-right: upright bright sport bicycle wheel + frame silhouette on display stand!
    for (const wx of [-0.26, 0.26]) {
      const wh = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 8, 16), dark);
      wh.position.set(hw * 0.64 + wx * 0.7, z0 + 0.28, -0.62 + wx * 0.45); wh.rotation.y = 0.55; g.add(wh);
    }
    const bf = box(0.54, 0.04, 0.04, hw * 0.64, z0 + 0.48, -0.62, M(0xe84828)); bf.rotation.y = 0.55;
    // Lane generic-refine-20261218 (David 12-18: "sports shop looks a little sad"): the room read as a bare blue box with a
    // few small things on the floor. A shop window full of kit: a rail of bright club shirts across the window, two
    // mannequins in running kit, a bench of trainers on show, a feature poster, warm spots on the stock.
    addPendants([-hw * 0.55, hw * 0.05, hw * 0.55], 0xfff6e4, 0xffe2b0, 0x22262c);
    const kit = [0xd8262e, 0xf4c418, 0x1e6ad0, 0x18a058, 0xf6f4ee, 0xe86418, 0x7a2a8a].map(h => M(h));
    const rx = -hw * 0.12, rz = -1.12;
    box(hw * 1.1, 0.025, 0.025, rx, z0 + 1.42, rz, steel);
    for (const px of [rx - hw * 0.55, rx + hw * 0.55]) box(0.025, 1.42, 0.025, px, z0 + 0.71, rz, steel);
    for (let i = 0, x = rx - hw * 0.48; x <= rx + hw * 0.48; x += 0.17, i++) {
      const shirt = box(0.05, 0.44, 0.34, x, z0 + 1.16, rz, kit[(i + vi) % kit.length]);
      shirt.rotation.y = 0.12 * ((i % 3) - 1);
      box(0.052, 0.06, 0.36, x, z0 + 1.03, rz, kit[(i + vi + 3) % kit.length]); // the band across the chest
    }
    const mannequin = (x: number, z: number, top: Mat, shorts: Mat) => {
      const skin = M(0xe8e4dc);
      for (const lx of [-0.06, 0.06]) cyl(0.035, 0.03, 0.62, x + lx, z0 + 0.33, z, skin, 6);
      box(0.24, 0.16, 0.16, x, z0 + 0.7, z, shorts);
      cyl(0.13, 0.11, 0.42, x, z0 + 0.98, z, top, 10);
      for (const ax of [-0.17, 0.17]) cyl(0.03, 0.03, 0.4, x + ax, z0 + 0.98, z, skin, 6).rotation.z = ax > 0 ? -0.25 : 0.25;
      sph(0.09, x, z0 + 1.3, z, skin);
      for (const lx of [-0.06, 0.06]) box(0.09, 0.06, 0.18, x + lx, z0 + 0.03, z + 0.03, kit[(vi + 2) % kit.length]); // trainers
    };
    mannequin(-hw * 0.1, -0.52, kit[(vi + 1) % kit.length], M(0x22262c));
    mannequin(hw * 0.38, -0.78, kit[(vi + 4) % kit.length], kit[(vi + 2) % kit.length]);
    // A low bench of trainers at the glass.
    box(hw * 0.7, 0.24, 0.3, -hw * 0.5, z0 + 0.12, -0.36, M(0xf6f6f4));
    for (let i = 0, x = -hw * 0.78; x <= -hw * 0.2; x += 0.2, i++) {
      box(0.16, 0.08, 0.08, x, z0 + 0.28, -0.36, kit[(i + vi) % kit.length]);
      box(0.17, 0.025, 0.085, x, z0 + 0.25, -0.36, M(0xffffff));
    }
    // The feature poster on the back wall: a runner's silhouette on a bright field.
    box(0.52, 0.7, 0.02, hw * 0.02, z0 + 1.18, -1.64, kit[(vi + 5) % kit.length]);
    sph(0.06, hw * 0.06, z0 + 1.38, -1.62, dark);
    const torso = box(0.07, 0.24, 0.02, hw * 0.04, z0 + 1.2, -1.62, dark); torso.rotation.z = -0.35;
    const leg = box(0.05, 0.26, 0.02, hw * -0.04, z0 + 1.0, -1.62, dark); leg.rotation.z = 0.7;
  } else if (tpl === 'luggage') {
    // SLEEK TRAVEL & LUGGAGE FLAGSHIP (Samsonite):
    // Detailed 3D hardshell rolling suitcases with ribbed shells, 4 spinner wheels & extended chrome telescopic U-pull handles,
    // stepped champagne display plinths, wall shelves of carry-on cases & travel backpacks, and 'TRAVEL & LUGGAGE' sign!
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xfff6e4, 0xffe4b8, 0x22262c);
    const chrome = M(0xd0d4da), dark = M(0x1e2024), plinth = M(0xf0ece4), oak = M(0x8a6c4e);
    const caseCols = [M(0x1e385c), M(0x9c2832), M(0x24282e), M(0x3a6e7c), M(0xc8a448), M(0xd8d4cc)];
    const addSuitcase = (x: number, y: number, z: number, w: number, h: number, d: number, col: Mat, extended = true, yaw = 0) => {
      const sg = new THREE.Group(); sg.position.set(x, y, z); sg.rotation.y = yaw;
      const add = (m: MeshNode, px: number, py: number, pz: number) => { m.position.set(px, py, pz); sg.add(m); };
      // 4 spinner wheels at base
      for (const wx of [-w * 0.36, w * 0.36]) for (const wz of [-d * 0.32, d * 0.32]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.026, 8), dark), wx, 0.026, wz);
      // Main ribbed hardshell body
      add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), col), 0, 0.05 + h / 2, 0);
      for (let r = -1; r <= 1; r++) add(new THREE.Mesh(new THREE.BoxGeometry(w * 0.04, h * 0.86, d + 0.014), dark), r * w * 0.24, 0.05 + h / 2, 0);
      // Chrome telescopic U-shaped pull handle extending above!
      const hh = extended ? 0.34 : 0.08;
      for (const hx of [-w * 0.2, w * 0.2]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, hh, 6), chrome), hx, 0.05 + h + hh / 2, -d * 0.18);
      add(new THREE.Mesh(new THREE.BoxGeometry(w * 0.44, 0.032, 0.036), dark), 0, 0.05 + h + hh, -d * 0.18);
      g.add(sg);
    };
    addBoard(hw * 1.15, 0.34, 0, z1 - 0.36, -1.68, 'TRAVEL & LUGGAGE', [['HARDSHELL • CABIN • BACKPACKS', 'NEW']], '#1e2634', '#f6f2ea', '#d8a848');
    // Backlit wall shelves with carry-on rolling cases
    for (let r = 0; r < 2; r++) {
      const sy = z0 + 0.32 + r * 0.62;
      box(hw * 1.88, 0.04, 0.34, 0, sy, -1.52, oak);
      for (let i = 0, x = -hw * 0.74; x <= hw * 0.74; x += 0.48, i++) {
        addSuitcase(x, sy + 0.02, -1.48, 0.28, 0.38, 0.18, caseCols[(i + r * 2) % caseCols.length], false, 0);
      }
    }
    // Stepped champagne display plinths in foreground with 4 staggered rolling suitcases (handles extended!)
    box(hw * 1.56, 0.16, 0.62, 0, z0 + 0.08, -0.58, plinth);
    box(hw * 0.64, 0.16, 0.54, -hw * 0.38, z0 + 0.24, -0.6, dark);
    addSuitcase(-hw * 0.52, z0 + 0.32, -0.6, 0.34, 0.54, 0.22, caseCols[0], true, 0.22);
    addSuitcase(-hw * 0.18, z0 + 0.32, -0.56, 0.28, 0.44, 0.18, caseCols[4], true, -0.15);
    addSuitcase(hw * 0.22, z0 + 0.16, -0.58, 0.36, 0.58, 0.24, caseCols[1], true, 0.18);
    addSuitcase(hw * 0.6, z0 + 0.16, -0.54, 0.28, 0.42, 0.18, caseCols[3], true, -0.2);
  } else if (tpl === 'toko') {
    // AUTHENTIC AMSTERDAM TOKO (Indonesian / Surinamese / Asian toko — ZERO doner spits!):
    // Glowing red-and-gold paper lanterns, glass bain-marie hot-food counter (rendang, nasi kuning, sayur, sambal) + tall kroepoek jar,
    // stacked bamboo steamers, back grocery shelves with ketjap bottles/sambal/noodles, stacked 10kg jasmine-rice sacks & 'TOKO • RIJSTTAFEL' sign!
    const gold = M(0xf0b828), redLantern = M(0xe02820, 0xd82018, 0.72), bamboo = M(0xd2a868), steel = M(0xc8ced4), teak = M(0x5c361c);
    // 3 glowing red-and-gold paper lanterns hanging from ceiling!
    for (const lx of [-hw * 0.56, 0, hw * 0.56]) {
      box(0.015, 0.28, 0.015, lx, z1 - 0.14, -0.78, M(0x1c1a18));
      sph(0.14, lx, z1 - 0.4, -0.78, redLantern);
      cyl(0.06, 0.06, 0.04, lx, z1 - 0.26, -0.78, gold, 10);
      cyl(0.05, 0.05, 0.06, lx, z1 - 0.54, -0.78, gold, 10);
    }
    addBoard(hw * 1.06, 0.44, -hw * 0.24, z0 + 1.48, -1.68, 'TOKO • RIJSTTAFEL', [['NASI RAMES / RENDANG', '€11.50'], ['ROTI KIP MASALA', '€10.50'], ['PISANG GORENG • KROEPOEK', '€3.50']], '#7c1814', '#fff4dc', '#f4c430');
    // Back grocery shelves packed with ketjap manis bottles, sambal jars, spice tins & instant noodle packs + rice sacks underneath!
    const spices = [M(0xd83224), M(0xf2be24), M(0x3a8c40), M(0x2868a8), M(0xe87824), M(0xf4ece0)];
    for (let r = 0; r < 2; r++) {
      const sy = z0 + 0.72 + r * 0.36;
      box(hw * 1.88, 0.04, 0.32, 0, sy, -1.54, teak);
      for (let i = 0, x = -hw * 0.82; x <= hw * 0.82; x += 0.18, i++) {
        if ((i + r) % 2 === 0) cyl(0.038, 0.042, 0.22, x, sy + 0.13, -1.5, spices[(i + r * 2) % spices.length], 8);
        else box(0.14, 0.2, 0.14, x, sy + 0.12, -1.5, spices[(i + r) % spices.length]);
      }
    }
    // Stacked 10kg jasmine-rice sacks along the lower back wall
    for (let i = 0, x = -hw * 0.68; x <= hw * 0.68; x += 0.44, i++) {
      const sack = sph(0.2, x, z0 + 0.18, -1.48, i % 2 === 0 ? M(0xf2e8d4) : M(0xe6d4b2));
      sack.scale.set(1.1, 0.75, 0.7);
    }
    // Front steaming glass bain-marie hot-food counter (rendang, nasi kuning, green sayur, red sambal) + bamboo steamers + kroepoek jar!
    box(hw * 1.72, 0.66, 0.64, -hw * 0.04, z0 + 0.33, -0.62, teak);
    box(hw * 1.76, 0.05, 0.68, -hw * 0.04, z0 + 0.68, -0.62, steel);
    const vGlass = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.36, 0.38, 0.54), new THREE.MeshLambertMaterial({ color: 0xfff4e0, transparent: true, opacity: 0.32 }));
    vGlass.position.set(-hw * 0.2, z0 + 0.88, -0.6); g.add(vGlass);
    const dishes = [M(0x6e3618), M(0xf0c228), M(0x4c8834), M(0xc83220), M(0xb8762c)];
    for (let i = 0, x = -hw * 0.74; x <= hw * 0.28; x += 0.26, i++) {
      box(0.22, 0.05, 0.34, x, z0 + 0.72, -0.6, steel);
      const fd = sph(0.095, x, z0 + 0.76, -0.6, dishes[i % dishes.length]); fd.scale.set(1.0, 0.55, 1.3);
    }
    // Stacked round bamboo steamer baskets + tall clear kroepoek jar on right side of counter!
    for (let s = 0; s < 3; s++) cyl(0.14, 0.14, 0.075, hw * 0.56, z0 + 0.74 + s * 0.08, -0.6, bamboo, 14);
    cyl(0.09, 0.09, 0.26, hw * 0.78, z0 + 0.84, -0.58, M(0xf6e8c8), 10);
  } else return false;
  return true;
}
