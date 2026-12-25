import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { ROUTE_CLEAR_M, distToLine, routedLinesNear, wagonFootprint, type RoutingStreet } from './clearance.ts';
import { stallReach } from './facades.ts';
import { overlaps } from './overlap.ts';
import { placeAll, type LngLat, type MarketInstance, type MarketLinesFile } from './placer.ts';
import { STAND_PARTS } from './stallKit.ts';
import { SHED, shedInstances, shedModel } from './waterlooSheds.ts';

const KY = 110540, KX = 111320 * Math.cos(52.3686 * Math.PI / 180), sheds = shedInstances();
const lines = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/markets/market-lines.json', 'utf8')) as MarketLinesFile;
/** Shed outline, with the awning's reach before an open one. */
const ground = (i: MarketInstance): LngLat[] => {
  const c = Math.cos(i.yaw), s = Math.sin(i.yaw), x = SHED.length / 2, back = -SHED.depth / 2 - SHED.skin, front = SHED.depth / 2 + SHED.skin + (i.part === 'shed' ? 0 : SHED.awning);
  return ([[-x, front], [x, front], [x, back], [-x, back]] as const).map(([a, b]) => [i.lng + (a * c - b * s) / KX, i.lat + (a * s + b * c) / KY]);
};

test('28 sheds stand on the Waterlooplein, half of the north-east ones open', () => {
  assert.equal(sheds.length, 28);
  assert.equal(new Set(sheds.map(s => s.stall)).size, 28);
  assert.equal(sheds.filter(s => s.part !== 'shed').length, 7);
});

test('a shed covers the grey block the building tiles draw in its place', () => {
  const p = shedModel().positions; let x = 0, y = 0, z = 0;
  for (let i = 0; i < p.length; i += 3) { x = Math.max(x, Math.abs(p[i])); y = Math.max(y, Math.abs(p[i + 1])); z = Math.max(z, p[i + 2]); }
  assert.ok(x >= SHED.length / 2 + 0.3 && y >= SHED.depth / 2 + SHED.skin && z >= 3.4, `${x} ${y} ${z}`);
});

test('no Waterlooplein stall stands in a shed or under its awning', () => {
  const stalls = placeAll(lines, null).instances.filter(i => i.stall.startsWith('waterlooplein/') && (STAND_PARTS.has(i.part) || i.part === 'goods-rails' || i.part === 'wagon'));
  assert.ok(stalls.length > 30);
  const hits = sheds.flatMap(s => stalls.filter(i => overlaps(ground(s), i.part === 'wagon' ? wagonFootprint(i) : stallReach(i), 0.1)).map(i => `${s.stall} x ${i.stall}`));
  assert.deepEqual(hits, []);
});

test('the awnings keep clear of every routed way', () => {
  const streets = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/streets-routing.json', 'utf8')) as RoutingStreet[];
  const near = routedLinesNear(streets, [4.9005, 52.3683, 4.9019, 52.369]);
  for (const s of sheds.filter(i => i.part !== 'shed')) for (const p of ground(s).slice(0, 2)) for (const l of near) assert.ok(distToLine(p, l.line) >= ROUTE_CLEAR_M, `${s.stall} ${l.name}`);
});
