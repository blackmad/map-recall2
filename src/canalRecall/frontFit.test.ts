// Lane storefront-20261217: the front-fit measures (frontFit.ts) and the fixes at the fit they drive.
import test from 'node:test';
import assert from 'node:assert/strict';
import { clipTrisAlong, frontCover, frontLineBack, frontLeaves, frontOverlaps, jogsInCuts, trimSetBackEnds, wallShown, type FitFrame, type FitFront, type P3 } from './frontFit.ts';
import { jogEdges, roomPieces } from './threeBuildingMesh.ts';

const E: FitFrame = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 };
/** A quad on the wall frame E: along a0..a1, out o, z0..z1, as two triangles (world x = along, y = -out). */
const quad = (a0: number, a1: number, o: number, z0: number, z1: number) => {
  const P = (a: number, z: number): P3 => [a, -o, z];
  return [{ p: [P(a0, z0), P(a1, z0), P(a1, z1)] }, { p: [P(a0, z0), P(a1, z1), P(a0, z1)] }];
};
const front = (tris: FitFront['tris'], extra: Partial<FitFront> = {}): FitFront => ({ e: E, s0: 0, s1: 4, z0: 0, z1: 3, tris, ...extra });

test('frontCover: a front covering its face leaves nothing open; a missing pier shows its width', () => {
  assert.equal(frontCover(front(quad(0, 4, 0.01, 0, 3))).openM2, 0);
  const gap = frontCover(front([...quad(0, 1.8, 0.01, 0, 3), ...quad(2.2, 4, 0.01, 0, 3)]));
  assert.ok(Math.abs(gap.widestM - 0.4) < 0.03, String(gap.widestM));
  assert.ok(gap.openM2 > 1 && gap.openM2 < 1.3);
  // A room behind the wall covers only where the wall is cut.
  const room = [...quad(0, 1, 0.01, 0, 3), ...quad(3, 4, 0.01, 0, 3), ...quad(1, 3, -2, 0, 3)];
  assert.ok(frontCover(front(room)).openM2 > 5);
  assert.equal(frontCover(front(room, { cuts: [{ a0: 1, a1: 3, z0: -1, z1: 3.5 }] })).openM2, 0);
  // An awning out on the pavement covers nothing.
  assert.ok(frontCover(front(quad(0, 4, 0.9, 0, 3))).openM2 > 10);
});

test('wallShown: the wall standing before the front (an uncut jog, an uncut door) is counted; the dark backing is not', () => {
  const f = front([...quad(0, 4, 0.01, 0, 3)]);
  assert.equal(wallShown(f, [...quad(0, 4, 0.01, 0, 3).map(t => ({ ...t, kind: 'front' as const })), ...quad(-1, 5, 0, -1, 5).map(t => ({ ...t, kind: 'wall' as const }))]).wallM2, 0);
  const pier = wallShown(f, [...quad(0, 4, 0.01, 0, 3).map(t => ({ ...t, kind: 'front' as const })), ...quad(1.9, 2.1, 0.05, 0, 3).map(t => ({ ...t, kind: 'wall' as const }))]);
  assert.ok(Math.abs(pier.widestM - 0.2) < 0.03);
  const dark = wallShown(f, [...quad(0, 1, 0.01, 0, 3).map(t => ({ ...t, kind: 'front' as const })), ...quad(1, 4, 0, 0, 3).map(t => ({ ...t, kind: 'dark' as const }))]);
  assert.equal(dark.wallM2, 0);
});

test('frontLeaves: a body past the footprint along the wall, and a room outside it, are measured', () => {
  const ring: Array<Array<[number, number]>> = [[[0, 0], [4, 0], [4, 10], [0, 10]]];
  assert.equal(frontLeaves(front(quad(0, 4, 0.1, 0, 3)), ring).bodyM, 0);
  assert.ok(Math.abs(frontLeaves(front(quad(0, 4.5, 0.1, 0, 3)), ring).bodyM - 0.5) < 1e-6);
  assert.ok(Math.abs(frontLeaves(front(quad(0, 4.3, -2, 0, 3)), ring).roomM - 0.3) < 1e-6);
  // What overhangs the pavement (an awning) is not the body.
  assert.equal(frontLeaves(front(quad(-1, 5, 1.0, 0, 3)), ring).bodyM, 0);
});

test('frontOverlaps: two fronts on one wall line sharing a stretch; parallel walls apart do not', () => {
  const a = front([], { s0: 0, s1: 5 }), b = front([], { s0: 4.5, s1: 8 }), c = front([], { s0: 5.01, s1: 8 });
  assert.equal(frontOverlaps([{ key: 'a', f: a }, { key: 'b', f: b }]).length, 1);
  assert.equal(frontOverlaps([{ key: 'a', f: a }, { key: 'c', f: c }]).length, 0);
  const across = front([], { s0: 0, s1: 5, e: { ...E, y0: -12 } });
  assert.equal(frontOverlaps([{ key: 'a', f: a }, { key: 'x', f: across }]).length, 0);
});

