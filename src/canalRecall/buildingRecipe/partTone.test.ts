/**
 * Part-tone colour slots (lean/partTone.ts, 2026-12-02): `windowHead.archRing.tone`, `balconies.colour` and
 * `dormerColour` are drawn, validated, and absent compile byte-identically.
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {compileBuilding} from './compile.ts';
import {validateIntent} from './intent.ts';
import type {BuildingFacts} from './facts.ts';
import {createHash} from 'node:crypto';

const DIR = 'scripts/building-recipes/houses/cw-heren-175702';
const base = () => JSON.parse(fs.readFileSync(`${DIR}/intent.json`, 'utf8'));
const facts = (): BuildingFacts => JSON.parse(fs.readFileSync(`${DIR}/facts.json`, 'utf8'));
/** Every mesh's name, positions and colour, in traversal order. */
const meshHashOf = (g: T.Object3D) => { const h = createHash('sha256'); g.traverse(o => { if (o instanceof T.Mesh) { h.update(o.name + (o.material as T.MeshStandardMaterial).color.getHexString()); h.update(Buffer.from(new Float32Array(Array.from(o.geometry.getAttribute('position').array)).buffer)); } }); return h.digest('hex'); };
const problems = (i: unknown) => { try { validateIntent(i); return []; } catch (e) { return (e as Error).message.split('\n'); } };
const colours = (g: T.Object3D, re: RegExp) => { const out = new Set<string>(); g.traverse(o => { if (o instanceof T.Mesh && re.test(o.name)) out.add('#' + (o.material as T.MeshStandardMaterial).color.getHexString()); }); return [...out]; };
const withParts = (i: any) => { i.fronts[0].balconies = {storeys: [1], bays: [1], style: 'stone-console', rail: 'iron'}; i.fronts[0].dormers = 1; i.fronts[0].dormerStyle = 'flat'; i.fronts[0].dormerBody = 'timber'; return i; };

test('part-tone slots: absent = byte-identical, set = drawn in that colour', () => {
  const plain = withParts(base()), h0 = meshHashOf(compileBuilding(plain, facts()).group);
  assert.equal(meshHashOf(compileBuilding(withParts(base()), facts()).group), h0, 'deterministic');
  const toned = withParts(base());
  toned.fronts[0].windowHead.archRing.tone = '#d89a7c'; toned.fronts[0].balconies.colour = '#2e2c2a'; toned.fronts[0].dormerColour = '#eeeae2';
  assert.deepEqual(problems(toned), []);
  const g = compileBuilding(toned, facts()).group;
  assert.notEqual(meshHashOf(g), h0);
  assert.deepEqual(colours(g, /^ornament\/arch-/), ['#d89a7c']);
  assert.deepEqual(colours(g, /^timber-balcony\/.*\/platform$/), ['#2e2c2a']);
  const dormer = colours(g, /^dormer\/dormer-\d+\/(left-wall|right-wall|front-apron|front-left|front-right)$/);
  assert.ok(dormer.length === 1 && dormer[0] === '#eeeae2', JSON.stringify(dormer));
});

test('part-tone slots: validation', () => {
  const bad = withParts(base());
  bad.fronts[0].windowHead.archRing.tone = 'salmon'; bad.fronts[0].dormerColour = '#12'; bad.fronts[0].balconies = {storeys: [1], bays: [1], colour: '#000000'};
  const p = problems(bad);
  assert.ok(p.some(x => /archRing\.tone/.test(x)), p.join('\n'));
  assert.ok(p.some(x => /dormerColour/.test(x)));
  assert.ok(p.some(x => /balconies\.colour/.test(x)), 'a guard balcony has no platform colour');
});
