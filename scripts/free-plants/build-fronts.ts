/**
 * Plants from Quaternius' Stylized Nature MegaKit (CC0) for the game (src/canalRecall/freePlants/pack.ts).
 *   node --import tsx scripts/free-plants/build-fronts.ts --kit <glTF folder of the standard kit>
 * Its two bushes, their flowers and its grass make every plant our fronts have. The kit has no hedge and no climber: those
 * are its leaf cards laid over a clipped box, and its bush pressed flat along the wall. Pots, stone edges and benches stay ours.
 */
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { greenModel, type GreenModelId } from '../../src/canalRecall/frontGreens/models.ts';
import { TUFTS, TUFT_R, tuftModel } from '../../src/canalRecall/frontGreens/tuft.ts';
import { plantMesh } from '../../src/canalRecall/planting/plantingModels.ts';
import { bedLeaves, SPRIGS, type Sprig } from './bed-leaves.ts';
import { encodePack, FREE_PLANTS_EXTRACT, type IndexedMesh } from '../../src/canalRecall/freePlants/pack.ts';

const { values } = parseArgs({ options: { kit: { type: 'string' }, out: { type: 'string', default: `public/data/extracts/amsterdam/${FREE_PLANTS_EXTRACT}` } } });
if (!values.kit) throw new Error('--kit is needed');
type V3 = [number, number, number];
const lin = (hex: string): V3 => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) as V3;
const GREEN = { mid: '#6f9d48', deep: '#56833f', lime: '#8fb352', vine: '#6b9544' }, HEDGE = '#64883f', WHITE_UV = 0.999;
/** The four cells of the picture: the kit's round leaves, its pointed leaves (both as white shapes, tinted here), the leaves of our beds (bed-leaves.ts) and the kit's flowers. */
const CELLS: Record<string, [number, number]> = { Leaves_TwistedTree: [0, 0], Leaves_NormalTree: [1, 0], Leaves: [0, 1], Flowers: [1, 1] };
const cellOf = (m: string, u: number, v: number): [number, number] => { const [cx, cy] = CELLS[m], f = (t: number) => 0.004 + 0.992 * (t - Math.floor(t)); return [(cx + f(u)) / 2, (cy + f(v)) / 2]; };

/** One card or blade: what hangs together in the kit's mesh. z up, in the kit's metres. */
interface Card { p: V3[]; n: V3[]; uv: [number, number][]; tris: number[]; mid: V3; leaf: boolean; colour: V3 | null }
interface Plant { cards: Card[]; /** Where each card hangs once the bush is leafy all round, unit ball: the kit's has none low down. */ seats: V3[]; half: V3; mid: V3 }
const grass = await sharp(path.join(values.kit, 'Grass.png')).removeAlpha().raw().toBuffer({ resolveWithObject: true });
function plant(file: string): Plant {
  const j = JSON.parse(fs.readFileSync(path.join(values.kit!, `${file}.gltf`), 'utf8')), bin = fs.readFileSync(path.join(values.kit!, j.buffers[0].uri)), cards: Card[] = [];
  const read = (i: number): number[][] => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], n = ({ SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 } as any)[a.type], size = a.componentType === 5126 || a.componentType === 5125 ? 4 : a.componentType === 5123 ? 2 : 1, at = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), step = v.byteStride ?? n * size;
    return Array.from({ length: a.count }, (_, k) => Array.from({ length: n }, (_, q) => { const o = at + k * step + q * size; return a.componentType === 5126 ? bin.readFloatLE(o) : a.componentType === 5125 ? bin.readUInt32LE(o) : size === 2 ? bin.readUInt16LE(o) : bin.readUInt8(o); }));
  };
  for (const prim of j.meshes[0].primitives) {
    const mat = j.materials[prim.material].name as string, P = read(prim.attributes.POSITION), N = read(prim.attributes.NORMAL), T = read(prim.attributes.TEXCOORD_0), I = read(prim.indices).map(v => v[0]);
    // Corners at one place belong together, whatever their picture coordinates.
    const place = new Map<string, number>(), root = P.map((p, i) => { const k = p.map(v => v.toFixed(4)).join(); return place.get(k) ?? (place.set(k, i), i); });
    const find = (i: number): number => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
    for (let t = 0; t < I.length; t += 3) for (const q of [1, 2]) root[find(I[t + q])] = find(I[t]);
    const group = new Map<number, Card>(), seat = new Map<number, number>();
    for (const i of I) {
      const r = find(i), c = group.get(r) ?? group.set(r, { p: [], n: [], uv: [], tris: [], mid: [0, 0, 0], leaf: mat !== 'Flowers', colour: null }).get(r)!;
      if (!seat.has(i)) {
        seat.set(i, c.p.length); c.p.push([P[i][0], -P[i][2], P[i][1]]); c.n.push([N[i][0], -N[i][2], N[i][1]]);
        if (mat === 'Grass') { const { width: w, height: h } = grass.info, o = 3 * (Math.min(h - 1, Math.floor(T[i][1] * h)) * w + Math.min(w - 1, Math.floor(T[i][0] * w))); c.colour = [0, 1, 2].map(q => (grass.data[o + q] / 255) ** 2.2) as V3; c.uv.push([WHITE_UV, WHITE_UV]); } else c.uv.push(cellOf(mat, T[i][0], T[i][1]));
      }
      c.tris.push(seat.get(i)!);
    }
    cards.push(...group.values());
  }
  for (const c of cards) c.mid = [0, 1, 2].map(q => c.p.reduce((s, p) => s + p[q], 0) / c.p.length) as V3;
  const box = [0, 1, 2].map(q => { const v = cards.flatMap(c => c.p.map(p => p[q])); return [Math.min(...v), Math.max(...v)]; });
  const mid = box.map(([a, b]) => (a + b) / 2), half = box.map(([a, b]) => (b - a) / 2), rank = new Map(cards.map((c, i) => [i, c.mid[2]] as const).sort((a, b) => a[1] - b[1]).map(([i], k) => [i, k]));
  const seats = cards.map((c, i): V3 => { const x = (c.mid[0] - mid[0]) / half[0], y = (c.mid[1] - mid[1]) / half[1], z = (c.mid[2] - mid[2]) / half[2], l = Math.min(1, Math.hypot(x, y, z)), h = -0.8 + 1.78 * (rank.get(i)! + 0.5) / cards.length, w = Math.sqrt(1 - h * h) / (Math.hypot(x, y) || 1), deep = 0.7 + 0.3 * l; return [x * w * deep, y * w * deep, h * deep]; });
  return { cards, seats, half: box.map(([a, b]) => (b - a) / 2) as V3, mid: box.map(([a, b]) => (a + b) / 2) as V3 };
}
const BUSH = plant('Bush_Common'), FLOWERING = plant('Bush_Common_Flowers'), GRASS = plant('Grass_Wispy_Tall'), BLADES = plant('Grass_Common_Tall');
for (const [n, p] of Object.entries({ BUSH, FLOWERING, GRASS, BLADES })) console.log(n, p.cards.length, 'cards', p.half.map(v => v.toFixed(2)).join(' '));

