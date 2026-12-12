import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Ring, TileBuilding } from '../../src/canalRecall/landmarks/osmUnderModels.ts';
import { TileIndex, touchingPlain, type Bounds, type Window } from './tileIndex.ts';

/** The code TileIndex replaced (placedFootprints.ts before 2026-12-11), word for word where it matters. */
class Before {
  private readonly load: (x: number, y: number) => TileBuilding[];
  private readonly tileCache = new Map<string, TileBuilding[]>();
  private readonly byIdIndex = new Map<string, TileBuilding>();
  constructor(load: (x: number, y: number) => TileBuilding[]) { this.load = load; }
  private tileBuildings(x: number, y: number) {
    const key = `${x}/${y}`;
    let out = this.tileCache.get(key);
    if (!out) { out = this.load(x, y); this.tileCache.set(key, out); }
    return out;
  }
  inWindow([x0, x1, y0, y1]: Window): TileBuilding[] {
    const seen = new Map<string, TileBuilding>();
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (const b of this.tileBuildings(x, y)) {
      const prior = seen.get(b.id);
      if (!prior) seen.set(b.id, b); else if (prior.rings !== b.rings && !prior.rings.some(r => b.rings.includes(r))) prior.rings = [...prior.rings, ...b.rings];
    }
    return [...seen.values()];
  }
  index(window: Window) { for (const b of this.inWindow(window)) this.byIdIndex.set(b.id, b); }
  get(id: string) { return this.byIdIndex.get(id); }
}

// A small city: a grid of tiles, some buildings in one tile, some on an edge or a corner (in 2 to 4 tiles, each
// tile holding its own piece), a few listed twice in one tile. Rings carry their origin so two pieces differ.
const mulberry = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function city(random: () => number, size: number) {
  const pieces = new Map<string, Array<{ id: string; ring: Ring }>>();
  const put = (x: number, y: number, id: string) => {
    const key = `${x}/${y}`;
    const list = pieces.get(key) ?? [];
    list.push({ id, ring: [[x, y], [x + list.length + 1, y], [x, y + 1], [x, y]] });
    pieces.set(key, list);
  };
  const ids: string[] = [];
  for (let n = 0; n < size * size * 5; n++) {
    const id = `b${n}`, x = Math.floor(random() * size), y = Math.floor(random() * size), kind = random();
    ids.push(id);
    put(x, y, id);
    if (kind < 0.25 && x + 1 < size) put(x + 1, y, id);            // across a vertical edge
    else if (kind < 0.45 && y + 1 < size) put(x, y + 1, id);       // across a horizontal edge
    else if (kind < 0.55 && x + 1 < size && y + 1 < size) { put(x + 1, y, id); put(x, y + 1, id); put(x + 1, y + 1, id); } // on a corner
    else if (kind < 0.62) put(x, y, id);                           // twice in its tile
  }
  // Each index mutates its buildings, so each gets its own copies of the same city.
  const loader = () => (x: number, y: number): TileBuilding[] => (pieces.get(`${x}/${y}`) ?? []).map(piece => ({ id: piece.id, height: 3, rings: [piece.ring] }));
  return { ids, loader };
}
const shape = (b: TileBuilding | undefined) => (b ? `${b.id}:${JSON.stringify(b.rings)}` : 'none');

test('TileIndex gives what the code it replaced gave, after any sequence of reads and indexings', () => {
  for (let seed = 1; seed <= 150; seed++) {
    const random = mulberry(seed), size = 2 + (seed % 4);
    const { ids, loader } = city(random, size);
    const before = new Before(loader()), now = new TileIndex(loader());
    for (let step = 0; step < 80; step++) {
      const x0 = Math.floor(random() * size), y0 = Math.floor(random() * size);
      const window: Window = [x0, Math.min(size - 1, x0 + Math.floor(random() * 3)), y0, Math.min(size - 1, y0 + Math.floor(random() * 3))];
      const where = `seed ${seed}, step ${step}, window ${window.join(',')}`;
      if (random() < 0.45) {
        assert.deepEqual(now.inWindow(window).map(shape), before.inWindow(window).map(shape), `read: ${where}`);
      } else {
        before.index(window); now.index(window);
      }
      for (const id of ids) assert.equal(shape(now.get(id)), shape(before.get(id)), `${id} by id: ${where}`);
    }
  }
});

