/**
 * What grows in the beds: plants the city itself plants, by the kind of bed. The register of green gives a bed's kind, not
 * its species, so which of these stands in which bed is a rule; the lists and their weights are read from:
 *
 *  - Gemeente Amsterdam, plants bought for the city, "Teeltcontract Beplanting", 2 February 2026
 *    https://www.tenderned.nl/papi/tenderned-rs-tns/v2/publicaties/412394/documenten/13670173/content
 *  - Gemeente Amsterdam and Amsterdam Weerproof, Boomspiegelgids (under street trees), April 2025
 *    https://weerproof.nl/app/uploads/2025/06/boomspiegelgids_AmsterdamWeerproof.pdf
 *  - Gemeente Amsterdam, planting of the Weespertrekvaartbuurt (hedges), December 2024
 *    https://www.tenderned.nl/papi/tenderned-rs-tns/v2/publicaties/424077/documenten/14173182/content
 *  - How often each look occurs, and the heights: 177 beds read from street photos of 420 picked at random (Antigravity, 45 of
 *    53 known ones right). Shrubs and ground cover are mostly small-leaved, 0.7 m; laurel and mahonia 1 bed in 15; lavender
 *    and its like 1 in 20 of the perennial beds; 8 beds in 10 show no flower.
 *
 * Pure: no THREE, no DOM. Tested in planting.test.ts.
 */
import type { PlantKind } from './plantingData.ts';
import type { PlantModel } from './plantingModels.ts';

export interface Species {
  name: string;
  /** Its shape (plantingModels.ts). */ model: PlantModel;
  /** sRGB: the leaves, or on `bloom` and `spike` the flowers. */ hex: string;
  /** Height, metres. */ h: readonly [number, number];
  /** Its share of the beds of its kind. */ share: number;
}
const s = (name: string, model: PlantModel, hex: string, lo: number, hi: number, share = 1): Species => ({ name, model, hex, h: [lo, hi], share });

