/**
 * Lean faces round 20 (hooch-8-22 round 19: the revise's "dormers proud against the sky" ask gave five 1.8 m white flat
 * dormers over a roof stated 0.3 storeys high; the install audit refused 16.5 m2 of frame standing in the air):
 *  - the kit refuses it at compile (`dormers-hosted`), only on a stated low roof and only for trim-bodied dormers more
 *    than 0.3 m over its top; the same face with the dormers sized to the photo compiles without it;
 *  - the revise prompt says so where it asks for proud dormers, and lists the refusal as a repair;
 *  - the author glossary carries the rule.
 *   node --import tsx --test src/canalRecall/blockFace/lean/round20.test.ts
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {compileFace} from '../../../../scripts/block-face/compile.ts';
import {DORMER_HOSTED, kitRepairs, patchPrompt, roofline} from './comparePatch.ts';
import {KIT_GLOSSARY} from './kitDigest.ts';

const FIXTURE = 'src/canalRecall/blockFace/lean/fixtures/hooch-8-22-r19-intent.json';
const OUT = `${process.env.TMPDIR ?? '/tmp'}/round20-hooch`;
const hosted = (r: any) => r.gates.filter((g: any) => g.id === 'dormers-hosted');

test('dormers-hosted: five white flat dormers 0.78 m over the stated low roof are refused; sized to the photo they compile', async () => {
  const intent = JSON.parse(fs.readFileSync(FIXTURE, 'utf8'));
  const log = console.log; console.log = () => {};
  try {
    const r = (await compileFace('hooch-8-22', {intent, outDir: `${OUT}/a`})).report as any;
    const fails = hosted(r);
    assert.equal(fails.length, 5, JSON.stringify(fails.map((g: any) => g.pand)));
    assert.ok(fails.every((g: any) => !g.pass && /dormerSize\.rise/.test(g.limit)));
    assert.equal(r.passed, false);
    // The photo's dormers are about 0.9 m: sized so, nothing is refused.
    for (const h of intent.houses) for (const f of h.design?.fronts ?? []) if (f.dormers) f.dormerSize = {sill: 0.05, rise: 0.9, setback: 0.35};
    const ok = (await compileFace('hooch-8-22', {intent, outDir: `${OUT}/b`})).report as any;
    assert.equal(hosted(ok).length, 0);
  } finally { console.log = log; }
});

test('revise prompt: the proud-dormer ask names the host rule; a refusal becomes a repair line', () => {
  assert.ok(roofline().includes(DORMER_HOSTED));
  assert.ok(roofline([2, 3]).includes(DORMER_HOSTED));
  assert.ok(!roofline([]).includes(DORMER_HOSTED));
  const lines = kitRepairs([{id: 'compile-gates', pass: false, detail: '135779/dormers-hosted, 090747/dormers-hosted, 079894/storey-height'}, {id: 'colour', pass: false, detail: 'x'}], p => ({'135779': 3, '090747': 4} as Record<string, number>)[p] ?? null);
  assert.equal(lines.length, 2);
  assert.match(lines[0], /^plot 3: the kit refused its dormers/);
  const p = patchPrompt({street: 'S', plots: 8, images: [], designs: '', digest: '', round: 1, revise: {pass: 2, of: 3, repairs: lines}});
  assert.match(p, /THE KIT AND THE SELF-CHECK FOUND \(repair these first\):\n- plot 3/);
  assert.doesNotMatch(patchPrompt({street: 'S', plots: 8, images: [], designs: '', digest: '', round: 1, revise: {pass: 2, of: 3}}), /THE KIT AND THE SELF-CHECK FOUND/);
});

test('glossary: dormers over a low roof', () => {
  assert.ok(KIT_GLOSSARY.some(l => l.startsWith('DORMERS OVER A LOW ROOF') && /dormers-hosted/.test(l)));
});

test('revise repairs: an opening-cols miss names the design, the plots and both counts (lairesse-7-19)', () => {
  const lines = kitRepairs([{id: 'opening-cols', pass: false, design: 'd1', detail: 'window columns: 091058 strip-wide 5-7 vs model 3'}, {id: 'opening-cols', pass: true, design: 'd2', detail: 'window columns: 000001 strip 3 vs model 3'}], p => p === '091058' ? 1 : null);
  assert.equal(lines.length, 1);
  assert.match(lines[0], /^design d1: window columns .*plot 1 photo 5-7, drawn 3/);
});
