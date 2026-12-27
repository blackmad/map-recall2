/**
 * Plants from Quaternius' Stylized Nature MegaKit (CC0) for the game (src/canalRecall/freePlants/pack.ts).
 *   node --import tsx scripts/free-plants/build-fronts.ts --kit <glTF folder of the standard kit>
 * Its two bushes, their flowers and its grass make every plant our fronts have. The kit has no hedge and no climber: those
 * are its leaf cards pressed flat along the wall, and photographed leaves over a clipped box (photo-leaves.py). Window boxes and
 * flower pots have photographed geranium leaves and flower heads too. Pots, stone edges and benches stay ours.
 */
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { greenModel, type GreenModelId } from '../../src/canalRecall/frontGreens/models.ts';
import { TUFTS, TUFT_R, tuftModel } from '../../src/canalRecall/frontGreens/tuft.ts';
import { blade, PLANT_MODELS, plantMesh } from '../../src/canalRecall/planting/plantingModels.ts';
import { bedLeaves, SPRIGS, type Sprig } from './bed-leaves.ts';
import { encodePack, FREE_PLANTS_EXTRACT, type IndexedMesh } from '../../src/canalRecall/freePlants/pack.ts';

const { values } = parseArgs({ options: { kit: { type: 'string' }, out: { type: 'string', default: `public/data/extracts/amsterdam/${FREE_PLANTS_EXTRACT}` } } });
if (!values.kit) throw new Error('--kit is needed');
type V3 = [number, number, number];
const lin = (hex: string): V3 => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) as V3;
const GREEN = { mid: '#6f9d48', deep: '#56833f', lime: '#8fb352', vine: '#6b9544' }, WHITE_UV = 0.999;
/** The four cells of the picture: the kit's round leaves, its pointed leaves (both as white shapes, tinted here), the leaves of our beds (bed-leaves.ts) and the photographed hedge leaves and geraniums (photo-leaves.png). */
const CELLS: Record<string, [number, number]> = { Leaves_TwistedTree: [0, 0], Leaves_NormalTree: [1, 0], Leaves: [0, 1], Photo: [1, 1] };
const cellOf = (m: string, u: number, v: number): [number, number] => { const [cx, cy] = CELLS[m], f = (t: number) => 0.004 + 0.992 * (t - Math.floor(t)); return [(cx + f(u)) / 2, (cy + f(v)) / 2]; };

