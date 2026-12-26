// Windows that read as windows (David, 2026-12-23: "there's still something weird about the look of windows everywhere").
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rowSashPieces } from '../facadeOrnaments.js';
import { clearWindowsOn, frameColour, frameWidth, rowClearGlass, softGlassOn } from './clearWindows.js';
import { lookAtlasStamp } from './lookAtlas.js';

test('the switch: the address wins, and a stated frame is never changed', () => {
  assert.equal(clearWindowsOn('?clearWindows=1'), true);
  assert.equal(clearWindowsOn('?clearWindows=0'), false);
  assert.equal(frameWidth({ trimDensity: 'restrained' }, true), 9);
  assert.equal(frameWidth({ trimDensity: 'restrained' }, false), 5);
  assert.equal(frameWidth({ frameCm: 6 }, true), 6);
  assert.equal(frameColour({ frameHex: '#123456' }, true), '#123456');
});

test('its painted cells are stored apart from the old ones', () => {
  const url = 'https://example.org/three-buildings.bundle.js?v=0123456789ab';
  const on = lookAtlasStamp(url, '?clearWindows=1'), off = lookAtlasStamp(url, '?clearWindows=0');
  assert.ok(on && off && on !== off);
});

test('the glass of a row window fills the opening once: no gap, no overlap, whatever hangs behind it', () => {
  let cloth = 0;
  for (let i = 0; i < 100; i++) for (const t2 of [0, 0.3, 0.6, 0.99]) {
    const ps = rowClearGlass(1, 2.2, 4, 5.3, 5.8, i / 100, t2);
    const area = ps.reduce((s, p) => s + (p.x1 - p.x0) * (p.z1 - p.z0), 0);
    assert.ok(Math.abs(area - 1.2 * 1.8) < 1e-9, `${i} ${t2}`);
    for (const p of ps) assert.ok(p.x1 > p.x0 && p.z1 > p.z0);
    if (ps.length > 2 || ps[0].hex === '#d3cfc5') cloth++;
    // Never a white board: some dark glass always shows.
    assert.ok(ps.some(p => parseInt(p.hex.slice(1, 3), 16) < 0x60));
  }
  assert.ok(cloth > 150 && cloth < 260, `${cloth}`);
});

test('stated joinery keeps its frame and bars; only the glass behind changes', () => {
  const g = { kind: 'sash', frameM: 0.09, barM: 0.04 }, bars = (ps: ReturnType<typeof rowSashPieces>) => ps.filter(p => p.out > 0.02);
  assert.deepEqual(bars(rowSashPieces(g, 0, 1.2, 0, 2, [0.1, 0.5])), bars(rowSashPieces(g, 0, 1.2, 0, 2)));
});

test('the lighter glass is on by default, off by its own flag and with the clear windows', () => {
  assert.equal(softGlassOn('?x=1'), true);
  assert.equal(softGlassOn('?softGlass=0'), false);
  assert.equal(softGlassOn('?clearWindows=0'), false);
});
