/**
 * EZ-Tree crowns for the plant trial (src/canalRecall/plantTrial/trial.ts).
 *   node --import tsx scripts/plant-trial/build-trees.ts --ez <clone of github.com/dgreenheck/ez-tree> --leaves <dir with ash.png, oak.png>
 * The leaf pictures are EZ-Tree's own (MIT, its textures/LICENSE.md). Bark is our plain vertex colour.
 * Every tree is written 1 high and as wide as our model of that kind, so an instance keeps its measured size.
 */
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { modelMesh } from '../../src/canalRecall/trees/treeModels.ts';
import { encodePack, PLANT_TRIAL_EXTRACT, type IndexedMesh } from '../../src/canalRecall/plantTrial/trial.ts';

const { values } = parseArgs({ options: { ez: { type: 'string' }, leaves: { type: 'string' }, out: { type: 'string', default: `public/data/extracts/amsterdam/${PLANT_TRIAL_EXTRACT}` } } });
if (!values.ez || !values.leaves) throw new Error('--ez and --leaves are needed');
const { Tree } = await import(path.resolve(values.ez, 'src/lib/index.js')) as any;

const CELL = 512, LEAF = { ash: 0, oak: 1 } as const, BARK_UV = 0.999;
type Leaf = keyof typeof LEAF;
/** Which EZ-Tree preset stands in for each of our kinds. The palm, fir, weeping, pruned, globe and trained trees keep our own. */
const KINDS: Record<string, { preset: string; leaf: Leaf; seed: number }> = {
  elm: { preset: 'Ash Medium', leaf: 'ash', seed: 36330 }, plane: { preset: 'Oak Large', leaf: 'oak', seed: 23399 },
  round: { preset: 'Oak Medium', leaf: 'ash', seed: 35729 }, dome: { preset: 'Ash Medium', leaf: 'oak', seed: 21 },
  airy: { preset: 'Ash Small', leaf: 'ash', seed: 31 }, spread: { preset: 'Oak Large', leaf: 'oak', seed: 41 },
  cone: { preset: 'Aspen Medium', leaf: 'ash', seed: 51 }, column: { preset: 'Aspen Medium', leaf: 'ash', seed: 61 },
  upright: { preset: 'Aspen Medium', leaf: 'ash', seed: 71 }, birch: { preset: 'Aspen Medium', leaf: 'ash', seed: 81 },
};
/** `near` is EZ-Tree's own second level of detail; `far` goes past its third: fewer, larger leaves. */
const DETAIL = {
  near: { sectionStride: 3, segmentFactor: 0.75, leafStride: 2, leafScale: 1.25 },
  far: { sectionStride: 12, segmentFactor: 0.25, leafStride: 7, leafScale: 2.1, billboard: 'single' },
} as const;

