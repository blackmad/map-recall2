// node --import tsx --test src/canalRecall/look/homeRooms.test.ts
import { test } from 'node:test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { GLASS_VIEW_COHERENT_GLSL, glassViewGlsl } from './glassReflect.ts';
import { HOME_ART, homeArtOn, homeArtUniforms } from './homeArt.ts';
import { HOME_KIND_SHARE, HOME_ROOM_GLSL, HOME_SILL, HOME_TASTE, homeRoomsOn, markGrand, marksGrand, marksNoHome, markNoHome } from './homeRooms.ts';
import { GRAND_TASTE } from './homeGrand.ts';
import { GRAND_FURNITURE, HOME_FURNITURE, HOME_PIECES, PIECES } from './homeFurniture.ts';
import { grandAreaAt, isGrandHome } from './grandHomes.ts';
import { canvasWindows } from './windowTable.ts';
import { BAY_ENTRIES, bayVariant } from '../bayLook.ts';

test('on by default, off with ?homeRooms=0', () => {
  assert.equal(homeRoomsOn(''), true);
  assert.equal(homeRoomsOn('?cam=fps'), true);
  assert.equal(homeRoomsOn('?homeRooms=1'), true);
  assert.equal(homeRoomsOn('?homeRooms=0'), false);
  const g = globalThis as { matchMedia?: unknown }, was = g.matchMedia;
  try {
    g.matchMedia = () => ({ matches: true });
    assert.equal(homeRoomsOn(''), false, 'phones draw the glass without a room');
    assert.equal(homeRoomsOn('?homeRooms=1'), true);
  } finally { if (was === undefined) delete g.matchMedia; else g.matchMedia = was; }
});

