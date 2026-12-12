import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { ANNEXES_DEFAULT, annexesEnabled, annexHostOf, resetAnnexes, sharedWallM } from './annexes.ts';
import { buildFeatureChunk, ORIGIN } from '../threeBuildingFeatures.ts';
import type { Chunk } from '../threeBuildingMesh.ts';

afterEach(() => resetAnnexes());

const KX = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180);
const rect = (x0: number, y0: number, x1: number, y1: number) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(([x, y]) => [ORIGIN.lng + x / KX, ORIGIN.lat + y / 110_540]);
const feat = (id: string, ring: number[][], props: Record<string, unknown>) => ({ type: 'Feature' as const, properties: { id, minHeight: 0, ...props }, geometry: { type: 'Polygon', coordinates: [ring] } });
// A 14 m generic house, a 3 m box against its side (6 m of shared wall), and a free 3 m box across the yard.
const house = feat('house', rect(0, 0, 8, 12), { height: 14, facade: 'c19-priorBrickRed', facadeStyle: 'c19', constructionYear: 1900 });
const annex = feat('annex', rect(8, 3, 12, 9), { height: 3 });
const loose = feat('loose', rect(20, 3, 24, 7), { height: 3 });

test('flag: on by default; off through URL, env and the page global', () => {
  assert.equal(ANNEXES_DEFAULT, true);
  assert.equal(annexesEnabled(null, null), true);
  assert.equal(annexesEnabled('', ''), true);
  assert.equal(annexesEnabled('?annexes=0', null), false);
  assert.equal(annexesEnabled('?annexes=1', '0'), true);
  assert.equal(annexesEnabled(null, '0'), false);
  const g = globalThis as { __canalRecallAnnexes?: boolean };
  g.__canalRecallAnnexes = false;
  try { assert.equal(annexesEnabled(), false); assert.equal(annexesEnabled('?annexes=1'), true); } finally { delete g.__canalRecallAnnexes; }
  assert.equal(annexesEnabled(), true);
});

test('sharedWallM: the touching run of an outline', () => {
  const a: Array<[number, number]> = [[0, 0], [4, 0], [4, 4], [0, 4]], b: Array<[number, number]> = [[4, -1], [10, -1], [10, 2], [4, 2]];
  assert.ok(Math.abs(sharedWallM(a, b) - 2.5) < 0.6, `${sharedWallM(a, b)}`);
});

test('annexHostOf: the taller house it leans on; nothing for a free box or a lower neighbour', () => {
  assert.equal(annexHostOf(annex, [house, annex, loose], ORIGIN), 'house');
  assert.equal(annexHostOf(loose, [house, annex, loose], ORIGIN), null);
  const low = feat('low', rect(0, 0, 8, 12), { height: 3.5 });
  assert.equal(annexHostOf(annex, [low, annex], ORIGIN), null, 'less than 1 m taller: not a host');
});

const build = (on: boolean) => { resetAnnexes(on); return buildFeatureChunk([house, annex, loose] as never, 'photo', 'walls') as unknown as Chunk; };
function slice(ch: Chunk, id: string) {
  const r = ch.ranges.filter(x => x.id === id);
  const rgb = new Set<string>(), parts: number[] = [];
  for (const { start, count } of r) for (let v = start; v < start + count; v++) {
    rgb.add(Array.from(ch.tints.subarray(v * 4, v * 4 + 3)).join(','));
    parts.push(...ch.positions.subarray(v * 3, v * 3 + 3), ch.layers[v], ...ch.tints.subarray(v * 4, v * 4 + 4), ...ch.uvs.subarray(v * 2, v * 2 + 2));
  }
  return { rgb, key: parts.join(',') };
}

test('on: the linked annex wears its host wall colour and tone; the free box and the house are unchanged', () => {
  const off = build(false), on = build(true);
  const hostRgb = slice(on, 'house').rgb, annexOn = slice(on, 'annex').rgb, annexOff = slice(off, 'annex').rgb;
  assert.ok([...annexOn].some(c => hostRgb.has(c)), 'an annex wall tint equals a host wall tint');
  assert.ok(![...annexOff].some(c => hostRgb.has(c)), 'off: its own palette colour');
  assert.equal(slice(on, 'loose').key, slice(off, 'loose').key, 'an unlinked box is identical on and off');
  assert.equal(slice(on, 'house').key, slice(off, 'house').key, 'the host is untouched');
});
