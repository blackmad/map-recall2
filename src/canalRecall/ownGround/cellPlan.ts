/**
 * What the page would work out for a ground cell from the streets, the road survey, the water and the relief, although it
 * comes out the same every time: its ramps and tunnels, the edges the survey gives its measured bridge decks, the decks of
 * the bridges only the map knows, and its water, opened under the bridges. Written beside the finished surfaces
 * (finishedGround.ts), read by GroundStore.plansFrom. Pure.
 */
import type { DeckProfile } from '../elevation/bridgeDeck.js';
import type { Cut } from './tunnels.js';
import type { WaterGeometry } from './water.js';

export interface Sides { left: Float64Array; right: Float64Array }
/** A deck's edges and caps from the road survey (bridgeGaps.ts surveyDeckEdges, surveyDeckCaps); null: the survey says nothing. */
export interface DeckSurvey { edges: Sides | null; caps: Sides | null }
/** The decks a cell's plan places for OSM bridge ways (groundStore.ts planWayDecks) when nothing round it is planned yet. */
export interface WayDeckPlan { profiles: DeckProfile[]; /** Ways of the plan's components. */ done: number[]; /** Those of them looked at for a deck. */ ways: number[]; /** Standing decks placed (stackDecks.ts). */ stack: string[] }
/** A cell's water as the page holds it, and the water found beside each bridge way's opening (wayDecks.ts capDeckSides). */
export interface PlannedWater { geo: WaterGeometry; sides: [string, [number, number]][] }
export interface CellPlan { cuts: Cut[]; decks: Record<string, DeckSurvey>; wayDecks: WayDeckPlan; water: PlannedWater | null }

// ------------------------------------------------------------------ the file
//
// A head of JSON and one block of numbers behind it. A Float64Array stands in the head as [kind, start, length] and is
// read as a view of the block, so a thousand stations cost the page one object and no garbage.

const KINDS = { f: Float64Array, b: Uint8Array } as const;
type Kind = keyof typeof KINDS;
const MAGIC = 0x4e414c50; // 'PLAN'

export function packTables(value: unknown): Uint8Array {
  const parts: Uint8Array[] = [];
  let bytes = 0;
  const walk = (v: unknown): unknown => {
    if (typeof v === 'number' && !Number.isFinite(v)) { if (Number.isNaN(v)) throw new Error('a plan with a number that is none'); return { $n: v > 0 ? 1 : -1 }; }
    if (v === null || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(walk);
    if (ArrayBuffer.isView(v)) {
      const kind = (Object.keys(KINDS) as Kind[]).find(k => v instanceof KINDS[k]);
      if (!kind) throw new Error('a plan with a table of another kind');
      if (kind === 'f' && (v as Float64Array).some(Number.isNaN)) throw new Error('a plan with a number that is none');
      const at = bytes, n = (v as Float64Array | Uint8Array).length, size = v.byteLength + 7 & ~7, copy = new Uint8Array(size);
      copy.set(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)); parts.push(copy); bytes += size;
      return { $t: [kind, at, n] };
    }
    if (Object.getPrototypeOf(v) !== Object.prototype) throw new Error('a plan with more than plain data');
    return Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => [k, walk(x)]));
  };
  const head = new TextEncoder().encode(JSON.stringify(walk(value))), start = 8 + head.length + 7 & ~7, out = new Uint8Array(start + bytes);
  new DataView(out.buffer).setUint32(0, MAGIC, true); new DataView(out.buffer).setUint32(4, head.length, true);
  out.set(head, 8);
  let at = start;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

export function readTables(file: Uint8Array): unknown {
  const bytes = file.byteOffset % 8 ? file.slice() : file, view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 8 || view.getUint32(0, true) !== MAGIC) throw new Error('not a plan');
  const n = view.getUint32(4, true), start = bytes.byteOffset + (8 + n + 7 & ~7);
  // In place: the parsed head is nobody else's.
  const fill = (v: unknown): unknown => {
    if (v === null || typeof v !== 'object') return v;
    const o = v as Record<string, unknown>;
    if (o.$t) { const [kind, at, length] = o.$t as [Kind, number, number]; return new KINDS[kind](bytes.buffer as ArrayBuffer, start + at, length); }
    if (o.$n) return (o.$n as number) * Infinity;
    if (Array.isArray(v)) { if (typeof v[0] !== 'number' || v.some(x => typeof x === 'object')) for (let i = 0; i < v.length; i++) v[i] = fill(v[i]); return v; }
    for (const k in o) if (typeof o[k] === 'object') o[k] = fill(o[k]);
    return v;
  };
  return fill(JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + n))));
}

/** Rings as one row of numbers: all lengths, all corners. */
interface Rings { at: Float64Array; polygons: number[][]; shores: number[]; levels?: readonly number[]; shoreLevels?: readonly number[] }
function packWater({ polygons, shores, levels, shoreLevels }: WaterGeometry): Rings {
  return { at: Float64Array.from([...polygons.flat(2), ...shores.flat()].flat()), polygons: polygons.map(p => p.map(r => r.length)), shores: shores.map(r => r.length), levels, shoreLevels };
}
function readWater({ at, polygons, shores, levels, shoreLevels }: Rings): WaterGeometry {
  let i = 0;
  const ring = (n: number): [number, number][] => { const out: [number, number][] = []; for (let k = 0; k < n; k++, i += 2) out.push([at[i], at[i + 1]]); return out; };
  return { polygons: polygons.map(p => p.map(ring)), shores: shores.map(ring), ...(levels ? { levels } : {}), ...(shoreLevels ? { shoreLevels } : {}) };
}

export const packPlan = (p: CellPlan): Uint8Array => packTables({ ...p, water: p.water && { ...p.water, geo: packWater(p.water.geo) } });
export function readPlan(bytes: Uint8Array): CellPlan {
  const p = readTables(bytes) as Omit<CellPlan, 'water'> & { water: { geo: Rings; sides: PlannedWater['sides'] } | null };
  return { ...p, water: p.water && { geo: readWater(p.water.geo), sides: p.water.sides } };
}
