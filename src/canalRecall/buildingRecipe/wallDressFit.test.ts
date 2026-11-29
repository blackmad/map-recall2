// Iron and shutters fit their wall (wallDressFit.ts). Named regression: feedback 1122f31d (build eb7e2b0), the Nieuwe
// Herengracht row by the Plantage; pand 0363100012181525, whose dice shutters stood over its ground windows' glass, and
// the row's frontages traced as several facets, each of which carried wall-anchor crosses at both ends.
import test from 'node:test';
import assert from 'node:assert/strict';
import {ExtraSink, EXTRA_BUDGET, wallExtras, type ExtraContext} from '../facadeExtras.ts';
import {doorSpan, windowSpans} from '../facadeOrnaments.ts';
import {anchorXs, dressFitEnabled} from '../wallDressFit.ts';

const PAND = 'NL.IMBAG.Pand.0363100012181525';
const wall = (over: Partial<ExtraContext> = {}): ExtraContext => ({
  id: PAND, style: 'canal', wallKey: 'w0', f: {x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 8.4}, base: 0, top: 14,
  layout: {bays: 3, bayWidthM: 2.8, groundM: 3.4, storeys: 3, storeyM: 3.0, doorBays: [1]}, wallHex: '#8a3b2c', accentHex: '#ffffff', groundLevel: true, streetSide: true, ...over,
});
const g = globalThis as {__canalRecallDressFit?: boolean};
const IRON = '#26282b';
function draw(c: ExtraContext, id: string) {
  const s = new ExtraSink(EXTRA_BUDGET.building);
  wallExtras({...c, registerForce: [id], onlyExtras: [id]}, s);
  return s.tris;
}
/** x-extent of each triangle (wall frame: p[0] along the wall, p[1] out, p[2] up). */
const xs = (t: {p: number[][]}) => t.p.map(p => p[0]);
const zs = (t: {p: number[][]}) => t.p.map(p => p[2]);

test('flag: on by default, ?dressFit=0 / DRESS_FIT=0 turn it off', () => {
  assert.equal(dressFitEnabled(null, null), true);
  assert.equal(dressFitEnabled('?world=live&dressFit=0', null), false);
  assert.equal(dressFitEnabled(null, '0'), false);
  assert.equal(dressFitEnabled('?dressFit=1', '0'), true);
});

test('0363100012181525: shutters hang beside the ground windows, never over their glass or the door', () => {
  const c = wall();
  try {
    g.__canalRecallDressFit = true;
    const tris = draw(c, 'shutters-3d');
    assert.ok(tris.length > 0, 'shutters drew');
    const glass = [...windowSpans(c, -1), doorSpan(c)!];
    for (const t of tris) {
      const a = Math.min(...xs(t)), b = Math.max(...xs(t));
      for (const w of glass) assert.ok(b <= w.x - w.hw + 1e-6 || a >= w.x + w.hw - 1e-6, `a shutter (${a.toFixed(2)}-${b.toFixed(2)} m) crosses an opening at ${w.x.toFixed(2)} +- ${w.hw.toFixed(2)}`);
      assert.ok(a >= -1e-6 && b <= c.f.len + 1e-6, 'within the wall');
    }
    g.__canalRecallDressFit = false;
    const off = draw(c, 'shutters-3d');
    const overGlass = off.some(t => { const a = Math.min(...xs(t)), b = Math.max(...xs(t)); return windowSpans(c, -1).some(w => b > w.x - w.hw + 0.01 && a < w.x + w.hw - 0.01 && Math.min(...zs(t)) < w.z1); });
    assert.ok(overGlass, 'off: as before, the leaves cross the ground windows');
  } finally { delete g.__canalRecallDressFit; }
});

test('wall anchors stand at the wall run\'s ends, not at a mid-run facet\'s', () => {
  assert.deepEqual(anchorXs(wall()), [0.5, 7.9]);
  assert.deepEqual(anchorXs(wall({runStart: false, runEnd: false})), []);
  assert.deepEqual(anchorXs(wall({runStart: true, runEnd: false})), [0.5]);
  const mid = wall({runStart: false, runEnd: false});
  try {
    g.__canalRecallDressFit = true;
    assert.equal(draw(mid, 'wall-anchors').filter(t => t.hex === IRON).length, 0, 'a mid-run facet draws no crosses');
    g.__canalRecallDressFit = false;
    assert.ok(draw(mid, 'wall-anchors').filter(t => t.hex === IRON).length > 0, 'off: crosses at both ends of every facet');
  } finally { delete g.__canalRecallDressFit; }
});

// Feedback 4b4080d5 "why is there a shutter in the door?" (Nieuwe Herengracht by the Plantage, build eb7e2b0; the door of
// pand 0363100012181526, the house the note's anchor picks). Shutters kept clear of the first door bay only; a front with a
// repeated or traced second door had a leaf of the neighbouring window's shutter drawn inside that door.
test('4b4080d5: no shutter leaf in any door, for walls with one, two or three doors', () => {
  const crossing = (c: ExtraContext) => {
    const tris = draw(c, 'shutters-3d'), doors = c.layout.doorBays.map(b => doorSpan({...c, layout: {...c.layout, doorBays: [b]}})!);
    return tris.filter(t => { const a = Math.min(...xs(t)), b = Math.max(...xs(t)); return doors.some(d => b > d.x - d.hw + 1e-6 && a < d.x + d.hw - 1e-6 && Math.min(...zs(t)) < d.z1); }).length;
  };
  try {
    g.__canalRecallDressFit = true;
    // Before the fix this wall drew a leaf inside its second door (86 of the sweep's walls did).
    const two = wall({f: {x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 16.8}, layout: {bays: 6, bayWidthM: 2.8, groundM: 3.4, storeys: 3, storeyM: 3.0, doorBays: [0, 2]}});
    assert.ok(draw(two, 'shutters-3d').length > 0, 'shutters still drew beside the free windows');
    assert.equal(crossing(two), 0);
    // A sweep of fronts: bay counts, widths, door sets and mirrored doors.
    let drawn = 0;
    for (const bays of [2, 3, 4, 5, 6]) for (const bw of [2.0, 2.4, 2.8, 3.4]) for (const mirror of [false, true]) {
      const sets = [[0], [bays - 1], [0, bays - 1], ...(bays >= 3 ? [[1], [0, 2]] : []), ...(bays >= 5 ? [[1, 3], [0, 2, 4]] : [])];
      for (const doorBays of sets) {
        const c = wall({wallKey: `sweep-${bays}-${bw}-${doorBays.join('')}-${mirror}`, f: {x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: bays * bw},
          layout: {bays, bayWidthM: bw, groundM: 3.4, storeys: 2, storeyM: 3.0, doorBays, ...(mirror ? {doorMirror: true as const} : {})}});
        assert.equal(crossing(c), 0, `${c.wallKey}: a shutter crosses a door`);
        drawn += draw(c, 'shutters-3d').length;
      }
    }
    assert.ok(drawn > 0, 'the sweep drew shutters');
  } finally { delete g.__canalRecallDressFit; }
});
