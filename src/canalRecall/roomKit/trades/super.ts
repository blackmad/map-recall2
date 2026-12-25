/**
 * The supermarket (David 2026-12-25 of the Albert Heijn, with photos of real ones: "it's just a grocery store"): dark metal
 * shelves packed to the edge with a strip of price tickets along each, double shelves that run away from the street with
 * the week's offer at their end, a wall of beer, lit coolers of cheese and dairy, and whole fields of fruit at the glass.
 */
import { ACC, ACC2, backPanel, COL, FIX, GLOW, type Module } from '../common.js';
import { SIGN, type Sign } from '../labels.js';
import { dice, KitMesh, paint, type Lod, type Paint, type V3 } from '../mesh.js';
import { block, product as p, stock } from '../stock.js';
import { baguette, scanned, tinLoaf, type CrustName } from '../bread.js';
import { DARK } from '../pieces.js';
import { crate, type Row } from './grocer.js';

const mod = (id: string, at: Module['at'], w: number, d: number, h: number, build: Module['build']): Module => ({ id: `super-${id}`, trade: 'super', w, d, h, at, build });
const TICKET = paint('#f3f1ea'), COOL = paint('#eef6f8', { glow: true }), FRAME = paint('#26282a'), WOOD = paint('#9c7248'), WOOD_DARK = paint('#7f5a37'), OAK = paint('#c39a68'), BOARD = paint(COL.dark);

/** What stands on each shelf, bottom first; a name's packs stand side by side. */
const BEER: Row[] = [
  [[p('pils', 3, 1.5), 3], [p('nulnul', 2, 1.5), 2]], [[p('pils', 3), 3], [p('radler', 6), 2], [p('nulnul', 2), 2]], [[p('ipa', 1), 2], [p('pils', 3), 3], [p('radler', 6), 2]],
  [[p('blond', 7), 3], [p('bokbier', 0), 2], [p('witbier', 2), 2]], [[p('witbier', 2), 3], [p('blond', 7), 3]], [[p('bokbier', 7), 2], [p('cola', 0), 2], [p('blond', 7), 3]],
];
const DRY: Row[] = [
  [[p('crackers', 1, 1.1), 3], [p('rijst', 2), 2], [p('muesli', 0), 2]], [[p('granola', 3, 1.1), 2], [p('haver', 2, 1.1), 2], [p('hagelslag', 0, 1.05), 3]], [[p('tomaten', 0), 3], [p('bonen', 3), 2], [p('mais', 3), 2]],
  [[p('pindakaas', 1, 1.4), 3], [p('saus', 0), 2], [p('olie', 3), 2]], [[p('koffie', 7), 3], [p('koffie', 0), 2], [p('thee', 3, 0.9), 2]], [[p('wafels', 1), 2], [p('koekjes', 2), 2], [p('chips', 0), 2], [p('chips', 3), 1]],
];
const HOME: Row[] = [
  [[p('wcpapier', 2), 3], [p('was', 5, 1.2), 2]], [[p('wasmiddel', 5), 3], [p('bleek', 2), 2]], [[p('citroen', 6), 2], [p('afwas', 3), 3], [p('bleek', 2), 2]],
  [[p('wasmiddel', 0), 2], [p('citroen', 6), 2], [p('wasmiddel', 2), 2]], [[p('zeep', 3), 2], [p('shampoo', 5), 2], [p('douche', 2), 2]], [[p('wcpapier', 3), 2], [p('kat', 1), 3]],
];
const CHEESE: Row[] = [
  [[p('oud', 7), 1], [p('jong', 6), 1]], [[p('jong', 6), 1], [p('geraspt', 3), 1]], [[p('geraspt', 3), 1], [p('oud', 7), 1]], [[p('jong', 1), 1], [p('jong', 6), 1]], [[p('boter', 6), 1], [p('oud', 7), 1]],
];
const DRINKS: Row[] = [
  [[p('water', 2), 3], [p('cola', 0), 3]], [[p('cola', 0), 3], [p('fris', 3), 3]], [[p('sap', 1), 3], [p('fris', 3), 2]], [[p('sap', 1), 2], [p('siroop', 0), 3]], [[p('siroop', 0), 2], [p('water', 2), 3]], [[p('chips', 0), 3], [p('chips', 6), 2]],
];
const DAIRY: Row[] = [
  [[p('melk', 2), 3], [p('vla', 6), 2]], [[p('melk', 2), 3], [p('sap', 1), 2]], [[p('yoghurt', 0), 2], [p('vla', 6), 2]], [[p('kwark', 0), 2], [p('kwark', 2), 2]], [[p('boter', 6), 2], [p('kwark', 3), 2]],
];

