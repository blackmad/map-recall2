import test from 'node:test';
import assert from 'node:assert/strict';
import { oldSeen, publishStaleness, type FsqPlace, type StalenessFile } from './stalePublish.ts';
import type { ShopTemplateExtract } from './shopfronts.ts';

const P = (s: string) => `NL.IMBAG.Pand.0363100012${s}`;
const ext = (): ShopTemplateExtract => ({ version: 1, templates: ['eatery', 'deli'], buildings: { [P('155538')]: [0, 4.87104, 52.37125, 'PASTA BROS'], [P('157746')]: [0, 4.872622, 52.371341, 'COFFEEROASTERY'], [P('000001')]: [0, 4.9, 52.37, 'OLD'] } } as ShopTemplateExtract);
const st: StalenessFile = {
  stale: { [P('155538')]: ['eatery', 4.87104, 52.37125, 'PASTA BROS'], [P('157746')]: ['eatery', 4.872622, 52.371341, 'DORUS'], [P('000001')]: ['deli', 4.9, 52.37, 'NEW'], [P('999999')]: ['deli', 4.8, 52.3, 'NO ROW'] },
  staleSure: [P('155538'), P('157746'), P('000001'), P('999999')],
  rows: {
    // De Clercqstraat 40 (2026-12-22): a July 2025 panorama read Pasta Bros, but FSQ saw Froda's (the row) there in November 2026.
    [P('155538')]: { name: "Froda's", at: [4.87104, 52.37125], successor: { name: 'Pasta Bros', source: 'read', date: '2025-07-03' } },
    // De Clercqstraat 27: Dorus (Overture, undated) over a CoffeeRoastery last seen in 2024; the 2025 panorama shows Dorus.
    [P('157746')]: { name: 'CoffeeRoastery DaCosta', at: [4.872622, 52.371341], successor: { name: 'Dorus Amsterdam', source: 'overture', date: null } },
    [P('000001')]: { name: 'Old', at: [4.9, 52.37], successor: { name: 'New', source: 'fsq', date: '2026-10-01' } },
  },
};
const fsq: FsqPlace[] = [
  ['a', "Froda's - Sourdough Focaccia", 52.37125, 4.87104, '40H De Clercqstraat', [1], '2026-11-13', null],
  ['b', 'CoffeeRoastery DaCosta', 52.371341, 4.872622, 'Da Costakade 51', [1], '2024-03-06', null],
  ['c', 'Old', 52.37, 4.9, null, [1], '2026-09-01', null],
];

test("a listing of the old business newer than the successor's evidence holds it back (Froda's, De Clercqstraat 40)", () => {
  const e = ext(), r = publishStaleness(e, st, fsq);
  assert.deepEqual(r.held.map(h => h.pand), [P('155538')]);
  assert.deepEqual(e.staleSure, [P('157746'), P('000001')]);
  assert.ok(e.stale?.[P('155538')], 'still on the review list');
  assert.equal(e.stale?.[P('999999')], undefined, 'no row, no successor');
});

test('an undated successor beats only a sighting older than the FSQ window; a far or closed sighting does not count', () => {
  assert.equal(oldSeen('CoffeeRoastery DaCosta', [4.872622, 52.371341], fsq), '2024-03-06');
  assert.equal(oldSeen('Old', [4.9003, 52.37], fsq), undefined, '20 m+ away');
  assert.equal(oldSeen('Old', [4.9, 52.37], [['c', 'Old', 52.37, 4.9, null, null, '2026-09-01', '2026-10-01']]), undefined, 'closed');
});

test('citywide ceiling: no default-tier successor in the published extract replaces a business FSQ saw after it (may only stay 0)', async () => {
  const fs = await import('node:fs');
  const ext = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/shop-templates.json', 'utf8')) as ShopTemplateExtract & { staleSure?: string[]; gapSure?: string[] };
  const stF = JSON.parse(fs.readFileSync('data/retail-ground/staleness.json', 'utf8')) as StalenessFile;
  const fsqFile = fs.readdirSync('data/retail-ground').filter((f: string) => /^fsq-places-amsterdam-\d+\.json$/.test(f)).sort().pop()!;
  const places = (JSON.parse(fs.readFileSync(`data/retail-ground/${fsqFile}`, 'utf8')) as { places: FsqPlace[] }).places;
  const bad = [...(ext.staleSure ?? []), ...(ext.gapSure ?? [])].filter(p => {
    const r = stF.rows[p]; if (!r?.name || !r.successor) return false;
    const seen = oldSeen(r.name, r.at, places);
    return !!seen && seen > (r.successor.date || '2025-06-01');
  });
  assert.deepEqual(bad, [], 'run scripts/retail-ground/publish-staleness.ts instead of copying the staleness maps by hand');
});
