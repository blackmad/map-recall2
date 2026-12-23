// Iron and shutters fit their wall (wallDressFit.ts). Named regression: feedback 1122f31d (build eb7e2b0), the Nieuwe
// Herengracht row by the Plantage; pand 0363100012181525, whose dice shutters stood over its ground windows' glass, and
// the row's frontages traced as several facets, each of which carried wall-anchor crosses at both ends.
import test from 'node:test';
import assert from 'node:assert/strict';
import {ExtraSink, EXTRA_BUDGET, wallExtras, type ExtraContext} from '../facadeExtras.ts';
import {doorSpan, windowSpans} from '../facadeOrnaments.ts';
import {bayLookOpenings} from '../facadeOpenings.ts';
import {SHUTTERED_OCCUPANCY} from '../look/eraWindows.ts';
import {anchorXs, DOOR_CLEAR_M, dressFitEnabled, shutterDoorClearEnabled} from '../wallDressFit.ts';

const PAND = 'NL.IMBAG.Pand.0363100012181525';
const wall = (over: Partial<ExtraContext> = {}): ExtraContext => ({
  id: PAND, style: 'canal', wallKey: 'w0', f: {x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 8.4}, base: 0, top: 14,
  layout: {bays: 3, bayWidthM: 2.8, groundM: 3.4, storeys: 3, storeyM: 3.0, doorBays: [1]}, wallHex: '#8a3b2c', accentHex: '#ffffff', groundLevel: true, streetSide: true, ...over,
});
/** A house that draws the shuttered design: since the windows of old houses took their measured width (look/eraWindows.ts),
 *  the other designs' piers have no room for open leaves of half a window. */
const SHUTTERED = Array.from({length: 256}, (_, i) => `NL.IMBAG.Pand.03631000121${String(i).padStart(5, '0')}`)
  .find(id => Math.abs(bayLookOpenings(id, 'canal').upper.width - SHUTTERED_OCCUPANCY / 2) < 1e-9)!;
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
    // The reported house's piers are too narrow for open leaves: stated shutters hang there folded in two.
    for (const at of [c, wall({id: SHUTTERED})]) {
      const tris = draw(at, 'shutters-3d');
      assert.ok(tris.length > 0, 'shutters drew');
      const glass = [...windowSpans(at, -1), doorSpan(at)!];
      for (const t of tris) {
        const a = Math.min(...xs(t)), b = Math.max(...xs(t));
        for (const w of glass) assert.ok(b <= w.x - w.hw + 1e-6 || a >= w.x + w.hw - 1e-6, `a shutter (${a.toFixed(2)}-${b.toFixed(2)} m) crosses an opening at ${w.x.toFixed(2)} +- ${w.hw.toFixed(2)}`);
        assert.ok(a >= -1e-6 && b <= at.f.len + 1e-6, 'within the wall');
      }
    }
    // Shutters nobody stated are left off that pier, never folded onto it.
    for (let i = 0; i < 64; i++) {
      const s = new ExtraSink(EXTRA_BUDGET.building);
      wallExtras({...wall({wallKey: `dice-${i}`}), onlyExtras: ['shutters-3d']}, s);
      assert.equal(s.tris.length, 0, 'no dice shutters on the reported house');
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
    const two = wall({id: SHUTTERED, f: {x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 16.8}, layout: {bays: 6, bayWidthM: 2.8, groundM: 3.4, storeys: 3, storeyM: 3.0, doorBays: [0, 2]}});
    assert.ok(draw(two, 'shutters-3d').length > 0, 'shutters still drew beside the free windows');
    assert.equal(crossing(two), 0);
    // A sweep of fronts: bay counts, widths, door sets and mirrored doors.
    let drawn = 0;
    for (const bays of [2, 3, 4, 5, 6]) for (const bw of [2.0, 2.4, 2.8, 3.4]) for (const mirror of [false, true]) {
      const sets = [[0], [bays - 1], [0, bays - 1], ...(bays >= 3 ? [[1], [0, 2]] : []), ...(bays >= 5 ? [[1, 3], [0, 2, 4]] : [])];
      for (const doorBays of sets) {
        const c = wall({id: SHUTTERED, wallKey: `sweep-${bays}-${bw}-${doorBays.join('')}-${mirror}`, f: {x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: bays * bw},
          layout: {bays, bayWidthM: bw, groundM: 3.4, storeys: 2, storeyM: 3.0, doorBays, ...(mirror ? {doorMirror: true as const} : {})}});
        assert.equal(crossing(c), 0, `${c.wallKey}: a shutter crosses a door`);
        drawn += draw(c, 'shutters-3d').length;
      }
    }
    assert.ok(drawn > 0, 'the sweep drew shutters');
  } finally { delete g.__canalRecallDressFit; }
});