/** What a leaf cell's picture really fills, in the sheet's own coordinates. */
const LEAFY: [u0: number, v0: number, u1: number, v1: number][] = [];
for (const name of ['Leaves_TwistedTree', 'Leaves_NormalTree']) {
  const { data, info } = await sharp(path.join(values.kit, `${name}.png`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), box = [1, 1, 0, 0], [cx, cy] = CELLS[name];
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (data[4 * (y * info.width + x) + 3] > 60) { box[0] = Math.min(box[0], x / info.width); box[1] = Math.min(box[1], y / info.height); box[2] = Math.max(box[2], (x + 1) / info.width); box[3] = Math.max(box[3], (y + 1) / info.height); }
  LEAFY.push([(cx + box[0]) / 2, (cy + box[1]) / 2, (cx + box[2]) / 2, (cy + box[3]) / 2]);
}
/** A leaf card without its empty margin: the graphics chip pays for every pixel of a card, and four in ten showed nothing. */
function trimmed(p: V3[], uv: [number, number][]): { p: V3[]; uv: [number, number][] } {
  const us = uv.map(q => q[0]), vs = uv.map(q => q[1]), [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)], box = LEAFY.find(b => (u0 + u1) / 2 > b[0] && (u0 + u1) / 2 < b[2] && (v0 + v1) / 2 > b[1] && (v0 + v1) / 2 < b[3]);
  if (p.length !== 4 || !box || u1 - u0 < 0.2 || v1 - v0 < 0.2) return { p, uv };
  const at = (far: boolean, low: boolean) => uv.findIndex(q => (q[0] > (u0 + u1) / 2) === far && (q[1] > (v0 + v1) / 2) === low), corner = [at(false, false), at(true, false), at(false, true), at(true, true)]; if (corner.includes(-1)) return { p, uv };
  const cut = uv.map((q): [number, number] => [Math.min(box[2], Math.max(box[0], q[0])), Math.min(box[3], Math.max(box[1], q[1]))]);
  return { uv: cut, p: cut.map(([u, v]) => { const a = (u - u0) / (u1 - u0), b = (v - v0) / (v1 - v0), w = [(1 - a) * (1 - b), a * (1 - b), (1 - a) * b, a * b]; return [0, 1, 2].map(k => w.reduce((t, x, i) => t + x * p[corner[i]][k], 0)) as V3; }) };
}

