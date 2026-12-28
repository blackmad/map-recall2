/**
 * Plan frame of Robert Scottstraat 28, primary school El Kadisia (BAG pand 0363100012097934). `u` runs along the street front, `v` from the street front back into the building.
 * P turns it into native metres (x east, z south).
 */
import type {P2} from './masonry-front-kit';

const O: P2 = [-12.3325, -28.5578], D: P2 = [0.200752, 0.979642], V: P2 = [0.979642, -0.200752];
export const P = (u: number, v: number): P2 => [O[0] + u * D[0] + v * V[0], O[1] + u * D[1] + v * V[1]];
