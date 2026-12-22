import assert from 'node:assert/strict';
import test from 'node:test';
import { pieceDressed, pieceHosts } from './pieceLook';
import { buildFeatureChunk, meshBuildingFor, type Feature } from './threeBuildingFeatures';
import { decorateRoof } from './roofMesh';
import type { MeshBuilding } from './threeBuildingMesh';

const PAND = 'NL.IMBAG.Pand.0363100012123967';
/** Borneokade: two sides of the street and the deck over it, side by side along the front. */
const piece = (n: number, x0: number, x1: number, more: Record<string, unknown> = {}): Feature => ({
  type: 'Feature',
  properties: { id: `passage:${PAND}:${n}`, pand: PAND, passage: true, height: 17.87, minHeight: 0, facade: `postwar-${n}`, facadeStyle: 'postwar', sideColour: ['#8c5b4d', '#b59c77', '#e8e4da'][n], ...more },
  geometry: { type: 'Polygon', coordinates: [[[4.936 + x0, 52.37], [4.936 + x1, 52.37], [4.936 + x1, 52.3701], [4.936 + x0, 52.3701], [4.936 + x0, 52.37]]] },
}) as Feature;
const big = piece(0, 0, 5e-4), deck = piece(1, 5e-4, 5.6e-4, { minHeight: 3.5 }), small = piece(2, 5.6e-4, 8e-4);

test('pieceHosts: every other piece takes the look of the largest one on the ground', () => {
  assert.deepEqual([...pieceHosts([big, deck, small], [])].map(([id, h]) => [id, h.properties.id]), [[deck.properties.id, big.properties.id], [small.properties.id, big.properties.id]]);
  assert.equal(pieceHosts([deck], [small, big]).get(String(deck.properties.id)), big, 'the host stands in the next chunk');
  assert.equal(pieceHosts([deck], []).size, 0, 'nothing on the ground');
  assert.equal(pieceHosts([{ ...big, properties: { ...big.properties, passage: undefined } }], []).size, 0);
});

test('pieceDressed: the wall is the host\'s, a shop keeps its own ground floor, a described piece its own look', () => {
  const [host, b] = [big, small].map(f => meshBuildingFor(f, 'photo')!);
  const d = pieceDressed(b, host);
  assert.deepEqual([d.wallHex, d.style, d.layers, d.id], [host.wallHex, host.style, host.layers, b.id]);
  const shop: MeshBuilding = { ...b, shopfront: true, groundHex: '#123456' };
  assert.equal(pieceDressed(shop, host).groundHex, '#123456');
  assert.deepEqual(pieceDressed(shop, host).layers?.ground, b.layers?.ground);
  const bare = pieceDressed({ ...b, bare: true }, host);
  assert.deepEqual([bare.wallHex, bare.bare, bare.layers], [host.wallHex, true, b.layers], 'a windowless piece shares the colour only');
  const described: MeshBuilding = { ...b, described: true };
  assert.equal(pieceDressed(described, host), described);
});

test('the pieces of one building keep one lid', () => {
  for (const f of [big, deck, small]) assert.equal(decorateRoof(f).properties.roofPlanned, undefined);
  assert.ok(buildFeatureChunk([big, deck, small], 'photo', 'walls').indices.length > 0);
});
