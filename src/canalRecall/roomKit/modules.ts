/**
 * The kit's modules: a run of wall shelving, a display table, a counter, a mannequin. A trade is a handful of them; a
 * shop places them by its recipe (layout.ts) in its own palette. A module stands with its back at y = 0, facing +y,
 * centred on x = 0; `hang` modules hang from the ceiling at z = 0.
 */
import { dice, KitMesh, paint, type Lod, type Paint } from './mesh.js';
import { ACC, ACC2, ALL, backPanel, COL, counter, drawers, FIX, g, GLOSSY, GLOW, SOFT, till, type Module } from './common.js';
import { BAR } from './trades/bar.js';
import { BREW } from './trades/brew.js';
import { CARE } from './trades/care.js';
import { DEPT } from './trades/dept.js';
import { CUISINE } from './trades/cuisine.js';
import { FASHION } from './trades/fashion.js';
import { WEAR } from './trades/wear.js';
import { FOOD } from './trades/food.js';
import { GIFTS } from './trades/gifts.js';
import { GROCER } from './trades/grocer.js';
import { HOME } from './trades/home.js';
import { LARDER } from './trades/larder.js';
import { OFFICE } from './trades/office.js';
import { PLAY } from './trades/play.js';
import { poster, POSTERS } from './trades/posters.js';
import { RESTAURANT } from './trades/restaurant.js';
import { SALON } from './trades/salon.js';
import { SHOW } from './trades/show.js';
import { SMOKE } from './trades/smoke.js';
import { SOUND } from './trades/sound.js';
import { STUDIO } from './trades/studio.js';
import { SUPER } from './trades/super.js';
import { SYNTH } from './trades/synth.js';
import { TAKEAWAY } from './trades/takeaway.js';
import { TELCO } from './trades/telco.js';
import { WEED } from './trades/weed.js';
import { WHEELS } from './trades/wheels.js';
import { BURGER } from './trades/burger.js';
import { CLUB } from './trades/club.js';
import { DIY } from './trades/diy.js';
import { DUCK } from './trades/duck.js';
import { LAMPS } from './trades/lamps.js';
import { PETS } from './trades/pets.js';
import { RUGS } from './trades/rugs.js';
import { TURKISH } from './trades/turkish.js';
import { WHITE_GOODS } from './trades/white.js';
import { YOGA } from './trades/yoga.js';
import { board, BLACK, CHROME, croissant, cup, DARK, heap, hung, mannequin, muffin, pair, pendant, plant, plinth, stack, sweetJar, swirl, trousers, WHITE, type ShoeKind } from './pieces.js';

import { POSTER } from './shopArt.js';

export { COL } from './common.js';
export type { Module, Trade } from './common.js';

const GUM = paint('#c98a4b'), CREPE = paint('#e9dcc2');

function shelfShoes(m: KitMesh, seed: number, w: number, rows: number, z0: number, dz: number, kinds: ShoeKind[]): void {
  const roll = dice(seed), n = Math.round(w / 0.3);
  // One pair of each kind and coat is modelled per (kind, coat) and copied along the shelves.
  const coats = new Map<string, KitMesh>();
  for (let r = 0; r < rows; r++) {
    const z = z0 + r * dz, kind = kinds[r % kinds.length];
    board(m, -w / 2, w / 2, 0.02, 0.3, z, FIX, GLOW);
    for (let i = 0; i < n; i++) {
      const c = (Math.floor(roll() * 3) + r * 2) % COL.goodsCount, key = `${kind}${c}`;
      if (!coats.has(key)) coats.set(key, pair(m.lod, kind, g(c), kind === 'boot' ? GUM : kind === 'runner' ? WHITE : CREPE, kind === 'boot' ? DARK : g(c + 3)));
      m.add(coats.get(key)!, { at: [-w / 2 + (i + 0.5) * w / n, 0.165, z], yaw: (roll() - 0.5) * 0.24 + 0.35 * (i % 2 ? 1 : -1) * (kind === 'boot' ? 0.4 : 1) });
    }
  }
}
const shoesWall = (kinds: ShoeKind[], seed: number) => (lod: Lod): KitMesh => {
  const m = new KitMesh(lod); backPanel(m, 1.2, 2.2, SOFT, 0.5); drawers(m, 1.2, 0.5, 0.34, 2, FIX); shelfShoes(m, seed, 1.18, 4, 0.72, 0.385, kinds);
  m.box(-0.6, 0.6, 0, 0.1, 2.2, 2.24, FIX, { r: 0.006 });
  return m;
};

