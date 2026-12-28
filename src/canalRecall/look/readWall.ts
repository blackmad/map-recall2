/**
 * The wall an eye read off a home's street photo, as drawn: its own photo's (frontWalls.ts), else the 1870-1944 rows' brick (prewarWalls.ts) with the tone
 * correction every drawn brick takes (bayLook.ts), or the 1945-84 complexes' wall (postwarWalls.ts). Null where nobody looked.
 */
import { brickToneHex, brickToneStrength } from './c19Windows.js';
import { postwarWall } from './postwarWalls.js';
import { FIT_TONE, wallFitOn } from './wallFit.js';
import { frontWall } from './frontWalls.js';
import { readFrontWall, readPandWall } from './wallFamilies.js';

export function drawnReadWall(pandId: string, seed: string): string | null {
  const seen = frontWall(pandId), read = seen ? readFrontWall(pandId, seen, seed) : readPandWall(pandId, seed), tone = brickToneStrength();
  if (!read) return postwarWall(pandId)?.hex ?? null;
  return tone > 0 && read.source === 'run-family' ? brickToneHex(read.hex, tone, read.family, wallFitOn() ? FIT_TONE : undefined) : read.hex;
}
