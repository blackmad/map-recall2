import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CANAL_BOAT_DOCKS, canalDockSegments } from './canalDocks.ts';
import type { Segment } from './network.ts';
import { beginFerryFrame, afterFerryMove, BOAT_MAX_SPEED, BOAT_SIZE, type FerryGame, type FerryPlayer, type FerryTrack } from './travel.ts';

test('canalDockSegments links nearby docks to land with kind=boat and empty street name', () => {
  const land: Segment[] = [
    { points: [{ x: 100, y: 100 }, { x: 200, y: 100 }], width: 12, type: 'street', name: 'Prinsengracht' },
  ];
  const segments = canalDockSegments(
    land,
    (lat, lng) => ({ x: lng, y: lat }),
    [
      { id: 'near', name: 'Westermarkt', lat: 120, lng: 150 },
      { id: 'far', name: 'Far Away', lat: 900, lng: 900 },
    ],
  );
  assert.equal(segments.length, 1);
  const seg = segments[0];
  assert.equal(seg.type, 'canal-dock');
  assert.equal(seg.name, '', 'dock access must never become a street quiz question');
  assert.equal(seg.ferryTerminal?.kind, 'boat');
  assert.equal(seg.ferryTerminal?.name, 'Westermarkt');
  assert.deepEqual(seg.ferryTerminal?.land, { x: 150, y: 100 });
});

test('all curated Amsterdam canalboat docks sit within 25 m of a mapped Amsterdam street', () => {
  const raw = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/streets-routing.json', 'utf8')) as {
    path?: [number, number][];
  }[];
  const cosLat = Math.cos((52.37 * Math.PI) / 180);
  const distM = (lat1: number, lng1: number, lat2: number, lng2: number) =>
    Math.hypot((lng1 - lng2) * 111320 * cosLat, (lat1 - lat2) * 111320);

  assert.ok(CANAL_BOAT_DOCKS.length >= 10);
  for (const dock of CANAL_BOAT_DOCKS) {
    let best = Infinity;
    for (const s of raw) {
      if (!s.path) continue;
      for (const [lat, lng] of s.path) {
        const d = distM(dock.lat, dock.lng, lat, lng);
        if (d < best) best = d;
      }
    }
    assert.ok(best <= 25, `${dock.id} (${dock.name}) is ${best.toFixed(1)} m from nearest street (expected <= 25 m)`);
  }
});

test('cyclist boards a canalboat at a canal-dock, cruises with boat dimensions, and docks back to a bike', () => {
  const land: Segment[] = [
    { points: [{ x: 0, y: 0 }, { x: 600, y: 0 }], width: 12, type: 'street', name: 'Prinsengracht' },
  ];
  const docks = canalDockSegments(
    land,
    (lat, lng) => ({ x: lng, y: lat }),
    [
      { id: 'start', name: 'Westermarkt', lat: 12, lng: 50 },
      { id: 'end', name: 'Rokin', lat: 12, lng: 500 },
    ],
  );
  const track: FerryTrack = {
    segments: [...land, ...docks],
    getNearestRoad: () => null,
  };
  const player: FerryPlayer = {
    x: 50,
    y: 12,
    angle: Math.PI / 2, // facing south toward water (y >= 20)
    speed: 40,
    vx: 0,
    vy: 40,
    maxSpeed: 260,
    length: 18,
    width: 8,
  };
  const game: FerryGame = { travelMode: 'car', player, track };
  const isWater = (_x: number, y: number) => y >= 18 && y <= 140;

  assert.equal(beginFerryFrame(game, isWater), true, 'should board canalboat at canal-dock');
  assert.equal(player.ferryVessel, 'boat');
  assert.equal(player.isBoat, true);
  assert.equal(player.length, BOAT_SIZE.length);
  assert.equal(player.width, BOAT_SIZE.width);
  assert.equal(player.maxSpeed, BOAT_MAX_SPEED);
  assert.equal(player.ferryOrigin?.name, 'Westermarkt');

  // Cruise east past REARM_RADIUS to approach the Rokin dock
  const prev = { x: 480, y: 40 };
  player.x = 496;
  player.y = 30;
  player.angle = -Math.PI / 4;
  const result = afterFerryMove(game, prev, isWater);
  assert.equal(result, 'docked', 'canalboat should dock back to bike at another canal dock');
  assert.equal(player.ferryOrigin, null);
  assert.equal(player.ferryVessel, undefined);
  assert.equal(player.isBoat, false);
  assert.equal(player.maxSpeed, 260);
  assert.deepEqual({ x: player.x, y: player.y }, { x: 500, y: 0 });
});
