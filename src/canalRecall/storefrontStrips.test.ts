// The strip of house left beside a shop front read off a photo (David's ride note e5fc0d82, "half-window", beside Brut
// de Mer): never a slice of the window grid behind it.
import './storefrontRelief.testenv.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STOREFRONT_BY_SLUG } from './landmarkFrontData.js';
import { compileStorefront, STRIP } from './storefronts.js';
import { STOREFRONT_WALLS } from './storefrontWalls.generated.js';

const wall = { pand: 'p', start: [4.9, 52.37], end: [4.9001, 52.37], lengthM: 6, alongM: 3 } as unknown as Parameters<typeof compileStorefront>[2];
const spec = (x0: number, x1: number) => compileStorefront('t', { name: 'T', frame: '#203040', span: [x0, x1] } as Parameters<typeof compileStorefront>[1], wall);
const ends = (f: ReturnType<typeof spec>) => [f.outline[0][0], f.outline[f.outline.length - 1][0]];
const covers = (f: ReturnType<typeof spec>, x: number) => (f.boxes ?? []).some(b => b.x0 <= x && b.x1 >= x && b.z0 === 0 && b.z1 > 2.5);

test('Brut de Mer runs from party wall to party wall', () => {
  const f = STOREFRONT_BY_SLUG.get('brut-de-mer-57580')!, L = STOREFRONT_WALLS['brut-de-mer-57580'].lengthM;
  assert.equal(f.outline[0][0], 0);
  assert.ok(L - f.outline[f.outline.length - 1][0] < 0.01);
});

test('a strip too narrow for a door goes to the shop, a wider one gets one whole door, a wide one stays the house', () => {
  assert.deepEqual(ends(spec(0.7, 6)), [0, 6]);
  const door = spec(1.2, 6);
  assert.deepEqual(ends(door), [1.2, 6]);
  assert.ok(covers(door, 0.6));
  assert.ok((door.boxes ?? []).some(b => b.x0 > 0 && b.x1 < 1.2 && b.x1 - b.x0 >= 0.6 && b.z0 === 0));
  assert.ok(!covers(spec(2.4, 6), 1));
});

test('no storefront in the city leaves a strip between nothing and a stair door', () => {
  const bare: string[] = [];
  for (const [slug, f] of STOREFRONT_BY_SLUG) {
    if (!f.storefront) continue;
    const L = STOREFRONT_WALLS[slug].lengthM;
    for (const [a, b] of [[0, f.outline[0][0]], [f.outline[f.outline.length - 1][0], L]]) if (b - a > 0.05 && b - a <= STRIP.maxM && !(f.boxes ?? []).some(x => x.x0 <= a + 0.01 && x.x1 >= b - 0.01 && x.z0 === 0)) bare.push(`${slug} ${(b - a).toFixed(2)}`);
  }
  assert.deepEqual(bare, []);
});
