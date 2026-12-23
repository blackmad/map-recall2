import assert from 'node:assert/strict';
import test from 'node:test';
import { pieceOwnerId } from './buildingFacts.js';
import { constructionYearEnricher } from './genericFacades.js';

const PAND = 'NL.IMBAG.Pand.0363100012255036';

test('a drawn piece belongs to its building; other ids are their own', () => {
  assert.equal(pieceOwnerId(`part:${PAND}:0a`), PAND);
  assert.equal(pieceOwnerId(`tower:${PAND}`), PAND);
  assert.equal(pieceOwnerId('passage:w1234:0'), 'w1234');
  assert.equal(pieceOwnerId(PAND), PAND);
  assert.equal(pieceOwnerId('w1234'), 'w1234');
});

test('every piece takes its building\'s year and one shared wall seed', async () => {
  const rows = { P0363100012255036: [2022, -1, 0] };
  const fetchImpl = (async () => new Response(JSON.stringify({ version: 1, buildings: rows }))) as unknown as typeof fetch;
  const apply = await constructionYearEnricher('/x', fetchImpl)({ z: 14, x: 0, y: 0 }) as (f: unknown[]) => void;
  const feature = (id: string, more = {}) => ({ type: 'Feature', geometry: null, properties: { id, ...more } as Record<string, unknown> });
  const a = feature(`part:${PAND}:0a`), b = feature(`part:${PAND}:0b`), whole = feature(PAND);
  const unlisted = feature('part:NL.IMBAG.Pand.0363100012999999:0a', { year: 2023 });
  apply([a, b, whole, unlisted]);
  assert.deepEqual([a, b, whole, unlisted].map(f => f.properties.constructionYear), [2022, 2022, 2022, 2023]);
  assert.equal(a.properties.wallRun, b.properties.wallRun);
  assert.equal(whole.properties.wallRun, undefined);
});