/** A place in the closed middle of a sprig, u and v 0..1. */
const inSprig = (id: Sprig, u: number, v: number): [number, number] => { const [x, y, w, h] = SPRIGS[id], [cx, cy] = CELLS.Leaves; return [(cx + x + w * (0.24 + 0.52 * u)) / 2, (cy + y + h * (0.24 + 0.52 * v)) / 2]; };
/** A sprig's place in the sheet, as a card's four corners. */
const sprigUv = (id: Sprig): [number, number][] => { const [x, y, w, h] = SPRIGS[id], [cx, cy] = CELLS.Leaves, e = 1 / 512; return [[x + e, y + h - e], [x + w - e, y + h - e], [x + w - e, y + e], [x + e, y + e]].map(([u, v]) => [(cx + u) / 2, (cy + v) / 2]); };
/** TRIAL (three versions for David to pick from): the photo leaves' cell in place of the kit's flowers. */
const TRIAL = process.env.PLANT_TRIAL ?? '', PHOTO = { shoot: [0, 0, 0.3, 0.6], mass: [0.3, 0, 0.35, 0.35], tuft: [0.65, 0, 0.35, 0.35], geran: [0, 0.6, 0.4, 0.4], head: [0.4, 0.35, 0.3, 0.3], head2: [0.7, 0.35, 0.3, 0.3], single: [0.4, 0.65, 0.2, 0.2] } as const;
const photoUv = (id: keyof typeof PHOTO, k0 = 0, k1 = 1, v0 = 0, v1 = 1): [number, number][] => { const [x, y, w, h] = PHOTO[id], e = 0.004; return [[k0, v1], [k1, v1], [k1, v0], [k0, v0]].map(([u, v]) => [(1 + x + e + (w - 2 * e) * u) / 2, (1 + y + e + (h - 2 * e) * v) / 2]); };
const unit = (v: number[]): V3 => { const l = Math.hypot(...v) || 1; return v.map(q => q / l) as V3; };
const turned = (tris: number[]) => tris.map((_, i) => tris[i % 3 === 0 ? i : i % 3 === 1 ? i + 1 : i - 1]);
/** Above 0 where a triangle's front lies on the side its normals point to. */
function facing([a, b, c]: V3[], n: V3[]): number {
  const e = b.map((v, k) => v - a[k]), f = c.map((v, k) => v - a[k]), out = [0, 1, 2].map(k => n[0][k] + n[1][k] + n[2][k]);
  return (e[1] * f[2] - e[2] * f[1]) * out[0] + (e[2] * f[0] - e[0] * f[2]) * out[1] + (e[0] * f[1] - e[1] * f[0]) * out[2];
}
class Bed {
  /** `bark` 0: the leaves take the colour of the plant they are drawn for. */
  constructor(private readonly bark = 1) {}
  readonly m: IndexedMesh = { positions: [], normals: [], colours: [], bark: [], uvs: [], index: [] };
  /** `both`: seen from either side. Everything else is drawn from the side its light normal points to, so the back of a bush costs nothing. */
  private put(p: V3[], n: V3[], c: V3[], uv: [number, number][], tris: number[], both = false): void {
    ({ p, uv } = trimmed(p, uv));
    tris = both ? [...tris, ...turned(tris)] : tris.flatMap((_, i) => { if (i % 3) return []; const t = tris.slice(i, i + 3); return facing(t.map(k => p[k]), t.map(k => n[k])) < 0 ? turned(t) : t; });
    const at = this.m.positions.length / 3; p.forEach((q, i) => { this.m.positions.push(...q); this.m.normals.push(...unit(n[i])); this.m.colours.push(...c[i]); this.m.bark.push(this.bark); this.m.uvs.push(...uv[i]); });
    for (const t of tris) this.m.index.push(at + t);
  }
  /** What our own model has besides leaves: pots, soil, edges, stems. */
  hard(id: GreenModelId, lo: boolean): this {
    const g = greenModel(id, lo), own = ['#a8aaa6', '#4a4e52', '#b8683f', '#5b4636', '#a7aaa8', '#8d7355', '#6d5a45'].map(lin);
    for (let i = 0; i < g.positions.length; i += 9) {
      const c = [0, 1, 2].map(q => g.colours[i + q]); if (!own.some(o => o.every((v, q) => Math.abs(v - c[q]) < 1e-3))) continue;
      const at = (a: Float32Array) => [0, 3, 6].map(o => [a[i + o], a[i + o + 1], a[i + o + 2]] as V3); this.put(at(g.positions), at(g.normals), at(g.colours), [[WHITE_UV, WHITE_UV], [WHITE_UV, WHITE_UV], [WHITE_UV, WHITE_UV]], [0, 1, 2]);
    }
    return this;
  }
  /** Our own mound's flower faces: they take the bed's colour, which the kit's painted flowers cannot. */
  faces(lod: 'near' | 'mid'): this {
    const g = plantMesh('flower', lod);
    for (let i = 0; i < g.bark.length; i += 3) {
      if (g.bark[i] > 0.5) continue;
      const at = (a: Float32Array) => [0, 3, 6].map(o => [a[3 * i + o], a[3 * i + o + 1], a[3 * i + o + 2]] as V3), first = this.m.bark.length;
      this.put(at(g.positions).map(p => [p[0] * 1.14, p[1] * 1.14, p[2] * 1.12] as V3), at(g.normals), at(g.colours), [[WHITE_UV, WHITE_UV], [WHITE_UV, WHITE_UV], [WHITE_UV, WHITE_UV]], [0, 1, 2]);
      this.m.bark.fill(0, first);
    }
    return this;
  }
  /** One card. `own`: how far it keeps its own colour instead of its instance's. */
  card(p: V3[], n: V3, c: V3, uv: [number, number][], own: number): this {
    const first = this.m.bark.length; this.put(p, p.map(() => n), p.map(() => c), uv, [0, 1, 2, 0, 2, 3]); this.m.bark.fill(own, first); return this;
  }
  /** A dark body behind the leaves; `leaves`: itself covered in them, so a gap between the cards is no hole, and standing on the ground as wide as it is, not on a point. */
  core(at: V3, r: V3, green: string, dark = 0.3, sides = 8, leaves: Sprig | null = null): this {
    const base = (this.bark ? lin(green) : [1, 1, 1]).map(v => v * dark) as V3, rings = [-0.9, -0.3, 0.4, 0.95], p: V3[] = [], n: V3[] = [], tris: number[] = [];
    rings.forEach(h => { for (let k = 0; k < sides; k++) { const a = k / sides * Math.PI * 2, w = leaves && h < 0 ? 0.95 : Math.sqrt(1 - h * h); p.push([at[0] + Math.cos(a) * w * r[0], Math.max(0.03, at[1] + Math.sin(a) * w * r[1]), Math.max(0.03, at[2] + h * r[2])]); n.push([Math.cos(a) * w, Math.sin(a) * w, h + 0.3]); } });
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < sides; k++) { const a = i * sides + k, b = i * sides + (k + 1) % sides; tris.push(a, b, b + sides, a, b + sides, a + sides); }
    this.put(p, n, p.map(() => base), p.map((_, i) => (leaves ? inSprig(leaves, i % sides % 2, Math.floor(i / sides) % 2) : [WHITE_UV, WHITE_UV])), tris); return this;
  }
  box(x: number, y: number, z: number, green: string, dark: number): this {
    const c = (this.bark ? lin(green) : [1, 1, 1]).map(v => v * dark) as V3, face = (a: V3, b: V3, d: V3, e: V3, n: V3) => this.put([a, b, d, e], [n, n, n, n], [c, c, c, c], [[WHITE_UV, WHITE_UV], [WHITE_UV, WHITE_UV], [WHITE_UV, WHITE_UV], [WHITE_UV, WHITE_UV]], [0, 1, 2, 0, 2, 3]);
    face([-x, -y, 0], [x, -y, 0], [x, -y, z], [-x, -y, z], [0, -1, 0.3]); face([x, y, 0], [-x, y, 0], [-x, y, z], [x, y, z], [0, 1, 0.3]); face([-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z], [0, 0, 1]);
    face([x, -y, 0], [x, y, 0], [x, y, z], [x, -y, z], [1, 0, 0.3]); face([-x, y, 0], [-x, -y, 0], [-x, -y, z], [-x, y, z], [-1, 0, 0.3]); return this;
  }
  /**
   * The kit's plant with its middle at `at` and half sizes `r`. Each card keeps its shape: only its place is squeezed.
   * `keep`: one card in so many; `card`: its size against the kit's.
   */
  grow(src: Plant, at: V3, r: V3, green: string, o: { keep?: number; card?: number; wall?: boolean; turn?: number } = {}): this {
    const tint = this.bark ? lin(green) : ([1.25, 1.25, 1.25] as V3), keep = o.keep ?? 1, size = (o.card ?? 1) * Math.cbrt((r[0] / src.half[0]) * (r[1] / src.half[1]) * (r[2] / src.half[2])), ca = Math.cos(o.turn ?? 0), sa = Math.sin(o.turn ?? 0);
    src.cards.forEach((c, i) => {
      // Flowers stay where every second card goes.
      if (c.leaf ? i % keep : i % Math.max(1, Math.round(keep / 2))) return;
      const raw = src.seats[i], d: V3 = [raw[0] * ca - raw[1] * sa, raw[0] * sa + raw[1] * ca, raw[2]];
      if (o.wall && d[1] < -0.25) return;
      const out: V3 = unit(d);
      const mid = d.map((v, q) => at[q] + v * r[q] * 0.94) as V3, up = (d[2] + 1) / 2, near = Math.min(1, Math.hypot(...d));
      const p = c.p.map(v => { const e = v.map((q, k) => (q - c.mid[k]) * size) as V3, w: V3 = [mid[0] + e[0] * ca - e[1] * sa, mid[1] + e[0] * sa + e[1] * ca, Math.max(0.03, mid[2] + e[2])]; if (o.wall) w[1] = Math.max(0.05, w[1]); return w; });
      const tone = (0.55 + 0.6 * up) * (0.6 + 0.45 * near) * (0.9 + 0.2 * ((i * 0.618) % 1)), col: V3 = c.leaf ? [tint[0] * tone * (0.92 + 0.14 * up), tint[1] * tone, tint[2] * tone * (1.05 - 0.2 * up)] : [1, 1, 1];
      this.put(p, p.map(() => (c.leaf ? [out[0], out[1], out[2] + 0.35] : [out[0], out[1], out[2] + 0.6])), p.map(() => col), c.uv, c.tris);
    });
    return this;
  }
  /**
   * Leaves against a wall round `at` (+y off the wall), half as wide and high as `r`: a leafy body, and sprigs that lie nearly
   * flat over it and past its rim, so that pieces side by side close into one mass. Never the kit's bush here: its few level
   * branches make each piece a little tree on a shelf, with bare wall round it.
   */
  wall(at: V3, r: number, deep: number, green: string, count: number, size: number, seed: number, foot = -Infinity, kinds: readonly Sprig[] = ['lobed', 'broad', 'small']): this {
    const tint = lin(green).map((v, k) => v * SUNLIT[k]) as V3; let s0 = 131 + seed * 977; const rnd = () => { s0 = (Math.imul(s0, 1664525) + 1013904223) >>> 0; return s0 / 2 ** 32; };
    for (let i = 0; i < count; i++) {
      const q = Math.sqrt((i + 0.4) / count), a = i * 2.39996 + seed + rnd() * 0.6, x = Math.cos(a) * q, z = Math.sin(a) * q, off = deep * (0.25 + 0.75 * Math.sqrt(1 - q * q)) * (0.6 + 0.6 * rnd());
      const out = unit([x * 0.7 + (rnd() - 0.5) * 0.7, 1, z * 0.4 + 0.25 + (rnd() - 0.5) * 0.7]), u = unit([out[1], -out[0], 0]), v: V3 = [out[1] * u[2] - out[2] * u[1], out[2] * u[0] - out[0] * u[2], out[0] * u[1] - out[1] * u[0]], s = size * (0.65 + 0.7 * rnd()), spin = rnd() * 6.28;
      // Light where it stands out and near the top, dark in the depth.
      const tone = (0.36 + 0.8 * off / deep + 0.16 * z) * (0.85 + 0.3 * rnd()), warm = 0.94 + 0.12 * rnd();
      const corner = (p: number, w: number): V3 => { const c = p * Math.cos(spin) - w * Math.sin(spin), d = p * Math.sin(spin) + w * Math.cos(spin); return [at[0] + x * r + s * (u[0] * c + v[0] * d), Math.max(0.02, at[1] + off + s * (u[1] * c + v[1] * d)), Math.max(foot, at[2] + z * r + s * (u[2] * c + v[2] * d))]; };
      this.card([corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], unit([out[0], out[1], out[2] + 0.35]), [tint[0] * tone * warm, tint[1] * tone, tint[2] * tone * (2 - warm)], sprigUv(kinds[i % kinds.length]), 1);
    }
    return this;
  }
  /**
   * A clipped hedge, half sizes x, y and height z: a closed skin of small leaves with cards of the same leaves lying on it, so
   * that its faces are flat and its edges soft. `metres`: what one unit of each axis is where the hedge stands, so that the
   * leaves keep their own shape and size there. `size`: half a card's width, metres.
   */
  clipped(x: number, y: number, z: number, count: number, size: number, green: string, metres: V3 = [1, 1, 1]): this {
    const tint = (this.bark ? lin(green) : [1, 1, 1]).map((v, k) => v * SUNLIT[k] * 1.4) as V3, faces: { n: V3; u: V3; v: V3; at: V3; w: number; h: number }[] = [], long = (d: V3) => Math.hypot(d[0] * metres[0], d[1] * metres[1], d[2] * metres[2]);
    for (const s of [-1, 1]) { faces.push({ n: [0, s, 0], u: [1, 0, 0], v: [0, 0, 1], at: [0, s * y, z / 2], w: x, h: z / 2 }); faces.push({ n: [s, 0, 0], u: [0, 1, 0], v: [0, 0, 1], at: [s * x, 0, z / 2], w: y, h: z / 2 }); }
    faces.push({ n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0], at: [0, 0, z], w: x, h: y });
    const wide = (f: typeof faces[0]) => f.w * long(f.u), high = (f: typeof faces[0]) => f.h * long(f.v), area = faces.reduce((a, f) => a + wide(f) * high(f), 0); let seed = 91; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
    // Lighter towards the top, where the light falls in; shade at the foot.
    const lit = (f: typeof faces[0], up: number) => (f.n[2] > 0 ? 1 : 0.68 + 0.36 * Math.min(1, Math.max(0, up)) ** 0.7);
    for (const f of faces) {
      const across = Math.max(1, Math.round(2 * wide(f) / (size * 2.6))), up = Math.max(1, Math.round(2 * high(f) / (size * 2.6)));
      for (let i = 0; i < across; i++) for (let j = 0; j < up; j++) {
        const spot = (a: number, b: number): V3 => [0, 1, 2].map(k => f.at[k] + f.u[k] * f.w * (a / across * 2 - 1) + f.v[k] * f.h * (b / up * 2 - 1)) as V3, p = [spot(i, j), spot(i + 1, j), spot(i + 1, j + 1), spot(i, j + 1)], turn = Math.floor(rnd() * 4), square = [[0, 1], [1, 1], [1, 0], [0, 0]];
        this.put(p, Array(4).fill([f.n[0], f.n[1], f.n[2] + 0.35]), p.map(q => { const t = 0.72 * lit(f, q[2] / z); return [tint[0] * t, tint[1] * t, tint[2] * t] as V3; }), p.map((_, k) => inSprig('small', square[(k + turn) % 4][0], square[(k + turn) % 4][1])), [0, 1, 2, 0, 2, 3]);
      }
      for (let i = 0, n = Math.round(count * wide(f) * high(f) / area); i < n; i++) {
        const a = ((i + 0.5) / n) * 2 - 1, b = ((i * 0.61803 + 0.3) % 1) * 2 - 1, turn = rnd() * 6.28, s = size * (0.75 + 0.5 * rnd()), ca = Math.cos(turn), sa = Math.sin(turn), tipU = (rnd() - 0.5) * 0.5, tipV = (rnd() - 0.5) * 0.5, lift = 0.012 + 0.022 * rnd();
        const at = [0, 1, 2].map(k => f.at[k] + f.u[k] * a * (f.w - 0.35 * size / long(f.u)) + f.v[k] * b * (f.h - 0.35 * size / long(f.v)) + f.n[k] * lift / metres[k]) as V3;
        const corner = (i: number, j: number): V3 => { const p = i * ca - j * sa, q = i * sa + j * ca, w = [0, 1, 2].map(k => at[k] + s * (f.u[k] * p + f.v[k] * q + f.n[k] * (p * tipU + q * tipV)) / metres[k]); return [w[0], w[1], Math.max(0.02, w[2])]; };
        const tone = lit(f, at[2] / z) * (0.86 + 0.24 * rnd()), warm = 0.95 + 0.1 * rnd(), c = [tint[0] * tone * warm, tint[1] * tone, tint[2] * tone * (2 - warm)] as V3;
        this.put([corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], Array(4).fill([f.n[0] + f.u[0] * tipU, f.n[1] + f.u[1] * tipU, f.n[2] + 0.35 + f.v[2] * tipV * 0.5]), [c, c, c, c], sprigUv('small'), [0, 1, 2, 0, 2, 3]);
      }
    }
    return this;
  }
  /** A picture card at `at` facing `out`, its picture's up along `up` as far as it goes; w, h half sizes in metres, `m` metres per unit. */
  pic(id: keyof typeof PHOTO, at: V3, out: V3, up: V3, w: number, h: number, light: number, own: number, m: V3, warm = 1, normal: V3 = out): this {
    const n = unit(out), d = up[0] * n[0] + up[1] * n[1] + up[2] * n[2], v = unit(up.map((q, k) => q - n[k] * d)), u: V3 = [v[1] * n[2] - v[2] * n[1], v[2] * n[0] - v[0] * n[2], v[0] * n[1] - v[1] * n[0]], c = (a: number, b: number) => [0, 1, 2].map(k => at[k] + (u[k] * a * w + v[k] * b * h) / m[k]) as V3;
    return this.card([c(-1, -1), c(1, -1), c(1, 1), c(-1, 1)], unit(normal), [light * warm, light, light * (own ? 2 - warm : warm)], photoUv(id), own);
  }
  /** TRIAL hedges in a box of half sizes x, y, height z. */
  photoHedge(x: number, y: number, z: number, m: V3, kind: string): this {
    let seed = 91; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; }, G = 1.2;
    if (kind === 'C') {
      // Three clipped balls in a row, as in many terrace planters.
      const R = 0.205, zc = 0.2;
      for (const cx of [-0.3, 0, 0.3]) {
        const at = (th: number, ph: number, k = 1): V3 => [(cx + Math.cos(th) * Math.cos(ph) * R * k) / m[0], Math.sin(th) * Math.cos(ph) * R * k / m[1], Math.max(0, zc + Math.sin(ph) * R * k) / m[2]], N = 8, rows = [-0.9, -0.2, 0.5, 1.1, 1.5];
        for (let q = 0; q + 1 < rows.length; q++) for (let k = 0; k < N; k++) { const a = k / N * 6.2832, b = (k + 1) / N * 6.2832, p = [at(a, rows[q], 0.95), at(b, rows[q], 0.95), at(b, rows[q + 1], 0.95), at(a, rows[q + 1], 0.95)], u = k % 2 * 0.5, mid = (a + b) / 2, pm = (rows[q] + rows[q + 1]) / 2, nn: V3 = [Math.cos(mid) * Math.cos(pm), Math.sin(mid) * Math.cos(pm), Math.sin(pm) + 0.2]; this.put(p, [nn, nn, nn, nn], p.map(v => { const t = G * (0.4 + 0.45 * v[2] * m[2] / 0.4); return [t, t, t]; }), photoUv('mass', u, u + 0.5, q % 2 * 0.5, q % 2 * 0.5 + 0.5), [0, 1, 2, 0, 2, 3]); this.m.bark.fill(1, this.m.bark.length - 4); }
        for (let i = 0, n = 52; i < n; i++) { const zz = 1 - 1.5 * (i + 0.5) / n, a = i * 2.39996 + cx * 5, ph = Math.asin(zz), nn: V3 = [Math.cos(a) * Math.cos(ph), Math.sin(a) * Math.cos(ph), zz], light = G * (0.72 + 0.42 * zz) * (0.85 + 0.3 * rnd()), s = 0.05 + 0.014 * rnd(); this.pic('tuft', at(a, ph, 1), [nn[0] + (rnd() - 0.5) * 0.5, nn[1] + (rnd() - 0.5) * 0.5, nn[2] + 0.1 + (rnd() - 0.5) * 0.4], [rnd() - 0.5, rnd() - 0.5, 1], s, s, light, 1, m, 0.95 + 0.1 * rnd(), [nn[0], nn[1], nn[2] + 0.25]); }
      }
      return this;
    }
    const over = 0.012, hx = x + over / m[0], hy = y + over / m[1], hz = z + 0.02 + over / m[2], leaf = kind === 'C' ? 0.34 : 0.2, bev = (kind === 'C' ? 0.075 : 0.03);
    // Body: a box with bevelled edges, covered in leaves; dark at the foot.
    const ring = (dx: number, h: number): V3[] => { const a = hx - dx / m[0], b = hy - dx / m[1], q = bev / m[0], r = bev / m[1]; return [[-a + q, -b, h], [a - q, -b, h], [a, -b + r, h], [a, b - r, h], [a - q, b, h], [-a + q, b, h], [-a, b - r, h], [-a, -b + r, h]]; };
    const rows: [number, number][] = [[0, 0], [0, hz * 0.5], [0, hz - bev / m[2]], [bev, hz]];
    // Each strip takes as much of the picture as it is high, going on where the one below ended.
    const band = (z0: number, z1: number, r: number, q: number): [number, number] => { const high = Math.min(1, (r === 2 ? bev * 1.4 : (z1 - z0) * m[2]) / leaf), top = r === 0 ? 1 - high : r === 1 ? Math.max(0, 1 - high - Math.min(1, (rows[1][1] - rows[0][1]) * m[2] / leaf)) : 0; return [top + 0 * q, top + high]; };
    for (let r = 0; r + 1 < rows.length; r++) for (let k = 0; k < 8; k++) {
      const lo = ring(...rows[r]), hi = ring(...rows[r + 1]), j = (k + 1) % 8, mid = [0, 1].map(q => (lo[k][q] + lo[j][q]) / 2 * m[q]), long = Math.hypot((lo[j][0] - lo[k][0]) * m[0], (lo[j][1] - lo[k][1]) * m[1]), across = Math.max(1, Math.round(long / leaf));
      const face = k % 2 ? [mid[0], mid[1]] : k === 0 ? [0, -1] : k === 2 ? [1, 0] : k === 4 ? [0, 1] : [-1, 0], n = unit([face[0], face[1], r === 2 ? 1 : 0.25]), part = Math.min(1, long / across / leaf);
      for (let q = 0; q < across; q++) { const at = (a: V3, b: V3, t: number) => a.map((v, i) => v + (b[i] - v) * t) as V3, sh = (h: number) => G * (0.42 + 0.42 * h / hz), o = 0.5 * (1 - part), p = [at(lo[k], lo[j], q / across), at(lo[k], lo[j], (q + 1) / across), at(hi[k], hi[j], (q + 1) / across), at(hi[k], hi[j], q / across)];
        this.put(p, [n, n, n, n], p.map(v => [sh(v[2]), sh(v[2]), sh(v[2])]), photoUv('mass', o, 1 - o, ...band(rows[r][1], rows[r + 1][1], r, q + k)), [0, 1, 2, 0, 2, 3]); this.m.bark.fill(1, this.m.bark.length - 4); }
    }
    const nx = Math.max(1, Math.round(2 * hx * m[0] / leaf)), ny = Math.max(1, Math.round(2 * hy * m[1] / leaf)), ex = hx - bev * 0.8 / m[0], ey = hy - bev * 0.8 / m[1];
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const c = (a: number, b: number): V3 => [ex * (2 * a / nx - 1), ey * (2 * b / ny - 1), hz], g = G * 0.95; this.put([c(i, j), c(i + 1, j), c(i + 1, j + 1), c(i, j + 1)], Array(4).fill([0, 0, 1]), Array(4).fill([g, g, g]), photoUv('mass'), [0, 1, 2, 0, 2, 3]); this.m.bark.fill(1, this.m.bark.length - 4); }
    if (kind === 'C') return this;
    const X = 2 * hx * m[0], Y = 2 * hy * m[1], Z = hz * m[2], sides: { n: V3; u: V3; at: V3; w: number; h: number }[] = [{ n: [0, 1, 0], u: [1, 0, 0], at: [0, hy, 0], w: X, h: Z }, { n: [0, -1, 0], u: [1, 0, 0], at: [0, -hy, 0], w: X, h: Z }, { n: [1, 0, 0], u: [0, 1, 0], at: [hx, 0, 0], w: Y, h: Z }, { n: [-1, 0, 0], u: [0, 1, 0], at: [-hx, 0, 0], w: Y, h: Z }];
    const A = kind === 'A', per = A ? 0.0085 : 0.0085;
    for (const f of sides) for (let i = 0, n = Math.round(f.w * f.h / per); i < n; i++) {
      const a = (A ? (i + 0.5) / n - 0.5 : rnd() - 0.5) * f.w * 0.98, h = ((i * 0.618) % 1) * f.h * 0.96 + (A ? 0.02 : -0.02), t = h / f.h, at = [0, 1, 2].map(k => f.at[k] + (f.u[k] * a + f.n[k] * 0.015) / m[k] + (k === 2 ? h / m[2] : 0)) as V3, light = G * (0.55 + 0.45 * t) * (0.85 + 0.3 * rnd()), warm = 0.94 + 0.12 * rnd(), sl = (rnd() - 0.5) * 0.9, out: V3 = [f.n[0] + f.u[0] * sl, f.n[1] + f.u[1] * sl, A ? 0.1 + 0.5 * rnd() : -0.35 * rnd()], nm: V3 = [f.n[0], f.n[1], 0.35 + 0.5 * t];
      if (A) this.pic('tuft', at, out, [rnd() - 0.5, rnd() - 0.5, rnd() - 0.3], 0.062 + 0.02 * rnd(), 0.062 + 0.02 * rnd(), light, 1, m, warm, nm); else this.pic('shoot', [at[0], at[1], at[2] + 0.06 / m[2]], out, [f.n[0] * 0.5 + f.u[0] * sl * 1.6, f.n[1] * 0.5 + f.u[1] * sl * 1.6, 1], 0.036, 0.055 + 0.035 * rnd(), light * (0.8 + 0.3 * rnd()), 1, m, warm, nm);
    }
    for (let i = 0, n = Math.round(X * Y / (A ? 0.012 : 0.0065)); i < n; i++) {
      const at: V3 = [hx * 0.98 * (2 * ((i + 0.5) / n) - 1), hy * 0.96 * (2 * ((i * 0.618) % 1) - 1), hz], light = G * (1 + 0.4 * rnd()), warm = 0.95 + 0.14 * rnd(), a = rnd() * 6.28;
      if (A) this.pic('tuft', [at[0], at[1], at[2] + 0.012 / m[2]], [Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.9], [Math.sin(a), Math.cos(a), 0.4], 0.065 + 0.02 * rnd(), 0.065 + 0.02 * rnd(), light, 1, m, warm, [0, 0, 1]);
      else for (const s of [1, -1]) this.pic('shoot', [at[0], at[1], at[2] + (0.025 + 0.035 * rnd()) / m[2]], [Math.cos(a) * s, Math.sin(a) * s, 0], [(rnd() - 0.5) * 1.5, (rnd() - 0.5) * 1.5, 1], 0.034, 0.05 + 0.035 * rnd(), light * 0.92, 1, m, warm, [0, 0, 1]);
    }
    return this;
  }
  /** Grass in its own colours, foot on z. */
  blades(src: Plant, at: V3, wide: number, high: number, keep = 1): this {
    const foot = src.mid[2] - src.half[2];
    src.cards.forEach((c, i) => { if (i % keep) return; const p = c.p.map(v => [at[0] + (v[0] - src.mid[0]) / src.half[0] * wide, at[1] + (v[1] - src.mid[1]) / src.half[1] * wide, at[2] + (v[2] - foot) / (2 * src.half[2]) * high] as V3);
      this.put(p, p.map(() => [0, 0.3, 1]), p.map(v => (c.colour ?? [0.3, 0.5, 0.1]).map(q => q * (0.6 + 0.6 * Math.min(1, (v[2] - at[2]) / high))) as V3), c.uv, c.tris, true); });
    return this;
  }
}

