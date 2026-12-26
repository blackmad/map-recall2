/**
 * Plan frame of Corantijnstraat 2, primary school (BAG pand 0363100012080308). `u` runs along the street front, `v` from the street front back into the building.
 * P turns it into native metres (x east, z south).
 */
import type {P2} from './masonry-front-kit';

const O: P2 = [-26.0178, 8.0108], D: P2 = [0.999843, -0.017724], V: P2 = [-0.017724, -0.999843];
export const P = (u: number, v: number): P2 => [O[0] + u * D[0] + v * V[0], O[1] + u * D[1] + v * V[1]];
