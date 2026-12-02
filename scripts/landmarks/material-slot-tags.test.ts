import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import test from 'node:test';
import {inferredSlotExtras} from '../../src/canalRecall/look/materialSlotInference';
import {slotTintBytes} from '../../src/canalRecall/look/cityLook';
import {MATERIAL_SLOT_TAG, MATERIAL_SLOT_TAGS, slotTagFor, statedOverrideExtras, tagExtras} from './material-slot-tags';

test('tagExtras without a measured tint is the pre-#226 tag, key for key and in order', () => {
  const base = inferredSlotExtras('slate', '#4a525d'), tag = {slot: 'roofTile' as const, why: 'test'};
  const before = {...base, materialSlot: tag.slot, materialSlotTag: MATERIAL_SLOT_TAG};
  assert.equal(JSON.stringify(tagExtras(base, tag)), JSON.stringify(before));
  for (const [id, tags] of Object.entries(MATERIAL_SLOT_TAGS)) for (const [name, t] of Object.entries(tags)) {
    if (t.measured) continue;
    const b = inferredSlotExtras(name, '#808080');
    assert.equal(JSON.stringify(tagExtras(b, t)), JSON.stringify({...b, materialSlot: t.slot, materialSlotTag: MATERIAL_SLOT_TAG}), `${id}/${name}`);
  }
});

test('a measured tag writes its colour as a measured tint and refuses a malformed one', () => {
  const ex = tagExtras(inferredSlotExtras('slate', '#6f7173'), {slot: 'bitumen', why: 'test', measured: '#e8e7e3'});
  assert.equal(ex.materialSlot, 'bitumen');
  assert.equal(ex.tint, '#e8e7e3');
  assert.equal(ex.tintSource, 'measured');
  assert.throws(() => tagExtras({tint: '#000000'}, {slot: 'bitumen', why: 'x', measured: '#E8E7E3'}), /measured tint/);
  assert.throws(() => tagExtras({tint: '#000000'}, {slot: 'bitumen', why: 'x', measured: 'white'}), /measured tint/);
});

test('Ziggo Dome: the white membrane roof draws its measured colour, not the gravel the light slate got', () => {
  const tag = slotTagFor('ziggo-dome', 'slate');
  assert.ok(tag?.measured);
  // the untagged path: the catalogue's slate #6f7173 on a level face is a flat roof with the bitumen tint -> warm gravel
  assert.deepEqual(slotTintBytes('bitumen', '#6f7173'), [158, 146, 129, 255]);
  const [r, g, b] = slotTintBytes(tag.slot, tag.measured, 'measured');
  assert.deepEqual([r, g, b], [0xe8, 0xe7, 0xe3]);
});

test('a spec-stated wall override is drawn as stated; no override leaves the extras untouched', () => {
  const brick = inferredSlotExtras('brick', '#5f4b41');
  assert.equal(statedOverrideExtras(brick, undefined, '#5f4b41'), brick, 'no override: the same object');
  assert.equal(statedOverrideExtras(brick, '#5F4B41', '#5f4b41').tintSource, 'measured');
  assert.equal(JSON.stringify(statedOverrideExtras(brick, '#5f4b41', '#5f4b41')), JSON.stringify({...brick, tintSource: 'measured'}));
  assert.equal(statedOverrideExtras(brick, '#112233', '#5f4b41'), brick, 'a colour other than the stated one is not the override');
  const slate = inferredSlotExtras('slate', '#45474a');
  assert.equal(statedOverrideExtras(slate, '#45474a', '#45474a'), slate, 'only brick and accent slots');
  const tagged = tagExtras(inferredSlotExtras('slate', '#6f7173'), {slot: 'bitumen', why: 'test', measured: '#e8e7e3'});
  assert.equal(statedOverrideExtras(tagged, '#6f7173', '#6f7173'), tagged, 'a tag keeps its own measured tint');
  // the stated colour reaches the game: the measured path no longer lifts it into the period brick range
  assert.notDeepEqual(slotTintBytes('brick', '#5f4b41', 'measured'), slotTintBytes('brick', '#5f4b41'));
});

// A repeated key in an object literal silently shadows the earlier entry (tsc does not flag it on a Record type,
// and apply-material-slot-tags --check only compares GLBs against the winner). Parse the source and refuse any.
function duplicateKeys(source: string): string[] {
  const sf = ts.createSourceFile('material-slot-tags.ts', source, ts.ScriptTarget.Latest, true);
  const out: string[] = [];
  const keyOf = (name: ts.PropertyName) => ts.isStringLiteral(name) || ts.isNumericLiteral(name) || ts.isIdentifier(name) ? name.text : name.getText(sf);
  const walk = (n: ts.Node): void => {
    if (ts.isObjectLiteralExpression(n)) {
      const seen = new Map<string, number>();
      for (const p of n.properties) {
        if (!p.name) continue;
        const k = keyOf(p.name), line = sf.getLineAndCharacterOfPosition(p.getStart(sf)).line + 1;
        if (seen.has(k)) out.push(`"${k}" at line ${line} shadows line ${seen.get(k)}`); else seen.set(k, line);
      }
    }
    ts.forEachChild(n, walk);
  };
  walk(sf);
  return out;
}

test('material-slot-tags.ts has no repeated key at any level (a later entry would shadow an earlier one)', () => {
  const source = fs.readFileSync(new URL('./material-slot-tags.ts', import.meta.url), 'utf8');
  assert.deepEqual(duplicateKeys(source), []);
});

test('the duplicate-key guard catches repeated ids and repeated material names, quoted or not', () => {
  const fixture = `export const T = {
  condomerie: {brick: {slot: 'brick', why: 'a'}},
  'hemp-gallery': {brick: {slot: 'brick', why: 'b'}, brick: {slot: 'stone', why: 'c'}},
  'condomerie': {sandstone: {slot: 'stucco', why: 'd'}},
  westerkerk: {brick: {slot: 'brick', why: 'e'}},
};`;
  assert.deepEqual(duplicateKeys(fixture), ['"condomerie" at line 4 shadows line 2', '"brick" at line 3 shadows line 3']);
  assert.deepEqual(duplicateKeys(`export const T = {a: {x: 1}, b: {x: 2}};`), []);
});
