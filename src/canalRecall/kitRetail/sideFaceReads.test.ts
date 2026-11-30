/**
 * Photo reads of kit-retail side faces (lane r25-l): a 'wall' read removes a side, 'partial' clips it to the shop run
 * from the corner, 'shop' / 'unreadable' / no read keep it; no reads file = the same objects.
 *   node --import tsx --test src/canalRecall/kitRetail/sideFaceReads.test.ts
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {applySideReads, bearingOf, clipSideToCorner, parseSideFaceReads, readFor, sideFaceKey, WALL_MIN_CONF, type SideFaceRead, type SideFaceReads} from './sideFaceReads.ts';
import type {P2, SideFace} from './kitRetail.ts';

// A 6 x 12 m pand, front on y = 0 facing -y (south); its east side x = 6 faces a side street (bearing 90).
const front = {a: [0, 0] as P2, b: [6, 0] as P2};
const side = (a: P2, b: P2, why = 'bag-shop-corner' as const): SideFace & {why: typeof why} => ({a, b, n: [1, 0], lengthM: Math.hypot(b[0] - a[0], b[1] - a[1]), streetM: 6, why});
const east = side([6, 0], [6, 12]);
const r = (o: Partial<SideFaceRead>): SideFaceRead => ({v: 'shop', conf: 0.8, pano: 'p', date: '2025-07-30', reader: 'test', note: '', ...o});
const reads = (o: Record<string, SideFaceRead>): SideFaceReads => ({about: '', reads: o});

test('keys: pand number and whole-degree bearing; the NL.IMBAG prefix and 360 fold away', () => {
  assert.equal(sideFaceKey('NL.IMBAG.Pand.0363100012158272', 67.4), '0363100012158272:67');
  assert.equal(sideFaceKey('1', 359.6), '1:0');
  assert.equal(bearingOf([1, 0]), 90);
  assert.equal(bearingOf([0, -1]), 180);
  // Within 4 degrees the read applies; beyond it does not.
  const rs = reads({'1:88': r({v: 'wall'})});
  assert.equal(readFor(rs, '1', 90)?.v, 'wall');
  assert.equal(readFor(rs, 'NL.IMBAG.Pand.1', 92)?.v, 'wall');
  assert.equal(readFor(rs, '1', 93), undefined);
  assert.equal(readFor(null, '1', 90), undefined);
});

test('no reads, no read for the side, shop and unreadable: the sides come back as the same objects', () => {
  for (const rs of [null, undefined, reads({}), reads({'1:90': r({v: 'shop'})}), reads({'1:90': r({v: 'unreadable', conf: 0})}), reads({'2:90': r({v: 'wall'})})]) {
    const out = applySideReads('1', [east], front, rs);
    assert.equal(out.kept[0], east);
    assert.equal(out.vetoed.length + out.clipped.length, 0);
  }
});

test(`wall at conf >= ${WALL_MIN_CONF} removes every segment of that side; a weaker wall read keeps it`, () => {
  const two = [side([6, 0], [6, 5]), side([6, 5], [6, 12], 'osm-shop-on-side' as any)];
  const out = applySideReads('1', two, front, reads({'1:90': r({v: 'wall', conf: 0.6})}));
  assert.deepEqual([out.kept.length, out.vetoed.length], [0, 2]);
  assert.equal(out.vetoed[0].read.v, 'wall');
  assert.equal(applySideReads('1', two, front, reads({'1:90': r({v: 'wall', conf: 0.5})})).kept.length, 2);
  // Another side of the same pand is untouched.
  const west = {...side([0, 12], [0, 0]), n: [-1, 0] as P2};
  assert.deepEqual(applySideReads('1', [west], front, reads({'1:90': r({v: 'wall'})})).kept, [west]);
});

test('partial clips the side to the shop run measured from its corner with the front, either way round', () => {
  for (const s of [east, side([6, 12], [6, 0])]) {
    const out = applySideReads('1', [s], front, reads({'1:90': r({v: 'partial', shopM: 4})}));
    assert.equal(out.kept.length, 1);
    const k = out.kept[0];
    assert.deepEqual([[k.a, k.b].map(p => p.map(v => +v.toFixed(6))).sort((p, q) => p[1] - q[1]), k.lengthM, k.n], [[[6, 0], [6, 4]], 4, [1, 0]]);
    // a -> b keeps its direction (the outward normal stays right).
    assert.ok(Math.sign(k.b[1] - k.a[1]) === Math.sign(s.b[1] - s.a[1]));
    assert.equal(out.clipped[0].fromM, 12);
  }
  // Across segments: the corner segment is kept whole, the far one dropped, a run under 2.6 m dropped.
  const segs = [side([6, 0], [6, 5]), side([6, 5], [6, 12])];
  const out = applySideReads('1', segs, front, reads({'1:90': r({v: 'partial', shopM: 7})}));
  assert.equal(out.kept[0], segs[0]);
  assert.equal(out.vetoed.length, 1);
  assert.equal(clipSideToCorner(east, [6, 0], 2), null);
  assert.equal(clipSideToCorner(east, [6, 0], 20), east);
});

test('the reads file parses, every key is pand:bearing, every partial has shopM', () => {
  const f = 'data/kit-retail/side-face-reads.json';
  const rs = parseSideFaceReads(JSON.parse(fs.readFileSync(f, 'utf8')));
  assert.ok(Object.keys(rs.reads).length >= 38);
  for (const x of Object.values(rs.reads)) assert.ok(x.reader && x.date !== undefined && x.note);
  assert.throws(() => parseSideFaceReads({reads: {'1:90': {v: 'partial', conf: 1}}}), /shopM/);
  assert.throws(() => parseSideFaceReads({reads: {'x': {v: 'shop', conf: 1}}}), /bad key/);
});
