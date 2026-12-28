/**
 * Plan frame of Nieuwe Uilenburgerstraat 96, primary school (BAG pand 0363100012165625). `u` runs along the street front, `v` from the street front back into the building.
 * P turns it into native metres (x east, z south).
 */
import type {P2} from './masonry-front-kit';

const O: P2 = [4.4266, 26.8124], D: P2 = [0.824291, -0.566167], V: P2 = [-0.566167, -0.824291];
export const P = (u: number, v: number): P2 => [O[0] + u * D[0] + v * V[0], O[1] + u * D[1] + v * V[1]];
