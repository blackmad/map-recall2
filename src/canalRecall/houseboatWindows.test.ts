import test from 'node:test';
import assert from 'node:assert/strict';
import { openingsOn, packWindows, placeOpenings, windowsIn, type ReadOpening } from './houseboatWindows.js';
import { readGlazing } from './houseboatVolumes.js';
import fs from 'node:fs';
import { withLooks } from './houseboatLook.js';
import { houseboatGeometry, type Houseboat } from './houseboats.js';

const cabin = { a0: -6, a1: 6, b0: -2, b1: 2 }, win = (left: number, right: number, row: 'lower' | 'upper' = 'lower'): ReadOpening => ({ left, right, kind: 'window', row });
const close = (a: number, b: number, by = 0.06) => assert.ok(Math.abs(a - b) < by, `${a} is not ${b}`);

test('a window in the photo lands on its place along the wall, seen from either side', () => {
  // Ten metres off the wall, square on, 90 degrees wide: the photo covers 20 m of the wall's line.
  const front = placeOpenings({ a: 0, b: 12, da: 0, db: -1, fov: 90 }, [cabin], [win(30, 40)])!;
  assert.equal(front.windows.side, 1);
  // Looking along -b, the photo's left is +a.
  close(front.windows.openings[0].a0, 2); close(front.windows.openings[0].a1, 4);
  const back = placeOpenings({ a: 0, b: -12, da: 0, db: 1, fov: 90 }, [cabin], [win(30, 40)])!;
  assert.equal(back.windows.side, -1);
  close(back.windows.openings[0].a0, -4); close(back.windows.openings[0].a1, -2);
});

test('a row that is a little off slides onto its wall, one too long is pressed onto it, one beside the boat is left', () => {
  const view = { a: 0, b: 12, da: 0, db: -1, fov: 90 };
  const slid = placeOpenings(view, [cabin], [win(17, 22), win(40, 45)])!.windows.openings;
  assert.ok(slid.every(o => o.a0 >= -6 && o.a1 <= 6));
  close((slid[1].a0 + slid[1].a1) / 2 - (slid[0].a0 + slid[0].a1) / 2, 4.6);
  const pressed = placeOpenings(view, [cabin], [win(17, 25), win(45, 55), win(76, 83)])!.windows.openings;
  assert.equal(pressed.length, 3); assert.ok(pressed.every(o => o.a0 >= -6 && o.a1 <= 6));
  assert.equal(placeOpenings(view, [cabin], [win(0, 6), win(45, 55)])!.left, 1);
});

test('stored windows come out the same in a frame that runs the other way', () => {
  const w = { side: 1 as const, from: -5, to: 6, openings: [{ a0: -3, a1: -1.5, kind: 'window' as const, upper: false }, { a0: 2, a1: 3, kind: 'door' as const, upper: true }] };
  const packed = packWindows(90, w);
  assert.deepEqual(windowsIn(packed, 1, 0), w);
  assert.deepEqual(windowsIn(packed, -1, 0), { side: -1, from: -6, to: 5, openings: [{ a0: -3, a1: -2, kind: 'door', upper: true }, { a0: 1.5, a1: 3, kind: 'window', upper: false }] });
  assert.equal(windowsIn([90, 1, 0], 1, 0), null);
});

test('openings keep apart and inside the wall; a door reaches the floor and a porthole is round', () => {
  const on = openingsOn([{ a0: -7, a1: -5, kind: 'window', upper: false }, { a0: -5.1, a1: -3, kind: 'door', upper: false }, { a0: 8, a1: 9, kind: 'window', upper: false }], -6, 6);
  assert.equal(on.length, 2);
  assert.ok(on[0].t - on[0].w / 2 >= 0.1 - 1e-9 && on[1].t - on[1].w / 2 - (on[0].t + on[0].w / 2) >= 0.28 - 1e-9);
  const [window, door, light] = readGlazing([{ t: 1, w: 1, kind: 'window' }, { t: 3, w: 1.4, kind: 'door' }, { t: 5, w: 0.6, kind: 'porthole' }], 0.5, 3, 'sets');
  assert.ok(door.z0 < 0.6 && window.z0 > 1.2 && light.round && !window.round);
  assert.deepEqual(readGlazing([{ t: 1, w: 1, kind: 'window' }], 0, 0.3, 'sets'), []);
});

test('David 2026-12-25, "real boats": the city\'s boats carry the windows their photos show', () => {
  const read = (f: string) => JSON.parse(fs.readFileSync(`public/data/extracts/amsterdam/${f}`, 'utf8')), looks = read('houseboat-looks.json');
  const boats: Houseboat[] = withLooks(read('houseboats.json').boats, looks), own = boats.filter(b => b.windows && !b.stale);
  assert.ok(own.length > 1600, `${own.length} boats`);
  const draw = (b: Houseboat, windows: boolean) => houseboatGeometry(b, { lng: b.ring[0][0], lat: b.ring[0][1] }, { tier: 'far', parts: true, look: true, forms: true, windows })!.tris;
  let changed = 0, before = 0, after = 0;
  for (const b of own) { const x = draw(b, false), y = draw(b, true); before += x.length; after += y.length; if (JSON.stringify(x) !== JSON.stringify(y)) changed++; }
  assert.ok(changed > own.length * 0.95, `${changed} of ${own.length} drawn otherwise`);
  assert.ok(after < before * 1.05, `${before} triangles before, ${after} after`);
  // The red ark on the Prinsengracht (w266670061): its two glass fronts are each over 3 m wide.
  const red = windowsIn(own.find(b => b.id === 'w266670061')!.windows, 1, 0)!;
  assert.ok(red.openings.filter(o => o.a1 - o.a0 > 2.5).length >= 2, JSON.stringify(red.openings));
  console.log(`${own.length} boats with their own windows; far triangles ${before} -> ${after}`);
});
