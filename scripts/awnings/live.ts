// The awnings of the live shop fronts, as the game draws them (retailFront.ts), tile by tile.
//   node --import tsx scripts/awnings/live.ts [--tiles=8413/5384,...] [--out=file.json]      (a tile takes 5 to 60 s)
import '../world/useBrowserMath.js';
import fs from 'node:fs';
import { ROOT, gameChain, loadTile, type Feature } from '../world/pipeline.js';
import { shellProfiles, shellStreets } from '../world/shellBake.js';
import { buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.js';
import { AWNING_CLEAR_M, awningProbe, type AwningRec } from '../../src/canalRecall/awningFit.js';

/** De Clercqstraat with Kinkerstraat, and the Haarlemmerdijk. */
export const GATE_TILES = ['8413/5384', '8414/5383'];
/** A cloth this low is a fault: 2 cm under the rule. */
export const isLow = (r: Pick<AwningRec, 'footM' | 'rolled'>): boolean => !r.rolled && r.footM < AWNING_CLEAR_M - 0.02;

export async function liveAwnings(tiles: readonly string[]): Promise<AwningRec[]> {
  const recs: AwningRec[] = [], chain = gameChain(); awningProbe.sink = r => recs.push(r);
  for (const t of tiles) {
    const features = (await loadTile(t, chain)).map(r => r.styled) as Feature[];
    if (features.length) buildFeatureChunk(features, 'photo', 'walls', shellStreets(ROOT, features), shellProfiles(ROOT), features);
  }
  awningProbe.sink = undefined; return recs;
}

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
if (process.argv[1]?.endsWith('awnings/live.ts')) {
  const recs = await liveAwnings(arg('tiles')?.split(',') ?? GATE_TILES);
  // Before the rule every awning hung 0.7 m down from where it is fixed.
  const was = recs.filter(r => r.kind !== 'photo' && r.attachM - 0.69 < AWNING_CLEAR_M);
  console.log(JSON.stringify({ awnings: recs.length, low: recs.filter(isLow).length, rolledUp: recs.filter(r => r.rolled).length, tooLowBefore: was.length }));
  for (const r of recs.filter(isLow)) console.log(`  low: ${r.seed} ${r.kind} ${r.footM.toFixed(2)} m`);
  if (arg('out')) fs.writeFileSync(arg('out')!, JSON.stringify(recs));
}
