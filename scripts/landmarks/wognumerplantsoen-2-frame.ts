/**
 * Plan frame of Wognumerplantsoen 2, former school (BAG pand 0363100012145699). `u` runs along the street front, `v` from the street front back into the building.
 * P turns it into native metres (x east, z south).
 */
import type {P2} from './masonry-front-kit';

const O: P2 = [-58.7, 2.6], D: P2 = [0.943398, -0.331663], V: P2 = [0.331663, 0.943398];
export const P = (u: number, v: number): P2 => [O[0] + u * D[0] + v * V[0], O[1] + u * D[1] + v * V[1]];