/** Leaves in the sun as on the street photos: lighter and greyer than a plant's own green alone comes out under the game's light. */
const SUNLIT: V3 = [1.36, 1.3, 1.65];
/** Climbers and shrubs against a wall: deep, middle, light. */
const WALL_GREENS = ['#5f8745', '#71964c', '#86a355'] as const;
/** `k`: how many cards go: all near, few and large far off. */
const BUILD: Partial<Record<GreenModelId, (b: Bed, lo: boolean) => void>> = {
  hedge: (b, lo) => { b.box(0.98, 0.23, 1.16, HEDGE, 0.4).clipped(1.0, 0.25, 1.18, lo ? 60 : 420, lo ? 0.22 : 0.11, HEDGE); },
  'shrub-wall': (b, lo) => { b.hard('shrub-wall', lo); [[-0.55, 0.2, 0.26], [-0.1, 0.28, 0.3], [0.25, 0.32, 0.3], [0.6, 0.18, 0.24]].forEach(([x, z, r], i) => b.core([x, 0.2, z], [r * 0.9, 0.16, r * 0.9], WALL_GREENS[i % 3], 0.55, lo ? 5 : 7, 'lobed').wall([x, 0.2, z], r, 0.24, WALL_GREENS[i % 3], lo ? 4 : 14, lo ? 0.24 : 0.15, i, 0.06)); },
  'shrub-tall': (b, lo) => { b.hard('shrub-tall', lo); [[-0.12, 0.42, 0.28], [0.16, 0.72, 0.32], [-0.16, 1.05, 0.34], [0.14, 1.36, 0.3]].forEach(([x, z, r], i) => b.core([x, 0.22, z], [r * 0.9, 0.16, r * 0.9], WALL_GREENS[i % 2], 0.55, lo ? 5 : 7, 'lobed').wall([x, 0.22, z], r, 0.26, WALL_GREENS[i % 2], lo ? 3 : 12, lo ? 0.28 : 0.18, i, 0.06)); },
  'shrub-big': (b, lo) => { for (const [x, y, z, r, g] of [[-0.5, 0.05, 0.62, 0.74, GREEN.lime], [0.45, -0.1, 0.72, 0.8, GREEN.mid]] as const) b.core([x, y, z * 0.95], [r * 0.7, r * 0.65, r * 0.65], g).grow(BUSH, [x, y, z], [r, r * 0.92, r * 0.88], g, { keep: lo ? 9 : 1, card: lo ? 2.2 : 1, turn: x }); },
  'pot-flowers': (b, lo) => { b.hard('pot-flowers', lo).core([0, 0.24, 0.38], [0.17, 0.15, 0.14], GREEN.lime).grow(FLOWERING, [0, 0.25, 0.44], [0.27, 0.24, 0.22], GREEN.lime, { keep: lo ? 10 : 3, card: lo ? 2.2 : 1.4 }); },
  'pot-tree': (b, lo) => { b.hard('pot-tree', lo).core([0.02, 0.32, 1.6], [0.3, 0.22, 0.42], GREEN.deep).grow(BUSH, [0.02, 0.33, 1.62], [0.48, 0.36, 0.64], GREEN.deep, { keep: lo ? 8 : 1, card: lo ? 2 : 1 }); },
  'pot-bamboo': (b, lo) => { b.hard('pot-bamboo', lo).blades(BLADES, [0, 0.29, 0.38], 0.34, 1.25, lo ? 2 : 1).grow(BUSH, [0, 0.3, 1.05], [0.36, 0.28, 0.6], GREEN.lime, { keep: lo ? 14 : 4, card: lo ? 2 : 1.1 }); },
  'grass-plume': (b, lo) => { b.blades(GRASS, [0, 0.35, 0], 0.5, 1.2, lo ? 3 : 1); },
  'climber-up': (b, lo) => climb(b, lo, false), 'climber-rose': (b, lo) => climb(b, lo, true),
  // Along the wall over the ground floor's windows, hanging down at both ends (5 m), as our own.
  climber: (b, lo) => {
    b.hard('climber', lo);
    for (let i = 0; i < 11; i++) {
      const x = -2.3 + i * 0.46, end = Math.abs(x) > 1.7, z = 2.92 + 0.1 * Math.sin(x * 3), low = end ? 0.62 : 0.3 + 0.1 * (i % 3), g = WALL_GREENS[i % 2];
      for (let q = 0; q < (end ? 2 : 1); q++) b.core([x, 0.22, z - low * 0.4 - q * 0.45], [0.26, 0.09, 0.27], g, 0.55, lo ? 4 : 5, 'lobed').wall([x, 0.26, z - low * 0.4 - q * 0.45], 0.32 - 0.06 * q, 0.2, g, lo ? 3 : 10, lo ? 0.3 : 0.19, i + 5 * q);
    }
  },
  bed: (b, lo) => { b.hard('bed', lo); for (let i = 0; i < 7; i++) { const x = -1.5 + i * 0.5, y = i % 2 ? 0.35 : -0.35; b.grow(i % 3 ? BUSH : FLOWERING, [x, y, 0.32], [0.48, 0.44, 0.3], i % 2 ? GREEN.mid : GREEN.deep, { keep: lo ? 12 : 4, card: lo ? 2.2 : 1.4, turn: i }); } },
};
/** Up the wall between two windows and wide above them, as our own (frontGreens/models.ts upTheWall). `roses`: in flower. */
function climb(b: Bed, lo: boolean, roses: boolean): void {
  b.hard('climber-up', lo);
  const piece = (x: number, z: number, r: number, i: number) => { const g = WALL_GREENS[i % 3 === 2 ? 1 : 0]; b.core([x, 0.04, z], [r * 0.85, 0.1, r * 0.9], g, 0.55, lo ? 4 : 7, 'lobed').wall([x, 0.08, z], r, 0.24, g, lo ? 3 : 12, lo ? 0.3 : 0.19, i, 0.02); };
  for (let i = 0; i < 7; i++) piece(Math.sin(i * 1.9) * 0.1, 0.26 + i * 0.38, 0.24 + 0.035 * i, i);
  [[-0.52, 2.5, 0.34], [0.54, 2.62, 0.34], [-0.86, 2.36, 0.24], [0.88, 2.5, 0.24]].forEach(([x, z, r], i) => piece(x, z, r, i + 7));
  if (!roses) return;
  let seed = 23; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; }, pink = lin('#d98a9c');
  for (let i = 0, n = lo ? 8 : 26; i < n; i++) {
    const z = 0.7 + 2.1 * ((i + 0.5) / n), wide = z > 2.2 ? 0.8 : 0.26, x = (((i * 0.618) % 1) * 2 - 1) * wide, s = (lo ? 0.09 : 0.055) * (0.8 + 0.4 * rnd()), k = 0.9 + 0.25 * rnd(), y = 0.36;
    b.card([[x + s, y, z - s], [x - s, y, z - s], [x - s, y + 0.02, z + s], [x + s, y + 0.02, z + s]], [0, 1, 0.3], [pink[0] * k, pink[1] * k, pink[2] * k], sprigUv(i % 3 ? 'single' : 'blossom'), 1);
  }
}

