/**
 * Plan frame of Purmerweg 116 (BAG pand 0363100012086684). `u` runs along the street front from the west gable (0) to the east wall (37.15),
 * `v` from the street front (0) back into the yard (13.02 long wing, 13.62 cross wing). P turns it into native metres (x east, z south).
 */
import type {P2} from './masonry-front-kit';

const O: P2 = [-0.2385, 0.2802], D: P2 = [0.898684, 0.438596];
export const P = (u: number, v: number): P2 => [O[0] + u * D[0] - v * D[1], O[1] + u * D[1] + v * D[0]];