/** One card or blade: what hangs together in the kit's mesh. z up, in the kit's metres. */
interface Card { p: V3[]; n: V3[]; uv: [number, number][]; tris: number[]; mid: V3; colour: V3 | null }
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
      const r = find(i), c = group.get(r) ?? group.set(r, { p: [], n: [], uv: [], tris: [], mid: [0, 0, 0], colour: null }).get(r)!;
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
const BUSH = plant('Bush_Common'), GRASS = plant('Grass_Wispy_Tall'), BLADES = plant('Grass_Common_Tall');
for (const [n, p] of Object.entries({ BUSH, GRASS, BLADES })) console.log(n, p.cards.length, 'cards', p.half.map(v => v.toFixed(2)).join(' '));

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
/** Where each picture lies in photo-leaves.png, as in photo-leaves.py: the closed wall of a hedge, a clump of its leaves, a clump of geranium leaves, two flower heads (white, tinted here). */
const PHOTO = { mass: [0.3, 0, 0.35, 0.35], tuft: [0.65, 0, 0.35, 0.35], geran: [0, 0.6, 0.4, 0.4], head: [0.4, 0.35, 0.3, 0.3], head2: [0.7, 0.35, 0.3, 0.3] } as const;
const photoUv = (id: keyof typeof PHOTO, k0 = 0, k1 = 1, v0 = 0, v1 = 1): [number, number][] => { const [x, y, w, h] = PHOTO[id], e = 0.004; return [[k0, v1], [k1, v1], [k1, v0], [k0, v0]].map(([u, v]) => [(1 + x + e + (w - 2 * e) * u) / 2, (1 + y + e + (h - 2 * e) * v) / 2]); };
const unit = (v: number[]): V3 => { const l = Math.hypot(...v) || 1; return v.map(q => q / l) as V3; };
const turned = (tris: number[]) => tris.map((_, i) => tris[i % 3 === 0 ? i : i % 3 === 1 ? i + 1 : i - 1]);
/** Above 0 where a triangle's front lies on the side its normals point to. */
function facing([a, b, c]: V3[], n: V3[]): number {
  const e = b.map((v, k) => v - a[k]), f = c.map((v, k) => v - a[k]), out = [0, 1, 2].map(k => n[0][k] + n[1][k] + n[2][k]);
  return (e[1] * f[2] - e[2] * f[1]) * out[0] + (e[2] * f[0] - e[0] * f[2]) * out[1] + (e[0] * f[1] - e[1] * f[0]) * out[2];
}
/** The middle of a hedge's five greens (plantingModels.ts), linear: what `own` under 1 is evened out by. */
const HEDGE_MEAN = [0.17, 0.34, 0.08] as const;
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
      if (i % keep) return;
      const raw = src.seats[i], d: V3 = [raw[0] * ca - raw[1] * sa, raw[0] * sa + raw[1] * ca, raw[2]];
      if (o.wall && d[1] < -0.25) return;
      const out: V3 = unit(d);
      const mid = d.map((v, q) => at[q] + v * r[q] * 0.94) as V3, up = (d[2] + 1) / 2, near = Math.min(1, Math.hypot(...d));
      const p = c.p.map(v => { const e = v.map((q, k) => (q - c.mid[k]) * size) as V3, w: V3 = [mid[0] + e[0] * ca - e[1] * sa, mid[1] + e[0] * sa + e[1] * ca, Math.max(0.03, mid[2] + e[2])]; if (o.wall) w[1] = Math.max(0.05, w[1]); return w; });
      const tone = (0.55 + 0.6 * up) * (0.6 + 0.45 * near) * (0.9 + 0.2 * ((i * 0.618) % 1)), col: V3 = [tint[0] * tone * (0.92 + 0.14 * up), tint[1] * tone, tint[2] * tone * (1.05 - 0.2 * up)];
      this.put(p, p.map(() => [out[0], out[1], out[2] + 0.35]), p.map(() => col), c.uv, c.tris);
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
   * Ground cover, 1 wide and `flat` high: leaves on stems that stand up and lean every way, the rim lowest and ragged, the top
   * uneven. Cards are laid out in the plant's real proportions and only then stretched to 1 high, so an instance puts them
   * back as they were; a dome would be pressed into a rug. `size`: half a sprig's width; `fans`: sprigs seen from the side that stand out of the top;
   * `share`: the part of the plant's height that is leaves, below its flowers.
   */
  cover(kinds: readonly Sprig[], count: number, size: number, flat: number, fans: number, own = 0, tint: V3 = [1, 1, 1], share = 1): this {
    let seed = 83; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
    const edge = (a: number) => 0.86 + 0.1 * Math.sin(3 * a + 1) + 0.08 * Math.sin(5 * a), top = (q: number) => flat * (1 - 0.32 * q ** 3), lay = (p: V3[], n: V3, c: V3, uv: [number, number][]) => this.card(p.map(([x, y, z]): V3 => [x, y, Math.max(0.02, (z / flat) * share)]), n, c, uv, own);
    for (let i = 0; i < count; i++) {
      const q = Math.sqrt((i + 0.5) / count), a = i * 2.39996 + rnd() * 0.5, r = 0.5 * q * edge(a), low = q > 0.72 ? 0.14 : 0.4, lift = low + (1 - low) * rnd(), z = top(q) * lift, turn = a + (rnd() - 0.5) * (3.6 - 2.4 * q), tip = 0.3 + 0.55 * rnd() + 0.45 * q ** 2;
      const out: V3 = unit([Math.cos(turn) * tip, Math.sin(turn) * tip, 0.8]), u = unit([out[1], -out[0], 0]), v: V3 = [out[1] * u[2] - out[2] * u[1], out[2] * u[0] - out[0] * u[2], out[0] * u[1] - out[1] * u[0]], s = size * (0.7 + 0.6 * rnd()), spin = rnd() * 6.28, tone = (0.45 + 0.85 * lift) * (0.85 + 0.3 * rnd()), warm = 0.94 + 0.12 * rnd();
      const corner = (p: number, w: number): V3 => { const c = p * Math.cos(spin) - w * Math.sin(spin), d = p * Math.sin(spin) + w * Math.cos(spin); return [Math.cos(a) * r + s * (u[0] * c + v[0] * d), Math.sin(a) * r + s * (u[1] * c + v[1] * d), z + s * (u[2] * c + v[2] * d)]; };
      lay([corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], unit([out[0] * 0.8, out[1] * 0.8, out[2] + 0.2]), [tint[0] * tone * warm, tint[1] * tone, tint[2] * tone * (2 - warm)], sprigUv(kinds[i % kinds.length]));
    }
    for (let i = 0; i < fans; i++) {
      const q = Math.sqrt((i + 0.5) / fans), a = i * 2.39996 + 1, r = 0.46 * q * edge(a), turn = a + (rnd() - 0.5) * 1.8, back = 0.3 + 0.35 * rnd(), high = Math.min(0.3, flat * (0.62 + 0.36 * rnd())), s = high * 0.52, z = top(q) * (0.85 + 0.6 * rnd()) - high * 0.6, side: V3 = [-Math.sin(turn), Math.cos(turn), 0], tone = 0.95 + 0.35 * rnd();
      const at = (k: number, h: number): V3 => [Math.cos(a) * r + side[0] * k * s - Math.cos(turn) * h * back * high, Math.sin(a) * r + side[1] * k * s - Math.sin(turn) * h * back * high, z + h * high];
      const n = unit([Math.cos(turn), Math.sin(turn), 0.55]), lit = (k: number): V3 => [tint[0] * k, tint[1] * k, tint[2] * k];
      const first = this.m.bark.length; this.put([at(-1, 0), at(1, 0), at(1, 1), at(-1, 1)].map(([x, y, w]): V3 => [x, y, Math.max(0.02, (w / flat) * share)]), Array(4).fill(n), [lit(tone * 0.6), lit(tone * 0.6), lit(tone * 1.1), lit(tone * 1.1)], sprigUv(kinds[(i + 1) % kinds.length]), [0, 1, 2, 0, 2, 3]); this.m.bark.fill(own, first);
    }
    return this;
  }
  /** Flower spikes standing out of the leaves, each a card seen from both sides. */
  spikes(count: number, half: number): this {
    let seed = 19; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996, r = 0.42 * Math.sqrt((i + 0.5) / count), t = rnd() * 6.28, z0 = 0.35, z1 = 0.88 + 0.22 * rnd() - 0.25 * r, l = 0.08 * r / 0.42, x = Math.cos(a), y = Math.sin(a), wx = Math.cos(t) * half, wy = Math.sin(t) * half, tone = 0.85 + 0.35 * rnd(), first = this.m.bark.length;
      this.put([[x * r - wx, y * r - wy, z0], [x * r + wx, y * r + wy, z0], [x * (r + l) + wx, y * (r + l) + wy, z1], [x * (r + l) - wx, y * (r + l) - wy, z1]], Array(4).fill([x * 0.5, y * 0.5, 1]), [0.85, 0.85, 1.1, 1.1].map(k => [tone * k, tone * k, tone * k] as V3), sprigUv('spike'), [0, 1, 2, 0, 2, 3], true); this.m.bark.fill(0, first);
    }
    return this;
  }
  /** Heads of small flowers just over the leaves. */
  heads(count: number, size: number, top: number): this {
    let seed = 43; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
    for (let i = 0; i < count; i++) {
      const h = 0.25 + 0.72 * ((i * 0.618 + 0.3) % 1), w = Math.sqrt(1 - h * h), a = i * 2.39996 + rnd(), at: V3 = [Math.cos(a) * w * 0.53, Math.sin(a) * w * 0.53, top * (0.62 + 0.5 * h)], out = unit([Math.cos(a) * w * 0.8, Math.sin(a) * w * 0.8, h + 0.5]), u = unit([out[1], -out[0], 0]), v: V3 = [out[1] * u[2] - out[2] * u[1], out[2] * u[0] - out[0] * u[2], out[0] * u[1] - out[1] * u[0]], s = size * (0.7 + 0.6 * rnd()), spin = rnd() * 6.28, tone = 0.95 + 0.25 * rnd();
      const corner = (p: number, q: number): V3 => { const c = p * Math.cos(spin) - q * Math.sin(spin), d = p * Math.sin(spin) + q * Math.cos(spin); return [0, 1, 2].map(k => at[k] + s * (u[k] * c + v[k] * d)) as V3; };
      this.card([corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], out, [tone, tone, tone], sprigUv(i % 3 ? 'blossom' : 'single'), 0);
    }
    return this;
  }
  /** A tussock: long blades arching out from one foot, pale to the tip. */
  tussock(tufts: number, count: number, wide: number, parts: number): this {
    let seed = 71; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
    for (let i = 0; i < tufts; i++) {
      // Whole tufts, some upright through the middle, some leaning out.
      const a = i * 2.39996, c = Math.cos(a), q = Math.sin(a), lean = i % 3 ? 0.35 + 0.25 * rnd() : 0, high = (1.02 - 0.25 * lean) * (0.85 + 0.2 * rnd()), half = 0.34 + 0.08 * rnd(), at = (k: number, h: number): V3 => [-q * k * half + c * (0.06 + h * lean * 0.75), c * k * half + q * (0.06 + h * lean * 0.75), h * high];
      this.put([at(-1, 0), at(1, 0), at(1, 1), at(-1, 1)], Array(4).fill([c * 0.4, q * 0.4, 1]), [0.7, 0.7, 1.3, 1.3].map(k => [k * SUNLIT[0], k * SUNLIT[1], k * SUNLIT[2]] as V3), sprigUv('blades'), [0, 1, 2, 0, 2, 3], true);
    }
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996 + rnd() * 0.7, k = Math.sqrt((i + 0.5) / count), tone = 0.8 + 0.6 * rnd(), p = blade([Math.cos(a) * 0.2 * k, Math.sin(a) * 0.2 * k, 0], a, 0.1 + 0.38 * k, 1.36 - 0.4 * k * (0.7 + 0.6 * rnd()), wide, 0.2 + 0.34 * k, parts);
      this.put(p, p.map(() => [Math.cos(a) * 0.5, Math.sin(a) * 0.5, 1]), p.map(q => { const l = tone * (0.4 + 0.85 * Math.min(1, q[2])); return [l * SUNLIT[0], l * SUNLIT[1], l * SUNLIT[2]]; }), p.map(() => [WHITE_UV, WHITE_UV]), p.map((_, i) => i));
    }
    return this;
  }
  /** A picture card at `at` facing `out`, its picture's up along `up` as far as it goes; w, h half sizes in metres, `m` metres per unit. */
  pic(id: keyof typeof PHOTO, at: V3, out: V3, up: V3, w: number, h: number, light: number, own: number, m: V3, warm = 1, normal: V3 = out, tint: V3 = [1, 1, 1]): this {
    const n = unit(out), d = up[0] * n[0] + up[1] * n[1] + up[2] * n[2], v = unit(up.map((q, k) => q - n[k] * d)), u: V3 = [v[1] * n[2] - v[2] * n[1], v[2] * n[0] - v[0] * n[2], v[0] * n[1] - v[1] * n[0]], c = (a: number, b: number) => [0, 1, 2].map(k => at[k] + (u[k] * a * w + v[k] * b * h) / m[k]) as V3;
    return this.card([c(-1, -1), c(1, -1), c(1, 1), c(-1, 1)], unit(normal), [light * warm * tint[0], light * tint[1], light * (own ? 2 - warm : warm) * tint[2]], photoUv(id), own);
  }
  /**
   * A clipped hedge of photographed leaves in a box of half sizes x, y and height z, `m` metres a unit: a closed wall of leaves
   * with bevelled edges, dark at the foot, and loose clumps all over it, so that no edge is sharp. `every`: square metres a clump.
   * `size`: half its width, metres. `ends`: how many clumps the short ends get, 1 as many as the long sides. `own` under 1: part of the tint comes through. `leaf`: how much of the wall
   * one picture covers, metres. `hangs`: over the edge of a planter; else its lowest clumps end at the ground.
   */
  hedge(x: number, y: number, z: number, m: V3, o: { every: number; size: number; ends?: number; own?: number; leaf?: number; hangs?: boolean }): this {
    let seed = 91; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
    const LIGHT = 1.2, LEAF_M = o.leaf ?? 0.2, BEVEL_M = 0.03, OVER_M = 0.012, own = o.own ?? 1, tint = HEDGE_MEAN.map(v => 1 / (own + (1 - own) * v)) as V3;
    const hx = x + OVER_M / m[0], hy = y + OVER_M / m[1], hz = z + 0.02 + OVER_M / m[2];
    const wall = (p: V3[], n: V3, light: (v: V3) => number, uv: [number, number][]) => { const first = this.m.bark.length; this.put(p, [n, n, n, n], p.map(v => tint.map(t => t * light(v)) as V3), uv, [0, 1, 2, 0, 2, 3]); this.m.bark.fill(own, first); };
    const ring = (inM: number, h: number): V3[] => { const a = hx - inM / m[0], b = hy - inM / m[1], q = BEVEL_M / m[0], r = BEVEL_M / m[1]; return [[-a + q, -b, h], [a - q, -b, h], [a, -b + r, h], [a, b - r, h], [a - q, b, h], [-a + q, b, h], [-a, b - r, h], [-a, -b + r, h]]; };
    const rows: [inM: number, h: number][] = [[0, 0], [0, hz * 0.5], [0, hz - BEVEL_M / m[2]], [BEVEL_M, hz]];
    // Each strip takes as much of the picture as it is high, going on where the one below ended.
    const strip = (r: number): [number, number] => { const high = Math.min(1, (r === 2 ? BEVEL_M * 1.4 : (rows[r + 1][1] - rows[r][1]) * m[2]) / LEAF_M), top = r === 0 ? 1 - high : r === 1 ? Math.max(0, 1 - high - Math.min(1, (rows[1][1] - rows[0][1]) * m[2] / LEAF_M)) : 0; return [top, top + high]; };
    for (let r = 0; r + 1 < rows.length; r++) for (let k = 0; k < 8; k++) {
      const lo = ring(...rows[r]), hi = ring(...rows[r + 1]), j = (k + 1) % 8, long = Math.hypot((lo[j][0] - lo[k][0]) * m[0], (lo[j][1] - lo[k][1]) * m[1]), across = Math.max(1, Math.round(long / LEAF_M)), part = Math.min(1, long / across / LEAF_M);
      const out = k % 2 ? [0, 1].map(q => (lo[k][q] + lo[j][q]) / 2 * m[q]) : [[0, -1], [1, 0], [0, 1], [-1, 0]][k / 2], n = unit([out[0], out[1], r === 2 ? 1 : 0.25]), at = (a: V3, b: V3, t: number) => a.map((v, i) => v + (b[i] - v) * t) as V3, u = 0.5 * (1 - part);
      for (let q = 0; q < across; q++) wall([at(lo[k], lo[j], q / across), at(lo[k], lo[j], (q + 1) / across), at(hi[k], hi[j], (q + 1) / across), at(hi[k], hi[j], q / across)], n, v => LIGHT * (0.6 + 0.24 * v[2] / hz), photoUv('mass', u, 1 - u, ...strip(r)));
    }
    const nx = Math.max(1, Math.round(2 * hx * m[0] / LEAF_M)), ny = Math.max(1, Math.round(2 * hy * m[1] / LEAF_M)), ex = hx - BEVEL_M * 0.8 / m[0], ey = hy - BEVEL_M * 0.8 / m[1];
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const c = (a: number, b: number): V3 => [ex * (2 * a / nx - 1), ey * (2 * b / ny - 1), hz]; wall([c(i, j), c(i + 1, j), c(i + 1, j + 1), c(i, j + 1)], [0, 0, 1], () => LIGHT * 0.95, photoUv('mass')); }
    const X = 2 * hx * m[0], Y = 2 * hy * m[1], Z = hz * m[2], ends = o.ends ?? 1, low = o.hangs ? 0.02 : 1.61 * o.size - 0.045, clump = () => o.size * (0.86 + 0.28 * rnd()), card = (at: V3, out: V3, up: V3, light: number, warm: number, normal: V3) => this.pic('tuft', at, out, up, clump(), clump(), light, own, m, warm, normal, tint);
    for (const f of [{ n: [0, 1, 0], u: [1, 0, 0], at: [0, hy, 0], w: X, many: 1 }, { n: [0, -1, 0], u: [1, 0, 0], at: [0, -hy, 0], w: X, many: 1 }, { n: [1, 0, 0], u: [0, 1, 0], at: [hx, 0, 0], w: Y, many: ends }, { n: [-1, 0, 0], u: [0, 1, 0], at: [-hx, 0, 0], w: Y, many: ends }]) for (let i = 0, n = Math.round(f.w * Z * f.many / o.every); i < n; i++) {
      const a = ((i + 0.5) / n - 0.5) * f.w * 0.98, h = low + ((i * 0.618) % 1) ** 1.25 * (Z * 0.96 + 0.02 - low), t = h / Z, at = [0, 1, 2].map(k => f.at[k] + (f.u[k] * a + f.n[k] * 0.015) / m[k] + (k === 2 ? h / m[2] : 0)) as V3, light = LIGHT * (0.65 + 0.35 * t) * (0.85 + 0.3 * rnd()), warm = 0.94 + 0.12 * rnd(), lean = (rnd() - 0.5) * 0.9;
      card(at, [f.n[0] + f.u[0] * lean, f.n[1] + f.u[1] * lean, 0.1 + 0.5 * rnd()], [rnd() - 0.5, rnd() - 0.5, rnd() - 0.3], light, warm, [f.n[0], f.n[1], 0.35 + 0.5 * t]);
    }
    for (let i = 0, n = Math.round(X * Y / (o.every * 1.4)); i < n; i++) {
      const light = LIGHT * (1 + 0.4 * rnd()), warm = 0.95 + 0.14 * rnd(), a = rnd() * 6.28;
      card([hx * 0.98 * (2 * ((i + 0.5) / n) - 1), hy * 0.96 * (2 * ((i * 0.618) % 1) - 1), hz + 0.012 / m[2]], [Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.9], [Math.sin(a), Math.cos(a), 0.4], light, warm, [0, 0, 1]);
    }
    return this;
  }
  /** A round clump of geraniums, middle `at`, half sizes `r` in metres: leaves all round, heads on their stems over the upper half, in `colour` or, without one, in the plant's own. No `heads`: a small-leaved shrub. */
  geraniums(at: V3, r: V3, leaves: number, heads: number, head: number, colour: string | null): this {
    let seed = 17 + Math.round(at[0] * 100); const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; }, one: V3 = [1, 1, 1], tint = colour ? lin(colour) : one;
    const ball = (i: number, n: number, low: number): V3 => { const h = Math.max(low, Math.min(0.97, low + (0.97 - low) * (i + 0.5) / n + 0.14 * (rnd() - 0.5))), a = i * 2.39996 + 0.7 * (rnd() - 0.5), w = Math.sqrt(1 - h * h); return [Math.cos(a) * w, Math.sin(a) * w, h]; }, place = (d: V3, k: number, low = 0) => [0, 1, 2].map(q => Math.max(q === 2 ? low : -Infinity, at[q] + d[q] * r[q] * k)) as V3;
    const leaf = 1.5 * Math.sqrt(r[0] * r[1] * 3 / leaves);
    for (let i = 0; i < leaves; i++) { const d = ball(i, leaves, -0.55); this.pic(heads ? 'geran' : 'tuft', place(d, heads ? 0.86 : 0.8 + 0.25 * rnd(), leaf * 1.5), [d[0], d[1], d[2] + 0.35], [rnd() - 0.5, rnd() - 0.5, 1], leaf * (0.85 + 0.3 * rnd()), leaf * (0.85 + 0.3 * rnd()), (heads ? 0.72 : 1.25) * (0.72 + 0.4 * d[2]), 1, one, 1, [d[0], d[1], d[2] + 0.5]); }
    for (let i = 0; i < heads; i++) { const d = ball(i, heads, -0.05), s = head * (0.8 + 0.45 * rnd()); this.pic(i % 2 ? 'head' : 'head2', place(d, 1.02 + 0.14 * rnd()), [d[0], d[1], d[2] * 0.5 + 0.2], [(rnd() - 0.5) * 0.5, (rnd() - 0.5) * 0.5, 1], s, s * 0.9, 1.15 + 0.3 * rnd(), colour ? 1 : 0, one, 1, [d[0], d[1], d[2] + 0.7], tint); }
    return this;
  }
  /**
   * A clipped ball of the hedge's photographed leaves, half sizes `r` metres round `at`, `m` metres a unit: closed all round, with loose
   * clumps over it so that its outline is leaves. `leaf`: metres a picture covers on the body. `own` under 1: part of the tint comes through.
   */
  ball(at: V3, r: V3, m: V3, o: { sides: number; clumps: number; size: number; leaf: number; own: number }): this {
    let seed = 37; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
    const LIGHT = 1.45, tint = HEDGE_MEAN.map(v => 1 / (o.own + (1 - o.own) * v)) as V3, place = (d: V3, k: number) => d.map((v, q) => (at[q] + v * r[q] * k) / m[q]) as V3;
    const lit = (h: number) => LIGHT * (0.78 + 0.34 * h), rings = [-0.92, -0.45, 0.1, 0.62, 1], turn = (k: number, h: number): V3 => { const a = k / o.sides * Math.PI * 2, w = Math.sqrt(1 - h * h); return [Math.cos(a) * w, Math.sin(a) * w, h]; };
    const part = Math.min(1, 2 * Math.PI * r[0] / o.sides / o.leaf);
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < o.sides; k++) {
      const d = [turn(k, rings[i]), turn(k + 1, rings[i]), turn(k + 1, rings[i + 1]), turn(k, rings[i + 1])], u = rnd() * (1 - part), v = rnd() * (1 - part), first = this.m.bark.length;
      this.put(d.map(q => place(q, 0.93)), d.map(q => [q[0], q[1], q[2] + 0.35] as V3), d.map(q => tint.map(t => t * lit(q[2]) * 0.82) as V3), photoUv('mass', u, u + part, v, v + part), i + 2 === rings.length ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]); this.m.bark.fill(o.own, first);
    }
    for (let i = 0; i < o.clumps; i++) {
      const h = Math.max(-0.8, Math.min(0.97, -0.8 + 1.77 * (i + 0.5) / o.clumps + 0.1 * (rnd() - 0.5))), d = turn((i * 0.618034 + 0.05 * rnd()) * o.sides, h), size = o.size * (0.85 + 0.3 * rnd()), tilt = () => 0.5 * (rnd() - 0.5);
      this.pic('tuft', place(d, 0.93 + 0.05 * rnd()), [d[0] + tilt(), d[1] + tilt(), d[2] + 0.2 + tilt()], [rnd() - 0.5, rnd() - 0.5, rnd() - 0.2], size, size, lit(h) * (0.9 + 0.3 * rnd()), o.own, m, 0.95 + 0.14 * rnd(), [d[0], d[1], d[2] + 0.4], tint);
    }
    return this;
  }
  /**
   * What grows in a café's trough besides a clipped hedge, metres round the middle of its rim: feather grass with olive sprigs at its foot (`grass`),
   * or a loose row of small olives and bays (`olive`). As at Jack Dish, Slotermeer, and on the corner of the Eerste Oosterparkstraat, photos of 2025.
   */
  trough(kind: 'grass' | 'olive'): this {
    let seed = 53; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
    const straw = lin('#9ba274'), greens = ['#7d9070', '#6d8a52', '#8a9a78'].map(lin), leafy = (at: V3, out: V3, size: number, light: number, g: V3) => {
      const n = unit(out), u = unit([n[1], -n[0], 0.001]), v: V3 = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], t = rnd() * 6.28;
      const c = (a: number, b: number): V3 => { const p = a * Math.cos(t) - b * Math.sin(t), q = a * Math.sin(t) + b * Math.cos(t); return [0, 1, 2].map(k => at[k] + size * (u[k] * p + v[k] * q)) as V3; };
      this.card([c(-1, -1), c(1, -1), c(1, 1), c(-1, 1)], unit([n[0], n[1], n[2] + 0.45]), g.map((w, k) => w * COVER[k] * light) as V3, sprigUv('small'), 1);
    };
    // Loose round bushes side by side, each on a dark body so that no gap shows the street behind.
    const bush = (x: number, r: number, high: number, count: number, size: number, g: V3) => {
      this.core([x, 0, high * 0.35], [r * 0.8, r * 0.7, high * 0.5], '#4d6238', 0.5, 6, 'small');
      for (let i = 0; i < count; i++) { const h = -0.35 + 1.32 * (i + 0.5) / count, a = i * 2.39996 + x * 9, w = Math.sqrt(1 - h * h), d: V3 = [Math.cos(a) * w, Math.sin(a) * w, h], k = 0.82 + 0.22 * rnd(); leafy([x + d[0] * r * k, d[1] * r * 0.85 * k, Math.max(0.01, high * (0.42 + 0.5 * h * k))], [d[0], d[1], d[2] + 0.25], size * (0.8 + 0.4 * rnd()), 0.75 + 0.4 * h, g); }
    };
    if (kind === 'olive') { [[-0.36, 0.17, 0.36], [-0.12, 0.2, 0.5], [0.14, 0.18, 0.38], [0.36, 0.17, 0.46]].forEach(([x, r, h], i) => (i % 2 ? bush(x, r, h, 30, 0.085, greens[i % 3]) : this.ball([x, 0, h * 0.42], [r, r * 0.85, h * 0.56], [1, 1, 1], { sides: 6, clumps: 34, size: 0.07, leaf: 0.17, own: 1 }))); return this; }
    [-0.4, -0.15, 0.15, 0.4].forEach((x, i) => bush(x, 0.14, 0.17, 10, 0.075, greens[i % 3]));
    for (let i = 0; i < 27; i++) {
      // Three tussocks a trough, each blades leaning out all round.
      const x0 = -0.3 + 0.3 * (i % 3), a = i * 2.39996, r = 0.05 * rnd(), lean = 0.16 + 0.2 * rnd(), high = 0.4 + 0.14 * rnd(), half = 0.15, c = Math.cos(a), q = Math.sin(a), k0 = 0.75 + 0.4 * rnd();
      const at = (k: number, h: number): V3 => [x0 + c * (r + lean * h) - q * k * half, q * 0.7 * (r + lean * h) + c * k * half, 0.01 + h * high];
      const first = this.m.bark.length; this.put([at(-1, 0), at(1, 0), at(1, 1), at(-1, 1)], Array(4).fill([c * 0.4, q * 0.4, 1]), [0.7, 0.7, 1.25, 1.25].map(k => straw.map((w, j) => w * COVER[j] * k * k0) as V3), sprigUv('blades'), [0, 1, 2, 0, 2, 3], true); this.m.bark.fill(1, first);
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
/** The same for ground cover, seen from above in full light: greyer still, as measured on photos of seven beds. */
const COVER: V3 = [2.35, 2.15, 2.45];
/** Climbers and shrubs against a wall: deep, middle, light. */
const WALL_GREENS = ['#5f8745', '#71964c', '#86a355'] as const;
/** `k`: how many cards go: all near, few and large far off. */
const BUILD: Partial<Record<GreenModelId, (b: Bed, lo: boolean) => void>> = {
  hedge: (b, lo) => { b.hedge(1.0, 0.24, 1.15, [1, 1, 1], lo ? { every: 0.1, size: 0.17, leaf: 0.5 } : { every: 0.014, size: 0.085 }); },
  'shrub-wall': (b, lo) => { b.hard('shrub-wall', lo); [[-0.55, 0.2, 0.26], [-0.1, 0.28, 0.3], [0.25, 0.32, 0.3], [0.6, 0.18, 0.24]].forEach(([x, z, r], i) => b.core([x, 0.2, z], [r * 0.9, 0.16, r * 0.9], WALL_GREENS[i % 3], 0.55, lo ? 5 : 7, 'lobed').wall([x, 0.2, z], r, 0.24, WALL_GREENS[i % 3], lo ? 4 : 14, lo ? 0.24 : 0.15, i, 0.06)); },
  'shrub-tall': (b, lo) => { b.hard('shrub-tall', lo); [[-0.12, 0.42, 0.28], [0.16, 0.72, 0.32], [-0.16, 1.05, 0.34], [0.14, 1.36, 0.3]].forEach(([x, z, r], i) => b.core([x, 0.22, z], [r * 0.9, 0.16, r * 0.9], WALL_GREENS[i % 2], 0.55, lo ? 5 : 7, 'lobed').wall([x, 0.22, z], r, 0.26, WALL_GREENS[i % 2], lo ? 3 : 12, lo ? 0.28 : 0.18, i, 0.06)); },
  'shrub-big': (b, lo) => { for (const [x, y, z, r, g] of [[-0.5, 0.05, 0.62, 0.74, GREEN.lime], [0.45, -0.1, 0.72, 0.8, GREEN.mid]] as const) b.core([x, y, z * 0.95], [r * 0.7, r * 0.65, r * 0.65], g).grow(BUSH, [x, y, z], [r, r * 0.92, r * 0.88], g, { keep: lo ? 9 : 1, card: lo ? 2.2 : 1, turn: x }); },
  'pot-flowers': (b, lo) => { b.hard('pot-flowers', lo).core([0, 0.24, 0.38], [0.17, 0.15, 0.14], GREEN.deep).geraniums([0, 0.25, 0.44], [0.25, 0.22, 0.2], lo ? 8 : 26, lo ? 12 : 46, lo ? 0.085 : 0.046, '#c4283a'); },
  // An olive or bay on a stem, and a clipped cone, at shop doors: the hedge's leaves, as every plant in a pot (`ball`).
  'pot-tree': (b, lo) => { b.hard('pot-tree', lo).ball([0.02, 0.33, 1.6], [0.42, 0.33, 0.56], [1, 1, 1], lo ? { sides: 5, clumps: 18, size: 0.17, leaf: 0.5, own: 1 } : { sides: 8, clumps: 110, size: 0.085, leaf: 0.2, own: 1 }); },
  'pot-conifer': (b, lo) => { b.hard('pot-conifer', lo); for (let i = 0; i < 3; i++) b.ball([0, 0.29, 0.62 + i * 0.27], [0.25 - i * 0.07, 0.22 - i * 0.06, 0.24], [1, 1, 1], lo ? { sides: 5, clumps: 7, size: 0.12, leaf: 0.4, own: 1 } : { sides: 7, clumps: 34, size: 0.065, leaf: 0.18, own: 1 }); },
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
  bed: (b, lo) => { b.hard('bed', lo); for (let i = 0; i < 7; i++) { const x = -1.5 + i * 0.5, y = i % 2 ? 0.35 : -0.35; if (i % 3) b.core([x, y, 0.28], [0.34, 0.3, 0.2], GREEN.deep, 0.55, lo ? 5 : 8, 'small').geraniums([x, y, 0.32], [0.46, 0.42, 0.3], lo ? 10 : 70, 0, 0, '#ffffff'); else b.core([x, y, 0.28], [0.34, 0.3, 0.2], GREEN.deep, 0.55, lo ? 5 : 8, 'lobed').geraniums([x, y, 0.3], [0.44, 0.4, 0.26], lo ? 9 : 34, lo ? 14 : 60, lo ? 0.12 : 0.056, ['#c4283a', '#d9728c', '#e8e2dc'][i / 3]); } },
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

/** The plants of a window box: geraniums whose heads stand over their leaves and lean out at both ends. 1 wide, x along the wall, y out, z up, from the middle of the lower front edge. The heads take the box's own colour. */
function windowBox(): Bed {
  const b = new Bed(1), one: V3 = [1, 1, 1], leaves = 34, heads = 58; let seed = 7; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
  for (let i = 0; i < leaves; i++) {
    const t = (i * 0.618) % 1, x = 0.46 * (2 * ((i + 0.5) / leaves) - 1);
    b.pic('geran', [x, 0.03 - 0.1 * t + 0.03 * rnd(), -0.05 + 0.19 * t], [(rnd() - 0.5) * 0.6, 1, 0.3 + 0.6 * t], [rnd() - 0.5, 0, 1], 0.075 * (0.85 + 0.3 * rnd()), 0.075 * (0.85 + 0.3 * rnd()), 0.72 * (0.55 + 0.6 * t), 1, one, 1, [0, 0.8, 0.6]);
  }
  for (let i = 0; i < heads; i++) {
    const s = 2 * ((i + 0.5) / heads) - 1, t = (i * 0.618) % 1, x = 0.53 * s + 0.05 * (rnd() - 0.5), z = 0.03 + 0.24 * t * (1 - 0.5 * s * s) + 0.03 * rnd(), y = 0.1 - 0.2 * t + 0.04 * rnd(), r = 0.03 + 0.024 * rnd();
    // One in nine paler than the rest.
    b.pic(i % 2 ? 'head' : 'head2', [x, y, z], [(rnd() - 0.5) * 0.7, 1, 0.35], [(rnd() - 0.5) * 0.5, 0, 1], r * 1.22, r * 0.9, 1.15 + 0.3 * rnd(), i % 9 === 4 ? 0.2 : 0, one, 1, [0, 0.6, 0.8]);
    if (t > 0.35) b.card([[x - 0.002, y - 0.01, z - 0.12], [x + 0.002, y - 0.01, z - 0.12], [x + 0.002, y - 0.01, z - 0.02], [x - 0.002, y - 0.01, z - 0.02]], [0, 1, 0.3], lin('#6f8a4a'), [[WHITE_UV, WHITE_UV], [WHITE_UV, WHITE_UV], [WHITE_UV, WHITE_UV], [WHITE_UV, WHITE_UV]], 1);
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

// The city's own beds and hedges (planting/plantingModels.ts, species.ts): 1 wide and 1 high, tinted by the species. The widest level stays ours.
for (const id of PLANT_MODELS) for (const lod of ['near', 'mid'] as const) {
  // The leaves of a flowering plant are always green: its colour is the flowers'.
  const flowers = id === 'bloom' || id === 'spike', b = new Bed(flowers ? 1 : 0), far = lod === 'mid', sides = far ? 5 : 8, leaf = lin(id === 'spike' ? '#7f9a74' : '#7f9c5e').map((v, k) => v * COVER[k]) as V3;
  // A piece is 1 m of a hedge, about 0.6 m deep and 0.85 m high, and stands a quarter into the next: its ends are hardly seen.
  if (id === 'hedge') b.hedge(0.5, 0.48, 0.98, [1, 0.6, 0.85], { ...(far ? { every: 0.09, size: 0.15, leaf: 0.45 } : { every: 0.016, size: 0.082 }), ends: 0.3, own: 0.5 });
  else if (id === 'tussock') b.tussock(far ? 5 : 11, far ? 8 : 40, far ? 0.02 : 0.008, far ? 2 : 3);
  else {
    const top = id === 'spike' ? 0.5 : id === 'bloom' ? 0.94 : 1, big = id === 'bush0' || id === 'bush1', kinds: Sprig[] = id === 'bush1' ? ['broad'] : id === 'bloom' ? ['lobed'] : ['small'];
    // How high the plant is for its width: species.ts and PLANT_SPEC have leaves at a third, flowers and shrubs at about half.
    const flat = id === 'leafy' ? 0.33 : id === 'bloom' || id === 'spike' ? 0.45 : 0.6;
    b.core([0, 0, 0.3 * top], [0.4, 0.4, 0.4 * top], id === 'spike' ? '#8ea67c' : '#86a95a', 0.6, sides, kinds[0]);
    if (big) b.cover(kinds, far ? 22 : 92, far ? 0.18 : 0.1, flat, far ? 7 : 26, 0, id === 'bush1' ? (COVER.map(v => v * 0.8) as V3) : COVER);
    else b.cover(kinds, far ? 14 : 40, far ? 0.2 : 0.135, flat * top, far ? 7 : 20, flowers ? 1 : 0, flowers ? leaf : COVER, top);
    if (id === 'spike') b.spikes(far ? 16 : 46, far ? 0.036 : 0.02);
    if (id === 'bloom') b.heads(far ? 9 : 22, far ? 0.06 : 0.042, top);
  }
  meshes.set(`plant-${id}/${lod}`, b.m); line(`plant-${id}/${lod}`, b.m.index.length / 3, plantMesh(id, lod).triangles);
}
// Plants in pots (freePlants/housePlants.ts, modelPlants.ts), 1 wide and 1 high: a clipped ball of box or bay, or a round clump of geraniums. Drawn for a
// pot half a metre wide; `mid` for the many small ones at shop doors.
const POT: V3 = [0.5, 0.5, 0.5];
for (const lod of ['near', 'mid'] as const) {
  const far = lod === 'mid', b = new Bed().ball([0, 0, 0.24], [0.235, 0.235, 0.245], POT, far ? { sides: 7, clumps: 40, size: 0.058, leaf: 0.14, own: 0.6 } : { sides: 8, clumps: 80, size: 0.05, leaf: 0.13, own: 0.6 });
  meshes.set(`plant-mound/${lod}`, b.m); line(`plant-mound/${lod}`, b.m.index.length / 3, 0);
}
for (const [id, leaves, heads, size, low] of [['plant-flower/near', 26, 40, 0.085, 0.42], ['table-flower/near', 14, 26, 0.1, 0.42]] as const) {
  const b = new Bed().core([0, 0, low], [0.3, 0.3, 0.32], GREEN.deep, 0.3, 5).geraniums([0, 0, low + 0.04], [0.46, 0.46, 0.46], leaves, heads, size, null);
  meshes.set(id, b.m); line(id, b.m.index.length / 3, 0);
}

// The hedge of a café planter (engine/terraceLayer.ts), 0.95 x 0.45 x 0.46 m, seen from close by.
{ const b = new Bed().hedge(0.5, 0.48, 0.98, [0.95, 0.45, 0.46], { every: 0.0085, size: 0.072, hangs: true }); meshes.set('cafe-hedge/near', b.m); line('cafe-hedge/near', b.m.index.length / 3, 12); }
for (const kind of ['grass', 'olive'] as const) { const b = new Bed().trough(kind); meshes.set(`cafe-${kind}/near`, b.m); line(`cafe-${kind}/near`, b.m.index.length / 3, 12); }

const W = 1024, H = W / 2, px = Buffer.alloc(W * W * 4);
for (const [name, [cx, cy]] of Object.entries(CELLS)) {
  const raw = name === 'Photo' ? await sharp(new URL('./photo-leaves.png', import.meta.url).pathname).ensureAlpha().resize(H, H).raw().toBuffer() : name === 'Leaves' ? await bedLeaves(H) : await sharp(path.join(values.kit, `${name}.png`)).ensureAlpha().resize(H, H, { fit: 'fill' }).raw().toBuffer(), white = name.includes('Tree');
  for (let y = 0; y < H; y++) for (let x = 0; x < H; x++) for (let q = 0; q < 4; q++) px[4 * ((cy * H + y) * W + cx * H + x) + q] = q < 3 && white ? 255 : raw[4 * (y * H + x) + q];
}
for (let y = W - 6; y < W; y++) for (let x = W - 6; x < W; x++) px.fill(255, 4 * (y * W + x), 4 * (y * W + x) + 4);
fs.mkdirSync(values.out!, { recursive: true });
const pack = encodePack(meshes), image = await sharp(px, { raw: { width: W, height: W, channels: 4 } }).webp({ quality: 82, alphaQuality: 90, exact: true }).toBuffer();
fs.writeFileSync(path.join(values.out!, 'fronts.bin'), pack); fs.writeFileSync(path.join(values.out!, 'fronts.webp'), image);
console.log(`${meshes.size} shapes, ${(pack.length / 1024).toFixed(0)} kB (${(gzipSync(pack).length / 1024).toFixed(0)} kB sent), picture ${(image.length / 1024).toFixed(0)} kB`);
