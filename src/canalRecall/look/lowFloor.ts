/**
 * The lower floor of a house on a dike. Its front stands on the high street, so the game stands the whole house there (ownGround/placement.ts
 * frontBase) and stretches its walls down to the low ground behind (drapeRange): a storey of blank brick where the real house has its kitchen
 * and garden door (David, 2 Jan 2027: "that this house displays correctly from behind"). `lowFloor.data.ts` names the walls that stand a storey
 * or more over their ground; the mesher lays that storey on them, in the house's own windows.
 *
 * It is one quad a storey, `LOW_FLOOR.outM` proud of the stretched wall, its top no more than `riseM` over the house's base: drapeRange moves such a quad with the
 * house instead of pulling its corners to the ground.
 */
import { LOW_SIDES } from './lowFloor.data.js';

export const LOW_FLOOR = {
  /** the ground lies at least this far under the base along the whole wall */ minDropM: 1.25,
  /** a storey lower than `fullM` reaches up to `riseM` over the base, under the sills of the floor above: a house's street floor lies a step or two up */ fullM: 2.5, riseM: 0.45,
  /** a storey is at most this high; a deeper drop takes two */ maxStoreyM: 3.1,
  /** a wall at least this wide */ minWallM: 2.4,
  outM: 0.03,
  /** how far a wall may turn from the side the table names (cosine of 12 degrees) */ sideCos: 0.978,
  /** a garden door stands on a storey whose foot is at most this far over the ground */ doorStepM: 0.25,
} as const;

/** One side of a house: the way it faces (unit vector, east and north) and the least depth of the ground under its base (m). */
export interface LowSide { nx: number; ny: number; dropM: number }

/** A side as two base-36 digits: the bearing in tens of degrees, the drop in decimetres over `minDropM`. */
export const packSide = (bearingDeg: number, dropM: number): string => (Math.round(((bearingDeg % 360) + 360) % 360 / 10) % 36).toString(36) + Math.max(0, Math.min(35, Math.floor((dropM - LOW_FLOOR.minDropM) * 10 + 1e-6))).toString(36);
export function unpackSides(s: string): LowSide[] {
  const out: LowSide[] = [];
  for (let i = 0; i + 1 < s.length; i += 2) {
    const a = parseInt(s[i], 36) * 10 * Math.PI / 180;
    out.push({ nx: Math.sin(a), ny: Math.cos(a), dropM: LOW_FLOOR.minDropM + parseInt(s[i + 1], 36) / 10 });
  }
  return out;
}

let table: Map<string, string> | undefined;
const all = () => table ??= new Map(LOW_SIDES.split(' ').filter(Boolean).map(e => { const k = e.indexOf(':'); return [e.slice(0, k), e.slice(k + 1)]; }));
/** A pand's low sides, by its BAG number with or without the NL.IMBAG.Pand. prefix. */
export function lowSidesOf(id: string): LowSide[] {
  const m = /(\d{16})$/.exec(id), s = m && m[1].startsWith('0363100012') ? all().get(Number(m[1].slice(10)).toString(36)) : undefined;
  return s ? unpackSides(s) : [];
}

/** The storeys on a drop: how many, each one's height, how far the top one rises over the base, and what is left between the lowest and the ground. */
export function lowStoreys(dropM: number, mayRise = true): { n: number; storeyM: number; riseM: number; leftM: number } | null {
  if (dropM < LOW_FLOOR.minDropM - 1e-6) return null;
  const riseM = mayRise ? Math.max(0, Math.min(LOW_FLOOR.riseM, LOW_FLOOR.fullM - dropM)) : 0, h = dropM + riseM;
  const n = Math.max(1, Math.round(h / 2.8)), storeyM = Math.min(LOW_FLOOR.maxStoreyM, h / n);
  return { n, storeyM, riseM, leftM: h - n * storeyM };
}

export interface LowPiece { /** metres along the wall */ a0: number; a1: number; /** over the base, the foot under it */ z0: number; z1: number; /** cells across and up */ cells: number; rows: number; door: boolean }
/**
 * The pieces of a wall's lower floor between `a0` and `a1`: whole cells of about `bayM`, a garden door in the middle one of a wall with room for it
 * and a window beside it, where the floor reaches the ground.
 */
export function lowPieces(a0: number, a1: number, dropM: number, bayM: number, withDoor: boolean, mayRise = true): LowPiece[] {
  const st = lowStoreys(dropM, mayRise), w = a1 - a0;
  if (!st || w < LOW_FLOOR.minWallM) return [];
  const cells = Math.max(1, Math.round(w / bayM)), bw = w / cells, foot = st.riseM - st.n * st.storeyM;
  const door = withDoor && cells >= 2 && st.leftM <= LOW_FLOOR.doorStepM ? Math.floor(cells / 2) : -1;
  if (door < 0) return [{ a0, a1, z0: foot, z1: st.riseM, cells, rows: st.n, door: false }];
  const low = foot + st.storeyM, row = (c0: number, c1: number, isDoor: boolean): LowPiece[] => c1 > c0 ? [{ a0: a0 + c0 * bw, a1: a0 + c1 * bw, z0: foot, z1: low, cells: c1 - c0, rows: 1, door: isDoor }] : [];
  return [...row(0, door, false), ...row(door, door + 1, true), ...row(door + 1, cells, false),
    ...(st.n > 1 ? [{ a0, a1, z0: low, z1: st.riseM, cells, rows: st.n - 1, door: false }] : [])];
}

/** `?lowFloors=0` (or `LOW_FLOORS=0`): blank walls under the base, as before. */
export function lowFloorsOn(): boolean {
  const g = globalThis as { __canalRecallLowFloors?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallLowFloors === 'boolean') return g.__canalRecallLowFloors;
  return !/[?&]lowFloors=(0|false|off)\b/.test(g.location?.search ?? '') && g.process?.env?.LOW_FLOORS !== '0';
}
