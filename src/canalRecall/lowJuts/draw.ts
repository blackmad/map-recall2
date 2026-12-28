/** The mesher's side of the low juts (table.ts): the flat front, and each jut again as a low building of its own. */
import type { MeshBuilding } from '../threeBuildingMesh.js';
import { PLAIN_PIECE_M } from '../roofPartsMesh.js';
import { cutJut, cutLowJuts, lowJutsOn, unpackLowJuts, type LowJut } from './table.js';

/** Roofing felt. The house's own lid takes its roof tiles' colour, and a porch under a red roof is not red. */
const FELT = '#77746e';

type Properties = Readonly<Record<string, unknown>>;
/** A landmark kit, a described front and a row of one design lay their own walls on the outline as it is filed. */
export const takesLowJuts = (p: Properties): boolean =>
  !!p.lowJuts && lowJutsOn() && !p.kitWall && !p.kitRoof && !p.largeTier && !p.frontCarrier && !p.rowSeries && !p.rowFront && !p.archUnit && !p.streetAppearance;

/** The juts to take off this building, as they lie on its filed outline. */
export function lowJutsOf(p: Properties, filed: number[][][][]): LowJut[] {
  return takesLowJuts(p) ? unpackLowJuts(p.lowJuts, filed[0]?.[0]?.[0]).filter(j => filed.some(rings => cutJut(rings[0], j.outline))) : [];
}

/**
 * `pieces`: what is drawn of the building (one, or its parts of different height); `filed`: its outline in the tiles. Each
 * jut comes off the piece it stands on and is drawn from the ground to its own top in the building's wall, flat-topped.
 */
export function withLowJuts(pieces: MeshBuilding[], p: Properties | undefined, filed: number[][][][]): MeshBuilding[] {
  const whole = pieces[0];
  if (!p || !whole || whole.surveyedEnvelope || whole.gardenRoom || whole.rowSeries) return pieces;
  const juts = lowJutsOf(p, filed);
  if (!juts.length) return pieces;
  const id = whole.partOf ?? whole.id, out = pieces.map(b => { const polygons = cutLowJuts(b.polygons, juts); return polygons === b.polygons ? b : { ...b, polygons }; });
  // Not over a piece it is still part of: a cut between two heights can run through a jut.
  const free = juts.filter(j => !out.some(b => b.polygons.some(rings => j.outline.slice(1, -1).some(c => rings[0].some(q => q[0] === c[0] && q[1] === c[1])))));
  free.forEach((j, i) => {
    if (!(j.heightM > 0) || j.heightM + 0.5 > whole.heightM) return;
    const plain = j.heightM < PLAIN_PIECE_M, quiet = whole.shopRun?.quiet;
    out.push({
      ...whole, id: `${id}:low${i}`, partOf: id, rangeOwner: id, polygons: [[[...j.outline, j.outline[0]]]], heightM: whole.minHeightM + j.heightM,
      roof: undefined, setbackCrown: false, designSlice: undefined, measuredRoof: undefined, specGlass: undefined, extras: false,
      shop: false, shopfront: false, shopRun: undefined, retailFront: undefined, chain: undefined, signature: undefined, stoop: undefined,
      ...(quiet ? { groundHex: quiet.groundHex, ...(quiet.accentHex ? { accentHex: quiet.accentHex } : {}), ...(whole.layers && quiet.ground !== undefined ? { layers: { ...whole.layers, ground: quiet.ground } } : {}) } : {}),
      ...(whole.lid ? { lid: { ...whole.lid, hex: FELT } } : {}),
      ...(whole.flatRoof ? { flatRoof: { ...whole.flatRoof, box: false } } : {}), ...(plain ? { bare: true } : {}),
    });
  });
  return out;
}
