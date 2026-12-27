/**
 * Plan frame of Tweede Boerhaavestraat 22, school (BAG pand 0363100012152781). `u` runs along the street front, `v` from the street front back into the building.
 * P turns it into native metres (x east, z south).
 */
import type {P2} from './masonry-front-kit';

const O: P2 = [17.8799, -13.2548], D: P2 = [-0.943527, 0.331295], V: P2 = [0.331295, 0.943527];
export const P = (u: number, v: number): P2 => [O[0] + u * D[0] + v * V[0], O[1] + u * D[1] + v * V[1]];