/** One shelf from x0 to x1, its front lip at y1: the board, its tickets, a few of them the week's offer, and its goods. */
function shelf(m: KitMesh, x0: number, x1: number, y0: number, y1: number, z: number, room: number, row: Row, mark: number): void {
  m.box(x0, x1, y0, y1, z - 0.022, z, FIX, { skip: '-y-z' });
  if (m.lod < 2) m.rect([x1, y1 + 0.006, z - 0.03], [x0 - x1, 0, 0], [0, 0, 0.034], TICKET, 9);
  if (m.lod === 0) for (let i = 0; i < 2; i++) { const x = x0 + (x1 - x0) * (((mark * 0.37 + i * 0.53) % 1) * 0.86 + 0.07); m.rect([x + 0.045, y1 + 0.012, z - 0.045], [-0.09, 0, 0], [0, 0, 0.055], ACC2, 9); }
  stock(m, x0 + 0.004, x1 - 0.004, y1 - 0.025, z, room, row);
}
const board = (m: KitMesh, x0: number, x1: number, y: number, z0: number, z1: number, s: Sign, c: Paint, back = 0.04): void => {
  m.box(x0, x1, y - back, y, z0, z1, c, { step: 9 });
  if (m.lod < 2) { const h = (z1 - z0) * 0.9, w = Math.min((x1 - x0) * 0.96, h * 2), x = (x0 + x1) / 2, z = (z0 + z1) / 2; m.sign([x + w / 2, y + 0.006, z - h / 2], [-w, 0, 0], [0, 0, h], s.cell, c); }
};
const STEP = 0.335, OFFER: Row[] = [[[p('chips', 0), 1]], [[p('cola', 0), 1]], [[p('koffie', 7), 1]], [[p('cola', 0), 1]]];
const wall = (id: string, rows: Row[], s?: Sign): Module => mod(id, 'wall', 1.2, 0.45, 2.3, lod => {
  const m = new KitMesh(lod); backPanel(m, 1.2, 2.3, FRAME); m.box(-0.6, 0.6, 0.02, 0.43, 0, 0.1, DARK, { skip: '-y-z' });
  for (let r = 0; r < 6; r++) shelf(m, -0.6, 0.6, 0.02, r ? 0.38 : 0.44, 0.12 + r * STEP, STEP - 0.03, rows[r], r + rows.length);
  // The bay's end, so that a look along the wall meets a panel and not the hollow behind the packs.
  for (const x of [-0.6, 0.588]) m.box(x, x + 0.012, 0.02, 0.4, 0.1, 2.08, FIX, { skip: '-y-z+z', step: 9 });
  if (s) board(m, -0.6, 0.6, 0.45, 2.08, 2.3, s, BOARD); return m;
});
/** A lit cooler behind glass doors: black frame, white light, the department's name over it. */
const cooler = (id: string, rows: Row[], s: Sign): Module => mod(id, 'wall', 1.2, 0.6, 2.3, lod => {
  const m = new KitMesh(lod); m.rect([0.6, 0.03, 0.1], [-1.2, 0, 0], [0, 0, 1.95], COOL, 9); m.box(-0.6, 0.6, 0.02, 0.58, 0, 0.16, FRAME, { skip: '-y-z' }); board(m, -0.6, 0.6, 0.6, 2.04, 2.3, s, BOARD, 0.56);
  for (let r = 0; r < 5; r++) shelf(m, -0.58, 0.58, 0.04, 0.5, 0.18 + r * 0.37, 0.33, rows[r], r);
  for (const x of [-0.588, 0, 0.588]) m.box(x - 0.012, x + 0.012, 0.52, 0.57, 0.16, 2.04, FRAME, { skip: '-z+z' });
  if (lod === 0) for (const x of [-0.05, 0.05]) m.box(x - 0.008, x + 0.008, 0.57, 0.6, 0.8, 1.4, TICKET, { r: 0.004 }); return m;
});
/** 1.2 m of a double shelf that runs away from the street: x across it, y along it. */
const run = (id: string, a: Row[], b: Row[]): Module => mod(id, 'floor', 0.84, 1.2, 1.75, lod => {
  const m = new KitMesh(lod);
  for (const [rows, yaw] of [[a, -Math.PI / 2], [b, Math.PI / 2]] as const) {
    const s = new KitMesh(lod); s.box(-0.6, 0.6, 0.01, 0.4, 0, 0.1, DARK, { skip: '-y-z-x+x' }); s.rect([0.6, 0.02, 0.1], [-1.2, 0, 0], [0, 0, 1.6], FRAME, 9);
    for (let r = 0; r < 5; r++) shelf(s, -0.6, 0.6, 0.02, r ? 0.38 : 0.41, 0.12 + r * 0.325, 0.3, rows[r], r);
    m.add(s, { at: [0, 0.6, 0], yaw });
  }
  m.box(-0.03, 0.03, 0, 1.2, 1.4, 1.75, FRAME, { skip: '-z' }); return m;
});
/** The bakery corner: baguettes over floor loaves over sliced tin loaves on shelves that lean to the shop, rolls and croissants in bins below. */
const bread = mod('bread', 'wall', 1.2, 0.6, 2.3, lod => {
  const m = new KitMesh(lod), at = dice(3), kinds: CrustName[] = ['golden', 'white', 'dark', 'golden', 'white', 'golden'];
  const one = (draw: (q: KitMesh) => void): KitMesh => { const q = new KitMesh(lod); draw(q); return q; };
  backPanel(m, 1.2, 2.3, OAK); m.box(-0.6, 0.6, 0.02, 0.56, 0, 0.42, WOOD, { skip: '-y-z' });
  // Bins behind a low front: two of rolls, one of croissants, one of rolls with seed.
  m.box(-0.6, 0.6, 0.55, 0.575, 0.42, 0.56, OAK, { skip: '-z' }); for (let i = 0; i <= 4; i++) m.box(-0.6 + i * 0.294, -0.576 + i * 0.294, 0.1, 0.55, 0.42, 0.6, OAK, { skip: '-z-y', step: 9 });
  m.box(-0.58, 0.58, 0.08, 0.55, 0.42, 0.47, WOOD_DARK, { skip: '-y-z', step: 9 });
  const buns = (['bun', 'seedRoll', 'croissant', 'whiteRoll'] as const).map(n => scanned(lod, n, 1));
  for (let b = 0; b < 4; b++) for (let k = 0; k < [12, 9, 4][lod]; k++) {
    const across = lod === 2 ? 2 : 3, x = -0.44 + b * 0.294 + (k % across - (across - 1) / 2) * (lod === 2 ? 0.13 : 0.085) + (at() - 0.5) * 0.012, back = Math.floor(k / across), y = 0.5 - back * 0.09;
    m.add(buns[b], { at: [x, y, 0.47 + back * 0.022], yaw: b === 2 ? 0.4 + at() * 0.4 : at() * 6, s: b === 2 ? 0.85 : 0.95 });
  }
  // The shelves above: a board that leans forward, its lip, a lamp strip under it, and the bread on it.
  const shelfOf = (z: number, d: number, lean: number, fill: (q: KitMesh) => void): void => {
    const q = new KitMesh(lod); q.box(-0.6, 0.6, 0, d, -0.025, 0, OAK, { skip: '-y' }); q.box(-0.6, 0.6, d, d + 0.018, -0.03, 0.035, WOOD, { skip: '' });
    if (lod < 2) for (let i = 0; i < 4; i++) q.box(-0.49 + i * 0.29, -0.4 + i * 0.29, d + 0.018, d + 0.022, -0.022, 0.026, TICKET, { skip: '-y' });
    if (lod === 0) q.rect([-0.58, d - 0.05, -0.0265], [0, 0.02, 0], [1.16, 0, 0], GLOW, 9);
    fill(q); m.add(q, { at: [0, 0.03, z], tilt: -lean });
  };
  shelfOf(0.93, 0.46, 0.22, q => { for (let i = 0; i < 7; i++) q.add(one(t => tinLoaf(t, kinds[i % 3 === 2 ? 2 : i % 2])), { at: [-0.492 + i * 0.164, 0.29, 0], yaw: (at() - 0.5) * 0.08 }); });
  shelfOf(1.33, 0.4, 0.36, q => { for (let i = 0; i < 6; i++) q.add(scanned(lod, (['farmer', 'oat', 'poppy', 'farmer', 'sesame', 'oat'] as const)[i]), { at: [-0.49 + i * 0.196, 0.22, 0], yaw: (at() - 0.5) * 0.2 }); });
  shelfOf(1.72, 0.34, 0.5, q => { const long = [one(t => baguette(t, 'golden')), one(t => baguette(t, 'white'))]; for (let r = 0; r < 4; r++) for (const x of [-0.292, 0.292]) q.add(long[(r + (x > 0 ? 1 : 0)) % 2], { at: [x + (at() - 0.5) * 0.02, 0.06 + r * 0.075, 0], yaw: Math.PI / 2 + (at() - 0.5) * 0.06 }); });
  board(m, -0.6, 0.6, 0.6, 2.04, 2.3, SIGN.brood, BOARD, 0.56); return m;
});
/** Crates of fruit and greens in rising tiers against the wall. */
const veg = mod('veg', 'wall', 1.2, 0.95, 2.3, lod => {
  const m = new KitMesh(lod), roll = dice(9); backPanel(m, 1.2, 2.3, FRAME);
  for (let r = 0; r < 4; r++) { const z = 0.34 + r * 0.27, y1 = 0.93 - r * 0.23; m.box(-0.59, 0.59, y1 - 0.3, y1, r ? z - 0.26 : 0, z, r ? FRAME : WOOD, { skip: '-y-z', step: 9 }); for (let i = 0; i < 3; i++) crate(m, -0.39 + i * 0.39, y1 - 0.155, z, 0.36, 0.28, [2, 6, 0, 4, 2, 3, 6, 1, 7, 2, 5, 0][r * 3 + i], roll); }
  board(m, -0.6, 0.6, 0.1, 2.04, 2.3, SIGN.groente, BOARD, 0.06); return m;
});
/** 1.2 m of goods in their own cartons on pallets, waist high. */
const boxes = mod('boxes', 'floor', 0.84, 1.2, 1.1, lod => {
  const m = new KitMesh(lod), CARD = paint('#c49a66'), side: ReadonlyArray<readonly [number, Row]> = [[-Math.PI / 2, [[p('koffie', 7), 1], [p('chips', 0), 1]]], [Math.PI / 2, [[p('water', 2), 1], [p('was', 5), 1]]]];
  m.box(-0.42, 0.42, 0.02, 1.18, 0, 0.12, WOOD_DARK, { skip: '-z', step: 9 });
  for (const [yaw, row] of side) { const s = new KitMesh(lod); for (let r = 0; r < 3; r++) { const z = 0.12 + r * 0.3; s.box(-0.58, 0.58, 0.02, 0.41, z, z + 0.09, CARD, { skip: '-z-y', step: 9 }); stock(s, -0.57, 0.57, 0.4, z + 0.03, 0.27, r % 2 ? [row[1], row[0]] : row); if (lod === 0) s.box(-0.005, 0.005, 0.1, 0.412, z, z + 0.2, CARD); } m.add(s, { at: [0, 0.6, 0], yaw }); }
  return m;
});
/** The street end of a double shelf: one product from top to bottom in the offer's colour, and the offer over it. */
const end = (id: string, s: Sign | null, goods: Row[], own: Paint): Module => mod(id, 'floor', 0.84, 0.42, 2.12, lod => {
  const m = new KitMesh(lod); for (const x of [-0.41, 0.41]) m.box(x - 0.018, x + 0.018, 0, 0.4, 0, 1.72, own, { skip: '-z-y' });
  m.box(-0.4, 0.4, 0, 0.02, 0, 1.72, own, { skip: '-y-z' }); m.box(-0.4, 0.4, 0.02, 0.4, 0, 0.12, own, { skip: '-y-z' });
  for (let r = 0; r < 4; r++) shelf(m, -0.39, 0.39, 0.02, 0.38, 0.16 + r * 0.38, 0.35, goods[r % goods.length], r);
  if (s) board(m, -0.42, 0.42, 0.42, 1.72, 2.12, s, own); return m;
});
/** Trays of two products piled in steps on a pallet, low enough to look over. */
const PALLET = mod('pallet', 'window', 1.6, 0.8, 0.82, lod => {
  const m = new KitMesh(lod); m.box(-0.62, 0.62, 0.1, 0.74, 0, 0.1, WOOD_DARK, { skip: '-z', step: 9 });
  for (const [k, [x0, x1, y1, n]] of ([[-0.6, 0.6, 0.72, 2], [-0.6, 0.6, 0.42, 3]] as const).entries()) for (let r = k ? 1 : 0; r < n; r++) for (const [i, a] of [x0, (x0 + x1) / 2].entries()) {
    const z = 0.1 + r * 0.24, half = (x1 - x0) / 2; m.box(a + 0.005, a + half - 0.005, y1 - 0.3, y1, z, z + 0.06, WOOD, { skip: '-z-y', step: 9 }); block(m, a + 0.015, a + half - 0.015, y1 - 0.01, z + 0.02, 0.215, i ? p('cola', 0, 0.75) : p('wcpapier', 2, 0.78));
  }
  return m;
});