test('touching: the grid finds what looking at every building finds, in the same order, as rings are gathered', () => {
  let asked = 0, nonEmpty = 0, regathered = 0;
  for (let seed = 1; seed <= 120; seed++) {
    const random = mulberry(seed * 7919), size = 2 + (seed % 4);
    const { loader } = city(random, size);
    // Cells of half a tile and of a tenth: a ring is in a few cells, or in too many and kept aside.
    const index = new TileIndex(loader(), seed % 3 === 0 ? { w: 0.02, h: 0.02 } : { w: 0.5, h: 0.5 });
    const lists: Array<readonly TileBuilding[]> = [];
    for (let step = 0; step < 60; step++) {
      const x0 = Math.floor(random() * size), y0 = Math.floor(random() * size);
      // A new window may gather rings into buildings that earlier windows' lists hold too.
      const before = lists.map(list => list.reduce((sum, building) => sum + building.rings.length, 0));
      lists.push(index.inWindow([x0, Math.min(size - 1, x0 + Math.floor(random() * 3)), y0, Math.min(size - 1, y0 + Math.floor(random() * 3))]));
      if (before.some((count, at) => count !== lists[at].reduce((sum, building) => sum + building.rings.length, 0))) regathered += 1;
      for (let ask = 0; ask < 4; ask++) {
        const list = lists[Math.floor(random() * lists.length)];
        const w = random() * (size + 1) - 0.5, s = random() * (size + 1) - 0.5;
        // Mostly small boxes; some whose edge lies exactly on a ring's edge; a few as wide as the city.
        const kind = random();
        const bounds: Bounds = kind < 0.15 ? { w: Math.floor(w) + 1, e: Math.floor(w) + 1 + random(), s: Math.floor(s), n: Math.floor(s) + random() }
          : kind < 0.2 ? { w: -1, e: size + 9, s: -1, n: size + 2 }
          : { w, e: w + random() * 1.5, s, n: s + random() * 1.5 };
        const found = index.touching(list, bounds);
        assert.ok(found, 'a window\'s list has a grid');
        const plain = touchingPlain(list, bounds);
        assert.deepEqual(found.map(building => building.id), plain.map(building => building.id), `seed ${seed}, step ${step}, bounds ${JSON.stringify(bounds)}`);
        assert.ok(found.every((building, at) => building === plain[at]));
        asked += 1; if (plain.length) nonEmpty += 1;
      }
    }
  }
  assert.ok(nonEmpty > asked / 3 && regathered > 50, `${nonEmpty} of ${asked} lookups found something; rings were gathered under an existing list ${regathered} times`);
  assert.equal(new TileIndex(() => []).touching([{ id: 'x', height: 1, rings: [] }], { w: 0, e: 1, s: 0, n: 1 }), undefined, 'a list that is not a window\'s has no grid');
});

test('a tile that was only read is not findable by id; indexing a window makes its buildings findable', () => {
  const { loader } = city(mulberry(7), 3);
  const index = new TileIndex(loader());
  const read = index.inWindow([0, 2, 0, 2]);
  assert.ok(read.length > 20);
  assert.equal(index.get(read[0].id), undefined);
  index.index([0, 0, 0, 0]);
  const here = index.inWindow([0, 0, 0, 0]);
  for (const building of here) assert.equal(index.get(building.id)?.id, building.id);
  assert.throws(() => (read as TileBuilding[]).push(here[0]), 'a window\'s list is shared and cannot be changed');
});

test('a window is walked once: a second read returns the same list without loading or merging again', () => {
  const { loader } = city(mulberry(3), 3);
  let loads = 0;
  const load = loader();
  const index = new TileIndex((x, y) => { loads += 1; return load(x, y); });
  const first = index.inWindow([0, 1, 0, 1]);
  const rings = first.map(b => b.rings);
  assert.equal(loads, 4);
  assert.equal(index.inWindow([0, 1, 0, 1]), first);
  index.index([0, 1, 0, 1]);
  assert.equal(loads, 4);
  assert.deepEqual(first.map(b => b.rings), rings);
});