test('jogsInCuts: a step of the run inside a cut bay is a pier through the glass', () => {
  const parts = [{ t0: 0, t1: 7.45, backM: 0 }, { t0: 7.4, t1: 11.3, backM: 0.27 }];
  assert.deepEqual(jogsInCuts(parts, [{ a0: 2.6, a1: 10.4, z0: 0.5, z1: 2.4 }]), [7.4]);
  assert.deepEqual(jogsInCuts(parts, [{ a0: 2.6, a1: 7.3, z0: 0.5, z1: 2.4 }]), []);
});

test('trimSetBackEnds: an end piece set back behind the front line leaves the front; a recessed middle stays', () => {
  const parts = [{ t0: 0, t1: 2, backM: 0.6 }, { t0: 2, t1: 8, backM: 0 }, { t0: 8, t1: 9, backM: 0.5 }];
  assert.deepEqual(trimSetBackEnds(parts, 0, 9), [2, 8]);
  assert.equal(trimSetBackEnds([{ t0: 0, t1: 3, backM: 0 }, { t0: 3, t1: 4, backM: 0.6 }, { t0: 4, t1: 9, backM: 0 }], 0, 9), null);
  assert.equal(trimSetBackEnds([{ t0: 0, t1: 9, backM: 0 }], 0.3, 8.7), null);
});

test('frontLineBack: a front wholly on set-back pieces stands on the nearest of them (Tailor Dam 0.23 m, Club 204 Overtoom 0.32 m)', () => {
  // Club 204 (0363100012153778): its 9 m front lies on the piece 0.32 m behind the run's outer line.
  const club = [{ t0: 0, t1: 8.49, backM: 0 }, { t0: 8.51, t1: 19.83, backM: 0.32 }];
  assert.equal(frontLineBack(club, 8.51, 17.51), 0.32);
  // Tailor (0363100012165293): 20.19..24.01 over a 0.23 m piece and the edge of a 0.11 m one; the nearer one wins.
  const tailor = [{ t0: 19.25, t1: 20.15, backM: 0.18 }, { t0: 20.19, t1: 24.01, backM: 0.234 }, { t0: 23.96, t1: 24.52, backM: 0.112 }, { t0: 24.48, t1: 44.6, backM: 0 }];
  assert.equal(frontLineBack(tailor, 20.19, 24.01), 0.112);
  // A front touching the outer piece, or within the seam tolerance, stays on the run's line.
  assert.equal(frontLineBack(club, 6, 12), 0);
  assert.equal(frontLineBack([{ t0: 0, t1: 5, backM: 0.015 }], 0, 5), 0);
  // A sliver under 2 cm does not count.
  assert.equal(frontLineBack(club, 8.5, 17.51), 0.32);
});

test('clipTrisAlong: a front is cut at its run ends, its uv kept in step', () => {
  const tris = [{ p: [[-0.5, 0, 0], [1, 0, 0], [1, 0, 1]] as Array<[number, number, number]>, uv: [[0, 0], [1, 0], [1, 1]] as [number, number][] }];
  const out = clipTrisAlong(tris, E, 0, 10);
  assert.ok(out.length >= 1);
  for (const t of out) for (const q of t.p) assert.ok(q[0] >= -1e-9);
  const corner = out.flatMap(t => t.p.map((q, i) => [q, t.uv![i]] as const)).find(([q]) => Math.abs(q[0]) < 1e-9 && Math.abs(q[2]) < 1e-9);
  assert.ok(corner && Math.abs(corner[1][0] - 1 / 3) < 1e-9, 'uv interpolated at the cut');
  assert.equal(clipTrisAlong(tris, E, 2, 10).length, 0);
  assert.equal(clipTrisAlong(tris, E, -1, 10)[0], tris[0], 'inside: the same triangle');
});

