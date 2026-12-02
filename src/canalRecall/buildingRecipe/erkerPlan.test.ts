/**
 * Curved erker plans (`bayWindows.plan`, erkerPlan.ts, lean faces round 19: hooch-8-22, lairesse-7-19, obrecht-75-81,
 * honthorst-30-40) on the Bellamybuurt tile-bay house at Hasebroekstraat 68 with its oriel swapped for the storey-high
 * erker over the wide axis:
 *  - the plan polylines: symmetric, from the wall to the wall, the segmental bow 0.55 m deep, the round one half the span
 *    up to 0.9 m and leaving the wall square;
 *  - validation: a known value, multi-bay only, not with hood or oriel;
 *  - `canted` builds the same bytes as absent; `segmental` and `round` draw one glazed facet per segment, no front
 *    mullions, and a flat or hipped cap over the bow, both mirrored and not.
 *   node --import tsx --test src/canalRecall/buildingRecipe/erkerPlan.test.ts
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import type {BuildingFacts} from './facts.ts';
import {compileBuilding} from './compile.ts';
import {validateIntent, type CanalHouseIntent} from './intent.ts';
import {resolvePlacement} from '../blockFace/houseType.ts';
import {defaultTypeLoader} from '../blockFace/typeLibrary.ts';
import {curvedErkerPlan, CURVED_ERKER} from './erkerPlan.ts';
import {canalhouseGroupToGlb} from '../../../scripts/canalhouse-recipes/export-glb.ts';

const PAND = '0363100012086016';
const facts: BuildingFacts = JSON.parse(fs.readFileSync(`scripts/block-face/faces/hasebroek-52-88/pands/${PAND}/facts.json`, 'utf8'));
const meshes = (g: T.Object3D, re: RegExp) => { const out: T.Mesh[] = []; g.traverse(o => { if (o instanceof T.Mesh && re.test(o.name)) out.push(o); }); return out; };
type BW = NonNullable<CanalHouseIntent['fronts'][number]['bayWindows']>;

function house(bw: Partial<BW> | null, o: {mirror?: boolean} = {}): CanalHouseIntent {
  const t = defaultTypeLoader('bellamy-1915-tile-bay')!;
  const design = resolvePlacement(t, {type: t.id, ...(o.mirror ? {mirror: true} : {})}, 'Hasebroekstraat').design;
  for (const f of design.fronts) {
    if (!f.bayWindows) continue;
    const {oriel: _o, ...rest} = f.bayWindows;
    f.bayWindows = {...rest, cap: 'flat', ...(bw ?? {})} as BW;
    if (bw === null) delete f.bayWindows;
  }
  return validateIntent({schemaVersion: 1, kind: 'canal-house', id: 'hasebroek-086016', pandId: PAND, address: 'Hasebroekstraat 68', sources: [{id: 'strip', kind: 'street-panorama', capturedAt: '2024-12-11'}], ...design, notes: []} as CanalHouseIntent);
}
const glb = async (i: CanalHouseIntent) => Buffer.from((await canalhouseGroupToGlb(i.id, (await compileBuilding(i, facts)).group, {metreUvs: true, slotFor: m => m.userData.materialSlot as string, maxBytes: 4_000_000})).bytes);

test('plans: symmetric polylines wall to wall; segmental 0.55 m deep, round half the span to 0.9 m', () => {
  for (const [kind, w, depth] of [['segmental', 2.2, 0.55], ['segmental', 4, 0.55], ['round', 1.4, 0.7], ['round', 3, 0.9]] as const) {
    const p = curvedErkerPlan(kind, w);
    assert.deepEqual(p[0], [0, 0]);
    assert.deepEqual(p.at(-1), [w, 0]);
    assert.ok(p.length - 1 >= CURVED_ERKER.minFacets && p.length - 1 <= CURVED_ERKER.maxFacets, `${kind} ${w}: ${p.length - 1} facets`);
    for (let k = 0; k < p.length; k++) assert.ok(Math.abs(p[k][0] + p[p.length - 1 - k][0] - w) < 1e-3 && Math.abs(p[k][1] - p[p.length - 1 - k][1]) < 1e-3, `${kind} symmetric at ${k}`);
    const deepest = Math.max(...p.map(q => q[1]));
    assert.ok(deepest <= depth + 1e-6 && deepest > depth * 0.9, `${kind} ${w}: depth ${deepest}`);
  }
  // Round leaves the wall square (its first facet steeper than the segmental bow's).
  const r = curvedErkerPlan('round', 2.2), s = curvedErkerPlan('segmental', 2.2);
  assert.ok(r[1][1] / r[1][0] > s[1][1] / s[1][0]);
});

test('validation: a known plan, on the multi-bay erker, not with hood or oriel', () => {
  assert.ok(house({plan: 'round'}));
  assert.throws(() => house({plan: 'bowed' as BW['plan']}), /bayWindows.plan/);
  assert.throws(() => house({plan: 'segmental', hood: true}), /curved plan/);
  const single = house(null);
  assert.throws(() => validateIntent({...single, fronts: single.fronts.map((f, i) => i ? f : {...f, bayWindows: {bay: 1, storeys: [1], plan: 'round'}})} as CanalHouseIntent), /with bays/);
});

test('canted builds the bytes of an absent plan', async () => {
  assert.equal((await glb(house({}))).equals(await glb(house({plan: 'canted'}))), true);
});

test('segmental and round: one glazed facet per segment, no front mullions, flat and hipped caps over the bow', async () => {
  for (const plan of ['segmental', 'round'] as const) for (const mirror of [false, true]) for (const cap of ['flat', 'hip'] as const) {
    const built = await compileBuilding(house({plan, cap}, {mirror}), facts);
    const e = built.fit.fronts[0].erker!;
    assert.ok(e.plan, 'plan in the report');
    const facets = e.plan!.length - 1;
    assert.equal(meshes(built.group, /erker-s2\/(left|right|front-\d+)\/glass\/pane$/).length, facets, `${plan}: a light per facet`);
    assert.equal(meshes(built.group, /erker-s2\/front-\d+\/frame\/mullion$/).length, 0);
    const caps = meshes(built.group, /^erker-cap\//);
    assert.equal(caps.length, 1, `${plan} ${cap} cap`);
    caps[0].geometry.computeBoundingBox();
    const b = caps[0].geometry.boundingBox!, depth = Math.max(...e.plan!.map(p => p[1]));
    assert.ok(b.max.z > depth && b.max.z < depth + 0.15, `${plan} ${cap}: cap reaches ${b.max.z} over the ${depth} m bow`);
    assert.ok(Math.abs((b.min.x + b.max.x) / 2 - (e.leftM + e.widthM / 2)) < 0.02, `${plan} mirror ${mirror}: cap centred on the erker`);
  }
});
