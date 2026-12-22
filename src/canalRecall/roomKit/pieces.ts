/**
 * Goods and fittings the kit's modules are put together from. Each is modelled once at life size, standing on z = 0 with
 * its front to +y, and takes its colours as paints, so a shelf of boots is one boot in many coats.
 */
import { KitMesh, paint, type Lod, type Paint, type V3 } from './mesh.js';

const TAU = Math.PI * 2;
export const DARK = paint('#2b2826'), CHROME = paint('#c9ccd0', { gloss: true }), WHITE = paint('#f4f1ea'), BLACK = paint('#1d1c1e', { gloss: true });

/** A foot-shaped outline (toe to +y), `grow` metres outside the last, as a ring at height z. */
function lastOutline(z: number, grow: number, n: number, len = 0.27, lift = 0): V3[] {
  return Array.from({ length: n }, (_, k) => {
    const a = k / n * TAU, c = Math.cos(a), s = Math.sin(a), y = s * (len / 2 + grow);
    // Ball of the foot wider than the heel, a waist between.
    const t = (s + 1) / 2, w = 0.033 + 0.017 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.62) - 0.006 * Math.exp(-(((t - 0.38) / 0.16) ** 2));
    return [c * (w + grow) + 0.006 * t, y, z + lift * Math.max(0, t - 0.72) ** 2 * 6] as V3;
  });
}
export type ShoeKind = 'boot' | 'sneaker' | 'runner';
/** One shoe: sole, upper, tongue, collar and laces. ~420 triangles at the window, 60 across the street, 24 far off. */
export function shoe(lod: Lod, kind: ShoeKind, upper: Paint, sole: Paint, trim: Paint): KitMesh {
  const m = new KitMesh(lod), n = [14, 7, 5][lod], len = kind === 'boot' ? 0.285 : 0.275, soleH = kind === 'boot' ? 0.034 : kind === 'runner' ? 0.036 : 0.028, toe = kind === 'runner' ? 0.03 : 0.012;
  m.loft([lastOutline(0, 0.001, n, len, toe), lastOutline(soleH * 0.55, 0.006, n, len, toe), lastOutline(soleH, 0.004, n, len, toe)], sole, { cap1: lod > 0 });
  if (kind === 'runner' && lod === 0) m.loft([lastOutline(soleH * 0.5, 0.0075, n, len, toe), lastOutline(soleH * 0.72, 0.0075, n, len, toe)], trim);
  const shaft = kind === 'boot' ? 0.155 : 0.075, rows = [5, 3, 2][lod], back = -len / 2;
  // Upper: the outline drawn up and back over the instep, from the welt to the collar.
  const rings: V3[][] = [];
  for (let i = 0; i <= rows; i++) {
    const t = i / rows, h = soleH + (shaft - 0.01) * t ** 0.9;
    rings.push(lastOutline(0, 0, n, len, 0).map(p => {
      const f = (p[1] - back) / len, keep = 1 - t ** 0.75, y = back + 0.006 + (p[1] - back) * (0.42 + 0.58 * keep ** 0.55), wide = 1 - 0.26 * t + (kind === 'boot' ? 0.1 * t : 0);
      // The toe box is low: its rows bunch down to a rounded nose.
      const nose = Math.max(0, f - 0.62) / 0.38;
      return [p[0] * wide * (1 - 0.18 * nose * t), y, h - nose * t * 0.05 * (kind === 'boot' ? 1.4 : 0.9) + (kind === 'runner' ? 0.012 * (1 - f) * t : 0)] as V3;
    }));
  }
  m.loft(rings, (i, k) => (lod === 0 && kind !== 'boot' && i <= 1 && k > n * 0.18 && k < n * 0.34 ? trim : upper));
  const top = rings[rows];
  if (lod === 0) {
    // Padded collar, a dark mouth, the tongue and four laces.
    m.tube([...top, top[0]], kind === 'boot' ? 0.0085 : 0.006, trim, { seg: 5 });
    const mid = top.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n, a[2] + p[2] / n] as V3, [0, 0, 0] as V3);
    m.loft([top, top.map(p => [mid[0] + (p[0] - mid[0]) * 0.2, mid[1] + (p[1] - mid[1]) * 0.2, p[2] - 0.03] as V3)].reverse(), DARK);
    const lace = kind === 'boot' ? 5 : 4;
    for (let i = 0; i < lace; i++) { const t = (i + 0.8) / (lace + 0.6), r = rings[Math.min(rows, Math.round(t * rows))], f = r[Math.round(n / 4) % n], w = 0.021 - 0.006 * t; m.tube([[f[0] - w, f[1] - 0.012, f[2] + 0.003], [f[0], f[1] + 0.002, f[2] + 0.009], [f[0] + w, f[1] - 0.012, f[2] + 0.003]], 0.0032, kind === 'boot' ? trim : WHITE, { seg: 3 }); }
  } else m.loft([top, top.map(p => [p[0] * 0.3, p[1], p[2] - 0.004] as V3)].reverse(), DARK);
  return m;
}
export function pair(lod: Lod, kind: ShoeKind, upper: Paint, sole: Paint, trim: Paint): KitMesh {
  // Far off a pair is three pixels: two low blocks of its colour.
  if (lod === 2) return new KitMesh(2).box(-0.1, 0.1, -0.13, 0.02, 0, kind === 'boot' ? 0.17 : 0.09, upper, { skip: '-z-y' }).box(-0.1, 0.1, 0.02, 0.14, 0, 0.06, upper, { skip: '-z-y' });
  const s = shoe(lod, kind, upper, sole, trim), m = new KitMesh(lod);
  m.add(s, { at: [-0.062, -0.012, 0], yaw: 0.1 });
  return m.add(s, { at: [0.062, 0.01, 0], yaw: -0.08, s: [-1, 1, 1] });
}