test('jogEdges and roomPieces: a stepped bay is cut over each piece in full and over the jog between', () => {
  const e = (x0: number, y0: number, x1: number, y1: number) => ({ x0, y0, x1, y1 });
  const a = e(0, 0, 7.45, 0), j = e(7.45, 0, 7.4, -0.27), b = e(7.4, -0.27, 11.3, -0.27), ring = [a, j, b, e(11.3, -0.27, 11.3, 10), e(11.3, 10, 0, 10), e(0, 10, 0, 0)];
  assert.deepEqual(jogEdges(ring, a, b), [j]);
  assert.deepEqual(jogEdges(ring, b, a), []);
  const parts = [{ t0: 0, t1: 7.45, backM: 0 }, { t0: 7.4, t1: 11.3, backM: 0.27 }];
  const g = globalThis as { __canalRecallFrontFit?: boolean };
  g.__canalRecallFrontFit = true;
  assert.deepEqual(roomPieces(parts, 2.6, 10.4)!.map(([, s, z]) => [s, z]), [[2.6, 7.45], [7.4, 10.4]]);
  g.__canalRecallFrontFit = false;
  assert.deepEqual(roomPieces(parts, 2.6, 10.4)!.map(([, s, z]) => [s, z]), [[2.6, 7.45], [7.45, 10.4]]);
  // A door over two pieces 11 cm apart (0363100012158391: 7.23 | 7.34): held by both with the fit, none before (no cut).
  const gap = [{ t0: 0, t1: 7.23, backM: 0.01 }, { t0: 7.34, t1: 8.35, backM: 0 }];
  assert.equal(roomPieces(gap, 7.13, 8.13), null);
  g.__canalRecallFrontFit = true;
  assert.deepEqual(roomPieces(gap, 7.13, 8.13)!.map(([, s, z]) => [s, z]), [[7.13, 7.23], [7.34, 8.13]]);
  // A wider gap is not a jog: no pieces.
  assert.equal(roomPieces([{ t0: 0, t1: 7, backM: 0 }, { t0: 7.5, t1: 9, backM: 0 }], 6, 8), null);
  delete g.__canalRecallFrontFit;
});

test('frontTone: unmeasured fronts draw the panorama-measured mix of pui paints, stable per pand; off draws the old timber', async () => {
  const { frontToneClass, measuredDefaultFrame, MEASURED_FRAME, lightnessL, DEFAULT_FRAME_HEX } = await import('./frontTone.ts');
  const n = 4000, got = { pale: 0, colour: 0, dark: 0 };
  for (let i = 0; i < n; i++) got[frontToneClass(measuredDefaultFrame(`NL.IMBAG.Pand.${0x363100012000000 + i * 7919}`))]++;
  assert.ok(Math.abs(got.pale / n - MEASURED_FRAME.pale.share) < 0.03, JSON.stringify(got));
  assert.ok(Math.abs(got.dark / n - (1 - MEASURED_FRAME.pale.share - MEASURED_FRAME.colour.share)) < 0.03);
  assert.equal(measuredDefaultFrame('NL.IMBAG.Pand.0363100012251815'), measuredDefaultFrame('NL.IMBAG.Pand.0363100012251815'));
  // The dark mix is the measured dark paint floor (retailPuiPaint.ts DARK_PAINT_L), lighter than the old default.
  assert.ok(lightnessL(MEASURED_FRAME.dark.hex) > lightnessL(DEFAULT_FRAME_HEX) + 0.05);
});

test('paneGlass: a room bay in the walls tier shows glass (no flat goods or parallax picture) and keeps a dark back', async () => {
  const { retailFrontTris } = await import('./retailFront.ts');
  const g = globalThis as { __canalRecallShop3dInteriors?: boolean; __canalRecallPaneGlass?: boolean };
  g.__canalRecallShop3dInteriors = true;
  const e = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 };
  const walls = (on: boolean) => { g.__canalRecallPaneGlass = on; return retailFrontTris({ template: 'fastFood', seed: 'NL.IMBAG.Pand.0363100012153173', word: 'PIZZA', rooms: [0, 1], roomTier: 'walls', goods: 40, shopRoom: 60 } as never, e, 0.3, 6.3, 0, 3.6); };
  const on = walls(true), off = walls(false);
  assert.ok(off.some(t => t.tag === 'pane' && t.layer !== undefined), 'before: a flat picture on the pane');
  assert.ok(!on.some(t => t.tag === 'pane' && t.layer !== undefined), 'after: glass only');
  // The back behind the room space: the room backstop in the shop's own room colours (roomBackstop, see-through bays
  // 8caeed2e), or with `?roomBackstop=0` the old dark panel.
  assert.ok(on.some(t => !t.tag && t.p.every(q => q[1] > 2)), 'a back behind the room space');
  (g as { __canalRecallRoomBackstop?: boolean }).__canalRecallRoomBackstop = false;
  assert.ok(walls(true).some(t => !t.tag && t.hex === '#1c1a18' && t.p.every(q => q[1] > 2)), 'the dark back behind the room space (backstop off)');
  delete (g as { __canalRecallRoomBackstop?: boolean }).__canalRecallRoomBackstop;
  delete g.__canalRecallShop3dInteriors; delete g.__canalRecallPaneGlass;
});
