/**
 * Lane blank-walls pass 4 (`?narrowFacetWindows`), measurement 2: for each upper cell of the bay atlas, the other upper
 * cells of the same archetype whose window has the same head, sill, frame and sash and a narrower width (one or two
 * lights), so a narrow facet could draw one of those windows whole instead of plain wall.
 *
 *   node --import tsx scripts/look/narrow-facet-cells.ts [cell ...]     (cell: archetype:style, e.g. c19:7; default all)
 *
 * "Same family" is read off the painter's inputs (bayLook.ts bayPreset): every preset field but the window count,
 * `openingOccupancy`, `proportions`, `pair` and the ground/entrance assemblies (which the upper cell does not paint) must
 * be equal, and the window's sill and head (facadeOpenings.ts bayVariantOpenings) within 1 % of the storey.
 */
import '../world/useBrowserMath.ts';
import { BAY_ENTRIES, bayVariant } from '../../src/canalRecall/bayLook.ts';
import { bayVariantOpenings } from '../../src/canalRecall/facadeOpenings.ts';

const WIDTH_KEYS = new Set(['windows', 'openingOccupancy', 'proportions', 'pair', 'groundAssembly', 'entranceAssembly', 'kind', 'groundWide']);
const uppers = BAY_ENTRIES.filter(e => e.kind === 'upper');
const sig = (e: (typeof uppers)[number]) => JSON.stringify(Object.entries(bayVariant(e)).filter(([k]) => !WIDTH_KEYS.has(k)).sort());
const name = (e: (typeof uppers)[number]) => `${e.archetype}:${e.style}${e.smooth ? ':smooth' : ''}`;
const want = process.argv.slice(2);
for (const e of uppers) {
  if (want.length && !want.includes(name(e))) continue;
  const o = bayVariantOpenings(bayVariant(e)).upper, w = Math.max(...o.axes.map((_, i) => o.widths?.[i] ?? o.width));
  const same = uppers.filter(c => c !== e && c.archetype === e.archetype && sig(c) === sig(e)).map(c => {
    const q = bayVariantOpenings(bayVariant(c)).upper, cw = Math.min(...q.axes.map((_, i) => q.widths?.[i] ?? q.width));
    return { c, cw, sill: Math.abs(q.sill - o.sill) < 0.01 && Math.abs(q.head - o.head) < 0.01 };
  }).filter(x => x.cw < w - 1e-6 && x.sill);
  const v = bayVariant(e);
  console.log(`${name(e)} layer ${e.layer} windows ${v.windows} width ${w.toFixed(3)} of the cell sill ${o.sill.toFixed(3)} head ${o.head.toFixed(3)} sash ${v.sash ?? '-'} lintel ${v.lintel ?? '-'} head ${(v as { head?: string }).head ?? '-'} frame ${v.frameTone ?? '-'} | narrower same-family: ${same.length ? same.map(x => `${name(x.c)} (layer ${x.c.layer}, ${x.cw.toFixed(3)})`).join(', ') : 'none'}`);
}
