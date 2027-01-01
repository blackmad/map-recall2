// Which specs look at pixels, so the rest can run with WebGL drawing switched off (`NO_DRAW=1`, scripts/perf/no-draw.js).
// Read from the source, so a new spec sorts itself. A spec that only saves screenshots does not count: it passes or
// fails on the game's state, and its pictures are for a person who runs it with drawing on.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const READS_PIXELS = /readPixels|toHaveScreenshot|getImageData|toDataURL|captureStream|createImageBitmap|pngjs|PNG\.sync|from 'sharp'|pixelmatch|pixelHash|__canalPerf|glCounters|[Ll]uminance|startScreencast|captureScreenshot/;
/** A screenshot whose bytes the spec uses, not one saved for a person. */
const USES_SHOT = /(?:=|return|[([,])\s*(?:await\s+)?[\w.]+(?:\([^()]*\))?\.screenshot\(/;
/** `// no-draw: <why>` in a spec: its pixel read is of something WebGL does not draw (the 2D sheet over the city). */
const SAYS_FINE = /^\/\/ no-draw: \S/m;
export const readsPixels = (source: string): boolean => !SAYS_FINE.test(source) && (READS_PIXELS.test(source) || USES_SHOT.test(source));

/** Base names of the specs in `dir` that need drawing. */
export function pixelSpecs(dir: string): string[] {
  return readdirSync(dir).filter(name => name.endsWith('.spec.ts') && readsPixels(readFileSync(join(dir, name), 'utf8'))).sort();
}