/** A shop shelf board with a lit front lip. */
export function board(m: KitMesh, x0: number, x1: number, y0: number, y1: number, z: number, c: Paint, lip?: Paint): void {
  m.box(x0, x1, y0, y1, z - 0.024, z, c, { r: 0.004, skip: '-y' });
  if (lip && m.lod === 0) m.rect([x1, y1 + 0.001, z - 0.02], [x0 - x1, 0, 0], [0, 0, 0.014], lip);
}
export function plinth(m: KitMesh, x: number, y: number, w: number, d: number, h: number, c: Paint): void { m.box(x - w / 2, x + w / 2, y - d / 2, y + d / 2, 0, h, c, { r: 0.012, skip: '-z', step: 0.18 }); }

/** A T-shirt or hoodie on its hanger, hook at z = 0, hanging down; shoulders along x. */
export function hung(lod: Lod, c: Paint, o: { sleeve?: 'long' | 'short' | 'none'; len?: number; hood?: boolean; print?: Paint } = {}): KitMesh {
  const m = new KitMesh(lod), n = [12, 6, 4][lod], len = o.len ?? 0.66, sleeve = o.sleeve ?? 'short';
  if (lod === 2) return m.box(-0.215, 0.215, -0.045, 0.045, -0.1 - len, -0.12, c, { skip: '-y' });
  const ring = (z: number, w: number, d: number, wave = 0): V3[] => Array.from({ length: n }, (_, k) => { const a = k / n * TAU; return [Math.cos(a) * w, Math.sin(a) * d * (1 + wave * Math.sin(a * 5)), z] as V3; });
  const rows: Array<[number, number, number]> = [[-0.085, 0.07, 0.03], [-0.115, 0.17, 0.04], [-0.15, 0.215, 0.045], [-0.3, 0.205, 0.05], [-0.1 - len, 0.22, 0.05]];
  m.loft(rows.map(([z, w, d], i) => ring(z, w, d, lod === 0 && i === 4 ? 0.16 : 0)).reverse(), c, { cap1: lod > 0 });
  if (sleeve !== 'none') for (const s of [-1, 1]) {
    const l = sleeve === 'long' ? 0.52 : 0.19;
    m.tube([[s * 0.18, 0, -0.14], [s * 0.225, 0, -0.17 - l * 0.35], [s * (sleeve === 'long' ? 0.24 : 0.27), 0.01, -0.15 - l]], [0.055, 0.06, sleeve === 'long' ? 0.042 : 0.066], c, { flat: 0.65, caps: true });
  }
  if (o.hood && lod < 2) m.ball(0, -0.035, -0.12, 0.085, c, { sy: 0.62, sz: 0.8 });
  if (o.print && lod === 0) m.rect([0.075, 0.0535, -0.36], [-0.15, 0, 0], [0, 0, 0.09], o.print);
  if (lod === 0) { m.tube([[-0.17, 0, -0.12], [0, 0, -0.072], [0.17, 0, -0.12]], 0.006, DARK, { seg: 4 }); m.tube([[0, 0, -0.072], [0, 0, -0.03], [0.018, 0, -0.008], [0.006, 0, 0.012], [-0.014, 0, 0.004]], 0.003, CHROME, { seg: 4 }); }
  return m;
}
/** A pair of trousers or leggings folded over a hanger. */
export function trousers(lod: Lod, c: Paint): KitMesh {
  const m = new KitMesh(lod);
  if (lod === 2) return m.box(-0.14, 0.14, -0.04, 0.04, -0.92, -0.09, c, { skip: '-y' });
  for (const s of [-1, 1]) m.tube([[s * 0.075, 0, -0.1], [s * 0.085, 0, -0.45], [s * 0.075, 0.005, -0.92]], [0.085, 0.068, 0.045], c, { flat: 0.55, caps: true });
  m.box(-0.155, 0.155, -0.045, 0.045, -0.15, -0.08, c, { r: 0.02 });
  if (lod === 0) m.tube([[-0.16, 0, -0.085], [0, 0, -0.05], [0.16, 0, -0.085]], 0.006, DARK, { seg: 4 }).tube([[0, 0, -0.05], [0, 0, 0.012]], 0.003, CHROME, { seg: 3 });
  return m;
}
/** Folded jumpers or shirts, `n` high. */
export function stack(m: KitMesh, x: number, y: number, z: number, n: number, paints: Paint[], roll: () => number, w = 0.27, d = 0.3): void {
  let h = z;
  for (let i = 0; i < n; i++) { const t = 0.038 + roll() * 0.012, dx = (roll() - 0.5) * 0.014, dy = (roll() - 0.5) * 0.012; m.box(x - w / 2 + dx, x + w / 2 + dx, y - d / 2 + dy, y + d / 2 + dy, h, h + t - 0.003, paints[Math.floor(roll() * paints.length)], { r: 0.014, skip: i ? '-z' : '' }); h += t; }
}

