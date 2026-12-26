/**
 * What the page would work out for a ground cell from the streets, the road survey and the relief, although it comes out
 * the same every time: its ramps and tunnels, and the edges the survey gives its measured bridge decks. Written beside
 * the finished surfaces (finishedGround.ts), read by GroundStore.plansFrom. Pure.
 */
import type { Cut } from './tunnels.js';

export interface Sides { left: Float64Array; right: Float64Array }
/** A deck's edges and caps from the road survey (bridgeGaps.ts surveyDeckEdges, surveyDeckCaps); null: the survey says nothing. */
export interface DeckSurvey { edges: Sides | null; caps: Sides | null }
export interface CellPlan { cuts: Cut[]; decks: Record<string, DeckSurvey> }

// JSON knows no Infinity ("no cap here"): written as null. A cut holds only finite numbers.
type Row = (number | null)[];
type Rows = [Row, Row] | null;
const rows = (s: Sides | null): Rows => s && [s.left, s.right].map(a => Array.from(a, v => { if (Number.isNaN(v) || v === -Infinity) throw new Error('a deck edge that is no number'); return v === Infinity ? null : v; })) as Rows;
const sides = (r: Rows): Sides | null => r && { left: Float64Array.from(r[0], v => v ?? Infinity), right: Float64Array.from(r[1], v => v ?? Infinity) };

export const packPlan = (p: CellPlan): Uint8Array => new TextEncoder().encode(JSON.stringify({ cuts: p.cuts, decks: Object.fromEntries(Object.entries(p.decks).map(([id, d]) => [id, [rows(d.edges), rows(d.caps)]])) }));
export function readPlan(bytes: Uint8Array): CellPlan {
  const p = JSON.parse(new TextDecoder().decode(bytes)) as { cuts: Cut[]; decks: Record<string, [Rows, Rows]> };
  return { cuts: p.cuts, decks: Object.fromEntries(Object.entries(p.decks).map(([id, [e, c]]) => [id, { edges: sides(e), caps: sides(c) }])) };
}
