// Shop interiors, part 4 of 4 (lane shop-interiors-20261211): build3DInteriorModels's archetype branches
// from public/canal-drive/shopfronts.html, ported mechanically onto the recorder (THREE is ir.ts's IR_THREE).
// Archetypes here: kwantum, furnishing, gallery, odido, telecom, laundry, redLight, vacant, exchange, serviceApotheek, apotheek, chocolatier, deli, recordShop, toyShop, petShop, hardware, stationery, tailor, fitness, hotel, cocktailBar, dentalClinic, veterinary, frites, waffle.

import type { InteriorCtx } from './ctx.js';
import { makeBoardTex, makeMirrorTex, makePersianRugTex, makeProductPackTex, makeAlbumCoverTex, makeToyBoxTex, makePaintingTex } from './tex.js';

export function interiorPart4(c: InteriorCtx): boolean {
  const { THREE, g, M, box, cyl, sph, addPendants, addPlant, addBoard, tpl, vi, hw, z0, z1, active } = c;
  if (tpl === 'kwantum') {
    // REAL DUTCH KWANTUM (curtains, flooring & rolled rugs showroom — distinct from Leen Bakker & JYSK!):
    addPendants([-hw * 0.52, 0, hw * 0.52], 0xfff4d8, 0xffdc98, 0xe86418);
    const orange = M(0xe86418), oak = M(0x9a744c), steel = M(0x3a3e44);
    const drapes = [M(0xd89428), M(0x2e6468), M(0xb84c38), M(0xe8dfd0), M(0x4a5e48), M(0x2c3c58)];
    addBoard(hw * 1.2, 0.34, 0, z1 - 0.34, -1.68, 'KWANTUM • GORDIJNEN & VLOEREN', [['RAAMDECORATIE • TAPIJT • LAMINAAT', 'ACTIE']], '#e86418', '#ffffff', '#1e1e20');
    // Back wall: tall vertical hanging draped fabric curtain displays on steel rail!
    box(hw * 1.88, 0.04, 0.04, 0, z0 + 1.54, -1.52, steel);
    for (let i = 0, x = -hw * 0.82; x <= hw * 0.82; x += 0.32, i++) {
      box(0.24, 1.38, 0.08, x, z0 + 0.82, -1.52, drapes[i % drapes.length]);
    }
    // Foreground-left: upright rolled carpet & rug tubes standing in orange display bin!
    box(hw * 0.88, 0.44, 0.52, -hw * 0.42, z0 + 0.22, -0.6, orange);
    for (let i = 0; i < 4; i++) {
      const rx = -hw * 0.72 + i * 0.22;
      cyl(0.085, 0.085, 1.08 + (i % 2) * 0.16, rx, z0 + 0.64, -0.6, drapes[(i + 1) % drapes.length], 10);
    }
    // Foreground-right: slanted laminate & vinyl flooring sample display rack!
    box(hw * 0.76, 0.88, 0.44, hw * 0.46, z0 + 0.44, -0.62, oak);
    const woods = [M(0xc8a472), M(0x8a643c), M(0x5c3e26), M(0xd8ccb8)];
    for (let i = 0; i < 4; i++) {
      const pl = box(0.16, 0.58, 0.04, hw * 0.2 + i * 0.18, z0 + 0.68, -0.44, woods[i]); pl.rotation.x = -0.22;
    }
  } else if (tpl === 'furnishing' || tpl === 'homeShop' || tpl === 'leenBakker' || tpl === 'variety' || tpl === 'hema' || tpl === 'action' || tpl === 'famGoods') {
    // CURATED DUTCH DESIGN / FURNISHING SHOWROOM (4 distinct generative showroom vignettes for generic stores!)
    const fLayout = tpl === 'leenBakker' ? 0 : vi;
    addPendants([-hw * 0.45, hw * 0.45], 0xffe4b0, 0xffc468, 0xd8b468);
    const oak = M([0x8a643e, 0x6e4a2c, 0xb89668, 0x4a3a2c][vi]), walnut = M([0x5c3c24, 0x442a1a, 0x8a6a48, 0x2c2a28][vi]), brass = M(0xd8b048), marble = M(0xf4f0e8);
    const sofaHex = [0x3f6454, 0xb85238, 0x2e547c, 0xd8cec0][vi];
    const sofa = M(sofaHex), sofaDark = M([0x325244, 0x9c4028, 0x224264, 0xc2b6a6][vi]), rug = M([0xd8cab2, 0xc8b094, 0xc4ccd4, 0x4a4846][vi]);
    box(hw * 1.56, 0.02, 1.18, -hw * 0.04, z0 + 0.015, -0.82, rug);
    if (fLayout === 1) {
      // Layout B: Rich Scandinavian dining & living vignette (clear center entry aisle + patterned rug + left dining table + right credenza!)
      const rugM = new THREE.Mesh(new THREE.PlaneGeometry(hw * 1.44, 1.05), new THREE.MeshLambertMaterial({ map: makePersianRugTex(1) }));
      rugM.rotation.x = -Math.PI / 2; rugM.position.set(-hw * 0.04, z0 + 0.02, -0.96); g.add(rugM);
      box(hw * 0.76, 0.06, 0.56, -hw * 0.52, z0 + 0.74, -1.04, oak);
      for (const lx of [-hw * 0.84, -hw * 0.2]) box(0.05, 0.74, 0.48, lx, z0 + 0.37, -1.04, oak);
      for (const cx of [-hw * 0.68, -hw * 0.36]) {
        box(0.28, 0.05, 0.28, cx, z0 + 0.44, -0.68, sofa);
        box(0.28, 0.42, 0.05, cx, z0 + 0.65, -0.54, sofa);
      }
      cyl(0.08, 0.1, 0.24, -hw * 0.52, z0 + 0.89, -1.04, marble, 12);
      box(0.68, 0.58, 0.42, hw * 0.58, z0 + 0.29, -1.24, walnut);
      cyl(0.09, 0.13, 0.24, hw * 0.58, z0 + 0.7, -1.24, M(0xfff0c8, 0xffd280, 0.88), 10);
      for (const [ai, ax] of [-hw * 0.48, 0, hw * 0.48].entries()) {
        box(0.42, 0.56, 0.04, ax, z0 + 1.38, -1.7, oak);
        const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.48), new THREE.MeshBasicMaterial({ map: makePaintingTex((ai + 2) % 4) }));
        pm.position.set(ax, z0 + 1.38, -1.67); g.add(pm);
      }
      addPlant(hw * 0.74, z0, -0.58, 1.05);
    } else if (fLayout === 2) {
      // Layout C: Textiles, rugs & ceramics atelier (hanging linen drapes + upright rolled rugs + ceramic table!)
      const drapes = [M(0xd89428), M(0x2e6468), M(0xb84c38), M(0xe8dfd0), M(0x4a5e48)];
      for (let i = 0, x = -hw * 0.76; x <= hw * 0.76; x += 0.36, i++) box(0.26, 1.42, 0.08, x, z0 + 0.86, -1.56, drapes[i % drapes.length]);
      for (let i = 0; i < 4; i++) cyl(0.09, 0.09, 0.96 + (i % 2) * 0.18, -hw * 0.68 + i * 0.22, z0 + 0.52, -0.58, drapes[(i + 2) % drapes.length], 10);
      box(0.84, 0.58, 0.5, hw * 0.36, z0 + 0.29, -0.6, oak);
      for (let i = 0; i < 3; i++) cyl(0.07, 0.09, 0.22, hw * 0.14 + i * 0.22, z0 + 0.69, -0.58, [marble, M(0xc85838), M(0x3a6e7c)][i], 10);
    } else if (fLayout === 3) {
      // Layout D: Mid-century reading corner (twin lounge chairs + walnut credenza + brass lamp!)
      for (const cx of [-hw * 0.46, hw * 0.26]) {
        box(0.66, 0.32, 0.58, cx, z0 + 0.22, -0.78, sofa);
        box(0.66, 0.46, 0.14, cx, z0 + 0.56, -1.02, sofaDark);
      }
      cyl(0.24, 0.24, 0.04, -hw * 0.1, z0 + 0.48, -0.74, marble, 14);
      cyl(0.03, 0.03, 0.46, -hw * 0.1, z0 + 0.24, -0.74, brass, 8);
      box(1.12, 0.58, 0.42, 0, z0 + 0.32, -1.48, walnut);
      cyl(0.1, 0.15, 0.24, -hw * 0.32, z0 + 0.74, -1.48, M(0xfff0c8, 0xffd280, 0.88), 12);
      addPlant(hw * 0.72, z0, -0.56, 1.0);
    } else {
      // Warm woven area rug + vertical oak-slat architectural feature wall behind the sofa!
      for (let x = -hw * 0.42; x <= hw * 0.42; x += 0.1) box(0.04, 1.72, 0.04, x, z0 + 0.9, -1.72, oak);
      for (let r = 0; r < 3; r++) {
        const sy = z0 + 0.34 + r * 0.42;
        box(0.56, 0.035, 0.3, -hw * 0.74, sy, -1.52, oak);
        cyl(0.06, 0.07, 0.16, -hw * 0.84, sy + 0.1, -1.5, [M(0xd87a48), M(0xf0ece2), M(0x3a6e7c)][r], 10);
        box(0.18, 0.14, 0.18, -hw * 0.62, sy + 0.09, -1.5, M(0xc8a46c));
      }
      const sx = -hw * 0.12, sz = -1.2;
      for (const lx of [-0.62, 0.62]) for (const lz of [-0.22, 0.22]) cyl(0.022, 0.016, 0.16, sx + lx, z0 + 0.08, sz + lz, oak, 8);
      box(1.36, 0.22, 0.64, sx, z0 + 0.26, sz, sofa);
      box(1.36, 0.42, 0.16, sx, z0 + 0.56, sz - 0.24, sofa);
      for (const ax of [-0.66, 0.66]) box(0.12, 0.3, 0.62, sx + ax, z0 + 0.44, sz, sofaDark);
      for (const [ci, cx] of [-0.42, 0, 0.42].entries()) {
        const pil = box(0.24, 0.24, 0.1, sx + cx, z0 + 0.5, sz - 0.1, [M(0xe29834), M(0xf2eae0), M(0xb84838)][ci]);
        pil.rotation.z = (ci - 1) * 0.12;
      }
      cyl(0.16, 0.18, 0.04, sx - 0.84, z0 + 0.02, sz - 0.04, marble, 12);
      cyl(0.018, 0.018, 1.44, sx - 0.84, z0 + 0.74, sz - 0.04, brass, 8);
      const arm = cyl(0.014, 0.014, 0.48, sx - 0.66, z0 + 1.48, sz + 0.04, brass, 8); arm.rotation.z = -1.1;
      sph(0.11, sx - 0.44, z0 + 1.42, sz + 0.08, M(0xfff4d4, 0xffd278, 0.95));
      cyl(0.38, 0.38, 0.04, sx + 0.04, z0 + 0.38, -0.58, marble, 18);
      for (const a of [0, 2.1, 4.2]) cyl(0.02, 0.016, 0.36, sx + 0.04 + Math.cos(a) * 0.24, z0 + 0.18, -0.58 + Math.sin(a) * 0.24, oak, 8);
      box(0.22, 0.04, 0.16, sx - 0.08, z0 + 0.42, -0.56, M(0x284e74));
      box(0.18, 0.035, 0.14, sx - 0.08, z0 + 0.455, -0.56, M(0xe8d8be));
      cyl(0.045, 0.06, 0.16, sx + 0.18, z0 + 0.48, -0.6, M(0xc85838), 10);
      box(0.68, 0.56, 0.4, hw * 0.64, z0 + 0.32, -1.24, walnut);
      cyl(0.09, 0.14, 0.22, hw * 0.64, z0 + 0.78, -1.24, M(0xfff0c8, 0xffd280, 0.88), 12);
      box(0.58, 0.72, 0.04, hw * 0.64, z0 + 1.38, -1.72, oak);
      const fArt = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.64), new THREE.MeshBasicMaterial({ map: makePaintingTex(3) }));
      fArt.position.set(hw * 0.64, z0 + 1.38, -1.69); g.add(fArt);
      addPlant(hw * 0.72, z0, -0.56, 1.05);
    }
  } else if (tpl === 'gallery') {
    // AMSTERDAM ART GALLERY: crisp white gallery wall, 3 large framed procedural Dutch/modern paintings (makePaintingTex — zero RGB squares!),
    // track spotlights, stepped marble pedestal with sculpted bronze ring-and-orb artwork & minimalist bench!
    addPendants([-hw * 0.55, 0, hw * 0.55], 0xfff8ec, 0xffecc8, 0x1c1c1c);
    for (let i = 0, x = -hw * 0.62; x <= hw * 0.62; x += hw * 0.62, i++) {
      box(0.76, 0.98, 0.05, x, z0 + 1.18, -1.7, M(0x22201e));
      const art = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.9), new THREE.MeshBasicMaterial({ map: makePaintingTex(i + vi) }));
      art.position.set(x, z0 + 1.18, -1.66); g.add(art);
      // Tiny gallery wall placard beside each painting
      box(0.09, 0.06, 0.02, x + 0.44, z0 + 0.86, -1.7, M(0xf4f2ee));
    }
    // Stepped white marble sculpture plinth + sculpted bronze ring & suspended sphere!
    box(0.46, 0.84, 0.46, -hw * 0.16, z0 + 0.42, -0.66, M(0xf0ece6));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.032, 10, 20), M(0xc8983c));
    ring.position.set(-hw * 0.16, z0 + 1.06, -0.66); ring.rotation.y = 0.4; g.add(ring);
    sph(0.085, -hw * 0.16, z0 + 1.06, -0.66, M(0x28323c));
    // Minimalist oak gallery viewing bench on right
    box(0.76, 0.06, 0.34, hw * 0.48, z0 + 0.42, -0.6, M(0x8a6a4a));
    for (const lx of [-0.3, 0.3]) box(0.05, 0.42, 0.3, hw * 0.48 + lx, z0 + 0.21, -0.6, M(0x22201e));
  } else if (tpl === 'odido') {
    // REAL AMSTERDAM ODIDO (vibrant magenta/coral 5G flagship with vertical glowing totem + circular demo islands — distinct from KPN!):
    box(hw * 1.75, 0.04, 0.12, 0, z1 - 0.14, -0.82, M(0xfff4fc, 0xffd8f0, 0.95));
    const mag = M(0xe82c8a), coral = M(0xff6448), white = M(0xf8f6fa), dark = M(0x1e1c26), scr = M(0xff88c8, 0xe848a0, 0.8);
    // Glowing vertical 5G hero totem screen on back-left + bright magenta/coral wave band!
    box(hw * 1.96, 0.18, 0.06, 0, z1 - 0.34, -1.72, mag);
    box(0.74, 1.54, 0.14, -hw * 0.56, z0 + 0.78, -1.48, dark);
    addBoard(0.66, 1.38, -hw * 0.56, z0 + 0.8, -1.4, 'ODIDO 5G', [['UNLIMITED', '€25/m'], ['GLASVEZEL', 'FAST'], ['KLIK & KLAAR', 'NEW']], '#1e1c26', '#ffffff', '#e82c8a');
    // Back-right: plush coral-pink curved customer lounge bench + wall promo
    box(hw * 1.04, 0.44, 0.46, hw * 0.34, z0 + 0.22, -1.46, coral);
    box(hw * 1.04, 0.46, 0.14, hw * 0.34, z0 + 0.62, -1.64, coral);
    // Foreground: TWO round glossy white circular smartphone experience islands (distinct from KPN's rectangular oak tables!)
    for (const tx of [-hw * 0.32, hw * 0.42]) {
      cyl(0.42, 0.42, 0.05, tx, z0 + 0.74, -0.62, white, 16);
      cyl(0.14, 0.18, 0.72, tx, z0 + 0.36, -0.62, mag, 12);
      for (const sx of [-0.16, 0.16]) {
        const ph = box(0.09, 0.16, 0.02, tx + sx, z0 + 0.86, -0.62, dark); ph.rotation.x = -0.45;
        const ps = box(0.075, 0.135, 0.024, tx + sx, z0 + 0.86, -0.615, scr); ps.rotation.x = -0.45;
      }
    }
  } else if (tpl === 'telecom' || tpl === 'kpn' || tpl === 'phone' || tpl === 'electronics') {
    // MODERN DUTCH TELECOM / TECH FLAGSHIP (Odido, KPN, Vodafone, MediaMarkt, ThePhoneLab):
    // Brand-coloured hero display wall, huge glowing 5G/Smartphone screen, hanging phone-case accessory wall,
    // blonde oak experience tables with tilted glowing smartphones & open laptops on risers, plus leafy plant!
    const id = String(active?.id || tpl || '').toLowerCase();
    const brandHex = id.includes('odido') ? 0xe82c8a : id.includes('kpn') ? 0x00b140 : (id.includes('vodafone') || id.includes('media')) ? 0xdc1e24 : 0x2468c8;
    const brandStr = '#' + brandHex.toString(16).padStart(6, '0');
    const oak = M(0xd8bc90), white = M(0xf6f6f4), dark = M(0x1c2026), scr = M(0x78c8f8, 0x60b8f0, 0.78);
    const cases = [M(0xe82c8a), M(0x2878d0), M(0xf4c420), M(0x3ca058), M(0x222428), M(0xe87830)];

    box(hw * 1.75, 0.04, 0.12, 0, z1 - 0.14, -0.82, M(0xf8fcff, 0xe8f4ff, 0.95));
    // Brand-coloured illuminated accent stripe + big flagship hero promo screen on back-left
    box(hw * 1.96, 0.16, 0.06, 0, z1 - 0.34, -1.72, M(brandHex, brandHex, 0.35));
    addBoard(hw * 1.04, 0.68, -hw * 0.36, z0 + 1.24, -1.68, (active?.name || 'TECH').toUpperCase(), [['5G UNLIMITED', '€25/m'], ['SMARTPHONES', 'NEW'], ['GLASVEZEL & TV', 'FAST']], '#181c24', '#ffffff', brandStr);

    // Back-right phone-case & headphone accessory display wall
    box(hw * 0.78, 1.32, 0.06, hw * 0.56, z0 + 0.94, -1.68, white);
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.5 + r * 0.36;
      for (let i = 0, x = hw * 0.28; x <= hw * 0.84; x += 0.18, i++) {
        box(0.1, 0.18, 0.04, x, sy, -1.62, cases[(i + r * 2) % cases.length]);
      }
    }

    // Blonde oak experience tables with tilted glowing smartphones & open laptops on sleek white risers!
    for (const tx of [-hw * 0.44, hw * 0.24]) {
      box(0.96, 0.06, 0.56, tx, z0 + 0.74, -0.66, oak);
      for (const lx of [-0.42, 0.42]) box(0.05, 0.74, 0.48, tx + lx, z0 + 0.37, -0.66, white);
      // 2 tilted glowing smartphones on pedestals + 1 open laptop
      for (const sx of [-0.28, 0]) {
        box(0.08, 0.06, 0.08, tx + sx, z0 + 0.8, -0.66, white);
        const ph = box(0.09, 0.16, 0.02, tx + sx, z0 + 0.88, -0.66, dark); ph.rotation.x = -0.45;
        const ps = box(0.075, 0.135, 0.024, tx + sx, z0 + 0.88, -0.655, scr); ps.rotation.x = -0.45;
      }
      // Open laptop on right side of table
      box(0.24, 0.02, 0.18, tx + 0.28, z0 + 0.78, -0.66, M(0xbcc2c8));
      const lid = box(0.24, 0.17, 0.02, tx + 0.28, z0 + 0.86, -0.74, dark); lid.rotation.x = -0.2;
      const lscr = box(0.21, 0.14, 0.024, tx + 0.28, z0 + 0.86, -0.735, scr); lscr.rotation.x = -0.2;
    }
    addPlant(hw * 0.74, z0, -0.58, 0.92);
  } else if (tpl === 'laundry') {
    // BRIGHT DUTCH WASSALON (Laundromat — zero solid blue placeholder blocks!):
    // 'WASSALON • OPEN' sign, 4 stainless front-loading washers with dark glass portholes & colourful clothes inside,
    // wall-mounted detergent vending dispenser, central oak folding table with neat folded towel stacks & woven laundry basket!
    box(hw * 1.75, 0.04, 0.12, 0, z1 - 0.14, -0.82, M(0xf8fcff, 0xe8f4ff, 0.95));
    const steel = M(0xdce2e8), chrome = M(0x4a525a), blue = M(0x2878b8), oak = M(0xb89668);
    const towels = [M(0xf6f4ee), M(0x4a98c8), M(0xe87a58), M(0xf4c838), M(0x68a878)];
    addBoard(hw * 1.1, 0.34, -hw * 0.16, z1 - 0.36, -1.68, 'WASSALON • LAUNDRY', [['WASSEN 7KG  €5', 'DROGEN  €2']], '#1e5890', '#ffffff', '#68c4f0');
    // Detergent vending dispenser on upper right wall
    box(0.44, 0.56, 0.22, hw * 0.68, z0 + 1.38, -1.6, blue);
    box(0.32, 0.22, 0.04, hw * 0.68, z0 + 1.46, -1.48, M(0xf4f8fc));
    // Row of 4 stainless front-loading washing machines with glass portholes & colourful tumbling clothes
    for (let i = 0, x = -hw * 0.72; x <= hw * 0.72; x += hw * 0.48, i++) {
      box(0.56, 0.96, 0.58, x, z0 + 0.48, -1.36, steel);
      box(0.56, 0.12, 0.04, x, z0 + 0.88, -1.06, blue);
      const d = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.03, 8, 16), chrome); d.position.set(x, z0 + 0.46, -1.06); g.add(d);
      cyl(0.14, 0.14, 0.02, x, z0 + 0.46, -1.08, M(0x3a5468), 14).rotation.x = Math.PI / 2;
      sph(0.08, x - 0.03, z0 + 0.42, -1.07, towels[i % towels.length]);
    }
    // Foreground oak folding table with neat stacks of colourful folded towels + woven laundry basket on floor!
    box(hw * 0.96, 0.05, 0.52, -hw * 0.16, z0 + 0.72, -0.58, oak);
    for (const lx of [-hw * 0.56, hw * 0.24]) box(0.05, 0.72, 0.44, lx, z0 + 0.36, -0.58, chrome);
    for (let s = 0; s < 3; s++) {
      box(0.26, 0.06, 0.22, -hw * 0.38, z0 + 0.78 + s * 0.065, -0.58, towels[s]);
      box(0.24, 0.06, 0.22, hw * 0.04, z0 + 0.78 + s * 0.065, -0.58, towels[(s + 2) % towels.length]);
    }
    // Woven laundry basket overflowing with soft linens on right!
    cyl(0.22, 0.17, 0.34, hw * 0.54, z0 + 0.17, -0.56, M(0xc8a46c), 12);
    sph(0.16, hw * 0.54, z0 + 0.36, -0.56, M(0xf4f2ee));
  } else if (tpl === 'redLight') {
    // AUTHENTIC DE WALLEN WINDOW: glowing crimson neon transom tube, parted crimson velvet curtains,
    // warm rosy interior backlighting, plush velvet armchair & standing boudoir floor lamp (NO pitch-black void!)
    cyl(0.032, 0.032, hw * 1.88, 0, z1 - 0.1, -0.18, M(0xff2848, 0xff1a38, 1.0), 10).rotation.z = Math.PI / 2;
    const curt = M(0x8a0e22), glowWall = M(0x4a1220, 0xb81838, 0.45);
    box(hw * 1.6, 1.8, 0.04, 0, z0 + 0.9, -1.72, glowWall);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) cyl(0.14, 0.16, z1 - z0, side * (hw * 0.88 - i * 0.16), z0 + (z1 - z0) / 2, -0.35 - i * 0.06, curt, 10);
    }
    // Plush crimson velvet armchair + warm pink-shaded boudoir floor lamp inside!
    box(0.58, 0.36, 0.54, -hw * 0.14, z0 + 0.22, -0.96, M(0x9c1830));
    box(0.58, 0.46, 0.14, -hw * 0.14, z0 + 0.56, -1.18, M(0x9c1830));
    cyl(0.02, 0.02, 1.28, hw * 0.36, z0 + 0.64, -1.1, M(0xd8a848), 8);
    cyl(0.12, 0.2, 0.28, hw * 0.36, z0 + 1.32, -1.1, M(0xff98b0, 0xff4870, 0.9), 12);
  } else if (tpl === 'vacant') {
    // AUTHENTIC DUTCH 'TE HUUR' KRAFT-PAPERED VACANT WINDOW (readable broker sign + vertical paper tape seams!)
    box(hw * 1.96, z1 - z0 - 0.04, 0.04, 0, z0 + (z1 - z0) / 2, -0.14, M(0xb89c74));
    for (const sx of [-hw * 0.35, hw * 0.35]) box(0.03, z1 - z0 - 0.04, 0.045, sx, z0 + (z1 - z0) / 2, -0.135, M(0x9c805c));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.56), new THREE.MeshBasicMaterial({ map: makeBoardTex('TE HUUR', [['WINKELRUIMTE  65m²', 'DIRECT'], ['MAKELAAR  020-555 0192', '']], '#f6f4ee', '#1c1c1e', '#e85818') }));
    sign.position.set(-hw * 0.18, z0 + 1.18, -0.09); g.add(sign);
  } else if (tpl === 'exchange' || tpl === 'moneyTransfer') {
    // CURRENCY EXCHANGE (GWK Travelex): readable LED exchange-rate board, tall glass security partition, teller monitors & stanchions!
    box(hw * 1.75, 0.04, 0.12, 0, z1 - 0.14, -0.82, M(0xf8fcff, 0xe8f4ff, 0.95));
    const navy = M(0x1b3c78), red = M(0xd6242c), chrome = M(0xbcc2c8);
    addBoard(hw * 1.24, 0.82, -hw * 0.16, z0 + 1.3, -1.66, 'EXCHANGE RATES', [['EUR → USD', '1.084'], ['EUR → GBP', '0.852'], ['EUR → CHF', '0.941'], ['EUR → JPY', '164.2']], '#141a24', '#f0f6fc', '#24c85c');
    box(hw * 1.64, 0.86, 0.56, 0, z0 + 0.43, -0.92, M(0xeaecef));
    box(hw * 1.66, 0.06, 0.6, 0, z0 + 0.88, -0.92, navy);
    box(hw * 1.64, 0.1, 0.58, 0, z0 + 0.16, -0.92, red);
    const secGlass = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.6, 0.86, 0.04), new THREE.MeshLambertMaterial({ color: 0xbce0f4, transparent: true, opacity: 0.42 }));
    secGlass.position.set(0, z0 + 1.34, -0.72); g.add(secGlass);
    for (const sx of [-hw * 0.78, 0, hw * 0.78]) box(0.06, 0.88, 0.06, sx, z0 + 1.34, -0.72, chrome);
    for (const mx of [-hw * 0.42, hw * 0.42]) box(0.32, 0.24, 0.04, mx, z0 + 1.04, -1.04, M(0x283444, 0x5898d8, 0.55));
    for (const px of [-hw * 0.48, hw * 0.48]) {
      cyl(0.11, 0.12, 0.03, px, z0 + 0.015, -0.36, chrome, 10);
      cyl(0.025, 0.025, 0.76, px, z0 + 0.39, -0.36, chrome, 8);
    }
    box(hw * 0.96, 0.03, 0.03, 0, z0 + 0.68, -0.36, navy);
  } else if ((tpl as string) === 'serviceApotheek') {
    // SERVICE APOTHEEK (distinct layout from Benu: blue waiting chairs + queue ticket kiosk on left, sleek blue/white desk on right!)
    addPendants([-hw * 0.5, hw * 0.5], 0xf4faff, 0xd8ecff, 0x16529c);
    const blue = M(0x16529c), white = M(0xf6f8fa), oak = M(0xb89668);
    const otc = [M(0x16529c), M(0x3a84c4), M(0xf0b828), M(0x4ca858), M(0xf2f4f6)];
    box(hw * 1.92, 0.16, 0.08, 0, z1 - 0.3, -1.62, blue);
    box(0.4, 0.13, 0.06, hw * 0.36, z0 + 1.48, -1.52, M(0x16529c, 0x2478d0, 0.88));
    box(0.13, 0.4, 0.06, hw * 0.36, z0 + 1.48, -1.52, M(0x16529c, 0x2478d0, 0.88));
    for (let r = 0; r < 4; r++) {
      const sy = z0 + 0.24 + r * 0.32;
      box(hw * 1.12, 0.035, 0.3, hw * 0.34, sy, -1.52, white);
      for (let i = 0, x = -hw * 0.14; x <= hw * 0.82; x += 0.18, i++) {
        if (r >= 2 && Math.abs(x - hw * 0.36) < 0.26) continue;
        box(0.13, 0.19, 0.15, x, sy + 0.11, -1.48, otc[(i + r * 2) % otc.length]);
      }
    }
    // Left: two sleek blue waiting chairs + standing queue-ticket kiosk!
    for (const cx of [-hw * 0.72, -hw * 0.34]) {
      box(0.36, 0.06, 0.36, cx, z0 + 0.42, -0.62, blue);
      box(0.36, 0.38, 0.06, cx, z0 + 0.62, -0.78, blue);
      for (const lx of [-0.14, 0.14]) box(0.03, 0.42, 0.32, cx + lx, z0 + 0.21, -0.62, M(0x3a3e44));
    }
    box(0.28, 1.18, 0.24, -hw * 0.78, z0 + 0.59, -1.36, blue);
    box(0.22, 0.28, 0.04, -hw * 0.78, z0 + 0.96, -1.23, M(0xe8f4ff, 0xa8d8ff, 0.7));
    // Right: sleek white & blue prescription consultation desk with monitor
    box(hw * 0.96, 0.82, 0.54, hw * 0.38, z0 + 0.41, -0.64, white);
    box(hw * 0.98, 0.06, 0.58, hw * 0.38, z0 + 0.84, -0.64, oak);
    box(0.32, 0.24, 0.04, hw * 0.38, z0 + 1.0, -0.64, M(0x222a32, 0x68b4e8, 0.5));
  } else if (tpl === 'apotheek' || tpl === 'benu' || tpl === 'famHealth' || tpl === 'famServices') {
    // PHARMACY / BENU / SERVICE APOTHEEK:
    addPendants([-hw * 0.5, hw * 0.5], 0xf6fff8, 0xdcf8e4, tpl === 'benu' ? 0x5cb832 : (tpl as string) === 'serviceApotheek' ? 0x16529c : 0x206840);
    const isApoth = tpl === 'apotheek' || tpl === 'benu' || (tpl as string) === 'serviceApotheek' || tpl === 'famHealth';
    const acc = M(tpl === 'benu' ? 0x5cb832 : (tpl as string) === 'serviceApotheek' ? 0x16529c : isApoth ? 0x248c52 : 0x245898), oak = M(0x9c7c56);
    const otc = [M(0x28985c), M(0x3a84c4), M(0xf0b828), M(0xe86448), M(0xf2f4f6), M(0x7858a8)];
    box(hw * 1.92, 0.18, 0.1, 0, z1 - 0.3, -1.62, acc);
    if (isApoth) {
      const crossMat = (tpl as string) === 'serviceApotheek' ? M(0x16529c, 0x2478d0, 0.88) : M(0x28b464, 0x20d868, 0.92);
      box(0.42, 0.14, 0.06, -hw * 0.06, z0 + 1.5, -1.52, crossMat);
      box(0.14, 0.42, 0.06, -hw * 0.06, z0 + 1.5, -1.52, crossMat);
    }
    for (let r = 0; r < 4; r++) {
      const sy = z0 + 0.24 + r * 0.32;
      box(hw * 1.88, 0.035, 0.3, 0, sy, -1.52, M(0xf2f4f2));
      for (let i = 0, x = -hw * 0.82; x <= hw * 0.82; x += 0.18, i++) {
        if (r >= 2 && Math.abs(x + hw * 0.06) < 0.28) continue; // keep green cross unobstructed!
        box(0.13, 0.19, 0.15, x, sy + 0.11, -1.48, otc[(i + r * 2) % otc.length]);
      }
    }
    // Consultation desk with oak front slats, dual monitors, OTC baskets & leafy plant
    box(hw * 1.52, 0.8, 0.54, -hw * 0.1, z0 + 0.4, -0.62, oak);
    box(hw * 1.56, 0.06, 0.58, -hw * 0.1, z0 + 0.82, -0.62, M(0xf6f8f6));
    for (const mx of [-hw * 0.44, hw * 0.18]) {
      box(0.3, 0.24, 0.04, mx, z0 + 0.98, -0.62, M(0x222a32, 0x68b4e8, 0.5));
      box(0.14, 0.14, 0.12, mx + 0.22, z0 + 0.92, -0.52, otc[mx < 0 ? 0 : 2]);
    }
    addPlant(hw * 0.72, z0, -0.58, 0.95);
  } else if (tpl === 'chocolatier') {
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xffd898, 0xffb84c, 0x2a1812);
    const cocoa = M(0x3a2016, 0, 0, 0.48, 0.06), gold = M(0xe6c058, 0, 0, 0.24, 0.85), marble = M(0xf4eee4, 0, 0, 0.28, 0.06);
    const boxes = [M(0x7c2428), M(0xc89a38), M(0x4c2a1a), M(0x284a38), M(0xf2e4cc)];
    addBoard(hw * 1.1, 0.36, 0, z1 - 0.36, -1.68, 'BONBONS • CHOCOLADE', [['PRALINES • TRUFFELS', 'AMBACHTELIJK']], '#2a1812', '#f4e4c4', '#e2b848');
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.34 + r * 0.36;
      box(hw * 1.84, 0.04, 0.3, 0, sy, -1.52, cocoa);
      box(hw * 1.8, 0.015, 0.02, 0, sy - 0.02, -1.4, M(0xffe098, 0xffbe54, 0.85));
      for (let i = 0, x = -hw * 0.78; x <= hw * 0.78; x += 0.28, i++) {
        box(0.2, 0.1, 0.18, x, sy + 0.07, -1.5, boxes[(i + r) % boxes.length]);
        box(0.21, 0.025, 0.19, x, sy + 0.07, -1.5, gold);
        box(0.04, 0.11, 0.19, x, sy + 0.07, -1.5, gold);
      }
    }
    box(hw * 1.48, 0.62, 0.56, -hw * 0.12, z0 + 0.31, -0.62, cocoa);
    box(hw * 1.52, 0.05, 0.6, -hw * 0.12, z0 + 0.64, -0.62, marble);
    const vit = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.38, 0.36, 0.48), new THREE.MeshStandardMaterial({ color: 0xdcf0fa, transparent: true, opacity: 0.24, roughness: 0.1, metalness: 0.18 }));
    vit.position.set(-hw * 0.12, z0 + 0.84, -0.62); g.add(vit);
    for (const bx of [-hw * 0.81, hw * 0.57]) box(0.025, 0.36, 0.025, bx, z0 + 0.84, -0.38, gold);
    for (let i = 0, x = -hw * 0.68; x <= hw * 0.44; x += 0.18, i++) {
      cyl(0.06, 0.06, 0.02, x, z0 + 0.68, -0.6, gold, 10);
      sph(0.048, x, z0 + 0.73, -0.6, boxes[i % 3]).scale.set(1.1, 0.7, 1.0);
    }
  } else if (tpl === 'deli') {
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xffe29c, 0xffbe54, 0x2c3c28);
    const oak = M(0x7c5432, 0, 0, 0.52, 0.05), olive = M(0x3e523a, 0, 0, 0.56, 0.04), marble = M(0xf2ece0, 0, 0, 0.3, 0.05), brass = M(0xd8a840, 0, 0, 0.24, 0.85);
    const jars = [M(0xc84828, 0, 0, 0.22, 0.12), M(0x527a34, 0, 0, 0.22, 0.12), M(0xe2a828, 0, 0, 0.22, 0.12), M(0x8c2824, 0, 0, 0.22, 0.12), M(0xd8b868, 0, 0, 0.22, 0.12)];
    addBoard(hw * 1.08, 0.38, 0, z1 - 0.36, -1.68, 'DELICATESSEN', [['OLIJVEN • TAPAS • KAAS', 'VERS']], '#243422', '#f4ece0', '#c89438');
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.34 + r * 0.36;
      box(hw * 1.84, 0.04, 0.3, 0, sy, -1.52, oak);
      for (let i = 0, x = -hw * 0.78; x <= hw * 0.78; x += 0.24, i++) {
        cyl(0.065, 0.065, 0.18, x, sy + 0.11, -1.5, jars[(i + r) % jars.length], 10);
        cyl(0.068, 0.068, 0.07, x, sy + 0.11, -1.5, M(0xf4ece0), 10);
        cyl(0.068, 0.068, 0.025, x, sy + 0.21, -1.5, brass, 10);
      }
    }
    box(hw * 1.48, 0.64, 0.58, -hw * 0.12, z0 + 0.32, -0.62, olive);
    box(hw * 1.52, 0.05, 0.62, -hw * 0.12, z0 + 0.66, -0.62, marble);
    const dVit = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.38, 0.34, 0.48), new THREE.MeshStandardMaterial({ color: 0xdcf0fa, transparent: true, opacity: 0.24, roughness: 0.1, metalness: 0.16 }));
    dVit.position.set(-hw * 0.12, z0 + 0.85, -0.62); g.add(dVit);
    for (let i = 0, x = -hw * 0.66; x <= hw * 0.22; x += 0.28, i++) cyl(0.11, 0.11, 0.07, x, z0 + 0.72, -0.6, jars[i % jars.length], 12);
    box(0.38, 0.03, 0.26, hw * 0.4, z0 + 0.7, -0.6, oak);
    new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 3), M(0xf8de68)).position.set(hw * 0.4, z0 + 0.75, -0.6);
    box(hw * 1.1, 0.025, 0.025, -hw * 0.12, z1 - 0.34, -0.62, brass);
    for (let si = 0; si < 4; si++) {
      cyl(0.035, 0.03, 0.28, -hw * 0.52 + si * 0.26, z1 - 0.52, -0.62, si % 2 === 0 ? M(0x8c2824) : M(0x6e3222), 10);
    }
  } else if (tpl === 'recordShop') {
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xffd280, 0xffaa44, 0x221a1e);
    const wal = M(0x4a2e1c, 0, 0, 0.56, 0.04), steel = M(0xb8c0c8, 0, 0, 0.24, 0.85);
    const sleeves = [0, 1, 2, 3].map((si) => new THREE.MeshStandardMaterial({ map: makeAlbumCoverTex(si), roughness: 0.55, metalness: 0.05 }));
    addBoard(hw * 1.0, 0.32, 0, z1 - 0.34, -1.68, 'VINYL • PLATEN', [['LP • SINGLE • CD', '2E HANDS']], '#1c181a', '#f6efe0', '#e86828');
    for (let r = 0; r < 2; r++) {
      for (let i = 0, x = -hw * 0.76; x <= hw * 0.76; x += 0.38, i++) {
        box(0.3, 0.3, 0.03, x, z0 + 0.92 + r * 0.38, -1.62, sleeves[(i + r * 3) % sleeves.length]);
        cyl(0.1, 0.1, 0.015, x + 0.06, z0 + 0.92 + r * 0.38, -1.6, M(0x161618, 0, 0, 0.24, 0.2), 12).rotation.x = Math.PI / 2;
      }
    }
    box(hw * 1.56, 0.72, 0.56, -hw * 0.08, z0 + 0.36, -0.72, wal);
    for (let i = 0, x = -hw * 0.72; x <= hw * 0.42; x += 0.24, i++) {
      const lp = box(0.2, 0.26, 0.04, x, z0 + 0.82, -0.72, sleeves[i % sleeves.length]);
      lp.rotation.x = -0.25;
    }
    box(0.38, 0.06, 0.32, hw * 0.6, z0 + 0.76, -0.68, steel);
    cyl(0.11, 0.11, 0.02, hw * 0.6, z0 + 0.8, -0.68, M(0x161618), 14);
    box(0.02, 0.02, 0.16, hw * 0.72, z0 + 0.81, -0.68, steel).rotation.y = 0.35;
    box(0.04, 0.02, 0.02, hw * 0.46, z0 + 0.78, -0.54, M(0x38d868, 0x38d868, 0.95));
  } else if (tpl === 'toyShop') {
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xfff4d0, 0xffe098, 0x1652a8);
    const birch = M(0xd8bc90), cols = [M(0xd83228), M(0x1c68c0), M(0xf4c418), M(0x3a9644), M(0xe86c28)];
    const toyBoxes = [0, 1, 2, 3].map((ti) => new THREE.MeshStandardMaterial({ map: makeToyBoxTex(ti), roughness: 0.48, metalness: 0.04 }));
    addBoard(hw * 1.08, 0.34, 0, z1 - 0.34, -1.68, 'SPEELGOED • GAMES', [['HOUT • PUZZELS • LEGO', '']], '#c8382c', '#fff8ec', '#f4c418');
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.34 + r * 0.38;
      box(hw * 1.84, 0.04, 0.32, 0, sy, -1.52, birch);
      for (let i = 0, x = -hw * 0.76; x <= hw * 0.76; x += 0.32, i++) {
        box(0.22, 0.22, 0.18, x, sy + 0.13, -1.5, toyBoxes[(i + r) % toyBoxes.length]);
      }
    }
    box(hw * 1.18, 0.52, 0.58, -hw * 0.2, z0 + 0.26, -0.62, birch);
    for (let i = 0; i < 3; i++) box(0.16, 0.16, 0.16, -hw * 0.64 + i * 0.18, z0 + 0.6, -0.6, cols[i]);
    box(0.16, 0.16, 0.16, -hw * 0.55, z0 + 0.76, -0.6, cols[3]);
    // Wooden locomotive & plush bear prominently on counter!
    box(0.34, 0.14, 0.16, -hw * 0.06, z0 + 0.59, -0.6, cols[0]);
    cyl(0.065, 0.065, 0.18, hw * 0.02, z0 + 0.7, -0.6, cols[1], 10).rotation.z = Math.PI / 2;
    sph(0.1, hw * 0.26, z0 + 0.62, -0.6, M(0xa86834));
    sph(0.075, hw * 0.26, z0 + 0.76, -0.6, M(0xa86834));
    sph(0.14, hw * 0.52, z0 + 0.14, -0.58, cols[2]);
    sph(0.1, hw * 0.52, z0 + 0.32, -0.58, cols[4]);
  } else if (tpl === 'petShop') {
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xf0faff, 0xd4f0ff, 0x264844);
    const oak = M(0x8a643c), sacks = [0, 1, 2, 3].map((pi) => new THREE.MeshStandardMaterial({ map: makeProductPackTex(pi), roughness: 0.52, metalness: 0.04 }));
    addBoard(hw * 1.14, 0.34, 0, z1 - 0.34, -1.68, 'DIERENSPECIAALZAAK', [['VOER • AQUARIA • TOYS', '']], '#264844', '#f4f0e8', '#48b8a0');
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.34 + r * 0.38;
      box(hw * 1.84, 0.04, 0.32, 0, sy, -1.52, oak);
      for (let i = 0, x = -hw * 0.76; x <= hw * 0.76; x += 0.3, i++) box(0.2, 0.24, 0.16, x, sy + 0.14, -1.5, sacks[(i + r) % sacks.length]);
    }
    // Multi-tier plush cat tower on left floor + transparent glass aquarium with bright fish!
    box(0.42, 0.04, 0.42, -hw * 0.74, z0 + 0.02, -0.68, M(0xc8b288));
    cyl(0.045, 0.045, 0.48, -hw * 0.74, z0 + 0.26, -0.68, M(0xd8c088), 10);
    box(0.36, 0.05, 0.36, -hw * 0.74, z0 + 0.52, -0.68, M(0x8a643c));
    cyl(0.04, 0.04, 0.4, -hw * 0.7, z0 + 0.74, -0.68, M(0xd8c088), 10);
    box(0.32, 0.24, 0.28, -hw * 0.7, z0 + 1.06, -0.68, M(0xc8b288));
    box(hw * 0.96, 0.62, 0.52, -hw * 0.02, z0 + 0.31, -0.62, oak);
    box(hw * 0.88, 0.04, 0.44, -hw * 0.02, z0 + 0.64, -0.62, M(0x222628));
    box(hw * 0.82, 0.04, 0.38, -hw * 0.02, z0 + 0.67, -0.62, M(0xe2cc94));
    for (const fx of [-hw * 0.26, -hw * 0.02, hw * 0.22]) {
      box(0.04, 0.22, 0.04, fx - 0.06, z0 + 0.78, -0.64, M(0x2ea848));
      sph(0.042, fx, z0 + 0.88, -0.56, M(0xff6818, 0xff5010, 0.45)).scale.set(1.5, 0.8, 0.6);
    }
    const aqGlass = new THREE.Mesh(new THREE.BoxGeometry(hw * 0.86, 0.4, 0.4), new THREE.MeshStandardMaterial({ color: 0x58d0f8, emissive: 0x186888, emissiveIntensity: 0.28, transparent: true, opacity: 0.32, roughness: 0.08, metalness: 0.15 }));
    aqGlass.position.set(-hw * 0.02, z0 + 0.86, -0.62); g.add(aqGlass);
    for (let s = 0; s < 3; s++) cyl(0.11, 0.13, 0.34, hw * 0.52 + s * 0.16, z0 + 0.17, -0.6, sacks[s], 10);
  } else if (tpl === 'hardware') {
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xf4f8ff, 0xd8ecff, 0x222428);
    const peg = M(0x34383e), steel = M(0xc8ced4, 0, 0, 0.22, 0.88), cans = [M(0xd83428), M(0x1c64b0), M(0xf4c418), M(0x3a8848)];
    addBoard(hw * 1.1, 0.34, 0, z1 - 0.34, -1.68, 'IJZERWAREN • VERF', [['GEREEDSCHAP • SLOTEN', '']], '#222428', '#f4c818', '#d83428');
    box(hw * 1.84, 1.32, 0.06, 0, z0 + 0.96, -1.64, peg);
    for (let r = 0; r < 2; r++) {
      for (let i = 0, x = -hw * 0.76; x <= hw * 0.76; x += 0.24, i++) box(0.05, 0.34, 0.04, x, z0 + 0.72 + r * 0.46, -1.58, i % 3 === 0 ? M(0xd83428) : steel);
    }
    box(hw * 1.24, 0.52, 0.5, -hw * 0.18, z0 + 0.26, -0.62, M(0x52565c));
    for (let i = 0, x = -hw * 0.66; x <= hw * 0.3; x += 0.26, i++) cyl(0.09, 0.09, 0.22, x, z0 + 0.63, -0.6, cans[i % cans.length], 10);
  } else if (tpl === 'stationery') {
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xffecc4, 0xffd088, 0x223048);
    const oak = M(0x8a643c), cols = [M(0x223868), M(0xb82e28), M(0x3a7a4a), M(0xe2b244), M(0xd87088)];
    const cardMats = [0, 1, 2, 3].map((ci) => new THREE.MeshStandardMaterial({ map: makeToyBoxTex(ci), roughness: 0.55, metalness: 0.04 }));
    addBoard(hw * 1.1, 0.34, 0, z1 - 0.34, -1.68, 'PAPIER • KAARTEN', [['PENNEN • BOEKEN • CADEAU', '']], '#223048', '#f4ece0', '#e2b244');
    for (let r = 0; r < 4; r++) {
      const sy = z0 + 0.28 + r * 0.32;
      box(hw * 1.84, 0.035, 0.26, 0, sy, -1.54, oak);
      for (let i = 0, x = -hw * 0.78; x <= hw * 0.78; x += 0.24, i++) {
        const card = box(0.16, 0.22, 0.03, x, sy + 0.12, -1.5, cardMats[(i + r) % cardMats.length]);
        card.rotation.x = -0.18;
      }
    }
    box(hw * 1.24, 0.68, 0.52, -hw * 0.16, z0 + 0.34, -0.62, oak);
    for (let s = 0; s < 3; s++) box(0.24, 0.045, 0.3, -hw * 0.52, z0 + 0.7 + s * 0.05, -0.62, cols[s]);
    cyl(0.05, 0.045, 0.14, -hw * 0.1, z0 + 0.75, -0.62, M(0xc8a248, 0, 0, 0.22, 0.85), 10);
    cyl(0.08, 0.12, 0.14, hw * 0.24, z0 + 0.84, -0.62, M(0x3a7a4a, 0x48a858, 0.35), 10);
    cyl(0.18, 0.16, 0.34, hw * 0.56, z0 + 0.17, -0.62, M(0x3a3e44, 0, 0, 0.3, 0.7), 10);
    for (let i = 0; i < 5; i++) cyl(0.035, 0.035, 0.72, hw * 0.56 + (i - 2) * 0.055, z0 + 0.42, -0.62, cols[i], 8);
  } else if (tpl === 'tailor') {
    addPendants([-hw * 0.48, hw * 0.48], 0xffe4a8, 0xffc060, 0x202834);
    const wal = M(0x5c3c28, 0, 0, 0.5, 0.05), fabrics = [M(0x283e5c), M(0x6e2a2e), M(0x4a5e4e), M(0x9a8268), M(0x3a3c44)];
    addBoard(hw * 1.12, 0.34, 0, z1 - 0.34, -1.68, 'MAATWERK • REPARATIE', [['KOSTUUMS • VERSTELLEN', '']], '#202834', '#f4ece0', '#c8a248');
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.34 + r * 0.36;
      box(hw * 1.76, 0.04, 0.3, 0, sy, -1.52, wal);
      for (let i = 0, x = -hw * 0.72; x <= hw * 0.72; x += 0.34, i++) cyl(0.075, 0.075, 0.28, x, sy + 0.09, -1.5, fabrics[(i + r) % fabrics.length], 10).rotation.z = Math.PI / 2;
    }
    box(hw * 0.94, 0.68, 0.52, -hw * 0.34, z0 + 0.34, -0.64, wal);
    box(0.28, 0.2, 0.14, -hw * 0.44, z0 + 0.78, -0.64, M(0xe8e2d4, 0, 0, 0.35, 0.2));
    cyl(0.07, 0.07, 0.03, -hw * 0.28, z0 + 0.82, -0.62, M(0xd8dde2, 0, 0, 0.2, 0.9), 10).rotation.x = Math.PI / 2;
    box(0.26, 0.04, 0.22, -hw * 0.06, z0 + 0.7, -0.6, M(0xc83828));
    const mir = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 1.38), new THREE.MeshStandardMaterial({ map: makeMirrorTex(), roughness: 0.12, metalness: 0.85 }));
    mir.position.set(-hw * 0.78, z0 + 0.72, -1.04); mir.rotation.y = 0.35; g.add(mir);
    box(0.5, 1.42, 0.03, -hw * 0.79, z0 + 0.72, -1.06, M(0xc8a248, 0, 0, 0.22, 0.85)).rotation.y = 0.35;
    // Suited dress form prominently centered-right in clear window view!
    cyl(0.025, 0.025, 0.78, hw * 0.22, z0 + 0.39, -0.64, M(0xc8a248, 0, 0, 0.22, 0.85), 8);
    cyl(0.14, 0.18, 0.68, hw * 0.22, z0 + 1.04, -0.64, fabrics[0], 10);
    box(0.1, 0.34, 0.04, hw * 0.22, z0 + 1.18, -0.47, M(0xf6f4ee));
    box(0.04, 0.28, 0.05, hw * 0.22, z0 + 1.16, -0.46, M(0x8c2424));
    cyl(0.02, 0.02, 1.32, hw * 0.56, z0 + 0.66, -0.82, M(0xc8a248, 0, 0, 0.22, 0.85), 8);
    cyl(0.11, 0.17, 0.22, hw * 0.56, z0 + 1.32, -0.82, M(0xfff0c8, 0xffd280, 0.88), 10);
  } else if (tpl === 'fitness') {
    box(hw * 1.75, 0.04, 0.12, 0, z1 - 0.14, -0.82, M(0xf8fcff, 0xe8f4ff, 0.95));
    const mir = new THREE.Mesh(new THREE.PlaneGeometry(hw * 1.82, 1.38), new THREE.MeshStandardMaterial({ map: makeMirrorTex(), roughness: 0.1, metalness: 0.85 }));
    mir.position.set(0, z0 + 0.86, -1.66); g.add(mir);
    const steel = M(0x32363e, 0, 0, 0.3, 0.8), chrome = M(0xd0d4da, 0, 0, 0.18, 0.9);
    box(hw * 1.4, 0.62, 0.34, -hw * 0.16, z0 + 0.31, -1.32, steel);
    for (let i = 0, x = -hw * 0.74; x <= hw * 0.42; x += 0.24, i++) cyl(0.075, 0.075, 0.22, x, z0 + 0.66, -1.32, chrome, 10).rotation.x = Math.PI / 2;
    // Weight bench + kettlebells in foreground left + punching bag on ceiling chain!
    box(0.92, 0.1, 0.34, -hw * 0.46, z0 + 0.42, -0.66, M(0x9c282c));
    for (const bx of [-hw * 0.72, -hw * 0.2]) box(0.06, 0.42, 0.28, bx, z0 + 0.21, -0.66, steel);
    for (const [ki, kx] of [-hw * 0.04, hw * 0.12].entries()) sph(0.085, kx, z0 + 0.09, -0.58, ki === 0 ? M(0x2868c0) : M(0xe2a828));
    cyl(0.16, 0.16, 0.92, hw * 0.36, z0 + 0.98, -0.68, M(0xc82828), 12);
    cyl(0.015, 0.015, 0.48, hw * 0.36, z0 + 1.68, -0.68, chrome, 8);
  } else if (tpl === 'hotel') {
    addPendants([-hw * 0.48, hw * 0.48], 0xffd888, 0xffb24c, 0xc8a248);
    const wal = M(0x6e4428, 0, 0, 0.46, 0.06), brass = M(0xe2b248, 0, 0, 0.2, 0.88), leather = M(0x8c4428);
    addBoard(hw * 1.0, 0.32, 0, z1 - 0.34, -1.68, 'RECEPTIE • LOBBY', [['WELCOME • CHECK-IN 24H', '']], '#22201e', '#f4ece0', '#e2b248');
    box(hw * 1.36, 1.04, 0.18, 0, z0 + 0.84, -1.6, wal);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) {
      box(0.16, 0.2, 0.04, -hw * 0.5 + c * hw * 0.2, z0 + 0.56 + r * 0.28, -1.5, M(0x28221e));
      cyl(0.015, 0.015, 0.07, -hw * 0.5 + c * hw * 0.2, z0 + 0.52 + r * 0.28, -1.47, brass, 6);
    }
    box(hw * 1.08, 0.82, 0.5, -hw * 0.34, z0 + 0.41, -0.68, wal);
    cyl(0.05, 0.06, 0.05, -hw * 0.16, z0 + 0.85, -0.64, brass, 10);
    box(0.24, 0.04, 0.18, -hw * 0.52, z0 + 0.84, -0.64, M(0x8c2428));
    cyl(0.08, 0.12, 0.12, -hw * 0.68, z0 + 1.02, -0.68, M(0x3a8448, 0x48b858, 0.45), 10);
    // Leather armchair + brass luggage cart with suitcase clear of door mullion!
    box(0.52, 0.38, 0.5, hw * 0.28, z0 + 0.19, -0.64, leather);
    box(0.52, 0.44, 0.14, hw * 0.28, z0 + 0.58, -0.84, leather);
    box(0.36, 0.06, 0.32, hw * 0.62, z0 + 0.08, -0.64, brass);
    box(0.28, 0.34, 0.16, hw * 0.62, z0 + 0.28, -0.64, M(0x4a3222));
  } else if (tpl === 'cocktailBar') {
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xff9850, 0xff6828, 0x181822);
    cyl(0.02, 0.02, hw * 1.3, 0, z1 - 0.18, -1.66, M(0xff4898, 0xff2880, 0.95), 8).rotation.z = Math.PI / 2;
    const bar = M(0x201c28, 0, 0, 0.4, 0.1), marble = M(0xeae6e0, 0, 0, 0.24, 0.08), brass = M(0xe2b248, 0, 0, 0.2, 0.88);
    const cols = [M(0x289888, 0, 0, 0.18, 0.2), M(0xd84868, 0, 0, 0.18, 0.2), M(0xe8a828, 0, 0, 0.18, 0.2), M(0x3868c8, 0, 0, 0.18, 0.2)];
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.52 + r * 0.34;
      box(hw * 1.72, 0.04, 0.28, 0, sy, -1.56, bar);
      box(hw * 1.68, 0.015, 0.02, 0, sy + 0.02, -1.64, M(0xffb868, 0xff8838, 0.9));
      for (let i = 0, x = -hw * 0.72; x <= hw * 0.72; x += 0.22, i++) {
        const bc = cols[(i + r) % cols.length];
        cyl(0.036, 0.036, 0.18, x, sy + 0.11, -1.54, bc, 8);
        cyl(0.038, 0.038, 0.06, x, sy + 0.12, -1.54, M(0xf4ece0), 8);
        cyl(0.014, 0.018, 0.08, x, sy + 0.23, -1.54, bc, 8);
      }
    }
    box(hw * 1.54, 0.86, 0.48, -hw * 0.08, z0 + 0.43, -0.78, bar);
    box(hw * 1.58, 0.05, 0.54, -hw * 0.08, z0 + 0.88, -0.78, marble);
    for (const sx of [-hw * 0.52, -hw * 0.08, hw * 0.36]) {
      cyl(0.14, 0.14, 0.05, sx, z0 + 0.64, -0.46, M(0x7c2448), 10);
      cyl(0.02, 0.02, 0.62, sx, z0 + 0.31, -0.46, brass, 8);
      cyl(0.04, 0.008, 0.06, sx, z0 + 0.96, -0.76, M(0xdcf0fa, 0, 0, 0.1, 0.2), 10);
    }
    cyl(0.035, 0.045, 0.18, hw * 0.14, z0 + 0.99, -0.76, brass, 10);
  } else if (tpl === 'dentalClinic') {
    box(hw * 1.75, 0.04, 0.12, 0, z1 - 0.14, -0.82, M(0xf8fcff, 0xe8f4ff, 0.55));
    const white = M(0xf4f8f8), teal = M(0x2a7882), chrome = M(0xc8ced4, 0, 0, 0.18, 0.9);
    box(hw * 0.78, 0.82, 0.48, -hw * 0.52, z0 + 0.41, -0.78, white);
    box(0.3, 0.22, 0.04, -hw * 0.52, z0 + 0.94, -0.78, M(0x1e2836, 0x60c8e8, 0.5));
    // Reclined contoured dental chair centered cleanly in main window + articulated surgical lamp!
    box(0.46, 0.16, 0.92, -hw * 0.02, z0 + 0.36, -0.96, teal);
    const back = box(0.44, 0.56, 0.14, -hw * 0.02, z0 + 0.58, -1.36, teal); back.rotation.x = -0.55;
    box(0.24, 0.14, 0.1, -hw * 0.02, z0 + 0.84, -1.52, teal);
    cyl(0.14, 0.18, 0.28, -hw * 0.02, z0 + 0.14, -0.96, chrome, 10);
    cyl(0.025, 0.025, 0.88, hw * 0.24, z0 + 0.78, -1.04, chrome, 8);
    box(0.24, 0.07, 0.16, hw * 0.02, z0 + 1.24, -0.96, M(0xf8fcff, 0xd8f4ff, 0.55));
    addPlant(hw * 0.48, z0, -1.42, 0.95);
  } else if (tpl === 'veterinary') {
    box(hw * 1.75, 0.04, 0.12, 0, z1 - 0.14, -0.82, M(0xf8fcff, 0xe8f4ff, 0.95));
    const sage = M(0x2c5a48), white = M(0xf4f6f4), steel = M(0xc8ced4, 0, 0, 0.2, 0.9);
    addBoard(hw * 0.82, 0.34, hw * 0.36, z0 + 1.44, -1.66, 'DIERENARTS', [['CONSULT • VACCINATIE', '']], '#2c4e42', '#f4f6f4', '#48b878');
    box(0.4, 0.13, 0.06, -hw * 0.48, z0 + 1.42, -1.62, M(0x20a858, 0x38d878, 0.88));
    box(0.13, 0.4, 0.06, -hw * 0.48, z0 + 1.42, -1.62, M(0x20a858, 0x38d878, 0.88));
    box(hw * 0.84, 0.82, 0.48, -hw * 0.46, z0 + 0.41, -0.72, sage);
    box(hw * 0.88, 0.05, 0.52, -hw * 0.46, z0 + 0.84, -0.72, white);
    box(0.92, 0.06, 0.54, hw * 0.38, z0 + 0.78, -0.98, steel);
    for (const lx of [-0.38, 0.38]) cyl(0.025, 0.025, 0.76, hw * 0.38 + lx, z0 + 0.38, -0.98, steel, 8);
    addPlant(hw * 0.78, z0, -1.42, 0.9);
  } else if (tpl === 'frites') {
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xffe498, 0xffc048, 0xc82428);
    const steel = M(0xc8ced4, 0, 0, 0.2, 0.9), red = M(0xd62428), yel = M(0xf4c418), fries = M(0xf0b828);
    addBoard(hw * 1.15, 0.42, 0, z1 - 0.38, -1.68, 'VERSE VLAAMSE FRITES', [['PATAT • MAYO • JOPPIE', '€3.80'], ['KROKET • FRIKANDEL', '€2.80']], '#f4c418', '#c82428', '#1c1c1e');
    box(hw * 1.68, 0.82, 0.44, 0, z0 + 0.41, -1.38, steel);
    for (const fx of [-hw * 0.48, 0, hw * 0.48]) {
      box(0.38, 0.22, 0.34, fx, z0 + 0.92, -1.36, steel);
      box(0.28, 0.08, 0.24, fx, z0 + 1.05, -1.36, fries);
      cyl(0.08, 0.14, 0.1, fx, z0 + 1.46, -1.36, M(0xffb838, 0xff9820, 0.65), 10);
    }
    box(hw * 1.46, 0.72, 0.52, -hw * 0.1, z0 + 0.36, -0.62, red);
    box(hw * 1.5, 0.05, 0.56, -hw * 0.1, z0 + 0.74, -0.62, steel);
    for (const cx of [-hw * 0.46, -hw * 0.22]) {
      cyl(0.08, 0.02, 0.24, cx, z0 + 0.88, -0.6, M(0xf6f2e8), 10);
      cyl(0.068, 0.045, 0.06, cx, z0 + 0.88, -0.6, red, 10);
      sph(0.065, cx, z0 + 1.0, -0.6, fries);
    }
    for (const [si, sx] of [hw * 0.12, hw * 0.32].entries()) {
      cyl(0.05, 0.05, 0.22, sx, z0 + 0.87, -0.6, si === 0 ? yel : red, 10);
      cyl(0.015, 0.015, 0.06, sx, z0 + 1.01, -0.6, steel, 8);
    }
  } else if (tpl === 'waffle') {
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xffe4b4, 0xffbe68, 0xe85888);
    const cream = M(0xf6efe4, 0, 0, 0.46, 0.05), pink = M(0xe85888), caramel = M(0xb86824, 0, 0, 0.35, 0.08), steel = M(0xc8ced4, 0, 0, 0.2, 0.9), gold = M(0xe2b248, 0, 0, 0.22, 0.85);
    const tins = [0, 1, 2, 3].map((pi) => new THREE.MeshStandardMaterial({ map: makeProductPackTex(pi), roughness: 0.4, metalness: 0.25 }));
    addBoard(hw * 1.15, 0.4, 0, z1 - 0.36, -1.68, 'VERSE STROOPWAFELS', [['KARAMEL • CHOCOLA', '€3.50'], ['BLIK 8 STUKS', '€9.50']], '#e85888', '#ffffff', '#f4c848');
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.34 + r * 0.38;
      box(hw * 1.84, 0.04, 0.3, 0, sy, -1.52, cream);
      for (let i = 0, x = -hw * 0.76; x <= hw * 0.76; x += 0.28, i++) {
        cyl(0.09, 0.09, 0.22, x, sy + 0.13, -1.5, tins[(i + r) % tins.length], 12);
        cyl(0.093, 0.093, 0.03, x, sy + 0.24, -1.5, gold, 12);
      }
    }
    box(hw * 1.48, 0.66, 0.54, -hw * 0.1, z0 + 0.33, -0.62, pink);
    box(hw * 1.52, 0.05, 0.58, -hw * 0.1, z0 + 0.68, -0.62, cream);
    // Open hinged stainless waffle irons showing golden caramel waffle inside!
    for (const ix of [-hw * 0.52, -hw * 0.16]) {
      cyl(0.14, 0.15, 0.07, ix, z0 + 0.74, -0.62, steel, 12);
      cyl(0.12, 0.12, 0.03, ix, z0 + 0.78, -0.62, caramel, 12);
      const lid = cyl(0.14, 0.14, 0.04, ix, z0 + 0.88, -0.74, steel, 12); lid.rotation.x = 0.85;
    }
    for (let s = 0; s < 5; s++) cyl(0.11, 0.11, 0.03, hw * 0.26, z0 + 0.72 + s * 0.034, -0.6, caramel, 12);
    const cloche = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.24, 14), new THREE.MeshStandardMaterial({ color: 0xdcf0fa, transparent: true, opacity: 0.28, roughness: 0.1, metalness: 0.15 }));
    cloche.position.set(hw * 0.26, z0 + 0.82, -0.6); g.add(cloche);
  } else {
    // Supermarkets / drugstores (AH, Ekoplaza, Lidl, Vomar, Jumbo, Dirk, SPAR, Kruidvat, Etos, Chemist):
    // Full-width refrigerated back wall + bright ceiling LED strips + stocked aisles + front fresh-produce crates!
    const shelfMat = M(0xebe7df, 0, 0, 0.48, 0.1), frameDark = M(0x2c3036, 0, 0, 0.32, 0.6), coolerBack = M(0xd8e8f2, 0xc4ddf0, 0.25, 0.24, 0.2);
    const ledStrip = M(0xf8fcff, 0xe8f4ff, 0.95);
    const id = (active?.id || tpl || '').toLowerCase();
    const accentHex = tpl === 'ah' ? 0x00ade6 : tpl === 'jumbo' ? 0xf5b800 : (tpl === 'dirk' || tpl === 'kruidvat' || id.includes('vomar')) ? 0xc8262d : (id.includes('lidl') || id.includes('aldi')) ? 0x1652a0 : 0x3b7a57;
    const accent = M(accentHex), priceStrip = M(0xf4c830);
    const packs = [0, 1, 2, 3, 4, 5].map((pi) => new THREE.MeshStandardMaterial({ map: makeProductPackTex(pi), roughness: 0.46, metalness: 0.06 }));
    const produce = [M(0xc82e24), M(0x469436), M(0xf08c1e), M(0xf2cf24), M(0x78b038), M(0xb83858)];

    for (const lz of [-0.65, -1.25]) box(hw * 1.75, 0.04, 0.12, 0, z1 - 0.14, lz, ledStrip);
    box(hw * 1.98, 0.22, 0.14, 0, z1 - 0.34, -1.56, accent);

    box(hw * 1.96, z1 - z0 - 0.44, 0.34, 0, z0 + (z1 - z0 - 0.44) / 2, -1.62, coolerBack);
    for (let x = -hw * 0.96; x <= hw * 0.96; x += hw * 0.48) box(0.05, z1 - z0 - 0.42, 0.38, x, z0 + (z1 - z0 - 0.42) / 2, -1.58, frameDark);
    for (let r = 0; r < 4; r++) {
      const sy = z0 + 0.22 + r * 0.36;
      box(hw * 1.94, 0.035, 0.34, 0, sy, -1.52, shelfMat);
      box(hw * 1.94, 0.025, 0.02, 0, sy - 0.01, -1.35, priceStrip);
      for (let i = 0, x = -hw * 0.88; x <= hw * 0.88; x += 0.19, i++) {
        const h = 0.18 + ((i * 3 + r) % 3) * 0.04;
        const mat = packs[(i * 5 + r * 3) % packs.length];
        if ((i + r) % 3 === 0) cyl(0.055, 0.055, h, x, sy + 0.02 + h / 2, -1.46, mat, 10);
        else box(0.14, h, 0.18, x, sy + 0.02 + h / 2, -1.46, mat);
      }
    }

    for (const side of [-1, 1]) {
      const gx = side * (hw * 0.84);
      box(0.32, 1.48, 1.15, gx, z0 + 0.74, -0.95, shelfMat);
      for (let r = 0; r < 3; r++) {
        const sy = z0 + 0.34 + r * 0.38;
        for (let i = 0, gz = -0.48; gz >= -1.42; gz -= 0.22, i++) {
          box(0.24, 0.22, 0.17, gx - side * 0.08, sy, gz, packs[(i + r * 2 + (side > 0 ? 3 : 0)) % packs.length]);
        }
      }
    }

    // Chain-specific front-window differentiation across ALL 7 supermarkets (breaks the clone!):
    const crateMat = tpl === 'jumbo' ? M(0x222224) : tpl === 'dirk' || tpl === 'vomar' ? M(0xc82428) : M(0x3a5e34);
    const tableMat = tpl === 'jumbo' ? M(0xf4c818) : tpl === 'aldi' ? M(0x003c7e) : M(0x5a4632);
    if (tpl === 'aldi' || tpl === 'dirk') {
      // Discount supermarket open cardboard pallet cartons right in the front window!
      for (const [pi, px] of [-hw * 0.64, -hw * 0.22, hw * 0.2].entries()) {
        box(0.46, 0.48, 0.46, px, z0 + 0.24, -0.58, M(0xb88e58));
        box(0.48, 0.1, 0.48, px, z0 + 0.1, -0.58, accent);
        for (let k = -1; k <= 1; k += 2) box(0.16, 0.16, 0.16, px + k * 0.1, z0 + 0.54, -0.58, packs[(pi * 2 + k + 2) % packs.length]);
      }
    } else if (tpl === 'lidl') {
      // Lidl signature brightly-lit open wooden & glass 'VERS VAN DE BAKKER' bake-off stand on left, leaving produce & aisles visible!
      box(hw * 0.72, 0.56, 0.44, -hw * 0.48, z0 + 0.28, -0.62, M(0x8a6034));
      for (let br = 0; br < 2; br++) {
        const by = z0 + 0.64 + br * 0.32;
        box(hw * 0.68, 0.035, 0.34, -hw * 0.48, by, -0.62, M(0x6e4824));
        box(hw * 0.64, 0.015, 0.02, -hw * 0.48, by + 0.22, -0.62, M(0xfff0b8, 0xffe080, 0.9));
        for (let ox = -hw * 0.7; ox <= -hw * 0.24; ox += 0.22) sph(0.075, ox, by + 0.07, -0.6, M(0xd8983c)).scale.set(1.2, 0.65, 0.8);
      }
      const lidlGlass = new THREE.Mesh(new THREE.BoxGeometry(hw * 0.7, 0.66, 0.36), new THREE.MeshStandardMaterial({ color: 0xdcf0fa, transparent: true, opacity: 0.2, roughness: 0.1, metalness: 0.16 }));
      lidlGlass.position.set(-hw * 0.48, z0 + 0.92, -0.62); g.add(lidlGlass);
      addBoard(hw * 0.7, 0.22, -hw * 0.48, z0 + 1.38, -0.62, 'VERS VAN DE BAKKER', [['CROISSANT  €0.49', '']], '#0050aa', '#ffffff', '#fff000');
      // Keep a bright green produce crate stand next to the bakery stand so the store retains depth!
      box(0.56, 0.44, 0.46, hw * 0.14, z0 + 0.22, -0.58, M(0x0050aa));
      const cr = box(0.46, 0.14, 0.38, hw * 0.14, z0 + 0.52, -0.56, M(0x3a5e34)); cr.rotation.x = 0.22;
      for (let px = -0.1; px <= 0.1; px += 0.1) sph(0.055, hw * 0.14 + px, z0 + 0.61, -0.56, produce[0]);
    } else {
      box(hw * 1.15, 0.44, 0.56, -hw * 0.22, z0 + 0.22, -0.58, tableMat);
      box(hw * 1.17, 0.04, 0.58, -hw * 0.22, z0 + 0.45, -0.58, accent);
      for (let i = 0, x = -hw * 0.66; x <= hw * 0.22; x += 0.42, i++) {
        const cr = box(0.36, 0.16, 0.42, x, z0 + 0.54, -0.56, crateMat);
        cr.rotation.x = 0.22;
        const pMat = produce[i % produce.length];
        for (let px = -0.09; px <= 0.09; px += 0.09) {
          for (let pz = -0.08; pz <= 0.08; pz += 0.09) sph(0.052, x + px, z0 + 0.63 + pz * 0.2, -0.56 + pz, pMat);
        }
      }
    }
    // Chain-specific differentiation across supermarkets (breaks the 7-way clone!):
    if (tpl === 'lidl') {
      // Lidl signature warm wooden 'VERS VAN DE BAKKER' bakery corner on front-right!
      box(0.84, 1.32, 0.42, hw * 0.58, z0 + 0.66, -0.78, M(0x8a6034));
      for (let br = 0; br < 3; br++) {
        const by = z0 + 0.36 + br * 0.32;
        box(0.76, 0.03, 0.32, hw * 0.58, by, -0.66, M(0x6e4824));
        for (const ox of [-0.22, 0, 0.22]) sph(0.08, hw * 0.58 + ox, by + 0.07, -0.62, M(0xd2923c)).scale.set(1.2, 0.6, 0.8);
      }
      addBoard(0.8, 0.24, hw * 0.58, z0 + 1.44, -0.58, 'VERS GEBAKKEN', [['CROISSANT  €0.49', '']], '#0050aa', '#ffffff', '#fff000');
    } else if (tpl === 'aldi') {
      // ALDI signature open cardboard discount pallet cartons stacked on the floor!
      for (const [ci, cx] of [hw * 0.38, hw * 0.72].entries()) {
        box(0.38, 0.32, 0.38, cx, z0 + 0.16, -0.56, M(0xb88e58));
        box(0.36, 0.28, 0.36, cx, z0 + 0.46, -0.56, ci === 0 ? M(0x003c7e) : M(0xb88e58));
        box(0.3, 0.12, 0.03, cx, z0 + 0.66, -0.4, M(0xff9418));
      }
    } else if (tpl === 'spar') {
      // SPAR city grab-and-go coffee & fresh sandwich counter on front-right!
      box(0.76, 0.82, 0.48, hw * 0.56, z0 + 0.41, -0.64, M(0x007a3d));
      box(0.78, 0.05, 0.52, hw * 0.56, z0 + 0.84, -0.64, M(0xf4f0e8));
      box(0.28, 0.36, 0.28, hw * 0.46, z0 + 1.04, -0.64, M(0x222426)); // coffee-to-go machine
      box(0.26, 0.22, 0.24, hw * 0.74, z0 + 0.96, -0.64, M(0xd83228)); // warm snack box
    } else if (tpl === 'ah') {
      // Albert Heijn signature blue fresh-flower & BONUS bouquet bucket stand on front-right (separates AH from Vomar!)
      box(0.76, 0.44, 0.46, hw * 0.56, z0 + 0.22, -0.62, M(0x00ade6));
      const blooms = [M(0xe85a8c), M(0xf4c820), M(0xd83428), M(0xf6f2ea)];
      for (let i = 0; i < 3; i++) {
        const fx = hw * 0.34 + i * 0.22;
        cyl(0.08, 0.065, 0.24, fx, z0 + 0.56, -0.62, M(0x1e2428), 10);
        sph(0.095, fx, z0 + 0.74, -0.62, blooms[i % blooms.length]);
      }
      addBoard(0.66, 0.24, hw * 0.56, z0 + 1.04, -0.6, 'AH BLOEMEN', [['TULPEN  €3.99', 'BONUS']], '#ff6a00', '#ffffff', '#00ade6');
    } else {
      // Self-scan checkout kiosk + glowing touchscreen + stack of brand-coloured shopping baskets
      box(0.46, 0.86, 0.44, hw * 0.58, z0 + 0.43, -0.62, accent);
      box(0.32, 0.26, 0.04, hw * 0.58, z0 + 1.02, -0.62, M(0x1e2836, 0x60b8f0, 0.65));
      for (let b = 0; b < 3; b++) box(0.34, 0.12, 0.24, hw * 0.58, z0 + 0.06 + b * 0.13, -0.26, accent);
    }
    addBoard(0.62, 0.26, -hw * 0.58, z0 + 1.56, -1.32, 'BONUS!', [['1+1 GRATIS', '']], '#f6d020', '#181818', '#0078c8');
  }

  return true;
}
