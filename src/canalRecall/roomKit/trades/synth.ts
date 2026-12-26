/**
 * Synthesizers and studio gear (David 2026-12-26 of MIDI Amsterdam, Overtoom 431: "it's not a guitar shop it's a synth
 * store"): keyboards tilted to the street, patched modular cases, drum machines, monitors, headphones, boxed gear.
 * No maker's name or panel is copied.
 */
import { ACC, ACC2, drawers, FIX, g, SOFT, type Module } from '../common.js';
import { dice, KitMesh, paint, type Paint, type V3 } from '../mesh.js';
import { BLACK, CHROME, DARK, WHITE } from '../pieces.js';

const mod = (id: string, at: Module['at'], w: number, d: number, h: number, build: Module['build']): Module => ({ id: `synth-${id}`, trade: 'synth', w, d, h, at, build });
const gl = (c: string): Paint => paint(c, { gloss: true });
const WOOD = gl('#8a5230'), IVORY = gl('#f7f3e8'), SLATE = gl('#34383f'), SILVER = gl('#c4c8cc'), CREAM = gl('#e6ddc8'), CONE = paint('#3b3e44'), CARTON = paint('#b98f62');
const LED = paint('#ff5a3c', { glow: true }), SCREEN = paint('#9fe0ff', { glow: true });

/** Naturals and sharps, the player at +y. */
function keys(m: KitMesh, x0: number, x1: number, y0: number, y1: number, z: number): void {
  m.box(x0, x1, y0, y1, z, z + 0.018, IVORY, { skip: '-z' }); if (m.lod === 2) return;
  const n = Math.round((x1 - x0) / 0.036);
  for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n, black = ![0, 3].includes(i % 7); if (black) m.box(x - 0.01, x + 0.01, y0, y0 + (y1 - y0) * 0.6, z + 0.018, z + 0.034, BLACK, { skip: '-z-y' }); else if (!m.lod) m.box(x - 0.002, x + 0.002, y0, y1, z + 0.0185, z + 0.019, DARK, { skip: '-z-x+x-y+y' }); }
}
function knob(m: KitMesh, x: number, y: number, z: number, r: number, c: Paint): void { m.lathe(x, y, [[r, z], [r * 0.82, z + r * 1.2]], c, { seg: [8, 5, 4][m.lod] }); }

