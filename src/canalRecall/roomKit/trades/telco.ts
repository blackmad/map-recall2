/** A telecom provider's shop (David 2026-12-23, note f2f22218: "telecom stores don't look like phone accessory stores"): a white room, a dozen phones on a table, one big screen, two people to talk to. */
import { ACC, ACC2, FIX, g, GLOW, type Module } from '../common.js';
import { dice, KitMesh, paint, type Paint } from '../mesh.js';
import { BLACK, CHROME, DARK, plant } from '../pieces.js';

const mod = (id: string, at: Module['at'], w: number, d: number, h: number, build: Module['build']): Module => ({ id: `telco-${id}`, trade: 'telco', w, d, h, at, build });
const PALE = paint('#f7f8f8', { gloss: true }), lit = (i: number): Paint => paint(6 + i % 8, { glow: true });
/** A phone on its stand, its screen alight and leaning back. */
function phone(m: KitMesh, x: number, y: number, z: number, i: number): void { m.lathe(x, y, [[0.038, z], [0.038, z + 0.008]], PALE, { seg: m.lod ? 5 : 10 }); m.box(x - 0.006, x + 0.006, y - 0.012, y - 0.004, z, z + 0.08, CHROME); m.box(x - 0.038, x + 0.038, y - 0.004, y + 0.006, z + 0.035, z + 0.19, BLACK, { r: m.lod ? 0 : 0.004 }); m.rect([x + 0.034, y + 0.0115, z + 0.04], [-0.068, 0, 0], [0, 0, 0.145], lit(i), 9); }
/** A campaign on a big screen: a ground, a shape, two lines of words. */
function screen(m: KitMesh, x: number, y: number, z: number, w: number, h: number, i: number): void {
  m.box(x - w / 2, x + w / 2, y, y + 0.04, z, z + h, BLACK, { r: 0.012, skip: '-y' }); m.rect([x + w / 2 - 0.02, y + 0.046, z + 0.02], [0.04 - w, 0, 0], [0, 0, h - 0.04], paint(i % 2 ? 4 : 3, { glow: true }), 9); if (m.lod === 2) return;
  m.ball(x - w * 0.16, y + 0.052, z + h * 0.62, Math.min(w, h) * 0.24, lit(i + 2), { sy: 0.02 }); m.box(x - w * 0.24, x - w * 0.08, y + 0.054, y + 0.062, z + h * 0.42, z + h * 0.82, BLACK, { r: 0.006 }); for (let k = 0; k < 2; k++) m.rect([x + w * 0.4, y + 0.053, z + h * (0.22 - k * 0.09)], [-w * (0.5 - k * 0.18), 0, 0], [0, 0, h * 0.045], GLOW, 9);
}
export const TELCO: Module[] = [
  mod('wall-screen', 'wall', 1.2, 0.36, 2.3, lod => { const m = new KitMesh(lod); m.rect([0.6, 0.012, 0], [-1.2, 0, 0], [0, 0, 2.3], PALE, 0.3); screen(m, 0, 0.02, 1.12, 1.08, 0.96, 1); m.box(-0.58, 0.58, 0.012, 0.34, 0.62, 0.68, FIX, { r: 0.014, step: 0.3 }); for (let i = 0; i < 3; i++) phone(m, -0.36 + i * 0.36, 0.2, 0.68, i * 2); return m; }),
  mod('wall-plain', 'wall', 1.2, 0.36, 2.3, lod => { const m = new KitMesh(lod); m.rect([0.6, 0.012, 0], [-1.2, 0, 0], [0, 0, 2.3], ACC, 0.3); m.ball(0, 0.014, 1.5, 0.34, PALE, { sy: 0.02 }); m.box(-0.58, 0.58, 0.012, 0.34, 0.62, 0.68, PALE, { r: 0.014, step: 0.3 }); for (let i = 0; i < 2; i++) phone(m, -0.2 + i * 0.4, 0.2, 0.68, i * 3 + 1); return m; }),
  mod('table', 'floor', 1.8, 0.8, 1.1, lod => { const m = new KitMesh(lod); m.box(-0.9, 0.9, 0.05, 0.75, 0.88, 0.94, FIX, { r: 0.02, step: 0.3 }); for (const q of [-1, 1]) m.box(q * 0.76 - 0.03, q * 0.76 + 0.03, 0.1, 0.7, 0, 0.88, PALE, { r: 0.01 }); for (let i = 0; i < 8; i++) phone(m, -0.66 + (i % 4) * 0.44, i < 4 ? 0.24 : 0.54, 0.94, i); return m; }),
  mod('desk', 'floor', 1.9, 1.5, 1.35, lod => { const m = new KitMesh(lod); m.box(-0.85, 0.85, 0.5, 1.05, 0.72, 0.76, FIX, { r: 0.016, step: 0.3 }); for (const q of [-1, 1]) m.box(q * 0.78 - 0.03, q * 0.78 + 0.03, 0.55, 1.0, 0, 0.72, PALE, { r: 0.01 }); m.box(-0.2, 0.2, 0.6, 0.63, 0.86, 1.12, DARK, { r: 0.008 }); m.box(-0.03, 0.03, 0.56, 0.68, 0.76, 0.88, CHROME); m.box(0.4, 0.56, 0.7, 0.82, 0.76, 0.84, ACC2, { r: 0.008 }); for (const [x, y] of [[-0.35, 1.32], [0.35, 1.32], [0, 0.2]]) { m.lathe(x, y, [[0.17, 0.44], [0.2, 0.47], [0.18, 0.52]], ACC, { seg: [16, 8, 5][lod] }); m.tube([[x, y, 0.02], [x, y, 0.44]], 0.022, CHROME, { seg: 5 }); m.lathe(x, y, [[0.17, 0], [0.03, 0.03]], CHROME, { seg: [16, 8, 5][lod] }); } return m; }),
  mod('window', 'window', 1.6, 0.5, 1.5, lod => { const m = new KitMesh(lod), roll = dice(41), k = new KitMesh(lod); screen(k, 0, 0, 0.06, 0.66, 1.16, 0); m.add(k, { at: [-0.42, 0.22, 0] }); m.box(0.16, 0.46, 0.14, 0.42, 0, 0.5, PALE, { r: 0.012, skip: '-z' }); phone(m, 0.31, 0.28, 0.5, 4); m.add(plant(lod, 0.62, ACC, roll), { at: [0.7, 0.26, 0] }); m.box(-0.8, 0.8, 0.04, 0.08, 0, 0.012, g(0)); return m; }),
];
