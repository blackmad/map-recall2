import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BAY_ENTRIES, bayVariant } from '../bayLook.js';
import { bayDoorGeometry, bayDoorWindowGeometry, BAY_PX } from '../bayTextures.js';

test('the window beside a front door never lies over the door', () => {
  // 2026-12-22: the measured window widths went into this one window as the width of the whole pair, up to 343 of 520 px.
  const over: string[] = [];
  let cells = 0;
  for (const [i, entry] of BAY_ENTRIES.entries()) {
    const v = bayVariant(entry);
    if (v.kind !== 'groundDoor' || v.groundAssembly) continue; // a shop assembly sets door and glass in one frame
    cells++;
    const w = bayDoorWindowGeometry(v), d = bayDoorGeometry(v), left = w.axis * BAY_PX - w.width / 2, right = left + w.width;
    if ((left < d.x + d.width && right > d.x) || right > BAY_PX || left < 0) over.push(`${i} ${v.archetype}: window ${left.toFixed(0)}-${right.toFixed(0)}, door ${d.x.toFixed(0)}-${(d.x + d.width).toFixed(0)}`);
  }
  assert.ok(cells > 10, `${cells} door cells`);
  assert.deepEqual(over, []);
});
