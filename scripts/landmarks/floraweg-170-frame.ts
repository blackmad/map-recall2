/**
 * Plan frame of Floraweg 170, secondary school (BAG pand 0363100012117753). `u` runs along the street front, `v` from the street front back into the building.
 * P turns it into native metres (x east, z south).
 */
import type {P2} from './masonry-front-kit';

const O: P2 = [-30.4603, 34.2281], D: P2 = [0.997867, -0.065277], V: P2 = [-0.065277, -0.997867];
export const P = (u: number, v: number): P2 => [O[0] + u * D[0] + v * V[0], O[1] + u * D[1] + v * V[1]];
