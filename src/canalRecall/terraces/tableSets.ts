/**
 * The chairs and tables of the café terraces. Until 26 Dec 2026 every chair was a slab on two side plates and a restaurant
 * table a solid white box (David's picture of Golden Thali); now they stand on legs, with slats, woven or bent backs and
 * tables you can see under.
 *
 * Three levels, so the better furniture costs no more than the blocks did (citywide totals held by tableSets.test.ts):
 *   close  the CLOSE_SETS nearest the rider: round legs, shaped backs, a small thing on the table (170-480 triangles)
 *   near   to SET_NEAR_M: the same outline in thin flat parts, lighter than the old blocks were
 *   far    to the edge of the draw radius: a few faces
 * One footprint and one height per set whatever its look, because placement (UNIT_SIZE in kit.ts) is already published.
 *
 * Looks: which chair stands at which kind of place is ours (no register says it); a terrace keeps one look and one colour,
 * chosen from its permit id. SLOT faces take that colour.
 */
import { Builder, SLOT, type TerraceMesh, type V } from './meshBuilder.js';

export const TABLE_SET_IDS = ['set-brown', 'set-bistro', 'set-restaurant', 'set-modern', 'set-bar', 'set-wall'] as const;
export type TableSetId = typeof TABLE_SET_IDS[number];
export type SetLevel = 'close' | 'near' | 'far';

type ChairKind = 'woven' | 'bentwood' | 'slats' | 'metal' | 'stool';
type TableKind = 'cloth' | 'round' | 'square';
interface SetLook { chair: ChairKind; table: TableKind; top: string }

const TONE = {
  oak: '#c79a62', teak: '#a86d3c', walnut: '#74492d', iron: '#4a4d50', cane: '#d2a566', seatCream: '#ece0c4',
  cloth: '#f4f0e6', clothFold: '#ddd6c7', glass: '#bcd8cf', leaf: '#5f9348', pot: '#c8643f', candle: '#f3b64a',
} as const;

/** Chair colours by kind (sRGB hex): what a terrace's SLOT faces can be. No near-black: its shape is lost in the ride's light. */
export const CHAIR_COLOURS: Readonly<Record<ChairKind, readonly string[]>> = {
  woven: ['#b5432f', '#2f6b4a', '#2f5585', '#c99a4e'],
  bentwood: ['#8a5a36', '#6b4229', '#a8713f'],
  slats: ['#b98249', '#3f7a5c', '#4a7fa5', '#a9693a'],
  metal: ['#d9a22b', '#c14f36', '#4d8c86', '#8d9599', '#5f8f4e'],
  stool: ['#a8713f', '#7d4f30', '#c14f36'],
};

export const SET_LOOKS: Readonly<Record<TableSetId, readonly SetLook[]>> = {
  'set-restaurant': [{ chair: 'bentwood', table: 'cloth', top: TONE.cloth }, { chair: 'woven', table: 'square', top: TONE.teak }, { chair: 'slats', table: 'square', top: TONE.oak }],
  'set-bistro': [{ chair: 'woven', table: 'round', top: TONE.teak }, { chair: 'metal', table: 'round', top: TONE.oak }],
  'set-modern': [{ chair: 'metal', table: 'square', top: TONE.oak }, { chair: 'slats', table: 'square', top: TONE.oak }],
  'set-brown': [{ chair: 'bentwood', table: 'square', top: TONE.walnut }, { chair: 'slats', table: 'square', top: TONE.teak }],
  'set-bar': [{ chair: 'stool', table: 'round', top: TONE.walnut }],
  'set-wall': [{ chair: 'slats', table: 'square', top: TONE.oak }],
};

/** Half table size, table height, how far out the chairs stand and how many there are. */
const LAYOUT: Readonly<Record<Exclude<TableSetId, 'set-wall'>, { half: number; z: number; out: number; chairs: 2 | 4 }>> = {
  'set-brown': { half: 0.3, z: 0.75, out: 0.55, chairs: 2 },
  'set-bistro': { half: 0.3, z: 0.74, out: 0.55, chairs: 2 },
  'set-restaurant': { half: 0.4, z: 0.76, out: 0.62, chairs: 4 },
  'set-modern': { half: 0.35, z: 0.75, out: 0.6, chairs: 2 },
  'set-bar': { half: 0.32, z: 1.08, out: 0.5, chairs: 2 },
};

