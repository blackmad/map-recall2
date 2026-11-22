/**
 * Cost of the measured grids (lane large-ordinary-20261122): per house, today's compile with and without
 * `otherWallsGrid` (triangles, GLB bytes, materials). The shader grid draws windows in the fragment shader, so
 * triangles should not move; bytes move by the split material buckets and their extras.
 *
 *   node --import tsx scripts/large-grid/cost.ts --plan=scripts/large-grid/plan-20261122.json
 */
import fs from 'node:fs';
import {canalhouseGroupToGlb} from '../canalhouse-recipes/export-glb.ts';
import {compileBuilding} from '../../src/canalRecall/buildingRecipe/compile.ts';
import {validateLargeIntent} from '../../src/canalRecall/buildingRecipe/largeIntent.ts';
import {trustFactsGround, type BuildingFacts} from '../../src/canalRecall/buildingRecipe/facts.ts';
import {sharedTerrain} from '../lib/terrainField.ts';

const arg = (k: string, d = '') => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const plan = JSON.parse(fs.readFileSync(arg('plan', 'scripts/large-grid/plan-20261122.json'), 'utf8')) as {id: string}[];
const rows: Record<string, unknown>[] = [];
for (const {id} of plan) {
  const dir = `scripts/building-recipes/houses/${id}`;
  const raw = JSON.parse(fs.readFileSync(`${dir}/intent.json`, 'utf8'));
  const facts: BuildingFacts = trustFactsGround(JSON.parse(fs.readFileSync(`${dir}/facts.json`, 'utf8')), sharedTerrain());
  const one = async (intent: unknown) => {
    const built = compileBuilding(validateLargeIntent(intent), facts);
    const glb = await canalhouseGroupToGlb(id, built.group, {metreUvs: true, slotFor: m => m.userData.materialSlot as string, maxBytes: 2_000_000});
    const mats = new Set<string>();
    built.group.traverse((o: {userData?: {materialSlot?: string}}) => { if (o.userData?.materialSlot) mats.add(o.userData.materialSlot); });
    return {tris: glb.triangles, bytes: glb.bytes.length, slots: mats.size};
  };
  const {otherWallsGrid: _drop, ...without} = raw;
  const a = await one(without), b = await one(raw);
  rows.push({id, trisBefore: a.tris, trisAfter: b.tris, bytesBefore: a.bytes, bytesAfter: b.bytes, dBytes: b.bytes - a.bytes, slotsBefore: a.slots, slotsAfter: b.slots});
}
console.table(rows);