type Fruit = 'banana' | 'ball';
/** One apple or orange: eight sides, and no underside, which its neighbours hide. */
const fruit = (m: KitMesh, x: number, y: number, z: number, r: number, c: Paint): void => { m.lathe(x, y, [[r * 0.86, z - r * 0.5], [r, z + r * 0.12], [r * 0.7, z + r * 0.74], [0, z + r * 0.94]], c, { seg: 8, cap1: false }); };
/** A field of one fruit on the bank's slope between x0 and x1. */
function field(m: KitMesh, x0: number, x1: number, kind: Fruit, c: Paint[], r: number, roll: () => number): void {
  const Y0 = 0.08, Y1 = 0.74, zAt = (y: number): number => 0.88 - (y - Y0) / (Y1 - Y0) * 0.36, pick = (): Paint => c[Math.floor(roll() * c.length)];
  m.rect([x0, Y1, zAt(Y1) - 0.01], [x1 - x0, 0, 0], [0, Y0 - Y1, zAt(Y0) - zAt(Y1)] as V3, c[0], 9);
  if (m.lod === 2) return;
  const o = new KitMesh(1);
  if (kind === 'banana') {
    // Hands of bananas, tips to the street, row over row.
    const nx = m.lod ? 3 : 6, ny = m.lod ? 3 : 5, w = (x1 - x0) / nx, f = 4;
    for (let b = 0; b < ny; b++) for (let a = 0; a < nx; a++) for (let k = 0; k < f; k++) {
      const x = x0 + (a + (k + 0.5) / f) * w + (roll() - 0.5) * 0.012, y = Y0 + (b + 0.05) / ny * (Y1 - Y0), l = (Y1 - Y0) / ny * 1.15, q = pick(), lift = roll() * 0.015;
      o.tube([[x, y, zAt(y) + 0.03 + lift], [x + 0.014, y + l * 0.35, zAt(y) + 0.062 + lift], [x + 0.012, y + l * 0.75, zAt(y) + 0.045 + lift], [x - 0.012, y + l, zAt(y + l) + 0.012 + lift]], [0.008, w / f * 0.56, w / f * 0.54, 0.007], q, { seg: 4 });
    }
  } else {
    const k = m.lod ? 1.8 : 1, nx = Math.max(2, Math.round((x1 - x0) / (r * 2 * k))), ny = Math.max(2, Math.round((Y1 - Y0) / (r * 1.8 * k)));
    for (let b = 0; b < ny; b++) for (let a = 0; a < nx; a++) { const y = Y0 + (b + 0.5) / ny * (Y1 - Y0), x = Math.min(x1 - r * k, Math.max(x0 + r * k, x0 + (a + (b % 2 ? 0.7 : 0.3)) / nx * (x1 - x0))); fruit(o, x, y, zAt(y) + r * 0.35 + roll() * 0.012, r * k, pick()); }
  }
  m.add(o);
}
const F = (...c: string[]): Paint[] => c.map(v => paint(v, { gloss: true }));
const BANANA = F('#f4cf2e', '#f0c524', '#f7d84a'), APPLE = F('#c42a26', '#d23c2c', '#b8231f'), GREEN = F('#8fb93a', '#a2c74a'), ORANGE = F('#f0861c', '#f59328'), TOMATO = F('#d8301f', '#e23c28'), LEMON = F('#f4dc3c', '#f0d22c');
/** A bank of fruit with a wooden front, black trays between the kinds. */
const bank = (id: string, fields: ReadonlyArray<readonly [Fruit, Paint[], number, number]>, seed: number): Module => mod(id, 'window', 1.6, 0.8, 1, lod => {
  const m = new KitMesh(lod), roll = dice(seed), total = fields.reduce((s, f) => s + f[3], 0); let x = -0.78;
  if (lod === 0) for (let i = 0; i < 5; i++) m.box(-0.8, 0.8, 0.76, 0.785, 0.06 + i * 0.09, 0.143 + i * 0.09, i % 2 ? WOOD : WOOD_DARK, { skip: '-y', step: 0.4 }); else m.box(-0.8, 0.8, 0.74, 0.785, 0.06, 0.5, WOOD, { skip: '-y' });
  m.box(-0.78, 0.78, 0.05, 0.74, 0, 0.06, DARK, { skip: '-z', step: 9 }); m.box(-0.8, 0.8, 0.74, 0.79, 0.5, 0.545, FRAME, { skip: '-z', step: 9 });
  for (const s of [-1, 1]) m.box(s * 0.79 - 0.01, s * 0.79 + 0.01, 0.05, 0.76, 0.06, 0.55, WOOD, { step: 9 });
  for (const [kind, c, r, share] of fields) {
    const w = 1.56 * share / total; field(m, x + 0.012, x + w - 0.012, kind, c, r, roll);
    m.rect([x + 0.004, 0.75, 0.52], [0, -0.7, 0.38], [0, 0, 0.1], FRAME, 9); m.rect([x + 0.004, 0.05, 0.9], [0, 0.7, -0.38], [0, 0, 0.1], FRAME, 9);
    if (lod < 2) { m.box(x + w / 2 - 0.07, x + w / 2 + 0.07, 0.785, 0.795, 0.44, 0.53, FRAME, { step: 9 }); m.rect([x + w / 2 + 0.05, 0.802, 0.465], [-0.1, 0, 0], [0, 0, 0.03], TICKET, 9); }
    x += w;
  }
  return m;
});

