// The placed models near the terraces, in the terraces' local metres: where a model's point lands and what of it is a step.
import { existsSync } from 'node:fs';
import { NodeIO, type Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { lowTriangles, withDecks } from '../../src/canalRecall/terraces/clearModels.ts';
import { toLocal, type Vec2 } from '../../src/canalRecall/terraces/extract.ts';
import { soupFromDocument } from '../lib/glbSoup.ts';
import { allSpecs, ROOT } from '../lib/placedFootprints.ts';

export type Placed = ReturnType<typeof allSpecs>[number] & { surveyed: NonNullable<ReturnType<typeof allSpecs>[number]['surveyed']> };
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

/** The models whose anchor is within `reachM` of one of the points. */
export function placedNear(points: readonly Vec2[], reachM = 200): Placed[] {
  return (allSpecs().filter(s => s.surveyed) as Placed[]).filter(s => { const a = toLocal(...s.surveyed.anchor); return points.some(p => Math.hypot(p[0] - a[0], p[1] - a[1]) < reachM); });
}
export async function readPlaced(s: Placed): Promise<Document | null> {
  await MeshoptDecoder.ready;
  const file = `${ROOT}/public/canal-drive/${s.modelUrl.replace(/^\.\//, '').replace(/\?.*$/, '')}`;
  return existsSync(file) ? io.read(file) : null;
}
/** A model's glTF (x, z) as a direction on the map (east, north), placed as osmUnderModels.ts soupFootprint places it. */
export function turn(s: Placed): (x: number, z: number) => Vec2 {
  const a = (s.surveyed.northOffsetDegrees ?? 0) * Math.PI / 180, c = Math.cos(a), n = Math.sin(a), basis = s.surveyed.horizontalBasis, m = s.mirror ? -1 : 1;
  const xv = basis ? [basis.x[0], -basis.x[1]] : [c, -n], zv = basis ? [-basis.y[0], basis.y[1]] : [-n, -c];
  return (x, z) => [xv[0] * x * m + zv[0] * z, xv[1] * x * m + zv[1] * z];
}
/** A model's steps, landings and decks as flat triangles (x, y three times, height, whether it is a deck: withDecks). */
export function lowParts(s: Placed, doc: Document): number[][] {
  const { positions: p, indices } = soupFromDocument(doc), low = lowTriangles(p, indices), heights: number[] = [], at = toLocal(...s.surveyed.anchor), t = turn(s), out: number[][] = [];
  for (let i = 0; i < low.length; i += 3) heights.push(Math.max(p[low[i] * 3 + 1], p[low[i + 1] * 3 + 1], p[low[i + 2] * 3 + 1]));
  for (let i = 0; i < low.length; i += 3) out.push([0, 1, 2].flatMap(k => { const q = t(p[low[i + k] * 3], p[low[i + k] * 3 + 2]); return [at[0] + q[0], at[1] + q[1]]; }));
  return withDecks(out, heights);
}