test('off, the glass has no trace of the rooms; on, only lines are added', () => {
  const off = glassViewGlsl(true, false), on = glassViewGlsl(true, true);
  assert.equal(on, GLASS_VIEW_COHERENT_GLSL);
  assert.doesNotMatch(off, /home/i);
  assert.match(on, /cityHomeRoom\(cityHomeX/);
  const rest = on.split('\n'); let at = 0;
  for (const line of off.split('\n')) { const k = rest.findIndex((l, i) => i >= at && l.startsWith(line)); assert.ok(k >= 0, line); at = k + 1; }
  // The per-window glass (`?glassCoherent=0`) knows no pane widths: it never opens a room.
  assert.equal(glassViewGlsl(false, true), glassViewGlsl(false, false));
});

test('the rooms take no screen derivative inside the glass branch: the pictures are sampled with their own gradients', () => {
  assert.doesNotMatch(HOME_ROOM_GLSL, /texture\(|dFd[xy]|fwidth/);
  assert.equal(HOME_ROOM_GLSL.match(/textureGrad\(/g)?.length, 1);
});

test('the window beside a front door is drawn as a window only with the rooms on, and stays on its cell', () => {
  const doors = BAY_ENTRIES.filter(e => !e.originalMasonry).map(e => bayVariant(e)).filter(v => v.kind === 'groundDoor' && v.family !== 'ribbon' && v.family !== 'curtain');
  assert.ok(doors.length > 0);
  for (const v of doors) {
    assert.equal(canvasWindows(v, 'photo', false).windows.length, 0);
    const on = canvasWindows(v, 'photo', true);
    // A one-axis tall-entry cell is all door.
    assert.ok(on.windows.length > 0 || (v.groundAssembly && v.windows === 1), JSON.stringify(v));
    for (const q of on.windows) assert.ok(q.x >= 0 && q.x + q.w <= 520 && q.y >= 0 && q.y + q.h <= on.cellH, JSON.stringify(q));
  }
});

test('an office wall carries the mark, within 3 / 255 of its colour; the common white and black frames do not', () => {
  for (const c of [[255, 255, 255], [0, 0, 0], [232, 224, 205], [28, 26, 24]] as [number, number, number][]) {
    const m = markNoHome(c);
    assert.ok(marksNoHome(m)); assert.ok(m.every((v, i) => v >= 0 && v <= 255 && Math.abs(v - c[i]) <= 3), JSON.stringify(m));
    assert.equal(marksNoHome(c), false);
  }
});

test('every kind of room has a share, and the shares are the whole city', () => {
  assert.equal(HOME_KIND_SHARE.length, HOME_TASTE.kind.length);
  assert.equal(HOME_KIND_SHARE.reduce((a, b) => a + b, 0), 100);
});

test('the sheet of pictures holds what the shader picks from, is on disk, and stays off with ?homeArt=0', () => {
  assert.equal(HOME_ART.landscapes + HOME_ART.portraits, HOME_ART.cols * HOME_ART.rows);
  assert.ok(fs.statSync(new URL(`../../../public/canal-drive/${HOME_ART.file}`, import.meta.url)).size < 250_000);
  assert.equal(homeArtOn(''), true); assert.equal(homeArtOn('?homeArt=0'), false);
  // No page, no fetch: the rooms draw their own shapes until the sheet is there.
  assert.equal(homeArtUniforms({}, true).homeArtReady.value, 0);
});

test('a grand home carries its own mark, never the one of an office', () => {
  for (const c of [[0, 0, 0], [255, 255, 255], [120, 87, 33]] as [number, number, number][]) {
    const m = markGrand(c);
    assert.ok(marksGrand(m)); assert.ok(!marksNoHome(m)); assert.ok(!marksGrand(markNoHome(c)));
    assert.ok(m.every((v, i) => v >= 0 && v <= 255 && Math.abs(v - c[i]) <= 3));
  }
});

test('grand rooms are named like the ordinary ones, so one hash picks either', () => {
  for (const k of Object.keys(HOME_TASTE) as (keyof typeof HOME_TASTE)[]) assert.equal(GRAND_TASTE[k].length, HOME_TASTE[k].length, k);
});

test('grand homes stand in the costly neighbourhoods only, and not every home there is one', () => {
  const share = (lng: number, lat: number) => Array.from({ length: 2000 }, (_, i) => isGrandHome(`03631000${12100000 + i}`, lng, lat)).filter(Boolean).length / 2000;
  assert.equal(grandAreaAt(4.8745, 52.3535)?.share, 0.9, 'Cornelis Schuytstraat');
  assert.ok(Math.abs(share(4.8745, 52.3535) - 0.9) < 0.03);
  const herengracht = grandAreaAt(4.8885, 52.3664); assert.ok(herengracht && herengracht.share > 0.4 && herengracht.share < 0.95, JSON.stringify(herengracht?.name));
  assert.equal(share(4.8050, 52.3790), 0, 'Geuzenveld'); assert.equal(share(4.9800, 52.3160), 0, 'Zuidoost');
});

test('every named corner thing and sill thing has its own branch in the shader', () => {
  const body = (name: string) => { const at = HOME_ROOM_GLSL.indexOf(`${name}(`), end = HOME_ROOM_GLSL.indexOf('\n}', at); return HOME_ROOM_GLSL.slice(at, end); };
  const steps = (text: string) => new Set([...text.matchAll(/what < (\d)\.5/g)].map(m => m[1])).size;
  // "Nothing" is < 0.5, and the last thing is what is left over.
  assert.equal(steps(body('void homeLeft')), HOME_TASTE.left.length - 1);
  assert.equal(steps(body('void homeRight')), HOME_TASTE.right.length - 1);
  // Plants are drawn by homeSill itself.
  assert.equal(steps(body('vec3 homeSillThing')), HOME_SILL.length - 2);
  assert.equal(HOME_TASTE.kind.length, 10);
});

test('what a room only has once is written out once in the shader, or it takes twice as long to prepare', () => {
  const calls = (name: string) => HOME_ROOM_GLSL.split(`${name}(`).length - 2;
  for (const name of ['homePicture', 'homeEdge', 'homeSofa', 'homeChair', 'homeBouquet', 'homeFauteuil', 'homeLamp', 'homeLeft', 'homeRight', 'homeChandelier', 'homeFurnish']) assert.equal(calls(name), 1, name);
});

test('the furniture list has a room for every kind, its pieces stand inside the room, and it fits the uniforms of a desktop', () => {
  assert.equal(HOME_FURNITURE.length, HOME_TASTE.kind.length); assert.equal(GRAND_FURNITURE.length, GRAND_TASTE.kind.length);
  for (const [x, y, z, sort, , , , colour] of [...HOME_FURNITURE, ...GRAND_FURNITURE].flat()) {
    assert.ok(x > -0.8 && x < 5.6 && y <= 2.6 && Math.abs(z) > 0 && Math.abs(z) < 4, `${x} ${y} ${z}`);
    assert.ok(sort >= 0 && sort < PIECES.length); assert.ok(colour > 0 && colour % 4 > 0 && colour % 4 < 2, `colour ${colour}`);
  }
  assert.ok(HOME_PIECES.length / 4 <= 400 && HOME_PIECES.every(Number.isFinite));
  assert.ok(HOME_ROOM_GLSL.includes(`uniform vec4 homePieces[${HOME_PIECES.length / 4}]`));
});
