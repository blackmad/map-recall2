/**
 * Plan frame of Rustenburgerstraat 246, primary school (BAG pand 0363100012164850). `u` runs along the street front, `v` from the street front back into the building.
 * P turns it into native metres (x east, z south).
 */
import type {P2} from './masonry-front-kit';

const O: P2 = [-13.611, 14.1818], D: P2 = [0.964666, -0.263478], V: P2 = [-0.263478, -0.964666];
export const P = (u: number, v: number): P2 => [O[0] + u * D[0] + v * V[0], O[1] + u * D[1] + v * V[1]];
