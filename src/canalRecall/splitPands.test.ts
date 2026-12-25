import test from 'node:test';
import assert from 'node:assert/strict';
import { isPandPiece, pandAreaOf, pandAtOf, stampPandPieces, wholePandId } from './splitPands.js';
import { constructionYearEnricher, decorateFacade } from './genericFacades.js';
import { applyIndustrial } from './industrial/industrialTable.js';
import { decorateBuildingFeature } from './buildingTilesBrowser.js';
import { meshBuildingFor } from './threeBuildingFeatures.js';

// Ten Katestraat 73-99 (2006), De Hallen's entrance: OSM way 449011924 runs through it, so the tiles hold it in three pieces.
const PAND = 'NL.IMBAG.Pand.0363100012098626';
const box = (x0: number, y0: number, x1: number, y1: number) => ({ type: 'Polygon', coordinates: [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]] });
const pieces = () => [[4.8672, 4.8673, 0], [4.86735, 4.8677, 0], [4.8673, 4.86735, 3.5]].map(([a, b, min], i) => ({
  type: 'Feature' as const, geometry: box(a, 52.3663, b, 52.3666), properties: { id: `passage:${PAND}:${i}`, pand: PAND, height: 18.69, minHeight: min, passage: true, tier: 3 } as Record<string, unknown> }));

test('a piece answers to its building, everything else to itself', () => {
  assert.equal(wholePandId({ id: `passage:${PAND}:2`, pand: PAND }), PAND);
  assert.equal(wholePandId({ id: `tower:${PAND}`, pand: PAND }), PAND);
  assert.equal(wholePandId({ id: PAND }), PAND);
  assert.equal(wholePandId({ id: 'w1', pand: PAND }), 'w1', 'a landmark part that names a pand keeps its own id');
  assert.equal(isPandPiece({ id: PAND }), false);
});

test('pieces carry the whole building\'s middle and floor area; other features stay as they were', () => {
  const fs = pieces(), other = { geometry: box(4.87, 52.36, 4.8701, 52.3601), properties: { id: 'NL.IMBAG.Pand.1' } as Record<string, unknown> };
  stampPandPieces([...fs, other]);
  assert.equal(new Set(fs.map(f => f.properties.pandAt)).size, 1);
  const area = pandAreaOf(fs[0].properties)!;
  assert.ok(area > 1000 && area < 1300, `0.0005 x 0.0003 degrees is about 1130 m2, got ${area}`);
  assert.deepEqual(Object.keys(other.properties), ['id']);
  assert.equal(pandAtOf(other.properties), null);
  const host = { geometry: box(4.86, 52.36, 4.861, 52.361), properties: { id: PAND } as Record<string, unknown> }, tower = { geometry: box(4.8601, 52.3601, 4.8602, 52.3602), properties: { id: `tower:${PAND}`, pand: PAND } as Record<string, unknown> };
  stampPandPieces([host, tower]);
  assert.ok(pandAreaOf(tower.properties)! > 7000, 'a tower counts its podium');
});

test('every piece gets the building\'s year and draws one wall', async () => {
  const facts = { version: 1, buildings: { P0363100012098626: [2006, -1, 0] } };
  const apply = await constructionYearEnricher('x', (async () => new Response(JSON.stringify(facts))) as unknown as typeof fetch)({ z: 14, x: 8413, y: 5384 });
  const fs = pieces();
  apply(fs); stampPandPieces(fs);
  assert.deepEqual(fs.map(f => f.properties.constructionYear), [2006, 2006, 2006]);
  const built = fs.map(f => meshBuildingFor(decorateFacade(decorateBuildingFeature(f as any, new Map()) as any) as any, 'photo')!);
  assert.equal(new Set(built.map(b => b.wallHex)).size, 1);
  assert.equal(new Set(built.map(b => b.style)).size, 1);
  assert.deepEqual(built.map(b => b.id), fs.map(f => f.properties.id), 'each piece keeps its own id for hiding and picking');
  assert.ok(built.every(b => b.seed === PAND));
});

test('a piece the industrial table leaves out is what its named pieces agree on', () => {
  const table = (b: string) => ({ version: 1 as const, source: 't', ids: { [`passage:${PAND}:0`]: 'shed', [`passage:${PAND}:1`]: b } as any });
  const a = pieces(); applyIndustrial(a, table('shed'));
  assert.deepEqual(a.map(f => f.properties.industrial), ['shed', 'shed', 'shed']);
  const b = pieces(); applyIndustrial(b, table('office'));
  assert.deepEqual(b.map(f => f.properties.industrial), ['shed', 'office', undefined]);
});
