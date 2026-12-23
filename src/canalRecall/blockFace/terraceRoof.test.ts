import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import type {BuildingFacts} from '../buildingRecipe/facts.ts';
import {roofHeightAt} from '../buildingRecipe/facts.ts';
import {placementProblems, resolvePlacement, type HouseTypeIntent} from './houseType.ts';
import {terraceRoof, withTerraceRoof} from './terraceRoof.ts';

const DIR = 'scripts/block-face', facts = JSON.parse(fs.readFileSync(`${DIR}/faces/evertsen-52-66/pands/0363100012147483/facts.json`, 'utf8')) as BuildingFacts;
const HEIGHTS = {rowM: 15.8, cornerM: 2.4, wingM: 13.9};
const ringArea = (r: number[][]) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length], o = r[0]; return s + (p[0] - o[0]) * (q[1] - o[1]) - (q[0] - o[0]) * (p[1] - o[1]); }, 0) / 2);

test('the terraces partition the footprint exactly, one flat height each', () => {
  const roofs = terraceRoof(facts, 5.96, HEIGHTS), plan = facts.surveyFootprintPolygonsRD.reduce((s, p) => s + ringArea(p[0]), 0);
  assert.ok(Math.abs(roofs.reduce((s, r) => s + r.areaM2, 0) - plan) < 1e-3);
  const heights = new Set(roofs.flatMap(r => r.vertices.map(v => (v[2] - facts.heights.groundNAP).toFixed(1))));
  assert.deepEqual([...heights].sort(), ['13.9', '15.8', '2.4']);
});

test('Jan Evertsenstraat 52-56: the row, the low corner before the wing, and the wing 3 m back', () => {
  const f = withTerraceRoof(facts, 5.96, HEIGHTS), [a, b] = f.fronts[0].endpointsRD, n = f.fronts[0].outwardNormalRD, w = f.fronts[0].widthM;
  const at = (along: number, back: number) => roofHeightAt(f.roofsRD, [a[0] + (b[0] - a[0]) * along / w - n[0] * back, a[1] + (b[1] - a[1]) * along / w - n[1] * back], f.heights.groundNAP)!;
  assert.ok(Math.abs(at(3, 1) - 15.8) < 1e-6);
  assert.ok(Math.abs(at(7, 1) - 2.4) < 1e-6);
  assert.ok(Math.abs(at(7, 4.5) - 13.9) < 1e-6);
  assert.ok(Math.abs(f.fronts.find(x => x.wingOf)!.eavesM - 13.9) < 1e-6);
});

test('a roof without a wing front in the facts is refused', () => {
  assert.throws(() => terraceRoof({...facts, fronts: facts.fronts.filter(f => !f.wingOf)}, 5.96, HEIGHTS), /wing front/);
});

test('extraFronts follow the row\'s modules; one on the row\'s own street or with a taken id is refused', () => {
  const t = JSON.parse(fs.readFileSync(`${DIR}/types/de-baarsjes/evertsen-1926-ladder-plain.json`, 'utf8')) as HouseTypeIntent;
  const intent = JSON.parse(fs.readFileSync(`${DIR}/faces/evertsen-52-66/intent.json`, 'utf8')), place = intent.houses.at(-1).type;
  assert.deepEqual(resolvePlacement(t, place, intent.street).design.fronts.map(f => f.id), ['m0', 'm1', 'wing', 'quay']);
  const bad = structuredClone(place);
  bad.extraFronts[0].id = 'm0'; bad.extraFronts[1].street = intent.street;
  const problems = placementProblems(new Map([[t.id, t]]), [{pandId: '0363100012147483', type: bad}], intent.street);
  assert.equal(problems.filter(p => p.includes('extraFronts')).length, 2);
});