const MODULES_LIST: Module[] = [
  // ---- Shoes -------------------------------------------------------------------------------------------------------
  { id: 'shoes-wall-boots', trade: 'shoes', w: 1.2, d: 0.36, h: 2.24, at: 'wall', build: shoesWall(['boot', 'boot', 'sneaker', 'boot'], 11) },
  { id: 'shoes-wall-mixed', trade: 'shoes', w: 1.2, d: 0.36, h: 2.24, at: 'wall', build: shoesWall(['sneaker', 'runner', 'sneaker', 'boot'], 23) },
  { id: 'shoes-wall-boxes', trade: 'shoes', w: 1.2, d: 0.36, h: 2.24, at: 'wall', build: lod => {
    const m = new KitMesh(lod), roll = dice(5); backPanel(m, 1.2, 2.24, SOFT);
    for (let c = 0; c < 4; c++) { let z = 0.02; const n = 11 + Math.floor(roll() * 5); for (let i = 0; i < n; i++) { const x = -0.45 + c * 0.3 + (roll() - 0.5) * 0.02, y = (roll() - 0.5) * 0.02, body = roll() < 0.65 ? ACC : roll() < 0.6 ? WHITE : ACC2, h = 0.125; m.box(x - 0.142, x + 0.142, 0.02, 0.33 + y, z, z + h - 0.035, body, { r: 0.004, skip: '-y' }); m.box(x - 0.146, x + 0.146, 0.02, 0.336 + y, z + h - 0.035, z + h, roll() < 0.8 ? ACC2 : WHITE, { r: 0.004, skip: '-y' }); if (lod === 0) m.rect([x + 0.06, 0.332 + y, z + 0.02], [-0.07, 0, 0], [0, 0, 0.05], WHITE); z += h + 0.002; } }
    return m;
  } },
  { id: 'shoes-table', trade: 'shoes', w: 1.5, d: 0.8, h: 1.1, at: 'floor', build: lod => {
    const m = new KitMesh(lod);
    m.box(-0.75, 0.75, 0, 0.8, 0.62, 0.68, FIX, { r: 0.012, step: 0.2 }); m.box(-0.66, 0.66, 0.08, 0.72, 0.16, 0.2, FIX, { r: 0.008, step: 0.2 });
    for (const x of [-0.69, 0.69]) for (const y of [0.06, 0.74]) m.box(x - 0.03, x + 0.03, y - 0.03, y + 0.03, 0, 0.62, FIX, { r: 0.006, skip: '-z+z' });
    m.box(-0.28, 0.28, 0.12, 0.44, 0.68, 0.84, SOFT, { r: 0.012, skip: '-z', step: 0.12 });
    const kinds: ShoeKind[] = ['boot', 'sneaker', 'boot'];
    for (const [i, [x, y, z]] of ([[-0.5, 0.42, 0.68], [0, 0.28, 0.84], [0.5, 0.42, 0.68]] as const).entries()) m.add(pair(lod, kinds[i], g(i * 2 + 1), i % 2 ? CREPE : GUM, i % 2 ? g(i + 4) : DARK), { at: [x, y, z], yaw: 0.5 - i * 0.5, s: 1.06 });
    for (const [i, x] of [-0.42, -0.1, 0.24, 0.54].entries()) { m.box(x - 0.15, x + 0.12, 0.2, 0.62, 0.2, 0.32, i % 2 ? ACC2 : ACC, { r: 0.004 }); if (i < 2) m.box(x - 0.14, x + 0.13, 0.21, 0.63, 0.322, 0.44, i % 2 ? ACC : ACC2, { r: 0.004 }); }
    return m;
  } },
  { id: 'shoes-window', trade: 'shoes', w: 1.6, d: 0.55, h: 0.9, at: 'window', build: lod => {
    const m = new KitMesh(lod), steps: Array<[number, number, number]> = [[-0.55, 0.28, 0.3], [-0.12, 0.24, 0.52], [0.3, 0.28, 0.22], [0.64, 0.24, 0.42]], kinds: ShoeKind[] = ['boot', 'boot', 'sneaker', 'runner'];
    for (const [i, [x, y, h]] of steps.entries()) { plinth(m, x, y, 0.38, 0.4, h, i % 2 ? ACC : SOFT); m.add(pair(lod, kinds[i], g(i), i < 2 ? GUM : WHITE, i < 2 ? DARK : g(i + 3)), { at: [x, y, h], yaw: [0.7, -0.5, 0.6, -0.7][i], s: 1.12 }); }
    return m;
  } },
  { id: 'shoes-bench', trade: 'shoes', w: 1.3, d: 0.45, h: 0.46, at: 'floor', build: lod => {
    const m = new KitMesh(lod); m.box(-0.65, 0.65, 0, 0.45, 0.34, 0.46, ACC, { r: 0.035, step: 0.2 }); for (const x of [-0.55, 0.55]) m.box(x - 0.02, x + 0.02, 0.05, 0.4, 0, 0.34, DARK, { skip: '-z+z' });
    return m;
  } },
  // ---- Sportswear --------------------------------------------------------------------------------------------------
  ...(['tops', 'legs'] as const).map((what, v): Module => ({ id: `sports-rail-${what}`, trade: 'sports', w: 1.2, d: 0.5, h: 2.2, at: 'wall', build: lod => {
    const m = new KitMesh(lod), roll = dice(31 + v); backPanel(m, 1.2, 2.2, SOFT);
    // A lit slot behind the rail, garments face out in runs of one colour, trainers and bottles on the shelf above.
    m.rect([0.56, 0.02, 1.76], [-1.12, 0, 0], [0, 0, 0.022], GLOW); m.tube([[-0.58, 0.27, 1.66], [0.58, 0.27, 1.66]], 0.012, CHROME); for (const x of [-0.55, 0.55]) m.box(x - 0.01, x + 0.01, 0.01, 0.27, 1.65, 1.67, CHROME);
    const made = new Map<number, KitMesh>();
    if (what === 'tops') { for (let i = 0; i < 9; i++) { const c = Math.floor(i / 3) * 2 + v; if (!made.has(c)) made.set(c, hung(lod, g(c), { sleeve: c % 4 === 2 ? 'long' : 'short', hood: c % 4 === 2, print: c % 4 === 0 ? WHITE : undefined })); m.add(made.get(c)!, { at: [-0.47 + i * 0.118, 0.27, 1.66], yaw: 0.92 + (roll() - 0.5) * 0.16 }); } }
    else { for (let i = 0; i < 8; i++) { const c = Math.floor(i / 2) * 2 + 1; if (!made.has(c)) made.set(c, trousers(lod, g(c))); m.add(made.get(c)!, { at: [-0.46 + i * 0.131, 0.27, 1.66], yaw: 0.85 + (roll() - 0.5) * 0.16 }); } }
    board(m, -0.6, 0.6, 0.02, 0.34, 1.86, FIX, GLOW);
    for (let i = 0; i < 3; i++) m.add(pair(lod, 'runner', g(i * 2), WHITE, g(i * 2 + 1)), { at: [-0.4 + i * 0.4, 0.18, 1.86], yaw: 1.1 - i * 0.2 });
    if (what === 'tops') { board(m, -0.6, 0.6, 0.02, 0.42, 0.36, FIX); for (let i = 0; i < 4; i++) stack(m, -0.45 + i * 0.3, 0.22, 0.36, 4, [g(i * 2), g(i * 2 + 1)], roll, 0.25, 0.28); }
    else { board(m, -0.6, 0.6, 0.02, 0.42, 0.24, FIX); for (let i = 0; i < 3; i++) { const x = -0.4 + i * 0.4; m.box(x - 0.15, x + 0.15, 0.08, 0.36, 0.24, 0.42, i % 2 ? ACC : g(i + 3), { r: 0.04 }); if (lod === 0) m.tube([[x - 0.07, 0.22, 0.41], [x - 0.05, 0.22, 0.49], [x + 0.05, 0.22, 0.49], [x + 0.07, 0.22, 0.41]], 0.008, DARK); } }
    return m;
  } })),
  { id: 'sports-poster', trade: 'sports', w: 1.2, d: 0.14, h: 2.2, at: 'wall', build: lod => {
    // A lit poster: a figure mid-press in the brand's colour.
    const m = new KitMesh(lod), z = 0.35, h = 1.75; m.box(-0.58, 0.58, 0.01, 0.07, z - 0.03, z + h + 0.03, BLACK, { r: 0.01, skip: '-y' });
    const bg = paint(COL.accent, { glow: true, k: 0.95 }), fig = paint('#26262c', { glow: true }), hi = paint('#fbf7ee', { glow: true }), y = 0.08;
    m.rect([0.55, y - 0.004, z], [-1.1, 0, 0], [0, 0, h], bg);
    if (lod < 2) {
      const limb = (a: [number, number], b: [number, number], r0: number, r1: number, c: Paint) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l; const p = [[a[0] + nx * r0, a[1] + nz * r0], [b[0] + nx * r1, b[1] + nz * r1], [b[0] - nx * r1, b[1] - nz * r1], [a[0] - nx * r0, a[1] - nz * r0]]; const i = p.map(q => m.vert([q[0], y + 0.008, z + q[1]], [0, 1, 0], c)); m.idx.push(i[0], i[1], i[2], i[0], i[2], i[3]); };
      const disc = (x: number, zz: number, r: number, c: Paint, y1 = y) => { const n = lod === 0 ? 18 : 8, mid = m.vert([x, y1, z + zz], [0, 1, 0], c), f = Array.from({ length: n }, (_, k) => m.vert([x - Math.cos(k / n * 6.2832) * r, y1, z + zz + Math.sin(k / n * 6.2832) * r], [0, 1, 0], c)); for (let k = 0; k < n; k++) m.idx.push(mid, f[k], f[(k + 1) % n]); };
      disc(0.05, 1.02, 0.42, hi, y + 0.004);
      limb([0, 0.62], [0.02, 0.98], 0.1, 0.16, fig); disc(0.02, 1.14, 0.082, fig, y + 0.008); limb([-0.12, 0.98], [-0.25, 1.16], 0.055, 0.045, fig); limb([-0.25, 1.16], [-0.24, 1.42], 0.045, 0.032, fig); limb([0.16, 0.98], [0.28, 1.16], 0.055, 0.045, fig); limb([0.28, 1.16], [0.27, 1.42], 0.045, 0.032, fig);
      limb([-0.05, 0.62], [-0.2, 0.36], 0.09, 0.062, fig); limb([-0.2, 0.36], [-0.17, 0.08], 0.058, 0.036, fig); limb([0.05, 0.62], [0.21, 0.36], 0.09, 0.062, fig); limb([0.21, 0.36], [0.2, 0.08], 0.058, 0.036, fig);
      limb([-0.46, 1.44], [0.48, 1.44], 0.012, 0.012, fig); for (const x of [-0.43, -0.37, 0.39, 0.45]) limb([x, 1.31], [x, 1.57], 0.022, 0.022, fig);
    }
    return m;
  } },
  { id: 'sports-weights', trade: 'sports', w: 1.3, d: 0.55, h: 1.0, at: 'floor', build: lod => {
    const m = new KitMesh(lod); for (const x of [-0.6, 0.6]) m.box(x - 0.03, x + 0.03, 0.02, 0.5, 0, 0.9, DARK, { r: 0.006, skip: '-z' });
    for (const [r, z] of [[0, 0.3], [1, 0.62]] as const) { m.box(-0.6, 0.6, 0.08, 0.44, z - 0.03, z, DARK, { r: 0.006 });
      for (let i = 0; i < 4; i++) { const x = -0.44 + i * 0.29, s = 0.062 + 0.008 * r, c = i % 2 ? ACC : BLACK; m.tube([[x, 0.12, z + s], [x, 0.4, z + s]], 0.014, CHROME); for (const y of [0.14, 0.38]) m.tube([[x, y - 0.045, z + s], [x, y + 0.045, z + s]], s, c, { seg: [6, 6, 4][lod], caps: true }); } }
    for (let i = 0; i < 3; i++) { const x = -0.38 + i * 0.38; m.ball(x, 0.26, 0.99, 0.085, i === 1 ? ACC : g(i + 2, { gloss: true })); if (lod < 2) m.tube([[x - 0.05, 0.26, 1.05], [x - 0.052, 0.26, 1.12], [x, 0.26, 1.145], [x + 0.052, 0.26, 1.12], [x + 0.05, 0.26, 1.05]], 0.014, DARK); }
    m.box(-0.62, 0.62, 0.06, 0.46, 0.87, 0.9, DARK, { r: 0.006 });
    return m;
  } },
  { id: 'sports-table', trade: 'sports', w: 1.4, d: 0.75, h: 1.0, at: 'floor', build: lod => {
    const m = new KitMesh(lod), roll = dice(77); m.box(-0.7, 0.7, 0, 0.75, 0.7, 0.75, FIX, { r: 0.012, step: 0.2 }); m.box(-0.62, 0.62, 0.06, 0.69, 0, 0.7, SOFT, { r: 0.01, skip: '-z+z', step: 0.25 });
    for (let i = 0; i < 4; i++) stack(m, -0.51 + i * 0.34, 0.5, 0.75, 3 + (i % 3), [g(i * 2), g(i * 2 + 1), g(i * 2)], roll, 0.29, 0.32);
    for (let i = 0; i < 5; i++) { const x = -0.52 + i * 0.26; m.lathe(x, 0.17, [[0.034, 0.75], [0.036, 0.9], [0.03, 0.94], [0.02, 0.95], [0.02, 0.985], [0.012, 0.99]], (k) => (k > 2 ? DARK : g(i + 1, { gloss: true })), { cap1: true }); }
    return m;
  } },
  ...([['a', 'stand', 'f', false, true], ['b', 'stride', 'm', true, false], ['c', 'hip', 'f', false, false], ['d', 'stand', 'm', false, false]] as const).map(([v, stance, build, shorts, crop], i): Module => ({ id: `sports-figure-${v}`, trade: 'sports', w: 0.75, d: 0.6, h: 1.85, at: 'window', build: lod => {
    const m = new KitMesh(lod); return m.add(mannequin(lod, stance, { skin: paint(i % 2 ? '#d9d3ca' : '#4a4643'), top: g(i * 2), legs: g(v === 'd' ? 3 : i * 2 + (crop ? 0 : 1)), feet: g(i + 5), trim: ACC, build, shorts, crop, hoodie: v === 'c' || v === 'd' }), { at: [0, 0.3, 0], yaw: [0.2, -0.45, -0.15, 0.25][i] });
  } })),
  // ---- Sweets ------------------------------------------------------------------------------------------------------
  { id: 'candy-wall-mix', trade: 'candy', w: 1.2, d: 0.5, h: 2.2, at: 'wall', build: lod => {
    // Pick and mix: four tiers of tilted bins, each heaped with one or two sweets, a scoop here and there.
    const m = new KitMesh(lod), roll = dice(41); backPanel(m, 1.2, 2.2, SOFT);
    m.box(-0.6, 0.6, 0.01, 0.46, 0, 0.42, ACC, { r: 0.012, skip: '-y-z', step: 0.2 });
    for (let r = 0; r < 4; r++) { const z = 0.44 + r * 0.38, d0 = 0.03, d1 = 0.46 - r * 0.045;
      m.box(-0.6, 0.6, d0, d1, z - 0.02, z, WHITE, { skip: '-y', r: 0.004 }); m.rect([0.6, d1 + 0.004, z - 0.018], [-1.2, 0, 0], [0, 0, 0.075], r % 2 ? ACC2 : ACC, 0.3);
      for (let i = 0; i < 4; i++) { const x0 = -0.585 + i * 0.2925, c = Math.floor(roll() * 8), mix = roll() < 0.45 ? [GLOSSY[c]] : roll() < 0.6 ? [GLOSSY[c], GLOSSY[(c + 3) % 8]] : GLOSSY; heap(m, x0 + 0.008, x0 + 0.284, d0 + 0.02, d1 - 0.008, z + 0.05, z + 0.17, mix, roll); if (lod === 0) { m.box(x0 - 0.005, x0 + 0.003, d0, d1, z, z + 0.13, paint('#e6eef0', { gloss: true })); if ((i + r) % 3 === 0) { m.box(x0 + 0.1, x0 + 0.18, d1 - 0.1, d1 - 0.02, z + 0.085, z + 0.12, CHROME, { r: 0.012 }); m.tube([[x0 + 0.14, d1 - 0.03, z + 0.11], [x0 + 0.15, d1 + 0.05, z + 0.15]], 0.008, CHROME); } } } }
    m.box(-0.6, 0.6, 0.01, 0.2, 2.02, 2.2, ACC, { r: 0.012, skip: '-y' }); for (let i = 0; i < 6; i++) m.ball(-0.5 + i * 0.2, 0.205, 2.11, 0.034, GLOW);
    return m;
  } },
  { id: 'candy-wall-jars', trade: 'candy', w: 1.2, d: 0.36, h: 2.2, at: 'wall', build: lod => {
    const m = new KitMesh(lod), roll = dice(43); backPanel(m, 1.2, 2.2, SOFT, 0.5); drawers(m, 1.2, 0.5, 0.36, 3, ACC);
    for (let r = 0; r < 4; r++) { const z = 0.6 + r * 0.4; board(m, -0.6, 0.6, 0.02, 0.27, z, WHITE, GLOW); for (let i = 0; i < 6; i++) { const c = (i + r * 3) % 8; sweetJar(m, -0.5 + i * 0.2, 0.15, z, 0.082, 0.27, roll() < 0.4 ? GLOSSY : [GLOSSY[c], g(c, { gloss: true, k: 0.82 })], r % 2 ? ACC : ACC2, roll); } }
    return m;
  } },
  { id: 'candy-wall-lollies', trade: 'candy', w: 1.2, d: 0.3, h: 2.2, at: 'wall', build: lod => {
    // Swirl lollies fanned on a striped board, with candy-cane posts.
    const m = new KitMesh(lod), n = [10, 6, 4][lod]; for (let i = 0; i < n; i++) m.rect([0.6 - 1.2 * i / n, 0.012, 0.5], [-1.2 / n, 0, 0], [0, 0, 1.7], i % 2 ? WHITE : ACC2); drawers(m, 1.2, 0.5, 0.36, 3, ACC);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - (r % 2); i++) { const c = (r * 3 + i * 2) % 8; m.add(swirl(lod, 0.115, g(c, { gloss: true }), WHITE, 0.2), { at: [-0.42 + i * 0.28 + (r % 2) * 0.14, 0.1, 0.55 + r * 0.5], tilt: -0.12 }); }
    for (const x of [-0.57, 0.57]) { const rows = lod === 0 ? 17 : 6; m.lathe(x, 0.2, Array.from({ length: rows }, (_, i) => [0.045, i * 2.2 / (rows - 1)] as const), i => (i % 2 ? WHITE : paint('#d8283c', { gloss: true })), { seg: lod === 0 ? 10 : 5 }); }
    return m;
  } },
  { id: 'candy-counter', trade: 'candy', w: 1.6, d: 0.6, h: 1.4, at: 'floor', build: lod => {
    const m = new KitMesh(lod), roll = dice(47), n = [10, 6, 4][lod]; counter(m, 1.6, 0.6, ACC, WHITE, false); for (let i = 0; i < n; i += 2) m.rect([0.8 - 1.6 * i / n, 0.604, 0.1], [-1.6 / n, 0, 0], [0, 0, 0.86], WHITE, 0.4);
    sweetJar(m, -0.62, 0.36, 1.02, 0.1, 0.32, GLOSSY, ACC2, roll); sweetJar(m, -0.36, 0.36, 1.02, 0.1, 0.32, [GLOSSY[0], GLOSSY[4]], ACC2, roll); sweetJar(m, -0.1, 0.36, 1.02, 0.1, 0.32, [GLOSSY[2], GLOSSY[6]], ACC2, roll); till(m, 0.5, 0.2);
    return m;
  } },
  { id: 'candy-barrels', trade: 'candy', w: 1.5, d: 0.7, h: 1.15, at: 'window', build: lod => {
    // At the glass: barrels brimming with wrapped sweets, a pot of swirl lollies standing over them.
    const m = new KitMesh(lod), roll = dice(53), seg = [18, 9, 6][lod];
    for (const [i, [x, y, r, h]] of ([[-0.52, 0.36, 0.23, 0.56], [0.52, 0.36, 0.23, 0.56], [0, 0.42, 0.25, 0.44]] as const).entries()) {
      const rows = lod === 0 ? 8 : 3; m.lathe(x, y, Array.from({ length: rows + 1 }, (_, j) => { const t = j / rows; return [r * (0.86 + 0.16 * Math.sin(t * Math.PI)), h * t] as const; }), (_, k) => (k % 2 ? FIX : paint(COL.fixture, { k: 0.86 })), { seg, cap1: false });
      for (const t of [0.2, 0.8]) m.lathe(x, y, [[r * (0.875 + 0.16 * Math.sin(t * Math.PI)), h * t - 0.016], [r * (0.875 + 0.16 * Math.sin(t * Math.PI)), h * t + 0.016]], DARK, { seg, cap1: false });
      const fill = i === 0 ? [GLOSSY[0], GLOSSY[3], GLOSSY[5]] : i === 1 ? [GLOSSY[1], GLOSSY[6]] : GLOSSY;
      m.lathe(x, y, [[r * 0.85, h - 0.02], [r * 0.6, h + 0.05], [r * 0.2, h + 0.085]], () => fill[Math.floor(roll() * fill.length)], { seg });
      if (lod < 2) for (let k = 0, nb = lod === 0 ? 44 : 12; k < nb; k++) { const a = k * 2.4, q = Math.sqrt((k + 0.5) / nb), rr = q * r * 0.8; m.ball(x + Math.cos(a) * rr, y + Math.sin(a) * rr, h + 0.095 * (1 - q * q) + 0.005, lod === 0 ? 0.0255 : 0.042, fill[Math.floor(roll() * fill.length)], { sx: 1.25, sz: 0.8 }); }
      if (i < 2) for (let k = 0; k < 5; k++) m.add(swirl(lod, 0.1 + 0.02 * (k % 2), g(k * 3 + i, { gloss: true }), k % 2 ? ACC2 : WHITE, 0.3 + 0.09 * (k % 3)), { at: [x + (k - 2) * 0.075, y - 0.1 + 0.02 * k, h], roll: (k - 2) * 0.16, tilt: -0.1 });
    }
    return m;
  } },
  // ---- Cafe --------------------------------------------------------------------------------------------------------
  { id: 'cafe-bar', trade: 'cafe', w: 2.4, d: 0.75, h: 1.5, at: 'floor', build: lod => {
    const m = new KitMesh(lod), W = 2.4; counter(m, W, 0.7, FIX, paint('#efe9dd', { gloss: true }), true);
    // Espresso machine: a rounded body, cup rail with cups, two group heads seen from the street side.
    m.box(-0.98, -0.28, 0.12, 0.56, 1.06, 1.42, ACC, { r: 0.03 }); m.box(-0.94, -0.32, 0.16, 0.52, 1.42, 1.44, CHROME, { r: 0.006 }); m.rect([-0.34, 0.562, 1.14], [-0.58, 0, 0], [0, 0, 0.2], CHROME); for (const x of [-0.92, -0.34]) m.tube([[x, 0.2, 1.02], [x, 0.2, 1.06]], 0.025, DARK, { caps: true });
    for (let i = 0; i < 6; i++) cup(m, -0.88 + i * 0.1, 0.28 + (i % 2) * 0.12, 1.44, WHITE, { yaw: i });
    if (lod === 0) { m.ball(-0.63, 0.566, 1.24, 0.04, WHITE, { sy: 0.2 }); m.tube([[-0.24, 0.46, 1.36], [-0.17, 0.5, 1.3], [-0.17, 0.5, 1.14]], 0.007, CHROME); }
    // Pastry case: two glass-lit shelves of croissants and muffins.
    m.box(0.02, 0.92, 0.14, 0.62, 1.02, 1.05, DARK); m.box(0.02, 0.92, 0.14, 0.17, 1.05, 1.42, SOFT, { skip: '-y' }); m.box(0.02, 0.92, 0.14, 0.62, 1.42, 1.44, CHROME, { r: 0.005 }); m.rect([0.9, 0.6, 1.418], [0, -0.4, 0], [-0.86, 0, 0], GLOW); for (const x of [0.026, 0.914]) m.box(x - 0.006, x + 0.006, 0.6, 0.62, 1.05, 1.42, CHROME); m.box(0.03, 0.91, 0.18, 0.46, 1.225, 1.235, paint('#e8f0f0', { gloss: true }));
    const cr = croissant(lod); for (let i = 0; i < 5; i++) { m.add(cr, { at: [0.12 + i * 0.17, 0.46, 1.05], yaw: 0.2 * (i % 3), s: 1.15 }); muffin(m, 0.11 + i * 0.09, 0.32, 1.235, i % 2 ? paint('#6b3f24') : paint('#d9a55c'), paint(COL.accent2)); if (i < 4) m.box(0.57 + i * 0.08, 0.63 + i * 0.08, 0.27, 0.39, 1.235, 1.3, i % 2 ? paint('#f0c8cf') : paint('#7a4a2c'), { r: 0.01 }); }
    till(m, 1.06, 0.3);
    return m;
  } },
  { id: 'cafe-back', trade: 'cafe', w: 1.2, d: 0.34, h: 2.3, at: 'wall', build: lod => {
    // Behind the bar: tiles to shoulder height, then shelves of cups, coffee bags and a plant.
    const m = new KitMesh(lod), roll = dice(61); m.rect([0.6, 0.012, 0], [-1.2, 0, 0], [0, 0, 2.3], ACC2, 0.25);
    if (lod === 0) for (let r = 0; r < 8; r++) for (let i = 0; i < 6; i++) { const x = -0.6 + i * 0.2 + (r % 2 ? 0.1 : 0); if (x > 0.45) continue; m.box(x + 0.004, x + 0.196, 0.012, 0.019, 0.62 + r * 0.084, 0.62 + r * 0.084 + 0.078, paint(COL.accent2, { gloss: true, k: 0.94 + roll() * 0.14 }), { skip: '-y' }); }
    for (const [r, z] of [[0, 1.36], [1, 1.72], [2, 2.04]] as const) { board(m, -0.6, 0.6, 0.02, 0.27, z, FIX, GLOW);
      if (r === 0) for (let i = 0; i < 9; i++) for (let k = 0; k < (i % 3 ? 2 : 1); k++) cup(m, -0.52 + i * 0.13, 0.14, z + k * 0.05, i % 4 === 1 ? ACC : WHITE, { s: 1.1, yaw: i * 1.3 });
      if (r === 1) for (let i = 0; i < 7; i++) { const x = -0.5 + i * 0.165; m.box(x - 0.055, x + 0.055, 0.09, 0.2, z, z + 0.2, g(i, {}), { r: 0.014 }); if (lod === 0) { m.rect([x + 0.035, 0.202, z + 0.05], [-0.07, 0, 0], [0, 0, 0.07], WHITE); m.box(x - 0.056, x + 0.056, 0.088, 0.202, z + 0.185, z + 0.2, DARK, { r: 0.004 }); } }
      if (r === 2) { m.add(plant(lod, 0.34, ACC, roll), { at: [-0.35, 0.15, z], s: 0.85 }); for (let i = 0; i < 4; i++) m.lathe(0 + i * 0.13, 0.15, [[0.036, z], [0.038, z + 0.13], [0.014, z + 0.18], [0.014, z + 0.23]], g(i + 2, { gloss: true })); } }
    return m;
  } },
  { id: 'cafe-menu', trade: 'cafe', w: 1.2, d: 0.08, h: 2.3, at: 'wall', build: lod => {
    const m = new KitMesh(lod), roll = dice(67); m.rect([0.6, 0.012, 0], [-1.2, 0, 0], [0, 0, 2.3], ACC2, 0.25); m.box(-0.56, 0.56, 0.012, 0.045, 1.24, 2.14, FIX, { r: 0.008, skip: '-y' }); m.rect([0.525, 0.047, 1.275], [-1.05, 0, 0], [0, 0, 0.83], paint('#26302c'), 0.3);
    if (lod < 2) for (let c = 0; c < 2; c++) for (let r = 0; r < 7; r++) { const x = 0.47 - c * 0.52, z = 1.98 - r * 0.098, w = r ? 0.16 + roll() * 0.12 : 0.24, chalk = r ? paint('#ece8da') : ACC; m.rect([x, 0.0485, z], [-w, 0, 0], [0, 0, r ? 0.026 : 0.042], chalk, 9); if (r) m.rect([x - 0.36, 0.0485, z], [-0.06, 0, 0], [0, 0, 0.026], chalk, 9); }
    m.box(-0.6, 0.6, 0.01, 0.4, 0, 0.92, FIX, { r: 0.008, skip: '-y-z', step: 0.25 }); m.box(-0.61, 0.61, 0.01, 0.42, 0.92, 0.95, WHITE, { r: 0.006 });
    for (let i = 0; i < 4; i++) cup(m, -0.4 + i * 0.12, 0.22, 0.95, WHITE, { yaw: i });
    return m;
  } },
  { id: 'cafe-table', trade: 'cafe', w: 1.5, d: 0.75, h: 0.95, at: 'floor', build: lod => {
    const m = new KitMesh(lod), top = paint(COL.fixture, { gloss: true }); m.lathe(0, 0.38, [[0.21, 0], [0.2, 0.018], [0.03, 0.03], [0.026, 0.7]], BLACK, { cap1: false }); m.lathe(0, 0.38, [[0.33, 0.7], [0.345, 0.712], [0.345, 0.728], [0.335, 0.735]], top, { seg: [22, 10, 6][lod] });
    cup(m, -0.13, 0.42, 0.735, WHITE, { saucer: true, s: 1.1 }); cup(m, 0.14, 0.32, 0.735, ACC, { saucer: true, s: 1.1, yaw: 2 }); m.lathe(0.02, 0.52, [[0.07, 0.735], [0.085, 0.744]], WHITE); m.add(croissant(lod), { at: [0.02, 0.51, 0.745] });
    m.lathe(0.02, 0.22, [[0.026, 0.735], [0.034, 0.78], [0.018, 0.82], [0.022, 0.83]], g(3, { gloss: true }), { cap1: false }); if (lod < 2) for (let k = 0; k < 3; k++) { m.tube([[0.02, 0.22, 0.82], [0.02 + (k - 1) * 0.035, 0.22, 0.93]], 0.0025, paint('#5f8f4a'), { seg: 3 }); m.ball(0.02 + (k - 1) * 0.037, 0.22, 0.94, 0.017, g(k + 1)); }
    for (const s of [-1, 1]) { const c = new KitMesh(lod), seatH = 0.455, leg = lod === 0 ? 6 : 3; c.lathe(0, 0, [[0.17, seatH - 0.02], [0.2, seatH - 0.008], [0.195, seatH + 0.012], [0.05, seatH + 0.004]], s < 0 ? ACC : g(5), { seg: [16, 8, 5][lod] }); for (const [x, y] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) c.tube([[x, y, seatH - 0.01], [x * 1.25, y * 1.25, 0]], 0.012, FIX, { seg: leg }); const back = Array.from({ length: lod === 0 ? 9 : 5 }, (_, i, ) => { const a = Math.PI * (i / (lod === 0 ? 8 : 4)); return [Math.cos(a) * 0.18, -0.15 - Math.sin(a) * 0.04, seatH + 0.12 + Math.sin(a) * 0.27] as [number, number, number]; }); c.tube([[0.17, -0.12, seatH], ...back, [-0.17, -0.12, seatH]], 0.013, FIX, { seg: leg }); if (lod < 2) c.tube([[-0.165, -0.17, seatH + 0.2], [0, -0.195, seatH + 0.205], [0.165, -0.17, seatH + 0.2]], 0.03, FIX, { seg: leg, flat: 0.4 }); m.add(c, { at: [s * 0.55, 0.38 - s * 0.03, 0], yaw: s * 1.35 }); }
    return m;
  } },
  { id: 'cafe-window-bar', trade: 'cafe', w: 1.6, d: 0.5, h: 1.2, at: 'window', build: lod => {
    // A bar along the glass: stools, cups, a small plant; low enough to see over.
    const m = new KitMesh(lod), roll = dice(71); m.box(-0.8, 0.8, 0.2, 0.5, 0.86, 0.9, FIX, { r: 0.01, step: 0.2 }); for (const x of [-0.76, 0.76]) m.box(x - 0.02, x + 0.02, 0.24, 0.46, 0, 0.86, DARK, { skip: '-z+z' });
    for (const x of [-0.45, 0.4]) { m.lathe(x, 0.02, [[0.15, 0.6], [0.165, 0.615], [0.16, 0.64]], ACC); m.tube([[x, 0.02, 0.02], [x, 0.02, 0.6]], 0.018, BLACK); m.lathe(x, 0.02, [[0.16, 0], [0.15, 0.02]], BLACK); m.lathe(x, 0.02, [[0.11, 0.22], [0.115, 0.23]], CHROME, { cap1: false }); }
    cup(m, -0.42, 0.36, 0.9, ACC2, { saucer: true, s: 1.15 }); cup(m, 0.35, 0.36, 0.9, WHITE, { saucer: true, s: 1.15, yaw: 2.4 }); m.add(plant(lod, 0.32, SOFT, roll), { at: [0.02, 0.35, 0.9] }); m.box(0.55, 0.72, 0.26, 0.46, 0.9, 0.915, g(2)); m.box(0.56, 0.71, 0.27, 0.45, 0.915, 0.928, g(6));
    return m;
  } },
  { id: 'cafe-bench', trade: 'cafe', w: 1.2, d: 0.55, h: 1.05, at: 'wall', build: lod => {
    const m = new KitMesh(lod); m.rect([0.6, 0.012, 0], [-1.2, 0, 0], [0, 0, 2.3], SOFT, 0.25); m.box(-0.6, 0.6, 0.02, 0.5, 0.05, 0.36, FIX, { skip: '-y-z', step: 0.25 }); m.box(-0.59, 0.59, 0.04, 0.53, 0.36, 0.46, ACC, { r: 0.04 }); for (let i = 0; i < 3; i++) m.box(-0.59 + i * 0.395, -0.205 + i * 0.395, 0.03, 0.13, 0.5, 0.95, ACC, { r: 0.04 }); m.box(-0.2, 0.18, 0.13, 0.24, 0.47, 0.8, ACC2, { r: 0.05 });
    // A poster over the bench, and a small framed print.
    poster(m, -0.28, 1.3, 0.42, POSTER.koffie, g(1), DARK);
    for (const [x, z, w, h, c] of [[0.27, 1.45, 0.42, 0.34, 4]] as const) { m.box(x - w / 2, x + w / 2, 0.012, 0.035, z, z + h, DARK, { r: 0.004, skip: '-y' }); m.rect([x + w / 2 - 0.02, 0.037, z + 0.02], [0.04 - w, 0, 0], [0, 0, h - 0.04], WHITE, 9); m.rect([x + w / 2 - 0.06, 0.038, z + 0.06], [0.12 - w, 0, 0], [0, 0, (h - 0.12) * 0.55], g(c), 9); m.rect([x + w / 2 - 0.06, 0.038, z + 0.06 + (h - 0.12) * 0.55], [0.12 - w, 0, 0], [0, 0, (h - 0.12) * 0.45], g(c + 2), 9); }
    return m;
  } },
  // ---- Any shop ---------------------------------------------------------------------------------------------------
  { id: 'any-counter', trade: 'any', w: 1.5, d: 0.6, h: 1.35, at: 'floor', build: lod => { const m = new KitMesh(lod); counter(m, 1.5, 0.6, FIX, SOFT, true); till(m, 0.4, 0.25); m.box(-0.55, -0.35, 0.2, 0.32, 1.02, 1.28, ACC, { r: 0.008 }); if (lod === 0) m.tube([[-0.5, 0.26, 1.28], [-0.48, 0.26, 1.36], [-0.42, 0.26, 1.36], [-0.4, 0.26, 1.28]], 0.004, DARK); m.box(-0.3, -0.14, 0.24, 0.34, 1.02, 1.22, ACC2, { r: 0.008 }); return m; } },
  // The raised floor of a shop window, a metre each way: layout.ts stretches it over the bay.
  { id: 'any-deck', trade: 'any', w: 1, d: 1, h: 1, at: 'floor', build: lod => { const m = new KitMesh(lod); m.box(-0.5, 0.5, 0, 1, 0, 1, FIX, { skip: '-z' }); return m; } },
  // The places a shop leaves open (density.ts).
  { id: 'any-rest-bare', trade: 'any', w: 1.2, d: 0.03, h: 0.1, at: 'wall', build: lod => { const m = new KitMesh(lod); m.box(-0.6, 0.6, 0.004, 0.022, 0, 0.09, WHITE, { skip: '-y-z' }); return m; } },
  ...(['picture', 'hills', 'print'] as const).map((of): Module => ({ id: `any-rest-${of}`, trade: 'any', w: 1.2, d: 0.06, h: 1.9, at: 'wall', build: lod => {
    const m = new KitMesh(lod); m.box(-0.6, 0.6, 0.004, 0.022, 0, 0.09, WHITE, { skip: '-y-z' }); const [w, z0, z1] = of === 'hills' ? [0.42, 1.28, 1.84] : of === 'print' ? [0.24, 1.2, 1.86] : [0.29, 1.12, 1.88];
    m.box(-w, w, 0.012, 0.045, z0, z1, FIX, { r: 0.008, skip: '-y' }); m.rect([w - 0.035, 0.051, z0 + 0.035], [0.07 - w * 2, 0, 0], [0, 0, z1 - z0 - 0.07], of === 'hills' ? SOFT : paint('#f7f2e6'), 9);
    if (of === 'picture') { m.rect([0.18, 0.057, 1.24], [-0.36, 0, 0], [0, 0, 0.2], ACC, 9); m.ball(0.03, 0.057, 1.6, 0.11, ACC2, { sy: 0.05 }); }
    else if (of === 'hills') { m.rect([w - 0.035, 0.057, z0 + 0.035], [0.07 - w * 2, 0, 0], [0, 0, 0.16], ACC, 9); m.ball(0.17, 0.057, 1.68, 0.055, g(2), { sy: 0.05 }); m.box(-0.2, -0.04, 0.052, 0.063, z0 + 0.19, z0 + 0.36, ACC2); m.box(0.0, 0.1, 0.052, 0.063, z0 + 0.19, z0 + 0.29, g(1)); }
    else { for (let k = 0; k < 3; k++) m.ball(-0.07 + (k % 2) * 0.12, 0.057, 1.36 + k * 0.17, 0.07, k === 1 ? ACC : k ? g(4) : ACC2, { sy: 0.06 }); }
    return m;
  } })),
  { id: 'any-rest-plant', trade: 'any', w: 1.2, d: 0.5, h: 1.3, at: 'wall', build: lod => { const m = new KitMesh(lod); m.box(-0.6, 0.6, 0.004, 0.022, 0, 0.09, WHITE, { skip: '-y-z' }); return m.add(plant(lod, 1.15, ACC, dice(89)), { at: [0, 0.32, 0] }); } },
  { id: 'any-rest-shelf', trade: 'any', w: 1.2, d: 0.26, h: 1.75, at: 'wall', build: lod => {
    const m = new KitMesh(lod); m.box(-0.6, 0.6, 0.004, 0.022, 0, 0.09, WHITE, { skip: '-y-z' }); m.box(-0.42, 0.42, 0.012, 0.25, 1.32, 1.35, FIX, { r: 0.006 });
    m.box(-0.34, -0.16, 0.06, 0.2, 1.35, 1.57, ACC, { r: 0.008 }); m.lathe(0.02, 0.13, [[0.05, 1.35], [0.07, 1.44], [0.03, 1.55], [0.036, 1.58]], g(3, { gloss: true })); m.lathe(0.27, 0.13, [[0.07, 1.35], [0.075, 1.47], [0.06, 1.47]], ACC2); return m;
  } },
  { id: 'any-plant', trade: 'any', w: 0.7, d: 0.7, h: 1.5, at: 'floor', build: lod => new KitMesh(lod).add(plant(lod, 1.45, SOFT, dice(83)), { at: [0, 0.35, 0] }) },
  { id: 'any-track', trade: 'any', w: 1.4, d: 0.2, h: 0.24, at: 'hang', build: lod => { const m = new KitMesh(lod); m.box(-0.7, 0.7, -0.015, 0.015, -0.03, 0, DARK, { skip: '+z' }); for (const x of [-0.45, 0, 0.45]) { m.tube([[x, 0, -0.03], [x, -0.01, -0.09]], 0.008, DARK, { seg: 4 }); m.tube([[x, 0.05, -0.08], [x, -0.05, -0.17]], [0.032, 0.045], DARK, { caps: true }); m.ball(x, -0.052, -0.172, 0.036, GLOW, { sy: 0.6, sz: 0.6 }); } return m; } },
  { id: 'any-pendant', trade: 'any', w: 0.5, d: 0.5, h: 0.5, at: 'hang', build: lod => pendant(lod, 0.42, 0.17, ACC) },
];
export const MODULES: readonly Module[] = [...MODULES_LIST, ...RESTAURANT, ...POSTERS, ...CUISINE, ...BAR, ...FASHION, ...WEAR, ...DEPT, ...BREW, ...LARDER, ...SMOKE, ...STUDIO, ...SOUND, ...SYNTH, ...PLAY, ...TELCO, ...SUPER, ...WEED, ...SALON, ...OFFICE, ...FOOD, ...GROCER, ...TAKEAWAY, ...GIFTS, ...HOME, ...SHOW, ...WHEELS, ...CARE, ...WHITE_GOODS, ...RUGS, ...YOGA, ...DUCK, ...BURGER, ...TURKISH, ...DIY, ...LAMPS, ...PETS, ...CLUB];
export const moduleOf = (id: string): Module => { const m = MODULES.find(x => x.id === id); if (!m) throw new Error(`room kit: no module ${id}`); return m; };
export { ALL as GOODS_PAINTS };
