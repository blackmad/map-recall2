/**
 * Plan frame of Hogeweg 61, primary school Frankendael (BAG pand 0363100012113669). `u` runs along the street front, `v` from the street front back into the building.
 * P turns it into native metres (x east, z south).
 */
import type {P2} from './masonry-front-kit';

const O: P2 = [-10.5897, 26.8836], D: P2 = [0.723156, -0.690685], V: P2 = [-0.690685, -0.723156];
export const P = (u: number, v: number): P2 => [O[0] + u * D[0] + v * V[0], O[1] + u * D[1] + v * V[1]];
