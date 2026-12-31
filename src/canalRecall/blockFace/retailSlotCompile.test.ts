/**
 * Retail slots, the faces the first citywide flip left baked (2026-12-17): named regressions for the three slot-compile
 * faults behind them.
 *  - Haarlemmerdijk 93-113, pand 176702: a BAG notch behind the bay's right jamb left no depth that fits; the void now
 *    narrows (retailVoidFit) instead of the recess check refusing the house.
 *  - Rokin 22-28, pand 253931: the bay's wall cut re-split the oblique party wall beside it (its bounding box reached into
 *    the cut box), which re-cut the party trim into a 35.8 m open loop; a triangle that loses nothing now passes whole.
 *  - Haarlemmerdijk 67-91, Hooft 80-112, Vijzel 39-59: narrow full-height wall strips beside a bay came out of the GLB
 *    quantizer as planes of their own; the bands over and under a bay are cut off first (cutNativeFacadeAperture `whole`).
 *   node --import tsx --test src/canalRecall/blockFace/retailSlotCompile.test.ts
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {houseIntents} from './intent.ts';
import {fitIntent} from '../buildingRecipe/fit.ts';
import {compileCanalHouseRecipe, type CanalHouseRecipe} from '../canalhouseRecipes.ts';
import {RETAIL_VOID, retailPiers, retailVoidDepth, retailVoidFit} from '../buildingRecipe/retailSlot.ts';
import {cutNativeFacadeAperture} from '../canalhouseNativeAperture.ts';
import type {BuildingFacts} from '../buildingRecipe/facts.ts';

const F = 'scripts/block-face/faces';
const fitOf = (face: string, pand: string, file = `${F}/${face}/intent.json`) => {
  const intent = houseIntents(JSON.parse(fs.readFileSync(file, 'utf8'))).find(i => i.pandId === pand)!;
  return fitIntent(intent, JSON.parse(fs.readFileSync(`${F}/${face}/pands/${pand}/facts.json`, 'utf8')) as BuildingFacts);
};

test('retailVoidFit: a void whose whole span fits keeps it, at retailVoidDepth', () => {
  const fits = (d: number) => d <= 2.3;
  assert.deepEqual(retailVoidFit(true, 3, (d, l, r) => fits(d) && l === 0 && r === 0 ? true : fits(d)), {depthM: retailVoidDepth(true, fits), trimLeftM: 0, trimRightM: 0});
});

test('retailVoidFit: a notch behind one jamb narrows the void by the least, from that side, as deep as it then goes', () => {
  // The right 0.35 m of a 3.5 m void is notched from 0.4 m behind the front: no depth over 0.4 fits across the whole span.
  const fits = (d: number, l: number, r: number) => r >= 0.35 - 1e-9 || d <= 0.4;
  const f = retailVoidFit(true, 3.5, fits);
  assert.deepEqual(f, {depthM: RETAIL_VOID.depthM, trimLeftM: 0, trimRightM: 0.4});
  // Nothing fits anywhere: the old answer, which the recess check refuses.
  assert.deepEqual(retailVoidFit(true, 3.5, () => false), {depthM: RETAIL_VOID.minDepthM, trimLeftM: 0, trimRightM: 0});
  // Never past the share or under the minimum width.
  const tooFar = retailVoidFit(true, 1.2, (d, l, r) => l + r >= 0.5);
  assert.equal(tooFar.trimLeftM + tooFar.trimRightM, 0);
});

test('Haarlemmerdijk 93-113, pand 176702: the bay narrows past the footprint notch and the house compiles', () => {
  const {recipe, report} = fitOf('haarlemmerdijk-93-113', '0363100012176702');
  const voids = recipe.elevations.flatMap(e => e.openings?.value ?? []).filter(o => o.void);
  assert.equal(voids.length, 1);
  const rv = report.fronts.flatMap(f => f.retailVoids ?? []);
  assert.equal(rv.length, 1);
  assert.ok(rv[0].depthM >= 2, `depth ${rv[0].depthM}`);
  assert.ok(rv[0].widthM >= RETAIL_VOID.minWidthM && rv[0].widthM < 3.458, `narrowed from 3.458 m: ${rv[0].widthM}`);
  assert.ok(report.warnings.some(w => /retail retail-void-0 narrowed/.test(w)));
  assert.doesNotThrow(() => compileCanalHouseRecipe(recipe));
});

test('Rokin 22-28, pand 253931: the bay cut leaves every wall off the front unsplit', () => {
  const {recipe} = fitOf('rokin-22-28', '0363100012253931');
  // The same house with its bay dropped: its side and rear walls are the reference.
  const without: CanalHouseRecipe = {...recipe, elevations: recipe.elevations.map(e => e.openings ? {...e, openings: {...e.openings, value: e.openings.value.filter(o => !o.void)}} : e)};
  const sideWalls = (r: CanalHouseRecipe) => {
    const g = compileCanalHouseRecipe(r).group, front = g.getObjectByName(`elevation/${r.elevations[0].id}`)!;
    g.updateMatrixWorld(true);
    const n = new T.Vector3(0, 0, 1).transformDirection(front.matrixWorld), out: string[] = [];
    g.traverse(o => {
      if (!(o instanceof T.Mesh) || o.parent !== g || !o.name.startsWith('shell/')) return;
      const p = o.geometry.getAttribute('position'), idx = o.geometry.index;
      for (let i = 0; i < (idx?.count ?? p.count); i += 3) {
        const v = [0, 1, 2].map(k => new T.Vector3().fromBufferAttribute(p, idx ? idx.getX(i + k) : i + k));
        const fn = new T.Vector3().subVectors(v[1], v[0]).cross(new T.Vector3().subVectors(v[2], v[0])).normalize();
        if (Math.abs(fn.y) < 0.5 && Math.abs(fn.dot(n)) < 0.98) out.push(v.map(q => q.toArray().map(x => x.toFixed(4)).join(',')).join(' '));
      }
    });
    return out.sort();
  };
  assert.ok(recipe.elevations.some(e => e.openings?.value.some(o => o.void)));
  assert.deepEqual(sideWalls(recipe), sideWalls(without));
});

test('cutNativeFacadeAperture whole: a wall over a bay keeps its width; a triangle that loses nothing passes as it was', () => {
  // A 6 x 10 m wall quad in the facade plane and a 2 x 3 m bay in its foot.
  const quad = new T.BufferGeometry();
  quad.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 6, 0, 0, 6, 10, 0, 0, 0, 0, 6, 10, 0, 0, 10, 0], 3));
  const box = {leftM: 2, bottomM: 0, widthM: 2, heightM: 3, depthM: 2};
  const pieces = (g: T.BufferGeometry) => { const p = g.getAttribute('position'), out: number[][][] = []; for (let i = 0; i < p.count; i += 3) out.push([0, 1, 2].map(k => [p.getX(i + k), p.getY(i + k)])); return out; };
  const cut = cutNativeFacadeAperture(quad, new T.Matrix4(), box, true, true, true);
  assert.ok(Math.abs(cut.removedAreaM2 - 6) < 1e-6);
  // Over the bay (y >= 3) every piece spans the wall's full width as one band: no full-height strip ends at the bay's sides.
  const strips = pieces(cut.geometry).filter(t => t.some(([x]) => x === 2 || x === 4) && Math.max(...t.map(([, y]) => y)) > 3 + 1e-6);
  assert.deepEqual(strips, []);
  const old = cutNativeFacadeAperture(quad, new T.Matrix4(), box, true, true);
  assert.ok(pieces(old.geometry).some(t => t.some(([x]) => x === 2 || x === 4) && Math.max(...t.map(([, y]) => y)) > 3 + 1e-6), 'the side-first order made full-height strips');
  // A side wall (facing x) beside the bay whose box overlaps the cut box but lies wholly off it.
  const side = new T.BufferGeometry();
  side.setAttribute('position', new T.Float32BufferAttribute([4.5, 0, 0.5, 4.5, 0, -6, 3.5, 10, -6], 3));
  assert.equal(cutNativeFacadeAperture(side, new T.Matrix4(), box, true, true, true).geometry, side, 'untouched: same geometry');
});

// The house has a model of its own since 27 December 2026: its intent of before stays as a fixture.
test('Vijzelstraat 105-111A: a lintel on a measured brick facing stands its projection proud of the facing, not of the plane', () => {
  const {recipe} = fitOf('vijzel-83-103', '0363100012165079', 'src/canalRecall/blockFace/fixtures/shopfront-intents/vijzelstraat-105-111a.json');
  for (const e of recipe.elevations) {
    const bands = e.bands?.value ?? [], facing = bands.find(b => b.id === 'facing');
    for (const l of bands.filter(b => b.id.startsWith('retail-lintel-'))) assert.equal(l.depthM, +(RETAIL_VOID.lintelDepthM + (facing ? facing.depthM! : 0)).toFixed(3), `${e.id}/${l.id}`);
  }
  assert.ok(recipe.elevations.some(e => e.bands?.value.some(b => b.id === 'facing')) && recipe.elevations.some(e => !e.bands?.value.some(b => b.id === 'facing')));
});

test('a void\'s pier never covers the door beside it, and an open wall keeps the full pier', () => {
  const shop = {leftM: 1.4, widthM: 4, bottomM: 0, heightM: 3.4, void: true};
  const door = {leftM: 0.12, widthM: 1.1, bottomM: 0, heightM: 2.6, trimWidthM: 0.08}, window = {leftM: 1.2, widthM: 1, bottomM: 3.8, heightM: 2, trimWidthM: 0.1};
  assert.deepEqual(retailPiers(shop, [door, shop, window], 5.52), {leftM: 0.1, rightM: 0.12});
  assert.deepEqual(retailPiers({...shop, leftM: 1.25}, [door], 5.52), {leftM: 0, rightM: 0.27});
  assert.deepEqual(retailPiers(shop, [shop], 8), {leftM: RETAIL_VOID.pierM, rightM: RETAIL_VOID.pierM});
});
