import assert from 'node:assert/strict';
import { closeSync, openSync, readSync } from 'node:fs';
import test from 'node:test';
import { listTargets } from '../audit-glb-quality.ts';
import { MATERIAL_SLOT_TAGS } from './material-slot-tags.ts';
import { isBrickColour, UNREAD_BRICK_COLOURS } from './painted-not-brick.ts';

/** A GLB's materials, from its JSON chunk alone. */
function materials(file: string): Array<{ name: string; extras?: { materialSlot?: string; tint?: string } }> {
  const fd = openSync(file, 'r'), head = Buffer.alloc(20);
  try {
    readSync(fd, head, 0, 20, 0);
    const json = Buffer.alloc(head.readUInt32LE(12));
    readSync(fd, json, 0, json.length, 20);
    return JSON.parse(json.toString('utf8')).materials ?? [];
  } finally { closeSync(fd); }
}

test('brick is red to yellow-grey, never vivid', () => {
  for (const hex of ['#8f5a4a', '#a0968c', '#7a6354', '#9d6857']) assert.equal(isBrickColour(hex), true, hex);
  for (const hex of ['#d83834', '#1f6f4a', '#2f6fb0', '#e07a1f']) assert.equal(isBrickColour(hex), false, hex); // Uniqlo's red first
});

test('no custom model draws a painted thing in brick', () => {
  const odd: string[] = [];
  for (const t of listTargets()) for (const m of materials(t.file)) {
    const e = m.extras;
    if (e?.materialSlot !== 'brick' || !e.tint || isBrickColour(e.tint) || MATERIAL_SLOT_TAGS[t.id]?.[m.name]?.slot === 'brick') continue;
    odd.push(`${t.id}:${m.name}`);
  }
  assert.deepEqual(odd.filter(o => !UNREAD_BRICK_COLOURS.includes(o)), [], 'tag these in material-slot-tags.ts (brick) or painted-not-brick.ts (paint)');
  assert.deepEqual(UNREAD_BRICK_COLOURS.filter(o => !odd.includes(o)), [], 'fixed: take these off UNREAD_BRICK_COLOURS');
});
