// Real playgrounds and children's farms (David, 2026-12-22: "only if they were exact with what was there"). A place is
// built only from things a dated photo shows; `unconfirmed` lists what the photos leave open, and nothing is made up to
// fill it. Coordinates are metres east and north of the place's own origin, read from the 2026 aerial photo and the city's
// street panoramas (HISTORY.md has the method).
import type { IconSoup } from '../streetIcons/soup';

export interface PlayPart {
  id: string;
  /** Where the part's ground is read, metres from the place's origin; its model is drawn about this point. */
  foot: [number, number];
  /** Radians about z. The model's own +x and +y are east and north when this is 0. */
  yaw?: number;
  build(b: IconSoup): void;
}
export interface PlayPlace {
  id: string; name: string; kind: 'playground' | 'childrens-farm';
  /** [lat, lng] of the origin. */
  origin: [number, number];
  /** Outline of the place, metres from the origin: generic park pieces inside it are left out (own-ground/apply-play-places.ts). */
  outline: [number, number][];
  /** Where the city's map has hedge and the photos have none: hedge corners inside this ring are dropped. */
  noHedge?: [number, number][];
  /** Where the city's map has a wall that the place's own models replace, or that the photos have not: wall corners inside this ring are dropped. */
  noWall?: [number, number][];
  /** Where the city's map has a bench that the photos have not, or that the place models itself. */
  noBench?: [number, number][];
  parts: PlayPart[];
  /** Register buildings the place's own models replace. */
  pands: string[];
  /** Heights, metres, for trees the city's tree register lists here without one, by register id. */
  trees?: Record<string, number>;
  /** The photos it was read from, newest first. */
  photos: string[];
  unconfirmed: string[];
}
