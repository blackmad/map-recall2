/**
 * Plan frame of De Kleine Nicolaas, Cornelis Krusemanstraat 10 (BAG pand 0363100012102419). `u` runs along the street front, `v` from the street front back into the building.
 * P turns it into native metres (x east, z south).
 */
import type {P2} from './masonry-front-kit';

const O: P2 = [-8.8793, 14.6931], D: P2 = [0.918641, -0.395094], V: P2 = [-0.395094, -0.918641];
export const P = (u: number, v: number): P2 => [O[0] + u * D[0] + v * V[0], O[1] + u * D[1] + v * V[1]];