export type Stance = 'stand' | 'stride' | 'hip';
/** A shop mannequin, about 1.82 m on its base. `skin` the figure, `top`/`legs`/`feet` what it wears. */
export function mannequin(lod: Lod, stance: Stance, o: { skin: Paint; top: Paint; legs: Paint; feet: Paint; trim: Paint; build?: 'f' | 'm'; shorts?: boolean; crop?: boolean; hoodie?: boolean; jacket?: Paint }): KitMesh {
  const m = new KitMesh(lod), n = [16, 8, 5][lod], f = (o.build ?? 'f') === 'f', k = f ? 1 : 1.1;
  const el = (z: number, w: number, d: number, y = 0, x = 0): V3[] => Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return [x + Math.cos(a) * w * k, y + Math.sin(a) * d * k, z] as V3; });
  const lean = stance === 'stride' ? 0.05 : 0;
  // Torso from the hips to the neck; the top's hem falls where it is worn.
  const body: Array<[number, number, number, number]> = [[0.86, 0.13, 0.1, 0], [0.93, f ? 0.172 : 0.155, 0.115, -0.006], [1.02, f ? 0.158 : 0.152, 0.105, 0], [1.13, f ? 0.118 : 0.142, 0.088, 0.006], [1.25, f ? 0.138 : 0.162, 0.104, 0.014], [1.35, 0.158, 0.106, 0.01], [1.44, f ? 0.155 : 0.172, 0.082, 0], [1.49, 0.075, 0.058, -0.004], [1.53, 0.05, 0.05, 0], [1.58, 0.048, 0.05, 0.006]];
  const hem = o.crop ? 1.2 : 1.0, loose = o.hoodie ? 1.16 : 1.02;
  const bodyAt = (z: number): [number, number, number, number] => { const i = Math.max(1, body.findIndex(r => r[0] >= z)), [p, q] = [body[i - 1], body[i]], t = (z - p[0]) / (q[0] - p[0]); return [0, 1, 2, 3].map(j => p[j] + (q[j] - p[j]) * t) as [number, number, number, number]; };
  // A ring at every hem, so cloth ends on a line.
  const waist = o.crop ? 1.1 : 1.0, rows = [...body, ...[waist, ...(o.crop ? [hem] : [])].map(bodyAt)].sort((p, q) => p[0] - q[0]);
  m.loft(rows.map(([z, w, d, y]) => el(z, w * (z >= hem && z < 1.48 ? loose : 1), d * (z >= hem && z < 1.48 ? loose * 1.02 : 1), y + lean * (z - 0.9), 0)), i => { const z = rows[i][0]; return z < waist - 1e-6 ? o.legs : z < hem - 1e-6 ? o.skin : z < 1.48 ? o.jacket ?? o.top : o.skin; }, { crisp: true });
  if (lod === 0 && o.jacket) m.rect([0.035, 0.128 + lean * 0.35, 1.02], [-0.07, 0, 0], [0, -0.004, 0.42], o.top);
  if (lod === 0) m.loft([el(o.crop ? 1.1 : 0.985, (f ? 0.165 : 0.158), 0.111, 0), el(o.crop ? 1.135 : 1.025, (f ? 0.155 : 0.158), 0.108, 0.002)], o.trim);
  if (o.hoodie && lod < 2) m.ball(0, -0.07 + lean * 0.5, 1.49, 0.1, o.top, { sy: 0.6, sz: 0.75 });
  m.ball(0, 0.012 + lean * 0.75, 1.69, 0.098, o.skin, { sx: 0.8, sy: 0.96, sz: 1.24 });
  // Legs.
  const legs: V3[][] = stance === 'stride' ? [[[-0.085, 0, 0.9], [-0.09, 0.16, 0.5], [-0.09, 0.13, 0.09]], [[0.085, 0, 0.9], [0.09, -0.02, 0.5], [0.095, -0.24, 0.13]]] : [[[-0.088, 0, 0.9], [-0.1, 0.02, 0.5], [-0.11, 0, 0.09]], [[0.088, 0, 0.9], [0.1, stance === 'hip' ? 0.07 : 0.015, 0.5], [0.12, stance === 'hip' ? 0.09 : 0, 0.09]]];
  for (const [i, l] of legs.entries()) {
    const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const path = [l[0], mix(l[0], l[1], 0.5), l[1], mix(l[1], l[2], 0.35), l[2]], r = [0.092, 0.08, 0.057, 0.059, 0.038].map(v => v * k);
    if (o.shorts) { m.tube(path.slice(1), r.slice(1), o.skin); m.tube(path.slice(0, 2), [0.1 * k, 0.103 * k], o.legs); } else m.tube(path, r, o.legs);
    m.add(shoe(lod, 'runner', o.feet, WHITE, o.trim), { at: [l[2][0], l[2][1] + 0.055, i === 1 && stance === 'stride' ? 0.055 : 0.02], tilt: i === 1 && stance === 'stride' ? -0.45 : 0, s: i ? [-1, 1, 1] : 1 });
  }
  // Arms: sleeves to the wrist under a hoodie, else a short sleeve over a bare arm.
  const sh = f ? 0.165 : 0.19, arms: V3[][] = stance === 'stride' ? [[[-sh, 0.04, 1.42], [-sh - 0.05, -0.12, 1.2], [-sh - 0.02, 0.05, 1.05]], [[sh, 0.04, 1.42], [sh + 0.05, 0.13, 1.2], [sh - 0.01, 0.3, 1.3]]] : stance === 'hip' ? [[[-sh, 0, 1.42], [-sh - 0.15, -0.03, 1.2], [-sh + 0.03, 0.05, 1.02]], [[sh, 0, 1.42], [sh + 0.05, 0, 1.17], [sh + 0.06, 0.04, 0.93]]] : [[[-sh, 0, 1.42], [-sh - 0.045, 0, 1.17], [-sh - 0.04, 0.05, 0.93]], [[sh, 0, 1.42], [sh + 0.045, 0, 1.17], [sh + 0.04, 0.05, 0.93]]];
  for (const a of arms) {
    const cover = o.hoodie || o.jacket, c = o.jacket ?? o.top;
    m.tube([a[0], a[1], a[2]], cover ? [0.056, 0.05, 0.04] : [0.045, 0.036, 0.026], cover ? c : o.skin, { caps: true });
    if (!cover) m.tube([a[0], [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2, (a[0][2] + a[1][2]) / 2]], [0.054, 0.052], c);
    m.ball(a[2][0], a[2][1] + 0.01, a[2][2] - 0.045, 0.034, o.skin, { sx: 0.6, sz: 1.5 });
  }
  if (lod < 2) m.lathe(0, 0, [[0.17, 0], [0.17, 0.012], [0.16, 0.016]], CHROME, { seg: lod ? 8 : 20 });
  return m;
}

