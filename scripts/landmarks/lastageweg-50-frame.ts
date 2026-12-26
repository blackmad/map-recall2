/**
 * Plan frame of St. Antoniusschool, Lastageweg 50 (BAG pand 0363100012171760). `u` runs along the street front, `v` from the street front back into the building.
 * P turns it into native metres (x east, z south).
 */
import type {P2} from './masonry-front-kit';

const O: P2 = [-20.8188, -5.8378], D: P2 = [0.734375, 0.678744], V: P2 = [0.678744, -0.734375];
export const P = (u: number, v: number): P2 => [O[0] + u * D[0] + v * V[0], O[1] + u * D[1] + v * V[1]];