/** A small stable number from a terrace's id, for its look and colour. */
export function hashOf(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return (h ^ (h >>> 15)) >>> 0;
}
/** The look and chair colour of a terrace's sets. */
export function setLook(set: TableSetId, seed: number): { look: number; colour: string } {
  const looks = SET_LOOKS[set], look = seed % looks.length, colours = CHAIR_COLOURS[looks[look].chair];
  return { look, colour: colours[Math.floor(seed / 7) % colours.length] };
}

export const CLOSE_M = 30;
export const CLOSE_SETS = 8;
export const SET_NEAR_M = 36;
/** The level of each table set, from its distance to the rider: the nearest few in full, the rest lighter. */
export function setLevels(distances: readonly number[]): SetLevel[] {
  const close = new Set(distances.map((d, i) => ({ d, i })).filter(e => e.d <= CLOSE_M).sort((a, b) => a.d - b.d).slice(0, CLOSE_SETS).map(e => e.i));
  return distances.map((d, i) => (close.has(i) ? 'close' : d <= SET_NEAR_M ? 'near' : 'far'));
}

// ---------------------------------------------------------------- chairs: the sitter looks along +x, the back is at -x

const SEAT = 0.45, HALF = 0.21;

/** Four legs from the seat's corners, a little splayed. */
function legs(b: Builder, z: number, half: number, splay: number, r: number, hex: string): void {
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) b.rod([u * (half + splay), v * (half + splay), 0], [u * half, v * half, z], r, hex);
}

/** Rods through points. */
function bent(b: Builder, points: readonly V[], r: number, hex: string): void {
  for (let i = 1; i < points.length; i++) b.rod(points[i - 1], points[i], r, hex);
}

const CLOSE_CHAIR: Readonly<Record<ChairKind, (b: Builder) => void>> = {
  // Paris café chair: cane frame, a woven seat and rounded back in the terrace's colour.
  woven: b => {
    legs(b, SEAT, 0.15, 0.03, 0.015, TONE.cane);
    b.prism(0, 0, SEAT - 0.035, SEAT, 0.225, 0.225, 8, TONE.cane, true, false, SLOT);
    bent(b, [[-0.13, -0.17, SEAT], [-0.18, -0.2, 0.7], [-0.23, -0.12, 0.88], [-0.23, 0.12, 0.88], [-0.18, 0.2, 0.7], [-0.13, 0.17, SEAT]], 0.017, TONE.cane);
    b.quad2([-0.175, -0.19, 0.6], [-0.175, 0.19, 0.6], [-0.19, 0.19, 0.72], [-0.19, -0.19, 0.72], SLOT);
    b.quad2([-0.19, -0.19, 0.72], [-0.19, 0.19, 0.72], [-0.228, 0.12, 0.87], [-0.228, -0.12, 0.87], SLOT);
  },
  // Bentwood: round seat, one big hoop and a smaller one inside it.
  bentwood: b => {
    legs(b, SEAT, 0.14, 0.04, 0.016, SLOT);
    b.prism(0, 0, SEAT - 0.04, SEAT, 0.215, 0.215, 8, SLOT, true, false, TONE.seatCream);
    bent(b, [[-0.14, -0.16, SEAT], [-0.2, -0.18, 0.74], [-0.23, -0.09, 0.87], [-0.23, 0.09, 0.87], [-0.2, 0.18, 0.74], [-0.14, 0.16, SEAT]], 0.017, SLOT);
    bent(b, [[-0.16, -0.08, SEAT], [-0.205, -0.08, 0.7], [-0.215, 0, 0.77], [-0.205, 0.08, 0.7], [-0.16, 0.08, SEAT]], 0.011, SLOT);
  },
  // Wooden garden chair: three seat slats, two posts, two back slats.
  slats: b => {
    legs(b, SEAT - 0.03, 0.17, 0.015, 0.017, TONE.iron);
    for (const u of [-0.15, 0, 0.15]) b.box(u - 0.063, -HALF, SEAT - 0.03, u + 0.063, HALF, SEAT, SLOT);
    for (const v of [-0.17, 0.17]) b.rod([-0.18, v, SEAT - 0.03], [-0.25, v, 0.87], 0.016, TONE.iron);
    for (const [z, u] of [[0.6, -0.2], [0.76, -0.225]] as const) {
      b.quad2([u, -0.205, z], [u, 0.205, z], [u - 0.018, 0.205, z + 0.1], [u - 0.018, -0.205, z + 0.1], SLOT);
    }
  },
  // Pressed-metal café chair: splayed legs, a dished seat, a hoop with one wide splat.
  metal: b => {
    legs(b, SEAT, 0.16, 0.05, 0.018, SLOT);
    b.box(-0.19, -0.19, SEAT - 0.03, 0.19, 0.19, SEAT, SLOT);
    bent(b, [[-0.17, -0.18, SEAT], [-0.225, -0.175, 0.76], [-0.235, -0.11, 0.84], [-0.235, 0.11, 0.84], [-0.225, 0.175, 0.76], [-0.17, 0.18, SEAT]], 0.017, SLOT);
    b.quad2([-0.18, -0.06, SEAT], [-0.18, 0.06, SEAT], [-0.235, 0.075, 0.83], [-0.235, -0.075, 0.83], SLOT);
  },
  stool: b => {
    legs(b, 0.74, 0.1, 0.09, 0.015, TONE.iron);
    b.prism(0, 0, 0.73, 0.77, 0.17, 0.17, 8, SLOT);
    bent(b, [[0.16, 0.16, 0.26], [0.16, -0.16, 0.26], [-0.16, -0.16, 0.26], [-0.16, 0.16, 0.26], [0.16, 0.16, 0.26]], 0.01, TONE.iron);
  },
};

