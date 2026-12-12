/**
 * `?narrowFacetWindows` (bentFrontFacets.ts narrowFacetFit): the upper cells of the bay atlas whose window is of the same
 * family as a given upper cell's and narrower, so a narrow facet can draw one of them whole. "Same family" is every
 * painter input (bayLook.ts bayVariant) but the window count, occupancy, proportions, pair and the ground/entrance
 * assemblies, with the window's sill and head within 1 % of the storey. Measured 2026-12-12 (scripts/look/
 * narrow-facet-cells.ts): the atlas holds one such pair, canal:6 -> canal:5. Read only with the flag on.
 */
import { BAY_ENTRIES, BAY_LAYER_COUNT, bayVariant } from './bayLook.js';
import { bayVariantOpenings, type OpeningRow } from './facadeOpenings.js';

const WIDTH_KEYS = new Set(['windows', 'openingOccupancy', 'proportions', 'pair', 'groundAssembly', 'entranceAssembly', 'kind', 'groundWide']);
type Upper = (typeof BAY_ENTRIES)[number];
const sig = (e: Upper) => JSON.stringify(Object.entries(bayVariant(e)).filter(([k]) => !WIDTH_KEYS.has(k)).sort());
const rowOf = (e: Upper): OpeningRow => bayVariantOpenings(bayVariant(e)).upper;
const widest = (r: OpeningRow) => Math.max(...r.axes.map((_, i) => r.widths?.[i] ?? r.width));
const narrowest = (r: OpeningRow) => Math.min(...r.axes.map((_, i) => r.widths?.[i] ?? r.width));

let memo: Map<number, Array<{ layer: number; row: OpeningRow }>> | null = null;
/** The narrower same-family upper cells of upper cell `layer`, widest window first; [] for any other layer. */
export function narrowerUpperCells(layer: number): ReadonlyArray<{ layer: number; row: OpeningRow }> {
  if (!memo) {
    memo = new Map();
    const uppers = BAY_ENTRIES.filter(e => e.kind === 'upper');
    for (const e of uppers) {
      const o = rowOf(e), w = widest(o), s = sig(e);
      const list = uppers.filter(c => c !== e && c.archetype === e.archetype && sig(c) === s).map(c => ({ layer: c.layer, row: rowOf(c) }))
        .filter(c => narrowest(c.row) < w - 1e-6 && Math.abs(c.row.sill - o.sill) < 0.01 && Math.abs(c.row.head - o.head) < 0.01)
        .sort((p, q) => widest(q.row) - widest(p.row));
      if (list.length) memo.set(e.layer, list);
    }
  }
  return layer < BAY_LAYER_COUNT ? memo.get(layer) ?? [] : [];
}