export const SUPER: Module[] = [
  wall('beer', BEER, SIGN.bier), wall('dry', DRY), wall('drinks', DRINKS, SIGN.fris), bread, veg, boxes, wall('home', HOME), cooler('cheese', CHEESE, SIGN.kaas), cooler('dairy', DAIRY, SIGN.zuivel),
  run('run', DRY, HOME), PALLET,
  end('end-bonus', SIGN.bonus, OFFER, ACC2), end('end-actie', SIGN.actie, OFFER, ACC), end('end-plain', null, OFFER, WOOD),
  bank('bananas', [['banana', BANANA, 0, 3], ['ball', LEMON, 0.034, 1.2]], 5), bank('apples', [['ball', APPLE, 0.041, 2], ['ball', GREEN, 0.041, 1.5], ['ball', ORANGE, 0.043, 2], ['ball', TOMATO, 0.034, 1.3]], 11),
  // A line of light on a rail: a supermarket has no spots on its shelves.
  mod('strip', 'hang', 1.4, 0.2, 0.12, lod => { const m = new KitMesh(lod); m.box(-0.7, 0.7, -0.04, 0.04, -0.05, 0, DARK, { skip: '+z', step: 9 }); m.box(-0.68, 0.68, -0.03, 0.03, -0.062, -0.05, GLOW, { skip: '+z', step: 9 }); return m; }),
];