/** A thin leg seen from everywhere: one flat strip across the diagonal, both sides (4 triangles). */
function stripLeg(b: Builder, u: number, v: number, z: number, splay: number, hex: string): void {
  const l = Math.hypot(u, v), px = -v / l * 0.016, py = u / l * 0.016, fu = u * splay, fv = v * splay;
  b.quad2([fu - px, fv - py, 0], [fu + px, fv + py, 0], [u + px, v + py, z], [u - px, v - py, z], hex);
}
function nearChair(b: Builder, kind: ChairKind): void {
  const high = kind === 'stool', z = high ? 0.77 : SEAT, legHex = kind === 'woven' ? TONE.cane : kind === 'slats' || high ? TONE.iron : SLOT;
  const h = high ? 0.15 : 0.2, inset = high ? 0.1 : 0.16;
  // The seat's top and front are what a rider sees of it; its underside is in shade.
  const top = kind === 'bentwood' ? TONE.seatCream : SLOT;
  b.quad([-h, -h, z], [h, -h, z], [h, h, z], [-h, h, z], top);
  for (const [u, v] of [[-inset, -inset], [inset, -inset], [inset, inset], [-inset, inset]] as const) stripLeg(b, u, v, z, high ? 1.8 : 1.2, legHex);
  if (high) return;
  b.quad2([-0.17, -0.12, SEAT], [-0.17, 0.12, SEAT], [-0.235, 0.15, 0.87], [-0.235, -0.15, 0.87], SLOT);
}
function farChair(b: Builder, kind: ChairKind): void {
  const high = kind === 'stool', z = high ? 0.77 : SEAT;
  b.quad([-0.2, -0.2, z], [0.2, -0.2, z], [0.2, 0.2, z], [-0.2, 0.2, z], SLOT);
  b.quad2([-0.12, -0.12, 0], [0.12, 0.12, 0], [0.12, 0.12, z], [-0.12, -0.12, z], high ? TONE.iron : SLOT);
  if (!high) b.quad2([-0.17, -0.12, SEAT], [-0.17, 0.12, SEAT], [-0.23, 0.16, 0.87], [-0.23, -0.16, 0.87], SLOT);
}

// ---------------------------------------------------------------- tables

