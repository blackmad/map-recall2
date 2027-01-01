/**
 * Plan frame of Rode Kruisstraat 8, school gym hall (BAG pand 0363100012142124). `u` runs along the street front, `v` from the street front back into the building.
 * P turns it into native metres (x east, z south).
 */
import type {P2} from './masonry-front-kit';

const O: P2 = [-0.2, 0.3], D: P2 = [0.856188, 0.516665], V: P2 = [0.516665, -0.856188];
export const P = (u: number, v: number): P2 => [O[0] + u * D[0] + v * V[0], O[1] + u * D[1] + v * V[1]];
