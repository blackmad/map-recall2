/**
 * Lean face pipeline, stage 2 (partition) I/O: cuts each plot's body / ground / crown out of the strip as fixed-size grey
 * images (src/canalRecall/blockFace/lean/partition.ts clusters them). A model call is made only when the code leaves an
 * UNCLEAR design pair: one call per face, the labelled strip, "which of these plots share one design?".
 *
 *   node --import tsx scripts/block-face/lean/partition.ts --face=<id> [--model=...]   (prints the partition)
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {regroup, partitionPlots, PARTITION, type Grey, type Partition, type PlotFeature} from '../../../src/canalRecall/blockFace/lean/partition.ts';
import type {FaceFacts} from '../../../src/canalRecall/blockFace/lean/facts.ts';
import {modelCall, type Backend} from '../../lib/modelCall.ts';
import {faceFacts, STAGING} from './facts.ts';

const SIZE = {body: [24, 48], ground: [32, 20], crown: [32, 24]} as const;

async function grey(file: string, box: {left: number; top: number; width: number; height: number}, [w, h]: readonly [number, number]): Promise<Grey> {
  const buf = await sharp(file).extract(box).greyscale().resize(w, h, {fit: 'fill', kernel: 'cubic'}).raw().toBuffer();
  return {w, h, v: Float32Array.from(buf, x => x / 255)};
}

export async function plotFeatures(ff: FaceFacts): Promise<PlotFeature[]> {
  const {width: W, height: H, image} = ff.strip, ppm = ff.pixelsPerMetre;
  const row = (m: number) => Math.max(0, Math.min(H, Math.round(H - m * ppm)));
  const out: PlotFeature[] = [];
  for (const p of ff.plots) {
    const x0 = Math.max(0, p.px[0] + 2), x1 = Math.min(W, p.px[1] - 2), e = p.eaves.useM;
    const groundTop = p.storey?.floorM?.[0] && p.storey.floorM[0] > 2.5 && p.storey.floorM[0] < 6 ? p.storey.floorM[0] : Math.min(4.2, e * 0.3);
    const box = (lo: number, hi: number) => ({left: x0, top: row(hi), width: x1 - x0, height: Math.max(4, row(lo) - row(hi))});
    const crownTop = Math.min(ff.strip.heightM - 0.05, e + 4.5);
    out.push({pandId: p.pandId, widthM: p.widthM, eavesM: e, year: p.builtYear, rows: p.upperWindowRows, cols: p.windowCols,
      body: await grey(image, box(groundTop + 0.2, e - 0.3), SIZE.body), ground: await grey(image, box(0.3, groundTop), SIZE.ground),
      crown: crownTop - e > 1 ? await grey(image, box(e - 0.5, crownTop), SIZE.crown) : null});
  }
  return out;
}

export interface PartitionOptions { model?: string; backend?: Backend; noModel?: boolean; ledgerFace?: string }

/** Why the code partition is not trusted alone: unclear design pairs, or plots so different in width that one may hold several house modules. */
export function unclearWhy(p: Partition, f: PlotFeature[]): string | null {
  const widths = f.map(x => x.widthM), ratio = Math.max(...widths) / Math.min(...widths);
  if (p.unclear.length) return `${p.unclear.length} unclear design pair(s)`;
  if (p.designs.length > 1 && ratio >= 1.6) return `plot widths differ ${ratio.toFixed(1)}x (several house modules in one plot?)`;
  return null;
}

export const PARTITION_SYSTEM = 'You group the house fronts on a rectified street photo of an Amsterdam block face by DESIGN. Plots share a design when their upper facades are the same architecture: the same window axes, window shapes and heads, the same bands and ornament scheme, the same cornice and roofline kind. A plot can hold several identical house modules side by side; it still shares the design of a neighbouring plot with the same modules. The ground floor (shop or door), paint colour, a dormer versus a small gable on top, a left-right mirror, and one storey more or less do NOT make a different design. Different build periods, different window rhythm or a different facade scheme do. Answer only with JSON matching the schema.';

/** Code partition; when it is unclear, ONE model call regroups the whole face (the labelled strip, the code grouping as a hint). */
export async function partitionFace(ff: FaceFacts, o: PartitionOptions = {}): Promise<{partition: Partition; features: PlotFeature[]; why: string | null}> {
  const features = await plotFeatures(ff);
  let p = partitionPlots(features, PARTITION);
  const why = unclearWhy(p, features);
  if (why && !o.noModel) {
    const labelled = path.resolve(STAGING, ff.face, 'strip-labelled.png');
    const num = new Map(ff.plots.map((x, i) => [x.pandId, i + 1]));
    const list = p.designs.map(d => `[${d.plots.map(x => num.get(x)).join(', ')}]`).join(' ');
    const schema = {type: 'object', additionalProperties: false, required: ['groups'], properties: {groups: {type: 'array', items: {type: 'array', items: {type: 'integer'}}}}};
    const r = await modelCall<{groups: number[][]}>({backend: o.backend ?? 'claude', model: o.model ?? 'claude-haiku-5-5', stage: 'partition', face: o.ledgerFace ?? ff.face, images: [fs.existsSync(labelled) ? labelled : ff.strip.image], schema,
      system: PARTITION_SYSTEM,
      prompt: `${ff.plots.length} plots, numbered 1-${ff.plots.length} left to right on the labels under the photo. Image measurement grouped them as ${list} but is unsure (${why}). Give the design groups: every plot number exactly once, each group a list of plot numbers.`});
    const g = r.ok ? r.value?.groups : undefined;
    const flat = (g ?? []).flat();
    if (g && flat.length === ff.plots.length && new Set(flat).size === flat.length && flat.every(n => n >= 1 && n <= ff.plots.length))
      p = regroup(p, g.map(x => x.map(n => ff.plots[n - 1].pandId)));
  }
  return {partition: p, features, why};
}

if (process.argv[1]?.endsWith('lean/partition.ts')) {
  const face = process.argv.find(a => a.startsWith('--face='))?.slice(7)!;
  const ff = await faceFacts(face);
  const {partition} = await partitionFace(ff, {noModel: !process.argv.includes('--model')});
  const num = new Map(ff.plots.map((x, i) => [x.pandId, i + 1]));
  for (const d of partition.designs) console.log(`${d.id}: ${d.plots.map(x => num.get(x)).join(',')} | crowns ${d.crowns.map(c => c.map(x => num.get(x)).join('+')).join(' / ')} | mirrored ${d.mirrored.map(x => num.get(x)).join(',')}`);
  console.log('unclear', JSON.stringify(partition.unclear));
  if (process.argv.includes('--scores')) for (const s of partition.scores) console.log(`${s.a + 1}-${s.b + 1} body ${s.body}${s.mirrored ? 'm' : ''} crown ${s.crown} ${s.compatible ? '' : s.why}`);
}
