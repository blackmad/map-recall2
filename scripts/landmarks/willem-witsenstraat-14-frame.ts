/**
 * Plan frame of De Amsterdamse Montessori School, Willem Witsenstraat 14 (BAG pand 0363100012083302). `u` runs along the street front, `v` from the street front back into the building.
 * P turns it into native metres (x east, z south).
 */
import type {P2} from './masonry-front-kit';

const O: P2 = [-9.4, 1.0], D: P2 = [0.997955, -0.063919], V: P2 = [-0.063919, -0.997955];
export const P = (u: number, v: number): P2 => [O[0] + u * D[0] + v * V[0], O[1] + u * D[1] + v * V[1]];