/** TRIAL window boxes: A geraniums on stems, B flowers trailing over the front, C a neat mound with large heads. */
function photoBox(kind: string): Bed {
  const b = new Bed(1), M: V3 = [1, 1, 1]; let seed = 7; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
  const leafy = (n: number, z0: number, z1: number, y: number, r: number, wide = 0.45) => { for (let i = 0; i < n; i++) { const t = (i * 0.618) % 1, x = wide * (2 * ((i + 0.5) / n) - 1), z = z0 + (z1 - z0) * t; b.pic('geran', [x, y - 0.1 * t + 0.03 * rnd(), z], [(rnd() - 0.5) * 0.6, 1, 0.3 + 0.6 * t], [rnd() - 0.5, 0, 1], r * (0.85 + 0.3 * rnd()), r * (0.85 + 0.3 * rnd()), 0.72 * (0.55 + 0.6 * t), 1, M, 1, [0, 0.8, 0.6]); } };
  if (kind === 'B') {
    leafy(34, -0.2, 0.14, 0.045, 0.075, 0.45);
    for (let i = 0; i < 105; i++) { const t = (i * 0.618) % 1, x = 0.5 * (2 * ((i + 0.5) / 105) - 1) + 0.03 * (rnd() - 0.5), low = -0.27 + 0.09 * Math.sin(x * 11 + 1) + 0.04 * Math.sin(x * 29), z = low + (0.19 - low) * t, r = 0.03 + 0.008 * rnd(); b.pic('single', [x, 0.075 - 0.13 * t * t + 0.03 * rnd(), z], [(rnd() - 0.5) * 0.8, 1, 0.2 + 0.9 * t * t], [rnd() - 0.5, 0, 1], r, r, 0.85 + 0.45 * t * rnd() + 0.1, i % 5 === 2 ? 0.45 : 0, M, 1, [0, 0.7, 0.7]); }
    return b;
  }
  const C = kind === 'C';
  leafy(C ? 26 : 34, C ? -0.02 : -0.05, C ? 0.15 : 0.14, 0.03, C ? 0.09 : 0.075, C ? 0.4 : 0.46);
  for (let i = 0, n = C ? 26 : 58; i < n; i++) {
    // Heads stand over the leaves on their stems and lean out at both ends.
    const s = 2 * ((i + 0.5) / n) - 1, t = (i * 0.618) % 1, x = (C ? 0.43 : 0.53) * s + (C ? 0 : 0.05 * (rnd() - 0.5)), z = C ? 0.1 + 0.16 * t * (1 - 0.35 * s * s) : 0.03 + 0.24 * t * (1 - 0.5 * s * s) + 0.03 * rnd(), y = 0.1 - 0.2 * t + (C ? 0.02 : 0.04 * rnd()), r = C ? 0.058 : 0.03 + 0.024 * rnd();
    b.pic(i % 2 ? 'head' : 'head2', [x, y, z], [(rnd() - 0.5) * 0.7, 1, 0.35], [(rnd() - 0.5) * 0.5, 0, 1], r * 1.22, r * 0.9, 1.15 + 0.3 * rnd(), i % 9 === 4 ? 0.2 : 0, M, 1, [0, 0.6, 0.8]);
    if (!C && t > 0.35) b.card([[x - 0.002, y - 0.01, z - 0.12], [x + 0.002, y - 0.01, z - 0.12], [x + 0.002, y - 0.01, z - 0.02], [x - 0.002, y - 0.01, z - 0.02]], [0, 1, 0.3], lin('#6f8a4a'), [[WHITE_UV, WHITE_UV], [WHITE_UV, WHITE_UV], [WHITE_UV, WHITE_UV], [WHITE_UV, WHITE_UV]], 1);
  }
  return b;
}

