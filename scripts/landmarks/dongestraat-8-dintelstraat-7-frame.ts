/**
 * Plan frame of Dongestraat 8 and Dintelstraat 5-11, school (BAG pand 0363100012120896). `u` runs along the street front, `v` from the street front back into the building.
 * P turns it into native metres (x east, z south).
 */
import type {P2} from './masonry-front-kit';

const O: P2 = [-32.8248, 53.8825], D: P2 = [0.974472, -0.22451], V: P2 = [-0.22451, -0.974472];
export const P = (u: number, v: number): P2 => [O[0] + u * D[0] + v * V[0], O[1] + u * D[1] + v * V[1]];

/** The north wing: `u` from its west end along the playground, `v` from the playground wall back to the garden. */
export const PN = (u: number, v: number): P2 => [-41.2 + u * 0.9965 + v * 0.0836, -37.4 + u * 0.0836 - v * 0.9965];

/** The curved east wing: `t` metres along the street wall from south to north, `d` metres behind it (a circle fitted to the outline, 0.1 m). */
export const E = (t: number, d: number): P2 => { const a = (t - 40) / 134.117, r = 134.117 + d; return [162.619 - r * Math.cos(a), -11.859 - r * Math.sin(a)]; };