/** A keyboard synthesizer lying flat, `w` wide: panel at the back, keys to +y, wooden cheeks. */
function synth(lod: 0 | 1 | 2, w: number, body: Paint, trim: Paint, seed: number, cheeks = WOOD): KitMesh {
  const m = new KitMesh(lod), roll = dice(seed), h = 0.075, D = 0.33, x = w / 2;
  m.box(-x, x, 0, D, 0, h, body, { r: lod ? 0 : 0.008 }); for (const q of [-1, 1]) m.box(q > 0 ? x : -x - 0.022, q > 0 ? x + 0.022 : -x, -0.005, D + 0.008, -0.004, h + 0.022, cheeks, { r: lod ? 0 : 0.006 });
  keys(m, -x + 0.09, x - 0.015, 0.19, D - 0.006, h);
  m.box(-x + 0.012, x - 0.012, 0.012, 0.03, h, h + 0.005, trim, { skip: '-z' });
  if (lod === 2) return m;
  m.box(-0.06, 0.06, 0.06, 0.115, h, h + 0.006, SCREEN, { skip: '-z' }); for (const y of [0.215, 0.27]) m.box(-x + 0.03, -x + 0.055, y, y + 0.04, h, h + 0.018, BLACK, { skip: '-z' });
  const n = Math.floor(w / (lod ? 0.13 : 0.075));
  for (let i = 0; i < n; i++) { const kx = -x + 0.05 + (w - 0.1) * (i + 0.5) / n; if (Math.abs(kx) < 0.085) continue; for (const y of lod ? [0.1] : [0.065, 0.12]) roll() < 0.8 ? knob(m, kx, y, h, 0.013, roll() < 0.22 ? trim : body === BLACK || body === SLATE ? SILVER : BLACK) : m.box(kx - 0.01, kx + 0.01, y - 0.01, y + 0.01, h, h + 0.012, roll() < 0.4 ? LED : trim, { skip: '-z' }); }
  return m;
}
/** A drum machine: sixteen lit pads, a row of knobs, a small screen. */
function groovebox(lod: 0 | 1 | 2, body: Paint, a: Paint, b: Paint): KitMesh {
  const m = new KitMesh(lod); m.box(-0.19, 0.19, 0, 0.27, 0, 0.055, body, { r: lod ? 0 : 0.01 }); if (lod === 2) { m.box(-0.16, 0.16, 0.13, 0.25, 0.055, 0.06, a, { skip: '-z' }); return m; }
  const [nx, ny] = lod ? [4, 2] : [8, 2]; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = -0.17 + 0.34 * (i + 0.5) / nx, y = 0.165 + j * 0.055, s = 0.34 / nx * 0.39; m.box(x - s, x + s, y - 0.02, y + 0.02, 0.055, 0.067, (i + j * 3) % 4 === 0 ? a : (i + j) % 3 ? CREAM : b, { skip: '-z' }); }
  m.box(-0.17, -0.07, 0.025, 0.09, 0.055, 0.061, SCREEN, { skip: '-z' }); for (let i = 0; i < (lod ? 3 : 5); i++) knob(m, -0.03 + i * (lod ? 0.09 : 0.045), 0.058, 0.055, 0.014, SILVER); return m;
}
/** A studio monitor: a box with a big and a small cone in front. */
function monitor(m: KitMesh, x: number, y: number, z: number, s: number, body: Paint, cone: Paint): void {
  const w = 0.2 * s, h = 0.32 * s, d = 0.24 * s, seg = [16, 9, 6][m.lod]; m.box(x - w / 2, x + w / 2, y, y + d, z, z + h, body, { r: m.lod ? 0 : 0.012 });
  const disc = (cz: number, r: number, c: Paint, o: number): void => { const ring = (rr: number, yy: number): V3[] => Array.from({ length: seg }, (_, i) => { const a = i / seg * Math.PI * 2; return [x - Math.cos(a) * rr, yy, cz + Math.sin(a) * rr]; }); m.loft([ring(r, y + d), ring(r, y + d + o), ring(r * 0.82, y + d + o)], SILVER); m.loft([ring(r * 0.82, y + d + o), ring(r * 0.3, y + d + 0.006)], c, { cap1: true }); };
  disc(z + h * 0.34, w * 0.4, cone, 0.012); disc(z + h * 0.76, w * 0.19, SILVER, 0.008); if (m.lod === 0) m.box(x - 0.008, x + 0.008, y + d, y + d + 0.006, z + h * 0.06, z + h * 0.085, LED);
}
function headphones(m: KitMesh, x: number, y: number, z: number, c: Paint): void {
  const n = [9, 6, 4][m.lod]; m.tube(Array.from({ length: n + 1 }, (_, i): V3 => { const a = Math.PI * i / n; return [x + Math.cos(a) * 0.08, y, z + Math.sin(a) * 0.09]; }), 0.012, BLACK, { seg: [5, 4, 3][m.lod] });
  for (const q of [-1, 1]) { m.ball(x + q * 0.08, y, z - 0.02, 0.045, c, { sx: 0.55 }); if (m.lod < 2) m.ball(x + q * 0.06, y, z - 0.02, 0.038, DARK, { sx: 0.5 }); }
}
/** One row of a modular case, upright, facing +y: panels of every width with knobs and sockets. */
function rack(m: KitMesh, x0: number, x1: number, y: number, z: number, h: number, seed: number): V3[] {
  const roll = dice(seed), jacks: V3[] = []; let x = x0;
  while (x < x1 - 0.03) {
    const w = Math.min(x1 - x, [0.05, 0.08, 0.1, 0.14][Math.floor(roll() * 4)]), pick = roll(), c = pick < 0.34 ? SILVER : pick < 0.55 ? BLACK : pick < 0.7 ? CREAM : g(Math.floor(roll() * 8), { gloss: true }), dark = c === BLACK ? SILVER : BLACK;
    m.box(x + 0.002, x + w - 0.002, y, y + 0.008, z, z + h, c, { skip: '-y' }); const mid = x + w / 2;
    if (m.lod < 2) { const cols = w > 0.09 && !m.lod ? [-0.024, 0.024] : [0]; for (const k of m.lod ? [0.72] : [0.8, 0.6]) for (const o of cols) { const r = 0.012; m.box(mid + o - r, mid + o + r, y + 0.008, y + 0.024, z + h * k - r, z + h * k + r, roll() < 0.25 ? ACC : dark, { r: m.lod ? 0 : 0.004, skip: '-y' }); }
      if (w > 0.12 && !m.lod) m.box(mid - 0.045, mid + 0.045, y + 0.008, y + 0.011, z + h * 0.42, z + h * 0.5, SCREEN, { skip: '-y' }); }
    for (const k of [0.3, 0.14]) { jacks.push([mid, y + 0.008, z + h * k]); if (!m.lod) m.box(mid - 0.007, mid + 0.007, y + 0.008, y + 0.013, z + h * k - 0.007, z + h * k + 0.007, dark === SILVER ? CHROME : DARK, { skip: '-y' }); }
    x += w;
  }
  return jacks;
}
/** Patch cables between two sockets, hanging loose. */
function patch(m: KitMesh, a: V3, b: V3, c: Paint): void { const n = [6, 4, 3][m.lod], sag = 0.07 + Math.hypot(a[0] - b[0], a[2] - b[2]) * 0.28; m.tube(Array.from({ length: n + 1 }, (_, i): V3 => { const t = i / n, s = 4 * t * (1 - t); return [a[0] + (b[0] - a[0]) * t, a[1] + 0.012 + s * 0.05, a[2] + (b[2] - a[2]) * t - s * sag]; }), 0.0065, c, { seg: m.lod ? 3 : 4 }); }
const CABLES = [gl('#e8c22e'), gl('#d8402f'), gl('#2f8fd0'), gl('#3fa35a'), gl('#e8772c')];
function modular(m: KitMesh, w: number, y: number, z: number, rows: number, seed: number, tilt = 0): void {
  const c = new KitMesh(m.lod), H = 0.27, x = w / 2; c.box(-x - 0.025, x + 0.025, -0.16, 0, -0.025, rows * H + 0.025, WOOD, { r: m.lod ? 0 : 0.008 }); const jacks: V3[] = [];
  for (let r = 0; r < rows; r++) jacks.push(...rack(c, -x, x, 0, r * H + 0.012, H - 0.024, seed + r));
  const roll = dice(seed + 90); for (let i = 0; i < rows * [5, 4, 2][m.lod]; i++) { const a = jacks[Math.floor(roll() * jacks.length)], near = jacks.filter(j => j !== a && Math.abs(j[0] - a[0]) < 0.45 && Math.abs(j[2] - a[2]) < 0.4), b = near[Math.floor(roll() * near.length)]; if (b) patch(c, a, b, CABLES[i % CABLES.length]); }
  m.add(c, { at: [0, y, z], tilt });
}
const shelf = (m: KitMesh, z: number, d: number, w = 1.2): void => { m.box(-w / 2, w / 2, 0.012, d, z - 0.024, z, FIX, { r: 0.004, skip: '-y' }); };
const plain = (m: KitMesh): void => { m.rect([0.6, 0.012, 0], [-1.2, 0, 0], [0, 0, 2.3], SOFT, 0.3); };
/** A keyboard lying on a sloped rest, its panel to the street. */
const rest = (m: KitMesh, s: KitMesh, x: number, y: number, z: number, tilt = -0.72): void => { m.add(s, { at: [x, y, z], tilt }); };
/** Boxed gear, a colour band round each. */
function cartons(m: KitMesh, z: number, seed: number, w = 1.14, d = 0.32, hMax = 0.3): void {
  const roll = dice(seed); let x = -w / 2;
  while (x < w / 2 - 0.12) { const cw = Math.min(w / 2 - x, 0.16 + roll() * 0.22), h = hMax * (0.55 + roll() * 0.4), c = [CARTON, WHITE, BLACK, g(Math.floor(roll() * 8))][Math.floor(roll() * 4)]; m.box(x + 0.006, x + cw - 0.006, 0.03, d, z, z + h, c, { r: m.lod ? 0 : 0.004, skip: '-y-z' }); if (m.lod < 2) m.rect([x + cw - 0.03, d + 0.005, z + h * 0.24], [0.06 - cw, 0, 0], [0, 0, h * 0.32], c === BLACK || c === CARTON ? CREAM : g(Math.floor(roll() * 8)), 9); x += cw; }
}

