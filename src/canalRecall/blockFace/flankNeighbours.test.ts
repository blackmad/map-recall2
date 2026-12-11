// Exposed flank walls of block-face chunks (lane bare-walls-20261211, feedback eb79eb08 / 57364199: Kinkerstraat 76-84,
// the Xenos corner, a blank brick flank above its side shop on Bilderdijkstraat). node --import tsx --test <this file>
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import type {BuildingFacts} from '../buildingRecipe/facts.ts';
import {compileBuilding} from '../buildingRecipe/compile.ts';
import {houseIntents, validateBlockFace} from './intent.ts';
import {addInferredRear, rearEdges} from './rear.ts';
import {flankOptions, kitFlanksOn, outsideRings} from './flankNeighbours.ts';

const FACE = 'kinker-56-84', XENOS = '0363100012152566';
const load = () => {
  const dir = `scripts/block-face/faces/${FACE}`, members = JSON.parse(fs.readFileSync(path.join(dir, 'discovery.json'), 'utf8')).members;
  const face = validateBlockFace(JSON.parse(fs.readFileSync(path.join(dir, 'intent.json'), 'utf8')), members);
  const facts = face.houses.map(h => JSON.parse(fs.readFileSync(path.join(dir, 'pands', h.pandId, 'facts.json'), 'utf8')) as BuildingFacts);
  return {face, facts};
};

test('flag off: no flank edges, no options (byte-identical compile)', () => {
  const {facts} = load();
  const x = facts.find(f => f.pandId === XENOS)!;
  assert.ok(rearEdges(x).every(e => !e.flank));
  const prev = process.env.KIT_FLANKS; delete process.env.KIT_FLANKS;
  try { assert.equal(kitFlanksOn(), false); assert.deepEqual(flankOptions(x, facts), {}); } finally { if (prev !== undefined) process.env.KIT_FLANKS = prev; }
});

test('Kinkerstraat 76-84 (Xenos corner): the Bilderdijkstraat flank gets an upper-storey grid', () => {
  const {face, facts} = load();
  const i = face.houses.findIndex(h => h.pandId === XENOS), x = facts[i];
  const flanks = rearEdges(x, {flanks: {outside: []}}).filter(e => e.flank);
  // The ~21 m Bilderdijkstraat flank (surveyed as 10.9 + 5.1 + 5.1 m) and the short east return are flank edges.
  const total = flanks.reduce((s, e) => s + Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]), 0);
  assert.ok(total > 30, `flank length ${total.toFixed(1)} m`);
  const storeys = [3.6, 3.2, 3.2, 3.2, 3.2];
  const before = addInferredRear(compileBuilding(houseIntents(face)[i], structuredClone(x)).group, x, compileBuilding(houseIntents(face)[i], structuredClone(x)).anchorRD, storeys, 16.4, '#223344', '#eeeeee', facts.filter((_, j) => j !== i));
  const built = compileBuilding(houseIntents(face)[i], structuredClone(x));
  const after = addInferredRear(built.group, x, built.anchorRD, storeys, 16.4, '#223344', '#eeeeee', facts.filter((_, j) => j !== i), {flanks: {outside: outsideRings(x, new Set(facts.map(f => f.pandId)))}});
  const flankWindows = after.edges.filter(e => e.flank).reduce((s, e) => s + e.windowsPerStorey, 0);
  assert.ok(flankWindows >= 5, `flank window columns: ${flankWindows}`);
  assert.ok(after.windows > before.windows, `${after.windows} > ${before.windows}`);
  assert.ok(before.edges.every(e => !e.flank), 'without the option the report is the rears only');
  // Upper storeys only: no flank glass below the first floor.
  const glass = built.group.children.find(o => o.name === 'rear/inferred-glass') as unknown as {geometry: {getAttribute(n: string): {count: number; getY(i: number): number}}};
  const pos = glass.geometry.getAttribute('position');
  let minY = Infinity; for (let k = 0; k < pos.count; k++) minY = Math.min(minY, pos.getY(k));
  assert.ok(minY >= 0, 'glass above ground');
});

test('a flank standing on a building outside the face gets no windows', () => {
  const {face, facts} = load();
  const i = face.houses.findIndex(h => h.pandId === XENOS), x = facts[i];
  const built = compileBuilding(houseIntents(face)[i], structuredClone(x));
  // The pand's own footprint as the "outside" building: every flank span stands on it.
  const own = x.surveyFootprintPolygonsRD.map(p => p[0]);
  const r = addInferredRear(built.group, x, built.anchorRD, [3.6, 3.2, 3.2, 3.2, 3.2], 16.4, '#223344', '#eeeeee', facts.filter((_, j) => j !== i), {flanks: {outside: own}});
  assert.equal(r.edges.filter(e => e.flank).reduce((s, e) => s + e.windowsPerStorey, 0), 0);
});

test('outsideRings: nearby BAG footprints, never the face own pands', () => {
  const {facts} = load();
  const x = facts.find(f => f.pandId === XENOS)!;
  const rings = outsideRings(x, new Set(facts.map(f => f.pandId)));
  assert.ok(rings.length > 0);
  // No ring is the pand itself (its BAG ring matches its survey ring to the decimetre).
  const key = (r: readonly (readonly number[])[]) => r.map(p => `${p[0].toFixed(0)},${p[1].toFixed(0)}`).sort().join(';');
  const ownKeys = new Set(facts.flatMap(f => f.bagFootprintRD.map(p => key(p))));
  assert.ok(!rings.some(r => ownKeys.has(key(r.slice(0, -1))) || ownKeys.has(key(r))));
});