/** A round glass jar of sweets with a lid: the sweets fill it, the glass is their shine. */
export function sweetJar(m: KitMesh, x: number, y: number, z: number, r: number, h: number, fill: Paint[], lid: Paint, roll: () => number): void {
  if (m.lod === 2) { const c = fill[Math.floor(roll() * fill.length)]; m.box(x - r * 0.85, x + r * 0.85, y - r * 0.8, y + r * 0.8, z, z + h * 0.82, c, { skip: '-y-z+z' }).box(x - r * 0.75, x + r * 0.75, y - r * 0.7, y + r * 0.7, z + h * 0.82, z + h, lid, { skip: '-y-z' }); return; }
  const rows = m.lod === 0 ? 5 : 2, n = m.lod === 0 ? 12 : m.lod === 1 ? 7 : 5;
  const p: Array<[number, number]> = [[r * 0.86, z]];
  for (let i = 0; i <= rows; i++) p.push([r * (i === rows ? 0.9 : 1), z + 0.012 + (h * 0.8 - 0.012) * i / rows]);
  const pick = Array.from({ length: (rows + 2) * n }, () => fill[Math.floor(roll() * fill.length)]);
  m.lathe(x, y, p, (i, k) => pick[(i * n + k) % pick.length], { seg: n, cap1: false });
  m.lathe(x, y, [[r * 0.72, z + h * 0.8], [r * 0.74, z + h * 0.84], [r * 0.8, z + h * 0.84], [r * 0.8, z + h * 0.95], [r * 0.7, z + h]], lid, { seg: n });
  if (m.lod === 0) m.ball(x, y, z + h + 0.012, 0.016, lid);
}
/** A swirl lollipop: a disc in two colours, spiralled, on a white stick; the disc faces +y. */
export function swirl(lod: Lod, r: number, a: Paint, b: Paint, stick = 0.3): KitMesh {
  const m = new KitMesh(lod), n = [20, 10, 6][lod], rows = lod === 0 ? 5 : 1, z = stick + r;
  if (lod < 2) m.tube([[0, 0, 0], [0, 0, stick + r * 0.4]], 0.006, WHITE, { seg: 4 });
  // The spiral is in the points: every ring inward turns a little further.
  const ring = (rr: number, y: number): V3[] => Array.from({ length: n }, (_, k) => { const t = -(k / n + (1 - rr / r) * 0.32) * TAU; return [Math.cos(t) * rr, y, z + Math.sin(t) * rr] as V3; });
  const rings = [ring(r, -0.012), ring(r, 0.012), ...Array.from({ length: rows }, (_, i) => ring(r * (1 - (i + 1) / rows) + 0.0005, 0.016))];
  return m.loft(rings, (_, k) => (Math.floor(k / (n / [10, 10, 6][lod])) % 2 ? a : b), { crisp: true });
}
/** Wrapped sweets or gumballs heaped in a tray [x0, x1] x [y0, y1], front edge at z0, back edge at z1. */
export function heap(m: KitMesh, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, fill: Paint[], roll: () => number, r = 0.019): void {
  const nx = [6, 3, 1][m.lod], ny = [5, 2, 1][m.lod], pick = () => fill[Math.floor(roll() * fill.length)], base = m.vertexCount;
  // The heap itself, lumpy, each lump its own colour.
  const rows: V3[][] = [];
  for (let j = 0; j <= ny; j++) rows.push(Array.from({ length: nx + 1 }, (_, i) => { const t = j / ny; return [x1 + (x0 - x1) * i / nx, y0 + (y1 - y0) * t, z1 + (z0 - z1) * t + (i && j && i < nx && j < ny ? 0.012 * (0.4 + roll()) : 0)] as V3; }));
  m.loft(rows, () => pick(), { open: true });
  void base;
  if (m.lod < 2) { const cx = m.lod === 0 ? Math.round((x1 - x0) / (r * 2.3)) : 3, cy = m.lod === 0 ? Math.round((y1 - y0) / (r * 2.5)) : 2, rr = m.lod === 0 ? r : r * 1.7;
    for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) { const u = (i + 0.5 + (roll() - 0.5) * 0.5) / cx, v = (j + 0.5 + (roll() - 0.5) * 0.5) / cy; m.ball(x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, z1 + (z0 - z1) * v + 0.008 + roll() * 0.008, rr, pick(), { sx: 0.9 + roll() * 0.35, sz: 0.85 }); } }
}

