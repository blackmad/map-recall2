/**
 * Plan frame of Willemspark school, Willem Witsenstraat 12 (BAG pand 0363100012112226). `u` runs along the street front, `v` from the street front back into the building.
 * P turns it into native metres (x east, z south).
 */
import type {P2} from './masonry-front-kit';

const O: P2 = [-8.7898, 12.2993], D: P2 = [0.998198, -0.060013], V: P2 = [-0.060013, -0.998198];
export const P = (u: number, v: number): P2 => [O[0] + u * D[0] + v * V[0], O[1] + u * D[1] + v * V[1]];
