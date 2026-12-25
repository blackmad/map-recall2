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
// Each cell is a dense sprig: EZ-Tree's own picture covers 16 % (ash) and 26 % (oak) of its card, and the graphics chip pays for
// the empty rest too. Many small copies of it, turned round a disc, fill most of the card, so a crown needs far fewer cards.
const W = CELL * 2, px = Buffer.alloc(W * CELL * 4);
const COPIES = { ash: { n: 7, size: 0.95 }, oak: { n: 5, size: 0.9 } } as const;
let seed = 7; const random = () => { seed = Math.imul(seed ^ seed >>> 15, 1 | seed) + 0x6d2b79f5 | 0; return ((seed ^ seed >>> 14) >>> 0) / 4294967296; };
for (const [name, col] of Object.entries(LEAF_CELL)) {
  const raw = await sharp(path.join(values.leaves, `${name}.png`)).ensureAlpha().resize(CELL, CELL).raw().toBuffer(), mean = [0, 0, 0]; let n = 0;
  for (let i = 0; i < raw.length; i += 4) if (raw[i + 3] > 200) { n++; for (let q = 0; q < 3; q++) mean[q] += raw[i + q]; }
  for (let i = 0; i < CELL * CELL; i++) for (let q = 0; q < 4; q++) px[4 * (Math.floor(i / CELL) * W + col * CELL + i % CELL) + q] = q === 3 ? 0 : 205;
  const { n: copies, size } = COPIES[name as keyof typeof COPIES];
  for (let k = 0; k < copies; k++) {
    // The sunflower's spacing, the outermost first, so the middle lies on top; the lower ones are darker.
    const t = 1 - (k + 0.5) / copies, r = CELL * 0.2 * Math.sqrt(t), a = k * 2.39996 + random() * 0.8, turn = a + Math.PI / 2 + (random() - 0.5) * 2, depth = 0.3 + 0.85 * (k + 1) / copies, c = Math.cos(turn), s = Math.sin(turn), half = CELL * size / 2;
    const cx = CELL / 2 + r * Math.cos(a), cy = CELL / 2 + r * Math.sin(a);
    for (let y = Math.max(0, Math.floor(cy - half * 1.42)); y < Math.min(CELL, cy + half * 1.42); y++) for (let x = Math.max(0, Math.floor(cx - half * 1.42)); x < Math.min(CELL, cx + half * 1.42); x++) {
      const dx = (x - cx) / size, dy = (y - cy) / size, u = Math.round(CELL / 2 + dx * c + dy * s), v = Math.round(CELL / 2 - dx * s + dy * c);
      // Nothing touches the card's edge: a cut leaf shows as a straight line.
      if (u < 0 || v < 0 || u >= CELL || v >= CELL || Math.hypot(x - CELL / 2, y - CELL / 2) > CELL * 0.495) continue;
      const i = 4 * (v * CELL + u); if (raw[i + 3] < 110) continue;
      const o = 4 * (y * W + col * CELL + x); px[o + 3] = 255;
      for (let q = 0; q < 3; q++) px[o + q] = Math.min(255, Math.max(0, (205 + (raw[i + q] - mean[q] / n) * 2) * depth));
    }
  }
  let full = 0; for (let i = 0; i < CELL * CELL; i++) if (px[4 * (Math.floor(i / CELL) * W + col * CELL + i % CELL) + 3]) full++;
  console.log(name, `${(100 * full / CELL / CELL).toFixed(0)} % of its card`);
}
// The bark's own white corner (grownTrees.ts BARK_UV).
for (let y = CELL - 6; y < CELL; y++) for (let x = W - 6; x < W; x++) px.fill(255, 4 * (y * W + x), 4 * (y * W + x) + 4);
fs.mkdirSync(values.out!, { recursive: true });
const image = await sharp(px, { raw: { width: W, height: CELL, channels: 4 } }).webp({ quality: 82, alphaQuality: 90, exact: true }).toBuffer();
fs.writeFileSync(path.join(values.out!, 'trees.webp'), image);
console.log(`picture ${(image.length / 1024).toFixed(0)} kB`);