/** A cloth over a table: the top, four short sides and the four corners hanging lower. */
function cloth(b: Builder, h: number, z: number, corners: boolean): void {
  const drop = 0.2, low = 0.36, o = h + 0.012, f = 0.03;
  b.quad([-o, -o, z], [o, -o, z], [o, o, z], [-o, o, z], TONE.cloth);
  const c: V[] = [[-o, -o, z], [o, -o, z], [o, o, z], [-o, o, z]];
  for (let i = 0; i < 4; i++) {
    const p = c[i], q = c[(i + 1) % 4], ex = Math.sign(q[0] - p[0]), ey = Math.sign(q[1] - p[1]);
    if (!corners) { b.quad([p[0], p[1], z - drop], [q[0], q[1], z - drop], q, p, TONE.clothFold); continue; }
    // Hem: low at the corners, high along the side.
    const p1: V = [p[0] + ex * 0.16, p[1] + ey * 0.16, z - drop], q1: V = [q[0] - ex * 0.16, q[1] - ey * 0.16, z - drop];
    const pl: V = [p[0] + Math.sign(p[0]) * f, p[1] + Math.sign(p[1]) * f, z - low], ql: V = [q[0] + Math.sign(q[0]) * f, q[1] + Math.sign(q[1]) * f, z - low];
    b.quad2(p1, q1, q, p, TONE.clothFold);
    for (const t of [[p, pl, p1], [ql, q, q1]] as const) { b.tri(t[0], t[1], t[2], TONE.clothFold); b.tri(t[0], t[2], t[1], TONE.clothFold); }
  }
}
/** The middle of the flower pot's rim on a set's table (metres in the unit's frame), null where a candle stands: what the photographed geranium stands on (engine/terraceLayer.ts). */
export function flowerSpot(id: TableSetId, look: number): [x: number, y: number, z: number] | null {
  if (id === 'set-wall') return [0.03, 0.3, WALL_TABLE_Z + 0.045];
  return look % 2 === 1 ? [0.03, 0.02, LAYOUT[id].z + 0.045] : null;
}
/** Something small on the table: a flower in a pot (small enough to stay inside the geranium that is drawn over it) or a candle in a glass. */
function onTable(b: Builder, z: number, flower: boolean): void {
  if (flower) { b.prism(0.03, 0.02, z, z + 0.07, 0.03, 0.042, 5, TONE.pot, false); b.prism(0.03, 0.02, z + 0.06, z + 0.12, 0.036, 0.02, 5, TONE.leaf); }
  else { b.prism(0.03, 0.02, z, z + 0.08, 0.035, 0.04, 5, TONE.glass, false); b.prism(0.03, 0.02, z + 0.02, z + 0.1, 0.018, 0.004, 3, TONE.candle, false); }
}
function table(b: Builder, kind: TableKind, h: number, z: number, top: string, level: SetLevel): void {
  if (level === 'far') {
    if (kind === 'cloth') { cloth(b, h, z, false); return; }
    b.quad([-h, -h, z], [h, -h, z], [h, h, z], [-h, h, z], top);
    b.quad2([-0.05, -0.05, 0], [0.05, 0.05, 0], [0.05, 0.05, z], [-0.05, -0.05, z], TONE.iron);
    return;
  }
  const close = level === 'close';
  if (kind === 'round') {
    b.prism(0, 0, z - 0.03, z, h, h, close ? 12 : 8, top);
    if (!close) { b.prism(0, 0, 0, z - 0.03, 0.03, 0.03, 3, TONE.iron, false); b.prism(0, 0, 0, 0.03, 0.2, 0.1, 4, TONE.iron, false); return; }
    b.prism(0, 0, 0.04, z - 0.03, 0.026, 0.026, 6, TONE.iron, false);
    for (let i = 0; i < 4; i++) { const w = Math.PI / 4 + i * Math.PI / 2; b.rod([0, 0, 0.09], [0.23 * Math.cos(w), 0.23 * Math.sin(w), 0.014], 0.017, TONE.iron); }
    return;
  }
  const legHex = kind === 'cloth' ? TONE.walnut : top, i = h - 0.05;
  if (kind === 'cloth') cloth(b, h, z, close);
  else if (close) {
    b.box(-h, -h, z - 0.03, h, h, z, top);
    b.box(-i, -i, z - 0.1, i, i, z - 0.03, top, false);
  } else b.box(-h, -h, z - 0.05, h, h, z, top);
  if (close) legs(b, z - 0.03, i - 0.01, 0, 0.024, legHex);
  else for (const [u, v] of [[-i, -i], [i, -i], [i, i], [-i, i]] as const) stripLeg(b, u, v, z - 0.05, 1, legHex);
}

