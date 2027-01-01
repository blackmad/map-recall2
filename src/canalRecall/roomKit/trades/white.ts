/** White goods (David 2026-12-25: "that's not an applicate store - it should have washing machines, fridges, etc"): machines in rows, fridges side by side, cookers under their hoods. */
import { ACC, FIX, g, GLOW, SOFT, type Module } from '../common.js';
import { KitMesh, paint, type Paint, type V3 } from '../mesh.js';
import { BLACK, board, CHROME, DARK, WHITE } from '../pieces.js';

const mod = (id: string, at: Module['at'], w: number, d: number, h: number, build: Module['build']): Module => ({ id: `white-${id}`, trade: 'white', w, d, h, at, build });
const gl = (c: string): Paint => paint(c, { gloss: true }), ENAMEL = gl('#f1f3f3'), STEEL = gl('#b9c0c4'), GLASS = gl('#2f3d47'), DRUM = gl('#8fa2ad'), EDGE = paint('#c9ced0');
const wall = (m: KitMesh): void => { m.rect([0.6, 0.012, 0], [-1.2, 0, 0], [0, 0, 2.3], SOFT, 0.3); };
/** The price on a white card. */
function price(m: KitMesh, x: number, y: number, z: number, w = 0.13): void { if (m.lod === 2) return; m.box(x - w / 2, x + w / 2, y, y + 0.004, z, z + w * 0.72, WHITE, { skip: '-y' }); m.rect([x + w * 0.36, y + 0.005, z + w * 0.2], [-w * 0.72, 0, 0], [0, 0, w * 0.3], ACC, 9); }
/** A front loader, 60 by 85, its front at y1. */
function washer(m: KitMesh, x: number, y1: number, z: number, c = ENAMEL): void {
  m.box(x - 0.295, x + 0.295, y1 - 0.56, y1, z + 0.01, z + 0.85, c, { r: m.lod ? 0 : 0.012 }); const k = [22, 12, 7][m.lod], ring = (r: number, y: number): V3[] => Array.from({ length: k }, (_, i) => [x - Math.cos(i / k * Math.PI * 2) * r, y, z + 0.42 + Math.sin(i / k * Math.PI * 2) * r]);
  m.loft([ring(0.205, y1), ring(0.2, y1 + 0.03), ring(0.155, y1 + 0.032)], m.lod === 2 ? GLASS : STEEL, { cap1: m.lod === 2 }); if (m.lod === 2) return;
  m.loft([ring(0.156, y1 + 0.026), ring(0.06, y1 + 0.034)], GLASS, { cap1: true }); m.loft([ring(0.1, y1 + 0.036), ring(0.03, y1 + 0.04)], DRUM, { cap1: true });
  m.box(x - 0.285, x + 0.285, y1, y1 + 0.004, z + 0.695, z + 0.7, EDGE, { skip: '-y' }); m.box(x - 0.02, x + 0.14, y1, y1 + 0.006, z + 0.745, z + 0.8, BLACK, { skip: '-y' }); m.tube([[x + 0.21, y1, z + 0.772], [x + 0.21, y1 + 0.022, z + 0.772]], 0.03, CHROME, { caps: true }); m.box(x - 0.27, x - 0.1, y1, y1 + 0.005, z + 0.735, z + 0.815, EDGE, { r: 0.004, skip: '-y' });
}
/** A fridge over its freezer, handles down one side. */
function fridge(m: KitMesh, x: number, y1: number, z: number, w: number, h: number, c: Paint, split = 0.62): void {
  const q = z + 0.05 + (h - 0.05) * (1 - split); m.box(x - w / 2, x + w / 2, y1 - 0.6, y1 - 0.045, z + 0.04, z + h, c, { r: m.lod ? 0 : 0.01 }); m.box(x - w / 2 + 0.03, x + w / 2 - 0.03, y1 - 0.5, y1 - 0.08, z, z + 0.05, DARK, { skip: '-z' });
  for (const [a, b] of [[z + 0.055, q - 0.006], [q + 0.006, z + h]] as const) m.box(x - w / 2, x + w / 2, y1 - 0.045, y1, a, b, c, { r: m.lod ? 0 : 0.014, skip: '-y' }); if (m.lod === 2) { m.rect([x + w / 2, y1 + 0.001, q - 0.01], [-w, 0, 0], [0, 0, 0.02], DARK, 9); return; }
  for (const [a, b] of [[q - 0.36, q - 0.06], [q + 0.06, q + 0.46]] as const) m.box(x + w / 2 - 0.07, x + w / 2 - 0.045, y1 + 0.012, y1 + 0.035, Math.max(a, z + 0.1), b, CHROME, { r: 0.006 });
}
function cooker(m: KitMesh, x: number, y1: number, c: Paint): void {
  m.box(x - 0.285, x + 0.285, y1 - 0.56, y1, 0.02, 0.88, c, { r: m.lod ? 0 : 0.01 }); m.box(x - 0.29, x + 0.29, y1 - 0.57, y1 + 0.01, 0.88, 0.9, BLACK); m.rect([x + 0.23, y1 + 0.004, 0.3], [-0.46, 0, 0], [0, 0, 0.34], GLASS, 9); if (m.lod === 2) return;
  m.box(x - 0.23, x + 0.23, y1 + 0.02, y1 + 0.036, 0.68, 0.7, CHROME, { r: 0.004 }); for (let i = 0; i < 5; i++) m.tube([[x - 0.2 + i * 0.1, y1, 0.79], [x - 0.2 + i * 0.1, y1 + 0.025, 0.79]], 0.021, BLACK, { caps: true, seg: 8 }); for (const a of [-0.13, 0.13]) for (const b of [0.16, 0.4]) m.lathe(x + a, y1 - b, [[0.07, 0.9], [0.075, 0.915], [0.03, 0.918]], DARK, { seg: 10 });
}
/** The small machines on the shelf: a kettle, a toaster, a coffee machine, a mixer. */
function small(m: KitMesh, k: number, x: number, y: number, z: number, c: Paint): void {
  if (m.lod === 2) { m.box(x - 0.1, x + 0.1, y - 0.08, y + 0.08, z, z + 0.24, c, { skip: '-y-z' }); return; }
  if (k % 4 === 0) { m.lathe(x, y, [[0.075, z], [0.085, z + 0.02], [0.065, z + 0.19], [0.02, z + 0.21]], c); m.tube([[x + 0.06, y, z + 0.18], [x + 0.13, y, z + 0.17], [x + 0.12, y, z + 0.05], [x + 0.08, y, z + 0.04]], 0.011, BLACK, { seg: 5 }); }
  else if (k % 4 === 1) { m.box(x - 0.14, x + 0.14, y - 0.08, y + 0.08, z, z + 0.18, c, { r: 0.035 }); for (const q of [-0.03, 0.03]) m.box(x - 0.1, x + 0.1, y + q - 0.01, y + q + 0.01, z + 0.178, z + 0.183, DARK); }
  else if (k % 4 === 2) { m.box(x - 0.1, x + 0.1, y - 0.12, y - 0.02, z, z + 0.32, BLACK, { r: 0.01 }); m.box(x - 0.1, x + 0.1, y - 0.12, y + 0.1, z + 0.24, z + 0.33, c, { r: 0.012 }); m.box(x - 0.1, x + 0.1, y - 0.12, y + 0.1, z, z + 0.03, BLACK, { r: 0.006 }); m.lathe(x, y + 0.03, [[0.055, z + 0.04], [0.065, z + 0.1], [0.045, z + 0.17]], GLASS); }
  else { m.box(x - 0.13, x + 0.12, y - 0.07, y + 0.07, z, z + 0.03, c, { r: 0.012 }); m.box(x - 0.13, x - 0.05, y - 0.045, y + 0.045, z + 0.03, z + 0.24, c, { r: 0.02 }); m.tube([[x - 0.13, y, z + 0.27], [x + 0.12, y, z + 0.27]], [0.05, 0.058], c, { caps: true }); m.lathe(x + 0.05, y, [[0.045, z + 0.03], [0.09, z + 0.09], [0.095, z + 0.15]], CHROME, { cap1: false }); }
}
export const WHITE_GOODS: Module[] = [
  mod('wall-washers', 'wall', 1.2, 0.68, 2.3, lod => { const m = new KitMesh(lod); wall(m); m.box(-0.6, 0.6, 0.012, 0.68, 0, 0.1, FIX, { skip: '-y-z' }); for (const [i, x] of [-0.305, 0.305].entries()) { washer(m, x, 0.62, 0.1); price(m, x - 0.17, 0.625, 0.62 - i * 0.02); } for (const [r, z] of [1.32, 1.8].entries()) { board(m, -0.59, 0.59, 0.012, 0.34, z, FIX, GLOW); for (let i = 0; i < 3; i++) small(m, i + r * 2, -0.38 + i * 0.38, 0.18, z, [ENAMEL, g(0, { gloss: true }), STEEL, g(3, { gloss: true })][(i + r) % 4]); } return m; }),
  mod('wall-fridges', 'wall', 1.2, 0.68, 2.3, lod => { const m = new KitMesh(lod); wall(m); m.box(-0.6, 0.6, 0.012, 0.68, 0, 0.1, FIX, { skip: '-y-z' }); fridge(m, -0.305, 0.65, 0.1, 0.58, 2.0, STEEL); fridge(m, 0.305, 0.65, 0.1, 0.58, 1.78, ENAMEL, 0.7); price(m, -0.42, 0.655, 1.5); price(m, 0.19, 0.655, 1.34); return m; }),
  mod('wall-cookers', 'wall', 1.2, 0.66, 2.3, lod => { const m = new KitMesh(lod); wall(m); for (const [i, x] of [-0.3, 0.3].entries()) { cooker(m, x, 0.6, i ? ENAMEL : STEEL); price(m, x + 0.12, 0.605, 0.12); m.loft([[[-0.27, 0.02, 1.58], [0.27, 0.02, 1.58], [0.27, 0.46, 1.58], [-0.27, 0.46, 1.58]], [[-0.27, 0.02, 1.63], [0.27, 0.02, 1.63], [0.27, 0.46, 1.63], [-0.27, 0.46, 1.63]], [[-0.12, 0.02, 1.8], [0.12, 0.02, 1.8], [0.12, 0.24, 1.8], [-0.12, 0.24, 1.8]], [[-0.12, 0.02, 2.3], [0.12, 0.02, 2.3], [0.12, 0.24, 2.3], [-0.12, 0.24, 2.3]]].map(r => r.map(p => [p[0] + x, p[1], p[2]] as V3)), STEEL, { crisp: true }); m.rect([x - 0.2, 0.1, 1.579], [0, 0.25, 0], [0.4, 0, 0], GLOW, 9); } return m; }),
  // A row down the floor: three machines on a low deck, a drier on the first.
  mod('row', 'floor', 1.85, 0.75, 1.0, lod => { const m = new KitMesh(lod); m.box(-0.93, 0.93, 0.02, 0.74, 0, 0.08, FIX, { skip: '-z' }); for (let i = 0; i < 3; i++) { const x = -0.61 + i * 0.61; washer(m, x, 0.68, 0.08, i === 1 ? STEEL : ENAMEL); price(m, x, 0.4, 0.94, 0.16); if (lod < 2) m.box(x - 0.09, x + 0.09, 0.37, 0.4, 0.93, 0.945, CHROME); } return m; }),
  mod('window', 'window', 1.6, 0.66, 1.5, lod => { const m = new KitMesh(lod); washer(m, -0.46, 0.6, 0); price(m, -0.64, 0.605, 0.52, 0.15); fridge(m, 0.2, 0.62, 0, 0.56, 1.42, ACC, 0.72); m.box(0.54, 0.8, 0.2, 0.56, 0, 0.5, FIX, { r: 0.01, skip: '-z' }); small(m, 3, 0.67, 0.4, 0.5, g(1, { gloss: true })); return m; }),
];
