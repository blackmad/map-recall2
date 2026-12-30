/** Food to take away: a tiled counter, boards of pictures over the kitchen, a spit, fryers, tubs of ice cream, drinks. */
import { ACC, ACC2, FIX, g, GLOW, SOFT, type Module } from '../common.js';
import { dice, KitMesh, paint, type Paint } from '../mesh.js';
import { BLACK, CHROME, cup, DARK, heap, WHITE } from '../pieces.js';

const mod = (id: string, at: Module['at'], w: number, d: number, h: number, build: Module['build']): Module => ({ id: `take-${id}`, trade: 'takeaway', w, d, h, at, build });
const STEEL = paint('#b9bec0', { gloss: true }), CHINA = paint('#f7f4ec', { gloss: true }), HOT = paint('#ff8a3a', { glow: true }), BUN = paint('#d9964a'), FRY = paint('#f2c24a'), LEAF = paint('#6aa53f'), RED = paint('#c93a2a', { gloss: true });

function tiles(m: KitMesh, z0: number, z1: number, c: Paint): void { m.rect([0.6, 0.014, z0], [-1.2, 0, 0], [0, 0, z1 - z0], c, 0.3); if (m.lod === 0) for (let z = z0, r = 0; z < z1 - 0.05; z += 0.1, r++) for (let i = 0; i < 6; i++) { const a = 0.6 - i * 0.2 - (r % 2) * 0.1, b = Math.max(-0.6, a - 0.192); m.rect([a, 0.0165, z + 0.004], [b - a, 0, 0], [0, 0, 0.092], r % 9 === 4 ? ACC2 : c, 9); } }
/** A painted dish: a disc plate with food seen from the front, for the boards. */
export function dish(m: KitMesh, x: number, y: number, z: number, i: number): void {
  if (i % 3 === 0) { m.box(x - 0.09, x + 0.09, y, y + 0.012, z - 0.05, z - 0.015, BUN, { r: 0.01 }); m.box(x - 0.1, x + 0.1, y, y + 0.014, z - 0.015, z + 0.002, LEAF); m.box(x - 0.092, x + 0.092, y, y + 0.013, z + 0.002, z + 0.024, paint('#7a4028')); m.ball(x, y + 0.004, z + 0.026, 0.09, BUN, { sy: 0.1, sz: 0.55 }); return; }
  if (i % 3 === 1) { for (let k = 0; k < 6; k++) m.box(x - 0.062 + k * 0.021, x - 0.048 + k * 0.021, y, y + 0.01, z - 0.02, z + 0.05 + (k * 7 % 4) * 0.012, FRY); m.box(x - 0.07, x + 0.07, y + 0.004, y + 0.016, z - 0.07, z + 0.01, RED); return; }
  m.ball(x, y, z - 0.01, 0.09, CHINA, { sy: 0.08, sz: 0.7 }); m.ball(x - 0.02, y + 0.006, z, 0.045, BUN, { sy: 0.2 }); m.ball(x + 0.035, y + 0.006, z - 0.01, 0.035, LEAF, { sy: 0.2 }); m.ball(x + 0.01, y + 0.008, z + 0.03, 0.025, RED, { sy: 0.2 });
}
/** A cone with its scoops, or a sundae glass, for an ice cream parlour's pictures. */
function cone(m: KitMesh, x: number, y: number, z: number, i: number): void {
  if (i % 2) { m.box(x - 0.05, x + 0.05, y, y + 0.01, z - 0.12, z - 0.105, CHINA); m.box(x - 0.008, x + 0.008, y, y + 0.01, z - 0.105, z - 0.05, CHINA); m.ball(x, y, z - 0.02, 0.075, CHINA, { sy: 0.1, sz: 0.6 }); }
  else m.loft([[[x + 0.055, y + 0.008, z], [x - 0.055, y + 0.008, z]], [[x + 0.002, y + 0.008, z - 0.15], [x - 0.002, y + 0.008, z - 0.15]]].map(r => [...r].reverse() as [number, number, number][]), BUN, { open: true });
  for (const [k, [dx, dz]] of ([[-0.03, 0.03], [0.032, 0.035], [0, 0.085]] as const).entries()) m.ball(x + dx, y + 0.004, z + dz, 0.046, g(k * 3 + i), { sy: 0.16 }); m.ball(x, y + 0.008, z + 0.135, 0.015, RED, { sy: 0.3 });
}
export const TAKEAWAY: Module[] = [
  mod('kitchen', 'wall', 1.2, 0.62, 2.3, lod => {
    // Fryers and a griddle under a steel hood; painted boards with the dishes above, lit from the lamps, not from inside.
    const m = new KitMesh(lod), roll = dice(3); m.rect([0.6, 0.012, 0], [-1.2, 0, 0], [0, 0, 2.3], SOFT, 0.3); tiles(m, 0.92, 1.5, CHINA); m.box(-0.6, 0.6, 0.02, 0.56, 0, 0.92, STEEL, { skip: '-y-z', step: 0.3 }); for (let i = 0; i < 2; i++) { const x = -0.3 + i * 0.36; m.box(x - 0.13, x + 0.13, 0.12, 0.5, 0.92, 0.97, DARK, { r: 0.006 }); heap(m, x - 0.11, x + 0.11, 0.16, 0.46, 0.95, 1.03, [FRY, paint('#e0a634')], roll, 0.02); m.tube([[x, 0.44, 1.02], [x, 0.6, 1.1]], 0.012, BLACK, { seg: 4 }); }
    m.box(0.3, 0.56, 0.1, 0.5, 0.92, 0.95, BLACK); for (let i = 0; i < 4; i++) m.lathe(0.37 + (i % 2) * 0.12, 0.2 + (i >> 1) * 0.15, [[0.045, 0.95], [0.048, 0.975]], paint('#7a4028')); m.box(-0.6, 0.6, 0.012, 0.3, 1.5, 1.58, STEEL, { r: 0.01, skip: '-y' });
    for (let i = 0; i < 2; i++) { const x = -0.29 + i * 0.58; m.box(x - 0.275, x + 0.275, 0.012, 0.06, 1.64, 2.2, i ? ACC2 : ACC, { r: 0.012, skip: '-y' }); if (lod < 2) for (let k = 0; k < 4; k++) dish(m, x - 0.13 + (k % 2) * 0.26, 0.062, 1.8 + (k >> 1) * 0.24, k + i); } return m;
  }),
  mod('spit', 'wall', 1.2, 0.62, 2.3, lod => {
    // A turning spit before its glowing burner, the knife and a stack of bread beside it.
    const m = new KitMesh(lod); tiles(m, 0.92, 1.5, CHINA); m.rect([0.6, 0.012, 1.5], [-1.2, 0, 0], [0, 0, 0.8], CHINA, 0.3); m.box(-0.6, 0.6, 0.02, 0.56, 0, 0.92, STEEL, { skip: '-y-z', step: 0.3 }); m.box(-0.44, 0.04, 0.05, 0.12, 0.98, 1.72, STEEL, { r: 0.01 }); for (let i = 0; i < 4; i++) m.box(-0.38, -0.02, 0.12, 0.13, 1.06 + i * 0.16, 1.16 + i * 0.16, HOT); m.lathe(-0.2, 0.32, [[0.17, 0.92], [0.17, 0.95]], CHROME); m.tube([[-0.2, 0.32, 0.95], [-0.2, 0.32, 1.8]], 0.012, CHROME);
    m.lathe(-0.2, 0.32, Array.from({ length: lod ? 4 : 15 }, (_, i) => { const t = i / (lod ? 3 : 14); return [0.075 + 0.085 * Math.sin(0.35 + t * 1.5) + (i % 2 ? 0.008 : 0), 0.99 + t * 0.62] as [number, number]; }), (r) => paint(['#8f4a26', '#a9602f', '#7a3c20'][r % 3], { gloss: true }), { seg: [18, 9, 6][lod] }); m.ball(-0.2, 0.32, 1.66, 0.045, RED);
    for (let i = 0; i < 6; i++) m.lathe(0.32, 0.3, [[0.11, 0.93 + i * 0.03], [0.12, 0.945 + i * 0.03], [0.11, 0.955 + i * 0.03]], BUN); m.box(0.14, 0.54, 0.018, 0.05, 1.42, 2.02, ACC, { r: 0.01, skip: '-y' }); if (lod < 2) for (let k = 0; k < 2; k++) dish(m, 0.34, 0.052, 1.58 + k * 0.27, k + 2); return m;
  }),
  // The stretch of wall between: a steel worktop, plain tiles, a shelf of flatbreads and pots.
  mod('worktop', 'wall', 1.2, 0.62, 2.3, lod => { const m = new KitMesh(lod); tiles(m, 0.92, 1.5, CHINA); m.rect([0.6, 0.012, 1.5], [-1.2, 0, 0], [0, 0, 0.8], CHINA, 0.3); m.box(-0.6, 0.6, 0.02, 0.56, 0, 0.92, STEEL, { skip: '-y-z', step: 0.3 }); m.box(-0.5, 0.5, 0.014, 0.26, 1.56, 1.58, STEEL); for (let i = 0; i < 3; i++) m.lathe(-0.3 + i * 0.24, 0.14, [[0.07, 1.58], [0.075, 1.7], [0.06, 1.72]], STEEL, { seg: [12, 7, 5][lod] }); for (let i = 0; i < 4; i++) m.lathe(0.28, 0.3, [[0.12, 0.92 + i * 0.03], [0.13, 0.935 + i * 0.03], [0.12, 0.947 + i * 0.03]], BUN, { seg: [14, 8, 5][lod] }); m.box(-0.42, -0.06, 0.16, 0.42, 0.92, 0.95, paint('#c99a62'), { r: 0.006 }); return m; }),
  mod('hatches', 'wall', 1.2, 0.3, 2.3, lod => {
    // A wall of small lit doors with a snack behind each.
    const m = new KitMesh(lod); m.box(-0.6, 0.6, 0.012, 0.2, 0, 2.3, ACC, { skip: '-y-z', step: 0.4 }); for (let r = 0; r < 6; r++) for (let i = 0; i < 4; i++) { const x = -0.435 + i * 0.29, z = 0.42 + r * 0.28; m.box(x - 0.125, x + 0.125, 0.2, 0.214, z, z + 0.24, CHROME, { r: 0.008, skip: '-y' }); m.rect([x + 0.1, 0.216, z + 0.03], [-0.2, 0, 0], [0, 0, 0.18], GLOW, 9); if (lod < 2) m.tube([[x - 0.05, 0.225, z + 0.08], [x + 0.05, 0.225, z + 0.1]], 0.024, (r + i) % 3 ? paint('#b06a2c') : BUN, { caps: true }); } m.box(-0.6, 0.6, 0.2, 0.24, 2.12, 2.26, ACC2, { r: 0.01, skip: '-y' }); return m;
  }),
  ...(['ledge', 'ledge-ices'] as const).map((id, ices) => mod(id, 'wall', 1.2, 0.5, 2.3, lod => {
    // Tiled wall with a ledge to eat at and two stools; an ice cream parlour's pictures are of cones, not burgers.
    const m = new KitMesh(lod); tiles(m, 0, 1.3, CHINA); m.rect([0.6, 0.012, 1.3], [-1.2, 0, 0], [0, 0, 1], SOFT, 0.3); m.box(-0.6, 0.6, 0, 0.03, 1.3, 1.34, ACC, { r: 0.006, skip: '-y' }); m.box(-0.6, 0.6, 0.012, 0.3, 1.0, 1.035, paint(2, { gloss: true }), { r: 0.01 }); for (const x of [-0.3, 0.3]) { m.lathe(x, 0.42, [[0.15, 0.7], [0.165, 0.715], [0.16, 0.75], [0.08, 0.76]], ACC); m.tube([[x, 0.42, 0.02], [x, 0.42, 0.7]], 0.02, CHROME); m.lathe(x, 0.42, [[0.17, 0], [0.03, 0.03]], CHROME); }
    for (const [i, x] of [-0.32, 0.26].entries()) { m.box(x - 0.2, x + 0.2, 0.014, 0.04, 1.5, 2.04, FIX, { r: 0.008, skip: '-y' }); m.rect([x + 0.17, 0.042, 1.53], [-0.34, 0, 0], [0, 0, 0.48], i ? ACC2 : g(3), 9); if (lod < 2) (ices ? cone : dish)(m, x, 0.044, 1.76, i); } if (ices) { for (let k = 0; k < 3; k++) cup(m, -0.1 + k * 0.1, 0.16, 1.035, k % 2 ? ACC2 : WHITE); return m; } m.lathe(0, 0.16, [[0.026, 1.035], [0.03, 1.15], [0.01, 1.2]], RED); m.lathe(0.07, 0.16, [[0.026, 1.035], [0.03, 1.14], [0.01, 1.19]], FRY); return m;
  })),
  mod('drinks', 'wall', 1.2, 0.6, 2.3, lod => {
    const m = new KitMesh(lod); m.rect([0.6, 0.012, 0], [-1.2, 0, 0], [0, 0, 2.3], SOFT, 0.3); m.box(-0.56, 0.2, 0.02, 0.56, 0, 2.05, ACC, { r: 0.014, skip: '-y-z' }); m.rect([0.15, 0.562, 0.24], [-0.66, 0, 0], [0, 0, 1.5], paint('#e8f6fb', { glow: true }), 9); for (let r = 0; r < 5; r++) for (let i = 0; i < 7; i++) { const x = -0.46 + i * 0.093, z = 0.26 + r * 0.3; const c = g(r + (i >> 1), { gloss: true }); if (lod === 2) m.box(x - 0.03, x + 0.03, 0.562, 0.6, z, z + 0.2, c, { skip: '-y-z' }); else m.lathe(x, 0.6, r % 2 ? [[0.032, z], [0.032, z + 0.13]] : [[0.03, z], [0.03, z + 0.15], [0.012, z + 0.2], [0.012, z + 0.235]], c, { seg: 7 }); } for (let r = 0; r < 5; r++) m.box(-0.52, 0.16, 0.562, 0.63, 0.245 + r * 0.3, 0.258 + r * 0.3, STEEL); m.box(-0.5, 0.14, 0.56, 0.575, 1.8, 1.98, ACC2, { r: 0.01 });
    for (let k = 0; k < 4; k++) m.box(0.27 + (k % 2) * 0.02, 0.57, 0.1, 0.46, k * 0.24, 0.225 + k * 0.24, [ACC2, g(2), g(4)][k % 3], { r: 0.01 }); return m;
  }),
  mod('counter', 'floor', 2.5, 0.72, 1.5, lod => {
    // The order counter: tiled front, a warm glass case, napkins and sauces.
    const m = new KitMesh(lod); m.box(-1.25, 1.25, 0.08, 0.6, 0.08, 1.0, CHINA, { skip: '-z', step: 0.3 }); m.box(-1.2, 1.2, 0.12, 0.56, 0, 0.08, DARK); m.box(-1.25, 1.25, 0.6, 0.612, 0.16, 0.92, ACC, { r: 0.006, skip: '-y' }); if (lod < 2) m.box(-1.2, 1.2, 0.612, 0.616, 0.52, 0.56, CHINA, { skip: '-y' }); m.box(-1.28, 1.28, 0.02, 0.66, 1.0, 1.045, paint(2, { gloss: true }), { r: 0.012, step: 0.3 });
    m.box(-1.0, -0.1, 0.18, 0.54, 1.045, 1.07, STEEL); m.box(-1.0, -0.1, 0.18, 0.5, 1.36, 1.385, STEEL, { r: 0.006 }); m.box(-0.98, -0.12, 0.46, 0.48, 1.35, 1.36, HOT); for (const x of [-0.995, -0.105]) m.box(x - 0.007, x + 0.007, 0.18, 0.54, 1.07, 1.36, paint('#d3e2e0', { gloss: true })); for (let i = 0; i < 6; i++) { const x = -0.9 + i * 0.14; if (i % 2) m.tube([[x, 0.24, 1.095], [x, 0.46, 1.095]], 0.028, i % 4 === 1 ? paint('#b06a2c') : BUN, { caps: true }); else { m.ball(x, 0.34, 1.09, 0.06, BUN, { sz: 0.7 }); m.box(x - 0.055, x + 0.055, 0.29, 0.39, 1.085, 1.097, LEAF); } }
    m.box(0.2, 0.5, 0.24, 0.27, 1.12, 1.36, BLACK, { r: 0.01 }); m.box(0.32, 0.38, 0.22, 0.26, 1.045, 1.14, CHROME); for (const [i, c] of [RED, FRY, CHINA].entries()) m.lathe(0.66 + i * 0.085, 0.42, [[0.032, 1.045], [0.034, 1.17], [0.01, 1.22], [0.006, 1.26]], c); for (let i = 0; i < 5; i++) cup(m, 1.02, 0.34, 1.045 + i * 0.03, ACC2, { s: 1.2 }); m.box(1.1, 1.2, 0.3, 0.42, 1.045, 1.14, WHITE, { r: 0.01 }); return m;
  }),
  mod('ice-counter', 'floor', 2.5, 0.85, 1.5, lod => {
    // Ice cream: a curved case with two rows of heaped tubs, cones in a rack.
    const m = new KitMesh(lod); m.box(-1.25, 1.25, 0.1, 0.72, 0.06, 0.86, ACC, { r: 0.04, skip: '-z', step: 0.25 }); m.box(-1.2, 1.2, 0.14, 0.66, 0, 0.06, DARK); if (lod < 2) for (let i = 0; i < 9; i++) m.box(-1.22 + i * 0.275, -1.09 + i * 0.275, 0.72, 0.733, 0.1, 0.82, ACC2, { r: 0.006, skip: '-y' }); m.box(-1.25, 1.25, 0.12, 0.8, 0.86, 0.9, STEEL, { r: 0.008 });
    const t = new KitMesh(lod), k = lod === 2 ? 5 : 10; for (let i = 0; i < 9; i++) for (let r = 0; r < 2; r++) { const x = -1.08 + i * 0.27, y = 0.36 + r * 0.26, c = g(i * 3 + r * 2 + 1); t.box(x - 0.115, x + 0.115, y - 0.115, y + 0.115, 0.9, 0.94, STEEL); t.lathe(x, y, [[0.105, 0.93], [0.095, 0.975], [0.05, 1.03], [0.018, 1.055]], c, { seg: k }); if (lod === 0) t.ball(x + 0.02, y + 0.03, 1.04, 0.018, [RED, LEAF, paint('#5a3524')][i % 3]); } m.add(t);
    m.box(-1.25, 1.25, 0.12, 0.42, 1.28, 1.32, CHINA, { r: 0.01 }); for (const x of [-1.24, 1.24]) m.box(x - 0.008, x + 0.008, 0.14, 0.76, 0.9, 1.28, paint('#d3e2e0', { gloss: true })); if (lod < 2) for (const x of [-1.24, 0, 1.24]) m.tube([[x, 0.8, 0.9], [x, 0.72, 1.12], [x, 0.42, 1.3]], 0.008, CHROME, { seg: 4 }); for (let i = 0; i < 5; i++) { m.lathe(-0.9 + i * 0.12, 0.28, [[0.012, 1.32], [0.045, 1.45], [0.047, 1.47]], BUN); if (i % 2) m.ball(-0.9 + i * 0.12, 0.28, 1.5, 0.048, g(i)); } m.box(0.5, 0.8, 0.22, 0.25, 1.36, 1.56, BLACK, { r: 0.01 }); return m;
  }),
];