const WALL_TABLE_Z = 0.74;
/** A slatted bench against the wall (at -y) with a small table before it. */
function wallSet(b: Builder, level: SetLevel): void {
  const seat = 0.45, topZ = WALL_TABLE_Z;
  if (level === 'far') {
    b.quad([-0.7, -0.3, seat], [0.7, -0.3, seat], [0.7, 0.08, seat], [-0.7, 0.08, seat], SLOT);
    b.quad2([-0.7, -0.28, 0.55], [0.7, -0.28, 0.55], [0.7, -0.3, 0.82], [-0.7, -0.3, 0.82], SLOT);
    b.quad([-0.7, 0.06, 0.36], [0.7, 0.06, 0.36], [0.7, 0.08, seat], [-0.7, 0.08, seat], SLOT);
    b.quad2([-0.64, -0.2, 0], [-0.64, 0.05, 0], [-0.64, 0.05, seat], [-0.64, -0.2, seat], TONE.iron);
    b.quad2([0.64, -0.2, 0], [0.64, 0.05, 0], [0.64, 0.05, seat], [0.64, -0.2, seat], TONE.iron);
    b.placed(0, 0.29, 0, () => table(b, 'square', 0.2, topZ, TONE.oak, 'far'));
    return;
  }
  const close = level === 'close', slats = close ? 4 : 1, w = 0.38 / slats;
  for (let i = 0; i < slats; i++) b.box(-0.7, -0.3 + i * w, seat - 0.035, 0.7, -0.3 + (i + 1) * w - (close ? 0.018 : 0), seat, SLOT);
  for (const z of close ? [0.54, 0.69] : [0.58]) b.box(-0.7, -0.3, z, 0.7, -0.275, z + (close ? 0.11 : 0.22), SLOT, true, close);
  for (const x of close ? [-0.6, 0, 0.6] : [-0.6, 0.6]) {
    if (close) { b.rod([x, 0.03, 0], [x, 0.03, seat - 0.03], 0.017, TONE.iron); b.rod([x, -0.25, 0], [x, -0.262, 0.8], 0.017, TONE.iron); }
    else b.quad2([x, -0.26, 0], [x, 0.04, 0], [x, 0.04, seat - 0.03], [x, -0.26, seat - 0.03], TONE.iron);
  }
  b.placed(0, 0.28, 0, () => {
    b.box(-0.25, -0.16, topZ - 0.03, 0.25, 0.16, topZ, TONE.oak);
    b.prism(0, 0, 0.02, topZ - 0.03, 0.024, 0.024, close ? 6 : 3, TONE.iron, false);
    b.prism(0, 0, 0, 0.03, 0.15, 0.13, close ? 8 : 4, TONE.iron);
    if (close) onTable(b, topZ, true);
  });
}

/** One table with its chairs (or the wall bench) at a level of detail, in one of the set's looks. */
export function tableSet(id: TableSetId, level: SetLevel, look = 0): TerraceMesh {
  const b = new Builder(), name = `${id}-${level}-${look}`;
  if (id === 'set-wall') { wallSet(b, level); return b.done(name); }
  const L = LAYOUT[id], K = SET_LOOKS[id][look % SET_LOOKS[id].length];
  table(b, K.table, L.half, L.z, K.top, level);
  if (level === 'close') onTable(b, L.z, look % 2 === 1);
  const draw = level === 'close' ? () => CLOSE_CHAIR[K.chair](b) : level === 'near' ? () => nearChair(b, K.chair) : () => farChair(b, K.chair);
  // Nobody pushes a chair back quite straight.
  const turn = [0.1, -0.14, 0.16, -0.07];
  for (let i = 0; i < L.chairs; i++) {
    const a = L.chairs === 2 ? i * Math.PI : i * Math.PI / 2;
    b.placed(-L.out * Math.cos(a), -L.out * Math.sin(a), a + turn[i], draw);
  }
  return b.done(name);
}