export function cup(m: KitMesh, x: number, y: number, z: number, c: Paint, o: { saucer?: boolean; s?: number; yaw?: number } = {}): void {
  const s = o.s ?? 1, t = new KitMesh(m.lod);
  if (o.saucer) t.lathe(0, 0, [[0.03, 0], [0.066, 0.007], [0.07, 0.011]], c);
  t.lathe(0, 0, [[0.022, 0.008], [0.034, 0.024], [0.041, 0.062]], c, { cap1: false });
  if (m.lod < 2) t.lathe(0, 0, [[0.0385, 0.055], [0.001, 0.0555]], paint('#5a3520'), { cap1: false });
  if (m.lod === 0) t.tube([[0.037, 0, 0.052], [0.058, 0, 0.05], [0.058, 0, 0.026], [0.035, 0, 0.022]], 0.0042, c, { seg: 5 });
  m.add(t, { at: [x, y, z], s, yaw: o.yaw ?? 0.6 });
}
export function croissant(lod: Lod): KitMesh {
  const m = new KitMesh(lod), k = [9, 5, 3][lod], path: V3[] = [], rs: number[] = [];
  for (let i = 0; i <= k * 2; i++) { const t = i / (k * 2) - 0.5, a = t * 2.5; path.push([Math.sin(a) * 0.066, -Math.cos(a) * 0.05 + 0.03, 0.026]); rs.push(Math.max(0.005, 0.031 * (1 - (Math.abs(t) * 2) ** 2.2) + (i % 2 ? 0 : 0.0035))); }
  return m.loft(new KitMesh(0).tube(path, rs, WHITE, { seg: [8, 5, 4][lod] }).ringsOf(path.length), (i) => (i % 2 ? paint('#d8923f') : paint('#b9692a')));
}
export function muffin(m: KitMesh, x: number, y: number, z: number, top: Paint, wrap: Paint): void {
  m.lathe(x, y, [[0.024, z], [0.033, z + 0.036]], wrap, { cap1: false });
  m.lathe(x, y, [[0.033, z + 0.034], [0.042, z + 0.045], [0.034, z + 0.062], [0.014, z + 0.072]], top);
}
/** A leafy plant in a pot, `h` tall. */
export function plant(lod: Lod, h: number, pot: Paint, roll: () => number): KitMesh {
  const m = new KitMesh(lod), ph = h * 0.3, r = h * 0.16, greens = ['#4f8f47', '#6aa851', '#3f7a45', '#82b95c'].map(c => paint(c, { gloss: true }));
  m.lathe(0, 0, [[r * 0.72, 0], [r, ph * 0.92], [r * 1.06, ph * 0.94], [r * 1.06, ph]], pot);
  const leaves = [16, 9, 5][lod];
  for (let i = 0; i < leaves; i++) {
    const a = i * 2.4 + roll() * 0.5, up = 0.35 + 0.65 * roll(), l = h * (0.4 + 0.32 * roll()), w = h * 0.075, dx = Math.cos(a), dy = Math.sin(a), n = lod === 0 ? 5 : 2;
    const rows: V3[][] = [];
    for (let j = 0; j <= n; j++) { const t = j / n, out = l * (t * (1 - up * 0.55)) , z = ph + l * up * Math.sin(t * 2.1) , wide = w * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)) + 0.001; rows.push([[dx * out - dy * wide, dy * out + dx * wide, z], [dx * out, dy * out, z - wide * 0.35], [dx * out + dy * wide, dy * out - dx * wide, z]]); }
    const c = greens[Math.floor(roll() * greens.length)];
    m.loft(rows, c, { open: true }); m.loft(rows.map(q => [...q].reverse()), c, { open: true });
  }
  return m;
}
/** A pendant lamp hanging from z = 0, `drop` down, its shade `r` wide. */
export function pendant(lod: Lod, drop: number, r: number, shade: Paint): KitMesh {
  const m = new KitMesh(lod), z = -drop, n = [16, 8, 6][lod];
  m.tube([[0, 0, 0], [0, 0, z + r * 0.9]], 0.006, DARK, { seg: 4 });
  m.lathe(0, 0, [[r, z], [r * 0.92, z + r * 0.3], [r * 0.55, z + r * 0.72], [r * 0.14, z + r * 0.9]], shade, { seg: n });
  m.lathe(0, 0, [[0.001, z + 0.005], [r * 0.9, z + 0.006]].map(([a, b]) => [a, b] as const).reverse(), paint('#fff0cf', { glow: true }), { seg: n, cap1: false });
  return m.add(new KitMesh(lod).ball(0, 0, z + 0.01, r * 0.34, paint('#fff6de', { glow: true })));
}
