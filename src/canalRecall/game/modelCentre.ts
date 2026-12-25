// Where a modelled landmark's label stands. The extract's centre is the middle of whatever OSM or Wikidata maps under the
// name, which can be a whole museum complex: the Anne Frank House label stood 34 m down the Prinsengracht from the canal
// house, and the Rijksmuseum's 104 m from the building's middle, outside it on the Hobbemakade side.

import type { LatLng } from './extracts';

interface Footprint { centre: readonly number[]; headingDegrees: number; lengthMetres: number; widthMetres: number }

/** Metres a centre may stand outside its building before it moves onto it (a survey point at the kerb is fine). */
export const BESIDE_M = 3;
/** Past this the name means more than the building: Roeterseiland's label belongs to the campus, 124 m from hall A. */
export const CAMPUS_M = 40;

/** Metres from (lat, lng) to the footprint, 0 inside. Which side the heading runs along differs per model, so the nearer reading counts. */
export function metresBeside(center: readonly number[], f: Footprint): number {
  const north = (center[0] - f.centre[1]) * 111195, east = (center[1] - f.centre[0]) * 111320 * Math.cos(f.centre[1] * Math.PI / 180);
  const th = f.headingDegrees * Math.PI / 180, along = Math.abs(east * Math.sin(th) + north * Math.cos(th)), across = Math.abs(east * Math.cos(th) - north * Math.sin(th));
  const out = (length: number, width: number) => Math.hypot(Math.max(0, along - length / 2), Math.max(0, across - width / 2));
  return Math.min(out(f.lengthMetres, f.widthMetres), out(f.widthMetres, f.lengthMetres));
}

/** The extract's centre [lat, lng], or the model's own when that centre stands just beside the building. */
export function onModel(center: LatLng, footprint: Footprint | null | undefined): LatLng {
  if (!footprint) return center;
  const off = metresBeside(center, footprint);
  return off > BESIDE_M && off <= CAMPUS_M ? [footprint.centre[1], footprint.centre[0]] : center;
}
