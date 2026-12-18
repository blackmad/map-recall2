// Lane shopdata-20261217: the staleness rank (shopStaleRank.ts) and the reported shops' places in it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { rankStaleness, type StalenessRow } from './shopStaleRank.js';
import { STALE_NOTE_PINS } from './shopExtractPins.js';

const row = (o: Partial<StalenessRow>): StalenessRow => ({ name: 'X', t: 'florist', source: 'osm:node/1', at: [4.87, 52.37], verdict: 'stale', score: 3, signals: [], ...o });

test('a BAG unit naming another business, a sure successor and a recent rival raise the rank; gap fills are not ranked', () => {
  const r = rankStaleness({
    a: row({ signals: [{ kind: 'superseded', w: 3, date: '2026-10-12' }], successor: { name: 'Y', source: 'fsq', date: '2026-10-12' } }),
    b: row({ signals: [{ kind: 'superseded', w: 3, date: '2024-02-01' }] }),
    c: row({ verdict: 'named', score: 0 }),
  }, { unitStale: new Set(['a']), sure: new Set(['a']), today: '2026-12-17' });
  assert.deepEqual(r.map(x => x.pand), ['a', 'b']);
  assert.equal(r[0].rank, 3 + 2 + 1 + 1 + 1);
});

test('the reported out-of-date shops rank in the first 200; WorkCycles (FSQ-refreshed 2026-09) does not', () => {
  const R = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
  const st = R('data/retail-ground/staleness.json'), ut = R('data/retail-ground/unit-tenants.json');
  const ranked = rankStaleness(st.rows, { unitStale: new Set(ut.stale.map((u: { pand: string }) => u.pand)), sure: new Set(st.staleSure), today: '2026-12-17' });
  const top = new Set(ranked.slice(0, 200).map(r => r.pand));
  for (const p of STALE_NOTE_PINS) assert.equal(top.has(p.pand), p.top, `${p.note} ${p.place}`);
});
