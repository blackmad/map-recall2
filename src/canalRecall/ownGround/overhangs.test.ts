import assert from 'node:assert/strict';
import test from 'node:test';
import type { RoadCell } from './roadCells.js';
import { flushVerges } from './roadVerges.js';
import { cutOverhangs, type DmRect, type OverhangCell } from './overhangs.js';

const rectOf = (key: string): DmRect => { const [i, j] = key.split('_').map(Number); return [i * 10000, j * 10000, (i + 1) * 10000, (j + 1) * 10000]; };
const enc = (pts: [number, number][]) => pts.flatMap(([x, y], i) => (i ? [x - pts[i - 1][0], y - pts[i - 1][1]] : [x, y]));
const dec = (e: number[]) => { const o: [number, number][] = []; let x = 0, y = 0; for (let i = 0; i < e.length; i += 2) { x += e[i]; y += e[i + 1]; o.push([x, y]); } return o; };
const size = (e: number[]) => { const r = dec(e); let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return Math.abs(a / 2); };
const verge = enc([[4000, 5000], [15000, 5333], [15000, 5363], [4000, 5030]]);
const road = enc([[4000, 5030], [15000, 5363], [15000, 5433], [4000, 5100]]);
const cells = (h = 0): OverhangCell[] => [
  { key: '0_0', surfaces: [{ r: [verge], h, k: 'grass' }], kerbs: [enc([[4000, 5030], [15000, 5363]])] },
  { key: '1_0', surfaces: [{ r: [enc([[10000, 0], [20000, 0], [20000, 900], [10000, 900]])], h: 0 }], kerbs: [] },
];

test('a verge that runs far into the next cell is shared out, and nothing of it is lost', () => {
  const { cells: out, stats } = cutOverhangs(cells(), rectOf);
  assert.equal(stats.cut, 1);
  const parts = out.map(c => c.surfaces.filter(s => s.k === 'grass'));
  assert.deepEqual(parts.map(p => p.length), [1, 1]);
  assert.ok(dec(parts[0][0].r[0]).every(p => p[0] <= 10000) && dec(parts[1][0].r[0]).every(p => p[0] >= 10000));
  assert.ok(Math.abs(parts.flat().reduce((s, p) => s + size(p.r[0]), 0) - size(verge)) < size(verge) * 0.02);
  assert.deepEqual(out.map(c => c.kerbs!.length), [1, 1]);
});

test('the road beside it gets the same vertex on the shared edge, so no seam opens', () => {
  const list = cells();
  list[1].surfaces.push({ r: [road], h: 0, k: 'asphalt' });
  const { cells: out } = cutOverhangs(list, rectOf);
  const on = (k: string) => new Set(out.flatMap(c => c.surfaces.filter(s => s.k === k).flatMap(s => dec(s.r[0]).filter(p => p[0] === 10000).map(String))));
  assert.ok([...on('grass')].some(p => on('asphalt').has(p)));
});

test('short overhangs and bridge decks stay whole; a second run changes nothing', () => {
  const short: OverhangCell[] = [{ key: '0_0', surfaces: [{ r: [enc([[9000, 0], [10400, 0], [10400, 90], [9000, 90]])], h: 0 }], kerbs: [] }, { key: '1_0', surfaces: [], kerbs: [] }];
  assert.equal(cutOverhangs(short, rectOf).cells[0], short[0]);
  assert.equal(cutOverhangs(cells(1), rectOf).stats.cut, 0);
  const once = cutOverhangs(cells(), rectOf).cells, twice = cutOverhangs(once, rectOf);
  assert.equal(twice.stats.cut, 0);
  twice.cells.forEach((c, i) => assert.equal(c, once[i]));
});

test('the parts keep the flush verdict of the whole verge', () => {
  // The whole verge has a footway along a tenth of its length, all of it in the second cell.
  const at = (key: string, surfaces: object[]) => ({ version: 3, key, surfaces, kerbs: [], coverWays: [] }) as unknown as RoadCell;
  const grass = enc([[0, 5000], [10000, 5000], [10900, 5000], [11000, 5000], [11000, 5030], [0, 5030]]);
  const list = [
    at('0_0', [{ k: 'grass', c: 'verge', h: 0, r: [grass] }, { k: 'asphalt', c: 'carriage', h: 0, r: [enc([[0, 5030], [11000, 5030], [11000, 5100], [0, 5100]])] }]),
    at('1_0', [{ k: 'paving', c: 'foot', h: 0, r: [enc([[10000, 5000], [10900, 5000], [10900, 4970], [10000, 4970]])] }]),
  ];
  const whole = flushVerges(list).cells, cut = cutOverhangs(whole as unknown as OverhangCell[], rectOf).cells as unknown as RoadCell[];
  const verges = (c: RoadCell[]) => c.flatMap(q => q.surfaces.filter(s => s.c === 'verge').map(s => s.f ?? 0));
  assert.deepEqual(verges(whole), [1]);
  assert.deepEqual(verges(cut), [1, 1]);
  assert.deepEqual(verges(flushVerges(cut).cells), [1, 1]);
});