/** One of the kit's five-petalled flowers, the pale one (its yellow heart stays): `size` half its width. */
const PALE = [0.006, 0.005, 0.462, 0.445];
/** The plants of a window box: 1 wide, hanging over its front edge. x along the wall, y out, z up, from the middle of the lower front edge. */
function windowBox(): Bed {
  if (TRIAL) return photoBox(TRIAL);
  const b = new Bed(1); let seed = 7; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
  /** A place on the plants' round front, `t` from its hanging foot (below 0) over the front to the top (1.5). */
  const at = (x: number, t: number, r: number): V3 => [x, -0.11 + Math.cos(t) * r, 0.13 + Math.sin(t) * r];
  /** A card there, square to the front but for a tip of up to `loose`. */
  const card = (x: number, t: number, r: number, s: number, loose: number) => {
    const out = unit([(rnd() - 0.5) * loose, Math.cos(t) + (rnd() - 0.5) * loose, Math.sin(t) + 0.15 + (rnd() - 0.5) * loose]), u = unit([out[1], -out[0], 0]), v: V3 = [out[1] * u[2] - out[2] * u[1], out[2] * u[0] - out[0] * u[2], out[0] * u[1] - out[1] * u[0]], turn = rnd() * 6.28, m = at(x, t, r);
    const corner = (p: number, q: number): V3 => { const c = p * Math.cos(turn) - q * Math.sin(turn), d = p * Math.sin(turn) + q * Math.cos(turn); return [0, 1, 2].map(k => m[k] + s * (u[k] * c + v[k] * d)) as V3; };
    return { p: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], out };
  };
  // The dark inside, seen only between the leaves.
  for (const [t0, t1] of [[-0.6, 0.5], [0.5, 1.5]]) b.card([at(-0.45, t0, 0.09), at(0.45, t0, 0.09), at(0.45, t1, 0.09), at(-0.45, t1, 0.09)], [0, Math.cos((t0 + t1) / 2), Math.sin((t0 + t1) / 2)], lin(GREEN.deep).map(v => v * 0.45) as V3, [[WHITE_UV, WHITE_UV], [WHITE_UV, WHITE_UV], [WHITE_UV, WHITE_UV], [WHITE_UV, WHITE_UV]], 1);
  // Small leaves in a closed mass, thinner and darker where it hangs over the box; geranium heads in loose groups over it.
  const leaves = 44, flowers = 42;
  for (let i = 0; i < leaves; i++) {
    const t = -0.95 + 2.5 * ((i * 0.618) % 1), x = -0.43 + 0.86 * ((i + 0.5) / leaves), swell = 1 + 0.16 * Math.sin(x * 17 + 1) + 0.1 * Math.sin(x * 31), c = card(x, t, (0.1 + 0.05 * rnd()) * swell, (t < -0.5 ? 0.065 : 0.09) + 0.025 * rnd(), 1.3);
    const tone = (1.05 + 0.6 * Math.max(0, Math.sin(t))) * (0.75 + 0.5 * rnd()), g = lin(WALL_GREENS[i % 5 ? i % 2 : 2]).map((v, k) => v * tone * SUNLIT[k]) as V3;
    b.card(c.p, [c.out[0], c.out[1], c.out[2] + 0.3], g, sprigUv(i % 2 ? 'small' : 'lobed'), 1);
  }
  for (let i = 0; i < flowers; i++) {
    // Seven groups, each at its own height, so that green shows between them.
    const group = i % 7, x = -0.4 + 0.8 * ((group + 0.5) / 7) + (rnd() - 0.5) * 0.13, t = -0.15 + 1.35 * ((group * 0.618 + 0.35) % 1) + (rnd() - 0.5) * 0.7, c = card(x, t, 0.155 + 0.03 * rnd(), i % 5 === 4 ? 0.018 : 0.034 + 0.016 * rnd(), 0.7), tone = (1 + 0.35 * rnd()) * (0.9 + 0.2 * Math.sin(t));
    b.card(c.p, [c.out[0], c.out[1], c.out[2] + 0.3], [tone, tone, tone], sprigUv(i % 5 === 4 ? 'single' : 'blossom'), i % 7 === 3 ? 0.35 : 0);
  }
  return b;
}