const meshes = new Map<string, IndexedMesh>();
for (const [kind, k] of Object.entries(KINDS)) {
  const v = 0;
  const tree = new Tree(); tree.loadPreset(k.preset); tree.options.seed = k.seed; tree.options.branch.radius[0] *= 0.6; tree.generate();
  for (const lod of ['near', 'far'] as const) {
    const own = modelMesh(`tree-${kind}-${v}`, 'lush', lod), { branches, leaves } = tree.createGeometry(DETAIL[lod]);
    const lp = leaves.attributes.position, top = Math.max(...Array.from({ length: lp.count }, (_, i) => lp.getY(i)));
    // The crown's half width as nine in ten leaves have it, against ours.
    const wide = (n: number, at: (i: number) => number) => Array.from({ length: n }, (_, i) => at(i)).sort((a, b) => a - b)[Math.floor(n * 0.9)];
    const ownLeaf = [...own.bark.keys()].filter(i => own.bark[i] < 0.5), side = wide(ownLeaf.length, i => Math.hypot(own.positions[3 * ownLeaf[i]], own.positions[3 * ownLeaf[i] + 1])) / wide(lp.count, i => Math.hypot(lp.getX(i), lp.getZ(i)));
    const low = Math.min(...Array.from({ length: lp.count }, (_, i) => lp.getY(i))) / top, ownBark = own.bark.findIndex(b => b > 0.5), wood = [0, 1, 2].map(q => own.colours[3 * ownBark + q]);
    const out: IndexedMesh = { positions: [], normals: [], colours: [], bark: [], uvs: [], index: [] };
    for (const [g, isWood] of [[branches, true], [leaves, false]] as const) {
      const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, first = out.positions.length / 3;
      for (let i = 0; i < p.count; i++) {
        // y up there, z up here. The trunk is not widened with the crown.
        const x = p.getX(i) * side, y = -p.getZ(i) * side, z = p.getY(i) / top;
        out.positions.push(x, y, Math.max(0, z)); const l = Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) || 1; out.normals.push(n.getX(i) / l, -n.getZ(i) / l, n.getY(i) / l);
        if (isWood) { const s = 1 - 0.35 * Math.min(1, Math.max(0, (z - 0.3) / 0.4)); out.colours.push(...wood.map(c => c * s)); out.bark.push(1); out.uvs.push(BARK_UV, BARK_UV); continue; }
        // Shade as our own crowns have it: light and warm on top and outside, dark and cool below and within.
        const up = (z - low) / (1 - low), outer = Math.min(1, Math.hypot(x, y) / (0.25 * (1 + up)) + up * 0.6), s = (0.74 + 0.5 * up) * (0.72 + 0.4 * outer);
        out.colours.push(s * (0.9 + 0.16 * up), s * 1.04, s * (1.04 - 0.2 * up)); out.bark.push(0);
        out.uvs.push((LEAF[k.leaf] + 0.01 + 0.98 * uv.getX(i)) / 2, 1 - (0.01 + 0.98 * uv.getY(i)));
      }
      for (const i of g.index.array) out.index.push(first + i);
    }
    meshes.set(`tree-${kind}-${v}/${lod}`, out);
    console.log(`tree-${kind}-${v}/${lod}`.padEnd(22), k.preset.padEnd(13), 'triangles', out.index.length / 3, 'ours', own.triangles);
  }
}

// The leaf pictures side by side, as tones that multiply the tree's own colour, on a clear ground of the mean tone.
const W = CELL * 2, px = Buffer.alloc(W * CELL * 4);
for (const [name, col] of Object.entries(LEAF)) {
  const raw = await sharp(path.join(values.leaves, `${name}.png`)).ensureAlpha().resize(CELL, CELL).raw().toBuffer(), mean = [0, 0, 0]; let n = 0;
  for (let i = 0; i < raw.length; i += 4) if (raw[i + 3] > 200) { n++; for (let q = 0; q < 3; q++) mean[q] += raw[i + q]; }
  for (let i = 0; i < CELL * CELL; i++) for (let q = 0; q < 4; q++) {
    const o = 4 * ((Math.floor(i / CELL)) * W + col * CELL + i % CELL) + q;
    px[o] = q === 3 ? raw[4 * i + 3] : raw[4 * i + 3] > 40 ? Math.min(255, Math.max(0, 205 + (raw[4 * i + q] - mean[q] / n) * 0.9)) : 205;
  }
}
// The bark's own white corner (BARK_UV).
for (let y = CELL - 6; y < CELL; y++) for (let x = W - 6; x < W; x++) px.fill(255, 4 * (y * W + x), 4 * (y * W + x) + 4);
fs.mkdirSync(values.out!, { recursive: true });
const pack = encodePack(meshes), image = await sharp(px, { raw: { width: W, height: CELL, channels: 4 } }).webp({ quality: 82, alphaQuality: 90, exact: true }).toBuffer();
fs.writeFileSync(path.join(values.out!, 'trees.bin'), pack); fs.writeFileSync(path.join(values.out!, 'trees.webp'), image);
console.log(`${meshes.size} shapes, ${(pack.length / 1024).toFixed(0)} kB (${(gzipSync(pack).length / 1024).toFixed(0)} kB sent), picture ${(image.length / 1024).toFixed(0)} kB`);
