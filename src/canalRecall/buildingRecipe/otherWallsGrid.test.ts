import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fitOtherWallsGrid, gridSlotOf, otherWallsGridMetres, otherWallsGridProblems, type OtherWallsGridIntent} from './otherWallsGrid.ts';
import {validateLargeIntent} from './largeIntent.ts';
import {compileBuilding} from './compile.ts';
import type {BuildingFacts} from './facts.ts';
import {meshHashOf} from '../../../scripts/building-recipes/mesh-hash.ts';

// lane large-ordinary-20261122: measured shader grids on large recipes' unlisted walls.
const kattenburg: OtherWallsGridIntent = {source: 'pano', bearings: [135], storeys: 6, groundRatio: 1.65, pitch: 0.46, window: {w: 1, h: 0.47, sill: 0.33}, groundWindow: 'blank', frame: '#e6e4de', wall: {colour: '#b3a898', material: 'panel'}, by: 'eye'};

test('validation: shares and counts only, a known source, at most one fallback, no unknown or metric keys', () => {
  assert.deepEqual(otherWallsGridProblems(undefined, []), []);
  assert.deepEqual(otherWallsGridProblems([kattenburg], ['pano']), []);
  assert.ok(otherWallsGridProblems([kattenburg], ['other']).some(p => p.includes('.source')));
  assert.ok(otherWallsGridProblems([{...kattenburg, bayM: 1.3}], ['pano']).some(p => p.includes('bayM: unknown field')));
  assert.ok(otherWallsGridProblems([{...kattenburg, window: {w: 1, h: 0.7, sill: 0.4}}], ['pano']).some(p => p.includes('sill + h')));
  assert.ok(otherWallsGridProblems([{...kattenburg, window: {w: 1.2, h: 0.4, sill: 0.3}}], ['pano']).some(p => p.includes('.w')));
  assert.ok(otherWallsGridProblems([{...kattenburg, wall: {colour: 'beige'}}], ['pano']).some(p => p.includes('wall.colour')));
  const {bearings: _b, ...fallback} = kattenburg;
  assert.ok(otherWallsGridProblems([fallback, fallback], ['pano']).some(p => p.includes('at most one')));
  assert.ok(otherWallsGridProblems([], ['pano']).length);
});

test('metres: storeys from the eaves, ground ratio, bay from the pitch, shares of bay and storey', () => {
  const m = otherWallsGridMetres(kattenburg, 19.0); // 19 / (1.65 + 5) = 2.857
  assert.equal(m.storeyM.length, 2);
  assert.ok(Math.abs(m.storeyM[1] - 2.857) < 1e-3);
  assert.ok(Math.abs(m.storeyM[0] - 1.65 * 2.857) < 1e-2);
  assert.ok(Math.abs(m.bayM - 0.46 * 2.857) < 1e-3);
  assert.equal(m.default.w, m.bayM, 'w 1 is a ribbon');
  assert.equal(m.ground, 'blank');
  assert.equal(m.rows, 6);
  assert.deepEqual(otherWallsGridMetres({...kattenburg, groundRatio: undefined}, 18).storeyM, [3]);
});

test('fit: each panel to its bearing, the tallest claimed panel sets the storeys, colour and cell carried', () => {
  const {bearings: _b, ...fallback} = kattenburg;
  const {fits, entryOf} = fitOtherWallsGrid([kattenburg, {...fallback, wall: undefined}], [
    {bearing: 140, topM: 19, area: 300}, {bearing: 130, topM: 9, area: 900}, {bearing: 300, topM: 12, area: 100},
  ]);
  assert.deepEqual(entryOf, [0, 0, 1]);
  assert.equal(fits[0]!.slot, gridSlotOf(0));
  assert.equal(fits[0]!.eavesM, 19);
  assert.equal(fits[0]!.wallHex, '#b3a898');
  assert.equal(fits[0]!.material, 'stone');
  assert.equal(fits[1]!.wallHex, undefined);
  assert.equal(fitOtherWallsGrid([kattenburg], [{bearing: 300, topM: 12, area: 100}]).fits[0], null, 'an entry with no panel fits nothing');
});

test('compile: absent is the same mesh and recipe; present moves no triangle and only the grid walls', () => {
  const dir = 'scripts/building-recipes/houses/cgm-190-202277';
  const raw = JSON.parse(fs.readFileSync(`${dir}/intent.json`, 'utf8')), f: BuildingFacts = JSON.parse(fs.readFileSync(`${dir}/facts.json`, 'utf8'));
  assert.ok(raw.otherWallsGrid, 'the CGM hall carries a measured grid');
  const {otherWallsGrid: _drop, ...without} = raw;
  const a = compileBuilding(validateLargeIntent(without), f), a2 = compileBuilding(validateLargeIntent(structuredClone(without)), f);
  const b = compileBuilding(validateLargeIntent(raw), f);
  assert.equal(meshHashOf(a.group), meshHashOf(a2.group));
  assert.equal('gridFits' in a.recipe.other, false);
  assert.equal('gridPanelSlot' in a.recipe.other, false);
  assert.ok(b.recipe.other.gridFits?.some(Boolean));
  const tris = (g: typeof a.group) => g.children.reduce((n: number, m: any) => n + (m.geometry.index ? m.geometry.index.count : m.geometry.getAttribute('position').count) / 3, 0);
  assert.equal(tris(b.group), tris(a.group));
  const specs = b.group.children.filter((m: any) => m.material?.userData?.windowGridSpec);
  assert.ok(specs.length >= 1 && specs.every((m: any) => m.material.userData.windowGrid === true));
  assert.equal(a.group.children.some((m: any) => m.material?.userData?.windowGridSpec), false);
});