const meshes = new Map<string, IndexedMesh>(), line = (id: string, now: number, was: number) => console.log(id.padEnd(20), 'triangles', now, 'ours', was);
for (const [id, make] of Object.entries(BUILD)) for (const lo of [false, true]) { const b = new Bed(); make!(b, lo); meshes.set(`${id}/${lo ? 'far' : 'near'}`, b.m); line(`${id}/${lo ? 'far' : 'near'}`, b.m.index.length / 3, greenModel(id as GreenModelId, lo).triangles); }
{ const b = windowBox(); meshes.set('window-box/near', b.m); line('window-box/near', b.m.index.length / 3, 8); }
TUFTS.forEach((id, i) => { for (const lo of [false, true]) {
  const b = new Bed(), g = WALL_GREENS[i >> 1], r = TUFT_R;
  b.core([0, 0.01, 0], [r * 0.85, 0.1, r * 0.85], g, 0.55, lo ? 4 : 7, 'lobed').wall([0, 0.03, 0], r * 1.05, 0.24, g, lo ? 4 : 13, lo ? 0.32 : 0.2, i);
  // A tuft's middle is its origin, so nothing is held above the ground.
  meshes.set(`${id}/${lo ? 'far' : 'near'}`, b.m); line(`${id}/${lo ? 'far' : 'near'}`, b.m.index.length / 3, tuftModel(id, lo).triangles);
} });

