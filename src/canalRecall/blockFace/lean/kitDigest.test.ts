import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildKitDigest, enumConstants, kitDigestText, validatorEnums} from './kitDigest.ts';

const SRC = fs.readFileSync(new URL('../../buildingRecipe/intent.ts', import.meta.url), 'utf8');

test('validator enums are read from the real recipe validator', () => {
  const e = validatorEnums(SRC);
  const gable = e.find(x => x.suffix === '.gable');
  assert.deepEqual(gable?.values, enumConstants(SRC).get('GABLES'));
  assert.ok(e.length >= 40, `only ${e.length} enum checks found; did the validator's oneOf form change?`);
});

test('every enum constant the validator checks with oneOf is in the digest enums (breaks on a new unread enum form)', () => {
  const used = new Set(validatorEnums(SRC).map(e => e.source));
  const checked = [...SRC.matchAll(/oneOf\(\s*[^,]+,\s*([A-Z][A-Z0-9_]*)\s*,/g)].map(m => m[1]);
  for (const name of checked) assert.ok(used.has(name), `${name} is checked by oneOf but not read into the digest`);
});

test('fields: enums take the validator values, numbers their observed range, map keys collapse', () => {
  const designs = [
    {fronts: [{gable: 'bell', storeys: 3, axisWindows: {'0': 'two-light'}, shopfront: {evidence: 'strip x 0-10'}}], palette: {brick: '#7a4a3a'}},
    {fronts: [{gable: 'step', storeys: 5}]},
  ];
  const d = buildKitDigest(designs, SRC);
  const f = (p: string) => d.fields.find(x => x.path === p)!;
  assert.equal(f('fronts[].gable').kind, 'enum');
  assert.ok(f('fronts[].gable').values!.includes('spout'));
  assert.deepEqual([f('fronts[].storeys').min, f('fronts[].storeys').max, f('fronts[].storeys').used], [3, 5, 2]);
  assert.equal(f('fronts[].axisWindows.<n>').kind, 'string');
  assert.equal(f('fronts[].shopfront.evidence').kind, 'text');
  assert.equal(f('palette.brick').kind, 'colour');
  assert.match(kitDigestText(d), /fronts\[\]\.gable: one of spout\|/);
});

test('a palette slot is a colour, never the front enum of the same name (palette.cornice is not none|simple|...)', () => {
  const d = buildKitDigest([{fronts: [{cornice: 'simple'}], palette: {cornice: '#eeeeee'}}], SRC);
  assert.equal(d.fields.find(x => x.path === 'fronts[].cornice')!.kind, 'enum');
  assert.equal(d.fields.find(x => x.path === 'palette.cornice')!.kind, 'colour');
});

test('round B: no FrontIntent field the kit draws is hidden from authors (in the table, surfaced, or named with a reason)', async () => {
  const {SURFACED_FIELDS, NOT_FOR_AUTHORS, interfaceMembers} = await import('./kitDigest.ts');
  const members = interfaceMembers(SRC, 'FrontIntent');
  assert.ok(members.length > 120, `${members.length} FrontIntent members read`);
  for (const x of SURFACED_FIELDS) {
    const m = /^fronts\[\]\.([a-zA-Z]+)/.exec(x.path);
    if (m) assert.ok(members.includes(m[1]), `${x.path}: no FrontIntent member ${m[1]}`);
  }
  for (const k of Object.keys(NOT_FOR_AUTHORS)) assert.ok(members.includes(k), `NOT_FOR_AUTHORS ${k} is no FrontIntent member`);
  const digest = fs.readFileSync(new URL('../../../../scripts/block-face/lean/kit-digest.txt', import.meta.url), 'utf8');
  const table = digest.split('\n\n')[0];
  const hidden = members.filter(m => !table.includes(`fronts[].${m}`) && !(m in NOT_FOR_AUTHORS));
  assert.deepEqual(hidden, [], `FrontIntent fields hidden from the digest: ${hidden.join(', ')} (surface them in SURFACED_FIELDS or name them in NOT_FOR_AUTHORS)`);
  for (const f of ['doorPairs', 'pairTransom', 'doorSurround', 'plinth', 'wideGround', 'doorLeaf.arch', 'axisSizes', 'mullionWidth']) assert.ok(table.includes(`fronts[].${f}`), f);
});
