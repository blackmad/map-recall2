/**
 * Round E 3 kit (Fable's gable consult, 2026-12-02). `crownOutline`: the crown's outline traced from the strip, drawn as
 * it stands, with a thin dark coping along its rakes (heije-40-56, hasebroek-105-115, bellamy-127-141, heije-41-53,
 * hasebroek-90-98, mieris-24-30). `corniceStop`: the cornice, its brackets and its shadow band run only beside the crown, so
 * the gable's brick runs unbroken to the peak and its attic light may stand below the eaves. Crest pieces on a stepped crest
 * stand no taller than a tread, and a finial on a point sinks onto both rakes (mieris-24-30: 0.5 m flame claws where the
 * photo shows teeth under 0.2 m; finials floating over the apex). Absent = byte-identical.
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {copingBand, crownProfile, shoulderedProfile, tracedProfile, tracedTop} from '../crownOutline.ts';
import {apexSeat, gableOrnaments, stepRise} from './gableOrnament.ts';
import {corniceRunsBeside, fitIntent} from './fit.ts';
import {validateIntent, type CanalHouseIntent, type FrontIntent} from './intent.ts';
import {houseIntents} from '../blockFace/intent.ts';
import type {BuildingFacts} from './facts.ts';

const F = 'scripts/block-face/faces', RUN = 'keizersgracht-596-648-r1', PAND = '0363100012175654';
const base = (): CanalHouseIntent => houseIntents(JSON.parse(fs.readFileSync(`${F}/${RUN}/intent.json`, 'utf8'))).find(i => i.pandId === PAND)!;
const facts = (): BuildingFacts => JSON.parse(fs.readFileSync(`${F}/${RUN}/pands/${PAND}/facts.json`, 'utf8'));
/** A 45-degree point with 0.3 m plumb kneelers over a span: shares and rises (heije-40-56's traced gable). */
const PTS: [number, number][] = [[0, 0.3], [0.1, 0.3], [0.5, 2.3], [0.9, 0.3], [1, 0.3]];
const v = (f: Partial<FrontIntent>, i = base()) => { try { validateIntent({...i, fronts: [{...i.fronts[0], ...f}, ...i.fronts.slice(1)]} as CanalHouseIntent); return ''; } catch (e) { return (e as Error).message; } };

test('traced outline: the points over the span from the eaves corners; the top is the highest point; crownProfile draws it', () => {
  const p = tracedProfile(PTS, 5, 13);
  assert.deepEqual(p, [[0, 13], [0, 13.3], [0.5, 13.3], [2.5, 15.3], [4.5, 13.3], [5, 13.3], [5, 13]]);
  assert.equal(tracedTop(PTS, 13), 15.3);
  assert.deepEqual(crownProfile({gable: 'point', crownOutline: {points: PTS}} as FrontIntent, 5, 13, 15.3), p);
  // Absent: the stock point (byte-identical).
  assert.notDeepEqual(crownProfile({gable: 'point'} as FrontIntent, 5, 13, 15.3), p);
});

test('coping: one quad per sloping or level segment over the eaves, none on plumb sides or the eaves line', () => {
  const q = copingBand(tracedProfile(PTS, 5, 13), 0.06, 13);
  assert.equal(q.length, 4);
  for (const quad of q) { assert.equal(quad.length, 4); assert.ok(Math.abs(quad[3][1] - quad[0][1] - 0.065) < 1e-9); }
});

test('cornice runs beside the crowns: merged, clipped to the front, slivers dropped', () => {
  assert.deepEqual(corniceRunsBeside([[1, 3]], 6), [{leftM: 0, widthM: 1}, {leftM: 3, widthM: 3}]);
  assert.deepEqual(corniceRunsBeside([[3.5, 5], [0, 2], [1.5, 2.5]], 6), [{leftM: 2.5, widthM: 1}, {leftM: 5, widthM: 1}]);
  assert.deepEqual(corniceRunsBeside([[0.02, 5.99]], 6), []);
});

test('validator: crownOutline only on a point without crownRise, well-formed points, coping 0.03..0.15; corniceStop needs a crown span; a sill below the eaves only with it', () => {
  const ok: Partial<FrontIntent> = {gable: 'point', crownRise: undefined, crownAt: {from: 0.2, to: 0.8}, crownOutline: {points: PTS, coping: 0.06}, cornice: 'bracketed'};
  assert.equal(v(ok), '');
  assert.match(v({...ok, gable: 'step'}), /crownOutline: only with gable "point"/);
  assert.match(v({...ok, crownRise: 0.8}), /not with crownRise/);
  assert.match(v({...ok, crownOutline: {points: [[0.1, 0.3], [0.5, 2], [1, 0.3]]}}), /crownOutline\.points/);
  assert.match(v({...ok, crownOutline: {points: [[0, 0.3], [0.6, 2], [0.5, 2], [1, 0.3]]}}), /crownOutline\.points/);
  assert.match(v({...ok, crownOutline: {points: PTS, coping: 0.3}}), /coping: 0\.03\.\.0\.15/);
  assert.equal(v({...ok, corniceStop: true, atticWindows: 1, atticSize: {span: 1, rise: 1.2, sill: -0.6}}), '');
  assert.match(v({...ok, atticWindows: 1, atticSize: {span: 1, rise: 1.2, sill: -0.6}}), /sill\? 0\.\.4/);
  assert.match(v({...ok, crownAt: undefined, corniceStop: true}), /corniceStop: needs a crown on part of the front/);
});

