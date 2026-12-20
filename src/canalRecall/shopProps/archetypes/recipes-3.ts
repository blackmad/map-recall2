// Shop interiors, part 3 of 4 (lane shop-interiors-20261211): build3DInteriorModels's archetype branches
// from public/canal-drive/shopfronts.html, ported mechanically onto the recorder (THREE is ir.ts's IR_THREE).
// Archetypes here: doner, gelato, simonMeijssen, bakery, nuts, liquor, butcher, fishmonger, hairdresser, beautySalon, tattoo, cosmetics, optician, jeweller, books, souvenir, tobacco, bike, greengrocer, florist, clothes.

import type { InteriorCtx } from './ctx.js';
import type { Mat, MeshNode } from './ir.js';
import { makeMirrorTex, makeBookSpineTex, makeBreadCrustTex, makeFlashWallTex, makeVintagePosterTex } from './tex.js';

export function interiorPart3(c: InteriorCtx): boolean {
  const { THREE, g, M, box, cyl, sph, addPendants, addPlant, addBoard, tpl, vi, hw, z0, z1, active } = c;
  if (tpl === 'doner') {
    // MOUTH-WATERING AMSTERDAM DÖNER / SHOARMA SHOP:
    // Dual vertical rotating spits (beef/lamb + golden chicken) with glowing orange-red grill burners,
    // backlit Ayran & soda drink fridge on right, tiled stainless salad bar with overflowing lettuce/tomato/cabbage/fries mounds
    // + white garlic & red sambal squeeze bottles behind glass sneeze guard, and glowing 'DÖNER & KAPSALON' menu lightbox!
    addPendants([-hw * 0.56, 0, hw * 0.56], 0xffe4a8, 0xffc058, 0xa8281c);
    const steel = M(0xc8ced4), counter = M(0x9c3620), dark = M(0x24262a), burner = M(0xff6418, 0xff4810, 0.95);
    // Dual rotating döner spits in gleaming stainless grill hood with glowing orange-red heating elements!
    box(1.12, 1.24, 0.44, -hw * 0.46, z0 + 1.08, -1.44, steel);
    box(1.0, 1.02, 0.14, -hw * 0.46, z0 + 1.06, -1.52, dark);
    for (const [si, sx] of [-hw * 0.64, -hw * 0.28].entries()) {
      box(0.24, 0.78, 0.04, sx, z0 + 1.06, -1.44, burner); // glowing grill element!
      cyl(0.18, 0.11, 0.76, sx, z0 + 1.06, -1.26, si === 0 ? M(0x8c421c) : M(0xc47e2c), 16); // beef + golden chicken spit!
      cyl(0.02, 0.02, 0.98, sx, z0 + 1.08, -1.26, steel, 8);
      cyl(0.2, 0.2, 0.03, sx, z0 + 0.64, -1.26, steel, 12); // drip tray
    }
    // Glowing 'DÖNER & KAPSALON' menu lightbox center-right + glowing glass-door Ayran & soda fridge on far right!
    addBoard(hw * 0.78, 0.52, hw * 0.18, z0 + 1.44, -1.68, 'DÖNER & GRILL', [['BROODJE DÖNER', '€7.50'], ['KAPSALON', '€9.50'], ['FALAFEL WRAP', '€6.50'], ['AYRAN / COLA', '€2.50']], '#241c18', '#f6efe2', '#e03e20');
    box(0.58, 1.5, 0.08, hw * 0.76, z0 + 0.75, -1.68, dark);
    box(0.5, 1.38, 0.04, hw * 0.76, z0 + 0.75, -1.62, M(0xdcf0fa, 0xbce4f8, 0.6));
    for (const fx of [hw * 0.49, hw * 1.03]) box(0.04, 1.48, 0.4, fx, z0 + 0.75, -1.5, dark);
    for (let r = 0; r < 4; r++) {
      const ry = z0 + 0.26 + r * 0.32;
      box(0.48, 0.03, 0.32, hw * 0.76, ry, -1.48, steel);
      for (let b = -1; b <= 1; b++) cyl(0.042, 0.042, 0.17, hw * 0.76 + b * 0.13, ry + 0.1, -1.42, [M(0xf4f2ee), M(0xd82424), M(0x2c8c3c), M(0xf08c18)][(b + r + 4) % 4], 8);
    }
    // Tiled salad & sauce bar with overflowing fresh mounds + garlic (white) & sambal (red) squeeze bottles behind glass sneeze guard!
    box(hw * 1.72, 0.68, 0.62, -hw * 0.04, z0 + 0.34, -0.62, counter);
    box(hw * 1.76, 0.05, 0.66, -hw * 0.04, z0 + 0.7, -0.62, steel);
    const sGuard = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.68, 0.36, 0.46), new THREE.MeshLambertMaterial({ color: 0xe4f4fa, transparent: true, opacity: 0.32 }));
    sGuard.position.set(-hw * 0.04, z0 + 0.9, -0.58); g.add(sGuard);
    const salads = [M(0x4c9638), M(0xc83628), M(0x8c2c68), M(0xf0c230), M(0x68b048), M(0xe89428)];
    for (let i = 0, x = -hw * 0.72; x <= hw * 0.36; x += 0.28, i++) {
      box(0.24, 0.05, 0.32, x, z0 + 0.74, -0.58, steel);
      const mnd = sph(0.1, x, z0 + 0.78, -0.58, salads[i % salads.length]); mnd.scale.set(1.0, 0.55, 1.2);
    }
    // Iconic white garlic-sauce & red sambal squeeze bottles on the right end of the counter!
    for (const [si, sx] of [hw * 0.54, hw * 0.66].entries()) {
      cyl(0.032, 0.036, 0.18, sx, z0 + 0.82, -0.56, si === 0 ? M(0xf6f4ee) : M(0xd82820), 10);
      cyl(0.008, 0.022, 0.05, sx, z0 + 0.93, -0.56, si === 0 ? M(0xf6f4ee) : M(0xd82820), 8);
    }
  } else if (tpl === 'gelato' || tpl === 'ijscuypje') {
    // BRIGHT GELATERIA / AMSTERDAM IJSCUYPJE: readable flavour menu, angled glass sneeze guard, stainless gelato tubs, pastel gelato mounds, waffle cones!
    const isIjs = tpl === 'ijscuypje';
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xfff4d8, 0xffe0a8, isIjs ? 0x1c4ea0 : 0x72a8ae);
    const flavors = [M(0x8cc870), M(0xf28ea4), M(0xf6cf44), M(0xf4efe4), M(0x6e4228), M(0xf4a448), M(0xb888d4), M(0x88d4d8)];
    addBoard(hw * 1.48, 0.52, 0, z0 + 1.44, -1.68, isIjs ? 'IJSCUYPJE • AMSTERDAMS IJS' : 'AMBACHTELIJK IJS', [['STROOPWAFEL • PISTACHE', '€2.40'], ['AARDBEI • STRACCIATELLA', '€4.20'], ['VERSE SLAGROOM', '+€0.80']], isIjs ? '#1c4ea0' : '#243c44', '#ffffff', isIjs ? '#d83828' : '#e85a8c');
    box(hw * 1.72, 0.56, 0.68, 0, z0 + 0.28, -0.62, M(0xf0e8da));
    box(hw * 1.66, 0.06, 0.6, 0, z0 + 0.58, -0.62, M(0xc8ced4));
    const gCase = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.68, 0.46, 0.62), new THREE.MeshLambertMaterial({ color: 0xdcf0fa, transparent: true, opacity: 0.34 }));
    gCase.position.set(0, z0 + 0.8, -0.62); g.add(gCase);
    for (let i = 0, x = -hw * 0.72; x <= hw * 0.72; x += 0.36, i++) {
      box(0.28, 0.06, 0.36, x, z0 + 0.62, -0.6, M(0xb8c0c6));
      const mnd = sph(0.13, x, z0 + 0.68, -0.6, flavors[i % flavors.length]); mnd.scale.set(1.05, 0.68, 1.05);
    }
    box(hw * 1.8, 0.04, 0.32, 0, z0 + 0.96, -1.52, M(0xe6dcc8));
    for (let i = 0, x = -hw * 0.65; x <= hw * 0.65; x += 0.42, i++) cyl(0.06, 0.02, 0.26, x, z0 + 1.11, -1.5, M(0xd8a258), 10);
  } else if (tpl === 'simonMeijssen') {
    // REAL AMSTERDAM SIMON MEIJSSEN (luxury Dutch patisserie & cake boutique — distinct from Vlaamsch Broodhuis!):
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xffe4a8, 0xffc668, 0x1f3828);
    const green = M(0x1f3828), marble = M(0xf6f2ea), gold = M(0xd8b048);
    const cakes = [M(0xf298b0), M(0x5c301c), M(0xf4d878), M(0xe86848), M(0xf6f2ec), M(0x7cb868)];
    addBoard(hw * 1.12, 0.36, 0, z1 - 0.36, -1.68, 'SIMON MEIJSSEN • PATISSERIE', [['TAARTEN • GEBAK • BONBONS', 'AMBACHT']], '#1f3828', '#f6efe0', '#e8b848');
    // Back wall gold-trimmed patisserie shelves with gift boxes & ribboned cake tins!
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.36 + r * 0.38;
      box(hw * 1.84, 0.035, 0.3, 0, sy, -1.52, gold);
      for (let i = 0, x = -hw * 0.74; x <= hw * 0.74; x += 0.36, i++) {
        box(0.24, 0.16, 0.22, x, sy + 0.1, -1.5, i % 2 === 0 ? marble : green);
        box(0.04, 0.17, 0.23, x, sy + 0.1, -1.5, gold);
      }
    }
    // Foreground wide marble & brass glass patisserie showcase with multi-tier tortes & pastel petit-fours!
    box(hw * 1.66, 0.56, 0.62, -hw * 0.04, z0 + 0.28, -0.6, green);
    box(hw * 1.7, 0.05, 0.66, -hw * 0.04, z0 + 0.58, -0.6, marble);
    const pCase = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.62, 0.48, 0.56), new THREE.MeshLambertMaterial({ color: 0xf0f6fa, transparent: true, opacity: 0.3 }));
    pCase.position.set(-hw * 0.04, z0 + 0.84, -0.6); g.add(pCase);
    for (let i = 0, x = -hw * 0.66; x <= hw * 0.58; x += 0.3, i++) {
      cyl(0.11, 0.11, 0.14, x, z0 + 0.68, -0.6, cakes[i % cakes.length], 12);
      cyl(0.075, 0.075, 0.09, x, z0 + 0.79, -0.6, cakes[(i + 2) % cakes.length], 10);
    }
  } else if (tpl === 'bakery' || tpl === 'bbrood' || tpl === 'vlaamschBrood' || tpl === 'turkishBakery') {
    // WARM AMSTERDAM BAKERY: oak counter, chalkboard 'VERS BROOD', crusty loaves, wicker baguette basket & glass pastry case!
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xffe098, 0xffbe58, 0x5c3c24);
    const wood = M(0x7c5230, 0, 0, 0.52, 0.05), breadTex = makeBreadCrustTex();
    const crust = [0xd89c52, 0xb87634, 0xebb464].map((h) => new THREE.MeshStandardMaterial({ color: h, map: breadTex, roughness: 0.78, metalness: 0.02 }));
    const pastry = [M(0xf2d8b8), M(0xe890aa), M(0x6e3a20), M(0xf6e690)];
    const isCenterDoor = tpl === 'bakery' && active?.kind !== 'chain' && vi === 1;
    const cw = isCenterDoor ? hw * 0.78 : hw * 1.48;
    const cx = isCenterDoor ? -hw * 0.52 : -hw * 0.14;
    const cz = -0.62;
    const turkish = tpl === 'turkishBakery';
    // Lane generic-refine-20261218 (David 12-18: "turkish bakery should have simit"): a fırın's window is stacked with
    // simit, the sesame-crusted bread rings, hung on pegs and piled on trays, with börek on the counter.
    const sesame = new THREE.MeshStandardMaterial({ color: 0xd89a48, map: breadTex, roughness: 0.82, metalness: 0.02 });
    const ring = (x: number, y: number, z: number, flat: boolean, rot = 0) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.034, 4, 10), sesame);
      m.position.set(x, y, z); if (flat) m.rotation.x = Math.PI / 2; else m.rotation.set(0.18, rot, 0); g.add(m); return m;
    };
    if (turkish) addBoard(hw * 0.86, 0.42, -hw * 0.42, z0 + 1.48, -1.7, 'TAZE SİMİT', [['SİMİT', '€1.50'], ['BÖREK', '€3.00']], '#7a1c1c', '#f6ead6', '#e8b448');
    else addBoard(hw * 0.86, 0.42, -hw * 0.42, z0 + 1.48, -1.7, 'VERS ZUURDESEM', [['DESEMBROOD', '€4.50'], ['CROISSANT', '€2.40']], '#2a221c', '#f4ead8', '#c87c32');
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.32 + r * 0.38;
      box(hw * 1.88, 0.04, 0.38, 0, sy, -1.52, wood);
      for (let i = 0, x = -hw * 0.78; x <= hw * 0.78; x += turkish ? 0.27 : 0.32, i++) {
        if (turkish && (r > 0 || i % 2 === 0)) { ring(x, sy + 0.14, -1.46, false, 0.08 * ((i % 3) - 1)); continue; }
        const loaf = sph(0.12, x, sy + 0.08, -1.48, crust[(i + r) % crust.length]); loaf.scale.set(1.25, 0.62, 0.8);
      }
    }
    // Simit hung on wooden pegs in the window, the way the fırın shows them to the street.
    if (turkish) for (const px of [-hw * 0.62, hw * 0.62]) {
      cyl(0.018, 0.018, 0.8, px, z0 + 1.24, -0.36, wood, 6).rotation.z = Math.PI / 2;
      for (let k = -1.5; k <= 1.5; k++) ring(px + k * 0.2, z0 + 1.1, -0.36, false, 0.1 * k);
    }
    box(cw, 0.58, 0.58, cx, z0 + 0.29, cz, M(0x6e4a2c));
    box(cw + 0.04, 0.05, 0.62, cx, z0 + 0.6, cz, M(0xeae0cc));
    const glassCase = new THREE.Mesh(new THREE.BoxGeometry(cw * 0.86, 0.42, 0.5), new THREE.MeshStandardMaterial({ color: 0xd8ecf6, transparent: true, opacity: 0.28, roughness: 0.12, metalness: 0.16 }));
    glassCase.position.set(cx, z0 + 0.82, cz); g.add(glassCase);
    for (let i = 0, x = cx - cw * 0.36; x <= cx + cw * 0.36; x += 0.24, i++) {
      if (turkish && i % 3 === 0) ring(x, z0 + 0.65, cz + 0.02, true);
      else if (turkish) box(0.18, 0.06, 0.12, x, z0 + 0.65, cz + 0.02, crust[2]); // börek
      else cyl(0.1, 0.1, 0.12, x, z0 + 0.68, cz + 0.02, pastry[i % pastry.length]);
    }
    cyl(0.2, 0.16, 0.44, hw * 0.68, z0 + 0.22, -0.62, M(0xa67c44), 10);
    for (const ba of [-0.22, 0.04, 0.24]) {
      const bag = cyl(0.04, 0.038, 0.62, hw * 0.68 + ba * 0.3, z0 + 0.54, -0.62, M(0xd2923c), 8);
      bag.rotation.z = ba;
    }
  } else if (tpl === 'nuts') {
    // AUTHENTIC DUTCH NOTENBAR (Nuts & Dried Fruit — ZERO neon candy colors!):
    // Warm earthy burlap sacks folded open with roasted almonds, cashews, walnuts, pistachios & dried apricots,
    // wooden nut barrels with steel scoops, oak shelves with amber glass nut jars & 'VERSE NOTEN • GEBRAND' chalkboard!
    addPendants([-hw * 0.52, 0, hw * 0.52], 0xffdc94, 0xffb850, 0x5c3c22);
    const oak = M(0x6e4a2c), burlap = M(0xb89668), steel = M(0xc8ced4);
    const nutCols = [M(0x9a6232), M(0xdcb878), M(0x7c4c26), M(0x889a50), M(0xc87424), M(0x64381e)];
    addBoard(hw * 1.15, 0.36, 0, z1 - 0.36, -1.68, 'VERSE NOTEN • GEBRAND', [['AMANDELEN • CASHEW • PISTACHE', 'VERS']], '#2c2016', '#f6ead4', '#c8842c');
    // Back oak apothecary shelves with clear jars filled with roasted nuts & dried fruit
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.3 + r * 0.4;
      box(hw * 1.88, 0.04, 0.34, 0, sy, -1.52, oak);
      for (let i = 0, x = -hw * 0.8; x <= hw * 0.8; x += 0.26, i++) {
        cyl(0.08, 0.08, 0.22, x, sy + 0.13, -1.48, nutCols[(i + r * 2) % nutCols.length], 10);
        cyl(0.084, 0.084, 0.035, x, sy + 0.25, -1.48, M(0x4a2e1a), 10); // wooden lid
      }
    }
    // Foreground: 5 open burlap sacks & wooden barrels overflowing with roasted nuts + silver scoops!
    for (let i = 0, x = -hw * 0.66; x <= hw * 0.66; x += hw * 0.33, i++) {
      const isBarrel = i % 2 === 1;
      cyl(0.2, 0.18, isBarrel ? 0.56 : 0.46, x, z0 + (isBarrel ? 0.28 : 0.23), -0.58, isBarrel ? oak : burlap, 12);
      if (isBarrel) cyl(0.205, 0.205, 0.03, x, z0 + 0.38, -0.58, M(0x282624), 12);
      const mound = sph(0.17, x, z0 + (isBarrel ? 0.58 : 0.48), -0.58, nutCols[i % nutCols.length]);
      mound.scale.set(1.0, 0.55, 1.0);
      const scoop = box(0.04, 0.16, 0.05, x + 0.06, z0 + (isBarrel ? 0.66 : 0.56), -0.54, steel);
      scoop.rotation.z = -0.5;
    }
  } else if (tpl === 'gallgall') {
    // Lane retail-bays-e (David: "Gall & Gall looks like a shooting gallery"): the old room was a row of bottles in oak
    // cubbies behind a barrel counter facing the street, a fairground stall. The panoramas (Haarlemmerdijk, Utrechtsestraat,
    // Westerstraat) show a modern shop seen through tall panes: black wall racks of bottles on lit shelves down the side
    // walls and across the back, a gondola running back from the window seen end-on, stacked cases with a price card in
    // front of it, and the till at one side; light grey tile, warm downlights.
    const black = M(0x1e1e20), strip = M(0xfff2d8, 0xffe2b0, 0.9), caseCol = M(0xc8a878), caseDark = M(0x9c7c52), white = M(0xf4f2ee), red = M(0xd7262e);
    const wines = [M(0x1f4e28), M(0x5c1820), M(0x2a2a2c), M(0xc88224), M(0xd8d0b8), M(0x3a5a7a)];
    const bottle = (x: number, y: number, z: number, col: Mat, squat: boolean) => {
      // One box a bottle (the neck reads at no distance the glass is seen from); spirits squat and wide, wine tall.
      if (squat) box(0.085, 0.22, 0.08, x, y + 0.11, z, col);
      else box(0.065, 0.3, 0.065, x, y + 0.15, z, col);
    };
    // Downlights on the ceiling (no pendants over a counter).
    for (const x of [-hw * 0.55, 0, hw * 0.55]) for (const z of [-0.6, -1.3]) box(0.14, 0.02, 0.14, x, z1 - 0.01, z, M(0xfff4dc, 0xffe8b8, 1));
    // The back wall: black uprights, five lit shelves, bottles at uneven spacing (wine, then spirits higher up).
    const back = -1.66, bw = hw * 1.8;
    for (const px of [-bw / 2, -bw / 6, bw / 6, bw / 2]) box(0.04, 1.86, 0.3, px, z0 + 0.93, back, black);
    for (let r = 0; r < 4; r++) {
      const sy = z0 + 0.22 + r * 0.42;
      box(bw, 0.03, 0.3, 0, sy, back, black);
      box(bw, 0.012, 0.012, 0, sy + 0.33, back + 0.14, strip);
      const spirits = r >= 2;
      for (let i = 0, x = -bw / 2 + 0.08; x < bw / 2 - 0.06; i++) {
        bottle(x, sy + 0.015, back + 0.04, wines[(i * 7 + r * 3 + vi) % wines.length], spirits && i % 3 !== 0);
        x += (spirits ? 0.13 : 0.1) + ((i * 37 + r * 11) % 5) * 0.014 + (i % 6 === 5 ? 0.14 : 0);
      }
    }
    // The side walls: racks running back, seen at an angle through the glass.
    for (const s of [-1, 1]) {
      const x = s * (hw * 0.97);
      for (let r = 0; r < 4; r++) {
        const sy = z0 + 0.25 + r * 0.42;
        box(0.28, 0.03, 1.2, x, sy, -0.95, black);
        for (let k = 0; k < 7; k++) bottle(x - s * 0.04, sy + 0.015, -0.45 - k * 0.16, wines[(k + r * 2 + (s > 0 ? 1 : 0)) % wines.length], r === 3);
      }
      box(0.3, 1.8, 0.04, x, z0 + 0.9, -0.33, black);
    }
    // A gondola down the middle of the shop, end-on to the street, with its end cap of cases.
    const gx = vi % 2 === 0 ? -hw * 0.22 : hw * 0.18;
    box(0.5, 1.25, 0.9, gx, z0 + 0.625, -1.0, black);
    for (let r = 0; r < 3; r++) box(0.52, 0.02, 0.92, gx, z0 + 0.32 + r * 0.36, -1.0, strip);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) {
      box(0.06, 0.2, 0.06, gx - 0.25, z0 + 0.34 + r * 0.36 + 0.1, -0.7 - k * 0.2, wines[(k + r) % wines.length]);
      box(0.06, 0.2, 0.06, gx + 0.25, z0 + 0.34 + r * 0.36 + 0.1, -0.7 - k * 0.2, wines[(k + r + 2) % wines.length]);
    }
    // Stacked cases of wine at the gondola's end, a red-and-white price card on top.
    box(0.6, 0.3, 0.4, gx, z0 + 0.15, -0.36, caseCol); box(0.56, 0.28, 0.38, gx, z0 + 0.44, -0.37, caseDark);
    box(0.54, 0.26, 0.36, gx + 0.02, z0 + 0.71, -0.38, caseCol);
    box(0.3, 0.2, 0.02, gx, z0 + 0.96, -0.4, red); box(0.26, 0.06, 0.022, gx, z0 + 0.93, -0.4, white);
    // The till: a black counter with a white top at the side away from the gondola.
    const tx = gx < 0 ? hw * 0.55 : -hw * 0.55;
    box(0.9, 0.95, 0.5, tx, z0 + 0.475, -1.05, black); box(0.94, 0.03, 0.54, tx, z0 + 0.965, -1.05, white);
    box(0.22, 0.16, 0.04, tx + 0.18, z0 + 1.06, -1.1, M(0x2a2c30));
  } else if (tpl === 'grapedistrict') {
    // Modern Dutch Grapedistrict wine boutique (Haarlemmerstraat, Linnaeusstraat, Van Woustraat):
    // crisp white & pale-birch slatted wall racks with backlit LED strips and signature yellow/slate taste-profile tags,
    // central birch tasting table with featured bottles, sleek white-and-slate checkout counter — zero saloon barrels!
    const birch = M(0xd8c29e), slate = M(0x46525a), white = M(0xf4f4f0), yellow = M(0xf4d428), strip = M(0xfff6e0, 0xffeaad, 0.9);
    const wines = [M(0x1f4e28), M(0x641c26), M(0x2d5e38), M(0xd4a448), M(0x283238), M(0xc85848)];
    const tagCols = [yellow, white, M(0xe87c58), M(0x5ea882)];
    for (const x of [-hw * 0.56, 0, hw * 0.56]) for (const z of [-0.62, -1.32]) box(0.14, 0.02, 0.14, x, z1 - 0.01, z, M(0xfff8e8, 0xffefc8, 1));
    addBoard(hw * 1.12, 0.32, 0, z1 - 0.34, -1.68, 'GRAPEDISTRICT', [['FRIS • SOEPEL • KRACHTIG', 'WIJN']], '#46525a', '#ffffff', '#f4d428');
    // Back slatted pale-birch wine wall with LED strips & coloured taste-profile shelf rails
    const back = -1.62, bw = hw * 1.82;
    for (const px of [-bw / 2, -bw / 6, bw / 6, bw / 2]) box(0.045, 1.52, 0.34, px, z0 + 0.76, back, birch);
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.24 + r * 0.44;
      box(bw - 0.05, 0.035, 0.28, 0, sy, back - 0.01, birch);
      box(bw - 0.06, 0.024, 0.012, 0, sy - 0.004, back + 0.142, tagCols[r % tagCols.length]);
      box(bw - 0.06, 0.012, 0.012, 0, sy + 0.36, back + 0.125, strip);
      for (let i = 0, x = -bw / 2 + 0.1; x < bw / 2 - 0.08; i++) {
        const col = wines[(i * 5 + r * 3 + vi) % wines.length];
        box(0.062, 0.26, 0.062, x, sy + 0.15, back + 0.02, col);
        box(0.052, 0.085, 0.01, x, sy + 0.14, back + 0.06, white);
        x += 0.14 + (i % 4 === 3 ? 0.1 : 0);
      }
    }
    // Side wall display rack (left) running back into the shop
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.28 + r * 0.42;
      box(0.26, 0.03, 0.96, -hw * 0.96, sy, -0.96, birch);
      for (let k = 0; k < 5; k++) box(0.06, 0.24, 0.06, -hw * 0.92, sy + 0.14, -0.58 - k * 0.18, wines[(k + r) % wines.length]);
    }
    // Foreground: sleek pale-birch & white tasting/display table with featured bottles & yellow taste cards
    box(hw * 0.96, 0.045, 0.56, -hw * 0.22, z0 + 0.76, -0.66, white);
    for (const lx of [-hw * 0.64, hw * 0.2]) {
      box(0.045, 0.74, 0.045, lx, z0 + 0.37, -0.44, birch);
      box(0.045, 0.74, 0.045, lx, z0 + 0.37, -0.88, birch);
    }
    for (let i = 0; i < 4; i++) {
      const bx = -hw * 0.54 + i * (hw * 0.22);
      cyl(0.038, 0.04, 0.26, bx, z0 + 0.91, -0.66, wines[(i + vi) % wines.length], 8);
      box(0.09, 0.065, 0.012, bx, z0 + 0.82, -0.5, i % 2 === 0 ? yellow : white);
    }
    // Right side: crisp slate & white wrapping/checkout counter
    box(hw * 0.56, 0.86, 0.48, hw * 0.58, z0 + 0.43, -0.78, slate);
    box(hw * 0.6, 0.04, 0.52, hw * 0.58, z0 + 0.88, -0.78, white);
    box(0.22, 0.15, 0.03, hw * 0.58, z0 + 0.98, -0.82, M(0x262a2e));
  } else if (tpl === 'liquor' || tpl === 'wineShop') {
    // Authentic Dutch wijnhandel (Chabrol, Bilderdijk Wijnhuys, Wijnkoperij Platenburg):
    // clean architectural wine-rack walls with warm LED shelf lighting, limestone/marble tasting & wrapping counter,
    // low featured-vintage plinth with printed tasting cards & stemmed glasses — zero Western saloon barrels!
    const rackCols = [0x26362e, 0x38282c, 0x26323e, 0x303234];
    const rack = M(rackCols[vi]), oak = M(0xb89668), stone = M(0xf2ede2), labelCream = M(0xf6f0e2), glassClear = M(0xdcf0fa);
    const strip = M(0xfff0cc, 0xffdfa0, 0.88);
    const wines = [M(0x1f4e28), M(0x5c1820), M(0x285a34), M(0xc89238), M(0x203424), M(0x782830)];
    addPendants([-hw * 0.5, hw * 0.5], 0xffecc0, 0xffd280, rackCols[vi]);
    addBoard(hw * 1.1, 0.32, 0, z1 - 0.34, -1.68, 'WIJNHANDEL • PROEVERIJ', [['WIT • ROOD • MOUSSEREND', 'ADVIES']], '#22302a', '#f6f0e4', '#d4b064');
    // Architectural wall-to-wall wine shelving with backlit strips and neatly spaced bottles
    const back = -1.62, bw = hw * 1.84;
    for (const px of [-bw / 2, -bw / 6, bw / 6, bw / 2]) box(0.045, 1.54, 0.34, px, z0 + 0.77, back, rack);
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.24 + r * 0.44;
      box(bw - 0.05, 0.035, 0.28, 0, sy, back - 0.01, r === 0 ? oak : rack);
      box(bw - 0.06, 0.012, 0.012, 0, sy + 0.36, back + 0.125, strip);
      for (let i = 0, x = -bw / 2 + 0.1; x < bw / 2 - 0.08; i++) {
        const col = wines[(i * 7 + r * 3 + vi) % wines.length];
        box(0.064, 0.27, 0.064, x, sy + 0.155, back + 0.02, col);
        box(0.054, 0.085, 0.01, x, sy + 0.145, back + 0.062, labelCream);
        x += 0.145 + (i % 5 === 4 ? 0.11 : 0);
      }
    }
    // Side-wall bottle rack for real room depth
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.28 + r * 0.42;
      box(0.26, 0.03, 0.92, hw * 0.96, sy, -0.96, rack);
      for (let k = 0; k < 5; k++) box(0.06, 0.25, 0.06, hw * 0.92, sy + 0.145, -0.6 - k * 0.17, wines[(k + r * 2) % wines.length]);
    }
    // Foreground-left: sleek painted-timber & limestone tasting/wrapping counter with featured bottles & stemmed glasses
    box(hw * 0.92, 0.82, 0.52, -hw * 0.34, z0 + 0.41, -0.72, rack);
    box(hw * 0.96, 0.05, 0.56, -hw * 0.34, z0 + 0.845, -0.72, stone);
    for (const [bi, bx] of [-hw * 0.62, -hw * 0.44].entries()) {
      cyl(0.038, 0.04, 0.27, bx, z0 + 1.005, -0.72, wines[bi + 1], 8);
      box(0.08, 0.06, 0.012, bx, z0 + 0.91, -0.56, labelCream);
    }
    for (const gx of [-hw * 0.18, -hw * 0.06]) {
      cyl(0.008, 0.008, 0.1, gx, z0 + 0.92, -0.68, glassClear, 6);
      cyl(0.036, 0.014, 0.08, gx, z0 + 1.0, -0.68, M(0x7c1824), 8);
    }
    // Foreground-right: clean low oak display plinth with featured vintages & tasting notes
    box(hw * 0.68, 0.48, 0.48, hw * 0.44, z0 + 0.24, -0.64, oak);
    box(hw * 0.72, 0.04, 0.52, hw * 0.44, z0 + 0.5, -0.64, stone);
    for (let i = 0; i < 3; i++) {
      const bx = hw * 0.24 + i * (hw * 0.2);
      cyl(0.038, 0.04, 0.26, bx, z0 + 0.65, -0.64, wines[(i + 2) % wines.length], 8);
      box(0.09, 0.065, 0.012, bx, z0 + 0.56, -0.48, labelCream);
    }
  } else if (tpl === 'butcher') {
    // Authentic Dutch slagerij / Keurslagerij: crisp white glazed-tile walls, clean enamel fascia board,
    // gleaming white & stainless refrigerated display counter with porcelain meat trays, steaks, roasts, Dutch rookworst
    // & parsley garnishes, thick end-grain oak chopping block with cleaver, classic red-and-chrome meat slicer, & hanging worst!
    const trimCols = [0x7c2026, 0x264234, 0x203854, 0x34383c];
    const trimHex = trimCols[vi];
    const boardBgs = ['#7c2026', '#243b2f', '#1e324a', '#282b2e'];
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xfffaf0, 0xffecc8, trimHex);
    const steel = M(0xcfd4d8, 0, 0, 0.22, 0.85), white = M(0xf6f6f2), tile = M(0xe6eae8), oak = M(0xc29864), trim = M(trimHex);
    // Clean thin ceramic trim frieze (no heavy garish red stripe) + crisp Dutch enamel board
    box(hw * 1.9, 0.055, 0.03, 0, z0 + 1.88, -1.72, trim);
    addBoard(hw * 1.08, 0.34, 0, z0 + 1.64, -1.68, 'KEURSLAGERIJ • VERS', [['BIEFSTUK • ROOKWORST', 'AMBACHT'], ['VLEESWAREN • SALADES', 'VERS']], boardBgs[vi], '#f8f6f0', '#d8c498');
    // Overhead stainless rail with hanging Dutch metworst, dry-cured salamis & hams
    box(hw * 1.62, 0.028, 0.028, 0, z0 + 1.36, -1.36, steel);
    const hStem = z1 - (z0 + 1.36);
    for (const rx of [-hw * 0.66, hw * 0.66]) cyl(0.012, 0.012, hStem, rx, z0 + 1.36 + hStem / 2, -1.36, steel, 6);
    for (let i = 0, x = -hw * 0.64; x <= hw * 0.64; x += 0.26, i++) {
      cyl(0.008, 0.008, 0.07, x, z0 + 1.32, -1.36, steel, 6);
      if (i % 3 === 1) {
        const ham = sph(0.082, x, z0 + 1.14, -1.36, M(0x823024)); ham.scale.set(0.84, 1.5, 0.72);
        cyl(0.015, 0.02, 0.07, x, z0 + 1.26, -1.36, M(0xf2e8d4), 6);
      } else {
        cyl(0.04, 0.044, 0.26, x, z0 + 1.15, -1.36, i % 2 === 0 ? M(0x8c3426) : M(0xb86842), 8);
      }
    }
    // Back-left: thick end-grain oak chopping block with steel cleaver
    const bx = -hw * 0.64, bz = -1.38;
    box(0.54, 0.68, 0.42, bx, z0 + 0.34, bz, M(0xa67e4e));
    box(0.58, 0.1, 0.46, bx, z0 + 0.73, bz, oak);
    box(0.14, 0.08, 0.012, bx - 0.04, z0 + 0.82, bz, steel);
    box(0.11, 0.026, 0.022, bx + 0.08, z0 + 0.84, bz, M(0x5c3c24));
    // Back-right: stainless prep bench with classic Dutch red-and-chrome meat slicer (snijmachine) & white dial scale
    const sx = hw * 0.56;
    box(0.76, 0.74, 0.44, sx, z0 + 0.37, bz, steel);
    // Meat slicer (left side of bench)
    box(0.24, 0.14, 0.22, sx - 0.16, z0 + 0.81, bz, trim);
    cyl(0.11, 0.11, 0.018, sx - 0.16, z0 + 0.9, bz + 0.02, steel, 12).rotation.x = Math.PI / 2;
    // Dial scale (right side of bench)
    box(0.2, 0.16, 0.18, sx + 0.18, z0 + 0.82, bz, white);
    cyl(0.068, 0.068, 0.018, sx + 0.18, z0 + 0.83, bz + 0.1, M(0x282c30), 10).rotation.x = Math.PI / 2;
    box(0.2, 0.022, 0.18, sx + 0.18, z0 + 0.92, bz, steel);
    // Foreground: gleaming white-tile & stainless chilled butcher vitrine with porcelain trays, steaks, rookworst & parsley
    box(hw * 1.74, 0.6, 0.68, 0, z0 + 0.3, -0.62, white);
    box(hw * 1.76, 0.08, 0.7, 0, z0 + 0.08, -0.62, trim); // clean coloured tile plinth accent
    box(hw * 1.72, 0.04, 0.66, 0, z0 + 0.62, -0.62, steel); // stainless counter deck
    box(hw * 1.66, 0.05, 0.58, 0, z0 + 0.665, -0.62, tile);
    const vit = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.68, 0.44, 0.6), new THREE.MeshLambertMaterial({ color: 0xe2f4fc, transparent: true, opacity: 0.28 }));
    vit.position.set(0, z0 + 0.89, -0.62); g.add(vit);
    // Slim stainless vitrine frame posts (left & right)
    for (const vx of [-hw * 0.84, hw * 0.84]) box(0.024, 0.44, 0.024, vx, z0 + 0.89, -0.32, steel);
    const cuts = [M(0xb83430), M(0xd66e68), M(0x982a26), M(0xc86440), M(0xe0b498)];
    for (let i = 0, x = -hw * 0.68; x <= hw * 0.68; x += 0.3, i++) {
      box(0.24, 0.02, 0.36, x, z0 + 0.702, -0.6, white);
      if (i % 3 === 2) {
        // Dutch rookworst / sausage links on porcelain tray
        for (const ox of [-0.05, 0.05]) cyl(0.024, 0.024, 0.22, x + ox, z0 + 0.735, -0.6, M(0xa64a2c), 8).rotation.x = Math.PI / 2;
      } else {
        const it = sph(0.095, x, z0 + 0.75, -0.6, cuts[i % cuts.length]); it.scale.set(1.22, 0.45, 0.92);
      }
      sph(0.03, x + 0.08, z0 + 0.735, -0.46, M(0x3a8438)); // fresh parsley garnish
      box(0.06, 0.045, 0.01, x - 0.06, z0 + 0.74, -0.42, white); // tiny price card
    }
  } else if (tpl === 'fishmonger') {
    // AUTHENTIC DUTCH VISHANDEL: nautical blue-and-white tile stripe, 'VERSE VIS • HARING • KIBBELING' chalkboard,
    // angled crushed-ice vitrine with sculpted silver 3D fish (body + tail fin!), salmon fillets & yellow lemon halves, plus stainless prep counter!
    addPendants([-hw * 0.52, 0, hw * 0.52], 0xf4fbff, 0xd8f0ff, 0x1e5890);
    const navy = M(0x1e5890), steel = M(0xc8ced4), ice = M(0xdcf2fc, 0xc4e8fa, 0.28), salmon = M(0xe87a58), lemon = M(0xf4d428);
    addBoard(hw * 1.18, 0.48, -hw * 0.14, z0 + 1.46, -1.68, 'VERSE VIS • HARING', [['HOLLANDSE NIEUWE', '€2.75'], ['KIBBELING PORTIE', '€6.50'], ['ZALMFILET VERS', '€9.90']], '#16385c', '#f4f8fc', '#4aa8e0');
    // Back stainless prep counter + blue-and-white tile border + fry station
    box(hw * 1.92, 0.14, 0.04, 0, z0 + 1.02, -1.72, navy);
    box(hw * 1.78, 0.78, 0.48, 0, z0 + 0.39, -1.42, steel);
    box(0.56, 0.32, 0.38, hw * 0.52, z0 + 0.94, -1.42, M(0x9ca4ac)); // kibbeling fryer
    // Foreground tilted crushed-ice seafood vitrine with sculpted 3D silver fish (body + triangular tail fin!) & salmon + lemons!
    box(hw * 1.72, 0.54, 0.68, 0, z0 + 0.27, -0.62, M(0xf0f4f8));
    box(hw * 1.74, 0.1, 0.7, 0, z0 + 0.18, -0.62, navy);
    const iceBed = box(hw * 1.66, 0.12, 0.6, 0, z0 + 0.62, -0.62, ice); iceBed.rotation.x = 0.22;
    const vit = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.68, 0.46, 0.64), new THREE.MeshLambertMaterial({ color: 0xdcf0fa, transparent: true, opacity: 0.3 }));
    vit.position.set(0, z0 + 0.86, -0.62); g.add(vit);
    const fishCols = [M(0x88a8bc), M(0x6488a0), M(0xa6beca)];
    for (let i = 0, x = -hw * 0.68; x <= hw * 0.68; x += 0.34, i++) {
      if (i % 3 === 1) {
        // Pink salmon fillet slab + bright yellow lemon wedge!
        const sal = box(0.22, 0.06, 0.28, x, z0 + 0.72, -0.62, salmon); sal.rotation.x = 0.22;
        cyl(0.045, 0.045, 0.025, x + 0.08, z0 + 0.76, -0.5, lemon, 10);
      } else {
        // Sculpted silver fish body + fanned tail fin!
        const fm = fishCols[i % fishCols.length];
        const fb = sph(0.085, x, z0 + 0.73, -0.6, fm); fb.scale.set(0.65, 0.55, 2.2); fb.rotation.x = 0.22;
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.12, 3), fm);
        tail.position.set(x, z0 + 0.7, -0.4); tail.rotation.x = -Math.PI / 2 + 0.22; g.add(tail);
        if (i % 2 === 0) cyl(0.04, 0.04, 0.025, x - 0.1, z0 + 0.74, -0.52, lemon, 10);
      }
    }
  } else if (tpl === 'hairdresser' || tpl === 'kinki') {
    // CHIC AMSTERDAM KAPPER / KINKI KAPPERS: 3 realistic reflective mirrors (makeMirrorTex!), brass/oak frames,
    // leather barber chairs (bold hot-magenta for Kinki Kappers!), hair-product wall & barber pole!
    const isKinki = tpl === 'kinki';
    addPendants([-hw * 0.55, 0, hw * 0.55], isKinki ? 0xffe4f0 : 0xffe8c0, isKinki ? 0xff98c8 : 0xffcc80, isKinki ? 0xd81868 : 0x242220);
    const chairCols = [0x7a1f2b, 0x8c5630, 0x3a5a48, 0x1e2024];
    const chair = M(isKinki ? 0xd81868 : chairCols[vi]), chrome = M(0xc8ccd0);
    const mirMat = new THREE.MeshBasicMaterial({ map: makeMirrorTex() });
    const bottles = [M(0xd44234), M(0x3a8268), M(0xe6b834), M(0x4a6aa0), M(0xe88ca4)];
    for (const sx of [-hw * 0.56, 0, hw * 0.56]) {
      box(0.68, 1.18, 0.06, sx, z0 + 1.18, -1.68, M(0xc8a248));
      const mm = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 1.08), mirMat);
      mm.position.set(sx, z0 + 1.18, -1.64); g.add(mm);
      box(0.7, 0.06, 0.32, sx, z0 + 0.56, -1.5, M(0x48382c));
      for (let b = -1; b <= 1; b++) cyl(0.025, 0.025, 0.14, sx + b * 0.12, z0 + 0.66, -1.48, bottles[(b + 3) % bottles.length], 8);
      cyl(0.2, 0.22, 0.05, sx, z0 + 0.03, -0.82, chrome);
      cyl(0.038, 0.038, 0.4, sx, z0 + 0.24, -0.82, chrome);
      box(0.44, 0.1, 0.42, sx, z0 + 0.48, -0.82, chair);
      box(0.44, 0.52, 0.09, sx, z0 + 0.76, -0.62, chair);
    }
    // Rolling stainless/black salon tool trolley + hairdryer stand beside chairs!
    box(0.36, 0.76, 0.34, hw * 0.82, z0 + 0.38, -0.92, M(0x242628));
    for (let b = -1; b <= 1; b++) cyl(0.028, 0.028, 0.15, hw * 0.82 + b * 0.09, z0 + 0.84, -0.92, bottles[b + 2], 8);
    addPlant(-hw * 0.84, z0, -0.56, 0.85);
  } else if (tpl === 'beautySalon') {
    // SERENE AMSTERDAM BEAUTY & NAIL SPA (completely distinct from Hairdresser!):
    // Pastel rainbow nail-polish wall rack, warm facial/spa treatment bed with white linen & folded towel roll,
    // marble manicure desk with glowing table lamp & twin blush velvet stools, 'BEAUTY & SPA' menu & botanical greenery!
    addPendants([-hw * 0.5, hw * 0.5], 0xfff0dc, 0xffd8b4, 0xd8a888);
    const blush = M([0xc8888c, 0x6c947e, 0xd4b278, 0xb86c58][vi]), linen = M(0xf8f4ee), gold = M(0xd8b458), oak = M(0x9a7858);
    const polishes = [M(0xe85a8c), M(0xd83448), M(0xf2a8b8), M(0xc86898), M(0xe88a68), M(0xa868b8), M(0xf4d8c8)];
    addBoard(hw * 0.86, 0.46, -hw * 0.44, z0 + 1.44, -1.7, 'BEAUTY & NAIL SPA', [['MANICURE GEL', '€35'], ['FACIAL TREATMENT', '€65'], ['BROW & LASH', '€28']], '#4a3638', '#faf2ee', '#d88c94');
    // Back-right illuminated nail-polish & skincare bottle wall rack (3 tiers of colourful tiny bottles!)
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.86 + r * 0.28;
      box(hw * 0.88, 0.03, 0.18, hw * 0.44, sy, -1.64, oak);
      for (let i = 0, x = hw * 0.08; x <= hw * 0.8; x += 0.12, i++) {
        cyl(0.024, 0.028, 0.1, x, sy + 0.06, -1.62, polishes[(i + r * 2) % polishes.length], 8);
        cyl(0.012, 0.012, 0.05, x, sy + 0.13, -1.62, M(0x222020), 6);
      }
    }
    // Foreground-left: plush white-linen spa facial treatment bed with blush throw & rolled towels!
    box(1.12, 0.44, 0.62, -hw * 0.4, z0 + 0.36, -0.78, linen);
    for (const lx of [-0.46, 0.46]) for (const lz of [-0.24, 0.24]) cyl(0.025, 0.02, 0.22, -hw * 0.4 + lx, z0 + 0.11, -0.78 + lz, oak, 8);
    box(0.38, 0.08, 0.64, -hw * 0.16, z0 + 0.6, -0.78, blush);
    cyl(0.07, 0.07, 0.36, -hw * 0.72, z0 + 0.62, -0.78, linen, 10).rotation.x = Math.PI / 2;
    // Foreground-right: sleek marble manicure desk with glowing table lamp & twin velvet stools!
    box(0.76, 0.05, 0.44, hw * 0.36, z0 + 0.72, -0.6, linen);
    for (const lx of [-0.32, 0.32]) box(0.035, 0.72, 0.38, hw * 0.36 + lx, z0 + 0.36, -0.6, gold);
    cyl(0.07, 0.09, 0.2, hw * 0.56, z0 + 0.84, -0.6, M(0xfff0c8, 0xffd280, 0.85), 10);
    for (const sx of [hw * 0.14, hw * 0.56]) {
      cyl(0.16, 0.16, 0.08, sx, z0 + 0.46, -0.28, blush, 12);
      cyl(0.025, 0.025, 0.44, sx, z0 + 0.22, -0.28, gold, 8);
    }
    addPlant(hw * 0.82, z0, -0.64, 0.9);
  } else if (tpl === 'tattoo') {
    // GRITTY AMSTERDAM TATTOO STUDIO (100% distinct from Hairdresser — ZERO vanity mirrors or shampoo!):
    // Framed flash-art poster wall grid, glowing crimson neon bar & studio sign, reclined black leather tattoo chair
    // with headrest, armrests & rolling artist stool, glowing studio ring lamp, and rolling red ink & machine trolley!
    addPendants([-hw * 0.54, hw * 0.54], 0xffb898, 0xff6848, 0x181618);
    const leather = M(0x1c1a1c), chrome = M(0xc8ced4), redNeon = M(0xff2848, 0xff1c3c, 0.98), frameDark = M(0x161618);
    // Glowing neon ceiling accent bar + center framed flash-art wall + 4 flanking framed flash prints
    cyl(0.022, 0.022, hw * 1.65, 0, z1 - 0.18, -1.68, redNeon, 8).rotation.z = Math.PI / 2;
    box(hw * 0.98, 0.86, 0.04, 0, z0 + 1.38, -1.72, frameDark);
    const flashMesh = new THREE.Mesh(new THREE.PlaneGeometry(hw * 0.9, 0.78), new THREE.MeshBasicMaterial({ map: makeFlashWallTex() }));
    flashMesh.position.set(0, z0 + 1.38, -1.692); g.add(flashMesh);
    for (const [fi, fx] of [-hw * 0.72, hw * 0.72].entries()) {
      for (const [ri, fy] of [z0 + 1.12, z0 + 1.6].entries()) {
        box(0.32, 0.38, 0.03, fx, fy, -1.72, frameDark);
        const fp = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.31), new THREE.MeshBasicMaterial({ map: (fi + ri) % 2 === 0 ? makeFlashWallTex() : makeVintagePosterTex(fi + ri) }));
        fp.position.set(fx, fy, -1.698); g.add(fp);
      }
    }
    addBoard(hw * 0.84, 0.34, -hw * 0.44, z0 + 0.62, -1.68, 'TATTOO & PIERCING', [['WALK-INS WELCOME', 'CUSTOM']], '#161214', '#f8ecec', '#e82848');
    // Foreground-left/center: black leather reclining tattoo chair with headrest, armrests & rolling artist stool
    const tx = -hw * 0.22, tz = -0.68;
    cyl(0.28, 0.3, 0.06, tx, z0 + 0.03, tz, chrome, 14);
    cyl(0.055, 0.055, 0.42, tx, z0 + 0.24, tz, chrome, 10);
    box(0.56, 0.14, 0.92, tx, z0 + 0.5, tz, leather);
    const back = box(0.54, 0.56, 0.14, tx, z0 + 0.78, tz - 0.42, leather); back.rotation.x = -0.45;
    const head = box(0.32, 0.14, 0.1, tx, z0 + 1.0, tz - 0.58, leather); head.rotation.x = -0.45;
    const foot = box(0.5, 0.34, 0.1, tx, z0 + 0.38, tz + 0.48, leather); foot.rotation.x = 0.55;
    for (const ax of [-0.3, 0.3]) box(0.08, 0.08, 0.42, tx + ax, z0 + 0.61, tz - 0.08, leather);
    // Adjustable artist armrest tripod + rolling artist stool
    cyl(0.02, 0.02, 0.66, tx + 0.48, z0 + 0.33, tz + 0.22, chrome, 8);
    box(0.28, 0.07, 0.16, tx + 0.48, z0 + 0.68, tz + 0.22, leather);
    cyl(0.16, 0.18, 0.04, -hw * 0.68, z0 + 0.02, -1.04, chrome, 10);
    cyl(0.025, 0.025, 0.44, -hw * 0.68, z0 + 0.24, -1.04, chrome, 8);
    cyl(0.15, 0.15, 0.06, -hw * 0.68, z0 + 0.48, -1.04, leather, 12);
    // Glowing LED studio ring lamp angled beside chair
    const rx = tx + 0.38, rz = tz - 0.36;
    cyl(0.14, 0.16, 0.03, rx, z0 + 0.015, rz, M(0x1a1a1c), 10);
    cyl(0.018, 0.018, 1.38, rx, z0 + 0.7, rz, M(0x222428), 8);
    const ringBack = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 8, 14), frameDark);
    ringBack.position.set(rx, z0 + 1.44, rz - 0.012); g.add(ringBack);
    const ringLed = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.018, 8, 14), M(0xfff6e8, 0xffe8d0, 0.95));
    ringLed.position.set(rx, z0 + 1.44, rz + 0.008); g.add(ringLed);
    // Foreground-right: red-and-steel rolling tattoo artist ink cart stocked with colourful pigment bottles & power supply!
    box(0.56, 0.66, 0.42, hw * 0.56, z0 + 0.39, -0.64, M(0xb82028));
    for (const cx of [-0.22, 0.22]) for (const cz of [-0.15, 0.15]) cyl(0.028, 0.028, 0.06, hw * 0.56 + cx, z0 + 0.03, -0.64 + cz, chrome, 8);
    for (let d = 0; d < 3; d++) box(0.46, 0.022, 0.02, hw * 0.56, z0 + 0.24 + d * 0.16, -0.42, chrome);
    box(0.58, 0.04, 0.44, hw * 0.56, z0 + 0.74, -0.64, chrome);
    box(0.16, 0.08, 0.14, hw * 0.68, z0 + 0.8, -0.74, M(0x222428));
    box(0.05, 0.025, 0.015, hw * 0.68, z0 + 0.8, -0.662, redNeon);
    const inks = [M(0x181818), M(0xd82828), M(0x288c48), M(0xf2c218), M(0x2468c8)];
    for (let i = 0; i < 5; i++) cyl(0.024, 0.026, 0.12, hw * 0.56 - 0.18 + i * 0.09, z0 + 0.82, -0.58, inks[i], 8);
  } else if (tpl === 'cosmetics' || tpl === 'rituals') {
    // LUXURY COSMETICS (Rituals, Douglas, Kiehl's): moody dark charcoal sanctuary, warm amber backlit shelves, dark slate sink & slender blossom branches!
    addPendants([-hw * 0.45, hw * 0.45], 0xffd898, 0xffb250, 0x1a1816);
    const glow = M(0x3a2a1c, 0x9c6628, 0.52), shelf = M(0x201c1a), slate = M(0x343230);
    const flacons = [M(0xd8a848), M(0xa8384c), M(0x2e5842), M(0xe8d8bc), M(0x223858), M(0x9c6028)];
    box(hw * 1.9, 1.48, 0.06, 0, z0 + 0.86, -1.7, glow);
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.36 + r * 0.42;
      box(hw * 1.88, 0.04, 0.3, 0, sy, -1.54, shelf);
      for (let i = 0, x = -hw * 0.8; x <= hw * 0.8; x += 0.22, i++) {
        cyl(0.042, 0.046, 0.18 + (i % 2) * 0.06, x, sy + 0.12, -1.5, flacons[(i + r * 2) % flacons.length], 10);
      }
    }
    // Dark slate Rituals water-island sink + glowing candles
    box(hw * 1.25, 0.68, 0.58, -hw * 0.14, z0 + 0.34, -0.58, slate);
    cyl(0.22, 0.18, 0.14, -hw * 0.14, z0 + 0.72, -0.58, M(0x22201e), 14);
    for (let i = 0, x = -hw * 0.58; x <= hw * 0.3; x += 0.28, i++) cyl(0.036, 0.04, 0.16, x, z0 + 0.76, -0.56, flacons[i % flacons.length], 8);
    // Slender sculpted cherry-blossom branches in dark stoneware vase (NO pink spheres!)
    cyl(0.11, 0.09, 0.34, hw * 0.72, z0 + 0.17, -0.62, M(0x1c1a18), 10);
    for (const a of [-0.3, 0.05, 0.35]) {
      const br = cyl(0.012, 0.018, 0.72, hw * 0.72 + Math.sin(a) * 0.18, z0 + 0.64, -0.62, M(0x3a2820), 6);
      br.rotation.z = -a;
      for (let b = 0; b < 4; b++) sph(0.035, hw * 0.72 + Math.sin(a) * (0.14 + b * 0.08), z0 + 0.52 + b * 0.13, -0.6 + (b % 2) * 0.04, M(0xf2b4c4));
    }
  } else if (tpl === 'optician' || tpl === 'opticien') {
    // BRIGHT SCANDINAVIAN/AMSTERDAM OPTICIAN (Ace & Tate, Pearle, Eye Wish, Hans Anders):
    // Warm alabaster walls, backlit oak eyewear shelves with actual double-lens 3D glasses, framed Snellen eye chart (E / FP / TOZ),
    // large round backlit try-on mirror, oak consultation table with tabletop vanity mirror, eyewear tray & chairs!
    addPendants([-hw * 0.56, 0, hw * 0.56], 0xfff4dc, 0xffe4a8, 0x26282c);
    const oak = M(0x9a744c), frameCols = [M(0x22201e), M(0x7c4620), M(0xd8a840), M(0x284e78), M(0x8c2c34)];
    const addGlasses = (x: number, y: number, z: number, col: Mat, s = 1) => {
      for (const lx of [-0.055 * s, 0.055 * s]) {
        const r = new THREE.Mesh(new THREE.TorusGeometry(0.042 * s, 0.01 * s, 6, 12), col);
        r.position.set(x + lx, y, z); g.add(r);
      }
      box(0.03 * s, 0.012 * s, 0.012 * s, x, y + 0.008 * s, z, col); // bridge
    };
    // Framed Snellen eye chart on back-left wall (unmistakable optician cue!)
    addBoard(0.66, 0.86, -hw * 0.68, z0 + 1.24, -1.7, 'E', [['F   P', ''], ['T  O  Z', ''], ['L P E D', ''], ['P E C F D', '']], '#faf8f2', '#1c1c1e', '#287a78');
    // Backlit oak eyewear display wall with 4 tiers of actual double-lens 3D eyeglasses
    box(hw * 1.18, 1.38, 0.06, hw * 0.04, z0 + 0.96, -1.7, M(0xf8f4ec, 0xfff8e8, 0.35));
    for (let r = 0; r < 4; r++) {
      const sy = z0 + 0.4 + r * 0.32;
      box(hw * 1.16, 0.03, 0.2, hw * 0.04, sy, -1.58, oak);
      for (let i = 0, x = -hw * 0.42; x <= hw * 0.5; x += 0.28, i++) {
        addGlasses(x, sy + 0.075, -1.52, frameCols[(i + r * 2) % frameCols.length], 1.15);
      }
    }
    // Large round illuminated brass try-on mirror on back-right wall
    cyl(0.34, 0.34, 0.04, hw * 0.72, z0 + 1.22, -1.68, M(0xc8a248), 20).rotation.x = Math.PI / 2;
    cyl(0.31, 0.31, 0.05, hw * 0.72, z0 + 1.22, -1.67, M(0xd8ecf4, 0xeef8ff, 0.42), 20).rotation.x = Math.PI / 2;
    // Oak try-on consultation table + velvet presentation tray with 3D glasses + tabletop mirror + 2 chairs!
    box(hw * 1.28, 0.05, 0.56, -hw * 0.1, z0 + 0.72, -0.62, oak);
    for (const lx of [-hw * 0.68, hw * 0.48]) box(0.05, 0.72, 0.48, lx, z0 + 0.36, -0.62, oak);
    box(0.56, 0.03, 0.32, -hw * 0.26, z0 + 0.76, -0.62, M(0xeae4da));
    for (let i = 0; i < 3; i++) addGlasses(-hw * 0.42 + i * 0.16, z0 + 0.81, -0.62, frameCols[i], 0.95);
    // Tabletop round vanity mirror
    cyl(0.08, 0.08, 0.02, hw * 0.26, z0 + 0.76, -0.6, M(0xc8a248), 12);
    cyl(0.11, 0.11, 0.02, hw * 0.26, z0 + 0.92, -0.6, M(0xd8ecf4, 0xeef8ff, 0.38), 14).rotation.x = Math.PI / 2.2;
    addPlant(hw * 0.72, z0, -0.58, 0.95);
  } else if (tpl === 'jeweller') {
    // LUXURY AMSTERDAM JEWELLER: warm champagne-spotlighted dark velvet shadowbox niches,
    // sculptural black velvet necklace busts & ring cones with gleaming gold/diamond accents (NO Pearle white columns!),
    // and a brass-trimmed glass watch & ring showcase!
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xfff0c4, 0xffd274, 0xd4aa42);
    const gold = M(0xe8be4c, 0xd8a830, 0.35), gem = M(0xdcf4ff, 0xc8ecff, 0.75), velvet = M(0x161a24), brass = M(0xc8a040), niche = M(0x2e2822, 0x8a6428, 0.32);
    // 3 warm brass-framed shadowbox display niches recessed into the back navy wall
    for (const cx of [-hw * 0.62, 0, hw * 0.62]) {
      box(0.58, 0.74, 0.08, cx, z0 + 1.24, -1.68, brass);
      box(0.5, 0.66, 0.1, cx, z0 + 1.24, -1.66, niche);
      // Sculpted velvet necklace bust + gleaming gold necklace!
      cyl(0.04, 0.12, 0.28, cx, z0 + 1.12, -1.56, velvet, 10);
      const neck = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.014, 6, 14), gold);
      neck.position.set(cx, z0 + 1.16, -1.49); g.add(neck);
      sph(0.028, cx, z0 + 1.09, -1.48, gem);
    }
    // Foreground: sleek dark walnut & brass glass jewellery showcase with velvet ring/watch trays + 2 tall glass pedestals!
    box(hw * 1.48, 0.64, 0.54, 0, z0 + 0.32, -0.6, M(0x2a2420));
    box(hw * 1.5, 0.04, 0.56, 0, z0 + 0.65, -0.6, brass);
    const vit = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.44, 0.34, 0.48), new THREE.MeshLambertMaterial({ color: 0xf4f8fc, transparent: true, opacity: 0.3 }));
    vit.position.set(0, z0 + 0.84, -0.6); g.add(vit);
    for (let i = 0, x = -hw * 0.54; x <= hw * 0.54; x += 0.36, i++) {
      box(0.22, 0.04, 0.24, x, z0 + 0.69, -0.6, velvet);
      if (i % 2 === 0) {
        // Gold ring standing on velvet cone with sparkling diamond
        cyl(0.015, 0.04, 0.1, x, z0 + 0.75, -0.6, velvet, 8);
        const rg = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 6, 12), gold);
        rg.position.set(x, z0 + 0.78, -0.6); g.add(rg);
        sph(0.018, x, z0 + 0.81, -0.6, gem);
      } else {
        // Luxury watch on dark velvet pillow
        cyl(0.045, 0.045, 0.08, x, z0 + 0.75, -0.6, gold, 10).rotation.z = Math.PI / 2;
      }
    }
  } else if (tpl === 'books' || tpl === 'bruna' || tpl === 'bestseller') {
    // Authentic Amsterdam boekhandel (Athenaeum, Scheltema, Van Rossum, De Kookboekhandel):
    // bright cream plaster walls, natural birch/oak & painted Dutch-green/cream bookcases, crisp window display tables
    // with face-out literature & art books — zero dark Western-saloon timber paneling!
    const bkLayout = tpl === 'books' || tpl === 'bestseller' ? vi : 0;
    const shadeCols = [0x1e382e, 0x24364c, 0x5c222a, 0xd8c8a8];
    const boardCols = ['#1e382e', '#24364c', '#542028', '#282c30'];
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xfff2d0, 0xffd888, shadeCols[vi]);
    const shelfMat = M([0xc8a87c, 0xefe9dc, 0xb89668, 0xd6c2a0][vi], 0, 0, 0.52, 0.04);
    const trimMat = M([0x223a30, 0x2a3e54, 0x56222a, 0x303438][vi], 0, 0, 0.56, 0.05);
    const spines = [0, 1, 2, 3].map((si) => new THREE.MeshStandardMaterial({ map: makeBookSpineTex(si), roughness: 0.65, metalness: 0.08 }));
    addBoard(hw * 1.04, 0.3, 0, z1 - 0.32, -1.68, 'BOEKHANDEL • LITERATUUR', [['FICTIE • KUNST • REIZEN', '']], boardCols[vi], '#f6f0e4', '#d8b464');
    // Bright floor-to-ceiling Dutch bookcases with slim painted uprights and natural-oak shelves
    for (const px of [-hw * 0.92, -hw * 0.3, hw * 0.3, hw * 0.92]) box(0.04, 1.5, 0.36, px, z0 + 0.77, -1.5, trimMat);
    for (let r = 0; r < 4; r++) {
      const sy = z0 + 0.22 + r * 0.34;
      box(hw * 1.84, 0.036, 0.3, 0, sy, -1.52, shelfMat);
      for (let i = 0, x = -hw * 0.82; x <= hw * 0.82; x += 0.135, i++) {
        const bh = 0.19 + ((i * 5 + r * 3) % 4) * 0.028;
        box(0.098, bh, 0.22, x, sy + 0.02 + bh / 2, -1.48, spines[(i + r * 2 + vi) % spines.length]);
      }
    }
    if (bkLayout === 1) {
      // Layout B: Sunlit Dutch reading corner + neat book display plinth
      box(0.62, 0.32, 0.54, -hw * 0.56, z0 + 0.2, -0.72, M(0x2e4a5e));
      box(0.62, 0.46, 0.14, -hw * 0.56, z0 + 0.56, -0.92, M(0x2e4a5e));
      cyl(0.018, 0.018, 1.32, -hw * 0.84, z0 + 0.66, -0.82, M(0xd8b458, 0, 0, 0.22, 0.85), 8);
      cyl(0.12, 0.17, 0.22, -hw * 0.84, z0 + 1.32, -0.82, M(0xfff4d6, 0xffdc90, 0.88), 10);
      box(0.76, 0.52, 0.46, hw * 0.44, z0 + 0.26, -0.64, shelfMat);
      for (let s = 0; s < 3; s++) box(0.24, 0.055, 0.3, hw * 0.28 + s * 0.18, z0 + 0.55 + (s % 2) * 0.055, -0.62, spines[(s + 2) % spines.length]);
    } else if (bkLayout === 2) {
      // Layout C: Indie art-book & architecture shop with clean birch angled face-out cover display table
      box(hw * 1.44, 0.48, 0.54, -hw * 0.06, z0 + 0.24, -0.64, shelfMat);
      for (let i = 0, x = -hw * 0.62; x <= hw * 0.48; x += 0.36, i++) {
        const cv = box(0.26, 0.34, 0.03, x, z0 + 0.64, -0.64, spines[(i * 2 + 1) % spines.length]);
        cv.rotation.x = -0.28;
      }
    } else if (bkLayout === 3) {
      // Layout D: Classic canal-house bookshop with slim birch library ladder & curated window book table
      for (const ox of [-0.14, 0.14]) { const rl = box(0.032, 1.62, 0.036, -hw * 0.38 + ox, z0 + 0.82, -1.22, shelfMat); rl.rotation.x = -0.18; }
      for (let st = 0; st < 5; st++) box(0.28, 0.028, 0.036, -hw * 0.38, z0 + 0.26 + st * 0.3, -1.16 - st * 0.04, shelfMat);
      box(hw * 0.86, 0.54, 0.52, hw * 0.34, z0 + 0.27, -0.64, shelfMat);
      for (let i = 0; i < 3; i++) {
        for (let s = 0; s < 2 + (i % 2); s++) box(0.22, 0.05, 0.3, hw * 0.08 + i * 0.26, z0 + 0.57 + s * 0.055, -0.62, spines[(s + i * 2) % spines.length]);
      }
    } else {
      // Layout A: Signature Dutch boekhandel display table with stacked & face-out new releases + brass reading lamp
      box(hw * 1.38, 0.05, 0.62, -hw * 0.08, z0 + 0.68, -0.64, shelfMat);
      for (const lx of [-hw * 0.7, hw * 0.54]) {
        box(0.045, 0.66, 0.045, lx, z0 + 0.33, -0.38, trimMat);
        box(0.045, 0.66, 0.045, lx, z0 + 0.33, -0.9, trimMat);
      }
      for (let i = 0, x = -hw * 0.56; x <= hw * 0.32; x += 0.28, i++) {
        for (let s = 0; s < (i % 2 === 0 ? 3 : 2); s++) box(0.22, 0.048, 0.3, x, z0 + 0.73 + s * 0.052, -0.62, spines[(i + s) % spines.length]);
      }
      cyl(0.065, 0.075, 0.03, hw * 0.44, z0 + 0.72, -0.64, M(0xd8b458), 10);
      cyl(0.014, 0.014, 0.26, hw * 0.44, z0 + 0.86, -0.64, M(0xd8b458), 8);
      box(0.2, 0.085, 0.12, hw * 0.44, z0 + 1.0, -0.64, M(0x1f6e44, 0x2e9858, 0.55));
    }
  } else if (tpl === 'souvenir') {
    // ICONIC AMSTERDAM SOUVENIR SHOP (100% distinct from Books!):
    // 'AMSTERDAM SOUVENIRS' Dutch tricolour header, shelves of Delft-blue ceramic plates & canal houses,
    // bright yellow wooden clogs (klompen!), wooden tulip bunches, miniature windmill, and spinning postcard carousel!
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xfff6e0, 0xffe4b0, 0x1e5ca8);
    const delft = M(0x1e5ca8), white = M(0xf6f4ee), clog = M(0xf4c418), red = M(0xd62428), oak = M(0x8a643c);
    addBoard(hw * 1.18, 0.36, 0, z1 - 0.36, -1.68, 'AMSTERDAM SOUVENIRS', [['KLOMPEN • DELFTS BLAUW • TULPEN', 'I ♥ AMS']], '#c82428', '#ffffff', '#1e5ca8');
    // Back-left shelves: Delft-blue ceramic decorative plates & miniature Dutch canal houses!
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.3 + r * 0.38;
      box(hw * 1.88, 0.04, 0.32, 0, sy, -1.52, white);
      for (let i = 0, x = -hw * 0.82; x <= hw * 0.82; x += 0.28, i++) {
        if (r === 2) {
          // Delft-blue decorative plates standing upright!
          cyl(0.11, 0.11, 0.025, x, sy + 0.13, -1.5, i % 2 === 0 ? delft : white, 14).rotation.x = Math.PI / 2;
          cyl(0.06, 0.06, 0.03, x, sy + 0.13, -1.49, i % 2 === 0 ? white : delft, 10).rotation.x = Math.PI / 2;
        } else if (r === 1) {
          // Bright yellow Dutch wooden clogs (klompen!) lined up in pairs!
          const cl = sph(0.08, x, sy + 0.08, -1.48, clog); cl.scale.set(0.8, 0.7, 1.9);
          box(0.06, 0.05, 0.06, x, sy + 0.11, -1.52, red);
        } else {
          // Miniature Delft-blue & white Amsterdam canal houses!
          box(0.14, 0.22, 0.14, x, sy + 0.13, -1.48, i % 2 === 0 ? delft : white);
          const roof = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.1, 4), i % 2 === 0 ? white : delft);
          roof.position.set(x, sy + 0.28, -1.48); roof.rotation.y = Math.PI / 4; g.add(roof);
        }
      }
    }
    // Foreground-left: wooden souvenir table with miniature Dutch windmill + wooden tulip bucket!
    box(hw * 0.96, 0.48, 0.56, -hw * 0.32, z0 + 0.24, -0.58, oak);
    // Miniature Dutch windmill with crossed sails!
    cyl(0.09, 0.15, 0.42, -hw * 0.56, z0 + 0.69, -0.58, delft, 8);
    for (const a of [0.6, 2.17]) {
      const sail = box(0.46, 0.05, 0.02, -hw * 0.56, z0 + 0.78, -0.46, white); sail.rotation.z = a;
    }
    // Bucket of bright red/yellow/orange Dutch wooden tulips!
    cyl(0.13, 0.1, 0.24, -hw * 0.08, z0 + 0.6, -0.58, delft, 10);
    const tCols = [red, clog, M(0xf07820), M(0xe85a8c)];
    for (let t = 0; t < 6; t++) {
      const a = (t / 6) * Math.PI * 2;
      sph(0.045, -hw * 0.08 + Math.cos(a) * 0.08, z0 + 0.8 + (t % 2) * 0.05, -0.58 + Math.sin(a) * 0.06, tCols[t % tCols.length]);
    }
    // Foreground-right: tall spinning metal postcard & fridge-magnet carousel rack!
    cyl(0.16, 0.18, 0.04, hw * 0.54, z0 + 0.02, -0.56, M(0x3a3e44), 10);
    cyl(0.025, 0.025, 1.38, hw * 0.54, z0 + 0.7, -0.56, M(0xc8ced4), 8);
    for (let tier = 0; tier < 3; tier++) {
      for (const ox of [-0.12, 0.12]) {
        box(0.16, 0.22, 0.03, hw * 0.54 + ox, z0 + 0.54 + tier * 0.3, -0.44, [delft, red, clog, white][(tier + (ox > 0 ? 1 : 0)) % 4]);
      }
    }
  } else if (tpl === 'tobacco' || tpl === 'primera' || tpl === 'cigo' || tpl === 'smartshop') {
    // CLASSIC DUTCH TABAK / PRIMERA / CIGO (calibrated to 2025 pano 1223264266!):
    const isPrim = tpl === 'primera', isCigo = tpl === 'cigo';
    addPendants([-hw * 0.5, hw * 0.5], 0xffe4b0, 0xffc670, isPrim ? 0x00529c : 0x2c3e58);
    const mahog = M(isPrim ? 0x00529c : 0x4a2c1a), cedar = M(0xa67442), brass = M(0xc8a248), navy = M(0x243854);
    addBoard(hw * 1.18, 0.36, 0, z1 - 0.36, -1.68, isPrim ? 'PRIMERA • KAARTEN & LOTERIJ' : isCigo ? 'CIGO • TABAK & ATM' : 'TABAK • KRANTEN • LOTERIJ', [['STAATSLOTERIJ • POSTNL • KRANTEN', '']], isPrim ? '#00529c' : '#1e2c40', '#f4efe2', '#f4c418');
    // Back-left: dark mahogany glass-front cigar humidor stocked with cedar cigar boxes!
    box(hw * 0.88, 1.24, 0.36, -hw * 0.48, z0 + 0.64, -1.52, mahog);
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.28 + r * 0.34;
      for (let i = 0, x = -hw * 0.76; x <= -hw * 0.2; x += 0.26, i++) {
        box(0.2, 0.14, 0.18, x, sy + 0.08, -1.42, i % 2 === 0 ? cedar : M(0x7c4624));
        box(0.21, 0.03, 0.19, x, sy + 0.1, -1.42, brass);
      }
    }
    // Back-right: clean behind-counter cigarette/tobacco wall dispenser grid (neutral matte packs)
    box(hw * 0.88, 1.24, 0.28, hw * 0.48, z0 + 0.64, -1.54, M(0x3a3e44));
    for (let r = 0; r < 4; r++) {
      const sy = z0 + 0.24 + r * 0.28;
      for (let i = 0, x = hw * 0.14; x <= hw * 0.82; x += 0.16, i++) {
        box(0.11, 0.18, 0.08, x, sy + 0.09, -1.39, [M(0xc83228), M(0x285a98), M(0xd8b858), M(0xe8e4dc)][(i + r) % 4]);
      }
    }
    // Foreground-left: glass-top counter with lottery scratchcard display & POS register
    box(hw * 0.96, 0.74, 0.52, -hw * 0.36, z0 + 0.37, -0.64, mahog);
    box(hw * 1.0, 0.05, 0.56, -hw * 0.36, z0 + 0.76, -0.64, M(0xeae4da));
    box(0.36, 0.14, 0.28, -hw * 0.54, z0 + 0.86, -0.62, M(0xf4c420)); // lottery scratchcards
    box(0.28, 0.22, 0.22, -hw * 0.12, z0 + 0.9, -0.64, M(0x222428)); // register
    // Foreground-right: slanted magazine stand (or bright PostNL parcel & greeting-card spinner for Primera!)
    if (isPrim) {
      // Primera signature orange PostNL parcel pickup & spinning greeting-card tower (separates Primera from Cigo!)
      box(0.54, 0.72, 0.44, hw * 0.56, z0 + 0.36, -0.64, M(0xec6608));
      box(0.32, 0.24, 0.28, hw * 0.56, z0 + 0.84, -0.64, M(0xc8a068)); // PostNL parcel box
      cyl(0.025, 0.025, 1.32, hw * 0.14, z0 + 0.66, -0.58, M(0xc8ced4), 8);
      const cards = [M(0xe85a8c), M(0xf4c420), M(0x2884c8), M(0x4ca858)];
      for (let tier = 0; tier < 3; tier++) {
        for (const ox of [-0.1, 0.1]) box(0.14, 0.18, 0.03, hw * 0.14 + ox, z0 + 0.52 + tier * 0.28, -0.46, cards[(tier + (ox > 0 ? 1 : 0)) % 4]);
      }
    } else {
      box(hw * 0.72, 0.92, 0.44, hw * 0.52, z0 + 0.46, -0.62, navy);
      const mags = [M(0xd8342c), M(0xf4c420), M(0x2884c8), M(0x4ca858), M(0xf4f0e8), M(0xe86898)];
      for (let r = 0; r < 3; r++) {
        for (let i = 0; i < 3; i++) {
          const mg = box(0.18, 0.24, 0.03, hw * 0.3 + i * 0.22, z0 + 0.32 + r * 0.28, -0.38 - r * 0.06, mags[(i + r * 2) % mags.length]);
          mg.rotation.x = -0.22;
        }
      }
    }
  } else if (tpl === 'bike') {
    // AUTHENTIC AMSTERDAM BIKE SHOP (Het Zwarte Fietsenplan, De Stadsfiets):
    // Detailed 3D Dutch omafietsen (slanted tubes, hubs, fenders, chain guard, rear rack, front crate, headlamp, leather saddle, swept handlebars),
    // wall-mounted display bike, packed accessory wall (helmets, panniers, tires), red mechanic tool chest, floor pump & workshop sign!
    addPendants([-hw * 0.58, 0, hw * 0.58], 0xfff0c8, 0xffd480, 0x202226);
    const tire = M(0x161618), rim = M(0x9ca2a8), saddle = M(0x7c4620), chrome = M(0xc8ced4), crateWood = M(0xb88c52);
    const isBlackShop = (active?.id || '').toLowerCase().includes('zwarte');
    const frameCols = isBlackShop ? [M(0x18181a), M(0x222226), M(0x1b2420), M(0x282624)] : [M(0x1f3a54), M(0x8a242a), M(0x285434), M(0x1a1a1c)];

    const addOmafiets = (bx: number, by: number, bz: number, yaw: number, fc: Mat, withCrate = false) => {
      const bg = new THREE.Group();
      bg.position.set(bx, by, bz); bg.rotation.y = yaw;
      const add = (mesh: MeshNode, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => { mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz); bg.add(mesh); return mesh; };
      // Two wheels with rims, hubs & fenders
      for (const wx of [-0.46, 0.46]) {
        add(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.032, 8, 20), tire), wx, 0.32, 0);
        add(new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.014, 6, 16), rim), wx, 0.32, 0);
        add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 8), chrome), wx, 0.32, 0, Math.PI / 2);
        // Half-arch mudguard fender over top of wheel
        add(new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.018, 6, 12, Math.PI * 0.85), fc), wx, 0.32, 0, 0, 0, Math.PI * 0.08);
      }
      // Angled Dutch omafiets frame tubes (seat tube, down tube, head tube, stays) + enclosed chain guard
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 6), fc), -0.16, 0.56, 0, 0, 0, 0.24);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.66, 6), fc), 0.14, 0.5, 0, 0, 0, -0.78);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.56, 6), fc), 0.38, 0.58, 0, 0, 0, 0.28);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.44, 6), fc), -0.32, 0.48, 0, 0, 0, -0.68);
      add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.05), fc), -0.26, 0.32, 0.02); // classic Dutch chain guard
      // Rear luggage rack + leather saddle + chrome swept handlebars + headlamp
      add(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.025, 0.14), fc), -0.46, 0.68, 0);
      add(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.15), saddle), -0.24, 0.88, 0);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.46, 6), chrome), 0.3, 0.94, 0, Math.PI / 2);
      add(new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), M(0xffe8a0, 0xffd060, 0.6)), 0.52, 0.72, 0);
      // Optional wooden front transport crate!
      if (withCrate) add(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.34), crateWood), 0.52, 0.78, 0);
      g.add(bg);
    };

    // Workshop sign + slatted accessory pegboard wall
    addBoard(hw * 0.96, 0.38, -hw * 0.32, z0 + 1.56, -1.7, 'FIETSEN & REPARATIE', [['OMAFIETSEN • E-BIKES', 'SERVICE']], '#1c2024', '#f4efe6', '#e6a828');
    // Helmet shelf on back-right wall (2 rows of colourful bike helmets + pannier bags!)
    const helmetCols = [M(0x22262c), M(0xc83228), M(0x2a6498), M(0x3a6e44), M(0xe6b428), M(0xe8e4dc)];
    for (let r = 0; r < 2; r++) {
      const sy = z0 + 1.12 + r * 0.36;
      box(hw * 0.88, 0.035, 0.26, hw * 0.48, sy, -1.58, M(0x52483e));
      for (let i = 0, x = hw * 0.12; x <= hw * 0.84; x += 0.24, i++) {
        const h = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), helmetCols[(i + r * 2) % helmetCols.length]);
        h.position.set(x, sy + 0.03, -1.54); g.add(h);
      }
    }
    // Red mechanic tool cabinet + floor pump + hanging spare tires on left wall
    box(0.66, 0.78, 0.42, -hw * 0.72, z0 + 0.39, -1.48, M(0xc82428));
    for (let d = 0; d < 4; d++) box(0.58, 0.02, 0.02, -hw * 0.72, z0 + 0.2 + d * 0.16, -1.26, chrome);
    cyl(0.025, 0.025, 0.56, -hw * 0.3, z0 + 0.28, -1.42, M(0xe6a828), 8);
    box(0.18, 0.025, 0.03, -hw * 0.3, z0 + 0.56, -1.42, M(0x1c1c1e));
    // Hero wall-mounted bike high on back-left brackets + 3 angled showroom Dutch omafietsen on the floor!
    addOmafiets(-hw * 0.18, z0 + 0.82, -1.52, 0, frameCols[0], false);
    addOmafiets(-hw * 0.56, z0, -0.68, 0.42, frameCols[1], true);
    addOmafiets(-hw * 0.02, z0, -0.78, 0.36, frameCols[0], false);
    addOmafiets(hw * 0.48, z0, -0.66, 0.42, frameCols[2], true);
  } else if (tpl === 'greengrocer') {
    // AUTHENTIC DUTCH GROENTEBOER (100% distinct from Florist — ZERO flower pots!):
    // 'VERSE GROENTE & FRUIT' chalkboard, 2-tier tilted wooden harvest crates overflowing with red apples, oranges,
    // yellow bananas, green broccoli/lettuce, carrots & tomatoes, plus hanging brass produce weighing scale!
    addPendants([-hw * 0.54, 0, hw * 0.54], 0xfff4d4, 0xffe098, 0x2c6e3c);
    const crateWood = M(0x9a7244), stand = M(0x6e4e2e), brass = M(0xd8b048);
    const fruits = [M(0xd42c24), M(0xf08818), M(0xf2cc24), M(0x429238), M(0x7cb43c), M(0xc83858)];
    addBoard(hw * 1.18, 0.36, 0, z1 - 0.36, -1.68, 'VERSE GROENTE & FRUIT', [['APPELS • SINAASAPPELS • VERS', 'DAGVERS']], '#1f462c', '#f6efe0', '#e8a828');
    // Back 2-tier slanted wooden harvest display rack packed with colourful produce crates!
    for (let tier = 0; tier < 2; tier++) {
      const sy = z0 + 0.44 + tier * 0.54, sz = -1.42 - tier * 0.12;
      box(hw * 1.88, 0.05, 0.44, 0, sy - 0.08, sz, stand);
      for (let i = 0, x = -hw * 0.72; x <= hw * 0.72; x += 0.48, i++) {
        const cr = box(0.42, 0.16, 0.38, x, sy, sz, crateWood); cr.rotation.x = 0.28;
        const fm = fruits[(i + tier * 3 + vi) % fruits.length];
        for (let px = -0.11; px <= 0.11; px += 0.11) {
          for (let pz = -0.07; pz <= 0.07; pz += 0.09) sph(0.058, x + px, sy + 0.1 + pz * 0.22, sz + pz, fm);
        }
      }
    }
    // Foreground tilted wooden market produce table + hanging brass balance scale!
    box(hw * 1.56, 0.48, 0.62, 0, z0 + 0.24, -0.58, stand);
    for (let i = 0, x = -hw * 0.58; x <= hw * 0.58; x += 0.38, i++) {
      const cr = box(0.34, 0.15, 0.42, x, z0 + 0.56, -0.56, crateWood); cr.rotation.x = 0.24;
      const fm = fruits[(i + 1 + vi) % fruits.length];
      for (let px = -0.08; px <= 0.08; px += 0.08) sph(0.056, x + px, z0 + 0.66, -0.56, fm);
    }
    // Hanging brass produce weighing scale pan on right
    cyl(0.01, 0.01, 0.52, hw * 0.62, z1 - 0.54, -0.62, brass, 6);
    cyl(0.15, 0.11, 0.05, hw * 0.62, z1 - 0.82, -0.62, brass, 12);
  } else if (tpl === 'florist' || tpl === 'sla') {
    // LUSH DUTCH BLOEMENWINKEL (distinct from Greengrocer!):
    // 'VERSE BLOEMEN' botanical sign, tiered zinc/galvanized flower buckets overflowing with multi-petal bouquets
    // (tulips, roses, sunflowers, hydrangeas), hanging fern baskets from ceiling, botanical wrapping table & tall leafy palms!
    addPendants([-hw * 0.52, hw * 0.52], 0xfff6dc, 0xffe6a8, 0x2e6440);
    const zinc = M(0x88929a), oak = M(0x7c5c3c), stem = M(0x3a6e34);
    const blooms = [M(0xe85a8c), M(0xf4c820), M(0xd62834), M(0x9a58c0), M(0xf6f0e4), M(0xf07c28)];
    const addBouquetBucket = (bx: number, by: number, bz: number, col: Mat, h = 0.32) => {
      cyl(0.12, 0.095, h, bx, by + h / 2, bz, zinc, 12);
      cyl(0.08, 0.07, 0.16, bx, by + h + 0.06, bz, stem, 8);
      for (let b = 0; b < 5; b++) {
        const a = (b / 5) * Math.PI * 2;
        sph(0.055, bx + Math.cos(a) * 0.075, by + h + 0.16 + (b % 2) * 0.04, bz + Math.sin(a) * 0.06, col);
      }
      sph(0.06, bx, by + h + 0.21, bz, col);
    };
    addBoard(hw * 1.06, 0.34, 0, z1 - 0.34, -1.68, 'VERSE BLOEMEN • PLANTEN', [['TULPEN • ROZEN • BOEKETTEN', 'VERS']], '#244832', '#f6f2e8', '#e87898');
    // Hanging greenery baskets suspended from the ceiling!
    for (const hx of [-hw * 0.56, 0, hw * 0.56]) {
      cyl(0.008, 0.008, 0.34, hx, z1 - 0.17, -1.12, M(0x3a3632), 6);
      cyl(0.13, 0.09, 0.12, hx, z1 - 0.38, -1.12, M(0xa8643c), 10);
      for (let f = 0; f < 5; f++) {
        const a = (f / 5) * Math.PI * 2;
        const fr = box(0.2, 0.03, 0.08, hx + Math.cos(a) * 0.12, z1 - 0.44, -1.12 + Math.sin(a) * 0.12, stem);
        fr.rotation.y = -a; fr.rotation.z = -0.55;
      }
    }
    // Back-wall tiered wooden flower ladder + lush potted palms
    box(hw * 1.48, 0.42, 0.42, 0, z0 + 0.21, -1.48, oak);
    for (let i = 0, x = -hw * 0.56; x <= hw * 0.56; x += 0.38, i++) addBouquetBucket(x, z0 + 0.42, -1.46, blooms[(i + vi) % blooms.length], 0.28);
    for (const px of [-hw * 0.8, hw * 0.8]) addPlant(px, z0, -1.36, 1.15);
    // Foreground stepped botanical flower bench with galvanized zinc buckets + kraft wrapping roll!
    box(hw * 1.46, 0.36, 0.58, -hw * 0.12, z0 + 0.18, -0.58, oak);
    for (let i = 0, x = -hw * 0.68; x <= hw * 0.42; x += 0.36, i++) addBouquetBucket(x, z0 + 0.36, -0.56, blooms[(i * 2 + vi) % blooms.length], 0.3);
    addPlant(hw * 0.72, z0, -0.56, 1.0);
  } else if (tpl === 'lingerie') {
    // LINGERIE BOUTIQUE (Superbra, Hunkemöller, Livera): blush/boudoir palette, rose-brass pendants,
    // two-piece lingerie bust forms along the window, illuminated lingerie alcove shelves & delicate hanger rails.
    const pal = [
      { rug: 0x9c5668, brass: 0xd4ae64, wood: 0x5c3e32, silk: [0xd46a88, 0x1e181c, 0x8e243c, 0xf2dfd8, 0xc88a98] },
      { rug: 0x38202c, brass: 0xd8b468, wood: 0x3c2824, silk: [0xa82848, 0x1a1418, 0xe8b4c4, 0xf4e8e4, 0x6a2038] },
      { rug: 0x7c4a58, brass: 0xc8a45c, wood: 0x72503e, silk: [0xf0dcd8, 0x9c324c, 0x241c22, 0xd888a0, 0xc8a278] },
      { rug: 0x5c2434, brass: 0xdab870, wood: 0x482c26, silk: [0xd85878, 0xf2e4de, 0x22181c, 0x8c1e38, 0xc89a70] },
    ][vi];
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xffe4dc, 0xffc4b8, 0x2a1c22);
    const brass = M(pal.brass, 0, 0, 0.24, 0.88), wood = M(pal.wood, 0, 0, 0.54, 0.05);
    const skin = M(0xe6ccb8), silk = pal.silk.map(c => M(c, 0, 0, 0.72, 0.06));
    box(hw * 1.45, 0.02, 1.05, -hw * 0.08, z0 + 0.015, -0.82, M(pal.rug));

    // Sculpted two-piece lingerie bust forms on brass pedestals in the foreground
    const addLingerieForm = (mx: number, mz: number, setMat: Mat, s = 0.95) => {
      cyl(0.16, 0.2, 0.04, mx, z0 + 0.02, mz, brass, 10);
      cyl(0.022, 0.022, 0.78 * s, mx, z0 + 0.39 * s, mz, brass, 8);
      // Lower hip + brief
      cyl(0.105 * s, 0.145 * s, 0.22 * s, mx, z0 + 0.86 * s, mz, setMat, 10);
      // Bare midriff waist
      cyl(0.095 * s, 0.105 * s, 0.22 * s, mx, z0 + 1.08 * s, mz, skin, 10);
      // Bust + bra band
      cyl(0.125 * s, 0.098 * s, 0.24 * s, mx, z0 + 1.31 * s, mz, setMat, 10);
      // Neck
      cyl(0.038 * s, 0.048 * s, 0.12 * s, mx, z0 + 1.49 * s, mz, skin, 8);
    };
    addLingerieForm(-hw * 0.56, -0.58, silk[0], 0.95);
    if (hw > 1.55) addLingerieForm(hw * 0.54, -0.62, silk[1], 0.92);
    if (hw > 2.05) addLingerieForm(-hw * 0.04, -0.64, silk[2], 0.98);

    // Back wall illuminated lingerie alcove shelves + delicate two-tier brass bra/slip rails
    box(hw * 1.88, 0.02, 0.03, 0, z1 - 0.36, -1.66, M(0xffe4dc, 0xffc8b8, 0.85));
    for (const [ri, sy] of [z0 + 1.56, z0 + 0.98].entries()) {
      box(hw * 1.72, 0.035, 0.3, 0, sy, -1.56, wood);
      for (const sx of [-hw * 0.78, hw * 0.78]) box(0.03, 0.56, 0.03, sx, sy - 0.28, -1.56, brass);
      cyl(0.015, 0.015, hw * 1.64, 0, sy - 0.08, -1.46, brass, 8).rotation.z = Math.PI / 2;
      for (let i = 0, x = -hw * 0.68; x <= hw * 0.68; x += 0.2, i++) {
        box(0.13, 0.26, 0.05, x, sy - 0.24, -1.46, silk[(i + ri * 2) % silk.length]);
      }
      // Folded satin gift boxes on the shelf top
      for (let i = 0, x = -hw * 0.58; x <= hw * 0.58; x += 0.36, i++) {
        box(0.24, 0.08, 0.2, x, sy + 0.06, -1.56, silk[(i + ri + 1) % silk.length]);
      }
    }
    // Foreground velvet ottoman / boudoir display bench
    box(0.76, 0.26, 0.42, hw * 0.04, z0 + 0.26, -1.04, M(pal.rug));
    for (const lx of [-0.3, 0.3]) box(0.035, 0.14, 0.34, hw * 0.04 + lx, z0 + 0.07, -1.04, brass);
  } else if (tpl === 'erotic') {
    // SEX SHOP / EROTIC BOUTIQUE: glowing neon transom tube, parted dark velvet privacy curtains,
    // backlit display vitrines with sleek gift boxes, and a corset-clad pedestal display in the window.
    const neonHex = [0xff4da6, 0xff2868, 0xd84dff, 0xff70a8][vi];
    const neon = M(neonHex, neonHex, 1.0);
    cyl(0.028, 0.028, hw * 1.84, 0, z1 - 0.12, -0.22, neon, 10).rotation.z = Math.PI / 2;
    const curt = M([0x281020, 0x3a0c18, 0x1e1030, 0x26161c][vi]);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 2; i++) cyl(0.12, 0.14, z1 - z0, side * (hw * 0.88 - i * 0.16), z0 + (z1 - z0) / 2, -0.32 - i * 0.05, curt, 10);
    }

    // Backlit wall vitrine shelves with glowing pink/violet strips and sleek boxes
    const noir = M(0x161418, 0, 0, 0.42, 0.12), chrome = M(0xc8ccd0, 0, 0, 0.2, 0.85);
    const items = [M(0xd82858), M(0x1c1820), M(0xe868a0), M(0xc8a048), M(0x782868)];
    box(hw * 1.66, 1.82, 0.06, 0, z0 + 0.91, -1.68, noir);
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.56 + r * 0.48;
      box(hw * 1.58, 0.03, 0.28, 0, sy, -1.54, noir);
      box(hw * 1.52, 0.015, 0.02, 0, sy + 0.38, -1.6, neon);
      for (let i = 0, x = -hw * 0.62; x <= hw * 0.62; x += 0.26, i++) {
        box(0.15, 0.22, 0.12, x, sy + 0.12, -1.54, items[(i + r * 2) % items.length]);
      }
    }

    // Foreground lacquer display pedestal + corset bust + glowing neon base ring
    const px = -hw * 0.18;
    box(0.46, 0.72, 0.46, px, z0 + 0.36, -0.68, noir);
    box(0.48, 0.03, 0.48, px, z0 + 0.73, -0.68, neon);
    cyl(0.022, 0.022, 0.22, px, z0 + 0.85, -0.68, chrome, 8);
    cyl(0.11, 0.14, 0.34, px, z0 + 1.12, -0.68, M(0x9c1838), 10);
    cyl(0.12, 0.095, 0.24, px, z0 + 1.38, -0.68, M(0x181418), 10);
    // Sleek glass-top counter on the right
    if (hw > 1.45) {
      box(0.72, 0.82, 0.46, hw * 0.44, z0 + 0.41, -0.84, noir);
      box(0.74, 0.04, 0.48, hw * 0.44, z0 + 0.84, -0.84, chrome);
      box(0.68, 0.02, 0.02, hw * 0.44, z0 + 0.78, -0.61, neon);
    }
  } else if (tpl === 'clothes' || tpl === 'boutique' || tpl === 'episode' || tpl === 'shoes' || tpl === 'vanharen' || tpl === 'secondHand' || tpl === 'kidsClothes') {
    // STYLISH AMSTERDAM BOUTIQUE / CLOTHING (deterministic per-shop palette & layout randomization across 30+ chains!):
    const id = String(active?.id || tpl || '').toLowerCase();
    let h = 2166136261;
    for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
    const seed = ((h >>> 0) + vi * 1337) >>> 0;
    const R = (n: number) => ((Math.imul(seed ^ (n * 2654435761), 2246822519) >>> 0) / 4294967296);

    // Brand-aware + seeded fashion palettes (5 distinct moods; variant 0..3 cycles layouts & palettes cleanly!)
    const palettes = [
      { wall: 0xebe3d6, rug: 0xd2c4ae, rail: 0xc8a248, wood: 0x8a6a4a, cloth: [0x2c3442, 0x9a3c36, 0xc8b496, 0x3a5244, 0x524842, 0xc88a48] }, // Warm Linen & Terracotta
      { wall: 0xf2f0ec, rug: 0x3a3a3e, rail: 0x202024, wood: 0x484440, cloth: [0x1c1e22, 0xe8e4dc, 0x7c7872, 0x2c323c, 0xc8b8a0, 0x424448] }, // Minimalist Monochrome
      { wall: 0xe6dfd4, rug: 0x4a5c72, rail: 0x282a2e, wood: 0x7c5432, cloth: [0x244674, 0x3a6498, 0x1c2c46, 0xb8864c, 0xd8cdb8, 0x7a3a2c] }, // Raw Indigo Denim & Tan
      { wall: 0xe8dcd4, rug: 0x8a5258, rail: 0xd4ae52, wood: 0x6c4c38, cloth: [0xd46a88, 0x7c2a44, 0xf0dcd8, 0x3a2834, 0xc89a68, 0xa84862] }, // Blush & Velvet
      { wall: 0xe6dec6, rug: 0xb87a38, rail: 0x2c3830, wood: 0x7a5834, cloth: [0xd89828, 0x2e6e5c, 0xb84428, 0x4a3868, 0xc8b278, 0x3a5c3a] }, // Eclectic Vintage
    ];
    const pal = vi > 0 ? palettes[((h >>> 0) + vi) % palettes.length]
      : /levi|g-star|timberland|america-today/.test(id) ? palettes[2]
      : /hunkemoller|victoria|mango|claudia/.test(id) ? palettes[3]
      : /episode|second|vintage|stach/.test(id) ? palettes[4]
      : /zara|uniqlo|hugo|cos|ace/.test(id) ? palettes[1]
      : palettes[seed % palettes.length];
    const layout = ((h >>> 0) + vi) % 4; // Guarantees Variants 1, 2, 3, 4 ALWAYS hit all 4 distinct layouts!

    addPendants([-hw * 0.5, 0, hw * 0.5], 0xffecc8, 0xffd28c, pal.rail === 0xc8a248 ? 0x262422 : pal.rail);
    const railMat = M(pal.rail, 0, 0, 0.22, 0.86), plinth = M(pal.wall, 0, 0, 0.55, 0.04), oak = M(pal.wood, 0, 0, 0.54, 0.05);
    const cloth = pal.cloth.map(c => M(c, 0, 0, 0.86, 0.0));
    box(hw * 1.45, 0.02, 1.05, -hw * 0.1, z0 + 0.015, -0.78, M(pal.rug));

    const addMannequin = (mx: number, my: number, mz: number, dressMat: Mat, s = 1) => {
      cyl(0.025, 0.025, 0.82 * s, mx, my + 0.41 * s, mz, oak, 8);
      cyl(0.18, 0.22, 0.04, mx, my + 0.02, mz, oak, 10);
      cyl(0.11 * s, 0.17 * s, 0.46 * s, mx, my + 0.92 * s, mz, dressMat, 10);
      cyl(0.12 * s, 0.09 * s, 0.34 * s, mx, my + 1.28 * s, mz, dressMat, 10);
      cyl(0.04, 0.05, 0.12, mx, my + 1.5 * s, mz, M(0xdfd4c2), 8);
    };

    if (tpl === 'shoes' || tpl === 'vanharen') {
      for (let r = 0; r < 4; r++) {
        const sy = z0 + 0.28 + r * 0.36;
        box(hw * 1.88, 0.04, 0.3, 0, sy, -1.52, oak);
        for (let i = 0, x = -hw * 0.78; x <= hw * 0.78; x += 0.34, i++) {
          box(0.22, 0.1, 0.1, x, sy + 0.07, -1.48, cloth[(i + r) % cloth.length]);
          box(0.1, 0.14, 0.1, x - 0.06, sy + 0.12, -1.48, cloth[(i + r) % cloth.length]);
        }
      }
      box(0.7, 0.42, 0.48, -hw * 0.3, z0 + 0.21, -0.56, plinth);
      box(0.24, 0.12, 0.11, -hw * 0.3, z0 + 0.48, -0.56, cloth[0]);
    } else {
      // Back wall folded knitwear oak shelves + brass/black garment rail with varied coat lengths
      for (let r = 0; r < 3; r++) {
        const sy = z0 + 0.42 + r * 0.38;
        box(hw * 1.76, 0.04, 0.28, -hw * 0.06, sy, -1.58, oak);
        for (let i = 0, x = -hw * 0.78; x <= hw * 0.64; x += 0.34, i++) {
          box(0.24, 0.07, 0.22, x, sy + 0.06, -1.56, cloth[(i + r * 2 + seed) % cloth.length]);
          box(0.22, 0.07, 0.2, x, sy + 0.14, -1.56, cloth[(i + r * 2 + 1 + seed) % cloth.length]);
        }
      }
      const railX = layout === 2 ? hw * 0.22 : -hw * 0.12;
      const railW = layout === 2 ? hw * 0.92 : hw * 1.32;
      box(railW, 0.035, 0.035, railX, z0 + 1.42, -1.14, railMat);
      box(0.035, 1.42, 0.035, railX - railW / 2, z0 + 0.71, -1.14, railMat);
      box(0.035, 1.42, 0.035, railX + railW / 2, z0 + 0.71, -1.14, railMat);
      for (let i = 0, x = railX - railW / 2 + 0.14; x <= railX + railW / 2 - 0.12; x += 0.22, i++) {
        const hgt = 0.66 + R(i + 11) * 0.28;
        cyl(0.055, 0.095, hgt, x, z0 + 1.36 - hgt / 2, -1.14, cloth[(i + seed) % cloth.length], 8);
      }

      if (layout === 0) {
        // Layout A: Twin mannequins flanking central handbag plinth + plant
        addMannequin(-hw * 0.52, z0, -0.56, cloth[0]);
        addMannequin(hw * 0.14, z0, -0.54, cloth[1]);
        box(0.54, 0.46, 0.42, -hw * 0.18, z0 + 0.23, -0.52, plinth);
        box(0.24, 0.18, 0.12, -hw * 0.18, z0 + 0.55, -0.52, M(0x7c4424));
        addPlant(hw * 0.68, z0, -0.58, 0.98);
      } else if (layout === 1) {
        // Layout B: Tall angled brass floor mirror (realistic silver-blue glass sheen!) + staggered mannequin duo + folded sweater pedestal
        const mir = box(0.54, 1.56, 0.05, -hw * 0.66, z0 + 0.78, -0.66, railMat); mir.rotation.y = 0.35;
        const mg = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 1.46), new THREE.MeshBasicMaterial({ map: makeMirrorTex() }));
        mg.position.set(-hw * 0.66 + 0.015, z0 + 0.78, -0.63); mg.rotation.y = 0.35; g.add(mg);
        addMannequin(-hw * 0.14, z0, -0.54, cloth[2]);
        addMannequin(hw * 0.34, z0, -0.68, cloth[3], 0.96);
        box(0.48, 0.38, 0.38, hw * 0.68, z0 + 0.19, -0.52, oak);
        box(0.26, 0.12, 0.22, hw * 0.68, z0 + 0.44, -0.52, cloth[4]);
      } else if (layout === 2) {
        // Layout C: Long blonde-oak folded-denim/knitwear display table + side mannequin + framed lookbook poster!
        addBoard(0.76, 0.96, -hw * 0.62, z0 + 1.24, -1.68, 'NEW COLLECTION', [['AUTUMN / WINTER', ''], ['DENIM & KNITS', '']], '#' + pal.cloth[0].toString(16).padStart(6, '0'), '#f6f2ea', '#' + pal.rail.toString(16).padStart(6, '0'));
        box(hw * 1.12, 0.64, 0.56, -hw * 0.18, z0 + 0.32, -0.6, oak);
        for (let i = 0, x = -hw * 0.58; x <= hw * 0.22; x += 0.36, i++) {
          for (let s = 0; s < 3; s++) box(0.26, 0.065, 0.24, x, z0 + 0.68 + s * 0.07, -0.58, cloth[(i + s) % cloth.length]);
        }
        addMannequin(hw * 0.54, z0, -0.56, cloth[0]);
      } else {
        // Layout D: Stepped two-tier runway podium with staggered mannequins + leather boots + leafy plant!
        box(hw * 1.24, 0.24, 0.64, -hw * 0.16, z0 + 0.12, -0.58, plinth);
        box(hw * 0.56, 0.18, 0.54, -hw * 0.44, z0 + 0.33, -0.6, oak);
        addMannequin(-hw * 0.44, z0 + 0.42, -0.6, cloth[1], 0.92);
        addMannequin(hw * 0.16, z0 + 0.24, -0.56, cloth[4], 0.96);
        addPlant(hw * 0.68, z0, -0.58, 1.0);
      }
    }
  } else return false;
  return true;
}
