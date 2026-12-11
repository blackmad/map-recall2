// Shop interiors, part 1 of 4 (lane shop-interiors-20261211): build3DInteriorModels's archetype branches
// from public/canal-drive/shopfronts.html, ported mechanically onto the recorder (THREE is ir.ts's IR_THREE).
// Archetypes here: duck, wakuli, saladBar, bagels, organic, candy, salsaShop, wokToWalk, joeJuice, simonLevelt, anneMax, cafe, thrift, minimarket, breakfastClub, bistro, coffeeshop, brownBar, zuivelhoeve, amsterdamCheese, cheese, febo, kruidvat.

import type { InteriorCtx } from './ctx.js';
import type { Mat } from './ir.js';
import { makeBoardTex, makeMirrorTex, makeVintagePosterTex, makePersianRugTex, makePaintingTex } from './tex.js';

export function interiorPart1(c: InteriorCtx): boolean {
  const { THREE, g, M, box, cyl, sph, addPendants, addPlant, addBoard, addDuck, tpl, vi, hw, z0, z1, active } = c;
  if (tpl === 'duck') {
    addPendants([-hw * 0.45, hw * 0.45], 0xfff4d0, 0xffe090, 0x262626);
    const wood = M(0xd8ccb8), shelf = M(0xf4efe6);
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.32 + r * 0.42;
      box(hw * 1.88, 0.04, 0.36, 0, sy, -1.45, shelf);
      const cols = [0xf6c915, 0xf6c915, 0xf6c915, 0x2a6fb0, 0x222222, 0xe85a8c];
      for (let x = -hw * 0.8; x <= hw * 0.8; x += 0.34) {
        addDuck(x, sy + 0.02, -1.42, 0.72, cols[Math.abs(Math.round(x * 7 + r * 3)) % cols.length]);
      }
    }
    box(hw * 1.5, 0.24, 0.55, 0, z0 + 0.12, -0.58, wood);
    addDuck(-hw * 0.42, z0 + 0.24, -0.55, 1.45, 0xf6c915);
    addDuck(0, z0 + 0.24, -0.52, 1.75, 0xf6c915);
    addDuck(hw * 0.42, z0 + 0.24, -0.55, 1.35, 0x2a6fb0);
  } else if (tpl === 'wakuli') {
    // LIGHT, AIRY WAKULI SPECIALTY COFFEE BAR: pale birch bar, warm-white walls, bright Wakuli yellow/blue coffee-bag display,
    // sleek espresso machine, light oak stools, readable menu & airy green foliage!
    addPendants([-hw * 0.56, 0, hw * 0.56], 0xfff4d8, 0xffe098, 0xf4d218);
    const birch = M(0xd8bc90), barTop = M(0xf4efe6), chrome = M(0xd8dde2);
    const bags = [M(0xf4d218), M(0x1654c8), M(0xe87a24), M(0xf4d218), M(0xe84a68), M(0x3ca058)];
    addBoard(hw * 0.88, 0.52, -hw * 0.36, z0 + 1.4, -1.7, 'WAKULI COFFEE', [['ESPRESSO', '€3.20'], ['FLAT WHITE', '€4.00'], ['OAT LATTE', '€4.40'], ['BEANS 250G', '€9.95']], '#1654c8', '#ffffff', '#f4d218');
    for (let r = 0; r < 2; r++) {
      const sy = z0 + 1.08 + r * 0.36;
      box(hw * 0.96, 0.04, 0.26, hw * 0.38, sy, -1.62, birch);
      for (let i = 0, x = hw * 0.02; x <= hw * 0.78; x += 0.16, i++) box(0.11, 0.2, 0.12, x, sy + 0.12, -1.6, bags[(i + r * 3) % bags.length]);
    }
    box(hw * 1.65, 0.86, 0.52, -hw * 0.08, z0 + 0.43, -1.22, birch);
    box(hw * 1.7, 0.06, 0.6, -hw * 0.08, z0 + 0.88, -1.22, barTop);
    box(0.56, 0.36, 0.34, -hw * 0.42, z0 + 1.09, -1.24, chrome);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xe8f4fa, transparent: true, opacity: 0.42 }));
    dome.position.set(hw * 0.28, z0 + 0.92, -1.18); g.add(dome);
    cyl(0.15, 0.15, 0.05, hw * 0.28, z0 + 0.94, -1.18, M(0xd2923c));
    for (const tx of [-hw * 0.46, hw * 0.16]) {
      cyl(0.28, 0.28, 0.04, tx, z0 + 0.68, -0.58, birch);
      cyl(0.03, 0.03, 0.66, tx, z0 + 0.34, -0.58, M(0x3a3a3c));
      cyl(0.04, 0.035, 0.07, tx + 0.08, z0 + 0.74, -0.56, M(0xf4d218));
      for (const side of [-1, 1]) {
        cyl(0.15, 0.15, 0.04, tx + side * 0.34, z0 + 0.46, -0.58, birch, 10);
        cyl(0.025, 0.025, 0.46, tx + side * 0.34, z0 + 0.23, -0.58, M(0x4a4a4c), 8);
      }
    }
    addPlant(hw * 0.72, z0, -0.62, 0.95);
  } else if (tpl === 'saladBar') {
    // AMSTERDAM SLA ORGANIC SALAD BAR: crisp white & sage-green subway tile aesthetic, pale birch counter,
    // long glass chilled salad bar with 10+ colourful fresh ingredient bowls, juice bottles & hanging greenery!
    addPendants([-hw * 0.56, 0, hw * 0.56], 0xf8fff2, 0xe4f8d8, 0x4c7a52);
    const birch = M(0xd8bc90), white = M(0xf6f6f2), steel = M(0xc8ced4);
    const greens = [M(0x4a943c), M(0x78b848), M(0xd83834), M(0xe89028), M(0x9c3254), M(0xf2d038), M(0x387a38)];
    addBoard(hw * 1.18, 0.48, -hw * 0.12, z0 + 1.44, -1.7, 'SLA — ORGANIC SALADS', [['GREEN GODDESS BOWL', '€12.50'], ['MEDITERRANEAN FALAFEL', '€13.00'], ['COLD-PRESSED JUICE', '€4.95']], '#284632', '#f4f6f0', '#78b858');
    // Back chilled juice & kombucha shelf
    box(hw * 1.8, 0.04, 0.28, 0, z0 + 1.02, -1.56, birch);
    for (let i = 0, x = -hw * 0.74; x <= hw * 0.74; x += 0.18, i++) cyl(0.04, 0.042, 0.2, x, z0 + 1.14, -1.52, greens[i % greens.length], 8);
    // Long birch & white marble chilled salad bar with clear glass sneeze guard + 10 stainless ingredient bowls!
    box(hw * 1.66, 0.68, 0.66, -hw * 0.08, z0 + 0.34, -0.62, birch);
    box(hw * 1.7, 0.05, 0.7, -hw * 0.08, z0 + 0.7, -0.62, white);
    const sCase = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.6, 0.38, 0.56), new THREE.MeshLambertMaterial({ color: 0xe6f6fa, transparent: true, opacity: 0.32 }));
    sCase.position.set(-hw * 0.08, z0 + 0.91, -0.62); g.add(sCase);
    for (let i = 0, x = -hw * 0.74; x <= hw * 0.56; x += 0.26, i++) {
      cyl(0.11, 0.09, 0.08, x, z0 + 0.75, -0.62, steel, 10);
      const mound = sph(0.095, x, z0 + 0.8, -0.62, greens[i % greens.length]); mound.scale.set(1.0, 0.55, 1.0);
    }
    addPlant(hw * 0.72, z0, -0.56, 1.05);
  } else if (tpl === 'bagels') {
    // BAGELS & BEANS (distinct from Wakuli!): warm cream/oak cafe, glass bagel display vitrine, wooden chairs & tables, bagel menu!
    addPendants([-hw * 0.56, 0, hw * 0.56], 0xffdc98, 0xffb858, 0x3b2c22);
    const oak = M(0x6e4a2c), cream = M(0xefe6d6), brass = M(0xe2b254, 0xffbe55, 0.7);
    addBoard(hw * 0.92, 0.52, -hw * 0.36, z0 + 1.42, -1.72, 'BAGELS & COFFEE', [['EVERYTHING BAGEL', '€4.50'], ['CREAM CHEESE', '€5.90'], ['SMOKED SALMON', '€8.50'], ['MATCHA LATTE', '€4.60']], '#242220', '#f4ede0', '#b8682c');
    // Back coffee bar + glass bagel showcase packed with golden 3D bagels!
    box(hw * 1.68, 0.78, 0.54, -hw * 0.08, z0 + 0.39, -1.24, oak);
    box(hw * 1.72, 0.05, 0.58, -hw * 0.08, z0 + 0.8, -1.24, cream);
    const bCase = new THREE.Mesh(new THREE.BoxGeometry(hw * 0.9, 0.38, 0.46), new THREE.MeshLambertMaterial({ color: 0xe6f2f8, transparent: true, opacity: 0.32 }));
    bCase.position.set(hw * 0.28, z0 + 1.0, -1.22); g.add(bCase);
    for (let i = 0, x = -hw * 0.06; x <= hw * 0.62; x += 0.2, i++) {
      const bg = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.03, 8, 12), i % 2 === 0 ? M(0xc88438) : M(0xa66224));
      bg.rotation.x = Math.PI / 2.2; bg.position.set(x, z0 + 0.88, -1.2); g.add(bg);
    }
    box(0.48, 0.34, 0.32, -hw * 0.54, z0 + 1.0, -1.24, M(0xc8ced4));
    // Warm wooden tables WITH chairs tucked around them + ceramic mugs
    for (const tx of [-hw * 0.46, hw * 0.24]) {
      box(0.56, 0.04, 0.5, tx, z0 + 0.68, -0.56, oak);
      cyl(0.035, 0.035, 0.66, tx, z0 + 0.34, -0.56, M(0x22201e));
      cyl(0.04, 0.035, 0.07, tx - 0.1, z0 + 0.74, -0.54, cream);
      cyl(0.04, 0.055, 0.12, tx + 0.12, z0 + 0.76, -0.56, brass);
      for (const side of [-1, 1]) {
        box(0.28, 0.04, 0.28, tx + side * 0.38, z0 + 0.42, -0.56, oak);
        box(0.04, 0.42, 0.28, tx + side * 0.5, z0 + 0.64, -0.56, oak);
      }
    }
  } else if (tpl === 'organic') {
    // EKOPLAZA / ODIN ORGANIC MARKET (distinct from AH!): warm natural timber racks, kraft paper bags, chalkboard 'BIOLOGISCH' sign, wooden harvest crates!
    addPendants([-hw * 0.56, 0, hw * 0.56], 0xffecc0, 0xffd284, 0x3b5838);
    const oak = M(0x8a643c), kraft = [M(0xc49c68), M(0x528044), M(0xd8b882), M(0xb85838), M(0xe6d4a8)];
    const produce = [M(0xc83226), M(0x4a9436), M(0xf08c20), M(0xe8c428), M(0x6e9e38)];
    addBoard(hw * 1.1, 0.34, 0, z1 - 0.38, -1.68, '100% BIOLOGISCH', [['VERSE GROENTE & FRUIT', 'LOKAAL']], '#223426', '#f2ece0', '#48884c');
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.3 + r * 0.38;
      box(hw * 1.9, 0.04, 0.34, 0, sy, -1.52, oak);
      for (let i = 0, x = -hw * 0.82; x <= hw * 0.82; x += 0.22, i++) {
        box(0.15, 0.24, 0.14, x, sy + 0.14, -1.48, kraft[(i + r * 2) % kraft.length]);
      }
    }
    // Natural wooden harvest display tables with tilted wooden veg crates
    box(hw * 1.48, 0.46, 0.58, 0, z0 + 0.23, -0.58, M(0x745230));
    for (let i = 0, x = -hw * 0.58; x <= hw * 0.58; x += 0.38, i++) {
      const cr = box(0.34, 0.15, 0.4, x, z0 + 0.54, -0.56, oak); cr.rotation.x = 0.24;
      const pMat = produce[i % produce.length];
      for (let px = -0.09; px <= 0.09; px += 0.09) sph(0.055, x + px, z0 + 0.63, -0.56, pMat);
    }
  } else if (tpl === 'candy') {
    // JAMIN BRIGHT JOYFUL CANDY SHOP: bright pastel pink walls, glowing lights, acrylic candy scoop bins & giant swirly lollipops!
    addPendants([-hw * 0.55, 0, hw * 0.55], 0xfff8e8, 0xffe4b8, 0xe84a8a);
    const candy = [M(0xe83878), M(0xf4c828), M(0x38b4e8), M(0x4cc458), M(0xf07828), M(0xa858d8)];
    addBoard(hw * 1.0, 0.36, 0, z1 - 0.38, -1.68, 'SCHEPSNOEP & CHOCOLADE', [['MIX YOUR OWN CANDY', '€1.99/100g']], '#d83278', '#ffffff', '#f6c828');
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.3 + r * 0.38;
      box(hw * 1.9, 0.04, 0.34, 0, sy, -1.52, M(0xffffff));
      for (let i = 0, x = -hw * 0.82; x <= hw * 0.82; x += 0.22, i++) {
        box(0.18, 0.24, 0.22, x, sy + 0.14, -1.48, candy[(i + r * 2) % candy.length]);
      }
    }
    box(hw * 1.56, 0.58, 0.58, 0, z0 + 0.29, -0.58, M(0xf8e8f0));
    box(hw * 1.58, 0.06, 0.6, 0, z0 + 0.6, -0.58, M(0xe84a8a));
    // Giant colourful display lollipops standing on the counter!
    for (let i = 0, x = -hw * 0.56; x <= hw * 0.56; x += 0.36, i++) {
      cyl(0.014, 0.014, 0.34, x, z0 + 0.78, -0.56, M(0xf4f0ea), 6);
      cyl(0.11, 0.11, 0.035, x, z0 + 0.96, -0.56, candy[i % candy.length], 14).rotation.x = Math.PI / 2;
    }
  } else if (tpl === 'salsaShop') {
    // REAL AMSTERDAM SALSA SHOP (calibrated to 2025 pano 2817508007 — matte black + vibrant coral-red Mexican burrito bar!):
    addPendants([-hw * 0.52, 0, hw * 0.52], 0xffcc88, 0xff9840, 0xe04838);
    const coral = M(0xe04838), dark = M(0x222022), steel = M(0xc8ced4);
    cyl(0.02, 0.02, hw * 1.4, 0, z1 - 0.16, -1.68, M(0xff3838, 0xff2828, 0.95), 8).rotation.z = Math.PI / 2;
    addBoard(hw * 1.18, 0.46, -hw * 0.1, z0 + 1.44, -1.68, 'SALSA SHOP • MEXICAN', [['BURRITOS • TACOS • BOWLS', 'FRESH'], ['GUACAMOLE • SALSA', 'SPICY']], '#1c181a', '#ffffff', '#e04838');
    box(hw * 1.66, 0.68, 0.6, -hw * 0.06, z0 + 0.34, -0.62, coral);
    box(hw * 1.7, 0.05, 0.64, -hw * 0.06, z0 + 0.7, -0.62, steel);
    const sCase = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.56, 0.36, 0.52), new THREE.MeshLambertMaterial({ color: 0xfff4ec, transparent: true, opacity: 0.3 }));
    sCase.position.set(-hw * 0.06, z0 + 0.89, -0.62); g.add(sCase);
    const salsas = [M(0x52a840), M(0xd83224), M(0xf4c820), M(0xf4efe6), M(0x7c3e24), M(0xe87828)];
    for (let i = 0, x = -hw * 0.72; x <= hw * 0.56; x += 0.26, i++) {
      box(0.22, 0.05, 0.32, x, z0 + 0.74, -0.62, steel);
      sph(0.09, x, z0 + 0.78, -0.62, salsas[i % salsas.length]).scale.set(1.0, 0.55, 1.2);
    }
  } else if (tpl === 'wokToWalk') {
    // REAL AMSTERDAM WOK TO WALK (calibrated to 2025 pano 4781226468 — hot magenta & black open-flame wok bar!):
    addPendants([-hw * 0.52, 0, hw * 0.52], 0xffd0e4, 0xff78a8, 0xe01868);
    const pink = M(0xe01868), dark = M(0x1c1a1e), steel = M(0xc8ced4), flame = M(0xff6818, 0xff4810, 0.96);
    cyl(0.022, 0.022, hw * 1.5, 0, z1 - 0.16, -1.68, M(0xff2878, 0xff1868, 0.95), 8).rotation.z = Math.PI / 2;
    addBoard(hw * 1.22, 0.48, -hw * 0.08, z0 + 1.44, -1.68, 'WOK TO WALK • 3 STEPS', [['1. BASE NOODLES / RICE', '€7.95'], ['2. FAVORITES & VEGGIES', '+€2.25'], ['3. SAUCES (TOKYO / BALI)', 'HOT']], '#18161a', '#ffffff', '#e01868');
    // Open stainless wok-kitchen hood with glowing wok burners & black iron woks!
    box(hw * 1.56, 0.26, 0.52, -hw * 0.1, z0 + 1.02, -1.36, steel);
    box(hw * 1.62, 0.72, 0.58, -hw * 0.08, z0 + 0.36, -0.64, dark);
    box(hw * 1.66, 0.05, 0.62, -hw * 0.08, z0 + 0.74, -0.64, steel);
    box(hw * 1.62, 0.14, 0.6, -hw * 0.08, z0 + 0.16, -0.64, pink);
    for (const wx of [-hw * 0.52, -hw * 0.12]) {
      cyl(0.18, 0.12, 0.08, wx, z0 + 0.8, -0.64, dark, 12);
      sph(0.09, wx, z0 + 0.86, -0.64, flame).scale.set(0.9, 0.6, 0.9);
    }
    // Stacked iconic white-and-pink takeaway noodle boxes on right end of counter!
    for (let i = 0; i < 4; i++) {
      box(0.16, 0.16, 0.16, hw * 0.34 + (i % 2) * 0.2, z0 + 0.84 + Math.floor(i / 2) * 0.17, -0.62, M(0xf6f4f0));
      box(0.165, 0.05, 0.165, hw * 0.34 + (i % 2) * 0.2, z0 + 0.84 + Math.floor(i / 2) * 0.17, -0.62, pink);
    }
  } else if (tpl === 'joeJuice') {
    // REAL AMSTERDAM JOE & THE JUICE (matte black + iconic blush-pink juice & panini bar — ZERO Starbucks clone!):
    addPendants([-hw * 0.54, 0, hw * 0.54], 0xffd0dc, 0xff98b8, 0x1c1a1c);
    const pink = M(0xf498b8), dark = M(0x1c1a1c), steel = M(0xc8ced4);
    cyl(0.02, 0.02, hw * 1.4, 0, z1 - 0.16, -1.68, M(0xff88b0, 0xff6898, 0.9), 8).rotation.z = Math.PI / 2;
    addBoard(hw * 1.18, 0.48, -hw * 0.1, z0 + 1.44, -1.68, 'JOE & THE JUICE', [['TUNACADO SANDWICH', '€9.50'], ['POWER SHAKE • GREEN', '€7.50'], ['GINGER SHOT', '€3.50']], '#181618', '#ffffff', '#f498b8');
    // Matte-black juice counter with pink LED under-trim, stainless blenders, panini press & overflowing fruit bowls!
    box(hw * 1.66, 0.74, 0.6, -hw * 0.06, z0 + 0.37, -0.66, dark);
    box(hw * 1.7, 0.05, 0.64, -hw * 0.06, z0 + 0.76, -0.66, steel);
    box(hw * 1.66, 0.07, 0.62, -hw * 0.06, z0 + 0.68, -0.66, pink);
    // 3 upright juice blenders with colourful smoothies inside!
    for (const [bi, bx] of [-hw * 0.56, -hw * 0.28, 0].entries()) {
      box(0.14, 0.14, 0.14, bx, z0 + 0.84, -0.66, dark);
      cyl(0.065, 0.055, 0.24, bx, z0 + 1.02, -0.66, [M(0x4ca848), M(0xf06888), M(0xf49820)][bi], 10);
    }
    // Panini grill + overflowing fresh fruit bowls (oranges, strawberries, limes) on right!
    box(0.32, 0.14, 0.26, hw * 0.34, z0 + 0.84, -0.66, steel);
    const fruits = [M(0xf08818), M(0xd82c34), M(0x52a838)];
    for (let i = 0; i < 3; i++) {
      const fx = hw * 0.58 + (i - 1) * 0.18;
      cyl(0.1, 0.07, 0.08, fx, z0 + 0.82, -0.58, M(0x282628), 10);
      sph(0.075, fx, z0 + 0.88, -0.58, fruits[i]);
    }
    // Pink-cushioned high barstools along the back-right lounge wall
    for (const sx of [-hw * 0.44, hw * 0.18]) {
      cyl(0.14, 0.14, 0.06, sx, z0 + 0.56, -0.22, pink, 10);
      cyl(0.024, 0.024, 0.54, sx, z0 + 0.28, -0.22, dark, 8);
    }
  } else if (tpl === 'simonLevelt') {
    // REAL AMSTERDAM SIMON LÉVELT (historic coffee-bean & loose-tea specialty retail apothecary — ZERO sit-down bistro clone!):
    addPendants([-hw * 0.54, 0, hw * 0.54], 0xffd890, 0xffb450, 0x3a2418);
    const mahog = M(0x4a2c18), copper = M(0xc87838), burlap = M(0xb89668), gold = M(0xe8b848);
    const tins = [M(0xc82c24), M(0x285a38), M(0x1e4c8a), M(0xe8b028), M(0x7c3868), M(0xd86c28)];
    addBoard(hw * 1.18, 0.34, 0, z1 - 0.34, -1.68, 'SIMON LÉVELT • KOFFIE & THEE', [['VERSE BONEN • LOSSE THEE', 'SINDS 1826']], '#3a2418', '#f6ecd8', '#e8b848');
    // Floor-to-ceiling mahogany apothecary shelves packed with colourful loose-tea tins & copper coffee hoppers!
    for (let r = 0; r < 4; r++) {
      const sy = z0 + 0.24 + r * 0.34;
      box(hw * 1.9, 0.035, 0.32, 0, sy, -1.52, mahog);
      for (let i = 0, x = -hw * 0.82; x <= hw * 0.82; x += 0.22, i++) {
        if (r === 1 && i % 2 === 0) cyl(0.08, 0.065, 0.26, x, sy + 0.15, -1.48, copper, 10); // copper coffee-bean dispenser!
        else {
          box(0.15, 0.22, 0.15, x, sy + 0.13, -1.48, tins[(i + r * 2) % tins.length]);
          box(0.11, 0.07, 0.16, x, sy + 0.14, -1.48, gold); // gold tea-tin label!
        }
      }
    }
    // Foreground-left: folded burlap coffee-bean sacks brimming with roasted coffee beans!
    for (const [si, sx] of [-hw * 0.64, -hw * 0.3].entries()) {
      cyl(0.2, 0.18, 0.44, sx, z0 + 0.22, -0.58, burlap, 12);
      sph(0.16, sx, z0 + 0.45, -0.58, si === 0 ? M(0x3a2012) : M(0x52301a)).scale.set(1.0, 0.5, 1.0);
    }
    // Foreground-right: mahogany retail counter with antique brass coffee grinder & kraft bean bags!
    box(hw * 1.02, 0.72, 0.54, hw * 0.32, z0 + 0.36, -0.62, mahog);
    box(hw * 1.06, 0.05, 0.58, hw * 0.32, z0 + 0.74, -0.62, M(0x8a643c));
    cyl(0.09, 0.11, 0.26, hw * 0.12, z0 + 0.88, -0.6, copper, 10); // brass coffee grinder!
    cyl(0.12, 0.04, 0.12, hw * 0.12, z0 + 1.06, -0.6, gold, 10); // grinder funnel hopper!
    for (let i = 0; i < 3; i++) box(0.12, 0.22, 0.09, hw * 0.42 + i * 0.16, z0 + 0.87, -0.6, burlap);
  } else if (tpl === 'anneMax') {
    // REAL AMSTERDAM ANNE&MAX (sunlit organic brunch & bakery living room — distinct from Starbucks!):
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xfff4d4, 0xffdc98, 0xd8c8a8);
    const oak = M(0xb89262), sage = M(0x7c9874), cream = M(0xf6f0e4);
    addBoard(hw * 1.02, 0.44, -hw * 0.28, z0 + 1.46, -1.7, 'ANNE&MAX • HUISKAMER', [['ONTBIJT VOOR TWEE', '€24.50'], ['HIGH TEA • TAART', 'VERS']], '#2c2e30', '#f6f2e8', '#8ca878');
    // Back sunlit oak bakery & tea counter with 2-tier cake stands & woven bread baskets!
    box(hw * 1.72, 0.76, 0.54, -hw * 0.04, z0 + 0.38, -1.24, oak);
    box(hw * 1.76, 0.05, 0.58, -hw * 0.04, z0 + 0.78, -1.24, cream);
    for (const cx of [-hw * 0.42, hw * 0.08, hw * 0.48]) {
      cyl(0.15, 0.15, 0.025, cx, z0 + 0.9, -1.22, cream, 12);
      cyl(0.03, 0.05, 0.1, cx, z0 + 0.84, -1.22, cream, 8);
      cyl(0.11, 0.11, 0.09, cx, z0 + 0.96, -1.22, cx < 0 ? M(0xe89868) : M(0x6e4228), 10);
    }
    // Foreground long communal pale-oak brunch table with ceramic teapots, breakfast plates & sage-green cushions!
    box(hw * 1.38, 0.06, 0.58, -hw * 0.08, z0 + 0.72, -0.58, oak);
    for (const lx of [-hw * 0.7, hw * 0.54]) box(0.05, 0.72, 0.5, lx, z0 + 0.36, -0.58, oak);
    for (const px of [-hw * 0.46, -hw * 0.08, hw * 0.3]) {
      cyl(0.09, 0.08, 0.02, px, z0 + 0.76, -0.58, cream, 12);
      box(0.28, 0.06, 0.28, px, z0 + 0.44, -0.26, sage); // sage brunch chairs!
    }
    cyl(0.06, 0.08, 0.14, -hw * 0.26, z0 + 0.82, -0.58, M(0xd87a48), 10); // teapot
    addPlant(hw * 0.74, z0, -0.6, 1.0);
  } else if (tpl === 'cafe' || tpl === 'coffeeBar' || tpl === 'starbucks' || tpl === 'pancake') {
    // COSY SPECIALTY COFFEE BAR (4 distinct generative layouts for generic cafés; Starbucks keeps Layout 0!)
    const cLayout = tpl === 'starbucks' ? 0 : vi;
    addPendants([-hw * 0.58, 0, hw * 0.58], 0xffd284, 0xffaa44, [0x2c221a, 0x3a483c, 0xc8a248, 0x1e2228][cLayout]);
    const walnut = M([0x4a2e1b, 0x8a643c, 0x3a2c24, 0x5c3e26][cLayout], 0, 0, 0.58, 0.05), barTop = M([0x7c5434, 0xf2ece2, 0x9a744c, 0xc8a472][cLayout], 0, 0, 0.42, 0.06), chrome = M(0xc8ced4, 0, 0, 0.2, 0.88), brass = M(0xe2b254, 0xffbe55, 0.35, 0.22, 0.85);
    const isWakuli = (active?.id || '').toLowerCase().includes('wakuli');
    const bags = isWakuli ? [M(0xf2c818), M(0xe87a24), M(0x2868c8), M(0xf2c818), M(0xe84a68)] : [M(0xd4422a), M(0x3a7a4a), M(0xe8b42c), M(0x2c6296), M(0xf0e4cc)];
    addBoard(hw * 0.88, 0.54, -hw * 0.36, z0 + 1.38, -1.7, (active?.name || 'COFFEE').toUpperCase(), [['ESPRESSO', '€3.20'], ['FLAT WHITE', '€4.00'], ['OAT LATTE', '€4.40'], ['CROISSANT', '€3.50']], '#1c201e', '#f4ede0', isWakuli ? '#f2c818' : '#c8882e');
    if (cLayout === 1) {
      // Layout B: Street-facing window espresso bar with 3 high barstools + warm glowing neon accent tube!
      cyl(0.02, 0.02, hw * 1.3, 0, z1 - 0.16, -1.68, M(0xffd278, 0xffb038, 0.95), 8).rotation.z = Math.PI / 2;
      box(hw * 1.66, 0.06, 0.44, -hw * 0.08, z0 + 0.96, -0.46, barTop);
      for (const lx of [-hw * 0.82, hw * 0.66]) box(0.06, 0.96, 0.38, lx, z0 + 0.48, -0.46, walnut);
      for (const sx of [-hw * 0.54, -hw * 0.08, hw * 0.38]) {
        cyl(0.14, 0.14, 0.05, sx, z0 + 0.66, -0.78, M(0x3a5a44), 10);
        cyl(0.025, 0.025, 0.64, sx, z0 + 0.32, -0.78, M(0x22201e), 8);
        cyl(0.04, 0.035, 0.08, sx, z0 + 1.03, -0.44, M(0xf6f2ea), 8);
      }
      box(0.56, 0.36, 0.34, hw * 0.36, z0 + 1.09, -1.36, chrome);
      box(hw * 1.48, 0.86, 0.48, 0, z0 + 0.43, -1.36, walnut);
    } else if (cLayout === 2) {
      // Layout C: Cosy living-room velvet sofa lounge + low oak coffee table + arching brass lamp!
      box(hw * 1.18, 0.34, 0.56, -hw * 0.22, z0 + 0.17, -1.36, M(0x8c3c32));
      box(hw * 1.18, 0.44, 0.16, -hw * 0.22, z0 + 0.52, -1.58, M(0x8c3c32));
      box(0.84, 0.05, 0.48, -hw * 0.22, z0 + 0.44, -0.68, barTop);
      for (const lx of [-0.36, 0.36]) box(0.04, 0.44, 0.4, -hw * 0.22 + lx, z0 + 0.22, -0.68, walnut);
      cyl(0.05, 0.07, 0.14, -hw * 0.22, z0 + 0.53, -0.68, brass, 10);
      box(0.62, 1.38, 0.32, hw * 0.64, z0 + 0.69, -1.48, walnut);
      for (let r = 0; r < 3; r++) for (let b = 0; b < 4; b++) box(0.1, 0.22, 0.18, hw * 0.44 + b * 0.13, z0 + 0.32 + r * 0.38, -1.46, bags[(b + r) % bags.length]);
      addPlant(hw * 0.68, z0, -0.58, 1.05);
    } else if (cLayout === 3) {
      // Layout D: Specialty coffee roastery with burlap bean sacks + chrome pour-over bar + bean wall!
      for (let r = 0; r < 3; r++) {
        const sy = z0 + 0.42 + r * 0.36;
        box(hw * 1.2, 0.04, 0.26, hw * 0.26, sy, -1.6, barTop);
        for (let i = 0, x = -hw * 0.24; x <= hw * 0.78; x += 0.18, i++) box(0.12, 0.22, 0.12, x, sy + 0.13, -1.58, bags[(i + r) % bags.length]);
      }
      box(hw * 1.18, 0.84, 0.52, hw * 0.18, z0 + 0.42, -0.78, walnut);
      box(hw * 1.22, 0.05, 0.56, hw * 0.18, z0 + 0.86, -0.78, barTop);
      box(0.52, 0.34, 0.3, hw * 0.04, z0 + 1.05, -0.78, chrome);
      for (const [si, sx] of [-hw * 0.68, -hw * 0.42].entries()) {
        cyl(0.18, 0.16, 0.44, sx, z0 + 0.22, -0.62, M(0xb89668), 10);
        sph(0.14, sx, z0 + 0.44, -0.62, si === 0 ? M(0x3a2012) : M(0x52301a)).scale.set(1, 0.5, 1);
      }
    } else {
      for (let r = 0; r < 2; r++) {
        const sy = z0 + 1.08 + r * 0.36;
        box(hw * 0.96, 0.04, 0.26, hw * 0.38, sy, -1.62, barTop);
        for (let i = 0, x = hw * 0.02; x <= hw * 0.78; x += 0.16, i++) {
          box(0.11, 0.2, 0.12, x, sy + 0.12, -1.6, bags[(i + r * 3) % bags.length]);
        }
      }
      box(hw * 1.65, 0.86, 0.52, -hw * 0.08, z0 + 0.43, -1.22, walnut);
      box(hw * 1.7, 0.06, 0.6, -hw * 0.08, z0 + 0.88, -1.22, barTop);
      box(0.56, 0.36, 0.34, -hw * 0.42, z0 + 1.09, -1.24, chrome);
      box(0.48, 0.08, 0.12, -hw * 0.42, z0 + 0.96, -1.04, M(0x222222));
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xe4f2f8, transparent: true, opacity: 0.42 }));
      dome.position.set(hw * 0.28, z0 + 0.92, -1.18); g.add(dome);
      cyl(0.15, 0.15, 0.05, hw * 0.28, z0 + 0.94, -1.18, M(0xc8823c));
      for (const tx of [-hw * 0.48, hw * 0.16]) {
        cyl(0.28, 0.28, 0.04, tx, z0 + 0.68, -0.58, barTop);
        cyl(0.035, 0.035, 0.66, tx, z0 + 0.34, -0.58, M(0x1e1c1a));
        cyl(0.045, 0.07, 0.14, tx, z0 + 0.77, -0.58, brass);
        for (const side of [-1, 1]) {
          cyl(0.15, 0.15, 0.04, tx + side * 0.34, z0 + 0.46, -0.58, walnut, 10);
          cyl(0.025, 0.025, 0.46, tx + side * 0.34, z0 + 0.23, -0.58, M(0x1e1c1a), 8);
        }
      }
      addPlant(hw * 0.74, z0, -0.62, 0.95);
    }
  } else if (tpl === 'thrift') {
    // DUTCH KRINGLOOPWINKEL (RataPlan, Used Products, Second Hand):
    // Eclectic treasure-hunt thrift shop: secondhand bookcase + vinyl crate, packed rainbow thrift clothes rack,
    // retro mustard armchair, vintage wooden chest with retro lampshade, ceramic vases, leaning framed paintings & 'KRINGLOOP' sign!
    addPendants([-hw * 0.54, 0, hw * 0.54], 0xffe8b0, 0xffcc70, 0x548c3c);
    const oak = M(0x7c5634), colors = [M(0xd84434), M(0x2e6ea8), M(0xf0b828), M(0x4a9448), M(0x8c4ca8), M(0xe87c28), M(0x3a7a78)];
    addBoard(hw * 1.15, 0.34, 0, z1 - 0.36, -1.68, 'KRINGLOOPWINKEL', [['BOEKEN • KLEDING • MEUBELS', 'TWEEDEHANDS']], '#3c6e2c', '#ffffff', '#f4a824');

    // Back-left: packed secondhand bookcase with colourful mismatched books + vinyl records
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.28 + r * 0.38;
      box(hw * 0.92, 0.04, 0.32, -hw * 0.48, sy, -1.52, oak);
      for (let i = 0, x = -hw * 0.88; x <= -hw * 0.08; x += 0.13, i++) {
        const bh = 0.18 + ((i * 5 + r * 3) % 4) * 0.035;
        box(0.095, bh, 0.2, x, sy + 0.02 + bh / 2, -1.5, colors[(i + r * 2) % colors.length]);
      }
    }
    // Back-right: eclectic overflowing thrift clothing rack!
    box(hw * 0.86, 0.035, 0.035, hw * 0.48, z0 + 1.38, -1.42, M(0x28282a));
    for (const rx of [hw * 0.06, hw * 0.9]) box(0.035, 1.38, 0.035, rx, z0 + 0.69, -1.42, M(0x28282a));
    for (let i = 0, x = hw * 0.14; x <= hw * 0.82; x += 0.14, i++) {
      cyl(0.045, 0.075, 0.68 + (i % 3) * 0.12, x, z0 + 0.96, -1.42, colors[(i * 3) % colors.length], 8);
    }

    // Foreground-left: quirky retro mustard armchair (flush armrests!) + leaning framed thrift painting!
    box(0.62, 0.36, 0.56, -hw * 0.54, z0 + 0.24, -0.62, M(0xd89c28));
    box(0.62, 0.44, 0.14, -hw * 0.54, z0 + 0.58, -0.84, M(0xd89c28));
    box(0.1, 0.28, 0.54, -hw * 0.54 - 0.31, z0 + 0.36, -0.62, M(0xc4881c));
    box(0.1, 0.28, 0.54, -hw * 0.54 + 0.31, z0 + 0.36, -0.62, M(0xc4881c));
    // Foreground-center/right: vintage wooden chest with glowing retro floral lamp, Delft vase, bric-a-brac & leaning painting!
    box(0.84, 0.62, 0.44, hw * 0.24, z0 + 0.31, -0.64, oak);
    cyl(0.1, 0.16, 0.24, hw * 0.02, z0 + 0.84, -0.64, M(0xffe8a8, 0xffc860, 0.85), 12); // retro glowing lampshade
    cyl(0.06, 0.08, 0.18, hw * 0.02, z0 + 0.7, -0.64, M(0x2a6898), 10);
    cyl(0.07, 0.09, 0.24, hw * 0.36, z0 + 0.74, -0.62, M(0xc84434), 10);
    const pic = box(0.46, 0.56, 0.04, hw * 0.68, z0 + 0.3, -0.54, oak); pic.rotation.x = -0.18; pic.rotation.y = -0.25;
    const art = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.48), new THREE.MeshBasicMaterial({ map: makePaintingTex(0) })); art.position.set(hw * 0.68, z0 + 0.3, -0.515); art.rotation.x = -0.18; art.rotation.y = -0.25; g.add(art);
  } else if (tpl === 'minimarket') {
    // AMSTERDAM MINIMARKET / AVONDWINKEL (compact late-night convenience store):
    // Glowing double-door cold-drinks/beer fridge on back-left, packed crisps & snacks shelves on back-right,
    // compact corner checkout counter with coffee-to-go machine, counter candy rack & glowing 'OPEN / DRINKS & SNACKS' sign!
    box(hw * 1.75, 0.04, 0.12, 0, z1 - 0.14, -0.82, M(0xf8fcff, 0xe8f4ff, 0.95));
    const dark = M(0x22262c), steel = M(0xc8ced4), snacks = [M(0xe83828), M(0xf4c418), M(0x2878c8), M(0x3ca048), M(0xe87828), M(0x884cb8)];
    addBoard(hw * 0.92, 0.34, hw * 0.42, z1 - 0.36, -1.68, 'MINIMARKET • OPEN', [['DRINKS • SNACKS • TOBACCO', 'LATE']], '#1e482c', '#ffffff', '#f4c828');

    // Double-door backlit cold beverage & beer cooler on back-left (open frame so all 4 rows of glowing cans are clearly visible!)
    box(hw * 0.96, 1.56, 0.08, -hw * 0.48, z0 + 0.78, -1.7, dark);
    box(hw * 0.88, 1.44, 0.04, -hw * 0.48, z0 + 0.78, -1.64, M(0xd8f0fa, 0xbce4f8, 0.65));
    for (const fx of [-hw * 0.94, -hw * 0.48, -hw * 0.02]) box(0.05, 1.54, 0.42, fx, z0 + 0.78, -1.5, dark);
    box(hw * 0.96, 0.06, 0.42, -hw * 0.48, z0 + 1.53, -1.5, dark);
    for (let r = 0; r < 4; r++) {
      const ry = z0 + 0.24 + r * 0.34;
      box(hw * 0.86, 0.03, 0.34, -hw * 0.48, ry, -1.48, steel);
      for (let i = 0, x = -hw * 0.84; x <= -hw * 0.12; x += 0.14, i++) {
        cyl(0.038, 0.038, 0.17, x, ry + 0.1, -1.42, [M(0x2e8c3c), M(0xd82824), M(0xf08c18), M(0x2474c8)][(i + r) % 4], 8);
      }
    }

    // Tightly packed chips, noodles & sweets shelving on back-right
    for (let r = 0; r < 4; r++) {
      const sy = z0 + 0.22 + r * 0.32;
      box(hw * 0.88, 0.035, 0.34, hw * 0.48, sy, -1.52, M(0xebe6dc));
      for (let i = 0, x = hw * 0.12; x <= hw * 0.84; x += 0.18, i++) {
        box(0.14, 0.22, 0.14, x, sy + 0.13, -1.48, snacks[(i + r * 2) % snacks.length]);
      }
    }

    // Compact corner checkout counter with register, candy impulse rack & coffee-to-go machine + low ice-cream chest!
    box(hw * 0.96, 0.78, 0.52, hw * 0.28, z0 + 0.39, -0.64, M(0x3a483e));
    box(hw * 1.0, 0.05, 0.56, hw * 0.28, z0 + 0.8, -0.64, M(0xeae4da));
    box(0.28, 0.22, 0.22, hw * 0.08, z0 + 0.94, -0.64, dark); // POS register
    box(0.26, 0.36, 0.26, hw * 0.56, z0 + 1.0, -0.64, dark); // coffee-to-go machine
    box(0.2, 0.12, 0.04, hw * 0.56, z0 + 1.08, -0.5, M(0xffd278, 0xffb840, 0.6));
    // Low glass-top ice-cream / cold-drink chest freezer on front-left!
    box(0.76, 0.56, 0.52, -hw * 0.54, z0 + 0.28, -0.58, M(0xf4f2ee));
    box(0.78, 0.1, 0.54, -hw * 0.54, z0 + 0.54, -0.58, M(0x2e6e3e));
  } else if (tpl === 'breakfastClub') {
    // REAL AMSTERDAM THE BREAKFAST CLUB (bright sunlit all-day brunch diner — distinct from Loetje's dark steakhouse!):
    addPendants([-hw * 0.54, 0, hw * 0.54], 0xfff4cc, 0xffd878, 0xf2b820);
    const oak = M(0xc8a472), sun = M(0xf2b820), white = M(0xf6f4ee), orange = M(0xf08824);
    addBoard(hw * 1.12, 0.48, -hw * 0.16, z0 + 1.44, -1.68, 'ALL DAY BREAKFAST', [['AMERICAN PANCAKES', '€13.50'], ['EGGS BENEDICT', '€14.50'], ['FRESH ORANGE JUICE', '€4.80']], '#242830', '#ffffff', '#f2b820');
    // Sunny yellow diner booth banquette along back wall + light oak brunch tables with pancake stacks & orange-juice carafes!
    box(hw * 1.78, 0.44, 0.46, -hw * 0.04, z0 + 0.22, -1.48, sun);
    box(hw * 1.78, 0.48, 0.14, -hw * 0.04, z0 + 0.64, -1.64, sun);
    for (const tx of [-hw * 0.54, hw * 0.16]) {
      box(0.76, 0.05, 0.56, tx, z0 + 0.72, -0.76, oak);
      cyl(0.035, 0.035, 0.7, tx, z0 + 0.35, -0.76, M(0x3a3e44));
      // Stacked golden pancakes + orange juice carafe!
      for (let p = 0; p < 3; p++) cyl(0.09, 0.09, 0.02, tx - 0.14, z0 + 0.76 + p * 0.022, -0.76, M(0xd89638), 10);
      cyl(0.04, 0.05, 0.15, tx + 0.16, z0 + 0.82, -0.74, orange, 8);
      box(0.3, 0.04, 0.3, tx, z0 + 0.44, -0.36, white);
    }
    addPlant(hw * 0.76, z0, -0.58, 0.95);
  } else if (tpl === 'bistro' || tpl === 'loetje') {
    // WARM AMSTERDAM BISTRO / EATERY (4 distinct generative layouts for generic eateries; Loetje keeps Layout 0!)
    const bLayout = tpl === 'loetje' ? 0 : vi;
    addPendants([-hw * 0.54, 0, hw * 0.54], 0xffe098, 0xffbe54, 0xd8b048);
    const oak = M([0x6e4828, 0x52341c, 0x8a643c, 0x3c2c20][vi]), linen = M([0xf6f2ea, 0xf4e8d4, 0xf2f4ee, 0xeae4dc][vi]);
    const bench = M([0x8c3830, 0x3a5a44, 0xb87a24, 0x2c3c58][vi]), plate = M(0xffffff), candle = M(0xffe088, 0xffb840, 0.9);
    addBoard(hw * 0.88, 0.52, -hw * 0.42, z0 + 1.4, -1.7, 'DAGMENU / BISTRO', [['SOEP VAN DE DAG', '€7.50'], ['STEAK FRITES', '€21.50'], ['PASTA TRUFFEL', '€17.50'], ['CRÈME BRÛLÉE', '€8.00']], '#202624', '#f6f0e4', '#d89638');
    if (bLayout === 1) {
      // Layout B: Intimate wine-bar bistro with backlit bottle wall + round dark-oak tables!
      for (let r = 0; r < 2; r++) {
        const sy = z0 + 1.06 + r * 0.34;
        box(hw * 0.88, 0.04, 0.24, hw * 0.44, sy, -1.62, oak);
        for (let i = 0, x = hw * 0.1; x <= hw * 0.8; x += 0.14, i++) cyl(0.032, 0.036, 0.22, x, sy + 0.13, -1.6, i % 2 === 0 ? M(0x285a34) : M(0x5c1820), 8);
      }
      for (const tx of [-hw * 0.52, hw * 0.08, hw * 0.58]) {
        cyl(0.28, 0.28, 0.04, tx, z0 + 0.72, -0.68, oak, 14);
        cyl(0.035, 0.035, 0.7, tx, z0 + 0.35, -0.68, M(0x22201e));
        cyl(0.02, 0.02, 0.12, tx, z0 + 0.8, -0.68, candle, 8);
      }
    } else if (bLayout === 2) {
      // Layout C: Bright Amsterdam communal lunchroom with long blonde-oak table + hanging greenery!
      box(hw * 1.46, 0.06, 0.64, -hw * 0.06, z0 + 0.74, -0.78, oak);
      for (const lx of [-hw * 0.72, hw * 0.6]) box(0.06, 0.74, 0.54, lx, z0 + 0.37, -0.78, oak);
      for (const px of [-hw * 0.48, -hw * 0.06, hw * 0.36]) {
        cyl(0.09, 0.08, 0.02, px, z0 + 0.78, -0.78, plate, 12);
        box(0.28, 0.05, 0.28, px, z0 + 0.44, -0.34, bench);
      }
      addPlant(hw * 0.78, z0, -0.6, 1.05);
    } else if (bLayout === 3) {
      // Layout D: Classic Parisian brasserie with wall mirror + brass sconces + round marble tables!
      const bm = new THREE.Mesh(new THREE.PlaneGeometry(hw * 0.9, 0.78), new THREE.MeshBasicMaterial({ map: makeMirrorTex() }));
      bm.position.set(hw * 0.36, z0 + 1.38, -1.7); g.add(bm);
      box(hw * 1.72, 0.44, 0.44, 0, z0 + 0.22, -1.48, bench);
      for (const tx of [-hw * 0.44, hw * 0.36]) {
        cyl(0.32, 0.32, 0.04, tx, z0 + 0.72, -0.72, linen, 14);
        cyl(0.035, 0.035, 0.7, tx, z0 + 0.35, -0.72, M(0xd8b048));
        cyl(0.02, 0.02, 0.12, tx, z0 + 0.8, -0.72, candle, 8);
      }
    } else {
      // Framed warm culinary prints on back-right wall (real procedural art, zero flat rectangles!)
      for (const [pi, px] of [hw * 0.24, hw * 0.7].entries()) {
        box(0.42, 0.52, 0.04, px, z0 + 1.4, -1.72, oak);
        const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.44), new THREE.MeshBasicMaterial({ map: makePaintingTex(pi + vi) }));
        pm.position.set(px, z0 + 1.4, -1.69); g.add(pm);
      }
      // Long upholstered burgundy banquette bench along back wall
      box(hw * 1.78, 0.44, 0.46, -hw * 0.04, z0 + 0.22, -1.48, bench);
      box(hw * 1.78, 0.48, 0.14, -hw * 0.04, z0 + 0.64, -1.64, bench);
      // 3 crisp white-tablecloth bistro dining tables dressed with plates, wine glasses, glowing candles & bentwood chairs!
      for (const tx of [-hw * 0.58, -hw * 0.04, hw * 0.48]) {
        box(0.64, 0.06, 0.58, tx, z0 + 0.72, -0.78, linen);
        box(0.62, 0.22, 0.56, tx, z0 + 0.62, -0.78, linen); // draped tablecloth overhang!
        cyl(0.035, 0.035, 0.62, tx, z0 + 0.31, -0.78, M(0x22201e));
        for (const px of [-0.16, 0.16]) {
          cyl(0.09, 0.08, 0.015, tx + px, z0 + 0.76, -0.78, plate, 12);
          cyl(0.025, 0.01, 0.07, tx + px, z0 + 0.81, -0.66, M(0xdcf0fa), 8);
        }
        cyl(0.02, 0.02, 0.12, tx, z0 + 0.82, -0.78, candle, 8);
        box(0.3, 0.04, 0.3, tx, z0 + 0.44, -0.38, oak);
        box(0.3, 0.4, 0.04, tx, z0 + 0.64, -0.24, oak);
      }
      addPlant(hw * 0.8, z0, -0.6, 0.9);
    }
  } else if (tpl === 'coffeeshop') {
    // AUTHENTIC AMSTERDAM COFFEESHOP (The Bulldog, Kadinsky, Coffeeshop — NO beer taps, NO liquor bottles!):
    // Deep emerald & warm timber lounge, subtle green neon tube accent, backlit dispensary menu ('SATIVA • INDICA • HASH'),
    // glass-top budtender counter with clear glass apothecary jars & digital scale, plush low lounge sofa, amber Moroccan lamp & mint tea!
    addPendants([-hw * 0.54, 0, hw * 0.54], 0xffbe68, 0xff9838, 0xb87a24);
    const oak = M(0x4e321e), velvet = M(0x9a382c), teal = M(0x246858), gold = M(0xe2b248, 0xffb840, 0.8), bud = M(0x4a8238);
    // Subtle emerald-green neon bar along upper back wall + backlit dispensary menu board
    cyl(0.022, 0.022, hw * 1.7, 0, z1 - 0.16, -1.68, M(0x30e068, 0x20d058, 0.95), 8).rotation.z = Math.PI / 2;
    addBoard(hw * 0.96, 0.54, -hw * 0.34, z0 + 1.38, -1.68, 'COFFEESHOP MENU', [['AMNESIA HAZE', '€12/g'], ['WHITE WIDOW', '€10/g'], ['MOROCCAN HASH', '€11/g'], ['FRESH MINT TEA', '€3.50']], '#14241c', '#f2efe4', '#30c860');
    // Back-right apothecary shelf with glass bud jars
    for (let r = 0; r < 2; r++) {
      const sy = z0 + 1.06 + r * 0.34;
      box(hw * 0.78, 0.04, 0.24, hw * 0.52, sy, -1.6, oak);
      for (let i = 0, x = hw * 0.22; x <= hw * 0.82; x += 0.18, i++) {
        cyl(0.055, 0.055, 0.18, x, sy + 0.11, -1.58, M(0xd8ece4), 10);
        cyl(0.046, 0.046, 0.1, x, sy + 0.08, -1.58, i % 3 === 0 ? M(0x6e4a28) : bud, 8);
        cyl(0.058, 0.058, 0.03, x, sy + 0.21, -1.58, oak, 10);
      }
    }
    // Glass-top dispensary counter on back-left/center with bud jars + silver digital scale
    box(hw * 1.48, 0.72, 0.52, -hw * 0.12, z0 + 0.36, -1.24, oak);
    const dGlass = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.44, 0.22, 0.48), new THREE.MeshLambertMaterial({ color: 0xd8f0e8, transparent: true, opacity: 0.35 }));
    dGlass.position.set(-hw * 0.12, z0 + 0.83, -1.24); g.add(dGlass);
    for (let i = 0, x = -hw * 0.68; x <= hw * 0.38; x += 0.26, i++) {
      cyl(0.055, 0.055, 0.14, x, z0 + 0.8, -1.24, i % 2 === 0 ? bud : M(0x6c4826), 10);
    }
    // Cozy low lounge seating right in the front window: plush velvet sofa with colourful pillows + low wooden coffee table & warm amber lantern!
    box(hw * 0.96, 0.3, 0.48, -hw * 0.38, z0 + 0.15, -0.58, teal);
    box(hw * 0.96, 0.34, 0.14, -hw * 0.38, z0 + 0.44, -0.76, teal);
    box(0.22, 0.22, 0.1, -hw * 0.68, z0 + 0.4, -0.64, velvet);
    box(0.22, 0.22, 0.1, -hw * 0.08, z0 + 0.4, -0.64, M(0xd8a234));
    box(0.64, 0.32, 0.44, hw * 0.42, z0 + 0.16, -0.56, oak);
    cyl(0.05, 0.07, 0.18, hw * 0.42, z0 + 0.41, -0.56, gold, 10); // warm amber Moroccan lamp!
    addPlant(hw * 0.78, z0, -0.64, 0.92);
  } else if (tpl === 'brownBar') {
    // CRAFT-UPGRADED DUTCH BRUIN CAFÉ: dark wood ceiling beams, panelled bar front + brass footrail,
    // proper labelled bottles with necks, Persian table runners (tapijtjes), & real vintage poster art!
    addPendants([-hw * 0.55, 0, hw * 0.55], 0xffc870, 0xff9e38, 0x4a2c18);
    const mahog = M(0x3a2014, 0, 0, 0.52, 0.06), topWood = M(0x6e4426, 0, 0, 0.42, 0.06), brass = M(0xe2b248, 0xffbe48, 0.35, 0.22, 0.86);
    const bottles = [M(0x2c6834, 0, 0, 0.18, 0.16), M(0xc87a24, 0, 0, 0.18, 0.16), M(0x8a2424, 0, 0, 0.18, 0.16), M(0xe6c860, 0, 0, 0.18, 0.16), M(0x284e74, 0, 0, 0.18, 0.16), M(0xd8dcd6, 0, 0, 0.18, 0.16)];
    const addBarBottle = (x: number, y: number, z: number, col: Mat) => {
      cyl(0.032, 0.036, 0.14, x, y + 0.07, z, col, 8);
      cyl(0.034, 0.034, 0.06, x, y + 0.08, z, M(0xf4ecdc), 8);
      cyl(0.013, 0.018, 0.08, x, y + 0.17, z, col, 8);
    };
    const addRug = (x: number, y: number, z: number, w: number, d: number) => {
      const rg = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ map: makePersianRugTex(vi) }));
      rg.rotation.x = -Math.PI / 2; rg.position.set(x, y, z); g.add(rg);
    };
    // Exposed dark oak ceiling beams
    for (const bx of [-hw * 0.65, 0, hw * 0.65]) box(0.12, 0.1, 1.7, bx, z1 - 0.05, -0.95, mahog);

    if (vi === 1) {
      // Variant 2: Canal-side Speciaalbier Tasting Room (stacked oak beer barrels + chalk taplist + Persian tables!)
      addBoard(hw * 1.15, 0.5, -hw * 0.24, z0 + 1.42, -1.7, 'SPECIAALBIER TAP', [['IJWIT • TRIPEL • BOCK', '€5.50'], ['BITTERBALLEN 8PC', '€7.50']], '#1c241e', '#f6efe0', '#d8a438');
      for (const [bi, bx] of [-hw * 0.66, -hw * 0.16].entries()) {
        cyl(0.24, 0.22, 0.68, bx, z0 + 0.34, -1.28, topWood, 12);
        for (const hy of [0.18, 0.5]) cyl(0.245, 0.245, 0.03, bx, z0 + hy, -1.28, M(0x22201e), 12);
        cyl(0.035, 0.045, 0.22, bx, z0 + 0.78, -1.28, brass, 10);
      }
      box(hw * 0.78, 0.88, 0.48, hw * 0.48, z0 + 0.44, -1.24, mahog);
      box(hw * 0.82, 0.05, 0.52, hw * 0.48, z0 + 0.9, -1.24, topWood);
      cyl(0.018, 0.018, hw * 0.76, hw * 0.48, z0 + 0.14, -0.96, brass, 8).rotation.z = Math.PI / 2;
      for (const tx of [-hw * 0.44, hw * 0.36]) {
        cyl(0.28, 0.28, 0.04, tx, z0 + 0.7, -0.58, topWood, 12);
        addRug(tx, z0 + 0.725, -0.58, 0.36, 0.36);
        cyl(0.035, 0.035, 0.68, tx, z0 + 0.35, -0.58, M(0x1c1816));
        cyl(0.035, 0.045, 0.12, tx, z0 + 0.78, -0.58, brass);
      }
    } else if (vi === 2) {
      // Variant 3: Cozy Corner Velvet Booth + Neon Beer Bar + Framed Dartboard + Persian runner!
      cyl(0.02, 0.02, hw * 1.1, -hw * 0.28, z1 - 0.16, -1.68, M(0xffb838, 0xff9820, 0.95), 8).rotation.z = Math.PI / 2;
      box(hw * 1.05, 0.42, 0.48, -hw * 0.34, z0 + 0.21, -1.42, M(0x7a2424));
      box(hw * 1.05, 0.46, 0.14, -hw * 0.34, z0 + 0.62, -1.6, M(0x7a2424));
      box(0.84, 0.05, 0.52, -hw * 0.34, z0 + 0.72, -0.78, topWood);
      addRug(-hw * 0.34, z0 + 0.75, -0.78, 0.52, 0.38);
      cyl(0.035, 0.035, 0.7, -hw * 0.34, z0 + 0.35, -0.78, M(0x1c1816));
      cyl(0.035, 0.045, 0.12, -hw * 0.34, z0 + 0.8, -0.78, brass);
      // Right side: dartboard + high mahogany bar table with pint glasses!
      cyl(0.24, 0.24, 0.04, hw * 0.58, z0 + 1.36, -1.68, M(0x1c1e20), 16).rotation.x = Math.PI / 2;
      cyl(0.16, 0.16, 0.045, hw * 0.58, z0 + 1.36, -1.67, M(0xc83228), 14).rotation.x = Math.PI / 2;
      cyl(0.28, 0.28, 0.04, hw * 0.52, z0 + 0.92, -0.72, topWood, 12);
      cyl(0.035, 0.035, 0.9, hw * 0.52, z0 + 0.46, -0.72, M(0x1c1816));
      cyl(0.034, 0.028, 0.13, hw * 0.46, z0 + 1.0, -0.7, M(0xe8a824), 8);
      cyl(0.035, 0.034, 0.03, hw * 0.46, z0 + 1.08, -0.7, M(0xf8f4e8), 8);
    } else if (vi === 3) {
      // Variant 4: Old Dutch Jenever Proeflokaal (tiered illuminated bottle pyramid + brass footrail + standing barrels!)
      box(hw * 1.62, 0.88, 0.52, 0, z0 + 0.44, -1.26, mahog);
      box(hw * 1.66, 0.06, 0.56, 0, z0 + 0.9, -1.26, topWood);
      cyl(0.02, 0.02, hw * 1.6, 0, z0 + 0.14, -0.96, brass, 8).rotation.z = Math.PI / 2;
      for (let r = 0; r < 3; r++) {
        const sy = z0 + 0.92 + r * 0.24, bw = hw * (1.3 - r * 0.35);
        box(bw, 0.04, 0.24, 0, sy, -1.48, topWood);
        for (let i = 0, x = -bw * 0.42; x <= bw * 0.42; x += 0.14, i++) addBarBottle(x, sy + 0.02, -1.48, bottles[(i + r) % bottles.length]);
      }
      for (const bx of [-hw * 0.48, hw * 0.48]) {
        cyl(0.22, 0.2, 0.88, bx, z0 + 0.44, -0.58, topWood, 12);
        cyl(0.03, 0.04, 0.12, bx, z0 + 0.94, -0.58, brass, 8);
      }
    } else {
      box(hw * 1.48, 0.86, 0.06, 0, z0 + 1.32, -1.72, M(0x52341c, 0x8a5220, 0.38));
      for (let r = 0; r < 2; r++) {
        const sy = z0 + 1.06 + r * 0.34;
        box(hw * 1.5, 0.04, 0.24, 0, sy, -1.62, topWood);
        for (let i = 0, x = -hw * 0.68; x <= hw * 0.68; x += 0.14, i++) {
          addBarBottle(x, sy + 0.02, -1.6, bottles[(i + r * 2) % bottles.length]);
        }
      }
      // Panelled mahogany bar + brass footrail + 3 curved brass beer tap towers + frothy pint glasses!
      box(hw * 1.68, 0.9, 0.52, 0, z0 + 0.45, -1.22, mahog);
      for (let px = -hw * 0.62; px <= hw * 0.62; px += hw * 0.41) box(0.32, 0.58, 0.03, px, z0 + 0.45, -0.95, topWood);
      cyl(0.022, 0.022, hw * 1.66, 0, z0 + 0.14, -0.9, brass, 8).rotation.z = Math.PI / 2;
      box(hw * 1.72, 0.06, 0.58, 0, z0 + 0.92, -1.22, topWood);
      for (const bx of [-0.36, 0, 0.36]) {
        cyl(0.035, 0.045, 0.36, bx, z0 + 1.12, -1.18, brass, 10);
        box(0.04, 0.04, 0.12, bx, z0 + 1.24, -1.12, brass);
        box(0.025, 0.14, 0.025, bx, z0 + 1.32, -1.18, M(0x1a1816));
      }
      for (const gx of [-0.62, 0.58]) {
        cyl(0.038, 0.03, 0.14, gx, z0 + 1.02, -1.12, M(0xe8a824), 8);
        cyl(0.039, 0.038, 0.03, gx, z0 + 1.1, -1.12, M(0xf8f4e8), 8);
      }
      // Framed vintage Amsterdam beer posters flanking the backlit bottle shelves (real art, zero flat squares!)
      for (const [pi, px] of [-hw * 0.86, hw * 0.86].entries()) {
        box(0.38, 0.52, 0.04, px, z0 + 1.36, -1.72, topWood);
        const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.46), new THREE.MeshBasicMaterial({ map: makeVintagePosterTex(pi) }));
        pm.position.set(px, z0 + 1.36, -1.69); g.add(pm);
      }
      // Wooden bar stools + pub tables draped with Persian tapijtje runners!
      for (const sx of [-0.24, 0.24]) {
        cyl(0.15, 0.14, 0.05, sx, z0 + 0.62, -0.8, topWood, 10);
        cyl(0.03, 0.04, 0.62, sx, z0 + 0.31, -0.8, mahog, 8);
      }
      for (const tx of [-hw * 0.56, hw * 0.56]) {
        cyl(0.28, 0.28, 0.04, tx, z0 + 0.68, -0.44, topWood);
        addRug(tx, z0 + 0.705, -0.44, 0.36, 0.36);
        cyl(0.035, 0.035, 0.66, tx, z0 + 0.34, -0.44, M(0x1c1816));
        cyl(0.035, 0.045, 0.12, tx, z0 + 0.76, -0.44, brass);
      }
    }
  } else if (tpl === 'zuivelhoeve') {
    // REAL DUTCH ZUIVELHOEVE (kaas, noten & tapas deli — distinct from Henri Willig & Amsterdam Cheese!):
    addPendants([-hw * 0.52, 0, hw * 0.52], 0xffe4a0, 0xffc460, 0x242220);
    const oak = M(0x6e4828), burlap = M(0xb89668), steel = M(0xc8ced4);
    const wax = [M(0xf2c230), M(0xc8262d), M(0x5f8c3a), M(0x282828)];
    addBoard(hw * 1.12, 0.36, 0, z1 - 0.36, -1.68, 'ZUIVELHOEVE • KAAS & NOTEN', [['TAPAS • VERSE NOTEN • GOUDA', 'VERS']], '#222224', '#f6efe0', '#e6b228');
    // Back wall: upper cheese wheels + hanging dry sausages!
    for (let r = 0; r < 2; r++) {
      const sy = z0 + 0.82 + r * 0.38;
      box(hw * 1.88, 0.04, 0.34, 0, sy, -1.5, oak);
      for (let i = 0, x = -hw * 0.78; x <= hw * 0.78; x += 0.38, i++) cyl(0.15, 0.15, 0.1, x, sy + 0.07, -1.46, wax[(i + r) % wax.length]);
    }
    // Foreground-left: glass tapas & olives deli vitrine!
    box(hw * 1.02, 0.62, 0.58, -hw * 0.36, z0 + 0.31, -0.6, M(0x282624));
    box(hw * 1.06, 0.05, 0.62, -hw * 0.36, z0 + 0.64, -0.6, steel);
    const tGlass = new THREE.Mesh(new THREE.BoxGeometry(hw * 0.98, 0.36, 0.52), new THREE.MeshLambertMaterial({ color: 0xe8f4fa, transparent: true, opacity: 0.32 }));
    tGlass.position.set(-hw * 0.36, z0 + 0.84, -0.6); g.add(tGlass);
    const tapas = [M(0x4a8238), M(0xc83228), M(0xf0c228), M(0x8a3828)];
    for (let i = 0, x = -hw * 0.72; x <= hw * 0.02; x += 0.24, i++) sph(0.085, x, z0 + 0.7, -0.6, tapas[i % tapas.length]).scale.set(1.0, 0.55, 1.2);
    // Foreground-right: 3 open burlap roasted-nut sacks brimming with almonds, cashews & pistachios!
    const nuts = [M(0x9a6232), M(0xdcb878), M(0x7c9248)];
    for (let i = 0; i < 3; i++) {
      const nx = hw * 0.26 + i * 0.32;
      cyl(0.14, 0.12, 0.42, nx, z0 + 0.21, -0.58, burlap, 10);
      sph(0.12, nx, z0 + 0.43, -0.58, nuts[i]).scale.set(1.0, 0.55, 1.0);
    }
  } else if (tpl === 'amsterdamCheese') {
    // AMSTERDAM CHEESE COMPANY (iconic central golden Gouda pyramid + Old Amsterdam black/gold display!):
    addPendants([-hw * 0.52, 0, hw * 0.52], 0xffe498, 0xffc248, 0x1e3828);
    const oak = M(0x6b4728), gold = M(0xf2c230), redWax = M(0xc8262d), blackWax = M(0x222224);
    addBoard(hw * 1.18, 0.36, 0, z1 - 0.36, -1.68, 'AMSTERDAM CHEESE CO.', [['OLD AMSTERDAM • GOUDA', 'TASTING']], '#1c1c1e', '#f8f0d8', '#f2c230');
    // Back wall dark-green shelving with alternating black/gold & red wax wheels
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.28 + r * 0.4;
      box(hw * 1.88, 0.04, 0.34, 0, sy, -1.5, oak);
      for (let i = 0, x = -hw * 0.78; x <= hw * 0.78; x += 0.38, i++) {
        cyl(0.15, 0.15, 0.11, x, sy + 0.08, -1.46, (i + r) % 2 === 0 ? blackWax : gold);
      }
    }
    // Hero central 3-tier golden Gouda cheese pyramid right in the front window!
    box(hw * 1.32, 0.36, 0.62, 0, z0 + 0.18, -0.6, M(0x1e3828));
    for (let row = 0; row < 3; row++) {
      const count = 4 - row;
      for (let i = 0; i < count; i++) {
        const px = (i - (count - 1) / 2) * 0.38;
        cyl(0.16, 0.16, 0.12, px, z0 + 0.42 + row * 0.13, -0.6, row === 1 ? redWax : gold);
      }
    }
  } else if (tpl === 'cheese' || tpl === 'henriWillig') {
    // AMSTERDAM CHEESE SHOP (Henri Willig, Zuivelhoeve, Old Amsterdam): oak shelves, stacked wax wheels, golden cut Gouda wedges & 'PROEVERIJ' chalkboard!
    addPendants([-hw * 0.5, 0, hw * 0.5], 0xffe08c, 0xffbe48, tpl === 'henriWillig' ? 0x1e3858 : 0x3b2818);
    const oak = M(0x6b4728, 0, 0, 0.56, 0.05), wax = [0xf2c230, 0xe0a21c, 0xc8262d, 0x282828, 0x5f8c3a].map((h) => M(h, 0, 0, 0.28, 0.05));
    const boardTitle = (tpl as string) === 'zuivelhoeve' ? 'ZUIVELHOEVE • KAAS & NOTEN' : tpl === 'henriWillig' ? 'HENRI WILLIG • GOUDA' : 'KAAS PROEVERIJ';
    addBoard(hw * 1.02, 0.36, 0, z1 - 0.36, -1.68, boardTitle, [['OUDE GOUDA • TRUFFEL', 'PROEF!']], tpl === 'henriWillig' ? '#182c48' : '#2b2016', '#f6e8c8', '#e6b228');
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.26 + r * 0.42;
      box(hw * 1.9, 0.05, 0.42, 0, sy, -1.45, oak);
      for (let i = 0, x = -hw * 0.82; x <= hw * 0.82; x += 0.4, i++) {
        const mat = wax[(i + r * 2) % wax.length];
        cyl(0.16, 0.16, 0.11, x, sy + 0.08, -1.42, mat);
        if ((i + r) % 2 === 0) cyl(0.14, 0.14, 0.1, x, sy + 0.19, -1.42, mat);
      }
    }
    // Front heavy oak tasting counter with golden cut cheese wedges + Delft-blue jar!
    box(hw * 1.62, 0.56, 0.6, 0, z0 + 0.28, -0.56, M(0x7c5432));
    for (let i = 0, x = -hw * 0.6; x <= hw * 0.6; x += 0.42, i++) {
      if (i % 2 === 0) cyl(0.18, 0.18, 0.11, x, z0 + 0.62, -0.54, wax[i % wax.length]);
      else {
        // Cut Gouda wedge showing bright creamy-yellow slice!
        const wedge = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.11, 3), M(0xf8de68));
        wedge.position.set(x, z0 + 0.62, -0.54); g.add(wedge);
      }
    }
    cyl(0.08, 0.1, 0.24, hw * 0.72, z0 + 0.68, -0.54, M(0x1f5ca8), 10);
  } else if (tpl === 'febo') {
    // REAL AMSTERDAM FEBO (calibrated to 2024/2025 pano 1719407868):
    // Wide-open walk-in tiled alcove, warm blonde-wood lower curved counter/wainscot wrapping left & back
    // under gleaming stainless steel automatiek cubbies, recessed warm ceiling spotlights, & stainless trash bin at entrance!
    addPendants([-hw * 0.56, 0, hw * 0.56], 0xffe8b4, 0xffd078, 0x262422);
    const oak = M(0xd8bc90, 0, 0, 0.48, 0.04), steel = M(0xd8dde2, 0, 0, 0.2, 0.9), snackMat = [M(0xc47a2c), M(0xa85e24), M(0xd89634), M(0xb86c28)];
    // Blonde-wood lower wainscot wrapping left & back walls
    box(hw * 1.96, 0.72, 0.34, 0, z0 + 0.36, -1.56, oak);
    box(0.36, 0.72, 1.38, -hw * 0.84, z0 + 0.36, -0.96, oak);
    // Gleaming stainless steel automatiek wall above the blonde-wood counter (back + left wrap!)
    box(hw * 1.96, 1.18, 0.28, 0, z0 + 1.32, -1.6, steel);
    box(0.32, 1.18, 1.32, -hw * 0.86, z0 + 1.32, -0.96, steel);
    for (let r = 0; r < 4; r++) {
      const sy = z0 + 0.86 + r * 0.28;
      for (let i = 0, x = -hw * 0.76; x <= hw * 0.78; x += 0.32, i++) {
        box(0.26, 0.21, 0.05, x, sy, -1.45, M(0xffe8a8, 0xffd070, 0.75));
        box(0.16, 0.08, 0.08, x, sy - 0.02, -1.41, snackMat[(i + r) % snackMat.length]);
      }
      // Left-side wrapping automatiek cubbies
      for (let j = 0, z = -1.24; z <= -0.44; z += 0.32, j++) {
        box(0.05, 0.21, 0.25, -hw * 0.69, sy, z, M(0xffe8a8, 0xffd070, 0.72));
      }
    }
    // Iconic stainless-steel FEBO trash bin with red/white graphic poster right at the right edge of the open entrance!
    box(0.46, 0.84, 0.38, hw * 0.74, z0 + 0.42, -0.36, steel);
    const binPost = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.52), new THREE.MeshBasicMaterial({ map: makeBoardTex('FEBO', [['KROKET', '€2.80'], ['GRILLBURGER', '€4.20']], '#f6f4ee', '#1c1c1e', '#d62026') }));
    binPost.position.set(hw * 0.74, z0 + 0.4, -0.16); g.add(binPost);
  } else if (tpl === 'kruidvat') {
    // REAL DUTCH KRUIDVAT (calibrated directly to real Kruidvat frontage photo!):
    // Warm cream/beige tiled interior, dead-center bright-red 'ACTIE!' promotional end-cap packed with shampoo/bodywash
    // & yellow price strips, overhead hanging yellow 'ACTIE! 2+2 GRATIS' banner, tall stack of bright-red plastic shopping baskets,
    // and warm cream back shelves with 'HAAR • VERZORGING' red-and-yellow signage!
    addPendants([-hw * 0.56, 0, hw * 0.56], 0xffecc4, 0xffd890, 0xf4ece0);
    const red = M(0xd61f26), yellow = M(0xf6d020), cream = M(0xf4ece0);
    const bottles = [M(0x2868b8), M(0xe85a8c), M(0x52a858), M(0xf0b828), M(0xf4f0ea), M(0x7c4ca8), M(0xd8382c)];
    // Back wall warm-lit aisles + 'HAAR • VERZORGING' header
    addBoard(hw * 1.3, 0.34, 0, z1 - 0.34, -1.68, 'ACTIE! 2+2 GRATIS', [['HAAR • VERZORGING • SNOEP', 'VOORDEEL']], '#d61f26', '#ffffff', '#f6d020');
    for (let r = 0; r < 4; r++) {
      const sy = z0 + 0.22 + r * 0.34;
      box(hw * 1.9, 0.035, 0.32, 0, sy, -1.52, cream);
      box(hw * 1.9, 0.025, 0.02, 0, sy - 0.01, -1.35, yellow);
      for (let i = 0, x = -hw * 0.84; x <= hw * 0.84; x += 0.16, i++) {
        cyl(0.042, 0.046, 0.19 + ((i + r) % 3) * 0.03, x, sy + 0.12, -1.48, bottles[(i * 3 + r) % bottles.length], 8);
      }
    }
    // Dead-center bright red 'ACTIE!' promotional end-cap display facing the street (open front so all 3 rows of bottles pop!)
    box(hw * 0.96, 1.24, 0.14, -hw * 0.12, z0 + 0.62, -0.94, red);
    for (const sx of [-hw * 0.58, hw * 0.34]) box(0.05, 1.24, 0.42, sx, z0 + 0.62, -0.76, red);
    addBoard(hw * 0.92, 0.24, -hw * 0.12, z0 + 1.38, -0.58, 'ACTIE! 1+1 GRATIS', [['SHAMPOO • DOUCHE', 'NU!']], '#f6d020', '#181818', '#d61f26');
    for (let r = 0; r < 3; r++) {
      const sy = z0 + 0.24 + r * 0.32;
      box(hw * 0.88, 0.03, 0.34, -hw * 0.12, sy, -0.74, cream);
      box(hw * 0.88, 0.028, 0.02, -hw * 0.12, sy - 0.01, -0.57, yellow);
      for (let i = 0, x = -hw * 0.48; x <= hw * 0.24; x += 0.14, i++) {
        cyl(0.038, 0.042, 0.19, x, sy + 0.11, -0.68, bottles[(i + r * 2) % bottles.length], 8);
      }
    }
    // Tall iconic stack of bright red plastic shopping baskets right beside the doorway!
    for (let b = 0; b < 6; b++) box(0.36, 0.1, 0.26, hw * 0.58, z0 + 0.06 + b * 0.11, -0.52, red);
    // Standing yellow 'ACTIE!' promo stanchion poster inside left window
    box(0.03, 1.12, 0.03, -hw * 0.72, z0 + 0.56, -0.42, M(0x9ca4ac));
    addBoard(0.46, 0.56, -hw * 0.72, z0 + 0.96, -0.4, 'ACTIE!', [['2+2 GRATIS', 'OP ALLES'], ['€1.99', '']], '#f6d020', '#d61f26', '#d61f26');
  } else return false;
  return true;
}