// The city's own beds and hedges (planting/plantingModels.ts): 1 wide and 1 high, tinted by the bed. The widest level stays ours.
for (const id of ['bush0', 'bush1', 'mound', 'flower', 'hedge'] as const) for (const lod of ['near', 'mid'] as const) {
  // The leaves of a flowering mound are always green: its colour is the flowers'.
  const b = new Bed(id === 'flower' ? 1 : 0), far = lod === 'mid', t = id === 'bush1' ? 2 : id === 'mound' || id === 'flower' ? 4 : 0;
  if (id === 'hedge' && TRIAL && !far) b.photoHedge(0.5, 0.48, 0.98, [0.95, 0.45, 0.5], TRIAL); else if (id === 'hedge') b.box(0.475, 0.45, 0.94, HEDGE, 0.4).clipped(0.49, 0.47, 0.96, far ? 24 : 150, far ? 0.16 : 0.085, HEDGE, [0.9, 0.5, 0.6]);
  else b.core([0, 0, 0.45], [0.34, 0.34, 0.4], GREEN.mid, 0.34, far ? 5 : 8).grow(BUSH, [0, 0, 0.5], [0.52, 0.52, 0.52], GREEN.mid, { keep: far ? 9 : 4, card: far ? 2.2 : 1.55, turn: t });
  if (id === 'flower') b.faces(lod);
  meshes.set(`plant-${id}/${lod}`, b.m); line(`plant-${id}/${lod}`, b.m.index.length / 3, plantMesh(id, lod).triangles);
}

const W = 1024, H = W / 2, px = Buffer.alloc(W * W * 4);
for (const [name, [cx, cy]] of Object.entries(CELLS)) {
  const raw = TRIAL && name === 'Flowers' ? await sharp('/tmp/w/pc/cell.png').ensureAlpha().resize(H, H).raw().toBuffer() : name === 'Leaves' ? await bedLeaves(H) : await sharp(path.join(values.kit, `${name}.png`)).ensureAlpha().resize(H, H, { fit: 'fill' }).raw().toBuffer(), white = name.includes('Tree');
  for (let y = 0; y < H; y++) for (let x = 0; x < H; x++) for (let q = 0; q < 4; q++) px[4 * ((cy * H + y) * W + cx * H + x) + q] = q < 3 && white ? 255 : raw[4 * (y * H + x) + q];
}
for (let y = W - 6; y < W; y++) for (let x = W - 6; x < W; x++) px.fill(255, 4 * (y * W + x), 4 * (y * W + x) + 4);
fs.mkdirSync(values.out!, { recursive: true });
const pack = encodePack(meshes), image = await sharp(px, { raw: { width: W, height: W, channels: 4 } }).webp({ quality: 82, alphaQuality: 90, exact: true }).toBuffer();
fs.writeFileSync(path.join(values.out!, 'fronts.bin'), pack); fs.writeFileSync(path.join(values.out!, 'fronts.webp'), image);
console.log(`${meshes.size} shapes, ${(pack.length / 1024).toFixed(0)} kB (${(gzipSync(pack).length / 1024).toFixed(0)} kB sent), picture ${(image.length / 1024).toFixed(0)} kB`);