export const SYNTH: Module[] = [
  // Three keyboards one over the other, tilted to the street, a cupboard under them.
  mod('wall-keys', 'wall', 1.2, 0.42, 2.3, lod => { const m = new KitMesh(lod); plain(m); drawers(m, 1.2, 0.56, 0.36, 2, FIX);
    for (const [i, [w, b, t, c]] of ([[1.04, BLACK, ACC, WOOD], [0.9, CREAM, ACC2, SLATE], [1.0, SLATE, g(2, { gloss: true }), WOOD]] as const).entries()) { const z = 0.94 + i * 0.46; rest(m, synth(lod, w, b, t, 11 + i, c), i === 1 ? 0.06 : 0, 0.09, z); for (const q of [-1, 1]) m.box(q * 0.36 - 0.015, q * 0.36 + 0.015, 0.012, 0.3, z - 0.23, z - 0.2, BLACK); }
    return m; }),
  // A big patched case over a bench with a groovebox and two speakers.
  mod('wall-modular', 'wall', 1.2, 0.5, 2.3, lod => { const m = new KitMesh(lod); plain(m); m.box(-0.6, 0.6, 0.012, 0.48, 0.74, 0.78, FIX, { r: 0.008 }); for (const q of [-1, 1]) m.box(q * 0.56 - 0.03, q * 0.56 + 0.03, 0.03, 0.44, 0, 0.74, FIX, { skip: '-z' }); cartons(m, 0.02, 5, 1.0, 0.36, 0.42);
    modular(m, 1.06, 0.2, 1.2, 3, 31); m.add(groovebox(lod, BLACK, ACC, ACC2), { at: [-0.18, 0.17, 0.79], tilt: -0.2 }); monitor(m, 0.42, 0.1, 0.78, 0.92, BLACK, CONE); return m; }),
  // Monitors above, headphones on their pegs, boxed gear below.
  mod('wall-studio', 'wall', 1.2, 0.36, 2.3, lod => { const m = new KitMesh(lod); plain(m); for (const z of [0.1, 0.52]) { shelf(m, z, 0.35); cartons(m, z, 17 + z * 10); } shelf(m, 0.94, 0.35); shelf(m, 1.82, 0.33);
    for (const [x, s, b, c] of [[-0.42, 1.1, BLACK, gl('#d8b23c')], [-0.14, 1.1, BLACK, gl('#d8b23c')], [0.18, 0.85, WHITE, CONE], [0.43, 0.85, WHITE, CONE]] as const) monitor(m, x, 0.03, 0.94, s, b, c);
    for (let i = 0; i < 4; i++) { const x = -0.42 + i * 0.28; m.tube([[x, 0.012, 1.68], [x, 0.09, 1.69]], 0.01, CHROME, { seg: 4 }); headphones(m, x, 0.07, 1.585, [BLACK, ACC, WHITE, BLACK][i]); }
    monitor(m, -0.32, 0.03, 1.82, 1.15, SLATE, CONE); monitor(m, 0.3, 0.03, 1.82, 1.15, SLATE, CONE); m.add(groovebox(lod, CREAM, ACC2, ACC), { at: [-0.01, 0.06, 1.83], tilt: -0.75, s: 0.8 }); return m; }),
  // Two keyboards on a stand, a chair's width apart from the next.
  mod('stand', 'floor', 1.3, 0.7, 1.15, lod => { const m = new KitMesh(lod); for (const q of [-1, 1]) { m.tube([[q * 0.42, 0.06, 0.02], [q * 0.42, 0.6, 0.02]], 0.018, BLACK, { seg: 5 }); m.tube([[q * 0.42, 0.24, 0.02], [q * 0.42, 0.18, 1.06]], 0.018, BLACK, { seg: 5 }); for (const z of [0.74, 1.0]) m.tube([[q * 0.42, 0.2, z], [q * 0.42, 0.48, z - 0.03]], 0.014, BLACK, { seg: 4 }); }
    m.tube([[-0.42, 0.22, 0.4], [0.42, 0.22, 0.4]], 0.014, BLACK, { seg: 4 }); rest(m, synth(lod, 1.12, SLATE, ACC, 41), 0, 0.17, 0.79, -0.12); rest(m, synth(lod, 0.8, CREAM, ACC2, 42), 0, 0.1, 1.1, -0.42); return m; }),
  // A table to try things on: drum machines, a small case, headphones.
  mod('table', 'floor', 1.5, 0.8, 1.2, lod => { const m = new KitMesh(lod); m.box(-0.74, 0.74, 0.02, 0.78, 0.72, 0.76, FIX, { r: 0.008 }); for (const x of [-0.68, 0.68]) for (const y of [0.08, 0.72]) m.box(x - 0.025, x + 0.025, y - 0.025, y + 0.025, 0, 0.72, BLACK, { skip: '-z' });
    const c = new KitMesh(lod); modular(c, 0.6, 0, 0, 1, 57); m.add(c, { at: [0, 0.3, 0.8], tilt: 0.35 }); m.add(groovebox(lod, BLACK, ACC, g(4)), { at: [-0.48, 0.34, 0.78], tilt: -0.22, yaw: 0.1 }); m.add(groovebox(lod, CREAM, ACC2, ACC), { at: [0.48, 0.34, 0.78], tilt: -0.22, yaw: -0.1 }); m.add(synth(lod, 0.5, BLACK, ACC2, 61), { at: [0, 0.4, 0.77] }); return m; }),
  // Behind the glass: a keyboard stood up on its rest between a drum machine and a pair of speakers.
  mod('window', 'window', 1.6, 0.55, 1.0, lod => { const m = new KitMesh(lod); m.box(-0.76, 0.76, 0.03, 0.26, 0, 0.3, FIX, { r: 0.01, skip: '-z' }); rest(m, synth(lod, 0.86, CREAM, ACC, 71), 0.02, 0.05, 0.6, -0.8); m.box(-0.3, 0.34, 0.04, 0.08, 0.3, 0.56, BLACK); monitor(m, -0.6, 0.03, 0.3, 1.15, BLACK, gl('#d8b23c')); monitor(m, 0.64, 0.03, 0.3, 1.15, BLACK, gl('#d8b23c')); m.add(groovebox(lod, BLACK, ACC2, ACC), { at: [-0.45, 0.3, 0.17], tilt: -0.55 }); m.add(groovebox(lod, SLATE, ACC, g(3)), { at: [0.02, 0.3, 0.17], tilt: -0.55 }); m.add(groovebox(lod, CREAM, g(5), ACC), { at: [0.49, 0.3, 0.17], tilt: -0.55 }); return m; }),
  mod('window-modular', 'window', 1.6, 0.55, 1.0, lod => { const m = new KitMesh(lod); m.box(-0.76, 0.76, 0.03, 0.4, 0, 0.12, FIX, { r: 0.01, skip: '-z' }); const c = new KitMesh(lod); modular(c, 0.82, 0, 0, 2, 83); m.add(c, { at: [-0.3, 0.28, 0.15], tilt: 0.14 }); m.add(synth(lod, 0.5, SLATE, ACC, 85), { at: [0.46, 0.08, 0.44], tilt: -0.85 }); m.box(0.3, 0.62, 0.1, 0.16, 0.12, 0.42, BLACK); headphones(m, 0.46, 0.2, 0.64, ACC); m.tube([[0.46, 0.18, 0.12], [0.46, 0.18, 0.72]], 0.01, CHROME, { seg: 5 }); return m; }),
];
