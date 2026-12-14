import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bikeDockBeacons, waterDockBeacons } from './horizonBeacons.ts';
import type { FerryLink, Terminal } from './network.ts';

const viewport = { width: 1000, height: 600, topMargin: 90, sideMargin: 50, horizonBandY: 200 };

const centraal: Terminal = { id: 'cs', name: 'Centraal', x: 0, y: 0, land: { x: 0, y: 20 }, kind: 'ferry' };
const buiksloterweg: Terminal = { id: 'bw', name: 'Buiksloterweg', x: 0, y: -900, land: { x: 0, y: -930 }, kind: 'ferry' };
const ndsm: Terminal = { id: 'ndsm', name: 'NDSM', x: -1200, y: -600, land: { x: -1230, y: -620 }, kind: 'ferry' };
const westermarkt: Terminal = { id: 'canal-dock:westermarkt', name: 'Westermarkt', x: 180, y: 0, land: { x: 160, y: 0 }, kind: 'boat' };

const links: FerryLink[] = [
  { id: 'F3:cs:bw', ref: 'F3', from: centraal, to: buiksloterweg, points: [centraal, buiksloterweg] },
];

test('waterDockBeacons highlights connected destination pier and hides unarmed origin pier', () => {
  const player = {
    x: 0,
    y: -150,
    angle: -Math.PI / 2, // heading north toward Buiksloterweg
    ferryOrigin: centraal,
    ferryVessel: 'ferry' as const,
    ferryUnarmed: ['cs'],
  };
  const project = (x: number, y: number) => {
    if (y === -900) return { x: 500, y: 210 };
    if (y === -600) return { x: 180, y: 230 };
    return { x: 500, y: 900, offView: true };
  };

  const { beacons, edgeHint } = waterDockBeacons(
    player,
    [[centraal], [buiksloterweg], [ndsm]],
    links,
    project,
    viewport,
  );
  assert.equal(beacons.length, 2);
  assert.equal(beacons[0].name, 'Buiksloterweg');
  assert.equal(beacons[0].primary, true);
  assert.equal(beacons[0].action, 'disembark');
  assert.equal(beacons[0].distanceM, 250);
  assert.equal(beacons[1].name, 'NDSM');
  assert.equal(beacons[1].primary, false);
  assert.equal(edgeHint, null, 'no edge hint needed when primary pier is in view');
});

test('waterDockBeacons emits left/right edgeHint when primary pier is off-screen', () => {
  const player = {
    x: 0,
    y: -150,
    angle: 0, // facing east, so Buiksloterweg (north, -PI/2) is to the left
    ferryOrigin: centraal,
    ferryVessel: 'ferry' as const,
    ferryUnarmed: ['cs'],
  };
  const project = () => ({ x: -200, y: 200, offView: true });

  const { beacons, edgeHint } = waterDockBeacons(
    player,
    [[centraal], [buiksloterweg]],
    links,
    project,
    viewport,
  );
  assert.equal(beacons.length, 0);
  assert.ok(edgeHint);
  assert.equal(edgeHint.side, 'left');
  assert.equal(edgeHint.name, 'Buiksloterweg');
  assert.equal(edgeHint.primary, true);
});

test('bikeDockBeacons shows nearby canalboat docks and ignores ferry piers', () => {
  const project = (x: number, y: number) => ({ x: 400 + x, y: 300 + y });
  const beacons = bikeDockBeacons(
    { x: 0, y: 0 },
    [[centraal], [westermarkt]],
    project,
    viewport,
  );
  assert.equal(beacons.length, 1);
  assert.equal(beacons[0].name, 'Westermarkt');
  assert.equal(beacons[0].action, 'board-boat');
  assert.equal(beacons[0].distanceM, 60);
});
