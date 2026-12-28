/**
 * Shops hidden by custom models (2026-12-25, David: "those need cuts").
 *
 * A model that replaces a generated building takes the generated shop front with it; the live shop layer draws only
 * where the model has a retail bay. A shop pand on record whose drawing model has no bay is hidden. The count may only
 * fall (scripts/retail-bays/hidden-shops.ts, HIDDEN_SHOPS_CEILING).
 */

export interface HiddenShopModel { id: string; suppressOsmIds?: readonly string[]; chunkPands?: ReadonlyArray<{ buildingId: string }> }
export interface HiddenShop { model: string; pand: string; template: string; word: string }

/** Block faces whose shop rooms are baked into the model on purpose (P.C. Hooftstraat and neighbours, PR 621). */
export const BAKED_ROOM_MODEL_PREFIXES: readonly string[] = ['chunk-face-hooft-', 'chunk-face-baerle-', 'chunk-face-schuyt-'];

/** Templates that are no shop at all (an empty unit draws nothing to hide). */
const NOT_A_SHOP = new Set(['vacant']);

export function hiddenShops(
  buildings: Record<string, readonly unknown[]>,
  templates: readonly string[],
  models: readonly HiddenShopModel[],
  bayPands: ReadonlySet<string>,
  /** Landmarks whose shop fronts are fitted by hand (retailFit/retail-fits.json, published): their shops show. */
  fittedModels: ReadonlySet<string> = new Set(),
  /** Offices, practices and schools on record as shops (data/retail-ground/not-a-shop.json), by BAG number. */
  notShops: ReadonlySet<string> = new Set(),
): HiddenShop[] {
  const cover = new Map<string, string>();
  for (const m of models) {
    for (const id of m.suppressOsmIds ?? []) if (id.startsWith('NL.IMBAG.Pand.') && !cover.has(id)) cover.set(id, m.id);
    for (const p of m.chunkPands ?? []) if (!cover.has(p.buildingId)) cover.set(p.buildingId, m.id);
  }
  const out: HiddenShop[] = [];
  for (const [pand, row] of Object.entries(buildings)) {
    const template = templates[row[0] as number] ?? '';
    if (NOT_A_SHOP.has(template)) continue;
    const model = cover.get(pand);
    if (!model || fittedModels.has(model) || BAKED_ROOM_MODEL_PREFIXES.some(p => model.startsWith(p))) continue;
    const short = pand.slice('NL.IMBAG.Pand.'.length);
    if (notShops.has(short)) continue;
    if (bayPands.has(pand) || bayPands.has(short)) continue;
    out.push({ model, pand, template, word: typeof row[3] === 'string' ? row[3] : '' });
  }
  return out.sort((a, b) => a.model.localeCompare(b.model) || a.pand.localeCompare(b.pand));
}