// Feedback triage 2026-12-12b cluster F (lane facade-fits-20261212): notes a32f9c65 (Amstelstraat, "door too close to
// shutters": a green leaf against the door's surround) and edbf13d9 (Rokin, "shutters overlapping door": a dark leaf
// touching every door frame). free() kept a leaf off the door leaf only; the door's surround (painted frame 14 cm,
// 'door-surround' jambs 0.2 m, 'portiek' piers 0.27 m) is wider. With shutterDoorClear on (default) a leaf keeps
// DOOR_CLEAR_M from every door; a window whose pair cannot is left bare. Off draws as before, byte for byte.
test('a32f9c65 / edbf13d9: shutter leaves keep the door surround\'s clearance; off draws as before', () => {
  const gc = globalThis as {__canalRecallShutterDoorClear?: boolean};
  const near = (c: ExtraContext) => {
    const tris = draw(c, 'shutters-3d'), doors = c.layout.doorBays.map(b => doorSpan({...c, layout: {...c.layout, doorBays: [b]}})!);
    return tris.filter(t => { const a = Math.min(...xs(t)), b = Math.max(...xs(t)); return doors.some(d => b > d.x - d.hw - DOOR_CLEAR_M + 1e-6 && a < d.x + d.hw + DOOR_CLEAR_M - 1e-6); }).length;
  };
  const key = (c: ExtraContext) => JSON.stringify(draw(c, 'shutters-3d').map(t => [t.p, t.hex]));
  assert.equal(shutterDoorClearEnabled(null, null), true);
  assert.equal(shutterDoorClearEnabled('?shutterDoorClear=0', null), false);
  assert.equal(shutterDoorClearEnabled(null, '0'), false);
  assert.ok(DOOR_CLEAR_M >= 0.27 + 0.05, 'the widest dice surround (portiek, 0.27 m) and a margin');
  // The photo look's canal cells (bayTextures.ts, as pand 0363100012571495 on Amstelstraat draws them): the door at 0.23 of
  // the bay, 0.19 wide; the window beside it at 0.66, 0.33 wide. On a wide bay the window's left leaf comes to the door.
  const openings = {upper: {axes: [0.25, 0.75], width: 0.275, sill: 0.187, head: 0.807, arch: false}, ground: {axes: [0.25, 0.75], width: 0.275, sill: 0.313, head: 0.834, arch: false},
    doorWindow: {axes: [0.66], width: 0.327, sill: 0.253, head: 0.741}, door: {axis: 0.234, width: 0.188, bottom: 0.071, top: 0.7, fanlight: false}};
  let offNear = 0, onNear = 0, onDrawn = 0, offDrawn = 0, walls = 0;
  try {
    g.__canalRecallDressFit = true;
    for (const bays of [1, 2, 3, 4, 6]) for (const bw of [2.0, 2.4, 2.8, 3.4, 4.4, 5.6, 6.2, 7.7]) for (const mirror of [false, true]) for (const photo of [false, true]) {
      const sets = [[0], [bays - 1], ...(bays >= 3 ? [[1], [0, 2]] : [])];
      for (const doorBays of sets) {
        const c = wall({wallKey: `clear-${bays}-${bw}-${doorBays.join('')}-${mirror}-${photo}`, f: {x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: bays * bw},
          layout: {bays, bayWidthM: bw, groundM: 3.4, storeys: 2, storeyM: 3.0, doorBays, ...(mirror ? {doorMirror: true as const} : {})}, ...(photo ? {openings} : {})});
        walls++;
        gc.__canalRecallShutterDoorClear = false; offNear += near(c); offDrawn += draw(c, 'shutters-3d').length;
        const off = key(c);
        gc.__canalRecallShutterDoorClear = true; onNear += near(c); onDrawn += draw(c, 'shutters-3d').length;
        // A wall with no leaf near a door draws exactly as before.
        gc.__canalRecallShutterDoorClear = false;
        if (near(c) === 0) { gc.__canalRecallShutterDoorClear = true; assert.equal(key(c), off, `${c.wallKey}: unchanged where no leaf was near a door`); }
      }
    }
  } finally { delete g.__canalRecallDressFit; delete gc.__canalRecallShutterDoorClear; }
  assert.ok(offNear > 0, `off: leaves stood within ${DOOR_CLEAR_M} m of a door (the notes' fault), ${offNear} triangles on ${walls} walls`);
  assert.equal(onNear, 0, 'on: no leaf within the clearance');
  assert.ok(onDrawn > 0 && onDrawn < offDrawn, `on: shutters still draw where they fit (${onDrawn} of ${offDrawn} triangles)`);
});

// Note edbf13d9 (Rokin, pand 0363100012165110 in the frame: dark shutters touching every door frame) is the painted cell,
// not the dice 3D part: a canal door cell paints the window beside the door after the door, its left leaf (0.4 of the
// window's width, from 0.46 to 0.06 of it to the left) over the door's 14 px surround.
test('edbf13d9: the painted door-cell window\'s leaves come against the door; the rule leaves them out', async () => {
  const { bayDoorGeometry, bayDoorWindowGeometry, BAY_PX } = await import('../bayTextures.ts');
  const { paintedShuttersClear, DOOR_CLEAR_PX } = await import('../shutterDoorClear.ts');
  for (const v of [{ archetype: 'canal', kind: 'groundDoor', windows: 2, shape: 'rect', shutters: true, paintedFrames: false }, { archetype: 'canal', kind: 'groundDoor', windows: 2, shape: 'rect', shutters: true, paintedFrames: false, trimDensity: 'restrained', head: 'stone-flat' }] as const) {
    const d = bayDoorGeometry(v as never), g = bayDoorWindowGeometry(v as never, 'photo');
    const x = BAY_PX * g.axis - g.width / 2, leftLeafStart = x - g.width * 0.46;
    assert.ok(leftLeafStart < d.x + d.width + 14 + 1e-6, `the left leaf (${leftLeafStart.toFixed(0)} px) starts on the door's painted surround (${(d.x + d.width + 14).toFixed(0)} px)`);
    assert.equal(paintedShuttersClear(x, g.width, [d.x, d.x + d.width]), false, 'so the pair is left out');
  }
  assert.equal(paintedShuttersClear(300, 100, [0, 100]), true, 'a window well clear of the door keeps its leaves');
  assert.equal(DOOR_CLEAR_PX, 35);
});