const GRASSES = [
  s('Calamagrostis acutiflora', 'tussock', '#b3ab6c', 0.95, 1.25, 2), s('Deschampsia cespitosa', 'tussock', '#9cab62', 0.6, 0.85, 2),
  s('Molinia caerulea', 'tussock', '#a3a95a', 0.7, 1), s('Carex morrowii', 'tussock', '#7f9c58', 0.35, 0.5, 2),
];
/** Low perennials that close over the earth. */
const MAT = [
  s('Geranium macrorrhizum', 'leafy', '#86a95a', 0.3, 0.45, 3), s('Geranium Rozanne', 'bloom', '#8d86cf', 0.35, 0.5, 2), s('Alchemilla mollis', 'leafy', '#93a865', 0.35, 0.5, 2),
  s('Vinca minor', 'leafy', '#5f8a4e', 0.2, 0.3, 2), s('Epimedium', 'leafy', '#8ba25a', 0.25, 0.4), s('Luzula sylvatica', 'tussock', '#82a052', 0.35, 0.45), s('Waldsteinia ternata', 'leafy', '#6f9650', 0.2, 0.28),
];
export const SPECIES: Record<PlantKind, readonly Species[]> = {
  // Bosplantsoen: native shrubs, mixed.
  wood: [s('Corylus avellana', 'bush0', '#7ea256', 2.2, 3.3, 3), s('Crataegus monogyna', 'bush0', '#6d9449', 2, 3.2, 2), s('Cornus sanguinea', 'bush0', '#88a457', 1.9, 2.8, 2), s('Acer campestre', 'bush0', '#8aa851', 2.2, 3.3), s('Prunus padus', 'bush1', '#6c9350', 2.2, 3.2), s('Ilex aquifolium', 'bush1', '#557d47', 1.9, 2.8)],
  tall: [s('Prunus laurocerasus', 'bush1', '#6b9749', 1.4, 2, 3), s('Cotoneaster salicifolius', 'bush0', '#6f8f4f', 1.5, 2.1, 2), s('Elaeagnus ebbingei', 'bush1', '#93a57a', 1.5, 2.1, 2), s('Kerria japonica', 'bush0', '#92ae58', 1.4, 1.9), s('Weigela', 'bush0', '#86a45a', 1.4, 1.9), s('Hydrangea paniculata', 'bloom', '#e6e2d0', 1.3, 1.7)],
  shrub: [
    s('Symphoricarpos chenaultii Hancock', 'bush0', '#84a562', 0.75, 1.05, 5), s('Cotoneaster', 'bush0', '#6f9152', 0.6, 1.0, 5), s('Lonicera nitida', 'bush0', '#8ea653', 0.6, 0.95, 3), s('Prunus laurocerasus Otto Luyken', 'bush1', '#648f47', 0.85, 1.2, 1),
    s('Mahonia aquifolium', 'bush1', '#6a8c4c', 0.8, 1.1, 1), s('Spiraea japonica', 'bloom', '#cf8fa6', 0.7, 0.95, 0.7), s('Ribes alpinum', 'bush0', '#92ad5a', 0.9, 1.3), s('Deutzia gracilis', 'bush0', '#89a95b', 0.8, 1.1), s('Sorbaria sorbifolia Sem', 'leafy', '#98ab57', 0.8, 1.1, 1.5),
  ],
  cover: [
    s('Symphoricarpos chenaultii Hancock Low', 'leafy', '#84a562', 0.5, 0.8, 5), s('Cotoneaster dammeri', 'leafy', '#66894a', 0.3, 0.45, 4), s('Lonicera nitida Maigruen', 'leafy', '#93ab55', 0.4, 0.6, 2), s('Hedera helix', 'leafy', '#5c8449', 0.25, 0.35, 2),
    s('Vinca minor', 'leafy', '#648d50', 0.22, 0.32), s('Rubus tricolor', 'leafy', '#71934f', 0.3, 0.45), s('Hypericum calycinum', 'bloom', '#d9b84a', 0.35, 0.45, 0.5), s('Potentilla fruticosa', 'bloom', '#e3d9a2', 0.45, 0.6, 0.5),
  ],
  perennial: [
    ...MAT, s('Nepeta faassenii', 'spike', '#9b95c9', 0.4, 0.6, 0.6), s('Lavandula angustifolia', 'spike', '#8f84bd', 0.45, 0.6, 0.6), s('Salvia nemorosa', 'spike', '#7c68ac', 0.45, 0.65, 0.4), s('Persicaria amplexicaulis', 'spike', '#b8637c', 0.75, 1.05, 0.4),
    s('Aster ageratoides', 'bloom', '#dcd8e4', 0.55, 0.8, 2), s('Hemerocallis', 'tussock', '#7f9c58', 0.5, 0.7, 2.5), s('Carex morrowii', 'tussock', '#7f9c58', 0.35, 0.5, 2), s('Deschampsia cespitosa', 'tussock', '#9cab62', 0.6, 0.85),
  ],
  rose: [s('Rosa rugosa Dagmar Hastrup', 'bloom', '#e3b6c6', 0.8, 1.05, 3), s('Rosa The Fairy', 'bloom', '#dd9fb0', 0.55, 0.75, 2), s('Rosa, white ground cover', 'bloom', '#ece8dc', 0.5, 0.7, 2), s('Rosa, red', 'bloom', '#b8434e', 0.6, 0.85)],
  annual: [s('Pelargonium', 'bloom', '#cc5a62', 0.3, 0.4), s('Begonia', 'bloom', '#e6a9b4', 0.25, 0.35), s('Tagetes', 'bloom', '#e0a63c', 0.25, 0.35), s('Petunia', 'bloom', '#a06bb0', 0.25, 0.35)],
  hedge: [s('Carpinus betulus', 'hedge', '#7f9f50', 0, 0, 3), s('Ligustrum', 'hedge', '#74994f', 0, 0, 3), s('Taxus baccata', 'hedge', '#567a45', 0, 0, 2), s('Crataegus monogyna', 'hedge', '#6d944b', 0, 0), s('Fagus sylvatica', 'hedge', '#86a354', 0, 0)],
  grass: GRASSES,
  prairie: [...GRASSES, s('Persicaria amplexicaulis', 'spike', '#b8637c', 0.75, 1.05, 2), s('Salvia nemorosa', 'spike', '#7c68ac', 0.5, 0.7, 2), s('Aster ageratoides', 'bloom', '#dcd8e4', 0.55, 0.8, 2), s('Echinacea', 'bloom', '#c98aa4', 0.6, 0.85)],
  mat: MAT,
};
/** How many species a bed has. A shrub bed is one kind in a block; a bed of perennials is a handful, each in its own patch. */
const MIX: Record<PlantKind, number> = { wood: 6, tall: 2, shrub: 2, cover: 1, perennial: 4, rose: 1, annual: 2, hedge: 1, grass: 2, prairie: 6, mat: 2 };
/** Width of a patch of one species, metres; 0: every plant is its own. */
export const DRIFT_M: Record<PlantKind, number> = { wood: 0, tall: 7, shrub: 9, cover: 0, perennial: 2.6, rose: 0, annual: 2.2, hedge: 0, grass: 3, prairie: 1.6, mat: 4 };

const scramble = (n: number): number => { let h = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return (h ^ (h >>> 15)) >>> 0; };
/** A species of `kind` by weight, `r` 0..2^32. */
function draw(kind: PlantKind, r: number): Species {
  const list = SPECIES[kind]; let left = (r / 2 ** 32) * list.reduce((n, q) => n + q.share, 0);
  return list.find(q => (left -= q.share) < 0) ?? list[list.length - 1];
}
/** What stands in patch `drift` of the bed with this seed. */
export const speciesOf = (kind: PlantKind, seed: number, drift: number): Species => draw(kind, scramble(seed + Math.imul(1 + (drift % MIX[kind]), 0x9e3779b1)));
