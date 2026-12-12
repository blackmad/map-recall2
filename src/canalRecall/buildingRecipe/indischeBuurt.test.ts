/**
 * Indische Buurt kit components (Makassarpleinbuurt 1925-26 perimeter blocks, 2026-10-17):
 *  - `storeyWindowWidths`: a storey's windows keep their axes and take a measured width (Molukkenstraat 25, 088701: three
 *    0.66 m attic lights over three ~1.1 m windows);
 *  - `paintedStoreys.from`: the paint starts over the storey floor (Gorontalostraat 31, 094616: the white top storey from
 *    its window sills, brick below);
 * validation, geometry against the fit, and byte-identical output without the keys.
 *   node --import tsx --test src/canalRecall/buildingRecipe/indischeBuurt.test.ts
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import type {BuildingFacts} from './facts.ts';
import {fitIntent, TRIM_DORMER_SILL_M} from './fit.ts';
import {FOOT_CLEARS_M} from '../landmarks/geometryAudit.ts';
import {validateIntent, type CanalHouseIntent} from './intent.ts';
import {resolvePlacement} from '../blockFace/houseType.ts';
import {defaultTypeLoader} from '../blockFace/typeLibrary.ts';

const factsOf = (face: string, pand: string): BuildingFacts => JSON.parse(fs.readFileSync(`scripts/block-face/faces/${face}/pands/${pand}/facts.json`, 'utf8'));

function house(typeId: string, pand: string, street: string, patch: (f: Record<string, unknown>) => void = () => {}): CanalHouseIntent {
  const t = defaultTypeLoader(typeId)!;
  const design = resolvePlacement(t, {type: t.id}, street).design;
  for (const f of design.fronts) patch(f as unknown as Record<string, unknown>);
  return validateIntent({schemaVersion: 1, kind: 'canal-house', id: `test-${pand.slice(-6)}`, pandId: pand, address: street, sources: [{id: 'strip', kind: 'street-panorama', capturedAt: '2023-01-02'}], ...design} as CanalHouseIntent);
}

const MOL = '0363100012088701', GOR = '0363100012094616';

test('validation: storeyWindowWidths keys, range and the storeys it may not share; paintedStoreys.from range', () => {
  const base = house('indisch-1926-attic-lights', MOL, 'Molukkenstraat');
  const front = (patch: Record<string, unknown>) => () => validateIntent({...base, fronts: base.fronts.map(f => ({...f, ...patch}))} as CanalHouseIntent);
  assert.throws(front({storeyWindowWidths: {'7': 0.6}}), /storeyWindowWidths.7: key must be a storey index/);
  assert.throws(front({storeyWindowWidths: {'4': 0.1}}), /storeyWindowWidths.4: a window width in metres/);
  assert.throws(front({storeyWindowWidths: {'4': 0.6}, storeyBayWidths: {'4': [1, 1, 1]}}), /storeyWindowWidths.4: only on the shared axes/);
  assert.doesNotThrow(front({storeyWindowWidths: {last: 0.6}}));
  const white = house('indisch-1926-white-attic', GOR, 'Gorontalostraat');
  const wf = (patch: Record<string, unknown>) => () => validateIntent({...white, fronts: white.fronts.map(f => ({...f, ...patch}))} as CanalHouseIntent);
  assert.throws(wf({paintedStoreys: {storeys: [3], colour: '#e8eae4', from: 4.5}}), /paintedStoreys.from/);
  assert.throws(wf({paintedStoreys: {storeys: [3], colour: '#e8eae4', at: 1}}), /paintedStoreys: \{storeys, colour, from\?\}/);
});

test('Molukkenstraat 25: attic lights 0.66 m wide on the body axes, the body windows unchanged', () => {
  const facts = factsOf('molukken-7-29', MOL);
  const fitted = fitIntent(house('indisch-1926-attic-lights', MOL, 'Molukkenstraat'), facts);
  const plain = fitIntent(house('indisch-1926-attic-lights', MOL, 'Molukkenstraat', f => { delete f.storeyWindowWidths; }), facts);
  const ops = fitted.recipe.elevations[0].openings.value, ref = plain.recipe.elevations[0].openings.value;
  const attic = ops.filter(o => /^s4-b\d$/.test(o.id)), atticRef = ref.filter(o => /^s4-b\d$/.test(o.id)), body = ops.filter(o => /^s3-b\d$/.test(o.id));
  assert.equal(attic.length, 3);
  for (const [k, o] of attic.entries()) {
    assert.equal(o.widthM, 0.66);
    // Same axis centre as without the key and as the window below.
    assert.ok(Math.abs(o.leftM + o.widthM / 2 - (atticRef[k].leftM + atticRef[k].widthM / 2)) < 1e-9);
    assert.ok(Math.abs(o.leftM + o.widthM / 2 - (body[k].leftM + body[k].widthM / 2)) < 1e-9);
  }
  assert.ok(body[0].widthM > 1, `body windows ${body[0].widthM}`);
  // Everything but the attic lights is as without the key.
  assert.deepEqual(ops.filter(o => !/^s4-/.test(o.id)), ref.filter(o => !/^s4-/.test(o.id)));
});

test('dormerSize: Gorontalostraat 31 dormer sill 1.0 m over the eaves, 1.4 m tall, front 1.6 m up the slope; validation; absent = style default', () => {
  const facts = factsOf('gorontalo-25-47', GOR);
  const dormers = (i: CanalHouseIntent) => fitIntent(i, facts).recipe.elevations[0].dormers!.value;
  const sized = dormers(house('indisch-1926-white-attic', GOR, 'Gorontalostraat'));
  const plain = dormers(house('indisch-1926-white-attic', GOR, 'Gorontalostraat', f => { delete f.dormerSize; }));
  assert.equal(sized.length, 1);
  // The flat trim dormer's default sill is TRIM_DORMER_SILL_M (8 cm, clear of the install audit's 6 cm FOOT_CLEARS_M).
  assert.ok(Math.abs(sized[0].bottomM - plain[0].bottomM - (1 - TRIM_DORMER_SILL_M)) < 1e-9, `sill ${sized[0].bottomM} vs default ${plain[0].bottomM}`);
  assert.equal(sized[0].heightM, 1.4);
  assert.equal(sized[0].setbackM, 1.6);
  // The flat style's own default: 1.8 m tall, 0.35 m back.
  assert.equal(plain[0].heightM, 1.8);
  assert.equal(plain[0].setbackM, 0.35);
  const base = house('indisch-1926-white-attic', GOR, 'Gorontalostraat');
  const front = (patch: Record<string, unknown>) => () => validateIntent({...base, fronts: base.fronts.map(f => ({...f, ...patch}))} as CanalHouseIntent);
  assert.throws(front({dormerSize: {sill: 3, rise: 1.4, setback: 1.6}}), /dormerSize: \{sill 0.05..2/);
  assert.throws(front({dormerSize: {sill: 1, rise: 1.4}}), /dormerSize/);
  assert.throws(front({dormers: 0, dormerSize: {sill: 1, rise: 1.4, setback: 1}}), /dormerSize: only with dormers/);
});

test('Gorontalostraat 31: the white top storey starts 0.44 m over its floor; without `from` it starts on the floor', () => {
  const facts = factsOf('gorontalo-25-47', GOR);
  const band = (i: CanalHouseIntent) => fitIntent(i, facts).recipe.elevations[0].bands!.value.find(b => b.id === 'painted-storey-s3')!;
  const lifted = band(house('indisch-1926-white-attic', GOR, 'Gorontalostraat'));
  const floor = band(house('indisch-1926-white-attic', GOR, 'Gorontalostraat', f => { f.paintedStoreys = {storeys: [3], colour: '#e8eae4'}; }));
  assert.ok(Math.abs(lifted.bottomM - floor.bottomM - 0.44) < 0.002, `${lifted.bottomM} vs ${floor.bottomM}`);
  assert.ok(Math.abs(lifted.bottomM + lifted.heightM - (floor.bottomM + floor.heightM)) < 0.002, 'same top');
});

test('dormerWindow: Djambistraat 13 brick dormer holds a 0.85 m window on a 0.15 m apron; validation; absent = no front wall', () => {
  const DJ = '0363100012110582', facts = factsOf('djambi-1-35', DJ);
  const dormers = (i: CanalHouseIntent) => fitIntent(i, facts).recipe.elevations[0].dormers!.value;
  const sized = dormers(house('indisch-1913-arched-pair-dormer', DJ, 'Djambistraat'));
  const plain = dormers(house('indisch-1913-arched-pair-dormer', DJ, 'Djambistraat', f => { delete f.dormerWindow; }));
  assert.equal(sized.length, 1);
  assert.equal(sized[0].frontWall?.apronM, 0.15);
  assert.ok(Math.abs(sized[0].frontWall!.sideM - (sized[0].widthM - 0.85) / 2) < 0.01);
  assert.equal(plain[0].frontWall, undefined);
  assert.equal(plain[0].widthM, sized[0].widthM);
  const base = house('indisch-1913-arched-pair-dormer', DJ, 'Djambistraat');
  const front = (patch: Record<string, unknown>) => () => validateIntent({...base, fronts: base.fronts.map(f => ({...f, ...patch}))} as CanalHouseIntent);
  assert.throws(front({dormerWindow: {light: 3, apron: 0.3}}), /dormerWindow: \{light 0.4..2/);
  assert.throws(front({dormers: 0}), /dormerWindow: only with dormers/);
});

test('dormerWindow.tall adds a head wall over the light; absent = no head wall; the 1913 dormer is 1.1 m tall', () => {
  const DJ = '0363100012110582', facts = factsOf('djambi-1-29', DJ);
  const dormers = (i: CanalHouseIntent) => fitIntent(i, facts).recipe.elevations[0].dormers!.value;
  const withTall = dormers(house('indisch-1913-arched-pair-dormer', DJ, 'Djambistraat'));
  assert.equal(withTall[0].frontWall?.apronM, 0.15);
  assert.ok(Math.abs(withTall[0].frontWall!.headM! - (1.1 - 0.15 - 0.85)) < 0.01, `${withTall[0].frontWall?.headM}`);
  const none = dormers(house('indisch-1913-arched-pair-dormer', DJ, 'Djambistraat', f => { const w = f.dormerWindow as Record<string, unknown>; delete w.tall; }));
  assert.equal(none[0].frontWall?.headM, undefined);
  const base = house('indisch-1913-arched-pair-dormer', DJ, 'Djambistraat');
  assert.throws(() => validateIntent({...base, fronts: base.fronts.map(f => ({...f, dormerWindow: {light: 0.85, apron: 0.15, tall: 3}}))} as CanalHouseIntent), /dormerWindow/);
});

test('palette.sash colours the sash bars (joinery) apart from the frame; absent = the frame colour', () => {
  const pand = '0363100012140561', facts = factsOf('lampong-2-20', pand);
  const run = (i: CanalHouseIntent) => JSON.stringify(fitIntent(i, facts).recipe);
  const red = house('indisch-1914-red-sash-pairs', pand, 'Lampongstraat');
  const noSash = house('indisch-1914-red-sash-pairs', pand, 'Lampongstraat');
  noSash.palette = {...noSash.palette, sash: undefined} as typeof noSash.palette;
  assert.ok(run(red).includes('#8a2a33'.toLowerCase()) || run(red).includes('#8a2a33'.toUpperCase()), 'sash colour reaches the recipe');
  assert.notEqual(run(red), run(noSash));
  assert.ok(!run(noSash).includes('#8a2a33'));
});

test('doorReveal.edge hugs the party wall and takes a half-width span; without edge the span minimum is 0.9 m', () => {
  const DJ = '0363100012110582', facts = factsOf('djambi-1-29', DJ);
  const base = house('indisch-1913-arched-pair-dormer', DJ, 'Djambistraat');
  const door = (i: CanalHouseIntent) => fitIntent(i, facts).recipe.elevations[0].openings!.value.filter(o => o.kind === 'door');
  const edge = door(base);
  const lefts = edge.map(o => o.leftM), wide = Math.max(...edge.map(o => o.leftM + o.widthM));
  assert.ok(edge.length > 0 && (Math.min(...lefts) === 0.3 || wide > 5), `edge door at ${lefts} ${wide}`);
  const noEdge = {...base, fronts: base.fronts.map(f => ({...f, doorReveal: {...f.doorReveal!, edge: undefined, span: 0.55}}))};
  assert.throws(() => validateIntent(noEdge as CanalHouseIntent), /doorReveal.span: 0.9/);
});

test('facts.photoTopM (block-face continuity.photoTops, round 18): a dormer drawn over the photo roof top is cut down to it; absent or under it = byte-identical', () => {
  const facts = factsOf('gorontalo-25-47', GOR), id = house('indisch-1926-white-attic', GOR, 'Gorontalostraat', f => { delete f.dormerSize; });
  const fit = (fx: BuildingFacts) => fitIntent(id, fx).recipe;
  const plain = fit(facts), d = plain.elevations[0].dormers!.value[0], top = d.bottomM + d.heightM + (d.roofRiseM ?? 0), front = id.fronts[0].id;
  // Over the drawn top: nothing moves.
  assert.deepEqual(fit({...facts, photoTopM: {[front]: top + 0.3}}), plain);
  // 0.5 m under it: the body loses 0.5 m, its foot and roof stay.
  const cut = fit({...facts, photoTopM: {[front]: top - 0.5}}).elevations[0].dormers!.value[0];
  assert.ok(Math.abs(cut.heightM - (d.heightM - 0.5)) < 0.002, `cut ${cut.heightM} vs ${d.heightM}`);
  assert.equal(cut.bottomM, d.bottomM);
  assert.equal(cut.roofRiseM, d.roofRiseM);
  // Far under it: no lower than 0.6 m.
  assert.equal(fit({...facts, photoTopM: {[front]: d.bottomM}}).elevations[0].dormers!.value[0].heightM, 0.6);
});

test('a dormer front behind the mansard face at its foot: the glass starts over the crossing (brouwers-6-18 166436 stone pediment, round 18)', () => {
  const facts = factsOf('gorontalo-25-47', GOR);
  const fitOf = (patch: (f: Record<string, unknown>) => void) => fitIntent(house('indisch-1926-white-attic', GOR, 'Gorontalostraat', f => { delete f.dormerSize; delete f.dormerWindow; patch(f); }), facts);
  const r = fitOf(f => { f.roofFront = 'mansard'; f.dormerBody = 'stone'; f.dormerStyle = 'pediment'; });
  const d = r.recipe.elevations[0].dormers!.value[0], m = r.report.fronts[0].mansard!;
  const cross = (d.setbackM! - 0.02) / m.setbackM * m.heightM - (d.bottomM - m.bottomM);
  assert.ok(cross > 0.2, `crossing ${cross}`);
  assert.ok(d.frontWall && d.frontWall.apronM >= cross, `apron ${d.frontWall?.apronM} over the crossing ${cross}`);
  // A plain (trim) dormer 5 cm back is crossed under the 5 cm clearance: no front wall, as before.
  const plain = fitOf(f => { f.roofFront = 'mansard'; f.dormerStyle = 'pediment'; delete f.dormerBody; }).recipe.elevations[0].dormers!.value[0];
  assert.equal(plain.frontWall, undefined);
});

test('trim dormer sill (face-fronts audit 2026-12-12): a dormer drawn all in trim stands TRIM_DORMER_SILL_M over the wall top, clear of the audit FOOT_CLEARS_M; host-bodied dormers keep 5 cm', () => {
  const facts = factsOf('gorontalo-25-47', GOR);
  const fitOf = (patch: (f: Record<string, unknown>) => void) => fitIntent(house('indisch-1926-white-attic', GOR, 'Gorontalostraat', f => { delete f.dormerSize; delete f.dormerWindow; patch(f); }), facts);
  const top = (r: ReturnType<typeof fitOf>) => r.recipe.elevations[0].dormers!.value[0].bottomM;
  // The same house with a stone dormer body: the wall top + 5 cm, as before.
  const trim = fitOf(f => { f.dormerStyle = 'pediment'; }), stone = fitOf(f => { f.dormerStyle = 'pediment'; f.dormerBody = 'stone'; });
  assert.equal(trim.recipe.elevations[0].dormers!.value[0].wallSurface, 'trim');
  assert.ok(Math.abs(top(trim) - top(stone) - (TRIM_DORMER_SILL_M - 0.05)) < 1e-9, `trim ${top(trim)} vs stone ${top(stone)}`);
  assert.ok(TRIM_DORMER_SILL_M - FOOT_CLEARS_M >= 0.015, 'the trim dormer foot clears the audit by at least 1.5 cm');
  // On a mansard too (wallen-oza-41-57 177915: a pediment dormer 5 cm over the mansard foot read 2.7 m2 outside).
  const mTrim = fitOf(f => { f.roofFront = 'mansard'; f.dormerStyle = 'pediment'; }), mStone = fitOf(f => { f.roofFront = 'mansard'; f.dormerStyle = 'pediment'; f.dormerBody = 'stone'; });
  assert.ok(Math.abs(top(mTrim) - top(mStone) - (TRIM_DORMER_SILL_M - 0.05)) < 1e-9, `mansard trim ${top(mTrim)} vs stone ${top(mStone)}`);
});
