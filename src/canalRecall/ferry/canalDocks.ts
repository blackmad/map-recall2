import { nearestOnLand, type Point, type Segment, type Terminal } from './network';

/**
 * Curated Amsterdam canalboat docks where a cyclist can board a canalboat
 * (and where a canalboat or ferry can dock back onto a bike).
 *
 * Coordinates are verified against `streets-routing.json` and `piers-v1`:
 * each dock sits on a real quay or pontoon within ~18 m of a rideable street
 * and directly beside navigable canal/river water.
 */
export interface CanalDockSpec {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

export const CANAL_BOAT_DOCKS: readonly CanalDockSpec[] = [
  { id: 'prins-hendrikkade', name: 'Prins Hendrikkade', lat: 52.377587, lng: 4.898142 },
  { id: 'rokin', name: 'Rokin', lat: 52.368881, lng: 4.892640 },
  { id: 'westermarkt', name: 'Westermarkt', lat: 52.37509, lng: 4.88362 },
  { id: 'stadhouderskade', name: 'Rijksmuseum / Leidseplein', lat: 52.361846, lng: 4.882592 },
  { id: 'amstel-blauwbrug', name: 'Amstel / Blauwbrug', lat: 52.367149, lng: 4.899707 },
  { id: 'oosterdok-nemo', name: 'Oosterdok / NEMO', lat: 52.375452, lng: 4.910880 },
  { id: 'entrepotdok-artis', name: 'Entrepotdok / Artis', lat: 52.368323, lng: 4.915185 },
  { id: 'mauritskade-amstel', name: 'Mauritskade / Amstel', lat: 52.359534, lng: 4.906509 },
  { id: 'jozef-israelskade', name: 'Jozef Israëlskade', lat: 52.348205, lng: 4.893892 },
  { id: 'nassaukade-west', name: 'Nassaukade / Westerpark', lat: 52.377434, lng: 4.877259 },
  { id: 'olympisch-stadion', name: 'Olympisch Stadion', lat: 52.343331, lng: 4.852448 },
];

/**
 * Build `canal-dock` access segments linking each dock to its nearest street.
 * Like `ferry-access`, segments carry an empty `name` so they never become
 * street quiz questions, distractors, or spoiler candidates.
 */
export function canalDockSegments(
  land: readonly Segment[],
  project: (lat: number, lng: number) => Point,
  docks: readonly CanalDockSpec[] = CANAL_BOAT_DOCKS,
): Segment[] {
  const out: Segment[] = [];
  for (const dock of docks) {
    const point = project(dock.lat, dock.lng);
    const nearest = nearestOnLand(point, land);
    if (nearest.distance > 240) continue;
    const terminal: Terminal = {
      ...point,
      id: `canal-dock:${dock.id}`,
      name: dock.name,
      land: { x: nearest.x, y: nearest.y },
      kind: 'boat',
    };
    out.push({
      points: [terminal.land, terminal],
      type: 'canal-dock',
      width: 18,
      ferryTerminal: terminal,
      name: '',
      label: `${dock.name} boat dock`,
    });
  }
  return out;
}
