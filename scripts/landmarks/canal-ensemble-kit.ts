/**
 * Helpers for the Centrum canal ensembles (lane rereview-ens-a-20261209): a row of canal houses, each its own BAG pand at its
 * own height, built as one hand block.
 *
 * `mansardPerPand`: 3DBAG draws each canal house's roof as many shards (a saddle cut at every chimney, dormer and rear step),
 * which read jumbled on the gallery card. Each listed pand gets its own `mansardShell` at its own eaves (the front cornice
 * line), so the row keeps its stepped roofline and every house reads as one roof; a pand not listed keeps 3DBAG's roof.
 * The new roof surfaces take their pand's index (mansardShell gives -1). Surfaces are returned in pand order of first
 * appearance; a pand's other surfaces keep their relative order.
 */
import {mansardShell, type MansardOpts} from './mansard-roof';

type Surf = {type: string; rings: number[][][]};

export function mansardPerPand<S extends Surf>(surfaces: S[], pandOf: number[], roofs: Record<number, MansardOpts>): {surfaces: S[]; pands: number[]} {
  const order: number[] = [];
  pandOf.forEach(p => { if (!order.includes(p)) order.push(p); });
  const outS: S[] = [], outP: number[] = [];
  for (const p of order) {
    const idx = pandOf.map((q, i) => (q === p ? i : -1)).filter(i => i >= 0);
    const sub = idx.map(i => surfaces[i]);
    const spec = roofs[p];
    if (!spec) { sub.forEach(s => { outS.push(s); outP.push(p); }); continue; }
    const r = mansardShell(sub as never, idx.map(() => p), spec);
    (r.surfaces as unknown as S[]).forEach((s, k) => { outS.push(s); outP.push(r.pands[k] === -1 ? p : r.pands[k]); });
  }
  return {surfaces: outS, pands: outP};
}

/** Window rows read off a rectified crop (metres above the crop's foot), scaled by `k` onto the model's wall height. */
export const scaleRows = (rows: [number, number][], k: number): [number, number][] =>
  rows.map(([a, b]) => [Math.round(a * k * 100) / 100, Math.round(b * k * 100) / 100]);
