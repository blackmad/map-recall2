/**
 * The leaf picture of the grown trees (src/canalRecall/freePlants/grownTrees.ts), from EZ-Tree's own leaf pictures (MIT, its
 * textures/LICENSE.md). The trees themselves are grown in the browser.
 *   node --import tsx scripts/free-plants/build-leaves.ts --leaves <dir with ash.png, oak.png>
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { FREE_PLANTS_EXTRACT } from '../../src/canalRecall/freePlants/pack.ts';
import { LEAF_CELL } from '../../src/canalRecall/freePlants/grownTrees.ts';

const { values } = parseArgs({ options: { leaves: { type: 'string' }, out: { type: 'string', default: `public/data/extracts/amsterdam/${FREE_PLANTS_EXTRACT}` } } });
if (!values.leaves) throw new Error('--leaves is needed');
const CELL = 512;
// The leaf pictures side by side, as tones that multiply the tree's own colour, on a clear ground of the mean tone.
const W = CELL * 2, px = Buffer.alloc(W * CELL * 4);
for (const [name, col] of Object.entries(LEAF_CELL)) {
  const raw = await sharp(path.join(values.leaves, `${name}.png`)).ensureAlpha().resize(CELL, CELL).raw().toBuffer(), mean = [0, 0, 0]; let n = 0;
  for (let i = 0; i < raw.length; i += 4) if (raw[i + 3] > 200) { n++; for (let q = 0; q < 3; q++) mean[q] += raw[i + q]; }
  for (let i = 0; i < CELL * CELL; i++) for (let q = 0; q < 4; q++) {
    const o = 4 * ((Math.floor(i / CELL)) * W + col * CELL + i % CELL) + q;
    px[o] = q === 3 ? raw[4 * i + 3] : raw[4 * i + 3] > 40 ? Math.min(255, Math.max(0, 205 + (raw[4 * i + q] - mean[q] / n) * 0.9)) : 205;
  }
}
// The bark's own white corner (grownTrees.ts BARK_UV).
for (let y = CELL - 6; y < CELL; y++) for (let x = W - 6; x < W; x++) px.fill(255, 4 * (y * W + x), 4 * (y * W + x) + 4);
fs.mkdirSync(values.out!, { recursive: true });
const image = await sharp(px, { raw: { width: W, height: CELL, channels: 4 } }).webp({ quality: 82, alphaQuality: 90, exact: true }).toBuffer();
fs.writeFileSync(path.join(values.out!, 'trees.webp'), image);
console.log(`picture ${(image.length / 1024).toFixed(0)} kB`);
