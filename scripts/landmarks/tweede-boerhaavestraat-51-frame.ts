/**
 * Plan frame of Tweede Boerhaavestraat 47-51, former school (BAG pand 0363100012236586). `u` runs along the street front, `v` from the street front back into the building.
 * P turns it into native metres (x east, z south).
 */
import type {P2} from './masonry-front-kit';

const O: P2 = [-28.0121, 18.6607], D: P2 = [0.952109, -0.305758], V: P2 = [-0.305758, -0.952109];
export const P = (u: number, v: number): P2 => [O[0] + u * D[0] + v * V[0], O[1] + u * D[1] + v * V[1]];