test('fit: a traced crown with a coping and a cornice that stops at it; the attic light below the eaves; absent = byte-identical', () => {
  const i = base(), f0 = i.fronts[0];
  const plain = fitIntent(i, facts()).recipe;
  assert.deepEqual(fitIntent(JSON.parse(JSON.stringify(i)), facts()).recipe, plain, 'deterministic');
  const traced: CanalHouseIntent = {...i, fronts: [{...f0, gable: 'point', crownRise: undefined, crownAt: {from: 0.25, to: 0.75}, crownOutline: {points: PTS, coping: 0.06}, cornice: 'bracketed', corniceStop: true,
    atticWindows: 1, atticSize: {span: 0.9, rise: 1.2, sill: -0.5}, gableOrnament: undefined, crownCap: undefined, crownNeckWidth: undefined, crownShoulderRise: undefined, crownShoulder: undefined, crownCapCornice: undefined,
    crownFinial: undefined, crownSteps: undefined, crownStepCap: undefined, shouldered: undefined, entablature: undefined, crownHalf: undefined, crownGroups: undefined, crownBays: undefined} as FrontIntent, ...i.fronts.slice(1)]};
  const {recipe, report} = fitIntent(traced, facts()), el = recipe.elevations[0], fr = report.fronts?.[0] ?? (report as any).fronts?.[0];
  const eaves = (fr as any)?.eavesM as number, width = (fr as any)?.widthM as number;
  const c = el.cornice!.value;
  assert.equal(c.spans?.length, 2);
  // The runs leave the crown span (a quarter in from each side) free.
  assert.ok(Math.abs(c.spans![0].widthM - width * 0.25) < 0.02 && Math.abs(c.spans![1].leftM - width * 0.75) < 0.02, JSON.stringify(c.spans));
  const crown = el.crown!.value;
  assert.equal(crown.trimWidthM, 0, 'the coping replaces the white edge');
  assert.ok(Math.abs(Math.max(...crown.profile.map(p => p[1])) - (eaves + 2.3)) < 1e-3);
  const coping = el.ornaments!.value.filter(o => o.id.includes('coping'));
  assert.equal(coping.length, 4);
  assert.ok(coping.every(o => o.fill === 'shade'));
  const attic = el.openings.value.find(o => o.id.startsWith('attic'))!;
  assert.ok(Math.abs(attic.bottomM - (eaves - 0.5)) < 1e-6, `${attic.bottomM} vs ${eaves}`);
  const shadow = (el.bands?.value ?? []).filter(b => b.id.startsWith('cornice-shadow'));
  assert.ok(shadow.every(b => c.spans!.some(s => b.leftM >= s.leftM - 1e-6 && b.leftM + b.widthM <= s.leftM + s.widthM + 1e-6)), 'the shadow band runs only under the cornice');
  assert.equal(plain.elevations[0].cornice?.value.spans, undefined);
});

test('crest pieces no taller than a tread; a finial sinks onto the rakes of a point; no treads, no cap', () => {
  const W = 2.9, E = 14.22, S = {shoulder: 2.0, rise: 0.85, steps: 3};
  const p = shoulderedProfile(W, E, S), rise = 0.85 / 4;
  assert.ok(Math.abs(stepRise(p)! - rise) < 1e-3);
  assert.equal(stepRise(shoulderedProfile(W, E, {shoulder: 2, rise: 0.85})), null);
  const o = gableOrnaments({ornament: {stepPinnacles: 'shoulders', finial: 'crab', crestFill: 'shade'}, profile: p, eavesM: E, widthM: W, idPrefix: ''}).ornaments;
  for (const x of o) { const ys = x.profile.map(q => q[1]); assert.ok(Math.max(...ys) - Math.min(...ys) <= rise + 1e-3, `${x.id} ${Math.max(...ys) - Math.min(...ys)}`); }
  const fin = o.find(x => x.id === 'finial')!, top = E + 2.85;
  assert.ok(Math.min(...fin.profile.map(q => q[1])) < top - 0.05, 'seated into the apex, not standing on its tip');
  assert.ok(apexSeat(p, 0.2) > 0 && apexSeat([[0, 0], [0, 1], [2, 1], [2, 0]], 0.2) === 0);
});
