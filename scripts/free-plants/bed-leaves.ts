/**
 * The leaves of the city's beds (src/canalRecall/planting/species.ts) and of plants on walls: one cell of the plants'
 * picture, with a spray of each leaf shape, a tuft of grass, a flower spike and two flower heads, put together from
 * photographed leaves by bed-leaves.py. Nearly grey, so a plant's own colour tints them.
 */
import sharp from 'sharp';

/** x, y, width, height in the cell, 0..1, as in bed-leaves.py. */
export const SPRIGS = {
  small: [0, 0, 0.4, 0.4], broad: [0.4, 0, 0.4, 0.4], lobed: [0, 0.4, 0.4, 0.4], blades: [0.4, 0.4, 0.4, 0.4],
  spike: [0.82, 0, 0.16, 0.8], blossom: [0, 0.8, 0.2, 0.2], single: [0.2, 0.8, 0.2, 0.2],
} as const;
export type Sprig = keyof typeof SPRIGS;

export const bedLeaves = (side: number): Promise<Buffer> => sharp(new URL('./bed-leaves.png', import.meta.url).pathname).ensureAlpha().resize(side, side).raw().toBuffer();
